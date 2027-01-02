/* Fotografiile șabloanelor pentru artifact (v3.6): cele 8.000 de poze (assets/foto/A2-*.webp), împachetate câte 24,
   pe domeniul din motor, în fișiere JSON mici (out/fp/PC-0.json …) cu adresele data: ale pozelor. Artifactul nu poate primi
   8.000 de fișiere separate (cel mult 512 într-o versiune), iar un pachet per domeniu se încarcă o dată pentru mai multe rânduri
   de carduri din galerie. Galeria („Recomandate”) arată șabloanele câte 12 din același domeniu, în ordinea din pachete.
   Rulare: node tools/fotopack.js [out/fp]  (build.py artifact îl cere; site-ul folosește fișierele separate). */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
global.window = global;
eval(fs.readFileSync(path.join(R, 'src/vendor/ambalab2.js'), 'utf8'));
const A = global.Ambalab2;
const N = 24;                                                   // pozele dintr-un pachet (~650 KB); un artifact are cel mult 512 fișiere
const foto = path.join(R, 'assets/foto'), dst = process.argv[2] || path.join(R, 'out/fp');
fs.mkdirSync(dst, {recursive:true});
for(const f of fs.readdirSync(dst)) if(f.endsWith('.json')) fs.unlinkSync(path.join(dst, f));
const index = {v:1, n:N, p:{}};
let files = 0, pics = 0, bytes = 0, miss = 0;
for(let c = 0; c < A.ids.length; c++){
  const fam = A.ids[c], by = new Map();
  for(let i = 0; i < 1000; i++){ const m = A.model(c, i); if(!by.has(m.sector)) by.set(m.sector, []); by.get(m.sector).push(i + 1); }
  let k = 0;
  for(const nums of by.values()) for(let j = 0; j < nums.length; j += N){
    const part = nums.slice(j, j + N), ids = [], d = [];
    for(const n of part){
      const id = `A2-${fam}-${String(n).padStart(4, '0')}`, f = path.join(foto, id + '.webp');
      if(!fs.existsSync(f)){ miss++; continue; }
      ids.push(id); d.push('data:image/webp;base64,' + fs.readFileSync(f).toString('base64'));
    }
    if(!ids.length) continue;
    const name = `${fam}-${k++}`, body = JSON.stringify({ids, d});
    fs.writeFileSync(path.join(dst, name + '.json'), body);
    index.p[name] = ids.map(id => +id.slice(-4));
    files++; pics += ids.length; bytes += body.length;
  }
}
fs.writeFileSync(path.join(dst, 'index.json'), JSON.stringify(index));
console.log(`${dst}: ${files} pachete, ${pics} poze, ${(bytes/1048576).toFixed(1)} MB${miss ? `, ${miss} fără fișier` : ''}`);
