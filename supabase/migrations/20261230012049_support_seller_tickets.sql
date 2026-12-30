-- Only outage tickets are shared with the original seller, through verified Control.
-- Keep personal inquiries in the existing owner/ADMIN channel.
alter table cc_internal.support398_messages add column from_seller boolean not null default false;
alter table cc_internal.ticket_service_holds
 add column review_requested_at timestamptz,
 add column review_requested_by uuid references auth.users(id);

-- Check both the purchase and the root fulfillment for renewals. This helper
-- is private and runs within the existing security-definer RPCs and file policy.
create function cc_internal.owns_support_sale(p_ticket uuid) returns boolean
language sql stable security invoker set search_path='' as $$
 select exists(
  select 1 from cc_internal.ticket_service_holds h
  join cc_internal.support398_tickets t on t.id=h.ticket_id and t.owner_id=h.owner_id
  join public.cc_portal_stream_orders sold on sold.id=t.order_id and sold.buyer_id=h.owner_id
  join public.cc_portal_stream_orders root on root.id=h.root_id and root.buyer_id=h.owner_id
  where h.ticket_id=p_ticket and h.owner_id<>auth.uid()
    and sold.seller_id=auth.uid() and root.seller_id=sold.seller_id
    and public.cc_control_session()='superreseller'
 )
$$;
revoke all on function cc_internal.owns_support_sale(uuid) from public,anon,authenticated;

