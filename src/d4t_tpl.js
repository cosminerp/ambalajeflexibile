/* ===================== MODELE GATA DE PERSONALIZAT =====================
   Două colecții primite de la Electric, fără dubluri:
   • motorul Ambalab2 (src/vendor/ambalab2.js): 8 familii × 1.000 de modele ilustrate, generate din cod.
     Modelele identice ca desen (aceeași ilustrație, compoziție, font, culori și folie, doar alt nume) apar o singură dată.
   • 600 de sigle într-o culoare sau două (assets/tpl/c0…c5.js: gzip în base64), câte 100 pe familie, încărcate la cerere.
   Modelul nu se pune ca imagine: se desface în elemente vectoriale (texte editabile, ilustrație, cadru), cu cernelurile potrivite,
   iar marca, sloganul, fontul, compoziția și culorile se schimbă din panoul Modelul ales (se regenerează din motor). */
const AB = globalThis.Ambalab2 || null;
const TFAM = ['plic','maieu','banana','sac','menajer','snur','folie','coltar'];   // ordinea familiilor din motor (PC SM SB SI MR MS FL CS)
const TCON = ['plic','maieu','banana','sac','menajer','snur'];                     // colecția de sigle: c0…c5
/* domeniile (cele 70 din motor și cele 60 din sigle), strânse în grupe ușor de răsfoit */
const TGRP = [
  ['Pâine și dulciuri', ['Brutării','Patiserii','Cofetării','Deserturi fine','Deserturi','Ateliere de paste']],
  ['Fast-food', ['Restaurante rapide','Shaormerii','Șaorma','Kebab','Burgeri','Pizzerii','Pizza','Cartofi prăjiți','Cartofi','Tacos','Rotiserii','Rotiserie','Sandvișuri','Meniu mixt']],
  ['Restaurante și cafenele', ['Restaurante','Cafenele','Cafea de specialitate','Cafea și ceai','Ceaiuri','Hoteluri']],
  ['Alimentar și piață', ['Ferme avicole','Măcelării','Băcănii','Lăptării','Magazine italiene','Magazine românești în diaspora','Fructării','Aprozare','Pescării','Stupine','Producători locali','Produse alimentare','Magazine alimentare','Agricultură','Furaje']],
  ['Modă și frumusețe', ['Îmbrăcăminte','Încălțăminte','Cosmetice','Bijuterii','Optică','Modă italiană','Îngrijire personală','Îngrijire','Textile','Ateliere textile','Lumânări și parfumuri','Farmacii']],
  ['Magazine și cadouri', ['Centre comerciale','Librării','Librării și papetării','Cărți','Papetărie creativă','Jucării','Copii și jucării','Cadouri și surprize','Florării','Flori și plante','Accesorii electronice','Obiecte pentru casă','Textile de casă','Artă și ilustrație','Muzică și discuri','Magazine','Produse pentru animale','Magazine pentru animale','Mărci proprii','Benzinării']],
  ['Bricolaj, casă și grădină', ['Magazine de bricolaj','Tâmplărie','Covoare','Mobilă','Grădinărit','Echipamente și unelte','Industrie','Peleți și rumeguș']],
  ['Curierat și online', ['Curierat urban','Livrare colete','Comerț online','Depozite','Transport și logistică','Logistică','Depozitare și ambalare','Birouri']],
  ['Sărbători, sport, turism', ['Crăciun','Sărbători de iarnă','Paște','Tradiții românești','Festivaluri de muzică','Evenimente sportive','Evenimente','Turism','Călătorii','Drumeție','Camping','Accesorii de plajă','Sport și mișcare','Sport','Ciclism']],
  ['Mediu și instituții', ['Primării','Instituții','Colectare sticlă','Hârtie și carton','Plastic și metal','Deșeuri mixte','Parcuri și grădini','Voluntariat','Curățenie birouri','Curățenie','Spălătorii']]
];
const TGRPOF = {}; TGRP.forEach(([, l], i) => l.forEach(s => { TGRPOF[s] = i; }));
/* numele domeniilor așa cum le vede clientul: magazinele de bricolaj (materiale, scule) în loc de „construcții” */
const SECREN = {'Bricolaj și construcții':'Magazine de bricolaj', 'Construcții':'Magazine de bricolaj'};
const secN = s => SECREN[s] || s;
const grpOf = s => TGRPOF[s] ?? TGRP.length;
const grpName = i => (TGRP[i] || ['Altele'])[0];
/* fonturile motorului (AL0…AL5) → familiile din editor; textele rămân editabile cu același desen de literă */
const TFONT = [{f:'DM Sans', w:700}, {f:'Fraunces', w:700}, {f:'Oswald', w:700}, {f:'Lora', w:700, s:'italic'}, {f:'Space Grotesk', w:700}, {f:'DM Sans', w:400}];
const TP = {m:{}, c:{}, cp:{}, faces:null, woff:{}, ot:{}, name:'', line:'', seq:0};
const tplOn = () => !!AB && CFG.tpl?.on !== 0;
const tplHidden = () => new Set(((CFG.tpl || {}).hide) || []);
const tplFamOn = (src, prod) => { const off = ((CFG.tpl || {}).off) || []; return !off.includes(src + ':' + prod); };
/* fonturile: o singură dată, din motor (SVG-ul cu fonturi incluse le are în @font-face) */
function tplFaces(){
  if(TP.faces) return TP.faces;
  TP.faces = (async () => {
    if(!AB || !document.fonts || typeof FontFace === 'undefined') return;
    // toate cele 5 fonturi ale motorului: câte un model pentru fiecare font (SVG-ul include doar fonturile pe care le folosește)
    let css = ''; const need = new Set([0, 1, 2, 3, 4]);
    for(let i = 0; i < 400 && need.size; i++){ const m = AB.model(0, i); if(need.has(+m.font)){ need.delete(+m.font); css += AB.svg(m, 0, 'piece', true); } }
    const re = /font-family:AL(\d);src:url\(data:font\/woff;base64,([A-Za-z0-9+/=]+)\)/g, seen = new Set();
    let mm; const adds = [];
    while((mm = re.exec(css))){
      if(seen.has(+mm[1])) continue; seen.add(+mm[1]);
      const i = +mm[1], b64 = mm[2], bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      TP.woff[i] = bin.buffer;
      adds.push(new FontFace('AL' + i, bin.buffer).load().then(f => document.fonts.add(f)).catch(() => {}));
      const F = TFONT[i];
      // Fraunces și Lora nu sunt în fonturile interfeței: le înregistrăm cu numele lor, ca textele din model să rămână editabile
      if(F && (F.f === 'Fraunces' || F.f === 'Lora' || F.f === 'Oswald')) adds.push(new FontFace(F.f, bin.buffer, {weight:String(F.w), style:F.s || 'normal'}).load().then(f => document.fonts.add(f)).catch(() => {}));
    }
    await Promise.all(adds);
    try{ fabric.util.clearFabricFontCache(); }catch(e){}
  })().catch(() => {});
  return TP.faces;
}
/* contururile literelor pentru clișee: fontul inclus în motor, fără să-l mai cerem din rețea */
function tplOtFont(fam, w, st){
  const i = TFONT.findIndex(F => F.f === fam && (F.s || 'normal') === st && Math.abs(F.w - w) <= 100);
  if(i < 0 || !TP.woff[i] || typeof opentype === 'undefined') return null;
  if(!TP.ot[i]) TP.ot[i] = typeof abFont === 'function' ? abFont(i) : (() => { try{ return opentype.parse(TP.woff[i].slice(0)); }catch(e){ return null; } })();   // cu formele de litere obligatorii (ca în randările atelierului)
  return TP.ot[i];
}

