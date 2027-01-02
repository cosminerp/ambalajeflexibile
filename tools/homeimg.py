"""Imaginile primei pagini (v3.6), din randările atelierului (nu din macheta de dinainte): sus același design pe patru
   ambalaje, „Ce vrei să personalizezi?” (p-<produs>), „Pornește de la un șablon” (c-<domeniu> pe calculator, m-<domeniu> pe
   telefon, două ambalaje cu același design). Randările mari (1024 px) se fac cu tools/atelier_render.cjs big, de ex.:
     ATELIER=… node tools/atelier_render.cjs big r/A2-SM-0101.png A2-SM-0101
     ATELIER=… node tools/atelier_render.cjs big r/H-PC-0102.png A2-PC-0102 1024 context A2-SM-0101   (desenul Șapte Spice pe plic)
   Rulare: python3 tools/homeimg.py <director cu randări> assets/home/"""
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageOps
import os
R = sys.argv[1] if len(sys.argv) > 1 else "r/"; O = sys.argv[2] if len(sys.argv) > 2 else "assets/home/"
def load(n): return Image.open(R+n).convert('RGB')
def extend(im, W, H):
    """pune poza pătrată întreagă într-un cadru W×H; marginile se completează cu marginile pozei, oglindite și estompate"""
    s = H / im.height
    sq = im.resize((round(im.width*s), H), Image.LANCZOS)
    bg = im.resize((W, round(im.height*W/im.width)), Image.LANCZOS)
    top = (bg.height - H)//2
    bg = bg.crop((0, top, W, top+H)).filter(ImageFilter.GaussianBlur(28))
    x = (W - sq.width)//2
    # tranziție moale spre marginile estompate
    mask = Image.new('L', sq.size, 255); d = ImageDraw.Draw(mask); f = max(8, sq.width//18)
    for i in range(f): d.rectangle((i, -1, sq.width-1-i, sq.height), outline=round(255*i/f))
    bg.paste(sq, (x, 0), mask)
    return bg
def tile(im, size, radius, angle, shadow=True):
    t = im.resize((size, size), Image.LANCZOS).convert('RGBA')
    m = Image.new('L', (size, size), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, size-1, size-1), radius, fill=255)
    t.putalpha(m)
    pad = size//6
    can = Image.new('RGBA', (size+2*pad, size+2*pad), (0,0,0,0))
    if shadow:
        sh = Image.new('RGBA', can.size, (0,0,0,0)); sm = Image.new('L', can.size, 0)
        ImageDraw.Draw(sm).rounded_rectangle((pad+6, pad+18, pad+size-6, pad+size+14), radius, fill=95)
        sm = sm.filter(ImageFilter.GaussianBlur(size//22)); sh.putalpha(sm)
        can = Image.alpha_composite(can, Image.merge('RGBA', (Image.new('L', can.size, 40), Image.new('L', can.size, 20), Image.new('L', can.size, 90), sm)))
    can.alpha_composite(t, (pad, pad))
    return can.rotate(angle, resample=Image.BICUBIC, expand=True)
def grad(W, H, c1, c2):
    g = Image.new('RGB', (W, H), c1); d = ImageDraw.Draw(g)
    for y in range(H):
        t = y/(H-1); d.line((0, y, W, y), fill=tuple(round(c1[i]*(1-t)+c2[i]*t) for i in range(3)))
    return g
def place(bg, t, cx, cy):
    bg.alpha_composite(t, (round(cx - t.width/2), round(cy - t.height/2)))
# ---------- sus: același design pe patru ambalaje (drepte, aliniate: mai profesionist) ----------
L1, L2, R1, R2 = load('A2-SM-0101.png'), load('H-SB-0105.png'), load('H-PC-0102.png'), load('H-CS-0101.png')
W, H = 2508, 580
bg = grad(W, H, (232, 222, 255), (214, 196, 250)).convert('RGBA')
T = 352; y = (H - T)//2 + 4          # textul din mijloc ocupă [828, 1680] din lățime, la orice înălțime a benzii: pozele rămân în afara lui
for t, x in [(L1, 64), (L2, 64 + T + 24), (R1, W - 64 - 2*T - 24), (R2, W - 64 - T)]:
    place(bg, tile(t, T, 26, 0), x + T/2, y + T/2)
bg.convert('RGB').save(O+'hero-d.webp', quality=86, method=6)
# telefon (v3.6.1): două poze, lângă titlu; căutarea și butonul rămân libere. Măsurat la 360–430 px: poza se oprește cu
# 8 px înaintea titlului și deasupra căutării (cu tot cu umbră); la 360 px se ascunde cel mult 14% din poză, la margine.
W, H = 1290, 796
bg = grad(W, H, (234, 224, 255), (216, 198, 250)).convert('RGBA')
T = 300
for t, cx, cy in [(L1, 170, 195), (R1, W - 170, 195)]:
    place(bg, tile(t, T, 22, 0), cx, cy)
bg.convert('RGB').save(O+'hero-m.webp', quality=86, method=6)
# ---------- „Ce vrei să personalizezi?” ----------
P = {'plic':'A2-PC-0004', 'maieu':'A2-SM-0006', 'banana':'A2-SB-0004', 'sac':'A2-SI-0004', 'menajer':'A2-MR-0001', 'snur':'A2-MS-0009', 'coltar':'A2-CS-0001', 'folie':'A2-FL-0009'}
for k, i in P.items():
    extend(load(i+'.png'), 680, 630).save(O+f'p-{k}.webp', quality=86, method=6)
# ---------- „Pornește de la un șablon” ----------
C = {'brutarie':'A2-SM-0101', 'florarie':'A2-SB-0049', 'fastfood':'A2-SM-0144', 'online':'A2-PC-0117', 'bacanie':'A2-SM-0514', 'cofetarie':'A2-SB-0023', 'moda':'A2-SB-0001',
     'productie':'A2-FL-0009', 'salubritate':'A2-MR-0002', 'delicatese':'A2-SM-0011', 'constructii':'A2-SB-0004', 'saormerie':'A2-CS-0003', 'jucarii':'A2-SB-0063', 'craciun':'A2-SB-0617'}
for k, i in C.items():
    extend(load(i+'.png'), 960, 720).save(O+f'c-{k}.webp', quality=85, method=6)
M = {'brutarie':('A2-SM-0101', 'M-SB-0101-SM-0101'), 'florarie':('A2-SB-0049', 'M-PC-0049-SB-0049'), 'fastfood':('A2-SM-0144', 'M-CS-0144-SM-0144'), 'online':('A2-PC-0117', 'M-SI-0117-PC-0117'),
     'cofetarie':('A2-SB-0023', 'M-PC-0023-SB-0023'), 'constructii':('A2-SB-0004', 'M-PC-0004-SB-0004'), 'saormerie':('A2-CS-0003', 'M-SM-0003-CS-0003'), 'craciun':('A2-SB-0617', 'M-PC-0617-SB-0617')}
for k, (a, b) in M.items():
    im = Image.new('RGB', (1200, 600)); im.paste(load(a+'.png').resize((600, 600), Image.LANCZOS), (0, 0)); im.paste(load(b+'.png').resize((600, 600), Image.LANCZOS), (600, 0))
    im.save(O+f'm-{k}.webp', quality=85, method=6)
print(sorted(os.listdir(O)))
