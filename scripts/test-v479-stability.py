"""Local regression test for slow replies, transient outages and rotated sessions.
All services are intercepted before the first request. No real purchases or credentials.
"""
from collections import Counter
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(browser, origin, width):
    page = browser.new_page(viewport={'width': width, 'height': 790}, service_workers='block')
    page.set_default_timeout(6000)
    faults, paused, errors = set(), {}, []
    denied = set()
    counts = Counter()
    page.on('pageerror', lambda exc: errors.append(str(exc)))

    def serve(route):
        path = urlsplit(route.request.url).path
        if route.request.url.startswith(origin + '/') and not path.startswith(('/rest/', '/functions/')):
            return route.continue_()
        if '/rest/v1/' not in path:
            return route.abort()
        key = path.split('/')[-1]
        counts[key] += 1
        now = datetime.now(timezone.utc)
        clock = dict(timezone='UTC', local_date=str(now.date()), verified_at=now.isoformat())
        data = {
            'cc_finance_wallet': {'available_pen': 22},
            'cc_portal_my_business_access_v316': {'business_access': [dict(service=code, status='ACTIVE',
                active_until='2099-12-31', funding='VERIFIED_REAL') for code in
                ('STREAM_BULLS','COBRA_YA','MI_COCHERA','MI_ALQUILER')]},
            'mc_ensure_account': [{'user_id': 'demo', 'subscription_until': '2099-12-31', 'currency': 'PEN'}],
            'mc373_workspace': dict(rows=[], summary=[], total=0, cart_count=0, selected=None),
            'ma_ensure_account': [dict(active=True, role='RESELLER', subscription_until='2099-12-31', currency='PEN')],
            'ma_properties': [dict(name='Residencia de prueba', id=1)],
            'ma388_summary': dict(currencies=[], leases=[], summary=[], ending=[]),
            'ma_save_property_v427': 2,
            'cy371_access': dict(allowed=True, admin=False, expires_at='2099-12-31'),
            'cy372_context': dict(configured=True, **clock),
            'cy372_dashboard': dict(portfolios=[], currencies=[], clients=0, active=0, today=0, tomorrow=0,
                                     late=0, soon=0, paid=0, attention=0, **clock),
            'cy371_list': dict(rows=[], total=0),
            'cc_portal_stream_price_for_me': dict(id='0', title='Netflix 0', stock=2, price_pen=10, status='ACTIVE'),
            'cc_portal_purchase_stream_product': dict(order_id='pedido-simulado', seller_whatsapp='000000000',
                                                     title='Netflix 0', price_pen=10),
            'cc_portal_public_catalog_v3': [dict(id=str(i), service='Netflix', title='Netflix '+str(i),
                duration_days=30, price_pen=10+i, stock=2, price_tier='PUBLIC') for i in range(3)]
        }.get(key, [])
        if key in denied:
            return route.fulfill(status=403,body='Acceso denegado',content_type='text/plain')
        if key in faults:
            return route.fulfill(status=503, json={'message': 'Fallo temporal simulado'})
        if key in paused:
            assert paused[key] is None, 'Solicitud repetida '+key
            paused[key] = (route, data)
            return
        return route.fulfill(json=data)

    def release_after_rotation(key):
        for _ in range(100):
            if paused[key]:
                break
            page.wait_for_timeout(40)
        assert paused[key], key
        route, data = paused.pop(key)
        page.evaluate("""() => {
          CC_V53_SESSION.jwt+='x';
          document.dispatchEvent(new Event('cc192-session-refreshed'));
        }""")
        route.fulfill(json=data)

    page.route('**/*', serve)
    page.goto(origin, wait_until='domcontentloaded')
    page.wait_for_function('window.cc166OpenPanel && window.mc158Open && window.ma1611MiAlquiler')
    page.evaluate("""() => {
      window.CC_V53_SESSION={userId:'demo',root:location.origin,key:'fixture',jwt:'test',displayName:'Demo'};
      cc166OpenPanel();
    }""")
    expect(page.locator('#cc166-role')).to_contain_text('RESELLER')

    paused['mc373_workspace'] = None
    page.evaluate('void mc158Open()')
    release_after_rotation('mc373_workspace')
    new_cart = page.locator('#mc158layer [data-action=new]').first
    expect(new_cart).to_be_visible()
    new_cart.click()
    alias = page.locator('#mc158new [name=alias]')
    alias.fill('Carrito 18')
    page.evaluate("window.dispatchEvent(new Event('focus'))")
    expect(alias).to_have_value('Carrito 18')
    page.keyboard.press('Escape')
    page.locator('#mc158close').click()
    print('PASS', width, 'Mi Cochera')

    paused['ma_properties'] = None
    page.evaluate('void ma1611MiAlquiler.open()')
    release_after_rotation('ma_properties')
    page.locator('#ma1611layer [data-ma-action=new-property]').first.click()
    form = page.locator('form[data-ma-form=property]')
    for field, value in [('name','Edificio uno'), ('address','Calle uno'), ('rooms','2')]:
        form.locator('[name='+field+']').fill(value)
    paused['ma_save_property_v427'] = None
    form.evaluate('f=>{f.requestSubmit();f.requestSubmit()}')
    release_after_rotation('ma_save_property_v427')
    expect(form).to_have_count(0)
    assert counts['ma_save_property_v427'] == 1
    expect(page.locator('#ma1612notice')).to_contain_text('Guardado')
    page.locator('#ma1611close').click()
    print('PASS', width, 'Mi Alquiler, guardado único')

    page.evaluate('cy53.open()')
    shell = page.locator('#cy53layer .cy371-layout')
    expect(shell).to_be_visible()
    search = page.locator('#cy371search')
    search.fill('Cliente local')
    search.evaluate("e=>{window.field=e;e.setSelectionRange(2,6)}")
    faults.add('cy371_access')
    with page.expect_response('**/rpc/cy371_access'):
        page.evaluate("window.dispatchEvent(new Event('focus'))")
    page.wait_for_timeout(180)
    expect(shell).to_be_visible()
    faults.clear()
    with page.expect_response('**/rpc/cy371_access'):
        page.evaluate("window.dispatchEvent(new Event('online'))")
    expect(search).to_have_value('Cliente local')
    assert page.evaluate("field===document.activeElement&&field.selectionStart===2&&field.selectionEnd===6")
    denied.add('cy371_access')
    page.evaluate("window.dispatchEvent(new Event('focus'))")
    expect(shell).to_be_hidden()
    page.locator('#cy53layer [data-action=back]').first.click()
    print('PASS',width,'Cobra Ya, reconexión')
    page.evaluate('cc169OpenCatalog()')
    page.locator('.cc-service').click()
    order = page.get_by_label('Orden', exact=True)
    order.select_option('seller')
    order.evaluate('e=>window.order=e')
    faults.add('cc_portal_public_catalog_v3')
    page.evaluate('cc169RefreshCatalog(true)')
    expect(page.locator('.cc169-offline')).to_be_visible()
    buy = page.locator('.cc169-buy').first
    expect(buy).to_be_disabled()
    assert page.evaluate('order.isConnected&&order.value==="seller"')
    faults.clear()
    page.evaluate("window.dispatchEvent(new Event('online'))")
    expect(buy).to_be_enabled()
    assert page.evaluate('order.isConnected&&order.value==="seller"')
    print('PASS',width,'Comparación conservada y compra suspendida durante fallo temporal')

    # No sale leaves this test. Delay the synthetic confirmation until after a renewal.
    page.evaluate('window.confirm=()=>true')
    paused['cc_portal_purchase_stream_product'] = None
    buy.evaluate('b=>{b.click();b.click()}')
    release_after_rotation('cc_portal_purchase_stream_product')
    expect(page.locator('.cc167-receipt')).to_contain_text('pedido-simulado')
    assert counts['cc_portal_stream_price_for_me'] == counts['cc_portal_purchase_stream_product'] == 1
    print('PASS',width,'Compra simulada única y recibo tras renovación')

    # A price returned after changing users must never advance to checkout.
    page.evaluate('cc169OpenCatalog()')
    # When the catalog reopens asynchronously it can restore the selected service directly.
    expect(page.locator('.cc169-buy:visible, .cc-service:visible').first).to_be_visible()
    if not buy.is_visible():
        page.locator('.cc-service').click()
    paused['cc_portal_stream_price_for_me'] = None
    with page.expect_request('**/rpc/cc_portal_stream_price_for_me'):
        buy.click()
    page.wait_for_timeout(120)
    page.evaluate('''() => {
      window.CC_V53_SESSION={...CC_V53_SESSION,userId:'otra-cuenta',jwt:'otra-sesion'};
      document.dispatchEvent(new Event('cc192-session-ready'));
    }''')
    route, offer = paused.pop('cc_portal_stream_price_for_me')
    route.fulfill(json=offer)
    page.wait_for_timeout(350)
    assert counts['cc_portal_purchase_stream_product'] == 1
    expect(page.locator('.cc167-receipt')).to_have_count(0)
    print('PASS',width,'Respuesta de otra sesión descartada')
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=root)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as p:
                browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
                for width in (1366,390):
                    check(browser,'http://127.0.0.1:'+str(server.server_port),width)
                browser.close()
        finally:
            server.shutdown()
