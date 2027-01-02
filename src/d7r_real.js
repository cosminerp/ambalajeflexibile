/* ===================== AMBALAJUL ÎN REALITATE (v3.5) =====================
   Fiecare șablon ilustrat are poza lui „în context” (assets/foto/<cod>.webp, 384 px, din loturile atelierului Ambalab):
   o vede clientul în galerie și pe prima pagină. Poza mare se desenează la cerere, în browser, cu motorul foto al atelierului
   (src/vendor/photo.js; texturile, ~6 MB, în assets/foto/textures.js, se încarcă o singură dată, la prima poză mare):
   ambalajul în mână sau în magazin, ori pe masă, la rezoluție mare, cu numele și culorile clientului, pe produsul ales.
   Tot aici: fotografia designului din editor (Previzualizare → În realitate / Pe masă). */
const FOTO_DIR = IMG['foto/'] || '';
const FOTO_RX = /^A2-(PC|SM|SB|SI|MR|MS|CS)-\d{4}$/;
const FOTO_IDS = IMG['foto/ids'] ? new Set(String(IMG['foto/ids']).split(',')) : null;    // artifactul are doar o parte din poze ca fișiere
const hasFotoFile = e => !!(FOTO_DIR && e && e.src === 'm' && FOTO_RX.test(e.id || '') && (!FOTO_IDS || FOTO_IDS.has(e.id)));
const fotoUrl = e => FOTO_DIR + e.id + '.webp';
const REAL = {p:null, q:Promise.resolve(), pend:0};
const realOk = () => typeof AmbalabPhoto === 'function' && !!IMG['foto/textures'] && !!AB;
/* se poate arăta o fotografie: fișierul gata făcut sau una desenată pe loc (și cu numele clientului) */
const fotoOk = e => !!(e && e.src === 'm' && e.m && (hasFotoFile(e) || realOk()));
const hasFoto = fotoOk;
/* texturile (pungile fotografiate și fundalurile), citite ca text: fișierul nu se execută */
function realLoad(){
  if(globalThis.AMBALAB_REELS) return Promise.resolve(true);
  if(REAL.p) return REAL.p;
  return REAL.p = (async () => {
    if(!realOk()) throw new Error('Fotografia realistă nu e disponibilă în această variantă a site-ului.');
    const r = await fetch(IMG['foto/textures']); if(!r.ok) throw new Error('Fotografiile nu s-au încărcat (HTTP ' + r.status + ').');
    const t = await r.text(), o = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
    if(!o || typeof o !== 'object' || !o['masters/0.png']) throw new Error('Fișierul cu fotografii e incomplet.');
    globalThis.AMBALAB_REELS = o;
    return true;
  })().catch(er => { REAL.p = null; throw er; });
}
/* modelul motorului pentru poza unui șablon, cu numele clientului; pe alt produs: desenul, folia și culorile șablonului, geometria produsului */
const RDES = ['colors','verso','art','sector','brand','line','tag','backLine','layout','font','continuous','scale','delta','phaseX','phaseY','density','lane','seed','pal','base','clear','color','f','rc'];
function realModel(e, prod, ov){
  const m = tplModel(e, ov);
  if(!prod || prod === e.prod) return m;
  const c = TFAM.indexOf(prod); if(c < 0) return m;
  const t = AB.model(c, (e.m.i || 0) % 1000), d = {};
  for(const k of RDES) if(m[k] != null) d[k] = Array.isArray(m[k]) ? m[k].slice() : m[k];
  return Object.assign({}, t, d);
}
/* o poză o dată (munca e pe procesorul clientului); cererile vechi se sar */
function realPhoto(m, N, mode, back, svgIn){
  REAL.pend++;
  const job = REAL.q.then(async () => { await realLoad(); await new Promise(r => setTimeout(r, 20)); return AmbalabPhoto(m, N, mode !== 'masa', false, back ? 1 : 0, svgIn); });
  REAL.q = job.catch(() => {}).finally(() => { REAL.pend--; });
  return job;
}

