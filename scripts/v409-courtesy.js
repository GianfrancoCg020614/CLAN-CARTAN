(() => {
 'use strict';

 const businesses = new Map([
  ['COBRA_YA','COBRA YA'], ['MI_COCHERA','MI COCHERA'], ['MI_ALQUILER','MI ALQUILER']
 ]);
 const format = new Intl.DateTimeFormat('es-PE',{dateStyle:'medium',timeZone:'America/Lima'});
 const limaDate = new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'America/Lima'});

 function element(tag,text){
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  return node;
 }
 function button(label,primary=false){
  const control=element('button',label);
  control.type='button';
  control.className=primary?'cc166-primary':'cc166-secondary';
  return control;
 }
 function dateField(label,value){
  const field=element('label',label);
  const input=element('input');
  input.type='date';
  input.required=true;
  input.min=limaDate.format(new Date());
  if(value&&new Date(value)>=new Date(input.min+'T00:00:00-05:00'))input.value=limaDate.format(new Date(value));
  field.append(input);
  return {field,input};
 }
 function endOfLimaDay(value){
  return value?new Date(Date.parse(value+'T00:00:00-05:00')+86400000).toISOString():null;
 }
 function lastDay(value){return new Date(Date.parse(value)-1);}

 function accessPreview(name,free){
  const item=element('li');
  const state=element('span',free?'Ingreso gratis':'Activación pagada');
  state.className='cc409-state';
  state.dataset.active=String(free);
  item.append(element('strong',name),state);
  return item;
 }

 function mount(host,{api,target=null}){
  const session=window.CC_V53_SESSION;
  const cards=element('div');
  cards.className='cc409-grid';
  const status=element('p');
  status.setAttribute('role','status');
  host.append(status);
  const preview=element('details');
  preview.className='cc413-preview';
  const accessList=element('ul');
  if(!target){
   preview.hidden=true;
   preview.append(element('summary','Ver como nuevo usuario'),
    element('p','Así se muestran los accesos con la configuración guardada.'),accessList);
   host.append(preview);
  }
  host.append(cards);
  let pending=false,attempt=null;

  async function request(params,success){
   if(pending||!host.isConnected||window.CC_V53_SESSION!==session)return;
   pending=true;
   cards.inert=true;
   status.textContent=success?'Guardando…':'Consultando cortesías…';
   try{
    if(params.p_action!=='read'){
     const intent=JSON.stringify(params);
     if(attempt?.intent!==intent)attempt={intent,id:crypto.randomUUID()};
     params={...params,p_request:attempt.id};
    }
    const rows=await api('rpc/cc409_admin_courtesy','POST',{p_user:target,...params});
    if(!host.isConnected||window.CC_V53_SESSION!==session)return;
    if(!Array.isArray(rows)||rows.length!==businesses.size||
       ![...businesses.keys()].every(service=>rows.filter(row=>row.service===service).length===1)){
     throw Error('No se pudo verificar la respuesta');
    }
    attempt=null;
    draw(rows);
    status.textContent=success||'';
   }catch(error){
    if(!host.isConnected||window.CC_V53_SESSION!==session)return;
    status.textContent='No se pudo confirmar: '+(error.message||'vuelve a intentarlo');
    if(!cards.childElementCount){
     const retry=button('Reintentar');
     retry.onclick=()=>{retry.remove();void request({p_action:'read'});};
     cards.append(retry);
    }
   }finally{
    pending=false;
    cards.inert=false;
   }
  }

  function draw(rows){
   if(!target){
    const entries=rows.map(row=>accessPreview(businesses.get(row.service),row.registration_enabled));
    entries.push(accessPreview('STREAM BULL’S',false));
    accessList.replaceChildren(...entries);
    preview.hidden=false;
   }
   cards.replaceChildren();
   for(const row of rows){
    const service=row.service;
    const card=element('section');
    card.className='cc166-card cc409-card';
    card.append(element('h3',businesses.get(service)));
    const mutate=(action,values,message)=>void request({p_action:action,p_service:service,...values},message);
    const state=element('p');
    state.className='cc409-state';
    state.dataset.active=String(target?row.active:row.registration_enabled);
    card.append(state);

    if(target){
     state.textContent=row.active
      ?row.ends_at?'Cortesía hasta el '+format.format(lastDay(row.ends_at)):'Cortesía activa sin vencimiento'
      :'Sin cortesía activa';
     const grant=button(row.active?'Quitar fecha de fin':'Dar sin vencimiento',!row.active);
     grant.onclick=()=>mutate('grant',{p_until:null},'Cortesía guardada');
     if(!row.active)card.append(grant);
     const dates=element('details');
     dates.append(element('summary',row.active?'Cambiar fecha de fin':'Dar hasta una fecha'));
     const {field,input}=dateField('Último día de cortesía',row.active&&row.ends_at?lastDay(row.ends_at):null);
     const save=button('Guardar fecha',true);
     save.onclick=()=>{
      if(input.reportValidity())mutate('grant',{p_until:endOfLimaDay(input.value)},'Cortesía guardada');
     };
     dates.append(field,save);
     if(row.active&&row.ends_at)dates.append(grant);
     card.append(dates);
     if(row.active){
      const stop=button('Retirar cortesía');
      stop.onclick=()=>{
       if(window.confirm('¿Retirar ahora la cortesía de '+businesses.get(service)+' para este cliente?'))mutate('revoke',{},'Cortesía retirada');
      };
      card.append(stop);
     }
    }else{
     state.textContent=row.registration_enabled?'Nuevos registros: cortesía activa':'Nuevos registros: requieren pago';
     const toggle=button(row.registration_enabled?'Desactivar altas gratis':'Activar altas gratis',!row.registration_enabled);
     toggle.onclick=()=>{
      const action=row.registration_enabled?'Desactivar':'Activar';
      if(window.confirm('¿'+action+' el ingreso gratis para nuevos registros en '+businesses.get(service)+'? Las cortesías ya otorgadas mantienen su vigencia.')){
       mutate('registration',{p_enabled:!row.registration_enabled},
        row.registration_enabled?'Cortesía desactivada para nuevos registros':'Cortesía activada para nuevos registros');
      }
     };
     card.append(toggle);
     if(Date.parse(row.last_bulk_end)>Date.now()){
      card.append(element('p','Fin programado · '+format.format(lastDay(row.last_bulk_end))));
     }
     const end=element('details');
     end.append(element('summary','Gestionar cortesías ya otorgadas'));
     const {field,input}=dateField('Último día de cortesía');
     const schedule=button('Programar fin',true);
     const stop=button('Finalizar ahora');
     function confirmEnd(until){
      const when=until?'al terminar el '+format.format(lastDay(until)):'ahora';
      if(window.confirm('¿Finalizar '+when+' las cortesías ya otorgadas en '+businesses.get(service)+'? Las vigencias pagadas se conservan.')){
       mutate('end_existing',{p_until:until},'Fin de cortesías guardado');
      }
     }
     schedule.onclick=()=>{if(input.reportValidity())confirmEnd(endOfLimaDay(input.value));};
     stop.onclick=()=>confirmEnd(null);
     end.append(element('p','Solo afecta a los clientes que ya tienen cortesía.'),field,schedule,stop);
     card.append(end);
    }
    cards.append(card);
   }
  }
  queueMicrotask(()=>void request({p_action:'read'}));
 }

 window.cc409Courtesy=Object.freeze({mount});
})();
