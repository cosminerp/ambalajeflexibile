"""Diagnostic local al interfeței Electric (suita din auditul ChatGPT, revizia e1d47c8), adaptată la v3.0.
Adaptări, cu aceeași cerință de comportament:
  - raster/mare: rezoluția se măsoară pe sursa de producție a fotografiei (originalul, ELD.photoSrcPx),
    nu pe previzualizarea de 520 px din editor, care rămâne doar pentru afișare.
  - aviz: cantitatea implicită este acum minimul real (10.000 la maieu, fără preselectarea unei trepte mai mari,
    cum cere etapa 2), așa că testul alege prima treaptă diferită de cea curentă, nu fix 10.000.
  - sign: când pe ambalaj a rămas modelul de exemplu, bunul de tipar cere bifa explicită „vreau acest model”
    (nicio comandă accidentală cu grafica exemplului); dacă bifa apare, testul o bifează ca un client.
Originalul neschimbat și rezultatele de dinainte se păstrează în afara depozitului."""
import argparse
import asyncio
import base64
import json
import re
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlparse
from playwright.async_api import async_playwright

# Același ordin de concatenare ca în tools/build.py, fără căi fixe.
ORDINE = "d1_config d1b_art cartus d2_stage d3_tools d4_mock d4f_film d4t_tpl d5_upload d6_price d6b_sheet d7_ui d7t_gal d7h_home d7b_cart d8_api d9_main"
# (v3.1) ordinea se verifică față de tools/build.py, ca să nu mai rămână în urmă
try:
    import re as _re
    _b = (Path(__file__).resolve().parent/"build.py").read_text(encoding="utf-8")
    _m = _re.search(r"order=\[([^\]]+)\]", _b)
    if _m: ORDINE = " ".join(x.strip().strip("'\"") for x in _m.group(1).split(","))
except Exception:
    pass
JS = {
    "fabric.min.js": "fabric/dist/fabric.min.js",
    "imagetracer_v1.2.6.js": "imagetracerjs/imagetracer_v1.2.6.js",
    "qrcode.js": "qrcode-generator/qrcode.js",
    "opentype.min.js": "opentype.js/dist/opentype.min.js",
    "jspdf.umd.min.js": "jspdf/dist/jspdf.umd.min.js",
    "pdf.min.js": "pdfjs-dist/build/pdf.min.js",
    "pdf.worker.min.js": "pdfjs-dist/build/pdf.worker.min.js",
    "svg2pdf.umd.min.js": "svg2pdf.js/dist/svg2pdf.umd.min.js",
}
CAMPURI = dict(cFirma="Atelier Demo SRL", cCui="RO000000", cNume="Client Demo",
               cTel="0000000000", cMail="demo@example.com", cOras="Focșani", cAdr="Strada Exemplu 1")


def demo(repo, folder):
    def read(rel):
        return (repo/rel).read_text(encoding="utf-8")
    assets = repo/"assets"
    imgs = {}
    for f in assets.rglob("*"):
        if f.parent.name in ("foto", "social"): continue      # v3.5: fotografiile șabloanelor și imaginile pentru rețele nu intră în varianta demo (ca în build.py)
        if f.is_file() and f.suffix.lower() == ".js" and f.parent.name == "tpl":
            t = f.read_text(encoding="utf-8"); imgs[f.relative_to(assets).with_suffix("").as_posix()] = "data:application/gzip;base64," + t[t.index('"')+1:t.rindex('"')]
        elif f.is_file() and f.suffix.lower() in {".webp", ".png"}:
            key = f.relative_to(assets).with_suffix("").as_posix()
            imgs[key] = "data:image/" + f.suffix[1:] + ";base64," + base64.b64encode(f.read_bytes()).decode()
    html = read("src/shell.html")
    for marker, data in {
        "__DATA__": "", "__STYLE__": read("src/style.css"), **({"__FONTS__": read("src/fonts.css")} if (repo/"src/fonts.css").is_file() else {}),
        "__ICONS__": read("src/icons.json").replace("</",r"<\/"),
        "__IMG__": json.dumps(imgs).replace("</",r"<\/"),
        "__GEO__": read("assets/r/geo.json"),
        **({"__MOTOR__": (read("src/vendor/ambalab2.js") + "\n" + (read("src/vendor/photo.js") if (repo/"src/vendor/photo.js").is_file() else "")).replace("</script", r"<\/script")} if (repo/"src/vendor/ambalab2.js").is_file() else {}),
        **({"__LOGO__": read("src/logo.svg")} if (repo/"src/logo.svg").is_file() else {}),
        "__APP__": "\n".join(read("src/"+name+".js") for name in ORDINE.split()),
    }.items():
        if marker not in html:
            raise ValueError(f"Lipsește marcajul {marker}. Verifică versiunea.")
        html = html.replace(marker, data)
    dest = folder/"index.html"
    dest.write_text(html, encoding="utf-8")
    return dest


