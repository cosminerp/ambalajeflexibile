import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import os, sys, json, base64
R=ROOT
mode = sys.argv[1] if len(sys.argv)>1 else 'demo'   # demo | site | embed | artifact
sh=open(R+'/src/shell.html').read()
order=['d1_config','d1b_art','cartus','d2_stage','d3_tools','d4_mock','d4f_film','d4t_tpl','d5_upload','d6_price','d6b_sheet','d7_ui','d7r_real','d7t_gal','d7s_pasi','d7h_home','d7b_cart','d8_api','d9_main']
app='\n'.join(open(f'{R}/src/{f}.js').read() for f in order if os.path.exists(f'{R}/src/{f}.js'))
icons=open(R+'/src/icons.json').read().replace('</','<\\/')
img={}
for root,_,files in os.walk(R+'/assets'):
    if os.path.basename(root) in ('fonts', 'social'): continue      # social/: imaginile de previzualizare și iconițele, doar din antetul paginii
    foto = os.path.basename(root) == 'foto'
    for f in sorted(files):
        if f.endswith('.json'): continue
        if foto and (f.endswith('.webp') or mode=='demo'): continue   # cele 7.000 de poze ale șabloanelor: adresa se compune în pagină (IMG['foto/'] + cod); varianta demo (un singur fișier) nu le are
        rel=os.path.relpath(os.path.join(root,f), R+'/assets'); k=rel.rsplit('.',1)[0]
        if mode=='demo' and f.endswith('.js'):       # colecția de sigle: conținutul (gzip în base64) direct, ca adresă data:
            t=open(os.path.join(root,f)).read(); img[k]='data:application/gzip;base64,'+t[t.index('"')+1:t.rindex('"')]
        elif mode=='demo':
            mt='image/png' if f.endswith('.png') else 'application/gzip' if f.endswith('.gz') else 'image/webp'
            img[k]=f'data:{mt};base64,'+base64.b64encode(open(os.path.join(root,f),'rb').read()).decode()
        else:
            img[k]='assets/'+rel
pdff={}
for f in ['dm-sans-400','dm-sans-700']:
    fp=R+'/assets/fonts/'+f+'.ttf'
    pdff[f]=('data:font/ttf;base64,'+base64.b64encode(open(fp,'rb').read()).decode()) if mode in ('demo','artifact') else 'assets/fonts/'+f+'.ttf'
img['pdffonts']=pdff
if mode!='demo' and os.path.isdir(R+'/assets/foto'): img['foto/']='assets/foto/'   # pozele „în context” ale șabloanelor (assets/foto/A2-SM-0001.webp …)
# artifactul (v3.6): toate cele 8.000 de poze, câte 10 în pachete JSON (out/fp → assets/fp/, făcute de tools/fotopack.js); site-ul are fișierele separate
if mode=='artifact' and '--files' not in sys.argv:
    img['foto/pk']='assets/fp/'
    if not os.path.exists(R+'/out/fp/index.json') or '--pack' in sys.argv:
        import subprocess; subprocess.run(['node', R+'/tools/fotopack.js', R+'/out/fp'], check=True)
geo=open(R+'/assets/r/geo.json').read()
# motorul celor 8.000 de modele ilustrate (Ambalab2), separat de aplicație; </script> nu apare în el
motor=(open(R+'/src/vendor/ambalab2.js', encoding='utf-8').read()+'\n'+open(R+'/src/vendor/photo.js', encoding='utf-8').read()).replace('</script','<\\/script')   # + motorul foto al atelierului (AmbalabPhoto)
data={'demo':'', 'artifact':'', 'site':'data-api="api/index.php?r="', 'embed':'data-api="api/index.php?r=" data-chrome="0" data-embed="1"'}[mode]
# SEO și rețele sociale (v3.5). Pe site, {{SITE}} e adresa completă a site-ului, pusă de index.php la fiecare cerere
# (linkurile de previzualizare cer adrese complete); în artifact și în varianta demo rămâne relativă.
SITE = '{{SITE}}' if mode in ('site', 'embed') else ''
TITLE = 'Ambalaje personalizate online: plicuri, sacoșe, saci, colțare | Ambalab' if mode in ('site', 'embed') else 'Ambalab · designerul de ambalaje Electric SRL'
DESC = 'Ambalaje personalizate online: plicuri de curierat, sacoșe maiou și banană, saci, colțare și folie imprimată. Peste 7.000 de șabloane editabile, preț pe loc, fabricate în România de Electric.'
def _att(t): return t.replace('&', '&amp;').replace('"', '&quot;').replace('<', '&lt;')
_fav = open(R+'/assets/social/favicon.svg').read() if os.path.exists(R+'/assets/social/favicon.svg') else ''
ico = (f'<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,{base64.b64encode(_fav.encode()).decode()}">' if mode in ('demo', 'artifact') else
       f'<link rel="icon" type="image/svg+xml" href="{SITE}assets/social/favicon.svg">\n<link rel="icon" type="image/png" sizes="32x32" href="{SITE}assets/social/favicon-32.png">\n<link rel="apple-touch-icon" href="{SITE}assets/social/apple-touch-icon.png">\n<link rel="manifest" href="{SITE}manifest.webmanifest">')
