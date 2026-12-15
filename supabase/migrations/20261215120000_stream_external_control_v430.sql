create table cc_internal.stream_external_events (
 id bigint generated always as identity primary key,
 request_id uuid unique,
 user_id uuid references auth.users(id),
 actor_id uuid not null references auth.users(id),
 kind text not null check (kind in ('PAY','COURTESY')),
 amount_pen numeric,
 previous_until timestamptz,
 active_until timestamptz,
 details jsonb not null default '{}',
 created_at timestamptz not null default now()
);
create index stream_external_events_scope on cc_internal.stream_external_events(kind,user_id,id desc);
create table cc_internal.stream_external_records (
 id uuid primary key, user_id uuid not null references auth.users(id),
 client text not null check(char_length(client) between 2 and 120),
 service text not null check(char_length(service) between 2 and 100),
 expires_on date not null
);
create index stream_external_records_owner on cc_internal.stream_external_records(user_id,expires_on,id);
alter table cc_internal.stream_external_events enable row level security;
alter table cc_internal.stream_external_records enable row level security;
revoke all on cc_internal.stream_external_events,cc_internal.stream_external_records from public,anon,authenticated;

create function public.cc430_external_status(p_user uuid default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); target uuid:=coalesce(p_user,actor); admin boolean;
 paid timestamptz; global_until timestamptz; courtesy timestamptz; effective timestamptz; tariff numeric;
begin
 if actor is null then raise exception 'Inicia sesión' using errcode='42501';end if;
 admin:=exists(select 1 from public.cc_admins where user_id=actor);
 if target<>actor and not admin then raise exception 'Acceso denegado' using errcode='42501';end if;
 select active_until into paid from cc_internal.stream_external_events where kind='PAY' and user_id=target order by id desc limit 1;
 select active_until into courtesy from cc_internal.stream_external_events where kind='COURTESY' and user_id=target order by id desc limit 1;
 select active_until into global_until from cc_internal.stream_external_events where kind='COURTESY' and user_id is null order by id desc limit 1;
 effective:=greatest(paid,courtesy,global_until);
 tariff:=case when admin then null when cc_internal.cc_stream_distributor_eligible(actor) then 10 else 20 end;
 return jsonb_build_object('paid_until',paid,'courtesy_until',courtesy,'global_until',global_until,
  'active',coalesce(effective>now(),false),'active_until',effective,'amount_pen',tariff);
end
$$;

create function public.cc430_external_grant(p_user uuid,p_days integer,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if actor is null or not exists(select 1 from public.cc_admins where user_id=actor)
  then raise exception 'Acceso denegado' using errcode='42501';end if;
 if p_days is null or p_days not between 0 and 365 or char_length(btrim(coalesce(p_reason,''))) not between 3 and 300
  then raise exception 'Indica duración y motivo';end if;
 perform pg_advisory_xact_lock(hashtextextended('CC-FINANCE-V320',0));
 insert into cc_internal.stream_external_events(user_id,actor_id,kind,active_until,details)
 values(p_user,actor,'COURTESY',case when p_days>0 then clock_timestamp()+make_interval(days=>p_days) end,
 jsonb_build_object('reason',btrim(p_reason),'days',p_days));
end
$$;

create function public.cc430_external_pay(p_request uuid,p_expected_amount numeric,p_expected_until timestamptz)
returns timestamptz language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); access jsonb; tariff numeric; paid timestamptz; starts timestamptz; ends timestamptz;
 as_of timestamptz; old cc_internal.stream_external_events%rowtype; parts jsonb;
begin
 if actor is null or p_request is null or exists(select 1 from public.cc_admins where user_id=actor)
  then raise exception 'Acceso denegado' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('CC-FINANCE-V320',0));
 select * into old from cc_internal.stream_external_events where request_id=p_request;
 if found then
  if old.user_id<>actor or old.amount_pen is distinct from p_expected_amount or old.previous_until is distinct from p_expected_until
   then raise exception 'Referencia reutilizada';end if;
  return old.active_until;
 end if;
 access:=public.cc430_external_status();
 tariff:=(access->>'amount_pen')::numeric; paid:=(access->>'paid_until')::timestamptz;
 if tariff is distinct from p_expected_amount or paid is distinct from p_expected_until
  then raise exception 'Cambió el precio o la vigencia. Actualiza antes de confirmar';end if;
 as_of:=clock_timestamp();
 if greatest((access->>'courtesy_until')::timestamptz,(access->>'global_until')::timestamptz)>as_of
  then raise exception 'La cortesía está vigente';end if;
 starts:=greatest(as_of,paid);
 ends:=((starts at time zone 'America/Lima')+interval '1 month') at time zone 'America/Lima';
 parts:=cc_internal.cc_portal_charge_unified(actor,tariff,'SUBSCRIPTION','EXT-'||p_request::text,'Control de cuentas externas · STREAM BULL’S');
 insert into cc_internal.stream_external_events(request_id,user_id,actor_id,kind,amount_pen,previous_until,active_until,details)
 values(p_request,actor,actor,'PAY',tariff,paid,ends,jsonb_build_object('period_start',starts,'wallet_parts',parts));
 insert into cc_internal.finance_events(actor_id,user_id,event,reference,amount_pen,details)
 values(actor,actor,'STREAM_EXTERNAL_PAYMENT',p_request::text,tariff,jsonb_build_object('period_end',ends));
 return ends;
end
$$;

create function public.cc430_external_list(p_offset integer default 0)
returns table(id uuid,client text,service text,expires_on date)
language sql stable security definer set search_path='' as $$
 select r.id,r.client,r.service,r.expires_on from cc_internal.stream_external_records r
 where auth.uid() is not null and r.user_id=auth.uid()
 order by r.expires_on,r.id limit 21 offset greatest(0,coalesce(p_offset,0))
$$;

create function public.cc430_external_save(p_id uuid,p_client text,p_service text,p_expires_on date,p_new boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); saved uuid;
begin
 if actor is null or p_id is null or p_new is null or exists(select 1 from public.cc_admins where user_id=actor)
  then raise exception 'Acceso denegado' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('CC-FINANCE-V320',0));
 if not coalesce((public.cc430_external_status()->>'active_until')::timestamptz>clock_timestamp(),false)
  then raise exception 'Activa el módulo para registrar o editar cuentas';end if;
 if p_new then
  insert into cc_internal.stream_external_records(id,user_id,client,service,expires_on)
  values(p_id,actor,btrim(p_client),btrim(p_service),p_expires_on) on conflict(id) do nothing returning id into saved;
  if saved is null and exists(select 1 from cc_internal.stream_external_records where id=p_id
   and user_id=actor and client=btrim(p_client) and service=btrim(p_service) and expires_on=p_expires_on)
  then saved:=p_id;end if;
 else
  update cc_internal.stream_external_records set client=btrim(p_client),service=btrim(p_service),expires_on=p_expires_on
   where id=p_id and user_id=actor returning id into saved;
 end if;
 if saved is null then raise exception 'Cuenta no disponible o referencia utilizada';end if;
 return saved;
end
$$;
revoke all on function public.cc430_external_status(uuid),public.cc430_external_grant(uuid,integer,text),
 public.cc430_external_pay(uuid,numeric,timestamptz),public.cc430_external_list(integer),
 public.cc430_external_save(uuid,text,text,date,boolean) from public,anon,authenticated;
grant execute on function public.cc430_external_status(uuid),public.cc430_external_grant(uuid,integer,text),
 public.cc430_external_pay(uuid,numeric,timestamptz),public.cc430_external_list(integer),
 public.cc430_external_save(uuid,text,text,date,boolean) to authenticated;
