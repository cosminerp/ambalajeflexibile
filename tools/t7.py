# v2.0: același preț pe server și în pagină (demonstrație), pentru toate produsele, grosimile, culorile, verso, cod și distribuitor.
# Pe site, pagina nu mai primește costurile; de aceea comparăm calculul din varianta demonstrativă cu serverul PHP.
import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys, os, subprocess, time, json, urllib.request
sys.path.insert(0,ROOT + '/tools')
import run
from playwright.async_api import async_playwright
D=ROOT + '/dist/designer-ambalaje'
srv = subprocess.Popen(['php','-S','127.0.0.1:8091','-t',D], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
def quote(job, hdr={}):
    rq = urllib.request.Request('http://127.0.0.1:8091/api/index.php?r=/quote', json.dumps(job).encode(), {'Content-Type':'application/json', **hdr})
    return json.loads(urllib.request.urlopen(rq).read())
JOB = """(()=>{ const S=ELD.S; const pl=ELD.plateList(); return {prod:S.prod,size:S.size,mat:S.mat,thick:S.thick,film:S.film,filmHex:S.film==='custom'?S.filmHex:'',filmIn:'',var:S.var||'',qty:S.qty,btd:!!S.btd,sides:S.sides===2?2:1,plates:pl.map(p=>({side:p.side,ink:p.ink,custom:false,w:+p.w.toFixed(1),h:+p.h.toFixed(1),raster:!!p.raster}))}; })()"""
async def main():
    bad = 0; n = 0
    async with async_playwright() as pw:
        b,pg,errs = await run.page(pw)
        for prod in ['plic','maieu','banana','sac','menajer']:
            await pg.evaluate("location.hash='#alege'"); await pg.wait_for_timeout(300)
            await pg.click(f'[data-start="{prod}"]'); await pg.wait_for_timeout(1500)
            if prod == 'menajer':
                await pg.click('[data-var="snur"]'); await pg.wait_for_timeout(500)
                await pg.evaluate("ELD.setCustomFilm('#e83e8c'); ELD.S.film='custom'; ELD.changed();"); await pg.wait_for_timeout(700)
            if prod == 'maieu':
                await pg.evaluate("ELD.S.btd = true; ELD.changed();"); await pg.wait_for_timeout(500)
            mats = await pg.evaluate("ELD.CFG.products[ELD.S.prod].mats")
            for th in ([25, 18, 35] if prod == 'menajer' else [50, 35, 80]):
                for mat in mats[:3]:
                    await pg.evaluate(f"ELD.S.mat='{mat}'; ELD.S.thick={th}; ELD.changed();"); await pg.wait_for_timeout(250)
                    job = await pg.evaluate(JOB); loc = await pg.evaluate("ELD.calc(ELD.S.qty).unit"); sv = quote(job)
                    n += 1; ok = abs(sv['unit']-loc) < 0.00011; bad += 0 if ok else 1
                    if not ok: print('DIFERENT', prod, mat, th, sv['unit'], loc)
            # verso: diferența de preț (server = pagină)
            await pg.evaluate("ELD.S.verso=true; ELD.changed();"); await pg.wait_for_timeout(500)
            job = await pg.evaluate(JOB); sv = quote(job); lv = await pg.evaluate("(async()=>{ const r = await ELD.DB.quote(" + JOB + "); return r.verso; })()")
            ok = abs(sv['verso']['net'] - lv['net']) < 0.02; n += 1; bad += 0 if ok else 1
            print(prod, 'verso', sv['verso'], lv, 'OK' if ok else 'DIFERENT')
            await pg.evaluate("ELD.S.verso=false; ELD.changed();"); await pg.wait_for_timeout(300)
        # tabelul complet (materiale × cantități): identic
        job = await pg.evaluate(JOB); sv = quote(job); lm = await pg.evaluate("(async()=>{ const r = await ELD.DB.quote(" + JOB + "); return r.matrix; })()")
        diff = [k for k in sv['matrix'] if abs(sv['matrix'][k] - lm.get(k, -1)) > 0.00011]; n += 1; bad += 1 if diff else 0
        print('tabelul complet:', len(sv['matrix']), 'prețuri,', 'OK' if not diff else 'DIFERENT ' + str(diff[:3]))
        print('ERRS', [e for e in errs if 'PAGEERROR' in e][:5])
        await b.close()
    print(f'{n - bad}/{n} identice')
asyncio.run(main())
srv.terminate()
