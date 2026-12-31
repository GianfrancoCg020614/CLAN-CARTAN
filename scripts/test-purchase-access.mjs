// PGlite integration fixture. No external requests or live credentials.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const {PGlite}=createRequire(import.meta.url)('@electric-sql/pglite');
const db=new PGlite();
const read=p=>readFileSync(p,'utf8');
const buyer=randomUUID(),seller=randomUUID(),other=randomUUID(),prod=randomUUID(),otherProd=randomUUID(),key=randomUUID();
async function test(){
await db.exec(`
 create role authenticated;create role anon;create schema auth;create schema cc_internal;create schema vault;
 grant usage on schema cc_internal to authenticated;
 create function auth.uid() returns uuid language sql stable as $$select current_setting('test.uid',true)::uuid$$;
 create function public.cc_control_session() returns text language sql stable as $$select current_setting('test.panel',true)$$;
 create function cc_internal.sb_delivery_is_seller(uuid) returns boolean language sql as $$select $1='${seller}'$$;
 create table vault.secrets(id uuid primary key default gen_random_uuid(),decrypted_secret text);
 create view vault.decrypted_secrets as select * from vault.secrets;
 create function vault.create_secret(text) returns uuid language sql as $$insert into vault.secrets(decrypted_secret) values ($1) returning id$$;
 create table cc_admins(user_id uuid);create table cc_user_details(user_id uuid,phone_e164 text,updated_at timestamptz);
 create table cc_portal_user_registry(user_id uuid,registry_no bigint,display_alias text);
 create table cc_portal_super_resellers(user_id uuid,admin_percent numeric,enabled boolean);
 create table cc_memberships(user_id uuid,business_id int,id int,role text,status text);
 create table cc_businesses(id int,code text);
 create table cc_subscriptions(membership_id int,plan_id int,status text,start_at timestamptz,end_at timestamptz);
 create table cc_plans(id int,code text,price_pen numeric);
 create table cc_portal_stream_products(id uuid primary key,seller_id uuid,price_pen numeric,distributor_price_pen numeric,cost_pen numeric,
  service text,title text,status text,whatsapp text,stock int);
 create table cc_portal_stream_orders(id uuid primary key default gen_random_uuid(),checkout_key uuid unique,buyer_id uuid,seller_id uuid,
  product_id uuid,service text,title text,price_pen numeric,cost_pen numeric,admin_percent numeric,admin_fee_pen numeric,
  seller_payable_pen numeric,seller_whatsapp text,wallet_parts jsonb,order_code text default 'ORD-'||floor(random()*100000000)::text,
  status text default 'PAID_AWAITING_DELIVERY',created_at timestamptz default now(),fulfilled_at timestamptz);
 create table cc_internal.catalog_metadata(product_id uuid,catalog_service text,access_type text);
 create table cc_internal.cc_stream_supplier_profiles(seller_id uuid,public_id text);
 create table cc_internal.sb_order_delivery(order_id uuid primary key,account_id uuid,valid_from timestamptz,valid_until timestamptz,
  lifecycle text default 'PENDING',duration_days int default 30,updated_at timestamptz);
 create table cc_internal.ticket_service_holds(root_id uuid,outcome text);
 create table cc_internal.sb_delivery_audit(actor_id uuid,order_id uuid,event text,status text);
 create table cc_internal.sb_delivery_renewals(paid_order_id uuid,root_order_id uuid);
 create function cc_internal.sb_delivery_resolve_order(text,uuid) returns uuid language sql as $$select coalesce(r.root_order_id,o.id)
  from public.cc_portal_stream_orders o left join cc_internal.sb_delivery_renewals r on r.paid_order_id=o.id where o.order_code=$1 and buyer_id=$2$$;
 create function cc_internal.sb_delivery_state(uuid,uuid) returns text language sql as $$select 'ACTIVE'$$;
 create function cc_internal.new_delivery() returns trigger language plpgsql as $$begin
  insert into cc_internal.sb_order_delivery(order_id) values(new.id);return new;end$$;
 create trigger new_delivery after insert on cc_portal_stream_orders for each row execute function cc_internal.new_delivery();
 create function cc_internal.cc_stream_distributor_eligible(uuid) returns boolean language sql as $$select false$$;
 create table public.paid(payer uuid,amt numeric);
 create function cc_internal.cc_portal_charge_unified(uuid,numeric,text,text,text) returns jsonb language plpgsql as $$begin
  insert into public.paid values ($1,$2);return '{}'::jsonb;end$$;
 insert into cc_user_details values('${seller}','+51900000001',now());
 insert into cc_portal_super_resellers values('${seller}',20,true);
 insert into cc_memberships values('${seller}',1,1,'SUPER_RESELLER','ACTIVE');
 insert into cc_businesses values(1,'STREAM_BULLS');
 insert into cc_plans values(1,'STREAM_365',10);
 insert into cc_subscriptions values(1,1,'ACTIVE',now()-interval '1 day',now()+interval '30 days');
 insert into cc_internal.cc_stream_supplier_profiles values('${seller}','Tienda Norte');
 insert into cc_portal_stream_products values('${prod}','${seller}',15,12,8,'Demo','Curso','ACTIVE','51900000009',3),
 ('${otherProd}','${other}',15,12,8,'Demo','Otra','ACTIVE','51900000002',1);
`);
const migration=read('supabase/migrations/20261025_cc_stream_public_distributor_v172.sql');
const start=migration.indexOf('create or replace function public.cc_portal_purchase_stream_product(');
await db.exec(process.env.TEST_CHECKOUT_SQL?read(process.env.TEST_CHECKOUT_SQL):migration.slice(start,migration.indexOf('end $$;',start)+7));
await db.exec(read('supabase/patches/reseller-order-cards.sql'));
await db.exec(read('supabase/patches/purchase-access.sql'));
const one=async(q,p=[])=>Object.values((await db.query(q,p)).rows[0])[0];
const auth=async(id,panel='none')=>db.exec(`reset role;set role authenticated;set test.uid='${id}';set test.panel='${panel}'`);
const rpc=(a,d={})=>one('select public.cc_order_access($1,$2::jsonb)',[a,JSON.stringify(d)]);
const stock={product_id:prod},item={...stock,authorized:true,request_id:randomUUID(),login:'sample@example.test',password:'Sample-Test-7',profile:'Perfil 2',pin:'1302'};
await db.exec('set role anon');
await assert.rejects(rpc('cards'),/permission denied/);
await auth(seller);
await assert.rejects(rpc('queue',item),/Control/);
await auth(seller,'superreseller');
await assert.rejects(db.query('select * from cc_internal.purchase_access'),/permission denied/);
await assert.rejects(rpc('queue',{...item,product_id:otherProd}),/disponible/);
await assert.rejects(rpc('queue',{...item,authorized:false}),/autorización/);
await assert.rejects(rpc('phone',{phone:'234'}),/país/);
await rpc('queue',item);await rpc('queue',item);
assert.equal((await rpc('stock',stock)).items.length,1);
const extra={...item,request_id:randomUUID(),login:'other@example.test'};
await rpc('queue',extra);
for(const action of ['pause','resume','pause']){
 const {items}=await rpc(action,{...stock,item_id:extra.request_id});
 assert.equal(items.find(x=>x.id===extra.request_id).paused,action==='pause');
}
const purchase=(id,price=15)=>one('select public.cc_portal_purchase_stream_product($1,$2,$3)',[prod,id,price]);
await auth(buyer);
await assert.rejects(purchase(key,1),/precio/);
const paid=await purchase(key);
const first={...paid,...(await rpc('cards')).find(o=>o.id===paid.order_id)};
assert.equal(first.status,'FULFILLED');assert.equal(first.supplier,'Tienda Norte');
assert.equal(first.seller_whatsapp,'51900000001');assert.equal(first.has_access,true);
assert.equal(JSON.stringify(first).includes('Sample-Test'),false);
assert.equal((await purchase(key)).order_id,first.order_id);
const firstRef={order_id:first.order_id};
const view=()=>rpc('view',firstRef);
assert.equal((await view()).fields.pin,'1302');
assert.equal((await view()).fields.password,item.password);
assert.ok(!JSON.stringify(await rpc('cards')).includes(item.login));
await auth(other,'superreseller');
assert.equal(await view(),null);
assert.deepEqual(await rpc('cards'),[]);
await assert.rejects(rpc('phone',{phone:'+51900000022'}),/Control/);
await auth(seller,'superreseller');
assert.equal(await view(),null);
await rpc('phone',{phone:'+51 900 000 002'});
assert.equal((await rpc('stock',stock)).items.filter(x=>!x.paused).length,0);
await assert.rejects(rpc('pause',{...stock,item_id:item.request_id}),/espera/);
await auth(buyer);
assert.equal((await rpc('cards'))[0].seller_whatsapp,'51900000002');
const second=await purchase(randomUUID());
assert.equal(second.status,'PAID_AWAITING_DELIVERY');
const secondRef={order_id:second.order_id};
assert.equal(await rpc('view',secondRef),null);
const direct={...secondRef,authorized:true,request_id:randomUUID(),license:'LICENSE-EXAMPLE'};
await assert.rejects(rpc('deliver',direct),/Control/);
await auth(seller,'superreseller');
await rpc('deliver',direct);await rpc('deliver',direct);
await auth(buyer);
assert.deepEqual((await rpc('view',secondRef)).fields,{license:direct.license});
for(const state of ['SUSPENDED','CANCELLED','CONSUMED']){
 await db.exec(`reset role;update cc_internal.sb_order_delivery set lifecycle='${state}' where order_id='${first.order_id}'`);
 await auth(buyer);assert.equal(await view(),null);
}
await db.exec(`reset role;update cc_internal.sb_order_delivery set lifecycle='ACTIVE',valid_until=now()-interval '1 hour';`);
await auth(buyer);assert.equal(await view(),null);
await db.exec(`reset role;update cc_internal.sb_order_delivery set valid_until=now()+interval '1 day';update cc_portal_stream_orders set status='REFUNDED'`);
await auth(buyer);assert.equal(await view(),null);
await db.exec('reset role');
assert.equal(Number(await one('select sum(amt) from paid')),30);
assert.equal(await one('select stock from cc_portal_stream_products where id=$1',[prod]),1);
console.log('PASS buyer isolation, seller OTP gate, editable contact, stock, auto / manual access, replay, suspension, expiry, refund and charge totals.');
}
try{await test()}catch(e){console.error(e.message,e.where||'',e.stack?.split('\n').slice(-3).join(' '));process.exitCode=1}finally{await db.close()}
