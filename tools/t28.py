# v3.5: fotografiile șabloanelor (galerie, prima pagină), previzualizarea realistă la rezoluție mare (în realitate / pe masă / desen,
# același design pe alte ambalaje), ideile de afaceri, șablonul pas cu pas în editor, linkurile directe, titlurile paginilor,
# fotografia designului din editor (Previzualizare → În realitate / Pe masă), „Magazine de bricolaj” în loc de „Construcții”.
# Rulează pe varianta artifact (out/artifact.html + assets/), servită local: pozele și texturile se citesc prin HTTP.
import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys, subprocess, tempfile, time, shutil
sys.path.insert(0, ROOT + '/tools')
import run as R
from playwright.async_api import async_playwright
S = '/tmp/shots/'
PORT = 8779
res = []
def ok(c, m): res.append(bool(c)); print(('OK ' if c else 'GREȘIT ') + m)
async def route(r):
    if r.request.url.startswith(f'http://127.0.0.1:{PORT}/'): return await r.continue_()
    return await R.route(r)
async def newpage(pw, w, h, mob=False, hsh=''):
    b = await pw.chromium.launch(**R.CHROME, args=['--no-sandbox'])
    ctx = await b.new_context(viewport={'width':w, 'height':h}, device_scale_factor=1, is_mobile=mob, has_touch=mob)
    pg = await ctx.new_page(); errs = []
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e)))
    await pg.route('**/*', route)
    await pg.goto(f'http://127.0.0.1:{PORT}/index.html{hsh}'); await pg.wait_for_timeout(2200)
    return b, pg, errs
