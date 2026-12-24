"""Exercise the real portal locally. Never contact live services or store real credentials."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
import shutil

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

uid='00000000-0000-4000-8000-000000000001'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=Path(__file__).resolve().parents[1]))
Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)
def run(browser,width):
    page=browser.new_page(viewport={'width':width,'height':760})
    page.set_default_timeout(6000)
    balance=42
    offline=False
    hold_list=False
    pending=[]
    errors=[]; rotations=[]; wallet_calls=[]; list_calls=[]
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.add_init_script("""localStorage.setItem('cc_v192_refresh_token','demo-0');
      const realNow=Date.now;
      window.advanceMs=0;Date.now=()=>realNow()+window.advanceMs;
      const nativeInterval=window.setInterval;
      const timers=[];
      window.setInterval=(fn,ms,...args)=>{
        if([12000,15000,45000,60000].includes(ms))timers.push(fn);
        return nativeInterval(fn,ms,...args);
      };
      window.fireTimers=()=>timers.forEach(fn=>fn());
      window.fireResume=()=>{document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('focus'))};
    """)
    def route(r):
        req=r.request
        path=urlsplit(req.url).path
        if req.url.startswith(url+'/'): return r.continue_()
        if path=='/auth/v1/token':
            rotations.append(req.post_data_json)
            return r.fulfill(json={'access_token':'test-'+str(len(rotations)),'refresh_token':'demo-'+str(len(rotations)),'expires_in':240})
        if path=='/auth/v1/user': return r.fulfill(json={'id':uid,'email':'local@example.test'})
        if '/rest/v1/' not in path: return r.abort()
        n=path.split('/')[-1]
        if offline and n=='cc_admins': return r.fulfill(status=503,json={'message':'Error simulado'})
        value=[]
        if n=='cc_finance_wallet':
            wallet_calls.append(req.headers.get('authorization'))
            value={'available_pen':balance,'server_time':len(wallet_calls)}
        if n=='cc430_external_status': value={'active':True,'amount_pen':20,'active_until':'2099-12-31'}
        if n=='cc441_external_services': value=[{'service':'Netflix'},{'service':'Spotify'}]
        if n=='cc455_external_list':
            list_calls.append(req.post_data_json)
            value=[dict(id=str(i),service='Netflix',client='Usuario '+str(i),expires_on='2099-12-31',capacity=5,profiles=[]) for i in range(21)]
            if hold_list:
                pending.append((r,value))
                return
        if n=='cc_portal_public_catalog_v3':
            value=[dict(id=str(i),service='Netflix',title='Netflix '+str(i),duration_days=30,price_pen=10+i,stock=2,price_tier='PUBLIC') for i in range(3)]
        return r.fulfill(json=value)
    page.route('**/*',route)
    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_function("window.cc166OpenPanel && window.CC_V53_SESSION?.jwt")
    page.evaluate('cc166OpenPanel()')
    expect(page.locator('#cc166-role')).to_contain_text('Cuenta verificada')
    amount=page.locator('#cc166-content [data-cc-wallet-amount]').first
    expect(amount).to_contain_text('42')
    amount.evaluate("e=>window.amountBefore=e")
    balance=51
    page.evaluate('fireTimers()')
    expect(amount).to_contain_text('51')
    assert page.evaluate("amountBefore.isConnected"),'Se reconstruyó el saldo'
    page.locator('.cc166-navitem[aria-label="Cuentas externas"]').evaluate('b=>b.click()')
    field=page.get_by_placeholder('Buscar por cuenta, correo o perfil')
    expect(page.locator('.cc436-account-summary')).to_have_count(20)
    field.fill('Consulta sin enviar')
    field.evaluate('e=>{window.inputBefore=e;e.setSelectionRange(2,7)}')
    page.evaluate('window.advanceMs+=35000;fireResume()')
    page.wait_for_timeout(650)
    assert page.evaluate("inputBefore.isConnected&&document.activeElement===inputBefore&&inputBefore.selectionStart===2&&inputBefore.selectionEnd===7"),'Se reemplazó el buscador al recuperar el foco'
    assert len(rotations)==1,rotations
    # A slow list request must not discard a new draft created while it was loading.
    hold_list=True
    with page.expect_request('**/rpc/cc455_external_list'):
        field.press('Enter')
    register=page.locator('.sp-register-account')
    register.click()
    draft=page.get_by_label('Nombre o referencia de la cuenta')
    draft.fill('Borrador de cuenta')
    draft.evaluate("e=>window.accountDraft=e")
    assert len(pending)==1
    held,rows=pending.pop()
    hold_list=False
    held.fulfill(json=rows)
    expect(page.locator('.cc430-external')).to_contain_text('Guarda o cancela')
    register.click()
    page.locator('.cc441-service-tabs [data-service="Netflix"]').click()
    expect(draft).to_have_value('Borrador de cuenta')
    assert page.evaluate('accountDraft.isConnected')
    page.locator('form.cc431-editor').get_by_role('button',name='Cancelar',exact=True).click()
    page.locator('.cc441-service-tabs [data-service="Netflix"]').click()
    field.fill('Usuario')
    field.press('Enter')
    page.get_by_role('button',name='Siguiente',exact=True).first.click()
    page.wait_for_timeout(200)
    assert list_calls[-1]['p_offset']==20 and list_calls[-1]['p_service']=='Netflix' and list_calls[-1]['p_query']=='Usuario'
    page.locator('.cc436-account-summary').first.click()
    expect(page.locator('.cc431-account[data-sp-selected]')).to_have_count(1)
    page.evaluate("""() => {
        window.itemBefore=document.querySelector('.cc431-account[data-sp-selected]');
        const ws=document.querySelector('.cc166-workspace');
        ws.scrollTop=125; window.scrollBefore=ws.scrollTop;
        window.advanceMs+=201000;fireResume();fireTimers();
    }""")
    page.wait_for_timeout(550)
    page.wait_for_function("window.CC_V53_SESSION?.jwt==='test-2'")
    assert len(rotations)==2 and 'Bearer test-2' in wallet_calls,(rotations,wallet_calls)
    assert page.evaluate("itemBefore.isConnected && itemBefore.open && itemBefore.hasAttribute('data-sp-selected') && document.querySelector('.cc166-workspace').scrollTop===scrollBefore"),'Se perdió la ficha o el desplazamiento'
    page.get_by_role('button',name='Agregar perfil',exact=False).first.click()
    modal=page.get_by_role('dialog',name='Agregar perfil')
    name=modal.get_by_label('Cliente o nombre del perfil')
    name.fill('Mi borrador')
    offline=True
    name.evaluate('e=>{window.formBefore=e;e.setSelectionRange(1,4)}')
    page.evaluate("window.advanceMs+=40000;fireResume();fireTimers()")
    page.wait_for_function("!cc166StreamActivationContext().verified")
    expect(name).to_have_value('Mi borrador')
    offline=False
    page.evaluate("window.dispatchEvent(new Event('online'))")
    page.wait_for_function("cc166StreamActivationContext().verified")
    assert len(rotations)==2
    assert page.evaluate('formBefore.isConnected&&document.activeElement===formBefore&&formBefore.selectionStart===1&&formBefore.selectionEnd===4')
    expect(name).to_have_value('Mi borrador')
    modal.get_by_role('button',name='Cancelar',exact=True).click()
    page.evaluate('cc169OpenCatalog()')
    page.locator('.cc-service').click()
    page.get_by_label('Orden',exact=True).select_option('seller')
    page.evaluate("window.orderBefore=document.querySelector('.cc-compare select[aria-label=Orden]'); fireResume()")
    page.wait_for_timeout(500)
    assert page.evaluate('orderBefore.isConnected&&orderBefore.value==="seller"')
    page.evaluate("window.CC_V53_SESSION=null;document.dispatchEvent(new Event('cc192-session-ended'))")
    expect(page.locator('#cc166-panel')).to_have_count(0)
    assert not errors,errors
    page.close()
    print('PASS',width,'px, foco, filtros, página, cuenta, renovación, reconexión, borrador, catálogo y salida')

try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
        for w in (1366,390):run(browser,w)
        browser.close()
finally:
    server.shutdown();server.server_close()
