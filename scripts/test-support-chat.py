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
def rpc(uid, action, data, service=False):
    print(json.dumps([uid,action,data,service]),file=db.stdin,flush=True)
    return json.loads(db.stdout.readline())

errors=[]
def session(browser, uid, width):
    page = browser.new_page(viewport={'width':width,'height':844},service_workers='block',timezone_id='America/Lima',locale='es-PE')
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.set_default_timeout(7000)
    def route(r):
        u=urlparse(r.request.url)
        if u.hostname!='fixtures.test':
            return r.abort()
        if u.path in ('/rest/v1/rpc/cc_support398','/rest/v1/rpc/cc_support_service'):
            req=r.request.post_data_json
            row=rpc(uid,req['p_action'],req['p_data'],u.path.endswith('/cc_support_service'))
            if 'error' in row:
                return r.fulfill(status=400,json={'message':row['error']})
            return r.fulfill(json=row['result'])
        if u.path.startswith('/rest/v1/'):
            services=['STREAM_BULLS','MI_COCHERA','COBRA_YA','MI_ALQUILER']
            fixtures={
                'cc_businesses':[{'id':'stream','code':'STREAM_BULLS'}],
                'cc_memberships':[{'id':'member','business_id':'stream','role':'RESELLER','status':'ACTIVE'}],
                'cc_subscriptions':[{'membership_id':'member','status':'ACTIVE','start_at':'2026-01-01','end_at':'2099-12-31'}],
                'cc_portal_my_business_access_v316':{'business_access':[{'service':s,'status':'ACTIVE','active_until':'2099-12-31','funding':'VERIFIED_REAL'} for s in services]},
                'cc_portal_my_stream_orders':[{'id':'40000000-0000-0000-0000-000000000001','order_code':'ORD-TEST','buyer_id':user,'title':'Plan mensual','status':'FULFILLED','price_pen':30}],
                'cc_finance_wallet':{'available_pen':'2.00'},
                'sb_oper_has_access_v195':True
            }
            return r.fulfill(json=fixtures.get(u.path.split('/')[-1],[]))
        if u.path.startswith(('/rest/v1/','/auth/')):
            return r.fulfill(json=[])
        target=(ROOT/('index.html' if u.path=='/' else u.path[1:])).resolve()
        if ROOT in target.parents and target.is_file():
            return r.fulfill(path=target)
        return r.abort()
    page.route('**/*',route)
    page.goto('https://fixtures.test/',wait_until='domcontentloaded')
    page.evaluate("""([uid,isAdmin])=>{
      window.CC_V53_SESSION={userId:uid,jwt:'local-fixture',key:'local',root:location.origin,isAdmin,isReseller:!isAdmin};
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
            root.id='referral-test'
            root.style.cssText='position:fixed;top:0;left:0;z-index:2147483647;background:black'
            document.body.append(root)
            const prior=window.cc80
            window.cc80={api:async()=>({rows:[{referred:'CLAN-TEST',real_payments:1,credited_pen:0}]})}
            cc394RenderReferrals(root)
            window.cc80=prior
        }''')
        client.get_by_role('button',name='Consultar bono',exact=True).click()
        expect(chat.locator('[name=reason]')).to_have_value('Bono por referido')
        expect(chat.locator('[name=subject]')).to_have_value('CLAN-TEST')
        assert len(rpc(staff,'list',{})['result'])==3
        chat.locator('[data-support=close]').click()
        client.evaluate("document.querySelector('#referral-test').remove();cc166OpenPanel()")
        expect(client.locator('#cc166-role')).to_contain_text('Cuenta verificada')
        client.evaluate("cc166ReturnToBusinesses()")
        client.locator('.cc167-tab').first.click()
        client.locator('[data-sb389-menu]').click()
        client.get_by_role('button',name='Mis compras',exact=True).click()
        card=client.locator('.cc480-purchase')
        inbox.locator('[name=support-query]').fill('')
        admin.set_viewport_size({'width':390,'height':844})
        admin.evaluate("CCTheme.set('dark')")
        provider,desk=session(b,user[:-1]+'4',390)
        provider.evaluate("cc398Support.open()")
        expect(desk.locator('h3')).to_have_text('Mis tickets')
        expect(desk.locator('[data-support=sales]')).to_have_count(0)
        desk.locator('[data-support=close]').click()
        provider.evaluate("document.documentElement.dataset.ccControlVerified=''")
        for attempt,choice in enumerate(['resume','resume','refund']):
            card.locator('.cc446-order-more > summary').click()
            card.get_by_role('button',name='Soporte',exact=True).click()
            expect(chat.locator('[name=order_id]')).to_have_value('40000000-0000-0000-0000-000000000001')
            chat.locator('[name=reason]').select_option('Reportar una falla')
            expect(chat.locator('[name=order_id]')).to_be_enabled()
            expect(chat.locator('[name=order_id]')).to_have_value('40000000-0000-0000-0000-000000000001')
            chat.locator('[name=body]').fill('No puedo acceder al servicio desde esta mañana.')
            chat.locator('button[type=submit]').click()
            expect(chat.locator('[name=pause]')).not_to_be_checked()
            chat.locator('[name=pause]').check()
            capture(client,'pause-report')
            chat.locator('button[type=submit]').click()
            expect(chat.locator('.cc-service-case')).to_contain_text('En pausa')
            expect(chat.locator('.cc-hold-actions')).to_have_count(0)
            expect(card.locator('.cc480-badge')).to_have_text('En pausa')
            expect(card.locator('.cc480-consult')).to_have_count(0)
            chat.locator('[data-support=close]').click()
            if choice=='resume':
                client.get_by_label('Filtrar mis compras por estado').select_option('PAUSED')
                expect(card).to_contain_text('Tiempo en pausa')
                card.screenshot(path=OUT/'order-paused.jpg',animations='disabled',quality=94)
            card.get_by_role('button',name='Ver ticket').click()
            expect(chat.locator('.cc-service-case')).to_contain_text('En pausa')
            chat.locator('[name=body]').fill('Estoy esperando la respuesta')
            refresh(provider)
            expect(provider.locator('#cc398-support-launcher')).to_have_attribute('data-notify','')
            provider.locator('#cc398-support-launcher').click()
            expect(desk.locator('h3')).to_have_text('Reportes de mis ventas')
            expect(desk.locator('[data-support=ticket]')).to_have_count(1)
            desk.locator('[data-support=mine]').click()
            expect(desk.locator('.cc398-support-empty')).to_be_visible()
            desk.locator('[data-support=sales]').click()
            expect(desk.locator('[data-support=ticket]')).to_have_count(1)
            capture(provider,'seller-inbox')
            desk.locator('[data-support=ticket]').click()
            expect(desk.locator('[data-support=resume]')).to_be_visible()
            expect(desk.locator('[data-support=refund]')).to_have_count(0)
            expect(desk.locator('[data-support=status]')).to_have_count(0)
            desk.locator('[name=body]').fill('Estoy revisando la falla de tu servicio.')
            desk.locator('[type=submit]').click()
            expect(desk.locator('article.cc-ticket-provider')).to_have_count(1)
            refresh(client)
            expect(chat.locator('article.cc-ticket-provider strong')).to_have_text('Súper Reseller')
            capture(provider,'seller-chat')
            if choice=='refund':
                desk.locator('[data-support=review]').click()
                desk.locator('[data-support=confirm-choice]').click()
                expect(desk.locator('.cc-review-flag')).to_be_visible()
                expect(desk.locator('[data-support=resume]')).to_have_count(0)
                capture(provider,'seller-review')
            inbox.locator('[data-support=refresh]').click()
            inbox.locator('[data-support=ticket]').filter(has_text='Falla · Pedido').first.click()
            expect(inbox.locator('.cc-service-case')).to_contain_text('Reembolsar S/ 20.00')
            expect(inbox.locator('[data-support=status]')).to_have_count(0)
            capture(admin,'case-paused')
            inbox.locator('.cc-service-case summary').click()
            expect(inbox.locator('.cc-hold-math')).to_contain_text('S/ 30.00')
            capture(admin,'case-math')
            if attempt==0:
                desk.locator('[data-support=resume]').click()
                desk.locator('[data-support=confirm-choice]').click()
                expect(desk.locator('.cc398-ticket-state')).to_contain_text('Resuelto')
                refresh(admin)
            else:
                if choice=='refund':
                    expect(inbox.locator('.cc-review-flag')).to_be_visible()
                    capture(admin,'admin-review')
                inbox.locator('[data-support='+choice+']').click()
                inbox.locator('[data-support=cancel-choice]').click()
                inbox.locator('[data-support='+choice+']').click()
                capture(admin,'case-'+choice)
                inbox.locator('[data-support=confirm-choice]').click()
            expect(inbox.locator('.cc398-ticket-state')).to_contain_text('Resuelto')
            refresh(provider)
            expect(desk.locator('.cc398-ticket-state')).to_contain_text('Resuelto')
            expect(desk.locator('[data-support-form=send]')).not_to_be_visible()
            desk.locator('[data-support=close]').click()
            print('PASS sales inbox, seller chat and decision',attempt,flush=True)
            refresh(client)
            expect(chat.locator('.cc-service-case')).to_contain_text('Reanudado' if choice=='resume' else 'Abonado a billetera · S/ 20.00')
            expect(chat.locator('[name=body]')).to_have_value('Estoy esperando la respuesta')
            capture(client,'done-'+choice)
            chat.locator('[data-support=close]').click()
            if choice=='resume':
                expect(card).to_have_count(0)
                client.get_by_label('Filtrar mis compras por estado').select_option('all')
            expect(card.locator('.cc480-badge')).to_have_text('Entregado' if choice=='resume' else 'Reembolsado')
            inbox.locator('[data-support=list]').click()
            print('PASS verified admin, confirmation, client history',choice,flush=True)
        client.get_by_label('Filtrar mis compras por estado').select_option('REFUNDED')
        expect(card).to_contain_text('Abono del ticket')
        assert not errors, errors
        print('PASS reopened, purchase attached, free-text issue and isolated tickets',flush=True)
        b.close()
finally:
    db.stdin.close()
    db.wait(timeout=12)
