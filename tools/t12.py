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
        await pg.evaluate("document.querySelector('[data-mstart=plic]').click()"); await pg.wait_for_timeout(1200)
        # un „logo”: o formă mare plus un text, mărite de client pe plic
        await pg.evaluate("""(()=>{ const C=ELD.C.f; C.getObjects().filter(o=>o.kind!=='legal').forEach(o=>C.remove(o));
            const o=ELD.shape('circle', 'negru'); ELD.place(o); const pr=ELD.geo().pr.f; o.scaleToWidth(pr.w*0.8); o.setPositionByOrigin(new fabric.Point(pr.x+pr.w/2, pr.y+pr.h/2),'center','center'); o.setCoords(); C.fire('object:modified',{target:o}); C.requestRenderAll(); window.__o=o; })()""")
        w0 = await pg.evaluate("window.__o.getScaledWidth()"); pr0 = await pg.evaluate("ELD.geo().pr.f")
        print('plic, logo mărit: %.1f mm' % w0)
        seq = ['maieu','banana','sac','menajer','snur','plic','maieu','plic','banana','plic']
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
        # micșorat de client pe banană devine noua intenție; v3.1: pe alt produs se scalează proporțional cu zona de tipar
        # (aceleași margini în procente), iar înapoi pe banană revine exact la mărimea aleasă de client
        await pg.evaluate("ELD.setProduct({prod:'banana', _from:ELD.S.prod})"); await pg.wait_for_timeout(200)
        await pg.evaluate("(()=>{ const o=window.__o; o.scale(o.scaleX*0.5); o.setCoords(); })()"); wh = await pg.evaluate("window.__o.getScaledWidth()")
        pb = await pg.evaluate("ELD.geo().pr.f")
        await pg.evaluate("ELD.setProduct({prod:'plic', _from:ELD.S.prod})"); await pg.wait_for_timeout(200)
        # intenția rămâne legată de zona în care a fost gândit designul (plicul de la început): scara = min(lățime, înălțime)
        pp = await pg.evaluate("ELD.geo().pr.f"); wp = await pg.evaluate("window.__o.getScaledWidth()")
        sc = lambda z: min(z['w']/pr0['w'], z['h']/pr0['h']); exp = wh*sc(pp)/sc(pb)
        print('micșorat de client pe banană (%.1f), pe plic proporțional %.1f (așteptat %.1f) -> %s' % (wh, wp, exp, 'OK' if abs(wp-exp)<0.3 else 'GREȘIT'))
        await pg.evaluate("ELD.setProduct({prod:'banana', _from:ELD.S.prod})"); await pg.wait_for_timeout(200); wb2 = await pg.evaluate("window.__o.getScaledWidth()")
        print('înapoi pe banană: %.1f -> %s' % (wb2, 'OK' if abs(wb2-wh)<0.2 else 'GREȘIT'))
        # mutat pe un produs mai mare: sigla crește proporțional (aceleași margini în procente)
        await pg.evaluate("ELD.setProduct({prod:'sac', _from:ELD.S.prod})"); await pg.wait_for_timeout(200)
        ps = await pg.evaluate("ELD.geo().pr.f"); ws2 = await pg.evaluate("window.__o.getScaledWidth()"); exp2 = wh*sc(ps)/sc(pb)
        print('pe sac (zonă mai mare sau egală): %.1f (așteptat %.1f) -> %s' % (ws2, exp2, 'OK' if abs(ws2-exp2)<0.3 else 'GREȘIT'))
        print('erori:', [e for e in errs if 'PAGEERROR' in e or 'error' in e][:5])
        await b.close()
asyncio.run(main())