def routes(repo, html):
    libs = {k:repo/"node_modules"/v for k,v in JS.items()}
    fonts = {f.name:f for f in (repo/"test/fonts").glob("*.woff*")}
    for f in [*libs.values(), *(repo/"test/fonts"/f"archivo-{s}-wdth-normal.woff2"
                               for s in ["latin","latin-ext"])]:
        if not f.is_file():
            raise FileNotFoundError(f"Lipsește {f.relative_to(repo)}. Vezi README.md.")
    css = []
    for name in fonts:
        m = re.fullmatch(r"(.+?)-(latin|latin-ext)-(\d00|wdth)-(normal|italic)\.woff2?",name)
        if not m:
            continue
        fam,sub,weight,style = m.groups()
        family = fam.replace("-"," ").title()
        weight = "100 900;font-stretch:62% 125%" if weight == "wdth" else weight
        chars = "U+0000-00FF,U+2000-206F" if sub=="latin" else "U+0100-024F,U+1E00-1EFF"
        css.append(f"@font-face{{font-family:'{family}';font-weight:{weight};font-style:{style};"
                   f"src:url('https://fonts.invalid/{name}');unicode-range:{chars};}}")
    async def route(r):
        url = urlparse(r.request.url)
        name = url.path.rsplit("/",1)[-1]
        if r.request.url.split("#")[0] == html.as_uri():
            return await r.fulfill(path=html,content_type="text/html; charset=utf-8")
        if url.hostname == "fonts.googleapis.com":
            return await r.fulfill(body="\n".join(css), content_type="text/css")
        if url.hostname in ("cdn.jsdelivr.net","cdnjs.cloudflare.com") and name in libs:
            return await r.fulfill(path=libs[name],content_type="application/javascript")
        if url.hostname in ("cdn.jsdelivr.net","fonts.invalid") and name in fonts:
            return await r.fulfill(path=fonts[name], content_type="font/"+fonts[name].suffix[1:],
                                   headers={"Access-Control-Allow-Origin":"*"})
        await r.abort()
    return route


async def edit(p, kind="maieu"):
    await p.evaluate(f"document.querySelector('[data-mstart={kind}]').click()")
    await p.wait_for_function("() => location.hash==='#editor' && document.querySelector('#buyInfo').innerText.includes('lei')")
    await p.wait_for_timeout(1150)


async def checkout(p):
    await p.click("#btnOrder")
    await p.wait_for_function("""() => location.hash==='#cerere' &&
        document.querySelector('#batImg')?.naturalWidth>0 && document.querySelector('#crSend')""")
    await p.wait_for_timeout(600)


async def sign(p, details=True):
    if details:
        for i,v in CAMPURI.items():
            await p.fill("#"+i,v)
        await p.click('[data-paym="card"]')
        await p.wait_for_timeout(1100)
    await p.locator("#sigPad").scroll_into_view_if_needed()
    await p.wait_for_timeout(350)
    a = await p.locator("#sigPad").bounding_box()
    await p.mouse.move(a["x"]+20,a["y"]+70)
    await p.mouse.down()
    for i in range(24):
        await p.mouse.move(a["x"]+20+i*10,a["y"]+70+((i%6)-3)*9)
    await p.mouse.up()
    await p.wait_for_selector("#sigW.on")
    if details:
        await p.check("#cTerms")
        await p.check("#cGdpr")
        if await p.locator("#cSample").count():
            await p.check("#cSample")
    await p.wait_for_timeout(650)


