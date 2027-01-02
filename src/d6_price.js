
/* ===================== CLIȘEE, PREȚ, VERIFICĂRI ===================== */
const SIDE_N = {f:'Față', b:'Verso'};
const printSides = () => S.sides === 2 ? ['f','b'] : ['f'];
function plateList(){ return plateListFor(printSides()); }
function plateListFor(sides){
  const list = [];
  for(const k of sides){
    const map = new Map();
    for(const o of C[k].getObjects()){
      if(o.visible === false) continue;
      const b = o.getBoundingRect(true, true);
      for(const id of objInks(o)){
        const e = map.get(id) || {x1:1e9, y1:1e9, x2:-1e9, y2:-1e9, raster:false, solid:false};
        e.x1 = Math.min(e.x1, b.left); e.y1 = Math.min(e.y1, b.top); e.x2 = Math.max(e.x2, b.left+b.width); e.y2 = Math.max(e.y2, b.top+b.height);
        if(o.kind === 'photo' && !(id === 'alb' && o.under)){ e.raster = true; const sp = (o.seps||[]).find(x => x.ink === id); if(sp && sp.ang != null) e.ang = sp.ang; } else e.solid = true;
        map.set(id, e);
      }
    }
    let i = 0;
    for(const [id, e] of map){
      const w = e.x2-e.x1, h = e.y2-e.y1, pw = w+2*CFG.plateMargin, ph = h+2*CFG.plateMargin, cm2 = pw*ph/100;
      list.push({side:k, ink:id, w, h, pw, ph, cm2, cost:Math.max(CFG.plateMin, cm2*CFG.plateCm2), raster:e.raster, solid:e.solid, ang:e.raster ? (e.ang ?? ANG[i++ % ANG.length]) : null});
    }
  }
  return list;
}
/* suplimentul pentru folie subțire: sub grosimea standard a produsului (P.thin.ref), lei/kg la fiecare 5 µm */
function thinKg(P, thick){ const T = P && P.thin; if(!T || !(+T.kg > 0) || !(+T.ref > 0) || thick >= +T.ref) return 0; return Math.ceil((+T.ref - thick)/5 - 1e-9) * +T.kg; }
function calc(qty, pl, o={}){
  const P = CFG.products[S.prod], matId = o.mat || S.mat, M = CFG.mats[matId] || CFG.mats.ldpe, F = filmFor(Object.assign({prod:S.prod}, curFilm(), {mat:matId})), V = CFG.verso || {};
  const thick = o.thick || S.thick;
  const grams = gramsFor(P, S.size, matId, thick, S.var);            // g pe bucată (la folie: pe un raport)
  const kgUnit = P.unit === 'kg';
  const pieces = kgUnit ? Math.round(qty*1000/Math.max(grams, 0.01)) : qty;
  const thinAdd = thinKg(P, thick);                                 // folie sub grosimea standard: lei/kg în plus la fiecare 5 µm
  const kgPrice = M.kg + (F.colShare || 0)*CFG.colorFilm + thinAdd;  // la plicul coextrudat, fiecare strat colorat e jumătate din folie
  const mat = grams/1000 * kgPrice * (1 + CFG.scrap/100);
  const conv = kgUnit ? P.conv*grams/1000 : P.conv/1000;
  const tape = P.kind === 'plic' ? (P.sizes[S.size] || P.sizes[0])[0]/1000 * (CFG.tapeM || 0) : 0;
  const plates = pl || plateList(), nInk = plates.length, half = plates.filter(p => p.raster).length;
  const nF = plates.filter(p => p.side !== 'b').length, nB = nInk - nF;
  // tipar continuu (în linie): produsele marcate, o față, fără semitonuri, cel mult CFG.inline.maxInks culori
  const IL = CFG.inline || {}, inl = !!(P.inline && IL.on && nB === 0 && !half && nF > 0 && nF <= (IL.maxInks || 1));
  const pK = +CFG.printKg || 0;                                       // folia la rolă: tiparul se plătește pe kg, pentru fiecare culoare
  const print = inl ? (+IL.per1000 || 0)/1000 : kgUnit ? (nF*pK + half*pK*CFG.halftone/100)*grams/1000 : (nF*CFG.printInk + nB*(V.printInk ?? CFG.printInk) + half*CFG.printInk*CFG.halftone/100)/1000 + (nB ? (V.per1000 || 0)/1000 : 0);
  const VV = (P.vars || []).find(v => v.id === S.var), varAdd = VV ? (+VV.add || 0)/1000 : 0;   // ex. șnurul la sacul menajer, lei/1000 buc
  const varU = mat + conv + print + tape + varAdd;
  const newInks = new Set(plates.map(p => p.ink).filter(id => inkById(id)?.custom)).size;
  const platesCost = plates.reduce((s,p) => s+p.cost, 0);
  const setup = inl ? (+IL.setup || 0) : nF*CFG.setupInk + nB*(V.setupInk ?? CFG.setupInk), prep = nInk ? CFG.prepress : 0, inkCost = newInks*CFG.newInk, versoFix = nB ? (V.fix || 0) : 0, filmFix = F.custom ? (+CFG.customFilmFix || 0) : 0;
  const fixed = prep + setup + platesCost + inkCost + versoFix + filmFix;
  const disc = (S.btd && P.btd) ? CFG.btdPct/100 : 0;
  let pu = (varU*(1+CFG.margin/100) + (pieces > 0 ? fixed*(1+CFG.marginFix/100)/pieces : 0)) * (1-disc);
  const tierD = tierDiscFor(P, qty), promo = clamp(+((CFG.promo || {}).pct) || 0, 0, 90);          // politica de prețuri: treapta de cantitate și campania
  pu *= (1 - tierD/100) * (1 - promo/100);
  if(typeof DIST !== 'undefined' && DIST && !API && DIST.disc > 0) pu *= 1 - DIST.disc/100;   // demonstrația: prețul distribuitorului de probă (pe site îl calculează serverul)
  let unit = kgUnit ? pu*pieces/Math.max(qty,1) : pu;
  unit = Math.round(unit*10000)/10000;
  const net = unit*qty, vat = net*CFG.vat/100;
  const kg = kgUnit ? qty : grams*qty/1000;
  return {grams, kg, pieces, kgPrice, thinAdd, mat, conv, tape, varAdd, filmFix, print, varU, fixed, prep, setup, versoFix, platesCost, inkCost, newInks, plates, nInk, nB, half, disc, tierDisc:tierD, promo, unit, net, vat, gross:net+vat, unitName:kgUnit ? 'kg' : 'buc', inline:inl};
}
/* reducerea treptei de cantitate: cea mai mare treaptă atinsă (tierDisc[i] e procentul pentru tiers[i]) */
function tierDiscFor(P, qty){ const t = P.tiers || [], d = P.tierDisc || []; let v = 0; t.forEach((q, i) => { if(qty >= q) v = +d[i] || 0; }); return clamp(v, 0, 90); }
/* toleranța de cantitate, pentru toate locurile unde clientul vede cantitatea (preț, coș, comandă, fișă, bun de tipar) */
function tolTxt(kind){
  const T = CFG.tol || {}, p = +T.pct || 0, d = +T.disc || 0; if(!p) return '';
  if(kind === 'short') return `±${p}% față de comandă`;
  if(kind === 'spec') return `±${p}%; diferența în minus se returnează, cantitatea în plus se facturează ${d ? `cu ${nf(d, 0)}% reducere` : 'cu reducere'}`;
  return `Cantitatea livrată poate ieși cu până la ${p}% mai mare sau mai mică decât comanda. Diferența în minus ți-o returnăm, iar cantitatea în plus o facturăm ${d ? `cu ${nf(d, 0)}% reducere` : 'cu reducere'}.`;
}
/* folia la rolă: metri liniari dintr-un kg și prețul informativ pe metru (lățime × grosime × densitate) */
function filmPerM(o){ const P = CFG.products[o.prod] || {}; if(P.unit !== 'kg') return null; const sz = P.sizes[o.size] || P.sizes[0], M = CFG.mats[o.mat] || {dens:0.92}; const kgm = sz[0]*o.thick*M.dens/1e6; return kgm > 0 ? {kgm, gm:kgm*1000, mkg:1/kgm} : null; }
function qtyErr(q){
  const P = CFG.products[S.prod];
  const u = P.unit === 'kg' ? 'kg' : 'bucăți';
  if(!q || q < P.moq) return `Cantitatea minimă pentru ${P.n.toLowerCase()} personalizat${P.unit === 'kg' ? 'ă' : ''} este ${ni(P.moq)} ${u}.`;
  if(q % P.step) return `Cantitatea se comandă din ${ni(P.step)} în ${ni(P.step)} ${u}. Încearcă ${ni(Math.ceil(q/P.step)*P.step)}.`;
  return '';
}
function leafScale(l){ let sx = l.scaleX||1, sy = l.scaleY||1, g = l.group; while(g){ sx *= g.scaleX||1; sy *= g.scaleY||1; g = g.group; } return {sx, sy}; }
/* elementul cade (măcar parțial) în afara conturului real: decupajul maieului, gaura bananei, decupajul șnurului */
const CUTX = document.createElement('canvas').getContext('2d');
function cutHit(g, b, k){
  if(!['maieu','banana','menajer'].includes(g.kind)) return false;
  const p = new Path2D(g.path + ' ' + g.holes.join(' '));
  for(let i = 0; i <= 6; i++) for(let j = 0; j <= 6; j++){
    const x = b.left + b.width*i/6, y = b.top + b.height*j/6;
    if(x > 1 && x < g.W - 1 && y > 1 && y < g.H - 1 && !CUTX.isPointInPath(p, x, y, 'evenodd')) return true;
  }
  return false;
}
function checks(pl){
  const out = [], P = CFG.products[S.prod], g = geo(), film = filmFor(S), filmL = lab(hexRgb(film.hex));
  const nm = o => ({text:'Textul „'+String(o.text||'').slice(0,18)+'”', shape:'O formă', icon:'O iconiță', logo:'Logo-ul', qr:'Codul QR', vec:'Grafica încărcată', photo:'Fotografia', legal:'Banda legală'}[o.kind] || 'Un element');
  const legal = C.f.getObjects().find(o => o.kind === 'legal'), lb = legal && legal.getBoundingRect(true, true);
  let any = false;
  for(const k of printSides()){
    const pr = g.pr[k], objs = C[k].getObjects().filter(o => o.visible !== false);
    if(objs.length) any = true;
    let outside = 0, thinN = 0, smallT = [];
    for(const o of objs){
      const b = o.getBoundingRect(true, true), t = 0.6;
      if(b.left < pr.x-t || b.top < pr.y-t || b.left+b.width > pr.x+pr.w+t || b.top+b.height > pr.y+pr.h+t){ outside++; out.push({l:'e', t:`${nm(o)} iese din zona de tipar (${SIDE_N[k].toLowerCase()}). Trage-l înăuntru sau micșorează-l.`}); }
      else if(o.kind !== 'legal' && cutHit(g, b, k)) out.push({l:'w', t:`${nm(o)} intră în ${g.kind === 'maieu' ? 'decupajul dintre mânere' : g.kind === 'banana' ? 'gaura mânerului' : g.kind === 'plic' ? 'zona clapetei' : 'decupajul pentru șnur'} (${SIDE_N[k].toLowerCase()}). Partea aceea nu se tipărește: mută-l mai jos.`});
      if(o.kind !== 'legal') for(const l of leaves(o)){
        const {sx, sy} = leafScale(l);
        const mT = CFG.minTextH || 1.8, mL = CFG.minLine || 0.25;
        if((l.type === 'i-text' || l.type === 'textbox' || l.type === 'text') && l.fontSize*sy*0.7 < mT) smallT.push(String(l.text).slice(0,16));
        if(l.sink && l.sink !== 'gol' && l.strokeWidth*Math.min(sx,sy) < mL) thinN++;
      }
      if(k === 'f' && lb && o !== legal){ const b2 = b; if(b2.left < lb.left+lb.width && b2.left+b2.width > lb.left && b2.top < lb.top+lb.height && b2.top+b2.height > lb.top) out.push({l:'w', t:`${nm(o)} se suprapune cu banda legală de jos. Mută-l puțin mai sus.`}); }
      if(o.kind === 'qr' && o.getScaledWidth() < 29.5) out.push({l:'w', t:`Codul QR are ${Math.round(o.getScaledWidth())} mm. Pe folie recomandăm minimum 30 mm ca să se scaneze sigur.`});
      if(o.kind === 'photo' && film.col && !o.under) out.push({l:'w', t:'Fotografia e pe folie colorată fără alb de bază: culorile vor ieși închise.'});
      for(const l of leaves(o)) if(l.kind === 'photo'){
        const q = photoDpi(l);
        if(!okDpi(q.dpi)) out.push({l:'e', o:l, t:`Fotografia de pe ${SIDE_N[k].toLowerCase()} are ${fmtDpi(q.dpi)} dpi la ${nf(l.getScaledWidth(), 1)} × ${nf(l.getScaledHeight(), 1)} mm. Pentru tipar e nevoie de cel puțin ${MIN_DPI} dpi: micșoreaz-o la cel mult ${nf(Math.floor(Math.min(q.maxW, q.maxH*l.getScaledWidth()/l.getScaledHeight())*10)/10, 1)} mm lățime sau încarcă o imagine mai mare ori logo-ul ca vector.`});
      }
    }
    // liniile subțiri și textele mici: un singur mesaj pe față, cu numărul lor (modelele desenate pot avea zeci de linii)
    { const mT = CFG.minTextH || 1.8, mL = CFG.minLine || 0.25, sn = SIDE_N[k].toLowerCase(), u = [...new Set(smallT)];
      if(u.length) out.push({l:'w', t:u.length === 1 ? `Text prea mic pe ${sn}: „${u[0]}”. Literele mari trebuie să aibă cel puțin ${nf(mT, 1)} mm.` : `${u.length} texte prea mici pe ${sn} (${u.slice(0, 3).map(x => `„${x}”`).join(', ')}${u.length > 3 ? '…' : ''}). Literele mari trebuie să aibă cel puțin ${nf(mT, 1)} mm.`});
      if(thinN) out.push({l:'w', t:thinN === 1 ? `O linie de pe ${sn} e mai subțire de ${nf(mL, 2)} mm și se poate rupe la tipar.` : `${thinN} linii de pe ${sn} sunt mai subțiri de ${nf(mL, 2)} mm și se pot rupe la tipar. Mărește grafica sau îngroașă liniile.`}); }
    const inks = sideInks(k);
    if(inks.length > P.maxInks) out.push({l:'e', t:`${SIDE_N[k]}: ${inks.length} culori. Pentru ${P.n.toLowerCase()} tipărim cel mult ${P.maxInks} pe o față.`});
    for(const id of inks){
      const ink = inkById(id); if(!ink) continue;
      if(dE(lab(hexRgb(ink.hex)), filmL) < 12) out.push({l:'w', t:`${ink.n} pe folie ${film.n.toLowerCase()} aproape nu se vede (${SIDE_N[k].toLowerCase()}).`});
    }
    if(objs.length && !outside) out.push({l:'o', t:`${SIDE_N[k]}: toate elementele sunt în zona de tipar.`});
  }
  const tot = pl.length;
  if(tot > CFG.stations) out.push({l:'e', t:`Ai ${tot} culori pe față și verso împreună. Mașina flexo are ${CFG.stations} stații de culoare.`});
  else if(tot) out.push({l:'o', t:`${tot} ${tot===1?'clișeu':'clișee'} din ${CFG.stations} stații de culoare.`});
  if(!S.verso && C.b.getObjects().some(o => o.visible !== false)) out.push({l:'w', t:'Ai grafică pe verso, dar tiparul pe verso e oprit, deci nu se tipărește. Pornește „Tipar verso” dacă vrei să se tipărească.'});
  // modelul de exemplu (numele și grafica de pornire) nu se comandă din greșeală: îl semnalăm până îl înlocuiești sau îl păstrezi explicit
  { const smp = sampleLeft(); if(smp) out.push({l:'w', act:'sample', t:`Pe ambalaj e încă modelul de exemplu${smp.name ? ` („${smp.name}”)` : ''}. Pune sigla ta sau scrie numele firmei tale; dacă vrei chiar acest model, alege „Păstrez modelul”.`}); }
  if(P.handles && S.thick < 50) out.push({l:'w', t:`Sub 50 µm, sacoșele cu mâner nu se pot vinde în România (Legea 87/2018). Le producem doar pentru livrare în afara țării.`});
  if(bandWarn) out.push({l:'w', t:bandWarn});
  if(!C.f.getObjects().concat(S.sides === 2 ? C.b.getObjects() : []).some(o => o.kind !== 'legal')) out.push({l:'e', t:'Nu ai pus încă nimic pe ambalaj. Începe cu un șablon, un logo sau poza ta.'});
  const qe = qtyErr(S.qty); if(qe) out.push({l:'e', t:qe});
  return out.sort((a,b) => 'eow'.indexOf(a.l) - 'eow'.indexOf(b.l));
}

