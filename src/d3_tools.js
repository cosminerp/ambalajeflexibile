
/* ===================== OBIECTE ȘI CERNELURI ===================== */
function leaves(o, out=[]){
  if(o.type === 'group' || o.type === 'activeSelection'){ o.getObjects().forEach(ch => leaves(ch, out)); } else out.push(o);
  return out;
}
function objInks(o, set=new Set()){
  if(o.kind === 'photo'){ (o.inks||[]).forEach(i => set.add(i)); return set; }
  for(const l of leaves(o)){ if(l.ink && l.ink !== 'gol') set.add(l.ink); if(l.sink && l.sink !== 'gol') set.add(l.sink); }
  return set;
}
function sideInks(k){ const s = new Set(); C[k].getObjects().forEach(o => objInks(o, s)); return [...s]; }
function paint(o){
  for(const l of leaves(o)){
    if(l.ink) l.set('fill', inkHex(l.ink));
    if(l.sink) l.set('stroke', inkHex(l.sink));
  }
  if(o.type === 'group') o.dirty = true;
}
function repaintAll(){ for(const k of ['f','b']){ C[k].getObjects().forEach(paint); C[k].requestRenderAll(); } }
function setInk(o, id, which){
  const ls = leaves(o);
  if(which === 'stroke'){
    for(const l of ls){ if(l.sink !== undefined && l.sink !== null || l.type === 'i-text' || l.type === 'textbox' || (l.kind === 'shape')) { l.sink = id; } }
  } else {
    for(const l of ls){
      if(l.strokeOnly){ l.sink = id; }
      else if(l.ink || l.type === 'i-text' || l.type === 'textbox' || l.type === 'path' || l.type === 'rect' || l.type === 'circle' || l.type === 'triangle' || l.type === 'polygon' || l.type === 'ellipse') l.ink = id;
    }
  }
  paint(o);
}
function prCenter(){ const pr = workPr(S.side); return {x:pr.x+pr.w/2, y:pr.y+pr.h/2, pr}; }
/* marcajul modelului de exemplu (numele și grafica de pornire): dispare când elementul e înlocuit sau scris de client */
function markSample(o){ o.meta = Object.assign({}, o.meta || {}, {sample:1}); return o; }
function replaceSample(nw){
  const k = S.side, old = C[k].getObjects().filter(o => o !== nw && o.meta && o.meta.sample && !o.meta.tpl); if(!old.length) return;   // numele din modelele galeriei rămân: le schimbă clientul
  H[k].busy++; old.forEach(o => C[k].remove(o)); H[k].busy--; S.brandSample = false;
  toast(`Am scos modelul de exemplu de pe ${k === 'f' ? 'față' : 'verso'}; sigla ta e în locul lui. Ctrl+Z îl aduce înapoi.`, 5000);
}
function unSample(o){ if(o && o.meta && o.meta.sample){ const m = Object.assign({}, o.meta); delete m.sample; o.meta = m; return true; } return false; }
/* adăugarea pe o față: când versoul trece de la alb la tipărit (prima adăugare sau copiere), întâi arătăm cât costă și cerem acordul */
const needVersoAsk = () => showTwo() && (!S.verso || !C.b.getObjects().some(o => o.visible !== false && o.kind !== 'legal'));
function addToSide(o, k = S.side){
  const go = () => { C[k].add(o); if(S.side === k){ C[k].setActiveObject(o); } C[k].requestRenderAll(); };
  if(k === 'b' && needVersoAsk()) return versoAsk([o], 'add').then(ok => { if(ok){ setVerso(true, true); go(); if(typeof renderRight === 'function') renderRight(); } return ok; });
  go(); return Promise.resolve(true);
}
function place(o, opts={}){
  const {x, y, pr} = prCenter();
  if(opts.w){ const s = opts.w / o.width; o.scale(s); }
  const b = o.getBoundingRect(true, true);
  if(b.width > pr.w*0.95 || b.height > pr.h*0.95){ const s = Math.min(pr.w*0.9/b.width, pr.h*0.9/b.height); o.scale(o.scaleX*s); }
  o.setPositionByOrigin(new fabric.Point(opts.x ?? x, opts.y ?? y), 'center', 'center');
  o.setCoords();
  if(!opts.noAdd) addToSide(o);
  return o;
}
function defInk(){ const F = filmFor(S); return F && lab(hexRgb(F.hex))[0] < 45 ? 'alb' : (S.brand.i1 || 'negru'); }
function mkText(t, o={}){
  const ink = o.ink || defInk();
  const x = new fabric.IText(t, {fontFamily:o.font || S.brand.font || 'Montserrat', fontSize:o.size || 14, fontWeight:o.weight || 700, fill:inkHex(ink), textAlign:o.align || 'center', originX:'center', originY:'center', charSpacing:o.cs || 0, lineHeight:1.1, fontStyle:o.style || 'normal'});
  x.ink = ink; x.kind = 'text'; return x;
}
function iconObj(name, ink){
  const ic = ICONS.find(i => i.n === name) || ICONS[0];
  const ps = ic.d.map(d => {
    const p = new fabric.Path(d, ic.t === 'f' ? {fill:inkHex(ink), stroke:null} : {fill:'', stroke:inkHex(ink), strokeWidth:2, strokeLineCap:'round', strokeLineJoin:'round'});
    if(ic.t === 'f') p.ink = ink; else { p.sink = ink; p.strokeOnly = 1; }
    return p;
  });
  const g = new fabric.Group(ps, {originX:'center', originY:'center'});
  g.kind = 'icon'; g.meta = {icon:name}; return g;
}
function shape(t, ink){
  const f = inkHex(ink); let o;
  if(t === 'rect') o = new fabric.Rect({width:60, height:30, fill:f});
  if(t === 'rrect') o = new fabric.Rect({width:60, height:30, rx:6, ry:6, fill:f});
  if(t === 'circle') o = new fabric.Circle({radius:20, fill:f});
  if(t === 'tri') o = new fabric.Triangle({width:40, height:36, fill:f});
  if(t === 'star'){ const pts=[]; for(let i=0;i<10;i++){ const r=i%2?9:22, a=Math.PI/5*i-Math.PI/2; pts.push({x:r*Math.cos(a), y:r*Math.sin(a)}); } o = new fabric.Polygon(pts, {fill:f}); }
  if(t === 'line'){ o = new fabric.Rect({width:80, height:1.2, fill:f}); }
  if(t === 'ring'){ o = new fabric.Circle({radius:22, fill:'', stroke:f, strokeWidth:2.5}); o.sink = ink; o.strokeOnly = 1; o.kind = 'shape'; return o; }
  if(t === 'badge'){ const pts=[]; for(let i=0;i<24;i++){ const r=i%2?20:23, a=Math.PI/12*i; pts.push({x:r*Math.cos(a), y:r*Math.sin(a)}); } o = new fabric.Polygon(pts, {fill:f}); }
  if(t === 'ribbon'){ o = new fabric.Polygon([{x:0,y:0},{x:90,y:0},{x:82,y:9},{x:90,y:18},{x:0,y:18},{x:8,y:9}], {fill:f}); }
  o.ink = ink; o.kind = 'shape'; return o;
}
function qrObj(text, ink){
  const q = qrcode(0, 'M'); q.addData(text || 'https://www.electricsrl.ro'); q.make();
  const n = q.getModuleCount(); let d = '';
  for(let r=0;r<n;r++){ let c=0; while(c<n){ if(q.isDark(r,c)){ let s=c; while(c<n && q.isDark(r,c)) c++; d += `M${s} ${r}H${c}V${r+1}H${s}Z`; } else c++; } }
  const p = new fabric.Path(d, {fill:inkHex(ink), originX:'center', originY:'center'});
  p.ink = ink; p.kind = 'qr'; p.meta = {text, n}; return p;
}

