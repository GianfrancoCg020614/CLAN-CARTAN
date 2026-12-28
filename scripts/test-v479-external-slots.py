"""External profiles in the real UI with fake accounts and isolated HTTP responses."""
from datetime import datetime, timedelta
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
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
    account=dict(id='acc',client='Familia Norte',service='Netflix',starts_on=day(-30),expires_on=day(6),
                 capacity=2,profiles=profiles,account_email='norte@example.com')
    page=browser.new_page(viewport={'width':width,'height':920},locale='es-PE',service_workers='block')
    page.set_default_timeout(10000)
    errors=[];writes=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def route(r):
        req=r.request
        path=urlsplit(req.url).path
        if not path.startswith('/rest/v1/'):
            return r.continue_() if req.url.startswith(url+'/') else r.abort()
        n=path.split('/')[-1]
        result=[]
        if width==390:
            if n=='cc_businesses':result=[dict(id='stream',code='STREAM_BULLS')]
            if n=='cc_memberships':result=[dict(id='member',business_id='stream',role='SUPER_RESELLER',status='ACTIVE')]
            if n=='cc_subscriptions':result=[dict(membership_id='member',status='ACTIVE',start_at='2026-01-01',end_at='2099-12-31')]
            if n=='cc_portal_super_resellers':result=[dict(user_id='local',enabled=True,admin_percent=20)]
            if n=='cc_portal_my_business_access_v316':result=dict(business_access=[dict(
                service=code,status='ACTIVE' if code=='STREAM_BULLS' else 'INACTIVE',
                active_until='2099-12-31' if code=='STREAM_BULLS' else None,funding='VERIFIED_REAL')
                for code in ('STREAM_BULLS','COBRA_YA','MI_COCHERA','MI_ALQUILER')])
        if n=='cc_finance_wallet':result={'available_pen':0}
        if n=='cc430_external_status':result={'active':True,'amount_pen':20,'active_until':'2099-12-31'}
        if n=='cc441_external_services':result=[{'service':s} for s in ('ChatGPT','Disney+','Netflix','Prime Video','Spotify','YouTube')]
        if n=='cc444_external_attention':result=[dict(service=service,due_today=0,due_soon=1,unpaid=0,incomplete=0,date_conflicts=0) for service in ('','netflix')]
        if n=='cc455_external_list':
            state=req.post_data_json['p_status']
            if (state=='profiles-expired' and not any(p['end']<day(0) for p in profiles)) or (state=='slots-free' and len(profiles)>=2):
                return r.fulfill(json=[])
            result=[account]
        if n=='cc440_external_profile_change':
            data=req.post_data_json
            assert data['p_action']=='archive' and data['p_expected']==profiles[0]
            writes.append(data)
            if len(writes)==1:return r.fulfill(status=409,json={'message':'Archivo rechazado en la prueba'})
            profiles.pop(0)
            result={}
        return r.fulfill(json=result)
    page.route('**/*',route)
    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_function('!!window.cc166OpenPanel')
    page.evaluate("""()=>{window.CC_V53_SESSION={root:location.origin,key:'fixture',jwt:'test',userId:'local'};
        CCTheme.set('dark');cc166OpenPanel()}""")
    if width==390:
        expect(page.locator("#cc166-role")).to_contain_text("Cuenta verificada",timeout=15000)
        page.locator('.cc166-navitem[aria-label="Negocios"]').evaluate('b=>b.click()')
        page.locator('.cc167-tab').first.click()
        page.locator('#cc166-panel.sb389-mode').wait_for()
        expect(page.locator("#cc166-role")).not_to_contain_text("VERIFICANDO")
    page.locator('.cc166-navitem[aria-label="Cuentas externas"]').evaluate('b=>b.click()')
    summary=page.locator('.cc436-account-summary')
    expect(summary).to_contain_text('2/2 ocupados')
    expect(summary).to_contain_text('0 libres')
    expect(summary).to_contain_text('1 vencido sin archivar')
    service=page.locator('.cc441-service-tabs')
    quick=page.locator('.sp-account-filters')
    def check_selection(strip,expected):
        target=strip.locator('[aria-pressed=true]')
        expect(target).to_have_count(1)
        expect(target).to_contain_text(expected)
        style=target.evaluate('e=>getComputedStyle(e).backgroundImage')
        assert 'rgb(255, 207, 69)' in style,style
    check_selection(service,'Todas')
    check_selection(quick,'Todas')
    expect(page.locator('.cc443-tile[data-key=date_conflicts]')).to_be_hidden()
    page.screenshot(path=str(OUT/f'{width}-list.jpg'),quality=96,animations='disabled')
    if width<800:
        expand=page.get_by_role('button',name='Ver todos los servicios')
        expand.click()
        assert service.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        page.get_by_role('button',name='Contraer servicios').click()
    page.locator('.sp-register-account').click()
    editor=page.locator('.ea-editor')
    expect(editor.locator('.ea-form-part')).to_have_count(4)
    editor.locator('select[aria-label="Servicio"]').select_option('Netflix')
    expect(editor.get_by_label('Cupos de la cuenta')).to_have_value('5')
    page.wait_for_timeout(220)
    page.screenshot(path=str(OUT/f'{width}-form.jpg'),quality=96,animations='disabled')
    editor.get_by_role('button',name='Cancelar').click()
    for name in ('YouTube','Todas','Netflix'):
        service.get_by_role('button',name=name,exact=True).click()
        check_selection(service,name)
        page.wait_for_timeout(310)
        assert service.evaluate('e=>{const r=e.querySelector("[aria-pressed=true]").getBoundingClientRect(),s=e.getBoundingClientRect();return r.left>=s.left-1&&r.right<=s.right+1}')
    for theme in ('dark','light'):
        page.evaluate('t=>CCTheme.set(t)',theme)
        page.wait_for_timeout(180)
        check_selection(service,'Netflix')
        assert page.locator('.cc166-workspace').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        page.screenshot(path=str(OUT/f'{width}-filtros-{theme}.jpg'),quality=95,animations='disabled')
    quick.get_by_text('Por vencer',exact=True).click()
    check_selection(quick,'Por vencer')
    check_selection(service,'Netflix')
    service.get_by_role('button',name='Todas',exact=True).click()
    check_selection(service,'Todas')
    check_selection(quick,'Por vencer')
    filters=page.get_by_label('Estado de la cuenta o perfil')
    filters.select_option('slots-free')
    expect(summary).to_have_count(0)
    filters.select_option('profiles-expired')
    expect(summary).to_be_visible()
    expect(page.locator('.cc444-focused-profile')).to_contain_text('Diego Ríos')
    filters.select_option('all')
    expect(page.locator('.cc444-focused-profile')).to_have_count(0)
    service.get_by_role('button',name='Netflix',exact=True).click()
    expect(page.locator('.cc430-external[aria-busy=true]')).to_have_count(0)
    page.locator('.cc480-profiles').click()
    expect(page.locator('.ea-heading')).to_be_hidden()
    page.wait_for_timeout(220)
    page.screenshot(path=str(OUT/f'{width}-detalle.jpg'),quality=96,animations='disabled')
    page.get_by_role('button',name='Volver a cuentas').click()
    check_selection(service,'Netflix')
    summary.click()
    expired=page.locator('[data-profile-state=expired]')
    soon=page.locator('[data-profile-state=soon]')
    expect(expired).to_contain_text('Ocupado')
    expect(expired).not_to_contain_text('Libre')
    expect(soon).to_contain_text('Por vencer')
    expect(soon.get_by_text('Archivar',exact=True)).to_have_count(0)
    add=page.get_by_role('button',name='Agregar perfil',exact=True)
    expect(add).to_have_count(0)
    archive=expired.get_by_role('button',name='Archivar perfil: Diego Ríos')
    expect(archive).to_be_visible()
    expect(expired.get_by_role('button',name='Renovar perfil: Diego Ríos')).to_be_visible()
    for mode in ('light','dark'):
        page.evaluate('mode=>CCTheme.set(mode)',mode)
        page.wait_for_timeout(170)
        assert expired.evaluate('e=>getComputedStyle(e).backgroundImage')!=soon.evaluate('e=>getComputedStyle(e).backgroundImage')
        assert page.locator('.cc166-workspace').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        frame=summary if width>640 else expired
        frame.evaluate("""e=>{
            const main=e.closest('.cc166-workspace'),top=main.querySelector('.cc166-top').getBoundingClientRect().bottom;
            main.scrollTop+=e.getBoundingClientRect().top-top-16
        }""")
        page.wait_for_timeout(230)
        page.screenshot(path=str(OUT/f'{width}-{mode}.jpg'),quality=93,animations='disabled')
    archive.click()
    dialog=page.locator('dialog[open]')
    dialog.get_by_text('Cancelar',exact=True).click()
    assert not writes
    expect(summary).to_contain_text('2/2 ocupados')
    archive.click()
    confirm=dialog.get_by_text('Confirmar archivo',exact=True)
    confirm.click()
    expect(dialog).to_contain_text('Archivo rechazado')
    expect(add).to_have_count(0)
    expect(summary).to_contain_text('2/2 ocupados')
    confirm.click()
    expect(summary).to_contain_text('1/2 ocupados')
    expect(summary).to_contain_text('1 libre')
    expect(expired).to_have_count(0)
    expect(add).to_be_visible()
    add.click()
    expect(dialog.locator('.ea-connections')).to_be_visible()
    page.screenshot(path=str(OUT/f'{width}-profile.jpg'),quality=96,animations='disabled')
    dialog.get_by_text('Cancelar',exact=True).click()
    assert len(writes)==2 and writes[0]['p_request']==writes[1]['p_request']
    assert not errors,errors
    page.close()
    print('PASS',width,'cupos, filtros, color, cancelación, error y archivo confirmado')

if __name__=='__main__':
    root=Path(__file__).resolve().parents[1]
    OUT=root/'artifacts'/'slots479';OUT.mkdir(parents=True,exist_ok=True)
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=root)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw:
                b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
                for w in (390,320,1440):run(b,'http://127.0.0.1:'+str(server.server_port),w)
                b.close()
        finally:server.shutdown()
