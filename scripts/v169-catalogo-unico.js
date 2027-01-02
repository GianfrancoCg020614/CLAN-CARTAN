/* CLAN CARTAN V169 — Puente del catálogo público existente con publicaciones REALES.
 * Reutiliza #productos y el diseño V117. No mantiene otra lista de compra,
 * no importa inventarios de demostración ni procesa dinero por sí mismo.
 * El backend decide qué se publica y cobra la operación.
 */
(function () {
  'use strict';
  if(window.cc169CatalogLoaded)return;window.cc169CatalogLoaded=true;
  const ROOT='https://pqalxtrcyrpmwqdlibqd.supabase.co';
  const UUID='[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
  const FLYER_RE=new RegExp('^'+UUID+'/'+UUID+'/'+UUID+'\\.(jpg|jpeg|png|webp)$');
  // Publishable key que ya utiliza index.html: NO es una service_role key.
  const KEY='sb_publishable_nsp19gAqsdRak3JqWpusUg_Qd6mQr0n';
  let rows=[],loading=false,loaded=false,error='',revision=0,scheduled=false,inFlight=null;
  const loginNow=()=>window.CC_V53_SESSION?.jwt?window.CC_V53_SESSION:null;
  let catalogLogin=loginNow(),authNotice='';
  let lastVisibleRefresh=0,productDialog=null;
  const jwtNow=()=>String(window.CC_V53_SESSION?.jwt||'');
  const el=id=>document.getElementById(id);
  const money=n=>'S/ '+Number(n).toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2});
  const text=(tag,cls,content)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(content!==undefined)x.textContent=String(content);return x;};
  const button=(caption,handle,cls)=>{const b=text('button',cls,caption);b.type='button';b.addEventListener('click',handle);return b;};
  const isStreaming=service=>/netflix|youtube|disney|prime|hbo|max|spotify|crunchyroll|paramount|stream/i.test(service||'');
  const defaults=['Streaming','Recursos','Entrenamiento','Audio y música','Inteligencia artificial','Videojuegos'];
  let categories=defaults, selected='', lastQuery='', duration='', access='', sort='price';
  const service=p=>String(!p.service||p.service==='Otro'?p.catalog_service||p.title:p.service).trim();
  const type=p=>p.access_type||(/cuenta completa/i.test(p.title)?'Cuenta completa':/perfil/i.test(p.title)?'Perfil':'Sin especificar');
  function category(p){
    if(p.category)return p.category;
    const name=normalize(service(p));
    if(/spotify|deezer|tidal|music/.test(name))return 'Audio y música';
    if(/chatgpt|claude|gemini|openai|copilot/.test(name))return 'Inteligencia artificial';
    if(/xbox|playstation|steam|nintendo|game pass/.test(name))return 'Videojuegos';
    if(/fitness|entrenamiento|gym/.test(name))return 'Entrenamiento';
    return isStreaming(name)?'Streaming':'Recursos';
  }
  function categoryMatches(row){
    const chosen=(typeof ui!=='undefined'&&ui.storeCategory)||'Todos';
    return chosen==='Todos'||chosen===category(row);
  }
  const needs=new Map([
    ['Streaming','ver peliculas series entretenimiento cine television'],
    ['Audio y música','oir escuchar musica canciones podcast'],
    ['Entrenamiento','hacer ejercicio entrenar fitness deporte'],
    ['Inteligencia artificial','ia escribir redactar estudiar asistente generar texto'],
    ['Videojuegos','jugar juegos gaming consola'],
    ['Recursos','herramientas recursos digitales']
  ]);
  const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toLocaleLowerCase('es').replace(/\+/g,' plus ').replace(/[^a-z0-9]+/g,' ').trim();
  const terms=q=>normalize(q).split(' ').filter(w=>w&&!['quiero','para','una','un','de','el','la','y','por'].includes(w));
  function near(term,word){
    if(term.length<5||Math.abs(term.length-word.length)>1)return false;
    let i=0,j=0,changes=0;
    while(i<term.length&&j<word.length){
      if(term[i]===word[j]){i++;j++;continue;}
      if(++changes>1)return false;
      if(term.length>=word.length)i++;
      if(word.length>=term.length)j++;
    }
    return changes+term.length-i+word.length-j<=1;
  }
  function score(row,query){
    const group=category(row),name=normalize(service(row)),provider=normalize(seller(row)),q=normalize(query);
    if(!q)return 1;
    if(name===q||provider===q)return 100;
    const direct=name+' '+provider;
    const searchable=normalize([direct,row.title,row.description,group,needs.get(group),type(row),row.duration_days+' dias',Number(row.duration_days)===30?'mensual 1 mes':''].join(' '));
    const words=direct.split(' ');
    let rank=1;
    for(const term of terms(q)){
      if(direct.includes(term))rank+=8;
      else if(searchable.includes(term))rank+=3;
      else if(!words.some(word=>near(term,word)))return 0;
    }
    return rank;
  }
  function updateSuggestions(input,query,matches){
    const suggestions=el('cc423-suggestions');
    if(!suggestions)return;
    const key=normalize(query);
    const list=key?matches.flatMap(row=>[service(row),normalize(row.seller_name).includes(key)&&row.seller_name]).filter(Boolean):[];
    const choices=[...new Set(list)].sort((a,b)=>Number(normalize(b).includes(key))-Number(normalize(a).includes(key)));
    suggestions.replaceChildren(...choices.slice(0,7).map(title=>new Option(title,title)));
    const clear=el('cc423-clear');
    if(clear)clear.hidden=!input?.value;
  }
  function focusComparison(element){
    if(!element)return;
    element.focus({preventScroll:true});
    const area=element.getBoundingClientRect();
    const top=document.querySelector('.cc117-header')?.getBoundingClientRect().bottom||0;
    if(area.top<Math.max(12,top)||area.bottom>innerHeight-12){
      element.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
  }
  function compare(holder,matches,count){
    const groups=new Map();
    for(const row of matches){
      const key=normalize(service(row));
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(row);
    }
    const redraw=()=>{revision++;render();};
    const grid=text('div','products v6-grid v23-product-grid cc169-verified-grid');
    grid.dataset.cc169Source='verified';
    if(!groups.has(selected))selected='';
    if(!selected&&count&&groups.size!==matches.length){
      count.textContent=groups.size+(groups.size===1?' servicio':' servicios')+' · '+matches.length+' ofertas';
    }
    if(!selected){
      for(const [key,offers] of groups){
        if(offers.length===1){grid.append(buildCard(offers[0]));continue;}
        const card=button('',()=>{
          selected=key;duration=access='';sort='price';redraw();
          focusComparison(document.querySelector('.cc-compare .cc-back'));
        },'cc-service');
        card.dataset.service=key;
        const mark=window.CCStreamVisual?.serviceMark(service(offers[0]));
        const identity=text('span','cc-service-art');
        if(mark)identity.append(mark);
        card.append(identity);
        const sellers=new Set(offers.map(o=>o.seller_id||o.seller_name||o.seller_display_name).filter(Boolean));
        card.append(text('small','',category(offers[0])),text('strong','',service(offers[0])),
          text('span','cc-offer-count',sellers.size?sellers.size+(sellers.size===1?' proveedor':' proveedores'):'Varias opciones'),
          text('span','cc-service-min','Desde '+money(Math.min(...offers.map(o=>Number(o.price_pen))))),
          text('b','','Comparar '+offers.length+' ofertas'));
        grid.append(card);
      }
    }else{
      const offers=groups.get(selected);
      const bar=text('div','cc-compare');
      bar.append(button('← Volver',()=>{
        const previous=selected;
        selected=duration=access='';sort='price';redraw();
        focusComparison(Array.from(document.querySelectorAll('.cc-service')).find(card=>card.dataset.service===previous));
      },'cc-back'),text('strong','',service(offers[0])));
      function filter(label,options,value,change){
        const select=text('select');select.setAttribute('aria-label',label);
        for(const [key,name] of options)select.add(new Option(name,key));
        const fallback=String(options[0][0]);
        // A refreshed catalog can drop the last offer matching the old selection.
        if(!options.some(([key])=>String(key)===value)){value=fallback;change(value);}
        select.value=value;
        select.dataset.filtered=String(value!==fallback);
        select.onchange=()=>{
          change(select.value);redraw();
          document.querySelector('.cc-compare select[aria-label="'+label+'"]')?.focus({preventScroll:true});
        };
        bar.append(select);
      }
      filter('Duración',[['','Toda duración'],...[...new Set(offers.map(o=>Number(o.duration_days)))].sort((a,b)=>a-b).map(n=>[String(n),dayLabel(n)])],duration,v=>duration=v);
      filter('Acceso',[['','Todo acceso'],...[...new Set(offers.map(type))].map(v=>[v,v])],access,v=>access=v);
      filter('Orden',[['price','Menor precio'],['duration','Mayor duración'],['seller','Proveedor A–Z']],sort,v=>sort=v);
      if(duration||access||sort!=='price')bar.append(button('Limpiar filtros',()=>{
        duration=access='';sort='price';redraw();
        document.querySelector('.cc-compare select')?.focus({preventScroll:true});
      },'cc-clear-comparison'));
      holder.append(bar);
      const filtered=offers.filter(o=>(!duration||String(o.duration_days)===duration)&&(!access||type(o)===access));
      filtered.sort((a,b)=>sort==='duration'?b.duration_days-a.duration_days:sort==='seller'?seller(a).localeCompare(seller(b),'es'):a.price_pen-b.price_pen);
      if(count)count.textContent=filtered.length+' de '+offers.length+' ofertas';
      if(!filtered.length)holder.append(text('p','cc169-status','No hay ofertas con esta combinación. Cambia los filtros.'));
      filtered.forEach(p=>grid.append(buildCard(p)));
    }
    holder.append(grid);
  }
  // Keep comparisons on screen during a brief transport error. The last
  // known prices must not be used for checkout until the server confirms them.
  let paused=false;
  function updateAvailability(root=document){
    const warning=root.querySelector('.cc169-offline');
    if(warning)warning.hidden=!paused;
    for(const b of root.querySelectorAll('.cc169-buy')){
      if(paused&&!b.disabled){b.dataset.paused='1';b.disabled=true;}
      if(!paused&&b.dataset.paused){delete b.dataset.paused;b.disabled=false;}
    }
  }
  function purchase(product,btn){
    if(paused||btn.disabled||!rows.includes(product))return;
    if(!window.CC_V53_SESSION?.jwt){
      if(typeof window.cc77Auth==='function')window.cc77Auth(false);
      else window.alert('Regístrate como afiliado o inicia sesión para comprar. No se ha realizado ningún cargo.');
      return;
    }
    if(typeof window.cc166PurchaseProductFromCatalog!=='function'){
      window.alert('El módulo de compras seguras todavía no está disponible. No se realizó ningún cargo.');
      return;
    }
    window.cc166PurchaseProductFromCatalog(product.id,btn,product.price_pen,{
      sellerId:product.seller_id,supplier:seller(product),days:product.duration_days,access:type(product),service:product.catalog_service||product.service,
      // A background update can replace the button while its quote is loading.
      stillListed:()=>!paused&&rows.some(p=>p.id===product.id&&p.seller_id===product.seller_id&&
        p.title===product.title&&p.duration_days===product.duration_days&&type(p)===type(product)&&
        p.price_pen===product.price_pen&&seller(p)===seller(product))&&
        !!document.querySelector('#productos .cc169-offer[data-offer="'+CSS.escape(product.id)+'"]')?.getClientRects().length
    });
  }
  const flyerUrl=product=>FLYER_RE.test(product.flyer_path||'')
    ?ROOT+'/storage/v1/object/public/cc-stream-flyers/'+product.flyer_path:'';
  const seller=product=>String(product.seller_name||product.seller_display_name||'Proveedor de STREAM BULL’S').trim();
  const dayLabel=n=>Number(n)===1?'1 día':n+' días';
  function flyer(product,cls,loading){
    const image=text('img',cls);
    image.src=flyerUrl(product);
    image.alt='Flyer de '+product.title;
    image.loading=loading;
    image.decoding='async';
    return image;
  }
  function openProduct(product){
    productDialog?.close();
    const dialog=text('dialog','cc423-product-dialog');
    productDialog=dialog;
    dialog.setAttribute('aria-labelledby','cc423-product-title');
    const title=text('h2','',product.title);
    title.id='cc423-product-title';
    const header=text('header','cc423-dialog-header');
    const identity=text('div','sp-product-identity');
    const serviceMark=window.CCStreamVisual?.serviceMark(product.service);
    if(serviceMark)identity.append(serviceMark);
    identity.append(title);
    header.append(identity,button('✕ Cerrar',()=>dialog.close(),'cc423-close'));
    const content=text('div','cc423-dialog-content');
    if(flyerUrl(product)){
      const image=flyer(product,'cc423-large-flyer','eager');
      image.addEventListener('error',()=>image.replaceWith(text('p','','Flyer no disponible.')),{once:true});
      content.append(image);
    }
    content.append(text('p','cc423-description',product.description||'Consulta las condiciones de acceso y entrega del servicio.'));
    const details=text('dl','cc169-product-facts');
    const fact=(label,value)=>{const item=text('div','cc169-product-fact');item.append(text('dt','',label),text('dd','',value));details.append(item);};
    fact('Proveedor',seller(product));
    fact('Vigencia',dayLabel(product.duration_days));
    fact('Entrega','Según condiciones de la publicación');
    fact('Modalidad','Acceso digital');
    const disclosure=text('details','cc399-conditions');
    const terms=text('p','cc422-terms');
    disclosure.append(text('summary','','Términos y condiciones'),details,terms);
    let termsState='idle';
    disclosure.addEventListener('toggle',async()=>{
      if(!disclosure.open||termsState!=='idle')return;
      termsState='loading';
      terms.textContent='Consultando condiciones…';
      try{
        const response=await fetch(ROOT+'/rest/v1/rpc/cc422_catalog_terms',{
          method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},
          body:JSON.stringify({p_product_id:product.id}),signal:AbortSignal.timeout(12000)
        });
        if(!response.ok)throw Error('Condiciones no disponibles');
        const value=await response.json();
        if(value!==null&&typeof value!=='string')throw Error('Respuesta inválida');
        terms.textContent=value||'El vendedor no agregó condiciones específicas.';
        termsState='ready';
      }catch{
        terms.textContent='No se pudieron cargar. Cierra y vuelve a abrir esta sección para reintentar.';
        termsState='idle';
      }
    });
    content.append(disclosure);
    dialog.append(header,content);
    dialog.addEventListener('close',()=>{
      dialog.remove();
      if(productDialog===dialog)productDialog=null;
    },{once:true});
    const section=document.querySelector('#productos .v23-catalog-section');
    if(!section)return;
    section.append(dialog);
    dialog.showModal();
  }
  function buildCard(product){
    const card=text('article','product lux v23-product-card cc169-offer');
    card.dataset.offer=product.id;
    if(window.ccCatalogArt){
      const art=text('div','');
      art.setAttribute('aria-hidden','true');
      window.ccCatalogArt.paint(art,product.tone,product.effect);
      card.classList.add('cc-designed');
      card.append(art);
    }
    const cover=button('',()=>openProduct(product),'product-visual cc169-offer-cover');
    cover.setAttribute('aria-label','Ver detalles de '+product.title);
    const fallback=()=>{
      const mark=window.CCStreamVisual?.serviceMark(product.service);
      cover.replaceChildren(...(mark?[mark]:[]),text('span','cc169-cover-brand',"STREAM BULL'S"),
        text('strong','cc169-cover-title',product.service));
    };
    if(flyerUrl(product)){
      const image=flyer(product,'cc170-public-flyer','lazy');
      image.addEventListener('error',fallback,{once:true});
      cover.append(image);
    }else fallback();
    const body=text('div','product-body');
    const meta=text('div','product-topmeta');
    const badge=text('span','v23-product-category',category(product));
    const serviceMark=window.CCStreamVisual?.serviceMark(product.service);
    meta.append(badge);
    meta.append(text('span','availability-badge',product.stock+' disponible'+(Number(product.stock)===1?'':'s')));
    const byline=text('p','cc423-seller');
    if(/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(product.supplier_logo||'')){
      const logo=text('img','cc424-catalog-logo');
      logo.src=ROOT+'/storage/v1/object/public/cc-stream-supplier-logos/'+product.supplier_logo;
      logo.alt='';logo.loading='lazy';
      logo.addEventListener('error',()=>logo.remove(),{once:true});
      byline.append(logo);
    }
    byline.append(text('span','',seller(product)));
    const heading=text('h3','cc169-offer-title');
    if(serviceMark)heading.append(serviceMark);
    heading.append(button(product.title,()=>openProduct(product),'cc423-title-button'));
    body.append(heading,meta,byline);
    const days=Number(product.duration_days),mode=type(product);
    const title=' '+normalize(product.title)+' ';
    // Compare complete words so that “130 días” never hides a 30-day term.
    const details=[mode!=='Sin especificar'?mode:'',days>0?dayLabel(days):'']
      .filter(label=>label&&!title.includes(' '+normalize(label)+' '));
    if(details.length)body.append(text('p','cc423-service-meta',details.join(' · ')));
    const priceBox=text('div','v23-card-price');
    const tier=product.price_tier==='DISTRIBUTOR';
    const amount=text('div','');
    amount.append(text('small','',tier?'Precio distribuidor':'Precio público'));
    amount.append(text('strong','',money(product.price_pen)));
    const saving=Math.round(100*Number(product.public_price_pen))-Math.round(100*Number(product.price_pen));
    if(tier&&Number.isSafeInteger(saving)&&saving>0)
      amount.append(text('small','cc486-saving','Ahorras '+money(saving/100)));
    if(window.cc391Usd)amount.append(window.cc391Usd.amount(product.price_pen));
    priceBox.append(amount);
    const actions=text('div','product-actions cc117-one-action');
    actions.append(button(window.CC_V53_SESSION?.jwt?'Comprar':'Ingresar para comprar',
      function(){purchase(product,this)},'btn primary cc169-buy'));
    const footer=text('div','sp-offer-footer');
    footer.append(priceBox,actions);
    card.append(cover,body,footer);
    return card;
  }
  function unifyProfileLink(){
    const link=document.querySelector('#app .cc117-header .cc117-actions-top .cc117-register');
    if(!link)return;
    if(link.dataset.cc169Profile==='true'){
      const label=window.CC_V53_SESSION?.jwt?'Mi perfil':'Ingresar';
      if(link.textContent!==label)link.textContent=label;
      return;
    }
    if(!window.CC_V53_SESSION?.jwt)return;
    // La cabecera de ESTE mismo catálogo abre la ficha personal global.
    link.removeAttribute('onclick');
    link.textContent='Mi perfil';
    link.dataset.cc169Profile='true';
    link.addEventListener('click',()=>{
      if(!window.CC_V53_SESSION?.jwt){window.cc77Auth?.(false);return;}
      if(typeof window.cc166OpenProfile==='function')window.cc166OpenProfile(()=>window.cc169OpenCatalog?.());
      else window.cc77Home?.();
    });
  }
  // Ordenar acciones existentes sin sustituir sus eventos ni permisos.
  const officialWhatsApp='https://wa.me/51923319637?text='+encodeURIComponent('Hola, necesito información sobre STREAMBULLS de CLAN CARTAN.');
  function ensureCatalogWhatsApp(){
    const actions=document.querySelector('#app .cc117-header .cc117-actions-top');
    if(!actions)return;
    let link=el('cc169-whatsapp-admin');
    if(window.CC_V53_SESSION?.jwt){link?.remove();return;}
    if(!link){link=text('a','cc169-whatsapp-admin','Contacto');link.id='cc169-whatsapp-admin';link.target='_blank';link.rel='noopener noreferrer';link.href=officialWhatsApp;link.setAttribute('aria-label','Consultar por WhatsApp');}
    if(link.parentElement!==actions)actions.append(link);
  }
  function render(){
    // Nunca conservar tarifas de distribuidor en pantalla después de cerrar sesión.
    if(catalogLogin!==loginNow()){
      productDialog?.close();
      paused=false;catalogLogin=loginNow();rows=[];loaded=false;error='';revision++;
      void refresh();
    }
    unifyProfileLink();
    ensureCatalogWhatsApp();
    const section=document.querySelector('#productos .v23-catalog-section');
    if(!section)return;
    const chosen=(typeof ui!=='undefined'?ui.storeCategory:'Todos');
    const input=el('cc117-search');
    const term=input?.value??(typeof ui!=='undefined'?ui.storeSearch:'');
    if(input)input.placeholder='Servicio, proveedor o necesidad…';
    if(lastQuery!==JSON.stringify([term,chosen])){selected='';lastQuery=JSON.stringify([term,chosen]);}
    const strip=document.querySelector('.cc117-category-strip');
    if(strip&&typeof cc117CategoryButton==='function'&&strip.dataset.categories!==JSON.stringify(categories)){
      strip.dataset.categories=JSON.stringify(categories);
      strip.innerHTML=['Todos',...categories].map(cc117CategoryButton).join('');
    }
    // The observer sees our own insertion. Only rebuild for a new state or a replaced view.
    const state=JSON.stringify([revision,chosen,term]);
    const current=section.querySelectorAll(':scope > .cc169-result');
    if(current.length===1&&current[0].dataset.cc169State===state&&
       !section.querySelector(':scope > :is(.v23-shop-note,.v23-product-grid,.v23-empty)'))return;
    // El contenido de demostración NO es inventario: reemplazarlo, nunca combinarlo.
    section.querySelectorAll('.v23-product-grid,.v23-empty,.cc169-result').forEach(n=>n.remove());
    const matches=rows.filter(categoryMatches).map(row=>({row,rank:score(row,term)}))
      .filter(x=>x.rank).sort((a,b)=>b.rank-a.rank).map(x=>x.row);
    updateSuggestions(input,term,matches);
    const count=section.querySelector('.v23-count');
    if(count)count.setAttribute('role','status');
    if(count)count.textContent=loaded?matches.length+' producto'+(matches.length===1?'':'s'):'';
    const holder=text('div','cc169-result');
    holder.dataset.cc169State=state;
    if(loading&&!loaded)holder.append(text('p','cc169-status','Consultando publicaciones…'));
    else if(error) {
      holder.append(text('p','cc169-status',error));
    } else if(!matches.length){
      holder.append(text('p','cc169-status',rows.length?
        'No encontramos servicios publicados para esta búsqueda.':
        'Todavía no hay productos disponibles. Las nuevas publicaciones aparecerán aquí.'));
      if(rows.length){
        holder.append(button('Ver todo el catálogo',()=>{
          if(input){
            input.value='';
            input.dispatchEvent(new Event('input',{bubbles:true}));
          }
          if(typeof cc117SelectCategory==='function')cc117SelectCategory('Todos');
          input?.focus({preventScroll:true});
        },'btn cc-all-offers'));
      }
    } else {
      compare(holder,matches,count);
    }
    const warning=text('p','cc169-status cc169-offline','Mostramos la última consulta. La compra se habilitará al verificar precios y disponibilidad.');
    warning.setAttribute('role','status');
    holder.append(warning);
    updateAvailability(holder);
    if(authNotice)holder.append(text('p','cc169-status',authNotice));
    const controls=text('div','cc169-catalog-controls');
    if(!loading)controls.append(button(error?'Volver a consultar':'↻ Actualizar catálogo',()=>{void refresh(true)},'btn cc169-refresh'));
    if(rows.length&&window.cc391Usd)controls.append(window.cc391Usd.note());
    const book=text('a','cc487-catalog-book','Libro de Reclamaciones');
    book.href='/reclamaciones/';book.target='_blank';book.rel='noopener noreferrer';
    if(controls.childElementCount)holder.append(controls);
    holder.append(book);
    const note=section.querySelector('.v23-shop-note');
    if(note)note.replaceWith(holder);else section.append(holder);
  }
  function schedule(){
    if(scheduled)return;scheduled=true;
    requestAnimationFrame(()=>{scheduled=false;render();});
  }
  let priceRevision=0;
  async function refresh(background=false){
    if(inFlight)return inFlight;
    const pricing=priceRevision,jwt=jwtNow(),login=loginNow();
    const quiet=background&&loaded&&catalogLogin===login;
    let redraw=!quiet;
    if(catalogLogin!==login){
      productDialog?.close();rows=[];loaded=false;catalogLogin=login;
    }
    if(!quiet){paused=false;loading=true;error='';authNotice='';revision++;schedule();}
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),16000);
    inFlight=(async()=>{
      let transportError=true;
      try{
        // La sesión real se envía solo cuando existe. El servidor decide la tarifa.
        // Con sesión ausente la RPC retorna exclusivamente el precio público.
        const headers={apikey:KEY,'Content-Type':'application/json'};
        if(jwt)headers.Authorization='Bearer '+jwt;
        let response=await fetch(ROOT+'/rest/v1/rpc/cc_portal_public_catalog_v3',{
          method:'POST',headers,body:'{}',signal:controller.signal
        });
        // A rejected login, bad price or invalid payload must still clear old offers.
        transportError=response.status===429||response.status>=500;
        let publicFallback=false;
        if(!response.ok && jwt && (response.status===401||response.status===403)){
          // Una sesión caducada no puede bloquear el catálogo PÚBLICO.
          // Ante 401/403, repetir sin JWT: siempre precio público, nunca
          // aceptar un supuesto descuento calculado por el navegador.
          response=await fetch(ROOT+'/rest/v1/rpc/cc_portal_public_catalog_v3',{
            method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},
            body:'{}',signal:controller.signal
          });
          publicFallback=true;
        }
        if(!response.ok)throw Error('La lista real no está disponible.');
        const result=await response.json();
        if(!Array.isArray(result))throw Error('Respuesta de productos inválida');
        if(publicFallback&&result.some(p=>p.price_tier!=='PUBLIC'||p.distributor_price_pen!=null))
          throw Error('No se pudo validar el precio público');
        if(jwt!==jwtNow())return;
        const supplierRows=await fetch(ROOT+'/rest/v1/rpc/cc424_catalog_suppliers',{
          method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:'{}',
          signal:controller.signal
        }).then(r=>r.ok?r.json():[]).catch(()=>[]);
        if(jwt!==jwtNow())return;
        const info=await fetch(ROOT+'/rest/v1/rpc/cc_catalog_facets',{
          method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:'{}',signal:controller.signal
        }).then(r=>r.ok?r.json():null).catch(()=>null);
        if(jwt!==jwtNow())return;
        if(pricing!==priceRevision)return;
        const nextCategories=[...new Set([...defaults,...(info?.categories||[])])];
        const suppliers=new Map((Array.isArray(supplierRows)?supplierRows:[]).map(s=>[s.product_id,s]));
        const next=result.map(p=>{
          p={...p,...info?.offers?.[p.id]};
          const supplier=suppliers.get(p.id);
          return supplier?{...p,seller_name:supplier.public_id,supplier_logo:supplier.logo_path}:p;
        }).filter(p=>p.id&&p.title&&Number(p.price_pen)>0&&Number(p.stock)>0);
        const notice=publicFallback?'La sesión caducó. Se muestran precios públicos. Vuelve a ingresar para recuperar tu tarifa de distribuidor.':'';
        if(paused){paused=false;updateAvailability();}
        if(quiet&&JSON.stringify(categories)===JSON.stringify(nextCategories)&&authNotice===notice&&JSON.stringify(rows)===JSON.stringify(next))return;
        categories=nextCategories;rows=next;loaded=true;error='';authNotice=notice;redraw=true;
      }catch(_){
        if(pricing===priceRevision&&jwt===jwtNow()&&login===loginNow()){
          if(quiet&&transportError){
            paused=true;updateAvailability();return;
          }
          paused=false;
          redraw=true;
          rows=[];loaded=false;error='No se pudo verificar el catálogo.';authNotice='';
        }
      }finally{
        clearTimeout(timeout);loading=false;inFlight=null;
        if(pricing!==priceRevision||jwt!==jwtNow()||login!==loginNow()){
          void refresh(pricing===priceRevision&&login===loginNow());
        }else if(redraw){
          revision++;
          const active=document.activeElement;
          const field=active?.closest('.cc-compare')?active.getAttribute('aria-label'):null;
          const scroll=window.scrollY;
          render();
          if(quiet&&field)document.querySelector('.cc-compare select[aria-label="'+CSS.escape(field)+'"]')?.focus({preventScroll:true});
          if(quiet&&window.scrollY!==scroll)window.scrollTo(0,scroll);
        }
      }
    })();
    return inFlight;
  }
  function openCatalog(){
    const old=document.getElementById('cc166-panel');
    if(old)old.hidden=true;
    if(typeof window.cc77Store==='function')window.cc77Store();
    else window.alert('No se puede abrir el catálogo original.');
    schedule();void refresh(true);
  }
  function refreshIfVisible(){
    const section=document.querySelector('#productos .v23-catalog-section');
    if(!section||!section.getClientRects().length)return;
    const now=Date.now();
    if(now-lastVisibleRefresh<2500 && loginNow()===catalogLogin)return;
    lastVisibleRefresh=now;
    void refresh(true);
  }
  function init(){
    document.addEventListener('cc192-session-ended',render);
    document.addEventListener('cc192-session-ready',render);
    document.addEventListener('cc192-session-refreshed',refreshIfVisible);
    document.addEventListener('cc399-catalog-filter',schedule);
    document.addEventListener('input',event=>{if(event.target.id==='cc117-search')schedule();});
    document.addEventListener('keydown',event=>{
      if(event.defaultPrevented||event.isComposing||!document.body.classList.contains('view-store')||
         document.querySelector('dialog[open]')||document.getElementById('cc166-panel')?.hidden===false)return;
      const field=el('cc117-search');
      if(!field?.getClientRects().length)return;
      if(event.key==='/'&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&
         !event.target.closest('input,select,textarea,[contenteditable]')){
        event.preventDefault();field.focus();field.select();
      }
      if(event.key==='Escape'&&event.target===field&&field.value){
        event.preventDefault();el('cc423-clear')?.click();
      }
    });
    // Actualizar las tarifas cuando el usuario regresa a la tienda desde
    // otra pestaña o se renueva su membresía.
    window.addEventListener('focus',refreshIfVisible);
    window.addEventListener('online',()=>{
      if(paused||error){lastVisibleRefresh=0;refreshIfVisible();}
    });
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden)refreshIfVisible();
    });
    new MutationObserver(schedule).observe(document.getElementById('app')||document.body,{
      childList:true,subtree:true
    });
    window.cc169OpenCatalog=openCatalog;
    // Never reuse an in-flight quote from before the server confirmed membership.
    window.cc486ShowMemberCatalog=()=>{
      priceRevision++;productDialog?.close();rows=[];loaded=false;loading=true;
      revision++;error='';authNotice='';openCatalog();
    };
    window.cc169RefreshCatalog=refresh;
    void refresh();
    render();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();

