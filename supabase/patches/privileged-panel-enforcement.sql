-- Staging only. Install after privileged-panel-authorization.sql and
-- privileged-panel-email-otp.sql. Activate the PostgREST hook only after the
-- routes, mail configuration and other server paths pass the rollout checks.
create function cc_internal.privileged_request_allowed()
returns boolean language plpgsql stable security invoker set search_path='' as $$
declare
 panel text := cc_internal.privileged_panel_for_actor();
begin
 if auth.uid() is null then return false; end if;
 if panel is null then return true; end if;
 return cc_internal.privileged_email_session_verified(panel);
end
$$;
revoke all on function cc_internal.privileged_request_allowed() from public,anon,authenticated;
grant execute on function cc_internal.privileged_request_allowed() to authenticated;

-- For handlers that authenticate a user and then perform work as service_role.
-- No caller-provided identity, session or role parameters.
create function public.cc_privileged_request_allowed()
returns boolean language sql stable security invoker set search_path='' as $$
 select cc_internal.privileged_request_allowed()
$$;
revoke all on function public.cc_privileged_request_allowed() from public,anon,authenticated;
grant execute on function public.cc_privileged_request_allowed() to authenticated;

create schema cc_api_guard;
revoke all on schema cc_api_guard from public;
grant usage on schema cc_api_guard to anon,authenticated,service_role;

create function cc_api_guard.require_privileged_email_for_data_api()
returns void language plpgsql stable security invoker set search_path='' as $$
declare
 panel text;
begin
 if current_user <> 'authenticated' then return; end if;
 -- Only the two parameter-restricted admission/status calls can run without OTP.
 if current_setting('request.method',true)='POST'
  and current_setting('request.path',true) in (
   '/rpc/cc_privileged_panel_eligible','/rpc/cc_privileged_request_allowed'
  )
 then return; end if;

 panel := cc_internal.privileged_panel_for_actor();
 if panel is not null and not cc_internal.privileged_email_session_verified(panel) then
  raise exception 'CC_PRIVILEGED_OTP_REQUIRED' using errcode='PT403',detail=panel;
 end if;
end
$$;
revoke all on function cc_api_guard.require_privileged_email_for_data_api() from public,anon,authenticated;
grant execute on function cc_api_guard.require_privileged_email_for_data_api() to anon,authenticated,service_role;

-- Storage has its own gateway. Existing permissive policies still determine
-- access to objects after this session requirement is satisfied.
create policy cc_require_privileged_email_on_storage on storage.objects
as restrictive for all to authenticated
using ((select cc_internal.privileged_request_allowed()))
with check ((select cc_internal.privileged_request_allowed()));

-- Activation (after verifying the exact PostgREST settings for this environment):
-- alter role authenticator set pgrst.db_pre_request='cc_api_guard.require_privileged_email_for_data_api';
-- notify pgrst,'reload config';
