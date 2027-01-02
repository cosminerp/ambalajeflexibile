/* ===================== COȘUL (v3.1) =====================
   Același design pe mai multe mărimi și pe alte produse, într-o singură comandă: întâi designul, apoi mărimile (se pot
   bifa mai multe), apoi materialul; „Adaugă în coș”, apoi „Pune același design și pe…” alt produs (scalat proporțional).
   La finalizare: datele și livrarea o dată, câte un bun de tipar pe produs, semnat o dată, o singură plată (comenzi grupate).
   Coșul stă în acest browser (eld_cart); fiecare rând păstrează designul lui, prețul se recalculează la fiecare afișare. */
let CART = [];
const CARTX = new Set();                                         // mărimile în plus, bifate în panoul produsului
try{ CART = (store.get('eld_cart') || []).filter(x => x && x.d && x.d.S && CFG.products[x.prod]); }catch(e){ CART = []; }
function saveCart(){ if(!store.set('eld_cart', CART)) toast('Coșul e prea mare pentru memoria browserului: rămâne doar până închizi pagina.'); updCartBtn(); }
function updCartBtn(){ const b = $('cartBtn'); if(!b) return; b.hidden = !CART.length; $('cartN').textContent = CART.length; if(typeof gateOrder === 'function') gateOrder(); }
const cartKg = it => (it.kg || 0);
/* prețul unui rând: pe site îl dă serverul, în demonstrație pagina, după aceleași formule */
async function cartPrice(it){
  const job = Object.assign({}, it.job, {qty:it.qty});
  const r = await DB.quote(job).catch(() => null); if(!r) return it;
  Object.assign(it, {unit:r.unit, net:r.net, kg:r.kg, job, inline:!!r.inline}); return it;
}
/* un rând din starea curentă a editorului */
async function cartItemNow(){
  const js = jobSpec(), it = {id:'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), prod:S.prod, size:S.size, var:S.var || '', qty:S.qty, name:S.name, label:geo().label,
    d:designState(), job:js, thumb:await mockPNG('f', 220), pid:''};
  return cartPrice(it);
}
/* „Adaugă în coș”: mărimea curentă și mărimile bifate în plus (designul se scalează proporțional pe fiecare) */
async function addToCart(){
  if(lastChecks.some(c => c.l === 'e')){ showChecks(); return; }
  const btn = $('btnCart'); if(btn) btn.disabled = true;
  try{
    const sizes = [S.size, ...[...CARTX].filter(z => z !== S.size && z < CFG.products[S.prod].sizes.length)], keep = S.size, added = [];
    for(const z of sizes){
      if(S.size !== z){ setProduct({size:z}); await new Promise(r => setTimeout(r, 120)); }
      const it = await cartItemNow(); CART.push(it); added.push(it);
    }
    if(S.size !== keep){ setProduct({size:keep}); }
    CARTX.clear(); saveCart(); renderLeft(); cartAdded(added);
  }catch(e){ toast('Nu am putut adăuga în coș: ' + e.message); }
  finally{ if(btn) btn.disabled = false; }
}
/* după adăugare: ce e în coș și același design pe alte produse (aici se vinde al doilea produs) */
function upsellChips(){
  const inCart = new Set(CART.map(x => x.prod));
  return Object.entries(CFG.products).filter(([k, P]) => prodOn(P) && k !== S.prod && !inCart.has(k))
    .map(([k, P]) => `<button type="button" class="upc" data-upsell="${k}"><img data-upimg="${k}" alt=""><span>${esc(PNAME2[k] || P.n)}</span></button>`).join('');
}
function cartAdded(added){
  const net = CART.reduce((t, x) => t + (x.net || 0), 0);
  const kinds = new Set(added.map(x => x.prod)).size;
  openDlg(added.length > 1 ? `Am adăugat ${added.length} ${kinds > 1 ? 'produse' : 'mărimi'} în coș` : 'Am adăugat în coș', `<div class="cadd">
    <ul class="cadl">${added.map(it => `<li><img src="${it.thumb}" alt=""><span><b>${esc(PNAME2[it.prod] || CFG.products[it.prod].n)}</b><small>${esc(niceLabel(it.label))} · ${ni(it.qty)} ${unitOf(CFG.products[it.prod]).U}</small></span><b>${nf(it.net)} lei</b></li>`).join('')}</ul>
    <p class="muted">În coș: ${CART.length} ${CART.length === 1 ? 'produs' : 'produse'}, ${nf(net)} lei + TVA. Transportul se calculează o singură dată, pentru tot coșul.</p>
    ${VIEW_NOW === 'editor' ? `<div class="sxc" style="margin-top:14px"><span class="sxc-i" aria-hidden="true">${svgI('layers', 20)}</span><span class="sxc-t"><b>Mai vrei și alte mărimi sau ambalaje?</b><small>Același design, în aceeași comandă. Le bifezi și le adaugi deodată.</small></span><button type="button" class="btn sm blue" data-setopen>Alege</button></div>` : ''}
    <div class="r2" style="margin-top:14px"><a class="btn" href="#cos" onclick="document.getElementById('dlg').close()">Vezi coșul</a><button type="button" class="cta" data-cartgo="1">Finalizează comanda</button></div></div>`);
  document.querySelectorAll('[data-upimg]').forEach(async im => { try{ im.src = await cardImg(im.dataset.upimg, 160); }catch(e){} });
}
/* pagina Coș: fiecare rând cu mărimea, cantitatea și prețul lui; totalul; același design pe alte produse */
async function renderCos(){
  const el = $('cosBody'); if(!el) return;
  if(!CART.length){ el.innerHTML = `<div class="card cb cempty"><h3>Coșul e gol</h3><p class="muted">Alege un ambalaj, pune sigla și adaugă-l în coș. Poți pune același design pe mai multe mărimi și produse.</p><a class="btn r" href="#alege">Alege ambalajul</a></div>`; return; }
  el.innerHTML = '<div class="card cb"><p class="muted">Recalculăm prețurile…</p></div>';
  await Promise.all(CART.map(cartPrice)); saveCart();
  const net = CART.reduce((t, x) => t + (x.net || 0), 0), vat = net*CFG.vat/100;
  el.innerHTML = `<div class="cosg"><div class="card"><ul class="cosl">${CART.map((it, i) => { const P = CFG.products[it.prod], {U, dec} = unitOf(P), tiers = [...new Set([...P.tiers, it.qty])].sort((a, b) => a - b);
      return `<li><img src="${it.thumb}" alt="${esc(PNAME2[it.prod] || P.n)}"><div class="cosi"><b>${esc(PNAME2[it.prod] || P.n)}</b><small>${esc(niceLabel(it.label))} · ${esc(matShort(it.job.mat))} ${it.job.thick} µm · ${esc(filmLabel({film:it.job.film, filmHex:it.job.filmHex || ''}, it.prod).toLowerCase())}${it.inline ? ' · tipar continuu' : ''}</small>
        <div class="cosq"><label>Cantitate <select class="sel" data-cq="${i}" aria-label="Cantitatea pentru ${esc(PNAME2[it.prod] || P.n)} ${esc(niceLabel(it.label))}">${tiers.map(q => `<option value="${q}" ${q === it.qty ? 'selected' : ''}>${ni(q)} ${U}</option>`).join('')}</select></label>
        <span class="muted">${nf(it.unit, P.unit === 'kg' ? 2 : 4)} lei/${U}</span></div></div>
        <div class="cosp"><b>${nf(it.net)} lei</b><small>+ TVA</small><span><button type="button" class="lnk" data-cedit="${i}">Modifică</button> · <button type="button" class="lnk" data-cdel="${i}">Scoate</button></span></div></li>`; }).join('')}</ul></div>
    <aside class="card cb cossum"><h3>Total coș</h3>
      <div class="coline"><span>${CART.length} ${CART.length === 1 ? 'produs' : 'produse'}</span><b>${nf(net)} lei</b></div>
      <div class="coline sub"><span>Clișee de tipar și pregătirea graficii</span><b class="g">incluse</b></div>
      <div class="coline sub"><span>TVA ${CFG.vat}%</span><b>${nf(vat)} lei</b></div>
      <div class="coline tot"><span>Total, fără transport</span><b>${nf(net + vat)} lei</b></div>
      <p class="muted" style="font-size:13px">Transportul se calculează o singură dată, pentru tot coșul, la pasul următor.</p>${tolTxt() ? `<p class="muted tolp">${esc(tolTxt())}</p>` : ''}
      <button type="button" class="cta" data-cartgo="1" style="width:100%;justify-content:center">Finalizează comanda</button>
      ${upsellChips() ? `<h4 style="margin:16px 0 8px">Pune același design și pe…</h4><div class="upcs">${upsellChips()}</div>` : ''}</aside></div>`;
  document.querySelectorAll('[data-upimg]').forEach(async im => { try{ im.src = await cardImg(im.dataset.upimg, 160); }catch(e){} });
}
/* același design pe alt produs: editorul trece pe produsul ales (relayout proporțional), clientul îl verifică și îl adaugă */
async function upsellTo(k){
  closeDlg();
  if(VIEW_NOW !== 'editor'){ const src = CART.length ? CART[CART.length - 1] : null; if(src && src.prod !== S.prod) await loadDesign(src.d); location.hash = '#editor'; }
  setProduct({prod:k, _from:S.prod}); CARTX.clear(); renderLeft();
  toast(`Am pus același design pe ${(PNAME2[k] || CFG.products[k].n).toLowerCase()}. Verifică-l, alege mărimile și adaugă-l în coș.`);
}
/* finalizarea coșului: primul produs intră în editor (bunul lui de tipar e cel de pe pagină), celelalte merg la trimitere */
async function goCartCheckout(){
  if(!CART.length) return;
  closeDlg(); CR.cart = true;
  const first = CART[0]; await loadDesign(first.d); S.qty = first.qty; $('pName').value = S.name;
  CUR = {id:first.pid || '', created:Date.now(), rev:0, clientId:CUR.clientId || 0}; PRISTINE = ''; changed();
  location.hash = '#cerere';
}
const cartMode = () => !!(CR.cart && CART.length > 1);
const cartExtra = () => cartMode() ? CART.slice(1) : [];
document.addEventListener('click', async e => {
  const t = e.target;
  if(t.closest('#btnCart')){ e.preventDefault(); addToCart(); return; }
  const go = t.closest('[data-cartgo]'); if(go){ e.preventDefault(); goCartCheckout(); return; }
  const up = t.closest('[data-upsell]'); if(up){ e.preventDefault(); upsellTo(up.dataset.upsell); return; }
  const cx = t.closest('[data-cx]'); if(cx){ const z = +cx.dataset.cx; if(CARTX.has(z)) CARTX.delete(z); else CARTX.add(z); cx.setAttribute('aria-pressed', CARTX.has(z)); const n = $('cxN'); if(n) n.textContent = CARTX.size ? `+${CARTX.size}` : ''; if(typeof gateOrder === 'function') gateOrder(); return; }
  const del = t.closest('[data-cdel]'); if(del){ CART.splice(+del.dataset.cdel, 1); saveCart(); renderCos(); return; }
  const ed = t.closest('[data-cedit]'); if(ed){ const it = CART.splice(+ed.dataset.cedit, 1)[0]; saveCart(); await loadDesign(it.d); S.qty = it.qty; $('pName').value = S.name; CUR = {id:it.pid || '', created:Date.now(), rev:0, clientId:CUR.clientId || 0}; PRISTINE = ''; changed(); location.hash = '#editor'; toast('Am deschis produsul în editor. După modificări, adaugă-l din nou în coș.'); }
});
document.addEventListener('change', async e => {
  const q = e.target.closest('[data-cq]'); if(!q) return;
  const it = CART[+q.dataset.cq]; if(!it) return; it.qty = +q.value; await cartPrice(it); saveCart(); renderCos();
});
/* mărimile în plus, în panoul produsului: butoane de bifat (aceeași grafică, scalată proporțional) */
function cartSizesHtml(){
  const P = CFG.products[S.prod]; if(P.kind === 'folie' || P.sizes.length < 2) return '';
  return `<details class="cxs" ${CARTX.size ? 'open' : ''}><summary class="lnk">Vreau și alte mărimi cu același design <span id="cxN">${CARTX.size ? `+${CARTX.size}` : ''}</span></summary>
    <div class="cxg" role="group" aria-label="Mărimi în plus">${P.sizes.map((z, i) => i === S.size ? '' : `<button type="button" data-cx="${i}" aria-pressed="${CARTX.has(i)}">${esc(typeof z[2] === 'string' ? `${z[2]} · ` : '')}${z[0]}×${z[1]}</button>`).join('')}</div>
    <p class="small">Se adaugă în coș odată cu mărimea aleasă, cu sigla mărită sau micșorată proporțional.</p></details>`;
}
/* totalurile paginii de finalizare, pentru tot coșul */
function cartTotals(r, ship){
  const nets = [r.net, ...cartExtra().map(x => x.net || 0)], net = r2(nets.reduce((a, b) => a + b, 0)), vat = r2((net + (ship || 0))*CFG.vat/100);
  return {cd:0, net, vat, total:r2(net + (ship || 0) + vat)};
}
/* demonstrația și site-ul: un grup de comenzi (coșul), închis după ce toate produsele au fost trimise */
async function submitCart(c, placeOne, btn){
  const extra = cartExtra(), gid = await DB.groupStart(extra.length + 1), saved = CART.slice();
  btn.textContent = `Trimitem produsul 1 din ${extra.length + 1}…`;
  const orders = [await placeOne({group:gid})];
  CART[0].pid = CUR.id; CART[0].n = orders[0].n;
  for(let i = 0; i < extra.length; i++){
    const it = extra[i]; btn.textContent = `Trimitem produsul ${i + 2} din ${extra.length + 1}…`;
    await loadDesign(it.d); S.qty = it.qty; CUR = {id:it.pid || '', created:Date.now(), rev:0, clientId:CUR.clientId || 0};
    Object.assign(PROOF, {key:'', id:0, ver:0, rev:'', exp:0}); BATBASE = null;
    if(!(await ensureProof(true)) || !PROOF.id) throw new Error(PROOF.err || `Nu am putut pregăti bunul de tipar pentru produsul ${i + 2}.`);
    SIG.rev = PROOF.rev;                                          // semnătura aprobă bunurile de tipar ale tuturor produselor din coș
    const o = await placeOne({group:gid}); it.pid = CUR.id; it.n = o.n; orders.push(o);
  }
  const g = await DB.groupClose(gid);
  CART = []; saveCart(); CR.cart = false;
  await loadDesign(saved[0].d).catch(() => {}); CUR = {id:'', created:Date.now(), rev:0, clientId:0}; PRISTINE = ''; PRISTINE_SET = true;   // o copie nouă: comenzile au proiectele lor
  return {gid, g, orders};
}
/* comanda grupată: produsele, totalul și plata (pe site: pagina securizată a procesatorului; aici: simulare) */
const GST = {oferta:['Ofertă, de plătit', 'y'], acceptata:['Acceptată, se plătește prin OP', 'y'], verificare:['În lucru', 'g'], platita:['Plătită', 'g'], productie:['În producție', 'g'], livrata:['Livrată', 'g'], anulata:['Anulată', 'r'], expirata:['Expirată', 'r']};
async function renderGrup(id){
  const el = $('grBody'); if(!el) return;
  let g = null; try{ g = await DB.getGroup(id); }catch(e){}
  if(!g){ el.innerHTML = '<div class="card cb">Nu am găsit această comandă.</div>'; return; }
  const unpaid = g.orders.some(o => o.status === 'oferta'), card = g.orders[0] && g.orders[0].payMethod === 'card';
  $('grSub').textContent = `Comanda ${g.id} · ${g.orders.length} ${g.orders.length === 1 ? 'produs' : 'produse'}, o singură livrare${API ? '' : ' · demonstrație, fără tranzacție reală'}.`;
  el.innerHTML = `<div class="cosg"><div class="card"><ul class="cosl">${g.orders.map(o => { const st = GST[o.status] || [o.status, 'n'];
      return `<li><img src="${o.thumb}" alt=""><div class="cosi"><b>${esc(o.name)}</b><small>${esc(niceLabel(o.label))} · ${ni(o.qty)} buc. · ${esc(o.id)}</small><span class="badge ${st[1]}">${esc(st[0])}</span></div><div class="cosp"><b>${nf(o.total)} lei</b><small>cu TVA${o.ship ? ' și transport' : ''}</small><a class="lnk" href="#comanda-${o.n}">Detalii</a></div></li>`; }).join('')}</ul></div>
    <aside class="card cb cossum"><h3>Total comandă</h3>
      ${g.ship ? `<div class="coline sub"><span>Livrare: ${esc(g.ship.label)}</span><b>${g.ship.cost ? nf(g.ship.cost) + ' lei' : 'gratuit'}</b></div>` : ''}
      <div class="coline tot"><span>Total, cu TVA</span><b>${nf(g.total)} lei</b></div>
      ${unpaid && card ? (API ? `<button type="button" class="cta" id="grPay" data-g="${esc(g.id)}" style="width:100%;justify-content:center">${svgI('lock', 18)}Plătește ${nf(g.total)} lei</button>`
        : `<div class="note" style="margin:10px 0">${svgI('lock', 18)}<span>Pe site, clientul plătește o singură dată, pentru tot coșul, pe pagina securizată a procesatorului de plăți.</span></div><button type="button" class="cta" id="grDemo" data-g="${esc(g.id)}" style="width:100%;justify-content:center">Simulează plata reușită</button>`)
        : `<p class="muted" style="margin-top:8px">${g.paid || !unpaid ? 'Am primit comanda. Îți scriem pe e-mail la fiecare pas.' : 'Plătești pe baza facturilor proforme primite pe e-mail.'}</p>`}
      <p class="err" id="grErr" role="alert"></p></aside></div>`;
}
document.addEventListener('click', async e => {
  const d = e.target.closest('#grDemo'); if(d){ d.disabled = true; await DB.demoPaidGroup(d.dataset.g); toast('Plata a fost confirmată (demonstrație). Comenzile au intrat în lucru.'); renderGrup(d.dataset.g); refreshProjN(); return; }
  const p = e.target.closest('#grPay'); if(p){ p.disabled = true; try{ const r = await DB.groupPay(p.dataset.g); if(r.redirect){ (window.top || window).location.href = r.redirect; return; } renderGrup(p.dataset.g); }catch(er){ $('grErr').textContent = er.message; p.disabled = false; } }
});

