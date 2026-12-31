"""Check the production motion layer in an isolated browser with no external requests."""
from pathlib import Path
import mimetypes
import shutil
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://fixture.invalid/'


def intercept(route):
    req = route.request
    path = urlsplit(req.url).path
    if not req.url.startswith(ORIGIN):
        return route.abort()
    if path.startswith('/rest/v1/'):
        reply = {
            'cc_finance_wallet': {'available_pen': 22},
            'cc_recharge_my_requests': {'requests': [], 'notifications': []},
            'cc_portal_my_business_access_v316': {'business_access': [
                dict(service=key, status='ACTIVE', active_until='2099-12-31', funding='VERIFIED_REAL')
                for key in ('STREAM_BULLS', 'COBRA_YA', 'MI_COCHERA', 'MI_ALQUILER')
            ]},
        }.get(path.split('/')[-1], [])
        return route.fulfill(json=reply)
    asset = (ROOT / (path.strip('/') or 'index.html')).resolve()
    if req.method != 'GET' or not asset.is_relative_to(ROOT) or not asset.is_file():
        return route.abort()
    route.fulfill(body=asset.read_bytes(), content_type=mimetypes.guess_type(str(asset))[0])


def open_panel(page):
    page.evaluate("""() => {
      window.CC_V53_SESSION={userId:'demo',root:location.origin,key:'fixture',jwt:'test',displayName:'Demostración'};
      cc166OpenPanel();
    }""")
    expect(page.locator('#cc166-role')).to_contain_text('RESELLER')


def check(browser, width):
    page = browser.new_page(viewport=dict(width=width, height=844), service_workers='block')
    page.route('**/*', intercept)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.goto(ORIGIN, wait_until='domcontentloaded')
    pause = page.locator('.cc-motion-toggle')
    expect(pause).to_have_count(1)
    page.evaluate("CCTheme.set('dark')")
    expect(page.locator('.cc-trail').first).to_be_visible()
    expect(page.locator('.cc-flight')).not_to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    assert page.locator('.cc-sky').evaluate("el=>getComputedStyle(el).pointerEvents==='none'")
    pause.click()
    expect(page.locator('.cc-sky')).to_be_hidden()
    page.reload(wait_until='domcontentloaded')
    expect(pause).to_have_attribute('aria-label', 'Activar animaciones')
    expect(page.locator('.cc-sky')).to_be_hidden()
    pause.click()
    page.evaluate("CCTheme.set('light')")
    expect(page.locator('.cc-flight')).to_be_visible()
    expect(page.locator('.cc-trail').first).to_be_hidden()
    page.emulate_media(reduced_motion='reduce')
    expect(pause).to_be_hidden()
    expect(page.locator('.cc-sky')).to_be_hidden()
    page.emulate_media(reduced_motion='no-preference')
    expect(pause).to_be_visible()
    page.evaluate("""() => {
      window.effectsSeen=[];
      const run=Element.prototype.animate;
      Element.prototype.animate=function(frames,opts){
       if(opts?.id)effectsSeen.push(opts.id);
       return run.call(this,frames,opts);
      };
    }""")
    open_panel(page)
    panel=page.locator('#cc166-panel')
    panel.locator('.cc-metric-link',has_text='Saldo real').click()
    expect(panel.locator('.cc-wallet-overview')).to_be_visible()
    page.wait_for_function("effectsSeen.includes('cc-touch') && effectsSeen.includes('cc-enter')")
    expect(page.locator('.cc-touch-wave')).to_have_count(0)
    panel.locator('.cc401-wallet-tabs').get_by_text('Recarga automática').click()
    field=panel.locator('.cc-pay-form input[name=amount]')
    field.fill('28.50')
    page.wait_for_timeout(800)
    count=page.evaluate("effectsSeen.length")
    page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    page.wait_for_timeout(550)
    assert page.evaluate("effectsSeen.length")==count
    expect(field).to_have_value('28.50')
    expect(field).to_be_focused()
    page.emulate_media(reduced_motion='reduce')
    panel.locator('.cc-pay-choices button').nth(2).click()
    expect(field).to_have_value('20')
    assert page.evaluate("effectsSeen.length")==count
    assert not errors, errors
    page.close()
    print('PASS',width,'day/night, pause, touch, keyboard focus, reduced motion and silent refresh')


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
        for width in (390, 320, 1366):
            check(browser,width)
        browser.close()
