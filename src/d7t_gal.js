/* ===================== GALERIA DE MODELE =====================
   Pagina #modele (pe produse, domenii, număr de culori și tip), secțiunea de pe prima pagină, vitrina din antet,
   unealta Modele din editor, panoul „Modelul ales” și generatorul de siglă. */
const GAL = {prod:'', grp:-1, sec:'', n:0, src:'', q:'', sort:'rec', shown:0, list:[]};
const GPN = {plic:'Plicuri de curierat', maieu:'Sacoșe maiou', banana:'Sacoșe banană', sac:'Saci', menajer:'Saci menajeri', snur:'Saci cu șnur', folie:'Folie la rolă', coltar:'Colțare fast-food'};
const GPS = {plic:'Plicuri', maieu:'Maiou', banana:'Banană', sac:'Saci', menajer:'Menajeri', snur:'Cu șnur', folie:'Folie', coltar:'Colțare'};
const GSRC = {m:'Ilustrate', c:'Sigle', o:'Modele Electric'};
IC2.search = '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>';
IC2.wand = '<path d="m4 20 11-11M14 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM19 11l.7 1.3L21 13l-1.3.7L19 15l-.7-1.3L17 13l1.3-.7z"/>';
IC2.filter = '<path d="M4 5h16l-6 8v5l-4 2v-7z"/>';
const gal$ = id => document.getElementById(id);
const tplColDots = e => `<i class="tcd" aria-hidden="true">${(e.colors || []).slice(0, 6).map(c => `<span style="background:${esc(c)}"></span>`).join('')}</i>`;
const tplCap = e => e.src === 'm' && TP.name ? TP.name : e.brand;
function tplCard(e, cls = ''){
  const lbl = `${tplCap(e)}, ${e.sec}, ${culTxt(e.n || 1)}`;
  return `<button type="button" class="tc ${cls}" data-tk="${esc(e.k)}" aria-label="${esc(lbl)}" style="--t:${esc(tint(e))}"><span class="tcp">${tplProdSvg(e)}${tplColDots(e)}</span><span class="tcm"><b>${esc(tplCap(e))}</b><small>${esc(e.sec)}</small></span></button>`;
}
/* o siluetă mică a produsului, pentru file */
function prodGlyph(prod){
  const P = CFG.products[prod]; if(!P) return '';
  const g = geoFor(prod, P.d.size || 0), W = g.W, H = g.H, p = Math.max(W, H)*0.06;
  return `<svg class="pg" viewBox="${-p} ${-p} ${W + 2*p} ${H + 2*p}" aria-hidden="true" focusable="false"><path d="${g.path}${(g.holes || []).length ? ' ' + g.holes.join(' ') : ''}" fill-rule="evenodd" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="${Math.max(W, H)/22}" stroke-linejoin="round"/></svg>`;
}
function galFiltered(){
  const q = GAL.q.trim().toLowerCase();
  let L = tplList(GAL.prod).filter(e => (GAL.grp < 0 || e.grp === GAL.grp) && (!GAL.sec || e.sec === GAL.sec) && (!GAL.src || e.src === GAL.src)
    && (!GAL.n || (GAL.n >= 5 ? e.n >= 5 : e.n === GAL.n)) && (!q || (e.brand + ' ' + e.sec + ' ' + e.id + ' ' + (e.style || '')).toLowerCase().includes(q)));
  if(GAL.sort === 'min') L = L.slice().sort((a, b) => a.n - b.n);
  else if(GAL.sort === 'max') L = L.slice().sort((a, b) => b.n - a.n);
  else if(GAL.grp < 0 && !q){                                                        // „Recomandate”: domeniile amestecate, câte unul din fiecare
    const by = new Map(); for(const e of L){ if(!by.has(e.grp)) by.set(e.grp, []); by.get(e.grp).push(e); }
    const lists = [...by.values()], out = []; let i = 0; while(out.length < L.length){ for(const l of lists) if(l[i]) out.push(l[i]); i++; }
    L = out;
  }
  return L;
}
function galCounts(list){ const g = new Map(), s = new Map(), n = new Map(), src = new Map();
  for(const e of list){ g.set(e.grp, (g.get(e.grp) || 0) + 1); s.set(e.sec, (s.get(e.sec) || 0) + 1); const k = Math.min(5, e.n || 1); n.set(k, (n.get(k) || 0) + 1); src.set(e.src, (src.get(e.src) || 0) + 1); }
  return {g, s, n, src}; }
