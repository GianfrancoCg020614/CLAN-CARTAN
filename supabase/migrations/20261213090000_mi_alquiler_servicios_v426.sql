alter table public.ma_tenants add column vehicle_type text, add column vehicle_plate text,
 add constraint ma_vehicle_v426 check (
  (vehicle_type is null and vehicle_plate is null) or
  (vehicle_type is not null and vehicle_plate is not null and
   vehicle_type in ('MOTO','MOTOCAR','AUTO','CAMIONETA','OTRO') and vehicle_plate ~ '^[A-Z0-9-]{3,12}$')
 );
alter table public.ma_meter_readings add column billing_cycle integer check (billing_cycle between 0 and 120);
create unique index ma_luz_cycle_v426 on public.ma_meter_readings(lease_id,billing_cycle)
 where service='LUZ' and billing_cycle is not null;

create function public.ma_save_tenant_v426(p_id uuid,p_kind text,p_number text,p_name text,p_whatsapp text,
 p_consent boolean,p_vehicle_type text,p_vehicle_plate text)
returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=public.ma_guard(); saved uuid;
begin
 saved:=public.ma_save_tenant(p_id,p_kind,p_number,p_name,p_whatsapp,p_consent);
 update public.ma_tenants set vehicle_type=nullif(p_vehicle_type,''),
  vehicle_plate=nullif(upper(regexp_replace(btrim(p_vehicle_plate),' +','','g')),'')
 where id=saved and reseller_id=u;
 return saved;
end
$$;

-- Ambas entradas usan el bloqueo del contrato. Una lectura sin ciclo de una
-- pestaña antigua no puede mezclarse con la secuencia mensual iniciada.
create function cc_internal.ma_guard_meter_cycle_v426() returns trigger
language plpgsql set search_path='' as $$
begin
 if new.service='LUZ' and new.billing_cycle is null and exists(
  select 1 from public.ma_meter_readings where lease_id=new.lease_id
   and service='LUZ' and billing_cycle is not null) then
  raise exception 'Ya existe un ciclo mensual de luz. Actualiza el panel';
 end if;
 return new;
end
$$;
revoke all on function cc_internal.ma_guard_meter_cycle_v426() from public,anon,authenticated;
create trigger ma_guard_meter_cycle_v426 before insert on public.ma_meter_readings
 for each row execute function cc_internal.ma_guard_meter_cycle_v426();

create function public.ma_services_v426(p_lease uuid,p_service text,p_cycle integer,p_request uuid,
 p_reading numeric default null,p_price numeric default null,p_adults integer default null)
returns numeric language plpgsql security definer set search_path='' as $$
declare u uuid:=public.ma_guard(); l public.ma_leases%rowtype; prior public.ma_meter_readings%rowtype;
 last_read public.ma_meter_readings%rowtype; old_bill public.ma_ledger%rowtype;
 charge numeric; used numeric; due_date date; month_tag date;
begin
 if p_request is null or p_cycle is null or p_cycle not between 0 and 120
  or p_service is null or p_service not in ('LUZ','AGUA') then raise exception 'Servicio o período inválido';end if;
 select * into l from public.ma_leases where id=p_lease and reseller_id=u for update;
 if not found or l.mode<>'MONTH' then raise exception 'Contrato mensual no disponible';end if;
 due_date:=(l.start_on+make_interval(months=>p_cycle))::date;
 month_tag:=date_trunc('month',due_date::timestamp)::date;
 if p_service='AGUA' then
  if l.currency<>'PEN' then raise exception 'El agua por adulto está configurada en soles';end if;
  if p_cycle=0 or p_adults is null or p_adults not between 1 and 100 then
   raise exception 'Indica de 1 a 100 adultos para un período mensual';end if;
  charge:=p_adults*5;
  select * into old_bill from public.ma_ledger where request_id=p_request;
  if found then
   if old_bill.reseller_id=u and old_bill.lease_id=p_lease and old_bill.kind='FIXED'
    and old_bill.service='AGUA' and old_bill.period_no=p_cycle and old_bill.amount_pen=charge then return charge;end if;
   raise exception 'Referencia reutilizada';
  end if;
 else
  if p_reading is null or p_reading<0 or p_reading>999999999 or p_reading<>round(p_reading,3)
   or p_price is null or p_price<0 or p_price>10000 or p_price<>round(p_price,4) then raise exception 'Lectura o tarifa inválida';end if;
  select * into prior from public.ma_meter_readings where request_id=p_request;
  if found then
   if prior.reseller_id=u and prior.lease_id=p_lease and prior.service='LUZ'
    and prior.billing_cycle=p_cycle and prior.reading=p_reading and prior.price_per_unit=p_price then return prior.charged_pen;end if;
   raise exception 'Referencia reutilizada';
  end if;
 end if;
 if l.state<>'ACTIVE' or p_cycle>l.periods or due_date>timezone('America/Lima',now())::date then
  raise exception 'El período debe corresponder a una fecha registrada de un contrato activo';end if;
 if p_service='AGUA' then
  if exists(select 1 from public.ma_ledger where lease_id=p_lease and kind='FIXED'
   and (service='AGUA' or service='AGUA POR ADULTO') and period_month=month_tag) then raise exception 'Ya existe un cobro de agua para ese mes';end if;
  insert into public.ma_ledger(request_id,reseller_id,lease_id,kind,label,service,period_no,period_month,amount_pen,due_on)
  values(p_request,u,p_lease,'FIXED','Agua: '||p_adults||' adulto(s) × S/ 5.00','AGUA',p_cycle,month_tag,charge,due_date);
 else
  select * into last_read from public.ma_meter_readings where lease_id=p_lease and service='LUZ'
   order by billing_cycle desc nulls last,reading_on desc,created_at desc,id desc limit 1;
  if last_read.billing_cycle is not null then
   if p_cycle<>last_read.billing_cycle+1 then raise exception 'Registra el siguiente cierre del medidor';end if;
   if p_reading<last_read.reading then raise exception 'La lectura final es menor que la inicial';end if;
   used:=p_reading-last_read.reading;
  elsif last_read.id is null then
   if p_cycle<>0 then raise exception 'Registra primero la lectura de ingreso';end if;
  elsif due_date<last_read.reading_on or p_reading<last_read.reading then
   raise exception 'Usa una fecha y lectura desde el último registro de luz existente';
  end if;
  charge:=coalesce(round(used*p_price,2),0);
  insert into public.ma_meter_readings(request_id,reseller_id,lease_id,service,reading,previous_reading,
   consumption,price_per_unit,charged_pen,reading_on,billing_cycle)
  values(p_request,u,p_lease,'LUZ',p_reading,case when used is not null then last_read.reading end,used,p_price,charge,due_date,p_cycle);
  if charge>0 then
   insert into public.ma_ledger(request_id,reseller_id,lease_id,kind,label,service,period_no,period_month,amount_pen,due_on)
   values(p_request,u,p_lease,'METER','Luz: '||used||' kWh × '||p_price||' '||l.currency,'LUZ',p_cycle,month_tag,charge,due_date);
  end if;
 end if;
 return charge;
end
$$;
revoke all on function public.ma_save_tenant_v426(uuid,text,text,text,text,boolean,text,text),
 public.ma_services_v426(uuid,text,integer,uuid,numeric,numeric,integer) from public,anon,authenticated;
grant execute on function public.ma_save_tenant_v426(uuid,text,text,text,text,boolean,text,text),
 public.ma_services_v426(uuid,text,integer,uuid,numeric,numeric,integer) to authenticated;
