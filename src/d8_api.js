
/* ===================== DATE: server (site) sau browser (demonstrație) =====================
   Cu data-api="/api" pe #eld, totul trece prin server: prețuri, proiecte, oferte, plăți, FAN Courier.
   Fără el, pagina merge singură, cu proiectele ținute în acest browser. */
const API = ROOT.dataset.api || '';
const TOKEN = (() => { let t = store.get('eld_token'); if(!t){ t = Array.from(crypto.getRandomValues(new Uint8Array(18)), b => b.toString(16).padStart(2,'0')).join(''); store.set('eld_token', t); } const q = new URLSearchParams(location.search).get('cont'); if(q && /^[a-f0-9]{36}$/.test(q)){ t = q; store.set('eld_token', t); } return t; })();
/* contul de distribuitor (prețurile și plata lui), metodele de plată permise și datele firmei pentru proformă */
let DIST = null, PAY = null, SELLER = null;
const DTOK = () => store.get('eld_dist') || '';
async function call(path, body, method){
  const hd = {'Content-Type':'application/json', 'X-Eld-Client':TOKEN}, dt = DTOK(); if(dt && dt !== 'demo') hd['X-Eld-Dist'] = dt;
  const r = await fetch(API + path, {method:method || (body ? 'POST' : 'GET'), headers:hd, body:body ? JSON.stringify(body) : undefined});
  let j = null; try{ j = await r.json(); }catch(e){}
  if(!r.ok || !j || j.error) throw new Error((j && j.error) || ('Serverul a răspuns ' + r.status));
  return j;
}
/* demonstrația (fără server): un cod și un cont de distribuitor de probă, ca să se vadă cum funcționează */
const DEMO = {codes:{BINE10:{type:'pct', value:10, label:'−10%'}}, dist:{email:'distribuitor@exemplu.ro', pass:'demo2026', d:{firma:'Distribuitor Demo SRL', nume:'Andrei Pop', email:'distribuitor@exemplu.ro', cui:'RO12345678', tel:'0722 000 000', adr:'Str. Exemplu nr. 1, Focșani, jud. Vrancea', disc:15, own:false, pay:['card','op','termen'], termDays:30, limit:50000, open:0}}};
function codeLocal(code, net){
  const c = String(code || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 40); if(!c) return {ok:false, code:'', msg:''};
  const d = DEMO.codes[c]; if(!d) return {ok:false, code:c, msg:`Codul „${c}” nu există sau nu mai este activ.`};
  if(DIST) return {ok:false, code:c, msg:'Codul nu se cumulează cu prețul de distribuitor.'};
  const disc = d.type === 'fix' ? Math.min(net, d.value) : Math.round(net*d.value)/100;
  return {ok:true, code:c, type:d.type, value:d.value, disc:+disc.toFixed(2), label:d.label, msg:''};
}
const platesFor = job => (job.plates || []).map(p => { const pw = p.w + 2*CFG.plateMargin, ph = p.h + 2*CFG.plateMargin, cm2 = pw*ph/100; return Object.assign({}, p, {pw, ph, cm2, cost:Math.max(CFG.plateMin, cm2*CFG.plateCm2)}); });
function calcLocal(job){
  const pl = platesFor(job), r = calc(job.qty, pl), P = CFG.products[S.prod];
  const qs = P.tiers.concat(P.tiers.includes(job.qty) ? [] : [job.qty]).sort((a,b) => a-b);
  r.tiers = qs.map(q => ({q, unit:calc(q, pl).unit}));
  r.mats = P.mats.map(m => ({id:m, unit:calc(job.qty, pl, {mat:m}).unit}));
  r.matrix = {}; for(const q of qs) for(const m of P.mats) r.matrix[q + '|' + m] = calc(q, pl, {mat:m}).unit;
  if(P.kind !== 'folie'){
    const front = pl.filter(p => p.side !== 'b'); let back = pl.filter(p => p.side === 'b'), est = false;
    if(!back.length || job.sides !== 2){ const pr = geo().pr.b; back = platesFor({plates:[{side:'b', ink:(front[0] || {}).ink || 'negru', custom:false, w:pr.w*0.5, h:pr.h*0.25, raster:false}]}); est = true; }
    const a = calc(job.qty, front), b = calc(job.qty, front.concat(back));
    r.verso = {unit:+Math.max(0, b.unit - a.unit).toFixed(4), net:+Math.max(0, b.net - a.net).toFixed(2), est};
  }
  r.dist = DIST ? {firma:DIST.firma, disc:DIST.disc, own:false} : null;
  return r;
}
/* totalul comenzii, la fel ca pe server: produse − cod + transport, apoi TVA */
function orderTotalsLocal(r, cd, ship){
  const codeDisc = cd && cd.ok ? cd.disc : 0, netAfter = +(r.net - codeDisc).toFixed(2), vat = +((netAfter + ship)*CFG.vat/100).toFixed(2);
  return {unit:r.unit, net:+r.net.toFixed(2), code:cd && cd.ok ? cd.code : '', codeLabel:cd && cd.ok ? cd.label : '', codeDisc, netAfter, ship:+ship.toFixed(2), vatPct:CFG.vat, vat, disc:r.disc ? Math.round(r.disc*100) : 0, distDisc:DIST ? DIST.disc : 0, total:+(netAfter + ship + vat).toFixed(2)};
}
/* demonstrație: aceleași reguli ca pe server pentru revizii (proba de semnat), ca să se poată verifica fluxul fără server */
const demoRev = (job, design, inks) => cyrb53(JSON.stringify([job, (design && design.f && design.f.objects) || [], job.sides === 2 ? ((design && design.b && design.b.objects) || []) : [], inks || []]));
const DB = {
  remote: !!API,
  async proof(p){
    if(API){ const r = await call('/proofs', p); return r.proof; }
    const all = store.get('eld_proofs') || {}, rev = demoRev(p.job, p.design, p.customInks), now = Date.now();
    const mine = Object.values(all).filter(x => x.pid === p.projectId).sort((a, b) => b.ver - a.ver), last = mine[0];
    if(last && last.status === 'activa' && last.rev === rev && last.exp > now) return {id:last.id, ver:last.ver, rev, expires:last.exp, projectId:p.projectId};
    for(const x of mine) if(x.status === 'activa') x.status = 'inlocuita';
    const id = (store.get('eld_proof_seq') || 5000) + 1; store.set('eld_proof_seq', id);
    const pr = {id, pid:p.projectId, ver:last ? last.ver + 1 : 1, rev, exp:now + CFG.offerDays*864e5, status:'activa'};
    all[id] = pr; store.set('eld_proofs', all);
    return {id, ver:pr.ver, rev, expires:pr.exp, projectId:p.projectId};
  },
  async config(){ return API ? call('/config') : null; },
  async quote(job, code){ if(API) return call('/quote', Object.assign({}, job, code ? {code} : {})); const r = calcLocal(job); if(code) r.code = codeLocal(code, r.net); return r; },
  async ship(job, delivery, client){ if(API) return call('/ship', {job, delivery, client}); const r = calcLocal(job); return shipLocal(r.kg*1.04, delivery); },
  async login(email, pass){
    if(API){ const r = await call('/dist/login', {email, pass}); store.set('eld_dist', r.token); DIST = r.dist; PAY = r.dist.pay; return DIST; }
    if(String(email).trim().toLowerCase() === DEMO.dist.email && pass === DEMO.dist.pass){ store.set('eld_dist', 'demo'); DIST = DEMO.dist.d; PAY = DIST.pay; return DIST; }
    throw new Error('E-mailul sau parola nu sunt corecte.');
  },
  async logout(){ if(API) await call('/dist/logout', {}).catch(() => {}); store.set('eld_dist', ''); DIST = null; PAY = null; await DB.me(); },
  async me(){
    if(API){ try{ const r = await call('/dist/me'); DIST = r.dist; PAY = r.pay; if(!DIST && DTOK()) store.set('eld_dist', ''); }catch(e){} return DIST; }
    DIST = DTOK() === 'demo' ? DEMO.dist.d : null; PAY = DIST ? DIST.pay : ['card', 'op']; return DIST;
  },
  async saveProject(p){
    if(API) return call('/projects', p);
    const all = store.get('eld_projects') || {};
    all[p.id] = p;
    if(!store.set('eld_projects', all)){ delete all[p.id].design; all[p.id].heavy = 1; store.set('eld_projects', all); toast('Proiectul e prea mare pentru memoria browserului: am păstrat doar datele lui, fără grafică.'); }
    return {ok:true};
  },
  async listProjects(){
    if(API){ const r = await call('/projects'); return r.projects; }
    const all = store.get('eld_projects') || {}, orders = store.get('eld_orders') || {};
    return Object.values(all).map(p => Object.assign({}, p, {design:undefined, order:p.orderN ? orders[p.orderN] : null}));
  },
  async getProject(id){ if(API){ const r = await call('/projects/' + encodeURIComponent(id)); return r.project; } return (store.get('eld_projects') || {})[id]; },
  async deleteProject(id){ if(API) return call('/projects/' + encodeURIComponent(id), null, 'DELETE'); const all = store.get('eld_projects') || {}; delete all[id]; store.set('eld_projects', all); },
  async nextId(){ if(API){ const r = await call('/projects/new', {}); return r.id; } const n = (store.get('eld_seq') || 1047) + 1; store.set('eld_seq', n); return 'FP-' + n; },
  async createOrder(payload){
    if(API){ const r = await call('/orders', payload); return r.order; }
    // aceleași verificări ca serverul: proba aparține proiectului, e activă, neexpirată și are exact datele comenzii
    const proofs = store.get('eld_proofs') || {}, pr = proofs[payload.proofId];
    if(!pr || pr.pid !== payload.projectId) throw new Error('Bunul de tipar nu aparține acestui proiect. Verifică-l din nou și semnează.');
    if(pr.status === 'inlocuita') throw new Error('Există o versiune mai nouă a proiectului, deschisă în altă filă. Reîncarcă pagina și semnează ultima versiune.');
    if(pr.status !== 'activa') throw new Error('Această versiune a bunului de tipar a fost deja folosită pentru o comandă. Verifică-l din nou și semnează.');
    if(pr.exp < Date.now()) throw new Error('Bunul de tipar a expirat. Verifică versiunea actuală și semnează din nou.');
    if(pr.rev !== demoRev(payload.job, payload.design, payload.customInks)) throw new Error('Proiectul s-a schimbat după generarea bunului de tipar. Verifică noua versiune și semnează din nou.');
    if(!/^data:image\/png;base64,/.test(payload.sig || '')) throw new Error('Lipsește semnătura. Semnează bunul de tipar și încearcă din nou.');
    const r = calcLocal(payload.job), kg = r.kg*1.04, sh = shipLocal(kg, payload.delivery);
    if(!sh.ok) throw new Error(sh.label + '. Alege alt mod de livrare.');
    const cd = payload.code ? codeLocal(payload.code, r.net) : null; if(cd && !cd.ok) throw new Error(cd.msg);
    const pm = payload.payMethod, allowed = PAY || ['card', 'op']; if(!allowed.includes(pm)) throw new Error('Alege o metodă de plată.');
    const n = payload.projectId.replace(/\D/g,''), price = orderTotalsLocal(r, cd, sh.cost || 0);
    if(payload.expect && payload.expect.total != null && Math.abs(payload.expect.total - price.total) > 0.005) throw new Error(`Totalul s-a actualizat la ${nf(price.total)} lei. Verifică noul total și trimite din nou.`);
    if(pm === 'termen' && DIST && DIST.limit > 0 && DIST.open + price.total > DIST.limit) throw new Error(`Comanda depășește plafonul de credit (${nf(DIST.limit)} lei).`);
    const o = {n, id:payload.projectId, offer:'OF-'+n, projectId:payload.projectId, name:payload.name, status:pm === 'op' ? 'acceptata' : pm === 'termen' ? 'verificare' : 'oferta', created:Date.now(), validUntil:Date.now() + CFG.offerDays*864e5,
      client:payload.client, delivery:{method:payload.delivery, label:sh.label, cost:sh.cost||0}, thumb:payload.thumb, spec:payload.spec, price, payMethod:pm,
      dist:DIST ? {id:0, firma:DIST.firma, disc:DIST.disc} : null, pay:pm === 'termen' ? {provider:'termen', due:Date.now() + DIST.termDays*864e5, days:DIST.termDays} : null,
      consent:payload.consent || null, bat:payload.bat ? {by:payload.batBy || '', t:Date.now()} : null, events:[{t:Date.now(), s:'oferta'}],
      proof:{id:pr.id, ver:pr.ver, rev:pr.rev, signedAt:Date.now(), by:[payload.signer && payload.signer.nume, payload.signer && payload.signer.firma].filter(Boolean).join(', ')}};
    pr.status = 'semnata'; pr.order = n; store.set('eld_proofs', proofs);
    const all = store.get('eld_orders') || {}; all[n] = o; store.set('eld_orders', all);
    return o;
  },
  async getOrder(n){ if(API){ const r = await call('/orders/' + encodeURIComponent(n)); return r.order; } return (store.get('eld_orders') || {})[n]; },
  async pay(n){
    if(API) return call('/orders/' + encodeURIComponent(n) + '/pay', {});
    const o = (store.get('eld_orders') || {})[n], pr = o && o.proof ? (store.get('eld_proofs') || {})[o.proof.id] : null;
    if(!o || !pr || pr.status !== 'semnata' || String(pr.order) !== String(n) || pr.rev !== o.proof.rev) throw new Error('Pentru plată e nevoie de bunul de tipar semnat pentru versiunea curentă. Deschide proiectul, verifică bunul de tipar și semnează.');
    return {demo:true};
  },
  async demoPaid(n){ const all = store.get('eld_orders') || {}, o = all[n]; if(!o) return; o.status = 'verificare'; o.events.push({t:Date.now(), s:'platita'}, {t:Date.now(), s:'verificare'}); store.set('eld_orders', all); return o; },
  async magic(mail){ return call('/magic', {mail}); }
};

