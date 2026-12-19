-- Add monthly read-only aggregates to the existing report response.
create or replace function public.cy372_financials(p_start date,p_end date,p_timezone text default null) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare ctx jsonb:=public.cy372_context(p_timezone);u uuid:=auth.uid();d date:=(ctx->>'local_date')::date;r jsonb;
begin
 p_timezone:=ctx->>'timezone';
 if p_start is null or p_end is null or p_start>p_end or p_end-p_start>3660 then raise exception 'Selecciona un periodo válido de hasta 10 años';end if;
 with loans as materialized(
  select l.id,l.currency,l.issued_on,coalesce(c.principal,l.principal) principal,coalesce(b.total,l.total_due) total,
  coalesce(b.paid,0) paid,greatest(0,coalesce(b.total,l.total_due)-coalesce(b.paid,0)) balance
  from public.cy_loans l
  left join lateral(select x.principal from public.cy_loan_corrections x where x.loan_id=l.id and x.owner_id=u order by x.created_at desc,x.id desc limit 1) c on true
  left join lateral(select sum(i.amount) total,sum(i.paid_total) paid from public.cy_installments i where i.loan_id=l.id and i.owner_id=u) b on true
  where l.owner_id=u and l.status<>'CANCELLED'
 ), totals as(
  select currency,sum(principal) principal,sum(greatest(0,total-principal)) interest_agreed,
   sum(paid) payments_total,sum(balance) balance from loans group by currency
 ), payment_months as(
  select l.currency,date_trunc('month',coalesce(p.paid_on,(p.created_at at time zone p_timezone)::date)::timestamp)::date as month,
   sum(p.amount) collected,count(*) payments
  from public.cy_payments p join loans l on l.id=p.loan_id
  where p.owner_id=u and coalesce(p.paid_on,(p.created_at at time zone p_timezone)::date) between p_start and p_end
  group by 1,2
 ), period as(
  select currency,sum(collected) collected,sum(payments) payments from payment_months group by currency
 ), loan_months as(
  select currency,date_trunc('month',issued_on::timestamp)::date as month,sum(principal) principal
  from loans where issued_on between p_start and p_end group by 1,2
 ), monthly as(
  select currency,jsonb_agg(jsonb_build_object('month',month,'principal',coalesce(l.principal,0)::text,
   'collected',coalesce(p.collected,0)::text) order by month) series
  from loan_months l full join payment_months p using(currency,month) group by currency
 ), overdue as(
  select l.currency,count(*) installments,sum(i.amount-i.paid_total) amount
  from public.cy_installments i join loans l on l.id=i.loan_id
  join public.cy_loans raw on raw.id=l.id and raw.owner_id=u and raw.status='ACTIVE'
  where i.owner_id=u and i.due_on<d and i.paid_total<i.amount group by l.currency
 )
 select coalesce(jsonb_agg(jsonb_build_object('currency',t.currency,'principal',t.principal::text,
  'interest_agreed',t.interest_agreed::text,'payments_total',t.payments_total::text,'balance',t.balance::text,
  'principal_recovered',null,'principal_pending',null,'interest_collected',null,
  'collected',coalesce(p.collected,0)::text,'payment_count',coalesce(p.payments,0),
  'monthly',coalesce(m.series,'[]'::jsonb),
  'overdue_count',coalesce(o.installments,0),'overdue_amount',coalesce(o.amount,0)::text) order by t.currency),'[]'::jsonb)
 into r from totals t left join period p on p.currency=t.currency left join overdue o on o.currency=t.currency left join monthly m on m.currency=t.currency;
 return ctx||jsonb_build_object('rows',r,'start',p_start,'end',p_end,'allocation_available',false);
end $$;
