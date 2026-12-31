
/* ===================== UTILITARE UI ===================== */
let toastT = 0;
let toastAt = 0;
function toast(t, ms){ const el = $('toast'); el.textContent = t; el.hidden = !t; clearTimeout(toastT); toastAt = Date.now(); if(t) toastT = setTimeout(() => el.hidden = true, ms || Math.max(4200, t.length*55)); }
function hideToast(){ clearTimeout(toastT); $('toast').hidden = true; }
const dlg = $('dlg');
function openDlg(t, html){ $('dlgT').textContent = t; $('dlgB').innerHTML = html; if(!dlg.open) dlg.showModal(); $('dlgB').scrollTop = 0; }
function closeDlg(){ if(dlg.open) dlg.close(); }
dlg.addEventListener('close', () => { if($('upOut')){ UP.res = null; purgeCustom(); } $('dlgB').innerHTML = ''; changed(); });
dlg.addEventListener('click', e => { if(e.target === dlg) closeDlg(); });
$('dlgX').onclick = closeDlg;
async function copyTxt(t){ try{ await navigator.clipboard.writeText(t); toast('Copiat.'); }catch(e){ toast('Browserul nu a permis copierea.'); } }
const IC2 = {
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
  shape:'<path d="m12 3 4 7H8z"/><rect x="4" y="14" width="7" height="7" rx="1"/><circle cx="17.5" cy="17.5" r="3.5"/>'
};
const culTxt = n => `${n} ${n === 1 ? 'culoare' : 'culori'} de tipar`;
const svgI = (k, s=20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC2[k]}</svg>`;
function iconSvg(ic, col='currentColor'){ return `<svg viewBox="0 0 24 24" ${ic.t==='f' ? `fill="${col}"` : `fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`}>${ic.d.map(d => `<path d="${d}"/>`).join('')}</svg>`; }
const matGroups = mats => ['Virgin','Reciclat','Compostabil'].map(gn => { const ms = mats.filter(m => CFG.mats[m] && CFG.mats[m].g === gn); return ms.length ? `<optgroup label="Gama ${gn.toLowerCase()}">${ms.map(m => `<option value="${m}" ${m===S.mat?'selected':''}>${esc(CFG.mats[m].n)}${CFG.mats[m].rec ? ` (${CFG.mats[m].rec}% reciclat)` : ''}</option>`).join('')}</optgroup>` : ''; }).join('');
const inkSelect = (id, val, extra='') => `<select class="sel" id="${id}" ${extra}>${spotInks().map(i => `<option value="${i.id}" ${i.id===val?'selected':''}>${esc(i.n)}</option>`).join('')}</select>`;
function inkSwatches(sel, used, attr='data-fill'){
  const pool = [inkById('gol')].concat(spotInks(), allInks().filter(i => i.proc && used.includes(i.id)));
  return `<div class="sw">${pool.map(i => `<button type="button" ${attr}="${i.id}" style="background:${i.gol ? `repeating-linear-gradient(45deg,${i.hex} 0 4px,#0000001f 4px 6px)` : i.hex}" class="${used.includes(i.id)?'used':''}" aria-pressed="${i.id===sel}" title="${esc(i.n)} (${esc(i.ref)})" aria-label="${esc(i.n)}"></button>`).join('')}</div>`;
}


IC2.tpl = '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h5"/><circle cx="15" cy="16" r="2"/>';
IC2.user = '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>';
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
/* prețul „de la”: cea mai mare cantitate din tabel, dimensiunea și materialul implicite, o culoare pe față */
function fromPrice(k){
  if(CFG.fromPrice && CFG.fromPrice[k]) return CFG.fromPrice[k];
  if(API || CARDP[k]) return CARDP[k] || null;
  const P = CFG.products[k], keep = {prod:S.prod, size:S.size, mat:S.mat, thick:S.thick, film:S.film, var:S.var, btd:S.btd, filmIn:S.filmIn};
  try{ Object.assign(S, {prod:k, size:P.d.size, mat:P.d.mat, thick:P.d.thick, film:P.d.film, var:P.d.var || '', btd:false}); const g = geoFor(k, P.d.size), q = Math.max(...P.tiers);
    CARDP[k] = {unit:calc(q, platesFor({plates:[{side:'f', ink:'negru', custom:false, w:g.pr.f.w*0.5, h:g.pr.f.h*0.3, raster:false}]})).unit, qty:q}; }catch(e){}
  Object.assign(S, keep); return CARDP[k] || null;
}
function renderAlege(){
  const lead = CFG.lead ? `Plătești, iar noi producem în ${CFG.lead}` : 'Plătești, iar noi producem';
  const st = $('stSteps'); if(st && st.lastElementChild) st.lastElementChild.textContent = lead;
  $('pgrid').innerHTML = Object.entries(CFG.products).filter(([k,P]) => prodOn(P)).map(([k,P]) => {
    const gs = [...new Set(P.mats.map(m => CFG.mats[m]?.g).filter(Boolean))].map(x => x.toLowerCase());
    const sz = P.sizes[0], sz2 = P.sizes[P.sizes.length-1], fp = fromPrice(k), u = P.unit === 'kg' ? 'kg' : 'buc';
    return `<a class="pc" href="#editor" data-start="${k}"><div class="art"><img data-card="${k}" alt="${esc(P.n)}, randare"></div><div class="ft"><h3>${esc(P.n)}</h3><p>${esc(P.sub)}</p>
      <ul class="spec"><li><b>${P.kind === 'folie' ? `${sz[0]}–${sz2[0]} mm` : `${sz[0]}×${sz[1]} – ${sz2[0]}×${sz2[1]} mm`}</b></li><li>minim <b>${ni(P.moq)} ${u}</b></li><li>${esc(gs.join(', '))}</li></ul>
      ${fp ? `<div class="from">de la <b>${nf(fp.unit, P.unit === 'kg' ? 2 : 3)} lei/${u}</b> + TVA, la ${ni(fp.qty)} ${u}</div>` : ''}
      <span class="pers">Personalizează</span></div></a>`;
  }).join('') + `<div class="pc pinfo"><div class="ft"><h3>Ai nevoie de alt ambalaj?</h3><p>Producem și ambalaje rigide (flacoane PET și HDPE, borcane, canistre), capace și dimensiuni la comandă.</p>
    <div class="pact"><a class="btn sm" href="tel:+40237221082">+40 237 22 10 82</a><a class="btn sm" href="mailto:office@electricsrl.ro">office@electricsrl.ro</a></div></div></div>`;
  document.querySelectorAll('[data-card]').forEach(async im => { try{ im.src = await cardImg(im.dataset.card, 460); }catch(e){} });
}

/* ===================== EDITOR: PANOUL DIN STÂNGA ===================== */
let PRICE = null, QTY_CUSTOM = false;
/* prețul afișat e întotdeauna cel confirmat de server pentru configurația curentă: la orice schimbare se invalidează
   pe loc (chiar înainte de recalculare), răspunsurile pentru o configurație veche se ignoră, iar la eroare apare reîncercarea */
const QST = {key:'', busy:false, err:''};
const quoteKey = () => JSON.stringify([jobSpec(), S.code || '', DIST ? DIST.email : '', CFG.v || 0]);
const priceOk = () => !!(PRICE && PRICE._key === QST.key && QST.key === quoteKey() && !QST.err && !QST.busy);
function invalidatePrice(){ const k = quoteKey(); if(k === QST.key && (PRICE || QST.busy)) return; QST.key = k; QST.err = ''; PRICE = null; gateOrder(); }
function gateOrder(){ const b = $('btnOrder'); if(!b) return; const e = lastChecks.some(c => c.l === 'e'); b.disabled = e || !priceOk(); b.title = e ? 'Rezolvă întâi verificările marcate cu roșu' : !priceOk() ? 'Așteptăm prețul confirmat' : ''; const bi = $('buyInfo'); if(bi) bi.innerHTML = buyBarHtml(); }
const PSHORT = {plic:'Plic curier', maieu:'Maieu', banana:'Banană', sac:'Sac', menajer:'Sac menajer', folie:'Folie'};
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
function filmSwatches(list, cur, attr, hexCur, inId){
  return `<div class="sw">${list.map(f => {
    const off = false;
    if(f === 'custom') return `<button type="button" class="swc" ${attr}="custom" style="--c:${hexCur || CFG.films.custom.hex}" aria-pressed="${cur==='custom'}" title="Altă culoare, la alegere" aria-label="Altă culoare, la alegere" ${off ? 'disabled' : ''}></button><input type="color" id="${inId}" class="fcol" value="${hexCur || CFG.films.custom.hex}" tabindex="-1" aria-hidden="true">`;
    const F = CFG.films[f];
    return `<button type="button" ${attr}="${f}" style="background:${F.hex}" aria-pressed="${f===cur}" title="${esc(F.n)}${off ? ' · nu se combină cu un exterior închis' : ''}" aria-label="${esc(F.n)}" ${off ? 'disabled' : ''}></button>`;
  }).join('')}</div>`;
}
function filmHtml(P){
  const F = filmFor(S), co = !!F.coex;
  const nm = (id, hex) => id === 'custom' ? 'Altă culoare · ' + (hex || CFG.films.custom.hex).toUpperCase() : CFG.films[id].n;
  if(!co) return `<div class="sec"><h4>Culoarea foliei <small>${esc(nm(S.film, S.filmHex))}</small></h4>${filmSwatches(P.films, S.film, 'data-film', S.filmHex, 'filmCustom')}
    ${S.film === 'custom' ? '<p class="hint2">Folia se colorează în masă la nuanța aleasă. Nuanța exactă o confirmăm la bunul de tipar.</p>' : ''}</div>`;
  const inId = coexInner(S.prod, S.film), inN = CFG.films[inId].n.toLowerCase();
  return `<div class="sec"><h4>Culoarea plicului <small>${esc(nm(S.film, S.filmHex))}</small></h4>${filmSwatches(P.films, S.film, 'data-film', S.filmHex, 'filmCustom')}
    <div class="lyres"><span class="lyc" style="--a:${F.rhex};--b:${F.inHex}"></span><span><b>Exterior ${esc(nm(S.film, S.filmHex).toLowerCase())}, interior ${esc(inN)}</b>${inId === 'negru'
      ? 'Plicul alb are interiorul negru, ca să nu se vadă conținutul. Negrul se vede ușor prin alb, așa că exteriorul iese alb-gri.'
      : 'Plicurile colorate au interiorul alb. Culoarea exterioară se vede ușor prin el, așa că interiorul iese ușor nuanțat (la roșu, alb-rozaliu).'} Randarea arată nuanța rezultată.</span></div>
    ${S.film === 'custom' ? '<p class="hint2">Nuanța exactă a culorii la alegere o confirmăm la bunul de tipar.</p>' : ''}</div>`;
}

function renderLeft(){
  const P = CFG.products[S.prod], g = geo(), pl = plateList(), r = PRICE && PRICE._prod === S.prod ? PRICE : null;
  const fi = pl.filter(p => p.side === 'f').map(p => p.ink), bi = pl.filter(p => p.side === 'b').map(p => p.ink);
  const unit = P.unit === 'kg' ? 'kg' : 'buc.', u = P.unit === 'kg' ? 'kg' : 'buc', dec = P.unit === 'kg' ? 2 : 4;
  const grams = gramsNow(), manual = parseFloat((P.wt || {})[S.size]) > 0, thin = P.handles && S.thick < 50;
  const mp = {}; (r && r.mats || []).forEach(m => mp[m.id] = m.unit);
  const tiers = (r && r.tiers) || P.tiers.map(q => ({q})), best = tiers[0] && tiers[0].unit;
  $('pLeft').innerHTML = `<div class="ptiles" role="radiogroup" aria-label="Produsul">${Object.entries(CFG.products).filter(([k,p]) => prodOn(p)).map(([k,p]) => `<button type="button" class="ptile" data-prod="${k}" role="radio" aria-pressed="${k===S.prod}" aria-checked="${k===S.prod}"><img data-tile="${k}" alt="">${esc(PSHORT[k] || p.n)}</button>`).join('')}</div>
  <div class="phd"><h3>${esc(P.n)}</h3><span class="muted">${esc(P.sub)}</span></div>
  <div class="sec"><h4>Dimensiune <small>lățime × lungime</small></h4><select class="sel" id="selSize">${P.sizes.map((z,i) => `<option value="${i}" ${i===S.size?'selected':''}>${esc(sizeLabel(P, z))}</option>`).join('')}</select>
  ${P.vars ? `<div class="seg2" style="margin-top:6px">${P.vars.map(v => `<button type="button" data-var="${v.id}" aria-pressed="${v.id===S.var}">${esc(v.n)}<small>${esc(v.sub || '')}</small></button>`).join('')}</div>` : ''}</div>
  <div class="sec"><h4>Material <small>lei/${u}, fără TVA</small></h4><div class="mlist" role="radiogroup" aria-label="Material">${['Virgin','Reciclat','Compostabil'].flatMap(gn => P.mats.filter(m => CFG.mats[m] && CFG.mats[m].g === gn)).map(m => `<button type="button" class="mrow" role="radio" data-mat="${m}" aria-checked="${m===S.mat}"><i></i><span><b>${esc(matShort(m))}</b><small>${esc(matSub(m))}</small></span><em>${mp[m] != null ? nf(mp[m], dec) : '…'}</em></button>`).join('')}</div></div>
  <div class="sec g2"><div><h4>Grosime</h4><div class="step"><button type="button" data-th="-" aria-label="Mai subțire">−</button><input id="thIn" inputmode="numeric" value="${S.thick}" aria-label="Grosime în microni"><span>µm</span><button type="button" data-th="+" aria-label="Mai gros">+</button></div></div>
    <div><h4>Gramaj</h4><div class="wv"><b>${nf(grams, 2)}</b> g/${P.unit === 'kg' ? 'raport' : 'buc'}<small>${manual ? 'gramajul nostru, cântărit' : `calculat din ${esc(g.dev)}${P.die ? `, fără ștanță (${P.die}%)` : ''}`}</small></div></div></div>
  ${thin ? `<div class="warnl">Sub 50 µm, sacoșele cu mâner se pot livra doar în afara României (Legea 87/2018).</div>` : ''}
  ${filmHtml(P)}
  ${P.kind === 'folie' ? '' : `<div class="sec"><h4>Tipar</h4><div class="tp">
    <div class="tpr"><span class="vb on">✓</span><span><b>Față</b><small>${fi.length ? `${fi.length} ${fi.length===1?'culoare':'culori'}, clișee incluse` : 'încă fără grafică'}</small></span><span class="dots">${fi.map(id => `<span class="dot" style="background:${inkHex(id)}"></span>`).join('')}</span></div>
    <button type="button" class="tpr vrow2 ${S.verso ? 'on' : ''}" data-verso aria-pressed="${!!S.verso}"><span class="vb ${S.verso ? 'on' : ''}">${S.verso ? '✓' : ''}</span><span><b>Verso</b><small>${!S.verso ? 'fără tipar; bifează ca să pui grafică și pe spate' : S.sides === 2 ? `${bi.length} ${bi.length===1?'culoare':'culori'}, clișee incluse` : 'bifat; adaugă grafica pe verso'}</small></span><span class="dots">${S.verso ? bi.map(id => `<span class="dot" style="background:${inkHex(id)}"></span>`).join('') : ''}</span></button>
  </div></div>`}
  <div class="sec"><h4>Cantitate <small>lei/${u}, fără TVA</small></h4>
    <table class="qt"><thead><tr><th>${P.unit === 'kg' ? 'Kilograme' : 'Bucăți'}</th><th>lei/${u}</th><th>Total</th></tr></thead><tbody>${tiers.map(t => { const sv = best > 0 && t.unit ? Math.round((1 - t.unit/best)*100) : 0; return `<tr data-q="${t.q}" class="${t.q===S.qty ? 'on' : ''}" tabindex="0" role="button" aria-pressed="${t.q===S.qty}"><td><i></i>${ni(t.q)}</td><td>${t.unit ? nf(t.unit, dec) : '…'}${sv > 0 ? `<small>−${sv}%</small>` : ''}</td><td>${t.unit ? nf(t.unit*t.q, 0) : '…'}</td></tr>`; }).join('')}</tbody></table>
    <div class="qalt">${QTY_CUSTOM ? `<span class="r2"><input class="in" type="number" id="qtyIn" min="${P.moq}" step="${P.step}" value="${S.qty}" inputmode="numeric" aria-label="Altă cantitate"><span class="muted">${unit}</span></span>` : `<button type="button" class="lnk" id="qtyAlt">Altă cantitate</button>`}<button type="button" class="lnk" id="priceAll">Toate prețurile</button></div>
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
const r2 = v => Math.round(v*100)/100;
function totalsOf(r, ship){ const cd = r && r.code && r.code.ok ? r.code.disc : 0, net = r2(r.net - cd), vat = r2((net + (ship || 0))*CFG.vat/100); return {cd, net, vat, total:r2(net + (ship || 0) + vat)}; }
function buyBarHtml(){
  const P = CFG.products[S.prod], r = PRICE, u = P.unit === 'kg' ? 'kg' : 'buc';
  if(QST.err) return `<span class="bq err" role="alert">Nu am primit prețul. <button type="button" class="lnk" id="qRetry">Reîncearcă</button></span>`;
  if(!r || !priceOk()) return `<span class="bq" role="status">Recalculăm prețul…</span>`;
  const t = totalsOf(r);
  return `<span class="bq">${ni(S.qty)} ${u} × ${nf(r.unit, P.unit === 'kg' ? 2 : 4)} lei + TVA</span><b class="bt">${nf(t.total)} lei<small>cu TVA</small></b>`;
}
function renderPbSum(){
  const el = $('pbSum'); if(!el) return;
  const P = CFG.products[S.prod], pl = plateList(), n = new Set(pl.map(p => p.ink)).size;
  el.innerHTML = `<b>${esc(P.n)}, ${esc(sizeLabel(P, P.sizes[S.size] || P.sizes[0]))}</b><span>${esc(matShort(S.mat))} ${S.thick} µm, folie ${esc(filmLabel(curFilm(), S.prod).toLowerCase())}, ${n ? `${n} ${n === 1 ? 'culoare' : 'culori'}${S.sides === 2 ? ' față și verso' : ' pe față'}` : 'fără tipar încă'}</span>`;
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
    ${r.disc ? `<div class="sub g"><span>Reducere Bags to Door, −${Math.round(r.disc*100)}%</span><b>inclusă</b></div>` : ''}
    ${r.dist && r.dist.disc ? `<div class="sub g"><span>Prețul tău de distribuitor, −${nf(r.dist.disc, 0)}%</span><b>inclus</b></div>` : ''}
    ${t.cd ? `<div class="sub g"><span>Cod ${esc(r.code.code)}, ${esc(r.code.label)}</span><b>−${nf(t.cd)} lei</b></div>` : ''}
    <div class="sub"><span>TVA ${CFG.vat}%</span><b>${nf(t.vat)} lei</b></div>
    <div class="tot"><span>Total cu TVA</span><b>${nf(t.total)} lei</b></div>
  </div>
  ${codeFieldHtml(r.code)}
  ${vd ? `<div class="nov">Fără verso ar fi cu <b>${nf(vd.net)} lei</b> mai ieftin. <button type="button" class="lnk" data-verso>Scoate verso-ul</button></div>` : ''}
  <ul class="pb-in"><li>Clișeele de tipar și pregătirea graficii sunt incluse</li><li>${P.unit !== 'kg' && r.kg ? `${nf(r.kg, r.kg < 100 ? 1 : 0)} kg; transportul îl alegi la comandă` : 'Transportul îl alegi la comandă'}</li><li>Execuție: ${esc(CFG.lead)}</li></ul>`;
}
const CART_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L21 8H6.2"/><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/></svg>';

/* ===================== EDITOR: PANOUL DE DESIGN ===================== */
let RT = 'logo', GTAB = 'forme';
const KNAME = {text:'Text', shape:'Formă', icon:'Iconiță', logo:'Logo', qr:'Cod QR', vec:'Logo vectorial', photo:'Imagine', legal:'Banda legală'};
function objName(o){ if(o.kind === 'text') return String(o.text || '').replace(/\n/g,' ').slice(0, 28) || 'Text'; if(o.kind === 'logo') return 'Logo ' + (S.brand.name || ''); if(o.meta && o.meta.src) return o.meta.src; if(o.kind === 'icon') return 'Iconiță ' + ((ICONS.find(i => i.n === o.meta?.icon) || {}).l || ''); return KNAME[o.kind] || 'Element'; }
function renderRight(){
  const o = cv().getActiveObject();
  const T = [['logo','Logo','up'],['text','Text','text'],['sabloane','Șabloane','tpl'],['grafica','Grafică','graf'],['culori','Culori','cul']];
  $('pRight').innerHTML = `<div class="tools" role="tablist" aria-label="Unelte">${T.map(([k,n,i]) => `<button type="button" class="tool" data-rt="${k}" role="tab" aria-pressed="${RT===k && !o}">${svgI(i,22)}${n}</button>`).join('')}</div>
  <div class="ctx" id="ctx"></div>
  <div class="ctx laybox"><h4>Straturi <small>${S.side === 'f' ? 'față' : 'verso'}</small></h4><ul class="layers" id="layers"></ul></div>`;
  refreshCtx(); renderLayers();
}
function renderLayers(){
  const el = $('layers'); if(!el) return;
  const act = cv().getActiveObjects(), objs = cv().getObjects().slice().reverse();
  el.innerHTML = objs.length ? objs.map(o => { const i = cv().getObjects().indexOf(o); return `<li data-layer="${i}" class="${act.includes(o) ? 'on' : ''}">${o.kind === 'photo' || o.kind === 'vec' ? svgI('img',18) : o.kind === 'text' ? svgI('text',18) : o.kind === 'legal' ? svgI('lock',18) : svgI('shape',18)}<span>${esc(objName(o))}</span>${o.kind === 'legal' ? '<small class="muted">obligatorie</small>' : `<button type="button" data-eye="${i}" aria-label="${o.visible === false ? 'Arată' : 'Ascunde'}">${svgI(o.visible === false ? 'eyeoff' : 'eye',18)}</button>`}</li>`; }).join('') : '<li class="muted">Încă nimic pe această față.</li>';
}

function logoUploadHtml(){
  const P = CFG.products[S.prod];
  return `<h3>Logo-ul tău</h3>
    <div class="up" id="drop"><b>Încarcă logo-ul</b><span class="muted">Trage fișierul aici sau alege-l de pe dispozitiv: PDF, SVG, AI, PNG sau JPG.</span><button type="button" class="btn r" id="pick">${svgI('up',18)}Alege fișierul</button></div>
    <details class="req" ${store.get('eld_req') === 0 ? '' : 'open'} id="reqBox"><summary>Ce fișier e cel mai bun pentru tipar</summary><ul>
      <li><b>Ideal: vector</b> (PDF, SVG sau AI salvat cu compatibilitate PDF). Se tipărește clar la orice mărime.</li>
      <li><b>Imagine (PNG, JPG)</b>: cel puțin ${CFG.minDpi || 300} dpi la mărimea de pe ambalaj, pe lățime și pe înălțime. Pentru un logo lat de 10 cm: cel puțin ${ni(Math.ceil(100/25.4*(CFG.minDpi || 300)))} px lățime.</li>
      <li><b>Culori</b>: pentru ${esc(P.n.toLowerCase())} tipărim flexo cel mult ${P.maxInks} culori plate pe o față și ${CFG.stations} în total, pe ambele fețe. Aceeași culoare pe față și pe verso înseamnă două clișee. O fotografie se tipărește în 4 culori (CMYK).</li>
      <li><b>Detalii fine</b>: linii de cel puțin ${nf(CFG.minLine || 0.25, 2)} mm și litere mari de cel puțin ${nf(CFG.minTextH || 1.8, 1)} mm înălțime. Grosimea trăsăturii literelor o verificăm noi înainte de tipar.</li>
      <li><b>Fundal</b>: transparent sau alb; fundalul alb îl scoatem noi.</li>
      <li><b>Cod QR</b>: cel puțin 30 mm lățime, ca să se scaneze sigur.</li></ul></details>
    <details class="req"><summary>Nu ai logo? Creează unul simplu din numele firmei</summary><div style="padding:0 12px 12px">${logoCreatorHtml(S.brand)}</div></details>`;
}
function refreshCtx(){
  const el = $('ctx'); if(!el) return;
  const o = cv().getActiveObject();
  if(o) return renderSelCtx(el, o);
  const b = S.brand;
  let h = '';
  if(RT === 'logo') h = logoUploadHtml();
  if(RT === 'text') h = `<h3>Adaugă text</h3><div class="list">
      <button type="button" data-addtext="t"><span style="font-size:20px;font-weight:800">Titlu mare</span></button>
      <button type="button" data-addtext="s"><span style="font-size:16px;font-weight:700">Subtitlu</span></button>
      <button type="button" data-addtext="m">Text mic: adresă, site, telefon</button></div>
      <h4>Mesaje gata scrise</h4><div class="list">${MSGS.slice(0,8).map(m => `<button type="button" data-msg="${esc(m)}">${esc(m)}</button>`).join('')}</div>`;
  if(RT === 'sabloane') h = `<h3>Șabloane</h3><p class="muted" style="margin-bottom:8px">Completează datele firmei, apoi apasă pe un șablon ca să-l pui pe ambalaj. Îl poți modifica după aceea.</p>
      <div class="g2"><label class="fl">Firma<input class="in" id="bName" value="${esc(b.name)}"></label><label class="fl">Slogan<input class="in" id="bSlogan" value="${esc(b.slogan)}"></label><label class="fl">Telefon<input class="in" id="bPhone" value="${esc(b.phone)}"></label><label class="fl">Site<input class="in" id="bWeb" value="${esc(b.web)}"></label><label class="fl">Culoarea 1${inkSelect('bI1', b.i1)}</label><label class="fl">Culoarea 2${inkSelect('bI2', b.i2)}</label></div>
      <label class="fl" style="margin:8px 0">Pune șablonul pe<select class="sel" id="tplWhere"><option value="f">Față</option><option value="b">Verso</option><option value="ambele">Ambele fețe</option></select></label>
      <div class="tgrid">${TPLS.map(t => `<button type="button" data-tpl="${t.id}"><img alt="" data-tplimg="${t.id}"><span>${esc(t.n)}</span></button>`).join('')}</div>`;
  if(RT === 'grafica'){
    const T = [['forme','Forme'],['iconite','Iconițe'],['mesaje','Mesaje'],['qr','Cod QR']];
    h = `<h3>Grafică</h3><div class="tabs">${T.map(([k,n]) => `<button type="button" data-gtab="${k}" aria-pressed="${k===GTAB}">${n}</button>`).join('')}</div>`;
    if(GTAB === 'forme'){ const sh = [['rect','Dreptunghi'],['rrect','Colțuri rotunjite'],['circle','Cerc'],['ring','Inel'],['tri','Triunghi'],['star','Stea'],['badge','Rozetă'],['ribbon','Panglică'],['line','Linie']]; h += `<div class="list">${sh.map(([k,n]) => `<button type="button" data-shape="${k}">${n}</button>`).join('')}</div>`; }
    if(GTAB === 'iconite') h += `<div class="igrid">${ICONS.map(i => `<button type="button" data-icon="${i.n}" title="${esc(i.l)}" aria-label="${esc(i.l)}">${iconSvg(i)}</button>`).join('')}</div>`;
    if(GTAB === 'mesaje') h += `<div class="list">${MSGS.map(m => `<button type="button" data-msg="${esc(m)}">${esc(m)}</button>`).join('')}</div>`;
    if(GTAB === 'qr') h += `<label class="fl">Adresa sau textul<input class="in" id="qrText" value="https://${esc((b.web||'www.electricsrl.ro').replace(/^https?:\/\//,''))}"></label><label class="fl" style="margin:6px 0">Culoarea${inkSelect('qrInk', lab(hexRgb(filmFor(S).hex))[0] < 45 ? 'alb' : 'negru')}</label><button type="button" class="btn r" id="qrAdd">Adaugă codul QR</button><p class="small" style="margin-top:6px">Pe folie, codul QR trebuie să aibă cel puțin 30 mm ca să se scaneze sigur.</p>`;
  }
  if(RT === 'culori'){
    const fi = sideInks('f'), bi = sideInks('b');
    const row = id => { const i = inkById(id); return i ? `<div class="r2" style="margin:3px 0"><span class="dot" style="background:${i.hex}"></span><b>${esc(i.n)}</b><span class="small">${esc(i.ref)}</span></div>` : ''; };
    h = `<h3>Culorile de tipar</h3><p class="small">Fiecare culoare are clișeul ei. Mașina are ${CFG.stations} culori, pentru față și verso împreună.</p>
      <h4>Față <small>${fi.length} ${fi.length === 1 ? 'culoare' : 'culori'}</small></h4>${fi.map(row).join('') || '<p class="small">Fără tipar.</p>'}<h4>Verso <small>${bi.length} ${bi.length === 1 ? 'culoare' : 'culori'}</small></h4>${bi.map(row).join('') || '<p class="small">Fără tipar.</p>'}
      ${bandNeeded() ? `<h4>Culoarea benzii legale de jos</h4><select class="sel" id="legalInk"><option value="">Automat (o culoare deja folosită)</option>${spotInks().map(i => `<option value="${i.id}" ${i.id===S.legalInk?'selected':''}>${esc(i.n)}</option>`).join('')}</select>` : ''}
      <h4>Înlocuiește o culoare pe fața curentă</h4><div class="g2"><select class="sel" id="repFrom">${sideInks(S.side).map(id => `<option value="${id}">${esc(inkById(id)?.n||id)}</option>`).join('')}</select>${inkSelect('repTo','negru')}</div><button type="button" class="btn" id="repGo" style="margin-top:6px">Înlocuiește</button>
      <h4>Culoarea ta exactă</h4><div class="g2"><input type="color" id="newHex" value="#2a7f62" class="in" style="padding:3px;height:40px" aria-label="Culoare"><input class="in" id="newRef" placeholder="Cod Pantone, ex. 7726 C" aria-label="Cod Pantone"></div><button type="button" class="btn r" id="newInk" style="margin-top:6px">Adaugă culoarea</button>
      <p class="small" style="margin-top:6px">O preparăm înainte de tipar; costul e inclus în preț.</p>`;
  }
  el.innerHTML = h;
  if(RT === 'sabloane') renderTplThumbs();
  if(RT === 'logo') renderLogoThumbs();
}
let ICON_ALL = false;
function logoCreatorHtml(b){
  const ic = ICON_ALL ? ICONS : ICONS.slice(0, 24);
  return `<div class="g2"><label class="fl">Numele firmei<input class="in" id="lName" value="${esc(b.name)}"></label><label class="fl">Slogan<input class="in" id="lSlogan" value="${esc(b.slogan)}"></label></div>
    <h4>Iconița <small>${esc((ICONS.find(i => i.n === b.icon) || {}).l || '')}</small></h4>
    <div class="igrid big">${ic.map(i => `<button type="button" data-licon="${i.n}" title="${esc(i.l)}" aria-label="${esc(i.l)}" aria-pressed="${i.n===b.icon}">${iconSvg(i)}</button>`).join('')}</div>
    <button type="button" class="lnk" data-moreicons style="margin-top:4px">${ICON_ALL ? 'Mai puține iconițe' : `Toate iconițele (${ICONS.length})`}</button>
    <h4>Scrisul</h4><div class="fchips">${FONTS.map(f => `<button type="button" data-lfont="${esc(f)}" aria-pressed="${f===b.font}" style="font-family:'${esc(f)}'" title="${esc(f)}">${esc((b.name || 'Aa').slice(0, 10))}</button>`).join('')}</div>
    <div class="g2" style="margin-top:6px"><label class="fl">Culoarea 1${inkSelect('lI1', b.i1)}</label><label class="fl">Culoarea 2${inkSelect('lI2', b.i2)}</label></div>
    <h4>Apasă pe o variantă ca s-o pui pe ambalaj</h4><div class="tgrid">${LAYOUTS.map(l => `<button type="button" data-logo="${l.id}"><img alt="" data-logoimg="${l.id}" style="aspect-ratio:4/3">${esc(l.n)}</button>`).join('')}</div>`;
}

/* calitatea pentru tipar a unei imagini încărcate, la mărimea de pe ambalaj */
function qualityHtml(o){
  if(o.kind === 'vec') return `<div class="qual g">✓<span><b>Grafică vectorială</b>Se tipărește clar la orice mărime.</span></div>`;
  if(o.kind !== 'photo' || !o.width) return '';
  const px = photoSrcPx(o), q = photoDpi(o), wmm = o.getScaledWidth(), ok = okDpi(q.dpi);
  const maxW = Math.floor(Math.min(q.maxW, q.maxH*wmm/o.getScaledHeight())*10)/10;
  return `<div class="qual ${ok ? 'g' : 'r'}">${ok ? '✓' : '!'}<span><b>${ok ? 'Rezoluție bună pentru tipar' : 'Rezoluție prea mică pentru mărimea asta'}</b>Originalul are ${px.w}×${px.h} px; la ${nf(wmm, 1)} mm lățime înseamnă ${fmtDpi(q.dpi)} dpi.${ok ? '' : ` Pentru ${MIN_DPI} dpi poate avea cel mult ${nf(maxW, 1)} mm lățime.`}</span></div>${ok ? '' : `<div class="r2" style="margin:6px 0 4px;flex-wrap:wrap"><button type="button" class="btn sm" id="oFitDpi" data-w="${maxW}">Redu la ${nf(maxW, 1)} mm</button><button type="button" class="btn sm" id="oRepl">Înlocuiește cu un fișier mai bun</button></div>`}`;
}
function renderSelCtx(el, o){
  const isText = o.type === 'i-text' || o.type === 'textbox';
  const ls = leaves(o), used = sideInks(S.side), multi = o.type === 'activeSelection';
  const pr = geo().pr[S.side], b = o.getBoundingRect(true, true);
  const pct = Math.round(b.width / pr.w * 100), ang = Math.round(((o.angle || 0) + 540) % 360 - 180);
  const thumb = o.kind === 'photo' ? `<img src="${o.getSrc()}" alt="">` : '';
  let h = `<div class="r2" style="justify-content:space-between;margin-bottom:8px"><h3 style="margin:0">${multi ? 'Elemente selectate' : (KNAME[o.kind] || 'Element') + ' selectat'}</h3><button type="button" class="lnk" id="oDone">Înapoi la unelte</button></div>
  <div class="selrow">${thumb || `<span class="ph" style="display:grid;place-items:center">${svgI(o.kind === 'text' ? 'text' : 'shape', 22)}</span>`}<b>${esc(multi ? cv().getActiveObjects().length + ' elemente' : objName(o))}</b>${(o.kind === 'vec' || o.kind === 'photo') ? '<button type="button" class="lnk" id="oRepl">Înlocuiește</button>' : ''}</div>
  ${multi ? '' : qualityHtml(o)}
  <h4>Mărime <small>${Math.round(b.width)} × ${Math.round(b.height)} mm</small></h4><div class="rng"><input type="range" id="oSize" min="5" max="110" value="${pct}" aria-label="Mărime"><input class="in" id="oSizeN" value="${pct}%" aria-label="Mărime în procente din lățimea zonei de tipar"></div>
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
    <div class="r2" style="margin-top:6px"><button type="button" class="btn" id="tB" aria-pressed="${o.fontWeight>=700}" style="${o.fontWeight>=700?'background:var(--ink);color:#fff':''}"><b>B</b></button><button type="button" class="btn" id="tI" aria-pressed="${o.fontStyle==='italic'}" style="${o.fontStyle==='italic'?'background:var(--ink);color:#fff':''}"><i>I</i></button><select class="sel" id="tAl" style="flex:1">${[['left','Stânga'],['center','Centru'],['right','Dreapta']].map(([v,n]) => `<option value="${v}" ${o.textAlign===v?'selected':''}>${n}</option>`).join('')}</select></div>
    <h4>Contur</h4><div class="r2"><select class="sel" id="strokeInk" style="flex:1"><option value="">Fără contur</option>${spotInks().map(i => `<option value="${i.id}" ${i.id===o.sink && !o.strokeOnly?'selected':''}>${esc(i.n)}</option>`).join('')}</select><input class="in" type="number" id="strokeW" min="0.3" max="5" step="0.1" value="${o.sink && !o.strokeOnly ? +(o.strokeWidth||0.5).toFixed(1) : 0.6}" style="width:78px" aria-label="Grosimea conturului în mm"></div>`;
  }
  const other = showTwo() && o.kind !== 'legal' && !(multi && cv().getActiveObjects().some(x => x.kind === 'legal'));
  h += `<div class="r2" style="margin-top:12px;flex-wrap:wrap">${other ? `<button type="button" class="btn" id="oOther" title="Același element, în același loc, pe cealaltă față">${S.side === 'f' ? 'Pune și pe verso' : 'Pune și pe față'}</button>` : ''}<button type="button" class="btn" id="oUp">Adu în față</button><button type="button" class="btn" id="oDown">Trimite în spate</button>${multi ? '<button type="button" class="btn" id="oGroup">Grupează</button>' : ''}${o.type === 'group' && o.kind !== 'photo' ? '<button type="button" class="btn" id="oUngroup">Desparte</button>' : ''}</div>`;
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
  return {prod:S.prod, size:S.size, mat:S.mat, thick:S.thick, film:S.film, filmHex:S.film === 'custom' ? S.filmHex : '', filmIn:co ? coexInner(S.prod, S.film) : '', filmInHex:'', var:S.var || '', qty:qty ?? S.qty, btd:!!S.btd, sides:S.sides === 2 ? 2 : 1,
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
    $('ckline').innerHTML = `<button type="button" class="ck ${e ? 'e' : w ? 'w' : ''}" id="ckBtn">${e ? `${e} de rezolvat` : w ? `${w} ${w===1?'atenționare':'atenționări'}` : '✓ Gata de tipar'}</button>`;
    gateOrder();
    const ae = document.activeElement, typing = (id) => ae && ae.closest && ae.closest(id) && ((ae.tagName === 'INPUT' && !/checkbox|radio|button/.test(ae.type)) || ae.tagName === 'TEXTAREA');
    if(!typing('#pLeft')) renderLeft(); else { const pb = $('pbox'); if(pb) pb.innerHTML = priceBoxHtml(); renderPbSum(); }
    if(!typing('#pRight')){ if(cv().getActiveObject() || RT === 'culori') refreshCtx(); renderLayers(); }
    refreshPrice();
    saveCur();
  }, fast ? 260 : 50);
}
function showChecks(){
  openDlg('Verificări pentru tipar', `<ul style="list-style:none;padding:0;margin:0;display:grid;gap:6px">${lastChecks.map(c => `<li class="note ${c.l === 'o' ? 'g' : c.l === 'w' ? 'y' : 'r'}">${c.l === 'o' ? '✓' : c.l === 'w' ? '!' : '✕'} <span>${esc(c.t)}</span></li>`).join('')}</ul>`);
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
  const views = P.kind === 'folie' ? [['f','Rola și folia desfăcută']] : [['fb','Față și verso'], ['f','Față'], ['b', g.kind === 'plic' ? 'Verso, clapeta închisă' : 'Verso']].concat(g.kind === 'plic' ? [['open','Clapeta deschisă']] : []);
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
  const objs = {f:sideObjs('f'), b:S.sides === 2 ? sideObjs('b') : []};
  const mk = v => renderMock({prod:S.prod, size:S.size, ...curFilm(), view:v, objs, px:hpx, pw:1200, dims:PVDIMS});
  const c = two ? pairCanvas(...await Promise.all([mk('f'), mk('b')])) : await mk(PVVIEW);
  if(seq !== PVSEQ) return;
  box.innerHTML = ''; c.className = 'bagcv'; box.appendChild(c);
}

