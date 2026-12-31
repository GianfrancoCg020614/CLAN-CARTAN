/* V480 · Revisión manual, verificación automática y conciliación de avisos. */
(function(){'use strict';
const E=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e;};
const B=(text,fn,primary=false)=>{const b=E('button',primary?'cc166-primary':'cc166-secondary',text);b.type='button';b.onclick=async()=>{if(b.disabled)return;let pending=false;try{const result=fn();if(result&&typeof result.then==='function'){pending=true;b.disabled=true;b.setAttribute('aria-busy','true');await result;}}catch{const message=b.closest('.cc321-root')?.querySelector('[role=status]');if(message)message.textContent='No se pudo completar la acción. Actualiza el estado y vuelve a intentarlo.';}finally{if(pending&&b.isConnected){b.disabled=false;b.removeAttribute('aria-busy');}}};return b;};
const money=n=>'S/ '+Number(n||0).toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2});
const date=v=>v?new Date(v).toLocaleString('es-PE',{timeZone:'America/Lima',dateStyle:'short',timeStyle:'short'}):'—';
const label=v=>({MANUAL_BANK:'Revisión manual',LEMON_DALE:'Lemon / DALE · PEN',BINANCE_PERSONAL:'Binance personal · USDT',BINANCE_MERCHANT:'Binance Merchant · orden individual',PENDING:'Pendiente',VERIFYING:'En verificación',CLARIFICATION:'Requiere aclaración',CREDITED:'Acreditada',REJECTED:'Rechazada',REVERSED:'Revertida',REVERSAL_PENDING:'Reversión pendiente',UNIDENTIFIED:'Sin identificar',IN_REVIEW:'En revisión',LINKED:'Conciliado',IGNORED:'Descartado',CONNECTED:'Conectado',DISCONNECTED:'Desconectado',REAUTH_REQUIRED:'Requiere volver a autorizar'})[v]||v;
const field=(form,text,type,name,value='')=>{const l=E('label','',text),i=E('input');i.type=type;i.name=name;i.value=value;if(type==='checkbox')l.className='cc321-check';l.append(i);form.append(l);return i;};
const select=(form,text,name,rows)=>{const l=E('label','',text),s=E('select');s.name=name;for(const[v,t]of rows){const o=E('option','',t);o.value=v;s.append(o);}l.append(s);form.append(l);return s;};
const note=(box,text='',live=false)=>{const p=E('p','cc321-note',text);if(live){p.setAttribute('role','status');p.setAttribute('aria-live','polite');}box.append(p);return p;};
let current=null,clean=[];function clear(){for(const fn of clean.splice(0))try{fn();}catch(_){}current=null;}
function scope(page,ctx){clear();const root=E('section','cc321-root');current=root;page.append(root);const compactStyle=E('style');compactStyle.textContent=`.cc321-root .cc166-card{border-radius:22px;padding:clamp(18px,4vw,28px)}.cc321-root .cc321-form{display:grid;gap:14px}.cc321-root .cc321-form>label{display:grid;gap:8px;font-weight:600}.cc321-root .cc321-form input,.cc321-root .cc321-form select{width:100%;min-height:48px;border-radius:12px}.cc321-root .cc321-form button[type=submit]{min-height:52px;border-radius:14px;font-weight:750;background:#52cdd0;color:#06252d}.cc321-root .cc321-history-fold{margin-top:20px;padding:14px;border:1px solid rgba(140,180,190,.2);border-radius:14px}.cc321-root .cc321-history-fold summary{cursor:pointer;font-weight:650}.cc321-root .cc321-note:empty{display:none}`;root.append(compactStyle);const alive=()=>current===root&&root.isConnected&&window.CC_V53_SESSION?.userId===ctx.uid&&window.CC_V53_SESSION?.jwt===ctx.jwt;
 const rpc=(action,data={})=>ctx.api('rpc/cc_recharge_admin','POST',{p_action:action,p_data:data});
 const edge=async body=>{const r=await fetch(ctx.root+'/functions/v1/cc-recharge-mail',{method:'POST',headers:{apikey:ctx.key,Authorization:'Bearer '+ctx.jwt,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});const d=await r.json();if(!r.ok){const error=Error(({OAUTH_NOT_CONFIGURED:'Falta configurar la aplicación OAuth de este proveedor.',ALLOWED_SENDERS_REQUIRED:'Configura primero los remitentes exactos de las notificaciones.',MAIL_DISCONNECTED:'Reconecta tu correo.',MAIL_REAUTH_REQUIRED:'Vuelve a autorizar el correo.',AUTH_REQUIRED:'Vuelve a iniciar sesión.',BINANCE_UNAVAILABLE:'Binance automático no está disponible. No envíes dinero.',MARKET_UNAVAILABLE:'No se pudo verificar el tipo de cambio. No envíes dinero; inténtalo más tarde.',INVALID_QUOTE:'Indica un importe USDT válido, con hasta ocho decimales.',QUOTE_EXPIRED:'La cotización anterior venció. Pulsa Generar de nuevo para obtener otra antes de pagar.',QUOTE_NOT_CREATED:'No se creó la cotización. Revisa tu nombre y apellido en Mi perfil, el importe y las recargas pendientes. No envíes dinero.'})[d.error]||'No se pudo completar la operación. No se acreditó dinero.');error.code=d.error;throw error;}return d;};
 return{ctx,root,alive,rpc,edge,card(title,text){const box=E('section','cc166-card');box.append(E('h2','',title));if(text)note(box,text);root.append(box);return box;},footer(){root.append(E('footer','cc321-credit','Creado por CLAN CARTAN'));}};
}
function whatsapp(r){const method=label(r.receiver),text='Hola, CLAN CARTAN. Solicito verificar mi recarga.\n\nSolicitud: '+r.rec_code+'\nImporte: '+money(r.requested_pen)+'\nMétodo: '+method+'\n\nAdjunto mi comprobante para su validación. Gracias.';const a=E('a','cc166-primary cc321-link','Enviar comprobante por WhatsApp');a.href='https://wa.me/51923319637?text='+encodeURIComponent(text);a.target='_blank';a.rel='noopener noreferrer';return a;}
function payLink(value){try{const u=new URL(value);return u.protocol==='https:'&&u.hostname==='pay.binance.com'?u.href:null;}catch{return null;}}
const waiting=r=>['PENDING','VERIFYING','CLARIFICATION'].includes(r?.status);
const isManual=r=>r.receiver==='MANUAL_BANK'||(r.receiver==='BINANCE_PERSONAL'&&r.mode==='MANUAL'&&r.payment_currency!=='USDT');
const formattedTime=seconds=>String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
function wallet(s,automatic){
 const box=s.card(automatic?'Recarga automática':'Recarga manual','');
 box.classList.add('cc-pay',automatic?'cc-auto':'cc-manual');
 const intro=E('header','cc-pay-intro'),copy=E('div');
 copy.append(box.querySelector('h2'),E('p','',automatic?'Verificamos tu pago por correo.':'Un administrador revisará tu comprobante.'));
 const mark=E('span','cc-pay-mark');mark.setAttribute('aria-hidden','true');
 mark.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+(automatic?'<path d="M13.5 2 4 14h7l-1 8L20 9h-7z"/>':'<path d="M20 12a8 8 0 0 1-11.4 7.25L4 20.5l1.25-4.6A8 8 0 1 1 20 12Z"/><path d="m8.5 12 2.3 2.2L15.5 10"/>')+'</svg>';
 intro.append(mark,copy);box.append(intro);
 const msg=note(box,'',true),form=E('form','cc321-form cc-pay-form');box.append(form);
 const amount=field(form,'Importe (S/)','number','amount','5');
 amount.inputMode='decimal';amount.min='5';amount.max='1000';amount.step='0.01';amount.required=true;
 const choices=E('div','cc-pay-choices');choices.setAttribute('role','group');choices.setAttribute('aria-label','Importes rápidos en soles');
 const presets=[5,10,20,50,100].map(v=>{
  const b=B('S/ '+v,()=>{amount.value=String(v);syncChoices();});
  b.dataset.amount=String(v);choices.append(b);return b;
 });
 function syncChoices(){for(const b of presets)b.setAttribute('aria-pressed',String(!choices.hidden&&Number(amount.value)===Number(b.dataset.amount)));}
 amount.addEventListener('input',syncChoices);form.append(choices);
 const methods=E('fieldset','cc-pay-methods');
 let selectedMethod='LEMON_DALE';
 if(automatic){
  methods.append(E('legend','','Método de pago'));
  for(const [value,title,unit] of [['LEMON_DALE','Lemon / DALE','Yape o Plin · S/'],['BINANCE_PERSONAL','Binance','USDT']]){
   const label=E('label'),radio=E('input'),text=E('span');
   radio.type='radio';radio.name='provider';radio.value=value;radio.checked=selectedMethod===value;
   text.append(E('strong','',title),E('small','',unit));label.append(radio,text);methods.append(label);
  }
  form.prepend(methods);
  const hint=note(form,'');let soles=amount.value,usdt='5';
  function changeUnit(){
   const binance=selectedMethod==='BINANCE_PERSONAL';
   if(binance){soles=amount.value;amount.value=usdt;}else{usdt=amount.value;amount.value=soles;}
   choices.hidden=binance;syncChoices();
   amount.parentNode.firstChild.textContent=binance?'Importe a enviar · USDT':'Importe (S/)';
   amount.min=binance?'0.00000001':'5';amount.step=binance?'0.00000001':'0.01';
   hint.textContent=binance?'Verás el cambio y los soles exactos antes de pagar. El primer pago puede requerir que el administrador vincule tu nombre de Binance.':'Paga desde una cuenta a tu nombre, por el importe exacto y dentro de 15 minutos.';
  }
  methods.addEventListener('change',e=>{selectedMethod=e.target.value;changeUnit();});changeUnit();
 }else{
  const info=E('div','cc-pay-guide');
  info.append(E('strong','','Pago por WhatsApp'),E('p','','Solicita tu código REC, confirma el destinatario y envía el comprobante.'));
  form.append(info);
 }
 syncChoices();
 const create=E('button','cc166-primary',automatic?'Generar REC y ver QR':'Solicitar recarga manual');
 create.type='submit';create.disabled=true;form.append(create);
 const status=E('section','cc321-payment-progress'),symbol=E('div','cc-pay-symbol'),heading=E('h3'),summary=E('strong'),clock=E('time','cc-pay-clock'),help=E('p'),actions=E('div','cc321-actions');
 status.hidden=true;symbol.setAttribute('aria-hidden','true');heading.setAttribute('role','status');clock.setAttribute('role','timer');clock.setAttribute('aria-label','Tiempo restante para pagar');
 status.append(symbol,heading,summary,clock,help,actions);box.append(status);
 const historyFold=E('details','cc321-history-fold'),history=E('div'),log=E('summary','','Historial de recargas');
 historyFold.append(log,history);
 const refresh=B('Actualizar estado',()=>reload(false,false,true));refresh.classList.add('cc-pay-refresh');
 refresh.setAttribute('aria-label','Actualizar estado');refresh.title='Actualizar estado';
 const feedback=E('span','cc-pay-check');feedback.setAttribute('role','status');
 const footer=E('div','cc-pay-footer');footer.append(historyFold,refresh);box.append(footer,feedback);
 let clearFeedback=0;
 function feedbackText(text){
  clearTimeout(clearFeedback);feedback.textContent=text;
  if(text)clearFeedback=setTimeout(()=>{feedback.textContent='';},3200);
 }
 clean.push(()=>clearTimeout(clearFeedback));
 let serial=0,ready=false,busy=false,checking=false,shown=null,active='',dialog=null,opening=false,lastHistory='',lastStatus='',lastCredit='',deadline=0,readError=false;
 function setBusy(value){
  busy=value;refresh.disabled=busy;create.disabled=busy||!ready||waiting(shown);
  methods.disabled=amount.disabled=busy;for(const b of presets)b.disabled=busy;
  form.setAttribute('aria-busy',String(value));
 }
 function closeDialog(){
  if(dialog?.open)dialog.close();dialog?.remove();dialog=null;
 }
 function seconds(){return Math.max(0,Math.ceil((deadline-Date.now())/1000));}
 function tick(){
  if(!deadline||!shown||shown.status!=='PENDING')return;
  const left=seconds();
  if(!left){closeDialog();renderStatus({...shown,expires_at:new Date(deadline).toISOString()});return;}
  clock.textContent=formattedTime(left);
  const timer=dialog?.querySelector('time');if(timer)timer.textContent='Tiempo restante · '+clock.textContent;
  status.classList.toggle('cc-pay-urgent',left<=120);
 }
 function contact(r){
  const a=whatsapp(r);
  if(isManual(r)){
   a.textContent='Coordinar por WhatsApp';
   a.href='https://wa.me/51923319637?text='+encodeURIComponent('Hola, CLAN CARTAN. Solicité la recarga manual '+r.rec_code+' por '+money(r.requested_pen)+'. Quiero coordinar el pago o enviar mi comprobante.');
  }
  return a;
 }
 function renderStatus(r){
  shown=r;status.hidden=!r;form.hidden=!!r;intro.hidden=!!r;create.disabled=busy||!ready||waiting(r);
  if(!r){lastStatus='';deadline=0;closeDialog();return;}
  const manual=isManual(r),done=r.status==='CREDITED',expiry=Date.parse(r.expires_at),expired=r.status==='PENDING'&&Number.isFinite(expiry)&&expiry<=Date.now();
  const payable=r.status==='PENDING'&&!manual&&!expired&&Number.isFinite(expiry)&&['BINANCE_PERSONAL','LEMON_DALE'].includes(r.receiver);
  const state=JSON.stringify([r.rec_code,r.status,r.requested_pen,r.receiver,r.expires_at,expired]);
  if(lastStatus===state)return;
  lastStatus=state;
  if(!waiting(r)||r.status!=='PENDING'||expired||dialog?.dataset.rec!==r.rec_code)closeDialog();
  const offTab=manual===automatic;
  status.dataset.state=done?'success':expired||!waiting(r)||r.status==='CLARIFICATION'?'attention':manual?'manual':'checking';
  status.classList.remove('cc-pay-urgent');
  symbol.textContent=done?'✓':status.dataset.state==='attention'?'!':manual?'…':'';
  heading.textContent=done?'Recarga acreditada':expired?'Plazo de pago vencido':r.status==='CLARIFICATION'?'Necesitamos una aclaración':r.status==='VERIFYING'?'Pago en revisión':r.status==='PENDING'?(manual?'Revisión manual pendiente':'Esperando confirmación'):label(r.status);
  summary.textContent=r.rec_code+' · '+money(r.requested_pen);
  deadline=payable?expiry:0;clock.hidden=!deadline;
  help.textContent=done?'Saldo acreditado en tu billetera.':expired?'No vuelvas a pagar. Si ya transferiste, envía tu comprobante. Si no pagaste, cancela la solicitud.':!waiting(r)?'Consulta el detalle en tus movimientos.':r.status==='CLARIFICATION'?'Revisa el historial y adjunta el comprobante por WhatsApp.':manual?'El administrador verificará el ingreso antes de acreditar el saldo.':payable?'Paga una sola vez. Consultamos el estado cada 15 segundos.':'Se necesita verificación. No repitas el pago.';
  actions.replaceChildren();
  if(waiting(r)){
   if(offTab){
    heading.textContent='Ya tienes una recarga '+(manual?'manual':'automática')+' pendiente';
    if(s.ctx.openRecharge)actions.append(B('Ver solicitud pendiente',()=>s.ctx.openRecharge(manual?'manual':'automatic'),true));
   }else if(payable)actions.append(B('Ver QR de esta REC',()=>openPayment(r),true));
   if(r.checkout_url&&r.status==='PENDING'&&!expired&&payLink(r.checkout_url)){const link=E('a','cc321-link','Abrir pago oficial');link.href=payLink(r.checkout_url);link.rel='noopener noreferrer';link.target='_blank';actions.append(link);}
   actions.append(contact(r));
   if(r.status==='PENDING'&&(!r.origin||r.origin==='TOPUP'))actions.append(B('No pagué · Cancelar solicitud',()=>cancel(r)));
  }else if(done){
   if(s.ctx.openRecharge)actions.append(B('Ver movimientos',()=>s.ctx.openRecharge('movements'),true));
   if(lastCredit!==r.rec_code){lastCredit=r.rec_code;if(s.ctx.afterCredit)void s.ctx.afterCredit();else void window.cc326Wallet?.refresh?.(true)?.catch?.(()=>{});}
  }
  if(!waiting(r))actions.append(B('Nueva recarga',()=>{active='';renderStatus(null);amount.focus();}));
  tick();
 }
 async function cancel(r){
  if(busy||shown?.rec_code!==r.rec_code||!s.alive()||!confirm('¿Confirmas que no pagaste '+r.rec_code+' y quieres cancelar la solicitud?'))return;
  ++serial;setBusy(true);checking=false;
  try{
   const result=await s.ctx.api('rpc/cc_recharge_cancel','POST',{p_rec_code:r.rec_code});
   if(!result?.cancelled)throw Error();
   active='';renderStatus(null);msg.textContent='Solicitud cancelada.';
  }catch{msg.textContent='No se confirmó la cancelación. Revisa el estado antes de continuar.';}
  finally{if(s.alive()){setBusy(false);await reload(true);}}
 }
 function renderHistory(rows,notifications){
  const snapshot=JSON.stringify([rows,notifications]);
  if(snapshot===lastHistory)return;
  lastHistory=snapshot;history.replaceChildren();
  for(const r of rows.slice(0,30)){
   const item=E('article','cc321-record');
   item.append(E('strong','',r.rec_code+' · '+label(r.status)),E('p','',money(r.requested_pen)+' · '+(isManual(r)?'Manual':label(r.receiver))+' · '+date(r.created_at)));
   if(r.payment_currency==='USDT'&&r.payment_amount)note(item,r.payment_amount+' USDT');
   history.append(item);
  }
  if(!rows.length)note(history,'Aquí aparecerán tus solicitudes de recarga.');
  for(const n of notifications.slice(0,5))note(history,n.message);
 }
 async function reload(preserve=false,quiet=false,explicit=false){
  if(busy||(quiet&&checking))return;
  if(explicit)feedbackText('Consultando…');
  const n=++serial;checking=true;
  try{
   const d=await s.ctx.api('rpc/cc_recharge_my_requests','POST',{});
   if(!s.alive()||n!==serial)return;
   if(!Array.isArray(d?.requests))throw Error();
   const rows=d.requests;
   ready=true;
   const current=rows.find(waiting)||rows.find(r=>r.rec_code===active);
   if(current)active=current.rec_code;
   if(current||!waiting(shown))renderStatus(current);
   else{ready=false;create.disabled=true;closeDialog();msg.textContent='Actualiza el estado de tu solicitud antes de continuar.';return;}
   renderHistory(rows,d.notifications||[]);
   if(explicit)feedbackText('Estado actualizado');
   if(!preserve&&(!quiet||readError||current?.status==='CREDITED'))msg.textContent='';
   readError=false;
  }catch{
   if(s.alive()&&n===serial){feedbackText('');readError=true;ready=false;create.disabled=true;closeDialog();msg.textContent='No se pudo verificar el estado. Actualiza antes de pagar o volver a solicitar.';}
  }finally{if(n===serial)checking=false;}
 }

 async function openPayment(r){
  if(opening||!s.alive()||!ready||r.status!=='PENDING'||r.rec_code!==shown?.rec_code||dialog?.open)return;
  opening=true;
  try{
   const binance=r.receiver==='BINANCE_PERSONAL',manual=isManual(r);
   let q=null;
   if(!manual){
    if(!deadline||!seconds()){tick();return;}
    if(binance){
     q=await s.ctx.api('rpc/cc393_quote_details','POST',{p_rec_code:r.rec_code});
     if(!q||!(Date.parse(q.expires_at)>Date.now())||Number(q.pen)!==Number(r.requested_pen)||!(Number(q.usdt)>0))throw Error();
     deadline=Math.min(deadline,Date.parse(q.expires_at));
    }
   }
   if(!s.alive()||!ready||shown?.rec_code!==r.rec_code||shown.status!=='PENDING'||(!manual&&!seconds()))return;
   closeDialog();
   const modal=E('dialog','cc183-qr-dialog cc-pay-dialog');dialog=modal;modal.dataset.rec=r.rec_code;
   modal.setAttribute('aria-label',manual?'Solicitud manual':'Detalle de pago');
   const bar=E('header'),close=B('×',closeDialog);
   close.setAttribute('aria-label','Cerrar');
   bar.append(E('h3','',manual?'Solicitud manual':binance?'Binance · USDT':'Lemon / DALE'),close);
   modal.append(bar,E('p','cc-pay-rec',r.rec_code),E('strong','cc-pay-total',manual||!binance?money(r.requested_pen):'Envía exactamente '+q.usdt+' USDT · Recibirás '+money(q.pen)));
   if(manual){
    note(modal,'Tu solicitud está pendiente. Confirma los datos con el administrador y envía el comprobante una sola vez.');
    modal.append(contact(r));
   }else{
    const timer=E('time');timer.setAttribute('role','timer');modal.append(timer);
    if(q){
     note(modal,'Tipo de cambio neto de S/ '+q.net_rate+' por USDT. Incluye coste de '+q.cost_pct+'% y protección de '+q.margin_pct+'%.');
     note(modal,'Pagador esperado · '+q.payer_name+' · '+(q.payer_verified?'Vinculación verificada':'Primera vinculación · revisión ADMIN'));
     note(modal,'Válida hasta '+date(q.expires_at)+' · '+q.source+' · referencia '+date(q.source_at));
    }
    const image=E('img');image.alt='QR de pago';image.src=binance?'assets/qr-binance-personal.png':'assets/qr-dale-gianfranco.svg';
    image.onerror=()=>{image.replaceWith(E('p','','No se pudo cargar el QR. No transfieras hasta verificar los datos.'));};
    modal.append(image);
    note(modal,'Verifica el destinatario y paga una sola vez. Si el pago no se identifica, solicita una revisión.');
    modal.append(B('Volver al seguimiento',closeDialog,true));
   }
   modal.addEventListener('close',()=>{modal.remove();if(dialog===modal)dialog=null;},{once:true});
   document.body.append(modal);if(modal.showModal)modal.showModal();else modal.open=true;tick();
  }catch{if(s.alive())msg.textContent='No se pudo verificar el detalle del pago. No transfieras. Actualiza el estado o solicita revisión.';}
  finally{opening=false;}
 }
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(create.disabled||busy||!ready||waiting(shown)||!form.reportValidity()||!s.alive())return;
  const selected=automatic?selectedMethod:'MANUAL_BANK',input=amount.value;
  const name='cc480-rec:'+s.ctx.uid+':'+selected+':'+Number(input);
  ++serial;checking=false;setBusy(true);msg.textContent='Creando solicitud…';
  try{
   const key=sessionStorage.getItem(name)||crypto.randomUUID();sessionStorage.setItem(name,key);
   const r=selected==='BINANCE_PERSONAL'?await s.edge({action:'binance_quote',request_id:key,usdt:input}):await s.ctx.api('rpc/cc_recharge_create','POST',{p_request:key,p_amount_pen:Number(input),p_receiver:selected});
   if(!s.alive())return;
   if(!/^REC-[0-9]{6,15}$/.test(r?.rec_code)||!r.status||r.receiver&&r.receiver!==selected||!(Number(r.requested_pen??r.amount_pen)>0))throw Error('No se confirmó el REC. Revisa el historial antes de reintentar.');
   sessionStorage.removeItem(name);active=r.rec_code;
   const record={...r,requested_pen:r.requested_pen??r.amount_pen,receiver:selected};
   msg.textContent='';renderStatus(record);
   if(record.status==='PENDING')await openPayment(record);
  }catch(e){
   if(e.code==='QUOTE_EXPIRED')sessionStorage.removeItem(name);
   if(s.alive())msg.textContent=e.code&&e.message?e.message:/nombre|perfil/i.test(e.message)?'Verifica tu nombre y apellido en Mi perfil.':'No se confirmó la solicitud. Revisa tu historial antes de reintentar. No repitas el pago.';
  }finally{
   if(s.alive()){setBusy(false);ready=false;create.disabled=true;await reload(true);}
  }
 });
 function resume(){if(s.alive()&&!document.hidden){tick();void reload(false,true);}}
 const clockTimer=setInterval(()=>{if(s.alive()&&!document.hidden)tick();},1000),timer=setInterval(resume,15000);
 document.addEventListener('visibilitychange',resume);
 clean.push(()=>{clearInterval(clockTimer);clearInterval(timer);document.removeEventListener('visibilitychange',resume);closeDialog();});
 void reload();s.footer();
}

