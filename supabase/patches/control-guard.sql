-- Variante para el portal con doble acceso. No instalar el hook global de
-- privileged-panel-enforcement.sql: bloquearía las compras en sesiones normales.
-- Instalar después de validar el correo. Mantener los controles de rol de cada RPC.
begin;
create schema if not exists cc_api_guard;
grant usage on schema cc_api_guard to anon,authenticated,service_role;
create or replace function cc_api_guard.require_control_session()
returns void language plpgsql stable security invoker set search_path='' as $$
declare
 endpoint text:=trim(both '/' from current_setting('request.path',true));
 actor_panel text;
begin
 if current_user <> 'authenticated' then return; end if;
 if endpoint ~ '^rpc/([a-z0-9]+_)*(admin_)'
    or endpoint in (
     'rpc/cc_stream_delivery_manage','rpc/cc_control_publish','rpc/cc_catalog_add_category',
     'rpc/cc_portal_update_stream_prices','rpc/cc_portal_update_stream_product',
     'rpc/cc_portal_set_stream_product_flyer','rpc/cc_portal_mark_stream_order_delivered',
     'rpc/cc424_save_supplier','rpc/cc424_supplier_profile','rpc/cc_portal_my_stream_prices'
    )
 then
  actor_panel:=cc_internal.privileged_panel_for_actor();
  if actor_panel is null or cc_internal.privileged_email_session_verified(actor_panel) is not true then
   raise exception 'CONTROL_SESSION_REQUIRED' using errcode='42501';
  end if;
 end if;
end $$;
revoke all on function cc_api_guard.require_control_session() from public;
grant execute on function cc_api_guard.require_control_session() to anon,authenticated,service_role;
-- Stop if another pre-request function needs to be composed with this guard.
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
