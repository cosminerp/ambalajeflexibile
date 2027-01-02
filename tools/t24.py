# v3.1: coșul — același design pe mai multe mărimi și pe alt produs, o singură finalizare (date, semnătură, livrare, plată)
import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys, json, os
sys.path.insert(0, ROOT + '/tools')
import run
from playwright.async_api import async_playwright
OK = [0, 0]
def check(name, cond, info=''):
    OK[1] += 1; OK[0] += 1 if cond else 0
    print(('✓ ' if cond else '✗ GREȘIT ') + name + (f'  ({info})' if info != '' else ''))
async def main():
    async with async_playwright() as pw:
        b, pg, errs = await run.page(pw, 1440, 900)
        await pg.evaluate("document.querySelector('[data-mstart=maieu]').click()"); await pg.wait_for_timeout(1800)
        check('fără coș, butonul de coș din antet e ascuns', not await pg.is_visible('#cartBtn'))
        # v3.6: același design pe mai multe mărimi și ambalaje, dintr-o singură fereastră, adăugate deodată
        size0 = await pg.evaluate("ELD.S.size")
        await pg.click('[data-setopen]'); await pg.wait_for_function("document.getElementById('dlg').open", timeout=10000); await pg.wait_for_timeout(500)
        z = await pg.evaluate('[...document.querySelectorAll(\'[data-sxk^="maieu|"]\')].map(b => b.dataset.sxk)')
        check('fereastra pornește cu mărimea din editor bifată', await pg.get_attribute(f'[data-sxk="maieu|{size0}"]', 'aria-checked') == 'true')
        extra = [k for k in z if k != f'maieu|{size0}'][-1]
        await pg.click(f'[data-sxk="{extra}"]'); await pg.click('[data-sxk="plic|0"]'); await pg.wait_for_timeout(1500)
        check('butonul spune câte produse intră în coș', 'Adaugă toate 3 în coș' in await pg.inner_text('#sxGo'), await pg.inner_text('#sxGo'))
        check('totalul estimat apare în fereastră', 'lei' in await pg.inner_text('#sxT'), await pg.inner_text('#sxT'))
        await pg.click('#sxGo'); await pg.wait_for_function("document.getElementById('dlg').open && document.getElementById('dlgT').innerText.startsWith('Am adăugat')", timeout=40000); await pg.wait_for_timeout(600)
        cart = await pg.evaluate("JSON.parse(localStorage.getItem('eld_cart'))")
        check('trei produse în coș: două mărimi de maiou și un plic', len(cart) == 3 and [c['prod'] for c in cart] == ['maieu', 'maieu', 'plic'] and cart[0]['size'] != cart[1]['size'], [(c['prod'], c['size']) for c in cart])
        check('editorul a rămas pe produsul și mărimea alese', await pg.evaluate("ELD.S.prod") == 'maieu' and await pg.evaluate("ELD.S.size") == size0)
        # sigla se scalează proporțional pe mărimea în plus (aceleași margini în procente)
        w = [max([o.get('width', 0)*o.get('scaleX', 1) for o in c['d']['f']['objects'] if o.get('kind') == 'icon'] or [0]) for c in cart[:2]]
        g = await pg.evaluate(f"[ELD.CFG.products.maieu.sizes[{cart[0]['size']}], ELD.CFG.products.maieu.sizes[{cart[1]['size']}]]")
        exp = w[0]*min(g[1][0]/g[0][0], g[1][1]/g[0][1])
        check('pe mărimea în plus, iconița e scalată proporțional', w[0] > 0 and abs(w[1] - exp) < 1.0, (round(w[0], 1), round(w[1], 1), round(exp, 1)))
        check('plicul are același design', any(o.get('kind') == 'icon' for o in cart[2]['d']['f']['objects']))
        check('în dialog: încă un drum spre alte mărimi și ambalaje', await pg.locator('#dlgB [data-setopen]').count() == 1)
        await pg.evaluate("document.getElementById('dlg').close()")
        check('antetul arată coșul cu 3 produse', await pg.is_visible('#cartBtn') and (await pg.inner_text('#cartN')).strip() == '3')
        check('butonul principal finalizează coșul', 'Finalizează coșul (3)' in await pg.inner_text('#btnOrder'))
        # pagina Coș
        await pg.click('#cartBtn'); await pg.wait_for_timeout(1500)
        rows = await pg.locator('.cosl li').count()
        check('pagina Coș are 3 rânduri', rows == 3, rows)
        tot0 = await pg.inner_text('.cossum .coline.tot b')
        opts = await pg.evaluate("[...document.querySelector('[data-cq=\"0\"]').options].map(o => +o.value)")
        await pg.select_option('[data-cq="0"]', str(opts[-1])); await pg.wait_for_timeout(1500)
        tot1 = await pg.inner_text('.cossum .coline.tot b')
        check('cantitatea schimbată pe un rând recalculează totalul', tot0 != tot1, (tot0, tot1))
        # finalizarea: o singură dată datele, semnătura și plata
        await pg.click('.cossum [data-cartgo]'); await pg.wait_for_timeout(2500)
        check('finalizarea coșului deschide pagina comenzii', await pg.evaluate("location.hash") == '#cerere')
        xl = await pg.locator('#crSum .coline.cxl').count()
        check('rezumatul arată celelalte 2 produse din coș', xl == 2, xl)
        check('codul de reducere nu apare la coș cu mai multe produse', await pg.locator('#crSum [data-codein]').count() == 0)
        for k, v in [('cFirma', 'Test Coș SRL'), ('cCui', 'RO123'), ('cNume', 'Ion Pop'), ('cTel', '0722000000'), ('cMail', 'ion@test.ro'), ('cOras', 'Focșani'), ('cAdr', 'Str. Unirii 1')]:
            await pg.fill('#' + k, v)
        await pg.click('[data-dm="pallex"]'); await pg.wait_for_timeout(1200)
        await pg.click('[data-paym="card"]'); await pg.wait_for_timeout(300)
        await run.sign(pg); await pg.check('#cTerms'); await pg.check('#cGdpr')
        if await pg.query_selector('#cExport'): await pg.check('#cExport')
        await pg.wait_for_function("!document.getElementById('crSend').disabled", timeout=20000)
        shown = await pg.evaluate("parseFloat(document.querySelector('#crSum .coline.tot b').innerText.replace(/\\./g, '').replace(',', '.'))")
        if os.environ.get('T24DBG'):
            print('DBG sum', await pg.evaluate("document.getElementById('crSum').innerText.replace(/\\n+/g, ' | ')"))
            print('DBG cart', await pg.evaluate("JSON.parse(localStorage.getItem('eld_cart')).map(c => [c.prod, c.size, c.qty, c.net, c.kg])"))
        await pg.click('#crSend'); await pg.wait_for_function("location.hash.startsWith('#grup-')", timeout=90000); await pg.wait_for_timeout(1200)
        gid = (await pg.evaluate("location.hash")).replace('#grup-', '')
        if os.environ.get('T24DBG'):
            print('DBG dlg', await pg.evaluate("document.getElementById('dlg').open ? document.getElementById('dlgT').innerText + ' | ' + document.getElementById('dlgB').innerText.slice(0, 300) : ''"))
            print('DBG orders', await pg.evaluate("Object.values(JSON.parse(localStorage.getItem('eld_orders'))).map(o => [o.n, o.spec.prod, o.spec.qty, o.price.net, o.price.ship, o.price.total, o.kg])"))
        grp = await pg.evaluate(f"ELD.DB.getGroup('{gid}')")
        check('o singură comandă grupată, cu 3 produse', grp and len(grp['orders']) == 3, gid)
        check('totalul plătit e cel văzut înainte de trimitere', abs(grp['total'] - shown) < 0.01, (grp['total'], shown))
        ships = [o['ship'] for o in grp['orders']]
        check('transportul o singură dată, pe prima comandă', ships[0] > 0 and all(s == 0 for s in ships[1:]), ships)
        orders = await pg.evaluate("JSON.parse(localStorage.getItem('eld_orders'))")
        ok_bat = all(orders[str(o['n'])].get('bat') and orders[str(o['n'])].get('proof', {}).get('rev') for o in grp['orders'])
        check('fiecare produs are bunul lui de tipar, semnat', ok_bat)
        check('coșul s-a golit după trimitere', await pg.evaluate("(JSON.parse(localStorage.getItem('eld_cart')) || []).length") == 0 and not await pg.is_visible('#cartBtn'))
        check('pagina comenzii arată produsele și plata comună', await pg.locator('#grBody .cosl li').count() == 3 and await pg.locator('#grDemo').count() == 1)
        await pg.click('#grDemo'); await pg.wait_for_timeout(1500)
        grp2 = await pg.evaluate(f"ELD.DB.getGroup('{gid}')")
        check('o singură plată: toate comenzile au intrat în lucru', all(o['status'] == 'verificare' for o in grp2['orders']), [o['status'] for o in grp2['orders']])
        check('„Comenzile mele” apare după comandă (fără cont)', await pg.is_visible('#projBtn'))
        bad = [e for e in errs if 'PAGEERROR' in e or ('error' in e.lower() and 'favicon' not in e and 'accounts.google' not in e and 'ERR_' not in e)]
        check('fără erori în consolă', not bad, bad[:3])
        print(f'\n{OK[0]}/{OK[1]} verificări trecute')
        await b.close()
        sys.exit(0 if OK[0] == OK[1] else 1)
asyncio.run(main())
