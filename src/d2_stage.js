
/* ===================== SCENA: două pânze Fabric (față, spate) peste desenul ambalajului ===================== */
const TOUCH = matchMedia('(pointer: coarse)').matches;
fabric.Object.prototype.set({transparentCorners:false, cornerColor:'#ffffff', cornerStrokeColor:'#0b6e99', cornerStyle:'circle', borderColor:'#0b6e99', borderScaleFactor:1.5, cornerSize:TOUCH ? 14 : 12, touchCornerSize:40, padding:TOUCH ? 6 : 3});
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
const PROPS = ['ink','sink','kind','inks','seps','under','meta','orig','dsn','lay','lockMovementX','lockMovementY','lockScalingX','lockScalingY','lockRotation','locked'];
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
let VWM = 'both';                                   // 'both' = una lângă alta, 'one' = doar fața aleasă
const BOTH = () => twoSides() && VWM === 'both';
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
  $('sideA').hidden = !on; sideState();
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
  if(m === 'both'){ if(!twoSides()) return; VWM = 'both'; }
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
/* ambalajul stă mereu centrat în panoul lui: margini egale stânga-dreapta; la zoom rămâne centrat (zf = cât de mult e mărit) */
function fitView(zf){
  const r = paneRect(), g = geo();
  if(r.width < 40 || r.height < 40){ drawBag(); return; }
  const sm = r.width < 300, up = 0;
  const px = sm ? 14 : (g.kind === 'plic' ? 54 : 46);
  let pt = sm ? 70 : 52, pb = sm ? 14 : 24;
  // cu ambele fețe: deasupra fiecărei fețe stă eticheta ei (Față / Verso), sub butoanele din colț și peste cote
  const st = $('sideSeg').parentElement.getBoundingClientRect(), sr = stage.getBoundingClientRect(), sb = st.height ? st.bottom - sr.top : 0;
  if(tagsOn()) pt = Math.max(pt, sb + 8 + tagH() + (stage.classList.contains('nodim') ? 10 : 42));
  // o singură față: dacă butoanele din colț ar acoperi cota de sus (pe ecrane înguste), ambalajul coboară sub ele
  else if(sb && !stage.classList.contains('nodim')){ const cx = r.width/2, half = sm ? 52 : 32; if(st.right - sr.left > cx - half && st.left - sr.left < cx + half) pt = Math.max(pt, sb + 40); }
  const fitOf = () => Math.min((r.width - 2*px) / g.W, (r.height - pt - pb) / (g.H + up));
  let fit = fitOf(), dx = 0;
  // butoanele de zoom (dreapta jos) nu acoperă ambalajul: întâi îl mutăm puțin spre stânga (fără să atingă miniatura
  // din stânga jos); dacă nu e loc, urcă și se micșorează puțin
  const zc = $('zctl').querySelector('.zrow').getBoundingClientRect();
  if(zc.width){
    const pr = (BOTH() || shownSides()[0] === 'b' ? $('paneB') : $('paneF')).getBoundingClientRect(), zl = zc.left - pr.left, zt = zc.top - pr.top;
    const w = g.W*fit, ox = (r.width - w)/2, oy = pt + (r.height - pt - pb)/2 - g.H*fit/2, bot = oy + g.H*fit;
    if(ox + w > zl - 4 && bot > zt - 6){
      const mc = $('mini').getBoundingClientRect(), mR = mc.width && bot > mc.top - pr.top - 6 ? mc.right - pr.left + 8 : 8;
      const nx = zl - 8 - w;
      if(nx >= mR) dx = nx - ox; else { pb = Math.max(pb, r.height - zt + 8); fit = fitOf(); }
    }
  }
  const zk = clamp(+zf || 1, 0.5, 8), z = fit * zk;
  VIEW = {sm, z, fit, ox:(r.width - g.W*z)/2 + (Math.abs(zk - 1) < 0.01 ? dx : 0), oy:pt + (r.height - pt - pb)/2 - (g.H + up)*z/2 + up*z};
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
  const g = geo(), x = VIEW.ox + g.W*VIEW.z/2, y = VIEW.oy - (stage.classList.contains('nodim') ? 8 : 40) - tagH();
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
function dimSvg(g, sw, fs, x0 = 0){
  const W = g.W, H = g.H, y = -16*sw, x = -16*sw + x0, a = 5*sw;
  const arr = (x1,y1,x2,y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${DIMC}" stroke-width="${1.6*sw}"/>`;
  return `<g class="dims">${arr(0,y,W,y)}<path d="M0 ${y}l${a} ${-a*0.6}v${a*1.2}z M${W} ${y}l${-a} ${-a*0.6}v${a*1.2}z" fill="${DIMC}"/><line x1="0" y1="${y-a}" x2="0" y2="${y+a}" stroke="${DIMC}" stroke-width="${1.6*sw}"/><line x1="${W}" y1="${y-a}" x2="${W}" y2="${y+a}" stroke="${DIMC}" stroke-width="${1.6*sw}"/>
    <text x="${W/2}" y="${y-5*sw}" font-size="${fs*1.15}" text-anchor="middle" fill="${DIMC}" font-family="Archivo,Inter" font-weight="600">${VIEW.sm ? `${W} × ${H} mm` : `${W} mm`}</text>${VIEW.sm ? '</g>' : `
    ${arr(x,0,x,H)}<path d="M${x} 0l${-a*0.6} ${a}h${a*1.2}z M${x} ${H}l${-a*0.6} ${-a}h${a*1.2}z" fill="${DIMC}"/><line x1="${x-a}" y1="0" x2="${x+a}" y2="0" stroke="${DIMC}" stroke-width="${1.6*sw}"/><line x1="${x-a}" y1="${H}" x2="${x+a}" y2="${H}" stroke="${DIMC}" stroke-width="${1.6*sw}"/>
    <text x="${x-6*sw}" y="${H/2}" font-size="${fs*1.15}" text-anchor="middle" fill="${DIMC}" font-family="Archivo,Inter" font-weight="600" transform="rotate(-90 ${x-6*sw} ${H/2})">${H} mm</text></g>`}`;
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
  margine:'<rect x="1" y="1" width="24" height="8" rx="1" fill="#e3262b" fill-opacity=".14"/><path d="M1 9 9 1M7 9l8-8M13 9l8-8M19 9l6-6" stroke="#e3262b" stroke-opacity=".5" stroke-width="1"/>'
};
function renderLegend(){
  const el = $('legend'); if(!el) return;
  const g = geo(), items = [], seen = new Set();
  for(const w of FILM.weldsOf(g)) if(!seen.has(w.t)){ seen.add(w.t); items.push({k:'sudura', t:w.t + (w.dir === 'v' ? ` ${w.w} mm` : '') + ', nu se tipărește'}); }
  if(g.kind === 'plic' && (S.side === 'b' || BOTH())) items.push({k:'clapeta', t:`Clapeta închisă pe verso, ${g.flap} mm, cu banda adezivă dedesubt`});
  if(g.kind === 'menajer' && g.snur) items.push({k:'decupaj', t:'Decupaj pentru șnur'});
  if(!g.folie) items.push({k:'margine', t:`Margine netipăribilă, ${g.safe} mm (apare când muți un element)`});
  el.innerHTML = items.map(n => `<span><svg width="26" height="10" viewBox="0 0 26 10" aria-hidden="true">${LEGI[n.k] || ''}</svg>${esc(n.t)}</span>`).join('');
}
function bagOutline(g){ return g.path; }
function drawBag(){ for(const k of ['f','b']) if(k === 'f' || showTwo()) drawSide(k); renderLegend(); }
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
  const full = bagOutline(g) + ' ' + g.holes.join(' '), real = S.real !== false, bl = clamp(g.W*0.024, 4, 12);
  // dedesubt: umbra pe masă și folia
  L.under.innerHTML = `<defs><filter id="${id}u1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f2(bl)}"/></filter><filter id="${id}u2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f2(bl*0.3)}"/></filter></defs><g transform="${tr}">
    <path d="${full}" fill-rule="evenodd" fill="#10141f" opacity=".2" filter="url(#${id}u1)" transform="translate(${f2(g.W*0.01)} ${f2(g.W*0.024)})"/>
    <path d="${full}" fill-rule="evenodd" fill="#10141f" opacity=".24" filter="url(#${id}u2)" transform="translate(${f2(g.W*0.002)} ${f2(g.W*0.005)})"/>
    ${F.tr ? `<path d="${full}" fill-rule="evenodd" fill="#fff" opacity=".55"/>` : ''}
    <path d="${full}" fill-rule="evenodd" fill="${film}" ${F.tr ? 'fill-opacity=".45"' : ''}/></g>`;
  // peste grafică: relieful foliei (umbre și reflexii), ca imprimarea să pară pe folie
  const E = real && !g.folie ? editorLayers(k, g) : null;
  L.tex.innerHTML = E && E.mul ? `<g transform="${tr}"><image href="${E.mul}" x="0" y="0" width="${g.W}" height="${g.H}" preserveAspectRatio="none"/></g>` : '';
  L.hil.innerHTML = E && E.scr ? `<g transform="${tr}"><image href="${E.scr}" x="0" y="0" width="${g.W}" height="${g.H}" preserveAspectRatio="none" opacity="${dark ? 1 : 0.85}"/></g>` : '';
  // grila, cotele și marginea netipăribilă (doar cât timp lucrezi cu un element)
  let o = `<g transform="${tr}"><path d="${full}" fill="none" fill-rule="evenodd" stroke="${dark ? '#ffffff30' : '#00000022'}" stroke-width="${f2(sw)}"/>`;
  const gs = gridSvg(g, sw, fs, dark);
  o += `<clipPath id="${id}gc"><path d="${full}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id}gc)">${gs.lines}</g>${gs.ticks}`;
  if(g.folie){
    o += `<rect x="-20" y="0" width="${g.W + 40}" height="${g.H}" fill="none" stroke="#3c6f96" stroke-width="${f2(sw)}"/>`;
    o += `<text x="${f2(g.W+8*sw)}" y="${g.H/2}" font-size="${f2(fs)}" fill="#3c6f96" font-family="Archivo,Inter" transform="rotate(90 ${f2(g.W+8*sw)} ${g.H/2})" text-anchor="middle">raport ${g.H} mm, modelul se repetă pe toată rola</text>`;
  } else {
    o += `<pattern id="${id}mh" width="${f2(4*sw)}" height="${f2(4*sw)}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${f2(1.4*sw)}" height="${f2(4*sw)}" fill="#e3262b" fill-opacity=".5"/></pattern>
      <g class="guide" clip-path="url(#${id}gc)"><path d="${full}" fill="none" stroke="#e3262b" stroke-opacity=".12" stroke-width="${f2(2*g.safe)}"/><path d="${full}" fill="none" stroke="url(#${id}mh)" stroke-width="${f2(2*g.safe)}"/></g>`;
  }
  o += dimSvg(g, sw, fs);
  if(g.kind === 'menajer' && g.snur){ const top = bagFx(Object.assign({}, g, {outline:g.path}), film, k, id + 'p').top; if(top) o += top; }
  L.over.innerHTML = o + `</g>`;
  L.snap.innerHTML = '';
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
  c.on('object:added', e => { ensureFaces(e.target); pushHist(k); if(k === 'b' && !H.b.busy && !S.verso && e.target && e.target.kind !== 'legal' && typeof setVerso === 'function') setTimeout(() => { if(!S.verso) setVerso(true); }, 0); });
  c.on('object:modified', () => pushHist(k));
  c.on('object:removed', () => pushHist(k));
  c.on('text:changed', e => { ensureFaces(e.target); changed(true); });
  const ed = () => stage.classList.toggle('editing', !!c.getActiveObject());
  c.on('selection:created', e => { ed(); renderSel(e); }); c.on('selection:updated', e => { ed(); renderSel(e); }); c.on('selection:cleared', e => { ed(); renderSel(e); });
  c.on('object:moving', snapMove);
  c.on('mouse:wheel', opt => { const e = opt.e; if(!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); e.stopPropagation(); zoomAt(e.deltaY < 0 ? 1.12 : 1/1.12, e.offsetX, e.offsetY); });
  let pan = null;
  c.on('mouse:down:before', () => { if(S.side !== k){ setSide(k); renderRight(); } });
  c.on('mouse:down', opt => { if(!opt.target && VIEW.z > VIEW.fit*1.02){ pan = {x:opt.e.clientX ?? opt.e.touches?.[0]?.clientX, y:opt.e.clientY ?? opt.e.touches?.[0]?.clientY}; c.selection = false; } });
  c.on('mouse:move', opt => { if(!pan) return; const x = opt.e.clientX ?? opt.e.touches?.[0]?.clientX, y = opt.e.clientY ?? opt.e.touches?.[0]?.clientY; VIEW.ox += x-pan.x; VIEW.oy += y-pan.y; pan = {x,y}; applyView(); });
  c.on('mouse:up', () => { pan = null; c.selection = true; LAY[k].snap.innerHTML = '';
    // pe telefon, după ce atingi un element, intri în modul de editare cu proprietățile lui
    const o = c.getActiveObject(); if(innerWidth <= 980 && o && typeof sheetOn === 'function' && !sheetOn()) setMTab(o.kind === 'text' || o.type === 'textbox' ? 'text' : RT, true); });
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
/* miniatura celeilalte fețe, în colțul din stânga jos: o apeși și treci pe ea */
let miniT = 0, miniSeq = 0;
function refreshMini(){
  clearTimeout(miniT);
  miniT = setTimeout(async () => {
    if(!showTwo() || BOTH()) return;
    const k = S.side === 'f' ? 'b' : 'f', seq = ++miniSeq;
    $('miniL').textContent = k === 'f' ? 'Față' : (twoSides() ? 'Verso' : 'Verso, fără tipar');
    try{ const u = await mockPNG(k, 150, {objs:{f:sideObjs('f'), b:twoSides() ? sideObjs('b') : []}}); if(seq === miniSeq) $('miniImg').src = u; }catch(e){}
  }, 450);
}
function setSide(k){
  if(S.side === k) return;
  C[S.side].discardActiveObject(); C[S.side].renderAll();
  S.side = k;
  $('paneF').classList.toggle('on', k === 'f'); $('paneB').classList.toggle('on', k === 'b');
  sideState(); stage.dataset.side = k;
  if(stage.classList.contains('narrow')){ sizeCanvases(); fitView(); }
  refreshMini(); renderLegend();
  C[k].renderAll(); renderSel(); changed();
}
