begin;
insert into auth.users values('41600000-0000-4000-8000-000000000001');
insert into cc_internal.test_access(user_id,active) values('41600000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claim.sub','41600000-0000-4000-8000-000000000001',true);
insert into public.cy_clients(id,owner_id,full_name) values('41600000-0000-4000-8000-000000000002',auth.uid(),'Cliente sintético');
do $$
declare
 loan uuid;
 correction uuid;
 request_id uuid:=gen_random_uuid();
 payload jsonb;
 detail jsonb;
begin
 loan:=public.cy_create_monthly_loan('41600000-0000-4000-8000-000000000002',100,2,2,2,current_date+60,'PEN');
 payload:=jsonb_build_object('loan_id',loan,'principal',100,'monthly_rate',2,'months',2,
  'issued_on','2096-01-01','final_due','2096-03-01','reason','Fecha ingresada por error');
 correction:=public.cy371_mutate('correct',request_id,payload);
 if correction is distinct from public.cy371_mutate('correct',request_id,payload) then
  raise exception 'La corrección debe ser idempotente';
 end if;
 detail:=public.cy371_loan(loan);
 if (detail->>'issued_on')::date is distinct from date '2096-01-01'
 or (detail->>'total_due')::numeric is distinct from 104
 or (detail->'installments'->0->>'due_on')::date is distinct from date '2096-01-31'
 or (detail->'installments'->1->>'due_on')::date is distinct from date '2096-03-01'
 or (detail->'corrections'->0->>'previous_issued_on')::date is distinct from current_date
 or (detail->'corrections'->0->>'revised_issued_on')::date is distinct from date '2096-01-01'
 then raise exception 'La ficha debe reflejar el inicio, cronograma, total e historial'; end if;
 perform public.cy_record_payment(loan,10,'Abono sintético');
 begin
  perform public.cy371_mutate('correct',gen_random_uuid(),payload||jsonb_build_object('issued_on','2096-01-02'));
  raise exception 'Se aceptó cambiar el inicio con abonos';
 exception when raise_exception then
  if sqlerrm<>'Solo puedes cambiar el inicio de un préstamo sin abonos' then raise; end if;
 end;
 if has_function_privilege('authenticated','cc_internal.cy416_correct_loan(uuid,numeric,numeric,integer,date,text,date)','EXECUTE') then
  raise exception 'La función auxiliar debe ser privada';
 end if;
end $$;
rollback;
