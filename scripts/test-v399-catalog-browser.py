"""Real local catalogue, synthetic API responses; no purchase or external messages."""
from pathlib import Path
from datetime import datetime,timezone
import json,shutil,time,struct,zlib
from playwright.sync_api import expect, sync_playwright
def flyer_png():
 def chunk(kind,data):
  return struct.pack('!I',len(data))+kind+data+struct.pack('!I',zlib.crc32(kind+data))
 width,height=180,320
 pixels=b''.join(b'\x00'+bytes((22,y%175+40,143))*width for y in range(height))
 return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('!2I5B',width,height,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(pixels))+chunk(b'IEND',b'')
OUT=Path('artifacts/v399');OUT.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
 for width in [1366,390,320]:
  for role in ['visitor','affiliate','admin']:
   c=b.new_context(viewport={'width':width,'height':900 if width>600 else 844});mode=['products'];errors=[]
   products=[{'id':'11111111-1111-4111-8111-11111111111'+str(i),'service':service,'title':title,'description':desc,'duration_days':30,'price_pen':12+i,'price_tier':'PUBLIC','stock':5,'seller_name':'Vendedor de prueba'} for i,(service,title,desc) in enumerate([('Netflix','Netflix · Acceso mensual','Condiciones de acceso al servicio.'),('Canva','Canva · Diseño creativo','Edición creativa y recursos digitales.'),('Spotify','Spotify · Música','Condiciones de acceso al servicio.'),('Disney+','Disney+ · Entretenimiento','Condiciones de acceso al servicio.')])]
   products[0]['flyer_path']='/'.join([products[0]['id']]*3)+'.png'
   c.route('**/storage/v1/object/public/cc-stream-flyers/**',lambda r:r.fulfill(content_type='image/png',body=flyer_png()))
   logo_path='22222222-2222-4222-8222-222222222222.png'
   c.route('**/storage/v1/object/public/cc-stream-supplier-logos/**',lambda r:r.fulfill(content_type='image/png',body=flyer_png()))
   def route(r):
    n=r.request.url.split('/rest/v1/')[-1].split('?')[0];value=[]
    if n=='rpc/cc_portal_public_catalog_v3':
     if mode[0]=='error':r.fulfill(status=503,json={'message':'Controlled connection failure'});return
     value=products if mode[0]=='products' else []
    elif n=='rpc/cc424_catalog_suppliers':value=[{'product_id':products[0]['id'],'public_id':'Proveedor Norte','logo_path':logo_path}]
    elif n=='rpc/cc422_catalog_terms':value='🛡️ Soporte sintético\nHorario de prueba'
    elif n=='cc_admins':value=[{'user_id':'fixture'}] if role=='admin' else []
    elif n=='rpc/cc_finance_wallet':value={'available_pen':17}
    r.fulfill(json=value)
   c.route('**/rest/v1/**',route);c.route('**/functions/v1/**',lambda r:r.fulfill(json={}))
   c.route('https://open.er-api.com/**',lambda r:r.fulfill(json={'result':'success','base_code':'USD','rates':{'PEN':3.4},'time_last_update_unix':int(time.time())-100,'time_next_update_unix':int(time.time())+86400}))
   page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto('http://127.0.0.1:8000/',wait_until='domcontentloaded');page.wait_for_function('window.cc169OpenCatalog&&window.CCTheme')
   if role!='visitor':page.evaluate("CC_V53_SESSION={root:location.origin,key:'fixture',jwt:'fixture-token',userId:'fixture',isAdmin:"+str(role=='admin').lower()+"};cc166OpenPanel();");page.wait_for_function("document.querySelector('#cc166-role')?.textContent.includes('Cuenta verificada')")
   page.evaluate('cc169OpenCatalog()');page.wait_for_function("document.querySelectorAll('.cc169-offer').length===4");page.wait_for_timeout(1200)
   assert page.locator('#app .cc117-header').count()==1;assert page.locator('#app h1').count()==1;assert page.locator('#app .admin-fab').count()==0;assert page.locator('#cc77back').is_hidden();assert page.locator('#cc77demobanner').is_hidden();assert page.locator('#cy53open').is_hidden();assert page.locator('#cy54adminShortcut').is_hidden()
   if role=='visitor':assert page.locator('#cc169-whatsapp-admin').is_visible();assert page.locator('#cc169-whatsapp-admin').evaluate('(n)=>!!n.closest(".cc117-actions-top")');assert page.locator('#cc398-support-launcher').is_hidden()
   else:assert page.locator('#cc169-whatsapp-admin').count()==0;assert page.locator('#cc398-support-launcher').is_visible();assert page.locator('#cc398-support-launcher').evaluate('(n)=>!!n.closest(".cc117-actions-top")')
   page.evaluate("window.__catalogInput=document.querySelector('#cc117-search')");page.locator('#cc117-search').fill('edicion');page.wait_for_function("document.querySelectorAll('.cc169-offer').length===1");assert page.evaluate("__catalogInput===document.querySelector('#cc117-search')");assert 'Canva' in page.locator('.cc169-offer').inner_text();page.locator('#cc117-search').fill('');page.wait_for_function("document.querySelectorAll('.cc169-offer').length===4")
   page.evaluate("window.__catalogHeader=document.querySelector('.cc117-header')");page.get_by_role('button',name='Recursos',exact=True).click();page.wait_for_function("document.querySelectorAll('.cc169-offer').length===1");page.get_by_role('button',name='Todos',exact=True).click();page.wait_for_function("document.querySelectorAll('.cc169-offer').length===4")
   assert page.evaluate("__catalogHeader===document.querySelector('.cc117-header')")
   assert page.locator('.cc423-search-hero').count()==0
   expect(page.locator('.cc423-seller').first).to_have_text('Proveedor Norte')
   expect(page.locator('.cc424-catalog-logo')).to_be_visible()
   search=page.locator('#cc117-search')
   search.fill('disney plus')
   expect(page.locator('.cc169-offer')).to_have_count(1)
   expect(page.locator('#cc423-suggestions option')).to_have_count(1)
   if width<=520:
    assert page.locator('.cc169-offer').first.evaluate('(e)=>e.offsetWidth >= e.parentElement.clientWidth - 2')
   page.get_by_role('button',name='Limpiar búsqueda').click()
   expect(search).to_be_focused()
   expect(page.locator('.cc169-offer')).to_have_count(4)
   for theme in ['light','dark']:
    page.evaluate('(v)=>CCTheme.set(v)',theme)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    if width<=520:
     columns=page.locator('.cc169-verified-grid').evaluate("(e)=>getComputedStyle(e).gridTemplateColumns.split(' ').length")
     assert columns==(2 if width>360 else 1)
    assert 'panel-stream-dunas-v451.webp' in page.locator('.cc399-catalog').evaluate('(e)=>getComputedStyle(e).backgroundImage')
    assert page.locator('.cc169-buy').count()==4
    cover=page.get_by_role('button',name='Ver detalles de Netflix · Acceso mensual')
    expect(cover.locator('img')).to_be_visible()
    assert cover.evaluate('(e)=>Math.abs(e.offsetWidth-e.offsetHeight)<=1')
    assert cover.locator('img').evaluate('(e)=>getComputedStyle(e).objectFit')=='contain'
    assert 'Condiciones de acceso' not in page.locator('.cc169-offer').first.inner_text()
    page.evaluate('scrollTo(0,0)')
    page.screenshot(path=str(OUT/f'catalog-{role}-{width}-{theme}.png'))
    cover.click()
    dialog=page.get_by_role('dialog',name='Netflix · Acceso mensual')
    expect(dialog.locator('.cc423-large-flyer')).to_be_visible()
    expect(dialog.locator('.sp-product-identity [data-brand=netflix]')).to_be_visible()
    expect(page.locator('.cc169-offer-title [data-brand=netflix]')).to_have_count(1)
    expect(dialog.locator('.cc423-description')).to_contain_text('Condiciones de acceso')
    dialog.locator('summary').click()
    expect(dialog.locator('.cc422-terms')).to_contain_text('Horario de prueba')
    page.screenshot(path=str(OUT/f'detail-{role}-{width}-{theme}.png'))
    page.keyboard.press('Escape')
    expect(dialog).to_have_count(0)
    expect(cover).to_be_focused()
   mode[0]='empty';page.evaluate('cc169RefreshCatalog()');page.wait_for_function("document.querySelector('.cc169-status')?.textContent.includes('Todavía no hay productos')");assert page.locator('.cc169-example').count()==0;assert page.locator('.cc169-offer').count()==0;page.screenshot(path=str(OUT/f'catalog-empty-{role}-{width}.png'))
   mode[0]='error';page.evaluate('cc169RefreshCatalog()');page.wait_for_function("document.querySelector('.cc169-status')?.textContent.includes('No se pudo verificar')");mode[0]='products';page.get_by_role('button',name='Volver a consultar',exact=True).click();page.wait_for_function("document.querySelectorAll('.cc169-offer').length===4");assert not errors,errors;page.locator('.cc117-actions-top .cc117-link').click();page.wait_for_timeout(1100);assert page.locator('#cc77home').is_visible();
   if role!='visitor':assert page.locator('#cc398-support-launcher').is_visible();assert page.locator('#cc398-support-launcher').evaluate('(n)=>n.parentElement===document.body')
   c.close();print('PASS catalogue',role,width,flush=True)
 b.close()
print('PASS catalogue PC/mobile, both themes, one header/contact, no demo/floats, input preservation, filters, conditions, empty/error/retry')
