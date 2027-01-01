-- MI COCHERA: no backfill. Old movements stay immutable.
-- Permit the signed counter-entries already written by mc_reverse_movement and mc_retire_cart_retroactive.
set local lock_timeout = '4s';
alter table public.mc_movements
 drop constraint mc_movements_kind_check, drop constraint mc_movements_check,
 add constraint mc_movements_kind_check check (kind in ('RENT','PRODUCT','PAYMENT','RENT_ADJUSTMENT','PRODUCT_REVERSAL','PAYMENT_REVERSAL')),
 add constraint mc_movements_check check (
   (kind in ('RENT','PRODUCT','PAYMENT_REVERSAL') and amount_local>0) or
   (kind in ('PAYMENT','RENT_ADJUSTMENT','PRODUCT_REVERSAL') and amount_local<0));

create table cc_internal.mc484_items(
 owner_id uuid not null, id uuid not null default gen_random_uuid(), currency text not null,
 name text not null check(length(name) between 1 and 80),
 price numeric(12,2) not null check(price>0 and price<=100000),
 cost numeric(12,2) not null check(cost>=0 and cost<=100000),
 revision integer not null default 1, primary key(owner_id,id)
);
create unique index mc484_name on cc_internal.mc484_items(owner_id,currency,lower(name));
create table cc_internal.mc484_stock(
 owner_id uuid not null, item_id uuid not null, id uuid not null default gen_random_uuid(),
 units numeric(14,3) not null check(units<>0), cost numeric(12,2) not null, reason text not null,
 movement_id uuid unique references public.mc_movements(id), recorded_at timestamptz not null default now(),
 primary key(owner_id,id),foreign key(owner_id,item_id) references cc_internal.mc484_items(owner_id,id)
);
create index mc484_item_events on cc_internal.mc484_stock(owner_id,item_id,recorded_at desc);
create table cc_internal.mc484_closings(
 owner_id uuid not null,currency text not null,day date not null,version integer not null,
 snapshot jsonb not null,counted numeric(16,2) not null check(counted>=0),note text not null,
 saved_at timestamptz not null default now(), primary key(owner_id,currency,day,version)
);
create table cc_internal.mc484_intents(
 owner_id uuid not null,request uuid not null,action text not null,payload jsonb not null,result jsonb,
 created_at timestamptz not null default now(), primary key(owner_id,request)
);
alter table cc_internal.mc484_items enable row level security;
alter table cc_internal.mc484_stock enable row level security;
alter table cc_internal.mc484_closings enable row level security;
alter table cc_internal.mc484_intents enable row level security;
revoke all on cc_internal.mc484_items,cc_internal.mc484_stock,cc_internal.mc484_closings,cc_internal.mc484_intents from public,anon,authenticated;

-- Matched reversals cancel the original on its effective day, including retroactive retirements.
create function cc_internal.mc484_valid(u uuid,ids bigint[],cur text,first_day date,last_day date)
returns setof public.mc_movements language sql stable security invoker set search_path='' as $$
 select m.* from public.mc_movements m where m.reseller_id=u
 and (ids is null or m.cart_id=any(ids)) and (cur is null or m.currency=cur)
 and (first_day is null or m.occurred_on between first_day and last_day)
 and not exists(select from public.mc_movement_corrections x where x.reseller_id=u and x.original_id=m.id)
 and not exists(select from public.mc_movement_corrections x where x.reseller_id=u and x.correction_id=m.id)
 and not exists(select from public.mc_retirement_adjustments x where x.reseller_id=u and x.rent_id=m.id)
 and not exists(select from public.mc_retirement_adjustments x where x.reseller_id=u and x.adjustment_id=m.id)
$$;