/* ===================== CATALOGUL ===================== */
function tplMotorList(prod){
  if(!AB || !tplFamOn('m', prod)) return [];
  const c = TFAM.indexOf(prod); if(c < 0) return [];
  if(TP.m[prod]) return TP.m[prod];
  const seen = new Set(), out = [];
  for(let i = 0; i < 1000; i++){
    const m = AB.model(c, i);
    const sig = [m.art, m.layout, m.font, m.colors.join(','), m.base, m.continuous, m.density].join('|');
    if(seen.has(sig)) continue; seen.add(sig);                                   // același desen, alt nume: o singură dată
    out.push({k:'m:' + m.id, src:'m', prod, id:m.id, m, sec:secN(m.sector), grp:grpOf(secN(m.sector)), brand:m.brand, line:m.line, n:m.colors.length, colors:m.colors,
      base:m.base, film:m.color, inner:m.inner, w:m.w, h:m.h, litri:m.litri, scl:m.scl, centre:m.centre, verso:m.verso.length > 0, cont:!!m.continuous});
  }
  return TP.m[prod] = out;
}
function tplConLoad(prod){
  const c = TCON.indexOf(prod);
  if(c < 0 || !tplFamOn('c', prod)){ if(c >= 0 && !TP.c[prod]) TP.c[prod] = []; return Promise.resolve([]); }   // colecția oprită: nimic de încărcat
  if(TP.cp[prod]) return TP.cp[prod];
  TP.cp[prod] = (async () => {
    const url = IMG['tpl/c' + c];
    if(!url) return TP.c[prod] = [];
    const r = await fetch(url); if(!r.ok) throw new Error('HTTP ' + r.status);
    let buf;
    if(/^data:/.test(url)) buf = new Uint8Array(await r.arrayBuffer());
    else { const t = await r.text(); buf = Uint8Array.from(atob(t.slice(t.indexOf('"') + 1, t.lastIndexOf('"'))), ch => ch.charCodeAt(0)); }   // fișierul .js: gzip în base64, citit ca text (nu se execută)
    // unele servere trimit fișierul .gz cu Content-Encoding: gzip și browserul îl dezarhivează singur
    const gz = buf[0] === 0x1f && buf[1] === 0x8b;
    if(gz && typeof DecompressionStream === 'undefined') return TP.c[prod] = [];
    const arr = JSON.parse(gz ? await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text() : new TextDecoder().decode(buf));
    return TP.c[prod] = arr.map(x => ({k:'c:' + x.id, src:'c', prod, id:x.id, x, svg:x.svg, sec:secN(x.sector), grp:grpOf(secN(x.sector)), brand:x.brand, style:x.style, n:(x.colors || []).length,
      colors:x.colors || [], base:x.base, film:x.color, inner:x.inner || '', w:x.w, h:x.h, litri:x.litri || 0, scl:x.scl || .75, centre:x.centre || .55, verso:false}));
  })().catch(e => { console.warn('Colecția de sigle nu s-a încărcat:', e && e.message); return TP.c[prod] = []; });
  return TP.cp[prod];
}
/* modelele proprii încărcate din administrare (SVG curățat pe server), pe produs */
function tplOwnList(prod){ return ((CFG.tpl || {}).own || []).filter(x => (x.prods || []).includes(prod) && x.svg).map(x => ({k:'o:' + x.id, src:'o', prod, id:x.id, svg:x.svg, sec:secN(x.sector) || 'Modele Electric', grp:x.grp ?? grpOf(secN(x.sector)), brand:x.n || 'Model Electric', n:(x.colors || []).length || 1, colors:x.colors || [], base:x.base || '', film:'', w:0, h:0, scl:x.scl || .7, centre:x.centre || .55, verso:false, own:1})); }
/* câte culori are fiecare siglă din colecție, pe familie (ca să numărăm modelele tipăribile înainte de încărcare) */
const TCON_N = {plic:{1:48,2:38,3:6,4:4,5:2,6:2}, maieu:{1:48,2:38,3:6,4:4,5:2,6:2}, banana:{1:48,2:38,3:6,4:4,5:2,6:2}, sac:{1:48,2:38,3:6,4:8}, menajer:{1:57,2:43}, snur:{1:57,2:43}};
/* doar modelele care se pot tipări pe produs: cel mult atâtea culori pe față câte permite produsul (din administrare) */
const tplFits = (e, P) => (e.n || 1) <= (+P.maxInks || 6) && (!e.verso || ((e.m && e.m.verso.length) || 0) <= (+P.maxInks || 6));
function tplList(prod){
  const hid = tplHidden(), P = CFG.products[prod]; if(!P) return [];
  return tplOwnList(prod).concat(tplMotorList(prod), TP.c[prod] || []).filter(e => !hid.has(e.id) && tplFits(e, P));
}
const tplAllProds = () => TFAM.filter(p => CFG.products[p] && prodOn(CFG.products[p]));
function tplCount(prod){
  const P = CFG.products[prod]; if(!P) return 0;
  let n = tplList(prod).length;
  if(TCON.includes(prod) && tplFamOn('c', prod) && !TP.c[prod]){ const mx = +P.maxInks || 6; n += Object.entries(TCON_N[prod] || {}).reduce((a, [k, v]) => a + (+k <= mx ? v : 0), 0); }
  return n;
}
function tplTotal(){ return tplAllProds().reduce((a, p) => a + tplCount(p), 0); }
function tplEntry(k){
  if(!k) return null;
  const [src, id] = [k.slice(0, 1), k.slice(2)];
  if(src === 'm'){ const m = AB && AB.byId(id); if(!m) return null; const prod = TFAM[m.c]; return tplMotorList(prod).find(e => e.id === id) || Object.assign({}, tplMotorList(prod)[0] || {}, {k, id, m, brand:m.brand}); }
  for(const p of Object.keys(TP.c)) { const e = (TP.c[p] || []).find(x => x.k === k); if(e) return e; }
  for(const p of TFAM){ const e = tplOwnList(p).find(x => x.k === k); if(e) return e; }
  return null;
}
async function tplEntryAsync(k){
  let e = tplEntry(k); if(e) return e;
  if(k && k[0] === 'c'){ const fam = ({PC:'plic', SM:'maieu', SB:'banana', SI:'sac', MR:'menajer', MS:'snur'})[k.slice(2, 4)]; if(fam){ await tplConLoad(fam); e = tplEntry(k); } }
  return e;
}

