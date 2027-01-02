"""Offline browser tests for the public receipt and OTP-protected admin UI."""
from pathlib import Path
import shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'artifacts'/'book487'
OUT.mkdir(exist_ok=True,parents=True)
ORIGIN='https://test.invalid'
sample=dict(nombre='Persona de prueba',documento='12345678',telefono='900123000',domicilio='Domicilio de ejemplo',
            correo='demo@example.invalid',detalle='<b>Ejemplo</b>',pedido='Revisar',descripcion='Servicio de ejemplo',monto='25,00')
def test(browser,width):
    pg=browser.new_page(viewport={'width':width,'height':900},locale='es-PE',service_workers='block')
    pg.set_default_timeout(6200)
    calls,errors=[],[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.on('dialog',lambda d:d.accept())
    def handle(route):
        req=route.request
        url=urlsplit(req.url)
        if url.path=='/functions/v1/cc-reclamaciones':
            headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type,apikey'}
            if req.method=='OPTIONS':return route.fulfill(status=204,headers=headers)
            calls.append(req.post_data_json)
            if len(calls)==1:return route.fulfill(status=503,json={'error':'offline'},headers=headers)
            return route.fulfill(json=dict(folio=3,fecha='2027-01-02T10:00:00Z',envio='failed',form=sample),headers=headers)
        if url.hostname!='test.invalid':return route.abort()
        if url.path=='/admin-test':return route.fulfill(content_type='text/html',body='<main></main>')
        f=(ROOT/url.path.lstrip('/')).resolve()
        if f.is_dir():f=f/'index.html'
        if ROOT not in f.parents or not f.is_file():return route.abort()
        route.fulfill(path=f)
    pg.route('**/*',handle)
    pg.goto(ORIGIN+'/reclamaciones/')
    q=pg.locator
    pg.evaluate("document.fonts.ready")
    assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth")
    pg.screenshot(path=OUT/f'libro-{width}.jpg',quality=95)
    for key,value in sample.items():q('#claim [name='+key+']').fill(value)
    q('[name=tipo]').select_option('Reclamo')
    q('[name=menor]').select_option('Sí')
    assert not pg.evaluate("document.getElementById('claim').checkValidity()")
    q('[name=menor]').select_option('No')
    assert pg.evaluate("document.getElementById('claim').checkValidity()")
    q('#claim button').click()
    expect(q('#book-status')).to_contain_text('Reintenta')
    expect(q('[name=nombre]')).to_have_value(sample['nombre'])
    q('#claim button').click()
    expect(q('#receipt')).to_be_visible()
    expect(q('#sheet')).to_contain_text('CC-000003')
    expect(q('#sheet')).to_contain_text(sample['detalle'])
    expect(q('#book-status')).to_contain_text('No se confirmó')
    assert len(calls)==2 and calls[0]==calls[1] and calls[0]['form']['representante']==''
    assert len(pg.pdf(format='A4'))>10000
    pg.goto(ORIGIN+'/admin-test')
    pg.goto(ORIGIN+'/reclamaciones/#'+'a'*72)
    expect(q('#recover')).to_be_visible()
    assert '#' not in pg.url
    q('#recover input').fill('12345678')
    q('#recover button').click()
    expect(q('#receipt')).to_be_visible()
    assert calls[-1]['action']=='copy'
    pg.goto(ORIGIN+'/admin-test')
    pg.add_script_tag(path=str(ROOT/'scripts'/'book-487.js'))
    pg.evaluate("""async () => {
     window.CC_V53_SESSION={jwt:'test'};
     window.sent=[];
     await cc487BookAdmin(document.querySelector('main'),async (path,method,body)=>{
        if(path!=='rpc/cc487_book_admin'||method!=='POST')throw Error();
        sent.push(body.p_action);
        if(body.p_action==='list')return sent.includes('answered')?[]:[{folio:3,tipo:'Reclamo',negocio:'CLAN CARTAN',received_at:'2027-01-02T10:00:00Z'}];
        return {folio:3,fecha:'2027-01-02T10:00:00Z',form:{nombre:'Ejemplo'}};
     })
    }""")
    pg.get_by_text('Ver hoja').click()
    q('form input').fill('Referencia de prueba')
    pg.get_by_text('Registrar respuesta enviada').click()
    expect(q('section')).to_contain_text('No hay hojas')
    assert pg.evaluate('sent')==['list','open','answered','list']
    # A failed request never commits a filter, moves a page or unlocks a second write.
    pg.evaluate("""async () => {
     const host=document.querySelector('main');
     host.replaceChildren();
     window.failNext=true;
     window.historyCalls=[];
     await cc487BookAdmin(host,async (path,method,body)=>{
       const {p_action:action,p_data:data}=body;
       historyCalls.push(body);
       if(failNext){window.failNext=false;throw Error('fixture');}
       await new Promise(r=>setTimeout(r,40));
       if(action==='list'){
         const row=folio=>({folio,tipo:'Reclamo',negocio:'Prueba',received_at:'2027-01-02T10:00:00Z'});
         return data.before?[row(1)]:Array.from({length:20},(_,i)=>row(21-i));
       }
       if(action==='answered')window.failNext=true;
       return {folio:data.folio,fecha:'2027-01-02T10:00:00Z',form:{nombre:'Ejemplo'}};
     });
    }""")
    def action(name):return pg.get_by_role('button',name=name,exact=True)
    action('Reintentar').click()
    expect(action('Ver hoja')).to_have_count(20)
    expect(action('Bandeja')).to_have_count(0)
    pg.evaluate('window.failNext=true')
    action('Ver todas').click()
    expect(q('[role=status]')).to_contain_text('No se pudo')
    action('Actualizar').click()
    expect(action('Ver todas')).to_be_visible()
    assert pg.evaluate('historyCalls.at(-1).p_data.status')=='pending'
    action('Ver todas').click()
    expect(action('Solo pendientes')).to_be_visible()
    action('Anteriores').evaluate('b=>{b.click();b.click()}')
    expect(action('Ver hoja')).to_have_count(1)
    assert pg.evaluate('historyCalls.length')==6
    action('Ver hoja').click()
    action('← Volver a la bandeja').click()
    expect(action('Más recientes')).to_be_visible()
    assert pg.evaluate('historyCalls.at(-1).p_data')=={'status':'all','before':2}
    action('Ver hoja').click()
    q('form input').fill('Referencia 2')
    action('Registrar respuesta enviada').click()
    expect(q('section')).to_contain_text('Respuesta registrada.')
    expect(q('form')).to_have_count(0)
    action('Volver a la bandeja').click()
    action('Más recientes').click()
    expect(action('Ver hoja')).to_have_count(20)
    assert pg.evaluate("historyCalls.filter(x=>x.p_action==='answered').length")==1
    assert not errors,errors
    print('PASS',width,'hoja, reintento, PDF, recuperación y bandeja simulada')
    pg.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
        for width in [390,1366,320]:test(browser,width)
        browser.close()
