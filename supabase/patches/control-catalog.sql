-- After privileged-panel-authorization and privileged-panel-email-otp.
begin;
create table cc_internal.catalog_categories(
 name text primary key check(name=btrim(name) and length(name) between 2 and 40 and lower(name)<>'todos' and name !~ '[[:cntrl:]<>]')
);
create unique index catalog_category_lower on cc_internal.catalog_categories(lower(name));
insert into cc_internal.catalog_categories values ('Streaming'),('Recursos'),('Entrenamiento'),('Audio y música'),('Inteligencia artificial'),('Videojuegos');
create table cc_internal.catalog_metadata(
 product_id uuid primary key references public.cc_portal_stream_products(id) on delete cascade,
 tone text not null check(tone in ('#5246dc','#9633df','#ce237f','#d43153','#e07b13','#038b69','#008ca9','#1766d7')),
 effect text not null check(effect in ('Nebulosa','Rayos','Nebulosa y rayos','Solo color')),
 category text not null references cc_internal.catalog_categories(name),
 access_type text not null check(access_type in ('Cuenta completa','Perfil','Licencia','Otro')),
 catalog_service text not null check(length(btrim(catalog_service)) between 1 and 64)
);
alter table cc_internal.catalog_categories enable row level security;
alter table cc_internal.catalog_metadata enable row level security;
revoke all on cc_internal.catalog_categories,cc_internal.catalog_metadata from public,anon,authenticated;

create function public.cc_catalog_facets() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('categories',(select jsonb_agg(name order by name) from cc_internal.catalog_categories),
 'offers',(select jsonb_object_agg(m.product_id,to_jsonb(m)-'product_id')
 from cc_internal.catalog_metadata m join public.cc_portal_public_catalog_v3() p on p.id=m.product_id));
$$;
revoke all on function public.cc_catalog_facets() from public;
grant execute on function public.cc_catalog_facets() to anon,authenticated;

create function public.cc_catalog_add_category(p_name text) returns text language plpgsql security definer set search_path='' as $$
begin
 if cc_internal.privileged_email_session_verified('admin') is not true then
  raise exception 'Acceso denegado' using errcode='42501';
 end if;
 insert into cc_internal.catalog_categories values(btrim(p_name));
 return btrim(p_name);
end $$;
revoke all on function public.cc_catalog_add_category(text) from public,anon;
grant execute on function public.cc_catalog_add_category(text) to authenticated;

create function public.cc_control_publish(
 p_service text,p_title text,p_duration_days integer,p_price_pen numeric,p_distributor_price_pen numeric,
 p_cost_pen numeric,p_stock integer,p_whatsapp text,p_description text,p_category text,p_access text,p_catalog_service text,p_terms text default '',p_tone text default '#5246dc',p_effect text default 'Nebulosa y rayos'
) returns uuid language plpgsql security definer set search_path='' as $$
declare product uuid;
begin
 if cc_internal.privileged_email_session_verified('superreseller') is not true then
  raise exception 'Acceso denegado' using errcode='42501';
 end if;
 product:=public.cc_portal_publish_stream_product_v2(p_service,p_title,p_duration_days,p_price_pen,
  p_distributor_price_pen,p_cost_pen,p_stock,p_whatsapp,p_description,p_terms);
 insert into cc_internal.catalog_metadata values(product,p_tone,p_effect,p_category,p_access,
  case when p_service='Otro' then btrim(p_catalog_service) else p_service end);
 return product;
end $$;
revoke all on function public.cc_control_publish(text,text,integer,numeric,numeric,numeric,integer,text,text,text,text,text,text,text,text) from public,anon;
grant execute on function public.cc_control_publish(text,text,integer,numeric,numeric,numeric,integer,text,text,text,text,text,text,text,text) to authenticated;
create or replace function public.cc_control_session()
returns text language sql stable security invoker set search_path='' as $$
 select case when actor is not null and cc_internal.privileged_email_session_verified(actor)
             then actor end
 from (select cc_internal.privileged_panel_for_actor() actor) role_check
$$;
revoke all on function public.cc_control_session() from public,anon;
grant execute on function public.cc_control_session() to authenticated;

notify pgrst,'reload schema';
commit;
