/* ===================== DESENUL AMBALAJULUI =====================
   Sacoșele și sacii folosesc randările de pe bagstodoor.ro: conturul real (netezit, ca tăietura să fie curată),
   umbrele din randarea albă și reflexiile din randarea neagră a aceleiași scene. Tot ce e în plus (tivul și
   șnurul sacului menajer, clapeta plicului) se desenează aici, în mm, ca să arate la fel la orice dimensiune. */
const f2 = n => +(+n).toFixed(2);
function rrect(x, y, w, h, r){ r = Math.min(r, w/2, h/2); return `M${f2(x+r)} ${f2(y)}H${f2(x+w-r)}Q${f2(x+w)} ${f2(y)} ${f2(x+w)} ${f2(y+r)}V${f2(y+h-r)}Q${f2(x+w)} ${f2(y+h)} ${f2(x+w-r)} ${f2(y+h)}H${f2(x+r)}Q${f2(x)} ${f2(y+h)} ${f2(x)} ${f2(y+h-r)}V${f2(y+r)}Q${f2(x)} ${f2(y)} ${f2(x+r)} ${f2(y)}Z`; }
/* decupajul pentru șnur, în mijlocul gurii sacului (pe ambele fețe): o semi-elipsă */
function notchGeo(g){ const nw = clamp(g.W*0.18, 70, 150), nd = Math.max(16, g.hem*0.85); return {cx:g.W/2, nw, nd}; }
function menajerPath(g){
  const W = g.W, H = g.H, r = 2;
  if(!g.snur) return rrect(0, 0, W, H, r);
  const {cx, nw, nd} = notchGeo(g), a = nw/2, K = 0.5523;
  return `M${r} 0H${f2(cx - a)}C${f2(cx - a)} ${f2(nd*K)} ${f2(cx - a*K)} ${f2(nd)} ${f2(cx)} ${f2(nd)}C${f2(cx + a*K)} ${f2(nd)} ${f2(cx + a)} ${f2(nd*K)} ${f2(cx + a)} 0H${f2(W - r)}Q${W} 0 ${W} ${r}V${f2(H - r)}Q${W} ${H} ${f2(W - r)} ${H}H${r}Q0 ${H} 0 ${f2(H - r)}V${r}Q0 0 ${r} 0Z`;
}
function bagShape(k, W, H, G, g){
  const R = RGEO[RKEY[k]];
  if((k === 'maieu' || k === 'banana' || k === 'sac') && R && R.poly && R.poly.length)
    return {path:polyPath(R.poly[0], W, H), holes:k === 'banana' ? R.poly.slice(1, 2).map(p => polyPath(p, W, H)) : []};
  if(k === 'menajer') return {path:menajerPath(Object.assign({W, H}, g)), holes:[]};
  return {path:rrect(0, 0, W, H, k === 'plic' ? 1.5 : 2), holes:[]};
}
/* culoarea șnurului: alb pe folii colorate sau închise, roșu pe folii deschise */
function tapeColor(filmHex){ return lab(hexRgb(filmHex))[0] > 82 ? '#d62828' : '#ffffff'; }

/* efectele desenate peste randare, ca markup SVG în mm:
   mul = multiply (umbre, suduri), scr = screen (lumini), top = deasupra, fără decupare (șnurul din decupaj),
   notes = intrările legendei de sub desen (sudură, pliul clapetei etc.); pe ambalaj nu scriem nimic */
