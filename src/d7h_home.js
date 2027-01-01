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
const hcatById = id => ((CFG.home || {}).cats || []).find(c => c.id === id) || null;
/* șabloanele unei categorii: după domeniile ei (dacă are), pe produsul ales */
function hcatList(c, prod){ const S = new Set(c.secs || []); return tplList(prod || c.prod).filter(e => !S.size || S.has(e.sec)); }
/* șablonul pe care îl deschide creionul: cel din administrare sau un șablon ilustrat cu textele editabile, pe o folie apropiată de poza categoriei */
function hcatPick(c){
  if(c.tk){ const e = tplEntry(c.tk); if(e && tplFits(e, CFG.products[e.prod] || {})) return e; }
  const L = hcatList(c); if(!L.length) return null;
  const ed = L.filter(e => e.src === 'm'), pool = ed.length ? ed : L;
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
function tplMatch(e, stems){ if(!stems.length) return true; const h = fold(`${e.brand} ${e.sec} ${grpName(e.grp)} ${e.id} ${e.style || ''}`); return stems.every(s => h.includes(s)); }
function galSearch(q){
  q = String(q || '').trim().slice(0, 60);
  Object.assign(GAL, {q, cat:'', grp:-1, sec:'', src:'', n:0, fav:false});
  const st = qStems(q);
  // produsul cu cele mai multe rezultate; folia la rolă și colțarele doar dacă au clar mai multe (de obicei se caută sacoșe și plicuri)
  if(st.length){ let best = GAL.prod, bn = -1; for(const p of tplAllProds()){ const n = tplList(p).filter(e => tplMatch(e, st)).length * (p === 'folie' || p === 'coltar' ? .5 : 1); if(n > bn){ bn = n; best = p; } } GAL.prod = best; }
  if(location.hash === '#sabloane' && VIEW_NOW === 'modele') renderModele(); else location.hash = '#sabloane';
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
    return `<a class="pc apt" href="#editor" data-start="${k}" aria-label="${esc(l)}"><span class="apti" style="--b:${esc(P.bg || '#f1ede7')}">${src ? `<img src="${src}" alt="" width="340" height="316" loading="lazy" decoding="async">` : `<img data-card="${k}" alt="">`}</span><b><span class="apl">${esc(l)}</span><span class="aps" aria-hidden="true">${esc(s)}</span></b></a>`; };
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
    : e ? `<span class="atc-r" style="--t:${esc(tint(e))}">${tplProdSvg(e)}</span>` : '';
  return `<div class="atc${c.m ? ' m' : ''}">
    <a class="atc-a" href="#sabloane" data-hcat="${esc(c.id)}"><span class="atc-i">${art}</span><span class="atc-n">${esc(c.n)}</span></a>
    ${e ? `<button type="button" class="atc-f" data-hfav="${esc(c.id)}" aria-pressed="${!!fav}" aria-label="Salvează la favorite un șablon pentru ${esc(c.n.toLowerCase())}">${svgI('heart', 20)}</button>
    <button type="button" class="atc-e" data-hedit="${esc(c.id)}" aria-label="Personalizează un șablon pentru ${esc(c.n.toLowerCase())}">${svgI('pen', 22)}</button>` : ''}</div>`;
}
const HC = {io:null};
function renderHomeCats(){
  const g = $('atGrid'); if(!g) return;
  if(!tplOn()){ g.innerHTML = ''; return; }
  const L = hcats();
  g.innerHTML = L.map(hcatCard).join('');
  // categoriile care au doar sigle din colecție (de ex. Pet shop): colecția produsului se încarcă abia când secțiunea ajunge pe ecran
  const need = [...new Set(L.filter(c => !hcatPick(c) && TCON.includes(c.prod) && !TP.c[c.prod]).map(c => c.prod))];
  if(!need.length) return;
  const go = () => Promise.all(need.map(tplConLoad)).then(() => { if(VIEW_NOW === 'alege') renderHomeCats(); });
  if(HC.io) HC.io.disconnect();
  if('IntersectionObserver' in window){ HC.io = new IntersectionObserver(es => { if(es.some(x => x.isIntersecting)){ HC.io.disconnect(); go(); } }, {rootMargin:'400px'}); HC.io.observe(g); } else go();
}
function renderHome(){ renderHomeHero(); renderHomeProds(); renderHomeCats(); }

/* ---------- evenimente ---------- */
ROOT.addEventListener('submit', e => { if(e.target.id !== 'ahQ') return; e.preventDefault(); galSearch($('ahQi').value); });
ROOT.addEventListener('click', async e => {
  const hc = e.target.closest('[data-hcat]'); if(hc){ e.preventDefault(); galCat(hc.dataset.hcat); return; }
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
