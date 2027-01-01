
/* ===================== SCENA: două pânze Fabric (față, spate) peste desenul ambalajului ===================== */
const TOUCH = matchMedia('(pointer: coarse)').matches;
fabric.Object.prototype.set({transparentCorners:false, cornerColor:'#ffffff', cornerStrokeColor:'#2846c8', cornerStyle:'circle', borderColor:'#2846c8', borderScaleFactor:1.5, cornerSize:TOUCH ? 16 : 12, touchCornerSize:44, padding:3});
// padding-ul e același pe orice dispozitiv: scaleToWidth/scaleToHeight din Fabric îl includ în calcul, deci un padding
// diferit pe telefon ar da altă mărime elementelor din șabloane și din sigle (deci alte clișee și alt preț)
fabric.Object.prototype.objectCaching = true;
fabric.Object.NUM_FRACTION_DIGITS = 6;   // implicit 2: la anulare, salvare și randare, mărimea unui logo se rotunjea (până la câțiva mm)
try{ const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'textBaseline'); Object.defineProperty(CanvasRenderingContext2D.prototype, 'textBaseline', {get:d.get, set(v){ d.set.call(this, v === 'alphabetical' ? 'alphabetic' : v); }, configurable:true}); }catch(e){}
/* diacriticele românești (ă, ș, ț) stau în alt fișier de font decât literele de bază. Browserul îl aduce doar la cerere,
   iar pânza nu-l cere singură: fără asta, literele acestea se desenau cu un font de rezervă (și ajungeau așa în bunul de tipar). */
const RO_TXT = 'AaĂăÂâÎîȘșȚțŞşŢţ';
const fontSpec = o => `${o.fontStyle === 'italic' ? 'italic ' : ''}${o.fontWeight || 400} 20px "${o.fontFamily}"`;
function ensureFaces(o){
  if(!document.fonts || !o) return;
  const ts = []; (function walk(x){ if(x.getObjects && (x.type === 'group' || x.type === 'activeSelection')) x.getObjects().forEach(walk); else if(x.text != null && x.fontFamily) ts.push(x); })(o);
  for(const t of ts){
    const spec = fontSpec(t), txt = String(t.text || '') + RO_TXT;
    let ok = true; try{ ok = document.fonts.check(spec, txt); }catch(e){}
    if(ok) continue;
    document.fonts.load(spec, txt).then(() => {
      try{ fabric.util.clearFabricFontCache(t.fontFamily); }catch(e){}
      t.initDimensions && t.initDimensions(); t.dirty = true; if(t.group) t.group.dirty = true; t.setCoords && t.setCoords();
      const c = t.canvas || (t.group && t.group.canvas); if(c) c.requestRenderAll();
    }).catch(() => {});
  }
}
const PROPS = ['ink','sink','th','tsh','strokeOnly','kind','inks','seps','under','meta','orig','dsn','lay','lockMovementX','lockMovementY','lockScalingX','lockScalingY','lockRotation','locked'];
const C = {
  f: new fabric.Canvas('cF', {preserveObjectStacking:true, selection:true, stopContextMenu:true, fireRightClick:false}),
  b: new fabric.Canvas('cB', {preserveObjectStacking:true, selection:true, stopContextMenu:true, fireRightClick:false})
};
const cv = () => C[S.side];
const H = {f:{u:[],r:[],busy:0}, b:{u:[],r:[],busy:0}};
let VIEW = {z:1, ox:0, oy:0, fit:1};
const stage = $('stage');
/* straturile SVG ale fiecărei fețe: sub pânză (umbra, folia), peste pânză (cute, luciu, cote, ghidaje, linii de aliniere) */
const LAY = {};
for(const k of ['f','b']){
  LAY[k] = {under:$('under' + k.toUpperCase())};
  for(const n of ['tex','hil','over','snap']){ const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); el.setAttribute('class', 'lay ' + n); el.setAttribute('aria-hidden', 'true'); C[k].wrapperEl.insertBefore(el, C[k].upperCanvasEl); LAY[k][n] = el; }
}
/* ambalajul are două fețe. Fără tipar pe verso: lucrezi pe câte una (Față / Verso), cealaltă apare ca miniatură în colț.
   Cu tipar pe verso: implicit le vezi una lângă alta (Ambele) și lucrezi pe cea pe care o atingi; oricare se poate ascunde
   sau mări (doar ea, pe toată scena). twoSides() = verso-ul se și tipărește (e bifat). */
