// Isolated PostgreSQL. No real customers, API keys or calls to a live project.
import { PGlite } from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const db=new PGlite();
const patch=readFileSync('supabase/patches/control-rows.sql','utf8');
const me='00000000-0000-0000-0000-000000000001';
const a='00000000-0000-0000-0000-000000000002';
const b='00000000-0000-0000-0000-000000000003';
const scoped=Array.from(patch.matchAll(/\('(\w+)',array\[([^\]]+)\]/g)).flatMap(([,key,list])=>
  [...list.matchAll(/'(\w+)'/g)].map(([,table])=>'create table public.'+table+'(id uuid,'+key+' uuid);'));
assert(scoped.length>=30);
await db.exec(`
create role authenticated;
create schema cc_internal;
create schema auth;
create schema storage;
grant usage on schema cc_internal,auth,storage to authenticated;
create function auth.uid() returns uuid language sql stable as $$select '${me}'::uuid$$;
create function public.cc_control_session() returns text language sql stable as $$select nullif(current_setting('test.role',true),'none')$$;
create function cc_internal.finance_admin() returns boolean language sql stable as $$select true$$;
create table public.cc_admins(user_id uuid);
insert into public.cc_admins values('${me}');
create table public.cc_portal_stream_orders(id uuid default gen_random_uuid(),checkout_key uuid,buyer_id uuid,seller_id uuid,
 title text,price_pen numeric,admin_fee_pen numeric default 2,seller_payable_pen numeric default 9,seller_whatsapp text,status text,
 created_at timestamptz,order_code text);
insert into public.cc_portal_stream_orders(buyer_id,seller_id,title) values
 ('${me}','${a}','bought'),('${a}','${me}','sold'),('${a}','${b}','other');
create table public.cc_portal_stream_products(status text,seller_id uuid);
create table public.cc_portal_super_liquidations_v194(id uuid);
create table public.cc_subscriptions(membership_id uuid);
create table public.cc_binance_personal_policy(id uuid);
create table public.mc_invitation_attributions(registered_user_id uuid,inviter_user_id uuid);
create table storage.objects(bucket_id text);
${scoped.join('\n')}
insert into public.cc_memberships values ('${a}','${me}'),('${b}','${b}');
insert into public.cc_subscriptions values ('${a}'),('${b}');
grant select on all tables in schema public to authenticated;
${['cc_subscriptions','cc_memberships','cc_portal_stream_orders'].map(table=>
 `alter table ${table} enable row level security;create policy base on ${table} for select using(true);`).join('\n')}
${['public.cc393_quote_details(text)','public.cc_recharge_identity_map()','cc_internal.support398(text,jsonb)','cc_internal.support398_file_access(text)'].map(fn=>
 'create function '+fn+' returns boolean language sql as $$ select cc_internal.finance_admin() $$;').join('\n')}
${['public.cc430_external_status(uuid)','public.cc_bonus_activate_membership(text,uuid,numeric,uuid)'].map(fn=>
 'create function '+fn+' returns boolean language plpgsql as $$ declare actor uuid:=auth.uid(); begin return exists(select 1 from public.cc_admins where user_id=actor); end $$;').join('\n')}`);
await db.exec(patch);
await db.exec('set role authenticated');
const count=async from=>(await db.query('select count(*)::int n from '+from)).rows[0].n;
for (const [role,orders,admin] of [['none',1,false],['admin',3,true],['superreseller',2,false],['none',1,false]]){
 await db.exec("set test.role='"+role+"'");
 assert.equal(await count('cc_subscriptions'),admin?2:1);
 assert.equal(await count('cc_stream_my_order_codes()'),orders);
 assert.equal(await count('cc_portal_my_stream_orders()'),orders);
 assert.equal(await count('cc_portal_my_stream_orders() where admin_fee_pen is not null'),admin?3:orders-1);
 assert.equal(await count('cc_portal_stream_orders'),orders);
 assert.equal(await count('cc430_external_status(null) z where z'),admin?1:0);
 assert.equal(await count('cc_recharge_identity_map() z where z'),admin?1:0);
}
console.log('PASS: scoped purchases, order codes, fees, personal access, privileges and removal.');
await db.close();
