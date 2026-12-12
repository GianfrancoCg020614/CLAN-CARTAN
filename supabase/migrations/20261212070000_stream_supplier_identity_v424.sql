-- Identidad comercial privada hasta que el proveedor tiene un producto visible.
create table cc_internal.cc_stream_supplier_profiles (
 seller_id uuid primary key references auth.users(id) on delete cascade,
 public_id text not null check (char_length(public_id) between 3 and 40 and public_id !~ '[[:cntrl:]]'),
 logo_path text not null
);
create unique index cc_stream_supplier_public_id_unique
 on cc_internal.cc_stream_supplier_profiles (lower(public_id));

create table cc_internal.cc_stream_supplier_id_history (
 seller_id uuid not null,
 admin_id uuid not null,
 previous_id text not null,
 new_id text not null,
 reason text not null,
 changed_at timestamptz not null default now()
);
alter table cc_internal.cc_stream_supplier_profiles enable row level security;
alter table cc_internal.cc_stream_supplier_id_history enable row level security;
revoke all on cc_internal.cc_stream_supplier_profiles,cc_internal.cc_stream_supplier_id_history from public,anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('cc-stream-supplier-logos','cc-stream-supplier-logos',true,2097152,
       array['image/jpeg','image/png','image/webp']);

create function public.cc424_can_register_supplier() returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(
  select 1 from public.cc_portal_super_resellers r
  where r.user_id=auth.uid() and r.enabled
 ) and not exists(select 1 from public.cc_admins a where a.user_id=auth.uid());
$$;
revoke all on function public.cc424_can_register_supplier() from public,anon,authenticated;
grant execute on function public.cc424_can_register_supplier() to authenticated;

create policy cc424_supplier_logo_upload on storage.objects for insert to authenticated
with check (
 bucket_id='cc-stream-supplier-logos'
 and name ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png|webp)$'
 and (select public.cc424_can_register_supplier())
);

create function public.cc424_supplier_profile(p_seller uuid default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); target uuid:=coalesce(p_seller,actor);
begin
 if actor is null or (target<>actor and not exists(select 1 from public.cc_admins where user_id=actor)) then
  raise exception 'Sin permiso para consultar este proveedor' using errcode='42501';
 end if;
 return (select jsonb_build_object('public_id',p.public_id,'logo_path',p.logo_path)
         from cc_internal.cc_stream_supplier_profiles p where p.seller_id=target);
end;
$$;

create function public.cc424_save_supplier(p_public_id text,p_logo_path text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); requested text:=regexp_replace(btrim(p_public_id),' +',' ','g');
        saved cc_internal.cc_stream_supplier_profiles%rowtype;
begin
 if not public.cc424_can_register_supplier() then
  raise exception 'El perfil corresponde a proveedores autorizados' using errcode='42501';
 end if;
 if requested is null or char_length(requested) not between 3 and 40 or requested ~ '[[:cntrl:]]' then
  raise exception 'Escribe un ID comercial de 3 a 40 caracteres' using errcode='22023';
 end if;
 if not exists(select 1 from storage.objects where bucket_id='cc-stream-supplier-logos'
               and name=p_logo_path and owner_id=actor::text) then
  raise exception 'Adjunta el logo desde tu propia cuenta' using errcode='22023';
 end if;
 insert into cc_internal.cc_stream_supplier_profiles(seller_id,public_id,logo_path)
 values(actor,requested,p_logo_path)
 on conflict(seller_id) do update set logo_path=excluded.logo_path
 where cc_stream_supplier_profiles.public_id=excluded.public_id
 returning * into saved;
 if not found then
  raise exception 'Solo un administrador puede modificar el ID del proveedor' using errcode='42501';
 end if;
 return jsonb_build_object('public_id',saved.public_id,'logo_path',saved.logo_path);
end;
$$;

create function public.cc424_admin_supplier_id(p_seller uuid,p_expected_id text,p_new_id text,p_reason text) returns text
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); requested text:=regexp_replace(btrim(p_new_id),' +',' ','g');
        reason_text text:=btrim(p_reason);
begin
 if actor is null or not exists(select 1 from public.cc_admins where user_id=actor) then
  raise exception 'Solo un administrador puede modificar el ID del proveedor' using errcode='42501';
 end if;
 if requested is null or char_length(requested) not between 3 and 40 or requested ~ '[[:cntrl:]]'
    or reason_text is null or char_length(reason_text) not between 3 and 500 then
  raise exception 'Completa un ID válido y el motivo de verificación' using errcode='22023';
 end if;
 if requested=p_expected_id then raise exception 'El ID no cambió' using errcode='22023'; end if;
 update cc_internal.cc_stream_supplier_profiles set public_id=requested
 where seller_id=p_seller and public_id=p_expected_id;
 if not found then raise exception 'El ID cambió o aún no fue registrado. Actualiza la ficha'; end if;
 insert into cc_internal.cc_stream_supplier_id_history(seller_id,admin_id,previous_id,new_id,reason)
 values(p_seller,actor,p_expected_id,requested,reason_text);
 return requested;
end;
$$;

create function cc_internal.cc424_require_supplier() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from cc_internal.cc_stream_supplier_profiles where seller_id=new.seller_id) then
  raise exception 'Registra el ID comercial y el logo en Perfil de proveedor antes de publicar' using errcode='23514';
 end if;
 return new;
end;
$$;
revoke all on function cc_internal.cc424_require_supplier() from public,anon,authenticated;
create trigger cc424_require_supplier before insert on public.cc_portal_stream_products
for each row execute function cc_internal.cc424_require_supplier();

create function public.cc424_catalog_suppliers() returns table(product_id uuid,public_id text,logo_path text)
language sql stable security definer set search_path='' as $$
 select c.id,s.public_id,s.logo_path
 from public.cc_portal_public_catalog_v2() c
 join public.cc_portal_stream_products p on p.id=c.id
 join cc_internal.cc_stream_supplier_profiles s on s.seller_id=p.seller_id;
$$;

revoke all on function public.cc424_supplier_profile(uuid),public.cc424_save_supplier(text,text),
 public.cc424_admin_supplier_id(uuid,text,text,text),public.cc424_catalog_suppliers() from public,anon,authenticated;
grant execute on function public.cc424_supplier_profile(uuid),public.cc424_save_supplier(text,text),
 public.cc424_admin_supplier_id(uuid,text,text,text) to authenticated;
grant execute on function public.cc424_catalog_suppliers() to anon,authenticated;
