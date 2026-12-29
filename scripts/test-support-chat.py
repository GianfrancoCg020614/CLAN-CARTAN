"""Exercise both sides of the support chat on the real UI against a private PGlite instance."""
from pathlib import Path
import json, shutil, subprocess
from urllib.parse import urlparse
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'artifacts/support'
OUT.mkdir(parents=True, exist_ok=True)
user, staff, other = ('00000000-0000-0000-0000-00000000000'+str(i) for i in range(1,4))
db = subprocess.Popen(['node','scripts/test-support-chat-db.mjs'],stdin=subprocess.PIPE,
                      stdout=subprocess.PIPE,cwd=ROOT,text=True)
assert db.stdout.readline().strip()=='ready'
def rpc(uid, action, data):
    print(json.dumps([uid,action,data]),file=db.stdin,flush=True)
    return json.loads(db.stdout.readline())

errors=[]
def session(browser, uid, width):
    page = browser.new_page(viewport={'width':width,'height':844},service_workers='block')
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.set_default_timeout(7000)
    def route(r):
        u=urlparse(r.request.url)
        if u.hostname!='fixtures.test':
            return r.abort()
        if u.path=='/rest/v1/rpc/cc_support398':
            req=r.request.post_data_json
            row=rpc(uid,req['p_action'],req['p_data'])
            if 'error' in row:
                return r.fulfill(status=400,json={'message':row['error']})
            return r.fulfill(json=row['result'])
        if u.path.startswith(('/rest/v1/','/auth/')):
            return r.fulfill(json=[])
        target=(ROOT/('index.html' if u.path=='/' else u.path[1:])).resolve()
        if ROOT in target.parents and target.is_file():
            return r.fulfill(path=target)
        return r.abort()
    page.route('**/*',route)
    page.goto('https://fixtures.test/',wait_until='domcontentloaded')
    page.evaluate("""([uid,isAdmin])=>{
      window.CC_V53_SESSION={userId:uid,jwt:'local-fixture',key:'local',root:location.origin,isAdmin};
      if(isAdmin)document.documentElement.dataset.ccControlVerified='';
      CCTheme.set(innerWidth===320?'light':'dark');
      document.dispatchEvent(new Event('cc192-session-refreshed'));
    }""",[uid,uid==staff])
    return page, page.locator('#cc398-support-dialog')

def capture(page, label):
    panel=page.locator('#cc398-support-dialog')
    assert panel.evaluate('el=>el.scrollWidth<=el.clientWidth+1 && el.querySelector(".cc398-support-content").scrollWidth<=el.clientWidth+1')
    panel.screenshot(path=OUT/(label+'.jpg'),animations='disabled',quality=94)

def refresh(page):
    page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")

