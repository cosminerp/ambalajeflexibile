"""Ce fotografii de șabloane se urcă în artifact (v3.5): artifactul primește fișierele doar pentru primele ecrane
(primele 48 de șabloane din galerie pentru fiecare produs, în ordinea „Recomandate”, și pozele ideilor de afaceri);
restul fotografiilor le desenează pagina pe loc, cu motorul foto. Pe site se urcă toate (assets/foto/).
Scrie tools/foto-artifact.txt (codurile, cu virgulă); build.py artifact îl citește. Rulare: python3 tools/fotoset.py"""
import os, sys, asyncio, subprocess, tempfile, shutil, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT + '/tools')
import run as R
from playwright.async_api import async_playwright
PORT = 8781
async def route(r):
    if r.request.url.startswith(f'http://127.0.0.1:{PORT}/'): return await r.continue_()
    return await R.route(r)
JS = """() => {
  const P = ['plic','maieu','banana','sac','menajer','snur','coltar'].filter(p => ELD.CFG.products[p] && ELD.CFG.products[p].on !== 0), rx = /^A2-(PC|SM|SB|SI|MR|MS|CS)-\\d{4}$/, out = new Set();
  for(const p of P){
    const L = ELD.tplList(p), by = new Map(); for(const e of L){ if(!by.has(e.grp)) by.set(e.grp, []); by.get(e.grp).push(e); }
    const lists = [...by.values()], rr = []; for(let i = 0; rr.length < L.length; i++) for(const l of lists) if(l[i]) rr.push(l[i]);
    rr.filter(e => e.src === 'm' && rx.test(e.id)).slice(0, 48).forEach(e => out.add(e.id));
  }
  for(const c of ELD.CFG.home.ideas){ const e = ELD.hcatPick(c); if(e && rx.test(e.id)) out.add(e.id); }
  return [...out].sort();
}"""
async def main():
    subprocess.run(['python3', ROOT + '/tools/build.py', 'artifact', '--all-foto'], check=True, capture_output=True)
    site = tempfile.mkdtemp(prefix='eld-fotoset-'); shutil.copy(ROOT + '/out/artifact.html', site + '/index.html'); os.symlink(ROOT + '/assets', site + '/assets')
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=site, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        async with async_playwright() as pw:
            b = await pw.chromium.launch(**R.CHROME, args=['--no-sandbox'])
            pg = await (await b.new_context(viewport={'width':1280, 'height':900})).new_page()
            await pg.route('**/*', route)
            await pg.goto(f'http://127.0.0.1:{PORT}/index.html'); await pg.wait_for_timeout(2500)
            ids = await pg.evaluate(JS)
            await b.close()
    finally:
        srv.terminate(); shutil.rmtree(site, ignore_errors=True)
    miss = [i for i in ids if not os.path.exists(f'{ROOT}/assets/foto/{i}.webp')]
    assert not miss, miss
    open(ROOT + '/tools/foto-artifact.txt', 'w').write(','.join(ids) + '\n')
    print(len(ids), 'fotografii pentru artifact,', sum(os.path.getsize(f'{ROOT}/assets/foto/{i}.webp') for i in ids), 'bytes')
asyncio.run(main())
