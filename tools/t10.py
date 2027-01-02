import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys
sys.path.insert(0,ROOT + '/tools')
from run import *
S=ROOT + '/shots/'
async def main():
    async with async_playwright() as pw:
        b,pg,errs=await page(pw, 1440, 900)
        await pg.evaluate("document.querySelector('[data-mstart=maieu]').click()"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=S+'a1_editor.png')
        # ghidaje + magnet
        await pg.click('#gridBtn'); await pg.wait_for_timeout(400)
        # trage cireașa aproape de mijloc
        info = await pg.evaluate("""(()=>{const c=ELD.C.f; const o=c.getObjects().find(o=>o.kind!=='legal' && o.kind!=='text'); const r=c.upperCanvasEl.getBoundingClientRect(); const v=c.viewportTransform; const ct=o.getCenterPoint(); return {x:r.left+ct.x*v[0]+v[4], y:r.top+ct.y*v[3]+v[5], W:160, z:v[0], cx:ct.x}})()""")
        print('obj', info)
        x,y=info['x'],info['y']
        await pg.mouse.move(x,y); await pg.mouse.down()
        await pg.mouse.move(x+40, y+5, steps=8)
        # acum spre mijloc + 3 px pe ecran
        await pg.mouse.move(x+3, y+5, steps=8); await pg.wait_for_timeout(100)
        await pg.screenshot(path=S+'a2_snap.png')
        cx = await pg.evaluate("(()=>{const c=ELD.C.f; const o=c.getActiveObject(); return o? o.getCenterPoint().x : null})()")
        print('center while snapped', cx)
        await pg.mouse.up(); await pg.wait_for_timeout(300)
        # verso
        await pg.click('#vchk'); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=S+'a3_verso.png')
        print('sides after verso on (empty)', await pg.evaluate("ELD.S.sides"), await pg.evaluate("document.getElementById('buyInfo').innerText"))
        # adaugă text pe verso
        await pg.click('#rail [data-rt="text"]'); await pg.wait_for_timeout(500)
        btns = await pg.query_selector_all('#ctx button')
        print('ctx buttons', len(btns))
        await pg.evaluate("""(()=>{const b=[...document.querySelectorAll('#ctx button')].find(b=>/Adaugă|Titlu|text/i.test(b.innerText)); b && b.click();})()"""); await pg.wait_for_timeout(1500)
        # prima adăugare pe versoul alb cere acordul, cu diferența de preț (v3.0)
        if await pg.evaluate("document.getElementById('dlg').open"):
            print('acord verso:', (await pg.inner_text('#dlgB')).replace(chr(10), ' | ')[:200]); await pg.click('[data-vqa="ok"]'); await pg.wait_for_timeout(1200)
        print('b objects', await pg.evaluate("ELD.C.b.getObjects().length"), 'sides', await pg.evaluate("ELD.S.sides"))
        await pg.wait_for_timeout(800)
        print('buy', await pg.evaluate("document.getElementById('buyInfo').innerText"))
        await pg.screenshot(path=S+'a4_verso_text.png')
        el = await pg.query_selector('#pLeft'); 
        await pg.evaluate("document.getElementById('pLeft').scrollTop=9999"); await pg.wait_for_timeout(200)
        await el.screenshot(path=S+'a5_left.png')
        # cumpără
        await pg.click('#btnOrder'); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=S+'a6_checkout.png', full_page=True)
        print('ERRS', [e for e in errs if 'fonts.googleapis' not in e][:10])
        await b.close()
asyncio.run(main())