/* ===================== DESENUL ===================== */
let TPU = 0;
function uniqIds(svg){ const u = 'u' + (++TPU) + '_'; return svg.replace(/\bid="([^"]+)"/g, (a, id) => `id="${u}${id}"`).replace(/(href|xlink:href)="#([^"]+)"/g, (a, at, id) => `${at}="#${u}${id}"`).replace(/url\(#([^)]+)\)/g, (a, id) => `url(#${u}${id})`); }
/* ce se schimbă la un model din motor: numele, sloganul, textul mic, fontul, compoziția, ilustrația, culorile */
function tplModel(e, ov){
  const m = Object.assign({}, e.m);
  if(ov) for(const k of ['brand','line','tag','backLine','layout','font','art','colors','verso','scale','delta']) if(ov[k] != null && ov[k] !== '') m[k] = Array.isArray(ov[k]) ? ov[k].slice() : ov[k];
  return m;
}
const TPMODE = e => 'piece';
/* SVG-ul desenului: viewBox, conținut (fără titlu și metadate) */
function tplDesign(e, side, ov, forEdit){
  let s = e.src === 'm' ? AB.svg(tplModel(e, ov), side === 'b' ? 1 : 0, TPMODE(e), false) : e.svg;
  const vb = (/viewBox="([^"]+)"/.exec(s) || [0, '0 0 1000 1000'])[1].split(/[\s,]+/).map(Number);
  s = s.replace(/<title>[\s\S]*?<\/title>/, '').replace(/<metadata>[\s\S]*?<\/metadata>/, '');
  if(forEdit) s = s.replace(/font-family="AL(\d)[^"]*"/g, (a, i) => { const F = TFONT[+i] || TFONT[0]; return `font-family="${F.f}" font-weight="${F.w}"${F.s ? ` font-style="${F.s}"` : ''}`; });
  return {svg:s, vw:vb[2] || 1000, vh:vb[3] || 1000};
}
/* mărimea din catalog cea mai apropiată de a modelului */
function tplSizeIdx(P, e){
  if(!e.w) return P.d.size || 0;
  let best = P.d.size || 0, bd = 1e9;
  P.sizes.forEach((z, i) => { const L = typeof z[2] === 'string' ? parseFloat(z[2]) : 0; const d = Math.abs(z[0] - e.w) + Math.abs(z[1] - e.h)*0.6 + (e.litri && L ? Math.abs(L - e.litri)*4 : 0); if(d < bd){ bd = d; best = i; } });
  return best;
}
/* zona sigură de tipar pentru o geometrie oarecare (ca workPr, fără banda legală) */
function workPrG(g, k){ const pr = Object.assign({}, (g.prW || g.pr)[k || 'f']), m = g.safe + 4; pr.x += m; pr.w -= 2*m; pr.y += m; pr.h -= 2*m;
  if(g.kind === 'maieu' || g.kind === 'banana'){ const top = g.kind === 'maieu' ? g.H*0.3 : g.H*0.14; pr.h -= top - pr.y; pr.y = top; }
  if(g.kind === 'menajer'){ pr.h -= (g.hem || 0) + 8 - pr.y; pr.y = (g.hem || 0) + 8; }
  return pr; }
