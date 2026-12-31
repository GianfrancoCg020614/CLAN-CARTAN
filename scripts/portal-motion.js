/* CLAN CARTAN · decorative motion only. No app data, navigation or payment hooks. */
(()=>{
 'use strict';
 const html=document.documentElement;
 const preference='cc.motion.paused';
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const running=new Set();
 let paused=false,sky,control,skyObserver,wave;
 try{paused=localStorage.getItem(preference)==='1';}catch{}
 function enabled(){return !paused&&!media.matches&&!document.hidden;}
 function play(node,frames,timing,id){
  if(!node?.animate||!enabled())return;
  const effect=node.animate(frames,{...timing,id});
  running.add(effect);
  const done=()=>running.delete(effect);
  effect.onfinish=effect.oncancel=done;
  return effect;
 }
 function sync(){
  html.toggleAttribute('data-cc-still',paused);
  if(control){
   const label=paused?'Activar animaciones':'Pausar animaciones';
   control.setAttribute('aria-label',label);control.title=label;
  }
  if(!enabled()){
   for(const effect of running)effect.cancel();
   running.clear();wave?.remove();
  }
  if(sky)sky.classList.toggle('cc-sky-stop',document.hidden||sky.dataset.inView==='false');
 }
 function mount(){
  const hero=document.querySelector('#cc77home .cc77intro');
  if(!hero||sky&&hero.contains(sky))return;
  skyObserver?.disconnect();
  sky=document.createElement('div');sky.className='cc-sky';sky.setAttribute('aria-hidden','true');
  // Illumination sits behind the heading. The scenic background is never moved.
  sky.innerHTML='<div class="cc-sky-night"><i class="cc-north-light"></i><i class="cc-night-stars"></i><i class="cc-night-stars cc-faint"></i><i class="cc-trail"></i><i class="cc-trail cc-far"></i></div>'+
   '<div class="cc-sky-day"><i class="cc-sunlight"></i><i class="cc-mist"></i><div class="cc-flight"></div></div>';
  const flock=sky.querySelector('.cc-flight');
  for(let i=0;i<5;i++){
   const bird=document.createElement('span');
   bird.innerHTML='<svg viewBox="0 0 36 14" fill="currentColor"><path d="M0 2Q12 -1 18 9L18 12Q10 4 0 2"/><path d="M36 2Q24 -1 18 9L18 12Q26 4 36 2"/></svg>';
   flock.append(bird);
  }
  control=document.createElement('button');control.type='button';control.className='cc-motion-toggle';
  control.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/><path d="M7 4v16l13-8z"/></svg>';
  control.addEventListener('click',()=>{
   paused=!paused;
   try{localStorage.setItem(preference,paused?'1':'0');}catch{}
   sync();
  });
  hero.prepend(sky);hero.append(control);sync();
  if(window.IntersectionObserver){
   skyObserver=new IntersectionObserver(([entry])=>{
    if(entry.target!==sky)return;
    sky.dataset.inView=String(entry.isIntersecting);
    sky.classList.toggle('cc-sky-stop',document.hidden||!entry.isIntersecting);
   });
   skyObserver.observe(sky);
  }
 }
 sync();mount();
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('pageshow',()=>{mount();sync();});
 media.addEventListener?.('change',sync);
 window.addEventListener('storage',e=>{if(e.key===preference){paused=e.newValue==='1';sync();}});

 // Only animate an entrance once per element. Observe after navigation, never on data polling.
 if(!window.IntersectionObserver||!Element.prototype.animate)return;
 const seen=new WeakSet(),pending=new Set();
 const reveal=new IntersectionObserver(entries=>{
  let index=0;
  for(const {target,isIntersecting} of entries){
   if(!isIntersecting)continue;
   reveal.unobserve(target);pending.delete(target);
   if(!enabled()||target.matches(':focus-within'))continue;
   const delay=Math.min(index++,5)*48;
   if(target.matches('progress')){
    play(target,[{clipPath:'inset(0 100% 0 0 round 12px)'},{clipPath:'inset(0 0 0 0 round 12px)'}],
     {duration:590,delay,easing:'ease-out',fill:'backwards'},'cc-meter');
    continue;
   }
   const icon=target.matches('.cc78service-logo,.cc158-cochera-mark,.ma1611-card-icon,.sp-service-mark');
   const frames=icon?[{opacity:.45,scale:'.84'},{opacity:1,scale:'1.045',offset:.68},{opacity:1,scale:'1'}]:
    [{opacity:.52,translate:'0 12px'},{opacity:1,translate:'0 0'}];
   play(target,frames,{duration:icon?510:380,delay,easing:'cubic-bezier(.18,.77,.27,1)',fill:'backwards'},'cc-enter');
  }
 },{threshold:.04});
 const elements=[
  '#cc77home .cc77cards :is(.cc78service-logo,.cc158-cochera-mark,.ma1611-card-icon)',
  '#cc77home .cc77foot','#cc-real-login .cc-authbox h2',
  '#cc166-panel .cc-metric-link','#cc166-panel .cc-wallet-tile',
  '#cc166-panel .cc166-movement','#cc166-panel .cc166-section-title',
  '#cc166-panel .cc-book-sale','#cc166-panel .cc-stock-card','#cc166-panel .cc480-identity','#cc166-panel progress.cc480-time','#cc166-panel progress.sp-capacity','#cc166-panel .cc443-tile','#cc166-panel .u-card',
  '#cc166-panel .cc480-code-heading','#cc166-panel .cc-control-logo',
  '#cc166-panel .sp-account-metric','#cc166-panel .cc316-business-status',
  '#app .cc-service-art','#app .cc169-offer-cover',
  '#cy53layer .cy371-stats>*','#ma1611layer .ma398-stats>*','#mc158layer .mc158kpi',
  '.cc398-support-content .cc398-support-empty','.cc-find-modal .cc-find-item'
 ].join(',');
 function discover(){
  if(!enabled())return;
  mount();
  for(const node of pending)if(!node.isConnected){
   reveal.unobserve(node);pending.delete(node);
  }
  let count=0;
  for(const node of document.querySelectorAll(elements)){
   if(seen.has(node)||!node.getClientRects().length)continue;
   seen.add(node);pending.add(node);reveal.observe(node);
   if(++count===36)break;
  }
 }
 let launch=0,retry=0;
 function onNavigate(){
  clearTimeout(launch);clearTimeout(retry);
  launch=setTimeout(discover,45);
  retry=setTimeout(discover,470);
 }
 window.addEventListener('load',onNavigate,{once:true});
 onNavigate();
 document.addEventListener('click',event=>{
  if(!event.isTrusted||!event.target.closest?.('button,a[href],summary,[role=tab]'))return;
  onNavigate();
 },{capture:true,passive:true});
 document.addEventListener('keydown',e=>{
  if(e.isTrusted&&(e.key==='Enter'||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')))onNavigate();
 },{passive:true});

 // A single clipped ring follows the touch point without changing a button's children or size.
 let current;
 function clearWave(){
  current?.cancel();current=null;wave?.remove();
 }
 document.addEventListener('pointerdown',e=>{
  if(!enabled()||!e.isTrusted||!e.isPrimary||e.button!==0)return;
  const control=e.target.closest?.('button,summary,a.cc321-link,.cc447-shortcuts a,.cc-pay-methods label,[role=tab]');
  if(!control||control.matches(':disabled,[aria-disabled=true],[aria-busy=true],.cc-motion-toggle')||control.closest('dialog'))return;
  const rect=control.getBoundingClientRect();
  if(rect.width<22||rect.height<22||rect.height>240)return;
  clearWave();
  if(!wave){
   wave=document.createElement('div');wave.className='cc-touch-wave';wave.setAttribute('aria-hidden','true');
   wave.append(document.createElement('i'));
  }
  const diameter=2*Math.hypot(Math.max(e.clientX-rect.left,rect.right-e.clientX),Math.max(e.clientY-rect.top,rect.bottom-e.clientY));
  Object.assign(wave.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',borderRadius:getComputedStyle(control).borderRadius});
  const ink=wave.firstElementChild;
  Object.assign(ink.style,{left:e.clientX-rect.left-diameter/2+'px',top:e.clientY-rect.top-diameter/2+'px',width:diameter+'px',height:diameter+'px'});
  document.body.append(wave);
  current=play(ink,[{transform:'scale(0)',opacity:.44},{opacity:.24,offset:.45},{transform:'scale(1)',opacity:0}],{duration:440,easing:'cubic-bezier(.18,.62,.25,1)'},'cc-touch');
  current?.addEventListener('finish',event=>{if(event.target===current)clearWave();},{once:true});
 },{capture:true,passive:true});
 document.addEventListener('scroll',()=>{if(current)clearWave();},{capture:true,passive:true});
 document.addEventListener('pointercancel',clearWave,{passive:true});
})();
