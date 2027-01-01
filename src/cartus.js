/* ===================== CHENARUL BAGS TO DOOR și BANDA LEGALĂ =====================
   Șablon editabil din administrare (Chenar). Se redimensionează automat după lățimea ambalajului.
   Fișier comun: folosit de designer și de pagina de administrare. */
(function(){
/* sigla Bags to Door: cea oficială, de pe bagstodoor.ro (marcă a Electric SRL), în coordonatele ei (1316,48 × 284,32) */
const BTD_MARK = ["M626.08,896.51a38.68,38.68,0,1,0-38.68,38.68,38.72,38.72,0,0,0,38.68-38.68", "M626.08,1000a38.68,38.68,0,1,0-38.68,38.67A38.72,38.72,0,0,0,626.08,1000", "M626.08,1103.49a38.72,38.72,0,0,0-38.68-38.68A64.8,64.8,0,0,1,522.59,1000a38.68,38.68,0,1,0-38.67,38.67,64.82,64.82,0,0,1,64.81,64.82,38.68,38.68,0,0,0,77.35,0", "M419.11,1000a64.8,64.8,0,0,1,64.81-64.81,38.68,38.68,0,1,0-38.68-38.67,64.82,64.82,0,0,1-64.81,64.81A38.67,38.67,0,1,0,419.11,1000", "M419.11,896.52a38.68,38.68,0,1,0-38.68,38.67,38.72,38.72,0,0,0,38.68-38.67", "M341.76,1103.48a38.67,38.67,0,0,0,66,27.35,34.54,34.54,0,0,1,48.79,0,38.68,38.68,0,1,0,0-54.69,34.51,34.51,0,0,1-48.79,0,38.67,38.67,0,0,0-66,27.34"];
const BTD_WORD = "M658.73,858.79H767.56a30.85,30.85,0,0,1,31,31,36.39,36.39,0,0,1-2.13,13,33.66,33.66,0,0,1-5.22,9.38,28,28,0,0,1-6.37,5.920,19.45,19.45,0,0,1-5.39,2.66,18.48,18.480,0,0,1,5.39,2.74,28.69,28.69,0,0,1,6.29,6,37.44,37.44,0,0,1,5.22,9.38,34.66,34.66,0,0,1,2.21,12.83,30.81,30.81,0,0,1-18.94,28.58,31.1,31.1,0,0,1-12.21,2.39H658.73Zm41.94,45h48.66a8.5,8.5,0,0,0,5.31-1.5,4.78,4.78,0,0,0,2-4,5.690,5.690,0,0,0-1.51-4.07,5.19,5.19,0,0,0-4-1.6H700.67Zm0,45H751.1a5.19,5.19,0,0,0,5.49-5.49,5.12,5.12,0,0,0-1.86-4.07,8.090,8.090,0,0,0-5.4-1.59H700.67ZM974.89,982.67H927.64L919,964.26H861.45l-9.2,18.410H805.36l61.23-123.88h47.07Zm-96.8-52.21H901.8L889.94,906ZM1128.46,903.74v78.93h-78.75q-17.51,0-30.08-5A57.48,57.48,0,0,1,998.93,964,53.32,53.32,0,0,1,987,944.18a73.36,73.36,0,0,1-3.8-23.63A64.67,64.67,0,0,1,987.25,898a57.83,57.830,0,0,1,12.3-19.82,60.28,60.28,0,0,1,20.7-14.07q12.48-5.31,29.29-5.31h78.92v33.8H1060a49,49,0,0,0-13.36,1.77,32.66,32.66,0,0,0-11,5.31,25.73,25.73,0,0,0-7.44,8.85,26.34,26.34,0,0,0-2.74,12.21,25.36,25.36,0,0,0,2.74,11.94,26.11,26.11,0,0,0,7.44,8.77,34,34,0,0,0,11,5.39,46.79,46.79,0,0,0,13.36,1.86h26.37V937.54h-27.79v-33.8ZM1154,948.86h88.65a5.36,5.36,0,0,0,3.63-1.5,5.08,5.08,0,0,0,1.68-4,5.7,5.7,0,0,0-1.5-4.07,5.24,5.24,0,0,0-4-1.59h-46.89a50.41,50.41,0,0,1-15.31-2.39,40,40,0,0,1-13.44-7.26,36.26,36.26,0,0,1-9.56-12.21,38.46,38.46,0,0,1-3.63-17.25,42.44,42.44,0,0,1,2.74-15.31,38.49,38.49,0,0,1,7.88-12.65,36.94,36.94,0,0,1,12.47-8.67,41.74,41.74,0,0,1,16.73-3.19h96.44v33.8H1201a5.18,5.18,0,0,0-4,1.6,5.65,5.65,0,0,0-1.51,4.07,5.08,5.08,0,0,0,1.68,4,5.36,5.36,0,0,0,3.630,1.5H1250a41.57,41.57,0,0,1,16.73,3.19,36.94,36.94,0,0,1,12.47,8.67,38.28,38.28,0,0,1,7.88,12.74,43.16,43.16,0,0,1,2.74,15.4,38.49,38.49,0,0,1-3.63,17.25,35.53,35.53,0,0,1-9.55,12.12,41.17,41.17,0,0,1-13.45,7.17,50.41,50.41,0,0,1-15.31,2.39h-94ZM747.13,1138.44H697.52v-83.3H658.73v-42.08H786.08v42.08h-39Zm-38.79-10.82h28v-83.31h39v-20.43H669.55v20.43h38.79ZM879.84,1138.44H852c-11.44,0-21.48-1.7-29.840-5a58.9,58.9,0,0,1-21.06-13.9,55.060,55.060,0,0,1-12.24-20.32,73.47,73.470,0,0,1-3.8-23.59,65.78,65.78,0,0,1,4.09-22.73,59.25,59.25,0,0,1,12.51-20.17,61.45,61.45,0,0,1,21-14.28c8.33-3.55,18.15-5.34,29.2-5.34H880c11,0,20.87,1.79,29.21,5.33a61.76,61.76,0,0,1,21,14.29,59.31,59.31,0,0,1,12.51,20.17,65.63,65.63,0,0,1,4.09,22.73,73.25,73.25,0,0,1-3.8,23.59,55,55,0,0,1-12.25,20.32,58.9,58.9,0,0,1-21,13.9c-8.36,3.35-18.4,5-29.85,5m-28-114.56c-9.59,0-18,1.51-25,4.48a50.73,50.73,0,0,0-17.32,11.73,48.590,48.590,0,0,0-10.24,16.5,55,55,0,0,0-3.43,19,62.69,62.69,0,0,0,3.23,20.12A44.110,44.110,0,0,0,809,1112a48,48,0,0,0,17.24,11.3c7.060,2.84,15.74,4.28,25.8,4.28h27.82c10.06,0,18.75-1.44,25.81-4.28a48,48,0,0,0,17.24-11.3,44.41,44.41,0,0,0,9.85-16.34,62.78,62.78,0,0,0,3.23-20.12,55,55,0,0,0-3.43-19,48.4,48.4,0,0,0-10.24-16.5A50.83,50.83,0,0,0,905,1028.36c-7-3-15.39-4.48-25-4.48ZM870.35,1107H860.21a44,44,0,0,1-13.62-2.070,35.44,35.44,0,0,1-11.37-6,29,29,0,0,1-7.94-9.94,29.82,29.82,0,0,1-2.93-13.27,29.39,29.39,0,0,1,10.82-23.42,33.68,33.68,0,0,1,11.49-6.06,45.9,45.9,0,0,1,13.55-2h10.14a50.710,50.710,0,0,1,13.83,1.85,34.84,34.84,0,0,1,11.89,5.82,29.14,29.14,0,0,1,11.45,23.77,28.88,28.88,0,0,1-3.16,13.56,30,30,0,0,1-8.28,9.88,36.11,36.11,0,0,1-11.84,5.89,48.77,48.77,0,0,1-13.890,1.94m-10.14-51.88a35,35,0,0,0-10.35,1.48,23.12,23.12,0,0,0-7.83,4.08,18.75,18.75,0,0,0-5,6.39,19.45,19.45,0,0,0-1.82,8.66,19.13,19.13,0,0,0,1.81,8.49,18,18,0,0,0,5,6.27,24.650,24.650,0,0,0,7.93,4.14,33.07,33.07,0,0,0,10.29,1.54h10.14a38.18,38.18,0,0,0,10.82-1.49,25.41,25.41,0,0,0,8.31-4.09,19,19,0,0,0,5.29-6.33,17.89,17.89,0,0,0,1.92-8.53,19.07,19.07,0,0,0-1.93-8.81,18.690,18.690,0,0,0-5.29-6.38,24.1,24.1,0,0,0-8.23-4,40.25,40.25,0,0,0-10.89-1.43ZM984.91,1013.81h80q16.8,0,29.28,5.31a60.33,60.33,0,0,1,20.71,14.070,58,58,0,0,1,12.3,19.82,64.9,64.9,0,0,1,4.07,22.56,73.09,73.09,0,0,1-3.81,23.63,53.38,53.38,0,0,1-11.94,19.82,57.61,57.61,0,0,1-20.71,13.62q-12.55,5-30.08,5H984.91Zm41.94,90.07h26.9a45.74,45.74,0,0,0,15.22-2.3,32.64,32.64,0,0,0,10.88-6.1,25.14,25.14,0,0,0,6.55-8.85,26.42,26.42,0,0,0,2.21-10.7,28.54,28.54,0,0,0-1.95-10.36,24.64,24.64,0,0,0-6.1-9,30.17,30.17,0,0,0-10.8-6.37,47.5,47.5,0,0,0-16-2.39h-26.9ZM1248.05,1137.68H1218q-17.52,0-30.08-5a57.61,57.61,0,0,1-20.71-13.62,53.21,53.21,0,0,1-11.94-19.83,73,73,0,0,1-3.81-23.62,64.9,64.9,0,0,1,4.07-22.56,57.83,57.83,0,0,1,12.3-19.82,60.42,60.42,0,0,1,20.71-14.07q12.46-5.31,29.28-5.31h30.44q16.82,0,29.29,5.31a60.47,60.47,0,0,1,20.7,14.07,58,58,0,0,1,12.3,19.82,64.9,64.9,0,0,1,4.07,22.56,73,73,0,0,1-3.81,23.62,53.34,53.34,0,0,1-11.94,19.83,57.650,57.650,0,0,1-20.7,13.62q-12.57,5-30.09,5m-54.15-61.93a26.22,26.22,0,0,0,2.57,11.77,25.41,25.41,0,0,0,7,8.76,32.62,32.62,0,0,0,10.44,5.48,41.61,41.61,0,0,0,12.91,2h11a46.84,46.84,0,0,0,13.36-1.86,33.11,33.11,0,0,0,10.88-5.4,26.27,26.27,0,0,0,7.34-8.76,25.27,25.27,0,0,0,2.75-11.94,25.74,25.74,0,0,0-10.090-21.06,31.84,31.84,0,0,0-10.88-5.31,49.06,49.06,0,0,0-13.36-1.77h-11a43.46,43.46,0,0,0-12.91,1.86,30.43,30.43,0,0,0-10.44,5.49,26.28,26.28,0,0,0-7,8.84,26.67,26.67,0,0,0-2.57,12M1434,1137.68H1404q-17.52,0-30.08-5a57.61,57.61,0,0,1-20.71-13.62,53.21,53.21,0,0,1-11.94-19.83,73,73,0,0,1-3.81-23.62,64.9,64.9,0,0,1,4.07-22.56,58.13,58.13,0,0,1,12.3-19.82,60.42,60.42,0,0,1,20.71-14.07q12.46-5.31,29.28-5.31h30.44q16.82,0,29.29,5.31a60.47,60.47,0,0,1,20.7,14.07,57.83,57.83,0,0,1,12.3,19.82,64.9,64.9,0,0,1,4.07,22.56,73.29,73.29,0,0,1-3.8,23.62,53.36,53.36,0,0,1-12,19.83,57.65,57.65,0,0,1-20.7,13.62q-12.57,5-30.09,5m-54.15-61.93a26.36,26.36,0,0,0,2.57,11.77,25.41,25.41,0,0,0,7,8.76,32.62,32.62,0,0,0,10.44,5.48,41.67,41.67,0,0,0,12.92,2h11a46.84,46.84,0,0,0,13.36-1.86,32.91,32.91,0,0,0,10.88-5.4,26.420,26.420,0,0,0,7.35-8.76,25.27,25.27,0,0,0,2.74-11.94,25.66,25.66,0,0,0-10.090-21.06,31.66,31.66,0,0,0-10.88-5.31,49.06,49.06,0,0,0-13.36-1.77h-11a43.53,43.53,0,0,0-12.92,1.86,30.43,30.43,0,0,0-10.44,5.49,26.28,26.28,0,0,0-7,8.84,26.81,26.81,0,0,0-2.57,12M1522,1013.81h96.45a41.55,41.55,0,0,1,16.72,3.19,37.08,37.08,0,0,1,12.48,8.67,38.47,38.47,0,0,1,7.87,12.65,42.44,42.44,0,0,1,2.74,15.31,40.21,40.21,0,0,1-3,16,35,35,0,0,1-8.06,11.77,38.83,38.83,0,0,1-11.68,7.61,46.44,46.44,0,0,1-13.71,3.54l36.27,45.13h-43.17l-36.1-45H1564.1v45H1522Zm41.94,45H1611a5.36,5.36,0,0,0,3.63-1.5,5.08,5.08,0,0,0,1.68-4,5.68,5.68,0,0,0-1.5-4.07,5.210,5.210,0,0,0-4-1.6h-46.9Z";
const BTD_COLORS = ["#ef4137", "#ef4137", "#faaf42", "#28a8e0", "#28a8e0", "#ef4137"];
function circ(c, r){ return `M${c[0]-r} ${c[1]}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`; }
/* sigla într-o singură culoare (pentru tipar) */
const LOGO = {w:1316.48, h:284.32, tx:-341.76, ty:-857.84, mark:BTD_MARK.join(''), word:BTD_WORD};
function logoColorSvg(){ // pentru afișare (antet, administrare): culorile originale
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1316.48 284.32"><g transform="translate(-341.76 -857.84)">${BTD_MARK.map((d, i) => `<path fill="${BTD_COLORS[i]}" d="${d}"/>`).join('')}<path fill="#141416" fill-rule="evenodd" d="${BTD_WORD}"/></g></svg>`;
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
    if(it.t === 'logo' && data.logo !== false){ const sc = it.h*h/LOGO.h; parts.push(`<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${sc.toFixed(5)}) translate(${LOGO.tx} ${LOGO.ty})"><path d="${LOGO.mark}" fill="${col}"/><path d="${LOGO.word}" fill="${col}" fill-rule="evenodd"/></g>`); }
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
