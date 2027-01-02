import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys
sys.path.insert(0,ROOT + '/tools')
from run import *
async def main():
    async with async_playwright() as pw:
        b,pg,errs=await page(pw)
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=ROOT + '/out/s1_alege.png', full_page=True)
        print('hash', await pg.evaluate('location.hash'))
        await pg.evaluate("document.querySelector('[data-mstart=banana]').click()"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=ROOT + '/out/s2_editor.png')
        print('objs', await pg.evaluate('ELD.C.f.getObjects().map(o=>o.kind+":"+o.type)'))
        print('price', await pg.evaluate("document.getElementById('pbox')?.innerText.slice(0,300)"))
        await pg.click('[data-start]') if False else None
        print('\n'.join(errs[:30]))
        await b.close()
asyncio.run(main())