function galShell(){
  const el = gal$('v-modele'); if(el.dataset.built) return;
  el.dataset.built = '1';
  el.innerHTML = `<div class="tg">
  <div class="tg-hd"><div class="wrap tg-hdi">
    <div class="tg-t"><h1>Modele gata de personalizat</h1><p id="tgSub"></p></div>
    <div class="tg-you"><label class="fl">Numele firmei tale<input id="tgName" class="in" maxlength="40" autocomplete="organization" placeholder="ex. Brutăria Ana"></label><label class="fl">Sloganul<input id="tgLine" class="in" maxlength="60" placeholder="ex. Pâine caldă, zi de zi"></label><p class="small">Le vezi pe modelele ilustrate; la editare rămân ale tale.</p></div>
  </div></div>
  <div class="tg-tabsw"><div class="wrap"><div class="tg-tabs" id="tgTabs" role="tablist" aria-label="Produsul"></div></div></div>
  <div class="wrap tg-body">
    <aside class="tg-side" id="tgSide" aria-label="Filtre"></aside>
    <div class="tg-main"><div class="tg-bar" id="tgBar"></div><div class="tg-grid" id="tgGrid" aria-live="polite"></div><div class="tg-more" id="tgMore"></div></div>
  </div></div>`;
}
let GIO = null;
function renderModele(param){
  galShell();
  const prods = tplAllProds();
  if(param && prods.includes(param)) { if(GAL.prod !== param){ GAL.prod = param; GAL.grp = -1; GAL.sec = ''; GAL.src = ''; } }
  if(!prods.includes(GAL.prod)) GAL.prod = prods.includes(S.prod) ? S.prod : (prods[0] || 'maieu');
  gal$('tgName').value = TP.name; gal$('tgLine').value = TP.line;
  gal$('tgSub').textContent = `${ni(tplTotal())} de modele pentru ${prods.length} produse, grupate pe domenii. Alegi un model, îl editezi (numele, culorile, sigla ta) și vezi prețul pe loc.`;
  if(TCON.includes(GAL.prod) && !TP.c[GAL.prod]) tplConLoad(GAL.prod).then(() => { if(VIEW_NOW === 'modele') galRender(); });
  galRender();
}
function galRender(){
  const all = tplList(GAL.prod), cnt = galCounts(all);
  gal$('tgTabs').innerHTML = tplAllProds().map(p => `<button type="button" role="tab" class="tg-tab" data-gprod="${p}" aria-selected="${p === GAL.prod}">${prodGlyph(p)}<span><b>${esc(GPN[p] || p)}</b><small>${ni(tplCount(p))} modele</small></span></button>`).join('');
  const L = galFiltered(); GAL.list = L; GAL.shown = 0;
  const grpRows = TGRP.map(([n], i) => [i, n]).concat(cnt.g.has(TGRP.length) ? [[TGRP.length, 'Altele']] : []).filter(([i]) => cnt.g.get(i));
  const secs = GAL.grp >= 0 ? [...cnt.s.entries()].filter(([s]) => grpOf(s) === GAL.grp).sort((a, b) => a[0].localeCompare(b[0], 'ro')) : [];
  gal$('tgSide').innerHTML = `<label class="tg-q"><span class="sr">Caută</span>${svgI('search', 18)}<input id="tgQ" class="in" type="search" placeholder="Caută un domeniu" value="${esc(GAL.q)}"></label>
    <h4 id="tgDomH">Domeniul</h4><div class="tg-dom" role="group" aria-labelledby="tgDomH">
      <button type="button" class="tg-d" data-ggrp="-1" aria-pressed="${GAL.grp < 0}"><span>Toate domeniile</span><small>${ni(all.length)}</small></button>
      ${grpRows.map(([i, n]) => `<button type="button" class="tg-d" data-ggrp="${i}" aria-pressed="${GAL.grp === i}"><span>${esc(n)}</span><small>${ni(cnt.g.get(i))}</small></button>${GAL.grp === i ? `<div class="tg-secs">${secs.map(([s, c]) => `<button type="button" class="tg-s" data-gsec="${esc(s)}" aria-pressed="${GAL.sec === s}"><span>${esc(s)}</span><small>${c}</small></button>`).join('')}</div>` : ''}`).join('')}
    </div>
    <h4>Culori de tipar <small>mai puține, preț mai mic</small></h4><div class="tg-chips">${[0, 1, 2, 3, 4, 5].map(n => `<button type="button" class="chip" data-gn="${n}" aria-pressed="${GAL.n === n}">${n === 0 ? 'Oricâte' : n === 5 ? '5+' : n}${n && cnt.n.get(n) ? ` <small>${cnt.n.get(n)}</small>` : ''}</button>`).join('')}</div>
    <h4>Tipul</h4><div class="tg-chips"><button type="button" class="chip" data-gsrc="" aria-pressed="${!GAL.src}">Toate</button>${['m','c','o'].filter(s => cnt.src.get(s)).map(s => `<button type="button" class="chip" data-gsrc="${s}" aria-pressed="${GAL.src === s}">${GSRC[s]} <small>${cnt.src.get(s)}</small></button>`).join('')}</div>
    ${TCON.includes(GAL.prod) && !TP.c[GAL.prod] ? '<p class="small tg-load">Se încarcă și cele 100 de sigle pentru acest produs…</p>' : ''}`;
  const filt = [GAL.grp >= 0 ? grpName(GAL.grp) : '', GAL.sec, GAL.n ? (GAL.n >= 5 ? '5+ culori' : culTxt(GAL.n).replace(' de tipar', '')) : '', GAL.src ? GSRC[GAL.src] : '', GAL.q ? `„${GAL.q}”` : ''].filter(Boolean);
  gal$('tgBar').innerHTML = `<p><b>${ni(L.length)}</b> ${L.length === 1 ? 'model' : 'modele'} · ${esc(GPN[GAL.prod] || '')}${filt.length ? ' · ' + filt.map(esc).join(' · ') : ''}${filt.length ? ' <button type="button" class="lnk" data-gclear>Șterge filtrele</button>' : ''}</p>
    <label class="tg-sort"><span class="small">Ordine</span><select class="sel" id="tgSort"><option value="rec" ${GAL.sort === 'rec' ? 'selected' : ''}>Recomandate</option><option value="min" ${GAL.sort === 'min' ? 'selected' : ''}>Cele mai puține culori</option><option value="max" ${GAL.sort === 'max' ? 'selected' : ''}>Cele mai multe culori</option></select></label>`;
  gal$('tgGrid').innerHTML = '';
  galMore();
  { const t = document.querySelector('.tg-tab[aria-selected=true]'); if(t && t.scrollIntoView) t.scrollIntoView({block:'nearest', inline:'center'}); }
  if(GIO) GIO.disconnect();
  if('IntersectionObserver' in window){ GIO = new IntersectionObserver(es => { if(es.some(x => x.isIntersecting)) galMore(); }, {rootMargin:'900px'}); GIO.observe(gal$('tgMore')); }
}
function galMore(){
  const L = GAL.list, n0 = GAL.shown, n1 = Math.min(L.length, n0 + (n0 ? 36 : 48)); if(n1 <= n0 && n0) return;
  gal$('tgGrid').insertAdjacentHTML('beforeend', L.slice(n0, n1).map(e => tplCard(e)).join('') || `<div class="tg-empty"><b>Niciun model pentru filtrele alese.</b><span>Încearcă alt domeniu sau alt număr de culori.</span><button type="button" class="btn sm" data-gclear>Șterge filtrele</button></div>`);
  GAL.shown = n1;
  gal$('tgMore').innerHTML = n1 < L.length ? `<button type="button" class="btn" id="tgMoreB">Mai multe modele (${ni(L.length - n1)})</button>` : (L.length ? `<p class="small">Ai văzut toate cele ${ni(L.length)} de modele.</p>` : '');
}
/* numele clientului pe carduri: redesenăm doar modelele ilustrate vizibile */
let GNT = 0;
function galNameChanged(){
  clearTimeout(GNT); GNT = setTimeout(() => {
    document.querySelectorAll('.tc[data-tk^="m:"]').forEach(b => { const e = tplEntry(b.dataset.tk); if(!e) return; const p = b.querySelector('.tcp'); if(p) p.innerHTML = tplProdSvg(e) + tplColDots(e); const t = b.querySelector('.tcm b'); if(t) t.textContent = tplCap(e); });
    document.querySelectorAll('.hv[data-tk^="m:"]').forEach(b => { const e = tplEntry(b.dataset.tk); if(!e) return; const p = b.querySelector('.hvp'); if(p) p.innerHTML = tplProdSvg(e); const t = b.querySelector('.hvc b'); if(t) t.textContent = tplCap(e); });
    const st = gal$('tpvStage'); if(st && TPV.e) tpvDraw();
  }, 160);
}

