
/* ===================== DATE: server (site) sau browser (demonstrație) =====================
   Cu data-api="/api" pe #eld, totul trece prin server: prețuri, proiecte, oferte, plăți, FAN Courier.
   Fără el, pagina merge singură, cu proiectele ținute în acest browser. */
const API = ROOT.dataset.api || '';
const TOKEN = (() => { let t = store.get('eld_token'); if(!t){ t = Array.from(crypto.getRandomValues(new Uint8Array(18)), b => b.toString(16).padStart(2,'0')).join(''); store.set('eld_token', t); } const q = new URLSearchParams(location.search).get('cont'); if(q && /^[a-f0-9]{36}$/.test(q)){ t = q; store.set('eld_token', t); } return t; })();
/* contul de distribuitor (prețurile și plata lui), metodele de plată permise și datele firmei pentru proformă */
let DIST = null, PAY = null, SELLER = null, USER = null;
const DTOK = () => store.get('eld_dist') || '';
async function call(path, body, method){
  const hd = {'Content-Type':'application/json', 'X-Eld-Client':TOKEN}, dt = DTOK(); if(dt && dt !== 'demo') hd['X-Eld-Dist'] = dt;
  const r = await fetch(API + path, {method:method || (body ? 'POST' : 'GET'), headers:hd, body:body ? JSON.stringify(body) : undefined});
  let j = null; try{ j = await r.json(); }catch(e){}
  if(!r.ok || !j || j.error){ const er = new Error((j && j.error) || ('Serverul a răspuns ' + r.status)); er.status = r.status; er.data = j; throw er; }
  return j;
}
/* demonstrația (fără server): un cod și un cont de distribuitor de probă, ca să se vadă cum funcționează */
const DEMO = {user:{id:0, name:'Andrei Pop', email:'distribuitor@exemplu.ro', kind:'dist', role:'admin', roleN:'Administrator', org:'Distribuitor Demo SRL'}, codes:{BINE10:{type:'pct', value:10, label:'−10%'}}, dist:{email:'distribuitor@exemplu.ro', pass:'demo2026', d:{firma:'Distribuitor Demo SRL', nume:'Andrei Pop', email:'distribuitor@exemplu.ro', cui:'RO12345678', tel:'0722 000 000', adr:'Str. Exemplu nr. 1, Focșani, jud. Vrancea', disc:15, own:false, pay:['card','op','termen'], termDays:30, limit:50000, open:0}}};
function codeLocal(code, net){
  const c = String(code || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 40); if(!c) return {ok:false, code:'', msg:''};
  const d = DEMO.codes[c]; if(!d) return {ok:false, code:c, msg:`Codul „${c}” nu există sau nu mai este activ.`};
  if(DIST) return {ok:false, code:c, msg:'Codul nu se cumulează cu prețul de distribuitor.'};
  const disc = d.type === 'fix' ? Math.min(net, d.value) : Math.round(net*d.value)/100;
  return {ok:true, code:c, type:d.type, value:d.value, disc:+disc.toFixed(2), label:d.label, msg:''};
}
const platesFor = job => (job.plates || []).map(p => { const pw = p.w + 2*CFG.plateMargin, ph = p.h + 2*CFG.plateMargin, cm2 = pw*ph/100; return Object.assign({}, p, {pw, ph, cm2, cost:Math.max(CFG.plateMin, cm2*CFG.plateCm2)}); });
/* prețul unei lucrări oarecare (coșul are rânduri cu alt produs sau altă mărime decât editorul): S ia temporar datele lucrării */
const JOBK = ['prod','size','var','mat','thick','film','filmHex','filmIn','filmInHex','btd'];
function calcLocal(job){
  if(job && job.prod && JOBK.some(k => job[k] !== undefined && job[k] !== S[k])){
    const keep = {}; for(const k of JOBK) keep[k] = S[k];
    for(const k of JOBK) if(job[k] !== undefined) S[k] = job[k];
    try{ return calcLocal0(job); } finally { Object.assign(S, keep); }
  }
  return calcLocal0(job);
}
function calcLocal0(job){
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
  const codeDisc = cd && cd.ok ? cd.disc : 0, netAfter = r2(r.net - codeDisc), vat = r2((netAfter + ship)*CFG.vat/100);
  return {unit:r.unit, net:r2(r.net), code:cd && cd.ok ? cd.code : '', codeLabel:cd && cd.ok ? cd.label : '', codeDisc, netAfter, ship:r2(ship), vatPct:CFG.vat, vat, disc:r.disc ? Math.round(r.disc*100) : 0, distDisc:DIST ? DIST.disc : 0, total:r2(netAfter + ship + vat)};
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
  async ship(job, delivery, client, more){ if(API) return call('/ship', Object.assign({job, delivery, client}, more && more.length ? {more} : {})); const kg = calcLocal(job).kg + (more || []).reduce((t, j) => t + calcLocal(j).kg, 0); return shipLocal(kg*1.04, delivery); },
  /* coșul: comenzi grupate (aceleași reguli ca serverul: o livrare pentru toată greutatea, pe prima comandă; o singură plată) */
  async groupStart(){ if(API) return (await call('/groups', {})).group.id; const n = (store.get('eld_gseq') || 100) + 1; store.set('eld_gseq', n); const G = store.get('eld_groups') || {}, id = 'G-' + n; G[id] = {id, status:'deschis', orders:[], created:Date.now()}; store.set('eld_groups', G); return id; },
  async groupClose(id){
    if(API) return (await call('/groups/' + id + '/close', {})).group;
    const G = store.get('eld_groups') || {}, g = G[id], all = store.get('eld_orders') || {}; if(!g) throw new Error('Comanda nu a fost găsită.');
    if(g.status === 'deschis'){
      const os = g.orders.map(n => all[n]).filter(Boolean), first = os[0], kg = os.reduce((t, o) => t + (o.kg || 0), 0), sh = shipLocal(kg, first.delivery.method);
      if(!sh.ok) throw new Error(sh.label + '. Alege alt mod de livrare.');
      let tot = 0;
      os.forEach((o, i) => { const ship = i === 0 ? (sh.cost || 0) : 0, p = o.price; p.ship = ship; p.vat = r2((p.netAfter + ship)*CFG.vat/100); p.total = r2(p.netAfter + ship + p.vat);
        o.delivery = i === 0 ? {method:first.delivery.method, label:sh.label, cost:ship, grp:id} : {method:first.delivery.method, label:'în aceeași livrare cu ' + first.id, cost:0, grp:id}; tot += p.total; });
      store.set('eld_orders', all); Object.assign(g, {status:'inchis', total:r2(tot), ship:{label:sh.label, cost:sh.cost || 0}}); store.set('eld_groups', G);
    }
    return DB.getGroup(id);
  },
  async getGroup(id){
    if(API) return (await call('/groups/' + id)).group;
    const g = (store.get('eld_groups') || {})[id], all = store.get('eld_orders') || {}; if(!g) return null;
    const os = g.orders.map(n => all[n]).filter(Boolean);
    return {id, status:g.status, total:g.total ?? r2(os.reduce((t, o) => t + o.price.total, 0)), ship:g.ship || null, paid:!!g.paid,
      orders:os.map(o => ({n:o.n, id:o.id, offer:o.offer, name:o.name, status:o.status, label:o.spec.label, qty:o.spec.qty, total:o.price.total, net:o.price.net, ship:o.price.ship, payMethod:o.payMethod, thumb:o.thumb}))};
  },
  async groupPay(id){
    if(API) return call('/groups/' + id + '/pay', {});
    const g = await DB.getGroup(id); if(!g) throw new Error('Comanda nu a fost găsită.');
    for(const o of g.orders) if(['oferta','acceptata'].includes(o.status)) await DB.pay(o.n);
    return {status:null};
  },
  async demoPaidGroup(id){ const g = await DB.getGroup(id); for(const o of g.orders) if(['oferta','acceptata'].includes(o.status)) await DB.demoPaid(o.n); const G = store.get('eld_groups') || {}; if(G[id]){ G[id].paid = {provider:'demo', at:Date.now()}; store.set('eld_groups', G); } return DB.getGroup(id); },
  async login(email, pass){
    if(API){ const r = await call('/dist/login', {email, pass}); store.set('eld_dist', r.token); DIST = r.dist; PAY = r.dist ? r.dist.pay : null; USER = r.user || null; return DIST || USER; }
    if(String(email).trim().toLowerCase() === DEMO.dist.email && pass === DEMO.dist.pass){ store.set('eld_dist', 'demo'); DIST = DEMO.dist.d; PAY = DIST.pay; USER = DEMO.user; return DIST; }
    throw new Error('E-mailul sau parola nu sunt corecte.');
  },
  async logout(){ if(API) await call('/dist/logout', {}).catch(() => {}); store.set('eld_dist', ''); DIST = null; PAY = null; USER = null; await DB.me(); },
  async me(){
    if(API){ try{ const r = await call('/dist/me'); DIST = r.dist; PAY = r.pay; USER = r.user || null; if(!DIST && !USER && DTOK()) store.set('eld_dist', ''); }catch(e){} return DIST; }
    DIST = DTOK() === 'demo' ? DEMO.dist.d : null; USER = DIST ? DEMO.user : null; PAY = DIST ? DIST.pay : ['card', 'op']; return DIST;
  },
  /* clienții și aprobările (în cont). În demonstrație: în acest browser, pentru distribuitorul de probă. */
  async clients(q){ if(API) return call('/clients' + (q ? '&q=' + encodeURIComponent(q) : ''));
    const L = (store.get('eld_clients') || []).filter(c => !q || (c.name + ' ' + c.contact + ' ' + c.email).toLowerCase().includes(q.toLowerCase())), P = store.get('eld_projects') || {}, A = store.get('eld_appr') || {};
    return {clients:L.map(c => Object.assign({}, c, {projects:Object.values(P).filter(p => p.clientId === c.id).length, pending:Object.values(A).filter(a => a.status === 'activ' && a.exp > Date.now() && (P[a.projectId] || {}).clientId === c.id).length})), me:USER, team:[]}; },
  async client(id){ if(API) return call('/clients/' + id);
    const c = (store.get('eld_clients') || []).find(x => x.id === +id); if(!c) throw new Error('Clientul nu a fost găsit.');
    const P = store.get('eld_projects') || {}, O = store.get('eld_orders') || {}, A = Object.values(store.get('eld_appr') || {});
    const ps = Object.values(P).filter(p => p.clientId === c.id).sort((a, b) => b.updated - a.updated).map(p => { const a = A.filter(x => x.projectId === p.id).sort((x, y) => y.id - x.id)[0], o = p.orderN ? O[p.orderN] : null;
      return {id:p.id, name:p.name, prod:p.prod, label:p.label, qty:p.qty, updated:p.updated, thumb:p.thumb, order:o ? {n:o.n, status:o.status} : null, approval:a ? {id:a.id, status:a.status === 'activ' && a.exp < Date.now() ? 'expirat' : a.status, by:(a.decision || {}).name || '', to:(a.to || {}).name || ''} : null}; });
    return {client:c, projects:ps, events:(store.get('eld_events') || []).filter(e => e.ref === 'client:' + c.id).reverse()}; },
  async clientSave(c){ if(API) return call('/clients', c);
    const L = store.get('eld_clients') || []; if(!String(c.name || '').trim()) throw new Error('Scrie numele clientului.');
    if(c.id){ const x = L.find(y => y.id === +c.id); Object.assign(x, c, {updated:Date.now()}); } else { c.id = (store.get('eld_cseq') || 0) + 1; store.set('eld_cseq', c.id); L.unshift(Object.assign({created:Date.now(), updated:Date.now()}, c)); }
    store.set('eld_clients', L); return {id:c.id}; },
  async projectClient(pid, cid){ if(API) return call('/projects/' + pid + '/client', {clientId:cid}); const P = store.get('eld_projects') || {}; if(P[pid]){ P[pid].clientId = cid; store.set('eld_projects', P); } return {ok:true}; },
  async repeat(pid){ if(API) return call('/projects/' + pid + '/repeat', {});
    const P = store.get('eld_projects') || {}, p = P[pid]; if(!p) throw new Error('Proiectul nu a fost găsit.'); const id = await DB.nextId();
    P[id] = Object.assign({}, p, {id, name:p.name + ' (repetare)', orderN:null, created:Date.now(), updated:Date.now(), rev:1}); store.set('eld_projects', P);
    return {id, plates:{reuse:false, msg:'Prețul include clișee noi: nu avem o evidență confirmată că cele vechi sunt păstrate.'}}; },
  async apprCreate(b){ if(API) return call('/approvals', b);
    const A = store.get('eld_appr') || {}; for(const a of Object.values(A)) if(a.projectId === b.projectId && a.status === 'activ') a.status = 'retras';
    const tok = Array.from(crypto.getRandomValues(new Uint8Array(24)), x => x.toString(16).padStart(2, '0')).join(''), id = (store.get('eld_aseq') || 0) + 1; store.set('eld_aseq', id);
    const pr = (store.get('eld_proofs') || {})[b.proofId]; if(!pr || pr.status !== 'activa') throw new Error('Versiunea bunului de tipar nu mai e activă. Generează versiunea curentă.');
    A[tok] = {id, tok, projectId:b.projectId, proofId:b.proofId, rev:pr.rev, created:Date.now(), exp:Date.now() + (b.days || 7)*864e5, status:'activ', to:{name:b.name, mail:b.mail}, project:{name:b.pname || ''}, ver:pr.ver, spec:b.spec, bat:b.bat, real:b.real, elems:b.elems, msg:b.msg, comments:[], from:DIST ? DIST.firma : 'Electric SRL'};
    store.set('eld_appr', A); return {id, link:location.href.split('#')[0] + '#aprobare-' + tok, expires:A[tok].exp, sent:false}; },
  async apprList(pid){ if(API) return call('/approvals/project/' + pid); return {approvals:Object.values(store.get('eld_appr') || {}).filter(a => a.projectId === pid).sort((a, b) => b.id - a.id).map(a => ({id:a.id, status:a.status === 'activ' && a.exp < Date.now() ? 'expirat' : a.status, created:a.created, expires:a.exp, ver:a.ver, to:a.to, decision:a.decision || null, comments:a.comments})), events:[]}; },
  async apprRevoke(id){ if(API) return call('/approvals/' + id + '/revoke', {}); const A = store.get('eld_appr') || {}; for(const a of Object.values(A)) if(a.id === +id && a.status === 'activ') a.status = 'retras'; store.set('eld_appr', A); return {ok:true}; },
  async apprGet(tok){ if(API) return (await call('/approval/' + tok)).approval; const a = (store.get('eld_appr') || {})[tok]; if(!a) throw new Error('Legătura nu este validă.');
    if(a.status === 'activ'){ const pr = (store.get('eld_proofs') || {})[a.proofId]; if(a.exp < Date.now()) a.status = 'expirat'; else if(!pr || pr.status === 'inlocuita' || pr.rev !== a.rev) a.status = 'retras'; }
    return {status:a.status, expires:a.exp, from:a.from, project:a.project.name, ver:a.ver, rev:String(a.rev).slice(0, 8), spec:a.spec || {}, bat:a.bat, real:a.real, elems:a.elems || {}, msg:a.msg || '', to:a.to.name, decision:a.decision || null, comments:a.comments || []}; },
  async apprComment(tok, c){ if(API) return (await call('/approval/' + tok + '/comment', c)).approval; const A = store.get('eld_appr') || {}, a = A[tok]; const cur = await DB.apprGet(tok); if(cur.status !== 'activ') throw new Error('Legătura nu mai este activă.'); if(!String(c.body || '').trim()) throw new Error('Scrie comentariul.'); a.comments.push(Object.assign({t:Date.now()}, c)); store.set('eld_appr', A); return DB.apprGet(tok); },
  async apprDecide(tok, d){ if(API) return (await call('/approval/' + tok + '/decide', d)).approval; const A = store.get('eld_appr') || {}, a = A[tok]; const cur = await DB.apprGet(tok); if(cur.status !== 'activ') throw new Error('Legătura nu mai este activă.'); if(!String(d.name || '').trim()) throw new Error('Scrie numele tău, ca să știm cine a răspuns.');
    a.status = d.decision === 'aprobat' ? 'aprobat' : 'respins'; a.decision = {v:a.status, name:d.name, note:d.note || '', t:Date.now()}; store.set('eld_appr', A); return DB.apprGet(tok); },
  async saveProject(p){
    if(API) return call('/projects', p);
    // demonstrația: aceeași regulă de conflict ca serverul (altă filă a salvat între timp o revizie mai nouă)
    const all = store.get('eld_projects') || {}, old = all[p.id];
    if(old && p.base != null && !p.force && (old.rev || 0) > p.base){ const er = new Error('Proiectul a fost salvat între timp din altă filă.'); er.status = 409; er.data = {conflict:{rev:old.rev || 0, updated:old.updated, name:old.name}}; throw er; }
    const rev = ((old && old.rev) || 0) + 1, q = Object.assign({}, p, {rev}); delete q.base; delete q.force;
    all[p.id] = q;
    if(!store.set('eld_projects', all)){ delete all[p.id].design; all[p.id].heavy = 1; store.set('eld_projects', all); toast('Proiectul e prea mare pentru memoria browserului: am păstrat doar datele lui, fără grafică.'); }
    return {ok:true, rev};
  },
  async lead(l){
    if(API) return call('/leads', l);
    const all = store.get('eld_leads') || []; all.push(Object.assign({id:all.length + 1, created:Date.now(), status:'noua'}, l, {thumb:undefined})); store.set('eld_leads', all); return {ok:true, id:all.length};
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
    const G = payload.group ? (store.get('eld_groups') || {}) : null; if(G && (!G[payload.group] || G[payload.group].status !== 'deschis')) throw new Error('Coșul nu mai este valabil. Reîncarcă pagina și încearcă din nou.');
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
    o.kg = kg; if(G){ o.grp = payload.group; G[payload.group].orders.push(n); store.set('eld_groups', G); }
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
/* v3.1: un proiect se creează abia la prima modificare reală (nu la simpla deschidere a unui ambalaj cu modelul de pornire),
   iar numărul lui se cere la nevoie (salvare, bun de tipar, comandă). Fără cont nu se salvează proiecte pe server:
   lucrul rămâne doar în acest browser, până la comandă. */
let PRISTINE = '', PRISTINE_SET = false;
const designKey = () => JSON.stringify(designState());
async function ensureId(){ if(!CUR.id){ CUR.id = await DB.nextId(); CUR.created = CUR.created || Date.now(); } return CUR.id; }
const hasAcct = () => !!(DIST || USER);
function designState(){ return {S:JSON.parse(JSON.stringify(S)), f:C.f.toJSON(PROPS), b:C.b.toJSON(PROPS)}; }
/* Salvarea: copia locală se scrie imediat (și la închiderea paginii), apoi proiectul se sincronizează cu serverul.
   Indicatorul din antet arată clar starea: „Se salvează”, „Salvat doar aici” (serverul n-a răspuns; reîncercăm singuri),
   „Salvat” și, la eșec, butonul „Reîncearcă”. La conflict (altă filă sau alt dispozitiv) clientul alege versiunea. */
const SAVE = {st:'ok', seq:0, dirty:false, lt:0, tries:0, warned:false, localOk:true};
let svT = 0;
function saveMark(st, msg){
  SAVE.st = st;
  const el = $('savedSt'); if(!el) return;
  const T = {busy:['clock', 'Se salvează'], local:['alert', 'Salvat doar aici'], ok:['check', 'Salvat'], err:['alert', 'Nesalvat']}, [ic, tx] = T[st] || T.ok;
  el.dataset.st = st; el.style.opacity = '';
  el.innerHTML = `${svgI(ic, 16)}<span>${tx}</span>${st === 'local' || st === 'err' ? '<button type="button" id="saveRetry">Reîncearcă</button>' : ''}`;
  el.title = st === 'ok' && !hasAcct() ? 'Lucrul tău e păstrat în acest browser. Intră în cont ca să-l ai și pe alte dispozitive.' : st === 'local' ? 'Proiectul e păstrat în acest browser, dar serverul nu a răspuns. Reîncercăm automat.' + (msg ? ' (' + msg + ')' : '')
    : st === 'err' ? 'Nu am putut salva proiectul nici în acest browser.' + (msg ? ' (' + msg + ')' : '') : st === 'busy' ? 'Se salvează…' : 'Toate modificările sunt salvate.';
}
function saveLocal(){
  clearTimeout(SAVE.lt);
  const ok = store.set('eld_cur', {id:CUR.id, created:CUR.created, rev:CUR.rev || 0, orderN:CUR.orderN || null, d:designState(), t:Date.now()});
  SAVE.localOk = !!ok; return SAVE.localOk;
}
function saveCur(){
  if(PRISTINE_SET){ PRISTINE = designKey(); PRISTINE_SET = false; }
  if(!CUR.id && PRISTINE && designKey() === PRISTINE){ clearTimeout(svT); SAVE.dirty = false; saveMark('ok'); return; }   // modelul neatins nu e încă un proiect
  SAVE.seq++; SAVE.dirty = true; SAVE.tries = 0;
  if(SAVE.st !== 'busy') saveMark('busy');
  clearTimeout(SAVE.lt); SAVE.lt = setTimeout(saveLocal, 120);
  clearTimeout(svT); svT = setTimeout(saveRemote, 900);
}
async function saveRemote(force){
  clearTimeout(svT);
  if(!hasAcct() && !CUR.orderN){ if(saveLocal()){ SAVE.dirty = false; saveMark('ok'); } else saveMark('err'); return; }   // fără cont: doar în acest browser
  if(!CUR.id && PRISTINE && designKey() === PRISTINE) return;
  const seq = SAVE.seq, local = saveLocal();
  try{ await ensureId(); }catch(e){ saveMark(local ? 'local' : 'err', e.message); return; }
  try{
    const thumb = await mockPNG('f', 300);
    const r = await DB.saveProject({id:CUR.id, name:S.name, prod:S.prod, label:geo().label, qty:S.qty, created:CUR.created, updated:Date.now(), thumb, orderN:CUR.orderN || null, design:designState(), base:CUR.rev || 0, force:!!force, clientId:CUR.clientId || 0});
    if(r && r.rev) CUR.rev = r.rev;
    SAVE.tries = 0; SAVE.warned = false;
    if(seq === SAVE.seq){ SAVE.dirty = false; saveLocal(); saveMark('ok'); } else saveMark('busy');
    if(!saveCur.n){ saveCur.n = 1; DB.listProjects().then(updProjBtn).catch(() => {}).finally(() => { saveCur.n = 0; }); }
  }catch(e){
    if(e.status === 409 && e.data && e.data.conflict) return saveConflict(e.data.conflict);
    SAVE.tries++;
    saveMark(local ? 'local' : 'err', e.message);
    if(!SAVE.warned){ SAVE.warned = true; toast(local ? 'Nu am putut salva proiectul pe server. E păstrat în acest browser și reîncercăm automat.' : 'Nu am putut salva proiectul. Verifică spațiul liber din browser și conexiunea, apoi apasă „Reîncearcă”.', 7000); }
    clearTimeout(svT); svT = setTimeout(saveRemote, Math.min(60000, 4000*2**Math.min(SAVE.tries - 1, 4)));
  }
}
/* conflict: proiectul a fost salvat între timp în altă parte. Nimic nu se pierde: clientul alege ce păstrează. */
function saveConflict(c){
  saveMark('local');
  const when = c.updated ? new Date(c.updated).toLocaleString('ro-RO', {dateStyle:'short', timeStyle:'short'}) : '';
  openDlg('Proiectul s-a schimbat în altă parte', `<div class="vq"><p>Proiectul ${esc(CUR.id)} a fost salvat${when ? ` la ${esc(when)}` : ''} din altă filă sau de pe alt dispozitiv${c.name ? `, cu numele „${esc(c.name)}”` : ''}. Modificările tale de aici sunt păstrate în acest browser.</p>
    <div class="acts"><button type="button" class="btn blue" data-cf="copy">${svgI('dup',18)}Salvează versiunea mea ca proiect nou</button><button type="button" class="btn" data-cf="mine">Păstrează versiunea mea în locul celeilalte</button><button type="button" class="btn" data-cf="theirs">Deschide cealaltă versiune</button></div>
    <p class="small">Dacă deschizi cealaltă versiune, modificările de aici se pierd. Copia nu atinge proiectul original.</p></div>`, 'narrow');
}
document.addEventListener('click', async e => {
  if(e.target.closest('#saveRetry')){ SAVE.tries = 0; saveMark('busy'); saveRemote(); return; }
  const cf = e.target.closest('[data-cf]'); if(!cf) return;
  closeDlg();
  if(cf.dataset.cf === 'mine') saveRemote(true);
  if(cf.dataset.cf === 'copy'){ CUR = {id:await DB.nextId(), created:Date.now(), rev:0}; S.name = S.name + ' (copie)'; $('pName').value = S.name; saveRemote(); toast(`Am salvat versiunea ta ca proiectul ${CUR.id}.`); }
  if(cf.dataset.cf === 'theirs'){ SAVE.dirty = false; await openProject(CUR.id); saveMark('ok'); }
});
addEventListener('pagehide', () => { if(SAVE.dirty) saveLocal(); });
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'hidden' && SAVE.dirty) saveLocal(); });
window.claude?.hot?.snapshot?.(() => ({cur:{id:CUR.id, created:CUR.created}, d:designState()}));
