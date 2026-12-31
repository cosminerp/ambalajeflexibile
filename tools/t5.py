import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys
sys.path.insert(0,ROOT + '/tools')
from run import *
S=ROOT + '/shots/'
async def main():
    async with async_playwright() as pw:
        b,pg,errs=await page(pw)
        for prod in sys.argv[1:] or ['plic','maieu','banana','sac','menajer']:
            await pg.evaluate("location.hash='#alege'"); await pg.wait_for_timeout(300)
            await pg.click(f'[data-start="{prod}"]'); await pg.wait_for_timeout(1500)
            st=await pg.query_selector('#stage'); await st.screenshot(path=S+f'e_{prod}.png')
            await pg.evaluate("location.hash='#preview'"); await pg.wait_for_timeout(2500)
            sc=await pg.query_selector('#pvScene'); await sc.screenshot(path=S+f'p_{prod}.png')
            if prod=='plic':
                await pg.click('[data-pvv="b"]'); await pg.wait_for_timeout(1800); await sc.screenshot(path=S+'p_plic_b.png')
                await pg.click('[data-pvv="open"]'); await pg.wait_for_timeout(1800); await sc.screenshot(path=S+'p_plic_open.png')
            print(prod, await pg.evaluate("ELD.checks.filter(c=>c.l!=='o').map(c=>c.t)"))
        print('ERRS', errs[:10])
        await b.close()
asyncio.run(main())
