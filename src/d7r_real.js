/* ===================== AMBALAJUL ÎN REALITATE (v3.5, v3.6) =====================
   Fiecare șablon ilustrat are poza lui „în context”, randată de atelierul Ambalab (assets/foto/<cod>.webp, 384 px, desenată
   mare și micșorată, fără zgomot): o vede clientul în galerie și pe prima pagină. Pe site pozele sunt fișiere separate;
   în artifact vin câte 24 într-un pachet JSON (assets/fp/, tools/fotopack.js), în ordinea din galerie.
   Poza mare se desenează la cerere, în browser, cu motorul foto al atelierului (src/vendor/photo.js; texturile, ~6 MB, în
   assets/foto/textures.js, o singură dată): de două ori mai mare și micșorată, ca randările atelierului, cu literele
   transformate în contururi exact ca acolo (aceleași fonturi, aceleași forme de litere). Tot aici: fotografia designului
   din editor, pe scena șablonului ales (ambalajul în mână sau în magazin), și vederea „Fotografie” din editor. */
const FOTO_DIR = IMG['foto/'] || '';
const FOTO_PK = IMG['foto/pk'] || '';                                                    // artifactul: pozele în pachete
const FOTO_RX = /^A2-(PC|SM|SB|SI|MR|MS|CS|FL)-\d{4}$/;
const PK = {map:null, ip:null, p:new Map(), url:new Map(), run:0, wait:[]};
const hasFotoFile = e => !!((FOTO_DIR || FOTO_PK) && e && e.src === 'm' && FOTO_RX.test(e.id || '') && (!PK.map || PK.map.has(e.id)));
const fotoUrl = e => FOTO_PK ? (PK.url.get(e.id) || '') : FOTO_DIR + e.id + '.webp';
const REAL = {p:null, q:Promise.resolve(), pend:0};
const realOk = () => typeof AmbalabPhoto === 'function' && !!IMG['foto/textures'] && !!AB;
/* se poate arăta o fotografie: fișierul gata făcut sau una desenată pe loc (și cu numele clientului) */
const fotoOk = e => !!(e && e.src === 'm' && e.m && (hasFotoFile(e) || realOk()));
const hasFoto = fotoOk;

