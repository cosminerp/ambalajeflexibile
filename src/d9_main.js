
/* ===================== MODELE DE PORNIRE (ca în machetă) ===================== */
const SAMPLES = {
  plic:{film:'alb', name:'Plic Cutiuța', brand:{name:'cutiuța', slogan:'Cadouri livrate acasă', font:'Baloo 2', i1:'roz', i2:'bleumarin', icon:'gift', phone:'', web:''}, tpl:'mare'},
  maieu:{film:'alb', name:'Sacoșă Livada', brand:{name:'livada', slogan:'Fructe proaspete în fiecare zi', font:'Shrikhand', i1:'verdei', i2:'rosu', icon:'apple', phone:'', web:''}, tpl:'mare'},
  banana:{film:'alb', name:'Sacoșă Iris', brand:{name:'iris', slogan:'Flori și aranjamente', font:'Playfair Display', i1:'violet', i2:'verde', icon:'flower', phone:'', web:''}, tpl:'vesel'},
  sac:{film:'alb', name:'Sac Brutăria Veche', brand:{name:'Brutăria Veche', slogan:'Pâine caldă în fiecare dimineață', font:'Lobster', i1:'maro', i2:'portocaliu', icon:'bread', phone:'', web:''}, tpl:'mare'},
  menajer:{film:'alb', name:'Sac menajer', brand:{name:'', slogan:'', font:'Montserrat', i1:'verdei', i2:'verdei', icon:'recycle', phone:'', web:''}, tpl:'iconmare'},
  snur:{film:'negru', name:'Sac menajer cu șnur', brand:{name:'', slogan:'', font:'Montserrat', i1:'alb', i2:'alb', icon:'recycle', phone:'', web:''}, tpl:'iconmare'},
  coltar:{film:'alb', name:'Colțar Lipia Caldă', brand:{name:'Lipia Caldă', slogan:'Shaorma și wrapuri la jar', font:'Anton', i1:'rosu', i2:'portocaliu', icon:'flame', phone:'', web:''}, tpl:'mare'},
  folie:{film:'alb', name:'Folie pentru cadouri', brand:{name:'', slogan:'', font:'Montserrat', i1:'bordo', i2:'bordo', icon:'heart', phone:'', web:''}, tpl:'model'}
};
TPLS.push(
  {id:'mare', n:'Nume mare și iconiță', f:(pr,b) => {
    const out = [];
    const t = mkText(b.name || 'Firma ta', {size:Math.min(pr.w/3.6, pr.h/4.5), ink:b.i1, font:b.font, weight:['Baloo 2','Montserrat','Poppins','Nunito','Inter','Raleway'].includes(b.font) ? 800 : 400}); t.set({left:pr.x+pr.w/2, top:pr.y+pr.h*0.24});
    if(t.width*t.scaleX > pr.w*0.9) t.scale(pr.w*0.9/t.width);                   // numele lungi se micșorează până încap
    out.push(t);
    const ic = iconObj(b.icon, b.i2); ic.scaleToHeight(pr.h*0.42); ic.set({left:pr.x+pr.w/2, top:pr.y+pr.h*0.66}); out.push(ic);
    if(b.slogan){ const s = mkText(b.slogan, {size:Math.min(7, pr.w/28), ink:b.i1, font:'Montserrat', weight:700}); s.set({left:pr.x+pr.w/2, top:pr.y+pr.h*0.94}); out.push(s); }
    return out;
  }},
  {id:'iconmare', n:'O iconiță mare', f:(pr,b) => { const ic = iconObj(b.icon, b.i1); ic.scaleToHeight(Math.min(pr.w, pr.h)*0.62); ic.set({left:pr.x+pr.w/2, top:pr.y+pr.h/2}); return [ic]; }}
);

document.addEventListener('click', e => {
  if(e.target.closest('#qRetry')){ QST.err = ''; refreshPrice(); }
  if(e.target.closest('#shipRetry')){ readCerere(); ensureShip(true); }
});
/* ===================== RUTARE ===================== */
const VIEWS = ['alege','modele','editor','preview','cerere','oferta','plata','comanda','proiecte','clienti','aprobare','cos','grup'];
let VIEW_NOW = '';
async function route(){
  const h = location.hash.replace('#','') || 'alege';
  let [v, n] = h.split(/-(.+)/);
  if(v === 'sabloane') v = 'modele';                                               // #sabloane (numele din antet) = galeria
  let deep = null;                                                                 // v3.5: linkuri directe: #sablon-A2-SB-0004 (șablonul deschis), #idee-brutarii (afacerea)
  if(v === 'sablon' || v === 'idee'){ deep = {t:v, a:String(n || '').slice(0, 40)}; v = 'modele'; n = ''; }
  const view = VIEWS.includes(v) ? v : 'alege';
  if(view === 'modele' && !tplOn()){ location.hash = '#alege'; return; }
  for(const x of VIEWS) $('v-'+x).hidden = x !== view;
  if(view !== 'modele' && dlg.open && dlg.className === 'tpv') closeDlg();         // v3.6.1: previzualizarea unui șablon nu rămâne peste alt ecran (Înapoi, linkuri)
  if(VIEW_NOW !== view && Date.now() - toastAt > 600) hideToast();
  if(view !== 'editor' && $('edgrid').dataset.sheet === 'on') setSheet(false);
  if(view === 'cerere' && VIEW_NOW !== 'cerere') SHIP = {key:'', r:null};
  VIEW_NOW = view; ROOT.dataset.view = view;
  document.querySelectorAll('.eh2 a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#alege' && ['alege','editor','preview','cerere'].includes(view)));
  $('crumbT').textContent = {modele:'Șabloane', proiecte:'Proiectele mele', oferta:'Comanda', plata:'Plata', comanda:'Comanda', clienti:'Clienți', aprobare:'Bun de tipar de aprobat', cos:'Coșul', grup:'Comanda'}[view] || '';
  clChip();
  $('nav').classList.remove('open'); $('burger').setAttribute('aria-expanded', 'false');
  if(!ROOT.dataset.embed) window.scrollTo(0, 0);
  if(view === 'alege') renderAlege();
  if(view === 'modele'){
    if(deep && deep.t === 'idee'){ const c = hcatById('i-' + deep.a) || hcatById(deep.a); if(c) Object.assign(GAL, {cat:c.id, prod:c.prod, q:'', grp:-1, sec:'', src:'', n:0, fav:false}); }
    let te = null;
    if(deep && deep.t === 'sablon'){ const id = deep.a.toUpperCase(); te = /^A2-/.test(id) ? tplEntry('m:' + id) : (await tplEntryAsync('c:' + id) || tplEntry('o:' + deep.a)); if(te && tplAllProds().includes(te.prod)) GAL.prod = te.prod; }
    renderModele(n);
    if(te){ tplPreview(te); } else if(deep && deep.t === 'sablon') toast('Șablonul din link nu mai este în galerie. Alege altul de aici.');
  }
  if(view === 'editor'){ requestAnimationFrame(() => { layoutPanes(); cv().renderAll(); }); }
  if(view === 'preview') renderPreview();
  if(view === 'cerere'){ if(!S.prod){ location.hash = '#editor'; return; } renderCerere(); }       // semnătura și acordurile țin de revizie (ensureProof)
  if(view === 'proiecte') renderProiecte();
  if(view === 'clienti') renderClienti();
  if(view === 'aprobare') renderAprobare(n);
  if(view === 'cos') renderCos();
  if(view === 'grup') renderGrup(n);
  seoTitle(view);
  if(view !== 'cerere' && view !== 'cos' && view !== 'grup' && view !== 'editor') CR.cart = false;
  if(['oferta','plata','comanda','alege','grup'].includes(view)) refreshProjN();             // „Comenzile mele” apare după prima comandă
  if(view === 'oferta' || view === 'plata' || view === 'comanda'){
    let o = null; try{ o = await DB.getOrder(n); }catch(e){}
    if(!o){ $('v-'+view).querySelector('.body,.wrap.body').innerHTML = '<div class="card cb">Nu am găsit această comandă.</div>'; return; }
    if(view === 'oferta') renderOferta(o);
    if(view === 'plata') renderPlataDemo(o);
    if(view === 'comanda') renderComanda(o);
  }
}
addEventListener('hashchange', route);
/* titlul și descrierea paginii după ecran (filele browserului, istoricul, motoarele de căutare care rulează pagina) */
const SEO0 = {t:document.title, d:(document.querySelector('meta[name=description]') || {}).content || ''};
function seoTitle(view){
  const md = document.querySelector('meta[name=description]');
  let t = SEO0.t, d = SEO0.d;
  if(view === 'modele'){ const c = GAL.cat && hcatById(GAL.cat); t = c ? `Șabloane de ambalaje pentru ${c.n.toLowerCase()} · Ambalab` : `Șabloane editabile: ${(GPN[GAL.prod] || 'ambalaje').toLowerCase()} · Ambalab`;
    d = c ? `Șabloane gata desenate pentru ${c.n.toLowerCase()}: le personalizezi cu numele firmei, sigla și culorile tale și vezi prețul pe loc.` : `Peste 7.000 de șabloane editabile pentru ambalaje personalizate, grupate pe afaceri. Le personalizezi pas cu pas și vezi prețul pe loc.`; }
  else if(view === 'editor') t = `${S.name || 'Ambalajul tău'} · Designer Ambalab`;
  else if(view === 'preview') t = `Previzualizare: ${S.name || 'ambalajul tău'} · Ambalab`;
  else if(view !== 'alege'){ const c = $('crumbT').textContent; if(c) t = `${c} · Ambalab`; }
  document.title = t; if(md) md.content = d;
}

/* ===================== PROIECTE: nou, deschide, duplică ===================== */
/* numele proiectului urmează produsul până când clientul îl schimbă */
const NAMEP = {plic:'Plic', maieu:'Sacoșă', banana:'Sacoșă', sac:'Sac', menajer:'Sac menajer', snur:'Sac menajer cu șnur', folie:'Folie', coltar:'Colțar'};
/* numele proiectului: produsul + numele firmei (cel scris în șablon, dacă e un șablon pe ambalaj; altfel cel din datele firmei) */
function autoName(){
  const st = S.tpl && (S.tpl.f || S.tpl.b), e = st && st.k && typeof tplEntry === 'function' ? tplEntry(st.k) : null;
  const b = String((st && st.ov && st.ov.brand) || (e && e.src === 'm' && e.brand) || S.brand.name || '').trim();
  return (NAMEP[S.prod] || CFG.products[S.prod].n) + (b ? ' ' + b.charAt(0).toUpperCase() + b.slice(1) : ''); }
