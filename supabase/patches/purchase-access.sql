-- One individually authorized service access per sold unit. All values live in
-- Vault. The catalog, order summaries and transaction responses carry no secrets.
create table cc_internal.purchase_access (
 id uuid primary key,
 product_id uuid not null references public.cc_portal_stream_products(id),
 seller_id uuid not null,
 secret_id uuid not null unique references vault.secrets(id),
 order_id uuid unique references public.cc_portal_stream_orders(id),
 account_id uuid,
 created_at timestamptz not null default clock_timestamp(),
 assigned_at timestamptz,
 paused boolean not null default false,
 check ((assigned_at is null)=(order_id is null))
);
create index purchase_ready on cc_internal.purchase_access(product_id,seller_id,created_at,id) where order_id is null;
alter table cc_internal.purchase_access enable row level security;
revoke all on cc_internal.purchase_access from public,anon,authenticated;

create function cc_internal.purchase_phone(p_seller uuid,p_fallback text)
returns text language sql stable security invoker set search_path='' as $$
 select coalesce((select substr(d.phone_e164,2) from public.cc_user_details d
  where d.user_id=p_seller and d.phone_e164 ~ '^[+][1-9][0-9]{7,14}$'),
  case when p_fallback ~ '^[+]?[1-9][0-9]{7,14}$' then ltrim(p_fallback,'+') end)
$$;
revoke all on function cc_internal.purchase_phone(uuid,text) from public,anon,authenticated;

