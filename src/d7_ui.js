
/* ===================== UTILITARE UI ===================== */
let toastT = 0;
let toastAt = 0;
function toast(t, ms){ const el = $('toast'); el.textContent = t; el.hidden = !t; clearTimeout(toastT); toastAt = Date.now(); if(t) toastT = setTimeout(() => el.hidden = true, ms || Math.max(4200, t.length*55)); }
function hideToast(){ clearTimeout(toastT); $('toast').hidden = true; }
const dlg = $('dlg');
function openDlg(t, html, cls){ $('dlgT').textContent = t; $('dlgB').innerHTML = html; dlg.className = cls || ''; if(!dlg.open) dlg.showModal(); $('dlgB').scrollTop = 0; }
function closeDlg(){ if(dlg.open) dlg.close(); }
dlg.addEventListener('close', () => { if($('upOut')){ UP.res = null; purgeCustom(); } $('dlgB').innerHTML = ''; changed(); });
dlg.addEventListener('click', e => { if(e.target === dlg) closeDlg(); });
$('dlgX').onclick = closeDlg;
async function copyTxt(t){ try{ await navigator.clipboard.writeText(t); toast('Copiat.'); }catch(e){ toast('Browserul nu a permis copierea.'); } }
const IC2 = {
  down:'<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 20h16"/>',
  ruler:'<path d="M3 15 15 3l6 6L9 21z"/><path d="m7 11 2 2M10 8l2 2M13 5l2 2"/>',
  ext:'<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  up:'<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
  check:'<path d="m5 12 5 5 9-10"/>',
  doc:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  print:'<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  truck:'<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  text:'<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
  graf:'<path d="m12 3 4 7H8z"/><rect x="4" y="14" width="7" height="7" rx="1"/><circle cx="17.5" cy="17.5" r="3.5"/>',
  cul:'<path d="M12 3a9 9 0 0 0 0 18c1.2 0 1.6-1 1.1-1.9-.6-1.1.1-2.1 1.3-2.1H17a4 4 0 0 0 4-4c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="11.5" r="1.3"/><circle cx="10.5" cy="7.5" r="1.3"/><circle cx="15.5" cy="8.5" r="1.3"/>',
  bag:'<path d="M6 8h12l-1 12H7z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff:'<path d="M3 3l18 18M10.6 6.2A10 10 0 0 1 22 12a17 17 0 0 1-3 3.7M6.5 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.2-1"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  img:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  shape:'<path d="m12 3 4 7H8z"/><rect x="4" y="14" width="7" height="7" rx="1"/><circle cx="17.5" cy="17.5" r="3.5"/>',
  tpl:'<rect x="3" y="3" width="18" height="7" rx="1.5"/><rect x="3" y="14" width="8" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  sliders:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.2a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .9-1 1.6v.4M12 17h.01"/>',
  dots:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  close:'<path d="M6 6l12 12M18 6 6 18"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  dup:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  alert:'<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  x:'<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
  okc:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  refresh:'<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/>',
  swap:'<path d="M7 4 3 8l4 4"/><path d="M3 8h14M17 20l4-4-4-4"/><path d="M21 16H7"/>',
  chev:'<path d="m9 6 6 6-6 6"/>', chevl:'<path d="m15 6-6 6 6 6"/>', chevd:'<path d="m6 9 6 6 6-6"/>',
  bank:'<path d="M3 10 12 4l9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
  card:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3"/>',
  pickup:'<path d="M3 21V9l9-5 9 5v12"/><path d="M8 21v-7h8v7"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  phone:'<path d="M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A18 18 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  factory:'<path d="M3 21V10l6 4V10l6 4V6l6-3v18z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  grid:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  ruler:'<path d="M3 15 15 3l6 6L9 21z"/><path d="m7 11 2 2M10 8l2 2M13 5l2 2"/>',
  wave:'<path d="M3 12c3-4 6-4 9 0s6 4 9 0"/><path d="M3 17c3-4 6-4 9 0s6 4 9 0" opacity=".5"/>',
  newp:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 11v6M9 14h6"/>',
  sign:'<path d="M3 17c3-1 5-6 7-6s0 6 2 6 3-4 5-4 2 2 4 2"/><path d="M3 21h18"/>',
  scan:'<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10"/>',
  chat:'<path d="M4 5h16v11H9l-5 4z"/>',
  download:'<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 20h16"/>',
  folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};
