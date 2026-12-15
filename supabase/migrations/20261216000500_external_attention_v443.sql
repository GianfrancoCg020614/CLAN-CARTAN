create function public.cc443_external_attention()
returns table(service text,due_today bigint,due_soon bigint,unpaid bigint,incomplete bigint)
language sql stable security definer set search_path='' as $$
 select case when grouping(lower(r.service))=1 then '' else lower(r.service) end,
  count(*) filter(where v.ends_on=d.today),
  count(*) filter(where v.ends_on between d.today+1 and d.today+7 and r.expires_on>=d.today
   and (r.starts_on is null or r.starts_on<=d.today) and (v.starts_on is null or v.starts_on<=d.today)),
  count(*) filter(where m.meta->>'amount_pen' is not null and not coalesce((m.meta->>'paid')::boolean,false)),
  count(*) filter(where (v.ends_on is null or v.ends_on>=d.today) and
   (v.starts_on is null or v.ends_on is null or nullif(m.meta->>'phone','') is null))
 from cc_internal.stream_external_records r
 cross join (select (now() at time zone 'America/Lima')::date as today) d
 cross join lateral jsonb_array_elements(r.profiles) with ordinality p(profile,idx)
 cross join lateral (select r.profile_metadata->((p.idx-1)::integer) meta) m
 cross join lateral (select nullif(p.profile->>'start','')::date starts_on,nullif(p.profile->>'end','')::date ends_on) v
 where r.user_id=auth.uid()
 group by grouping sets ((lower(r.service)),())
$$;
revoke all on function public.cc443_external_attention() from public,anon,authenticated;
grant execute on function public.cc443_external_attention() to authenticated;

do $migration$
declare definition text;
begin
 select pg_get_functiondef('public.cc441_external_list(integer,text,text,text)'::regprocedure) into definition;
 if strpos(definition,'when ''profiles-unpaid''')=0 then raise exception 'No se encontró el filtro de perfiles';end if;
 execute replace(definition,'when ''profiles-unpaid''',$filter$
  when 'profiles-next-7' then r.expires_on>=d.today and (r.starts_on is null or r.starts_on<=d.today)
   and exists(select from jsonb_array_elements(r.profiles) p
    where nullif(p->>'end','')::date between d.today+1 and d.today+7
    and (nullif(p->>'start','')::date is null or nullif(p->>'start','')::date<=d.today))
  when 'profiles-incomplete' then exists(select from jsonb_array_elements(r.profiles) with ordinality p(profile,idx)
   where (nullif(p.profile->>'end','') is null or nullif(p.profile->>'end','')::date>=d.today)
    and (nullif(p.profile->>'start','') is null or nullif(p.profile->>'end','') is null
     or nullif(r.profile_metadata->((p.idx-1)::integer)->>'phone','') is null))
  when 'profiles-unpaid'$filter$);
end
$migration$;
