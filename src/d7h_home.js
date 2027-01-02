/* ===================== PRIMA PAGINĂ (v3.4, după macheta Ambalab din ian. 2027) =====================
   Sus: „Tu îl creezi. Noi îl fabricăm.”, căutarea după afacere și cele două butoane, pe fundalul cu ambalaje.
   Apoi „Ce vrei să personalizezi?” (cele 8 produse) și „Pornește de la un șablon” (categoriile de afaceri, din administrare):
   cardul deschide galeria pe categoria lui, creionul pune direct un șablon al categoriei în editor, inima îl salvează la favorite. */
const HPROD = {maieu:['Sacoșe maiou','Maiou'], banana:['Sacoșe banană','Banană'], plic:['Plicuri de curierat','Plicuri'], sac:['Saci simpli','Saci simpli'],
  menajer:['Saci menajeri','Menajeri'], snur:['Saci cu șnur','Cu șnur'], coltar:['Colțare','Colțare'], folie:['Folie imprimată','Folie']};
const HORD = ['maieu','banana','plic','sac','menajer','snur','coltar','folie'];
IC2.heart = '<path d="M12 20.3s-7.6-4.6-9.3-9.5C1.6 7.6 3.6 4.4 6.9 4.2c2.2-.1 3.9 1.1 5.1 2.9 1.2-1.8 2.9-3 5.1-2.9 3.3.2 5.3 3.4 4.2 6.6-1.7 4.9-9.3 9.5-9.3 9.5z"/>';
IC2.pen = '<path d="M4 20h4.2L19.4 8.8a2.1 2.1 0 0 0 0-3l-1.2-1.2a2.1 2.1 0 0 0-3 0L4 15.8z"/><path d="m13.5 6.5 4 4"/>';
const hcats = () => ((CFG.home || {}).cats || []).filter(c => c && c.id && c.on !== 0 && CFG.products[c.prod] && prodOn(CFG.products[c.prod]));
const hideas = () => ((CFG.home || {}).ideas || []).filter(c => c && c.id && c.on !== 0 && CFG.products[c.prod] && prodOn(CFG.products[c.prod]));
const hcatById = id => ((CFG.home || {}).cats || []).concat((CFG.home || {}).ideas || []).find(c => c.id === id) || null;
const isIdea = c => !!(c && String(c.id).startsWith('i-'));
/* șabloanele unei categorii: după domeniile ei (dacă are), pe produsul ales */
function hcatList(c, prod){ const S = new Set((c.secs || []).map(secN)); return tplList(prod || c.prod).filter(e => !S.size || S.has(e.sec)); }
/* șablonul pe care îl deschide creionul: cel din administrare sau un șablon ilustrat cu textele editabile, pe o folie apropiată de poza categoriei */
function hcatPick(c){
  if(c.tk){ const e = tplEntry(c.tk); if(e && tplFits(e, CFG.products[e.prod] || {})) return e; }
  if(isIdea(c)) return hideaPick(c);
  const L = hcatList(c); if(!L.length) return null;
  const ed = L.filter(e => e.src === 'm' && hasFotoFile(e)), pool = ed.length ? ed : L.filter(e => e.src === 'm').length ? L.filter(e => e.src === 'm') : L;
  if(!c.col) return pool[0];
  let best = pool[0], bd = 1e9;
  for(const e of pool.slice(0, 400)){ try{ const d = dE(lab(hexRgb(e.base || '#ffffff')), lab(hexRgb(c.col))) + (e.n > 3 ? 8 : 0) + (e.cont ? 6 : 0); if(d < bd){ bd = d; best = e; } }catch(er){} }
  return best;
}
/* ---------- favoritele (pe acest dispozitiv) ---------- */
const FAV = {s:null};
function favSet(){
  if(FAV.s) return FAV.s;
  let a = []; try{ a = JSON.parse(localStorage.getItem('eld.fav') || '[]'); }catch(e){ a = []; }
  FAV.s = new Set(Array.isArray(a) ? a.filter(x => typeof x === 'string' && x.length < 40).slice(0, 300) : []);
  return FAV.s;
}
function favToggle(k){
  const s = favSet(); if(s.has(k)) s.delete(k); else s.add(k);
  try{ localStorage.setItem('eld.fav', JSON.stringify([...s])); }catch(e){}
  document.querySelectorAll('[data-fav]').forEach(b => { if(b.dataset.fav === k) b.setAttribute('aria-pressed', s.has(k)); });
  document.querySelectorAll('[data-hfav]').forEach(b => { const c = hcatById(b.dataset.hfav), e = c && hcatPick(c); if(e && e.k === k) b.setAttribute('aria-pressed', s.has(k)); });
  return s.has(k);
}
/* ---------- căutarea după afacere (fără diacritice, cu rădăcina cuvântului: „brutarie” găsește „Brutării”) ---------- */
const fold = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const qStems = q => fold(q).split(/[^a-z0-9]+/).filter(w => w.length > 1).map(w => w.length >= 6 ? w.slice(0, w.length - 2) : w);
function tplMatch(e, stems){ if(!stems.length) return true; const h = fold(`${e.brand} ${e.sec} ${grpName(e.grp)} ${e.id} ${e.style || ''} ${e.m ? e.m.sector + ' ' + (e.m.tag || '') : (e.x && e.x.sector) || ''}`); return stems.every(s => h.includes(s)); }
function galSearch(q){
  q = String(q || '').trim().slice(0, 60);
  Object.assign(GAL, {q, cat:'', grp:-1, sec:'', src:'', n:0, fav:false});
  const st = qStems(q);
  // produsul cu cele mai multe rezultate; folia la rolă și colțarele doar dacă au clar mai multe (de obicei se caută sacoșe și plicuri)
  if(st.length){ let best = GAL.prod, bn = -1; for(const p of tplAllProds()){ const n = tplList(p).filter(e => tplMatch(e, st)).length * (p === 'folie' || p === 'coltar' ? .5 : 1); if(n > bn){ bn = n; best = p; } } GAL.prod = best; }
  if(location.hash === '#sabloane' && VIEW_NOW === 'modele') renderModele(); else location.hash = '#sabloane';
}
function galProd(k){
  if(!CFG.products[k]) return;
  Object.assign(GAL, {prod:k, cat:'', q:'', grp:-1, sec:'', src:'', n:0, fav:false});
  if(location.hash === '#sabloane' && VIEW_NOW === 'modele'){ renderModele(); scrollTo({top:0}); } else location.hash = '#sabloane';
}
function galCat(id){
  const c = hcatById(id); if(!c) return;
  Object.assign(GAL, {cat:id, prod:c.prod, q:'', grp:-1, sec:'', src:'', n:0, fav:false});
  if(location.hash === '#sabloane' && VIEW_NOW === 'modele') renderModele(); else location.hash = '#sabloane';
}
/* ---------- desenul ---------- */
const himg = k => IMG['home/' + k] || '';
const HMQ = matchMedia('(max-width:760px)');
HMQ.addEventListener?.('change', () => { const qi = $('ahQi'); if(qi) qi.placeholder = HMQ.matches ? 'Găsește modelul tău' : 'Găsește modelul afacerii tale'; });
function renderHomeHero(){
  const H = CFG.home || {};
  const a = $('ahA'), b = $('ahB'), s = $('ahSub');
  if(a) a.textContent = H.h1a || 'Tu îl creezi.'; if(b) b.textContent = H.h1b || 'Noi îl fabricăm.'; if(s) s.textContent = H.sub || 'Îl tipărim în fabrica noastră din Vrancea.';
  const im = $('ahImg'), sm = $('ahSrcM');
  if(im && himg('hero-d') && im.getAttribute('src') !== himg('hero-d')) im.src = himg('hero-d');
  if(sm && himg('hero-m') && sm.getAttribute('srcset') !== himg('hero-m')) sm.srcset = himg('hero-m');
  const go = $('ahGo'), p0 = HORD.find(k => CFG.products[k] && prodOn(CFG.products[k])); if(go && p0) go.dataset.start = p0;
  const tq = $('ahQ'); if(tq) tq.hidden = !tplOn();
  const qi = $('ahQi'); if(qi) qi.placeholder = HMQ.matches ? 'Găsește modelul tău' : 'Găsește modelul afacerii tale';
  document.querySelectorAll('.ah-b2,.at').forEach(el => { el.hidden = !tplOn(); });
}
function renderHomeProds(){
  const on = HORD.filter(k => CFG.products[k] && prodOn(CFG.products[k])).concat(Object.keys(CFG.products).filter(k => !HORD.includes(k) && prodOn(CFG.products[k])));
  const card = k => { const P = CFG.products[k], [l, s] = HPROD[k] || [PNAME2[k] || P.n, PSHORT[k] || P.n], src = himg('p-' + k);
    return `<a class="pc apt" href="#sabloane" data-hprod="${k}" aria-label="${esc(l)}, vezi șabloanele"><span class="apti" style="--b:${esc(P.bg || '#f1ede7')}">${src ? `<img src="${src}" alt="" width="340" height="315" loading="lazy" decoding="async">` : `<img data-card="${k}" alt="">`}</span><b><span class="apl">${esc(l)}</span><span class="aps" aria-hidden="true">${esc(s)}</span></b></a>`; };
  const g = $('apGrid'); if(g) g.innerHTML = on.map(card).join('');
  document.querySelectorAll('#apGrid [data-card]').forEach(async im => { try{ im.src = await cardImg(im.dataset.card, 320); }catch(e){} });
  // meniul „Ambalaje” din antet și meniul de pe telefon
  const li = on.map(k => { const [l] = HPROD[k] || [PNAME2[k] || CFG.products[k].n]; const src = himg('p-' + k);
    return `<a href="#editor" data-mstart="${k}">${src ? `<img src="${src}" alt="" width="40" height="37" loading="lazy">` : ''}<span>${esc(l)}</span></a>`; }).join('');
  const m = $('hAmbM'); if(m) m.innerHTML = li;
  const n = $('navProds'); if(n) n.innerHTML = li;
}
function hcatCard(c){
  const e = hcatPick(c), fav = e && favSet().has(e.k), d = himg('c-' + c.id), mo = himg('m-' + c.id);
  const art = d ? `<picture>${mo ? `<source media="(max-width:760px)" srcset="${mo}">` : ''}<img src="${d}" alt="" width="480" height="360" loading="lazy" decoding="async"></picture>`
    : e && fotoOk(e) ? `<span class="atc-p">${cardFoto(e, null)}</span>` : e ? `<span class="atc-r" style="--t:${esc(tint(e))}">${tplProdSvg(e)}</span>` : '';
  return `<div class="atc${c.m ? ' m' : ''}">
    <a class="atc-a" href="#sabloane" data-hcat="${esc(c.id)}"><span class="atc-i">${art}</span><span class="atc-n">${esc(c.n)}</span></a>
    ${e ? `<button type="button" class="atc-f" data-hfav="${esc(c.id)}" aria-pressed="${!!fav}" aria-label="Salvează la favorite un șablon pentru ${esc(c.n.toLowerCase())}">${svgI('heart', 20)}</button>
    <button type="button" class="atc-e" data-hedit="${esc(c.id)}" aria-label="Personalizează un șablon pentru ${esc(c.n.toLowerCase())}">${svgI('pen', 22)}</button>` : ''}</div>`;
}
const HC = {io:null};
function renderHomeCats(){
  const g = $('atGrid'); if(!g) return;
  if(!tplOn()){ g.innerHTML = ''; return; }
  const L = hcats().filter(c => hcatPick(c) || (TCON.includes(c.prod) && tplFamOn('c', c.prod) && !TP.c[c.prod]));
  g.innerHTML = L.map(hcatCard).join(''); liveScan(g);
  // categoriile care au doar sigle din colecție (de ex. Pet shop): colecția produsului se încarcă abia când secțiunea ajunge pe ecran
  const need = [...new Set(L.filter(c => !hcatPick(c) && TCON.includes(c.prod) && !TP.c[c.prod]).map(c => c.prod))];
  if(!need.length) return;
  const go = () => Promise.all(need.map(tplConLoad)).then(() => { if(VIEW_NOW === 'alege') renderHomeCats(); });
  if(HC.io) HC.io.disconnect();
  if('IntersectionObserver' in window){ HC.io = new IntersectionObserver(es => { if(es.some(x => x.isIntersecting)){ HC.io.disconnect(); go(); } }, {rootMargin:'400px'}); HC.io.observe(g); } else go();
}
/* ---------- ideile de afaceri: fotografia unui șablon real al afacerii, câte șabloane are și pe ce ambalaje ---------- */
const HI = {g:-1, all:false, io:null, st:new Map()};
/* șablonul din poză: cel din administrare sau unul ilustrat, cu fotografie, ținut în mână (cele mai reale poze), cu 2–4 culori */
function hideaPick(c){
  const L = hcatList(c); if(!L.length) return null;
  const sc = e => (hasFotoFile(e) ? 0 : fotoOk(e) ? 30 : 50) + (e.src === 'm' ? 0 : 20) + (e.m && e.m.hero >= 0 ? 0 : 6) + (e.n >= 2 && e.n <= 4 ? 0 : 4) + (e.cont ? 8 : 0);
  let best = L[0], bs = 1e9; for(const e of L.slice(0, 500)){ const v = sc(e); if(v < bs){ bs = v; best = e; if(!v) break; } }
  return best;
}
function hideaStat(c){
  const k = c.id + '|' + (c.secs || []).join(','); if(HI.st.has(k)) return HI.st.get(k);
  const S = new Set((c.secs || []).map(secN)), by = [];
  let tot = 0; for(const p of tplAllProds()){ const n = tplList(p).filter(e => S.has(e.sec)).length; if(n){ by.push(p); tot += n; } }
  const r = {tot, by}; if(tot) HI.st.set(k, r); return r;
}
function hideaCard(c){
  const e = hideaPick(c), st = hideaStat(c);
  const art = e && fotoOk(e) ? cardFoto(e, null) : e ? `<span class="atc-r" style="--t:${esc(tint(e))}">${tplProdSvg(e)}</span>` : '<span class="aic-ph" aria-hidden="true"></span>';
  return `<li class="aic"><a class="aic-a" href="${API ? 'afaceri.php?a=' + esc(String(c.id).replace(/^i-/, '')) : '#idee-' + esc(String(c.id).replace(/^i-/, ''))}" data-hcat="${esc(c.id)}"><span class="aic-i">${art}</span><span class="aic-t"><b>${esc(c.n)}</b><small>${st.tot ? `${ni(st.tot)} ${st.tot === 1 ? 'șablon' : 'de șabloane'}` : 'Șabloane în curând'}</small><span class="aic-p">${st.by.map(p => esc(GPS[p] || p)).join(' · ')}</span></span></a>
    ${e ? `<button type="button" class="atc-e" data-hedit="${esc(c.id)}" aria-label="Personalizează un șablon pentru ${esc(c.n.toLowerCase())}">${svgI('pen', 22)}</button>` : ''}</li>`;
}
function renderHomeIdeas(){
  const sec = $('idei'), g = $('aiGrid'); if(!sec || !g) return;
  const L = hideas().filter(c => hideaStat(c).tot || (TCON.includes(c.prod) && tplFamOn('c', c.prod) && !TP.c[c.prod])); sec.hidden = !tplOn() || !L.length; if(sec.hidden) return;
  const G = (CFG.home || {}).igrp || [], grps = G.map((n, i) => [i, n, L.filter(c => c.g === i).length]).filter(x => x[2]);
  if(HI.g >= 0 && !grps.some(x => x[0] === HI.g)) HI.g = -1;
  $('aiSub').textContent = `Ambalaje gata desenate pentru ${L.length} de tipuri de afaceri, cu fotografii reale. Alegi afacerea, apoi un șablon, și îl personalizezi pas cu pas.`;
  $('aiTabs').innerHTML = `<button type="button" class="chip" data-higrp="-1" aria-pressed="${HI.g < 0}">Toate <small>${L.length}</small></button>` + grps.map(([i, n, k]) => `<button type="button" class="chip" data-higrp="${i}" aria-pressed="${HI.g === i}">${esc(n)} <small>${k}</small></button>`).join('')
    + `<label class="ai-sel"><span>Domeniul</span><select class="sel" id="aiSel"><option value="-1">Toate afacerile (${L.length})</option>${grps.map(([i, n, k]) => `<option value="${i}" ${HI.g === i ? 'selected' : ''}>${esc(n)} (${k})</option>`).join('')}</select></label>`;
  let V = HI.g >= 0 ? L.filter(c => c.g === HI.g) : L;
  if(HI.g < 0 && !HI.all){                                                           // „Toate”: câte una din fiecare grupă, pe rând
    const by = grps.map(([i]) => L.filter(c => c.g === i)), out = []; for(let j = 0; out.length < L.length; j++) for(const l of by) if(l[j]) out.push(l[j]);
    V = out.slice(0, HMQ.matches ? 8 : 12);
  }
  g.innerHTML = V.map(hideaCard).join(''); liveScan(g);
  $('aiMore').innerHTML = HI.g < 0 && !HI.all && L.length > V.length ? `<button type="button" class="btn" data-hiall>Arată toate cele ${L.length} de afaceri</button>` : '';
  // ideile care au doar sigle din colecție (de ex. Pet shop): colecția produsului se încarcă abia când secțiunea ajunge pe ecran
  const need = [...new Set(V.filter(c => !hideaPick(c) && TCON.includes(c.prod) && !TP.c[c.prod]).map(c => c.prod))];
  if(!need.length) return;
  const go = () => Promise.all(need.map(tplConLoad)).then(() => { HI.st.clear(); if(VIEW_NOW === 'alege') renderHomeIdeas(); });
  if(HI.io) HI.io.disconnect();
  if('IntersectionObserver' in window){ HI.io = new IntersectionObserver(es => { if(es.some(x => x.isIntersecting)){ HI.io.disconnect(); go(); } }, {rootMargin:'400px'}); HI.io.observe(g); } else go();
}
/* subsolul: linkurile către ideile de afaceri (pe server le pune index.php, cu paginile afaceri.php; aici, în aplicație) */
function renderFootIdeas(){
  if(document.querySelector('.ef-idei') || !tplOn()) return;
  const L = hideas(), at = document.querySelector('.ef .bot'); if(!L.length || !at) return;
  at.insertAdjacentHTML('beforebegin', `<div class="wrap"><nav class="ef-idei" aria-label="Idei de afaceri"><h4>Ambalaje personalizate pentru</h4><p>${L.map(c => `<a href="#idee-${esc(String(c.id).replace(/^i-/, ''))}" data-hcat="${esc(c.id)}">${esc(c.n)}</a>`).join('')}</p></nav></div>`);
}
function renderHome(){ renderHomeHero(); renderHomeProds(); renderHomeCats(); renderHomeIdeas(); renderFootIdeas(); }

