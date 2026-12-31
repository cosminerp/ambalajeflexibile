import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
# navigatorul: variabila ELD_CHROME (calea unui Chrome/Chromium local) sau Chromium-ul instalat de Playwright
CHROME = {'executable_path': _os.environ['ELD_CHROME']} if _os.environ.get('ELD_CHROME') else ({'executable_path': '/usr/bin/google-chrome'} if _os.path.exists('/usr/bin/google-chrome') else {})
import asyncio, sys, json, os
from playwright.async_api import async_playwright
ROOT=ROOT
MAP={'fabric@5.3.0/dist/fabric.min.js':'node_modules/fabric/dist/fabric.min.js','imagetracerjs@1.2.6/imagetracer_v1.2.6.js':'node_modules/imagetracerjs/imagetracer_v1.2.6.js','qrcode-generator@1.4.4/qrcode.js':'node_modules/qrcode-generator/qrcode.js','opentype.js@1.3.4/dist/opentype.min.js':'node_modules/opentype.js/dist/opentype.min.js','jspdf/2.5.1/jspdf.umd.min.js':'node_modules/jspdf/dist/jspdf.umd.min.js','pdf.js/3.11.174/pdf.min.js':'node_modules/pdfjs-dist/build/pdf.min.js','pdf.js/3.11.174/pdf.worker.min.js':'node_modules/pdfjs-dist/build/pdf.worker.min.js','svg2pdf.js@2.2.3/dist/svg2pdf.umd.min.js':'node_modules/svg2pdf.js/dist/svg2pdf.umd.min.js'}
def fontfile(u):
    if '@fontsource/' not in u: return None
    f=os.path.join(ROOT,'test/fonts',u.rsplit('/',1)[1])
    return f if os.path.exists(f) else ''
FAM={'inter':'Inter','montserrat':'Montserrat','poppins':'Poppins','roboto-slab':'Roboto Slab','playfair-display':'Playfair Display','oswald':'Oswald','bebas-neue':'Bebas Neue','anton':'Anton','pacifico':'Pacifico','lobster':'Lobster','dancing-script':'Dancing Script','caveat':'Caveat','archivo-black':'Archivo Black','nunito':'Nunito','raleway':'Raleway','merriweather':'Merriweather','baloo-2':'Baloo 2','shrikhand':'Shrikhand'}
RANGES={'latin':'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD','latin-ext':'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'}
import re as _re
def fontcss():
    out=[]
    for f in sorted(os.listdir(os.path.join(ROOT,'test/fonts'))):
        m=_re.match(r'(.+?)-(latin-ext|latin)-(\d00)-(normal|italic)\.woff$', f)
        if not m or m.group(1) not in FAM: continue
        out.append("@font-face{font-family:'%s';font-style:%s;font-weight:%s;font-display:swap;src:url(https://fonts.local/%s) format('woff');unicode-range:%s}"%(FAM[m.group(1)],m.group(4),m.group(3),f,RANGES[m.group(2)]))
    return '\n'.join(out)
FONTCSS=fontcss()+"\n"+"".join("@font-face{font-family:'Archivo';font-style:normal;font-weight:100 900;font-stretch:62%% 125%%;src:url(https://fonts.local/archivo-%s-wdth-normal.woff2) format('woff2');unicode-range:%s}"%(k,RANGES[k]) for k in ['latin','latin-ext'])
async def route(r):
    u=r.request.url
    for k,v in MAP.items():
        if k in u: return await r.fulfill(path=os.path.join(ROOT,v),content_type='application/javascript')
    ff=fontfile(u)
    if ff: return await r.fulfill(path=ff, content_type='font/woff')
    if ff == '': return await r.fulfill(status=404, body='')
    if 'fonts.local/' in u:
        f=os.path.join(ROOT,'test/fonts',u.rsplit('/',1)[1]); return await r.fulfill(path=f, content_type='font/woff2' if f.endswith('.woff2') else 'font/woff') if os.path.exists(f) else await r.fulfill(status=404, body='')
    if 'fonts.googleapis.com/css' in u: return await r.fulfill(body=FONTCSS,content_type='text/css')
    if 'fonts.g' in u: return await r.fulfill(body='',content_type='text/css')
    if u.startswith('file://'): return await r.continue_()
    return await r.abort()
async def sign(pg):
    await pg.locator('#sigPad').scroll_into_view_if_needed(); await pg.wait_for_timeout(300)
    b = await pg.locator('#sigPad').bounding_box()
    await pg.mouse.move(b['x']+20, b['y']+70); await pg.mouse.down()
    for i in range(24): await pg.mouse.move(b['x']+20+i*10, b['y']+70+((i%6)-3)*9)
    await pg.mouse.up(); await pg.wait_for_timeout(600)
    # v3.0: modelul de exemplu rămas pe ambalaj se tipărește doar cu bifa explicită
    if await pg.query_selector('#cSample'): await pg.check('#cSample')
async def page(pw, w=1400, h=900, mobile=False):
    b=await pw.chromium.launch(**CHROME,args=['--no-sandbox'])
    ctx=await b.new_context(viewport={'width':w,'height':h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile)
    pg=await ctx.new_page(); errs=[]
    pg.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERROR: '+str(e)))
    await pg.route('**/*', route)
    await pg.goto('file://'+ROOT+'/out/index.html'); await pg.wait_for_timeout(1500)
    return b,pg,errs
