# Pregătește biblioteca de șabloane din materialele primite de la Electric (în afara depozitului):
#   python3 tools/tpl_build.py <Ambalab_7000_Claude.zip> <Ambalab_6_colectii.html>
# Scrie: src/vendor/ambalab2.js (motorul celor 8.000 de modele ilustrate, neschimbat),
#        src/vendor/licente-fonturi.txt (licențele SIL OFL ale fonturilor din motor),
#        assets/tpl/c0…c5.js (cele 600 de sigle, câte 100 pe familie: JSON cu SVG compactat, gzip, apoi base64 într-un
#        fișier .js, ca să fie servit ca fișier al paginii oriunde: pe server, în artefact și pentru vizitatorii fără cont).
# Arhiva și fișierul HTML rămân în afara depozitului public.
import sys, os, re, json, gzip, base64, zipfile, io
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
zpath, hpath = sys.argv[1], sys.argv[2]
z = zipfile.ZipFile(zpath)
motor = z.read('motor.js').decode('utf-8')
os.makedirs(ROOT + '/src/vendor', exist_ok=True)
open(ROOT + '/src/vendor/ambalab2.js', 'w', encoding='utf-8').write(motor)
lic = []
for n in sorted(z.namelist()):
    if n.startswith('fonts/') and n.endswith('.txt'):
        lic.append('==== ' + n[6:] + ' ====\n' + z.read(n).decode('utf-8', 'replace').strip() + '\n')
open(ROOT + '/src/vendor/licente-fonturi.txt', 'w', encoding='utf-8').write(
    'Fonturile incluse în motorul de modele (DM Sans, Fraunces, Oswald, Lora, Space Grotesk) sunt distribuite sub licența SIL Open Font License 1.1.\n\n' + '\n'.join(lic))

s = open(hpath, encoding='utf-8').read()
i = s.find('const reels='); j = s.find('{', i)
depth = 0; k = j; inq = False
while k < len(s):
    ch = s[k]
    if inq:
        if ch == '\\': k += 2; continue
        if ch == '"': inq = False
    elif ch == '"': inq = True
    elif ch == '{': depth += 1
    elif ch == '}':
        depth -= 1
        if depth == 0: break
    k += 1
reels = json.loads(s[j:k+1])
num = re.compile(r'-?\d+\.\d{4,}')
def rnd(mo):
    v = round(float(mo.group(0)), 3)
    t = ('%.3f' % v).rstrip('0').rstrip('.')
    return '0' if t in ('-0', '') else t
def mini(svg):
    svg = re.sub(r'\s(role|aria-label)="[^"]*"', '', svg)
    svg = num.sub(rnd, svg)
    svg = re.sub(r'>\s+<', '><', svg)
    svg = re.sub(r'\s{2,}', ' ', svg)
    return svg
KEEP = ['id','brand','sector','style','colors','base','color','inner','w','h','litri','pliu','gauge','polymer','material','rc','clear','draw','drawhex','scl','centre']
os.makedirs(ROOT + '/assets/tpl', exist_ok=True)
tot_raw = tot_gz = 0
for c in range(6):
    d = json.loads(gzip.decompress(base64.b64decode(reels['c%d' % c])).decode('utf-8'))
    items = []
    for m, svg in zip(d['models'], d['svg']):
        it = {k: m[k] for k in KEEP if k in m and m[k] not in ('', None)}
        it['scl'] = round(it.get('scl', .75), 3); it['centre'] = round(it.get('centre', .55), 3)
        it['svg'] = mini(svg)
        items.append(it)
    raw = json.dumps(items, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    gz = gzip.compress(raw, 9, mtime=0)
    js = '/* Ambalab · colecția de sigle, familia %d (JSON, gzip, base64). Generat de tools/tpl_build.py */\n(globalThis.AMBALAB_SIGLE=globalThis.AMBALAB_SIGLE||{})[%d]="%s";\n' % (c, c, base64.b64encode(gz).decode())
    open(ROOT + '/assets/tpl/c%d.js' % c, 'w').write(js)
    old = ROOT + '/assets/tpl/c%d.json.gz' % c
    if os.path.exists(old): os.remove(old)
    tot_raw += len(raw); tot_gz += len(gz)
    print('c%d' % c, len(items), 'modele', len(raw), '->', len(gz), 'octeți')
print('total', tot_raw, '->', tot_gz)
