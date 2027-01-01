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
  openDlg(added.length > 1 ? `Am adăugat ${added.length} mărimi în coș` : 'Am adăugat în coș', `<div class="cadd">
    <ul class="cadl">${added.map(it => `<li><img src="${it.thumb}" alt=""><span><b>${esc(PNAME2[it.prod] || CFG.products[it.prod].n)}</b><small>${esc(niceLabel(it.label))} · ${ni(it.qty)} ${unitOf(CFG.products[it.prod]).U}</small></span><b>${nf(it.net)} lei</b></li>`).join('')}</ul>
    <p class="muted">În coș: ${CART.length} ${CART.length === 1 ? 'produs' : 'produse'}, ${nf(net)} lei + TVA. Transportul se calculează o singură dată, pentru tot coșul.</p>
    ${upsellChips() ? `<h4 style="margin:14px 0 8px">Pune același design și pe…</h4><div class="upcs">${upsellChips()}</div>` : ''}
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