create function cc_internal.mc484_totals(u uuid,cur text,d1 date,d2 date) returns jsonb
language sql stable security invoker set search_path='' as $$
 with daily as (
  select m.occurred_on as day,
   coalesce(sum(m.amount_local) filter(where kind='RENT'),0) rent,
   coalesce(sum(m.amount_local) filter(where kind='PRODUCT'),0) sales,
   coalesce(sum(m.amount_local-round(-s.units*s.cost,2)) filter(where s.id is not null),0) margin,
   count(*) filter(where kind='PRODUCT' and s.id is null) uncosted,
   coalesce(-sum(m.amount_local) filter(where kind='PAYMENT'),0) paid,
   coalesce(-sum(m.amount_local) filter(where kind='PAYMENT' and payment_method='Efectivo'),0) cash,
   coalesce(-sum(m.amount_local) filter(where kind='PAYMENT' and payment_method='Yape'),0) yape,
   coalesce(-sum(m.amount_local) filter(where kind='PAYMENT' and payment_method='Plin'),0) plin,
   coalesce(-sum(m.amount_local) filter(where kind='PAYMENT' and payment_method='Transferencia'),0) bank,
   count(*) filter(where kind='PAYMENT') payments
  from cc_internal.mc484_valid(u,null,cur,d1,d2) m left join cc_internal.mc484_stock s on s.owner_id=u and s.movement_id=m.id
  where m.currency=cur and m.occurred_on between d1 and d2 group by m.occurred_on
 )
 select jsonb_build_object('rent',coalesce(sum(rent),0),'sales',coalesce(sum(sales),0),'margin',coalesce(sum(margin),0),
  'uncosted',coalesce(sum(uncosted),0),'payments',coalesce(sum(payments),0),'paid',coalesce(sum(paid),0),
  'cash',coalesce(sum(cash),0),'yape',coalesce(sum(yape),0),'plin',coalesce(sum(plin),0),
  'bank',coalesce(sum(bank),0),'other',coalesce(sum(paid-cash-yape-plin-bank),0),
  'series',coalesce(jsonb_agg(jsonb_build_array(day,paid) order by day),'[]'::jsonb)) from daily
$$;
create function cc_internal.mc484_onhand(u uuid,product uuid) returns numeric
language sql stable security invoker set search_path='' as $$
 select coalesce(sum(s.units),0) from cc_internal.mc484_stock s where owner_id=u and item_id=product
 and not exists(select from public.mc_movement_corrections x where x.reseller_id=u and x.original_id=s.movement_id)
$$;
revoke all on function cc_internal.mc484_valid(uuid,bigint[],text,date,date),cc_internal.mc484_totals(uuid,text,date,date),cc_internal.mc484_onhand(uuid,uuid) from public,anon,authenticated;

-- Serialize each write by its owner and client-generated request ID. An aborted write leaves no intent.
create function cc_internal.mc484_work(p_action text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); today date:=(now() at time zone 'America/Lima')::date;
 cur text; acct text; d date; start_day date; prev date; prev_end date; report jsonb; past jsonb;
 response jsonb; request_id uuid; prior cc_internal.mc484_intents%rowtype;
 item cc_internal.mc484_items%rowtype; product uuid; cart bigint; mid uuid;
 qty numeric; unit numeric; buy numeric; counted numeric; title text; memo text; ver integer; ids bigint[];
