
/* ===================== ÎNCĂRCARE: VECTORIZARE ȘI SEPARARE PE CULORI ===================== */
const UP = {img:null, mode:'vec', n:2, rmbg:true, exact:false, under:true, detail:2, res:null, file:''};
function readFile(f){
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; if(/svg/.test(f.type) || /\.svg$/i.test(f.name)) r.readAsText(f); else r.readAsDataURL(f); });
}
/* PDF (și AI salvat cu compatibilitate PDF): prima pagină, randată la rezoluție mare, intră apoi pe același drum ca o imagine */
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
async function pdfToImage(f){
  await loadScript(PDFJS); const L = window.pdfjsLib; if(!L) throw new Error('Nu am putut încărca cititorul de PDF. Încearcă un fișier SVG sau PNG.');
  L.GlobalWorkerOptions.workerSrc = PDFJS.replace('pdf.min.js', 'pdf.worker.min.js');
  const doc = await L.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise, pg = await doc.getPage(1), v0 = pg.getViewport({scale:1});
  const sc = Math.min(8, 2600/Math.max(v0.width, v0.height)), v = pg.getViewport({scale:sc}), c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height);
  await pg.render({canvasContext:c.getContext('2d'), viewport:v, background:'rgba(0,0,0,0)'}).promise;
  return {url:c.toDataURL('image/png'), mm:[v0.width/72*25.4, v0.height/72*25.4]};
}
async function handleFile(f){
  if(!f) return;
  const isSvg = /svg/.test(f.type) || /\.svg$/i.test(f.name), isPdf = /pdf/.test(f.type) || /\.(pdf|ai)$/i.test(f.name);
  if(/\.(eps|cdr|psd)$/i.test(f.name)){ toast('Fișierele EPS, CDR și PSD nu se pot citi în browser. Exportă logo-ul ca PDF sau SVG (ideal) sau ca PNG mare.', 9000); return; }
  UP.file = f.name; UP.pdf = null;
  if(isPdf){
    try{ toast('Citim PDF-ul…'); const r = await pdfToImage(f); UP.pdf = r; hideToast(); const img = new Image(); img.onload = () => { UP.img = img; UP.under = !/^alb/.test(S.film); const a = autoCount(); UP.mode = a.photo ? 'cmyk' : 'vec'; UP.n = a.n; UP.autoN = true; openUpload(); }; img.src = r.url; }
    catch(e){ toast(/\.ai$/i.test(f.name) ? 'Fișierul AI nu are compatibilitate PDF. Salvează-l din Illustrator ca PDF sau SVG și încearcă din nou.' : 'PDF-ul nu a putut fi citit: ' + e.message, 9000); }
    return;
  }
  const data = await readFile(f);
  if(isSvg) return importSvg(data);
  const img = new Image();
  img.onload = () => { UP.img = img; UP.under = !/^alb/.test(S.film); const a = autoCount(); UP.mode = a.photo ? 'cmyk' : 'vec'; UP.n = a.n; UP.autoN = true; openUpload(); };
  img.onerror = () => toast('Nu am putut citi imaginea.');
  img.src = data;
}
/* rezoluția raster: 300 dpi pe ambele axe, la mărimea fizică finală, verificată pe valoarea exactă (fără rotunjire) */
const MIN_DPI = 300, PHOTO_MAX = 6000;
function rasterDpi(pw, ph, wmm, hmm){ const dx = pw / (wmm/25.4), dy = ph / (hmm/25.4); return {dx, dy, dpi:Math.min(dx, dy), maxW:pw/MIN_DPI*25.4, maxH:ph/MIN_DPI*25.4}; }
const okDpi = d => d >= MIN_DPI - 1e-9;         // valoarea exactă; toleranța acoperă doar erorile de calcul în virgulă mobilă
const fmtDpi = d => (Math.round(d) >= MIN_DPI && !okDpi(d)) ? (Math.floor(d*10)/10).toFixed(1).replace('.', ',') : String(Math.round(d));
/* sursa de producție a unei fotografii: originalul (nu previzualizarea), limitat la PHOTO_MAX px pe latura mare */
function photoSrcPx(o){ const m = o.meta || {}, ow = m.ow || o.width, oh = m.oh || o.height, s = Math.min(1, PHOTO_MAX/Math.max(ow, oh)); return {w:Math.round(ow*s), h:Math.round(oh*s)}; }
function photoDpi(o){ const px = photoSrcPx(o); return rasterDpi(px.w, px.h, o.getScaledWidth(), o.getScaledHeight()); }
/* separațiile de producție, refăcute din original înainte de trimiterea comenzii (aceleași cerneluri ca în editor) */
async function prodPhotoSeps(){
  const done = [];
  for(const k of ['f','b']) for(const o of C[k].getObjects()) for(const l of leaves(o)){
    if(l.kind !== 'photo' || !l.orig) continue;
    const im = await imgOf(l.orig); if(!im) throw new Error('Nu am putut citi fotografia originală pentru clișee. Încarc-o din nou.');
    const px = photoSrcPx(l), c = document.createElement('canvas'); c.width = px.w; c.height = px.h;
    const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(im, 0, 0, px.w, px.h);
    const d = x.getImageData(0, 0, px.w, px.h); if(l.meta && l.meta.rmbg) removeBg(d);
    const inks = (l.inks || []).filter(i => i !== 'alb' || !l.under).map(inkById).filter(Boolean), sep = separate(d, inks);
    l._prod = inks.map((ink, i) => ({ink:ink.id, url:plateImg(sep, i)}));
    if(l.under) l._prod.push({ink:'alb', url:plateImg(sep, 0, true)});
    l._prodPx = px; done.push(l);
  }
  return done;
}
function clearProdSeps(){ for(const k of ['f','b']) for(const o of C[k].getObjects()) for(const l of leaves(o)){ delete l._prod; delete l._prodPx; } }
function imgData(maxSide){
  const im = UP.img, s = Math.min(1, maxSide / Math.max(im.naturalWidth, im.naturalHeight));
  const w = Math.max(1, Math.round(im.naturalWidth*s)), h = Math.max(1, Math.round(im.naturalHeight*s));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(im, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h);
  if(UP.rmbg) removeBg(d);
  return d;
}
/* câte culori are logo-ul: culorile plate distincte (fără marginile netezite și fără alb pe folie deschisă) */
function dominantColors(d){
  const p = d.data, bins = new Map(); let tot = 0;
  for(let i=0;i<p.length;i+=4){ if(p[i+3] < 128) continue; tot++; const k = (p[i]>>3)<<10 | (p[i+1]>>3)<<5 | (p[i+2]>>3); bins.set(k, (bins.get(k)||0)+1); }
  const arr = [...bins.entries()].sort((a,b) => b[1]-a[1]), cols = [];
  let covered = 0;
  for(const [k,c] of arr){
    const rgb = [((k>>10)&31)*8+4, ((k>>5)&31)*8+4, (k&31)*8+4], L = lab(rgb);
    const near = cols.find(x => dE(x.L, L) < 20);
    if(near){ if(dE(near.L, L) < 8){ near.w += c; covered += c; } continue; }
    if(!tot || c / tot < 0.012 || cols.length >= 16) continue;
    cols.push({L, rgb, w:c}); covered += c;
  }
  return {cols, tot, bins:bins.size, flat:tot ? covered/tot : 1};
}
function autoCount(){
  const r = dominantColors(imgData(180));
  if(!r.tot) return {n:1, photo:false};
  const filmLight = lab(hexRgb(filmFor(S).hex))[0] > 80, inks = new Set();
  for(const c of r.cols){ if(filmLight && c.L[0] > 93 && Math.hypot(c.L[1], c.L[2]) < 8) continue; inks.add(nearestInk(c.rgb, spotInks().filter(i => !i.custom)).ink.id); }
  const photo = (r.bins > 900 && r.flat < 0.7) || r.cols.length > 9;
  return {n:clamp(inks.size || 1, 1, Math.min(6, CFG.products[S.prod].maxInks || 6)), photo};
}
/* fundalul = culoarea dominantă de pe margini; devine transparent */
function removeBg(d){
  const {width:w, height:h, data:p} = d, cnt = new Map();
  const edge = (x,y) => { const i = (y*w+x)*4; if(p[i+3] < 128) return; const k = (p[i]>>4)+','+(p[i+1]>>4)+','+(p[i+2]>>4); cnt.set(k, (cnt.get(k)||0)+1); };
  for(let x=0;x<w;x++){ edge(x,0); edge(x,h-1); } for(let y=0;y<h;y++){ edge(0,y); edge(w-1,y); }
  let best = null, bn = 0; for(const [k,v] of cnt) if(v > bn){ bn = v; best = k; }
  if(!best || bn < (w+h)*0.5) return;
  const bc = best.split(',').map(v => v*16+8), L0 = lab(bc);
  for(let i=0;i<p.length;i+=4){ if(p[i+3] < 128) continue; if(dE(lab([p[i],p[i+1],p[i+2]]), L0) < 14) p[i+3] = 0; }
}

