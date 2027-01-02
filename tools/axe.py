# Etapa 4: verificarea automată de accesibilitate cu axe-core (WCAG 2.0/2.1/2.2 A și AA) pe ecranele principale,
# în modul demonstrativ: start, editor, comanda (date, bun de tipar, plată), proiecte, clienți (în cont), aprobarea externă, editorul pe telefon.
# axe-core prinde doar o parte din problemele de accesibilitate; restul (ordinea logică, sensul textelor) cere verificare manuală.
import os, sys, json, asyncio
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT + '/tools')
import run
from playwright.async_api import async_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/eld_dovezi/axe.json'
AXE = ROOT + '/node_modules/axe-core/axe.min.js'
TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
async def axe(pg, name, res, ctx='document'):
    await pg.add_script_tag(path=AXE)
    r = await pg.evaluate("async ([tags, ctx]) => { const o = await axe.run(ctx === 'document' ? document : document.querySelector(ctx), {runOnly:{type:'tag', values:tags}, resultTypes:['violations']}); return o.violations.map(v => ({id:v.id, impact:v.impact, help:v.help, n:v.nodes.length, nodes:v.nodes.slice(0, 4).map(x => x.target.join(' ') + ' :: ' + (x.failureSummary || '').split('\\n').slice(1, 2).join(' '))})); }", [TAGS, ctx])
    res[name] = r
    print(f'{name}: {len(r)} reguli încălcate' + ''.join(f'\n   [{v["impact"]}] {v["id"]} ×{v["n"]}: {v["help"]}' + ''.join(f'\n        {x[:180]}' for x in v['nodes'][:2]) for v in r))
