// Run from the project root using @electric-sql/pglite. No external connections.
import {PGlite} from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';

const db=new PGlite();
const actor=crypto.randomUUID(),account=crypto.randomUUID(),origin=crypto.randomUUID();
const query=async (sql,args=[]) => (await db.query(sql,args)).rows;
const present=async (status,legacy=false)=>{
 const fn=legacy?'cc432_external_list':'cc455_external_list';
 const result=await query("select * from public."+fn+"(0,'',$1) where id=$2",[status,account]);
 return result[0];
};
const getProfiles=async()=> (await present('all')).profiles;
const candidate=(slot,end)=>({profile_id:crypto.randomUUID(),name:'Perfil '+slot,slot,end,start:'2020-01-01',paid:false,amount_pen:12});
const add=(id,p)=>query("select public.cc441_external_profile_save($1,null,null,$2)",[id,p]);
const change=(profile,action='archive',key=crypto.randomUUID(),index=0)=>query(
 "select public.cc440_external_profile_change($1,$2,$3,$4,$5,30,10,false)",[key,account,index,profile,action]);
const create=(id,capacity,isNew=true)=>query(
 "select public.cc455_external_account_save($1,'Prueba','Netflix','2100-01-01',$2,null,'2020-01-01',$3,'',null)",[id,isNew,capacity]);
const target=()=>query('select slot from public.cc444_external_transfer_targets($1,0) where id=$2',[origin,account]);
try{
 await db.exec(`
  create role anon;create role authenticated;create schema auth;create schema cc_internal;
  create function auth.uid() returns uuid language sql stable as $$select current_setting('test.uid',true)::uuid$$;
  create schema vault;create table vault.decrypted_secrets(id uuid,decrypted_secret text);
  create table auth.users(id uuid primary key);
  create table public.cc_admins(user_id uuid);
  create function cc_internal.cc_stream_distributor_eligible(uuid) returns boolean language sql as $$select false$$;
  insert into auth.users values('${actor}');
 `);
 const dir='supabase/migrations/';
 const migrations=readdirSync(dir).filter(f=>/^2026121[568].*(external_|chatgpt_profile_connection)/.test(f)||f.endsWith('_external_reserved_slots_v479.sql')).sort();
 for(const file of migrations)await db.exec(readFileSync(dir+file,'utf8'));
 await db.exec(`insert into cc_internal.stream_external_events(user_id,actor_id,kind,active_until)
  values('${actor}','${actor}','COURTESY',now()+interval '1 month');
  set role authenticated;set test.uid='${actor}'`);
 await create(account,2);await create(origin,1);
 await add(origin,candidate(1,'2099-01-01'));
 await add(account,candidate(1,'2020-12-01'));
 assert(await present('slots-free'));
 await add(account,candidate(2,'2020-12-02'));
 const [first,second]=await getProfiles();
 assert(await present('profiles-expired'));
 assert(!await present('slots-free'));
 assert(!await present('slots-free',true));
 assert.deepEqual(await target(),[]);
 await assert.rejects(add(account,candidate(3,'2099-01-01')),/cupos/);
 await assert.rejects(add(account,candidate(3,'2021-01-01')),/cupos/);
 await assert.rejects(create(account,1,false),/cupos/);
 await assert.rejects(create(account,2,true),/Archivar/);
 assert.deepEqual(await getProfiles(),[first,second]);
 await change(first,'renew');
 assert(!await present('slots-free'));
 assert.equal((await getProfiles())[0].profile_id,first.profile_id);
 await assert.rejects(change(first),/cambió/);
 await assert.rejects(change((await getProfiles())[0]),/Solo puedes archivar/);
 const key=crypto.randomUUID();
 await change(second,'archive',key,1);
 await change(second,'archive',key,1);
 assert.equal((await getProfiles()).length,1);
 assert(await present('slots-free'));
 assert(await present('slots-free',true));
 assert(!await present('profiles-expired'));
 assert.deepEqual(await target(),[{slot:2}]);
 const [move]=await query("select profiles->0 as p from public.cc455_external_list() where id=$1",[origin]);
 await query("select public.cc444_external_transfer($1,$2,0,$3,$4)",[crypto.randomUUID(),origin,move.p,account]);
 assert.equal((await getProfiles()).length,2);
 assert(!await present('slots-free'));
 const history=await query('select action from public.cc440_external_profile_history($1,0)',[account]);
 assert.equal(history.filter(r=>r.action==='archive').length,1);
 console.log('PASS',migrations.length,'migrations, full capacity, stale edits, renewal, single archive, transfer and history');
} catch (err){ console.error(err.message,err.where,err.detail);process.exitCode=1; }
finally {await db.close();}
