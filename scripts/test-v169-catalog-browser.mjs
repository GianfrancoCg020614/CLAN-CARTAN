/* V169 · Smoke Chrome de catálogo público: datos verificados, cero checkout demo. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {runChromeFixture} from './chrome-fixture.mjs';
const chrome=['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(fs.existsSync);
assert.ok(chrome,'Chrome requerido');
const js=fs.readFileSync('scripts/v169-catalogo-unico.js','utf8');
const css=fs.readFileSync('styles/v169-catalogo-perfil.css','utf8');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cc169-catalog-'));
try{
 for(const mode of ['authenticated','visitor','no-offers']){
  const offers=mode==='no-offers'?'[]':JSON.stringify([
   {id:'verified-id-1',title:'Netflix 30 días',service:'Netflix',description:'Acceso mensual',price_pen:9.5,stock:3,duration_days:30},
   {id:'verified-id-2',title:'Canva Pro 30 días',service:'Canva',description:'Edición',price_pen:11,stock:2,duration_days:30}
  ]);
  const setup=[
   'window.__payments=[];window.__login=0;window.__profileOpen=0;',
   'window.__draws=0;new MutationObserver(events=>{for(const event of events)for(const node of event.addedNodes)if(node.querySelector?.(".cc169-offer"))__draws++}).observe(document.querySelector(".v23-catalog-section"),{childList:true});',
   'window.__errors=[];window.onerror=(msg,src,line)=>window.__errors.push(String(msg)+" @"+line);',
   'window.cc166OpenProfile=()=>{window.__profileOpen++};',
   'window.fetch=async()=>({ok:true,json:async()=>'+offers+'});',
   'window.cc77Auth=()=>{window.__login++};window.cc77Store=()=>{};',
   'window.cc166PurchaseProductFromCatalog=(id,button,price)=>{window.__payments.push({id,price})};',
   mode==='authenticated'?'window.CC_V53_SESSION={userId:"synthetic",jwt:"synthetic"};':''
  ].join('\n');
  const fixture=[
   '<!doctype html><html lang="es"><head><meta name="viewport" content="width=device-width,initial-scale=1">',
   '<style>body{background:#08131c;color:white;margin:0;}'+css+'</style></head><body>',
   '<div id="app"><header class="cc117-header"><nav class="cc117-actions-top"><button class="cc117-register" onclick="window.__login+=30">Mi cuenta</button></nav></header><section id="productos"><div class="v23-catalog-section">',
   '<div class="section-head"><h3>Explora <span class="v23-count">5 ejemplos</span></h3></div>',
   '<div class="v23-product-grid"><article id="demo-offer" class="product">',
   '<div class="product-visual" onclick="window.__payments.push({id:\'DEMO\'})">Demo visual</div>',
   '<div class="v23-card-price"><strong>S/ 12.00</strong></div>',
   '<button onclick="window.__payments.push({id:\'DEMO\'})">Comprar DEMO</button></article></div>',
   '<div class="v23-shop-note">Informativo</div>',
   '</div></section></div>',
   '<script>'+setup+'</script><script>'+js+'</script>',
   '<script>setTimeout(()=>{try{',
   'const offers=document.querySelectorAll(".cc169-offer:not(.cc169-example)");',
   'const noDemo=!document.getElementById("demo-offer")||!!document.getElementById("demo-offer")?.closest(".cc169-showcase");',
   mode==='no-offers'
     ?'const safeSample=!document.querySelector(".cc169-demo-grid")&&!document.querySelector(".cc169-example")&&document.querySelector("#productos").textContent.includes("Todavía no hay productos disponibles");'
     :'const safeSample=!document.querySelector(".cc169-demo-grid");',
   mode==='no-offers'
     ?'const correctOffers=offers.length===0;'
     :'const correctOffers=offers.length===2&&offers[0].textContent.includes("S/ 9.50");',
   'const action=document.querySelector(".cc169-offer:not(.cc169-example) .cc169-buy");',
   'if(action)action.click();',
   'const buyingCorrect='+JSON.stringify(mode==='authenticated')+'?window.__payments.length===1&&window.__payments[0].id==="verified-id-1"&&window.__payments[0].price===9.5:',
   JSON.stringify(mode==='visitor')+'?window.__payments.length===0&&window.__login===1:window.__payments.length===0;',
   'const profileLink=document.querySelector(".cc117-register");',
   'const nameCorrect='+JSON.stringify(mode==='authenticated')+'?profileLink?.textContent==="Mi perfil":profileLink?.textContent==="Mi cuenta";',
   'if('+JSON.stringify(mode==='authenticated')+')profileLink?.click();',
   'const profileShortcut='+JSON.stringify(mode==='authenticated')+'?window.__profileOpen===1:window.__profileOpen===0;',
   'const singleDraw=__draws===(offers.length?1:0);',
   'const singleDuration=[...offers].every(card=>card.textContent.split("30 días").length===2);',
   'const debug={errors:window.__errors,draws:__draws,init:typeof window.cc169OpenCatalog,body:document.querySelector(".v23-catalog-section")?.textContent?.slice(0,230)};',
   'const checks={correctOffers,singleDraw,singleDuration,noDemo,buyingCorrect,safeSample,nameCorrect,profileShortcut,noScroll:document.documentElement.scrollWidth<=innerWidth+5,debug};',
   'const n=document.createElement("output");n.id="catalog-smoke";n.dataset.status=Object.values(checks).filter(x=>typeof x==="boolean").every(Boolean)?"pass":"fail";n.textContent=JSON.stringify(checks);document.body.append(n);',
   '}catch(e){const n=document.createElement("output");n.id="catalog-smoke";n.dataset.status="fail";n.textContent=String(e);document.body.append(n)}},650);</script>',
   '</body></html>'
  ].join('\n');
  const file=path.join(dir,mode+'.html');fs.writeFileSync(file,fixture);
  const output=await runChromeFixture(chrome,file,'catalog-smoke');
  const mark=output.match(/<output id="catalog-smoke" data-status="(pass|fail)">([^<]*)<\/output>/);
  assert.ok(mark,'Prueba sin resultado '+mode);
  assert.equal(mark[1],'pass',mode+' '+mark[2]);
  console.log('PASS catálogo V169 '+mode+' · checkout verificado/anon/sin inventario ficticio');
 }
}finally{fs.rmSync(dir,{recursive:true,force:true});}

