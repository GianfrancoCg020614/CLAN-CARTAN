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

-- Call from a trusted server after resolving the actor and session from the Auth token.
-- A verified or exhausted session cannot issue another challenge. An expired challenge
-- can be replaced, but failures carry forward across resends.
create function cc_internal.issue_privileged_email_challenge(
 p_user uuid,p_session uuid,p_panel text,p_challenge uuid,p_digest bytea
) returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from auth.sessions s where s.id=p_session and s.user_id=p_user)
 then return false;end if;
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
