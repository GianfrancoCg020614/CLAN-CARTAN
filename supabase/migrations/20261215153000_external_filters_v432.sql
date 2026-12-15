create function public.cc432_external_list(p_offset integer default 0,p_query text default '',p_status text default 'all')
returns table(id uuid,client text,service text,expires_on date,account_email text,starts_on date,
 capacity integer,profiles jsonb,has_password boolean)
language sql stable security definer set search_path='' as $$
 select r.id,r.client,r.service,r.expires_on,r.account_email,r.starts_on,r.capacity,r.profiles,r.email_secret_id is not null
 from cc_internal.stream_external_records r
 cross join (select (now() at time zone 'America/Lima')::date as today) d
 where r.user_id=auth.uid()
 and case p_status
  when 'all' then true
  when 'active' then r.expires_on>d.today+7 and (r.starts_on is null or r.starts_on<=d.today)
  when 'soon' then r.expires_on between d.today and d.today+7 and (r.starts_on is null or r.starts_on<=d.today)
  when 'expired' then r.expires_on<d.today
  when 'planned' then r.starts_on>d.today
  else false end
 and (coalesce(p_query,'')='' or strpos(lower(concat_ws(' ',r.client,r.service,r.account_email,
   (select string_agg(p->>'name',' ') from jsonb_array_elements(r.profiles) p))),lower(left(p_query,120)))>0)
 order by r.expires_on,r.id limit 21 offset greatest(0,coalesce(p_offset,0))
$$;
create table cc_internal.stream_external_options (
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('service','email')),
 value text not null check(length(value) between 1 and 254),
 visible boolean not null,
 primary key(user_id,kind,value)
);
alter table cc_internal.stream_external_options enable row level security;
revoke all on cc_internal.stream_external_options from public,anon,authenticated;
create function public.cc432_external_options()
returns table(kind text,value text,visible boolean)
language sql stable security definer set search_path='' as $$
 select o.kind,o.value,o.visible from cc_internal.stream_external_options o where o.user_id=auth.uid()
 union all
 select a.kind,a.value,true
 from (select 'service'::text as kind,r.service as value from cc_internal.stream_external_records r where r.user_id=auth.uid()
       union select 'email',r.account_email from cc_internal.stream_external_records r where r.user_id=auth.uid() and r.account_email is not null) a
 where not exists(select from cc_internal.stream_external_options o where o.user_id=auth.uid() and o.kind=a.kind and o.value=a.value)
$$;
create function public.cc432_external_option(p_kind text,p_value text,p_visible boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Acceso denegado' using errcode='42501';end if;
 if p_kind='email' and p_value !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  then raise exception 'Escribe un correo válido';end if;
 if p_kind='service' and length(btrim(p_value)) not between 2 and 100
  then raise exception 'Escribe un servicio válido';end if;
 insert into cc_internal.stream_external_options(user_id,kind,value,visible)
 values(auth.uid(),p_kind,btrim(p_value),p_visible)
 on conflict(user_id,kind,value) do update set visible=excluded.visible;
end
$$;
revoke all on function public.cc432_external_list(integer,text,text),public.cc432_external_options(),public.cc432_external_option(text,text,boolean) from public,anon,authenticated;
grant execute on function public.cc432_external_list(integer,text,text),public.cc432_external_options(),public.cc432_external_option(text,text,boolean) to authenticated;
