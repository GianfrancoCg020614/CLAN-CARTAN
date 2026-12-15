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
