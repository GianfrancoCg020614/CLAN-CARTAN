alter table public.cy_loan_corrections
 add column previous_issued_on date,
 add column revised_issued_on date;

create function cc_internal.cy416_correct_loan(
 p_loan_id uuid,p_principal numeric,p_monthly_rate numeric,p_months integer,
 p_due_on date,p_reason text,p_issued_on date
) returns uuid
language plpgsql
security invoker
set search_path=''
as $$
declare
 v_owner uuid:=auth.uid();
 v_loan public.cy_loans%rowtype;
 v_correction uuid;
 v_first date;
begin
 if p_issued_on is null then
  return public.cy_correct_loan(p_loan_id,p_principal,p_monthly_rate,p_months,p_due_on,p_reason);
 end if;
 if v_owner is null or not cc_internal.can_manage_cy(v_owner) then
  raise exception 'Cobra Ya no está activo';
 end if;
 select * into v_loan from public.cy_loans
 where id=p_loan_id and owner_id=v_owner for update;
 if not found or v_loan.status<>'ACTIVE' then raise exception 'Préstamo no editable';end if;
 if p_issued_on=v_loan.issued_on then
  return public.cy_correct_loan(p_loan_id,p_principal,p_monthly_rate,p_months,p_due_on,p_reason);
 end if;
 if p_due_on is null or not isfinite(p_issued_on) or not isfinite(p_due_on) or p_due_on<=p_issued_on then
  raise exception 'El vencimiento debe ser posterior al inicio';
 end if;
 if exists(select 1 from public.cy_payments where loan_id=p_loan_id)
 or exists(select 1 from public.cy_installments where loan_id=p_loan_id and paid_total<>0) then
  raise exception 'Solo puedes cambiar el inicio de un préstamo sin abonos';
 end if;
 with schedule as (
  select id,row_number() over(order by installment_number,id) as position,count(*) over() as count
  from public.cy_installments where loan_id=p_loan_id and owner_id=v_owner
 )
 update public.cy_installments i
 set due_on=p_issued_on+round((p_due_on-p_issued_on)::numeric*s.position/s.count)::integer
 from schedule s where i.id=s.id;
 v_correction:=public.cy_correct_loan(p_loan_id,p_principal,p_monthly_rate,p_months,p_due_on,p_reason);
 select min(due_on) into v_first from public.cy_installments where loan_id=p_loan_id and owner_id=v_owner;
 update public.cy_loans set issued_on=p_issued_on,first_due_on=v_first where id=p_loan_id and owner_id=v_owner;
 update public.cy_loan_corrections set previous_issued_on=v_loan.issued_on,revised_issued_on=p_issued_on
 where id=v_correction and loan_id=p_loan_id and owner_id=v_owner;
 return v_correction;
end $$;

revoke all on function cc_internal.cy416_correct_loan(uuid,numeric,numeric,integer,date,text,date) from public,anon,authenticated;

do $migration$
declare
 original text:=pg_get_functiondef('public.cy371_mutate(text,uuid,jsonb)'::regprocedure);
 patched text;
begin
 patched:=regexp_replace(original,'result:=public.cy_correct_loan\(([^;]+)\);',
  $patch$result:=cc_internal.cy416_correct_loan(\1,(p_data->>'issued_on')::date);$patch$);
 if patched=original then raise exception 'No se encontró la corrección existente';end if;
 execute patched;
end
$migration$;