async function mail(s){const box=s.card('Correos de depósitos','Conecta el correo que recibe los avisos de Lemon y Binance. Solo los pagos que superan las verificaciones pueden acreditarse automáticamente.');const msg=note(box,'Consultando conexión…',true),content=E('div');box.append(content);let data,loadSerial=0,consentChecked=false,sendersDraft=null;const refresh=B('↻ Actualizar estado',()=>load());refresh.classList.add('cc321-mail-refresh');box.insertBefore(refresh,content);
 async function load(){const n=++loadSerial;try{const next=await s.edge({action:'oauth_status'});if(next.can_connect)try{next.scheduler=await s.ctx.api('rpc/cc_recharge_schedule_status','POST',{});}catch(_){}if(s.alive()&&n===loadSerial){data=next;paint();}}catch(e){if(s.alive()&&n===loadSerial){const network=/Failed to fetch|NetworkError|Load failed/i.test(String(e?.message||''));msg.textContent=network?'No se pudo comunicar con Supabase. Comprueba que no haya un bloqueador de privacidad o extensión impidiendo la conexión; el servicio de correos no ha conectado Gmail.':(e?.message||'No se pudo consultar el servicio de correos.');}}}
 function paint(){content.replaceChildren();
 const connected=(data.mailboxes||[]).filter(m=>m.status==='CONNECTED');
 const status=E('div','cc321-mail-status');status.style.cssText='padding:12px 14px;border:1px solid rgba(92,201,204,.24);border-radius:12px;background:rgba(28,80,91,.20);margin:12px 0 16px';
 status.append(E('strong','',connected.length?'✓ '+connected.length+' correo(s) conectado(s)':'○ Gmail aún no conectado'));
 status.append(E('p','cc166-subline',connected.length?'Puedes consultar avisos recientes y revisar coincidencias.':'Conecta tu cuenta de Gmail para comenzar a recibir avisos de depósitos.'));content.append(status);
 const connectionActions=E('div','cc321-connect-panel');connectionActions.style.cssText='margin-top:12px';content.append(connectionActions);
 const showConnect=!connected.length;
 const connectionHost=showConnect?connectionActions:E('details','cc321-mail-add-more');
 if(!showConnect){connectionHost.style.cssText='margin-top:12px';const summary=E('summary','','Conectar otro correo');summary.style.cssText='cursor:pointer;color:#91d8d8;font-size:13px;padding:6px 0';connectionHost.append(summary);connectionActions.append(connectionHost);}
 const checkbox=field(connectionHost,'Autorizo la lectura limitada de notificaciones de depósitos.','checkbox','ack');checkbox.checked=consentChecked;checkbox.onchange=()=>{consentChecked=checkbox.checked;};
 const actions=E('div','cc321-actions');actions.style.cssText='display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 6px';connectionHost.append(actions);
 for(const[p,name]of [['google','Conectar Gmail'],['microsoft','Conectar Outlook']]){const configured=!!data.providers?.[p]?.configured;const b=B(name,()=>void connect(p,b,checkbox),p==='google');b.disabled=!data.can_connect||!configured;b.title=!data.can_connect?'Requiere una cuenta ADMIN':!configured?'Faltan las credenciales OAuth de '+(p==='google'?'Google':'Microsoft')+' en Supabase':'Autorizar acceso de solo lectura';actions.append(b);}
 if(data.can_connect&&!data.providers?.google?.configured){const hint=E('p','cc166-subline','Gmail no está configurado en el servidor. Para habilitarlo, configura en Supabase los secretos CC_STREAM_GOOGLE_CLIENT_ID y CC_STREAM_GOOGLE_CLIENT_SECRET con los datos del cliente OAuth de Google Cloud. No compartas aquí el secreto.');hint.style.cssText='margin:10px 0;line-height:1.6;color:#efc78c';content.append(hint);}
 else if(!data.can_connect){const hint=E('p','cc166-subline','Esta cuenta no tiene permisos ADMIN para conectar Gmail.');content.append(hint);}
 msg.textContent=data.can_connect?'': 'Solo ADMIN puede conectar correos de depósitos.';
 const advanced=E('details','cc321-mail-advanced');advanced.style.cssText='margin-top:18px;border-top:1px solid rgba(124,189,201,.19);padding-top:12px';
 const summary=E('summary','','Configuración avanzada y revisión automática');summary.style.cssText='cursor:pointer;color:#91d8d8;font-weight:650;padding:8px 0';advanced.append(summary);content.append(advanced);
 const guide=E('a','cc321-help','Ver requisitos de conexión y seguridad');guide.href='https://www.clancartan.com/recargas-configuracion.html';guide.target='_blank';guide.rel='noopener noreferrer';advanced.append(guide);
 if(data.scheduler){const job=data.scheduler;const state=({WAITING_FOR_MAILBOX:'Esperando un correo autorizado',WAITING_FOR_SENDERS:'Faltan remitentes autorizados',RUNNING:'Revisando avisos',SUCCESS:'Última revisión completada',ERROR:'La revisión requiere atención',PAUSED:'Revisión pausada',WAITING:'Esperando próximo turno'})[job.status]||'Esperando próximo turno';note(advanced,'Revisión automática · '+state+'. Solo las coincidencias autorizadas pueden acreditar saldo.');if(job.last_completed_at)note(advanced,'Última revisión de correo · '+date(job.last_completed_at)+' · '+(job.examined||0)+' examinados · '+(job.failed||0)+' con error');if(job.last_tick_at)note(advanced,'Última comprobación del programador: '+date(job.last_tick_at));advanced.append(B(job.enabled?'Pausar revisión automática':'Activar revisión automática',async()=>{try{await s.ctx.api('rpc/cc_recharge_schedule_config','POST',{p_enabled:!job.enabled});if(s.alive())await load();}catch(e){if(s.alive())msg.textContent=e.message;}}));}
 if(data.can_connect){const f=E('form','cc321-form'),senders=field(f,'Remitentes exactos autorizados · separados por comas','text','senders',sendersDraft??(data.allowed_senders||[]).join(', '));senders.oninput=()=>{sendersDraft=senders.value;};senders.maxLength=2000;const save=E('button','cc166-secondary','Guardar remitentes');save.type='submit';f.append(save);advanced.append(f);f.onsubmit=async e=>{e.preventDefault();if(save.disabled)return;save.disabled=true;try{await s.rpc('save_senders',{senders:senders.value.split(',').map(x=>x.trim().toLowerCase()).filter(Boolean)});if(s.alive()){sendersDraft=null;await load();if(s.alive())msg.textContent='Remitentes guardados. Estos datos no validan pagos.';}}catch(e){if(s.alive())msg.textContent=e.message;}finally{if(s.alive())save.disabled=false;}};}
 for(const m of data.mailboxes||[]){const row=E('article','cc321-record');row.append(E('strong','',m.email_address),E('p','',(m.provider==='google'?'Gmail':'Outlook')+' · '+label(m.status)),E('small','',m.last_scan_at?'Última consulta: '+date(m.last_scan_at):'Sin consulta registrada'));
 if(m.status==='CONNECTED'&&data.can_connect)row.append(B('Consultar avisos recientes',async()=>{try{const d=await s.edge({action:'scan_deposits',connection_id:m.id});if(s.alive()){await load();if(s.alive())msg.textContent=d.detected+' avisos procesados. '+(d.notice||'Revisa el estado de las solicitudes y sus movimientos.')+(d.has_more?' Hay otra página de mensajes.':'');}}catch(e){if(s.alive())msg.textContent=e.message;}}));
 if(m.status!=='DISCONNECTED')row.append(B('Desconectar',async()=>{if(!confirm('¿Desconectar el buzón de notificaciones?'))return;try{await s.edge({action:'oauth_disconnect',connection_id:m.id});if(s.alive())await load();}catch(e){if(s.alive())msg.textContent=e.message;}}));content.append(row);}
 
 }
 async function connect(provider,b,ack){if(!ack.checked){msg.textContent='Lee y acepta el alcance de lectura antes de conectar.';ack.focus();return;}const popup=window.open('about:blank','cc321OAuth','popup,width=560,height=720');b.disabled=true;let listener=null,poll=null;const finish=()=>{if(listener)window.removeEventListener('message',listener);clearInterval(poll);if(s.alive())b.disabled=false;};clean.push(()=>{finish();popup?.close();});try{const d=await s.edge({action:'oauth_start',provider,notification_mailbox:true}),url=new URL(d.authorization_url);if(url.protocol!=='https:'||!['accounts.google.com','login.microsoftonline.com'].includes(url.hostname))throw Error('Autorización no válida');if(!s.alive()){popup?.close();return;}listener=e=>{if(e.origin!==new URL(s.ctx.root).origin||e.source!==popup||e.data?.type!=='cc321-mail-result')return;finish();if(s.alive()){msg.textContent=e.data.ok?'Correo conectado.':'Autorización no completada.';void load();}};window.addEventListener('message',listener);if(popup){popup.location.href=url.href;poll=setInterval(()=>{if(popup.closed){finish();if(s.alive())void load();}},1000);}else location.assign(url.href);}catch(e){finish();popup?.close();if(s.alive())msg.textContent=e.message;}}
 void load();s.footer();}