/* potrivire culori la cerneluri: cel mult n cerneluri */
function mapColors(list, n, exact, auto){
  // list: [{rgb:[r,g,b], w:pondere}]
  const pool = spotInks().filter(i => !i.custom);
  const filmLight = lab(hexRgb(filmFor(S).hex))[0] > 80, gol = new Set();
  let groups = new Map();
  for(const it of list){
    // pe folie deschisă, albul din logo rămâne folia (fără cerneală)
    if(filmLight && lab(it.rgb)[0] > 93 && Math.hypot(lab(it.rgb)[1], lab(it.rgb)[2]) < 8){ gol.add(it); continue; }
    let ink;
    if(exact){ const nr = nearestInk(it.rgb, pool); ink = nr.d < 6 ? nr.ink : {hex:rgbHex(...it.rgb), _new:1}; }
    else ink = nearestInk(it.rgb, pool).ink;
    const key = ink._new ? ink.hex : ink.id;
    const gr = groups.get(key) || {ink, w:0, items:[]}; gr.w += it.w; gr.items.push(it); groups.set(key, gr);
  }
  let arr = [...groups.values()].sort((a,b) => b.w - a.w);
  // unește culorile exacte foarte apropiate între ele
  if(exact){ const kept=[]; for(const g of arr){ const k = kept.find(x => dE(lab(hexRgb(x.ink.hex)), lab(hexRgb(g.ink.hex))) < 10); if(k){ k.w+=g.w; k.items.push(...g.items); } else kept.push(g); } arr = kept; }
  const keep = arr.slice(0, Math.max(1, n)), drop = arr.slice(Math.max(1, n));
  for(const g of drop){ let best = keep[0], bd = 1e9; for(const k of keep){ const d = dE(lab(hexRgb(k.ink.hex)), lab(hexRgb(g.ink.hex))); if(d < bd){ bd = d; best = k; } } best.items.push(...g.items); }
  const res = new Map();
  for(const it of gol) res.set(it, 'gol');
  for(const k of keep){ const ink = k.ink._new ? addCustomInk(k.ink.hex, 'după logo-ul clientului', auto) : k.ink; for(const it of k.items) res.set(it, ink.id); }
  return res;
}
function colorOf(v){
  if(!v || v === 'none' || v === 'transparent') return null;
  if(typeof v === 'object' && v.colorStops) v = v.colorStops[0]?.color;
  if(typeof v !== 'string') return null;
  const c = new fabric.Color(v); if(c.getAlpha() < 0.3) return null;
  return c.getSource().slice(0,3);
}
function vecFilter(objs){ return objs.filter(o => (o.opacity ?? 1) > 0.5 && colorOf(o.fill)); }
function vecFromObjects(objs, n, exact, auto){
  const items = [], ls = [];
  for(const o of objs){
    for(const l of leaves(o)){
      const f = colorOf(l.fill), s = l.strokeWidth > 0 ? colorOf(l.stroke) : null;
      const bb = l.getBoundingRect ? (l.width||1)*(l.height||1) : 1;
      if(f){ const it = {rgb:f, w:bb, l, t:'f'}; items.push(it); }
      if(s){ const it = {rgb:s, w:bb*0.1, l, t:'s'}; items.push(it); }
      ls.push(l);
    }
  }
  const m = mapColors(items, n, exact, auto);
  for(const it of items){ if(it.t === 'f') it.l.ink = m.get(it); else { it.l.sink = m.get(it); if(!colorOf(it.l.fill)) it.l.strokeOnly = 1; } }
  for(const l of ls){ if(!l.ink && !l.sink){ l.visible = false; } l.set({opacity:1, shadow:null}); if(!l.ink) l.set('fill', ''); if(!l.sink) l.set({stroke:null, strokeWidth:0}); }
}
function importSvg(text){
  fabric.loadSVGFromString(text, (objs, opts) => {
    if(!objs || !objs.length){ toast('Fișierul SVG nu conține forme pe care să le putem tipări.'); return; }
    objs = objs.filter(o => o.type !== 'image');
    vecFromObjects(objs, CFG.products[S.prod].maxInks, false);
    const g = new fabric.Group(objs.filter(o => o.visible !== false), {originX:'center', originY:'center'});
    g.kind = 'vec'; g.meta = {src:UP.file}; paint(g);
    const pr = geo().pr[S.side], sl = tplSlot(); if(sl) sizeTo(g, sl.w, sl.h, sl.x, sl.y); else sizeTo(g, pr.w*0.6, pr.h*0.5, pr.x+pr.w/2, pr.y+pr.h/2);
    replaceSample(g); addToSide(g);
    toast('Am adăugat grafica vectorială. Culorile au fost potrivite la cernelurile noastre.');
    refreshCtx();
  });
}
/* vectorizare raster → SVG cu ImageTracer */
function traceVector(){
  const d = imgData(560);
  const hasA = (() => { for(let i=3;i<d.data.length;i+=4) if(d.data[i] < 128) return true; return false; })();
  // paleta o stabilim noi (culorile dominante ale logo-ului), nu cuantizarea aleatorie: fiecare culoare plată rămâne separată
  const dom = dominantColors(d).cols;
  for(let i=0;i<d.data.length;i+=4) if(d.data[i+3] < 128){ d.data[i] = d.data[i+1] = d.data[i+2] = d.data[i+3] = 0; } else d.data[i+3] = 255;
  const pal = dom.map(c => ({r:c.rgb[0], g:c.rgb[1], b:c.rgb[2], a:255})); if(hasA || !pal.length) pal.push({r:0, g:0, b:0, a:0});
  const opts = {pal, numberofcolors: pal.length, colorquantcycles:1, mincolorratio:0, pathomit:[16,10,6,3][UP.detail] ?? 6, ltres:[2,1,0.6,0.3][UP.detail] ?? 1, qtres:[2,1,0.6,0.3][UP.detail] ?? 1, blurradius:UP.detail < 2 ? 2 : 0, blurdelta:30, strokewidth:0, linefilter:true, rightangleenhance:true, roundcoords:1, viewbox:true, colorsampling:2};
  const td = ImageTracer.imagedataToTracedata(d, opts);
  const svg = ImageTracer.getsvgstring(td, opts);
  return {svg, w:d.width, h:d.height};
}
/* separare fotografie pe cerneluri.
   Modelul de tipar: fiecare cerneală acoperă fracția a din suprafață (punct de rastru), iar lumina trece prin straturi:
   R = Π (1 - a·(1 - T)). Căutăm pentru fiecare pixel acoperirile a (0..1) care reproduc cel mai bine culoarea. */