async def main():
    res = {}
    async with async_playwright() as pw:
        b, pg, errs = await run.page(pw, 1366, 900)
        await axe(pg, 'start', res)
        # v3.4: meniul Ambalaje din antet, categoriile de șabloane (după încărcarea siglelor), galeria pe o categorie
        await pg.click('#hAmb'); await pg.wait_for_timeout(300); await axe(pg, 'meniul-ambalaje', res); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        await pg.evaluate("document.getElementById('atGrid').scrollIntoView()"); await pg.wait_for_timeout(1500); await axe(pg, 'start-sabloane', res, '#hmodele')
        await pg.evaluate("document.getElementById('idei').scrollIntoView()"); await pg.wait_for_timeout(1200); await axe(pg, 'start-idei', res, '#idei')   # v3.5
        await pg.click('.atc-a[data-hcat="cofetarie"]'); await pg.wait_for_timeout(1500); await axe(pg, 'sabloane-categorie', res)
        # v3.3: galeria de modele, previzualizarea, modelul în editor și generatorul de siglă
        await pg.evaluate("location.hash='#modele-maieu'"); await pg.wait_for_timeout(1500); await axe(pg, 'modele', res)
        await pg.click('#tgGrid .tc'); await pg.wait_for_timeout(700); await axe(pg, 'modele-previzualizare', res, '#dlg')
        await pg.click('[data-tedit]'); await pg.wait_for_timeout(2600)
        await pg.click('#rail [data-rt="sabloane"]'); await pg.wait_for_timeout(600); await axe(pg, 'editor-modelul-ales', res)
        for _ in range(2): await pg.click('[data-tpsnext]'); await pg.wait_for_timeout(700)
        await axe(pg, 'editor-pas-ilustratie', res)                                       # v3.5: șablonul pas cu pas
        await pg.click('[data-tpsnext]'); await pg.wait_for_timeout(600); await pg.click('[data-tpsnext]'); await pg.wait_for_timeout(700); await axe(pg, 'editor-pas-scris', res)
        if await pg.query_selector('.ted-sw:not([open]) > summary'): await pg.click('.ted-sw > summary'); await pg.wait_for_timeout(300)   # v3.5: „Alege alt șablon”
        await pg.click('[data-lgen]'); await pg.wait_for_timeout(900); await axe(pg, 'generator-sigla', res, '#dlg'); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        await pg.evaluate("location.hash='#alege'"); await pg.wait_for_timeout(1200)
        await pg.evaluate("document.querySelector('[data-mstart=plic]').click()"); await pg.wait_for_timeout(2200); await axe(pg, 'editor', res)
        await pg.click('#rail [data-rt="text"]') if await pg.query_selector('#rail [data-rt="text"]') else None; await pg.wait_for_timeout(400); await axe(pg, 'editor-text', res)
        await pg.evaluate("location.hash='#cerere'"); await pg.wait_for_timeout(2600); await axe(pg, 'comanda', res)
        await pg.evaluate("(()=>{ const b=document.getElementById('crSend'); if(b){ b.disabled=false; b.click(); } })()"); await pg.wait_for_timeout(900); await axe(pg, 'comanda-erori', res)
        await pg.evaluate("location.hash='#editor'"); await pg.wait_for_timeout(1500)
        await pg.click('#vchk'); await pg.wait_for_timeout(500)
        await pg.click('#rail [data-rt="text"]'); await pg.wait_for_timeout(500)
        await pg.evaluate("(()=>{const b=[...document.querySelectorAll('#ctx button')].find(b=>/Adaugă|Titlu|text/i.test(b.innerText)); b && b.click();})()"); await pg.wait_for_timeout(1500)
        if await pg.evaluate("document.getElementById('dlg').open"): await axe(pg, 'dialog-verso', res, '#dlg'); await pg.keyboard.press('Escape')
        else: print('dialog-verso: nu s-a deschis (verificat separat în t10)')
        await pg.evaluate("location.hash='#proiecte'"); await pg.wait_for_timeout(1200); await axe(pg, 'proiecte', res)
        await pg.click('#distBtn'); await pg.wait_for_timeout(300); await axe(pg, 'dialog-cont', res, '#dlg')
        await pg.fill('#dMail', 'distribuitor@exemplu.ro'); await pg.fill('#dPass', 'demo2026'); await pg.click('#distF button[type=submit]'); await pg.wait_for_timeout(1500)
        await pg.evaluate("location.hash='#clienti'"); await pg.wait_for_timeout(1000)
        await pg.click('#clAdd'); await pg.fill('#kName', 'Client Test'); await pg.click('#clF button[type=submit]'); await pg.wait_for_timeout(900); await axe(pg, 'clienti', res)
        await pg.evaluate("""localStorage.setItem('eld_appr', JSON.stringify({abc:{id:1, projectId:'FP-1', status:'activ', exp:Date.now()+1e9, from:'Distribuitor Demo SRL', project:{name:'Plic'}, ver:1, rev:'abcdef12', spec:{product:'Plic de curierat', label:'320 × 420 mm', mat:'LDPE coextrudat', thick:50, qty:5000, unit:'buc.', sides:1, inks:[{side:'f', ink:'negru', n:'Negru', hex:'#1d1d1b'}]}, bat:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', real:'', elems:{f:['Sigla']}, msg:'', to:{name:'Ana'}, comments:[]}}))""")
        await pg.evaluate("location.hash='#aprobare-abc'"); await pg.wait_for_timeout(1000); await axe(pg, 'aprobare', res)
        await b.close()
        b, pg, errs = await run.page(pw, 390, 844, True)
        await axe(pg, 'start-telefon', res)
        await pg.click('#burger'); await pg.wait_for_timeout(300); await axe(pg, 'meniul-telefon', res); await pg.click('#burger'); await pg.wait_for_timeout(200)
        await pg.evaluate("location.hash='#modele-plic'"); await pg.wait_for_timeout(1500); await axe(pg, 'modele-telefon', res)
        await pg.click('#tgFd summary'); await pg.wait_for_timeout(400); await axe(pg, 'modele-telefon-filtre', res)
        await pg.evaluate("location.hash='#alege'"); await pg.wait_for_timeout(1200)
        await pg.evaluate("document.querySelector('[data-mstart=plic]').click()"); await pg.wait_for_timeout(2200); await axe(pg, 'editor-telefon', res)
        await pg.click('#msumLogo'); await pg.wait_for_timeout(800); await axe(pg, 'editor-telefon-foaie-logo', res)
        await b.close()
    os.makedirs(os.path.dirname(OUT), exist_ok=True); json.dump(res, open(OUT, 'w'), ensure_ascii=False, indent=1)
    tot = sum(len(v) for v in res.values()); crit = sum(1 for v in res.values() for x in v if x['impact'] in ('critical', 'serious'))
    print(f'\nTotal: {tot} încălcări de reguli în {len(res)} ecrane; grave sau critice: {crit}')
asyncio.run(main())