async def remember(p):
    # Comparăm doar partea superioară a documentului. Ora semnării se poate schimba.
    await p.evaluate("""() => {
        window.portiuneAviz = () => {
            const img = document.querySelector('#batImg'), c = document.createElement('canvas');
            c.width = img.naturalWidth; c.height = Math.floor(img.naturalHeight*0.70);
            c.getContext('2d').drawImage(img, 0, 0);
            return c.toDataURL();
        };
        window.avizInitial = window.portiuneAviz();
    }""")


async def receipt(p):
    return await p.evaluate("""() => ({proiect:ELD.CUR.id,produs:ELD.S.prod,cantitate:ELD.S.qty,
        imagineVeche:window.avizInitial===window.portiuneAviz(),
        semnatura:document.querySelector('#sigW').classList.contains('on'),
        termeni:document.querySelector('#cTerms').checked, acord:document.querySelector('#cGdpr').checked})""")


async def aviz(p, note, shot):
    await edit(p)
    await checkout(p)
    await sign(p,False)
    await remember(p)
    before = await receipt(p)
    await p.click('a[href="#editor"]:visible')
    await p.wait_for_timeout(850)
    await p.click('tr[data-q]:not(.on)')
    await p.wait_for_timeout(1100)
    await checkout(p)
    after = await receipt(p)
    if before["cantitate"] == after["cantitate"]:
        raise ValueError("Alege o cantitate diferită de cea implicită.")
    note("Modificare cantitate după semnare", after["semnatura"] or after["imagineVeche"],
         initial=before["cantitate"], dupa=after)
    await p.locator("#batOpen").scroll_into_view_if_needed()
    await shot("aviz-cantitate")


async def proiect(p, note, shot):
    await edit(p)
    await checkout(p)
    await sign(p)
    await remember(p)
    before = await receipt(p)
    await p.click("#crSend")
    await p.click("#plDemo",timeout=30000)
    await p.wait_for_function("() => location.hash.startsWith('#comanda-')")
    await p.locator('a[href="#proiecte"]:visible').first.click()
    await p.wait_for_timeout(650)
    await p.locator('a[href="#alege"]:visible').first.click()
    await edit(p,"plic")
    await checkout(p)
    after = await receipt(p)
    if before["proiect"] == after["proiect"] or after["produs"]!="plic":
        raise ValueError("Nu s-a schimbat proiectul.")
    note("Transfer între proiecte", any(after[k] for k in ("semnatura","imagineVeche","termeni","acord")),
         initial=before["proiect"], dupa=after)
    await p.locator("#batOpen").scroll_into_view_if_needed()
    await shot("aviz-alt-proiect")


async def pret(p, note, shot):
    await edit(p)
    before = await p.inner_text("#buyInfo")
    await p.evaluate("""()=>{window.cereri=0; ELD.DB.quote=async()=>{
        window.cereri++; throw new Error('test de ofertare')}}""")
    await p.click('tr[data-q="10000"]')
    await p.wait_for_timeout(1150)
    if await p.evaluate("window.cereri") < 1:
        raise ValueError("Eroarea de ofertare nu a fost injectată.")
    after = await p.inner_text("#buyInfo")
    send = False
    summary = ""
    if await p.is_enabled("#btnOrder"):
        await p.click("#btnOrder")
        await p.wait_for_timeout(2000)
        if await p.locator("#crSend:visible").count():
            summary = await p.inner_text("#crSum")
            send = await p.is_enabled("#crSend")
    await shot("pret-expirat")
    note("Preț după eșecul recalculării",send, inainte=before,dupa=after,checkout=summary,plataActiva=send)


async def transport(p,note,shot):
    await edit(p)
    await checkout(p)
    await p.evaluate("""()=>{window.esec=0; ELD.DB.ship=async()=>{
        window.esec++; throw new Error('test de transport')}}""")
    await p.fill("#cOras","Focșani")
    await p.wait_for_timeout(5200)
    if await p.evaluate("window.esec") < 1:
        raise ValueError("Eroarea de transport nu a fost injectată.")
    label = await p.inner_text("#crSend")
    note("Transport după eroare", "Calculăm" in label or await p.is_enabled("#crSend"),
         buton=label, rezumat=await p.inner_text("#crSum"))
    await shot("transport")