/* ---------- evenimente ---------- */
ROOT.addEventListener('submit', e => { if(e.target.id !== 'ahQ') return; e.preventDefault(); galSearch($('ahQi').value); });
ROOT.addEventListener('change', e => { if(e.target.id === 'aiSel'){ HI.g = +e.target.value; HI.all = false; renderHomeIdeas(); $('aiSel').focus(); } });
ROOT.addEventListener('click', async e => {
  const hc = e.target.closest('[data-hcat]'); if(hc){ e.preventDefault(); galCat(hc.dataset.hcat); return; }
  const hg = e.target.closest('[data-higrp]'); if(hg){ HI.g = +hg.dataset.higrp; HI.all = false; renderHomeIdeas(); return; }
  if(e.target.closest('[data-hiall]')){ HI.all = true; renderHomeIdeas(); const f = document.querySelector('#aiGrid .aic:nth-child(13) a'); if(f) f.focus({preventScroll:true}); return; }
  const hp = e.target.closest('[data-hprod]');                                      // v3.6: produsul (prima pagină, meniul Ambalaje) → șabloanele lui
  if(hp){ e.preventDefault(); const m = $('hAmbM'); if(m){ m.hidden = true; $('hAmb').setAttribute('aria-expanded', 'false'); } $('nav').classList.remove('open'); $('burger').setAttribute('aria-expanded', 'false');
    galProd(hp.dataset.hprod); return; }
  const ms = e.target.closest('[data-mstart]');                                     // produsele din meniul Ambalaje și din meniul de pe telefon
  if(ms){ e.preventDefault(); const m = $('hAmbM'); if(m){ m.hidden = true; $('hAmb').setAttribute('aria-expanded', 'false'); } $('nav').classList.remove('open'); $('burger').setAttribute('aria-expanded', 'false');
    await newProject(ms.dataset.mstart); location.hash = '#editor'; return; }
  const he = e.target.closest('[data-hedit]');
  if(he){ e.preventDefault(); const c = hcatById(he.dataset.hedit), en = c && hcatPick(c); if(!en){ galCat(he.dataset.hedit); return; }
    he.disabled = true; try{ await tplOpen(en, {prod:c.prod}); }finally{ he.disabled = false; } return; }
  const hf = e.target.closest('[data-hfav]');
  if(hf){ e.preventDefault(); const c = hcatById(hf.dataset.hfav), en = c && hcatPick(c); if(!en) return;
    const on = favToggle(en.k); toast(on ? `Am salvat la favorite un șablon pentru ${c.n.toLowerCase()}. Îl găsești în Șabloane, la Favorite.` : 'Am scos șablonul de la favorite.'); return; }
  const fv = e.target.closest('[data-fav]');
  if(fv){ e.preventDefault(); e.stopPropagation(); const on = favToggle(fv.dataset.fav); if(GAL.fav && !on && VIEW_NOW === 'modele') galRender(); return; }
  // meniul „Ambalaje” din antet
  const am = e.target.closest('#hAmb');
  if(am){ const m = $('hAmbM'), o = m.hidden; m.hidden = !o; am.setAttribute('aria-expanded', o); return; }
  if(!e.target.closest('#hAmbM')){ const m = $('hAmbM'); if(m && !m.hidden){ m.hidden = true; $('hAmb').setAttribute('aria-expanded', 'false'); } }
  else if(e.target.closest('a')){ $('hAmbM').hidden = true; $('hAmb').setAttribute('aria-expanded', 'false'); }
});
document.addEventListener('keydown', e => { if(e.key === 'Escape'){ const m = $('hAmbM'); if(m && !m.hidden){ m.hidden = true; $('hAmb').setAttribute('aria-expanded', 'false'); $('hAmb').focus(); } } });
