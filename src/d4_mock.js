
/* ===================== RANDĂRI REALISTE =====================
   Pornim de la randările produselor de pe bagstodoor.ro (fără imprimare): din ele am păstrat conturul,
   cutele (umbre) și luciul (lumini). Le întindem pe dimensiunea aleasă, colorăm folia, punem grafica
   clientului dedesubt și aplicăm peste ea umbrele și luminile, ca să pară imprimată pe folie. */
const RIM = {};
function rimg(key){
  if(!RIM[key]){ const im = new Image(); im.decoding = 'async'; im.src = IMG[key] || ''; RIM[key] = im; }
  return RIM[key];
}
function rready(keys){
  return Promise.all(keys.map(k => { const im = rimg(k); return (im.complete && im.naturalWidth) ? 0 : new Promise(r => { im.onload = im.onerror = r; setTimeout(r, 4000); }); }));
}
function cnv(w, h){ const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
/* grafica unei fețe, desenată la s px/mm (din JSON-ul obiectelor Fabric) */
function designImg(objs, W, H, s, y0 = 0){
  return new Promise(res => {
    if(!objs || !objs.length) return res(null);
    const sc = new fabric.StaticCanvas(null, {width:Math.round(W*s), height:Math.round(H*s), enableRetinaScaling:false});
    const nocache = o => { o.objectCaching = false; (o._objects || []).forEach(nocache); };
    sc.loadFromJSON({objects:objs}, () => {
      sc.getObjects().forEach(o => { if(o.visible === false) sc.remove(o); else { nocache(o); if(o.initDimensions) o.initDimensions(); } });
      sc.setViewportTransform([s, 0, 0, s, 0, -y0*s]); sc.renderAll();   // y0 < 0: zona începe deasupra corpului (clapeta plicului, pe verso)
      const c = cnv(W*s, H*s); c.getContext('2d').drawImage(sc.getElement(), 0, 0); sc.dispose(); res(c);
    });
  });
}
const sideObjs = k => C[k].toJSON(PROPS).objects.filter(o => o.visible !== false);
function shade(hex, f){ const [r, g, b] = hexRgb(hex); return f < 0 ? rgbHex(r*(1+f), g*(1+f), b*(1+f)) : rgbHex(r+(255-r)*f, g+(255-g)*f, b+(255-b)*f); }
function drawDims(x, g, x0, y0, s, opts = {}){
  const W = g.W*s, H = g.H*s, col = '#2f8fd8', lw = Math.max(1.6, s*0.9), a = Math.max(6, s*3.2), fs = Math.max(12, Math.min(24, W*0.055));
  x.save(); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = lw; x.font = `600 ${fs}px Inter, Arial, sans-serif`; x.textAlign = 'center';
  const y = y0 - (opts.topGap || 0) - a*2.2, xl = x0 - a*2.6;
  const arrowH = (x1, x2, yy) => { x.beginPath(); x.moveTo(x1, yy); x.lineTo(x2, yy); x.moveTo(x1, yy-a); x.lineTo(x1, yy+a); x.moveTo(x2, yy-a); x.lineTo(x2, yy+a); x.stroke();
    x.beginPath(); x.moveTo(x1, yy); x.lineTo(x1+a*1.3, yy-a*0.6); x.lineTo(x1+a*1.3, yy+a*0.6); x.closePath(); x.moveTo(x2, yy); x.lineTo(x2-a*1.3, yy-a*0.6); x.lineTo(x2-a*1.3, yy+a*0.6); x.closePath(); x.fill(); };
  arrowH(x0, x0 + W, y); x.fillText(`${g.W} mm`, x0 + W/2, y - a*0.9);
  x.save(); x.translate(xl, y0 + H); x.rotate(-Math.PI/2); arrowH(0, H, 0); x.fillText(`${g.H} mm`, H/2, -a*0.9); x.restore();
  if(opts.flap){ const f = opts.flap*s, xr = x0 + W + a*2.4; x.save(); x.translate(xr, y0); x.rotate(-Math.PI/2); arrowH(0, f, 0); x.restore(); x.textAlign = 'left'; x.fillText(`${opts.flap} mm`, xr + a*1.2, y0 - f/2 + fs*0.35); }
  x.restore();
}
function svgImage(markup){ const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup); return new Promise(r => { im.onload = () => r(im); im.onerror = () => r(null); }); }
/* o față a ambalajului, realist: {prod, size, film, mat, view:'f'|'b', objs, px (înălțimea corpului în px), dims, pad}.
   Plicul se arată mereu deschis, așa cum îl primește clientul și ca în desenele tehnice Electric: deasupra feței tipărite
   se vede clapeta ridicată, cu interiorul foliei (negru sau culoarea interiorului) și banda adezivă albă; pe verso se vede
   exteriorul clapetei, în continuarea spatelui („open” = verso, pentru proiecte vechi).
   Relieful și lumina vin din FILM (d4f_film.js). */
