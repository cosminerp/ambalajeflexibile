# randări pentru evaluare vizuală: fiecare produs cu o grafică de probă
import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys, base64
sys.path.insert(0,ROOT + '/tools')
import run
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/shots'
async def main():
    async with async_playwright() as pw:
        b,pg,errs=await run.page(pw)
        await pg.evaluate("document.querySelector('[data-mstart=plic]').click()"); await pg.wait_for_timeout(1200)
        for p, film in [('plic','alb'),('plic','negru'),('maieu','alb'),('banana','rosu'),('sac','alb'),('menajer','negru')]:
            await pg.evaluate(f"ELD.setProduct({{prod:'{p}', _from:ELD.S.prod}})"); await pg.wait_for_timeout(300)
            await pg.evaluate(f"(()=>{{ const S=ELD.S; if(ELD.CFG.products[S.prod].films.includes('{film}')) S.film='{film}'; ELD.changed(); }})()")
            await pg.evaluate("""(()=>{ const C=ELD.C.f; C.getObjects().filter(o=>o.kind!=='legal').forEach(o=>C.remove(o)); const pr=ELD.geo().pr.f;
              const o=ELD.shape('circle', ELD.S.film==='negru'?'alb':'rosu'); ELD.place(o); o.scaleToWidth(pr.w*0.42); o.setPositionByOrigin(new fabric.Point(pr.x+pr.w/2, pr.y+pr.h*0.38),'center','center');
              const t=ELD.mkText('ELECTRIC'); ELD.place(t); t.scaleToWidth(pr.w*0.7); t.setPositionByOrigin(new fabric.Point(pr.x+pr.w/2, pr.y+pr.h*0.72),'center','center'); C.requestRenderAll(); })()""")
            await pg.wait_for_timeout(400)
            d = await pg.evaluate("async () => { const S=ELD.S; const c = await ELD.renderMock({prod:S.prod,size:S.size,film:S.film,mat:S.mat,filmIn:S.filmIn,view:'f',objs:{f:ELD.sideObjs('f'),b:ELD.sideObjs('b')},px:760}); return c.toDataURL('image/png'); }")
            open(f'{OUT}/{p}_{film}.png','wb').write(base64.b64decode(d.split(',')[1]))
        print('erori:', [e for e in errs if 'PAGEERROR' in e][:5])
        await b.close()
asyncio.run(main())
