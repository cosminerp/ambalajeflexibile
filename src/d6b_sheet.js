/* ===================== FIȘA TEHNICĂ: DESENUL PRODUSULUI (v3.1) =====================
   Vederea plană a ambalajului, cotată ca în desenele tehnice Electric (platforma de catalog):
   cote roșii după ISO 129 (săgeți pline, linii de extensie cu 2 px distanță și 3 px depășire, text orizontal cu halou),
   pliurile laterale punctate la pliu/2 de margine și secțiunea gurii în „M” sub sacoșă, sudurile ca linie dublă,
   clapeta plicului deschisă (interiorul foliei și banda adezivă albă), șnurul sacului menajer văzut estompat prin folie
   și clar prin decupajul din mijlocul gurii, pastila de grosime în dreapta. Pe față: grafica reală, la scară.
   Liniile punctate apar DOAR aici, în desenul tehnic; randările rămân realiste. */
const TD = {ink:'#1D1F24', red:'#E6332A', grey:'#8A8F96', bg:'#FBFBFC', fs:13, fss:11, W:640};
/* în PDF (svg2pdf): fontul DM Sans înregistrat în jsPDF (are diacriticele și µ) și fără halou (paint-order nu e suportat) */
const tdFont = () => TD.pdf ? 'DMSans' : 'Arial, Helvetica, sans-serif';
const tdHalo = () => TD.pdf ? 'stroke="none"' : `stroke="${TD.bg}" stroke-width="3.5" paint-order="stroke"`;
const tdArrow = (x, y, a) => `<path d="M0 0 L-8.5 -3.2 V3.2 Z" fill="${TD.red}" stroke="none" transform="translate(${f2(x)} ${f2(y)}) rotate(${f2(a)})"/>`;
function tdDim(p1, p2, ext, off, label, sub, size = TD.fs){
  const n = Math.hypot(ext[0], ext[1]) || 1, ex = ext[0]/n, ey = ext[1]/n;
  const a1 = [p1[0] + ex*off, p1[1] + ey*off], a2 = [p2[0] + ex*off, p2[1] + ey*off];
  const ang = Math.atan2(a2[1] - a1[1], a2[0] - a1[0])*180/Math.PI, mid = [(a1[0] + a2[0])/2, (a1[1] + a2[1])/2], span = Math.hypot(a2[0] - a1[0], a2[1] - a1[1]);
  let g = `<g fill="${TD.red}" stroke="${TD.red}" stroke-width="1.1" font-family="${tdFont()}" font-size="${size}" font-weight="700">`;
  for(const [p, a] of [[p1, a1], [p2, a2]]) g += `<line x1="${f2(p[0] + ex*2)}" y1="${f2(p[1] + ey*2)}" x2="${f2(a[0] + ex*3)}" y2="${f2(a[1] + ey*3)}" stroke-width="0.8" opacity="0.85"/>`;
  if(span >= 56){ g += `<line x1="${f2(a1[0])}" y1="${f2(a1[1])}" x2="${f2(a2[0])}" y2="${f2(a2[1])}"/>` + tdArrow(a1[0], a1[1], ang) + tdArrow(a2[0], a2[1], ang + 180); }
  else { const ux = (a2[0] - a1[0])/(span || 1), uy = (a2[1] - a1[1])/(span || 1);          // cotă mică: săgețile în afară
    g += `<line x1="${f2(a1[0] - ux*14)}" y1="${f2(a1[1] - uy*14)}" x2="${f2(a2[0] + ux*14)}" y2="${f2(a2[1] + uy*14)}"/>` + tdArrow(a1[0], a1[1], ang + 180) + tdArrow(a2[0], a2[1], ang); }
  // pe cotele verticale textul stă orizontal, lângă linie; lățimea se estimează (svg2pdf nu știe text-anchor="end")
  const vert = Math.abs(a2[0] - a1[0]) < 0.5, tw = String(label).length*size*0.58, ty = vert ? mid[1] + 4 : mid[1] - 7;
  const tx = vert ? (ex < 0 ? mid[0] - 7 - tw : mid[0] + 7) : mid[0], anc = vert ? 'start' : 'middle';
  g += `<text x="${f2(tx)}" y="${f2(ty)}" text-anchor="${anc}" ${tdHalo()}>${esc(label)}</text>`;
  if(sub) g += `<text x="${f2(tx)}" y="${f2(ty + size + 2)}" text-anchor="${anc}" ${tdHalo()} font-size="${TD.fss - 1}" font-weight="400" fill="${TD.grey}">${esc(sub)}</text>`;
  return g + '</g>';
}
function tdThick(xe, cy, t){
  const s = `${nf(t, t % 1 ? 1 : 0)} µm`, w = Math.max(s.length*7.5, 56) + 16, x0 = xe + 16;
  return `<g><line x1="${f2(xe + 2)}" y1="${f2(cy)}" x2="${f2(x0 - 3)}" y2="${f2(cy)}" stroke="${TD.grey}" stroke-width="1.2"/>
    <rect x="${f2(x0)}" y="${f2(cy - 17)}" width="${f2(w)}" height="34" rx="9" fill="${TD.bg}" stroke="#D8DBDF" stroke-width="1"/>
    <text x="${f2(x0 + w/2)}" y="${f2(cy - 1)}" text-anchor="middle" font-family="${tdFont()}" font-size="12.5" font-weight="700" fill="${TD.ink}">${s}</text>
    <text x="${f2(x0 + w/2)}" y="${f2(cy + 11)}" text-anchor="middle" font-family="${tdFont()}" font-size="8.5" fill="${TD.grey}">grosime</text></g>`;
}
const tdWeldH = (x1, x2, y, c) => `<g stroke="${c}" stroke-width="1.4"><line x1="${f2(x1)}" y1="${f2(y)}" x2="${f2(x2)}" y2="${f2(y)}"/><line x1="${f2(x1)}" y1="${f2(y + 2.8)}" x2="${f2(x2)}" y2="${f2(y + 2.8)}"/></g>`;
const tdWeldV = (x, y1, y2, c) => `<g stroke="${c}" stroke-width="1.4"><line x1="${f2(x)}" y1="${f2(y1)}" x2="${f2(x)}" y2="${f2(y2)}"/><line x1="${f2(x + 2.8)}" y1="${f2(y1)}" x2="${f2(x + 2.8)}" y2="${f2(y2)}"/></g>`;
const tdFoldV = (x, y1, y2, c) => `<line x1="${f2(x)}" y1="${f2(y1)}" x2="${f2(x)}" y2="${f2(y2)}" stroke="${c}" stroke-width="1.4" stroke-dasharray="6 5"/>`;
const tdCap = (t, y) => `<text x="${TD.W/2}" y="${f2(y)}" text-anchor="middle" font-family="${tdFont()}" font-size="${TD.fss}" fill="${TD.grey}">${esc(t)}</text>`;
/* secțiunea gurii (profil în M): burdufurile și cotele lor */
function tdMouth(x, bw, y, ins, G, edge){
  const h = 14, st = `stroke="${edge}" stroke-width="1.8" fill="none" stroke-linecap="round"`;
  return `<g><g stroke="${TD.grey}" stroke-width="0.7" opacity="0.7"><line x1="${f2(x + ins)}" y1="${f2(y - 12)}" x2="${f2(x + ins)}" y2="${f2(y)}"/><line x1="${f2(x + bw - ins)}" y1="${f2(y - 12)}" x2="${f2(x + bw - ins)}" y2="${f2(y)}"/></g>
    <path d="M${f2(x)} ${f2(y)}H${f2(x + bw)}M${f2(x)} ${f2(y + h)}H${f2(x + bw)}" ${st}/>
    <path d="M${f2(x)} ${f2(y)}L${f2(x + ins)} ${f2(y + h/2)}L${f2(x)} ${f2(y + h)}" ${st}/><path d="M${f2(x + bw)} ${f2(y)}L${f2(x + bw - ins)} ${f2(y + h/2)}L${f2(x + bw)} ${f2(y + h)}" ${st}/>
    ${tdDim([x, y + h], [x + ins, y + h], [0, 1], 16, `${G}`, '', TD.fss)}${tdDim([x + bw - ins, y + h], [x + bw, y + h], [0, 1], 16, `${G}`, '', TD.fss)}
    <text x="${f2(x + bw/2)}" y="${f2(y + h + 34)}" text-anchor="middle" font-family="${tdFont()}" font-size="${TD.fss}" fill="${TD.grey}">Pliu lateral: 2 × ${G} mm, secțiunea gurii</text></g>`;
}
/* o = {prod, size, var, film, filmHex, mat, thick, art:{svg, W, H} (grafica feței, în mm), inks:[{n, hex}]} */
function sheetSvg(o){
  const P = CFG.products[o.prod], g = geoFor(o.prod, o.size, o.var), F = filmFor(Object.assign({prod:o.prod}, o)), base = filmRender(F);
  const dark = filmDark(F), edge = dark ? shade(base, 0.35) : shade(base, -0.34), foldC = dark ? '#B9BDC4' : shade(base === '#ffffff' ? '#e9eaec' : base, -0.24);
  const W = g.W, H = g.H, G = g.G || 0, kind = g.kind, plic = kind === 'plic', flap = plic ? g.flap : 0;
  const padT = 50, padL = 110, padR = 120, padB = G ? 104 : plic ? 64 : kind === 'menajer' && g.snur ? 48 : 40;
  const availW = TD.W - padL - padR, availH = 330;
  const sc = Math.min(availW/W, availH/(H + flap)), bw = W*sc, bh = H*sc, fh = flap*sc;
  const x = (TD.W - bw)/2 + (padL - padR)/4, y = padT + fh, VH = Math.round(padT + fh + bh + padB);
  const M = (px, py) => [x + px*sc, y + py*sc];                                    // mm → desen
  const path = g.path + ' ' + g.holes.join(' '), uid = 'sh' + cyrb53(JSON.stringify([o.prod, o.size, o.film, o.var])).toString(36);
  let h = `<rect width="${TD.W}" height="${VH}" fill="${TD.bg}" rx="12"/>`;
  h += `<defs><clipPath id="${uid}c"><path d="${path}" clip-rule="evenodd" transform="translate(${f2(x)} ${f2(y)}) scale(${f2(sc)})"/></clipPath></defs>`;
  // clapeta plicului: deschisă, cu interiorul foliei și banda adezivă albă (ca în desenele Electric)
  if(plic){
    const fin = F.coex ? F.inHex : shade(base, -0.1), fe = lab(hexRgb(fin))[0] < 40 ? shade(fin, 0.3) : shade(fin, -0.25);
    const band = Math.min(fh*0.42, g.tape.w*sc + 2), by = y - fh + Math.max(3, g.tape.off*sc*0.5);
    h += `<rect x="${f2(x)}" y="${f2(y - fh)}" width="${f2(bw)}" height="${f2(fh)}" fill="${fin}" stroke="${fe}" stroke-width="2"/>`;
    h += `<rect x="${f2(x + 3)}" y="${f2(by)}" width="${f2(bw - 6)}" height="${f2(band)}" rx="3" fill="#FFFFFF" stroke="#C9CCD1" stroke-width="0.9"/>`;
    const nt = Math.max(6, Math.floor(bw/34)); for(let i = 0; i < nt; i++){ const tx = x + 8 + i*(bw - 16)/nt; h += `<line x1="${f2(tx)}" y1="${f2(by + band - 2)}" x2="${f2(tx + 7)}" y2="${f2(by + 2)}" stroke="#DDE0E4" stroke-width="1.1"/>`; }
    h += `<text x="${f2(x + bw/2)}" y="${f2(by + band/2 + 3.5)}" text-anchor="middle" font-family="${tdFont()}" font-size="9.5" fill="${TD.ink}" ${tdHalo()}>bandă adezivă</text>`;
    h += `<line x1="${f2(x)}" y1="${f2(y)}" x2="${f2(x + bw)}" y2="${f2(y)}" stroke="${fe}" stroke-width="1.3" stroke-dasharray="6 5"/>`;
    h += `<path d="M${f2(x + bw*0.82)} ${f2(y - fh + 5)}q26 ${f2(fh*0.9)} 2 ${f2(fh + 24)}" stroke="${TD.grey}" stroke-width="1.5" fill="none"/><path d="M${f2(x + bw*0.82 + 2)} ${f2(y + 30)}l-3 -8.5 8.5 2z" fill="${TD.grey}"/>`;
  }
  // corpul, cu grafica reală la scară
  h += `<path d="${path}" fill="${base}" fill-rule="evenodd" transform="translate(${f2(x)} ${f2(y)}) scale(${f2(sc)})"/>`;
  if(o.art && o.art.svg) h += `<g clip-path="url(#${uid}c)"><g transform="translate(${f2(x)} ${f2(y)}) scale(${f2(sc)})">${o.art.svg}</g></g>`;
  h += `<path d="${path}" fill="none" fill-rule="evenodd" stroke="${edge}" stroke-width="${f2(2.2/sc)}" stroke-linejoin="round" transform="translate(${f2(x)} ${f2(y)}) scale(${f2(sc)})"/>`;
  const cap = [];
  // sudurile: linie dublă, acolo unde sunt în realitate (aceleași ca în editor)
  for(const w of FILM.weldsOf(g)){
    if(kind === 'menajer' && g.snur && w.t === 'Sudura tivului') continue;
    if(w.dir === 'h'){ const [x1, yy] = M(w.x, w.y + w.h/2 - 1.4/sc), [x2] = M(w.x + w.w, 0); h += tdWeldH(x1 + 5, x2 - 5, yy, edge); }
    else { const [xx, y1] = M(w.x + w.w/2 - 1.4/sc, w.y), [, y2] = M(0, w.y + w.h); h += tdWeldV(xx, y1 + 2, y2 - 2, edge); }
  }
  // pliurile laterale (maieu și sacii cu pliu): la pliu/2 de margine, punctat; cotele pe pliu; secțiunea gurii
  if(G > 0){
    const ins = (G/2)*sc; let yTop = y + 12;
    if(kind === 'maieu'){ const R = RGEO.maieu; let top = 0; if(R && R.poly){ const P0 = R.poly[0]; for(const [px, py] of P0) if(Math.abs(px - 0.5) < 0.2 && py < 0.6) top = Math.max(top, py*H); } yTop = y + Math.max(top*sc, bh*0.28) + 8; }
    h += tdFoldV(x + ins, yTop, y + bh - 14, foldC) + tdFoldV(x + bw - ins, yTop, y + bh - 14, foldC);
    const yp = yTop + bh*0.08;
    h += tdDim([x, yp], [x + ins, yp], [0, -1], 0, `${G} mm`, 'pliu', TD.fss) + tdDim([x + bw - ins, yp], [x + bw, yp], [0, -1], 0, `${G} mm`, 'pliu', TD.fss);
    h += tdMouth(x, bw, y + bh + 24, ins, G, edge);
  }
  // banana: întăritura din jurul mânerului decupat
  if(kind === 'banana' && RGEO.banana && RGEO.banana.poly[1]){
    const hole = rdp(RGEO.banana.poly[1].map(([px, py]) => [px*W, py*H]), 1.2), rin = insetPoly(hole, 10, true);
    h += `<path d="M${rin.map(p => `${f2(x + p[0]*sc)} ${f2(y + p[1]*sc)}`).join('L')}Z" fill="none" stroke="${TD.grey}" stroke-width="1.2" stroke-dasharray="5 4"/>`;
    cap.push('Mâner decupat, cu întăritură');
  }
  // sacul menajer cu șnur: tivul, șnurul (banderolă albă) prin folie și prin decupaj, decupajul de pe cealaltă față
  if(kind === 'menajer' && g.snur){
    const hm = g.hem*sc, {cx, nw, nd} = notchGeo(g), ncx = x + cx*sc, r = nw/2*sc, rd = nd*sc, bandH = Math.max(7, Math.min(hm*0.5, 13)), by0 = y + hm*0.55 - bandH/2;
    const wl = x + 6, wr = x + bw - 6, band = `<rect x="${f2(wl)}" y="${f2(by0)}" width="${f2(wr - wl)}" height="${f2(bandH)}" fill="#FFFFFF" stroke="#5D6167" stroke-width="0.6"/>`;
    h += `<line x1="${f2(wl)}" y1="${f2(y)}" x2="${f2(wl)}" y2="${f2(y + bh)}" stroke="${edge}" stroke-width="1.6"/><line x1="${f2(wr)}" y1="${f2(y)}" x2="${f2(wr)}" y2="${f2(y + bh)}" stroke="${edge}" stroke-width="1.6"/>`;
    h += `<g opacity="0.38">${band}</g><defs><clipPath id="${uid}n"><path d="M${f2(ncx - r)} ${f2(y)}A${f2(r)} ${f2(rd)} 0 0 0 ${f2(ncx + r)} ${f2(y)}Z"/></clipPath></defs>`;
    h += `<path d="M${f2(ncx - r)} ${f2(y + 1.2)}A${f2(r)} ${f2(rd)} 0 0 0 ${f2(ncx + r)} ${f2(y + 1.2)}" fill="${TD.bg}" stroke="${edge}" stroke-width="1.8"/><g clip-path="url(#${uid}n)">${band}</g>`;
    h += `<path d="M${f2(ncx - r + 7)} ${f2(y + 1.2)}A${f2(r - 7)} ${f2(Math.max(4, rd - 7))} 0 0 0 ${f2(ncx + r - 7)} ${f2(y + 1.2)}" fill="none" stroke="${foldC}" stroke-width="1.2" stroke-dasharray="5 4"/>`;
    h += `<line x1="${f2(wl)}" y1="${f2(y + hm)}" x2="${f2(wr)}" y2="${f2(y + hm)}" stroke="${foldC}" stroke-width="1.4" stroke-dasharray="6 5"/>`;
    cap.push('Șnur de închidere prin interior, se trage din mijlocul gurii');
  }
  // colțarul: închis în stânga (pliu) și jos (sudură), deschis sus și în dreapta
  if(kind === 'coltar'){
    const [xl, yt] = M(0, 0), [xr, yb] = M(W, H), o2 = 3.2;
    h += `<path d="M${f2(xl)} ${f2(yt + o2)}H${f2(xr - o2)}V${f2(yb)}" fill="none" stroke="${edge}" stroke-width="1" stroke-dasharray="6 4" opacity=".7"/>`;
    h += `<text x="${f2((xl + xr)/2)}" y="${f2(yt + 18)}" font-size="${TD.fss}" fill="${TD.grey}" text-anchor="middle">deschis</text><text x="${f2(xr - 12)}" y="${f2((yt + yb)/2)}" font-size="${TD.fss}" fill="${TD.grey}" text-anchor="middle" transform="rotate(90 ${f2(xr - 12)} ${f2((yt + yb)/2)})">deschis</text><text x="${f2(xl + 12)}" y="${f2((yt + yb)/2)}" font-size="${TD.fss}" fill="${TD.grey}" text-anchor="middle" transform="rotate(-90 ${f2(xl + 12)} ${f2((yt + yb)/2)})">pliu</text>`;
    cap.push('Două straturi: închis în stânga (pliu) și jos (sudură), deschis sus și în dreapta');
  }
  // cotele (doar ce există), grosimea în dreapta
  const wl = G ? `${W} + (2 × ${G}) mm` : `${W} mm`;
  h += plic ? tdDim([x, y + bh], [x + bw, y + bh], [0, 1], 18, wl) : tdDim([x, y], [x + bw, y], [0, -1], 14, wl);
  h += tdDim([x, y], [x, y + bh], [-1, 0], 20, `${H} mm`);
  if(plic) h += tdDim([x + bw, y - fh], [x + bw, y], [1, 0], 22, `${flap} mm`, 'clapetă', TD.fss);
  if(o.thick) h += tdThick(x + bw + (plic ? 60 : 0), y + bh*(plic ? 0.62 : 0.5), o.thick);
  if(plic && F.coex) cap.push(`Folie coextrudată: exterior ${String(F.outN || '').toLowerCase()} · interior ${String(F.inN || '').toLowerCase()}`);
  if(cap.length) h += tdCap(cap.join(' · '), VH - 12);
  return {svg:`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${TD.W} ${VH}" width="${TD.W}" height="${VH}" font-family="${tdFont()}">${h}</svg>`, w:TD.W, h:VH};
}
/* datele fișei tehnice, pentru o configurație (produsul curent din editor sau varianta implicită a unui produs) */
function sheetSpec(o){
  const P = CFG.products[o.prod], g = geoFor(o.prod, o.size, o.var), M = CFG.mats[o.mat] || {}, {U} = unitOf(P);
  const rows = [['Produs', PNAME2[o.prod] || P.n], ['Dimensiune', `${g.W} × ${g.H} mm${g.G ? `, pliu lateral 2 × ${g.G} mm` : ''}${g.kind === 'plic' ? `, clapetă ${g.flap} mm` : ''}${typeof (P.sizes[o.size] || [])[2] === 'string' ? ` (${P.sizes[o.size][2]})` : ''}`]];
  if(g.kind === 'plic') rows.push(['Închidere', `Bandă adezivă ${g.tape.w} mm, cu folie de protecție`]);
  if(g.kind === 'menajer') rows.push(['Închidere', g.snur ? `Șnur prin tivul gurii (tiv ${g.hem} mm)` : 'Se leagă prin nod']);
  rows.push(['Material', `${M.n || o.mat}${M.g ? ', ' + M.g.toLowerCase() : ''}`], ['Grosime', `${o.thick} µm`], ['Gramaj', `${nf(gramsFor(P, o.size, o.mat, o.thick, o.var), 2)} ${P.unit === 'kg' ? 'g/raport' : 'g/buc.'}`],
    ['Folie', filmLabel({film:o.film, filmHex:o.filmHex || ''}, o.prod)], ['Suduri', FILM.weldsOf(g).filter(w => !(g.snur && w.t === 'Sudura tivului')).map(w => w.t.toLowerCase()).join(', ') || '—']);
  const inl = P.inline && (CFG.inline || {}).on;
  if(o.inks) rows.push(['Tipar', o.inks.length ? `${o.inks.length} ${o.inks.length === 1 ? 'culoare' : 'culori'} ${inl ? 'în linie (tipar continuu)' : 'flexo'}: ${o.inks.map(i => i.n + (i.ref ? ` (${i.ref})` : '')).join(', ')}` : 'fără tipar']);
  else if(inl) rows.push(['Tipar', `Tipar continuu, în linie, până la ${(CFG.inline || {}).maxInks || 1} culoare`]);
  rows.push(['Comandă minimă', `${ni(P.moq)} ${U}`]);
  if(P.unit === 'kg'){ const m = filmPerM(o); if(m) rows.push(['Metri pe kg', `${nf(m.mkg, 1)} m/kg (${nf(m.gm, 1)} g/m liniar); se vinde la kg`]); }
  if(tolTxt()) rows.push(['Toleranță cantitate', tolTxt('spec')]);
  return rows;
}