/* ===================== GENERATOR DE LOGO ===================== */
const LAYOUTS = [
  {id:'st', n:'Iconiță în stânga'},
  {id:'sus', n:'Iconiță deasupra'},
  {id:'cerc', n:'Insignă rotundă'},
  {id:'mono', n:'Monogramă'},
  {id:'banda', n:'Nume pe bandă'},
  {id:'linii', n:'Clasic cu linii'}
];
function initials(n){ return (n||'').split(/\s+/).filter(Boolean).slice(0,2).map(w => w[0]).join('').toUpperCase() || 'E'; }
function makeLogo(lay, b){
  const i1 = b.i1 || 'negru', i2 = b.i2 || i1, F = b.font || 'Montserrat';
  const name = b.name || 'Numele firmei', sl = b.slogan || '';
  const T = (t, s, ink, w=800, extra={}) => mkText(t, Object.assign({font:F, size:s, ink, weight:w}, extra));
  let parts = [];
  if(lay === 'st'){
    const ic = iconObj(b.icon, i2); ic.scaleToHeight(sl ? 26 : 20); ic.set({left:0, top:0, originX:'left', originY:'top'});
    const t = T(name, 13, i1); t.set({originX:'left', originY:'top', textAlign:'left', left:ic.getScaledWidth()+5, top:sl ? 2 : 2});
    parts = [ic, t];
    if(sl){ const s = T(sl, 5.2, i2, 500); s.set({originX:'left', originY:'top', textAlign:'left', left:t.left, top:t.top+t.getScaledHeight()+1}); parts.push(s); }
  } else if(lay === 'sus'){
    const ic = iconObj(b.icon, i2); ic.scaleToHeight(24); ic.set({left:0, top:0});
    const t = T(name, 12, i1); t.set({left:0, top:ic.getScaledHeight()/2 + 10});
    parts = [ic, t];
    if(sl){ const s = T(sl, 5, i2, 500); s.set({left:0, top:t.top + t.getScaledHeight()/2 + 4}); parts.push(s); }
  } else if(lay === 'cerc'){
    const r1 = new fabric.Circle({radius:30, fill:'', stroke:inkHex(i1), strokeWidth:2.2, originX:'center', originY:'center', left:0, top:0}); r1.sink = i1; r1.strokeOnly = 1;
    const r2 = new fabric.Circle({radius:26, fill:'', stroke:inkHex(i1), strokeWidth:0.8, originX:'center', originY:'center', left:0, top:0}); r2.sink = i1; r2.strokeOnly = 1;
    const ic = iconObj(b.icon, i2); ic.scaleToHeight(17); ic.set({left:0, top:-8});
    const short = name.length > 14 ? name.split(/\s+/).slice(0,2).join(' ') : name;
    const t = T(short.toUpperCase(), Math.min(7, 70/Math.max(6, short.length)*1.2), i1, 800, {cs:40}); t.set({left:0, top:7});
    parts = [r1, r2, ic, t];
    if(sl){ const s = T(sl.length > 26 ? sl.slice(0,26)+'…' : sl, 2.8, i2, 600); s.set({left:0, top:15}); parts.push(s); }
  } else if(lay === 'mono'){
    const sq = new fabric.Rect({width:30, height:30, rx:6, ry:6, fill:inkHex(i1), originX:'left', originY:'top', left:0, top:0}); sq.ink = i1;
    const m = T(initials(name), 15, i2 === i1 ? 'gol' : i2, 800); m.set({left:15, top:15.5});
    const t = T(name, 11, i1, 800); t.set({originX:'left', originY:'top', textAlign:'left', left:35, top: sl ? 3 : 8});
    parts = [sq, m, t];
    if(sl){ const s = T(sl, 4.6, i2, 500); s.set({originX:'left', originY:'top', textAlign:'left', left:35, top:t.top+t.getScaledHeight()+1}); parts.push(s); }
  } else if(lay === 'banda'){
    const t = T(name.toUpperCase(), 11, 'gol', 800, {cs:60});
    const w = t.getScaledWidth() + 16;
    const rb = new fabric.Polygon([{x:0,y:0},{x:w,y:0},{x:w-6,y:9},{x:w,y:18},{x:0,y:18},{x:6,y:9}], {fill:inkHex(i1), originX:'center', originY:'center', left:0, top:0}); rb.ink = i1;
    t.set({left:0, top:0.5});
    parts = [rb, t];
    const ic = iconObj(b.icon, i1); ic.scaleToHeight(16); ic.set({left:0, top:-19}); parts.unshift(ic);
    if(sl){ const s = T(sl, 4.4, i1, 600); s.set({left:0, top:16}); parts.push(s); }
  } else {
    const t = T(name, 13, i1, 800, {font:F});
    const w = t.getScaledWidth();
    const l1 = new fabric.Rect({width:w, height:0.9, fill:inkHex(i2), originX:'center', originY:'center', left:0, top:-10}); l1.ink = i2;
    const l2 = new fabric.Rect({width:w, height:0.9, fill:inkHex(i2), originX:'center', originY:'center', left:0, top:10}); l2.ink = i2;
    t.set({left:0, top:0});
    parts = [l1, t, l2];
    if(sl){ const s = T(sl.toUpperCase(), 3.6, i2, 600, {cs:120}); s.set({left:0, top:15}); parts.push(s); }
  }
  const g = new fabric.Group(parts, {originX:'center', originY:'center'});
  g.kind = 'logo'; g.meta = {layout:lay}; return g;
}

