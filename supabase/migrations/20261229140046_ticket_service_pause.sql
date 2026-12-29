-- An explicit outage report is separate from an ordinary purchase inquiry.
-- No backfill. Chat and wallet evidence are created in the same transaction.
create table cc_internal.ticket_service_holds (
 ticket_id uuid primary key references cc_internal.support398_tickets(id),
 root_id uuid not null references public.cc_portal_stream_orders(id),
 owner_id uuid not null references auth.users(id),
 paused_at timestamptz not null,
 previous_end timestamptz not null check(previous_end>paused_at),
 parts jsonb not null check(jsonb_typeof(parts)='array'),
 refund_pen numeric(14,2) not null check(refund_pen>=0),
 outcome text not null default 'PAUSED' check(outcome in ('PAUSED','RESUMED','REFUNDED')),
 decided_by uuid references auth.users(id),
 decided_at timestamptz,
 new_end timestamptz,
 check ((outcome='PAUSED')=(decided_at is null)),
 check ((outcome='RESUMED')=(new_end is not null))
);
create unique index ticket_one_hold_per_service on cc_internal.ticket_service_holds(root_id) where outcome='PAUSED';
create index ticket_hold_history on cc_internal.ticket_service_holds(root_id,paused_at desc);
create index ticket_buyer_history on cc_internal.ticket_service_holds(owner_id,paused_at desc);
alter table cc_internal.ticket_service_holds enable row level security;
revoke all on cc_internal.ticket_service_holds from public,anon,authenticated;

-- Older clients must not close a ticket, reactivate its delivery or manually
-- refund the same payment behind the resolution workflow.
create function cc_internal.ticket_service_guard() returns trigger
language plpgsql security definer set search_path='' as $$
declare root uuid; seats integer;
begin
 if tg_table_name='support398_tickets' then
  if new.status='RESOLVED' and exists(select 1 from cc_internal.ticket_service_holds
    where ticket_id=new.id and outcome='PAUSED') then
   raise exception 'Elige reanudar o reembolsar desde el ticket en Control.';
  end if;
 elsif tg_table_name='finance_order_adjustments' then
  select coalesce((select root_order_id from cc_internal.sb_delivery_renewals
    where paid_order_id=new.order_id),new.order_id) into root;
  if exists(select 1 from cc_internal.ticket_service_holds where root_id=root and outcome in ('PAUSED','REFUNDED')) then
   raise exception 'Este servicio está en pausa o ya fue reembolsado. Revisa el ticket.';
  end if;
 else
  if exists(select 1 from cc_internal.ticket_service_holds where root_id=new.order_id and outcome in ('PAUSED','REFUNDED')) then
   raise exception 'Servicio en pausa o finalizado por soporte.';
  end if;
  -- A paused slot remains occupied even if the old date passes during support.
  if new.lifecycle='ACTIVE' and new.account_id is not null and exists(
    select 1 from cc_internal.sb_order_delivery x join cc_internal.ticket_service_holds h on h.root_id=x.order_id
    where x.account_id=new.account_id and x.order_id<>new.order_id and h.outcome='PAUSED'
  ) then
   select capacity into seats from public.sb_oper_accounts where id=new.account_id for update;
   if (select count(*) from cc_internal.sb_order_delivery x where x.account_id=new.account_id and x.order_id<>new.order_id
       and ((x.lifecycle='ACTIVE' and x.valid_until>now()) or exists(
         select 1 from cc_internal.ticket_service_holds h where h.root_id=x.order_id and h.outcome='PAUSED')))>=seats then
    raise exception 'Hay un cupo reservado por soporte.';
   end if;
  end if;
 end if;
 return new;
end;$$;
revoke all on function cc_internal.ticket_service_guard() from public,anon,authenticated;
create trigger ticket_guard_status before update of status on cc_internal.support398_tickets
 for each row execute function cc_internal.ticket_service_guard();
create trigger ticket_guard_funds before insert on cc_internal.finance_order_adjustments
 for each row execute function cc_internal.ticket_service_guard();
create trigger ticket_guard_delivery before update on cc_internal.sb_order_delivery
 for each row execute function cc_internal.ticket_service_guard();

