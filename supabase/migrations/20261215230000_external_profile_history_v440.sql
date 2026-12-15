create table cc_internal.stream_external_profile_history (
 request_id uuid primary key,
 user_id uuid not null references auth.users(id),
 account_id uuid not null references cc_internal.stream_external_records(id),
 action text not null check (action in ('renew','archive')),
 previous jsonb not null,
 result jsonb not null,
 created_at timestamptz not null default now()
);
create index stream_external_profile_history_owner
 on cc_internal.stream_external_profile_history(user_id,account_id,created_at desc,request_id);
alter table cc_internal.stream_external_profile_history enable row level security;
revoke all on cc_internal.stream_external_profile_history from public,anon,authenticated;

create function public.cc440_external_profile_change(p_request uuid,p_account uuid,p_index integer,p_expected jsonb,
 p_action text,p_days integer default null,p_amount numeric default null,p_paid boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid();
 today date:=(now() at time zone 'America/Lima')::date;
 rec cc_internal.stream_external_records;
 replay cc_internal.stream_external_profile_history;
 basic jsonb; meta jsonb; snapshot jsonb; result jsonb; pins jsonb;
 next_start date; next_end date; previous_end date;
begin
 if actor is null or exists(select from public.cc_admins where user_id=actor)
  then raise exception 'Acceso denegado' using errcode='42501';end if;
 if p_request is null or p_index is null or p_index<0 or p_action is null or p_action not in ('renew','archive')
  then raise exception 'Solicitud inválida';end if;
 perform pg_advisory_xact_lock(hashtextextended('CC-FINANCE-V320',0));
 select * into replay from cc_internal.stream_external_profile_history where request_id=p_request;
 if found then
  if replay.user_id=actor and replay.account_id=p_account and replay.action=p_action
   then return replay.result;end if;
  raise exception 'Referencia utilizada';
 end if;
 if not coalesce((public.cc430_external_status()->>'active_until')::timestamptz>clock_timestamp(),false)
  then raise exception 'Activa el módulo para gestionar perfiles';end if;
 select * into rec from cc_internal.stream_external_records where id=p_account and user_id=actor for update;
 if not found then raise exception 'Cuenta no disponible' using errcode='42501';end if;
 basic:=rec.profiles->p_index;
 meta:=coalesce(rec.profile_metadata->p_index,'{}');
 snapshot:=basic||meta;
 if snapshot is null or snapshot is distinct from p_expected
  then raise exception 'El perfil cambió. Actualiza antes de continuar';end if;
 previous_end:=nullif(basic->>'end','')::date;
 if p_action='renew' then
  if p_days is null or p_days not between 1 and 36500 or p_amount is null or p_amount not between 0 and 1000000 or p_paid is null
   then raise exception 'Revisa los días y el importe de la renovación';end if;
  if rec.expires_on<today then raise exception 'Actualiza primero la vigencia de la cuenta';end if;
  if previous_end<today and rec.capacity is not null and (
   select count(*) from jsonb_array_elements(rec.profiles) p
   where nullif(p->>'end','') is null or (p->>'end')::date>=today)>=rec.capacity
   then raise exception 'La cuenta no tiene cupos libres';end if;
  next_start:=greatest(today,previous_end+1);
  next_end:=next_start+p_days-1;
  if next_end>date '9999-12-31' then raise exception 'Fecha de fin inválida';end if;
  basic:=basic||jsonb_build_object('start',case when previous_end>=today then nullif(basic->>'start','')::date else next_start end,'end',next_end);
  meta:=meta||jsonb_build_object('amount_pen',round(p_amount,2),'paid',p_paid);
  rec.profiles:=jsonb_set(rec.profiles,array[p_index::text],basic);
  while jsonb_array_length(rec.profile_metadata)<=p_index loop
   rec.profile_metadata:=rec.profile_metadata||'[{}]'::jsonb;
  end loop;
  rec.profile_metadata:=jsonb_set(rec.profile_metadata,array[p_index::text],meta);
  result:=basic||meta||jsonb_build_object('cycle_start',next_start,'cycle_end',next_end);
 else
  if previous_end is null or previous_end>=today then raise exception 'Solo puedes archivar perfiles vencidos';end if;
  rec.profiles:=rec.profiles-p_index;
  rec.profile_metadata:=rec.profile_metadata-p_index;
  if rec.profile_pin_secret is not null and meta->>'profile_id' is not null then
   select decrypted_secret::jsonb into pins from vault.decrypted_secrets where id=rec.profile_pin_secret;
   if pins is not null then perform vault.update_secret(rec.profile_pin_secret,(pins-(meta->>'profile_id'))::text);end if;
  end if;
  result:='{}'::jsonb;
 end if;
 update cc_internal.stream_external_records set profiles=rec.profiles,profile_metadata=rec.profile_metadata where id=rec.id;
 insert into cc_internal.stream_external_profile_history(request_id,user_id,account_id,action,previous,result)
 values(p_request,actor,rec.id,p_action,snapshot-'has_pin',result-'has_pin');
 return result;
end
$$;

create function public.cc440_external_profile_history(p_account uuid,p_offset integer default 0)
returns table(action text,previous jsonb,result jsonb,created_at timestamptz)
language sql stable security definer set search_path='' as $$
 select h.action,h.previous,h.result,h.created_at
 from cc_internal.stream_external_profile_history h
 where h.account_id=p_account and h.user_id=auth.uid()
 order by h.created_at desc,h.request_id limit 21 offset greatest(0,coalesce(p_offset,0))
$$;

do $migration$
declare definition text;
begin
 select pg_get_functiondef('public.cc432_external_list(integer,text,text)'::regprocedure) into definition;
 if strpos(definition,'when ''expired''')=0 then raise exception 'No se encontró el filtro de vencimientos';end if;
 execute replace(definition,'when ''expired''',$filter$
  when 'profiles-today' then exists(select from jsonb_array_elements(r.profiles) p where nullif(p->>'end','')::date=d.today)
  when 'profiles-unpaid' then exists(select from jsonb_array_elements(r.profile_metadata) m
    where m->>'amount_pen' is not null and not coalesce((m->>'paid')::boolean,false))
  when 'slots-free' then r.expires_on>=d.today and (r.starts_on is null or r.starts_on<=d.today)
   and (r.capacity is null or r.capacity>(select count(*) from jsonb_array_elements(r.profiles) p
    where nullif(p->>'end','') is null or (p->>'end')::date>=d.today))
  when 'expired'$filter$);
end
$migration$;
revoke all on function public.cc440_external_profile_change(uuid,uuid,integer,jsonb,text,integer,numeric,boolean),public.cc440_external_profile_history(uuid,integer) from public,anon,authenticated;
grant execute on function public.cc440_external_profile_change(uuid,uuid,integer,jsonb,text,integer,numeric,boolean),public.cc440_external_profile_history(uuid,integer) to authenticated;
