# v3.0: rezoluția raster la 300 dpi pe valoarea exactă și pe ambele axe; clișeele fotografiei se fac din original,
# iar previzualizarea de 520 px rămâne doar pentru afișare.
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from run import *
R = []
def check(name, cond, extra=''): R.append(bool(cond)); print(('✓ ' if cond else '✗ GREȘIT ') + name + (f'  ({extra})' if extra else ''))
async def main():
    async with async_playwright() as pw:
        b, pg, errs = await page(pw, 1440, 900, False)
        await pg.evaluate("document.querySelector('[data-mstart=plic]').click()"); await pg.wait_for_timeout(1500)
        # pragul exact: sub 300 (inclusiv 299,9) e roșu, de la 300 e bun; ambele axe contează
        r = await pg.evaluate("""() => [279, 280, 299, 299.9, 300, 300.01].map(d => { const w = 180, px = d*w/25.4; const q = ELD.rasterDpi(px, 4000, w, 50); return [d, q.dpi >= 300 - 1e-9]; })""")
        check('praguri 279/280/299/299,9 respinse, 300 acceptat', [x[1] for x in r] == [False, False, False, False, True, True], str(r))
        q = await pg.evaluate("() => { const q = ELD.rasterDpi(4000, 500, 180, 50); return [Math.round(q.dx), Math.round(q.dy), q.dpi >= 300]; }")
        check('înălțimea insuficientă blochează chiar cu lățime bună', q[2] is False, str(q))
        mm = await pg.evaluate("() => [ELD.rasterDpi(1200, 1200, 100, 100).maxW, Math.ceil(250/25.4*300)]")
        check('1.200 px → cel mult 101,6 mm; 250 mm → minimum 2.953 px', abs(mm[0] - 101.6) < 1e-9 and mm[1] == 2953, str(mm))
        # fotografie mare: originalul rămâne sursa clișeelor
        await pg.evaluate("""() => { const c = document.createElement('canvas'); c.width = 3200; c.height = 1024; const x = c.getContext('2d');
            const g = x.createLinearGradient(0, 0, 3200, 0); g.addColorStop(0, '#e30613'); g.addColorStop(.5, '#ffd500'); g.addColorStop(1, '#0069b4'); x.fillStyle = g; x.fillRect(0, 0, 3200, 1024);
            c.toBlob(bl => { const dt = new DataTransfer(); dt.items.add(new File([bl], 'foto.png', {type:'image/png'})); const i = document.querySelector('#fileIn'); i.files = dt.files; i.dispatchEvent(new Event('change', {bubbles:true})); }); }""")
        await pg.wait_for_selector('#dlgB .qual'); await pg.click('[data-um="cmyk"]'); await pg.wait_for_selector('#upOut .plates'); await pg.wait_for_timeout(500)
        await pg.click('#upAdd'); await pg.wait_for_timeout(1500)
        r = await pg.evaluate("""async () => { const o = ELD.C.f.getActiveObject(); await ELD.prodPhotoSeps(); const p = o._prod || [];
            const dims = await Promise.all(p.map(s => new Promise(ok => { const i = new Image(); i.onload = () => ok([s.ink, i.naturalWidth, i.naturalHeight]); i.src = s.url; })));
            const prev = o.width; ELD.clearProdSeps(); return {prev, dims, q:ELD.photoDpi(o).dpi, ck:document.querySelector('#ckline').innerText}; }""")
        check('previzualizarea rămâne mică (520 px)', r['prev'] <= 520, str(r['prev']))
        check('clișeele foto au rezoluția originalului (3.200 × 1.024 px)', r['dims'] and all(d[1] == 3200 and d[2] == 1024 for d in r['dims']), str(r['dims']))
        check('verdictul folosește originalul (peste 300 dpi, „Gata de tipar”)', r['q'] >= 300 and 'Gata de tipar' in r['ck'], f"{r['q']:.1f} dpi, {r['ck']}")
        # mărită peste limită: blocant, cu propunerea „Redu la … mm”
        await pg.evaluate("() => { const o = ELD.C.f.getActiveObject(); o.scaleX *= 1.6; o.scaleY *= 1.6; o.setCoords(); ELD.C.f.fire('object:modified', {target:o}); ELD.C.f.requestRenderAll(); }")
        await pg.wait_for_timeout(900)
        st = await pg.evaluate("() => ({ck:document.querySelector('#ckline').innerText, dis:document.querySelector('#btnOrder').disabled, fit:!!document.getElementById('oFitDpi')})")
        check('peste mărimea permisă: verificare roșie și comanda blocată', 'de rezolvat' in st['ck'] and st['dis'], str(st))
        await pg.click('#oFitDpi'); await pg.wait_for_timeout(900)
        st = await pg.evaluate("() => ({ck:document.querySelector('#ckline').innerText, w:ELD.C.f.getActiveObject().getScaledWidth()})")
        check('„Redu la … mm” readuce la 300 dpi', 'Gata de tipar' in st['ck'] or 'atenționare' in st['ck'], str(st))
        print('erori pagină:', [e for e in errs if 'PAGEERROR' in e][:3]); await b.close()
    print(f'\n{sum(R)}/{len(R)} verificări trecute'); sys.exit(0 if all(R) else 1)
asyncio.run(main())
