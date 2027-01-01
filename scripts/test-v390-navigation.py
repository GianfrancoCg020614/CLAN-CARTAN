"""Actual local index, synthetic API data; no real credentials, payments or messages."""
import json,re,shutil
from pathlib import Path
from datetime import datetime,timezone
from zoneinfo import ZoneInfo
from playwright.sync_api import expect,sync_playwright
OUT=Path('artifacts/v390');OUT.mkdir(parents=True,exist_ok=True)
Path('artifacts/v403').mkdir(parents=True,exist_ok=True)
BACK=Path('artifacts/v405');BACK.mkdir(parents=True,exist_ok=True)
V411=Path('artifacts/v411');V411.mkdir(parents=True,exist_ok=True)
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),args=['--no-sandbox'])
 for width in [1920,1366,768,390,320]:
  c=b.new_context(viewport={'width':width,'height':900 if width>850 else 844},locale='es-PE');pending=[];writes=[];errors=[];loan_payloads=[];fixture_loan_paid=[True]
  today=datetime.now(timezone.utc).date().isoformat()
  def route(r):
   req=r.request;n=req.url.split('/rest/v1/')[-1].split('?')[0];data=req.post_data_json or {}
   value=[]
   if n=='cc_businesses':value=[{'id':'stream','code':'STREAM_BULLS'}]
   elif n=='cc_memberships':value=[{'id':'member','business_id':'stream','role':'RESELLER','status':'ACTIVE'}]
   elif n=='cc_subscriptions':value=[{'membership_id':'member','status':'ACTIVE','start_at':'2026-01-01','end_at':'2099-12-31'}]
   elif n=='rpc/cc_portal_my_business_access_v316':value={'business_access':[{'service':s,'status':'ACTIVE','active_until':'2099-12-31','funding':'VERIFIED_REAL'} for s in ['STREAM_BULLS','COBRA_YA','MI_COCHERA','MI_ALQUILER']]}
   elif n=='rpc/cc_portal_my_stream_orders':value=[{'id':'fixture-order','order_code':'ORD-123456','buyer_id':'fixture-user','title':'Servicio sintético','status':'FULFILLED','price_pen':10}]
   elif n=='rpc/cc_support398':
    if data['p_action']=='context':value={'admin':False}
    elif data['p_action']=='purchases':value=[{'id':'fixture-order','order_code':'ORD-123456','title':'Servicio sintético'}]
   elif n=='rpc/cc_finance_wallet':value={'available_pen':'17.00'}
   elif n=='rpc/cc_finance_rates':value=[{'service':s,'amount_pen':15} for s in ['COBRA_YA','MI_COCHERA','MI_ALQUILER']]
   elif n=='rpc/sb_oper_has_access_v195':value=True
   elif n=='rpc/mc_ensure_account':value=[{'user_id':'fixture-user','subscription_until':'2099-12-31','currency':'PEN','bonus_pen':0}]
   elif n=='rpc/mc373_workspace':value={'rows':[],'summary':[],'total':0,'cart_count':0,'selected':None}
   elif n=='rpc/ma_ensure_account':value=[{'active':True,'role':'RESELLER','subscription_until':'2099-12-31','currency':'PEN'}]
   elif n=='ma_properties':value=[{'id':1,'name':'Inmueble sintético'}]
   elif n=='ma_units':value=[{'id':1,'property_id':1,'serial':1,'kind':'HABITACION','alias':'Cuarto sintético','currency':'PEN','monthly_rate':300}]
   elif n=='ma_tenants':value=[{'id':'fixture-tenant','full_name':'Inquilino sintético','document_number':'00000000'}]
   elif n=='ma_leases':value=[{'id':'fixture-lease','unit_id':1,'tenant_id':'fixture-tenant','state':'ACTIVE','mode':'MONTH','currency':'PEN','start_on':'2026-01-01','next_due_on':'2099-01-01'}]
   elif n=='rpc/ma388_summary':value={'currencies':[],'units':1,'occupied':1,'available':0,'tenants':1,'leases':[{'id':'fixture-lease','balance':300}],'summary':[],'ending':[]}
   elif n in ['rpc/cy372_context','rpc/cy372_set_timezone']:value={'configured':True,'timezone':'UTC','local_date':today,'verified_at':datetime.now(timezone.utc).isoformat()}
   elif n=='rpc/cy371_access':value={'allowed':True,'admin':False,'expires_at':'2099-12-31'}
   elif n in ['rpc/cy371_dashboard','rpc/cy372_dashboard']:value={'portfolios':[],'currencies':[],'clients':0,'active':0,'today':0,'tomorrow':0,'late':0,'soon':0,'paid':0,'attention':0,'local_date':today,'timezone':'UTC','verified_at':datetime.now(timezone.utc).isoformat()}
   elif n=='rpc/cy371_list':value={'rows':[],'total':0}
   elif n=='rpc/cy371_search':
    value=[{'kind':'loan','id':'fixture-loan','full_name':'Préstamo sintético'}] if 'Prueba ficha' in str(data) else [{'kind':'client','id':'fixture-client','full_name':'Cliente sintético'}]
   elif n=='rpc/cy371_client':value={'id':'fixture-client','phone':'+51900000000'}
   elif n=='rpc/cy371_loan':
    value={'id':'fixture-loan','client_id':'fixture-client','full_name':'Cliente sintético','status':'ACTIVE',
           'currency':'PEN','principal':'500.00','total_due':'550.00','paid':'100.00' if fixture_loan_paid[0] else '0.00','balance':'450.00' if fixture_loan_paid[0] else '550.00',
           'monthly_rate':10,'months':1,'issued_on':'2095-12-31','final_due':'2096-01-31',
           'installments':[{'installment_number':1,'due_on':'2096-01-31','amount':'550.00','paid_total':'100.00'}],'payments':[],'corrections':[],'extensions':[]}
   elif n=='rpc/cy371_mutate':
    if data['p_kind']=='correct':
     return r.fulfill(status=422,json={'message':'Rechazo sintético de corrección'})
    if data['p_kind']=='loan':
     loan_payloads.append(data['p_data'])
     return r.fulfill(status=422,json={'message':'Prueba sintética de envío'})
    writes.append(data);pending.append(r);return
   r.fulfill(json=value)
  c.route('**/rest/v1/**',route);c.route('**/functions/v1/**',lambda r:r.fulfill(json={}))
  page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto('http://127.0.0.1:8000/',wait_until='domcontentloaded');page.wait_for_function('window.cc166ReturnToBusinesses&&window.cy53&&window.mc158Open&&window.ma1611MiAlquiler')
  page.evaluate("CC_V53_SESSION={root:location.origin,key:'fixture',jwt:'fixture-token',userId:'fixture-user',displayName:'Operador sintético',isReseller:true};cc166OpenPanel()")
  page.wait_for_function("document.querySelector('#cc166-role')?.textContent.includes('Cuenta verificada')")
  if width in (390,1366):
   shortcuts=page.locator('.cc316-business-status .cc-open-business')
   expect(shortcuts).to_have_count(4)
   for brand,root,close in [('cobraya','#cy53layer','[data-action=back]'),('cochera','#mc158layer','#mc158close'),('alquiler','#ma1611layer','#ma1611close')]:
    page.locator('.cc316-business-status [data-brand='+brand+'] .cc-open-business').click()
    expect(page.locator(root)).to_be_visible()
    page.locator(root+' '+close).first.click()
    page.evaluate('cc166OpenPanel()')
    expect(shortcuts).to_have_count(4)
   assert not writes and not loan_payloads
  for module,opener,layer,back,modal,new in [
   ('cobra','cy53.open()','#cy53layer','[data-action=back]','dialog[open]','[data-action=new-client]'),
   ('cochera','mc158Open()','#mc158layer','#mc158close','#mc158dialog','[data-action=new]'),
   ('alquiler','ma1611MiAlquiler.open()','#ma1611layer','#ma1611close','#ma1612dialog','[data-ma-action=new-property]')]:
   page.evaluate(opener);page.locator(layer+' '+new).first.wait_for();page.locator(layer+' '+new).first.click();page.locator(modal).wait_for();page.keyboard.press('Escape');assert page.locator(modal).count()==0;assert page.locator(layer).is_visible()
   if module=='cobra':
    page.locator(new).first.click()
    expect(page.locator('#cy53layer .cc420-identity')).to_contain_text('Operador sintético')
    expect(page.get_by_label('País y código de llamada')).to_have_value('PE')
    number=page.get_by_label('Número de teléfono sin prefijo')
    number.fill('987111222')
    expect(page.locator('dialog[open] input[name=phone]')).to_have_value('+51987111222')
    page.get_by_label('País y código de llamada').select_option('CO')
    number.fill('3001234567')
    expect(page.locator('dialog[open] input[name=phone]')).to_have_value('+573001234567')
    if width==390:page.screenshot(path=str(V411/'contacto-v420.png'),animations='disabled')
    assert page.locator('dialog [name=full_name]').evaluate("(el)=>getComputedStyle(el.closest('label')).gridColumnEnd==='-1'")
    if width==390: page.screenshot(path=str(V411/'cliente-v415.png'),animations='disabled')
    page.keyboard.press('Escape')
    page.locator('#cy371search').fill('Prueba ficha')
    page.locator('#cy371results button').first.click()
    amounts=page.locator('.cy415-loan-amounts')
    expect(amounts.locator('[data-tone=interest] dd')).to_have_text(re.compile(r'50\.00'))
    expect(amounts.locator('[data-tone=balance] dd')).to_have_text(re.compile(r'450\.00'))
    if width==390: page.screenshot(path=str(V411/'ficha-v415.png'),animations='disabled')
    page.get_by_role('button',name='Avisar por WhatsApp',exact=True).click()
    expect(page.get_by_label('Mensaje',exact=True)).to_have_value(re.compile(r'Te saludamos desde COBRA YA!.*Saldo total al.*450\.00.*www\.ClanCartan\.com',re.S))
    page.keyboard.press('Escape')
    page.get_by_role('button',name='Resumen para el cliente',exact=True).click()
    summary=page.get_by_label('Vista previa del mensaje')
    expect(summary).to_have_value(re.compile(r'Capital:.*Interés pactado:.*Total por cancelar:.*Vencimiento final:',re.S))
    expect(page.get_by_role('link',name='Abrir WhatsApp')).to_have_attribute('href',re.compile(r'^https://wa.me/51900000000'))
    if width==390: page.screenshot(path=str(V411/'sumilla-v418.png'),animations='disabled')
    page.keyboard.press('Escape')
    expect(page.get_by_role('button',name='Ampliar 1 mes o más',exact=True)).to_have_count(0)
    page.locator('dialog[open] .cc446-disclosure > summary',has_text='Más acciones').click()
    page.get_by_role('button',name='Ampliar 1 mes o más',exact=True).click()
    expect(page.get_by_label('Meses adicionales (1–12)')).to_have_value('1')
    page.get_by_label('Meses adicionales (1–12)').fill('2')
    expect(page.locator('.cy411-preview')).to_contain_text('31 mar. 2096')
    expect(page.locator('.cy411-preview')).to_contain_text('1 → 3 meses')
    page.keyboard.press('Escape')
    page.get_by_role('button',name='Corregir préstamo',exact=True).click()
    expect(page.get_by_label('Fecha de inicio',exact=True)).to_be_disabled()
    expect(page.get_by_text('Fecha bloqueada porque hay abonos registrados.')).to_be_visible()
    page.get_by_label('Motivo del cambio').fill('Caso sintético de prueba')
    page.get_by_role('checkbox',name='Confirmo los datos y el cambio solicitado.').check()
    page.get_by_role('button',name='Guardar cambio',exact=True).click()
    expect(page.get_by_text('Rechazo sintético de corrección',exact=True)).to_be_visible()
    expect(page.get_by_label('Fecha de inicio',exact=True)).to_be_disabled()
    expect(page.get_by_label('Capital',exact=True)).to_be_enabled()
    if width==390:page.screenshot(path=str(V411/'reintento-v421.png'),animations='disabled')

    for _ in range(3): page.keyboard.press('Escape')
    fixture_loan_paid[0]=False
    page.locator('#cy371search').fill('Prueba ficha editable')
    page.locator('#cy371results button').first.click()
    page.locator('dialog[open] .cc446-disclosure > summary',has_text='Más acciones').click()
    page.get_by_role('button',name='Corregir préstamo',exact=True).click()
    page.get_by_label('Fecha de inicio',exact=True).fill('2096-01-31')
    expect(page.get_by_label('Vencimiento final',exact=True)).to_have_value('2096-02-29')
    page.get_by_label('Plazo (meses)',exact=True).fill('2')
    expect(page.get_by_label('Vencimiento final',exact=True)).to_have_value('2096-03-31')
    page.get_by_label('Plazo (meses)',exact=True).fill('1')
    expect(page.get_by_label('Vencimiento final',exact=True)).to_have_value('2096-02-29')
    comparison=page.locator('.cy417-comparison')
    expect(comparison.get_by_role('columnheader',name='Antes')).to_be_visible()
    expect(comparison.get_by_role('columnheader',name='Después')).to_be_visible()
    expect(comparison.locator('tbody tr')).to_have_text(re.compile(r'31 ene.*29 feb'))
    expect(page.get_by_text('Total por cancelar',exact=True)).to_be_visible()
    assert writes==[]
    if width==390:
     comparison.scroll_into_view_if_needed()
     for theme in ('light','dark'):
      page.evaluate('(theme)=>CCTheme.set(theme)',theme)
      page.screenshot(path=str(V411/f'comparar-v417-{theme}.png'),animations='disabled')
    for _ in range(3): page.keyboard.press('Escape')
    page.locator('#cy371search').fill('')
    page.locator('[data-action=new-loan]').first.click()
    page.locator('#cy371pickClient').fill('Cliente')
    page.locator('#cy371pickResults button').first.click()
    form=page.locator('dialog[open] form')
    expect(form.locator('[name=issued_on]')).to_have_value(datetime.now(ZoneInfo('America/Lima')).date().isoformat())
    form.locator('[name=issued_on]').fill('2095-12-31')
    form.locator('[name=months]').fill('2')
    form.locator('[name=installments]').fill('3')
    form.locator('[name=principal]').fill('100')
    expect(form.locator('[name=final_due]')).to_have_value('2096-02-29')
    expect(form.locator('#cy411-dates li')).to_have_count(3)
    if width in (1366,390):page.screenshot(path=str(V411/f'prestamo-{width}.png'),animations='disabled')
    if width==390:
     form.locator('#cy411-dates li').last.scroll_into_view_if_needed()
     page.screenshot(path=str(V411/'cronograma-390.png'),animations='disabled')
    form.locator('[type=submit]').click()
    expect(form.get_by_text('Prueba sintética de envío')).to_be_visible()
    assert loan_payloads[-1]['issued_on']=='2095-12-31'
    page.locator('dialog[open] [data-action=close-modal]').click()
    nav='.cy371-tabs' if width<=1000 else '.cy371-sidebar'
    expect(page.locator(nav)).to_be_visible()
    if width<=1000:assert page.locator('.cy371-tabs button').evaluate_all("ns=>ns.length===5 && ns.every(n=>n.getBoundingClientRect().left>=0 && n.getBoundingClientRect().right<=innerWidth+1)")
    for state in ['late','today','soon','paid','all','active']:
     chip=page.locator('.cy469-list-chips [data-action="loan-filter:'+state+'"]')
     chip.click()
     expect(chip).to_have_attribute('aria-pressed','true')
     expect(page.locator('.cy469-list-chips [aria-pressed=true]')).to_have_count(1)
    page.locator(nav+' [data-action="nav:clients"]').click()
    expect(page.locator('#cy53layer [data-action=refresh]')).to_have_count(1)
    page.locator('#cy371sort').select_option('name')
    page.locator(nav+' [data-action="nav:reports"]').click()
    previous=page.locator('[data-action=previous-view]')
    page.screenshot(path=str(BACK/f'cobra-{width}.png'))
    previous.click()
    assert page.locator('#cy371sort').input_value()=='name'
    previous.click()
    expect(previous).to_be_hidden()
   elif module=='cochera':
    page.locator(layer+' '+new).first.click()
    worker=page.locator('#mc158new [name=workerName]')
    expect(worker).to_be_hidden()
    page.locator('.mc-worker summary').click()
    worker.fill('Ejemplo')
    for _ in range(2):page.locator('.mc-worker summary').click()
    expect(worker).to_have_value('Ejemplo')
    page.keyboard.press('Escape')
    nav='.mc396-tabs' if width<=850 else '.mc158sidebar'
    page.locator(nav+' [data-view=carts]').click()
    expect(page.locator('.mc158main [data-action=new]')).to_have_count(1)
    page.locator('#mc158state').select_option('RETIRED')
    page.locator(nav+' [data-view=sales]').click()
    expect(page.locator('.mc158main [data-action=pick-sale]')).to_have_count(1)
    page.locator('[data-action=previous-section]').click()
    page.locator(nav+' [data-view=reports]').click()
    expect(page.locator('.mc158main h2')).to_have_text('Reportes')
    previous=page.locator('[data-action=previous-section]')
    page.screenshot(path=str(BACK/f'cochera-{width}.png'))
    previous.click()
    assert page.locator('#mc158state').input_value()=='RETIRED'
    previous.click()
    expect(previous).to_be_hidden()
   else:
    page.locator('[data-ma-action=room]').first.click()
    room=page.locator('#ma1612dialog')
    expect(room.get_by_role('button',name='Registrar pago',exact=True)).to_be_visible()
    expect(room.get_by_role('button',name='Luz y agua',exact=True)).to_have_count(0)
    if width==390:page.screenshot(path=str(V411/'alquiler-acciones-v446.png'),animations='disabled')
    room.get_by_role('button',name='Registrar pago',exact=True).click()
    expect(page.locator('#ma3dialog [name=amount]')).to_be_visible()
    page.locator('#ma3dialog [data-ma3-action=dismiss]').click()
    room.locator('[data-ma-action=close]').click()
    for area in ('inquilinos','contratos'):
     if width<=850:page.locator('.ma1611-head [data-ma388-menu]').click()
     page.locator(f'[data-area={area}]').click()
    previous=page.locator('.ma388-previous')
    page.screenshot(path=str(BACK/f'alquiler-{width}.png'))
    previous.click()
    assert page.locator('[data-area=inquilinos]').get_attribute('aria-current')=='page'
    previous.click()
    expect(previous).to_be_hidden()
   wallet={'cobra':'[data-action=wallet]','cochera':'[data-action=wallet]','alquiler':'[data-ma388-wallet]'}[module]
   page.locator(layer+' '+wallet).first.click();page.locator('#cc166-panel .cc177-back').click();assert page.locator(layer).is_visible()
   if module=='cobra':
    page.locator(new).first.click();page.locator('dialog[open] [name=full_name]').fill('Cliente anterior');page.locator('dialog[open] [type=submit]').click();page.wait_for_timeout(250);assert len(pending)==1
    page.locator('dialog[open] [data-action=close-modal]').click();page.locator(new).first.click();page.locator('dialog[open] [name=full_name]').fill('Nuevo borrador');page.evaluate('window.__draft=document.querySelector("dialog[open]")');pending.pop().fulfill(json={'id':'synthetic-client'});page.wait_for_timeout(400)
    assert page.evaluate('__draft===document.querySelector("dialog[open]")');assert page.locator('dialog[open] [name=full_name]').input_value()=='Nuevo borrador';page.keyboard.press('Escape')
   for theme in ['light','dark']:
    page.evaluate('(v)=>CCTheme.set(v)',theme);page.wait_for_timeout(350)
    # Returning from the wallet rebuilds the toolbar on the next render.
    expect(page.locator(layer+' [data-cc-theme-toggle]')).to_have_count(1)
    expect(page.locator(layer+' [data-cc-theme-toggle]')).to_be_visible()
    host={'cobra':'.cc398-theme-bar','cochera':'.mc395-toolbar','alquiler':'.cc401-tools'}[module]
    page.wait_for_function("([layer,host])=>!!document.querySelector(layer+' '+host+' #cc398-support-launcher')",arg=[layer,host])
    assert page.locator('#cc398-support-launcher').evaluate("n=>getComputedStyle(n).position==='static'")
    assert page.locator('#cc398-support-launcher').is_visible()
    assert page.locator('#cc398-support-launcher').evaluate("n=>getComputedStyle(n).zIndex==='auto'")
    expect(page.locator(layer+' #cc398-support-launcher svg')).to_be_visible()
    stats={'cobra':'.cy371-stats button','cochera':'.mc158kpi','alquiler':'.ma398-stats button'}[module]
    colours=page.locator(layer+' '+stats).evaluate_all("ns=>ns.map(n=>getComputedStyle(n).backgroundImage)")
    assert len(set(colours))>=3,(module,theme,colours)
    page.screenshot(path='artifacts/v403/'+module+'-'+str(width)+'-'+theme+'.png')
    if width==390:page.screenshot(path=str(V411/f'{module}-{theme}-{width}.png'),animations='disabled')
    if module=='cobra':
     page.locator(layer).evaluate('(n)=>n.scrollTop=95');page.wait_for_timeout(100)
     assert page.locator('.cy371-search label').evaluate("n=>{const r=n.getBoundingClientRect();return !!document.elementFromPoint(r.right-20,r.top+r.height/2)?.closest('.cy371-header')}")
     page.screenshot(path='artifacts/v403/cobra-scrolled-'+str(width)+'-'+theme+'.png')
     page.locator(layer).evaluate('(n)=>n.scrollTop=0')
    page.locator(layer+' '+new).first.click();page.locator(modal).wait_for()
    page.keyboard.press('Escape');assert page.locator(modal).count()==0
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    page.screenshot(path='artifacts/v398/'+module+'-'+str(width)+'-'+theme+'.png')
   page.screenshot(path=str(OUT/(module+'-'+str(width)+'.png')));page.locator(layer+' '+back).click()
   if module in ['cobra','cochera','alquiler']:
    assert page.locator('#cc166-panel').is_hidden();assert page.locator('#cc77home').is_visible()
    assert page.evaluate('CC_V53_SESSION.jwt')=='fixture-token'
    page.evaluate('cc166OpenPanel();cc166ReturnToBusinesses()')
   page.wait_for_selector('#cc166-panel:not([hidden]) .cc167-tab');assert page.locator('.cc167-tab').count()==4;assert not page.locator(layer).is_visible();assert page.evaluate('CC_V53_SESSION.jwt')=='fixture-token';assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   results.append({'module':module,'width':width,'status':'pass'});print('PASS',module,width,flush=True)
  page.locator('.cc167-tab').first.click();page.wait_for_selector('#cc166-panel.sb389-mode');
  if width<=850:page.locator('[data-sb389-menu]').click()
  expect(page.get_by_label('Actualizar datos',exact=True)).to_have_text('Actualizar')
  page.get_by_role('button',name='Mis compras',exact=True).click()
  assert page.locator('#cc166-nav [aria-label="Mis compras"]').get_attribute('aria-current')=='page'
  assert page.locator('.sb389-exit').is_visible()
  expect(page.get_by_role('button',name='Consultar código',exact=True)).to_be_visible()
  if width==390:page.screenshot(path=str(V411/'pedidos-v419.png'),animations='disabled')
  expect(page.locator('.cc167-order-row').get_by_role('button',name='Soporte',exact=True)).to_be_visible()
  page.locator('.cc167-order-row').get_by_role('button',name='Soporte',exact=True).click()
  expect(page.get_by_label('Seleccionar mi compra')).to_have_value('fixture-order')
  expect(page.get_by_label('Producto del pedido')).to_have_value('fixture-order')
  if width==390:page.screenshot(path=str(V411/'soporte-v419.png'),animations='disabled')
  page.keyboard.press('Escape')
  page.get_by_role('button',name='Consultar código',exact=True).click()
  expect(page.get_by_label('Número de pedido')).to_have_value('ORD-123456')
  page.locator('.sb389-back').click()
  previous=page.locator('.sb389-back')
  expect(previous).to_be_in_viewport()
  previous.hover()
  page.screenshot(path=str(BACK/f'stream-{width}.png'))
  previous.click()
  assert page.locator('#cc166-nav [aria-label="Mis compras"]').get_attribute('aria-current')=='false'
  for theme in ['light','dark']:
   page.evaluate('(v)=>CCTheme.set(v)',theme);page.wait_for_timeout(350)
   if width==390:page.screenshot(path=str(V411/f'stream-{theme}-{width}.png'),animations='disabled')
   assert page.locator('#cc166-panel [data-cc-theme-toggle]').count()==1;page.screenshot(path='artifacts/v398/stream-'+str(width)+'-'+theme+'.png')
  page.locator('.sb389-exit').click();assert page.locator('#cc166-panel').is_hidden();assert page.locator('#cc77home').is_visible();assert not errors,errors;assert len(writes)==1
  results.append({'module':'stream','width':width,'status':'pass'});c.close()
 # The actual mobile cart detail must survive a secondary form and preserve its DOM/scroll.
 for width in [390,320]:
  page=b.new_page(viewport={'width':width,'height':844});page.goto('http://127.0.0.1:8000/artifacts/mc373/premium.html');page.locator('[data-action=select-cart]').first.click();page.locator('#mc158dialog').wait_for();page.evaluate('window.__detail=document.querySelector("#mc158dialog")');page.locator('#mc158dialog [data-action=payment]').click();page.locator('#mc158pay').wait_for();page.locator('[data-action=previous-dialog]').click();assert page.evaluate('__detail===document.querySelector("#mc158dialog")');assert 'Ficha del carrito' in page.locator('#mc158dialog').inner_text();page.keyboard.press('Escape');assert page.locator('#mc158dialog').count()==0;page.locator('[data-action=select-cart]').first.click();page.locator('#mc158dialog').wait_for();page.evaluate("CC_V53_SESSION.userId='other-owner';mc158Open()");page.wait_for_timeout(150);assert page.locator('#mc158dialog').count()==0;results.append({'module':'cochera nested return','width':width,'status':'pass'});page.close()
 b.close()
(OUT/'results.json').write_text(json.dumps(results,indent=2));print('PASS',len(results),'navigation cases, controlled data only')
