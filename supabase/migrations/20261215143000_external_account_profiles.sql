alter table cc_internal.stream_external_records
 add column account_email text check (char_length(account_email) <= 254),
 add column starts_on date,
 add column capacity integer check (capacity between 1 and 10000),
 add column profiles jsonb not null default '[]'::jsonb,
 add column email_secret_id uuid,
 add constraint stream_external_date_order check (starts_on <= expires_on);

create function public.cc431_external_list(p_offset integer default 0,p_query text default '')
returns table(id uuid,client text,service text,expires_on date,account_email text,starts_on date,
 capacity integer,profiles jsonb,has_password boolean)
language sql stable security definer set search_path='' as $$
 select r.id,r.client,r.service,r.expires_on,r.account_email,r.starts_on,r.capacity,r.profiles,r.email_secret_id is not null
 from cc_internal.stream_external_records r
 where r.user_id=auth.uid() and (coalesce(p_query,'')='' or strpos(lower(concat_ws(' ',r.client,r.service,r.account_email,
   (select string_agg(p->>'name',' ') from jsonb_array_elements(r.profiles) p))),lower(left(p_query,120)))>0)
 order by r.expires_on,r.id limit 21 offset greatest(0,coalesce(p_offset,0))
$$;

create function public.cc431_external_save(p_id uuid,p_client text,p_service text,p_expires_on date,p_new boolean,
 p_email text,p_start date,p_capacity integer,p_profiles jsonb,p_password text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare secret_id uuid; old_email text; profile jsonb; profile_start date; profile_end date;
begin
 if (p_start is null and p_new) or p_start>p_expires_on
  then raise exception 'Revisa las fechas de la cuenta';end if;
 if p_email is not null and (length(p_email)>254 or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
  then raise exception 'Escribe un correo válido';end if;
 if p_profiles is null or jsonb_typeof(p_profiles)<>'array'
  then raise exception 'Lista de perfiles inválida';end if;
 if jsonb_array_length(p_profiles)>coalesce(p_capacity,10000)
  then raise exception 'Hay más perfiles registrados que cupos';end if;
 for profile in select value from jsonb_array_elements(p_profiles) loop
  profile_start:=nullif(profile->>'start','')::date;
  profile_end:=nullif(profile->>'end','')::date;
  if jsonb_typeof(profile)<>'object' or (profile-'name'-'start'-'end')<>'{}'::jsonb
    or coalesce(length(btrim(profile->>'name')),0) not between 1 and 120
    or profile_start>profile_end
   then raise exception 'Revisa los nombres y fechas de los perfiles';end if;
 end loop;
 if p_password is not null and (p_email is null or length(p_password) not between 1 and 512)
  then raise exception 'Registra un correo válido para guardar su contraseña';end if;
 perform public.cc430_external_save(p_id,p_client,p_service,p_expires_on,p_new);
 select r.email_secret_id,r.account_email into secret_id,old_email from cc_internal.stream_external_records r
 where r.id=p_id and r.user_id=auth.uid() for update;
 if secret_id is not null and old_email is distinct from p_email and p_password is null
  then raise exception 'Indica la contraseña del correo nuevo';end if;
 if p_password is not null then
  if secret_id is null then secret_id:=vault.create_secret(p_password);
  else perform vault.update_secret(secret_id,p_password);end if;
 end if;
 update cc_internal.stream_external_records
 set account_email=p_email,starts_on=p_start,capacity=p_capacity,profiles=p_profiles,email_secret_id=secret_id
 where id=p_id and user_id=auth.uid();
 return p_id;
end
$$;

create function public.cc431_external_reveal(p_id uuid)
returns text language sql stable security definer set search_path='' as $$
 select s.decrypted_secret from cc_internal.stream_external_records r
 join vault.decrypted_secrets s on s.id=r.email_secret_id
 where r.id=p_id and r.user_id=auth.uid()
$$;

revoke all on function public.cc431_external_list(integer,text),
 public.cc431_external_save(uuid,text,text,date,boolean,text,date,integer,jsonb,text),
 public.cc431_external_reveal(uuid) from public,anon,authenticated;
grant execute on function public.cc431_external_list(integer,text),
 public.cc431_external_save(uuid,text,text,date,boolean,text,date,integer,jsonb,text),
 public.cc431_external_reveal(uuid) to authenticated;
