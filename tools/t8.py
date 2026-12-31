import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys, subprocess, time
sys.path.insert(0,ROOT + '/tools')
import run
from playwright.async_api import async_playwright
D=ROOT + '/dist/designer-ambalaje'
srv = subprocess.Popen(['php','-S','127.0.0.1:8092','-t',D], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
async def route(r):
    if '127.0.0.1:8092' in r.request.url: return await r.continue_()
    return await run.route(r)
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(**run.CHROME,args=['--no-sandbox'])
        ap=await (await b.new_context(viewport={'width':1366,'height':860})).new_page(); errs=[]
        ap.on('pageerror', lambda e: errs.append(str(e))); ap.on('console', lambda m: m.type=='error' and errs.append(m.text))
        await ap.route('**/*', route)
        await ap.goto('http://127.0.0.1:8092/admin/'); await ap.fill('input[name=p]', open(ROOT + '/dist/parola-initiala.txt').read().strip()); await ap.click('button'); await ap.wait_for_timeout(600)
        await ap.goto('http://127.0.0.1:8092/admin/?t=chenar'); await ap.wait_for_timeout(1500)
        await ap.screenshot(path='/tmp/a_chenar.png')
        sw = await ap.evaluate("document.documentElement.scrollWidth - innerWidth"); print('hscroll', sw)
        # drag the logo a bit
        hd = ap.locator('#czPrev .hd').first; bb = await hd.bounding_box()
        await ap.mouse.move(bb['x']+10, bb['y']+10); await ap.mouse.down(); await ap.mouse.move(bb['x']+40, bb['y']+14, steps=5); await ap.mouse.up(); await ap.wait_for_timeout(300)
        await ap.click('[data-w="900"]'); await ap.wait_for_timeout(500)
        await ap.screenshot(path='/tmp/a_chenar900.png')
        await ap.click('button[name=save_cartus]'); await ap.wait_for_timeout(800)
        print('flash', await ap.evaluate("document.querySelector('.flash,.ok,.msg')?.innerText||document.body.innerText.slice(0,200)"))
        # client sees saved cartus
        cp=await (await b.new_context(viewport={'width':1400,'height':900})).new_page(); cp.on('pageerror', lambda e: errs.append(str(e)))
        await cp.route('**/*', route)
        await cp.goto('http://127.0.0.1:8092/'); await cp.wait_for_timeout(1800)
        print('logo x client', await cp.evaluate("ELD.CFG.cartus ? ELD.CFG.cartus.btd.items[0].x : 'n/a'"))
        await ap.click('[data-t="legal"]'); await ap.wait_for_timeout(500); await ap.screenshot(path='/tmp/a_legal.png')
        await ap.goto('http://127.0.0.1:8092/admin/?t=preturi'); await ap.wait_for_timeout(700)
        await ap.screenshot(path='/tmp/a_pret.png', full_page=True)
        print('hscroll pret', await ap.evaluate("document.documentElement.scrollWidth - innerWidth"))
        # reset
        await ap.goto('http://127.0.0.1:8092/admin/?t=chenar'); await ap.wait_for_timeout(600)
        ap.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await ap.click('button[name=reset_cartus]'); await ap.wait_for_timeout(800)
        print('ERRS', errs[:6])
        await b.close()
asyncio.run(main())
srv.terminate()