/* ===================== ȘABLOANE ===================== */
const TPLS = [
  {id:'vesel', n:'Vesel, cu iconițe', f:(pr,b) => {
    const out = [], ics = [b.icon, 'cherry', 'apple', 'flower', 'sun', 'heart'].filter((v,i,a) => a.indexOf(v) === i);
    const n = Math.max(3, Math.round(pr.w/80));
    for(let i=0;i<n*2;i++){
      const ic = iconObj(ics[i % ics.length], i%2 ? b.i2 : b.i1); const sz = Math.min(pr.w/n, pr.h/5)*0.55; ic.scaleToHeight(sz);
      const row = i < n ? 0 : 1, col = i % n;
      ic.set({left:pr.x + (col+0.5)*pr.w/n, top: row ? pr.y + pr.h - sz*0.8 : pr.y + sz*0.75, angle:(i%3-1)*14}); out.push(ic);
    }
    const t = mkText(b.name, {size:Math.min(pr.w/4.2, pr.h/4), ink:b.i1, font:b.font, weight:400}); t.set({left:pr.x+pr.w/2, top:pr.y+pr.h*0.45});
    out.push(t);
    if(b.slogan){ const s2 = mkText(b.slogan, {size:Math.min(9, pr.w/24), ink:b.i2, font:'Montserrat', weight:800}); s2.set({left:pr.x+pr.w/2, top:t.top + t.getScaledHeight()/2 + 8}); out.push(s2); }
    return out;
  }},
  {id:'centru', n:'Logo central', f:(pr,b) => [ sizeTo(makeLogo('sus', b), pr.w*0.62, pr.h*0.5, pr.x+pr.w/2, pr.y+pr.h*0.42) ]},
  {id:'contact', n:'Logo și contact', f:(pr,b) => {
    const lg = sizeTo(makeLogo('st', b), pr.w*0.78, pr.h*0.32, pr.x+pr.w/2, pr.y+pr.h*0.3);
    const band = new fabric.Rect({width:pr.w, height:Math.min(22, pr.h*0.14), fill:inkHex(b.i1), originX:'center', originY:'center'}); band.ink = b.i1; band.kind = 'shape';
    band.set({left:pr.x+pr.w/2, top:pr.y+pr.h-band.height/2});
    const t = mkText([b.phone, b.web].filter(Boolean).join('   '), {size:Math.min(7, pr.w/40), ink:'gol', font:b.font, weight:700});
    t.set({left:band.left, top:band.top});
    return [lg, band, t];
  }},
  {id:'multumim', n:'Mesaj de mulțumire', f:(pr,b) => {
    const t1 = mkText('Mulțumim\npentru comandă!', {size:Math.min(22, pr.w/9), ink:b.i1, font:b.font, weight:800});
    t1.set({left:pr.x+pr.w/2, top:pr.y+pr.h*0.36});
    const lg = sizeTo(makeLogo('st', Object.assign({}, b, {slogan:''})), pr.w*0.5, pr.h*0.14, pr.x+pr.w/2, pr.y+pr.h*0.8);
    const ic = iconObj('heart', b.i2); ic.scaleToHeight(Math.min(16, pr.h*0.08)); ic.set({left:pr.x+pr.w/2, top:pr.y+pr.h*0.12});
    return [ic, t1, lg];
  }},
  {id:'model', n:'Model repetat', f:(pr,b) => {
    const out = []; const n = Math.max(2, Math.round(pr.w/70)), m = Math.max(3, Math.round(pr.h/55));
    for(let i=0;i<m;i++) for(let j=0;j<n;j++){
      const off = i%2 ? 0.5 : 0; if(j+off > n-1) continue;
      const ic = iconObj(b.icon, i%2 ? b.i1 : b.i2); ic.scaleToHeight(Math.min(pr.w/n, pr.h/m)*0.42);
      ic.set({left:pr.x + (j+0.5+off)*pr.w/n, top:pr.y + (i+0.5)*pr.h/m, angle:-12}); out.push(ic);
    }
    const lg = sizeTo(makeLogo('banda', b), pr.w*0.7, pr.h*0.3, pr.x+pr.w/2, pr.y+pr.h/2);
    return out.filter(o => Math.hypot(o.left-lg.left, (o.top-lg.top)*1.6) > Math.max(lg.getScaledWidth(), lg.getScaledHeight())*0.62).concat([lg]);
  }},
  {id:'banda', n:'Bandă de culoare', f:(pr,b) => {
    const hb = pr.h*0.3;
    const band = new fabric.Rect({width:pr.w, height:hb, fill:inkHex(b.i1), originX:'center', originY:'center', left:pr.x+pr.w/2, top:pr.y+pr.h-hb/2}); band.ink = b.i1; band.kind = 'shape';
    const t = mkText(b.name, {size:Math.min(16, pr.w/12), ink:'gol', font:b.font}); t.set({left:band.left, top:band.top - (b.slogan ? 4 : 0)});
    const out = [band, t];
    if(b.slogan){ const s = mkText(b.slogan, {size:Math.min(6, pr.w/30), ink:'gol', font:b.font, weight:500}); s.set({left:band.left, top:t.top+t.getScaledHeight()/2+5}); out.push(s); }
    const ic = iconObj(b.icon, b.i2); ic.scaleToHeight(pr.h*0.32); ic.set({left:pr.x+pr.w/2, top:pr.y+pr.h*0.33}); out.push(ic);
    return out;
  }},
  {id:'eco', n:'Mesaj eco', f:(pr,b) => {
    const ic = iconObj('recycle', b.i2); ic.scaleToHeight(Math.min(40, pr.h*0.22)); ic.set({left:pr.x+pr.w/2, top:pr.y+pr.h*0.22});
    const t = mkText('Reutilizează-mă.\nReciclează-mă.', {size:Math.min(14, pr.w/13), ink:b.i1, font:b.font}); t.set({left:pr.x+pr.w/2, top:pr.y+pr.h*0.5});
    const lg = sizeTo(makeLogo('st', Object.assign({}, b, {slogan:''})), pr.w*0.5, pr.h*0.13, pr.x+pr.w/2, pr.y+pr.h*0.82);
    return [ic, t, lg];
  }},
  {id:'mini', n:'Minimalist', f:(pr,b) => [ sizeTo(makeLogo('linii', b), pr.w*0.5, pr.h*0.2, pr.x+pr.w/2, pr.y+pr.h*0.5) ]},
  {id:'qr', n:'Logo și cod QR', f:(pr,b) => {
    const lg = sizeTo(makeLogo('sus', b), pr.w*0.6, pr.h*0.4, pr.x+pr.w/2, pr.y+pr.h*0.3);
    const q = qrObj('https://' + (b.web || 'www.electricsrl.ro').replace(/^https?:\/\//,''), b.i1);
    const qs = Math.max(30, Math.min(pr.w*0.28, pr.h*0.25)); q.scaleToWidth(qs); q.set({left:pr.x+pr.w/2, top:pr.y+pr.h*0.7});
    const t = mkText('Scanează și comandă online', {size:Math.min(5.5, pr.w/40), ink:b.i1, font:b.font, weight:600}); t.set({left:q.left, top:q.top+qs/2+5});
    return [lg, q, t];
  }}
];
function sizeTo(o, mw, mh, x, y){ const s = Math.min(mw/o.width, mh/o.height); o.scale(s); o.set({left:x, top:y, originX:'center', originY:'center'}); o.setCoords(); return o; }
function workPr(k){ const g = geo(), pr = Object.assign({}, (g.prW || g.pr)[k]), m = g.safe + 4; pr.x += m; pr.w -= 2*m; pr.y += m; pr.h -= 2*m;
  if(g.kind === 'maieu' || g.kind === 'banana'){ const top = g.kind === 'maieu' ? g.H*0.3 : g.H*0.14; pr.h -= top - pr.y; pr.y = top; }
  if(g.kind === 'plic' && k === 'b'){ pr.h -= g.flap + 6 - pr.y; pr.y = g.flap + 6; }
  if(g.kind === 'menajer'){ pr.h -= g.hem + 8 - pr.y; pr.y = g.hem + 8; }
  const fr = k === 'f' && bandFrame(); if(fr) pr.h = fr.y - pr.y - 6; return pr; }
function applyTpl(t, where){
  const sides = where === 'ambele' ? ['f','b'] : [where];
  for(const k of sides){
    const pr = workPr(k), objs = t.f(pr, S.brand);
    if(S.brandSample) objs.forEach(markSample);
    H[k].busy++; C[k].getObjects().filter(o => o.kind !== 'legal').forEach(o => C[k].remove(o)); objs.forEach(o => C[k].add(o)); H[k].busy--; if(k === 'f') syncLegal();
    C[k].discardActiveObject(); C[k].requestRenderAll(); pushHist(k);
  }
  if(!sides.includes(S.side)) setSide(sides[0]);
  changed();
}

/* ===================== CHENARUL BAGS TO DOOR ȘI BANDA LEGALĂ =====================
   Șablonul vine din administrare (Chenar) și se redimensionează după lățimea ambalajului.
   Pe sacoșele cu mâner de la 50 µm intră textul legal (ca pe bagstodoor.ro). Dacă clientul acceptă reducerea,
   chenarul mare are sigla Bags to Door cu www.bagstodoor.ro și www.electricsrl.ro sub ea.
   Chenarul folosește o cerneală deja aleasă de client, ca să nu ceară un clișeu în plus. */
function legalText(){
  const P = CFG.products[S.prod], M = CFG.mats[S.mat] || {};
  if(!P.legal) return CFG.legal.btd || 'Ambalaj produs de Electric SRL, Focșani. Fabricat în România. Păstrați curat mediul înconjurător!';
  if(P.handles && S.thick < 50) return CFG.legal.export;
  const t = M.comp ? CFG.legal.comp : M.rec ? CFG.legal.reciclat : CFG.legal.virgin;
  return t.replace(/\{g\}/g, S.thick).replace(/\{r\}/g, M.rec || '');
}
const cartusTpls = () => CARTUS.merge(CFG.cartus);
function bandTpl(){ const P = CFG.products[S.prod], T = cartusTpls(); return (S.btd && P.btd) ? T.btd : P.legal ? T.legal : null; }
function bandNeeded(){ return !!bandTpl(); }
function bandFrame(){ const t = bandTpl(); if(!t) return null; const g = geo(); return CARTUS.frameFor(t, g.W, g.H); }
function legalInkAuto(){
  const used = new Set(); C.f.getObjects().forEach(o => { if(o.kind !== 'legal') objInks(o, used); });
  const film = lab(hexRgb(filmFor(S).hex))[0], pool = [...used].map(inkById).filter(Boolean);
  if(film < 45){ const w = pool.filter(i => lab(hexRgb(i.hex))[0] > 70).sort((a,b) => lab(hexRgb(b.hex))[0] - lab(hexRgb(a.hex))[0])[0]; return w ? w.id : 'alb'; }
  const d = pool.filter(i => lab(hexRgb(i.hex))[0] < film - 35).sort((a,b) => lab(hexRgb(a.hex))[0] - lab(hexRgb(b.hex))[0])[0];
  return d ? d.id : 'negru';
}
function bandData(ink){
  const P = CFG.products[S.prod], M = CFG.mats[S.mat] || {};
  return {legal:legalText(), ric:M.comp ? null : {num:String(M.ric || 4), code:M.code || 'LDPE'}, bin:true, logo:!!(S.btd && P.btd), ink:inkHex(ink)};
}
let bandSeq = 0, bandWarn = '';
function syncLegal(){
  const tpl = bandTpl(), cur = C.f.getObjects().find(o => o.kind === 'legal');
  if(!tpl){ bandWarn = ''; if(cur){ H.f.busy++; C.f.remove(cur); H.f.busy--; C.f.requestRenderAll(); } return false; }
  const ink = S.legalInk && inkById(S.legalInk) ? S.legalInk : legalInkAuto();
  const g = geo(), fr = CARTUS.frameFor(tpl, g.W, g.H), data = bandData(ink);
  const fok = !document.fonts || (document.fonts.check('600 12px "Montserrat"', RO_TXT) && document.fonts.check('800 12px "Montserrat"', RO_TXT));
  if(!fok && !syncLegal.wait){ syncLegal.wait = 1; Promise.all([document.fonts.load('600 12px "Montserrat"', RO_TXT), document.fonts.load('800 12px "Montserrat"', RO_TXT)]).finally(() => { syncLegal.wait = 0; try{ fabric.util.clearFabricFontCache('Montserrat'); }catch(e){} changed(); }); }
  const key = JSON.stringify([tpl, fr, data, fok]);
  if(cur && cur.meta && cur.meta.key === key){ if(C.f.getObjects().indexOf(cur) !== C.f.getObjects().length-1){ H.f.busy++; cur.bringToFront(); H.f.busy--; } return false; }
  const seq = ++bandSeq, out = CARTUS.svg(tpl, fr.w, fr.h, data);
  bandWarn = out.warn;
  fabric.loadSVGFromString(out.svg, (objs, opts) => {
    if(seq !== bandSeq) return;
    const grp = fabric.util.groupSVGElements(objs, opts);
    const band = grp.type === 'group' ? grp : new fabric.Group([grp]);
    for(const l of leaves(band)){ if(l.fill && l.fill !== 'none' && l.fill !== '') l.ink = ink; if(l.stroke && l.stroke !== 'none' && l.strokeWidth) { l.sink = ink; if(!l.fill || l.fill === 'none') l.strokeOnly = 1; } }
    band.set({originX:'left', originY:'top', left:fr.x, top:fr.y, selectable:false, evented:false, hoverCursor:'default'});
    band.kind = 'legal'; band.meta = {key, ink};
    H.f.busy++;
    const old = C.f.getObjects().find(o => o.kind === 'legal'); if(old) C.f.remove(old);
    C.f.add(band); band.setCoords();
    // elementele care ating chenarul urcă puțin (sau se micșorează), ca să nu se suprapună
    const lim = fr.y - 3, wp = workPr('f'); let moved = 0;
    for(const ob of C.f.getObjects()){
      if(ob.kind === 'legal' || ob.visible === false) continue;
      const bb = ob.getBoundingRect(true, true), over = bb.top + bb.height - lim;
      if(over <= 0.3 || bb.top > fr.y + fr.h) continue;
      if(bb.top - over >= wp.y - 1) ob.set({top:ob.top - over});
      else { const f = Math.max(0.25, (lim - Math.max(wp.y, bb.top - over)) / bb.height), c0 = ob.getCenterPoint(); ob.scale(ob.scaleX*f); ob.setPositionByOrigin(new fabric.Point(c0.x, lim - bb.height*f/2), 'center', 'center'); }
      ob.setCoords(); moved++;
    }
    H.f.busy--; C.f.requestRenderAll();
    if(moved){ pushHist('f'); toast(moved === 1 ? 'Am urcat puțin un element, ca să nu atingă chenarul de jos.' : `Am urcat puțin ${moved} elemente, ca să nu atingă chenarul de jos.`); }
    changed(true);
  });
  return true;
}