/* ---------- fotografiile mici (carduri): fișierul sau, unde nu e ori când clientul și-a scris numele, desenate pe loc ---------- */
const LIVE = {q:[], busy:false, io:null, url:new Map(), gen:0};
const liveKey = (e, ov) => e.k + '|' + (ov ? (ov.brand || '') + '|' + (ov.line || '') : '');
function cardFoto(e, ov){
  ov = ov === undefined ? tplOv(e) : ov;
  if(!ov && hasFotoFile(e)) return `<img class="tci" src="${esc(fotoUrl(e))}" alt="" width="384" height="384" loading="lazy" decoding="async">`;
  const u = LIVE.url.get(liveKey(e, ov));
  if(u) return `<img class="tci" src="${u}" alt="" width="384" height="384" decoding="async">`;
  return `<span class="tci-w" data-live="${esc(e.k)}">${tplProdSvg(e, {ov})}</span>`;            // desenul, până e gata fotografia
}
function liveScan(root){
  if(!realOk() || !root) return;
  if(!LIVE.io) LIVE.io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for(const x of es) if(x.isIntersecting){ LIVE.io.unobserve(x.target); LIVE.q.push(x.target); } livePump(); }, {rootMargin:'250px'}) : null;
  root.querySelectorAll('[data-live]').forEach(el => { if(LIVE.io) LIVE.io.observe(el); else LIVE.q.push(el); });
  if(!LIVE.io) livePump();
}
async function livePump(){
  if(LIVE.busy) return; LIVE.busy = true;
  try{
    await realLoad();
    while(LIVE.q.length){
      while(REAL.pend) await new Promise(r => setTimeout(r, 120));                          // întâi poza mare din previzualizare
      const el = LIVE.q.shift(); if(!el.isConnected || !el.dataset.live) continue;
      const e = tplEntry(el.dataset.live); if(!e || !e.m) continue;
      const ov = tplOv(e), k = liveKey(e, ov);
      let u = LIVE.url.get(k);
      if(!u){
        const N = Math.max(192, Math.min(480, Math.round((el.clientWidth || 180) * Math.min(2, devicePixelRatio || 1) / 8) * 8));
        const cv = await AmbalabPhoto(realModel(e, e.prod, ov), N, true, false, 0);
        try{ u = cv.toDataURL('image/webp', .88); }catch(er){ u = ''; }                      // adresă data: (ca restul imaginilor din pagină), nu blob:
        if(u && u.length > 64){ LIVE.url.set(k, u); if(LIVE.url.size > 300){ const k0 = LIVE.url.keys().next().value; LIVE.url.delete(k0); } } else u = '';
      }
      if(u && el.isConnected && el.dataset.live){ const im = document.createElement('img'); im.className = 'tci live'; im.alt = ''; im.width = 384; im.height = 384; im.src = u; el.replaceWith(im); }
      await new Promise(r => setTimeout(r, 0));
    }
  }catch(er){ LIVE.q = []; }                                                                // fără fotografii (rețea): rămân desenele
  finally{ LIVE.busy = false; }
}
/* rezoluția: cât cere ecranul (până la 2× pe ecranele dense), între 480 și 1.254 px (cât au fotografiile de bază) */
const realN = box => { const s = Math.min(box.clientWidth || 600, box.clientHeight || box.clientWidth || 600), d = Math.min(2, devicePixelRatio || 1); return Math.max(480, Math.min(1254, Math.round(s*d/6)*6)); };

