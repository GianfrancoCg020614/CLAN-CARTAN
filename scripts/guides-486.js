/* Self-hosted guides. A video only exists while the viewer is open. */
(() => {
 'use strict';
 const guides={
  cobra:['COBRA YA','Filtra tus préstamos por fecha de vencimiento.','Pulsa Abonar y revisa el saldo restante.','Confirma el dinero recibido y descarga o comparte el comprobante.'],
  cochera:['MI COCHERA','Registra un carrito con su titular y tarifa diaria.','Abre la ficha para ver los días pendientes.','Pulsa Cobrar, registra el pago y revisa el recibo.'],
  alquiler:['MI ALQUILER','Registra tu inmueble y sus habitaciones o locales.','Crea un contrato con el inquilino y la renta acordada.','Registra el pago y revisa el saldo del contrato.'],
  stream:['STREAM BULL’S','Busca por servicio o proveedor. Prueba con Netflix, Disney+ o ChatGPT.','La oferta de Netflix de S/ 18 por 30 días es un ejemplo del 2 de enero de 2027. Confirma el precio actual, la disponibilidad y las condiciones del proveedor antes de comprar.','La membresía de STREAM BULL’S cuesta S/ 25 por un año y activa la tarifa de distribuidor. Los servicios se pagan por separado. El ahorro depende de cada oferta.']
 };
 const source=(key,ext)=>'/assets/demos/'+key+'.'+ext+(key==='stream'&&ext==='mp4'?'?v=488':'?v=487');
 const play='<svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 3q0-2 2-1l11 7q1.5 1 0 2L7 18q-2 1-2-1Z"/></svg>';
 let viewer;
 function open(key,from,home){
  if(viewer||!Object.hasOwn(guides,key))return;
  const [name,...steps]=guides[key];
  const dialog=document.createElement('dialog');
  viewer=dialog;
  dialog.className='cc486-viewer';
  dialog.setAttribute('aria-labelledby','cc486-title');
  dialog.innerHTML=`<header><h2 id="cc486-title">${name}</h2><button type="button" aria-label="Cerrar video" autofocus>×</button></header>
    <video playsinline controls preload="none" aria-label="Guía visual de ${name} con música instrumental y pasos en pantalla" aria-describedby="cc486-steps"></video>
    <details><summary>Leer los pasos</summary><ol id="cc486-steps">${steps.map(s=>'<li>'+s+'</li>').join('')}</ol></details>`;
  const video=dialog.querySelector('video');
  const transcript=dialog.querySelector('details');
  let navigating=false;
  const close=()=>dialog.close();
  dialog.querySelector('button').onclick=close;
  dialog.addEventListener('click',e=>{
   if(e.target!==dialog)return;
   const r=dialog.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
  });
  const onVisibility=()=>{if(document.hidden)video.pause();};
  document.addEventListener('visibilitychange',onVisibility);
  const detach=()=>{
   document.removeEventListener('visibilitychange',onVisibility);
   document.removeEventListener('cc192-session-ended',close);
   video.onerror=null;video.pause();video.removeAttribute('src');video.load();
   dialog.remove();viewer=null;
   if(!navigating&&from.isConnected)from.focus({preventScroll:true});
  };
  document.addEventListener('cc192-session-ended',close);
  dialog.addEventListener('close',detach,{once:true});
  if(home){
   const next=document.createElement('button');
   next.type='button';next.className='cc486-enter';
   next.textContent=key==='stream'?'Ver catálogo':'Ingresar a '+name;
   next.onclick=()=>{
    const action=home.querySelector('.cc77actions button,.ma1611-card-copy button,:scope > button');
    if(action){navigating=true;dialog.close();action.click();}
   };
   dialog.append(next);
  }
  document.body.append(dialog);
  // Let each viewer opt in to music. Never interrupt another app when opening a guide.
  video.muted=true;
  video.poster=source(key,'jpg');
  dialog.showModal();
  video.onerror=()=>{
   video.hidden=true;transcript.open=true;
   transcript.querySelector('summary').textContent='El video no está disponible. Sigue estos pasos';
  };
  video.src=source(key,'mp4');
  video.play().catch(()=>{ /* Native controls remain available on restricted devices. */ });
 }
 function attach(home,key){
  if(!Object.hasOwn(guides,key)||home.querySelector('.cc486-preview'))return;
  const slot=document.createElement('div');
  slot.className='cc486-preview';
  const b=document.createElement('button');
  b.type='button';b.className='cc486-watch';
  b.setAttribute('aria-label','Ver guía de '+guides[key][0]+', 20 segundos');
  b.innerHTML=`<img loading="lazy" decoding="async" width="480" height="240" alt="" src="/assets/lumen/${key}.webp"><span>${play}<b>Ver guía</b> 20 s</span>`;
  b.onclick=e=>{e.stopPropagation();open(key,b,home);};
  slot.append(b);home.append(slot);
 }
 function support(container,business){
  if(!container)return;
  container.querySelector('.cc486-help')?.remove();
  const key=({COBRA_YA:'cobra',MI_COCHERA:'cochera',MI_ALQUILER:'alquiler',STREAM_BULLS:'stream'})[business];
  if(!Object.hasOwn(guides,key))return;
  const b=document.createElement('button');
  b.type='button';b.className='cc486-help';
  b.innerHTML=play+' Guía de '+guides[key][0]+' · 20 s';
  b.onclick=e=>{e.stopPropagation();open(key,b);};
  container.append(b);
 }
 window.cc486Guides=Object.freeze({attach,support});
})();
