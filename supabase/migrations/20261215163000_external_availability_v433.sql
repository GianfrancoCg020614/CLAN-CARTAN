-- Existing profiles remain on the account after their dates pass.
do $migration$
declare
 definition text;
 previous text:='jsonb_array_length(p_profiles)>coalesce(p_capacity,10000)';
begin
 select pg_get_functiondef('public.cc431_external_save(uuid,text,text,date,boolean,text,date,integer,jsonb,text)'::regprocedure) into definition;
 if strpos(definition,previous)=0 then raise exception 'No se encontró la validación de cupos';end if;
 execute replace(definition,previous,$condition$
 jsonb_array_length(p_profiles)>10000 or (
  select count(*) from jsonb_array_elements(p_profiles) p
  where nullif(p->>'end','')::date is null
     or nullif(p->>'end','')::date >= (now() at time zone 'America/Lima')::date
 )>coalesce(p_capacity,10000)
 $condition$);
end
$migration$;

do $migration$
declare definition text;
begin
 select pg_get_functiondef('public.cc432_external_list(integer,text,text)'::regprocedure) into definition;
 if strpos(definition,'when ''expired''')=0 then raise exception 'No se encontró el filtro de vencimientos';end if;
 execute replace(definition,'when ''expired''',$filter$
  when 'profiles-soon' then r.expires_on>=d.today and (r.starts_on is null or r.starts_on<=d.today)
   and exists(select from jsonb_array_elements(r.profiles) p
    where nullif(p->>'end','')::date between d.today and d.today+7
     and (nullif(p->>'start','')::date is null or nullif(p->>'start','')::date<=d.today))
  when 'expired'$filter$);
end
$migration$;