function inkModel(inks){ return inks.map(i => ({k:hexRgb(i.hex).map(c => 1 - Math.max(lin(c), 0.006)), pen:i.id === 'negru' ? 0.002 : 0.012})); }
const DLUT = new Float32Array(256); for(let i=0;i<256;i++) DLUT[i] = -Math.log10(Math.max(lin(i), 0.004));
function solvePix(t0, t1, t2, M, a, F, iters){
  const n = M.length; let s0 = 0, s1 = 0, s2 = 0;
  for(let i=0;i<n;i++){ const k = M[i].k, ai = a[i]; const f0 = -Math.log10(1-ai*k[0]), f1 = -Math.log10(1-ai*k[1]), f2 = -Math.log10(1-ai*k[2]); F[i*3]=f0; F[i*3+1]=f1; F[i*3+2]=f2; s0+=f0; s1+=f1; s2+=f2; }
  for(let it=0; it<iters; it++) for(let i=0;i<n;i++){
    const k = M[i].k, j = i*3;
    const r0 = t0-(s0-F[j]), r1 = t1-(s1-F[j+1]), r2 = t2-(s2-F[j+2]);
    let ai = a[i];
    for(let nt=0; nt<2; nt++){
      const d0 = 1-ai*k[0], d1 = 1-ai*k[1], d2 = 1-ai*k[2];
      const p0 = k[0]/(Math.LN10*d0), p1 = k[1]/(Math.LN10*d1), p2 = k[2]/(Math.LN10*d2);
      const g = p0*(-Math.log10(d0)-r0) + p1*(-Math.log10(d1)-r1) + p2*(-Math.log10(d2)-r2) + M[i].pen;
      const h = p0*p0 + p1*p1 + p2*p2 + 1e-6;
      ai = clamp(ai - g/h, 0, 1);
    }
    const f0 = -Math.log10(1-ai*k[0]), f1 = -Math.log10(1-ai*k[1]), f2 = -Math.log10(1-ai*k[2]);
    s0 += f0-F[j]; s1 += f1-F[j+1]; s2 += f2-F[j+2]; F[j]=f0; F[j+1]=f1; F[j+2]=f2; a[i] = ai;
  }
  return (s0-t0)**2 + (s1-t1)**2 + (s2-t2)**2;
}
function separate(d, inks){
  const W = d.width, Hh = d.height, N = W*Hh, p = d.data, n = inks.length, M = inkModel(inks);
  const cov = inks.map(() => new Float32Array(N)), alpha = new Uint8Array(N);
  const a = new Float64Array(n), F = new Float64Array(n*3);
  const minD = CFG.minDot/100, maxD = CFG.maxDot/100;
  for(let k=0;k<N;k++){
    const q = k*4; if(p[q+3] < 128) continue; alpha[k] = 1;
    a.fill(0); solvePix(DLUT[p[q]], DLUT[p[q+1]], DLUT[p[q+2]], M, a, F, 8);
    for(let i=0;i<n;i++){ let v = a[i]; if(v < minD/2) v = 0; else if(v < minD) v = minD; else if(v > maxD) v = 1; cov[i][k] = v; }
  }
  return {cov, alpha, W, H:Hh};
}
/* alegerea cernelurilor pentru „culorile ei”: adăugăm pe rând cerneala care reduce cel mai mult eroarea */
function pickPhotoInks(d, n, exact){
  const p = d.data, smp = [];
  const step = Math.max(1, Math.floor(d.width*d.height/1500));
  for(let k=0;k<d.width*d.height;k+=step){ const q=k*4; if(p[q+3] < 128) continue; smp.push([DLUT[p[q]], DLUT[p[q+1]], DLUT[p[q+2]], p[q], p[q+1], p[q+2]]); }
  if(!smp.length) return [inkById('negru')];
  let pool = allInks().filter(i => !i.custom && i.id !== 'alb');
  if(exact){
    // candidați noi: culorile dominante ale pozei, saturate (k-means în Lab)
    const pts = smp.map(s => lab([s[3], s[4], s[5]])), K = Math.min(8, pts.length);
    let cen = []; for(let i=0;i<K;i++) cen.push(pts[Math.floor((i+0.5)*pts.length/K)].slice());
    for(let it=0; it<10; it++){
      const sum = cen.map(() => [0,0,0,0]);
      for(const pt of pts){ let bi=0, bd=1e9; for(let i=0;i<K;i++){ const dd = dE(pt, cen[i]); if(dd<bd){ bd=dd; bi=i; } } const s=sum[bi]; s[0]+=pt[0]; s[1]+=pt[1]; s[2]+=pt[2]; s[3]++; }
      cen = cen.map((c,i) => sum[i][3] ? [sum[i][0]/sum[i][3], sum[i][1]/sum[i][3], sum[i][2]/sum[i][3]] : c);
    }
    pool = pool.concat(cen.filter(c => c[0] < 92).map((c,i) => ({id:'_n'+i, hex:rgbHex(...labToRgb([Math.min(c[0], 70), c[1]*1.5, c[2]*1.5])), _new:1})));
  }
  const chosen = [], a = new Float64Array(8), F = new Float64Array(24);
  const err = set => { const M = inkModel(set); let e = 0; for(const s of smp){ a.fill(0); e += solvePix(s[0], s[1], s[2], M, a, F, 4); } return e; };
  while(chosen.length < n){
    let best = null, be = 1e18;
    for(const c of pool){ if(chosen.includes(c)) continue; const e = err(chosen.concat([c])); if(e < be){ be = e; best = c; } }
    if(!best) break; chosen.push(best);
  }
  return chosen;
}
function labToRgb([L,a,b]){
  let y=(L+16)/116, x=a/500+y, z=y-b/200;
  const f = t => t**3 > 0.008856 ? t**3 : (t-16/116)/7.787;
  x=f(x)*0.95047; y=f(y); z=f(z)*1.08883;
  const r = 3.2406*x-1.5372*y-0.4986*z, g=-0.9689*x+1.8758*y+0.0415*z, bl=0.0557*x-0.2040*y+1.0570*z;
  return [r,g,bl].map(v => clamp(unlin(clamp(v,0,1)),0,255));
}
/* simularea tiparului: suprapunere cerneluri transparente pe suport */
function simulate(sep, inks, under){
  const {W, H:Hh, cov, alpha} = sep, c = document.createElement('canvas'); c.width = W; c.height = Hh;
  const x = c.getContext('2d'), im = x.createImageData(W, Hh), o = im.data;
  const T = inks.map(i => hexRgb(i.hex).map(lin));
  const film = hexRgb(filmFor(S).hex).map(lin), white = [0.92,0.92,0.92];
  const sub = under ? white : film;
  for(let k=0;k<W*Hh;k++){
    if(!alpha[k]) continue;
    let r = sub[0], g = sub[1], b = sub[2];
    for(let i=0;i<inks.length;i++){ const a = cov[i][k]; if(!a) continue; r *= 1-a*(1-T[i][0]); g *= 1-a*(1-T[i][1]); b *= 1-a*(1-T[i][2]); }
    const q = k*4; o[q] = unlin(r); o[q+1] = unlin(g); o[q+2] = unlin(b); o[q+3] = 255;
  }
  x.putImageData(im, 0, 0); return c;
}
function plateImg(sep, i, solid){
  const {W, H:Hh, cov, alpha} = sep, c = document.createElement('canvas'); c.width = W; c.height = Hh;
  const x = c.getContext('2d'), im = x.createImageData(W, Hh), o = im.data;
  for(let k=0;k<W*Hh;k++){
    let v = solid ? (alpha[k] && edgeIn(alpha, W, Hh, k) ? 1 : 0) : cov[i][k];
    const g = 255 - Math.round(v*255), q = k*4; o[q]=o[q+1]=o[q+2]=g; o[q+3]=255;
  }
  x.putImageData(im, 0, 0); return c.toDataURL('image/png');
}
/* albul de bază e retras cu 1 pixel ca să nu iasă de sub culori */
function edgeIn(a, W, Hh, k){ const x = k%W, y = (k/W)|0; return x>0 && y>0 && x<W-1 && y<Hh-1 && a[k-1] && a[k+1] && a[k-W] && a[k+W]; }

