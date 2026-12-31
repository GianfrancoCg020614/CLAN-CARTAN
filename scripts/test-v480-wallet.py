"""Exercise the actual recharge UI in Chromium with local assets and a fake RPC boundary."""
from pathlib import Path
from urllib.parse import urlsplit
import mimetypes
import shutil

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PAGE = """<!doctype html><html lang="es" data-cc-theme="dark">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/styles/platform.css">
<link rel="stylesheet" href="/styles/v166-portal-roles.css">
<link rel="stylesheet" href="/styles/v177-panel-unico.css">
<link rel="stylesheet" href="/styles/v321-recharges.css">
<link rel="stylesheet" href="/styles/motion.css">
<style>body{margin:0;font:16px system-ui;color:white;background:#090f1d}
#cc166-panel{position:static!important;display:block!important;width:100%!important}
#cc166-content{display:block!important;box-sizing:border-box;padding:10px}</style>
<body><div id="cc166-panel"><main id="cc166-content"></main></div>
<script src="/scripts/v321-recharges.js"></script></body></html>"""
BOOT = """()=>{
 window.CC_V53_SESSION={userId:'tester',jwt:'fixture'};
 window.state={rows:[],events:[],writes:[],credits:0,down:false,redirects:0};
 window.cc326Wallet={refresh:async()=>{state.credits++}};
 const ctx={uid:'tester',jwt:'fixture',admin:true,openRecharge:()=>state.redirects++,api:async(path,method,p)=>{
  if(path==='rpc/cc_recharge_my_requests'){
   if(state.down)throw Error('offline');
   return {requests:structuredClone(state.rows)};
  }
  if(path==='rpc/cc_recharge_admin'&&p.p_action==='overview')return {requests:state.rows,events:state.events};
  state.writes.push(p);
  if(path==='rpc/cc_recharge_create'){
   const row={rec_code:'REC-123456',receiver:p.p_receiver,status:'PENDING',origin:'TOPUP',
    requested_pen:p.p_amount_pen,created_at:new Date().toISOString(),expires_at:new Date(Date.now()+900000).toISOString()};
   state.rows=[row];return structuredClone(row);
  }
  if(path==='rpc/cc_recharge_cancel'){state.rows=[];return {cancelled:true};}
  throw Error('Unexpected operation');
 }};
 window.show=tab=>{const host=document.querySelector('main');host.replaceChildren();cc321Render(host,tab,ctx)};
 window.confirm=()=>true;show('automatic');
}"""


def serve(route):
    url = urlsplit(route.request.url)
    assert url.hostname == 'fixture.invalid'
    if url.path == '/':
        return route.fulfill(body=PAGE, content_type='text/html')
    asset = (ROOT / url.path.lstrip('/')).resolve()
    if asset.is_relative_to(ROOT) and asset.is_file():
        return route.fulfill(body=asset.read_bytes(), content_type=mimetypes.guess_type(asset)[0])
    route.abort()


