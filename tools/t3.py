# v3.0: telefonul are fluxul lui: masa sus, bara de unelte (Produs, Logo, Text, Șabloane, Altele) și prețul jos; produsul și uneltele se deschid în foi de jos
import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys
sys.path.insert(0,ROOT + '/tools')
from run import *
S='/tmp/shots/'
async def main():
    async with async_playwright() as pw:
        b,pg,errs=await page(pw, 390, 844, True)
        hs = lambda: pg.evaluate('document.documentElement.scrollWidth')
        await pg.screenshot(path=S+'m1_start.png'); print('start, lățime pagină', await hs())
        await pg.evaluate("document.querySelector('[data-mstart=maieu]').click()"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=S+'m2_design.png'); print('editor', await hs(), 'fila', await pg.evaluate("document.getElementById('edgrid').dataset.mtab"))
        await pg.click('#mtabs [data-mt="produs"]'); await pg.wait_for_timeout(700)
        await pg.screenshot(path=S+'m3_produs.png'); print('produs vizibil', await pg.evaluate("getComputedStyle(document.getElementById('pLeft')).display !== 'none'"), await hs())
        await pg.evaluate("document.getElementById('pLeft').scrollTop=700"); await pg.wait_for_timeout(300); await pg.screenshot(path=S+'m3b_produs.png')
        await pg.click('#sheetDone'); await pg.wait_for_timeout(500)
        await pg.click('#mtabs [data-rt="sabloane"]'); await pg.wait_for_timeout(1800)
        await pg.screenshot(path=S+'m4_sheet.png'); print('foaia deschisă', await pg.evaluate("document.getElementById('edgrid').dataset.sheet"), await hs())
        await pg.click('#sheetDone'); await pg.wait_for_timeout(400)
        print('foaia închisă', await pg.evaluate("document.getElementById('edgrid').dataset.sheet"))
        await pg.evaluate("(()=>{ const c=ELD.C.f, o=c.getObjects().find(x=>x.kind!=='legal'); c.setActiveObject(o); c.fire('selection:created',{selected:[o]}); c.requestRenderAll(); })()"); await pg.wait_for_timeout(700)
        await pg.screenshot(path=S+'m5_select.png'); print('selecție → foaia cu proprietăți', await pg.evaluate("document.getElementById('edgrid').dataset.sheet"), await pg.evaluate("!!document.getElementById('oSize')"))
        await pg.click('#sheetDone'); await pg.wait_for_timeout(300)
        await pg.evaluate("location.hash='#cerere'"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=S+'m6_cerere.png', full_page=True); print('comandă', await hs())
        print('ERRS', [e for e in errs if 'PAGEERROR' in e][:10])
        await b.close()
asyncio.run(main())