/* unde stă desenul pe ambalaj: lățimea și centrul vertical din model (scl, centre), încadrat în zona sigură */
function tplBox(e, g, vw, vh, pr){
  const a = vh / vw;
  if(g.kind === 'folie' || e.cont){ const s = Math.min(pr.w / vw, pr.h / vh)*(g.kind === 'folie' ? 1 : 0.96); const w = vw*s, h = vh*s; return {x:pr.x + (pr.w - w)/2, y:pr.y + (pr.h - h)/2, w, h}; }
  let w = Math.min((e.scl || .8)*g.W, pr.w), h = w*a;
  if(h > pr.h){ h = pr.h; w = h/a; }
  const cy = clamp((e.centre || .55)*g.H, pr.y + h/2, pr.y + pr.h - h/2);
  return {x:pr.x + (pr.w - w)/2, y:cy - h/2, w, h};
}
/* filmul (culoarea foliei) pe care a fost desenat modelul → folia noastră: aceeași denumire, cea mai apropiată nuanță standard
   sau, dacă produsul permite, exact nuanța modelului (folie la comandă) */
const TFILMN = {'alb':'alb', 'galben':'galben', 'roșu':'rosu', 'albastru':'albastru', 'verde':'verde', 'violet':'mov', 'negru':'negru', 'transparent':'transparent', 'albastru translucid':'transparent'};
function tplFilm(e, prod){
  const P = CFG.products[prod], films = (P.films || []).filter(f => CFG.films[f] && !CFG.films[f].old);
  if(!e.base) return {film:films.includes(P.d.film) ? P.d.film : films[0]};
  const byName = TFILMN[e.film]; if(byName && films.includes(byName)) return {film:byName};
  const std = films.filter(f => f !== 'custom'); let best = std[0], bd = 1e9;
  for(const f of std){ const d = dE(lab(hexRgb(e.base)), lab(hexRgb(CFG.films[f].hex))); if(d < bd){ bd = d; best = f; } }
  if(bd > 14 && films.includes('custom')) return {film:'custom', hex:e.base};
  return {film:best};
}
const tplFilmHex = (e, o) => o && o.film ? o.film : (e.base || '#ffffff');

