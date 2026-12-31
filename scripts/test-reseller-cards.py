"""Order cards and code picker in the real UI with fake accounts and isolated HTTP responses."""
from datetime import datetime, timedelta
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit,unquote
from zoneinfo import ZoneInfo
import shutil
from playwright.sync_api import sync_playwright, expect

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def run(browser,url,width):
    today=datetime.now(ZoneInfo('America/Lima')).date()
    def day(n):return (today+timedelta(days=n)).isoformat()
    def profile(name,slot,days):
        return dict(name=name,slot=slot,profile_id='id-'+str(slot),start=day(-21),end=day(days),amount_pen=15,paid=True)
    profiles=[profile('Diego Ríos',1,-3),profile('Andrea Torres',2,3)]
    account=dict(id='acc',client='Familia Norte',account_email='familia@example.org',service='Netflix',starts_on=day(-30),expires_on=day(6),
                 capacity=2,profiles=profiles)
    page=browser.new_page(viewport={'width':width,'height':1220},locale='es-PE',service_workers='block')
    page.set_default_timeout(10000)
    errors=[];writes=[];orders=[];cards=[];access=[];checkouts=[];funds=[30]
    for i,(name,title,days) in enumerate([('Netflix','Perfil mensual',28),('Netflix','Plan familiar',4),
             ('Disney+','Cuenta completa',18),('Spotify','Premium',-4),('Max','Estándar',0),('YouTube','Premium',0)]):
        status='REFUNDED' if i==5 else 'PAID_AWAITING_DELIVERY' if i==4 else 'FULFILLED'
        orders.append(dict(id=str(i),buyer_id='local',seller_id='demo',title=title,price_pen=12.5,status=status,created_at=day(-4)))
        cards.append(dict(id=str(i),service=name,supplier='Stream Norte',seller_whatsapp='51900000001',has_access=i==0,
                          access_type='Perfil' if i<2 else 'Cuenta completa',
                          valid_from=day(days-30),valid_until=day(days),lifecycle='ACTIVE'))

    page.on('pageerror',lambda e:errors.append(str(e)))
    def route(r):
        req=r.request
        path=urlsplit(req.url).path
        if path=='/functions/v1/cc-stream-delivery':
            writes.append(req.post_data_json)
            return r.fulfill(json=dict(status='AVAILABLE',code='DEMO',server_time=day(0),expires_at=day(1)))
        if not path.startswith('/rest/v1/'):
            return r.continue_() if req.url.startswith(url+'/') else r.abort()
        n=path.split('/')[-1]
        result=[]
        if n=='cc_businesses':result=[dict(id='stream',code='STREAM_BULLS')]
        if n=='cc_memberships':result=[dict(id='member',business_id='stream',role='RESELLER',status='ACTIVE')]
        if n=='cc_subscriptions':result=[dict(membership_id='member',status='ACTIVE',start_at='2026-01-01',end_at='2099-12-31')]

        if n=='cc_portal_my_business_access_v316':result=dict(business_access=[dict(
            service=code,status='ACTIVE' if code=='STREAM_BULLS' else 'INACTIVE',
            active_until='2099-12-31' if code=='STREAM_BULLS' else None,funding='VERIFIED_REAL')
            for code in ('STREAM_BULLS','COBRA_YA','MI_COCHERA','MI_ALQUILER')])
        if n=='cc_portal_my_stream_orders':result=orders
        if n=='cc_stream_my_order_codes':result=[dict(id=o['id'],order_code='ORD-10000'+o['id']) for o in orders]
        if n=='cc480_my_delivery_cards':result=cards
        if n=='cc_order_access':
            args=req.post_data_json
            if args['p_action']=='cards':result=cards
            elif args['p_action']=='view':
                access.append(args['p_data'])
                result=dict(ttl=60,fields=dict(login='demo@example.test',password='Demo-123',profile='Invitado',pin='1804'))
        if n=='cc_portal_public_catalog_v3':
            result=[dict(id='p',seller_id='demo',seller_name='Stream Norte',service='Netflix',stock=4,title='Perfil mensual',
                         description='Perfil de prueba',duration_days=30,price_pen=12.5,status='ACTIVE',price_tier='PUBLIC')]
        if n=='cc_portal_stream_price_for_me':result=dict(id='p',seller_id='demo',stock=4,title='Perfil mensual',price_pen=12.5,status='ACTIVE')
        if n=='cc_portal_purchase_stream_product':
            checkouts.append(req.post_data_json)
            i=0 if len(checkouts)==1 else 4
            result=dict(order_id=str(i),title=orders[i]['title'],status=orders[i]['status'],price_pen=12.5,
                        seller_whatsapp='51900000009',supplier='Stream Norte')
        if n=='cc_finance_wallet':result={'available_pen':funds[0]}
        if n=='cc430_external_status':result={'active':True,'amount_pen':20,'active_until':'2099-12-31'}
        if n=='cc441_external_services':result=[{'service':s} for s in ('ChatGPT','Disney+','Netflix','Prime Video','Spotify','YouTube')]
        if n=='cc444_external_attention':result=[dict(service=service,due_today=0,due_soon=1,unpaid=0,incomplete=0,date_conflicts=0) for service in ('','netflix')]
        if n=='cc455_external_list':result=[account]
        return r.fulfill(json=result)
    page.route('**/*',route)
    page.add_init_script("""const nativeInterval=window.setInterval.bind(window);
        window.setInterval=(fn,time,...args)=>{
          // Step the polling timer explicitly so a slow screenshot cannot consume the next check.
          if(time===12000&&fn.toString().includes('checkPendingOrders')){
            window.testOrderCheck=fn;
            return 0;
          }
          return nativeInterval(fn,time,...args);
        }""")
    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_function('!!window.cc166OpenPanel')
    page.evaluate("""()=>{window.CC_V53_SESSION={root:location.origin,key:'fixture',jwt:'test',userId:'local'};
        CCTheme.set(innerWidth===320?'light':'dark');cc166OpenPanel()}""")
    expect(page.locator("#cc166-role")).to_contain_text("Cuenta verificada",timeout=15000)
    page.locator('.cc166-navitem[aria-label="Negocios"]').evaluate('b=>b.click()')
    page.locator('.cc167-tab').first.click()
    page.locator('#cc166-panel.sb389-mode').wait_for()
    expect(page.locator("#cc166-role")).not_to_contain_text("VERIFICANDO")

    def capture(name,selector):
        item=page.locator(selector).first
        item.wait_for()
        page.wait_for_timeout(250)
        item.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        page.wait_for_timeout(150)
        if width==390:
            page.screenshot(path=OUT/f'{name}-pantalla.jpg',quality=94,animations='disabled')
        item.screenshot(path=OUT/f'{name}-{width}.jpg',quality=96,animations='disabled')
        assert item.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),name+' overflow'
        assert not errors,errors
    page.locator('.cc166-navitem[aria-label="Mis compras"]').first.evaluate('b=>b.click()')
    expect(page.locator('.cc480-purchase')).to_have_count(6)
    expect(page.locator('.cc480-purchase .cc480-consult')).to_have_count(3)
    expect(page.locator('.cc480-purchase .cc-sale-reveal')).to_have_count(1)
    expect(page.locator('.cc480-purchase .cc-sale-wa')).to_have_count(6)
    book=page.locator('.cc-book')
    search=book.locator('input[type=search]')
    expect(book.locator('.cc-book-clear')).to_be_hidden()
    expect(book.locator('[data-filter=SOON] b')).to_have_text('1')
    book.locator('[data-filter=SOON]').click()
    expect(book.locator('[data-filter=SOON]')).to_have_attribute('aria-pressed','true')
    expect(page.locator('.cc480-purchase')).to_have_count(1)
    expect(page.locator('.cc480-purchase')).to_contain_text('Plan familiar')
    book.locator('[data-filter=all]').click()
    search.fill('nÓrte NETFLIX')
    expect(book.locator('.cc-book-clear')).to_be_visible()
    expect(page.locator('.cc480-purchase')).to_have_count(2)
    search.fill('ORD100002')
    expect(page.locator('.cc480-purchase')).to_contain_text('Disney')
    page.evaluate("window.savedSearch=document.querySelector('.cc-book-search input')")
    book.locator('.cc-book-refresh').click()
    expect(book.locator('.cc-book-refresh')).to_be_enabled()
    assert search.evaluate('e=>e===savedSearch')
    expect(search).to_have_value('ORD100002')
    search.fill('zzzzzzz')
    expect(page.locator('.cc480-purchase')).to_have_count(0)
    book.locator('.cc-book-empty button').click()
    expect(search).to_have_value('')
    page.get_by_label('Filtrar mis compras por estado').select_option('EXPIRED')
    expect(page.locator('.cc480-purchase')).to_contain_text('Spotify')
    book.locator('.cc-book-tag').click()
    expect(page.locator('.cc480-purchase')).to_have_count(6)
    capture('panel-compras','.cc-book-filters')
    capture('compras','.cc480-purchase' if width<700 else '.cc480-purchases')
    assert not access
    link=unquote(page.locator('.cc-sale-wa').first.get_attribute('href'))
    assert link.startswith('https://wa.me/51900000001?text=') and 'ORD-100000' in link and 'Demo-' not in link
    page.locator('.cc-sale-reveal').first.click()
    expect(page.locator('.cc-sale-dialog')).to_contain_text('Demo-123')
    assert access==[dict(order_id='0')]
    capture('credenciales','.cc-sale-dialog')
    page.keyboard.press('Escape')
    expect(page.locator('.cc-sale-dialog')).to_have_count(0)
    assert 'Demo-123' not in page.evaluate("JSON.stringify([localStorage,sessionStorage,document.body.innerText])")
    page.locator('.cc480-purchase .cc480-consult').first.click()
    expect(page.locator('.cc318-lookup input')).to_have_value('ORD-100000')
    capture('bot','.cc480-bot')
    assert not writes
    page.locator('.cc480-submit').click()
    expect(page.locator('.cc318-code')).to_have_text('DEMO')
    assert writes==[dict(action='lookup',order_code='ORD-100000')]
    page.locator('.cc480-choice').click()
    expect(page.locator('.cc318-code')).to_have_count(0)
    expect(page.locator('.cc480-pick')).to_have_count(3)
    capture('pedidos','.cc480-bot')
    page.locator('.cc480-finder input').fill('spotify')
    expect(page.locator('.cc480-pick')).to_have_count(0)
    expect(page.locator('.cc480-finder')).to_contain_text('Sin coincidencias')
    page.locator('.cc480-finder input').fill('diSneY')
    page.locator('.cc480-pick').click()
    expect(page.locator('.cc318-lookup input')).to_have_value('ORD-100002')
    expect(page.locator('.cc480-bot')).to_have_attribute('data-brand','disney')
    page.locator('.cc166-navitem[aria-label="Cuentas externas"]').first.evaluate('b=>b.click()')
    expect(page.locator('.cc436-account-summary')).to_contain_text('2/2 ocupados')
    capture('cuentas','.sp-external-account')
    page.locator('.cc480-profiles').click()
    expect(page.locator('.cc480-external-footer')).to_be_hidden()
    capture('perfil','.sp-profile-grid .cc433-profile-line')
    page.locator('.sp-account-detail-title button').first.click()
    page.locator('.cc480-external-footer .cc480-consult').click()
    expect(page.locator('.cc480-finder input')).to_have_value('Netflix')
    expect(page.locator('.cc480-pick')).to_have_count(2)
    page.locator('.cc480-pick').last.click()
    expect(page.locator('.cc318-lookup input')).to_have_value('ORD-100001')
    assert len(writes)==1 and not errors,errors
    alerts=[]
    page.on('dialog',lambda d:(alerts.append(d.message),d.accept()))
    for i in range(2):
        page.evaluate("()=>cc169OpenCatalog()")
        buy=page.locator('.cc169-offer .cc169-buy').first
        review=page.locator('.cc-checkout')
        if not i:
            funds[0]=None
            buy.click()
            expect(buy).to_be_enabled()
            assert alerts and 'comprobar tu saldo' in alerts.pop(),alerts
            funds[0]=2
            buy.click()
            expect(review).to_contain_text('Recargar billetera')
            expect(review).to_contain_text('S/ 10.50')
            page.keyboard.press('Escape')
            expect(review).to_have_count(0)
            funds[0]=30
            buy.click()
            expect(review).to_contain_text('Stream Norte')
            expect(review).to_contain_text('S/ 17.50')
            capture('confirmar','.cc-checkout')
            review.locator('.cc-checkout-cancel').click()
            expect(review).to_have_count(0)
        buy.evaluate('b=>{b.click();b.click()}')
        expect(review.locator('.cc-sale-submit')).to_have_text('Pagar S/ 12.50')
        assert len(checkouts)==i and not alerts,alerts
        review.locator('.cc-sale-submit').evaluate('b=>{b.click();b.click()}')
        expect(page.locator('.cc-sale-receipt')).to_contain_text('Stream Norte')
        expect(page.locator('.cc-sale-receipt .cc-sale-support')).to_be_visible()
        expect(page.locator('.cc-sale-receipt .cc-sale-reveal')).to_have_count(1-i)
        a=unquote(page.locator('.cc-sale-receipt .cc-sale-wa').get_attribute('href'))
        assert '51900000001' in a and ('ORD-100004' if i else 'ORD-100000') in a
        assert ('activación' in a)==bool(i)
        capture('pendiente' if i else 'recibo','.cc-sale-receipt')
        if i:
            orders[4]['status']='FULFILLED'
            cards[4].update(status='FULFILLED',has_access=True,has_code=False,valid_until=day(30))
            page.evaluate("()=>{window.savedHeader=document.querySelector('.cc166-top');window.testOrderCheck()}")
            expect(page.locator('.cc-sale-receipt .cc-sale-reveal')).to_be_visible()
            expect(page.locator('.cc-sale-pending')).to_have_count(0)
            assert page.evaluate("savedHeader===document.querySelector('.cc166-top')") and len(access)==1
        page.locator('.cc-sale-nav button').first.click()
        expect(page.locator('.cc480-purchase')).to_have_count(6)
    assert all(c['p_product_id']=='p' and c['p_expected_price_pen']==12.5 for c in checkouts)
    assert len(checkouts)==2
    if width==390:
        funds[0]=2
        page.evaluate('cc169OpenCatalog()')
        buy.click()
        review.locator('.cc-sale-submit').click()
        expect(page.locator('#cc166-content .cc321-root')).to_be_visible()
        funds[0]=30
        page.evaluate('cc169OpenCatalog()')
        buy.click()
        expect(review.locator('.cc-sale-submit')).to_have_text('Pagar S/ 12.50')
        page.evaluate("()=>{window.CC_V53_SESSION=null;document.dispatchEvent(new Event('cc192-session-ended'))}")
        expect(review).to_have_count(0)
        assert len(checkouts)==2 and not errors,errors
    page.close()
    print('PASS',width,'compra, consulta, selección y cuentas externas')
if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    OUT=root/'artifacts'/'cards';OUT.mkdir(parents=True,exist_ok=True)
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=root)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw:
                b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
                for w in (390,320,1440):run(b,'http://127.0.0.1:'+str(server.server_port),w)
                b.close()
        finally:server.shutdown()