def check(browser, width):
    page = browser.new_page(viewport=dict(width=width, height=826), service_workers='block')
    page.set_default_timeout(4500)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.route('**/*', serve)
    page.goto('https://fixture.invalid/')
    page.evaluate(BOOT)
    btn = lambda name: page.get_by_role('button', name=name, exact=True)
    btn('S/ 20').click()
    expect(page.locator('[name=amount]')).to_have_value('20')
    expect(btn('S/ 20')).to_have_attribute('aria-pressed', 'true')
    page.evaluate("const f=document.querySelector('form'); f.requestSubmit(); f.requestSubmit()")
    expect(page.locator('dialog time')).to_contain_text('Tiempo restante')
    assert page.evaluate('state.writes.length===1 && state.writes[0].p_receiver==="LEMON_DALE"')
    page.keyboard.press('Escape')
    progress = page.locator('.cc321-payment-progress')
    expect(progress).to_be_visible()
    page.evaluate("show('manual')")
    expect(btn('Ver solicitud pendiente')).to_be_visible()
    expect(page.locator('form')).to_be_hidden()
    page.evaluate("show('automatic')")
    btn('Ver QR de esta REC').click()
    page.evaluate("state.rows[0].expires_at=new Date(Date.now()+800).toISOString();document.dispatchEvent(new Event('visibilitychange'))")
    expect(page.locator('dialog')).to_have_count(0)
    expect(progress).to_contain_text('Plazo de pago vencido')
    expect(btn('Ver QR de esta REC')).to_have_count(0)
    expect(page.locator('form')).to_be_hidden()
    page.evaluate("state.rows[0].status='CREDITED'")
    btn('Actualizar estado').click()
    expect(progress).to_contain_text('Recarga acreditada')
    btn('Actualizar estado').click()
    expect(btn('Ver movimientos')).to_have_count(1)
    assert page.evaluate('state.credits===1 && state.writes.length===1 && state.redirects===0')
    btn('Nueva recarga').click()
    page.evaluate("state.down=true;show('manual')")
    expect(btn('Solicitar recarga manual')).to_be_disabled()
    page.evaluate('state.down=false')
    btn('Actualizar estado').click()
    btn('S/ 50').click()
    btn('Solicitar recarga manual').click()
    expect(page.locator('dialog a')).to_have_attribute('target','_blank')
    assert 'REC-123456' in page.locator('dialog a').get_attribute('href')
    assert page.evaluate('state.writes[1].p_receiver==="MANUAL_BANK" && state.writes[1].p_amount_pen===50')
    expect(page.locator('dialog img')).to_have_count(0)
    page.keyboard.press('Escape')
    btn('No pagué · Cancelar solicitud').click()
    expect(btn('Solicitar recarga manual')).to_be_enabled()
    page.evaluate("""()=>{
      state.rows=[{status:'CREDITED',provider_reference:'op-12345678',rec_code:'REC-111111'},
        {status:'PENDING',requested_pen:50,receiver:'LEMON_DALE',rec_code:'REC-222222'}];
      const e={sender_authenticated:true,status:'UNIDENTIFIED',currency_hint:'PEN',amount_hint:20,provider_hint:'LEMON'};
      state.events=[{...e,id:'1',transaction_hint:'OP12345678'},{...e,id:'2',transaction_hint:'other98765'},
        {...e,id:'3',status:'LINKED',linked_rec_id:'old',transaction_hint:'private999'}];
      show('recharges')
    }""")
    page.locator('.cc-pay-inbox summary').first.click()
    btn('Posibles duplicados (1)').click()
    expect(page.locator('.cc-pay-inbox .cc321-record')).to_have_count(1)
    expect(page.locator('.cc-pay-inbox')).not_to_contain_text('private999')
    page.get_by_text('Revisar comprobación del ingreso', exact=True).click()
    page.locator('[name=tx]').fill('OP_12345678')
    expect(page.locator('.cc321-form .cc-pay-warning')).to_contain_text('ya utilizada')
    page.locator('[name=tx]').fill('other98765')
    page.locator('[name=event]').select_option('2')
    expect(page.locator('.cc321-form .cc-pay-warning')).to_contain_text('importe')
    assert page.evaluate('!document.querySelector("[name=tx]").checkValidity() && state.writes.length===3')
    page.evaluate("state.rows=[];show('automatic')")
    assert page.locator('.cc-pay-mark svg').evaluate("x=>getComputedStyle(x).animationName==='clan-indicate'")
    page.emulate_media(reduced_motion='reduce')
    assert page.locator('.cc-pay-mark svg').evaluate("x=>getComputedStyle(x).animationName==='none'")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    assert not errors, errors
    print('PASS', width, 'requests, duplicates, expiry, recovery, admin filters, motion')
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=['--no-sandbox'])
        for width in (390, 320, 1366):
            check(browser, width)
        browser.close()
