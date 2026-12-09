-- Run only against the disposable V371 PostgreSQL fixture.
begin;
insert into auth.users(id) values('41100000-0000-4000-8000-000000000001');
insert into cc_internal.test_access(user_id,active) values('41100000-0000-4000-8000-000000000001',true);
insert into public.cy_clients(id,owner_id,full_name)
values('41100000-0000-4000-8000-000000000002','41100000-0000-4000-8000-000000000001','Cliente sintético V411');
select set_config('request.jwt.claim.sub','41100000-0000-4000-8000-000000000001',true);
do $$
declare
 customer uuid:='41100000-0000-4000-8000-000000000002';
 payload jsonb;
 loan_id_result uuid;
 previous uuid;
 due_dates date[];
 amounts numeric[];
begin
 previous:=public.cy_create_monthly_loan(customer,100,2,2,3,current_date+60,'PEN');
 if (select issued_on from public.cy_loans where cy_loans.id=previous) is distinct from current_date then
  raise exception 'El contrato de la RPC anterior debe conservarse';
 end if;
 payload:=jsonb_build_object('client_id',customer,'principal',100,'monthly_rate',2,'months',2,'installments',3,
  'final_due','2096-02-29','issued_on','2095-12-31','currency','PEN','collateral','Garantía sintética');
 loan_id_result:=public.cy371_mutate('loan','41100000-0000-4000-8000-000000000003',payload);
 if loan_id_result is distinct from public.cy371_mutate('loan','41100000-0000-4000-8000-000000000003',payload) then
  raise exception 'El reintento debe conservar el mismo préstamo';
 end if;
 select array_agg(i.due_on order by installment_number),array_agg(i.amount order by installment_number)
 into due_dates,amounts from public.cy_installments i where i.loan_id=loan_id_result;
 if due_dates is distinct from array[date '2096-01-20',date '2096-02-09',date '2096-02-29']
    or amounts is distinct from array[34.67,34.67,34.66] then
  raise exception 'Cronograma o redondeo incorrectos: % / %',due_dates,amounts;
 end if;
 if not exists(select 1 from public.cy_loans l where l.id=loan_id_result and l.issued_on=date '2095-12-31' and l.total_due=104)
    or not exists(select 1 from public.cy_loan_collateral where loan_id=loan_id_result and description='Garantía sintética') then
  raise exception 'Fecha, garantía o importe no persistidos';
 end if;
 begin
  perform public.cy371_mutate('loan',gen_random_uuid(),payload||jsonb_build_object('issued_on','2096-03-01'));
  raise exception 'Se aceptó un fin anterior al inicio';
 exception when raise_exception then
  if sqlerrm<>'El vencimiento debe ser posterior al inicio' then raise; end if;
 end;
 begin
  perform public.cy371_mutate('loan',gen_random_uuid(),payload||jsonb_build_object('final_due','2000-02-29','issued_on','2000-01-01'));
  raise exception 'Se aceptó un vencimiento pasado';
 exception when raise_exception then
  if sqlerrm<>'Indique vencimiento futuro' then raise; end if;
 end;
 if has_function_privilege('authenticated','cc_internal.cy411_create_monthly_loan(uuid,numeric,numeric,integer,integer,date,text,date)','EXECUTE') then
  raise exception 'La función auxiliar debe ser privada';
 end if;
end $$;
rollback;
select 'PASS V411: inicio, cronograma bisiesto, redondeo, idempotencia, garantía, validación y compatibilidad' as result;
