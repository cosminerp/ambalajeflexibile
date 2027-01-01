/* ===================== FOLIA, RANDATĂ CA ÎN FOTOGRAFIE =====================
   Relieful foliei e o hartă de înălțimi în milimetri, aceeași de fiecare dată pentru același produs, aceeași dimensiune
   și aceeași față: „perna” dintre margini și suduri, câteva cute lungi și moi, boțituri fine, încrețirea de lângă suduri
   și de lângă mânere, pliurile laterale ale maieului, clapeta închisă a plicului, șnurul din tivul sacului menajer și
   striațiile fine ale sudurilor. Din relief calculăm normalele suprafeței, iar din normale lumina: difuză dintr-o sursă
   din stânga sus, umbre în văi și reflexiile a două softbox-uri de studio (dungile lucioase de pe cute).
   Grafica clientului se deformează puțin după relief și primește aceeași lumină, ca o imprimare reală pe folie.
   Pe ambalaj nu desenăm linii sau simboluri: sudurile se văd ca în realitate, ca benzi presate cu striații fine. */
const FILM = (() => {
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hashS = str => { let h = 2166136261; for(let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3 - 2*t);
  const nrm = (x, y, z) => { const l = Math.hypot(x, y, z); return [x/l, y/l, z/l]; };
  const TOLIN = new Float32Array(256); for(let i = 0; i < 256; i++){ const c = i/255; TOLIN[i] = c <= 0.04045 ? c/12.92 : Math.pow((c + 0.055)/1.055, 2.4); }
  const TOSRGB = new Uint8ClampedArray(4096); for(let i = 0; i < 4096; i++){ const c = i/4095; TOSRGB[i] = Math.round(255*(c <= 0.0031308 ? c*12.92 : 1.055*Math.pow(c, 1/2.4) - 0.055)); }
  const outS = v => TOSRGB[v <= 0 ? 0 : v >= 1 ? 4095 : (v*4095) | 0];
  const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  /* cum arată fiecare produs: câtă „pernă”, câte cute și boțituri, cât luciu (spread = cât de late sunt reflexiile) */
  /* relieful: folia e netedă, cu câteva cute moi și puține boțituri (v3.1: mult mai puține, la cererea clientului) */
  const LOOK = {
    plic:   {pillow:0.9,  folds:2, foldAmp:0.7, crease:0.22, creaseAmp:0.5,  pucker:0.45, crinkle:0, gloss:0.7,  spread:0.9, ang:null},
    maieu:  {pillow:0.6,  folds:3, foldAmp:0.9, crease:0.8,  creaseAmp:0.5,  pucker:0.45, crinkle:0, gloss:0.45, spread:1.25, ang:Math.PI/2, handles:1},
    banana: {pillow:0.8,  folds:2, foldAmp:0.9, crease:0.3,  creaseAmp:0.55, pucker:0.45, crinkle:0, gloss:0.66, spread:0.95, ang:null},
    sac:    {pillow:0.8,  folds:3, foldAmp:1.0, crease:0.35, creaseAmp:0.6,  pucker:0.5,  crinkle:0, gloss:0.6,  spread:1.0, ang:null},
    menajer:{pillow:0.55, folds:3, foldAmp:1.0, crease:0.9,  creaseAmp:0.55, pucker:0.55, crinkle:0, gloss:0.55, spread:1.15, ang:Math.PI/2},
    coltar: {pillow:0.45, folds:1, foldAmp:0.6, crease:0.25, creaseAmp:0.45, pucker:0.35, crinkle:0, gloss:0.62, spread:1.0, ang:null}
  };
  /* puncte pe contur (și pe decupaje), cu normala spre interior: de aici pornesc încrețirile marginilor */
  function edgePts(d, step, rand){
    const NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'), out = [];
    sv.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden'); document.body.appendChild(sv);
    for(const part of d.split(/(?=M)/).filter(x => x.trim())){
      const pe = document.createElementNS(NS, 'path'); pe.setAttribute('d', part); sv.appendChild(pe);
      const len = pe.getTotalLength();
      for(let t = rand()*step; t < len; t += step*(0.55 + 0.9*rand())){
        const a = pe.getPointAtLength(t), b = pe.getPointAtLength(Math.min(len, t + 0.6)), c = pe.getPointAtLength(Math.max(0, t - 0.6));
        const tx = b.x - c.x, ty = b.y - c.y, tl = Math.hypot(tx, ty) || 1; out.push({x:a.x, y:a.y, nx:-ty/tl, ny:tx/tl});
      }
    }
    sv.remove();
    return out;
  }
  /* sudurile tehnologice, în mm (aceleași ca în legenda editorului): dir = direcția cusăturii, inner = spre corpul ambalajului */
  function weldsOf(g){
    const W = g.W, H = g.H;
    if(g.kind === 'plic'){ const y0 = g.weldY0 || 0; return [{x:0, y:y0, w:5, h:H - y0, dir:'v', inner:[1], t:'Sudură laterală'}, {x:W - 5, y:y0, w:5, h:H - y0, dir:'v', inner:[-1], t:'Sudură laterală'}]; }
    if(g.kind === 'maieu') return [{x:0, y:H - 9, w:W, h:4, dir:'h', inner:[-1], t:'Sudură de fund'}];
    if(g.kind === 'coltar') return [{x:0, y:H - 6, w:W, h:4, dir:'h', inner:[-1], t:'Sudură de fund'}];
    if(g.kind === 'sac' || g.kind === 'menajer'){
      const out = [{x:0, y:H - 12, w:W, h:5, dir:'h', inner:[-1], t:'Sudură de fund'}];
      if(g.kind === 'menajer' && g.snur) out.push({x:0, y:g.hem - 1.5, w:W, h:3, dir:'h', inner:[1], t:'Sudura tivului'});
      return out;
    }
    return [];
  }
  /* zgomot neted (valori aleatoare pe o grilă, interpolate) pentru neregularitățile mari ale foliei */
  function grid(rand, cols, rows){ const C = cols + 3, a = new Float32Array(C*(rows + 3)); for(let i = 0; i < a.length; i++) a[i] = rand()*2 - 1; return {a, C}; }
  function noise(N, u, v){
    const x = Math.floor(u), y = Math.floor(v), fx = u - x, fy = v - y, sx = fx*fx*(3 - 2*fx), sy = fy*fy*(3 - 2*fy), i = (y + 1)*N.C + x + 1, a = N.a;
    const t = a[i] + (a[i + 1] - a[i])*sx, b = a[i + N.C] + (a[i + N.C + 1] - a[i + N.C])*sx;
    return t + (b - t)*sy;
  }
  /* o cută: segment în mm, secțiune gaussiană (moale) sau cu vârf (boțitură ascuțită), stinsă spre capete;
     from = 1: cea mai puternică la început (încrețirea care pornește din sudură sau din colțul mânerului) */
  function seg(hm, Wp, Hp, s, x0, y0, x1, y1, sig, amp, sharp, bend, from){
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, ux = dx/L, uy = dy/L, vx = -uy, vy = ux;
    const r = sig*3.2 + Math.abs(bend)*L*0.3;
    const bx0 = Math.max(0, Math.floor((Math.min(x0, x1) - r)*s)), bx1 = Math.min(Wp - 1, Math.ceil((Math.max(x0, x1) + r)*s));
    const by0 = Math.max(0, Math.floor((Math.min(y0, y1) - r)*s)), by1 = Math.min(Hp - 1, Math.ceil((Math.max(y0, y1) + r)*s));
    const is = 1/s, i2 = 1/(sig*sig), i1 = 1/(sig*0.75), lim = sig*3.2, bl = bend*L;
    for(let py = by0; py <= by1; py++){
      const my = (py + 0.5)*is - y0;
      for(let px = bx0, i = py*Wp + bx0; px <= bx1; px++, i++){
        const mx = (px + 0.5)*is - x0, a = (mx*ux + my*uy)/L;
        if(a <= 0 || a >= 1) continue;
        const t = mx*vx + my*vy - bl*(0.25 - (a - 0.5)*(a - 0.5)), at = t < 0 ? -t : t;
        if(at > lim) continue;
        const tp = from ? sm((1 - a)/0.75)*sm(a/0.04) : sm(a/0.22)*sm((1 - a)/0.22);
        hm[i] += amp*tp*(sharp ? 0.4*Math.exp(-t*t*i2) + 0.6*Math.exp(-at*i1) : Math.exp(-t*t*i2));
      }
    }
  }
  /* distanța până la margine sau decupaj (chamfer 3-4, în treimi de pixel); marginea imaginii contează ca margine */
  function distMap(mask, Wp, Hp){
    const d = new Float32Array(Wp*Hp);
    for(let y = 0, i = 0; y < Hp; y++) for(let x = 0; x < Wp; x++, i++){
      if(mask[i] < 0.5){ d[i] = 0; continue; }
      let v = Math.min((x + 1)*3, (y + 1)*3, (Wp - x)*3, (Hp - y)*3);
      if(x > 0) v = Math.min(v, d[i - 1] + 3);
      if(y > 0){ v = Math.min(v, d[i - Wp] + 3); if(x > 0) v = Math.min(v, d[i - Wp - 1] + 4); if(x < Wp - 1) v = Math.min(v, d[i - Wp + 1] + 4); }
      d[i] = v;
    }
    for(let y = Hp - 1; y >= 0; y--) for(let x = Wp - 1; x >= 0; x--){
      const i = y*Wp + x; if(!d[i]) continue; let v = d[i];
      if(x < Wp - 1) v = Math.min(v, d[i + 1] + 3);
      if(y < Hp - 1){ v = Math.min(v, d[i + Wp] + 3); if(x < Wp - 1) v = Math.min(v, d[i + Wp + 1] + 4); if(x > 0) v = Math.min(v, d[i + Wp - 1] + 4); }
      d[i] = v;
    }
    return d;
  }
  function blur(src, Wp, Hp, r){
    const W1 = Wp + 1, S = new Float64Array(W1*(Hp + 1)), out = new Float32Array(Wp*Hp);
    for(let y = 0; y < Hp; y++){ let row = 0; for(let x = 0; x < Wp; x++){ row += src[y*Wp + x]; S[(y + 1)*W1 + x + 1] = S[y*W1 + x + 1] + row; } }
    for(let y = 0; y < Hp; y++){
      const y0 = Math.max(0, y - r), y1 = Math.min(Hp, y + r + 1);
      for(let x = 0; x < Wp; x++){ const x0 = Math.max(0, x - r), x1 = Math.min(Wp, x + r + 1); out[y*Wp + x] = (S[y1*W1 + x1] - S[y0*W1 + x1] - S[y1*W1 + x0] + S[y0*W1 + x0])/((x1 - x0)*(y1 - y0)); }
    }
    return out;
  }
  /* rândul (sau coloana) de mască: unde începe folia, pentru a găsi decupajul maieului și gaura bananei */
  const maskAt = (R, xmm, ymm) => { const x = Math.round(xmm*R.s), y = Math.round(ymm*R.s); return x >= 0 && y >= 0 && x < R.Wp && y < R.Hp ? R.mask[y*R.Wp + x] : 0; };

  const CACHE = [];
  /* relieful și lumina pentru o față; s = pixeli pe mm */
  function relief(g, s, mat, side){
    s = Math.max(0.4, Math.min(s, 6));
    const key = [g.kind, g.W, g.H, g.G || 0, g.snur ? 1 : 0, g.hem || 0, g.flap || 0, g.weldY0 || 0, mat, side, s.toFixed(3)].join('|');
    const hit = CACHE.find(c => c.key === key); if(hit) return hit;
    const Wp = Math.max(2, Math.round(g.W*s)), Hp = Math.max(2, Math.round(g.H*s)), N = Wp*Hp, is = 1/s;
    const mc = mkc(Wp, Hp), mx = mc.getContext('2d'); mx.setTransform(s, 0, 0, s, 0, 0); mx.fill(new Path2D(g.path + ' ' + g.holes.join(' ')), 'evenodd');
    const md = mx.getImageData(0, 0, Wp, Hp).data, mask = new Float32Array(N); for(let i = 0; i < N; i++) mask[i] = md[i*4 + 3]/255;
    const L = Object.assign({}, LOOK[g.kind] || LOOK.sac), m = (typeof CFG !== 'undefined' && CFG.mats[mat]) || {};
    if(m.comp){ L.gloss *= 0.4; L.spread *= 1.55; } else if(m.code === 'HDPE' && g.kind !== 'maieu'){ L.gloss *= 0.72; L.spread *= 1.2; L.crease *= 1.25; }
    if(m.rec) L.gloss *= 0.88;
    const rand = rng(hashS([g.kind, g.W, g.H, g.G || 0, g.snur ? 1 : 0, side].join('|')));
    const R = {key, Wp, Hp, s, mask};
    const hm = new Float32Array(N), dist = distMap(mask, Wp, Hp), mn = Math.min(g.W, g.H), D = Math.hypot(g.W, g.H), welds = weldsOf(g);
    // perna: folia se umflă între margini, decupaje și suduri; zgomotul mare face suprafața să nu fie perfect plană
    const P = L.pillow*clamp(mn*0.012, 1.2, 5), E = clamp(mn*0.075, 10, 38);
    const N1 = grid(rand, Math.ceil(g.W/90) + 1, Math.ceil(g.H/90) + 1), N2 = grid(rand, Math.ceil(g.W/34) + 1, Math.ceil(g.H/34) + 1);
    const N3 = grid(rand, Math.ceil(g.W/21) + 1, Math.ceil(g.H/21) + 1), N4 = grid(rand, Math.ceil(g.W/10.5) + 1, Math.ceil(g.H/10.5) + 1), N5 = grid(rand, Math.ceil(g.W/5.2) + 1, Math.ceil(g.H/5.2) + 1);
    for(let py = 0, i = 0; py < Hp; py++){
      const my = (py + 0.5)*is;
      for(let px = 0; px < Wp; px++, i++){
        if(mask[i] <= 0) continue;
        const mxm = (px + 0.5)*is; let dm = dist[i]/3*is;
        for(const w of welds){ const dw = Math.max(0, w.dir === 'h' ? Math.abs(my - (w.y + w.h/2)) - w.h/2 : Math.abs(mxm - (w.x + w.w/2)) - w.w/2); if(dw < dm) dm = dw; }
        const n1 = noise(N1, mxm/90, my/90), n2 = noise(N2, mxm/34, my/34), e = E*(0.55 + 0.9*(0.5 + 0.5*n2));
        let h = P*sm(dm/e)*(0.8 + 0.4*n1) + L.foldAmp*(0.4*n1 + 0.14*n2)*sm(dm/(E*0.6));
        if(L.crinkle){   // rețeaua de boțituri: creste fine acolo unde zgomotul trece prin zero
          const c1 = 1 - Math.abs(noise(N3, mxm/21, my/21)), c2 = 1 - Math.abs(noise(N4, mxm/10.5, my/10.5)), c3 = 1 - Math.abs(noise(N5, mxm/5.2, my/5.2));
          h += L.crinkle*(0.42*(c1*c1*c1 - 0.3) + 0.24*(c2*c2*c2 - 0.3) + 0.11*(c3*c3*c3 - 0.3))*sm(dm/4);
        }
        hm[i] = h;
      }
    }
    const pick = () => L.ang == null ? rand()*Math.PI : L.ang + (rand() - 0.5)*0.9;
    // cute lungi și moi
    for(let n = 0; n < L.folds; n++){
      const cx = g.W*(0.15 + 0.7*rand()), cy = g.H*(0.12 + 0.76*rand()), an = pick(), len = D*(0.3 + 0.45*rand());
      const sig = mn*(0.02 + 0.03*rand()), amp = (rand() < 0.5 ? -1 : 1)*L.foldAmp*(0.6 + 0.8*rand());
      seg(hm, Wp, Hp, s, cx - Math.cos(an)*len/2, cy - Math.sin(an)*len/2, cx + Math.cos(an)*len/2, cy + Math.sin(an)*len/2, sig, amp, 0, (rand() - 0.5)*0.5, 0);
    }
    // boțituri fine, unele în ciorchine
    const nc = Math.round(L.crease*g.W*g.H/10000);
    let hx0 = g.W*rand(), hy0 = g.H*rand();
    for(let n = 0; n < nc; n++){
      if(rand() < 0.35){ hx0 = g.W*rand(); hy0 = g.H*rand(); }
      const near = rand() < 0.5, cx = near ? hx0 + (rand() - 0.5)*mn*0.35 : g.W*rand(), cy = near ? hy0 + (rand() - 0.5)*mn*0.35 : g.H*rand();
      const an = pick() + (rand() - 0.5)*1.1, len = clamp(mn*(0.06 + 0.24*rand()), 12, 140);
      const sig = 0.8 + 1.8*rand(), amp = (rand() < 0.55 ? 1 : -1)*L.creaseAmp*(0.22 + 0.42*rand());
      seg(hm, Wp, Hp, s, cx - Math.cos(an)*len/2, cy - Math.sin(an)*len/2, cx + Math.cos(an)*len/2, cy + Math.sin(an)*len/2, sig, amp, 1, (rand() - 0.5)*0.3, 0);
    }
    // încrețirea marginilor: folia se strânge neregulat la tăietură, la suduri și în jurul decupajelor
    for(const p of edgePts(g.path + ' ' + g.holes.join(' '), 9, rand)){
      let nx = p.nx, ny = p.ny; if(maskAt(R, p.x + nx*3, p.y + ny*3) < 0.5){ nx = -nx; ny = -ny; }
      if(maskAt(R, p.x + nx*3, p.y + ny*3) < 0.5) continue;
      const l = (7 + 22*rand())*L.pucker, tl = (rand() - 0.5)*0.7, ex = nx - ny*tl, ey = ny + nx*tl;
      seg(hm, Wp, Hp, s, p.x + nx*0.5, p.y + ny*0.5, p.x + ex*l, p.y + ey*l, 0.6 + 1.1*rand(), (rand() < 0.6 ? 1 : -1)*(0.14 + 0.32*rand())*L.pucker, 1, (rand() - 0.5)*0.5, 1);
    }
    // încrețirea care pornește din suduri
    for(const w of welds){
      const hz = w.dir === 'h', len = hz ? w.w : w.h;
      for(const sg of w.inner) for(let t = 3 + rand()*6; t < len - 3; t += 6*(0.55 + 0.9*rand())){
        const l = (5 + 16*rand())*L.pucker, sig = 0.45 + 0.65*rand(), amp = (rand() < 0.5 ? 1 : -1)*(0.06 + 0.15*rand())*L.pucker, tl = (rand() - 0.5)*0.5;
        if(hz){ const yb = sg < 0 ? w.y : w.y + w.h, x0 = w.x + t; seg(hm, Wp, Hp, s, x0, yb, x0 + tl*l, yb + sg*l, sig, amp, 1, 0, 1); }
        else { const xb = sg < 0 ? w.x : w.x + w.w, y0 = w.y + t; seg(hm, Wp, Hp, s, xb, y0, xb + sg*l, y0 + tl*l, sig, amp, 1, 0, 1); }
      }
    }
    // maieu: pliurile laterale și cutele care pornesc din colțurile decupajului dintre mânere
    if(g.kind === 'maieu'){
      /* pliurile laterale: burduful e pliat spre interior, linia de pliere e la pliu/2 de margine; până acolo folia e în
         mai multe straturi, așa că se vede o treaptă moale și o muchie fină, ca la o sacoșă reală (fără linii desenate) */
      if(g.G > 0){ const gx = g.G/2;
        for(let py = 0, i = 0; py < Hp; py++) for(let px = 0; px < Wp; px++, i++){ if(mask[i] <= 0) continue; const mxm = (px + 0.5)*is, e = Math.min(mxm, g.W - mxm), k = sm((gx - e)/0.9 + 0.5); if(k > 0) hm[i] = hm[i]*(1 - 0.35*k) + 0.2*k; }
        for(const x of [gx, g.W - gx]){ seg(hm, Wp, Hp, s, x, 2, x + (rand() - 0.5)*1.5, g.H - 9, 0.55, 0.22, 1, 0, 0); } }
      let yc = 0; for(let y = 0; y < g.H*0.6; y += 1) if(maskAt(R, g.W/2, y) > 0.5){ yc = y; break; }
      if(yc > 8){
        let xl = g.W/2, xr = g.W/2; const yr = yc*0.9;
        while(xl > 0 && maskAt(R, xl, yr) < 0.5) xl -= 1; while(xr < g.W && maskAt(R, xr, yr) < 0.5) xr += 1;
        for(const [cx, dir] of [[xl + 2, -1], [xr - 2, 1]]) for(let n = 0; n < 3; n++){
          const an = Math.PI/2 - dir*(0.05 + 0.85*rand()), len = g.H*(0.1 + 0.32*rand());
          seg(hm, Wp, Hp, s, cx, yc*0.97, cx + Math.cos(an)*len, yc*0.97 + Math.sin(an)*len, 0.6 + 1.1*rand(), (0.08 + 0.16*rand())*(rand() < 0.8 ? 1 : -1), 1, (rand() - 0.5)*0.4, 1);
        }
        for(const [a0, a1] of [[g.W*0.04, xl - 4], [xr + 4, g.W*0.96]]) for(let n = 0; n < 1; n++){
          const x = a0 + (a1 - a0)*rand(); seg(hm, Wp, Hp, s, x, 2, x + (rand() - 0.5)*20, yc + g.H*0.08*rand(), 0.7 + rand(), 0.16 + 0.2*rand(), 1, (rand() - 0.5)*0.5, 0);
        }
      }
    }
    // banana: cute scurte din colțurile de jos ale găurii mânerului
    if(g.kind === 'banana'){
      let y0 = 0, y1 = 0; for(let y = 6; y < g.H*0.35; y += 0.5){ const v = maskAt(R, g.W/2, y); if(!y0 && v < 0.5) y0 = y; else if(y0 && v >= 0.5){ y1 = y; break; } }
      if(y0 && y1){ let xl = g.W/2, xr = g.W/2; const ym = (y0 + y1)/2; while(xl > 0 && maskAt(R, xl, ym) < 0.5) xl -= 0.5; while(xr < g.W && maskAt(R, xr, ym) < 0.5) xr += 0.5;
        for(const [cx, dir] of [[xl + 3, -1], [xr - 3, 1]]) for(let n = 0; n < 4; n++){ const an = Math.PI/2 - dir*(0.15 + 0.7*rand()), len = g.H*(0.06 + 0.16*rand()); seg(hm, Wp, Hp, s, cx, y1, cx + Math.cos(an)*len, y1 + Math.sin(an)*len, 0.6 + rand(), 0.15 + 0.22*rand(), 1, (rand() - 0.5)*0.4, 1); } }
    }
    // sacul menajer cu șnur: tivul (folie dublă) și șnurul care se vede în relief prin folie
    if(g.kind === 'menajer' && g.snur){
      const hmm = g.hem, tw = clamp(g.W*0.016, 7, 12), ty = hmm*0.42;
      for(let py = 0, i = 0; py < Hp; py++){ const my = (py + 0.5)*is, k = sm((hmm - my)/0.6 + 0.5); if(k <= 0){ i += Wp; continue; } for(let px = 0; px < Wp; px++, i++) hm[i] = hm[i]*(1 - 0.4*k) + 0.22*k; }
      seg(hm, Wp, Hp, s, -5, ty, g.W + 5, ty + (rand() - 0.5)*2, tw*0.42, 0.75, 0, (rand() - 0.5)*0.02, 0);
    }
    // sudurile: folie presată, plată, cu striațiile fine ale bacurilor de sudură
    for(const w of welds){
      const x0 = Math.max(0, Math.floor((w.x - 0.6)*s)), x1 = Math.min(Wp - 1, Math.ceil((w.x + w.w + 0.6)*s)), y0 = Math.max(0, Math.floor((w.y - 0.6)*s)), y1 = Math.min(Hp - 1, Math.ceil((w.y + w.h + 0.6)*s));
      for(let py = y0; py <= y1; py++){ const my = (py + 0.5)*is; for(let px = x0, i = py*Wp + x0; px <= x1; px++, i++){
        const mxm = (px + 0.5)*is, e = Math.min(mxm - w.x, w.x + w.w - mxm, my - w.y, w.y + w.h - my), k = sm(e/0.45 + 0.5);
        if(k <= 0) continue;
        const rib = 0.03*Math.sin(2*Math.PI*(w.dir === 'h' ? mxm : my)/1.25) + 0.012*Math.sin(2*Math.PI*(w.dir === 'h' ? my : mxm)/0.9);
        hm[i] = hm[i]*(1 - k) + k*(rib - 0.04);
      } }
    }
    // netezire de un pixel (fără zimți), apoi umbrele din văi
    const h1 = blur(hm, Wp, Hp, 1), hb = blur(h1, Wp, Hp, Math.max(2, Math.round(3.5*s)));
    const shade = new Float32Array(N), spec = new Float32Array(N), gx = new Float32Array(N), gy = new Float32Array(N);
    const [Lx, Ly, Lz] = nrm(-0.34, -0.58, 0.74), sp = L.spread, gl = L.gloss, hs = s*0.5, bw = 0.26*sp;
    for(let py = 0, i = 0; py < Hp; py++){
      for(let px = 0; px < Wp; px++, i++){
        if(mask[i] <= 0) continue;
        const l = px > 0 ? h1[i - 1] : h1[i], r = px < Wp - 1 ? h1[i + 1] : h1[i], u = py > 0 ? h1[i - Wp] : h1[i], d = py < Hp - 1 ? h1[i + Wp] : h1[i];
        const hx = (r - l)*hs, hy = (d - u)*hs, nn = 1/Math.sqrt(hx*hx + hy*hy + 1), nx = -hx*nn, ny = -hy*nn, nz = nn;
        gx[i] = hx; gy[i] = hy;
        const dif = Math.max(0, nx*Lx + ny*Ly + nz*Lz)/Lz;
        const ao = clamp(1 - 0.42*(hb[i] - h1[i]), 0.62, 1.06), fall = 1.04 - 0.09*((px/Wp)*0.4 + (py/Hp)*0.6);
        shade[i] = (0.3 + 0.7*dif)*ao*fall;
        // direcția reflectată: ce „vede” folia în oglindă
        const rx = 2*nz*nx, ry = 2*nz*ny;
        const top = sm((0.02 - ry)/bw)*sm((0.62 - Math.abs(rx + 0.08))/(0.3*sp));
        const strip = sm((rx - 0.3)/(0.1*sp))*sm((0.62 - rx)/(0.1*sp))*sm((0.42 - Math.abs(ry))/(0.2*sp));
        spec[i] = gl*(0.62*top + 0.3*strip + 0.025)*(0.85 + 0.15*(px/Wp));
      }
    }
    Object.assign(R, {shade, spec, gx, gy, look:L, welds});
    CACHE.unshift(R); if(CACHE.length > 4) CACHE.pop();
    return R;
  }
  /* folia luminată, cu grafica deformată după relief; art = canvas Wp×Hp (sau null); filmHex = culoarea vizibilă */
  function compose(R, filmHex, art, o = {}){
    const {Wp, Hp, mask, shade, spec, gx, gy} = R, out = mkc(Wp, Hp), ox = out.getContext('2d'), img = ox.createImageData(Wp, Hp), od = img.data;
    const fc = hexRgb(filmHex), wk = relLum(filmHex) > 0.8 ? 0.93 : 1, fr = TOLIN[fc[0] | 0]*wk, fg = TOLIN[fc[1] | 0]*wk, fb = TOLIN[fc[2] | 0]*wk, tr = !!o.tr;   // folia albă nu e alb de hârtie: lasă loc reflexiilor
    const ad = art ? art.getContext('2d').getImageData(0, 0, Wp, Hp).data : null, KD = 2.2*R.s, W1 = Wp - 1, H1 = Hp - 1;
    for(let py = 0, i = 0; py < Hp; py++) for(let px = 0; px < Wp; px++, i++){
      const m = mask[i]; if(m <= 0) continue;
      let r = fr, g = fg, b = fb, a = 0;
      if(ad){
        let sx = px - KD*gx[i], sy = py - KD*gy[i];
        sx = sx < 0 ? 0 : sx > W1 ? W1 : sx; sy = sy < 0 ? 0 : sy > H1 ? H1 : sy;
        const x0 = sx | 0, y0 = sy | 0, x1 = x0 < W1 ? x0 + 1 : x0, y1 = y0 < H1 ? y0 + 1 : y0, fx = sx - x0, fy = sy - y0;
        let ar = 0, ag = 0, ab = 0;
        const tap = (x, y, w) => { const j = (y*Wp + x)*4, al = ad[j + 3]/255*w; if(al > 0){ a += al; ar += TOLIN[ad[j]]*al; ag += TOLIN[ad[j + 1]]*al; ab += TOLIN[ad[j + 2]]*al; } };
        tap(x0, y0, (1 - fx)*(1 - fy)); tap(x1, y0, fx*(1 - fy)); tap(x0, y1, (1 - fx)*fy); tap(x1, y1, fx*fy);
        if(a > 0){ const k = 1 - a; r = r*k + ar; g = g*k + ag; b = b*k + ab; }
      }
      const sh = shade[i], sv = spec[i], j = i*4;
      od[j] = outS(r*sh + sv); od[j + 1] = outS(g*sh + sv); od[j + 2] = outS(b*sh + sv*1.03);
      od[j + 3] = Math.round(255*m*(tr ? 0.42 + 0.58*Math.min(1, a + sv*2) : 1));
    }
    ox.putImageData(img, 0, 0);
    return out;
  }
  /* straturile pentru editor: umbre (multiply) și reflexii (screen), peste folie și peste grafica din canvas */
  function layers(R){
    const {Wp, Hp, mask, shade, spec} = R, mul = mkc(Wp, Hp), scr = mkc(Wp, Hp), mi = mul.getContext('2d').createImageData(Wp, Hp), si = scr.getContext('2d').createImageData(Wp, Hp);
    for(let i = 0, N = Wp*Hp; i < N; i++){
      const m = mask[i]; if(m <= 0) continue; const j = i*4;
      const v = outS(Math.min(1, shade[i])); mi.data[j] = mi.data[j + 1] = mi.data[j + 2] = v; mi.data[j + 3] = Math.round(255*m);
      const w = outS(spec[i]); si.data[j] = si.data[j + 1] = w; si.data[j + 2] = Math.min(255, w + 2); si.data[j + 3] = Math.round(255*m);
    }
    mul.getContext('2d').putImageData(mi, 0, 0); scr.getContext('2d').putImageData(si, 0, 0);
    return {mul, scr};
  }
  return {relief, compose, layers, weldsOf};
})();
