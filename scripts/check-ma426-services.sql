begin;
do $$
declare l uuid:=gen_random_uuid(); r uuid:=gen_random_uuid(); t uuid;
begin
 perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
 insert into ma_leases(id,reseller_id,state,start_on,mode,periods,currency) values(l,ma_guard(),'ACTIVE','2024-01-31','MONTH',3,'PEN');
 assert ma_services_v426(l,'LUZ',0,gen_random_uuid(),120,1)=0;
 assert ma_services_v426(l,'LUZ',1,r,145,1)=25;
 assert ma_services_v426(l,'LUZ',1,r,145,1)=25;
 assert (select due_on='2024-02-29' from ma_ledger where request_id=r);
 assert ma_services_v426(l,'LUZ',2,gen_random_uuid(),155,1.25)=12.50;
 assert (select previous_reading=145 and reading_on='2024-03-31' from ma_meter_readings where billing_cycle=2);
 begin perform ma_services_v426(l,'LUZ',3,gen_random_uuid(),153,1);raise exception 'retroceso permitido';exception when raise_exception then if sqlerrm<>'La lectura final es menor que la inicial' then raise;end if;end;
 assert ma_services_v426(l,'AGUA',1,gen_random_uuid(),p_adults=>2)=10;
 begin perform ma_services_v426(l,'AGUA',1,gen_random_uuid(),p_adults=>1);raise exception 'duplicado permitido';exception when raise_exception then if sqlerrm<>'Ya existe un cobro de agua para ese mes' then raise;end if;end;
 t:=ma_save_tenant_v426(null,'DNI','12345678','Ana','','false','MOTO','a12-345');
 assert (select vehicle_plate='A12-345' from ma_tenants where id=t);
 assert not has_function_privilege('anon','public.ma_services_v426(uuid,text,integer,uuid,numeric,numeric,integer)','execute');
 perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
 begin perform ma_services_v426(l,'AGUA',2,gen_random_uuid(),p_adults=>1);raise exception 'contrato ajeno';exception when raise_exception then if sqlerrm<>'Contrato mensual no disponible' then raise;end if;end;
end $$;
rollback;
