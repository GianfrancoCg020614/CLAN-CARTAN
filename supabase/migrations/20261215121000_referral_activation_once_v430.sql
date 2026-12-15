-- V430: one reward on an eligible paid activation. Preserve all historical amounts.
alter table cc_internal.finance_referral_bonuses
 drop constraint finance_referral_bonuses_amount_pen_check,
 drop constraint finance_referral_bonuses_recovered_pen_check,
 add constraint finance_referral_bonuses_amount_pen_check check (amount_pen in (5,10)),
 add constraint finance_referral_bonuses_recovered_pen_check check (recovered_pen between 0 and amount_pen);
create index finance_referral_bonuses_referred_v430 on cc_internal.finance_referral_bonuses(referred_id);

-- The existing membership operation serializes payments under CC-FINANCE-V320.
-- Fail if a deployed definition no longer matches the version reviewed.
do $v430$
declare spec record; source text; patched text; active_fn regprocedure;
begin
 for spec in select * from (values
  ('public.cc_finance_pay_membership(text,uuid,numeric)',
   'if inviter is not null then',
   'if inviter is not null and kind=''ACTIVATION''
    and not exists(select 1 from cc_internal.finance_referral_bonuses b where b.referred_id=u)
    and not exists(select 1 from public.cc_cobra_referral_bonuses b where b.referred_user_id=u)
    then'),
  ('public.cc_finance_pay_membership(text,uuid,numeric)',
   'finance_referral_bonuses(payment_id,beneficiary_id,referred_id) values(pid,inviter,u)',
   'finance_referral_bonuses(payment_id,beneficiary_id,referred_id,amount_pen) values(pid,inviter,u,10)'),
  ('public.cc_finance_pay_membership(text,uuid,numeric)',
   'balance_pen=balance_pen+5','balance_pen=balance_pen+10'),
  ('public.cc_finance_pay_membership(text,uuid,numeric)',
   '''REFERRAL_BONUS'',pid::text,5,','''REFERRAL_BONUS'',pid::text,10,'),
  ('public.cc_finance_pay_membership(text,uuid,numeric)',
   'Bono recurrente por mensualidad de referido','Recompensa única por activación de referido'),
  ('cc_internal.finance_collect_debt(uuid)',
   'remaining:=5-b.recovered_pen','remaining:=b.amount_pen-b.recovered_pen'),
  ('cc_internal.finance_collect_debt(uuid)',
   'recovered_pen=5-remaining','recovered_pen=b.amount_pen-remaining'),
  ('public.cc_finance_wallet()','sum(5-recovered_pen)','sum(amount_pen-recovered_pen)'),
  ('public.cc_finance_my_referrals()','sum(5-recovered_pen)','sum(amount_pen-recovered_pen)'),
  ('public.cc_finance_admin(text,jsonb)','sum(5-recovered_pen)','sum(amount_pen-recovered_pen)'),
  ('public.cc_finance_my_movements()','Bono recurrente por referido','Recompensa por referido')
 ) patch(fn,before_text,after_text)
 loop
  active_fn:=spec.fn::regprocedure;
  source:=pg_get_functiondef(active_fn);
  patched:=replace(source,spec.before_text,spec.after_text);
  if patched=source then raise exception 'V430 requiere revisar la función %',active_fn;end if;
  execute patched;
 end loop;
end
$v430$;
