/* CLAN CARTAN V484 / MI COCHERA: modulo multiempresa protegido en Supabase.
 No intenta cobrar pagos comerciales ni transferir bonos. */
(function(){
"use strict";
if(window.mc373Loaded)return;window.mc373Loaded=true;
const $=id=>document.getElementById(id),ses=()=>window.CC_V53_SESSION;
// Renewal mutates jwt on the same login. A new login always has a new owner.
const sameLogin=(login,uid)=>ses()===login&&!!login?.jwt&&login.userId===uid;
const esc=x=>String(x??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const num=x=>Number(x||0);
const currencyLocales={PEN:"es-PE",USD:"en-US",EUR:"es-ES",COP:"es-CO",MXN:"es-MX",ARS:"es-AR",CLP:"es-CL",BOB:"es-BO",BRL:"pt-BR",UYU:"es-UY",PYG:"es-PY",CRC:"es-CR",DOP:"es-DO",CAD:"en-CA",GBP:"en-GB",GTQ:"es-GT",VES:"es-VE"};
const currency=(v,c)=>{try{return new Intl.NumberFormat(currencyLocales[c]||"es-PE",{style:"currency",currency:c||"PEN",minimumFractionDigits:2,maximumFractionDigits:2}).format(num(v));}catch(_){return (c||"PEN")+" "+num(v).toFixed(2);}};
const countryMeta={PE:["🇵🇪","Perú","PEN"],US:["🇺🇸","Estados Unidos","USD"],ES:["🇪🇸","España","EUR"],AT:["🇦🇹","Austria","EUR"],BE:["🇧🇪","Bélgica","EUR"],CY:["🇨🇾","Chipre","EUR"],DE:["🇩🇪","Alemania","EUR"],EE:["🇪🇪","Estonia","EUR"],FI:["🇫🇮","Finlandia","EUR"],FR:["🇫🇷","Francia","EUR"],GR:["🇬🇷","Grecia","EUR"],HR:["🇭🇷","Croacia","EUR"],IE:["🇮🇪","Irlanda","EUR"],IT:["🇮🇹","Italia","EUR"],LT:["🇱🇹","Lituania","EUR"],LU:["🇱🇺","Luxemburgo","EUR"],LV:["🇱🇻","Letonia","EUR"],MT:["🇲🇹","Malta","EUR"],NL:["🇳🇱","Países Bajos","EUR"],PT:["🇵🇹","Portugal","EUR"],SI:["🇸🇮","Eslovenia","EUR"],SK:["🇸🇰","Eslovaquia","EUR"],CO:["🇨🇴","Colombia","COP"],MX:["🇲🇽","México","MXN"],AR:["🇦🇷","Argentina","ARS"],CL:["🇨🇱","Chile","CLP"],BO:["🇧🇴","Bolivia","BOB"],BR:["🇧🇷","Brasil","BRL"],UY:["🇺🇾","Uruguay","UYU"],PY:["🇵🇾","Paraguay","PYG"],CR:["🇨🇷","Costa Rica","CRC"],DO:["🇩🇴","República Dominicana","DOP"],CA:["🇨🇦","Canadá","CAD"],GB:["🇬🇧","Reino Unido","GBP"],GT:["🇬🇹","Guatemala","GTQ"],VE:["🇻🇪","Venezuela","VES"]};
const api=(p,b)=>window.cc80.api(p,"POST",b||{});
let account=null,carts=[],moves=[],people=[],accounts=[],walletAvailable=null,busy=false,filter="",cartState="ALL",ownerId=null,loadSequence=0,selectedCartId=null;
const normalize=value=>String(value||" ").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
function note(msg){
 const el=$('mc158dialogStatus')||$('mc158notice');if(!el)return;
 el.textContent=msg;
 if(el.id==='mc158dialogStatus')el.scrollIntoView({block:'nearest'});
}
function announce(msg){
 const status=$('mc158notice');if(!status)return;
 status.textContent=msg;
 setTimeout(()=>{if(status.isConnected&&status.textContent===msg)status.textContent='';},5100);
}
function active(){
 return ses()?.isAdmin||account&&!account.suspended&&(
  Date.parse(account.subscription_until)>Date.now()||
  account.courtesy?.active&&(account.courtesy.ends_at===null||Date.parse(account.courtesy.ends_at)>Date.now())
 );
}
async function open(){
 if(!ses()?.jwt){if(typeof window.cc77Auth==="function")window.cc77Auth(false);return;}
 const r=host();r.style.display="block";
 clearTimeout(searchTimer);
 $('mc158search').disabled=true;
 document.documentElement.dataset.ccActiveModule="cochera";const portal=$("cc166-panel");if(portal)portal.hidden=true;if($("cc77home"))$("cc77home").style.display="none";
 $("mc158body").innerHTML='<section class="mc395-loading" role="status"><p>Cargando tu cochera…</p><span aria-hidden="true"></span><span aria-hidden="true"></span></section>';
 const actor=ses()?.userId,login=ses(),expected=loadSequence+1;
 try{await load();}catch(e){if(!sameLogin(login,actor)||loadSequence!==expected)return;$("mc158body").innerHTML='<section class="mc158box"><h3>No se pudo abrir MI COCHERA</h3><p id="mc158notice" role="alert">'+esc(String(e.message||e))+'</p><button type="button" data-action="reload">Reintentar</button></section>';}
}
async function load(syncRents=true){
 const session=ses(),id=session?.userId,jwt=session?.jwt,seq=++loadSequence;
 const current=()=>sameLogin(session,id)&&loadSequence===seq;
 if(!id||!jwt)return;
 await window.ccLoadBusinessCurrency?.();
 if(!current())return;
 if(ownerId!==id){$('mc158body').classList.remove('mc483-searching');clearDialogs();sectionHistory.length=0;ownerId=id;account=null;carts=[];moves=[];people=[];walletAvailable=null;filter='';cartState='ALL';selectedCartId=null;accounts=[];selectedData=null;listPage=0;section='home';workspaceSummary=[];summaryCurrency='';if($('mc158search'))$('mc158search').value='';}
 if(session.isAdmin){account=null;return await loadAdmin(current);}
 const rows=await api('rpc/mc_ensure_account');if(!current())return;
 account=Array.isArray(rows)?rows[0]:rows;if(!account)throw Error('Sin cuenta.');
 const uid=encodeURIComponent(id);
 const detail=await window.cc80.api('mc_accounts?select=country&user_id=eq.'+uid);if(!current())return;
 account.country=detail?.[0]?.country||'PE';
 if(!account.suspended&&!(Date.parse(account.subscription_until)>Date.now())){
  const courtesy=await window.cc80.api('rpc/cc409_my_courtesy?p_service=MI_COCHERA','GET').catch(()=>null);
  if(!current())return;
  account.courtesy=courtesy;
 }
 const wallet=await api('rpc/cc_finance_wallet');if(!current())return;
 if(wallet?.available_pen==null||!Number.isFinite(Number(wallet.available_pen)))throw Error('No se pudo verificar tu saldo disponible. Actualiza para continuar.');
 walletAvailable=Number(wallet.available_pen);window.cc326Wallet?.accept({userId:id,jwt,wallet});void refreshHomeWallet();
 if(!active()){showLocked();return;}
 if(syncRents)await api('rpc/mc_sync_rents');if(!current())return;
 await readPage(current);
}
async function readPage(current){
 const size=pageSize();
 const request={p_query:filter,p_state:section==='retired_due'?'RETIRED':cartState,p_due:section==='collections'||section==='retired_due',p_limit:size,p_offset:listPage*size,p_cart:selectedCartId};
 const data=await api('rpc/mc373_workspace',request);
 if(!current())return;
 if(!Array.isArray(data?.rows)||!Array.isArray(data.summary))throw Error('No se pudieron verificar los datos del panel. Actualiza para reintentar.');
 // The last unpaid cart may have left this page after a payment or retirement.
 const last=Math.max(0,Math.ceil(data.total/size)-1);
 if(listPage>last&&!data.rows.length){listPage=last;return readPage(current);}
 carts=data.rows;selectedData=data.selected;selectedCartId=selectedData?.id||null;serverTotal=data.total;allCartCount=data.cart_count;workspaceSummary=data.summary;
 people=[...new Map([...carts,selectedData].filter(Boolean).flatMap(c=>[c.owner,c.worker]).filter(p=>p?.id).map(p=>[p.id,p])).values()];renderList();
}

function titleBar(title,subtitle,options=''){
 return '<div class="mc158panel-title mc483-mast"><div class="mc406-heading"><div><h2>'+esc(title)+'</h2><small>'+esc(subtitle)+'</small></div><i class="mc483-art" aria-hidden="true"></i><button type="button" data-action="reload" class="mc395-refresh" aria-label="Actualizar MI COCHERA" title="Actualizar datos">'+icon('refresh')+'<span>Actualizar</span></button></div><div class="mc395-toolbar">'+(options?'<label class="mc373-unit"><span>Moneda</span><select id="mc373unit" aria-label="Moneda del resumen">'+options+'</select></label>':'')+'</div></div>';
}
function showLocked(){clearDialogs();let el=$("mc158body");syncHeader();el.innerHTML='<section class="mc158box"><h3>Acceso a MI COCHERA</h3><p>Mientras la mensualidad esté vencida, tus carritos, cobros y deudas permanecen guardados y protegidos.</p><p>Activa la membresía desde Negocios con saldo real verificado, o utiliza un bono de activación autorizado.</p><button type="button" data-action="activation">Pagar para activar</button><button type="button" data-action="bonus" '+(num(account.bonus_pen)<15||account.suspended?"disabled":"")+'>Activar 30 días con S/ 15 de bono</button><p id="mc158notice" role="status"></p></section>';}
async function loadAdmin(current=()=>true){
 const [accountRows,clanUsers]=await Promise.all([
  window.cc80.api("mc_accounts?select=user_id,invite_code,currency,subscription_until,bonus_pen,suspended&order=created_at.desc&limit=300"),
  window.cc80.api("rpc/cc_admin_users_compact_v1","POST",{}).catch(()=>[])
 ]);
 if(!current())return;
 const names=new Map((Array.isArray(clanUsers)?clanUsers:[]).map(u=>[u.id,u.code]));
 accounts=accountRows.map(a=>({...a,invite_code:names.get(a.user_id)||'CLAN pendiente'}));
 syncHeader();
 $('mc158body').innerHTML='<main class="mc483-admin">'+titleBar('Mi cochera','Administración')+
  '<section class="mc158panel"><div class="mc483-sales-title"><h3>Resellers <span id="mc158count"></span></h3>'+
  '<button type="button" data-action="bonuses">Gestionar bonos</button></div>'+
  '<p id="mc158notice" role="status"></p><div class="mc483-accounts"></div></section></main>';
 renderAccounts();
}
function renderAccounts(){
 const host=$('mc158body').querySelector('.mc483-accounts');if(!host)return;
 const query=normalize($('mc158search').value);
 const rows=accounts.filter(a=>normalize([a.invite_code,a.user_id,a.currency].join(' ')).includes(query));
 $('mc158count').textContent=String(rows.length);
 host.innerHTML=rows.map(a=>{
  const until=a.subscription_until?new Date(a.subscription_until).toLocaleDateString('es-PE',{timeZone:'America/Lima'}):'Sin fecha';
  return '<article><div><strong>'+esc(a.invite_code)+'</strong><small>'+esc(a.user_id.slice(0,8))+'… · '+esc(a.currency)+'</small></div>'+
   '<div><small>Bono</small><strong>'+currency(a.bonus_pen,'PEN')+'</strong></div>'+
   '<span>'+(a.suspended?'Cuenta suspendida':'Suscripción · '+esc(until))+'</span></article>';
 }).join('')||'<p class="mc158empty">'+(query?'Sin coincidencias.':'Sin cuentas registradas.')+'</p>';
}
function currencyCountryChanged(event){
 const select=event.target.closest('#mc158config select[name="country"]');
 if(!select)return;
 const code=select.selectedOptions[0]?.dataset.currency||"PEN";
 const hidden=select.form?.elements.namedItem("currency");
 const preview=$("mc158currencyPreview");
 if(hidden)hidden.value=code;
 if(preview)preview.textContent=code;
}
function person(id){return people.find(p=>p.id===id)||{};}
const icons={menu:'M4 6h16M4 12h16M4 18h16',back:'m11 5-7 7 7 7M4 12h17',search:'m21 21-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',home:'m3 10 9-8 9 8M5 9v12h5v-7h4v7h5V9',cart:'M2 4h3l3 12h11l3-8H6M9 20h1M18 20h1',pay:'M2 18h5l4 3 9-6c2-2-1-4-3-2l-5 2M7 18v-6h5c3 0 3 4 0 4H9M13 2l7 3v5l-7 3-5-3V5l5-3Z',sales:'M3 7h18v14H3V7ZM3 7l3-5h12l3 5M9 11h6',report:'M3 21h18M6 18v-5M12 18V9M18 18V4',settings:'M9 3h6l1 3 3 1 2 5-2 4-3 1-1 4H9l-1-4-3-1-2-4 2-5 3-1 1-3ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',user:'M20 21a8 8 0 0 0-16 0M17 7a5 5 0 1 1-10 0 5 5 0 0 1 10 0',wallet:'M3 7h17v14H3V7Zm0 0 13-5 2 5M15 12h7v5h-7v-5Z',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',close:'m5 5 14 14M5 19 19 5',refresh:'M20 7V2l-4 4a8 8 0 1 0 4 8M20 2h-5',chevron:'m6 9 6 6 6-6'};
const icon=name=>window.CCIcons?.svg(({sales:'box',user:'profile'})[name]||name)||'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[name]+'"/></svg>';
const ops=window.mc484Create?.({api,ses,sameLogin,drawer,clearDialogs,currency,esc,icon,note,openCartPicker,announce});
const sections={home:['home','Inicio'],carts:['cart','Carritos'],sales:['sales','Ventas'],collections:['pay','Cobros'],retired_due:['pay','Retirados con deuda'],reports:['report','Reportes'],...(ops?{inventory:['sales','Inventario']}:{}),settings:['settings','Configuración']};
let section='home',listPage=0,serverTotal=0,allCartCount=0,selectedData=null,workspaceSummary=[],summaryCurrency='',searchTimer,historySequence=0;
const sectionHistory=[];
// While typing, narrow the visible rows immediately. Only fetch the authorized page.
async function updateResults(){
 const login=ses(),owner=login?.userId,seq=++loadSequence;
 const current=()=>sameLogin(login,owner)&&owner===ownerId&&seq===loadSequence;
 if(!current()||login.isAdmin)return;
 const list=$('mc158rows');
 list?.setAttribute('aria-busy','true');
 try{
  if(!active())return await load(false);
  await readPage(current);
 }catch(error){
  if(current()){
   if(list)list.innerHTML='<tr><td colspan="6" class="mc158empty">No se pudo actualizar la lista. <button type="button" data-action="reload">Reintentar</button></td></tr>';
   if($('mc158count'))$('mc158count').textContent='';
   $('mc158body').querySelector('.mc373-pages')?.remove();
  }
 }finally{list?.removeAttribute('aria-busy');}
}
function searchCarts(value){
 clearTimeout(searchTimer);loadSequence++;
 const changesSection=!['home','carts','collections','retired_due'].includes(section);
 if(changesSection){rememberSection();section='carts';cartState='ALL';}
 filter=value;listPage=0;
 if(changesSection)renderList();
 if(filter.trim())$('mc158layer').scrollTop=0;
 renderRows(true);
 searchTimer=setTimeout(updateResults,220);
}
function setMenu(open){
 const root=$('mc158layer'),mobile=matchMedia('(max-width:850px)').matches;
 root.classList.toggle('mc373-menu-open',mobile&&open);
 root.querySelector('.mc158sidebar')?.toggleAttribute('inert',mobile&&!open);
 syncHeader();
}
function rememberSection(){
 sectionHistory.push({section,filter,cartState,listPage,selectedCartId});
 if(sectionHistory.length>30)sectionHistory.shift();
}
const pageSize=()=>section==='home'||matchMedia('(max-width:850px)').matches?5:10;
function header(){return '<header class="mc158head"><button type="button" data-action="menu" class="mc373-icon" aria-label="Abrir menú" aria-expanded="false">'+icon('menu')+'</button><img class="mc373-logo" src="/assets/logo-cochera-v304.avif" alt="MI COCHERA · CLAN CARTAN" width="100" height="70"><button type="button" id="mc158close" class="mc373-back" aria-label="Volver a CLAN CARTAN" title="Volver al inicio de CLAN CARTAN">'+icon('back')+'<span>Volver a<br><b>CLAN CARTAN</b></span></button><div role="search" class="mc373-search">'+icon('search')+'<input id="mc158search" type="search" maxlength="120" aria-label="Buscar carrito" placeholder="Carrito, nombre, DNI o celular" autocomplete="off"><button type="button" aria-label="Limpiar búsqueda" class="cc-wipe" aria-controls="mc158search">×</button></div><button type="button" data-action="profile" class="mc373-icon" aria-label="Abrir mi perfil">'+icon('user')+'</button></header>';}
function syncHeader(){
 const menu=$('mc158layer')?.querySelector('[data-action=menu]');
 if(menu){
  menu.hidden=!!ses()?.isAdmin||!active();
 const mobile=matchMedia('(max-width:850px)').matches,expanded=mobile?$('mc158layer').classList.contains('mc373-menu-open'):!$('mc158layer').classList.contains('mc373-collapsed');menu.setAttribute('aria-expanded',String(expanded));menu.setAttribute('aria-label',mobile?(expanded?'Cerrar menú':'Abrir menú'):(expanded?'Contraer menú':'Expandir menú'));}const w=$('mc373walletAmount');if(w)w.textContent=walletAvailable==null?'—':currency(walletAvailable,'PEN');const s=$('mc158search');if(s){
 s.disabled=!active();s.setAttribute('aria-label',ses()?.isAdmin?'Buscar cuenta o código CLAN':'Buscar carrito');s.placeholder=ses()?.isAdmin?'Buscar cuenta o código CLAN…':'Carrito, nombre, DNI o celular';}}
function host(){let root=$('mc158layer');if(root)return root;root=document.createElement('div');root.id='mc158layer';root.className='mc373-layer';root.innerHTML='<div class="mc158wrap">'+header()+'<div id="mc158body" aria-live="polite">Preparando acceso…</div></div>';document.body.append(root);
 $('mc158close').onclick=returnToPublicHome;root.addEventListener('click',click);root.addEventListener('submit',submit);root.addEventListener('click',dniClick);root.addEventListener('change',currencyCountryChanged);
 $('mc158search').oninput=e=>{if(ses()?.isAdmin){renderAccounts();return;}searchCarts(e.target.value);};
 root.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&root.classList.contains('mc373-menu-open')){
   setMenu(false);root.querySelector('.mc158head [data-action=menu]')?.focus();
  }
 });return root;
}
function close(){loadSequence++;clearDialogs();clearTimeout(searchTimer);historySequence++;const root=$('mc158layer');if(root){root.style.display='none';root.classList.remove('mc373-menu-open');root.querySelector('.mc158sidebar')?.setAttribute('inert','');}if(document.documentElement.dataset.ccActiveModule==='cochera')delete document.documentElement.dataset.ccActiveModule;if($('cc77home'))$('cc77home').style.display='block';}
function navHTML(){return '<button type="button" class="mc373-scrim" data-action="menu" aria-label="Cerrar menú"></button><aside class="mc158sidebar" '+(matchMedia('(max-width:850px)').matches&&!$('mc158layer').classList.contains('mc373-menu-open')?'inert':'')+'><nav aria-label="Secciones MI COCHERA">'+Object.entries(sections).map(([key,[img,label]])=>'<button type="button" data-action="nav" data-view="'+key+'" aria-label="'+label+'" title="'+label+'" class="mc158nav-item '+(section===key?'is-current':'')+'" '+(section===key?'aria-current="page"':'')+'>'+icon(img)+'<span>'+label+'</span></button>').join('')+'</nav><small>MI COCHERA · V484</small></aside>';}
function balance(id){const c=Number(selectedData?.id)===Number(id)?selectedData:carts.find(c=>Number(c.id)===Number(id));if(!c||!Number.isFinite(Number(c.balance_local)))throw Error('No se pudo verificar el saldo del carrito. Actualiza antes de registrar un pago.');return Number(c.balance_local);}
function rowMatches(c){const o=person(c.owner_person_id),w=person(c.worker_person_id),text=normalize([c.alias,c.business_type,o.full_name,o.document_number,o.phone,String(o.phone||'').replace(/\D/g,''),w.full_name,w.document_number,w.phone,String(w.phone||'').replace(/\D/g,''),String(c.id),'C-'+String(c.id).padStart(3,'0'),'C'+String(c.id).padStart(3,'0')].join(' '));return (section==='retired_due'?c.state==='RETIRED':cartState==='ALL'||c.state===cartState)&&(!['collections','retired_due'].includes(section)||balance(c.id)>0)&&normalize(filter).split(/\s+/).filter(Boolean).every(term=>text.includes(term));}
function renderRows(preview=false){
 const body=$('mc158rows');if(!body)return;
 const shown=preview?carts.filter(rowMatches):carts;
 const searching=!!filter.trim(),filtered=searching||cartState!=='ALL';
 $('mc158body').classList.toggle('mc483-searching',searching);
 const clear=$('mc483reset');if(clear)clear.hidden=!filtered;
 const pages=$('mc158body').querySelector('.mc373-pages');
 if(pages)pages.hidden=preview;
 body.innerHTML=shown.map(c=>{
  const due=Math.max(0,balance(c.id)),owner=person(c.owner_person_id),retired=c.state==='RETIRED';
  const name=esc(c.alias||owner.full_name||'Carrito'),code='C-'+String(c.id).padStart(3,'0');
  const selected=Number(c.id)===Number(selectedCartId);
  const tone=retired?'retired':due?'due':'active';
  const collect=due?'<button type="button" data-action="collect" data-id="'+c.id+'" aria-label="Cobrar a '+name+'">Cobrar</button>':'';
  return '<tr class="mc483-'+tone+(selected?' is-selected':'')+'" aria-selected="'+selected+'">'+
   '<td data-label="Código">'+code+'</td><td data-label="Carrito"><strong>'+name+'</strong><small>'+esc(c.alias?owner.full_name||c.business_type:c.business_type)+'</small></td>'+
   '<td data-label="Tarifa diaria">'+currency(c.daily_rate,c.currency)+'</td>'+
   '<td data-label="Estado"><span class="mc158status is-'+tone+'">'+(retired?'Retirado':due?'Pendiente':'Al día')+'</span></td>'+
   '<td data-label="Saldo" class="'+(due?'mc158debt':'')+'">'+currency(due,c.currency)+'<small>'+esc(c.currency)+'</small></td>'+
   '<td><div class="mc483-actions"><button type="button" data-action="select-cart" data-cart="'+c.id+'" class="mc158-row-open" aria-label="Ver carrito '+name+'">'+icon('eye')+'<span>Abrir</span></button>'+collect+'</div></td></tr>';
 }).join('')||'<tr><td colspan="6" class="mc158empty">'+(filtered?'No hay carritos que coincidan con estos filtros.':!allCartCount?'Usa Nuevo carrito para registrar el primero.':section==='collections'?'Todos los carritos están al día.':'No hay carritos retirados con deuda.')+'</td></tr>';
 $('mc158count').textContent=preview?'…':String(serverTotal);
 if(!preview)ops?.ages(body,summaryCurrency,carts);
}
function selectedDetail(){
 const c=selectedData;if(!c)return '<div class="mc373-empty">'+icon('cart')+'<h3>Todo sobre tu carrito</h3><p>Abre una ficha para registrar pagos, añadir productos y consultar movimientos.</p></div>';
 const o=person(c.owner_person_id),w=person(c.worker_person_id),due=Math.max(0,balance(c.id));
 const payment='<button class="mc395-pay" type="button" data-action="payment" data-cart="'+c.id+'">'+icon('pay')+'Registrar pago</button>';
 const product='<button type="button" data-action="sale" data-cart="'+c.id+'">'+icon('sales')+'Agregar producto</button>';
 const reactivation='<button type="button" data-action="reactivate" data-cart="'+c.id+'">Reactivar carrito</button>';
 const active=c.state==='ACTIVE';
 const primary=due>0?payment:active?product:reactivation;
 const secondary=due>0?(active?product:reactivation):'';
 const queries='<button type="button" data-action="calendar" data-cart="'+c.id+'">Calendario</button>'+
  '<button type="button" data-action="history" data-cart="'+c.id+'">Historial</button>'+
  '<button type="button" data-action="whatsapp" data-cart="'+c.id+'">WhatsApp</button>';
 return '<div class="mc158detail-head"><div><small>C-'+String(c.id).padStart(3,'0')+' · '+esc(c.business_type)+'</small><h3>'+esc(c.alias||o.full_name||'Carrito')+'</h3></div><span class="mc158status '+(active?'is-active':'is-retired')+'">'+(active?'Activo':'Retirado')+'</span></div><div class="mc158person"><strong>'+esc(o.full_name||'Propietario')+'</strong><small>Propietario'+(o.document_number?' · '+esc(o.document_number):'')+'</small></div>'+(w.id?'<div class="mc158detail-line"><span>Trabajador</span><strong>'+esc(w.full_name)+'</strong></div>':'')+'<div class="mc158detail-line"><span>Tarifa diaria</span><strong>'+currency(c.daily_rate,c.currency)+'</strong></div><div class="mc158detail-line"><span>Alquiler registrado</span><strong data-charge="rent">'+currency(c.rent_total,c.currency)+'</strong></div><div class="mc158detail-line"><span>Productos registrados</span><strong data-charge="sales">'+currency(c.product_total,c.currency)+'</strong></div><div class="mc158detail-debt"><span>Saldo pendiente · '+esc(c.currency)+'</span><strong>'+currency(due,c.currency)+ '</strong></div><div class="mc158detail-actions mc395-primary-actions mc483-main-actions">'+primary+secondary+
 '</div><div class="mc158detail-actions mc483-queries">'+queries+'</div><details class="mc395-more"><summary>Más acciones '+icon('chevron')+'</summary><div class="mc158detail-actions">'+
 '<button type="button" data-action="corrections" data-cart="'+c.id+'">Corregir registros</button>'+
 '<button type="button" data-action="historical" data-cart="'+c.id+'">Fechas y deudas anteriores</button>'+
 (active?'<button type="button" data-action="retire" data-cart="'+c.id+'">Retirar hoy</button><button type="button" data-action="retire-backdated" data-cart="'+c.id+'">Retirar con fecha anterior</button>':'')+'</div></details>';
}
function renderList(){
 syncHeader();if(!workspaceSummary.some(s=>s.currency===summaryCurrency))summaryCurrency=account.currency;
 const s=workspaceSummary.find(s=>s.currency===summaryCurrency)||{active:0,debt:0,rent_today:0,product_today:0,paid_today:0};
 const units=[...new Set([account.currency,...workspaceSummary.map(s=>s.currency)])];
 const moneyOptions=units.map(c=>'<option value="'+esc(c)+'" '+(c===summaryCurrency?'selected':'')+'>'+esc(c)+'</option>').join('');
 const hero='<section class="mc396-overview" aria-label="Resumen de cartera y billetera"><article class="mc396-portfolio">'+icon('pay')+'<div><h3>Por cobrar</h3><strong>'+currency(s.debt,summaryCurrency)+'</strong><small>Deuda de carritos · '+esc(summaryCurrency)+'</small></div></article><button type="button" data-action="wallet" class="mc396-wallet" aria-label="Abrir Billetera única CLAN CARTAN">'+icon('wallet')+'<span><span class="mc396-card-title">Billetera</span><strong id="mc373walletAmount">'+currency(walletAvailable,'PEN')+'</strong><small>CLAN CARTAN · PEN</small></span>'+icon('chevron')+'</button></section>';
 const stats='<section class="mc158kpis" aria-label="Indicadores de tu cochera">'+[
  ['cart','Activos',s.active,'carts','ACTIVE'],['home','Alquiler hoy',currency(s.rent_today,summaryCurrency),'reports',''],
  ['sales','Ventas hoy',currency(s.product_today,summaryCurrency),'sales',''],['pay','Cobrado hoy',currency(s.paid_today,summaryCurrency),'reports','']
 ].map(([i,label,val,view,state])=>'<button type="button" data-action="nav" data-view="'+view+'" '+(state?'data-state="'+state+'"':'')+' class="mc158kpi" aria-label="'+esc(label)+': '+esc(val)+'">'+icon(i)+'<span><small>'+label+'</small><strong>'+val+'</strong></span>'+icon('chevron')+'</button>').join('')+'</section>';
 const hasActive=workspaceSummary.some(x=>Number(x.active)>0),hasDue=workspaceSummary.some(x=>Number(x.debt)>0);
 const newCart='<button type="button" data-action="new" class="mc396-new">'+icon('cart')+'<span>Nuevo carrito</span></button>';
 const addProduct='<button type="button" data-action="pick-sale" aria-label="Agregar producto" '+(!hasActive?'disabled title="No hay carritos activos"':'')+'>'+icon('sales')+'<span>+ Producto</span></button>';
 const quick='<section class="mc396-quick" aria-label="Acciones rápidas">'+newCart+addProduct+'<button type="button" data-action="pick-payment" class="mc396-pay" '+(!hasDue?'disabled title="No hay deuda pendiente"':'')+'>'+icon('pay')+'<span>Registrar pago</span></button></section>';
 const dateLabel=new Intl.DateTimeFormat('es-PE',{timeZone:'America/Lima',weekday:'short',day:'numeric',month:'short'}).format(new Date()).replaceAll('.','');
 const controls=titleBar(section==='home'?'Mi cochera':sections[section][1],section==='home'?dateLabel:'Mi cochera',
  units.length>1&&['home','reports','inventory'].includes(section)?moneyOptions:'');
 const tabs='<nav class="mc396-tabs" aria-label="Vistas de la cochera">'+[['home','home','Inicio'],['carts','cart','Carritos'],['collections','pay','Cobros'],['sales','sales','Ventas'],['reports','report','Caja']].map(([view,i,label])=>'<button type="button" data-action="nav" data-view="'+view+'" '+((section===view||(view==='sales'&&section==='inventory')||(view==='collections'&&section==='retired_due'))?'aria-current="page"':'')+'>'+icon(i)+'<span>'+label+'</span></button>').join('')+'</nav>';
 const list='<section class="mc158workspace"><div class="mc158panel mc158list-panel"><div class="mc158filters"><h3>'+(section==='retired_due'?'Retirados con deuda':section==='collections'?'Carritos con deuda':'Mis carritos')+'<span id="mc158count" aria-live="polite"></span></h3><button type="button" id="mc483reset" data-action="reset-list" hidden>Limpiar</button>'+(section==='retired_due'?'<span class="mc158status is-retired">Retirados · saldo pendiente</span>':'<select id="mc158state" aria-label="Filtrar estado"><option value="ALL">Todos</option><option value="ACTIVE">Activos</option><option value="RETIRED">Retirados</option></select>')+'</div><div class="mc158table-wrap"><table class="mc158table"><thead><tr><th>Código</th><th>Carrito / propietario</th><th>Tarifa diaria</th><th>Estado</th><th>Saldo</th><th>Acciones</th></tr></thead><tbody id="mc158rows"></tbody></table></div>'+(serverTotal>pageSize()?'<div class="mc373-pages"><span>'+(listPage+1)+' de '+Math.ceil(serverTotal/pageSize())+'</span><button type="button" data-action="page-prev" '+(!listPage?'disabled':'')+'>Anterior</button><button type="button" data-action="page-next" '+((listPage+1)*pageSize()>=serverTotal?'disabled':'')+'>Siguiente</button></div>':'')+'</div></section>';
 let content=list;
 if(ops&&['reports','inventory'].includes(section))content='<section class="mc158panel mc484-board" id="mc484desk">Consultando…</section>';
 else if(section==='reports')content='<section class="mc158panel mc373-report"><h3>Resumen de hoy · '+esc(summaryCurrency)+'</h3><p>Zona de cobro: America/Lima. Cada moneda se consulta por separado.</p><dl><div><dt>Alquiler registrado</dt><dd>'+currency(s.rent_today,summaryCurrency)+'</dd></div><div><dt>Ventas añadidas a deuda</dt><dd>'+currency(s.product_today,summaryCurrency)+'</dd></div><div><dt>Pagos recibidos</dt><dd>'+currency(s.paid_today,summaryCurrency)+'</dd></div><div><dt>Saldo pendiente</dt><dd>'+currency(s.debt,summaryCurrency)+'</dd></div></dl><button type="button" data-action="export">Descargar resumen CSV</button></section>';
 if(section==='sales')content='<section class="mc158panel"><div class="mc483-sales-title"><h3>Ventas de productos</h3>'+addProduct+'</div><p>Los productos se añaden a la deuda hasta registrar el pago.</p>'+(ops?'<button type="button" data-action="nav" data-view="inventory">'+icon('sales')+' Inventario y precios</button>':'')+'<div id="mc373sales">Consultando movimientos…</div></section>';
 if(section==='settings')content='<section class="mc158panel mc373-report"><h3>Mi cuenta MI COCHERA</h3><dl><div><dt>Acceso</dt><dd>'+esc(Date.parse(account.subscription_until)>Date.now()
  ?'Activación vigente hasta '+new Date(account.subscription_until).toLocaleDateString('es-PE')
  :account.courtesy?.ends_at?'Cortesía hasta '+new Date(Date.parse(account.courtesy.ends_at)-1).toLocaleDateString('es-PE',{timeZone:'America/Lima'}):'Cortesía activa')+'</dd></div><div><dt>Moneda de operación</dt><dd>'+esc(account.currency)+'</dd></div></dl><p>La sesión y la Billetera única pertenecen a CLAN CARTAN.</p><div class="mc158detail-actions"><button type="button" data-action="currency">Configurar país y moneda</button><button type="button" data-action="wallet">Abrir billetera</button><button type="button" data-action="profile">Abrir mi perfil</button></div></section>';
 $('mc158body').innerHTML='<div class="mc158dashboard">'+navHTML()+'<main class="mc158main">'+(sectionHistory.length?'<button type="button" class="cc405-back" data-action="previous-section">← Atrás</button>':'')+controls+'<p id="mc158notice" role="status"></p>'+(section==='home'?'<div class="mc483-summary">'+hero+stats+'</div>'+quick:section==='carts'?'<div class="mc483-create">'+newCart+'</div>':'')+content+'</main>'+tabs+'</div>';
 if($('mc373unit'))$('mc373unit').onchange=e=>{summaryCurrency=e.target.value;renderList();};
 if($('mc158state')){
  $('mc158state').value=cartState;
  $('mc158state').onchange=e=>{
   clearTimeout(searchTimer);cartState=e.target.value;listPage=0;renderRows(true);void updateResults();
  };
 }
 renderRows();
 if($('mc484desk'))ops.mount($('mc484desk'),section,summaryCurrency);
 if(section==='sales')void movementPage(null,0,$('mc373sales'),'PRODUCT');
}
function returnToPublicHome(){
 close();
 if(typeof window.cc166CloseToHome==='function')window.cc166CloseToHome();
 else{const panel=$('cc166-panel');if(panel)panel.hidden=true;window.cc77Home?.();}
 window.scrollTo({top:0,behavior:'auto'});
}
function selectCartData(cart){
 selectedCartId=Number(cart.id);selectedData=cart;
 for(const p of [cart.owner,cart.worker])if(p?.id&&!people.some(x=>x.id===p.id))people.push(p);
 for(const row of $('mc158rows')?.rows||[]){
  const selected=row.querySelector('[data-action=select-cart]')?.dataset.cart===String(cart.id);
  row.classList.toggle('is-selected',selected);row.setAttribute('aria-selected',String(selected));
 }
}
function openCartAction(id,kind){
 const cart=Number(selectedData?.id)===id?selectedData:carts.find(c=>Number(c.id)===id);
 if(!cart)throw Error('Selecciona un carrito válido.');
 const identity='<div class="mc396-form-cart"><strong>'+esc(cart.alias||cart.owner?.full_name||'Carrito')+'</strong><small>C-'+String(id).padStart(3,'0')+' · '+esc(cart.owner?.full_name||person(cart.owner_person_id).full_name||'Propietario')+'</small></div>';
 if(kind==='payment'){
  if(balance(id)<=0)throw Error('No hay deuda pendiente para registrar un abono.');
  const debt=balance(id),max=debt.toFixed(2);
  const modal=drawer('Registrar pago','<form id="mc158pay" data-cart="'+id+'" data-request="'+crypto.randomUUID()+'">'+identity+
   '<p class="mc483-total">Por cobrar <b>'+currency(debt,cart.currency)+'</b></p>'+
   '<div class="mc483-amount"><label>Importe recibido · '+esc(cart.currency)+'<input type="number" name="amount" inputmode="decimal" placeholder="0.00" min=".01" max="'+max+'" step=".01" required></label>'+
   '<button type="button" id="mc483full">Pago total</button></div>'+
   '<label>Medio de pago<select name="method"><option>Efectivo</option><option>Yape</option><option>Plin</option><option>Transferencia</option></select></label>'+
   '<div class="mc483-preview"><span>Saldo restante</span><output aria-live="polite"></output></div><button type="submit">Registrar abono</button></form>');
  const form=modal.querySelector('form'),amount=form.elements.amount;
  const update=()=>{
   const over=amount.validity.rangeOverflow,valid=amount.validity.valid;
   form.querySelector('output').textContent=over?'Supera la deuda':valid?currency((Math.round(debt*100)-Math.round(amount.valueAsNumber*100))/100,cart.currency):amount.value?'Importe inválido':currency(debt,cart.currency);
   const submit=form.querySelector('button[type=submit]');
   submit.disabled=!valid;
   submit.textContent=valid&&amount.valueAsNumber===debt?'Registrar pago total':'Registrar abono';
   form.querySelector('#mc483full').classList.toggle('is-full',valid&&amount.valueAsNumber===debt);
  };
  form.querySelector('#mc483full').onclick=()=>{amount.value=max;update();};
  amount.addEventListener('input',update);update();
 }else{
  if(cart.state!=='ACTIVE')throw Error('Selecciona un carrito activo para registrar productos.');
  const modal=drawer('Agregar producto','<form id="mc158sale" data-cart="'+id+'">'+identity+
   '<label>Producto<input name="item" value="Hielo" required maxlength="120"></label><div class="mc483-pair">'+
   '<label>Cantidad<input name="quantity" type="number" inputmode="decimal" min=".001" step=".001" value="1" required></label>'+
   '<label>Precio · '+esc(cart.currency)+'<select name="price"><option value="1.50">1.50</option><option value="2">2.00</option><option value="3">3.00</option></select></label></div>'+
   '<div class="mc483-preview"><span>Se suma a la deuda</span><output aria-live="polite"></output></div><button type="submit">Agregar producto</button></form>');
  const form=modal.querySelector('form');
  ops?.prepareSale(form,cart.currency);
  const update=()=>{
   const total=productTotal(form),valid=form.elements.quantity.validity.valid&&total>0&&total<=100000;
   form.querySelector('output').textContent=valid?currency(total,cart.currency):'Revisa la cantidad';
   form.querySelector('button[type=submit]').disabled=!valid||!form.elements.namedItem('item').value.trim();
  };
  form.addEventListener('input',update);form.addEventListener('change',update);update();
 }
}
// The database rounds to cents after multiplying a 3-decimal quantity by the unit price.
function productTotal(form){
 const thousandths=Math.round(Number(form.elements.quantity.value)*1000);
 return Math.round(thousandths*Math.round(Number(form.elements.price.value)*100)/1000)/100;
}
function openCartPicker(kind){
 if(!active())throw Error('Activa o renueva MI COCHERA para continuar.');
 const modal=drawer(kind==='payment'?'Seleccionar carrito para cobrar':'Seleccionar carrito para producto','<label>Buscar carrito o propietario<input type="search" id="mc396pickSearch" maxlength="120" placeholder="Nombre, alias, DNI, celular o código" autocomplete="off"></label><div id="mc396pickResults" class="mc396-picker"></div>');
 const actor=ses()?.userId,login=ses(),results=modal.querySelector('#mc396pickResults'),pages=document.createElement('div'),search=modal.querySelector('#mc396pickSearch');let page=0,seq=0,timer;pages.id='mc396pickPages';pages.className='mc373-pages';
 const current=()=>modal.isConnected&&sameLogin(login,actor);
 async function loadPicker(){
  if(!current())return;const run=++seq;results.textContent='Buscando carritos…';pages.remove();pages.replaceChildren();
  try{
   const data=await api('rpc/mc373_workspace',{p_query:search.value,p_state:kind==='sale'?'ACTIVE':'ALL',p_due:kind==='payment',p_limit:pageSize(),p_offset:page*pageSize(),p_cart:null});
   if(!current()||run!==seq)return;if(!Array.isArray(data?.rows))throw Error('No se pudieron consultar los carritos.');
   results.replaceChildren();
   for(const cart of data.rows){const b=document.createElement('button');b.type='button';b.className='mc396-pick';b.innerHTML='<span><strong>'+esc(cart.alias||cart.owner?.full_name||'Carrito')+'</strong><small>C-'+String(cart.id).padStart(3,'0')+' · '+esc(cart.owner?.full_name||'Propietario')+'</small></span><span>'+currency(kind==='payment'?cart.balance_local:cart.daily_rate,cart.currency)+'<small>'+esc(cart.currency)+(kind==='payment'?' · pendiente':' · tarifa diaria')+'</small></span>';b.onclick=()=>{if(!current())return;try{selectCartData(cart);openCartAction(Number(cart.id),kind);}catch(e){note(e.message);}};results.append(b);}
   if(!data.rows.length)results.textContent=search.value?'No hay coincidencias.':'No hay carritos disponibles para esta operación.';
   if(page||data.total>pageSize())for(const [label,next,enabled]of[['Anterior',page-1,page>0],['Siguiente',page+1,(page+1)*pageSize()<data.total]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=!enabled;b.onclick=()=>{page=next;void loadPicker();};pages.append(b);}
   if(pages.childElementCount)results.after(pages);
  }catch(e){if(current()&&run===seq){results.textContent=e.message||'No se pudo consultar. Inténtalo nuevamente.';const retry=document.createElement('button');retry.type='button';retry.textContent='Reintentar';retry.onclick=()=>void loadPicker();results.append(retry);}}
 }
 search.addEventListener('input',()=>{clearTimeout(timer);seq++;page=0;pages.remove();results.textContent='Buscando carritos…';timer=setTimeout(()=>void loadPicker(),250);});void loadPicker();
}

/* V376: calendario de cobros, lectura de movimientos existentes; no modifica saldos. */
function mc376Date(value){return new Date(value+"T12:00:00");}
function mc376Money(v){return Math.round((Number(v)||0)*100);}
function mc376Timeline(rows){
 const entries=rows.slice().sort((a,b)=>String(a.occurred_on).localeCompare(String(b.occurred_on))||String(a.created_at).localeCompare(String(b.created_at))||String(a.id).localeCompare(String(b.id)));
 const debts=[],payments=[],credits=[];let firstDebt=0;
 for(const m of entries){
  const cents=mc376Money(m.amount_local),kind=String(m.kind||"").toUpperCase();
  if(cents>0){debts.push({m,amount:cents,remaining:cents,allocations:[]});continue;}
  if(kind!=="PAYMENT"||cents>=0)continue;
  const p={m,amount:-cents,remaining:-cents,allocations:[]};payments.push(p);
  let rest=p.remaining;
  while(rest>0&&firstDebt<debts.length){const d=debts[firstDebt],applied=Math.min(rest,d.remaining);d.remaining-=applied;if(!d.remaining)firstDebt++;rest-=applied;d.allocations.push({payment:p,amount:applied});p.allocations.push({debt:d,amount:applied});}
  p.remaining=rest;
  if(rest>0)credits.push(p);
 }
 return {debts,payments,credits,unreconciled:credits.length>0||entries.some(m=>!["RENT","PRODUCT","PAYMENT"].includes(String(m.kind||"").toUpperCase()))};
}
function mc376Render(cart,rows,month,chosen){
 const c=carts.find(x=>Number(x.id)===Number(cart))||selectedData;
 const cur=c?.currency||account?.currency||"PEN",t=mc376Timeline(rows);
 const first=new Date(month+"-01T12:00:00"),days=new Date(first.getFullYear(),first.getMonth()+1,0).getDate(),offset=(first.getDay()+6)%7;
 const daily=t.debts.filter(d=>String(d.m.kind).toUpperCase()==="RENT");
 const byDay=new Map();
 for(const d of daily){const key=d.m.occurred_on;if(!byDay.has(key))byDay.set(key,[]);byDay.get(key).push(d);}
 const chosenDebts=byDay.get(chosen)||[],charges=chosenDebts.reduce((n,d)=>n+d.amount,0),unpaid=chosenDebts.reduce((n,d)=>n+d.remaining,0);
 const monthName=new Intl.DateTimeFormat("es-PE",{month:"long",year:"numeric"}).format(first);
 const counts={paid:0,due:0,partial:0,none:0,review:0};
 const dayButtons=Array.from({length:offset},()=>'<span></span>');
 for(let day=1;day<=days;day++){const key=month+"-"+String(day).padStart(2,"0"),ds=byDay.get(key)||[],total=ds.reduce((n,d)=>n+d.amount,0),left=ds.reduce((n,d)=>n+d.remaining,0),state=!total?"none":t.unreconciled?"review":!left?"paid":left===total?"due":"partial";
 counts[state]++;
 dayButtons.push('<button type="button" class="mc376-day mc376-'+state+(key===chosen?' mc376-selected':'')+'" data-mc376-day="'+key+'" aria-label="'+key+' · '+({none:"Sin cargo registrado",paid:"Pagado",due:"Pendiente",partial:"Parcial",review:"Requiere conciliación"}[state])+'">'+day+'</button>');}
 const info=t.unreconciled?'<strong>'+esc(chosen.split('-').reverse().join('/'))+'</strong><p>Este historial contiene ajustes o abonos sin asignar. Consulta los movimientos y el saldo verificado; no se puede confirmar qué días están pagados.</p>':chosenDebts.length?'<strong>'+esc(chosen.split('-').reverse().join('/'))+'</strong><p>Alquiler: '+currency(charges/100,cur)+' · Pendiente: '+currency(unpaid/100,cur)+'</p>'+chosenDebts.flatMap(d=>d.allocations.map(a=>'<p>Abono aplicado: '+currency(a.amount/100,cur)+' · Cobrado '+new Intl.DateTimeFormat("es-PE",{dateStyle:"short",timeStyle:"short",timeZone:"America/Lima"}).format(new Date(a.payment.m.created_at))+' · '+esc(a.payment.m.payment_method||"Sin método")+'</p>')).join(''):'<strong>'+esc(chosen.split('-').reverse().join('/'))+'</strong><p>Sin alquiler registrado para este día.</p>';
 const recent=t.payments.slice().reverse().slice(0,12).map(p=>'<tr><td>'+new Intl.DateTimeFormat("es-PE",{dateStyle:"short",timeStyle:"short",timeZone:"America/Lima"}).format(new Date(p.m.created_at))+'</td><td>'+currency(p.amount/100,cur)+'</td><td>'+esc(p.m.payment_method||"—")+'</td><td>'+(t.unreconciled?'Requiere conciliación':p.allocations.map(a=>esc(a.debt.m.occurred_on?.split('-').reverse().join('/')||"Producto")+" ("+currency(a.amount/100,cur)+")").join(", "))+(p.remaining?' · Saldo sin asignar: '+currency(p.remaining/100,cur):"")+'</td></tr>').join('');
 return '<div class="mc376-head"><button type="button" aria-label="Mes anterior" data-mc376-month="-1">‹</button><strong>'+esc(monthName)+'</strong><button type="button" aria-label="Mes siguiente" data-mc376-month="1">›</button></div><div class="mc376-grid">'+["L","M","M","J","V","S","D"].map(x=>'<b>'+x+'</b>').join('')+dayButtons.join('')+'</div><div class="mc376-legend"><span><b>'+counts.paid+'</b> '+(counts.paid===1?'Pagado':'Pagados')+'</span><span><b>'+counts.due+'</b> '+(counts.due===1?'Pendiente':'Pendientes')+'</span><span><b>'+counts.partial+'</b> '+(counts.partial===1?'Parcial':'Parciales')+'</span>'+(counts.review?'<span>Requiere conciliación</span>':'')+'<span>Sin color · Sin cargo</span></div><div class="mc376-info">'+info+'</div><h4>Últimos cobros y días aplicados</h4><div class="mc158scroll"><table><thead><tr><th>Fecha y hora</th><th>Importe</th><th>Método</th><th>Aplicación</th></tr></thead><tbody>'+ (recent||'<tr><td colspan="4">Sin pagos registrados</td></tr>')+'</tbody></table></div><p class="mc376-help">El calendario estima qué días cubre cada pago, empezando por las deudas más antiguas, incluidos los productos. Horario de Lima.</p>';
}
async function mc376Open(cart){
 const c=carts.find(x=>Number(x.id)===Number(cart))||selectedData;
 const d=drawer('Calendario · '+(c?.alias||'C-'+cart),'<div id="mc376calendar">Consultando pagos…</div>');
 const target=d.querySelector("#mc376calendar"),uid=ses()?.userId,login=ses();
 try{
 let rows,today;
 if(ops){({rows,today}=await ops.read('calendar',{cart:Number(cart)}));}
 else{
 const [rawRows,corrections]=await Promise.all([window.cc80.api('mc_movements?select=id,cart_id,kind,label,occurred_on,amount_local,currency,payment_method,created_at&reseller_id=eq.'+encodeURIComponent(uid)+'&cart_id=eq.'+Number(cart)+'&order=created_at.asc,id.asc&limit=5000'),api('rpc/mc_list_corrections',{p_cart:Number(cart)})]);
 const excluded=new Set(corrections.flatMap(x=>[x.original_id,x.correction_id]));rows=rawRows.filter(x=>!excluded.has(x.id));
 if(!target.isConnected||!sameLogin(login,uid))return;
 if(rawRows.length===5000){target.textContent="Hay demasiados movimientos para mostrar un calendario completo. Consulta el historial.";return;}
 }
 if(!target.isConnected||!sameLogin(login,uid))return;
 let selected=today||new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Lima"}).format(new Date()),month=selected.slice(0,7);
 const paint=()=>{if(target.isConnected)target.innerHTML=mc376Render(cart,rows,month,selected);};
 target.addEventListener("click",e=>{const b=e.target.closest("[data-mc376-day],[data-mc376-month]");if(!b)return;if(b.dataset.mc376Day)selected=b.dataset.mc376Day;else{const [y,m]=month.split("-").map(Number),d=new Date(y,m-1+Number(b.dataset.mc376Month),1);month=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");selected=month+"-01";}paint();});
 paint();
 }catch(e){if(target.isConnected)target.textContent="No se pudo consultar el calendario: "+String(e.message||e);}
}
async function mc377ReverseOpen(cart){
 const uid=ses()?.userId,login=ses();
 const d=drawer("Corregir cobros y productos",'<p>Selecciona un registro. Para corregir importe o cantidad, anula el original y registra el valor correcto. Todo queda auditado.</p><div id="mc377items">Cargando…</div>');
 const t=d.querySelector("#mc377items");
 try{
 const [movements,corrections]=await Promise.all([
 window.cc80.api('mc_movements?select=id,kind,label,quantity,unit_price,amount_local,currency,created_at&reseller_id=eq.'+encodeURIComponent(uid)+'&cart_id=eq.'+Number(cart)+'&kind=in.(PRODUCT,PAYMENT)&order=created_at.desc&limit=100'),
 api('rpc/mc_list_corrections',{p_cart:Number(cart)})
 ]);
 if(!t.isConnected||!sameLogin(login,uid))return;
 const corrected=new Set((Array.isArray(corrections)?corrections:[]).map(x=>x.original_id));
 t.innerHTML=movements.length?'<div class="mc158scroll"><table><thead><tr><th>Registro</th><th>Importe</th><th>Acción</th></tr></thead><tbody>'+movements.map(m=>'<tr><td>'+esc(m.label)+'<small> · '+esc(new Date(m.created_at).toLocaleString("es-PE"))+'</small></td><td>'+currency(Math.abs(m.amount_local),m.currency)+'</td><td>'+(corrected.has(m.id)?'Anulado':'<button type="button" data-action="reverse-item" data-original="'+esc(m.id)+'" data-cart="'+Number(cart)+'">Corregir</button>')+'</td></tr>').join('')+'</tbody></table></div>':'<p>No hay pagos ni productos para corregir.</p>';
 }catch(e){if(t.isConnected)t.textContent="No se pudieron consultar los movimientos: "+String(e.message||e);}
}
async function movementPage(cart,page,target,kind=null){
 const uid=ses()?.userId,login=ses(),seq=++historySequence;
 try{const path='mc_movements?select=id,cart_id,kind,label,occurred_on,amount_local,currency&reseller_id=eq.'+encodeURIComponent(uid)+(cart?'&cart_id=eq.'+cart:'')+(kind?'&kind=eq.'+kind:'')+'&order=created_at.desc,id.desc&limit=21&offset='+(page*20),data=await window.cc80.api(path);
 if(seq!==historySequence||!target.isConnected||!sameLogin(login,uid))return;
 target.innerHTML=data.length?'<div class="mc158scroll"><table><thead><tr><th>Fecha</th><th>Carrito</th><th>Movimiento</th><th>Importe</th></tr></thead><tbody>'+data.slice(0,20).map(m=>'<tr><td>'+esc(m.occurred_on||'Sin fecha')+'</td><td>C-'+String(m.cart_id).padStart(3,'0')+'</td><td>'+esc(m.label)+'</td><td>'+currency(m.amount_local,m.currency)+(ops&&m.kind==='PAYMENT'?'<button type="button" data-action="receipt" data-mid="'+esc(m.id)+'">Recibo</button>':'')+'</td></tr>').join('')+'</tbody></table></div>':'<p class="mc158empty">Sin movimientos registrados.</p>';
 if(page||data.length>20){const controls=document.createElement('div');controls.className='mc373-pages';for(const [label,next,enabled]of[['Anterior',page-1,page>0],['Siguiente',page+1,data.length>20]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=!enabled;b.onclick=()=>void movementPage(cart,next,target,kind);controls.append(b);}target.append(controls);}
 }catch(e){if(target.isConnected)target.textContent='No se pudo consultar el historial. Cierra y vuelve a abrir para reintentar.';}
}
const dialogHistory=[];
function clearDialogs(){dialogHistory.length=0;$('mc158dialog')?.remove();}
function finishDialog(form){const root=form.closest('#mc158dialog');if(root===$('mc158dialog'))clearDialogs();else root?.remove();}
function dismissDialog(){
 const root=$('mc158dialog');if(!root||root.querySelector('.mc484-form[aria-busy=true]'))return;root.remove();
 const prior=dialogHistory.pop();
 if(prior&&sameLogin(prior.login,prior.uid)&&$('mc158layer')?.style.display!=='none'){
  document.body.append(prior.node);requestAnimationFrame(()=>{if(prior.node.isConnected)prior.focus?.focus({preventScroll:true});});
 }else dialogHistory.length=0;
}
function drawer(title,body){const prior=$('mc158dialog');if(prior){if(!busy)dialogHistory.push({node:prior,focus:document.activeElement,uid:ses()?.userId,login:ses()});prior.remove();}const d=document.createElement("div");d.id="mc158dialog";d.className="mc158dialog";d.innerHTML='<section role="dialog" aria-modal="true"><header><h3>'+esc(title)+'</h3><div class="cc405-dialog-actions"><button type="button" data-action="close-dialog" aria-label="Cerrar ventana" title="Cerrar ventana">✕</button>'+(dialogHistory.length?'<button type="button" class="cc405-back" data-action="previous-dialog" aria-label="Atrás" title="Atrás">'+icon('back')+'</button>':'')+'</div></header>'+body+'<p id="mc158dialogStatus" role="status"></p></section>';d.addEventListener("click",click);d.addEventListener("click",dniClick);d.addEventListener("submit",submit);document.body.append(d);return d;}
function fields(prefix,title,optional){
 const name=prefix+"Name",doc=prefix+"Doc",kind=prefix+"Kind",phone=prefix+"Phone";
 return '<fieldset><legend>'+title+(optional?" (opcional)":"")+'</legend><label>Tipo de documento<select name="'+kind+'"><option value="DNI">DNI peruano</option><option value="CE">Carné de extranjería</option><option value="PASSPORT">Pasaporte</option><option value="CEDULA">Cédula extranjera</option><option value="OTHER">Otro</option></select></label><label>Número de documento<input name="'+doc+'" data-mc-dni="'+prefix+'" '+(optional?"":"required")+' maxlength="40" autocomplete="off"></label><button type="button" data-mc-verify="'+prefix+'">Buscar DNI</button><p id="mc158lookup'+prefix+'" class="mc158look" aria-live="polite">Ingresa 8 dígitos y pulsa Buscar DNI.</p><label>Nombres y apellidos<input name="'+name+'" '+(optional?"":"required")+' maxlength="160"></label><label>Celular<input name="'+phone+'" type="tel" maxlength="30"></label></fieldset>';
}
function mc385History(id){
 const c=carts.find(x=>Number(x.id)===Number(id))||(Number(selectedData?.id)===Number(id)?selectedData:null);
 if(!c){note("Selecciona un carrito.");return;}
 const modal=drawer("Fechas e historial anterior",'<form id="mc385history" data-cart="'+id+'"><p>Registra el ingreso real. Los alquileres antiguos se agregan día por día y los pagos con su fecha y referencia, sin duplicar alquileres.</p><p>Si no recibes confirmación de un pago, revisa el Historial antes de registrarlo otra vez.</p><label>Ingreso real<input type="date" name="joined" required value="'+esc(c.actual_joined_on||'')+'" '+(c.actual_joined_on?'readonly':'')+'></label><label>Salida real (solo retirados)<input type="date" name="left" value="'+esc(c.actual_left_on||'')+'" '+(c.state==='ACTIVE'?'disabled':'')+'></label><label>Registrar<select name="mode"><option value="">Solo fechas</option><option value="rent">Día de alquiler antiguo</option><option value="payment">Pago antiguo</option></select></label><label>Fecha del movimiento<input type="date" name="day"></label><label>Importe pagado ('+esc(c.currency)+')<input type="number" name="amount" min=".01" step=".01"></label><label>Referencia del pago<input name="reason" maxlength="120"></label><button type="submit">Guardar historial</button></form>');
 const form=modal.querySelector('form'),mode=form.elements.mode;
 const update=()=>{const payment=mode.value==='payment',movement=!!mode.value;for(const key of ['day','amount','reason']){const field=form.elements.namedItem(key),enabled=key==='day'?movement:payment;field.disabled=!enabled;field.required=enabled;field.closest('label').hidden=!enabled;}};
 mode.addEventListener('change',update);update();
}
function newCart(){const modal=drawer("Registrar carrito",'<form id="mc158new">'+fields("owner","Propietario",false)+'<details class="mc-worker"><summary>Trabajador (opcional)</summary>'+fields("worker","Trabajador",true)+'</details>'+'<label>Alias / apodo<input name="alias" maxlength="80" placeholder="El Paisa"></label><label>Tipo de negocio<input name="business" required maxlength="100" placeholder="Emoliente, anticuchos, frutera…"></label><label>Tarifa diaria ('+esc(account.currency)+')<input type="number" name="rate" inputmode="decimal" max="100000" min=".01" step=".01" required></label><button type="submit">Guardar carrito</button></form>');
 for(const prefix of ['owner','worker']){
  const form=modal.querySelector('form'),kind=form.elements[prefix+'Kind'],doc=form.elements[prefix+'Doc'];
  const info=$('mc158lookup'+prefix),search=form.querySelector('[data-mc-verify="'+prefix+'"]');
  const update=()=>{
   const dni=kind.value==='DNI';
   search.hidden=!dni;doc.inputMode=dni?'numeric':'text';
   doc.placeholder=dni?'8 dígitos':'Documento';
   info.textContent=dni?'':'Completa el nombre manualmente.';
  };
  kind.addEventListener('change',update);doc.addEventListener('input',update);update();
 }
}
function dniClick(event){
 const button=event.target.closest('[data-mc-verify]');if(!button||button.disabled)return;
 const form=button.closest('form'),input=form?.querySelector('[data-mc-dni="'+button.dataset.mcVerify+'"]');if(!input)return;
 button.disabled=true;Promise.resolve(lookupDni(input)).finally(()=>{button.disabled=false;});
}
async function lookupDni(input){
 const form=input.closest('form'),prefix=input.dataset.mcDni,kind=form.elements.namedItem(prefix+'Kind').value,dni=input.value.trim();
 const info=form.querySelector('#mc158lookup'+prefix),dest=form.elements.namedItem(prefix+'Name');if(!info||!dest)return;
 if(kind!=='DNI'||!/^\d{8}$/.test(dni)){info.textContent='Para consultar, selecciona DNI e ingresa exactamente 8 dígitos. Otros documentos se registran manualmente.';return;}
 const s=ses(),uid=s?.userId,jwt=s?.jwt;
 if(!uid||!jwt){info.textContent='Inicia sesión para consultar el DNI.';return;}
 const current=()=>form.isConnected&&sameLogin(s,uid)&&input.value.trim()===dni&&form.elements.namedItem(prefix+'Kind').value===kind;
 let expectedName=dest.value;info.textContent='Buscando DNI…';
 const fillName=name=>{if(dest.value!==expectedName){info.textContent='Consulta recibida. Se conserva el nombre que editaste; revísalo antes de guardar.';return false;}dest.value=String(name).slice(0,160);expectedName=dest.value;return true;};
 try{
  const matches=await window.cc80.api('mc_people?select=full_name,phone,verification_source&document_type=eq.DNI&document_number=eq.'+dni+'&limit=1');
  if(!current())return;
  if(matches.length){
   const filled=fillName(matches[0].full_name);const phone=form.elements.namedItem(prefix+'Phone');if(!phone.value){phone.value=matches[0].phone||'';window.CCContactPhone?.refresh(phone);}
   if(filled)info.textContent='Datos encontrados en tu cartera.';
  }
  if(matches[0]?.verification_source==='API_PERU')return;
  if(!s.root||!s.key){info.textContent='Consulta externa no disponible; puedes completar el nombre manualmente.';return;}
  const res=await fetch(s.root+'/functions/v1/mc-verify-dni',{method:'POST',headers:{apikey:s.key,Authorization:'Bearer '+jwt,'Content-Type':'application/json'},body:JSON.stringify({dni})});
  const data=await res.json();if(!current())return;
  if(res.ok&&(data.status==='found'||data.status==='saved')&&data.full_name){if(fillName(data.full_name))info.textContent='Identidad completada desde API Perú. Revisa los datos antes de guardar.';}
  else info.textContent=matches.length?'Datos internos disponibles; verificación oficial no disponible.':'Consulta no disponible. Completa el nombre manualmente.';
 }catch(_){if(current())info.textContent='Consulta externa no disponible; ingresa el nombre manualmente.';}
}

// A successful write remains successful even if the subsequent read loses its connection.
async function reloadSaved(message){
 const login=ses(),uid=login?.userId,seq=loadSequence+1;
 clearTimeout(searchTimer);
 try{
  await load();
  if(sameLogin(login,uid)&&seq===loadSequence){announce(message);return true;}
 }catch{
  if(!sameLogin(login,uid)||seq!==loadSequence)return;
  $('mc158search').disabled=true;
  $('mc158body').innerHTML='<section class="mc158box"><h3>'+esc(message)+'</h3><p id="mc158notice" role="alert">No se pudo actualizar la lista. Vuelve a consultarla antes de continuar.</p><button type="button" data-action="reload">Actualizar lista</button></section>';
 }
}
async function submit(e){
 if(!e.target.id?.startsWith("mc158")&&e.target.id!=="mc385history"&&e.target.id!=="mc378retire"&&e.target.id!=="mc377reverse")return;
 e.preventDefault();if(busy)return;const actor=ses()?.userId,login=ses(),form=e.target;const current=()=>sameLogin(login,actor);busy=true;let button=e.target.querySelector('button[type="submit"]');const label=button?.textContent;if(button){button.disabled=true;button.textContent='Guardando…';}form.setAttribute('aria-busy','true');
 const editables=form.matches('#mc158pay,#mc158sale')?[...form.querySelectorAll('button[type=button],input,select')].filter(n=>!n.disabled):[];
 for(const field of editables)field.disabled=true;
 try{
 if(e.target.id==="mc378retire"){
  const f=e.target,adjusted=await api("rpc/mc_retire_cart_retroactive",{p_cart:Number(f.dataset.cart),p_last_day:f.elements.lastDay.value,p_reason:f.elements.reason.value.trim()});
  if(!current())return;finishDialog(form);await reloadSaved("Carrito retirado. Días de alquiler corregidos: "+adjusted+". Historial conservado.");
 }else if(e.target.id==="mc377reverse"){
  const f=e.target;await api("rpc/mc_reverse_movement",{p_original:f.dataset.original,p_reason:f.elements.reason.value.trim()});if(!current())return;finishDialog(form);await reloadSaved("Registro anulado con historial. Ya puedes ingresar el importe o cantidad correcta.");
 }else if(e.target.id==="mc158config"){
  const f=e.target;await api("rpc/mc_configure_currency",{p_currency:f.elements.currency.value,p_country:f.elements.country.value.toUpperCase()});if(!current())return;finishDialog(form);await reloadSaved("Moneda de operación actualizada para MI COCHERA, MI ALQUILER y COBRA YA.");
 }else if(e.target.id==="mc385history"){
  const f=e.target,x=k=>{const field=f.elements.namedItem(k);return field&&!field.disabled?field.value.trim():"";},mode=x("mode");
  if(mode&&!x("day"))throw Error("Indica fecha del movimiento.");
  if(mode==="payment"&&(!Number.isFinite(Number(x("amount")))||Number(x("amount"))<=0||x("reason").length<5))throw Error("Indica importe y referencia de al menos 5 caracteres.");
  if(x("left")&&x("joined")&&x("left")<x("joined"))throw Error("La salida no puede ser anterior al ingreso.");
  const changes=['Ingreso: '+x('joined'),...(x('left')?['Salida: '+x('left')]:[]),...(mode?['Movimiento: '+(mode==='payment'?'Pago':'Alquiler')+' · '+x('day')]:[]),...(mode==='payment'?['Importe: '+x('amount')+' · Referencia: '+x('reason')]:[])];
  if(!confirm('Revisa el historial antes de guardar:\n'+changes.join('\n')))return;
  await api("rpc/mc384_historical",{p_cart:Number(f.dataset.cart),p_joined:x("joined")||null,p_left:x("left")||null,p_day:mode?x("day"):null,p_payment:mode==="payment"?num(x("amount")):null,p_reason:mode==="payment"?x("reason"):null});
  if(!current())return;finishDialog(form);await reloadSaved("Historial anterior actualizado.");
 }else if(e.target.id==="mc158new"){
  const f=e.target,x=k=>f.elements.namedItem(k)?.value?.trim()||"";
  for(const prefix of ['owner','worker']){
   const doc=x(prefix+'Doc');
   if(doc&&x(prefix+'Kind')==='DNI'&&!/^\d{8}$/.test(doc)){
    if(prefix==='worker')f.querySelector('.mc-worker').open=true;
    f.elements[prefix+'Doc'].focus();throw Error('El DNI del '+(prefix==='worker'?'trabajador':'propietario')+' debe tener 8 dígitos.');
   }
  }
  if(x('ownerName').length<2||x('business').length<2||x('ownerDoc').length<4)throw Error('Completa el documento, el nombre y el tipo de negocio.');
  if((x('workerDoc')||x('workerName')||x('workerPhone'))&&(!x('workerDoc')||x('workerName').length<2)){
   f.querySelector('.mc-worker').open=true;
   throw Error('Completa el documento y el nombre del trabajador o deja sus datos en blanco.');
  }
  const id=await api("rpc/mc_create_cart",{p_alias:x("alias"),p_type:x("business"),p_rate:num(x("rate")),p_owner_kind:x("ownerKind"),p_owner_doc:x("ownerDoc"),p_owner_name:x("ownerName"),p_owner_phone:x("ownerPhone"),p_worker_kind:x("workerKind")||null,p_worker_doc:x("workerDoc")||null,p_worker_name:x("workerName")||null,p_worker_phone:x("workerPhone")||null});
  if(!current())return;finishDialog(form);await reloadSaved("Carrito registrado · C-"+String(id).padStart(3,"0"));
 }else if(e.target.id==="mc158pay"){
  const amount=num(form.elements.amount.value),cart=Number(form.dataset.cart),method=form.elements.method.value;
  const payload=JSON.stringify([cart,amount,method]);
  if(form.dataset.attempt&&form.dataset.attempt!==payload)throw Error('El pago anterior está sin confirmar. Revisa el historial antes de cambiar el importe o el medio.');
  form.dataset.attempt=payload;
  const mid=await api("rpc/mc_record_payment_once",{p_cart:cart,p_amount:amount,p_method:method,p_request:form.dataset.request});
  if(!current())return;finishDialog(form);
  const refreshed=await reloadSaved('Pago registrado · C-'+String(cart).padStart(3,'0')+' · '+method);
  if(refreshed&&current()&&typeof mid==='string'&&!$('mc158dialog'))ops?.receipt(mid,true);
 }else if(e.target.id==="mc158sale"){
  const f=e.target,q=num(f.elements.quantity.value),price=num(f.elements.price.value);
  const total=productTotal(f);
  if(!f.elements.namedItem('item').value.trim()||total<=0||total>100000)throw Error('Revisa el producto y la cantidad.');
  if(ops)await ops.sale(f,q,price);else await api("rpc/mc_record_movement",{p_cart:Number(f.dataset.cart),p_kind:"PRODUCT",p_label:f.elements.namedItem('item').value.trim(),p_quantity:q,p_unit:price,p_amount:total,p_method:null});if(!current())return;finishDialog(form);await reloadSaved("Producto agregado a la deuda.");
 }
 }catch(e){if(!current())return;if(form.isConnected)note(String(e.message||e));}
 finally{busy=false;for(const field of editables)field.disabled=false;form.removeAttribute('aria-busy');if(button){button.disabled=false;button.textContent=label;}}
}
async function click(e){
 let btn=e.target.closest("[data-action]");if(!btn)return;
 e.preventDefault();const act=btn.dataset.action,id=Number(btn.dataset.cart),actor=ses()?.userId,login=ses();
 try{
 if(act==="receipt"){ops?.receipt(btn.dataset.mid,false);return;}
 if(act==="historical"){mc385History(id);return;}
 if(act==="retire-backdated"){
 const target=carts.find(c=>Number(c.id)===id)||(Number(selectedData?.id)===id?selectedData:null);if(!target||target.state!=='ACTIVE'){note('Selecciona un carrito activo antes de retirarlo.');return;}
 const parts=new Intl.DateTimeFormat("en-US",{timeZone:"America/Lima",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());const datePart=k=>parts.find(p=>p.type===k)?.value;const today=datePart("year")+"-"+datePart("month")+"-"+datePart("day");
 drawer("Retiro con fecha anterior",'<form id="mc378retire" data-cart="'+id+'"><p>Indica el último día que el carrito trabajó. Se ajustarán los alquileres posteriores, conservando el historial. Si hay pagos aplicados, el sistema bloqueará la operación para evitar saldos incorrectos.</p><label>Último día trabajado<input name="lastDay" type="date" max="'+today+'" required></label><label>Motivo<textarea name="reason" minlength="5" maxlength="300" required placeholder="Ej.: dejó de trabajar durante la membresía vencida"></textarea></label><button type="submit">Confirmar retiro y ajustar deuda</button></form>');return;
 }
 if(act==="reverse-item"){
 const original=btn.dataset.original;if(!/^[0-9a-f-]{36}$/i.test(String(original||''))){note('Registro inválido. Actualiza e inténtalo nuevamente.');return;}
 drawer("Confirmar anulación",'<form id="mc377reverse" data-original="'+esc(original)+'"><p>Esta acción creará un ajuste y conservará el registro original. Después podrás registrar el dato correcto.</p><label>Motivo obligatorio<textarea name="reason" minlength="5" maxlength="300" required placeholder="Ej.: se registraron 5 unidades, pero eran 3"></textarea></label><button type="submit">Confirmar anulación</button></form>');return;
 }
 if(act==="corrections"){await mc377ReverseOpen(id);return;}
 if(act==="close-dialog"||act==="previous-dialog"){if(busy)return;historySequence++;dismissDialog();return;}
 if(act==="menu"){
  const root=$('mc158layer');
  if(!root.querySelector('.mc158sidebar'))return;
  if(matchMedia('(max-width:850px)').matches)setMenu(!root.classList.contains('mc373-menu-open'));
  else{root.classList.toggle('mc373-collapsed');syncHeader();}
  return;
 }
 if(act==="profile"){close();window.cc166OpenProfile?.(()=>window.mc158Open());return;}
 if(act==="activation"){close();window.cc166OpenBusiness?.('MI_COCHERA');return;}
 if(act==="previous-section"){
  const prior=sectionHistory.pop();if(!prior)return;
  clearTimeout(searchTimer);
  ({section,filter,cartState,listPage,selectedCartId}=prior);
  $('mc158search').value=filter;
  await load(false);
  ($('mc158body').querySelector('[data-action=previous-section]')||$('mc158layer').querySelector('.mc158head [data-action=menu]'))?.focus({preventScroll:true});
  return;
 }
 if(act==="reset-list"){
  $('mc158search').value='';filter='';cartState='ALL';listPage=0;
  clearTimeout(searchTimer);await updateResults();return;
 }
 if(act==="nav"){
  const next=btn.dataset.view;
  setMenu(false);
  if(section===next&&!btn.dataset.state)return;
  clearTimeout(searchTimer);
  if(section!==next||cartState!==btn.dataset.state)rememberSection();
  section=next;cartState=btn.dataset.state||'ALL';listPage=0;filter='';$('mc158search').value='';
  $('mc158layer').scrollTop=0;
  await load(false);return;
 }
 if(act==="page-prev"||act==="page-next"){
  const next=listPage+(act==='page-next'?1:-1);
  if(next<0||next*pageSize()>=serverTotal||$('mc158rows')?.getAttribute('aria-busy')==='true')return;
  clearTimeout(searchTimer);listPage=next;await updateResults();
  if(sameLogin(login,actor)&&$('mc158rows'))$('mc158rows').closest('.mc158panel')?.scrollIntoView({block:'start'});
  return;
 }
 if(act==="export"){const lines=[['Moneda','Alquiler registrado hoy','Ventas registradas hoy','Pagos recibidos hoy','Deuda pendiente'],...workspaceSummary.map(s=>[s.currency,s.rent_today,s.product_today,s.paid_today,s.debt])];const blob=new Blob(['\uFEFF'+lines.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download='mi-cochera-resumen.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
 if(act==='collect'){
  const cart=carts.find(c=>Number(c.id)===Number(btn.dataset.id));if(!cart)return;
  selectCartData(cart);openCartAction(Number(cart.id),'payment');return;
 }
 if(act==="select-cart"){const cart=carts.find(c=>Number(c.id)===id);if(!cart)return;selectCartData(cart);drawer('Ficha del carrito','<div class="mc158detail-actions-scope" data-detail-cart="'+id+'">'+selectedDetail()+'</div>');return;}
 if(act==='pick-sale'||act==='pick-payment'){openCartPicker(act==='pick-sale'?'sale':'payment');return;}
 if(act==="close-module"){returnToPublicHome();return;}
 if(act==="reload"){
  if(btn.disabled)return;
  clearTimeout(searchTimer);btn.disabled=true;btn.setAttribute('aria-busy','true');
  try{await load();}finally{btn.disabled=false;btn.removeAttribute('aria-busy');}
  return;
 }
 if(act==="new"){newCart();return;}
 if(act==="currency"){
  const currentCurrency=account.currency||"PEN";
  const options=Object.entries(countryMeta).filter(([,meta])=>allCartCount===0||meta[2]===currentCurrency).map(([code,meta])=>'<option value="'+code+'" data-currency="'+meta[2]+'" '+((account.country||"PE")===code?"selected":"")+'>'+meta[0]+' '+meta[1]+' · '+meta[2]+'</option>').join("");
  drawer("País y moneda de tu negocio",'<form id="mc158config"><p class="mc158config-intro">Cada RESELLER configura una sola moneda de operación compartida por MI COCHERA, MI ALQUILER y COBRA YA. Los importes se registran directamente en esa moneda; no hay conversión cambiaria ni afecta STREAM BULL’S.</p><label>País de operación<select name="country" required>'+options+'</select></label><div class="mc158currency-preview"><small>MONEDA DE OPERACIÓN DE LOS TRES MÓDULOS</small><strong id="mc158currencyPreview">'+esc(currentCurrency)+'</strong><input type="hidden" name="currency" value="'+esc(currentCurrency)+'"></div>'+(allCartCount?'<p class="mc158config-lock">La moneda es compartida por los tres módulos. Si ya existen importes en otra moneda, el sistema impedirá cambiarla para proteger los registros históricos. No se realizan conversiones.</p>':'<p class="mc158config-lock">Configura el país y la moneda antes de registrar importes en cualquiera de los tres módulos. Después, el sistema protegerá la moneda para conservar la integridad de los saldos.</p>')+'<button type="submit">Guardar país y moneda</button></form>');return;
 }
 if(act==="bonuses"){close();window.cc166OpenAdminBonuses?.();return;}
 if(act==="wallet"){close();window.cc166OpenWallet?.("summary",()=>window.mc158Open());return;}
 if(['bonus','retire','reactivate'].includes(act)){
  if(busy)return;const actor=ses()?.userId,login=ses();
  const question=act==='bonus'?'¿Usar S/ 15 del bono ADMIN para activar 30 días?':act==='retire'?'Se detendrán los cargos diarios futuros. La deuda histórica permanecerá.':'¿Reactivar este carrito conservando su historial?';
  if(!confirm(question))return;busy=true;btn.disabled=true;
  try{
   if(act==='bonus')await api('rpc/mc_activate_with_bonus',{p_request:crypto.randomUUID()});
   else await api('rpc/mc_change_cart_state',{p_cart:id,p_new_state:act==='retire'?'RETIRED':'ACTIVE'});
   if(!sameLogin(login,actor))return;
   if(act!=='bonus')clearDialogs();
   await reloadSaved(act==='retire'?'Carrito retirado. Se conserva su historial.':act==='reactivate'?'Carrito reactivado.':'Membresía activada.');
  }finally{busy=false;btn.disabled=false;}
  return;
 }
 if(act==="whatsapp"){
  const cart=carts.find(c=>Number(c.id)===id)||(Number(selectedData?.id)===id?selectedData:null);if(!cart)return;
  const owner=person(cart.owner_person_id),worker=person(cart.worker_person_id);
  const candidates=[owner,worker].map(person=>{let digits=String(person.phone||'').replace(/[^0-9]/g,'');if(/^9[0-9]{8}$/.test(digits))digits='51'+digits;return {person,digits};});
  const choice=candidates.find(item=>/^[1-9][0-9]{9,14}$/.test(item.digits));
  if(!choice){note('Registra un WhatsApp válido del propietario o trabajador, con código de país.');return;}
  const recipient=choice.person,digits=choice.digits;
  const due=Math.max(0,balance(id));
  const text="Hola, "+(recipient.full_name||"cliente")+". Te escribimos por tu carrito C-"+String(id).padStart(3,"0")+" ("+(cart.alias||cart.business_type||"Mi Cochera")+"). "+(due>0?"Tu saldo pendiente es "+currency(due,cart.currency)+". ":"No registramos deuda pendiente. ")+"Por favor, comunícate con el responsable de tu cochera. Mensaje preparado por tu administrador desde MI COCHERA | CLAN CARTAN.";
  const link='https://wa.me/'+digits+'?text='+encodeURIComponent(text);
  const opened=window.open(link,'_blank','noopener,noreferrer');
  if(!opened){const status=$('mc158dialogStatus')||$('mc158notice');if(status){status.textContent='Si WhatsApp no se abrió, utiliza este enlace: ';const a=document.createElement('a');a.href=link;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Abrir WhatsApp';status.append(a);status.scrollIntoView({block:'nearest'});}}
  return;
 }
 if(act==="payment"||act==="sale"){openCartAction(id,act);return;}
 if(act==="calendar"){await mc376Open(id);return;}
 if(act==="history"){const c=carts.find(c=>Number(c.id)===id)||selectedData;const d=drawer('Historial · '+(c?.alias||'C-'+id),'<div id="mc373history">Consultando movimientos…</div>');await movementPage(id,0,d.querySelector('#mc373history'));return;}

 }catch(e){if(sameLogin(login,actor))note("Error: "+String(e.message||e));}
}
async function refreshHomeWallet(){
 const label=$("mc158-home-wallet"),current=ses();
 if(!label)return;
 label.setAttribute('data-cc-wallet-amount','');
 if(!current?.jwt){label.textContent="S/ --";return;}
 const userId=current.userId,login=current;
 try{
  const uid=encodeURIComponent(userId);
  const wallet=await api('rpc/cc_finance_wallet');
  if(!sameLogin(login,userId))return;
  if(wallet?.available_pen==null||!Number.isFinite(Number(wallet.available_pen)))throw Error('Saldo sin verificar');
  label.textContent=currency(Number(wallet.available_pen),'PEN');
 }catch(_){if(sameLogin(login,userId))label.textContent="S/ --";}
}
function mountHomeBadge(){
 const host=$("cc95-user");
 if(!host)return;
 const watcher=new MutationObserver(()=>void refreshHomeWallet());
 watcher.observe(host,{attributes:true,attributeFilter:["style"]});
 if(ses()?.jwt)void refreshHomeWallet();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mountHomeBadge);else mountHomeBadge();
document.addEventListener('cc192-session-ended',()=>{loadSequence++;sectionHistory.length=0;ownerId=null;account=null;carts=[];moves=[];people=[];walletAvailable=null;filter='';cartState='ALL';selectedData=null;workspaceSummary=[];selectedCartId=null;close();const body=$('mc158body');if(body)body.textContent='Inicia sesión para abrir MI COCHERA.';});
matchMedia('(max-width:850px)').addEventListener('change',()=>{if($('mc158layer')?.style.display!=='none'&&account&&active()){setMenu(false);listPage=0;void load(false).catch(err=>note(err.message));}});
const mc376Style=document.createElement("style");mc376Style.textContent=".mc376-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:12px 0}.mc376-head button{min-width:38px}.mc376-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}.mc376-grid>b{text-align:center;font-size:12px}.mc376-day{border:1px solid transparent;border-radius:9px;min-height:37px;padding:4px;font-weight:600;cursor:pointer;color:#17212b}.mc376-paid{background:#bbf7d0}.mc376-due{background:#fecaca}.mc376-partial{background:#fde68a}.mc376-none{background:#e5e7eb}.mc376-selected{outline:2px solid #6366f1;outline-offset:1px}.mc376-legend{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0;font-size:12px}.mc376-info{border:1px solid #d4d4d8;border-radius:12px;padding:12px;margin-bottom:14px}.mc376-info p{margin:7px 0;font-size:13px}.mc376-help{font-size:12px;opacity:.8;line-height:1.5}.mc376-grid button:focus-visible{outline:3px solid #4f46e5}";document.head.append(mc376Style);
window.mc158Open=open;
window.mc158Close=close;
})();