async function renderBag(o){
  const P = CFG.products[o.prod], g = geoFor(o.prod, o.size, o.var), F = filmFor(o), film = filmRender(F), view = o.view || 'f';
  const s = o.s || (o.px / g.H), Wp = g.W*s, Hp = g.H*s, dims = !!o.dims, sR = Math.min(s, 6);
  const side = view === 'f' ? 'f' : 'b', open = g.kind === 'plic', flapUp = open ? g.flap*s : 0, vB = open && side === 'b';
  const padL = (dims ? 58 : 16) + (o.pad || 0), padT = (dims ? 52 : 16) + (o.pad || 0), padR = (dims && open ? 70 + Wp*0.06 : 34) + (o.pad || 0), padB = 34 + (o.pad || 0);
  const c = cnv(padL + Wp + padR, padT + flapUp + Hp + padB), x = c.getContext('2d');
  const x0 = padL, y0 = padT + flapUp, outline = new Path2D(g.path + ' ' + g.holes.join(' '));
  // umbra difuză și umbra de contact, pe masă
  for(const [bl, a, dx, dy] of [[Math.max(5, Wp*0.026), 0.2, Wp*0.01, Wp*0.024], [Math.max(1.5, Wp*0.006), 0.26, Wp*0.002, Wp*0.005]]){
    x.save(); x.filter = `blur(${bl}px)`; x.globalAlpha = a; x.setTransform(s, 0, 0, s, x0 + dx, y0 + dy); x.fillStyle = '#10141f'; x.fill(outline, 'evenodd');
    if(flapUp) x.fillRect(0, -g.flap, g.W, g.flap);
    x.restore();
  }
  // pe verso, clapeta e aceeași folie cu spatele: o singură suprafață, cu același relief și aceeași culoare, tipărită și pe clapetă
  const gR = vB ? versoGeo(g) : g;
  const R = FILM.relief(gR, sR, o.mat || (P.d || {}).mat, side);
  const art = await designImg(o.objs ? o.objs[side] : null, g.W, gR.H, sR, vB ? -g.flap : 0);
  x.imageSmoothingQuality = 'high';
  x.drawImage(FILM.compose(R, film, art, {tr:F.tr}), x0, vB ? y0 - flapUp : y0, Wp, vB ? Hp + flapUp : Hp);
  if(vB){ x.fillStyle = `rgba(0,0,0,${filmDark(F) ? .45 : .18})`; x.fillRect(x0, y0 - Math.max(0.5, s*0.25), Wp, Math.max(1, s*0.5)); }
  // colțarul: deschis sus și în dreapta; marginea stratului de deasupra se vede ca o muchie fină
  if(g.kind === 'coltar'){ const d1 = 1.2*s, lw = Math.max(1, s*0.35); x.save(); x.lineWidth = lw; x.strokeStyle = `rgba(0,0,0,${filmDark(F) ? .5 : .16})`; x.beginPath(); x.moveTo(x0, y0 + d1); x.lineTo(x0 + Wp - d1, y0 + d1); x.lineTo(x0 + Wp - d1, y0 + Hp); x.stroke();
    x.strokeStyle = `rgba(255,255,255,${filmDark(F) ? .12 : .5})`; x.beginPath(); x.moveTo(x0, y0 + d1*1.8); x.lineTo(x0 + Wp - d1*1.8, y0 + d1*1.8); x.lineTo(x0 + Wp - d1*1.8, y0 + Hp); x.stroke(); x.restore(); }
  // pe față: clapeta ridicată, cu interiorul foliei și banda adezivă cu folia ei de protecție
  if(flapUp && !vB){
    const im = await svgImage(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(Wp)}" height="${Math.round(flapUp)}" viewBox="0 ${-g.flap} ${g.W} ${g.flap}" preserveAspectRatio="none">${flapSvg(g, F, 'b', 'q')}</svg>`);
    if(im) x.drawImage(im, x0, y0 - flapUp, Wp, flapUp);
    const sh = x.createLinearGradient(0, y0, 0, y0 + 5*s); sh.addColorStop(0, 'rgba(0,0,0,.16)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = sh; x.fillRect(x0, y0, Wp, 5*s);
  }
  // șnurul sacului menajer, în decupajul gurii (deasupra foliei)
  if(g.kind === 'menajer' && g.snur){ const top = await fxImage(Object.assign({}, g, {outline:g.path}), film, side, 'top', Wp, Hp); if(top) x.drawImage(top, x0, y0, Wp, Hp); }
  if(dims) drawDims(x, g, x0, y0, s, {topGap:flapUp, flap:flapUp ? g.flap : 0});
  return c;
}
/* folia pe rolă: rola și o bucată desfăcută pe masă, cu modelul repetat */
async function renderRoll(o){
  const g = geoFor(o.prod, o.size, o.var), F = filmFor(o), film = filmRender(F), Wm = g.W, Rm = g.H;
  const tile = await designImg(o.objs ? o.objs.f : null, Wm, Rm, 2);
  const rho = clamp(Wm*0.19, 55, 190), Ls = Math.max(Rm*2.2, Wm*0.95);
  const ax = [0.9, -0.36], ay = [0, -1], az = [0.62, 0.42];
  // dimensiunea desenului în mm proiectați
  const P = (X, Y, Z) => [X*ax[0] + Y*ay[0] + Z*az[0], X*ax[1] + Y*ay[1] + Z*az[1]];
  const pts = [P(0,0,0), P(Wm,0,0), P(0,2*rho,0), P(Wm,2*rho,0), P(0,0,Ls+rho), P(Wm,0,Ls+rho), P(0,2*rho,-rho), P(Wm,2*rho,-rho), P(0,0,-rho)];
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const pxW = o.pw || 900, pad = 30, s = (pxW - 2*pad) / (maxX - minX), c = cnv(pxW, (maxY - minY)*s + 2*pad), x = c.getContext('2d');
  const O = [pad - minX*s, pad - minY*s];
  const S2 = p => [O[0] + p[0]*s, O[1] + p[1]*s];
  const pat = tile ? x.createPattern(tile, 'repeat') : null;
  if(pat) pat.setTransform(new DOMMatrix().scale(0.5, 0.5));
  // umbră pe masă
  x.save(); x.filter = `blur(${10}px)`; x.fillStyle = 'rgba(10,16,32,.28)';
  const q = [S2(P(0,0,-rho*0.9)), S2(P(Wm,0,-rho*0.9)), S2(P(Wm,0,Ls+rho*0.1)), S2(P(0,0,Ls+rho*0.1))];
  x.beginPath(); q.forEach((p, i) => i ? x.lineTo(p[0]+6, p[1]+8) : x.moveTo(p[0]+6, p[1]+8)); x.closePath(); x.fill(); x.restore();
  // bucata desfăcută (Y = 0, Z de la 0 la Ls)
  const setT = (o3, ux, uz) => x.setTransform(ux[0]*s, ux[1]*s, uz[0]*s, uz[1]*s, O[0] + o3[0]*s, O[1] + o3[1]*s);
  x.save(); setT(P(0,0,0), ax, az);
  x.fillStyle = film; x.fillRect(0, 0, Wm, Ls);
  if(pat){ x.fillStyle = pat; x.fillRect(0, 0, Wm, Ls); }
  const gs = x.createLinearGradient(0, 0, 0, Ls); gs.addColorStop(0, 'rgba(0,0,0,.42)'); gs.addColorStop(0.18, 'rgba(0,0,0,.08)'); gs.addColorStop(0.6, 'rgba(255,255,255,.06)'); gs.addColorStop(1, 'rgba(0,0,0,.05)');
  x.fillStyle = gs; x.fillRect(0, 0, Wm, Ls);
  x.restore();
  // rola: fâșii pe circumferință
  const c3 = [-0.62, 0.601, 0.9], th0 = Math.atan2(c3[1], c3[2]), N = 72, light = [-0.35, 0.82, 0.45];
  const lnorm = Math.hypot(...light);
  for(let i = 0; i < N; i++){
    const a = th0 - Math.PI/2 + Math.PI*i/N, b = th0 - Math.PI/2 + Math.PI*(i+1)/N;
    const pa = [rho + rho*Math.sin(a), rho*Math.cos(a)], pb = [rho + rho*Math.sin(b), rho*Math.cos(b)];
    const A0 = P(0, pa[0], pa[1]), A1 = P(Wm, pa[0], pa[1]), B0 = P(0, pb[0], pb[1]);
    const v0 = rho*a*1, dv = rho*(b - a);
    x.save();
    x.beginPath(); const Q = [S2(A0), S2(A1), S2(P(Wm, pb[0], pb[1])), S2(B0)]; Q.forEach((p, j) => j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath();
    x.lineWidth = 1.2; x.strokeStyle = film; x.fillStyle = film; x.fill(); x.stroke(); x.clip();
    if(pat){ x.setTransform((A1[0]-A0[0])/Wm*s, (A1[1]-A0[1])/Wm*s, (B0[0]-A0[0])/dv*s, (B0[1]-A0[1])/dv*s, O[0] + A0[0]*s, O[1] + A0[1]*s); x.translate(0, -v0); x.fillStyle = pat; x.fillRect(0, v0 - 1, Wm, dv + 2); }
    x.restore();
    const m = (a + b)/2, n = [0, Math.sin(m), Math.cos(m)], dif = Math.max(0, (n[1]*light[1] + n[2]*light[2])/lnorm), view = n[1]*c3[1] + n[2]*c3[2];
    const spec = Math.pow(Math.max(0, Math.cos(m - 0.35)), 40);
    x.beginPath(); Q.forEach((p, j) => j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath();
    const dk = clamp(0.55 - dif*0.55 + (1 - view)*0.25, 0, 0.75);
    x.fillStyle = `rgba(0,0,0,${dk.toFixed(3)})`; x.fill();
    if(spec > 0.02){ x.fillStyle = `rgba(255,255,255,${(spec*0.45).toFixed(3)})`; x.fill(); }
  }
  // capătul din stânga: straturile de folie și tubul de carton
  const ell = (X, r) => { x.beginPath(); for(let i = 0; i <= 64; i++){ const t = i/64*Math.PI*2, p = S2(P(X, rho + r*Math.sin(t), r*Math.cos(t))); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } x.closePath(); };
  ell(0, rho); x.fillStyle = shade(film, -0.28); x.fill();
  x.save(); ell(0, rho); x.clip();
  for(let r = rho*0.98; r > rho*0.34; r -= rho*0.045){ ell(0, r); x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 1; x.stroke(); }
  const e0 = S2(P(0, rho*1.6, -rho*0.3)), e1 = S2(P(0, rho*0.2, rho*0.6)), eg = x.createLinearGradient(e0[0], e0[1], e1[0], e1[1]); eg.addColorStop(0, 'rgba(255,255,255,.18)'); eg.addColorStop(1, 'rgba(0,0,0,.25)');
  ell(0, rho); x.fillStyle = eg; x.fill();
  x.restore();
  ell(0, rho*0.34); const cg = x.createLinearGradient(...S2(P(0, rho*1.3, 0)), ...S2(P(0, rho*0.7, 0))); cg.addColorStop(0, '#e2c48f'); cg.addColorStop(1, '#b88d55'); x.fillStyle = cg; x.fill();
  ell(0, rho*0.27); const hg = x.createLinearGradient(...S2(P(0, rho*1.27, 0)), ...S2(P(0, rho*0.73, 0))); hg.addColorStop(0, '#6d5233'); hg.addColorStop(0.6, '#a9845a'); hg.addColorStop(1, '#d8b98a'); x.fillStyle = hg; x.fill();
  ell(0, rho); x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1; x.stroke();
  if(o.dims){
    const col = "#2f8fd8", fs = Math.round(c.width*0.022); x.save(); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 2; x.font = `600 ${fs}px Inter, Arial, sans-serif`;
    const a = S2(P(0, 0, Ls + rho*0.35)), b = S2(P(Wm, 0, Ls + rho*0.35)); x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke();
    x.save(); x.translate((a[0]+b[0])/2, (a[1]+b[1])/2 + 6); x.rotate(Math.atan2(b[1]-a[1], b[0]-a[0])); x.textAlign = 'center'; x.fillText(`lățime ${Wm} mm`, 0, fs + 4); x.restore();
    const r0 = S2(P(Wm + rho*0.25, 0, Ls - Rm)), r1 = S2(P(Wm + rho*0.25, 0, Ls)); x.beginPath(); x.moveTo(...r0); x.lineTo(...r1); x.stroke();
    x.save(); x.translate((r0[0]+r1[0])/2 + 8, (r0[1]+r1[1])/2); x.rotate(Math.atan2(r1[1]-r0[1], r1[0]-r0[0])); x.textAlign = 'center'; x.fillText(`raport ${Rm} mm`, 0, -6); x.restore();
    x.restore();
  }
  return c;
}
function renderMock(o){ return CFG.products[o.prod].kind === 'folie' ? renderRoll(o) : renderBag(o); }
/* randarea proiectului curent (miniaturi, ofertă, previzualizare) */
async function mockPNG(k = 'f', w = 520, extra = {}){
  const c = await renderMock(Object.assign({prod:S.prod, size:S.size}, curFilm(), {view:k, objs:{f:sideObjs('f'), b:sideObjs('b')}, pw:w}, extra, {px:extra.px || Math.min(w*1.25, w / geo().W * geo().H)}));
  if(c.width > w){ const r = cnv(w, c.height*w/c.width); r.getContext('2d').drawImage(c, 0, 0, r.width, r.height); return r.toDataURL('image/png'); }
  return c.toDataURL('image/png');
}