const showTwo = () => CFG.products[S.prod].kind !== 'folie';
const twoSides = () => !!S.verso && showTwo();
let VWM = 'one';                                    // 'both' = una lângă alta, 'one' = doar fața aleasă
/* „Ambele” se poate alege oricând; fără tipar pe verso, versoul apare gol, marcat „fără tipar”. Cu tipar pe verso e implicit. */
const BOTH = () => showTwo() && VWM === 'both';
const shownSides = () => !showTwo() ? ['f'] : BOTH() ? ['f','b'] : [S.side];
function paneRect(){ const p = shownSides()[0] === 'b' ? $('paneB') : $('paneF'); return p.getBoundingClientRect(); }
/* panoul de sub un punct de pe ecran (la zoom cu două degete pe verso, când se văd ambele) */
function paneAt(x){ if(BOTH()){ const rb = $('paneB').getBoundingClientRect(); if(x >= rb.left) return rb; } return paneRect(); }
function layoutPanes(){
  const two = showTwo(), on = twoSides(), both = BOTH();
  stage.classList.toggle('two', two); $('paneB').hidden = !two; $('paneB').classList.toggle('off', !on);
  stage.classList.toggle('narrow', two && !both); stage.classList.toggle('both', both); stage.classList.toggle('small', stage.clientWidth < 640);
  if(!two && S.side === 'b') setSide('f');
  stage.dataset.side = S.side; if(two && !on) stage.dataset.voff = '1'; else delete stage.dataset.voff;
  $('versoChk').checked = on; $('vchk').classList.toggle('on', on);
  const fo = CFG.products[S.prod].kind === 'folie'; $('versoChk').disabled = fo; $('vchk').setAttribute('aria-disabled', fo);
  $('sideA').hidden = !two; sideState();
  sizeCanvases(); fitView();
}
/* starea butoanelor Față / Verso / Ambele și a etichetelor de pe fiecare față */
function sideState(){
  const both = BOTH();
  $('sideA').setAttribute('aria-pressed', both);
  $('sideF').setAttribute('aria-pressed', !both && S.side === 'f'); $('sideB').setAttribute('aria-pressed', !both && S.side === 'b');
  for(const k of ['f','b']){
    const n = $('ptag' + k.toUpperCase()).querySelector('.ptn'); n.setAttribute('aria-pressed', S.side === k);
    C[k].defaultCursor = both && S.side !== k ? 'pointer' : 'default';
  }
  const h = $('hint');
  if(h && both) h.textContent = S.side === 'f' ? 'Vezi ambele fețe. Lucrezi pe față; apasă pe verso ca să lucrezi pe el.' : 'Vezi ambele fețe. Lucrezi pe verso; apasă pe față ca să lucrezi pe ea.';
  else if(h && /^Vezi ambele/.test(h.textContent)) h.textContent = 'Trage elementele pe ambalaj sau schimbă-le mărimea din colțuri.';
}
/* Față / Verso = doar fața aleasă, pe toată scena; Ambele = una lângă alta (doar când se tipărește și verso-ul) */
function setView(m){
  if(m === 'both'){ if(!showTwo()) return; VWM = 'both'; }
  else { VWM = 'one'; if(S.side !== m) setSide(m); }
  layoutPanes(); renderLegend(); refreshMini(); flashPane(m === 'both' ? S.side : m);
}
function flashPane(k){
  const p = $(k === 'b' ? 'paneB' : 'paneF'); p.classList.remove('flash'); void p.offsetWidth; p.classList.add('flash');
  clearTimeout(p._fl); p._fl = setTimeout(() => p.classList.remove('flash'), 1600);
}

function sizeCanvases(){
  const r = paneRect();
  for(const k of ['f','b']){ C[k].setWidth(Math.max(50, r.width)); C[k].setHeight(Math.max(50, r.height)); }
}
/* Încadrarea: ambalajul ocupă cât mai mult din suprafața rămasă după butoanele de pe masă. Se măsoară butoanele reale
   (sus: anulare, fețe, cote; jos: zoom; dreapta jos: miniatura și tiparul pe verso) și se caută cea mai mare scară la care
   ambalajul, cu cotele lui, nu e acoperit. Dacă nu e loc pentru cote, ele cedează locul graficii. Scara e mereu pozitivă. */