create or replace function cc_internal.support398(p_action text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); a boolean; sales boolean:=false; provider boolean:=false; t cc_internal.support398_tickets; req uuid; v_body text; file_path text; result jsonb; lim integer; cursor_id bigint;
begin
 if u is null then raise exception 'Inicia sesión para consultar soporte' using errcode='42501';end if;
 a:=cc_internal.finance_admin();
 if p_action='context' then return jsonb_build_object('admin',a,'seller',coalesce(public.cc_control_session()='superreseller',false));end if;
 if p_action='list' then
  sales:=coalesce(p_data->>'queue'='sales',false);
  if sales and public.cc_control_session() is distinct from 'superreseller' then
   raise exception 'Verifica tu acceso de Súper Reseller en Control.' using errcode='42501';
  end if;
  lim:=least(greatest(coalesce((p_data->>'limit')::int,20),1),50);
  select coalesce(jsonb_agg(x),'[]'::jsonb) into result from (
   select q.id,q.business,q.reason,q.subject,q.status,q.created_at,q.updated_at,q.order_id,q.order_code,q.order_title,
    case when not sales then q.owner_id end as owner_id,
    coalesce(nullif(d.full_name,''),nullif(p.display_name,''),case when sales then 'Cliente' else split_part(c.email,'@',1) end) as customer_name,
    case when a then c.email end as customer_email,
    (h.outcome='PAUSED' and h.review_requested_at is not null) as review_pending,
    (select m.body from cc_internal.support398_messages m where m.ticket_id=q.id order by m.id desc limit 1) as preview
   from cc_internal.support398_tickets q
   join auth.users c on c.id=q.owner_id left join public.cc_user_details d on d.user_id=q.owner_id left join public.cc_profiles p on p.user_id=q.owner_id
   left join cc_internal.ticket_service_holds h on h.ticket_id=q.id
   where (case when sales then h.ticket_id is not null and cc_internal.owns_support_sale(q.id)
               else q.owner_id=u or a end) and q.status=coalesce(p_data->>'status','OPEN')
    and (coalesce(p_data->>'query','')='' or q.subject ilike '%'||left(p_data->>'query',100)||'%' or q.id::text ilike '%'||left(p_data->>'query',100)||'%' or concat_ws(' ',d.full_name,p.display_name,case when not sales then c.email end,q.order_code) ilike '%'||left(p_data->>'query',100)||'%')
    and (not(p_data ? 'before') or (q.updated_at,q.id)<((p_data->>'before')::timestamptz,(p_data->>'before_id')::uuid))
   order by q.updated_at desc,q.id desc limit lim
  )x;return result;
 end if;
 if p_action='create' then
  req:=(p_data->>'request_id')::uuid;v_body:=btrim(p_data->>'body');
  if req is null or v_body is null or length(v_body) not between 1 and 4000 then raise exception 'Escribe tu consulta (máximo 4000 caracteres)';end if;
  insert into cc_internal.support398_tickets(id,owner_id,business,reason,subject)
   values(req,u,p_data->>'business',p_data->>'reason',btrim(p_data->>'subject')) on conflict(id) do nothing;
  select * into t from cc_internal.support398_tickets where id=req for update;
  if t.owner_id is distinct from u then raise exception 'Consulta no disponible' using errcode='42501';end if;
  insert into cc_internal.support398_messages(ticket_id,sender_id,request_id,staff,body) values(req,u,req,false,v_body) on conflict(sender_id,request_id) do nothing;
  return to_jsonb(t);
 end if;
 select * into t from cc_internal.support398_tickets where id=(p_data->>'ticket_id')::uuid for update;
 if t.id is not null and t.owner_id<>u and not a then
  provider:=cc_internal.owns_support_sale(t.id);
 end if;
 if t.id is null or (t.owner_id<>u and not a and not provider) then raise exception 'Consulta no disponible' using errcode='42501';end if;
 if p_action='thread' then
  cursor_id:=coalesce((p_data->>'before_id')::bigint,9223372036854775807);
  select coalesce(jsonb_agg(x order by x.id),'[]'::jsonb) into result from (
   select id,ticket_id,case when not provider then sender_id end as sender_id,
    staff,from_seller,kind,body,attachment,created_at from cc_internal.support398_messages
   where ticket_id=t.id and id<cursor_id order by id desc limit 50
  )x;return jsonb_build_object('ticket',case when provider then to_jsonb(t)-'owner_id' else to_jsonb(t) end,'messages',result);
 end if;
 if p_action='send' then
  if provider and t.status<>'OPEN' then raise exception 'El ticket ya está resuelto.';end if;
  req:=(p_data->>'request_id')::uuid;v_body:=btrim(p_data->>'body');
  if req is null or v_body is null or length(v_body) not between 1 and 4000 then raise exception 'Escribe un mensaje (máximo 4000 caracteres)';end if;
  file_path:=nullif(p_data->>'attachment','');
  if file_path is not null and (split_part(file_path,'/',1)<>t.id::text or not exists(select 1 from storage.objects o where o.bucket_id='cc-support398' and o.name=file_path and o.owner_id=u::text)) then raise exception 'Adjunto no disponible';end if;
  insert into cc_internal.support398_messages(ticket_id,sender_id,request_id,staff,from_seller,body,attachment)
   values(t.id,u,req,a or provider,provider,v_body,file_path) on conflict(sender_id,request_id) do nothing;
  if not found then
   if not exists(select 1 from cc_internal.support398_messages where sender_id=u and request_id=req and ticket_id=t.id and support398_messages.body=v_body and attachment is not distinct from file_path) then raise exception 'Solicitud ya utilizada';end if;
  else update cc_internal.support398_tickets set updated_at=clock_timestamp(),status='OPEN' where id=t.id;end if;
  return jsonb_build_object('ok',true);
 end if;
 if p_action='status' then
  if not a then raise exception 'Solo ADMIN puede resolver consultas' using errcode='42501';end if;
  if p_data->>'status' not in ('OPEN','RESOLVED') or p_data->>'status' is null then raise exception 'Estado inválido';end if;
  if t.status<>p_data->>'status' then
   update cc_internal.support398_tickets set status=p_data->>'status',updated_at=clock_timestamp() where id=t.id;
   insert into cc_internal.support398_messages(ticket_id,sender_id,request_id,staff,kind,body) values(t.id,u,(p_data->>'request_id')::uuid,true,'STATUS',case p_data->>'status' when 'RESOLVED' then 'Consulta solucionada por ADMIN' else 'Consulta reabierta por ADMIN' end);
  end if;
  return jsonb_build_object('ok',true);
 end if;
 raise exception 'Acción de soporte no válida';
end;$$;

create or replace function cc_internal.support398_file_access(p_path text) returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from cc_internal.support398_tickets t
 where t.id=case when split_part(p_path,'/',1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then split_part(p_path,'/',1)::uuid else null end and (t.owner_id=auth.uid() or cc_internal.finance_admin() or cc_internal.owns_support_sale(t.id)))
$$;

