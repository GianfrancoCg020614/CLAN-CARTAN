-- V411: fecha de inicio explícita, reutilizando el cálculo mensual y la protección de V371.
CREATE FUNCTION cc_internal.cy411_create_monthly_loan(p_client_id uuid, p_principal numeric, p_monthly_rate numeric, p_months integer, p_installments integer, p_final_due date, p_currency text, p_issued_on date)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY INVOKER
 SET search_path TO ''
AS $function$
declare v_user uuid:=auth.uid();v_total numeric;v_total_pct numeric;v_loan uuid;v_due date;v_amount numeric;v_previous numeric:=0;v_n int;
begin
if v_user is null or not (select cc_internal.can_manage_cy(v_user)) then raise exception 'Suscripcion Cobra Ya inactiva';end if;
if not exists(select 1 from public.cy_clients where id=p_client_id and owner_id=v_user) then raise exception 'Cliente no autorizado';end if;
if p_principal is null or p_principal<=0 or p_principal>100000000 then raise exception 'Capital invalido';end if;
if p_monthly_rate is null or p_monthly_rate<0 or p_monthly_rate>100 then raise exception 'La tasa mensual debe estar entre 0 y 100';end if;
if p_months is null or p_months<1 or p_months>120 then raise exception 'El plazo debe estar entre 1 y 120 meses';end if;
if p_installments is null or p_installments<1 or p_installments>360 then raise exception 'Cuotas fuera de rango';end if;
if p_final_due is null or p_final_due<=current_date then raise exception 'Indique vencimiento futuro';end if;
if p_issued_on is null or not isfinite(p_issued_on) or not isfinite(p_final_due) or p_final_due<=p_issued_on then
 raise exception 'El vencimiento debe ser posterior al inicio';
end if;
v_total_pct:=p_monthly_rate*p_months;
v_total:=round(p_principal*(1+v_total_pct/100),2);
insert into public.cy_loans(owner_id,client_id,principal,interest_rate,monthly_interest_rate,duration_months,term_installments,currency,issued_on,first_due_on,interval_months,calculation_method)
values(v_user,p_client_id,p_principal,v_total_pct,p_monthly_rate,p_months,p_installments,p_currency,p_issued_on,
(p_issued_on+greatest(1,round((p_final_due-p_issued_on)::numeric/p_installments)::int))::date,1,'FLAT_SIMPLE')
returning id into v_loan;
for v_n in 1..p_installments loop
v_due:=(p_issued_on+round(((p_final_due-p_issued_on)::numeric*v_n)/p_installments)::int)::date;
if v_n=p_installments then v_amount:=v_total-v_previous;else v_amount:=round(v_total/p_installments,2);end if;
insert into public.cy_installments(loan_id,owner_id,installment_number,due_on,amount) values(v_loan,v_user,v_n,v_due,v_amount);
v_previous:=v_previous+v_amount;
end loop;
return v_loan;
end $function$;

CREATE OR REPLACE FUNCTION public.cy_create_monthly_loan(p_client_id uuid, p_principal numeric, p_monthly_rate numeric, p_months integer, p_installments integer, p_final_due date, p_currency text DEFAULT 'PEN'::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 return cc_internal.cy411_create_monthly_loan(p_client_id,p_principal,p_monthly_rate,p_months,p_installments,p_final_due,p_currency,current_date);
end
$function$;

CREATE FUNCTION cc_internal.cy411_create_loan_with_collateral(p_client_id uuid, p_principal numeric, p_monthly_rate numeric, p_months integer, p_installments integer, p_final_due date, p_currency text, p_collateral text, p_issued_on date)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY INVOKER
 SET search_path TO ''
AS $function$
declare v_id uuid; v_user uuid:=auth.uid();
begin
 if v_user is null or not cc_internal.can_manage_cy(v_user) then raise exception 'Suscripción inactiva'; end if;
 if length(coalesce(p_collateral,''))>1000 then raise exception 'Descripción de garantía demasiado larga';end if;
 v_id:=cc_internal.cy411_create_monthly_loan(p_client_id,p_principal,p_monthly_rate,p_months,p_installments,p_final_due,p_currency,p_issued_on);
 if nullif(trim(coalesce(p_collateral,'')),'') is not null then
  insert into public.cy_loan_collateral(loan_id,owner_id,description) values(v_id,v_user,trim(p_collateral));
 end if;
 return v_id;
end $function$;

revoke all on function cc_internal.cy411_create_monthly_loan(uuid,numeric,numeric,integer,integer,date,text,date) from public,anon,authenticated;
revoke all on function cc_internal.cy411_create_loan_with_collateral(uuid,numeric,numeric,integer,integer,date,text,text,date) from public,anon,authenticated;

do $migration$
declare
 original text := pg_get_functiondef('public.cy371_mutate(text,uuid,jsonb)'::regprocedure);
 patched text;
begin
 patched := regexp_replace(original,
  'result:=public.cy_create_loan_with_collateral\(([^;]+)\);',
  $change$result:=cc_internal.cy411_create_loan_with_collateral(\1,coalesce((p_data->>'issued_on')::date,current_date));$change$);
 if patched=original then raise exception 'No se encontró la creación protegida de préstamos V371'; end if;
 execute patched;
end
$migration$;
