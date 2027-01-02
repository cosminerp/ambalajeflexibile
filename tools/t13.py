# v2.0: vânzarea cap-coadă pe site (server PHP): cod de reducere, OP cu proformă, distribuitor cu plată la termen,
# totaluri identice între pagină și comanda salvată pe server, codul numărat, comanda în lista „de încasat”.
import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys, subprocess, time, json, re, urllib.request, urllib.parse, http.cookiejar
sys.path.insert(0,ROOT + '/tools')
import run
from playwright.async_api import async_playwright
D=ROOT + '/dist/designer-ambalaje'; B='http://127.0.0.1:8093'
srv = subprocess.Popen(['php','-S','127.0.0.1:8093','-t',D], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
cj=http.cookiejar.CookieJar(); op=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
get=lambda p: op.open(B+p).read().decode(); post=lambda p,d: op.open(B+p, urllib.parse.urlencode(d, doseq=True).encode()).read().decode()
post('/admin/', {'p':open(ROOT + '/dist/parola-initiala.txt').read().strip()})
tok=re.search(r'name="csrf" value="([a-f0-9]+)"', get('/admin/?t=coduri&code=nou')).group(1)
post('/admin/', {'csrf':tok,'save_code':1,'old':'','code':'PRIMAVARA','c[type]':'pct','c[value]':'7.5','c[maxUses]':'0','c[minNet]':'0','c[on]':'1','c[ref][name]':'Agent Ion','c[ref][pct]':'3'})
post('/admin/', {'csrf':tok,'save_dist':1,'id':0,'email':'magazin@test.ro','pass':'parola-sigura-9','d[firma]':'Magazin Test SRL','d[cui]':'RO999','d[nume]':'Ana Test','d[tel]':'0722111222','d[disc]':'12','d[pay][]':['op','termen'],'d[termDays]':'45','d[limit]':'200000','d[on]':'1'})
async def route(r):
    if '127.0.0.1:8093' in r.request.url: return await r.continue_()
    return await run.route(r)
async def fill_order(pg, pay):
    await pg.evaluate("location.hash='#cerere'"); await pg.wait_for_timeout(3000)
    for k,v in {'cFirma':'Firma Client SRL','cCui':'RO123','cNume':'Ion Client','cTel':'0722000000','cMail':'client@test.ro','cOras':'Focșani','cAdr':'Str. Test 1'}.items():
        if await pg.locator('#'+k).count(): await pg.fill('#'+k, v)
    await pg.click(f'[data-paym="{pay}"]'); await pg.wait_for_timeout(300)
    await run.sign(pg)
    await pg.check('#cTerms'); await pg.check('#cGdpr'); await pg.wait_for_timeout(2500)
    shown = await pg.evaluate("document.querySelector('.coline.tot b').textContent")
    await pg.click('#crSend'); await pg.wait_for_timeout(9000)
    return shown
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(**run.CHROME,args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':1400,'height':900}, accept_downloads=True); pg=await ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('**/*', route)
        await pg.goto(B+'/'); await pg.wait_for_timeout(2500)
        print('prețuri „de la” pe pagina de start:', await pg.evaluate("[...document.querySelectorAll('.pc .from b')].map(x=>x.textContent).slice(0,5)"))
        await pg.evaluate("document.querySelector('[data-mstart=plic]').click()"); await pg.wait_for_timeout(2500)
        # codul de reducere, în panoul de preț
        await pg.click('.codeb summary'); await pg.fill('[data-codein]', 'primavara'); await pg.click('[data-codeapply]'); await pg.wait_for_timeout(1500)
        print('cod în panou:', await pg.evaluate("[...document.querySelectorAll('#pbox .pb-rows .sub')].map(x=>x.textContent.trim()).join(' | ')"))
        shown = await fill_order(pg, 'op')
        n = await pg.evaluate("location.hash"); print('OP: după trimitere', n, 'total afișat', shown)
        o = json.loads(urllib.request.urlopen(urllib.request.Request(B+'/api/index.php?r=/orders/'+n.split('-')[-1], headers={'X-Eld-Client':await pg.evaluate("JSON.parse(localStorage.getItem('eld_token'))")})).read())['order']
        p = o['price']; calc = round(p['netAfter'] + p['ship'] + p['vat'], 2)
        print('server:', o['status'], o['payMethod'], 'cod', p['code'], '-', p['codeDisc'], 'total', p['total'], 'verificare', calc == p['total'], 'pagina = server:', shown.replace('.','').replace(',','.').replace(' lei','') == f"{p['total']:.2f}")
        print('cod = 7,5% din produse:', abs(p['codeDisc'] - p['net']*0.075) < 0.006)
        async with pg.expect_download(timeout=20000) as dl: await pg.click('#pfDl')
        f = await (await dl.value).path(); print('proforma PDF:', open(f,'rb').read(4) == b'%PDF')
        # distribuitorul: prețul −12%, plata la termen
        await pg.evaluate("location.hash='#editor'"); await pg.wait_for_timeout(1500)
        u0 = await pg.evaluate("ELD.calc ? null : null")
        unit_pub = await pg.evaluate("(async()=>{ const r = await ELD.DB.quote(ELD.jobSpec()); return r.unit; })()")
        await pg.click('#distBtn'); await pg.wait_for_timeout(400); await pg.fill('#dMail', 'magazin@test.ro'); await pg.fill('#dPass', 'parola-sigura-9'); await pg.click('#distF button[type=submit]'); await pg.wait_for_timeout(2500)
        unit_d = await pg.evaluate("(async()=>{ const r = await ELD.DB.quote(ELD.jobSpec()); return r.unit; })()")
        print('distribuitor: insignă', await pg.evaluate("document.querySelector('#distBtn .hbl').textContent"), '| preț', unit_pub, '→', unit_d, 'cu −12%:', abs(unit_d - round(unit_pub*0.88, 4)) < 0.00011)
        await pg.evaluate("(()=>{ const b=[...document.querySelectorAll('[data-codedel]')].find(x=>x.offsetParent); if(b) b.click(); })()"); await pg.wait_for_timeout(1200)
        print('cod peste prețul de distribuitor:', await pg.evaluate("(document.querySelector('#pbox .codeerr')||{}).textContent || 'scos'"))
        shown = await fill_order(pg, 'termen')
        n2 = await pg.evaluate("location.hash"); o2 = json.loads(urllib.request.urlopen(urllib.request.Request(B+'/api/index.php?r=/orders/'+n2.split('-')[-1], headers={'X-Eld-Client':await pg.evaluate("JSON.parse(localStorage.getItem('eld_token'))")})).read())['order']
        print('termen:', o2['status'], o2['payMethod'], 'scadență în zile:', round((o2['pay']['due'] - o2['created'])/864e5), 'distribuitor:', o2['dist']['firma'], 'total', o2['price']['total'], 'afișat', shown)
        lst = get('/admin/?s=termen'); print('admin, de încasat la termen:', o2['id'] in lst)
        cod = get('/admin/?t=coduri'); print('admin, codul numărat:', re.search(r'PRIMAVARA.*?data-l="Folosit" class="r">(\d+)', cod, re.S).group(1))
        print('ERRS', errs[:5])
        await b.close()
asyncio.run(main())
srv.terminate()