/* ---------- pachetele de poze (artifact) ---------- */
function pkIndex(){
  if(!FOTO_PK) return Promise.resolve(null);
  if(PK.ip) return PK.ip;
  return PK.ip = fetch(FOTO_PK + 'index.json').then(r => { if(!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(ix => {
    const map = new Map();
    for(const [name, nums] of Object.entries(ix.p || {})){ const fam = name.split('-')[0]; for(const n of nums) map.set(`A2-${fam}-${String(n).padStart(4, '0')}`, name); }
    PK.map = map; return map;
  }).catch(er => { PK.ip = null; throw er; });
}
/* un pachet o dată (cel mult trei deodată); pozele rămân în memorie (ultimele ~900) */
async function pkLoad(name){
  if(PK.p.has(name)) return PK.p.get(name);
  const job = (async () => {
    while(PK.run >= 3) await new Promise(r => PK.wait.push(r));
    PK.run++;
    try{
      const r = await fetch(FOTO_PK + name + '.json'); if(!r.ok) throw new Error('HTTP ' + r.status);
      const o = await r.json();
      (o.ids || []).forEach((id, i) => { if(o.d && o.d[i]) PK.url.set(id, o.d[i]); });
      while(PK.url.size > 900){ const k0 = PK.url.keys().next().value; PK.url.delete(k0); for(const [n, v] of PK.p) if(v && v.has && v.has(k0)) PK.p.delete(n); }
      return new Set(o.ids || []);
    } finally { PK.run--; const w = PK.wait.shift(); if(w) w(); }
  })();
  PK.p.set(name, job); job.catch(() => PK.p.delete(name));
  return job;
}
async function pkUrl(id){
  if(!FOTO_PK) return FOTO_DIR ? FOTO_DIR + id + '.webp' : '';
  if(PK.url.has(id)) return PK.url.get(id);
  const map = await pkIndex(), name = map && map.get(id); if(!name) return '';
  await pkLoad(name);
  return PK.url.get(id) || '';
}

/* ---------- literele ca în randările atelierului ----------
   Motorul scrie textele cu fonturile AL0…AL5; atelierul le transformă în contururi (opentype.js, cu substituțiile
   obligatorii din fonturi: formele „h, m, n, s, ș” din Fraunces, ș/ț românesc). La fel aici: poza nu mai depinde de
   încărcarea fonturilor în imaginea SVG și arată literă cu literă ca fișierele atelierului. */
const OTF = {f:[], c:new Map()};
function abFont(i){
  if(OTF.f[i]) return OTF.f[i];
  if(!TP.woff[i] || typeof opentype === 'undefined') return null;
  let font = null;
  try{
    font = opentype.parse(TP.woff[i].slice(0));
    const subs = [...(font.substitution.getSingle('locl', 'latn', 'ROM ') || []), ...(font.substitution.getSingle('rvrn', 'latn') || [])];
    if(subs.length){ const map = new Map(subs.map(s => [s.sub, s.by])), look = font.charToGlyphIndex.bind(font); font.charToGlyphIndex = ch => { const g = look(ch); return map.has(g) ? map.get(g) : g; }; }
  }catch(er){ font = null; }
  return OTF.f[i] = font;
}
const ENT = {amp:'&', lt:'<', gt:'>', quot:'"', apos:"'"};
const entDec = s => s.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+);/g, (_, r) => r[0] === '#' ? String.fromCodePoint(r[1] === 'x' ? parseInt(r.slice(2), 16) : +r.slice(1)) : ENT[r]);
function abShape(i, value, px, spacing){
  const key = i + '|' + px + '|' + spacing + '|' + value;
  if(OTF.c.has(key)) return OTF.c.get(key);
  const font = abFont(i); if(!font) return null;
  const path = new opentype.Path(); let bad = false;
  const width = font.forEachGlyph(value, 0, 0, px, {script:'latn', kerning:true, features:{liga:spacing === 0, rlig:true}, letterSpacing:spacing/px}, (g, x, y, size) => {
    if(g.index === 0) bad = true; path.extend(g.getPath(x, y, size)); });
  const it = bad ? null : {width, d:path.toPathData(3)};
  if(OTF.c.size >= 1500) OTF.c.delete(OTF.c.keys().next().value);
  OTF.c.set(key, it);
  return it;
}
const ABPOS = new Set(['x', 'y', 'font-family', 'font-size', 'letter-spacing', 'text-anchor', 'textLength', 'lengthAdjust', 'transform']);
function abOutline(svg){
  if(typeof opentype === 'undefined') return svg;
  return svg.replace(/<text\b([^>]*)>([^<]*)<\/text\s*>/g, (orig, attrs, enc) => {
    const a = Object.create(null);
    const keep = attrs.replace(/\s+([\w:.-]+)\s*=\s*(["'])(.*?)\2/gs, (w, k, q, v) => { a[k] = v; return ABPOS.has(k) ? '' : w; });
    const fam = /(?:^|[\s'"])AL([0-5])\b/.exec(a['font-family'] || ''); if(!fam) return orig;
    const value = entDec(enc).normalize('NFC').replace(/[\t\n\r ]+/g, ' ').replace(/^ | $/g, ''), px = parseFloat(a['font-size']);
    if(!value || !px) return '';
    const x = parseFloat(a.x) || 0, y = parseFloat(a.y) || 0, sp = (parseFloat(a['letter-spacing']) || 0)*(/em$/.test(a['letter-spacing'] || '') ? px : 1);
    const run = abShape(+fam[1], value, px, sp); if(!run) return orig;
    if(!run.d || !(run.width > 0)) return '';
    const width = parseFloat(a.textLength) || run.width, anchor = a['text-anchor'] === 'middle' ? .5 : a['text-anchor'] === 'end' ? 1 : 0;
    const dx = +(x - width*anchor).toFixed(7), sx = +(width/run.width).toFixed(7);
    return `<path${keep} transform="${(a.transform ? a.transform + ' ' : '')}translate(${dx} ${y}) scale(${sx} 1)" d="${run.d}"/>`;
  });
}
/* desenul modelului pentru o poză: literele în contururi; fonturile intră doar dacă a rămas vreun text */
async function abPhotoSvg(m, back){
  await tplFaces();
  const s = abOutline(AB.svg(m, back ? 1 : 0, 'piece', false));
  return /<text\b/.test(s) ? abOutline(AB.svg(m, back ? 1 : 0, 'piece', true)) : s;
}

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
/* micșorarea în trepte (câte jumătate), ca o randare mare micșorată: fără zimți pe margini și fără zgomot */
function shrinkCv(src, N){
  let c = src;
  while(c.width/2 >= N*1.02){ const d = document.createElement('canvas'); d.width = d.height = Math.round(c.width/2); const x = d.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, d.width, d.height); c = d; }
  if(c.width !== N){ const d = document.createElement('canvas'); d.width = d.height = N; const x = d.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, N, N); c = d; }
  return c;
}
/* o poză o dată (munca e pe procesorul clientului); ss = de câte ori mai mare se desenează înainte de micșorare */
function realPhoto(m, N, mode, back, svgIn, ss = 2){
  REAL.pend++;
  const job = REAL.q.then(async () => {
    await realLoad();
    const svg = svgIn || await abPhotoSvg(m, back);
    await new Promise(r => setTimeout(r, 20));
    const big = Math.max(N, Math.min(2400, Math.round(N*ss/8)*8));
    const cv = await AmbalabPhoto(m, big, mode !== 'masa', false, back ? 1 : 0, svg);
    return big > N ? shrinkCv(cv, N) : cv;
  });
  REAL.q = job.catch(() => {}).finally(() => { REAL.pend--; });
  return job;
}

/* ---------- fotografiile mici (carduri): fișierul (sau pachetul) ori, când clientul și-a scris numele, desenate pe loc ---------- */
const LIVE = {q:[], busy:false, io:null, url:new Map(), gen:0};
const liveKey = (e, ov) => e.k + '|' + (ov ? (ov.brand || '') + '|' + (ov.line || '') : '');
function cardFoto(e, ov){
  ov = ov === undefined ? tplOv(e) : ov;
  if(!ov && hasFotoFile(e)){
    const u = fotoUrl(e);
    if(u) return `<img class="tci" src="${esc(u)}" alt="" width="384" height="384" loading="lazy" decoding="async">`;
    return `<span class="tci-w sk" data-pk="${esc(e.id)}" aria-hidden="true"></span>`;             // poza vine cu pachetul ei
  }
  const u = LIVE.url.get(liveKey(e, ov));
  if(u) return `<img class="tci" src="${u}" alt="" width="384" height="384" decoding="async">`;
  return `<span class="tci-w" data-live="${esc(e.k)}">${tplProdSvg(e, {ov})}</span>`;            // desenul, până e gata fotografia
}
function liveScan(root){
  if(!root) return;
  if(!LIVE.io) LIVE.io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for(const x of es) if(x.isIntersecting){ LIVE.io.unobserve(x.target); if(x.target.dataset.pk) pkFill(x.target); else LIVE.q.push(x.target); } livePump(); }, {rootMargin:'300px'}) : null;
  root.querySelectorAll('[data-pk]').forEach(el => { if(LIVE.io) LIVE.io.observe(el); else pkFill(el); });
  if(!realOk()) return;
  root.querySelectorAll('[data-live]').forEach(el => { if(LIVE.io) LIVE.io.observe(el); else LIVE.q.push(el); });
  if(!LIVE.io) livePump();
}
async function pkFill(el){
  const id = el.dataset.pk; if(!id) return;
  try{
    const u = await pkUrl(id);
    if(!u || !el.isConnected || el.dataset.pk !== id) return;
    const im = document.createElement('img'); im.className = 'tci'; im.alt = ''; im.width = 384; im.height = 384; im.decoding = 'async'; im.src = u; el.replaceWith(im);
  }catch(er){ el.classList.add('off'); }                                                  // fără rețea: rămâne cadrul gol
}
async function livePump(){
  if(LIVE.busy || !realOk()) return; LIVE.busy = true;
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
        const m = realModel(e, e.prod, ov), svg = await abPhotoSvg(m, false);
        const cv = shrinkCv(await AmbalabPhoto(m, N*2, true, false, 0, svg), N);
        try{ u = cv.toDataURL('image/webp', .88); }catch(er){ u = ''; }                      // adresă data: (ca restul imaginilor din pagină)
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
  // întâi poza gata făcută a atelierului (același produs, fără nume schimbat), apoi cea mare, desenată acum
  let u = '';
  if(same && hasFotoFile(e) && TPR.mode === 'ctx'){ u = fotoUrl(e); if(!u) try{ u = await pkUrl(e.id); }catch(er){} }
  if(tok !== TPR.tok) return;
  if(u) st.innerHTML = `<img class="tpv-img" src="${esc(u)}" alt="${esc(alt)}" width="384" height="384">`;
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
  const g = geo(), pr = g.pr[k] || g.pr.f, objs = C[k].getObjects().filter(o => o.visible !== false);
  if(!objs.length) return null;
  // pătratul cuprinde tot designul (un nume cu slogan dedesubt poate fi mai înalt decât lățimea pungii); banda legală rămâne pe ambalaj
  let y0 = 1e9, y1 = -1e9;
  for(const o of objs){ if(o.kind === 'legal') continue; const b = o.getBoundingRect(true, true); y0 = Math.min(y0, b.top); y1 = Math.max(y1, b.top + b.height); }
  if(!(y1 > y0)){ y0 = pr.y; y1 = pr.y + pr.h; }
  const cy = (y0 + y1)/2, side = Math.max(g.W, (y1 - y0)*1.04);
  try{ await outlineTexts(); }catch(er){}
  const leg = objs.filter(o => o.kind === 'legal'); leg.forEach(o => { o.visible = false; });
  let body = ''; try{ body = designSvg(k); } finally { clearOutlines(); leg.forEach(o => { o.visible = true; }); }
  return {svg:`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${(g.W - side)/2} ${cy - side/2} ${side} ${side}" width="1000" height="1000">${body}</svg>`, cy, W:g.W, H:g.H, side};
}
/* „rama” pozei (mâna, magazinul, masa): scena șablonului ales, dacă e pe același produs (poza din editor seamănă cu cea din galerie);
   altfel prima scenă a produsului. Culoarea foliei e a clientului. */
function realShell(c, mode){
  const st = S.tpl && (S.tpl[S.side] || S.tpl.f), e = st && st.k && tplEntry(st.k);
  if(e && e.src === 'm' && e.m && TFAM.indexOf(e.prod) === c && (mode === 'masa' || e.m.hero >= 0)) return AB.model(c, (e.m.i || 0) % 1000);
  let i0 = 0;
  if(mode !== 'masa') for(let i = 0; i < 200; i++){ const t = AB.model(c, i); if(t.hero >= 0){ i0 = i; break; } }
  return AB.model(c, i0);
}
async function realDesignPhoto(mode, k, N, ss = 2){
  if(!realOk()) throw new Error('Fotografia realistă nu e disponibilă în această variantă a site-ului.');
  const c = TFAM.indexOf(S.prod); if(c < 0) throw new Error('Fotografia realistă nu e pregătită pentru acest produs.');
  const f = await realFaceSvg(k); if(!f) throw new Error('Fața e goală: pune un șablon, o siglă sau un text, apoi revino.');
  const F = filmFor(S), hex = filmRender(F), clear = /transparent/.test(S.film || '');
  const m = Object.assign({}, realShell(c, mode), {base:/^#[0-9a-f]{6}$/i.test(hex) ? hex : '#ffffff', clear, continuous:false, scl:(f.side || f.W)/f.W, centre:f.cy / f.H, w:Math.round(f.W), h:Math.round(f.H)});
  return realPhoto(m, N, mode, k === 'b', f.svg, ss);
}

/* ---------- editorul: vederea „Fotografie” (v3.6) ----------
   Când intră dintr-un șablon, clientul își vede ambalajul ca în poze (în mână, în magazin), nu desenul: fiecare schimbare
   din pașii șablonului se vede pe fotografie (întâi repede, apoi la rezoluție mare). „Desen” arată planșa pe care muți
   și mărești elementele; un clic pe fotografie duce tot acolo. */
const REALV = {on:false, seq:0, t:0, t2:0};
const realvOk = () => { const P = CFG.products[S.prod]; return realOk() && TFAM.includes(S.prod) && !!P && P.kind !== 'folie'; };
function realvSync(){
  const on = REALV.on && realvOk(), el = $('sreal'), st = $('stage');
  if(el) el.hidden = !on;
  if(st) st.classList.toggle('photo', on);
  document.querySelectorAll('[data-realv]').forEach(b => { if(b.closest('#realSeg')) b.setAttribute('aria-pressed', String((b.dataset.realv === '1') === on)); });
  const sg = $('realSeg'); if(sg) sg.hidden = !realvOk();
}
function realvSet(on){
  REALV.on = !!on && realvOk(); clearTimeout(REALV.t); clearTimeout(REALV.t2); REALV.seq++;
  realvSync();
  if(REALV.on){ if(cv().getActiveObject()){ cv().discardActiveObject(); cv().requestRenderAll(); } realvDraw(false); }
}
function realvKick(){ if(!REALV.on || VIEW_NOW !== 'editor') return; clearTimeout(REALV.t); clearTimeout(REALV.t2); REALV.t = setTimeout(() => realvDraw(false), 380); }
async function realvDraw(fine){
  const el = $('sreal'); if(!el || !REALV.on || !realvOk()) return;
  const seq = ++REALV.seq, box = el.querySelector('.srw'), k = S.side === 'b' && twoSides() ? 'b' : 'f';
  const N = Math.max(480, Math.min(1254, Math.round(Math.min(box.clientWidth || 700, box.clientHeight || 700) * Math.min(2, devicePixelRatio || 1) / 8) * 8));
  el.classList.add('busy');
  const msg = el.querySelector('.srm'); if(msg) msg.textContent = globalThis.AMBALAB_REELS ? 'Se actualizează fotografia…' : 'Se încarcă fotografiile (o singură dată)…';
  try{
    const c = await realDesignPhoto('ctx', k, N, fine ? 2 : 1);
    if(seq !== REALV.seq || !REALV.on) return;
    c.className = 'srcv'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Fotografie simulată: ${S.name}${k === 'b' ? ', verso' : ''}`);
    box.replaceChildren(c);
    if(!fine) REALV.t2 = setTimeout(() => realvDraw(true), 650);
  }catch(er){
    if(seq === REALV.seq && msg) msg.textContent = er.message || 'Fotografia nu s-a putut desena aici. Lucrează pe „Desen”.';
  } finally { if(seq === REALV.seq) el.classList.remove('busy'); }
}

ROOT.addEventListener('click', e => {
  const md = e.target.closest('[data-tpvmode]');
  if(md){ TPR.mode = md.dataset.tpvmode; document.querySelectorAll('[data-tpvmode]').forEach(b => b.setAttribute('aria-pressed', b === md)); tpvDraw(); return; }
  const rv = e.target.closest('[data-realv]');
  if(rv){ realvSet(rv.dataset.realv === '1'); if(rv.dataset.realv === '0' && rv.closest('#sreal')) toast('Pe desen muți, mărești sau ștergi orice element. „Fotografie” te duce înapoi.', 4500); return; }
  if(e.target.closest('#sreal .srw')){ realvSet(false); toast('Pe desen muți, mărești sau ștergi orice element. „Fotografie” te duce înapoi.', 4500); }
});
for(const k of ['f','b']) C[k].on('selection:created', () => { if(REALV.on) realvSet(false); });     // un element ales: se lucrează pe desen
addEventListener('resize', () => { if(REALV.on) realvKick(); });
