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
    for width in (390,1366,320):
        page=b.new_page(viewport={'width':width,'height':844})
        page.on('pageerror',lambda e: print(e,flush=True))
        page.route('**/*',intercept)
        page.goto(url,wait_until='domcontentloaded')
        page.wait_for_function('window.cc169OpenCatalog!==undefined')
        expect(page.locator('script[src*="v169-catalogo-unico.js"]')).to_have_count(1)
        expect(page.locator('link[href*="v169-catalogo-perfil.css"]')).to_have_count(1)
        page.evaluate("CCTheme.set(innerWidth===320?'light':'dark');cc169OpenCatalog()")
        search=page.locator('#cc117-search')
        def capture(label):
            page.wait_for_timeout(220)
            page.screenshot(path='artifacts/catalog-'+label+'-'+str(width)+'.jpg',quality=96,animations='disabled')
            assert page.locator('.cc399-catalog').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        def highlighted(element):
            expect(element).to_be_visible()
            assert 'rgb(255, 207, 69)' in element.evaluate('e=>getComputedStyle(e).backgroundImage')
        group=page.locator('.cc-service')
        expect(group).to_contain_text('Netflix')
        page.keyboard.press('/')
        expect(search).to_be_focused()
        search.fill('sinresultados')
        page.get_by_role('button',name='Ver todo el catálogo',exact=True).click()
        expect(search).to_have_value('')
        expect(group).to_be_visible()
        expect(page.locator('.cc169-verified-grid .cc391-usd:visible')).to_have_count(0)
        capture('servicios')
        highlighted(page.locator('.cc117-category-item[aria-pressed=true]'))
        for q in ['ver series','netflx','Netflix']:
            search.fill(q)
            expect(group).to_be_visible()
            expect(page.locator('.cc169-offer')).to_have_count(0)
        group.click()
        expect(page.locator('.cc-back')).to_be_focused()
        offers=page.locator('.cc169-offer')
        expect(offers).to_have_count(2)
        expect(offers.first).to_contain_text('Sur')
        expect(offers.first.locator('.cc-art')).to_have_attribute('data-effect','Nebulosa y rayos')
        expect(offers.last.locator('.cc-art')).to_have_attribute('data-effect','Nebulosa')
        page.get_by_label('Acceso',exact=True).select_option('Cuenta completa')
        expect(offers).to_have_count(1)
        expect(offers).to_contain_text('Norte')
        highlighted(page.get_by_label('Acceso',exact=True))
        capture('filtros')
        page.get_by_role('button',name='Limpiar filtros',exact=True).click()
        expect(offers).to_have_count(2)
        page.locator('.cc-back').click()
        expect(group).to_be_focused()
        for q,name in [('Netflix Norte 30 dias','Norte'),('musica sur','Spotify'),('escuchar música','Spotify')]:
            search.fill(q)
            expect(offers).to_have_count(1)
            expect(offers).to_contain_text(name)
        search.fill('')
        if width<1000:
            page.get_by_role('button',name='Ver todas las categorías').click()
            assert page.locator('#cc117-categories').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        page.locator('[data-category="Audio y música"]').first.click()
        expect(page.locator('.cc-expand-categories')).to_have_attribute('aria-expanded','false')
        expect(offers).to_have_count(1)
        expect(group).to_have_count(0)
        highlighted(page.locator('.cc117-category-item[aria-pressed=true]'))
        page.wait_for_timeout(480)
        assert page.locator('.cc117-category-item[aria-pressed=true]').evaluate('e=>{let r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth}')
        page.locator('.cc117-theme').click()
        expect(page.locator('html')).to_have_attribute('data-cc-theme','dark' if width==320 else 'light')
        page.close()
    b.close()
server.shutdown()
print('PASS catálogo, proveedores y filtros')
