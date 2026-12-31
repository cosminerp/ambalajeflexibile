/* ===================== CHENARUL BAGS TO DOOR și BANDA LEGALĂ =====================
   Șablon editabil din administrare (Chenar). Se redimensionează automat după lățimea ambalajului.
   Fișier comun: folosit de designer și de pagina de administrare. */
(function(){
const WORD = "M192.0 78.8 L190.2 82.8 L190.2 88.2 L192.0 92.2 L194.2 94.8 L196.8 96.5 L204.5 98.0 L211.5 97.5 L214.8 96.8 L217.2 95.5 L220.5 92.5 L221.5 91.0 L222.5 87.8 L222.5 84.5 L221.5 80.5 L218.8 77.0 L213.8 74.2 L208.8 73.5 L199.5 74.0 L194.5 76.2ZM194.8 82.2 L197.5 79.2 L200.5 77.8 L212.2 77.8 L215.2 79.2 L217.5 81.5 L218.5 83.8 L218.8 86.2 L217.8 89.5 L215.5 92.0 L213.8 93.0 L211.0 93.8 L202.5 94.0 L198.2 92.5 L194.8 89.2 L194.0 87.0 L194.0 84.8ZM465.0 62.0 L465.0 109.5 L465.5 110.0 L480.2 110.0 L481.2 109.2 L481.2 93.0 L482.0 92.2 L487.2 92.5 L501.2 109.8 L517.2 110.0 L517.8 109.5 L504.5 93.0 L504.8 92.0 L507.8 91.5 L513.2 88.5 L515.5 86.2 L517.5 82.5 L518.2 78.5 L517.8 72.2 L516.8 69.8 L514.2 66.0 L509.2 62.8 L503.8 61.5 L465.5 61.5ZM481.0 75.2 L482.0 74.5 L500.2 74.5 L501.8 75.8 L502.0 77.5 L500.8 79.0 L500.0 79.2 L482.0 79.2 L481.0 78.5ZM396.0 72.2 L393.2 78.5 L392.2 84.2 L392.5 89.8 L393.5 94.2 L395.0 98.0 L397.8 102.0 L401.5 105.5 L405.8 107.8 L413.5 109.8 L430.0 110.0 L436.8 109.5 L442.5 107.8 L446.5 105.8 L449.0 103.8 L452.5 99.5 L454.8 95.0 L456.0 88.2 L455.8 80.8 L454.8 78.2 L454.8 77.0 L452.5 72.2 L450.5 69.8 L446.8 66.2 L441.2 63.2 L436.8 62.0 L430.8 61.5 L417.8 61.5 L411.8 62.0 L407.2 63.2 L403.2 65.2 L399.2 68.2ZM410.0 80.2 L412.8 77.2 L418.0 74.8 L427.2 74.5 L430.0 74.8 L433.2 75.8 L435.5 77.0 L438.0 79.5 L439.0 81.2 L439.8 84.0 L439.8 87.2 L439.0 90.0 L435.8 94.0 L432.2 96.0 L429.8 96.8 L419.8 96.8 L416.0 96.0 L413.8 95.0 L410.8 92.2 L408.8 88.2 L408.8 83.2ZM322.2 73.0 L320.2 77.5 L319.0 83.8 L319.0 88.0 L320.0 93.5 L322.0 98.5 L324.2 101.8 L328.5 105.8 L332.5 107.8 L338.2 109.5 L345.2 110.0 L361.8 109.8 L366.5 108.8 L372.0 106.5 L376.0 103.5 L378.8 100.2 L381.5 94.8 L382.8 89.5 L382.8 82.5 L380.5 74.8 L379.5 72.8 L375.5 68.0 L373.2 66.0 L368.0 63.2 L363.5 62.0 L357.5 61.5 L344.5 61.5 L338.5 62.0 L334.0 63.2 L328.8 66.0 L325.2 69.0ZM336.0 81.8 L337.5 79.2 L339.2 77.5 L343.8 75.0 L347.5 74.5 L356.8 74.8 L360.2 75.8 L364.2 79.0 L366.0 81.8 L366.5 87.0 L366.0 89.2 L364.5 92.0 L362.5 94.0 L359.0 96.0 L355.0 97.0 L346.5 96.8 L342.8 96.0 L340.5 95.0 L337.2 92.0 L335.8 89.0 L335.5 83.8ZM253.5 61.8 L253.5 109.8 L284.5 110.0 L291.2 109.5 L299.2 106.8 L302.0 105.0 L305.0 102.2 L307.5 98.8 L309.5 94.2 L310.5 89.8 L310.8 84.5 L309.5 77.8 L307.5 73.0 L305.0 69.8 L301.2 66.2 L295.8 63.2 L291.2 62.0 L285.2 61.5ZM269.8 75.0 L270.2 74.5 L284.5 74.8 L289.5 76.8 L292.2 79.5 L294.0 82.8 L294.0 88.5 L292.8 91.2 L288.8 95.0 L284.2 96.8 L270.2 97.0 L269.5 96.2ZM178.2 72.5 L176.2 76.5 L175.0 80.8 L175.0 91.2 L176.0 94.8 L178.0 99.0 L180.2 102.0 L184.5 105.8 L189.8 108.5 L194.0 109.8 L200.2 110.2 L215.0 110.2 L221.0 109.2 L227.0 106.5 L231.0 103.5 L234.5 99.2 L236.5 95.2 L237.8 91.0 L238.0 86.8 L237.8 81.0 L236.5 76.5 L234.5 72.8 L232.2 69.8 L228.5 66.0 L223.0 63.0 L221.0 62.2 L217.5 62.0 L215.0 61.2 L199.5 61.2 L193.2 62.0 L191.0 63.0 L189.8 63.0 L184.2 66.0ZM181.0 75.5 L183.0 72.8 L187.5 68.8 L191.2 66.8 L194.5 65.8 L197.5 65.2 L215.2 65.2 L221.5 66.8 L225.2 68.8 L229.2 72.2 L231.0 74.5 L233.0 78.5 L234.0 82.5 L234.0 89.2 L233.0 93.5 L231.0 97.5 L227.8 101.0 L225.2 103.0 L221.2 105.0 L217.0 106.0 L199.8 106.2 L195.5 106.0 L191.5 105.0 L187.0 102.8 L181.8 97.5 L180.0 94.2 L178.8 89.8 L178.8 82.0ZM125.2 61.2 L125.0 77.2 L139.5 77.5 L140.2 78.5 L140.2 110.0 L159.2 110.0 L159.2 78.5 L160.2 77.5 L174.5 77.5 L174.5 61.2ZM129.2 65.2 L170.2 65.2 L170.8 65.8 L171.0 72.2 L170.2 73.5 L156.2 73.5 L155.5 74.0 L155.5 105.5 L155.0 106.0 L145.0 106.2 L144.0 105.5 L144.0 74.0 L143.5 73.5 L129.2 73.5 L128.8 72.8 L128.8 66.0ZM256.0 11.8 L254.2 15.5 L253.0 19.8 L253.0 29.5 L254.2 34.2 L256.2 38.2 L262.5 44.8 L266.2 46.8 L273.8 48.8 L309.5 48.8 L309.8 18.5 L309.2 18.0 L282.8 18.0 L282.2 18.5 L282.5 30.8 L283.2 31.2 L292.5 31.2 L293.2 32.0 L293.2 35.2 L292.2 36.0 L280.5 35.8 L274.5 34.0 L271.2 31.2 L269.8 29.0 L269.0 26.0 L269.0 23.5 L270.8 18.5 L273.8 15.8 L277.8 14.0 L281.5 13.5 L309.2 13.5 L309.8 12.5 L309.8 1.5 L309.0 0.5 L278.8 0.5 L272.0 1.0 L269.8 2.0 L267.8 2.2 L262.5 5.0ZM183.0 48.0 L183.5 49.0 L200.2 49.0 L201.5 48.0 L204.0 42.5 L204.8 41.8 L227.0 41.8 L228.0 42.8 L230.2 48.2 L231.5 49.0 L248.2 49.0 L248.8 48.5 L225.5 1.2 L224.2 0.5 L207.5 0.5 L206.2 1.2 L186.2 41.5 L185.0 44.8ZM215.2 19.5 L216.0 19.5 L216.8 20.2 L220.2 27.8 L219.8 28.5 L212.0 28.5 L211.5 28.0 L211.5 27.0ZM125.0 1.0 L125.0 48.5 L125.5 49.0 L170.2 48.8 L174.5 46.8 L177.5 44.2 L179.2 40.5 L179.8 37.2 L179.5 34.5 L177.8 29.5 L176.5 27.8 L172.8 24.5 L173.2 23.8 L174.0 23.8 L175.8 22.5 L177.2 20.8 L178.8 18.0 L179.5 15.2 L179.5 10.0 L178.8 7.5 L176.2 4.0 L174.0 2.2 L171.2 1.0 L167.5 0.5 L125.5 0.5ZM141.0 32.0 L141.8 31.2 L161.0 31.2 L163.0 32.2 L163.2 34.5 L162.2 35.8 L142.5 36.0 L141.5 35.8 L141.0 35.0ZM141.0 14.2 L142.0 13.5 L161.5 13.5 L163.0 14.2 L163.5 16.0 L162.0 18.0 L141.5 18.0 L141.0 17.5ZM323.2 5.8 L321.0 9.5 L320.0 12.8 L320.0 19.0 L321.2 22.8 L325.2 27.8 L327.8 29.5 L333.5 31.0 L355.0 31.2 L356.8 32.2 L357.0 34.2 L355.0 36.0 L320.5 35.8 L320.0 36.2 L320.0 48.5 L320.5 49.0 L360.2 48.8 L366.0 46.8 L370.5 42.8 L371.8 40.8 L372.8 37.8 L372.8 29.5 L370.5 24.5 L367.2 21.0 L363.8 19.0 L359.5 18.0 L337.2 18.0 L336.0 16.5 L336.0 15.2 L336.8 14.0 L338.0 13.5 L372.8 13.5 L373.2 12.5 L373.2 1.2 L372.8 0.0 L332.8 0.0 L332.0 0.8 L329.8 1.2 L326.5 3.0Z";
const MARK_C = [15.5, 56.25, 97], MARK_R = 15.5;
function blob(a, b, r, waist){
  const dx = b[0]-a[0], dy = b[1]-a[1], d = Math.hypot(dx, dy), ux = dx/d, uy = dy/d, nx = -uy, ny = ux, th = 0.95;
  const p = (c, s, sg) => [c[0] + r*(Math.cos(th)*ux*s - Math.sin(th)*nx*sg), c[1] + r*(Math.cos(th)*uy*s - Math.sin(th)*ny*sg)];
  const a1 = p(a, 1, 1), a2 = p(a, 1, -1), b1 = p(b, -1, 1), b2 = p(b, -1, -1), mx = (a[0]+b[0])/2, my = (a[1]+b[1])/2, w = waist/2;
  const f = v => v.toFixed(2);
  return `M${f(a1[0])} ${f(a1[1])}Q${f(mx - nx*w)} ${f(my - ny*w)} ${f(b1[0])} ${f(b1[1])}L${f(b2[0])} ${f(b2[1])}Q${f(mx + nx*w)} ${f(my + ny*w)} ${f(a2[0])} ${f(a2[1])}Z`;
}
function circ(c, r){ return `M${c[0]-r} ${c[1]}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`; }
function markPath(){
  const C = MARK_C, r = MARK_R, pts = []; for(const y of C) for(const x of C) pts.push([x, y]);
  let d = pts.map(p => circ(p, r)).join('');
  d += blob([C[1], C[0]], [C[0], C[1]], r, r*1.25) + blob([C[1], C[1]], [C[2], C[2]], r, r*1.25) + blob([C[0], C[2]], [C[1], C[2]], r, r*1.35);
  return d;
}
/* sigla Bags to Door într-o singură culoare (pentru tipar), în coordonate 520 × 112 */
const LOGO = {w:520, h:112, mark:markPath(), word:WORD};
const MARK_COLORS = ['#28a8e0','#28a8e0','#ef4137','#28a8e0','#faaf42','#ef4137','#ef4137','#ef4137','#faaf42'];
function logoColorSvg(){ // pentru afișare (antet, administrare)
  const C = MARK_C, r = MARK_R, pts = []; for(const y of C) for(const x of C) pts.push([x, y]);
  let s = pts.map((p, i) => `<path d="${circ(p, r)}" fill="${MARK_COLORS[i]}"/>`).join('');
  s += `<path d="${blob([C[1], C[0]], [C[0], C[1]], r, r*1.25)}" fill="#28a8e0"/><path d="${blob([C[1], C[1]], [C[2], C[2]], r, r*1.25)}" fill="#faaf42"/><path d="${blob([C[0], C[2]], [C[1], C[2]], r, r*1.35)}" fill="#ef4137"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 112">${s}<path d="${WORD}" fill="#141416" fill-rule="evenodd"/></svg>`;
}
/* simbolul de identificare a materialului (triunghi cu săgeți) și omulețul cu coșul de gunoi */
function ricSvg(x, y, h, num, code, col, font){
  const s = h/100, T = (px, py) => `${(x + px*s).toFixed(2)} ${(y + py*s).toFixed(2)}`;
  const tri = `M${T(50,6)}L${T(90,72)}L${T(10,72)}Z`;
  let o = `<path d="${tri}" fill="none" stroke="${col}" stroke-width="${(7*s).toFixed(2)}" stroke-linejoin="round"/>`;
  for(const [ax, ay, rot] of [[30,39,-120],[70,39,0],[50,72,120]]) o += `<path d="M${T(ax-9,ay-6)}L${T(ax+9,ay)}L${T(ax-9,ay+6)}Z" fill="${col}" transform="rotate(${rot+60} ${x+ax*s} ${y+ay*s})"/>`;
  o += `<text x="${(x+50*s).toFixed(2)}" y="${(y+58*s).toFixed(2)}" font-size="${(30*s).toFixed(2)}" font-family="${font}" font-weight="800" text-anchor="middle" fill="${col}">${num}</text>`;
  o += `<text x="${(x+50*s).toFixed(2)}" y="${(y+97*s).toFixed(2)}" font-size="${(22*s).toFixed(2)}" font-family="${font}" font-weight="800" text-anchor="middle" fill="${col}">${code}</text>`;
  return o;
}
function binSvg(x, y, h, col){
  const s = h/100, T = (px, py) => `${(x + px*s).toFixed(2)} ${(y + py*s).toFixed(2)}`;
  return `<path d="M${T(52,40)}L${T(96,40)}L${T(90,100)}L${T(58,100)}Z M${T(48,32)}L${T(100,32)}L${T(100,38)}L${T(48,38)}Z" fill="${col}"/>
    <path d="${circ([x+22*s, y+10*s], 9*s)}" fill="${col}"/>
    <path d="M${T(20,22)}L${T(30,22)}L${T(34,58)}L${T(42,100)}L${T(34,100)}L${T(24,64)}L${T(16,100)}L${T(8,100)}L${T(16,58)}Z M${T(28,26)}L${T(52,18)}L${T(54,24)}L${T(32,34)}Z" fill="${col}"/>
    <path d="M${T(56,10)}L${T(66,10)}L${T(66,22)}L${T(56,22)}Z" fill="${col}"/>`;
}
/* șabloane implicite; unitățile: x, y, h, size sunt fracții din înălțimea chenarului; ancora l = de la stânga, r = de la dreapta */
const DEF = {
  btd:{name:'Chenar Bags to Door', ratio:0.15, hMin:34, hMax:82, side:0.035, sideMin:8, bottom:0.025, bottomMin:8, radius:0.16, stroke:0.035, frame:1, fontMin:1.6,
    items:[
      {t:'logo', a:'l', x:0.17, y:0.16, h:0.33},
      {t:'text', a:'l', x:0.17, y:0.57, size:0.112, lh:1.3, font:'Montserrat', weight:800, lines:['www.bagstodoor.ro','www.electricsrl.ro']},
      {t:'line', a:'l', x:1.9, y:0.17, h:0.66},
      {t:'legal', a:'l', x:2.04, r:1.5, y:0.13, h:0.74, size:0.092, lh:1.25, font:'Montserrat', weight:600, align:'c'},
      {t:'line', a:'r', x:1.36, y:0.17, h:0.66},
      {t:'ric', a:'r', x:1.22, y:0.18, h:0.62},
      {t:'bin', a:'r', x:0.6, y:0.24, h:0.5}
    ]},
  legal:{name:'Banda legală', ratio:0.1, hMin:22, hMax:46, side:0.035, sideMin:8, bottom:0.025, bottomMin:8, radius:0.1, stroke:0.03, frame:0, fontMin:1.6,
    items:[
      {t:'ric', a:'l', x:0.1, y:0.14, h:0.7},
      {t:'legal', a:'l', x:0.95, r:0.95, y:0.1, h:0.8, size:0.13, lh:1.25, font:'Montserrat', weight:600, align:'c'},
      {t:'bin', a:'r', x:0.68, y:0.2, h:0.58}
    ]}
};
let measCtx = null;
function measure(txt, size, font, weight){
  if(!measCtx) measCtx = document.createElement('canvas').getContext('2d');
  measCtx.font = `${weight} ${size*10}px "${font}"`; return measCtx.measureText(txt).width/10;
}
function wrap(text, maxW, size, font, weight){
  const words = String(text).split(/\s+/).filter(Boolean), lines = []; let cur = '';
  for(const w of words){ const t = cur ? cur + ' ' + w : w; if(measure(t, size, font, weight) <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; } }
  if(cur) lines.push(cur); return lines;
}
const xe = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* dimensiunile chenarului pentru un ambalaj de lățime W și înălțime H (mm) */
function frameFor(tpl, W, H){
  const side = Math.max(tpl.sideMin, W*tpl.side), w = W - 2*side, h = Math.max(tpl.hMin, Math.min(tpl.hMax, W*tpl.ratio)), bottom = Math.max(tpl.bottomMin, H*tpl.bottom);
  return {x:side, y:H - bottom - h, w, h};
}
/* SVG-ul chenarului în mm (0..w, 0..h). data: {legal, ric:{num,code}|null, ink:'#000'} */
function svg(tpl, w, h, data){
  const col = data.ink || '#000', parts = []; let warn = '';
  parts.push(`<rect x="0" y="0" width="${w.toFixed(2)}" height="${h.toFixed(2)}" fill="none" stroke="none"/>`);   // păstrează poziția exactă la import
  if(tpl.frame) parts.push(`<rect x="${(tpl.stroke*h/2).toFixed(2)}" y="${(tpl.stroke*h/2).toFixed(2)}" width="${(w - tpl.stroke*h).toFixed(2)}" height="${(h - tpl.stroke*h).toFixed(2)}" rx="${(tpl.radius*h).toFixed(2)}" fill="none" stroke="${col}" stroke-width="${(tpl.stroke*h).toFixed(2)}"/>`);
  const X = it => it.a === 'r' ? w - it.x*h : it.x*h;
  for(const it of tpl.items){
    const x = X(it), y = it.y*h;
    if(it.t === 'logo' && data.logo !== false){ const sc = it.h*h/LOGO.h; parts.push(`<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${sc.toFixed(5)})"><path d="${LOGO.mark}" fill="${col}"/><path d="${LOGO.word}" fill="${col}" fill-rule="evenodd"/></g>`); }
    else if(it.t === 'text'){ const fs = it.size*h; (it.lines || []).forEach((t, i) => { if(t) parts.push(`<text x="${x.toFixed(2)}" y="${(y + fs*(0.82 + i*it.lh)).toFixed(2)}" font-size="${fs.toFixed(2)}" font-family="${it.font}" font-weight="${it.weight}" fill="${col}">${xe(t)}</text>`); }); }
    else if(it.t === 'line') parts.push(`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${Math.max(0.3, tpl.stroke*h*0.6).toFixed(2)}" height="${(it.h*h).toFixed(2)}" fill="${col}"/>`);
    else if(it.t === 'legal' && data.legal){
      const right = it.r != null ? w - it.r*h : w - 0.1*h, maxW = right - x, maxH = it.h*h;
      let fs = it.size*h, lines;
      for(;;){ lines = wrap(data.legal, maxW*0.95, fs, it.font, it.weight); if(lines.length*fs*it.lh <= maxH || fs <= (tpl.fontMin || 1.6)) break; fs *= 0.94; }
      if(lines.length*fs*it.lh > maxH*1.02) warn = 'Textul legal nu încape; mărește chenarul din administrare.';
      const y0 = y + (maxH - lines.length*fs*it.lh)/2;
      // centrarea o calculăm noi (nu prin text-anchor), ca poziția să fie exactă și la import și la tipar
      lines.forEach((t, i) => { const lx = it.align === 'c' ? (x + right)/2 - measure(t, fs, it.font, it.weight)/2 : x; parts.push(`<text x="${lx.toFixed(2)}" y="${(y0 + fs*(0.82 + i*it.lh)).toFixed(2)}" font-size="${fs.toFixed(2)}" font-family="${it.font}" font-weight="${it.weight}" fill="${col}">${xe(t)}</text>`); });
    }
    else if(it.t === 'ric' && data.ric) parts.push(ricSvg(x, y, it.h*h, data.ric.num, data.ric.code, col, 'Montserrat'));
    else if(it.t === 'bin' && data.bin !== false) parts.push(binSvg(x, y, it.h*h, col));
  }
  return {svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w.toFixed(2)} ${h.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}">${parts.join('')}</svg>`, warn};
}
const api = {DEF, LOGO, svg, frameFor, logoColorSvg, merge(t){ const o = JSON.parse(JSON.stringify(DEF)); if(t) for(const k of Object.keys(t)) if(o[k] && t[k]) o[k] = Object.assign(o[k], t[k]); return o; }};
if(typeof window !== 'undefined') window.ELDCartus = api;
})();
const CARTUS = window.ELDCartus;
