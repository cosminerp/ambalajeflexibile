# capturi de ecran ale interfeței (desktop și telefon) pentru evaluare
import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys
sys.path.insert(0,ROOT + '/tools')
import run
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/shots/ui'
async def main():
    async with async_playwright() as pw:
        for name,(w,h,mob) in {'d':(1440,900,False),'m':(390,844,True)}.items():
            b,pg,errs=await run.page(pw,w,h,mob)
            await pg.screenshot(path=f'{OUT}_{name}_start.png')
            await pg.evaluate("document.querySelector('[data-mstart=plic]').click()"); await pg.wait_for_timeout(1800)
            await pg.screenshot(path=f'{OUT}_{name}_editor.png')
            print(name, [e for e in errs if 'PAGEERROR' in e][:3])
            await b.close()
asyncio.run(main())