const culTxt = n => `${n} ${n === 1 ? 'culoare' : 'culori'} de tipar`;
const svgI = (k, s=20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${IC2[k] || ''}</svg>`;
function iconSvg(ic, col='currentColor'){ return `<svg viewBox="0 0 24 24" ${ic.t==='f' ? `fill="${col}"` : `fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`}>${ic.d.map(d => `<path d="${d}"/>`).join('')}</svg>`; }
const matGroups = mats => ['Virgin','Reciclat','Compostabil'].map(gn => { const ms = mats.filter(m => CFG.mats[m] && CFG.mats[m].g === gn); return ms.length ? `<optgroup label="Gama ${gn.toLowerCase()}">${ms.map(m => `<option value="${m}" ${m===S.mat?'selected':''}>${esc(CFG.mats[m].n)}${CFG.mats[m].rec ? ` (${CFG.mats[m].rec}% reciclat)` : ''}</option>`).join('')}</optgroup>` : ''; }).join('');
const inkSelect = (id, val, extra='') => `<select class="sel" id="${id}" ${extra}>${spotInks().map(i => `<option value="${i.id}" ${i.id===val?'selected':''}>${esc(i.n)}</option>`).join('')}</select>`;
function inkSwatches(sel, used, attr='data-fill'){
  const pool = [inkById('gol')].concat(spotInks(), allInks().filter(i => i.proc && used.includes(i.id)));
  return `<div class="sw">${pool.map(i => `<button type="button" ${attr}="${i.id}" style="background:${i.gol ? `repeating-linear-gradient(45deg,${i.hex} 0 4px,#0000001f 4px 6px)` : i.hex}" class="${used.includes(i.id)?'used':''}" aria-pressed="${i.id===sel}" title="${esc(i.n)} (${esc(i.ref)})" aria-label="${esc(i.n)}"></button>`).join('')}</div>`;
}


IC2.tpl = '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h5"/><circle cx="15" cy="16" r="2"/>';
IC2.user = '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>';
IC2.users = '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>';
IC2.doc = '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>';

/* ===================== PAGINA DE START: produsele, randate realist, cu prețul „de la” ===================== */
const CARDS = {}, CARDP = {};
function sampleObjs(k, size){
  const P = CFG.products[k], sm = SAMPLES[k] || {}, t = TPLS.find(x => x.id === sm.tpl); if(!t) return [];
  const g = geoFor(k, size), pr = Object.assign({}, g.pr.f), m = g.safe + 4; pr.x += m; pr.w -= 2*m; pr.y += m; pr.h -= 2*m;
  if(g.kind === 'maieu' || g.kind === 'banana'){ const top = g.kind === 'maieu' ? g.H*0.3 : g.H*0.14; pr.h -= top - pr.y; pr.y = top; }
  if(g.kind === 'menajer'){ pr.h -= g.hem + 8 - pr.y; pr.y = g.hem + 8; }
  try{ return t.f(pr, Object.assign({}, S.brand, sm.brand || {})).map(o => o.toObject(PROPS)); }catch(e){ return []; }
}
async function cardImg(k, px){
  const key = k + '|' + px; if(CARDS[key]) return CARDS[key];
  CARDS[key] = (async () => { const P = CFG.products[k], sm = SAMPLES[k] || {}; await fontsOk();
    const film = sm.film && P.films.includes(sm.film) ? sm.film : P.d.film;
    const c = await renderMock({prod:k, size:P.d.size, var:P.d.var, film, mat:P.d.mat, filmIn:coexInner(k, film), view:'f', objs:{f:sampleObjs(k, P.d.size)}, px});
    return c.toDataURL('image/png'); })();
  return CARDS[key];
}
/* prețul de pe carduri: la cantitatea minimă reală (nu la cea mai mare treaptă), dimensiunea și materialul implicite, o culoare pe față */
function fromPrice(k){
  if(CFG.fromPrice && CFG.fromPrice[k]) return CFG.fromPrice[k];
  if(API || CARDP[k]) return CARDP[k] || null;
  const P = CFG.products[k], keep = {prod:S.prod, size:S.size, mat:S.mat, thick:S.thick, film:S.film, var:S.var, btd:S.btd, filmIn:S.filmIn};
  try{ Object.assign(S, {prod:k, size:P.d.size, mat:P.d.mat, thick:P.d.thick, film:P.d.film, var:P.d.var || '', btd:false}); const g = geoFor(k, P.d.size);
    CARDP[k] = {unit:calc(P.moq, platesFor({plates:[{side:'f', ink:'negru', custom:false, w:g.pr.f.w*0.5, h:g.pr.f.h*0.3, raster:false}]})).unit, qty:P.moq}; }catch(e){}
  Object.assign(S, keep); return CARDP[k] || null;
}
/* ===================== PRIMA PAGINĂ ===================== */
/* mărci inventate, doar ca exemple pe prima pagină (nu sunt clienți reali) */
const HBR = [
  {name:'livada', slogan:'Fructe proaspete în fiecare zi', font:'Shrikhand', i1:'verdei', i2:'rosu', icon:'apple'},
  {name:'iris', slogan:'Flori și aranjamente', font:'Playfair Display', i1:'violet', i2:'verde', icon:'flower'},
  {name:'cutiuța', slogan:'Cadouri livrate acasă', font:'Baloo 2', i1:'roz', i2:'bleumarin', icon:'gift'},
  {name:'Brutăria Veche', slogan:'Pâine caldă în fiecare dimineață', font:'Lobster', i1:'maro', i2:'portocaliu', icon:'bread'},
  {name:'codița', slogan:'Totul pentru animale', font:'Baloo 2', i1:'alb', i2:'alb', icon:'paw'},
  {name:'boabe', slogan:'Cafea prăjită local', font:'Oswald', i1:'negru', i2:'maro', icon:'coffee'},
  {name:'Lipia Caldă', slogan:'Shaorma și wrapuri la jar', font:'Anton', i1:'rosu', i2:'portocaliu', icon:'flame'}
];
/* scena din antet: familia de ambalaje, cu adâncime (rândul din spate mai sus și mai mic). x, y = colțul din stânga jos
   în % din scenă, w = lățimea imaginii în %; b = mărcile prin care trece (se schimbă câte una, încet) */
const HSC = [
  {k:'snur', film:'negru', tpl:'iconmare', b:[-1], x:1, y:32, w:21, r:-7, m:1},
  {k:'maieu', film:'rosu', tpl:'mare', b:[4], x:71, y:33, w:22, r:6, m:1},
  {k:'maieu', film:'alb', tpl:'mare', b:[0, 3, 1], x:19, y:26, w:24, r:-2},
  {k:'banana', film:'alb', tpl:'vesel', b:[1, 5, 0], x:46, y:28, w:23, r:3},
  {k:'plic', film:'alb', tpl:'mare', b:[2, 4, 0], x:0, y:3, w:24, r:-4},
  {k:'coltar', film:'alb', tpl:'mare', b:[6], x:24, y:2, w:20, r:3, m:1},
  {k:'sac', film:'alb', tpl:'mare', b:[3, 5], x:43, y:4, w:22, r:-2},
  {k:'folie', film:'alb', tpl:'model', b:[2, 1], x:64, y:1, w:34, r:0}
];
function brandObjs(k, tplId, bi, film){
  const P = CFG.products[k], t = TPLS.find(x => x.id === tplId); if(!t) return [];
  const g = geoFor(k, P.d.size), pr = Object.assign({}, g.pr.f), m = g.safe + 4; pr.x += m; pr.w -= 2*m; pr.y += m; pr.h -= 2*m;
  if(g.kind === 'maieu' || g.kind === 'banana'){ const top = g.kind === 'maieu' ? g.H*0.3 : g.H*0.14; pr.h -= top - pr.y; pr.y = top; }
  if(g.kind === 'menajer'){ pr.h -= g.hem + 8 - pr.y; pr.y = g.hem + 8; }
  const dark = lab(hexRgb(filmRender(filmFor({prod:k, film, mat:P.d.mat}))))[0] < 55;
  const b = bi < 0 ? {name:'', slogan:'', font:'Montserrat', i1:dark ? 'alb' : 'verdei', i2:dark ? 'alb' : 'verdei', icon:'recycle'} : Object.assign({phone:'', web:''}, HBR[bi]);
  try{ return t.f(pr, b).map(o => o.toObject(PROPS)); }catch(e){ return []; }
}
const HIMG = {};
function heroImg(it, bi, px){
  const key = [it.k, it.film, it.view || 'f', it.tpl, bi, px].join('|'); if(HIMG[key]) return HIMG[key];
  HIMG[key] = (async () => { const P = CFG.products[it.k]; await fontsOk();
    const view = it.view || 'f', objs = {f:view === 'f' ? brandObjs(it.k, it.tpl, bi, it.film) : [], b:view === 'b' ? [] : []};
    const c = await renderMock({prod:it.k, size:P.d.size, var:P.d.var, film:it.film, mat:P.d.mat, filmIn:coexInner(it.k, it.film), view, objs, px});
    return c.toDataURL('image/png'); })();
  return HIMG[key];
}
let HXT = 0, HXN = 0;
function renderHero(){
  const sc = $('hxScene'); if(!sc) return;
  const W = sc.clientWidth || 600, H = sc.clientHeight || 420, dpr = Math.min(2, devicePixelRatio || 1), small = W < 520;
  // pe telefon: patru ambalaje, mai mari
  const MOB = {2:{x:2, y:22, w:34, r:-4}, 3:{x:33, y:24, w:33, r:2}, 4:{x:66, y:20, w:31, r:5}, 6:{x:8, y:2, w:30, r:-3}, 7:{x:50, y:1, w:46, r:0}};
  const items = HSC.map((it, i) => small && MOB[i] ? Object.assign({}, it, MOB[i]) : it).filter(it => prodOn(CFG.products[it.k] || {on:0}) && !(small && it.m));
  sc.querySelectorAll('.hi').forEach(e => e.remove());
  clearInterval(HXT);
  items.forEach((it, n) => {
    const P = CFG.products[it.k], g = geoFor(it.k, P.d.size), wpx = W*it.w/100;
    const px = Math.round(wpx*dpr*(g.H/(g.W + 50)));               // înălțimea corpului, din lățimea imaginii (cu umbra)
    const im = document.createElement('img'); im.className = 'hi off'; im.alt = ''; im.style.cssText = `left:${it.x}%;bottom:${it.y}%;width:${it.w}%;--r:${it.r}deg;z-index:${n + 1}`;
    sc.appendChild(im); it.el = im; it.i = 0; it.px = px;
    setTimeout(() => heroImg(it, it.b[0], px).then(u => { im.src = u; im.onload = () => im.classList.remove('off'); }).catch(() => {}), 60*n);
  });
  // o marcă nouă la câteva secunde, pe câte un ambalaj (nu și cu „mișcare redusă”)
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cyc = items.filter(it => it.b.length > 1);
  HXT = setInterval(async () => {
    if(VIEW_NOW !== 'alege' || document.hidden || !cyc.length) return;
    const it = cyc[HXN++ % cyc.length]; it.i = (it.i + 1) % it.b.length;
    try{ const u = await heroImg(it, it.b[it.i], it.px); const old = it.el, nu = old.cloneNode(); nu.src = u; nu.classList.add('off'); old.after(nu); it.el = nu;
      nu.onload = () => { requestAnimationFrame(() => { nu.classList.remove('off'); old.classList.add('off'); setTimeout(() => old.remove(), 1000); }); }; }catch(e){}
  }, 3200);
}
/* restul gamei Electric (cu ofertă, nu din configurator): desene simple, cu linkuri spre site-ul principal */
const GAMA = [
  {ph:'sacose', n:'Sacoșe și pungi', t:'Maieu, banană, pungi alimentare și biodegradabile.', u:'https://bagstodoor.ro/pungi-si-sacose'},
  {ph:'plicuri', n:'Plicuri de curierat', t:'Autoadezive, coextrudate, albe sau colorate.', u:'https://bagstodoor.ro/plicuri-curierat'},
  {ph:'saci', n:'Saci menajeri', t:'Pe rolă, cu sau fără șnur, în mai multe volume.', u:'https://bagstodoor.ro/saci-menajeri'},
  {ph:'folii', n:'Folii', t:'Stretch, construcții, UV pentru solarii și sere.', u:'https://bagstodoor.ro/folii'},
  {ph:'flacoane', n:'Flacoane, borcane și închideri', t:'PET și HDPE, cu capace, pompițe și pulverizatoare.', u:'https://bagstodoor.ro/flacoane-si-sisteme-de-inchidere-dozare'},
  {ph:'doze', n:'Doze PET', t:'Cu capac din aluminiu, pentru băuturi și deserturi.', u:'https://bagstodoor.ro/doze-pet-si-capace'},
  {ph:'coltare', n:'Ambalaje fast-food', t:'Colțare pentru shaorma, burger și wrap.', u:'https://bagstodoor.ro/ambalaje-fast-food'},
  {n:'Marcă proprie', t:'De la idee la ambalajul livrat: concept, design 3D, prototip, matriță și producție.', u:'https://electricsrl.ro/marca-proprie', red:1}
];
function renderAlege(){
  const on = Object.entries(CFG.products).filter(([k,P]) => prodOn(P));
  updProjBtn();
  $('pgrid').innerHTML = on.map(([k,P]) => {
    const sz = P.sizes[0], sz2 = P.sizes[P.sizes.length-1], fp = fromPrice(k), {U} = unitOf(P);
    const dims = P.kind === 'folie' ? `lățime ${sz[0]}–${sz2[0]} mm` : P.sizes.length > 1 ? `${Math.min(...P.sizes.map(z => z[0]))}–${Math.max(...P.sizes.map(z => z[0]))} mm lățime` : `${sz[0]}×${sz[1]} mm`;
    return `<div class="pcw"><a class="pc" href="#editor" data-start="${k}"><div class="art"><img data-card="${k}" alt="${esc(PNAME2[k] || P.n)}, randare"></div><div class="ft"><h3>${esc(PNAME2[k] || P.n)}</h3><p class="sub">${esc(P.sub || '')}</p>
      <p class="spec"><b>${P.sizes.length} ${P.sizes.length === 1 ? 'mărime' : 'mărimi'}</b> · ${dims} · minim ${ni(P.moq)} ${U}</p>
      ${fp ? `<div class="from">de la <b>${nf(fp.unit, P.unit === 'kg' ? 2 : 3)} lei/${U}</b> + TVA</div>` : ''}
      <span class="pers">Personalizează</span></div></a><button type="button" class="pcsheet" data-tsheet="${k}" aria-label="Fișa tehnică: ${esc(PNAME2[k] || P.n)}">${svgI('ruler', 16)}<span>Fișă tehnică</span></button></div>`;
  }).join('');
  $('hxCats').innerHTML = on.map(([k,P]) => { const fp = fromPrice(k), {U} = unitOf(P);
    return `<a class="hx-cat" href="#editor" data-start="${k}"><img data-card="${k}" alt=""><span><b>${esc(PSHORT[k] || P.n)}</b><small>${fp ? `de la ${nf(fp.unit, P.unit === 'kg' ? 2 : 3)} lei/${U}` : `${P.sizes.length} mărimi`}</small></span></a>`; }).join('');
  $('gamaGrid').innerHTML = GAMA.map(x => x.red
    ? `<a class="gm red" href="${x.u}" target="_blank" rel="noopener"><span class="gt2"><b>${esc(x.n)}</b><span>${esc(x.t)}</span><em>Vezi pe electricsrl.ro ↗</em></span></a>`
    : `<a class="gm" href="${x.u}" target="_blank" rel="noopener"><img data-ph="${x.ph}" alt="${esc(x.n)}, Electric" width="640" height="360"><span class="gt2"><b>${esc(x.n)}</b><span>${esc(x.t)}</span><em>Vezi în magazinul Bags to Door ↗</em></span></a>`).join('');
  document.querySelectorAll('[data-ph]').forEach(im => { const u = IMG['ph/' + im.dataset.ph]; if(u && im.getAttribute('src') !== u) im.src = u; });
  const mq = CFG.products.maieu, fm = mq && prodOn(mq) ? fromPrice('maieu') : null;
  $('stMeta').innerHTML = fm ? `Exemplu: sacoșă maieu, ${ni(fm.qty)} buc. · ${nf(fm.unit, 4)} lei/buc. + TVA, tipar într-o culoare, clișee incluse, fără transport` : '';
  const th = $('tolHome'); if(th) th.textContent = tolTxt();
  document.querySelectorAll('[data-card]').forEach(async im => { try{ im.src = await cardImg(im.dataset.card, im.closest('.hx-cat') ? 120 : 420); }catch(e){} });
  requestAnimationFrame(renderHero);
}
/* ===================== EDITOR: PANOUL DIN STÂNGA ===================== */
let PRICE = null, QTY_CUSTOM = false;
/* prețul afișat e întotdeauna cel confirmat de server pentru configurația curentă: la orice schimbare se invalidează
   pe loc (chiar înainte de recalculare), răspunsurile pentru o configurație veche se ignoră, iar la eroare apare reîncercarea */
const QST = {key:'', busy:false, err:''};
const quoteKey = () => JSON.stringify([jobSpec(), S.code || '', DIST ? DIST.email : '', CFG.v || 0]);
const priceOk = () => !!(PRICE && PRICE._key === QST.key && QST.key === quoteKey() && !QST.err && !QST.busy);
function invalidatePrice(){ const k = quoteKey(); if(k === QST.key && (PRICE || QST.busy)) return; QST.key = k; QST.err = ''; PRICE = null; gateOrder(); }
function gateOrder(){ const b = $('btnOrder'); if(!b) return; { const l = b.querySelector('span'); if(l) l.textContent = CART.length ? `Finalizează coșul (${CART.length})` : 'Comandă'; const c = $('btnCart'); if(c){ c.disabled = lastChecks.some(x => x.l === 'e') || !priceOk(); const cl = c.querySelector('span'), ct = CARTX.size ? `Adaugă ${CARTX.size + 1} mărimi în coș` : 'Adaugă în coș'; if(cl) cl.textContent = ct; c.setAttribute('aria-label', ct); } } const e = lastChecks.some(c => c.l === 'e'); b.disabled = !CART.length && (e || !priceOk()); b.title = e ? 'Rezolvă întâi verificările marcate cu roșu' : !priceOk() ? 'Așteptăm prețul confirmat' : ''; const bi = $('buyInfo'); if(bi) bi.innerHTML = buyBarHtml(); }
const PSHORT = {plic:'Plic curier', maieu:'Maieu', banana:'Banană', sac:'Sac', menajer:'Sac menajer', snur:'Sac cu șnur', coltar:'Colțar', folie:'Folie'};
const PNAME2 = {plic:'Plic de curierat', maieu:'Sacoșă maieu', banana:'Sacoșă banană', sac:'Sac', menajer:'Sac menajer simplu', snur:'Sac menajer cu șnur', coltar:'Colțar fast-food', folie:'Folie la rolă'};
const PNOUN = {plic:'plic', maieu:'sacoșă', banana:'sacoșă', sac:'sac', menajer:'sac', snur:'sac', coltar:'colțar', folie:'folie'};
function sizeLabel(P, z){ return P.kind === 'plic' ? `${z[0]} × ${z[1]} mm + clapetă ${P.flap}` : P.kind === 'folie' ? `lățime ${z[0]} mm · raport ${z[1]}` : typeof z[2] === 'string' ? `${z[2]} · ${z[0]} × ${z[1]} mm` : `${z[0]} × ${z[1]} mm${z[2] ? ` · pliuri ${z[2]}` : ''}`; }
/* plăcuțele de tipar cu costul lor (ca la server) */
const platesCost = pl => pl.map(p => { const pw = p.w + 2*CFG.plateMargin, ph = p.h + 2*CFG.plateMargin, cm2 = pw*ph/100; return Object.assign({}, p, {pw, ph, cm2, cost:Math.max(CFG.plateMin, cm2*CFG.plateCm2)}); });
const matShort = id => { const M = CFG.mats[id] || {}; return M.s || M.code || M.n || id; };
const matSub = id => { const M = CFG.mats[id] || {}, pl = CFG.products[S.prod].kind === 'plic', lay = pl ? (M.coex ? ', 2 straturi' : ', un strat') : '';
  return M.comp ? 'Compostabil EN 13432, gama NU SUNT PLASTIC' : M.g === 'Reciclat' ? `Reciclat ${M.rec || ''}%${lay}` : `Virgin${lay}`; };
/* cât crește prețul cu tipar pe verso: exact, după grafica de pe verso, sau estimat pentru o culoare dacă verso-ul e gol */

/* cât crește prețul cu tipar pe verso: îl calculează serverul (pe site) sau pagina (în demonstrație), la fel */
function versoDelta(){ return PRICE && PRICE._prod === S.prod && PRICE.verso ? PRICE.verso : null; }
const bani = v => nf(v*100, v*100 < 10 ? 2 : 1) + ' bani';
function filmSwatches(list, cur, attr, hexCur, inId, lbl){
  return `<div class="sw" role="radiogroup" aria-label="${esc(lbl || 'Culoarea foliei')}">${list.map(f => {
    if(f === 'custom') return `<button type="button" class="swc" ${attr}="custom" style="--c:${hexCur || CFG.films.custom.hex}" role="radio" aria-checked="${cur==='custom'}" title="Altă culoare, la alegere" aria-label="Altă culoare, la alegere"></button><input type="color" id="${inId}" class="fcol" value="${hexCur || CFG.films.custom.hex}" tabindex="-1" aria-hidden="true">`;
    const F = CFG.films[f];
    return `<button type="button" ${attr}="${f}" style="--c:${F.hex}" role="radio" aria-checked="${f===cur}" title="${esc(F.n)}" aria-label="${esc(F.n)}"></button>`;
  }).join('')}</div>`;
}
const filmName = (id, hex) => id === 'custom' ? 'Altă culoare · ' + (hex || CFG.films.custom.hex).toUpperCase() : CFG.films[id].n;
function filmHtml(P){
  const F = filmFor(S), co = !!F.coex, nm = filmName(S.film, S.filmHex);
  const fem = {alb:'albă', negru:'neagră', galben:'galbenă', rosu:'roșie', albastru:'albastră', verde:'verde', mov:'mov', transparent:'transparentă'};
  const lbl = co ? `Exterior ${nm.toLowerCase()}` : S.film === 'custom' ? `Folie, ${nm.toLowerCase()}` : `Folie ${fem[S.film] || nm.toLowerCase()}`;
  const head = `<div class="filmr"><b>${esc(lbl)}</b>${filmSwatches(P.films, S.film, 'data-film', S.filmHex, 'filmCustom', co ? 'Culoarea exterioară' : 'Culoarea foliei')}</div>`;
  if(!co) return head + (S.film === 'custom' ? '<p class="hint2">Folia se colorează în masă la nuanța aleasă. Nuanța exactă o confirmăm la bunul de tipar.</p>' : '');
  /* plicul coextrudat: exteriorul și interiorul se aleg separat; culoarea unui strat se vede puțin prin celălalt */
  const inId = coexPick(S.prod, S.film, S.filmIn), inN = filmName(inId, S.filmInHex).toLowerCase();
  const inHead = `<div class="filmr"><b>Interior ${esc(inN)}</b>${filmSwatches(filmsIn(S.prod), inId, 'data-filmin', S.filmInHex, 'filmInCustom', 'Culoarea interioară')}</div>`;
  const outL = relLum(filmRender(filmBase(S.film, S.filmHex))), inL = relLum(filmRender(filmBase(inId, S.filmInHex)));
  const why = inId === S.film && S.film !== 'custom' ? 'Aceeași culoare la interior și la exterior.'
    : outL > 0.6 && inL < 0.2 ? 'Interiorul închis ascunde conținutul. Se vede ușor prin exteriorul deschis, așa că albul iese alb-gri.'
    : inL > 0.6 ? 'Culoarea exterioară se vede ușor prin interiorul deschis (la roșu, interiorul iese alb-rozaliu).'
    : 'Culoarea fiecărui strat se vede ușor prin celălalt.';
  return head + inHead + `<div class="lyres"><span class="lyc" style="--a:${F.rhex};--b:${F.inHex}"></span><span><b>Exterior ${esc(nm.toLowerCase())}, interior ${esc(inN)}</b>${why} Randarea arată nuanța rezultată.</span></div>
    ${S.film === 'custom' || inId === 'custom' ? '<p class="hint2">Nuanța exactă a culorii la alegere o confirmăm la bunul de tipar.</p>' : ''}`;
}
const inkNames = ids => ids.map(id => (inkById(id) || {}).n || id).join(', ');
const unitOf = P => P.unit === 'kg' ? {u:'kg', U:'kg', dec:2} : {u:'buc', U:'buc.', dec:4};
function renderLeft(){
  const P = CFG.products[S.prod], g = geo(), pl = plateList(), r = PRICE && PRICE._prod === S.prod ? PRICE : null, {u, U, dec} = unitOf(P);
  const fi = [...new Set(pl.filter(p => p.side === 'f').map(p => p.ink))], bi = [...new Set(pl.filter(p => p.side === 'b').map(p => p.ink))];
  const grams = gramsNow(), manual = parseFloat((P.wt || {})[S.size]) > 0, thin = P.handles && S.thick < 50, fo = P.kind === 'folie';
  const mp = {}; (r && r.mats || []).forEach(m => mp[m.id] = m.unit);
  const tiers = (r && r.tiers) || P.tiers.map(q => ({q})), best = tiers[0] && tiers[0].unit, vd = !fo ? versoDelta() : null;
  const mats = ['Virgin','Reciclat','Compostabil'].flatMap(gn => P.mats.filter(m => CFG.mats[m] && CFG.mats[m].g === gn));
  const low = S.qty > 0 && S.qty < P.moq, gross = v => r2(v + r2(v*CFG.vat/100));
  $('pLeft').innerHTML = `<div class="ptiles" role="radiogroup" aria-label="Produsul">${Object.entries(CFG.products).filter(([k,p]) => prodOn(p)).map(([k,p]) => `<button type="button" class="ptile" data-prod="${k}" role="radio" aria-checked="${k===S.prod}"><img data-tile="${k}" alt="">${esc(PSHORT[k] || p.n)}</button>`).join('')}</div>
  <div class="phd"><h2>${esc(PNAME2[S.prod] || P.n)}</h2><small>${esc(P.sub)}</small></div>
  <label class="fld"><span class="fl2">Dimensiune${fo ? '' : ', lățime × lungime'}</span><select id="selSize">${P.sizes.map((z,i) => `<option value="${i}" ${i===S.size?'selected':''}>${esc(sizeLabel(P, z))}</option>`).join('')}</select></label>
  ${cartSizesHtml()}
  ${P.vars && P.vars.length > 1 ? `<div class="seg2" role="radiogroup" aria-label="Varianta">${P.vars.map(v => `<button type="button" data-var="${v.id}" role="radio" aria-checked="${v.id===S.var}">${esc(v.n)}<small>${esc(v.sub || '')}</small></button>`).join('')}</div>` : ''}
  <div class="fgrid2">
    <label class="fld"><span class="fl2">Material</span><select id="selMat">${mats.map(m => `<option value="${m}" ${m===S.mat?'selected':''}>${esc(matShort(m))}</option>`).join('')}</select></label>
    <div class="fld"><span class="fl2">Grosime</span><div class="step"><button type="button" data-th="-" aria-label="Mai subțire">−</button><input id="thIn" inputmode="numeric" value="${S.thick}" aria-label="Grosime în microni"><span>µm</span><button type="button" data-th="+" aria-label="Mai gros">+</button></div></div>
  </div>
  <p class="pnote">${esc(matSub(S.mat))} · <b>${nf(grams, 2)} g</b>/${P.unit === 'kg' ? 'raport' : 'buc.'}${manual ? ' (cântărit)' : ''}${mats.length > 1 ? ` · <button type="button" class="lnk" id="matCmp">compară materialele</button>` : ''}</p>
  ${thin ? `<div class="warnl">Sub 50 µm, sacoșele cu mâner se pot livra doar în afara României (Legea 87/2018).</div>` : ''}
  <div class="sec">${filmHtml(P)}</div>
  ${fo ? '' : `<div class="sec"><h3>Tipar</h3><div class="tp">
    <div class="tpr"><span class="dots" aria-hidden="true">${fi.map(id => `<span class="dot" style="background:${inkHex(id)}"></span>`).join('') || '<span class="dot" style="background:#fff"></span>'}</span><span class="t"><b>Față</b><small>${fi.length ? `${esc(culTxt(fi.length))}: ${esc(inkNames(fi))}` : 'încă fără grafică'}</small></span></div>
    <button type="button" class="tpr" role="switch" aria-checked="${!!S.verso}" data-verso><span class="swt" aria-hidden="true"></span><span class="t"><b>Tipar pe verso</b><small>${!S.verso ? 'versoul rămâne alb, fără tipar' : bi.length ? `${esc(culTxt(bi.length))}: ${esc(inkNames(bi))}` : 'pornit; adaugă grafica pe verso'}</small></span>${vd ? `<em>${S.verso && bi.length ? '' : '+'}${nf(vd.unit, dec)} lei/${U}</em>` : ''}</button>
  </div></div>`}
  <div class="sec"><div class="sh"><span>Cantitate</span>${QTY_CUSTOM ? '' : `<button type="button" class="lnk" id="qtyAlt">Alt tiraj</button>`}</div>
    <table class="qt"><thead><tr><th scope="col">${P.unit === 'kg' ? 'Kilograme' : 'Bucăți'}</th><th scope="col">Lei/${U}<sup>1</sup></th><th scope="col">Cu TVA</th></tr></thead><tbody>${tiers.map(t => { const sv = best > 0 && t.unit ? Math.round((1 - t.unit/best)*100) : 0; return `<tr data-q="${t.q}" class="${t.q===S.qty ? 'on' : ''}" tabindex="0" role="button" aria-pressed="${t.q===S.qty}" aria-label="${ni(t.q)} ${U}${t.unit ? `, ${nf(t.unit, dec)} lei pe ${U === 'kg' ? 'kilogram' : 'bucată'}` : ''}"><td>${ni(t.q)}</td><td>${t.unit ? nf(t.unit, dec) : '…'}${sv > 0 ? `<small>−${sv}%</small>` : ''}</td><td>${t.unit ? nf(gross(t.unit*t.q)) : '…'}</td></tr>`; }).join('')}</tbody></table>
    ${QTY_CUSTOM ? `<div class="qalt"><label class="r2" style="flex:1"><span class="sr">Alt tiraj</span><input class="in" type="number" id="qtyIn" min="${P.step}" step="${P.step}" value="${S.qty}" inputmode="numeric" aria-label="Alt tiraj, în ${U}"><span class="muted">${U}</span></label><button type="button" class="btn sm" id="qtyOk">Gata</button></div>` : ''}
    <p class="fn"><sup>1</sup> Fără TVA, cu clișeele și pregătirea graficii incluse. Transportul îl alegi la comandă. Minim ${ni(P.moq)} ${U}.${tolTxt() ? ` Cantitatea livrată: ${tolTxt('short')}.` : ''}</p>
    ${low ? `<div class="note y qlow" role="status">${svgI('info',18)}<span>Sub minimul de ${ni(P.moq)} ${U} nu putem comanda online. Îți putem trimite o ofertă separată, după ce verificăm dacă tirajul se poate produce; cererea nu e o confirmare de producție.<br><button type="button" class="btn sm" id="leadBtn" style="margin-top:8px">Cere ofertă pentru ${ni(S.qty)} ${U}</button></span></div>` : ''}
    <div class="qalt"><button type="button" class="lnk" id="priceAll">Toate prețurile</button></div>
  </div>
  ${P.btd ? `<label class="btd"><input type="checkbox" id="btdChk" ${S.btd?'checked':''}><span><b>−${CFG.btdPct}% cu chenarul Bags to Door</b>Punem jos, pe față, un chenar mic cu sigla Bags to Door și adresele site-urilor, în aceeași culoare cu restul graficii, fără clișeu în plus.</span></label>` : ''}
  <div class="pbox" id="pbox">${priceBoxHtml()}</div>`;
  document.querySelectorAll('[data-tile]').forEach(async im => { try{ im.src = await cardImg(im.dataset.tile, 120); }catch(e){} });
  renderPbSum();
}
/* tabelul complet: toate materialele × toate cantitățile, pentru grafica de acum (calculat odată cu prețul) */
function priceMatrixHtml(){
  const P = CFG.products[S.prod], u = P.unit === 'kg' ? 'kg' : 'buc', dec = P.unit === 'kg' ? 2 : 4, pl = jobSpec().plates, mx = (PRICE && PRICE.matrix) || {};
  const mats = ['Virgin','Reciclat','Compostabil'].flatMap(gn => P.mats.filter(m => CFG.mats[m] && CFG.mats[m].g === gn));
  const qs = [...new Set(Object.keys(mx).map(k => +k.split('|')[0]))].sort((a,b) => a-b);
  const fi = pl.filter(p => p.side !== 'b').length, bi = pl.length - fi;
  const cell = (q, m) => { const v = mx[q + '|' + m]; return `<td><button type="button" data-pm="${m}" data-pq="${q}" aria-pressed="${m===S.mat && q===S.qty}">${v != null ? nf(v, dec) : '…'}</button></td>`; };
  return `<p class="muted" style="margin:0 0 8px">Preț pe ${u === 'kg' ? 'kg' : 'bucată'}, în lei fără TVA, pentru ${esc(geo().label)}, ${S.thick} µm, ${fi} ${fi===1?'culoare':'culori'} pe față${bi ? ` și ${bi} pe verso` : ''}${PRICE && PRICE.dist ? ', la prețul tău de distribuitor' : ''}. Clișeele și pregătirea graficii sunt incluse. Apasă pe un preț ca să-l alegi.</p>
  <div style="overflow-x:auto"><table class="pmx"><thead><tr><th>Cantitate</th>${mats.map(m => `<th>${esc(matShort(m))}<small>${esc(CFG.mats[m].g)}</small></th>`).join('')}</tr></thead>
  <tbody>${qs.map(q => `<tr><th>${ni(q)}</th>${mats.map(m => cell(q, m)).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="muted" style="margin:8px 0 0">Transportul se calculează la finalizarea comenzii, după greutate: curier, palet sau ridicare din fabrică.</p>`;
}
/* totalul cu TVA, rotunjit ca pe server: produsele, minus codul, plus TVA la bani */
/* rotunjirea la bani, ca pe server (PHP round: jumătatea se rotunjește în sus, fără erorile binare de tip 6537,825 → 6537,82) */
const r2 = v => Math.sign(v)*Math.round(Math.abs(v)*100 + 1e-7)/100;
function totalsOf(r, ship){ const cd = r && r.code && r.code.ok ? r.code.disc : 0, net = r2(r.net - cd), vat = r2((net + (ship || 0))*CFG.vat/100); return {cd, net, vat, total:r2(net + (ship || 0) + vat)}; }
function buyBarHtml(){
  const P = CFG.products[S.prod], r = PRICE, {U, dec} = unitOf(P);
  const q = $('pbQty'); if(q) q.textContent = `${ni(S.qty)} ${U} · cu TVA`;
  if(QST.err) return `<b class="bt" aria-hidden="true">— lei</b><span class="bq err" role="alert">Nu am primit prețul.<button type="button" class="lnk" id="qRetry">Reîncearcă</button></span>`;
  if(!r || !priceOk()) return `<b class="bt" aria-hidden="true">… lei</b><span class="bq" role="status">Recalculăm prețul…</span>`;
  const t = totalsOf(r);
  return `<b class="bt">${nf(t.total)} lei</b><span class="bq">${nf(r.unit, dec)} lei/${U} + TVA${t.cd ? `, cu codul ${esc(r.code.code)}` : ''}</span>`;
}
function renderPbSum(){
  const el = $('pbSum'); if(!el) return;
  const P = CFG.products[S.prod];
  el.innerHTML = `<b>${esc(PNAME2[S.prod] || P.n)} · ${esc(sizeLabel(P, P.sizes[S.size] || P.sizes[0]))}</b><span> · ${esc(matShort(S.mat))} ${S.thick} µm</span>`;
  const b = $('msumP'); if(b) b.setAttribute('aria-label', `Produsul: ${P.n}, ${sizeLabel(P, P.sizes[S.size] || P.sizes[0])}. Schimbă produsul, mărimea sau cantitatea`);
}
const codeFieldHtml = cd => cd && cd.ok
  ? `<div class="codeok"><span>Codul ${esc(cd.code)} e aplicat: ${esc(cd.label)}</span><button type="button" class="lnk" data-codedel>Scoate codul</button></div>`
  : `<details class="codeb" ${S.code ? 'open' : ''}><summary class="lnk" style="list-style:none;cursor:pointer;margin-top:8px;font-size:13px">Ai un cod de reducere sau de recomandare?</summary><div class="codef"><input class="in" data-codein value="${esc(S.code || '')}" placeholder="Scrie codul" autocomplete="off" aria-label="Cod de reducere"><button type="button" class="btn" data-codeapply>Aplică</button></div>${cd && !cd.ok && cd.msg ? `<div class="codeerr">${esc(cd.msg)}</div>` : ''}</details>`;
function priceBoxHtml(){
  const P = CFG.products[S.prod], r = PRICE && PRICE._prod === S.prod ? PRICE : null, err = qtyErr(S.qty), u = P.unit === 'kg' ? 'kg' : 'buc', dec = P.unit === 'kg' ? 2 : 4;
  if(!r) return '<div class="pb-load">Calculăm prețul…</div>';
  const vd = r.nB ? versoDelta() : null, t = totalsOf(r);
  return `<div class="pb-h"><span>Totalul produselor</span>${r.dist ? `<span class="distb">preț de distribuitor</span>` : ''}</div>
  ${err ? `<div class="err" style="margin-bottom:6px">${esc(err)}</div>` : ''}
  <div class="pb-rows">
    <div><span>${ni(S.qty)} ${u} × ${nf(r.unit, dec)} lei</span><b>${nf(r.net)} lei</b></div>
    ${(() => { const m = filmPerM({prod:S.prod, size:S.size, mat:S.mat, thick:S.thick}); return m ? `<div class="sub"><span>Informativ: ${nf(r.unit*m.kgm, 3)} lei/m liniar (${nf(m.gm, 1)} g/m, ${ni(Math.round(S.qty*m.mkg))} m)</span><b></b></div>` : ''; })()}
    ${r.tierDisc ? `<div class="sub g"><span>Reducere de cantitate, −${nf(r.tierDisc, 0)}%</span><b>inclusă</b></div>` : ''}
    ${r.promo ? `<div class="sub g"><span>${esc((CFG.promo || {}).label || 'Reducere')}, −${nf(r.promo, 0)}%</span><b>inclusă</b></div>` : ''}
    ${r.disc ? `<div class="sub g"><span>Reducere Bags to Door, −${Math.round(r.disc*100)}%</span><b>inclusă</b></div>` : ''}
    ${r.dist && r.dist.disc ? `<div class="sub g"><span>Prețul tău de distribuitor, −${nf(r.dist.disc, 0)}%</span><b>inclus</b></div>` : ''}
    ${t.cd ? `<div class="sub g"><span>Cod ${esc(r.code.code)}, ${esc(r.code.label)}</span><b>−${nf(t.cd)} lei</b></div>` : ''}
    <div class="sub"><span>TVA ${CFG.vat}%</span><b>${nf(t.vat)} lei</b></div>
    <div class="tot"><span>Total cu TVA</span><b>${nf(t.total)} lei</b></div>
  </div>
  ${codeFieldHtml(r.code)}
  ${vd ? `<div class="nov">Fără verso ar fi cu <b>${nf(vd.net)} lei</b> mai ieftin. <button type="button" class="lnk" data-verso>Scoate verso-ul</button></div>` : ''}
  <ul class="pb-in"><li>${svgI('check',16)}<span>Clișeele de tipar și pregătirea graficii sunt incluse</span></li><li>${svgI('check',16)}<span>${P.unit !== 'kg' && r.kg ? `${nf(r.kg, r.kg < 100 ? 1 : 0)} kg; transportul îl alegi la comandă` : 'Transportul îl alegi la comandă'}</span></li><li>${svgI('check',16)}<span>Execuție: ${esc(CFG.lead)}</span></li>${tolTxt() ? `<li>${svgI('info',16)}<span>${esc(tolTxt())}</span></li>` : ''}</ul>`;
}
const CART_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L21 8H6.2"/><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/></svg>';

/* ===================== EDITOR: UNELTELE ȘI PANOUL UNEALTEI ===================== */
let RT = 'logo', GTAB = 'forme';
const KNAME = {text:'Text', shape:'Formă', icon:'Iconiță', logo:'Siglă', qr:'Cod QR', vec:'Siglă', photo:'Imagine', legal:'Banda legală'};
const RTN = {logo:'Sigla ta', text:'Text', sabloane:'Șabloane', grafica:'Grafică', culori:'Culori de tipar', straturi:'Straturi', ajutor:'Ajutor', altele:'Altele'};
const RAIL = [['logo','Logo','img'],['text','Text','text'],['sabloane','Șabloane','tpl'],['grafica','Grafică','graf'],['culori','Culori','cul'],['straturi','Straturi','layers']];
function objName(o){ if(o.kind === 'text'){ const t = String(o.text || '').replace(/\s+/g, ' ').trim(); return t.length > 28 ? t.slice(0, 27).trimEnd() + '…' : (t || 'Text'); } if(o.kind === 'logo') return 'Siglă ' + (S.brand.name || ''); if(o.meta && o.meta.src) return o.meta.src; if(o.kind === 'icon') return 'Iconiță ' + ((ICONS.find(i => i.n === o.meta?.icon) || {}).l || ''); return KNAME[o.kind] || 'Element'; }
const isSample = o => !!(o && o.meta && o.meta.sample);
const railOn = () => { const m = $('edgrid').dataset.mtab; return m === 'produs' ? 'produs' : (cv().getActiveObject() ? '' : RT); };
function renderRail(){
  const a = railOn(), el = $('rail'); if(!el) return;
  el.innerHTML = RAIL.map(([k,n,i]) => `<button type="button" class="tool" data-rt="${k}" aria-pressed="${a===k}">${svgI(i,22)}<span>${n}</span></button>`).join('')
    + `<button type="button" class="tool tab" data-mt="produs" aria-pressed="${a==='produs'}">${svgI('sliders',22)}<span>Produs</span></button>`
    + `<button type="button" class="tool end" data-rt="ajutor" aria-pressed="${a==='ajutor'}">${svgI('help',22)}<span>Ajutor</span></button>`;
}
function renderRight(){
  $('pRight').innerHTML = `<div class="ctx" id="ctx"></div>`;
  refreshCtx(); renderRail(); if(typeof renderMTabs === 'function') renderMTabs(); if(typeof sheetTitle === 'function') sheetTitle();
}
function renderLayers(){
  const el = $('layers'); if(!el) return;
  const act = cv().getActiveObjects(), objs = cv().getObjects().slice().reverse();
  el.innerHTML = objs.length ? objs.map(o => { const i = cv().getObjects().indexOf(o); return `<li data-layer="${i}" class="${act.includes(o) ? 'on' : ''}">${o.kind === 'photo' || o.kind === 'vec' ? svgI('img',18) : o.kind === 'text' ? svgI('text',18) : o.kind === 'legal' ? svgI('lock',18) : svgI('shape',18)}<span>${esc(objName(o))}${isSample(o) ? ' <small class="muted">exemplu</small>' : ''}</span>${o.kind === 'legal' ? '<small class="muted">obligatorie</small>' : `<button type="button" data-eye="${i}" aria-label="${o.visible === false ? 'Arată' : 'Ascunde'} ${esc(objName(o))}">${svgI(o.visible === false ? 'eyeoff' : 'eye',18)}</button>`}</li>`; }).join('') : '<li class="muted">Încă nimic pe această față.</li>';
}
/* butoanele „Vedere”: aceleași comenzi ca pe masă (cote, grilă, aspect real, previzualizare), pentru ecranele înguste */
function viewBtns(){
  const pr = id => $(id) ? $(id).getAttribute('aria-pressed') : 'false';
  return `<div class="menu2"><button type="button" data-viewt="dim" aria-pressed="${pr('dimBtn')}">${svgI('ruler',20)}Cote<small>dimensiunile în mm</small></button><button type="button" data-viewt="grid" aria-pressed="${pr('gridBtn')}">${svgI('grid',20)}Grilă<small>pătrate de 10 mm</small></button><button type="button" data-viewt="real" aria-pressed="${pr('realBtn')}">${svgI('wave',20)}Aspect real<small>relief și luciu</small></button><button type="button" data-viewt="prev">${svgI('eye',20)}Previzualizare<small>randare mare</small></button></div>`;
}
function logoUploadHtml(){
  const P = CFG.products[S.prod], noun = PNOUN[S.prod] || 'ambalaj', side = S.side === 'f' ? 'față' : 'verso';
  const items = cv().getObjects().filter(o => o.kind !== 'legal' && o.visible !== false), inks = sideInks(S.side);
  const sizeOf = o => { const b = o.getBoundingRect(true, true); return `${Math.round(b.width)} × ${Math.round(b.height)} mm`; };
  return `<div class="chd"><h2>Sigla ta</h2></div><p class="sub">Înlocuiește modelul de pe ${noun} cu sigla firmei tale.</p>
    <div class="up" id="drop">${svgI('up',30)}<button type="button" class="btn blue" id="pick">Pune sigla ta</button><small>SVG, PDF, AI, PNG sau JPG. Poți să tragi fișierul aici.</small></div>
    <ul class="reqs" aria-label="Cerințe de tipar"><li>${svgI('check',16)}<span>Vector (SVG, PDF, AI) sau imagine de cel puțin <b>${CFG.minDpi || 300} dpi</b> la mărimea de tipar</span></li><li>${svgI('check',16)}<span>Cel mult <b>${P.maxInks} culori</b> pe o față și <b>${CFG.stations}</b> în total</span></li><li>${svgI('check',16)}<span>Linii de cel puțin <b>${nf(CFG.minLine || 0.25, 2)} mm</b>, litere de cel puțin <b>${nf(CFG.minTextH || 1.8, 1)} mm</b></span></li></ul>
    <details class="req" id="reqBox"><summary>Cerințe de tipar, pe larg</summary><ul>
      <li><b>Ideal: vector</b> (PDF, SVG sau AI salvat cu compatibilitate PDF). Se tipărește clar la orice mărime.</li>
      <li><b>Imagine (PNG, JPG)</b>: cel puțin ${CFG.minDpi || 300} dpi la mărimea de pe ambalaj, pe lățime și pe înălțime. Pentru un logo lat de 10 cm: cel puțin ${ni(Math.ceil(100/25.4*(CFG.minDpi || 300)))} px lățime.</li>
      <li><b>Culori</b>: pentru ${esc(P.n.toLowerCase())} tipărim flexo cel mult ${P.maxInks} culori plate pe o față și ${CFG.stations} în total, pe ambele fețe. Aceeași culoare pe față și pe verso înseamnă două clișee. O fotografie se tipărește în 4 culori (CMYK).</li>
      <li><b>Detalii fine</b>: linii de cel puțin ${nf(CFG.minLine || 0.25, 2)} mm și litere mari de cel puțin ${nf(CFG.minTextH || 1.8, 1)} mm înălțime. Grosimea trăsăturii literelor o verificăm noi înainte de tipar.</li>
      <li><b>Fundal</b>: transparent sau alb; fundalul alb îl scoatem noi.</li>
      <li><b>Cod QR</b>: cel puțin 30 mm lățime, ca să se scaneze sigur.</li></ul></details>
    ${items.length ? `<h4>Pe ${side} <small>${items.length} ${items.length === 1 ? 'element' : 'elemente'}</small></h4><div class="onbag">${items.slice().reverse().slice(0, 6).map(o => { const i = cv().getObjects().indexOf(o); return `<button type="button" class="it" data-layer="${i}">${o.kind === 'photo' ? `<img src="${o.getSrc()}" alt="">` : `<span class="ph">${svgI(o.kind === 'text' ? 'text' : o.kind === 'vec' ? 'img' : 'shape', 20)}</span>`}<span><b>${esc(objName(o))}</b><small>${sizeOf(o)}</small></span>${isSample(o) ? '<span class="badge b">Exemplu</span>' : svgI('edit',18)}</button>`; }).join('')}</div>` : ''}
    ${inks.length ? `<div class="inkl">${inks.map(id => { const k = inkById(id) || {}; return `<div><i style="background:${inkHex(id)}"></i><span><b>${esc(k.n || id)}</b><small>${esc(k.ref || '')}${k.ref ? ' · ' : ''}${side}</small></span></div>`; }).join('')}</div>` : ''}
    <hr><h3>Nu ai o siglă?</h3><p class="sub">Începe cu numele afacerii.</p>
    <button type="button" class="btn" data-addtext="t">${svgI('text',18)}Adaugă text</button>
    <details class="req"><summary>Creează o siglă simplă din numele firmei</summary><div>${logoCreatorHtml(S.brand)}</div></details>`;
}
function refreshCtx(){
  const el = $('ctx'); if(!el) return;
  const o = cv().getActiveObject();
  if(o) return renderSelCtx(el, o);
  const b = S.brand, hd = (t, sub) => `<div class="chd"><h2>${t}</h2></div>${sub ? `<p class="sub">${sub}</p>` : ''}`;
  let h = '';
  if(RT === 'logo') h = logoUploadHtml();
  if(RT === 'text') h = hd('Text', 'Adaugă un titlu, un slogan sau datele de contact. Scrii direct pe ambalaj.') + `<div class="list">
      <button type="button" data-addtext="t"><span style="font-size:20px;font-weight:800">Titlu mare</span></button>
      <button type="button" data-addtext="s"><span style="font-size:16px;font-weight:700">Subtitlu</span></button>
      <button type="button" data-addtext="m">Text mic: adresă, site, telefon</button></div>
      <h4>Mesaje gata scrise</h4><div class="list">${MSGS.slice(0,8).map(m => `<button type="button" data-msg="${esc(m)}">${esc(m)}</button>`).join('')}</div>`;
  if(RT === 'sabloane') h = hd('Șabloane', 'Completează datele firmei, apoi apasă pe un șablon ca să-l pui pe ambalaj. Îl poți modifica după aceea.') + `
      <div class="g2"><label class="fl">Firma<input class="in" id="bName" value="${esc(S.brandSample ? '' : b.name)}" placeholder="${esc(b.name)}"></label><label class="fl">Slogan<input class="in" id="bSlogan" value="${esc(S.brandSample ? '' : b.slogan)}"></label><label class="fl">Telefon<input class="in" id="bPhone" value="${esc(S.brandSample ? '' : b.phone)}" inputmode="tel"></label><label class="fl">Site<input class="in" id="bWeb" value="${esc(S.brandSample ? '' : b.web)}" inputmode="url"></label><label class="fl">Culoarea 1${inkSelect('bI1', b.i1)}</label><label class="fl">Culoarea 2${inkSelect('bI2', b.i2)}</label></div>
      <label class="fl">Pune șablonul pe<select class="sel" id="tplWhere"><option value="f">Față</option><option value="b" ${S.side === 'b' ? 'selected' : ''}>Verso</option><option value="ambele">Ambele fețe</option></select></label>
      <div class="tgrid">${TPLS.map(t => `<button type="button" data-tpl="${t.id}"><img alt="" data-tplimg="${t.id}"><span>${esc(t.n)}</span></button>`).join('')}</div>`;
  if(RT === 'grafica'){
    const T = [['forme','Forme'],['iconite','Iconițe'],['mesaje','Mesaje'],['qr','Cod QR']];
    h = hd('Grafică', 'Forme, iconițe, mesaje și cod QR, în culorile tale de tipar.') + `<div class="tabs" role="tablist">${T.map(([k,n]) => `<button type="button" role="tab" data-gtab="${k}" aria-selected="${k===GTAB}">${n}</button>`).join('')}</div>`;
    if(GTAB === 'forme'){ const sh = [['rect','Dreptunghi'],['rrect','Colțuri rotunjite'],['circle','Cerc'],['ring','Inel'],['tri','Triunghi'],['star','Stea'],['badge','Rozetă'],['ribbon','Panglică'],['line','Linie']]; h += `<div class="list">${sh.map(([k,n]) => `<button type="button" data-shape="${k}">${n}</button>`).join('')}</div>`; }
    if(GTAB === 'iconite') h += `<div class="igrid">${ICONS.map(i => `<button type="button" data-icon="${i.n}" title="${esc(i.l)}" aria-label="${esc(i.l)}">${iconSvg(i)}</button>`).join('')}</div>`;
    if(GTAB === 'mesaje') h += `<div class="list">${MSGS.map(m => `<button type="button" data-msg="${esc(m)}">${esc(m)}</button>`).join('')}</div>`;
    if(GTAB === 'qr') h += `<label class="fl">Adresa sau textul<input class="in" id="qrText" value="https://${esc((b.web||'www.electricsrl.ro').replace(/^https?:\/\//,''))}"></label><label class="fl">Culoarea${inkSelect('qrInk', lab(hexRgb(filmFor(S).hex))[0] < 45 ? 'alb' : 'negru')}</label><button type="button" class="btn blue" id="qrAdd">Adaugă codul QR</button><p class="small">Pe folie, codul QR trebuie să aibă cel puțin 30 mm ca să se scaneze sigur.</p>`;
  }
  if(RT === 'culori'){
    const fi = sideInks('f'), bi = sideInks('b');
    const row = (id, side) => { const i = inkById(id); return i ? `<div><i style="background:${i.hex}"></i><span><b>${esc(i.n)}</b><small>${esc(i.ref)} · ${side}</small></span></div>` : ''; };
    h = hd('Culori de tipar', `Fiecare culoare are clișeul ei. Mașina are ${CFG.stations} stații de culoare, pentru față și verso împreună.`) + `
      <h4>Față <small>${fi.length} ${fi.length === 1 ? 'culoare' : 'culori'}</small></h4>${fi.length ? `<div class="inkl">${fi.map(id => row(id, 'față')).join('')}</div>` : '<p class="small">Fără tipar.</p>'}<h4>Verso <small>${S.verso ? `${bi.length} ${bi.length === 1 ? 'culoare' : 'culori'}` : 'fără tipar'}</small></h4>${S.verso && bi.length ? `<div class="inkl">${bi.map(id => row(id, 'verso')).join('')}</div>` : '<p class="small">Fără tipar.</p>'}
      ${bandNeeded() ? `<h4>Culoarea benzii legale de jos</h4><select class="sel" id="legalInk" aria-label="Culoarea benzii legale"><option value="">Automat (o culoare deja folosită)</option>${spotInks().map(i => `<option value="${i.id}" ${i.id===S.legalInk?'selected':''}>${esc(i.n)}</option>`).join('')}</select>` : ''}
      <h4>Înlocuiește o culoare pe ${S.side === 'f' ? 'față' : 'verso'}</h4><div class="g2"><select class="sel" id="repFrom" aria-label="Culoarea de înlocuit">${sideInks(S.side).map(id => `<option value="${id}">${esc(inkById(id)?.n||id)}</option>`).join('')}</select>${inkSelect('repTo','negru','aria-label="Culoarea nouă"')}</div><button type="button" class="btn" id="repGo">Înlocuiește</button>
      <h4>Culoarea ta exactă</h4><div class="g2"><input type="color" id="newHex" value="#2a7f62" class="in" style="padding:3px;height:44px" aria-label="Culoare"><input class="in" id="newRef" placeholder="Cod Pantone, ex. 7726 C" aria-label="Cod Pantone"></div><button type="button" class="btn blue" id="newInk">Adaugă culoarea</button>
      <p class="small">O preparăm înainte de tipar; costul e inclus în preț.</p>`;
  }
  if(RT === 'straturi') h = hd('Straturi', `Ce e pe ${S.side === 'f' ? 'față' : 'verso'}, de sus în jos. Atinge un rând ca să-l selectezi; ochiul îl ascunde fără să-l ștergi.`) + `<ul class="layers" id="layers"></ul>`;
  if(RT === 'ajutor' || RT === 'altele'){
    const more = RT === 'altele' ? `<div class="menu2">${[['grafica','Grafică','graf','Forme, iconițe, QR'],['culori','Culori','cul','Clișeele de tipar'],['straturi','Straturi','layers','Ordinea elementelor'],['ajutor','Ajutor','help','Ce vezi pe ambalaj']].map(([k,n,i,d]) => `<button type="button" data-rt="${k}">${svgI(i,20)}${n}<small>${d}</small></button>`).join('')}</div><h4>Vedere</h4>` : '<h4>Vedere</h4>';
    h = hd(RTN[RT], RT === 'ajutor' ? 'Ce înseamnă desenul de pe masă și cum lucrezi mai repede.' : '') + more + viewBtns()
      + (RT === 'ajutor' ? `<h4>Ce vezi pe ambalaj</h4><div class="legend" id="legend"></div>
      <h4>Comenzi rapide</h4><div class="keys"><kbd>Ctrl Z</kbd><span>anulează</span><kbd>Ctrl Y</kbd><span>refă</span><kbd>Săgeți</kbd><span>mută elementul cu 1 mm (Shift: 5 mm)</span><kbd>Delete</kbd><span>șterge elementul</span><kbd>Două degete</kbd><span>mărești sau micșorezi masa, fără să schimbi tiparul</span></div>
      <h4>Vorbește cu noi</h4><div class="list"><a class="btn" href="tel:+40237221082">${svgI('phone',18)}+40 237 22 10 82</a><a class="btn" href="mailto:office@electricsrl.ro">${svgI('mail',18)}office@electricsrl.ro</a></div>` : '')
      + `<hr><button type="button" class="btn" data-new="1">${svgI('newp',18)}Proiect nou</button>`;
  }
  el.innerHTML = h;
  if(RT === 'sabloane') renderTplThumbs();
  if(RT === 'logo') renderLogoThumbs();
  if(RT === 'straturi') renderLayers();
  if(RT === 'ajutor') renderLegend();
}
let ICON_ALL = false;
function logoCreatorHtml(b){
  const ic = ICON_ALL ? ICONS : ICONS.slice(0, 24), nm = S.brandSample ? '' : b.name;
  return `<div class="g2"><label class="fl">Numele firmei<input class="in" id="lName" value="${esc(nm)}" placeholder="${esc(b.name)}"></label><label class="fl">Slogan<input class="in" id="lSlogan" value="${esc(S.brandSample ? '' : b.slogan)}"></label></div>
    <h4>Iconița <small>${esc((ICONS.find(i => i.n === b.icon) || {}).l || '')}</small></h4>
    <div class="igrid big">${ic.map(i => `<button type="button" data-licon="${i.n}" title="${esc(i.l)}" aria-label="${esc(i.l)}" aria-pressed="${i.n===b.icon}">${iconSvg(i)}</button>`).join('')}</div>
    <button type="button" class="lnk" data-moreicons>${ICON_ALL ? 'Mai puține iconițe' : `Toate iconițele (${ICONS.length})`}</button>
    <h4>Scrisul</h4><div class="fchips">${FONTS.map(f => `<button type="button" data-lfont="${esc(f)}" aria-pressed="${f===b.font}" style="font-family:'${esc(f)}'" title="${esc(f)}" aria-label="Fontul ${esc(f)}">${esc((b.name || 'Aa').slice(0, 10))}</button>`).join('')}</div>
    <div class="g2"><label class="fl">Culoarea 1${inkSelect('lI1', b.i1)}</label><label class="fl">Culoarea 2${inkSelect('lI2', b.i2)}</label></div>
    <h4>Apasă pe o variantă ca s-o pui pe ambalaj</h4><div class="tgrid">${LAYOUTS.map(l => `<button type="button" data-logo="${l.id}"><img alt="" data-logoimg="${l.id}" style="aspect-ratio:4/3">${esc(l.n)}</button>`).join('')}</div>`;
}

/* calitatea pentru tipar a unei imagini încărcate, la mărimea de pe ambalaj */
function qualityHtml(o){
  if(o.kind === 'vec') return `<div class="qual g">${svgI('check',18)}<span><b>Grafică vectorială</b>Se tipărește clar la orice mărime.</span></div>`;
  if(o.kind !== 'photo' || !o.width) return '';
  const px = photoSrcPx(o), q = photoDpi(o), wmm = o.getScaledWidth(), ok = okDpi(q.dpi);
  const maxW = Math.floor(Math.min(q.maxW, q.maxH*wmm/o.getScaledHeight())*10)/10;
  return `<div class="qual ${ok ? 'g' : 'r'}">${svgI(ok ? 'check' : 'alert',18)}<span><b>${ok ? 'Rezoluție bună pentru tipar' : 'Rezoluție prea mică pentru mărimea asta'}</b>Originalul are ${px.w}×${px.h} px; la ${nf(wmm, 1)} mm lățime înseamnă ${fmtDpi(q.dpi)} dpi.${ok ? '' : ` Pentru ${MIN_DPI} dpi poate avea cel mult ${nf(maxW, 1)} mm lățime.`}</span></div>${ok ? '' : `<div class="r2" style="margin:6px 0 4px;flex-wrap:wrap"><button type="button" class="btn sm" id="oFitDpi" data-w="${maxW}">Redu la ${nf(maxW, 1)} mm</button><button type="button" class="btn sm" id="oRepl">Înlocuiește cu un fișier mai bun</button></div>`}`;
}
function renderSelCtx(el, o){
  const isText = o.type === 'i-text' || o.type === 'textbox';
  const ls = leaves(o), used = sideInks(S.side), multi = o.type === 'activeSelection';
  const pr = geo().pr[S.side], b = o.getBoundingRect(true, true);
  const pct = Math.round(b.width / pr.w * 100), ang = Math.round(((o.angle || 0) + 540) % 360 - 180);
  const thumb = o.kind === 'photo' ? `<img src="${o.getSrc()}" alt="">` : '';
  const other = showTwo() && o.kind !== 'legal' && !(multi && cv().getActiveObjects().some(x => x.kind === 'legal'));
  const side = S.side === 'f' ? 'față' : 'verso', g = geo(), mm = v => String(Math.round(v*10)/10).replace('.', ',');
  let h = `<div class="chd"><h2>${multi ? 'Elemente selectate' : `${KNAME[o.kind] || 'Element'} pe ${side}`}</h2><button type="button" class="tb" id="oDone" title="Gata" aria-label="Gata, închide proprietățile">${svgI('close',20)}</button></div>
  <div class="selrow">${thumb || `<span class="ph">${svgI(o.kind === 'text' ? 'text' : 'shape', 22)}</span>`}<b>${esc(multi ? cv().getActiveObjects().length + ' elemente' : objName(o))}</b>${isSample(o) ? '<span class="badge b">Exemplu</span>' : ''}${(o.kind === 'vec' || o.kind === 'photo') ? '<button type="button" class="lnk" id="oRepl">Înlocuiește</button>' : ''}</div>
  ${o.kind === 'legal' ? '' : `<div class="selacts"><button type="button" class="btn sm" id="hDup">${svgI('dup',18)}Duplică</button><button type="button" class="btn sm dang" id="hDel">${svgI('trash',18)}Șterge</button></div>`}
  ${other ? `<button type="button" class="btn sm" id="oOther" title="Același element, în același loc, pe cealaltă față">${svgI('swap',18)}${S.side === 'f' ? 'Pune și pe verso' : 'Pune și pe față'}</button>` : ''}
  ${multi ? '' : qualityHtml(o)}
  ${multi || o.kind === 'legal' ? '' : `<div class="g2"><label class="fl">Lățime (mm)<input class="in" id="oW" inputmode="decimal" value="${mm(b.width)}"></label><label class="fl">Înălțime (mm)<input class="in" id="oH" inputmode="decimal" value="${mm(b.height)}"></label><label class="fl">Stânga (mm)<input class="in" id="oX" inputmode="decimal" value="${mm(b.left)}"></label><label class="fl">Sus (mm)<input class="in" id="oY" inputmode="decimal" value="${mm(b.top)}"></label></div>`}
  <h4>Mărime <small>${Math.round(pct)}% din lățimea zonei de tipar</small></h4><div class="rng"><input type="range" id="oSize" min="5" max="110" value="${pct}" aria-label="Mărime"><input class="in" id="oSizeN" value="${pct}%" aria-label="Mărime în procente din lățimea zonei de tipar"></div>
  <h4>Rotire</h4><div class="rng"><input type="range" id="oRot" min="-180" max="180" value="${ang}" aria-label="Rotire"><input class="in" id="oRotN" value="${ang}°" aria-label="Rotire în grade"></div>
  <h4>Aliniere</h4><div class="algn"><button type="button" data-al2="l" title="Stânga" aria-label="Aliniază la stânga"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 3v18M8 7h10v4H8zM8 14h6v4H8z"/></svg></button><button type="button" data-al2="c" title="Centru" aria-label="Centrează pe orizontală"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v18M6 7h12v4H6zM8 14h8v4H8z"/></svg></button><button type="button" data-al2="r" title="Dreapta" aria-label="Aliniază la dreapta"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 3v18M6 7h10v4H6zM10 14h6v4h-6z"/></svg></button><button type="button" data-al2="m" title="Mijloc pe verticală" aria-label="Centrează pe verticală"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12h18M7 6h4v12H7zM14 8h4v8h-4z"/></svg></button></div>`;
  if(o.kind === 'photo'){
    h += `<p class="small" style="margin:8px 0 0">Se tipărește în ${o.inks.length} culori: ${o.inks.map(i => esc(inkById(i)?.n || i)).join(', ')}.</p>`;
  } else {
    const own = [...new Set(ls.flatMap(l => [l.ink, l.sink]).filter(Boolean))];
    if(own.length > 1){
      h += `<h4>Culorile elementului</h4>${own.map(id => `<div class="r2" style="margin:3px 0"><span class="dot" style="background:${inkHex(id)}"></span><select class="sel" data-repl="${id}" style="flex:1" aria-label="Schimbă ${esc(inkById(id)?.n)}">${[inkById('gol')].concat(spotInks()).map(i => `<option value="${i.id}" ${i.id===id?'selected':''}>${esc(i.n)}</option>`).join('')}</select></div>`).join('')}<h4>Sau o singură culoare pentru tot</h4>`;
    } else h += `<h4>Culoare</h4>`;
    h += inkSwatches(own.length > 1 ? null : own[0], used);
  }
  if(isText){
    h += `<h4>Text</h4><textarea class="in" id="tVal" rows="2">${esc(o.text)}</textarea>
    <div class="g2" style="margin-top:6px"><select class="sel" id="tFont">${FONTS.map(f => `<option ${f===o.fontFamily?'selected':''}>${f}</option>`).join('')}</select><label class="r2" style="gap:4px"><input class="in" type="number" id="tSize" min="2" max="400" step="0.5" value="${+(o.fontSize*o.scaleY).toFixed(1)}" style="width:84px" aria-label="Mărimea textului în mm"><span class="small">mm</span></label></div>
    <div class="r2" style="margin-top:6px"><button type="button" class="btn" id="tB" aria-pressed="${o.fontWeight>=700}" aria-label="Îngroșat" style="${o.fontWeight>=700?'background:var(--ink);color:#fff':''}"><b>B</b></button><button type="button" class="btn" id="tI" aria-pressed="${o.fontStyle==='italic'}" aria-label="Cursiv" style="${o.fontStyle==='italic'?'background:var(--ink);color:#fff':''}"><i>I</i></button><select class="sel" id="tAl" style="flex:1">${[['left','Stânga'],['center','Centru'],['right','Dreapta']].map(([v,n]) => `<option value="${v}" ${o.textAlign===v?'selected':''}>${n}</option>`).join('')}</select></div>
    <h4>Contur</h4><div class="r2"><select class="sel" id="strokeInk" style="flex:1"><option value="">Fără contur</option>${spotInks().map(i => `<option value="${i.id}" ${i.id===o.sink && !o.strokeOnly?'selected':''}>${esc(i.n)}</option>`).join('')}</select><input class="in" type="number" id="strokeW" min="0.3" max="5" step="0.1" value="${o.sink && !o.strokeOnly ? +(o.strokeWidth||0.5).toFixed(1) : 0.6}" style="width:78px" aria-label="Grosimea conturului în mm"></div>`;
  }
  h += `<h4>Ordine</h4><div class="selacts"><button type="button" class="btn sm" id="oUp">Adu în față</button><button type="button" class="btn sm" id="oDown">Trimite în spate</button>${multi ? '<button type="button" class="btn sm" id="oGroup">Grupează</button>' : ''}${o.type === 'group' && o.kind !== 'photo' ? '<button type="button" class="btn sm" id="oUngroup">Desparte</button>' : ''}</div>`;
  el.innerHTML = h;
}
function renderSel(){ renderRight(); }

/* miniaturile șabloanelor: randate realist, pe ambalajul ales, una câte una ca să nu blocheze pagina */
let thumbT = 0, TPLSEQ = 0;
const TPLC = {};
function renderTplThumbs(){
  clearTimeout(thumbT); const seq = ++TPLSEQ;
  thumbT = setTimeout(async () => {
    const pr = workPr('f'), base = [S.prod, S.size, S.var, S.film, S.filmHex, S.mat, JSON.stringify(S.brand)].join('|');
    for(const t of TPLS){
      if(seq !== TPLSEQ) return;
      const im = document.querySelector(`[data-tplimg="${t.id}"]`); if(!im) continue;
      const key = base + '|' + t.id;
      try{ if(!TPLC[key]){ const objs = t.f(pr, S.brand).map(o => o.toObject(PROPS)); const c = await renderMock({prod:S.prod, size:S.size, var:S.var, ...curFilm(), mat:S.mat, view:'f', objs:{f:objs}, px:260}); TPLC[key] = c.toDataURL('image/png'); }
        im.src = TPLC[key]; }catch(e){ console.warn(e); }
      await new Promise(r => setTimeout(r, 0));
    }
  }, 120);
}
function renderLogoThumbs(){ clearTimeout(thumbT); thumbT = setTimeout(() => { const film = filmFor(S).hex; for(const l of LAYOUTS){ const im = document.querySelector(`[data-logoimg="${l.id}"]`); if(!im) continue; const o = makeLogo(l.id, S.brand), sc = new fabric.StaticCanvas(null, {width:160, height:120, backgroundColor:film}); const s = Math.min(140/o.width, 100/o.height); o.scale(s); o.set({left:80, top:60}); sc.add(o); sc.renderAll(); im.src = sc.toDataURL({format:'png'}); sc.dispose(); } }, 120); }

/* ===================== PREȚ: pe server (site) sau în pagină (demonstrație) ===================== */
let qT = 0, qSeq = 0;
function jobSpec(qty){
  const pl = plateList();
  const co = coexOn(S.prod, S.mat);
  return {prod:S.prod, size:S.size, mat:S.mat, thick:S.thick, film:S.film, filmHex:S.film === 'custom' ? S.filmHex : '', filmIn:co ? coexPick(S.prod, S.film, S.filmIn) : '', filmInHex:co && coexPick(S.prod, S.film, S.filmIn) === 'custom' ? (S.filmInHex || '') : '', var:S.var || '', qty:qty ?? S.qty, btd:!!S.btd, sides:S.sides === 2 ? 2 : 1,
    plates:pl.map(p => ({side:p.side, ink:p.ink, custom:!!inkById(p.ink)?.custom, w:+p.w.toFixed(1), h:+p.h.toFixed(1), raster:!!p.raster}))};
}

function refreshPrice(){
  clearTimeout(qT); invalidatePrice(); QST.busy = true; gateOrder();
  qT = setTimeout(async () => {
    const seq = ++qSeq, key = quoteKey(); QST.key = key; QST.busy = true; QST.err = '';
    try{
      const r = await DB.quote(jobSpec(), S.code || '');
      if(seq !== qSeq || key !== quoteKey()) return;               // răspuns pentru o configurație veche: îl ignorăm
      PRICE = r; PRICE._prod = S.prod; PRICE._key = key; QST.busy = false; gateOrder();
      const ae = document.activeElement;
      if(ae && ae.closest && ae.closest('#pLeft') && ae.tagName === 'INPUT' && !/checkbox|radio|button|color/.test(ae.type)){ const pb = $('pbox'); if(pb) pb.innerHTML = priceBoxHtml(); } else renderLeft();
      if(VIEW_NOW === 'cerere') renderCrSum();
    }catch(e){
      if(seq !== qSeq) return;
      PRICE = null; QST.busy = false; QST.err = e.message || 'eroare'; gateOrder();
      const pb = $('pbox'); if(pb) pb.innerHTML = `<div class="err" role="alert">Nu am primit prețul (${esc(QST.err)}). <button type="button" class="lnk" id="qRetry">Reîncearcă</button> Grafica și opțiunile tale rămân salvate.</div>`;
      if(VIEW_NOW === 'cerere') renderCrSum();
    }
  }, 180);
}

/* ===================== VERIFICĂRI + ACTUALIZARE GENERALĂ ===================== */
let chT = 0, lastChecks = [];
function changed(fast){ if(typeof refreshMini === 'function') refreshMini();
  try{ invalidatePrice(); }catch(e){}
  clearTimeout(chT);
  chT = setTimeout(() => {
    purgeCustom();
    const vOn = twoSides(); S.sides = vOn && C.b.getObjects().some(o => o.visible !== false) ? 2 : 1;
    syncLegal();
    const pl = plateList();
    lastChecks = checks(pl);
    const e = lastChecks.filter(c => c.l === 'e').length, w = lastChecks.filter(c => c.l === 'w').length;
    $('ckline').innerHTML = `<button type="button" class="ck ${e ? 'e' : w ? 'w' : ''}" id="ckBtn" aria-label="Verificări pentru tipar: ${e ? `${e} de rezolvat` : w ? `${w} de verificat` : 'gata de tipar'}">${svgI(e ? 'x' : w ? 'alert' : 'okc', 16)}${e ? `${e} de rezolvat` : w ? `${w} de verificat` : 'Gata de tipar'}</button>`;
    gateOrder();
    const ae = document.activeElement, typing = (id) => ae && ae.closest && ae.closest(id) && ((ae.tagName === 'INPUT' && !/checkbox|radio|button/.test(ae.type)) || ae.tagName === 'TEXTAREA');
    if(!typing('#pLeft')) renderLeft(); else { const pb = $('pbox'); if(pb) pb.innerHTML = priceBoxHtml(); renderPbSum(); }
    if(!typing('#pRight')){ if(cv().getActiveObject() || RT === 'culori') refreshCtx(); renderLayers(); }
    refreshPrice();
    saveCur();
  }, fast ? 260 : 50);
}
function showChecks(){
  openDlg('Verificări pentru tipar', `<ul style="list-style:none;padding:0;margin:0;display:grid;gap:6px">${lastChecks.map(c => `<li class="note ${c.l === 'o' ? 'g' : c.l === 'w' ? 'y' : 'r'}">${svgI(c.l === 'o' ? 'okc' : c.l === 'w' ? 'alert' : 'x', 18)}<span>${esc(c.t)}${c.act === 'sample' ? `<span class="r2" style="margin-top:8px;flex-wrap:wrap"><button type="button" class="btn sm blue" data-ckact="logo">Pune sigla ta</button><button type="button" class="btn sm" data-ckact="keep">Păstrez modelul</button></span>` : ''}</span></li>`).join('')}</ul>`, 'narrow');
}

/* ===================== PREVIZUALIZARE ===================== */
let PVMODE = 'studio', PVVIEW = 'fb', PVDIMS = true, PVSEQ = 0;
/* față și verso, una lângă alta, aliniate jos */
function pairCanvas(a, b){
  const gap = Math.round(Math.max(a.width, b.width)*0.06), c = cnv(a.width + gap + b.width, Math.max(a.height, b.height)), x = c.getContext('2d');
  x.drawImage(a, 0, c.height - a.height); x.drawImage(b, a.width + gap, c.height - b.height);
  return c;
}
async function renderPreview(){
  const P = CFG.products[S.prod], g = geo(), pl = plateList(), r = PRICE || calcLocal(jobSpec()), seq = ++PVSEQ;
  const views = P.kind === 'folie' ? [['f','Rola și folia desfăcută']] : [['fb','Față și verso'], ['f','Față'], ['b', 'Verso'], ['sheet', 'Fișă tehnică']];
  if(!views.some(v => v[0] === PVVIEW)) PVVIEW = views[0][0];
  if(PVMODE === 'color') PVMODE = 'studio';
  const bg = PVMODE === 'white' ? '<div class="white"></div>' : '';
  $('pvScene').innerHTML = `<div class="scene">${bg}<div class="pvimg" id="pvImg"><div class="spin">Randăm ambalajul…</div></div>
    <div class="sw2">${views.map(([k,n]) => `<button type="button" data-pvv="${k}" aria-pressed="${PVVIEW===k}">${n}</button>`).join('')}<span class="sep"></span><button type="button" data-pvd aria-pressed="${PVDIMS}">Cote</button><span class="sep"></span><button type="button" data-pv="studio" aria-pressed="${PVMODE==='studio'}">Fundal studio</button><button type="button" data-pv="white" aria-pressed="${PVMODE==='white'}">Fundal alb</button></div></div>`;
  const files = [];
  for(const k of printSides()) C[k].getObjects().forEach(o => { if(o.meta && o.meta.src) files.push([o.meta.src, o.kind === 'photo' ? 'Fotografie' : 'Logo']); });
  $('pvInfo').innerHTML = `<div class="ch"><h3>${esc(S.name)}</h3><span class="badge n">${esc(CUR.id || 'nou')}</span></div><div class="cb">
    ${specRowsHtml(pl)}
    <div class="row"><span>Preț pe ${P.unit === 'kg' ? 'kg' : 'bucată'}</span><b>${nf(r.unit, P.unit === 'kg' ? 2 : 4)} lei + TVA</b></div>
    <div class="row"><span>Total produse</span><b>${nf(r.net)} lei + TVA</b></div>
    ${files.length ? `<h4 style="margin:12px 0 4px;font-size:15px">Fișierele proiectului</h4><ul class="files">${files.map(f => `<li>${svgI('img',18)}${esc(f[0])}<small>${f[1]}</small></li>`).join('')}</ul>` : ''}
    <div class="note" style="margin:12px 0">ⓘ Randare realistă, orientativă. Culorile de tipar sunt cele din listă; verificăm împreună grafica înainte de tipar.</div>
    <button type="button" class="cta" style="width:100%;justify-content:center" data-go="cerere" ${lastChecks.some(c => c.l === 'e') ? 'disabled' : ''}>Verifică și comandă</button>
    <p class="muted" style="margin:6px 0 0;text-align:center">Transportul și codul de reducere le vezi la pasul următor.</p></div>`;
  const box = $('pvImg'), two = PVVIEW === 'fb', hpx = Math.min(1100, Math.max(520, (box.clientHeight || 600) * (two ? 1.3 : 1.6)));
  if(PVVIEW === 'sheet'){                                                          // desenul tehnic al produsului, cu grafica reală
    const sh = sheetSvg(curSheet());
    box.innerHTML = `<div class="sheetv">${sh.svg}<p class="sheetn">Fișa tehnică o descarci la final, împreună cu bunul de tipar, după ce termini designul.</p></div>`; return;
  }
  const objs = {f:sideObjs('f'), b:S.sides === 2 ? sideObjs('b') : []};
  const mk = v => renderMock({prod:S.prod, size:S.size, ...curFilm(), view:v, objs, px:hpx, pw:1200, dims:PVDIMS});
  const c = two ? pairCanvas(...await Promise.all([mk('f'), mk('b')])) : await mk(PVVIEW);
  if(seq !== PVSEQ) return;
  box.innerHTML = ''; c.className = 'bagcv'; box.appendChild(c);
}

function curSheet(){
  const pl = plateList(), ids = [...new Set(pl.filter(p => p.side === 'f').map(p => p.ink))];
  return {prod:S.prod, size:S.size, var:S.var, film:S.film, filmHex:S.film === 'custom' ? S.filmHex : '', mat:S.mat, thick:S.thick,
    art:{svg:designSvg('f')}, inks:ids.map(id => { const k = inkById(id) || {n:id}; return {n:k.n, ref:k.ref || '', hex:inkHex(id)}; })};
}
/* fișa tehnică a unui produs din catalog (varianta implicită, fără grafică) */
function prodSheet(k){
  const P = CFG.products[k], sm = SAMPLES[k] || {};
  return {prod:k, size:P.d.size, var:P.d.var || '', film:sm.film && P.films.includes(sm.film) ? sm.film : P.d.film, mat:P.d.mat, thick:P.d.thick};
}
function sheetDialog(k){
  const P = CFG.products[k], o = prodSheet(k), sh = sheetSvg(o);
  openDlg(`Fișă tehnică: ${PNAME2[k] || P.n}`, `<div class="sheetd"><div class="sheetv">${sh.svg}</div><div>${sheetSpec(o).map(([a, b]) => `<div class="row"><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}
    <p class="muted" style="margin-top:8px;font-size:13px">Varianta standard. Mărimea, materialul, grosimea și culoarea se aleg în editor, iar fișa se actualizează.</p>
    ${k === 'coltar' ? coltarTable(P) : ''}
    <p class="muted" style="font-size:13px">Fișa tehnică a ambalajului tău, cu grafica și culorile alese, se generează după ce termini designul și o descarci împreună cu bunul de tipar.</p>
    <div class="r2" style="margin-top:12px"><a class="btn r" href="#editor" data-start="${k}" onclick="document.getElementById('dlg').close()">Personalizează</a></div></div></div>`);
}
/* colțarele: mărimile uzuale cu gramajul pe bucată, la grosimea minimă a mărimii și la 30 µm (standardul Electric, MDPE) */
function coltarTable(P){
  const g = (i, mat, t) => gramsFor(P, i, mat, t, '');
  return `<table class="gt"><caption>Mărimi uzuale și gramaje</caption><thead><tr><th scope="col">Mărime</th><th scope="col">Minim</th><th scope="col">30 µm MDPE</th></tr></thead><tbody>${P.sizes.map((z, i) => { const mn = tMinFor(P, i);
    return `<tr><td>${z[0]} × ${z[1]} mm</td><td>${mn} µm · ${nf(g(i, 'hdpe', mn), 2)} g</td><td>${nf(g(i, 'mdpe', 30), 2)} g</td></tr>`; }).join('')}</tbody></table>
    <p class="muted" style="font-size:12px">Gramaj pe bucată (două straturi). La minim: HDPE, cel mai subțire colțar găsit pe piață. Pe orice mărime putem face și alte grosimi, din 5 în 5 µm.</p>`;
}
/* fișa tehnică în PDF: desenul, datele produsului și datele firmei */
async function sheetPdf(o, name){
  await loadScript(JSPDF); const jsPDF = window.jspdf.jsPDF;
  const ff = IMG.pdffonts || {}; const [fr, fb] = await Promise.all([pdfFont(ff['dm-sans-400']), pdfFont(ff['dm-sans-700'])]);
  await loadScript(SVG2PDF);
  const doc = new jsPDF({orientation:'landscape', unit:'mm', format:'a4', compress:true});
  doc.addFileToVFS('DMSans-Regular.ttf', fr); doc.addFont('DMSans-Regular.ttf', 'DMSans', 'normal'); doc.addFileToVFS('DMSans-Bold.ttf', fb); doc.addFont('DMSans-Bold.ttf', 'DMSans', 'bold');
  await sheetPage(doc, o);
  const P = CFG.products[o.prod], g = geoFor(o.prod, o.size, o.var);
  const blob = doc.output('blob'), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `Fisa tehnica ${name || (PNAME2[o.prod] || P.n)} ${g.W}x${g.H}.pdf`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
/* pagina fișei tehnice, pe un PDF deschis (fonturile DMSans deja înregistrate); inBat: în bunul de tipar, fără data jos (acolo e numărul paginii) */
async function sheetPage(doc, o, inBat){
  const PW = 297, PH = 210, ink = [30, 33, 39], mut = [90, 96, 107], red = [212, 33, 0];
  const T = (t, x, y, sz, b = false, col = ink, al = 'left') => { doc.setFont('DMSans', b ? 'bold' : 'normal'); doc.setFontSize(sz); doc.setTextColor(...col); doc.text(String(t), x, y, {align:al}); };
  const P = CFG.products[o.prod], g = geoFor(o.prod, o.size, o.var);
  try{ const lg = IMG['logo-h'] || IMG.logo; if(lg){ const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = lg; }); const c = cnv(im.naturalWidth, im.naturalHeight); c.getContext('2d').drawImage(im, 0, 0); doc.addImage(c.toDataURL('image/png'), 'PNG', 14, 9, 40, 40*im.naturalHeight/im.naturalWidth); } }catch(e){}
  T('Fișă tehnică', PW - 14, 15, 18, true, ink, 'right'); T(`${PNAME2[o.prod] || P.n} · ${g.W} × ${g.H} mm`, PW - 14, 21.5, 10, false, mut, 'right');
  doc.setDrawColor(...red); doc.setLineWidth(0.6); doc.line(14, 27, PW - 14, 27);
  TD.pdf = true; let sh; try{ sh = sheetSvg(o); } finally { TD.pdf = false; }
  const colW = 178, sc = Math.min(colW/sh.w, 160/sh.h), w = sh.w*sc, hh = sh.h*sc;
  const el = new DOMParser().parseFromString(sh.svg, 'image/svg+xml').documentElement, host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-9999px;top:0;width:10px;height:10px;overflow:hidden'; host.appendChild(el); document.body.appendChild(host);
  try{ const op = {x:14 + (colW - w)/2, y:32, width:w, height:hh}; if(typeof doc.svg === 'function') await doc.svg(el, op); else await window.svg2pdf.svg2pdf(el, doc, op); } finally { host.remove(); }
  let y = 36; const x0 = 200;
  T('Date tehnice', x0, y, 12, true); y += 7;
  for(const [a, b] of sheetSpec(o)){ T(a, x0, y, 8.5, false, mut); doc.setFont('DMSans', 'bold'); doc.setFontSize(9); doc.setTextColor(...ink); const L = doc.splitTextToSize(String(b), PW - 14 - x0); doc.text(L, x0, y + 4.2); y += 5 + L.length*4.1; doc.setDrawColor(230, 231, 234); doc.setLineWidth(0.2); doc.line(x0, y - 1.6, PW - 14, y - 1.6); y += 1.5; }

  doc.setDrawColor(220, 222, 226); doc.setLineWidth(0.3); doc.line(14, PH - 12, PW - 14, PH - 12);
  T('Electric SRL · B-dul București nr. 16A, Focșani, jud. Vrancea · CUI RO1447920 · +40 237 22 10 82 · office@electricsrl.ro · www.electricsrl.ro', 14, PH - 7, 7.5, false, mut);
  if(!inBat) T(`Generat la ${new Date().toLocaleString('ro-RO')}`, PW - 14, PH - 7, 7.5, false, mut, 'right');
}
function specRowsHtml(pl, spec){
  const P = CFG.products[S.prod], g = geo(), M = CFG.mats[S.mat];
  const fi = pl.filter(p => p.side === 'f'), bi = pl.filter(p => p.side === 'b');
  const imp = (fi.length && bi.length && S.sides === 2 ? `Față și verso · ${fi.length}+${bi.length} culori` : fi.length ? `Față · ${fi.length} ${fi.length===1?'culoare':'culori'}` : bi.length ? `Verso · ${bi.length} culori` : 'fără tipar');
  const impT = (PRICE && PRICE.inline ? 'Tipar continuu, în linie · ' : '') + imp;
  const F = filmFor(S);
  return [['Produs', P.n], ['Dimensiune', g.label], ['Material', `${M.n}, ${S.thick} µm`], ['Gramaj', `${nf(gramsNow(), 2)} g/${P.unit === 'kg' ? 'raport' : 'buc'}`], ['Culoare', `<span class="dot" style="background:${F.coex ? `linear-gradient(135deg,${F.rhex} 0 50%,${F.inHex} 50%)` : F.hex};margin-right:6px"></span>${esc(filmLabel(curFilm(), S.prod))}`, 1],
    ['Imprimare', `<span class="dots">${[...new Set(pl.map(p => p.ink))].map(id => `<span class="dot" style="background:${inkHex(id)}"></span>`).join('')}</span>${impT}`, 1],
    ['Cantitate', `${ni(S.qty)} ${P.unit === 'kg' ? 'kg' : 'bucăți'}`]].concat(S.btd && P.btd ? [['Sigla Bags to Door', `da, −${CFG.btdPct}%`]] : [])
    .map(([a,b,raw]) => `<div class="row"><span>${a}</span><b>${raw ? b : esc(b)}</b></div>`).join('');
}


/* ===================== FINALIZAREA COMENZII: date, livrare, plată, bun de tipar ===================== */
let CR = {tip:'pj', delivery:'fan', pay:''}, SHIP = {key:'', r:null};
function shipLocal(kg, method){
  const s = CFG.ship;
  if(method === 'ridicare') return {cost:0, ok:true, label:'Ridicare din fabrica din Focșani'};
  if(method === 'fan'){ if(kg > s.fanMaxKg) return {ok:false, label:`Prin curier trimitem până la ${s.fanMaxKg} kg`}; return {ok:true, cost:+(s.fanBase + s.fanKg*kg).toFixed(2), label:'FAN Courier, 1-2 zile după producție'}; }
  const pal = Math.max(1, Math.ceil(kg/s.palletKg)); return {ok:true, cost:+(pal*s.pallex).toFixed(2), label:`${pal} ${pal===1?'palet':'paleți'}, transport paletizat`};
}
const PAYI = {card:['Card bancar', () => `Pe pagina securizată a ${CFG.payProvider === 'btpay' ? 'Băncii Transilvania' : 'procesatorului de plăți'}. Comanda intră în producție imediat după plată.`],
  op:['Ordin de plată, cu factură proformă', () => `Primești proforma pe e-mail și o descarci imediat. Producem după ce intră banii (proforma e valabilă ${(SELLER && SELLER.opDays) || 5} zile lucrătoare).`],
  termen:['Ordin de plată la termen', () => { const d = new Date(Date.now() + ((DIST && DIST.termDays) || 30)*864e5); return `Comanda intră direct în producție; plătești până la ${d.toLocaleDateString('ro-RO')} (${(DIST && DIST.termDays) || 30} zile).${DIST && DIST.limit > 0 ? ` Plafon: ${nf(DIST.limit)} lei, din care ai de plătit ${nf(DIST.open)} lei.` : ''}`; }]};
function payList(){ return (PAY && PAY.length ? PAY : ['card', 'op']).filter(m => m !== 'termen' || DIST); }
function shipKey(){ const c = CR.c || {}; return [CR.delivery, c.jud, c.oras, S.prod, S.size, S.mat, S.thick, S.qty, S.var, cartExtra().map(x => x.id + ':' + x.qty).join(',')].join('|'); }
async function ensureShip(force){
  const k = shipKey(); if(SHIP.key === k && !force && !(SHIP.r && SHIP.r.err)) return; SHIP = {key:k, r:null};
  if(VIEW_NOW === 'cerere') renderCrSum();
  const lim = new Promise((_, no) => setTimeout(() => no(new Error('serverul nu a răspuns la timp')), 12000));
  try{ const r = await Promise.race([DB.ship(jobSpec(), CR.delivery, CR.c || {}, cartExtra().map(x => Object.assign({}, x.job, {qty:x.qty}))), lim]); if(SHIP.key === k){ SHIP.r = r; renderCrSum(); } }
  catch(e){ if(SHIP.key === k){ SHIP.r = {ok:false, err:true, label:e.message}; renderCrSum(); } }
}
/* Finalizarea, pe o singură pagină cu secțiuni separate: 1 date și livrare, 2 bun de tipar (ecranul de verificare și semnare),
   3 plata; starea comenzii e pagina comenzii. Textul clientului se păstrează la orice reîncărcare a secțiunilor. */
function coStepper(n){
  const L = [['Date','#coDate'],['Bun de tipar','#coBat'],['Plată','#coPay'],['Stare','']];
  return `<ol class="stepper" aria-label="Pașii comenzii">${L.map(([t, h], i) => `<li class="${i + 1 < n ? 'done' : i + 1 === n ? 'on' : ''}" ${i + 1 === n ? 'aria-current="step"' : ''}>${h ? `<a href="${h}" data-coto="${h.slice(1)}"><i>${i + 1 < n ? svgI('check',14) : i + 1}</i>${t}</a>` : `<i>${i + 1}</i>${t}`}</li>`).join('')}</ol>`;
}
const DMI = {fan:['truck','FAN Courier'], pallex:['truck','Palet'], ridicare:['pickup','Ridicare']}, PMI = {card:'card', op:'bank', termen:'clock'};
async function renderCerere(){
  const proofReady = ensureProof();
  if(PROOF.key !== revKey()) resetApproval();
  const P = CFG.products[S.prod], r = PRICE, kg = ((r ? r.kg : 0) + cartExtra().reduce((t, x) => t + (x.kg || 0), 0))*1.04, fanOk = kg <= CFG.ship.fanMaxKg, c = CR.c || {};
  if(CR.delivery === 'fan' && !fanOk) CR.delivery = 'pallex';
  const pays = payList(); if(!pays.includes(CR.pay)) CR.pay = pays[0];
  if(DIST && !CR.distFill){ CR.distFill = 1; CR.tip = 'pj'; CR.c = c; Object.assign(c, {firma:c.firma || DIST.firma, cui:c.cui || DIST.cui, nume:c.nume || DIST.nume, tel:c.tel || DIST.tel, mail:c.mail || DIST.email}); }
  const fe = id => `<span class="ferr" id="e-${id}"></span>`, smp = sampleLeft();
  const pl = plateList(), inks = side => [...new Set(pl.filter(p => p.side === side).map(p => p.ink))], fi = inks('f'), bi = inks('b');
  const ckOk = lastChecks.filter(x => x.l === 'o').slice(0, 4), ckW = lastChecks.filter(x => x.l === 'w');
  $('coStep').innerHTML = coStepper(SIG.has && SIG.rev === PROOF.rev ? 3 : 1);
  $('crForm').innerHTML = `<div class="mtot" id="mtot"></div><form id="crF" novalidate>
  <section class="card cosec" id="coDate" aria-labelledby="coDateT"><div class="ch"><h3 id="coDateT"><span class="stepc"><i>1</i></span>Datele tale și livrarea</h3></div><div class="cb">
    ${DIST ? `<div class="note" style="margin-bottom:12px">${svgI('user',18)}<span>Comanzi ca distribuitor: <b>${esc(DIST.firma)}</b>, cu prețurile și plata convenite.</span></div>` : ''}
    <div class="toggle" role="group" aria-label="Cine cumpără"><button type="button" data-tip="pj" aria-pressed="${CR.tip==='pj'}">Firmă</button><button type="button" data-tip="pf" aria-pressed="${CR.tip==='pf'}">Persoană fizică</button></div>
    <div class="fgrid">
      ${CR.tip === 'pj' ? `<label>Firma<input class="in" id="cFirma" autocomplete="organization" value="${esc(c.firma||'')}" required aria-describedby="e-cFirma">${fe('cFirma')}</label><label>CUI<input class="in" id="cCui" value="${esc(c.cui||'')}" placeholder="RO12345678" autocomplete="off"></label>` : ''}
      <label>Persoana de contact<input class="in" id="cNume" autocomplete="name" value="${esc(c.nume||'')}" required aria-describedby="e-cNume">${fe('cNume')}</label>
      <label>Telefon<input class="in" id="cTel" type="tel" autocomplete="tel" value="${esc(c.tel||'')}" placeholder="07xx xxx xxx" required aria-describedby="e-cTel">${fe('cTel')}</label>
      <label class="full">E-mail, pentru confirmare și factură<input class="in" id="cMail" type="email" autocomplete="email" value="${esc(c.mail||'')}" required aria-describedby="e-cMail">${fe('cMail')}</label>
    </div>
    <h4 class="cosub">Livrare</h4>
    <div class="dmeth" role="radiogroup" aria-label="Livrarea">
      ${['fan','pallex','ridicare'].map(m => `<button type="button" data-dm="${m}" role="radio" aria-checked="${CR.delivery===m}" ${m === 'fan' && !fanOk ? 'disabled' : ''}>${svgI(DMI[m][0],20)}<span><b>${DMI[m][1]}</b>${m === 'fan' ? (fanOk ? 'colet la adresă' : `doar până la ${CFG.ship.fanMaxKg} kg; comanda are ${nf(kg, 0)} kg`) : m === 'pallex' ? 'transport paletizat' : 'din fabrica din Focșani, gratuit'}</span></button>`).join('')}</div>
    <div class="fgrid" style="margin-top:12px">
      ${CR.delivery !== 'ridicare' ? `<label>Județ<select class="sel" id="cJud">${JUDETE.map(j => `<option ${j===(c.jud||'Vrancea')?'selected':''}>${j}</option>`).join('')}</select></label><label>Localitate<input class="in" id="cOras" value="${esc(c.oras||'')}" autocomplete="address-level2" required aria-describedby="e-cOras">${fe('cOras')}</label>
      <label class="full">Strada și numărul<input class="in" id="cAdr" autocomplete="street-address" value="${esc(c.adr||'')}" required aria-describedby="e-cAdr">${fe('cAdr')}</label>` : `<p class="note full">${svgI('pickup',18)}<span>Ridici din fabrica Electric, B-dul București nr. 16A, Focșani, luni–vineri 8–16. Te anunțăm pe e-mail când e gata.</span></p>`}
      <label class="full">Observații pentru producție, dacă e cazul<textarea class="in" id="cObs" rows="2">${esc(c.obs||'')}</textarea></label>
    </div></div></section>
  ${batSectionHtml({fi, bi, ckOk, ckW, smp})}
  <section class="card cosec" id="coPay" aria-labelledby="coPayT"><div class="ch"><h3 id="coPayT"><span class="stepc"><i>3</i></span>Plata</h3></div><div class="cb">
    <div class="pmeth" role="radiogroup" aria-label="Metoda de plată" id="cPayG">${pays.map(m => `<button type="button" data-paym="${m}" role="radio" aria-checked="${CR.pay===m}">${svgI(PMI[m] || 'card',20)}<span><b>${esc(m === 'termen' && DIST ? `Ordin de plată la ${DIST.termDays} zile` : PAYI[m][0])}</b>${esc(PAYI[m][1]())}</span></button>`).join('')}</div>
    ${P.handles && S.thick < 50 ? `<label class="chk"><input type="checkbox" id="cExport" ${c.export?'checked':''} aria-describedby="e-cExport"> <span><b>Sacoșele sub 50 µm sunt pentru livrare în afara României.</b> În România sunt interzise la vânzare (Legea 87/2018).${fe('cExport')}</span></label>` : ''}
    <label class="chk"><input type="checkbox" id="cTerms" ${c.terms?'checked':''} aria-describedby="e-cTerms"> <span>Am citit <a href="https://electricsrl.ro/termeni-si-conditii" target="_blank" rel="noopener">Termenii și condițiile</a>. Produsele personalizate nu se pot returna în baza dreptului de retragere.${fe('cTerms')}</span></label>
    <label class="chk"><input type="checkbox" id="cGdpr" ${c.gdpr?'checked':''} aria-describedby="e-cGdpr"> <span>Sunt de acord cu folosirea datelor mele pentru comandă și livrare. <a href="https://electricsrl.ro/politica-de-confidentialitate" target="_blank" rel="noopener">Politica de confidențialitate</a>${fe('cGdpr')}</span></label>
    <p class="err" id="crErr" role="alert" tabindex="-1"></p></div></section></form>`;
  await renderCrSum(true);
  initSigPad(); batPreview(); ensureShip();
  proofReady.then(() => { initSigPad(); batPreview(); renderCrSum(); });
}
let CRTH = {key:'', f:'', b:''}, CRTOT = null;
async function renderCrSum(fresh){
  const P = CFG.products[S.prod], pl = plateList(), r = PRICE, u = P.unit === 'kg' ? 'kg' : 'buc';
  CRTOT = null;
  if(!r || !priceOk()){ $('crSum').innerHTML = QST.err ? `<div class="cb"><p class="err" role="alert">Nu am primit prețul (${esc(QST.err)}).</p><button type="button" class="btn" id="qRetry">Reîncearcă</button> <a class="lnk" href="#editor">Înapoi la proiect</a></div>` : '<div class="cb" role="status">Recalculăm prețul…</div>'; return; }
  const two = P.kind !== 'folie', thk = JSON.stringify([S.prod, S.size, S.film, S.mat, S.sides, sideObjs('f').length, sideObjs('b').length, S.name]);
  if(fresh || CRTH.key !== thk){ const [tf, tb] = await Promise.all([mockPNG('f', 300), two ? mockPNG('b', 300) : null]); CRTH = {key:thk, f:tf, b:tb}; }
  const sh = SHIP.key === shipKey() ? SHIP.r : null, ship = sh && sh.ok ? sh.cost : null, xs = cartExtra(), t = xs.length ? cartTotals(r, ship || 0) : totalsOf(r, ship || 0), cd = !xs.length && r.code && r.code.ok ? r.code : null;
  const ready = sh && sh.ok, card = CR.pay === 'card', shErr = sh && !sh.ok;
  if(ready) CRTOT = t;
  const label = !sh ? 'Calculăm transportul…' : shErr ? 'Alege o livrare disponibilă' : card ? svgI('lock',18) + 'Plătește ' + nf(t.total) + ' lei' : CR.pay === 'op' ? 'Trimite comanda și primește proforma' : 'Trimite comanda';
  $('crSum').innerHTML = `<div class="ch"><h3>Comanda ta</h3><a class="lnk" href="${xs.length ? '#cos' : '#editor'}">${svgI('edit',16)} ${xs.length ? 'Modifică coșul' : 'Modifică'}</a></div><div class="cb">
    <div class="thumbs2"><figure><img src="${CRTH.f}" alt="Fața ambalajului"><figcaption>Față<small>${culTxt(pl.filter(p => p.side === 'f').length).replace(' de tipar', '')}</small></figcaption></figure>${CRTH.b ? `<figure><img src="${CRTH.b}" alt="Verso-ul ambalajului"><figcaption>Verso<small>${S.sides === 2 ? culTxt(pl.filter(p => p.side === 'b').length).replace(' de tipar', '') : 'fără tipar'}</small></figcaption></figure>` : ''}</div>
    <h3 style="font-size:17px;margin:0 0 2px">${esc(S.name)}</h3>
    <p class="muted" style="margin:0 0 8px">${esc(P.n)}, ${esc(geo().label)}, ${esc(matShort(S.mat))} ${S.thick} µm, folie ${esc(filmLabel(curFilm(), S.prod).toLowerCase())}, ${pl.length} ${pl.length===1?'culoare':'culori'}${S.sides === 2 ? ' pe față și verso' : ' pe față'}</p>
    <div class="coline"><span>${ni(S.qty)} ${u} × ${nf(r.unit, P.unit === 'kg' ? 2 : 4)} lei</span><b>${nf(r.net)} lei</b></div>
    ${xs.map(x => `<div class="coline cxl"><span><img src="${x.thumb}" alt="">${esc(PNAME2[x.prod] || CFG.products[x.prod].n)}, ${esc(niceLabel(x.label))}<small>${ni(x.qty)} ${unitOf(CFG.products[x.prod]).U} × ${nf(x.unit, 4)} lei · bun de tipar separat, aprobat cu aceeași semnătură</small></span><b>${nf(x.net)} lei</b></div>`).join('')}
    <div class="coline sub"><span>Clișee de tipar și pregătirea graficii</span><b class="g">incluse</b></div>
    ${r.disc ? `<div class="coline sub"><span>Reducere Bags to Door</span><b class="g">−${Math.round(r.disc*100)}%, inclusă</b></div>` : ''}
    ${r.dist && r.dist.disc ? `<div class="coline sub"><span>Preț de distribuitor</span><b class="g">−${nf(r.dist.disc, 0)}%, inclus</b></div>` : ''}
    ${cd ? `<div class="coline sub"><span>Cod ${esc(cd.code)}, ${esc(cd.label)}</span><b class="g">−${nf(cd.disc)} lei</b></div>` : ''}
    <div class="coline"><span>Livrare: ${esc(sh ? (sh.err ? 'nu am primit tariful' : sh.label) : 'se calculează…')}</span><b>${sh ? (sh.ok ? (sh.cost ? nf(sh.cost) + ' lei' : 'gratuit') : '—') : '…'}</b></div>
    ${shErr ? `<div class="note y" role="alert"><span>${sh.err ? `Nu am primit tariful de transport (${esc(sh.label)}). Adresa ta rămâne completată.` : esc(sh.label) + '.'} <button type="button" class="lnk" id="shipRetry">Reîncearcă</button>${CR.delivery !== 'ridicare' ? ' sau <button type="button" class="lnk" data-dm="ridicare">ridică din fabrică, gratuit</button>' : ''}</span></div>` : ''}
    <div class="coline sub"><span>TVA ${CFG.vat}%</span><b>${ready ? nf(t.vat) + ' lei' : '…'}</b></div>
    <div class="coline tot"><span>Total de plată</span><b>${ready ? nf(t.total) + ' lei' : '…'}</b></div>
    ${xs.length ? `<p class="small" style="margin:6px 0 0">${xs.length + 1} produse într-o singură comandă, cu o singură livrare${card ? ' și o singură plată' : ''}. Codurile de reducere se folosesc la comenzile cu un singur produs.</p>` : codeFieldHtml(r.code)}
    <button type="button" class="cta payb" id="crSend" ${ready ? '' : 'disabled'}>${label}</button>
    <p class="muted" style="font-size:13px;margin:8px 0 0">Termen de execuție: ${esc(CFG.lead)}. ${card ? 'Plata se face integral, acum.' : CR.pay === 'op' ? 'Plătești pe baza proformei; producem după ce intră banii.' : 'Comanda intră direct în producție.'}</p>${tolTxt() ? `
    <p class="muted tolp">${esc(tolTxt())}</p>` : ''}
    <p class="small" style="margin-top:8px">Ai nevoie de ajutor? <a class="lnk" href="tel:+40237221082">+40 237 22 10 82</a></p></div>`;
  const mt = $('mtot'); if(mt) mt.innerHTML = `<span>Total de plată</span><b>${ready ? nf(t.total) + ' lei' : '…'}</b><button type="button" class="lnk" onclick="document.getElementById('crSum').scrollIntoView({behavior:'smooth'})">Detalii</button>`;
}
/* ===================== BUNUL DE TIPAR (PDF de semnat online) =====================
   O pagină A4 culcată: fața și verso-ul unul lângă altul (verso-ul apare mereu; dacă nu se tipărește e gol și marcat NETIPĂRIT),
   specificațiile, culorile de tipar și semnătura clientului. Se generează în browser și pleacă împreună cu comanda. */
const SIG = {has:false, strokes:[], rev:'', mode:'draw', typed:''};
let BATBASE = null, BATSEQ = 0;
/* revizia curentă: bunul de tipar, semnătura și acordurile țin de o singură versiune a proiectului.
   Cheia locală detectează orice schimbare (produs, cantitate, material, grosime, folie, fețe, culori, grafică); serverul
   înregistrează proba și îi dă un hash propriu, iar comanda se acceptă doar pentru acea revizie, semnată. */
const PROOF = {key:'', pid:'', id:0, ver:0, rev:'', exp:0, seq:0, err:'', busy:false};
function cyrb53(str, seed = 0){
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for(let i = 0, ch; i < str.length; i++){ ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}
function proofPayload(){ const d = designState(); return {job:jobSpec(), design:{f:d.f, b:d.b}, customInks:S.custom || []}; }
function revKey(pl){ pl = pl || proofPayload(); return cyrb53(JSON.stringify([CUR.id, pl.job, pl.design.f.objects, pl.job.sides === 2 ? pl.design.b.objects : [], pl.customInks])); }
function resetApproval(){ SIG.has = false; SIG.strokes = []; SIG.rev = ''; SIG.typed = ''; BATBASE = null; BATREAL = ''; const c = CR.c || {}; c.terms = false; c.gdpr = false; c.export = false; c.bat = false; }
async function ensureProof(force){
  try{ await ensureId(); }catch(e){ PROOF.err = e.message; return false; }
  const pl = proofPayload(), key = revKey(pl);
  if(!force && PROOF.key === key && PROOF.id && PROOF.exp > Date.now()) return true;
  if(PROOF.key !== key || PROOF.pid !== CUR.id) resetApproval();
  const seq = ++PROOF.seq; Object.assign(PROOF, {key, pid:CUR.id, id:0, ver:0, rev:'', exp:0, err:'', busy:true});
  try{
    const r = await DB.proof(Object.assign({projectId:CUR.id}, pl));
    if(seq !== PROOF.seq) return false;                                    // răspuns întârziat pentru o versiune veche: îl ignorăm
    Object.assign(PROOF, {id:r.id, ver:r.ver, rev:r.rev, exp:r.expires, busy:false}); BATBASE = null; return true;
  }catch(e){ if(seq === PROOF.seq){ PROOF.err = e.message; PROOF.busy = false; } return false; }
}
const proofLabel = () => PROOF.id ? `Proiect ${CUR.id} · versiunea ${PROOF.ver} · revizia ${String(PROOF.rev).slice(0, 8).toUpperCase()}` : '';
const loadScript = (src) => new Promise((ok, no) => { if([...document.scripts].some(x => x.src === src)) return ok(); const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => no(new Error('Nu s-a putut încărca generatorul de PDF. Verifică internetul și încearcă din nou.')); document.head.appendChild(e); });
const JSPDF = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
const imgOf = src => new Promise(r => { if(!src) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
function fitDraw(x, im, bx, by, bw, bh){ const k = Math.min(bw/im.width, bh/im.height), w = im.width*k, h = im.height*k; x.drawImage(im, bx + (bw - w)/2, by + bh - h, w, h); return {x:bx + (bw - w)/2, y:by + bh - h, w, h}; }
/* ===================== BUNUL DE TIPAR: DESENUL TEHNIC, PREVIZUALIZAREA ȘI PDF-UL =====================
   O singură sursă pentru fiecare față: techSvg (în mm) cu conturul, sudurile și zonele hașurate, clapeta, tivul,
   marginea netipăribilă, cotele și grafica. Pe ecran se desenează ca imagine; în PDF intră ca vectori (svg2pdf).
   Fără ștampile peste produs; titluri cu literă mare doar la început; texte întregi, semnatar, dată și revizie. */
const SVG2PDF = 'https://cdn.jsdelivr.net/npm/svg2pdf.js@2.2.3/dist/svg2pdf.umd.min.js';
const BATC = {ink:'#172238', mut:'#526079', line:'#c9d0dc', dim:'#2846c8', no:'#e3262b'};
function techSvg(k, o = {}){
  const g = geo(), F = filmFor(S), film = filmRender(F), W = g.W, H = g.H, two = S.sides === 2 || k === 'f';
  // plicul pe verso: exteriorul clapetei e deasupra spatelui, din aceeași folie, și se poate tipări (top < 0)
  const vB = g.kind === 'plic' && k === 'b' && !!g.flap, top = vB ? -g.flap : 0;
  const u = o.unit || 1, m = 26*u, full = (vB ? `M0 ${top}H${W}V${H}H0Z` : g.path) + ' ' + g.holes.join(' '), fs = 9*u, sw = 0.8*u;
  const welds = FILM.weldsOf(g), lab = (x, y, t, a = 'middle', rot = 0) => `<text x="${f2(x)}" y="${f2(y)}" font-size="${f2(fs)}" font-family="DMSans, DM Sans, sans-serif" fill="${BATC.mut}" text-anchor="${a}"${rot ? ` transform="rotate(${rot} ${f2(x)} ${f2(y)})"` : ''}>${esc(t)}</text>`;
  let h = '';
  h += `<defs><clipPath id="bc${k}"><path d="${full}" clip-rule="evenodd" fill-rule="evenodd"/></clipPath></defs>`;
  h += `<path d="${full}" fill="${film}" fill-rule="evenodd"${F.tr ? ' fill-opacity=".35"' : ''}/>`;
  // marginea netipăribilă (hașurată în interiorul conturului)
  if(!g.folie){ let hx = ''; for(let i = -H; i < W + H; i += 6*u) hx += `M${f2(i)} 0L${f2(i + H)} ${H}`;
    h += `<g clip-path="url(#bc${k})"><path d="${full}" fill="none" stroke="${BATC.no}" stroke-opacity=".10" stroke-width="${f2(2*g.safe)}"/></g>`; }
  // grafica: aceeași sursă ca separațiile (textele devin contururi în PDF, dacă fontul s-a putut citi)
  if(two && !o.noArt) h += `<g clip-path="url(#bc${k})">${designSvg(k)}</g>`;
  // sudurile: zone hașurate, netipăribile
  for(const w of welds){ let l = ''; const st = 2.2*u; if(w.dir === 'h') for(let x = w.x; x <= w.x + w.w; x += st) l += `M${f2(x)} ${f2(w.y)}V${f2(w.y + w.h)}`; else for(let y = w.y; y <= w.y + w.h; y += st) l += `M${f2(w.x)} ${f2(y)}H${f2(w.x + w.w)}`;
    h += `<rect x="${f2(w.x)}" y="${f2(w.y)}" width="${f2(w.w)}" height="${f2(w.h)}" fill="#ffffff" fill-opacity=".55"/><path d="${l}" stroke="${BATC.mut}" stroke-width="${f2(sw*0.5)}" stroke-opacity=".7"/>`; }
  // clapeta (plic, verso), tivul (sac menajer cu șnur)
  if(vB){ h += `<path d="M0 0H${W}" stroke="${BATC.dim}" stroke-width="${f2(sw)}" stroke-dasharray="${f2(4*u)} ${f2(3*u)}"/>` + lab(W/2, top + g.flap/2 + fs*0.35, `clapetă ${g.flap} mm: pliu, tipar pe exterior`); }
  if(g.kind === 'menajer' && g.hem){ h += `<path d="M0 ${g.hem}H${W}" stroke="${BATC.dim}" stroke-width="${f2(sw)}" stroke-dasharray="${f2(4*u)} ${f2(3*u)}"/>` + lab(W/2, g.hem - 3*u, `tiv ${g.hem} mm${g.snur ? ', cu șnur' : ''}`); }
  h += `<path d="${full}" fill="none" fill-rule="evenodd" stroke="${BATC.ink}" stroke-width="${f2(sw*1.4)}"/>`;
  for(const w of welds) h += lab(w.dir === 'h' ? W/2 : w.x + w.w/2, w.dir === 'h' ? w.y + w.h + fs*1.1 : H + fs*1.2, `${w.t.toLowerCase()}, netipărit`);
  // cotele
  const ar = (x1, y1, x2, y2) => { const a = 3.2*u, v = x1 === x2; return `<path d="M${f2(x1)} ${f2(y1)}L${f2(x2)} ${f2(y2)}" stroke="${BATC.dim}" stroke-width="${f2(sw)}"/><path d="${v ? `M${f2(x1)} ${f2(y1)}l${f2(-a*0.5)} ${f2(a)}h${f2(a)}zM${f2(x2)} ${f2(y2)}l${f2(-a*0.5)} ${f2(-a)}h${f2(a)}z` : `M${f2(x1)} ${f2(y1)}l${f2(a)} ${f2(-a*0.5)}v${f2(a)}zM${f2(x2)} ${f2(y2)}l${f2(-a)} ${f2(-a*0.5)}v${f2(a)}z`}" fill="${BATC.dim}"/>`; };
  h += ar(0, top - 10*u, W, top - 10*u) + `<text x="${W/2}" y="${f2(top - 13*u)}" font-size="${f2(fs*1.15)}" font-family="DMSans, DM Sans, sans-serif" font-weight="700" fill="${BATC.dim}" text-anchor="middle">${W} mm</text>`;
  if(vB) h += ar(-10*u, top, -10*u, 0) + `<text x="${f2(-13*u)}" y="${f2(top/2)}" font-size="${f2(fs)}" font-family="DMSans, DM Sans, sans-serif" font-weight="700" fill="${BATC.dim}" text-anchor="middle" transform="rotate(-90 ${f2(-13*u)} ${f2(top/2)})">${g.flap}</text>`;
  h += ar(-10*u, 0, -10*u, H) + `<text x="${f2(-13*u)}" y="${H/2}" font-size="${f2(fs*1.15)}" font-family="DMSans, DM Sans, sans-serif" font-weight="700" fill="${BATC.dim}" text-anchor="middle" transform="rotate(-90 ${f2(-13*u)} ${H/2})">${H} mm</text>`;
  const HT = H - top;
  return {svg:`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${f2(-m)} ${f2(top - m)} ${f2(W + 2*m)} ${f2(HT + 2*m)}" width="${f2(W + 2*m)}mm" height="${f2(HT + 2*m)}mm">${h}</svg>`, w:W + 2*m, h:HT + 2*m, m};
}
/* elementele de pe o față, cu mărimea și poziția în mm (de la colțul din stânga sus al ambalajului) */
function batElems(k){
  return C[k].getObjects().filter(o => o.visible !== false && o.kind !== 'legal').map(o => { const b = o.getBoundingRect(true, true); return {n:objName(o), w:b.width, h:b.height, x:b.left, y:b.top}; });
}
const mmf = v => nf(Math.round(v*10)/10, v % 1 ? 1 : 0);
const niceLabel = l => String(l).replace(/(\d+)x(\d+)mm/, '$1 × $2 mm').replace(/(\d)mm/g, '$1 mm');
function batData(){
  const P = CFG.products[S.prod], g = geo(), pl = plateList(), M = CFG.mats[S.mat] || {}, {U} = unitOf(P), two = P.kind !== 'folie';
  const inks = side => [...new Set(pl.filter(p => p.side === side).map(p => p.ink))].map(id => { const k = inkById(id) || {n:id}; return {id, hex:inkHex(id), n:k.n, ref:k.ref || ''}; });
  return {P, g, two, U, specs:[['Produs', P.n], ['Dimensiune', niceLabel(g.label)], ['Material', `${M.n || S.mat}${M.g ? ', ' + M.g.toLowerCase() : ''}`], ['Grosime', `${S.thick} µm`], ['Gramaj', `${nf(gramsNow(), 2)} g/${P.unit === 'kg' ? 'raport' : 'buc.'}`],
      ['Folie', filmLabel(curFilm(), S.prod)], ['Cantitate', `${ni(S.qty)} ${U}`]].concat(tolTxt() ? [['Toleranță cantitate', tolTxt('spec')]] : []).concat(P.btd ? [['Chenar Bags to Door', S.btd ? `da, reducere ${CFG.btdPct}%` : 'nu']] : []),
    fi:inks('f'), bi:S.sides === 2 ? inks('b') : [], ef:batElems('f'), eb:S.sides === 2 ? batElems('b') : [],
    checks:lastChecks.filter(c => c.l !== 'o' && c.act !== 'sample').map(c => c.t), when:new Date()};
}
const svgUrl = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
async function batBase(){
  await (document.fonts ? document.fonts.load('700 20px "DM Sans"').catch(() => {}) : null);
  const D = batData(), W = 1754, Hh = 1240, c = cnv(W, Hh), x = c.getContext('2d');
  const T = (t, px, py, sz, wt = 400, col = BATC.ink, al = 'left') => { x.font = `${wt >= 600 ? 700 : 400} ${sz}px "DM Sans", Arial, sans-serif`; x.fillStyle = col; x.textAlign = al; x.fillText(String(t), px, py); };
  const wrap = (t, px, py, mw, sz, wt, col, lh) => { x.font = `${wt >= 600 ? 700 : 400} ${sz}px "DM Sans", Arial, sans-serif`; let line = '', y = py; for(const w of String(t).split(' ')){ if(line && x.measureText(line + w).width > mw){ T(line.trim(), px, y, sz, wt, col); y += lh; line = ''; } line += w + ' '; } if(line.trim()) T(line.trim(), px, y, sz, wt, col); return y + lh; };
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, Hh);
  const lg = await imgOf(IMG.logo); if(lg){ x.save(); x.filter = 'brightness(0)'; x.drawImage(lg, 60, 40, 64*lg.width/lg.height, 64); x.restore(); }
  T('Bun de tipar', 300, 82, 44, 700); T(`${S.name} · ${D.P.n}`, 300, 118, 22, 400, BATC.mut);
  const dd = D.when.toLocaleDateString('ro-RO');
  T(PROOF.id ? proofLabel() : `Proiect ${CUR.id || 'nou'}`, W - 60, 82, 19, 700, BATC.ink, 'right'); T(`Generat la ${dd}`, W - 60, 112, 18, 400, BATC.mut, 'right');
  x.fillStyle = '#dce1ea'; x.fillRect(60, 148, W - 120, 2);
  // desenele tehnice: față și verso
  const sides = D.two ? ['f','b'] : ['f'], colW = D.two ? 530 : 1080, by = 180, bh = 800;
  const ol = await outlineTexts().catch(() => false), svgs = sides.map(k => techSvg(k, {unit:Math.max(1, D.g.W/320)})); if(ol) clearOutlines();
  for(let i = 0; i < sides.length; i++){
    const k = sides[i], t = svgs[i], im = await imgOf(svgUrl(t.svg)), bx = 60 + i*(colW + 30);
    T(k === 'f' ? 'Față' : 'Verso', bx, by + 20, 22, 700); T(k === 'f' ? (D.fi.length ? culTxt(D.fi.length) : 'fără grafică') : (S.sides === 2 ? culTxt(D.bi.length) : 'fără tipar, rămâne alb'), bx + colW, by + 20, 18, 400, BATC.mut, 'right');
    if(im) fitDraw(x, im, bx, by + 36, colW, bh - 36);
  }
  // coloana din dreapta: specificații, culori, elemente, verificări
  const sx = 1210, swd = W - 60 - sx; let sy = by + 20;
  T('Specificații', sx, sy, 20, 700); sy += 34;
  for(const [k, v] of D.specs){ T(k, sx, sy, 17, 400, BATC.mut); sy = Math.max(sy + 28, wrap(v, sx + 200, sy, swd - 200, 17, 700, BATC.ink, 24) + 4); }
  sy += 10; T('Culori de tipar', sx, sy, 20, 700); sy += 32;
  for(const [lbl, L] of [['Față', D.fi], ['Verso', D.bi]].filter(([l, L], i) => i === 0 || D.two)){
    if(!L.length){ T(`${lbl}: ${lbl === 'Verso' ? 'fără tipar' : 'fără grafică'}`, sx, sy, 17, 400, BATC.mut); sy += 28; continue; }
    for(const ik of L){ x.fillStyle = ik.hex; x.strokeStyle = '#0003'; x.beginPath(); x.arc(sx + 10, sy - 6, 10, 0, Math.PI*2); x.fill(); x.stroke(); T(`${ik.n}${ik.ref ? ' · ' + ik.ref : ''}`, sx + 30, sy, 17, 700); T(lbl.toLowerCase(), W - 60, sy, 16, 400, BATC.mut, 'right'); sy += 28; }
  }
  sy += 8; T('Elemente și poziții (mm)', sx, sy, 20, 700); sy += 30;
  { const all = [['Față', D.ef], ['Verso', D.eb]].flatMap(([lbl, L]) => L.map(e => `${lbl}: ${e.n}, ${mmf(e.w)} × ${mmf(e.h)}, la ${mmf(e.x)} din stânga și ${mmf(e.y)} de sus`)); let shown = 0;
    for(const t of all){ if(sy > 980 || shown >= 12) break; sy = wrap(t, sx, sy, swd, 15, 400, BATC.ink, 21); shown++; }
    if(shown < all.length) sy = wrap(`Încă ${all.length - shown} ${all.length - shown === 1 ? 'element' : 'elemente'}: lista completă e în PDF-ul bunului de tipar.`, sx, sy, swd, 15, 700, BATC.mut, 21); }
  // subsol
  x.fillStyle = '#dce1ea'; x.fillRect(60, 1150, W - 120, 2);
  T('Electric SRL · B-dul București nr. 16A, Focșani, jud. Vrancea · +40 237 22 10 82 · office@electricsrl.ro · www.electricsrl.ro', 60, 1188, 16, 400, BATC.mut);
  return c;
}
/* semnătura, cine semnează și când (căsuța din dreapta jos) */
function batWithSig(base, who){
  const c = cnv(base.width, base.height), x = c.getContext('2d'); x.drawImage(base, 0, 0);
  const bx = 1210, by = 1010, bw = base.width - 60 - bx, bh = 126;
  x.strokeStyle = BATC.ink; x.lineWidth = 2; x.strokeRect(bx, by, bw, bh);
  x.font = '700 16px "DM Sans", Arial, sans-serif'; x.fillStyle = BATC.ink; x.textAlign = 'left'; x.fillText('Aprob pentru tipar', bx + 14, by + 26);
  if(SIG.has){ const sc = $('sigPad'); if(sc && sc.width){ const k = Math.min((bw - 28)/sc.width, (bh - 58)/sc.height); x.drawImage(sc, bx + 14, by + 32, sc.width*k, sc.height*k); } }
  x.font = '400 14px "DM Sans", Arial, sans-serif'; x.fillStyle = BATC.mut;
  const d = new Date(), t = `${d.toLocaleDateString('ro-RO')}, ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  x.fillText(SIG.has ? `${who || ''} · semnat online, ${t}` : 'Semnătura clientului', bx + 14, by + bh - 12);
  return c;
}
/* PDF-ul: text adevărat (DM Sans încorporat, cu diacritice), desen tehnic și grafică vectoriale, semnătura, data și revizia.
   Dacă fontul sau biblioteca de vectori nu se pot încărca, PDF-ul se face din imaginea bunului de tipar (rezervă). */
async function pdfFont(url){
  if(!url) throw new Error('font');
  if(url.startsWith('data:')) return url.split(',')[1];
  const r = await fetch(url); if(!r.ok) throw new Error('font'); return b64(await r.arrayBuffer());
}
async function batPdf(canvas){
  await loadScript(JSPDF);
  const jsPDF = window.jspdf.jsPDF;
  try{
    const ff = IMG.pdffonts || {}; const [fr, fb] = await Promise.all([pdfFont(ff['dm-sans-400']), pdfFont(ff['dm-sans-700'])]);
    await loadScript(SVG2PDF); if(!window.svg2pdf && !jsPDF.API.svg) throw new Error('svg2pdf');
    const doc = new jsPDF({orientation:'landscape', unit:'mm', format:'a4', compress:true});
    doc.addFileToVFS('DMSans-Regular.ttf', fr); doc.addFont('DMSans-Regular.ttf', 'DMSans', 'normal');
    doc.addFileToVFS('DMSans-Bold.ttf', fb); doc.addFont('DMSans-Bold.ttf', 'DMSans', 'bold');
    const D = batData(), PW = 297, PH = 210, ink = [23, 34, 56], mut = [82, 96, 121];
    const T = (t, x, y, sz, b = false, col = ink, al = 'left') => { doc.setFont('DMSans', b ? 'bold' : 'normal'); doc.setFontSize(sz); doc.setTextColor(...col); doc.text(String(t), x, y, {align:al}); };
    const TW = (t, x, y, w, sz, b = false, col = ink, lh = sz*0.42) => { doc.setFont('DMSans', b ? 'bold' : 'normal'); doc.setFontSize(sz); doc.setTextColor(...col); const L = doc.splitTextToSize(String(t), w); doc.text(L, x, y); return y + L.length*lh; };
    const head = (title, n) => {
      T(title, 14, 16, 20, true); T(`${S.name} · ${D.P.n}`, 14, 22.5, 10, false, mut);
      T(PROOF.id ? proofLabel() : `Proiect ${CUR.id || 'nou'}`, PW - 14, 14, 9.5, true, ink, 'right'); T(`Generat la ${D.when.toLocaleString('ro-RO')}`, PW - 14, 19.5, 8.5, false, mut, 'right');
      doc.setDrawColor(220, 225, 234); doc.setLineWidth(0.3); doc.line(14, 27, PW - 14, 27);
      doc.line(14, PH - 12, PW - 14, PH - 12); T('Electric SRL · B-dul București nr. 16A, Focșani, jud. Vrancea · +40 237 22 10 82 · office@electricsrl.ro · www.electricsrl.ro', 14, PH - 7, 7.5, false, mut);
    };
    // pagina 1: desenele tehnice și datele
    head('Bun de tipar', 1);
    const outlined = await outlineTexts().catch(() => false);
    const sides = D.two ? ['f','b'] : ['f'], colW = D.two ? 85 : 175, top = 33, bh = 150;
    try{
      for(let i = 0; i < sides.length; i++){
        const k = sides[i], bx = 14 + i*(colW + 6), t = techSvg(k, {unit:Math.max(1, D.g.W/320)});
        T(k === 'f' ? 'Față' : 'Verso', bx, top + 3, 11, true); T(k === 'f' ? (D.fi.length ? culTxt(D.fi.length) : 'fără grafică') : (S.sides === 2 ? culTxt(D.bi.length) : 'fără tipar, rămâne alb'), bx + colW, top + 3, 8.5, false, mut, 'right');
        const sc = Math.min(colW / t.w, (bh - 8) / t.h), w = t.w*sc, h = t.h*sc;
        const el = new DOMParser().parseFromString(t.svg, 'image/svg+xml').documentElement;
        const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-9999px;top:0;width:10px;height:10px;overflow:hidden'; host.appendChild(el); document.body.appendChild(host);
        try{ const op = {x:bx + (colW - w)/2, y:top + 7, width:w, height:h}; if(typeof doc.svg === 'function') await doc.svg(el, op); else await window.svg2pdf.svg2pdf(el, doc, op); } finally { host.remove(); }
      }
    } finally { if(outlined) clearOutlines(); }
    // coloana din dreapta
    const sx = 14 + (D.two ? 2*colW + 12 : colW + 8), sw = PW - 14 - sx; let y = top + 3;
    T('Specificații', sx, y, 11, true); y += 6;
    for(const [k, v] of D.specs){ T(k, sx, y, 8.5, false, mut); y = Math.max(y + 4.6, TW(v, sx + 36, y, sw - 36, 8.5, true)); }
    y += 3; T('Culori de tipar', sx, y, 11, true); y += 6;
    for(const [lbl, L] of [['Față', D.fi], ['Verso', D.bi]].filter((r, i) => i === 0 || D.two)){
      if(!L.length){ T(`${lbl}: ${lbl === 'Verso' ? 'fără tipar' : 'fără grafică'}`, sx, y, 8.5, false, mut); y += 4.8; continue; }
      for(const ik of L){ const [r, g, b] = hexRgb(ik.hex); doc.setFillColor(r, g, b); doc.setDrawColor(150); doc.circle(sx + 1.8, y - 1.2, 1.8, 'FD'); T(`${ik.n}${ik.ref ? ' · ' + ik.ref : ''}`, sx + 5.5, y, 8.5, true); T(lbl.toLowerCase(), PW - 14, y, 8, false, mut, 'right'); y += 5; }
    }
    y += 2; T('Elemente și poziții, în mm', sx, y, 11, true); y += 5.5;
    const elL = []; for(const [lbl, L] of [['Față', D.ef], ['Verso', D.eb]]) for(const e of L) elL.push(`${lbl}: ${e.n}, ${mmf(e.w)} × ${mmf(e.h)}, la ${mmf(e.x)} din stânga și ${mmf(e.y)} de sus`);
    const hOf = t => { doc.setFont('DMSans', 'normal'); doc.setFontSize(7.8); return doc.splitTextToSize(t, sw).length*3.6 + 0.8; };
    let restEl = [], restCk = [];
    for(let i = 0; i < elL.length; i++){ if(y + hOf(elL[i]) > (i === elL.length - 1 ? 154 : 150)){ restEl = elL.slice(i); break; } y = TW(elL[i], sx, y, sw, 7.8, false, ink, 3.6) + 0.8; }
    if(!elL.length){ y = TW('Fără elemente grafice.', sx, y, sw, 7.8, false, mut, 3.6) + 0.8; }
    if(restEl.length) y = TW(`Încă ${restEl.length} ${restEl.length === 1 ? 'element' : 'elemente'}: lista continuă pe pagina 3.`, sx, y, sw, 7.8, true, mut, 3.6) + 0.8;
    if(D.checks.length){
      if(restEl.length || y > 146) restCk = D.checks.slice();
      else { y += 2; T('De știut', sx, y, 11, true); y += 5.5; for(let i = 0; i < D.checks.length; i++){ if(y + hOf(D.checks[i]) > 154){ restCk = D.checks.slice(i); break; } y = TW(D.checks[i], sx, y, sw, 7.8, false, mut, 3.6) + 0.8; } }
    }
    // semnătura
    const by = 158, bh2 = 36; doc.setDrawColor(...ink); doc.setLineWidth(0.4); doc.rect(sx, by, sw, bh2);
    T('Aprob pentru tipar', sx + 3, by + 5.5, 9.5, true);
    if(SIG.has){ const sc = $('sigPad'); if(sc && sc.width){ const k = Math.min((sw - 6)/sc.width, (bh2 - 14)/sc.height); doc.addImage(sc.toDataURL('image/png'), 'PNG', sx + 3, by + 7, sc.width*k, sc.height*k); } }
    const who = batWho(), d = new Date();
    TW(SIG.has ? `Semnat online de ${who || 'client'}, la ${d.toLocaleString('ro-RO')}. ${PROOF.rev ? 'Revizia ' + String(PROOF.rev).slice(0, 12).toUpperCase() + '.' : ''}` : 'Semnătura clientului, numele și data.', sx + 3, by + bh2 - 4.5, sw - 6, 7.2, false, mut, 3.2);
    TW('Randarea e orientativă: tipărim în culorile de tipar din listă, pe culoarea foliei. Nuanța de referință e cea din paletarul Pantone. Echipa Electric verifică fișierele înainte de tipar și te sună dacă ceva nu e în regulă.', 14, PH - 16, 2*colW, 7.2, false, mut, 3.1);
    // pagina 2: aspectul real
    doc.addPage('a4', 'landscape'); head('Aspectul ambalajului', 2);
    const objs = {f:sideObjs('f'), b:S.sides === 2 ? sideObjs('b') : []};
    const rs = await Promise.all(sides.map(v => renderMock({prod:S.prod, size:S.size, ...curFilm(), view:v, objs, px:1100})));
    const cw = (PW - 28 - (rs.length - 1)*8) / rs.length;
    rs.forEach((cv, i) => { const k = Math.min(cw / cv.width, 160 / cv.height), w = cv.width*k, h = cv.height*k, bx = 14 + i*(cw + 8);
      const bg = cnv(cv.width, cv.height), gx = bg.getContext('2d'); gx.fillStyle = '#dedfe2'; gx.fillRect(0, 0, bg.width, bg.height); gx.drawImage(cv, 0, 0);
      doc.setFillColor(222, 223, 226); doc.rect(bx, 32, cw, 166, 'F'); doc.addImage(bg.toDataURL('image/jpeg', 0.88), 'JPEG', bx + (cw - w)/2, 34 + (162 - h)/2, w, h); T(i ? 'Verso' : 'Față', bx + 3, 37, 10, true); });
    // paginile 3 și următoarele: continuarea listei de elemente și a verificărilor, în două coloane
    if(restEl.length || restCk.length){
      const cw2 = (PW - 28 - 10) / 2, rows = [...(restEl.length ? [['h', 'Elemente și poziții, în mm (continuare)']] : []), ...restEl.map(t => ['e', t]), ...(restCk.length ? [['h', 'De știut']] : []), ...restCk.map(t => ['c', t])];
      let pg = 3, col = 0, yy = 36; doc.addPage('a4', 'landscape'); head('Bun de tipar (continuare)', pg);
      for(const [k, t] of rows){
        doc.setFont('DMSans', k === 'h' ? 'bold' : 'normal'); doc.setFontSize(k === 'h' ? 11 : 7.8);
        const need = k === 'h' ? 7 : doc.splitTextToSize(t, cw2).length*3.6 + 0.8;
        if(yy + need > PH - 20){ if(col === 0){ col = 1; yy = 36; } else { col = 0; yy = 36; pg++; doc.addPage('a4', 'landscape'); head('Bun de tipar (continuare)', pg); } }
        const xx = 14 + col*(cw2 + 10);
        if(k === 'h'){ T(t, xx, yy + 2, 11, true); yy += 7.5; } else yy = TW(t, xx, yy, cw2, 7.8, false, k === 'c' ? mut : ink, 3.6) + 0.8;
      }
    }
    // ultima pagină: fișa tehnică a ambalajului, cu grafica aprobată (se descarcă împreună cu bunul de tipar)
    try{ const ok = await outlineTexts().catch(() => false); const so = curSheet(); if(ok) clearOutlines(); doc.addPage('a4', 'landscape'); await sheetPage(doc, so, true); }catch(e){ console.warn('Fișa tehnică nu a intrat în PDF:', e && e.message); }
    const NP = doc.getNumberOfPages(); for(let i = 1; i <= NP; i++){ doc.setPage(i); T(`Pagina ${i} din ${NP}`, PW - 14, PH - 7, 7.5, false, mut, 'right'); }
    doc.setProperties({title:'Bun de tipar · ' + S.name, author:'Electric SRL', subject:'Bun de tipar ' + (PROOF.id ? proofLabel() : ''), creator:'Designer de ambalaje Electric', keywords:'revizia ' + (PROOF.rev || '')});
    return doc.output('arraybuffer');
  }catch(e){
    console.warn('PDF vectorial indisponibil, folosim imaginea bunului de tipar:', e && e.message);
    const doc = new jsPDF({orientation:'landscape', unit:'mm', format:'a4', compress:true});
    doc.addImage(canvas.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 297, 210);
    doc.setProperties({title:'Bun de tipar · ' + S.name, author:'Electric SRL', subject:'Bun de tipar', creator:'Designer de ambalaje Electric'});
    return doc.output('arraybuffer');
  }
}
const b64 = buf => { let s = '', u = new Uint8Array(buf); for(let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
function batWho(){ const c = CR.c || {}; return [c.nume, CR.tip === 'pj' ? c.firma : ''].filter(Boolean).join(', '); }
async function batPreview(){
  const seq = ++BATSEQ, st = $('batSt');
  if(st){ st.hidden = !(PROOF.busy || PROOF.err); st.innerHTML = PROOF.err ? `${esc(PROOF.err)} <button type="button" class="lnk" id="proofRetry">Reîncearcă</button>` : PROOF.busy ? 'Pregătim bunul de tipar pentru versiunea curentă…' : ''; }
  if(!PROOF.id){ if($('batImg')) $('batImg').removeAttribute('src'); return; }
  const rv = $('batRev'); if(rv) rv.textContent = proofLabel();
  if(!BATBASE) BATBASE = await batBase();
  if(seq !== BATSEQ || !$('batImg')) return;
  $('batImg').src = batWithSig(BATBASE, batWho()).toDataURL('image/jpeg', 0.82);
}
/* semnătura: desenată (deget, mouse, creion) sau scrisă (numele complet, pentru tastatură și cititoare de ecran) */
const sigEnough = () => SIG.mode === 'type' ? String(SIG.typed || '').trim().length >= 3 : SIG.strokes.reduce((n, s) => n + s.length, 0) > 12;
function sigCanvasSize(c){ const r = c.getBoundingClientRect(), dpr = 2; c.width = Math.round((r.width || 360)*dpr); c.height = Math.round((r.height || 140)*dpr); }
function drawTypedSig(){
  const c = $('sigPad'); if(!c) return; if(!c.width || c.offsetParent === null){ c.width = 720; c.height = 280; }
  const x = c.getContext('2d'), t = String(SIG.typed || '').trim(); x.clearRect(0, 0, c.width, c.height); if(!t) return;
  let fs = c.height*0.42; x.font = `700 ${fs}px Caveat, "Dancing Script", cursive`; while(x.measureText(t).width > c.width*0.9 && fs > 12){ fs *= 0.92; x.font = `700 ${fs}px Caveat, "Dancing Script", cursive`; }
  x.fillStyle = '#14215c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, c.width/2, c.height*0.55);
}
function sigState(){
  const ok = SIG.has && SIG.rev === PROOF.rev, b = $('batBadge'); if(b){ b.className = 'badge ' + (ok ? 'g' : 'y'); b.textContent = ok ? 'Semnat' : 'De aprobat'; }
  const w = $('sigW'); if(w) w.classList.toggle('on', ok);
  const st = $('coStep'); if(st && VIEW_NOW === 'cerere') st.innerHTML = coStepper(ok ? 3 : 1);
}
function initSigPad(){
  const c = $('sigPad'); if(!c) return;
  sigCanvasSize(c);
  const x = c.getContext('2d');
  const redraw = () => { if(SIG.mode === 'type'){ drawTypedSig(); return; } x.clearRect(0, 0, c.width, c.height); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#14215c'; x.lineWidth = 2.4*2; for(const st of SIG.strokes){ x.beginPath(); st.forEach((p, i) => i ? x.lineTo(p[0]*c.width, p[1]*c.height) : x.moveTo(p[0]*c.width, p[1]*c.height)); x.stroke(); } };
  redraw(); $('sigW').classList.toggle('on', SIG.has);
  let cur = null;
  const pt = e => { const b = c.getBoundingClientRect(); return [(e.clientX - b.left)/b.width, (e.clientY - b.top)/b.height]; };
  c.onpointerdown = e => { if(SIG.mode === 'type') return; c.setPointerCapture(e.pointerId); cur = [pt(e)]; SIG.strokes.push(cur); e.preventDefault(); };
  c.onpointermove = e => { if(!cur) return; cur.push(pt(e)); redraw(); e.preventDefault(); };
  c.onpointerup = c.onpointercancel = () => { if(!cur) return; if(cur.length > 2){ SIG.has = sigEnough(); SIG.rev = SIG.has ? PROOF.rev : ''; } cur = null; $('sigW').classList.toggle('on', SIG.has); if(SIG.has){ c.removeAttribute('aria-invalid'); const fe = $('e-sigPad'); if(fe) fe.textContent = ''; } batPreview(); sigState(); };
}
/* „Aspect”: fața și versoul randate realist, fără cote */
let BATREAL = '';
async function batRealView(){
  const im = $('batReal'); if(!im) return;
  if(BATREAL){ im.src = BATREAL; return; }
  const P = CFG.products[S.prod], two = P.kind !== 'folie', objs = {f:sideObjs('f'), b:S.sides === 2 ? sideObjs('b') : []};
  const [a, b] = await Promise.all([renderMock({prod:S.prod, size:S.size, ...curFilm(), view:'f', objs, px:900}), two ? renderMock({prod:S.prod, size:S.size, ...curFilm(), view:'b', objs, px:900}) : null]);
  const W = b ? a.width + b.width + 60 : a.width + 40, H = Math.max(a.height, b ? b.height : 0) + 40, c = cnv(W, H), x = c.getContext('2d');
  x.fillStyle = '#dedfe2'; x.fillRect(0, 0, W, H); x.drawImage(a, 20, 20); if(b){ x.fillStyle = '#9fa9bc'; x.fillRect(a.width + 29, 30, 2, H - 60); x.drawImage(b, a.width + 40, 20); }
  BATREAL = c.toDataURL('image/jpeg', 0.86); im.src = BATREAL;
}
function batSectionHtml(o = {}){
  const P = CFG.products[S.prod], g = geo(), fi = o.fi || [], bi = o.bi || [], two = P.kind !== 'folie', {U} = unitOf(P);
  const inkRow = (id, side) => { const k = inkById(id) || {n:id}; return `<div><i style="background:${inkHex(id)}"></i><span><b>${esc(k.n)}${k.ref ? ` · ${esc(k.ref)}` : ''}</b><small>${side}</small></span></div>`; };
  return `<section class="card cosec" id="coBat" aria-labelledby="coBatT"><div class="ch"><h3 id="coBatT"><span class="stepc"><i>2</i></span>Bun de tipar</h3><span class="badge ${SIG.has && SIG.rev === PROOF.rev ? 'g' : 'y'}" id="batBadge">${SIG.has && SIG.rev === PROOF.rev ? 'Semnat' : 'De aprobat'}</span></div><div class="cb">
    <p class="muted" id="batRev">${esc(proofLabel() || 'Pregătim versiunea de verificat…')}</p>
    <p class="note" id="batSt" role="status" hidden></p>
    <div class="bat">
      <div class="batl"><div class="tabs" role="tablist" aria-label="Ce vezi"><button type="button" role="tab" data-batv="doc" aria-selected="true">${svgI('doc',16)} Document</button><button type="button" role="tab" data-batv="real" aria-selected="false">${svgI('img',16)} Aspect</button></div>
        <button type="button" class="batp" id="batOpen" title="Deschide bunul de tipar pe tot ecranul"><img id="batImg" alt="Bunul de tipar: fața și versoul cu cotele, specificațiile, culorile și semnătura"><img id="batReal" alt="Aspectul ambalajului, față și verso" hidden></button>
        <p class="small">Randarea arată ambalajul pe folie ${esc(filmLabel(curFilm(), S.prod).toLowerCase())}. Pentru poziții, folosește cotele din document; nuanța de referință e cea din paletarul Pantone.</p></div>
      <div class="batr"><div class="batck">
        <h4>Verifică înainte de semnare</h4>
        <div class="row"><span>Comandă</span><b>${ni(S.qty)} ${U}</b></div><div class="row"><span>Dimensiuni</span><b>${esc(niceLabel(g.label))}</b></div>
        <div class="row"><span>Folie</span><b>${esc(matShort(S.mat))} ${esc(filmLabel(curFilm(), S.prod).toLowerCase())} · ${S.thick} µm</b></div>
        <div class="row"><span>Tipar</span><b>${fi.length ? `Față ${fi.length}` : 'Față fără grafică'}${two ? (S.sides === 2 ? ` · verso ${bi.length}` : ' · verso fără tipar') : ''}</b></div>
        <div class="inkl" style="margin-top:8px">${fi.map(id => inkRow(id, 'față')).join('')}${S.sides === 2 ? bi.map(id => inkRow(id, 'verso')).join('') : ''}</div>
        ${(o.ckOk || []).length || (o.ckW || []).length ? `<ul class="reqs" style="margin-top:10px">${(o.ckOk || []).map(x => `<li>${svgI('check',16)}<span>${esc(x.t)}</span></li>`).join('')}${(o.ckW || []).filter(x => x.act !== 'sample').map(x => `<li class="w">${svgI('alert',16)}<span>${esc(x.t)}</span></li>`).join('')}</ul>` : ''}
        ${o.smp ? `<div class="samplew" role="note"><b>Pe ambalaj e modelul de exemplu${o.smp.name ? ` („${esc(o.smp.name)}”)` : ''}.</b> Îl tipărim exact așa doar dacă îl vrei. <a class="lnk" href="#editor" data-ckgo="logo">Pune sigla ta</a><label class="chk"><input type="checkbox" id="cSample" aria-describedby="e-cSample"> <span>Vreau să tipăresc acest model de exemplu, așa cum e.<span class="ferr" id="e-cSample"></span></span></label></div>` : ''}
        <details class="req"><summary>Ce confirm prin semnătură?</summary><div><p class="small">Că ai verificat grafica, textele, culorile, dimensiunile și poziția lor în mm, materialul, grosimea și cantitatea, așa cum apar în acest document. Tipărim exact după el. Dacă se schimbă ceva în proiect, semnătura se anulează și semnezi noua versiune.</p></div></details>
        </div><div class="batsig"><h4>Semnătura ta</h4>
        <div class="sigm" role="group" aria-label="Cum semnezi"><button type="button" data-sigm="draw" aria-pressed="${SIG.mode !== 'type'}">Desenez</button><button type="button" data-sigm="type" aria-pressed="${SIG.mode === 'type'}">Scriu numele</button></div>
        <div class="sigw" id="sigW" ${SIG.mode === 'type' ? 'hidden' : ''}><canvas id="sigPad" tabindex="0" role="img" aria-label="Spațiul pentru semnătură. Desenează cu degetul sau cu mouse-ul, sau alege „Scriu numele”." aria-describedby="e-sigPad"></canvas><span>Semnează aici, cu degetul sau cu mouse-ul</span></div>
        <label class="fl" id="sigTypeW" ${SIG.mode === 'type' ? '' : 'hidden'}>Numele tău complet, ca semnătură<input class="in" id="sigType" autocomplete="name" value="${esc(SIG.typed || '')}" aria-describedby="e-sigPad"></label>
        <span class="ferr" id="e-sigPad"></span>
        <div class="sigb"><button type="button" class="btn sm" id="sigUndo">Anulează ultima linie</button><button type="button" class="btn sm" id="sigClear">Șterge semnătura</button><button type="button" class="btn sm" id="batDl">${svgI('download',16)}Descarcă bunul de tipar și fișa tehnică</button></div>
        <a class="btn" href="#editor" id="batFix">${svgI('chat',18)}Cere modificări</a>
        ${DIST || USER ? `<button type="button" class="btn" id="apprOpen">${svgI('scan',18)}Trimite clientului la aprobare</button>` : ''}
      </div></div></div></div></section>`;
}
function readCerere(){
  const v = id => ($(id)?.value || '').trim(), old = CR.c || {};
  CR.c = {firma:$('cFirma') ? v('cFirma') : old.firma || '', cui:$('cCui') ? v('cCui') : old.cui || '', nume:v('cNume'), tel:v('cTel'), mail:v('cMail'), jud:$('cJud') ? v('cJud') : old.jud || '', oras:$('cOras') ? v('cOras') : old.oras || '', adr:$('cAdr') ? v('cAdr') : old.adr || '', obs:v('cObs'), gdpr:$('cGdpr')?.checked, export:$('cExport')?.checked, bat:SIG.has, terms:$('cTerms')?.checked};
  return CR.c;
}

/* ===================== FACTURA PROFORMĂ (PDF, din datele comenzii de pe server) ===================== */
const SELLER0 = {nume:'Electric SRL', cui:'RO1447920', regcom:'J1991000559395', adresa:'B-dul București nr. 16A, Focșani, jud. Vrancea', banca:'', iban:'', tel:'+40 237 22 10 82', mail:'office@electricsrl.ro', opDays:5};
async function proformaPdf(o){
  const F = Object.assign({}, SELLER0, SELLER || {}), W = 1240, H = 1754, c = cnv(W, H), x = c.getContext('2d'), p = o.price, cl = o.client, P = CFG.products[o.spec.prod] || {n:''};
  const T = (t, px, py, sz, wt = 500, col = '#22262e', al = 'left') => { x.font = `${wt} ${sz}px Archivo, Inter, Arial, sans-serif`; x.fillStyle = col; x.textAlign = al; x.fillText(String(t), px, py); };
  const wrap = (t, px, py, maxW, sz, wt, col, lh) => { x.font = `${wt} ${sz}px Archivo, Inter, Arial, sans-serif`; let line = '', y = py; for(const w of String(t).split(' ')){ if(x.measureText(line + w).width > maxW && line){ T(line.trim(), px, y, sz, wt, col); y += lh; line = ''; } line += w + ' '; } T(line.trim(), px, y, sz, wt, col); return y; };
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#e3262b'; x.fillRect(0, 0, W, 10);
  const lg = await imgOf(IMG.logo); if(lg) x.drawImage(lg, 70, 50, 64*lg.width/lg.height, 64);
  const due = o.payMethod === 'termen' && o.pay && o.pay.due ? 'Scadență: ' + new Date(o.pay.due).toLocaleDateString('ro-RO') : `Valabilă ${F.opDays} zile lucrătoare`;
  T('Factură proformă PF-' + o.n, W - 70, 82, 34, 700, '#22262e', 'right'); T(`Data: ${new Date(o.created).toLocaleDateString('ro-RO')}. ${due}.`, W - 70, 116, 18, 500, '#586070', 'right');
  x.fillStyle = '#d9dce1'; x.fillRect(70, 150, W - 140, 2);
  T('Furnizor', 70, 196, 16, 700, '#586070'); T(F.nume, 70, 226, 22, 700); let y = 254;
  for(const l of [`CUI ${F.cui}, Reg. Com. ${F.regcom}`, F.adresa, `${F.tel}, ${F.mail}`]){ y = wrap(l, 70, y, 500, 17, 500, '#22262e', 24) + 26; }
  T('Cumpărător', 660, 196, 16, 700, '#586070'); T(cl.firma || cl.nume, 660, 226, 22, 700); let y2 = 254;
  for(const l of [cl.cui ? 'CUI ' + cl.cui : '', [cl.adr, cl.oras, cl.jud].filter(Boolean).join(', '), `${cl.nume}, ${cl.tel}, ${cl.mail}`].filter(Boolean)){ y2 = wrap(l, 660, y2, 510, 17, 500, '#22262e', 24) + 26; }
  let ty = Math.max(y, y2) + 30;
  x.fillStyle = '#f3f4f6'; x.fillRect(70, ty, W - 140, 44);
  T('Denumire', 86, ty + 29, 16, 700, '#586070'); T('Cant.', 770, ty + 29, 16, 700, '#586070', 'right'); T('Preț unitar', 960, ty + 29, 16, 700, '#586070', 'right'); T('Valoare', W - 86, ty + 29, 16, 700, '#586070', 'right');
  ty += 44;
  const row = (name, q, pu, val) => { const yy = ty + 32, end = wrap(name, 86, yy, 560, 17, 500, '#22262e', 24); T(q, 770, yy, 17, 600, '#22262e', 'right'); T(pu, 960, yy, 17, 600, '#22262e', 'right'); T(val, W - 86, yy, 17, 700, '#22262e', 'right'); ty = end + 20; x.fillStyle = '#e9ebee'; x.fillRect(70, ty, W - 140, 1); };
  const u = P.unit === 'kg' ? 'kg' : 'buc';
  row(`${P.n} personalizat, ${o.spec.label}, ${(CFG.mats[o.spec.mat] || {}).n || o.spec.mat} ${o.spec.thick} µm (proiect ${o.id})`, `${ni(o.spec.qty)} ${u}`, nf(p.unit, 4), nf(p.net));
  if(p.code) row(`Reducere cod ${p.code} (${p.codeLabel})`, '1', '−' + nf(p.codeDisc), '−' + nf(p.codeDisc));
  if(p.ship > 0) row(`Transport: ${o.delivery.label}`, '1', nf(p.ship), nf(p.ship));
  const base = r2((p.netAfter ?? p.net) + p.ship), vat = p.vat ?? r2(base*p.vatPct/100);
  ty += 30;
  for(const [k, v, big] of [['Total fără TVA', nf(base) + ' lei'], [`TVA ${p.vatPct}%`, nf(vat) + ' lei'], ['Total de plată', nf(p.total) + ' lei', 1]]){ T(k, 960, ty, big ? 22 : 18, big ? 700 : 500, '#22262e', 'right'); T(v, W - 86, ty, big ? 24 : 18, 700, '#22262e', 'right'); ty += big ? 40 : 32; }
  ty += 20; x.fillStyle = '#f3f4f6'; x.fillRect(70, ty, W - 140, 110);
  wrap(`Plata prin ordin de plată către ${F.nume}${F.iban ? `, IBAN ${F.iban}${F.banca ? ', ' + F.banca : ''}` : ''}. Mențiune la plată: PF-${o.n}.${F.iban ? '' : ' IBAN-ul îl primești pe e-mail.'}`, 90, ty + 40, W - 180, 18, 600, '#22262e', 28);
  x.fillStyle = '#d9dce1'; x.fillRect(70, H - 90, W - 140, 2);
  T(`${F.nume} · ${F.adresa} · ${F.tel} · ${F.mail}`, 70, H - 56, 15, 500, '#7a8190');
  await loadScript(JSPDF);
  const doc = new window.jspdf.jsPDF({orientation:'portrait', unit:'mm', format:'a4', compress:true});
  doc.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297);
  doc.setProperties({title:'Factură proformă PF-' + o.n, author:F.nume, subject:'Factură proformă', creator:'Designer de ambalaje Electric'});
  return doc.output('arraybuffer');
}
async function saveFile(buf, fn, type){
  const D = window.claude && typeof window.claude.use === 'function' ? await window.claude.use('downloads').catch(() => null) : null;
  if(D){ try{ await D.save({filename:fn, data:new Blob([buf], {type})}); }catch(x){ if(x && x.code !== 'declined') toast('Fișierul nu se poate salva aici. Deschide designerul în browser ca să-l descarci.'); } return; }
  const u = URL.createObjectURL(new Blob([buf], {type})), a = document.createElement('a'); a.href = u; a.download = fn; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000);
}

/* ===================== CONTUL DE DISTRIBUITOR ===================== */
const firmInitials = t => String(t || '').replace(/\b(S\.?R\.?L\.?|SRL|SA|PFA|II)\b/gi, '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || 'E';
function renderDist(){
  const db = $('distBtn'); if(!db) return;
  const on = !!(DIST || USER), nm = DIST ? DIST.firma : USER ? (USER.name || USER.email) : '';
  db.classList.toggle('on', on);
  db.innerHTML = on ? `<span class="av" aria-hidden="true">${esc(firmInitials(nm))}</span><span class="hbl">${esc(nm)}</span>` : `<span class="av" aria-hidden="true">${svgI('user',18)}</span><span class="hbl">Cont</span>`;
  db.setAttribute('aria-label', on ? `Contul tău: ${nm}` : 'Intră în cont (distribuitori și echipa Electric)');
  const cb = $('cliBtn'); if(cb) cb.hidden = !(DIST || USER);
  updProjBtn();
}
/* „Proiectele mele” există doar cu cont (distribuitori și echipa Electric). Fără cont nu se adună proiecte: apare doar
   „Comenzile mele”, după ce clientul a plasat o comandă din acest browser. */
let PLIST = null;
function updProjBtn(list){
  if(list) PLIST = list;
  const acct = !!(DIST || USER), L = PLIST || [], ord = L.filter(p => p.order), b = $('projBtn'); if(!b) return;
  b.hidden = !acct && !ord.length;
  const l = b.querySelector('.hbl'); if(l) l.textContent = acct ? 'Proiectele mele' : 'Comenzile mele';
  $('projN').textContent = acct ? L.length : ord.length;
  $('needN').textContent = L.filter(p => p.order ? ['oferta','acceptata'].includes(p.order.status) : acct).length;
  const rs = $('stResume'); if(rs) rs.hidden = !acct;
}
const refreshProjN = () => DB.listProjects().then(updProjBtn).catch(() => {});
function distDialog(){
  if(USER && !DIST) return openDlg('Contul tău', `<div style="max-width:520px"><p><b>${esc(USER.name || USER.email)}</b>, ${esc(USER.roleN || '')}</p><p class="muted" style="margin-top:4px">${esc(USER.org || '')} · ${esc(USER.email)}</p>
    <div class="r2" style="margin-top:14px"><a class="btn" href="#clienti" onclick="document.getElementById('dlg').close()">${svgI('users',18)}Clienții mei</a><button type="button" class="btn" id="distOut">Ieși din cont</button></div></div>`, 'narrow');
  if(DIST) return openDlg('Contul de distribuitor', `<div style="max-width:520px"><p><b>${esc(DIST.firma)}</b>${DIST.cui ? `, CUI ${esc(DIST.cui)}` : ''}</p><p class="muted" style="margin-top:4px">${esc(DIST.nume || '')} ${esc(DIST.email)}</p>
    <div class="row" style="margin-top:10px"><span>Prețul tău</span><b>${DIST.disc ? `−${nf(DIST.disc, DIST.disc % 1 ? 1 : 0)}% față de prețul public` : DIST.own ? 'prețuri convenite' : 'preț public'}</b></div>
    <div class="row"><span>Plata</span><b>${esc((DIST.pay || []).map(m => m === 'termen' ? `la ${DIST.termDays} zile` : m === 'op' ? 'OP în avans' : 'card').join(', '))}</b></div>
    ${DIST.limit > 0 ? `<div class="row"><span>Plafon de credit</span><b>${nf(DIST.limit)} lei, din care ai de plătit ${nf(DIST.open)} lei</b></div>` : ''}
    <div class="r2" style="margin-top:14px"><button type="button" class="btn" id="distOut">Ieși din cont</button></div></div>`);
  openDlg('Intră în cont', `<form id="distF" style="max-width:420px;display:grid;gap:10px" novalidate><p class="muted">Pentru distribuitori și echipa de vânzări Electric: vezi prețurile și plata convenite, clienții tăi și aprobările lor. Contul îl primești de la Electric SRL.</p>
    <label class="fl">E-mail<input class="in" type="email" id="dMail" autocomplete="username" required></label><label class="fl">Parola<input class="in" type="password" id="dPass" autocomplete="current-password" required></label>
    <p class="err" id="dErr" role="alert"></p><button type="submit" class="btn r">Intră în cont</button>
    ${API ? '<p class="small">Nu ai cont? Scrie-ne la <a href="mailto:office@electricsrl.ro">office@electricsrl.ro</a> sau sună la +40 237 22 10 82.</p>' : `<p class="small">Demonstrație: contul de probă e <b>${DEMO.dist.email}</b>, parola <b>${DEMO.dist.pass}</b>. Pe site, conturile le creezi din administrare.</p>`}</form>`);
  setTimeout(() => $('dMail') && $('dMail').focus(), 50);
}

/* ===================== OFERTA, PLATA, COMANDA ===================== */
const STAT = {oferta:['Așteaptă plata','y'], platita:['Plată confirmată','g'], verificare:['Verificarea graficii','y'], clisee:['Clișee comandate','b'], productie:['În producție','b'], expediata:['Expediată','b'], livrata:['Livrată','g'], anulata:['Anulată','r'], lucru:['În lucru','n'], acceptata:['Înregistrată, plată prin OP','y'], expirata:['Neplătită, prețul a expirat','r']};
function orderSpecRows(o){
  const sp = o.spec, P = CFG.products[sp.prod] || {}, F0 = CFG.products[sp.prod] ? filmFor(Object.assign({prod:sp.prod}, sp, {film:sp.film === 'albnegru' ? 'alb' : sp.film, filmIn:sp.film === 'albnegru' ? 'negru' : sp.filmIn})) : {hex:'#fff'};
  const film = {hex:F0.coex ? `linear-gradient(135deg,${F0.rhex} 0 50%,${F0.inHex} 50%)` : (sp.film === 'custom' && sp.filmHex ? sp.filmHex : F0.hex), n:CFG.products[sp.prod] ? filmLabel(sp, sp.prod) : sp.film};
  return [['Produs', P.n], ['Dimensiune', sp.label], ['Material', `${(CFG.mats[sp.mat]||{}).n || sp.mat}, ${sp.thick} µm`], ['Culoare', `<span class="dot" style="background:${film.hex};margin-right:6px"></span>${esc(film.n)}`, 1], ['Imprimare', `<span class="dots">${(sp.inks||[]).map(h => `<span class="dot" style="background:${h}"></span>`).join('')}</span>${esc(sp.imp)}`, 1], ['Cantitate', `${ni(sp.qty)} ${P.unit === 'kg' ? 'kg' : 'bucăți'}`]]
    .map(([a,b,raw]) => `<div class="row"><span>${a}</span><b>${raw ? b : esc(b)}</b></div>`).join('');
}
function priceRows(o){
  const p = o.price, u = (CFG.products[o.spec.prod]||{}).unit === 'kg' ? 'kg' : 'bucată';
  return `<div class="row"><span>Cantitate</span><b>${ni(o.spec.qty)} ${u === 'kg' ? 'kg' : 'bucăți'}</b></div>
  <div class="row"><span>Preț pe ${u}, fără TVA</span><b>${nf(p.unit, u === 'kg' ? 2 : 4)} lei</b></div>
  <div class="row"><span>Produse, fără TVA</span><b>${nf(p.net)} lei</b></div>
  ${p.disc ? `<div class="row"><span>Reducere Bags to Door</span><b>−${p.disc}%, inclusă</b></div>` : ''}
  ${p.distDisc ? `<div class="row"><span>Preț de distribuitor</span><b>−${nf(p.distDisc, 0)}%, inclus</b></div>` : ''}
  ${p.code ? `<div class="row"><span>Cod ${esc(p.code)}, ${esc(p.codeLabel)}</span><b>−${nf(p.codeDisc)} lei</b></div>` : ''}
  <div class="row"><span>Transport, fără TVA</span><b>${p.ship ? nf(p.ship)+' lei' : 'gratuit'}</b></div>
  <div class="row"><span>TVA ${p.vatPct}%</span><b>${nf(p.vat ?? r2(((p.netAfter ?? p.net) + p.ship)*p.vatPct/100))} lei</b></div>
  <div class="row" style="border-top:1px solid var(--rule);margin-top:6px;padding-top:12px"><span style="font-size:17px;color:var(--ink);font-weight:700">Total cu TVA</span><b class="big">${nf(p.total)} lei</b></div>`;
}
function renderOferta(o){
  const paid = !['oferta','expirata'].includes(o.status), expired = o.status === 'expirata' || (o.status === 'oferta' && o.validUntil < Date.now());
  const card = CFG.payProvider === 'stripe' || CFG.payProvider === 'btpay' || !DB.remote, ok = !!o.consent;
  $('ofTitle').textContent = `Comanda ${o.id}`;
  $('ofSub').textContent = `${o.name} · ${paid ? 'înregistrată' : expired ? 'neplătită, prețul a expirat' : `neplătită încă · prețul e garantat până la ${new Date(o.validUntil).toLocaleDateString('ro-RO')}`}`;
  $('ofLeft').innerHTML = `<div class="cb"><div class="note ${expired ? '' : 'y'}" style="margin-bottom:12px"><span><b>${paid ? 'Comanda e în lucru' : expired ? 'Prețul nu mai este valabil' : 'Plata nu a fost finalizată'}</b><br>${paid ? 'Vezi pașii comenzii.' : expired ? `Prețurile materiilor prime se schimbă, așa că prețul calculat e garantat ${CFG.offerDays} zile. Deschide proiectul și cumpără din nou: se recalculează pe loc.` : 'Comanda e înregistrată cu prețul calculat automat. Termină plata ca să intre în producție.'}</span></div>
    <div class="grid2" style="grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr)"><div class="ptop" style="border:0;padding:0"><div class="thumb" style="width:100%;height:280px;background:${(CFG.products[o.spec.prod]||{}).bg}"><img src="${o.thumb}" alt=""></div></div><div><h3 style="font-size:22px;margin-bottom:6px">${esc(o.name)}</h3>${orderSpecRows(o)}</div></div>
    <h3 style="font-size:19px;margin:14px 0 6px">Livrare</h3>
    <div class="row"><span>Destinație</span><b>${esc(o.delivery.method === 'ridicare' ? 'Ridicare din fabrică, Focșani' : `${o.client.oras}, ${o.client.jud}`)}</b></div>
    <div class="row"><span>Mod</span><b>${esc(o.delivery.label)}</b></div>
    <div class="row"><span>Termen estimat</span><b>${esc(CFG.lead)}</b></div></div>`;
  $('ofRight').innerHTML = `<div class="ch"><h3>De plată</h3></div><div class="cb">${priceRows(o)}
    ${paid ? `<a class="btn r" style="width:100%;justify-content:center;margin-top:12px" href="#comanda-${o.n}">Vezi comanda</a>` : expired ? `<button type="button" class="cta" style="width:100%;justify-content:center;margin-top:12px" id="ofEdit" data-pid="${esc(o.projectId)}">Deschide proiectul și cumpără din nou</button>` : `
    ${ok ? '' : `<label class="chk"><input type="checkbox" id="ofOk"> <span>Am verificat grafica și datele comenzii și aprob bunul de tipar.</span></label>
    <label class="chk"><input type="checkbox" id="ofTerms"> <span>Am citit <a href="https://electricsrl.ro/termeni-si-conditii" style="color:var(--red);font-weight:700">Termenii și condițiile</a>. Produsele personalizate nu se pot returna în baza dreptului de retragere.</span></label>`}
    <p class="err" id="ofErr"></p>
    <button type="button" class="cta payb" id="ofPay" data-n="${o.n}">${card ? svgI('lock',18) + 'Plătește ' + nf(o.price.total) + ' lei' : 'Confirmă comanda · ' + nf(o.price.total) + ' lei'}</button>
    <button type="button" class="obtn" style="width:100%;justify-content:center;margin-top:8px" id="ofEdit" data-pid="${esc(o.projectId)}">Modifică proiectul</button>`}
    <div class="row" style="margin-top:10px"><span>Ai nevoie de ajutor?</span><b><a href="tel:+40237221082" style="color:var(--red)">+40 237 22 10 82</a></b></div></div>`;
}
function renderPlataDemo(o){
  $('plSub').textContent = `Comanda ${o.id} · ${o.client.firma || o.client.nume} · Demonstrație, fără tranzacție reală.`;
  $('plBack').href = `#oferta-${o.n}`;
  $('plLeft').innerHTML = `<div class="ch"><h3>Plata cu cardul</h3><span class="badge n">Demonstrație</span></div><div class="cb">
    <div class="note" style="margin-bottom:12px">${svgI('lock', 18)}<span>Pe site, la acest pas clientul ajunge pe pagina securizată a ${CFG.payProvider === 'btpay' ? 'Băncii Transilvania (BT iPay)' : 'Stripe'}, unde introduce datele cardului. Noi nu vedem și nu păstrăm datele cardului.</span></div>
    <p>În această demonstrație nu există o plată reală. Apasă mai jos ca să vezi ce urmează după ce banca confirmă plata.</p>
    <button type="button" class="cta" id="plDemo" data-n="${o.n}">Simulează plata reușită</button>
    <h4 style="margin:18px 0 8px">Ce se întâmplă automat după plată</h4>
    <div class="flowg">${[['#e6f6ec','#1f8f4e','check','Confirmare','Banca trimite confirmarea, iar comanda trece în producție.'],['#fff1dc','#b35c00','print','Clișee','Fișierele separate pe culori pleacă la furnizorul de clișee.'],['#ece2ff','#6f3fd1','doc','Factură','Primești factura și confirmarea pe e-mail.'],['#e0f0ff','#1d5fbf','truck','Livrare','AWB FAN Courier sau transport pe palet, cu urmărire.']].map(([bg,c,i,t,d]) => `<div style="background:${bg}"><b style="color:${c};display:flex;align-items:center;gap:6px">${svgI(i, 16)}${t}</b><span>${d}</span></div>`).join('')}</div></div>`;
  $('plRight').innerHTML = `<div class="ch"><h3>Rezumatul comenzii</h3></div><div class="cb"><div class="ptop"><div class="thumb" style="background:${(CFG.products[o.spec.prod]||{}).bg}"><img src="${o.thumb}" alt=""></div><div><h3>${esc(o.name)}</h3><p>${esc((CFG.products[o.spec.prod]||{}).n)}</p><p>${esc(o.spec.label)} · ${o.spec.thick} µm</p><p class="small">Proiect ${esc(o.id)}</p></div></div>${priceRows(o)}</div>`;
}

function renderComanda(o){
  const st = o.status, order = ['platita','verificare','clisee','productie','expediata','livrata'], idx = order.indexOf(st), pm = o.payMethod || (o.pay && o.pay.provider === 'op' ? 'op' : 'card');
  $('coTitle').textContent = `Comanda ${o.id}`;
  $('coSub').textContent = `${o.name}, ${ni(o.spec.qty)} ${(CFG.products[o.spec.prod]||{}).unit === 'kg' ? 'kg' : 'bucăți'}`;
  if(st === 'oferta' || st === 'expirata'){ location.hash = `#oferta-${o.n}`; return; }
  const waitOp = st === 'acceptata', term = pm === 'termen', termPaid = term && o.pay && o.pay.paidAt;
  const steps = [
    ['platita', waitOp ? 'Plata' : term ? 'Plata la termen' : 'Plată confirmată', waitOp ? `Așteptăm ${nf(o.price.total)} lei prin ordin de plată, pe baza facturii proforme PF-${o.n}.` : term ? (termPaid ? 'Plata a fost încasată.' : `${nf(o.price.total)} lei, de plătit până la ${new Date(o.pay.due).toLocaleDateString('ro-RO')}.`) : `${nf(o.price.total)} lei, achitați integral ${pm === 'op' ? 'prin ordin de plată' : 'cu cardul'}.`],
    ['verificare', 'Verificarea graficii', 'Echipa Electric SRL verifică fișierele pentru tipar.'],
    ['clisee', 'Clișeele de tipar', (() => { const ps = o.plates_state || {}; return ({coada:'Trimitem fișierele pentru clișee la furnizor.', trimitere:'Trimitem fișierele pentru clișee la furnizor.', transmisa:'Comanda de clișee a fost transmisă furnizorului. Așteptăm confirmarea lui.', confirmata:'Furnizorul a confirmat comanda de clișee.', intarziere:'Plata este confirmată. Reîncercăm trimiterea comenzii de clișee; nu trebuie să faci nimic.', incert:'Plata este confirmată. Verificăm cu furnizorul primirea comenzii de clișee.', blocata:'Plata este confirmată. Pregătim comanda de clișee; te anunțăm dacă e nevoie de ceva.'})[ps.s] || 'Clișeele pleacă automat după confirmarea plății, câte unul pe culoare și față.'; })()],
    ['productie', 'Producție', 'Tipărim și confecționăm ambalajele în fabrica din Focșani.'],
    ['expediata', 'Livrare', o.awb ? `Expediat cu FAN Courier, AWB ${o.awb}.` : o.delivery.method === 'ridicare' ? 'Te anunțăm când comanda e gata de ridicare.' : 'Îți trimitem detaliile transportului pe e-mail.']
  ];
  const head = st === 'anulata' ? 'Comanda a fost anulată' : waitOp ? 'Comanda a fost înregistrată' : term ? 'Comanda a fost înregistrată, cu plata la termen' : 'Plata a fost confirmată';
  const sub = st === 'anulata' ? 'Pentru detalii, sună-ne la +40 237 22 10 82.' : waitOp ? `Descarcă factura proformă și plătește prin ordin de plată, cu mențiunea PF-${o.n}. Când primim banii, comanda intră automat în lucru.` : term ? `Plata se face prin ordin de plată până la ${new Date(o.pay.due).toLocaleDateString('ro-RO')}.` : (DB.remote ? `Am trimis confirmarea la ${esc(o.client.mail)}.` : 'Varianta de probă: nu s-a trimis niciun e-mail.') + ' Poți urmări comanda în „Proiectele mele”.';
  $('coBody').innerHTML = `<div class="card banner" style="margin-bottom:14px"><span class="okc"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m5 12 5 5 9-10"/></svg></span><div style="flex:1"><h2>${head}</h2><p class="muted" style="margin:4px 0 0;font-size:14px">${sub}</p></div>${pm !== 'card' ? `<button type="button" class="btn r" id="pfDl" data-n="${o.n}">${svgI('doc',18)}Factura proformă PF-${o.n}</button>` : ''}<a class="btn" href="#proiecte">Proiectele mele</a></div>
  <div class="grid2"><div class="card"><div class="ch"><h3>Starea comenzii</h3></div><div class="cb"><ol class="tl">${steps.map(([k,t,d], i) => { const di = order.indexOf(k); const cls = waitOp ? (i === 0 ? 'now' : '') : term && i === 0 ? (termPaid ? 'done' : 'now') : di < idx || (di === idx && (k === 'platita' || k === 'livrata')) ? 'done' : di === idx ? 'now' : ''; return `<li class="${cls}"><span class="ic">${cls === 'done' ? svgI('check',16) : i+1}</span><div><h4>${t}</h4><p>${esc(d)}</p></div>${cls === 'now' ? '<span class="badge b">În lucru</span>' : ''}</li>`; }).join('')}</ol></div></div>
  <div class="card"><div class="ch"><h3>Rezumatul comenzii</h3></div><div class="cb"><div class="ptop" style="border:0"><div class="thumb" style="width:100%;height:220px"><img src="${o.thumb}" alt=""></div></div>
    <div class="row"><span>Proiect</span><b>${esc(o.name)}</b></div><div class="row"><span>Dimensiune și grosime</span><b>${esc(o.spec.label)}, ${o.spec.thick} µm</b></div><div class="row"><span>Livrare</span><b>${esc(o.delivery.method === 'ridicare' ? 'Ridicare din fabrică' : `${o.client.oras}, ${o.client.jud}`)}</b></div>${o.awb ? `<div class="row"><span>AWB FAN Courier</span><b><a href="https://www.fancourier.ro/awb-tracking/?tracking=${encodeURIComponent(o.awb)}" style="color:var(--cy)">${esc(o.awb)}</a></b></div>` : ''}
    ${priceRows(o)}</div></div></div>`;
  if(tolTxt()) $('coBody').insertAdjacentHTML('beforeend', `<p class="muted tolp">${esc(tolTxt())}</p>`);
}
/* ===================== PROIECTELE MELE ===================== */
let PF = 'toate', PQ = '', PSORT = 'recent';
async function renderProiecte(){
  let list = [];
  try{ list = await DB.listProjects(); }catch(e){ $('prBody').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  updProjBtn(list);
  if(!(DIST || USER)) list = list.filter(p => p.order);                              // fără cont: doar comenzile
  const grp = p => p.order ? (['oferta','expirata'].includes(p.order.status) ? 'oferte' : 'comenzi') : 'lucru';
  const cnt = {toate:list.length, lucru:list.filter(p => grp(p) === 'lucru').length, oferte:list.filter(p => grp(p) === 'oferte').length, comenzi:list.filter(p => grp(p) === 'comenzi').length};
  let vis = list.filter(p => PF === 'toate' || grp(p) === PF).filter(p => !PQ || (p.name + ' ' + p.id).toLowerCase().includes(PQ.toLowerCase()));
  vis.sort((a,b) => PSORT === 'nume' ? a.name.localeCompare(b.name) : b.updated - a.updated);
  const when = t => { const d = new Date(t), n = new Date(); const hm = d.toLocaleTimeString('ro-RO',{hour:'2-digit',minute:'2-digit'}); if(d.toDateString() === n.toDateString()) return 'Azi, ' + hm; const y = new Date(n - 864e5); if(d.toDateString() === y.toDateString()) return 'Ieri, ' + hm; return d.toLocaleDateString('ro-RO',{day:'numeric',month:'short'}) + ', ' + hm; };
  const st = p => { const s = p.order ? STAT[p.order.status] : STAT.lucru; return `<span class="badge ${s[1]}">${s[0]}</span>`; };
  const act = p => p.order ? (['oferta','expirata'].includes(p.order.status) ? `<a class="cta" href="#oferta-${p.order.n}" style="justify-content:center">${p.order.status === 'expirata' ? 'Cumpără din nou' : 'Plătește'}</a>` : `<a class="btn r" href="#comanda-${p.order.n}" style="justify-content:center">Vezi comanda</a>`) : `<button type="button" class="btn r" data-open="${esc(p.id)}" style="justify-content:center">Editează</button>`;
  $('prBody').innerHTML = `<div class="fbar">${[['toate','Toate'],['lucru','În lucru'],['oferte','De plătit'],['comenzi','Comenzi']].map(([k,n]) => `<button type="button" class="f" data-pf="${k}" aria-pressed="${PF===k}">${n} <i>${cnt[k]}</i></button>`).join('')}<span class="sp"></span><input class="in" id="pq" type="search" aria-label="Caută în proiectele tale" placeholder="Caută în proiectele tale" value="${esc(PQ)}" style="max-width:300px;border-radius:999px"><select class="sel" id="psort" aria-label="Ordinea proiectelor" style="max-width:190px;border-radius:999px"><option value="recent" ${PSORT==='recent'?'selected':''}>Cele mai recente</option><option value="nume" ${PSORT==='nume'?'selected':''}>După nume</option></select></div>
  ${vis.length ? `<div class="jgrid">${vis.map(p => { const P = CFG.products[p.prod] || {}; return `<div class="jc"><div class="art"><img class="b" src="${p.thumb || ''}" alt=""><button type="button" class="menu" data-pmenu="${esc(p.id)}" aria-label="Mai multe">⋯</button></div><div class="bd"><div class="t"><h3>${esc(p.name)}</h3><span class="code">${esc(p.id)}</span></div><div class="m"><span>${esc(p.label || '')} · ${ni(p.qty)} ${P.unit === 'kg' ? 'kg' : 'buc.'}</span></div><div class="m">${st(p)}<span>${when(p.updated)}</span></div><div class="acts"><button type="button" class="obtn" data-dup="${esc(p.id)}" style="justify-content:center">Duplică</button>${act(p)}</div></div></div>`; }).join('')}</div>` : `<div class="card cb">Nu ai încă proiecte aici. <a class="lnk" href="#alege">Creează unul</a>.</div>`}
  <div class="card act"><div class="ch"><h3>Activitate recentă</h3></div><div class="cb">${list.slice().sort((a,b) => b.updated - a.updated).slice(0,3).map(p => `<div class="it"><span class="i" style="background:${(CFG.products[p.prod]||{}).bg}">${svgI(p.order ? 'bag' : 'doc', 18)}</span><div><b>${esc(p.name)}</b><div class="muted">${p.order ? STAT[p.order.status][0] : 'Design salvat'}</div></div></div>`).join('') || '<span class="muted">Nimic încă.</span>'}</div></div>
  ${DB.remote ? `<div class="card cb" style="margin-top:14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>Lucrezi și pe alt dispozitiv?</b><span class="muted">Îți trimitem pe e-mail linkul către proiectele tale.</span><input class="in" id="mlMail" type="email" placeholder="adresa ta de e-mail" style="max-width:280px"><button type="button" class="btn k" id="mlSend">Trimite linkul</button></div>` : ''}`;

}


/* ===================== CLIENȚI ȘI PORTOFOLII (distribuitori, vânzările Electric) ===================== */
let CLSEL = 0, CLQ = '', CLNEXT = 0; const CLNM = {};
/* clientul proiectului deschis, lângă numele proiectului (doar în cont) */
function clChip(){
  const el = $('clChip'); if(!el) return; const id = CUR && CUR.clientId, n = id && CLNM[id];
  el.hidden = !n;
  if(n){ el.innerHTML = `${svgI('users',16)}<span>${esc(n)}</span>`; el.setAttribute('aria-label', `Proiect pentru ${n}. Deschide pagina clientului`); el.title = `Proiect pentru ${n}`; }
  if(id && !(id in CLNM) && (USER || DIST)){ CLNM[id] = ''; DB.clients('').then(r => { (r.clients || []).forEach(c => { CLNM[c.id] = c.name; }); clChip(); }).catch(() => {}); }
}
const APS = {activ:['De aprobat', 'y'], aprobat:['Aprobat', 'g'], respins:['Modificări cerute', 'r'], retras:['Retras, versiune nouă', 'n'], expirat:['Legătura a expirat', 'n']};
async function renderClienti(){
  const b = $('clBody'), me = USER;
  if(!USER && !DIST){ $('clT').textContent = 'Clienți'; $('clSub').textContent = 'Pentru distribuitori și echipa de vânzări Electric'; $('clRole').innerHTML = '';
    b.innerHTML = `<div class="card cb" style="max-width:640px"><p>Intră în cont ca să-ți vezi clienții, proiectele lor și aprobările trimise.</p><button type="button" class="btn blue" data-dist="1" style="margin-top:12px">${svgI('user',18)}Intră în cont</button></div>`; return; }
  $('clT').textContent = (me && me.org) || (DIST && DIST.firma) || 'Clienți'; $('clSub').textContent = 'Clienți și proiecte';
  $('clRole').innerHTML = `<span class="badge b">${svgI(me && me.kind === 'electric' ? 'factory' : 'users', 16)}${esc(me && me.kind === 'electric' ? 'Electric · ' + (me.roleN || '') : 'Distribuitor · ' + ((me && me.roleN) || 'Administrator'))}</span>`;
  b.innerHTML = '<p class="muted" role="status">Se încarcă clienții…</p>';
  let r; try{ r = await DB.clients(CLQ); }catch(e){ b.innerHTML = `<div class="note r" role="alert">${svgI('alert',18)}<span>Nu am putut încărca clienții (${esc(e.message)}). <button type="button" class="lnk" id="clRetry">Reîncearcă</button></span></div>`; return; }
  const L = r.clients || []; L.forEach(c => { CLNM[c.id] = c.name; }); if(!L.some(c => c.id === CLSEL)) CLSEL = L[0] ? L[0].id : 0;
  const band = DIST ? `<div class="clband"><b>${(DIST.pay || []).includes('termen') ? `Plată la ${DIST.termDays} zile` : 'Plată în avans'}</b>${DIST.limit > 0 ? `<span>Disponibil ${nf(Math.max(0, DIST.limit - DIST.open))} din ${nf(DIST.limit)} lei</span>` : ''}<span>${DIST.disc ? `Prețul tău: −${nf(DIST.disc, DIST.disc % 1 ? 1 : 0)}% față de prețul public` : DIST.own ? 'Preț contractual' : 'Preț public'}</span></div>` : '';
  b.innerHTML = `${band}<div class="clgrid"><div class="card cllist"><div class="ch"><h3>Clienți</h3><button type="button" class="tb" id="clAdd" aria-label="Adaugă un client">${svgI('plus',20)}</button></div><div class="cb">
    <label class="sr" for="clQ">Caută un client</label><input class="in" id="clQ" type="search" placeholder="Caută după nume, contact sau CUI" value="${esc(CLQ)}">
    <div class="cll" role="listbox" aria-label="Clienții">${L.length ? L.map(c => `<button type="button" class="clr" role="option" data-cl="${c.id}" aria-selected="${c.id === CLSEL}"><span class="av" aria-hidden="true">${esc(firmInitials(c.name))}</span><span><b>${esc(c.name)}</b><small>${c.projects} ${c.projects === 1 ? 'proiect' : 'proiecte'}${c.pending ? ` · ${c.pending} de aprobat` : ''}</small></span>${svgI('chev',18)}</button>`).join('') : `<p class="muted">${CLQ ? 'Niciun client nu se potrivește căutării.' : 'Încă nu ai clienți. Adaugă primul client cu butonul +.'}</p>`}</div></div></div>
    <div class="card cldet" id="clDet">${CLSEL ? '<div class="cb muted" role="status">Se încarcă…</div>' : '<div class="cb muted">Alege un client din listă sau adaugă unul nou.</div>'}</div></div>`;
  if(CLSEL) renderClient(CLSEL, r.team || []);
}
async function renderClient(id, team){
  const el = $('clDet'); if(!el) return;
  let r; try{ r = await DB.client(id); }catch(e){ el.innerHTML = `<div class="cb"><div class="note r" role="alert">${svgI('alert',18)}<span>${esc(e.message)}</span></div></div>`; return; }
  const c = r.client, me = USER, admin = me && me.kind === 'electric' && me.role === 'admin';
  const act = p => { const a = p.approval, o = p.order;
    if(o) return [STAT[o.status] ? STAT[o.status] : [o.status, 'n'], `<button type="button" class="btn sm" data-clrep="${p.id}">${svgI('refresh',16)}Repetă</button>`];
    if(a && a.status === 'aprobat') return [[`Aprobat${a.by ? ' de ' + a.by : ''}`, 'g'], `<button type="button" class="btn sm blue" data-clopen="${p.id}" data-go2="cerere">Comandă</button>`];
    if(a && a.status === 'activ') return [APS.activ, `<button type="button" class="btn sm" data-clappr="${p.id}">Trimite din nou</button>`];
    if(a && a.status === 'respins') return [APS.respins, `<button type="button" class="btn sm" data-clopen="${p.id}">Continuă</button>`];
    return [['În lucru', 'b'], `<button type="button" class="btn sm" data-clappr="${p.id}">Trimite la aprobare</button>`]; };
  el.innerHTML = `<div class="ch"><h3>${esc(c.name)}</h3><button type="button" class="btn blue" data-clnew="${c.id}">${svgI('plus',18)}Proiect nou</button></div><div class="cb">
    <p class="muted">${[c.contact && 'Contact ' + esc(c.contact), c.email && esc(c.email), c.tel && esc(c.tel), c.cui && 'CUI ' + esc(c.cui)].filter(Boolean).join(' · ') || 'Fără date de contact'} <button type="button" class="lnk" data-cledit="${c.id}">Editează</button></p>
    ${admin ? `<div class="r2 clown"><label class="fl" style="flex:1">Responsabil<select class="sel" id="clOwner" data-cl="${c.id}">${(team || []).map(u => `<option value="${u.id}" ${u.id === c.owner ? 'selected' : ''}>${esc(u.name || u.email)}</option>`).join('')}</select></label><button type="button" class="btn sm" id="clOwnerGo">Mută portofoliul</button></div>` : c.ownerN ? `<p class="small">Responsabil: ${esc(c.ownerN)}</p>` : ''}
    <div class="clps">${r.projects.length ? r.projects.map(p => { const [st, btn] = act(p); return `<div class="clp"><span class="thumb sm">${p.thumb ? `<img src="${p.thumb}" alt="">` : ''}</span><span class="t"><b>${esc(p.name)}</b><small>${esc(niceLabel(p.label || ''))} · ${ni(p.qty)} buc.</small></span><span class="badge ${st[1]}">${esc(st[0])}</span><span class="a"><button type="button" class="btn sm ghost" data-clopen="${p.id}" aria-label="Deschide ${esc(p.name)}">${svgI('edit',16)}</button>${btn}</span></div>`; }).join('') : '<p class="muted">Clientul nu are încă proiecte. Apasă „Proiect nou”.</p>'}</div>
    <div class="clinfo"><div>${svgI('scan',20)}<span><b>Aprobare externă</b><small>Clientul primește o legătură doar pentru bunul de tipar: fără prețul tău, adaos, plafon sau alte proiecte.</small></span></div>${DIST ? `<div>${svgI('clock',20)}<span><b>${(DIST.pay || []).includes('termen') ? 'Plată la termen' : 'Plată în avans'}</b><small>Comanda se face din contul distribuitorului, cu prețul și plata convenite.</small></span></div>` : ''}</div>
    ${r.events && r.events.length ? `<details class="req"><summary>Istoric</summary><ul>${r.events.slice(0, 12).map(e => `<li>${new Date(e.at).toLocaleString('ro-RO')}: ${esc(({client_creat:'client adăugat', client_editat:'date modificate', responsabil_mutat:'portofoliu mutat'})[e.action] || e.action)}${e.data && e.data.laN ? ` la ${esc(e.data.laN)}` : ''}${e.who ? ` · ${esc(e.who)}` : ''}</li>`).join('')}</ul></details>` : ''}
  </div>`;
}
function clientDialog(c){
  c = c || {};
  openDlg(c.id ? 'Datele clientului' : 'Client nou', `<form id="clF" class="vq" novalidate><input type="hidden" id="kId" value="${c.id || ''}"><div class="fgrid">
    <label class="full">Numele clientului<input class="in" id="kName" value="${esc(c.name || '')}" required aria-describedby="kErr"></label><label>CUI<input class="in" id="kCui" value="${esc(c.cui || '')}"></label><label>Persoana de contact<input class="in" id="kContact" value="${esc(c.contact || '')}"></label>
    <label>E-mail<input class="in" id="kMail" type="email" value="${esc(c.email || '')}"></label><label>Telefon<input class="in" id="kTel" type="tel" value="${esc(c.tel || '')}"></label><label class="full">Adresa<input class="in" id="kAdr" value="${esc(c.adr || '')}"></label>
    <label class="full">Note interne (nu apar nicăieri la client)<textarea class="in" id="kNotes" rows="3">${esc(c.notes || '')}</textarea></label></div>
    <p class="err" id="kErr" role="alert"></p><button type="submit" class="btn blue">${c.id ? 'Salvează' : 'Adaugă clientul'}</button></form>`, 'narrow');
  setTimeout(() => $('kName') && $('kName').focus(), 50);
}
/* trimiterea la aprobare: legătură individuală pentru revizia curentă a bunului de tipar */
async function apprDialog(){
  if(!PROOF.id){ await ensureProof(true); }
  if(!PROOF.id){ toast(PROOF.err || 'Bunul de tipar nu e gata încă. Încearcă din nou.'); return; }
  openDlg('Trimite clientului la aprobare', `<form id="apF" class="vq" novalidate><p class="muted">Clientul primește o legătură doar pentru ${esc(proofLabel())}: vede bunul de tipar și datele tehnice, poate comenta pe fiecare față și element, apoi aprobă sau cere modificări. Nu vede prețul tău, adaosul, plafonul, notele sau alte proiecte. Dacă schimbi proiectul, legătura se retrage singură.</p>
    <div class="fgrid"><label>Numele persoanei<input class="in" id="aName" autocomplete="off"></label><label>E-mail<input class="in" id="aMail" type="email" autocomplete="off"></label>
    <label>Valabilă<select class="sel" id="aDays"><option value="3">3 zile</option><option value="7" selected>7 zile</option><option value="14">14 zile</option><option value="30">30 de zile</option></select></label>
    ${API ? `<label class="chk" style="align-self:end"><input type="checkbox" id="aSend"> <span>Trimite legătura și pe e-mail</span></label>` : '<span></span>'}
    <label class="full">Mesaj pentru client<textarea class="in" id="aMsg" rows="2" placeholder="De exemplu: verifică te rog numărul de telefon de pe verso"></textarea></label></div>
    <p class="err" id="aErr" role="alert"></p><button type="submit" class="btn blue">${svgI('scan',18)}Creează legătura</button></form>`, 'narrow');
}
async function apprSubmit(form){
  const b = form.querySelector('button[type=submit]'); b.disabled = true; $('aErr').textContent = '';
  try{
    readCerere(); await saveNow();
    if(!BATBASE) BATBASE = await batBase();
    const bat = BATBASE.toDataURL('image/jpeg', 0.82); await batRealView(); const real = BATREAL;
    const elems = {f:batElems('f').map(e => e.n), b:S.sides === 2 ? batElems('b').map(e => e.n) : []};
    const D = batData(), spec = {product:D.P.n, label:niceLabel(D.g.label), mat:(CFG.mats[S.mat] || {}).n || S.mat, thick:S.thick, qty:S.qty, unit:D.U, sides:S.sides, inks:[...D.fi.map(i => ({side:'f', ink:i.id, n:i.n, ref:i.ref, hex:i.hex})), ...D.bi.map(i => ({side:'b', ink:i.id, n:i.n, ref:i.ref, hex:i.hex}))]};
    const r = await DB.apprCreate({projectId:CUR.id, proofId:PROOF.id, name:$('aName').value.trim(), mail:$('aMail').value.trim(), days:+$('aDays').value, send:$('aSend') ? $('aSend').checked : false, msg:$('aMsg').value.trim(), bat, real, elems, spec, pname:S.name});
    $('dlgB').innerHTML = `<div class="vq"><div class="note g">${svgI('okc',18)}<span><b>Legătura e gata.</b> E valabilă până la ${new Date(r.expires).toLocaleDateString('ro-RO')}${r.sent ? ' și a plecat pe e-mail' : ''}. O vezi și în pagina clientului.</span></div>
      <label class="fl">Legătura pentru client<input class="in" id="aLink" value="${esc(r.link)}" readonly></label>${!API ? `<p class="small">În varianta de probă (fără server), legătura merge doar în acest browser. Ca să vezi ce vede clientul, deschide-o aici.</p>` : ''}<div class="r2"><button type="button" class="btn blue" id="aCopy">${svgI('dup',18)}Copiază legătura</button>${!API ? `<button type="button" class="btn" id="aOpen">${svgI('scan',18)}Deschide pagina clientului aici</button>` : ''}<button type="button" class="btn" onclick="document.getElementById('dlg').close()">Închide</button></div></div>`;
  }catch(e){ $('aErr').textContent = e.message; b.disabled = false; }
}

/* ===================== PAGINA DE APROBARE (pentru clientul final) ===================== */
const AP = {tok:'', d:null, side:'f', pin:null, view:'doc'};
async function renderAprobare(tok){
  AP.tok = String(tok || ''); const b = $('apBody');
  b.innerHTML = '<p class="muted" role="status">Se încarcă bunul de tipar…</p>';
  try{ AP.d = await DB.apprGet(AP.tok); }catch(e){ $('apSub').textContent = ''; b.innerHTML = `<div class="card cb" style="max-width:640px"><div class="note r" role="alert">${svgI('alert',18)}<span>${esc(e.message)} Cere o legătură nouă celui care ți-a trimis-o.</span></div></div>`; return; }
  apDraw();
}
function apDraw(){
  const a = AP.d, b = $('apBody'), s = a.spec || {}, open = a.status === 'activ', st = APS[a.status] || [a.status, 'n'];
  $('apSub').textContent = `${a.from} · ${a.project} · versiunea ${a.ver} · revizia ${String(a.rev).toUpperCase()}`;
  const els = (a.elems && a.elems[AP.side]) || [], cm = (a.comments || []);
  b.innerHTML = `<div class="grid2"><div class="card"><div class="cb apl">
      <div class="r2" style="justify-content:space-between;flex-wrap:wrap"><div class="tabs" role="tablist" aria-label="Ce vezi"><button type="button" role="tab" data-apv="doc" aria-selected="${AP.view === 'doc'}">${svgI('doc',16)} Document</button>${a.real ? `<button type="button" role="tab" data-apv="real" aria-selected="${AP.view === 'real'}">${svgI('img',16)} Aspect</button>` : ''}</div><span class="badge ${st[1]}">${esc(st[0])}</span></div>
      <div class="apimg" id="apImg">${open ? '<p class="small">Atinge imaginea în locul la care se referă comentariul.</p>' : ''}<div class="apwrap"><img src="${AP.view === 'real' && a.real ? a.real : a.bat}" alt="Bunul de tipar"><span class="apins">${cm.filter(c => c.x || c.y).map((c, i) => `<i style="left:${(c.x*100).toFixed(2)}%;top:${(c.y*100).toFixed(2)}%" title="${esc(c.body)}">${i + 1}</i>`).join('')}${AP.pin ? `<i class="new" style="left:${(AP.pin.x*100).toFixed(2)}%;top:${(AP.pin.y*100).toFixed(2)}%">+</i>` : ''}</span></div></div>
      <button type="button" class="lnk" id="apBig">${svgI('scan',16)} Deschide imaginea la mărime mare</button>
      ${a.msg ? `<div class="note">${svgI('chat',18)}<span><b>Mesaj de la ${esc(a.from)}:</b> ${esc(a.msg)}</span></div>` : ''}
    </div></div>
    <div class="card cosum"><div class="ch"><h3>Ce aprobi</h3></div><div class="cb">
      <div class="row"><span>Produs</span><b>${esc(s.product || '')}</b></div><div class="row"><span>Dimensiuni</span><b>${esc(s.label || '')}</b></div><div class="row"><span>Folie</span><b>${esc(s.mat || '')} · ${s.thick || ''} µm</b></div><div class="row"><span>Cantitate</span><b>${ni(s.qty || 0)} ${esc(s.unit || 'buc.')}</b></div>
      <div class="inkl" style="margin:10px 0">${(s.inks || []).map(i => `<div><i style="background:${esc(i.hex || '#888')}"></i><span><b>${esc(i.n || i.ink)}${i.ref ? ' · ' + esc(i.ref) : ''}</b><small>${i.side === 'b' ? 'verso' : 'față'}</small></span></div>`).join('')}</div>
      ${a.decision ? `<div class="note ${a.decision.v === 'aprobat' ? 'g' : 'y'}">${svgI(a.decision.v === 'aprobat' ? 'okc' : 'alert',18)}<span><b>${a.decision.v === 'aprobat' ? 'Aprobat' : 'Modificări cerute'}</b> de ${esc(a.decision.name)}, ${new Date(a.decision.t).toLocaleString('ro-RO')}.${a.decision.note ? ' ' + esc(a.decision.note) : ''}</span></div>` : !open ? `<div class="note y">${svgI('alert',18)}<span>${a.status === 'retras' ? 'Între timp a apărut o versiune nouă; legătura aceasta a fost retrasă.' : a.status === 'expirat' ? 'Legătura a expirat. Cere una nouă.' : ''}</span></div>` : ''}
      ${open ? `<label class="fl" style="margin-top:14px">Numele tău<input class="in" id="apName" autocomplete="name" aria-describedby="apNameH"></label><p class="small" id="apNameH">Apare la comentarii și la răspunsul tău.</p>` : ''}
      <h4 class="cosub">Comentarii</h4>
      ${cm.length ? `<ol class="apcm">${cm.map(c => `<li><b>${c.side === 'b' ? 'Verso' : 'Față'}${c.elem ? ' · ' + esc(c.elem) : ''}</b><span>${esc(c.body)}</span><small>${esc(c.author || '')} · ${new Date(c.t).toLocaleString('ro-RO')}</small></li>`).join('')}</ol>` : '<p class="small">Niciun comentariu încă.</p>'}
      ${open ? `<form id="apC" class="vq" novalidate><div class="g2"><label class="fl">Fața<select class="sel" id="apSide"><option value="f" ${AP.side === 'f' ? 'selected' : ''}>Față</option>${s.sides === 2 ? `<option value="b" ${AP.side === 'b' ? 'selected' : ''}>Verso</option>` : ''}</select></label><label class="fl">Elementul<select class="sel" id="apElem"><option value="">Toată fața</option>${els.map(e => `<option>${esc(e)}</option>`).join('')}</select></label></div>
        <label class="fl">Comentariul<textarea class="in" id="apBody2" rows="3"></textarea></label>
        <p class="err" id="apErr" role="alert"></p><button type="submit" class="btn">${svgI('chat',18)}Adaugă comentariul</button></form>
        <hr><h4 class="cosub">Răspunsul tău</h4><label class="fl">Notă, dacă e cazul<textarea class="in" id="apNote" rows="2"></textarea></label>
        <p class="err" id="apDErr" role="alert"></p>
        <div class="vq acts" style="margin-top:8px"><button type="button" class="btn blue" data-apd="aprobat">${svgI('check',18)}Aprob bunul de tipar</button><button type="button" class="btn" data-apd="respins">${svgI('edit',18)}Cer modificări</button></div>` : ''}
    </div></div></div>`;
}