async function newProject(prod, opts={}){
  const P = CFG.products[prod], sm = SAMPLES[prod] || {};
  if(typeof realvSet === 'function') realvSet(false);
  H.f.busy++; H.b.busy++; C.f.clear(); C.b.clear(); H.f.busy--; H.b.busy--;
  Object.assign(S, P.d, {prod, qty:opts.qty || P.moq, btd:false, legalInk:'', custom:[], side:'f', verso:false, sides:1, brandSample:!opts.blank, tpl:{}});
  VWM = 'one';
  if(sm.film && P.films.includes(sm.film)) S.film = sm.film;
  S.brand = Object.assign({}, S.brand, sm.brand || {});
  S.name = sm.name || P.n; S.nameAuto = true;
  setSide('f', true);                                                              // forțat: S.side e deja „f”, dar panoul versoului putea fi afișat
  CUR = {id:'', created:Date.now(), rev:0, clientId:CLNEXT || 0}; CLNEXT = 0; PRISTINE = ""; PRISTINE_SET = true;
  if(CUR.clientId && CLNM[CUR.clientId]){ S.name = `${PSHORT[prod] || P.n} pentru ${CLNM[CUR.clientId]}`.slice(0, 60); S.nameAuto = false; }
  clChip();
  layoutPanes();
  if(!opts.blank && sm.tpl){ await fontsOk(); const t = TPLS.find(x => x.id === sm.tpl); if(t) applyTpl(t, 'f'); }
  syncLegal();
  H.f.u = [snap('f')]; H.b.u = [snap('b')]; H.f.r = []; H.b.r = [];
  $('pName').value = S.name;
  $('hint').textContent = 'Model de pornire: înlocuiește numele și grafica cu ale tale.';
  RT = 'logo'; $('edgrid').dataset.mtab = 'design'; renderRight(); changed();
}
async function openProject(id, copy){
  const p = await DB.getProject(id);
  if(!p || !p.design){ toast('Proiectul nu mai are grafica salvată.'); return; }
  if(typeof realvSet === 'function') realvSet(false);
  await loadDesign(p.design);
  CUR = copy ? {id:await DB.nextId(), created:Date.now(), rev:0, clientId:p.clientId || 0} : {id:p.id, created:p.created, orderN:p.orderN, rev:p.rev || 0, clientId:p.clientId || 0};
  clChip();
  if(copy){ S.name = S.name + ' (copie)'; }
  $('pName').value = S.name;
  location.hash = '#editor'; changed();
}
function loadDesign(d){
  return new Promise(res => {
    S.tpl = {}; Object.assign(S, d.S); if(S.verso === undefined) S.verso = S.sides === 2; if(S.filmHex) setCustomFilm(S.filmHex); S.side = 'f'; setSide('f', true);
    if(S.film === 'albnegru'){ S.film = 'alb'; S.filmIn = 'negru'; }                          // proiecte salvate înainte de v1.5
    if(S.prod === 'menajer' && S.var === 'snur' && CFG.products.snur) S.prod = 'snur';     // înainte de v3.1, sacul cu șnur era o variantă a sacului menajer
    if(d.S.nameAuto === undefined) S.nameAuto = false;
    // proiecte vechi: plicul se face acum doar coextrudat; schimbarea e vizibilă (comenzile deja plasate rămân neschimbate)
    { const P = CFG.products[S.prod]; if(P && !P.mats.includes(S.mat)){ const was = S.mat; S.mat = P.kind === 'plic' && /^r/.test(was) && P.mats.includes('rcoex') ? 'rcoex' : P.d.mat; setTimeout(() => toast(P.kind === 'plic' ? `Plicul se produce acum doar din folie coextrudată: am trecut proiectul de pe ${matShort(was)} pe ${matShort(S.mat)}. Verifică prețul înainte de comandă.` : `Materialul ales nu mai este disponibil: am trecut pe ${matShort(S.mat)}.`, 8000), 400); } }
    fixFilmIn();
    layoutPanes();
    let n = 2; const done = () => { if(--n) return; for(const k of ['f','b']){ H[k].u = [snap(k)]; H[k].r = []; } repaintAll(); renderRight(); changed(); res(); };
    loadSide('f', d.f, done); loadSide('b', d.b, done);
  });
}
let FONTS_OK = null;
function fontsOk(){
  if(!FONTS_OK) FONTS_OK = Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 3000))]).then(() => Promise.race([Promise.all(FONTS.flatMap(f => [400, 600, 700, 800].map(w => document.fonts.load(`${w} 20px "${f}"`, RO_TXT).catch(() => {})))), new Promise(r => setTimeout(r, 2500))])).then(() => fabric.util.clearFabricFontCache());
  return FONTS_OK;
}

/* ===================== EVENIMENTE: NAVIGARE ȘI PAGINI ===================== */
ROOT.addEventListener('click', e => {                                           // fișa tehnică: de pe card (nu pornește editorul) sau din previzualizare
  const sb = e.target.closest('[data-tsheet]'); if(sb){ e.preventDefault(); e.stopPropagation(); sheetDialog(sb.dataset.tsheet); return; }
  const sp = e.target.closest('[data-sheetpdf]'); if(sp){ e.preventDefault(); sp.disabled = true; sheetPdf(prodSheet(sp.dataset.sheetpdf)).catch(er => toast('Nu am putut genera PDF-ul: ' + er.message)).finally(() => { sp.disabled = false; }); return; }
  if(e.target.closest('#sheetPdf')){ const b = e.target.closest('#sheetPdf'); b.disabled = true;
    (async () => { await outlineTexts().catch(() => false); const o = curSheet(); clearOutlines(); await sheetPdf(o, S.name); })().catch(er => { clearOutlines(); toast('Nu am putut genera PDF-ul: ' + er.message); }).finally(() => { b.disabled = false; }); }
}, true);
ROOT.addEventListener('click', e => { const b = e.target.closest('[data-scroll]'); if(!b) return; e.preventDefault();
  const go = () => { const t = $(b.dataset.scroll); if(t) t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block:'start'}); };
  if(VIEW_NOW !== 'alege'){ location.hash = '#alege'; setTimeout(go, 120); } else go(); });
/* butonul mare de pe prima pagină: sacoșă maieu, direct la încărcarea siglei */
ROOT.addEventListener('click', async e => { const h = e.target.closest('[data-hero]'); if(!h) return; e.preventDefault();
  const pick = () => $('fileIn').click(); await newProject(h.dataset.hero); location.hash = '#editor'; openTool('logo'); setTimeout(pick, 60); });
