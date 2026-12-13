-- LOCAL/CI ONLY: synthetic data, never execute against production.
create schema auth;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
do $$begin if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated;end if;if not exists(select 1 from pg_roles where rolname='anon') then create role anon;end if;end $$;
create table public.ma_accounts(user_id uuid primary key,active boolean);
create function public.ma_can_use() returns boolean language sql stable security invoker set search_path='' as $$select exists(select 1 from public.ma_accounts where user_id=auth.uid() and active)$$;
create table public.ma_leases(id uuid primary key,reseller_id uuid,currency text);
create table public.ma_ledger(id bigint generated always as identity,reseller_id uuid,lease_id uuid,kind text,amount_pen numeric,currency text,due_on date);
create table public.ma_guarantee_events(reseller_id uuid,lease_id uuid,action text,amount_pen numeric,currency text);
create table public.ma_expenses(reseller_id uuid,amount_pen numeric,currency text);
grant usage on schema public,auth to authenticated;
grant select on all tables in schema public to authenticated;
alter table public.ma_accounts enable row level security;
create policy own_account on public.ma_accounts for select to authenticated using(user_id=auth.uid());
do $$declare t text;begin foreach t in array array['ma_leases','ma_ledger','ma_guarantee_events','ma_expenses'] loop execute format('alter table public.%I enable row level security',t);execute format('create policy own_data on public.%I for select to authenticated using(reseller_id=auth.uid())',t);end loop;end $$;
insert into public.ma_accounts values('00000000-0000-4000-8000-000000000001',true),('00000000-0000-4000-8000-000000000002',true);
insert into public.ma_leases values('00000000-0000-4000-8000-000000000101','00000000-0000-4000-8000-000000000001','PEN'),('00000000-0000-4000-8000-000000000102','00000000-0000-4000-8000-000000000001','USD'),('00000000-0000-4000-8000-000000000103','00000000-0000-4000-8000-000000000002','EUR');
insert into public.ma_ledger(reseller_id,lease_id,kind,amount_pen,currency,due_on) select '00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000101','RENT',1,'PEN',(now() at time zone 'America/Lima')::date from generate_series(1,3501);
insert into public.ma_ledger(reseller_id,lease_id,kind,amount_pen,currency,due_on) values('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000101','PAYMENT',-1000,'PEN',null),('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000102','RENT',20,'USD',(now() at time zone 'America/Lima')::date),('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000102','PAYMENT',-5,'USD',null),('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000103','RENT',999,'EUR',current_date);
insert into public.ma_guarantee_events values('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000101','RECEIVED',100,'PEN'),('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000101','REFUNDED',20,'PEN');
insert into public.ma_expenses values('00000000-0000-4000-8000-000000000001',9,'PEN'),('00000000-0000-4000-8000-000000000001',7,'USD');

create schema cc_internal;
alter table public.ma_leases add column state text,add column start_on date,add column mode text,add column periods integer;
alter table public.ma_ledger add column request_id uuid unique,add column label text,add column service text,
 add column period_no integer,add column period_month date;
create table public.ma_meter_readings (
 id uuid default gen_random_uuid(),request_id uuid unique,reseller_id uuid,lease_id uuid,
 service text,reading numeric,previous_reading numeric,consumption numeric,price_per_unit numeric,
 charged_pen numeric,reading_on date,created_at timestamptz default now()
);
create table public.ma_tenants(id uuid default gen_random_uuid() primary key,reseller_id uuid);
create function public.ma_guard() returns uuid language sql stable as $$select auth.uid()$$;
create function public.ma_save_tenant(uuid,text,text,text,text,boolean) returns uuid language sql as $$
 insert into public.ma_tenants(reseller_id) values(public.ma_guard()) returning id
$$;

create table public.ma_properties (
 id bigint generated always as identity primary key,reseller_id uuid,name text,address text
);
create table public.ma_units (
 id bigint generated always as identity primary key,reseller_id uuid,property_id bigint,
 alias text,floor text,daily_rate numeric,monthly_rate numeric
);
create function public.ma_add_property(p_name text,p_address text) returns bigint language sql as $$
 insert into public.ma_properties(reseller_id,name,address) values(public.ma_guard(),p_name,p_address) returning id
$$;
alter table public.ma_leases add column unit_id bigint,add unique(id,reseller_id);
alter table public.ma_units add column kind text default 'HABITACION',add column serial integer default 1,
 add column state text default 'READY', add unique(id,reseller_id),add unique(reseller_id,kind,serial);
create function public.ma_add_unit(p_property bigint,p_kind text,p_alias text,p_floor text,p_daily numeric,p_monthly numeric)
returns bigint language sql as $$
 insert into public.ma_units(reseller_id,property_id,kind,alias,floor,daily_rate,monthly_rate)
 values(public.ma_guard(),p_property,p_kind,p_alias,p_floor,p_daily,p_monthly) returning id
$$;
