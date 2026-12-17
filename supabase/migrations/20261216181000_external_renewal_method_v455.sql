alter table cc_internal.stream_external_records add column renewal_method jsonb;

create function public.cc455_external_account_save(
 p_id uuid,p_client text,p_service text,p_expires_on date,p_new boolean,
 p_email text,p_start date,p_capacity integer,p_description text,p_payment jsonb,p_password text default null
)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 saved_id uuid;
 kind text;
 details text;
 method_name text;
 payment jsonb;
begin
 if auth.uid() is null then raise exception 'Acceso denegado' using errcode='42501'; end if;
 if p_payment is not null then
  kind:=p_payment->>'kind';
  details:=btrim(p_payment->>'details');
  method_name:=btrim(p_payment->>'name');
  if jsonb_typeof(p_payment) is distinct from 'object'
   or kind is null or kind not in ('yape','plin','dale','sip_agora','binance','other')
   or details is null or char_length(details) not between 1 and 180
   or (kind='other' and (method_name is null or char_length(method_name) not between 1 and 60))
  then raise exception 'Completa el método de pago y sus datos.' using errcode='22023'; end if;
  payment:=jsonb_build_object('kind',kind,'details',details);
  if kind='other' then payment:=payment || jsonb_build_object('name',method_name); end if;
 end if;
 saved_id:=public.cc441_external_account_save(p_id,p_client,p_service,p_expires_on,p_new,
  p_email,p_start,p_capacity,p_description,case when kind='dale' and details ~ '^9[0-9]{8}$' then details end,p_password);
 update cc_internal.stream_external_records set renewal_method=payment
 where id=saved_id and user_id=auth.uid();
 if not found then raise exception 'Cuenta no disponible' using errcode='42501'; end if;
 return saved_id;
end
$$;

create function public.cc455_external_list(p_offset integer default 0,p_query text default '',
 p_status text default 'all',p_service text default '')
returns table(id uuid,client text,service text,expires_on date,account_email text,starts_on date,
 capacity integer,profiles jsonb,has_password boolean,description text,renewal_yape text,renewal_method jsonb)
language sql stable security definer set search_path='' as $$
 select l.*,r.renewal_method
 from public.cc441_external_list(p_offset,p_query,p_status,p_service) l
 join cc_internal.stream_external_records r on r.id=l.id and r.user_id=auth.uid()
 order by l.expires_on,l.id
$$;

revoke all on function public.cc455_external_account_save(uuid,text,text,date,boolean,text,date,integer,text,jsonb,text),
 public.cc455_external_list(integer,text,text,text) from public,anon,authenticated;
grant execute on function public.cc455_external_account_save(uuid,text,text,date,boolean,text,date,integer,text,jsonb,text),
 public.cc455_external_list(integer,text,text,text) to authenticated;