const canonical=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const unlinked=e=>!e.linked_rec_id&&['UNIDENTIFIED','IN_REVIEW'].includes(e.status);
function conflicts(e,r,reference){
 if(!e)return '';
 if(!unlinked(e))return 'Este aviso ya fue atendido.';
 if(!e.sender_authenticated)return 'El remitente del aviso no está autenticado.';
 if(e.rec_hint&&e.rec_hint!==r.rec_code)return 'El REC del aviso corresponde a otra solicitud.';
 if(e.amount_hint!=null&&e.currency_hint==='PEN'&&Number(e.amount_hint)!==Number(r.requested_pen))return 'El importe del aviso no coincide con el REC.';
 if(e.currency_hint&&e.currency_hint!=='PEN')return 'El aviso corresponde a otra moneda.';
 if(e.provider_hint==='BINANCE'&&r.receiver!=='BINANCE_PERSONAL')return 'El aviso de Binance requiere su propia solicitud.';
 if(e.transaction_hint&&canonical(e.transaction_hint)!==canonical(reference))return 'La referencia del aviso y la del comprobante son distintas.';
 return '';
}
function noticeQueue(host,data,ignore){
 const events=data.events||[],pending=events.filter(unlinked);
 const refs=new Map(),used=new Set();
 for(const e of events){
  const id=canonical(e.transaction_hint);if(!id)continue;
  refs.set(id,(refs.get(id)||0)+1);if(e.linked_rec_id)used.add(id);
 }
 for(const r of data.requests||[])if(r.provider_reference)used.add(canonical(r.provider_reference));
 const repeated=e=>{const id=canonical(e.transaction_hint);return !!id&&(used.has(id)||refs.get(id)>1);};
 const inbox=E('details','cc-pay-inbox'),header=E('summary'),badge=E('span','',pending.length);
 header.append(E('strong','','Depósitos sin identificar'),badge);
 inbox.append(header);host.append(inbox);
 note(inbox,'Últimos 200 avisos de todos los medios, sin los filtros de solicitudes. Verifica el ingreso en el banco antes de aprobar.');
 const controls=E('div','cc-pay-filters'),list=E('div'),buttons=[];
 const search=field(controls,'Buscar aviso','search','notice');search.placeholder='Referencia, REC o asunto';
 inbox.append(controls,list);
 let selected='';
 const filters=[['','Todos'],['LEMON','Lemon'],['BINANCE','Binance'],['duplicate','Posibles duplicados']];
 const matches=(e,key)=>key==='duplicate'?repeated(e):!key||e.provider_hint===key;
 for(const [id,title] of filters){
  const b=B(title+' ('+pending.filter(e=>matches(e,id)).length+')',()=>{selected=id;draw();});
  controls.append(b);buttons.push([id,b]);
 }
 const cards=pending.map(e=>{
  const row=E('article','cc321-record');
  row.append(E('strong','',(e.provider_hint||'Otro medio')+' · '+(e.amount_hint?e.amount_hint+' '+(e.currency_hint||''):'Sin importe')),E('p','',label(e.status)+' · '+date(e.received_at)));
  if(repeated(e))row.append(E('strong','cc-pay-warning','Posible duplicado · verifica la referencia antes de acreditar'));
  note(row,e.sender_authenticated?'Remitente autenticado · pago sin verificar':'Remitente sin autenticar');
  if(e.rec_hint||e.transaction_hint)note(row,[e.rec_hint,e.transaction_hint].filter(Boolean).join(' · '));
  const details=E('details','cc321-details');details.append(E('summary','','Ver origen del aviso'),E('p','',e.sender||''),E('p','',e.subject||''));
  const b=B('Descartar aviso',()=>{const reason=prompt('Motivo de descarte');if(reason?.trim().length>=3)return ignore(b,{event_id:e.id,reason:reason.trim()});});
  details.append(b);row.append(details);
  return {row,e,keywords:[e.sender,e.subject,e.transaction_hint,e.rec_hint,e.amount_hint].join(' ').toLowerCase()};
 });
 function draw(){
  const query=search.value.trim().toLowerCase();
  for(const [id,b] of buttons)b.setAttribute('aria-pressed',String(id===selected));
  list.replaceChildren(...cards.filter(c=>matches(c.e,selected)&&c.keywords.includes(query)).map(c=>c.row));
  if(!list.children.length)note(list,pending.length?'Ningún aviso coincide con esta búsqueda.':'No hay avisos pendientes entre los últimos 200.');
 }
 search.oninput=draw;draw();
}