/* ---------- previzualizarea unui șablon: fotografia mare ---------- */
const TPR = {mode:'ctx', tok:0};
function tpvRealHtml(e){
  if(e.src !== 'm' || !(realOk() || hasFotoFile(e))) return '';
  const b = (k, n) => `<button type="button" data-tpvmode="${k}" aria-pressed="${TPR.mode === k}">${n}</button>`;
  return `<div class="sseg tpv-modes" role="group" aria-label="Cum vezi ambalajul">${b('ctx', 'În realitate')}${realOk() ? b('masa', 'Pe masă') : ''}${b('desen', 'Desenul')}</div>`;
}
async function tpvReal(e, ov){
  const st = gal$('tpvStage'); if(!st) return;
  const tok = ++TPR.tok, prod = TPV.prod || e.prod, same = prod === e.prod && !ov && TPV.side === 'f';
  const alt = `${tplCap(e)} pe ${(GPS[prod] || prod).toLowerCase()}, fotografie`;
  st.classList.add('real', 'busy');
  // întâi poza gata făcută (același produs, fără nume schimbat), apoi cea mare, desenată acum
  if(same && hasFotoFile(e) && TPR.mode === 'ctx') st.innerHTML = `<img class="tpv-img" src="${esc(fotoUrl(e))}" alt="${esc(alt)}" width="384" height="384">`;
  else if(!st.querySelector('canvas')) st.innerHTML = `<div class="tpv-wait">${tplProdSvg(e, {prod, side:TPV.side, ov})}</div>`;
  if(!realOk()){ st.classList.remove('busy'); return; }
  let note = st.querySelector('.tpv-load'); if(!note){ note = document.createElement('p'); note.className = 'tpv-load'; note.setAttribute('role', 'status'); st.appendChild(note); }
  note.textContent = globalThis.AMBALAB_REELS ? 'Se desenează fotografia la rezoluție mare…' : 'Se încarcă fotografiile (o singură dată)…';
  try{
    const cv = await realPhoto(realModel(e, prod, ov), realN(st), TPR.mode, TPV.side === 'b');
    if(tok !== TPR.tok || !gal$('tpvStage')) return;
    cv.className = 'tpv-img'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', alt);
    st.replaceChildren(cv);
  }catch(er){ if(tok === TPR.tok){ const n = st.querySelector('.tpv-load'); if(n) n.textContent = 'Fotografia mare nu s-a putut desena aici. Vezi „Desenul”.'; } }
  finally{ if(tok === TPR.tok) st.classList.remove('busy'); }
}

/* ---------- designul din editor, fotografiat ---------- */
/* fața ca desen pătrat cât lățimea ambalajului, centrat pe zona de tipar; textele devin contururi (fonturile nu intră într-o imagine SVG) */
async function realFaceSvg(k){
  const g = geo(), pr = g.pr[k] || g.pr.f;
  if(!C[k].getObjects().some(o => o.visible !== false)) return null;
  try{ await outlineTexts(); }catch(er){}
  let body = ''; try{ body = designSvg(k); } finally { clearOutlines(); }
  const cy = pr.y + pr.h/2, side = g.W;
  return {svg:`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 ${cy - side/2} ${side} ${side}" width="1000" height="1000">${body}</svg>`, cy, W:g.W, H:g.H};
}
/* un model al motorului pentru produsul curent, ca „ramă” (poza: mâna, magazinul, masa); culoarea foliei e a clientului */
function realShell(c, mode){
  let i0 = 0;
  if(mode !== 'masa') for(let i = 0; i < 200; i++){ const t = AB.model(c, i); if(t.hero >= 0){ i0 = i; break; } }
  return AB.model(c, i0);
}
async function realDesignPhoto(mode, k, N){
  if(!realOk()) throw new Error('Fotografia realistă nu e disponibilă în această variantă a site-ului.');
  const c = TFAM.indexOf(S.prod); if(c < 0) throw new Error('Fotografia realistă nu e pregătită pentru acest produs.');
  const f = await realFaceSvg(k); if(!f) throw new Error('Fața e goală: pune un șablon, o siglă sau un text, apoi revino.');
  const F = filmFor(S), hex = filmRender(F), clear = /transparent/.test(S.film || '');
  const m = Object.assign({}, realShell(c, mode), {base:/^#[0-9a-f]{6}$/i.test(hex) ? hex : '#ffffff', clear, continuous:false, scl:1, centre:f.cy / f.H, w:Math.round(f.W), h:Math.round(f.H)});
  return realPhoto(m, N, mode, k === 'b', f.svg);
}

ROOT.addEventListener('click', e => {
  const md = e.target.closest('[data-tpvmode]');
  if(md){ TPR.mode = md.dataset.tpvmode; document.querySelectorAll('[data-tpvmode]').forEach(b => b.setAttribute('aria-pressed', b === md)); tpvDraw(); }
});
