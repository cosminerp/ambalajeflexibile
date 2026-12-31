# v2.0: logo-ul își păstrează mărimea la schimbări repetate de produs și dimensiune (înainte se micșora la fiecare schimbare)
import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys
sys.path.insert(0,ROOT + '/tools')
import run
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        b,pg,errs=await run.page(pw)
        await pg.click('[data-start="plic"]'); await pg.wait_for_timeout(1200)
        # un „logo”: o formă mare plus un text, mărite de client pe plic
        await pg.evaluate("""(()=>{ const C=ELD.C.f; C.getObjects().filter(o=>o.kind!=='legal').forEach(o=>C.remove(o));
            const o=ELD.shape('circle', 'negru'); ELD.place(o); const pr=ELD.geo().pr.f; o.scaleToWidth(pr.w*0.8); o.setPositionByOrigin(new fabric.Point(pr.x+pr.w/2, pr.y+pr.h/2),'center','center'); o.setCoords(); C.fire('object:modified',{target:o}); C.requestRenderAll(); window.__o=o; })()""")
        w0 = await pg.evaluate("window.__o.getScaledWidth()")
        print('plic, logo mărit: %.1f mm' % w0)
        seq = ['maieu','banana','sac','menajer','plic','maieu','plic','banana','plic']
        out=[]
        for p in seq:
            await pg.evaluate(f"ELD.setProduct({{prod:'{p}', _from:ELD.S.prod}})"); await pg.wait_for_timeout(250)
            w = await pg.evaluate("window.__o.getScaledWidth()"); pr = await pg.evaluate("ELD.geo().pr.f.w")
            out.append((p, round(w,1), round(pr,1)))
        for r in out: print('  %-8s logo %6.1f mm   zona de tipar %6.1f mm' % r)
        back=[w for p,w,_ in out if p=='plic']
        print('revenit pe plic de 4 ori, aceeași mărime:', all(abs(w-w0)<0.2 for w in back), back)
        # dimensiune: mic -> mare -> înapoi
        await pg.evaluate("ELD.setProduct({size:0})"); await pg.wait_for_timeout(200); ws = await pg.evaluate("window.__o.getScaledWidth()")
        await pg.evaluate("ELD.setProduct({size:ELD.CFG.products.plic.d.size})"); await pg.wait_for_timeout(200); wb = await pg.evaluate("window.__o.getScaledWidth()")
        print('dimensiunea cea mai mică: %.1f, înapoi la dimensiunea inițială: %.1f -> %s' % (ws, wb, 'OK' if abs(wb-w0)<0.2 else 'GREȘIT'))
        # mutat pe produsul mic, apoi înapoi: mărimea revine, poziția urmează mutarea
        await pg.evaluate("ELD.setProduct({prod:'maieu', _from:ELD.S.prod})"); await pg.wait_for_timeout(200)
        await pg.evaluate("(()=>{ const o=window.__o; o.set({top:o.top+10}); o.setCoords(); })()")
        await pg.evaluate("ELD.setProduct({prod:'plic', _from:ELD.S.prod})"); await pg.wait_for_timeout(200)
        print('mutat pe maieu, revenit pe plic: %.1f mm -> %s' % (await pg.evaluate("window.__o.getScaledWidth()"), 'OK' if abs(await pg.evaluate("window.__o.getScaledWidth()")-w0)<0.2 else 'GREȘIT'))
        # mărit de client pe produsul mic devine noua intenție
        await pg.evaluate("ELD.setProduct({prod:'banana', _from:ELD.S.prod})"); await pg.wait_for_timeout(200)
        await pg.evaluate("(()=>{ const o=window.__o; o.scale(o.scaleX*0.5); o.setCoords(); })()"); wh = await pg.evaluate("window.__o.getScaledWidth()")
        await pg.evaluate("ELD.setProduct({prod:'plic', _from:ELD.S.prod})"); await pg.wait_for_timeout(200)
        print('micșorat de client pe banană (%.1f), pe plic rămâne %.1f -> %s' % (wh, await pg.evaluate("window.__o.getScaledWidth()"), 'OK' if abs(await pg.evaluate("window.__o.getScaledWidth()")-wh)<0.2 else 'GREȘIT'))
        print('erori:', [e for e in errs if 'PAGEERROR' in e or 'error' in e][:5])
        await b.close()
asyncio.run(main())
