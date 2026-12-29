// In-memory database driven by the browser test. No Supabase connection.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
const {PGlite}=createRequire(import.meta.url)('@electric-sql/pglite');
const db=new PGlite();
await db.exec(`
create role anon;
create role authenticated;
create schema auth;
create schema cc_internal;
create schema storage;
create table auth.users(id uuid primary key,email text);
create function auth.uid() returns uuid language sql stable as $$select current_setting('request.jwt.claim.sub')::uuid$$;
create function cc_internal.finance_admin() returns boolean language sql stable as $$select auth.uid()='00000000-0000-0000-0000-000000000002'$$;
create table public.cc_user_details(user_id uuid,full_name text);
create table public.cc_profiles(user_id uuid,display_name text);
create table public.cc_portal_stream_orders(id uuid,buyer_id uuid,order_code text,title text,service text,created_at timestamptz,status text);
create table storage.objects(bucket_id text,name text,owner_id text);
create table storage.buckets(id text,name text, public boolean,file_size_limit int,allowed_mime_types text[]);
insert into auth.users values
('00000000-0000-0000-0000-000000000001','prueba@example.test'),
('00000000-0000-0000-0000-000000000002','admin@example.test'),
('00000000-0000-0000-0000-000000000003','otro@example.test');
insert into public.cc_user_details values ('00000000-0000-0000-0000-000000000001','María Flores');
insert into public.cc_portal_stream_orders values('40000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','ORD-TEST','Plan mensual','Stream',now(),'FULFILLED');`);
for(const name of ['20261120062023_human_support_v398','20261120065224_support_purchase_selection_v399']){
 await db.exec(readFileSync('supabase/migrations/'+name+'.sql','utf8'));
}
const {setupTickets}=await import('./test-ticket-fixture.mjs');
await setupTickets(db);
if(process.argv.includes('--check')){
 const {check}=await import('./test-ticket-service.mjs');
 await check(db);await db.close();process.exit(0);
}
console.log('ready');
for await(const line of createInterface({input:process.stdin})){
 const [who,action,data,service]=JSON.parse(line);
 try{
  const result=await db.transaction(async tx=>{
   await tx.exec('set local role authenticated');
   await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[who]);
   await tx.exec("set local fixture.otp='yes'");
   const {rows}=await tx.query(service?'select public.cc_support_service($1,$2) result':'select public.cc_support398($1,$2) result',[action,JSON.stringify(data)]);
   return rows[0].result;
  });
  console.log(JSON.stringify({result}));
 }catch(err){console.log(JSON.stringify({error:err.message}));}
}
await db.close();
