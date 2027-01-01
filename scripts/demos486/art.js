/* Original vector artwork for CLAN CARTAN. The same scene is used as the
   compact poster and animated in each local MP4. No network or user data. */
const colors = {
 cobra:['#3a2376','#ae75d3','#ffaf84','#ffda78'],
 cochera:['#143d97','#3d90d8','#ffd3a6','#8fc9ff'],
 alquiler:['#09465b','#3eaaac','#ffca80','#5af2cd'],
 stream:['#321464','#873bb8','#fe7281','#d7acff']
};
const demos={
 cobra:['COBRA YA',
  ['Encuentra el préstamo','En Mi cartera, filtra por vencimiento.','Vencidos','Vence hoy','7 días'],
  ['Registra un abono','Elige la cuota o indica el monto recibido.','Saldo actual','S/ 420.00','Abono de S/ 100.00'],
  ['Entrega el comprobante','Confirma el pago y comparte el recibo.','Saldo restante','S/ 320.00','Descargar PDF']],
 cochera:['MI COCHERA',
  ['Registra un carrito','Añade al titular y define la tarifa diaria.','Carrito 01','S/ 5.00','por día'],
  ['Revisa los pendientes','Abre la ficha para consultar la deuda.','3 días','S/ 15.00','Por cobrar'],
  ['Confirma el cobro','Registra el monto recibido y revisa el recibo.','Carrito 01','S/ 0.00','Al día']],
 alquiler:['MI ALQUILER',
  ['Organiza tu inmueble','Registra las habitaciones o locales.','Piso 1','Habitación 02','Libre'],
  ['Crea el contrato','Asigna el inquilino y la renta mensual.','Habitación 02','S/ 450.00','al mes'],
  ['Registra el pago','Revisa el saldo de cada contrato.','Saldo','S/ 0.00','Pagado']],
 stream:['STREAM BULL’S',
  ['Encuentra un servicio','Busca por nombre o por proveedor.','Catálogo','Música','30 días'],
  ['Compara las ofertas','Revisa el precio, la duración y el vendedor.','Proveedor A','S/ 10.00','30 días'],
  ['Activa tu tarifa','Suscríbete para ver precios de distribuidor.','Proveedor A','S/ 8.00','Distribuidor']]
};
function art(key,t=4){
 const [top,mid,bottom,accent]=colors[key];
 const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const grad=(id,a,b,c=b,x=0)=>'<linearGradient id="'+id+'" x2="'+x+'" y2="1"><stop stop-color="'+a+'"/><stop offset=".58" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient>';
 const pi=Math.PI, sin=Math.sin,cos=Math.cos,clamp=a=>Math.max(0, Math.min(1,a));
 const ease=a=>1-(1-clamp(a))**3;
 const r=(x,y,w,h,r,c,more='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${more}/>`;
 const dot=(x,y,d,c)=>`<circle cx="${x}" cy="${y}" r="${d}" fill="${c}"/>`;
 const p=(d,c,more='')=>`<path d="${d}" fill="${c}" ${more}/>`;
 const g=(transform,content,more='')=>`<g transform="${transform}" ${more}>${content}</g>`;
 const star=(x,y,z)=>g(`translate(${x} ${y}) scale(${z})`,p('M0-9Q1-1 8 0Q1 1 0 9Q-1 1-8 0Q-1-1 0-9','#fffbe6'));
 const blue='#14274b',mint='url(#mint)',gold='url(#gold)',white='#fffee7';
 const defs=[grad('sky',top,mid,bottom),grad('gold','#fff9b7','#ffcf47','#f98d23',.45),
 grad('mint','#c6fff5','#43dbcb','#1277a3',.35),grad('purple','#f1cfff','#9d7dfa','#5740c3',.4),
 grad('ink','#344e86','#132444','#0a1630'),grad('light','#fff','#d6ecff','#7d9cd2',.3),
 grad('warm','#ffebbd','#ffa555','#fc6c3b',.6),
 '<radialGradient id="glow"><stop stop-color="#fff2c2" stop-opacity=".48"/><stop offset="1" stop-color="#fff2c2" stop-opacity="0"/></radialGradient>'].join('');
 const landscape=r(0,0,480,240,0,'url(#sky)')+dot(345,94,113,'url(#glow)')+dot(345,94,52,white)+
 many(30,i=>dot(6+i*71%464,8+i*i*11%101,1+sin(i+t*2)*.65,white))+
 g('translate('+(-t*2.5)+' 0)',p('M-10 83Q42 84 58 72Q82 49 103 74Q123 65 140 79L190 84ZM371 106Q385 103 400 92Q413 75 442 91L454 92L490 106Z','#fcfaff','opacity=".23"'))+
 p('M0 158L58 110L82 136L133 92L189 155L246 125L308 160L393 90L421 130L480 88V240H0Z',top,'opacity=".46"')+
 p('M0 146L52 165L126 129L218 175L260 142L312 170L426 120L480 156V240H0Z',top,'opacity=".73"')+
 many(24,i=>{let y=120+(i*37)%69;return r(i*21-7,y,22,96,1,i%2?'#20345b':blue)+many(3,j=>r(i*21,y+8+j*12,7,4,1,(j+i)%3===0?accent:'#49608d'));})+
 r(0,198,480,42,0,'url(#ink)')+p('M26 206H449L392 210H98Z M114 226H349L306 229H133Z',mid,'opacity=".55"')+
 '<ellipse cx="241" cy="207" rx="156" ry="14" fill="#080d27" opacity=".63"/>';
 const coin=(x,y,scale)=>g(`translate(${x} ${y}) scale(${scale})`,
  dot(3,5,28,'#d47413')+dot(0,0,28,gold)+dot(0,0,22,'#f39919')+dot(0,1,20,gold)+
  p('M7-9Q-10-15-8-4Q-7 0 1 0C13 0 10 15-7 9M0-14V14','none','stroke="#af5b0a" stroke-width="4" stroke-linecap="round"'));
 const check=(x,y)=>g(`translate(${x} ${y}) scale(${.8+.2*ease((t%4)*3)})`,dot(0,2,26,blue)+dot(0,0,25,mint)+p('M-11 0L-3 8L12-9','none','stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"'));
 let subject='';
 if(key==='cobra'){
  subject=g('translate(105 36) rotate(-5 130 85)',r(4,6,249,154,20,blue)+r(0,0,249,154,20,'url(#light)')+r(6,6,237,142,15,'url(#ink)')+
   many(4,i=>r(25,37+i*28,197,1,0,'#51618c'))+
   many(5,i=>{const h=(32+15*i+sin(t*3+i)*5)*ease(t*1.4-.1*i);return r(28+39*i,136-h,26,h,5,i===4?gold:mint);})+
   p('M28 92L71 66L114 76L162 42L207 22M190 17L211 20L208 37','none',`stroke="#ffda82" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="280" stroke-dashoffset="${280*(1-ease(t*.78))}"`))+
   many(4,i=>g(`translate(307 ${198-i*11-60*(1-ease(t*2-.24*i))})`,r(0,0,66,12,6,'#db7610')+r(0,-3,66,10,5,gold)))+coin(294,174+sin(t*2)*2,1.35)+coin(106,172,1.18)+check(345,59+sin(t*2)*3);
 }else if(key==='cochera'){
  const dx=-118*(1-ease(t*.86));
  const wheel=x=>g(`translate(${x} 184) rotate(${dx*2.35})`,dot(0,0,26,blue)+dot(0,0,21,'url(#light)')+dot(0,0,17,blue)+many(8,i=>g('rotate('+i*45+')',r(-1.5,-16,3,16,2,'#b2dafa')))+dot(0,0,7,gold));
  subject=g(`translate(${dx} 0)`,r(144,54,9,110,3,gold)+r(314,54,9,110,3,gold)+r(151,79,163,37,3,'#c1f1ff','opacity=".42"')+
   many(6,i=>dot(172+i*24,112-3*Math.cos(t*3+i),12,i%2?gold:'url(#warm)'))+
   r(138,114,194,64,8,blue)+r(139,112,191,60,8,mint)+r(126,111,217,11,4,'url(#light)')+
   r(178,128,114,31,12,blue)+many(3,i=>star(208+27*i,143,i===1?1.2:.8))+
   p('M128 61L151 23H315L338 61Z',gold)+many(7,i=>p(`M${128+i*30} 61L${151+23.4*i} 23h24L${158+i*30} 61v6a15 15 0 0 1-30 0Z`,i%2?'url(#light)':'url(#warm)'))+
   r(148,16,170,10,5,blue)+r(150,15,166,7,4,mint)+p('M327 137H362L379 113H396','none','stroke="#b3eaff" stroke-width="8" stroke-linecap="round"')+wheel(173)+wheel(295))+check(361,78+sin(t*2)*4);
 }else if(key==='alquiler'){
  subject=r(153,86,196,113,4,'url(#warm)')+r(267,64,75,132,3,'#315480')+r(125,87,139,112,4,'url(#light)')+
   p('M123 94L193 32L267 94Z','#fff4d9')+p('M190 29H293L356 92H257Z','url(#mint)')+
   p('M106 98L191 24H292L357 92H263L192 39L115 107Z',blue)+p('M191 24H292L352 84H260Z',mint)+
   r(114,192,246,13,5,'url(#light)')+r(169,133,45,60,4,blue)+r(177,139,30,54,2,mint)+dot(199,168,3,gold)+
   many(4,i=>{let x=[141,207,279,279][i],y=[89,89,104,150][i];return r(x,y,40,33,4,blue)+r(x+4,y+4,32,25,1,sin(t*1.9+i)>-.52?gold:'#728ec8')+r(x+18,y+2,4,29,0,blue);})+
   g(`translate(338 ${150+4*sin(t*2.5)}) rotate(${41+6*sin(t*2)})`,r(-8,12,16,74,4,gold)+r(-6,73,32,12,2,gold)+r(-6,53,26,12,2,gold)+dot(0,0,31,gold)+dot(0,0,17,'#20345b')+dot(0,2,13,'#51618c'))+
   g('translate(107 160)',r(-10,0,19,40,3,'#76523c')+dot(0,-8,32,'#136561')+dot(-6,-18,24,mint));
 }else{
  subject=g('translate(123 41) rotate(-9 110 80)',r(0,0,221,145,16,'url(#purple)'))+
   g('translate(139 39) rotate(7 110 80)',r(0,0,221,144,16,'url(#warm)'))+
   r(127,45,228,148,17,'url(#light)')+r(131,49,220,140,14,'url(#ink)')+
   many(15,i=>{const h=10+(sin(t*4+i*.89)*.5+.5)*62;return r(146+i*13,119-h/2,7,h,4,i%2?'url(#purple)':mint);})+
   dot(241,119,46,'#2e1754')+dot(241,119,40,'url(#purple)')+p('M231 97L263 119L231 141Z',white)+
   g(`translate(330 ${177+sin(2*t)*5}) rotate(-16)`,r(-51,-26,102,52,8,gold)+dot(-51,0,7,blue)+dot(51,0,7,blue)+star(-16,0,2)+many(5,i=>r(16+i*4,-14,2,28,1,blue)))+
   g(`translate(116 ${85+sin(t*2)*5}) rotate(-12)`,p('M-12 11V-21L19-27V7','none','stroke="#ffdd7a" stroke-width="7"')+dot(-19,12,11,gold)+dot(12,7,11,gold));
 }
 const sparkles=[[69,86],[401,56],[390,152],[144,28]].map(([x,y],i)=>star(x,y,1.05+.45*cos(2.6*t+i))).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240" viewBox="0 0 480 240"><defs>${defs}</defs>${landscape}${subject}${sparkles}</svg>`;
}
