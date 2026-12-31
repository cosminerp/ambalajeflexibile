/* Editorul chenarului (administrare): previzualizare la lățimi diferite, mutare cu mouse-ul, câmpuri numerice */
(function(){
  const CZ = window.ELDCartus;
  let T = CZ.merge(window.CZ_SAVED), cur = 'btd', W = 320, sel = -1, raf = 0, drag = null;
  const $ = id => document.getElementById(id);
  const FR = [['ratio','Înălțime / lățime',0.005],['hMin','Înălțime minimă (mm)',1],['hMax','Înălțime maximă (mm)',1],['side','Margine laterală (din lățime)',0.005],['sideMin','Margine laterală minimă (mm)',1],['bottom','Distanța de jos (din înălțime)',0.005],['bottomMin','Distanța de jos minimă (mm)',1],['radius','Colțuri rotunjite',0.01],['stroke','Linia chenarului',0.005],['fontMin','Text legal minim (mm)',0.1]];
  const NAMES = {logo:'Sigla Bags to Door', text:'Site-urile, sub siglă', line:'Linia despărțitoare', legal:'Textul legal', ric:'Simbolul materialului', bin:'Omulețul cu coșul de gunoi'};
  const IF = {logo:['a','x','y','h'], text:['a','x','y','size','lh','weight','lines'], line:['a','x','y','h'], legal:['a','align','x','r','y','h','size','lh','weight'], ric:['a','x','y','h'], bin:['a','x','y','h']};
  const LBL = {align:'Aliniere', a:'Ancoră', x:'Poziție x', y:'Poziție y', h:'Înălțime', size:'Mărimea literei', lh:'Spațiere rânduri', weight:'Grosimea literei', r:'Limita din dreapta', lines:'Rânduri (unul pe linie)'};
  const mctx = document.createElement('canvas').getContext('2d');
  const meas = (t, size, font, weight) => { mctx.font = `${weight} ${size*10}px "${font}"`; return mctx.measureText(t).width/10; };
  function bbox(it, fr){
    const h = fr.h, X = it.a === 'r' ? fr.w - it.x*h : it.x*h, y = it.y*h;
    if(it.t === 'logo') return [X, y, it.h*h*520/112, it.h*h];
    if(it.t === 'text'){ const fs = it.size*h, ls = it.lines || []; return [X, y, Math.max(4, ...ls.map(l => meas(l, fs, it.font, it.weight))), Math.max(1, ls.length)*fs*it.lh]; }
    if(it.t === 'line') return [X - 1, y, 2.5, it.h*h];
    if(it.t === 'legal'){ const right = it.r != null ? fr.w - it.r*h : fr.w - 0.1*h; return [X, y, Math.max(6, right - X), it.h*h]; }
    return [X, y, it.h*h, it.h*h];
  }
  function render(){
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const tpl = T[cur], H = Math.round(W*1.35), fr = CZ.frameFor(tpl, W, H);
      const out = CZ.svg(tpl, fr.w, fr.h, {legal:window.CZ_LEGAL, ric:{num:'4', code:'LDPE'}, bin:true, logo:cur === 'btd', ink:'#1d2a7c'});
      const box = $('czPrev'), sc = Math.min(6, (box.clientWidth - 40) / W), pad = 14;
      const bagH = fr.h + (H - fr.y - fr.h) + pad;
      let html = `<div class="stage" style="width:${W*sc}px;height:${bagH*sc}px;background:linear-gradient(#f8d531,#f3c916);border-radius:0 0 6px 6px;box-shadow:0 6px 16px #0002">`;
      html += `<div style="position:absolute;left:${fr.x*sc}px;top:${pad*sc}px;width:${fr.w*sc}px;height:${fr.h*sc}px">${out.svg.replace('<svg ', `<svg style="width:100%;height:100%" `)}</div>`;
      tpl.items.forEach((it, i) => { if(it.t === 'logo' && cur !== 'btd') return; const b = bbox(it, fr); html += `<div class="hd ${i === sel ? 'on' : ''}" data-i="${i}" style="left:${(fr.x + b[0])*sc}px;top:${(pad + b[1])*sc}px;width:${b[2]*sc}px;height:${b[3]*sc}px"><i>${NAMES[it.t]}</i></div>`; });
      html += `</div>`;
      box.innerHTML = html + (out.warn ? `<p class="err" style="margin:8px 0 0">${out.warn}</p>` : '') + `<p class="mut" style="margin:6px 0 0">Ambalaj ${W} mm lățime · chenar ${fr.w.toFixed(0)} × ${fr.h.toFixed(0)} mm</p>`;
      $('czWv').textContent = W + ' mm'; $('czW').value = W;
    });
  }
  function fields(){
    const tpl = T[cur];
    $('czFrame').innerHTML = FR.map(([k, l, st]) => `<label>${l}<input type="number" step="${st}" data-f="${k}" value="${tpl[k]}"></label>`).join('') + `<label>Chenar desenat<select data-f="frame"><option value="1" ${tpl.frame ? 'selected' : ''}>Da</option><option value="0" ${!tpl.frame ? 'selected' : ''}>Nu</option></select></label>`;
    $('czItems').innerHTML = tpl.items.map((it, i) => (it.t === 'logo' && cur !== 'btd') ? '' : `<div class="czit ${i === sel ? 'on' : ''}" data-it="${i}"><h4>${NAMES[it.t]}</h4><div class="grid">${IF[it.t].map(f => f === 'a' ? `<label>${LBL.a}<select data-k="a"><option value="l" ${it.a !== 'r' ? 'selected' : ''}>stânga</option><option value="r" ${it.a === 'r' ? 'selected' : ''}>dreapta</option></select></label>` : f === 'align' ? `<label>${LBL.align}<select data-k="align"><option value="c" ${it.align === 'c' ? 'selected' : ''}>centrat</option><option value="l" ${it.align !== 'c' ? 'selected' : ''}>la stânga</option></select></label>` : f === 'lines' ? `<label style="grid-column:1/-1">${LBL.lines}<textarea data-k="lines" rows="2">${(it.lines || []).join('\n')}</textarea></label>` : `<label>${LBL[f]}<input type="number" step="${f === 'weight' ? 100 : 0.005}" data-k="${f}" value="${it[f] ?? ''}"></label>`).join('')}</div></div>`).join('');
  }
  document.addEventListener('input', e => {
    const t = e.target, tpl = T[cur];
    if(t.id === 'czW'){ W = +t.value; render(); return; }
    if(t.dataset.f){ tpl[t.dataset.f] = t.dataset.f === 'frame' ? +t.value : parseFloat(t.value) || 0; render(); return; }
    const card = t.closest('[data-it]'); if(!card || !t.dataset.k) return;
    const it = tpl.items[+card.dataset.it], k = t.dataset.k;
    if(k === 'lines') it.lines = t.value.split('\n').slice(0, 4); else if(k === 'a' || k === 'align') it[k] = t.value; else it[k] = parseFloat(t.value) || 0;
    render();
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('#czTpl button'); if(b){ cur = b.dataset.t; sel = -1; document.querySelectorAll('#czTpl button').forEach(x => x.classList.toggle('on', x === b)); fields(); render(); return; }
    const w = e.target.closest('[data-w]'); if(w){ W = +w.dataset.w; render(); }
  });
  $('czPrev').addEventListener('pointerdown', e => {
    const hd = e.target.closest('.hd'); if(!hd) return;
    e.preventDefault(); sel = +hd.dataset.i; const tpl = T[cur], it = tpl.items[sel], fr = CZ.frameFor(tpl, W, Math.round(W*1.35)), sc = Math.min(6, ($('czPrev').clientWidth - 40) / W);
    drag = {x:e.clientX, y:e.clientY, ix:it.x, iy:it.y, k:fr.h*sc, r:it.a === 'r'};
    hd.setPointerCapture(e.pointerId); fields(); render();
    document.querySelector(`[data-it="${sel}"]`)?.scrollIntoView({block:'nearest'});
  });
  $('czPrev').addEventListener('pointermove', e => {
    if(!drag) return; const it = T[cur].items[sel], dx = (e.clientX - drag.x)/drag.k, dy = (e.clientY - drag.y)/drag.k;
    it.x = Math.round((drag.ix + (drag.r ? -dx : dx))*200)/200; it.y = Math.round((drag.iy + dy)*200)/200; render();
    const card = document.querySelector(`[data-it="${sel}"]`); if(card){ card.querySelector('[data-k="x"]').value = it.x; card.querySelector('[data-k="y"]').value = it.y; }
  });
  $('czPrev').addEventListener('pointerup', () => { drag = null; });
  $('czForm').addEventListener('submit', () => { $('czData').value = JSON.stringify(T); });
  addEventListener('resize', render);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(render);
  fields(); render();
})();