function bagFx(g, filmHex, side, id){
  const W = g.W, H = g.H, k = g.kind, full = (g.outline || g.path) + ' ' + g.holes.join(' '), dark = lab(hexRgb(filmHex))[0] < 45;
  const defs = `<defs><filter id="${id}b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="0.8"/></filter><clipPath id="${id}c"><path d="${full}" clip-rule="evenodd"/></clipPath>
    <pattern id="${id}rv" width="2" height="20" patternUnits="userSpaceOnUse"><rect width=".8" height="20" fill="#000" fill-opacity="${dark ? .6 : .3}"/></pattern>
    <pattern id="${id}rh" width="20" height="2" patternUnits="userSpaceOnUse"><rect width="20" height=".8" fill="#000" fill-opacity="${dark ? .6 : .3}"/></pattern></defs>`;
  const ln = (x1, y1, x2, y2, w, op, c = '#000') => `<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}" stroke="${c}" stroke-opacity="${op}" stroke-width="${w}" filter="url(#${id}b)"/>`;
  /* sudura: o bandă îngustă, puțin mai închisă, cu striații fine (ca la presa de sudură) și o muchie lucioasă */
  const edge = (x1, y1, x2, y2) => `<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}" stroke="#000" stroke-opacity="${dark ? .55 : .32}" stroke-width=".6"/>`;
  const weldH = (x, y, w, h) => `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}" fill="#000" fill-opacity="${dark ? .16 : .08}"/><rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}" fill="url(#${id}rv)"/>` + edge(x, y, x + w, y) + edge(x, y + h, x + w, y + h);
  const weldV = (x, y, w, h) => `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}" fill="#000" fill-opacity="${dark ? .16 : .08}"/><rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}" fill="url(#${id}rh)"/>` + edge(x, y, x, y + h) + edge(x + w, y, x + w, y + h);
  const shine = (x1, y1, x2, y2) => ln(x1, y1, x2, y2, .9, dark ? .35 : .55, '#fff');
  let m = '', s = '', t = ''; const notes = [];
  if(k === 'menajer' || k === 'sac'){
    const wy = H - 12, wh = 5;                                                                   // sudura de fund, cu „fusta” de sub ea
    m += weldH(0, wy, W, wh) + `<rect x="0" y="${f2(wy + wh)}" width="${W}" height="${f2(H - wy - wh)}" fill="#000" fill-opacity=".03"/>`; s += shine(0, wy - .8, W, wy - .8);
    notes.push({k:'sudura', t:'Sudură de fund'});
    if(k === 'menajer' && g.snur){
      const hm = g.hem, tc = tapeColor(filmHex), tw = clamp(W*0.016, 7, 12), ty = hm*0.42, {cx, nw, nd} = notchGeo(g);
      m += `<rect x="0" y="0" width="${W}" height="${f2(hm)}" fill="#000" fill-opacity=".05"/>` + weldH(0, hm - 1.5, W, 3);   // tivul (folie dublă) și sudura lui
      m += `<rect x="0" y="${f2(ty - tw/2)}" width="${W}" height="${f2(tw)}" fill="${tc}" fill-opacity=".14"/>`;              // șnurul se vede ușor prin folie
      s += shine(0, hm + 2, W, hm + 2);
      notes.push({k:'sudura', t:'Sudura tivului'}, {k:'decupaj', t:'Decupaj pentru șnur'});
      const x1 = cx - nw/2 - 2, x2 = cx + nw/2 + 2, sag = nd*0.28;
      const strand = (dy, op, c) => `<path d="M${f2(x1)} ${f2(ty + dy)}Q${f2(cx)} ${f2(ty + dy + sag)} ${f2(x2)} ${f2(ty + dy)}" fill="none" stroke="${c}" stroke-opacity="${op}" stroke-width="${f2(tw)}" stroke-linecap="butt"/>`;
      t += `<g>${strand(1.6, .28, '#000')}${strand(3, 1, tc)}${strand(3, .85, tc).replace(/stroke-width="[^"]+"/, `stroke-width="${f2(tw*0.92)}"`)}${strand(-0.8, .25, '#000')}${strand(0, 1, tc)}
        <path d="M${f2(x1)} ${f2(ty - tw*0.18)}Q${f2(cx)} ${f2(ty - tw*0.18 + sag)} ${f2(x2)} ${f2(ty - tw*0.18)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="${f2(tw*0.16)}"/></g>`;
    }
  } else if(k === 'plic'){
    const ww = 5;                                                                                // sudurile laterale
    m += weldV(0, 0, ww, H) + weldV(W - ww, 0, ww, H); s += shine(ww + .8, 0, ww + .8, H) + shine(W - ww - .8, 0, W - ww - .8, H);
    m += ln(0, H - .6, W, H - .6, 1.2, .18);                                                       // fundul: pliu, nu sudură
    notes.push({k:'pliu', t:`Pliul clapetei (${g.flap} mm)`}, {k:'banda', t:`Bandă adezivă ${g.tape.w} mm`}, {k:'inchis', t:'Marginea clapetei închise'}, {k:'sudura', t:`Suduri laterale ${ww} mm`});
    if(side === 'b') m += `<rect x="0" y="0" width="${W}" height="${f2(g.flap)}" fill="#000" fill-opacity=".035"/>`;
  } else if(k === 'maieu'){
    const wy = H - 9; m += weldH(0, wy, W, 4); s += shine(0, wy - .8, W, wy - .8);
    notes.push({k:'sudura', t:'Sudură de fund'});
  }
  return {defs, mul:m, scr:s, top:t, notes};
}
/* clapeta plicului, deschisă deasupra corpului: pe față se vede exteriorul (stratul exterior),
   pe verso interiorul (stratul interior al foliei coextrudate), cu banda adezivă și folia ei de protecție */
