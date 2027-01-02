/* Libro de Reclamaciones. No personal data in storage, query strings or console. */
(()=>{
'use strict';
const labels={tipo:'Tipo',nombre:'Consumidor',identificacion:'Documento',documento:'Número',domicilio:'Domicilio',telefono:'Teléfono',
 correo:'Correo',menor:'Menor de edad',representante:'Padre, madre o tutor',negocio:'Negocio',bien:'Bien contratado',monto:'Monto (S/)',
 descripcion:'Descripción',detalle:'Detalle',pedido:'Pedido'};
const date=v=>new Date(v).toLocaleString('es-PE',{timeZone:'America/Lima',dateStyle:'medium',timeStyle:'short'});
const number=n=>'CC-'+String(n).padStart(6,'0');
const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
function show(host,caseData){
 host.replaceChildren(node('h2','Hoja N.º '+number(caseData.folio)),node('p',date(caseData.fecha)+' · Hora de Perú'));
 for(const [key,label] of Object.entries(labels)){
  const v=caseData.form[key];if(!v)continue;
  const p=node('p','');p.append(node('strong',label+' · '),v);host.append(p);
 }
 host.append(node('h3','4. Observaciones y acciones del proveedor'),node('p',caseData.respondido?
  'Respuesta registrada el '+date(caseData.respondido)+' · '+caseData.referencia:
  'Recibido para evaluación. Se enviará la respuesta por escrito al correo indicado en un máximo de 15 días hábiles improrrogables.'),
  node('p','La presentación no impide acudir a otras vías de solución de controversias ni es requisito previo para denunciar ante Indecopi.'));
}
const form=document.getElementById('claim');
if(!form){
 window.cc487BookAdmin=async(host,api)=>{
  const owner=window.CC_V53_SESSION;
  let status='pending',pages=[undefined],busy=false;
  const live=()=>host.isConnected&&window.CC_V53_SESSION===owner&&!!owner?.jwt;
  const send=(p_action,p_data)=>api('rpc/cc487_book_admin','POST',{p_action,p_data});
  function button(text,fn){const b=node('button',text);b.type='button';b.className='cc166-secondary';b.onclick=fn;return b;}
  const message=node('p','');message.setAttribute('role','status');
  const content=node('section','');host.append(node('h2','Libro de Reclamaciones'),
   node('p','Responde por escrito en un máximo de 15 días hábiles improrrogables. Guarda el comprobante y registra la referencia aquí.'),message,content);
  async function run(action,data){
   if(busy||!live())return;
   busy=true;content.inert=true;content.setAttribute('aria-busy','true');
   message.textContent=action==='answered'?'Registrando…':'Consultando…';
   try{
    const result=await send(action,data);
    if(!live())return;
    if(action==='list'?!Array.isArray(result):!result)throw Error();
    message.textContent='';return result;
   }catch{
    if(!live())return;
    message.textContent=action==='answered'?'No se confirmó el registro. Revisa la bandeja antes de reintentar.':
     'No se pudo completar la consulta. Revisa tu conexión o tu acceso.';
    if(!content.childElementCount)content.append(button('Reintentar',()=>list()));
   }finally{
    busy=false;content.inert=false;content.removeAttribute('aria-busy');
   }
  }
  async function open(folio){
   const data=await run('open',{folio});if(!data)return;
   const sheet=node('article','');show(sheet,data);
   content.replaceChildren(button('← Volver a la bandeja',()=>list()),sheet);
   if(!data.respondido){
    const response=node('form',''),label=node('label','Referencia de la respuesta que ya enviaste');
    const ref=document.createElement('input');ref.required=true;ref.minLength=4;ref.maxLength=300;
    label.append(ref);
    const confirm=button('Registrar respuesta enviada',null);confirm.type='submit';
    response.append(label,confirm,node('p','Este botón solo registra la referencia. No envía un correo.'));
    response.onsubmit=async e=>{
     e.preventDefault();if(confirm.disabled||!ref.value.trim()||!window.confirm('¿Ya enviaste la respuesta al consumidor?'))return;
     confirm.disabled=true;const r=await run('answered',{folio,reference:ref.value.trim()});confirm.disabled=false;
     if(r){
      // A failed refresh after a confirmed write must never offer a second submit.
      content.replaceChildren(node('p','Respuesta registrada.'),button('Volver a la bandeja',()=>list()));
      await list();
     }
    };
    content.append(response);
   }
  }
  async function list(nextStatus=status,nextPages=pages){
   const data=await run('list',{status:nextStatus,before:nextPages.at(-1)});if(!data)return;
   // Commit navigation only after the requested page is available.
   status=nextStatus;pages=nextPages;
   const swap=button(status==='all'?'Solo pendientes':'Ver todas',()=>list(status==='all'?'pending':'all',[undefined]));
   content.replaceChildren(swap,button('Actualizar',()=>list()));
   if(pages.length>1)content.append(button('Más recientes',()=>list(status,pages.slice(0,-1))));
   if(!data.length)content.append(node('p','No hay hojas en esta selección.'));
   for(const d of data){
    const row=node('article','');
    row.append(node('strong',number(d.folio)+' · '+d.tipo+' · '+d.negocio),
      node('p',date(d.received_at)+' · '+(d.replied_at?'Respondido':'Pendiente')+(d.copy_state!=='accepted'?' · Revisar envío de copia':'')),
      button('Ver hoja',()=>open(d.folio)));content.append(row);
   }
   if(data.length===20)content.append(button('Anteriores',()=>list(status,[...pages,data.at(-1).folio])));
  }
  await list();
 };
 return;
}
const $=id=>document.getElementById(id);
const state=$('book-status'),proof=$('receipt'),recover=$('recover');
const token=location.hash.slice(1);
if(token){history.replaceState(null,'',location.pathname);form.hidden=true;recover.hidden=false;}
let busy=false,request;
function minor(){
 const adult=form.elements.representante;
 adult.required=form.elements.menor.value==='Sí';adult.parentElement.hidden=!adult.required;
 if(!adult.required)adult.value='';
}
minor();form.elements.menor.onchange=minor;
$('print').onclick=()=>window.print();
async function submit(e){
 e.preventDefault();
 const target=e.currentTarget;
 if(busy||!proof.hidden)return;
 const values=Object.fromEntries(new FormData(target));
 if(target===form&&!token&&(!crypto.randomUUID||!window.isSecureContext)){state.textContent='Usa un navegador actualizado con conexión segura.';return;}
 if(!token&&!request)request=crypto.randomUUID();
 const body=token?{action:'copy',token,documento:values.documento}:{action:'submit',request,form:values};
 busy=true;
 const controls=[...target.elements].filter(el=>el.tagName!=='FIELDSET');
 controls.forEach(n=>n.disabled=true);state.textContent=token?'Verificando…':'Registrando tu hoja…';
 try{
  const r=await fetch('https://pqalxtrcyrpmwqdlibqd.supabase.co/functions/v1/cc-reclamaciones',{
   method:'POST',headers:{'content-type':'application/json',apikey:'sb_publishable_nsp19gAqsdRak3JqWpusUg_Qd6mQr0n'},
   credentials:'omit',referrerPolicy:'no-referrer',body:JSON.stringify(body),signal:AbortSignal.timeout(30000)
  });
  const data=await r.json();
  if(!r.ok||!data.folio){
   const msg={invalid:'Comprueba el documento, teléfono, correo y campos obligatorios.',busy:'Hay muchas solicitudes. Intenta nuevamente en unos minutos o solicita asistencia por correo.',
    changed:'Esta hoja ya se registró antes de editarla. Consulta la constancia en tu correo. Para otra hoja, abre de nuevo el Libro.',
    unavailable:'El documento no coincide o el enlace ha vencido. Solicita asistencia por correo.'};
   if(msg[data.error]){state.textContent=msg[data.error];return;}
   throw Error();
  }
  if(!token)data.form=values;
  show($('sheet'),data);
  state.textContent=token?'Copia de tu registro.':data.envio==='accepted'?'Hoja registrada. Solicitamos el envío del enlace a tu copia. También puedes guardarla aquí.':
   'Tu hoja está registrada. No se confirmó el correo. Guarda tu copia ahora con Imprimir o guardar PDF. No repitas el registro.';
  proof.hidden=false;target.reset();target.hidden=true;proof.focus({preventScroll:true});state.scrollIntoView({block:'start'});
 }catch{state.textContent='No pudimos confirmar la operación. Reintenta en esta misma página, sin cambiar los datos. Si persiste, escribe a clancartan@gmail.com.';}
 finally{busy=false;controls.forEach(n=>n.disabled=false);}
}
form.onsubmit=recover.onsubmit=submit;
})();
