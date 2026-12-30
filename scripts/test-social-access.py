"""Browser integration against isolated fixtures. No requests leave this test."""
import base64
import hashlib
import json
from pathlib import Path
import shutil
from urllib.parse import parse_qs, urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'artifacts'
OUT.mkdir(exist_ok=True)
STORE = 'cc394-oauth-pkce'
PORTAL = 'https://www.clancartan.com'
APEX = 'https://clancartan.com'
AUTH = 'pqalxtrcyrpmwqdlibqd.supabase.co'


def scenario(browser, mode, providers, width=390, origin=PORTAL):
    page = browser.new_page(viewport={'width': width, 'height': 860}, service_workers='block')
    page.set_default_timeout(5500)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    authorizations, exchanges, revocations, checks = [], [], [], []
    pending = []
    registrations=[]
    user = {'id':'demo', 'email':'demo@example.test', 'user_metadata':{'full_name':'Cuenta de prueba'}}
    def intercept(route):
        req = route.request
        url = urlsplit(req.url)
        path = url.path
        if url.hostname == urlsplit(origin).hostname:
            file = (ROOT / ('index.html' if path in ('/', '/control') else path[1:])).resolve()
            if ROOT in file.parents and file.is_file():
                return route.fulfill(path=file)
            return route.fulfill(status=404)
        if url.hostname == 'challenges.cloudflare.com' and mode == 'layout':
            # A neutral placeholder for the external widget in the design preview.
            return route.fulfill(content_type='application/javascript',body="""window.turnstile={
                render(el) {el.previousElementSibling.textContent='Vista de prueba · Verificación de seguridad';}
            };""")
        if url.hostname=='accounts.google.com' and path=='/gsi/client' and mode=='signup':
            return route.fulfill(content_type='application/javascript',body="""window.google={accounts:{oauth2:{
                initTokenClient(opts){if(opts.scope!=='openid email profile'||opts.include_granted_scopes!==false)throw Error('Unexpected permissions');
                 return {requestAccessToken(){opts.callback({access_token:'google-example'})}}}
            }}}""")
        if url.hostname=='openidconnect.googleapis.com' and path=='/v1/userinfo' and mode=='signup':
            if req.method=='OPTIONS':
                return route.fulfill(headers={'access-control-allow-origin':origin,'access-control-allow-headers':'authorization'})
            assert req.headers.get('authorization')=='Bearer google-example'
            return route.fulfill(json={'email_verified':True,'email':user['email'],'name':'Cuenta de prueba'},headers={'access-control-allow-origin':origin})
        if url.hostname != AUTH:
            return route.abort()
        if req.method == 'OPTIONS':
            return route.fulfill(headers={'access-control-allow-origin':origin,'access-control-allow-headers':'*'})
        if mode=='signup':
            if path=='/auth/v1/settings':
                return route.fulfill(json={'external':{'email':True,'google':True},'disable_signup':False})
            if path=='/functions/v1/cc-google-client':
                return route.fulfill(json={'client_id':'12345678-abcdefg12345.apps.googleusercontent.com'})
            if path=='/auth/v1/otp':
                data=req.post_data_json
                assert data['email']==user['email'] and data['create_user'] and 'password' not in data
                assert data['data']['legal_accepted'] and data['data']['data_processing_accepted']
                assert not data['data']['marketing_consent'] and 'google-example' not in req.post_data
                assert data['gotrue_meta_security']['captcha_token']=='fixture'
                registrations.append(data)
                return route.fulfill(json={})
            if path=='/auth/v1/verify':
                assert req.post_data_json['email']==user['email'] and req.post_data_json['type']=='email'
                return route.fulfill(json={'access_token':'verified-fixture','refresh_token':'fresh-fixture','user':user})
        if path == '/auth/v1/settings':
            if mode == 'offline':
                return route.fulfill(status=503,json={})
            return route.fulfill(json={'external':{p:True for p in providers}})
        if path == '/auth/v1/authorize':
            params = parse_qs(url.query)
            authorizations.append(params)
            assert params['redirect_to'] == [origin+'/']
            assert params['code_challenge_method'] == ['s256']
            assert params['provider'] == [providers[0]]
            assert 'code_verifier' not in params
            dest = '?keep=yes&code=fixture' if mode!='cancel' else '?keep=yes#error=access_denied&error_description=PRIVATE'
            # Playwright doesn't re-enter routing on a redirected request.
            return route.fulfill(content_type='text/html',body='<script>location.replace('+json.dumps(origin+'/'+dest)+')</script>')
        if path == '/auth/v1/token':
            if url.query == 'grant_type=password' and mode == 'race':
                return route.fulfill(json={'access_token':'newer','refresh_token':'newer-refresh'})
            assert url.query == 'grant_type=pkce'
            data = req.post_data_json
            assert data['auth_code'] == 'fixture'
            challenge = base64.urlsafe_b64encode(hashlib.sha256(data['code_verifier'].encode()).digest()).decode().strip('=')
            assert authorizations[0]['code_challenge'] == [challenge]
            exchanges.append(True)
            if mode == 'rejected':
                return route.fulfill(status=400,json={'error':'PRIVATE'})
            if mode == 'race':
                pending.append(route)
                return
            return route.fulfill(json={'access_token':'fixture-auth','refresh_token':'fixture-refresh'})
        if path == '/auth/v1/user':
            checks.append(req.headers.get('authorization'))
            if mode == 'identity':
                return route.fulfill(status=401,json={'message':'PRIVATE'})
            return route.fulfill(json=user)
        if path == '/auth/v1/logout':
            revocations.append(req.headers.get('authorization'))
            return route.fulfill(json={})
        if path.startswith('/rest/v1/'):
            return route.fulfill(json=[])
        return route.abort()

    page.route('**/*',intercept)
    page.goto(origin+('/control' if mode=='control' else '/'),wait_until='domcontentloaded')
    box = page.locator('#cc-real-login')
    area = box.locator('.cc394-social')
    notice = box.locator('.cc-social-notice')
    def option(name):
        return area.locator('[data-provider='+name+']')
    if mode == 'control':
        expect(box).to_be_visible()
        expect(area).to_have_count(0)
    else:
        for path in ('/privacidad/','/terminos/'):
            expect(page.locator(f'footer a[href="{path}"]')).to_be_visible()
        assert page.locator('#cc77home').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        page.evaluate("CCTheme.set(innerWidth===320?'light':'dark');cc77Auth(false)")
        expect(box).to_be_visible()
        expect(area).to_have_count(1)
        if mode not in ('offline','disabled'):
            for name in ('google','apple'):
                if name in providers:
                    expect(option(name)).to_be_visible()
                    expect(option(name)).to_be_enabled()
                else:
                    expect(option(name)).to_be_hidden()
        else:
            expect(area).to_be_hidden()
            expect(box.locator('#cc-real-email')).to_be_editable()
        if mode in ('layout','offline','disabled'):
            page.wait_for_timeout(240)
            assert box.locator('.cc-authbox').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
            if mode=='layout':
                expect(box.locator('.cc305-captcha-note')).to_contain_text('Vista de prueba')
            page.screenshot(path=OUT/f'access-{mode}-{width}.jpg',quality=96,animations='disabled')
            page.locator('#cc-register-toggle').click()
            expect(area).to_be_hidden()
            expect(page.locator('#cc-v81-terms')).to_have_attribute('required','')
            expect(page.locator('#cc-real-button')).to_be_disabled()
            page.locator('#cc-register-toggle').click()
            if mode == 'layout':
                expect(area).to_be_visible()
            expect(page.locator('#cc86-forgot')).to_be_visible()
        elif mode=='signup':
            page.evaluate("window.cc123CaptchaToken=()=>'fixture'")
            page.locator('#cc-register-toggle').click()
            choose=page.locator('.cc-google-register button')
            choose.click()
            expect(page.locator('#cc-real-pass')).to_be_hidden()
            expect(page.locator('#cc-v81-confirm')).to_be_hidden()
            expect(page.locator('#cc-real-email')).to_have_value(user['email'])
            choose.click()
            expect(page.locator('#cc-real-pass')).to_be_visible()
            choose.click()
            expect(page.locator('#cc-real-email')).to_have_value(user['email'])
            expect(page.locator('#cc-v81-name')).to_have_value('Cuenta de prueba')
            page.screenshot(path=OUT/'app'/'google-example.jpg',quality=94)
            for name,value in [('doc','00000000'),('phone','987654321'),('region','Lima'),('district','Lima'),('province','Lima')]:
                page.locator('#cc-v81-'+name).fill(value)
            page.locator('#cc-v81-terms').check()
            expect(page.locator('#cc-real-button')).to_be_disabled()
            assert not registrations
            page.locator('#cc164-privacy').check()
            page.locator('#cc-real-button').click()
            expect(page.locator('#cc91-confirm')).to_be_visible()
            expect(page.locator('#cc-real-email')).to_have_value(user['email'])
            assert len(registrations)==1 and not page.evaluate('!!window.CC_V53_SESSION')
            page.evaluate("document.querySelectorAll('#cc106otp input').forEach((e,i)=>e.value=String(i))")
            page.locator('#cc106verify').click()
            page.wait_for_function("window.CC_V53_SESSION?.userId==='demo'")
            assert checks and 'Bearer verified-fixture' in checks
        elif mode=='expired':
            page.evaluate("(k)=>sessionStorage.setItem(k,JSON.stringify({created:1,provider:'google',verifier:'v'.repeat(64)}))",STORE)
            page.goto(origin+'/?code=expired&keep=yes',wait_until='domcontentloaded')
            expect(notice).to_contain_text('venció')
            expect(notice).to_be_visible()
            assert not exchanges and page.url == origin+'/?keep=yes'
        elif mode=='unrelated':
            page.goto(origin+'/?code=invitation#part',wait_until='domcontentloaded')
            assert not exchanges and page.url == origin+'/?code=invitation#part'
        elif mode=='blocked':
            page.evaluate("() => {sessionStorage.setItem=()=>{throw Error()}}")
            option(providers[0]).click()
            expect(notice).to_contain_text('almacenamiento')
            expect(option(providers[0])).to_be_enabled()
            assert not authorizations
        else:
            option(providers[0]).click()
            page.wait_for_url(origin+'/?keep=yes*',wait_until='domcontentloaded')
            page.wait_for_function("location.search==='?keep=yes' && !location.hash && !!document.querySelector('.cc394-social')")
            assert page.url == origin+'/?keep=yes', page.url
            assert page.evaluate('(k)=>sessionStorage.getItem(k)',STORE) is None
            if mode=='race':
                # A later local password response wins, even if OAuth completes afterwards.
                page.wait_for_timeout(180)
                assert pending
                page.evaluate("""() => {
                  document.querySelector('#cc-real-email').value='demo@example.test';
                  document.querySelector('#cc-real-pass').value='synthetic-test-password';
                  window.cc123CaptchaToken=()=>'fixture';
                  document.querySelector('#cc-real-form').requestSubmit();
                }""")
                page.wait_for_function("window.CC_V53_SESSION?.jwt==='newer'")
                pending[0].fulfill(json={'access_token':'late','refresh_token':'late-refresh'})
                page.wait_for_function("!document.documentElement.hasAttribute('data-cc-oauth-return')")
                assert page.evaluate("CC_V53_SESSION.jwt") == 'newer'
                assert revocations == ['Bearer late']
            elif mode=='ok':
                page.wait_for_function("window.CC_V53_SESSION?.userId==='demo'")
                assert not page.evaluate("CC_V53_SESSION.isAdmin")
                expect(box).to_be_hidden()
                assert checks[0] == 'Bearer fixture-auth' and not revocations
            else:
                expect(notice).to_contain_text('No se completó' if mode=='cancel' else 'No pudimos verificar')
                expect(notice).to_be_visible()
                assert 'PRIVATE' not in notice.inner_text()
                assert not page.evaluate("!!window.CC_V53_SESSION")
                if mode == 'identity':
                    assert revocations == ['Bearer fixture-auth']
                if mode=='cancel':
                    expect(option(providers[0])).to_be_enabled()
                    page.locator('#cc-register-toggle').click()
                    expect(notice).to_be_hidden()
                page.goto(origin+'/?code=fixture',wait_until='domcontentloaded')
            assert len(exchanges) == (0 if mode=='cancel' else 1)
            assert len(authorizations)==1
    assert not errors,errors
    print('PASS',mode,providers,width,origin,flush=True)
    page.close()


(OUT/'app').mkdir(exist_ok=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--host-resolver-rules=MAP * ~NOTFOUND'])
    scenario(b,'signup',['google'])
    for w in (390,320,1366):
        scenario(b,'layout',['google','apple'],w)
    for m in ('disabled','offline'):
        scenario(b,m,[])
    scenario(b,'ok',['google'])
    scenario(b,'ok',['apple'],origin=APEX)
    for m in ('cancel','expired','rejected','identity','blocked','unrelated','control','race'):
        scenario(b,m,['apple','google'])
    b.close()