-- No plaintext or Vault identifiers in these metadata or the notification path.
create function cc_internal.purchase_info(p_order uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('order_code',o.order_code,'status',o.status,
   'supplier',coalesce(nullif(btrim(s.public_id),''),nullif(btrim(r.display_alias),''),
     'CLAN'||r.registry_no::text,'Vendedor'),
   'seller_whatsapp',cc_internal.purchase_phone(o.seller_id,o.seller_whatsapp),
   'has_access',a.id is not null and o.status='FULFILLED' and parent.status='FULFILLED' and d.lifecycle='ACTIVE'
       and d.valid_from<=now() and d.valid_until>now(),
   'has_code',d.account_id is not null)
 from public.cc_portal_stream_orders o
 left join cc_internal.cc_stream_supplier_profiles s on s.seller_id=o.seller_id
 left join public.cc_portal_user_registry r on r.user_id=o.seller_id
 left join cc_internal.sb_delivery_renewals rn on rn.paid_order_id=o.id
 left join public.cc_portal_stream_orders parent on parent.id=coalesce(rn.root_order_id,o.id)
     and parent.buyer_id=o.buyer_id and parent.seller_id=o.seller_id and parent.product_id=o.product_id
 left join cc_internal.sb_order_delivery d on d.order_id=parent.id
 left join cc_internal.purchase_access a on a.order_id=d.order_id and a.seller_id=o.seller_id
     and a.product_id=o.product_id and a.account_id is not distinct from d.account_id
 where o.id=p_order and o.buyer_id=(select auth.uid())
$$;
revoke all on function cc_internal.purchase_info(uuid) from public,anon,authenticated;

-- Runs inside checkout with the product already locked. The row is consumed
-- once, never recycled after expiration, pause, cancellation or refund.
create function cc_internal.purchase_assign()
returns trigger language plpgsql security invoker set search_path='' as $$
declare o public.cc_portal_stream_orders%rowtype; item uuid;
begin
 if new.lifecycle<>'PENDING' or new.account_id is not null then return new;end if;
 select * into o from public.cc_portal_stream_orders where id=new.order_id and buyer_id=auth.uid()
   and status='PAID_AWAITING_DELIVERY' for update;
 if not found then return new;end if;
 select id into item from cc_internal.purchase_access
  where product_id=o.product_id and seller_id=o.seller_id and order_id is null and not paused
  order by created_at,id limit 1 for update;
 if found then
  update cc_internal.purchase_access set order_id=o.id,assigned_at=now() where id=item and order_id is null;
  if not found then raise exception 'No se pudo reservar el acceso';end if;
  new.lifecycle:='ACTIVE';
  new.valid_from:=now();
  new.valid_until:=now()+new.duration_days*interval '1 day';
  update public.cc_portal_stream_orders set status='FULFILLED',fulfilled_at=now() where id=o.id;
 end if;
 return new;
end $$;
revoke all on function cc_internal.purchase_assign() from public,anon,authenticated;
create trigger purchase_assign before insert on cc_internal.sb_order_delivery
 for each row execute function cc_internal.purchase_assign();

create function cc_internal.order_access(p_action text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid();o public.cc_portal_stream_orders%rowtype;d cc_internal.sb_order_delivery%rowtype;
 target uuid;prod uuid;available integer;req uuid;sid uuid;fields jsonb;phone text;result jsonb;
begin
 if actor is null then raise exception 'Inicia sesión' using errcode='42501';end if;
 if p_action='cards' then
  return (select coalesce(jsonb_agg(to_jsonb(c)||cc_internal.purchase_info(c.id)),'[]'::jsonb)
    from public.cc480_my_delivery_cards() c);
 end if;
 if p_action='view' then
  -- A renewal may reference only this same buyer's original service.
  select * into o from public.cc_portal_stream_orders
   where id=(p_data->>'order_id')::uuid and buyer_id=actor and status='FULFILLED' for share;
  if not found then return null;end if;
  target:=cc_internal.sb_delivery_resolve_order(o.order_code,actor);
  perform 1 from public.cc_portal_stream_orders where id=target and buyer_id=actor and seller_id=o.seller_id
    and product_id=o.product_id and status='FULFILLED' for share;
  if not found then return null;end if;
  select * into d from cc_internal.sb_order_delivery where order_id=target and lifecycle='ACTIVE'
    and valid_from<=now() and valid_until>now() for share;
  if not found or exists(select 1 from cc_internal.ticket_service_holds h
    where h.root_id=target and h.outcome in ('PAUSED','REFUNDED')) then return null;end if;
  if d.account_id is not null and cc_internal.sb_delivery_state(target,actor) is distinct from 'ACTIVE' then return null;end if;
  select v.decrypted_secret::jsonb into result from cc_internal.purchase_access a
    join vault.decrypted_secrets v on v.id=a.secret_id
    where a.order_id=target and a.product_id=o.product_id and a.seller_id=o.seller_id
      and a.account_id is not distinct from d.account_id;
  if result is null then return null;end if;
  insert into cc_internal.sb_delivery_audit(actor_id,order_id,event,status)
    values(actor,target,'VIEW_ACCESS','AVAILABLE');
  return jsonb_build_object('fields',result,'ttl',least(60,extract(epoch from d.valid_until-clock_timestamp())));
 end if;
 if public.cc_control_session() is distinct from 'superreseller' or
   cc_internal.sb_delivery_is_seller(actor) is not true then
  raise exception 'Entra como Súper Reseller en Control' using errcode='42501';end if;
 if p_action='sales' then
  return (select coalesce(jsonb_agg(a.order_id),'[]'::jsonb)
     from (select id from public.cc_portal_stream_orders where seller_id=actor
           order by created_at desc limit 100) o
     join cc_internal.purchase_access a on a.order_id=o.id and a.seller_id=actor);
 end if;
 if p_action='phone' then
  phone:=regexp_replace(coalesce(p_data->>'phone',''),'[[:space:]()-]','','g');
  if phone !~ '^[+]?[1-9][0-9]{7,14}$' then raise exception 'Revisa el WhatsApp y el código de país';end if;
  phone:='+'||ltrim(phone,'+');
  update public.cc_user_details set phone_e164=phone,updated_at=now() where user_id=actor;
  if not found then raise exception 'Completa Mi perfil para registrar tu WhatsApp';end if;
  return jsonb_build_object('phone',phone);
 end if;
 if p_action in ('queue','stock','pause','resume') then
  prod:=(p_data->>'product_id')::uuid;
  select stock into available from public.cc_portal_stream_products
   where id=prod and seller_id=actor for update;
  if not found then raise exception 'Publicación no disponible' using errcode='42501';end if;
  if p_action in ('pause','resume') then
   update cc_internal.purchase_access set paused=(p_action='pause') where product_id=prod and seller_id=actor
    and order_id is null and id=(p_data->>'item_id')::uuid;
   if not found then raise exception 'Este acceso ya no está en espera';end if;
  end if;
  if p_action in ('stock','pause','resume') then
   return (select jsonb_build_object('stock',available,'items',coalesce(jsonb_agg(
     jsonb_build_object('id',a.id,'created_at',a.created_at,'paused',a.paused) order by a.created_at,a.id),'[]'::jsonb))
    from cc_internal.purchase_access a where a.seller_id=actor and a.product_id=prod and a.order_id is null);
  end if;
 elsif p_action='deliver' then
  select * into o from public.cc_portal_stream_orders where id=(p_data->>'order_id')::uuid
    and seller_id=actor and status in ('PAID_AWAITING_DELIVERY','FULFILLED') for update;
  if not found then raise exception 'Pedido no disponible' using errcode='42501';end if;
  prod:=o.product_id;
  select * into d from cc_internal.sb_order_delivery where order_id=o.id for update;
  if not found or d.lifecycle not in ('PENDING','ACTIVE') or d.valid_until<=now()
    or exists(select 1 from cc_internal.ticket_service_holds where root_id=o.id and outcome in ('PAUSED','REFUNDED'))
    or (d.account_id is not null and cc_internal.sb_delivery_state(o.id,o.buyer_id) is distinct from 'ACTIVE')
   then raise exception 'Este pedido no admite entregas';end if;
 else raise exception 'Acción no disponible';end if;
 if p_data->'authorized' is distinct from 'true'::jsonb then raise exception 'Confirma la autorización comercial';end if;
 req:=(p_data->>'request_id')::uuid;
 if req is null then raise exception 'Falta la referencia de entrega';end if;
 if exists(select 1 from cc_internal.purchase_access a where a.id=req and a.product_id=prod and a.seller_id=actor
    and (p_action='queue' or a.order_id=o.id)) then return jsonb_build_object('saved',true);end if;
 if p_action='queue' and available<=(select count(*) from cc_internal.purchase_access
      where seller_id=actor and product_id=prod and order_id is null and not paused) then
   raise exception 'Ya hay un acceso por unidad disponible. Revisa el stock.';end if;
 if p_action='deliver' and exists(select 1 from cc_internal.purchase_access where order_id=o.id) then
   raise exception 'Este pedido ya tiene credenciales.';end if;
 fields:=jsonb_strip_nulls(jsonb_build_object(
    'login',nullif(btrim(p_data->>'login'),''),
    'password',nullif(p_data->>'password',''),
    'profile',nullif(btrim(p_data->>'profile'),''),
    'pin',nullif(btrim(p_data->>'pin'),''),
    'license',nullif(btrim(p_data->>'license'),'')
 ));
 if (not (fields ? 'login' or fields ? 'license')) or length(fields->>'login')>180
  or (fields ? 'password' and (not fields ? 'login' or length(fields->>'password')>256))
  or length(fields->>'profile')>80 or (fields ? 'pin' and (not fields ? 'profile' or fields->>'pin' !~ '^[0-9]{4,8}$'))
  or (fields ? 'license' and (length(fields->>'license') not between 8 and 200 or fields->>'license' ~ '^[0-9]{1,8}$'))
  or exists(select 1 from jsonb_each_text(fields) f where f.value ~ '[[:cntrl:]]') then
   raise exception 'Revisa los datos del acceso comercial';end if;
 sid:=vault.create_secret(fields::text);
 insert into cc_internal.purchase_access(id,product_id,seller_id,secret_id,order_id,account_id,assigned_at)
 values(req,prod,actor,sid,o.id,d.account_id,case when o.id is not null then now() end);
 if p_action='deliver' then
  if d.lifecycle='PENDING' then
   update cc_internal.sb_order_delivery set lifecycle='ACTIVE',valid_from=now(),
     valid_until=now()+duration_days*interval '1 day',updated_at=now() where order_id=o.id;
  end if;
  update public.cc_portal_stream_orders set status='FULFILLED',fulfilled_at=coalesce(fulfilled_at,now())
   where id=o.id;
 end if;
 return jsonb_build_object('saved',true);
end $$;
revoke all on function cc_internal.order_access(text,jsonb) from public,anon,authenticated;
grant execute on function cc_internal.order_access(text,jsonb) to authenticated;
create function public.cc_order_access(p_action text,p_data jsonb default '{}')
returns jsonb language sql security invoker set search_path='' as $$
 select cc_internal.order_access(p_action,p_data)
$$;
revoke all on function public.cc_order_access(text,jsonb) from public,anon,authenticated;
grant execute on function public.cc_order_access(text,jsonb) to authenticated;
notify pgrst,'reload schema';
