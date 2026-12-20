#!/usr/bin/env bash
# Disposable fixture database. Never connects to the project's Supabase.
set -euo pipefail
cd "$(dirname "$0")/.."
ports=()
if test -n "${CC_OTP_POSTGREST:-}"; then ports=(-p 127.0.0.1::5432); fi
db=$(docker run --rm -d "${ports[@]}" -e POSTGRES_HOST_AUTH_METHOD=trust postgres:16-alpine)
hook_pid=''
cleanup() {
 if test -n "$hook_pid"; then kill "$hook_pid" 2>/dev/null || true; fi
 docker stop "$db" >/dev/null
}
trap cleanup EXIT
ready=false
for attempt in {1..30}; do
 if docker exec "$db" pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1; then ready=true; break; fi
 sleep 1
done
"$ready"
{
cat <<'SQL'
create role anon;
create role authenticated;
create role service_role bypassrls;
create role authenticator noinherit login;
grant anon,authenticated,service_role to authenticator;
create schema auth;
create schema cc_internal;
create schema storage;
create table auth.users(id uuid primary key);
create table auth.sessions(id uuid primary key,user_id uuid not null references auth.users,not_after timestamptz);
create function auth.uid() returns uuid language sql as $$ select coalesce(nullif(current_setting('test.uid',true),''),nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;
create function auth.jwt() returns jsonb language sql as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,jsonb_build_object('session_id',current_setting('test.session',true))) $$;
grant usage on schema auth to authenticated;
create table public.fixture_portal_data(label text);
insert into public.fixture_portal_data values ('value');
grant select on public.fixture_portal_data to authenticated;
create function public.fixture_portal_rpc() returns text language sql stable as $$select 'value'::text$$;
grant execute on function public.fixture_portal_rpc() to authenticated;
create table public.cc_admins(user_id uuid);
create table public.cc_portal_super_resellers(user_id uuid,enabled boolean);
create table storage.objects(id integer primary key);
insert into storage.objects values (1);
alter table storage.objects enable row level security;
grant usage on schema storage to authenticated;
grant select on storage.objects to authenticated;
create policy fixture_existing_access on storage.objects for select to authenticated using (true);
insert into auth.users select format('00000000-0000-0000-0000-%s', lpad(n::text,12,'0'))::uuid from generate_series(1,3)n;
insert into auth.sessions(id,user_id) values
 ('00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000001'),
 ('00000000-0000-0000-0000-000000000012','00000000-0000-0000-0000-000000000001'),
 ('00000000-0000-0000-0000-000000000013','00000000-0000-0000-0000-000000000002');
insert into cc_admins values ('00000000-0000-0000-0000-000000000001');
insert into cc_portal_super_resellers values
 ('00000000-0000-0000-0000-000000000001',true),
 ('00000000-0000-0000-0000-000000000002',true),
 ('00000000-0000-0000-0000-000000000003',false);
SQL
cat supabase/patches/privileged-panel-{authorization,email-otp,enforcement}.sql
cat <<'SQL'
set role anon;
select cc_api_guard.require_privileged_email_for_data_api();
set role authenticated;
set test.uid='00000000-0000-0000-0000-000000000003';
do $$ begin
 perform cc_api_guard.require_privileged_email_for_data_api();
 if not cc_privileged_request_allowed() or not exists(select 1 from storage.objects) then
  raise exception 'ordinary account lost access';
 end if;
end $$;
set test.uid='00000000-0000-0000-0000-000000000002';
set test.session='00000000-0000-0000-0000-000000000013';
do $$ begin
 if not cc_privileged_panel_eligible('superreseller') or cc_privileged_panel_eligible('admin')
    or cc_privileged_request_allowed() then raise exception 'wrong reseller access';end if;
end $$;
set test.uid='00000000-0000-0000-0000-000000000001';
set test.session='00000000-0000-0000-0000-000000000011';
set request.method='POST';
set request.path='/rpc/cc_privileged_panel_eligible';
select cc_api_guard.require_privileged_email_for_data_api();
set request.path='/rpc/cc_privileged_panel_eligible_other';
do $$ begin
 begin
  perform cc_api_guard.require_privileged_email_for_data_api();
  raise exception 'unverified Data API access';
 exception when sqlstate 'PT403' then null;
 end;
 if cc_privileged_request_allowed() or exists(select 1 from storage.objects)
    or has_function_privilege('authenticated','public.cc_privileged_email_service(text,uuid,uuid,text,uuid,text)','execute') then
  raise exception 'premature or exposed access';
 end if;
end $$;
set role service_role;
select cc_api_guard.require_privileged_email_for_data_api();
do $$
declare u uuid:='00000000-0000-0000-0000-000000000001'; s uuid:='00000000-0000-0000-0000-000000000011'; c uuid:='00000000-0000-0000-0000-000000000021';
begin
 if not cc_privileged_email_service('issue',u,s,'admin',c,repeat('a',64)) then raise exception 'issue failed';end if;
 if cc_privileged_email_service('issue',u,s,'admin',c,repeat('a',64))
    or cc_privileged_email_service('verify',u,s,'admin',c,repeat('b',64)) then
  raise exception 'resend or invalid code accepted';
 end if;
 if not cc_privileged_email_service('verify',u,s,'admin',c,repeat('a',64)) then raise exception 'verify failed';end if;
 if cc_privileged_email_service('verify',u,s,'admin',c,repeat('a',64)) then raise exception 'replay accepted';end if;
end $$;
set role authenticated;
do $$ begin
 perform cc_api_guard.require_privileged_email_for_data_api();
 if not cc_privileged_request_allowed() or not exists(select 1 from storage.objects)
    or cc_internal.privileged_email_session_verified('superreseller') then
  raise exception 'wrong panel or missing verified access';
 end if;
 perform set_config('test.session','00000000-0000-0000-0000-000000000012',true);
 if cc_privileged_request_allowed() then raise exception 'new session inherited verification';end if;
end $$;
reset role;
do $$ begin
 if (select count(*) from cc_internal.privileged_email_audit where verified) <> 1
    or (select count(*) from cc_internal.privileged_email_audit where not verified) <> 1 then
  raise exception 'OTP audit did not record both attempts';
 end if;
end $$;
update auth.sessions set not_after=now()-interval '1 second'
where id=current_setting('test.session')::uuid;
set role authenticated;
do $$ begin
 if cc_privileged_request_allowed() or exists(select 1 from storage.objects) then
  raise exception 'expired Auth session retained verification';
 end if;
end $$;
reset role;
delete from auth.sessions where id=current_setting('test.session')::uuid;
set role authenticated;
do $$ begin
 if cc_privileged_request_allowed() or exists(select 1 from storage.objects) then
  raise exception 'revoked session accepted';
 end if;
end $$;
SQL
} | docker exec -i "$db" psql -q -h 127.0.0.1 -U postgres -v ON_ERROR_STOP=1 >/dev/null
echo 'PASS session-bound OTP, Data API pre-request function, Storage policy and ordinary account.'