function runUpload(){
  const out = $('upOut'); if(!out) return;
  out.innerHTML = '<p class="small">Se calculează…</p>';
  setTimeout(() => {
    try{
      if(UP.mode === 'vec'){
        const r = traceVector(); UP.res = {type:'vec', svg:r.svg, w:r.w, h:r.h};
        fabric.loadSVGFromString(r.svg, objs => {
          objs = vecFilter(objs);
          purgeCustom();
          vecFromObjects(objs, UP.n, UP.exact, true);
          UP.res.attrs = objs.map(o => ({ink:o.ink, sink:o.sink, so:o.strokeOnly, v:o.visible !== false}));
          const inks = [...new Set(objs.filter(o => o.visible !== false).map(o => o.ink).filter(Boolean))];
          objs.forEach(paint);
          const g = new fabric.Group(objs.filter(o => o.visible !== false));
          const sc = new fabric.StaticCanvas(null, {width:r.w, height:r.h, backgroundColor:filmFor(S).hex});
          g.set({left:r.w/2, top:r.h/2, originX:'center', originY:'center'}); sc.add(g); sc.renderAll();
          const url = sc.toDataURL({format:'png'}); sc.dispose();
          UP.res.inks = inks;
          if(UP.autoN && inks.length && inks.length < UP.n){ UP.n = inks.length; const se = $('upN'); if(se) se.value = UP.n; } UP.autoN = false;
          out.innerHTML = `<div class="upv"><figure><img src="${UP.img.src}" alt="Original">Original</figure><figure><img src="${url}" alt="Vectorizat">Vectorizat pe folie, ${inks.length} ${inks.length===1?'culoare':'culori'}</figure></div>
          <h4>Clișee (câte unul pe culoare)</h4><div class="row2">${inks.map(id => `<span class="chip"><span class="dot" style="background:${inkHex(id)}"></span>${esc(inkById(id).n)} · ${esc(inkById(id).ref)}</span>`).join('')}</div>`;
        });
      } else {
        const d = imgData(520);
        let inks;
        purgeCustom();
        if(UP.mode === 'cmyk') inks = ['cyan','magenta','yellow','negru'].map(inkById);
        else inks = pickPhotoInks(d, UP.n, UP.exact).map(i => i._new ? addCustomInk(i.hex, 'după fotografia clientului', true) : i);
        const sep = separate(d, inks);
        const sim = simulate(sep, inks, UP.under);
        const plates = inks.map((ink, i) => ({ink:ink.id, url:plateImg(sep, i), ang:angFor(ink.id, inks.map(x => x.id)), lpi:CFG.lpi}));
        if(UP.under) plates.push({ink:'alb', url:plateImg(sep, 0, true), solid:1, under:1});
        UP.res = {type:'photo', url:sim.toDataURL('image/png'), w:sep.W, h:sep.H, inks:plates.map(p => p.ink), seps:plates};
        out.innerHTML = `<div class="upv"><figure><img src="${UP.img.src}" alt="Original">Original</figure><figure><img src="${UP.res.url}" alt="Simulare tipar">Simulare tipar pe folie</figure></div>
        <h4>Separația pe clișee (negru = cerneală, gri = rastru)</h4><div class="plates">${plates.map(p => `<figure><img src="${p.url}" alt=""><span class="row2"><span class="dot" style="background:${inkHex(p.ink)}"></span><b>${esc(inkById(p.ink).n)}</b></span><span class="small">${p.under ? 'alb de bază, plin' : `rastru ${p.lpi} lpi, unghi ${String(p.ang).replace('.',',')}°`}</span></figure>`).join('')}</div>`;
      }
    }catch(e){ console.error(e); out.innerHTML = `<p class="err">Nu am putut prelucra imaginea: ${esc(e.message)}</p>`; }
  }, 30);
}
/* calitatea fișierului încărcat, la mărimea la care îl punem pe ambalaj (cel mult 60% din zona de tipar) */
function uploadQualityHtml(){
  const im = UP.img; if(!im) return '';
  if(UP.pdf) return `<div class="qual g">${svgI('check',18)}<span><b>PDF citit la rezoluție mare</b>Logo-ul din PDF îl transformăm în culori de tipar; dacă e vectorial, marginile ies curate la orice mărime.</span></div>`;
  const pr = workPr(S.side), ar = im.naturalWidth/im.naturalHeight, wmm = Math.min(pr.w*0.6, pr.h*0.6*ar), q = rasterDpi(im.naturalWidth, im.naturalHeight, wmm, wmm/ar), max = Math.floor(q.maxW*10)/10;
  const dpi = fmtDpi(q.dpi), lv = okDpi(q.dpi) ? 'g' : q.dpi >= 150 ? 'y' : 'r';
  return `<div class="qual ${lv}">${svgI(lv === 'g' ? 'check' : 'alert',18)}<span><b>${lv === 'g' ? 'Imaginea e destul de mare pentru tipar' : lv === 'y' ? 'Imaginea e la limită' : 'Imaginea e prea mică pentru tipar clar'}</b>${im.naturalWidth}×${im.naturalHeight} px. Pusă la ${Math.round(wmm)} mm lățime pe ambalaj înseamnă ${dpi} dpi; pentru ${MIN_DPI} dpi poate avea cel mult ${nf(max, 1)} mm lățime.${lv === 'g' ? '' : ' Dacă ai logo-ul ca PDF sau SVG, încarcă-l pe acela: iese clar la orice mărime.'}</span></div>`;
}
function openUpload(){
  const P = CFG.products[S.prod], maxN = Math.min(6, CFG.stations);
  const body = `${uploadQualityHtml()}<div class="tabs" id="upModes">
    <button type="button" data-um="vec" aria-pressed="${UP.mode==='vec'}">Logo sau grafică (culori plate)</button>
    <button type="button" data-um="spot" aria-pressed="${UP.mode==='spot'}">Fotografie în culorile ei</button>
    <button type="button" data-um="cmyk" aria-pressed="${UP.mode==='cmyk'}">Fotografie CMYK</button></div>
    <div class="row2" style="margin-bottom:8px">
      ${UP.mode !== 'cmyk' ? `<label class="row2 small">Număr de culori <select id="upN">${Array.from({length:maxN}, (_,i) => `<option ${i+1===UP.n?'selected':''}>${i+1}</option>`).join('')}</select></label>` : ''}
      <label class="row2 small"><input type="checkbox" id="upBg" ${UP.rmbg?'checked':''}> Scoate fundalul</label>
      ${UP.mode !== 'cmyk' ? `<label class="row2 small"><input type="checkbox" id="upEx" ${UP.exact?'checked':''}> Culori exacte (cerneluri noi)</label>` : ''}
      ${UP.mode === 'vec' ? `<label class="row2 small">Detaliu <input type="range" id="upDet" min="0" max="3" value="${UP.detail}"></label>` : `<label class="row2 small"><input type="checkbox" id="upUnder" ${UP.under?'checked':''}> Alb de bază sub poză</label>`}
    </div>
    <div id="upOut"></div>
    <div class="note">${UP.mode === 'vec' ? 'Fiecare culoare devine un clișeu. Pentru tipar curat, logo-urile merg cel mai bine în 1-3 culori.' : `Fotografia se tipărește cu rastru de ${CFG.lpi} lpi: fiecare cerneală are clișeul ei, iar culorile se amestecă prin suprapunerea punctelor. Pe folie colorată sau transparentă, albul de bază face culorile să iasă corect.`} Ai ${P.maxInks > 0 ? `până la ${CFG.stations} culori pentru față și verso împreună` : ''}.</div>
    <div class="row2" style="justify-content:flex-end;margin-top:8px"><button type="button" class="btn" id="upCancel">Renunță</button><button type="button" class="btn r" id="upAdd">Pune pe ambalaj</button></div>`;
  openDlg('Pregătim imaginea pentru tipar', body);
  runUpload();
}
function addUploadResult(){
  const r = UP.res; if(!r) return;
  const pr = workPr(S.side);                      // aceeași zonă ca verdictul din dialog
  if(r.type === 'vec'){
    fabric.loadSVGFromString(r.svg, objs => {
      objs = vecFilter(objs);
      objs.forEach((o,i) => { const a = r.attrs[i] || {}; o.ink = a.ink; o.sink = a.sink; o.strokeOnly = a.so; o.visible = a.v; o.set({opacity:1}); if(!o.sink) o.set({stroke:null, strokeWidth:0}); });
      const g = new fabric.Group(objs.filter(o => o.visible !== false && (o.ink || o.sink)), {originX:'center', originY:'center'}); g.kind = 'vec'; g.meta = {src:UP.file}; paint(g);
      { const sl = tplSlot(); if(sl) sizeTo(g, sl.w, sl.h, sl.x, sl.y); else sizeTo(g, pr.w*0.6, pr.h*0.5, pr.x+pr.w/2, pr.y+pr.h/2); }
      UP.res = null; replaceSample(g); addToSide(g); closeDlg();
    });
  } else {
    fabric.Image.fromURL(r.url, im => {
      im.kind = 'photo'; im.inks = r.inks; im.seps = r.seps; im.under = !!UP.under;
      // previzualizarea are cel mult 520 px; separațiile pentru clișee se refac din original, la rezoluția lui
      im.meta = {src:UP.file, mode:UP.mode, w:r.w, h:r.h, ow:UP.img.naturalWidth, oh:UP.img.naturalHeight, rmbg:!!UP.rmbg}; im.orig = UP.img.src;
      { const sl = tplSlot(); if(sl) sizeTo(im, sl.w, sl.h, sl.x, sl.y); else sizeTo(im, pr.w*0.6, pr.h*0.6, pr.x+pr.w/2, pr.y+pr.h/2); }
      UP.res = null; replaceSample(im); addToSide(im); closeDlg();
    });
  }
}
