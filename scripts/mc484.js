/* Mi Cochera · caja, recibos e inventario. */
'use strict';
window.mc484Create=function({api,ses,sameLogin,drawer,clearDialogs,currency,esc,icon,note,openCartPicker,announce}){

 const day=s=>s.split('-').reverse().join('/');
 const stamp=s=>new Date(s).toLocaleString('es-PE',{timeZone:'America/Lima',dateStyle:'short',timeStyle:'short'});
 const live=node=>{
  const login=ses(),uid=login?.userId;
  return ()=>node.isConnected&&sameLogin(login,uid);
 };
 const get=(root,n)=>root.querySelector('[data-op="'+n+'"]');
 const btn=(name,label,primary=false)=>`<button type="button" data-op="${name}" class="mc484-btn${primary?' mc484-main':''}">${label}</button>`;
 const detail=(title,val)=>`<div class="mc484-pair"><span>${title}</span><strong>${val}</strong></div>`;
 const textError=e=>/unique|duplicate/i.test(e.message)?'Ya tienes un producto con ese nombre.':e.message||'No se pudo consultar. Vuelve a intentarlo.';
 async function read(action,data){
  const value=await api('rpc/mc484_work',{p_action:action,p_data:data});
  if(!value||Array.isArray(value)||typeof value!=='object')throw Error('Respuesta incompleta. Actualiza la vista.');
  return value;
 }
 // Retry with the original identifier if the connection dropped after commit.
 function write(form,action,data){
  const key=JSON.stringify(data);
  if(form.dataset.attempt&&form.dataset.attempt!==key)throw Error('Comprueba si se guardó la operación antes de cambiar los datos.');
  form.dataset.attempt=key;
  form.dataset.request||=crypto.randomUUID();
  return read(action,{...data,request:form.dataset.request}).catch(e=>{
   if(/^(Revisa|Indica|Stock insuficiente|Selecciona)/.test(e.message))delete form.dataset.attempt;
   throw e;
  });
 }
 async function ages(body,unit,carts){
  const current=live(body),buttons=[...body.querySelectorAll('[data-action="select-cart"]')];
  const kpis=body.closest('.mc158main').querySelectorAll('.mc158kpi');
  try{
   const {ages,totals,charges}=await read('age',{ids:buttons.map(b=>Number(b.dataset.cart)),currency:unit});
   if(!current()||buttons.some(b=>!b.isConnected))return;
   for(const cart of carts){
    const valid=charges[cart.id];
    cart.rent_total=valid?.rent??0;cart.product_total=valid?.sales??0;
    const detail=document.querySelector('#mc158dialog [data-detail-cart="'+cart.id+'"]');
    if(detail){
     detail.querySelector('[data-charge=rent]').textContent=currency(cart.rent_total,cart.currency);
     detail.querySelector('[data-charge=sales]').textContent=currency(cart.product_total,cart.currency);
    }
   }
   for(const b of buttons){
    const row=b.closest('tr.mc483-due');if(!row)continue;
    const age=ages[b.dataset.cart];
    row.classList.toggle('mc484-late',age>=7);
    row.querySelector('.mc158status').textContent=age==null?'Revisar':age===0?'Desde hoy':age===1?'Desde ayer':`Hace ${age} días`;
   }
   ['rent','sales','paid'].forEach((k,i)=>{
    const box=kpis[i+1];if(!box)return;
    const val=currency(totals[k],unit);
    box.querySelector('strong').textContent=val;
    box.setAttribute('aria-label',box.querySelector('small').textContent+' '+val);
   });
  }catch{
   if(current()&&kpis.length){
    const warning=document.createElement('p');
    warning.setAttribute('role','status');
    warning.textContent='Resumen provisional. Actualiza para verificar las anulaciones.';
    kpis[0].closest('.mc483-summary').after(warning);
   }
  }
 }
 function editor(title,fields,accept,save,done){
  const modal=drawer(title,`<form class="mc484-form">${fields}<button type="submit" class="mc484-btn mc484-main">${accept}</button></form>`);
  const form=modal.querySelector('form'),current=live(form),submit=form.querySelector('[type=submit]');
  form.onsubmit=async e=>{
   e.preventDefault();if(submit.disabled||!current())return;
   const data=Object.fromEntries(new FormData(form));
   const controls=[...form.elements].filter(e=>!e.disabled);
   form.setAttribute('aria-busy','true');controls.forEach(e=>e.disabled=true);submit.textContent='Guardando…';
   try{
    await save(form,data);
    if(!current())return;
    clearDialogs();done();
   }catch(error){
    if(current()){form.removeAttribute('aria-busy');if(/unique|duplicate/i.test(error.message))delete form.dataset.attempt;note(textError(error));controls.forEach(e=>e.disabled=false);submit.textContent=accept;}
   }
  };
  return form;
 }
 function download(filename,text,type='text/plain'){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\uFEFF'+text],{type:type+';charset=utf-8'}));
  a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }
 function mount(root,section,unit){
  let sequence=0;
  const current=live(root),money=v=>currency(v,unit);
  async function paint(span='day',date){
   const token=++sequence;
   root.setAttribute('aria-busy','true');
   const stock=section==='inventory';
   try{
    const data=await read(stock?'inventory':'report',{currency:unit,span,day:date});
    if(!current()||sequence!==token)return;
    if(stock)inventory(root,data.items,unit,money,()=>paint());
    else report(root,data,unit,money,span,paint);
   }catch(error){
    if(!current()||sequence!==token)return;
    root.innerHTML=`<p role="alert">${esc(textError(error))}</p>${btn('retry','Reintentar')}`;
    get(root,'retry').onclick=()=>paint(span,date);
   }finally{if(sequence===token)root.removeAttribute('aria-busy');}
  }
  paint();
 }
 function report(root,r,unit,money,span,paint){
  const t=r.totals,last=r.saved[0],version=last?.version||0;
  const date=span==='day'?day(r.day):`${day(r.start)} – ${day(r.day)}`;
  const diff=t.paid-r.prior.paid;
  const methods=[['Efectivo','cash'],['Yape','yape'],['Plin','plin'],['Transferencia','bank'],['Otros','other']];
  const bars=Math.max(.01,t.paid);
  const metrics=[['Alquiler generado','rent'],['Productos vendidos','sales'],['Ganancia bruta de inventario','margin']];
  const closeChanged=last&&Object.keys(t).some(k=>JSON.stringify(t[k])!==JSON.stringify(last.snapshot[k]));
  root.innerHTML=`<div class="mc484-tool"><h3>Caja · ${esc(unit)}</h3>
   <label class="mc484-date">${icon('calendar')}${day(r.day)}<input type="date" lang="es-PE" aria-label="Fecha del reporte" value="${r.day}" max="${r.today}" min="1900-01-01"></label></div>
   <div class="mc484-switch">${[['day','Día'],['week','7 días'],['month','Mes']].map(([key,s])=>`<button type="button" aria-pressed="${key===span}" data-range="${key}">${s}</button>`).join('')}</div>
   <div class="mc484-grid"><section>
    <div class="mc484-total"><span>${t.payments} ${t.payments===1?'cobro':'cobros'} · ${date}</span><strong>${money(t.paid)}</strong>
     <small>${diff>0?'+':''}${money(diff)} frente a ${day(r.previous_start)}${r.previous_end!==r.previous_start?' – '+day(r.previous_end):''}</small></div>
    <div class="mc484-breakdown">${methods.filter(([,k])=>k!=='other'||t.other).map(([label,k])=>`<div>${detail(label,money(t[k]))}<progress max="${bars}" value="${t[k]}" aria-label="${label}"></progress></div>`).join('')}</div>
    ${span==='day'?`<div class="mc484-status">${!last?'Caja sin cerrar':closeChanged?'Hay cambios desde el último cierre':`Cierre ${version} guardado · ${stamp(last.saved_at)}`}</div>
     ${btn('close',version?'Revisar cierre':'Cerrar caja',true)}`:''}
   </section><section><h4>Actividad del período</h4>
   ${metrics.map(([label,k])=>detail(label,money(t[k]))).join('')}
   <small>${t.uncosted?`${t.uncosted} venta(s) sin costo registrado quedan fuera de la ganancia.`:'La ganancia solo incluye productos de inventario.'} Los cargos se suman al cobro cuando se pagan.</small>
   ${span!=='day'?`<details><summary>Cobros por día</summary>${t.series.map(([d,paid])=>detail(day(d),money(paid))).join('')||'<p>Sin movimientos</p>'}</details>`:''}
   ${span==='day'&&last?`<details><summary>Historial de cierres (${r.saved.length})</summary>${r.saved.map(v=>`<article><b>Versión ${v.version} · ${stamp(v.saved_at)}</b>${detail('Cobrado',money(v.snapshot.paid))}${methods.map(([label,k])=>detail(label,money(v.snapshot[k]))).join('')}${detail('Efectivo contado',money(v.counted))}${detail('Diferencia',money(v.counted-v.snapshot.cash))}<p>${esc(v.note)}</p></article>`).join('')}</details>`:''}
   ${btn('csv','Descargar resumen CSV')}<small>Fechas y cierres en hora de Lima.</small></section></div>`;
  root.querySelector('input').onclick=e=>{try{e.target.showPicker?.();}catch{}};
  root.querySelector('input').onchange=e=>{if(e.target.value&&e.target.reportValidity())paint(span,e.target.value);else e.target.value=r.day;};
  root.querySelectorAll('[data-range]').forEach(b=>b.onclick=()=>paint(b.dataset.range,r.day));
  get(root,'csv').onclick=()=>{
   const rows=[['Desde','Hasta','Moneda','Concepto','Importe'],...([['Cobrado','paid'],...methods,...metrics]).map(([label,k])=>[r.start,r.day,unit,label,t[k]])];
   download(`caja-${r.day}-${span}-${unit}.csv`,rows.map(row=>row.join(';')).join('\r\n'),'text/csv');
  };
  if(span!=='day')return;
  get(root,'close').onclick=()=>{
   const form=editor(`Cierre · ${date}`,`${detail('Cobrado',money(t.paid))}${detail('Efectivo esperado',money(t.cash))}
    <label>Efectivo contado · ${unit}<input name="counted" type="number" min="0" step=".01" inputmode="decimal" placeholder="0.00" required></label>
    <output aria-live="polite"></output><label>Motivo o nota<input name="note" maxlength="240" minlength="3" placeholder="${version?'Explica la revisión':'Obligatorio si hay diferencia'}"></label>
    <small>Quedará una copia de los importes. Podrás seguir registrando pagos y guardar una revisión.</small>`,
    version?'Guardar revisión':'Confirmar cierre',(form,data)=>write(form,'close',{currency:unit,day:r.day,counted:Number(data.counted),note:data.note.trim(),version,expected:t}),
    ()=>{paint(span,r.day);announce('Cierre guardado.');});
   form.oninput=()=>{
    const count=form.elements.counted.value,delta=Number(count)-t.cash;
    form.elements.note.required=!!version||!!delta;
    form.querySelector('output').textContent=count===''?'':!delta?'El efectivo coincide':(delta<0?'Falta ':'Sobra ')+money(Math.abs(delta));
   };
  };
 }


 function inventory(root,items,unit,money,refresh){
  root.innerHTML=`<div class="mc484-tool"><h3>Productos · ${esc(unit)}</h3>${btn('new','＋ Producto',true)}</div>
   <div class="mc484-grid">${items.map((i,j)=>`<article data-item="${j}"><h4>${esc(i.name)}</h4>
    ${detail('En stock',`${i.stock} unid.`)}${detail('Costo unitario',money(i.cost))}${detail('Precio de venta',money(i.price))}
    ${detail('Ganancia por unidad',money(i.price-i.cost))}
    <div class="mc484-row">${btn('adjust','Ajustar')}${btn('edit','Editar')}${btn('log','Historial')}</div></article>`).join('')||
   '<p>Añade un producto con su costo y precio para controlar las existencias al vender.</p>'}</div>`;
  const amount=(label,key,val,min,step='.01')=>`<label>${label}<input name="${key}" type="number" step="${step}" ${min==null?'':`min="${min}" inputmode="decimal"`} required value="${val??''}"></label>`;
  const done=()=>{refresh();announce('Inventario actualizado.');};
  const edit=item=>editor(item?'Editar producto':'Nuevo producto',`
   <label>Producto<input name="product" required maxlength="80" value="${esc(item?.name)}" placeholder="Ej. Bolsa de hielo"></label>
   ${amount(`Costo · ${unit}`,'cost',item?.cost,0)}${amount(`Precio de venta · ${unit}`,'price',item?.price,.01)}
   ${item?'':amount('Stock inicial','qty',0,0,'.001')}`,
   'Guardar producto',(form,d)=>write(form,'item',{name:d.product.trim(),price:+d.price,cost:+d.cost,currency:unit,
    ...(item?{id:item.id,revision:item.revision}:{qty:+d.qty})}),done);
  get(root,'new').onclick=()=>edit(null);
  root.querySelectorAll('[data-item]').forEach(box=>{
   const i=items[box.dataset.item];
   get(box,'edit').onclick=()=>edit(i);
   get(box,'adjust').onclick=()=>editor(i.name,`${detail('Stock actual',i.stock)}
    <label>Movimiento<select name="direction"><option value="1">Entrada</option><option value="-1">Salida</option></select></label>
    ${amount('Cantidad','qty','',.001,'.001')}<label>Motivo<input name="note" minlength="3" maxlength="160" required></label>`,
    'Confirmar ajuste',(form,d)=>write(form,'adjust',{currency:unit,id:i.id,revision:i.revision,qty:d.qty*d.direction,note:d.note.trim()}),done);
   get(box,'log').onclick=async()=>{
    const view=drawer(i.name,'<section class="mc484-log">Consultando movimientos…</section>').querySelector('.mc484-log');
    const current=live(view);
    try{
     const {events}=await read('events',{id:i.id});
     if(current())view.innerHTML='<h4>Últimos movimientos</h4>'+events.map(e=>`<article>${detail(esc(e.reason),e.voided?'Venta anulada':(e.units>0?'+':'')+e.units)}<small>${stamp(e.recorded_at)} · Costo ${money(e.cost)}</small></article>`).join('');
    }catch(error){if(current())view.textContent=textError(error);}
   };
  });
 }
 async function prepareSale(form,unit){
  const current=live(form);
  form.dataset.unit=unit;
  const name=form.elements.namedItem('item'),price=form.elements.price,qty=form.elements.quantity;
  const label=document.createElement('label');
  label.innerHTML='Origen<select name="source"><option value="">Venta manual · Sin inventario</option></select>';
  name.parentElement.before(label);
  const picker=label.querySelector('select');
  const options=price.innerHTML;
  try{
   const {items}=await read('inventory',{currency:unit});
   if(!current()||form.dataset.attempt)return;
   for(const product of items){
    const choice=new Option(`${product.name} · ${product.stock} disponibles`,product.id);
    choice.disabled=product.stock<=0;picker.add(choice);
   }
   let manual;
   picker.onchange=()=>{
    const product=items.find(i=>i.id===picker.value);
    if(!name.readOnly)manual=[name.value,price.value];
    name.readOnly=!!product;
    if(product){
     form.dataset.revision=product.revision;
     name.value=product.name;
     price.replaceChildren(new Option(Number(product.price).toFixed(2),product.price));
     qty.max=product.stock;
    }else{
     name.value=manual[0];price.innerHTML=options;price.value=manual[1];qty.removeAttribute('max');
    }
    form.dispatchEvent(new Event('input'));
   };
  }catch{if(current())label.append('Inventario sin conexión. Reabre para consultarlo.');}
 }
 function sale(form,qty,price){
  const id=form.elements.source.value;
  return write(form,'sale',{currency:form.dataset.unit,cart:Number(form.dataset.cart),qty,
   ...(id?{id,revision:Number(form.dataset.revision)}:{name:form.elements.namedItem('item').value.trim(),price})});
 }
 function receipt(id,paid){
  const modal=drawer(paid?'Pago registrado':'Recibo de pago',`<div class="mc484-receipt">Preparando recibo…</div>
   <div class="mc484-row">${btn('done','Listo')}${paid?btn('next','Siguiente cobro',true):''}</div>`);
  const current=live(modal),body=modal.querySelector('.mc484-receipt');
  get(modal,'done').onclick=clearDialogs;
  if(paid)get(modal,'next').onclick=()=>{if(current()){clearDialogs();openCartPicker('payment');}};
  async function fetchReceipt(){
   try{
    const r=await read('receipt',{id});
    if(!current())return;
    if(r.voided){body.textContent='Este pago fue anulado. El recibo ya no está disponible.';return;}
    const cart=`C-${String(r.cart).padStart(3,'0')} · ${r.merchant||'Carrito'}`;
    const paidAmount=currency(r.amount,r.currency);
    const text=`MI COCHERA · Recibo de pago\n${cart}\n${stamp(r.stamp)} (Lima)\n${paidAmount} · ${r.method}\nReferencia ${r.id}\nConstancia interna sin valor tributario.`;
    const tel=String(r.phone||'').replace(/[^\d]/g,'');
    const phone=/^9\d{8}$/.test(tel)&&r.currency==='PEN'?'51'+tel:/^\d{10,15}$/.test(tel)?tel:'';
    body.innerHTML=`<div class="mc484-check">${icon('check')}</div><h4>${esc(cart)}</h4><strong>${esc(paidAmount)}</strong>
     <p>${esc(r.method)} · ${stamp(r.stamp)} (Lima)</p><small>Ref. ${esc(r.id)}</small>
     <div class="mc484-row">${btn('save','Descargar')}${btn('chat','WhatsApp')}</div>`;
    get(body,'save').onclick=()=>download(`recibo-${r.id}.txt`,text);
    get(body,'chat').onclick=()=>window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`,'_blank','noopener,noreferrer');
   }catch{
    if(!current())return;
    body.innerHTML=`<p>El recibo no está disponible ahora. Puedes volver a consultarlo desde el historial.</p>${btn('retry','Reintentar recibo')}`;
    get(body,'retry').onclick=fetchReceipt;
   }
  }
  fetchReceipt();
 }

 return {mount,read,ages,sale,prepareSale,receipt};
};
