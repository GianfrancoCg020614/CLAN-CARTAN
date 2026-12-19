-- Draft: do not deploy independently of the mail sender and privileged endpoint guards.
-- The trusted sender supplies a digest bound to the actor, session, panel and challenge.
create table cc_internal.privileged_email_challenges (
 session_id uuid primary key references auth.sessions(id) on delete cascade,
 user_id uuid not null,
 panel text not null check (panel in ('admin','superreseller')),
 challenge_id uuid not null unique,
 code_digest bytea not null check (octet_length(code_digest)=32),
 issued_at timestamptz not null,
 expires_at timestamptz not null,
 attempts integer not null default 0 check (attempts between 0 and 5),
 verified_at timestamptz
);
alter table cc_internal.privileged_email_challenges enable row level security;
revoke all on cc_internal.privileged_email_challenges from public, anon, authenticated;

-- Per-user limits also apply when someone opens multiple password sessions.
create table cc_internal.privileged_email_budget (
 user_id uuid primary key references auth.users(id) on delete cascade,
 window_started_at timestamptz not null,
 sends integer not null default 0,
 attempts integer not null default 0
);
alter table cc_internal.privileged_email_budget enable row level security;
revoke all on cc_internal.privileged_email_budget from public,anon,authenticated;

create function cc_internal.reserve_privileged_email_budget(p_user uuid,p_send boolean)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 insert into cc_internal.privileged_email_budget as b(user_id,window_started_at,sends,attempts)
 values(p_user,statement_timestamp(),p_send::integer,(not p_send)::integer)
 on conflict(user_id) do update set
  window_started_at=case when b.window_started_at<=statement_timestamp()-interval '15 minutes'
   then excluded.window_started_at else b.window_started_at end,
  sends=case when b.window_started_at<=statement_timestamp()-interval '15 minutes'
   then excluded.sends else b.sends+excluded.sends end,
  attempts=case when b.window_started_at<=statement_timestamp()-interval '15 minutes'
   then excluded.attempts else b.attempts+excluded.attempts end
 where b.window_started_at<=statement_timestamp()-interval '15 minutes'
  or (p_send and b.sends<3)
  or (not p_send and b.attempts<10);
 return found;
end
$$;

-- Call from a trusted server after resolving the actor and session from the Auth token.
-- A verified or exhausted session cannot issue another challenge. An expired challenge
-- can be replaced, but failures carry forward across resends.
create function cc_internal.issue_privileged_email_challenge(
 p_user uuid,p_session uuid,p_panel text,p_challenge uuid,p_digest bytea
) returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from auth.sessions s where s.id=p_session and s.user_id=p_user)
 then return false;end if;
 -- Enforce the same lock order for issuance and verification.
 perform pg_advisory_xact_lock(hashtextextended('cc.privileged_email:'||p_user::text,0));
 if exists(
  select 1 from cc_internal.privileged_email_challenges c where c.session_id=p_session
   and (c.panel<>p_panel or c.verified_at is not null or c.attempts>=5
    or c.issued_at>statement_timestamp()-interval '60 seconds')
 ) or not cc_internal.reserve_privileged_email_budget(p_user,true) then return false;end if;
 insert into cc_internal.privileged_email_challenges as c
  (session_id,user_id,panel,challenge_id,code_digest,issued_at,expires_at)
 values(p_session,p_user,p_panel,p_challenge,p_digest,statement_timestamp(),statement_timestamp()+interval '5 minutes')
 on conflict(session_id) do update
 set challenge_id=excluded.challenge_id, code_digest=excluded.code_digest,
  issued_at=excluded.issued_at, expires_at=excluded.expires_at
 where c.user_id=p_user and c.panel=p_panel and c.verified_at is null
  and c.attempts<5 and c.issued_at<=statement_timestamp()-interval '60 seconds';
 return found;
end
$$;

-- Serializes retries and verification through the row lock acquired by the update.
-- Returns false on mismatch, expiration, exhausted attempts or a consumed challenge.
create function cc_internal.verify_privileged_email_challenge(
 p_user uuid,p_session uuid,p_panel text,p_challenge uuid,p_digest bytea
) returns boolean language plpgsql security invoker set search_path='' as $$
declare accepted boolean;
begin
 perform pg_advisory_xact_lock(hashtextextended('cc.privileged_email:'||p_user::text,0));
 if not exists(
  select 1 from cc_internal.privileged_email_challenges c
  where c.session_id=p_session and c.user_id=p_user and c.panel=p_panel and c.challenge_id=p_challenge
   and c.verified_at is null and c.attempts<5 and c.expires_at>statement_timestamp()
 ) or not cc_internal.reserve_privileged_email_budget(p_user,false) then return false;end if;
 update cc_internal.privileged_email_challenges c
 set attempts=c.attempts+1,
  verified_at=case when c.code_digest=p_digest then statement_timestamp() else null end
 where c.session_id=p_session and c.user_id=p_user and c.panel=p_panel
  and c.challenge_id=p_challenge and c.verified_at is null and c.attempts<5
  and c.expires_at>statement_timestamp()
 returning verified_at is not null into accepted;
 return coalesce(accepted,false);
end
$$;

revoke all on function cc_internal.issue_privileged_email_challenge(uuid,uuid,text,uuid,bytea),
 cc_internal.verify_privileged_email_challenge(uuid,uuid,text,uuid,bytea) from public,anon,authenticated;
grant select,insert,update on cc_internal.privileged_email_challenges to service_role;
grant execute on function cc_internal.issue_privileged_email_challenge(uuid,uuid,text,uuid,bytea),
 cc_internal.verify_privileged_email_challenge(uuid,uuid,text,uuid,bytea) to service_role;

revoke all on function cc_internal.reserve_privileged_email_budget(uuid,boolean) from public,anon,authenticated;
grant select,insert,update on cc_internal.privileged_email_budget to service_role;
grant execute on function cc_internal.reserve_privileged_email_budget(uuid,boolean) to service_role;
