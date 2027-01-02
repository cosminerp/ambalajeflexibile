/* ===================== ȘABLONUL, PAS CU PAS (v3.5) =====================
   Clientul își face ambalajul pornind de la un șablon, câte un lucru pe rând: numele firmei, sloganul, ilustrația,
   culorile, scrisul și așezarea, apoi versoul. Fiecare alegere se vede imediat pe ambalaj; „Toate opțiunile deodată”
   arată formularul întreg (panoul de dinainte). La final: mărimea și cantitatea, fotografia „în realitate”, comanda. */
const TPS = {id:'', i:0, all:false, done:false, artN:12, t:0};
function tpsSteps(k, e){
  const L = k === 'b'
    ? [['mesaj', 'Mesajul de pe verso', 'O urare sau datele de contact, pe spatele ambalajului.'],
       ['culori', 'Culorile', 'Fiecare culoare se tipărește cu clișeul ei: mai puține culori, preț mai mic.'],
       ['scris', 'Scrisul și așezarea', 'Fontul și felul în care stau numele, desenul și sloganul.']]
    : [['nume', 'Numele firmei', 'Scrie numele firmei tale. Îl punem pe ambalaj în locul exemplului.'],
       ['slogan', 'Sloganul', 'Un rând scurt sub nume și, mai mic, ce vinzi. Le poți lăsa goale.'],
       ['ilustratie', 'Ilustrația', 'Alege desenul potrivit afacerii tale sau pune sigla ta în locul lui.'],
       ['culori', 'Culorile', 'Fiecare culoare se tipărește cu clișeul ei: mai puține culori, preț mai mic.'],
       ['scris', 'Scrisul și așezarea', 'Fontul și felul în care stau numele, desenul și sloganul.']];
  if(k === 'f' && e.verso && !(S.tpl && S.tpl.b)) L.push(['verso', 'Versoul', 'Pune pe spatele ambalajului tema șablonului, cu un mesaj al tău.']);
  return L;
}
/* un desen mic al șablonului cu o singură schimbare (altă ilustrație, altă compoziție) */
function tpsMini(e, k, ov, cls){
  const d = tplDesign(e, k, ov);
  return uniqIds(d.svg).replace(/<svg\b[^>]*>/, `<svg class="${cls || 'tpsm'}" viewBox="0 0 ${d.vw} ${d.vh}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">`);
}
function tpsHtml(k, e){
  const st = S.tpl[k], sid = k + ':' + st.k; if(TPS.id !== sid){ TPS.id = sid; TPS.i = 0; TPS.done = false; TPS.artN = 12; }   // alt șablon pe această față: de la primul pas
  const L = tpsSteps(k, e); if(TPS.i >= L.length) TPS.i = L.length - 1;
  const m = tplModel(e, st.ov), c = TFAM.indexOf(e.prod), key = k === 'b' ? 'verso' : 'colors';
  if(TPS.done) return `<div class="tps done" data-tmk="${k}"><h3 class="tps-t">${svgI('okc', 22)}Gata, designul e pe ambalaj</h3>
    <p class="tps-h">Îl mai poți schimba oricând: apasă pe ambalaj sau revino la un pas.</p>
    <div class="tps-end"><button type="button" class="btn blue wide" data-setopen>${svgI('layers', 18)}Pune-l pe mai multe mărimi și ambalaje</button>
    <button type="button" class="btn wide" data-tpsprod>${svgI('ruler', 18)}Doar acesta: mărimea și cantitatea</button>
    ${typeof realvOk === 'function' && realvOk() ? `<button type="button" class="btn wide" data-realv="1">${svgI('eye', 18)}Vezi-l în fotografie</button>` : ''}
    <button type="button" class="btn wide" data-tpsgo="0">${svgI('edit', 18)}Schimbă din nou, pas cu pas</button></div>
    <button type="button" class="lnk tps-all" data-tpsall>Toate opțiunile deodată</button></div>`;
  const [id, title, hint] = L[TPS.i];
  let body = '';
  if(id === 'nume') body = `<label class="fl"><span class="sr">Numele firmei</span><input class="in big" id="tmBrand" maxlength="40" autocomplete="organization" value="${esc(st.ov && st.ov.brand || '')}" placeholder="ex. ${esc(e.brand)}"></label>`;
  if(id === 'slogan') body = `<label class="fl">Sloganul<input class="in" id="tmLine" maxlength="60" value="${esc(m.line || '')}" placeholder="ex. Pâine caldă, zi de zi"></label>
    <label class="fl">Ce vinzi, pe scurt<input class="in" id="tmTag" maxlength="40" value="${esc(m.tag || '')}"></label>`;
  if(id === 'mesaj') body = `<label class="fl"><span class="sr">Mesajul de pe verso</span><input class="in big" id="tmLine" maxlength="60" value="${esc(m.backLine || '')}" placeholder="ex. Mulțumim că ne-ai ales!"></label>`;
  if(id === 'ilustratie'){
    const pool = (AB.pool[c] || []).concat([m.art]).filter((v, i, a) => a.indexOf(v) === i), shown = pool.slice(0, TPS.artN);
    if(!shown.includes(m.art)) shown.unshift(m.art);
    body = `<div class="tps-g" role="group" aria-label="Ilustrațiile">${shown.map(a => { const n = (AB.tpl[a] || {}).noun || ('Ilustrația ' + a);
      return `<button type="button" class="tpsb" data-tpsart="${a}" aria-pressed="${+m.art === a}" title="${esc(n)}">${tpsMini(e, k, Object.assign({}, st.ov || {}, {art:a}))}<span>${esc(n)}</span></button>`; }).join('')}</div>
      ${pool.length > shown.length ? `<button type="button" class="btn sm wide" data-tpsmore>Mai multe ilustrații (${pool.length - shown.length})</button>` : ''}
      <button type="button" class="btn sm wide" id="tmLogo">${svgI('up', 18)}Sigla ta în locul ilustrației</button>`;
  }
  if(id === 'culori'){
    const cols = m[key], pals = AB.palettes.slice(0, 12), P = CFG.products[S.prod];
    body = `<div class="tmcols">${cols.map((h, i) => `<label class="tmc"><input type="color" value="${esc(h.toLowerCase())}" data-tmcol="${i}" aria-label="Culoarea ${i + 1}"><span style="background:${esc(h)}"></span></label>`).join('')}</div>
      <p class="small">${culTxt(cols.length)}${P && P.maxInks ? ` · produsul are cel mult ${P.maxInks}` : ''}. Apasă pe o culoare ca s-o schimbi sau alege o paletă:</p>
      <div class="tmpals" aria-label="Palete gata făcute">${pals.map((p, i) => `<button type="button" class="tmpal" data-tmpal="${i}" data-tpslive="1" title="Paleta ${i + 1}" aria-label="Paleta ${i + 1}">${p.slice(0, Math.max(2, cols.length)).map(h => `<i style="background:${h}"></i>`).join('')}</button>`).join('')}</div>`;
  }
  if(id === 'scris'){
    tplFaces();
    body = `<h4>Fontul numelui</h4><div class="tps-f" role="group" aria-label="Fontul">${AB.labels.map((l, i) => `<button type="button" class="tpsf" data-tpsfont="${i}" aria-pressed="${+m.font === i}"><b style="font-family:AL${i},'${esc(l)}',sans-serif">${esc((st.ov && st.ov.brand) || m.brand).slice(0, 22)}</b><small>${esc(l)}</small></button>`).join('')}</div>
      <h4>Așezarea</h4><div class="tps-g lay" role="group" aria-label="Așezarea">${AB.styles.map((l, i) => `<button type="button" class="tpsb" data-tpslay="${i}" aria-pressed="${+m.layout === i}">${tpsMini(e, k, Object.assign({}, st.ov || {}, {layout:i}))}<span>${esc(l)}</span></button>`).join('')}</div>`;
  }
  if(id === 'verso') body = `<div class="tps-end"><button type="button" class="btn blue wide" id="tmVerso">${svgI('swap', 18)}Pune și versoul șablonului</button><button type="button" class="btn wide" data-tpsfin>Fără verso, doar fața</button></div>
    <p class="small">Tiparul pe verso se adaugă la preț; îl vezi imediat în dreapta.</p>`;
  const last = TPS.i === L.length - 1;
  return `<div class="tps" data-tmk="${k}">
    <ol class="tps-dots" aria-label="Pașii">${L.map(([, t], i) => `<li><button type="button" data-tpsgo="${i}" ${i === TPS.i ? 'aria-current="step"' : ''} class="${i < TPS.i ? 'ok' : ''}" aria-label="Pasul ${i + 1}: ${esc(t)}">${i < TPS.i ? svgI('check', 14) : i + 1}</button></li>`).join('')}</ol>
    <p class="tps-k">Pasul ${TPS.i + 1} din ${L.length}${k === 'b' ? ' · verso' : ''}</p>
    <h3 class="tps-t" id="tpsT">${esc(title)}</h3><p class="tps-h">${esc(hint)}</p>
    <div class="tps-b">${body}</div>
    ${id === 'verso' ? `<div class="tps-nav"><button type="button" class="btn" data-tpsprev>${svgI('chevl', 18)}Înapoi</button></div>` : `<div class="tps-nav">${TPS.i ? `<button type="button" class="btn" data-tpsprev>${svgI('chevl', 18)}Înapoi</button>` : ''}<button type="button" class="btn blue" data-tpsnext>${last ? 'Gata' : 'Mai departe'}${svgI(last ? 'check' : 'chev', 18)}</button></div>`}
    <button type="button" class="lnk tps-all" data-tpsall>Toate opțiunile deodată</button></div>`;
}
/* ce s-a scris în pasul curent */
function tpsRead(k){
  const st = S.tpl && S.tpl[k], e = st && tplEntry(st.k); if(!e) return null;
  const m = tplModel(e, st.ov), p = {}, v = id => { const x = gal$(id); return x ? x.value.trim() : null; };
  const br = v('tmBrand'); if(br != null) p.brand = br;
  const ln = v('tmLine'); if(ln != null) p[k === 'b' ? 'backLine' : 'line'] = ln;
  const tg = v('tmTag'); if(tg != null) p.tag = tg || m.tag;
  const cols = [...document.querySelectorAll('.tps [data-tmcol]')].map(x => x.value.toUpperCase()), key = k === 'b' ? 'verso' : 'colors';
  if(cols.length && cols.join() !== m[key].map(x => x.toUpperCase()).join()) p[key] = cols;
  return p;
}
/* aplicarea pe ambalaj: imediat pentru o alegere, după o mică pauză când scrie */
async function tpsApply(k, patch, redraw){
  const st = S.tpl && S.tpl[k]; if(!st || !patch || !Object.keys(patch).length) return;
  const e0 = tplEntry(st.k), oldB = ((st.ov && st.ov.brand) || (e0 && e0.brand) || '').trim();
  { const m = e0 && e0.src === 'm' ? tplModel(e0, st.ov) : null;                          // nimic schimbat: fără regenerare (și fără pas în plus la „Anulează”)
    if(m && Object.keys(patch).every(f => f === 'brand' ? (patch.brand || '') === ((st.ov && st.ov.brand) || '') : JSON.stringify(patch[f]) === JSON.stringify(m[f]))) return; }
  try{ await tplRegen(k, patch); }catch(er){ toast('Nu am putut aplica modificarea: ' + er.message); return; }
  if(patch.brand && oldB && patch.brand !== oldB && (S.nameAuto || S.name.endsWith(oldB))){ S.name = `${NAMEP[S.prod] || PSHORT[S.prod] || CFG.products[S.prod].n} ${patch.brand}`.slice(0, 60); $('pName').value = S.name; }
  if(redraw) refreshCtx();
  changed();
}
function tpsLive(ms){ clearTimeout(TPS.t); const k = S.side; TPS.t = setTimeout(() => tpsApply(k, tpsRead(k)), ms == null ? 600 : ms); }
async function tpsGo(i){
  clearTimeout(TPS.t); const k = S.side; await tpsApply(k, tpsRead(k));
  TPS.i = Math.max(0, i); TPS.done = false; refreshCtx(); tpsFocus();
}
function tpsFocus(){ requestAnimationFrame(() => { const x = document.querySelector('.tps .in') || document.getElementById('tpsT'); if(x && x.focus){ if(x.id === 'tpsT') x.setAttribute('tabindex', '-1'); x.focus({preventScroll:false}); } }); }

