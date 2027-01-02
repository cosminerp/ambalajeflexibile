# v3.0: bunul de tipar în PDF, comparat cu editorul și cu clișeele, pentru fiecare familie de ambalaje,
# doar pe față și pe ambele fețe: aceleași texte (produs, dimensiune, material, cantitate), aceleași culori cu codurile
# lor, aceleași elemente cu aceleași poziții în mm, aceeași revizie. PDF-ul e vectorial (pagina 1 fără imagini),
# cu fontul inclus; pagina 2 are randările.
import asyncio, sys, os, re, json, base64, subprocess, tempfile, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from run import *
R = []
def check(name, cond, extra=''): R.append(bool(cond)); print(('✓ ' if cond else '✗ GREȘIT ') + name + (f'  ({extra})' if extra else ''))
def jsround(x): return math.floor(x + 0.5)
def mmf(v):   # aceeași formă ca în pagină: o zecimală dacă valoarea nu e întreagă, virgulă zecimală
    r = jsround(v * 10) / 10
    return (f'{r:.1f}'.replace('.', ',')) if v % 1 else str(int(jsround(v)))
norm = lambda s: re.sub(r'\s+', ' ', s.replace('\u00a0', ' ')).strip()
GET = """(async () => {
  const buf = await ELD.batPdf(), u = new Uint8Array(buf); let s = ''; for(let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  const D = ELD.batData(), pl = ELD.plateList();
  return {pdf:btoa(s), label:ELD.proofLabel(), rev:ELD.PROOF.rev, specs:D.specs, fi:D.fi.map(i => ({id:i.id, n:i.n, ref:i.ref || ''})), bi:D.bi.map(i => ({id:i.id, n:i.n, ref:i.ref || ''})),
    ef:D.ef, eb:D.eb, plates:pl.map(p => [p.side, p.ink]), sides:ELD.S.sides};
})()"""
async def one(pw, prod, both):
    b, pg, errs = await page(pw, 1366, 900)
    await pg.evaluate(f"document.querySelector('[data-mstart={prod}]').click()"); await pg.wait_for_timeout(2300)
    if both:
        await pg.evaluate("(()=>{ const o = ELD.C.f.getObjects().find(x => x.kind !== 'legal'); ELD.copyToOther(o); })()"); await pg.wait_for_timeout(1500)
        if await pg.evaluate("document.getElementById('dlg').open"): await pg.click('[data-vqa="ok"]'); await pg.wait_for_timeout(1500)
    await pg.evaluate("location.hash='#cerere'"); await pg.wait_for_timeout(3000)
    d = await pg.evaluate(GET)
    await b.close()
    tmp = tempfile.mkdtemp(prefix='bat-'); f = os.path.join(tmp, f'{prod}-{"ambele" if both else "fata"}.pdf'); open(f, 'wb').write(base64.b64decode(d['pdf']))
    txt = norm(subprocess.run(['pdftotext', '-layout', f, '-'], capture_output=True, text=True).stdout)
    txt1 = norm(subprocess.run(['pdftotext', '-f', '1', '-l', '1', f, '-'], capture_output=True, text=True).stdout)
    txtA = norm(subprocess.run(['pdftotext', f, '-'], capture_output=True, text=True).stdout)
    fonts = subprocess.run(['pdffonts', f], capture_output=True, text=True).stdout
    imgs1 = [l for l in subprocess.run(['pdfimages', '-f', '1', '-l', '1', '-list', f], capture_output=True, text=True).stdout.splitlines()[2:] if l.strip()]
    imgs2 = [l for l in subprocess.run(['pdfimages', '-f', '2', '-l', '2', '-list', f], capture_output=True, text=True).stdout.splitlines()[2:] if l.strip()]
    tag = f'{prod}, {"față și verso" if both else "față"}'
    check(f'{tag}: PDF vectorial (pagina 1 fără imagini), randările pe pagina 2, font inclus', not imgs1 and len(imgs2) >= 1 and re.search(r'DMSans\S*\s+.*\byes\b', fonts) and not [e for e in errs if 'PDF vectorial indisponibil' in e], f'{len(imgs1)} imagini p.1, {len(imgs2)} p.2')
    miss = [f'{k}: {v}' for k, v in d['specs'] if norm(v) not in txt1]
    check(f'{tag}: specificațiile din editor apar întocmai (produs, dimensiune, material, grosime, gramaj, folie, cantitate)', not miss, miss[:3])
    inks = d['fi'] + d['bi']; mi = [i['n'] for i in inks if norm(i['n'] + (' · ' + i['ref'] if i['ref'] else '')) not in txt1]
    check(f'{tag}: culorile cu codurile lor, aceleași ca în editor', inks and not mi, mi)
    pl_f = sorted(set(i for s, i in d['plates'] if s == 'f')); pl_b = sorted(set(i for s, i in d['plates'] if s == 'b'))
    check(f'{tag}: culorile din PDF sunt exact clișeele care se fac (față și verso)', pl_f == sorted(set(i['id'] for i in d['fi'])) and pl_b == sorted(set(i['id'] for i in d['bi'])), (pl_f, pl_b))
    els = [('Față', e) for e in d['ef']] + [('Verso', e) for e in d['eb']]
    me = [e['n'] for lbl, e in els if norm(f"{lbl}: {e['n']}, {mmf(e['w'])} × {mmf(e['h'])}, la {mmf(e['x'])} din stânga și {mmf(e['y'])} de sus") not in txtA]
    check(f'{tag}: fiecare element cu mărimea și poziția în mm din editor (nimic tăiat; ce nu încape pe pagina 1 continuă pe pagina 3)', els and not me, me[:3])
    check(f'{tag}: revizia din PDF e revizia bunului de tipar curent', d['label'] and norm(d['label']) in txt1 and d['rev'][:8].upper() in d['label'], d['label'])
    check(f'{tag}: verso tipărit doar unde e cerut', (d['sides'] == 2) == both and (('fără tipar, rămâne alb' in txt1) != both), d['sides'])
async def main():
    async with async_playwright() as pw:
        for prod in ['plic', 'maieu', 'banana', 'sac', 'menajer', 'snur']:
            for both in (False, True): await one(pw, prod, both)
if __name__ == "__main__": asyncio.run(main())
if __name__ == '__main__': print(f'\n{sum(R)}/{len(R)} verificări trecute'); sys.exit(0 if all(R) else 1)