async def png(p,w,h):
    await p.evaluate("""([w,h])=>{
        const c=document.createElement('canvas');c.width=w;c.height=h;
        const x=c.getContext('2d');x.fillStyle='#FFFFFF';x.fillRect(0,0,w,h);
        x.fillStyle='#124699';x.fillRect(20,25,w-40,h-78);
        c.toBlob(blob=>{
            const dt=new DataTransfer();dt.items.add(new File([blob],'test.png',{type:'image/png'}));
            const input=document.querySelector('#fileIn');input.files=dt.files;
            input.dispatchEvent(new Event('change',{bubbles:true}));
        });
    }""",[w,h])
    q = p.locator("#dlgB .qual:visible")
    await q.wait_for()
    await p.wait_for_timeout(550)
    return await q.inner_text(), "g" in (await q.get_attribute("class")).split()


async def dpi(p,note,shot):
    await edit(p,"plic")
    for d in [279,280,299,300]:
        width=round(d*180/25.4)
        txt,green=await png(p,width,268)
        if f"{d} dpi" not in txt:
            raise ValueError("S-a schimbat dimensiunea de referință de 180 mm. Adaptează datele.")
        note(f"Încărcare la {d} dpi", green != (d>=300),latimePx=width,verde=green,mesaj=txt)
        await shot(f"dpi-{d}")
        await p.click("#upCancel")


async def raster(p,note,shot,large=False):
    await edit(p,"plic")
    txt,_=await png(p,3200 if large else 531,1024 if large else 268)
    await p.click('[data-um="cmyk"]')
    await p.wait_for_selector("#upOut .plates")
    await p.wait_for_timeout(550)
    if await p.is_disabled("#upAdd"):
        note("Aplicare imagine blocată",None,mesaj=txt)
        return
    await p.click("#upAdd")
    await p.wait_for_timeout(1200)
    context = await p.evaluate("""()=>({
        mesaj:document.querySelector('#ctx .qual')?.innerText,
        latimePx:(o => o ? (ELD.photoSrcPx ? ELD.photoSrcPx(o).w : o.width) : null)(ELD.C.f.getActiveObject()),
        latimeMm:ELD.C.f.getActiveObject()?.getScaledWidth(),
        verificari:document.querySelector('#ckline').innerText})""")
    if not context.get("latimePx") or not context.get("latimeMm"):
        raise ValueError("Imaginea procesată nu este selectată.")
    finalDpi = context["latimePx"] * 25.4 / context["latimeMm"]
    await shot("raster-" + ("mare" if large else "mic"))
    note("Raster mare după conversie" if large else "Raster slab declarat bun",
         finalDpi < 300 and "Gata de tipar" in context["verificari"],
         initial=txt,dupa=context,dpiCalculat=round(finalDpi,2))
    if large or finalDpi>=300 or await p.is_disabled("#btnOrder"):
        return
    await checkout(p)
    await sign(p)
    if await p.is_enabled("#crSend"):
        await p.click("#crSend")
    try:
        await p.wait_for_selector("#plDemo:visible",timeout=18000)
        reached=True
    except TimeoutErrorPW:
        reached=False
    note("Raster sub prag ajuns la plata demonstrativă", True if reached else None,
         ecran=await p.evaluate("location.hash"))
    await shot("raster-plata")


async def mare(p,note,shot):
    await raster(p,note,shot,large=True)


