-- Keep the existing profile RPCs and metadata compatible with older clients.
do $migration$
declare
 definition text;
 loop_anchor text := 'for entry in select value from jsonb_array_elements(p_profiles) loop';
 first_anchor text := 'when lower(btrim(p_service))=''chatgpt'' and entry?''connected_at''';
 metadata_anchor text := '''has_pin'',pin is not null';
begin
 select pg_get_functiondef('public.cc436_external_save(uuid,text,text,date,boolean,text,date,integer,jsonb,text,text)'::regprocedure) into definition;
 if strpos(definition,loop_anchor)=0 or strpos(definition,first_anchor)=0 or strpos(definition,metadata_anchor)=0
 then raise exception 'No se encontró el guardado de conexiones del perfil';end if;

 definition:=replace(definition,first_anchor,
  'when (entry?''connection_device'' or lower(btrim(p_service))=''chatgpt'') and entry?''connected_at''');
 definition:=replace(definition,loop_anchor,loop_anchor||$validation$
  if exists (
   select 1 from (values (entry->>'connected_at'), (entry->>'second_connected_at')) as connection(value)
   where value is not null and value !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T([01][0-9]|2[0-3]):[0-5][0-9]$'
  ) then raise exception 'Indica fecha y hora de conexión en formato de 24 horas';end if;
  if exists (
   select 1 from (values (entry->>'connection_device'), (entry->>'second_connection_device')) as device(value)
   where value not in ('TV','CELULAR','LAPTOP','TABLET','OTRO')
  ) then raise exception 'Selecciona un dispositivo válido';end if;
 $validation$);

 execute replace(definition,metadata_anchor,metadata_anchor||$metadata$,
 'connection_device',case when entry?'connection_device' then entry->>'connection_device'
  else (select m->>'connection_device' from cc_internal.stream_external_records r,
   lateral jsonb_array_elements(r.profile_metadata) m where r.id=p_id and r.user_id=auth.uid() and m->>'profile_id'=profile_id::text) end,
 'second_connection_device',case when entry?'second_connection_device' then entry->>'second_connection_device'
  else (select m->>'second_connection_device' from cc_internal.stream_external_records r,
   lateral jsonb_array_elements(r.profile_metadata) m where r.id=p_id and r.user_id=auth.uid() and m->>'profile_id'=profile_id::text) end,
 'second_connected_at',case when entry?'second_connected_at'
  then to_char((entry->>'second_connected_at')::timestamp without time zone,'YYYY-MM-DD"T"HH24:MI')
  else (select m->>'second_connected_at' from cc_internal.stream_external_records r,
   lateral jsonb_array_elements(r.profile_metadata) m where r.id=p_id and r.user_id=auth.uid() and m->>'profile_id'=profile_id::text) end$metadata$);
end
$migration$;