ROOT.addEventListener('click', async e => {
  if(!e.target.closest('.tps')) return;
  const k = S.side, st = S.tpl && S.tpl[k], en = st && tplEntry(st.k);
  if(e.target.closest('[data-tpsreal]')){ PVVIEW = 'real'; return; }                // „Vezi-l în realitate”: previzualizarea deschisă pe fotografie (data-go o deschide)
  const g = e.target.closest('[data-tpsgo]'); if(g){ tpsGo(+g.dataset.tpsgo); return; }
  if(e.target.closest('[data-tpsnext]')){
    const L = en ? tpsSteps(k, en) : []; clearTimeout(TPS.t); await tpsApply(k, tpsRead(k));
    if(TPS.i >= L.length - 1){ TPS.done = true; refreshCtx(); toast('Gata! Îl poți pune și pe alte mărimi sau ambalaje, în aceeași comandă.'); return; }
    TPS.i++; refreshCtx(); tpsFocus(); return;
  }
  if(e.target.closest('[data-tpsprev]')){ tpsGo(TPS.i - 1); return; }
  if(e.target.closest('[data-tpsfin]')){ TPS.done = true; refreshCtx(); return; }
  if(e.target.closest('[data-tpsall]')){ clearTimeout(TPS.t); await tpsApply(k, tpsRead(k)); TPS.all = true; refreshCtx(); return; }
  if(e.target.closest('[data-tpsmore]')){ TPS.artN += 12; refreshCtx(); return; }
  if(e.target.closest('[data-tpsprod]')){ if(typeof openProd === 'function') openProd(); const z = document.querySelector('#pLeft select, #pLeft .sel'); if(z && !PHONE()) z.focus(); return; }
  const a = e.target.closest('[data-tpsart]'); if(a){ document.querySelectorAll('[data-tpsart]').forEach(b => b.setAttribute('aria-pressed', b === a)); await tpsApply(k, {art:+a.dataset.tpsart}); return; }
  const f = e.target.closest('[data-tpsfont]'); if(f){ document.querySelectorAll('[data-tpsfont]').forEach(b => b.setAttribute('aria-pressed', b === f)); await tpsApply(k, {font:+f.dataset.tpsfont}); return; }
  const l = e.target.closest('[data-tpslay]'); if(l){ document.querySelectorAll('[data-tpslay]').forEach(b => b.setAttribute('aria-pressed', b === l)); await tpsApply(k, {layout:+l.dataset.tpslay}); return; }
  if(e.target.closest('[data-tpslive]')) setTimeout(() => tpsApply(k, tpsRead(k), true), 0);    // paleta: culorile se pun în câmpuri (gal), apoi pe ambalaj
});
ROOT.addEventListener('input', e => {
  const t = e.target; if(!t.closest || !t.closest('.tps')) return;
  if(t.id === 'tmBrand' || t.id === 'tmLine' || t.id === 'tmTag') tpsLive(650);
  else if(t.dataset && t.dataset.tmcol != null) tpsLive(350);
});
ROOT.addEventListener('keydown', e => {
  const t = e.target; if(e.key !== 'Enter' || !t.closest || !t.closest('.tps') || t.tagName !== 'INPUT' || t.type === 'color') return;
  e.preventDefault(); e.stopPropagation(); const n = document.querySelector('.tps [data-tpsnext]'); if(n) n.click();
}, true);
