"""Imaginile pentru rețele sociale și iconițele site-ului (v3.5), din sigla Ambalab și din fotografiile șabloanelor.
   assets/social/og.jpg (1200×630, previzualizarea linkului pe Facebook, WhatsApp, LinkedIn, X),
   favicon.svg, favicon-32.png, apple-touch-icon.png (180), icon-192.png, icon-512.png, icon-512-maskable.png.
   Rulare: python3 tools/social.py (le regenerează; sunt în depozit, derivate din brand/ și assets/foto/)."""
import os, io, tempfile
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from fontTools.ttLib import TTFont

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(R, 'assets', 'social'); os.makedirs(OUT, exist_ok=True)
VIOLET, VIOLET2, GOLD, INK = (75, 15, 224), (58, 8, 181), (253, 192, 17), (20, 18, 28)

def ttf(woff2):
    t = TTFont(woff2); t.flavor = None
    p = os.path.join(tempfile.gettempdir(), os.path.basename(woff2).replace('.woff2', '.ttf')); t.save(p); return p
# Rubik (titlurile site-ului): subsetul latin + subsetul românesc (ă ș ț), câte o literă din fontul care o are
def rubik(w, size):
    fl, fr = ttf(f'{R}/assets/fonts/rubik-{w}-latin.woff2'), ttf(f'{R}/assets/fonts/rubik-{w}-ro.woff2')
    return ImageFont.truetype(fl, size), ImageFont.truetype(fr, size), set(TTFont(fl).getBestCmap())
def text(d, xy, s, fonts, fill):
    fl, fr, cm = fonts; x, y = xy
    for ch in s:
        f = fl if ord(ch) in cm or ch == ' ' else fr
        d.text((x, y), ch, font=f, fill=fill); x += f.getlength(ch)
    return x
def width(s, fonts):
    fl, fr, cm = fonts; return sum((fl if ord(ch) in cm or ch == ' ' else fr).getlength(ch) for ch in s)
def rounded(im, r):
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, im.size[0] - 1, im.size[1] - 1), r, fill=255)
    o = im.convert('RGBA'); o.putalpha(m); return o

# ---------- og.jpg ----------
W, H = 1200, 630
og = Image.new('RGB', (W, H), VIOLET)
g = Image.new('L', (W, H)); gd = ImageDraw.Draw(g)
for x in range(W): gd.line([(x, 0), (x, H)], fill=int(255 * min(1, x / W) ** 1.6))
og = Image.composite(Image.new('RGB', (W, H), VIOLET2), og, g)
d = ImageDraw.Draw(og)
logo = Image.open(f'{R}/brand/ambalab-logo-violet-alb.png').convert('RGB')
lw = 330; logo = logo.resize((lw, round(logo.height * lw / logo.width)), Image.LANCZOS)
og.paste(logo, (58, 58))
f1, f2 = rubik(800, 58), rubik(500, 24)
text(d, (62, 196), 'Tu îl creezi.', f1, (255, 255, 255))
text(d, (62, 266), 'Noi îl fabricăm.', f1, GOLD)
assert width('Noi îl fabricăm.', f1) < 470, width('Noi îl fabricăm.', f1)
for i, l in enumerate(['Ambalaje personalizate online:', 'plicuri, sacoșe, saci, colțare, folie.', 'Peste 7.000 de șabloane editabile.', 'Fabricat în România din 1990.']):
    text(d, (64, 370 + i * 35), l, f2, (236, 228, 255))
