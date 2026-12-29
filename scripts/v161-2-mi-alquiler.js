/* CLAN CARTAN · MI ALQUILER V161.2 · persistencia protegida de unidades, inquilinos y contratos.
 * Se carga sobre la interfaz V161.1. No crea pagos, recargas ni mensajes de WhatsApp.
 */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const session=()=>window.CC_V53_SESSION;
const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const money=(n,c)=>window.ccFormatBusinessCurrency?window.ccFormatBusinessCurrency(n,c):'S/ '+Number(n||0).toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2});
const isoToday=()=>{let p=new Intl.DateTimeFormat('en-US',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());let t=Object.fromEntries(p.map(x=>[x.type,x.value]));return t.year+'-'+t.month+'-'+t.day;};
const api=(path,method,body)=>window.cc80.api(path,method,body);
const rpc=(name,body)=>api('rpc/'+name,'POST',body||{});
function withDeadline(promise,label,ms=15000){
 let timer;
 return Promise.race([
  Promise.resolve(promise),
  new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(label+' tardó demasiado. Comprueba la conexión y pulsa Reintentar.')),ms);})
 ]).finally(()=>clearTimeout(timer));
}
let generation=0,searchQuery='',listPage=0,propertyScope='',statusScope='';
const clean=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const matches=v=>clean(searchQuery).split(' ').filter(Boolean).every(x=>clean(v).includes(x));
const pageItems=items=>items.slice(listPage*8,listPage*8+8);
function pages(items){return '<div class="ma388-pages"><span>'+items.length+(items.length===1?' resultado':' resultados')+'</span>'+(items.length>8?'<button type="button" data-ma-action="prev-page" '+(!listPage?'disabled':'')+'>Anterior</button><span>Página '+(listPage+1)+'</span><button type="button" data-ma-action="next-page" '+((listPage+1)*8>=items.length?'disabled':'')+'>Siguiente</button>':'')+'</div>';}
let account=null,properties=[],units=[],tenants=[],leases=[],events=[],area='inmuebles',loading=false,busy=false,uid=null;
function reset(){generation++;pendingLoad=null;searchQuery='';listPage=0;propertyScope='';statusScope='';account=null;properties=[];units=[];tenants=[];leases=[];events=[];uid=null;}
const ucode=u=>u?.code||((u?.kind==='LOCAL'?'L-':'H-')+String(u?.serial||0).padStart(3,'0'));
const tenancy=id=>tenants.find(t=>t.id===id)||{};
const unit=id=>units.find(u=>Number(u.id)===Number(id))||{};
const prop=id=>properties.find(p=>Number(p.id)===Number(id))||{};
const currentLease=id=>leases.find(l=>Number(l.unit_id)===Number(id)&&l.state==='ACTIVE');
const inPropertyScope=u=>!propertyScope||String(u.property_id)===propertyScope;
const unitStatus=(u,l)=>l?'occupied':u.state==='DISABLED'?'disabled':u.state==='CLEANING'?'cleaning':'free';
const stateOptions=[['free','Libres','✓'],['occupied','Ocupadas','🔑'],['disabled','Inhabilitadas','⛔'],['cleaning','Por habilitar','○']];
const tenantText=t=>[t?.full_name,t?.document_number,t?.vehicle_plate,t?.whatsapp,String(t?.whatsapp||'').replace(/\D/g,'')].join(' ');
const unitText=u=>[ucode(u),u.alias,u.floor,prop(u.property_id).name,prop(u.property_id).address,tenantText(tenancy(currentLease(u.id)?.tenant_id))].join(' ');
function note(msg,error){const el=$('ma1612dialogstatus')||$('ma1612notice');if(el){el.textContent=String(msg);el.classList.toggle('error',!!error);}else if(error)console.warn('MI ALQUILER: '+msg);}
function section(title,summary,content){return '<div class="ma1612-top"><div><small>MI ALQUILER</small><h3>'+title+'</h3><p>'+summary+'</p></div><button type="button" class="cc-ui-icon-label" data-ma-action="reload" title="Actualizar Mi Alquiler" aria-label="Actualizar Mi Alquiler">'+(window.CCIcons?.svg('refresh')||'↻')+' Actualizar</button></div><p id="ma1612notice" role="status"></p>'+content;}
// Preserve pending reads and saves only while the original login is active.
const sameLogin=(login,actor)=>session()===login&&!!login?.jwt&&login.userId===actor;
async function refresh(seq){
 const s=session();if(!s?.jwt||!s.userId){reset();throw Error('Inicia sesión para acceder a MI ALQUILER');}
 const actor=s.userId,login=s,current=()=>generation===seq&&sameLogin(login,actor);
 await window.ccLoadBusinessCurrency?.();
 if(!current())return;
 const raw=await withDeadline(rpc('ma_ensure_account'),'La verificación de tu cuenta');
 if(!current())return;uid=actor;
 account=Array.isArray(raw)?raw[0]:raw;
 if(!account||typeof account.active!=='boolean')throw Error('Respuesta de membresía no válida');
 if(!account.active){properties=[];units=[];tenants=[];leases=[];events=[];return;}
 const filter='&reseller_id=eq.'+encodeURIComponent(uid);
 const paths=[
  'ma_properties?select=*&order=id.asc'+filter,
  'ma_units?select=*&order=id.asc'+filter,
  'ma_tenants?select=*&order=created_at.desc'+filter,
  'ma_leases?select=*&order=created_at.desc'+filter,
  'ma_lease_events?select=*&order=created_at.desc&limit=500'+filter
 ];
 const rows=await withDeadline(Promise.all(paths.map(p=>api(p))),'La consulta de habitaciones y contratos');
 if(!current())return;
 if(rows.some(x=>!Array.isArray(x)))throw Error('Respuesta de datos no válida. Reintenta la consulta.');
 if(rows.slice(0,4).some(x=>x.length>=1000))throw Error('La cartera supera el límite de esta vista. No se mostrarán listados incompletos. Contacta al administrador para habilitar consulta por páginas.');
 [properties,units,tenants,leases,events]=rows;
}
function locked(){
 const admin=account?.role==='ADMIN';
 let status=account?.suspended?'Cuenta suspendida':account?.subscription_until?'Suscripción vencida':'Pendiente de activación';
 return section('Acceso a MI ALQUILER','La información de cada RESELLER está protegida.',
 '<div class="ma1612-locked"><strong>'+esc(status)+'</strong><p>Tu cuenta '+esc(account?.invite_code||'')+' permanece registrada y su información histórica se conservará. La membresía puede renovarse con un bono autorizado o saldo real verificado. No se acreditan recargas desde esta pantalla.</p>'+ (admin?'<p>ADMIN podrá operar sus propios inmuebles.</p>':'')+'</div>');
}
function actionButton(name,label,extra=''){
 const actionIcons={'new-property':'building','new-tenant':'profile','new-lease':'document','edit-property':'building','room':'document','new-unit':'plus','ready':'check','disable':'close'};
 const icon=window.CCIcons?.svg(actionIcons[name]||(label.startsWith('＋ ')?'plus':''));
 const content=icon?icon+label.replace(/^＋ /,''):label;
 return '<button type="button" data-ma-action="'+name+'" '+(icon?'class="cc-ui-icon-label" ':'')+extra+'>'+content+'</button>';
}
function renderProperties(){
 if(propertyScope&&!properties.some(p=>String(p.id)===propertyScope))propertyScope='';
 const scoped=units.filter(inPropertyScope);
 const rooms=scoped.filter(u=>u.kind==='HABITACION').length;
 const counts={free:0,occupied:0,disabled:0,cleaning:0};
 const matchingByProperty=new Map();
 for(const u of scoped){
  const status=unitStatus(u,currentLease(u.id));
  counts[status]++;
  if(statusScope&&status!==statusScope||!matches(unitText(u)))continue;
  const id=String(u.property_id);
  if(!matchingByProperty.has(id))matchingByProperty.set(id,[]);
  matchingByProperty.get(id).push(u);
 }
 const displayed=properties.filter(p=>{
  const id=String(p.id);
  if(propertyScope&&id!==propertyScope)return false;
  return matchingByProperty.has(id)||!statusScope&&matches(p.name+' '+p.address);
 });
 listPage=Math.min(listPage,Math.max(0,Math.ceil(displayed.length/8)-1));
 const picker='<label class="ma429-property-picker" for="ma429-property">Inmueble<select id="ma429-property">'+
  '<option value="">Todos los inmuebles</option>'+properties.map(p=>'<option value="'+esc(p.id)+'" '+
   (String(p.id)===propertyScope?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></label>';
 const overview='<section class="ma398-overview ma429-overview" aria-label="Resumen de habitaciones y locales">'+
  '<article><small class="ma398-metric-label">Total de habitaciones y locales</small><strong data-ma429-total>'+scoped.length+
  '</strong><p>'+rooms+' '+(rooms===1?'habitación':'habitaciones')+' · '+(scoped.length-rooms)+' '+(scoped.length-rooms===1?'local':'locales')+'</p></article></section>';
 const stats='<div class="ma1612-stats ma398-stats ma429-stats" role="group" aria-label="Filtrar por estado">'+stateOptions.map(([key,label,icon])=>
  '<button type="button" data-ma-action="filter-status" data-state="'+key+'" aria-pressed="'+String(key===statusScope)+'" aria-controls="ma429-property-list">'+
  '<span aria-hidden="true">'+(window.CCIcons?.svg({free:'check',occupied:'key',disabled:'close',cleaning:'clock'}[key])||icon)+'</span><b>'+counts[key]+'</b><span>'+label+'</span></button>').join('')+'</div>';
 const quick='<div class="ma398-quick" aria-label="Acciones principales">'+actionButton('new-property','＋ Registrar inmueble')+actionButton('new-tenant','＋ Registrar inquilino')+actionButton('new-lease','Crear contrato',counts.free?'':'disabled title="Registra una unidad disponible primero"')+'</div>';
 const blocks=pageItems(displayed).map(p=>{
  const within=units.filter(u=>Number(u.property_id)===Number(p.id));
  const matchesProperty=matchingByProperty.get(String(p.id))||[];
  const registered=within.filter(u=>u.kind==='HABITACION').length;
  const countLabel=registered+(registered===1?' cuarto registrado':' cuartos registrados')+(p.room_count!=null?' de '+p.room_count+' declarados':'');
  return '<article class="ma1612-box"><header><div><h4>'+esc(p.name)+'</h4><small>'+esc(p.address||'Sin dirección')+'</small><small>'+esc(countLabel)+'</small></div><div class="ma1612-actions">'+actionButton('edit-property','Editar inmueble','data-property="'+p.id+'"')+actionButton('new-unit','＋ Cuarto/local','data-property="'+p.id+'"')+'</div></header>'+
  (matchesProperty.length?'<div class="ma1612-list">'+matchesProperty.map(u=>{
   const l=currentLease(u.id),t=l?tenancy(l.tenant_id):{};
   const local=u.kind==='LOCAL';
   const tone=unitStatus(u,l);
   const label=l?(local?'Ocupado':'Ocupada'):u.state==='CLEANING'?'Por habilitar':u.state==='DISABLED'?(local?'Inhabilitado':'Inhabilitada'):'Libre';
   const state='<span class="ma428-state" data-state="'+tone+'">'+({occupied:'🔑',disabled:'⛔',cleaning:'○',free:'✓'})[tone]+' '+label+'</span>';
   return '<div class="ma1612-line ma428-unit" data-state="'+tone+'"><div><strong>'+esc(ucode(u))+' · '+esc(u.alias)+'</strong><small>'+esc(local?'Local':'Habitación')+' · Piso '+esc(u.floor||'—')+'</small>'+state+'<small>Día '+money(u.daily_rate,u.currency)+' · Mes '+money(u.monthly_rate,u.currency)+'</small>'+(l?'<small>Inquilino: '+esc(t.full_name||'')+'</small>':'')+'</div><div class="ma1612-actions">'+actionButton('room','Ver ficha','data-unit="'+u.id+'"')+actionButton('edit-unit','Editar ficha','data-unit="'+u.id+'"')+(!l&&u.state!=='READY'?actionButton('ready','Marcar como libre','data-unit="'+u.id+'"'):'')+(!l&&u.state!=='DISABLED'?actionButton('disable','Inhabilitar','data-unit="'+u.id+'"'):'')+'</div></div>';
  }).join('')+'</div>':within.length?'<p>No hay habitaciones ni locales que coincidan con la búsqueda.</p>':'<p>Aún no hay habitaciones ni locales registrados.</p>')+'</article>';
 }).join('');
 return section('Habitaciones y locales','Consulta el total, los estados y las tarifas por inmueble.',picker+overview+stats+quick+'<section id="ma429-property-list" class="ma398-property-list" aria-label="Tus inmuebles">'+pages(displayed)+(blocks||(properties.length?'<div class="ma398-empty"><h4>Sin coincidencias</h4><p>Cambia el inmueble, el estado o la búsqueda.</p></div>':'<div class="ma398-empty"><h4>Comienza con tu primer inmueble</h4><p>Después podrás añadir habitaciones o locales, registrar inquilinos y crear contratos.</p></div>'))+'</section>');
}
function renderTenants(){
 const shown=tenants.filter(t=>matches([tenantText(t),...leases.filter(l=>l.tenant_id===t.id).map(l=>unitText(unit(l.unit_id)))].join(' ')));
 const content='<div class="ma1612-actions">'+actionButton('new-tenant','＋ Registrar inquilino')+'</div>'+
 pages(shown)+(shown.length?'<div class="ma1612-list">'+pageItems(shown).map(t=>'<div class="ma1612-line"><div><strong>'+esc(t.full_name)+'</strong><small>'+esc(t.document_type)+' · '+esc(t.document_number)+'</small><small>WhatsApp: '+esc(t.whatsapp||'No registrado')+' · Avisos: '+(t.consent_whatsapp?'Autorizados':'No autorizados')+'</small>'+(t.vehicle_plate?'<small>'+esc(vehicles[t.vehicle_type]||'Vehículo')+' · '+esc(t.vehicle_plate)+'</small>':'')+'</div>'+actionButton('edit-tenant','Editar','data-tenant="'+t.id+'"')+'</div>').join('')+'</div>':'<p>No hay inquilinos registrados todavía.</p>');
 return section('Inquilinos','DNI primero, contacto de WhatsApp y consentimiento individual para avisos de alquiler.',content);
}
function renderLeases(){
 const shown=leases.filter(l=>{const u=unit(l.unit_id),t=tenancy(l.tenant_id);return matches([unitText(u),tenantText(t),l.id,l.state,l.next_due_on].join(' '));});
 const rows=pageItems(shown).map(l=>{const u=unit(l.unit_id),t=tenancy(l.tenant_id);
  return '<article class="ma1612-box"><header><div><h4>'+esc(ucode(u))+' · '+esc(t.full_name||'Inquilino')+'</h4><small>'+esc(l.mode==='DAY'?'Diario':'Mensual')+' · '+money(l.rate,l.currency)+' / '+(l.mode==='DAY'?'día':'mes')+'</small><small>Ingreso: '+esc(l.start_on)+' · Vence: '+esc(l.next_due_on)+'</small><small>Estado: '+esc(l.state==='ACTIVE'?'Activo':'Finalizado')+' · Periodos: '+l.periods+'</small></div>'+
 (l.state==='ACTIVE'?'<div class="ma1612-actions">'+actionButton('services','Luz y agua','data-lease="'+l.id+'"')+actionButton('extend','Ampliar','data-lease="'+l.id+'"')+actionButton('end','Se retira','data-lease="'+l.id+'"')+'</div>':'')+'</header></article>';
 }).join('');
 const recent=events.length?'<details class="ma1612-box"><summary>Historial de contratos ('+events.length+' movimientos)</summary><div class="ma1612-list">'+events.slice(0,100).map(e=>'<div class="ma1612-line"><span>'+esc(e.kind)+' · '+esc(e.created_at?.slice(0,10))+'</span><small>Periodos: '+Number(e.periods_delta||0)+' · Vence '+esc(e.due_after||'—')+'</small></div>').join('')+'</div></details>':'';
 return section('Contratos y vencimientos','Se registran contratos diarios o mensuales; los cobros y medidores se consultan en «Cobros y servicios».',
 '<div class="ma1612-actions">'+actionButton('new-lease','＋ Alquilar habitación/local')+'</div>'+ pages(shown)+(shown.length?rows:'<p>No existen contratos que coincidan.</p>')+recent);
}
function pending(area){return section(area==='finanzas'?'Cobros y servicios':'Avisos y reportes',
 'No se pudo cargar esta sección.',
 '<div class="ma1612-locked"><strong>Recarga la página para volver a cargar el módulo.</strong><p>Tu información permanece guardada.</p></div>');}
function enhance(which,target){
 if(area!==which)listPage=0;area=which;
 if(!target)return;
 if(!session()?.jwt){target.innerHTML=section('Sesión requerida','Inicia sesión en CLAN CARTAN para continuar.','');return;}
 if(loading){target.innerHTML=section('Cargando información','Consultando tus datos protegidos.','<p role="status">Cargando… Si el servidor no responde, aparecerá una opción para reintentar.</p>');return;}
 if(!account){target.innerHTML=section('Acceso a Mi Alquiler','No se ha podido completar la carga de tu cuenta.','<p>Selecciona Reintentar para consultar nuevamente tus inmuebles y contratos.</p>');return;}
 if(!account.active){target.innerHTML=locked();return;}
 if(typeof window.ma1613Enhance==='function' && window.ma1613Enhance(area,target,{account,leases,units,tenants,properties,sessionId:uid})) return;
 if(typeof window.ma1614Enhance==='function' && window.ma1614Enhance(area,target,{account,leases,units,tenants,properties,sessionId:uid})) return;
 target.innerHTML=area==='inmuebles'?renderProperties():area==='inquilinos'?renderTenants():area==='contratos'?renderLeases():pending(area);
}
function rerender(){enhance(area,$('ma1611content'));}
let pendingLoad=null;
function load(){
 const actor=session()?.userId,login=session();
 if(pendingLoad&&pendingLoad.actor===actor&&pendingLoad.login===login)return pendingLoad.promise;
 if(uid!==actor){propertyScope='';statusScope='';account=null;properties=[];units=[];tenants=[];leases=[];events=[];}
 const seq=++generation,current=()=>generation===seq&&sameLogin(login,actor);
 const task=(async()=>{loading=true;rerender();try{await refresh(seq);}catch(e){if(!current())return;account=null;const el=$('ma1611content');if(el)el.innerHTML=section('No se pudieron cargar los datos','Tus registros permanecen guardados.','<p class="ma1612-error">'+esc(e.message||e)+'</p>');}finally{if(current()){loading=false;if(account)rerender();}}})();
 const record={actor,login,promise:task};pendingLoad=record;return task.finally(()=>{if(pendingLoad===record)pendingLoad=null;});
}
function dialog(title,form){
 $('ma1612dialog')?.remove();
 const d=document.createElement('div');d.className='ma1612-dialog';d.id='ma1612dialog';
 d.innerHTML='<section role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><header><h3>'+esc(title)+'</h3><button type="button" data-ma-action="close" aria-label="Cerrar ventana">✕</button></header>'+form+'<p id="ma1612dialogstatus" role="status"></p></section>';
 document.body.append(d);
}
const input=(label,name,type='text',extra='')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" '+extra+' required></label>';
function propertyForm(id){
 const p=prop(id);
 dialog(p.id?'Editar inmueble':'Registrar inmueble','<form data-ma-form="property" data-id="'+esc(p.id||'')+'">'+
  input('Nombre del inmueble','name','text','maxlength="120" value="'+esc(p.name||'')+'"')+
  input('Dirección / referencia','address','text','maxlength="250" value="'+esc(p.address||'')+'"')+
  input('Cantidad de cuartos','rooms','number','min="0" max="1000" step="1" value="'+esc(p.room_count??'')+'"')+
  '<p>Registra después la ficha, ubicación y tarifa de cada cuarto.</p><button type="submit">Guardar inmueble</button></form>');
}
function unitForm(property,id){
 if(!properties.length){note('Primero registra un inmueble.',true);return;}
 const u=unit(id);
 const currency=u.currency||window.CC_BUSINESS_CURRENCY||'PEN';
 const parent=u.id?'':'<label>Inmueble<select name="property" required>'+properties.map(p=>'<option value="'+p.id+'" '+(String(property)===String(p.id)?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></label>';
 const kind='<label>Tipo de unidad<select name="kind"><option value="HABITACION" '+(u.kind==='HABITACION'?'selected':'')+'>Habitación</option><option value="LOCAL" '+(u.kind==='LOCAL'?'selected':'')+'>Local</option></select></label>';
 const rate=(caption,name,value)=>input(caption+' ('+esc(currency)+')',name,'number','min="0" max="100000" step="0.01" value="'+esc(value??0)+'"');
 dialog(u.id?'Editar '+ucode(u):'Registrar cuarto o local','<form data-ma-form="unit" data-id="'+esc(u.id||'')+'">'+
  parent+kind+input('Nombre o alias','alias','text','maxlength="120" value="'+esc(u.alias||'')+'"')+
  '<label>Piso / ubicación<input name="floor" maxlength="40" value="'+esc(u.floor||'')+'"></label>'+
  rate('Tarifa diaria','daily',u.daily_rate)+rate('Tarifa mensual','monthly',u.monthly_rate)+
  '<label>Observaciones<textarea name="observations" maxlength="1000" rows="3">'+esc(u.observations||'')+'</textarea></label>'+
  '<p>Las tarifas se aplican al registrar nuevos contratos.</p><button type="submit">Guardar ficha</button></form>');
}
function roomCard(id){
 const u=unit(id);
 if(!u.id)return;
 const active=currentLease(id),person=active?tenancy(active.tenant_id):null;
 const history=leases.filter(l=>Number(l.unit_id)===Number(id));
 const details='<div class="ma473-room-summary"><p><strong>'+esc(prop(u.property_id).name)+'</strong><small>'+esc(u.floor||'Sin piso registrado')+'</small></p>'+
  '<p><strong>'+money(u.monthly_rate,u.currency)+'</strong><small>Tarifa mensual</small></p>'+
  (person?'<p><strong>'+esc(person.full_name)+'</strong><small>'+esc(person.whatsapp||'Sin número')+'</small></p>':'<p><strong>Sin contrato activo</strong></p>')+'</div>';
 const roomInfo='<details class="cc446-disclosure"><summary>Datos del cuarto</summary>'+
  '<p>Tarifa diaria '+money(u.daily_rate,u.currency)+'</p>'+
  (u.observations?'<p class="ma428-observations"><strong>Observaciones</strong><br>'+esc(u.observations)+'</p>':'')+'</details>';
 const rows=history.map(l=>'<article class="ma1612-line"><div><strong>'+esc(tenancy(l.tenant_id).full_name||'Inquilino')+'</strong><small>'+
  esc(l.start_on)+' → '+esc(l.end_on||l.next_due_on)+' · '+(l.state==='ACTIVE'?'Activo':'Finalizado')+'</small></div>'+
  '<div class="ma1612-actions">'+actionButton('room-history','Movimientos','data-lease="'+esc(l.id)+'"')+
  (l.state==='ACTIVE'?'':actionButton('occupants','Ocupantes','data-lease="'+esc(l.id)+'"'))+'</div></article>').join('');
 const edit=actionButton('edit-unit','Editar ficha','data-unit="'+u.id+'"');
 const payment=active?actionButton('room-payment','Registrar pago','data-lease="'+esc(active.id)+'"'):'';
 const notice=active?actionButton('room-notice','Aviso de pago','data-unit="'+u.id+'"'):'';
 dialog(ucode(u)+' · '+u.alias,'<div class="ma427-room">'+details+'<div class="ma1612-actions">'+(active?payment+notice:edit)+'</div>'+
  '<details class="cc446-disclosure"><summary>Más acciones</summary><div class="ma1612-actions">'+
  (active?edit+actionButton('occupants','Ocupantes','data-lease="'+esc(active.id)+'"')+actionButton('services','Luz y agua','data-lease="'+esc(active.id)+'"'):'')+
  actionButton('unit-revisions','Historial de cambios','data-unit="'+u.id+'"')+'</div></details>'+roomInfo+
  '<details class="cc446-disclosure"><summary>Historial del cuarto ('+history.length+')</summary><div class="ma1612-list">'+
  (rows||'<p>Aún no hay contratos registrados.</p>')+'</div></details></div>');
}
const vehicles={MOTO:'Moto lineal',MOTOCAR:'Motocar / mototaxi',AUTO:'Auto',CAMIONETA:'Camioneta',OTRO:'Otro'};
function unitRevisions(id){
 const u=unit(id);
 if(!u.id)return;
 const actor=session()?.userId,login=session();
 dialog('Historial de cambios · '+ucode(u),actionButton('room','← Volver a la ficha','data-unit="'+esc(id)+'"')+
  '<div class="ma428-occupants"></div>');
 const target=$('ma1612dialog').querySelector('.ma428-occupants');
 const labels={kind:'Tipo',serial:'Número de código',alias:'Nombre',floor:'Piso',daily_rate:'Tarifa diaria',
  monthly_rate:'Tarifa mensual',observations:'Observaciones',state:'Estado',full_name:'Nombre del ocupante',
  document_type:'Tipo de documento',document_number:'Documento',children:'Número de hijos',parks:'Usa cochera',vehicle_type:'Vehículo',vehicle_plate:'Placa'};
 const values={HABITACION:'Habitación',LOCAL:'Local',READY:'Libre',DISABLED:'Inhabilitada',CLEANING:'Por habilitar',true:'Sí',false:'No'};
 const display=(key,value)=>esc((key==='vehicle_type'?vehicles[value]:values[value])??(value==null||value===''?'Sin dato':value));
 async function fetchPage(before=null){
  try{
   const rows=await rpc('ma_unit_revisions_v428',{p_unit:Number(id),p_before:before});
   if(!target.isConnected||!sameLogin(login,actor))return;
   if(!Array.isArray(rows))throw Error('Respuesta inválida');
   target.querySelector('[data-ma428-more]')?.remove();
   if(!rows.length&&!before)target.textContent='Aún no hay cambios registrados.';
   for(const row of rows.slice(0,20)){
    const changes=Object.keys(labels).filter(k=>row.old_values?.[k]!==row.new_values?.[k]);
    const card=document.createElement('article');card.className='ma428-occupant';
    card.innerHTML='<strong>'+esc(row.subject==='OCUPANTE'?'Ocupante':'Habitación o local')+' · '+esc(new Date(row.recorded_at).toLocaleString('es-PE'))+'</strong>'+
     changes.map(k=>'<small>'+labels[k]+': '+display(k,row.old_values[k])+' → '+display(k,row.new_values[k])+'</small>').join('');
    if(changes.length)target.append(card);
   }
   if(rows.length>20){
    const more=document.createElement('button');more.type='button';more.dataset.ma428More='true';more.textContent='Ver cambios anteriores';
    more.onclick=()=>{more.disabled=true;void fetchPage(rows[19].id);};target.append(more);
   }
  }catch(e){if(target.isConnected&&sameLogin(login,actor)){const error=document.createElement('p');error.textContent=String(e.message||e);target.append(error);}}
 }
 void fetchPage();
}
function occupants(leaseId){
 const lease=leases.find(l=>l.id===leaseId);
 if(!lease)return;
 const actor=session()?.userId,login=session();
 dialog('Ocupantes · '+ucode(unit(lease.unit_id)),actionButton('room','← Volver a la ficha','data-unit="'+esc(lease.unit_id)+'"')+
  '<div class="ma428-occupants" role="status">Consultando ocupantes…</div>');
 const target=$('ma1612dialog').querySelector('.ma428-occupants');
 const active=lease.state==='ACTIVE';
 const current=()=>target.isConnected&&sameLogin(login,actor);
 rpc('ma_occupants_v428',{p_lease:leaseId}).then(rows=>{
  if(!current())return;
  if(!Array.isArray(rows))throw Error('Respuesta inválida');
  target.removeAttribute('role');
  target.innerHTML='<p>Titular: <strong>'+esc(tenancy(lease.tenant_id).full_name||'Inquilino')+'</strong></p>'+
   (active?'<button type="button" data-ma428-add>＋ Registrar ocupante</button>':'')+
   (rows.length?rows.map((o,index)=>'<article class="ma428-occupant"><strong>👤 '+esc(o.full_name)+'</strong><small>'+
    esc(o.document_number?o.document_type+' · '+o.document_number:'Registro manual')+' · Hijos: '+Number(o.children||0)+'</small><small>'+
    (o.parks?'🚗 Guarda vehículo en la cochera':'No usa la cochera')+
    (o.vehicle_plate?' · '+esc(vehicles[o.vehicle_type]||'Vehículo')+' · '+esc(o.vehicle_plate):'')+'</small>'+
    (active?'<button type="button" data-ma428-edit="'+index+'">Editar</button>':'')+'</article>').join(''):'<p>Aún no hay fichas de ocupantes registradas.</p>');
  target.querySelector('[data-ma428-add]')?.addEventListener('click',()=>occupantForm(leaseId));
  target.querySelectorAll('[data-ma428-edit]').forEach(b=>b.addEventListener('click',()=>occupantForm(leaseId,rows[Number(b.dataset.ma428Edit)])));
 }).catch(e=>{if(current())target.textContent='No se pudo consultar: '+String(e.message||e);});
}
function occupantForm(leaseId,o={}){
 dialog(o.id?'Editar ocupante':'Registrar ocupante',
  actionButton('occupants','← Ocupantes','data-lease="'+esc(leaseId)+'"')+
  '<form data-ma-form="occupant" data-lease="'+esc(leaseId)+'" data-id="'+esc(o.id||'')+'">'+
  '<label>Tipo de documento<select name="kind">'+['DNI','CE','PASSPORT','CEDULA','OTHER'].map(k=>'<option value="'+k+'" '+(o.document_type===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label>'+
  '<label>Número de documento (opcional)<input name="document" maxlength="40" value="'+esc(o.document_number||'')+'"></label>'+
  '<button type="button" data-ma4-dni>Buscar DNI</button><small id="ma4-dni-status" role="status">Puedes buscar por DNI o escribir el nombre.</small>'+
  input('Nombres y apellidos','name','text','maxlength="160" value="'+esc(o.full_name||'')+'"')+
  input('Número de hijos','children','number','min="0" max="99" step="1" value="'+Number(o.children||0)+'"')+
  '<label class="ma1612-checkbox"><input type="checkbox" name="parks" '+(o.parks?'checked':'')+'> Guarda vehículo en la cochera</label>'+
  '<label>Tipo de vehículo<select name="vehicle_type"><option value="">Sin vehículo</option>'+
  Object.entries(vehicles).map(([k,label])=>'<option value="'+k+'" '+(o.vehicle_type===k?'selected':'')+'>'+label+'</option>').join('')+
  '</select></label><label>Placa<input name="vehicle_plate" maxlength="12" value="'+esc(o.vehicle_plate||'')+'"></label>'+
  '<button type="submit">Guardar ocupante</button></form>');
}
function contractDate(start,period,mode='MONTH'){
 const [y,m,d]=String(start).split('-').map(Number);
 if(!y||!m||!d||!Number.isSafeInteger(period)||period<0)return '';
 const date=mode==='DAY'?new Date(Date.UTC(y,m-1,d+period)):new Date(Date.UTC(y,m-1+period,1));
 if(mode!=='DAY')date.setUTCDate(Math.min(d,new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate()));
 return date.toISOString().slice(0,10);
}
window.ma426ContractDate=contractDate;
function tenantForm(id){const t=tenants.find(x=>x.id===id)||{};
 dialog(t.id?'Editar inquilino':'Registrar inquilino','<p>Primero ingresa el DNI y pulsa Buscar. Se reutilizan los datos guardados antes de consultar API Perú.</p><form data-ma-form="tenant" data-id="'+esc(id||'')+'">'+input('Número de documento (DNI primero)','document','text','maxlength="40" value="'+esc(t.document_number||'')+'" '+(t.id?'readonly':''))+'<button type="button" data-ma4-dni>Buscar DNI</button>'+'<label>Tipo de documento<select name="kind">'+['DNI','CE','PASSPORT','CEDULA','OTHER'].map(k=>'<option value="'+k+'" '+(t.document_type===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label><small id="ma4-dni-status" role="status">Primero se busca en tu cartera; si no existe, se consulta API Perú según autorización y cupo.</small>'+input('Nombres y apellidos','name','text','maxlength="160" value="'+esc(t.full_name||'')+'"')+'<label>WhatsApp del inquilino (con código de país)<input name="whatsapp" type="tel" maxlength="20" value="'+esc(t.whatsapp||'')+'" placeholder="+51987654321"></label><label class="ma1612-checkbox"><input type="checkbox" name="consent" '+(t.consent_whatsapp?'checked':'')+'> Autoriza recibir recordatorios del alquiler por WhatsApp.</label><p>La consulta de DNI desde servidor permite completar el nombre. Si no hay cupo o autorización, registra manualmente. El WhatsApp lo proporciona el RESELLER.</p><details class="ma426-vehicle" '+(t.vehicle_plate?'open':'')+'><summary>Vehículo (opcional)</summary><label>Tipo<select name="vehicle_type"><option value="">Sin vehículo</option>'+Object.entries(vehicles).map(([k,label])=>'<option value="'+k+'" '+(t.vehicle_type===k?'selected':'')+'>'+label+'</option>').join('')+'</select></label><label>Placa<input name="vehicle_plate" maxlength="12" value="'+esc(t.vehicle_plate||'')+'"></label></details><button type="submit">Guardar inquilino</button></form>');}
function leaseForm(){const free=units.filter(u=>(area!=='inmuebles'||inPropertyScope(u))&&u.state==='READY'&&!currentLease(u.id)),options=free.map(u=>'<option value="'+u.id+'">'+esc(ucode(u))+' · '+esc(u.alias)+' · Día '+money(u.daily_rate,u.currency)+' / Mes '+money(u.monthly_rate,u.currency)+'</option>').join('');
 if(!free.length||!tenants.length){note('Necesitas una habitación/local disponible y al menos un inquilino.',true);return;}
 dialog('Nuevo contrato de alquiler','<form data-ma-form="lease"><label>Habitación o local<select name="unit" required>'+options+'</select></label><label>Inquilino<select name="tenant" required>'+tenants.map(t=>'<option value="'+t.id+'">'+esc(t.full_name)+' · '+esc(t.document_number)+'</option>').join('')+'</select></label><label>Modalidad<select name="mode"><option value="MONTH">Mensual</option><option value="DAY">Por día</option></select></label><label>Fecha de ingreso<input type="date" name="start" max="'+isoToday()+'" value="'+isoToday()+'" required></label><p>La tarifa se toma de la habitación o local al crear el contrato. Abonos y garantías se registran aparte en «Cobros y servicios».</p><button type="submit">Registrar contrato</button></form>');}
async function onClick(e){const b=e.target.closest('[data-ma-action]');if(!b)return;e.preventDefault();const act=b.dataset.maAction;
 if(act==='prev-page'||act==='next-page'){listPage=Math.max(0,listPage+(act==='next-page'?1:-1));rerender();return;}
 if(act!=='close'&&act!=='reload'&&(!account?.active||uid!==session()?.userId)){note('Renueva tu acceso antes de continuar.',true);return;}
 if(act==='close'){$('ma1612dialog')?.remove();return;}
 if(act==='go-area'){const next=b.dataset.targetArea;if(!['inmuebles','inquilinos','contratos'].includes(next))return;document.querySelector('.ma1611-nav [data-area="'+next+'"]')?.click();if(next==='inmuebles')document.querySelector('.ma398-property-list')?.scrollIntoView({block:'start',behavior:'auto'});return;}
 if(act==='filter-status'){
  const state=b.dataset.state;
  statusScope=statusScope===state?'':state;listPage=0;rerender();
  $('ma1611content')?.querySelector('[data-ma-action="filter-status"][data-state="'+state+'"]')?.focus({preventScroll:true});
  return;
 }
 if(act==='new-property'||act==='edit-property'){propertyForm(b.dataset.property);return;}
 if(act==='new-unit'||act==='edit-unit'){unitForm(b.dataset.property,b.dataset.unit);return;}
 if(act==='room'){roomCard(b.dataset.unit);return;}
 if(act==='occupants'){occupants(b.dataset.lease);return;}
 if(act==='unit-revisions'){unitRevisions(b.dataset.unit);return;}
 if(act==='room-payment'){window.ma1613OpenPayment?.(b.dataset.lease,{account,leases,units,tenants,properties,sessionId:uid});return;}
 if(act==='room-history'){window.ma1613OpenHistory?.(b.dataset.lease,{account,leases,units,tenants,properties,sessionId:uid});return;}
 if(act==='room-notice'){
  $('ma1612dialog')?.remove();
  document.querySelector('.ma1611-nav [data-area="avisos"]')?.click();
  const search=$('ma388search');
  if(search){search.value=ucode(unit(b.dataset.unit));search.dispatchEvent(new Event('input',{bubbles:true}));}
  return;
 }
 if(act==='new-tenant'){tenantForm(null);return;}
 if(act==='edit-tenant'){tenantForm(b.dataset.tenant);return;}
 if(act==='new-lease'){leaseForm();return;}
 if(act==='services'){window.ma1613OpenServices?.(b.dataset.lease,{account,leases,units,tenants,properties,sessionId:uid});return;}
 if(busy)return;
 try{
  busy=true;b.disabled=true;
  if(act==='reload'){await load();return;}
  if(act==='extend'){
   const lease=leases.find(l=>l.id===b.dataset.lease);if(!lease)throw Error('Contrato no disponible.');
   dialog('Ampliar contrato','<form data-ma-form="extend" data-lease="'+esc(lease.id)+'"><p>'+esc(ucode(unit(lease.unit_id)))+' · '+esc(tenancy(lease.tenant_id).full_name)+'<br>Vencimiento actual: '+esc(lease.next_due_on)+'</p>'+input(lease.mode==='DAY'?'Días adicionales':'Meses adicionales','periods','number','min="1" max="365" step="1" value="1"')+'<output class="ma426-preview" data-ma426-due></output><button type="submit">Confirmar ampliación</button></form>');const form=$('ma1612dialog').querySelector('form');
   const preview=()=>{const count=Number(form.elements.periods.value);
    form.querySelector('[data-ma426-due]').textContent=count>0&&count<=365&&Number.isInteger(count)?'Nuevo vencimiento: '+contractDate(lease.start_on,Number(lease.periods)+count,lease.mode):'Indica los períodos adicionales.';};
   form.addEventListener('input',preview);preview();return;
  }
  if(act==='end'){
   if(!window.confirm('¿Confirmar retiro? Podrás habilitar la habitación o el local después del retiro. El historial se conserva.'))return;
   await rpc('ma_end_lease',{p_lease:b.dataset.lease});window.ma1613Invalidate?.();window.ma1614Invalidate?.();await load();return;
  }
  if(act==='ready'||act==='disable'){
   await rpc('ma_set_unit_state',{p_unit:Number(b.dataset.unit),p_state:act==='ready'?'READY':'DISABLED'});await load();return;
  }
 }catch(err){note(err.message||err,true);}finally{busy=false;b.disabled=false;}
}
async function onSubmit(e){const form=e.target.closest('[data-ma-form]');if(!form)return;e.preventDefault();if(busy)return;
 if(!account?.active||uid!==session()?.userId)return;const actor=session()?.userId,login=session();
 const v=k=>String(form.elements.namedItem(k)?.value??'').trim();const btn=form.querySelector('[type=submit]');const ds=$('ma1612dialogstatus');
 const label=btn?.textContent;
 busy=true;form.setAttribute('aria-busy','true');
 if(btn){btn.disabled=true;btn.textContent='Guardando…';}
 if(ds){ds.classList.remove('error');ds.textContent='Guardando…';}
 try{
  const kind=form.dataset.maForm;
  let newLease=null;
  if(kind==='extend'){const count=Number(v('periods'));if(!Number.isInteger(count)||count<1||count>365)throw Error('Indica un número entero entre 1 y 365.');await rpc('ma_extend_lease',{p_lease:form.dataset.lease,p_more:count});}
  if(kind==='property')await rpc('ma_save_property_v427',{p_id:form.dataset.id?Number(form.dataset.id):null,p_name:v('name'),p_address:v('address'),p_rooms:Number(v('rooms'))});
  if(kind==='unit'){
   const values={p_alias:v('alias'),p_floor:v('floor'),p_daily:Number(v('daily')),p_monthly:Number(v('monthly')),p_observations:v('observations')};
   if(form.dataset.id)await rpc('ma_update_unit_v428',{p_unit:Number(form.dataset.id),p_kind:v('kind'),...values});
   else await rpc('ma_add_unit_v428',{p_property:Number(v('property')),p_kind:v('kind'),...values});
  }
  if(kind==='occupant'){
   const parks=form.elements.parks.checked,vehicle=v('vehicle_type'),plate=v('vehicle_plate').toUpperCase().replace(/ +/g,'');
   if(vehicle?!/^[A-Z0-9-]{3,12}$/.test(plate):parks||!!plate)throw Error('Selecciona el tipo de vehículo e indica su placa.');
   await rpc('ma_save_occupant_v428',{p_id:form.dataset.id||null,p_lease:form.dataset.lease,p_name:v('name'),
    p_document_type:v('kind'),p_document_number:v('document')||null,p_children:Number(v('children')),p_parks:parks,
    p_vehicle_type:vehicle||null,p_vehicle_plate:plate||null});
   if(sameLogin(login,actor))occupants(form.dataset.lease);
   return;
  }
  if(kind==='tenant'){
   if(v('kind')==='DNI' && !/^\d{8}$/.test(v('document')))throw Error('El DNI debe tener exactamente 8 dígitos.');
   let phone=v('whatsapp').replace(/\s|\(|\)|-/g,'');if(/^9[0-9]{8}$/.test(phone))phone='+51'+phone;
   const plate=v('vehicle_plate').toUpperCase().replace(/ +/g,'');
   const vehicle=v('vehicle_type');
   if(vehicle?!/^[A-Z0-9-]{3,12}$/.test(plate):!!plate)throw Error('Indica el tipo de vehículo y una placa válida.');
   await rpc('ma_save_tenant_v426',{p_vehicle_type:vehicle||null,p_vehicle_plate:plate||null,p_id:form.dataset.id||null,p_kind:v('kind'),p_number:v('document'),p_name:v('name'),p_whatsapp:phone,p_consent:!!form.elements.namedItem('consent').checked});
  }
  if(kind==='lease')newLease=await rpc('ma_start_lease',{p_unit:Number(v('unit')),p_tenant:v('tenant'),p_mode:v('mode'),p_start:v('start')});
  if(!sameLogin(login,actor))return;
  window.ma1613Invalidate?.();window.ma1614Invalidate?.();form.closest('#ma1612dialog')?.remove();await load();if(!sameLogin(login,actor))return;note('Guardado correctamente.');
  if(kind==='unit'&&form.dataset.id&&sameLogin(login,actor))roomCard(form.dataset.id);
  if(newLease&&v('mode')==='MONTH'&&sameLogin(login,actor)){
   void window.ma1613OpenServices?.(newLease,{account,leases,units,tenants,properties,sessionId:uid});
  }
 }catch(err){if(!sameLogin(login,actor))return;if(ds){ds.classList.add('error');ds.textContent='No se pudo confirmar el guardado: '+String(err.message||err);} }
 finally{busy=false;form.removeAttribute('aria-busy');if(btn){btn.disabled=false;btn.textContent=label;}}
}
function init(){
 document.addEventListener('ma388-search',e=>{searchQuery=e.detail?.query||'';listPage=0;if(['inmuebles','inquilinos','contratos'].includes(area))rerender();});
 document.addEventListener('cc192-session-ended',()=>{reset();window.ma1613Invalidate?.();window.ma1614Invalidate?.();const el=$('ma1611content');if(el)el.textContent='Inicia sesión para continuar.';});
 document.addEventListener('click',onClick);
 document.addEventListener('submit',onSubmit);
 document.addEventListener('change',e=>{
  if(e.target.id!=='ma429-property')return;
  propertyScope=e.target.value;listPage=0;rerender();
  $('ma429-property')?.focus({preventScroll:true});
 });
 const layer=$('ma1611layer');if(layer&&!layer.hidden)void load();
 document.addEventListener('click',e=>{if(e.target.closest('#cc54logout'))reset();},true);
}
// No redeclarar la sesión original ni alterar otros módulos.
window.ma1612Enhance=enhance;
window.ma1612OnOpen=()=>load();
window.ma1612Reset=reset;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
