"""Exercise the real manifest and worker on an isolated localhost origin."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import threading,shutil,json,struct,os
ROOT=Path(__file__).resolve().parents[1]
os.chdir(ROOT)
OUT=ROOT/'artifacts/app'
OUT.mkdir(exist_ok=True,parents=True)
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
    extensions_map={**SimpleHTTPRequestHandler.extensions_map,'.webmanifest':'application/manifest+json'}
    def do_GET(self):
        if self.path=='/control':self.path='/index.html'
        if self.path=='/offline':self.path='/offline.html'
        return super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
origin='http://127.0.0.1:'+str(server.server_port)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--host-resolver-rules=MAP * ~NOTFOUND,EXCLUDE 127.0.0.1'])
    c=b.new_context(viewport={'width':390,'height':844},locale='es-PE',user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1')
    page=c.new_page()
    page.set_default_timeout(8500)
    page.goto(origin,wait_until='domcontentloaded')
    page.wait_for_function('!!navigator.serviceWorker.controller')
    spec=page.evaluate("fetch('/app.webmanifest').then(r=>r.json())")
    assert spec['display']=='standalone' and spec['start_url']=='/'
    for i in spec['icons']:
        w,h=struct.unpack('>II',(ROOT/i['src'][1:]).read_bytes()[16:24])
        assert i['sizes']==str(w)+'x'+str(h)
    d=c.new_cdp_session(page)
    d.send('Page.enable')
    assert not d.send('Page.getAppManifest')['errors']
    print('PASS manifest, icons, service worker',flush=True)
    for w in [320,390,1366]:
        page.set_viewport_size({'width':w,'height':844})
        page.wait_for_timeout(300)
        entry=page.locator('#cartan-install')
        expect(entry).to_be_visible()
        page.screenshot(path=OUT/('home-'+str(w)+'.jpg'),quality=94)
        entry.click()
        panel=page.locator('#cartan-app-panel')
        if panel.locator('[data-app-action=install]').count()==0:
            expect(panel).to_contain_text('Agregar a Inicio')
        assert panel.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        page.screenshot(path=OUT/('install-'+str(w)+'.jpg'),quality=94)
        panel.locator('[data-app-action=close]').click()
    page.evaluate("""()=>{let e=new Event('beforeinstallprompt',{cancelable:true});
        e.prompt=()=>window.installTapped=true;e.userChoice=Promise.resolve({outcome:'accepted'});dispatchEvent(e)}""")
    entry.click()
    panel.locator('[data-app-action=install]').click()
    assert page.evaluate('window.installTapped')
    page.evaluate("dispatchEvent(new Event('appinstalled'))")
    expect(entry).to_be_hidden()
    panel.locator('[data-app-action=close]').click()
    print('PASS installation gesture, dismissal and screen widths',flush=True)
    page.set_viewport_size({'width':390,'height':844})
    c.grant_permissions(['notifications'],origin=origin)
    page.route('**/rest/v1/**',lambda r:r.fulfill(json=[]))
    logout=[]
    def close_others(route):
        logout.append((route.request.method,route.request.headers.get('authorization')))
        route.fulfill(status=204)
    page.route('**/auth/v1/logout?scope=others',close_others)
    page.evaluate("""()=>{window.CC_V53_SESSION={userId:'demo',jwt:'fake',root:location.origin,key:'fixture'};CartanApp.settings()}""")
    expect(panel).to_contain_text('Cerrar otras sesiones')
    page.evaluate("""()=>{
        window.notices=[];
        ServiceWorker.prototype.postMessage=function(m){if(m.type==='cartan-notice')notices.push(m)};
        CartanApp.notify('support','demo')
    }""")
    assert not page.evaluate("notices.length")
    alerts=panel.locator('[data-app-action=alerts]')
    alerts.click()
    expect(alerts).to_have_text('Desactivar avisos')
    page.evaluate("""()=>{
        const card={id:'sample',buyer_id:'demo',status:'PAID',lifecycle:'ACTIVE',valid_until:new Date(Date.now()+86400000).toISOString()};
        const topup={affects_balance:true,movement_type:'RECHARGE',movement_id:'test'};
        CartanApp.observe('demo',[],[]);
        CartanApp.observe('demo',[card],[topup]);
        CartanApp.observe('demo',[card],[topup]);
        CartanApp.notify('support','other');
        CartanApp.notify('support','demo');
    }""")
    assert page.evaluate("notices")==[dict(type='cartan-notice',kind=k) for k in ('order','credit','expiry','support')]
    alerts.click()
    expect(alerts).to_have_text('Activar avisos')
    page.evaluate("CartanApp.notify('support','demo')")
    assert page.evaluate("notices.length")==4
    panel.locator('[data-app-action=sessions]').click()
    expect(panel.locator('[data-app-action=confirm]')).to_be_visible()
    assert not logout
    panel.locator('[data-app-action=confirm]').click()
    expect(panel).to_contain_text('ya no podrán renovarse')
    assert logout==[('POST','Bearer fake')] and page.evaluate('CC_V53_SESSION.userId')=='demo'
    support=[]
    def context(route):
        support.append(route.request.post_data_json['p_action'])
        route.fulfill(json=dict(admin=False,seller=False))
    page.route('**/rpc/cc_support398',context)
    panel.locator('[data-app-action=delete]').click()
    ticket=page.locator('#cc398-support-dialog')
    expect(ticket).to_contain_text('Enviar solicitud al ADMIN')
    expect(ticket.locator('[name=subject]')).to_have_value('Solicitud de eliminación de mi cuenta')
    expect(ticket.locator('[name=reason]')).to_have_value('Otro motivo')
    ticket.locator('[data-support=close]').click()
    assert support==['context']
    page.evaluate('window.CC_V53_SESSION=null')
    page.unroute('**/rest/v1/**')
    print('PASS optional private notices, other sessions only and deletion request draft',flush=True)
    assets=page.evaluate("caches.open('cartan-install-1').then(c=>c.keys()).then(r=>r.map(a=>new URL(a.url).pathname))")
    assert sorted(assets)==['/assets/cartan-192.png','/offline'],assets
    c.set_offline(True)
    page.reload(wait_until='domcontentloaded')
    expect(page.locator('h1')).to_contain_text('Sin conexión')
    page.screenshot(path=OUT/'offline.jpg',quality=94)
    for url in ['/control','/?code=dummy','/rest/v1/wallet']:
        assert not page.evaluate("url=>fetch(url).then(()=>true).catch(()=>false)",url)
    c.set_offline(False)
    page.get_by_text('Volver a intentar').click()
    expect(page.locator('#cc77home')).to_be_visible()
    page.wait_for_load_state('load')
    print('PASS offline navigation, private requests excluded, retry',flush=True)
    b.close()
server.shutdown()
