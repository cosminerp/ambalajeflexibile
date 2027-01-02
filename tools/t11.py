# v1.5: plicul coextrudat (exterior + interior) — preț identic server/client, combinațiile închise refuzate, verso afișat mereu
import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys, os, subprocess, time
sys.path.insert(0,ROOT + '/tools')
import run
from playwright.async_api import async_playwright
D=ROOT + '/dist/designer-ambalaje'
srv = subprocess.Popen(['php','-S','127.0.0.1:8092','-t',D], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
async def route(r):
    u=r.request.url
    if '127.0.0.1:8092' in u: return await r.continue_()
    return await run.route(r)
JOB = """(()=>{ const S=ELD.S; const pl=ELD.plateList(); const j=ELD.jobSpec(); j.plates=pl.map(p=>({side:p.side,ink:p.ink,custom:false,w:+p.w.toFixed(1),h:+p.h.toFixed(1),raster:!!p.raster})); return j; })()"""
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(**run.CHROME,args=['--no-sandbox'])
        pg=await (await b.new_context(viewport={'width':1400,'height':900})).new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('**/*', route)
        await pg.goto('http://127.0.0.1:8092/'); await pg.wait_for_timeout(2000)
        await pg.evaluate("document.querySelector('[data-mstart=plic]').click()"); await pg.wait_for_timeout(1500)
        print('verso pane shown', await pg.evaluate("!document.getElementById('paneB').hidden && document.getElementById('paneB').classList.contains('off')"))
        for mat, out in [('coex','alb'),('coex','rosu'),('coex','negru'),('coex','galben'),('rcoex','albastru'),('coex','custom')]:
            await pg.evaluate(f"ELD.setCustomFilm('#33aa77'); ELD.S.mat='{mat}'; ELD.S.film='{out}'; ELD.S.filmIn='mov'; ELD.changed();"); await pg.wait_for_timeout(700)
            r = await pg.evaluate("async () => { const job = " + JOB + "; const s = await ELD.DB.quote(job); return [job.filmIn, s.unit]; }")
            print(mat, out, r, 'OK' if r[1] > 0 else 'DIFERENT')
        # interiorul trimis de client e ignorat: serverul îl stabilește după exterior
        r = await pg.evaluate("async () => { const job = " + JOB + "; job.mat='coex'; job.film='rosu'; job.filmIn='negru'; const a = await ELD.DB.quote(job); job.filmIn='alb'; const b = await ELD.DB.quote(job); return [a.unit, b.unit]; }")
        print('interior impus de server:', r, 'OK' if r[0] == r[1] else 'DIFERENT')
        print('fără alegere de interior în pagină:', await pg.evaluate("!document.querySelector('[data-filmin]')"))
        # plicul se face doar coextrudat: serverul refuză monostratul, iar pagina nu îl mai oferă
        r = await pg.evaluate("async () => { const job = " + JOB + "; job.mat='ldpe'; try{ await ELD.DB.quote(job); return 'acceptat'; }catch(e){ return e.message; } }")
        print('plic monostrat refuzat de server:', 'coextrudat' in r, '|', await pg.evaluate("ELD.CFG.products.plic.mats.join(',')"))
        r = await pg.evaluate("async () => { const job = " + JOB + "; job.mat='coex'; job.film='albnegru'; job.filmIn=''; const s = await ELD.DB.quote(job); return s.unit > 0; }")
        print('albnegru vechi acceptat:', r)
        # o față odată, miniatura celeilalte, zoom cu săgeți
        await pg.evaluate("location.hash='#alege'"); await pg.wait_for_timeout(500)
        await pg.evaluate("document.querySelector('[data-mstart=maieu]').click()"); await pg.wait_for_timeout(1800)
        print('o față odată:', await pg.evaluate("[document.getElementById('paneF').offsetWidth > 0, document.getElementById('paneB').offsetWidth === 0, !!document.getElementById('miniImg').src]"))
        await pg.click('#zin'); await pg.wait_for_timeout(300)
        z1 = await pg.evaluate("[ELD.VIEW().z/ELD.VIEW().fit, ELD.VIEW().ox, document.getElementById('stage').classList.contains('zoomed')]")
        await pg.click('[data-pan="l"]'); await pg.wait_for_timeout(300)
        z2 = await pg.evaluate("ELD.VIEW().ox")
        await pg.click('[data-pan="c"]'); await pg.wait_for_timeout(300)
        z3 = await pg.evaluate("ELD.VIEW().ox")
        print('zoom:', round(z1[0],2), z1[2], 'stânga mută:', z2 > z1[1], 'centrat din nou:', abs(z3 - z1[1]) < 0.5)
        await pg.click('#mini'); await pg.wait_for_timeout(800)
        print('miniatura comută pe:', await pg.evaluate("ELD.S.side"))
        # bunul de tipar la finalizare: verso nebifat apare gol, marcat
        await pg.click('#btnOrder'); await pg.wait_for_timeout(4000)
        print('bun de tipar:', await pg.evaluate("[location.hash, (document.getElementById('batImg')||{}).src?.slice(0,15), !!document.getElementById('sigPad')]"))
        await pg.click('#crSend'); await pg.wait_for_timeout(500)
        print('fără semnătură:', await pg.evaluate("document.getElementById('crErr').textContent"))
        print('ERRS', errs[:5])
        await b.close()
asyncio.run(main())
srv.terminate()