function fitView(zf){
  const r = paneRect(), g = geo(), ext = flapExt(g), GH = g.H + ext;
  if(r.width < 40 || r.height < 40){ drawBag(); return; }
  const sr = stage.getBoundingClientRect(), prs = shownSides().map(k => $(k === 'b' ? 'paneB' : 'paneF').getBoundingClientRect());
  const sm = r.width < 420 || r.height < 360, nodim = stage.classList.contains('nodim'), tags = tagsOn();
  const box = el => { if(!el || el.offsetParent === null) return null; const b = el.getBoundingClientRect(); return b.width && b.height ? b : null; };
  const stopB = box($('sideSeg')) ? Math.max(...[...stage.querySelectorAll('.stop > *')].map(el => { const b = box(el); return b ? b.bottom : 0; })) - sr.top : 0;
  const zr = box(stage.querySelector('.zrow'));   // săgețile de mutare apar doar la zoom, când ambalajul oricum e mai mare decât vederea
  // butoanele de jos, în coordonatele fiecărei fețe afișate (cu ambele fețe, aceeași scară trebuie să le ocolească pe amândouă)
  const obst = prs.flatMap(pr => [zr, box($('mini')), box($('vchk'))].filter(Boolean).map(b => ({l:b.left - pr.left - 6, t:b.top - pr.top - 6, r:b.right - pr.left + 6, b:b.bottom - pr.top + 6})));
  // spațiul cotelor în jurul ambalajului (în px pe ecran): sus cota de lățime, stânga cota de înălțime, dreapta clapeta
  const dimT = nodim ? 8 : (sm || tags && r.width < 420 ? 30 : 40), dimL = nodim || sm ? 18 : 40, dimR = g.kind === 'plic' && !nodim && !sm ? 34 : 18;
  const tagT = tags ? tagH() + 8 : 0;
  let top = Math.max(stopB + 8, 10) + tagT + dimT, bot = 10, left = dimL, right = dimR;
  // pe ecrane foarte mici: întâi renunțăm la spațiul cotelor (rămân doar pe lățime, deasupra), apoi micșorăm marginile
  const minW = r.width*0.55, minH = r.height*0.42;
  if(r.height - top - bot < minH){ const cut = Math.min(dimT - 8, minH - (r.height - top - bot)); if(cut > 0) top -= cut; }
  if(r.height - top - bot < minH){ top = Math.max(r.height - bot - minH, 6); }
  if(r.width - left - right < minW){ left = right = Math.max((r.width - minW)/2, 4); }
  const aw = Math.max(r.width - left - right, 20), ah = Math.max(r.height - top - bot, 20);
  const fit0 = Math.max(Math.min(aw / g.W, ah / GH), 1e-3);
  // cea mai mare scară la care ambalajul nu intră sub butoanele de jos; încercăm și o mutare spre stânga sau spre dreapta
  const hits = (x, y, w, h) => obst.some(o => x < o.r && x + w > o.l && y < o.b && y + h > o.t);
  let best = null;
  for(let f = fit0, i = 0; i < 40; i++, f *= 0.97){
    const w = g.W*f, h = GH*f, oys = [top + (ah - h)/2, top];
    const cands = [(r.width - w)/2 + (left - right)/2];   // mereu centrat (v3.1): toate ambalajele stau la fel pe masă; dacă butoanele încurcă, se micșorează
    for(const oy of oys){
      for(const ox of cands){
        if(ox < Math.min(left, 4) - 0.5 || ox + w > r.width - Math.min(right, 4) + 0.5) continue;
        if(!hits(ox - (nodim ? 0 : Math.min(dimL, 30)), oy - dimT, w + (nodim ? 0 : Math.min(dimL, 30)), h + dimT)){ best = {f, ox, oy}; break; }
      }
      if(best) break;
    }
    if(best) break;
    if(f < fit0*0.5) break;
  }
  if(!best){ const f = fit0*0.5; best = {f, ox:(r.width - g.W*f)/2, oy:top + (ah - GH*f)/2}; }
  const zk = clamp(+zf || 1, 0.5, 8), z = best.f*zk;
  const cx = best.ox + g.W*best.f/2, cy = best.oy + GH*best.f/2;
  VIEW = {sm, z, fit:best.f, dimT, ox:Math.abs(zk - 1) < 0.01 ? best.ox : cx - g.W*z/2, oy:(Math.abs(zk - 1) < 0.01 ? best.oy : cy - GH*z/2) + ext*z};
  applyView();
}
/* săgețile: mută vederea cu o cincime din panou; ambalajul nu poate ieși complet din vedere */
function panBy(dx, dy){
  const r = paneRect(), g = geo(), up = 0, w = g.W*VIEW.z, h = (g.H + up)*VIEW.z;
  VIEW.ox = clamp(VIEW.ox + dx*r.width*0.2, r.width*0.3 - w, r.width*0.7);
  VIEW.oy = clamp(VIEW.oy + dy*r.height*0.2, r.height*0.3 - h + up*VIEW.z, r.height*0.7 + up*VIEW.z);
  applyView();
}
const zoomBy = f => fitView(VIEW.z / VIEW.fit * f);
function applyView(){
  const v = [VIEW.z,0,0,VIEW.z,VIEW.ox,VIEW.oy];
  for(const k of ['f','b']){ C[k].setViewportTransform(v); C[k].calcOffset(); }
  drawBag();
  $('zoomv').textContent = Math.round(VIEW.z / VIEW.fit * 100) + '%';
  stage.classList.toggle('zoomed', VIEW.z > VIEW.fit*1.02);
  placeTags();
}
/* eticheta fiecărei fețe stă centrată deasupra ambalajului, peste cote (când se văd ambele) */
let TAGH = 0;
const tagH = () => { const h = $('ptagF').offsetHeight; if(h) TAGH = h; return TAGH || 32; };
/* etichetele apar când se văd ambele fețe; pe telefon, cât e deschisă foaia cu unelte, scena e mică și le ascundem */
const tagsOn = () => BOTH() && $('edgrid').dataset.sheet !== 'on';
function placeTags(){
  if(!BOTH()) return;
  const g = geo(), x = VIEW.ox + g.W*VIEW.z/2, y = VIEW.oy - flapExt(g)*VIEW.z - (VIEW.dimT ?? 40) - tagH() - 4;   // deasupra clapetei plicului, nu peste ea
  for(const k of ['F','B']){ const t = $('ptag' + k); t.style.left = f2(x) + 'px'; t.style.top = f2(Math.max(4, y)) + 'px'; }
}
function zoomAt(f, px, py){
  const r = paneRect();
  if(px == null){ px = r.width/2; py = r.height/2; }
  const nz = clamp(VIEW.z * f, VIEW.fit*0.5, VIEW.fit*8);
  VIEW.ox = px - (px - VIEW.ox) * nz / VIEW.z;
  VIEW.oy = py - (py - VIEW.oy) * nz / VIEW.z;
  VIEW.z = nz; applyView();
}

