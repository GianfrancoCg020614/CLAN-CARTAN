alter table public.cc_portal_stream_products
 add column terms text not null default '',
 drop constraint cc_portal_stream_products_description_check,
 add constraint cc_portal_stream_products_description_check check(char_length(description)<=12000),
 add constraint cc_portal_stream_products_terms_check check(char_length(terms)<=12000);

do $migration$
declare
 original text:=pg_get_functiondef('public.cc_portal_publish_stream_product(text,text,integer,numeric,numeric,integer,text,text)'::regprocedure);
 patched text;
begin
 patched:=replace(original,'length(coalesce(p_description,''''))>1000','length(coalesce(p_description,''''))>12000');
 if patched=original then raise exception 'No se encontró el límite original de la descripción';end if;
 execute patched;
end
$migration$;

create function public.cc_portal_publish_stream_product_v2(
 p_service text,p_title text,p_duration_days integer,p_price_pen numeric,
 p_distributor_price_pen numeric,p_cost_pen numeric,p_stock integer,p_whatsapp text,
 p_description text,p_terms text
) returns uuid
language plpgsql security definer set search_path=''
as $$
declare
 product_id uuid;
begin
 if char_length(coalesce(p_terms,''))>12000 then
  raise exception 'Los términos admiten hasta 12.000 caracteres' using errcode='22023';
 end if;
 product_id:=public.cc_portal_publish_stream_product_v2(p_service,p_title,p_duration_days,
  p_price_pen,p_distributor_price_pen,p_cost_pen,p_stock,p_whatsapp,p_description);
 update public.cc_portal_stream_products set terms=coalesce(p_terms,'')
 where id=product_id and seller_id=auth.uid();
 return product_id;
end $$;
revoke all on function public.cc_portal_publish_stream_product_v2(text,text,integer,numeric,numeric,numeric,integer,text,text,text) from public,anon,authenticated;
grant execute on function public.cc_portal_publish_stream_product_v2(text,text,integer,numeric,numeric,numeric,integer,text,text,text) to authenticated;

create function public.cc422_catalog_terms(p_product_id uuid) returns text
language sql stable security definer set search_path=''
as $$
 select p.terms
 from public.cc_portal_public_catalog() c
 join public.cc_portal_stream_products p on p.id=c.id
 where c.id=p_product_id;
$$;
revoke all on function public.cc422_catalog_terms(uuid) from public,anon,authenticated;
grant execute on function public.cc422_catalog_terms(uuid) to anon,authenticated;
notify pgrst,'reload schema';
