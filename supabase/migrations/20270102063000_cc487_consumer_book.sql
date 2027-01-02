-- Claims are independent from support tickets, authentication and billing.
create table cc_internal.cc487_book (
  folio bigint generated always as identity primary key,
  request_id uuid not null unique,
  received_at timestamptz not null default statement_timestamp(),
  form jsonb not null check (jsonb_typeof(form)='object' and octet_length(form::text)<=36000),
  source_tag text not null,
  copy_hash text not null unique,
  copy_state text not null default 'pending' check (copy_state in ('pending','accepted','failed')),
  replied_at timestamptz,
  replied_by uuid,
  reply_reference text,
  revision text not null default 'V487-20270102'
);
alter table cc_internal.cc487_book enable row level security;
revoke all on cc_internal.cc487_book from public, anon, authenticated, service_role;
create index on cc_internal.cc487_book (received_at desc);
create index on cc_internal.cc487_book ((form->>'correo'),received_at desc);
create index on cc_internal.cc487_book (source_tag,received_at desc);

-- Only the Edge function may call this routine. No API that lists the book for guests.
create function public.cc487_book_service(p_action text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r cc_internal.cc487_book; f jsonb:=p_data->'form'; is_new boolean:=false;
begin
 if p_action='submit' then
  if f->>'tipo' not in ('Reclamo','Queja') or coalesce(length(f->>'correo'),0)<5
     or coalesce(length(f->>'detalle'),0)<1 or coalesce(length(f->>'pedido'),0)<1
     or coalesce(length(f->>'documento'),0)<3 then raise exception 'Hoja incompleta';end if;
  perform pg_advisory_xact_lock(487,1);
  select * into r from cc_internal.cc487_book where request_id=(p_data->>'request')::uuid;
  if found then
   if r.form is distinct from f then return '{"error":"changed"}'::jsonb; end if;
  else
   if (select count(*) from cc_internal.cc487_book where source_tag=p_data->>'tag' and received_at>now()-interval '10 minutes')>=20
      or (select count(*) from cc_internal.cc487_book where form->>'correo'=f->>'correo' and received_at>now()-interval '10 minutes')>=4
      then return '{"error":"busy"}'::jsonb; end if;
   insert into cc_internal.cc487_book(request_id,form,source_tag,copy_hash)
    values((p_data->>'request')::uuid,f,p_data->>'tag',p_data->>'digest') returning * into r;
   is_new:=true;
  end if;
  return jsonb_build_object('folio',r.folio,'fecha',r.received_at,'nuevo',is_new,'envio',r.copy_state);
 elsif p_action='copy' then
  select * into r from cc_internal.cc487_book
   where copy_hash=p_data->>'digest' and received_at>now()-interval '7 days'
    and lower(form->>'documento')=lower(trim(p_data->>'documento'));
  if not found then return '{"error":"unavailable"}'::jsonb;end if;
  return jsonb_build_object('folio',r.folio,'fecha',r.received_at,'form',r.form);
 elsif p_action='sent' then
  update cc_internal.cc487_book set copy_state=p_data->>'state' where request_id=(p_data->>'request')::uuid and copy_state='pending';
  return '{}'::jsonb;
 end if;
 raise exception 'Solicitud no válida';
end $$;
revoke all on function public.cc487_book_service(text,jsonb) from public,anon,authenticated;
grant execute on function public.cc487_book_service(text,jsonb) to service_role;

create function public.cc487_book_admin(p_action text,p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare r cc_internal.cc487_book;
begin
 if auth.uid() is null or public.cc_control_session() is distinct from 'admin' then
  raise exception 'Acceso restringido' using errcode='42501';
 end if;
 if p_action='list' then
  return coalesce((select jsonb_agg(q order by q.folio desc) from (
   select folio,received_at,form->>'tipo' as tipo,form->>'negocio' as negocio,copy_state,replied_at
    from cc_internal.cc487_book
    where (p_data->>'before' is null or folio<(p_data->>'before')::bigint)
     and (p_data->>'status'='all' or replied_at is null)
    order by folio desc limit 20
   ) q),'[]'::jsonb);
 elsif p_action='answered' then
  if coalesce(length(trim(p_data->>'reference')),0) not between 4 and 300 then raise exception 'Indica la referencia de la respuesta enviada';end if;
  update cc_internal.cc487_book set replied_at=statement_timestamp(),replied_by=auth.uid(),reply_reference=trim(p_data->>'reference')
   where folio=(p_data->>'folio')::bigint and replied_at is null returning * into r;
 elsif p_action='open' then
  select * into r from cc_internal.cc487_book where folio=(p_data->>'folio')::bigint;
 else raise exception 'Solicitud no válida';
 end if;
 if r.folio is null then raise exception 'Actualiza la bandeja';end if;
 return jsonb_build_object('folio',r.folio,'fecha',r.received_at,'form',r.form,'envio',r.copy_state,
 'respondido',r.replied_at,'referencia',r.reply_reference);
end $$;
revoke all on function public.cc487_book_admin(text,jsonb) from public,anon,service_role;
grant execute on function public.cc487_book_admin(text,jsonb) to authenticated;

-- Match all three revisions together. A short transition accepts a signup from
-- a registration form already open during the deployment.
create or replace function cc_internal.cc_part1_before_user_created(event jsonb)
returns jsonb language plpgsql set search_path='' as $$
declare
 v_decl jsonb := event->'user'->'user_metadata';
 current_version constant text := 'V487-20270102';
begin
 if coalesce(
     v_decl->'legal_accepted'='true'::jsonb
     and v_decl->'data_processing_accepted'='true'::jsonb
     and ((v_decl->>'terms_version'=current_version and v_decl->>'privacy_version'=current_version
           and v_decl->>'data_processing_version'=current_version)
       or (statement_timestamp()<'2027-01-04 05:00:00+00'::timestamptz
           and v_decl->>'terms_version'='V161-20261021' and v_decl->>'privacy_version'='V161-20261021'
           and v_decl->>'data_processing_version'='V164-20261023')),false)
 then return '{}'::jsonb; end if;
 return jsonb_build_object('error',jsonb_build_object('http_code',422,
   'message','Actualiza la página y revisa los Términos y la Política de privacidad antes de registrarte.'));
end $$;
