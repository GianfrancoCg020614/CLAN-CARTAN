// Only the two explicit access-state transitions are accepted. No credential or role edits.
const origins = new Set(['https://www.clancartan.com', 'https://clancartan.com']);
export async function handler(request: Request) {
  const origin = request.headers.get('origin') || '';
  if (!origins.has(origin)) return new Response(null, {status:403});
  const cors = {
    'Access-Control-Allow-Origin':origin, 'Vary':'Origin',
    'Access-Control-Allow-Headers':'authorization, apikey, content-type',
    'Access-Control-Allow-Methods':'POST, OPTIONS', 'Cache-Control':'no-store'
  };
  const reply = (status: number, payload: Record<string,boolean> = {confirmed:false}) =>
    Response.json(payload, {headers:cors, status});
  if (request.method==='OPTIONS') return new Response(null,{headers:cors,status:204});
  if (request.method!=='POST') return reply(405);
  const token=request.headers.get('authorization');
  if(!token?.startsWith('Bearer '))return reply(401);
  const body=await request.json().catch(()=>null);
  const {target,action}=body||{};
  if (typeof target!=='string'||!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(target)
      || !['block','unblock'].includes(action))return reply(400);
  const root=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_ANON_KEY'),admin=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!root||!key||!admin)return reply(503);
  const headers={Authorization:token,apikey:key,'Content-Type':'application/json'};
  try{
    const me=await fetch(root+'/auth/v1/user',{headers});
    if(!me.ok)return reply(401);
    const actor=await me.json();
    if(!actor.id||actor.id===target)return reply(403);
    // Run this check with the *caller*, before using the server-only admin API.
    const authz=await fetch(root+'/rest/v1/rpc/cc479_admin_target',{
      method:'POST',headers,body:JSON.stringify({p_target:target})
    });
    if(!authz.ok||(await authz.json())!==true)return reply(403);
    const response=await fetch(root+'/auth/v1/admin/users/'+target,{
      method:'PUT',headers:{Authorization:'Bearer '+admin,apikey:admin,'Content-Type':'application/json'},
      body:JSON.stringify({ban_duration:action==='block'?'876000h':'none'})
    });
    if(!response.ok)return reply(502);
    const user=await response.json();
    const blocked=Date.parse(user.banned_until||'')>Date.now();
    if(user.id!==target||blocked!==(action==='block'))return reply(409);
    return reply(200,{confirmed:true,blocked});
  }catch{return reply(502);}
}
Deno.serve(handler);
