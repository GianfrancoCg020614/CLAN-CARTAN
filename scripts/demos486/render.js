// Offline renderer. Each 4-second chapter is readable without audio.
const canvas=document.createElement('canvas');
canvas.width=canvas.height=864;
const ctx=canvas.getContext('2d');
const round=(x,y,w,h,rad,color,stroke)=>{
 ctx.beginPath();ctx.roundRect(x,y,w,h,rad);ctx.fillStyle=color;ctx.fill();
 if(stroke){ctx.lineWidth=2;ctx.strokeStyle=stroke;ctx.stroke();}
};
function caption(str,x,y,size,color='#fff',align='center',weight=750,max=806){
 ctx.font=weight+' '+size+'px "Open Sans", sans-serif';
 ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';
 ctx.fillText(str,x,y,max);
}
async function renderFrame(key,frame){
 const t=frame/24,i=Math.min(2,Math.floor(t/4)),part=t-i*4;
 const [brand,...steps]=demos[key], [title,subtitle,name,amount,label]=steps[i];
 const ease=a=>1-(1-Math.min(1,Math.max(0,a)))**3;
 const [base,,,accent]=colors[key],navy='#0a1123';
 ctx.fillStyle=navy;ctx.fillRect(0,0,864,864);
 const im=new Image();
 im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(art(key,t));
 await im.decode();
 ctx.save();
 ctx.drawImage(im,0,-40,864,432);
 const shade=ctx.createLinearGradient(0,286,0,392);
 shade.addColorStop(0,'#0a112300');shade.addColorStop(1,navy);
 ctx.fillStyle=shade;ctx.fillRect(0,286,864,106);
 round(28,21,242,49,25,'#091124e8','#ffffff56');
 caption(brand,149,46,21,'#fff','center',800,214);
 round(718,21,116,49,25,'#091124e8','#ffffff56');
 caption('0'+(i+1)+' / 03',776,46,22,accent);
 ctx.globalAlpha=Math.min(ease((part+.03)*2.6),i<2?ease((4-part)*4):1);
 ctx.translate(0,24*(1-ease(part*2)));
 caption(title,432,414,53);
 caption(subtitle,432,478,31,'#cbd8ed','center',500,784);
 round(48,536,768,172,34,'#121f37','#2c4162');
 const inCard=ease((part-.28)*2);
 ctx.globalAlpha*=inCard;ctx.translate(0,(1-inCard)*22);
 if(key==='cobra'&&!i){
  ['Vencidos','Vence hoy','7 días'].forEach((s,j)=>{
   const selected=j===0&&part>.85;
   round(66+245*j,571,234,98,19,selected?accent:'#1e304a');
   caption(s,183+245*j,622,30,selected?'#181327':'#becfe6');
  });
  if(part>.85&&part<1.55){ctx.strokeStyle='#ffda78a0';ctx.lineWidth=4;ctx.beginPath();ctx.arc(235,644,(part-.85)*48,0,Math.PI*2);ctx.stroke();}
 }else{
  caption(name,82,582,29,'#c6d7f0','left',550,362);
  caption(amount,82,648,45,accent,'left',800,403);
  const badgeWidth=Math.max(192,Math.min(label.length*17+38,316)),bx=780-badgeWidth;
  ctx.globalAlpha*=ease((part-.6)*2.6);
  round(bx,585,badgeWidth,74,22,i===2?'#67efd5':accent);
  caption(label,bx+badgeWidth/2,623,27,navy,'center',800,badgeWidth-24);
  if(i===2){
   const f=ease((part-.9)*2.4);
   ctx.strokeStyle='#67efd5';ctx.lineCap='round';ctx.lineWidth=5;
   ctx.beginPath();ctx.moveTo(83,686);ctx.lineTo(83+688*f,686);ctx.stroke();
  }
 }
 ctx.restore();
 caption('CLAN CARTAN',54,776,23,'#7bead6','left',800);
 caption(key==='stream'?'Precios de ejemplo. Varían por oferta.':'Datos de ejemplo',811,776,24,'#adbfd9','right',500,502);
 for(let n=0;n<3;n++){
  round(54+n*256,812,244,7,4,'#263753');
  if(t>n*4)round(54+n*256,812,Math.min(244,61*(t-n*4)),7,4,accent);
 }
 return canvas.toDataURL('image/jpeg',.965).split(',')[1];
}
