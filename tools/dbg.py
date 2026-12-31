import asyncio, sys
sys.path.insert(0,'/home/claude/eld/tools')
from run import *
async def main():
    async with async_playwright() as pw:
        b,pg,errs=await page(pw)
        await pg.click('[data-start="plic"]'); await pg.wait_for_timeout(1200)
        await pg.click('[data-prod="maieu"]'); await pg.wait_for_timeout(1500)
        print(await pg.evaluate("[ELD.S.prod, [...document.querySelectorAll('#selMat option')].map(o=>o.value+(o.selected?'*':'')).join(','), document.querySelector('#selMat').disabled]"))
        await pg.evaluate("window._n=0; new MutationObserver(()=>window._n++).observe(document.getElementById('pLeft'),{childList:true,subtree:true})")
        await pg.wait_for_timeout(1000)
        print('mut', await pg.evaluate('window._n'))
        await pg.screenshot(path='/home/claude/eld/shots/d1.png')
        print(errs[:10])
        await b.close()
asyncio.run(main())