/* desenul ambalajului: randarea reală (umbre și lumini din pozele de pe bagstodoor.ro) peste și sub pânză */
function tpath(d, z, ox, oy){
  const t = d.match(/[MLHVQCZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) || []; let out = '', cmd = '', i = 0, xy = 0;
  while(i < t.length){
    const v = t[i];
    if(/[MLHVQCZ]/i.test(v)){ cmd = v.toUpperCase(); out += cmd; i++; xy = 0; continue; }
    const n = parseFloat(v);
    if(cmd === 'H') out += (n*z+ox).toFixed(1) + ' ';
    else if(cmd === 'V') out += (n*z+oy).toFixed(1) + ' ';
    else { out += (xy % 2 ? n*z+oy : n*z+ox).toFixed(1) + ' '; xy++; }
    i++;
  }
  return out;
}
const DIMC = '#3c6f96';
const flapExt = g => g.kind === 'plic' ? (g.flap || 0) : 0;
/* conturul zonei de tipar: forma ambalajului trasă spre interior cu marginea netipăribilă (poligon simplificat, decalat);
   la dreptunghiuri e exact, la maieu și banană urmează decupajele */
function rdp(pts, eps){
  if(pts.length < 3) return pts;
  let dmax = 0, idx = 0; const [a, b] = [pts[0], pts[pts.length - 1]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-9;
  for(let i = 1; i < pts.length - 1; i++){ const d = Math.abs(dy*pts[i][0] - dx*pts[i][1] + b[0]*a[1] - b[1]*a[0])/L; if(d > dmax){ dmax = d; idx = i; } }
  return dmax > eps ? rdp(pts.slice(0, idx + 1), eps).slice(0, -1).concat(rdp(pts.slice(idx), eps)) : [a, b];
}
const polyArea = P => P.reduce((t, p, i) => { const q = P[(i + 1) % P.length]; return t + p[0]*q[1] - q[0]*p[1]; }, 0)/2;
function offsetPoly(P, d){
  const E = [];
  for(let i = 0; i < P.length; i++){ const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if(l < 1e-6) continue; E.push([a[0] - dy/l*d, a[1] + dx/l*d, dx/l, dy/l]); }
  return E.map((q, i) => { const p = E[(i - 1 + E.length) % E.length], den = p[2]*q[3] - p[3]*q[2];
    if(Math.abs(den) < 1e-6) return [q[0], q[1]];
    const t = ((q[0] - p[0])*q[3] - (q[1] - p[1])*q[2])/den, x = p[0] + p[2]*t, y = p[1] + p[3]*t;
    return Math.hypot(x - q[0], y - q[1]) > Math.abs(d)*4 ? [q[0], q[1]] : [x, y]; });
}
function insetPoly(P, d, grow){ const a = offsetPoly(P, d), b = offsetPoly(P, -d), sa = Math.abs(polyArea(a)), sb = Math.abs(polyArea(b)); return grow ? (sa > sb ? a : b) : (sa < sb ? a : b); }
const SAFEP = {};
function safePath(g){
  const key = [g.kind, g.W, g.H, g.G || 0, g.snur ? 1 : 0, g.hem || 0, g.safe].join('|'); if(SAFEP[key]) return SAFEP[key];
  const d = g.safe, R = RGEO[RKEY[g.kind]], pp = P => 'M' + P.map(p => `${f2(p[0])} ${f2(p[1])}`).join('L') + 'Z';
  let out;
  if((g.kind === 'maieu' || g.kind === 'banana' || (g.kind === 'sac' && R && R.poly)) && R && R.poly && R.poly.length){
    const sc = P => rdp(P.map(([x, y]) => [x*g.W, y*g.H]), 1.2);
    out = pp(insetPoly(sc(R.poly[0]), d)) + (g.kind === 'banana' && R.poly[1] ? ' ' + pp(insetPoly(sc(R.poly[1]), d, true)) : '');
  } else {
    const top = g.kind === 'menajer' && g.snur ? (g.hem || 0) + d : d;
    out = `M${d} ${f2(top)}H${f2(g.W - d)}V${f2(g.H - d)}H${d}Z`;
  }
  return SAFEP[key] = out;
}
function dimSvg(g, sw, fs, x0 = 0){
  const W = g.W, H = g.H, y = -16*sw - flapExt(g), x = -16*sw + x0, a = 5*sw;
  const arr = (x1,y1,x2,y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${DIMC}" stroke-width="${1.6*sw}"/>`;
  return `<g class="dims">${arr(0,y,W,y)}<path d="M0 ${y}l${a} ${-a*0.6}v${a*1.2}z M${W} ${y}l${-a} ${-a*0.6}v${a*1.2}z" fill="${DIMC}"/><line x1="0" y1="${y-a}" x2="0" y2="${y+a}" stroke="${DIMC}" stroke-width="${1.6*sw}"/><line x1="${W}" y1="${y-a}" x2="${W}" y2="${y+a}" stroke="${DIMC}" stroke-width="${1.6*sw}"/>
    <text x="${W/2}" y="${y-5*sw}" font-size="${fs*1.15}" text-anchor="middle" fill="${DIMC}" font-family="DM Sans,Inter" font-weight="600">${VIEW.sm ? `${W} × ${H} mm` : `${W} mm`}</text>${VIEW.sm ? '</g>' : `
    ${arr(x,0,x,H)}<path d="M${x} 0l${-a*0.6} ${a}h${a*1.2}z M${x} ${H}l${-a*0.6} ${-a}h${a*1.2}z" fill="${DIMC}"/><line x1="${x-a}" y1="0" x2="${x+a}" y2="0" stroke="${DIMC}" stroke-width="${1.6*sw}"/><line x1="${x-a}" y1="${H}" x2="${x+a}" y2="${H}" stroke="${DIMC}" stroke-width="${1.6*sw}"/>
    <text x="${x-6*sw}" y="${H/2}" font-size="${fs*1.15}" text-anchor="middle" fill="${DIMC}" font-family="DM Sans,Inter" font-weight="600" transform="rotate(-90 ${x-6*sw} ${H/2})">${H} mm</text></g>`}`;
}
/* cota clapetei, în dreapta, în același stil cu celelalte cote */
function flapDim(g, sw, fs){
  const x = g.W + 14*sw, y1 = -g.flap, a = 4*sw, c = DIMC;
  return `<line x1="${x}" y1="${y1}" x2="${x}" y2="0" stroke="${c}" stroke-width="${1.6*sw}"/><path d="M${x} ${y1}l${-a*0.6} ${a}h${a*1.2}z M${x} 0l${-a*0.6} ${-a}h${a*1.2}z" fill="${c}"/>
    <line x1="${g.W + 4*sw}" y1="${y1}" x2="${x + a}" y2="${y1}" stroke="${c}" stroke-width="${sw}"/><line x1="${g.W + 4*sw}" y1="0" x2="${x + a}" y2="0" stroke="${c}" stroke-width="${sw}"/>
    <text x="${x + 7*sw}" y="${y1/2}" font-size="${fs*1.05}" text-anchor="middle" fill="${c}" font-family="Inter" font-weight="600" transform="rotate(-90 ${x + 7*sw} ${y1/2})">${g.flap}</text>`;
}
/* legenda de sub desen: ce înseamnă benzile de pe ambalaj (pe ambalaj nu scriem nimic și nu desenăm linii) */
const LEGI = {
  sudura:'<rect x="1" y="1" width="24" height="8" rx="1" fill="#e3e6ea"/><path d="M4 1v8M7 1v8M10 1v8M13 1v8M16 1v8M19 1v8M22 1v8" stroke="#9aa1ab" stroke-width=".7"/>',
  clapeta:'<rect x="1" y="1" width="24" height="8" rx="1" fill="#dfe3e8"/><rect x="1" y="7" width="24" height="2" fill="#b8bfc8"/>',
  decupaj:'<path d="M1 2h8a4 4 0 0 0 8 0h8" fill="none" stroke="#586070" stroke-width="1.3"/>',
  margine:'<path d="M1 5h24" stroke="#1e2127" stroke-width="1.3" stroke-dasharray="3 2.2"/>'
};
function renderLegend(){
  const el = $('legend'); if(!el) return;
  const g = geo(), items = [], seen = new Set();
  for(const w of FILM.weldsOf(g)) if(!seen.has(w.t)){ seen.add(w.t); items.push({k:'sudura', t:w.t + (w.dir === 'v' ? ` ${w.w} mm` : '') + ', nu se tipărește'}); }
  if(g.kind === 'plic') items.push({k:'clapeta', t:`Clapeta deschisă, ${g.flap} mm, cu banda adezivă (nu se tipărește)`});
  if(g.kind === 'menajer' && g.snur) items.push({k:'decupaj', t:'Decupaj pentru șnur'});
  if(!g.folie) items.push({k:'margine', t:`Linia punctată: până aici se tipărește (${g.safe} mm de la margine)`});
  el.innerHTML = items.map(n => `<span><svg width="26" height="10" viewBox="0 0 26 10" aria-hidden="true">${LEGI[n.k] || ''}</svg>${esc(n.t)}</span>`).join('');
}
function bagOutline(g){ return g.path; }
function drawBag(){ for(const k of ['f','b']) if(k === 'f' || showTwo()) drawSide(k); renderLegend(); }
/* riglele mesei, în milimetri reali de la colțul ambalajului (se mișcă și se măresc odată cu el) */
function rulerSvg(k){
  const p = $(k === 'b' ? 'paneB' : 'paneF'); let el = p.querySelector('.rul');
  if(!el){ el = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); el.setAttribute('class', 'rul'); el.setAttribute('aria-hidden', 'true'); p.insertBefore(el, p.firstChild); }
  const W = p.clientWidth, Hh = p.clientHeight, z = VIEW.z; if(!W || !Hh || !(z > 0)){ el.innerHTML = ''; return; }
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500].find(s => s*z >= 7) || 1000, lab = [10, 20, 50, 100, 200, 500, 1000, 2000].find(s => s >= step*5 && s*z >= 44) || 5000;
  let ti = '', tx = '';
  const x0 = Math.ceil(-VIEW.ox/z/step)*step, x1 = (W - VIEW.ox)/z, y0 = Math.ceil(-VIEW.oy/z/step)*step, y1 = (Hh - VIEW.oy)/z;
  for(let m = x0; m <= x1; m += step){ const x = (VIEW.ox + m*z).toFixed(1), big = Math.abs(m % lab) < 1e-6; ti += `M${x} 0v${big ? 9 : 4}`; }
  for(let m = y0; m <= y1; m += step){ const y = (VIEW.oy + m*z).toFixed(1), big = Math.abs(m % lab) < 1e-6; ti += `M0 ${y}h${big ? 9 : 4}`; if(big && m > 0) tx += `<text x="12" y="${(+y + 3.5).toFixed(1)}">${m}</text>`; }
  el.innerHTML = `<path d="${ti}" stroke="#707888" stroke-width="1" opacity=".7" fill="none"/><g font-family="DM Sans,sans-serif" font-size="10" fill="#5f687a">${tx}</g>`;
}
/* grila de ghidaje: pătrățele de 10 mm (ca în caietul de matematică), linii groase la 50 mm, mijlocul marcat */
function gridSvg(g, sw, fs, dark){
  const W = g.W, H = g.H, cx = W/2, cy = H/2, c = dark ? '#ffffff' : '#1d3d8f';
  let mi = '', ma = '';
  for(let x = cx % 10; x <= W; x += 10){ const big = Math.abs(((x - cx) % 50 + 50) % 50) < 0.01; (big ? (t => ma += t) : (t => mi += t))(`M${f2(x)} 0V${H}`); }
  for(let y = cy % 10; y <= H; y += 10){ const big = Math.abs(((y - cy) % 50 + 50) % 50) < 0.01; (big ? (t => ma += t) : (t => mi += t))(`M0 ${f2(y)}H${W}`); }
  let ticks = '';
  for(let x = 0; x <= W + 0.01; x += 50) ticks += `<text x="${f2(x)}" y="${f2(H + 13*sw)}" font-size="${f2(fs*0.85)}" text-anchor="middle" fill="#6b7280" font-family="Inter">${Math.round(x)}</text>`;
  for(let y = 0; y <= H + 0.01; y += 50) ticks += `<text x="${f2(W + 6*sw)}" y="${f2(y + fs*0.3)}" font-size="${f2(fs*0.85)}" fill="#6b7280" font-family="Inter">${Math.round(y)}</text>`;
  const mid = '#ff2d87';
  return {ticks:`<g class="gridl">${ticks}</g>`, lines:`<g class="gridl"><path d="${mi}" stroke="${c}" stroke-opacity="${dark ? .16 : .13}" stroke-width="${f2(sw*0.8)}" fill="none"/><path d="${ma}" stroke="${c}" stroke-opacity="${dark ? .32 : .28}" stroke-width="${f2(sw*1.1)}" fill="none"/>
    <path d="M${cx} ${-8*sw}V${H + 8*sw}M${-8*sw} ${cy}H${W + 8*sw}" stroke="${mid}" stroke-width="${f2(sw*1.4)}" stroke-dasharray="${f2(6*sw)} ${f2(4*sw)}" fill="none"/>
    <circle cx="${cx}" cy="${cy}" r="${f2(3.2*sw)}" fill="${mid}"/><text x="${f2(cx + 5*sw)}" y="${f2(cy - 5*sw)}" font-size="${f2(fs*0.9)}" fill="${mid}" font-family="Inter" font-weight="700">mijloc</text></g>`};
}
/* straturile realiste ale editorului: umbrele (multiply) și reflexiile (screen) ale foliei, din același relief ca randarea
   finală; se refac doar când se schimbă produsul, dimensiunea, folia sau fața, nu la fiecare mutare */
const EDL = {f:{}, b:{}};
function editorLayers(k, g){
  const sPx = clamp(VIEW.z*(devicePixelRatio || 1), 0.8, 2.6), key = [g.kind, g.W, g.H, g.G, g.snur ? 1 : 0, S.mat, k, sPx.toFixed(1)].join('|'), L = EDL[k];
  if(L.key === key) return L;
  for(const u of [L.mul, L.scr]) if(u) URL.revokeObjectURL(u);
  const R = FILM.relief(g, sPx, S.mat, k), ly = FILM.layers(R);
  L.key = key; L.mul = null; L.scr = null;
  const done = () => { if(L.key === key) drawSide(k); };
  ly.mul.toBlob(b => { if(L.key !== key) return; L.mul = URL.createObjectURL(b); if(L.scr) done(); });
  ly.scr.toBlob(b => { if(L.key !== key) return; L.scr = URL.createObjectURL(b); if(L.mul) done(); });
  return L;
}
function drawSide(k){
  const g = geo(), F = filmFor(S), L = LAY[k], id = 'z' + k;
  const tr = `matrix(${VIEW.z} 0 0 ${VIEW.z} ${VIEW.ox} ${VIEW.oy})`;
  const sw = 1/VIEW.z, fs = 11/VIEW.z, film = filmRender(F), dark = lab(hexRgb(F.hex))[0] < 50;
  const ext = flapExt(g), vB = !!ext && k === 'b';     // plicul pe verso: exteriorul clapetei continuă spatele și se tipărește
  const full = (vB ? `M0 ${-ext}H${g.W}V${g.H}H0Z` : bagOutline(g)) + ' ' + g.holes.join(' '), real = S.real !== false, bl = clamp(g.W*0.024, 4, 12);
  const flapD = ext && !vB ? `M0 ${-ext}H${g.W}V0H0Z` : '';     // pe față: clapeta deschisă, cu interiorul și banda adezivă, deasupra corpului
  // dedesubt: umbra pe masă și folia
  L.under.innerHTML = `<defs><filter id="${id}u1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f2(bl)}"/></filter><filter id="${id}u2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f2(bl*0.3)}"/></filter></defs><g transform="${tr}">
    <path d="${full} ${flapD}" fill-rule="evenodd" fill="#10141f" opacity=".2" filter="url(#${id}u1)" transform="translate(${f2(g.W*0.01)} ${f2(g.W*0.024)})"/>
    <path d="${full} ${flapD}" fill-rule="evenodd" fill="#10141f" opacity=".24" filter="url(#${id}u2)" transform="translate(${f2(g.W*0.002)} ${f2(g.W*0.005)})"/>
    ${F.tr ? `<path d="${full}" fill-rule="evenodd" fill="#fff" opacity=".55"/>` : ''}
    <path d="${full}" fill-rule="evenodd" fill="${film}" ${F.tr ? 'fill-opacity=".45"' : ''}/>${ext && !vB ? flapSvg(g, F, 'b', id + 'fl') + `<rect x="0" y="0" width="${g.W}" height="${f2(Math.min(5, g.H*0.02))}" fill="url(#${id}fs)"/><linearGradient id="${id}fs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>` : ''}</g>`;
  // peste grafică: relieful foliei (umbre și reflexii), ca imprimarea să pară pe folie
  const gE = vB ? versoGeo(g) : g, y0 = vB ? -ext : 0;
  const E = real && !g.folie ? editorLayers(k, gE) : null;
  /* pe verso, pliul clapetei: o muchie fină, peste tipar (ca la folia îndoită), fără linie punctată */
  const crease = vB ? `<line x1="0" y1="0" x2="${g.W}" y2="0" stroke="#000" stroke-opacity="${dark ? .5 : .2}" stroke-width="${f2(Math.max(0.5, 1.2*sw))}"/><line x1="0" y1="${f2(Math.max(0.6, 1.4*sw))}" x2="${g.W}" y2="${f2(Math.max(0.6, 1.4*sw))}" stroke="#000" stroke-opacity=".06" stroke-width="${f2(Math.max(0.5, 1*sw))}"/>` : '';
  /* colțarul: sus și în dreapta e deschis, se vede marginea stratului de deasupra (o muchie fină, la 1,2 mm) */
  const lip = g.kind === 'coltar' ? `<path d="M0 1.2H${f2(g.W - 1.2)}V${g.H}" fill="none" stroke="#000" stroke-opacity="${dark ? .5 : .16}" stroke-width="${f2(Math.max(0.4, 1*sw))}"/><path d="M0 2.1H${f2(g.W - 2.1)}V${g.H}" fill="none" stroke="#fff" stroke-opacity="${dark ? .12 : .5}" stroke-width="${f2(Math.max(0.4, 0.8*sw))}"/>` : '';
  L.tex.innerHTML = (E && E.mul) || crease || lip ? `<g transform="${tr}">${E && E.mul ? `<image href="${E.mul}" x="0" y="${y0}" width="${g.W}" height="${gE.H}" preserveAspectRatio="none"/>` : ''}${crease}${lip}</g>` : '';
  L.hil.innerHTML = E && E.scr ? `<g transform="${tr}"><image href="${E.scr}" x="0" y="${y0}" width="${g.W}" height="${gE.H}" preserveAspectRatio="none" opacity="${dark ? 1 : 0.85}"/></g>` : '';
  // grila, cotele și marginea netipăribilă (doar cât timp lucrezi cu un element)
  let o = `<g transform="${tr}"><path d="${full} ${flapD}" fill="none" fill-rule="evenodd" stroke="${dark ? '#ffffff30' : '#00000022'}" stroke-width="${f2(sw)}"/>`;
  const gs = gridSvg(g, sw, fs, dark);
  o += `<clipPath id="${id}gc"><path d="${full}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id}gc)">${gs.lines}</g>${gs.ticks}`;
  if(g.folie){
    o += `<rect x="-20" y="0" width="${g.W + 40}" height="${g.H}" fill="none" stroke="#3c6f96" stroke-width="${f2(sw)}"/>`;
    o += `<text x="${f2(g.W+8*sw)}" y="${g.H/2}" font-size="${f2(fs)}" fill="#3c6f96" font-family="DM Sans,Inter" transform="rotate(90 ${f2(g.W+8*sw)} ${g.H/2})" text-anchor="middle">raport ${g.H} mm, modelul se repetă pe toată rola</text>`;
  } else {
    /* zona de tipar: o linie punctată fină la marginea netipăribilă (fără benzi roșii); mai vizibilă cât muți un element */
    const sd = safePath(vB ? versoGeo(g) : g), sc = dark ? '#ffffff' : '#1e2127';
    o += `<g class="safel"${vB ? ` transform="translate(0 ${-ext})"` : ''}><path d="${sd}" fill="none" stroke="${dark ? '#000' : '#fff'}" stroke-opacity=".55" stroke-width="${f2(2.4*sw)}"/><path d="${sd}" fill="none" stroke="${sc}" stroke-opacity=".62" stroke-width="${f2(1.1*sw)}" stroke-dasharray="${f2(5*sw)} ${f2(3.5*sw)}"/></g>`;
  }
  o += dimSvg(g, sw, fs);
  if(ext && !VIEW.sm) o += flapDim(g, sw, fs);
  if(g.kind === 'menajer' && g.snur){ const top = bagFx(Object.assign({}, g, {outline:g.path}), film, k, id + 'p').top; if(top) o += top; }
  L.over.innerHTML = o + `</g>`;
  L.snap.innerHTML = '';
  rulerSvg(k);
  C[k].lowerCanvasEl.style.clipPath = `path(evenodd, "${tpath(full, VIEW.z, VIEW.ox, VIEW.oy)}")`;
}
const snap = k => JSON.stringify(C[k].toJSON(PROPS));
function pushHist(k){
  if(H[k].busy) return;
  const s = snap(k), u = H[k].u;
  if(u[u.length-1] === s) return;
  u.push(s); if(u.length > 60) u.shift(); H[k].r = [];
  changed();
}
function loadSide(k, json, cb){
  H[k].busy++;
  C[k].loadFromJSON(json, () => { C[k].getObjects().forEach(fixObj); C[k].renderAll(); H[k].busy--; cb && cb(); });
}
function undo(){ const k=S.side, h=H[k]; if(h.u.length < 2) return; h.r.push(h.u.pop()); loadSide(k, h.u[h.u.length-1], changed); }
function redo(){ const k=S.side, h=H[k]; if(!h.r.length) return; const s=h.r.pop(); h.u.push(s); loadSide(k, s, changed); }
function fixObj(o){
  if(o.locked) o.set({lockMovementX:true,lockMovementY:true,lockScalingX:true,lockScalingY:true,lockRotation:true,hasControls:false});
  if(o.type === 'i-text' || o.type === 'textbox') o.set({lockScalingFlip:true});
}
for(const k of ['f','b']){
  const c = C[k];
  // tiparul pe verso nu mai pornește singur la adăugare: addToSide și copyToOther cer întâi acordul, cu prețul (versoAsk)
  c.on('object:added', e => { ensureFaces(e.target); pushHist(k); });
  c.on('object:modified', () => pushHist(k));
  c.on('object:removed', () => pushHist(k));
  c.on('text:changed', e => { ensureFaces(e.target); if(unSample(e.target)) S.brandSample = false; tplTextEdited(e.target); changed(true); });
  const ed = () => stage.classList.toggle('editing', !!c.getActiveObject());
  c.on('selection:created', e => { ed(); renderSel(e); }); c.on('selection:updated', e => { ed(); renderSel(e); }); c.on('selection:cleared', e => { ed(); renderSel(e); });
  c.on('object:moving', snapMove);
  c.on('mouse:wheel', opt => { const e = opt.e; if(!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); e.stopPropagation(); zoomAt(e.deltaY < 0 ? 1.12 : 1/1.12, e.offsetX, e.offsetY); });
  let pan = null;
  c.on('mouse:down:before', () => { if(S.side !== k){ setSide(k); renderRight(); } });
  // atingere dublă pe ambalaj (nu pe un element): mărește de două ori în acel punct; încă o dată revine la tot ambalajul
  let lastTap = 0;
  c.on('mouse:down', opt => {
    const cx = opt.e.clientX ?? opt.e.touches?.[0]?.clientX, cy = opt.e.clientY ?? opt.e.touches?.[0]?.clientY;
    if(!opt.target){ const now = Date.now(); if(now - lastTap < 320){ lastTap = 0; const r = paneAt(cx); if(VIEW.z > VIEW.fit*1.05) fitView(); else zoomAt(2, cx - r.left, cy - r.top); return; } lastTap = now; }
    if(!opt.target && VIEW.z > VIEW.fit*1.02){ pan = {x:cx, y:cy}; c.selection = false; } });
  c.on('mouse:move', opt => { if(!pan) return; const x = opt.e.clientX ?? opt.e.touches?.[0]?.clientX, y = opt.e.clientY ?? opt.e.touches?.[0]?.clientY; VIEW.ox += x-pan.x; VIEW.oy += y-pan.y; pan = {x,y}; applyView(); });
  c.on('mouse:up', () => { pan = null; c.selection = true; LAY[k].snap.innerHTML = ''; });
}
/* aliniere magnetică, ca în programele de design: lângă mijloc, margini sau alte elemente, obiectul „se lipește”
   pe o porțiune scurtă și apoi te ajunge din urmă, deci îl poți trage mai departe, doar că te încetinește puțin */
const MAG = 10;                    // px pe ecran: zona în care se simte magnetul
function soft(d, T){ const a = Math.abs(d); if(a >= T) return d; return Math.sign(d) * Math.max(0, (a - T*0.5)) * 2; }
function snapTargets(k, o){
  const g = geo(), pr = workPr(k), X = [], Y = [];
  X.push({v:g.W/2, l:'mijloc', c:1}); Y.push({v:g.H/2, l:'mijloc', c:1});
  if(Math.abs(pr.y + pr.h/2 - g.H/2) > 2) Y.push({v:pr.y + pr.h/2, l:'mijlocul zonei de tipar', c:1});
  X.push({v:pr.x, l:'margine'}, {v:pr.x + pr.w, l:'margine'}); Y.push({v:pr.y, l:'margine'}, {v:pr.y + pr.h, l:'margine'});
  const act = new Set(C[k].getActiveObjects ? C[k].getActiveObjects() : [o]);
  for(const p of C[k].getObjects()){
    if(p === o || act.has(p) || p.visible === false) continue;
    const b = p.getBoundingRect(true, true);
    X.push({v:b.left + b.width/2, l:'aliniat', c:1, o:b}, {v:b.left, l:'aliniat', o:b}, {v:b.left + b.width, l:'aliniat', o:b});
    Y.push({v:b.top + b.height/2, l:'aliniat', c:1, o:b}, {v:b.top, l:'aliniat', o:b}, {v:b.top + b.height, l:'aliniat', o:b});
  }
  return {X, Y};
}
function snapMove(opt){
  const o = opt.target, k = S.side, T = MAG / VIEW.z;
  o.setCoords();
  const b = o.getBoundingRect(true, true), {X, Y} = snapTargets(k, o);
  const fx = [b.left, b.left + b.width/2, b.left + b.width], fy = [b.top, b.top + b.height/2, b.top + b.height];
  const best = (F, TG) => { let r = null; F.forEach((f, i) => TG.forEach(t => { if(!!t.c !== (i === 1)) return; const d = f - t.v; if(Math.abs(d) < T && (!r || Math.abs(d) < Math.abs(r.d))) r = {d, t}; })); return r; };
  const bx = best(fx, X), by = best(fy, Y), lines = [];
  if(bx){ const nd = soft(bx.d, T); o.left += nd - bx.d; if(Math.abs(nd) < 0.01) lines.push(['x', bx.t]); }
  if(by){ const nd = soft(by.d, T); o.top += nd - by.d; if(Math.abs(nd) < 0.01) lines.push(['y', by.t]); }
  o.setCoords();
  showSnap(k, lines, o.getBoundingRect(true, true));
}
function showSnap(k, lines, b){
  const g = geo(), sw = 1/VIEW.z, fs = 11/VIEW.z, col = '#ff2d87';
  const tr = `matrix(${VIEW.z} 0 0 ${VIEW.z} ${VIEW.ox} ${VIEW.oy})`;
  let h = '';
  for(const [ax, t] of lines){
    if(ax === 'x'){ const y1 = t.o ? Math.min(t.o.top, b.top) - 6 : -6, y2 = t.o ? Math.max(t.o.top + t.o.height, b.top + b.height) + 6 : g.H + 6; h += `<line x1="${f2(t.v)}" y1="${f2(y1)}" x2="${f2(t.v)}" y2="${f2(y2)}" stroke="${col}" stroke-width="${f2(1.3*sw)}"/>`; if(t.l !== 'aliniat') h += `<g transform="translate(${f2(t.v)} ${f2(Math.max(4, b.top - 14*sw))})"><rect x="${f2(-fs*2.6)}" y="${f2(-fs*1.1)}" width="${f2(fs*5.2)}" height="${f2(fs*1.5)}" rx="${f2(fs*0.75)}" fill="${col}"/><text y="${f2(-fs*0.05)}" font-size="${f2(fs*0.95)}" text-anchor="middle" fill="#fff" font-family="Inter" font-weight="700">${t.l === 'mijloc' ? 'mijloc' : t.l === 'margine' ? 'margine' : 'centru'}</text></g>`; }
    else { const x1 = t.o ? Math.min(t.o.left, b.left) - 6 : -6, x2 = t.o ? Math.max(t.o.left + t.o.width, b.left + b.width) + 6 : g.W + 6; h += `<line x1="${f2(x1)}" y1="${f2(t.v)}" x2="${f2(x2)}" y2="${f2(t.v)}" stroke="${col}" stroke-width="${f2(1.3*sw)}"/>`; }
  }
  LAY[k].snap.innerHTML = h ? `<g transform="${tr}">${h}</g>` : '';
}
/* miniatura celeilalte fețe, în colțul din dreapta jos: o apeși și treci pe ea */
let miniT = 0, miniSeq = 0;
function refreshMini(){
  clearTimeout(miniT);
  miniT = setTimeout(async () => {
    if(!showTwo() || BOTH()) return;
    const k = S.side === 'f' ? 'b' : 'f', seq = ++miniSeq;
    $('miniL').textContent = k === 'f' ? 'Față' : 'Verso';
    $('miniS').textContent = k === 'b' && !twoSides() ? 'fără tipar' : `${new Set(plateListFor([k]).map(p => p.ink)).size || 'fără'} ${new Set(plateListFor([k]).map(p => p.ink)).size === 1 ? 'culoare' : new Set(plateListFor([k]).map(p => p.ink)).size ? 'culori' : 'tipar'}`;
    try{ const u = await mockPNG(k, 150, {objs:{f:sideObjs('f'), b:twoSides() ? sideObjs('b') : []}}); if(seq === miniSeq) $('miniImg').src = u; }catch(e){}
  }, 450);
}
function setSide(k, force){
  if(S.side === k && !force) return;
  for(const x of ['f','b']){ C[x].discardActiveObject(); C[x].renderAll(); }
  S.side = k;
  $('paneF').classList.toggle('on', k === 'f'); $('paneB').classList.toggle('on', k === 'b');
  sideState(); stage.dataset.side = k;
  if(stage.classList.contains('narrow')){ sizeCanvases(); fitView(); }
  refreshMini(); renderLegend();
  C[k].renderAll(); renderSel(); changed();
}
