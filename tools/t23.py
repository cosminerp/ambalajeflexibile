# v3.0: formularul de comandă cu câmpuri lipsă sau greșite: textul scris rămâne, cursorul sare la primul câmp de
# completat, câmpurile greșite sunt marcate (aria-invalid) și au mesaj; pe telefon și pe desktop.
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from run import *
R = []
def check(name, cond, extra=''): R.append(bool(cond)); print(('✓ ' if cond else '✗ GREȘIT ') + name + (f'  ({extra})' if extra else ''))
async def main():
    async with async_playwright() as pw:
        for w, h, mob in [(390, 844, True), (1366, 900, False)]:
            b, pg, errs = await page(pw, w, h, mob)
            await pg.evaluate("document.querySelector('[data-mstart=plic]').click()"); await pg.wait_for_timeout(2000)
            await pg.evaluate("location.hash='#cerere'"); await pg.wait_for_timeout(2500)
            await pg.fill('#cFirma', 'Firma Mea SRL'); await pg.fill('#cMail', 'adresa-gresita')
            await pg.evaluate("(()=>{ const b=document.getElementById('crSend'); b.disabled=false; b.click(); })()"); await pg.wait_for_timeout(800)
            r = await pg.evaluate("""({firma:document.getElementById('cFirma').value, mail:document.getElementById('cMail').value, focus:document.activeElement.id,
              inv:[...document.querySelectorAll('[aria-invalid=true]')].map(e=>e.id), msg:[...document.querySelectorAll('[aria-invalid=true]')].every(e => { const d = e.getAttribute('aria-describedby'); return d && d.split(' ').some(id => (document.getElementById(id) || {}).textContent); })})""")
            check(f'{w}: textul scris rămâne după validare', r['firma'] == 'Firma Mea SRL' and r['mail'] == 'adresa-gresita', r)
            check(f'{w}: cursorul sare la primul câmp de completat', r['focus'] == (r['inv'][0] if r['inv'] else None) and r['focus'] == 'cNume', r['focus'])
            check(f'{w}: e-mailul greșit e marcat, iar fiecare câmp marcat are mesajul lui', 'cMail' in r['inv'] and r['msg'], r['inv'])
            await b.close()
asyncio.run(main())
print(f'\n{sum(R)}/{len(R)} verificări trecute'); sys.exit(0 if all(R) else 1)
