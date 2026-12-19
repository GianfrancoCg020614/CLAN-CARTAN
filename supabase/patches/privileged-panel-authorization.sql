-- Review and test in an isolated database before creating a release migration.
-- Admission only. Each privileged RPC, policy and Edge Function also needs MFA enforcement.
create or replace function public.cc_privileged_panel_allowed(p_panel text)
returns boolean language plpgsql stable security invoker set search_path = ''
as $function$
declare
 actor uuid := (select auth.uid());
 role_is_admin boolean;
begin
 if actor is null or (select auth.jwt()->>'aal') is distinct from 'aal2' then
  return false;
 end if;

 select exists(select 1 from public.cc_admins a where a.user_id=actor)
 into role_is_admin;

 if p_panel='admin' then return role_is_admin; end if;
 if p_panel is distinct from 'superreseller' or role_is_admin then return false; end if;

 return exists(select 1 from public.cc_portal_super_resellers sr where sr.user_id=actor and sr.enabled)
  and exists(
   select 1 from public.cc_memberships m
   join public.cc_businesses b on b.id=m.business_id
   join public.cc_subscriptions s on s.membership_id=m.id
   where m.user_id=actor and m.status='ACTIVE' and m.role='SUPER_RESELLER'
    and b.code='STREAM_BULLS' and s.status='ACTIVE' and s.start_at<=now() and s.end_at>now()
  )
  and exists(
   select 1
   from jsonb_array_elements(public.cc_portal_my_business_access_v316()->'business_access') as entry(value)
   where value->>'service'='STREAM_BULLS' and value->>'status'='ACTIVE'
    and ((value->>'active_until')::timestamptz>now()
     or (value->>'funding'='COURTESY' and value->>'active_until' is null))
  );
end;
$function$;

revoke all on function public.cc_privileged_panel_allowed(text) from public, anon, authenticated;
grant execute on function public.cc_privileged_panel_allowed(text) to authenticated;
