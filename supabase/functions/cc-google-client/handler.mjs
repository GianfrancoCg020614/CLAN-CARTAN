// Public web client discovery only. No redirects, state, tokens or profile
// data are sent back to the browser. The Auth gateway validates the app key.
const sites=new Set(['https://www.clancartan.com','https://clancartan.com']);
const validClient=/^[0-9]{3,32}-[a-z0-9_-]{8,150}\.apps\.googleusercontent\.com$/i;
export async function publicClient(request,project,send=fetch){
 const origin=request.headers.get('origin');
 if(!sites.has(origin))return new Response(null,{status:403});
 const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET,OPTIONS',
  'Access-Control-Allow-Headers':'apikey,content-type','Cache-Control':'no-store','Vary':'Origin'};
 const reply=(client_id=null,status=200)=>Response.json({client_id},{status,headers});
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(request.method!=='GET')return reply(null,405);
 const apikey=request.headers.get('apikey')||'';
 if(!/^sb_publishable_[a-zA-Z0-9_-]{15,128}$/.test(apikey))return reply(null,401);
 try{
  const init={headers:{apikey},redirect:'manual',signal:AbortSignal.timeout(6500)};
  const result=await send(new URL('/auth/v1/settings',project),init);
  if(!result.ok)return reply(null,401);
  const settings=await result.json();
  if(settings.external?.google!==true||settings.external?.email!==true||settings.disable_signup!==false)return reply();
  const endpoint=new URL('/auth/v1/authorize',project);
  endpoint.search=new URLSearchParams({provider:'google',redirect_to:origin+'/'});
  const auth=await send(endpoint,init);
  if(auth.status!==302&&auth.status!==303)return reply();
  const redirect=new URL(auth.headers.get('location'));
  const id=redirect.searchParams.get('client_id');
  if(redirect.origin!=='https://accounts.google.com'||!validClient.test(id||'')||
   redirect.searchParams.get('redirect_uri')!==new URL('/auth/v1/callback',project).href)return reply();
  return reply(id);
 }catch{return reply(null,503);}
}