/* ===================== PREVIZUALIZAREA UNUI MODEL ===================== */
const TPV = {e:null, side:'f', prod:''};
function tpvProds(e){ if(e.cont || e.prod === 'folie' || e.prod === 'coltar') return [e.prod]; return tplAllProds().filter(p => p !== 'folie' && p !== 'coltar' && tplFits(e, CFG.products[p])); }
function tpvDraw(){
  const e = TPV.e; if(!e) return;
  const ov = Object.assign({}, tplOv(e) || {}), nm = gal$('tpvName'), ln = gal$('tpvLine');
  if(nm && nm.value.trim()) ov.brand = nm.value.trim(); if(ln && ln.value.trim()) ov.line = ln.value.trim();
  const st = gal$('tpvStage'); if(st) st.innerHTML = tplProdSvg(e, {prod:TPV.prod, side:TPV.side, ov:e.src === 'm' ? ov : null});
}
function tplPreview(e){
  TPV.e = e; TPV.side = 'f'; TPV.prod = e.prod;
  const P = CFG.products[e.prod], si = tplSizeIdx(P, e), z = P.sizes[si], f = tplFilm(e, e.prod);
  const fl = f.film === 'custom' ? `${e.film || 'nuanța modelului'} (folie colorată la comandă)` : (CFG.films[f.film] || {}).n || f.film;
  const sim = tplList(e.prod).filter(x => x.k !== e.k && x.sec === e.sec).slice(0, 6);
  const sim2 = sim.length < 6 ? sim.concat(tplList(e.prod).filter(x => x.k !== e.k && x.grp === e.grp && x.sec !== e.sec).slice(0, 6 - sim.length)) : sim;
  const prods = tpvProds(e);
  openDlg(e.src === 'm' && TP.name ? TP.name : e.brand, `<div class="tpv-g">
    <div class="tpv-art"><div class="tpv-stage" id="tpvStage"></div>
      ${e.verso ? `<div class="sseg tpv-sides" role="group" aria-label="Fața modelului"><button type="button" data-tpvside="f" aria-pressed="true">Față</button><button type="button" data-tpvside="b" aria-pressed="false">Verso</button></div>` : ''}</div>
    <div class="tpv-info">
      <p class="tpv-k">${esc(GPN[e.prod] || P.n)} · ${esc(e.sec)} · <span class="muted">${esc(e.id)}</span></p>
      ${e.src === 'm' ? `<div class="g2"><label class="fl">Numele firmei tale<input class="in" id="tpvName" maxlength="40" value="${esc(TP.name)}" placeholder="${esc(e.brand)}"></label><label class="fl">Sloganul<input class="in" id="tpvLine" maxlength="60" value="${esc(TP.line)}" placeholder="${esc(e.line || '')}"></label></div>`
        : `<p class="small tpv-note">${e.src === 'c' ? 'Sigla din model are literele desenate. În editor schimbi culorile, o muți, o mărești și adaugi numele tău ca text.' : 'Model pregătit de Electric. În editor îl muți, îl mărești și îi schimbi culorile.'}</p>`}
      <dl class="tpv-f"><div><dt>Mărimea</dt><dd>${esc(sizeLabel(P, z))}${e.w && (z[0] !== e.w || z[1] !== e.h) ? ` <small class="muted">(modelul: ${e.w} × ${e.h} mm)</small>` : ''}</dd></div>
        <div><dt>Folia</dt><dd><i class="sw" style="background:${esc(e.base || '#fff')}"></i>${esc(fl)}</dd></div>
        <div><dt>Tipar</dt><dd>${tplColDots(e)} ${culTxt(e.n || 1)}${e.verso ? ', față și verso' : ''}</dd></div></dl>
      ${prods.length > 1 ? `<div class="tpv-on"><span class="small">Pune modelul pe</span><div class="tg-chips">${prods.map(p => `<button type="button" class="chip" data-tpvon="${p}" aria-pressed="${p === e.prod}">${esc(GPS[p] || p)}</button>`).join('')}</div></div>` : ''}
      <button type="button" class="btn blue big tpv-go" data-tedit="${esc(e.k)}">${svgI('edit', 18)}Editează modelul</button>
      <p class="small muted">Numele din modele sunt exemple inventate: le înlocuiești cu ale tale. Prețul îl vezi în editor, după culori și cantitate.</p>
      ${sim2.length ? `<h4>Din același domeniu</h4><div class="tpv-sim">${sim2.map(x => tplCard(x, 'sm')).join('')}</div>` : ''}
    </div></div>`, 'tpv');
  tpvDraw();
}

