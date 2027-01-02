# v3.0: verso — prima copiere cere acordul cu diferența de preț; „Renunț” nu schimbă nimic; după acord, debifarea și
# rebifarea tiparului pe verso păstrează elementele (cazul „Păstrarea elementului la debifare și rebifare” din suita
# de diagnostic, care nu mai ajunge singur aici pentru că acum se deschide întâi fereastra de acord).
import asyncio, sys, os, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from run import *
R = []
def check(name, cond, extra=''): R.append(bool(cond)); print(('✓ ' if cond else '✗ GREȘIT ') + name + (f'  ({extra})' if extra else ''))
STATE = "({tipar:ELD.S.verso, sides:ELD.S.sides, b:ELD.C.b.getObjects().filter(o => o.kind !== 'legal').length, dlg:document.getElementById('dlg').open, pret:document.getElementById('buyInfo').innerText})"
async def main():
    async with async_playwright() as pw:
        for w, h, mob in [(1366, 900, False), (390, 844, True)]:
            b, pg, errs = await page(pw, w, h, mob)
            await pg.evaluate("document.querySelector('[data-mstart=plic]').click()"); await pg.wait_for_timeout(2200)
            s0 = await pg.evaluate(STATE)
            o_ok = await pg.evaluate("(()=>{ const o = ELD.C.f.getObjects().find(x => x.kind !== 'legal'); ELD.copyToOther(o); return !!o; })()"); await pg.wait_for_timeout(1500)
            s1 = await pg.evaluate(STATE); dt = await pg.inner_text('#dlgB') if s1['dlg'] else ''
            check(f'{w}: prima copiere pe verso deschide acordul, cu prețul de acum, diferența și totalul', s1['dlg'] and 'În plus' in dt and 'Acum' in dt, dt.replace('\n', ' | ')[:160])
            await pg.click('[data-vqa="no"]'); await pg.wait_for_timeout(600)
            s2 = await pg.evaluate(STATE)
            check(f'{w}: „Renunț” nu schimbă nimic (verso, elemente, preț)', (s2['tipar'], s2['b'], s2['pret']) == (s0['tipar'], s0['b'], s0['pret']), (s0, s2))
            await pg.evaluate("(()=>{ const o = ELD.C.f.getObjects().find(x => x.kind !== 'legal'); ELD.copyToOther(o); })()"); await pg.wait_for_timeout(1500)
            await pg.click('[data-vqa="ok"]'); await pg.wait_for_timeout(1500)
            s3 = await pg.evaluate(STATE)
            check(f'{w}: după acord, verso tipărit, cu elementul copiat', s3['tipar'] and s3['sides'] == 2 and s3['b'] >= 1, s3)
            if await pg.locator('#sheetDone').is_visible(): await pg.click('#sheetDone'); await pg.wait_for_timeout(500)
            await pg.click('#vchk'); await pg.wait_for_timeout(1200); s4 = await pg.evaluate(STATE)
            await pg.click('#vchk'); await pg.wait_for_timeout(1200); s5 = await pg.evaluate(STATE)
            check(f'{w}: debifat, verso nu se mai tipărește, dar elementul rămâne', not s4['tipar'] and s4['b'] == s3['b'], s4)
            check(f'{w}: rebifat, elementul e tot acolo și se tipărește din nou', s5['tipar'] and s5['b'] == s3['b'] and s5['pret'] == s3['pret'], s5)
            check(f'{w}: fără erori în consolă', not [e for e in errs if 'favicon' not in e], errs[:2])
            await b.close()
asyncio.run(main())
print(f'\n{sum(R)}/{len(R)} verificări trecute'); sys.exit(0 if all(R) else 1)
