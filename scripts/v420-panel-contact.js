(() => {
 'use strict';
 const countries=[
  ['PE','Perú','51'],['AR','Argentina','54'],['BO','Bolivia','591'],
  ['BR','Brasil','55'],['CL','Chile','56'],['CO','Colombia','57'],
  ['EC','Ecuador','593'],['ES','España','34'],['MX','México','52'],
  ['PY','Paraguay','595'],['UY','Uruguay','598'],['VE','Venezuela','58'],
  ['US','EE. UU. / Canadá','1']
 ];
 const fields=new WeakMap();
 const digits=value=>String(value||'').replace(/\D/g,'');
 const flag=country=>String.fromCodePoint(...Array.from(country,c=>127397+c.charCodeAt(0)));
 function mount(source){
  if(fields.has(source)||!source.parentElement)return;
  const container=document.createElement('div');
  container.className='cc420-phone';
  const country=document.createElement('select');
  country.setAttribute('aria-label','País y código de llamada');
  for(const [iso,name,dial] of countries)country.add(new Option(flag(iso)+' +'+dial+' · '+name,iso));
  country.add(new Option('🌐 Otro país','other'));
  const prefix=document.createElement('input');
  prefix.type='tel';prefix.inputMode='tel';prefix.maxLength=4;
  prefix.setAttribute('aria-label','Código de llamada de otro país');prefix.placeholder='+';
  const local=document.createElement('input');
  local.type='tel';local.inputMode='numeric';local.autocomplete='tel-national';local.maxLength=15;
  local.required=source.required;
  local.setAttribute('aria-label','Número de teléfono sin prefijo');
  local.placeholder='Número local';
  const refresh=()=>{
   const value=String(source.value||'').trim(),number=digits(value);
   const found=value.startsWith('+')?countries.find(([, ,dial])=>number.startsWith(dial)):null;
   country.value=found?.[0]||(number&&value.startsWith('+')?'other':'PE');
   prefix.value=country.value==='other'?'+':'';
   local.value=found?number.slice(found[2].length):number;
   prefix.hidden=country.value!=='other';
   local.setCustomValidity('');
   if(!value.startsWith('+')&&number.length===9)source.value='+51'+number;
  };
  const sync=()=>{
   const item=countries.find(([iso])=>iso===country.value);
   prefix.hidden=!!item;
   const national=digits(local.value);
   const code=item?.[2]||digits(prefix.value);
   const full=code+national;
   const legacyOther=!item&&!code&&source.value==='+'+national;
   const invalid=national&&(item?.[0]==='PE'?national.length!==9:
    (!legacyOther&&!/^[1-9]\d{0,2}$/.test(code))||!/^[1-9]\d{7,14}$/.test(full));
   local.setCustomValidity(invalid?(item?.[0]==='PE'?'En Perú escribe los 9 dígitos.':'Revisa el código de país y el número.'):'');
   source.value=national?'+'+full:'';
  };
  source.type='hidden';
  source.required=false;
  container.append(country,prefix,local);
  source.after(container);
  fields.set(source,{refresh});
  refresh();
  for(const control of [country,prefix,local])control.addEventListener('input',sync);
 }
 window.CCContactPhone=Object.freeze({mount,refresh:source=>fields.get(source)?.refresh()});
 const modules=[
  ['#cy53layer.cy371-layer .cy371-header','COBRA_YA'],
  ['#mc158layer.mc373-layer .mc158head','MI_COCHERA'],
  ['#ma1611layer.ma388-layer .ma1611-head','MI_ALQUILER'],
  ['#cc166-panel .cc166-top>div:first-child',null]
 ];
 function render(){
  for(const input of document.querySelectorAll('input[type=tel][name]:not([readonly]):not([disabled])')){
   if(['phone','whatsapp','ownerPhone','workerPhone'].includes(input.name))mount(input);
  }
  const session=window.CC_V53_SESSION;
  for(const [selector,module] of modules){
   const header=document.querySelector(selector);
   if(!header)continue;
   let badge=header.querySelector(':scope > .cc420-identity');
   if(!session?.jwt){badge?.remove();continue;}
   if(!badge){
    badge=document.createElement('div');badge.className='cc420-identity';
    badge.append(document.createElement('strong'),document.createElement('span'));
    header.append(badge);
   }
   const name=String(session.displayName||'Mi cuenta').trim()||'Mi cuenta';
   const role=module?window.cc420Role?.(module):'';
   if(badge.firstChild.textContent!==name)badge.firstChild.textContent=name;
   if(badge.lastChild.textContent!==(role||''))badge.lastChild.textContent=role||'';
  }
 }
 let scheduled=false;
 function schedule(){
  if(scheduled)return;
  scheduled=true;
  requestAnimationFrame(()=>{scheduled=false;render();});
 }
 const init=()=>{
  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});
  for(const event of ['cc192-session-ready','cc192-session-refreshed','cc192-session-ended'])document.addEventListener(event,schedule);
  render();
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
