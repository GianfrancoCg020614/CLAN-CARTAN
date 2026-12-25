// Node 24. Exercise the Edge handler without contacting authentication or real users.
import assert from 'node:assert/strict';

const target='10000000-0000-4000-8000-000000000001';
const caller='10000000-0000-4000-8000-000000000002';
const root='https://service.example.test', origin='https://www.clancartan.com';
const vars={SUPABASE_URL:root,SUPABASE_ANON_KEY:'client',SUPABASE_SERVICE_ROLE_KEY:'server'};
globalThis.Deno={env:{get:key=>vars[key]},serve(){}};
const {handler}=await import('../supabase/functions/cc-admin-user-access/index.ts');
let allowed=false, actor=caller, bans=[], loggedIn=true, valid=true;
globalThis.fetch=async (url,{headers,method,body})=>{
  if(url===root+'/auth/v1/admin/users/'+target){
    assert.equal(method,'PUT');
    assert.equal(headers.Authorization,'Bearer server');
    assert(allowed && loggedIn && actor!==target);
    const change=JSON.parse(body);
    bans.push(change);
    return Response.json({id:valid?target:actor,banned_until:change.ban_duration==='none'?null:'2099-01-01'});
  }
  assert.equal(headers.Authorization,'Bearer user');
  assert.equal(headers.apikey,'client');
  if(url===root+'/auth/v1/user')return Response.json({id:actor},{status:loggedIn?200:401});
  assert.equal(url,root+'/rest/v1/rpc/cc479_admin_target');
  assert.deepEqual(JSON.parse(body),{p_target:target});
  return Response.json(allowed);
};
const send=(action='block',headers={origin,Authorization:'Bearer user'})=>
  handler(new Request(root,{method:'POST',headers,body:JSON.stringify({target,action})}));
assert.equal((await send('block',{origin})).status,401);
assert.equal((await send('block',{origin:root})).status,403);
assert.equal((await send('delete')).status,400);
assert.equal((await send()).status,403);
allowed=true; actor=target;
assert.equal((await send()).status,403);
actor=caller; loggedIn=false;
assert.equal((await send()).status,401);
assert.deepEqual(bans,[]);
loggedIn=true;
assert.deepEqual(await (await send()).json(),{confirmed:true,blocked:true});
assert.deepEqual(await (await send('unblock')).json(),{confirmed:true,blocked:false});
assert.deepEqual(bans,[{ban_duration:'876000h'},{ban_duration:'none'}]);
valid=false;
assert.equal((await send()).status,409);
console.log('PASS access authorization, identity and allowed state changes');
