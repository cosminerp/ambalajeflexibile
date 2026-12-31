# v3.0: intrarea din campanie (?produs=…&cantitate=…&marime=…&campanie=…) și cererea de ofertă sub minim.
# Campania deschide direct produsul, la tirajul promovat sau la minimul real (nu la o treaptă mai mare);
# sub minim, comanda online e blocată și clientul trimite o cerere de ofertă, care nu e comandă.
import asyncio, sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run
from run import async_playwright
R = []
def check(name, cond, extra=''): R.append(bool(cond)); print(('✓ ' if cond else '✗ GREȘIT ') + name + (f'  ({extra})' if extra else ''))
async def open_url(pw, q, w=1366, h=900, mob=False):
    b = await pw.chromium.launch(**run.CHROME, args=['--no-sandbox'])
    ctx = await b.new_context(viewport={'width': w, 'height': h}, is_mobile=mob, has_touch=mob); pg = await ctx.new_page(); errs = []
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e)))
    await pg.route('**/*', run.route); await pg.goto('file://' + run.ROOT + '/out/index.html' + q); await pg.wait_for_timeout(2600)
    return b, pg, errs
async def main():
    async with async_playwright() as pw:
        b, pg, errs = await open_url(pw, '')
        P = await pg.evaluate("(()=>{ const p = ELD.CFG.products.maieu; return {moq:p.moq, step:p.step, sizes:p.sizes.length}; })()"); await b.close()
        q1 = P['moq'] + P['step']
        b, pg, errs = await open_url(pw, f'?produs=maieu&cantitate={q1}&marime=1&campanie=primavara')
        s = await pg.evaluate("({prod:ELD.S.prod, qty:ELD.S.qty, size:ELD.S.size, camp:ELD.S.campaign, hash:location.hash, search:location.search})")
        check('campania deschide produsul, mărimea și tirajul promovat, direct în editor', s['prod'] == 'maieu' and s['qty'] == q1 and s['size'] == 1 and s['hash'] == '#editor', s)
        check('numele campaniei rămâne pe proiect, iar adresa se curăță', s['camp'] == 'primavara' and s['search'] == '', s)
        await b.close()
        b, pg, errs = await open_url(pw, f'?produs=maieu&cantitate={P["moq"] + 1}')
        s = await pg.evaluate("({qty:ELD.S.qty})"); check('tiraj care nu e pe pas: se deschide la minimul real, nu la o treaptă mai mare', s['qty'] == P['moq'], s)
        await b.close()
        low = P['moq'] // 2
        b, pg, errs = await open_url(pw, f'?produs=maieu&cantitate={low}')
        s = await pg.evaluate("({qty:ELD.S.qty, buy:document.getElementById('btnOrder').disabled, note:!!document.querySelector('.qlow'), lead:!!document.getElementById('leadBtn')})")
        check('tiraj promovat sub minim: rămâne vizibil, comanda online e blocată, apare cererea de ofertă', s['qty'] == low and s['buy'] and s['note'] and s['lead'], s)
        await pg.click('#leadBtn'); await pg.wait_for_timeout(500)
        await pg.click('#leadF button[type=submit]'); await pg.wait_for_timeout(300)
        check('cererea fără nume: mesaj lângă câmp și focus', await pg.get_attribute('#lNume', 'aria-invalid') == 'true' and await pg.evaluate("document.activeElement.id") == 'lNume')
        await pg.fill('#lNume', 'Ana Pop'); await pg.fill('#lMail', 'ana@exemplu.ro'); await pg.fill('#lTel', '0722000000')
        await pg.click('#leadF button[type=submit]'); await pg.wait_for_timeout(1500)
        L = await pg.evaluate("JSON.parse(localStorage.getItem('eld_leads') || '[]')")
        check('cererea se înregistrează ca cerere, cu tirajul cerut, nu ca o comandă', len(L) == 1 and L[0]['job']['qty'] == low and L[0]['status'] == 'noua' and not await pg.evaluate("localStorage.getItem('eld_orders')"), json.dumps(L, ensure_ascii=False)[:200])
        check('fără erori în consolă', not [e for e in errs if 'favicon' not in e], errs[:2])
        await b.close()
        b, pg, errs = await open_url(pw, '?produs=necunoscut&cantitate=5000')
        s = await pg.evaluate("({hash:location.hash})"); check('produs necunoscut în adresă: pornire obișnuită', s['hash'] in ('#alege', ''), s)
        await b.close()
asyncio.run(main())
print(f'\n{sum(R)}/{len(R)} verificări trecute'); sys.exit(0 if all(R) else 1)
