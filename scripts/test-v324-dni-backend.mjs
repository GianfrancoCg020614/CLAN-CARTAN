import { hasRequiredPrivilegedVerification } from '../supabase/functions/_shared/privileged-request.mjs';
import fs from 'node:fs';import vm from 'node:vm';import test from 'node:test';import assert from 'node:assert/strict';import {stripTypeScriptTypes} from 'node:module';
function fixture(name,options={}){let handler;const calls=[],logs=[],env={SUPABASE_URL:'https://db.fixture.invalid',SUPABASE_ANON_KEY:'FAKE-PUBLIC',SUPABASE_SERVICE_ROLE_KEY:'FAKE-SERVER',APIPERU_TOKEN:options.noToken?'':'FAKE-PROVIDER-TOKEN'};const fetcher=async(url,init={})=>{calls.push({url,init});const u=new URL(url);if(u.pathname==='/auth/v1/user')return Response.json({id:'fixture-user'});if(u.pathname==='/rest/v1/rpc/cc_privileged_request_allowed')return Response.json(!options.unverified);if(u.pathname==='/rest/v1/rpc/cc_dni_auto_permission')return Response.json(options.denied?false:true);if(u.pathname==='/rest/v1/rpc/cc_claim_dni_quota')return Response.json([{allowed:!options.exhausted,remaining:options.exhausted?0:99,reason:options.exhausted?'monthly_limit':'ok'}]);if(u.pathname==='/rest/v1/rpc/cc_mark_dni_provider_exhausted')return Response.json(null);if(u.hostname==='api.apiperu.dev'&&options.providerExhausted)return Response.json({message:'quota_exhausted'},{status:429});if(u.hostname==='api.apiperu.dev')return Response.json({success:true,data:{numero:'00000000',nombre_completo:'PERSONA FICTICIA'}},{status:200});if(u.pathname.includes('cc_dni_verified_identity_cache'))return Response.json(options.cached?[{full_name:'IDENTIDAD FICTICIA GUARDADA'}]:[]);if(u.pathname.includes('cc_admins'))return Response.json([{user_id:'fixture-user'}]);if(/mc_accounts|ma_accounts/.test(u.pathname))return Response.json([{subscription_until:'2099-12-31',suspended:false}]);if(u.pathname.includes('mc_people'))return Response.json(init.method==='POST'?{}:[]);if(u.pathname.includes('ma_tenants'))return Response.json([]);throw Error('Unexpected '+u.pathname);};
 const source=fs.readFileSync('supabase/functions/'+name+'/index.ts','utf8')
  .replace(/^import .*jsr:.*;\s*$/m,'')
  .replace(/^import \{ hasRequiredPrivilegedVerification \} from "\.\.\/_shared\/privileged-request\.mjs";\s*$/m,'');
 const code=stripTypeScriptTypes(source,{mode:'strip'});
 // Run the shared permission check with the same isolated transport as the handler.
 vm.runInNewContext(code,{
  hasRequiredPrivilegedVerification:(root,key,bearer)=>hasRequiredPrivilegedVerification(root,key,bearer,fetcher),
  Deno:{env:{get:n=>env[n]},serve:f=>{handler=f;}},console:{info:s=>logs.push(JSON.parse(s))},fetch:fetcher,Response,Request,URL,Set,AbortController,setTimeout,clearTimeout});return{handler,calls,logs};}
const request=()=>new Request('https://db.fixture.invalid/functions/v1/dni',{method:'POST',headers:{Origin:'https://www.clancartan.com',Authorization:'Bearer FAKE-JWT','Content-Type':'application/json'},body:JSON.stringify({dni:'00000000'})});
for(const name of ['cc-consulta-dni','mc-verify-dni','ma-verify-dni']){
 test(name+': una sesión sin verificar no consulta identidades ni consume cupo',async()=>{
  const f=fixture(name,{unverified:true}),r=await f.handler(request());
  assert.equal(r.status,403);
  assert.equal((await r.json()).status,'verification_required');
  assert.ok(f.calls.some(c=>c.url.endsWith('/cc_privileged_request_allowed')));
  assert.ok(!f.calls.some(c=>/cc_claim_dni_quota|api\.apiperu\.dev|cc_dni_verified_identity_cache/.test(c.url)));
 });
 test(name+': consulta y cupo simulados, sin red real',async()=>{const f=fixture(name),r=await f.handler(request()),d=await r.json();assert.equal(d.status,'found');assert.equal(d.full_name,'PERSONA FICTICIA');assert.equal(f.calls.filter(c=>c.url.startsWith('https://api.apiperu.dev/')).length,1);assert.equal(f.logs[0].provider_configured,true);assert.ok(!JSON.stringify(f.logs).includes('FAKE-PROVIDER-TOKEN'));});
 test(name+': token ausente informa configuración, no consume cupo',async()=>{const f=fixture(name,{noToken:true}),d=await(await f.handler(request())).json();assert.equal(d.reason,'provider_not_configured');assert.equal(f.logs[0].provider_configured,false);assert.ok(!f.calls.some(c=>/cc_claim_dni_quota|api.apiperu.dev/.test(c.url)));});
 test(name+': identidad guardada evita consulta externa',async()=>{const f=fixture(name,{cached:true}),d=await(await f.handler(request())).json();assert.equal(d.status,'saved');assert.ok(!f.calls.some(c=>/cc_claim_dni_quota|api.apiperu.dev/.test(c.url)));});
 test(name+': agotamiento del proveedor informa el bloqueo global',async()=>{const f=fixture(name,{providerExhausted:true}),d=await(await f.handler(request())).json();assert.equal(d.reason,'quota_exhausted');assert.equal(f.calls.filter(c=>c.url.endsWith('/cc_mark_dni_provider_exhausted')).length,1);});
 test(name+': falta de permiso y agotamiento no llaman proveedor',async()=>{for(const options of [{denied:true},{exhausted:true}]){const f=fixture(name,options),d=await(await f.handler(request())).json();assert.equal(d.status,'manual');assert.ok(!f.calls.some(c=>c.url.startsWith('https://api.apiperu.dev')));}});
}