/* obiectele care vin din modelul de pornire și n-au fost încă înlocuite sau modificate */
function sampleObjsLeft(){ return ['f','b'].flatMap(k => (k === 'b' && S.sides !== 2) ? [] : C[k].getObjects().filter(o => o.visible !== false && o.meta && o.meta.sample)); }
function sampleLeft(){ const l = sampleObjsLeft(); if(!l.length) return null; const t = l.find(o => o.kind === 'text'); return {n:l.length, name:t ? String(t.text || '').trim().slice(0, 30) : ''}; }
/* ===================== EXPORT SVG: COMPOZIT ȘI SEPARAȚII ===================== */
function photoSvg(o, href){
  const m = o.calcTransformMatrix().map(v => +v.toFixed(5));
  return `<image transform="matrix(${m.join(' ')})" x="${-o.width/2}" y="${-o.height/2}" width="${o.width}" height="${o.height}" preserveAspectRatio="none" href="${href}"/>`;
}
function photoKO(o){ const m = o.calcTransformMatrix().map(v => +v.toFixed(5)); return `<rect transform="matrix(${m.join(' ')})" x="${-o.width/2}" y="${-o.height/2}" width="${o.width}" height="${o.height}" fill="#fff"/>`; }
/* textele devin contururi (curbe) în fișierele de tipar: furnizorul de clișee nu are nevoie de fonturi */
const OT = {}, OT_ALT = {'ț':'ţ','ţ':'ț','ș':'ş','ş':'ș','Ț':'Ţ','Ţ':'Ț','Ș':'Ş','Ş':'Ș'};
const fsId = f => String(f).toLowerCase().replace(/[^a-z0-9]+/g, '-');
function otLoad(fam, w, st, sub){
  const k = [fam, w, st, sub].join('|');
  if(!OT[k]) OT[k] = fetch(`https://cdn.jsdelivr.net/npm/@fontsource/${fsId(fam)}@5/files/${fsId(fam)}-${sub}-${w}-${st}.woff`).then(r => r.ok ? r.arrayBuffer() : null).then(b => b ? opentype.parse(b) : null).catch(() => null);
  return OT[k];
}
const OT_W = {'Playfair Display':[400,500,600,700,800,900], 'Oswald':[200,300,400,500,600,700], 'Dancing Script':[400,500,600,700], 'Caveat':[400,500,600,700], 'Merriweather':[300,400,500,600,700,800,900], 'Baloo 2':[400,500,600,700,800], 'Nunito':[200,300,400,500,600,700,800,900], 'Bebas Neue':[400], 'Anton':[400], 'Pacifico':[400], 'Lobster':[400], 'Archivo Black':[400], 'Shrikhand':[400]};
const OT_I = ['Montserrat','Poppins','Playfair Display','Raleway','Merriweather','Nunito'];
async function otFonts(fam, w, st){
  { const emb = typeof tplOtFont === 'function' ? tplOtFont(fam, w, st) : null; if(emb) return [emb]; }   // fonturile modelelor: incluse în motor
  if(st === 'italic' && !OT_I.includes(fam)) st = 'normal';
  const av = OT_W[fam] || [100,200,300,400,500,600,700,800,900];
  for(const ww of av.slice().sort((a, b) => Math.abs(a-w) - Math.abs(b-w) || b-a)){
    const a = (await Promise.all(['latin', 'latin-ext'].map(s => otLoad(fam, ww, st, s)))).filter(Boolean);
    if(a.length) return a;
  }
  return st !== 'normal' ? otFonts(fam, w, 'normal') : [];
}
async function outlineTexts(){
  if(typeof opentype === 'undefined') return false;
  if(typeof tplFaces === 'function' && AB) await tplFaces();                  // fonturile șabloanelor: cele din motor, ca în randări
  let ok = true;
  for(const k of ['f','b']) for(const o of C[k].getObjects()) for(const t of leaves(o)){
    if(!(t.type === 'i-text' || t.type === 'text' || t.type === 'textbox')) continue;
    t._olPath = null;
    const w = Math.min(900, Math.max(100, Math.round((t.fontWeight === 'bold' ? 700 : +t.fontWeight || 400)/100)*100));
    const fonts = await otFonts(t.fontFamily, w, t.fontStyle === 'italic' ? 'italic' : 'normal');
    const fb = await otFonts('Inter', w, 'normal');
    if(!fonts.length && !fb.length){ ok = false; continue; }
    let d = '', top = -t.height/2;
    for(let i = 0; i < t._textLines.length; i++){
      const hl = t.getHeightOfLine(i), base = top + hl*(1 - t._fontSizeFraction)/t.lineHeight, left = -t.width/2 + t._getLineLeftOffset(i);
      const line = t._textLines[i], cb = t.__charBounds[i] || [];
      for(let j = 0; j < line.length; j++){
        const ch = line[j]; if(!cb[j] || /\s/.test(ch)) continue;
        let c2 = ch, f = fonts.find(x => x.charToGlyphIndex(ch) > 0);
        if(!f && OT_ALT[ch]){ f = fonts.find(x => x.charToGlyphIndex(OT_ALT[ch]) > 0); if(f) c2 = OT_ALT[ch]; }
        if(!f) f = fb.find(x => x.charToGlyphIndex(ch) > 0) || fonts[0] || fb[0];
        d += f.getPath(c2, left + cb[j].left + (cb[j].kernedWidth - cb[j].width), base, t.getValueOfPropertyAt(i, j, 'fontSize') || t.fontSize).toPathData(3);
      }
      top += hl;
    }
    t._olPath = d;
  }
  return ok;
}
function clearOutlines(){ for(const k of ['f','b']) for(const o of C[k].getObjects()) for(const t of leaves(o)) delete t._olPath; }
/* textul în contururi: conturul (chenarul literelor) se desenează întâi, apoi umplerea, ca în ambalajul desenat (paint-order
   „stroke”); fără asta, chenarul gros al numelui din șabloane acoperea literele în poza din editor și în bunul de tipar (v3.6) */
{ const ts = fabric.Text.prototype._toSVG; fabric.Text.prototype._toSVG = function(){
    if(this._olPath == null) return ts.call(this);
    const st = this.getSvgStyles(true), d = this._olPath;
    if(this.paintFirst === 'stroke' && this.stroke && this.strokeWidth > 0)
      return [`\t\t<path d="${d}" style="${st.replace(/(^|;\s*)fill:\s*[^;]+;/, '$1fill: none;')}"/>\n`, `\t\t<path d="${d}" style="${st.replace(/(^|;\s*)stroke:\s*[^;]+;/, '$1stroke: none;')}"/>\n`];
    return [`\t\t<path d="${d}" style="${st}"/>\n`]; }; }
