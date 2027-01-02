// Public intake only. No session, no account lookup, no access to admin operations.
const origins=new Set(['https://clancartan.com','https://www.clancartan.com']);
const encode=s=>new TextEncoder().encode(s);
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encode(s))),n=>n.toString(16).padStart(2,'0')).join('');
function sheet(data){
 const form={};
 for(const [field,max] of Object.entries({tipo:10,nombre:180,identificacion:24,documento:32,domicilio:350,telefono:32,correo:254,
  menor:3,representante:180,negocio:40,bien:12,monto:30,descripcion:600,detalle:3500,pedido:2200})){
  const value=data?.[field];
  if(typeof value!=='string'||value.length>max||(!value.trim()&&!['monto','representante'].includes(field))||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value))return;
  form[field]=value.trim();
 }
 form.correo=form.correo.toLowerCase();
 if(!['Reclamo','Queja'].includes(form.tipo)||!['Producto','Servicio'].includes(form.bien)||
    !['DNI','CE','Pasaporte','Otro'].includes(form.identificacion)||
    !['CLAN CARTAN','COBRA YA','MI COCHERA','MI ALQUILER','STREAM BULL’S'].includes(form.negocio)||
    !['Sí','No'].includes(form.menor)||form.menor==='Sí'&&!form.representante||
    !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]{2,}$/.test(form.correo)||
    !/^[\p{L}\d .-]{3,32}$/u.test(form.documento)||!/^[+\d .()-]{5,32}$/.test(form.telefono)||
    form.monto&&!/^\d{1,12}([.,]\d{1,2})?$/.test(form.monto))return;
 if(form.menor==='No')form.representante='';
 return form;
}
export function makeHandler(env,fetcher=fetch){
 const root=env('SUPABASE_URL'),service=env('SUPABASE_SERVICE_ROLE_KEY');
 const mail=env('BREVO_API_KEY_RECLAMOS')||env('BREVO_API_KEY');
 async function rpc(action,data){
  const r=await fetcher(root+'/rest/v1/rpc/cc487_book_service',{method:'POST',headers:{'Content-Type':'application/json',
   apikey:service,Authorization:'Bearer '+service},body:JSON.stringify({p_action:action,p_data:data}),
   redirect:'error',signal:AbortSignal.timeout(9000)});
  if(!r.ok)throw Error('rpc');
  return r.json();
 }
 return async req=>{
  const origin=req.headers.get('origin');
  if(!origins.has(origin))return new Response(null,{status:403});
  const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS',
   'Access-Control-Allow-Headers':'apikey,content-type','Vary':'Origin','Cache-Control':'no-store','Content-Type':'application/json'};
  const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return reply({},405);
  if(Number(req.headers.get('content-length'))>40000)return reply({},413);
  // Public site key identifies this public form. Only 'copy' has read access
  // and requires a separate high-entropy credential and matching document.
  if(req.headers.get('apikey')!=='sb_publishable_nsp19gAqsdRak3JqWpusUg_Qd6mQr0n')return reply({},401);
  if(!root||!service)return reply({error:'offline'},503);
  const body=await req.json().catch(()=>null);
  try{
   if(body?.action==='status')return reply({email:!!mail});
   if(body?.action==='copy'&&typeof body.token==='string'&&/^[\da-f-]{72}$/.test(body.token)&&typeof body.documento==='string'&&body.documento.length<=32){
    const data=await rpc('copy',{digest:await hash(body.token),documento:body.documento});
    return reply(data,data.error?404:200);
   }
   const form=sheet(body?.form);
   if(body?.action!=='submit'||!form||typeof body.request!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(body.request))return reply({error:'invalid'},400);
   const ip=req.headers.get('cf-connecting-ip')||req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')?.split(',').at(-1).trim()||'unknown';
   const token=crypto.randomUUID()+crypto.randomUUID();
   const data=await rpc('submit',{request:body.request,form,digest:await hash(token),tag:await hash(service+'|'+ip+'|'+new Date().toISOString().slice(0,10))});
   if(data.error)return reply(data,data.error==='busy'?429:409);
   if(data.nuevo){
    // No free-form text or document numbers in emails, links expire after seven days.
    let accepted=false;
    if(mail)try{
     const receipt=await fetcher('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':mail,'Content-Type':'application/json'},
      body:JSON.stringify({sender:{name:'CLAN CARTAN',email:'no-reply@clancartan.com'},to:[{email:form.correo}],
       subject:'CLAN CARTAN · Hoja de reclamación N.º CC-'+String(data.folio).padStart(6,'0'),
       textContent:'Registramos tu hoja de reclamación. Accede a tu copia con el número de documento consignado durante los próximos 7 días.\n\nhttps://www.clancartan.com/reclamaciones/#'+token+
        '\n\nResponderemos por escrito en un máximo de 15 días hábiles. Si no presentaste esta hoja, ignora el mensaje y contacta a clancartan@gmail.com.'}),
      signal:AbortSignal.timeout(6500),redirect:'error'});
     accepted=receipt.ok;
    }catch{/* The registration stands even when delivery is unavailable. */}
    data.envio=accepted?'accepted':'failed';
    await rpc('sent',{request:body.request,state:data.envio}).catch(()=>{});
   }
   return reply({folio:data.folio,fecha:data.fecha,envio:data.envio});
  }catch{return reply({error:'offline'},503);}
 };
}
