import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys
sys.path.insert(0,ROOT + '/tools')
from run import *
S=ROOT + '/shots/'
async def main():
    async with async_playwright() as pw:
        b,pg,errs=await page(pw)
        await pg.evaluate("document.querySelector('[data-mstart=plic]').click()"); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=S+'20_plic.png')
        # logo upload
        await pg.set_input_files('#fileIn',ROOT + '/test/logo.png'); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=S+'21_upload.png')
        await pg.click('#upAdd'); await pg.wait_for_timeout(900)
        # btd discount
        await pg.check('#btdChk'); await pg.wait_for_timeout(800)
        await pg.screenshot(path=S+'22_btd.png')
        print('objs', await pg.evaluate("ELD.C.f.getObjects().map(o=>o.kind)"))
        print('checks', await pg.evaluate("ELD.checks.map(c=>c.l+':'+c.t)"))
        print('price', await pg.evaluate("document.getElementById('pbox').innerText.replace(/\\n/g,' | ')"))
        # switch to maieu, compostable
        await pg.click('[data-prod="maieu"]'); await pg.wait_for_timeout(800)
        await pg.select_option('#selMat', 'comp'); await pg.wait_for_timeout(800)
        await pg.screenshot(path=S+'23_maieu_comp.png')
        print('maieu', await pg.evaluate("[ELD.S.mat, ELD.S.thick, ELD.C.f.getObjects().filter(o=>o.kind==='legal').length]"))
        # back side text (tiparul pe verso pornit explicit din comutator: fără întrebarea de preț)
        await pg.click('#vchk'); await pg.wait_for_timeout(600)
        await pg.click('#rail [data-rt="text"]'); await pg.wait_for_timeout(300)
        await pg.click('#ctx [data-addtext="t"]'); await pg.wait_for_timeout(500)
        if await pg.evaluate("document.getElementById('dlg').open"):
            print('întrebarea de preț pentru verso:', await pg.inner_text('#dlgB')); await pg.click('[data-vqa="ok"]'); await pg.wait_for_timeout(700)
        await pg.screenshot(path=S+'24_back_text.png')
        # preview
        await pg.click('#btnPrev'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=S+'25_preview.png', full_page=True)
        # cerere
        await pg.click('#v-preview [data-go="cerere"]'); await pg.wait_for_timeout(800)
        if await pg.query_selector('[data-vq="skip"]'): print('întrebare verso: da'); await pg.click('[data-vq="skip"]'); await pg.wait_for_timeout(1000)
        await pg.screenshot(path=S+'26_cerere.png', full_page=True)
        for k,v in [('cFirma','Test Fructe SRL'),('cCui','RO123'),('cNume','Ion Pop'),('cTel','0722000000'),('cMail','ion@test.ro'),('cOras','Focșani'),('cAdr','Str. Unirii 1')]:
            await pg.fill('#'+k,v)
        await pg.click('#crSend'); await pg.wait_for_timeout(600)
        print('err fără bife:', await pg.evaluate("document.getElementById('crErr')?.textContent"))
        await sign(pg); await pg.check('#cTerms'); await pg.check('#cGdpr')
        if await pg.query_selector('#cSample'): await pg.check('#cSample')
        await pg.click('#crSend'); await pg.wait_for_timeout(3000)
        print('hash', await pg.evaluate('location.hash'), await pg.evaluate("document.getElementById('crErr')?.textContent"))
        await pg.screenshot(path=S+'28_plata.png', full_page=True)
        await pg.click('#plDemo'); await pg.wait_for_timeout(1000)
        await pg.screenshot(path=S+'29_comanda.png', full_page=True)
        await pg.click('#projBtn'); await pg.wait_for_timeout(1000)
        await pg.screenshot(path=S+'30_proiecte.png', full_page=True)
        print('ERRS', errs[:20])
        await b.close()
asyncio.run(main())