photos = ['A2-SM-0001', 'A2-SB-0004', 'A2-SB-0049', 'A2-CS-0001', 'A2-SB-0009', 'A2-SM-0004']
S, G0 = 196, 14
X0, Y0 = W - 24 - 3 * S - 2 * G0, (H - 2 * S - G0) // 2
for i, pid in enumerate(photos):
    p = Image.open(f'{R}/assets/foto/{pid}.webp').convert('RGB').resize((S, S), Image.LANCZOS)
    x, y = X0 + (i % 3) * (S + G0), Y0 + (i // 3) * (S + G0)
    sh = Image.new('RGBA', (S + 40, S + 40), (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle((20, 24, S + 20, S + 24), 18, fill=(10, 0, 40, 110))
    og.paste(sh.filter(ImageFilter.GaussianBlur(9)), (x - 20, y - 20), sh.filter(ImageFilter.GaussianBlur(9)))
    rp = rounded(p, 18); og.paste(rp, (x, y), rp)
og.save(f'{OUT}/og.jpg', quality=86, optimize=True, progressive=True)

# ---------- iconițele ----------
mas = Image.open(f'{R}/brand/ambalab-mascota.png').convert('RGBA')
def icon(size, pad, bg):
    c = Image.new('RGBA', (size, size), bg)
    s = round(size * (1 - 2 * pad)); m = mas.copy(); m.thumbnail((s, s), Image.LANCZOS)
    c.alpha_composite(m, ((size - m.width) // 2, (size - m.height) // 2 + round(size * .01))); return c
icon(32, .02, (0, 0, 0, 0)).save(f'{OUT}/favicon-32.png', optimize=True)
icon(180, .12, (255, 255, 255, 255)).convert('RGB').save(f'{OUT}/apple-touch-icon.png', optimize=True)
icon(192, .08, (0, 0, 0, 0)).save(f'{OUT}/icon-192.png', optimize=True)
icon(512, .08, (0, 0, 0, 0)).save(f'{OUT}/icon-512.png', optimize=True)
icon(512, .2, (255, 255, 255, 255)).convert('RGB').save(f'{OUT}/icon-512-maskable.png', optimize=True)
open(f'{OUT}/favicon.svg', 'w').write(open(f'{R}/brand/ambalab-mascota.svg').read())
for f in sorted(os.listdir(OUT)): print(f, os.path.getsize(f'{OUT}/{f}'))

# ---------- sigla pentru paginile publice (afaceri.php, sablon.php) ----------
open(f'{OUT}/ambalab.svg', 'w').write(open(f'{R}/brand/ambalab-logo-violet.svg').read())

# ---------- imaginea fiecărei idei de afaceri (previzualizarea linkului afaceri.php?a=…) ----------
import json, subprocess
tmp = tempfile.gettempdir()
subprocess.run(['node', f'{R}/tools/defjson.js', f'{tmp}/eld-def.json'], check=True, capture_output=True)
subprocess.run(['node', f'{R}/tools/seoindex.js', f'{tmp}/eld-seo.json'], check=True, capture_output=True)
DEF = json.load(open(f'{tmp}/eld-def.json')); IDX = json.load(open(f'{tmp}/eld-seo.json'))['rows']
SECREN = {'Bricolaj și construcții': 'Magazine de bricolaj', 'Construcții': 'Magazine de bricolaj'}
PN = {'plic': 'plicuri', 'maieu': 'sacoșe maiou', 'banana': 'sacoșe banană', 'sac': 'saci', 'menajer': 'saci menajeri', 'snur': 'saci cu șnur', 'coltar': 'colțare'}
D2 = os.path.join(OUT, 'idei'); os.makedirs(D2, exist_ok=True)
fa, fb, fc = rubik(800, 30), rubik(800, 62), rubik(500, 25)
def wrap(s, fonts, maxw):
    out, cur = [], ''
    for w in s.split():
        t = (cur + ' ' + w).strip()
        if width(t, fonts) <= maxw or not cur: cur = t
        else: out.append(cur); cur = w
    return out + ([cur] if cur else [])
made = set()
for c in DEF['home']['ideas']:
    slug = c['id'][2:] if c['id'].startswith('i-') else c['id']
    secs = {SECREN.get(s, s) for s in c['secs']}
    L = sorted([x for x in IDX if x[3] in secs], key=lambda x: (x[4] != c['prod'], -x[6], x[0]))
    if not L: continue
    pick, seen = [], set()
    for x in L:                                        # câte unul din fiecare produs, întâi produsul ideii
        if x[4] not in seen: pick.append(x); seen.add(x[4])
        if len(pick) == 3: break
    for x in L:
        if len(pick) == 3: break
        if x not in pick: pick.append(x)
    im = Image.new('RGB', (W, H), VIOLET); im = Image.composite(Image.new('RGB', (W, H), VIOLET2), im, g); d = ImageDraw.Draw(im)
    prods = []
    for x in L:
        if x[4] not in prods: prods.append(x[4])
    name = wrap(c['n'].lower(), fb, 430)[:3]; info = wrap('Șabloane editabile pe ' + ', '.join(PN.get(p, p) for p in prods) + '.', fc, 440)[:3]
    hblock = 84 + 44 + 70 * len(name) + 16 + 34 * len(info)          # sigla, rândul mic, numele, informația
    y = max(40, (H - hblock) // 2)
    lg = Image.open(f'{R}/brand/ambalab-logo-violet-alb.png').convert('RGB'); lw2 = 230; lg = lg.resize((lw2, round(lg.height * lw2 / lg.width)), Image.LANCZOS); im.paste(lg, (56, y)); y += 84
    text(d, (58, y), 'Ambalaje personalizate pentru', fa, (236, 228, 255)); y += 44
    for ln in name: text(d, (56, y), ln, fb, GOLD); y += 70
    y += 16
    for ln in info: text(d, (58, y), ln, fc, (236, 228, 255)); y += 34
    S2, G2 = 196, 12; X2 = W - 28 - 3 * S2 - 2 * G2; Y2 = (H - S2) // 2 - 16
    for i, x in enumerate(pick):
        p = Image.open(f'{R}/assets/foto/{x[0]}.webp').convert('RGB').resize((S2, S2), Image.LANCZOS)
        xx, yy = X2 + i * (S2 + G2), Y2 + (32 if i == 1 else 0)
        sh = Image.new('RGBA', (S2 + 40, S2 + 40), (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle((20, 24, S2 + 20, S2 + 24), 18, fill=(10, 0, 40, 110)); sb = sh.filter(ImageFilter.GaussianBlur(9))
        im.paste(sb, (xx - 20, yy - 20), sb); rp = rounded(p, 18); im.paste(rp, (xx, yy), rp)
    im.save(f'{D2}/{slug}.jpg', quality=82, optimize=True, progressive=True); made.add(slug)
for f in os.listdir(D2):
    if f[:-4] not in made: os.remove(os.path.join(D2, f))
print('idei', len(made), sum(os.path.getsize(os.path.join(D2, f)) for f in os.listdir(D2)), 'bytes')
