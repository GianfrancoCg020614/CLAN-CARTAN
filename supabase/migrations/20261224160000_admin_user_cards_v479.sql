-- Administrative directory. Hide only the contact, never delete the login or its ledger.
create table cc_internal.cc479_hidden_contacts (
 user_id uuid primary key references auth.users(id) on delete cascade,
 hidden_at timestamptz not null default now(),
 hidden_by uuid not null
);
alter table cc_internal.cc479_hidden_contacts enable row level security;
revoke all on cc_internal.cc479_hidden_contacts from public, anon, authenticated;

create function cc_internal.cc479_check_admin() returns void
language plpgsql stable security invoker set search_path='' as $$
begin
 if not cc_internal.finance_admin() or not exists (
   select 1 from auth.users where id=auth.uid() and deleted_at is null
      and (banned_until is null or banned_until<=now())
 ) then raise exception 'Solo ADMIN' using errcode='42501'; end if;
end $$;
revoke all on function cc_internal.cc479_check_admin() from public,anon,authenticated;

-- Same balance basis as cc_finance_wallet, including reversals still owed.
create function cc_internal.cc479_balances(who uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 with money as (select
  coalesce((select sum(balance_pen) from public.cc_real_service_wallets where user_id=who),0) gross,
  coalesce((select sum(amount_pen-recovered_pen) from cc_internal.finance_referral_bonuses
    where beneficiary_id=who and status='REVERSAL_PENDING'),0)
  +coalesce((select sum(v.amount_pen-v.recovered_pen) from cc_internal.recharge_reversals v
    join cc_internal.recharge_registry r on r.id=v.rec_id where r.user_id=who),0) debt,
  coalesce((select balance_pen from public.cc_cobra_welcome_bonus_wallets where user_id=who),0)
  +coalesce((select bonus_pen from public.mc_accounts where user_id=who),0)
  +coalesce((select bonus_pen from public.ma_accounts where user_id=who),0) bonus)
 select jsonb_build_object('available_pen',greatest(gross-debt,0),'uncovered_pen',greatest(debt-gross,0),
   'bonus_pen',bonus) from money
$$;
revoke all on function cc_internal.cc479_balances(uuid) from public,anon,authenticated;

create function public.cc479_admin_directory(p_search text default '',p_page integer default 0,
 p_filter text default 'all',p_view text default 'users') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;term text:=translate(lower(btrim(coalesce(p_search,''))),'áéíóúüñ','aeiouun');
begin
 perform cc_internal.cc479_check_admin();
 if p_page is null or p_page not between 0 and 50000 or length(term)>120
  or p_filter is null or p_filter not in ('all','active','soon','expired','blocked','inactive','admin')
  or p_view is null or p_view not in ('users','contacts','hidden')
 then raise exception 'Filtro inválido';end if;
 with base as materialized (
  select u.id user_id,u.email,u.created_at registered_at,u.email_confirmed_at is not null verified_email,
   coalesce(nullif(d.full_name,''),r.display_alias,p.display_name,split_part(u.email,'@',1)) registry_alias,
   c.code registry_code,c.code_number,r.registry_no,d.phone_e164 phone,d.document_type,d.document_number,
   d.region,d.province,d.district,d.country_code,d.updated_at details_version,
   a.user_id is not null is_admin,h.user_id is not null contact_hidden,
   coalesce(u.banned_until>now(),false) blocked,
   cc_internal.business_access_with_courtesy_v409(u.id) business_access
  from auth.users u
  left join public.cc_user_details d on d.user_id=u.id
  left join public.cc_profiles p on p.user_id=u.id
  left join public.cc_clan_codes c on c.user_id=u.id
  left join public.cc_portal_user_registry r on r.user_id=u.id
  left join public.cc_admins a on a.user_id=u.id
  left join cc_internal.cc479_hidden_contacts h on h.user_id=u.id
  where u.deleted_at is null and (p_view='users' or (a.user_id is null and (h.user_id is not null)=(p_view='hidden')))
  and (term='' or position(term in translate(lower(concat_ws(' ',c.code,d.full_name,r.display_alias,p.display_name,u.email,d.phone_e164,d.document_number)),'áéíóúüñ','aeiouun'))>0)
 ), states as materialized (
  select base.*, case when is_admin then 'admin' when blocked then 'blocked'
    when access.due<=now()+interval '7 days' then 'soon'
    when access.live then 'active' when access.expired then 'expired' else 'inactive' end state
  from base cross join lateral (
   select min((b->>'active_until')::timestamptz) filter(where b->>'status'='ACTIVE') due,
     bool_or(b->>'status'='ACTIVE') live, bool_or(b->>'status'='EXPIRED') expired
   from jsonb_array_elements(base.business_access) b
  ) access
 ), filtered as (
  select * from states where p_filter='all' or state=p_filter
 ), paged as (
  select * from filtered order by code_number nulls last,registered_at,user_id limit 20 offset p_page*20
 ), cards as (
  select t.*,coalesce(m.role,'AFFILIATE') role_assigned,coalesce(m.status,'PENDING') membership_status,
   coalesce(sr.enabled,false) super_enabled,
   (select max(sub.end_at) from public.cc_subscriptions sub join public.cc_plans plan on plan.id=sub.plan_id
     where sub.membership_id=m.id and m.status='ACTIVE' and sub.status='ACTIVE' and sub.start_at<=now() and sub.end_at>now()
     and plan.code in ('STREAM_365','STREAM_MONTHLY') and plan.price_pen>0) paid_until,
   (select coalesce(sum(o.price_pen),0) from public.cc_portal_stream_orders o
     where o.buyer_id=t.user_id and o.status in ('PAID_AWAITING_DELIVERY','FULFILLED')) purchases_pen
  from paged t left join public.cc_businesses b on b.code='STREAM_BULLS'
  left join public.cc_memberships m on m.user_id=t.user_id and m.business_id=b.id
  left join public.cc_portal_super_resellers sr on sr.user_id=t.user_id
 )
 select jsonb_build_object('rows',coalesce((select jsonb_agg(to_jsonb(cards)||cc_internal.cc479_balances(user_id)
   order by code_number nulls last, registered_at,user_id) from cards),'[]'::jsonb),
  'counts',coalesce((select jsonb_object_agg(state,n) from (select state,count(*) n from states group by state) grouped),'{}'::jsonb),
  'total',(select count(*) from states),'matches',(select count(*) from filtered),'server_time',now()) into result;
 return result;
end $$;
revoke all on function public.cc479_admin_directory(text,integer,text,text) from public,anon;
grant execute on function public.cc479_admin_directory(text,integer,text,text) to authenticated;

-- Called under the signed-in admin's JWT. Protected accounts are never targets.
create function public.cc479_admin_target(p_target uuid) returns boolean
language plpgsql stable security definer set search_path='' as $$
begin
 perform cc_internal.cc479_check_admin();
 return p_target is not null and p_target<>auth.uid()
  and exists(select 1 from auth.users where id=p_target and deleted_at is null)
  and not exists(select 1 from public.cc_admins where user_id=p_target);
end $$;
revoke all on function public.cc479_admin_target(uuid) from public,anon;
grant execute on function public.cc479_admin_target(uuid) to authenticated;

create function public.cc479_admin_contact(p_target uuid,p_action text,p_name text default null,
 p_phone text default null,p_version timestamptz default null) returns boolean
language plpgsql security definer set search_path='' as $$
declare nam text:=btrim(p_name); phone text:=nullif(btrim(p_phone),''); current_version timestamptz;
begin
 if not public.cc479_admin_target(p_target) then raise exception 'Usuario protegido' using errcode='42501';end if;
 if p_action='remove' then
  insert into cc_internal.cc479_hidden_contacts(user_id,hidden_by) values(p_target,auth.uid()) on conflict do nothing;
 elsif p_action='restore' then
  delete from cc_internal.cc479_hidden_contacts where user_id=p_target;
 elsif p_action='edit' then
  if nam is null or length(nam) not between 2 and 80 or nam~'[<>[:cntrl:]]'
   or (phone is not null and phone!~'^[+][1-9][0-9]{7,14}$')
  then raise exception 'Revisa el nombre y el número con prefijo internacional';end if;
  select updated_at into current_version from public.cc_user_details where user_id=p_target for update;
  if current_version is distinct from p_version then raise exception 'La ficha cambió. Actualiza antes de editar.';end if;
  if found then
   update public.cc_user_details set full_name=nam,phone_e164=phone,updated_at=clock_timestamp() where user_id=p_target;
  else
   insert into public.cc_user_details(user_id,full_name,phone_e164) values (p_target,nam,phone);
  end if;
  update public.cc_portal_user_registry set display_alias=nam where user_id=p_target;
 else raise exception 'Acción no admitida';end if;
 return true;
end $$;
revoke all on function public.cc479_admin_contact(uuid,text,text,text,timestamptz) from public,anon;
grant execute on function public.cc479_admin_contact(uuid,text,text,text,timestamptz) to authenticated;

-- Keep creation and confirmation atomic. The existing ledger routine enforces
-- the unique bank reference, readiness, account, currency, and receipt rules.
create function public.cc479_admin_credit(p_target uuid,p_amount numeric,p_method text,
 p_request uuid,p_reference text,p_confirmed boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare tx text:=btrim(coalesce(p_reference,'')); bank text; req uuid;
 prior public.cc_manual_recharge_requests%rowtype; duplicate boolean:=false; granted jsonb;
begin
 if not public.cc479_admin_target(p_target) then raise exception 'Usuario protegido' using errcode='42501';end if;
 if p_request is null or p_method is null or p_method not in ('lemon','transfer','gift')
  or p_confirmed is not true or p_amount is null or p_amount<>round(p_amount,2)
  or p_amount>1000 or p_amount<(case when p_method='gift' then 0.01 else 5 end)
  or not exists(select 1 from auth.users where id=p_target and email_confirmed_at is not null
    and (banned_until is null or banned_until<=now()))
 then raise exception 'Comprueba el usuario, el importe y la confirmación';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('cc479:'||p_request::text,0));
 select * into prior from public.cc_manual_recharge_requests where id=p_request;
 if p_method='gift' then
  if found then raise exception 'Solicitud ya utilizada';end if;
  granted:=public.cc394_admin_grant_shared_bonus(p_target,p_amount,p_request,tx);
  if (granted->>'confirmed')::boolean is not true then raise exception 'No se confirmó el bono';end if;
  duplicate:=(granted->>'already_processed')::boolean;
 else
  bank:=case when p_method='lemon' then 'Lemon' else 'Transferencia' end;
  if length(tx) not between 8 and 120 or tx~'[<>[:cntrl:]]' then raise exception 'Referencia bancaria inválida';end if;
  if prior.id is not null then
   if prior.status<>'APPROVED' or prior.user_id<>p_target or prior.amount_pen<>p_amount
     or prior.reviewed_by is distinct from auth.uid() or prior.source_bank is distinct from bank
     or prior.bank_transaction_id is distinct from lower(tx)
   then raise exception 'No se puede reutilizar esta solicitud';end if;
   duplicate:=true;
  else
   if exists(select 1 from public.cc_admin_promo_grants where request_id=p_request)
    or not exists(select 1 from public.cc_admin_manual_recharge_status_v189() where enabled)
   then raise exception 'No se puede confirmar esta recarga';end if;
   req:=public.cc_admin_create_manual_recharge_for_user(p_target,'STREAM_BULLS',p_amount,p_request,tx);
   if req is distinct from p_request or public.cc_admin_decide_manual_recharge_v189(req,true,tx,bank,true) is not true
   then raise exception 'No se pudo confirmar el ingreso. Revisa las recargas.';end if;
  end if;
 end if;
 return cc_internal.cc479_balances(p_target)||jsonb_build_object('confirmed',true,
   'already_processed',duplicate,'request_id',p_request,'method',p_method,'amount_pen',p_amount);
end $$;
revoke all on function public.cc479_admin_credit(uuid,numeric,text,uuid,text,boolean) from public,anon;
grant execute on function public.cc479_admin_credit(uuid,numeric,text,uuid,text,boolean) to authenticated;