/* ===================== PROIECTUL CURENT ===================== */
let CUR = {id:'', created:0};
function designState(){ return {S:JSON.parse(JSON.stringify(S)), f:C.f.toJSON(PROPS), b:C.b.toJSON(PROPS)}; }
let svT = 0, savingThumb = 0;
function saveCur(){
  clearTimeout(svT);
  $('savedSt') && ($('savedSt').style.opacity = .45);
  svT = setTimeout(async () => {
    store.set('eld_cur', {id:CUR.id, created:CUR.created, d:designState()});
    if(!CUR.id) return;
    try{
      const thumb = await mockPNG('f', 300);
      await DB.saveProject({id:CUR.id, name:S.name, prod:S.prod, label:geo().label, qty:S.qty, created:CUR.created, updated:Date.now(), thumb, orderN:CUR.orderN || null, design:designState()});
      $('savedSt') && ($('savedSt').style.opacity = 1);
      if(!saveCur.n){ saveCur.n = 1; DB.listProjects().then(l => { $('projN').textContent = l.length; $('needN').textContent = l.filter(p => !p.order || ['oferta','acceptata'].includes(p.order.status)).length; }).catch(() => {}).finally(() => { saveCur.n = 0; }); }
    }catch(e){ console.warn(e); }
  }, 900);
}
window.claude?.hot?.snapshot?.(() => ({cur:{id:CUR.id, created:CUR.created}, d:designState()}));
