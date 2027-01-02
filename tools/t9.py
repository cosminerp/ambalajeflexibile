import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys
sys.path.insert(0,ROOT + '/tools')
from run import *
S=ROOT + '/shots/'
async def main():
    async with async_playwright() as pw:
        b,pg,errs=await page(pw)
        for prod,size,btd in [('maieu',3,True),('banana',3,False),('plic',0,True)]:
            await pg.evaluate("location.hash='#alege'"); await pg.wait_for_timeout(300)
            await pg.evaluate(f"document.querySelector('[data-mstart={prod}]').click()"); await pg.wait_for_timeout(1200)
            await pg.select_option('#selSize', str(size)); await pg.wait_for_timeout(500)
            if btd: await pg.check('#btdChk'); await pg.wait_for_timeout(1300)
            c = await pg.evaluate("(async()=>{const c=await ELD.renderMock({prod:ELD.S.prod,size:ELD.S.size,film:ELD.S.film,view:'f',objs:{f:ELD.sideObjs('f'),b:[]},px:1400,pw:1200,dims:false});return c.toDataURL('image/png')})()")
            import base64; open(S+f'cz_{prod}.png','wb').write(base64.b64decode(c.split(',')[1]))
        print('ERRS', errs[:10])
        await b.close()
asyncio.run(main())
