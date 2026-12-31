"""Private routes on the real portal, with isolated Auth and OTP responses."""
import functools
import shutil
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class PortalHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path in ("/control", "/auth/admin-login", "/auth/superreseller-login"):
            self.path = "/index.html"
        return super().do_GET()

    def log_message(self, *_):
        pass


out=Path(__file__).resolve().parents[1]/'artifacts'
out.mkdir(exist_ok=True)
uid = "00000000-0000-0000-0000-000000000001"
server = ThreadingHTTPServer(
    ("127.0.0.1", 0),
    functools.partial(PortalHandler, directory=Path(__file__).resolve().parents[1]),
)
threading.Thread(target=server.serve_forever, daemon=True).start()
root = f"http://127.0.0.1:{server.server_port}"
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shutil.which("chromium"), args=["--no-sandbox"])
        for panel, title, width in (
            ("admin","Control de catálogo",1366),
            ("superreseller","Control de catálogo",390),
            ("reseller","Control de catálogo",390),

        ):
            context = browser.new_context(viewport={"width": width, "height": 844})
            context.add_init_script("""
                window.turnstile = {
                  render(_, options) { this.onSolved = options.callback; this.onSolved('local-captcha'); return 1 },
                  reset() { queueMicrotask(() => this.onSolved('local-captcha')) },
                  getResponse() { return 'local-captcha' },
                  isExpired() { return false },
                };
            """)
            otp_calls, auth_calls = [], []
            fail_next_issue = False

            categories = ["Streaming"]
            queued, delivered, phones = [],[],[]
            def intercept(route):
                request = route.request
                if request.url.startswith(root + "/"):
                    route.continue_()
                    return
                if "supabase.co/" not in request.url:
                    route.abort()
                    return
                if "/rpc/cc_support398" in request.url:
                    action=request.post_data_json["p_action"]
                    route.fulfill(json={"admin":panel=="admin"} if action=="context" else [])
                    return
                if "/auth/v1/" in request.url:
                    action = request.url.split("/auth/v1/")[-1]
                    auth_calls.append(action)
                    if action == "token?grant_type=password":
                        assert request.post_data_json["gotrue_meta_security"]["captcha_token"] == "local-captcha"
                        route.fulfill(json={"access_token": "session-only", "refresh_token": "refresh-only"})
                    elif action == "user":
                        route.fulfill(json={"id": uid, "email": "tester@example.test"})
                    else:
                        route.fulfill(json={})
                elif "/functions/v1/cc-privileged-email" in request.url:
                    assert request.headers["authorization"] == "Bearer session-only"
                    data = request.post_data_json
                    assert data["panel"] == panel
                    otp_calls.append(data)
                    if data["action"] == "issue":
                        if fail_next_issue == "limit":
                            route.fulfill(status=429, json={"sent":False, "resendAfterSeconds":60})
                        elif fail_next_issue:
                            route.fulfill(status=503, json={"reason":"delivery"} if panel=="admin" else {"error":"Local delivery error"})
                        else:
                            route.fulfill(json={"sent": True, "challenge": "local-challenge", "resendAfterSeconds": 60})
                    else:
                        assert data["challenge"] == "local-challenge"
                        route.fulfill(json={"verified": data["code"] == "123456"})
                elif "cc_control_session" in request.url:
                    assert otp_calls[-1].get("code")=="123456"
                    assert request.headers["authorization"]=="Bearer session-only"
                    route.fulfill(json=panel)
                elif "cc430_external_status" in request.url:
                    route.fulfill(json=dict(active=False,amount_pen=20))
                elif "cc394_admin_overview" in request.url:
                    route.fulfill(json=dict(users=7,pending_recharges=2,pending_orders=3,user_funds_pen=93))
                elif "cc479_admin_directory" in request.url:
                    assert panel=="admin" and otp_calls[-1].get("code")=="123456"
                    params=request.post_data_json
                    rows=[]
                    people=[('ADMIN','admin'),('Lucía Torres','active'),('Mateo Rojas','soon'),
                            ('Daniela Vega','expired'),('Luis Santos','active'),('Andrea Ramos','active'),('Sara Cruz','soon')]
                    for i,(name,state) in enumerate(people):
                        if params["p_view"]!="users" and i==0:continue
                        until={"active":"2027-01-18","soon":"2026-12-30","expired":"2026-12-21"}.get(state)
                        rows.append(dict(user_id='demo'+str(i),registry_alias=name,state=state,phone="+5100000000"+str(i),
                            registry_code='CLAN'+str(i+1),email=name.lower().replace(" ",".")+"@example.test",
                            verified_email=True,is_admin=not i,registered_at='2026-10-16T15:00Z',
                            available_pen=[0,15,20,10,24,8,12][i],purchases_pen=[0,35,12,24,13,17,18][i],bonus_pen=i*2,
                            business_access=[] if not until else [dict(service='STREAM_BULLS',
                              active_until=until+'T16:00:00Z',status='EXPIRED' if state=='expired' else 'ACTIVE')]))
                    counts={k:sum(r["state"]==k for r in rows) for _,k in people}
                    results=[r for r in rows if params["p_filter"] in ("all",r["state"])
                             and params["p_search"].lower() in r["registry_alias"].lower()]
                    route.fulfill(json=dict(rows=results,total=len(rows),matches=len(results),counts=counts,
                        server_time='2026-12-28T20:00:00Z'))
                elif "cc_catalog_facets" in request.url:
                    route.fulfill(json={"categories":categories})
                elif "cc_catalog_add_category" in request.url:
                    assert panel=="admin"
                    categories.append(request.post_data_json["p_name"])
                    route.fulfill(json=categories[-1])
                elif "cc_privileged_panel_eligible" in request.url:
                    route.fulfill(json=request.post_data_json["p_panel"] == panel)
                elif "cc_portal_super_resellers?" in request.url:
                    route.fulfill(json=[{"enabled":True}] if panel=="superreseller" else [])
                elif "cc_memberships?" in request.url:
                    route.fulfill(json=[{"id":"m","business_id":"b","status":"ACTIVE","role":"SUPER_RESELLER"}])
                elif "cc_businesses?" in request.url:
                    route.fulfill(json=[{"id":"b","code":"STREAM_BULLS"}])
                elif "cc_subscriptions?" in request.url:
                    route.fulfill(json=[{"membership_id":"m","status":"ACTIVE","start_at":"2020-01-01","end_at":"2100-01-01"}])
                elif "cc424_supplier_profile" in request.url:
                    route.fulfill(json={"public_id":"demo"})
                elif "cc_user_details?" in request.url:
                    route.fulfill(json=[{"phone_e164":phones[-1] if phones else "+51900000001"}])
                elif "cc424_catalog_suppliers" in request.url:
                    route.fulfill(json=[dict(product_id='p1',public_id='Tienda Norte'),dict(product_id='p2',public_id='Estudio Sur')])
                elif "cc_portal_stream_products?" in request.url and panel=='admin':
                    route.fulfill(json=[
                        dict(id='p1',seller_id='seller1',title='Plan familiar',service='Netflix',price_pen=15.50,stock=4,status='ACTIVE'),
                        dict(id='p2',seller_id='seller2',title='Premium',service='Spotify',price_pen=8,stock=0,status='ACTIVE'),
                        dict(id='p3',seller_id='seller1',title='Cuenta completa',service='Disney+',price_pen=10,stock=2,status='PAUSED')])
                elif "cc_portal_stream_products?" in request.url:
                    route.fulfill(json=[dict(id='sale1',seller_id=uid,title='Curso mensual',service='Curso',price_pen=5,stock=2,status='ACTIVE')])
                elif "cc_portal_my_stream_orders" in request.url and panel=="superreseller":
                    route.fulfill(json=[
                        dict(id='s2',seller_id=uid,buyer_id='other',order_code='ORD-100004',title='Plan familiar',price_pen=12.5,
                             status='FULFILLED',created_at='2026-12-16T18:40:00Z'),
                        dict(id='s1',seller_id=uid,buyer_id='different',order_code='ORD-100003',title='Curso mensual',price_pen=5,
                             status='FULFILLED' if delivered else 'PAID_AWAITING_DELIVERY',created_at='2026-12-15T20:00:00Z')])
                elif "/rpc/cc_order_access" in request.url:
                    assert panel=="superreseller"
                    a=request.post_data_json['p_action']
                    d=request.post_data_json['p_data']
                    if a=='sales':route.fulfill(json=delivered+['s2'])
                    elif a=='phone':
                        phones.append(d['phone'])
                        route.fulfill(json=d)
                    elif a=='stock':route.fulfill(json=dict(stock=2,items=queued))
                    elif a in ('pause','resume'):
                        assert d['item_id']=='entry'
                        queued[0]['paused']=a=='pause'
                        route.fulfill(json=dict(stock=2,items=queued))
                    else:
                        assert d['authorized'] and 'license' in d and 'password' not in d
                        if a=='queue':
                            assert d['product_id']=='sale1'
                            queued.append(dict(id='entry',created_at='2026-12-26T00:00Z'))
                        elif a=='deliver':delivered.append(d['order_id'])
                        else:raise AssertionError(a)
                        route.fulfill(json=dict(saved=True))
                elif "/rest/v1/cc_admins?" in request.url:
                    route.fulfill(json=[{"user_id": uid}] if panel == "admin" else [])
                else:
                    route.fulfill(json=[])

            context.route("**/*", intercept)
            page = context.new_page()
            page.goto(root + "/")
            page.wait_for_function("typeof window.cc166OpenPanel==='function'")
            page.evaluate("""uid=>{window.CC_V53_SESSION={root:'https://pqalxtrcyrpmwqdlibqd.supabase.co',key:'fixture',jwt:'normal',userId:uid};cc166OpenPanel()}""",uid)
            expect(page.locator("#cc166-role")).to_contain_text("Cuenta verificada")
            # During the staged release, the existing portal still has its original menus.
            menu=page.locator('#cc166-nav')
            for role,label in [('admin','Usuarios'),('superreseller','Mis publicaciones')]:
                if panel==role:expect(menu).to_contain_text(label)
                else:expect(menu).not_to_contain_text(label)
            page.goto(root + "/control")
            expect(page.get_by_role("heading", name=title)).to_be_visible()
            expect(page.locator(".cc-private-brand img")).to_be_visible()
            expect(page.get_by_role("button", name="Crear cuenta nueva")).to_be_hidden()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert page.locator("meta[name=robots]").get_attribute("content") == "noindex, nofollow"

            def sign_in():
                page.locator("#cc-real-email").fill("tester@example.test")
                page.locator("#cc-real-pass").fill("fixture-password")
                page.get_by_role("button", name="Continuar", exact=True).click()

            page.get_by_role("button", name="Mostrar", exact=True).click()
            assert page.locator("#cc-real-pass").get_attribute("type") == "text"
            page.get_by_role("button", name="Ocultar", exact=True).click()

            if panel == "reseller":
                sign_in()
                expect(page.locator("#cc-real-status")).to_contain_text("no tiene acceso")
                assert not otp_calls
                context.close()
                continue
            fail_next_issue = "limit"
            sign_in()
            expect(page.locator("#cc-real-status")).to_contain_text("Espera al menos 60 segundos")
            assert not page.evaluate("Boolean(window.CC_V53_SESSION)")
            fail_next_issue = True
            sign_in()
            expect(page.locator("#cc-real-status")).to_contain_text("No se pudo enviar el código" if panel=="admin" else "no está disponible")
            assert not page.evaluate("Boolean(window.CC_V53_SESSION)")
            assert page.evaluate("localStorage.getItem('cc_v192_refresh_token')") is None
            fail_next_issue = False
            sign_in()
            dialog = page.get_by_role("dialog", name="Verifica tu ingreso")
            expect(dialog).to_be_visible()
            dialog.get_by_role("button", name="Cancelar verificación").click()
            expect(dialog).to_be_hidden()
            expect(page.locator("#cc-real-status")).to_contain_text("Verificación cancelada")
            assert not page.evaluate("Boolean(window.CC_V53_SESSION)")
            assert page.evaluate("localStorage.getItem('cc_v192_refresh_token')") is None
            sign_in()
            expect(dialog).to_be_visible()

            field = dialog.get_by_label("Código de verificación")
            field.fill("000000")
            dialog.get_by_role("button", name="Verificar", exact=True).click()
            expect(dialog.get_by_role("status")).to_contain_text("no es válido")
            expect(dialog.get_by_role("button", name="Reenviar en", exact=False)).to_be_disabled()

            field.fill("123456")
            dialog.get_by_role("button", name="Verificar", exact=True).click()
            expect(dialog).to_be_hidden()
            assert [call["action"] for call in otp_calls] == ["issue","issue","issue","issue","verify","verify"]
            assert page.url == root + "/control"
            assert page.evaluate("localStorage.getItem('cc_v192_refresh_token')") is None
            bar = page.locator("#cc166-top-actions")
            expect(bar).to_contain_text("Súper resellers" if panel=="admin" else "Mis cuentas")
            expect(bar.locator("button").first).to_be_visible()
            assert page.locator('.cc166-workspace').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
            page.screenshot(path=str(out/('private-'+panel+'.jpg')),quality=90)
            help_dialog=page.locator("#cc398-support-dialog")
            if panel=="admin":
                bar.locator('.cc-control-tabs').get_by_role('button',name='Publicaciones',exact=True).click()
                board=page.locator('.cc-listings')
                expect(board.locator('.cc-stock-card')).to_have_count(3)
                expect(board).to_contain_text('Tienda Norte')
                board.locator('input').fill('nórte')
                expect(board.locator('.cc-stock-card')).to_have_count(2)
                board.locator('[data-filter=paused]').click()
                expect(board.locator('.cc-stock-card')).to_contain_text('Disney+')
                board.locator('.cc-book-clear').click()
                board.locator('[data-filter=empty]').click()
                expect(board.locator('.cc-stock-card')).to_contain_text('Spotify')
                board.locator('[data-filter=all]').click()
                page.set_viewport_size(dict(width=390,height=844))
                expect(board.locator('.cc-stock-card')).to_have_count(3)
                assert board.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
                page.screenshot(path=out/'control-stock.jpg',quality=95,animations='disabled')
                page.set_viewport_size(dict(width=1366,height=900))
                page.keyboard.press('Control+k')
                menu_search=bar.locator('.cc-control-sheet .cc-find-line input')
                expect(menu_search).to_be_focused()
                menu_search.fill('créditos')
                expect(bar.locator('.cc-control-options button:visible')).to_have_count(1)
                page.keyboard.press('Escape')
                expect(menu_search).to_have_count(0)
                bar.locator('.cc-control-tabs').get_by_role('button',name='Resumen',exact=True).click()
                bar.locator(".cc-control-tabs").get_by_role("button",name="Soporte",exact=True).click()
                expect(help_dialog).to_contain_text("Bandeja de soporte")
            else:
                bar.locator("#cc398-support-launcher").click()
                expect(help_dialog).to_contain_text("¿Cuál es el problema?")
                expect(help_dialog).not_to_contain_text("Bandeja de soporte")
            help_dialog.locator("[data-support=close]").click()
            expect(help_dialog).to_have_count(0)
            if panel == "admin":
                expect(page.locator("#cc166-publish-form")).to_have_count(0)
                page.evaluate("CCTheme.set('dark')")
                page.set_viewport_size(dict(width=390,height=844))
                expect(page.locator(".cc394-metric")).to_have_count(4)
                page.wait_for_timeout(240)
                page.screenshot(path=str(out/"control-resumen.jpg"),quality=97)
                page.locator(".cc394-metric[data-tone=users]").click()
                page.set_viewport_size(dict(width=1366,height=844))
                expect(page.locator(".u-card")).to_have_count(7)
                workspace=page.locator(".cc166-workspace")
                def shot(file):
                    page.wait_for_timeout(270)
                    page.screenshot(path=str(out/(file+".jpg")),quality=97,animations="disabled")
                    assert workspace.evaluate("e=>e.scrollWidth<=e.clientWidth+1"),file
                    assert bar.locator(".cc-control-tabs").evaluate("e=>e.scrollWidth<=e.clientWidth+1"),file
                page.evaluate("CCTheme.set('dark')")
                shot("control-desktop")
                for w in [390,320]:
                    page.set_viewport_size(dict(width=w,height=844 if w==390 else 640))
                    page.mouse.move(0,0)
                    menu=bar.get_by_role("button",name="Menú",exact=True)
                    expect(menu).to_be_visible()
                    shot("control-usuarios-"+str(w))
                    if w==390:
                        page.set_viewport_size(dict(width=w,height=687))
                        shot("control-compacto")
                        page.set_viewport_size(dict(width=w,height=844))
                        page.mouse.move(0,0)
                    workspace.evaluate("w=>w.scrollTop=w.scrollHeight")
                    page.wait_for_timeout(150)
                    last=page.locator(".u-card .u-credit").last.bounding_box()
                    assert last["y"]+last["height"]<bar.locator(".cc-control-tabs").bounding_box()["y"],last
                    workspace.evaluate("w=>w.scrollTop=0")
                    menu.click()
                    expect(bar.locator(".cc-control-options button")).to_have_count(14)
                    shot("control-menu-"+str(w))
                    bar.get_by_role("button",name="Cerrar menú").click()
                    page.locator(".u-chip[data-filter=soon]").click()
                    expect(page.locator(".u-card")).to_have_count(2)
                    shot("control-vencen-"+str(w))
                    page.locator(".u-reset").click()
                    expect(page.locator(".u-card")).to_have_count(7)
                    page.locator(".u-filters").select_option("admin")
                    expect(page.locator(".u-card")).to_have_count(1)
                    page.locator(".u-filters").select_option("all")
                    expect(page.locator(".u-card")).to_have_count(7)
                page.set_viewport_size(dict(width=390,height=844))
                page.locator(".u-search input").fill("Lucía")
                expect(page.locator(".u-card")).to_have_count(1)
                page.locator(".u-card .u-credit").click()
                shot("control-recarga")
                expect(page.locator("dialog.u-modal")).to_contain_text("S/ 15.00")
                page.locator("dialog.u-modal .u-close").click()
                page.locator(".u-tabs").get_by_role("button",name="Directorio de clientes").click()
                expect(page.locator(".u-card .u-remove").first).to_be_visible()
                shot("control-directorio")
                page.locator('[aria-label="Contactos eliminados"]').click()
                expect(page.locator(".u-title")).to_have_text("Eliminados")
                page.locator('[aria-label="Contactos eliminados"]').click()
                expect(page.locator(".u-title")).to_have_text("Directorio")
                page.locator(".u-tabs").get_by_text("Usuarios",exact=True).click()
                expect(page.locator(".u-card")).to_have_count(7)
                bar.locator('[data-cc-theme-toggle]').click()
                shot("control-claro")
                bar.locator('[data-cc-theme-toggle]').click()
                bar.get_by_role("button",name="Menú",exact=True).click()
                bar.get_by_text("Cuentas externas",exact=True).click()
                grant=page.locator(".ea-grant")
                grant.get_by_role("button",name="15 días",exact=True).click()
                expect(grant.get_by_label("Días de cortesía")).to_have_value("15")
                expect(page.locator(".cc430-list")).to_have_count(0)
                shot("control-externas")
                bar.get_by_role("button",name="Menú",exact=True).click()
                bar.get_by_text("Plataformas",exact=True).click()
                for platform in ["COBRA YA","MI COCHERA","MI ALQUILER","STREAM BULL"]:
                    expect(page.locator("#cc166-content")).to_contain_text(platform)
                expect(bar.locator("dialog[open]")).to_have_count(0)
                page.set_viewport_size(dict(width=1366,height=844))
                bar.get_by_text("Categorías",exact=True).click()
                page.get_by_placeholder("Nombre de la categoría").fill("Libros")
                page.get_by_text("＋ Agregar categoría nueva",exact=True).click()
                expect(page.locator(".cc-category-list")).to_contain_text("Libros")
                bar.get_by_text("Súper resellers", exact=True).click()
            else:
                expect(page.locator("#cc166-publish-form")).to_be_attached()
                picker=page.locator("#cc166-publish-form .cc-palette")
                if not picker.is_visible():
                    page.locator(".sb389-composer summary").first.click()
                expect(picker.locator('input[type="radio"]')).to_have_count(8)
                picker.get_by_label("fucsia",exact=True).check()
                picker.locator('select').select_option('Rayos')
                expect(picker.locator('.cc-preview')).to_have_attribute('data-effect','Rayos')
                assert picker.locator('.cc-preview').evaluate("e=>e.style.getPropertyValue('--base')")=='#ce237f'
                page.locator('.cc-sale-phone summary').click()
                field=page.locator('.cc-sale-phone input')
                expect(field).to_have_value('+51900000001')
                field.fill('+51 900 000 002')
                page.locator('.cc-sale-phone button').click()
                expect(page.locator('.cc-sale-phone summary')).to_contain_text('+51900000002')
                assert phones==['+51900000002']
                def prepare(title,mode):
                    page.get_by_role('button',name=title,exact=True).click()
                    dialog=page.locator('.cc-sale-dialog')
                    dialog.locator('select').select_option('license')
                    dialog.locator('input[name=license]').fill('TEST-EXAMPLE')
                    dialog.locator('input[type=checkbox]').check()
                    assert dialog.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
                    page.screenshot(path=out/('entrega-'+mode+'.jpg'),quality=93)
                    dialog.locator('.cc-sale-submit').click()
                    expect(dialog).to_contain_text('Acceso preparado' if mode=='stock' else 'Credenciales entregadas')
                    if mode=='stock':
                        dialog.locator('summary').click()
                        dialog.get_by_role('button',name='Pausar',exact=True).click()
                        expect(dialog).to_contain_text('Acceso en pausa')
                        dialog.locator('summary').click()
                        dialog.get_by_role('button',name='Reanudar',exact=True).click()
                        expect(dialog).to_contain_text('Acceso listo')
                    page.keyboard.press('Escape')
                prepare('Preparar accesos','stock')
                assert len(queued)==1
                bar.get_by_role('button',name='Mis ventas').click()
                sales=page.locator('.cc-book')
                expect(sales.locator('.cc-book-tag')).to_be_hidden()
                expect(sales.locator('.cc-book-sale').first).to_contain_text('Curso mensual')
                expect(sales.locator('[data-filter=PAID_AWAITING_DELIVERY] b')).to_have_text('1')
                assert sales.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
                page.screenshot(path=out/'ventas-mejoradas.jpg',quality=95)
                sales.locator('[data-filter=FULFILLED]').click()
                expect(sales.locator('.cc-book-sale')).to_contain_text('Plan familiar')
                sales.locator('[data-filter=all]').click()
                saleSearch=page.get_by_label('Buscar en ventas')
                saleSearch.fill('ORD 100003')
                expect(sales.locator('.cc-book-sale')).to_have_count(1)
                sales.locator('.cc-book-finance summary').click()
                expect(sales.locator('.cc-book-totals')).to_contain_text('S/ 5.00')
                prepare('Entregar credenciales','manual')
                assert delivered==['s1']
                expect(sales.locator('.cc-book-sale')).to_contain_text('Credenciales entregadas')
                expect(saleSearch).to_have_value('ORD 100003')
                bar.get_by_role("button",name="Menú").click()
                expect(bar.locator(".cc-control-options button")).to_have_count(5)
                expect(bar.locator(".cc-control-sheet")).not_to_contain_text("Usuarios")
                page.keyboard.press("Escape")
                bar.get_by_text("Mis cuentas", exact=True).click()
            expect(bar.locator('.cc-control-tabs [aria-current="page"]')).to_have_text("Súper resellers" if panel=="admin" else "Mis cuentas")
            expect(bar).not_to_contain_text("Mis publicaciones" if panel=="admin" else "Súper resellers")
            context.close()
        browser.close()
finally:
    server.shutdown()
    server.server_close()

print("PASS Admin 1366px and SuperReseller 390px. Portal waits for server OTP and handles invalid codes and delivery failure.")
