/* Public install entry and optional device preferences. No account state is cached. */
(()=>{
'use strict';
const control=location.pathname==='/control'||document.documentElement.hasAttribute('data-cc-private-panel');
if((location.pathname!=='/'&&!control)||!window.isSecureContext)return;
const platform=matchMedia('(display-mode: standalone)');
const installed=()=>platform.matches||navigator.standalone===true;
const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const android=/Android/.test(navigator.userAgent);
const current=()=>window.CC_V53_SESSION;
const valid=id=>!!id&&id===current()?.userId&&!!current()?.jwt;
const alertKey=id=>'cc-notices-1:'+id;
let prompt=null,added=false,dialog,entry,registration,launch;
let seen=null;
function optedIn(id){
 try{return valid(id)&&localStorage.getItem(alertKey(id))==='yes'&&window.Notification?.permission==='granted';}
 catch{return false;}
}
function syncEntry(){if(entry)entry.hidden=installed()||added||control;}
window.addEventListener('beforeinstallprompt',event=>{
 if(control)return;
 event.preventDefault();prompt=event;syncEntry();if(dialog?.open)drawInstall();
});
window.addEventListener('appinstalled',()=>{added=true;prompt=null;syncEntry();if(dialog?.open)drawInstall();});
platform.addEventListener?.('change',syncEntry);
const icon='<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>';
function drawInstall(){
 const area=dialog.querySelector('.cartan-instructions');
 if(control){area.hidden=true;return;}
 if(installed()||added){
  area.innerHTML='<p>CLAN CARTAN está instalada en este dispositivo.</p>';return;
 }
 const manual=apple?['Abre esta página en Safari y toca <b>Compartir</b>.','Pulsa <b>Agregar a Inicio</b>.','Activa <b>Abrir como app web</b> si aparece y toca <b>Agregar</b>.']:
 android?['En Chrome, toca el menú <b>⋮</b>.','Elige <b>Instalar aplicación</b> o <b>Agregar a la pantalla principal</b>.','Confirma con <b>Instalar</b> o <b>Agregar</b>.']:
 ['Abre la página en Chrome, Edge o Safari.','En el menú del navegador busca <b>Instalar CLAN CARTAN</b> o <b>Agregar al Dock</b>.'];
 area.innerHTML=prompt?'<button type="button" data-app-action="install">'+icon+'Instalar en este dispositivo</button>':
  '<ol>'+manual.map(s=>'<li>'+s+'</li>').join('')+'</ol>';
}
function open(settings=false){
 if(dialog?.open)return;
 const id=current()?.userId;
 if(settings&&!valid(id))return;
 const node=document.createElement('dialog');
 dialog=node;node.id='cartan-app-panel';node.setAttribute('aria-labelledby','cartan-app-title');
 node.innerHTML='<div class="cartan-sheet"><button type="button" data-app-action="close" aria-label="Cerrar">×</button>'+
  '<header><img src="/assets/cartan-192.png" width="66" height="66" alt=""><div><small>CLAN CARTAN</small><h2 id="cartan-app-title">'+
  (settings?'App y seguridad':'Instalar la app')+'</h2></div></header>'+
  (settings?'':'<p>Entra desde tu pantalla de inicio con la misma cuenta. Necesitas internet para ver tus datos y operar.</p>')+
  '<div class="cartan-instructions"></div><div class="cartan-settings"></div><p aria-live="polite" role="status"></p></div>';
 document.body.append(node);
 drawInstall();
 const preferences=node.querySelector('.cartan-settings');
 const status=node.querySelector('[role=status]');
 if(settings){
  preferences.innerHTML='<h3>Avisos en este dispositivo</h3><p>Pedidos, abonos, vencimientos y soporte mientras usas la plataforma. Los avisos no muestran nombres ni montos.</p>'+
   '<button type="button" data-app-action="alerts"></button><h3>Mi cuenta</h3>'+
   '<button type="button" data-app-action="sessions">Cerrar otras sesiones</button>'+
   (control?'':'<button type="button" data-app-action="delete">Solicitar eliminación de mi cuenta</button>')+
   '<section class="cartan-check" hidden><p>Se cerrarán las otras sesiones de tu cuenta cuando caduque su acceso actual. Este dispositivo seguirá conectado.</p>'+
   '<button type="button" data-app-action="confirm">Confirmar cierre de otras sesiones</button></section>';
  const toggle=preferences.querySelector('[data-app-action=alerts]');
  toggle.textContent=optedIn(id)?'Desactivar avisos':'Activar avisos';
  if(!('Notification' in window)||!('serviceWorker' in navigator)){
   toggle.disabled=true;toggle.textContent=apple&&!installed()?'Abre la app desde Inicio para activar avisos':'Avisos no disponibles en este navegador';
  }
 }
 const close=()=>{node.close();node.remove();if(dialog===node)dialog=null;};
 node.addEventListener('cancel',e=>{e.preventDefault();close();});
 node.addEventListener('click',async e=>{
  const b=e.target.closest('[data-app-action]');if(!b)return;
  const action=b.dataset.appAction;
  if(action==='close'||(settings&&!valid(id))){close();return;}
  status.textContent='';
  if(action==='install'&&prompt){
   const request=prompt;prompt=null;b.disabled=true;
   try{
    await request.prompt();
    const result=await request.userChoice;
    if(result.outcome==='accepted'){status.textContent='Instalación solicitada. Busca CLAN CARTAN entre tus aplicaciones.';b.hidden=true;}
    else if(dialog===node)drawInstall();
   }catch{if(dialog===node)drawInstall();}
  }
  if(!settings)return;
  if(action==='alerts'){
   b.disabled=true;
   try{
    if(optedIn(id)){localStorage.removeItem(alertKey(id));seen=null;b.textContent='Activar avisos';return;}
    if(await Notification.requestPermission()!=='granted'){status.textContent='Permite las notificaciones en los ajustes de este sitio.';return;}
    if(!registration)await launch;
    if(!registration)throw Error();
    if(!valid(id)||!node.open)return;
    localStorage.setItem(alertKey(id),'yes');seen=null;b.textContent='Desactivar avisos';
    status.textContent='Avisos activados en este dispositivo.';
   }catch{status.textContent='No fue posible activar avisos. Revisa los permisos del navegador.';}
   finally{b.disabled=false;}
  }else if(action==='sessions'){
   const check=preferences.querySelector('section');check.hidden=!check.hidden;
   if(!check.hidden)check.querySelector('button').focus();
  }else if(action==='confirm'){
   b.disabled=true;
   const s=current();
   try{
    const r=await fetch(s.root+'/auth/v1/logout?scope=others',{method:'POST',headers:{apikey:s.key,Authorization:'Bearer '+s.jwt},signal:AbortSignal.timeout(15000)});
    if(!r.ok)throw Error();
    preferences.querySelector('section').hidden=true;
    status.textContent='Las demás sesiones ya no podrán renovarse.';
   }catch{status.textContent='No se pudo confirmar el cierre. Intenta de nuevo.';}
   finally{b.disabled=false;}
  }else if(action==='delete'){
   close();window.cc398Support?.open({deletion:true});
  }
 });
 node.showModal();
}
function notify(kind,id){
 if(!optedIn(id))return;
 const send=r=>{
  if(!optedIn(id)||!r?.active)return;
  try{r.active.postMessage({type:'cartan-notice',kind});}catch{/* A worker update must not interrupt the portal. */}
 };
 if(registration?.active)send(registration);
 else if(launch)void launch.then(r=>r&&navigator.serviceWorker.ready).then(send).catch(()=>{});
}
// Compare already-loaded, account-scoped summaries. No separate background polling.
function observe(id,orders,moves){
 if(!optedIn(id)||!Array.isArray(orders)||!Array.isArray(moves))return;
 const relevant=orders.filter(o=>o?.buyer_id===id||o?.seller_id===id);
 const near=relevant.filter(o=>o.buyer_id===id&&o.lifecycle==='ACTIVE'&&!o.support&&Date.parse(o.valid_until)>Date.now()&&Date.parse(o.valid_until)<=Date.now()+7*86400000);
 const next={id,orders:new Set(relevant.map(o=>o.id+':'+o.status)),expiry:new Set(near.map(o=>o.id)),
  credit:new Set(moves.filter(m=>m?.affects_balance&&['RECHARGE','REFUND'].includes(m.movement_type)).map(m=>m.movement_id))};
 const changed=key=>[...next[key]].some(v=>!seen[key].has(v));
 if(seen?.id===id){
  if(changed('orders'))notify('order',id);
  if(changed('credit'))notify('credit',id);
 }
 if(near.length&&(seen?.id!==id||changed('expiry'))){
  const key=alertKey(id)+':expiry',today=new Date().toDateString();
  try{
   if(localStorage.getItem(key)!==today){
    notify('expiry',id);localStorage.setItem(key,today);
   }
  }catch{/* Device preferences are optional. */}
 }
 seen=next;
}
window.CartanApp=Object.freeze({settings:()=>open(true),observe,notify});
document.addEventListener('cc192-session-ended',()=>{seen=null;dialog?.close();dialog?.remove();dialog=null;});
function init(){
 if(!control){
  entry=document.createElement('button');entry.type='button';entry.id='cartan-install';
  entry.innerHTML=icon+'Instalar app';entry.addEventListener('click',()=>open());
  document.querySelector('#cc77home .cc77intro')?.append(entry);syncEntry();
 }
 if('serviceWorker' in navigator){
  launch=navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).then(r=>{registration=r;return r}).catch(()=>null);
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
