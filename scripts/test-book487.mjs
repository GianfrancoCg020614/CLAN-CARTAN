import {makeHandler} from '../supabase/functions/cc-reclamaciones/handler.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const seen=new Set(),sent=[];let state='pending',token;
const form={nombre:'Persona de prueba',tipo:'Queja',identificacion:'DNI',documento:'12345678',correo:'contacto@example.invalid',
 domicilio:'Domicilio simulado',telefono:'999000111',menor:'No',representante:'',negocio:'CLAN CARTAN',bien:'Servicio',
 monto:'',descripcion:'Ejemplo',detalle:'<script>Demo</script>',pedido:'Respuesta'};
const mock=async(url,opts)=>{
 const data=JSON.parse(opts.body);
 if(url==='https://api.brevo.com/v3/smtp/email'){
  sent.push(data);token=data.textContent.match(/#([a-f0-9-]+)/)[1];return new Response('',{status:201});
 }
 assert.equal(url,'https://example.invalid/rest/v1/rpc/cc487_book_service');
 const {p_data:d,p_action:a}=data;
 if(a==='sent'){state=d.state;return Response.json({});}
 assert.equal(a,'submit');const nuevo=!seen.has(d.request);seen.add(d.request);
 assert.equal(d.digest.length,64);assert.equal(d.tag.length,64);
 return Response.json({folio:1,nuevo,envio:state,fecha:'2027-01-01T12:00:00Z'});
};
const handler=makeHandler(key=>({SUPABASE_URL:'https://example.invalid',SUPABASE_SERVICE_ROLE_KEY:'test',BREVO_API_KEY:'mock'})[key],mock);
const req={request:crypto.randomUUID(),action:'submit',form};
async function app(data,origin='https://clancartan.com'){
 return handler(new Request('https://example.invalid/',{method:'POST',headers:{origin,'content-type':'application/json',apikey:'sb_publishable_nsp19gAqsdRak3JqWpusUg_Qd6mQr0n'},body:JSON.stringify(data)}));
}
assert.equal((await app(req,'https://example.invalid')).status,403);
assert.equal((await app({...req,action:'list'})).status,400);
assert.equal((await app({...req,form:{...form,menor:'Sí'}})).status,400);
assert.equal((await app({...req,form:{...form,correo:'mail@example.invalid,other@test.invalid'}})).status,400);
assert.equal((await app({...req,request:[req.request]})).status,400);
assert.equal((await app({action:'copy',token:['b'.repeat(72)],documento:'12345678'})).status,400);
assert.equal(seen.size,0);
for(let i=0;i<2;i++)assert.equal((await (await app(req)).json()).envio,'accepted');
assert.equal(sent.length,1);assert.equal(token.length,72);
for(const key of ['nombre','documento','detalle','domicilio'])assert(!sent[0].textContent.includes(form[key]));
const html=fs.readFileSync('index.html','utf8');
for(const [path,type] of [['terminos','terms'],['privacidad','privacy']]){
 const content=fs.readFileSync(path+'/index.html','utf8').split('<article>')[1].split('</article>')[0];
 assert(content.length>500&&html.includes('<template id="cc82-'+type+'-text">'+content+'</template>'));
}
console.log('PASS Libro sin red, entrega simulada sin datos privados, documentos iguales y control de reintentos');
