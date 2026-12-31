import asyncio, sys
sys.path.insert(0,'/home/claude/eld/tools')
from run import *
async def main():
    async with async_playwright() as pw:
        b,pg,errs=await page(pw)
        await pg.click('[data-start="plic"]'); await pg.wait_for_timeout(1200)
        await pg.set_input_files('#fileIn','/home/claude/eld/test/logo.png'); await pg.wait_for_timeout(2500)
        for n in ['2','3','4']:
            await pg.select_option('#upN',n); await pg.wait_for_timeout(2000)
            print(n, await pg.evaluate("document.getElementById('upOut').innerText.replace(/\\n/g,' | ')"))
        await b.close()
asyncio.run(main())
