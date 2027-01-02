'use strict'
/* Randările atelierului Ambalab, pe calculator (v3.6). Motorul, texturile și fonturile atelierului stau în pachetul lui
   (Ambalab_7000_Claude: motor.js, render.cjs, glyphs.cjs, textures.json, fonts/), păstrat în afara depozitului public;
   în directorul pachetului: npm install (sharp, opentype.js). Calea pachetului: variabila ATELIER.
     ATELIER=/cale/pachet node tools/atelier_render.cjs thumbs FL 1 1000 assets/foto
        → miniaturile de 384 px (desenate la 1.536 px și micșorate, ca ale atelierului), de ex. folia la rolă (A2-FL-*.webp)
     ATELIER=/cale/pachet node tools/atelier_render.cjs big out.png A2-SM-0101 [1024] [context] [A2-SM-0101]
        → o randare mare (desenată la 2× și micșorată), opțional cu desenul altui șablon pe acest ambalaj (pentru prima pagină,
          vezi tools/homeimg.py) */
const fs = require('fs'), path = require('path')
const AT = process.env.ATELIER; if(!AT) throw Error('Setează ATELIER=calea pachetului atelierului Ambalab.')
const req = m => require(path.join(AT, m))
const sharp = require(path.join(AT, 'node_modules', 'sharp')), A = req('motor.js'), render = req('render.cjs')
const RDES = ['colors','verso','art','sector','brand','line','tag','backLine','layout','font','continuous','scale','delta','phaseX','phaseY','density','lane','seed','pal','base','clear','color','f','rc']
const mod = s => { const [, f, n] = s.split('-'); return A.model(A.ids.indexOf(f), +n - 1) }
const [cmd, ...a] = process.argv.slice(2)
;(async () => {
  if(cmd === 'thumbs'){
    const [fam, first, last, out, big = '1536', small = '384', scene = 'context'] = a, c = A.ids.indexOf(fam)
    fs.mkdirSync(out, {recursive:true})
    for(let n = +first; n <= +last; n++){
      const m = A.model(c, n - 1), f = path.join(out, m.id + '.webp')
      if(fs.existsSync(f) && fs.statSync(f).size) continue
      const src = await render(m, +big, scene !== 'curat' && scene !== 'simplu', scene === 'simplu' || scene === 'fara-tipar', +(scene === 'verso'))
      fs.writeFileSync(f, await sharp(await src.png().toBuffer()).resize(+small, +small, {kernel:'lanczos3'}).webp({quality:85, effort:4}).toBuffer())
      if(n % 50 === 0 || n === +last) console.log(fam, n)
    }
  } else if(cmd === 'big'){
    const [out, id, size = '1024', scene = 'context', from = ''] = a
    let m = mod(id)
    if(from){ const d = mod(from); m = Object.assign({}, m); for(const k of RDES) if(d[k] != null) m[k] = Array.isArray(d[k]) ? d[k].slice() : d[k] }
    const N = +size, src = await render(m, N*2, scene !== 'curat' && scene !== 'simplu', scene === 'simplu' || scene === 'fara-tipar', +(scene === 'verso'))
    await sharp(await src.png().toBuffer()).resize(N, N, {kernel:'lanczos3'}).png().toFile(out)
  } else throw Error('Comenzi: thumbs | big')
})().catch(e => { console.error(e.message || e); process.exitCode = 1 })