/* ===================== ACELAȘI DESIGN PE MAI MULTE AMBALAJE, ÎNTR-O COMANDĂ (v3.6) =====================
   Grafica se face o singură dată. Apoi clientul bifează mărimile și celelalte ambalaje (de ex. trei mărimi de sacoșe și un
   colțar), cu cantitatea fiecăruia, și le pune în coș deodată: designul se așază singur pe fiecare, proporțional cu zona
   de tipar, iar culoarea foliei trece și ea. În fereastră prețul e estimat (grafica scalată); în coș, fiecare produs are
   prețul lui exact, iar comanda pleacă o dată, cu o singură livrare și o singură plată. */
IC2.cart = '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2"/><circle cx="10" cy="20.5" r="1.2"/><circle cx="17" cy="20.5" r="1.2"/>';
const SETX = {sel:new Map(), est:new Map(), seq:0, busy:false};
const setKey = (p, z) => p + '|' + z;
const setInks = () => { const pl = plateList(); return {f:new Set(pl.filter(p => p.side === 'f').map(p => p.ink)).size, b:new Set(pl.filter(p => p.side === 'b').map(p => p.ink)).size}; };
/* de ce nu se poate pune designul pe un produs (limite reale din administrare), altfel '' */
function setWhyNot(k){
  const P = CFG.products[k], n = setInks(), mx = +P.maxInks || 6;
  if(n.f > mx) return `Se tipărește cu cel mult ${mx === 1 ? 'o culoare' : mx + ' culori'}; designul tău are ${n.f}. Alege o variantă cu mai puține culori (pasul „Culorile”).`;
  if(n.b > mx) return `Versoul are ${n.b} culori; produsul se tipărește cu cel mult ${mx}.`;
  return '';
}
const setQtys = P => [...new Set([P.moq, ...(P.tiers || [])])].filter(q => q >= P.moq).sort((a, b) => a - b);
/* comanda estimată pentru alt produs sau altă mărime: clișeele cresc sau scad odată cu zona de tipar, ca la așezarea designului */
function setJob(k, z, qty){
  const js = jobSpec(qty), P = CFG.products[k], g0 = geo(), g1 = geoFor(k, z), f = filmCarry(k, S.film, S.filmHex);
  const mat = P.mats.includes(S.mat) ? S.mat : P.d.mat, co = coexOn(k, mat);
  const sc = side => { const a = g0.pr[side] || g0.pr.f, b = g1.pr[side] || g1.pr.f; return {p:Math.min(b.w/a.w, b.h/a.h), w:b.w, h:b.h}; };
  const plates = js.plates.filter(p => P.kind !== 'folie' || p.side === 'f').map(p => { const s = sc(p.side); return Object.assign({}, p, {w:+Math.min(s.w, p.w*s.p).toFixed(1), h:+Math.min(s.h, p.h*s.p).toFixed(1)}); });
  return Object.assign({}, js, {prod:k, size:z, mat, thick:nearThick(P, S.thick), film:f.film, filmHex:f.film === 'custom' ? f.hex : '', filmIn:co ? coexInner(k, f.film) : '', filmInHex:'',
    var:P.vars ? (P.d.var || P.vars[0].id) : '', qty, btd:false, sides:P.kind === 'folie' ? 1 : js.sides, plates});
}
function setOpen(){
  if(VIEW_NOW !== 'editor') return;
  if(lastChecks.some(c => c.l === 'e')){ showChecks(); return; }
  if(!SETX.sel.size) SETX.sel.set(setKey(S.prod, S.size), S.qty);
  openDlg('Același design pe mai multe ambalaje', setDlgHtml(), 'sxd');
  setEstimate();
}
function setDlgHtml(){
  const ks = [S.prod, ...HORD.filter(k => k !== S.prod), ...Object.keys(CFG.products).filter(k => k !== S.prod && !HORD.includes(k))].filter(k => CFG.products[k] && prodOn(CFG.products[k]));
  const sec = k => {
    const P = CFG.products[k], why = setWhyNot(k), {U} = unitOf(P), img = himg('p-' + k), qs = setQtys(P), cur = k === S.prod;
    const rows = P.sizes.map((z, i) => {
      const key = setKey(k, i), on = SETX.sel.has(key), q = SETX.sel.get(key) || (cur && i === S.size ? S.qty : qs[0]);
      return `<li class="sx-r${on ? ' on' : ''}"><button type="button" class="sx-c" data-sxk="${key}" role="checkbox" aria-checked="${on}" ${why ? 'disabled' : ''}><span class="sx-b" aria-hidden="true">${svgI('check', 14)}</span><span class="sx-n">${esc(sizeLabel(P, z))}${cur && i === S.size ? ' <small>mărimea din editor</small>' : ''}</span></button>
        <label class="sx-q"><span class="sr">Cantitatea pentru ${esc(sizeLabel(P, z))}</span><select class="sel" data-sxq="${key}" ${why ? 'disabled' : ''}>${[...new Set([...qs, q])].sort((a, b) => a - b).map(v => `<option value="${v}" ${v === q ? 'selected' : ''}>${ni(v)} ${U}</option>`).join('')}</select></label>
        <span class="sx-p" data-sxp="${key}" aria-live="polite"></span></li>`; }).join('');
    return `<section class="sx-s${why ? ' off' : ''}"><div class="sx-h">${img ? `<img src="${img}" alt="" width="68" height="63" loading="lazy">` : ''}<div><h4>${esc(PNAME2[k] || P.n)}</h4><small>${why ? esc(why) : esc(P.sub || '')}</small></div></div>
      <ul class="sx-l">${rows}</ul></section>`;
  };
  return `<div class="sx"><p class="sx-i">Bifează mărimile și ambalajele pe care vrei același design, cu cantitatea fiecăruia. Îl așezăm singuri pe fiecare; le comanzi împreună, cu o singură livrare.</p>
    <div class="sx-all">${ks.map(sec).join('')}</div>
    <div class="sx-f"><div class="sx-t" id="sxT" aria-live="polite"></div><button type="button" class="cta" id="sxGo">${svgI('cart', 18)}<span>Adaugă în coș</span></button></div></div>`;
}
/* prețurile estimate ale rândurilor bifate și totalul */
async function setEstimate(){
  const seq = ++SETX.seq, t = $('sxT'); if(!t) return;
  const sel = [...SETX.sel.entries()];
  const lbl = n => `${n} ${n === 1 ? 'produs ales' : 'produse alese'}`;
  t.innerHTML = `<b>${lbl(sel.length)}</b><span>Calculăm prețul…</span>`;
  const go = $('sxGo'); if(go){ go.disabled = !sel.length; go.querySelector('span').textContent = sel.length > 1 ? `Adaugă toate ${sel.length} în coș` : 'Adaugă în coș'; }
  document.querySelectorAll('[data-sxp]').forEach(el => { if(!SETX.sel.has(el.dataset.sxp)) el.textContent = ''; });
  let tot = 0, ok = true;
  for(const [key, q] of sel){
    const [k, z] = key.split('|'), P = CFG.products[k], dec = P.unit === 'kg' ? 2 : 4, ck = key + '|' + q + '|' + quoteKey();
    let r = SETX.est.get(ck);
    if(!r){ try{ r = await DB.quote(setJob(k, +z, q)); SETX.est.set(ck, r); }catch(er){ r = null; } }
    if(seq !== SETX.seq) return;
    const el = document.querySelector(`[data-sxp="${key}"]`);
    if(r){ tot += r.net; if(el) el.textContent = `≈ ${nf(r.unit, dec)} lei/${unitOf(P).u} · ${nf(r.net)} lei`; } else { ok = false; if(el) el.textContent = 'preț indisponibil'; }
  }
  if(seq !== SETX.seq || !$('sxT')) return;
  t.innerHTML = sel.length ? `<b>${lbl(sel.length)}</b><span>${ok ? `estimat ${nf(tot)} lei + TVA` : 'unele prețuri le vezi în coș'} · prețul exact îl vezi în coș</span>` : `<b>Nimic ales</b><span>Bifează cel puțin o mărime.</span>`;
}
/* „Adaugă în coș”: fiecare produs ales, cu designul așezat pe el; editorul revine apoi exact cum era */
async function setAddAll(){
  if(SETX.busy) return;
  const lines = [...SETX.sel.entries()].map(([key, qty]) => { const [prod, size] = key.split('|'); return {prod, size:+size, qty}; })
    .sort((a, b) => (a.prod === S.prod ? 0 : 1) - (b.prod === S.prod ? 0 : 1));
  if(!lines.length) return;
  const go = $('sxGo'), keep = designState(), added = [];
  SETX.busy = true; if(go) go.disabled = true;
  try{
    for(let i = 0; i < lines.length; i++){
      const L = lines[i]; if(go) go.querySelector('span').textContent = `Adăugăm ${i + 1} din ${lines.length}…`;
      if(S.prod !== L.prod) setProduct({prod:L.prod, _from:S.prod});
      if(S.size !== L.size) setProduct({size:L.size});
      S.qty = L.qty;
      await new Promise(r => setTimeout(r, 160));
      const it = await cartItemNow(); CART.push(it); added.push(it);
    }
  }catch(er){ toast('Nu am putut adăuga toate produsele în coș: ' + er.message); }
  finally{
    await loadDesign(keep); $('pName').value = S.name;
    SETX.busy = false; SETX.sel.clear(); SETX.est.clear();
    if(typeof realvKick === 'function') realvKick();
  }
  if(added.length){ saveCart(); renderLeft(); cartAdded(added); }
}
document.addEventListener('click', e => {
  if(e.target.closest('[data-setopen]')){ e.preventDefault(); setOpen(); return; }
  const c = e.target.closest('[data-sxk]');
  if(c && !c.disabled){
    const key = c.dataset.sxk, li = c.closest('.sx-r'), q = +(li.querySelector('[data-sxq]') || {}).value || 0;
    if(SETX.sel.has(key)) SETX.sel.delete(key); else SETX.sel.set(key, q);
    c.setAttribute('aria-checked', SETX.sel.has(key)); li.classList.toggle('on', SETX.sel.has(key)); setEstimate(); return;
  }
  if(e.target.closest('#sxGo')){ e.preventDefault(); setAddAll(); }
});
document.addEventListener('change', e => {
  const q = e.target.closest('[data-sxq]'); if(!q) return;
  const key = q.dataset.sxq; SETX.sel.set(key, +q.value);
  const b = document.querySelector(`[data-sxk="${key}"]`); if(b){ b.setAttribute('aria-checked', 'true'); b.closest('.sx-r').classList.add('on'); }
  setEstimate();
});
/* în panoul produsului: intrarea, la vedere, sub mărime */
function setCardHtml(){
  if(Object.values(CFG.products).filter(prodOn).length < 2 && CFG.products[S.prod].sizes.length < 2) return '';
  return `<div class="sxc"><span class="sxc-i" aria-hidden="true">${svgI('layers', 20)}</span><span class="sxc-t"><b>Același design pe mai multe ambalaje</b><small>Alte mărimi, colțare, plicuri, într-o singură comandă.</small></span><button type="button" class="btn sm blue" data-setopen>Alege</button></div>`;
}