create or replace function cc_internal.ticket_service(p_action text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' set timezone='UTC' as $$
declare
 u uuid:=auth.uid(); staff boolean; provider boolean:=false; tid uuid; chosen uuid; root uuid;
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
 if p_action is null or p_action not in ('report','details','resume','refund','review') then
  raise exception 'Acción de soporte no válida.';
 end if;
 tid:=(p_data->>'ticket_id')::uuid;
 if tid is null then raise exception 'Falta el ticket.';end if;
 if p_action<>'details' then
  -- Serialize seller resolutions with administrative refunds and settlements.
  perform pg_advisory_xact_lock(hashtextextended('CC-FINANCE-V320',0));
 end if;
 staff:=coalesce(cc_internal.finance_admin() and public.cc_control_session()='admin',false);
 if p_action in ('resume','details','review') and not staff then
  provider:=cc_internal.owns_support_sale(tid);
 end if;
 if p_action='refund' and not staff then
  raise exception 'Solo el ADMIN verificado en /control puede aprobar reembolsos.' using errcode='42501';
 end if;
 if (p_action='resume' and not (staff or provider)) or (p_action='review' and not provider) then
  raise exception 'Se requiere el vendedor verificado del pedido o el ADMIN.' using errcode='42501';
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
  select * into h from cc_internal.ticket_service_holds where ticket_id=tid and (owner_id=u or staff or provider);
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
  if p_action='review' then
   if h.review_requested_at is not null then return jsonb_build_object('already_processed',true);end if;
   update cc_internal.ticket_service_holds set review_requested_at=point,review_requested_by=u where ticket_id=tid;
   update cc_internal.support398_tickets set updated_at=point where id=tid;
   insert into cc_internal.support398_messages(ticket_id,sender_id,request_id,staff,from_seller,kind,body)
    values(tid,u,gen_random_uuid(),true,true,'STATUS','El Súper Reseller solicitó al ADMIN revisar un posible reembolso. El servicio sigue en pausa.');
   return jsonb_build_object('saved',true);
  end if;
  if provider and h.review_requested_at is not null then
   raise exception 'Este caso está en revisión. Solo el ADMIN puede decidir.';
  end if;
  end_at:=point+(h.previous_end-h.paused_at);
  -- Release the guard inside this transaction only. An error in any credit,
  -- state or message rolls everything back to the original paused state.
  update cc_internal.ticket_service_holds set outcome='RESUMED',decided_by=u,decided_at=point,new_end=end_at
   where ticket_id=tid;
  if p_action='resume' then
   update cc_internal.sb_order_delivery set lifecycle='ACTIVE',valid_until=end_at,updated_at=point where order_id=h.root_id;
   summary:='Servicio reanudado. Nuevo vencimiento en Perú: '||to_char(end_at at time zone 'America/Lima','DD/MM/YYYY HH24:MI:SS')||'.';
  elsif p_action='refund' and staff then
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
  else
   raise exception 'Decisión no autorizada.' using errcode='42501';
  end if;
  if provider then
   update cc_internal.support398_tickets set status='RESOLVED',updated_at=point where id=tid;
   summary:='Solucionado por el Súper Reseller. '||summary;
  else
   perform cc_internal.support398('status',jsonb_build_object('ticket_id',tid,'status','RESOLVED','request_id',gen_random_uuid()));
  end if;
  insert into cc_internal.support398_messages(ticket_id,sender_id,request_id,staff,from_seller,kind,body)
   values(tid,u,gen_random_uuid(),true,provider,'STATUS',summary);
  return jsonb_build_object('saved',true);
 end if;
 return jsonb_build_object('outcome',h.outcome,'paused_at',h.paused_at,'previous_end',h.previous_end,
  'remaining_seconds',extract(epoch from h.previous_end-h.paused_at),'decided_at',h.decided_at,'new_end',h.new_end,
  'parts',case when provider then '[]'::jsonb else h.parts end,
  'refund_pen',case when not provider then h.refund_pen end,
  'seller',provider,'review_pending',h.review_requested_at is not null and h.outcome='PAUSED',
  'can_resume',h.outcome='PAUSED' and (staff or (provider and h.review_requested_at is null)),
  'can_decide',staff and h.outcome='PAUSED');
end;$$;

-- Keep the original grants. No seller access to financial functions or tables.
revoke all on function cc_internal.support398(text,jsonb) from public,anon,authenticated;
notify pgrst,'reload schema';
