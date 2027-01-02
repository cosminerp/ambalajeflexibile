/* Indexul șabloanelor cu fotografie, pentru paginile publice de pe server (v3.5): afaceri.php, sablon.php, sitemap.php.
   Citește motorul (src/vendor/ambalab2.js) și scrie un JSON mic: cod, nume, slogan, domeniu (cu numele văzut de client), produs, culori, poză în mână.
   Rulare: node tools/seoindex.js server/api/seo-index.json (package.py îl rulează singur). */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
global.window = global;
eval(fs.readFileSync(path.join(R, 'src/vendor/ambalab2.js'), 'utf8'));
const A = global.Ambalab2;
const SECREN = {'Bricolaj și construcții':'Magazine de bricolaj', 'Construcții':'Magazine de bricolaj'};   // ca în src/d4t_tpl.js
const FAM = {0:'plic', 1:'maieu', 2:'banana', 3:'sac', 4:'menajer', 5:'snur', 6:'folie', 7:'coltar'};
const foto = path.join(R, 'assets/foto');
const out = []; let nf = 0;
for(const c of [0, 1, 2, 3, 4, 5, 6, 7]) for(let i = 0; i < 1000; i++){
  const m = A.model(c, i), f = fs.existsSync(path.join(foto, m.id + '.webp')) ? 1 : 0; nf += f;
  out.push([m.id, m.brand, m.line, SECREN[m.sector] || m.sector, FAM[c], m.colors.length, m.hero >= 0 ? 1 : 0, m.w, m.h, m.litri || 0, f]);
}
const dst = process.argv[2] || path.join(R, 'server/api/seo-index.json');
fs.writeFileSync(dst, JSON.stringify({v:2, cols:['id','brand','line','sec','prod','n','hero','w','h','litri','foto'], rows:out}));
console.log(dst, out.length, 'șabloane,', nf, 'cu fotografie,', fs.statSync(dst).size, 'bytes');
