import asyncio, sys
sys.path.insert(0,'/home/claude/eld/tools')
from run import *
async def main():
    async with async_playwright() as pw:
        b,pg,errs=await page(pw)
        for prod in ['plic','maieu','banana','sac','menajer','folie']:
            await pg.evaluate("location.hash='#alege'"); await pg.wait_for_timeout(400)
            await pg.click(f'[data-start="{prod}"]'); await pg.wait_for_timeout(1300)
            print(prod, await pg.evaluate("ELD.checks.filter(c=>c.l!=='o').map(c=>c.l+':'+c.t)"), await pg.evaluate("document.getElementById('pbox').innerText.split('\\n')[0]"))
            await pg.screenshot(path=f'/home/claude/eld/shots/50_{prod}.png', clip={'x':330,'y':180,'width':720,'height':720})
        print(errs[:5])
        await b.close()
asyncio.run(main())
