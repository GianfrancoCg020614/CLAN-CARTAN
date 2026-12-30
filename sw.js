/* CLAN CARTAN. Cache the public disconnected screen only. Never store portal
   HTML, credentials, service responses, receipts, or private support media. */
'use strict';
const cacheName='cartan-install-1';
// Pages serves HTML at extensionless URLs. Cache the final URL so the
// offline navigation never receives a redirected response.
const offline='/offline';
const icon='/assets/cartan-192.png';
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll([offline,icon]);
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const key of await caches.keys()){
   if(key.startsWith('cartan-install-')&&key!==cacheName)await caches.delete(key);
  }
  // No forced reload or activation over a page with work in progress.
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin||url.search||request.headers.has('authorization'))return;
 const start=request.mode==='navigate'&&url.pathname==='/';
 if(!start&&!(url.pathname===icon&&request.destination==='image'))return;
 event.respondWith(fetch(request).catch(async()=>{
  const cache=await caches.open(cacheName);
  const fallback=await cache.match(start?offline:icon);
  return fallback||Response.error();
 }));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const screens=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const current=screens.find(c=>c.id===event.notification.data?.clientId);
  if(current)return current.focus();
  return self.clients.openWindow('/');
 })());
});
self.addEventListener('message',event=>{
 // The active page requests a generic on-device alert. No remote push endpoint.
 const copy={
  order:'Tienes novedades en tus pedidos.',
  credit:'Hay un nuevo movimiento en tu billetera.',
  expiry:'Revisa los servicios próximos a vencer.',
  support:'Hay novedades en Soporte.'
 };
 const kind=event.data?.kind;
 if(event.data?.type!=='cartan-notice'||!Object.hasOwn(copy,kind)||!event.source?.id)return;
 event.waitUntil(self.registration.showNotification('CLAN CARTAN',{
  body:copy[kind],tag:'cartan-'+kind,icon,data:{clientId:event.source.id}
 }));
});