ld = {'@context':'https://schema.org', '@graph':[
  {'@type':'Organization', '@id':(SITE or '')+'#electric', 'name':'Electric SRL', 'legalName':'S.C. ELECTRIC S.R.L.', 'url':'https://electricsrl.ro/', 'logo':SITE+'assets/social/icon-512.png', 'foundingDate':'1990',
   'email':'office@electricsrl.ro', 'telephone':'+40 237 22 10 82', 'vatID':'RO1447920',
   'address':{'@type':'PostalAddress', 'streetAddress':'B-dul București nr. 16A', 'postalCode':'620144', 'addressLocality':'Focșani', 'addressRegion':'Vrancea', 'addressCountry':'RO'},
   'sameAs':['https://www.facebook.com/ELECTRICsrl/', 'https://www.instagram.com/electricsrl.ro/', 'https://www.tiktok.com/@electricsrl', 'https://www.youtube.com/@electricsrl']},
  {'@type':'WebSite', '@id':(SITE or '')+'#site', 'name':'Ambalab', 'alternateName':'Ambalab · designerul de ambalaje Electric', 'url':SITE or './', 'inLanguage':'ro-RO', 'publisher':{'@id':(SITE or '')+'#electric'}},
  {'@type':'WebApplication', 'name':'Ambalab', 'url':SITE or './', 'applicationCategory':'DesignApplication', 'operatingSystem':'Orice browser', 'inLanguage':'ro-RO', 'description':DESC, 'publisher':{'@id':(SITE or '')+'#electric'},
   'offers':{'@type':'Offer', 'price':'0', 'priceCurrency':'RON', 'description':'Designerul e gratuit; plătești doar ambalajele comandate.'}}]}
seo = '\n'.join([
  f'<meta name="description" content="{_att(DESC)}">',
  '<meta name="theme-color" content="#4b0fe0">',
  '<meta name="format-detection" content="telephone=no">',
  *([f'<link rel="canonical" href="{SITE}">'] if SITE else []),
  '<meta property="og:type" content="website">', '<meta property="og:site_name" content="Ambalab · Electric SRL">', '<meta property="og:locale" content="ro_RO">',
  '<meta property="og:title" content="Ambalab · Tu îl creezi. Noi îl fabricăm.">', f'<meta property="og:description" content="{_att(DESC)}">',
  *([f'<meta property="og:url" content="{SITE}">'] if SITE else []),
  f'<meta property="og:image" content="{SITE}assets/social/og.jpg">', '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
  '<meta property="og:image:alt" content="Sacoșe și ambalaje personalizate cu șabloane Ambalab: brutărie, bricolaj, florărie, shaormerie, Crăciun, măcelărie">',
  '<meta name="twitter:card" content="summary_large_image">', '<meta name="twitter:title" content="Ambalab · Tu îl creezi. Noi îl fabricăm.">', f'<meta name="twitter:description" content="{_att(DESC)}">', f'<meta name="twitter:image" content="{SITE}assets/social/og.jpg">',
  ico,
  '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace('</', '<\\/') + '</script>'])
out=sh.replace('__TITLE__',TITLE).replace('__SEO__',seo).replace('__FONTS__',open(R+'/src/fonts.css').read()).replace('__STYLE__',open(R+'/src/style.css').read()).replace('__DATA__',data).replace('__ICONS__',icons).replace('__IMG__',json.dumps(img).replace('</','<\\/')).replace('__GEO__',geo).replace('__MOTOR__',motor).replace('__LOGO__',open(R+'/src/logo.svg').read()).replace('__APP__',app)
dst = R+'/out/index.html' if mode=='demo' else R+f'/out/{mode}.html'
os.makedirs(R+'/out', exist_ok=True)              # out/ nu e în depozit: o clonă curată îl creează la prima construire
open(dst,'w').write(out)
print(dst, len(out),'bytes')
