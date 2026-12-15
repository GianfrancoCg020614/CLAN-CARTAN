create function public.cc444_external_attention()
returns table(service text,due_today bigint,due_soon bigint,unpaid bigint,incomplete bigint,date_conflicts bigint)
language sql stable security definer set search_path='' as $$
 with conflicts as (
  select case when grouping(lower(r.service))=1 then '' else lower(r.service) end service,count(*) total
  from cc_internal.stream_external_records r
  cross join lateral jsonb_array_elements(r.profiles) p
  where r.user_id=auth.uid() and nullif(p->>'end','')::date>r.expires_on
   and nullif(p->>'end','')::date >= (now() at time zone 'America/Lima')::date
  group by grouping sets ((lower(r.service)),())
 )
 select a.service,a.due_today,a.due_soon,a.unpaid,a.incomplete,coalesce(c.total,0)
 from public.cc443_external_attention() a left join conflicts c using(service)
$$;
revoke all on function public.cc444_external_attention() from public,anon,authenticated;
grant execute on function public.cc444_external_attention() to authenticated;

do $migration$
declare definition text;
begin
 select pg_get_functiondef('public.cc441_external_list(integer,text,text,text)'::regprocedure) into definition;
 if strpos(definition,'when ''profiles-unpaid''')=0 then raise exception 'No se encontró el filtro de perfiles';end if;
 execute replace(definition,'when ''profiles-unpaid''',$filter$
  when 'profiles-date-conflicts' then exists(select from jsonb_array_elements(r.profiles) p
   where nullif(p->>'end','')::date>r.expires_on and nullif(p->>'end','')::date>=d.today)
  when 'profiles-unpaid'$filter$);
end
$migration$;

alter table cc_internal.stream_external_profile_history
 drop constraint stream_external_profile_history_action_check,
 add constraint stream_external_profile_history_action_check check(action in ('renew','archive','transfer_out','transfer_in'));

create function cc_internal.cc444_transfer_slot(p_profiles jsonb,p_metadata jsonb,p_capacity integer,p_today date)
returns integer language sql stable set search_path='' as $$
 select slot from generate_series(1,coalesce(p_capacity,10000)) slot
 where (select count(*) from jsonb_array_elements(p_profiles) p
        where nullif(p->>'end','') is null or (p->>'end')::date>=p_today)<coalesce(p_capacity,10000)
 and not exists(select from jsonb_array_elements(p_profiles) with ordinality p(value,idx)
  where coalesce((p_metadata->((p.idx-1)::integer)->>'slot')::integer,p.idx::integer)=slot)
 order by slot limit 1
$$;
revoke all on function cc_internal.cc444_transfer_slot(jsonb,jsonb,integer,date) from public,anon,authenticated;

create function public.cc444_external_transfer_targets(p_account uuid,p_index integer)
returns table(id uuid,client text,expires_on date,slot integer)
language sql stable security definer set search_path='' as $$
 select t.id,t.client,t.expires_on,p.slot
 from cc_internal.stream_external_records s
 join cc_internal.stream_external_records t on t.user_id=s.user_id and lower(t.service)=lower(s.service) and t.id<>s.id
 cross join (select (now() at time zone 'America/Lima')::date today) d
 cross join lateral (select cc_internal.cc444_transfer_slot(t.profiles,t.profile_metadata,t.capacity,d.today) slot) p
 where s.id=p_account and s.user_id=auth.uid() and p_index>=0
 and nullif(s.profiles->p_index->>'end','')::date>=d.today
 and t.expires_on>=nullif(s.profiles->p_index->>'end','')::date
 and (t.starts_on is null or t.starts_on<=greatest(d.today,nullif(s.profiles->p_index->>'start','')::date))
 and p.slot is not null
 order by t.expires_on,t.client,t.id
$$;

create function public.cc444_external_transfer(p_request uuid,p_account uuid,p_index integer,p_expected jsonb,p_target uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); s cc_internal.stream_external_records; t cc_internal.stream_external_records;
 today date:=(now() at time zone 'America/Lima')::date; old jsonb; meta jsonb; basic jsonb; pins jsonb; next_slot integer;
 before_transfer jsonb; after_transfer jsonb;
begin
 if actor is null or exists(select from public.cc_admins where user_id=actor) then raise exception 'Acceso denegado' using errcode='42501';end if;
 if p_request is null or p_index is null or p_index<0 or p_account is null or p_target is null or p_account=p_target
  then raise exception 'Solicitud inválida';end if;
 perform pg_advisory_xact_lock(hashtextextended('CC-FINANCE-V320',0));
 select h.result into after_transfer from cc_internal.stream_external_profile_history h
 where h.request_id=p_request and h.user_id=actor and h.account_id=p_account and h.action='transfer_out';
 if found then
  if after_transfer->>'target_id'=p_target::text then return p_target;end if;
  raise exception 'Referencia utilizada';
 end if;
 if not coalesce((public.cc430_external_status()->>'active_until')::timestamptz>clock_timestamp(),false)
  then raise exception 'Activa el módulo para gestionar perfiles';end if;
 select * into s from cc_internal.stream_external_records where id=p_account and user_id=actor for update;
 select * into t from cc_internal.stream_external_records where id=p_target and user_id=actor for update;
 basic:=s.profiles->p_index;meta:=coalesce(s.profile_metadata->p_index,'{}');old:=basic||meta;
 if old is null or old is distinct from p_expected then raise exception 'El perfil cambió. Actualiza antes de continuar';end if;
 select tg.slot into next_slot from public.cc444_external_transfer_targets(p_account,p_index) tg where tg.id=p_target;
 if next_slot is null then raise exception 'La cuenta de destino ya no está disponible para este perfil';end if;
 if s.profile_pin_secret is not null and meta->>'profile_id' is not null then
  select decrypted_secret::jsonb into pins from vault.decrypted_secrets where id=s.profile_pin_secret;
  if pins is not null then perform vault.update_secret(s.profile_pin_secret,(pins-(meta->>'profile_id'))::text);end if;
 end if;
 while jsonb_array_length(t.profile_metadata)<jsonb_array_length(t.profiles) loop
  t.profile_metadata:=t.profile_metadata||'[{}]'::jsonb;
 end loop;
 meta:=meta||jsonb_build_object('slot',next_slot,'profile_id',gen_random_uuid(),'has_pin',false);
 update cc_internal.stream_external_records set profiles=s.profiles-p_index,profile_metadata=s.profile_metadata-p_index where id=s.id;
 update cc_internal.stream_external_records set profiles=t.profiles||jsonb_build_array(basic),
  profile_metadata=t.profile_metadata||jsonb_build_array(meta) where id=t.id;
 before_transfer:=(old-'has_pin')||jsonb_build_object('source',s.client);
 after_transfer:=((basic||meta)-'has_pin')||jsonb_build_object('target',t.client,'target_id',t.id);
 insert into cc_internal.stream_external_profile_history(request_id,user_id,account_id,action,previous,result)
 values(p_request,actor,s.id,'transfer_out',before_transfer,after_transfer),
       (gen_random_uuid(),actor,t.id,'transfer_in',before_transfer,after_transfer);
 return t.id;
end
$$;
revoke all on function public.cc444_external_transfer_targets(uuid,integer),public.cc444_external_transfer(uuid,uuid,integer,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.cc444_external_transfer_targets(uuid,integer),public.cc444_external_transfer(uuid,uuid,integer,jsonb,uuid) to authenticated;
