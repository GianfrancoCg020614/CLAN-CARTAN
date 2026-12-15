alter table cc_internal.stream_external_records
 add column account_description text not null default '' check(length(account_description)<=3000),
 add column profile_metadata jsonb not null default '[]',
 add column profile_pin_secret uuid;

create function public.cc436_external_list(p_offset integer default 0,p_query text default '',p_status text default 'all')
returns table(id uuid,client text,service text,expires_on date,account_email text,starts_on date,
 capacity integer,profiles jsonb,has_password boolean,description text)
language sql stable security definer set search_path='' as $$
 select l.id,l.client,l.service,l.expires_on,l.account_email,l.starts_on,l.capacity,
 coalesce((select jsonb_agg(p.value||coalesce(r.profile_metadata->((p.ordinality-1)::integer),'{}') order by p.ordinality)
 from jsonb_array_elements(l.profiles) with ordinality p),'[]'),l.has_password,r.account_description
 from public.cc432_external_list(p_offset,p_query,p_status) l
 join cc_internal.stream_external_records r on r.id=l.id and r.user_id=auth.uid()
 order by l.expires_on,l.id
$$;

create function public.cc436_external_save(p_id uuid,p_client text,p_service text,p_expires_on date,p_new boolean,
 p_email text,p_start date,p_capacity integer,p_profiles jsonb,p_description text,p_password text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 entry jsonb; basic jsonb:='[]'; extras jsonb:='[]'; pins jsonb:='{}'; old_pins jsonb:='{}';
 pin_secret uuid; profile_id uuid; pin text; phone text; slot integer;
begin
 if auth.uid() is null then raise exception 'Acceso denegado' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('CC-FINANCE-V320',0));
 if jsonb_typeof(p_profiles) is distinct from 'array' or jsonb_array_length(p_profiles)>10000
  then raise exception 'Lista de perfiles inválida';end if;
 select r.profile_pin_secret into pin_secret from cc_internal.stream_external_records r
 where r.id=p_id and r.user_id=auth.uid() for update;
 if pin_secret is not null then
  select decrypted_secret::jsonb into old_pins from vault.decrypted_secrets where id=pin_secret;
 end if;
 for entry in select value from jsonb_array_elements(p_profiles) loop
  profile_id:=(entry->>'profile_id')::uuid;
  slot:=(entry->>'slot')::integer;
  phone:=nullif(btrim(entry->>'phone'),'');
  pin:=coalesce(nullif(entry->>'pin',''),old_pins->>profile_id::text);
  if profile_id is null or slot is null or slot not between 1 and 10000
   or exists(select from jsonb_array_elements(extras) p where p->>'profile_id'=profile_id::text)
   or (phone is not null and phone !~ '^\+?[0-9 ()-]{6,24}$')
   or (pin is not null and pin !~ '^[0-9]{4,8}$')
   then raise exception 'Revisa el número de perfil, su celular y su PIN (4 a 8 dígitos)';end if;
  if exists(select from jsonb_array_elements(extras) p where p->>'slot'=slot::text)
   then raise exception 'Cada perfil de la cuenta debe tener un número distinto';end if;
  basic:=basic||jsonb_build_array(jsonb_build_object('name',entry->>'name','start',entry->>'start','end',entry->>'end'));
  extras:=extras||jsonb_build_array(jsonb_build_object('profile_id',profile_id,'slot',slot,'phone',phone,'has_pin',pin is not null));
  if pin is not null then pins:=pins||jsonb_build_object(profile_id::text,pin);end if;
 end loop;
 perform public.cc431_external_save(p_id,p_client,p_service,p_expires_on,p_new,p_email,p_start,p_capacity,basic,p_password);
 if pins is distinct from old_pins then
  if pin_secret is null then pin_secret:=vault.create_secret(pins::text);
  else perform vault.update_secret(pin_secret,pins::text);end if;
 end if;
 update cc_internal.stream_external_records set
 account_description=coalesce(p_description,''),profile_metadata=extras,profile_pin_secret=pin_secret
 where id=p_id and user_id=auth.uid();
 return p_id;
end
$$;

create function public.cc436_external_pin(p_id uuid,p_profile uuid)
returns text language sql stable security definer set search_path='' as $$
 select s.decrypted_secret::jsonb->>p_profile::text
 from cc_internal.stream_external_records r join vault.decrypted_secrets s on s.id=r.profile_pin_secret
 where r.id=p_id and r.user_id=auth.uid()
$$;
revoke all on function public.cc436_external_list(integer,text,text),public.cc436_external_save(uuid,text,text,date,boolean,text,date,integer,jsonb,text,text),public.cc436_external_pin(uuid,uuid) from public,anon,authenticated;
grant execute on function public.cc436_external_list(integer,text,text),public.cc436_external_save(uuid,text,text,date,boolean,text,date,integer,jsonb,text,text),public.cc436_external_pin(uuid,uuid) to authenticated;