/* ===================== AMBALAJUL DESENAT (galerie, previzualizare) ===================== */
function tplProdSvg(e, o = {}){
  const prod = o.prod || e.prod, P = CFG.products[prod]; if(!P) return '';
  const si = tplSizeIdx(P, e), g = geoFor(prod, si), W = g.W, H = g.H, id = 'tq' + (++TP.seq);
  const film = o.filmHex || tplFilmHex(e), clear = /transparent|translucid/.test(e.film || '') && !o.filmHex;
  const d = tplDesign(e, o.side || 'f', o.ov || tplOv(e));
  const pr = workPrG(g, 'f'), cover = g.kind === 'folie' || e.cont, box = cover ? {x:0, y:0, w:W, h:H} : tplBox(e, g, d.vw, d.vh, pr);   // tiparul continuu acoperă toată bucata
  const pad = Math.max(W, H)*0.035, top = g.kind === 'folie' ? H*0.16 : 0;
  const outline = g.path + (g.holes && g.holes.length ? ' ' + g.holes.join(' ') : '');
  const inner = uniqIds(d.svg).replace(/<svg\b[^>]*>/, m => `<svg x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" viewBox="0 0 ${d.vw} ${d.vh}" preserveAspectRatio="${cover ? 'xMidYMid slice' : 'none'}" overflow="hidden">`);
  const sw = Math.max(W, H)/260;
  let extra = '';
  if(g.kind === 'menajer' && g.snur){ const hem = g.hem || 35, dh = e.x && e.x.drawhex || (e.m && e.m.drawhex) || 'f6f7f5'; extra = `<rect x="0" y="0" width="${W}" height="${hem}" fill="#000" opacity=".06"/><path d="M0 ${hem}H${W}" stroke="#000" stroke-opacity=".18" stroke-width="${sw}"/><path d="M${W*0.46} ${hem*0.5}q${W*0.04} ${hem*0.9} ${W*0.09} 0" fill="none" stroke="#${String(dh).replace('#','')}" stroke-width="${hem*0.22}" stroke-linecap="round"/>`; }
  if(g.kind === 'plic') extra = `<rect x="${W*0.04}" y="${H*0.035}" width="${W*0.92}" height="${Math.max(2, H*0.012)}" rx="1" fill="#000" opacity=".05"/>`;
  if(g.kind === 'coltar') extra = `<path d="M${W} 0L${W*0.62} 0L${W} ${H*0.38}Z" fill="#fff" opacity=".22"/><path d="M${W*0.62} 0L${W} ${H*0.38}" stroke="#000" stroke-opacity=".12" stroke-width="${sw}"/>`;
  const roll = g.kind === 'folie' ? `<rect x="${-pad*0.2}" y="${-top}" width="${W + pad*0.4}" height="${top}" rx="${top/2}" fill="${film}"/><rect x="${-pad*0.2}" y="${-top}" width="${W + pad*0.4}" height="${top}" rx="${top/2}" fill="url(#${id}r)"/>` : '';
  return `<svg class="tps" viewBox="${-pad} ${-pad - top} ${W + 2*pad} ${H + 2*pad + top}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
<defs><clipPath id="${id}c"><path d="${outline}" clip-rule="evenodd"/></clipPath>
<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".30"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".78" stop-color="#000" stop-opacity=".035"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>
<linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient></defs>
<path d="${outline}" fill-rule="evenodd" fill="${film}" ${clear ? 'fill-opacity=".72"' : ''}/>
<g clip-path="url(#${id}c)">${inner}${extra}</g>
<path d="${outline}" fill-rule="evenodd" fill="url(#${id}g)" stroke="#1d2433" stroke-opacity=".16" stroke-width="${sw}"/>${roll}</svg>`;
}
/* desenul singur (generatorul de siglă, miniaturi mici) */
function tplFlatSvg(e, o = {}){
  const d = tplDesign(e, o.side || 'f', o.ov || tplOv(e));
  return uniqIds(d.svg).replace(/<svg\b[^>]*>/, `<svg class="tpf" viewBox="0 0 ${d.vw} ${d.vh}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false" style="background:${o.bg || tplFilmHex(e)}">`);
}
/* numele și sloganul clientului, scrise o dată, apar pe toate modelele ilustrate */
function tplOv(e){ if(e.src !== 'm') return null; const o = {}; if(TP.name) o.brand = TP.name; if(TP.line) o.line = TP.line; return Object.keys(o).length ? o : null; }

