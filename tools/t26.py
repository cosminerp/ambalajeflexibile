# v3.3: galeria de modele (motorul Ambalab2 + cele 600 de sigle), deschiderea în editor, regenerarea, generatorul de siglă,
# colțarele 20–90 µm cu supliment pentru folie subțire
import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys, json
sys.path.insert(0, ROOT + '/tools')
from run import *
S = '/tmp/shots/'
ok = lambda c, m: print(('OK ' if c else 'GREȘIT ') + m)
async def main():
    async with async_playwright() as pw:
        b, pg, errs = await page(pw, 1440, 900)
        # v3.6: colecția de sigle desenate e oprită din oficiu; aici o pornim (ca din administrare) ca să verificăm că merge în continuare
        d0 = await pg.evaluate("['plic','maieu','banana','sac','menajer','snur'].reduce((a, p) => a + ELD.tplList(p).filter(e => e.src === 'c').length, 0)")
        ok(d0 == 0, f'v3.6: din oficiu, fără siglele desenate în galerie ({d0})')
        await pg.evaluate("ELD.CFG.tpl.off = []; for(const k of Object.keys(ELD.TP.c)) if(!ELD.TP.c[k].length) delete ELD.TP.c[k];")
        r = await pg.evaluate("""async () => { const E = ELD, out = {};
          for(const p of ['plic','maieu','banana','sac','menajer','snur','folie','coltar']) out[p] = E.tplMotorList(p).length;
          await Promise.all(['plic','maieu','banana','sac','menajer','snur'].map(p => E.tplConLoad(p)));
          out.con = ['plic','maieu','banana','sac','menajer','snur'].map(p => E.TP.c[p].length);
          out.total = E.tplTotal(); out.menajerMax = Math.max(...E.tplList('menajer').map(e => e.n));
          out.dup = (() => { const s = new Set(); let d = 0; for(const p of ['plic','maieu','banana','sac','menajer','snur','folie','coltar']) for(const e of E.tplList(p)){ if(s.has(e.k)) d++; s.add(e.k); } return d; })();
          return out; }""")
        print('modele', r)
        ok(r['plic'] == 1000 and r['coltar'] == 954 and r['snur'] == 995, 'motorul: 1.000 de modele pe familie, fără dublurile de desen')
        ok(r['con'] == [100]*6, 'cele 600 de sigle se încarcă la cerere, câte 100 pe familie')
        ok(r['dup'] == 0, 'niciun model de două ori în galerie')
        ok(r['menajerMax'] <= 1, 'la sacii menajeri (o culoare) apar doar modelele într-o culoare')
        # pagina galeriei
        await pg.evaluate("location.hash='#modele-banana'"); await pg.wait_for_timeout(1500)
        n = await pg.evaluate("document.querySelectorAll('#tgGrid .tc').length"); ok(n >= 40, f'galeria arată modelele ({n})')
        await pg.click('[data-ggrp="1"]'); await pg.wait_for_timeout(500)
        secs = await pg.evaluate("[...document.querySelectorAll('#tgGrid .tc small')].slice(0, 20).map(x => x.textContent)")
        ok(all(s in ['Restaurante rapide','Shaormerii','Șaorma','Kebab','Burgeri','Pizzerii','Pizza','Cartofi prăjiți','Cartofi','Tacos','Rotiserii','Rotiserie','Sandvișuri','Meniu mixt'] for s in secs) and secs, 'filtrul pe domeniu (Fast-food)')
        await pg.click('[data-gclear]'); await pg.wait_for_timeout(300)
        await pg.click('[data-gn="1"]'); await pg.wait_for_timeout(400)
        ns = await pg.evaluate("[...document.querySelectorAll('#tgGrid .tc')].map(b => ELD.tplEntry(b.dataset.tk)?.n)")
        ok(ns and all(x == 1 for x in ns), 'filtrul pe numărul de culori')
        await pg.click('[data-gclear]'); await pg.wait_for_timeout(400)
        await pg.fill('#tgName', 'Brutăria Ana'); await pg.wait_for_timeout(700)
        nm = await pg.evaluate("[...document.querySelectorAll('#tgGrid .tc[data-tk^=\"m:\"] .tcm b')].slice(0,3).map(x => x.textContent)")
        ok(nm and all(x == 'Brutăria Ana' for x in nm), 'numele clientului apare pe modelele ilustrate')
        await pg.screenshot(path=S + 't26_galerie.png')
        # previzualizare și editare
        await pg.click('#tgGrid .tc[data-tk^="m:"]'); await pg.wait_for_timeout(700)
        ok(await pg.evaluate("!!document.querySelector('dialog[open] #tpvStage svg')"), 'previzualizarea modelului')
        await pg.click('[data-tedit]'); await pg.wait_for_timeout(2600)
        st = await pg.evaluate("""() => { const E = ELD, o = E.C.f.getObjects(); return {view:location.hash, prod:E.S.prod, tpl:!!(E.S.tpl && E.S.tpl.f), brand:(o.find(x => x.meta && x.meta.tpl && x.meta.tpl.r === 'marca') || {}).text, texts:o.filter(x => x.type === 'i-text').length, inks:[...new Set(o.flatMap(x => (x.getObjects ? x.getObjects() : [x]).map(l => l.ink)).filter(Boolean))].length, price:!!E.calc}; }""")
        print('editor', st)
        ok(st['view'] == '#editor' and st['prod'] == 'banana' and st['tpl'], 'modelul s-a deschis în editor pe sacoșa banană')
        ok(st['brand'] == 'Brutăria Ana', 'numele clientului e pe ambalaj, ca text editabil')
        await pg.evaluate("document.querySelector('#rail [data-rt=sabloane]').click()"); await pg.wait_for_timeout(500)
        ok(await pg.query_selector('.tps #tmBrand') is not None, 'v3.5: panoul pornește cu pașii ghidați (numele firmei)')
        await pg.click('[data-tpsall]'); await pg.wait_for_timeout(500)                 # formularul întreg: „Toate opțiunile deodată”
        await pg.fill('#tmBrand', 'Cuptorul Anei'); await pg.select_option('#tmFont', '2')
        await pg.click('#tmApply'); await pg.wait_for_timeout(2500)
        st2 = await pg.evaluate("""() => { const o = ELD.C.f.getObjects().find(x => x.meta && x.meta.tpl && x.meta.tpl.r === 'marca'); return {t:o && o.text, f:o && o.fontFamily, name:ELD.S.name}; }""")
        ok(st2['t'] == 'Cuptorul Anei' and st2['f'] == 'Oswald', f'regenerarea din panoul Modelul ales ({st2})')
        await pg.screenshot(path=S + 't26_editor.png')
        # anulare: designul de dinainte se întoarce
        await pg.evaluate("document.getElementById('undo').click()"); await pg.wait_for_timeout(1500)
        t3 = await pg.evaluate("(ELD.C.f.getObjects().find(x => x.meta && x.meta.tpl && x.meta.tpl.r === 'marca') || {}).text")
        ok(t3 == 'Brutăria Ana', 'Ctrl+Z aduce înapoi textul de dinainte de regenerare')
        # generatorul de siglă, pe produsul curent
        await pg.evaluate("document.querySelector('#rail [data-rt=logo]').click()"); await pg.wait_for_timeout(500)
        await pg.click('[data-lgen]'); await pg.wait_for_timeout(800)
        await pg.fill('#lgName', 'Lipia de Aur'); await pg.wait_for_timeout(600)
        lg = await pg.evaluate("document.querySelectorAll('#lgGrid .lgc').length"); ok(lg == 12, f'12 propuneri de siglă ({lg})')
        await pg.click('#lgGrid .lgc'); await pg.wait_for_timeout(2500)
        t4 = await pg.evaluate("(ELD.C.f.getObjects().find(x => x.meta && x.meta.tpl && x.meta.tpl.r === 'marca') || {}).text")
        ok(t4 == 'Lipia de Aur', 'sigla generată e pe ambalaj, cu numele firmei')
        # sigla din colecție (litere desenate) pe plic
        r5 = await pg.evaluate("""async () => { const e = await ELD.tplEntryAsync('c:PC-001'); await ELD.tplOpen(e); await new Promise(r => setTimeout(r, 2200)); const o = ELD.C.f.getObjects(); return {prod:ELD.S.prod, roles:o.map(x => (x.meta && x.meta.tpl && x.meta.tpl.r) || x.kind), err:ELD.checks.filter(c => c.l === 'e').map(c => c.t)}; }""")
        ok(r5['prod'] == 'plic' and 'sigla' in r5['roles'] and not r5['err'], f'sigla din colecție pe plic, fără erori ({r5})')
        # folia: modelul continuu încape în raport
        r6 = await pg.evaluate("""async () => { const e = await ELD.tplEntryAsync('m:A2-FL-0002'); await ELD.tplOpen(e); await new Promise(r => setTimeout(r, 2600)); return ELD.checks.filter(c => c.l === 'e').map(c => c.t); }""")
        ok(not r6, f'folia: modelul continuu e în zona de tipar ({r6})')
        # colțarele: 20–90 µm, supliment sub 30 µm
        r7 = await pg.evaluate("""() => { const E = ELD, P = E.CFG.products.coltar; E.newProject('coltar', {blank:true});
           const S = E.S; S.thick = 30; const a = E.calc(10000); S.thick = 20; const b = E.calc(10000); S.thick = 90; const c = E.calc(10000);
           return {tMin:P.tMin, tMax:P.tMax, thin:P.thin, d30:a.kgPrice, d20:b.kgPrice, d90:c.kgPrice, add20:b.thinAdd}; }""")
        print('colțar', r7)
        ok(r7['tMin'] == 20 and r7['tMax'] == 90, 'colțarele se fac de la 20 la 90 µm')
        ok(abs(r7['d20'] - r7['d30'] - 2*r7['thin']['kg']) < 1e-9 and r7['d90'] == r7['d30'], 'sub 30 µm prețul pe kg crește cu suplimentul, la fiecare 5 µm')
        print('ERRS', [e for e in errs if 'PAGEERROR' in e][:5])
        await b.close()
asyncio.run(main())
