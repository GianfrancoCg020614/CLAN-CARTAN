-- Validate together with the OTP service and existing authorization in staging.
-- Supplier tools already treat an enabled grant as privileged, even when the
-- plan for other Stream Bull's features expires. Keep those entitlement checks
-- in the existing operations and require OTP for the enabled identity itself.
create or replace function cc_internal.privileged_panel_for_actor()
returns text language sql stable security definer set search_path = ''
as $function$
 select case
  when exists (select 1 from public.cc_admins where user_id=(select auth.uid())) then 'admin'
  when exists (
   select 1 from public.cc_portal_super_resellers where user_id=(select auth.uid()) and enabled
  ) then 'superreseller'
  else null
 end
$function$;

revoke all on function cc_internal.privileged_panel_for_actor() from public,anon,authenticated;
grant usage on schema cc_internal to authenticated;
grant execute on function cc_internal.privileged_panel_for_actor() to authenticated;

-- Admission to the email challenge grants no business privileges.
create or replace function public.cc_privileged_panel_eligible(p_panel text)
returns boolean language sql stable security invoker set search_path = ''
as $function$
 select coalesce(cc_internal.privileged_panel_for_actor()=p_panel,false)
$function$;

revoke all on function public.cc_privileged_panel_eligible(text) from public,anon,authenticated;
grant execute on function public.cc_privileged_panel_eligible(text) to authenticated;
