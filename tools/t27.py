# v3.4: prima pagină după macheta Ambalab (telefon și calculator): titlul, căutarea, cele 8 produse, categoriile de șabloane
# cu poze, creionul (șablonul în editor), inima (favorite), meniul Ambalaje din antet, galeria pe o categorie, fără derulare laterală
import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys
sys.path.insert(0, ROOT + '/tools')
from run import *
S = '/tmp/shots/'
ok = lambda c, m: print(('OK ' if c else 'GREȘIT ') + m)
async def main():
    _os.makedirs(S, exist_ok=True)
    async with async_playwright() as pw:
        b, pg, errs = await page(pw, 1254, 1000)
        r = await pg.evaluate("""() => ({h1:document.querySelector('.ah-t').innerText.replace(/\\n/g, ' | '), sub:document.getElementById('ahSub').textContent,
          ph:document.getElementById('ahQi').placeholder, tiles:[...document.querySelectorAll('#apGrid .apt .apl')].map(x => x.textContent),
          imgs:[...document.querySelectorAll('#apGrid img')].every(i => i.getAttribute('src')), hero:!!document.getElementById('ahImg').getAttribute('src'),
          cats:[...document.querySelectorAll('#atGrid .atc-n')].map(x => x.textContent), photos:document.querySelectorAll('#atGrid .atc-i img[src]').length,
          font:getComputedStyle(document.querySelector('.ah-t')).fontFamily, logo:!!document.querySelector('.eh-brand svg.alogo'),
          nav:[...document.querySelectorAll('#hnav .hnl')].map(x => x.textContent.trim()), acct:document.getElementById('distBtn').innerText.trim(), proj:document.getElementById('projBtn').hidden})""")
        print(r)
        ok(r['h1'] == 'Tu îl creezi. | Noi îl fabricăm.' and r['sub'] == 'Îl tipărim în fabrica noastră din Vrancea.', 'titlul și textul de sus ca în machetă')
        ok(r['ph'] == 'Găsește modelul afacerii tale', 'căutarea: „Găsește modelul afacerii tale”')
        ok(r['tiles'] == ['Sacoșe maiou','Sacoșe banană','Plicuri de curierat','Saci simpli','Saci menajeri','Saci cu șnur','Colțare','Folie imprimată'] and r['imgs'], 'cele 8 produse, cu poze, în ordinea din machetă')
        ok(r['cats'][:5] == ['Brutărie','Florărie','Fast-food','Magazin online','Băcănie'] and len(r['cats']) == 14 and r['photos'] == 14 and 'Pet shop' not in r['cats'], 'v3.6: 14 categorii de șabloane, cu poze (Pet shop avea doar sigle desenate)')
        ok(r['hero'] and r['logo'] and 'Rubik' in r['font'], 'fundalul cu ambalaje, sigla Ambalab, titlurile în Rubik')
        ok(r['nav'] == ['Ambalaje','Șabloane','Cum funcționează'] and r['acct'] == 'Contul meu' and not r['proj'], 'antetul: Ambalaje, Șabloane, Cum funcționează, Proiectele mele, Contul meu')
        sw = await pg.evaluate("document.documentElement.scrollWidth"); ok(sw <= 1254, f'fără derulare laterală pe calculator ({sw})')
        await pg.screenshot(path=S + 't27_calculator.png')
        # meniul Ambalaje
        await pg.click('#hAmb'); await pg.wait_for_timeout(300)
        n = await pg.evaluate("document.querySelectorAll('#hAmbM a[data-mstart]').length"); ok(n == 8, f'meniul Ambalaje: {n} produse')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        ok(await pg.evaluate("document.getElementById('hAmbM').hidden && document.activeElement.id === 'hAmb'"), 'Escape închide meniul și întoarce focusul')
        # toate categoriile au creion (Pet shop are doar sigle din colecție: se încarcă la derulare)
        await pg.evaluate("document.getElementById('atGrid').scrollIntoView()"); await pg.wait_for_timeout(1800)
        miss = await pg.evaluate("[...document.querySelectorAll('.atc')].filter(c => !c.querySelector('[data-hedit]')).map(c => c.querySelector('.atc-n').textContent)")
        ok(not miss, f'fiecare categorie are creion și inimă ({miss})')
        picks = await pg.evaluate("ELD.CFG.home.cats.filter(c => c.id !== 'petshop').map(c => { const e = ELD.hcatPick(c); return [c.id, e && e.prod, e && e.sec, e && e.src]; })")
        ok(all(p[1] and p[3] == 'm' for p in picks), f'fiecare categorie are un șablon randat pe produsul ei ({picks[:4]}…)')
        # căutarea după afacere, fără diacritice
        await pg.fill('#ahQi', 'brutarie'); await pg.press('#ahQi', 'Enter'); await pg.wait_for_timeout(1500)
        r = await pg.evaluate("({h:location.hash, q:ELD.GAL.q, prod:ELD.GAL.prod, secs:[...new Set([...document.querySelectorAll('#tgGrid .tc small')].map(x => x.textContent))]})")
        ok(r['h'] == '#sabloane' and r['secs'] and all('Brut' in s or 'Patis' in s for s in r['secs']), f'căutarea „brutarie” găsește brutăriile ({r})')
        # categoria
        await pg.evaluate("location.hash='#alege'"); await pg.wait_for_timeout(800)
        await pg.click('.atc-a[data-hcat="florarie"]'); await pg.wait_for_timeout(1500)
        r = await pg.evaluate("({prod:ELD.GAL.prod, chip:(document.querySelector('.tg-catc') || {}).textContent, secs:[...new Set([...document.querySelectorAll('#tgGrid .tc small')].map(x => x.textContent))]})")
        ok(r['prod'] == 'banana' and r['chip'] == 'Florărie' and set(r['secs']) <= {'Florării', 'Flori și plante'}, f'cardul Florărie deschide galeria pe categorie ({r})')
        await pg.click('[data-gcat]'); await pg.wait_for_timeout(500)
        ok(await pg.evaluate("!document.querySelector('.tg-catc') && !ELD.GAL.cat"), 'categoria se scoate din galerie')
        # favoritele
        k = await pg.evaluate("document.querySelector('#tgGrid .tfv').dataset.fav")
        await pg.click('#tgGrid .tfv'); await pg.wait_for_timeout(300)
        await pg.click('[data-gfav]'); await pg.wait_for_timeout(500)
        r = await pg.evaluate("[...document.querySelectorAll('#tgGrid .tc')].map(x => x.dataset.tk)"); ok(r == [k], f'inima salvează șablonul la Favorite ({r})')
        saved = await pg.evaluate("JSON.parse(localStorage.getItem('eld.fav') || '[]')"); ok(k in saved, 'favoritele rămân pe dispozitiv')
        await pg.click('#tgGrid .tfv'); await pg.wait_for_timeout(400)
        ok(await pg.evaluate("!document.querySelector('#tgGrid .tc')"), 'fără inimă, șablonul iese din Favorite')
        await pg.click('[data-gclear]'); await pg.wait_for_timeout(300)
        # inima de pe prima pagină
        await pg.evaluate("location.hash='#alege'"); await pg.wait_for_timeout(800)
        await pg.click('[data-hfav="craciun"]'); await pg.wait_for_timeout(300)
        r = await pg.evaluate("({p:document.querySelector('[data-hfav=craciun]').getAttribute('aria-pressed'), k:ELD.hcatPick(ELD.hcatById('craciun')).k, fav:[...ELD.favSet()]})")
        ok(r['p'] == 'true' and r['k'] in r['fav'], 'inima de pe cardul Crăciun salvează șablonul categoriei')
        # creionul: șablonul categoriei, direct în editor
        await pg.click('[data-hedit="fastfood"]'); await pg.wait_for_timeout(3200)
        r = await pg.evaluate("({h:location.hash, prod:ELD.S.prod, tpl:!!(ELD.S.tpl && ELD.S.tpl.f), sec:(ELD.tplEntry(ELD.S.tpl.f.k) || {}).sec, err:ELD.checks.filter(c => c.l === 'e').map(c => c.t)})")
        ok(r['h'] == '#editor' and r['prod'] == 'maieu' and r['tpl'] and not r['err'], f'creionul Fast-food pune un șablon pe sacoșa maiou, fără erori ({r})')
        # „Personalizează acum” și produsele
        await pg.evaluate("location.hash='#alege'"); await pg.wait_for_timeout(800)
        await pg.click('#ahGo'); await pg.wait_for_timeout(2200)
        ok(await pg.evaluate("location.hash === '#editor' && ELD.S.prod === 'maieu'"), '„Personalizează acum” deschide editorul')
        await pg.evaluate("location.hash='#alege'"); await pg.wait_for_timeout(800)
        await pg.click('.apt[data-hprod="coltar"]'); await pg.wait_for_timeout(1800)
        ok(await pg.evaluate("location.hash === '#sabloane' && ELD.GAL.prod === 'coltar'"), 'v3.6: dala Colțare deschide șabloanele colțarelor')
        await pg.evaluate("location.hash='#alege'"); await pg.wait_for_timeout(800)
        await pg.evaluate("document.querySelector('[data-mstart=coltar]').click()"); await pg.wait_for_timeout(2200)
        ok(await pg.evaluate("location.hash === '#editor' && ELD.S.prod === 'coltar'"), 'meniul Ambalaje → Colțare deschide editorul pe colțar')
        print('ERRS', [e for e in errs if 'PAGEERROR' in e or 'error' in e.lower()][:5])
        await b.close()
        # telefon
        b, pg, errs = await page(pw, 390, 844, mobile=True)
        r = await pg.evaluate("""() => ({vis:[...document.querySelectorAll('#atGrid .atc')].filter(c => getComputedStyle(c).display !== 'none').map(c => c.querySelector('.atc-n').textContent),
          tiles:[...document.querySelectorAll('#apGrid .aps')].map(x => getComputedStyle(x).display !== 'none' ? x.textContent : ''), b2:getComputedStyle(document.querySelector('.ah-b2')).display,
          ph:document.getElementById('ahQi').placeholder, fs:getComputedStyle(document.getElementById('ahQi')).fontSize, all:getComputedStyle(document.querySelector('.at-all .at-s')).display,
          ratio:(() => { const i = document.querySelector('#atGrid .atc.m .atc-i').getBoundingClientRect(); return Math.round(i.width / i.height * 10) / 10; })()})""")
        print(r)
        ok(r['vis'] == ['Brutărie','Florărie','Fast-food','Magazin online','Cofetărie','Magazine de bricolaj','Șaormerie','Crăciun'], 'pe telefon: cele 8 categorii din machetă (v3.5: „Magazine de bricolaj” în loc de „Construcții”)')
        ok(r['tiles'] == ['Maiou','Banană','Plicuri','Saci simpli','Menajeri','Cu șnur','Colțare','Folie'], 'pe telefon: numele scurte ale produselor')
        ok(r['b2'] == 'none' and r['all'] != 'none' and r['ratio'] == 2.0, 'pe telefon: un singur buton sus, „Vezi toate”, pozele late')
        ok(r['fs'] == '16px' and r['ph'] == 'Găsește modelul tău', 'câmpul de căutare are 16 px (fără mărire pe iPhone)')
        sw = await pg.evaluate("document.documentElement.scrollWidth"); ok(sw <= 390, f'fără derulare laterală pe telefon ({sw})')
        await pg.screenshot(path=S + 't27_telefon.png', full_page=True)
        await pg.click('#burger'); await pg.wait_for_timeout(300)
        n = await pg.evaluate("document.querySelectorAll('#navProds a[data-mstart]').length"); ok(n == 8, f'meniul de pe telefon are cele 8 produse ({n})')
        await pg.click('#navProds a[data-mstart="snur"]'); await pg.wait_for_timeout(2200)
        ok(await pg.evaluate("location.hash === '#editor' && ELD.S.prod === 'snur' && !document.getElementById('nav').classList.contains('open')"), 'din meniul de pe telefon: Saci cu șnur deschide editorul')
        print('ERRS', [e for e in errs if 'PAGEERROR' in e][:5])
        await b.close()
asyncio.run(main())