try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--host-resolver-rules=MAP * ~NOTFOUND'])
        client,chat=session(b,user,390)
        admin,inbox=session(b,staff,1366)
        client.locator('#cc398-support-launcher').click()
        expect(chat.locator('[data-support-form=create]')).to_be_visible()
        chat.locator('[name=reason]').select_option('Bono por referido')
        chat.locator('[name=business]').select_option('COBRA_YA')
        chat.locator('[name=body]').fill('¿Cuándo se acredita el bono por mi invitación?')
        capture(client,'form')
        chat.locator('button[type=submit]').click()
        expect(chat.locator('.cc398-thread-title')).to_have_text('Bono por referido')
        rows=rpc(staff,'list',{})['result']
        assert len(rows)==1 and rows[0]['business']=='COBRA_YA'
        key=rows[0]['id']
        assert 'error' in rpc(other,'thread',{'ticket_id':key})
        assert 'error' in rpc(user,'status',{'ticket_id':key,'status':'RESOLVED'})
        assert not rpc(other,'list',{})['result']
        print('PASS ticket stored, other user denied, only admin can resolve',flush=True)
        refresh(admin)
        expect(admin.locator('#cc398-support-launcher')).to_have_attribute('data-notify','')
        admin.evaluate('cc398Support.open()')
        expect(inbox.locator('[data-support=ticket]')).to_contain_text('María Flores')
        capture(admin,'inbox')
        inbox.locator('[data-support=ticket]').click()
        expect(inbox.locator('.cc-ticket-contact')).to_contain_text('María Flores')
        chat.locator('[name=body]').fill('Gracias por tu ayuda.')
        inbox.locator('[name=body]').fill('Recibes S/ 10 por la primera activación elegible con saldo real. El bono se acredita una sola vez.')
        inbox.locator('button[type=submit]').click()
        expect(inbox.locator('article.staff')).to_have_count(1)
        refresh(client)
        expect(chat.locator('article.staff')).to_contain_text('S/ 10')
        expect(chat.locator('[name=body]')).to_have_value('Gracias por tu ayuda.')
        capture(client,'client')
        chat.locator('[name=capture]').set_input_files({'name':'demo.jpg','mimeType':'image/jpeg','buffer':b'test'})
        expect(chat.locator('.cc-file-name')).to_have_text('demo.jpg')
        chat.locator('[data-support=discard]').click()
        expect(chat.locator('.cc-file-name')).to_have_text('Adjuntar captura')
        chat.locator('button[type=submit]').click()
        expect(chat.locator('article.customer')).to_have_count(2)
        refresh(admin)
        expect(inbox.locator('article.customer')).to_have_count(2)
        capture(admin,'staff')
        inbox.locator('[data-support=status]').click()
        expect(inbox.locator('[data-support=status]')).to_have_text('Reabrir')
        refresh(client)
        expect(chat.locator('.cc398-ticket-state')).to_contain_text('Resuelto')
        print('PASS in-page two-way chat, admin notification, draft preserved, resolution',flush=True)
        chat.locator('[name=body]').fill('Otra duda')
        chat.locator('button[type=submit]').click()
        expect(chat.locator('.cc398-ticket-state')).to_contain_text('Pendiente')
        expect(chat.locator('article.customer')).to_have_count(3)
        chat.locator('[data-support=close]').click()
        admin.set_viewport_size({'width':320,'height':844})
        admin.evaluate("CCTheme.set('light')")
        refresh(admin)
        expect(inbox.locator('article.customer')).to_have_count(3)
        capture(admin,'staff-light')
        client.evaluate("cc398Support.open('40000000-0000-0000-0000-000000000001')")
        expect(chat.locator('[name=order_id]')).to_have_value('40000000-0000-0000-0000-000000000001')
        chat.locator('[name=body]').fill('Necesito ayuda con el pedido')
        chat.locator('button[type=submit]').click()
        expect(chat.locator('.cc398-thread-title')).to_contain_text('ORD-TEST')
        chat.locator('[data-support=list]').click()
        expect(chat.locator('[data-support=ticket]')).to_have_count(2)
        chat.locator('[data-support=new]').click()
        chat.locator('[name=reason]').select_option('Otro motivo')
        chat.locator('[name=subject]').fill('Otro tema')
        chat.locator('[name=body]').fill('Texto de prueba <img src=x onerror=alert(1)>')
        chat.locator('button[type=submit]').click()
        expect(chat.locator('.cc398-thread-title')).to_have_text('Otro tema')
        expect(chat.locator('article img')).to_have_count(0)
        expect(chat.locator('article')).to_contain_text('<img')
        inbox.locator('[data-support=list]').click()
        expect(inbox.locator('[data-support=ticket]')).to_have_count(3)
        inbox.locator('[name=support-query]').fill('#'+key[:8].upper())
        expect(inbox.locator('[data-support=ticket]')).to_have_count(1)
        expect(inbox.locator('[data-support=ticket]')).to_contain_text('Bono por referido')
        chat.locator('[data-support=close]').click()
        client.evaluate('''() => {
            const root=document.createElement('section')
            root.style.cssText='position:fixed;top:0;left:0;z-index:2147483647;background:black'
            document.body.append(root)
            window.cc80={api:async()=>({rows:[{referred:'CLAN-TEST',real_payments:1,credited_pen:0}]})}
            cc394RenderReferrals(root)
        }''')
        client.get_by_role('button',name='Consultar bono',exact=True).click()
        expect(chat.locator('[name=reason]')).to_have_value('Bono por referido')
        expect(chat.locator('[name=subject]')).to_have_value('CLAN-TEST')
        assert len(rpc(staff,'list',{})['result'])==3
        assert not errors, errors
        print('PASS reopened, purchase attached, free-text issue and isolated tickets',flush=True)
        b.close()
finally:
    db.stdin.close()
    db.wait(timeout=12)
