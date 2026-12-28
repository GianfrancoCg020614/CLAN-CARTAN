"""Local-only, simulated admin. No messages, account changes or payments leave this process."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from urllib.parse import urlsplit
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import shutil

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path=='/control':self.path='/index.html'
        return super().do_GET()
    def log_message(self,*args): pass

def run(browser,base,width):
    p=browser.new_page(viewport={'width':width,'height':900},locale='es-PE',service_workers='block')
    p.set_default_timeout(11000)
    writes=[];errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('dialog',lambda dlg:dlg.accept())
    names=['Lucía Torres','Mateo Rojas','Daniela Vega','Andrés Castro','Carolina Ortiz','Nicolás Soto','Mariana Solís','Luis Medina','Paola Paredes','Martín Ríos','Valeria Núñez','Santiago Ruiz','Sofía Vega','Diego Gil','Pedro Roldán','Juana Díaz','Elena Molina','Felipe Cano','Sara Gutiérrez','Gabriel Luna','Mario Salas']
    states=['active','soon','admin','expired','active','active','inactive','soon','active','expired','blocked','active']
    rows=[]
    for i,name in enumerate(names):
        state=states[i%len(states)]
        key='10000000-0000-4000-8000-%012d'%(i+1)
        date={'active':'2027-01-14','soon':'2026-12-28','expired':'2026-12-19'}.get(state)
        business=[dict(service=['STREAM_BULLS','MI_COCHERA','COBRA_YA','MI_ALQUILER'][i%4],active_until=date+'T21:00:00Z',status='EXPIRED' if state=='expired' else 'ACTIVE')] if date else []
        rows.append(dict(user_id=key,email='cuenta'+str(i+1)+'@example.test',phone='+5100000000'+str(i%10),registry_alias=name,
           registry_code='CLAN'+str(i+101),registered_at='2026-11-21T17:00Z',is_admin=state=='admin',contact_hidden=False,
           available_pen=[25,48,0,11.50,72,18,0,4][i%8],purchases_pen=[12,22,0,4,35,10,0,7][i%8],bonus_pen=[15,0,5][i%3],
           verified_email=True,state=state,blocked=state=='blocked',business_access=business,details_version='2026-12-10T10:00Z'))
    def route(r):
        url=r.request.url;path=urlsplit(url).path
        if not path.startswith(('/rest/v1/','/functions/')):
            return r.continue_() if url.startswith(base+'/') else r.abort()
        name=path.split('/')[-1];data=r.request.post_data_json or {}
        result=[]
        if name=='cc_admins':result=[{'user_id':'mock-admin'}]
        if name=='cc_finance_wallet':result={'available_pen':0}
        if name=='cc394_admin_overview':result={'users':len(rows),'pending_recharges':0,'pending_orders':0,'user_funds_pen':20}
        if name=='cc479_admin_directory':
            view=data['p_view'];f=data['p_filter'];offset=data['p_page']*20
            all_rows=[x for x in rows if data['p_search'].lower() in x['registry_alias'].lower() and
                (view=='users' or (not x['is_admin'] and x['contact_hidden']==(view=='hidden')))]
            chosen=[x for x in all_rows if f=='all' or f==x['state']]
            result=dict(rows=chosen[offset:offset+20],total=len(all_rows),matches=len(chosen),server_time='2026-12-25T21:00:00Z',
                        counts={key:sum(x['state']==key for x in all_rows) for key in set(states)})
        if name in ('cc479_admin_credit','cc479_admin_contact','cc-admin-user-access'):
            writes.append((name,data))
            who=next(x for x in rows if x['user_id']==data.get('p_target',data.get('target')))
            assert not who['is_admin']
            if name=='cc479_admin_credit':
                assert data['p_confirmed']
                gift=data['p_method']=='gift'
                who['bonus_pen' if gift else 'available_pen']+=data['p_amount']
                result=dict(confirmed=True,method=data['p_method'],request_id=data['p_request'],amount_pen=data['p_amount'],available_pen=who['available_pen'],bonus_pen=who['bonus_pen'])
            elif name=='cc479_admin_contact':
                if data['p_action']=='edit':who.update(registry_alias=data['p_name'],phone=data['p_phone'])
                else:who.update(contact_hidden=data['p_action']=='remove')
                result=True
            else:
                who['blocked']=data['action']=='block'
                who['state']='blocked' if who['blocked'] else 'active'
                result=dict(confirmed=True,blocked=who['blocked'])
        r.fulfill(json=result)
    p.route('**/*',route)
    p.goto(base+'/control',wait_until='domcontentloaded')
    p.wait_for_function('!!window.cc166OpenPanel && !!window.cc479AdminDirectory')
    # Post-OTP fixture. test-privileged-login-browser.py covers admission.
    p.wait_for_function("document.documentElement.hasAttribute('data-cc-private-ready')")
    p.evaluate("""()=>{document.documentElement.dataset.ccControlVerified='';document.getElementById('cc-real-login').style.display='none';window.CC_V53_SESSION={root:location.origin,key:'test',jwt:'mock',userId:'mock-admin',isAdmin:true};CCTheme.set('dark');cc166OpenPanel()}""")
    p.locator('#cc166-top-actions').get_by_role('button',name='Usuarios',exact=True).click()
    cards=p.locator('.u-card')
    expect(cards).to_have_count(20)
    def shot(label):
        p.wait_for_timeout(130)
        p.screenshot(path=str(OUT/(str(width)+'-'+label+'.jpg')),quality=92,animations='disabled')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert p.locator('.cc166-workspace').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    shot('usuarios')
    assert not cards.filter(has_text='Administrador').locator('.u-credit').count()
    p.locator('.u-pages [aria-label=Siguiente]').click()
    expect(cards).to_have_count(1)
    p.locator('.u-pages [aria-label=Anterior]').click()
    expect(cards).to_have_count(20)
    def choose(state):
        if width<550:p.locator('.u-filters').select_option(state)
        else:p.locator('[data-filter='+state+'].u-chip').click()
    choose('soon')
    expect(cards.first).to_have_attribute('data-state','soon')
    choose('all')
    expect(cards).to_have_count(20)
    p.locator('.u-search input').fill('Lucía')
    expect(cards).to_have_count(1)
    p.locator('.u-search input').fill('')
    expect(cards).to_have_count(20)
    def credit(method):
        cards.first.locator('.u-credit').click()
        dialog=p.locator('dialog.u-modal')
        expect(dialog).to_be_visible()
        dialog.get_by_label('Monto').fill('20,50')
        dialog.get_by_label('Método de pago').select_option(method)
        expect(dialog.locator('.u-submit')).to_be_disabled()
        dialog.locator('input[type=text]').last.fill('prueba-0001')
        dialog.locator('[type=checkbox]').check()
        expect(dialog.locator('.u-submit')).to_be_enabled()
        return dialog
    d=credit('transfer')
    expect(d.locator('[data-kind=result] strong')).to_contain_text('45.50')
    p.evaluate("CC_V53_SESSION.jwt='rotated';window.dispatchEvent(new Event('focus'))")
    p.wait_for_timeout(500)
    expect(d.get_by_label('Monto')).to_have_value('20,50')
    shot('recarga')
    d.locator('form').evaluate('f=>{f.requestSubmit();f.requestSubmit()}')
    expect(d).to_have_count(0)
    expect(cards.first).to_contain_text('45.50')
    assert len(writes)==1
    d=credit('gift')
    expect(d.locator('[data-kind=result] strong')).to_contain_text('35.50')
    d.locator('.u-submit').click()
    expect(cards.first).to_contain_text('35.50')
    assert len(writes)==2
    cards.first.locator('.u-more').click()
    p.locator('.u-menu').get_by_text('Bloquear',exact=True).click()
    p.locator('.u-modal .u-danger').click()
    expect(cards.first).to_have_attribute('data-state','blocked')
    cards.first.locator('.u-more').click()
    p.locator('.u-menu').get_by_text('Desbloquear',exact=True).click()
    p.locator('.u-modal .u-submit').click()
    expect(cards.first).to_have_attribute('data-state','active')
    p.locator('.u-tabs').get_by_text('Directorio de clientes').click()
    expect(cards).to_have_count(19)
    shot('directorio')
    assert cards.first.locator('a.u-wa').get_attribute('href').startswith('https://wa.me/51')
    cards.first.locator('.u-action').click()
    p.locator('.u-modal').get_by_label('Nombre del usuario').fill('Cliente de prueba')
    p.locator('.u-modal .u-submit').click()
    expect(cards.first).to_contain_text('Cliente de prueba')
    cards.first.locator('.u-remove').click()
    p.locator('.u-modal .u-danger').click()
    expect(cards).to_have_count(18)
    p.get_by_role('button',name='Eliminados',exact=True).click()
    expect(cards).to_have_count(1)
    cards.first.get_by_text('Restaurar contacto').click()
    p.locator('.u-modal .u-submit').click()
    expect(cards).to_have_count(0)
    assert len(writes)==7
    p.locator('.u-tabs').get_by_text('Usuarios',exact=True).click()
    expect(cards).to_have_count(20)
    p.evaluate("CCTheme.set('light')")
    shot('claro')
    assert not errors,errors
    p.close()
    print('PASS',width,'directory, balance, bonus, double submit, block, edit, remove, restore and themes')

if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    OUT=root/'artifacts'/'users479';OUT.mkdir(parents=True,exist_ok=True)
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=root)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw:
                b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
                for width in [1440,390,320]:run(b,'http://127.0.0.1:'+str(server.server_port),width)
                b.close()
        finally:server.shutdown()