idle = "() => { const s = document.getElementById('tpvStage'); return s && !s.classList.contains('busy') && !!s.querySelector('canvas'); }"
async def main():
    _os.makedirs(S, exist_ok=True)
    subprocess.run(['python3', ROOT + '/tools/build.py', 'artifact'], check=True, capture_output=True)
    # ca artifactul (v3.6): pozele vin în pachete (assets/fp/, făcute de tools/fotopack.js); din assets/foto doar texturile
    site = tempfile.mkdtemp(prefix='eld-t28-'); shutil.copy(ROOT + '/out/artifact.html', site + '/index.html'); _os.makedirs(site + '/assets/foto')
    for d in _os.listdir(ROOT + '/assets'):
        if d != 'foto': _os.symlink(ROOT + '/assets/' + d, site + '/assets/' + d)
    _os.symlink(ROOT + '/out/fp', site + '/assets/fp')
    _os.symlink(f'{ROOT}/assets/foto/textures.js', f'{site}/assets/foto/textures.js')
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=site, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        async with async_playwright() as pw:
            # ---------- prima pagină: ideile de afaceri ----------
            b, pg, errs = await newpage(pw, 1400, 900)
            await pg.evaluate("document.getElementById('aiGrid').scrollIntoView()")       # v3.6: pozele vin cu pachetul lor, când ajung pe ecran
            await pg.wait_for_function("() => [...document.querySelectorAll('#aiGrid .aic img')].filter(i => /^data:image\\/webp/.test(i.getAttribute('src'))).length >= 11", timeout=30000)
            r = await pg.evaluate("""() => ({n:document.querySelectorAll('#aiGrid .aic').length, tot:ELD.CFG.home.ideas.length, img:[...document.querySelectorAll('#aiGrid .aic img')].filter(i => /^data:image\\/webp/.test(i.getAttribute('src'))).length,
              chips:document.querySelectorAll('#aiTabs .chip').length, title:document.title, cats:[...document.querySelectorAll('#atGrid .atc-n')].map(x => x.textContent),
              constr:document.body.innerText.includes('Construcții'), sel:getComputedStyle(document.querySelector('.ai-sel')).display})""")
            ok(r['n'] == 12 and r['tot'] >= 50 and r['img'] >= 11, f"idei de afaceri: {r['n']} din {r['tot']} pe prima pagină, {r['img']} cu fotografie reală")
            ok(r['chips'] == 10 and r['sel'] == 'none', f"filtrele pe domenii pe calculator ({r['chips']} butoane)")
            ok('Magazine de bricolaj' in r['cats'] and not r['constr'], '„Magazine de bricolaj” în loc de „Construcții”')
            await pg.click('[data-hiall]'); await pg.wait_for_timeout(500)
            n = await pg.evaluate("document.querySelectorAll('#aiGrid .aic').length"); ok(n >= r['tot'] - 1, f'„Arată toate”: {n} afaceri (cele cu șabloane)')
            await pg.click('[data-higrp="5"]'); await pg.wait_for_timeout(400)
            L = await pg.evaluate("[...document.querySelectorAll('#aiGrid .aic-t b')].map(x => x.textContent)"); ok('Magazine de bricolaj' in L and len(L) == 5, f'grupa Bricolaj, casă și grădină: {L}')
            await pg.click('#aiGrid .aic-a >> nth=0'); await pg.wait_for_timeout(1500)
            r = await pg.evaluate("() => ({h:location.hash, cat:ELD.GAL.cat, chip:(document.querySelector('.tg-catc') || {}).textContent || '', title:document.title, fot:document.querySelectorAll('#tgGrid img.tci').length})")
            ok(r['h'] == '#sabloane' and r['cat'] == 'i-bricolaj' and 'Magazine de bricolaj' in r['chip'], f"cardul ideii deschide galeria pe afacerea ei ({r['cat']})")
            ok('magazine de bricolaj' in r['title'].lower(), f"titlul paginii: {r['title']}")
            # ---------- galeria: fotografii, „Cu numele tău” ----------
            await pg.wait_for_function("() => [...document.querySelectorAll('#tgGrid .tcp.ph')].slice(0, 12).every(p => { const i = p.querySelector('img.tci'); return i && i.complete && i.naturalWidth >= 192; })", timeout=30000)
            r = await pg.evaluate("() => ({ph:document.querySelectorAll('#tgGrid .tcp.ph').length, files:document.querySelectorAll('#tgGrid img.tci:not(.live)').length, live:document.querySelectorAll('#tgGrid img.tci.live').length})")
            ok(r['ph'] >= 12 and r['files'] >= 12 and r['live'] == 0, f"galeria arată randările atelierului: {r['ph']} carduri foto ({r['files']} din pachete, {r['live']} desenate pe loc), primele 12 încărcate")
            await pg.click('[data-gview=desen]'); await pg.wait_for_timeout(500)
            r2 = await pg.evaluate("() => ({img:document.querySelectorAll('#tgGrid img.tci').length, svg:document.querySelectorAll('#tgGrid .tcp svg.tps').length})")
            ok(r2['img'] == 0 and r2['svg'] >= 12, 'butonul „Cu numele tău” arată desenele')
            await pg.click('[data-gview=foto]'); await pg.wait_for_timeout(400)
            await pg.fill('#tgName', 'Brutăria Ana'); await pg.wait_for_timeout(900)
            await pg.wait_for_function("() => document.querySelectorAll('#tgGrid img.tci.live').length >= 6", timeout=30000)
            r3 = await pg.evaluate("() => ({view:ELD.GAL.view, live:document.querySelectorAll('#tgGrid img.tci.live').length, cap:[...document.querySelectorAll('#tgGrid .tc')].slice(0, 3).map(b => b.querySelector('.tcm b').textContent)})")
            ok(r3['view'] == 'foto' and r3['live'] >= 6 and r3['cap'] == ['Brutăria Ana'] * 3, f"numele clientului apare pe fotografii, desenate pe loc ({r3['live']} fotografii)")
            await pg.screenshot(path=S + 't28_galerie_nume.png')
            await pg.fill('#tgName', ''); await pg.wait_for_timeout(600)
            # ---------- previzualizarea realistă ----------
            first = await pg.evaluate("async () => { document.querySelector('#tgGrid .tc').click(); for(let k = 0; k < 20 && !document.getElementById('tpvStage'); k++) await new Promise(r => setTimeout(r, 0)); const i = document.querySelector('#tpvStage img.tpv-img'); return i ? i.getAttribute('src') : ''; }")
            ok(first.startswith('data:image/webp'), 'previzualizarea pornește cu randarea atelierului (din pachet)')
            t0 = time.time(); await pg.wait_for_function(idle, timeout=30000)
            sz = await pg.evaluate("() => { const c = document.querySelector('#tpvStage canvas'); return [c.width, c.height, c.getAttribute('aria-label')]; }")
            ok(sz[0] >= 480 and sz[0] == sz[1], f'fotografia mare desenată în {time.time() - t0:.1f} s: {sz[0]}×{sz[1]} px, „{sz[2]}”')
            await pg.screenshot(path=S + 't28_realitate.png')
            await pg.click('[data-tpvmode=masa]'); await pg.wait_for_timeout(150); await pg.wait_for_function(idle, timeout=30000)
            ok(await pg.evaluate("!!document.querySelector('#tpvStage canvas')"), '„Pe masă”: altă fotografie')
            await pg.click('[data-tpvmode=desen]'); await pg.wait_for_timeout(300)
            ok(await pg.evaluate("!!document.querySelector('#tpvStage svg.tps') && !document.querySelector('#tpvStage canvas')"), '„Desenul”: desenul vectorial al ambalajului')
            await pg.click('[data-tpvmode=ctx]'); await pg.wait_for_timeout(150); await pg.wait_for_function(idle, timeout=30000)
            kit = await pg.evaluate("[...document.querySelectorAll('[data-tpvon]')].map(b => b.dataset.tpvon)")
            ok(len(kit) >= 3, f'același design pe celelalte ambalaje: {kit}')
            other = [k for k in kit if k != kit[0]][0]
            await pg.click(f'[data-tpvon={other}]'); await pg.wait_for_timeout(200); await pg.wait_for_function(idle, timeout=30000)
            r4 = await pg.evaluate(f"() => ({{p:document.querySelector('[data-tpvon={other}]').getAttribute('aria-pressed'), lbl:document.querySelector('#tpvStage canvas').getAttribute('aria-label')}})")
            ok(r4['p'] == 'true' and r4['lbl'], f"pe alt produs ({other}): {r4['lbl']}")
            await pg.fill('#tpvName', 'Brutăria Ana'); await pg.wait_for_timeout(700); await pg.wait_for_function(idle, timeout=30000)
            ok('Brutăria Ana' in await pg.evaluate("document.querySelector('#tpvStage canvas').getAttribute('aria-label') + ' ' + document.getElementById('tpvName').value"), 'numele clientului în fotografie')
            # ---------- pas cu pas ----------
            await pg.click('.tpv-go'); await pg.wait_for_timeout(2500)
            r5 = await pg.evaluate("() => ({h:location.hash, t:(document.getElementById('tpsT') || {}).textContent, dots:document.querySelectorAll('.tps-dots button').length, f:document.activeElement && document.activeElement.id, v:(document.getElementById('tmBrand') || {}).value, name:ELD.S.name, prod:ELD.S.prod})")
            ok(r5['h'] == '#editor' and r5['t'] == 'Numele firmei' and r5['dots'] >= 5, f"editorul pornește cu pasul 1 din {r5['dots']}: {r5['t']}")
            ok(r5['f'] == 'tmBrand' and r5['v'] == 'Brutăria Ana' and r5['prod'] == other, f"numele din previzualizare e deja scris, pe produsul ales ({r5['prod']}); cursorul e în câmp")
            await pg.fill('#tmBrand', 'Florăria Mara'); await pg.wait_for_timeout(1300)
            tx = await pg.evaluate("ELD.C.f.getObjects().flatMap(o => o._objects || [o]).filter(o => o.text).map(o => o.text)")
            ok('Florăria Mara' in tx, 'numele se schimbă pe ambalaj pe măsură ce scrie')
            await pg.click('[data-tpsnext]'); await pg.wait_for_timeout(900)
            ok(await pg.evaluate("document.getElementById('tpsT').textContent") == 'Sloganul', 'pasul 2: Sloganul')
            await pg.fill('#tmLine', 'Flori proaspete, zi de zi'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1000)
            tx = await pg.evaluate("ELD.C.f.getObjects().flatMap(o => o._objects || [o]).filter(o => o.text).map(o => o.text)")
            ok('Flori proaspete, zi de zi' in tx and await pg.evaluate("document.getElementById('tpsT').textContent") == 'Ilustrația', 'Enter aplică sloganul și trece la Ilustrația')
            a0 = await pg.evaluate("ELD.S.tpl.f.ov.art ?? -1")
            await pg.click('[data-tpsart][aria-pressed=false] >> nth=1'); await pg.wait_for_timeout(900)
            a1 = await pg.evaluate("ELD.S.tpl.f.ov.art ?? -1"); ok(a1 != a0 and a1 >= 0, f'altă ilustrație, imediat pe ambalaj ({a0} → {a1})')
            await pg.click('[data-tpsnext]'); await pg.wait_for_timeout(800)
            c0 = await pg.evaluate("JSON.stringify(ELD.S.tpl.f.ov.colors || null)")
            await pg.click('[data-tmpal] >> nth=3'); await pg.wait_for_timeout(1000)
            c1 = await pg.evaluate("JSON.stringify(ELD.S.tpl.f.ov.colors || null)"); ok(c1 != c0 and c1 != 'null', 'paleta schimbă culorile pe ambalaj')
            await pg.click('[data-tpsnext]'); await pg.wait_for_timeout(800)
            await pg.click('[data-tpsfont="2"]'); await pg.wait_for_timeout(700); await pg.click('[data-tpslay="1"]'); await pg.wait_for_timeout(900)
            r6 = await pg.evaluate("[ELD.S.tpl.f.ov.font, ELD.S.tpl.f.ov.layout]"); ok(r6 == [2, 1], f'fontul și așezarea ({r6})')
            while await pg.query_selector('[data-tpsnext]'):
                await pg.click('[data-tpsnext]'); await pg.wait_for_timeout(700)
            if await pg.query_selector('[data-tpsfin]'): await pg.click('[data-tpsfin]'); await pg.wait_for_timeout(500)
            ok(await pg.query_selector('.tps.done [data-setopen]') is not None and await pg.query_selector('.tps.done [data-tpsprod]') is not None, 'la final: „Pune-l pe mai multe mărimi și ambalaje”, „Doar acesta”')
            await pg.click('[data-tpsall]'); await pg.wait_for_timeout(500)
            ok(await pg.query_selector('.tmp #tmApply') is not None, '„Toate opțiunile deodată”: formularul întreg')
            await pg.click('[data-tpsstep]'); await pg.wait_for_timeout(400)
            ok(await pg.query_selector('.tps') is not None, 'înapoi la pașii ghidați')
            await pg.screenshot(path=S + 't28_pasi.png')
            await pg.wait_for_timeout(300)
            ok('Florăria Mara' in await pg.evaluate("document.title + ELD.S.name"), f"titlul paginii în editor urmează numele proiectului: {await pg.evaluate('document.title')}")
            # ---------- fotografia designului din editor ----------
            await pg.evaluate("location.hash = '#preview'"); await pg.wait_for_timeout(1200)
            await pg.click('[data-pvv=real]')
            await pg.wait_for_function("() => !!document.querySelector('#pvImg canvas.foto')", timeout=30000)
            w = await pg.evaluate("document.querySelector('#pvImg canvas.foto').width"); ok(w >= 600, f'Previzualizare → În realitate: fotografia designului ({w} px)')
            await pg.click('[data-pvv=masa]'); await pg.wait_for_timeout(300)
            await pg.wait_for_function("() => !!document.querySelector('#pvImg canvas.foto')", timeout=30000); ok(True, 'Previzualizare → Pe masă')
            await pg.screenshot(path=S + 't28_previzualizare.png')
            await pg.evaluate("location.hash = '#sabloane'"); await pg.wait_for_timeout(800)
            await pg.evaluate("(() => { const c = document.querySelector('[data-gclear]'); if(c) c.click(); })()"); await pg.wait_for_timeout(400)   # fără categoria ideii de mai sus
            await pg.click('[data-ggrp="3"]'); await pg.wait_for_timeout(300)
            await pg.wait_for_function("() => document.querySelectorAll('#tgGrid img.tci:not(.live)').length >= 4", timeout=30000)
            ok(True, 'grupa aleasă arată tot randările atelierului, din pachete')
            ok(not [e for e in errs if 'accounts.google' not in e], f'fără erori în consolă {errs[:3]}')
            await b.close()
            # ---------- linkuri directe ----------
            b, pg, errs = await newpage(pw, 1280, 860, hsh='#sablon-A2-SB-0004')
            r = await pg.evaluate("() => ({open:document.getElementById('dlg').open, t:document.getElementById('dlgT').textContent, prod:ELD.GAL.prod})")
            ok(r['open'] and r['t'] == 'Casa cu scule' and r['prod'] == 'banana', f'#sablon-A2-SB-0004 deschide șablonul ({r})')
            await pg.evaluate("document.getElementById('dlg').close(); location.hash = '#idee-florarii'"); await pg.wait_for_timeout(1200)
            r = await pg.evaluate("() => ({cat:ELD.GAL.cat, t:document.title})"); ok(r['cat'] == 'i-florarii' and 'florării' in r['t'], f'#idee-florarii deschide galeria pe afacere ({r})')
            ok(not [e for e in errs if 'accounts.google' not in e], f'fără erori în consolă {errs[:3]}')
            await b.close()
            # ---------- telefon ----------
            b, pg, errs = await newpage(pw, 390, 844, mob=True)
            r = await pg.evaluate("() => ({n:document.querySelectorAll('#aiGrid .aic').length, sel:getComputedStyle(document.querySelector('.ai-sel')).display, chip:getComputedStyle(document.querySelector('#aiTabs .chip')).display, sw:document.documentElement.scrollWidth})")
            ok(r['n'] == 8 and r['sel'] != 'none' and r['chip'] == 'none' and r['sw'] <= 390, f'telefon: 8 idei, filtrul ca listă, fără derulare laterală ({r})')
            await pg.select_option('#aiSel', '1'); await pg.wait_for_timeout(400)
            L = await pg.evaluate("[...document.querySelectorAll('#aiGrid .aic-t b')].map(x => x.textContent)"); ok('Burgerii' in L, f'telefon: filtrul Fast-food ({len(L)} idei)')
            await pg.evaluate("ELD.tplOpen(ELD.tplEntry('m:A2-SB-0004'), {})"); await pg.wait_for_timeout(2600)
            r = await pg.evaluate("() => ({sheet:document.getElementById('edgrid').dataset.sheet, t:(document.getElementById('tpsT') || {}).textContent, st:(document.getElementById('sheetT') || document.querySelector('.sheet-t') || {}).textContent, sw:document.documentElement.scrollWidth})")
            ok(r['sheet'] == 'on' and r['t'] == 'Numele firmei' and r['sw'] <= 390, f'telefon: șablonul deschide foaia cu pasul 1 ({r})')
            await pg.screenshot(path=S + 't28_telefon.png')
            ok(not [e for e in errs if 'accounts.google' not in e], f'fără erori în consolă {errs[:3]}')
            await b.close()
    finally:
        srv.terminate(); shutil.rmtree(site, ignore_errors=True)
    print(f"\n{sum(res)}/{len(res)} verificări trecute")
asyncio.run(main())
