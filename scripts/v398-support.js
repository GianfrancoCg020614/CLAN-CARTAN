/* Human support on the existing CLAN CARTAN account. Only verified Control admins may approve a service refund. */
(() => {
'use strict';
const session=()=>window.CC_V53_SESSION;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let dialog,launcher,owner='',admin=false,ticket=null,state='OPEN',query='',rows=[],busy=false,epoch=0,request=null,draft='',messages=[],focus,searchTimer,listSeq=0,threadSeq=0,uploadRequest=null,uploadPath='',purchases=[],purchaseSeq=0,hasOlderMessages=false,preferredOrder='';
let reading=false,listing=false,hold=null,seller=false,sales=false;
const inControl=()=>document.documentElement.hasAttribute('data-cc-control-verified');
const outage='Reportar una falla',purchaseReason=value=>value===outage||value==='Ayuda con mi compra';
const serviceApi=(action,data)=>api(action,data,owner,true);
let business='CLAN_CARTAN',customer='',polling=false,lastSeen='',alertOwner='';
const businessLabels={CLAN_CARTAN:'CLAN CARTAN',COBRA_YA:'Cobra Ya',MI_COCHERA:'Mi Cochera',MI_ALQUILER:'Mi Alquiler',STREAM_BULLS:'Stream Bull’s'};
const topics=['Problema técnico','Acceso a mi cuenta','Pago o recarga','Bono por referido','Renovación o vencimiento'];
const shortId=id=>String(id).slice(0,8).toUpperCase();
const $=s=>dialog?.querySelector(s);
const date=v=>new Date(v).toLocaleString('es-PE',{dateStyle:'short',timeStyle:'short'});
const icons={close:'close',new:'plus',refresh:'refresh',list:'back',open:'clock',resolved:'check',retry:'refresh'};
function btn(text,action,extra=''){
 const icon=window.CCIcons?.svg(icons[action]);
 const label=icon?text.replace(/^[×+←]\s*/,''):text;
 return `<button type="button" data-support="${action}" ${icon?'class="cc-ui-icon-label"':''} ${extra}>${icon||''}${label}</button>`;
}
async function api(action,data={},expectedOwner=owner,service=false){
 const s=session(),generation=epoch;
 if(!s?.jwt||s.userId!==expectedOwner)throw Error('Inicia sesión nuevamente para consultar soporte.');
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),15000);
 try{
  const r=await fetch(s.root+'/rest/v1/rpc/'+(service?'cc_support_service':'cc_support398'),{method:'POST',headers:{apikey:s.key,Authorization:'Bearer '+s.jwt,'Content-Type':'application/json'},body:JSON.stringify({p_action:action,p_data:data}),signal:ctl.signal});
  const b=await r.json();if(epoch!==generation||session()?.userId!==expectedOwner||session()?.jwt!==s.jwt)throw Error('La sesión cambió.');
  if(!r.ok){
   if(dialog?.open&&sales&&(r.status===403||b.code==='42501')){
    rows=[];messages=[];hold=null;showAlert(false);close();
   }
   throw Error(b.message||'No se pudo conectar con soporte.');
  }
  return b;
 }catch(e){if(e.name==='AbortError')throw Error('La conexión tardó demasiado. Puedes reintentar con el mismo mensaje.');throw e;}finally{clearTimeout(timer);}
}
async function storage(path,body,file=false){
 const s=session(),generation=epoch,ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),20000);
 try{
  const r=await fetch(s.root+'/storage/v1/'+path,{method:'POST',headers:{apikey:s.key,Authorization:'Bearer '+s.jwt,'Content-Type':file?body.type:'application/json'},body:file?body:JSON.stringify(body),signal:ctl.signal});
  const b=await r.json();if(generation!==epoch||session()?.userId!==owner)throw Error('La sesión cambió.');
  if(!r.ok&&!(file&&(r.status===409||String(b.statusCode)==='409')))throw Error(b.message||'No se pudo procesar la captura.');return b;
 }finally{clearTimeout(timer);}
}
function status(text,error=false){const n=$('[role=status]');if(n){n.textContent=text;n.classList.toggle('error',error);}}
function close(){epoch++;listSeq++;threadSeq++;purchaseSeq++;clearTimeout(searchTimer);busy=false;dialog?.close();dialog?.remove();dialog=null;ticket=null;hold=null;request=null;draft='';focus?.focus?.();}
function chrome(){
 dialog.innerHTML=`<header><div><strong>CLAN CARTAN</strong><h2 id="support398-title" class="cc-ui-icon-label">${window.CCIcons?.svg('chat')||''}Soporte humano</h2></div>${btn('×','close','aria-label="Cerrar soporte y volver a la misma vista"')}</header><p class="cc398-support-note">${sales?'Resuelve fallas de tus ventas o solicita al ADMIN revisar un reembolso.':admin?'Elige un ticket para hablar con quien lo creó.':'Crea un ticket y conversa con Soporte.'}</p><div class="cc398-support-content"></div><p role="status" aria-live="polite"></p>`;
}
function listView(composeIfEmpty=false){
 clearTimeout(searchTimer);threadSeq++;purchaseSeq++;
 ticket=null;hold=null;request=null;customer='';chrome();
 $('.cc398-support-content').innerHTML=`<h3>${sales?'Reportes de mis ventas':admin?'Bandeja de soporte':'Mis tickets'}</h3>${admin||sales?'':btn('+ Crear ticket','new')}<label>Buscar por nombre, asunto o código<input type="search" name="support-query" maxlength="100" value="${esc(query)}"></label><nav aria-label="Estado de consultas">${btn('Pendientes','open',`aria-pressed="${state==='OPEN'}"`)}${btn('Resueltos','resolved',`aria-pressed="${state==='RESOLVED'}"`)}</nav><div class="cc398-support-list"></div><footer>${admin?btn('+ Crear ticket','new'):''}${btn('Actualizar','refresh')}</footer>`;
 if(!admin&&!sales)window.cc486Guides?.support($('.cc398-support-note'),business);
 if(seller){
  const nav=document.createElement('nav');nav.setAttribute('aria-label','Bandeja de soporte');
  nav.className='cc-sales-switch';
  nav.innerHTML=btn('Mis ventas','sales','aria-pressed="'+sales+'"')+btn('Mis consultas','mine','aria-pressed="'+!sales+'"');
  $('.cc398-support-content').prepend(nav);
 }
 void loadList(false,false,composeIfEmpty&&!sales);
}
async function loadList(more=false,quiet=false,composeIfEmpty=false){
 const seq=++listSeq;listing=true;
 if(!quiet)status('Cargando tickets…');
 try{
  const last=more?rows.at(-1):null;
  const found=await api('list',{status:state,query,limit:20,...(sales?{queue:'sales'}:{}),...(last?{before:last.updated_at,before_id:last.id}:{})});
  if(seq!==listSeq||!$('.cc398-support-list'))return;
  const list=$('.cc398-support-list');
  if(composeIfEmpty&&!admin&&!found.length&&!query&&state==='OPEN'){newView();return;}
  if(quiet){
   if(!found.length&&!rows.length)return;
   if(found.length===rows.length&&found.every((t,i)=>t.id===rows[i].id&&t.updated_at===rows[i].updated_at))return;
   if(list.contains(document.activeElement)||rows.length>20||list.parentElement.scrollTop>30){
    status('Hay cambios en los tickets. Pulsa Actualizar para verlos.');return;
   }
  }
  if((admin||sales)&&state==='OPEN'&&!query&&!more){
   lastSeen=found[0]?.updated_at||'';
   showAlert(false);
  }
  rows=more?[...rows,...found]:found;
  $('.cc398-support-list').innerHTML=rows.map(t=>{
   const name=esc([t.customer_name||'Cliente',admin&&t.customer_email].filter(Boolean).join(' · '));
   const review=t.review_pending?'<small class="cc-review-flag">Revisión de ADMIN pendiente</small>':'';
   return '<button type="button" data-support="ticket" data-id="'+esc(t.id)+'"><strong>'+esc(t.subject)+'</strong>'+
    (admin||sales?'<span>'+name+'</span>':'')+review+'<small>Ticket #'+esc(shortId(t.id))+' · '+esc(businessLabels[t.business]||t.business)+'</small>'+
    '<span>'+esc(t.preview||'')+'</span><small>'+esc(date(t.updated_at))+'</small></button>';
  }).join('')||'<p class="cc398-support-empty">'+(sales?'No hay reportes de ventas en esta lista.':'No hay tickets en esta lista.')+'</p>';
  if(found.length===20)$('.cc398-support-list').insertAdjacentHTML('beforeend',btn('Cargar más','more'));
  status('');
 }catch(e){if(!quiet&&seq===listSeq&&dialog?.open&&!ticket)status(e.message,true);}finally{if(seq===listSeq)listing=false;}
}
function newView(orderId=''){
 clearTimeout(searchTimer);preferredOrder=orderId;
 listSeq++;ticket=null;request=crypto.randomUUID();chrome();
 $('.cc398-support-content').innerHTML=`${btn('← Volver a mis tickets','list')}<h3>¿Cuál es el problema?</h3><form data-support-form="create"><label>Motivo<select name="reason"><option>Reportar una falla</option><option>Ayuda con mi compra</option>${topics.map(t=>`<option>${esc(t)}</option>`).join('')}<option>Información de producto</option><option>Propuesta de proveedor</option><option>Otro motivo</option></select></label><label data-support-business>Negocio<select name="business"><option value="CLAN_CARTAN">CLAN CARTAN</option><option value="COBRA_YA">COBRA YA</option><option value="MI_COCHERA">MI COCHERA</option><option value="MI_ALQUILER">MI ALQUILER</option><option value="STREAM_BULLS">STREAM BULL’S</option></select></label><div class="cc399-purchase-fields" hidden><label>Pedido<select name="order_id" aria-label="Seleccionar mi compra"></select></label><div class="cc399-purchase-pagination"></div><label>Producto<select name="order_product" aria-label="Producto del pedido" disabled></select></label></div><label class="cc-hold-consent" hidden><input type="checkbox" name="pause"><span><strong>Pausar solo este servicio</strong>El vendedor y el ADMIN verán este chat y sus capturas. El tiempo se conserva hasta la solución. Solo el ADMIN aprueba reembolsos.</span></label><label data-support-subject>Asunto (opcional)<input name="subject" minlength="3" maxlength="160"></label><label>Cuéntanos qué pasó<textarea name="body" required maxlength="4000" rows="4" placeholder="Describe qué ocurrió. No incluyas contraseñas ni códigos de acceso."></textarea></label><button type="submit">Crear ticket y abrir chat</button></form>`;
 $('[name=business]').value=business;
 if(!admin&&!sales&&!preferredOrder){
  const select=$('[name=business]');
  const guide=()=>window.cc486Guides?.support($('.cc398-support-note'),purchaseReason($('[name=reason]').value)?null:select.value);
  $('[name=reason]').addEventListener('change',guide);
  select.addEventListener('change',guide);
  guide();
 }
 $('[name=reason]').value='Problema técnico';
 if(preferredOrder){
  $('[name=reason]').value='Ayuda con mi compra';
  reasonChanged();
 }
}
function renderPurchases(){
 const select=$('[name=order_id]');if(!select)return;const prior=select.value||preferredOrder;
 select.replaceChildren(new Option(purchases.length?'Selecciona tu pedido':'No tienes compras registradas',''));
 for(const p of purchases)select.add(new Option((p.order_code||p.id)+' · '+p.title+(p.paused?' · En pausa':''),p.id));
 if(purchases.some(p=>p.id===prior)){select.value=prior;preferredOrder='';}
 updateProduct();
}
function updateProduct(){
 const select=$('[name=order_product]');if(!select)return;
 const chosen=purchases.find(p=>p.id===$('[name=order_id]')?.value);
 if($('[name=reason]').value===outage){
  const box=$('[name=pause]'),existing=!!chosen?.paused;
  box.required=!existing;box.disabled=existing;$('.cc-hold-consent').hidden=existing;
  $('[data-support-form=create] [type=submit]').textContent=existing?'Continuar en el ticket abierto':'Pausar servicio y abrir ticket';
  status(chosen?(existing?'Este servicio está en pausa. Tu mensaje quedará como borrador en el ticket existente.':''):'Elige un servicio vigente.');
 }
 select.replaceChildren(new Option(chosen?.title||'Selecciona primero un pedido',chosen?.id||''));
}
async function loadPurchases(more=false){
 const form=$('[data-support-form=create]'),seq=++purchaseSeq;if(!form)return;
 status('Consultando tus compras…');const select=$('[name=order_id]');select.disabled=true;
 try{
  const prior=more?purchases.at(-1):null;
  const forOutage=form.elements.reason.value===outage;
  const found=await (forOutage?serviceApi:api)('purchases',prior?{before:prior.created_at,before_id:prior.id}:{});
  if(seq!==purchaseSeq||!form.isConnected||!purchaseReason(form.elements.reason.value))return;
  purchases=more?[...purchases,...found]:found;renderPurchases();
  if(preferredOrder&&found.length===20&&purchases.length<100)return void loadPurchases(true);
  $('.cc399-purchase-pagination').innerHTML=found.length===20?btn('Cargar pedidos anteriores','older-purchases'):'';
  if(!purchases.length)status(forOutage?'No hay servicios vigentes. Puedes elegir «Ayuda con mi compra».':'No tienes compras registradas. Puedes elegir «Otro motivo» para consultar.');
  else if(!forOutage)status(select.value?'':'Selecciona el pedido sobre el que necesitas ayuda.');
 }catch(e){if(seq===purchaseSeq&&form.isConnected){status(e.message,true);$('.cc399-purchase-pagination').innerHTML=btn('Reintentar carga de compras','retry-purchases');}}
 finally{if(seq===purchaseSeq&&select.isConnected)select.disabled=false;}
}
function updateFile(input){
 const file=input.files?.[0];
 $('.cc-file-name').textContent=file?.name||'Adjuntar captura';
 $('[data-support=discard]').hidden=!file;
}
function reasonChanged(){
 const form=$('[data-support-form=create]');if(!form)return;
 const reason=form.elements.reason.value,needsPurchase=purchaseReason(reason),pause=reason===outage;purchaseSeq++;
 const checkbox=form.elements.pause;
 form.elements.order_product.closest('label').hidden=pause;
 checkbox.checked=false;checkbox.disabled=!pause;checkbox.required=pause;$('.cc-hold-consent').hidden=!pause;
 form.querySelector('[type=submit]').textContent=pause?'Pausar servicio y abrir ticket':'Crear ticket y abrir chat';
 if(needsPurchase)preferredOrder=form.elements.order_id.value||preferredOrder;
 $('.cc399-purchase-fields').hidden=!needsPurchase;$('[data-support-business]').hidden=needsPurchase;$('[data-support-subject]').hidden=needsPurchase;
 form.elements.order_id.required=needsPurchase;form.elements.order_id.disabled=!needsPurchase;form.elements.subject.disabled=needsPurchase;
 if(needsPurchase){purchases=[];renderPurchases();void loadPurchases();}else status('');
}
const soles=n=>'S/ '+Number(n).toFixed(2);
const lima=v=>new Date(v).toLocaleString('es-PE',{timeZone:'America/Lima',dateStyle:'short',timeStyle:'short'});
function duration(seconds){
 const n=Math.round(seconds),d=Math.floor(n/86400),h=Math.floor(n%86400/3600),m=Math.floor(n%3600/60);
 return [d&&d+' d',h&&h+' h',m&&m+' min',n%60&&n%60+' s'].filter(Boolean).join(' ')||(seconds>0?'< 1 s':'0 s');
}
function renderCase(choice=''){
 const panel=$('.cc-service-case'),h=hold,refund=choice==='refund',paid=h.outcome==='REFUNDED',paused=h.outcome==='PAUSED';
 const amount=h.seller?'':soles(h.refund_pen),time=esc(duration(h.remaining_seconds));
 const compact=time.replace(/ \d+ s$/,'');
 const headline=paused?'En pausa · '+compact:paid?(h.seller?'Reembolsado por ADMIN':'Abonado a billetera · '+amount):'Reanudado · vence '+lima(h.new_end);
 const line=(label,value)=>'<div><span>'+label+'</span><b>'+value+'</b></div>';
 panel.hidden=false;
 panel.dataset.state=h.outcome;
 panel.innerHTML='<details><summary><strong>'+headline+'</strong><span>Ver detalle</span></summary><div class="cc-hold-math">'+
  line('Pausa · Perú',lima(h.paused_at))+line('Vencía el',lima(h.previous_end))+
  h.parts.map(p=>'<section>'+line(esc(p.order_code),soles(p.paid_pen))+line('Tiempo usado',esc(duration(p.used_seconds)))+
   line('Sin usar',esc(duration(p.remaining_seconds)))+(p.prior_refunds_pen?line('Devuelto antes',soles(p.prior_refunds_pen)):'')+
   (paid||paused?line('Porción sin usar',soles(p.refund_pen)):'')+'</section>').join('')+
  (paused?(h.seller?line('Tiempo conservado',time):line('Si se aprueba',amount)):line('Resolución · Perú',lima(h.decided_at)))+
  '</div></details>';
 if(h.review_pending)panel.insertAdjacentHTML('beforeend','<p class="cc-review-flag">'+
  (h.can_decide?'El vendedor solicita revisar un reembolso.':'En revisión por ADMIN. El servicio continúa en pausa.')+'</p>');
 if(!h.can_decide&&!h.can_resume)return;
 let actions=btn('Solucionar y reanudar','resume');
 if(h.can_decide&&h.refund_pen>0)actions+=btn('Reembolsar '+amount,'refund');
 if(h.seller&&h.can_resume)actions+=btn('Pedir revisión al ADMIN','review');
 if(choice){
  const review=choice==='review';
  const note=review?'El servicio seguirá en pausa. Solo el ADMIN podrá reanudarlo o aprobar el reembolso.':refund?'Se dará por terminado el servicio de '+esc(customer)+' y se abonarán '+amount+' a su billetera. Esta acción es definitiva.':
   'El servicio de '+esc(customer)+' continuará con '+time+' de vigencia. El ticket quedará resuelto.';
  panel.insertAdjacentHTML('beforeend','<p>'+note+'</p>');
  actions=btn('Volver','cancel-choice')+btn(review?'Enviar al ADMIN':refund?'Confirmar abono de '+amount:'Confirmar solución','confirm-choice','data-choice="'+choice+'"');
 }
 panel.insertAdjacentHTML('beforeend','<div class="cc-hold-actions">'+actions+'</div>');
}

