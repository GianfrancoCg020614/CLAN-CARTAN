"""Full Mi Cochera UI with local data only. Network and production writes blocked."""
from pathlib import Path
from urllib.parse import urlsplit
import mimetypes
import shutil
import unicodedata
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'artifacts/mc483'
OUT.mkdir(exist_ok=True, parents=True)
ORIGIN = 'https://fixture.invalid/'

def clean(text):
    return ''.join(x for x in unicodedata.normalize('NFD', text.lower()) if not unicodedata.combining(x))

def check(browser, width):
    page = browser.new_page(viewport=dict(width=width, height=844 if width < 850 else 900),
                            service_workers='block', locale='es-PE')
    page.set_default_timeout(5000)
    errors, writes, parked = [], [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog', lambda dialog: dialog.accept())
    data = []
    for i, (alias, owner, kind, due) in enumerate([
        ('El Mirador', 'Lucía Ramos', 'Emoliente', 28.50),
        ('Don Pepe', 'José Campos', 'Anticuchos', 0),
        ('Fruta fresca', 'María Flores', 'Frutas', 16),
        ('La Esquina', 'Raúl Paredes', 'Jugos', 8.50),
        ('El Trigal', 'Sofía Torres', 'Pan', 12),
        ('Un negocio con un nombre muy largo de ejemplo', 'Julio Castro', 'Pan', 41),
        ('Los Andes', 'Ana Pérez', 'Mazamorra', 6)
    ], start=1):
        data.append(dict(id=i, alias=alias, owner_person_id=str(i),
                         owner=dict(id=str(i),full_name=owner,phone='',document_number='00000000'),
                         state='RETIRED' if i==4 else 'ACTIVE',currency='PEN',business_type=kind,
                         daily_rate=4,balance_local=due,rent_total=due,product_total=0))
    offline = False
    closings = []
    totals = dict(paid=35,cash=15,yape=10,plin=6,bank=4,other=0,rent=24,sales=9,
                  payments=4,margin=2,series=[['2026-12-31',35]],uncosted=0)

    def serve(route):
        req = route.request
        if not req.url.startswith(ORIGIN):
            return route.abort()
        path = urlsplit(req.url).path
        if not path.startswith('/rest/v1/'):
            asset = (ROOT / (path.strip('/') or 'index.html')).resolve()
            if not asset.is_relative_to(ROOT) or not asset.is_file() or req.method != 'GET':
                return route.abort()
            return route.fulfill(body=asset.read_bytes(),content_type=mimetypes.guess_type(str(asset))[0])
        key = path.split('/')[-1]
        b = req.post_data_json or {}
        if key=='cc_admins' and 'eq.demo-admin' in req.url:
            return route.fulfill(json=[dict(user_id='demo-admin')])
        if key=='mc_accounts' and 'invite_code' in req.url:
            return route.fulfill(json=[dict(user_id='demo-test-'+str(i),currency='PEN',bonus_pen=15*i,suspended=(i==2)) for i in [1,2]])
        if key=='cc_admin_users_compact_v1':
            return route.fulfill(json=[dict(id='demo-test-'+str(i),code='CLAN'+str(i)) for i in [1,2]])
        if key=='mc373_workspace':
            if offline:
                return route.fulfill(status=503,json={'message':'Sin conexión de prueba'})
            rows=[c for c in data if b['p_state'] in ['ALL',c['state']] and (not b['p_due'] or c['balance_local']>0)
                  and all(word in clean(c['alias']+' '+c['owner']['full_name']) for word in clean(b['p_query']).split())]
            summary=[dict(currency='PEN',active=sum(c['state']=='ACTIVE' for c in data),debt=sum(c['balance_local'] for c in data),
                          rent_today=24, product_today=9, paid_today=35)]
            reply=dict(rows=rows[b['p_offset']:b['p_offset']+b['p_limit']],total=len(rows),cart_count=len(data),
                       selected=next((c for c in data if c['id']==b['p_cart']),None),summary=summary)
            if b['p_query']=='luc':
                parked.append((route,reply))
                return
            return route.fulfill(json=reply)
        if key=='mc484_work' and b['p_action']=='age':
            if writes and writes[-1][0]=='mc484_work':
                return route.fulfill(status=503,json={'message':'Sin conexión de prueba'})
            return route.fulfill(json=dict(ages={'1':9,'3':2},totals=dict(rent=24,sales=9,paid=35),
                charges={c['id']:dict(rent=c['rent_total'],sales=c['product_total']) for c in data}))
        if key=='mc484_work' and b['p_action']=='report':
            return route.fulfill(json=dict(day='2026-12-31',today='2026-12-31',start='2026-12-31',
                totals=totals,prior=totals,previous_start='2026-12-30',previous_end='2026-12-30',saved=closings))
        if key=='mc484_work' and b['p_action']=='close':
            payload=b['p_data']
            assert payload['expected']==totals and payload['version']==0 and payload['request']
            assert payload['counted']==15 and not closings
            closings.append(dict(snapshot=totals,note='',version=1,counted=15,saved_at='2026-12-31T20:00:00Z'))
            return route.fulfill(json=dict(version=1))
        if key=='mc484_work' and b['p_action']=='inventory':
            return route.fulfill(json={'items':[]})
        if key=='mc484_work' and b['p_action']=='sale':
            writes.append((key,b['p_data']))
            return route.fulfill(json={'movement':'fixture'})
        if key in ['mc_record_payment_once','mc_record_movement','mc_change_cart_state']:
            writes.append((key,b))
            cart=data[b['p_cart']-1]
            if key=='mc_record_payment_once':
                cart['balance_local']-=b['p_amount']
            if key=='mc_change_cart_state':
                cart['state']=b['p_new_state']
            return route.fulfill(json=True)
        return route.fulfill(json={
            'cc_finance_wallet':dict(available_pen=52.50),
            'mc_ensure_account':[dict(user_id='demo',subscription_until='2099-12-31',currency='PEN')],
            'cc_portal_my_business_access_v316':dict(business_access=[dict(service=code,status='ACTIVE',active_until='2099-12-31',funding='VERIFIED_REAL') for code in ('MI_COCHERA','COBRA_YA','MI_ALQUILER','STREAM_BULLS')])
        }.get(key,[]))

    q=page.locator
    def shot(name):
        page.wait_for_timeout(530)
        page.screenshot(path=OUT/f'{name}-{width}.jpg',quality=91,animations='disabled')
        if name=='inicio':
            for selector in ['.mc395-refresh','#cc398-support-launcher','.cc398-theme-button']:
                assert q('#mc158layer '+selector).first.evaluate('''el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}'''),selector
            assert q('.mc483-actions button').evaluate_all('''ns=>ns.every(n=>n.scrollWidth<=n.clientWidth+1)''')
        if name=='producto':
            assert q('[name=quantity]').bounding_box()['x']+q('[name=quantity]').bounding_box()['width']<q('[name=price]').bounding_box()['x']
        assert page.evaluate('''()=>[document.documentElement,...document.querySelectorAll('#mc158layer,#mc158dialog>section,.mc158main')].every(x=>x.scrollWidth<=x.clientWidth+1)'''),name
    page.route('**/*',serve)
    page.goto(ORIGIN,wait_until='domcontentloaded')
    page.wait_for_function('window.mc158Open && window.CCTheme')
    page.evaluate("""async()=>{
        CCTheme.set('dark');
        window.CC_V53_SESSION={userId:'demo',jwt:'fixture',key:'test',displayName:'Ana Velásquez',isReseller:true,root:location.origin};
        cc166OpenPanel();
    }""")
    expect(q('#cc166-role')).to_contain_text('RESELLER')
    page.evaluate("cc166OpenBusiness('MI_COCHERA')")
    expect(q('.cc484-membership')).to_be_visible()
    expect(q('.cc484-entry button')).to_have_count(2)
    expect(q('.cc484-entry button').first).to_have_text('Ingresar a MI COCHERA')
    q('.cc484-entry .cc166-primary').click()
    expect(q('#mc158rows tr')).to_have_count(5)
    expect(q('#mc158rows .mc484-late')).to_contain_text('Hace 9 días')
    shot('inicio')
    q('[data-action=collect]').first.click()
    field=q('#mc158pay [name=amount]')
    q('#mc483full').click()
    expect(field).to_have_value('28.50')
    expect(q('#mc158pay output')).to_contain_text('0.00')
    field.fill('28.55')
    expect(q('#mc158pay [type=submit]')).to_be_disabled()
    field.fill('20')
    q('#mc158pay select').select_option('Yape')
    expect(q('#mc158pay output')).to_contain_text('8.50')
    shot('pago')
    page.keyboard.press('Escape')
    q('#mc158rows [data-cart="1"]').click()
    shot('ficha')
    q('#mc158dialog [data-action=sale]').click()
    q('#mc158sale [name=item]').fill('Bolsa de hielo')
    q('#mc158sale [name=quantity]').fill('2.01')
    expect(q('#mc158sale output')).to_contain_text('3.02')
    shot('producto')
    q('#mc158sale').evaluate('(f)=>{f.requestSubmit();f.requestSubmit()}')
    expect(q('.mc158main')).to_contain_text('Resumen provisional')
    expect(q('#mc158notice')).to_contain_text('Producto agregado')
    assert len(writes)==1 and writes[0][1]['name']=='Bolsa de hielo' and writes[0][1]['qty']==2.01 and writes[0][1]['price']==1.5 and writes[0][1]['request']
    q('#mc158layer').evaluate('(el)=>el.scrollTop=0')
    page.evaluate("CCTheme.set('light')")
    q('#mc158layer [data-action=new]').click()
    shot('alta')
    q('#mc158new [name=ownerKind]').select_option('CE')
    expect(q('[data-mc-verify=owner]')).to_be_hidden()
    page.keyboard.press('Escape')
    q('#mc158layer .mc395-refresh').click()
    expect(q('#mc158notice')).to_be_empty()
    shot('dia')
    search=q('#mc158search')
    search.fill('luc')
    page.wait_for_timeout(380)
    assert parked
    search.fill('jose')
    expect(q('#mc158rows tr')).to_have_count(1)
    expect(q('#mc158rows')).to_contain_text('Don Pepe')
    route,reply=parked.pop()
    route.fulfill(json=reply)
    page.wait_for_timeout(200)
    expect(q('#mc158rows')).to_contain_text('Don Pepe')
    expect(search).to_be_focused()
    q('#mc483reset').click()
    expect(q('#mc158rows tr')).to_have_count(5)
    q('#mc158state').select_option('RETIRED')
    expect(q('#mc158rows tr')).to_have_count(1)
    tab='.mc396-tabs' if width<=850 else '.mc158sidebar'
    q(tab+' [data-view=collections]').click()
    expect(q('.mc158main h2')).to_have_text('Cobros')
    expect(q('#mc158state')).to_have_value('ALL')
    expect(q('#mc158count')).to_have_text('6')
    q(tab+' [data-view=reports]').click()
    expect(q('.mc158main h2')).to_have_text('Reportes')
    expect(q('.mc484-total')).to_contain_text('35.00')
    q('[data-op=close]').click()
    q('.mc484-form input[name=counted]').fill('13')
    expect(q('.mc484-form output')).to_contain_text('Falta')
    q('.mc484-form input[name=counted]').fill('15')
    expect(q('.mc484-form output')).to_contain_text('coincide')
    q('.mc484-form').evaluate('(f)=>{f.requestSubmit();f.requestSubmit()}')
    expect(q('.mc484-status')).to_contain_text('Cierre 1 guardado')
    assert len(closings)==1
    q('.mc158main [data-action=previous-section]').click()
    expect(q('.mc158main h2')).to_have_text('Cobros')
    q('#mc158rows [data-cart="4"]').click()
    q('[data-action=reactivate]').click()
    expect(q('#mc158dialog')).to_have_count(0)
    expect(q('#mc158notice')).to_contain_text('reactivado')
    if width<=850:
        q('[data-action=page-next]').click()
        expect(q('#mc158rows tr')).to_have_count(1)
        q('[data-action=collect]').click()
        q('#mc483full').click()
        q('#mc158pay [type=submit]').click()
        expect(q('#mc158count')).to_have_text('5')
        expect(q('#mc158rows tr')).to_have_count(5)
    q('[data-action=collect]').first.click()
    field.fill('1.25')
    offline=True
    q('#mc158pay [type=submit]').click()
    expect(q('#mc158body')).to_contain_text('Pago registrado')
    expect(q('#mc158body')).to_contain_text('Actualizar lista')
    offline=False
    total=len(writes)
    q('[data-action=reload]').click()
    expect(q('#mc158rows tr').first).to_be_visible()
    assert len(writes)==total and writes[-1][1]['p_amount']==1.25
    page.evaluate('''async()=>{
        mc158Close();
        window.CC_V53_SESSION={userId:'demo-admin',jwt:'fixture',key:'test',displayName:'Admin',isAdmin:true,root:location.origin};
        cc166OpenPanel();
    }''')
    expect(q('#cc166-role')).to_contain_text('ADMIN')
    page.evaluate('''async()=>{
        await mc158Open();
    }''')
    expect(q('.mc483-accounts article')).to_have_count(2)
    expect(q('.mc158head [data-action=menu]')).to_be_hidden()
    expect(q('#mc158layer [data-action=new]')).to_have_count(0)
    expect(q('.mc158head .cc420-identity')).to_contain_text('Administrador')
    shot('admin')
    search.fill('clan2')
    expect(q('.mc483-accounts article')).to_have_count(1)
    expect(q('.mc483-accounts')).to_contain_text('Cuenta suspendida')
    assert not errors,errors
    print('PASS',width,'search race, product, partial/full, recovery, reactivation, filters and layout')
    page.close()

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
        for width in [390,320,1366,768]:
            check(browser,width)
        browser.close()
