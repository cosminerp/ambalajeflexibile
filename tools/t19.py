# v3.0: același proiect dă aceleași clișee și același preț pe telefon, pe tabletă și pe desktop.
# (Defect găsit la verificarea pe 13 ecrane: padding-ul de selecție diferit pe ecranele tactile schimba mărimea
#  elementelor din modelul de pornire, deci suprafața clișeelor și prețul.)
import asyncio, sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from run import *
R = []
def check(name, cond, extra=''): R.append(bool(cond)); print(('✓ ' if cond else '✗ GREȘIT ') + name + (f'  ({extra})' if extra else ''))
async def spec(pw, w, h, mob, prod):
    b, pg, errs = await page(pw, w, h, mob)
    await pg.evaluate(f"document.querySelector('[data-mstart={prod}]').click()"); await pg.wait_for_timeout(2500)
    js = await pg.evaluate("ELD.jobSpec()")
    q = await pg.evaluate("(async () => (await ELD.DB.quote(ELD.jobSpec())).net)()")
    await b.close()
    for p in js['plates']: p['w'] = round(p['w'], 1); p['h'] = round(p['h'], 1)
    return js, q, errs
async def main():
    async with async_playwright() as pw:
        for prod in ['plic', 'maieu', 'banana', 'sac', 'menajer', 'snur']:
            d, qd, e1 = await spec(pw, 1440, 900, False, prod)
            for (w, h) in [(390, 844), (768, 1024)]:
                m, qm, e2 = await spec(pw, w, h, True, prod)
                check(f'{prod}: {w}×{h} = 1440×900 (clișee și preț)', m == d and abs(qm - qd) < 0.005, f'{[ (p["w"], p["h"]) for p in m["plates"]]} vs {[(p["w"], p["h"]) for p in d["plates"]]}; {qm} vs {qd}')
asyncio.run(main())
print(f'\n{sum(R)}/{len(R)} verificări trecute'); sys.exit(0 if all(R) else 1)
