import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys, os, subprocess, time, json, re
sys.path.insert(0,ROOT + '/tools')
from run import MAP, ROOT, fontfile
import run
from playwright.async_api import async_playwright
S=ROOT + '/shots/'
D=ROOT + '/dist/designer-ambalaje'
srv = subprocess.Popen(['php','-S','127.0.0.1:8090','-t',D], stdout=subprocess.DEVNULL, stderr=open('/tmp/php.log','w'))
time.sleep(1)
async def route(r):
    u=r.request.url
    for k,v in MAP.items():
        if k in u: return await r.fulfill(path=os.path.join(ROOT,v),content_type='application/javascript')
    ff=fontfile(u)
    if ff: return await r.fulfill(path=ff, content_type='font/woff')
    if ff == '': return await r.fulfill(status=404, body='')
    if '127.0.0.1:8090' in u: return await r.continue_()
    if 'fonts.g' in u: return await r.fulfill(body='',content_type='text/css')
    return await r.abort()
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(**run.CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':1400,'height':900})
        pg=await ctx.new_page(); errs=[]
        pg.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type in ('error','warning') else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: '+str(e)))
        await pg.route('**/*', route)
        await pg.goto('http://127.0.0.1:8090/'); await pg.wait_for_timeout(2000)
        print('remote', await pg.evaluate('ELD.DB.remote'), await pg.evaluate('ELD.CUR.id'))
        await pg.evaluate("document.querySelector('[data-mstart=maieu]').click()"); await pg.wait_for_timeout(2000)
        print('price', await pg.evaluate("document.getElementById('pbox').innerText.split('\\n').slice(0,2).join(' | ')"))
        await pg.set_input_files('#fileIn',ROOT + '/test/logo.png'); await pg.wait_for_timeout(2500)
        await pg.click('#upAdd'); await pg.wait_for_timeout(1500)
        await pg.check('#btdChk'); await pg.wait_for_timeout(1500)
        print('price2', await pg.evaluate("document.getElementById('pbox').innerText.split('\\n').slice(0,4).join(' | ')"))
        await pg.click('#btnOrder'); await pg.wait_for_timeout(800)
        if await pg.query_selector('[data-vq="skip"]'): print('întrebare verso: da'); await pg.click('[data-vq="skip"]'); await pg.wait_for_timeout(1000)
        for k,v in [('cFirma','Fructe Test SRL'),('cCui','RO123'),('cNume','Ion Pop'),('cTel','0722000000'),('cMail','ion@test.ro'),('cOras','Focșani'),('cAdr','Str. Unirii 1')]:
            await pg.fill('#'+k,v)
        await run.sign(pg); await pg.check('#cTerms'); await pg.check('#cGdpr'); await pg.click('#crSend'); await pg.wait_for_timeout(5000)
        print('hash', await pg.evaluate('location.hash'), await pg.evaluate("document.getElementById('crErr')?.textContent"))
        print('after pay', await pg.evaluate('location.hash'))
        await pg.screenshot(path=S+'61_srv_comanda.png', full_page=True)
        await pg.evaluate("location.hash='#proiecte'"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=S+'62_srv_proiecte.png')
        # admin
        ap=await ctx.new_page(); await ap.route('**/*', route)
        await ap.goto('http://127.0.0.1:8090/admin/'); await ap.fill('input[name=p]', open(ROOT + '/dist/parola-initiala.txt').read().strip()); await ap.click('button')
        await ap.wait_for_timeout(800); await ap.screenshot(path=S+'63_adm_list.png', full_page=True)
        await ap.click('table.list tr:nth-child(2) a'); await ap.wait_for_timeout(800)
        await ap.fill('input[name=ref]','OP 123'); await ap.click('button.b.g'); await ap.wait_for_timeout(1500)
        await ap.screenshot(path=S+'64_adm_order.png', full_page=True)
        print('flash', await ap.evaluate("document.querySelector('.flash')?.textContent"))
        await ap.goto('http://127.0.0.1:8090/admin/?t=preturi'); await ap.wait_for_timeout(500)
        await ap.screenshot(path=S+'65_adm_preturi.png', full_page=True)
        await ap.goto('http://127.0.0.1:8090/admin/?t=setari'); await ap.wait_for_timeout(500)
        await ap.screenshot(path=S+'66_adm_setari.png', full_page=True)
        await pg.reload(); await pg.wait_for_timeout(2000)
        await pg.evaluate("location.hash='#proiecte'"); await pg.wait_for_timeout(1500)
        print('proj status', await pg.evaluate("document.querySelector('#prBody .jc .badge')?.textContent"))
        # security checks
        
        print('ERRS', [e for e in errs][:10])
        await b.close()
asyncio.run(main())
srv.terminate()
