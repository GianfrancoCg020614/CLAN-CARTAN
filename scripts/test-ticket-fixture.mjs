// In-memory only. Exercise the repository's original refund_order SQL and ledger.
import {readFileSync} from 'node:fs';
export async function setupTickets(db){
 const lines=(name,a,b)=>readFileSync('supabase/migrations/'+name+'.sql','utf8').split('\n').slice(a-1,b).join('\n');
 const deliveries='20261104174614_v318_stream_delivery_codes',fin='20261105072557_v320_unified_finance_monthly_settlements';
 await db.exec(`
 alter table public.cc_portal_stream_orders add primary key(id), add column checkout_key uuid default gen_random_uuid(),
  add column seller_id uuid,add column price_pen numeric(14,2) default 30,add column admin_percent numeric default 10;
 insert into auth.users values ('00000000-0000-0000-0000-000000000004','seller@example.test'),
   ('00000000-0000-0000-0000-000000000005','seller2@example.test');
 create table public.cc_portal_super_resellers(user_id uuid primary key,enabled boolean);
 insert into public.cc_portal_super_resellers select id,true from auth.users where email like 'seller%';
 update public.cc_portal_stream_orders set seller_id='00000000-0000-0000-0000-000000000004';
 create table public.sb_oper_accounts(id uuid primary key,capacity integer);
 insert into public.sb_oper_accounts values('50000000-0000-0000-0000-000000000001',1);
 create table public.cc_real_service_wallets(user_id uuid,service text,balance_pen numeric(14,2),updated_at timestamptz);
 insert into public.cc_real_service_wallets values('00000000-0000-0000-0000-000000000001','STREAM_BULLS',2,now());
 create table public.cc_real_wallet_spends(id uuid primary key default gen_random_uuid(),user_id uuid,service text,amount_pen numeric(14,2),reference text);
 create table cc_internal.finance_membership_payments(id uuid);
 create table cc_internal.finance_settlements(id uuid,status text);
 create table cc_internal.finance_settlement_lines(order_id uuid,settlement_id uuid);
 create function public.cc_control_session() returns text language sql stable security definer as
  $$select case when current_setting('fixture.otp',true)='yes' then case when cc_internal.finance_admin() then 'admin'
   when exists(select from public.cc_portal_super_resellers where user_id=auth.uid() and enabled) then 'superreseller' end end$$;
 ${lines(deliveries,25,31)}
 ${lines(deliveries,49,51)}
 ${lines(fin,27,37)}
 ${lines(fin,72,75)}
 ${lines('20261019001500_v135_real_wallet_refunds',3,12)}
 ${lines(fin,249,394)}
 insert into cc_internal.sb_order_delivery(order_id,account_id,duration_days,valid_from,valid_until,lifecycle)
  select id,'50000000-0000-0000-0000-000000000001',30,now()-interval '10 days',now()+interval '20 days','ACTIVE'
  from public.cc_portal_stream_orders;
 insert into public.cc_real_wallet_spends(user_id,service,amount_pen,reference)
  select buyer_id,'STREAM_BULLS',price_pen,'PORTAL-BUY-'||checkout_key::text||'-STREAM_BULLS'
  from public.cc_portal_stream_orders;
 `);
 await db.exec(readFileSync('supabase/migrations/20261229140046_ticket_service_pause.sql','utf8'));
 await db.exec(readFileSync('supabase/migrations/20261230012049_support_seller_tickets.sql','utf8'));
}
