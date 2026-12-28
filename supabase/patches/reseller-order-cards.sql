-- Read-only presentation data for the signed-in buyer. Access codes, accounts
-- and support requests remain behind their existing authorization checks.
create or replace function public.cc480_my_delivery_cards()
returns table(id uuid, service text, supplier text, access_type text, valid_from timestamptz,
              valid_until timestamptz, lifecycle text)
language sql stable security definer set search_path='' as $$
 with purchases as materialized (
  select o.id,o.service,o.product_id,o.seller_id,o.buyer_id,o.order_code
  from public.cc_portal_stream_orders o
  where o.buyer_id=(select auth.uid())
  order by o.created_at desc limit 100
 )
 select p.id,coalesce(nullif(m.catalog_service,''),p.service)::text,s.public_id::text,m.access_type::text,
        d.valid_from,d.valid_until,d.lifecycle::text
 from purchases p
 left join cc_internal.catalog_metadata m on m.product_id=p.product_id
 left join cc_internal.cc_stream_supplier_profiles s on s.seller_id=p.seller_id
 left join cc_internal.sb_order_delivery d
   on d.order_id=cc_internal.sb_delivery_resolve_order(p.order_code,p.buyer_id)
$$;
revoke all on function public.cc480_my_delivery_cards() from public,anon;
grant execute on function public.cc480_my_delivery_cards() to authenticated;
notify pgrst,'reload schema';
