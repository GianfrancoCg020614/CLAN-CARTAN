-- A profile occupies its position for as long as it belongs to the account.
-- Archive (or a confirmed transfer of an active profile) removes it with history.
-- Use guarded replacements to preserve existing ownership, ACLs and other filters.
do $migration$
declare
 fn regprocedure;
 src text;
 capacity_rule constant text:=$old$jsonb_array_length(p_profiles)>10000 or (
  select count(*) from jsonb_array_elements(p_profiles) p
  where nullif(p->>'end','')::date is null
     or nullif(p->>'end','')::date >= (now() at time zone 'America/Lima')::date
 )>coalesce(p_capacity,10000)$old$;
 free_rule constant text:=$old$(r.capacity is null or r.capacity>(select count(*) from jsonb_array_elements(r.profiles) p
    where nullif(p->>'end','') is null or (p->>'end')::date>=d.today))$old$;
 lock_point constant text:='perform public.cc430_external_save(p_id,p_client,p_service,p_expires_on,p_new);';
 renewal_rule constant text:=$old$if previous_end<today and rec.capacity is not null and (
   select count(*) from jsonb_array_elements(rec.profiles) p
   where nullif(p->>'end','') is null or (p->>'end')::date>=today)>=rec.capacity
   then raise exception 'La cuenta no tiene cupos libres';end if;$old$;
begin
 src:=pg_get_functiondef('public.cc431_external_save(uuid,text,text,date,boolean,text,date,integer,jsonb,text)'::regprocedure);
 if strpos(src,capacity_rule)=0 or strpos(src,lock_point)=0 then
  raise exception 'Se modificó el guardado de perfiles. Revisar la regla de cupos.';
 end if;
 src:=replace(src,capacity_rule,'jsonb_array_length(p_profiles)>coalesce(p_capacity,10000)');
 src:=replace(src,'Hay más perfiles registrados que cupos','No hay suficientes cupos. Los perfiles vencidos siguen ocupados hasta archivarlos.');
 -- The shared lock and ownership checks in cc430 run first. A stale bulk save
 -- or a repeated account creation must not erase positions that are now in use.
 src:=replace(src,lock_point,lock_point||$guard$
 if exists (select 1 from cc_internal.stream_external_records r
    where r.id=p_id and r.user_id=auth.uid() and jsonb_array_length(r.profiles)>jsonb_array_length(p_profiles))
 then raise exception 'La cuenta cambió. Para liberar un perfil vencido usa Archivar.';end if;
$guard$);
 execute src;

 foreach fn in array array['public.cc432_external_list(integer,text,text)'::regprocedure,
                          'public.cc441_external_list(integer,text,text,text)'::regprocedure] loop
  src:=pg_get_functiondef(fn);
  if strpos(src,free_rule)=0 or strpos(src,'when ''slots-free''')=0 then
   raise exception 'Revisar el filtro de cupos en %',fn;
  end if;
  src:=replace(src,free_rule,'jsonb_array_length(r.profiles)<coalesce(r.capacity,10000)');
  execute replace(src,'when ''slots-free''',$filter$when 'profiles-expired' then exists (
   select 1 from jsonb_array_elements(r.profiles) p where nullif(p->>'end','')::date<d.today)
  when 'slots-free'$filter$);
 end loop;

 -- Renewal keeps the existing position. Only new profiles need a vacant one.
 src:=pg_get_functiondef('public.cc440_external_profile_change(uuid,uuid,integer,jsonb,text,integer,numeric,boolean)'::regprocedure);
 if strpos(src,renewal_rule)=0 then raise exception 'Revisar la renovación de perfiles';end if;
 execute replace(src,renewal_rule,'');
end
$migration$;

-- Keep the signature for callers which pass the date for service validity.
create or replace function cc_internal.cc444_transfer_slot(p_profiles jsonb,p_metadata jsonb,p_capacity integer,p_today date)
returns integer language sql stable set search_path='' as $$
 select slot from generate_series(1,coalesce(p_capacity,10000)) slot
 where jsonb_array_length(p_profiles)<coalesce(p_capacity,10000)
 and not exists(select from jsonb_array_elements(p_profiles) with ordinality p(value,idx)
  where coalesce((p_metadata->((p.idx-1)::integer)->>'slot')::integer,p.idx::integer)=slot)
 order by slot limit 1
$$;
