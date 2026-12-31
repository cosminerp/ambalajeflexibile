
/* ===================== MODELE DE PORNIRE (ca în machetă) ===================== */
const SAMPLES = {
  plic:{film:'alb', name:'Plic Movo', brand:{name:'movo', slogan:'', font:'Archivo Black', i1:'violet', i2:'violet', icon:'truck-delivery', phone:'', web:'www.movo.ro'}, tpl:'mare'},
  maieu:{film:'alb', name:'Sacoșă Piața', brand:{name:'piața', slogan:'Fructe și legume de sezon', font:'Baloo 2', i1:'verdei', i2:'rosu', icon:'cherry', phone:'', web:''}, tpl:'mare'},
  banana:{film:'alb', name:'Sacoșă Livada', brand:{name:'livada', slogan:'Fructe proaspete în fiecare zi', font:'Shrikhand', i1:'bleumarin', i2:'portocaliu', icon:'apple', phone:'0722 000 000', web:'www.livada.ro'}, tpl:'vesel'},
  sac:{film:'alb', name:'Sac Nord', brand:{name:'Nord', slogan:'', font:'Archivo Black', i1:'bleumarin', i2:'albastru', icon:'star', phone:'', web:''}, tpl:'mare'},
  menajer:{film:'alb', name:'Sac menajer Eco', brand:{name:'', slogan:'', font:'Montserrat', i1:'verdei', i2:'verdei', icon:'recycle', phone:'', web:''}, tpl:'iconmare'},
  folie:{film:'rosu', name:'Folie pentru cadouri', brand:{name:'', slogan:'', font:'Montserrat', i1:'bordo', i2:'bordo', icon:'heart', phone:'', web:''}, tpl:'model'}
};
TPLS.push(
  {id:'mare', n:'Nume mare și iconiță', f:(pr,b) => {
    const out = [];
    const t = mkText(b.name || 'Firma ta', {size:Math.min(pr.w/3.6, pr.h/4.5), ink:b.i1, font:b.font, weight:['Baloo 2','Montserrat','Poppins','Nunito','Inter','Raleway'].includes(b.font) ? 800 : 400}); t.set({left:pr.x+pr.w/2, top:pr.y+pr.h*0.24}); out.push(t);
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
const VIEWS = ['alege','editor','preview','cerere','oferta','plata','comanda','proiecte'];
let VIEW_NOW = '';
async function route(){
  const h = location.hash.replace('#','') || 'alege';
  const [v, n] = h.split(/-(.+)/);
  const view = VIEWS.includes(v) ? v : 'alege';
  for(const x of VIEWS) $('v-'+x).hidden = x !== view;
  if(VIEW_NOW !== view && Date.now() - toastAt > 600) hideToast();
  if(view !== 'editor' && $('edgrid').dataset.sheet === 'on') setSheet(false);
  if(view === 'cerere' && VIEW_NOW !== 'cerere') SHIP = {key:'', r:null};
  VIEW_NOW = view; ROOT.dataset.view = view;
  document.querySelectorAll('.eh2 a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#alege' && ['alege','editor','preview','cerere'].includes(view)));
  if(!ROOT.dataset.embed) window.scrollTo(0, 0);
  if(view === 'alege') renderAlege();
  if(view === 'editor'){ requestAnimationFrame(() => { layoutPanes(); cv().renderAll(); }); }
  if(view === 'preview') renderPreview();
  if(view === 'cerere'){ if(!CUR.id){ location.hash = '#editor'; return; } renderCerere(); }       // semnătura și acordurile țin de revizie (ensureProof)
  if(view === 'proiecte') renderProiecte();
  if(view === 'oferta' || view === 'plata' || view === 'comanda'){
    let o = null; try{ o = await DB.getOrder(n); }catch(e){}
    if(!o){ $('v-'+view).querySelector('.body,.wrap.body').innerHTML = '<div class="card cb">Nu am găsit această comandă.</div>'; return; }
    if(view === 'oferta') renderOferta(o);
    if(view === 'plata') renderPlataDemo(o);
    if(view === 'comanda') renderComanda(o);
  }
}
addEventListener('hashchange', route);

/* ===================== PROIECTE: nou, deschide, duplică ===================== */
/* numele proiectului urmează produsul până când clientul îl schimbă */
const NAMEP = {plic:'Plic', maieu:'Sacoșă', banana:'Sacoșă', sac:'Sac', menajer:'Sac menajer', folie:'Folie'};
function autoName(){ const b = String(S.brand.name || '').trim(); return (NAMEP[S.prod] || CFG.products[S.prod].n) + (b ? ' ' + b.charAt(0).toUpperCase() + b.slice(1) : ''); }
async function newProject(prod, opts={}){
  const P = CFG.products[prod], sm = SAMPLES[prod] || {};
  H.f.busy++; H.b.busy++; C.f.clear(); C.b.clear(); H.f.busy--; H.b.busy--;
  Object.assign(S, P.d, {prod, qty:P.tiers[1] || P.moq, btd:false, legalInk:'', custom:[], side:'f', verso:false, sides:1});
  if(sm.film && P.films.includes(sm.film)) S.film = sm.film;
  S.brand = Object.assign({}, S.brand, sm.brand || {});
  S.name = sm.name || P.n; S.nameAuto = true;
  setSide('f');
  CUR = {id:await DB.nextId(), created:Date.now()};
  layoutPanes();
  if(!opts.blank && sm.tpl){ await fontsOk(); const t = TPLS.find(x => x.id === sm.tpl); if(t) applyTpl(t, 'f'); }
  syncLegal();
  H.f.u = [snap('f')]; H.b.u = [snap('b')]; H.f.r = []; H.b.r = [];
  $('pName').value = S.name;
  $('hint').textContent = 'Model de pornire: înlocuiește numele și grafica cu ale tale.';
  RT = 'logo'; renderRight(); changed();
}
async function openProject(id, copy){
  const p = await DB.getProject(id);
  if(!p || !p.design){ toast('Proiectul nu mai are grafica salvată.'); return; }
  await loadDesign(p.design);
  CUR = copy ? {id:await DB.nextId(), created:Date.now()} : {id:p.id, created:p.created, orderN:p.orderN};
  if(copy){ S.name = S.name + ' (copie)'; }
  $('pName').value = S.name;
  location.hash = '#editor'; changed();
}
function loadDesign(d){
  return new Promise(res => {
    Object.assign(S, d.S); if(S.verso === undefined) S.verso = S.sides === 2; if(S.filmHex) setCustomFilm(S.filmHex); S.side = 'f'; setSide('f');
    if(S.film === 'albnegru'){ S.film = 'alb'; S.filmIn = 'negru'; }                          // proiecte salvate înainte de v1.5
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
  if(pm){ readCerere(); CR.pay = pm.dataset.paym; document.querySelectorAll('[data-paym]').forEach(b => { b.setAttribute('aria-pressed', b === pm); b.setAttribute('aria-checked', b === pm); }); renderCrSum(); return; }
  const pf = e.target.closest('#pfDl');
  if(pf){ pf.disabled = true; try{ const o = await DB.getOrder(pf.dataset.n); await saveFile(await proformaPdf(o), `Factura proforma PF-${o.n}.pdf`, 'application/pdf'); }catch(er){ toast(er.message); } pf.disabled = false; }
});
ROOT.addEventListener('keydown', e => { const ci = e.target.closest && e.target.closest('[data-codein]'); if(ci && e.key === 'Enter'){ e.preventDefault(); ci.parentElement.querySelector('[data-codeapply]').click(); } });
$('dlgB').addEventListener('submit', async e => {
  if(e.target.id !== 'distF') return; e.preventDefault();
  const b = e.target.querySelector('button[type=submit]'); b.disabled = true; $('dErr').textContent = '';
  try{ await DB.login($('dMail').value.trim(), $('dPass').value); closeDlg(); await afterDist(); toast(`Ai intrat în contul ${DIST.firma}. Vezi acum prețurile tale de distribuitor.`); }
  catch(er){ $('dErr').textContent = er.message; b.disabled = false; }
});
$('dlgB').addEventListener('click', async e => { if(e.target.id === 'distOut'){ await DB.logout(); closeDlg(); await afterDist(); toast('Ai ieșit din contul de distribuitor. Vezi prețurile publice.'); } });
/* după intrarea sau ieșirea din contul de distribuitor: prețurile, metodele de plată și prețurile „de la” se refac */
async function afterDist(){
  if(API){ try{ const c = await DB.config(); if(c){ if(c.cfg) CFG.fromPrice = c.cfg.fromPrice; PAY = c.pay; SELLER = c.seller; DIST = c.dist; } }catch(er){} }
  for(const k in CARDP) delete CARDP[k];
  CR.distFill = 0; renderDist(); refreshPrice();
  if(VIEW_NOW === 'alege') renderAlege(); if(VIEW_NOW === 'cerere') renderCerere();
}
function confirmDel(btn){ if(btn.dataset.sure){ return true; } btn.dataset.sure = 1; btn.textContent = 'Șterg?'; btn.style.width = 'auto'; btn.style.padding = '0 10px'; btn.style.borderRadius = '999px'; btn.style.background = '#e6332a'; btn.style.color = '#fff'; setTimeout(() => { delete btn.dataset.sure; btn.textContent = '⋯'; btn.removeAttribute('style'); }, 2500); return false; }
$('prBody').addEventListener('input', e => { if(e.target.id === 'pq'){ PQ = e.target.value; clearTimeout(e.target._t); e.target._t = setTimeout(() => { renderProiecte().then(() => { const q = $('pq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }); }, 250); } });
$('prBody').addEventListener('change', e => { if(e.target.id === 'psort'){ PSORT = e.target.value; renderProiecte(); } });
$('prBody').addEventListener('click', async e => { if(e.target.id === 'mlSend'){ const m = $('mlMail').value.trim(); if(!/^\S+@\S+\.\S+$/.test(m)) return toast('Scrie o adresă de e-mail validă.'); try{ await DB.magic(m); toast('Ți-am trimis linkul pe e-mail.'); }catch(er){ toast(er.message); } } });
$('burger').onclick = () => $('nav').classList.toggle('open');

/* finalizarea comenzii: comanda se creează cu prețul calculat automat, apoi se plătește */
$('crForm').addEventListener('click', async e => {
  if(e.target.closest('#sigClear')){ SIG.has = false; SIG.strokes = []; SIG.rev = ''; initSigPad(); batPreview(); }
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
$('crForm').addEventListener('input', e => { if(/^c(Nume|Firma)$/.test(e.target.id || '')){ readCerere(); clearTimeout(window.__bw); window.__bw = setTimeout(batPreview, 400); } if(/^c(Oras|Jud)$/.test(e.target.id || '')){ readCerere(); clearTimeout(window.__sh); window.__sh = setTimeout(ensureShip, 500); } });
$('crForm').addEventListener('change', e => { if(e.target.id === 'cJud'){ readCerere(); ensureShip(); } });
$('crSum').addEventListener('click', async e => {
  if(e.target.closest('#crSend')){
    const c = readCerere(), miss = [];
    if(CR.tip === 'pj' && !c.firma) miss.push('compania');
    if(!c.nume) miss.push('persoana de contact'); if(!c.tel) miss.push('telefonul'); if(!/^\S+@\S+\.\S+$/.test(c.mail||'')) miss.push('un e-mail valid');
    if(CR.delivery !== 'ridicare' && (!c.oras || !c.adr)) miss.push('adresa de livrare');
    const err = m => { $('crErr').textContent = m; $('crErr').scrollIntoView({block:'center', behavior:'smooth'}); };
    if(miss.length) return err('Completează ' + miss.join(', ') + '.');
    if(CFG.products[S.prod].handles && S.thick < 50 && !c.export) return err('Confirmă că sacoșele sub 50 µm sunt pentru livrare în afara României, sau alege 50 µm.');
    if(!CR.pay) return err('Alege metoda de plată (pasul 3).');
    if(PROOF.key !== revKey()){ resetApproval(); renderCerere(); return err('Proiectul s-a schimbat. Verifică noua versiune a bunului de tipar și semnează din nou.'); }
    if(!PROOF.id) return err(PROOF.err || 'Bunul de tipar se pregătește. Încearcă din nou peste câteva secunde.');
    if(!SIG.has || SIG.rev !== PROOF.rev) return err('Semnează bunul de tipar (pasul 4). Semnătura aprobă tiparul.');
    if(!c.terms) return err('Bifează termenii și condițiile.');
    if(!c.gdpr) return err('Bifează acordul pentru folosirea datelor.');
    const btn = e.target.closest('#crSend'), label = btn.innerHTML; btn.disabled = true; btn.textContent = 'Pregătim comanda…';
    try{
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
        proofId:PROOF.id, sig:$('sigPad').toDataURL('image/png'), signer:{nume:c.nume, firma:CR.tip === 'pj' ? c.firma : ''}, expect:{total:CRTOT ? CRTOT.total : null}});
      CUR.orderN = o.n; await saveNow();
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
async function saveNow(){ clearTimeout(svT); const thumb = await mockPNG('f', 300); await DB.saveProject({id:CUR.id, name:S.name, prod:S.prod, label:geo().label, qty:S.qty, created:CUR.created || Date.now(), updated:Date.now(), thumb, orderN:CUR.orderN || null, design:designState()}); }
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
$('btnNew').onclick = () => { location.hash = '#alege'; };
$('btnPrev').onclick = () => { cv().discardActiveObject(); cv().requestRenderAll(); location.hash = '#preview'; };
$('btnOrder').onclick = () => goBuy();
$('ckline').addEventListener('click', e => { if(e.target.closest('#ckBtn')) showChecks(); });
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
        d = moved || scaled ? {sx:scaled ? o.scaleX/L.s : D.sx, sy:scaled ? o.scaleY/L.s : D.sy, dx:(ct.x - ax - L.hx)/L.s, dy:(ct.y - ay - L.hy)/L.s} : D;
      } else d = {sx:o.scaleX, sy:o.scaleY, dx:ct.x - ax, dy:ct.y - ay};
      const r = o.getBoundingRect(true, true), f = d.sx/(o.scaleX || 1);
      items.push({o, d, w:r.width*f, h:r.height*f});
    }
    if(!items.length) continue;
    let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
    for(const it of items){ x1 = Math.min(x1, it.d.dx - it.w/2); x2 = Math.max(x2, it.d.dx + it.w/2); y1 = Math.min(y1, it.d.dy - it.h/2); y2 = Math.max(y2, it.d.dy + it.h/2); }
    const s = Math.min(1, b.w/Math.max(x2 - x1, 1e-6), b.h/Math.max(y2 - y1, 1e-6));
    const inside = (lo, hi, zlo, zhi) => lo < zlo ? zlo - lo : hi > zhi ? zhi - hi : 0;
    const hx = inside(bx + x1*s, bx + x2*s, b.x, b.x + b.w), hy = inside(by + y1*s, by + y2*s, b.y, b.y + b.h);
    H[k].busy++;
    for(const {o, d} of items){
      const nx = bx + d.dx*s + hx, ny = by + d.dy*s + hy;
      o.set({scaleX:d.sx*s, scaleY:d.sy*s});
      o.setPositionByOrigin(new fabric.Point(nx, ny), 'center', 'center'); o.setCoords();
      o.dsn = d; o.lay = {sx:o.scaleX, sy:o.scaleY, cx:nx, cy:ny, s, hx, hy};
    }
    H[k].busy--; c.requestRenderAll();
  }
}
function setProduct(patch){
  const old = geo();
  Object.assign(S, patch);
  const P = CFG.products[S.prod];
  if(patch.prod){ S.var = ''; Object.assign(S, P.d); if(S.qty < P.moq || S.qty % P.step || (P.unit === 'kg') !== (CFG.products[patch._from]?.unit === 'kg')) S.qty = P.tiers[1] || P.moq; if(!P.btd) S.btd = false; }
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
function filmChanged(){ drawBag(); repaintAll(); changed(); }
$('pLeft').addEventListener('click', e => {
  const t = e.target.closest('button, tr[data-q]'); if(!t || t.disabled) return;
  const d = t.dataset;
  if(t.id === 'qtyAlt'){ QTY_CUSTOM = true; renderLeft(); $('qtyIn').focus(); return; }
  if(t.id === 'priceAll'){ openDlg('Toate prețurile', priceMatrixHtml()); return; }
  if(d.th){ const L = thickList(CFG.products[S.prod]), i = L.indexOf(nearThick(CFG.products[S.prod], S.thick)); setThick(L[clamp(i + (d.th === '+' ? 1 : -1), 0, L.length - 1)]); return; }
  if(d.var){ setProduct({var:d.var}); return; }
  if(d.verso !== undefined){ setVerso(!S.verso); return; }
  if(d.prod && d.prod !== S.prod) setProduct({prod:d.prod, _from:S.prod});
  else if(d.film){ if(d.film === 'custom'){ const ci = $('filmCustom'); if(ci){ ci.click(); } if(!S.filmHex) setCustomFilm(CFG.films.custom.hex); } S.film = d.film; filmToast(fixFilmIn()); filmChanged(); }
  else if(d.q){ S.qty = +d.q; store.set('eld_tiers', 1); changed(); }
  else if(d.mat){ setProduct({mat:d.mat}); }
});
$('pLeft').addEventListener('change', e => {
  const t = e.target;
  if(t.id === 'selSize') setProduct({size:+t.value});
  if(t.id === 'selMat') setProduct({mat:t.value});
  if(t.id === 'thIn'){ setThick(parseInt(t.value) || 50); }
  if(t.id === 'filmCustom'){ setCustomFilm(t.value); S.film = 'custom'; filmToast(fixFilmIn()); filmChanged(); }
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
const PHONE = () => innerWidth <= 760;
const sheetOn = () => $('edgrid').dataset.sheet === 'on';
function setSheet(on){
  $('edgrid').dataset.sheet = on ? 'on' : 'off'; document.documentElement.classList.toggle('eld-lock', !!on && PHONE());
  if(!on){ cv().discardActiveObject(); cv().requestRenderAll(); renderRight(); }
  requestAnimationFrame(() => { layoutPanes(); });
}
function setMTab(m){
  $('edgrid').dataset.mtab = m; renderMTabs();
  if(m === 'produs' && sheetOn()) setSheet(false);
  requestAnimationFrame(() => layoutPanes());
}
function renderMTabs(){ const m = $('edgrid').dataset.mtab || 'design'; $('mtabs').innerHTML = [['produs','Produs și preț','bag'],['design','Design','graf']].map(([k,n,i]) => `<button type="button" data-mt="${k}" aria-pressed="${m===k}">${svgI(i,18)}${n}</button>`).join(''); }
renderMTabs();
$('mtabs').addEventListener('click', e => { const b = e.target.closest('[data-mt]'); if(b) setMTab(b.dataset.mt); });
$('sheetDone').onclick = () => setSheet(false);
function addPlaced(o){ place(o); RT = RT; }
$('pRight').addEventListener('click', e => {
  const t = e.target.closest('button,[data-layer]'); if(!t) return;
  const d = t.dataset, b = S.brand, c = cv(), o = c.getActiveObject();
  if(d.rt){ c.discardActiveObject(); c.requestRenderAll(); RT = d.rt; renderRight(); if(PHONE() && !sheetOn()) setSheet(true); $('pRight').scrollTop = 0; return; }
  if(d.gtab){ RT = 'grafica'; GTAB = d.gtab; refreshCtx(); return; }
  if(d.eye !== undefined){ e.stopPropagation(); const ob = c.getObjects()[+d.eye]; if(ob){ ob.visible = ob.visible === false; if(!ob.visible) c.discardActiveObject(); c.requestRenderAll(); pushHist(S.side); renderLayers(); } return; }
  if(d.layer !== undefined){ const ob = c.getObjects()[+d.layer]; if(ob && ob.kind !== 'legal' && ob.visible !== false){ c.setActiveObject(ob); c.requestRenderAll(); } return; }
  if(t.id === 'pick') return $('fileIn').click();
  if(d.addtext){ const x = mkText({t:'Titlul tău', s:'Subtitlu', m:'www.site-ul-tau.ro'}[d.addtext], {size:{t:20, s:10, m:5.5}[d.addtext], weight:{t:900, s:700, m:500}[d.addtext], font:d.addtext === 't' ? b.font : 'Montserrat'}); place(x); return; }
  if(d.msg){ place(mkText(d.msg, {size:9, font:'Montserrat', weight:800})); return; }
  if(d.shape){ place(shape(d.shape, defInk())); return; }
  if(d.icon){ const x = iconObj(d.icon, defInk()); x.scaleToHeight(40); place(x); return; }
  if(d.licon){ b.icon = d.licon; document.querySelectorAll('[data-licon]').forEach(x => x.setAttribute('aria-pressed', x.dataset.licon === b.icon)); renderLogoThumbs(); return; }
  if(d.moreicons !== undefined){ ICON_ALL = !ICON_ALL; refreshCtx(); return; }
  if(d.lfont){ b.font = d.lfont; document.querySelectorAll('[data-lfont]').forEach(x => x.setAttribute('aria-pressed', x.dataset.lfont === b.font)); document.fonts.load(`700 20px "${b.font}"`, RO_TXT).then(() => { fabric.util.clearFabricFontCache(b.font); renderLogoThumbs(); }); return; }
  if(d.logo){ const x = makeLogo(d.logo, b), pr = workPr(S.side); sizeTo(x, pr.w*0.65, pr.h*0.4, pr.x+pr.w/2, pr.y+pr.h/2); c.add(x); c.setActiveObject(x); c.requestRenderAll(); return; }
  if(d.tpl){ const tp = TPLS.find(x => x.id === d.tpl), w = $('tplWhere').value; const has = (w === 'b' ? C.b : C.f).getObjects().some(x => x.kind !== 'legal'); if(has && !t.dataset.ok){ t.dataset.ok = 1; t.lastChild.textContent = 'Apasă din nou: înlocuiește'; setTimeout(() => { delete t.dataset.ok; t.lastChild.textContent = tp.n; }, 2600); return; } applyTpl(tp, w); toast('Am aplicat șablonul „' + tp.n + '”.'); return; }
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
  if(m[t.id]){ b[m[t.id]] = t.value; RT === 'logo' ? renderLogoThumbs() : renderTplThumbs(); saveCur(); return; }
  if(!o) return;
  const pr = geo().pr[S.side];
  if(t.id === 'oSize' || t.id === 'oSizeN'){ const v = parseFloat(t.value); if(!(v > 0)) return; const bb = o.getBoundingRect(true, true), ct = o.getCenterPoint(), f = (pr.w*v/100) / bb.width; o.scaleX *= f; o.scaleY *= f; o.setPositionByOrigin(ct, 'center', 'center'); if(t.id === 'oSize') $('oSizeN').value = Math.round(v) + '%'; else $('oSize').value = v; }
  else if(t.id === 'oRot' || t.id === 'oRotN'){ const v = parseFloat(t.value); if(isNaN(v)) return; o.rotate(((v % 360) + 360) % 360); if(t.id === 'oRot') $('oRotN').value = Math.round(v) + '°'; else $('oRot').value = v; }
  else if(t.id === 'tVal') o.set('text', t.value);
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
  if(t.id === 'tAl') o.set('textAlign', t.value);
  if(t.dataset.repl){ const from = t.dataset.repl, to = t.value; for(const l of leaves(o)){ if(l.ink === from) l.ink = to; if(l.sink === from) l.sink = to; } paint(o); }
  if(t.id === 'strokeInk'){ if(t.value){ o.sink = t.value; o.set({stroke:inkHex(t.value), strokeWidth:parseFloat($('strokeW').value) || 0.6, paintFirst:'stroke', strokeLineJoin:'round'}); } else { o.sink = null; o.set({stroke:null, strokeWidth:0}); } }
  if(['oSize','oSizeN','oRot','oRotN','tVal','tSize','strokeW'].includes(t.id) || t.id === 'tAl' || t.dataset.repl || t.id === 'strokeInk'){ c.requestRenderAll(); c.fire('object:modified', {target:o}); renderSelCtx($('ctx'), o); }
});
async function setFont(o, f){
  try{ await Promise.race([document.fonts.load(`${o.fontStyle === 'italic' ? 'italic ' : ''}${o.fontWeight} 20px "${f}"`, String(o.text || '') + RO_TXT), new Promise(r => setTimeout(r, 2500))]); }catch(e){}
  fabric.util.clearFabricFontCache(f); o.set('fontFamily', f); o.initDimensions && o.initDimensions(); o.setCoords(); cv().requestRenderAll(); pushHist(S.side); refreshCtx();
}
$('hDup').onclick = () => { const c = cv(), o = c.getActiveObject(); if(!o || o.kind === 'legal') return; o.clone(cl => { copyProps(o, cl); cl.set({left:o.left+6, top:o.top+6}); if(cl.type === 'activeSelection'){ cl.canvas = c; cl.forEachObject(x => c.add(x)); cl.setCoords(); } else c.add(cl); c.setActiveObject(cl); c.requestRenderAll(); }, PROPS); };
$('hDel').onclick = () => { const c = cv(); c.getActiveObjects().filter(x => x.kind !== 'legal').forEach(x => c.remove(x)); c.discardActiveObject(); c.requestRenderAll(); };
function copyProps(a, b){ const la = leaves(a), lb = leaves(b); ['kind','meta','inks','seps','under','ink','sink','strokeOnly'].forEach(p => { if(a[p] !== undefined) b[p] = a[p]; }); la.forEach((l,i) => { if(lb[i]) ['ink','sink','strokeOnly','kind'].forEach(p => { if(l[p] !== undefined) lb[i][p] = l[p]; }); }); }
/* eticheta de pe fiecare față: numele (lucrezi pe ea), ochiul (o ascunzi) și săgețile (doar ea, mai mare) */
stage.addEventListener('click', e => {
  const fo = e.target.closest('[data-pfocus]'); if(fo){ setView(fo.dataset.pfocus); renderRight(); return; }
  const hi = e.target.closest('[data-phide]'); if(hi){ setView(hi.dataset.phide === 'f' ? 'b' : 'f'); renderRight(); return; }
  const t = e.target.closest('[data-pane]'); if(t){ setSide(t.dataset.pane); renderRight(); }
});
/* pune elementul selectat și pe cealaltă față, în același loc (verso-ul se bifează singur dacă nu era) */
function copyToOther(o){
  const to = S.side === 'f' ? 'b' : 'f', c2 = C[to];
  if(!o || o.kind === 'legal') return;
  o.clone(cl => {
    copyProps(o, cl);
    if(cl.type === 'activeSelection'){ cl.canvas = c2; cl.forEachObject(x => { fixObj(x); c2.add(x); }); c2.setActiveObject(cl); c2.discardActiveObject(); }
    else { fixObj(cl); c2.add(cl); }
    c2.requestRenderAll();
    if(to === 'b' && !S.verso) setVerso(true, true);
    if(!BOTH()) refreshMini();
    flashPane(to);
    toast(to === 'b' ? 'Am pus elementul și pe verso, în același loc.' : 'Am pus elementul și pe față, în același loc.');
  }, PROPS);
}
/* verso-ul se vede mereu lângă față; se tipărește (și se poate edita) doar dacă e bifat. Fără mesaje: costul apare în preț. */
function setVerso(on, keepSide){
  if(CFG.products[S.prod].kind === 'folie'){ layoutPanes(); return; }
  S.verso = !!on; if(on) S.versoOk = false;
  if(on && !keepSide) VWM = 'both';                 // la bifare, fețele apar una lângă alta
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
  if(e.key === 'Delete' || e.key === 'Backspace'){ e.preventDefault(); $('hDel').click(); }
  const mv = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]}[e.key];
  if(mv){ e.preventDefault(); const st = e.shiftKey ? 5 : 1; o.set({left:o.left+mv[0]*st, top:o.top+mv[1]*st}); o.setCoords(); c.requestRenderAll(); c.fire('object:modified', {target:o}); }
});
let rsT = 0;
new ResizeObserver(() => { clearTimeout(rsT); rsT = setTimeout(() => { if(VIEW_NOW === 'editor') layoutPanes(); if(!PHONE() && sheetOn()) setSheet(false); }, 60); }).observe(stage);
for(const k of ['f','b']) C[k].on('selection:created', () => { if(PHONE() && VIEW_NOW === 'editor' && !sheetOn() && $('edgrid').dataset.mtab !== 'produs'){ setSheet(true); } });
for(const k of ['f','b']) C[k].on('object:scaling', () => { const o = C[k].getActiveObject(); if(o && $('oSize')){ const pr = geo().pr[k], v = Math.round(o.getBoundingRect(true, true).width / pr.w * 100); $('oSize').value = v; $('oSizeN').value = v + '%'; } });

/* ===================== PORNIRE ===================== */
async function start(hot){
  $('logoImg').src = IMG.logo; $('logoImg2').src = IMG.logo;
  try{ const c = await DB.config(); if(c && c.cfg){ CFG = Object.assign(CFG, c.cfg); PAY = c.pay; SELLER = c.seller; DIST = c.dist; } }catch(e){ console.warn('config', e); }
  if(!API) await DB.me();
  renderDist();
  if(store.get('eld_grid')){ stage.classList.add('grid'); $('gridBtn').setAttribute('aria-pressed', true); }
  sizeCanvases();
  await fontsOk();
  const st = (hot && hot.d) ? {id:hot.cur?.id, created:hot.cur?.created, d:hot.d} : store.get('eld_cur');
  if(st && st.d && st.d.S){ CUR = {id:st.id || await DB.nextId(), created:st.created || Date.now()}; await loadDesign(st.d); $('pName').value = S.name; }
  else { await newProject('banana'); }
  renderRight(); renderLeft(); changed();
  if(!location.hash) location.hash = '#alege';
  route();
  DB.listProjects().then(l => { $('projN').textContent = l.length; $('needN').textContent = l.filter(p => !p.order || ['oferta','acceptata'].includes(p.order.status)).length; }).catch(() => {});
  const pq = new URLSearchParams(location.search).get('plata');
  if(pq) toast({ok:'Mulțumim! Plata a fost confirmată de bancă.', anulata:'Plata a fost anulată. Comanda rămâne înregistrată și o poți plăti din „Coșul meu”.', neconfirmata:'Banca nu a confirmat încă plata. Dacă suma a fost retrasă, te anunțăm pe e-mail imediat ce primim confirmarea.'}[pq] || '');
  if(pq || new URLSearchParams(location.search).get('cont')) history.replaceState(null, '', location.pathname + location.hash);
}
window.ELD = {renderMock, sideObjs, setCustomFilm, get C(){ return C; }, get S(){ return S; }, get CFG(){ return CFG; }, get CUR(){ return CUR; }, get checks(){ return lastChecks; }, plateList, DB, calc:(q) => calc(q, plateList()), jobSpec, changed, renderLeft, versoDelta, filmFor, VIEW:() => VIEW, photoSrcPx, photoDpi, rasterDpi, prodPhotoSeps, clearProdSeps, setView, get VWM(){ return VWM; }, copyToOther, setProduct, geo, shape, place, mkText};
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? null);
}
