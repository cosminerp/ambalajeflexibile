# Etapa 4: capturi la 13 dimensiuni de ecran și verificările de așezare care se pot măsura.
# Pentru fiecare dimensiune: pagina de start, editorul (plic cu modelul de pornire) și comanda (date, bun de tipar, plată).
# Măsoară: derulare orizontală, ținte de atingere sub 44 px (telefon și tabletă), câmpuri sub 16 px (telefon),
# erori în consolă. Capturile și raportul se scriu în afara depozitului (argumentul 1, implicit /tmp/eld_dovezi/capturi).
import os, sys, json, asyncio
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT + '/tools')
import run
from playwright.async_api import async_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/eld_dovezi/capturi'
VP = [(320, 568), (320, 640), (360, 640), (375, 667), (390, 844), (412, 915), (640, 360), (768, 1024), (1024, 768), (1280, 720), (1366, 768), (1440, 900), (1920, 1080)]
MEASURE = r"""(touch) => {
  const vis = e => { const r = e.getBoundingClientRect(); if(r.width < 1 || r.height < 1) return null; const cs = getComputedStyle(e); if(cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return null; return r; };
  const de = document.documentElement, over = Math.max(0, de.scrollWidth - de.clientWidth);
  const small = [], tiny = [], fonts = [];
  document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=option], [role=switch], [tabindex="0"]').forEach(e => {
    const r = vis(e); if(!r) return;
    if(e.closest('.sr, [hidden], dialog:not([open]), footer, .lfoot')) return;
    if((e.tagName === 'A' || e.classList.contains('lnk')) && getComputedStyle(e).display === 'inline' && e.closest('p, li, small, .muted, .small, .hint, label, .samplew, .note, .qual')) return;   // legături în frază: excepție WCAG 2.5.8
    // bifa și butonul radio se apasă prin toată eticheta lor: se măsoară eticheta
    const lb = ['checkbox', 'radio'].includes(e.type) ? e.closest('label') : null; if(lb){ const rl = vis(lb); if(rl){ const m2 = Math.min(rl.width, rl.height); if(touch && m2 < 44) small.push(`label>${e.id || e.type} ${Math.round(rl.width)}×${Math.round(rl.height)}`); if(m2 < 24) tiny.push(`label>${e.id || e.type} ${Math.round(rl.width)}×${Math.round(rl.height)}`); } return; }
    const m = Math.min(r.width, r.height), id = (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '') || e.tagName.toLowerCase();
    const lab = (e.getAttribute('aria-label') || e.textContent || e.value || '').trim().slice(0, 30);
    if(touch && m < 44) small.push(`${id} ${Math.round(r.width)}×${Math.round(r.height)} ${lab}`);
    if(m < 24) tiny.push(`${id} ${Math.round(r.width)}×${Math.round(r.height)} ${lab}`);
    if(['INPUT', 'SELECT', 'TEXTAREA'].includes(e.tagName) && !['checkbox', 'radio', 'range', 'color', 'file'].includes(e.type) && parseFloat(getComputedStyle(e).fontSize) < 16) fonts.push(`${id} ${getComputedStyle(e).fontSize}`);
  });
  return {over, small, tiny, fonts};
}"""
async def main():
    os.makedirs(OUT, exist_ok=True); rep = {}
    async with async_playwright() as pw:
        for w, h in VP:
            touch = w <= 1024
            b, pg, errs = await run.page(pw, w, h, mobile=touch)        # telefon și tabletă: ecran tactil emulat (pointer: coarse)
            k = f'{w}x{h}'; rep[k] = {}
            # măsurăm înainte de captură: captura „pagină întreagă” schimbă temporar emularea ecranului tactil
            await pg.wait_for_timeout(600); rep[k]['start'] = await pg.evaluate(MEASURE, touch); await pg.screenshot(path=f'{OUT}/{k}-start.png')
            await pg.evaluate("location.hash='#modele-maieu'"); await pg.wait_for_timeout(1500)                 # v3.3: galeria de modele
            rep[k]['modele'] = await pg.evaluate(MEASURE, touch); await pg.screenshot(path=f'{OUT}/{k}-modele.png')
            await pg.evaluate("location.hash='#alege'"); await pg.wait_for_timeout(1200)
            await pg.evaluate("document.querySelector('[data-mstart=plic]').click()"); await pg.wait_for_timeout(2200)
            rep[k]['editor'] = await pg.evaluate(MEASURE, touch); await pg.screenshot(path=f'{OUT}/{k}-editor.png')
            await pg.evaluate("ELD.tplOpen(ELD.tplEntry('m:A2-SB-0004'), {})"); await pg.wait_for_timeout(2600)   # v3.5: șablonul pas cu pas
            rep[k]['pasi'] = await pg.evaluate(MEASURE, touch); await pg.screenshot(path=f'{OUT}/{k}-pasi.png')
            await pg.evaluate("location.hash='#cerere'"); await pg.wait_for_timeout(2600)
            rep[k]['comanda'] = await pg.evaluate(MEASURE, touch); await pg.screenshot(path=f'{OUT}/{k}-comanda.png', full_page=True)
            rep[k]['erori'] = [e for e in errs if 'favicon' not in e][:5]
            await b.close()
            r = rep[k]; print(k, 'derulare orizontală:', [r[v]['over'] for v in ('start', 'modele', 'editor', 'pasi', 'comanda')], '| ținte <44:', [len(r[v]['small']) for v in ('start', 'modele', 'editor', 'pasi', 'comanda')], '| <24:', [len(r[v]['tiny']) for v in ('start', 'modele', 'editor', 'pasi', 'comanda')], '| câmpuri <16px:', [len(r[v]['fonts']) for v in ('start', 'modele', 'editor', 'pasi', 'comanda')], '| erori:', len(r['erori']))
    json.dump(rep, open(f'{OUT}/raport.json', 'w'), ensure_ascii=False, indent=1)
asyncio.run(main())