function flapSvg(g, F, side, id){
  const W = g.W, f = g.flap, tp = g.tape, ww = 5, inner = side === 'b', filmHex = filmRender(F);
  const col = inner ? (F.coex ? F.inHex : shade(filmHex, -0.1)) : filmHex;
  let h = `<defs><linearGradient id="${id}fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".8" stop-color="#000" stop-opacity=".0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>
    <linearGradient id="${id}lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f6f3"/><stop offset=".5" stop-color="#e6e6e2"/><stop offset="1" stop-color="#d4d4cf"/></linearGradient>
    <pattern id="${id}fr" width="20" height="2" patternUnits="userSpaceOnUse"><rect width="20" height=".8" fill="#000" fill-opacity=".3"/></pattern></defs>`;
  h += `<rect x="0" y="${-f}" width="${W}" height="${f}" rx="1.5" fill="${col}"/><rect x="0" y="${-f}" width="${W}" height="${f}" fill="url(#${id}fg)"/>`;
  h += `<rect x="0" y="${-f}" width="${ww}" height="${f}" fill="url(#${id}fr)"/><rect x="${W - ww}" y="${-f}" width="${ww}" height="${f}" fill="url(#${id}fr)"/>`;
  if(inner){
    const y = -f + tp.off;
    h += `<rect x="6" y="${f2(y)}" width="${f2(W - 12)}" height="${tp.w}" rx="1" fill="url(#${id}lg)"/><rect x="6" y="${f2(y)}" width="${f2(W - 12)}" height="${tp.w}" rx="1" fill="none" stroke="#000" stroke-opacity=".15" stroke-width=".5"/>`;
  }
  return h;
}

/* aceleași efecte ca imagini, pentru randările pe canvas (previzualizare, miniaturi) */
const FXIMG = {};
function fxImage(g, film, side, which, wpx, hpx){
  const key = [g.kind, g.W, g.H, g.G, g.snur ? 1 : 0, film, side, which, Math.round(wpx)].join('|');
  if(FXIMG[key]) return FXIMG[key];
  const fx = bagFx(g, film, side, 'x'), body = which === 'mul' ? fx.mul : which === 'scr' ? fx.scr : fx.top;
  if(!body){ FXIMG[key] = Promise.resolve(null); return FXIMG[key]; }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(wpx)}" height="${Math.round(hpx)}" viewBox="0 0 ${g.W} ${g.H}" preserveAspectRatio="none" overflow="visible">${fx.defs}${which === 'top' ? body : `<g clip-path="url(#xc)">${body}</g>`}</svg>`;
  const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  FXIMG[key] = new Promise(r => { im.onload = () => r(im); im.onerror = () => r(null); });
  return FXIMG[key];
}
