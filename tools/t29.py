# v3.6: numai randările hiperrealiste ale atelierului (toate cele 8.000, în pachete, în artifact), prima pagină cu randări reale
# (produsele duc la șabloanele lor), fără colecția de sigle desenate, folia cu numele culorii ei (Mentă) și păstrată pe alt produs,
# editorul deschis în fotografie (literele ca în randări, chenarul sub litere), același design pe mai multe mărimi și ambalaje deodată.
import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys, subprocess, tempfile, time, shutil, json
sys.path.insert(0, ROOT + '/tools')
import run as R
from playwright.async_api import async_playwright
S = '/tmp/shots/'
PORT = 8781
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
photo = "() => { const s = document.getElementById('sreal'); return s && !s.hidden && !s.classList.contains('busy') && !!s.querySelector('canvas'); }"
async def main():
    _os.makedirs(S, exist_ok=True)
    subprocess.run(['python3', ROOT + '/tools/build.py', 'artifact'], check=True, capture_output=True)
    site = tempfile.mkdtemp(prefix='eld-t29-'); shutil.copy(ROOT + '/out/artifact.html', site + '/index.html'); _os.makedirs(site + '/assets/foto')
    for d in _os.listdir(ROOT + '/assets'):
        if d != 'foto': _os.symlink(ROOT + '/assets/' + d, site + '/assets/' + d)
    _os.symlink(ROOT + '/out/fp', site + '/assets/fp'); _os.symlink(f'{ROOT}/assets/foto/textures.js', f'{site}/assets/foto/textures.js')
    ix = json.load(open(ROOT + '/out/fp/index.json'))
    ok(sum(len(v) for v in ix['p'].values()) == 8000 and max(len(v) for v in ix['p'].values()) <= 24 and len(ix['p']) <= 450, f"pachetele: {len(ix['p'])} fișiere (artifactul are cel mult 512), 8.000 de randări (și folia), câte cel mult 24")
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=site, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        async with async_playwright() as pw:
            # ---------- prima pagină ----------
            b, pg, errs = await newpage(pw, 1400, 900)
            r = await pg.evaluate("""() => ({prods:[...document.querySelectorAll('#apGrid a.pc')].map(a => [a.dataset.hprod, a.getAttribute('href'), (a.querySelector('img') || {}).naturalWidth || 0]),
              cats:[...document.querySelectorAll('#atGrid .atc')].map(c => [c.querySelector('.atc-n').textContent, !!c.querySelector('img')]), hero:(document.getElementById('ahImg') || {}).naturalWidth || 0})""")
            ok(len(r['prods']) == 8 and all(p[0] and p[1] == '#sabloane' and p[2] >= 600 for p in r['prods']), f"„Ce vrei să personalizezi?”: 8 produse cu randări reale (680 px), duc la șabloane {[p[0] for p in r['prods']]}")
            ok(r['hero'] >= 2000, f"sus: randările reale, același design pe patru ambalaje ({r['hero']} px)")
            ok(r['cats'] and all(c[1] for c in r['cats']) and not any(c[0] == 'Pet shop' for c in r['cats']), f"„Pornește de la un șablon”: {len(r['cats'])} domenii, toate cu randări; fără domenii goale")
            await pg.click('#apGrid a.pc[data-hprod=sac]'); await pg.wait_for_timeout(1800)
            r = await pg.evaluate("() => ({h:location.hash, prod:ELD.GAL.prod, tab:(document.querySelector('#tgTabs [aria-selected=true]') || {}).textContent || ''})")
            ok(r['h'] == '#sabloane' and r['prod'] == 'sac', f"clic pe „Saci simpli” → șabloanele sacilor ({r})")
            # ---------- galeria: doar randări, fără sigle desenate ----------
            cnt = await pg.evaluate("() => Object.fromEntries(['plic','maieu','banana','sac','menajer','snur','folie','coltar'].map(p => [p, [ELD.tplList(p).length, ELD.tplList(p).filter(e => e.src !== 'm').length]]))")
            ok(all(v[1] == 0 for v in cnt.values()) and cnt['plic'][0] == 1000 and cnt['folie'][0] == 1000, f"fără sigle desenate; câte șabloane: {cnt}")
            ok(await pg.evaluate("!document.querySelector('[data-gsrc]')"), 'fără filtrul „Tipul” (un singur fel de șabloane)')
            await pg.click('#tgTabs [data-gprod=folie]'); await pg.wait_for_timeout(400)
            await pg.wait_for_function("() => document.querySelectorAll('#tgGrid img.tci:not(.live)').length >= 8", timeout=30000)
            r = await pg.evaluate("() => ({prod:ELD.GAL.prod, img:document.querySelectorAll('#tgGrid img.tci:not(.live)').length, live:document.querySelectorAll('#tgGrid img.tci.live, #tgGrid [data-live]').length, rows:[...document.querySelectorAll('#tgGrid .tc small')].slice(0, 10).map(x => x.textContent)})")
            ok(r['img'] >= 8 and r['live'] == 0, f"folia la rolă: randări ale atelierului din pachete ({r['prod']}, {r['img']} poze, {r['live']} desenate)")
            ok(len(set(r['rows'][:5])) == 1, f"„Recomandate”: câte 5 din același domeniu, pe rând ({r['rows'][:6]})")
            await b.close()
            # ---------- v3.6.1: previzualizarea nu rămâne deschisă peste alt ecran (Înapoi, linkuri) ----------
            b, pg, errs = await newpage(pw, 1400, 900, hsh='#sablon-A2-SM-0151')
            r = await pg.evaluate("() => [document.getElementById('dlg').open, document.getElementById('dlgT').textContent, [...document.querySelectorAll('.tpv-f div')].map(d => d.innerText.replace(/\\s+/g, ' ')).join(' | ')]")
            ok(r[0] and r[1] == 'Moara Ilincăi' and 'Folia Negru' in r[2], f"linkul direct deschide șablonul, cu folia lui ({r[1]}: {r[2][:60]})")
            await pg.evaluate("location.hash = '#alege'"); await pg.wait_for_timeout(500)
            r = await pg.evaluate("() => [document.getElementById('dlg').open, ELD.VIEW_NOW || document.querySelector('.eld').dataset.view]")
            ok(r == [False, 'alege'], f"prima pagină închide previzualizarea rămasă deschisă ({r})")
            await pg.go_back(); await pg.wait_for_timeout(900)
            r = await pg.evaluate("() => [document.getElementById('dlg').open, document.getElementById('dlgT').textContent]")
            ok(r == [True, 'Moara Ilincăi'], f"Înapoi redeschide șablonul din link ({r})")
            await b.close()
            # ---------- folia: Mentă, și pe alt produs ----------
            b, pg, errs = await newpage(pw, 1400, 900, hsh='#sablon-A2-SM-0101')
            r = await pg.evaluate("() => [...document.querySelectorAll('.tpv-f div')].map(d => d.innerText.replace(/\\s+/g, ' ')).join(' | ')")
            ok('Folia Mentă' in r and 'la comandă' not in r, f"previzualizarea: folia se numește după culoare ({r})")
            await pg.wait_for_function("() => [...document.querySelectorAll('.tpk-i')].filter(x => x.querySelector('canvas')).length >= 3", timeout=40000)
            ok(True, '„Același design pe celelalte ambalaje”: fotografii randate, nu desene')
            await pg.click('.tpv-go'); await pg.wait_for_timeout(800)
            t0 = time.time(); await pg.wait_for_function(photo, timeout=40000)
            r = await pg.evaluate("() => ({cls:document.getElementById('stage').classList.contains('photo'), seg:document.querySelector('#realSeg [data-realv=\"1\"]').getAttribute('aria-pressed'), film:ELD.S.film, hex:ELD.S.filmHex, lbl:(document.querySelector('.filmr b') || {}).textContent, w:document.querySelector('#sreal canvas').width})")
            ok(r['cls'] and r['seg'] == 'true', f"editorul se deschide în fotografie ({time.time() - t0:.1f} s, {r['w']} px)")
            ok(r['film'] == 'custom' and r['hex'] == '#a5dfcf' and r['lbl'] == 'Folie mentă', f"folia din șablon, cu numele ei: {r['lbl']} ({r['hex']})")
            await pg.screenshot(path=S + 't29_editor_foto.png')
            await pg.fill('#tmBrand', 'Brutăria Ana'); await pg.wait_for_timeout(600)
            await pg.wait_for_function("() => (document.querySelector('#sreal canvas') || {getAttribute:() => ''}).getAttribute('aria-label').includes('Brutăria Ana')", timeout=40000)
            ok(True, 'numele scris în pas apare pe fotografie')
            # literele: în contururi, ca în randări; chenarul textului sub litere
            r = await pg.evaluate("""async () => { const m = Ambalab2.model(1, 100), s = ELD.abOutline(Ambalab2.svg(m, 0, 'piece', false));
              await ELD.outlineTexts(); let d = ''; try{ d = ELD.designSvg('f'); } finally { ELD.clearOutlines(); }
              const st = ELD.C.f.getObjects().filter(o => o.type === 'i-text' && o.paintFirst === 'stroke' && o.strokeWidth > 0).length;
              return {text:(s.match(/<text\\b/g) || []).length, paths:(s.match(/<path\\b/g) || []).length, dtext:(d.match(/<text\\b/g) || []).length, fillNone:(d.match(/fill: none/g) || []).length, st}; }""")
            ok(r['text'] == 0 and r['paths'] > 10, f"desenul pentru fotografie: literele în contururi, fără fonturi ({r['paths']} contururi)")
            ok(r['dtext'] == 0 and r['fillNone'] >= r['st'], f"textele din editor în contururi, chenarul desenat sub litere ({r['st']} texte cu chenar)")
            # alt produs: folia rămâne mentă
            await pg.click('[data-realv="0"] >> nth=0'); await pg.wait_for_timeout(500)
            ok(await pg.evaluate("!document.getElementById('stage').classList.contains('photo')"), '„Desen”: planșa pe care muți elementele')
            await pg.click('#pLeft [data-prod=plic]'); await pg.wait_for_timeout(1500)
            r = await pg.evaluate("() => [ELD.S.prod, ELD.S.film, ELD.S.filmHex]")
            ok(r == ['plic', 'custom', '#a5dfcf'], f"pe plic, folia rămâne mentă, nu albă ({r})")
            await pg.click('#pLeft [data-prod=maieu]'); await pg.wait_for_timeout(1500)
            # ---------- același design pe mai multe ambalaje ----------
            size0 = await pg.evaluate("ELD.S.size")
            await pg.click('#pLeft [data-setopen]'); await pg.wait_for_function("document.getElementById('dlg').open", timeout=10000); await pg.wait_for_timeout(600)
            r = await pg.evaluate("() => ({secs:document.querySelectorAll('.sx-s').length, off:[...document.querySelectorAll('.sx-s.off h4')].map(h => h.textContent), why:(document.querySelector('.sx-s.off small') || {}).textContent || ''})")
            ok(r['secs'] >= 7 and 'Sac menajer simplu' in r['off'] and 'culoare' in r['why'], f"fereastra: {r['secs']} ambalaje; cele care nu pot lua 4 culori sunt oprite, cu motivul ({r['off']})")
            z = await pg.evaluate("[...document.querySelectorAll('[data-sxk^=\"maieu|\"]')].map(b => b.dataset.sxk)")
            extra = [k for k in z if k != f'maieu|{size0}'][:2]
            for k in extra: await pg.click(f'[data-sxk="{k}"]')
            await pg.click('[data-sxk="coltar|1"]'); await pg.wait_for_timeout(2500)
            r = await pg.evaluate("() => ({btn:document.getElementById('sxGo').innerText, t:document.getElementById('sxT').innerText, p:[...document.querySelectorAll('.sx-r.on .sx-p')].map(x => x.textContent)})")
            ok('Adaugă toate 4 în coș' in r['btn'] and 'estimat' in r['t'] and all('lei' in x for x in r['p']), f"3 mărimi de maiou și un colțar, cu prețul estimat ({r['t']})")
            await pg.screenshot(path=S + 't29_set.png')
            await pg.click('#sxGo'); await pg.wait_for_function("document.getElementById('dlg').open && document.getElementById('dlgT').innerText.startsWith('Am adăugat')", timeout=60000); await pg.wait_for_timeout(500)
            cart = await pg.evaluate("ELD.CART.map(c => [c.prod, c.size, c.qty, c.d.S.film, c.d.S.filmHex, c.net > 0])")
            ok(len(cart) == 4 and [c[0] for c in cart] == ['maieu'] * 3 + ['coltar'] and all(c[3] == 'custom' and c[4] == '#a5dfcf' and c[5] for c in cart), f"în coș, deodată: {cart}")
            ok('4 produse' in await pg.inner_text('#dlgT'), await pg.inner_text('#dlgT'))
            r = await pg.evaluate("() => [ELD.S.prod, ELD.S.size, document.getElementById('pName').value]")
            ok(r[0] == 'maieu' and r[1] == size0 and 'Brutăria Ana' in r[2], f"editorul revine exact cum era ({r})")
            ok(not [e for e in errs if 'accounts.google' not in e], f'fără erori în consolă {errs[:3]}')
            await b.close()
            # ---------- telefon: editorul în fotografie ----------
            b, pg, errs = await newpage(pw, 390, 844, mob=True)
            await pg.evaluate("ELD.tplOpen(ELD.tplEntry('m:A2-SB-0004'), {})"); await pg.wait_for_timeout(1200)
            await pg.wait_for_function(photo, timeout=40000)
            r = await pg.evaluate("() => ({sw:document.documentElement.scrollWidth, cw:document.querySelector('#sreal canvas').getBoundingClientRect().width})")
            ok(r['sw'] <= 390 and r['cw'] > 180, f"telefon: fotografia ambalajului în editor, fără derulare laterală ({r})")
            await pg.screenshot(path=S + 't29_telefon.png')
            ok(not [e for e in errs if 'accounts.google' not in e], f'fără erori în consolă {errs[:3]}')
            await b.close()
    finally:
        srv.terminate(); shutil.rmtree(site, ignore_errors=True)
    print(f"\n{sum(res)}/{len(res)} verificări trecute")
    sys.exit(0 if all(res) else 1)
asyncio.run(main())
