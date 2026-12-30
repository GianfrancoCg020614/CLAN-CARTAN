// Run node scripts/test-support-chat-db.mjs --check. All scenarios roll back.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
export async function check(db) {
 const user='00000000-0000-0000-0000-000000000001',admin=user.slice(0,-1)+'2',other=user.slice(0,-1)+'3';
 const order='40000000-0000-0000-0000-000000000001',second=order.slice(0,-1)+'2';
 const run=async (title,test)=>{
  await db.exec('begin');
  try{ await test();console.log('PASS',title); }
  finally{await db.exec('rollback');}
 };
 const value=async sql=>(await db.query(sql)).rows[0];
 const wallet=async()=>Number((await value("select sum(balance_pen) bal from public.cc_real_service_wallets")).bal);
 const state=async()=> (await value("select lifecycle from cc_internal.sb_order_delivery where order_id='"+order+"'")).lifecycle;
 async function call(role,action,data,otp=true,method='cc_support_service'){
  await db.exec("savepoint fixture");
  try{
   await db.exec("set local role authenticated;set local fixture.otp='"+(otp?'yes':'no')+"'");
   await db.query("select set_config('request.jwt.claim.sub',$1,true)",[role]);
   const result=(await db.query('select public.'+method+'($1,$2) as answer',[action,data])).rows[0].answer;
   await db.exec('reset role;release savepoint fixture');
   return result;
  }catch(e){await db.exec('rollback to savepoint fixture;release savepoint fixture');throw e}
 }
 const report=()=>({ticket_id:randomUUID(),order_id:order,body:'Prueba de falla de servicio'});
 const failSql=async (sql,pattern)=>{
  await db.exec('savepoint fails');
  await assert.rejects(db.exec(sql),pattern);
  await db.exec('rollback to savepoint fails;release savepoint fails');
 };
 const extra=async (renew=false)=>{
  await db.exec(`
   insert into public.cc_portal_stream_orders(id,buyer_id,order_code,title,service,created_at,status,price_pen)
    values('${second}','${user}','ORD-EXTRA','Plus','Stream',now(),'FULFILLED',15);
   insert into cc_internal.sb_order_delivery(order_id,duration_days,lifecycle)
    values('${second}',30,'${renew?'CONSUMED':'PENDING'}');
   insert into public.cc_real_wallet_spends(user_id,service,amount_pen,reference)
    select buyer_id,'STREAM_BULLS',price_pen,'PORTAL-BUY-'||checkout_key::text||'-STREAM_BULLS'
    from public.cc_portal_stream_orders where id='${second}';`);
  if(renew)await db.exec(`
    insert into cc_internal.sb_delivery_renewals(paid_order_id,root_order_id) values('${second}','${order}');
    update cc_internal.sb_order_delivery set valid_until=valid_until+interval '30 days' where order_id='${order}';`);
 };
 await run('Consulta normal no pausa. Dueño, OTP, estado, reintento y vigencia exacta',async()=>{
  const d=report();
  await call(user,'create',{request_id:randomUUID(),body:'Consulta',reason:'Ayuda con mi compra',order_id:order},true,'cc_support398');
  assert.equal(await state(),'ACTIVE');
  await assert.rejects(call(other,'report',d),/Selecciona/);
  assert.deepEqual(await call(other,'purchases',{}),[]);
  assert.equal((await call(user,'purchases',{}))[0].paused,false);
  assert.equal((await call(user,'report',d)).id,d.ticket_id);
  assert.equal(await state(),'SUSPENDED');
  assert.equal((await call(user,'purchases',{}))[0].paused,true);
  assert.equal((await call(user,'report',d)).already_processed,true);
  assert.equal((await call(user,'report',report())).id,d.ticket_id);
  assert.deepEqual(await call(other,'details',d),{});
  assert.equal((await call(user,'orders',{})).length,1);
  await assert.rejects(call(user,'resume',d),/ADMIN/);
  await assert.rejects(call(admin,'refund',{...d,expected_pen:20},false),/ADMIN/);
  await assert.rejects(call(admin,'status',{...d,request_id:randomUUID(),status:'RESOLVED'},true,'cc_support398'),/reanudar/);
  await failSql("update cc_internal.sb_order_delivery set lifecycle='ACTIVE'",/pausa/);
  const a=await call(user,'details',d);
  assert.equal(a.can_decide,false);
  assert.equal(a.refund_pen,20);
  assert.ok(Math.abs(a.parts[0].used_seconds-864000)<10);
  await call(admin,'resume',d);
  const b=await call(admin,'details',d);
  assert.ok(Math.abs(Date.parse(b.new_end)-Date.parse(b.decided_at)-a.remaining_seconds*1000)<2);
  assert.equal(await state(),'ACTIVE');
  assert.equal(await wallet(),2);
  assert.deepEqual(await call(user,'orders',{}),[]);
  await assert.rejects(call(admin,'refund',{...d,expected_pen:20}),/otra decisión/);
  assert.equal((await call(admin,'resume',d)).already_processed,true);
  const more=report();await call(user,'report',more);
  assert.equal((await call(admin,'details',more)).refund_pen,20);
 });
 await run('S/ 30, 10 días usados, S/ 20 de saldo real, comisión y abono único',async()=>{
  const d=report();await call(user,'report',d);
  await assert.rejects(call(admin,'refund',{...d,expected_pen:30}),/importe/);
  await assert.rejects(call(admin,'refund_order',{request_id:randomUUID(),order_code:'ORD-TEST',amount_pen:30,reason:'Manual'},true,'cc_finance_admin'),/pausa/);
  assert.equal(await wallet(),2);
  await call(admin,'refund',{...d,expected_pen:20});
  assert.equal(await wallet(),22);
  assert.equal(await state(),'CANCELLED');
  assert.deepEqual(await call(user,'purchases',{}),[]);
  assert.equal((await value('select count(*)::int n from public.cc_real_wallet_refunds')).n,1);
  assert.equal(Number((await value('select commission_pen from cc_internal.finance_order_adjustments')).commission_pen),2);
  assert.equal((await call(admin,'refund',{...d,expected_pen:20})).already_processed,true);
  assert.equal((await call(user,'details',d)).outcome,'REFUNDED');
  await assert.rejects(call(admin,'resume',d),/otra decisión/);
  await assert.rejects(call(user,'report',report()),/tiempo activo/);
  assert.equal((await call(user,'thread',d,true,'cc_support398')).ticket.status,'RESOLVED');
  await failSql("update cc_internal.sb_order_delivery set lifecycle='ACTIVE'",/pausa/);
  assert.equal(await wallet(),22);
 });
 await run('Reembolso parcial anterior y cupo reservado sin afectar otro pedido',async()=>{
  await extra();
  await call(admin,'refund_order',{request_id:randomUUID(),order_code:'ORD-TEST',amount_pen:3,reason:'Ajuste'},true,'cc_finance_admin');
  const d=report();await call(user,'report',d);
  await failSql("update cc_internal.sb_order_delivery set account_id='50000000-0000-0000-0000-000000000001',lifecycle='ACTIVE' where order_id='"+second+"'",/cupo reservado/);
  assert.equal((await call(admin,'details',d)).refund_pen,17);
  await call(admin,'refund',{...d,expected_pen:17});
  assert.equal(await wallet(),22);
  assert.equal((await value("select lifecycle from cc_internal.sb_order_delivery where order_id='"+second+"'")).lifecycle,'PENDING');
 });
 await run('Renovación vinculada con otro precio y reversión atómica',async()=>{
  await extra(true);
  const d=report();await call(user,'report',d);
  const a=await call(admin,'details',d);
  assert.equal(a.refund_pen,35);assert.equal(a.parts.length,2);
  assert.equal((await call(user,'orders',{})).length,2);
  assert.deepEqual(await call(other,'orders',{}),[]);
  await db.exec("update public.cc_real_wallet_spends set amount_pen=1 where amount_pen=30");
  await assert.rejects(call(admin,'refund',{...d,expected_pen:35}),/concilian/);
  assert.equal(await wallet(),2);
  assert.equal(await state(),'SUSPENDED');
  assert.equal((await call(user,'details',d)).outcome,'PAUSED');
  await db.exec("update public.cc_real_wallet_spends set amount_pen=30 where amount_pen=1");
  await call(admin,'refund',{...d,expected_pen:35});
  assert.equal(await wallet(),37);
  const rows=await call(user,'orders',{});
  assert.equal(rows.length,2);
  assert.ok(rows.every(row=>row.ticket_id===d.ticket_id&&row.credited_pen===35&&row.outcome==='REFUNDED'));
 });
 await run('Falla seleccionada desde una renovación sin duplicar pausa ni contar dos veces',async()=>{
  await extra(true);
  const d={...report(),order_id:second};await call(user,'report',d);
  assert.equal((await call(user,'report',report())).id,d.ticket_id);
  await new Promise(resolve=>setTimeout(resolve,160));
  await call(admin,'resume',d);
  const h=await call(user,'details',d);
  const elapsed=Date.parse(h.decided_at)-Date.parse(h.paused_at);
  assert.ok(elapsed>=140);
  assert.equal(Date.parse(h.new_end)-Date.parse(h.previous_end),elapsed);
 });
 await run('Caducados rechazados, liquidación pendiente bloquea el reembolso y conserva pausa',async()=>{
  const d=report();
  await db.exec("update cc_internal.sb_order_delivery set valid_until=now()-interval '1 day'");
  assert.deepEqual(await call(user,'purchases',{}),[]);
  await assert.rejects(call(user,'report',d),/tiempo activo/);
  await db.exec("update cc_internal.sb_order_delivery set valid_until=now()+interval '20 days'");
  await call(user,'report',d);
  const id=randomUUID();
  await db.exec("insert into cc_internal.finance_settlements values('"+id+"','APPROVED');insert into cc_internal.finance_settlement_lines values('"+order+"','"+id+"')");
  await assert.rejects(call(admin,'refund',{...d,expected_pen:20}),/liquidación/);
  assert.equal(await state(),'SUSPENDED');assert.equal(await wallet(),2);
 });
 const seller=user.slice(0,-1)+'4',outside=user.slice(0,-1)+'5';
 const chat=(who,action,data,otp=true)=>call(who,action,data,otp,'cc_support398');
 const canViewFile=async(who,id,otp=true)=>{
  await db.query("select set_config('request.jwt.claim.sub',$1,true),set_config('fixture.otp',$2,true)",[who,otp?'yes':'no']);
  await db.exec('set local role authenticated');
  const a=await value("select cc_internal.support398_file_access('"+id+"/photo.jpg') ok");
  await db.exec('reset role');return a.ok;
 };
 await run('El vendedor ve solo sus fallas en Control y conversa sin datos de la billetera',async()=>{
  const normal=await chat(user,'create',{request_id:randomUUID(),reason:'Ayuda con mi compra',order_id:order,body:'Consulta privada'});
  const d=report();await call(user,'report',d);
  const queue={queue:'sales'},msg={ticket_id:d.ticket_id,request_id:randomUUID(),body:'Vamos a revisarlo.'};
  assert.equal((await chat(seller,'context',{})).seller,true);
  assert.equal((await chat(seller,'context',{},false)).seller,false);
  assert.deepEqual(await chat(seller,'list',{}),[]);
  await assert.rejects(chat(seller,'list',queue,false),/Control/);
  assert.deepEqual(await chat(outside,'list',queue),[]);
  const sales=await chat(seller,'list',queue);
  assert.equal(sales.length,1);assert.equal(sales[0].id,d.ticket_id);
  assert.equal(sales[0].customer_email,null);
  await assert.rejects(chat(seller,'thread',{ticket_id:normal.id}),/no disponible/);
  await assert.rejects(chat(seller,'thread',d,false),/no disponible/);
  await assert.rejects(chat(outside,'thread',d),/no disponible/);
  await assert.rejects(chat(outside,'send',msg),/no disponible/);
  await assert.rejects(chat(seller,'status',{...d,status:'RESOLVED'}),/ADMIN/);
  assert.equal(await canViewFile(seller,d.ticket_id),true);
  assert.equal(await canViewFile(seller,normal.id),false);
  assert.equal(await canViewFile(seller,d.ticket_id,false),false);
  assert.equal(await canViewFile(outside,d.ticket_id),false);
  await chat(seller,'send',msg);await chat(seller,'send',msg);
  const sent=(await chat(user,'thread',d)).messages.filter(m=>m.from_seller);
  assert.equal(sent.length,1);assert.equal(sent[0].body,msg.body);
  const t=await chat(seller,'thread',d);assert.equal(t.ticket.owner_id,undefined);
  assert.ok(t.messages.every(m=>!m.sender_id));
  const h=await call(seller,'details',d);
  assert.equal(h.can_resume,true);assert.equal(h.can_decide,false);assert.equal(h.refund_pen,null);
  await assert.rejects(call(outside,'resume',d),/ADMIN/);
  await assert.rejects(call(seller,'resume',d,false),/ADMIN/);
  await assert.rejects(call(seller,'refund',{...d,expected_pen:20}),/ADMIN/);
  await db.exec("update public.cc_portal_super_resellers set enabled=false");
  await assert.rejects(call(seller,'resume',d),/ADMIN/);
  await assert.rejects(chat(seller,'thread',d),/no disponible/);
  await db.exec("update public.cc_portal_super_resellers set enabled=true");
  await call(seller,'resume',d);
  assert.equal((await call(seller,'resume',d)).already_processed,true);
  assert.equal(await wallet(),2);assert.equal(await state(),'ACTIVE');
  assert.equal((await chat(admin,'thread',d)).ticket.status,'RESOLVED');
  assert.equal((await chat(seller,'list',{...queue,status:'RESOLVED'})).length,1);
  await assert.rejects(call(admin,'refund',{...d,expected_pen:20}),/otra decisión/);
 });
 await run('Revisión mantiene la pausa y exige ADMIN con OTP para acreditar una sola vez',async()=>{
  const d=report();await call(user,'report',d);
  await assert.rejects(call(outside,'review',d),/ADMIN/);
  await assert.rejects(call(user,'review',d),/ADMIN/);
  await call(seller,'review',d);
  assert.equal((await call(seller,'review',d)).already_processed,true);
  assert.equal(await wallet(),2);assert.equal(await state(),'SUSPENDED');
  assert.equal((await chat(admin,'list',{}))[0].review_pending,true);
  assert.equal((await call(seller,'details',d)).can_resume,false);
  await assert.rejects(call(seller,'resume',d),/ADMIN/);
  await assert.rejects(call(seller,'refund',{...d,expected_pen:20}),/ADMIN/);
  await assert.rejects(call(admin,'refund',{...d,expected_pen:20},false),/ADMIN/);
  await call(admin,'refund',{...d,expected_pen:20});
  assert.equal(await wallet(),22);assert.equal(await state(),'CANCELLED');
  assert.equal((await call(seller,'details',d)).review_pending,false);
 });
 await run('El ADMIN puede solucionar después de la revisión sin abono',async()=>{
  const d=report();await call(user,'report',d);
  await call(seller,'review',d);await call(admin,'resume',d);
  assert.equal(await wallet(),2);assert.equal(await state(),'ACTIVE');
 });
 await run('La renovación y el servicio original deben ser de la misma tienda',async()=>{
  await extra(true);
  await db.exec("update public.cc_portal_stream_orders set seller_id='"+outside+"' where id='"+second+"'");
  const d={...report(),order_id:second};await call(user,'report',d);
  for(const who of [seller,outside]){
   assert.deepEqual(await chat(who,'list',{queue:'sales'}),[]);
   await assert.rejects(call(who,'resume',d),/ADMIN/);
  }
 });
}