/* ===================== PRIMA PAGINĂ: VITRINA ȘI „PORNEȘTE DE LA UN MODEL” ===================== */
const HT = {prod:'maieu', seed:0};
function htDiverse(L, n, seed){
  const by = new Map(); for(const e of L){ if(!by.has(e.grp)) by.set(e.grp, []); by.get(e.grp).push(e); }
  const lists = [...by.values()], out = []; let i = seed % 7;
  while(out.length < n && out.length < L.length && i < 400){ for(const l of lists){ const e = l[(i*3 + seed) % l.length]; if(e && !out.includes(e)) out.push(e); if(out.length >= n) break; } i++; }
  return out;
}
/* cele 12 modele de pe prima pagină: ilustrate, plus câteva sigle din colecție (și modelele Electric), din domenii diferite */
function htPick(prod, n, seed){
  const L = tplList(prod); if(!L.length) return [];
  const own = L.filter(e => e.src === 'o').slice(0, 2), con = htDiverse(L.filter(e => e.src === 'c'), Math.min(4, n), seed);
  const mot = htDiverse(L.filter(e => e.src === 'm'), n - own.length - con.length, seed);
  const out = own.concat(mot); con.forEach((e, i) => out.splice(Math.min(out.length, 2 + i*3), 0, e));
  return out.slice(0, n);
}
function renderHomeTpl(){
  const box = gal$('htGrid'); if(!box) return;
  const sec = gal$('hmodele'); if(sec) sec.hidden = !tplOn();
  if(!tplOn()) return;
  const prods = tplAllProds(); if(!prods.includes(HT.prod)) HT.prod = prods[0];
  gal$('htTabs').innerHTML = prods.map(p => `<button type="button" role="tab" class="ht-tab" data-htprod="${p}" aria-selected="${p === HT.prod}">${prodGlyph(p)}<span>${esc(GPS[p] || p)}</span></button>`).join('');
  gal$('htName').value = TP.name;
  const L = htPick(HT.prod, 12, HT.seed);
  box.innerHTML = L.map(e => tplCard(e)).join('');
  const all = gal$('htAll'); if(all){ all.href = '#modele-' + HT.prod; all.innerHTML = `Toate cele ${ni(tplCount(HT.prod))} de modele<span class="htp"> pentru ${esc((GPN[HT.prod] || '').toLowerCase())}</span>${svgI('chev', 18)}`; }
  const tot = gal$('htTot'); if(tot) tot.textContent = ni(tplTotal());
  // sigle din colecție: se încarcă abia când secțiunea ajunge pe ecran, apoi intră și ele în cele 12 modele
  if(TCON.includes(HT.prod) && !TP.c[HT.prod] && sec){
    const go = () => tplConLoad(HT.prod).then(() => { if(VIEW_NOW === 'alege') renderHomeTpl(); });
    if('IntersectionObserver' in window){ if(HT.io) HT.io.disconnect(); HT.io = new IntersectionObserver(es => { if(es.some(x => x.isIntersecting)){ HT.io.disconnect(); go(); } }, {rootMargin:'300px'}); HT.io.observe(sec); } else go();
  }
}
/* vitrina din antet: ambalaje reale cu modele reale; câte unul se schimbă la câteva secunde */
const HV = [{p:'maieu', big:1}, {p:'plic'}, {p:'banana'}, {p:'snur'}, {p:'coltar'}, {p:'sac'}];
let HVT = 0, HVN = 0;
function renderHeroTpl(){
  const sc = gal$('hxScene'); if(!sc) return;
  clearInterval(HVT);
  ROOT.classList.toggle('notpl', !tplOn());
  if(!tplOn()){ sc.innerHTML = ''; return; }
  const items = HV.filter(x => CFG.products[x.p] && prodOn(CFG.products[x.p]) && tplList(x.p).length);
  const small = (sc.clientWidth || 600) < 560;
  const used = items.slice(0, small ? 4 : 5);
  sc.innerHTML = used.map((x, i) => { const L = tplList(x.p); const e = L[(i*37 + 11) % L.length]; x.i = (i*37 + 11) % L.length;
    return `<button type="button" class="hv ${x.big ? 'big' : ''}" data-tk="${esc(e.k)}" data-hv="${i}" aria-label="${esc(`${GPN[x.p]}: ${tplCap(e)}, ${e.sec}`)}" style="--t:${esc(tint(e))}"><span class="hvs"><span class="hvp">${tplProdSvg(e)}</span></span><span class="hvc"><b>${esc(tplCap(e))}</b><small>${esc(GPS[x.p])} · ${esc(e.sec)}</small></span></button>`; }).join('');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  HVT = setInterval(() => {
    if(VIEW_NOW !== 'alege' || document.hidden) return;
    const k = HVN++ % used.length, x = used[k], L = tplList(x.p), b = sc.querySelector(`[data-hv="${k}"]`); if(!b || !L.length) return;
    x.i = (x.i + 53) % L.length; const e = L[x.i];
    const nu = document.createElement('span'); nu.className = 'hvp nx'; nu.innerHTML = tplProdSvg(e);
    const old = b.querySelector('.hvp'); old.parentNode.insertBefore(nu, old.nextSibling);
    requestAnimationFrame(() => requestAnimationFrame(() => { nu.classList.remove('nx'); old.classList.add('gone'); }));
    setTimeout(() => old.remove(), 900);
    b.dataset.tk = e.k; b.style.setProperty('--t', tint(e)); b.setAttribute('aria-label', `${GPN[x.p]}: ${tplCap(e)}, ${e.sec}`);
    const c = b.querySelector('.hvc'); if(c) c.innerHTML = `<b>${esc(tplCap(e))}</b><small>${esc(GPS[x.p])} · ${esc(e.sec)}</small>`;
  }, 3600);
}
/* fundalul cardului din vitrină: o nuanță foarte deschisă a primei culori din model */
function tint(e){ const c = (e.colors || [])[1] || (e.colors || [])[0] || '#e9e4dc'; try{ return mixHex(c, '#f4f1ec', 0.86); }catch(er){ return '#f1ede7'; } }

