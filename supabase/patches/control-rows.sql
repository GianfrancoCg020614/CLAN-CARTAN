-- Existing permissive policies remain in force. Restrictive policies remove
-- cross-account visibility from personal sessions, without granting any access.
begin;
create policy cc_control_orders on public.cc_portal_stream_orders as restrictive for select to authenticated
 using (buyer_id=(select auth.uid()) or (select public.cc_control_session())='admin'
   or (seller_id=(select auth.uid()) and (select public.cc_control_session())='superreseller'));
create policy cc_control_products on public.cc_portal_stream_products as restrictive for select to authenticated
 using (status='ACTIVE' or (select public.cc_control_session())='admin'
   or (seller_id=(select auth.uid()) and (select public.cc_control_session())='superreseller'));
create policy cc_control_settlements on public.cc_portal_super_liquidations_v194 as restrictive for select to authenticated
 using ((select public.cc_control_session()) is not null);
create policy cc_control_membership_update on public.cc_memberships as restrictive for update to authenticated
 using ((select public.cc_control_session())='admin') with check ((select public.cc_control_session())='admin');
create policy cc_control_subscriptions on public.cc_subscriptions as restrictive for select to authenticated
 using ((select public.cc_control_session())='admin' or exists(
   select 1 from public.cc_memberships m where m.id=cc_subscriptions.membership_id and m.user_id=(select auth.uid())));
create policy cc_control_finance_policy on public.cc_binance_personal_policy as restrictive for select to authenticated
 using ((select public.cc_control_session())='admin');
create policy cc_control_invitations on public.mc_invitation_attributions as restrictive for select to authenticated
 using (registered_user_id=(select auth.uid()) or inviter_user_id=(select auth.uid()) or (select public.cc_control_session())='admin');
do $policies$
declare tbl text; owner_key text;
begin
 for tbl,owner_key in select tab,col from (values
   ('user_id',array['cc_manual_payment_notifications','cc_marketing_consent_history','cc_marketing_consents',
   'cc_memberships','cc_portal_role_trials','cc_portal_stream_memberships_paid','cc_portal_super_resellers',
   'cc_profiles','cc_service_wallet_transfers','cc_service_wallets','cc_test_topup_requests',
   'cc_wallet_test_ledger','cc_wallets','cy_access_periods','ma_accounts','ma_wallets','mc_accounts','mc_real_transfer_requests']),
   ('owner_id',array['cy_clients','cy_installments','cy_loan_collateral','cy_loan_corrections','cy_loan_extensions','cy_loans','cy_payments']),
   ('reseller_id',array['ma_bonus_events','ma_subscription_events','mc_bonus_events','mc_carts','mc_movements','mc_people','mc_recharge_intents','mc_stays','mc_subscription_events']),
   ('recipient_id',array['cc_admin_promo_grants','cc_admin_verified_personal_topups'])
 ) scopes(col,tableset) cross join lateral unnest(tableset) as rel(tab)
 loop
  execute format('create policy cc_control_personal on public.%I as restrictive for select to authenticated
   using (%I=(select auth.uid()) or (select public.cc_control_session())=''admin'')',tbl,owner_key);
 end loop;
end $policies$;
create policy cc_control_art on storage.objects as restrictive for insert to authenticated
 with check (bucket_id not in ('cc-stream-flyers','cc-stream-supplier-logos') or (select public.cc_control_session())='superreseller');
create policy cc_control_proofs on storage.objects as restrictive for select to authenticated
 using (bucket_id<>'cc-financial-proofs' or (select public.cc_control_session())='admin');

-- In personal mode the same user sees only purchases, never the seller's side
-- of the order, reseller fees, or arbitrary order numbers.
create or replace function public.cc_portal_my_stream_orders(p_limit integer default 100)
 returns table(id uuid,checkout_key uuid,buyer_id uuid,seller_id uuid,title text,price_pen numeric,
  admin_fee_pen numeric,seller_payable_pen numeric,seller_whatsapp text,status text,created_at timestamptz)
 language sql stable security definer set search_path='' as $$
 with caller as materialized (select auth.uid() uid, public.cc_control_session() panel)
 select o.id,o.checkout_key,o.buyer_id,o.seller_id,o.title,o.price_pen,
  case when c.panel='admin' or (c.panel='superreseller' and o.seller_id=c.uid) then o.admin_fee_pen end,
  case when c.panel='admin' or (c.panel='superreseller' and o.seller_id=c.uid) then o.seller_payable_pen end,
  o.seller_whatsapp,o.status,o.created_at
 from public.cc_portal_stream_orders o cross join caller c
 where c.uid is not null and (o.buyer_id=c.uid or (c.panel='superreseller' and o.seller_id=c.uid) or c.panel='admin')
 order by o.created_at desc limit least(greatest(coalesce(p_limit,100),1),200)
$$;
create or replace function public.cc_stream_my_order_codes()
 returns setof jsonb language sql stable security definer set search_path='' as $$
 with caller as materialized (select auth.uid() uid,public.cc_control_session() panel)
 select jsonb_build_object('id',o.id,'order_code',o.order_code) from public.cc_portal_stream_orders o cross join caller c
 where c.uid is not null and (o.buyer_id=c.uid or (c.panel='superreseller' and o.seller_id=c.uid) or c.panel='admin')
 order by o.created_at desc limit 200
$$;

-- Retain the personal branches of mixed functions (tickets, payments and
-- memberships). Fail before rollout on drift instead of replacing unknown code.
do $mixed$
declare f regprocedure; src text; prior text; gated text;
begin
 for f,prior in select * from (values
  ('public.cc393_quote_details(text)'::regprocedure,'cc_internal.finance_admin()'),
  ('public.cc_recharge_identity_map()'::regprocedure,'cc_internal.finance_admin()'),
  ('cc_internal.support398(text,jsonb)'::regprocedure,'cc_internal.finance_admin()'),
  ('cc_internal.support398_file_access(text)'::regprocedure,'cc_internal.finance_admin()'),
  ('public.cc430_external_status(uuid)'::regprocedure,'exists(select 1 from public.cc_admins where user_id=actor)'),
  ('public.cc_bonus_activate_membership(text,uuid,numeric,uuid)'::regprocedure,'exists(select 1 from public.cc_admins where user_id=actor)')
 ) ops(proc,fragment)
 loop
  src:=pg_get_functiondef(f);
  if strpos(src,prior)=0 or strpos(src,'cc_control_session()')>0 then raise exception 'Revisar función %',f;end if;
  gated:='('||prior||' and public.cc_control_session() is not distinct from ''admin'')';
  execute replace(src,prior,gated);
 end loop;
end $mixed$;
commit;
