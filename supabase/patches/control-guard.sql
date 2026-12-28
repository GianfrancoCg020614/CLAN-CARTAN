-- Only panel operations require a verified session. Preserve anonymous browsing,
-- personal wallets, payments, buyer codes and owner-only business operations.
begin;
-- Prevent direct use of older publishing entry points outside the verified wrapper.
do $$
declare f regprocedure;
begin
 for f in select oid::regprocedure from pg_proc where pronamespace='public'::regnamespace
  and proname in ('cc_portal_publish_stream_product','cc_portal_publish_stream_product_v2')
 loop execute format('revoke execute on function %s from public,anon,authenticated',f);end loop;
end $$;
create schema if not exists cc_api_guard;
revoke all on schema cc_api_guard from public;
grant usage on schema cc_api_guard to anon,authenticated,service_role;
create or replace function cc_api_guard.require_control_session()
returns void language plpgsql stable security invoker set search_path='' as $$
declare
 endpoint text:=trim(both '/' from current_setting('request.path',true));
begin
 if current_user <> 'authenticated' then return; end if;
 if endpoint ~ '^rpc/([a-z0-9]+_)*admin(_|$)'
    or endpoint in (
     'rpc/cc_stream_delivery_manage','rpc/cc_control_publish','rpc/cc_catalog_add_category',
     'rpc/cc_portal_update_stream_prices','rpc/cc_portal_update_stream_product',
     'rpc/cc_portal_set_stream_product_flyer','rpc/cc_portal_mark_stream_order_delivered',
     'rpc/cc424_save_supplier','rpc/cc424_supplier_profile','rpc/cc_portal_my_stream_prices',
     'rpc/cc_stream_mail_capabilities','rpc/cc_recharge_mail_capabilities',
     'rpc/cc_portal_create_liquidation_v194','rpc/cc_portal_liquidations_v194',
     'rpc/cc_portal_record_liquidation_payment_v194','rpc/cc_portal_sales_report_v194',
     'rpc/cc393_manual_binance_credit','rpc/cc430_external_grant','rpc/cc_finance_report',
     'rpc/cc_recharge_schedule_config','rpc/cc_recharge_schedule_status'
    )
 then
  -- The RPC itself still checks the role, plan, actor and resource owner.
  if public.cc_control_session() is null then
   raise exception 'CONTROL_SESSION_REQUIRED' using errcode='42501';
  end if;
 end if;
end $$;
revoke all on function cc_api_guard.require_control_session() from public;
grant execute on function cc_api_guard.require_control_session() to anon,authenticated,service_role;
do $$
begin
 if exists(select 1 from pg_db_role_setting s cross join lateral unnest(s.setconfig) c
  where s.setrole in (0,'authenticator'::regrole) and c like 'pgrst.db_pre_request=%'
  and c <> 'pgrst.db_pre_request=cc_api_guard.require_control_session')
 then raise exception 'Revisar el hook de PostgREST existente antes de instalar';end if;
end $$;
alter role authenticator set pgrst.db_pre_request='cc_api_guard.require_control_session';
notify pgrst,'reload config';
commit;
