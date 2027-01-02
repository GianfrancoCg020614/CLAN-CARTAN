"""Regression coverage with synthetic loans. Only local assets and in-memory API replies."""
from pathlib import Path
from datetime import datetime,timedelta,timezone
from zoneinfo import ZoneInfo
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright
import shutil,mimetypes

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'artifacts/cobra485'
OUT.mkdir(parents=True,exist_ok=True)
origin='https://fixture.invalid/'
local=datetime.now(ZoneInfo('America/Lima')).date()
def at(n):
    return (local+timedelta(days=n)).isoformat()

def check(browser,width):
    page=browser.new_page(viewport=dict(width=width,height=844 if width<1000 else 900),
        locale='es-PE',timezone_id='America/Lima',service_workers='block')
    page.set_default_timeout(5500)
    errors,requests=[],[]
    single=False
    page.on('pageerror',lambda err:errors.append(str(err)))
    clock=dict(configured=True,timezone='America/Lima',local_date=at(0),verified_at=datetime.now(timezone.utc).isoformat())
    loans=[]
    for j,(name,alias,n,amt,paid) in enumerate([
        ('Mariana Torres','Bodega Central',-5,600,180),('Diego Salas','',0,900,380),
        ('Elena Ríos','',3,1200,0),('Javier Gómez','',15,300,30),
        ('Claudia del Rosario Valverde','',1,850,0),('Marco Ortiz','',10,350,350)],1):
        loans.append(dict(id=str(j),client_id='c'+str(j),client_code='CY-0000'+str(j),
            full_name=name,alias=alias,loan_code='PR-00012'+str(j),currency='PEN' if j!=3 else 'USD',
            balance=str(amt-paid),paid=str(paid),principal=str(amt-50),total_due=str(amt),status='ACTIVE',
            next_due=at(n) if paid!=amt else None,final_due=at(n+30),issued_on=at(-35),months=2,monthly_rate=5,
            installments=[dict(installment_number=1,due_on=at(n),amount=str(amt//2),paid_total=str(min(amt//2,paid))),
                          dict(installment_number=2,due_on=at(n+30),amount=str(amt-amt//2),paid_total=str(max(0,paid-amt//2)))],
            payments=[],extensions=[],corrections=[]))
    receipts={}
    fail_list=False
    def serve(route):
        req=route.request
        if not req.url.startswith(origin):return route.abort()
        path=urlsplit(req.url).path
        if not path.startswith('/rest/v1/'):
            asset=(ROOT/(path.strip('/') or 'index.html')).resolve()
            if req.method!='GET' or not asset.is_relative_to(ROOT) or not asset.is_file():return route.abort()
            return route.fulfill(body=asset.read_bytes(),content_type=mimetypes.guess_type(str(asset))[0])
        key=path.split('/')[-1]
        b=req.post_data_json or {}
        val=[]
        if key=='cy371_access':val=dict(allowed=True,admin=False,expires_at='2099-12-31')
        if key=='cy372_context':val=clock
        if key=='cc_finance_wallet':val=dict(available_pen=85.5)
        if key=='cy372_dashboard':
            val=dict(portfolios=[dict(currency=c,amount=sum(int(l['balance']) for l in loans if l['currency']==c)) for c in ('PEN','USD')],
                     currencies=['PEN','USD'],clients=6,active=5,today=1,tomorrow=1,soon=2,late=1,paid=1,attention=2,**clock)
        if key=='cy372_dashboard' and single:
            val.update(portfolios=[dict(currency='PEN',amount=42400)],currencies=['PEN'])
        if key in ('cy371_list','cy372_agenda'):
            if fail_list:return route.fulfill(status=503,json={'message':'Technical error in fixture'})
            mode=b.get('p_kind','agenda')
            f=b.get('p_bucket',b.get('p_filter'))
            rows=[]
            for l in loans:
                if mode=='clients':
                    if b.get('p_query','').lower() in l['full_name'].lower():rows.append({**l,'id':l['client_id']})
                    continue
                if b.get('p_currency') and l['currency']!=b['p_currency']:continue
                if b.get('p_client') and l['client_id']!=b['p_client']:continue
                due=l['next_due'] or ''
                if f=='all' or dict(active=bool(due),late=bool(due) and due<at(0),today=due==at(0),tomorrow=due==at(1),
                                    soon=at(0)<due<=at(7),paid=not due).get(f,False):
                    rows.append({**l,'due_on':due,'state':{'today':'TODAY','late':'OVERDUE','paid':'PAID'}.get(f,'UPCOMING'),
                                 'amount':str(int(l['installments'][0]['amount'])-int(l['installments'][0]['paid_total']))})
            if mode=='payments':rows=list(receipts.values())
            start=b.get('p_offset',0)
            val=dict(rows=rows[start:start+b['p_limit']],total=len(rows))
        if key=='cy371_loan':val=loans[int(b['p_id'])-1]
        if key=='cy371_client':val={**loans[0],'id':'c1','phone':'+51900000000'}
        if key=='cy371_search':val=[dict(kind='client',full_name='Mariana Torres',id='c1')]
        if key=='cy371_mutate':
            assert b['p_kind']=='payment'
            requests.append(b)
            data=b['p_data']
            rid=b['p_request']
            if rid not in receipts:
                l=loans[int(data['loan_id'])-1]
                amount=int(data['amount'])
                assert 0<amount<=int(l['balance'])
                l['balance']=str(int(l['balance'])-amount)
                l['paid']=str(int(l['paid'])+amount)
                first=l['installments'][0]
                first['paid_total']=str(int(first['paid_total'])+amount)
                receipts[rid]=dict(id=rid,loan_id=l['id'],full_name=l['full_name'],loan_code=l['loan_code'],
                    amount=str(amount),currency=l['currency'],payment_method=data['payment_method'],paid_on=data['paid_on'],
                    phone='+51900000000',internal_receipt=True,current_balance=l['balance'],status='Registrado',
                    registered_at=clock['verified_at'],balance_as_of=clock['verified_at'],**clock)
            if len(requests)==1:return route.abort('failed')
            val=rid
        if key=='cy372_receipt':val=receipts[b['p_payment']]
        route.fulfill(json=val)
    page.route('**/*',serve)
    q=page.locator
    def shot(name):
        page.wait_for_timeout(380)
        page.screenshot(path=OUT/f'{name}-{width}.jpg',quality=93,animations='disabled')
    page.goto(origin,wait_until='domcontentloaded')
    page.wait_for_function("window.cy53 && document.querySelector('#cy53layer.cy371-layer')")
    page.evaluate("""async()=>{CCTheme.set('dark');window.CC_V53_SESSION={root:location.origin,key:'test',jwt:'fixture',userId:'demo',displayName:'Ana Reyes',isReseller:true};await window.cy53.open();}""")
    expect(q('.cy371-table tbody tr')).to_have_count(5)
    nav='.cy371-tabs' if width<=1000 else '.cy371-sidebar'
    def go(tab):
        q(nav+' [data-action="nav:'+tab+'"]').click()
        expect(q('#cy53layer .cy371-layout')).to_have_attribute('data-section',tab)
    def fits():
        assert page.evaluate("""()=>[...document.querySelectorAll('#cy53layer,.cy371-main,.cy371-board,dialog[open],.cy371-dialog-body,.cy371-table-wrap')].every(x=>x.scrollWidth<=x.clientWidth+2)"""),width
    # Verify progress uses the actual amount due, never capital or a guessed value.
    progress=q('.cy485-loans .cy488-progress').first
    expect(progress.locator('.cy371-avatar')).to_be_visible()
    assert progress.evaluate("el=>el.style.getPropertyValue('--covered')")=='30%'
    assert q('.cy488-unit').count()==1 and q('.cy488-unit').first.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    assert q('.cy488-wallet-link').first.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    expect(q('.cy488-wallet-link')).to_contain_text('85.50')
    expect(q('.cy488-filters [aria-pressed=true]')).to_have_count(1)
    assert q('.cy488-filters button').evaluate_all("buttons=>buttons.every(b=>b.scrollWidth<=b.clientWidth+1)")
    shot('cartera')
    fits()
    expect(q('.cy371-table tbody tr').first).to_contain_text('Vencido · 5 días')
    for state,count in [('late',1),('today',1),('soon',2),('paid',1),('active',5)]:
        q('[data-action="loan-filter:'+state+'"]').click()
        expect(q('.cy371-table tbody tr')).to_have_count(count)
        if state=='paid':expect(q('.cy485-pay')).to_have_count(0)
    q('.cy485-order summary').click()
    q('#cy371listCurrency').select_option('USD')
    expect(q('#cy371currency')).to_have_value('USD')
    expect(q('.cy371-table tbody tr')).to_have_count(1)
    q('.cy485-order summary').click()
    q('#cy371listCurrency').select_option('')
    expect(q('#cy371currency')).to_have_value('USD')
    expect(q('.cy371-table tbody tr')).to_have_count(5)
    q('.cy371-table [data-action="payment:1"]').click()
    form=q('dialog[open] form')
    form.locator('[data-fill="120.00"]').click()
    expect(form.locator('output')).to_contain_text('300.00')
    form.locator('[data-fill="420.00"]').click()
    expect(form.locator('output')).to_contain_text('0.00')
    shown=form.locator('.cy485-input-date span')
    original=shown.text_content()
    form.locator('[name=paid_on]').fill(at(-1))
    assert shown.text_content()!=original
    form.locator('[name=paid_on]').fill(at(0))
    expect(shown).to_have_text(original)
    form.locator('[name=amount]').fill('425')
    expect(form.locator('output')).to_have_text('Supera el saldo')
    form.locator('select').select_option('Yape')
    form.locator('[type=checkbox]').check()
    form.locator('[type=submit]').click()
    assert not requests
    form.locator('[name=amount]').fill('100')
    expect(form.locator('output')).to_contain_text('320.00')
    shot('abono')
    fits()
    form.evaluate('(f)=>{f.requestSubmit();f.requestSubmit()}')
    expect(form.locator('[type=submit]')).to_have_text('Reintentar')
    expect(form.locator('[data-fill]').first).to_be_disabled()
    form.locator('[type=submit]').click()
    expect(q('.cy372-receipt')).to_contain_text('320.00')
    assert len(requests)==2 and requests[0]==requests[1] and len(receipts)==1
    shot('comprobante')
    fits()
    with page.expect_download() as x:q('[data-action^="receipt-pdf:"]').click()
    assert x.value.path().read_bytes().startswith(b'%PDF')
    assert q('.cy485-share a').get_attribute('href').startswith('https://wa.me/')
    q('[data-action=next-collection]').click()
    expect(q('#cy371pickClient')).to_be_visible()
    page.keyboard.press('Escape')
    go('due')
    expect(q('.cy372-agenda')).to_contain_text('Diego Salas')
    q('#cy372bucket').select_option('late')
    expect(q('.cy372-agenda')).to_contain_text('Mariana')
    expect(q('.cy372-agenda .cy485-outstanding')).to_contain_text('20.00')
    expect(q('#cy371pages')).to_be_hidden()
    shot('agenda')
    fits()
    q('.cy372-agenda [data-action="payment:1"]').click()
    expect(form.locator('[data-fill="20.00"]')).to_be_visible()
    form.locator('[data-fill="20.00"]').click()
    expect(form.locator('output')).to_contain_text('300.00')
    page.keyboard.press('Escape')
    go('payments')
    expect(q('.cy485-payments')).to_contain_text('Yape')
    shot('cobros')
    fits()
    go('clients')
    expect(q('.cy485-clients')).to_contain_text('Mariana')
    search=q('#cy464-client-search [name=query]')
    search.fill('Borrador')
    page.evaluate("""() => {
        window.keptRow=document.querySelector('.cy485-clients tr');
        window.keptSearch=document.querySelector('#cy464-client-search input');
        keptSearch.setSelectionRange(2,4);
        return cy53.refresh();
    }""")
    assert page.evaluate("keptRow.isConnected && keptSearch===document.activeElement && keptSearch.selectionStart===2 && keptSearch.selectionEnd===4")
    fail_list=True
    page.evaluate("cy53.refresh()")
    expect(q('#cy371content .cy371-empty')).to_have_count(1)
    expect(q('#cy371status')).to_be_empty()
    assert 'Technical error in fixture' not in q('#cy53layer').inner_text()
    fail_list=False
    page.evaluate("cy53.refresh()")
    expect(q('.cy485-clients')).to_contain_text('Mariana')
    expect(search).to_have_value('Borrador')
    search.fill('')
    page.evaluate("CCTheme.set('light')")
    shot('clientes')
    fits()
    if width<=1000:
        q('#cy371pages [data-action=next]').click()
        expect(q('.cy485-clients')).to_contain_text('Marco Ortiz')
        q('#cy371pages [data-action=prev]').click()
    q('[data-action="client-pay:c1"]').click()
    q('dialog[open] [data-action="payment:1"]').click()
    expect(form.locator('output')).to_contain_text('320.00')
    page.keyboard.press('Escape')
    expect(q('#cy371dialogTitle')).to_have_text('Seleccionar préstamo')
    page.keyboard.press('Escape')
    assert len(requests)==2
    q('#cy464-client-search [name=query]').fill('Nada')
    q('#cy464-client-search button').click()
    expect(q('#cy371content')).to_contain_text('Sin coincidencias')
    q('[data-action=clear-client]').click()
    expect(q('.cy485-clients')).to_contain_text('Mariana')
    go('home')
    expect(q('.cy485-loans')).to_contain_text('Mariana')
    shot('dia')
    single=True
    q('.cy371-main [data-action=refresh]').click()
    expect(q('.cy488-due strong')).to_contain_text('42,400.00')
    expect(q('.cy488-unit')).to_have_text('PEN')
    expect(q('.cy488-unit img')).to_have_count(1)
    assert q('.cy488-unit').evaluate("el=>el.offsetHeight<30")
    assert q('.cy488-due strong').evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    page.evaluate("window.cc166OpenWallet=(tab)=>{window.walletTabTest=tab}")
    q('.cy488-wallet-link').click()
    assert page.evaluate('walletTabTest')=='summary'
    assert len(requests)==2 and len(receipts)==1
    assert not errors,errors
    print('PASS',width,'payment, retry, filters, receipt, navigation')
    page.close()


if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
        for width in [390,320,1366,768]:
            check(browser,width)
        browser.close()
