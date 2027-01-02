// Motion graphics in logical pixels. A single orbit comes from the original Blender scenes.
const demos={
 stream:{brand:'STREAM BULL’S',tone:'#bf9bff',glow:'#7346e6',title:['Elige mejor','en el catálogo'],out:['S/ 25 al año','Accede a precios de distribuidor'],steps:[
  ['Busca un servicio','Prueba con el nombre de la plataforma.','Catálogo','Buscar','Netflix','Disney+','ChatGPT','Buscar Netflix'],
  ['Compara precios','La misma oferta, con y sin suscripción.','Netflix · 30 días','Precio público','S/ 15','Suscriptor','S/ 8','Ahorras S/ 7'],
  ['Suscríbete','Los servicios se pagan por separado.','Membresía anual','STREAM BULL’S','S/ 25.00','Vigencia','1 año','Revisar suscripción']]},
 cobra:{brand:'COBRA YA',tone:'#ffd370',glow:'#cb7028',title:['De la cuota','al comprobante'],out:['Abono registrado','Saldo pendiente de S/ 35'],steps:[
  ['Revisa los vencidos','Filtra los préstamos por fecha.','Préstamos','Todos','Vencidos','Lucía R.   ·   Cuota 03','S/ 60.00','Abonar'],
  ['Registra el abono','Escribe lo que recibiste.','Lucía R.','Importe recibido','S/ 25.00','Saldo anterior','S/ 60.00','Revisar saldo'],
  ['Confirma el saldo','Guarda el comprobante de pago.','Cuota 03','Saldo pendiente','S/ 35.00','Abono','S/ 25.00','Ver comprobante']]},
 cochera:{brand:'MI COCHERA',tone:'#8ac8ff',glow:'#3063ed',title:['Cada carrito,','cada cobro'],out:['Pago registrado','Recibo disponible en la ficha'],steps:[
  ['Registra un carrito','Indica el titular y la tarifa diaria.','Carrito 08','Titular','Mateo R.','Tarifa por día','S/ 4.00','Guardar carrito'],
  ['Revisa los días','Abre la ficha antes del cobro.','Carrito 08','Días pendientes','3 días','3 × S/ 4.00','S/ 12.00','Cobrar'],
  ['Registra el pago','Confirma el importe y el medio.','Recibo de pago','Total recibido','S/ 12.00','Medio de pago','Efectivo','Ver recibo']]},
 alquiler:{brand:'MI ALQUILER',tone:'#62f4cb',glow:'#008779',title:['Tu alquiler,','mes a mes'],out:['Renta al día','Saldo pendiente de S/ 0'],steps:[
  ['Añade un inmueble','Registra la habitación o el local.','Inmueble','Nombre','Casa Norte','Habitación','N.º 03','Guardar'],
  ['Crea el contrato','Indica el inquilino y la renta.','Habitación 03','Inquilina','María P.','Renta mensual','S/ 450.00','Guardar contrato'],
  ['Anota el pago','Comprueba el saldo del contrato.','Renta mensual','Pago recibido','S/ 450.00','Pendiente','S/ 0.00','Pago registrado']]}
};
const canvas=document.createElement('canvas'),c=canvas.getContext('2d',{alpha:false});
canvas.width=900;canvas.height=1120;
const clip=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clip(x))**3,smooth=x=>clip(x)**2*(3-2*clip(x)),tau=Math.PI*2;
let frames,logo,spec,key;
const img=async url=>{const x=new Image();x.src=url;await x.decode();return x;};
async function prepare(k){
 key=k;spec=demos[k];
 const font=await new FontFace('Jakarta','url(/assets/lumen/jakarta.woff2)',{weight:'200 800'}).load();
 document.fonts.add(font);
 logo=await img('/assets/lumen/clan.webp');
 frames=await Promise.all(Array.from({length:49},(_,i)=>img('/artifacts/motion487/'+k+'/'+String(i).padStart(2,'0')+'.png')));
 c.imageSmoothingQuality='high';
}
const color=(f,a)=>f+Math.round(255*clip(a)).toString(16).padStart(2,'0');
function box(x,y,w,h,r,b,s){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=b;c.fill();
 if(s){c.strokeStyle=s;c.lineWidth=2;c.stroke()}
}
function glow(x,y,r,b,p){
 const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,color(b,p));g.addColorStop(1,color(b,0));
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function label(str,x,y,size,col='#f4f9ff',w=800,align='left',max=804){
 c.fillStyle=col;c.font=w+' '+size+'px Jakarta,sans-serif';c.letterSpacing=(size>50?-.042*size:-.019*size)+'px';
 c.textBaseline='middle';c.textAlign=align;c.fillText(str,x,y,max);
}
function stroke(coords,col,w=4){
 c.beginPath();c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';
 coords.forEach(([x,y],n)=>n?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
}
function arc(x,y,r,s,e,col,w){
 c.beginPath();c.arc(x,y,r,s,e);c.lineWidth=w;c.strokeStyle=col;c.stroke();
}
function fillGradient(y,b,d){
 const g=c.createLinearGradient(60,y,820,y+114);g.addColorStop(0,b);g.addColorStop(1,d);return g;
}
function model(t,x,y,size){
 const frame=Math.round((t*24)%96),im=frames[frame<=48?frame:96-frame];
 c.drawImage(im,x-size/2,y-size*.31+6*Math.sin(t*2.5),size,size*360/580);
}
function background(t){
 const {glow:g,tone:a}=spec;
 c.fillStyle='#060e21';c.fillRect(0,0,900,1120);
 glow(710,235,700,g,.38);glow(100,910,630,'#15478e',.38);
 for(let i=0;i<73;i++){
  const x=(i*147.57)%901,y=(i**2*7.147+1200-11*t)%1120;
  box(x,y,3,3,1.5,color('#d8f6ff',.25+.19*Math.cos(t*2+i)));
 }
 for(let j=0;j<4;j++){
  c.beginPath();c.ellipse(475,570,650+j*45,270+j*52,-.68+t*.035,0,tau);
  c.strokeStyle=color(a,.15-j*.025);c.lineWidth=1.4;c.stroke();
 }
 c.drawImage(logo,33,29,100,87);
 label('CLAN CARTAN',131,73,29,'#f5fbff',800);
 label(spec.brand,844,73,30,a,800,'right');
}
function cover(t,end){
 const {tone:a,title,out}=spec,p=end?t-17.5:t;
 const f=ease((p+.08)*2.1);
 c.save();c.globalAlpha=(end?1:1-smooth((t-2.22)*3.58))*(end?f:1);
 const y=397-(1-f)*28;
 glow(450,y,414,a,.22);
 model(t,450,y,(end?620:737)*(.89+.11*f));
 const tag=end?(key==='stream'?'STREAM BULL’S':'EJEMPLO'):'GUÍA RÁPIDA';
 box(288,635,324,64,32,'#0d1c38',color(a,.6));
 label(tag,450,666,30,a,800,'center',300);
 label(end?out[0]:title[0],450,778+30*(1-f),end?78:85,'#fff',800,'center');
 label(end?out[1]:title[1],450,876+32*(1-f),end?52:82,fillGradient(845,'#74f6e2',a),800,'center');
 if(end)label('clancartan.com',450,981,36,'#c6d9f7',650,'center');
 c.restore();
}
function touch(x,y,t){
 if(t<0||t>1.35)return;
 const f=ease(t*2.2),r=smooth((t-.43)*1.6);
 c.save();c.globalAlpha=clip(t*8)*(1-smooth((t-.86)*2.25));
 arc(x,y,22+72*r,0,tau,color('#fff',.92*(1-r)),4);
 c.translate(x+60*(1-f),y+115*(1-f));
 c.rotate(-.23);c.beginPath();c.moveTo(0,0);c.lineTo(44,43);c.lineTo(23,45);c.lineTo(11,64);c.closePath();
 c.fillStyle='#fff';c.fill();c.strokeStyle='#051427';c.lineWidth=4;c.stroke();c.restore();
}
function chapter(t,i,p){
 const {tone:a}=spec,[title,subtitle,name,k,v,l,m,b]=spec.steps[i],navy='#0a1930',muted='#c2d4ee';
 c.save();
 const f=ease(p*3.4),out=smooth((p-4.72)/.28);
 c.globalAlpha=f*(1-out);c.translate((1-f)*78-out*42,0);
 for(let j=0;j<3;j++){
  box(52+269*j,139,254,8,4,'#2c3a56');
  if(j<=i)box(52+269*j,139,Math.max(8,254*(j===i?p/5:1)),8,4,a);
 }
 label('PASO 0'+(i+1),56,224,33,a,800);
 label(title,52,303,63,'#fff',800,'left',563);
 label(subtitle,54,378,37,muted,600,'left',795);
 model(t,755,252,284);
 const slide=ease((p-.16)*2.3);
 c.save();c.translate(0,(1-slide)*68);c.globalAlpha*=slide;
 box(50,451,800,486,43,fillGradient(451,'#172c50','#101c33'),'#4b6386');
 label(name,92,522,44,'#fff',800,'left',605);
 if(key==='stream'&&i===1){
  // Illustrative offer only. No catalog data or price override.
  const mint='#60f4d8';
  box(592,491,215,62,31,'#392e59','#9675c7');
  label('EJEMPLO',700,521,30,'#e4cfff',800,'center');
  box(92,583,314,187,30,navy,'#415777');
  label(k,249,631,32,muted,650,'center');
  label(v,249,704,65,'#f1f6fd',800,'center');
  const arrow=ease((p-.66)*2.25),gain=ease((p-1.02)*2.1),reveal=ease((p-1.85)*2.15);
  c.save();c.globalAlpha*=arrow;
  stroke([[425,677],[425+49*arrow,677]],mint,7);
  stroke([[457,658],[476,677],[457,696]],mint,7);
  c.restore();
  c.save();c.globalAlpha*=gain;c.translate(0,25*(1-gain));
  glow(650,678,197,mint,.17);
  box(494,583,314,187,30,'#0c3543',mint);
  label(l,651,631,33,'#cdfff4',700,'center');
  label(m,651,704,75,mint,800,'center');
  c.restore();
  c.save();c.globalAlpha*=reveal;c.translate(0,19*(1-reveal));
  box(92,801,716,99,29,fillGradient(814,'#4ef2cf','#97ebff'));
  label(b,450,850,49,navy,800,'center');
  c.restore();c.restore();
  label('Los precios varían según la oferta.',450,993,32,muted,600,'center');
  c.restore();
  return;
 }
 for(let j=0;j<3;j++)box(732+23*j,513,10,10,5,'#b6c4e6');
 const filter=key==='cobra'&&i===0,search=key==='stream'&&i===0;
 const selected=p>=1.55,showValue=ease((p-.48)*1.24),done=smooth((p-3.1)*3);
 if(filter){
  for(let j=0;j<2;j++){
   const on=selected===(j===1);
   box(92+363*j,588,350,104,24,on?a:'#0a182e');
   label(j?v:k,267+363*j,640,38,on?navy:muted,800,'center');
  }
 }else{
  box(92,568,716,135,24,'#081831',color(a,.71));
  label(k,119,603,30,muted,600);
  const val=v.slice(0,Math.round(v.length*showValue));
  label(val+(showValue<1?'│':''),118,659,46,a,800,'left',621);
  if(search){arc(743,626,19,0,tau,'#bfd6f9',5);stroke([[756,640],[776,661]],'#bfd6f9',5)}
  else if(p>1.5){arc(745,636,25,0,tau,a,4);stroke([[732,635],[742,646],[759,626]],a,5)}
 }
 c.save();c.globalAlpha*=ease((p-(filter?1.54:1.24))*2.45);
 if(search){
  label('Prueba también',98,762,31,muted,650,'left',268);
  for(const [j,brand] of [l,m].entries()){
   const xx=380+219*j;
   box(xx,727,208,69,30,'#243b61','#526d9b');
   label(brand,xx+104,761,35,'#fff',800,'center');
  }
 }else{
  label(l,98,761,36,muted,650,'left',450);
  label(m,803,761,42,'#fff',800,'right',262);
 }
 c.restore();
 const last=i===2&&key!=='stream';
 const btnTone=last?'#62f1ca':a;
 const effect=Math.sin(done*Math.PI)*4;
 box(92+effect,821+effect,716-2*effect,82-2*effect,23,fillGradient(800,btnTone,'#d5f4ff'));
 label(b,450,860,36,navy,800,'center',636);
 if(filter)touch(675,646,p-1.1);
 touch(727,873,p-2.65);
 c.restore();
 label(key==='stream'?(i===0?'Ejemplos de búsqueda':'El ahorro depende de cada oferta.'):'Datos de ejemplo',450,993,30,'#c1d1e7',600,'center');
 c.restore();
}
function videoFrame(n){
 const t=n/24;background(t);
 if(t<2.5||t>=17.5)cover(t,t>=17.5);
 else{const i=Math.floor((t-2.5)/5);chapter(t,i,t-2.5-5*i)}
 return canvas.toDataURL('image/jpeg',.955).split(',')[1];
}