/* ===================== ÎN EDITOR: UNEALTA MODELE ===================== */
const GED = {grp:-1, n:0, shown:24, q:''};
function tplToolHtml(){
  const k = S.side, st = S.tpl && S.tpl[k], P = CFG.products[S.prod];
  if(!tplOn()) return `<div class="chd"><h2>Modele</h2></div><p class="sub">Completează datele firmei, apoi apasă pe un șablon ca să-l pui pe ambalaj.</p>${oldTplHtml()}`;
  const L = tplList(S.prod).filter(e => (GED.grp < 0 || e.grp === GED.grp) && (!GED.n || (GED.n >= 5 ? e.n >= 5 : e.n === GED.n)));
  const cnt = galCounts(tplList(S.prod));
  let h = `<div class="chd"><h2>Modele</h2></div><p class="sub">${ni(tplCount(S.prod))} de modele pentru ${esc((GPN[S.prod] || P.n).toLowerCase())}. Apasă pe unul ca să-l pui pe ${k === 'f' ? 'față' : 'verso'}; îl editezi după aceea.</p>`;
  if(st) h += `<details class="tmbox" open><summary>Modelul ales</summary>${tplPanelHtml(k)}</details>`;
  h += `<button type="button" class="btn lgbtn" data-lgen="1">${svgI('wand', 18)}Generează o siglă</button>
    <div class="ted-f"><select class="sel" id="tedGrp" aria-label="Domeniul"><option value="-1">Toate domeniile (${ni(tplList(S.prod).length)})</option>${TGRP.map(([n], i) => cnt.g.get(i) ? `<option value="${i}" ${GED.grp === i ? 'selected' : ''}>${esc(n)} (${cnt.g.get(i)})</option>` : '').join('')}</select>
    <select class="sel" id="tedN" aria-label="Culori de tipar"><option value="0">Oricâte culori</option>${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${GED.n === n ? 'selected' : ''}>${n >= 5 ? '5+ culori' : culTxt(n).replace(' de tipar', '')}</option>`).join('')}</select></div>
    <div class="ted-g" id="tedGrid">${L.slice(0, GED.shown).map(e => tplCard(e, 'ed')).join('')}</div>
    ${L.length > GED.shown ? `<button type="button" class="btn sm wide" id="tedMore">Mai multe (${ni(L.length - GED.shown)})</button>` : ''}
    <a class="lnk ted-all" href="#modele-${S.prod}">${svgI('grid', 16)}Deschide galeria mare</a>
    <details class="req"><summary>Șabloane simple din numele firmei</summary><div>${oldTplHtml()}</div></details>`;
  if(TCON.includes(S.prod) && !TP.c[S.prod]) tplConLoad(S.prod).then(() => { if(RT === 'sabloane' && VIEW_NOW === 'editor' && !cv().getActiveObject()) refreshCtx(); });
  return h;
}
/* șabloanele simple de dinainte (numele firmei în câteva așezări), păstrate sub galerie */
function oldTplHtml(){
  const b = S.brand;
  return `<div class="g2"><label class="fl">Firma<input class="in" id="bName" value="${esc(S.brandSample ? '' : b.name)}" placeholder="${esc(b.name)}"></label><label class="fl">Slogan<input class="in" id="bSlogan" value="${esc(S.brandSample ? '' : b.slogan)}"></label><label class="fl">Telefon<input class="in" id="bPhone" value="${esc(S.brandSample ? '' : b.phone)}" inputmode="tel"></label><label class="fl">Site<input class="in" id="bWeb" value="${esc(S.brandSample ? '' : b.web)}" inputmode="url"></label><label class="fl">Culoarea 1${inkSelect('bI1', b.i1)}</label><label class="fl">Culoarea 2${inkSelect('bI2', b.i2)}</label></div>
    <label class="fl">Pune șablonul pe<select class="sel" id="tplWhere"><option value="f">Față</option><option value="b" ${S.side === 'b' ? 'selected' : ''}>Verso</option><option value="ambele">Ambele fețe</option></select></label>
    <div class="tgrid">${TPLS.map(t => `<button type="button" data-tpl="${t.id}"><img alt="" data-tplimg="${t.id}"><span>${esc(t.n)}</span></button>`).join('')}</div>`;
}
/* panoul „Modelul ales”: numele, sloganul, textul mic, fontul, compoziția, ilustrația și culorile se regenerează din motor */
function tplPanelHtml(k){
  const st = S.tpl && S.tpl[k]; if(!st) return '';
  const e = tplEntry(st.k);
  if(!e && st.k && st.k[0] === 'c' && !TP.c[({PC:'plic', SM:'maieu', SB:'banana', SI:'sac', MR:'menajer', MS:'snur'})[st.k.slice(2, 4)]]){ tplEntryAsync(st.k).then(x => { if(x) refreshCtx(); }); return '<p class="small">Se încarcă modelul…</p>'; }
  if(!e) return '<p class="small">Modelul nu mai este în galerie.</p>';
  if(e.src !== 'm'){
    return `<p class="small">${e.src === 'c' ? `Sigla „${esc(e.brand)}” are literele desenate ca forme.` : `Model Electric „${esc(e.brand)}”.`} Schimbi culorile de la <b>Culorile elementului</b> (selectează sigla), o muți și o mărești din colțuri; numele tău îl pui cu <b>Text</b>.</p>
      <div class="selacts"><button type="button" class="btn sm" data-addtext="t">${svgI('text', 18)}Adaugă numele tău</button><button type="button" class="btn sm" data-tmsel="1">Selectează sigla</button></div>`;
  }
  const m = tplModel(e, st.ov), c = TFAM.indexOf(e.prod), pool = (AB.pool[c] || []).concat([m.art]).filter((v, i, a) => a.indexOf(v) === i);
  const lineK = k === 'b' ? 'backLine' : 'line';
  const pals = AB.palettes.slice(0, 12);
  return `<div class="tmp" data-tmk="${k}">
    <label class="fl">Numele firmei<input class="in" id="tmBrand" maxlength="40" value="${esc(st.ov && st.ov.brand || (isSampleTpl(k) ? '' : m.brand))}" placeholder="${esc(m.brand)}"></label>
    <label class="fl">${k === 'b' ? 'Mesajul de pe verso' : 'Sloganul'}<input class="in" id="tmLine" maxlength="60" value="${esc(m[lineK] || '')}"></label>
    <label class="fl">Textul mic (domeniul)<input class="in" id="tmTag" maxlength="40" value="${esc(m.tag || '')}"></label>
    <div class="g2"><label class="fl">Fontul<select class="sel" id="tmFont">${AB.labels.map((l, i) => `<option value="${i}" ${+m.font === i ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
    <label class="fl">Compoziția<select class="sel" id="tmLayout">${AB.styles.map((l, i) => `<option value="${i}" ${+m.layout === i ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label></div>
    <label class="fl">Ilustrația<select class="sel" id="tmArt">${pool.map(a => `<option value="${a}" ${+m.art === a ? 'selected' : ''}>${esc((AB.tpl[a] || {}).noun || (AB.tpl[a] || {}).sector || ('Ilustrația ' + a))}</option>`).join('')}</select></label>
    <h4>Culorile modelului <small>${culTxt(m[k === 'b' ? 'verso' : 'colors'].length)}</small></h4>
    <div class="tmcols">${m[k === 'b' ? 'verso' : 'colors'].map((h, i) => `<label class="tmc"><input type="color" value="${esc(h.toLowerCase())}" data-tmcol="${i}" aria-label="Culoarea ${i + 1}"><span style="background:${esc(h)}"></span></label>`).join('')}</div>
    <div class="tmpals" aria-label="Palete gata făcute">${pals.map((p, i) => `<button type="button" class="tmpal" data-tmpal="${i}" title="Paleta ${i + 1}" aria-label="Paleta ${i + 1}">${p.slice(0, Math.max(2, m[k === 'b' ? 'verso' : 'colors'].length)).map(h => `<i style="background:${h}"></i>`).join('')}</button>`).join('')}</div>
    <button type="button" class="btn blue wide" id="tmApply">${svgI('refresh', 18)}Aplică pe ambalaj</button>
    <div class="selacts">${e.verso && k === 'f' && !(S.tpl && S.tpl.b) ? `<button type="button" class="btn sm" id="tmVerso">${svgI('swap', 18)}Pune și versoul modelului</button>` : ''}<button type="button" class="btn sm" id="tmLogo">${svgI('up', 18)}Sigla ta în locul ilustrației</button></div>
  </div>`;
}
const isSampleTpl = k => tplObjsOn(k, (S.tpl[k] || {}).g).some(o => o.meta && o.meta.sample);
function tmRead(k){
  const st = S.tpl && S.tpl[k], e = st && tplEntry(st.k); if(!e) return null;
  const m = tplModel(e, st.ov), key = k === 'b' ? 'verso' : 'colors';
  const cols = [...document.querySelectorAll('[data-tmcol]')].map(x => x.value.toUpperCase());
  const p = {font:+gal$('tmFont').value, layout:+gal$('tmLayout').value, art:+gal$('tmArt').value, tag:gal$('tmTag').value.trim() || m.tag};
  const br = gal$('tmBrand').value.trim(); if(br) p.brand = br;
  p[k === 'b' ? 'backLine' : 'line'] = gal$('tmLine').value.trim();
  if(cols.length && cols.join() !== m[key].map(x => x.toUpperCase()).join()) p[key] = cols;
  return p;
}
async function tmApply(){
  const k = S.side, p = tmRead(k); if(!p) return;
  const b = gal$('tmApply'); if(b){ b.disabled = true; b.lastChild.textContent = 'Se aplică…'; }
  const st = S.tpl[k], e0 = tplEntry(st.k), oldB = ((st.ov && st.ov.brand) || (e0 && e0.brand) || '').trim();
  try{ await tplRegen(k, p); toast('Am aplicat modificările pe ambalaj.'); }catch(er){ toast('Nu am putut aplica modificările: ' + er.message); }
  // numele proiectului urmează numele firmei, dacă era cel din model
  if(p.brand && oldB && p.brand !== oldB && (S.nameAuto || S.name.endsWith(oldB))){ S.name = `${NAMEP[S.prod] || PSHORT[S.prod] || CFG.products[S.prod].n} ${p.brand}`.slice(0, 60); $('pName').value = S.name; }
  renderRight(); changed();
}
/* versoul modelului: aceeași temă, pe spatele ambalajului (se tipărește și pe verso: prețul se actualizează) */
async function tmVerso(){
  const st = S.tpl && S.tpl.f, e = st && tplEntry(st.k); if(!e) return;
  const ok = needVersoAsk() ? await versoAsk([], 'add') : true; if(!ok) return;
  const ov = Object.assign({}, st.ov || {}); delete ov.colors;
  await tplPutSide(e, 'b', ov);
  setVerso(true, true); setView('both'); renderRight(); changed();
  toast('Am pus versoul modelului. Îl poți edita la fel, de pe verso.');
}
/* sigla clientului în locul ilustrației: scoatem ilustrația și deschidem încărcarea; sigla intră în același loc */
function tmLogo(){
  const k = S.side, st = S.tpl && S.tpl[k]; if(!st) return;
  const ill = tplObjsOn(k, st.g).find(o => o.meta.tpl.r === 'ilustratie');
  if(ill){ const b = ill.getBoundingRect(true, true); TP.slot = {k, x:b.left + b.width/2, y:b.top + b.height/2, w:b.width, h:b.height}; H[k].busy++; C[k].remove(ill); H[k].busy--; pushHist(k); C[k].requestRenderAll(); }
  openTool('logo'); setTimeout(() => $('fileIn').click(), 60);
}

/* ===================== GENERATORUL DE SIGLĂ ===================== */
const LG = {sec:'', seed:0, name:'', line:''};
function lgSectors(){ return [...new Set(AB ? AB.tpl.map(t => t.sector) : [])].sort((a, b) => grpOf(a) - grpOf(b) || a.localeCompare(b, 'ro')); }
function lgPick(){
  if(!AB) return [];
  const sec = LG.sec, fam = TFAM.includes(S.prod) ? S.prod : 'maieu', out = [];
  const pools = [fam].concat(TFAM.filter(p => p !== fam && p !== 'folie' && p !== 'coltar'));
  const P = CFG.products[S.prod];
  for(const p of pools){ for(const e of tplMotorList(p)) if(!e.cont && tplFits(e, P) && (!sec || e.sec === sec || (grpOf(sec) === e.grp && out.length > 30))) out.push(e); if(out.length > 90) break; }
  const L = out.filter(e => !sec || e.sec === sec).concat(out.filter(e => sec && e.sec !== sec));
  const res = [], step = 7 + (LG.seed % 5); for(let i = 0; i < L.length && res.length < 12; i++){ const e = L[(i*step + LG.seed*3) % L.length]; if(!res.includes(e)) res.push(e); }
  return res;
}
function lgGrid(){
  const g = gal$('lgGrid'); if(!g) return;
  const ov = {}; if(LG.name) ov.brand = LG.name; if(LG.line) ov.line = LG.line;
  const bg = filmRender(filmFor(S));
  g.innerHTML = lgPick().map(e => `<button type="button" class="lgc" data-lgk="${esc(e.k)}" aria-label="${esc(`Sigla ${LG.name || e.brand}, ${e.sec}`)}">${tplFlatSvg(e, {ov, bg})}<small>${esc(e.sec)}</small></button>`).join('') || '<p class="small">Alege un domeniu.</p>';
}
function logoGenDialog(){
  if(!AB){ toast('Generatorul de siglă nu este disponibil acum.'); return; }
  LG.name = LG.name || (S.brandSample ? '' : (S.brand.name || '')); LG.line = LG.line || (S.brandSample ? '' : (S.brand.slogan || ''));
  const secs = lgSectors();
  if(!LG.sec){ const st = S.tpl && S.tpl[S.side]; const e = st && tplEntry(st.k); LG.sec = e && e.sec && secs.includes(e.sec) ? e.sec : secs[0]; }
  const opts = TGRP.map(([n], i) => { const l = secs.filter(s => grpOf(s) === i); return l.length ? `<optgroup label="${esc(n)}">${l.map(s => `<option ${s === LG.sec ? 'selected' : ''}>${esc(s)}</option>`).join('')}</optgroup>` : ''; }).join('');
  openDlg('Generează o siglă', `<div class="lg">
    <div class="lg-f"><label class="fl">Numele firmei<input class="in" id="lgName" maxlength="40" value="${esc(LG.name)}" placeholder="ex. Brutăria Ana" autocomplete="organization"></label>
    <label class="fl">Sloganul<input class="in" id="lgLine" maxlength="60" value="${esc(LG.line)}" placeholder="ex. Pâine caldă, zi de zi"></label>
    <label class="fl">Domeniul<select class="sel" id="lgSec">${opts}</select></label>
    <button type="button" class="btn" id="lgMore">${svgI('refresh', 18)}Alte propuneri</button></div>
    <p class="small">Apasă pe o siglă ca s-o pui pe ${S.side === 'f' ? 'fața' : 'versoul'} ambalajului. Textele, culorile, fontul și compoziția le schimbi apoi din panoul Modelul ales.</p>
    <div class="lg-g" id="lgGrid"></div></div>`, 'lgd');
  lgGrid();
}

/* ===================== EVENIMENTE ===================== */
ROOT.addEventListener('click', async e => {
  const tk = e.target.closest('[data-tk]');
  if(tk){
    e.preventDefault();
    const en = await tplEntryAsync(tk.dataset.tk); if(!en){ toast('Modelul nu mai este disponibil.'); return; }
    if(tk.classList.contains('ed')){ await tplUseHere(en); return; }                      // în editor: direct pe față (Ctrl+Z îl scoate)
    tplPreview(en); return;
  }
  const te = e.target.closest('[data-tedit]');
  if(te){ e.preventDefault(); const en = await tplEntryAsync(te.dataset.tedit); if(!en) return; const ov = {}; const nm = gal$('tpvName'), ln = gal$('tpvLine');
    if(nm && nm.value.trim()) ov.brand = nm.value.trim(); if(ln && ln.value.trim()) ov.line = ln.value.trim();
    te.disabled = true; closeDlg(); await tplOpen(en, {prod:TPV.prod || en.prod, ov}); return; }
  const ts = e.target.closest('[data-tpvside]'); if(ts){ TPV.side = ts.dataset.tpvside; document.querySelectorAll('[data-tpvside]').forEach(b => b.setAttribute('aria-pressed', b === ts)); tpvDraw(); return; }
  const to = e.target.closest('[data-tpvon]'); if(to){ TPV.prod = to.dataset.tpvon; document.querySelectorAll('[data-tpvon]').forEach(b => b.setAttribute('aria-pressed', b === to)); tpvDraw(); return; }
  const gp = e.target.closest('[data-gprod]'); if(gp){ location.hash = '#modele-' + gp.dataset.gprod; return; }
  const gg = e.target.closest('[data-ggrp]'); if(gg){ const v = +gg.dataset.ggrp; GAL.grp = GAL.grp === v && v >= 0 ? -1 : v; GAL.sec = ''; galRender(); return; }
  const gs = e.target.closest('[data-gsec]'); if(gs){ GAL.sec = GAL.sec === gs.dataset.gsec ? '' : gs.dataset.gsec; galRender(); return; }
  const gn = e.target.closest('[data-gn]'); if(gn){ GAL.n = +gn.dataset.gn; galRender(); return; }
  const gsr = e.target.closest('[data-gsrc]'); if(gsr){ GAL.src = gsr.dataset.gsrc; galRender(); return; }
  if(e.target.closest('[data-gclear]')){ Object.assign(GAL, {grp:-1, sec:'', n:0, src:'', q:''}); galRender(); return; }
  if(e.target.closest('#tgMoreB')){ galMore(); return; }
  const hp = e.target.closest('[data-htprod]'); if(hp){ HT.prod = hp.dataset.htprod; if(TCON.includes(HT.prod)) tplConLoad(HT.prod).then(() => { if(VIEW_NOW === 'alege' && HT.prod === hp.dataset.htprod) renderHomeTpl(); }); renderHomeTpl(); return; }
  if(e.target.closest('#htShuffle')){ HT.seed += 5; renderHomeTpl(); return; }
  if(e.target.closest('#tedMore')){ GED.shown += 24; refreshCtx(); return; }
  if(e.target.closest('#tmApply')){ tmApply(); return; }
  if(e.target.closest('#tmVerso')){ tmVerso(); return; }
  if(e.target.closest('#tmLogo')){ tmLogo(); return; }
  if(e.target.closest('[data-tmsel]')){ const st = S.tpl && S.tpl[S.side]; const o = st && tplObjsOn(S.side, st.g)[0]; if(o){ cv().setActiveObject(o); cv().requestRenderAll(); renderRight(); } return; }
  const pal = e.target.closest('[data-tmpal]'); if(pal){ const p = AB.palettes[+pal.dataset.tmpal] || []; document.querySelectorAll('[data-tmcol]').forEach((x, i) => { if(p[i]){ x.value = p[i].toLowerCase(); x.nextElementSibling.style.background = p[i]; } }); return; }
  if(e.target.closest('[data-lgen]')){ logoGenDialog(); return; }
  if(e.target.closest('#lgMore')){ LG.seed++; lgGrid(); return; }
  const lk = e.target.closest('[data-lgk]'); if(lk){ const en = await tplEntryAsync(lk.dataset.lgk); if(!en) return; const ov = {}; if(LG.name) ov.brand = LG.name; if(LG.line) ov.line = LG.line;
    closeDlg(); await tplUseHere(en, {asLogo:true, ov}); if(LG.name){ S.brand.name = LG.name; } if(LG.line) S.brand.slogan = LG.line; toast('Sigla e pe ambalaj. O muți și o mărești din colțuri; textele le schimbi din panoul Modelul ales.', 6000); return; }
});
ROOT.addEventListener('input', e => {
  const t = e.target;
  if(t.id === 'tgName' || t.id === 'htName'){ TP.name = t.value.trim().slice(0, 40); if(t.id === 'htName'){ clearTimeout(GNT); GNT = setTimeout(() => { galNameChanged(); }, 10); } else galNameChanged(); return; }
  if(t.id === 'tgLine'){ TP.line = t.value.trim().slice(0, 60); galNameChanged(); return; }
  if(t.id === 'tgQ'){ GAL.q = t.value; clearTimeout(GNT); GNT = setTimeout(() => { const pos = t.selectionStart; galRender(); const q = gal$('tgQ'); if(q){ q.focus(); try{ q.setSelectionRange(pos, pos); }catch(er){} } }, 220); return; }
  if(t.id === 'tpvName' || t.id === 'tpvLine'){ clearTimeout(GNT); GNT = setTimeout(tpvDraw, 140); return; }
  if(t.dataset && t.dataset.tmcol != null){ t.nextElementSibling.style.background = t.value; return; }
  if(t.id === 'lgName' || t.id === 'lgLine'){ LG[t.id === 'lgName' ? 'name' : 'line'] = t.value.trim(); clearTimeout(GNT); GNT = setTimeout(lgGrid, 180); return; }
});
ROOT.addEventListener('change', e => {
  const t = e.target;
  if(t.id === 'tgSort'){ GAL.sort = t.value; galRender(); return; }
  if(t.id === 'tedGrp'){ GED.grp = +t.value; GED.shown = 24; refreshCtx(); return; }
  if(t.id === 'tedN'){ GED.n = +t.value; GED.shown = 24; refreshCtx(); return; }
  if(t.id === 'lgSec'){ LG.sec = t.value; LG.seed = 0; lgGrid(); return; }
});
ROOT.addEventListener('keydown', e => { if(e.key === 'Enter' && e.target && e.target.closest && e.target.closest('.tmp') && e.target.tagName === 'INPUT' && e.target.type !== 'color'){ e.preventDefault(); tmApply(); } });
