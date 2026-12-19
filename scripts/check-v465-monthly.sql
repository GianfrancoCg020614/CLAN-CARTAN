begin;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
do $$
declare report jsonb; row_data jsonb;
begin
 report:=public.cy372_financials(current_date-90,current_date+90,'America/Lima');
 if not exists(select from jsonb_array_elements(report->'rows') row
  where jsonb_array_length(row->'monthly')>0)
 then raise exception 'No se devolvieron importes agrupados';end if;
 for row_data in select value from jsonb_array_elements(report->'rows') loop
  if (row_data->>'collected')::numeric is distinct from
   (select coalesce(sum((entry->>'collected')::numeric),0) from jsonb_array_elements(row_data->'monthly') entry)
  then raise exception 'Los cobros mensuales no coinciden con el total por moneda';end if;
 end loop;
end
$$;
rollback;