async function thread(id){
 clearTimeout(searchTimer);
 const person=rows.find(row=>row.id===id);
 customer=admin||sales?(person?.customer_name||person?.customer_email||'Cliente'):'Soporte CLAN CARTAN';
 listSeq++;hold=null;ticket={id};messages=[];hasOlderMessages=false;request=null;draft='';chrome();
 $('.cc398-support-content').innerHTML=`${btn('← Todos los tickets','list')}<p class="cc-ticket-contact"></p><h3 class="cc398-thread-title">Conversación</h3><div class="cc398-ticket-state"></div><section class="cc-service-case" hidden></section><div class="cc398-support-messages" role="log" aria-label="Mensajes de la consulta" aria-live="polite"></div><form data-support-form="send"><label>Tu mensaje<textarea name="body" required maxlength="4000" rows="2" placeholder="Escribe tu mensaje…"></textarea></label><label class="cc398-attachment"><span class="cc-file-name">Adjuntar captura</span><small>PNG, JPG o WebP · Hasta 5 MB</small><input type="file" name="capture" accept="image/png,image/jpeg,image/webp" aria-label="Adjuntar captura"></label><button type="submit">Enviar mensaje</button><button type="button" data-support="discard" hidden>Quitar captura</button></form>`;
 $('.cc398-support-content').classList.add('cc-thread');
 $('.cc398-support-note').hidden=true;
 await loadThread();
}
async function loadThread(older=false,quiet=false){
 const id=ticket?.id,seq=++threadSeq;if(!id)return;reading=true;if(!quiet)status('Cargando conversación…');
 try{
  const b=await api('thread',{ticket_id:id,...(older&&messages.length?{before_id:messages[0].id}:{})});
  if(seq!==threadSeq||ticket?.id!==id||!$('.cc398-support-messages'))return;
  const isOutage=b.ticket.order_id&&b.ticket.subject.startsWith('Falla · ');
  const changedCase=isOutage&&(!hold||!quiet||ticket.status!==b.ticket.status||b.messages.at(-1)?.id!==messages.at(-1)?.id);
  const next=changedCase?await serviceApi('details',{ticket_id:id}):hold;
  if(seq!==threadSeq||ticket?.id!==id||!$('.cc398-support-messages'))return;
  const redraw=ticket.status!==b.ticket.status||ticket.subject!==b.ticket.subject||next?.outcome!==hold?.outcome||next?.can_decide!==hold?.can_decide||next?.review_pending!==hold?.review_pending||next?.can_resume!==hold?.can_resume;
  ticket=b.ticket;
  if(redraw){
   $('.cc398-thread-title').textContent=ticket.subject;
   if(isOutage&&!next?.outcome&&admin){
    const panel=$('.cc-service-case');
    panel.hidden=false;panel.textContent='Verifica tu acceso de ADMIN en Control para revisar la vigencia y resolver esta falla.';
   }
   if(next?.outcome){
    hold=next;
    renderCase();
    if(!sales)document.dispatchEvent(new CustomEvent('cc-service-changed',{detail:{owner,outcome:hold.outcome}}));
   }
   if(sales)$('[data-support-form=send]').hidden=ticket.status==='RESOLVED';
   $('.cc-ticket-contact').textContent=[customer,businessLabels[ticket.business]].filter(Boolean).join(' · ');
   $('.cc398-ticket-state').dataset.state=ticket.status;
   $('.cc398-ticket-state').innerHTML=`<span>${ticket.status==='RESOLVED'?'✓ Resuelto':'Pendiente'} · Ticket #${esc(shortId(id))}${!isOutage&&ticket.order_code?' · '+esc(ticket.order_code):''}</span>${admin&&(!isOutage||hold&&hold.outcome!=='PAUSED')?btn(ticket.status==='RESOLVED'?'Reabrir':'Resolver ticket','status'):''}`;
  }
  if(older||messages.length===0)hasOlderMessages=b.messages.length===50;
  const changed=older||messages.at(-1)?.id!==b.messages.at(-1)?.id;
  if(changed){
   if(quiet&&messages.length&&b.messages.at(-1)?.sender_id!==owner)window.CartanApp?.notify('support',owner);
   const node=$('.cc398-support-messages'),nearBottom=node.scrollHeight-node.scrollTop-node.clientHeight<80,prior=node.scrollHeight;
   if(older)messages=[...b.messages,...messages];else if(messages.length&&b.messages.length)messages=[...messages.filter(m=>m.id<b.messages[0].id),...b.messages];else messages=b.messages;
   node.innerHTML=(hasOlderMessages?btn('Mensajes anteriores','older'):'')+messages.map(m=>`<article class="${m.kind==='STATUS'?'event':m.from_seller?'cc-ticket-provider':m.staff?'staff':'customer'}"><strong>${m.kind==='STATUS'?'Estado':m.from_seller?(sales?'Tú · Súper Reseller':'Súper Reseller'):m.staff?(admin||sales?'ADMIN':'Soporte CLAN CARTAN'):(admin||sales?esc(customer):'Tú')}</strong><p>${esc(m.body)}</p>${m.attachment?btn("Ver captura","attachment",`data-id="${esc(m.id)}"`):""}<small>${esc(date(m.created_at))}</small></article>`).join('');
   if(!older&&nearBottom)node.querySelector('article:last-child')?.classList.add('cc-message-in');
   if(older)node.scrollTop=node.scrollHeight-prior;else if(nearBottom||!quiet)node.scrollTop=node.scrollHeight;
  }
  if(!quiet)status('');
 }catch(e){if(seq===threadSeq&&ticket?.id===id)status(e.message,true);}finally{if(seq===threadSeq)reading=false;}
}
async function submit(form){
 if(busy||!form.reportValidity())return;
 const node=dialog,generation=epoch,current=()=>dialog===node&&epoch===generation&&node?.open&&session()?.userId===owner;
 const kind=form.dataset.supportForm,data=Object.fromEntries(new FormData(form));
 const file=kind==='send'?form.querySelector('[name=capture]')?.files[0]:null;delete data.capture;
 if(file&&(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5242880)){status('Elige una imagen PNG, JPG o WebP de hasta 5 MB.',true);return;}
 if(kind==='send'&&!ticket?.status){status('Espera a que se abra el ticket.',true);return;}
 if(!data.body.trim()){status('Escribe un mensaje antes de enviar.',true);return;}
 if(kind==='create'){
  delete data.order_product;delete data.pause;
  if(purchaseReason(data.reason)){
   if(!data.order_id){status('Selecciona un pedido de tu cuenta.',true);return;}
   data.business='STREAM_BULLS';
  }else{
   delete data.order_id;
   if(topics.includes(data.reason)){
    // Store the selected subject with the existing supported reason enum.
    data.subject=[data.reason,data.subject.trim()].filter(Boolean).join(' · ');
    if(data.subject.length>160){status('Acorta el asunto para que quepa junto con el motivo.',true);return;}
    data.reason='Problema';
   }
  }
 }
 const fingerprint=JSON.stringify({...data,file:file?[file.name,file.size,file.lastModified]:null});if(draft!==fingerprint){request=crypto.randomUUID();draft=fingerprint;}request??=crypto.randomUUID();
 busy=true;const send=form.querySelector('[type=submit]');send.disabled=true;status('Enviando…');
 try{
  if(kind==='create'){
   const t=data.reason===outage?await serviceApi('report',{ticket_id:request,order_id:data.order_id,body:data.body}):
    await api('create',{...data,request_id:request});if(!current())return;
   state='OPEN';query='';await thread(t.id);
   if(t.existing&&current()&&ticket?.id===t.id){
    $('[data-support-form=send] [name=body]').value=data.body;
    status('El servicio ya estaba en pausa. Puedes enviar tu mensaje en este ticket.');
   }
  }else{
   const id=ticket.id;
   if(file&&uploadRequest!==request){const ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[file.type];uploadPath=id+'/'+request+'.'+ext;await storage('object/cc-support398/'+uploadPath,file,true);uploadRequest=request;}
   await api('send',{body:data.body,ticket_id:id,request_id:request,attachment:file?uploadPath:null});
   if(!current()||ticket?.id!==id||!form.isConnected)return;
   if(form.elements.body.value===data.body)form.elements.body.value='';
   if(file&&form.elements.capture.files[0]===file){form.elements.capture.value='';updateFile(form.elements.capture);}
   request=null;draft='';await loadThread();if(current()&&!$('[role=status]')?.classList.contains('error'))status('Mensaje enviado.');
  }
 }catch(e){if(current())status(e.message,true);}finally{if(current()){busy=false;if(send.isConnected)send.disabled=false;}}
}
async function open(orderId){
 const selectedOrder=typeof orderId==='string'?orderId:'';
 if(!session()?.jwt){window.alert('Inicia sesión en CLAN CARTAN para consultar soporte.');return;}
 if(dialog?.open){if(owner===session().userId)return;close();}
 if(launcher?.hasAttribute('data-notify')){state='OPEN';query='';}
 seller=false;sales=false;
 if(owner!==session().userId){query='';state='OPEN';rows=[];messages=[];purchases=[];admin=false;uploadRequest=null;uploadPath='';}
 business=launcher?.dataset.business||'CLAN_CARTAN';owner=session().userId;epoch++;focus=document.activeElement;dialog=document.createElement('dialog');dialog.id='cc398-support-dialog';dialog.setAttribute('aria-labelledby','support398-title');document.body.append(dialog);chrome();dialog.showModal();status('Conectando con soporte…');
 const node=dialog,generation=epoch,current=()=>dialog===node&&epoch===generation&&node.open;
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 dialog.addEventListener('submit',e=>{e.preventDefault();void submit(e.target);});
 dialog.addEventListener('change',e=>{if(e.target.name==='capture')updateFile(e.target);if(e.target.name==='reason')reasonChanged();if(e.target.name==='order_id'){$('[name=pause]').checked=false;updateProduct();}});
 dialog.addEventListener('input',e=>{if(e.target.name==='support-query'){query=e.target.value.trim().replace(/^#(?=[0-9a-f]{8}$)/i,'');listSeq++;clearTimeout(searchTimer);searchTimer=setTimeout(()=>void loadList(),300);}});
 dialog.addEventListener('click',async e=>{
  const b=e.target.closest('[data-support]');if(!b)return;const action=b.dataset.support;
  if(action==='close'){close();return;}if(busy)return;
  if(seller&&(action==='sales'||action==='mine')){
   sales=action==='sales';node.dataset.staff=sales?'seller':'false';rows=[];query='';state='OPEN';listView();return;
  }
  if(action==='discard'){const input=$('[name=capture]');input.value='';updateFile(input);status('');return;}
  if(action==='older-purchases')void loadPurchases(true);else if(action==='retry-purchases')void loadPurchases();else if(action==='list')listView();else if(action==='new')newView();else if(action==='ticket')void thread(b.dataset.id);
  else if(action==='open'||action==='resolved'){state=action==='open'?'OPEN':'RESOLVED';listView();}
  else if(action==='refresh')void loadList();else if(action==='more')void loadList(true);else if(action==='older')void loadThread(true);
  else if(action==='attachment'){
   const threadId=ticket?.id;const message=messages.find(m=>String(m.id)===b.dataset.id);if(!message?.attachment)return;
   b.disabled=true;try{const signed=await storage('object/sign/cc-support398/'+message.attachment,{expiresIn:60});if(!current()||ticket?.id!==threadId)return;
    const url=new URL(session().root+'/storage/v1'+signed.signedURL);if(url.origin!==new URL(session().root).origin)throw Error('Enlace de captura no válido.');
    dialog.querySelector('.cc398-capture-preview')?.remove();const figure=document.createElement('figure');figure.className='cc398-capture-preview';figure.innerHTML=btn('Cerrar captura','close-preview')+'<img alt="Captura adjunta a la consulta">';figure.querySelector('img').src=url.href;dialog.append(figure);
   }catch(err){if(current()&&ticket?.id===threadId)status(err.message,true);}finally{if(b.isConnected)b.disabled=false;}
  }else if(action==='close-preview')b.closest('figure')?.remove();
  else if(['resume','refund','review','cancel-choice'].includes(action)&&(hold?.can_decide||hold?.can_resume)){
   renderCase(action==='cancel-choice'?'':action);
   $('.cc-service-case button')?.focus();
  }
  else if(action==='confirm-choice'&&(hold?.can_decide||hold?.can_resume)){
   const choice=b.dataset.choice,id=ticket.id;
   if((choice==='refund'&&!hold.can_decide)||(choice==='review'&&!hold.seller))return;
   busy=true;b.disabled=true;status('Guardando la decisión…');
   try{
    await serviceApi(choice,{ticket_id:id,...(choice==='refund'?{expected_pen:hold.refund_pen}:{})});
    if(current()&&ticket?.id===id)await loadThread();
   }catch(err){if(current()&&ticket?.id===id)status(err.message,true);}
   finally{if(current()){busy=false;if(b.isConnected)b.disabled=false;}}
  }
  else if(action==='status'){
   busy=true;b.disabled=true;try{await api('status',{ticket_id:ticket.id,status:ticket.status==='OPEN'?'RESOLVED':'OPEN',request_id:crypto.randomUUID()});if(current())await loadThread();}catch(err){if(current())status(err.message,true);}finally{if(current()){busy=false;if(b.isConnected)b.disabled=false;}}
  }
 });
 try{const ctx=await api('context');if(!current())return;admin=ctx.admin===true;
  seller=ctx.seller===true&&inControl()&&!admin;
  sales=seller&&!selectedOrder&&!orderId?.ticket&&!orderId?.referral;
  node.dataset.staff=sales?'seller':String(admin);
  if(seller){query='';state='OPEN';rows=[];}
  if(orderId?.ticket)await thread(orderId.ticket);else if(selectedOrder)newView(selectedOrder);
  else if(orderId?.deletion){
   newView();
   $('[name=business]').value='CLAN_CARTAN';
   $('[name=reason]').value='Otro motivo';
   $('[name=subject]').value='Solicitud de eliminación de mi cuenta';
   $('[name=body]').value='Solicito eliminar mi cuenta de CLAN CARTAN y los datos asociados. Quiero confirmar mi identidad y conocer qué registros deben conservarse antes de proceder.';
   $('.cc398-support-note').textContent='Enviar esta solicitud abre un ticket privado con el ADMIN. La cuenta seguirá activa hasta que se verifique tu identidad y se tramite la eliminación.';
   $('[data-support-form=create] [type=submit]').textContent='Enviar solicitud al ADMIN';
  }
  else if(orderId?.referral){
   newView();
   $('[name=business]').value='CLAN_CARTAN';
   $('[name=reason]').value='Bono por referido';
   $('[name=subject]').value=String(orderId.referral).slice(0,60);
  }else{
   if(orderId?.launcher){state='OPEN';query='';}
   listView(!!orderId?.launcher);
  }
 }catch(e){if(!current())return;status(e.message,true);$('.cc398-support-content').innerHTML=btn('Reintentar conexión','retry');node.addEventListener('click',e=>{if(current()&&e.target.dataset.support==='retry'){close();void open(orderId);}});}
}
window.cc398Support=Object.freeze({open});
function sync(){
 if(!launcher){launcher=document.createElement('button');launcher.type='button';launcher.id='cc398-support-launcher';launcher.textContent='Soporte humano';launcher.setAttribute('aria-label','Abrir soporte y consultar tickets');launcher.addEventListener('click',()=>void open({launcher:true}));document.body.append(launcher);}
 const candidates=[...document.querySelectorAll('#ma1611layer,#mc158layer,#cy53layer,#cc166-panel')].filter(n=>!n.hidden&&n.getBoundingClientRect().width&&getComputedStyle(n).display!=='none').sort((a,b)=>(parseInt(getComputedStyle(b).zIndex)||0)-(parseInt(getComputedStyle(a).zIndex)||0));
 const home=document.getElementById('cc77home');
 const catalogHost=document.body.classList.contains('view-store')&&(!home||getComputedStyle(home).display==='none')?document.querySelector('#app .cc117-actions-top'):null;
 const root=candidates[0];
 const moduleHost=root?.id==='cy53layer'?root.querySelector('.cc398-theme-bar'):root?.id==='mc158layer'?root.querySelector('.mc395-toolbar'):root?.id==='ma1611layer'?root.querySelector('.cc401-tools'):root?.id==='cc166-panel'?root.querySelector('#cc166-top-actions'):null;
 const host=moduleHost||catalogHost||document.body;
 launcher.dataset.business=({cy53layer:'COBRA_YA',mc158layer:'MI_COCHERA',ma1611layer:'MI_ALQUILER'})[root?.id]||
  (catalogHost||document.body.classList.contains('view-store')||root?.classList.contains('sb389-mode')||root?.querySelector('[data-sb389-role=super]')?'STREAM_BULLS':'CLAN_CARTAN');
 if(alertOwner!==session()?.userId){
  alertOwner=session()?.userId;lastSeen='';showAlert(false);
 }
 const inline=host!==document.body;launcher.classList.toggle('cc401-inline-help',inline);const label=inline?'Soporte':'Soporte humano';
 if(launcher.dataset.ccSupportLabel!==label){
  const icon=window.CCIcons?.node('chat');
  launcher.replaceChildren(...(icon?[icon,label]:[label]));
  launcher.dataset.ccSupportLabel=label;
 }
 if(launcher.parentNode!==host)host.append(launcher);
 launcher.hidden=!session()?.jwt;
 if(dialog&&(!session()?.jwt||owner!==session()?.userId||seller&&!inControl()))close();
}
function showAlert(on){
 if(!launcher)return;
 launcher.toggleAttribute('data-notify',on);
 launcher.setAttribute('aria-label',on?'Abrir soporte, hay tickets pendientes de revisar':'Abrir soporte y consultar tickets');
}
async function refreshTickets(){
 if(document.visibilityState!=='visible'||busy||polling||!session()?.jwt)return;
 polling=true;
 try{
  if(dialog?.open){
   if(ticket&&!reading)await loadThread(false,true);
   else if($('.cc398-support-list')&&!listing&&!query&&rows.length<=20)await loadList(false,true);
  }else if(inControl()){
   const id=session().userId;
   const [latest]=await api('list',{limit:1,status:'OPEN',...(!session().isAdmin?{queue:'sales'}:{})},id);
   if(!dialog?.open&&session()?.userId===id){
    const fresh=!!latest&&latest.updated_at!==lastSeen;
    if(fresh&&!launcher?.hasAttribute('data-notify'))window.CartanApp?.notify('support',id);
    showAlert(fresh);
   }
  }
 }catch{/* Keep the current conversation and draft on a transient network failure. */}
 finally{polling=false;}
}
function initSupport(){
 sync();let scheduled=false;new MutationObserver(()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;sync();});}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['style','hidden']});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initSupport,{once:true});else initSupport();
document.addEventListener('cc192-session-refreshed',sync);
setInterval(sync,1000);
setInterval(()=>void refreshTickets(),10000);
document.addEventListener('visibilitychange',()=>void refreshTickets());
})();
