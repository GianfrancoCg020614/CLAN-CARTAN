"""Real landing page and catalog with isolated membership, price and wallet replies."""
from pathlib import Path
import mimetypes,shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'artifacts'/'guides486'
OUT.mkdir(exist_ok=True,parents=True)
ORIGIN='https://test.invalid/'
OWNER='00000000-0000-4000-8000-000000000001'

def test(browser,width):
    page=browser.new_page(viewport={'width':width,'height':844 if width<800 else 900},locale='es-PE',service_workers='block')
    page.set_default_timeout(7200)
    requests,errors,payments=[],[],[]
    offline=False
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('dialog',lambda d:d.accept())
    def intercept(route):
        req=route.request
        path=urlsplit(req.url).path
        paid=bool(payments)
        if '/rest/v1/' in path:
            key=path.split('/rest/v1/')[-1]
            response=[]
            if key=='cc_businesses':response=[dict(id='stream',code='STREAM_BULLS')]
            elif key=='cc_user_details':response=[dict(full_name='Cuenta de prueba')]
            elif key=='cc_memberships' and paid:response=[dict(id='member',business_id='stream',role='RESELLER',status='ACTIVE')]
            elif key=='cc_subscriptions' and paid:response=[dict(membership_id='member',status='ACTIVE',start_at='2026-01-01',end_at='2099-12-31')]
            elif key=='rpc/cc_finance_rates':response=[dict(service='STREAM_BULLS',amount_pen=25)]
            elif key=='rpc/cc_finance_wallet':response=dict(available_pen=75 if paid else 100)
            elif key=='rpc/cc_portal_my_business_access_v316':
                response=dict(business_access=[dict(service=k,status='ACTIVE' if paid and k=='STREAM_BULLS' else 'INACTIVE',
                    active_until='2099-12-31' if paid and k=='STREAM_BULLS' else None)
                    for k in ['COBRA_YA','MI_COCHERA','MI_ALQUILER','STREAM_BULLS']])
            elif key=='rpc/cc_finance_activate_membership':
                data=req.post_data_json
                assert data['p_service']=='STREAM_BULLS' and data['p_expected_amount_pen']==25
                payments.append(data)
                response=dict(service='STREAM_BULLS',status='ACTIVE',amount_pen=25,active_until='2099-12-31')
            elif key=='rpc/cc_portal_public_catalog_v3':
                if offline:return route.fulfill(status=503,json={})
                tier=paid and req.headers.get('authorization')=='Bearer test-login'
                response=[dict(id='11111111-1111-4111-8111-111111111111',service='Netflix',title='Netflix · 30 días',description='Oferta de ejemplo',
                               duration_days=30,stock=6,price_pen=8 if tier else 15,public_price_pen=15,
                               distributor_price_pen=8 if tier else None,price_tier='DISTRIBUTOR' if tier else 'PUBLIC')]
            elif key in ['rpc/cc_finance_pay_membership','rpc/cc_portal_purchase_stream_product']:
                errors.append('Unexpected write '+key)
            return route.fulfill(json=response)
        if req.url.startswith(ORIGIN):
            f=(ROOT/(path[1:] or 'index.html')).resolve()
            if ROOT not in f.parents or not f.is_file():return route.abort()
            if f.suffix=='.mp4':requests.append(f.name)
            return route.fulfill(path=f,content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
        route.abort()
    def shot(name):
        page.wait_for_timeout(390)
        page.screenshot(path=OUT/f'{name}-{width}.jpg',quality=93,animations='disabled')
    page.route('**/*',intercept)
    page.goto(ORIGIN,wait_until='domcontentloaded')
    q=page.locator
    expect(q('.cc486-watch')).to_have_count(4)
    page.evaluate("CCTheme.set('dark')")
    page.wait_for_timeout(1100)
    page.evaluate("document.querySelector('.cc447-directory').scrollIntoView()")
    expect(q('.cc487-book-link')).to_be_visible()
    expect(q('.cc217-stream')).to_contain_text('S/ 25 al año')
    shot('inicio')
    page.evaluate("document.querySelector('#cc77home').scrollTo({top:0,behavior:'instant'})")
    shot('portada')
    assert not requests
    for key in ['cobra','cochera','alquiler','stream']:
        btn=q('.cc217-'+key+' .cc486-watch')
        assert btn.is_visible()
        btn.click()
        v=q('dialog.cc486-viewer video')
        expect(v).to_be_visible()
        page.wait_for_function("document.querySelector('.cc486-viewer video')?.currentTime>0.1")
        assert v.evaluate('v=>v.duration===20 && v.videoWidth===900 && v.videoHeight===1120 && v.muted && v.controls')
        assert v.evaluate("v=>v.poster.endsWith('.jpg?v=487')")
        assert requests[-1]==key+'.mp4'
        if key=='stream':
            v.evaluate('v=>{v.pause();v.currentTime=5}')
            page.wait_for_function("!document.querySelector('dialog.cc486-viewer video').seeking")
            expect(q('#cc486-steps')).to_contain_text('Netflix, Disney+ o ChatGPT')
            expect(q('#cc486-steps')).to_contain_text('S/ 8 y ahorras S/ 7')
            assert v.evaluate("v=>v.src.endsWith('stream.mp4?v=489')")
            shot('guia')
        page.keyboard.press('Escape')
        expect(q('.cc486-viewer')).to_have_count(0)
    expect(q('.cc217-stream .cc486-subscribe')).to_be_visible()
    page.evaluate("document.querySelector('.cc217-stream').scrollIntoView({block:'center'}); document.activeElement.blur()")
    shot('stream')
    if width==390:
        q('.cc217-stream .cc486-watch').click()
        q('dialog.cc486-viewer .cc486-enter').click()
    else:
        q('.cc217-stream .cc77actions button').first.click()
    public=q('#productos .cc169-offer:not(.cc169-example)').first
    expect(public).to_contain_text('Precio público')
    expect(public.locator('.cc486-saving')).to_have_count(0)
    shot('catalogo')
    if width==390:
        assert public.inner_text().count('30 días')==1
        search=q('#cc117-search')
        search.fill('Netflix')
        expect(q('#cc423-suggestions option')).to_have_count(1)
        page.evaluate("window.previousCard=document.querySelector('.cc169-offer')")
        offline=True
        page.evaluate('cc169RefreshCatalog(true)')
        expect(public.locator('.cc169-buy')).to_be_disabled()
        expect(q('.cc169-offline')).to_be_visible()
        offline=False
        page.evaluate('cc169RefreshCatalog(true)')
        expect(public.locator('.cc169-buy')).to_be_enabled()
        assert page.evaluate('previousCard.isConnected')
        expect(search).to_be_focused()
        offline=True
        page.evaluate('cc169RefreshCatalog()')
        expect(q('.cc169-result button')).to_have_count(1)
        expect(q('.cc169-result button')).to_have_text('Volver a consultar')
        offline=False
        q('.cc169-result button').click()
        expect(public).to_contain_text('Precio público')
        expect(search).to_have_value('Netflix')
        search.fill('')
    cta=q('#productos .cc486-subscribe')
    expect(cta).to_be_visible()
    cta.click()
    expect(q('#cc-real-login')).to_be_visible()
    page.evaluate("""owner=>{
      document.querySelector('#cc-real-login').style.display='none';
      window.CC_V53_SESSION={root:location.origin,key:'test',jwt:'test-login',userId:owner,isReseller:false,displayName:'Cuenta de prueba'};
      cc166OpenPanel();
      document.dispatchEvent(new Event('cc192-session-ready'));
    }""",OWNER)
    dialog=q('#cc326-activation')
    expect(dialog).to_be_visible()
    pay=dialog.locator('[data-action=activate]')
    expect(pay).to_be_enabled()
    expect(pay).to_contain_text('25.00')
    shot('plan')
    assert not payments
    pay.evaluate('b=>{b.click();b.click()}')
    expect(dialog).to_have_count(0,timeout=10000)
    expect(public).to_contain_text('Precio distribuidor')
    expect(public.locator('.cc486-saving')).to_contain_text('7.00')
    expect(cta).to_have_count(0)
    assert len(payments)==1
    shot('distribuidor')
    if width==390:
        page.evaluate("cc398Support.open({launcher:true})")
        support=q('#cc398-support-dialog')
        form=support.locator('form[data-support-form=create]')
        expect(form).to_be_visible()
        form.locator('[name=body]').fill('Prueba de guía sin perder este borrador')
        for code,key in [('MI_COCHERA','cochera'),('COBRA_YA','cobra'),('MI_ALQUILER','alquiler'),('STREAM_BULLS','stream')]:
            form.locator('[name=business]').select_option(code)
            helper=support.locator('.cc486-help')
            expect(helper).to_be_visible()
            helper.click()
            page.wait_for_function("document.querySelector('.cc486-viewer video')?.currentTime>0.1")
            assert requests[-1]==key+'.mp4'
            page.locator('button[aria-label="Cerrar video"]').click()
            expect(form.locator('[name=body]')).to_have_value('Prueba de guía sin perder este borrador')
        print('PASS contextual support videos and ticket draft')
        support.locator('[data-support=close]').click()
    assert not errors,errors
    print('PASS',width,'four on-demand guides, login, activation, single payment and server savings')
    page.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
        for width in [390,1366,320,768]:
            test(browser,width)
        browser.close()