async def verso(p,note,shot):
    await edit(p)
    async def state():
        return await p.evaluate("""()=>({tipar:ELD.S.verso,obiecte:ELD.C.b.getObjects().length,
            dialog:document.querySelector('#dlg').open,pret:document.querySelector('#buyInfo').innerText,
            pretVizibil:document.querySelector('#buyInfo').getBoundingClientRect().width>0})""")
    before=await state()
    xy=await p.evaluate("""()=>{
        const c=ELD.C.f, o=c.getObjects().find(x=>x.kind!=='legal'),a=c.upperCanvasEl.getBoundingClientRect();
        const pt=fabric.util.transformPoint(o.getCenterPoint(),c.viewportTransform);
        return [a.left+pt.x,a.top+pt.y]}""")
    await p.touchscreen.tap(*xy)
    await p.tap("#oOther")
    await p.wait_for_timeout(1300)
    after=await state()
    note("Prima copiere pe verso",None,inainte=before,dupa=after)
    await shot("verso")
    if not after["tipar"] or after["dialog"]:
        return
    if await p.locator("#sheetDone").is_visible():
        await p.click("#sheetDone")
    await p.wait_for_timeout(650)
    await p.tap("#vchk")
    await p.wait_for_timeout(1250)
    off=await state()
    await p.tap("#vchk")
    await p.wait_for_timeout(1250)
    again=await state()
    note("Păstrarea elementului la debifare și rebifare",
         again["obiecte"] != after["obiecte"] or not again["tipar"],debifat=off,rebifat=again)


async def salvare(p,note,shot):
    await edit(p)
    await p.wait_for_timeout(1500)
    for name,delay in [("Proiect A",200),("Proiect B",2500)]:
        await p.fill("#pName",name)
        await p.wait_for_timeout(delay)
        await p.reload()
        await p.wait_for_function("() => !!window.ELD && location.hash==='#editor' && ELD.S && ELD.S.prod")
        await p.wait_for_timeout(2300)
        current=await p.input_value("#pName")
        note(f"Reîncărcare după {delay} ms",current!=name,asteptat=name,gasit=current)
    await p.evaluate("""()=>{ELD.DB.saveProject=async()=>{throw new Error('test de salvare')}}""")
    await p.fill("#pName","Proiect C")
    await p.wait_for_timeout(2200)
    s=await p.evaluate("""async()=>({curent:ELD.S.name,copieLocala:JSON.parse(localStorage.getItem('eld_cur'))?.d?.S?.name,
        lista:(await ELD.DB.listProjects()).map(p=>p.name),
        indicator:document.querySelector('#savedSt').innerText,opacitate:getComputedStyle(document.querySelector('#savedSt')).opacity,
        mesaj:document.querySelector('#toast').innerText})""")
    note("Eșec de salvare simulat",None,**s)
    await shot("salvare")


async def mobil(p,note,shot):
    await edit(p)
    await p.click("#vchk")
    await p.wait_for_timeout(850)
    for w,h in [(320,568),(320,640),(320,768),(360,640),(360,800),(375,667),
                (390,844),(412,915),(640,360),(768,1024),(820,1180),(1024,768),
                (1280,720),(1366,768),(1440,900),(1920,1080)]:
        await p.set_viewport_size(dict(width=w,height=h))
        await p.wait_for_timeout(580)
        r=await p.evaluate("""()=>{
            const v=ELD.VIEW(),g=ELD.geo(),order=document.querySelector('#btnOrder'),txt=document.createRange();
            txt.selectNodeContents(order);
            return {latime:Math.round(g.W*v.z*10)/10,inaltime:Math.round(g.H*v.z*10)/10,
                    buton:order.getBoundingClientRect().width,text:txt.getBoundingClientRect().width,
                    pagina:document.documentElement.scrollWidth,mod:ELD.VWM,
                    fata:document.querySelector('#sideF').getBoundingClientRect().height,
                    zoom:document.querySelector('#zin').getBoundingClientRect().height};
        }""")
        if r["mod"]!="both":
            raise ValueError("Nu sunt active ambele fețe.")
        bad=r["latime"]<=0 or r["inaltime"]<=0 or r["buton"]+1<r["text"] or r["pagina"]>w
        note(f"Ambele fețe {w} × {h}",bad,**r)
        if bad or w==390:
            await shot(f"mobil-{w}-{h}")


async def formular(p,note,shot):
    await edit(p)
    await checkout(p)
    await p.click("#crSend")
    await p.wait_for_timeout(850)
    r=await p.evaluate("""()=>({mesaj:document.querySelector('#crErr').innerText,
        focus:document.activeElement.id,primulCamp:document.querySelector('#cFirma').getBoundingClientRect().y,
        campuriMarcate:document.querySelectorAll('[aria-invalid=true]').length})""")
    note("Formular gol la 320 px",None,**r)
    await shot("formular")


