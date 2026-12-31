import asyncio, sys
sys.path.insert(0,'/home/claude/eld/tools')
from run import *
async def main():
    async with async_playwright() as pw:
        b,pg,errs=await page(pw)
        for prod,f in [('plic','logo.png'),('banana','logo.png'),('banana','photo.jpg')]:
            await pg.evaluate("location.hash='#alege'"); await pg.wait_for_timeout(500)
            await pg.click(f'[data-start="{prod}"]'); await pg.wait_for_timeout(1200)
            await pg.set_input_files('#fileIn','/home/claude/eld/test/'+f); await pg.wait_for_timeout(4000)
            print(prod, f, await pg.evaluate("[document.getElementById('upN')?.value, document.querySelector('[data-um][aria-pressed=true]').dataset.um, document.getElementById('upOut').innerText.replace(/\\n/g,' | ').slice(0,200)]"))
            await pg.click('#upCancel')
        print(errs[:5])
        await b.close()
asyncio.run(main())
