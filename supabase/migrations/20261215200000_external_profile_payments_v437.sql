alter table cc_internal.stream_external_records add column renewal_yape text
 check (renewal_yape ~ '^9[0-9]{8}$');

-- Keep the metadata writer compatible with cached V436 clients.
do $migration$
declare
 definition text;
 anchor text := '''has_pin'',pin is not null';
 loop_anchor text := 'for entry in select value from jsonb_array_elements(p_profiles) loop';
begin
 select pg_get_functiondef('public.cc436_external_save(uuid,text,text,date,boolean,text,date,integer,jsonb,text,text)'::regprocedure) into definition;
 if strpos(definition,anchor)=0 or strpos(definition,loop_anchor)=0 then raise exception 'No se encontró la estructura de perfiles';end if;
 definition:=replace(definition,loop_anchor,loop_anchor||$validation$
  if entry?'amount_pen' and (entry->>'amount_pen')::numeric not between 0 and 1000000
   or entry?'paid' and coalesce((entry->>'paid')::boolean,false) and entry->>'amount_pen' is null
   then raise exception 'Revisa el importe de los perfiles marcados como pagados';end if;
 $validation$);
 execute replace(definition,anchor,anchor||$extra$,
 'amount_pen',case when entry?'amount_pen' then (entry->>'amount_pen')::numeric(12,2)
  else (select (m->>'amount_pen')::numeric from cc_internal.stream_external_records r,
   lateral jsonb_array_elements(r.profile_metadata) m where r.id=p_id and r.user_id=auth.uid() and m->>'profile_id'=profile_id::text) end,
 'paid',case when entry?'paid' then coalesce((entry->>'paid')::boolean,false)
  else coalesce((select (m->>'paid')::boolean from cc_internal.stream_external_records r,
   lateral jsonb_array_elements(r.profile_metadata) m where r.id=p_id and r.user_id=auth.uid() and m->>'profile_id'=profile_id::text),false) end$extra$);
end
$migration$;

create function public.cc437_external_save(p_id uuid,p_client text,p_service text,p_expires_on date,p_new boolean,
 p_email text,p_start date,p_capacity integer,p_profiles jsonb,p_description text,p_yape text,p_password text default null)
returns uuid language plpgsql security definer set search_path='' as $$
begin
 if p_yape is not null and p_yape !~ '^9[0-9]{8}$' then raise exception 'Indica los 9 dígitos del Yape';end if;
 perform public.cc436_external_save(p_id,p_client,p_service,p_expires_on,p_new,p_email,p_start,p_capacity,p_profiles,p_description,p_password);
 update cc_internal.stream_external_records set renewal_yape=p_yape where id=p_id and user_id=auth.uid();
 return p_id;
end
$$;

create function public.cc437_external_list(p_offset integer default 0,p_query text default '',p_status text default 'all')
returns table(id uuid,client text,service text,expires_on date,account_email text,starts_on date,
 capacity integer,profiles jsonb,has_password boolean,description text,renewal_yape text)
language sql stable security definer set search_path='' as $$
 select l.*,r.renewal_yape from public.cc436_external_list(p_offset,p_query,p_status) l
 join cc_internal.stream_external_records r on r.id=l.id and r.user_id=auth.uid()
 order by l.expires_on,l.id
$$;
revoke all on function public.cc437_external_save(uuid,text,text,date,boolean,text,date,integer,jsonb,text,text,text),public.cc437_external_list(integer,text,text) from public,anon,authenticated;
grant execute on function public.cc437_external_save(uuid,text,text,date,boolean,text,date,integer,jsonb,text,text,text),public.cc437_external_list(integer,text,text) to authenticated;