CAZURI = dict(aviz=aviz,proiect=proiect,pret=pret,transport=transport,dpi=dpi,
              raster=raster,mare=mare,verso=verso,salvare=salvare,mobil=mobil,formular=formular)
MOBILE = {"mobil":(320,568),"verso":(390,844),"formular":(320,640)}


async def main(args):
    repo=args.repo.resolve()
    rows=[]
    with tempfile.TemporaryDirectory() as tmp:
        html = repo/"out/index.html" if args.build else demo(repo,Path(tmp))
        if not html.is_file() or re.search(r"<div[^>]*\bdata-api\s*=",html.read_text(encoding="utf-8")):
            raise ValueError("Este permis numai buildul demonstrativ, fără data-api.")
        route=routes(repo,html)
        if args.capturi:
            args.capturi.mkdir(exist_ok=True,parents=True)
        async with async_playwright() as pw:
            browser=await pw.chromium.launch(executable_path=args.chromium)
            async def run(case):
                def note(name,bad,**props):
                    status="observație" if bad is None else "reprodus" if bad else "trecut"
                    if props.pop("_err",False):
                        status="neconcludent"
                    rows.append(dict(caz=case,proba=name,rezultat=status,detalii=props))
                    print(f"[{status}] {case} / {name} {json.dumps(props,ensure_ascii=False)}",flush=True)
                w,h=MOBILE.get(case,(1440,900))
                ctx=await browser.new_context(viewport=dict(width=w,height=h),is_mobile=case in MOBILE,
                                              has_touch=case in MOBILE,locale="ro-RO",service_workers="block",offline=True)
                await ctx.route("**/*",route)
                p=await ctx.new_page()
                p.set_default_timeout(16000)
                errors=[]
                p.on("pageerror",lambda e: errors.append(str(e)))
                async def shot(label):
                    if args.capturi:
                        await p.screenshot(path=args.capturi/(label+".png"))
                try:
                    await p.goto(html.as_uri())
                    await p.wait_for_function("() => !!window.ELD && ELD.S && ELD.S.prod")
                    if not await p.evaluate("()=>ELD.DB.remote===false"):
                        raise ValueError("Pagina nu e în mod demonstrativ.")
                    await p.wait_for_timeout(1100)
                    await CAZURI[case](p,note,shot)
                except Exception as e:
                    note("Scenariu incomplet",None,_err=True,mesaj=str(e)[:500])
                finally:
                    if errors:
                        note("Excepții JavaScript",True,mesaje=errors[:5])
                    await ctx.close()
            cases=args.caz or list(CAZURI)
            for i in range(0,len(cases),args.paralel):
                await asyncio.gather(*(run(c) for c in cases[i:i+args.paralel]))
            await browser.close()
    counts={s:sum(r["rezultat"]==s for r in rows) for s in ["reprodus","trecut","observație","neconcludent"]}
    print(counts)
    if args.json:
        args.json.write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding="utf-8")
    return 2 if counts["neconcludent"] else int(counts["reprodus"]>0)


if __name__=="__main__":
    from playwright.async_api import TimeoutError as TimeoutErrorPW
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo",type=Path,default=Path.cwd(),help="Rădăcina copiei de lucru")
    parser.add_argument("--build",action="store_true",help="Folosește out/index.html deja construit")
    parser.add_argument("--chromium",help="Calea către executabilul Chromium local")
    parser.add_argument("--caz",choices=list(CAZURI),action="append",help="Repetă opțiunea pentru mai multe probe")
    parser.add_argument("--paralel",type=int,choices=[1,2,3,4],default=1)
    parser.add_argument("--capturi",type=Path,help="Director pentru capturi PNG locale")
    parser.add_argument("--json",type=Path,help="Raport local JSON")
    args=parser.parse_args()
    if hasattr(sys.stdout,"reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    try:
        sys.exit(asyncio.run(main(args)))
    except Exception as exc:
        print("Test oprit.",str(exc)[:700],file=sys.stderr)
        sys.exit(2)
