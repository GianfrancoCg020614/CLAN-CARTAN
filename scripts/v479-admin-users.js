/* CLAN CARTAN · administración de usuarios y directorio de contactos. */
(() => {
'use strict';
const paths={
 shield:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5z M8.5 11.5l2.5 2.5 5-5',
 valid:'M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0 M8 12l2.5 2.5 5.5-5.5',
 expired:'M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0 M12 7.5v5 M12 16h.01',
 filter:'M3 7h5m4 0h9M3 17h9m4 0h5M8 4h4v6H8zM12 14h4v6h-4z',
 users:'M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M8.5 3a4 4 0 1 0 .01 8 4 4 0 0 0-.01-8 M16 4a4 4 0 0 1 0 7.5 M18 15a5 5 0 0 1 4 5v1',
 phone:'M6 4h3l2 5-2 2q1 3 5 4l2-2 5 2v3q0 3-4 3C10 20 4 14 3 7q0-3 3-3',
 whatsapp:'M4.1 17.2 3 21l4.1-1.1A9.3 9.3 0 1 0 4.1 17.2 M8.3 7.6q.5-.4 1 0l1.2 2.5-.9 1.1q1 2.2 3.5 3.2l1-1.2 2.6 1.2q.3 2.4-2.5 2.4-5.6-1.5-7-7.1 0-1.4 1.1-2.1',
 wallet:'M20 8V6H5a2 2 0 1 1 0-4h12v4 M3 4v15a2 2 0 0 0 2 2h15v-5 M21 10h-5a3 3 0 1 0 0 6h5z M16 13h.1',
 edit:'m15 5 4 4 M4 20l4-1L21 6l-4-4L4 15z M12 20h9',
 trash:'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
 plus:'M5 12h14 M12 5v14',close:'m6 6 12 12M6 18 18 6',
 check:'M4 12l5 5L20 6',calendar:'M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4',
 next:'m9 6 6 6-6 6',prev:'m15 6-6 6 6 6',search:'M17 17l5 5 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0',
 copy:'M9 9h12v12H9z M15 5V3H3v12h2',refresh:'M20 10a8 8 0 1 0-1 7 M20 4v6h-6',
 clock:'M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0 M12 7v5l3 2',
 info:'M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0 M12 11v5 M12 7.8v.2',
 dots:'M12 5h.1 M12 12h.1 M12 19h.1'
};
function icon(name){
 const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
 s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('fill','none');
 p.setAttribute('d',paths[name]);p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width',name==='dots'?3.6:1.8);
 p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');s.append(p);return s;
}
function el(tag,cls,label){
 const node=document.createElement(tag);if(cls)node.className='u-'+cls;
 if(label!==undefined)node.textContent=String(label);return node;
}
function btn(label,fn,cls='action',glyph='',onlyIcon=false){
 const b=el('button',cls);b.type='button';if(glyph)b.append(icon(glyph));
 if(onlyIcon){b.title=label;b.setAttribute('aria-label',label);}else if(label)b.append(label);
 b.onclick=fn;return b;
}
const api=(name,body)=>window.cc80.api('rpc/'+name,'POST',body);
const session=()=>window.CC_V53_SESSION;
const title=p=>p.registry_alias||p.display_name||p.email||p.registry_code||'Usuario';
const money=n=>n==null||!Number.isFinite(Number(n))?'—':'S/ '+Number(n).toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2});
const date=d=>Number.isFinite(Date.parse(d))?new Date(d).toLocaleDateString('es-PE',{day:'numeric',month:'short',year:'numeric',timeZone:'America/Lima'}):'Sin fecha';
const services={STREAM_BULLS:'Stream Bull’s',COBRA_YA:'Cobra Ya',MI_COCHERA:'Mi Cochera',MI_ALQUILER:'Mi Alquiler'};
const labels={all:'Todos',active:'Vigentes',soon:'Por vencer',expired:'Vencidos',blocked:'Bloqueados',inactive:'Sin activar',admin:'Admin'};
const statusNames={active:'Vigente',soon:'Por vencer',expired:'Vencido',blocked:'Bloqueado',inactive:'Sin activar',admin:'Administrador'};
function avatar(p){
 const a=el('span','avatar',Array.from(title(p).trim())[0]?.toUpperCase()||'C');
 a.dataset.tint=Array.from(p.user_id).reduce((n,c)=>(n*31+c.codePointAt(0))%7,0);a.setAttribute('aria-hidden','true');return a;
}
function metric(label,value,kind){
 const wrap=el('div','metric');wrap.dataset.kind=kind;
 wrap.append(el('span','cap',label),el('strong','value',money(value)));return wrap;
}
function whatsapp(p){
 const digits=String(p.phone||'').replace(/\D/g,'');
 if(!/^[1-9]\d{7,14}$/.test(digits)){
  const b=btn('Sin celular registrado',null,'wa','whatsapp',true);b.disabled=true;return b;
 }
 const a=el('a','wa');a.href='https://wa.me/'+digits;a.target='_blank';a.rel='noopener noreferrer';
 a.title='WhatsApp · '+title(p);a.setAttribute('aria-label',a.title);a.append(icon('whatsapp'));return a;
}
function input(parent,caption,type='text',value=''){
 const label=el('label','field'),i=el('input','input');
 i.type=type;i.value=value;i.autocomplete='off';label.append(el('span','cap',caption),i);parent.append(label);return i;
}
function status(parent){
 const msg=el('p','message');msg.setAttribute('role','status');msg.setAttribute('aria-live','polite');parent.append(msg);return msg;
}
function expiration(p,now){
 const rows=(p.business_access||[]).filter(x=>x.active_until&&Number.isFinite(Date.parse(x.active_until)));
 const live=rows.filter(x=>x.status==='ACTIVE').sort((a,b)=>Date.parse(a.active_until)-Date.parse(b.active_until));
 const expired=rows.filter(x=>x.status==='EXPIRED').sort((a,b)=>Date.parse(b.active_until)-Date.parse(a.active_until));
 const row=live[0]||expired[0],line=el('div','due'),state=p.state;
 let caption=statusNames[state];
 if(row&&['expired','soon','active'].includes(state)){
  const days=Math.ceil((Date.parse(row.active_until)-now)/86400000);
  const when=state==='expired'?'Venció':state==='soon'?(days<=1?'Vence en 24 h o menos':'Vence en '+days+' días'):'Vigente';
  caption=(services[row.service]||row.service)+' · '+when+' · '+date(row.funding==='COURTESY'?new Date(Date.parse(row.active_until)-1):row.active_until);
 }
 if(state==='active'&&!live.length)caption='Vigente · sin vencimiento';
 line.append(icon(state==='blocked'?'lock':state==='active'?'check':'clock'),el('span','due-text',caption));
 line.title=rows.map(r=>(services[r.service]||r.service)+' · '+date(r.active_until)).join('\n');
 return line;
}
function identity(p){
 const wrap=el('div','person'),info=el('div','nameblock');
 const name=el('strong','name',title(p));name.title=title(p);
 const email=el('span','sub',p.email||'Sin correo');email.title=p.email||'';
 info.append(name,email);wrap.append(avatar(p),info);return wrap;
}
function newDialog(titleText,p,alive){
 const d=el('dialog','modal'),head=el('header','modal-head'),body=el('div','modal-body');
 d.classList.add('cc479');d.setAttribute('aria-label',titleText);
 const close=btn('Cerrar',()=>d.close(),'close','close',true);
 head.append(el('h2','modal-title',titleText),close);body.append(identity(p));d.append(head,body);
 const destroy=()=>{if(d.open)d.close();d.remove();observer.disconnect();};
 const observer=new MutationObserver(()=>{if(!alive())destroy();});
 observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
 d.addEventListener('cancel',e=>{if(close.disabled)e.preventDefault()});
 d.addEventListener('close',destroy,{once:true});
 document.body.append(d);d.showModal();
 return {d,body,active:()=>alive()&&d.open&&d.isConnected,lock:v=>{close.disabled=v;}};
}
function formControls(dialog,submitText,operation,danger=false){
 const {body,active,lock}=dialog;
 const form=el('form','form'),msg=status(form),submit=btn(submitText,null,danger?'danger':'submit');
 submit.type='submit';form.append(submit);body.append(form);
 let busy=false;
 form.onsubmit=async e=>{
  e.preventDefault();if(busy||submit.disabled||!active()||!form.reportValidity())return;
  const caption=submit.textContent;
  busy=true;lock(true);msg.textContent='';submit.textContent='Procesando…';
  const controls=[...form.elements].filter(c=>!c.disabled);
  controls.forEach(c=>c.disabled=true);
  try{await operation();}
  catch(err){if(active())msg.textContent=err.message||'No se pudo confirmar el cambio.';}
  finally{busy=false;lock(false);controls.forEach(c=>c.disabled=false);submit.textContent=caption;}
 };
 const fields=el('div','fields');form.prepend(fields);return {fields,submit,msg};
}
function credits(p,alive,done){
 const dialog=newDialog('Recargar créditos',p,alive);
 const {body,active,d}=dialog;
 const totals=el('div','totals');
 const current=metric('Saldo actual',p.available_pen,'balance'),delta=metric('Recarga',0,'added'),after=metric('Nuevo saldo',p.available_pen,'result');
 for(const [m,i] of [[current,'wallet'],[delta,'plus'],[after,'check']])m.prepend(icon(i));
 totals.append(current,delta,after);body.append(totals);
 const {fields,submit,msg}=formControls(dialog,'Confirmar recarga',async()=>{
  const value=cents(),gift=method.value==='gift';
  if(!valid(value))return;
  if(!gift&&title(p).trim().length<5)throw Error('Para registrar el pago, completa primero el nombre del cliente en Editar usuario.');
  const purpose=gift?'bono promocional':'saldo real';
  if(!confirm('¿Confirmas '+money(value/100)+' de '+purpose+' para '+title(p)+' ('+(p.registry_code||p.email)+')?'))return;
  // Reuse an unresolved operation on retry. Never retain a bank reference or contact details in storage.
  const key=['cc479',session().userId,p.user_id,method.value,value].join('/');
  let request;
  try{request=sessionStorage.getItem(key)||crypto.randomUUID();sessionStorage.setItem(key,request);}
  catch{throw Error('Necesitas habilitar el almacenamiento de esta pestaña para evitar duplicados.');}
  const result=await api('cc479_admin_credit',{p_target:p.user_id,p_amount:value/100,p_request:request,
    p_method:method.value,p_reference:reference.value.trim(),p_confirmed:ack.checked});
  if(!result?.confirmed||result.request_id!==request||result.method!==method.value||Number(result.amount_pen)!==value/100)
   throw Error('Revisa el historial antes de reintentar. Falta la confirmación del servidor.');
  sessionStorage.removeItem(key);
  if(active()){
   d.close();done((result.already_processed?'Operación ya registrada':'Operación confirmada')+' · '+title(p)+' · '+
     (gift?'Bono disponible '+money(result.bonus_pen):'Saldo disponible '+money(result.available_pen)));
  }
 });
 const amount=input(fields,'Monto','text');amount.inputMode='decimal';amount.placeholder='0.00';amount.required=true;
 amount.maxLength=7;amount.parentNode.classList.add('u-amount');
 const currency=el('span','currency','S/');currency.setAttribute('aria-hidden','true');amount.before(currency);
 const label=el('label','field'),method=el('select','input');
 label.append(el('span','cap','Método de pago'),method);fields.append(label);
 for(const [name,value] of [['Selecciona un método',''],['Lemon','lemon'],['Transferencia','transfer'],['Regalo / cortesía','gift']])method.add(new Option(name,value));
 method.required=true;
 const note=el('p','hint');fields.append(note);
 const reference=input(fields,'Referencia bancaria única');reference.required=true;
 const check=el('label','agreement'),ack=el('input'),ackText=el('span');ack.type='checkbox';ack.required=true;
 check.append(ack,ackText);fields.append(check);
 function cents(){
  const v=amount.value.trim().replace(',','.');
  return /^\d{1,4}(\.\d{1,2})?$/.test(v)?Math.round(Number(v)*100):0;
 }
 function valid(n){
  return method.value&&n>=(method.value==='gift'?1:500)&&n<=100000&&ack.checked&&
   reference.value.trim().length>=reference.minLength&&reference.value.trim().length<=reference.maxLength;
 }
 function sync(){
  const gift=method.value==='gift',n=cents(),balance=Number(gift?p.bonus_pen:p.available_pen);
  current.querySelector('.u-cap').textContent=gift?'Bono actual':'Saldo actual';
  current.querySelector('strong').textContent=money(balance);
  delta.querySelector('.u-cap').textContent=gift?'Regalo':'Recarga';delta.querySelector('strong').textContent=money(n/100);
  after.querySelector('.u-cap').textContent=gift?'Nuevo bono':'Nuevo saldo';
  after.querySelector('strong').textContent=money(balance+Math.max(0,n/100-(gift?0:Number(p.uncovered_pen||0))));
  note.textContent=gift?'Bono de S/ 0.01 a S/ 1,000 para Cobra Ya, Mi Cochera y Mi Alquiler. No aumenta el saldo real.':
    'De S/ 5 a S/ 1,000. El saldo final se verifica al confirmar.'+(p.uncovered_pen>0?' Primero se cubren '+money(p.uncovered_pen)+' pendientes.':'');
  reference.parentNode.hidden=check.hidden=!method.value;
  reference.parentNode.firstChild.textContent=gift?'Motivo de la cortesía':'Referencia bancaria única';
  reference.placeholder=gift?'Motivo del regalo, mínimo 5 caracteres':'N.º de operación, mínimo 8 caracteres';reference.minLength=gift?5:8;reference.maxLength=gift?180:120;
  ackText.textContent=gift?'Confirmo que otorgo un bono promocional.':'Verifiqué el ingreso real en mi cuenta.';
  submit.textContent=gift?'Confirmar bono':'Confirmar recarga';submit.disabled=!valid(n);
 }
 method.onchange=()=>{reference.value='';ack.checked=false;msg.textContent='';sync();};
 amount.oninput=reference.oninput=()=>{ack.checked=false;sync();};ack.onchange=sync;
 sync();amount.focus();
}
function editUser(p,alive,done){
 const dialog=newDialog('Editar usuario',p,alive);
 const {fields}=formControls(dialog,'Guardar cambios',async()=>{
  const tel=phone.value.trim().replace(/[\s()-]/g,'');
  if(tel&&!/^\+[1-9]\d{7,14}$/.test(tel))throw Error('Incluye el prefijo internacional, por ejemplo +51.');
  const ok=await api('cc479_admin_contact',{p_target:p.user_id,p_action:'edit',p_name:name.value.trim(),p_phone:tel||null,p_version:p.details_version||null});
  if(ok!==true)throw Error('No se confirmó la edición.');
  if(dialog.active()){dialog.d.close();done('Datos del usuario actualizados.');}
 });
 const name=input(fields,'Nombre del usuario','text',title(p));name.minLength=2;name.maxLength=80;name.required=true;
 const phone=input(fields,'Número de WhatsApp','tel',p.phone||'');phone.placeholder='+51 999 999 999';phone.maxLength=23;
 const summary=el('div','totals');
 summary.append(metric('Saldo real',p.available_pen,'balance'),metric('Compras',p.purchases_pen,'added'),metric('Bono',p.bonus_pen,'result'));
 fields.append(summary,el('p','hint','Registro '+(p.registry_code||'CLAN')+' · '+date(p.registered_at)+'. El correo y el inicio de sesión se conservan.'));
 name.focus();
}
function confirmAction(p,action,alive,done){
 const [caption,explain,success]={
  remove:['Eliminar del directorio','Se quitará de los contactos. Su cuenta, saldo y operaciones se conservan. Puedes restaurarlo en Eliminados.','Contacto eliminado del directorio.'],
  restore:['Restaurar contacto','Volverá a aparecer en el directorio de clientes.','Contacto restaurado.'],
  block:['Bloquear usuario','Se impedirá que vuelva a iniciar sesión. La sesión actual puede seguir activa hasta que venza su autorización. Se conservan sus datos y saldo.','Acceso bloqueado.'],
  unblock:['Desbloquear usuario','Este usuario podrá volver a iniciar sesión.','Acceso desbloqueado.']
 }[action];
 const dialog=newDialog(caption,p,alive);
 dialog.body.append(el('p','explain',explain));
 formControls(dialog,caption,async()=>{
  if(['block','unblock'].includes(action)){
   const s=session();
   const response=await fetch(s.root+'/functions/v1/cc-admin-user-access',{method:'POST',
    headers:{apikey:s.key,Authorization:'Bearer '+s.jwt,'Content-Type':'application/json'},
    body:JSON.stringify({target:p.user_id,action})});
   const result=await response.json().catch(()=>({}));
   if(!response.ok||result.confirmed!==true||result.blocked!==(action==='block'))throw Error('No se confirmó el cambio de acceso. Actualiza la ficha antes de reintentar.');
  }else if(await api('cc479_admin_contact',{p_target:p.user_id,p_action:action})!==true)throw Error('No se confirmó el cambio de contacto.');
  if(dialog.active()){dialog.d.close();done(success);}
 },action==='block'||action==='remove');
}
window.cc479AdminDirectory=function(page,renderRow,authorized){
 const login=session();if(!login?.jwt)return;
 const root=el('section','directory');root.classList.add('cc479');page.append(root);
 const panel=page.closest('#cc166-panel');
 const control=panel?.hasAttribute('data-catalog');
 const alive=()=>root.isConnected&&!panel?.hidden&&session()===login&&!!login.jwt;
 const allowed=()=>alive()&&authorized();
 let mode='users',filter='all',number=0,seq=0,timer,last=null;
 const heading=el('div','heading'),intro=el('div','intro'),mark=el('span','mark'),headingTitle=el('div');
 mark.append(icon('users'));headingTitle.append(el('span','kicker','Gestión de usuarios'));
 const titleNode=el('h2','title','Usuarios');headingTitle.append(titleNode);intro.append(mark,headingTitle);
 const tabs=el('nav','tabs');tabs.setAttribute('aria-label','Gestión de usuarios');
 const users=btn('Usuarios',()=>switchTo('users'),'tab','users'),contacts=btn('Directorio de clientes',()=>switchTo('contacts'),'tab','phone');
 tabs.append(users,contacts);heading.append(intro,tabs);
 const tools=el('div','tools'),chips=el('div','chips'),right=el('div','right'),searchBox=el('label','search');
 const compact=el('select','filters');compact.setAttribute('aria-label','Filtrar por estado');
 function chooseFilter(id){if(filter!==id){filter=id;number=0;load();}}
 compact.onchange=()=>chooseFilter(compact.value);
 const search=el('input');search.type='search';search.autocomplete='off';search.maxLength=120;search.placeholder='Nombre, CLAN, correo o celular';
 search.setAttribute('aria-label','Buscar cuenta');searchBox.append(icon('search'),search);
 const reload=btn('Actualizar usuarios',()=>load(),'action','refresh',true);
 const deleted=btn('Eliminados',()=>switchTo(mode==='hidden'?'contacts':'hidden'),'action','trash');
 right.append(searchBox,reload,deleted);tools.append(right,chips,compact);
 root.append(heading,tools);
 const nav=el('div','pager'),count=el('span','count'),pages=el('div','pages');
 nav.append(count,pages);root.append(nav);
 const info=status(root),grid=el('div','grid');root.append(grid);
 const resetFilter=btn('',()=>chooseFilter('all'),'reset','close');
 if(control){
  const filterBox=el('label','filterbox');
  filterBox.append(icon('filter'),compact);
  search.title='Busca por nombre, correo, CLAN o celular';
  right.append(filterBox);
  contacts.setAttribute('aria-label','Directorio de clientes');
  contacts.replaceChildren(icon('phone'),'Directorio',el('span','longlabel',' de clientes'));
  deleted.setAttribute('aria-label','Contactos eliminados');
  deleted.title='Contactos eliminados';
  deleted.replaceChildren(icon('trash'),el('span','longlabel','Eliminados'));
  headingTitle.append(count);
  count.setAttribute('aria-live','polite');
  heading.append(reload);
  tools.append(resetFilter);
  resetFilter.hidden=true;
  root.dataset.control='true';
 }
 let openMenu=null;
 function closeMenu(){
  if(openMenu){openMenu.trigger.setAttribute('aria-expanded','false');openMenu.list.remove();openMenu=null;}
 }
 function outside(e){if(openMenu&&!openMenu.list.contains(e.target)&&!openMenu.trigger.contains(e.target))closeMenu();}
 function escape(e){if(e.key==='Escape'&&openMenu){const b=openMenu.trigger;closeMenu();b.focus();}}
 const listeners=new AbortController(),{signal}=listeners;
 document.addEventListener('pointerdown',outside,{capture:true,signal});
 document.addEventListener('keydown',escape,{signal});
 root.closest('.cc166-workspace')?.addEventListener('scroll',closeMenu,{passive:true,signal});
 const cleanup=new MutationObserver(()=>{
  if(!alive()){
   closeMenu();clearTimeout(timer);seq++;cleanup.disconnect();
   listeners.abort();
  }
 });
 cleanup.observe(page,{childList:true});cleanup.observe(panel?.parentNode||document.body,{childList:true});
 if(panel)cleanup.observe(panel,{attributes:true,attributeFilter:['hidden']});
 function done(message){if(alive()){info.textContent=message;load(true);}}
 function details(p){
  const modal=newDialog('Ficha del usuario',p,alive);
  modal.d.classList.add('u-records');
  const row=renderRow(p),expanded=row.querySelector('.cc246-expanded');
  if(expanded){
   // Keep the existing role, courtesy, business and history controls.
   expanded.querySelector('.cc174-rename')?.remove();
   if(p.blocked||!p.verified_email)expanded.querySelector('.cc446-disclosure')?.remove();
   modal.body.append(expanded);
  }else modal.body.append(row);
 }
 function menu(trigger,p){
  if(openMenu?.trigger===trigger){closeMenu();return;}
  closeMenu();
  const list=el('div','menu');list.classList.add('cc479');
  function item(name,glyph,fn,danger=false){
   const b=btn(name,()=>{closeMenu();trigger.focus({preventScroll:true});if(allowed())fn();},danger?'reditem':'item',glyph);list.append(b);
  }
  item('Ver ficha','info',()=>details(p));
  if(!p.is_admin){
   item('Editar usuario','edit',()=>editUser(p,alive,done));
   item(p.blocked?'Desbloquear':'Bloquear','lock',()=>confirmAction(p,p.blocked?'unblock':'block',alive,done));
   item(p.contact_hidden?'Restaurar contacto':'Eliminar del directorio',p.contact_hidden?'refresh':'trash',()=>confirmAction(p,p.contact_hidden?'restore':'remove',alive,done),!p.contact_hidden);
  }
  document.body.append(list);trigger.setAttribute('aria-expanded','true');
  const r=trigger.getBoundingClientRect();
  list.style.left=Math.max(8,Math.min(innerWidth-list.offsetWidth-8,r.right-list.offsetWidth))+'px';
  list.style.top=Math.max(8,r.bottom+list.offsetHeight+8<innerHeight?r.bottom+5:r.top-list.offsetHeight-5)+'px';
  openMenu={trigger,list};list.firstChild.focus({preventScroll:true});
  list.onfocusout=()=>queueMicrotask(()=>{if(openMenu?.list===list&&!list.contains(document.activeElement))closeMenu();});
 }
 function card(p,now){
  const row=el('article','card');row.dataset.state=p.state;row.dataset.mode=mode;
  const top=el('div','cardtop'),person=identity(p),name=person.querySelector('.u-name');
  const full=btn(name.textContent,()=>details(p),'namelink');full.title='Ver ficha de '+title(p);name.replaceWith(full);
  const role=p.is_admin?'Admin':p.super_enabled&&p.role_assigned==='SUPER_RESELLER'&&p.paid_until?'Súper reseller':
    p.business_access?.some(b=>b.status==='ACTIVE')?'Reseller':'Afiliado';
  const sub=person.querySelector('.u-sub');
  if(control){
   const initials=title(p).split('@')[0].trim().split(/\s+/).slice(0,2).map(part=>Array.from(part)[0]||'').join('');
   person.querySelector('.u-avatar').textContent=initials.toUpperCase()||'C';
  }
  top.append(person);row.append(top);
  const badge=el('span','role',role);badge.dataset.role=p.is_admin?'admin':role==='Afiliado'?'affiliate':'business';
  const meta=el('div','meta');meta.append(badge,el('span','code',p.registry_code||'Sin código'));
  if(mode==='users'){
   const trigger=btn('Opciones de '+title(p),()=>menu(trigger,p),'more','dots',true);trigger.setAttribute('aria-expanded','false');top.append(trigger);
   const joined=el('span','joined','Registro '+date(p.registered_at));meta.append(joined);row.append(meta);
   const totals=el('div','totals');totals.append(metric('Saldo',p.available_pen,'balance'),metric('Compras',p.purchases_pen,'spent'),metric('Bono',p.bonus_pen,'bonus'));
   totals.children[1].title='Compras pagadas de STREAM BULL’S';row.append(totals);
  }else{
   sub.textContent=p.phone||'Sin celular';sub.title=p.phone||'';
   if(p.phone){
    const copy=btn('Copiar celular',async()=>{try{await navigator.clipboard.writeText(p.phone);info.textContent='Número copiado.';}catch{info.textContent='Selecciona el número para copiarlo.';}},'more','copy',true);
    top.append(copy);
   }
   row.append(meta);
  }
  if(control){
   const nameLine=el('div','nameline');
   full.before(nameLine);nameLine.append(full,badge);
   if(p.is_admin&&title(p).trim().toLowerCase()==='admin'){
    badge.replaceChildren(icon('shield'));badge.title='Administrador';
    badge.setAttribute('aria-label','Administrador');
   }
   if(!p.is_admin)row.append(expiration(p,now));
  }else row.append(expiration(p,now));
  const bar=el('div','bar');
  if(mode==='users'){
   if(p.is_admin)bar.append(btn('Ver ficha',()=>details(p),'profile','info'));
   else{
    const credit=btn('Créditos',()=>{if(allowed())credits(p,alive,done);else info.textContent='Actualiza los permisos antes de continuar.';},'credit','plus');
    credit.setAttribute('aria-label','+ Créditos');
    if(p.blocked||!p.verified_email){credit.disabled=true;credit.textContent=p.blocked?'Bloqueado':'Correo sin verificar';credit.title=credit.textContent;}
    bar.append(credit,whatsapp(p));
   }
  }else if(mode==='hidden'){
   bar.append(btn('Restaurar contacto',()=>confirmAction(p,'restore',alive,done),'profile','refresh'));
  }else{
   bar.append(whatsapp(p),btn('Editar',()=>editUser(p,alive,done),'action','edit'),btn('Eliminar',()=>confirmAction(p,'remove',alive,done),'remove','trash'));
  }
  if(control&&mode==='users'&&p.is_admin)meta.append(bar);
  else row.append(bar);
  return row;
 }
 function switchTo(next){
  mode=next;filter='all';number=0;search.value='';
  users.setAttribute('aria-pressed',String(mode==='users'));contacts.setAttribute('aria-pressed',String(mode!=='users'));
  deleted.hidden=mode==='users';deleted.setAttribute('aria-pressed',String(mode==='hidden'));
  titleNode.textContent=mode==='users'?'Usuarios':mode==='hidden'?'Eliminados':control?'Directorio':'Directorio de clientes';
  if(control){
   users.hidden=mode==='users';contacts.hidden=mode!=='users';
   root.dataset.mode=mode;
   search.placeholder=mode==='users'?'Buscar usuario o CLAN':'Buscar contacto';
   resetFilter.hidden=true;
   pages.hidden=true;
  }
  grid.replaceChildren();chips.replaceChildren();pages.replaceChildren();count.textContent='';
  load();
 }
 function render(data){
  const max=Math.max(1,Math.ceil(data.matches/20));
  if(number>=max){number=max-1;load(true);return;}
  last=data;
  chips.replaceChildren();compact.replaceChildren();
  for(const [id,label] of Object.entries(labels)){
   if(id==='admin'&&mode!=='users')continue;
   const n=id==='all'?data.total:data.counts[id]||0;
   compact.add(new Option(label+' ('+n+')',id,false,filter===id));
   const b=btn(label,()=>chooseFilter(control&&filter===id?'all':id),'chip');
   const symbol={active:'valid',soon:'clock',expired:'expired'}[id];
   if(control&&symbol)b.replaceChildren(icon(symbol),el('span','filter-label',label));
   b.dataset.filter=id;b.setAttribute('aria-pressed',String(filter===id));b.append(el('span','count-chip',n));chips.append(b);
  }
  count.textContent=data.matches+' '+(mode==='users'?(data.matches===1?'usuario':'usuarios'):(data.matches===1?'contacto':'contactos'));
  if(control){
   count.textContent=String(data.matches);
   count.setAttribute('aria-label',data.matches+' resultados');
   pages.hidden=max<2;
   resetFilter.hidden=filter==='all';
   if(filter!=='all')resetFilter.replaceChildren(icon('close'),labels[filter]+' · Quitar filtro');
   compact.parentElement.classList.toggle('u-filtered',filter!=='all');
  }
  const prev=btn('Anterior',()=>{number--;load();},'action','prev',true),next=btn('Siguiente',()=>{number++;load();},'action','next',true);
  prev.disabled=!number;next.disabled=number+1>=max;
  pages.replaceChildren(prev,el('span','number',(number+1)+' / '+max),next);
  const now=Date.parse(data.server_time)||Date.now();
  grid.replaceChildren(...data.rows.map(p=>card(p,now)));
  if(!data.rows.length)grid.append(el('p','empty',mode==='hidden'?'No hay contactos eliminados.':'No hay resultados para esta búsqueda.'));
 }
 async function load(keep=false){
  clearTimeout(timer);closeMenu();const run=++seq;
  if(!keep)info.textContent='';
  reload.disabled=true;pages.inert=true;grid.inert=true;
  if(!last||!grid.childElementCount)count.textContent=control?'…':'Consultando…';
  try{
   const data=await api('cc479_admin_directory',{p_search:search.value.trim(),p_page:number,p_filter:filter,p_view:mode});
   if(!alive()||seq!==run)return;
   if(!Array.isArray(data?.rows)||!data.counts)throw Error('No se pudo verificar la lista.');
   render(data);
  }catch{
   if(alive()&&seq===run){
    count.textContent=control?'—':'Consulta pendiente';
    info.textContent=(keep?info.textContent+' ':'')+'No se pudo actualizar el directorio. Usa el botón de actualizar.';
    grid.replaceChildren();pages.replaceChildren();
   }
  }finally{if(alive()&&seq===run){reload.disabled=false;pages.inert=false;grid.inert=false;}}
 }
 search.oninput=()=>{clearTimeout(timer);number=0;seq++;timer=setTimeout(load,260);};
 search.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();number=0;load();}};
 switchTo('users');
};
})();