/* ===================== MODELUL PE AMBALAJ: ELEMENTE EDITABILE ===================== */
function tplInk(hex, base, cache){
  hex = String(hex || '').toLowerCase();
  if(!/^#[0-9a-f]{6}$/.test(hex)) return null;
  if(base && hex === String(base).toLowerCase()) return 'gol';                     // culoarea foliei: fără cerneală
  if(cache[hex]) return cache[hex];
  const nr = nearestInk(hexRgb(hex), spotInks().filter(i => !i.custom));
  return cache[hex] = nr.d < 8 ? nr.ink.id : addCustomInk(hex, 'culoarea din modelul ales', true).id;
}
const normHex = v => { try{ const c = new fabric.Color(v); return c.getAlpha() > 0.3 ? '#' + c.toHex().toLowerCase() : null; }catch(e){ return null; } };
function tplInkAll(objs, base, cache){
  for(const o of objs) for(const l of leaves(o)){
    const f = l.fill && typeof l.fill === 'string' ? normHex(l.fill) : null, s = l.strokeWidth > 0 && l.stroke && typeof l.stroke === 'string' ? normHex(l.stroke) : null;
    if(f){ l.th = f; l.ink = tplInk(f, base, cache); } else { l.set('fill', ''); }
    if(s){ l.tsh = s; l.sink = tplInk(s, base, cache); if(!f) l.strokeOnly = 1; } else { l.set({stroke:null, strokeWidth:0}); }
    l.set({opacity:1, shadow:null});
    if(!l.ink && !l.sink) l.visible = false;
  }
}
const TTEXT = ['marca','mesaj','domeniu'];
/* SVG → elemente Fabric, pe straturi: textele separate (editabile), restul în grupuri contigue (ilustrație, cadru, motiv) */
async function tplObjects(e, side, ov, inkMap){
  await tplFaces();
  const d = tplDesign(e, side, ov, true);
  const fams = [...new Set((d.svg.match(/font-family="([^"]+)" font-weight="(\d+)"(?: font-style="(\w+)")?/g) || []))];
  await Promise.all(fams.map(x => { const m2 = /font-family="([^"]+)" font-weight="(\d+)"(?: font-style="(\w+)")?/.exec(x); return document.fonts.load(`${m2[3] || ''} ${m2[2]} 40px "${m2[1]}"`, RO_TXT).catch(() => {}); }));
  try{ fabric.util.clearFabricFontCache(); }catch(er){}
  const parsed = await new Promise(res => {
    fabric.loadSVGFromString(d.svg, (objs) => res(objs || []), (el, obj) => {
      const lay = el.closest ? el.closest('[data-layer]') : null;
      obj._lay = lay ? lay.getAttribute('data-layer') : '';
      obj._rep = !!(el.closest && el.closest('[data-layer="repetitie"]'));
      if(el.tagName && el.tagName.toLowerCase() === 'text'){ obj._tl = +el.getAttribute('textLength') || 0; obj._anc = el.getAttribute('text-anchor') || 'start'; }
    });
  });
  const base = e.base || '', cache = Object.assign({}, inkMap || {});
  const items = [];
  for(const o of parsed){
    if(o.type === 'image') continue;
    const role = o._rep || e.cont ? 'motiv' : (o.type === 'text' && TTEXT.includes(o._lay)) ? 'text' : o._lay === 'ilustratie' ? 'ilustratie' : e.src === 'm' ? 'cadru' : 'sigla';
    if(role === 'text'){
      const c = o.getCenterPoint();
      const t = new fabric.IText(String(o.text || ''), {fontFamily:o.fontFamily, fontSize:o.fontSize, fontWeight:o.fontWeight, fontStyle:o.fontStyle, charSpacing:o.charSpacing || 0,
        fill:o.fill, stroke:o.stroke, strokeWidth:o.strokeWidth || 0, paintFirst:o.paintFirst || 'fill', strokeLineJoin:'round', textAlign:'center', lineHeight:1.05,
        angle:o.angle || 0, scaleX:o.scaleX || 1, scaleY:o.scaleY || 1, skewX:o.skewX || 0, skewY:o.skewY || 0, originX:'center', originY:'center'});
      const w0 = t.width || 1;
      if(o._tl > 0) t.scaleX = (t.scaleX || 1)*(o._tl / w0);                         // textLength + spacingAndGlyphs: lățimea din model
      const anchor = o._anc === 'middle' ? c : c;
      t.setPositionByOrigin(anchor, 'center', 'center');
      t.kind = 'text'; t._role = o._lay;
      items.push({role:'text', lay:o._lay, objs:[t]});
      continue;
    }
    const last = items[items.length - 1];
    if(last && last.role === role) last.objs.push(o); else items.push({role, objs:[o]});
  }
  const flat = items.flatMap(it => it.objs);
  tplInkAll(flat, base, cache);
  const out = [];
  for(const it of items){
    const objs = it.objs.filter(o => o.visible !== false);
    if(!objs.length) continue;
    if(it.role === 'text'){ const t = objs[0]; t.meta = {tpl:{r:it.lay}}; out.push(t); continue; }
    const gr = objs.length === 1 ? objs[0] : new fabric.Group(objs, {originX:'center', originY:'center'});
    gr.kind = 'vec'; gr.meta = {tpl:{r:it.role}};
    out.push(gr);
  }
  const map = {}; for(const o of flat) for(const l of leaves(o)){ if(l.th && l.ink) map[l.th] = l.ink; if(l.tsh && l.sink) map[l.tsh] = l.sink; }
  // modelele continue (folie, colțar în bandă): repetițiile ies din pătratul desenului; le încadrăm întregi, fără să le tăiem
  const cont = out.some(o => o.meta.tpl.r === 'motiv');
  if(cont && out.length){ const cb = unionBox(out); return {objs:out, vw:cb.w, vh:cb.h, ox:cb.x, oy:cb.y, inkMap:map}; }
  return {objs:out, vw:d.vw, vh:d.vh, ox:0, oy:0, inkMap:map};
}
/* mută și scalează elementele din coordonatele desenului (vw × vh) în caseta de pe ambalaj (mm) */
function tplPlace(objs, vw, vh, box, ox = 0, oy = 0){
  const s = box.w / vw, M = [s, 0, 0, s, box.x - ox*s, box.y - oy*s];
  for(const o of objs){ fabric.util.applyTransformToObject(o, fabric.util.multiplyTransformMatrices(M, o.calcTransformMatrix())); o.setCoords(); }
}
function unionBox(objs){
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for(const o of objs){ const b = o.getBoundingRect(true, true); x0 = Math.min(x0, b.left); y0 = Math.min(y0, b.top); x1 = Math.max(x1, b.left + b.width); y1 = Math.max(y1, b.top + b.height); }
  return {x:x0, y:y0, w:Math.max(0.01, x1 - x0), h:Math.max(0.01, y1 - y0)};
}
const tplObjsOn = (k, gid) => C[k].getObjects().filter(o => o.meta && o.meta.tpl && (gid == null || o.meta.tpl.g === gid));
/* pune modelul pe o față: înlocuiește ce era acolo (mai puțin banda legală); Ctrl+Z aduce înapoi */
async function tplPutSide(e, k, ov, opts = {}){
  const res = await tplObjects(e, k, ov, opts.inkMap);
  let box;
  if(opts.box) box = opts.box;
  else if(opts.asLogo){ const pr = workPr(k), a = res.vh / res.vw; let w = pr.w*0.72, h = w*a; if(h > pr.h*0.62){ h = pr.h*0.62; w = h/a; } box = {x:pr.x + (pr.w - w)/2, y:pr.y + (pr.h - h)/2, w, h}; }
  else box = tplBox(e, geo(), res.vw, res.vh, workPr(k));
  tplPlace(res.objs, res.vw, res.vh, box, res.ox, res.oy);
  const gid = 't' + Date.now().toString(36) + (++TP.seq);
  const sample = e.src === 'm' && !(ov && ov.brand);
  for(const o of res.objs){ o.meta = Object.assign({}, o.meta, {src:`${(o.meta.tpl.r === 'text' ? 'Text' : o.meta.tpl.r === 'ilustratie' ? 'Ilustrație' : o.meta.tpl.r === 'motiv' ? 'Model continuu' : o.meta.tpl.r === 'sigla' ? 'Siglă' : 'Cadru')} · ${e.brand}`}); o.meta.tpl = Object.assign({}, o.meta.tpl, {k:e.k, g:gid});
    if(o.kind === 'text'){ delete o.meta.src; if(sample && (o.meta.tpl.r === 'marca' || o.meta.tpl.r === 'mesaj' || o.meta.tpl.r === 'domeniu')) o.meta.sample = 1; } }
  H[k].busy++;
  const keep = opts.add ? null : C[k].getObjects().filter(o => o.kind !== 'legal');
  let at = -1;
  if(opts.replace){ const old = tplObjsOn(k, opts.replace); at = old.length ? C[k].getObjects().indexOf(old[0]) : -1; old.forEach(o => C[k].remove(o)); }
  else if(keep) keep.forEach(o => C[k].remove(o));
  res.objs.forEach((o, i) => { if(at >= 0) C[k].insertAt(o, at + i); else C[k].add(o); });
  H[k].busy--;
  S.tpl = Object.assign({}, S.tpl || {}); S.tpl[k] = {k:e.k, g:gid, ov:ov || null, box, ub0:unionBox(res.objs), src:e.src};
  if(k === 'b' && !S.verso) setVerso(true, true);
  if(k === 'f') syncLegal();
  C[k].discardActiveObject(); C[k].requestRenderAll(); pushHist(k);
  purgeCustom();
  return res.objs;
}
/* configurarea produsului după model (mărime, folie, interiorul plicului); prețul se recalculează */
function tplConfigure(e, prod){
  const P = CFG.products[prod];
  S.size = tplSizeIdx(P, e);
  const f = tplFilm(e, prod);
  if(f.film === 'custom') setCustomFilm(f.hex); S.film = f.film;
  if(coexOn(prod, S.mat) && e.inner){ const inn = e.inner === 'negru' ? 'negru' : 'alb'; if(filmsIn(prod).includes(inn)) S.filmIn = inn; }
  fixFilmIn();
}
/* „Editează modelul”: proiect nou pe produsul ales, cu modelul pe față */
async function tplOpen(e, opts = {}){
  const prod = opts.prod || e.prod, P = CFG.products[prod];
  if(!P || !prodOn(P)){ toast('Produsul acestui șablon nu este disponibil acum.'); return; }
  await newProject(prod, {blank:true});
  if(prod === e.prod || (e.w && CFG.products[e.prod] && CFG.products[e.prod].kind === P.kind)) tplConfigure(e, prod); else { const f = tplFilm(e, prod); if(f.film === 'custom') setCustomFilm(f.hex); S.film = f.film; fixFilmIn(); }
  const ov = Object.assign({}, tplOv(e) || {}, opts.ov || {});
  S.name = `${NAMEP[prod] || PSHORT[prod] || P.n} ${(ov.brand || e.brand || '').trim()}`.trim().slice(0, 60); S.nameAuto = !ov.brand; $('pName').value = S.name;
  layoutPanes();
  await tplPutSide(e, 'f', Object.keys(ov).length ? ov : null);
  H.f.u = [snap('f')]; H.f.r = [];
  S.brandSample = false;
  RT = 'sabloane'; if(typeof TPS !== 'undefined'){ TPS.id = ''; TPS.all = false; } renderRight(); renderLeft(); changed();
  if(location.hash !== '#editor') location.hash = '#editor';
  if(e.src === 'm' && typeof realvSet === 'function') setTimeout(() => realvSet(true), 60);           // v3.6: ambalajul se vede întâi ca în poze
  if(e.src === 'm') setTimeout(() => { if(VIEW_NOW === 'editor' && RT === 'sabloane'){ if(PHONE()) openTool('sabloane'); const b = document.getElementById('tmBrand'); if(b && !PHONE()) b.focus({preventScroll:true}); } }, 450);
  setTimeout(() => toast(e.src === 'm' ? 'Șablonul e pe ambalaj. Îl personalizezi pas cu pas: începe cu numele firmei.' : 'Șablonul e pe ambalaj. Poți schimba culorile, mări sau muta sigla și adăuga textele tale.', 6500), 400);
}
/* din editor: modelul pe fața curentă, fără să schimbăm produsul (sau ca siglă, din generator) */
async function tplUseHere(e, opts = {}){
  const k = opts.side || S.side, ov = Object.assign({}, tplOv(e) || {}, opts.ov || {});
  const had = C[k].getObjects().some(o => o.kind !== 'legal' && !isSample(o));
  await tplPutSide(e, k, Object.keys(ov).length ? ov : null, {asLogo:opts.asLogo, add:opts.add});
  if(!opts.asLogo && e.base && S.prod === e.prod){ const f = tplFilm(e, S.prod); if(f.film !== S.film && f.film !== 'custom'){ S.film = f.film; fixFilmIn(); repaintAll(); } }
  S.brandSample = false;
  RT = 'sabloane'; if(typeof TPS !== 'undefined' && !opts.asLogo) TPS.id = ''; renderRight(); renderLeft(); changed();
  if(had) toast('Am pus șablonul în locul designului de pe această față. Ctrl+Z îl aduce înapoi.', 5000);
}
/* regenerarea din panoul „Modelul ales”: același loc, aceleași cerneluri alese de client */
async function tplRegen(k, patch){
  const st = S.tpl && S.tpl[k]; if(!st) return false;
  const e = await tplEntryAsync(st.k); if(!e || e.src !== 'm') return false;
  const old = tplObjsOn(k, st.g); if(!old.length){ delete S.tpl[k]; return false; }
  const ov = Object.assign({}, st.ov || {}, patch || {});
  const inkMap = {}; for(const o of old) for(const l of leaves(o)){ if(l.th && l.ink) inkMap[l.th] = l.ink; if(l.tsh && l.sink) inkMap[l.tsh] = l.sink; }
  if(patch && patch.colors) for(const h of Object.keys(inkMap)) if(!(patch.colors || []).some(c => c.toLowerCase() === h)) delete inkMap[h];
  const ub1 = unionBox(old), ub0 = st.ub0 || ub1, q = ub1.w / ub0.w;
  const box = {x:ub1.x + (st.box.x - ub0.x)*q, y:ub1.y + (st.box.y - ub0.y)*q, w:st.box.w*q, h:st.box.h*q};
  const keepSample = old.some(o => o.meta && o.meta.sample) && !(patch && patch.brand);
  const objs = await tplPutSide(e, k, ov, {box, replace:st.g, inkMap});
  if(!keepSample) objs.forEach(o => { if(o.meta) delete o.meta.sample; });
  S.tpl[k].ub0 = ub0; S.tpl[k].box = st.box; S.tpl[k].ub0 = unionBox(objs); S.tpl[k].box = box;
  return true;
}
/* editarea directă a unui text din model se păstrează la regenerare */
function tplTextEdited(o){
  const t = o && o.meta && o.meta.tpl; if(!t || !t.g) return;
  const k = C.f.contains(o) ? 'f' : 'b', st = S.tpl && S.tpl[k]; if(!st || st.g !== t.g) return;
  const f = {marca:'brand', mesaj:k === 'b' ? 'backLine' : 'line', domeniu:'tag'}[t.r]; if(!f) return;
  st.ov = Object.assign({}, st.ov || {}, {[f]:String(o.text || '').replace(/\s+/g, ' ').trim()});
}
/* locul ilustrației scoase („Sigla ta în locul ilustrației”): sigla încărcată intră acolo, o singură dată */
function tplSlot(){ const sl = TP.slot; TP.slot = null; return sl && sl.k === S.side ? sl : null; }