ROOT.addEventListener('click', async e => {
  const a = e.target.closest('[data-start],[data-go],[data-new],[data-open],[data-dup],[data-pmenu],[data-pf],[data-pv],[data-pvv],[data-pvd],[data-tip],[data-dm]');
  if(!a) return;
  const d = a.dataset;
  if(d.start){ e.preventDefault(); await newProject(d.start); location.hash = '#editor'; }
  else if(d.go === 'cerere'){ e.preventDefault(); goBuy(); }
  else if(d.new){ location.hash = '#alege'; }
  else if(d.open) openProject(d.open);
  else if(d.dup) openProject(d.dup, true);
  else if(d.pmenu){ if(confirmDel(a)) { await DB.deleteProject(d.pmenu); renderProiecte(); } }
  else if(d.pf){ PF = d.pf; renderProiecte(); }
  else if(d.pv){ PVMODE = d.pv; renderPreview(); }
  else if(d.pvv){ PVVIEW = d.pvv; renderPreview(); }
  else if(d.pvd !== undefined){ PVDIMS = !PVDIMS; renderPreview(); }
  else if(d.tip){ readCerere(); CR.tip = d.tip; renderCerere(); }
  else if(d.dm){ readCerere(); CR.delivery = d.dm; renderCerere(); }
});
ROOT.addEventListener('click', async e => {
  const ca = e.target.closest('[data-codeapply]'), cdl = e.target.closest('[data-codedel]'), di = e.target.closest('[data-dist]'), pm = e.target.closest('[data-paym]');
  if(ca){ const inp = ca.parentElement.querySelector('[data-codein]'); S.code = (inp ? inp.value : '').trim().toUpperCase(); if(VIEW_NOW === 'cerere') readCerere(); saveCur(); refreshPrice(); return; }
  if(cdl){ S.code = ''; saveCur(); refreshPrice(); return; }
  if(di){ e.preventDefault(); distDialog(); return; }
  if(pm){ readCerere(); CR.pay = pm.dataset.paym; document.querySelectorAll('[data-paym]').forEach(b => { b.setAttribute('aria-checked', b === pm); }); renderCrSum(); return; }
  const pf = e.target.closest('#pfDl');
  if(pf){ pf.disabled = true; try{ const o = await DB.getOrder(pf.dataset.n); await saveFile(await proformaPdf(o), `Factura proforma PF-${o.n}.pdf`, 'application/pdf'); }catch(er){ toast(er.message); } pf.disabled = false; }
});
ROOT.addEventListener('keydown', e => { const ci = e.target.closest && e.target.closest('[data-codein]'); if(ci && e.key === 'Enter'){ e.preventDefault(); ci.parentElement.querySelector('[data-codeapply]').click(); } });
$('dlgB').addEventListener('submit', async e => {
  if(e.target.id !== 'distF') return; e.preventDefault();
  const b = e.target.querySelector('button[type=submit]'); b.disabled = true; $('dErr').textContent = '';
  try{ await DB.login($('dMail').value.trim(), $('dPass').value); closeDlg(); await afterDist(true); toast(DIST ? `Ai intrat în contul ${DIST.firma}. Vezi acum prețurile tale de distribuitor.` : `Ai intrat în cont: ${USER ? USER.name || USER.email : ''}.`, 6000); }
  catch(er){ $('dErr').textContent = er.message; b.disabled = false; }
});
$('dlgB').addEventListener('click', async e => { if(e.target.id === 'distOut'){ await DB.logout(); closeDlg(); await afterDist(true); toast('Ai ieșit din cont. Vezi prețurile publice.'); if(VIEW_NOW === 'clienti') renderClienti(); } });
/* după intrarea sau ieșirea din contul de distribuitor: prețurile, metodele de plată și prețurile „de la” se refac */
async function afterDist(changedAcct){
  if(API){ try{ const c = await DB.config(); if(c){ if(c.cfg) CFG.fromPrice = c.cfg.fromPrice; PAY = c.pay; SELLER = c.seller; DIST = c.dist; } }catch(er){} }
  // proiectele nu se amestecă între conturi: proiectul deschis continuă ca proiect nou în contul nou, originalul rămâne unde era
  if(changedAcct && CUR.id){ CUR = {id:'', created:Date.now(), rev:0, clientId:0}; PRISTINE = ''; saveCur(); }
  refreshProjN();
  for(const k in CARDP) delete CARDP[k];
  CR.distFill = 0; renderDist(); refreshPrice();
  if(VIEW_NOW === 'alege') renderAlege(); if(VIEW_NOW === 'cerere') renderCerere();
}
function confirmDel(btn){ if(btn.dataset.sure){ return true; } btn.dataset.sure = 1; btn.textContent = 'Șterg?'; btn.style.width = 'auto'; btn.style.padding = '0 10px'; btn.style.borderRadius = '999px'; btn.style.background = '#e6332a'; btn.style.color = '#fff'; setTimeout(() => { delete btn.dataset.sure; btn.textContent = '⋯'; btn.removeAttribute('style'); }, 2500); return false; }
$('prBody').addEventListener('input', e => { if(e.target.id === 'pq'){ PQ = e.target.value; clearTimeout(e.target._t); e.target._t = setTimeout(() => { renderProiecte().then(() => { const q = $('pq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }); }, 250); } });
$('prBody').addEventListener('change', e => { if(e.target.id === 'psort'){ PSORT = e.target.value; renderProiecte(); } });
$('prBody').addEventListener('click', async e => { if(e.target.id === 'mlSend'){ const m = $('mlMail').value.trim(); if(!/^\S+@\S+\.\S+$/.test(m)) return toast('Scrie o adresă de e-mail validă.'); try{ await DB.magic(m); toast('Ți-am trimis linkul pe e-mail.'); }catch(er){ toast(er.message); } } });

/* finalizarea comenzii: comanda se creează cu prețul calculat automat, apoi se plătește */
$('crForm').addEventListener('click', async e => {
  if(e.target.closest('#apprOpen')){ apprDialog(); return; }
  if(e.target.closest('#sigClear')){ SIG.has = false; SIG.strokes = []; SIG.rev = ''; SIG.typed = ''; if($('sigType')) $('sigType').value = ''; initSigPad(); batPreview(); sigState(); }
  if(e.target.closest('#sigUndo')){ if(SIG.mode === 'type'){ SIG.typed = ''; if($('sigType')) $('sigType').value = ''; } else SIG.strokes.pop(); SIG.has = sigEnough(); SIG.rev = SIG.has ? PROOF.rev : ''; initSigPad(); batPreview(); sigState(); }
  const sm = e.target.closest('[data-sigm]'); if(sm){ SIG.mode = sm.dataset.sigm; SIG.has = false; SIG.rev = ''; SIG.strokes = []; document.querySelectorAll('[data-sigm]').forEach(b => b.setAttribute('aria-pressed', b === sm)); $('sigW').hidden = SIG.mode === 'type'; $('sigTypeW').hidden = SIG.mode !== 'type'; initSigPad(); batPreview(); sigState(); (SIG.mode === 'type' ? $('sigType') : $('sigPad')).focus(); }
  const bv = e.target.closest('[data-batv]'); if(bv){ const real = bv.dataset.batv === 'real'; document.querySelectorAll('[data-batv]').forEach(b => { b.setAttribute('aria-selected', b === bv); b.tabIndex = b === bv ? 0 : -1; }); $('batImg').hidden = real; $('batReal').hidden = !real; if(real) batRealView(); }
  if(e.target.closest('#batFix')){ toast('Fă modificările în editor; la întoarcere generăm o versiune nouă a bunului de tipar.', 5000); }
  const ck = e.target.closest('[data-ckgo]'); if(ck){ e.preventDefault(); location.hash = '#editor'; setTimeout(() => { setSide('f'); openTool('logo'); }, 300); }
  const st = e.target.closest('[data-coto]'); if(st){ e.preventDefault(); const t = $(st.dataset.coto); if(t){ t.scrollIntoView({block:'start', behavior:'smooth'}); const f = t.querySelector('input,select,textarea,button,canvas'); if(f) f.focus({preventScroll:true}); } }
  if(e.target.closest('#proofRetry')){ ensureProof(true).then(() => { batPreview(); renderCrSum(); }); batPreview(); }
  if(e.target.closest('#batOpen')){ const im = $('batImg'); if(im && im.src) openDlg('Bun de tipar', `<img src="${im.src}" alt="Bunul de tipar" style="width:100%;height:auto;border:1px solid var(--line);border-radius:8px">`); }
  const dl = e.target.closest('#batDl');
  if(dl){ dl.disabled = true; const l = dl.textContent; dl.textContent = 'Pregătim PDF-ul…';
    try{ readCerere(); if(!BATBASE) BATBASE = await batBase(); const buf = await batPdf(batWithSig(BATBASE, batWho())); const u = URL.createObjectURL(new Blob([buf], {type:'application/pdf'}));
      const fn = 'Bun de tipar - ' + (S.name || 'proiect').replace(/[^\p{L}\p{N} _.-]+/gu, '') + '.pdf';
      // în artifact, fișierul se oferă prin platformă (cu confirmare); pe site, descărcare obișnuită
      const D = window.claude && typeof window.claude.use === 'function' ? await window.claude.use('downloads').catch(() => null) : null;
      if(D){ try{ await D.save({filename:fn, data:new Blob([buf], {type:'application/pdf'})}); }catch(x){ if(x && x.code !== 'declined') toast('PDF-ul nu se poate salva aici. Deschide designerul în browser ca să-l descarci.'); } URL.revokeObjectURL(u); }
      else { const a = document.createElement('a'); a.href = u; a.download = fn; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); }
    }catch(er){ toast(er.message); } dl.disabled = false; dl.textContent = l; }
});
$('crForm').addEventListener('input', e => {
  if(e.target.getAttribute && e.target.getAttribute('aria-invalid') === 'true'){ e.target.removeAttribute('aria-invalid'); const fe = $('e-' + e.target.id); if(fe) fe.textContent = ''; }
  if(e.target.id === 'sigType'){ SIG.typed = e.target.value; drawTypedSig(); SIG.has = sigEnough(); SIG.rev = SIG.has ? PROOF.rev : ''; clearTimeout(window.__bw); window.__bw = setTimeout(batPreview, 300); sigState(); return; }
  if(/^c(Nume|Firma)$/.test(e.target.id || '')){ readCerere(); clearTimeout(window.__bw); window.__bw = setTimeout(batPreview, 400); } if(/^c(Oras|Jud)$/.test(e.target.id || '')){ readCerere(); clearTimeout(window.__sh); window.__sh = setTimeout(ensureShip, 500); } });
$('crForm').addEventListener('change', e => { if(e.target.id === 'cJud'){ readCerere(); ensureShip(); } if(e.target.type === 'checkbox' && e.target.checked){ e.target.removeAttribute('aria-invalid'); const fe = $('e-' + e.target.id); if(fe) fe.textContent = ''; } });
$('crSum').addEventListener('click', async e => {
  if(e.target.closest('#crSend')){
    const c = readCerere();
    // câmpurile greșite: marcate (aria-invalid), cu mesajul lângă ele, iar focusul merge pe primul, în ordinea paginii
    document.querySelectorAll('#crF [aria-invalid=true]').forEach(x => x.removeAttribute('aria-invalid')); document.querySelectorAll('#crF .ferr').forEach(x => { x.textContent = ''; }); $('sigW') && $('sigW').classList.remove('bad');
    const mark = (list, msg) => { for(const [id, m] of list){ const el = $(id); if(el && id !== 'sigPad') el.setAttribute('aria-invalid', 'true'); if(id === 'sigPad') $('sigW').classList.add('bad'); const fe = $('e-' + (id === 'sigType' ? 'sigPad' : id)); if(fe) fe.textContent = m; }
      const f = $(list[0][0]); if(f){ f.focus({preventScroll:true}); f.scrollIntoView({block:'center'}); }
      $('crErr').textContent = msg; };
    const err = m => { $('crErr').textContent = m; $('crErr').focus({preventScroll:true}); $('crErr').scrollIntoView({block:'center'}); };
    const bad = [];
    if(CR.tip === 'pj' && !c.firma) bad.push(['cFirma', 'Scrie numele firmei.']);
    if(!c.nume) bad.push(['cNume', 'Scrie persoana de contact.']);
    if((c.tel || '').replace(/\D/g, '').length < 9) bad.push(['cTel', 'Scrie un număr de telefon, de cel puțin 9 cifre.']);
    if(!/^\S+@\S+\.\S+$/.test(c.mail || '')) bad.push(['cMail', 'Scrie o adresă de e-mail validă, de forma nume@firma.ro.']);
    if(CR.delivery !== 'ridicare'){ if(!c.oras) bad.push(['cOras', 'Scrie localitatea.']); if(!c.adr) bad.push(['cAdr', 'Scrie strada și numărul.']); }
    if(bad.length) return mark(bad, bad.length === 1 ? 'Mai ai de completat un câmp, marcat mai sus.' : `Mai ai de completat ${bad.length} câmpuri, marcate mai sus.`);
    if(PROOF.key !== revKey()){ resetApproval(); renderCerere(); return err('Proiectul s-a schimbat. Verifică noua versiune a bunului de tipar și semnează din nou.'); }
    if(!PROOF.id) return err(PROOF.err || 'Bunul de tipar se pregătește. Încearcă din nou peste câteva secunde.');
    if(!SIG.has || SIG.rev !== PROOF.rev) return mark([[SIG.mode === 'type' ? 'sigType' : 'sigPad', 'Semnează bunul de tipar: semnătura aprobă tiparul acestei versiuni.']], 'Semnează bunul de tipar (secțiunea 2).');
    if($('cSample') && !$('cSample').checked) return mark([['cSample', 'Bifează dacă vrei acest model, sau pune sigla ta.']], 'Pe ambalaj e încă modelul de exemplu.');
    if(CFG.products[S.prod].handles && S.thick < 50 && !c.export) return mark([['cExport', 'Confirmă livrarea în afara României sau alege 50 µm.']], 'Sacoșele sub 50 µm nu se pot vinde în România.');
    if(!CR.pay) return err('Alege metoda de plată (secțiunea 3).');
    if(!c.terms) return mark([['cTerms', 'Bifează termenii și condițiile.']], 'Bifează termenii și condițiile.');
    if(!c.gdpr) return mark([['cGdpr', 'Bifează acordul pentru folosirea datelor.']], 'Bifează acordul pentru folosirea datelor.');
    const btn = e.target.closest('#crSend'), label = btn.innerHTML; btn.disabled = true; btn.textContent = 'Pregătim comanda…';
    try{
      /* o comandă din starea curentă a editorului (pentru coș: câte una pe produs, în același grup) */
      const placeOne = async (ex = {}) => {
        const pl = plateList(), thumb = await mockPNG('f', 420);
        btn.textContent = 'Pregătim fișierele de tipar…'; const outlined = await outlineTexts(); await prodPhotoSeps();
        const files = {front:C.f.getObjects().length ? compositeFile('f') : null, back:S.sides === 2 && C.b.getObjects().length ? compositeFile('b') : null,
          plates:pl.map(p => ({side:p.side, ink:p.ink, name:inkById(p.ink)?.n, ref:inkById(p.ink)?.ref, hex:inkHex(p.ink), raster:p.raster, ang:p.ang, w:p.w, h:p.h, svg:plateSvg(p)})), outlined};
        clearOutlines(); clearProdSeps();
        const js = jobSpec(), spec = {prod:S.prod, label:geo().label, mat:S.mat, thick:S.thick, film:S.film, filmHex:js.filmHex, filmIn:js.filmIn, filmInHex:js.filmInHex, var:S.var || '', qty:S.qty, btd:!!S.btd, sides:S.sides === 2 ? 2 : 1, grams:+gramsNow().toFixed(2), inks:[...new Set(pl.map(p => inkHex(p.ink)))],
          imp:(() => { const f = pl.filter(p => p.side==='f').length, b = pl.filter(p => p.side==='b').length; return f && b ? `Față și verso · ${f}+${b} culori` : `${f ? 'Față' : 'Verso'} · ${f||b} ${(f||b)===1?'culoare':'culori'}`; })()};
        btn.textContent = 'Pregătim bunul de tipar…';
        if(!BATBASE) BATBASE = await batBase();
        const bat = b64(await batPdf(batWithSig(BATBASE, batWho())));
        await saveNow();
        const o = await DB.createOrder({bat, batBy:batWho(), projectId:CUR.id, name:S.name, client:Object.assign({tip:CR.tip}, c), delivery:CR.delivery, job:jobSpec(), spec, thumb, files, design:designState(), customInks:S.custom || [], checkout:true, consent:{bat:true, terms:true}, payMethod:CR.pay, code:(PRICE && PRICE.code && PRICE.code.ok) ? PRICE.code.code : '',
          proofId:PROOF.id, sig:$('sigPad').toDataURL('image/png'), signer:{nume:c.nume, firma:CR.tip === 'pj' ? c.firma : ''}, expect:ex.group ? null : {total:CRTOT ? CRTOT.total : null}, group:ex.group || ''});
        CUR.orderN = o.n; await saveNow(true).catch(() => {});      // comanda e deja înregistrată; serverul a legat-o de proiect
        return o;
      };
      if(cartMode()){
        const {gid, g} = await submitCart(c, placeOne, btn);
        Object.assign(PROOF, {key:'', id:0, rev:'', ver:0}); resetApproval();
        if(CRTOT && Math.abs(g.total - CRTOT.total) > 0.005){ location.hash = '#grup-' + gid; toast(`Totalul comenzii s-a actualizat la ${nf(g.total)} lei. Verifică-l înainte de plată.`); return; }
        if(CR.pay !== 'card'){ location.hash = '#grup-' + gid; return; }
        btn.textContent = 'Te ducem la plată…';
        const gr = await DB.groupPay(gid);
        if(gr.redirect){ (window.top || window).location.href = gr.redirect; return; }
        location.hash = '#grup-' + gid; return;
      }
      const o = await placeOne();
      Object.assign(PROOF, {key:'', id:0, rev:'', ver:0}); resetApproval();          // proba semnată s-a consumat: următoarea comandă cere o probă nouă
      if(CR.pay !== 'card'){ location.hash = '#comanda-' + o.n; return; }
      btn.textContent = 'Te ducem la plată…';
      const r = await DB.pay(o.n);
      if(r.redirect){ (window.top || window).location.href = r.redirect; return; }
      location.hash = r.status ? '#comanda-' + o.n : '#plata-' + o.n;
    }catch(er){
      clearOutlines(); clearProdSeps(); btn.disabled = false; btn.innerHTML = label;
      // revizia nu mai e valabilă (altă filă, expirată, folosită, schimbată): cerem o probă nouă și o semnătură nouă
      if(/bunul de tipar|versiune/i.test(er.message)){ Object.assign(PROOF, {key:'', id:0}); resetApproval(); await renderCerere(); }
      else if(/totalul s-a actualizat/i.test(er.message)){ refreshPrice(); }
      err(er.message);
    }
  }
});
/* salvarea imediată (înainte de bunul de tipar, de aprobare sau de comandă): cu aceeași regulă de conflict ca salvarea automată */
async function saveNow(soft){
  clearTimeout(svT); await ensureId(); const thumb = await mockPNG('f', 300); let r;
  try{ r = await DB.saveProject({id:CUR.id, name:S.name, prod:S.prod, label:geo().label, qty:S.qty, created:CUR.created || Date.now(), updated:Date.now(), thumb, orderN:CUR.orderN || null, design:designState(), base:CUR.rev || 0, clientId:CUR.clientId || 0}); }
  catch(e){
    if(e.status === 409 && e.data && e.data.conflict){ if(soft) return; saveConflict(e.data.conflict); throw new Error('Proiectul a fost salvat între timp în altă filă sau pe alt dispozitiv. Alege mai întâi ce versiune păstrezi.'); }
    throw e;
  }
  if(r && r.rev) CUR.rev = r.rev; SAVE.dirty = false; saveLocal(); saveMark('ok');
}
$('ofRight').addEventListener('click', async e => {
  if(e.target.closest('#ofPay')){
    if(($('ofOk') && !$('ofOk').checked) || ($('ofTerms') && !$('ofTerms').checked)){ $('ofErr').textContent = 'Bifează aprobarea bunului de tipar și termenii.'; return; }
    const n = e.target.closest('#ofPay').dataset.n;
    const pb = e.target.closest('#ofPay'); pb.disabled = true;
    try{ const r = await DB.pay(n); if(r.redirect){ (window.top || window).location.href = r.redirect; return; } location.hash = r.status ? '#comanda-' + n : '#plata-' + n; }catch(er){ $('ofErr').textContent = er.message; pb.disabled = false; }
  }
  if(e.target.closest('#ofEdit')){ const pid = e.target.closest('#ofEdit').dataset.pid; openProject(pid, true); toast('Am deschis o copie a proiectului ca s-o poți modifica.'); }
});
$('plLeft').addEventListener('click', async e => { if(e.target.id === 'plDemo'){ const o = await DB.demoPaid(e.target.dataset.n); location.hash = '#comanda-' + o.n; } });

/* ===================== EVENIMENTE: EDITOR ===================== */
$('pName').addEventListener('input', e => { S.name = e.target.value || 'Proiect fără nume'; S.nameAuto = false; saveCur(); });
$('btnPrev').onclick = () => { cv().discardActiveObject(); cv().requestRenderAll(); location.hash = '#preview'; };
$('btnOrder').onclick = () => CART.length ? goCartCheckout() : goBuy();            // cu produse în coș: finalizarea coșului
$('ckline').addEventListener('click', e => { if(e.target.closest('#ckBtn')) showChecks(); });
$('dlgB').addEventListener('click', e => { const a = e.target.closest('[data-ckact]'); if(!a) return;
  if(a.dataset.ckact === 'logo'){ closeDlg(); if(VIEW_NOW !== 'editor') location.hash = '#editor'; setSide('f'); openTool('logo'); setTimeout(() => $('fileIn').click(), 0); }
  if(a.dataset.ckact === 'keep'){ for(const k of ['f','b']) C[k].getObjects().forEach(unSample); S.brandSample = false; closeDlg(); changed(); toast('Am păstrat modelul. Îl vei vedea așa pe bunul de tipar.'); } });
$('voffCopy').onclick = () => { const src = C.f.getObjects().filter(o => o.kind !== 'legal' && o.visible !== false); if(!src.length){ toast('Fața e goală: nu avem ce copia.'); return; }
  versoAsk(src, 'copy').then(ok => { if(!ok) return; setVerso(true, true); const prev = S.side; let n = src.length; const fin = () => { if(--n) return; C.b.requestRenderAll(); flashPane('b'); changed(); toast('Am copiat grafica de pe față pe verso, în același loc.'); };
    for(const o of src) o.clone(cl => { copyProps(o, cl); fixObj(cl); C.b.add(cl); fin(); }, PROPS); if(prev !== S.side) setSide(prev); }); };
$('pLeft').addEventListener('click', e => { if(e.target.closest('#leadBtn')) leadDialog(); if(e.target.closest('#qtyOk')){ const i = $('qtyIn'); S.qty = parseInt(i && i.value) || 0; QTY_CUSTOM = false; changed(); } });
$('zoomv').onclick = () => fitView();
$('burger').onclick = () => { const o = $('nav').classList.toggle('open'); $('burger').setAttribute('aria-expanded', o); };
document.addEventListener('click', e => { if($('nav').classList.contains('open') && !e.target.closest('#nav,#burger')){ $('nav').classList.remove('open'); $('burger').setAttribute('aria-expanded', 'false'); } });
/* La schimbarea produsului sau a dimensiunii, fiecare element pornește de la „intenția” clientului (dsn): mărimea și
   distanța față de centrul zonei de tipar alese de el. Toată compoziția unei fețe se micșorează doar cât să încapă în
   noua zonă și se mută înăuntru dacă iese; pe o zonă mai mare își recapătă mărimea aleasă. Ce mută sau mărește
   clientul devine noua intenție. Înainte micșorarea se aduna la fiecare schimbare și logo-ul ajungea „cât un purice”. */
function relayout(old){
  const g = geo(), eq = (x, y, t) => Math.abs(x - y) <= t;
  for(const k of ['f','b']){
    const a = old.pr[k], b = g.pr[k], c = C[k];
    if(a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h) continue;
    if(c.getActiveObject()) c.discardActiveObject();
    const ax = a.x + a.w/2, ay = a.y + a.h/2, bx = b.x + b.w/2, by = b.y + b.h/2, items = [];
    for(const o of c.getObjects()){
      if(o.kind === 'legal') continue;
      const ct = o.getCenterPoint(), L = o.lay, D = o.dsn;
      let d;
      if(D && L && L.s){
        const moved = !eq(ct.x, L.cx, .01) || !eq(ct.y, L.cy, .01), scaled = !eq(o.scaleX, L.sx, 1e-4) || !eq(o.scaleY, L.sy, 1e-4);
        d = moved || scaled ? {sx:scaled ? o.scaleX/L.s : D.sx, sy:scaled ? o.scaleY/L.s : D.sy, dx:(ct.x - ax - L.hx)/L.s, dy:(ct.y - ay - L.hy)/L.s, aw:D.aw, ah:D.ah} : D;
      } else d = {sx:o.scaleX, sy:o.scaleY, dx:ct.x - ax, dy:ct.y - ay, aw:a.w, ah:a.h};
      /* v3.1: proporțional cu zona de tipar în care a fost gândit designul (marginile rămân aceleași în procente):
         pe un ambalaj mai mare sigla crește, pe unul mai mic scade; înapoi pe primul revine exact cum era */
      const p = d.aw && d.ah ? Math.min(b.w/d.aw, b.h/d.ah) : 1;
      const r = o.getBoundingRect(true, true), f = d.sx/(o.scaleX || 1);
      items.push({o, d, p, w:r.width*f*p, h:r.height*f*p});
    }
    if(!items.length) continue;
    let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
    for(const it of items){ const cx = it.d.dx*it.p, cy = it.d.dy*it.p; x1 = Math.min(x1, cx - it.w/2); x2 = Math.max(x2, cx + it.w/2); y1 = Math.min(y1, cy - it.h/2); y2 = Math.max(y2, cy + it.h/2); }
    const s = Math.min(1, b.w/Math.max(x2 - x1, 1e-6), b.h/Math.max(y2 - y1, 1e-6));   // și, la nevoie, cât să încapă toată compoziția
    const inside = (lo, hi, zlo, zhi) => lo < zlo ? zlo - lo : hi > zhi ? zhi - hi : 0;
    const hx = inside(bx + x1*s, bx + x2*s, b.x, b.x + b.w), hy = inside(by + y1*s, by + y2*s, b.y, b.y + b.h);
    H[k].busy++;
    for(const {o, d, p} of items){
      const t = p*s, nx = bx + d.dx*t + hx, ny = by + d.dy*t + hy;
      o.set({scaleX:d.sx*t, scaleY:d.sy*t});
      o.setPositionByOrigin(new fabric.Point(nx, ny), 'center', 'center'); o.setCoords();
      o.dsn = d; o.lay = {sx:o.scaleX, sy:o.scaleY, cx:nx, cy:ny, s:t, hx, hy};
    }
    H[k].busy--; c.requestRenderAll();
  }
}
/* aceeași culoare de folie pe alt produs (v3.6): aceeași folie dacă produsul o are, altfel nuanța exactă (folie în culoarea aleasă)
   sau, dacă produsul nu are nuanțe la alegere, cea mai apropiată culoare standard; niciodată alb din oficiu */
function filmCarry(prod, film, hex){
  const P = CFG.products[prod], films = (P.films || []).filter(f => CFG.films[f] && !CFG.films[f].old);
  if(films.includes(film) && (film !== 'custom' || /^#[0-9a-f]{6}$/i.test(hex || ''))) return {film, hex:film === 'custom' ? hex : ''};
  const h = film === 'custom' ? hex : (CFG.films[film] || {}).hex; if(!/^#[0-9a-f]{6}$/i.test(h || '')) return {film:films.includes(P.d.film) ? P.d.film : films[0], hex:''};
  const std = films.filter(f => f !== 'custom'); let best = std[0] || P.d.film, bd = 1e9;
  for(const f of std){ const d = dE(lab(hexRgb(h)), lab(hexRgb(CFG.films[f].hex))); if(d < bd){ bd = d; best = f; } }
  if(bd > 14 && films.includes('custom') && !(CFG.films[film] || {}).tr) return {film:'custom', hex:h.toLowerCase()};
  return {film:best, hex:''};
}
function setProduct(patch){
  const old = geo(), was = {film:S.film, hex:S.filmHex};
  Object.assign(S, patch);
  const P = CFG.products[S.prod];
  if(patch.prod){ S.var = ''; Object.assign(S, P.d); if(patch._from){ const f = filmCarry(S.prod, was.film, was.hex); S.film = f.film; if(f.film === 'custom') setCustomFilm(f.hex); } if(S.qty < P.moq || S.qty % P.step || (P.unit === 'kg') !== (CFG.products[patch._from]?.unit === 'kg')) S.qty = P.moq; if(!P.btd) S.btd = false; }   // cantitatea minimă reală, nu o treaptă mai mare
  if(!P.mats.includes(S.mat)) S.mat = P.d.mat;
  S.thick = nearThick(P, S.thick);
  if(P.vars && !P.vars.some(v => v.id === S.var)) S.var = (P.d.var || P.vars[0].id); else if(!P.vars) S.var = '';
  if(P.kind === 'folie'){ S.sides = 1; S.verso = false; }
  if(!P.films.includes(S.film)) S.film = P.d.film;
  const fx = fixFilmIn();
  if(S.size >= P.sizes.length) S.size = P.d.size;
  if(patch.prod && S.nameAuto !== false){ S.name = autoName(); $('pName').value = S.name; }
  relayout(old); layoutPanes(); repaintAll(); syncLegal(); pushHist('f'); pushHist('b'); changed();
}
const filmToast = () => {};
/* exteriorul plicului: dacă interiorul era perechea implicită a vechii culori, trece la perechea implicită a celei noi */
function extFilm(id){ const def = S.filmIn === coexInner(S.prod, S.film); S.film = id; if(def) S.filmIn = coexInner(S.prod, id); filmToast(fixFilmIn()); filmChanged(); }
function filmChanged(){ drawBag(); repaintAll(); changed(); }
$('pLeft').addEventListener('click', e => {
  const t = e.target.closest('button, tr[data-q]'); if(!t || t.disabled) return;
  const d = t.dataset;
  if(t.id === 'qtyAlt'){ QTY_CUSTOM = true; renderLeft(); $('qtyIn').focus(); return; }
  if(t.id === 'priceAll' || t.id === 'matCmp'){ openDlg('Toate prețurile', priceMatrixHtml()); return; }
  if(d.th){ const L = thickList(CFG.products[S.prod]), i = L.indexOf(nearThick(CFG.products[S.prod], S.thick)); setThick(L[clamp(i + (d.th === '+' ? 1 : -1), 0, L.length - 1)]); return; }
  if(d.var){ setProduct({var:d.var}); return; }
  if(d.verso !== undefined){ setVerso(!S.verso); return; }
  if(d.prod && d.prod !== S.prod) setProduct({prod:d.prod, _from:S.prod});
  else if(d.film){ if(d.film === 'custom'){ const ci = $('filmCustom'); if(ci){ ci.click(); } if(!S.filmHex) setCustomFilm(CFG.films.custom.hex); } extFilm(d.film); }
  else if(d.filmin){ if(d.filmin === 'custom'){ const ci = $('filmInCustom'); if(ci){ ci.click(); } if(!S.filmInHex) S.filmInHex = CFG.films.custom.hex; } S.filmIn = d.filmin; fixFilmIn(); filmChanged(); }
  else if(d.q){ S.qty = +d.q; store.set('eld_tiers', 1); changed(); }
  else if(d.mat){ setProduct({mat:d.mat}); }
});
$('pLeft').addEventListener('change', e => {
  const t = e.target;
  if(t.id === 'selSize') setProduct({size:+t.value});
  if(t.id === 'selMat') setProduct({mat:t.value});
  if(t.id === 'thIn'){ setThick(parseInt(t.value) || 50); }
  if(t.id === 'filmCustom'){ setCustomFilm(t.value); extFilm('custom'); }
  if(t.id === 'filmInCustom' && /^#[0-9a-f]{6}$/i.test(t.value)){ S.filmInHex = t.value.toLowerCase(); S.filmIn = 'custom'; fixFilmIn(); filmChanged(); }
  if(t.id === 'qtyIn'){ S.qty = parseInt(t.value) || 0; QTY_CUSTOM = false; changed(); }
  if(t.id === 'btdChk'){ S.btd = t.checked; changed(); toast(t.checked ? `Am adăugat sigla Bags to Door jos și am aplicat reducerea de ${CFG.btdPct}%.` : 'Am scos sigla Bags to Door.'); }
});
$('pLeft').addEventListener('keydown', e => { const tr = e.target.closest('tr[data-q]'); if(tr && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); S.qty = +tr.dataset.q; changed(); } });
$('pLeft').addEventListener('input', e => { if(e.target.id === 'filmCustom'){ setCustomFilm(e.target.value); S.film = 'custom'; drawBag(); const sw = document.querySelector('[data-film="custom"]'); if(sw) sw.style.setProperty('--c', S.filmHex); return; } if(e.target.id === 'qtyIn'){ S.qty = parseInt(e.target.value) || 0; const pb = $('pbox'); refreshPrice(); } });
$('pLeft').addEventListener('toggle', e => { if(e.target.id === 'tierDet') store.set('eld_tiers', e.target.open ? 1 : 0); }, true);

/* panoul din dreapta */
/* pe telefon: setările produsului stau mereu sub ambalaj; uneltele (logo, text, grafică, culori) deschid modul de editare,
   cu ambalajul fix sus și unealta jos. „Gata” te întoarce la pagină. */
/* tabletă și telefon: filele Produs / Design aleg panoul; pe telefon uneltele de design se deschid într-o foaie de jos,
   cu ambalajul vizibil deasupra; „Gata” închide foaia */
/* telefon (și telefon culcat): uneltele și produsul se deschid ca foi de jos, ambalajul rămâne deasupra */
const PHQ = matchMedia('(max-width:760px), (max-height:520px) and (orientation:landscape) and (max-width:1000px)');
const PHONE = () => PHQ.matches;
const DESK = () => innerWidth >= 1180 && !PHONE();
const sheetOn = () => $('edgrid').dataset.sheet === 'on';
function sheetTitle(){
  const t = $('sheetT'); if(!t) return;
  const o = cv().getActiveObject(), m = $('edgrid').dataset.mtab;
  t.textContent = m === 'produs' ? 'Produs și preț' : o ? (o.type === 'activeSelection' ? 'Elemente selectate' : `${KNAME[o.kind] || 'Element'} pe ${S.side === 'f' ? 'față' : 'verso'}`) : (RT === 'sabloane' && S.tpl && S.tpl[S.side] && !TPS.all ? 'Șablonul tău' : RTN[RT] || 'Unelte');
}
function setSheet(on){
  $('edgrid').dataset.sheet = on ? 'on' : 'off'; document.documentElement.classList.toggle('eld-lock', !!on && PHONE());
  if(!on){ cv().discardActiveObject(); cv().requestRenderAll(); $('edgrid').dataset.mtab = 'design'; renderRight(); }
  else { sheetTitle(); renderMTabs(); }
  requestAnimationFrame(() => { layoutPanes(); });
}
function setMTab(m){
  $('edgrid').dataset.mtab = m; renderMTabs(); renderRail(); sheetTitle();
  requestAnimationFrame(() => layoutPanes());
}
/* bara de unelte de pe telefon: Produs, Logo, Text, Șabloane, Altele */
function renderMTabs(){
  const el = $('mtabs'); if(!el) return;
  const a = railOn(), on = sheetOn() || !PHONE();
  const T = [['produs','Produs','sliders','mt'],['logo','Logo','img','rt'],['text','Text','text','rt'],['sabloane','Șabloane','tpl','rt'],['altele','Altele','dots','rt']];
  el.innerHTML = T.map(([k,n,i,t]) => `<button type="button" data-${t}="${k}" aria-pressed="${!!(on && (a === k || (k === 'altele' && ['grafica','culori','straturi','ajutor','altele'].includes(a))))}">${svgI(i,22)}<span>${n}</span></button>`).join('');
}
function openTool(k){
  const c = cv(); if(c.getActiveObject()){ c.discardActiveObject(); c.requestRenderAll(); }
  RT = k; $('edgrid').dataset.mtab = 'design';
  renderRight();
  if(PHONE() && !sheetOn()) setSheet(true); else { sheetTitle(); renderMTabs(); requestAnimationFrame(() => layoutPanes()); }
  $('pRight').scrollTop = 0;
}
function openProd(){
  setMTab('produs');
  if(PHONE() && !sheetOn()) setSheet(true);
  $('pLeft').scrollTop = 0;
}
renderMTabs();
/* butoanele de unelte din afara panoului (bara din stânga, bara de pe telefon, rezumatul produsului) */
$('edgrid').addEventListener('click', e => {
  const t = e.target.closest('[data-rt],[data-mt]'); if(!t || t.closest('#pRight')) return;
  if(t.dataset.mt){ if(PHONE() && sheetOn() && $('edgrid').dataset.mtab === 'produs') setSheet(false); else openProd(); return; }
  const k = t.dataset.rt;
  if(PHONE() && sheetOn() && RT === k && $('edgrid').dataset.mtab === 'design' && !cv().getActiveObject()){ setSheet(false); return; }
  if(k === 'logo' && t.id === 'msumLogo'){ openTool('logo'); setTimeout(() => $('fileIn').click(), 0); return; }
  openTool(k);
});
$('sheetDone').onclick = () => setSheet(false);
/* comutatoarele „Vedere” din panouri: aceleași butoane ca pe masă */
function viewToggle(k){
  if(k === 'prev'){ $('btnPrev').click(); return; }
  $({dim:'dimBtn', grid:'gridBtn', real:'realBtn'}[k]).click();
  refreshCtx();
}
function addPlaced(o){ place(o); RT = RT; }
$('pRight').addEventListener('click', e => {
  const t = e.target.closest('button,[data-layer]'); if(!t) return;
  const d = t.dataset, b = S.brand, c = cv(), o = c.getActiveObject();
  if(d.rt){ openTool(d.rt); return; }
  if(d.viewt){ viewToggle(d.viewt); return; }
  if(t.id === 'hDup'){ dupSel(); return; }
  if(t.id === 'hDel'){ delSel(); return; }
  if(d.gtab){ RT = 'grafica'; GTAB = d.gtab; refreshCtx(); return; }
  if(d.eye !== undefined){ e.stopPropagation(); const ob = c.getObjects()[+d.eye]; if(ob){ ob.visible = ob.visible === false; if(!ob.visible) c.discardActiveObject(); c.requestRenderAll(); pushHist(S.side); renderLayers(); } return; }
  if(d.layer !== undefined){ const ob = c.getObjects()[+d.layer]; if(ob && ob.kind !== 'legal' && ob.visible !== false){ c.setActiveObject(ob); c.requestRenderAll(); renderRight(); } return; }
  if(t.id === 'pick') return $('fileIn').click();
  if(d.addtext){ const x = mkText({t:'Titlul tău', s:'Subtitlu', m:'www.site-ul-tau.ro'}[d.addtext], {size:{t:20, s:10, m:5.5}[d.addtext], weight:{t:900, s:700, m:500}[d.addtext], font:d.addtext === 't' ? b.font : 'Montserrat'}); place(x); return; }
  if(d.msg){ place(mkText(d.msg, {size:9, font:'Montserrat', weight:800})); return; }
  if(d.shape){ place(shape(d.shape, defInk())); return; }
  if(d.icon){ const x = iconObj(d.icon, defInk()); x.scaleToHeight(40); place(x); return; }
  if(d.licon){ b.icon = d.licon; document.querySelectorAll('[data-licon]').forEach(x => x.setAttribute('aria-pressed', x.dataset.licon === b.icon)); renderLogoThumbs(); return; }
  if(d.moreicons !== undefined){ ICON_ALL = !ICON_ALL; refreshCtx(); return; }
  if(d.lfont){ b.font = d.lfont; document.querySelectorAll('[data-lfont]').forEach(x => x.setAttribute('aria-pressed', x.dataset.lfont === b.font)); document.fonts.load(`700 20px "${b.font}"`, RO_TXT).then(() => { fabric.util.clearFabricFontCache(b.font); renderLogoThumbs(); }); return; }
  if(d.logo){ const x = makeLogo(d.logo, b), pr = workPr(S.side); sizeTo(x, pr.w*0.65, pr.h*0.4, pr.x+pr.w/2, pr.y+pr.h/2); if(S.brandSample) markSample(x); addToSide(x); return; }
  if(d.tpl){ const tp = TPLS.find(x => x.id === d.tpl), w = $('tplWhere').value; const has = (w === 'b' ? C.b : C.f).getObjects().some(x => x.kind !== 'legal'); if(has && !t.dataset.ok){ t.dataset.ok = 1; t.lastChild.textContent = 'Apasă din nou: înlocuiește'; setTimeout(() => { delete t.dataset.ok; t.lastChild.textContent = tp.n; }, 2600); return; }
    const doIt = () => { applyTpl(tp, w); toast('Am aplicat șablonul „' + tp.n + '”.'); };
    if(w !== 'f' && needVersoAsk()){ const pv = tp.f(workPr('b'), S.brand); versoAsk(pv, 'add').then(ok => { if(ok){ setVerso(true, true); doIt(); } }); return; }
    doIt(); return; }
  if(t.id === 'qrAdd'){ const x = qrObj($('qrText').value.trim(), $('qrInk').value); x.scaleToWidth(32); place(x); return; }
  if(t.id === 'repGo'){ const from = $('repFrom').value, to = $('repTo').value; if(!from) return; for(const ob of c.getObjects()){ if(ob.kind === 'photo' || ob.kind === 'legal') continue; for(const l of leaves(ob)){ if(l.ink === from) l.ink = to; if(l.sink === from) l.sink = to; } paint(ob); } c.requestRenderAll(); pushHist(S.side); return; }
  if(t.id === 'newInk'){ const ci = addCustomInk($('newHex').value, $('newRef').value.trim() || 'potrivire după mostră'); if(o && o.kind !== 'photo'){ setInk(o, ci.id); c.requestRenderAll(); pushHist(S.side); } changed(); toast(`Am adăugat ${ci.n} în paleta de culori.`); return; }
  if(!o) return;
  if(d.fill){ setInk(o, d.fill); }
  else if(d.al2){ const pr = workPr(S.side), bb = o.getBoundingRect(true, true), ct = o.getCenterPoint(); let nx = ct.x, ny = ct.y; if(d.al2 === 'l') nx = pr.x + bb.width/2; if(d.al2 === 'c') nx = pr.x + pr.w/2; if(d.al2 === 'r') nx = pr.x + pr.w - bb.width/2; if(d.al2 === 'm') ny = pr.y + pr.h/2; o.setPositionByOrigin(new fabric.Point(nx, ny), 'center', 'center'); }
  else if(t.id === 'tB'){ o.set('fontWeight', o.fontWeight >= 700 ? 400 : 800); setFont(o, o.fontFamily); }
  else if(t.id === 'tI'){ o.set('fontStyle', o.fontStyle === 'italic' ? 'normal' : 'italic'); setFont(o, o.fontFamily); }
  else if(t.id === 'oUp') o.bringForward();
  else if(t.id === 'oDown') o.sendBackwards();
  else if(t.id === 'oGroup'){ const g = o.toGroup(); g.kind = 'logo'; }
  else if(t.id === 'oUngroup'){ const sel = o.toActiveSelection(); sel.getObjects().forEach(x => { if(!x.kind) x.kind = x.type === 'i-text' ? 'text' : 'shape'; }); }
  else if(t.id === 'oDone'){ c.discardActiveObject(); c.requestRenderAll(); return; }
  else if(t.id === 'oRepl'){ REPLACE = o; $('fileIn').click(); return; }
  else if(t.id === 'oOther'){ copyToOther(o); return; }
  else if(t.id === 'oFitDpi'){ const w = parseFloat(t.dataset.w); if(w > 0){ const ct = o.getCenterPoint(), f = w / o.getScaledWidth(); o.scaleX *= f; o.scaleY *= f; o.setPositionByOrigin(ct, 'center', 'center'); } }
  o.setCoords && o.setCoords(); c.requestRenderAll(); c.fire('object:modified', {target:o}); renderSelCtx($('ctx'), c.getActiveObject() || o);
});
let REPLACE = null;
$('pRight').addEventListener('input', e => {
  const t = e.target, c = cv(), o = c.getActiveObject(), b = S.brand;
  const m = {bName:'name', bSlogan:'slogan', bPhone:'phone', bWeb:'web', lName:'name', lSlogan:'slogan'};
  if(m[t.id]){ if(S.brandSample){ S.brandSample = false; for(const k of ['name','slogan','phone','web']) b[k] = ''; for(const id of Object.keys(m)) if($(id) && $(id) !== t) b[m[id]] = $(id).value; }
    b[m[t.id]] = t.value; RT === 'logo' ? renderLogoThumbs() : renderTplThumbs(); saveCur(); return; }
  if(!o) return;
  const pr = geo().pr[S.side];
  if(t.id === 'oSize' || t.id === 'oSizeN'){ const v = parseFloat(t.value); if(!(v > 0)) return; const bb = o.getBoundingRect(true, true), ct = o.getCenterPoint(), f = (pr.w*v/100) / bb.width; o.scaleX *= f; o.scaleY *= f; o.setPositionByOrigin(ct, 'center', 'center'); if(t.id === 'oSize') $('oSizeN').value = Math.round(v) + '%'; else $('oSize').value = v; }
  else if(t.id === 'oRot' || t.id === 'oRotN'){ const v = parseFloat(t.value); if(isNaN(v)) return; o.rotate(((v % 360) + 360) % 360); if(t.id === 'oRot') $('oRotN').value = Math.round(v) + '°'; else $('oRot').value = v; }
  else if(t.id === 'tVal'){ o.set('text', t.value); if(unSample(o)) S.brandSample = false; }
  else if(t.id === 'tSize'){ const v = parseFloat(t.value); if(v > 0) o.set({fontSize:v/o.scaleY}); }
  else if(t.id === 'strokeW'){ const v = parseFloat(t.value); if(v > 0 && o.sink && !o.strokeOnly) o.set('strokeWidth', v); }
  else return;
  o.initDimensions && o.initDimensions(); o.setCoords(); c.requestRenderAll(); changed(true);
});
$('pRight').addEventListener('change', e => {
  const t = e.target, c = cv(), o = c.getActiveObject(), b = S.brand;
  if(t.id === 'bI1' || t.id === 'lI1'){ b.i1 = t.value; (RT === 'logo' || GTAB === 'logo') ? renderLogoThumbs() : renderTplThumbs(); return; }
  if(t.id === 'bI2' || t.id === 'lI2'){ b.i2 = t.value; (RT === 'logo' || GTAB === 'logo') ? renderLogoThumbs() : renderTplThumbs(); return; }
  if(t.id === 'lFont'){ b.font = t.value; Promise.all([400, 700].map(w => document.fonts.load(`${w} 20px "${t.value}"`, RO_TXT))).then(() => { fabric.util.clearFabricFontCache(t.value); renderLogoThumbs(); }); return; }
  if(t.id === 'legalInk'){ S.legalInk = t.value; changed(); return; }
  if(!o) return;
  if(t.id === 'tFont') return setFont(o, t.value);
  if(['oW','oH','oX','oY'].includes(t.id)){
    const v = parseFloat(String(t.value).replace(',', '.')); if(!(v >= 0)) { renderSelCtx($('ctx'), o); return; }
    const bb = o.getBoundingRect(true, true), ct = o.getCenterPoint();
    if((t.id === 'oW' || t.id === 'oH') && v > 0){ const f = v / (t.id === 'oW' ? bb.width : bb.height); o.scaleX *= f; o.scaleY *= f; o.setPositionByOrigin(ct, 'center', 'center'); }
    if(t.id === 'oX') o.left += v - bb.left; if(t.id === 'oY') o.top += v - bb.top;
    o.setCoords(); c.requestRenderAll(); c.fire('object:modified', {target:o}); renderSelCtx($('ctx'), o); return;
  }
  if(t.id === 'tAl') o.set('textAlign', t.value);
  if(t.dataset.repl){ const from = t.dataset.repl, to = t.value; for(const l of leaves(o)){ if(l.ink === from) l.ink = to; if(l.sink === from) l.sink = to; } paint(o); }
  if(t.id === 'strokeInk'){ if(t.value){ o.sink = t.value; o.set({stroke:inkHex(t.value), strokeWidth:parseFloat($('strokeW').value) || 0.6, paintFirst:'stroke', strokeLineJoin:'round'}); } else { o.sink = null; o.set({stroke:null, strokeWidth:0}); } }
  if(['oSize','oSizeN','oRot','oRotN','tVal','tSize','strokeW'].includes(t.id) || t.id === 'tAl' || t.dataset.repl || t.id === 'strokeInk'){ c.requestRenderAll(); c.fire('object:modified', {target:o}); renderSelCtx($('ctx'), o); }
});
async function setFont(o, f){
  try{ await Promise.race([document.fonts.load(`${o.fontStyle === 'italic' ? 'italic ' : ''}${o.fontWeight} 20px "${f}"`, String(o.text || '') + RO_TXT), new Promise(r => setTimeout(r, 2500))]); }catch(e){}
  fabric.util.clearFabricFontCache(f); o.set('fontFamily', f); o.initDimensions && o.initDimensions(); o.setCoords(); cv().requestRenderAll(); pushHist(S.side); refreshCtx();
}
function dupSel(){ const c = cv(), o = c.getActiveObject(); if(!o || o.kind === 'legal') return; o.clone(cl => { copyProps(o, cl); cl.set({left:o.left+6, top:o.top+6}); if(cl.type === 'activeSelection'){ cl.canvas = c; cl.forEachObject(x => c.add(x)); cl.setCoords(); } else c.add(cl); c.setActiveObject(cl); c.requestRenderAll(); }, PROPS); }
function delSel(){ const c = cv(); c.getActiveObjects().filter(x => x.kind !== 'legal').forEach(x => c.remove(x)); c.discardActiveObject(); c.requestRenderAll(); }
function copyProps(a, b){ const la = leaves(a), lb = leaves(b); ['kind','meta','inks','seps','under','ink','sink','strokeOnly'].forEach(p => { if(a[p] !== undefined) b[p] = a[p]; }); la.forEach((l,i) => { if(lb[i]) ['ink','sink','strokeOnly','kind'].forEach(p => { if(l[p] !== undefined) lb[i][p] = l[p]; }); }); }
/* eticheta de pe fiecare față: numele (lucrezi pe ea), ochiul (o ascunzi) și săgețile (doar ea, mai mare) */
stage.addEventListener('click', e => {
  const fo = e.target.closest('[data-pfocus]'); if(fo){ setView(fo.dataset.pfocus); renderRight(); return; }
  const hi = e.target.closest('[data-phide]'); if(hi){ setView(hi.dataset.phide === 'f' ? 'b' : 'f'); renderRight(); return; }
  const t = e.target.closest('[data-pane]'); if(t){ setSide(t.dataset.pane); renderRight(); }
});
/* pune elementul selectat și pe cealaltă față, în același loc (verso-ul se bifează singur dacă nu era) */
function copyToOther(o, quiet){
  const to = S.side === 'f' ? 'b' : 'f', c2 = C[to];
  if(!o || o.kind === 'legal') return;
  if(to === 'b' && needVersoAsk() && !quiet){ versoAsk([o], 'copy').then(ok => { if(ok){ setVerso(true, true); copyToOther(o, true); } }); return; }
  o.clone(cl => {
    copyProps(o, cl);
    if(cl.type === 'activeSelection'){ cl.canvas = c2; cl.forEachObject(x => { fixObj(x); c2.add(x); }); c2.setActiveObject(cl); c2.discardActiveObject(); }
    else { fixObj(cl); c2.add(cl); }
    c2.requestRenderAll();
    if(!BOTH()) refreshMini();
    flashPane(to);
    toast(to === 'b' ? 'Am pus elementul și pe verso, în același loc.' : 'Am pus elementul și pe față, în același loc.');
  }, PROPS);
}
/* verso-ul se vede mereu lângă față; se tipărește (și se poate edita) doar dacă e bifat. Fără mesaje: costul apare în preț. */
function setVerso(on, keepSide){
  if(CFG.products[S.prod].kind === 'folie'){ layoutPanes(); return; }
  S.verso = !!on; if(on) S.versoOk = false;
  VWM = on ? 'both' : 'one';                        // cu tipar pe verso, fețele apar una lângă alta
  layoutPanes(); drawBag();
  if(on && !keepSide){ setSide('b'); renderRight(); flashPane('b'); }
  if(!on && S.side === 'b'){ setSide('f'); renderRight(); }
  changed();
}
$('versoChk').addEventListener('change', e => setVerso(e.target.checked));
$('sideF').onclick = () => { setView('f'); renderRight(); };
$('sideB').onclick = () => { setView('b'); renderRight(); };
$('sideA').onclick = () => { setView('both'); renderRight(); };
$('mini').onclick = () => { setSide(S.side === 'f' ? 'b' : 'f'); renderRight(); };
$('zpad').addEventListener('click', e => { const b = e.target.closest('[data-pan]'); if(!b) return; const d = b.dataset.pan;
  if(d === 'c'){ fitView(VIEW.z / VIEW.fit); return; } panBy(d === 'l' ? 1 : d === 'r' ? -1 : 0, d === 'u' ? 1 : d === 'd' ? -1 : 0); });
/* zoom cu două degete pe telefon (în jurul punctului dintre degete) */
{ let pin = null; const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  stage.addEventListener('touchstart', e => { if(e.touches.length === 2){ const r = paneAt((e.touches[0].clientX + e.touches[1].clientX)/2); pin = {d:dist(e.touches), x:(e.touches[0].clientX + e.touches[1].clientX)/2 - r.left, y:(e.touches[0].clientY + e.touches[1].clientY)/2 - r.top}; cv().discardActiveObject(); cv().requestRenderAll(); e.stopPropagation(); e.preventDefault(); } }, {capture:true, passive:false});
  stage.addEventListener('touchmove', e => { if(pin && e.touches.length === 2){ const d = dist(e.touches); zoomAt(d / pin.d, pin.x, pin.y); pin.d = d; e.stopPropagation(); e.preventDefault(); } }, {capture:true, passive:false});
  stage.addEventListener('touchend', e => { if(pin && e.touches.length < 2){ pin = null; e.stopPropagation(); } }, {capture:true}); }
/* spre comandă: verificările roșii trebuie rezolvate; verso-ul uitat îl prinde bunul de tipar (îl arată gol, marcat NETIPĂRIT) */
function goBuy(){
  if(!priceOk()){ refreshPrice(); toast('Așteptăm prețul confirmat pentru configurația curentă.'); return; }
  if(lastChecks.some(c => c.l === 'e')){ if(location.hash !== '#editor') location.hash = '#editor'; showChecks(); return; }
  cv().discardActiveObject(); location.hash = '#cerere';
}
function versoAnswer(a){
  closeDlg();
  if(a === 'skip'){ S.versoOk = true; if(twoSides() && S.sides !== 2) setVerso(false); saveCur(); cv().discardActiveObject(); location.hash = '#cerere'; return; }
  const go = () => { setVerso(true); if(innerWidth <= 1179) setMTab('design'); $('paneB').classList.add('flash'); setTimeout(() => $('paneB').classList.remove('flash'), 1600); };
  if(VIEW_NOW !== 'editor'){ location.hash = '#editor'; setTimeout(go, 350); } else go();
}
/* tiparul pe verso: la prima adăugare sau copiere pe versoul alb arătăm diferența și totalul nou, înainte de acord.
   „Păstrează versoul gol” sau închiderea ferestrei nu schimbă nimic în proiect. */
function versoPlates(objs){
  const m = new Map();
  for(const o of objs){ const b = o.getBoundingRect(true, true); for(const id of objInks(o)){ const e = m.get(id) || {x1:1e9, y1:1e9, x2:-1e9, y2:-1e9, raster:false}; e.x1 = Math.min(e.x1, b.left); e.y1 = Math.min(e.y1, b.top); e.x2 = Math.max(e.x2, b.left + b.width); e.y2 = Math.max(e.y2, b.top + b.height); e.raster = e.raster || (o.kind === 'photo' && !(id === 'alb' && o.under)); m.set(id, e); } }
  return [...m].map(([id, e]) => ({side:'b', ink:id, custom:!!inkById(id)?.custom, w:+(e.x2 - e.x1).toFixed(1), h:+(e.y2 - e.y1).toFixed(1), raster:e.raster}));
}
function versoAsk(objs, mode){
  return new Promise(res => {
    let done = false;
    const P = CFG.products[S.prod], {U, dec} = unitOf(P), base = jobSpec(), vp = versoPlates(objs);
    const hypo = Object.assign({}, base, {sides:2, plates:base.plates.filter(p => p.side !== 'b').concat(vp.length ? vp : [{side:'b', ink:'negru', custom:false, w:50, h:30, raster:false}])});
    const fin = v => { if(done) return; done = true; dlg.removeEventListener('close', onClose); $('dlgB').removeEventListener('click', onClick); res(v); };
    const onClose = () => fin(false);
    const ok = mode === 'copy' ? 'Copiază pe verso' : 'Tipărește și pe verso';
    const body = (a, b, err) => {
      const ta = a && totalsOf(a), tb = b && totalsOf(b);
      return `<div class="vq"><p class="muted">Acum versoul e alb, fără tipar. ${mode === 'copy' ? 'Copiem elementul pe verso' : 'Punem elementul pe verso'} numai cu acordul tău${vp.length ? `, în ${vp.length} ${vp.length === 1 ? 'culoare' : 'culori'} (${vp.length === 1 ? 'un clișeu nou' : vp.length + ' clișee noi'})` : ''}.</p>
        ${err ? `<div class="note r" role="alert">${svgI('alert',18)}<span>Nu am putut calcula prețul (${esc(err)}). Proiectul nu s-a schimbat.</span></div>` : `<div class="rows" aria-live="polite">
          <div><span>Acum</span><b>${ta ? nf(ta.total) + ' lei' : '…'}</b></div>
          <div><span>În plus</span><b>${ta && tb ? '+' + nf(r2(tb.total - ta.total)) + ' lei' : '…'}</b></div>
          <div class="tot"><span>Cu ambele fețe</span><b>${tb ? nf(tb.total) + ' lei' : 'calculăm…'}</b></div></div>
          <p class="small">Cu TVA, pentru ${ni(S.qty)} ${U}, înainte de livrare${a && b ? ` (+${nf(Math.max(0, b.unit - a.unit), dec)} lei/${U} + TVA)` : ''}.</p>`}
        <div class="acts">${err ? `<button type="button" class="btn blue" data-vqa="retry">${svgI('refresh',18)}Calculează din nou</button>` : `<button type="button" class="btn blue" data-vqa="ok" ${tb ? '' : 'disabled'}>${svgI(mode === 'copy' ? 'dup' : 'plus',18)}${ok}</button>`}<button type="button" class="btn" data-vqa="no">Păstrează versoul gol</button></div></div>`;
    };
    const run = () => { $('dlgB').innerHTML = body(null, null);
      Promise.all([priceOk() ? Promise.resolve(PRICE) : DB.quote(base, S.code || ''), DB.quote(hypo, S.code || '')]).then(([a, b]) => { if(!done) $('dlgB').innerHTML = body(a, b); }).catch(e => { if(!done) $('dlgB').innerHTML = body(null, null, e.message || 'eroare'); }); };
    const onClick = ev => { const t = ev.target.closest('[data-vqa]'); if(!t) return; ev.stopPropagation();
      if(t.dataset.vqa === 'ok'){ fin(true); closeDlg(); } else if(t.dataset.vqa === 'no'){ fin(false); closeDlg(); } else run(); };
    openDlg('Tipărim și versoul?', '', 'narrow'); $('dlgB').addEventListener('click', onClick); dlg.addEventListener('close', onClose); run();
  });
}
/* cerere de ofertă pentru un tiraj sub minim: nu e o comandă și nu promite producția */
function leadDialog(){
  const P = CFG.products[S.prod], {U} = unitOf(P);
  openDlg('Cerere de ofertă', `<form id="leadF" class="vq" novalidate><p class="muted">Pentru ${ni(S.qty)} ${U} (${esc(P.n.toLowerCase())}, ${esc(geo().label)}) verificăm întâi dacă tirajul se poate produce, apoi îți trimitem oferta. Cererea nu e o comandă și nici o confirmare de producție.</p>
    <div class="fgrid"><label>Nume<input class="in" id="lNume" autocomplete="name" required aria-describedby="lErr"></label><label>Firmă, dacă e cazul<input class="in" id="lFirma" autocomplete="organization"></label><label>E-mail<input class="in" id="lMail" type="email" autocomplete="email" required aria-describedby="lErr"></label><label>Telefon<input class="in" id="lTel" type="tel" autocomplete="tel"></label><label class="full">Mesaj<textarea class="in" id="lMsg" rows="3" placeholder="Ce altceva trebuie să știm"></textarea></label></div>
    <p class="err" id="lErr" role="alert"></p><button type="submit" class="btn blue">${svgI('mail',18)}Trimite cererea</button></form>`, 'narrow');
  setTimeout(() => $('lNume') && $('lNume').focus(), 50);
}
$('dlgB').addEventListener('submit', async e => {
  if(e.target.id !== 'leadF') return; e.preventDefault();
  const f = {nume:$('lNume').value.trim(), firma:$('lFirma').value.trim(), mail:$('lMail').value.trim(), tel:$('lTel').value.trim(), msg:$('lMsg').value.trim()};
  for(const id of ['lNume','lMail']) $(id).removeAttribute('aria-invalid');
  const bad = !f.nume ? 'lNume' : !/^\S+@\S+\.\S+$/.test(f.mail) ? 'lMail' : '';
  if(bad){ $(bad).setAttribute('aria-invalid', 'true'); $('lErr').textContent = bad === 'lNume' ? 'Scrie numele tău.' : 'Scrie o adresă de e-mail validă.'; $(bad).focus(); return; }
  const b = e.target.querySelector('button[type=submit]'); b.disabled = true; $('lErr').textContent = '';
  try{ const thumb = await mockPNG('f', 300).catch(() => '');
    await DB.lead(Object.assign(f, {job:jobSpec(), projectId:CUR.id || '', name:S.name, label:geo().label, thumb, campaign:S.campaign || ''}));
    $('dlgB').innerHTML = `<div class="vq"><div class="note g">${svgI('okc',18)}<span><b>Am primit cererea.</b> Îți răspundem pe e-mail, de obicei în aceeași zi lucrătoare. Proiectul rămâne salvat în „Proiectele mele”.</span></div><button type="button" class="btn" onclick="document.getElementById('dlg').close()">Închide</button></div>`;
  }catch(er){ $('lErr').textContent = er.message; b.disabled = false; }
});
function nearThick(P, v){ const L = thickList(P); return L.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a, L[0]); }
function setThick(v){ S.thick = nearThick(CFG.products[S.prod], v); changed(); }
$('realBtn').onclick = () => { S.real = S.real === false; $('realBtn').setAttribute('aria-pressed', S.real !== false); drawBag(); };
$('undo').onclick = undo; $('redo').onclick = redo;
$('zin').onclick = () => zoomBy(1.25); $('zout').onclick = () => zoomBy(0.8); $('zfit').onclick = () => fitView();
$('dimBtn').onclick = () => { const off = !stage.classList.contains('nodim'); stage.classList.toggle('nodim', off); $('dimBtn').setAttribute('aria-pressed', !off); };
$('gridBtn').onclick = () => { const on = !stage.classList.contains('grid'); stage.classList.toggle('grid', on); $('gridBtn').setAttribute('aria-pressed', on); store.set('eld_grid', on ? 1 : 0); if(on) toast('Grilă: pătrățele de 10 mm, linii groase la 50 mm și mijlocul ambalajului. Elementele se opresc puțin pe mijloc.'); };
$('fileIn').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; handleFile(f); });
for(const el of [stage, $('pRight')]){
  el.addEventListener('dragover', e => { e.preventDefault(); $('drop')?.classList.add('drag'); });
  el.addEventListener('dragleave', () => $('drop')?.classList.remove('drag'));
  el.addEventListener('drop', e => { e.preventDefault(); $('drop')?.classList.remove('drag'); const f = e.dataTransfer.files[0]; if(f) handleFile(f); });
}
$('dlgB').addEventListener('click', e => {
  const t = e.target.closest('button'); if(!t) return;
  if(t.dataset.vq){ versoAnswer(t.dataset.vq); return; }
  if(t.dataset.pm){ S.qty = +t.dataset.pq; QTY_CUSTOM = !CFG.products[S.prod].tiers.includes(S.qty); closeDlg(); setProduct({mat:t.dataset.pm}); return; }
  if(t.dataset.um){ UP.mode = t.dataset.um; if(UP.mode === 'spot' && UP.n < 2) UP.n = 3; UP.autoN = false; openUpload(); }
  else if(t.id === 'upCancel') closeDlg();
  else if(t.id === 'upAdd'){ if(REPLACE){ const old = REPLACE, k = S.side; REPLACE = null; const bb = old.getBoundingRect(true, true), ct = old.getCenterPoint(); const before = cv().getObjects().length; addUploadResult(); const wait = setInterval(() => { const objs = cv().getObjects(); if(objs.length > before){ clearInterval(wait); const nw = objs[objs.length-1]; sizeTo(nw, bb.width, bb.height, ct.x, ct.y); C[k].remove(old); C[k].setActiveObject(nw); C[k].requestRenderAll(); } }, 60); setTimeout(() => clearInterval(wait), 5000); } else addUploadResult(); }
});
$('dlgB').addEventListener('change', e => {
  const t = e.target;
  if(t.id === 'upN'){ UP.n = +t.value; UP.autoN = false; runUpload(); }
  if(t.id === 'upBg'){ UP.rmbg = t.checked; runUpload(); }
  if(t.id === 'upEx'){ UP.exact = t.checked; runUpload(); }
  if(t.id === 'upDet'){ UP.detail = +t.value; runUpload(); }
  if(t.id === 'upUnder'){ UP.under = t.checked; runUpload(); }
});
document.addEventListener('keydown', e => {
  if(VIEW_NOW !== 'editor' || dlg.open) return;
  const ae = document.activeElement, typing = ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName), c = cv(), o = c.getActiveObject();
  if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing){ e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !typing){ e.preventDefault(); redo(); return; }
  if(!o || typing || o.isEditing) return;
  if(e.key === 'Delete' || e.key === 'Backspace'){ e.preventDefault(); delSel(); }
  const mv = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]}[e.key];
  if(mv){ e.preventDefault(); const st = e.shiftKey ? 5 : 1; o.set({left:o.left+mv[0]*st, top:o.top+mv[1]*st}); o.setCoords(); c.requestRenderAll(); c.fire('object:modified', {target:o}); }
});
let rsT = 0;
new ResizeObserver(() => { clearTimeout(rsT); rsT = setTimeout(() => { if(VIEW_NOW === 'editor') layoutPanes(); if(!PHONE() && sheetOn()) setSheet(false); }, 60); }).observe(stage);
for(const k of ['f','b']) C[k].on('selection:created', () => { if(VIEW_NOW !== 'editor') return; if(!DESK() && $('edgrid').dataset.mtab === 'produs'){ $('edgrid').dataset.mtab = 'design'; renderRight(); }
  if(PHONE() && !sheetOn()) setSheet(true); else { sheetTitle(); renderRail(); } });
for(const k of ['f','b']) C[k].on('selection:cleared', () => { if(VIEW_NOW === 'editor'){ renderRail(); sheetTitle(); } });
for(const k of ['f','b']) C[k].on('object:scaling', () => { const o = C[k].getActiveObject(); if(o && $('oSize')){ const pr = geo().pr[k], v = Math.round(o.getBoundingRect(true, true).width / pr.w * 100); $('oSize').value = v; $('oSizeN').value = v + '%'; } });

if(window.visualViewport){ const vv = () => document.documentElement.style.setProperty('--vvh', Math.round(visualViewport.height) + 'px'); visualViewport.addEventListener('resize', vv); vv(); }
/* clienți: listă, căutare, client nou, proiect nou pentru client, repetare, trimitere la aprobare, portofolii */
$('clBody').addEventListener('click', async e => {
  const t = e.target.closest('button'); if(!t) return; const d = t.dataset;
  if(t.id === 'clRetry') return renderClienti();
  if(t.id === 'clAdd') return clientDialog();
  if(d.cl && !t.closest('select')){ CLSEL = +d.cl; document.querySelectorAll('.clr').forEach(x => x.setAttribute('aria-selected', x === t)); return renderClient(CLSEL, []); }
  if(d.cledit){ const r = await DB.client(d.cledit).catch(er => { toast(er.message); return null; }); if(r) clientDialog(r.client); return; }
  if(d.clnew){ CLNEXT = +d.clnew; location.hash = '#alege'; toast('Alege ambalajul pentru noul proiect al clientului.'); return; }
  if(d.clopen){ await openProject(d.clopen); if(d.go2 === 'cerere') location.hash = '#cerere'; return; }
  if(d.clappr){ await openProject(d.clappr); location.hash = '#cerere'; setTimeout(() => { const s2 = $('coBat'); if(s2) s2.scrollIntoView({block:'start'}); apprDialog(); }, 1600); return; }
  if(d.clrep){ t.disabled = true; try{ const r = await DB.repeat(d.clrep); await openProject(r.id); toast(r.plates && r.plates.msg ? r.plates.msg : 'Am făcut un proiect nou cu aceeași grafică.', 8000); }catch(er){ toast(er.message); } t.disabled = false; return; }
  if(t.id === 'clOwnerGo'){ const sel = $('clOwner'); try{ await call('/clients/' + sel.dataset.cl + '/owner', {uid:+sel.value}); toast('Am mutat portofoliul. Transferul apare în istoric.'); renderClienti(); }catch(er){ toast(er.message); } }
});
$('clBody').addEventListener('input', e => { if(e.target.id === 'clQ'){ CLQ = e.target.value; clearTimeout(e.target._t); e.target._t = setTimeout(() => renderClienti().then(() => { const q = $('clQ'); if(q){ q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }), 300); } });
$('dlgB').addEventListener('submit', async e => {
  if(e.target.id === 'clF'){ e.preventDefault(); const c = {id:+$('kId').value || 0, name:$('kName').value.trim(), cui:$('kCui').value.trim(), contact:$('kContact').value.trim(), email:$('kMail').value.trim(), tel:$('kTel').value.trim(), adr:$('kAdr').value.trim(), notes:$('kNotes').value.trim()};
    if(!c.name){ $('kName').setAttribute('aria-invalid', 'true'); $('kErr').textContent = 'Scrie numele clientului.'; $('kName').focus(); return; }
    try{ const r = await DB.clientSave(c); CLSEL = r.id; closeDlg(); renderClienti(); toast(c.id ? 'Am salvat datele clientului.' : 'Am adăugat clientul.'); }catch(er){ $('kErr').textContent = er.message; } }
  if(e.target.id === 'apF'){ e.preventDefault(); apprSubmit(e.target); }
});
$('dlgB').addEventListener('click', e => { if(e.target.closest('#aCopy')){ const i = $('aLink'); i.select(); copyTxt(i.value); } });
/* pagina de aprobare: imaginea (cu locul comentariului), comentarii, răspunsul */
$('apBody').addEventListener('click', async e => {
  const v = e.target.closest('[data-apv]'); if(v){ AP.view = v.dataset.apv; apDraw(); return; }
  if(e.target.closest('#apBig')){ const src = AP.view === 'real' && AP.d.real ? AP.d.real : AP.d.bat; try{ const u = URL.createObjectURL(await (await fetch(src)).blob()); const w = window.open(u, '_blank'); if(!w) toast('Browserul a blocat fereastra nouă. Permite ferestrele pentru această pagină.'); setTimeout(() => URL.revokeObjectURL(u), 60000); }catch(er){ toast('Nu am putut deschide imaginea.'); } return; }
  const im = e.target.closest('.apwrap img'); if(im && AP.d && AP.d.status === 'activ'){ const r = im.getBoundingClientRect(); AP.pin = {x:(e.clientX - r.left)/r.width, y:(e.clientY - r.top)/r.height}; const keep = {b:$('apBody2') ? $('apBody2').value : '', n:$('apName') ? $('apName').value : ''}; apDraw(); if($('apBody2')){ $('apBody2').value = keep.b; $('apName').value = keep.n; $('apBody2').focus(); } return; }
  const dd = e.target.closest('[data-apd]'); if(dd){ const name = ($('apName') || {}).value || ''; if(!name.trim()){ $('apName').setAttribute('aria-invalid', 'true'); $('apDErr').textContent = 'Scrie numele tău (sus, sub datele tehnice), ca să știm cine a răspuns.'; $('apName').focus(); return; }
    dd.disabled = true; try{ AP.d = await DB.apprDecide(AP.tok, {decision:dd.dataset.apd, name:name.trim(), note:($('apNote') || {}).value || ''}); AP.pin = null; apDraw(); toast(dd.dataset.apd === 'aprobat' ? 'Mulțumim! Am transmis aprobarea.' : 'Am transmis că vrei modificări.'); }catch(er){ toast(er.message); dd.disabled = false; } }
});
$('apBody').addEventListener('change', e => { if(e.target.id === 'apSide'){ AP.side = e.target.value; const keep = {b:$('apBody2').value, n:$('apName').value}; apDraw(); $('apBody2').value = keep.b; $('apName').value = keep.n; } });
$('apBody').addEventListener('submit', async e => {
  if(e.target.id !== 'apC') return; e.preventDefault();
  const body = $('apBody2').value.trim(); if(!body){ $('apBody2').setAttribute('aria-invalid', 'true'); $('apErr').textContent = 'Scrie comentariul.'; $('apBody2').focus(); return; }
  try{ AP.d = await DB.apprComment(AP.tok, {side:$('apSide').value, elem:$('apElem').value, x:AP.pin ? AP.pin.x : 0, y:AP.pin ? AP.pin.y : 0, body, author:$('apName').value.trim()}); const n = $('apName').value; AP.pin = null; apDraw(); if($('apName')) $('apName').value = n; toast('Am adăugat comentariul.'); }catch(er){ $('apErr').textContent = er.message; }
});
$('clChip').addEventListener('click', () => { if(CUR && CUR.clientId) CLSEL = CUR.clientId; });
$('dlgB').addEventListener('click', e => { if(!e.target.closest('#aOpen')) return; const v = $('aLink').value, i = v.indexOf('#aprobare-'); if(i < 0) return; closeDlg(); location.hash = v.slice(i); });
/* ===================== PORNIRE ===================== */
async function start(hot){
  { const l1 = $('logoImg'); if(l1) l1.src = IMG['logo-h'] || IMG.logo; } $('logoImg2').src = IMG.logo;
  { const y = $('efYear'); if(y) y.textContent = new Date().getFullYear(); }
  updCartBtn();
  try{ const c = await DB.config(); if(c && c.cfg){ CFG = Object.assign(CFG, c.cfg); PAY = c.pay; SELLER = c.seller; DIST = c.dist; } }catch(e){ console.warn('config', e); }
  if(!API) await DB.me();
  renderDist();
  if(store.get('eld_grid')){ stage.classList.add('grid'); $('gridBtn').setAttribute('aria-pressed', true); }
  sizeCanvases();
  await Promise.all([fontsOk(), tplFaces()]);                                      // și fonturile modelelor din galerie (Fraunces, Lora…)
  const st = (hot && hot.d) ? {id:hot.cur?.id, created:hot.cur?.created, d:hot.d} : store.get('eld_cur');
  // intrarea din campanie: direct la modelul promovat, la tirajul promovat sau la minimul real, fără cont
  const qp = new URLSearchParams(location.search), cp = qp.get('produs') || qp.get('model'), CP = cp && CFG.products[cp];
  if(CP && prodOn(CP)){
    const q = parseInt(qp.get('cantitate') || qp.get('tiraj')) || 0, z = parseInt(qp.get('marime'));
    await newProject(cp, {qty:q >= CP.moq && !(q % CP.step) ? q : CP.moq});
    if(z >= 0 && z < CP.sizes.length && z !== S.size) setProduct({size:z});
    S.campaign = String(qp.get('campanie') || qp.get('utm_campaign') || '').slice(0, 80);
    if(q && q < CP.moq){ S.qty = q; QTY_CUSTOM = false; }                           // tiraj promovat sub minim: rămâne vizibil, cu cererea de ofertă
    history.replaceState(null, '', location.pathname + '#editor');
  }
  else if(st && st.d && st.d.S){ CUR = {id:st.id || '', created:st.created || Date.now(), rev:st.rev || 0, orderN:st.orderN || null}; await loadDesign(st.d); $('pName').value = S.name; if(!CUR.id) PRISTINE_SET = true; }
  else { await newProject('banana'); }
  renderRight(); renderLeft(); changed();
  if(!location.hash) location.hash = '#alege';
  route();
  refreshProjN();
  const pq = new URLSearchParams(location.search).get('plata');
  if(pq) toast({ok:'Mulțumim! Plata a fost confirmată de bancă.', anulata:'Plata a fost anulată. Comanda rămâne înregistrată și o poți plăti din „Coșul meu”.', neconfirmata:'Banca nu a confirmat încă plata. Dacă suma a fost retrasă, te anunțăm pe e-mail imediat ce primim confirmarea.'}[pq] || '');
  if(pq || new URLSearchParams(location.search).get('cont')) history.replaceState(null, '', location.pathname + location.hash);
}
window.ELD = {batPdf:async () => { readCerere(); if(!BATBASE) BATBASE = await batBase(); return batPdf(batWithSig(BATBASE, batWho())); }, batData, proofLabel, techSvg, get SIG(){ return SIG; }, get PROOF(){ return PROOF; }, renderMock, sideObjs, setCustomFilm, get C(){ return C; }, get S(){ return S; }, get CFG(){ return CFG; }, get CUR(){ return CUR; }, get checks(){ return lastChecks; }, plateList, DB, calc:(q) => calc(q, plateList()), jobSpec, changed, renderLeft, versoDelta, filmFor, VIEW:() => VIEW, photoSrcPx, photoDpi, rasterDpi, prodPhotoSeps, clearProdSeps, setView, get VWM(){ return VWM; }, copyToOther, setProduct, geo, shape, place, mkText, newProject, setSide, fitView, cardImg, sheetSvg, sheetSpec, curSheet, prodSheet, tplList, tplEntry, tplEntryAsync, tplConLoad, tplOpen, tplUseHere, tplRegen, tplMotorList, tplTotal, tplProdSvg, get TP(){ return TP; }, get GAL(){ return GAL; }, hcatPick, hcatById, favSet, galSearch, galCat, renderHome, get LIVE(){ return LIVE; }, get REAL(){ return REAL; }, liveScan, fotoOk, hasFotoFile, realOk, realPhoto, realModel, abOutline, pkUrl, get PK(){ return PK; }, get REALV(){ return REALV; }, realvSet, setOpen, get SETX(){ return SETX; }, filmHexName, filmCarry, get CART(){ return CART; }, designSvg, outlineTexts, clearOutlines};
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? null);
}
