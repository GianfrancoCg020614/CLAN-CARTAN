create function cc_internal.cc441_external_profiles(p_profiles jsonb,p_metadata jsonb)
returns jsonb language sql volatile set search_path='' as $$
 select coalesce(jsonb_agg(p.value || (coalesce(m.value,'{}')-'has_pin') ||
  jsonb_build_object('profile_id',coalesce(m.value->>'profile_id',gen_random_uuid()::text),
   'slot',coalesce((m.value->>'slot')::integer,p.ordinality::integer)) order by p.ordinality),'[]')
 from jsonb_array_elements(p_profiles) with ordinality p
 left join jsonb_array_elements(p_metadata) with ordinality m using (ordinality)
$$;
revoke all on function cc_internal.cc441_external_profiles(jsonb,jsonb) from public,anon,authenticated;

create function public.cc441_external_account_save(p_id uuid,p_client text,p_service text,p_expires_on date,p_new boolean,
 p_email text,p_start date,p_capacity integer,p_description text,p_yape text,p_password text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare profiles jsonb:='[]';
begin
 if auth.uid() is null then raise exception 'Acceso denegado' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('CC-FINANCE-V320',0));
 if not p_new then
  select cc_internal.cc441_external_profiles(r.profiles,r.profile_metadata) into profiles
   from cc_internal.stream_external_records r where r.id=p_id and r.user_id=auth.uid() for update;
  if not found then raise exception 'Cuenta no disponible' using errcode='42501';end if;
 end if;
 return public.cc437_external_save(p_id,p_client,p_service,p_expires_on,p_new,p_email,p_start,p_capacity,profiles,p_description,p_yape,p_password);
end
$$;

create function public.cc441_external_profile_save(p_account uuid,p_index integer,p_expected jsonb,p_profile jsonb,p_payment_only boolean default false)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 rec cc_internal.stream_external_records;
 profiles jsonb; slot_index integer; replacement jsonb;
begin
 if auth.uid() is null or exists(select from public.cc_admins where user_id=auth.uid())
  then raise exception 'Acceso denegado' using errcode='42501';end if;
 if jsonb_typeof(p_profile) is distinct from 'object' or coalesce(p_index,0)<0
  then raise exception 'Perfil inválido';end if;
 perform pg_advisory_xact_lock(hashtextextended('CC-FINANCE-V320',0));
 if not coalesce((public.cc430_external_status()->>'active_until')::timestamptz>clock_timestamp(),false)
  then raise exception 'Activa el módulo para gestionar perfiles';end if;
 select * into rec from cc_internal.stream_external_records where id=p_account and user_id=auth.uid() for update;
 if not found then raise exception 'Cuenta no disponible' using errcode='42501';end if;
 profiles:=cc_internal.cc441_external_profiles(rec.profiles,rec.profile_metadata);
 if p_index is null then
  if p_payment_only or p_profile->>'profile_id' is null then raise exception 'Perfil inválido';end if;
  if exists(select from jsonb_array_elements(rec.profile_metadata) m where m->>'profile_id'=p_profile->>'profile_id')
   then return p_account;end if;
  profiles:=profiles||jsonb_build_array(p_profile);
 else
  if rec.profiles->p_index is null or ((rec.profiles->p_index)||coalesce(rec.profile_metadata->p_index,'{}')) is distinct from p_expected
   then raise exception 'El perfil cambió. Actualiza antes de guardar';end if;
  slot_index:=p_index;
  if p_payment_only then
   replacement:=(profiles->slot_index)||jsonb_build_object('amount_pen',p_profile->'amount_pen','paid',p_profile->'paid');
  else
   replacement:=p_profile||jsonb_build_object('profile_id',profiles->slot_index->>'profile_id');
  end if;
  profiles:=jsonb_set(profiles,array[slot_index::text],replacement);
 end if;
 return public.cc437_external_save(rec.id,rec.client,rec.service,rec.expires_on,false,rec.account_email,rec.starts_on,rec.capacity,profiles,
  rec.account_description,rec.renewal_yape,null);
end
$$;

revoke all on function public.cc441_external_account_save(uuid,text,text,date,boolean,text,date,integer,text,text,text),public.cc441_external_profile_save(uuid,integer,jsonb,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.cc441_external_account_save(uuid,text,text,date,boolean,text,date,integer,text,text,text),public.cc441_external_profile_save(uuid,integer,jsonb,jsonb,boolean) to authenticated;

create function public.cc441_external_services()
returns table(service text) language sql stable security definer set search_path='' as $$
 select min(r.service) from cc_internal.stream_external_records r where r.user_id=auth.uid()
 group by lower(r.service) order by lower(r.service)
$$;

create function public.cc441_external_list(p_offset integer default 0,p_query text default '',
 p_status text default 'all',p_service text default '')
returns table(id uuid,client text,service text,expires_on date,account_email text,starts_on date,
 capacity integer,profiles jsonb,has_password boolean,description text,renewal_yape text)
language sql stable security definer set search_path='' as $$
 select r.id,r.client,r.service,r.expires_on,r.account_email,r.starts_on,r.capacity,
 coalesce((select jsonb_agg(p.value||coalesce(r.profile_metadata->((p.ordinality-1)::integer),'{}') order by p.ordinality)
  from jsonb_array_elements(r.profiles) with ordinality p),'[]'),r.email_secret_id is not null,r.account_description,r.renewal_yape
 from cc_internal.stream_external_records r
 cross join (select (now() at time zone 'America/Lima')::date as today) d
 where r.user_id=auth.uid() and (coalesce(p_service,'')='' or lower(r.service)=lower(p_service))
 and case p_status
  when 'all' then true
  when 'active' then r.expires_on>d.today+7 and (r.starts_on is null or r.starts_on<=d.today)
  when 'soon' then r.expires_on between d.today and d.today+7 and (r.starts_on is null or r.starts_on<=d.today)
  when 'expired' then r.expires_on<d.today
  when 'planned' then r.starts_on>d.today
  when 'profiles-soon' then r.expires_on>=d.today and (r.starts_on is null or r.starts_on<=d.today)
   and exists(select from jsonb_array_elements(r.profiles) p
    where nullif(p->>'end','')::date between d.today and d.today+7
     and (nullif(p->>'start','')::date is null or nullif(p->>'start','')::date<=d.today))
  when 'profiles-today' then exists(select from jsonb_array_elements(r.profiles) p where nullif(p->>'end','')::date=d.today)
  when 'profiles-unpaid' then exists(select from jsonb_array_elements(r.profile_metadata) m
   where m->>'amount_pen' is not null and not coalesce((m->>'paid')::boolean,false))
  when 'slots-free' then r.expires_on>=d.today and (r.starts_on is null or r.starts_on<=d.today)
   and (r.capacity is null or r.capacity>(select count(*) from jsonb_array_elements(r.profiles) p
    where nullif(p->>'end','') is null or (p->>'end')::date>=d.today))
  else false end
 and (coalesce(p_query,'')='' or strpos(lower(concat_ws(' ',r.client,r.service,r.account_email,
   (select string_agg(p->>'name',' ') from jsonb_array_elements(r.profiles) p))),lower(left(p_query,120)))>0)
 order by r.expires_on,r.id limit 21 offset greatest(0,coalesce(p_offset,0))
$$;
revoke all on function public.cc441_external_services(),public.cc441_external_list(integer,text,text,text) from public,anon,authenticated;
grant execute on function public.cc441_external_services(),public.cc441_external_list(integer,text,text,text) to authenticated;