function specRowsHtml(pl, spec){
  const P = CFG.products[S.prod], g = geo(), M = CFG.mats[S.mat];
  const fi = pl.filter(p => p.side === 'f'), bi = pl.filter(p => p.side === 'b');
  const imp = (fi.length && bi.length && S.sides === 2 ? `Față și verso · ${fi.length}+${bi.length} culori` : fi.length ? `Față · ${fi.length} ${fi.length===1?'culoare':'culori'}` : bi.length ? `Verso · ${bi.length} culori` : 'fără tipar');
  const F = filmFor(S);
  return [['Produs', P.n], ['Dimensiune', g.label], ['Material', `${M.n}, ${S.thick} µm`], ['Gramaj', `${nf(gramsNow(), 2)} g/${P.unit === 'kg' ? 'raport' : 'buc'}`], ['Culoare', `<span class="dot" style="background:${F.coex ? `linear-gradient(135deg,${F.rhex} 0 50%,${F.inHex} 50%)` : F.hex};margin-right:6px"></span>${esc(filmLabel(curFilm(), S.prod))}`, 1],
    ['Imprimare', `<span class="dots">${[...new Set(pl.map(p => p.ink))].map(id => `<span class="dot" style="background:${inkHex(id)}"></span>`).join('')}</span>${imp}`, 1],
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
function shipKey(){ const c = CR.c || {}; return [CR.delivery, c.jud, c.oras, S.prod, S.size, S.mat, S.thick, S.qty, S.var].join('|'); }
async function ensureShip(force){
  const k = shipKey(); if(SHIP.key === k && !force && !(SHIP.r && SHIP.r.err)) return; SHIP = {key:k, r:null};
  if(VIEW_NOW === 'cerere') renderCrSum();
  const lim = new Promise((_, no) => setTimeout(() => no(new Error('serverul nu a răspuns la timp')), 12000));
  try{ const r = await Promise.race([DB.ship(jobSpec(), CR.delivery, CR.c || {}), lim]); if(SHIP.key === k){ SHIP.r = r; renderCrSum(); } }
  catch(e){ if(SHIP.key === k){ SHIP.r = {ok:false, err:true, label:e.message}; renderCrSum(); } }
}
async function renderCerere(){
  const proofReady = ensureProof();
  if(PROOF.key !== revKey()) resetApproval();
  const P = CFG.products[S.prod], r = PRICE, kg = (r ? r.kg : 0)*1.04, fanOk = kg <= CFG.ship.fanMaxKg, c = CR.c || {};
  if(CR.delivery === 'fan' && !fanOk) CR.delivery = 'pallex';
  const pays = payList(); if(!pays.includes(CR.pay)) CR.pay = pays[0];
  if(DIST && !CR.distFill){ CR.distFill = 1; CR.tip = 'pj'; CR.c = c; Object.assign(c, {firma:c.firma || DIST.firma, cui:c.cui || DIST.cui, nume:c.nume || DIST.nume, tel:c.tel || DIST.tel, mail:c.mail || DIST.email}); }
  $('crForm').innerHTML = `<div class="mtot" id="mtot"></div><form class="cb" id="crF" novalidate>
    ${DIST ? `<div class="note" style="margin-bottom:10px">${svgI('user',18)}<span>Comanzi ca distribuitor: <b>${esc(DIST.firma)}</b>, cu prețurile și plata convenite.</span></div>` : ''}
    <div class="stepc"><i>1</i>Date de facturare</div>
    <div class="toggle" role="group" aria-label="Tipul clientului"><button type="button" data-tip="pj" aria-pressed="${CR.tip==='pj'}">Firmă</button><button type="button" data-tip="pf" aria-pressed="${CR.tip==='pf'}">Persoană fizică</button></div>
    <div class="fgrid">
      ${CR.tip === 'pj' ? `<label>Firma<input class="in" id="cFirma" autocomplete="organization" value="${esc(c.firma||'')}" required></label><label>CUI<input class="in" id="cCui" value="${esc(c.cui||'')}" placeholder="RO12345678"></label>` : ''}
      <label>Persoana de contact<input class="in" id="cNume" autocomplete="name" value="${esc(c.nume||'')}" required></label>
      <label>Telefon<input class="in" id="cTel" type="tel" autocomplete="tel" value="${esc(c.tel||'')}" placeholder="07xx xxx xxx" required></label>
      <label class="full">E-mail, pentru confirmare și factură<input class="in" id="cMail" type="email" autocomplete="email" value="${esc(c.mail||'')}" required></label>
    </div>
    <div class="stepc"><i>2</i>Livrare</div>
    <div class="dmeth">
      <button type="button" data-dm="fan" aria-pressed="${CR.delivery==='fan'}" ${fanOk ? '' : 'disabled style="opacity:.55"'}><b>FAN Courier</b>${fanOk ? 'colet la adresă' : `doar până la ${CFG.ship.fanMaxKg} kg; comanda are ${nf(kg, 0)} kg`}</button>
      <button type="button" data-dm="pallex" aria-pressed="${CR.delivery==='pallex'}"><b>Palet</b>transport paletizat</button>
      <button type="button" data-dm="ridicare" aria-pressed="${CR.delivery==='ridicare'}"><b>Ridicare</b>din fabrică, gratuit</button></div>
    <div class="fgrid" style="margin-top:10px">
      ${CR.delivery !== 'ridicare' ? `<label>Județ<select class="sel" id="cJud">${JUDETE.map(j => `<option ${j===(c.jud||'Vrancea')?'selected':''}>${j}</option>`).join('')}</select></label><label>Localitate<input class="in" id="cOras" value="${esc(c.oras||'')}" required></label>
      <label class="full">Strada și numărul<input class="in" id="cAdr" autocomplete="street-address" value="${esc(c.adr||'')}" required></label>` : ''}
      <label class="full">Observații pentru producție (opțional)<textarea class="in" id="cObs" rows="2">${esc(c.obs||'')}</textarea></label>
    </div>
    <div class="stepc"><i>3</i>Plata</div>
    <div class="pmeth" role="radiogroup" aria-label="Metoda de plată">${pays.map(m => `<button type="button" data-paym="${m}" role="radio" aria-pressed="${CR.pay===m}" aria-checked="${CR.pay===m}"><i></i><b>${esc(m === 'termen' && DIST ? `Ordin de plată la ${DIST.termDays} zile` : PAYI[m][0])}</b><span>${esc(PAYI[m][1]())}</span></button>`).join('')}</div>
    ${batSectionHtml()}
    <div class="stepc"><i>5</i>Confirmare</div>
    ${P.handles && S.thick < 50 ? `<label class="chk"><input type="checkbox" id="cExport" ${c.export?'checked':''}> <span><b>Sacoșele sub 50 µm sunt pentru livrare în afara României.</b> În România sunt interzise la vânzare (Legea 87/2018).</span></label>` : ''}
    <label class="chk"><input type="checkbox" id="cTerms" ${c.terms?'checked':''}> <span>Am citit <a href="https://electricsrl.ro/termeni-si-conditii" target="_blank" rel="noopener">Termenii și condițiile</a>. Produsele personalizate nu se pot returna în baza dreptului de retragere.</span></label>
    <label class="chk"><input type="checkbox" id="cGdpr" ${c.gdpr?'checked':''}> <span>Sunt de acord cu folosirea datelor mele pentru comandă și livrare. <a href="https://electricsrl.ro/politica-de-confidentialitate" target="_blank" rel="noopener">Politica de confidențialitate</a></span></label>
    <p class="err" id="crErr" role="alert"></p></form>`;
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
  const sh = SHIP.key === shipKey() ? SHIP.r : null, ship = sh && sh.ok ? sh.cost : null, t = totalsOf(r, ship || 0), cd = r.code && r.code.ok ? r.code : null;
  const ready = sh && sh.ok, card = CR.pay === 'card', shErr = sh && !sh.ok;
  if(ready) CRTOT = t;
  const label = !sh ? 'Calculăm transportul…' : shErr ? 'Alege o livrare disponibilă' : card ? svgI('lock',18) + 'Plătește ' + nf(t.total) + ' lei' : CR.pay === 'op' ? 'Trimite comanda și primește proforma' : 'Trimite comanda';
  $('crSum').innerHTML = `<div class="ch"><h3>Comanda ta</h3><a class="lnk" href="#editor">Modifică</a></div><div class="cb">
    <div class="thumbs2"><figure><img src="${CRTH.f}" alt="Fața ambalajului"><figcaption>Față</figcaption></figure>${CRTH.b ? `<figure><img src="${CRTH.b}" alt="Verso-ul ambalajului"><figcaption>Verso${S.sides === 2 ? '' : ', fără tipar'}</figcaption></figure>` : ''}</div>
    <h3 style="font-size:18px;margin:0 0 2px">${esc(S.name)}</h3>
    <p class="muted" style="margin:0 0 8px">${esc(P.n)}, ${esc(geo().label)}, ${esc(matShort(S.mat))} ${S.thick} µm, folie ${esc(filmLabel(curFilm(), S.prod).toLowerCase())}, ${pl.length} ${pl.length===1?'culoare':'culori'}${S.sides === 2 ? ' pe față și verso' : ' pe față'}</p>
    <div class="coline"><span>${ni(S.qty)} ${u} × ${nf(r.unit, P.unit === 'kg' ? 2 : 4)} lei</span><b>${nf(r.net)} lei</b></div>
    <div class="coline sub"><span>Clișee de tipar și pregătirea graficii</span><b class="g">incluse</b></div>
    ${r.disc ? `<div class="coline sub"><span>Reducere Bags to Door</span><b class="g">−${Math.round(r.disc*100)}%, inclusă</b></div>` : ''}
    ${r.dist && r.dist.disc ? `<div class="coline sub"><span>Preț de distribuitor</span><b class="g">−${nf(r.dist.disc, 0)}%, inclus</b></div>` : ''}
    ${cd ? `<div class="coline sub"><span>Cod ${esc(cd.code)}, ${esc(cd.label)}</span><b class="g">−${nf(cd.disc)} lei</b></div>` : ''}
    <div class="coline"><span>Livrare: ${esc(sh ? (sh.err ? 'nu am primit tariful' : sh.label) : 'se calculează…')}</span><b>${sh ? (sh.ok ? (sh.cost ? nf(sh.cost) + ' lei' : 'gratuit') : '—') : '…'}</b></div>
    ${shErr ? `<div class="note y" role="alert"><span>${sh.err ? `Nu am primit tariful de transport (${esc(sh.label)}). Adresa ta rămâne completată.` : esc(sh.label) + '.'} <button type="button" class="lnk" id="shipRetry">Reîncearcă</button>${CR.delivery !== 'ridicare' ? ' sau <button type="button" class="lnk" data-dm="ridicare">ridică din fabrică, gratuit</button>' : ''}</span></div>` : ''}
    <div class="coline sub"><span>TVA ${CFG.vat}%</span><b>${ready ? nf(t.vat) + ' lei' : '…'}</b></div>
    <div class="coline tot"><span>Total de plată</span><b>${ready ? nf(t.total) + ' lei' : '…'}</b></div>
    ${codeFieldHtml(r.code)}
    <button type="button" class="cta payb" id="crSend" ${ready ? '' : 'disabled'}>${label}</button>
    <p class="muted" style="font-size:13px;margin:8px 0 0">Termen de execuție: ${esc(CFG.lead)}. ${card ? 'Plata se face integral, acum.' : CR.pay === 'op' ? 'Plătești pe baza proformei; producem după ce intră banii.' : 'Comanda intră direct în producție.'}</p>
    <div class="coline" style="margin-top:8px"><span>Ai nevoie de ajutor?</span><b><a href="tel:+40237221082" style="color:var(--cy)">+40 237 22 10 82</a></b></div></div>`;
  const mt = $('mtot'); if(mt) mt.innerHTML = `<span>Total de plată</span><b>${ready ? nf(t.total) + ' lei' : '…'}</b><button type="button" class="lnk" onclick="document.getElementById('crSum').scrollIntoView({behavior:'smooth'})">Detalii</button>`;
}
/* ===================== BUNUL DE TIPAR (PDF de semnat online) =====================
   O pagină A4 culcată: fața și verso-ul unul lângă altul (verso-ul apare mereu; dacă nu se tipărește e gol și marcat NETIPĂRIT),
   specificațiile, culorile de tipar și semnătura clientului. Se generează în browser și pleacă împreună cu comanda. */
const SIG = {has:false, strokes:[], rev:''};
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
function resetApproval(){ SIG.has = false; SIG.strokes = []; SIG.rev = ''; BATBASE = null; const c = CR.c || {}; c.terms = false; c.gdpr = false; c.export = false; c.bat = false; }
async function ensureProof(force){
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
async function batBase(){
  const P = CFG.products[S.prod], g = geo(), pl = plateList(), W = 1754, H = 1240, c = cnv(W, H), x = c.getContext('2d'), F = filmFor(S);
  const T = (t, px, py, sz, wt = 600, col = '#1b2030', al = 'left') => { x.font = `${wt} ${sz}px Inter, Arial, sans-serif`; x.fillStyle = col; x.textAlign = al; x.fillText(t, px, py); };
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#e6332a'; x.fillRect(0, 0, W, 12);
  const lg = await imgOf(IMG.logo); if(lg) x.drawImage(lg, 60, 44, 70*lg.width/lg.height, 70);
  T('BUN DE TIPAR', 300, 92, 44, 800); T(`${S.name} · ${P.n} · ${g.label}`, 300, 128, 22, 500, '#4b5262');
  if(PROOF.id) T(proofLabel(), W - 60, 132, 17, 600, '#4b5262', 'right');
  const d = new Date(), dd = `${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()}`;
  T(`Data: ${dd}`, W - 60, 82, 20, 600, '#4b5262', 'right'); T(`Proiect: ${CUR.id || 'nou'}`, W - 60, 110, 20, 500, '#4b5262', 'right');
  x.fillStyle = '#e3e6eb'; x.fillRect(60, 160, W - 120, 2);
  // fețele
  const two = P.kind !== 'folie', vOn = S.sides === 2, objs = {f:sideObjs('f'), b:vOn ? sideObjs('b') : []};
  const mk = v => renderMock({prod:S.prod, size:S.size, ...curFilm(), view:v, objs, px:760, pw:1100, dims:true});
  const [cf, cb] = await Promise.all([mk('f'), two ? mk('b') : null]);
  const by = 200, bh = 760, colW = two ? 520 : 1060;
  T('FAȚĂ', 60, by + 18, 22, 800); T(culTxt(pl.filter(p => p.side === 'f').length), 60 + colW, by + 18, 18, 500, '#6b7280', 'right');
  fitDraw(x, cf, 60, by + 40, colW, bh - 40);
  if(two){
    const bx = 60 + colW + 40;
    T('VERSO', bx, by + 18, 22, 800); T(vOn ? culTxt(pl.filter(p => p.side === 'b').length) : 'fără tipar', bx + colW, by + 18, 18, vOn ? 500 : 700, vOn ? '#6b7280' : '#c4231b', 'right');
    const r = fitDraw(x, cb, bx, by + 40, colW, bh - 40);
    if(!vOn){
      x.save(); x.translate(r.x + r.w/2, r.y + r.h*0.55); x.rotate(-0.2);
      x.font = '800 46px Inter, Arial, sans-serif'; const tw = x.measureText('VERSO NETIPĂRIT').width;
      x.fillStyle = '#ffffffe6'; x.strokeStyle = '#c4231b'; x.lineWidth = 5; x.beginPath(); x.roundRect(-tw/2 - 26, -44, tw + 52, 84, 12); x.fill(); x.stroke();
      x.fillStyle = '#c4231b'; x.textAlign = 'center'; x.fillText('VERSO NETIPĂRIT', 0, 16); x.restore();
    }
  }
  // specificații
  const sx = 1220, sw = W - 60 - sx; let sy = by;
  T('SPECIFICAȚII', sx, sy + 18, 18, 800, '#6b7280'); sy += 44;
  const M = CFG.mats[S.mat], inkN = side => [...new Set(pl.filter(p => p.side === side).map(p => p.ink))];
  const rows = [['Produs', P.n], ['Dimensiune', g.label], ['Material', `${M.n}`], ['Grosime', `${S.thick} µm`], ['Gramaj', `${nf(gramsNow(), 2)} g/${P.unit === 'kg' ? 'raport' : 'buc'}`],
    ['Culoarea foliei', filmLabel(curFilm(), S.prod)], ['Cantitate', `${ni(S.qty)} ${P.unit === 'kg' ? 'kg' : 'buc.'}`]].concat(P.btd ? [['Chenar Bags to Door', S.btd ? 'da, −' + CFG.btdPct + '%' : 'nu']] : []);
  for(const [k, v] of rows){ T(k, sx, sy, 18, 500, '#6b7280'); x.font = '700 19px Inter, Arial, sans-serif'; let t = String(v); while(x.measureText(t).width > sw - 170 && t.length > 4) t = t.slice(0, -2); if(t !== String(v)) t = t.trim() + '…'; T(t, sx + sw, sy, 19, 700, '#1b2030', 'right'); sy += 34; }
  sy += 10; T('CULORI DE TIPAR', sx, sy, 18, 800, '#6b7280'); sy += 32;
  for(const side of ['f','b']){
    if(side === 'b' && !two) continue;
    const ids = inkN(side);
    T(side === 'f' ? 'Față' : 'Verso', sx, sy, 18, 700); 
    if(!ids.length){ T(side === 'b' ? 'netipărit' : 'fără grafică', sx + 90, sy, 18, 600, side === 'b' ? '#c4231b' : '#6b7280'); sy += 32; continue; }
    let cx = sx + 90, cy = sy;
    for(const id of ids){ const ink = inkById(id) || {n:id}, n = ink.n + (ink.ref ? ` (${ink.ref})` : ''); x.font = '600 16px Inter, Arial, sans-serif'; const w = 26 + x.measureText(n).width + 18;
      if(cx + w > sx + sw){ cx = sx + 90; cy += 28; }
      x.fillStyle = inkHex(id); x.strokeStyle = '#0003'; x.lineWidth = 1; x.beginPath(); x.arc(cx + 8, cy - 6, 8, 0, Math.PI*2); x.fill(); x.stroke(); T(n, cx + 22, cy, 16, 600, '#1b2030'); cx += w; }
    sy = cy + 34;
  }
  // notă
  x.font = '500 15px Inter, Arial, sans-serif'; x.fillStyle = '#6b7280'; x.textAlign = 'left';
  const note = 'Randarea e orientativă. Tiparul se face în culorile de tipar din listă, pe culoarea foliei; nuanțele de pe ecran pot diferi. Echipa Electric verifică fișierele înainte de tipar și te sună dacă ceva nu e în regulă.';
  let line = '', ny = Math.max(sy + 8, 820); for(const w of note.split(' ')){ if(x.measureText(line + w).width > sw){ x.fillText(line, sx, ny); ny += 22; line = ''; } line += w + ' '; } x.fillText(line, sx, ny);
  // subsol
  x.fillStyle = '#e3e6eb'; x.fillRect(60, 1150, W - 120, 2);
  T('Electric SRL · B-dul București nr. 16A, Focșani, jud. Vrancea · +40 237 22 10 82 · office@electricsrl.ro · www.electricsrl.ro', 60, 1188, 16, 500, '#6b7280');
  return c;
}
/* bunul de tipar cu semnătura și cine semnează */
function batWithSig(base, who){
  const c = cnv(base.width, base.height), x = c.getContext('2d'); x.drawImage(base, 0, 0);
  const bx = 1220, by = 990, bw = base.width - 60 - bx, bh = 140;
  x.strokeStyle = '#1b2030'; x.lineWidth = 2; x.setLineDash([]); x.strokeRect(bx, by, bw, bh);
  x.font = '800 16px Inter, Arial, sans-serif'; x.fillStyle = '#1b2030'; x.textAlign = 'left'; x.fillText('APROB PENTRU TIPAR', bx + 14, by + 26);
  if(SIG.has){ const sc = $('sigPad'); if(sc){ const k = Math.min((bw - 28)/sc.width, (bh - 60)/sc.height); x.drawImage(sc, bx + 14, by + 34, sc.width*k, sc.height*k); } }
  x.font = '500 14px Inter, Arial, sans-serif'; x.fillStyle = '#4b5262';
  const d = new Date(), t = `${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()}, ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  x.fillText(SIG.has ? `${who || ''} · semnat online, ${t}` : 'Semnătura clientului', bx + 14, by + bh - 12);
  return c;
}
async function batPdf(canvas){
  await loadScript(JSPDF);
  const doc = new window.jspdf.jsPDF({orientation:'landscape', unit:'mm', format:'a4', compress:true});
  doc.addImage(canvas.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 297, 210);
  doc.setProperties({title:'Bun de tipar · ' + S.name, author:'Electric SRL', subject:'Bun de tipar', creator:'Designer de ambalaje Electric'});
  return doc.output('arraybuffer');
}
const b64 = buf => { let s = '', u = new Uint8Array(buf); for(let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
function batWho(){ const c = CR.c || {}; return [c.nume, CR.tip === 'pj' ? c.firma : ''].filter(Boolean).join(', '); }
async function batPreview(){
  const seq = ++BATSEQ, st = $('batSt');
  if(st){ st.hidden = !(PROOF.busy || PROOF.err); st.innerHTML = PROOF.err ? `${esc(PROOF.err)} <button type="button" class="lnk" id="proofRetry">Reîncearcă</button>` : PROOF.busy ? 'Pregătim bunul de tipar pentru versiunea curentă…' : ''; }
  if(!PROOF.id){ if($('batImg')) $('batImg').removeAttribute('src'); return; }
  if(!BATBASE) BATBASE = await batBase();
  if(seq !== BATSEQ || !$('batImg')) return;
  $('batImg').src = batWithSig(BATBASE, batWho()).toDataURL('image/jpeg', 0.82);
}
function initSigPad(){
  const c = $('sigPad'); if(!c) return;
  const r = c.getBoundingClientRect(), dpr = 2; c.width = Math.round(r.width*dpr); c.height = Math.round(r.height*dpr);
  const x = c.getContext('2d'); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#14215c'; x.lineWidth = 2.4*dpr;
  const redraw = () => { x.clearRect(0, 0, c.width, c.height); for(const st of SIG.strokes){ x.beginPath(); st.forEach((p, i) => i ? x.lineTo(p[0]*c.width, p[1]*c.height) : x.moveTo(p[0]*c.width, p[1]*c.height)); x.stroke(); } };
  redraw(); $('sigW').classList.toggle('on', SIG.has);
  let cur = null;
  const pt = e => { const b = c.getBoundingClientRect(); return [(e.clientX - b.left)/b.width, (e.clientY - b.top)/b.height]; };
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); cur = [pt(e)]; SIG.strokes.push(cur); e.preventDefault(); };
  c.onpointermove = e => { if(!cur) return; cur.push(pt(e)); redraw(); e.preventDefault(); };
  c.onpointerup = c.onpointercancel = () => { if(!cur) return; if(cur.length > 2){ SIG.has = SIG.strokes.reduce((n, s) => n + s.length, 0) > 12; SIG.rev = SIG.has ? PROOF.rev : ''; } cur = null; $('sigW').classList.toggle('on', SIG.has); batPreview(); };
}

function batSectionHtml(){
  return `<div class="stepc"><i>4</i>Bun de tipar</div>
    <div class="bat"><button type="button" class="batp" id="batOpen" title="Mărește bunul de tipar"><img id="batImg" alt="Bunul de tipar: fața și verso-ul, specificațiile și culorile"></button>
    <div class="batr"><p>Verifică fața și verso-ul exact cum vor fi tipărite. <b>Semnătura ta aprobă tiparul</b>: grafica, dimensiunile și culorile din bunul de tipar.</p>
      <p class="note" id="batSt" role="status" hidden></p>
      <div class="sigw" id="sigW"><canvas id="sigPad" aria-label="Semnătura ta"></canvas><span>Semnează aici, cu degetul sau cu mouse-ul</span></div>
      <div class="sigb"><button type="button" class="btn sm" id="sigClear">Șterge semnătura</button><button type="button" class="btn sm" id="batDl">${svgI('doc',16)}Descarcă PDF</button></div></div></div>`;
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
function renderDist(){
  const b = $('distL'); if(b) b.textContent = DIST ? DIST.firma : 'Cont distribuitor';
  const db = $('distBtn'); if(db) db.classList.toggle('on', !!DIST);
  const bd = $('distBadge'); if(bd) bd.innerHTML = DIST ? `<span class="distb">${svgI('user',14)}Prețuri ${esc(DIST.firma)}</span>` : '';
}
function distDialog(){
  if(DIST) return openDlg('Contul de distribuitor', `<div style="max-width:520px"><p><b>${esc(DIST.firma)}</b>${DIST.cui ? `, CUI ${esc(DIST.cui)}` : ''}</p><p class="muted" style="margin-top:4px">${esc(DIST.nume || '')} ${esc(DIST.email)}</p>
    <div class="row" style="margin-top:10px"><span>Prețul tău</span><b>${DIST.disc ? `−${nf(DIST.disc, DIST.disc % 1 ? 1 : 0)}% față de prețul public` : DIST.own ? 'prețuri convenite' : 'preț public'}</b></div>
    <div class="row"><span>Plata</span><b>${esc((DIST.pay || []).map(m => m === 'termen' ? `la ${DIST.termDays} zile` : m === 'op' ? 'OP în avans' : 'card').join(', '))}</b></div>
    ${DIST.limit > 0 ? `<div class="row"><span>Plafon de credit</span><b>${nf(DIST.limit)} lei, din care ai de plătit ${nf(DIST.open)} lei</b></div>` : ''}
    <div class="r2" style="margin-top:14px"><button type="button" class="btn" id="distOut">Ieși din cont</button></div></div>`);
  openDlg('Intră în contul de distribuitor', `<form id="distF" style="max-width:420px;display:grid;gap:10px" novalidate><p class="muted">Cu contul tău vezi prețurile și metodele de plată convenite cu noi. Contul îl primești de la Electric SRL.</p>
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
  <div class="grid2"><div class="card"><div class="ch"><h3>Starea comenzii</h3></div><div class="cb"><ol class="tl">${steps.map(([k,t,d], i) => { const di = order.indexOf(k); const cls = waitOp ? (i === 0 ? 'now' : '') : term && i === 0 ? (termPaid ? 'done' : 'now') : di < idx || (di === idx && (k === 'platita' || k === 'livrata')) ? 'done' : di === idx ? 'now' : ''; return `<li class="${cls}"><span class="ic">${cls === 'done' ? '✓' : i+1}</span><div><h4>${t}</h4><p>${esc(d)}</p></div>${cls === 'now' ? '<span class="badge b">În lucru</span>' : ''}</li>`; }).join('')}</ol></div></div>
  <div class="card"><div class="ch"><h3>Rezumatul comenzii</h3></div><div class="cb"><div class="ptop" style="border:0"><div class="thumb" style="width:100%;height:220px"><img src="${o.thumb}" alt=""></div></div>
    <div class="row"><span>Proiect</span><b>${esc(o.name)}</b></div><div class="row"><span>Dimensiune și grosime</span><b>${esc(o.spec.label)}, ${o.spec.thick} µm</b></div><div class="row"><span>Livrare</span><b>${esc(o.delivery.method === 'ridicare' ? 'Ridicare din fabrică' : `${o.client.oras}, ${o.client.jud}`)}</b></div>${o.awb ? `<div class="row"><span>AWB FAN Courier</span><b><a href="https://www.fancourier.ro/awb-tracking/?tracking=${encodeURIComponent(o.awb)}" style="color:var(--cy)">${esc(o.awb)}</a></b></div>` : ''}
    ${priceRows(o)}</div></div></div>`;
}
/* ===================== PROIECTELE MELE ===================== */
let PF = 'toate', PQ = '', PSORT = 'recent';
async function renderProiecte(){
  let list = [];
  try{ list = await DB.listProjects(); }catch(e){ $('prBody').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  const grp = p => p.order ? (['oferta','expirata'].includes(p.order.status) ? 'oferte' : 'comenzi') : 'lucru';
  const cnt = {toate:list.length, lucru:list.filter(p => grp(p) === 'lucru').length, oferte:list.filter(p => grp(p) === 'oferte').length, comenzi:list.filter(p => grp(p) === 'comenzi').length};
  let vis = list.filter(p => PF === 'toate' || grp(p) === PF).filter(p => !PQ || (p.name + ' ' + p.id).toLowerCase().includes(PQ.toLowerCase()));
  vis.sort((a,b) => PSORT === 'nume' ? a.name.localeCompare(b.name) : b.updated - a.updated);
  const when = t => { const d = new Date(t), n = new Date(); const hm = d.toLocaleTimeString('ro-RO',{hour:'2-digit',minute:'2-digit'}); if(d.toDateString() === n.toDateString()) return 'Azi, ' + hm; const y = new Date(n - 864e5); if(d.toDateString() === y.toDateString()) return 'Ieri, ' + hm; return d.toLocaleDateString('ro-RO',{day:'numeric',month:'short'}) + ', ' + hm; };
  const st = p => { const s = p.order ? STAT[p.order.status] : STAT.lucru; return `<span class="badge ${s[1]}">${s[0]}</span>`; };
  const act = p => p.order ? (['oferta','expirata'].includes(p.order.status) ? `<a class="cta" href="#oferta-${p.order.n}" style="justify-content:center">${p.order.status === 'expirata' ? 'Cumpără din nou' : 'Plătește'}</a>` : `<a class="btn r" href="#comanda-${p.order.n}" style="justify-content:center">Vezi comanda</a>`) : `<button type="button" class="btn r" data-open="${esc(p.id)}" style="justify-content:center">Editează</button>`;
  $('prBody').innerHTML = `<div class="fbar">${[['toate','Toate'],['lucru','În lucru'],['oferte','De plătit'],['comenzi','Comenzi']].map(([k,n]) => `<button type="button" class="f" data-pf="${k}" aria-pressed="${PF===k}">${n} <i>${cnt[k]}</i></button>`).join('')}<span class="sp"></span><input class="in" id="pq" placeholder="Caută în proiectele tale" value="${esc(PQ)}" style="max-width:300px;border-radius:999px"><select class="sel" id="psort" style="max-width:190px;border-radius:999px"><option value="recent" ${PSORT==='recent'?'selected':''}>Cele mai recente</option><option value="nume" ${PSORT==='nume'?'selected':''}>După nume</option></select></div>
  ${vis.length ? `<div class="jgrid">${vis.map(p => { const P = CFG.products[p.prod] || {}; return `<div class="jc"><div class="art"><img class="b" src="${p.thumb || ''}" alt=""><button type="button" class="menu" data-pmenu="${esc(p.id)}" aria-label="Mai multe">⋯</button></div><div class="bd"><div class="t"><h3>${esc(p.name)}</h3><span class="code">${esc(p.id)}</span></div><div class="m"><span>${esc(p.label || '')} · ${ni(p.qty)} ${P.unit === 'kg' ? 'kg' : 'buc.'}</span></div><div class="m">${st(p)}<span>${when(p.updated)}</span></div><div class="acts"><button type="button" class="obtn" data-dup="${esc(p.id)}" style="justify-content:center">Duplică</button>${act(p)}</div></div></div>`; }).join('')}</div>` : `<div class="card cb">Nu ai încă proiecte aici. <a class="lnk" href="#alege">Creează unul</a>.</div>`}
  <div class="card act"><div class="ch"><h3>Activitate recentă</h3></div><div class="cb">${list.slice().sort((a,b) => b.updated - a.updated).slice(0,3).map(p => `<div class="it"><span class="i" style="background:${(CFG.products[p.prod]||{}).bg}">${svgI(p.order ? 'bag' : 'doc', 18)}</span><div><b>${esc(p.name)}</b><div class="muted">${p.order ? STAT[p.order.status][0] : 'Design salvat'}</div></div></div>`).join('') || '<span class="muted">Nimic încă.</span>'}</div></div>
  ${DB.remote ? `<div class="card cb" style="margin-top:14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>Lucrezi și pe alt dispozitiv?</b><span class="muted">Îți trimitem pe e-mail linkul către proiectele tale.</span><input class="in" id="mlMail" type="email" placeholder="adresa ta de e-mail" style="max-width:280px"><button type="button" class="btn k" id="mlSend">Trimite linkul</button></div>` : ''}`;
  $('projN').textContent = list.length; $('needN').textContent = list.filter(p => !p.order || ['oferta','acceptata'].includes(p.order.status)).length;
}