create function cc_internal.ticket_service(p_action text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' set timezone='UTC' as $$
declare
 u uuid:=auth.uid(); staff boolean; tid uuid; chosen uuid; root uuid;
 h cc_internal.ticket_service_holds%rowtype; d cc_internal.sb_order_delivery%rowtype;
 o public.cc_portal_stream_orders%rowtype; t cc_internal.support398_tickets%rowtype;
 point timestamptz; left_s numeric; paid_s numeric; unspent numeric; prior numeric; due numeric;
 balance_before numeric;balance_after numeric;total numeric:=0; parts jsonb:='[]'; payment record; piece jsonb; ref uuid;
 payload jsonb; answer jsonb; summary text; initial text; end_at timestamptz;
begin
 if u is null then raise exception 'Inicia sesión.' using errcode='42501';end if;
 if p_action='purchases' then
  -- Keep pending/expired orders available in ordinary support only.
  return (select coalesce(jsonb_agg(item),'[]'::jsonb) from (
    select ord.id,ord.order_code,ord.title,ord.created_at,(held.ticket_id is not null) as paused
    from public.cc_portal_stream_orders ord
    left join cc_internal.sb_delivery_renewals rn on rn.paid_order_id=ord.id
    join public.cc_portal_stream_orders parent on parent.id=coalesce(rn.root_order_id,ord.id)
    join cc_internal.sb_order_delivery delivery on delivery.order_id=parent.id
    left join cc_internal.ticket_service_holds held on held.root_id=parent.id and held.outcome='PAUSED'
    where ord.buyer_id=u and parent.buyer_id=u and parent.status='FULFILLED'
     and ord.status in ('FULFILLED','PAID_AWAITING_DELIVERY')
     and (held.ticket_id is not null or (delivery.lifecycle='ACTIVE' and delivery.valid_from<=now() and delivery.valid_until>now()))
     and (not (p_data ? 'before') or (ord.created_at,ord.id)<((p_data->>'before')::timestamptz,(p_data->>'before_id')::uuid))
    order by ord.created_at desc,ord.id desc limit 20
  ) item);
 end if;
 if p_action='orders' then
  -- The caller can only see their own purchase history, including linked renewals.
  return (with recent as (
    select distinct on (x.root_id) x.root_id,x.ticket_id,x.outcome,x.refund_pen,
      extract(epoch from x.previous_end-x.paused_at) as remaining_seconds
    from cc_internal.ticket_service_holds x where x.owner_id=u order by x.root_id,x.paused_at desc
   ) select coalesce(jsonb_agg(jsonb_build_object('order_id',o1.id,'ticket_id',r.ticket_id,
    'outcome',r.outcome,'remaining_seconds',r.remaining_seconds,
    'credited_pen',case when r.outcome='REFUNDED' then r.refund_pen else 0 end)),'[]')
   from public.cc_portal_stream_orders o1
   left join cc_internal.sb_delivery_renewals v on v.paid_order_id=o1.id
   join recent r on r.root_id=coalesce(v.root_order_id,o1.id)
   where o1.buyer_id=u and r.outcome<>'RESUMED');
 end if;
 if p_action is null or p_action not in ('report','details','resume','refund') then
  raise exception 'Acción de soporte no válida.';
 end if;
 tid:=(p_data->>'ticket_id')::uuid;
 if tid is null then raise exception 'Falta el ticket.';end if;
 staff:=coalesce(cc_internal.finance_admin() and public.cc_control_session()='admin',false);
 if p_action in ('resume','refund') and not staff then
  raise exception 'Solo el ADMIN verificado en /control puede resolver la falla.' using errcode='42501';
 end if;
 if p_action<>'details' then
  -- Use the same lock order as the existing finance API and its settlements.
  perform pg_advisory_xact_lock(hashtextextended('CC-FINANCE-V320',0));
 end if;
 if p_action='report' then
  chosen:=(p_data->>'order_id')::uuid;
  initial:=btrim(p_data->>'body');
  if coalesce(length(initial),0) not between 1 and 4000 then raise exception 'Describe la falla.';end if;
  select * into t from cc_internal.support398_tickets where id=tid for update;
  if found then
   if t.owner_id=u and t.order_id=chosen and exists(select 1 from cc_internal.ticket_service_holds where ticket_id=tid)
    and exists(select 1 from cc_internal.support398_messages where ticket_id=tid and sender_id=u and request_id=tid and body=initial)
    then return jsonb_build_object('id',tid,'already_processed',true);end if;
   raise exception 'Esta referencia ya se utilizó para otra solicitud.';
  end if;
  select * into o from public.cc_portal_stream_orders where id=chosen and buyer_id=u for update;
  if not found or o.status not in ('FULFILLED','PAID_AWAITING_DELIVERY') then
   raise exception 'Selecciona un pedido pagado de tu cuenta.';
  end if;
  select coalesce((select root_order_id from cc_internal.sb_delivery_renewals where paid_order_id=chosen),chosen) into root;
  perform 1 from public.cc_portal_stream_orders where id=root and buyer_id=u and status='FULFILLED' for update;
  if not found then raise exception 'La pausa requiere un servicio entregado. Usa Ayuda con mi compra.';end if;
  select * into h from cc_internal.ticket_service_holds where root_id=root and outcome='PAUSED';
  if found then return jsonb_build_object('id',h.ticket_id,'existing',true);end if;
  select * into d from cc_internal.sb_order_delivery where order_id=root for update;
  if d.account_id is not null then perform 1 from public.sb_oper_accounts where id=d.account_id for update;end if;
  point:=clock_timestamp();
  if d.lifecycle is distinct from 'ACTIVE' or d.valid_from is null or d.valid_from>point
     or d.valid_until is null or d.valid_until<=point then
   raise exception 'Este servicio no tiene tiempo activo para pausar. Usa Ayuda con mi compra.';
  end if;
  left_s:=extract(epoch from d.valid_until-point);
  -- Renewals are appended to the end of the same entitlement. Allocate from
  -- the tail, using the actual duration and discounted price of each payment.
  for payment in
   select ord.id,ord.order_code,ord.price_pen,ord.status,dl.duration_days
   from public.cc_portal_stream_orders ord join cc_internal.sb_order_delivery dl on dl.order_id=ord.id
   left join cc_internal.sb_delivery_renewals rn on rn.paid_order_id=ord.id
   where (ord.id=root or rn.root_order_id=root) and ord.buyer_id=u
   order by rn.created_at desc nulls last,ord.created_at desc,ord.id desc
   for update of ord
  loop
   exit when left_s<=0;
   paid_s:=payment.duration_days::numeric*86400;
   unspent:=least(left_s,paid_s);
   select coalesce(sum(amount_pen),0) into prior from cc_internal.finance_order_adjustments where order_id=payment.id;
   due:=greatest(0,round(payment.price_pen*unspent/paid_s,2)-prior);
   if payment.status not in ('PAID_AWAITING_DELIVERY','FULFILLED') then due:=0;end if;
   total:=total+due;
   parts:=parts||jsonb_build_array(jsonb_build_object('order_code',payment.order_code,
    'paid_pen',payment.price_pen,'duration_seconds',paid_s,'used_seconds',paid_s-unspent,
    'remaining_seconds',unspent,'prior_refunds_pen',prior,'refund_pen',due));
   left_s:=left_s-unspent;
  end loop;
  if left_s>0 or jsonb_array_length(parts)=0 then
   raise exception 'No se pudo conciliar la vigencia. Contacta a Soporte desde Ayuda con mi compra.';
  end if;
  payload:=cc_internal.support399('create',jsonb_build_object('request_id',tid,'order_id',chosen,
     'business','STREAM_BULLS','reason','Ayuda con mi compra','body',initial));
  if (payload->>'id')::uuid is distinct from tid or (payload->>'order_id')::uuid is distinct from chosen
     or payload->>'status' is distinct from 'OPEN' or not exists(
       select 1 from cc_internal.support398_messages where ticket_id=tid and sender_id=u and request_id=tid and body=initial) then
   raise exception 'No se pudo vincular el reporte al pedido. Intenta de nuevo.';
  end if;
  update cc_internal.support398_tickets set subject=left('Falla · '||subject,160) where id=tid;
  update cc_internal.sb_order_delivery set lifecycle='SUSPENDED',updated_at=point where order_id=root;
  insert into cc_internal.ticket_service_holds(ticket_id,root_id,owner_id,paused_at,previous_end,parts,refund_pen)
   values(tid,root,u,point,d.valid_until,parts,total);
  insert into cc_internal.support398_messages(ticket_id,sender_id,request_id,staff,kind,body)
   values(tid,u,gen_random_uuid(),false,'STATUS','Servicio en pausa · '||o.order_code||'. Se conserva el tiempo pendiente.');
  return jsonb_build_object('id',tid);
 end if;
 if p_action='details' then
  select * into h from cc_internal.ticket_service_holds where ticket_id=tid and (owner_id=u or staff);
  if not found then return '{}'::jsonb;end if;
 else
  select * into h from cc_internal.ticket_service_holds where ticket_id=tid for update;
  if not found then raise exception 'El ticket no corresponde a una pausa.';end if;
  if h.outcome<>'PAUSED' then
   if (h.outcome='RESUMED' and p_action='resume') or (h.outcome='REFUNDED' and p_action='refund') then
    return jsonb_build_object('already_processed',true,'outcome',h.outcome);end if;
   raise exception 'Ya se tomó otra decisión para este ticket.';
  end if;
  select * into t from cc_internal.support398_tickets where id=tid and status='OPEN' for update;
  if not found then raise exception 'El ticket ya no está abierto.';end if;
  select * into d from cc_internal.sb_order_delivery where order_id=h.root_id for update;
  if d.lifecycle is distinct from 'SUSPENDED' or d.valid_until is distinct from h.previous_end then
   raise exception 'La vigencia cambió. Revisa el ticket antes de continuar.';
  end if;
  point:=clock_timestamp();
  end_at:=point+(h.previous_end-h.paused_at);
  -- Release the guard inside this transaction only. An error in any credit,
  -- state or message rolls everything back to the original paused state.
  update cc_internal.ticket_service_holds set outcome='RESUMED',decided_by=u,decided_at=point,new_end=end_at
   where ticket_id=tid;
  if p_action='resume' then
   update cc_internal.sb_order_delivery set lifecycle='ACTIVE',valid_until=end_at,updated_at=point where order_id=h.root_id;
   summary:='Servicio reanudado. Nuevo vencimiento en Perú: '||to_char(end_at at time zone 'America/Lima','DD/MM/YYYY HH24:MI:SS')||'.';
  else
   if h.refund_pen<=0 or (p_data->>'expected_pen')::numeric is distinct from h.refund_pen then
    raise exception 'Comprueba el importe actualizado antes de confirmar.';
   end if;
   perform 1 from public.cc_real_service_wallets where user_id=h.owner_id order by service for update;
   select coalesce(sum(balance_pen),0) into balance_before from public.cc_real_service_wallets where user_id=h.owner_id;
   for piece in select value from jsonb_array_elements(h.parts) loop
    due:=(piece->>'refund_pen')::numeric;
    if due<=0 then continue;end if;
    ref:=gen_random_uuid();
    answer:=public.cc_finance_admin('refund_order',jsonb_build_object(
      'request_id',ref,'order_code',piece->>'order_code','amount_pen',due,
      'reason','Ticket '||tid::text||' · tiempo no utilizado'));
    if not exists(select 1 from cc_internal.finance_order_adjustments adj join public.cc_portal_stream_orders ord on ord.id=adj.order_id
      where adj.request_id=ref and adj.amount_pen=due and ord.order_code=piece->>'order_code' and ord.buyer_id=h.owner_id) then
     raise exception 'No se confirmó el abono. El servicio continúa en pausa.';
    end if;
   end loop;
   select coalesce(sum(balance_pen),0) into balance_after from public.cc_real_service_wallets where user_id=h.owner_id;
   if balance_after-balance_before<>h.refund_pen then
    raise exception 'No se confirmó el saldo de la billetera. Se canceló la operación.';
   end if;
   update cc_internal.sb_order_delivery set lifecycle='CANCELLED',revision=revision+1,updated_at=point where order_id=h.root_id;
   update cc_internal.ticket_service_holds set outcome='REFUNDED',new_end=null where ticket_id=tid;
   summary:='Servicio finalizado. Se abonaron S/ '||h.refund_pen::text||' a tu billetera por el tiempo no utilizado.';
  end if;
  perform cc_internal.support398('status',jsonb_build_object('ticket_id',tid,'status','RESOLVED','request_id',gen_random_uuid()));
  insert into cc_internal.support398_messages(ticket_id,sender_id,request_id,staff,kind,body)
   values(tid,u,gen_random_uuid(),true,'STATUS',summary);
  return jsonb_build_object('saved',true);
 end if;
 return jsonb_build_object('outcome',h.outcome,'paused_at',h.paused_at,'previous_end',h.previous_end,
  'remaining_seconds',extract(epoch from h.previous_end-h.paused_at),'decided_at',h.decided_at,'new_end',h.new_end,
  'parts',h.parts,'refund_pen',h.refund_pen,'can_decide',staff and h.outcome='PAUSED');
end;$$;
revoke all on function cc_internal.ticket_service(text,jsonb) from public,anon,authenticated;
grant execute on function cc_internal.ticket_service(text,jsonb) to authenticated;
create function public.cc_support_service(p_action text,p_data jsonb default '{}') returns jsonb
 language sql security invoker set search_path='' as $$select cc_internal.ticket_service(p_action,p_data)$$;
revoke all on function public.cc_support_service(text,jsonb) from public,anon,authenticated;
grant execute on function public.cc_support_service(text,jsonb) to authenticated;
notify pgrst,'reload schema';