begin
 select currency into acct from public.mc_accounts a where a.user_id=u and not a.suspended
  and (a.subscription_until>now() or coalesce(cc_internal.courtesy_until_v409(u,'MI_COCHERA')>now(),false));
 if u is null or acct is null then raise exception 'Activa o renueva Mi Cochera para continuar.';end if;
 cur:=coalesce(p_data->>'currency',acct);
 if cur<>acct and not exists(select from public.mc_carts where reseller_id=u and currency=cur) then raise exception 'Moneda no disponible.';end if;
 if p_action='age' then
  select array_agg(x::bigint) into ids from (select jsonb_array_elements_text(p_data->'ids') x limit 50) a;
  with entries as (
   select cart_id,kind,occurred_on,amount_local,
    sum(greatest(amount_local,0)) over(partition by cart_id order by occurred_on,created_at,id rows unbounded preceding) charged,
    -sum(least(amount_local,0)) over(partition by cart_id) credits,
    sum(amount_local) over(partition by cart_id order by occurred_on,created_at,id rows unbounded preceding) balance
   from cc_internal.mc484_valid(u,coalesce(ids,array[]::bigint[]),null,null,null)
  ), oldest as (
   select cart_id,coalesce(sum(amount_local) filter(where kind='RENT'),0) rent,
    coalesce(sum(amount_local) filter(where kind='PRODUCT'),0) sales,
    case when bool_or(balance<0 or kind not in ('PAYMENT','RENT','PRODUCT')) then null
     else today-min(occurred_on) filter(where amount_local>0 and charged>credits) end age_days
   from entries group by cart_id
  ) select jsonb_object_agg(cart_id,age_days),jsonb_object_agg(cart_id,jsonb_build_object('rent',rent,'sales',sales))
    into response,report from oldest;
  return jsonb_build_object('charges',coalesce(report,'{}'::jsonb),'ages',coalesce(response,'{}'::jsonb),'today',today,'totals',cc_internal.mc484_totals(u,cur,today,today));
 elsif p_action='calendar' then
  cart:=(p_data->>'cart')::bigint;
  select jsonb_agg(to_jsonb(v) order by occurred_on,created_at,id) into response from (
   select id,kind,occurred_on,amount_local,payment_method,created_at from cc_internal.mc484_valid(u,array[cart],null,null,null)
   where cart_id=cart order by occurred_on,created_at,id limit 20001
  ) v;
  if jsonb_array_length(response)>20000 then raise exception 'El calendario supera el límite de consulta. Revisa el historial.';end if;
  return jsonb_build_object('rows',coalesce(response,'[]'::jsonb),'today',today);
 elsif p_action='receipt' then
  select jsonb_build_object('id',m.id,'cart',m.cart_id,'merchant',c.alias,'day',m.occurred_on,'stamp',m.created_at,
   'amount',-m.amount_local,'currency',m.currency,'method',m.payment_method,'phone',o.phone,
   'voided',exists(select from public.mc_movement_corrections x where x.original_id=m.id and x.reseller_id=u))
  into response from public.mc_movements m join public.mc_carts c on c.id=m.cart_id and c.reseller_id=u
   left join public.mc_people o on o.id=c.owner_person_id and o.reseller_id=u
  where m.id=(p_data->>'id')::uuid and m.kind='PAYMENT' and m.reseller_id=u;
  if response is null then raise exception 'Recibo no disponible.';end if;
  return response;
 elsif p_action='inventory' then
  select jsonb_agg(jsonb_build_object('id',i.id,'name',i.name,'price',i.price,'cost',i.cost,'revision',i.revision,
   'stock',cc_internal.mc484_onhand(u,i.id)) order by lower(i.name)) into response
  from cc_internal.mc484_items i where owner_id=u and currency=cur;
  return jsonb_build_object('items',coalesce(response,'[]'::jsonb),'currency',cur);
 elsif p_action='events' then
  select jsonb_agg(to_jsonb(v) order by recorded_at desc) into response from (
   select s.units,s.cost,s.reason,s.recorded_at, x.original_id is not null voided
   from cc_internal.mc484_stock s left join public.mc_movement_corrections x on x.original_id=s.movement_id and x.reseller_id=u
   where s.item_id=(p_data->>'id')::uuid and s.owner_id=u order by s.recorded_at desc limit 30
  ) v;
  return jsonb_build_object('events',coalesce(response,'[]'::jsonb));
 end if;
 if p_action in ('close','item','adjust','sale') then
  request_id:=(p_data->>'request')::uuid;
  if request_id is null then raise exception 'Falta el identificador de la operación.';end if;
  insert into cc_internal.mc484_intents(owner_id,request,action,payload) values(u,request_id,p_action,p_data) on conflict do nothing;
  select * into strict prior from cc_internal.mc484_intents where owner_id=u and request=request_id for update;
  if prior.action<>p_action or prior.payload<>p_data then raise exception 'Esta solicitud ya se usó con otros datos.';end if;
  if prior.result is not null then return prior.result;end if;
 end if;
 if p_action in ('report','close') then
  d:=coalesce((p_data->>'day')::date,today);
  if not isfinite(d) or d>today or d<date '1900-01-01' then raise exception 'Revisa la fecha del reporte.';end if;
  start_day:=d;prev:=d-1;prev_end:=d-1;
  if p_action='report' and p_data->>'span'='week' then start_day:=d-6;prev:=d-13;prev_end:=d-7;
  elsif p_action='report' and p_data->>'span'='month' then
   start_day:=date_trunc('month',d)::date;prev:=(start_day-interval '1 month')::date;
   prev_end:=least(start_day-1,prev+(d-start_day));
  end if;
  if p_action='close' then perform pg_advisory_xact_lock(hashtextextended(u::text||cur||d::text,484));end if;
  report:=cc_internal.mc484_totals(u,cur,start_day,d);
  select coalesce(max(version),0) into ver from cc_internal.mc484_closings where owner_id=u and currency=cur and day=d;
  if p_action='report' then
   select jsonb_agg(to_jsonb(x) order by version desc) into past from (
    select version,saved_at,snapshot,c.counted,note from cc_internal.mc484_closings c where owner_id=u and currency=cur and day=d order by version desc limit 10
   ) x;
   return jsonb_build_object('day',d,'start',start_day,'today',today,'previous_start',prev,'previous_end',prev_end,
    'totals',report,'prior',cc_internal.mc484_totals(u,cur,prev,prev_end),'saved',coalesce(past,'[]'::jsonb));
  end if;
  if ver is distinct from (p_data->>'version')::integer or report is distinct from p_data->'expected' then raise exception 'La caja cambió. Actualiza el reporte antes de cerrar.';end if;
  counted:=(p_data->>'counted')::numeric;memo:=trim(coalesce(p_data->>'note',''));
  if counted is null or counted<0 or counted>999999999999 or counted<>round(counted,2) or length(memo)>240 then raise exception 'Revisa el efectivo y la nota.';end if;
  if (counted<>(report->>'cash')::numeric or ver>0) and length(memo)<3 then raise exception 'Indica el motivo de la diferencia o revisión.';end if;
  insert into cc_internal.mc484_closings values(u,cur,d,ver+1,report,counted,memo,now());
  response:=jsonb_build_object('version',ver+1,'day',d);
 elsif p_action in ('item','adjust','sale') then
  product:=(p_data->>'id')::uuid;qty:=(p_data->>'qty')::numeric;unit:=(p_data->>'price')::numeric;
  buy:=(p_data->>'cost')::numeric;title:=trim(p_data->>'name');memo:=trim(coalesce(p_data->>'note',''));
  if product is not null then
   select * into item from cc_internal.mc484_items where owner_id=u and currency=cur and id=product for update;
   if not found or item.revision is distinct from (p_data->>'revision')::int then raise exception 'Producto modificado. Actualiza la lista.';end if;
  end if;
  if p_action='item' then
   if title is null or length(title) not between 1 and 80 or unit is null or buy is null or unit<>round(unit,2) or buy<>round(buy,2)
    or unit<=0 or unit>100000 or buy<0 or buy>100000 then raise exception 'Revisa el nombre, costo y precio de venta.';end if;
   if product is null then
    if qty is null or qty<0 or qty>100000000 or qty<>round(qty,3) then raise exception 'Revisa el stock inicial.';end if;
    insert into cc_internal.mc484_items(owner_id,currency,name,price,cost) values(u,cur,title,unit,buy) returning id into product;
    if qty>0 then insert into cc_internal.mc484_stock(owner_id,item_id,units,cost,reason) values(u,product,qty,buy,'Stock inicial');end if;
   else
    update cc_internal.mc484_items set name=title,price=unit,cost=buy,revision=revision+1 where owner_id=u and id=product;
   end if;
   response:=jsonb_build_object('id',product);
  elsif p_action='adjust' then
   if product is null or qty is null or qty=0 or abs(qty)>100000000 or qty<>round(qty,3) or length(memo) not between 3 and 160 then raise exception 'Indica la cantidad y el motivo del ajuste.';end if;
   if cc_internal.mc484_onhand(u,product)+qty<0 then raise exception 'Stock insuficiente.';end if;
   insert into cc_internal.mc484_stock(owner_id,item_id,units,cost,reason) values(u,product,qty,item.cost,memo);
   update cc_internal.mc484_items set revision=revision+1 where owner_id=u and id=product;
   response:=jsonb_build_object('id',product);
  else
   cart:=(p_data->>'cart')::bigint;
   if not exists(select from public.mc_carts where id=cart and reseller_id=u and currency=cur and state='ACTIVE') then raise exception 'Selecciona un carrito activo de la misma moneda.';end if;
   if product is not null then
    if cc_internal.mc484_onhand(u,product)<qty then raise exception 'Stock insuficiente. Revisa las existencias.';end if;
    unit:=item.price;title:=item.name;
   end if;
   if qty is null or qty<=0 or qty>100000000 or qty<>round(qty,3) or unit is null or unit<>round(unit,2) or unit<=0 or unit>100000
     or round(unit*qty,2) not between 0.01 and 100000 or title is null or length(title) not between 1 and 120 then raise exception 'Revisa la cantidad, el producto y su precio.';end if;
   mid:=public.mc_record_movement(cart,'PRODUCT',title,qty,unit,round(unit*qty,2),null);
   if product is not null then
    insert into cc_internal.mc484_stock(owner_id,item_id,units,cost,reason,movement_id)
     values(u,product,-qty,item.cost,'Venta · C-'||cart,mid);
    update cc_internal.mc484_items set revision=revision+1 where owner_id=u and id=product;
   end if;
   response:=jsonb_build_object('movement',mid);
  end if;
 else raise exception 'Operación no disponible.';end if;
 update cc_internal.mc484_intents set result=response where owner_id=u and request=request_id;
 return response;
end $$;
create function public.mc484_work(p_action text,p_data jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select cc_internal.mc484_work(p_action,p_data)
$$;
revoke all on function public.mc484_work(text,jsonb),cc_internal.mc484_work(text,jsonb) from public,anon;
grant execute on function public.mc484_work(text,jsonb),cc_internal.mc484_work(text,jsonb) to authenticated;
notify pgrst,'reload schema';