if test -n "${CC_OTP_POSTGREST:-}"; then
 db_port=$(docker port "$db" 5432/tcp | cut -d: -f2)
 export PGRST_JWT_SECRET='local-verification-fixture-only-not-production'
 export PGRST_SERVER_PORT=31860
 PGRST_DB_URI="postgresql://authenticator@127.0.0.1:$db_port/postgres" \
 PGRST_SERVER_HOST=127.0.0.1 PGRST_DB_ANON_ROLE=anon PGRST_DB_SCHEMAS=public \
 PGRST_DB_PRE_REQUEST=cc_api_guard.require_privileged_email_for_data_api "$CC_OTP_POSTGREST" >&2 &
 hook_pid=$!
 node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

const root = 'http://127.0.0.1:' + process.env.PGRST_SERVER_PORT;
const id = n => '00000000-0000-0000-0000-' + String(n).padStart(12, '0');
const encode = data => Buffer.from(JSON.stringify(data)).toString('base64url');

function fixtureToken(sub, session, role = 'authenticated') {
  const prefix = encode({ alg: 'HS256' }) + '.' + encode({
    sub: id(sub), session_id: id(session), role, exp: Math.floor(Date.now() / 1000) + 90,
  });
  return prefix + '.' + createHmac('sha256', process.env.PGRST_JWT_SECRET).update(prefix).digest('base64url');
}
function request(path, token, body) {
  return fetch(root + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
let ready = false;
let reason;
for (let i = 0; i < 60; i++) {
  try {
    const response = await request('/fixture_portal_data', fixtureToken(3, 33));
    if (response.ok) { ready = true; break; }
    reason = { status: response.status, body: await response.text() };
  } catch (error) { reason = String(error.cause || error); }
  await delay(100);
}
assert.ok(ready, 'isolated PostgREST did not start: ' + JSON.stringify(reason));
for (const [user, session, panel] of [[1, 12, 'admin'], [2, 13, 'superreseller']]) {
  const actor = fixtureToken(user, session);
  for (const [path, body] of [['/fixture_portal_data'], ['/rpc/fixture_portal_rpc', {}]]) {
    const blocked = await request(path, actor, body);
    assert.equal(blocked.status, 403);
    assert.equal((await blocked.json()).details, panel);
  }
  const admission = await request('/rpc/cc_privileged_panel_eligible', actor, { p_panel: panel });
  assert.equal(await admission.json(), true);
  const service = fixtureToken(0, 0, 'service_role');
  const payload = {
    p_user: id(user), p_session: id(session), p_panel: panel, p_challenge: id(session + 100),
    p_digest: 'a'.repeat(64),
  };
  for (const action of ['issue', 'verify']) {
    const response = await request('/rpc/cc_privileged_email_service', service, { ...payload, p_action: action });
    assert.equal(await response.json(), true);
  }
  assert.deepEqual(await (await request('/fixture_portal_data', actor)).json(), [{ label: 'value' }]);
  assert.equal(await (await request('/rpc/fixture_portal_rpc', actor, {})).json(), 'value');
}
console.log('PASS real PostgREST HTTP enforcement for tables and RPC, with ordinary account and both privileged roles.');
JS
fi