async function admin(s){const box=s.card('Control de recargas CLAN CARTAN','Comprueba el ingreso real por una fuente autorizada. Los correos y capturas son indicios, no confirmaciones. El usuario del REC nunca se cambia.');const filters=E('form','cc321-form');box.append(filters);const from=field(filters,'Desde','date','from',new Date(Date.now()-30*86400000).toLocaleDateString('en-CA',{timeZone:'America/Lima'})),to=field(filters,'Hasta · incluido','date','to',new Date().toLocaleDateString('en-CA',{timeZone:'America/Lima'})),user=field(filters,'Usuario · código CLAN','text','user'),amount=field(filters,'Importe exacto · S/','number','amount');from.required=to.required=true;user.maxLength=24;amount.min=0.01;amount.step='0.01';const state=select(filters,'Estado','status',[['','Todos'],...['PENDING','VERIFYING','CLARIFICATION','CREDITED','REJECTED','REVERSAL_PENDING','REVERSED'].map(k=>[k,label(k)])]),provider=select(filters,'Medio','provider',[['','Todos'],['MANUAL_BANK',label('MANUAL_BANK')],['LEMON_DALE',label('LEMON_DALE')],['BINANCE_PERSONAL',label('BINANCE_PERSONAL')],['BINANCE_MERCHANT',label('BINANCE_MERCHANT')]]);const submit=E('button','cc166-primary','Consultar recargas');submit.type='submit';filters.append(submit);const message=note(box,'',true),list=E('div');box.append(list);let serial=0,busy=false,activeRequest=0;

 filters.onsubmit=e=>{e.preventDefault();if(!busy)void load();};filters.addEventListener('input',()=>{serial++;list.replaceChildren();message.textContent='Los filtros cambiaron. Pulsa Consultar recargas para ver resultados actualizados.';busy=false;submit.disabled=false;});
 async function load(){if(!filters.checkValidity()){filters.reportValidity();return;}if(from.value>to.value){list.replaceChildren();message.textContent='La fecha Desde debe ser anterior o igual a Hasta.';return;}const n=++serial;activeRequest=n;busy=true;submit.disabled=true;message.textContent='Consultando registros…';try{const until=new Date(to.value+'T00:00:00-05:00');until.setUTCDate(until.getUTCDate()+1);const data=await s.rpc('overview',{from:new Date(from.value+'T00:00:00-05:00').toISOString(),to:until.toISOString(),user:user.value.trim(),amount_pen:amount.value||null,status:state.value,provider:provider.value});if(!s.alive()||n!==serial)return;paint(data);message.textContent=(data.requests||[]).length+' solicitudes en el rango. Actualiza antes de tomar una decisión.';}catch(e){if(s.alive()&&n===serial)message.textContent=e.message||'No se pudo consultar.';}finally{if(activeRequest===n){activeRequest=0;busy=false;if(s.alive())submit.disabled=false;}}}
 function details(parent,title){const d=E('details','cc321-details');d.append(E('summary','',title));parent.append(d);return d;}
 async function act(button,action,payload){if(button.disabled||!s.alive())return;button.disabled=true;try{
  const result=action==='binance_receipt'?await s.ctx.api('rpc/cc393_manual_binance_credit','POST',payload):await s.rpc(action,payload);
  if(!s.alive())return;
  const repeat=result?.already_processed||['ALREADY_CREDITED','ALREADY_HANDLED','DUPLICATE_RECEIPT'].includes(result?.status);
  await load();
  if(s.alive()&&repeat)message.textContent='Esta recarga ya se procesó. No se agregó otro abono.';
 }catch(e){
  if(!s.alive())return;
  const duplicate=/duplicate|unique|23505|ya (se )?(us[oó]|utiliz|acredit|vincul|registr)|duplicad|referencia.*usada/i.test(e.message);
  const problem=duplicate?'Posible duplicado. Comprueba la referencia en Movimientos antes de continuar.':e.message||'La operación no fue confirmada.';
  message.textContent=problem;
  const local=button.closest('form')?.querySelector('.cc-pay-warning');if(local)local.textContent=problem;
 }finally{if(s.alive())button.disabled=false;}}
 function paint(data){list.replaceChildren();noticeQueue(list,data,(b,p)=>act(b,'ignore_notice',p));const rows=data.requests||[];if(!rows.length)note(list,'No hay solicitudes con estos filtros.');for(const r of rows){const item=E('article','cc321-record');item.append(E('h3','',r.rec_code+' · '+label(r.status)),E('p','',(r.clan||'CLAN pendiente')+' · '+(r.full_name||'')+' · '+money(r.requested_pen)),E('p','',label(r.receiver)+' · '+r.payment_currency+' · '+date(r.created_at)));if(r.provider_reference)note(item,'Referencia confirmada: '+r.provider_reference);if(r.credit_id)note(item,'Movimiento de billetera asociado: '+r.credit_id);if(r.credited_at)note(item,'Acreditación: '+date(r.credited_at));
 if(['PENDING','VERIFYING','CLARIFICATION'].includes(r.status)){const review=details(item,'Revisar comprobación del ingreso');note(review,'El comprobante se coordina por WhatsApp. Antes de aprobar, abre tu cuenta receptora y coteja la transacción real. No apruebes por importe y hora solamente.');const f=E('form','cc321-form');review.append(f);const quoted=r.receiver==='BINANCE_PERSONAL'&&r.payment_currency==='USDT'&&r.mode==='AUTOMATIC';const tx=field(f,'Referencia bancaria o del proveedor · única','text','tx'),bank=field(f,'Banco o medio receptor verificado','text','bank'),reason=field(f,'Evidencia y observaciones de la conciliación','text','reason'),event=select(f,'Aviso de correo relacionado · opcional, no confirma pago','event',[['','Sin aviso'],...(data.events||[]).filter(e=>unlinked(e)&&e.sender_authenticated).map(e=>[e.id,(e.provider_hint||'Correo')+' · '+date(e.received_at)+' · '+e.subject])]),check=field(f,'Comprobé que el dinero realmente ingresó y corresponde a este titular.','checkbox','confirmed');tx.required=bank.required=reason.required=check.required=true;tx.minLength=8;tx.maxLength=120;bank.maxLength=64;reason.minLength=3;reason.maxLength=300;const warning=note(f,'',true);warning.classList.add('cc-pay-warning');
 function validateEvidence(){
  if(quoted)return true;
  const key=canonical(tx.value);
  const duplicate=!!key&&(rows.some(other=>canonical(other.provider_reference)===key)||(data.events||[]).some(e=>e.linked_rec_id&&canonical(e.transaction_hint)===key));
  const selected=(data.events||[]).find(e=>e.id===event.value);
  const problem=duplicate?'Referencia ya utilizada. No vuelvas a acreditar este pago.':conflicts(selected,r,tx.value);
  warning.textContent=problem;tx.setCustomValidity(problem);return !problem;
 }
 tx.addEventListener('input',validateEvidence);event.addEventListener('change',validateEvidence);
 let bind=null;if(quoted){event.replaceChildren();tx.required=bank.required=false;tx.closest('label').hidden=bank.closest('label').hidden=true;event.required=true;reason.minLength=8;bind=field(f,'Vinculé personalmente este pagador Binance con el titular CLAN; recordar para futuras recargas automáticas.','checkbox','bind');note(f,'Se registra la fecha y hora UTC del pago original. Una coincidencia ambigua requiere comprobar personalmente el titular. No escribas un ID de operación inventado.');void s.ctx.api('rpc/cc393_quote_details','POST',{p_rec_code:r.rec_code}).then(q=>{if(!s.alive()||!q)return;event.replaceChildren();const empty=E('option','','Selecciona el aviso autenticado');empty.value='';event.append(empty);for(const e of q.review_receipts||[]){const o=E('option','',e.payer_name+' · '+e.usdt+' USDT · '+e.paid_at+' · '+e.reason);o.value=e.event_id;event.append(o);}}).catch(()=>{if(s.alive())message.textContent='No se pudieron cargar los avisos autenticados. Actualiza antes de aprobar.';});}const approve=E('button','cc166-primary','Aprobar y acreditar una sola vez');approve.type='submit';f.append(approve);f.onsubmit=e=>{e.preventDefault();if(approve.disabled||!validateEvidence())return;if(!check.checked){message.textContent='Comprueba el ingreso real antes de aprobar.';return;}if(!confirm('¿Acreditar '+money(r.requested_pen)+' exclusivamente al titular de '+r.rec_code+' después de comprobar el ingreso real?'))return;if(quoted){void act(approve,'binance_receipt',{p_rec_code:r.rec_code,p_event:event.value,p_confirmed:true,p_reason:reason.value.trim(),p_bind:!!bind?.checked});return;}void act(approve,'approve',{rec_code:r.rec_code,transaction_reference:tx.value.trim(),source_bank:bank.value.trim(),reason:reason.value.trim(),confirmed_received:true,event_id:event.value||null});};
 const reject=B('Rechazar',()=>{const reason=prompt('Motivo del rechazo:');if(reason?.trim().length>=3)void act(reject,'reject',{rec_code:r.rec_code,reason:reason.trim()});});review.append(reject);const clarify=B('Solicitar aclaración',()=>{const reason=prompt('Aclaración que verá el usuario en su billetera:');if(reason?.trim().length>=3)void act(clarify,'clarify',{rec_code:r.rec_code,reason:reason.trim()});});review.append(clarify);
 }else if(r.status==='CREDITED'){const reverse=details(item,'Registrar anulación real de la recarga');const f=E('form','cc321-form');reverse.append(f);const bankRef=field(f,'Referencia de la anulación bancaria','text','reference'),reason=field(f,'Motivo y evidencia','text','reason'),check=field(f,'Confirmé la anulación real; conservaré el recibo original y su historial.','checkbox','confirmed');bankRef.required=reason.required=check.required=true;bankRef.minLength=8;reason.minLength=3;const b=E('button','cc166-secondary','Registrar reversión');b.type='submit';f.append(b);let key=null;f.onsubmit=e=>{e.preventDefault();if(!check.checked||!confirm('¿Registrar la reversión de '+r.rec_code+'? Si ya se gastó el saldo, quedará una recuperación pendiente.'))return;key=key||crypto.randomUUID();void act(b,'reverse',{rec_code:r.rec_code,request_id:key,bank_reference:bankRef.value.trim(),reason:reason.value.trim(),confirmed_reversed:true});};}
 list.append(item);}
 const reversals=details(list,'Reversiones');for(const r of data.reversals||[])note(reversals,r.rec_code+' · '+money(r.amount_pen)+' · recuperado '+money(r.recovered_pen)+' · '+r.reason);if(!data.reversals?.length)note(reversals,'Sin reversiones.');
 const audit=details(list,'Registro de auditoría');for(const a of(data.audit||[]).slice(0,150))note(audit,date(a.created_at)+' · '+(a.rec_code||'Configuración')+' · '+a.action+' · '+JSON.stringify(a.details));
 }
 void load();s.footer();}
window.cc321Render=(page,view,ctx)=>{if(!['manual','automatic','recharges','recharge-mail'].includes(view))return false;const s=scope(page,ctx);if(view==='manual'||view==='automatic')wallet(s,view==='automatic');else if(view==='recharge-mail')void mail(s);else if(ctx.admin)void admin(s);else{s.card('Acceso restringido','Solo ADMIN puede controlar recargas.');s.footer();}return true;};
new MutationObserver(()=>{if(current&&(!current.isConnected||current.closest('[hidden]'))){current.replaceChildren();clear();}}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});document.addEventListener('cc192-session-ended',clear);document.dispatchEvent(new Event('cc321-ready'));
})();
