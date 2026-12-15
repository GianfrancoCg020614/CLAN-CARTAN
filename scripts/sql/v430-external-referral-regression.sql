-- SOLO CI: usuarios y saldo ficticios. Todos los movimientos se revierten.
begin;
create function pg_temp.check_v430(value boolean, message text) returns void language plpgsql as $$
begin if value is not true then raise exception 'FAIL V430 %',message;end if;end
$$;
insert into auth.users(id,email) select ('43000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,
 'v430-'||i||'@example.invalid' from generate_series(1,5)i;
insert into public.cc_admins values('43000000-0000-4000-8000-000000000001');
insert into public.cc_businesses(code) values('COBRA_YA'),('MI_COCHERA'),('MI_ALQUILER'),('STREAM_BULLS') on conflict do nothing;
insert into public.cc_plans(business_id,code,title,billing_type,price_pen,is_active)
 select id,'STREAM_MONTHLY','Mensual','MONTHLY',25,true from public.cc_businesses where code='STREAM_BULLS' on conflict do nothing;
insert into public.cc_real_service_wallets(user_id,service,balance_pen) values
 ('43000000-0000-4000-8000-000000000002','STREAM_BULLS',150),
 ('43000000-0000-4000-8000-000000000004','STREAM_BULLS',30),
 ('43000000-0000-4000-8000-000000000005','STREAM_BULLS',40);
insert into public.cc_clan_attributions(referred_user_id,inviter_user_id) values
 ('43000000-0000-4000-8000-000000000002','43000000-0000-4000-8000-000000000003'),
 ('43000000-0000-4000-8000-000000000005','43000000-0000-4000-8000-000000000003');
insert into public.cc_cobra_referral_bonuses(beneficiary_user_id,referred_user_id,amount_pen,status)
 values('43000000-0000-4000-8000-000000000003','43000000-0000-4000-8000-000000000005',5,'CREDITED');
select set_config('request.jwt.claim.sub','43000000-0000-4000-8000-000000000002',true);
select pg_temp.check_v430((public.cc430_external_status()->>'amount_pen')::numeric=20,'Tarifa afiliado');
select public.cc430_external_pay('43000000-0000-4000-8100-000000000001',20,null);
select public.cc430_external_pay('43000000-0000-4000-8100-000000000001',20,null);
select pg_temp.check_v430((public.cc_finance_wallet()->>'available_pen')::numeric=130,'Cobro externo idempotente, solo saldo real');
select pg_temp.check_v430(not exists(select 1 from cc_internal.finance_referral_bonuses where referred_id=auth.uid()),'Externo excluido de referido');
do $$begin
 begin perform public.cc430_external_pay('43000000-0000-4000-8100-000000000002',20,null);
  raise exception 'FAIL cita obsoleta';
 exception when raise_exception then if sqlerrm='FAIL cita obsoleta' then raise;end if;end;
end $$;
select public.cc430_external_save('43000000-0000-4000-8100-000000000003','Cliente sintético','Servicio X',current_date+30,true);
select public.cc_finance_pay_membership('STREAM_BULLS','43000000-0000-4000-8100-000000000004',25);
select pg_temp.check_v430((public.cc430_external_status()->>'amount_pen')::numeric=10,'Tarifa distribuidor');
select public.cc_finance_pay_membership('COBRA_YA','43000000-0000-4000-8100-000000000005',
 (select amount_pen from cc_internal.finance_rates where service='COBRA_YA' order by id desc limit 1));
select public.cc_finance_pay_membership('STREAM_BULLS','43000000-0000-4000-8100-000000000006',25);
select pg_temp.check_v430((select count(*)=1 and sum(amount_pen)=10 from cc_internal.finance_referral_bonuses where referred_id=auth.uid()),
 'Una recompensa de S/10, sin segundo negocio ni renovación');

select set_config('request.jwt.claim.sub','43000000-0000-4000-8000-000000000005',true);
select public.cc_finance_pay_membership('STREAM_BULLS','43000000-0000-4000-8100-000000000007',25);
select pg_temp.check_v430(not exists(select 1 from cc_internal.finance_referral_bonuses where referred_id=auth.uid()),'Recompensa histórica excluye nuevo premio');
select pg_temp.check_v430(not exists(select 1 from public.cc430_external_list()),'Carteras aisladas');
do $$begin
 begin perform public.cc430_external_grant(null,30,'Intento no autorizado');
  raise exception 'FAIL cortesía sin ADMIN';exception when insufficient_privilege then null;end;
end $$;

select set_config('request.jwt.claim.sub','43000000-0000-4000-8000-000000000001',true);
select public.cc430_external_grant(null,7,'Cortesía global de prueba');
select public.cc430_external_grant('43000000-0000-4000-8000-000000000004',7,'Cortesía individual de prueba');
select set_config('request.jwt.claim.sub','43000000-0000-4000-8000-000000000004',true);
select pg_temp.check_v430((public.cc430_external_status()->>'active')::boolean,'Cortesía activa');
do $$begin
 begin perform public.cc430_external_pay('43000000-0000-4000-8100-000000000008',20,null);
  raise exception 'FAIL cobro durante cortesía';
 exception when raise_exception then if sqlerrm='FAIL cobro durante cortesía' then raise;end if;end;
end $$;

select set_config('request.jwt.claim.sub','43000000-0000-4000-8000-000000000001',true);
select public.cc430_external_grant(null,0,'Retiro global de prueba');
select public.cc430_external_grant('43000000-0000-4000-8000-000000000004',0,'Retiro individual de prueba');
select pg_temp.check_v430(not (public.cc430_external_status('43000000-0000-4000-8000-000000000004')->>'active')::boolean,'Retiro deja al usuario sin cortesía');
select pg_temp.check_v430((public.cc430_external_status('43000000-0000-4000-8000-000000000002')->>'active')::boolean,'Retiro conserva vigencia pagada');
select pg_temp.check_v430(not has_function_privilege('anon','public.cc430_external_pay(uuid,numeric,timestamptz)','EXECUTE'),'Anónimo bloqueado');
rollback;
