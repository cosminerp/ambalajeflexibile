import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import os, sys, json, base64
R=ROOT
mode = sys.argv[1] if len(sys.argv)>1 else 'demo'   # demo | site | embed | artifact
sh=open(R+'/src/shell.html').read()
order=['d1_config','d1b_art','cartus','d2_stage','d3_tools','d4_mock','d4f_film','d4t_tpl','d5_upload','d6_price','d6b_sheet','d7_ui','d7t_gal','d7h_home','d7b_cart','d8_api','d9_main']
app='\n'.join(open(f'{R}/src/{f}.js').read() for f in order if os.path.exists(f'{R}/src/{f}.js'))
icons=open(R+'/src/icons.json').read().replace('</','<\\/')
img={}
for root,_,files in os.walk(R+'/assets'):
    if os.path.basename(root) == 'fonts': continue
    for f in sorted(files):
        if f.endswith('.json'): continue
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
geo=open(R+'/assets/r/geo.json').read()
# motorul celor 8.000 de modele ilustrate (Ambalab2), separat de aplicație; </script> nu apare în el
motor=open(R+'/src/vendor/ambalab2.js', encoding='utf-8').read().replace('</script','<\\/script')
data={'demo':'', 'artifact':'', 'site':'data-api="api/index.php?r="', 'embed':'data-api="api/index.php?r=" data-chrome="0" data-embed="1"'}[mode]
out=sh.replace('__FONTS__',open(R+'/src/fonts.css').read()).replace('__STYLE__',open(R+'/src/style.css').read()).replace('__DATA__',data).replace('__ICONS__',icons).replace('__IMG__',json.dumps(img).replace('</','<\\/')).replace('__GEO__',geo).replace('__MOTOR__',motor).replace('__LOGO__',open(R+'/src/logo.svg').read()).replace('__APP__',app)
dst = R+'/out/index.html' if mode=='demo' else R+f'/out/{mode}.html'
os.makedirs(R+'/out', exist_ok=True)              # out/ nu e în depozit: o clonă curată îl creează la prima construire
open(dst,'w').write(out)
print(dst, len(out),'bytes')
