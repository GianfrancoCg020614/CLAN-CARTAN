from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import shutil
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=Path(__file__).resolve().parents[1]))
Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)
products=[dict(id=str(i),service=name,title=name+' '+kind,duration_days=days,price_pen=price,seller_name=seller,stock=2,price_tier='PUBLIC') for i,(name,kind,days,price,seller) in enumerate([
 ('Netflix','Cuenta completa',30,24,'Norte'),('Netflix','Perfil',90,17,'Sur'),('Spotify','Premium',30,11,'Música Sur')])]
def intercept(route):
    path=route.request.url
    if path.startswith(url+'/'): return route.continue_()
    if '/rest/v1/' in path:
        if 'cc_catalog_facets' in path:
            return route.fulfill(json={'offers':{'0':{'tone':'#ce237f','effect':'Nebulosa'},'1':{'tone':'#1766d7','effect':'Nebulosa y rayos'}}})
        return route.fulfill(json=products if 'public_catalog_v3' in path else [])
    route.abort()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    for width in (390,1366):
        page=b.new_page(viewport={'width':width,'height':844})
        page.on('pageerror',lambda e: print(e,flush=True))
        page.route('**/*',intercept)
        page.goto(url,wait_until='domcontentloaded')
        page.wait_for_function('window.cc169OpenCatalog!==undefined')
        page.evaluate('cc169OpenCatalog()')
        search=page.locator('#cc117-search')
        group=page.locator('.cc-service')
        expect(group).to_contain_text('Netflix')
        for q in ['ver series','netflx','Netflix']:
            search.fill(q)
            expect(group).to_be_visible()
            expect(page.locator('.cc169-offer')).to_have_count(0)
        group.click()
        offers=page.locator('.cc169-offer')
        expect(offers).to_have_count(2)
        expect(offers.first).to_contain_text('Sur')
        expect(offers.first.locator('.cc-art')).to_have_attribute('data-effect','Nebulosa y rayos')
        expect(offers.last.locator('.cc-art')).to_have_attribute('data-effect','Nebulosa')
        page.get_by_label('Acceso',exact=True).select_option('Cuenta completa')
        expect(offers).to_have_count(1)
        expect(offers).to_contain_text('Norte')
        page.locator('.cc-back').click()
        for q,name in [('Netflix Norte 30 dias','Norte'),('musica sur','Spotify'),('escuchar música','Spotify')]:
            search.fill(q)
            expect(offers).to_have_count(1)
            expect(offers).to_contain_text(name)
        search.fill('')
        page.locator('[data-category="Audio y música"]').first.click()
        expect(offers).to_have_count(1)
        expect(group).to_have_count(0)
        page.close()
    b.close()
server.shutdown()
print('PASS catálogo, proveedores y filtros')
