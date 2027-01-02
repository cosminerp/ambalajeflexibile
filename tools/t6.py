import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys
sys.path.insert(0,ROOT + '/tools')
from run import *
S=ROOT + '/shots/'
async def main():
    async with async_playwright() as pw:
        b,pg,errs=await page(pw)
        for prod,size in [('maieu',3),('plic',0),('banana',3)]:
            await pg.evaluate("location.hash='#alege'"); await pg.wait_for_timeout(300)
            await pg.evaluate(f"document.querySelector('[data-mstart={prod}]').click()"); await pg.wait_for_timeout(1200)
            await pg.select_option('#selSize', str(size)); await pg.wait_for_timeout(600)
            await pg.check('#btdChk'); await pg.wait_for_timeout(1500)
            print(prod, await pg.evaluate("ELD.checks.filter(c=>c.l!=='o').map(c=>c.t)"), await pg.evaluate("document.getElementById('pbox').innerText.split('\\n')[0]"))
            await pg.evaluate("location.hash='#preview'"); await pg.wait_for_timeout(2500)
            sc=await pg.query_selector('#pvScene'); await sc.screenshot(path=S+f'btd_{prod}.png')
        print('ERRS', errs[:10])
        await b.close()
asyncio.run(main())
