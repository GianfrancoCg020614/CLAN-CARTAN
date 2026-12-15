do $migration$
declare
 definition text;
 anchor text := '''has_pin'',pin is not null';
 loop_anchor text := 'for entry in select value from jsonb_array_elements(p_profiles) loop';
begin
 select pg_get_functiondef('public.cc436_external_save(uuid,text,text,date,boolean,text,date,integer,jsonb,text,text)'::regprocedure) into definition;
 if strpos(definition,anchor)=0 or strpos(definition,loop_anchor)=0 then raise exception 'No se encontró la estructura de perfiles';end if;
 definition:=replace(definition,loop_anchor,loop_anchor||$validation$
  if lower(btrim(p_service))='chatgpt' and entry->>'connected_at' is not null
   and entry->>'connected_at' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T([01][0-9]|2[0-3]):[0-5][0-9]$'
   then raise exception 'Indica fecha y hora de conexión en formato de 24 horas';end if;
 $validation$);
 execute replace(definition,anchor,anchor||$extra$,
 'connected_at',case when lower(btrim(p_service))='chatgpt' and entry?'connected_at'
  then to_char((entry->>'connected_at')::timestamp without time zone,'YYYY-MM-DD"T"HH24:MI')
  else (select m->>'connected_at' from cc_internal.stream_external_records r,
   lateral jsonb_array_elements(r.profile_metadata) m where r.id=p_id and r.user_id=auth.uid() and m->>'profile_id'=profile_id::text) end$extra$);
end
$migration$;
