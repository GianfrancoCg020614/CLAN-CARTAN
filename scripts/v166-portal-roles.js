/* CLAN CARTAN · V193 · Billetera REAL única y bonos sólo para activaciones.
   Control real: Supabase con RLS; no se inventan saldos ni membresías.
   Sin accesos desde este panel a administración heredada. */
(function(){
'use strict';
const el=id=>document.getElementById(id);
(function installPanelPolish(){
 if(document.getElementById('cc328-panel-polish'))return;
 const style=document.createElement('style');style.id='cc328-panel-polish';style.textContent="\n/* Refinamiento visual V328: solo panel, sin módulos ni dependencias adicionales. */\n#cc166-app{--cc-glow:#4ed6d1;--cc-border:rgba(138,191,212,.16);color-scheme:dark}\n#cc166-app .cc166-navitem{border:1px solid transparent;border-radius:11px;transition:background .2s,border-color .2s,transform .2s;min-height:39px}\n#cc166-app .cc166-navitem:hover{background:rgba(74,213,210,.09);border-color:rgba(74,213,210,.19);transform:translateX(2px)}\n#cc166-app .cc166-navitem.selected{background:linear-gradient(105deg,rgba(37,177,180,.22),rgba(43,147,165,.10));border-color:rgba(75,222,215,.53);box-shadow:inset 3px 0 0 #4ed6d1,0 4px 20px rgba(0,0,0,.09)}\n#cc166-app .cc166-navitem:focus-visible,#cc166-app button:focus-visible,#cc166-app input:focus-visible,#cc166-app select:focus-visible{outline:2px solid #6de9e2;outline-offset:3px}\n#cc166-app .cc166-nav-heading{letter-spacing:.12em;font-size:10px;font-weight:750;color:#86a9bb}\n#cc166-app .cc166-card,#cc166-app .cc166-movement,#cc166-app .cc166-list>div{border-radius:14px;border-color:var(--cc-border);transition:border-color .2s,box-shadow .2s}\n#cc166-app .cc166-card:hover,#cc166-app .cc166-movement:hover{border-color:rgba(87,197,206,.29)}\n#cc166-app button:not(.cc166-navitem){transition:filter .18s,transform .18s,box-shadow .18s}\n#cc166-app button:not(.cc166-navitem):not(:disabled):hover{filter:brightness(1.12)}\n#cc166-app button:not(.cc166-navitem):not(:disabled):active{transform:scale(.985)}\n#cc166-app input,#cc166-app select,#cc166-app textarea{border-radius:9px;max-width:100%}\n#cc166-app .cc166-top{border-bottom:1px solid rgba(120,185,204,.14)}\n@media(prefers-reduced-motion:reduce){#cc166-app *,#cc166-app *:before,#cc166-app *:after{transition:none!important;animation:none!important}}\n\n/* V329 · Espaciado y jerarquía global sin sobrecargar el panel */\n#cc166-app .cc166-sidebar{background:linear-gradient(175deg,#0c1c2c 0%,#10283a 65%,#102637 100%);border-right:1px solid rgba(110,204,214,.17)}\n#cc166-app .cc166-workspace{background:radial-gradient(ellipse 850px 360px at 92% -8%,rgba(45,179,185,.085),transparent 74%),#0d1b2a}\n#cc166-app .cc166-top{padding-block:20px;background:rgba(13,30,45,.66)}\n#cc166-app .cc166-top h1{font-size:clamp(21px,2vw,27px);letter-spacing:-.035em;line-height:1.2}\n#cc166-app .cc166-top small{color:#68d6d4;font-weight:700;letter-spacing:.1em}\n#cc166-app #cc166-content{max-width:1180px;margin:0 auto;width:100%;padding-bottom:42px}\n#cc166-app .cc166-card{background:linear-gradient(150deg,rgba(23,44,60,.95),rgba(17,36,51,.97));border:1px solid rgba(114,182,201,.17);box-shadow:0 10px 32px rgba(0,0,0,.11);padding:clamp(16px,2vw,23px)}\n#cc166-app .cc166-card h2{letter-spacing:-.02em;line-height:1.25}\n#cc166-app .cc166-subline{color:#a6bdca;line-height:1.55}\n#cc166-app .cc166-metric{border-radius:14px;border:1px solid rgba(123,196,208,.16);background:linear-gradient(150deg,rgba(33,67,79,.62),rgba(19,45,60,.65));padding:16px}\n#cc166-app .cc166-metric strong{font-variant-numeric:tabular-nums;letter-spacing:-.025em}\n#cc166-app .cc166-navitem{gap:10px;padding-inline:12px}\n#cc166-app .cc166-navitem>span:first-child{color:#62d5d3}\n#cc166-app input,#cc166-app select,#cc166-app textarea{background-color:#0f2535;color:#edf9fa;border:1px solid rgba(121,179,197,.28);min-height:38px}\n#cc166-app input::placeholder,#cc166-app textarea::placeholder{color:#8ca8b7}\n#cc166-app button:disabled{opacity:.54;cursor:not-allowed}\n#cc166-app .cc166-primary{background:linear-gradient(120deg,#46c8c6,#62d9d1);color:#08212b;border-color:transparent;font-weight:750}\n#cc166-app .cc166-empty{color:#9db5c2;line-height:1.55}\n#cc166-app .cc166-list{gap:12px}\n#cc166-app .cc166-movement{background:rgba(16,37,53,.5);padding:12px 14px}\n#cc166-app .cc167-tabs{gap:8px}\n#cc166-app .cc167-tab{border-radius:11px}\n@media(max-width:680px){#cc166-app .cc166-top{padding:14px 16px}#cc166-app .cc166-card{padding:15px}#cc166-app .cc166-metric{padding:12px}}\n";
 (document.head||document.documentElement).append(style);
})();

const api=(p,m,b)=>window.cc80.api(p,m,b);
const serviceName=k=>({STREAM_BULLS:"STREAM BULL'S",COBRA_YA:'COBRA YA',MI_COCHERA:'MI COCHERA',MI_ALQUILER:'MI ALQUILER',CLAN_CARTAN:'CLAN CARTAN'})[k]||k;
const services=[['STREAM_BULLS','◈'],['COBRA_YA','◎'],['MI_COCHERA','▣'],['MI_ALQUILER','⌂']];
let streamContext=false;
let user=null,token=null,serial=0,app=null,view='home',busy=false,verified=false;
let supplierWelcomeShown=false,supplierEditorSession=null;
let profileEmail='',profileEmailOwner=null,profileEmailLoading=false;
let profileDraft=null,profileDraftVersion=0,profileSaveRequest=null,profileMessage='';
let adminAccounts=[],adminAccountsState='idle',adminAccountsError='',adminActionBusy=false;
let walletTab='summary',rechargeMode='manual',walletMovementPage=0;
let renderedLocation='';
let adminDirectoryQuery='',adminDirectoryRole='ALL',adminDirectoryService='ALL';
const adminOpenFiles=new Set();
let moduleReturn=null;
let navigationHistory=[],autoMethods=[],autoState='idle',autoError='';
let bonusSaving=false,personalTopupSaving=false;
let adminRechargeFormOpen=false,salesFilter='all',purchaseFilter='all',publishing=false,discardPublishDraft=false;
const deliveriesPending=new Set();
let ownPending=null,ownPendingState='idle',ownPendingError='',ownPendingBusy=false;
let rechargeQueueBusy=false,autoRefreshTimer=null,adminLastQueueFetch=0,ownBalancePollBusy=false;
let ownRechargeIdentity=null,ownIdentityState='idle',ownIdentityError='';
let rechargeRows=[],rechargeState='idle',rechargeError='';
let rechargeReady=null,rechargeSaving=false,assistedRechargeSaving=false;
let chosenAdminRecipient=null,chosenBonusRecipient=null,chosenBonusPerson=null;
let auditData=null,auditRows=[],auditState='idle',auditError='';
let data={admin:false,super:false,superPermission:false,reseller:false,members:[],subs:[],businesses:[],real:[],bonuses:[],cy:[],mc:null,ma:null,moves:[],products:[],orders:[],requests:[],plan:null,profile:null,priceDetails:[],accesses:null};
let lastReceipt=null,checkingPrice=null,purchasePending=false,membershipPending=false,businessActivationPending=null;
const price=n=>Number.isFinite(Number(n))?'S/ '+Number(n).toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2}):'—';
const make=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=String(txt);return x;};
const button=(txt,fn,cls)=>{const x=make('button',cls||'',txt);x.type='button';x.addEventListener('click',fn);return x;};
const enc=s=>encodeURIComponent(s);
const session=()=>window.CC_V53_SESSION;
function moduleContext(openRecharge){
 const owner=session(),uid=user;
 return {uid,openRecharge,afterCredit:refreshCreditedWallet,get jwt(){return owner===session()&&owner?.userId===uid?owner.jwt:null;},
  buyerOrders:view!=='codes'?[]:(data.orders||[]).filter(o=>o.buyer_id===uid&&o.order_code&&o.status==='FULFILLED'&&o.has_code!==false)
   .map(({title,service,order_code,valid_until,lifecycle})=>({title,service,order_code,valid_until,lifecycle})),
  root:owner?.root,key:owner?.key,api,nav,admin:verified&&data.admin,super:verified&&data.super};
}
const active=(id,jwt,seq)=>user===id&&token===jwt&&serial===seq&&session()?.userId===id&&session()?.jwt===jwt;
// La vista del panel se guarda por usuario, sin guardar privilegios ni credenciales.
const PANEL_CONTEXT='cc_v192_panel_context';
function restorePanelState(uid){
 try{
  const saved=JSON.parse(sessionStorage.getItem(PANEL_CONTEXT)||'null');
  if(saved?.uid!==uid)return null;
  const allowed=['home','attention','approvals','bonuses','wallet','businesses','movements',
   'stream-operations','orders','publish','supplier-onboarding','external','sales','admin','profile','shop','codes','delivery','mailboxes','delivery-requests','delivery-admin','finance','referrals','recharges','recharge-mail','support'];
  const tabs=['summary','manual','automatic','movements','recharges','audit'];
  const normalize=state=>{
   const v=String(state?.view||'');
   if(!allowed.includes(v)&&!/^business:(STREAM_BULLS|COBRA_YA|MI_COCHERA|MI_ALQUILER)$/.test(v))return null;
   return {view:v,walletTab:tabs.includes(state.walletTab)?state.walletTab:'summary',stream:state.stream===true};
  };
  const current=normalize(saved);if(!current)return null;
  const history=Array.isArray(saved.history)?saved.history.slice(-30).map(normalize).filter(Boolean):[];
  return {...current,open:!!saved.open,history};
 }catch(_){return null}
}
const catalogControl=location.pathname==='/control';
const controlMobile=window.matchMedia('(max-width: 959px)');
function savePanelState(){
 if(catalogControl)return;
 if(!user||!app||!session()?.jwt)return;
 try{sessionStorage.setItem(PANEL_CONTEXT,JSON.stringify({
  uid:user,view,walletTab,stream:streamContext,open:!app.hidden,history:navigationHistory.slice(-30)
 }))}catch(_){}
}
// Only an actual login or a change of permissions should remount a workspace.
let panelSession=null,permissions=null,lastCheck=0,retryTimer=null;
function reset(){
 listingSearch='';listingScope='all';showFinder=null;
 document.querySelector('.cc-find-modal[open]')?.close();
 controlMobile.onchange=null;
 document.querySelector('.cc-checkout[open]')?.close();
 app?.querySelector('dialog.cc-control-sheet[open]')?.close();
 clearTimeout(retryTimer);retryTimer=null;lastCheck=0;permissions=null;panelSession=null;
 streamContext=false;

 serial++;user=null;token=null;busy=false;verified=false;view='home';
 data={admin:false,super:false,superPermission:false,reseller:false,members:[],subs:[],businesses:[],real:[],bonuses:[],cy:[],mc:null,ma:null,moves:[],products:[],orders:[],requests:[],plan:null,profile:null,priceDetails:[],accesses:null};lastReceipt=null;checkingPrice=null;purchasePending=false;membershipPending=false;businessActivationPending=null;
 app?.remove();app=null;el('cc166-open-button')?.remove();el('cc177-return-panel')?.remove();
 supplierWelcomeShown=false;supplierEditorSession=null;
 profileEmail='';profileEmailOwner=null;profileEmailLoading=false;
 profileDraft=null;profileDraftVersion=0;profileSaveRequest=null;profileMessage='';
 adminAccounts=[];adminAccountsState='idle';adminAccountsError='';adminActionBusy=false;
 walletTab='summary';rechargeMode='manual';walletMovementPage=0;navigationHistory=[];moduleReturn=null;
 adminDirectoryQuery='';adminDirectoryRole='ALL';adminDirectoryService='ALL';adminOpenFiles.clear();
 autoMethods=[];autoState='idle';autoError='';bonusSaving=false;personalTopupSaving=false;
 adminRechargeFormOpen=false;salesFilter='all';purchaseFilter='all';orderSearch.sales=orderSearch.orders='';publishing=false;discardPublishDraft=false;deliveriesPending.clear();
 ownPending=null;ownPendingState='idle';ownPendingError='';ownPendingBusy=false;
 rechargeQueueBusy=false;adminLastQueueFetch=0;ownBalancePollBusy=false;
 ownRechargeIdentity=null;ownIdentityState='idle';ownIdentityError='';
 rechargeRows=[];rechargeState='idle';rechargeError='';
 rechargeReady=null;rechargeSaving=false;assistedRechargeSaving=false;
 chosenAdminRecipient=null;chosenBonusRecipient=null;
 auditData=null;auditRows=[];auditState='idle';auditError='';
}
function shell(){
 if(app?.isConnected)return app;
 app=make('section','cc166-app');app.id='cc166-panel';app.hidden=true;
 app.setAttribute('aria-label','Panel CLAN CARTAN');
 app.innerHTML='<aside class="cc166-sidebar"><div class="cc166-brand">◈ <span>CLAN CARTAN<small>Panel de control</small></span></div><nav id="cc166-nav" aria-label="Navegación del panel"></nav><div id="cc166-aside-foot"></div></aside><div class="cc166-workspace"><header class="cc166-top"><div><small>CLAN CARTAN · V394 · PANEL ÚNICO</small><h1>Mi panel CLAN CARTAN</h1><p id="cc166-role"></p></div><div id="cc166-top-actions"></div></header><main id="cc166-content"></main></div>';
 app.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&app.classList.contains('cc308-menu-open')){
   closePanelMenu();el('cc308-more')?.focus();event.preventDefault();
  }
 });
 app.addEventListener('click',event=>{if(!event.target.closest('.cc166-sidebar,[data-sb389-menu]'))closePanelMenu();});
 document.body.append(app);return app;
}
function access(code){
 if(data.admin)return {ok:true,reason:'Administración'};
 if(Array.isArray(data.accesses)){const row=data.accesses.find(x=>x.service===code);return {ok:businessLive(row),reason:businessStateLabel(row)};}
 if(code==='MI_COCHERA'&&data.mc?.subscription_until&&!data.mc.suspended&&Date.parse(data.mc.subscription_until)>Date.now())return {ok:true,reason:'Vigente'};
 if(code==='MI_ALQUILER'&&data.ma?.subscription_until&&!data.ma.suspended&&Date.parse(data.ma.subscription_until)>Date.now())return {ok:true,reason:'Vigente'};
 if(code==='COBRA_YA'&&data.cy.some(x=>x.status==='ACTIVE'&&Date.parse(x.period_end)>Date.now()))return {ok:true,reason:'Vigente'};
 const ids=new Set(data.businesses.filter(b=>b.code===code).map(b=>b.id));
 for(const m of data.members){
  if(!ids.has(m.business_id)||m.status!=='ACTIVE')continue;
  if(data.subs.some(s=>s.membership_id===m.id&&s.status==='ACTIVE'&&Date.parse(s.start_at)<=Date.now()&&Date.parse(s.end_at)>Date.now()))
   return {ok:true,reason:'Vigente'};
 }
 return {ok:false,reason:'Membresía pendiente o vencida'};
}
function addReturnControl(){
 if(document.body.classList.contains('view-store'))return; // Catalogue owns its header navigation.
 if(['cobra','cochera','alquiler'].includes(document.documentElement.dataset.ccActiveModule))return; // Each module owns its single return control.
 if(!user||!session()?.jwt)return;
 let host=el('cc177-return-panel');
 if(host)return;
 host=make('div','cc177-return-panel');host.id='cc177-return-panel';
 host.append(button('← Volver a mi panel',()=>{
  host.remove();window.mc158Close?.();window.ma1611MiAlquiler?.close?.();sync();
  if(app){app.hidden=false;render();}
 },'cc166-primary'));
 host.append(button('✕',closeToHome,'cc166-secondary'));
 document.body.append(host);
}
function exitTo(fn){
 if(typeof fn!=='function')return;
 app.hidden=true;
 try{fn();addReturnControl();}
 catch(e){app.hidden=false;notice('No se pudo abrir el módulo solicitado.');}
}
function card(title,desc){
 const box=make('article','cc166-card');box.append(make('h2','',title));
 if(desc)box.append(make('p','cc166-subline',desc));return box;
}
function metric(title,num,tone){
 const c=make('div','cc166-metric '+(tone||'')),v=make('strong','',num);if(title==='Saldo real')v.setAttribute('data-cc-wallet-amount','');c.append(make('small','',title),v);return c;
}
function title(page,heading,sub){
 const h=make('div','cc166-section-title');h.append(make('h2','',heading));if(sub)h.append(make('p','',sub));page.append(h);
}
function openCatalog(){
 if(data.admin){notice('ADMIN supervisa y valida. La compra personal no forma parte del panel administrativo.');return;}
 if(typeof window.cc169OpenCatalog==='function'){window.cc169OpenCatalog();addReturnControl();return;}
 if(typeof window.cc77Store==='function'){app.hidden=true;window.cc77Store();addReturnControl();return;}
 notice('El catálogo público está temporalmente inaccesible.');
}
// An explicit second tap returns to the start without remounting a form.
function focusCurrentSection(){
 closePanelMenu();
 const workspace=app?.querySelector('.cc166-workspace');
 if(workspace)workspace.scrollTop=0;
}
function closePanelMenu(){
 app?.classList.remove('sb389-menu-open');if(streamContext&&matchMedia('(max-width:850px)').matches)app?.querySelector('.cc166-sidebar')?.setAttribute('inert','');app?.querySelector('[data-sb389-menu]')?.setAttribute('aria-expanded',String(!matchMedia('(max-width:850px)').matches&&!app?.classList.contains('sb389-collapsed')));
 app?.classList.remove('cc308-menu-open');
 el('cc308-more')?.setAttribute('aria-expanded','false');
}
function closeToHome(){
 streamContext=false;moduleReturn=null;navigationHistory=[];view='home';walletTab='summary';
 window.cy53?.close?.();window.mc158Close?.();window.ma1611MiAlquiler?.close?.();
 el('cc177-return-panel')?.remove();
 if(app){app.hidden=true;savePanelState();}
 window.cc77Home?.();
}
function moduleEntry(back){
 const fromCatalog=app.hidden&&document.body.classList.contains('view-store')&&typeof window.cc169OpenCatalog==='function';
 if(!fromCatalog&&typeof back!=='function')return false;
 streamContext=fromCatalog;
 moduleReturn={uid:user,back:typeof back==='function'?back:window.cc169OpenCatalog};
 navigationHistory=[];
 return true;
}
function nav(to,{fromModule=false}={}){
 if(to==='pending-sales'){
  if(!verified||!(data.admin||data.super))return;
  salesFilter='PAID_AWAITING_DELIVERY';orderSearch.sales='';
  to='sales';
 }
 closePanelMenu();
 if(to==='support'&&window.cc398Support){
  void window.cc398Support.open({launcher:true});
  return;
 }
 if(to==='back'){
  const prior=navigationHistory.pop();
  if(prior){view=prior.view;walletTab=prior.walletTab;streamContext=!!prior.stream;render(true);return;}
  if(moduleReturn?.uid===user){const back=moduleReturn.back;moduleReturn=null;app.hidden=true;savePanelState();back();return;}
  if(view!=='home'){view='home';walletTab='summary';render(true);return;}
  app.hidden=true;return;
 }
 if(to==='shop'){openCatalog();return;}
 if(!fromModule&&view!==to)navigationHistory.push({view,walletTab,stream:streamContext});
 if(to==='stream-operations'||to==='business:STREAM_BULLS')streamContext=true;
 else if(to==='home'||to==='businesses'||to.startsWith('business:'))streamContext=false;
 if(to==='wallet')walletTab='summary';
 view=to;render(true);
}
function notice(msg){const page=el('cc166-content');if(!page)return;const p=make('p','cc166-notice',msg);p.setAttribute('role','status');page.prepend(p);}
function mountLauncher(){
 const actions=el('cc77home')?.querySelector('.cc77top .cc77actions');
 if(!actions)return;
 let launcher=el('cc166-open-button');
 if(!launcher){
  launcher=addPanelIcon(button('Panel de control',()=>{sync();if(app){app.hidden=false;render();}},'cc166-home-launch'),'grid');
  launcher.id='cc166-open-button';actions.prepend(launcher);
 }
 launcher.hidden=!user;
}
function businessLive(row){
 return row?.status==='ACTIVE'&&(row.funding==='COURTESY'&&row.active_until===null||Date.parse(row.active_until)>Date.now());
}
function complimentaryBusiness(code){
 const row=data.accesses?.find(x=>x.service===code);
 return row?.funding==='COURTESY'&&businessLive(row);
}
function businessStateLabel(row){
 if(businessLive(row)){
  if(row.funding==='COURTESY')return row.active_until?'Cortesía hasta '+trialDate(Date.parse(row.active_until)-1):'Cortesía activa';
  return 'Vigente hasta '+trialDate(row.active_until);
 }
 if(row?.status==='SUSPENDED')return 'Suspendido';
 if(row?.status==='EXPIRED'||row?.status==='ACTIVE'&&Date.parse(row.active_until)<=Date.now())return 'Vencido · '+trialDate(row.active_until);
 if(row?.status==='PENDING')return 'Activación pendiente';
 if(!row||row.status==='UNKNOWN')return 'Vigencia por verificar';
 return 'Sin activar';
}
function accountBusinesses(person){
 if(Array.isArray(person.business_access))return services.map(([service])=>person.business_access.find(x=>x.service===service)||{service,status:'UNKNOWN'});
 return services.map(([service])=>({service,status:service==='STREAM_BULLS'?(person.paid_until&&Date.parse(person.paid_until)>Date.now()?'ACTIVE':'INACTIVE'):'UNKNOWN',active_until:service==='STREAM_BULLS'?person.paid_until:null}));
}
function accountRole(person){
 if(person.is_admin)return 'ADMIN';
 const rows=accountBusinesses(person),stream=rows.find(x=>x.service==='STREAM_BULLS');
 if(person.super_enabled&&person.role_assigned==='SUPER_RESELLER'&&businessLive(stream))return 'SUPER_RESELLER';
 return rows.some(businessLive)?'RESELLER':'AFFILIATE';
}
function ownBusinesses(){return Array.isArray(data.accesses)?data.accesses:services.map(([service])=>({service,status:access(service).ok?'ACTIVE':'INACTIVE',active_until:businessPeriod(service)?.end}));}
function userRole(){
 if(data.admin)return 'ADMIN';
 if(!verified)return 'VERIFICANDO ACCESOS';
 const active=ownBusinesses().filter(businessLive).map(x=>serviceName(x.service));
 if(data.super)return 'SÚPER RESELLER · STREAM BULL’S';
 return active.length?'RESELLER · '+active.join(' · '):'AFILIADO · SIN NEGOCIOS ACTIVOS';
}
window.cc420Role=service=>{
 if(!verified||!user||session()?.userId!==user)return 'Verificando acceso';
 if(data.admin)return 'Administrador';
 if(service==='STREAM_BULLS'&&data.super)return 'Súper reseller';
 return access(service).ok?'Reseller':'Afiliado';
};
const businessArt={
 STREAM_BULLS:'streambulls',COBRA_YA:'cobraya',MI_COCHERA:'cochera',MI_ALQUILER:'alquiler'
};
function brandBusiness(node,code){
 const brand=businessArt[code];
 if(!brand)return;
 node.dataset.brand=brand;
 const img=make('img','cc-business-mark');img.alt='';img.width=48;img.height=48;
 img.src='/assets/logo-'+brand+'-v304.avif';
 node.prepend(img);
}
function openMyBusiness(code){
 if(!verified||session()?.userId!==user||!services.some(([key])=>key===code))return;
 // Only the operator's own verified access can use a shortcut. The module rechecks it on open.
 if(data.admin||!access(code).ok||code==='STREAM_BULLS')return nav('business:'+code);
 const launch={COBRA_YA:window.cc79Cobra,MI_COCHERA:window.mc158Open,MI_ALQUILER:window.ma1611MiAlquiler?.open}[code];
 if(typeof launch!=='function'){notice('El negocio todavía se está cargando. Vuelve a intentarlo.');return;}
 exitTo(()=>launch.call(code==='MI_ALQUILER'?window.ma1611MiAlquiler:window));
}
function appendBusinessStatus(parent,rows,own=false){
 const list=make('ul','cc316-business-status');list.setAttribute('aria-label','Activación por negocio');
 const live=rows.filter(businessLive);
 const allPaid=own&&live.length>1&&live.every(row=>['VERIFIED_REAL','REAL_WALLET'].includes(row.funding));
 if(allPaid)parent.append(make('p','cc166-subline','Tus negocios vigentes se activaron con saldo real.'));
 for(const row of rows){const item=make('li',businessLive(row)?'cc316-live':'');
  brandBusiness(item,row.service);
  item.append(make('strong','',serviceName(row.service)),make('span','',businessStateLabel(row)));
  if(businessLive(row)&&row.active_until){const days=Math.ceil((Date.parse(row.active_until)-Date.now())/86400000);if(days<=7)item.append(make('small','cc316-renew-soon',days<=1?'Vence en menos de 24 horas':'Vence en '+days+' días'));}
  if(!allPaid&&businessLive(row)&&row.funding&&row.funding!=='COURTESY')item.append(make('small','',row.funding==='BONUS'?'Última activación con bono promocional':row.funding==='VERIFIED_REAL'||row.funding==='REAL_WALLET'?'Activación con saldo real':'Origen de activación registrado'));
  if(own&&verified&&!data.admin&&services.some(([code])=>code===row.service)){
   if(!businessLive(row)){
    const details=button('Ver plan',()=>{
     nav('businesses');
     const plan=el('cc166-content')?.querySelector('.cc-plan[data-brand="'+businessArt[row.service]+'"]');
     plan?.scrollIntoView({block:'center'});
     if(plan){plan.tabIndex=-1;plan.focus({preventScroll:true});}
    },'cc-open-business cc-view-plan');
    details.setAttribute('aria-label','Ver plan de '+serviceName(row.service));
    item.append(details);list.append(item);continue;
   }
   const go=button('Abrir',()=>openMyBusiness(row.service),'cc-open-business');
   go.setAttribute('aria-label','Abrir '+serviceName(row.service));
   item.append(go);
  }
  list.append(item);
 }parent.append(list);
}
const navIcons = {
 external:'document', home:'home', 'stream-operations':'screen', shop:'store', orders:'bag', codes:'key',
 wallet:'wallet', profile:'profile', support:'chat', referrals:'gift', businesses:'grid',
 admin:'people', approvals:'shield', sales:'report', recharges:'recharge',
 'recharge-mail':'mail', finance:'pay', bonuses:'gift', publish:'upload', delivery:'box',
 'delivery-admin':'box', mailboxes:'mail', 'delivery-requests':'clock'
};
function addPanelIcon(button, name){
 const icon=window.CCIcons?.node(name);
 if(icon){button.classList.add('cc-ui-icon-label');button.prepend(icon);}
 return button;
}
// All commands are built from this session's own navigation, never from a cached role.
let showFinder=null;
const menuTerms={
 orders:'pedidos compras activacion entrega',sales:'ventas pedidos entregas',wallet:'recargar saldo movimientos pagos',
 external:'vencimientos clientes perfiles',codes:'bot codigo consulta',support:'tickets ayuda chat problemas',
 businesses:'suscripciones renovar activar membresia',admin:'directorio de clientes usuarios creditos',
 shop:'comprar tienda catalogo',profile:'perfil datos contrasena celular',publish:'publicar productos servicios',
 listings:'publicaciones productos servicios stock',delivery:'credenciales accesos cuentas',
 approvals:'proveedores permisos',finance:'comisiones liquidaciones',referrals:'afiliados bonos referidos'
};
function finderField(entries,focus=false){
 const wrap=make('div','cc-find-wrap'),line=make('div','cc-find-line');
 const field=make('input');field.type='search';field.autocomplete='off';field.maxLength=72;
 field.placeholder='Buscar una sección';field.setAttribute('aria-label','Buscar una sección');
 field.autofocus=focus;
 const icon=window.CCIcons?.node('search');if(icon)line.append(icon);
 line.append(field);
 const status=make('p','cc-find-status');status.setAttribute('role','status');
 const buttons=entries.map(([node,id])=>({node,terms:searchText(node.textContent+' '+(menuTerms[id]||''))}));
 field.addEventListener('input',()=>{
  const query=searchText(field.value).split(' ');
  let count=0;
  for(const {node,terms} of buttons){
   node.hidden=!query.every(word=>terms.includes(word));
   if(!node.hidden)count++;
  }
  status.textContent=count?'':'Sin coincidencias. Prueba con otra palabra.';
 });
 wrap.append(line,status);
 const keys=e=>{
  if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='Escape'){
   e.preventDefault();e.stopPropagation();field.closest('dialog')?.close();return;
  }
  const options=buttons.filter(b=>!b.node.hidden).map(b=>b.node);
  const i=options.indexOf(e.target);
  if(i<0&&e.target!==field)return;
  if(e.key==='Enter'&&e.target===field){e.preventDefault();options[0]?.click();return;}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();
   const next=e.key==='ArrowDown'?i+1:(i<0?options.length-1:i-1);
   (options[next]||field).focus();
  }
 };
 field.addEventListener('keydown',keys);
 for(const {node} of buttons)node.addEventListener('keydown',keys);
 return wrap;
}
function finderButton(run){
 const btn=addPanelIcon(button('Buscar sección',run,'cc-find-launch'),'search');
 btn.setAttribute('aria-haspopup','dialog');btn.setAttribute('aria-keyshortcuts','Control+k Meta+k');
 btn.title='Buscar sección (Ctrl + K)';
 return btn;
}
function openFinder(groups){
 if(!verified||!user||app?.hidden||document.querySelector('dialog[open]'))return;
 const uid=user,login=session();
 const dialog=make('dialog','cc-find-modal');
 dialog.setAttribute('aria-label','Accesos del panel');
 const top=make('div','cc-find-head');
 const close=addPanelIcon(button('',()=>dialog.close(),'cc-find-close'),'close');
 close.setAttribute('aria-label','Cerrar búsqueda');
 top.append(make('h2','','Ir a una sección'),close);
 const list=make('nav','cc-find-list'),entries=[];
 list.setAttribute('aria-label','Secciones disponibles');
 function add(id,label,icon,run){
  const btn=addPanelIcon(button(label,()=>{
   dialog.close();
   if(session()!==login||session()?.userId!==uid||!verified||app?.hidden)return;
   closePanelMenu();run();
  },'cc-find-item'),icon);
  if(view===id)btn.setAttribute('aria-current','page');
  entries.push([btn,id]);list.append(btn);
 }
 for(const [,items] of groups)for(const [id,,label] of items){
  add(id,label,navIcons[id],()=>{if(view!==id||id==='shop')nav(id);});
 }
 if(!data.admin)for(const row of ownBusinesses()){
  if(!businessLive(row)||!businessArt[row.service]||row.service==='STREAM_BULLS'&&streamContext)continue;
  add('business:'+row.service,serviceName(row.service),'building',()=>openMyBusiness(row.service));
 }
 dialog.append(top,finderField(entries,true),list);
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const rect=dialog.getBoundingClientRect();
  if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();
 });
 document.body.append(dialog);dialog.showModal();
}
function quickNav(){
 const module=document.documentElement.dataset.ccActiveModule;
 // Mi Alquiler uses a modal workspace. A form above that workspace owns the keyboard.
 const dialogs=document.querySelectorAll('dialog[open],#mc158dialog,#ma1612dialog,#ma3dialog,#sb317dialog,[role="dialog"][aria-modal=true]:not(#ma1611layer)');
 if(Array.from(dialogs).some(d=>d.getClientRects().length))return false;
 const fieldId={cobra:'cy371search',cochera:'mc158search',alquiler:'ma388search'}[module];
 const focusField=field=>{
  if(!field?.getClientRects().length||field.disabled)return false;
  field.focus();field.select();return true;
 };
 if(fieldId)return focusField(el(fieldId));
 if(app?.isConnected&&!app.hidden){
  if(!verified||!showFinder||!user||session()?.userId!==user)return false;
  showFinder();return true;
 }
 if(catalogControl)return false;
 if(document.body.classList.contains('view-store')&&focusField(el('cc117-search')))return true;
 const home=el('cc77home');
 if(!home?.getClientRects().length)return false;
 home.querySelector('.cc447-shortcuts a')?.focus();return true;
}
function jumpToSection(event){
 if(!(event.ctrlKey||event.metaKey)||event.altKey||event.shiftKey||event.key?.toLowerCase()!=='k'||event.isComposing)return;
 if(event.repeat||quickNav())event.preventDefault();
}

function renderNav(){
 const menu=el('cc166-nav');menu.replaceChildren();
 // Una sola interfaz para los 4 roles. El servidor decide los permisos.
 app.classList.add('cc176-admin');
 const admin=!!data.admin,superRole=!admin&&!!data.super;
 const groups=streamContext?[
  ['STREAM BULL’S',[['stream-operations','◫','Inicio STREAM'],['external','⌁','Cuentas externas']]],
  ['OPERACIONES',verified&&admin?[['sales','◈','Supervisar pedidos'],['approvals','✓','Súper reseller'],['delivery-admin','⌁','Entregas y códigos']]:[
   ...(verified&&superRole?[['publish','▣','Mis publicaciones'],['sales','◈','Mis ventas'],['delivery','▦','Mis cuentas'],['mailboxes','✉','Mis correos'],['delivery-requests','◷','Solicitudes pendientes']]:[]),
   ...(!admin?[['shop','▣','Catálogo'],['orders','◱','Mis compras'],['codes','⌁','Obtener código']]:[])]],
  ['MI CUENTA',[['wallet','▤','Billetera'],['profile','♙','Mi perfil'],['support','✉','Soporte humano']]]
 ]:[
  ['GENERAL',[['home','◫',admin?'Resumen':'Inicio']]],
  ['OPERACIONES',[
   ...(admin?[['admin','♙','Usuarios'],['approvals','✓','Súper reseller'],
     ['sales','◈','Supervisar pedidos'],['recharges','↥','Control de recargas'],['recharge-mail','✉','Correos de depósitos'],['finance','▤','Ventas y liquidaciones'],['delivery-admin','⌁','Entregas y códigos'],['bonuses','◇','Bonos']]:[]),
   ...(superRole?[['publish','▣','Mis publicaciones'],['sales','◈','Mis ventas'],['delivery','▦','Mis cuentas'],['mailboxes','✉','Mis correos'],['delivery-requests','◷','Solicitudes pendientes']]:[]),
   ...(!admin?[['codes','⌁','Obtener código'],['shop','▣','Catálogo'],['orders','◱','Mis compras']]:[]),
   ['external','⌁','Cuentas externas'],
   ['wallet','▤','Billetera']]],
  ['MI CUENTA',[['referrals','◇','Mis referidos y ganancias'],['businesses','▦','Negocios'],['profile','♙','Mi perfil'],['support','✉','Soporte humano']]]
 ];
 showFinder=verified?()=>openFinder(groups):null;
 const primaryIds=streamContext?(admin?['stream-operations','sales','delivery-admin']:superRole?['stream-operations','sales','publish']:['stream-operations','shop','orders']):admin?['home','admin','wallet']:superRole?['home','codes','sales']:['home','codes','shop'];
 const primary=make('div','cc308-nav-primary');
 const secondary=make('div','cc308-nav-secondary');secondary.id='cc308-secondary-nav';
 for(const [heading,items] of groups){
  const others=items.filter(([id])=>!primaryIds.includes(id));
  if(others.length)secondary.append(make('p','cc176-nav-heading',heading));
  for(const [id,icon,labelText] of items){
   const selected=view===id||(id==='businesses'&&view.startsWith('business:'))||
    (id==='stream-operations'&&view==='business:STREAM_BULLS');
   const b=button('',()=>view===id?focusCurrentSection():nav(id),'cc166-navitem'+(selected?' selected':''));
   b.setAttribute('aria-current',selected?'page':'false');
   b.setAttribute('aria-label',labelText);b.title=labelText;
   const iconHolder=make('span','cc407-nav-icon');
   iconHolder.setAttribute('aria-hidden','true');
   const iconName=navIcons[id];
   iconHolder.dataset.icon=iconName;
   iconHolder.append(window.CCIcons?.node(iconName)||icon);
   b.append(iconHolder,make('span','',labelText));
   (primaryIds.includes(id)?primary:secondary).append(b);
  }
 }
 if(verified&&(view!=='home'||data.admin))secondary.prepend(finderButton(showFinder));
 const more=button('',()=>{
  const open=app.classList.toggle('cc308-menu-open');
  more.setAttribute('aria-expanded',String(open));
  if(open)secondary.querySelector('button')?.focus();
 },'cc308-more-button'+(!primaryIds.includes(view)?' selected':''));
 more.id='cc308-more';more.setAttribute('aria-label','Más opciones del panel');
 more.setAttribute('aria-expanded',String(app.classList.contains('cc308-menu-open')));
 more.setAttribute('aria-controls',secondary.id);
 const menuIcon=make('span','cc407-nav-icon');
 menuIcon.setAttribute('aria-hidden','true');
 menuIcon.append(window.CCIcons?.node('menu')||'☰');
 more.append(menuIcon,make('span','','Más'));
 menu.append(primary,secondary,more);
 app.querySelector('.sp-mobile-nav')?.remove();
 if(streamContext){
  const quick=make('nav','sp-mobile-nav');
  quick.setAttribute('aria-label','Accesos rápidos de Stream Bull’s');
  const labels=new Map([['stream-operations','Inicio'],['external','Cuentas'],
   [admin?'sales':'shop',admin?'Pedidos':'Catálogo'],['profile','Perfil']]);
  const itemsById=new Map(groups.flatMap(([,items])=>items.map(item=>[item[0],item])));
  for(const [id,label] of labels){
   const item=itemsById.get(id);
   if(!item)continue;
   const link=button('',()=>view===id?focusCurrentSection():nav(id),'sp-mobile-link');
   const glyph=make('span','');
   glyph.setAttribute('aria-hidden','true');
   glyph.append(window.CCIcons?.node(navIcons[id])||item[1]);
   link.append(glyph,make('span','',label));
   if(view===id||(id==='stream-operations'&&view==='business:STREAM_BULLS'))link.setAttribute('aria-current','page');
   quick.append(link);
  }
  app.append(quick);
 }
 const aside=el('cc166-aside-foot');aside.replaceChildren();
 aside.append(make('p','cc176-side-note',
  admin?'ADMIN · Validación y supervisión':superRole?'Súper reseller · Publicaciones y ventas':
  'Cuenta CLAN CARTAN · Accesos según membresía'));
 const role=el('cc166-role');
 role.textContent=userRole()+' · '+(verified?'Cuenta verificada':'Verificando datos…');
 const heading=app.querySelector('.cc166-top h1');
 if(heading)heading.textContent=view==='wallet'?(data.admin?'Supervisión financiera':'Mi billetera'):'CLAN CARTAN';
 const top=el('cc166-top-actions');top.replaceChildren();
 if(view!=='home'&&(navigationHistory.length||moduleReturn))
  top.append(addPanelIcon(button('Atrás',()=>nav('back'),'cc166-secondary cc177-back'),'back'));
 const localRefresh=['orders','sales','admin','recharges','recharge-mail'].includes(view)||(view==='wallet'&&(data.admin||['manual','automatic'].includes(walletTab)));
 if(view!=='home'&&!localRefresh&&view!=='bonuses'&&view!=='profile')
  top.append(addPanelIcon(button('Actualizar',()=>load({background:view==='external'}),'cc166-secondary'),'refresh'));
 top.append(addPanelIcon(button('Cerrar',closeToHome,'cc166-x'),'close'));
 applyStreamShell(top,role,heading,localRefresh);
 for(const control of top.children)
  control.title=control.getAttribute('aria-label')||control.textContent;
}
function applyStreamShell(top,role,heading,localRefresh){
 app.classList.toggle('sb389-mode',streamContext);
 const sidebar=app.querySelector('.cc166-sidebar'),brand=app.querySelector('.cc166-brand'),head=app.querySelector('.cc166-top>div:first-child'),small=head?.querySelector('small');
 app.querySelector('.sb389-back')?.remove();
 if(!streamContext){app.classList.remove('sb389-menu-open');app.querySelector('.sb389-logo')?.remove();app.querySelector('.sb389-scrim')?.remove();sidebar?.removeAttribute('inert');if(brand)brand.innerHTML='◈ <span>CLAN CARTAN<small>Panel de control</small></span>';if(small){const version=document.querySelector('meta[name=cc-deploy-version]')?.content.split('-')[0];small.textContent=['CLAN CARTAN',version,'PANEL ÚNICO'].filter(Boolean).join(' · ');}return;}
 if(brand)brand.textContent='Mi espacio';
 if(!app.querySelector('.sb389-logo')){const logo=make('img','sb389-logo');logo.src='assets/logo-streambulls-v456.webp';logo.alt='STREAM BULL’S · CLAN CARTAN';logo.width=110;logo.height=68;head?.prepend(logo);}
 if(small)small.textContent=view==='wallet'?(data.admin?'Supervisión financiera':'Mi billetera'):'Panel de control';
 if(heading)heading.replaceChildren('STREAM ',make('em','sp-header-accent','BULL’S'));
 role.textContent=(verified?(data.admin?'ADMIN · Supervisión':data.super?'SÚPER RESELLER · Publicaciones y ventas':access('STREAM_BULLS').ok?'RESELLER · Gestión y compras':'AFILIADO · Catálogo y compras'):'VERIFICANDO ACCESOS');
 top.replaceChildren();const menu=button('☰',()=>{if(!matchMedia('(max-width:850px)').matches){const collapsed=app.classList.toggle('sb389-collapsed');menu.setAttribute('aria-expanded',String(!collapsed));return;}const open=app.classList.toggle('sb389-menu-open');sidebar?.toggleAttribute('inert',!open&&matchMedia('(max-width:850px)').matches);menu.setAttribute('aria-expanded',String(open));},'sb389-menu');menu.dataset.sb389Menu='';menu.setAttribute('aria-label','Abrir menú de STREAM BULL’S');menu.setAttribute('aria-expanded',String(matchMedia('(max-width:850px)').matches?app.classList.contains('sb389-menu-open'):!app.classList.contains('sb389-collapsed')));menu.replaceChildren(window.CCIcons?.node('menu')||'☰');top.append(menu);
 if(navigationHistory.length||moduleReturn)top.append(addPanelIcon(button('Atrás',()=>{
  nav('back');
  if(!app.hidden)(app.querySelector('.sb389-back,.cc177-back')||top.querySelector('button'))?.focus({preventScroll:true});
 },'cc166-secondary sb389-back cc405-back'),'back'));
 top.append(addPanelIcon(button('Volver a CLAN CARTAN',closeToHome,'cc166-secondary sb389-exit'),'home'));
 const update=addPanelIcon(button('Actualizar',()=>void load({background:view==='external'}),'cc166-secondary cc414-refresh'),'refresh');update.setAttribute('aria-label','Actualizar datos');if(!localRefresh)top.append(update);
 const profileShortcut=button('',()=>view==='profile'?closePanelMenu():nav('profile'),'cc166-secondary sp-header-profile');
 profileShortcut.setAttribute('aria-label','Abrir mi perfil');
 profileShortcut.append(window.CCIcons?.node('profile')||'♙');
 if(view!=='profile')top.append(profileShortcut);
 if(!app.querySelector('.sb389-scrim')){const scrim=button('',()=>closePanelMenu(),'sb389-scrim');scrim.setAttribute('aria-label','Cerrar menú de STREAM BULL’S');app.append(scrim);}
 sidebar?.toggleAttribute('inert',matchMedia('(max-width:850px)').matches&&!app.classList.contains('sb389-menu-open'));
}

function businessTabs(page){
 const tabs=make('nav','cc167-tabs');tabs.setAttribute('aria-label','Negocios CLAN CARTAN');
 for(const [code] of services){
  const accessInfo=access(code),selected=view==='business:'+code;
  const tab=button('',()=>nav('business:'+code),'cc167-tab'+(selected?' selected':'')+(accessInfo.ok?'':' locked'));
  brandBusiness(tab,code);
  tab.append(make('strong','',serviceName(code)));
  tab.append(make('small','',accessInfo.ok?(complimentaryBusiness(code)?'● Cortesía activa':'● Membresía activa'):'○ No habilitado · Activar'));
  tab.setAttribute('aria-pressed',String(selected));tabs.append(tab);
 }
 page.append(tabs);
}
const movementLabels={RECHARGE:'Recarga',PURCHASE:'Compra',REFUND:'Reembolso',BONUS:'Bono',REVERSAL:'Reversión',CREDIT:'Abono',DEBIT:'Débito',PENDING:'Pendiente',CREDITED:'Acreditada',COMPLETED:'Completada',APPROVED:'Aprobada',REGISTERED:'Registrado',REJECTED:'Rechazada',PAID:'Pagado',CONFIRMED:'Confirmado'};
function movementList(page,max,offset=0){
 const box=make('div','cc166-list');
 // Las transferencias contables entre servicios no son movimientos del cliente:
 // un único saldo no debe mostrar débitos/créditos internos duplicados.
 const moves=data.moves.filter(m=>m.movement_type!=='TRANSFER').slice(offset,offset+max);
 if(!moves.length)box.append(make('p','cc166-empty',verified?'No se encontraron movimientos reales.':'Consultando movimientos…'));
 for(const m of moves){
  const row=make('div','cc166-movement'),a=make('div','');
  let dt='—';if(m.occurred_at){try{dt=new Date(m.occurred_at).toLocaleDateString('es-PE',{timeZone:'America/Lima'});}catch(_){}}
  const pending=m.affects_balance===false;
  a.append(make('small','',dt+' · '+(m.movement_type==='RECHARGE'?'Billetera única':serviceName(m.service))+' · '+(movementLabels[m.movement_type]||m.movement_type||'Movimiento')+
    (pending?' · Sin acreditar':' · '+(movementLabels[m.status]||m.status||'Registrado'))));
  a.append(make('span','',String(m.description||m.reference||'Movimiento registrado').slice(0,130)));
  row.append(a,make('strong',pending?'pending':Number(m.amount_pen)<0?'minus':'plus',
   (pending?'Sin afectar saldo · ':'')+price(m.amount_pen)));box.append(row);
 }page.append(box);
}
function adminRecords(){
 return {
  pendingDeliveries:data.orders.filter(o=>o.status==='PAID_AWAITING_DELIVERY'),
  pendingPayments:adminAccountsState==='ready'?adminAccounts.filter(a=>accountRole(a)==='AFFILIATE'):[],
  superApproved:adminAccountsState==='ready'?adminAccounts.filter(a=>!a.is_admin&&a.super_enabled):[],
  activeProducts:data.products.filter(p=>p.status==='ACTIVE')
 };
}
function adminHome(page){
 if(window.cc394AdminHome)return window.cc394AdminHome(page,nav);
 if(adminAccountsState==='idle')void loadAdminAccounts();
 if(rechargeState==='idle')void loadAdminRecharges();
 const k=adminRecords();
 const intro=make('section','cc176-intro');
 const tag=make('p','cc176-eyebrow','DIRECCIÓN / VISTA GENERAL');
 intro.append(tag);
 intro.append(make('h2','','Control de operaciones'));
 intro.append(make('p','','Revisa las tareas pendientes y la actividad de tus negocios.'));
 const shortcuts=make('details','cc304-shortcuts');
 shortcuts.append(make('summary','','Acciones rápidas'));
 const actions=make('div','cc166-actions');
 actions.append(button('Revisar pendientes',()=>nav('attention'),'cc166-secondary'));
 actions.append(button('Administrar usuarios',()=>nav('admin'),'cc166-secondary'));
 actions.append(button('Otorgar recarga',()=>openAdminGrantRecharge(),'cc166-primary'));
 actions.append(button('Otorgar bono',()=>openAdminGrantBonus(),'cc166-secondary'));
 shortcuts.append(actions);intro.append(shortcuts);page.append(intro);
 const stats=make('div','cc176-kpis');
 stats.append(metric('Usuarios registrados',adminAccountsState==='ready'?String(adminAccounts.length):'—','blue'));
 stats.append(metric('Publicaciones activas',String(k.activeProducts.length),'gold'));
 stats.append(metric('Entregas por atender',String(k.pendingDeliveries.length),'aqua'));
 stats.append(metric('Recargas por verificar',rechargeState==='ready'?String(rechargeRows.length):'—','purple'));
 page.append(stats);
 const section=make('div','cc176-dashboard-columns cc256-home-tasks');
 const tasks=card('Pendientes','Aquí aparecen solo las tareas que necesitan revisión.');
 const items=[
  [rechargeState==='ready'?rechargeRows.length:'—','Recargas por verificar','Revisar recargas',()=>nav('recharges')],
  [k.pendingDeliveries.length,'Entregas de STREAM BULL’S','Abrir ventas',()=>nav('sales')]
 ];
 let taskCount=0;
 for(const [num,heading,action,fn] of items){
  if(typeof num!=='number'||num===0)continue;
  taskCount++;
  const item=make('div','cc176-task');
  item.append(make('strong','cc176-task-count',num));
  const details=make('div','');details.append(make('strong','',heading));details.append(make('small','',num===0?'Sin pendientes':'Consulta para revisar el detalle'));
  item.append(details,button(action,fn,'cc166-secondary'));tasks.append(item);
 }
 section.append(tasks);
 if(!taskCount)tasks.append(make('p','cc166-empty',adminAccountsState==='ready'&&rechargeState==='ready'?'No hay pendientes para revisar.':'Consultando pendientes…'));
 page.append(section);
 const note=make('p','cc176-footnote',
 'STREAM BULL’S: membresía anual. El reseller se activa al pagar con su billetera; ADMIN solo autoriza la categoría Súper reseller.');
 page.append(note);
}
function adminAttention(page){
 if(adminAccountsState==='idle')void loadAdminAccounts();
 if(rechargeState==='idle')void loadAdminRecharges();
 title(page,'Atención de hoy','Prioridades reales sin aprobaciones de reseller ni pantallas duplicadas.');
 const k=adminRecords();
 const wrap=make('div','cc176-attention-grid');
 const tiles=[
  ['Recargas pendientes',rechargeState==='ready'?String(rechargeRows.length):'—',
   'Solo acreditar depósitos comprobados.','Abrir recargas',()=>nav('recharges')],
  ['Entregas por completar',String(k.pendingDeliveries.length),
   'Pedidos pagados que requieren entrega.','Ver ventas',()=>nav('sales')],
  ['Afiliados sin negocios activos',adminAccountsState==='ready'?String(k.pendingPayments.length):'—',
   'Estas cuentas no tienen una activación vigente en ninguno de los cuatro negocios.','Ver usuarios',()=>nav('admin')],
  ['Permisos Súper reseller',adminAccountsState==='ready'?String(k.superApproved.length):'—',
   'Aprobación manual ADMIN; no genera cargos ni suscripciones.','Gestionar permisos',()=>nav('approvals')]
 ];
 for(const [heading,number,desc,cta,fn] of tiles){
  const tile=card(heading,desc);tile.append(make('strong','cc176-attention-number',number),button(cta,fn,'cc166-secondary'));wrap.append(tile);
 }
 page.append(wrap);
 page.append(make('p','cc166-note','Las cifras de pedidos y publicaciones reflejan los registros consultados. Las recargas no modifican saldos hasta su verificación bancaria.'));
}
function finance(tab,{fromModule=false}={}){closePanelMenu();if(!fromModule&&(view!=='wallet'||walletTab!==tab))navigationHistory.push({view,walletTab,stream:streamContext});walletTab=tab;view='wallet';render(true);}
function overview(page){
 if(data.admin){adminHome(page);return;}
 const balance=realBalance();
 const bought=data.orders.filter(o=>o.buyer_id===user);
 const published=data.products.filter(p=>p.seller_id===user);
 const sold=data.orders.filter(o=>o.seller_id===user);
 const currentBusiness=services.filter(b=>access(b[0]).ok).length;
 const superAssigned=!data.admin&&!data.super&&access('STREAM_BULLS').ok&&data.members.some(m=>m.role==='SUPER_RESELLER');
 const resellerPending=!data.admin&&!data.super&&!data.reseller&&data.members.some(m=>m.role==='RESELLER'||m.role==='SUPER_RESELLER');
 const [heading,explain]=data.super?['Mi negocio STREAM BULL’S']:
  superAssigned?['Súper reseller · aprobación pendiente','Tu membresía está vigente. Falta que el administrador autorice tus publicaciones.']:
  data.reseller?['Mi espacio reseller']:
  resellerPending?['Elige un negocio para activar','Tus compras y tu registro se conservan.']:
  ['Bienvenido a CLAN CARTAN'];
 title(page,heading,explain);
 const hero=make('section','cc167-hero cc174-overview-hero');
 hero.setAttribute('aria-label','Accesos rápidos');
 const actions=make('div','cc167-actions');
 if(verified&&showFinder)actions.append(finderButton(showFinder));
 const destination=data.super?'publish':'external';
 actions.append(addPanelIcon(button(data.super?'Publicar servicio':'Cuentas externas',()=>nav(destination),'cc166-primary'),navIcons[destination]));
 hero.append(actions);page.append(hero);
 const stats=make('div','cc166-stats cc174-overview-stats');
 function tile(label,value,tone,id){
  const link=button('',()=>nav(id),'cc166-metric cc-metric-link '+tone);
  link.disabled=!verified;
  const icon=window.CCIcons?.node(navIcons[id]);
  const amount=make('strong','',verified?value:'—');
  if(id==='wallet')amount.setAttribute('data-cc-wallet-amount','');
  if(icon)link.append(icon);
  link.append(make('small','',label),amount);stats.append(link);
 }
 tile('Saldo real',price(balance),'aqua','wallet');
 if(data.super){
  tile('Publicaciones',String(published.length),'gold','publish');
  tile('Mis ventas',String(sold.length),'blue','sales');
 }else{
  tile('Mis compras',String(bought.length),'blue','orders');
  tile('Negocios activos',currentBusiness+' / 4','gold','businesses');
 }
 page.append(stats);
 const accessBox=card('Mis activaciones');
 accessBox.classList.add('cc-my-services');
 appendBusinessStatus(accessBox,ownBusinesses(),true);page.append(accessBox);
}
function openRecharge(){
 if(data.admin){finance('recharges');return;}
 exitTo(()=>{if(typeof window.cc116OpenRecharge==='function')window.cc116OpenRecharge();else window.cc80?.open();});
}

function adminSectionTabs(items,current,choose){
 const nav=make('nav','cc175-tabs');nav.setAttribute('aria-label','Secciones de administración');
 for(const [id,label] of items){
  const selected=current===id;
  const b=button(label,()=>{if(id===current)return focusCurrentSection();navigationHistory.push({view,walletTab,stream:streamContext});choose(id);},'cc175-tab'+(selected?' selected':''));
  b.setAttribute('aria-pressed',String(selected));nav.append(b);
 }
 return nav;
}
function safeDate(value){
 if(!value)return '—';
 try{return new Date(value).toLocaleString('es-PE',{timeZone:'America/Lima',day:'2-digit',month:'short',year:'numeric'});}
 catch(_){return '—';}
}
function adminWalletTabs(page){
 page.append(adminSectionTabs([['summary','Panel financiero'],['recharges','Recargas manuales'],['audit','Auditoría']],walletTab,id=>{walletTab=id;render(true);}));
}
async function loadAdminRecharges(force=false,background=false){
 if(!data.admin||!user||!session()?.jwt||rechargeQueueBusy)return;
 if(rechargeState==='ready'&&!force)return;
 rechargeQueueBusy=true;
 const prevState=rechargeState,prevRows=JSON.stringify(rechargeRows),prevEnabled=!!rechargeReady?.enabled;
 if(!background)rechargeState='loading';
 rechargeError='';
 const uid=user,jwt=token;
 let changed=!background;
 try{
  const [rows,ready]=await Promise.all([
   api('rpc/cc_admin_manual_recharge_queue_v184','POST',{}),
   api('rpc/cc_admin_manual_recharge_status_v189','POST',{})
  ]);
  if(user!==uid||token!==jwt||session()?.jwt!==jwt)return;
  if(!Array.isArray(rows))throw Error('No se recibió la cola de recargas');
  const nextReady=Array.isArray(ready)&&ready.length?ready[0]:{enabled:false};
  if(background&&prevState==='ready'&&view==='wallet'&&walletTab==='recharges'&&
     !!nextReady.enabled===prevEnabled&&el('cc166-content')?.querySelector(
       'input:focus,select:focus,textarea:focus,details.cc181-grant-form[open],dialog[open]'))return;
  changed=prevState!=='ready'||prevRows!==JSON.stringify(rows)||prevEnabled!==!!nextReady.enabled;
  rechargeRows=rows;rechargeReady=nextReady;rechargeState='ready';adminLastQueueFetch=Date.now();
 }catch(e){
  if(user===uid&&token===jwt){
   if(!background||prevState!=='ready'){
    rechargeState='error';rechargeError=String(e?.message||e);rechargeReady=null;changed=true;
   }
  }
 }finally{
  rechargeQueueBusy=false;
  if(changed&&user===uid&&token===jwt&&
      ((view==='wallet'&&(walletTab==='recharges'||walletTab==='summary'))||view==='home'||view==='attention'))render();
 }
}
async function adminDecideRecharge(row,approve,transaction,bank,confirmed,btn){
 if(!data.admin||!verified||rechargeSaving||!row?.request_id)return;
 const tx=String(transaction||'').trim(),origin=String(bank||'').trim();
 if(approve&&(!rechargeReady?.enabled||!confirmed||tx.length<8||tx.length>120)){
  notice('Acreditación bloqueada: verifica el dinero recibido, marca la confirmación y escribe la referencia bancaria única (8 a 120 caracteres).');return;
 }
 if(!window.confirm(approve?
  '¿Verificaste el ingreso REAL de '+price(row.amount_pen)+' y autorizas acreditarlo una sola vez?':
  '¿Rechazar esta solicitud sin acreditar dinero?'))return;
 const uid=user,jwt=token;rechargeSaving=true;btn.disabled=true;
 try{
  const result=await api('rpc/cc_admin_decide_manual_recharge_v189','POST',{
   p_request:row.request_id,p_approve:approve,
   p_bank_tx:approve?tx:null,p_bank:approve?origin:null,
   p_confirmed_received:approve?true:false
  });
  if(user!==uid||session()?.jwt!==jwt)return;
  const message=result!==true?
   'Solicitud ya procesada o sin cambio. Actualiza la cola para ver su estado.':
   approve?'Recarga verificada y acreditada por el servidor.':'Solicitud rechazada sin acreditar.';
  rechargeState='idle';auditState='idle';
  await loadAdminRecharges(true);
  if(user===uid&&session()?.jwt===jwt&&view==='wallet'&&walletTab==='recharges')notice(message);
 }catch(e){
  if(user===uid&&session()?.jwt===jwt)notice('No se procesó la recarga: '+String(e?.message||e));
 }finally{rechargeSaving=false;btn.disabled=false;}
}
function openAdminGrantRecharge(person){
 if(!data.admin)return;
 chosenAdminRecipient=person?.user_id||null;
 adminRechargeFormOpen=true;finance('recharges');
}
function openAdminGrantBonus(person){
 if(!data.admin)return;
 chosenBonusRecipient=person?.email||null;chosenBonusPerson=person||null;
 nav('bonuses');
}
async function submitAdminAssistedRecharge(target,service,amount,reference,buttonEl){
 if(!data.admin||!verified||assistedRechargeSaving||!session()?.jwt)return;
 const recipient=adminAccounts.find(x=>x.user_id===target&&!x.is_admin);
 const value=Number(amount),ref=String(reference||'').trim();
 if(ref&&(ref.length<4||ref.length>120)){notice('La referencia opcional debe tener entre 4 y 120 caracteres.');return;}
 if(!recipient||service!=='STREAM_BULLS'||
 !Number.isFinite(value)||value<5||value>1000||Math.abs(value*100-Math.round(value*100))>0.00001){
  notice('Selecciona un usuario no ADMIN, billetera compatible e importe entre S/ 1 y S/ 1000.');return;
 }
 if(!window.crypto?.randomUUID){notice('Es necesaria una conexión segura.');return;}
 if(!window.confirm('¿Registrar una recarga PENDIENTE de '+price(value)+' para '+recipient.registry_code+'? No se acreditará hasta validar el pago real.'))return;
 assistedRechargeSaving=true;buttonEl.disabled=true;syncAdminFormButtons();
 const uid=user,jwt=token,request=window.crypto.randomUUID();
 try{
  const result=await api('rpc/cc_admin_create_manual_recharge_for_user','POST',{
   p_target:recipient.user_id,p_service:service,p_amount:value,
   p_request:request,p_payer_reference:ref||null
  });
  if(user!==uid||token!==jwt||session()?.jwt!==jwt)return;
  if(result!==request)throw Error('No se confirmó el registro de la solicitud');
  rechargeState='idle';
  await loadAdminRecharges(true);
  notice('Recarga de '+recipient.registry_code+' registrada como PENDIENTE, referencia '+request.slice(0,8)+'. Debes verificar el depósito real antes de acreditarla.');
 }catch(e){
  if(user===uid&&jwt===token)notice('No se registró la recarga: '+String(e?.message||e)+'. Comprueba las solicitudes antes de reintentar.');
 }finally{assistedRechargeSaving=false;buttonEl.disabled=false;syncAdminFormButtons();}
}
function adminAssistedRechargeForm(page){
 if(adminAccountsState==='idle')void loadAdminAccounts();
 const box=card('Otorgar recarga','Selecciona al cliente registrado. Esta acción crea una solicitud manual; nunca acredita fondos sin comprobar el depósito real.');
 const details=make('details','cc181-grant-form');
 details.open=adminRechargeFormOpen||!!chosenAdminRecipient;
 details.addEventListener('toggle',()=>{adminRechargeFormOpen=details.open;});
 details.append(make('summary','','+ Otorgar recarga a usuario'));
 if(adminAccountsState==='loading'||adminAccountsState==='idle'){
  details.append(make('p','cc166-note','Cargando cuentas registradas…'));
 }else if(adminAccountsState==='error'){
  details.append(make('p','cc166-notice',adminAccountsError));
  details.append(button('Reintentar',()=>void loadAdminAccounts(true),'cc166-secondary'));
 }else{
  const users=adminAccounts.filter(p=>!p.is_admin&&p.user_id);
  if(!users.length)details.append(make('p','cc166-note','No hay usuarios habilitados para registrar recargas.'));
  else{
   const form=make('form','cc181-assist-fields');
   const uLabel=make('label','','Cuenta beneficiaria');
   const selector=document.createElement('select');
   for(const p of users){
    const opt=make('option','',(p.registry_code||'CLAN')+' · '+(p.registry_alias||p.display_name||p.email));
    opt.value=p.user_id;selector.append(opt);
   }
   if(chosenAdminRecipient&&users.some(p=>p.user_id===chosenAdminRecipient))
     selector.value=chosenAdminRecipient;
   chosenAdminRecipient=null;
   uLabel.append(selector);form.append(uLabel);
   // El identificador STREAM_BULLS es el asiento contable interno de entrada.
   // El cliente y ADMIN no eligen billeteras por negocio: el saldo es compartido.
   form.append(make('p','cc185-unified-explain','Destino: billetera única CLAN CARTAN · disponible para los cuatro negocios.'));
   const priceLabel=make('label','','Monto de recarga (S/)');
   const amount=document.createElement('input');amount.type='number';amount.min='5';amount.max='1000';amount.step='0.01';amount.value='5';amount.required=true;
   priceLabel.append(amount);form.append(priceLabel);
   const refLabel=make('label','','Referencia declarada (opcional)');
   const reference=document.createElement('input');reference.maxLength=120;reference.minLength=4;reference.placeholder='ID de depósito si existe';
   refLabel.append(reference);form.append(refLabel);
   const submit=make('button','cc166-primary','Registrar recarga pendiente');submit.type='submit';
   form.append(submit);
   form.addEventListener('submit',e=>{
    e.preventDefault();void submitAdminAssistedRecharge(selector.value,'STREAM_BULLS',amount.value,reference.value,submit);
   });
   details.append(form);
  }
 }
 if(rechargeState==='ready'&&!rechargeReady?.enabled)
   details.append(make('p','cc176-finance-warning','Aprobación manual no disponible en el servidor; no acredites hasta verificar la conexión.'));
 details.append(make('p','cc166-note','Bonos de bienvenida se otorgan aparte, en ADMIN → Bonos. No requieren ni simulan depósitos.'));
 box.append(details);page.append(box);
}
function adminRecharges(page){
 adminAssistedRechargeForm(page);
 const link=make('div','cc166-actions');link.append(button('Abrir control de recargas por REC',()=>nav('recharges'),'cc166-secondary'));page.append(link);
 const box=card('Recargas pendientes','Aprobación MANUAL: verifica el ingreso REAL en tu cuenta antes de acreditar. El envío de WhatsApp o un comprobante por sí solo no acredita saldo.');
 const actions=make('div','cc166-actions');
 actions.append(button('Actualizar pendientes',()=>void loadAdminRecharges(true),'cc166-secondary'));box.append(actions);
 if(rechargeState==='idle')void loadAdminRecharges();
 else if(rechargeState==='ready'&&Date.now()-adminLastQueueFetch>15000)void loadAdminRecharges(true,true);
 if(rechargeState==='idle'||rechargeState==='loading')box.append(make('p','cc166-note','Consultando solicitudes de recarga…'));
 else if(rechargeState==='error'){
  box.append(make('p','cc166-notice','Recargas no disponibles: '+rechargeError));
  box.append(button('Reintentar',()=>void loadAdminRecharges(true),'cc166-secondary'));
 }else{
  if(!rechargeReady?.enabled){
   box.append(make('p','cc176-finance-warning',
    '⛔ Aprobación manual no disponible: el servidor no confirmó la disponibilidad del módulo. No se modifican saldos.'));
  }
  if(rechargeReady?.enabled){
   box.append(make('p','cc166-note',
    '✅ Validación manual habilitada. Para acreditar, coteja el ingreso bancario, introduce su operación única y marca la casilla. La autorización comercial de Lemon / DALE sigue independiente.'));
  }
  box.append(metric('Solicitudes por verificar',String(rechargeRows.length),'gold'));
  if(!rechargeRows.length)box.append(make('p','cc166-empty','No hay recargas pendientes de revisión.'));
  const list=make('div','cc175-records');
  for(const row of rechargeRows.slice(0,80)){
   const item=make('article','cc176-recharge-record');
   item.dataset.requestId=String(row.request_id||'');
   const top=make('div','cc176-recharge-head'),left=make('div','');
   // Identificación de la cuenta desde auth.users + registro CLAN, NO desde el comprobante.
   const identity=make('div','cc184-recharge-identity');
   const number=Number(row.registry_no);
   const code=typeof row.registry_code==='string'&&/^CLAN[0-9]+$/.test(row.registry_code)?
     row.registry_code:(Number.isSafeInteger(number)&&number>0?'CLAN'+number:'Registro no disponible');
   const codeLine=make('div','cc184-register-line');
   codeLine.append(make('strong','cc184-code',code));
   if(Number.isSafeInteger(number)&&number>0)codeLine.append(make('span','cc184-reg-no','N.º de registro: '+number));
   identity.append(codeLine);
   if(row.registered_alias)identity.append(make('p','cc184-identity-line','Usuario: '+String(row.registered_alias)));
   identity.append(make('p','cc184-identity-line','Nombre registrado: '+String(row.registered_name||'No disponible')));
   identity.append(make('p','cc184-identity-line','Correo de la cuenta: '+String(row.registered_email||'No disponible')));
   left.append(identity);
   if(row.payer_name&&String(row.payer_name).trim()!==String(row.registered_name||'').trim())
    left.append(make('small','cc184-payer-note','Depositante declarado (NO verificado): '+String(row.payer_name)));
   left.append(make('small','','Billetera única CLAN CARTAN · '+safeDate(row.created_at)));
   left.append(make('small','cc184-request','N.º de solicitud: '+String(row.request_id||'—')));
   if(row.payer_reference)left.append(make('small','','Referencia declarada (NO verificada): '+String(row.payer_reference)));
   top.append(left,make('strong','',price(row.amount_pen)));item.append(top);
   const actions=make('div','cc166-actions');
   const review=make('details','cc176-review');
   review.append(make('summary','','Revisar comprobación bancaria'));
   const controls=make('div','cc176-recharge-fields');
   const tx=document.createElement('input');tx.maxLength=120;tx.placeholder='Referencia única de operación bancaria (mín. 8)';
   tx.setAttribute('aria-label','ID del depósito bancario verificado');
   const bank=document.createElement('input');bank.maxLength=64;bank.placeholder='Banco de origen (opcional)';
   bank.setAttribute('aria-label','Banco de origen');
   const label=make('label','cc176-verify-label');
   const checkbox=document.createElement('input');checkbox.type='checkbox';
   label.append(checkbox,document.createTextNode(' He comprobado el ingreso REAL en la cuenta autorizada.'));
   const approve=button('Aprobar y acreditar',()=>void adminDecideRecharge(row,true,tx.value,bank.value,checkbox.checked,approve),'cc166-primary');
   approve.disabled=!rechargeReady?.enabled;
   if(approve.disabled){
    approve.title='Bloqueado: el servidor no ha confirmado el módulo de aprobación manual.';
    const reasonId='cc188-recharge-block-'+String(row.request_id).replace(/[^a-z0-9-]/gi,'');
    approve.setAttribute('aria-describedby',reasonId);
    const reason=make('small','cc176-finance-warning',
      '⛔ Módulo manual no confirmado. Actualiza pendientes y verifica el estado del servidor.');
    reason.id=reasonId;
    controls.append(reason);
   }
   controls.append(tx,bank,label,approve);
   review.append(controls);actions.append(review);
   const reject=button('Rechazar solicitud',()=>void adminDecideRecharge(row,false,'','',false,reject),'cc166-secondary');
   actions.append(reject);item.append(actions);list.append(item);
  }
  box.append(list);
 }
 page.append(box);
}

async function loadAdminAudit(force=false){
 if(!data.admin||!user||!session()?.jwt)return;
 if(auditState==='loading'||(auditState==='ready'&&!force))return;
 auditState='loading';auditError='';
 const uid=user,jwt=token;
 try{
  const [summary,rows]=await Promise.all([
   api('rpc/cc_admin_financial_summary','POST',{}),
   api('rpc/cc_admin_wallet_financial_audit','POST',{p_before_id:null,p_limit:30})
  ]);
  if(user!==uid||token!==jwt||session()?.jwt!==jwt)return;
  if(!summary||typeof summary!=='object'||Array.isArray(summary)||!Array.isArray(rows))throw Error('Contabilidad no disponible');
  auditData=summary;auditRows=rows;auditState='ready';
 }catch(e){if(user===uid&&token===jwt){auditState='error';auditError=String(e?.message||e);}}
 finally{if(user===uid&&token===jwt&&view==='wallet'&&['summary','audit'].includes(walletTab))render();}
}
function adminAudit(page){
 if(auditState==='idle')void loadAdminAudit();
 const box=card('Auditoría financiera','Ingresos verificados, bonos y saldos auditados. Este informe no sustituye la conciliación bancaria.');
 const actions=make('div','cc166-actions');
 actions.append(button('Actualizar auditoría',()=>void loadAdminAudit(true),'cc166-secondary'));box.append(actions);
 if(auditState==='idle'||auditState==='loading')box.append(make('p','cc166-note','Consultando operaciones verificadas…'));
 else if(auditState==='error')box.append(make('p','cc166-notice','No se pudo obtener la auditoría: '+auditError));
 else{
  const stats=make('div','cc166-stats cc175-financial-stats');
  for(const [label,key] of [
    ['Recargas recibidas','cash_received_pen'],
    ['Consumo pagado','paid_service_consumption_pen'],
    ['Saldo real pendiente','real_wallet_liability_pen']
  ])stats.append(metric(label,price(auditData?.[key]??0),'aqua'));
  box.append(stats);
  const details=make('details','cc175-financial-details');
  details.append(make('summary','','Ver desglose de bonos y reembolsos'));
  for(const [label,key] of [
   ['Bonos gratuitos otorgados','free_bonus_granted_pen'],
   ['Bonos disponibles','free_bonus_available_pen'],
   ['Bonos consumidos','free_bonus_consumed_pen'],
   ['Reembolsos de servicios','refunded_service_pen']
  ])details.append(make('p','cc166-note',label+': '+price(auditData?.[key]??0)));
  box.append(details);
  const history=make('h3','cc175-list-heading','Últimos movimientos auditados');box.append(history);
  if(!auditRows.length)box.append(make('p','cc166-empty','Sin movimientos registrados en la auditoría.'));
  else{
   const list=make('div','cc175-records');
   for(const item of auditRows){
    const line=make('article','cc175-record'),left=make('div','');
    left.append(make('strong','',String(item.concept||item.event_type||'Movimiento')));
    left.append(make('small','',safeDate(item.recorded_at)+' · '+serviceName(item.service)+' · '+String(item.status||'')));
    left.append(make('small','','Referencia: '+String(item.reference||'—')));
    const right=make('div','cc175-record-amount');
    right.append(make('strong','',price(item.amount_pen)));
    right.append(make('small','','Saldo '+price(item.balance_before)+' → '+price(item.balance_after)));
    line.append(left,right);list.append(line);
   }
   box.append(list);
  }
 }
 page.append(box);
}
async function loadAutoRechargeMethods(force=false){
 if(autoState==='loading'||(autoState==='ready'&&!force)||!verified)return;
 autoState='loading';autoError='';const uid=user,jwt=token;
 try{
  const items=await api('rpc/cc_auto_topup_method_status','POST',{});
  if(user!==uid||token!==jwt||session()?.jwt!==jwt)return;
  if(!Array.isArray(items))throw Error('Estado automático no verificado');
  autoMethods=items;autoState='ready';
 }catch(e){if(uid===user&&jwt===token){autoState='error';autoError=String(e?.message||e);}}
 finally{if(uid===user&&jwt===token&&view==='wallet'&&walletTab==='automatic')render();}
}
let autoRecRows=[],autoRecState='idle',autoRecError='',autoRecBusy=false;
async function loadAutoRecRows(force=false){
 if(!verified||!user||!session()?.jwt||autoRecBusy||autoRecState==='ready'&&!force)return;
 autoRecBusy=true;autoRecState='loading';autoRecError='';
 const uid=user,jwt=token;
 try{
  const response=await api('rpc/cc_recharge_my_requests','POST',{});
  if(uid!==user||jwt!==token||session()?.jwt!==jwt)return;
  if(!response||!Array.isArray(response.requests))throw Error('Historial REC no disponible');
  autoRecRows=response.requests.filter(r=>r.origin==='TOPUP').slice(0,12);
  autoRecState='ready';
 }catch(e){if(uid===user&&jwt===token){autoRecState='error';autoRecError=String(e?.message||e);}}
 finally{autoRecBusy=false;if(uid===user&&jwt===token&&view==='wallet'&&walletTab==='automatic')render();}
}
function autoRecHistory(box){
 if(autoRecState==='idle')void loadAutoRecRows();
 const title=make('h3','','Mis solicitudes REC');title.style.marginTop='18px';box.append(title);
 if(autoRecState==='loading')box.append(make('p','cc166-note','Consultando solicitudes vinculadas a tu cuenta…'));
 else if(autoRecState==='error')box.append(make('p','cc166-notice','No se pudo consultar el historial: '+autoRecError));
 else if(!autoRecRows.length)box.append(make('p','cc166-note','Todavía no tienes solicitudes REC registradas.'));
 else{
  const list=make('div','cc177-auto-methods');
  for(const r of autoRecRows){
   const item=make('article','cc177-provider');
   const top=make('div','cc166-actions');
   top.append(make('strong','',String(r.rec_code||'REC')));
   top.append(make('strong','',price(r.requested_pen)));
   item.append(top);
   const state=String(r.status||'PENDING').toUpperCase();
   const stateName=state==='CREDITED'||state==='APPROVED'?'Acreditada':state==='PENDING'?'Pendiente de verificación':state==='EXPIRED'?'Vencida':state==='REJECTED'?'Rechazada':'Estado: '+state;
   item.append(make('small','',stateName+' · '+safeDate(r.created_at)));
   if(state==='PENDING')item.append(make('p','cc166-note','Solicitud en revisión. No realices un nuevo depósito usando una referencia anterior.'));
   list.append(item);
  }
  box.append(list);
 }
 box.append(button('Actualizar mis solicitudes',()=>void loadAutoRecRows(true),'cc166-secondary'));
}
function personalAutoRecharge(page){
 if(autoState==='idle')void loadAutoRechargeMethods();
 const box=card('Recarga automática','Solicita una recarga desde S/ 5. Todo el proceso se mantiene dentro de esta pestaña.');
 const intro=make('div','cc177-auto-intro');
 intro.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:10px;margin:14px 0';
 for(const [title,description] of [
  ['01 · Solicita','Elige el importe y recibe tu código REC vinculado a tu cuenta CLAN.'],
  ['02 · Deposita','Paga el monto exacto desde tu cuenta personal dentro de 15 minutos.'],
  ['03 · Validación','ADMIN verifica el depósito y acredita una sola vez el saldo.']
 ]){
  const item=make('div','cc177-auto-step');item.style.cssText='border:1px solid var(--cc-border,rgba(130,145,165,.25));border-radius:14px;padding:14px;min-width:0';
  item.append(make('strong','',title),make('p','cc166-note',description));intro.append(item);
 }
 box.append(intro);
 const entry=make('div','cc177-auto-entry');
 entry.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:end;margin:16px 0';
 const amountLabel=make('label','','Monto de recarga (S/)');
 const amountInput=document.createElement('input');amountInput.type='number';amountInput.min='5';amountInput.max='1000';amountInput.step='0.01';amountInput.value='10';amountInput.required=true;amountInput.setAttribute('aria-label','Monto de recarga automática');amountInput.style.cssText='width:100%;min-height:40px';
 amountLabel.append(amountInput);entry.append(amountLabel);
 const qrAction=button('Generar REC y ver QR Lemon',async()=>{
  const v=Number(amountInput.value);
  if(!Number.isFinite(v)||v<5||v>1000||Math.abs(v*100-Math.round(v*100))>0.0001){notice('El importe debe estar entre S/ 5 y S/ 1,000.');return;}
  if(qrAction.disabled)return;
  qrAction.disabled=true;qrAction.textContent='Generando solicitud…';
  try{
   const requestId=crypto.randomUUID();
   const rec=await api('rpc/cc_recharge_create','POST',{p_request:requestId,p_amount_pen:v,p_receiver:'LEMON_DALE'});
   if(!rec||!rec.rec_code)throw Error('No se generó el código REC');
   const modal=make('dialog','cc183-qr-dialog');modal.setAttribute('aria-label','Solicitud Lemon '+rec.rec_code);
   modal.append(make('h3','','Solicitud Lemon / DALE'),make('strong','',String(rec.rec_code)),make('p','',price(v)));
   const img=document.createElement('img');img.src='assets/qr-dale-gianfranco.svg';img.alt='QR Lemon / DALE del titular';img.width=320;img.height=320;
   img.style.cssText='width:min(100%,320px);height:auto;display:block;margin:12px auto;background:white;border-radius:12px';modal.append(img);
   modal.append(make('p','cc166-qr-warning','Verifica en tu aplicación el nombre del destinatario antes de pagar. Deposita el importe exacto dentro de 15 minutos. Guarda el comprobante y código de operación. El código REC no se transmite en el QR ni en el correo: ADMIN verificará el depósito antes de acreditar saldo. Si vence, no pagues con este REC.'));
   modal.append(button('Cerrar',()=>{modal.close();modal.remove();},'cc166-secondary'));
   modal.addEventListener('close',()=>modal.remove(),{once:true});document.body.append(modal);
   if(typeof modal.showModal==='function')modal.showModal();else modal.open=true;
   autoRecState='idle';void loadAutoRecRows(true);
  }catch(e){notice('No se pudo generar la solicitud: '+String(e?.message||e));}
  finally{qrAction.disabled=false;qrAction.textContent='Generar REC y ver QR Lemon';}
 },'cc166-primary');
 entry.append(qrAction);box.append(entry);
 box.append(make('p','cc166-note','Lemon asistido: solicitud REC real, depósito a QR personal y validación por ADMIN. No existe acreditación automática por correo.'));
 const warning=make('p','cc166-note','Seguridad: una solicitud pendiente por usuario, un depósito por REC y un ID de operación que no se reutiliza. Si el pago es ambiguo o llega fuera de plazo, lo revisa el ADMIN.');
 box.append(warning);
 if(autoState==='idle'||autoState==='loading')box.append(make('p','cc166-note','Comprobando conexiones de pago…'));
 else if(autoState==='error'){
  box.append(make('p','cc166-notice','No se pudo verificar disponibilidad: '+autoError));
  box.append(button('Reintentar',()=>void loadAutoRechargeMethods(true),'cc166-secondary'));
 }else{
  const grid=make('div','cc177-auto-methods');
  for(const provider of autoMethods){
   const line=make('article','cc177-provider');
   const name=String(provider.provider||'Proveedor');
   line.append(make('strong','',name==='LEMON_DALE'?'Lemon / DALE':name==='BINANCE'?'Binance Pay':name));
   line.append(make('p','',String(provider.status_text||'Sin confirmación del proveedor')));
   line.append(make('span',provider.enabled?'cc177-state-ready':'cc177-state-pending',
    provider.enabled?'Conexión informada como disponible':'Pendiente de verificación'));
   // No habilitar cobros con solo una bandera: se necesita conciliación y liquidación verificadas.
   grid.append(line);
  }
  if(!autoMethods.length)grid.append(make('p','cc166-empty','Aún no hay medios automáticos conectados.'));
  box.append(grid);
 }
 autoRecHistory(box);
 const actions=make('div','cc166-actions');
 actions.append(button('Actualizar disponibilidad',()=>void loadAutoRechargeMethods(true),'cc166-secondary'));
 actions.append(button('Recargar manualmente',()=>{walletTab='manual';render();},'cc166-primary'));
 box.append(actions);
 box.append(make('small','cc166-note','Las solicitudes Lemon asistidas vencen a los 15 minutos. El estado automático del proveedor es independiente de esta modalidad con aprobación administrativa.'));
 page.append(box);
}

async function loadOwnPendingRequest(force=false,background=false){
 if(!verified||!user||!session()?.jwt||ownPendingBusy)return;
 if(ownPendingState==='ready'&&!force)return;
 ownPendingBusy=true;
 const previous=ownPending,previousState=ownPendingState;
 if(!background)ownPendingState='loading';
 ownPendingError='';
 const uid=user,jwt=token,seq=serial;
 let changed=!background,creditChanged=false;
 try{
  // Consulta última solicitud propia (PENDING / APPROVED / REJECTED) bajo RLS.
  const result=await api('cc_manual_recharge_requests?select=id,service,amount_pen,status,created_at,payer_reference&user_id=eq.'+
   enc(uid)+'&order=created_at.desc&limit=1','GET');
  if(!active(uid,jwt,seq))return;
  if(!Array.isArray(result))throw Error('La respuesta de solicitudes no es válida');
  const next=result[0]||null;
  changed=previousState!=='ready'||String(previous?.id||'')!==String(next?.id||'')||
   String(previous?.status||'')!==String(next?.status||'')||
   Number(previous?.amount_pen||0)!==Number(next?.amount_pen||0);
  creditChanged=!!previous&&previous.status==='PENDING'&&next?.id===previous.id&&next.status==='APPROVED';
  ownPending=next;ownPendingState='ready';
 }catch(e){
  if(active(uid,jwt,seq)&&(!background||previousState!=='ready')){
   ownPendingError=String(e?.message||e);ownPendingState='error';changed=true;
  }
 }finally{
  ownPendingBusy=false;
  if(active(uid,jwt,seq)){
   if(creditChanged)void load({background:true});
   else if(changed&&view==='wallet'&&walletTab==='manual'&&!el('cc166-content')?.querySelector('.cc321-root'))render();
  }
 }
}
function updateBalanceLabels(wallet){
 if(wallet?.available_pen==null||!Number.isFinite(Number(wallet.available_pen)))return;
 // Server timestamps change on every poll. Only update the visible balance.
 const next=price(realBalance());
 for(const label of app.querySelectorAll('[data-cc-wallet-amount]')){
  if(label.textContent!==next)label.textContent=next;
 }
}
async function refreshOwnWalletBalance(){
 if(!verified||!user||!session()?.jwt||busy||ownBalancePollBusy||data.admin)return;
 ownBalancePollBusy=true;
 const uid=user,jwt=token;
 try{
  const wallet=await (window.cc326Wallet?.refresh(true)||api('rpc/cc_finance_wallet','POST',{}));
  if(user!==uid||token!==jwt||session()?.jwt!==jwt||!verified)return;
  if(wallet?.available_pen==null||!Number.isFinite(Number(wallet.available_pen)))return;
  data.financeWallet=wallet;
  updateBalanceLabels(wallet);
 }catch(_){ /* Fallo de red: conservar el saldo verificado anterior, no inventar créditos. */ }
 finally{ownBalancePollBusy=false;}
}
async function loadOwnRechargeIdentity(force=false){
 if(!verified||!user||!session()?.jwt)return;
 if(ownIdentityState==='loading'||(ownIdentityState==='ready'&&!force))return;
 ownIdentityState='loading';ownIdentityError='';
 const uid=user,jwt=token,seq=serial;
 try{
  // El servidor proporciona CLAN, nombre y correo de auth.uid(); nunca se adivina el CLAN.
  const result=await api('rpc/cc_portal_my_recharge_identity_v187','POST',{});
  if(!active(uid,jwt,seq))return;
  if(!result||result.user_id!==uid||
     !/^CLAN[1-9][0-9]*$/.test(String(result.registry_code||''))||
     !String(result.registered_name||'').trim()||
     !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(result.registered_email||'')))
    throw Error('No se pudieron verificar los datos de esta cuenta');
  ownRechargeIdentity=result;ownIdentityState='ready';
 }catch(e){
  if(active(uid,jwt,seq)){ownRechargeIdentity=null;ownIdentityError=String(e?.message||e);ownIdentityState='error';}
 }finally{
  if(active(uid,jwt,seq)&&view==='wallet'&&walletTab==='manual')render();
 }
}
function whatsappPaidUrl(request){
 const id=String(request?.id||'');
 const person=ownRechargeIdentity;
 if(!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(id)||
    ownIdentityState!=='ready'||!person||person.user_id!==user||
    !/^CLAN[1-9][0-9]*$/.test(String(person.registry_code||''))||
    !Number.isFinite(Number(request.amount_pen))||Number(request.amount_pen)<=0)return '';
 const msg=[
  '✅ *YA PAGUÉ – ('+person.registry_code+')*',
  '',
  '🧾 *SOLICITUD:* '+id,
  '',
  '👤 *Cuenta:* '+String(person.registered_name).trim(),
  '',
  '📧 *Correo:* '+String(person.registered_email).trim(),
  '',
  '💰 *Importe solicitado:* '+price(request.amount_pen),
  '',
  '📎 *Te envío mi comprobante de pago para su verificación.*'
 ].join('\n');
 return 'https://wa.me/51923319637?text='+encodeURIComponent(msg);
}
function whatsappPendingButton(request){
 const link=make('a','cc183-whatsapp','WhatsApp · YA PAGUÉ, enviar comprobante');
 const url=whatsappPaidUrl(request);
 if(!url)return make('p','cc166-notice','No se puede preparar el mensaje sin verificar CLAN y los datos del titular.');
 link.href=url;link.target='_blank';link.rel='noopener noreferrer';
 link.setAttribute('aria-label','Avisar a ADMIN por WhatsApp la solicitud '+request.id);
 return link;
}
function qrReferenceCards(){
 const section=make('section','cc183-qr-options');
 section.append(make('h3','','Métodos y QR'));
 section.append(make('p','cc166-note','Son QR personales de referencia conservados del portal anterior. Los cobros comerciales siguen sin autorización verificada. No envíes dinero para activar una recarga hasta que ADMIN confirme un método autorizado.'));
 const grid=make('div','cc183-method-grid');
 const methods=[
  {id:'lemon',title:'Yape / Lemon',label:'QR Lemon / DALE',
   image:'assets/qr-dale-gianfranco.svg',
   alt:'Código QR personal de Lemon/DALE',
   notice:'Este QR pertenece a Lemon/DALE; NO es un QR de Yape. El escáner Yape puede no aceptarlo. La recepción comercial está inhabilitada y este QR no debe utilizarse todavía para recargas comerciales.'},
  {id:'binance',title:'Binance Pay',label:'QR Binance personal',
   image:'assets/qr-binance-personal.png?v=147',
   alt:'Código QR personal de Binance Pay',
   notice:'QR Binance personal. Binance Pay utiliza criptoactivos (USDT), no soles; no hay cotización verificada vigente ni autorización comercial. No envíes fondos para acreditar soles hasta que se habilite el cobro correspondiente.'}
 ];
 for(const m of methods){
  const item=make('article','cc183-method-card');
  item.append(make('strong','',m.title),make('small','',m.label));
  const open=button('Ver QR',()=>{
   const modal=make('dialog','cc183-qr-dialog');
   modal.setAttribute('aria-label','Vista del '+m.label);
   modal.append(make('h3','',m.label));
   const img=document.createElement('img');
   img.src=m.image;img.alt=m.alt;img.loading='eager';
   img.width=320;img.height=320;
   modal.append(img,make('p','cc183-qr-warning',m.notice));
   const done=button('✕ Cerrar QR',()=>{modal.close();modal.remove();},'cc166-secondary');
   modal.append(done);
   modal.addEventListener('close',()=>modal.remove(),{once:true});
   modal.addEventListener('click',e=>{if(e.target===modal){modal.close();modal.remove();}});
   document.body.append(modal);
   if(typeof modal.showModal==='function')modal.showModal();else modal.open=true;
  },'cc166-secondary cc183-qr-button');
  item.append(open);grid.append(item);
 }
 section.append(grid);
 return section;
}
async function submitAccountRecharge(service,amount,reference,otherPayer,btn){
 if(personalTopupSaving||!verified||!session()?.jwt)return;
 if(ownPending?.status==='PENDING'){
  notice('Ya tienes una recarga pendiente en tu billetera única. Usa su número para informar el comprobante.');return;
 }
 const value=Number(amount),name=String(otherPayer||data.profile?.full_name||session()?.displayName||'').trim().replace(/\s+/g,' ');
 if(service!=='STREAM_BULLS'
  ||!Number.isFinite(value)||value<5||value>1000||Math.abs(value*100-Math.round(value*100))>0.0001){
  notice('Ingresa un importe válido de S/ 5 a S/ 1,000 para tu billetera única.');return;
 }
 if(name.length<5||name.length>120||!name.includes(' ')){
  notice('Completa tu nombre y apellido una sola vez en Mi perfil para registrar recargas.');return;
 }
 const ref=String(reference||'').trim();
 if(ref&&(!/^.{4,120}$/.test(ref))){notice('La referencia debe tener entre 4 y 120 caracteres.');return;}
 if(!window.confirm('¿Solicitar '+price(value)+' para la billetera única CLAN CARTAN? La recarga quedará PENDIENTE hasta verificar el depósito.'))return;
 personalTopupSaving=true;btn.disabled=true;const uid=user,jwt=token;
 try{
  const result=await api('rpc/cc_submit_manual_recharge','POST',{
   p_service:service,p_amount:value,p_payer_name:name,p_payer_reference:ref||null
  });
  if(user!==uid||token!==jwt||session()?.jwt!==jwt)return;
  if(!result)throw Error('No se confirmó la solicitud');
  const id=String(result);
  // Mostrar inmediatamente el identificador exacto devuelto por el servidor.
  ownPending={id,service,amount_pen:value,status:'PENDING',payer_reference:ref};
  ownPendingState='ready';render();
  notice('Solicitud '+id+' registrada como PENDIENTE. Usa «Ya pagué» para avisar por WhatsApp y adjunta allí el comprobante. El ADMIN verificará el ingreso real.');
 }catch(e){
  if(uid===user&&jwt===token)notice('Solicitud no registrada: '+String(e?.message||e));
 }finally{personalTopupSaving=false;btn.disabled=false;}
}
function personalManualRecharge(page){
 if(typeof window.cc321Render==='function'){window.cc321Render(page,'manual',moduleContext(mode=>finance(mode)));return;}

 if(ownPendingState==='idle')void loadOwnPendingRequest();
 if(ownPending?.status==='PENDING'&&ownIdentityState==='idle')void loadOwnRechargeIdentity();
 const box=card('Solicitar recarga manual',
  'La cuenta beneficiaria es la misma con la que iniciaste sesión. No vuelvas a escribir tu usuario.');
 const accountName=String(data.profile?.full_name||session()?.displayName||'').trim();
 box.append(make('p','cc177-identity-notice','Beneficiario: '+(accountName||'Tu usuario registrado')+' · ID de cuenta verificado'));
 if(ownPendingState==='loading')box.append(make('p','cc166-note','Consultando si tienes recargas pendientes…'));
 else if(ownPendingState==='error'){
  box.append(make('p','cc166-notice','No se pudo consultar el estado de recargas: '+ownPendingError));
  box.append(button('Consultar pendientes',()=>void loadOwnPendingRequest(true),'cc166-secondary'));
 }else if(ownPending?.status==='PENDING'){
  const pending=make('section','cc183-pending');
  pending.append(make('strong','','Solicitud registrada · PENDIENTE DE VALIDACIÓN'));
  pending.append(make('p','','N.º de solicitud: '+String(ownPending.id)));
  pending.append(make('p','','Billetera única CLAN CARTAN · '+price(ownPending.amount_pen)));
  if(ownIdentityState==='ready')pending.append(whatsappPendingButton(ownPending));
  else if(ownIdentityState==='error'){
   pending.append(make('p','cc166-notice','No se verificó tu identidad CLAN: '+ownIdentityError));
   pending.append(button('Reintentar identidad',()=>void loadOwnRechargeIdentity(true),'cc166-secondary'));
  }else pending.append(make('p','cc166-note','Verificando tu número CLAN, nombre y correo…'));
  pending.append(make('small','','El botón abre WhatsApp con tu número de solicitud. Adjunta el comprobante en el chat; el mensaje no acredita el saldo.'));
  const refresh=button('Actualizar estado',()=>void loadOwnPendingRequest(true),'cc166-secondary');
  pending.append(refresh);
  box.append(pending);
 }else if(ownPending?.status==='APPROVED'){
  const approved=make('section','cc183-pending');
  approved.append(make('strong','cc177-state-ready','✅ Recarga aprobada y acreditada'));
  approved.append(make('p','','Importe: '+price(ownPending.amount_pen)));
  approved.append(make('p','','Solicitud: '+String(ownPending.id)));
  approved.append(make('small','','El saldo disponible puede ser menor si ya realizaste compras o renovaciones.'));
  approved.append(button('Ver saldo actualizado',()=>{walletTab='summary';render();void load();},'cc166-primary'));
  box.append(approved);
 }else if(ownPending?.status==='REJECTED'){
  const rejected=make('section','cc183-pending');
  rejected.append(make('strong','','Solicitud rechazada'));
  rejected.append(make('p','','N.º de solicitud: '+String(ownPending.id)));
  rejected.append(make('small','','Esta solicitud se cerró sin acreditar saldo. Puedes registrar otra.'));
  box.append(rejected);
 }

 const form=make('form','cc177-recharge-form');
 form.append(make('p','cc185-unified-explain','Se recarga una sola vez a tu billetera CLAN CARTAN. El saldo disponible es el mismo para comprar y activar servicios de los cuatro negocios.'));
 const amountLabel=make('label','','Importe (S/)');
 const amount=document.createElement('input');amount.type='number';amount.min='5';amount.max='1000';amount.step='0.01';amount.value='5';amount.required=true;
 amountLabel.append(amount);form.append(amountLabel);
 const referenceLabel=make('label','','Referencia bancaria (si ya depositaste)');
 const reference=document.createElement('input');reference.maxLength=120;reference.placeholder='Número de operación';
 referenceLabel.append(reference);form.append(referenceLabel);
 const thirdParty=make('details','cc177-third-party');
 thirdParty.append(make('summary','','¿El depósito lo hizo otra persona?'));
 const otherLabel=make('label','','Nombre del depositante diferente al titular');
 const otherName=document.createElement('input');otherName.maxLength=120;
 otherLabel.append(otherName);thirdParty.append(otherLabel);form.append(thirdParty);
 if(!accountName||!accountName.includes(' ')){
  const info=make('p','cc176-finance-warning','Completa tu nombre y apellido una sola vez en Mi perfil para utilizar recargas manuales.');
  info.append(button('Ir a Mi perfil',()=>nav('profile'),'cc166-secondary'));box.append(info);
 }
 const submit=make('button','cc166-primary','Registrar solicitud');submit.type='submit';
 const sync=()=>{
  const waiting=ownPendingState==='loading'||ownPending?.status==='PENDING';
  submit.disabled=!!waiting||personalTopupSaving;
  submit.textContent=waiting&&ownPending?.status==='PENDING'?'Ya tienes una solicitud pendiente':'Registrar solicitud';
 };
 sync();form.append(submit);
 form.addEventListener('submit',e=>{
  e.preventDefault();
  void submitAccountRecharge('STREAM_BULLS',amount.value,reference.value,otherName.value,submit);
 });
 box.append(form);
 box.append(make('p','cc166-note','Recarga manual: PENDIENTE hasta que ADMIN compruebe el ingreso. El QR y el aviso por WhatsApp no son confirmación del depósito ni habilitan recargas automáticas.'));
 page.append(box);
}
function wallet(page){
 page.append(make('p','cc401-wallet-intro',data.admin?'Recargas, fondos comunes y auditoría de la plataforma.':'Un solo saldo real para tus cuatro negocios.'));
 if(data.admin){
  adminWalletTabs(page);
  if(walletTab==='recharges'){adminRecharges(page);return;}
  if(walletTab==='audit'){adminAudit(page);return;}
  if(rechargeState==='idle')void loadAdminRecharges();
  if(auditState==='idle')void loadAdminAudit();
  const summary=card('Resumen financiero','Consulta los importes verificados de la plataforma.');
  summary.append(button('Actualizar resumen',()=>void loadAdminAudit(true),'cc166-secondary'));
  if(auditState==='ready'){
   const stats=make('div','cc166-stats');
   for(const [caption,key] of [
    ['Recargas recibidas','cash_received_pen'],['Consumo pagado','paid_service_consumption_pen'],
    ['Saldo real pendiente','real_wallet_liability_pen']
   ])stats.append(metric(caption,price(auditData?.[key]??0),'aqua'));
   summary.append(stats);
   summary.append(make('p','cc166-note','Los bonos de activación se gestionan por separado desde Bonos.'));
  }else if(auditState==='error')summary.append(make('p','cc166-notice','No se pudo consultar el resumen. Pulsa Actualizar resumen para reintentar.'));
  else summary.append(make('p','cc166-note','Consultando el resumen financiero…'));
  page.append(summary);return;
 }
 if(walletTab==='summary')page.append(walletBalancesPanel(false));
 const tabs=adminSectionTabs([
  ['summary','Resumen'],['manual','Recarga manual'],['automatic','Recarga automática'],['movements','Movimientos']
 ],walletTab,id=>{walletTab=id;walletMovementPage=0;render(true);});tabs.classList.add('cc401-wallet-tabs');tabs.querySelectorAll('button').forEach((b,i)=>b.prepend(walletIcon(['summary','manual','automatic','movements'][i])));tabs.setAttribute('aria-label','Secciones de mi billetera');page.append(tabs);
 if(['manual','automatic'].includes(walletTab)&&typeof window.cc321Render==='function'){window.cc321Render(page,walletTab,moduleContext(mode=>finance(mode)));return;}
 if(walletTab==='manual'){personalManualRecharge(page);return;}
 if(walletTab==='automatic'){personalAutoRecharge(page);return;}
 if(walletTab==='movements'){
  const total=data.moves.filter(m=>m.movement_type!=='TRANSFER').length,size=8;walletMovementPage=Math.max(0,Math.min(walletMovementPage,Math.ceil(total/size)-1));
  const box=card('Movimientos','Solicitudes y operaciones consultadas de tu billetera.');movementList(box,size,walletMovementPage*size);
  if(total>size){const pager=make('nav','cc401-wallet-pager');pager.setAttribute('aria-label','Páginas de movimientos');const prev=button('← Anteriores',()=>{walletMovementPage--;render();},'cc166-secondary'),next=button('Siguientes →',()=>{walletMovementPage++;render();},'cc166-secondary');prev.disabled=walletMovementPage===0;next.disabled=(walletMovementPage+1)*size>=total;pager.append(prev,make('span','',String(walletMovementPage*size+1)+'–'+Math.min((walletMovementPage+1)*size,total)+' de '+total+' consultados'),next);box.append(pager);}page.append(box);return;
 }
 if(Number(data.financeWallet?.pending_reversal_pen)>0)page.append(make('p','cc166-note','El saldo real disponible ya descuenta '+price(data.financeWallet.pending_reversal_pen)+' por operaciones anuladas.'));
 const latest=card('Últimos movimientos','Los depósitos pendientes no aumentan tu saldo.');
 movementList(latest,3);page.append(latest);
}
function businessPeriod(code){
 if(Array.isArray(data.accesses)){const row=data.accesses.find(x=>x.service===code);return row?.active_until?{end:row.active_until}:null;}
 const periods=[];
 if(code==='COBRA_YA'){
  for(const row of data.cy||[])if(row.status==='ACTIVE')periods.push({start:row.period_start||row.start_at,end:row.period_end});
 }else if(code==='MI_COCHERA'||code==='MI_ALQUILER'){
  const row=code==='MI_COCHERA'?data.mc:data.ma;
  if(row?.subscription_until&&!row.suspended)periods.push({start:row.subscription_start||row.started_at||row.created_at,end:row.subscription_until});
 }else{
  for(const m of data.members||[])for(const sub of data.subs||[])if(data.businesses.some(b=>b.id===m.business_id&&b.code===code)&&sub.membership_id===m.id&&sub.status==='ACTIVE')periods.push({start:sub.start_at,end:sub.end_at});
 }
 return periods.filter(p=>p.end&&Number.isFinite(Date.parse(p.end))).sort((a,b)=>Date.parse(b.end)-Date.parse(a.end))[0]||null;
}
function businessPeriodInfo(box,code){
 if(complimentaryBusiness(code)){
  const row=data.accesses.find(x=>x.service===code);
  const cost=Number(data.financeRates?.find(rate=>rate.service===code)?.amount_pen);
  box.append(make('p','cc166-note',businessStateLabel(row)+'. Al finalizar, tú confirmas el pago para continuar'+
   (cost>0?' · Mensualidad vigente '+price(cost)+'.':'.')));
  return;
 }
 const period=businessPeriod(code);
 if(!period)return;
 const fmt=x=>x&&Number.isFinite(Date.parse(x))?new Date(x).toLocaleDateString('es-PE',{timeZone:'America/Lima'}):'No registrada';
 const remaining=Math.max(0,Math.ceil((Date.parse(period.end)-Date.now())/86400000));
 const active=access(code).ok&&Number.isFinite(Date.parse(period.end))&&Date.parse(period.end)>Date.now();
 const status=active?remaining+' día'+(remaining===1?'':'s')+' restante'+(remaining===1?'':'s'):'Membresía vencida';
 box.dataset.period=active?(remaining<=7?'soon':'live'):'expired';
 if(box.classList?.contains?.('cc484-membership')&&active){
  const dates=make('div','cc484-period');
  for(const [glyph,label,value] of [['clock','Te quedan',remaining+' día'+(remaining===1?'':'s')],['calendar','Vence el',new Date(period.end).toLocaleDateString('es-PE',{timeZone:'America/Lima',day:'numeric',month:'short',year:'numeric'})]]){
   const cell=make('div',''),symbol=window.CCIcons?.node(glyph);
   if(symbol)cell.append(symbol);
   cell.append(make('small','',label),make('strong','',value));
   dates.append(cell);
  }
  box.append(dates);
  return;
 }
 box.append(make('p','cc166-note',status+' · '+(period.start?'Inicio: '+fmt(period.start)+' · ':'')+'Vencimiento: '+fmt(period.end)));
}
const businessMonthlyPrice=15;
function monthlyPrice(code){return Number(data.financeRates?.find(r=>r.service===code)?.amount_pen||(code==='STREAM_BULLS'?data.plan?.price_pen:businessMonthlyPrice));}
function realBalance(){const confirmed=data.financeWallet?.available_pen;return confirmed!=null&&Number.isFinite(Number(confirmed))?Math.max(0,Number(confirmed)):Math.max(0,data.real.reduce((n,r)=>n+Number(r.balance_pen||0),0)-Number(data.financeWallet?.pending_reversal_pen||0));}
function bonusBalance(code){
 if(!['COBRA_YA','MI_COCHERA','MI_ALQUILER'].includes(code))return 0;
 return ['Bono COBRA YA','Bono MI COCHERA','Bono MI ALQUILER'].reduce((sum,label)=>sum+Math.max(0,Number(data.bonuses?.find(x=>x.label===label)?.amount||0)),0);
}
function walletIcon(kind){
 const name={real:'wallet',bonus:'gift',summary:'home',manual:'recharge',automatic:'clock',movements:'list'}[kind]||'wallet';
 const shared=window.CCIcons?.node(name);
 if(shared)return shared;
 const paths={real:'M3 7h17v14H3V7Zm0 0 13-5 2 5M15 12h7v5h-7v-5Z',bonus:'M20 12v10H4V12M2 7h20v5H2V7ZM12 22V7M12 7H7.5A2.5 2.5 0 1 1 10 4.5L12 7ZM12 7h4.5A2.5 2.5 0 1 0 14 4.5L12 7Z',summary:'M3 10 12 2l9 8M5 9v13h5v-7h4v7h5V9',manual:'M4 4h16v16H4V4ZM12 7v10M7 12h10',automatic:'M21 12a9 9 0 1 1-3-6.7M21 3v6h-6M12 7v5l3 2',movements:'M4 6h16M4 12h16M4 18h16'};
 const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('fill','none');icon.setAttribute('stroke','currentColor');icon.setAttribute('stroke-width','1.8');icon.setAttribute('aria-hidden','true');const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',paths[kind]||paths.real);icon.append(path);return icon;
}
function walletBalancesPanel(compact=false){
 const wrap=make('section','cc-wallet-overview');wrap.setAttribute('aria-label','Saldos de la billetera única');
 const tile=(heading,value,sub,kind)=>{
  const c=make('article','cc-wallet-tile cc401-wallet-'+kind),head=make('div','cc401-balance-heading');
  const icon=walletIcon(kind);head.append(icon,make('span','',heading));c.append(head);
  const v=make('strong','',verified?price(value):'Consultando…');if(kind==='real')v.setAttribute('data-cc-wallet-amount','');c.append(v,make('p','',sub));return c;
 };
 wrap.append(tile('Saldo real',realBalance(),'PEN · Recargas y referidos','real'));
 wrap.append(tile('Bono compartido',bonusBalance('COBRA_YA'),'PEN · Activaciones permitidas','bonus'));
 if(!compact){const rules=make('details','cc401-wallet-rules');rules.append(make('summary','','¿Cómo se utiliza cada saldo?'),make('p','cc166-note','El saldo real se comparte entre los cuatro negocios. El bono es un único saldo promocional para COBRA YA, MI COCHERA y MI ALQUILER; STREAM BULL’S acepta únicamente saldo real.'));wrap.append(rules);}
 return wrap;
}
let pendingMembershipRecharge=null;
function beginMembershipRecharge(code,funding){
 pendingMembershipRecharge={user,code,funding};
 finance('manual');
}
function pendingMembershipReturn(page){
 const p=pendingMembershipRecharge;
 if(!p||p.user!==user)return;
 const note=make('p','cc166-note','Activación pendiente: '+serviceName(p.code)+'. Cuando se acredite tu recarga, vuelve aquí para comprobar el saldo y confirmar el pago.');
 page.append(note);
 page.append(button('Volver a activar '+serviceName(p.code),async()=>{
  if(busy)return;
  await load();
  if(user!==p.user)return;
  view='business:'+p.code;render(true);
 },'cc166-secondary'));
}
function businessPayButtons(box,code,active){
 if(data.admin||code==='STREAM_BULLS'||complimentaryBusiness(code))return;
 const cost=monthlyPrice(code);
 const trigger=button(active?'Renovar membresía':'Pagar para activar',()=>openBusinessActivationModal(code,active),active?'cc166-secondary':'cc166-primary');
 if(!Number.isFinite(cost)||cost<=0){trigger.disabled=true;trigger.textContent='Precio por verificar';}
 box.append(trigger);
}
function openBusinessActivationModal(code,active){
 if(data.admin||code==='STREAM_BULLS'||complimentaryBusiness(code)||!['COBRA_YA','MI_COCHERA','MI_ALQUILER'].includes(code))return;
 document.getElementById('cc345-business-modal')?.remove();
 const cost=monthlyPrice(code),valid=verified&&Number.isFinite(cost)&&cost>0;
 const overlay=make('div','cc345-business-modal');overlay.id='cc345-business-modal';
 overlay.style.cssText='position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(2,12,22,.78);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);overflow-y:auto';
 const panel=make('section','cc166-card');panel.style.cssText='box-sizing:border-box;width:min(100%,440px);max-height:90dvh;overflow:auto;background:linear-gradient(155deg,#102c3d 0%,#0b2232 100%);border:1px solid #35c2cc;border-radius:22px;padding:25px 24px 22px;color:#eaf8fb;box-shadow:0 22px 65px rgba(0,0,0,.48),inset 0 1px 0 rgba(255,255,255,.04);font-family:inherit';
 panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Activación de '+serviceName(code));
 const title=make('h2','',serviceName(code));brandBusiness(title,code);title.style.cssText='margin:0 0 13px;font-size:23px;line-height:1.2;font-weight:800;letter-spacing:.01em;color:#f0fbff';
 panel.append(title);
 const intro=make('p','cc166-note',active?'Elige el saldo y confirma la renovación de tu membresía.':'Elige el saldo y confirma la activación de tu membresía.');intro.style.cssText='margin:0 0 18px;color:#b9ccd8;font-size:15px;line-height:1.55';
 panel.append(intro);
 const period=businessPeriod(code);
 if(active&&period?.end&&Date.parse(period.end)>Date.now()){
  const days=Math.max(0,Math.ceil((Date.parse(period.end)-Date.now())/86400000));
  const remaining=make('p','', 'Membresía vigente · '+days+' día'+(days===1?'':'s')+' restantes');
  remaining.style.cssText='margin:0 0 14px;color:#7ce5e5;font-size:14px;font-weight:700';panel.append(remaining);
 }
 const priceCard=make('div','');priceCard.style.cssText='display:grid;gap:11px;margin:0 0 17px;padding:17px 16px;background:#071b29;border:1px solid rgba(104,178,194,.12);border-radius:15px';
 const priceRow=(labelText,valueText,emphasis=false)=>{
  const row=make('div','');row.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:14px;font-size:14px;line-height:1.35';
  const left=make('span','',labelText);left.style.cssText='color:#c5d6df';
  const right=make('strong','',valueText);right.style.cssText='color:#f0fbff;font-size:15px;font-weight:800;text-align:right;white-space:nowrap';
  if(emphasis){left.style.color='#e7f8fb';right.style.color='#75e5e5';}
  row.append(left,right);priceCard.append(row);return right;
 };
 priceRow(active?'Renovación':'Activación',valid?price(cost)+' · 1 mes':'Tarifa por verificar',true);
 const balanceValue=priceRow('Saldo disponible','—');
 const missingValue=priceRow('Importe faltante','—');
 panel.append(priceCard);
 const label=make('label','cc166-note','¿Con qué saldo deseas pagar?');label.style.cssText='display:block;margin:0 0 8px;color:#d4e4eb;font-size:14px;font-weight:700';
 const select=document.createElement('select');select.style.cssText='box-sizing:border-box;display:block;width:100%;min-height:48px;padding:12px 14px;margin:0 0 15px;background:#071d2d;color:#eaffff;border:1px solid #438b9b;border-radius:12px;font:inherit;font-size:15px;outline:none;appearance:auto';
 for(const [value,name] of [['REAL','Saldo real'],['BONUS','Bono otorgado por ADMIN']]){const opt=document.createElement('option');opt.value=value;opt.textContent=name;select.append(opt);}
 label.append(select);panel.append(label);
 const hint=make('p','');hint.style.cssText='margin:0 0 16px;color:#a9bfcc;font-size:13px;line-height:1.5';hint.textContent='Se descontará únicamente el medio de pago que confirmes.';panel.append(hint);
 const actions=make('div','');actions.style.cssText='display:grid;gap:10px;margin-top:5px';
 const previousFocus=document.activeElement;
 const close=()=>{overlay.remove();document.removeEventListener('keydown',onKey);if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});};
 const onKey=e=>{if(e.key==='Escape'&&overlay.isConnected){e.preventDefault();close();}};
 const pay=button(active?'Confirmar renovación':'Pagar para activar',async()=>{if(pay.disabled)return;close();await activateBusiness(code,null,active?'RENEW':'ACTIVATE',select.value);},'cc166-primary');
 pay.style.cssText='width:100%;min-height:48px;padding:12px 16px;border:1px solid rgba(255,255,255,.16);border-radius:13px;background:linear-gradient(100deg,#31d5cb,#20b8df);color:#042536;font-size:15px;font-weight:800;box-shadow:0 5px 16px rgba(0,190,205,.16);cursor:pointer';
 const recharge=button('Recargar saldo',()=>{close();beginMembershipRecharge(code,'REAL');},'cc166-secondary');
 recharge.style.cssText='width:100%;min-height:46px;padding:11px 15px;border:1px solid #477080;border-radius:12px;background:#123346;color:#e8f8fb;font-size:14px;font-weight:700;cursor:pointer';
 const cancel=button('Cerrar',close,'cc166-secondary');
 cancel.style.cssText='width:100%;min-height:42px;padding:9px 14px;border:0;border-radius:10px;background:transparent;color:#e1f2f7;font-size:15px;font-weight:700;cursor:pointer';
 const update=()=>{
  const balance=select.value==='BONUS'?bonusBalance(code):realBalance();
  const missing=valid?Math.max(0,cost-balance):null;
  balanceValue.textContent=verified?price(balance):'Por verificar';
  missingValue.textContent=missing===null?'Por verificar':price(missing);
  pay.disabled=!valid||!!businessActivationPending||missing>0;
  pay.style.opacity=pay.disabled?'.55':'1';pay.style.cursor=pay.disabled?'not-allowed':'pointer';
  recharge.hidden=select.value==='BONUS'||!valid||missing===0;
  hint.textContent=select.value==='BONUS'?'El bono promocional es otorgado por ADMIN y no se convierte en saldo real.':'Se descontará únicamente el saldo real que confirmes.';
  if(select.value==='BONUS'&&missing>0)hint.textContent='El bono disponible no alcanza. Solicita a ADMIN que te otorgue un bono suficiente.';
 };
 select.addEventListener('change',update);
 actions.append(pay,recharge,cancel);panel.append(actions);overlay.append(panel);
 overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
 document.body.append(overlay);document.addEventListener('keydown',onKey);update();select.focus({preventScroll:true});
}

async function activateBusiness(code,b,intent='ACTIVATE',funding='REAL'){
 if(!verified||data.admin||businessActivationPending||!services.some(([id])=>id===code))return;
 if(!['ACTIVATE','RENEW'].includes(intent)||!['REAL','BONUS'].includes(funding))return;
 if(funding==='BONUS'&&code==='STREAM_BULLS'){notice('STREAM BULL’S no acepta bonos.');return;}
 if(intent==='ACTIVATE'&&access(code).ok){notice('Este servicio ya está activo. No se realizó ningún cobro.');return {service:code,status:'ALREADY_ACTIVE',charged:false,amount_pen:0,active_until:businessPeriod(code)?.end};}
 const cost=monthlyPrice(code);if(!Number.isFinite(cost)||cost<=0){notice('Actualiza para consultar la tarifa vigente.');return;}
 if(funding==='REAL'&&realBalance()<cost){notice('Saldo real insuficiente.');return;}
 if(funding==='BONUS'&&bonusBalance(code)<cost){notice('Saldo promocional compartido insuficiente.');return;}
 if(!window.confirm('¿'+(intent==='RENEW'?'RENOVAR':'ACTIVAR')+' '+serviceName(code)+' por '+price(cost)+' usando '+(funding==='BONUS'?'BONO':'SALDO REAL')+'? Solo se descontará el medio elegido.'))return {status:'CANCELLED'};
 let keyInfo;try{keyInfo=storedKey('subscription-'+intent+'-'+funding,code);}catch(e){notice(String(e?.message||e));return;}
 const uid=user,login=session(),label=b?.textContent;
 const current=()=>session()===login&&session()?.userId===uid&&!!login.jwt;
 businessActivationPending=code;if(b?.isConnected){b.disabled=true;b.textContent='Procesando…';}
 try{
  const path=funding==='BONUS'?'rpc/cc_bonus_activate_membership':(intent==='RENEW'?'rpc/cc_finance_pay_membership':'rpc/cc_finance_activate_membership');
  const body={p_service:code,p_request:keyInfo.key,p_expected_amount_pen:cost};
  if(funding==='BONUS')body.p_recipient=null;
  const reply=await api(path,'POST',body);
  if(!current())return;
  if(intent==='ACTIVATE'&&reply?.service===code&&reply.status==='ALREADY_ACTIVE'&&reply.charged===false&&Number(reply.amount_pen)===0){
   forgetKey(keyInfo.name);await load();if(!current())return;notice('Servicio ya activo, sin cobro.');
   if(code==='COBRA_YA'&&typeof window.cy53?.open==='function')exitTo(()=>void window.cy53.open());
   return reply;
  }
  if(reply?.service!==code||!reply?.active_until||Number(reply.amount_pen)!==cost||reply.status==='REFUNDED')throw Error('El servidor no confirmó la membresía. Revisa los movimientos antes de reintentar.');
  forgetKey(keyInfo.name);await load();if(!current())return;view='business:'+code;app.hidden=false;render();
  const confirmation=make('p','cc484-confirmed',(intent==='ACTIVATE'?'Activación':'Renovación')+' confirmada · '+price(cost)+' con '+(funding==='BONUS'?'bono':'saldo real'));
  confirmation.setAttribute('role','status');
  (el('cc166-content').querySelector('.cc484-membership')||el('cc166-content')).append(confirmation);
  // V371: enter the SAME module after a server-confirmed Cobra activation/renewal.
  // cy53.open revalidates entitlement with Supabase before displaying any protected data.
  if(code==='COBRA_YA'&&typeof window.cy53?.open==='function')exitTo(()=>void window.cy53.open());
  return reply;
 }catch(e){if(current())notice('No se confirmó: '+String(e?.message||e)+'. No reintentes sin revisar movimientos.');}
 finally{if(current())businessActivationPending=null;if(b?.isConnected){b.disabled=false;b.textContent=label;}}
}
function memberships(page){
 title(page,'Mis negocios','Usa tu saldo o bono para activar y renovar. STREAM BULL’S solo admite saldo real.');
 if(data.admin&&window.cc409Courtesy)page.append(button('Gestionar cortesías',()=>nav('courtesy'),'cc166-primary'));
 page.append(walletBalancesPanel(true));
 pendingMembershipReturn(page);
 page.append(addPanelIcon(button('Recargar billetera',()=>finance('manual'),'cc166-secondary cc-business-recharge'),'wallet'));
 const list=make('div','cc176-attention-grid cc-plan-list');
 for(const [code] of services){
  const active=access(code).ok,cardEl=card(serviceName(code));
  brandBusiness(cardEl.querySelector('h2'),code);
  cardEl.classList.add('cc-plan');
  cardEl.dataset.brand=businessArt[code];
  cardEl.dataset.period=active?'live':'inactive';
  businessPeriodInfo(cardEl,code);
  if(!cardEl.querySelector('.cc166-note'))cardEl.append(make('p','cc166-note',active?'Membresía activa':'Sin activar'));
  if(code==='STREAM_BULLS'){
   const cost=monthlyPrice('STREAM_BULLS');
   cardEl.append(make('p','cc166-note','Plan anual · '+(cost>0?price(cost):'Precio no verificado')));
   if(verified&&Number.isFinite(cost)&&cost>0&&!data.admin){
    cardEl.append(button(active?'Renovar suscripción · '+price(cost):'Suscribirme · '+price(cost),()=>void buyStreamMembership(cost,active?'RENEW':'ACTIVATE'),active?'cc166-primary':'cc166-primary cc486-subscribe'));
    if(realBalance()<cost)cardEl.append(button('Recargar saldo real',()=>finance('manual'),'cc166-secondary'));
   }
  }else businessPayButtons(cardEl,code,active);
  const actions=make('div','cc-plan-actions');
  const enter=button(active?'Ingresar a '+serviceName(code):'Ver suscripción',()=>active&&!data.admin?openMyBusiness(code):nav('business:'+code),active?'cc166-primary':'cc166-secondary');
  if(active)actions.append(addPanelIcon(enter,'grid'));
  for(const action of cardEl.querySelectorAll(':scope > button')){
   if(active){action.classList.remove('cc166-primary');action.classList.add('cc166-secondary');}
   actions.append(action);
  }
  if(!active)actions.append(enter);
  cardEl.append(actions);
  list.append(cardEl);
 }
 page.append(list);
}
function streamPriorities(page){
 if(verified&&data.super&&!data.admin){
  const pending=data.orders.filter(order=>order.seller_id===user&&order.status==='PAID_AWAITING_DELIVERY').length;
  const priorities=make('section','cc412-priorities');
  priorities.append(make('h3','','Ventas y publicaciones'));
  const actions=make('div','cc412-actions');
  const deliveries=addPanelIcon(button(pending+' por entregar',()=>nav('pending-sales'),'cc166-primary'),'box');
  deliveries.setAttribute('aria-label',pending+(pending===1?' pedido por entregar':' pedidos por entregar'));
  actions.append(deliveries,
   addPanelIcon(button('Mis publicaciones',()=>nav('publish'),'cc166-secondary'),'upload'),
   addPanelIcon(button('Solicitudes pendientes',()=>nav('delivery-requests'),'cc166-secondary'),'clock'));
  priorities.append(actions);page.append(priorities);
 }
}
function streamOperations(page){
 title(page,'STREAM BULL’S · Centro de operaciones',data.admin?'Supervisión de publicaciones y pedidos.':data.super?'Tus publicaciones, compras y entregas.':access('STREAM_BULLS').ok?'Tus cuentas, clientes y compras.':'Explora el catálogo y consulta tus compras.');
 const own=data.orders.filter(o=>o.buyer_id===user);
 streamPriorities(page);
 const stats=make('div','cc166-stats');
 stats.append(metric(data.admin?'Pedidos consultados':'Mis compras',String(data.admin?data.orders.length:own.length),'blue'));
 if(data.admin)stats.append(metric('Entregas pendientes',String(data.orders.filter(o=>o.status==='PAID_AWAITING_DELIVERY').length),'gold'));
 if(data.admin||data.super){stats.append(metric(data.admin?'Publicaciones activas consultadas':'Mis publicaciones activas consultadas',String((data.admin?data.products:(data.ownProducts||data.products)).filter(p=>p.status==='ACTIVE'&&(data.admin||p.seller_id===user)).length),'aqua'));}
 page.append(stats);
 const tools=make('section','cc166-actions');
 tools.setAttribute('aria-label','Acciones de STREAM BULL’S');
 if(!data.admin)tools.append(addPanelIcon(button('Mis compras',()=>nav('orders'),'cc166-primary'),'bag'));
 if(data.admin)tools.append(addPanelIcon(button('Supervisar pedidos',()=>nav('sales'),'cc166-primary'),'report'));
 tools.append(addPanelIcon(button(data.admin?'Ver usuarios':'Ver catálogo',()=>nav(data.admin?'admin':'shop'),'cc166-secondary'),data.admin?'people':'store'));
 page.append(tools);
}
function businessPage(page,code){
 if(data.admin){
  title(page,serviceName(code)+' · Administración','Vista de supervisión del negocio. ADMIN no compra, publica ni usa una membresía de cliente.');
  const panel=card('Controles administrativos','Los accesos comerciales y las operaciones pertenecen a reseller y Súper reseller.');
  const actions=make('div','cc166-actions');
  if(code==='STREAM_BULLS'){
   actions.append(button('Ingresar a STREAM BULL’S',()=>nav('stream-operations'),'cc166-primary'));
   actions.append(button('Ver permisos Súper reseller',()=>nav('approvals'),'cc166-primary'));
   actions.append(button('Supervisar pedidos',()=>nav('sales'),'cc166-secondary'));
  }else{
   panel.append(make('p','cc166-note','El módulo operativo de este negocio conserva sus controles y permisos de origen; no se han duplicado ni simulado transacciones.'));
   const existing={COBRA_YA:()=>window.cc79Cobra?.(),MI_COCHERA:()=>window.mc158Open?.(),MI_ALQUILER:()=>window.ma1611MiAlquiler?.open()}[code];
   actions.append(button('Abrir módulo del negocio',()=>exitTo(existing),'cc166-secondary'));
  }
  actions.append(button('← Negocios',()=>nav('businesses'),'cc166-secondary'));
  panel.append(actions);page.append(panel);return;
 }
 const info=access(code);if(code==='STREAM_BULLS')title(page,serviceName(code),'');
 if(code==='STREAM_BULLS'){
  streamPriorities(page);
  const shell=card('STREAM BULL’S · Servicios digitales',info.ok?'Tu suscripción de gestión está activa.':'Compra al precio público o suscríbete para acceder a las tarifas de distribuidor. El ahorro depende de cada oferta.');
  businessPeriodInfo(shell,code);
  const actions=make('div','cc166-actions');
  if(!data.admin)actions.append(button('Comprar en catálogo público',()=>nav('shop'),'cc166-secondary'));
  if(info.ok){
   actions.append(button('Ingresar a STREAM BULL’S',()=>nav('stream-operations'),'cc166-primary'));
   if(data.super&&!data.admin)actions.append(button('Mis publicaciones',()=>nav('publish'),'cc166-secondary'));

  }else{
   const cost=monthlyPrice('STREAM_BULLS');
   shell.append(metric('Membresía anual',Number.isFinite(cost)&&cost>0?price(cost):'Precio no verificado','gold'));
   if(!data.admin){const pay=button('Suscribirme',()=>void buyStreamMembership(cost),'cc166-primary cc486-subscribe');pay.disabled=!(Number.isFinite(cost)&&cost>0&&verified);actions.append(pay);if(verified&&realBalance()<cost)actions.append(button('Recargar saldo real',()=>finance('manual'),'cc166-secondary'));}
  }
  if(info.ok&&!data.admin){const cost=monthlyPrice('STREAM_BULLS');if(cost>0)actions.append(button('Renovar suscripción · '+price(cost),()=>void buyStreamMembership(cost,'RENEW'),'cc166-secondary'));}
  shell.append(actions);page.append(shell);
 }else{
  const shell=card(serviceName(code));
  shell.classList.add('cc484-membership');
  brandBusiness(shell,code);
  shell.append(make('strong','cc484-access',info.ok?(complimentaryBusiness(code)?'Cortesía activa':'Membresía activa'):'Sin activar'));
  if(!info.ok)shell.append(make('p','cc166-subline','Elige saldo real o bono antes de confirmar el pago.'));
  businessPeriodInfo(shell,code);
  const actions=make('div','cc484-entry');
  if(info.ok)actions.append(button('Ingresar a '+serviceName(code),()=>openMyBusiness(code),'cc166-primary'));
  businessPayButtons(actions,code,info.ok);
  for(const action of actions.querySelectorAll('button')){
   const forward=action.classList.contains('cc166-primary');
   const glyph=window.CCIcons?.node(forward?'back':'refresh');
   if(glyph)forward?action.append(glyph):action.prepend(glyph);
  }
  shell.append(actions);
  page.append(shell);
 }
}

function movements(page){
 title(page,'Movimientos de mi billetera','Historial personal de recargas, compras y activaciones, con sus importes y conceptos.');
 if(data.admin||data.reseller||data.super){
  const buttons=make('div','cc166-actions');
  buttons.append(button('Filtros y exportaciones',()=>exitTo(()=>window.cc132OpenMovements?.()),'cc166-secondary'));
  page.append(buttons);
 }
 movementList(page,120);
}

const accessCall=(action,fields={})=>api('rpc/cc_order_access','POST',{p_action:action,p_data:fields});
function buyerCards(){
 return accessCall('cards').then(rows=>Array.isArray(rows)&&rows.length?rows:Promise.reject())
  .catch(()=>api('rpc/cc480_my_delivery_cards','POST',{}).catch(()=>[]));
}
const digits=value=>String(value||'').trim().replace(/[\s()+-]/g,'');
const validPhone=value=>/^[1-9]\d{7,14}$/.test(digits(value));
function contactSeller(o){
 const block=make('div','cc-sale-contact'),seller=make('div','cc-sale-alias');
 const icon=window.CCIcons?.node('store');
 if(icon)seller.append(icon);
 const label=make('div','');
 label.append(make('small','','Vendedor'),make('strong','',o.supplier||'Proveedor del servicio'));
 seller.append(label);block.append(seller);
 if(validPhone(o.seller_whatsapp)){
  const phone=digits(o.seller_whatsapp);
  const pending=orderState(o)==='PAID_AWAITING_DELIVERY';
  const link=make('a','cc-sale-wa',pending?'Avisar por WhatsApp':'WhatsApp');
  const ref=o.order_code||o.id||o.order_id;
  const intent=pending?'¿Me ayudas con la activación?':'¿Me ayudas con mi servicio?';
  const message='Hola, te escribo por mi compra de '+(o.service||o.title)+' en CLAN CARTAN. Pedido '+ref+'. '+intent;
  link.href='https://wa.me/'+phone+'?text='+encodeURIComponent(message);
  link.target='_blank';link.rel='noopener noreferrer';link.referrerPolicy='no-referrer';
  link.setAttribute('aria-label',(pending?'Avisar por WhatsApp a ':'WhatsApp de ')+(o.supplier||'mi vendedor')+' · '+ref);
  link.title='Escribir al vendedor al +'+phone;
  const chat=window.CCIcons?.node('chat');if(chat)link.prepend(chat);
  block.append(link);
 }else block.append(make('small','cc-sale-muted','Sin WhatsApp. Contacta a Soporte.'));
 return block;
}
function accessDialog(title,order){
 const owner=user,login=session(),node=make('dialog','cc-sale-dialog');
 const valid=()=>node.open&&user===owner&&login===session()&&session()?.userId===owner;
 node.setAttribute('aria-labelledby','cc-sale-title');node.setAttribute('data-private','');
 const top=make('div','cc-sale-head'),h=make('h2','',title);h.id='cc-sale-title';
 const close=()=>{node.close();node.replaceChildren();node.remove();};
 const x=button('×',close,'cc-sale-x');x.setAttribute('aria-label','Cerrar');
 top.append(h,x);
 const body=make('div','cc-sale-body'),status=make('p','cc-sale-status','');
 status.setAttribute('role','status');
 node.append(top,make('p','cc-sale-caption',[order.title,order.order_code].filter(Boolean).join(' · ')),body,status);
 document.body.append(node);
 const hooks=new AbortController(),options={signal:hooks.signal};
 node.addEventListener('cancel',e=>{e.preventDefault();close();},options);
 document.addEventListener('cc192-session-ended',close,options);
 window.addEventListener('pagehide',close,options);
 node.addEventListener('close',()=>{hooks.abort();node.remove();},{once:true});
 node.showModal();
 return {node,body,status,close,valid,options};
}
async function showDelivery(o){
 const {node,body,status,close,valid,options}=accessDialog('Credenciales del servicio',o);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)close();},options);
 document.addEventListener('cc-service-changed',close,options);
 status.textContent='Verificando tu compra…';
 try{
  const response=await accessCall('view',{order_id:o.id||o.order_id});
  if(!valid())return;
  const ttl=Math.min(60,Math.floor(Number(response?.ttl)));
  if(!response?.fields||!(ttl>0))throw Error();
  const timer=setTimeout(close,ttl*1000);
  node.addEventListener('close',()=>clearTimeout(timer),{once:true});
  for(const [key,label] of [['login','Correo o usuario'],['password','Contraseña'],['profile','Perfil'],['pin','PIN de perfil'],['license','Licencia']]){
   const value=response.fields[key];if(!value)continue;
   const row=make('div','cc-sale-value');
   const copy=button('Copiar',async()=>{
    if(!valid())return;
    try{await navigator.clipboard.writeText(value);if(valid())copy.textContent='Copiado';}
    catch{status.textContent='Mantén pulsado el dato para copiarlo.';}
   },'cc-sale-copy');
   copy.setAttribute('aria-label','Copiar '+label.toLowerCase());
   row.append(make('small','',label),make('span','',value),copy);body.append(row);
  }
  status.textContent='Se ocultarán en '+ttl+' segundos o al cambiar de aplicación.';
 }catch{if(valid())status.textContent='El acceso no está disponible. Actualiza tus compras o consulta al vendedor.';}
}
function accessButton(o){
 return addPanelIcon(button('Ver credenciales',()=>showDelivery(o),'cc-sale-reveal'),'key');
}
function receipt(page){
 if(!lastReceipt||lastReceipt.buyer_id!==user)return;
 const receipt=lastReceipt;
 const o={...receipt,...data.orders.find(x=>x.id===receipt.order_id&&x.buyer_id===user),id:receipt.order_id};
 const box=make('section','cc167-receipt cc-sale-receipt');
 const paid=make('div','cc-sale-paid'),tick=window.CCIcons?.node('check');
 if(tick)paid.append(tick);
 paid.append(make('strong','',o.status==='REFUNDED'?'Compra reembolsada':'Compra confirmada'),make('b','',price(o.price_pen)));
 const info=make('div','cc-sale-summary'),mark=window.CCStreamVisual?.serviceMark(o.service||o.title);
 if(mark)info.append(mark);
 const detail=make('div','');detail.append(make('h3','',o.title),copyChip(o.order_code||o.id,'pedido'));
 info.append(detail);box.append(paid,info);
 const state=orderState(o);
 if(state==='PAID_AWAITING_DELIVERY'){
  box.append(make('p','cc-sale-pending',validPhone(o.seller_whatsapp)?'Activación pendiente. Abre WhatsApp y pulsa Enviar para que el vendedor pueda responderte.':'Activación pendiente. Coordina la entrega en Soporte.'));
 }else if(['PAUSED','REFUNDED','SUSPENDED','CANCELLED','EXPIRED','FUTURE','CONSUMED','DISPUTED'].includes(state)){
  const note={PAUSED:'El tiempo de tu servicio está en pausa.',REFUNDED:'Servicio reembolsado.',EXPIRED:'Este servicio ya venció.',FUTURE:'Disponible desde el '+orderDate(o.valid_from),CONSUMED:'La renovación se aplicó al pedido original.',DISPUTED:'Este pago está en revisión.'};
  box.append(make('p','cc-sale-pending',note[state]||'Este acceso no está activo.'));
 }else if(['SOON','FULFILLED'].includes(state)&&(!o.lifecycle||o.lifecycle==='ACTIVE'||o.lifecycle==='PENDING')){
  if(orderDate(o.valid_until))box.append(make('p','cc-sale-valid','Vence el '+orderDate(o.valid_until)+' · Perú'));
  if(o.has_access)box.append(accessButton(o));
  if(o.order_code&&o.has_code)box.append(consultation(o.order_code,o.service||o.title));
  if(!o.has_access&&!o.has_code)box.append(make('p','','Entrega confirmada por el vendedor.'));
 }
 box.append(contactSeller(o));
 const help=orderSupport(o);help.className='cc-sale-support';
 box.append(help);
 const actions=make('div','cc-sale-nav');
 actions.append(button('Mis compras',()=>{orderSearch.orders='';purchaseFilter='all';nav('orders');void refreshPurchases();},'cc166-primary'),
  button('Volver al catálogo',openCatalog,'cc166-secondary'));
 box.append(actions);page.append(box);
}
// Only a pending, visible receipt or purchase card needs a delivery check.
// Never refetch credentials or rebuild the surrounding panel in the background.
let checkingOrders=false,nextOrderCheck=0;
async function checkPendingOrders(){
 if(catalogControl||checkingOrders||busy||purchasePending||Date.now()<nextOrderCheck||
   !['orders','shop'].includes(view)||document.querySelector('dialog[open]'))return;
 const page=el('cc166-content'),login=session(),previous=data.orders,screen=view;
 const pending=previous.filter(o=>o.buyer_id===user&&o.status==='PAID_AWAITING_DELIVERY'&&
   (screen==='shop'?lastReceipt?.order_id===o.id:purchaseFilter==='all'||purchaseFilter===o.status));
 if(!pending.length)return;
 checkingOrders=true;nextOrderCheck=Date.now()+24000;
 try{
  const rows=await accessCall('cards');
  if(!Array.isArray(rows)||session()!==login||view!==screen||data.orders!==previous||
     !page?.isConnected||app.hidden||document.hidden||document.querySelector('dialog[open]'))return;
  let changed=false;
  for(const order of pending){
   const latest=rows.find(r=>r.id===order.id);
   if(!latest?.status||order.status===latest.status&&order.seller_whatsapp===latest.seller_whatsapp&&order.supplier===latest.supplier)continue;
   Object.assign(order,latest);
   changed=true;
  }
  if(!changed)return;
  if(screen==='shop'){
   const next=document.createDocumentFragment();receipt(next);
   page.querySelector('.cc-sale-receipt')?.replaceWith(next);
  }else updateOrderBrowser();
 }catch{/* A temporary connection failure leaves the receipt intact. */}
 finally{checkingOrders=false;}
}
async function refreshPurchases(b){
 const uid=user,login=session(),screen=view,previous=data.orders;
 if(b){b.disabled=true;b.setAttribute('aria-busy','true');}
 try{
  const items=await readOrders();
  if(uid!==user||session()!==login||view!==screen||data.orders!==previous)return;
  data.orders=items;updateOrderBrowser();
 }catch{if(user===uid&&view===screen)notice('No se pudieron actualizar los pedidos. Vuelve a intentarlo.');}
 finally{if(b){b.disabled=false;b.removeAttribute('aria-busy');}}
}
function shop(page){
 if(lastReceipt?.buyer_id===user){receipt(page);return;}
 title(page,'Compras','Revisa tus pedidos antes de intentar otro pago.');
 const actions=make('div','cc166-actions');
 actions.append(button('Mis compras',()=>nav('orders'),'cc166-primary'),button('Volver al catálogo',openCatalog,'cc166-secondary'));
 page.append(actions);
}
function sellerPhonePanel(){
 const panel=make('details','cc-sale-phone');
 const label=make('summary',''),form=make('form','cc-sale-phone-form');
 const field=make('label','','WhatsApp de tu cuenta'),input=make('input');
 input.type='tel';input.required=true;input.autocomplete='tel';input.maxLength=23;
 input.placeholder='+51 900 000 000';input.value=data.profile?.phone_e164||'';
 const display=()=>{label.textContent='WhatsApp de ventas · '+(data.profile?.phone_e164||'Agregar número');};
 display();field.append(input);
 const status=make('p','cc166-note','Los compradores de tus servicios verán este contacto. Cambiarlo también actualiza Mi perfil.');
 status.setAttribute('role','status');
 const save=make('button','cc166-primary','Guardar WhatsApp');save.type='submit';
 form.append(field,save,status);
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(save.disabled)return;
  const uid=user,login=session();
  if(!validPhone(input.value)){status.textContent='Incluye el código de país. Ejemplo +51 900 000 000.';return;}
  save.disabled=true;
  try{
   const r=await accessCall('phone',{phone:'+'+digits(input.value)});
   if(uid!==user||login!==session()||!panel.isConnected)return;
   if(!validPhone(r?.phone))throw Error();
   data.profile={...data.profile,phone_e164:r.phone};input.value=r.phone;
   display();status.textContent='WhatsApp actualizado para todos tus pedidos.';
  }catch{status.textContent='No se pudo guardar. Verifica el número y tu perfil.';}
  finally{save.disabled=false;}
 });
 panel.append(label,form);return panel;
}
async function sellerDelivery(item,stockMode){
 if(!verified||!catalogControl||!data.super||data.admin||item.seller_id!==user)return;
 const {body,status,close,valid}=accessDialog(stockMode?'Entrega automática':'Entregar credenciales',item);
 const id=stockMode?{product_id:item.id}:{order_id:item.id};
 const stock=make('div','cc-sale-stock');
 if(stockMode)body.append(stock);
 const form=make('form','cc-sale-form');form.autocomplete='off';
 const mode=make('select'),choice=make('label','','Tipo de acceso');
 for(const [key,title] of [['account','Cuenta'],['profile','Perfil'],['license','Licencia']])mode.add(new Option(title,key));
 choice.append(mode);form.append(choice);
 const inputs={};
 for(const [key,name,type,max] of [['login','Usuario o correo del servicio','text',180],['password','Contraseña del servicio (opcional)','password',256],
  ['profile','Nombre del perfil','text',80],['pin','PIN del perfil (opcional)','password',8],['license','Clave de licencia','password',200]]){
  const label=make('label','',name),input=make('input');inputs[key]=input;
  input.name=key;input.type=type;input.maxLength=max;input.autocomplete=type==='password'?'new-password':'off';
  if(key==='pin'){input.inputMode='numeric';input.pattern='[0-9]{4,8}';}
  if(key==='license')input.minLength=8;
  label.append(input);form.append(label);
 }
 const fields=()=>{
  for(const [key,input] of Object.entries(inputs)){
   const show=mode.value==='license'?key==='license':['login','password'].includes(key)||mode.value==='profile'&&key!=='license';
   input.closest('label').hidden=!show;input.disabled=!show;input.required=show&&!['pin','password'].includes(key);
  }
 };
 mode.addEventListener('change',fields);fields();
 const label=make('label','cc-sale-ok'),approved=make('input');approved.type='checkbox';approved.required=true;
 label.append(approved,make('span','','Tengo autorización para entregar este acceso comercial. Excluyo mis cuentas personales, códigos de verificación y claves de recuperación.'));
 const save=make('button','cc-sale-submit',stockMode?'Preparar para la próxima venta':'Entregar al comprador');save.type='submit';
 const complete=make('button','cc-sale-submit','Listo');complete.type='button';complete.addEventListener('click',close);
 form.append(label,save);body.append(form);
 let request=crypto.randomUUID(),pending=false;
 const draw=state=>{
  if(!valid())return;
  const items=state.items,active=items.filter(v=>!v.paused).length;
  stock.replaceChildren(make('strong','',active+' preparados · '+state.stock+' en stock'),
   make('p','','Se entrega un acceso por compra, en orden de carga. Las demás ventas quedan pendientes de activación.'));
  if(items.length){
   const list=make('details');list.append(make('summary','','Ver accesos en espera'));
   items.forEach((v,i)=>{
    const row=make('div','cc-sale-queued');
    const toggle=button(v.paused?'Reanudar':'Pausar',async()=>{
     if(pending||!valid())return;
     pending=true;toggle.disabled=true;
     try{
      draw(await accessCall(v.paused?'resume':'pause',{...id,item_id:v.id}));
      status.textContent=v.paused?'Acceso listo para vender.':'Acceso en pausa. Se conservará sin entregar.';
     }catch{status.textContent='No se pudo cambiar. Comprueba si ya se vendió.';}
     finally{pending=false;toggle.disabled=false;}
    },'cc-sale-copy');
    row.append(make('span','','#'+(i+1)+' · '+orderDate(v.created_at)+(v.paused?' · En pausa':'')),toggle);list.append(row);
   });
   stock.append(list);
  }
  form.hidden=active>=state.stock;
  if(form.hidden)stock.append(make('p','','Para preparar otro acceso, revisa el stock de esta publicación.'));
 };
 if(stockMode){
  form.hidden=true;status.textContent='Consultando stock…';
  try{draw(await accessCall('stock',id));status.textContent='';}
  catch{status.textContent='No se pudo verificar el stock.';}
 }
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(pending||!valid())return;
  const payload={...id,request_id:request,authorized:approved.checked,...Object.fromEntries(new FormData(form))};
  pending=true;save.disabled=true;status.textContent='Guardando de forma segura…';
  try{
   const result=await accessCall(stockMode?'queue':'deliver',payload);
   if(!valid()||result?.saved!==true)throw Error();
   form.reset();fields();request=crypto.randomUUID();
   if(stockMode){
    status.textContent='Acceso preparado. Puedes añadir otra unidad.';
    try{draw(await accessCall('stock',id));}
    catch{form.hidden=true;status.textContent='Acceso guardado. Abre de nuevo para consultar el stock.';}
   }else{
    body.replaceChildren(complete);status.textContent='Credenciales entregadas. El comprador ya puede consultarlas en Mis compras.';
    await load({background:true});
    if(valid()&&view==='sales')updateOrderBrowser();
   }
  }catch(error){
   status.textContent=/^(Este pedido|Ya hay un acceso|Revisa los datos)/.test(error.message)?error.message:'No se confirmó la entrega. Revisa el pedido y vuelve a intentarlo.';
  }finally{save.disabled=false;pending=false;}
 });
}
function storedKey(kind,id){
 const name='cc167:'+kind+':'+user+':'+id;
 let key=null;
 // Un pago pendiente anterior a V325 debe conservar su referencia al reintentar.
 // Activar ya está protegido por vigencia; Renovar necesita además esta continuidad.
 if(kind==='subscription-RENEW'){
  const legacy='cc167:subscription:'+user+':'+id;
  try{const prior=sessionStorage.getItem(legacy);if(prior)return {name:legacy,key:prior};}catch(_){}
 }
 try{key=sessionStorage.getItem(name);}catch(_){}
 if(!key){
  if(!window.crypto?.randomUUID)throw Error('El navegador requiere conexión segura para confirmar compras.');
  key=window.crypto.randomUUID();
  try{sessionStorage.setItem(name,key);}catch(_){}
 }
 return {name,key};
}
function forgetKey(name){try{sessionStorage.removeItem(name);}catch(_){}}
// Keep the quote reserved until the user explicitly approves this product.
function reviewCheckout(item,offer,wallet){
 const amount=Number(item.price_pen);
 if(wallet?.available_pen==null||!Number.isFinite(Number(wallet.available_pen))){
  window.alert('No pudimos comprobar tu saldo. No se hizo ningún cargo. Vuelve a intentarlo.');
  return;
 }
 const balance=Math.max(0,Number(wallet.available_pen));
 const delta=Math.round(balance*100)-Math.round(amount*100);
 const insufficient=delta<0;
 const node=make('dialog','cc-sale-dialog cc-checkout');
 node.setAttribute('aria-labelledby','cc-checkout-title');
 const head=make('div','cc-sale-head'),title=make('h2','','Revisa tu compra');title.id='cc-checkout-title';
 const dismiss=button('×',()=>node.close(),'cc-sale-x');
 dismiss.setAttribute('aria-label','Cerrar sin comprar');
 head.append(title,dismiss);
 const details=make('div','cc-checkout-product');
 const mark=window.CCStreamVisual?.serviceMark(offer.service||item.service||item.title);
 if(mark)details.append(mark);
 const info=make('div','');
 info.append(make('strong','',item.title));
 const description=[offer.access!=='Sin especificar'?offer.access:'',Number(offer.days)>0?offer.days+(Number(offer.days)===1?' día':' días'):''].filter(Boolean);
 if(description.length)info.append(make('small','',description.join(' · ')));
 details.append(info);
 const bill=make('dl','cc-checkout-bill');
 function fact(label,value,cls=''){
  const line=make('div',cls);line.append(make('dt','',label),make('dd','',value));bill.append(line);
 }
 if(offer.supplier)fact('Vendedor',offer.supplier);
 fact('Saldo disponible',price(balance));
 fact('Total a pagar',price(amount),'cc-checkout-total');
 if(insufficient)fact('Te faltan',price(-delta/100),'cc-checkout-short');
 else fact('Saldo después del pago',price(delta/100),'cc-checkout-left');
 const note=make('p','',insufficient?'Recarga tu billetera y vuelve al catálogo para completar la compra.':
  'Se descontará el importe de tu billetera CLAN CARTAN. Si se requiere activación, podrás contactar al vendedor desde el comprobante.');
 const submit=addPanelIcon(button(insufficient?'Recargar billetera':'Pagar '+price(amount),()=>node.close(insufficient?'wallet':'pay'),'cc-sale-submit'),'wallet');
 const cancel=button('Cancelar',()=>node.close(),'cc-checkout-cancel');
 const rules=make('details','cc487-conditions');
 const terms=make('p','','');
 const policy=make('a','','Términos de CLAN CARTAN');
 policy.href='/terminos/';policy.target='_blank';policy.rel='noopener noreferrer';
 rules.append(make('summary','','Condiciones de la compra'),terms,policy);
 let loading=false;
 rules.addEventListener('toggle',async()=>{
  if(!rules.open||loading)return;
  loading=true;terms.textContent='Consultando condiciones del proveedor…';
  try{
   const result=await api('rpc/cc422_catalog_terms','POST',{p_product_id:item.id});
   if(result!==null&&typeof result!=='string')throw Error();
   terms.textContent=result||'El proveedor no añadió condiciones específicas.';
  }catch{loading=false;terms.textContent='No pudimos consultar las condiciones. Cierra y abre esta sección para reintentar antes de pagar.';}
 });
 node.append(head,details,bill,note,rules,submit,cancel);
 document.body.append(node);
 return new Promise(resolve=>{
  const stop=()=>{if(node.open)node.close();};
  document.addEventListener('cc192-session-ended',stop,{once:true});
  window.addEventListener('pagehide',stop,{once:true});
  node.addEventListener('close',()=>{
   window.removeEventListener('pagehide',stop);
   document.removeEventListener('cc192-session-ended',stop);
   node.remove();resolve(node.returnValue);
  },{once:true});
  node.showModal();
 });
}
async function buyProduct(product,b){
 if(!verified||purchasePending||checkingPrice)return;
 const amount=Number(product.price_pen);
 if(!Number.isFinite(amount)||amount<=0)return;
 const uid=user,login=session();
 let keyInfo;
 try{keyInfo=storedKey('purchase',product.id);}catch(e){notice(e.message);return;}
 lastReceipt=null;purchasePending=true;b.disabled=true;b.textContent='Confirmando pago…';
 try{
  const response=await api('rpc/cc_portal_purchase_stream_product','POST',{
   p_product_id:product.id,p_checkout_key:keyInfo.key,p_expected_price_pen:amount
  });
  if(login!==session()||session()?.userId!==uid)return;
  if(!response?.order_id)throw Error('No se recibió confirmación de orden.');
  forgetKey(keyInfo.name);
  lastReceipt={...response,buyer_id:uid};
  await load({background:true});
  if(login!==session()||session()?.userId!==uid)return;
  const savedOrder=data.orders.find(o=>o.id===response.order_id);if(savedOrder?.order_code)lastReceipt.order_code=savedOrder.order_code;
  app.hidden=false;view='shop';render();
  receiptFocus();
 }catch(e){if(login===session()&&session()?.userId===uid){app.hidden=false;view='shop';render();notice('Compra no confirmada: '+String(e?.message||e)+'. Revisa Mis compras antes de intentarlo nuevamente.');}}
 finally{if(login===session())purchasePending=false;b.disabled=false;if(b.isConnected)b.textContent='Comprar';}
}
async function purchaseFromPublicCatalog(productId,buttonEl,displayedPrice,offer={}){
 sync();
 if(!session()?.jwt||!user){
  if(typeof window.cc77Auth==='function')window.cc77Auth(false);
  else window.alert('Debes iniciar sesión con tu cuenta CLAN CARTAN.');
  return;
 }
 if(!verified||!window.cc80?.api){
  window.alert('No es posible confirmar tu saldo. Abre el panel y actualiza los datos antes de comprar.');
  return;
 }
 if(purchasePending||checkingPrice||buttonEl?.disabled)return;
 // Reserve the checkout before the price lookup, including across a catalog redraw.
 const login=session(),uid=user,request={};
 checkingPrice=request;
 if(buttonEl)buttonEl.disabled=true;
 const release=()=>{
  if(checkingPrice!==request)return;
  checkingPrice=null;
  if(buttonEl)buttonEl.disabled=false;
 };
 try{
  // Verificación por servidor: el navegador jamás elige quién merece precio distribuidor.
  const [item,wallet]=await Promise.all([
   api('rpc/cc_portal_stream_price_for_me','POST',{p_product_id:productId}),
   api('rpc/cc_finance_wallet','POST',{}).catch(()=>null)
  ]);
  if(login!==session()||uid!==user||!verified||checkingPrice!==request)return;
  if(buttonEl&&!buttonEl.isConnected&&!offer.stillListed?.())return;
  if(buttonEl?.closest('.cc169-result')?.querySelector('.cc169-offline:not([hidden])'))return;
  if(!item||item.id!==productId||item.status!=='ACTIVE'||Number(item.stock)<1||(offer.sellerId&&item.seller_id&&offer.sellerId!==item.seller_id)){
   window.alert('Este producto ya no está disponible. Actualiza el catálogo.');return;
  }
  if(Number(item.price_pen)!==Number(displayedPrice)){
   window.alert('El precio o tu membresía cambió. Actualiza el catálogo antes de confirmar.');
   window.cc169RefreshCatalog?.();return;
  }
  const answer=await reviewCheckout(item,offer,wallet);
  if(login!==session()||uid!==user||!verified||checkingPrice!==request)return;
  if(answer==='wallet'){window.cc166OpenWallet?.('manual');return;}
  if(answer!=='pay'||document.hidden)return;
  // Misma RPC transaccional e idempotente ya usada por el panel V167; no doble checkout.
  release();
  await buyProduct(item,buttonEl||button('Comprar',()=>{},'cc166-primary'));
 }catch(e){
  if(login!==session()||uid!==user)return;
  window.alert('No se pudo verificar el producto. No se hizo ningún cargo: '+String(e.message||e));
 }finally{release();}
}

function receiptFocus(){el('cc166-content')?.querySelector('.cc167-receipt')?.scrollIntoView({behavior:'smooth',block:'start'});}
async function buyStreamMembership(amount,intent='ACTIVATE'){
 if(intent==='ACTIVATE'&&window.cc326OpenStreamActivation)return window.cc326OpenStreamActivation();
 return activateBusiness('STREAM_BULLS',null,intent);
}
function orderStatusName(status){
 return {PAID_AWAITING_DELIVERY:'Pendiente de entrega',FULFILLED:'Entregado',REFUNDED:'Reembolsado',DISPUTED:'En revisión'}[status]||String(status||'Sin estado').replaceAll('_',' ');
}
function orderDate(value){
 if(!Number.isFinite(Date.parse(value)))return '';
 return new Date(value).toLocaleString('es-PE',{timeZone:'America/Lima',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
}
function copyChip(value,label){
 const chip=button(String(value),async()=>{
  try{
   await navigator.clipboard.writeText(String(value));
   chip.dataset.copied='true';feedback.textContent='Copiado';
  }catch{feedback.textContent='Mantén pulsado para copiar';}
  setTimeout(()=>{feedback.textContent='';delete chip.dataset.copied;},2200);
 },'cc480-copy');
 chip.setAttribute('aria-label','Copiar '+label+' '+value);
 const icon=window.CCIcons?.node('document');
 if(icon)chip.append(icon);
 const feedback=make('small','cc480-feedback');feedback.setAttribute('role','status');chip.append(feedback);
 return chip;
}
// An unknown date never becomes an invented duration or an active entitlement.
function termBox(label,remaining,rightLabel,rightValue,start,end,now){
 const box=make('div','cc480-term');
 const left=make('div',''),right=make('div','');
 left.append(make('small','',label),remaining);
 right.append(make('small','',rightLabel),make('strong','',rightValue));
 box.append(left,right);
 if(Number.isFinite(start)&&Number.isFinite(end)&&end>start){
  const meter=make('progress','cc480-time');
  meter.max=100;meter.value=Math.max(0,Math.min(100,100*(end-now)/(end-start)));
  meter.setAttribute('aria-label','Tiempo restante');box.append(meter);
 }
 return box;
}
function consultation(code,service){
 return addPanelIcon(button('Consultar código',()=>window.cc318OpenCode(code,service),'cc480-consult'),'key');
}
function purchaseCard(o){
 const row=make('article','cc167-order-row cc480-purchase');
 row.dataset.purchaseId=o.id;
 const supportCase=['PAUSED','REFUNDED'].includes(o.support?.outcome)?o.support:null,paused=supportCase?.outcome==='PAUSED';
 const service=o.service||o.title||'Servicio';
 const now=Date.now(),start=Date.parse(o.valid_from),end=Date.parse(o.valid_until);
 const delivered=o.status==='FULFILLED',pending=o.status==='PAID_AWAITING_DELIVERY';
 const days=Number.isFinite(end)?Math.ceil((end-now)/86400000):null;
 const stopped=(supportCase?(paused?'En pausa':'Reembolsado'):null)||{CANCELLED:'Cancelado',SUSPENDED:'Suspendido',CONSUMED:'Renovación'}[o.lifecycle];
 const status=orderState(o,now);
 const state=({PAUSED:'En pausa',EXPIRED:'Vencido',FUTURE:'Por iniciar',SOON:'Por vencer',CANCELLED:'Cancelado',
  SUSPENDED:'Suspendido',CONSUMED:'Renovación'})[status]||orderStatusName(status);
 row.dataset.tone=paused||pending||state==='Por vencer'?'soon':state==='Entregado'?'active':state==='Por iniciar'?'planned':'expired';
 const header=make('div','cc480-head');
 const mark=window.CCStreamVisual?.serviceMark(service);if(mark)header.append(mark);
 const identity=make('div','cc480-identity');
 identity.append(make('strong','',o.title||service));
 if(o.order_code)identity.append(copyChip(o.order_code,'pedido'));
 else identity.append(make('small','',o.id));
 header.append(identity,make('span','cc480-badge',state));
 const showTime=delivered&&!stopped&&days!==null;
 const mins=Math.floor(Math.round(supportCase?.remaining_seconds||0)/60);
 const saved=[Math.floor(mins/1440)+' d',Math.floor(mins%1440/60)+' h',mins%60+' min'].filter(s=>!s.startsWith('0 ')).join(' ')||'< 1 min';
 const remaining=supportCase?(paused?saved:price(supportCase.credited_pen)):showTime?(end<=now?'Vencido':start>now?'Por iniciar':days===1?'Últimas 24 h':'Faltan '+days+' días'):
  pending?'En espera':stopped||(!delivered?orderStatusName(o.status):'Sin fecha de fin');
 row.append(header,termBox(supportCase?(paused?'Tiempo en pausa':'Abono del ticket'):showTime?'Vigencia':'Estado',make('strong','',remaining),o.access_type||'Importe',price(o.price_pen),
  showTime?start:NaN,end,now));
 const detail=make('div','cc480-facts');
 const fact=(icon,label,value)=>{
  if(!value)return;
  const cell=make('div',''),glyph=window.CCIcons?.node(icon);
  if(glyph)cell.append(glyph);
  const body=make('div','');body.append(make('small','',label),make('span','',value));cell.append(body);detail.append(cell);
 };
 fact('box','Plataforma',o.service);

 if(showTime)fact('calendar','Vencimiento · Perú',orderDate(o.valid_until));
 if(detail.childElementCount)row.append(detail);
 row.append(contactSeller(o));
 const actions=make('div','cc480-purchase-footer cc-sale-footer');
 const usable=delivered&&!stopped&&!(end<=now)&&!(start>now);
 const support=orderSupport(o);
 if(pending)row.append(make('p','cc-sale-pending',validPhone(o.seller_whatsapp)?'Para solicitar la activación, abre WhatsApp y pulsa Enviar.':'Solicita la activación en Soporte.'));
 if(usable&&o.has_access)row.append(accessButton(o));
 const code=usable&&o.order_code&&o.has_code!==false?consultation(o.order_code,service):null;
 if(code)actions.append(code);
 actions.append(support);
 if(orderDate(o.created_at))row.append(make('time','cc480-date','Compra · '+orderDate(o.created_at)));
 row.append(actions);
 return row;
}
function orderState(o,now=Date.now()){
 const ticket=o.support?.outcome;
 if(ticket==='REFUNDED'||o.status==='REFUNDED')return 'REFUNDED';
 if(ticket==='PAUSED')return 'PAUSED';
 if(o.status!=='FULFILLED')return o.status;
 if(['SUSPENDED','CONSUMED','CANCELLED'].includes(o.lifecycle))return o.lifecycle;
 const end=Date.parse(o.valid_until);
 if(end<=now)return 'EXPIRED';
 if(Date.parse(o.valid_from)>now)return 'FUTURE';
 if(end<=now+7*86400000)return 'SOON';
 return 'FULFILLED';
}
function orderSupport(o){
 const ticket=o.support?.ticket_id;
 return addPanelIcon(button(ticket?'Ver ticket':'Soporte',()=>window.cc398Support?.open(ticket?{ticket}:o.id),'cc166-secondary'),'chat');
}
const orderSearch={orders:'',sales:''};
function searchText(value){
 return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
}
function orderMatches(o,terms){
 const text=searchText([o.order_code||o.id,o.title,o.service,o.access_type,o.supplier].filter(Boolean).join(' '));
 const compact=text.replaceAll(' ','');
 return terms.every(t=>text.includes(t)||compact.includes(t));
}
function saleCard(o){
 const line=make('article','cc167-order-row cc-book-sale');
 const pending=o.status==='PAID_AWAITING_DELIVERY',delivered=o.status==='FULFILLED';
 line.dataset.tone=pending?'soon':delivered?'active':'expired';
 const header=make('div','cc480-head'),info=make('div','cc480-identity');
 info.append(make('strong','',o.title),copyChip(o.order_code||o.id,'pedido'));
 header.append(info,make('span','cc480-badge',pending?'Por entregar':orderStatusName(o.status)));
 const detail=make('div','cc-book-meta');
 detail.append(make('time','',orderDate(o.created_at)),make('strong','',price(o.price_pen)));
 line.append(header,detail);
 if(data.admin||o.seller_id!==user||(!pending&&!delivered))return line;
 if(o.prepared)line.append(addPanelIcon(make('span','cc-book-ready','Credenciales entregadas'),'check'));
 const actions=make('div','cc-book-actions');
 if(catalogControl&&!o.prepared){
  actions.append(addPanelIcon(button('Entregar credenciales',()=>sellerDelivery(o,false),'cc166-primary'),'key'));
 }
 if(o.order_code){
  const configure=button('Configurar entrega',()=>{window.cc318PrefillDelivery?.(o.order_code);nav('delivery');},'cc166-secondary');
  actions.append(configure);
 }
 if(pending){
  const b=button('Marcar entregado',()=>void markDelivered(o,b),'cc166-secondary');
  b.dataset.deliveryOrder=o.id;b.dataset.orderStatus=o.status;b.disabled=deliveriesPending.has(o.id);
  actions.append(b);
 }
 if(actions.childElementCount)line.append(actions);
 return line;
}
function orderTotals(entries){
 const total=entries.reduce((s,r)=>({sale:s.sale+Number(r.price_pen||0),
  owed:s.owed+(r.status==='REFUNDED'?0:Number(r.seller_payable_pen||0)),
  admin:s.admin+(r.status==='REFUNDED'?0:Number(r.admin_fee_pen||0))}),{sale:0,owed:0,admin:0});
 const box=make('div','cc-book-totals');
 for(const [label,value] of [['Ventas brutas',total.sale],['Vendedor',total.owed],['Comisión',total.admin]]){
  const item=make('div','');item.append(make('small','',label),make('strong','',price(value)));box.append(item);
 }
 return box;
}
function orders(page){orderBrowser(page,false);}
function sales(page){
 if(!data.admin&&!data.super){if(streamContext){view='stream-operations';render(true);}else nav('home');return;}
 orderBrowser(page,true);
}
function updateOrderBrowser(){
 el('cc166-content')?.querySelector('.cc-book')?.dispatchEvent(new Event('cc-orders-updated'));
}
function orderBrowser(page,selling){
 const key=selling?'sales':'orders';
 const current=()=>selling?salesFilter:purchaseFilter;
 const statuses=selling?
  [['all','Todos'],['PAID_AWAITING_DELIVERY','Pendientes'],['FULFILLED','Entregados'],['REFUNDED','Reembolsados'],['DISPUTED','En revisión']]:
  [['all','Todas'],['PAID_AWAITING_DELIVERY','Por activar'],['SOON','Por vencer'],['FULFILLED','Entregadas'],['PAUSED','En pausa'],
   ['EXPIRED','Vencidas'],['FUTURE','Por iniciar'],['REFUNDED','Reembolsadas'],['SUSPENDED','Suspendidas'],['CANCELLED','Canceladas'],['CONSUMED','Renovaciones'],['DISPUTED','En revisión']];
 const section=make('section','cc-book'),header=make('div','cc-book-head');
 const intro=make('div','cc-book-intro'),heading=selling?(data.admin?'Supervisión de pedidos':'Mis ventas'):'Mis compras';
 const status=make('small','');status.setAttribute('role','status');
 intro.append(make('h2','',heading),status);
 const refresh=addPanelIcon(button('',()=>refreshPurchases(refresh),'cc-book-refresh'),'refresh');
 const caption=selling?'Actualizar ventas':'Actualizar compras';
 refresh.setAttribute('aria-label',caption);refresh.title=caption;
 const glyph=window.CCIcons?.node(selling?'store':'bag');
 if(glyph)header.append(glyph);
 header.append(intro,refresh);
 const bar=make('div','cc-book-filters'),search=make('div','cc-book-search'),input=make('input');
 input.type='search';input.maxLength=96;input.autocomplete='off';input.spellcheck=false;
 input.value=orderSearch[key];
 input.placeholder=selling?'Buscar producto o pedido':'Servicio, vendedor o pedido';
 input.setAttribute('aria-label',selling?'Buscar en ventas':'Buscar en compras');
 const glass=window.CCIcons?.node('search');if(glass)search.append(glass);
 const clear=button('×',()=>{input.value='';orderSearch[key]='';draw();input.focus();},'cc-book-clear');
 clear.setAttribute('aria-label','Borrar búsqueda');
 input.addEventListener('input',()=>{orderSearch[key]=input.value;draw();});
 search.append(input,clear);
 const chips=make('div','cc-book-chips');
 chips.setAttribute('role','group');chips.setAttribute('aria-label','Estados de pedidos');
 const choose=value=>{if(selling)salesFilter=value;else purchaseFilter=value;draw();};
 const shortcuts=statuses.slice(0,3).map(([value,label],index)=>{
  const b=button('',()=>choose(value),'cc-book-chip'),num=make('b','');
  b.dataset.filter=value;
  b.append(make('span','',index===1&&selling?'Por entregar':label),num);chips.append(b);
  return {b,num,value};
 });
 const more=make('label','cc-book-more'),select=make('select');
 select.setAttribute('aria-label',selling?'Filtrar pedidos por estado':'Filtrar mis compras por estado');
 for(const [value,label] of statuses)select.add(new Option(label,value));
 select.addEventListener('change',()=>choose(select.value));
 const symbol=window.CCIcons?.node('list');if(symbol)more.append(symbol);
 more.append(select);more.title='Todos los estados';chips.append(more);
 bar.append(search,chips);
 const info=make('div','cc-book-info');
 const activeFilter=button('',()=>choose('all'),'cc-book-tag');
 const summary=make('details','cc-book-finance');
 if(selling)summary.append(make('summary','','Importes de la selección'),make('p','','Los importes corresponden a los pedidos visibles. Consulta los pagos al vendedor en Ventas y liquidaciones.'));
 info.append(activeFilter);if(selling)info.append(summary);
 const results=make('div',selling?'cc-book-sales':'cc-ticket-orders cc480-purchases');
 const empty=make('div','cc-book-empty'),reason=make('strong','');
 const reset=button('Ver todos los pedidos',()=>{orderSearch[key]=input.value='';choose('all');input.focus();},'cc166-secondary');
 empty.append(reason,reset);
 section.append(header,bar,info,results,empty);page.append(section);
 // Keep search, focus and unchanged cards mounted across silent updates.
 const mounted=new Map();
 function draw(background=false){
  if(!section.isConnected)return;
  const now=Date.now(),filter=current(),q=searchText(input.value),terms=q?q.split(' '):[];
  const rows=data.orders.filter(o=>selling?(data.admin||o.seller_id===user):o.buyer_id===user);
  const matching=terms.length?rows.filter(o=>orderMatches(o,terms)):rows;
  const matches=(o,value)=>{
   const state=orderState(o,now);
   if(value==='all')return true;
   if(value==='FULFILLED')return o.status==='FULFILLED'&&!['PAUSED','REFUNDED'].includes(state);
   return value===state;
  };
  const list=matching.filter(o=>matches(o,filter));
  if(filter==='SOON')list.sort((a,b)=>Date.parse(a.valid_until)-Date.parse(b.valid_until));
  if(selling&&(filter==='all'||filter==='PAID_AWAITING_DELIVERY')){
   list.sort((a,b)=>{
    const ap=a.status==='PAID_AWAITING_DELIVERY',bp=b.status==='PAID_AWAITING_DELIVERY';
    return ap===bp?(ap?Date.parse(a.created_at)-Date.parse(b.created_at):0):ap?-1:1;
   });
  }
  clear.hidden=!input.value;
  for(const {b,num,value} of shortcuts){
   b.setAttribute('aria-pressed',String(value===filter));
   num.textContent=matching.filter(o=>matches(o,value)).length;
  }
  select.value=filter;
  const custom=!shortcuts.some(x=>x.value===filter);
  more.dataset.selected=String(custom);activeFilter.hidden=!custom;info.hidden=!custom&&!selling;
  if(custom)activeFilter.textContent=select.selectedOptions[0].textContent+'  ×';
  status.textContent=(filter!=='all'||q?list.length+' de ':'')+rows.length+(rows.length===1?' pedido':' pedidos')+(rows.length===100?' recientes':'');
  if(selling){
   const totals=orderTotals(list);
   summary.querySelector('.cc-book-totals')?.remove();summary.firstChild.after(totals);
   summary.hidden=!list.length;info.hidden=!custom&&!list.length;
  }
  const workspace=section.closest('.cc166-workspace');
  const top=workspace?.getBoundingClientRect().top||0;
  const anchor=background&&workspace?.scrollTop>100&&Array.from(results.children).find(n=>n.getBoundingClientRect().bottom>top+60);
  const priorTop=anchor?anchor.getBoundingClientRect().top:0;
  const keep=new Set(list.map(o=>o.id));
  for(const [id,entry] of mounted)if(!keep.has(id)){entry.node.remove();mounted.delete(id);}
  for(const [index,o] of list.entries()){
   const signature=JSON.stringify([o,orderState(o,now),Math.ceil((Date.parse(o.valid_until)-now)/86400000)]);
   let entry=mounted.get(o.id);
   if(entry?.signature!==signature){
    const node=selling?saleCard(o):purchaseCard(o);
    entry?.node.replaceWith(node);
    entry={node,signature};mounted.set(o.id,entry);
   }
   if(results.children[index]!==entry.node)results.insertBefore(entry.node,results.children[index]||null);
  }
  results.hidden=!list.length;empty.hidden=!!list.length;
  if(!list.length){
   reason.textContent=!rows.length?(selling?'Todavía no hay ventas.':'Todavía no tienes compras.'):q?'No encontramos esos pedidos.':'No hay pedidos en este estado.';
   reset.hidden=!rows.length;
  }
  if(anchor?.isConnected)workspace.scrollTop+=anchor.getBoundingClientRect().top-priorTop;
 }
 section.addEventListener('cc-orders-updated',()=>draw(true));
 draw();
}
function syncSellerButtons(){
 const publishButton=el('cc166-publish-form')?.querySelector('button[type="submit"]');
 if(publishButton){publishButton.disabled=publishing;publishButton.textContent=publishing?'Publicando…':'Publicar servicio';}
 for(const b of el('cc166-content')?.querySelectorAll('[data-delivery-order]')||[]){
  const pending=deliveriesPending.has(b.dataset.deliveryOrder);
  b.disabled=pending||b.dataset.orderStatus!=='PAID_AWAITING_DELIVERY';
  b.textContent=pending?'Confirmando entrega…':b.dataset.orderStatus==='FULFILLED'?'Entregado':'Marcar entregado';
 }
}
async function markDelivered(order,b){
 if(data.admin){notice('Solo el vendedor puede marcar su pedido como entregado.');return;}
 if(!verified||!data.super||order?.seller_id!==user||order.status!=='PAID_AWAITING_DELIVERY'||deliveriesPending.has(order.id))return;
 if(!window.confirm('¿Confirmas que entregaste el producto al comprador? Esta acción no transfiere ni libera dinero.'))return;
 const uid=user,jwt=token;deliveriesPending.add(order.id);syncSellerButtons();
 try{
  const ok=await api('rpc/cc_portal_mark_stream_order_delivered','POST',{p_order_id:order.id});
  if(session()?.userId!==uid||session()?.jwt!==jwt)return;
  if(ok){
   await load({background:true});
   if(session()?.userId===uid&&view==='sales')notice('Entrega marcada como completada.');
  }
  else notice('El pedido ya había sido atendido o no tienes permiso.');
 }catch(e){if(session()?.userId===uid)notice('No se pudo cambiar el estado: '+String(e.message||e));}
 finally{deliveriesPending.delete(order.id);if(session()?.userId===uid)syncSellerButtons();}
}

function supplierProfile(target=null,onboarding=false){
 const panel=make(onboarding?'section':'details','cc424-supplier-panel');
 if(!onboarding){
  panel.classList.add('cc171-inline-details');
  panel.append(make('summary','','Perfil de proveedor'));
 }
 const isOpen=()=>onboarding||panel.open;
 const body=make('div','cc424-supplier-fields');
 const status=make('p','cc166-note','');status.setAttribute('role','status');
 panel.append(body,status);
 const uid=user,owner=session();
 const sameSession=()=>session()===owner&&session()?.userId===uid&&!!session()?.jwt;
 const input=(caption,type,max)=>{
  const label=make('label','',caption),field=document.createElement('input');
  field.type=type;field.required=true;
  if(max)field.maxLength=max;
  label.append(field);body.append(label);
  return field;
 };
 let initialized=false;
 async function loadSupplier(){
  if(initialized||!isOpen())return;
  initialized=true;status.textContent='Consultando perfil…';
  try{
   const record=await api('rpc/cc424_supplier_profile','POST',target?{p_seller:target}:{});
   if(!sameSession()||!panel.isConnected)return;
   status.textContent='';
   if(target&&!record?.public_id){status.textContent='El proveedor todavía debe registrar su ID y logo.';return;}
   const idField=input('ID comercial público','text',40);idField.minLength=3;
   idField.value=record?.public_id||'';
   if(!target&&record?.public_id)idField.readOnly=true;
   const second=target?input('Motivo de validación','text',500):input('Logo público','file');
   let previewedFile=null,extension='';
   idField.autocomplete='off';
   const commercialId=()=>idField.value.trim().replace(/ +/g,' ');
   let refreshPreview=()=>{};
   if(!target){
    idField.placeholder='Ej. Stream Norte';idField.spellcheck=false;
    const idHelp=make('small','cc484-id-hint',record?.public_id?'Solo ADMIN puede corregir tu ID.':'De 3 a 40 caracteres. Solo ADMIN podrá corregirlo.');
    idField.after(idHelp);
    const pick=second.closest('label');pick.classList.add('cc484-file');
    const upload=make('span','cc484-upload'),uploadText=make('strong','',record?.logo_path?'Cambiar logo':'Elegir logo');
    const glyph=window.CCIcons?.node('upload')||make('span','','＋');
    upload.append(glyph,uploadText);
    pick.insertBefore(upload,second);
    pick.append(make('small','cc484-id-hint','JPG, PNG o WebP · Máximo 2 MB'));
    second.setAttribute('aria-label','Seleccionar logo público');
    second.accept='image/jpeg,image/png,image/webp';
    const preview=make('section','cc425-supplier-preview');
    preview.append(make('h3','','Vista previa del catálogo'));
    const byline=make('p','cc423-seller');
    const logo=make('img','cc424-catalog-logo');logo.alt='';logo.hidden=true;
    const name=make('span','','');
    byline.append(logo,name);preview.append(byline);
    const logoStatus=make('p','cc166-note','');
    logoStatus.setAttribute('role','status');preview.append(logoStatus);
    const savedLogo=/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(record?.logo_path||'')
     ?session().root+'/storage/v1/object/public/cc-stream-supplier-logos/'+record.logo_path:'';
    const showLogo=url=>{
     if(url)logo.src=url;
     else logo.removeAttribute('src');
     logo.hidden=!url;
    };
    refreshPreview=()=>{
     const normalized=commercialId();
     name.textContent=normalized||'Tu ID comercial';
     const idOk=Array.from(normalized).length>=3;
     const validLogo=!!previewedFile&&second.files[0]===previewedFile&&!second.validationMessage;
     save.disabled=!idOk||!validLogo;
     idField.setAttribute('aria-invalid',String(!idOk&&!!idField.value));
     uploadText.textContent=validLogo?'Cambiar logo':'Elegir logo';
     pick.classList.toggle('is-ready',validLogo);
     note.textContent=!idOk?(validLogo?'Falta el ID comercial.':'Escribe tu ID y selecciona un logo.'):!validLogo?(record?.public_id?'Selecciona otro logo para actualizarlo.':'Selecciona tu logo para continuar.'):record?.public_id?'Tu nuevo logo está listo.':'Revisa tu ID antes de confirmar.';
     note.classList.toggle('is-ready',!save.disabled);
    };
    idField.addEventListener('input',refreshPreview);
    second.addEventListener('change',async()=>{
     const file=second.files[0];
     previewedFile=null;extension='';showLogo(savedLogo);
     second.setCustomValidity('');
     refreshPreview();
     logoStatus.textContent=file?'Verificando imagen…':'';
     if(!file)return;
     try{
      if(file.size>2*1024*1024)throw Error('El logo puede pesar hasta 2 MB.');
      if(!window.cc170Flyers?.inspectFile)throw Error('El módulo de imágenes aún se está cargando. Vuelve a seleccionar el logo.');
      const type=await window.cc170Flyers.inspectFile(file);
      const url=await new Promise((resolve,reject)=>{
       const reader=new FileReader();
       reader.onload=()=>resolve(reader.result);
       reader.onerror=()=>reject(Error('No se pudo leer el logo.'));
       reader.readAsDataURL(file);
      });
      const sample=new Image();sample.src=url;
      await sample.decode().catch(()=>{throw Error('No se pudo abrir el logo. Selecciona otra imagen.');});
      if(file!==second.files[0]||!sameSession())return;
      previewedFile=file;extension=type;showLogo(url);logoStatus.textContent='';
     }catch(e){
      if(file!==second.files[0]||!sameSession())return;
      second.setCustomValidity(e.message);logoStatus.textContent=e.message;
     }
     refreshPreview();
    });
    body.append(preview);
    showLogo(savedLogo);
    name.textContent=commercialId()||'Tu ID comercial';
   }
   const note=make('p','cc166-note',target?'La corrección se aplicará a todas sus publicaciones.':
    '');
   if(!target){note.classList.add('cc484-next');note.setAttribute('role','status');}
   body.append(note);
   const save=button(target?'Validar cambio de ID':record?.public_id?'Guardar logo':'Registrar ID y logo',async()=>{
    if(!sameSession()||!idField.reportValidity()||!second.reportValidity())return;
    save.disabled=true;idField.disabled=true;second.disabled=true;status.textContent='Guardando…';
    try{
     if(target){
      await api('rpc/cc424_admin_supplier_id','POST',{p_seller:target,p_expected_id:record.public_id,
       p_new_id:idField.value,p_reason:second.value});
     }else{
      const file=second.files[0];
      if(!file||file!==previewedFile||!extension)throw Error('Selecciona un logo válido y revisa la vista previa.');
      if(!sameSession())return;
      const {root,key}=session();
      const path=crypto.randomUUID()+'.'+extension;
      const result=await fetch(root+'/storage/v1/object/cc-stream-supplier-logos/'+path,{
       method:'POST',headers:{apikey:key,Authorization:'Bearer '+session().jwt,'Content-Type':file.type},body:file
      });
      if(!result.ok)throw Error('No se pudo subir el logo.');
      if(!sameSession())return;
      const saved=await api('rpc/cc424_save_supplier','POST',{p_public_id:commercialId(),p_logo_path:path});
      if(!saved?.public_id)throw Error('El servidor no confirmó el registro.');
      if(!sameSession())return;
      data.supplierProfile=saved;
      if(onboarding&&view==='supplier-onboarding'){
       nav(data.super?'publish':'stream-operations');
       notice('Perfil de proveedor registrado.');
       void window.cc169RefreshCatalog?.();
       return;
      }
     }
     if(!sameSession())return;
     body.replaceChildren();initialized=false;
     await loadSupplier();
     status.textContent=target?'ID actualizado y cambio registrado.':'Perfil de proveedor guardado.';
     void window.cc169RefreshCatalog?.();
    }catch(e){if(sameSession())status.textContent=String(e.message||e);}
    finally{save.disabled=false;idField.disabled=false;second.disabled=false;if(panel.isConnected&&save.isConnected)refreshPreview();}
   },'cc166-primary');
   if(!target)refreshPreview();
   body.append(save);
  }catch(e){
   initialized=false;
   if(!sameSession())return;
   status.replaceChildren(make('span','','No se pudo cargar el perfil. '),
    button('Reintentar',()=>void loadSupplier(),'cc166-secondary'));
  }
 }
 if(onboarding)queueMicrotask(()=>void loadSupplier());
 else panel.addEventListener('toggle',()=>void loadSupplier());
 return panel;
}

function supplierOnboarding(page,draft){
 if(draft){page.append(draft);return;}
 const welcome=card('Tu perfil de proveedor',
  'Elige cómo aparecerás en el catálogo de STREAM BULL’S.');
 welcome.id='cc425-supplier-onboarding';
 const symbol=window.CCIcons?.node('store');
 if(symbol)welcome.querySelector('h2').prepend(symbol);
 supplierEditorSession=token;
 welcome.append(supplierProfile(null,true));
 if(!catalogControl)welcome.append(button('Completar más tarde',()=>nav('home'),'cc484-later cc166-secondary'));
 page.append(welcome);
}

async function loadCategories(target){
 try{
  const response=await api('rpc/cc_catalog_facets','POST',{});
  if(!response?.categories?.length)throw Error();
  for(const name of response.categories){
   if(target.tagName==='SELECT')target.add(new Option(name,name));
   else target.append(make('span','cc-category-chip',name));
  }
 }catch{
  if(target.tagName==='SELECT')target.options[0].text='Categorías no disponibles';
  else target.textContent='No se pudieron cargar las categorías.';
 }
}
function manageCategories(page){
 title(page,'Categorías','Organiza los servicios del catálogo público.');
 const list=make('div','cc-category-list');
 const editor=make('form','cc-category-editor');
 const input=make('input');
 input.placeholder='Nombre de la categoría';input.setAttribute('aria-label',input.placeholder);
 input.required=true;input.minLength=2;input.maxLength=40;
 const add=make('button','cc166-primary','＋ Agregar categoría nueva');
 const status=make('p','cc166-note');status.setAttribute('role','status');
 editor.append(input,add);page.append(list,editor,status);
 void loadCategories(list);
 editor.onsubmit=async e=>{
  e.preventDefault();if(add.disabled||!verified||!data.admin)return;
  add.disabled=true;
  try{
   const name=await api('rpc/cc_catalog_add_category','POST',{p_name:input.value.trim()});
   if(typeof name!=='string')throw Error();
   list.replaceChildren();await loadCategories(list);input.value='';
   status.textContent='Categoría agregada: '+name;
   window.cc169RefreshCatalog?.();
  }catch{status.textContent='No se guardó. Revisa el nombre, los duplicados y tu sesión.';}
  finally{add.disabled=false;}
 };
}
function publish(page){
 if(data.admin||!data.super)return overview(page);
 title(page,'Publicar servicios · STREAM BULL’S','Publicaciones registradas por el servidor con autor y stock.');
 const box=card('Nuevo servicio','Registra tu ID comercial y logo en el perfil de proveedor antes de publicar.');
 box.append(supplierProfile());
 if(catalogControl)box.append(sellerPhonePanel());
 const form=make('form','cc166-form');form.id='cc166-publish-form';
 const specs=[
 ['service','Plataforma','select'],['title','Nombre del producto','text'],
 ['days','Duración (días)','number'],['price','Precio al público (S/)','number'],
 ['distributor','Precio reseller / distribuidor (S/)','number'],
 ['cost','Costo de adquisición (S/)','number'],['stock','Stock disponible','number'],
 ['description','Descripción','textarea'],['terms','Términos y condiciones','textarea']
 ];
 for(const [key,name,type] of specs){
  const label=make('label','',name);let input;
  if(type==='select'){input=document.createElement('select');
   ['Netflix','YouTube','Disney+','Prime Video','HBO','Paramount+','Google One','Spotify','Crunchyroll','CapCut','Canva','ChatGPT Plus','Otro'].forEach(n=>{const o=make('option','',n);o.value=n;input.append(o);});}
  else if(type==='textarea'){input=document.createElement('textarea');input.rows=key==='description'?9:6;
   input.className='cc422-product-text';
   const count=make('small','cc166-note');
   const update=()=>{
    const length=Array.from(input.value).length;
    count.textContent=length.toLocaleString('es-PE')+' / 12.000 caracteres';
    input.setCustomValidity(length>12000?'El máximo es 12.000 caracteres.':'');
   };
   label.append(input,count);input.addEventListener('input',update);update();}
  else{input=document.createElement('input');input.type=type;if(type==='number'){input.min=key==='days'?'1':'0';input.step=key==='days'||key==='stock'?'1':'0.01';}}
  input.name=key;if(type!=='textarea')input.required=true;if(key==='days')input.value='30';if(type!=='textarea')label.append(input);if(['price','distributor'].includes(key)&&window.cc391Usd)label.append(window.cc391Usd.bind(input));form.append(label);
 }
 if(catalogControl){
  const service=form.elements.service;
  const extra=make('label','','Nombre del servicio');
  const custom=make('input');custom.name='catalog_service';custom.maxLength=64;
  extra.append(custom);
  const toggle=()=>{custom.required=service.value==='Otro';extra.hidden=!custom.required;extra.style.display=extra.hidden?'none':'';};
  service.addEventListener('change',toggle);toggle();
  const fields=[extra];
  for(const [key,label,values] of [['category','Categoría',[]],['access','Tipo de acceso',['Cuenta completa','Perfil','Licencia','Otro']]]){
   const field=make('label','',label),select=make('select');
   select.required=true;select.name=key;select.add(new Option('Selecciona…',''));
   values.forEach(v=>select.add(new Option(v,v)));
   if(key==='category')void loadCategories(select);
   field.append(select);fields.push(field);
  }
  service.closest('label').after(...fields);
  window.ccCatalogArt?.picker(form);
 }
 const reminder=make('p','cc166-note','Publica solo servicios con autorización de distribución. Indica quién vende, qué incluye el precio, las restricciones de uso y el plazo de entrega. ');
 const policies=make('a','','Revisar los términos');
 policies.href='/terminos/';policies.target='_blank';policies.rel='noopener noreferrer';
 reminder.append(policies);form.append(reminder);
 const save=make('button','cc166-primary','Publicar servicio');save.type='submit';form.append(save);
 form.addEventListener('submit',e=>{e.preventDefault();void publishSave(new FormData(form),save);});
 window.cc170Flyers?.attachForm(form);
 if(streamContext){const composer=make('details','sb389-composer');composer.open=publishing;composer.append(make('summary','','＋ Publicar un servicio'),form);box.append(composer);}else box.append(form);if(window.cc391Usd)box.append(window.cc391Usd.note());page.append(box);
 const list=card('Mis servicios publicados','Hasta 100 publicaciones recientes de tu cuenta. Cada compra conserva su precio registrado y su estado de entrega.');
 const products=(data.ownProducts||data.products).filter(p=>p.seller_id===user);
 if(!products.length)list.append(make('p','cc166-empty','Aún no hay publicaciones.'));
 for(const p of products){
  const row=make('div','cc166-product cc167-stock-row');
  row.append(make('strong','',p.title));
  const ownPrice=data.priceDetails.find(info=>info.id===p.id);
  row.append(make('span','',p.service+' · Stock '+p.stock+' · '+p.status));
  const prices=make('div','cc391-own-prices');
  for(const [label,value] of [['Público',p.price_pen],['Distribuidor',ownPrice?.distributor_price_pen]]){const item=make('span','',label+' '+(value==null?'sin verificar':price(value)));if(value!=null&&window.cc391Usd)item.append(window.cc391Usd.amount(value));prices.append(item);}row.append(prices);
  const actions=make('div','cc167-actions');
  const edit=button('Editar precios',()=>void editPrices(p,ownPrice),'cc166-secondary');edit.disabled=!ownPrice;if(!ownPrice)edit.title='Actualiza para verificar ambos precios';actions.append(edit);
  actions.append(button('Actualizar stock',()=>void editProduct(p,'stock'),'cc166-secondary'));
  actions.append(button(p.status==='ACTIVE'?'Pausar':'Reactivar',()=>void editProduct(p,'status'),'cc166-secondary'));
  if(catalogControl)actions.append(button('Preparar accesos',()=>sellerDelivery(p,true),'cc166-primary'));
  row.append(actions);
  window.cc170Flyers?.decorateRow(row,p);
  list.append(row);
 }
 page.append(list);
}
async function editPrices(product,details){
 if(data.admin||!data.super||!details)return;
 const oldPublic=Number(details?.public_price_pen??product.price_pen);
 const oldDistributor=Number(details?.distributor_price_pen??oldPublic);
 const publicInput=window.prompt('Nuevo precio para AFILIADO / PÚBLICO (S/) · '+
   product.title,String(oldPublic));
 if(publicInput===null)return;
 const distributorInput=window.prompt('Nuevo precio para RESELLER (S/) · '+
   product.title,String(oldDistributor));
 if(distributorInput===null)return;
 const pub=Number(publicInput),dist=Number(distributorInput);
 if(!Number.isFinite(pub)||!Number.isFinite(dist)||pub<=0||pub>10000||
    dist<=0||dist>pub||Math.abs(pub*100-Math.round(pub*100))>1e-7||
    Math.abs(dist*100-Math.round(dist*100))>1e-7){
  notice('Precios inválidos. Deben tener máximo 2 decimales y el precio reseller no debe superar el público.');return;
 }
 if(!window.confirm('¿Guardar precios de '+product.title+'? Público '+
    price(pub)+' · Reseller '+price(dist)+'. Las compras futuras usarán estas tarifas.'))return;
 const uid=user,jwt=token;
 try{
  const result=await api('rpc/cc_portal_update_stream_prices','POST',{
   p_product_id:product.id,p_public_price_pen:pub,p_distributor_price_pen:dist
  });
  if(!result?.updated)throw Error('Actualización no confirmada');
  if(session()?.userId!==uid||session()?.jwt!==jwt)return;
  await load();view='publish';render();
  notice('Ambos precios se actualizaron. Las compras anteriores conservan su precio pagado.');
  window.cc169RefreshCatalog?.();
 }catch(e){
  if(user===uid)notice('No se actualizaron los precios: '+String(e?.message||e));
 }
}
async function editProduct(p,kind){
 const args={p_product_id:p.id,p_stock:null,p_status:null,p_whatsapp:null};
 if(kind==='stock'){
  const answer=window.prompt('Stock disponible para '+p.title+' (0 a 100000):',String(p.stock));
  if(answer===null)return;
  const n=Number(answer);
  if(!Number.isInteger(n)||n<0||n>100000){notice('Ingresa un stock entero válido.');return;}
  args.p_stock=n;
 }else if(kind==='status'){
  const next=p.status==='ACTIVE'?'PAUSED':'ACTIVE';
  if(!window.confirm('¿Cambiar '+p.title+' a '+(next==='ACTIVE'?'Activo':'Pausado')+'?'))return;
  args.p_status=next;
 }else return;
 const uid=user,jwt=token;
 try{
  await api('rpc/cc_portal_update_stream_product','POST',args);
  if(session()?.userId!==uid||session()?.jwt!==jwt)return;
  await load();
  if(!data.admin)view='publish';
  render();notice('Producto actualizado correctamente.');
  window.cc169RefreshCatalog?.();
 }catch(e){if(session()?.userId===uid)notice('No se actualizó: '+String(e?.message||e));}
}
async function publishSave(fd,b){
 if(!user||!verified||data.admin||!data.super||publishing)return;
 const s=session(),uid=user,jwt=token;
 const value=k=>String(fd.get(k)||'').trim(),days=Number(value('days')),stock=Number(value('stock')),p=Number(value('price')),d=Number(value('distributor')),c=Number(value('cost'));
 if(!(p>0&&d>0&&c>=0&&c<=d&&d<=p&&p<=10000&&Number.isInteger(days)&&days>=1&&Number.isInteger(stock)&&stock>=1&&Math.abs(p*100-Math.round(p*100))<1e-7&&Math.abs(d*100-Math.round(d*100))<1e-7&&Math.abs(c*100-Math.round(c*100))<1e-7)){
  notice('Verifica que costo ≤ reseller ≤ público, con 2 decimales como máximo, además de stock y duración.');return;
 }
 if(!validPhone(data.profile?.phone_e164)){
  const panel=el('cc166-content')?.querySelector('.cc-sale-phone');
  if(panel){panel.open=true;panel.querySelector('input')?.focus();}
  notice('Primero guarda el WhatsApp de ventas con tu código de país.');return;
 }
 publishing=true;syncSellerButtons();
 try{
 const flyer=fd.get('flyer');
 const hasFlyer=flyer instanceof Blob&&flyer.size>0;
 if(hasFlyer){
  try{
   if(!window.cc170Flyers?.inspectFile)throw Error('No se ha cargado el módulo de imágenes. Actualiza la página.');
   await window.cc170Flyers.inspectFile(flyer);
  }catch(e){notice('Flyer inválido: '+String(e.message||e));return;}
 }
 b.disabled=true;b.textContent='Publicando…';
  // Conservar la RPC V167 y el MISMO id comercial: no crear un producto por cada imagen.
  const productId=await api(catalogControl?'rpc/cc_control_publish':'rpc/cc_portal_publish_stream_product_v2','POST',{
   ...(catalogControl?{
    p_tone:value('tone')||'#5246dc',p_effect:value('effect')||'Nebulosa y rayos',
    p_category:value('category'),p_access:value('access'),p_catalog_service:value('catalog_service')}:{}),
   p_service:value('service'),p_title:value('title'),p_duration_days:days,p_price_pen:p,
   p_distributor_price_pen:d,p_cost_pen:c,p_stock:stock,p_whatsapp:digits(data.profile.phone_e164),p_description:value('description'),
   ...(value('terms')?{p_terms:value('terms')}:{})
  });
  if(!productId||typeof productId!=='string')throw Error('El servidor no confirmó el producto.');
  if(session()?.userId!==uid||session()?.jwt!==jwt)return;
  let flyerError='';
  if(hasFlyer){
   try{
    b.textContent='Subiendo flyer…';
    await window.cc170Flyers.upload({id:productId,seller_id:uid},flyer);
   }catch(e){flyerError=String(e?.message||e);}
  }
  if(session()?.userId!==uid||session()?.jwt!==jwt)return;
  discardPublishDraft=true;await load();nav('publish');
  if(flyerError)notice('Servicio publicado. El flyer quedó pendiente: '+flyerError+'. Puedes añadirlo desde Mis servicios, sin publicar de nuevo.');
  else notice(hasFlyer?'Servicio y flyer publicados en el catálogo público.':'Servicio publicado. Puedes agregarle un flyer cuando quieras.');
  window.cc169RefreshCatalog?.();
 }catch(e){if(session()?.userId===uid)notice('No se pudo publicar: '+String(e.message||e));}
 finally{publishing=false;discardPublishDraft=false;b.disabled=false;if(b.isConnected)b.textContent='Publicar servicio';syncSellerButtons();}
}

function trialDate(value){
 if(!value)return '—';
 try{return new Date(value).toLocaleDateString('es-PE',
   {timeZone:'America/Lima',year:'numeric',month:'short',day:'numeric'});}
 catch(_){return '—';}
}
function roleLabel(role){
 return ({ADMIN:'ADMIN',AFFILIATE:'AFILIADO',RESELLER:'RESELLER',
  SUPER_RESELLER:'SÚPER RESELLER'})[role]||'AFILIADO';
}
function accessLabel(item){
 if(item.is_admin)return 'Acceso administrativo';
 const live=accountBusinesses(item).filter(businessLive);
 return live.length?live.map(x=>serviceName(x.service)+' · vigente hasta '+trialDate(x.active_until)).join(' · '):'Afiliado · sin negocios activos';
}
async function loadAdminAccounts(force=false){
 if(!data.admin||!user||!session()?.jwt)return;
 if(adminAccountsState==='loading'||(adminAccountsState==='ready'&&!force))return;
 adminAccountsState='loading';adminAccountsError='';
 const uid=user,jwt=token;
 try{
  const result=await api('rpc/cc_portal_admin_accounts_v2','POST',{});
  if(user!==uid||token!==jwt||session()?.jwt!==jwt)return;
  if(!Array.isArray(result))throw Error('Respuesta de usuarios inválida');
  adminAccounts=result;
  adminAccountsState='ready';
 }catch(e){
  if(user!==uid||token!==jwt||session()?.jwt!==jwt)return;
  adminAccountsState='error';
  adminAccountsError=String(e?.message||e);
 }finally{
  if(user===uid&&session()?.jwt===jwt&&['home','attention','admin','approvals','wallet','bonuses'].includes(view))render();
 }
}
async function adminSetSuper(person,enable,percent,btn){
 if(!data.admin||adminActionBusy||person.is_admin||!verified)return;
 const paid=!!(person.paid_until&&Date.parse(person.paid_until)>Date.now());
 if(enable&&!paid){notice('Primero debe activar su membresía pagada de STREAM BULL’S desde su propia billetera. ADMIN solo autoriza después del pago.');return;}
 const commission=Number(percent);
 if(!Number.isFinite(commission)||commission<0||commission>100||
    Math.abs(commission*100-Math.round(commission*100))>0.00001){
  notice('La comisión debe estar entre 0 y 100, máximo dos decimales.');return;
 }
 const name=person.registry_alias||person.display_name||person.email;
 const live=person.paid_until&&Date.parse(person.paid_until)>Date.now();
 const text=enable?
  '¿Autorizar a '+name+' como Súper reseller de STREAM BULL’S? Comisión de futuras ventas: '+commission+' %. La autorización no cobra ni activa una suscripción.':
  '¿Revocar el permiso Súper reseller de '+name+'? Conservará sus pagos y su cuenta.';
 if(!window.confirm(text))return;
 adminActionBusy=true;btn.disabled=true;
 try{
  const result=await api('rpc/cc_portal_admin_set_super_reseller','POST',{
   p_email:person.email,p_enabled:enable,p_admin_percent:commission
  });
  const success=!!result?.updated;
  if(!success)throw Error('El servidor no confirmó el cambio');
  adminAccountsState='idle';
  await loadAdminAccounts(true);
  if(session()?.userId===user&&['approvals','admin'].includes(view))
   notice((enable?'Súper reseller autorizado: ':'Permiso especial retirado: ')+name+
    '. Los pagos y días de membresía se conservan.');
 }catch(e){notice('No se aplicó el permiso: '+String(e?.message||e));}
 finally{adminActionBusy=false;btn.disabled=false;}
}
async function adminRenameAlias(person,next,btn){
 if(!data.admin||adminActionBusy)return;
 const alias=String(next||'').trim();
 if(alias.length<2||alias.length>80){notice('El nombre de registro debe tener de 2 a 80 caracteres.');return;}
 if(!Number.isInteger(Number(person.registry_no))){notice('Número CLAN no verificado.');return;}
 if(alias===person.registry_alias)return;
 if(!confirm('¿Renombrar '+person.registry_code+' a '+alias+'? No se modificará su correo ni acceso.'))return;
 adminActionBusy=true;btn.disabled=true;
 try{
  const ok=await api('rpc/cc_portal_admin_set_registry_alias','POST',{
   p_registry_no:Number(person.registry_no),p_alias:alias
  });
  if(ok!==true)throw Error('No se confirmó el cambio');
  await loadAdminAccounts(true);
  if(view==='admin')notice('Nombre actualizado; el número '+person.registry_code+' se conserva.');
 }catch(e){notice('No se guardó el nombre: '+String(e?.message||e));}
 finally{adminActionBusy=false;btn.disabled=false;}
}
function adminAccountRow(person){
 const wrap=make('article','cc171-person cc176-user-row cc246-user');
 const identity=make('div','cc171-person-id');
 const icon=make('span','cc171-avatar',
   String(person.registry_alias||person.display_name||person.email||'?').trim().charAt(0).toUpperCase());
 const info=make('div','cc171-identity');
 info.append(make('span','cc174-registry-id',person.registry_code||'Sin número'));
 info.append(make('strong','',person.registry_alias||person.display_name||person.email));
 info.append(make('small','',person.email||'Correo no registrado'));
 identity.append(icon,info);wrap.append(identity);
 const state=make('div','cc171-person-role');
 state.append(make('strong','cc171-role-label',roleLabel(accountRole(person))));
 state.append(make('small',accountBusinesses(person).some(businessLive)?
  'cc171-status-active':'cc171-status-pending',accessLabel(person)));
 wrap.append(state);
 const detail=make('details','cc246-user-details');
 const fileKey=String(person.registry_code||person.user_id||person.email);
 detail.open=adminOpenFiles.has(fileKey);
 const toggle=make('summary','cc246-eye',detail.open?'Ocultar ficha':'Ver ficha');
 toggle.title='Ver datos y acciones de '+(person.registry_code||'usuario');
 toggle.setAttribute('aria-label',toggle.title);
 detail.append(toggle);
 detail.addEventListener('toggle',()=>{
  if(detail.open)adminOpenFiles.add(fileKey);else adminOpenFiles.delete(fileKey);
  toggle.textContent=detail.open?'Ocultar ficha':'Ver ficha';
  toggle.setAttribute('aria-label',(detail.open?'Ocultar':'Ver')+' datos y acciones de '+(person.registry_code||'usuario'));
 });
 const expanded=make('div','cc246-expanded');
 const fields=make('div','cc246-fields');
 for(const [label,value] of [
  ['Celular',person.phone||'No registrado'],
  ['Fecha de registro',safeDate(person.registered_at)],
  ['Documento',[person.document_type,person.document_number].filter(Boolean).join(' ')||'No registrado'],
  ['Ubicación',[person.region,person.province,person.district].filter(Boolean).join(', ')||'No registrada']
 ]){
  const field=make('div','cc246-field');
  field.append(make('small','',label),make('strong','',value));fields.append(field);
 }
 if(!person.is_admin)appendBusinessStatus(expanded,accountBusinesses(person));
 expanded.append(fields);
 const actions=make('div','cc171-person-actions');
 if(person.user_id&&window.cc394OpenRecords)actions.append(button('Actividad, saldos y clientes',()=>window.cc394OpenRecords(person),'cc166-primary cc171-small'));
 const rename=make('details','cc171-inline-details cc174-rename');
 rename.append(make('summary','','Editar nombre'));
 const tools=make('div','cc171-edit');
 const input=document.createElement('input');input.type='text';input.maxLength=80;
 input.value=person.registry_alias||person.display_name||'';
 input.setAttribute('aria-label','Nombre del '+(person.registry_code||person.email));
 const save=button('Guardar nombre',()=>void adminRenameAlias(person,input.value,save),'cc166-secondary cc171-small');
 tools.append(input,save);rename.append(tools);actions.append(rename);
 if(person.is_admin)actions.append(make('span','cc171-admin-protected','ADMIN protegido'));
 else{
  if(person.user_id){
   const external=make('details','cc171-inline-details');
   external.append(make('summary','','Cuentas externas'));
   external.addEventListener('toggle',()=>{if(external.open&&!external.querySelector('.cc166-card'))externalControl(external,person.user_id);});
   actions.append(external);
  }
  const funds=make('details','cc171-inline-details cc446-disclosure');
  funds.append(make('summary','','Recargas y bonos'));
  const quick=make('div','cc181-user-actions');
  quick.append(button('Otorgar recarga',()=>openAdminGrantRecharge(person),'cc166-secondary cc171-small'));
  quick.append(button('Otorgar bono',()=>openAdminGrantBonus(person),'cc166-secondary cc171-small'));
  funds.append(quick);actions.append(funds);
  if(person.user_id&&window.cc409Courtesy){
   const courtesy=make('details','cc171-inline-details');
   courtesy.append(make('summary','','Cortesía por negocio'));
   courtesy.addEventListener('toggle',()=>{
    if(courtesy.open&&!courtesy.querySelector('.cc409-grid'))window.cc409Courtesy.mount(courtesy,{api,target:person.user_id});
   });
   actions.append(courtesy);
  }
  const isApproved=person.role_assigned==='SUPER_RESELLER'&&!!person.super_enabled;
  if(person.user_id&&isApproved)actions.append(supplierProfile(person.user_id));
  const pendingSuper=person.role_assigned==='SUPER_RESELLER'&&!person.super_enabled;
  const paid=!!(person.paid_until&&Date.parse(person.paid_until)>Date.now());
  const controls=make('details','cc171-inline-details cc180-role-editor');
  controls.append(make('summary','','Permiso Súper reseller · STREAM BULL’S'));
  const inner=make('div','cc180-role-form');
  inner.append(make('strong','',isApproved?(paid?'Súper reseller autorizado':'Permiso guardado · membresía no vigente'):pendingSuper?'Solicitud Súper reseller pendiente':roleLabel(accountRole(person))));
  inner.append(make('small','',paid?'Plan STREAM BULL’S membresía pagada hasta '+trialDate(person.paid_until):
    'El pago de la membresía todavía no está confirmado. No se puede activar Súper reseller.'));
  if(isApproved||pendingSuper){
   const downgrade=button('Retirar permiso Súper reseller',()=>void adminSetSuper(person,false,20,downgrade),'cc166-secondary cc171-small');
   inner.append(downgrade);
   inner.append(make('small','','Retira el permiso o la solicitud especial; no modifica los días pagados ni acredita saldo.'));
  }else if(paid){
   const field=make('label','cc180-commission','Comisión ADMIN (%)');
   const percent=document.createElement('input');percent.type='number';percent.min='0';percent.max='100';
   percent.step='0.01';percent.value='20';percent.setAttribute('aria-label','Comisión ADMIN para '+person.email);
   field.append(percent);inner.append(field);
   const authorize=button('Autorizar Súper reseller',()=>void adminSetSuper(person,true,percent.value,authorize),'cc166-primary cc171-small');
   inner.append(authorize);
  }else{
   inner.append(make('small','cc180-unpaid','El reseller se activa al pagar la tarifa anual vigente desde su billetera. No se activa desde ADMIN.'));
  }
  controls.append(inner);actions.append(controls);
 }
 expanded.append(actions);detail.append(expanded);wrap.append(detail);return wrap;
}
function adminApprovals(page){
 if(!data.admin)return overview(page);
 if(adminAccountsState==='idle')void loadAdminAccounts();
 title(page,'Autorizaciones · Súper reseller',
  'ADMIN concede o revoca permisos de publicación en STREAM BULL’S. Reseller se activa automáticamente al pagar su membresía.');
 const guide=make('section','cc176-approval-intro');
 guide.append(make('strong','','Regla comercial'));
 guide.append(make('p','','Una autorización es distinta al pago: el usuario autorizado debe mantener su membresía pagada de STREAM BULL’S vigente para publicar. Aquí no se cobran membresías ni se activa a los resellers.'));
 page.append(guide);
 const box=card('Cuentas y permisos','Solo usuarios registrados. Esta pantalla no muestra solicitudes formales no enviadas por los usuarios.');
 if(adminAccountsState==='loading'||adminAccountsState==='idle')
  box.append(make('p','cc166-note','Verificando autorizaciones…'));
 else if(adminAccountsState==='error'){
  box.append(make('p','cc166-notice','No se pudieron consultar los permisos: '+adminAccountsError));
  box.append(button('Reintentar',()=>void loadAdminAccounts(true),'cc166-secondary'));
 }else{
  const users=adminAccounts.filter(a=>!a.is_admin);
  if(!users.length)box.append(make('p','cc166-empty','No hay usuarios para autorizar.'));
  for(const person of users){
   const approved=!!person.super_enabled&&person.role_assigned==='SUPER_RESELLER';
   const live=person.paid_until&&Date.parse(person.paid_until)>Date.now();
   const row=make('article','cc176-approval-row');
   const identity=make('div','');
   identity.append(make('strong','',person.registry_code+' · '+(person.registry_alias||person.display_name||person.email)));
   identity.append(make('small','',person.email));
   identity.append(make('span',approved&&live?'cc176-status-approved':'cc176-status-pending',
      approved?(live?'Autorizado · Membresía vigente':'Permiso guardado · Sin membresía pagada vigente'):
      'Sin permiso Súper reseller'));
   row.append(identity);
   const controls=make('div','cc176-approval-controls');
   const rate=document.createElement('input');rate.type='number';rate.min='0';rate.max='100';
   rate.step='0.01';rate.value='20';rate.setAttribute('aria-label','Porcentaje ADMIN para '+person.email);
   const label=make('label','','Comisión ADMIN (%)');label.append(rate);controls.append(label);
   const btn=button(approved?'Revocar permiso':!live?'Requiere membresía pagada':'Autorizar Súper reseller',function(){
    void adminSetSuper(person,!approved,rate.value,this);
   },approved?'cc166-secondary':'cc166-primary');
   btn.disabled=!approved&&!live;
   controls.append(btn);row.append(controls);box.append(row);
  }
 }
 page.append(box);
 page.append(make('p','cc166-note','Los roles, vigencias y permisos se verifican en el servidor. Ninguna cuenta recibe acceso por cambiar su nombre CLAN.'));
}

function adminBonuses(page){
 if(!data.admin)return overview(page);
 if(window.cc394AdminBonus){const initial=chosenBonusPerson||adminAccounts.find(p=>p.email===chosenBonusRecipient)||null;chosenBonusRecipient=null;chosenBonusPerson=null;return window.cc394AdminBonus(page,initial);}
 if(adminAccountsState==='idle')void loadAdminAccounts();
 title(page,'Bonos para activaciones','Únicamente activaciones de COBRA YA, MI COCHERA y MI ALQUILER; nunca se usan en STREAM BULL’S.');
 const intro=card('Otorgar bono de activación','Solo para activaciones comerciales de los tres negocios compatibles. Nunca se suma a la billetera única de dinero real.');
 if(adminAccountsState==='loading'||adminAccountsState==='idle'){
  intro.append(make('p','cc166-note','Cargando usuarios registrados…'));page.append(intro);return;
 }
 if(adminAccountsState==='error'){
  intro.append(make('p','cc166-notice',adminAccountsError));
  intro.append(button('Reintentar',()=>void loadAdminAccounts(true),'cc166-secondary'));page.append(intro);return;
 }
 const options=adminAccounts.filter(person=>!person.is_admin);
 if(!options.length){intro.append(make('p','cc166-empty','No hay destinatarios registrados.'));page.append(intro);return;}
 const form=make('form','cc166-form cc177-bonus-form');
 const label=make('label','','Usuario registrado');
 const recipient=document.createElement('select');
 recipient.required=true;
 options.forEach(person=>{
  const item=make('option','',(person.registry_code||'CLAN')+' · '+(person.registry_alias||person.display_name||person.email));
  item.value=person.email;recipient.append(item);
 });
 if(chosenBonusRecipient&&options.some(p=>p.email===chosenBonusRecipient))
  recipient.value=chosenBonusRecipient;
 chosenBonusRecipient=null;
 label.append(recipient);form.append(label);
 const business=make('label','','Negocio que recibe el bono');
 const service=document.createElement('select');
 for(const [code,title] of [['COBRA_YA','COBRA YA · activación'],['MI_COCHERA','MI COCHERA · activación'],['MI_ALQUILER','MI ALQUILER · activación']]){
  const item=make('option','',title);item.value=code;service.append(item);
 }
 business.append(service);form.append(business);
 const money=make('label','','Bono gratuito (S/)');
 const amount=document.createElement('input');amount.type='number';amount.min='0.01';amount.max='1000';amount.step='0.01';amount.value='5';amount.required=true;
 money.append(amount);form.append(money);
 const why=make('label','','Motivo para auditoría');
 const reason=document.createElement('input');reason.type='text';reason.maxLength=180;reason.minLength=5;reason.required=true;reason.value='Bono de bienvenida';
 why.append(reason);form.append(why);
 const save=make('button','cc166-primary','Otorgar bono gratuito');save.type='submit';form.append(save);
 const hint=make('p','cc166-note','Los bonos de activación sólo funcionan en COBRA YA, MI COCHERA o MI ALQUILER. No son saldo real, no recargan la billetera y nunca compran productos o membresías de STREAM BULL’S.');
 form.append(hint);
 form.addEventListener('submit',e=>{
  e.preventDefault();
  const userOption=options.find(p=>p.email===recipient.value);
  void adminGrantBonus(userOption,service.value,amount.value,reason.value,save);
 });
 const adminActivate=button('Activar con bono al usuario seleccionado',async()=>{
 const person=options.find(p=>p.email===recipient.value),cost=monthlyPrice(service.value);
 if(!person?.user_id||!['COBRA_YA','MI_COCHERA','MI_ALQUILER'].includes(service.value)||!Number.isFinite(cost)||cost<=0)return notice('Selecciona usuario y negocio válidos.');
 if(!window.confirm('¿Activar '+serviceName(service.value)+' para '+person.registry_code+' usando SOLO su bono por '+price(cost)+'?'))return;
 const key=storedKey('admin-bonus-activation-'+person.user_id,service.value);
 adminActivate.disabled=true;
 try{
  const result=await api('rpc/cc_bonus_activate_membership','POST',{p_service:service.value,p_request:key.key,p_expected_amount_pen:cost,p_recipient:person.user_id});
  if(!result?.active_until)throw Error('Activación no confirmada');
  forgetKey(key.name);notice('Activación confirmada hasta '+new Date(result.active_until).toLocaleDateString('es-PE')+'. Referencia '+key.key);
 }catch(e){notice('No se activó: '+String(e?.message||e)+'. Verifica antes de reintentar.');}
 finally{adminActivate.disabled=false;}
},'cc166-secondary');
intro.append(form);intro.append(adminActivate);page.append(intro);
}
async function adminGrantBonus(person,service,rawAmount,rawReason,btn){
 if(!data.admin||!verified||bonusSaving||!person||person.is_admin)return;
 const amount=Number(rawAmount),reason=String(rawReason||'').trim();
 if(!Number.isFinite(amount)||amount<=0||amount>1000||
    Math.abs(amount*100-Math.round(amount*100))>0.00001||reason.length<5||reason.length>180){
  notice('Verifica el importe (hasta S/ 1,000), dos decimales y un motivo de al menos 5 caracteres.');return;
 }
 if(!['COBRA_YA','MI_COCHERA','MI_ALQUILER'].includes(service))return;
 if(service!=='COBRA_YA'&&!/^[0-9a-f-]{36}$/i.test(String(person.user_id||''))){
  notice('ID de destinatario no verificado. Actualiza el registro antes de otorgar bonos.');return;
 }
 if(!window.confirm('¿Otorgar BONO GRATUITO de '+price(amount)+' a '+person.registry_code+' en '+serviceName(service)+'? No es recarga de efectivo ni modifica su dinero real.'))return;
 if(!window.crypto?.randomUUID){notice('Conexión segura requerida para registrar el bono.');return;}
 bonusSaving=true;btn.disabled=true;syncAdminFormButtons();const uid=user,jwt=token;const request=window.crypto.randomUUID();
 try{
  const args=service==='COBRA_YA'?{
   path:'rpc/cc_admin_grant_welcome_balance',
   body:{p_recipient_email:person.email,p_service:'COBRA_YA',p_amount_pen:amount,p_request_id:request,p_reason:reason}
  }:service==='MI_COCHERA'?{
   path:'rpc/mc_admin_grant_bonus',
   body:{p_reseller:person.user_id,p_amount:amount,p_request:request,p_note:reason}
  }:{
   path:'rpc/ma_admin_grant_bonus',
   body:{p_reseller:person.user_id,p_amount:amount,p_request:request,p_note:reason}
  };
  const balance=await api(args.path,'POST',args.body);
  if(user!==uid||token!==jwt||session()?.jwt!==jwt)return;
  if(balance===undefined||balance===null)throw Error('Operación no confirmada');
  notice('Bono registrado para '+person.registry_code+' · '+price(amount)+' · Referencia '+request+'. No se modificó la billetera real.');
  auditState='idle';
 }catch(e){
  if(user===uid&&jwt===token)notice('El bono no se confirmó: '+String(e?.message||e)+' · Referencia '+request+'. Comprueba historial antes de reintentarlo.');
 }finally{bonusSaving=false;btn.disabled=false;syncAdminFormButtons();}
}
function admin(page){
 if(!data.admin)return overview(page);
 if(window.cc479AdminDirectory)return window.cc479AdminDirectory(page,adminAccountRow,()=>verified&&data.admin&&user===session()?.userId);
 if(window.cc394AdminDirectory)return window.cc394AdminDirectory(page,adminAccountRow);
 title(page,'Directorio de usuarios','Registro CLAN permanente, contacto, rol y vigencia. Las autorizaciones especiales tienen una sección propia.');
 if(adminAccountsState==='idle')void loadAdminAccounts();
 const summary=make('div','cc171-top-summary');
 if(adminAccountsState==='ready'){
  const active=adminAccounts.filter(a=>!a.is_admin&&accountBusinesses(a).some(businessLive)).length;
  const pending=adminAccounts.filter(a=>accountRole(a)==='AFFILIATE').length;
  summary.append(metric('Usuarios registrados',String(adminAccounts.length),'blue'),
    metric('Resellers activos',String(active),'aqua'),
    metric('Afiliados',String(pending),'gold'));
 }else{
  summary.append(metric('Usuarios','Consultando…','blue'));
 }
 page.append(summary);
 const box=card('Cuentas registradas','Cada número CLAN identifica una cuenta con su propio correo. Cambiar el nombre no fusiona cuentas, saldos ni movimientos.');
 if(adminAccountsState==='loading'){
  box.append(make('p','cc166-note','Consultando usuarios y membresías…'));
 }else if(adminAccountsState==='error'){
  box.append(make('p','cc166-notice','No se pudieron verificar los usuarios: '+adminAccountsError));
  box.append(button('Reintentar',()=>void loadAdminAccounts(true),'cc166-secondary'));
 }else if(adminAccountsState==='ready'){
  const heading=make('div','cc171-filter');
  const input=document.createElement('input');
  input.type='search';input.placeholder='Buscar CLAN, nombre, correo o celular…';
  input.setAttribute('aria-label','Buscar cuenta');
  input.value=adminDirectoryQuery;
  const roleFilter=document.createElement('select');roleFilter.setAttribute('aria-label','Filtrar por categoría');
  for(const [value,label] of [['ALL','Todas las categorías'],['AFFILIATE','Afiliados'],['RESELLER','Resellers'],['SUPER_RESELLER','Súper resellers'],['ADMIN','ADMIN']]){const option=make('option','',label);option.value=value;roleFilter.append(option);}roleFilter.value=adminDirectoryRole;
  const serviceFilter=document.createElement('select');serviceFilter.setAttribute('aria-label','Filtrar por negocio activo');
  const allOption=make('option','','Todos los negocios');allOption.value='ALL';serviceFilter.append(allOption);
  for(const [code] of services){const option=make('option','',serviceName(code));option.value=code;serviceFilter.append(option);}serviceFilter.value=adminDirectoryService;
  heading.append(input,roleFilter,serviceFilter,button('↻ Actualizar',()=>void loadAdminAccounts(true),'cc166-secondary'));
  box.append(heading);
  const rows=make('div','cc171-users');
  if(!adminAccounts.length)rows.append(make('p','cc166-empty','No hay cuentas disponibles.'));
  for(const person of adminAccounts){
   const row=adminAccountRow(person);
   row.dataset.role=accountRole(person);row.dataset.businesses=accountBusinesses(person).filter(businessLive).map(x=>x.service).join(' ');
   row.dataset.search=(person.email+' '+(person.display_name||'')+' '+(person.registry_code||'')+' '+(person.registry_alias||'')+' '+(person.phone||'')+' '+(person.document_number||'')).toLowerCase();
   rows.append(row);
  }
  const resultCount=make('p','cc308-search-count');resultCount.setAttribute('role','status');
  const empty=make('p','cc166-empty','No hay coincidencias. Prueba otro nombre, número CLAN, correo o celular.');
  const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const filter=()=>{
   adminDirectoryQuery=input.value;
   const term=normalize(adminDirectoryQuery.trim());let count=0;
   rows.querySelectorAll('.cc171-person').forEach(row=>{
    row.hidden=!normalize(row.dataset.search).includes(term)||(adminDirectoryRole!=='ALL'&&row.dataset.role!==adminDirectoryRole)||(adminDirectoryService!=='ALL'&&!row.dataset.businesses.split(' ').includes(adminDirectoryService));if(!row.hidden)count++;
   });
   resultCount.textContent=count+' de '+adminAccounts.length+' cuentas';
   empty.hidden=count>0||adminAccounts.length===0;
  };
  input.addEventListener('input',filter);roleFilter.addEventListener('change',()=>{adminDirectoryRole=roleFilter.value;filter();});serviceFilter.addEventListener('change',()=>{adminDirectoryService=serviceFilter.value;filter();});filter();
  box.append(resultCount,empty);
  box.append(rows);
 }
 page.append(box);
 const help=make('p','cc171-help');
 help.textContent='Pulsa «Ver ficha» para consultar los datos y las acciones autorizadas de cada usuario. Cada negocio muestra su propia activación y vencimiento. El precio distribuidor de STREAM BULL’S requiere su membresía pagada; ADMIN autoriza Súper reseller solo después de ese pago. Los días y saldos se conservan al retirar el permiso especial.';
 page.append(help);

}

function profile(page){
 title(page,'Mi perfil','Estos datos se comparten entre tus cuatro negocios.');
 const form=make('form','cc166-form cc169-profile-form');
 form.id='cc169-profile-form';
 const record=data.profile||{};
 const fields=[
  ['full_name','Nombre completo',record.full_name||session()?.displayName||'','text',120],
  ['phone','WhatsApp (+código del país)',record.phone_e164||'','tel',20],
  ['region','Región / Departamento',record.region||'','text',80],
  ['province','Provincia',record.province||'','text',80],
  ['district','Distrito',record.district||'','text',80]
 ];
 for(const [key,caption,value,type,max] of fields){
  const label=make('label','',caption),input=document.createElement('input');
  input.name=key;input.value=profileDraft?.[key]??value;input.type=type;input.maxLength=max;
  if(key==='full_name')input.required=true;
  if(key==='phone'){input.placeholder='+51912345678';input.autocomplete='tel';}
  if(key==='full_name')input.autocomplete='name';
  label.append(input);form.append(label);
 }
 const mailLabel=make('label','','Correo de acceso · solo lectura'),mailInput=document.createElement('input');
 mailInput.id='cc315-profile-email';mailInput.type='text';mailInput.value=profileEmail||'Consultando correo…';
 mailInput.readOnly=true;mailInput.autocomplete='off';mailLabel.append(mailInput);form.append(mailLabel);
 const note=make('p','cc166-note','Estos datos pertenecen a tu cuenta CLAN CARTAN, no a un negocio. El DNI/documento, las condiciones aceptadas y el correo de acceso no se cambian desde aquí.');
 note.classList.add('cc169-profile-note');form.append(note);
 const status=make('p','cc166-note',profileMessage);status.id='cc315-profile-status';status.setAttribute('role','status');form.append(status);
 const submit=make('button','cc166-primary',profileSaveRequest?'Guardando…':'Guardar cambios');submit.type='submit';submit.disabled=!!profileSaveRequest;
 form.append(submit);form.setAttribute('aria-busy',String(!!profileSaveRequest));
 form.addEventListener('input',()=>{profileDraft=Object.fromEntries(new FormData(form));profileDraftVersion++;profileMessage='Cambios sin guardar.';status.textContent=profileMessage;});
 form.addEventListener('submit',e=>{e.preventDefault();void saveProfile(new FormData(form),submit);});
 page.append(form);
 if(verified&&data.superPermission&&!data.admin)page.append(supplierProfile());
 if(window.cc394OpenPassword)page.append(button('Cambiar contraseña',()=>window.cc394OpenPassword(),'cc166-secondary'));
 if(window.CartanApp)page.append(button('App y seguridad',()=>window.CartanApp.settings(),'cc166-secondary'));
 page.append(button('Mis autorizaciones de correo',()=>nav('mailboxes'),'cc166-secondary'));
 if(verified&&data.admin)page.append(button('Correos de confirmación de depósitos',()=>nav('recharge-mail'),'cc166-secondary'));
 if(!profileEmail&&profileEmailOwner!==user&&!profileEmailLoading)void loadEmail();
}
async function loadEmail(){
 const s=session();if(!s?.jwt||!s.userId||profileEmailLoading)return;
 const uid=s.userId,jwt=s.jwt;profileEmailLoading=true;
 try{
  const r=await fetch(s.root+'/auth/v1/user',{headers:{apikey:s.key,Authorization:'Bearer '+s.jwt}});
  if(!r.ok)throw Error('Correo temporalmente no disponible');
  const auth=await r.json();
  if(auth?.id===uid&&session()?.jwt===jwt&&user===uid){
   profileEmail=String(auth.email||'');
   profileEmailOwner=uid;
   const field=el('cc315-profile-email');if(field)field.value=profileEmail;
  }
 }catch(_){if(user===uid&&session()?.jwt===jwt){profileEmail='Correo no disponible';profileEmailOwner=uid;const field=el('cc315-profile-email');if(field)field.value=profileEmail;}}
 finally{if(user===uid)profileEmailLoading=false;}
}
async function saveProfile(form,buttonEl){
 if(profileSaveRequest)return;
 const uid=user,jwt=token;
 if(!verified||!uid||!jwt){notice('Inicia sesión y actualiza tus datos antes de guardar.');return;}
 const value=k=>String(form.get(k)||'').trim();
 const fullName=value('full_name'),phone=value('phone').replace(/[\s\-()]/g,'');
 const fields=['region','province','district'];
 if(fullName.length<2||fullName.length>120||phone&&!/^\+[1-9][0-9]{7,14}$/.test(phone)
   ||fields.some(k=>value(k).length>80)){
  notice('Corrige el nombre y escribe el WhatsApp internacional, por ejemplo +51912345678.');return;
 }
 const request={uid,jwt},draftVersion=profileDraftVersion;profileSaveRequest=request;profileMessage='Guardando cambios…';
 profileDraft=Object.fromEntries(form);buttonEl.disabled=true;buttonEl.textContent='Guardando…';
 const status=el('cc315-profile-status');if(status)status.textContent=profileMessage;
 buttonEl.closest('form')?.setAttribute('aria-busy','true');
 try{
  const saved=await api('rpc/cc_portal_save_my_profile','POST',{
   p_full_name:fullName,p_phone_e164:phone,p_region:value('region'),
   p_province:value('province'),p_district:value('district')
  });
  if(user!==uid||session()?.jwt!==jwt)return;
  if(!saved?.saved)throw Error('No se confirmó la actualización');
  if(profileDraftVersion===draftVersion)profileDraft=null;
  profileMessage=profileDraft?'Perfil guardado. Hay cambios posteriores sin guardar.':'Perfil actualizado correctamente.';
  ownRechargeIdentity=null;ownIdentityState='idle';ownIdentityError='';
  await load();
  if(user!==uid||session()?.jwt!==jwt)return;
  if(session()){session().displayName=fullName;}
  if(typeof window.cc95RenderUser==='function')window.cc95RenderUser();
  const status=el('cc315-profile-status');if(status)status.textContent=profileMessage;
 }catch(e){
  if(user===uid&&session()?.jwt===jwt){profileMessage='No se guardaron los cambios: '+String(e?.message||e);const status=el('cc315-profile-status');if(status)status.textContent=profileMessage;else notice(profileMessage);}
 }finally{if(profileSaveRequest===request){profileSaveRequest=null;const form=el('cc169-profile-form'),submit=form?.querySelector('button[type=submit]');form?.setAttribute('aria-busy','false');if(submit){submit.disabled=false;submit.textContent='Guardar cambios';}}}
}

function externalControl(page,target=null){
 const admin=!!data.admin;
 const scope=target||null;
 const container=card(scope?'Acceso del usuario':'Cuentas externas');
 container.classList.add('cc430-external');
 container.dataset.layout=admin?(scope?'individual':'global'):'accounts';
 const head=make('div','ea-heading'),heading=container.querySelector('h2');
 head.append(heading);container.prepend(head);
 const workspace=page.closest('.cc166-workspace');
 const topOfModule=()=>{if(workspace&&!scope)workspace.scrollTop=0;};
 const groupTitle=(label,glyph)=>{
  const title=make('h3','ea-section',label);
  const icon=window.CCIcons?.node(glyph);
  if(icon)title.prepend(icon);
  return title;
 };
 const status=make('p','cc166-note','Consultando…');
 status.setAttribute('role','status');
 const body=make('div','ea-body');
 container.append(status,body);
 page.append(container);
 const uid=user,login=session();
 const current=()=>container.isConnected&&session()===login&&login?.userId===uid&&!!login.jwt;
 const canSave=feedback=>{
  if(verified)return true;
  feedback.textContent='Estamos verificando tu sesión. Tus datos siguen aquí. Intenta guardar en unos segundos.';
  return false;
 };
 let offset=0,requestVersion=0,query='',accountStatus='all',serviceFilter='',midnightTimer,countdownTimer,contextData;
 const dayMs=86400000;
 const limaDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'});
 const serviceTabs=make('div','cc441-service-tabs');
 serviceTabs.setAttribute('role','group');serviceTabs.setAttribute('aria-label','Filtrar por servicio');
 const servicesRow=make('div','ea-services');
 const expand=button('',()=>{
  const open=servicesRow.toggleAttribute('data-expanded');
  expand.setAttribute('aria-expanded',String(open));
  expand.setAttribute('aria-label',open?'Contraer servicios':'Ver todos los servicios');
  if(!open)selectFilter(serviceTabs,'service',serviceFilter);
 },'ea-expand');
 expand.setAttribute('aria-expanded','false');expand.setAttribute('aria-label','Ver todos los servicios');
 expand.append(make('span','','⌄'));servicesRow.append(serviceTabs,expand);
 const attention=make('section','cc443-attention');
 attention.setAttribute('aria-label','Perfiles que requieren atención');
 const filter=make('select','');filter.setAttribute('aria-label','Estado de la cuenta o perfil');
 const quickFilters=make('div','sp-account-filters');
 quickFilters.setAttribute('role','group');
 const search=make('input','');
 const reset=button('',()=>{
  if(keepEditor())return;
  search.value=query=serviceFilter='';accountStatus='all';offset=0;
  syncStatus();selectFilter(serviceTabs,'service','');
  void refresh(null,true);
 },'ea-clear');
 reset.hidden=true;
 function showSelection(){
  reset.hidden=!(query||serviceFilter||accountStatus!=='all');
  const caption=[query?'“'+query+'”':'',serviceFilter,accountStatus==='all'?'':filter.selectedOptions[0]?.textContent].filter(Boolean).join(' · ');
  reset.replaceChildren(make('span','',caption),make('strong','','Limpiar'));
  reset.setAttribute('aria-label','Limpiar filtros '+caption);
 }
 const signals=[
  ['profiles-today','Vencen hoy','due_today','red'],
  ['profiles-next-7','Próximos 7 días','due_soon','amber'],
  ['profiles-unpaid','Pagos pendientes','unpaid','violet'],
  ['profiles-incomplete','Faltan datos','incomplete','blue'],
  ['profiles-date-conflicts','Perfiles que vencen después de su cuenta','date_conflicts','amber']
 ];
 // Move only the filter strip. The page and any open account keep their scroll position.
 function selectFilter(strip,key,value,reveal=true){
  for(const chip of strip.children){
   const selected=chip.dataset[key]===value;
   chip.setAttribute('aria-pressed',String(selected));
   if(!selected||!reveal||!strip.clientWidth)continue;
   const r=chip.getBoundingClientRect(),box=strip.getBoundingClientRect();
   const by=r.left<box.left+5?r.left-box.left-5:r.right>box.right-5?r.right-box.right+5:0;
   if(by)strip.scrollBy({left:by,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
 }
 function syncStatus(){
  filter.value=accountStatus;
  filter.dataset.filtered=String(accountStatus!=='all');
  selectFilter(quickFilters,'status',accountStatus);
  selectFilter(attention,'state',accountStatus,false);
  showSelection();
 }
 function pickStatus(value){
  accountStatus=value;offset=0;syncStatus();
  void refresh(null,true);
 }
 if(!admin){
  const searchForm=make('form','cc166-form cc431-search');
  search.type='search';search.maxLength=120;search.enterKeyHint='search';
  search.placeholder='Cuenta, correo o perfil';search.setAttribute('aria-label','Buscar por cuenta, correo o perfil');
  const submit=make('button','ea-submit');submit.type='submit';submit.setAttribute('aria-label','Buscar');
  submit.append(window.CCIcons?.node('search')||'Buscar');
  const states=[['all','Todas'],['active','Activas'],['soon','Cuentas por vencer'],['expired','Cuentas vencidas'],['planned','Por iniciar'],
   ['profiles-soon','Perfiles por vencer'],['profiles-expired','Perfiles vencidos'],...signals.map(([value,label])=>[value,label]),['slots-free','Con cupos libres']];
  for(const [value,label] of states){
   const option=make('option','',label);option.value=value;filter.append(option);
  }
  for(const [value,label,key,tone] of signals){
   const tile=button('',()=>pickStatus(accountStatus===value?'all':value),'cc443-tile');
   tile.dataset.key=key;tile.dataset.state=value;tile.dataset.tone=tone;
   tile.hidden=key==='date_conflicts';
   const short={due_today:'Hoy',due_soon:'Próx. 7 días',unpaid:'Por cobrar',incomplete:'Faltan datos',date_conflicts:'Perfiles que vencen después de su cuenta'};
   tile.title=label;
   tile.append(make('strong','','0'),make('span','',short[key]));
   const icon=window.CCIcons?.node(({red:'calendar',amber:'clock',violet:'pay',blue:'help'})[tone]);
   if(icon)tile.append(icon);
   attention.append(tile);
  }
  filter.addEventListener('change',()=>pickStatus(filter.value));
  quickFilters.setAttribute('aria-label','Filtrar por estado');
  const searchField=make('div','sp-account-search');
  searchField.append(submit,search);
  const statePicker=make('label','ea-state-picker');
  statePicker.append(window.CCIcons?.node('list')||'☰',make('span','','Filtros'),filter);
  searchForm.append(searchField,statePicker);
  for(const [value,label,icon] of [['all','Todas','grid'],['active','Activas','check'],
   ['soon','Por vencer','clock'],['expired','Vencidas','close']]){
   const chip=addPanelIcon(button(label,()=>pickStatus(value),'cc166-secondary'),icon);
   chip.dataset.status=value;chip.setAttribute('aria-pressed',String(accountStatus===value));
   quickFilters.append(chip);
  }
  body.before(searchForm,attention,quickFilters,servicesRow,reset);
  searchForm.addEventListener('submit',e=>{e.preventDefault();query=search.value.trim();offset=0;void refresh(null,true);});
  search.addEventListener('search',()=>{if(!search.value&&query){query='';offset=0;void refresh(null,true);}});
 }
 function renderAttention(data){
  const summary=data?.find(row=>row.service===serviceFilter.toLowerCase());
  for(const tile of attention.children){
   tile.firstChild.textContent=data?String(summary?.[tile.dataset.key]??0):'—';
   tile.setAttribute('aria-label',tile.title+' · '+tile.firstChild.textContent);
   tile.setAttribute('aria-pressed',String(tile.dataset.state===accountStatus));
   if(tile.dataset.key==='date_conflicts')tile.hidden=!summary?.date_conflicts&&accountStatus!==tile.dataset.state;
  }
 }
 const field=(form,label,type,options={})=>{
  const wrapper=make('label','',label);
  const input=make('input','');
  input.type=type;
  Object.assign(input,options);
  wrapper.append(input);form.append(wrapper);
  return input;
 };
 function eye(control,visible=false){
  let icon=control.querySelector('.cc436-eye-icon');
  if(!icon){
   const ns='http://www.w3.org/2000/svg';
   icon=document.createElementNS(ns,'svg');
   icon.classList.add('cc436-eye-icon');
   icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');
   for(const d of ['M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z','M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z','M3 3l18 18']){
    const path=document.createElementNS(ns,'path');path.setAttribute('d',d);icon.append(path);
   }
   control.prepend(icon);
  }
  icon.classList.toggle('cc436-eye-open',visible);
 }
 function secretField(input,label){
  const group=make('div','cc436-secret-field'),wrapper=input.closest('label');
  wrapper.before(group);group.append(wrapper);
  const toggle=button('Mostrar '+label,()=>{
   const visible=input.type==='password';
   input.type=visible?'text':'password';
   toggle.textContent=(visible?'Ocultar ':'Mostrar ')+label;
   eye(toggle,visible);
  },'cc166-secondary cc436-eye-button');
  eye(toggle);group.append(toggle);
  return input;
 }
 const report=e=>{if(current())status.textContent=String(e.message||e);};
 const future=value=>!!value&&Date.parse(value)>Date.now();
 function adminTools(access){
  const expiry=scope?access.courtesy_until:access.global_until;
  const audience=scope?'este usuario':'todos los usuarios';
  const state=make('span','ea-access',future(expiry)?'Activa':'Inactiva');
  state.dataset.live=String(future(expiry));
  head.querySelector('.ea-access')?.remove();head.append(state);
  body.append(groupTitle(scope?'Cortesía individual':'Cortesía general','gift'),
   make('p','ea-explain','Gestiona el acceso a Cuentas externas para '+audience+'.'));
  const tiles=make('div','cc430-tiles');
  if(scope)tiles.append(metric('Acceso pagado',access.paid_until?safeDate(access.paid_until):'Sin pagos','blue'));
  if(future(expiry))tiles.append(metric('Vigente hasta',safeDate(expiry),'green'));
  if(tiles.childElementCount)body.append(tiles);
  const form=make('form','cc166-form');
  form.classList.add('ea-grant');
  const days=field(form,'Días de cortesía','number',{required:true,min:'1',max:'365',value:'30'});
  days.defaultValue=days.value;
  const choices=make('div','ea-presets');
  const highlight=()=>{for(const b of choices.children)b.setAttribute('aria-pressed',String(days.value===b.dataset.days));};
  for(const n of [7,15,30,60]){
   const option=button(n+' días',()=>{days.value=String(n);highlight();},'cc166-secondary');
   option.dataset.days=String(n);choices.append(option);
  }
  days.addEventListener('input',highlight);highlight();form.append(choices);
  const reason=field(form,'Motivo','text',{required:true,minLength:3,maxLength:300});
  const change=async count=>{
   if(!current()||!reason.reportValidity())return;
   if(!confirm(count?'¿Activar la cortesía para '+audience+' por '+count+' días?':'¿Retirar la cortesía para '+audience+'?'))return;
   form.querySelectorAll('button').forEach(control=>control.disabled=true);
   try{
    await api('rpc/cc430_external_grant','POST',{p_user:scope,p_days:count,p_reason:reason.value});
    if(current())await refresh();
   }catch(e){report(e);}
   finally{form.querySelectorAll('button').forEach(control=>control.disabled=false);revoke.disabled=!future(expiry);}
  };
  const grant=button('Activar cortesía',()=>{if(days.reportValidity())void change(Number(days.value));},'cc166-primary');
  const revoke=button('Retirar cortesía',()=>void change(0),'cc166-secondary');
  revoke.disabled=!future(expiry);
  form.append(grant,revoke);
  form.addEventListener('submit',e=>{e.preventDefault();grant.click();});
  body.append(form);
 }
 function renderServiceTabs(services){
  const tabs=[['','Todas'],...services.map(row=>[row.service,row.service])];
  if(serviceFilter&&!tabs.some(([value])=>value===serviceFilter))tabs.push([serviceFilter,serviceFilter]);
  servicesRow.hidden=tabs.length<=1;
  servicesRow.dataset.count=String(tabs.length);
  const currentTabs=Array.from(serviceTabs.children);
  if(tabs.length===currentTabs.length&&tabs.every(([value],i)=>value===currentTabs[i].dataset.service)){
   for(const control of currentTabs)control.setAttribute('aria-pressed',String(serviceFilter===control.dataset.service));
   return;
  }
  serviceTabs.replaceChildren();
  for(const [value,label] of tabs){
   const tab=button('',()=>{
    if(serviceFilter===value)return;
    serviceFilter=value;offset=0;
    selectFilter(serviceTabs,'service',value);
    void refresh(null,true);
   },'cc166-secondary');
   const mark=value?window.CCStreamVisual?.serviceMark(label):window.CCIcons?.node('grid');
   if(mark)tab.append(mark);
   tab.append(make('span','ea-service-name',label));tab.setAttribute('aria-label',label);
   tab.title=label;
   tab.dataset.service=value;tab.setAttribute('aria-pressed',String(serviceFilter===value));
   serviceTabs.append(tab);
  }
  selectFilter(serviceTabs,'service',serviceFilter);
 }
 const renewalMethods=new Map([
  ['yape','Yape'],['plin','Plin'],['dale','DALE - Lemon'],
  ['sip_agora','SIP-Agora'],['binance','Binance'],['other','Otro']
 ]);
 const renewalMethod=row=>row?.renewal_method||
  (row?.renewal_yape?{kind:'dale',details:row.renewal_yape}:null);
 function userTools(access,rows,options,reopenId){
  const paid=future(access.paid_until),courtesy=future(access.global_until)||future(access.courtesy_until);
  const tiles=make('div','cc430-tiles');
  tiles.append(metric('Vigencia',access.active_until?safeDate(access.active_until):'Sin activar',access.active?'green':'amber'),
   metric('Tarifa mensual',price(access.amount_pen),'blue'));
  const plan=make('section','sp-external-plan');
  plan.append(groupTitle('Mi plan','wallet'),tiles);
  if(courtesy)plan.append(make('p','cc166-note','Tienes una cortesía vigente.'));
  else{
   const label=paid?'Renovar':'Activar';
   const pay=button(label,async()=>{
    if(pay.disabled||!canSave(status)||!current()||keepEditor()||!confirm('¿Confirmas '+(paid?'renovar':'activar')+' Control de cuentas externas por '+price(access.amount_pen)+'? Se descontará del saldo real CLAN CARTAN.'))return;
    pay.disabled=true;
    try{
     const key=storedKey('stream-external',String(access.paid_until||'initial')+':'+access.amount_pen);
     await api('rpc/cc430_external_pay','POST',{p_request:key.key,p_expected_amount:access.amount_pen,p_expected_until:access.paid_until});
     forgetKey(key.name);
     if(current()){void window.cc326Wallet?.refresh?.(true);await refresh();}
    }catch(e){report(e);}
    finally{pay.disabled=false;}
   },'cc166-primary');
   plan.append(pay);
  }
  const editor=make('div','ea-editor');
  const services=['YouTube','ChatGPT','Netflix','Disney+','Prime Video','HBO Max','Spotify','Google One','Canva','Crunchyroll','CapCut'];
  const today=limaDate.format(new Date());
  const dayLabel=(date,start)=>{
   if(!date)return 'Sin fecha de fin';
   if(start&&start>today)return 'Por iniciar';
   const days=(Date.parse(date)-Date.parse(today))/dayMs;
   if(days<0)return days===-1?'Venció ayer':'Venció hace '+(-days)+' días';
   if(days===0)return countdownLabel(date);
   return (days+1)+' días restantes';
  };
  const displayDate=date=>date?date.split('-').reverse().join('/') : '';
  function showRemaining(node,date,start){
   node.textContent=dayLabel(date,start);
   if(date===today&&(!start||start<=today))node.dataset.cc435Countdown=date;
   else delete node.dataset.cc435Countdown;
   return node;
  }
  function availability(profiles,capacity){
   // Expiry changes service status. Archiving removes the profile from the account.
   const reserved=profiles.length;
   return {reserved,free:capacity==null?null:Math.max(0,capacity-reserved)};
  }
  function profileState(profile){
   if(profile.end&&profile.end<today)return ['Vencido','red'];
   if(profile.start&&profile.start>today)return ['Por iniciar','blue'];
   if(!profile.end)return ['Sin fecha de fin','blue'];
   const days=(Date.parse(profile.end)-Date.parse(today))/86400000;
   return days<=7?['Por vencer','amber']:['Activo','green'];
  }
  const profileFields=group=>{
   const [name,slot,phone,pin,amount,paid,from,,end]=group.querySelectorAll('input:not(.cc420-phone input)');
   const [first,second]=Array.from(group.querySelectorAll('.cc439-connection'),connection=>{
    const [date,time]=connection.querySelectorAll('input');
    return {device:connection.querySelector('select').value||null,at:date.value&&time.value?date.value+'T'+time.value:null};
   });
   return {name:name.value.trim(),slot:Number(slot.value),phone:phone.value.trim()||null,pin:pin.value||null,
    connected_at:first.at,connection_device:first.device,second_connected_at:second.at,second_connection_device:second.device,
    amount_pen:amount.value===""?null:amount.valueAsNumber,paid:paid.checked,
    profile_id:group.dataset.profileId,start:from.value||null,end:end.value||null};
  };
  function dateFields(parent,kind,from,to,required){
   const start=field(parent,'Inicio '+kind,'date',{value:from,required,lang:'es-PE'});
   const duration=field(parent,'Duración en días '+kind,'number',{min:1,max:36500,step:1});
   const end=field(parent,'Fin '+kind,'date',{value:to,min:from,required,lang:'es-PE'});
   end.title='Último día vigente, hasta las 23:59:59 (hora de Perú)';
   const inferDays=()=>{
    const days=start.value&&end.value?(Date.parse(end.value)-Date.parse(start.value))/dayMs+1:NaN;
    duration.value=days>0?String(days):'';
   };
   const calculateEnd=()=>{
    end.min=start.value;
    start.required=required||!!duration.value;
    const days=duration.valueAsNumber;
    if(!start.value||!Number.isInteger(days)||days<1||days>36500)return;
    const date=new Date(Date.parse(start.value)+(days-1)*dayMs);
    end.value=date.toISOString().slice(0,10);
   };
   start.addEventListener('input',calculateEnd);
   duration.addEventListener('input',calculateEnd);
   end.addEventListener('input',()=>{inferDays();start.required=required||!!duration.value;});
   inferDays();
   return {start,duration,end};
  }
  function makeProfile(profile,available){
   const group=make('fieldset','cc431-profile');
   group.dataset.profileId=profile.profile_id||crypto.randomUUID();
   const legend=make('legend','','');
   group.append(legend);
   const name=field(group,'Cliente o nombre del perfil','text',{value:profile.name||'',required:true,maxLength:120});
   const slot=field(group,'Número de perfil','number',{value:profile.slot??available,min:1,max:10000,step:1,required:true});
   const updateLegend=()=>{legend.textContent='Perfil '+(slot.value||'');};
   slot.addEventListener('input',updateLegend);updateLegend();
   const phone=field(group,'Celular del cliente','tel',{value:profile.phone||'',placeholder:'+51 999 999 999',maxLength:24,autocomplete:'tel'});
   secretField(field(group,'PIN del perfil','password',{inputMode:'numeric',pattern:'[0-9]{4,8}',maxLength:8,autocomplete:'new-password',
    placeholder:profile.has_pin?'Ya guardado · escribe para cambiarlo':'Opcional · 4 a 8 dígitos'}),'PIN');
   const amount=field(group,'Importe del perfil (S/)','number',{value:profile.amount_pen??'',min:0,max:1000000,step:.01});
   amount.classList.add('cc440-amount');
   const paid=field(group,'Pago recibido','checkbox',{checked:!!profile.paid});
   const paymentState=()=>{amount.required=paid.checked;};
   paid.addEventListener('change',paymentState);paymentState();
   dateFields(group,'del perfil',profile.start||'',profile.end||'',false);
   const connections=make('details','ea-connections');
   connections.append(make('summary','','Dispositivos y conexiones'));
   connections.open=!!(profile.connected_at||profile.connection_device||profile.second_connected_at||profile.second_connection_device);
   connections.addEventListener('invalid',()=>{connections.open=true;},true);
   const secondConnection=make('details','cc461-second-connection');
   secondConnection.append(make('summary','','Segundo dispositivo'));
   secondConnection.open=!!(profile.second_connected_at||profile.second_connection_device);
   for(const [parent,suffix,savedDate,savedDevice] of [
    [connections,'',profile.connected_at,profile.connection_device],
    [secondConnection,' del segundo dispositivo',profile.second_connected_at,profile.second_connection_device]
   ]){
    const connection=make('div','cc439-connection');
    const deviceLabel=suffix?'Dispositivo secundario':'Dispositivo';
    const label=make('label','',deviceLabel);
    const device=make('select');
    device.setAttribute('aria-label',deviceLabel);
    for(const [value,caption] of [['','Seleccionar'],['TV','TV'],['CELULAR','Celular'],['LAPTOP','Laptop'],['TABLET','Tablet'],['OTRO','Otro']]){
     device.append(new Option(caption,value));
    }
    device.value=savedDevice||'';label.append(device);connection.append(label);
    const [connectionDate='',connectionTime='']=(savedDate||'').split('T');
    const date=field(connection,'Fecha de conexión'+suffix,'date',{value:connectionDate,lang:'es-PE'});
    const time=field(connection,'Hora de conexión'+suffix+' (24 h, Perú)','text',{value:connectionTime,placeholder:'HH:MM',maxLength:5,
     pattern:'(?:[01][0-9]|2[0-3]):[0-5][0-9]'});
    const syncConnection=()=>{date.required=!!time.value;time.required=!!date.value;};
    connection.addEventListener('input',syncConnection);syncConnection();
    parent.append(connection);
   }
   secondConnection.addEventListener('invalid',()=>{secondConnection.open=true;},true);
   connections.append(secondConnection);group.append(connections);
   window.CCContactPhone?.mount(phone);
   return {group,name};
  }
  function edit(row,trigger){
   if(editor.childElementCount){
    editor.querySelector('input')?.focus();
    return;
   }
   editor.replaceChildren();
   const form=make('form','cc166-form cc431-editor');
   const id=row?.id||crypto.randomUUID();
   form.append(make('h3','',row?'Modificar cuenta':'Registrar cuenta'));
   const client=field(form,'Nombre o referencia de la cuenta','text',{value:row?.client||'',required:true,minLength:2,maxLength:120});
   const service=field(form,'Servicio','text',{value:row?.service||'',required:true,minLength:2,maxLength:100});
   const email=field(form,'Correo de la cuenta','email',{value:row?.account_email||'',maxLength:254,autocomplete:'off'});
   const descriptionLabel=make('label','','Descripción de la cuenta');
   const description=make('textarea','');description.rows=3;description.maxLength=3000;description.value=row?.description||'';
   descriptionLabel.append(description);form.append(descriptionLabel);
   const previousMethod=renewalMethod(row);
   const methodLabel=make('label','','Método de pago para renovaciones');
   const method=make('select','');
   for(const [value,label] of [['','Sin método'],...renewalMethods]){
    const option=make('option','',label);option.value=value;method.append(option);
   }
   method.value=previousMethod?.kind||'';
   methodLabel.append(method);form.append(methodLabel);
   const customName=field(form,'Nombre del método de pago','text',{value:previousMethod?.name||'',maxLength:60});
   const paymentDetails=field(form,'Número, identificador o instrucciones de pago','text',{
    value:previousMethod?.details||'',maxLength:180,autocomplete:'off'});
   const updateMethod=()=>{
    customName.disabled=customName.closest('label').hidden=method.value!=='other';
    customName.required=!customName.disabled;
    paymentDetails.disabled=paymentDetails.closest('label').hidden=!method.value;
    paymentDetails.required=!paymentDetails.disabled;
   };
   method.addEventListener('change',()=>{
    paymentDetails.value=method.value===previousMethod?.kind?previousMethod.details:'';
    updateMethod();
   });
   updateMethod();
   function picker(kind,input,defaults,label){
    const values=new Set(defaults);
    for(const option of options.filter(option=>option.kind===kind)){
     if(option.visible)values.add(option.value);else values.delete(option.value);
    }
    const select=make('select','');select.setAttribute('aria-label',label);
    const renderOptions=()=>{
     select.replaceChildren();
     const prompt=make('option','','Elegir '+label.toLowerCase());prompt.value='';select.append(prompt);
     for(const value of [...values].sort((a,b)=>a.localeCompare(b,'es'))){
      const option=make('option','',value);option.value=value;select.append(option);
     }
     select.value='';
    };
    select.addEventListener('change',()=>{if(select.value){input.value=select.value;input.dispatchEvent(new Event('change'));select.value='';}});
    input.addEventListener('input',renderOptions);
    const controls=make('div','cc432-options');
    const feedback=make('p','cc166-note');feedback.setAttribute('role','status');
    const update=async visible=>{
     const value=input.value.trim();
     if(!value||!input.reportValidity())return;
     controls.querySelectorAll('button').forEach(button=>{button.disabled=true;});
     try{
      await api('rpc/cc432_external_option','POST',{p_kind:kind,p_value:value,p_visible:visible});
      if(!current())return;
      const old=options.findIndex(option=>option.kind===kind&&option.value===value);
      if(old>=0)options.splice(old,1);
      options.push({kind,value,visible});
      if(visible)values.add(value);
      else {values.delete(value);input.value='';}
      renderOptions();feedback.textContent=visible?'Opción guardada.':'Opción quitada de la lista.';
     }catch(e){feedback.textContent=String(e.message||e);}
     finally{controls.querySelectorAll('button').forEach(button=>{button.disabled=false;});}
    };
    const manage=make('details','ea-options');
    manage.append(make('summary','','Editar lista'),button('Agregar '+label.toLowerCase(),()=>void update(true),'cc166-secondary'),
     button('Quitar '+label.toLowerCase(),()=>void update(false),'cc166-secondary'));
    controls.append(select,manage,feedback);
    input.closest('label').after(controls);renderOptions();
   }
   picker('service',service,services,'Servicio');
   picker('email',email,[],'Correo');
   const password=secretField(field(form,row?.has_password?'Cambiar contraseña del correo':'Contraseña del correo','password',{
    maxLength:512,autocomplete:'new-password',placeholder:row?.has_password?'Deja vacío para conservarla':'Opcional'}),'contraseña');
   const {start,duration,end:due}=dateFields(form,'de la cuenta',row?.starts_on||(!row?today:''),row?.expires_on||'',!row);
   due.required=true;
   const unlimited=field(form,'Cupos ilimitados','checkbox',{checked:row?row.capacity==null:false});
   const capacity=field(form,'Cupos de la cuenta','number',{value:row?.capacity??1,min:Math.max(1,row?.profiles?.length||0),max:10000,required:true});
   const expiry=make('p','cc166-note');
   function sync(){
    capacity.disabled=unlimited.checked;
    showRemaining(expiry,due.value,start.value);
   }
   service.addEventListener('change',()=>{
    if(row)return;
    const selected=service.value.trim().toLowerCase();
    if(selected==='netflix'){unlimited.checked=false;capacity.value=5;}
    if(selected==='chatgpt')unlimited.checked=true;
    sync();
   });
   form.addEventListener('input',sync);
   form.append(expiry);sync();
   const save=make('button','cc166-primary','Guardar');save.type='submit';
   const priorScroll=workspace?.scrollTop||0;
   const cancel=button('Cancelar',()=>{
    editor.replaceChildren();clearEditorNotice();
    trigger?.focus({preventScroll:true});if(workspace)workspace.scrollTop=priorScroll;
   },'cc166-secondary');
   const feedback=make('p','cc166-note');feedback.setAttribute('role','status');
   const section=(title,icon,...nodes)=>{
    const block=make('section','ea-form-part');block.append(groupTitle(title,icon),...nodes);return block;
   };
   const accountPart=section('Cuenta y servicio','screen',client.closest('label'),service.closest('label'),service.closest('label').nextElementSibling);
   const accessPart=section('Datos de acceso','mail',email.closest('label'),email.closest('label').nextElementSibling,password.closest('.cc436-secret-field'));
   const paymentPart=section('Renovaciones','pay',methodLabel,customName.closest('label'),paymentDetails.closest('label'),descriptionLabel);
   const dates=section('Vigencia y cupos','calendar',start.closest('label'),duration.closest('label'),due.closest('label'),
    unlimited.closest('label'),capacity.closest('label'),expiry);
   const buttons=make('div','cc441-dialog-actions');buttons.append(cancel,save);
   form.append(accountPart,dates,accessPart,paymentPart,feedback,buttons);editor.append(form);
   client.focus({preventScroll:true});form.scrollIntoView({block:'start',behavior:'instant'});
   form.addEventListener('submit',async e=>{
    e.preventDefault();if(!current()||save.disabled)return;
    if(!canSave(feedback))return;
    save.disabled=true;cancel.disabled=true;
    try{
     await api('rpc/cc455_external_account_save','POST',{p_id:id,p_client:client.value,p_service:service.value,p_expires_on:due.value,
      p_new:!row,p_email:email.value.trim()||null,p_start:start.value||null,p_capacity:unlimited.checked?null:Number(capacity.value),
      p_description:description.value,p_payment:method.value?{kind:method.value,details:paymentDetails.value.trim(),
       ...(method.value==='other'?{name:customName.value.trim()}:{} )}:null,p_password:password.value||null});
     if(current()){if(serviceFilter)serviceFilter=service.value.trim();offset=0;await refresh(id);}
    }catch(e){if(current())feedback.textContent=String(e.message||e);}
    finally{save.disabled=false;cancel.disabled=false;}
   });
  }
  function profileDialog(row,trigger,profile=null,paymentOnly=false){
   const modal=make('dialog','cc441-profile-dialog');
   modal.setAttribute('aria-label',paymentOnly?'Registrar pago':profile?'Modificar perfil':'Agregar perfil');
   const form=make('form','cc166-form cc431-editor');
   const heading=make('h3','sp-profile-dialog-heading','');
   const mark=window.CCStreamVisual?.serviceMark(row.service);
   if(mark)heading.append(mark);
   heading.append(document.createTextNode(modal.getAttribute('aria-label')));
   form.append(heading);
   const slots=new Set(row.profiles.map((entry,index)=>entry.slot??index+1));
   let available=1;while(slots.has(available))available+=1;
   let fields,focus;
   if(paymentOnly){
    form.append(make('p','cc166-note',profile.name));
    const amount=field(form,'Importe del perfil (S/)','number',{value:profile.amount_pen??'',min:0,max:1000000,step:.01,required:true});
    const paid=field(form,'Pago recibido','checkbox',{checked:true});
    fields=()=>({amount_pen:amount.valueAsNumber,paid:paid.checked});focus=amount;
   }else{
    const {group,name}=makeProfile(profile||{},available);
    form.append(group);
    const dateWarning=make('p','cc444-date-warning');dateWarning.setAttribute('role','status');
    const checkDates=()=>{
     const end=profileFields(group).end;
     const difference=end?(Date.parse(end)-Date.parse(row.expires_on))/dayMs:0;
     dateWarning.hidden=difference<=0;
     dateWarning.textContent=difference>0?'La cuenta vence '+difference+(difference===1?' día':' días')+' antes que este perfil.':'';
    };
    group.addEventListener('input',checkDates);checkDates();form.append(dateWarning);
    fields=()=>profileFields(group);focus=name;
   }
   const save=make('button','cc166-primary','Guardar');save.type='submit';
   const cancel=button('Cancelar',()=>modal.close(),'cc166-secondary');
   const status=make('p','cc166-note');status.setAttribute('role','status');
   const actions=make('div','cc441-dialog-actions');
   actions.append(cancel,save);form.append(status,actions);modal.append(form);body.append(modal);
   modal.addEventListener('close',()=>{modal.remove();trigger.focus();});
   modal.addEventListener('cancel',e=>{if(save.disabled)e.preventDefault();});
   modal.showModal();focus.focus();
   form.addEventListener('submit',async e=>{
    e.preventDefault();if(!current()||save.disabled)return;
    if(!canSave(status))return;
    save.disabled=true;cancel.disabled=true;
    try{
     await api('rpc/cc441_external_profile_save','POST',{p_account:row.id,p_index:profile?row.profiles.indexOf(profile):null,
      p_expected:profile,p_profile:fields(),p_payment_only:paymentOnly});
     if(current()){modal.close();await refresh(row.id);}
    }catch(e){if(current())status.textContent=String(e.message||e);}
    finally{save.disabled=false;cancel.disabled=false;}
   });
  }
  function transferProfile(row,profile,trigger){
   const modal=make('dialog','cc441-profile-dialog');modal.setAttribute('aria-label','Trasladar perfil');
   const form=make('form','cc166-form cc431-editor');
   form.append(make('h3','','Trasladar '+profile.name));
   const label=make('label','','Cuenta de destino');
   const target=make('select','');target.required=true;
   label.append(target);form.append(label);
   const option=make('option','','Elige una cuenta');option.value='';target.append(option);
   form.append(make('p','cc166-note','Se conservan las fechas y el pago. Puedes configurar el PIN de destino después del traslado.'));
   const feedback=make('p','cc166-note','Buscando cuentas con cupo…');feedback.setAttribute('role','status');
   const actions=make('div','cc441-dialog-actions');
   const save=make('button','cc166-primary','Confirmar traslado');save.type='submit';save.disabled=true;
   const cancel=button('Cancelar',()=>modal.close(),'cc166-secondary');
   actions.append(cancel,save);form.append(feedback,actions);modal.append(form);body.append(modal);
   let saving=false;
   modal.addEventListener('close',()=>{modal.remove();trigger.focus();});
   modal.addEventListener('cancel',e=>{if(saving)e.preventDefault();});
   modal.showModal();target.focus();
   const index=row.profiles.indexOf(profile),request=crypto.randomUUID();
   api('rpc/cc444_external_transfer_targets','POST',{p_account:row.id,p_index:index}).then(targets=>{
    if(!current()||!modal.open)return;
    for(const entry of targets){
     const choice=make('option','',entry.client+' · perfil '+entry.slot+' · hasta '+displayDate(entry.expires_on));
     choice.value=entry.id;target.append(choice);
    }
    if(targets.length===1)target.value=targets[0].id;
    feedback.textContent=targets.length?'':'No hay otra cuenta de este servicio con cupo y vigencia suficientes.';
    save.disabled=!target.value;
   }).catch(e=>{if(modal.open)feedback.textContent=String(e.message||e);});
   target.addEventListener('change',()=>{save.disabled=!target.value;});
   form.addEventListener('submit',async e=>{
    e.preventDefault();if(!current()||saving||!target.value)return;
    if(!canSave(feedback))return;
    saving=true;save.disabled=true;cancel.disabled=true;target.disabled=true;
    try{
     const id=await api('rpc/cc444_external_transfer','POST',{p_request:request,p_account:row.id,p_index:index,
      p_target:target.value,p_expected:profile});
     if(current()){
      modal.close();accountStatus='all';filter.value='all';query='';offset=0;
      for(const chip of quickFilters.children)chip.setAttribute('aria-pressed',String(chip.dataset.status===accountStatus));
      const search=container.querySelector('input[type=search]');if(search)search.value='';
      await refresh(id);
      if(current())status.textContent='Perfil trasladado. Puedes consultar el movimiento en el historial.';
     }
    }catch(e){if(modal.open)feedback.textContent=String(e.message||e);}
    finally{saving=false;save.disabled=!target.value;cancel.disabled=false;target.disabled=false;}
   });
  }
  function changeProfile(row,profile,trigger,action){
   const modal=make('dialog','cc441-profile-dialog');
   const form=make('form','cc166-form cc431-editor');
   const renewal=action==='renew';
   const request=crypto.randomUUID();
   const renewalStart=profile.end&&profile.end>=today?
    new Date(Date.parse(profile.end)+dayMs).toISOString().slice(0,10):today;
   modal.setAttribute('aria-label',(renewal?'Renovar ':'Archivar ')+profile.name);
   form.append(make('h3','',modal.getAttribute('aria-label')));
   let days,amount,paid;
   if(renewal){
    days=field(form,'Días de renovación','number',{value:30,min:1,max:36500,step:1,required:true});
    amount=field(form,'Importe (S/)','number',{value:profile.amount_pen??'',min:0,max:1000000,step:.01,required:true});
    paid=field(form,'Pago recibido','checkbox');
    const preview=make('p','cc166-note');preview.setAttribute('role','status');
    const updatePreview=()=>{
     if(!days.validity.valid){preview.textContent='';return;}
     const end=new Date(Date.parse(renewalStart)+(days.valueAsNumber-1)*dayMs).toISOString().slice(0,10);
     preview.textContent='Nuevo ciclo: '+displayDate(renewalStart)+' al '+displayDate(end)+
      (end>row.expires_on?' · El ciclo supera el vencimiento de la cuenta.':'');
    };
    days.addEventListener('input',updatePreview);updatePreview();form.append(preview);
   }else form.append(make('p','cc166-note','Al confirmar, se libera el cupo. El nombre, las fechas y el importe quedarán en el historial.'));
   const save=make('button','cc166-primary',renewal?'Confirmar renovación':'Confirmar archivo');save.type='submit';
   const cancel=button('Cancelar',()=>modal.close(),'cc166-secondary');
   const feedback=make('p','cc166-note');feedback.setAttribute('role','status');
   const actions=make('div','cc441-dialog-actions');actions.append(cancel,save);
   form.append(feedback,actions);modal.append(form);body.append(modal);
   modal.addEventListener('close',()=>{modal.remove();trigger.focus();});
   modal.addEventListener('cancel',e=>{if(save.disabled)e.preventDefault();});
   modal.showModal();(days||save).focus();
   form.addEventListener('submit',async e=>{
    e.preventDefault();if(!current()||save.disabled)return;
    if(!canSave(feedback))return;
    save.disabled=true;cancel.disabled=true;
    try{
     const result=await api('rpc/cc440_external_profile_change','POST',{p_request:request,p_account:row.id,p_index:row.profiles.indexOf(profile),p_expected:profile,
      p_action:action,p_days:days?.valueAsNumber??null,p_amount:amount?.valueAsNumber??null,p_paid:!!paid?.checked});
     if(!result||typeof result!=='object'||Array.isArray(result))throw Error('No se confirmó la operación. Verifica el perfil antes de continuar.');
     if(current()){modal.close();await refresh(row.id);}
    }catch(e){if(current())feedback.textContent=String(e.message||e);}
    finally{save.disabled=false;cancel.disabled=false;}
   });
  }
  head.querySelector('.sp-register-account')?.remove();
  if(access.active){
   const register=addPanelIcon(button('Nueva',()=>edit(null,register),'cc166-primary sp-register-account'),'plus');
   register.setAttribute('aria-label','Registrar cuenta');register.title='Registrar cuenta';head.append(register);
  }
  else body.append(make('p','cc166-note','Activa el módulo para añadir o editar tus cuentas.'));
  body.append(editor);
  const list=make('div','cc430-list');
  const listTitle=make('h3','sp-account-list-title','Cuentas');
  list.setAttribute('aria-label','Cuentas externas');body.append(listTitle);
  for(const row of rows.slice(0,20)){
   const item=make('details','cc166-card cc431-account cc436-account');
   const summary=make('summary','cc436-account-summary');
   const detail=make('div','cc436-account-details');
   const history=make('details','cc440-history');
   let listScroll=0;
   const back=addPanelIcon(button('Volver a cuentas',()=>{
    if(keepEditor())return;
    item.open=false;
    delete item.dataset.spSelected;
    summary.focus({preventScroll:true});
    if(workspace)workspace.scrollTop=listScroll;
   },'cc166-secondary'),'back');
   const detailTitle=make('div','sp-account-detail-title');
   detailTitle.append(back);
   item.append(summary,detail);
   function openAccount(){
    if(keepEditor())return false;
    listScroll=workspace?.scrollTop||0;
    item.open=true;item.dataset.spSelected='';
    topOfModule();return true;
   }
   summary.addEventListener('click',event=>{
    if(item.hasAttribute('data-sp-selected')){event.preventDefault();back.click();return;}
    event.preventDefault();
    if(openAccount())back.focus({preventScroll:true});
   });
   item.addEventListener('toggle',()=>{if(!item.open)delete item.dataset.spSelected;});
   const profiles=row.profiles||[];
   const days=Math.round((Date.parse(row.expires_on)-Date.parse(today))/86400000);
   const identity=make('span','sp-account-identity');
   const serviceMark=window.CCStreamVisual?.serviceMark(row.service);
   if(serviceMark)identity.append(serviceMark);
   const accountText=make('span','sp-account-text');
   accountText.append(make('strong','cc436-account-name',row.service),make('span','ea-client',row.client));
   if(row.account_email)accountText.append(make('small','sp-account-email',row.account_email));
   identity.append(accountText);
   summary.append(identity);
   const countdown=showRemaining(make('strong','cc430-expiry'+(days<0?' cc430-overdue':days<=7?' cc431-soon':'')),row.expires_on,row.starts_on);
   detail.append(make('p','cc166-note',[row.starts_on?'Desde '+displayDate(row.starts_on):'','Hasta '+displayDate(row.expires_on)+' 23:59:59 (Perú)'].filter(Boolean).join(' · ')));
   if(row.description)detail.append(make('p','cc436-description',row.description));
   const futureAccount=row.starts_on&&row.starts_on>today;
   const usable=days>=0&&!futureAccount;
   item.dataset.accountState=futureAccount?'planned':days<0?'expired':days<=7?'soon':'active';
   const stateLabel={planned:'Por iniciar',expired:'Vencida',soon:'Por vencer',active:'Activa'}[item.dataset.accountState];
   const stateChip=make('span','sp-account-state',stateLabel);
   summary.append(stateChip,termBox('Vigencia',countdown,'Vence',displayDate(row.expires_on),
    Date.parse(row.starts_on),Date.parse(row.expires_on)+dayMs,Date.parse(today)));
   const soon=usable?profiles.filter(profile=>profileState(profile)[1]==='amber'):[];
   const expired=profiles.filter(profile=>profile.end&&profile.end<today);
   const {reserved,free}=availability(profiles,row.capacity);
   const badges=make('div','cc433-badges');
   function badge(label,tone){
    const chip=make('span','cc433-badge',label);
    chip.dataset.tone=tone;
    return chip;
   }
   if(usable)badges.append(badge(free==null?'Cupos ilimitados':free+(free===1?' libre':' libres'),free===0?'amber':'green'));
   badges.append(badge(row.capacity==null?reserved+(reserved===1?' ocupado':' ocupados'):reserved+'/'+row.capacity+' ocupados','blue'));
   if(expired.length)badges.append(badge(expired.length+(expired.length===1?' vencido sin archivar':' vencidos sin archivar'),'red'));
   if(soon.length)badges.append(badge(soon.length+(soon.length===1?' perfil por vencer':' perfiles por vencer'),'amber'));
   summary.append(badges);
   if(Number.isFinite(row.capacity)&&row.capacity>0){
    const capacityMeter=make('progress','sp-capacity');
    capacityMeter.max=row.capacity;
    capacityMeter.value=Math.min(reserved,row.capacity);
    capacityMeter.setAttribute('aria-label','Cupos ocupados: '+reserved+' de '+row.capacity);
    detail.append(capacityMeter);
   }
   const overview=make('div','sp-account-metrics');
   const activeProfiles=usable?profiles.filter(profile=>['green','amber'].includes(profileState(profile)[1])):[];
   const pending=profiles.filter(profile=>profile.amount_pen!=null&&!profile.paid).length;
   const paidCents=profiles.reduce((total,profile)=>total+
    (profile.paid&&Number.isFinite(Number(profile.amount_pen))?Math.round(Number(profile.amount_pen)*100):0),0);
   const indicators=[
    ['clock',String(expired.length),'Perfiles vencidos','gold'],
    ['people',String(activeProfiles.length),'Perfiles activos','aqua'],
    ['pay',String(pending),'Pagos pendientes','violet'],
    ['wallet',price(paidCents/100),'Pagos de perfiles','blue']
   ];
   for(const [icon,value,label,tone] of indicators){
    const tile=make('div','sp-detail-metric');tile.dataset.tone=tone;
    const glyph=window.CCIcons?.node(icon);
    if(glyph)tile.append(glyph);
    tile.append(make('strong','',value),make('span','',label));overview.append(tile);
   }
   detail.append(overview);
   if(profiles.length){
    const profilesTitle=make('h3','sp-detail-section-title','Perfiles y clientes ('+profiles.length+')');
    const icon=window.CCIcons?.node('people');if(icon)profilesTitle.prepend(icon);
    detail.append(profilesTitle);
   }
   const missing=profile=>!profile.start||!profile.end||!profile.phone;
   const focusStatus=['profiles-soon','profiles-expired',...signals.map(([value])=>value)].includes(accountStatus);
   const dateConflict=profile=>profile.end&&profile.end>=today&&profile.end>row.expires_on;
   const relevant=profiles.filter(profile=>{
    if(accountStatus==='profiles-expired')return expired.includes(profile);
    if(accountStatus==='profiles-today')return profile.end===today;
    if(accountStatus==='profiles-next-7')return soon.includes(profile)&&profile.end!==today;
    if(accountStatus==='profiles-unpaid')return profile.amount_pen!=null&&!profile.paid;
    if(accountStatus==='profiles-date-conflicts')return dateConflict(profile);
    if(accountStatus==='profiles-incomplete')return (!profile.end||profile.end>=today)&&missing(profile);
    return soon.includes(profile);
   });
   const matching=new Set(relevant);
   const ordered=[...relevant,...profiles.filter(profile=>!matching.has(profile))];
   const profileGrid=make('div','sp-profile-grid');
   const otherGrid=make('div','sp-profile-grid');
   const otherProfiles=make('details','cc444-other-profiles');
   if(focusStatus&&profiles.length>matching.size)
    otherProfiles.append(make('summary','','Otros perfiles ('+(profiles.length-matching.size)+')'),otherGrid);
   for(const profile of ordered){
    const [label,tone]=profileState(profile);
    const actions=new Map();const extra=[];
    const line=make('div','cc433-profile-line'+(focusStatus&&matching.has(profile)?' cc444-focused-profile':''));
    line.dataset.profileState=tone==='red'?'expired':tone==='amber'?'soon':tone==='green'?'active':'other';
    const slot=profile.slot??profiles.indexOf(profile)+1;
    const heading=make('div','cc436-profile-heading');
    const initials=make('span','sp-profile-initials',String(profile.name||'').trim().split(/\s+/).slice(0,2).map(part=>Array.from(part)[0]||'').join('').toUpperCase());
    initials.setAttribute('aria-hidden','true');
    heading.append(initials,make('strong','',profile.name),badge('Perfil '+slot,'blue'),badge(label,tone),
     badge('Ocupado',tone==='red'?'red':'blue'));
    heading.append(badge(profile.paid?'Pagado':'Pendiente de pago',profile.paid?'green':'amber'));
    if(accountStatus==='profiles-incomplete'&&relevant.includes(profile)){
     const missingDetails=[!profile.phone?'celular':'',!profile.start||!profile.end?'fechas':''].filter(Boolean);
     heading.append(badge('Por completar: '+missingDetails.join(' y '),'blue'));
    }
    line.append(heading);
    if(tone==='red')line.append(make('p','cc166-note sp-occupied-note','Este cupo sigue ocupado hasta que archives el perfil.'));
    const dates=make('div','cc436-profile-meta');
    line.append(termBox('Vigencia',profile.end?showRemaining(make('strong',''),profile.end,profile.start):make('strong','','Sin fecha'),
     profile.paid?'Pagado':'Importe',profile.amount_pen!=null?price(profile.amount_pen):'Sin importe',
     Date.parse(profile.start),Date.parse(profile.end)+dayMs,Date.parse(today)));
    if(profile.start)dates.append(make('span','cc166-note','Inicio: '+displayDate(profile.start)));
    if(profile.end){
     const endDate=make('span','cc166-note','Fin: '+displayDate(profile.end));
     endDate.title='Hasta las 23:59:59 de Perú';dates.append(endDate);
    }
    const devices={TV:'TV',CELULAR:'Celular',LAPTOP:'Laptop',TABLET:'Tablet',OTRO:'Otro'};
    for(const [device,at] of [[profile.connection_device,profile.connected_at],[profile.second_connection_device,profile.second_connected_at]]){
     if(!device&&!at)continue;
     const [date,time]=at?.split('T')||[];
     dates.append(make('span','cc166-note',[devices[device]||'Conexión',date&&displayDate(date)+' · '+time+' (Perú)'].filter(Boolean).join(' · ')));
    }

    line.append(dates);
    if(dateConflict(profile)){
     const lead=(Date.parse(profile.end)-Date.parse(row.expires_on))/dayMs;
     line.append(make('p','cc444-date-warning','La cuenta vence '+lead+(lead===1?' día':' días')+' antes que este perfil.'));
    }
    if(profile.phone){
     dates.append(make('span','cc166-note','Celular: '+profile.phone));
     const digits=profile.phone.replace(/[^0-9]/g,'');
     const number=!profile.phone.startsWith('+')&&digits.length===9?'51'+digits:digits;
     if(number.length>=7&&number.length<=15){
      const brand="🐂🔥 *STREAMBULL'S – CLAN CARTAN*";
      const service=row.service.toUpperCase();
      const header=[brand,'www.ClanCartan.com',''];
      const selectedPayment=renewalMethod(row);
      const paymentName=selectedPayment?.kind==='other'?selectedPayment.name:renewalMethods.get(selectedPayment?.kind);
      const paymentDetails=selectedPayment?.details?.replace(/^(\d{3})(\d{3})(\d{3})$/,'$1 $2 $3');
      function notification(){
       const noticeDate=limaDate.format(new Date());
       const toEnd=profile.end?(Date.parse(profile.end)-Date.parse(noticeDate))/dayMs:null;
       const expired=toEnd!==null&&toEnd<0;
       const beforeStart=!!profile.start&&profile.start>noticeDate;
       const startsToday=profile.start===noticeDate;
       const soon=toEnd!==null&&toEnd>=0&&toEnd<=7;
       let title='ℹ️ INFORMACIÓN DE TU SUSCRIPCIÓN DE '+service;
       let statusText=profile.end?'Tu perfil está vigente.':'Escríbenos si necesitas información sobre tu perfil.';
       if(expired){
        title='🚨🍿 ¡TU SUSCRIPCIÓN DE '+service+' HA VENCIDO!';
        statusText='Tu servicio terminó el '+displayDate(profile.end)+' a las 23:59:59 (hora de Perú).';
       }else if(beforeStart||startsToday){
        title=beforeStart?'📅 PRÓXIMO INICIO DE TU SUSCRIPCIÓN DE '+service:'🎉 ¡TU SUSCRIPCIÓN DE '+service+' INICIA HOY!';
        statusText='Tu servicio '+(beforeStart?'inicia':'ya inició')+' el '+displayDate(profile.start)+' a las 00:00 (hora de Perú).';
       }else if(soon){
        title=toEnd===0?'⏰ ¡TU SUSCRIPCIÓN DE '+service+' VENCE HOY!':'⏰ TU SUSCRIPCIÓN DE '+service+' ESTÁ POR VENCER';
        statusText=toEnd===0?'Tu servicio vence hoy a las 23:59:59 (hora de Perú).':
         'Tu servicio vence el '+displayDate(profile.end)+' a las 23:59:59 (hora de Perú).';
       }
       const renew=expired||(!startsToday&&!beforeStart&&soon);
       const renewalPrompt=service==='NETFLIX'?
        '🔥 ¿DESEAS RENOVAR Y SEGUIR DISFRUTANDO DE TUS SERIES Y PELÍCULAS FAVORITAS?':
        '🔥 ¿DESEAS RENOVAR Y SEGUIR DISFRUTANDO DEL SERVICIO?';
       const payment=paymentName&&paymentDetails?
        '💳 Paga por *'+paymentName+'* · '+paymentDetails+'. Envíanos la captura de tu pago para gestionar la renovación.':
        '💳 Escríbenos para coordinar el pago y gestionar tu renovación.';
       return [...header,title,'','Hola '+profile.name+',',statusText,'',
        ...(row.account_email?['📧 Cuenta: '+row.account_email]:[]),'👤 Perfil: '+slot,
        ...(profile.start?['📅 Inicio: '+displayDate(profile.start)]:[]),
        ...(profile.end?['📌 Vencimiento: '+displayDate(profile.end)]:[]),'',
        ...(renew?[renewalPrompt,'',payment,'','✅ ¡ESPERAMOS TU RENOVACIÓN!','']:[]),
        '📞 Si no respondemos tu mensaje, ¡tímbranos y te atenderemos enseguida!','',brand].join('\n');
      }
      const duration=profile.start&&profile.end?(Date.parse(profile.end)-Date.parse(profile.start))/dayMs+1:null;
      const linkTo=message=>'https://wa.me/'+number+'?text='+encodeURIComponent(message);
      const warn=make('a','cc166-secondary cc436-whatsapp','Notificar');

      const updateNotice=()=>{warn.href=linkTo(notification());};
      updateNotice();warn.addEventListener('click',updateNotice);
      warn.target='_blank';warn.rel='noopener noreferrer';
      const accessDraft=make('details','cc437-message');
      accessDraft.append(make('summary','','Enviar datos de acceso'));
      const fixedHeader=make('div','cc439-message-header');
      fixedHeader.append(make('strong','','🐂🔥 STREAMBULL’S – CLAN CARTAN'),
       make('span','','www.ClanCartan.com'));
      accessDraft.append(fixedHeader);
      const draft=make('textarea','');draft.rows=8;draft.setAttribute('aria-label','Mensaje de entrega de acceso');
      const share=make('a','cc166-secondary cc436-whatsapp','Abrir en WhatsApp');
      share.target='_blank';share.rel='noopener noreferrer';
      const delivery=pin=>[
       ...(row.account_email?['📧 Correo: '+row.account_email]:[]),'🔐 Contraseña: CÓDIGO DE ACTIVACIÓN','👤 Perfil: '+profile.name,
       ...(pin?['🔢 PIN: '+pin]:[]),'',...(profile.amount_pen!=null?['💰 Pago: '+price(profile.amount_pen)]:[]),
       '💳 Estado del pago: '+(profile.paid?'Pagado':'Pendiente'),
       ...(profile.start?['📅 Inicio: '+displayDate(profile.start)]:[]),...(duration?['⏳ Duración: '+duration+' días']:[]),
       ...(profile.end?['📌 Vencimiento: '+displayDate(profile.end)]:[]),'',
       '⚠️ IMPORTANTE','• Utiliza únicamente el perfil asignado.',
       '• No cambies la contraseña, PIN ni configuración de la cuenta.',
       '• No compartas los datos de acceso con terceros.','',
       '🍿 ¡Gracias por tu compra! Disfruta de '+row.service+'.'].join('\n');
      let draftVersion=0,pinReady=!profile.has_pin,passwordIncluded=false;
      const draftStatus=make('p','cc166-note');draftStatus.setAttribute('role','status');
      const updateLink=()=>{
       if(pinReady)share.href=linkTo([...header,draft.value].join('\n'));
       else share.removeAttribute('href');
      };
      const setDraftLine=(prefix,value)=>{
       const lines=draft.value.split('\n');
       const at=lines.findIndex(line=>line.startsWith(prefix));
       if(at>=0)lines[at]=prefix+value;
       else lines.splice(lines.findIndex(line=>line.startsWith('👤 Perfil: '))+1,0,prefix+value);
       draft.value=lines.join('\n');updateLink();
      };
      draft.value=delivery();draft.addEventListener('input',updateLink);updateLink();
      accessDraft.append(draft);
      const retry=button('Reintentar cargar PIN',()=>void loadPin(),'cc166-secondary');
      retry.hidden=true;
      async function loadPin(){
       const version=draftVersion;
       retry.hidden=true;pinReady=false;updateLink();
       draftStatus.textContent='Cargando PIN…';
       try{
        const pin=await api('rpc/cc436_external_pin','POST',{p_id:row.id,p_profile:profile.profile_id});
        if(version!==draftVersion||!current()||!accessDraft.open)return;
        if(typeof pin!=='string'||!pin)throw Error('No se pudo cargar el PIN');
        pinReady=true;setDraftLine('🔢 PIN: ',pin);draftStatus.textContent='';
       }catch(e){
        if(version===draftVersion){draftStatus.textContent=String(e.message||e);retry.hidden=false;}
       }
      }
      let passwordToggle;
      if(row.has_password){
       passwordToggle=button('Incluir contraseña',async()=>{
        if(passwordIncluded){
         passwordIncluded=false;setDraftLine('🔐 Contraseña: ','CÓDIGO DE ACTIVACIÓN');
         passwordToggle.textContent='Incluir contraseña';eye(passwordToggle);return;
        }
        const version=draftVersion;
        passwordToggle.disabled=true;
        try{
         const value=await api('rpc/cc431_external_reveal','POST',{p_id:row.id});
         if(version!==draftVersion||!current()||!accessDraft.open)return;
         if(typeof value!=='string'||!value)throw Error('No se pudo cargar la contraseña');
         passwordIncluded=true;setDraftLine('🔐 Contraseña: ',value);
         passwordToggle.textContent='Quitar contraseña';eye(passwordToggle,true);
        }catch(e){if(version===draftVersion)draftStatus.textContent=String(e.message||e);}
        finally{if(version===draftVersion)passwordToggle.disabled=false;}
       },'cc166-secondary');
       eye(passwordToggle);accessDraft.append(passwordToggle);
      }
      accessDraft.append(retry,draftStatus);
      accessDraft.addEventListener('toggle',()=>{
       if(accessDraft.open){if(profile.has_pin)void loadPin();return;}
       draftVersion+=1;pinReady=!profile.has_pin;passwordIncluded=false;
       draft.value=delivery();updateLink();draftStatus.textContent='';retry.hidden=true;
       if(passwordToggle){passwordToggle.disabled=false;passwordToggle.textContent='Incluir contraseña';eye(passwordToggle);}
      });
      item.addEventListener('toggle',()=>{if(!item.open)accessDraft.open=false;});
      accessDraft.append(share);actions.set('notify',warn);extra.push(accessDraft);
     }
    }
    if(profile.has_pin){
     const value=make('span','cc166-note');value.hidden=true;
     let hideTimer;
     const hide=()=>{value.textContent='';value.hidden=true;reveal.textContent='Ver PIN';eye(reveal);};
     const reveal=button('Ver PIN',async()=>{
      if(!value.hidden){clearTimeout(hideTimer);hide();return;}
      reveal.disabled=true;
      try{
       const pin=await api('rpc/cc436_external_pin','POST',{p_id:row.id,p_profile:profile.profile_id});
       if(current()&&line.isConnected&&typeof pin==='string'){
        value.textContent=pin;value.hidden=false;reveal.textContent='Ocultar PIN';eye(reveal,true);hideTimer=setTimeout(hide,15000);
       }
      }catch(e){report(e);}finally{reveal.disabled=false;}
     },'cc166-secondary');
     eye(reveal);extra.push(reveal,value);
    }
    if(access.active){
     const modify=button('Modificar',()=>profileDialog(row,modify,profile),'cc166-secondary');
     modify.setAttribute('aria-label','Modificar perfil: '+profile.name);
     actions.set('modify',modify);
     if(dateConflict(profile)){
      const transfer=button('Trasladar perfil',()=>transferProfile(row,profile,transfer),'cc166-secondary');
      transfer.setAttribute('aria-label','Trasladar perfil: '+profile.name);actions.set('transfer',transfer);
     }
     if(!profile.paid){
      const payment=button('Registrar pago',()=>profileDialog(row,payment,profile,true),'cc166-secondary');
      payment.setAttribute('aria-label','Registrar pago: '+profile.name);
      actions.set('payment',payment);
     }
     if(days>=0){
      const renew=button('Renovar',()=>changeProfile(row,profile,renew,'renew'),'cc166-secondary');
      renew.setAttribute('aria-label','Renovar perfil: '+profile.name);actions.set('renew',renew);
     }
     if(tone==='red'){
      const archive=button('Archivar',()=>changeProfile(row,profile,archive,'archive'),'cc166-secondary');
      archive.setAttribute('aria-label','Archivar perfil: '+profile.name);actions.set('archive',archive);
     }
    }
    const defaultOrder=['transfer',...(!profile.paid&&profile.amount_pen!=null?['payment']:[]),'notify','modify','renew','archive','payment'];
    const focusedAction={'profiles-expired':'renew','profiles-unpaid':'payment','profiles-incomplete':'modify','profiles-date-conflicts':'transfer',
     'profiles-today':'notify','profiles-next-7':'notify','profiles-soon':'notify'}[accountStatus];
    const leadKey=[focusedAction,tone==='red'?'renew':null,...defaultOrder].find(key=>actions.has(key));
    if(leadKey){
     const primary=actions.get(leadKey);
     primary.classList.add('cc445-primary-action');line.append(primary);actions.delete(leadKey);
    }
    if(actions.has('archive')){
     const archive=actions.get('archive');
     archive.classList.add('sp-archive-profile');line.append(archive);actions.delete('archive');
    }
    if(actions.size||extra.length){
     const more=make('details','cc445-actions');
     more.append(make('summary','','Más acciones'));
     const options=make('div','cc445-actions-list');options.append(...actions.values(),...extra);more.append(options);
     more.addEventListener('toggle',()=>{
      if(!more.open)for(const draft of more.querySelectorAll('details[open]'))draft.open=false;
     });
     line.append(more);
    }
    (focusStatus&&!matching.has(profile)?otherGrid:profileGrid).append(line);
   }
   if(profileGrid.childElementCount)detail.append(profileGrid);
   if(otherGrid.childElementCount)detail.append(otherProfiles);
   if(!profiles.length)detail.append(make('p','cc166-note','Aún no hay perfiles registrados.'));
   if(usable&&access.active&&reserved<10000&&(free==null||free>0)){
    const add=button('Agregar perfil',
     ()=>profileDialog(row,add),'cc166-secondary');
    add.classList.add('ea-add-profile');addPanelIcon(add,'plus');
    const sectionHeading=detail.querySelector('h3.sp-detail-section-title');
    if(sectionHeading)sectionHeading.append(add);else detail.append(add);
   }
   const historyTitle=make('summary','sp-detail-section-title','Actividad reciente');
   const historyIcon=window.CCIcons?.node('history');if(historyIcon)historyTitle.prepend(historyIcon);
   history.append(historyTitle);
   const entries=make('div','sp-account-history');history.append(entries);detail.append(history);
   let historyOffset=0;
   async function loadHistory(){
    entries.textContent='Consultando…';
    try{
     const events=await api('rpc/cc440_external_profile_history','POST',{p_account:row.id,p_offset:historyOffset});
     if(!current()||!history.isConnected)return;
     entries.replaceChildren();
     for(const event of events.slice(0,20)){
      const archived=event.action==='archive',transferred=event.action.startsWith('transfer_');
      const entry=make('div','cc433-profile-line');
      entry.append(make('strong','',event.previous.name),badge(transferred?'Trasladado':archived?'Archivado':'Renovado',
       transferred||archived?'blue':'green'));
      if(transferred)entry.append(make('span','cc166-note',event.previous.source+' → '+event.result.target+' · Perfil '+event.result.slot));
      const dateText=(from,to)=>[from,to].filter(Boolean).map(displayDate).join(' al ');
      const previousDates=dateText(event.previous.start,event.previous.end);
      if(previousDates)entry.append(make('span','cc166-note','Ciclo anterior: '+previousDates));
      if(event.previous.amount_pen!=null)entry.append(make('span','cc166-note','Pago anterior: '+price(event.previous.amount_pen)+' · '+(event.previous.paid?'Pagado':'Pendiente')));
      if(!archived&&!transferred)entry.append(make('span','cc166-note','Nuevo ciclo: '+dateText(event.result.cycle_start,event.result.cycle_end)),
       make('span','cc166-note','Importe: '+price(event.result.amount_pen)+' · '+(event.result.paid?'Pagado':'Pendiente')));
      entries.append(entry);
     }
     if(!events.length)entries.textContent='Aún no hay movimientos registrados.';
     if(historyOffset)entries.append(button('Anterior',()=>{historyOffset-=20;void loadHistory();},'cc166-secondary'));
     if(events.length>20)entries.append(button('Siguiente',()=>{historyOffset+=20;void loadHistory();},'cc166-secondary'));
    }catch(e){entries.textContent=String(e.message||e);}
   }
   history.addEventListener('toggle',()=>{if(history.open)void loadHistory();});
   if(row.id===reopenId)openAccount();
   else if(focusStatus)item.open=true;
   const accountActions=make('div','sp-detail-actions');
   overview.after(accountActions);
   if(row.has_password){
    const secret=make('p','cc166-note');secret.hidden=true;
    let timeout;
    const hide=()=>{secret.textContent='';secret.hidden=true;reveal.textContent='Ver contraseña';eye(reveal);};
    const reveal=button('Ver contraseña',async()=>{
     if(!secret.hidden){clearTimeout(timeout);hide();return;}
     reveal.disabled=true;
     try{
      const value=await api('rpc/cc431_external_reveal','POST',{p_id:row.id});
      if(current()&&item.isConnected&&typeof value==='string'){
       secret.textContent=value;secret.hidden=false;reveal.textContent='Ocultar contraseña';eye(reveal,true);
       timeout=setTimeout(hide,15000);
      }
     }catch(e){report(e);}finally{reveal.disabled=false;}
    },'cc166-secondary');
    eye(reveal);accountActions.append(reveal,secret);
   }
   if(access.active){
    const modify=button('Modificar cuenta',()=>edit(row,modify),'cc166-secondary');
    accountActions.append(addPanelIcon(modify,'document'));
   }
   const account=make('section','sp-external-account');
   account.dataset.tone=item.dataset.accountState;
   account.append(detailTitle,item);
   const foot=make('div','cc480-external-footer');
   const openProfiles=button('Ver perfiles',()=>{if(openAccount())back.focus({preventScroll:true});},'cc480-profiles');
   foot.append(addPanelIcon(openProfiles,'people'));
   if(!admin&&usable&&access.active)foot.append(consultation('',row.service));
   account.append(foot);
   if(row.account_email){
    const copy=copyChip(row.account_email,'correo');
    copy.firstChild.textContent='Copiar correo';detailTitle.append(copy);
   }
   if(!admin&&usable&&access.active)accountActions.append(consultation('',row.service));
   list.append(account);
  }
  if(!rows.length){
   const empty=make('div','ea-empty');
   const narrowed=!!(query||serviceFilter||accountStatus!=='all');
   empty.append(window.CCIcons?.node(narrowed?'search':'box')||'',make('strong','',narrowed?'No se encontraron cuentas.':'Aún no tienes cuentas registradas.'),
    make('p','',narrowed?'Prueba otra búsqueda o limpia los filtros.':access.active?'Toca «Nueva» para registrar tu primera cuenta.':'Activa tu plan para empezar.'));
   list.append(empty);
  }
  body.append(list);
  if(offset||rows.length>20){
   const paging=make('nav','sp-account-pages');
   paging.setAttribute('aria-label','Páginas de cuentas externas');
   if(offset)paging.append(button('Anterior',()=>{offset-=20;void refresh(null,true);},'cc166-secondary'));
   if(rows.length>20)paging.append(button('Siguiente',()=>{offset+=20;void refresh(null,true);},'cc166-secondary'));
   body.append(paging);
  }
  body.append(plan);
 }
 function countdownLabel(lastDay){
  const cutoff=Date.parse(lastDay+'T00:00:00-05:00')+dayMs;
  const seconds=Math.max(0,Math.ceil((cutoff-Date.now())/1000));
  if(!seconds)return 'Vencido · 0 días restantes';
  const units=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60];
  return 'Vence en '+units.map(value=>String(value).padStart(2,'0')).join(':');
 }
 function tickCountdown(){
  if(!current()||!container.getClientRects().length)return;
  for(const node of body.querySelectorAll('[data-cc435-countdown]')){
   const next=countdownLabel(node.dataset.cc435Countdown);
   if(node.textContent!==next)node.textContent=next;
  }
  countdownTimer=setTimeout(tickCountdown,1000-Date.now()%1000);
 }
 // Background reads never replace live controls or a selected account.
 let reading=false,lastRows=null,lastDay='',displayed=null,failedRead=false;
 function restoreFilters(){
  if(!displayed)return;
  ({query,accountStatus,serviceFilter,offset}=displayed);
  syncStatus();
  selectFilter(serviceTabs,'service',serviceFilter);
 }
 // A search can complete after the operator opened an editor on the old list.
 const editorNotice='Guarda o cancela la edición antes de cambiar la lista.';
 function clearEditorNotice(){if(status.textContent===editorNotice)status.textContent='';}
 function keepEditor(){
  if(!body.querySelector('dialog[open],form.cc431-editor'))return false;
  restoreFilters();
  status.textContent=editorNotice;
  return true;
 }
 function interacting(){
  return document.hidden||!container.getClientRects().length||
   (admin&&Array.from(body.querySelectorAll('input')).some(input=>input.value!==input.defaultValue))||
   !!container.querySelector('dialog[open],.cc431-editor,details[open]')||
   body.contains(document.activeElement);
 }
 container.addEventListener('cc-background-check',()=>{
  if(!reading&&!interacting())void refresh(null,false,true);
 });
 function refreshAtMidnight(){
  const midnight=Date.parse(limaDate.format(new Date())+'T00:00:00-05:00')+dayMs;
  const rollover=()=>{
   if(!current())return;
   if(reading||interacting()){
    midnightTimer=setTimeout(rollover,60000);return;
   }
   void refresh(null,false,true).finally(()=>{
    if(current()&&lastDay!==limaDate.format(new Date())&&!reading)midnightTimer=setTimeout(rollover,60000);
   });
  };
  midnightTimer=setTimeout(rollover,Math.max(1,midnight-Date.now()));
 }
 async function refresh(reopenId,reuseContext=false,quiet=false){
  if(reuseContext&&keepEditor())return;
  reading=true;
  const seq=++requestVersion;
  if(!quiet){container.setAttribute('aria-busy','true');if(!contextData)status.textContent='Consultando…';else status.textContent='';}
  try{
   const context=reuseContext&&contextData?contextData:Promise.all([
    api('rpc/cc430_external_status','POST',scope?{p_user:scope}:{}),
    admin?[]:api('rpc/cc432_external_options','POST',{}),
    admin?[]:api('rpc/cc441_external_services','POST',{}),
    admin?[]:api('rpc/cc444_external_attention','POST',{}).catch(()=>null)
   ]);
   const [nextContext,rows]=await Promise.all([context,
    admin?[]:api('rpc/cc455_external_list','POST',{p_offset:offset,p_query:query,p_status:accountStatus,p_service:serviceFilter})
   ]);
   const [access,options,services,attentionRows]=nextContext;
   if(!current()||seq!==requestVersion)return;
   if(!access||!Array.isArray(rows))throw Error('No se pudo verificar el acceso');
   if(reuseContext&&keepEditor())return;
   const day=limaDate.format(new Date());
   if(quiet&&interacting())return;
   if(failedRead){status.textContent='';failedRead=false;}
   if(quiet&&day===lastDay&&JSON.stringify([nextContext,rows])===JSON.stringify([contextData,lastRows]))return;
   displayed={query,accountStatus,serviceFilter,offset};
   clearTimeout(midnightTimer);clearTimeout(countdownTimer);
   lastDay=day;lastRows=rows;
   const scroll=workspace?.scrollTop;
   contextData=nextContext;body.replaceChildren();status.textContent='';
   if(admin)adminTools(access);
   else{
    showSelection();renderAttention(Array.isArray(attentionRows)?attentionRows:null);
    const available=Array.isArray(services)&&services.length?services:
     [...new Set(rows.map(row=>row.service).filter(Boolean))].map(service=>({service}));
    renderServiceTabs(available);
    userTools(access,rows,Array.isArray(options)?options:[],reopenId);
    tickCountdown();refreshAtMidnight();
   }
   if(quiet&&workspace)workspace.scrollTop=scroll;
  }catch(e){
   if(!quiet&&seq===requestVersion&&current()){
    if(reuseContext)restoreFilters();
    failedRead=true;
    report(e);
   }
  }
  finally{if(seq===requestVersion){reading=false;container.removeAttribute('aria-busy');}}
 }
 void refresh();
}

function other(page){
 const labels={
 orders:['Pedidos y renovaciones','Los detalles completos están disponibles dentro del negocio de origen.'],
 affiliate:['Afiliados CLAN','Tus códigos y referidos originales continúan disponibles en el portal.'],
 profile:['Mi perfil','Los datos personales siguen en la cuenta original, sin duplicarlos aquí.']
 };
 const [heading,sub]=labels[view]||['Mi panel',''];title(page,heading,sub);
 const box=card('Herramientas actuales','Elige el negocio correspondiente o regresa a tu cuenta para continuar.');
 box.append(button('Ver negocios',()=>nav('businesses'),'cc166-primary'));
 box.append(button('Volver al portal original',()=>{app.hidden=true;},'cc166-secondary'));page.append(box);
}
function syncAdminFormButtons(){
 const page=el('cc166-content');
 const recharge=page?.querySelector('.cc181-assist-fields button[type="submit"]');
 if(recharge){recharge.disabled=assistedRechargeSaving;recharge.textContent=assistedRechargeSaving?'Registrando solicitud…':'Registrar recarga pendiente';}
 const bonus=page?.querySelector('.cc177-bonus-form button[type="submit"]');
 if(bonus){bonus.disabled=bonusSaving;bonus.textContent=bonusSaving?'Registrando bono…':'Otorgar bono gratuito';}
}
function saveAdminBonusDraft(){
 if(!data.admin||view!=='bonuses')return null;
 const form=el('cc166-content')?.querySelector('.cc177-bonus-form');
 if(!form)return null;
 return {recipient:form.querySelectorAll('select')[0]?.value,service:form.querySelectorAll('select')[1]?.value,
  amount:form.querySelector('input[type="number"]')?.value,reason:form.querySelector('input[type="text"]')?.value};
}
function restoreAdminBonusDraft(draft){
 if(!draft||view!=='bonuses')return;
 const form=el('cc166-content')?.querySelector('.cc177-bonus-form');if(!form)return;
 const selects=form.querySelectorAll('select');
 for(const [field,value] of [[selects[0],draft.recipient],[selects[1],draft.service]])
  if(field&&[...field.options].some(option=>option.value===value))field.value=value;
 const amount=form.querySelector('input[type="number"]'),reason=form.querySelector('input[type="text"]');
 if(amount)amount.value=draft.amount??'';if(reason)reason.value=draft.reason??'';
}
function saveAdminGrantDraft(){
 if(!data.admin||view!=='wallet'||walletTab!=='recharges')return null;
 const details=el('cc166-content')?.querySelector('details.cc181-grant-form');
 if(!details?.open)return null;
 const form=details.querySelector('form.cc181-assist-fields');
 return {open:true,recipient:form?.querySelector('select')?.value||'',
  amount:form?.querySelector('input[type="number"]')?.value||'',
  reference:form?.querySelector('input[placeholder="ID de depósito si existe"]')?.value||''};
}
function restoreAdminGrantDraft(draft){
 if(!draft||view!=='wallet'||walletTab!=='recharges')return;
 const details=el('cc166-content')?.querySelector('details.cc181-grant-form');
 if(!details)return;
 details.open=true;
 const form=details.querySelector('form.cc181-assist-fields');
 if(!form)return;
 const recipient=form.querySelector('select');
 const amount=form.querySelector('input[type="number"]');
 const reference=form.querySelector('input[placeholder="ID de depósito si existe"]');
 if(recipient&&[...recipient.options].some(opt=>opt.value===draft.recipient))
  recipient.value=draft.recipient;
 if(amount)amount.value=draft.amount;
 if(reference)reference.value=draft.reference;
}
function saveAdminReviewDrafts(){
 if(!data.admin||view!=='wallet'||walletTab!=='recharges')return [];
 const items=el('cc166-content')?.querySelectorAll('.cc176-recharge-record[data-request-id]')||[];
 return [...items].map(item=>{
  const review=item.querySelector('details.cc176-review');
  if(!review?.open)return null;
  return {id:item.dataset.requestId,open:true,
    tx:item.querySelector('input[aria-label="ID del depósito bancario verificado"]')?.value||'',
    bank:item.querySelector('input[aria-label="Banco de origen"]')?.value||'',
    confirmed:!!item.querySelector('.cc176-verify-label input[type="checkbox"]')?.checked,
    focus:document.activeElement?.getAttribute('aria-label')||''};
 }).filter(Boolean);
}
function restoreAdminReviewDrafts(drafts){
 if(!drafts.length||view!=='wallet'||walletTab!=='recharges')return;
 for(const draft of drafts){
  const item=[...(el('cc166-content')?.querySelectorAll('.cc176-recharge-record[data-request-id]')||[])]
    .find(node=>node.dataset.requestId===draft.id);
  if(!item)continue;
  const review=item.querySelector('details.cc176-review');
  if(review)review.open=draft.open;
  const tx=item.querySelector('input[aria-label="ID del depósito bancario verificado"]');
  const bank=item.querySelector('input[aria-label="Banco de origen"]');
  const confirmed=item.querySelector('.cc176-verify-label input[type="checkbox"]');
  if(tx)tx.value=draft.tx;
  if(bank)bank.value=draft.bank;
  if(confirmed)confirmed.checked=draft.confirmed;
  if(draft.focus==='ID del depósito bancario verificado')tx?.focus({preventScroll:true});
  else if(draft.focus==='Banco de origen')bank?.focus({preventScroll:true});
 }
}
let listingSearch='',listingScope='all';
function controlListings(page){
 const viewer=session(),byProduct=new Map(),products=new Map();
 let offset=0;
 const board=make('section','cc-book cc-listings'),head=make('div','cc-book-head');
 const intro=make('div','cc-book-intro'),count=make('small');
 count.setAttribute('role','status');intro.append(make('h2','','Publicaciones'),count);
 const mark=window.CCIcons?.node('store');if(mark)head.append(mark);head.append(intro);
 const filters=make('div','cc-book-filters'),line=make('div','cc-book-search'),input=make('input');
 input.type='search';input.autocomplete='off';input.maxLength=96;input.placeholder='Servicio, proveedor o ID';
 input.setAttribute('aria-label','Buscar publicaciones');input.value=listingSearch;
 const glyph=window.CCIcons?.node('search');if(glyph)line.append(glyph);
 const clear=button('×',()=>{input.value=listingSearch='';draw();input.focus();},'cc-book-clear');
 clear.setAttribute('aria-label','Borrar búsqueda');line.append(input,clear);
 const chips=make('div','cc-book-chips');
 chips.setAttribute('role','group');chips.setAttribute('aria-label','Estado de las publicaciones');
 const shortcuts=[['all','Todas'],['live','Activas'],['empty','Sin stock'],['paused','Pausadas']].map(([key,label])=>{
  const chip=button('',()=>{listingScope=key;draw();},'cc-book-chip');
  chip.dataset.filter=key;
  const badge=make('b','');chip.append(make('span','',label),badge);chips.append(chip);
  return {key,chip,badge};
 });
 filters.append(line,chips);
 const list=make('div','cc-control-list'),empty=make('div','cc-book-empty');
 const reason=make('strong'),reset=button('Mostrar todas',()=>{
  listingScope='all';input.value=listingSearch='';draw();input.focus();
 },'cc166-secondary');
 empty.append(reason,reset);
 const more=button('Ver más publicaciones',async()=>{
  if(more.disabled||!valid())return;
  more.disabled=true;
  try{
   const rows=await read('cc_portal_stream_products?select=id,seller_id,service,title,price_pen,stock,status&order=created_at.desc,id.desc&limit=100&offset='+offset,true);
   if(valid())append(rows);
  }catch{if(valid())notice('No se cargaron más publicaciones. Vuelve a intentarlo.');}
  finally{more.disabled=false;}
 },'cc166-secondary cc-list-more');
 board.append(head,filters,list,empty,more);page.append(board);
 const valid=()=>board.isConnected&&session()===viewer&&data.admin&&verified&&view==='listings';
 function append(rows){
  offset+=rows.length;more.hidden=rows.length<100;
  for(const product of rows)products.set(product.id,product);
  draw();
 }
 function draw(){
  const aliases=new Map(),parts=searchText(listingSearch).split(' ');
  for(const p of products.values())if(byProduct.has(p.id))aliases.set(p.seller_id,byProduct.get(p.id));
  const totals={all:0,live:0,empty:0,paused:0},fragment=document.createDocumentFragment();
  for(const p of products.values()){
   const supplier=byProduct.get(p.id)||aliases.get(p.seller_id);
   const words=searchText([p.title,p.service,p.id,p.seller_id,supplier].join(' '));
   if(!parts.every(x=>words.includes(x)))continue;
   const state=p.status==='PAUSED'?'paused':p.status!=='ACTIVE'?'other':Number(p.stock)>0?'live':'empty';
   totals.all++;if(state!=='other')totals[state]++;
   if(listingScope!=='all'&&state!==listingScope)continue;
   const item=make('article','cc-stock-card');item.dataset.stock=state;
   const name=make('div','cc-stock-heading'),icon=window.CCStreamVisual?.serviceMark(p.service);
   if(icon)name.append(icon);
   const identity=make('div','');
   identity.append(make('h3','',p.title));
   if(p.service&&p.service!==p.title)identity.append(make('span','',p.service));
   name.append(identity);
   const detail=make('div','cc-stock-meta');
   detail.append(make('span','',state==='live'?p.stock+(Number(p.stock)===1?' disponible':' disponibles'):
    state==='paused'?'Pausada · '+p.stock+' en stock':state==='empty'?'Sin stock':'Fuera de catálogo'),make('b','',price(p.price_pen)));
   const info=make('details','cc-stock-info');
   info.append(make('summary','',supplier||'Ver ID del proveedor'),make('span','',p.seller_id));
   item.append(name,detail,info);
   if(['ACTIVE','PAUSED'].includes(p.status)){
    const toggle=button(p.status==='ACTIVE'?'Pausar':'Reactivar',async()=>{
     if(!valid()||toggle.disabled)return;
     toggle.disabled=true;
     try{await editProduct(p,'status');}finally{toggle.disabled=false;}
    },'cc166-secondary');
    item.append(toggle);
   }
   fragment.append(item);
  }
  const n=fragment.childElementCount;
  list.replaceChildren(fragment);list.hidden=!n;empty.hidden=n>0;clear.hidden=!listingSearch;
  for(const {key,chip,badge} of shortcuts){
   badge.textContent=totals[key];chip.setAttribute('aria-pressed',String(listingScope===key));
  }
  count.textContent=(n===products.size?n:n+' de '+products.size)+(products.size===1?' publicación':' publicaciones')+(more.hidden?'':' cargadas');
  reason.textContent=!products.size?'Todavía no hay publicaciones.':more.hidden?'Sin coincidencias.':'Sin coincidencias entre las publicaciones cargadas.';
  reset.hidden=!products.size;
 }
 input.addEventListener('input',()=>{listingSearch=input.value;draw();});
 append(data.products);
 if(products.size)api('rpc/cc424_catalog_suppliers','POST',{}).then(rows=>{
  if(!valid()||!Array.isArray(rows))return;
  for(const row of rows)if(row.public_id)byProduct.set(row.product_id,row.public_id);
  if(byProduct.size)draw();
 }).catch(()=>{/* IDs remain accessible without a public alias. */});
}

function controlNav(){
 showFinder=null;
 const items=!verified?[]:data.admin?
  [['listings','Publicaciones'],['home','Resumen'],['categories','Categorías'],['admin','Usuarios'],['businesses','Plataformas'],['courtesy','Cortesías'],['external','Cuentas externas'],
   ['finance','Finanzas'],['recharges','Recargas'],['bonuses','Bonos'],['support','Soporte'],['book','Libro de Reclamaciones'],['approvals','Súper resellers'],['sales','Pedidos'],['delivery-admin','Entregas y códigos']]:
  data.super?[['publish','Mis publicaciones'],['delivery','Mis cuentas'],['sales','Mis ventas'],['mailboxes','Mis correos'],['delivery-requests','Solicitudes']]:[];
 const page=el('cc166-content');
 app.dataset.catalog='true';
 app.classList.add('cc176-admin');
 const header=app.querySelector('.cc166-top');
 header.querySelector('small').textContent='CLAN CARTAN';
 header.querySelector('h1').textContent='Control de catálogo';
 el('cc166-role').textContent=verified?(data.admin?'Administrador':'Súper Reseller'):'Verificando acceso…';
 const brand=header.firstElementChild;
 brand.classList.add('cc-control-brand');
 if(!brand.querySelector('img.cc-control-logo')){
  const logo=make('img','cc-control-logo');
  logo.src='/assets/clan-cartan-brand-original.webp';logo.alt='CLAN CARTAN';
  logo.width=118;logo.height=32;brand.prepend(logo);
 }
 const bar=el('cc166-top-actions');
 bar.querySelector('dialog[open]')?.close();
 bar.replaceChildren();
 const signOut=()=>addPanelIcon(button('Cerrar sesión',()=>window.ccV192Logout(),'cc-control-signout'),'back');
 controlMobile.onchange=null;
 if(!items.length){
  bar.append(signOut());
  page.replaceChildren(make('p','cc166-note',verified?'Se requiere permiso y membresía vigente de Súper Reseller.':'Comprobando permisos…'));
  return false;
 }
 const business=data.admin&&(services.some(([code])=>view==='business:'+code)||['stream-operations','recharge-mail','attention'].includes(view));
 if(!business&&!items.some(([id])=>view===id)&&!(view==='supplier-onboarding'&&!data.admin))view=items[0][0];
 const current=business?'businesses':view==='supplier-onboarding'?'publish':view;
 const symbols={...navIcons,book:'file',listings:'store',categories:'grid',businesses:'building',courtesy:'gift',sales:'bag',bonuses:'coins'};
 const shortcuts=data.admin?['listings','admin','sales','recharges']:['publish','delivery','sales','delivery-requests'];
 const shortNames={listings:'Catálogo',publish:'Publicar',sales:'Pedidos',delivery:'Mis cuentas','delivery-requests':'Solicitudes'};
 const tabs=make('nav','cc-control-tabs');
 tabs.setAttribute('aria-label','Secciones del panel');
 bar.prepend(tabs);
 const linkFor=([id,label],compact=false)=>{
  const link=addPanelIcon(button('',()=>{
   bar.querySelector('dialog[open]')?.close();
   if(id!==view)nav(id);
  },'cc-control-link'),symbols[id]);
  const text=compact&&id==='sales'&&!data.admin?'Mis ventas':compact?shortNames[id]||label:label;
  link.append(make('span','',text));link.setAttribute('aria-label',label);
  if(current===id)link.setAttribute('aria-current','page');
  return link;
 };
 function openMenu(focus=false){
  if(bar.querySelector('dialog[open]')||!verified||!bar.isConnected)return;
  const sheet=make('dialog','cc-control-sheet');
  sheet.setAttribute('aria-label','Menú de control');
  const top=make('div','cc-control-sheet-head');
  const close=addPanelIcon(button('',()=>sheet.close(),'cc-control-close'),'close');
  close.setAttribute('aria-label','Cerrar menú');
  top.append(make('h2','','Menú de control'),close);
  const links=make('nav','cc-control-options');
  links.setAttribute('aria-label','Todas las secciones');
  links.append(...items.map(item=>linkFor(item)));
  const account=make('div','cc-control-account');
  account.append(make('strong','',session()?.displayName||el('cc166-role').textContent),signOut());
  const filter=finderField(items.map(([id],i)=>[links.children[i],id]),focus===true);
  sheet.append(top,filter,links,account);bar.append(sheet);
  sheet.addEventListener('close',()=>sheet.remove(),{once:true});
  sheet.addEventListener('click',event=>{
   const r=sheet.getBoundingClientRect();
   if(event.target===sheet&&(event.clientY<r.top||event.clientX<r.left||event.clientX>r.right))sheet.close();
  });
  sheet.showModal();
 }
 function layout(){
  if(!tabs.isConnected)return;
  bar.querySelector('dialog[open]')?.close();
  tabs.replaceChildren();
  if(controlMobile.matches){
   for(const id of shortcuts)tabs.append(linkFor(items.find(entry=>entry[0]===id),true));
   const more=addPanelIcon(button('',openMenu,'cc-control-link'),'menu');
   more.append(make('span','','Menú'));more.setAttribute('aria-haspopup','dialog');
   if(!shortcuts.includes(current))more.setAttribute('aria-current','page');
   tabs.append(more);
  }else{
   tabs.append(finderButton(()=>openMenu(true)),...items.map(item=>linkFor(item)),signOut());
  }
 }
 showFinder=()=>openMenu(true);
 controlMobile.onchange=layout;
 layout();
 return true;
}
function render(startAtTop=false){
 if(!app||!user)return;
 // A focus refresh or same-user JWT rotation must keep the live form and dialog.
 if(!startAtTop&&view==='book'&&catalogControl&&verified&&data.admin&&panelSession===session()&&
    user===session()?.userId&&app.querySelector('.cc487-inbox > section'))return;
 if(!startAtTop&&view==='external'&&!data.admin&&!app.hidden&&
    app.querySelector('#cc166-content .cc430-external :is(dialog[open],form.cc431-editor)'))return;
 // Refreshing the dashboard must not detach the owner of an active operations form.
 if(!startAtTop&&verified&&!data.admin&&!app.hidden&&
    ['stream-operations','business:STREAM_BULLS'].includes(view)&&access('STREAM_BULLS').ok&&
    el('sb317dialog')?.querySelector('form')&&app.querySelector('#sb195-attention'))return;
 const canSetSupplier=verified&&!data.admin&&data.superPermission;
 if(verified&&view==='supplier-onboarding'&&(!canSetSupplier||data.supplierProfile?.public_id))view='stream-operations';
 if(canSetSupplier&&data.supplierProfile===null&&!app.hidden&&(!supplierWelcomeShown&&['home','stream-operations','business:STREAM_BULLS'].includes(view)||view==='publish')){
  supplierWelcomeShown=true;
  view='supplier-onboarding';
  streamContext=true;
 }
 const supplierDraft=view==='supplier-onboarding'&&supplierEditorSession===token?el('cc425-supplier-onboarding'):null;
 if(streamContext&&view==='publish'&&verified&&(!data.super||data.admin))view='stream-operations';
 const location=JSON.stringify([user,view,view==='wallet'?walletTab:null]);
 const changedScreen=!!renderedLocation&&renderedLocation!==location;
 if(startAtTop||location!==renderedLocation){
  const workspace=app.querySelector('.cc166-workspace');
  if(workspace)workspace.scrollTop=0;
 }
 renderedLocation=location;
 const rechargeDrafts=saveAdminReviewDrafts();
 const grantDraft=saveAdminGrantDraft();
 const bonusDraft=saveAdminBonusDraft();
 const publishDraft=view==='publish'&&data.super&&!data.admin&&!discardPublishDraft?el('cc166-publish-form'):null;
 el('cc177-return-panel')?.remove();
 if(view.startsWith('business:'))streamContext=view==='business:STREAM_BULLS';
 if(view==='stream-operations')streamContext=true;
 app.dataset.cc401Wallet=String(view==='wallet');
 if(catalogControl){
  if(!controlNav())return;
 }else{mountLauncher();renderNav();}
 const page=el('cc166-content');page.dataset.cc316StreamOperations=String(view==='stream-operations'||view==='business:STREAM_BULLS');page.dataset.sb389Role=data.admin?'admin':data.super?'super':access('STREAM_BULLS').ok?'reseller':'affiliate';page.dataset.sb389Verified=String(verified);page.replaceChildren();
 // Animate a deliberate route change only. A background refresh never animates the workspace.
 if(changedScreen&&startAtTop&&!app.hidden&&page.animate&&!document.documentElement.hasAttribute('data-cc-still')&&matchMedia('(prefers-reduced-motion: no-preference)').matches){
  page.animate([{opacity:.68},{opacity:1}],{duration:185,easing:'ease-out'});
 }
 if(['recharges','recharge-mail'].includes(view)){if(typeof window.cc321Render==='function')window.cc321Render(page,view,moduleContext());else page.append(make('p','cc166-note','Preparando recargas…'));savePanelState();return;}
 if(['finance','referrals'].includes(view)){if(typeof window.cc320Render==='function')window.cc320Render(page,view,moduleContext());else page.append(make('p','cc166-note','Preparando finanzas…'));savePanelState();return;}
 if(['codes','delivery','mailboxes','delivery-requests','delivery-admin'].includes(view)){
  if(typeof window.cc318Render==='function')window.cc318Render(page,view,moduleContext());
  else page.append(make('p','cc166-note','Preparando consulta de entregas…'));savePanelState();return;
 }
 // Cuatro negocios, un selector: visible únicamente al gestionar negocios.
 if(view==='businesses'||view.startsWith('business:'))businessTabs(page);
 if(view.startsWith('business:')){businessPage(page,view.slice('business:'.length));return;}
 switch(view){
 case 'categories':if(catalogControl&&verified&&data.admin)manageCategories(page);break;
 case 'book':
  if(catalogControl&&verified&&data.admin){
   const host=make('section','cc487-inbox');page.append(host);
   if(window.cc487BookAdmin)void window.cc487BookAdmin(host,api);
   else host.textContent='No cargó la bandeja. Vuelve a abrir el panel.';
  }
  break;
 case 'listings':if(catalogControl&&verified&&data.admin)controlListings(page);break;
 case 'stream-operations':streamOperations(page);break;
 case 'external':if(verified)externalControl(page);else title(page,'Cuentas externas','Verificando tu acceso…');break;
 case 'home':overview(page);break;
 case 'attention':data.admin?adminAttention(page):overview(page);break;
 case 'approvals':data.admin?adminApprovals(page):overview(page);break;
 case 'bonuses':data.admin?adminBonuses(page):overview(page);break;
 case 'shop':shop(page);break;
 case 'wallet':wallet(page);break;
 case 'businesses':
  if(catalogControl&&data.admin){
   title(page,'Plataformas','Selecciona el negocio que quieres supervisar.');
   const platforms=make('div','cc176-attention-grid');
   for(const [code] of services){
    const item=card(serviceName(code),'');
    item.append(button('Supervisar '+serviceName(code),()=>nav('business:'+code),'cc166-primary'));
    platforms.append(item);
   }
   page.append(platforms);
  }else memberships(page);
  break;
 case 'courtesy':
  if(!data.admin||!window.cc409Courtesy){overview(page);break;}
  title(page,'Cortesía por negocio','Decide quién puede operar gratis. STREAM BULL’S conserva su plan de pago.');
  page.append(button('Buscar un cliente',()=>nav('admin'),'cc166-secondary'));
  window.cc409Courtesy.mount(page,{api});
  break;
 case 'movements':movements(page);break;
 case 'orders':orders(page);break;
 case 'supplier-onboarding':
  if(canSetSupplier)supplierOnboarding(page,supplierDraft);
  else overview(page);
  break;
 case 'publish':data.super&&!data.admin?publish(page):streamContext?streamOperations(page):overview(page);break;
 case 'sales':sales(page);break;
 case 'admin':admin(page);break;
 case 'profile':profile(page);break;
 case 'support':{
  const panel=make('section','cc458-support-entry');
  title(panel,'Soporte humano',data.admin?'Revisa y responde las consultas de los usuarios.':'Consulta tus solicitudes y las respuestas del equipo de soporte.');
  const action=button(data.admin?'Abrir bandeja de soporte':'Mis consultas',()=>window.cc398Support?.open(),'cc166-primary cc-ui-icon-label');
  const icon=window.CCIcons?.node('chat');
  if(icon)action.prepend(icon);
  panel.append(action);
  page.append(panel);
  break;
 }
 default:other(page);
 }
 restoreAdminReviewDrafts(rechargeDrafts);
 restoreAdminGrantDraft(grantDraft);
 restoreAdminBonusDraft(bonusDraft);syncAdminFormButtons();
 if(publishDraft&&el('cc166-publish-form')){el('cc166-publish-form').replaceWith(publishDraft);const composer=publishDraft.closest('.sb389-composer');if(composer&&(publishing||publishDraft.elements.namedItem('title')?.value))composer.open=true;}
 syncSellerButtons();
 savePanelState();
}
async function read(path,required=false){try{const r=await api(path);if(!Array.isArray(r))throw Error('Respuesta inválida');return r;}catch(e){if(required)throw e;return[];}}
async function readOrders(){
 const rows=await api('rpc/cc_portal_my_stream_orders','POST',{p_limit:100});
 if(!Array.isArray(rows))throw Error('Pedidos no disponibles');
 if(!rows.length)return [];
 const [codes,details,holds,prepared]=await Promise.all([
  api('rpc/cc_stream_my_order_codes','POST',{}).catch(()=>[]),
  rows.some(o=>o.buyer_id===user)?buyerCards():[],
  rows.some(o=>o.buyer_id===user)?api('rpc/cc_support_service','POST',{p_action:'orders',p_data:{}}).catch(()=>[]):[],
  catalogControl&&!session()?.isAdmin&&rows.some(o=>o.seller_id===user)?accessCall('sales').catch(()=>[]):[]
 ]);
 const cases=new Map((Array.isArray(holds)?holds:[]).map(h=>[h.order_id,h]));
 const numbers=new Map((Array.isArray(codes)?codes:[]).map(o=>[o.id,o.order_code]));
 const cards=new Map((Array.isArray(details)?details:[]).map(o=>[o.id,o]));
 return rows.map(o=>{
  const result={...o,order_code:numbers.get(o.id)||o.order_code};
  const card=o.buyer_id===user&&cards.get(o.id);
  if(o.seller_id===user)result.prepared=Array.isArray(prepared)&&prepared.includes(o.id);
  if(o.buyer_id===user&&cases.has(o.id))result.support=cases.get(o.id);
  if(card)for(const key of ['service','valid_from','valid_until','access_type','supplier','lifecycle','seller_whatsapp','has_access','has_code','order_code','status']){
   if(card[key]!=null)result[key]=card[key];
  }
  return result;
 });
}
let caseRefresh=0;
document.addEventListener('cc-service-changed',async e=>{
 const id=user,seq=++caseRefresh;
 if(!id||id!==e.detail?.owner||session()?.userId!==id||data.admin)return;
 if(e.detail.outcome==='REFUNDED')void refreshOwnWalletBalance();
 if(!data.orders?.length)return;
 try{
  const latest=await readOrders();
  if(seq!==caseRefresh||id!==user||session()?.userId!==id)return;
  data.orders=latest;
  if(view==='orders')updateOrderBrowser();
  if(view==='shop'&&lastReceipt?.buyer_id===id){
   const next=document.createDocumentFragment();receipt(next);
   el('cc166-content')?.querySelector('.cc-sale-receipt')?.replaceWith(next);
  }
 }catch{/* Keep the current view and draft intact if the network is unavailable. */}
});
async function refreshCreditedWallet(){
 const uid=user,jwt=token,owner=panelSession;
 if(!verified||!uid||!jwt||data.admin)return;
 const fresh=await Promise.allSettled([refreshOwnWalletBalance(),readMoves(true)]);
 if(!verified||user!==uid||token!==jwt||owner!==panelSession||data.admin)return;
 if(fresh[1].status!=='fulfilled'){
  if(view==='wallet'&&!app.hidden)notice('El saldo se acreditó. Actualiza Movimientos para consultar el historial más reciente.');
  return;
 }
 data.moves=fresh[1].value;
 if(view==='wallet'&&!app.hidden&&['movements','summary'].includes(walletTab))render();
}
async function readMoves(strict=false){const unavailable=error=>{if(strict)throw error;return [];};const [old,bonus,reversals]=await Promise.all([api('rpc/cc_my_real_wallet_movements','POST',{p_service:null,p_limit:120}).catch(unavailable),api('rpc/cc_finance_my_movements','POST',{}).catch(unavailable),api('rpc/cc_recharge_my_movements','POST',{}).catch(unavailable)]);return [...(Array.isArray(old)?old:[]),...(Array.isArray(bonus)?bonus:[]),...(Array.isArray(reversals)?reversals:[])].sort((a,b)=>Date.parse(b.occurred_at)-Date.parse(a.occurred_at)).slice(0,200);}
async function readOwnPriceDetails(){try{const r=await api('rpc/cc_portal_my_stream_prices','POST',{});return Array.isArray(r)?r:[];}catch(_){return[];}}
async function readBusinessAccess(){
 const result=await api('rpc/cc_portal_my_business_access_v316','POST',{});
 // Compatibilidad con fixtures y respuestas anteriores; producción entrega cuatro entradas verificadas.
 if(Array.isArray(result)&&!result.length)return null;
 const rows=result?.business_access;
 if(!Array.isArray(rows)||rows.length!==4||!services.every(([code])=>rows.filter(x=>x.service===code).length===1))throw Error('Vigencias por negocio no disponibles');
 return rows;
}
function permissionKey(){
 return JSON.stringify([data.admin,data.super,data.superPermission,data.reseller,
  ...services.map(([code])=>access(code).ok)]);
}
function retryVerification(){
 clearTimeout(retryTimer);
 retryTimer=setTimeout(()=>{
  retryTimer=null;
  if(!document.hidden&&!busy&&user&&!verified)void load({background:permissions!==null});
 },30000);
}
async function load({background=false}={}){
 if(!user||busy||!window.cc80?.api)return;
 clearTimeout(retryTimer);retryTimer=null;lastCheck=Date.now();
 busy=true;const id=user,jwt=token,n=++serial;const idp=enc(id);
 try{
  const [admins,members,subs,businesses,real,bonus,ma,mc,cy,moves,superRoles,products,priceDetails,shopOrders,plans,details,accesses,financeRates,financeWallet]=await Promise.all([
   read('cc_admins?select=user_id&user_id=eq.'+idp+'&limit=1',true),
   read('cc_memberships?select=id,role,status,business_id&user_id=eq.'+idp,true),
   read('cc_subscriptions?select=membership_id,status,start_at,end_at&order=end_at.desc&limit=150',true),
   read('cc_businesses?select=id,code,display_name',true),
   read('cc_real_service_wallets?select=service,balance_pen&user_id=eq.'+idp,true),
   read('cc_cobra_welcome_bonus_wallets?select=balance_pen&user_id=eq.'+idp+'&limit=1'),
   read('ma_accounts?select=subscription_until,suspended,bonus_pen&user_id=eq.'+idp+'&limit=1'),
   read('mc_accounts?select=subscription_until,suspended,bonus_pen&user_id=eq.'+idp+'&limit=1'),
   read('cc_cobra_real_access_periods?select=status,period_end&user_id=eq.'+idp+'&order=period_end.desc&limit=20'),
   readMoves(),
   read('cc_portal_super_resellers?select=enabled,user_id,admin_percent&user_id=eq.'+idp+'&limit=1',true),
   read('cc_portal_stream_products?select=id,seller_id,service,title,description,duration_days,price_pen,stock,status,flyer_path&order=created_at.desc,id.desc&limit=100',true),
   readOwnPriceDetails(),
   readOrders(),
   read('cc_plans?select=business_id,code,price_pen,is_active&code=eq.STREAM_365&is_active=eq.true'),
   read('cc_user_details?select=full_name,phone_e164,region,province,district&user_id=eq.'+idp+'&limit=1'),
   readBusinessAccess(),
   api('rpc/cc_finance_rates','POST',{}).catch(()=>null),
   api('rpc/cc_finance_wallet','POST',{})
  ]);
  if(!active(id,jwt,n))return;
  const hasSub=m=>subs.some(sub=>sub.membership_id===m.id&&sub.status==='ACTIVE'&&
   Date.parse(sub.start_at||0)<=Date.now()&&Date.parse(sub.end_at)>Date.now());
  const streamId=businesses.find(x=>x.code==='STREAM_BULLS')?.id;
  const activeStream=members.some(m=>m.business_id===streamId&&m.status==='ACTIVE'&&
    m.role==='SUPER_RESELLER'&&hasSub(m));
  const currentRoleReseller=members.some(m=>m.status==='ACTIVE'&&
     (m.role==='RESELLER'||m.role==='SUPER_RESELLER')&&hasSub(m))||
    (mc[0]?.subscription_until&&!mc[0]?.suspended&&Date.parse(mc[0].subscription_until)>Date.now())||
    (ma[0]?.subscription_until&&!ma[0]?.suspended&&Date.parse(ma[0].subscription_until)>Date.now())||
    cy.some(x=>x.status==='ACTIVE'&&Date.parse(x.period_end)>Date.now());
  const wasAdmin=data.admin;
  const superEligible=!!superRoles[0]?.enabled&&activeStream&&(!accesses||accesses.some(x=>x.service==='STREAM_BULLS'&&businessLive(x)));
  const isAdmin=admins.some(x=>x.user_id===id);
  const superPermission=!!superRoles[0]?.enabled;
  const supplierAtStart=data.supplierProfile;
  const [ownProducts,supplierProfile]=await Promise.all([
   superEligible&&!isAdmin?read('cc_portal_stream_products?select=id,seller_id,service,title,description,duration_days,price_pen,stock,status,flyer_path&seller_id=eq.'+idp+'&order=created_at.desc&limit=100',true):[],
   superPermission&&!isAdmin?api('rpc/cc424_supplier_profile','POST',{}).catch(()=>undefined):undefined
  ]);
  if(!active(id,jwt,n))return;
  if(!data.superPermission&&superPermission)supplierWelcomeShown=false;
  data={
   ownProducts,
   admin:isAdmin,
   super:superEligible,
   superPermission,supplierProfile:supplierAtStart!==data.supplierProfile?data.supplierProfile:supplierProfile,
   reseller:accesses?accesses.some(businessLive):!!currentRoleReseller,accesses,
   members,subs,businesses,real,financeRates:Array.isArray(financeRates)?financeRates:null,financeWallet,
   mc:mc[0]||null,ma:ma[0]||null,cy,moves,products,priceDetails,orders:shopOrders,
   requests:data.requests,
   plan:plans.find(p=>p.business_id===streamId)||null,
   profile:details[0]||null,
   bonuses:[
    {label:'Bono COBRA YA',amount:Number(bonus[0]?.balance_pen||0)},
    {label:'Bono MI COCHERA',amount:Number(mc[0]?.bonus_pen||0)},
    {label:'Bono MI ALQUILER',amount:Number(ma[0]?.bonus_pen||0)}
   ].filter(x=>Number.isFinite(x.amount)&&x.amount>0)
  };
  const prior=permissions;
  permissions=permissionKey();
  verified=true;
  window.cc326Wallet?.accept({userId:id,jwt,wallet:financeWallet});
  if(background&&!data.admin)updateBalanceLabels(financeWallet);
  if(!data.admin)window.CartanApp?.observe(id,shopOrders,moves);
  if(!data.admin&&ownPendingState==='idle')void loadOwnPendingRequest(false,true);
  if(data.profile?.full_name&&session()?.userId===id){session().displayName=data.profile.full_name;window.cc95RenderUser?.();}
  const page=el('cc166-content');
  const external=view==='external'&&page?.querySelector('.cc430-external');
  // A change to a separate business subscription does not replace this account list.
  if(background&&!catalogControl&&external&&wasAdmin===data.admin){
   if(prior!==permissions)renderNav();
   if(!app.hidden)external.dispatchEvent(new Event('cc-background-check'));
  }else if(!background||prior===null||prior!==permissions||page?.dataset.sb389Verified==='false'){
   render(background&&prior!==null&&prior!==permissions);
  }else if(background&&!app.hidden&&['sales','orders'].includes(view)){
   updateOrderBrowser();
  }
 }catch(e){
  if(!active(id,jwt,n))return;
  verified=false;
  // Don't turn an observer-triggered network error into an endless request/render loop.
  retryVerification();
  if(!background||permissions===null){
   render();notice('No fue posible verificar los datos reales. Compras y activaciones permanecerán bloqueadas hasta actualizar.');
  }
 }
 finally{if(user===id&&token===jwt)busy=false;}
}
function sync(){
 const s=session();
 if(!s?.jwt||!s.userId){if(app||user)reset();return;}
 if(s.userId===user&&panelSession===s){
  if(s.jwt===token){
   if(!verified&&!busy&&!retryTimer&&window.cc80?.api)void load({background:permissions!==null});
   return;
  }
  // Supabase rotated the credential on this same authenticated session.
  // Reject late responses, but keep the mounted UI and the user's draft.
  if(supplierEditorSession===token)supplierEditorSession=s.jwt;
  token=s.jwt;serial++;busy=false;
  void load({background:permissions!==null});return;
 }
 const sameUser=s.userId===user,previouslyHidden=app?.hidden===true;
 const previous=catalogControl?null:restorePanelState(s.userId);
 reset();user=s.userId;token=s.jwt;panelSession=s;shell();
 if(previous){view=previous.view;walletTab=previous.walletTab;streamContext=!!previous.stream;navigationHistory=previous.history;app.hidden=!previous.open;}
 else app.hidden=!!(sameUser&&previouslyHidden);
 if(['cobra','cochera','alquiler'].includes(document.documentElement.dataset.ccActiveModule))app.hidden=true; // Keep an active business above a slow portal load.
 render();void load();
}
function init(){
 window.ccOpenQuickNav=quickNav;
 // Use each business's normal search handler so that clearing also resets its results.
 document.addEventListener('click',event=>{
  const clear=event.target.closest?.('.cc-wipe');
  if(!clear)return;
  const field=clear.parentElement.querySelector('input[type=search]');
  if(!field||field.disabled)return;
  field.value='';field.dispatchEvent(new Event('input',{bubbles:true}));field.focus({preventScroll:true});
 });
 document.addEventListener('keydown',jumpToSection);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&streamContext&&app?.classList.contains('sb389-menu-open')){closePanelMenu();app.querySelector('[data-sb389-menu]')?.focus();}});
 matchMedia('(max-width:850px)').addEventListener('change',()=>{if(streamContext){closePanelMenu();app?.querySelector('.cc166-sidebar')?.toggleAttribute('inert',matchMedia('(max-width:850px)').matches);}});
 sync();let queued=false;
 new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;sync();});})
 .observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['style','hidden']});
 document.addEventListener('click',e=>{if(e.target.closest?.('#cc54logout'))reset();},true);
 document.addEventListener('cc192-session-ready',()=>{sync();if(window.cc318CodeIntent&&app){window.cc318CodeIntent=false;app.hidden=false;nav('codes');}});
 document.addEventListener('cc321-ready',()=>{if(['recharges','recharge-mail'].includes(view)||view==='wallet'&&['manual','automatic'].includes(walletTab))render();});
 document.addEventListener('cc320-ready',()=>{if(['finance','referrals'].includes(view))render();});
 document.addEventListener('cc318-ready',()=>{if(window.cc318CodeIntent&&app){window.cc318CodeIntent=false;app.hidden=false;nav('codes');}else if(['codes','delivery','mailboxes','delivery-requests','delivery-admin'].includes(view))render();});
 document.addEventListener('cc192-session-refreshed',()=>sync());
 document.addEventListener('cc192-session-ended',()=>reset());
 window.addEventListener('pagehide',()=>savePanelState());
 window.addEventListener('online',()=>{
  sync();
  if(user&&!busy&&!verified)void load({background:permissions!==null});
  else if(user&&verified&&view==='external'&&!app?.hidden)
   el('cc166-content')?.querySelector('.cc430-external')?.dispatchEvent(new Event('cc-background-check'));
 });
 window.addEventListener('focus',()=>{
  sync();
  if(user&&!busy&&(!verified||Date.now()-lastCheck>=30000))void load({background:permissions!==null});
  if(user&&verified&&data.admin)void loadAdminRecharges(true,true);
  else if(user&&verified&&view==='wallet'&&walletTab==='manual')void loadOwnPendingRequest(true,true);
 });
 // Lectura periódica: solicitud del cliente -> ADMIN; aprobación -> cliente.
 // Nunca acredita dinero al crear una solicitud, solo notifica cambios.
 if(!autoRefreshTimer)autoRefreshTimer=window.setInterval(()=>{
  if(document.hidden||!app||app.hidden||!user||!verified||!session()?.jwt)return;
  if(data.admin){
   // ADMIN conoce nuevas solicitudes aun desde otros apartados del panel.
   void loadAdminRecharges(true,true);
  }else{
   if(view==='orders'||view==='shop')void checkPendingOrders();
   if(ownPendingState==='ready'||(view==='wallet'&&walletTab==='manual'))
    void loadOwnPendingRequest(true,true);
   if(view==='home'||(view==='wallet'&&walletTab==='summary'))
    void refreshOwnWalletBalance();
  }
 },12000);
 window.cc318OpenCode=(code,service)=>{
  sync();if(!session()?.jwt||!app){window.cc318CodeIntent=true;window.cc77Auth?.(false);return;}
  app.hidden=false;window.cc318PrefillCode?.(code,service);nav('codes');
 };
 if(window.cc318CodeIntent&&app){window.cc318CodeIntent=false;app.hidden=false;nav('codes');}
 window.cc166OpenPanel=()=>{
  sync();
  if(app){
   app.hidden=false;render();
   if(data.admin)void loadAdminRecharges(true,true);
   else if(view==='wallet'&&walletTab==='manual')void loadOwnPendingRequest(true,true);
  }
 };
 window.cc166ReturnToBusinesses=()=>{
  sync();if(!session()?.jwt||!app)return;
  moduleReturn=null;navigationHistory=[];streamContext=false;view='businesses';app.hidden=false;render(true);
 };
 window.cc166OpenAdminBonuses=()=>{
  sync();if(!verified||!data.admin||!app)return;
  app.hidden=false;nav('bonuses');
 };
 window.cc166CloseToHome=closeToHome;
 window.cc166OpenWallet=(tab='summary',back=null)=>{
  sync();if(!session()?.jwt||!app){window.cc77Auth?.(false);return;}
  const legacy=el('cc80wallet');if(legacy){legacy.hidden=true;legacy.style.display='none';}
  const fromModule=moduleEntry(back);
  app.hidden=false;finance(['manual','automatic'].includes(tab)?(data.admin?'recharges':tab):tab==='movements'?'movements':'summary',{fromModule});
 };
 window.cc166OpenBusiness=code=>{
  sync();
  if(!session()?.jwt||!app){window.cc77Auth?.(false);return;}
  if(!['COBRA_YA','MI_COCHERA','MI_ALQUILER'].includes(code))return;
  app.hidden=false;
  nav('business:'+code);
  // Reutilizar el cobro validado del panel: nunca cobrar ni abrir pago si está vigente.
  if(verified&&!data.admin&&!access(code).ok)openBusinessActivationModal(code,false);
  // Si los saldos aún se están verificando, el panel conserva el botón de activación.
};
 window.cc337GateBusinessEntry=async(code,openOriginal)=>{
  sync();
  if(!['COBRA_YA','MI_COCHERA','MI_ALQUILER'].includes(code))return;
  if(!session()?.jwt||!app){window.cc77Auth?.(false);return;}
  const owner=user,jwt=token;
  if(!verified||(!data.admin&&(complimentaryBusiness(code)||!access(code).ok))){
   if(!busy)await load();
   // Nunca abrir el módulo mientras no esté verificada la vigencia.
   if(!verified||owner!==user||jwt!==token){app.hidden=false;nav('business:'+code);return;}
  }
  if(data.admin||access(code).ok){
   if(typeof openOriginal==='function')openOriginal();
   return;
  }
  // No navegar al panel bloqueado: abrir el mismo diálogo sobre la portada.
  openBusinessActivationModal(code,false);
 };
 window.cc166OpenStreamMembership=()=>{
  if(typeof window.cc326OpenStreamActivation==='function'){void window.cc326OpenStreamActivation();return;}
  sync();
  if(!session()?.jwt||!app){window.cc77Auth?.(false);return;}
  app.hidden=false;
  view='business:STREAM_BULLS';
  render();
 };
 window.cc166StreamActivationContext=()=>({userId:user,jwt:token,verified,admin:data.admin,active:access('STREAM_BULLS').ok,pendingRecharge:ownPending?.status==='PENDING'});
 window.cc166ActivateStreamFromDialog=async({expected,userId,jwt})=>{
  sync();if(session()?.userId!==userId||session()?.jwt!==jwt)throw Error('Tu sesión cambió. Vuelve a ingresar.');
  if(busy||businessActivationPending)throw Error('Estamos verificando una operación. Espera unos segundos antes de continuar.');
  await load();
  if(session()?.userId!==userId||session()?.jwt!==jwt||!verified)throw Error('No se pudo verificar tu cuenta. Actualiza antes de activar.');
  if(data.admin)throw Error('La cuenta administradora no necesita esta activación.');
  const rate=data.financeRates?.find(r=>r.service==='STREAM_BULLS');
  if(!rate||Number(rate.amount_pen)!==Number(expected))throw Error('La tarifa cambió. Vuelve a verificar los datos antes de pagar.');
  const result=await activateBusiness('STREAM_BULLS',null,'ACTIVATE');
  return result;
 };
 window.cc166RefreshPanel=()=>{
  if(!busy)void load();
  if(data.admin)void loadAdminRecharges(true,true);
  else if(view==='wallet'&&walletTab==='manual')void loadOwnPendingRequest(true,true);
 };
 window.cc166PurchaseProductFromCatalog=purchaseFromPublicCatalog;
 window.cc166OpenProfile=(back=null)=>{
  sync();
  if(!session()?.jwt||!app){window.cc77Auth?.(false);return;}
  const fromModule=moduleEntry(back);
  app.hidden=false;nav('profile',{fromModule});
 };

}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
else init();
})();