function designSvg(k, target){
  let s = '';
  for(const o of C[k].getObjects()){
    if(o.visible === false) continue;
    if(o.kind === 'photo'){
      if(!target) s += photoSvg(o, o.getSrc());
      else { const sp = (o._prod || o.seps || []).find(x => x.ink === target); s += sp ? photoSvg(o, sp.url) : photoKO(o); }
      continue;
    }
    if(target){
      for(const l of leaves(o)){
        if(l.ink) l.set('fill', l.ink === target ? '#000000' : '#ffffff');
        if(l.sink) l.set('stroke', l.sink === target ? '#000000' : '#ffffff');
        if(!l.ink && !l.strokeOnly && l.fill && l.type !== 'group') l.set('fill', '#ffffff');
      }
    }
    s += o.toSVG();
    if(target) paint(o);
  }
  return s;
}
/* suprafața tipăribilă a unei fețe, în mm: corpul; la plic, pe verso, și exteriorul clapetei (deasupra, y negativ) */
function sideBox(k){ const g = geo(), pr = g.pr[k]; return pr.y < 0 ? {x:0, y:pr.y, w:g.W, h:g.H - pr.y} : {x:0, y:0, w:g.W, h:g.H}; }
function plateSvg(p){
  const b = sideBox(p.side);
  return `<svg viewBox="0 ${b.y} ${b.w} ${b.h}" xmlns="http://www.w3.org/2000/svg" width="${b.w}mm" height="${b.h}mm"><rect y="${b.y}" width="${b.w}" height="${b.h}" fill="#fff"/>${designSvg(p.side, p.ink)}</svg>`;
}
function compositeFile(k){
  const b = sideBox(k);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${b.w}mm" height="${b.h}mm" viewBox="0 ${b.y} ${b.w} ${b.h}">\n<title>${esc(prodName())} - ${SIDE_N[k]}</title>\n${designSvg(k)}\n</svg>`;
}
/* rastru: detaliu mărit dintr-o separație, cu punctele la unghiul și liniatura clișeului */
function halftoneDetail(o, sep, ang, lpi, cb){
  const im = new Image();
  im.onload = () => {
    const mmW = o.getScaledWidth(), pxmm = im.naturalWidth / mmW, crop = 14, Z = 22, N = crop*Z;
    const src = document.createElement('canvas'); src.width = im.naturalWidth; src.height = im.naturalHeight;
    const sx = src.getContext('2d', {willReadFrequently:true}); sx.drawImage(im, 0, 0);
    const cx0 = Math.max(0, im.naturalWidth/2 - crop*pxmm/2), cy0 = Math.max(0, im.naturalHeight/2 - crop*pxmm/2);
    const data = sx.getImageData(0, 0, src.width, src.height).data;
    const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), out = x.createImageData(N, N);
    const cell = 25.4/lpi*Z, ca = Math.cos(ang*Math.PI/180), sa = Math.sin(ang*Math.PI/180);
    for(let py=0; py<N; py++) for(let px=0; px<N; px++){
      const ix = Math.min(src.width-1, Math.floor(cx0 + px/Z*pxmm)), iy = Math.min(src.height-1, Math.floor(cy0 + py/Z*pxmm));
      const cov = 1 - data[(iy*src.width+ix)*4]/255;
      const u = (px*ca + py*sa)/cell, v = (-px*sa + py*ca)/cell;
      const th = (2 - Math.cos(2*Math.PI*u) - Math.cos(2*Math.PI*v))/4;
      const on = cov > 0 && th < cov;
      const q = (py*N+px)*4, val = on ? 20 : 255; out.data[q]=out.data[q+1]=out.data[q+2]=val; out.data[q+3]=255;
    }
    x.putImageData(out, 0, 0); cb(c.toDataURL('image/png'));
  };
  im.src = sep.url;
}
