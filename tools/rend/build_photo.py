"""Randările din bagstodoor.ro, folosite fidel, doar puțin netezite.
   - umbrele (multiply) vin din randarea ALBĂ (aceeași scenă 3D ca randările colorate)
   - luminile (screen) vin din randarea NEAGRĂ a aceleiași scene (acolo se văd reflexiile)
   - conturul vine din randarea colorată/neagră, unde marginea e netă față de fundalul alb,
     și e netezit, ca tăietura să fie curată
   Ies: assets/r/<nume>_sh.webp, <nume>_hi.webp (opace, pe dreptunghiul pungii) și geo.json (contururi normalizate)."""
import cv2, numpy as np, json, os
R1 = '/home/claude/eld/raw/'; R2 = '/home/claude/eld/raw2/'; O = '/home/claude/eld/assets/r/'; DBG = '/tmp/rp/'
os.makedirs(DBG, exist_ok=True)
AMP, BLUR = 0.82, 0.7          # „netezește puțin”: 82% din cute, un pic de netezire

def lum(im): return cv2.cvtColor(im, cv2.COLOR_BGR2LAB)[..., 0].astype(np.float32)
def biggest(m):
    n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8)); k = 1 + np.argmax(st[1:, 4]); return (lab == k).astype(np.uint8)
def fill(m):
    c, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); o = np.zeros_like(m); cv2.drawContours(o, c, -1, 1, -1); return o
def align(a, b):
    """deplasarea (dx,dy) care suprapune imaginea b peste a: corelăm detaliile fine (cutele sunt aceleași în toate randările)"""
    hp = lambda x: x.astype(np.float32) - cv2.GaussianBlur(x.astype(np.float32), (0, 0), 6)
    win = cv2.createHanningWindow(a.shape[::-1], cv2.CV_32F)
    (dx, dy), r = cv2.phaseCorrelate(hp(a), hp(b), win); return dx, dy
def shift(im, dx, dy):
    M = np.float32([[1, 0, -dx], [0, 1, -dy]]); return cv2.warpAffine(im, M, (im.shape[1], im.shape[0]), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

def smooth_poly(mask, bbox, sigma=2.2, eps=0.45):
    """contur netezit (gaussian de-a lungul conturului), normalizat la dreptunghiul pungii"""
    x0, y0, w, h = bbox
    cs, hier = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    out = []
    for c in cs:
        if cv2.contourArea(c) < 60: continue
        p = c[:, 0, :].astype(np.float32); n = len(p)
        k = int(sigma*3); ker = np.exp(-0.5*(np.arange(-k, k+1)/sigma)**2); ker /= ker.sum()
        ps = np.stack([np.convolve(np.concatenate([p[-k:, i], p[:, i], p[:k, i]]), ker, 'valid') for i in (0, 1)], 1)
        ps = cv2.approxPolyDP(ps.astype(np.float32).reshape(-1, 1, 2), eps, True)[:, 0, :]
        out.append([[round(float((px - x0)/w), 4), round(float((py - y0)/h), 4)] for px, py in ps])
    out.sort(key=lambda q: -len(q))
    return out

def maps(name, Lw, Lk, inside, bbox, hole=None):
    """Lw: luminanța randării albe, Lk: a celei negre (aliniate), inside: masca pungii"""
    x0, y0, w, h = bbox
    core = cv2.erode(inside, np.ones((7, 7), np.uint8))
    if hole is not None: core = core & (hole == 0)
    mw = float(np.median(Lw[core > 0])); S = Lw/mw
    mk = float(np.median(Lk[core > 0])); Hk = np.clip((Lk - mk)/(255 - mk), 0, 1)
    # marginea pozei (umbra, conturul) și gaura nu se folosesc: se completează din vecini
    def heal(X, scale):
        x8 = np.clip(X*scale, 0, 255).astype(np.uint8)
        return cv2.inpaint(x8, (core == 0).astype(np.uint8)*255, 9, cv2.INPAINT_TELEA).astype(np.float32)/scale
    S = heal(S, 180); Hk = heal(Hk, 255)
    Hk = cv2.GaussianBlur(cv2.medianBlur(np.clip(Hk*255, 0, 255).astype(np.uint8), 5).astype(np.float32)/255, (0, 0), 1.6)   # randarea neagră are un raster fin: îl ștergem
    S = cv2.GaussianBlur(S, (0, 0), BLUR)
    sh = 1 - (1 - np.minimum(S, 1))*AMP
    S = S[y0:y0+h, x0:x0+w]; sh = sh[y0:y0+h, x0:x0+w]; Hk = Hk[y0:y0+h, x0:x0+w]
    cv2.imwrite(O + name + '_sh.webp', np.clip(sh*255, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
    cv2.imwrite(O + name + '_hi.webp', np.clip(Hk*255*AMP, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
    cv2.imwrite(DBG + name + '_sh.png', np.clip(sh*255, 0, 255).astype(np.uint8)); cv2.imwrite(DBG + name + '_hi.png', np.clip(Hk*255, 0, 255).astype(np.uint8))
    print(name, 'bbox', bbox, 'sh p5', round(float(np.percentile(sh, 5)), 3), 'hi p99', round(float(np.percentile(Hk, 99)), 3))

G = {}
# ---------------- MAIEU: alb 00299, galben 00420 (contur), negru 00345 (lumini) ----------------
Wim = cv2.imread(R1 + 'maieu_alb.png')[:807, :801]
Yim = cv2.imread(R2 + 'maieu_galben.png')[47:854, 100:901]
Kim = cv2.imread(R2 + 'maieu_negru.png')[47:854, 100:901]
hsv = cv2.cvtColor(Yim, cv2.COLOR_BGR2HSV)
ym = biggest((hsv[..., 0] > 15) & (hsv[..., 0] < 40) & (hsv[..., 1] > 90) & (hsv[..., 2] > 90))
bag = fill(cv2.morphologyEx(ym, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8)))
km = fill(cv2.morphologyEx(biggest(lum(Kim) < 110), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)))
wm = fill(cv2.morphologyEx(biggest(cv2.cvtColor(Wim, cv2.COLOR_BGR2GRAY) < 236), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)))
Ly = lum(Yim); dxk, dyk = align(Ly, lum(Kim)); dxw, dyw = align(Ly, lum(Wim)); print('aliniere negru', round(dxk, 2), round(dyk, 2), 'alb', round(dxw, 2), round(dyw, 2))
Lw = shift(lum(Wim), dxw, dyw); Lk = shift(lum(Kim), dxk, dyk)
ys, xs = np.where(bag > 0); bb = (int(xs.min()), int(ys.min()), int(xs.max() + 1 - xs.min()), int(ys.max() + 1 - ys.min()))
maps('maieu', Lw, Lk, bag, bb)
G['maieu'] = {'w': bb[2], 'h': bb[3], 'poly': smooth_poly(bag, bb)}

# ---------------- BANANĂ: alb 00278, negru 00435 (contur + lumini) ----------------
Wim = cv2.imread(R1 + 'banana_alb.png')[:801, :801]
Kim = cv2.imread(R2 + 'banana_negru.png')[50:851, 100:901]
Lk0 = lum(Kim)
km = biggest(Lk0 < 120); bag = fill(cv2.morphologyEx(km, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)))
# gaura mânerului: zona deschisă (albă) din interiorul conturului, în treimea de sus
hole = ((bag > 0) & (Lk0 > 200)).astype(np.uint8); hole[int(bag.shape[0]*0.45):, :] = 0
hole = biggest(cv2.morphologyEx(hole, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)))
wm = fill(cv2.morphologyEx(biggest(cv2.cvtColor(Wim, cv2.COLOR_BGR2GRAY) < 236), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)))
dxw, dyw = align(Lk0, lum(Wim)); print('aliniere banana alb', round(dxw, 2), round(dyw, 2))
Lw = shift(lum(Wim), dxw, dyw)
ys, xs = np.where(bag > 0); bb = (int(xs.min()), int(ys.min()), int(xs.max() + 1 - xs.min()), int(ys.max() + 1 - ys.min()))
withhole = (bag & (cv2.dilate(hole, np.ones((3, 3), np.uint8)) == 0)).astype(np.uint8)
maps('banana', Lw, Lk0, bag, bb, hole=cv2.dilate(hole, np.ones((11, 11), np.uint8)))
G['banana'] = {'w': bb[2], 'h': bb[3], 'poly': smooth_poly(withhole, bb)}
hy, hx = np.where(hole > 0)
G['banana']['hole'] = [round((hx.min() - bb[0])/bb[2], 4), round((hy.min() - bb[1])/bb[3], 4), round((hx.max() + 1 - hx.min())/bb[2], 4), round((hy.max() + 1 - hy.min())/bb[3], 4)]
# SAC (fără mâner) și SAC MENAJER: aceeași scenă, fără gaură (gaura și împrejurimile se completează din vecini)
maps('sac', Lw, Lk0, bag, bb, hole=cv2.dilate(hole, np.ones((25, 25), np.uint8)))
G['sac'] = {'w': bb[2], 'h': bb[3], 'poly': smooth_poly(bag, bb)[:1]}

# ---------------- PLIC: randarea plată 00534 (deja curată) ----------------
im = cv2.imread(R1 + 'plic.png'); gray = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32)
m = (gray < 246).astype(np.uint8); m[:4, :] = 0; m[:, :4] = 0; m[-4:, :] = 0; m[:, -4:] = 0
m[(im[..., 0].astype(int) - im[..., 2].astype(int) > 30)] = 0
m = biggest(m); body = m.copy(); body[:256, :] = 0; body = biggest(body)
ys, xs = np.where(body > 0); bb = (int(xs.min()), int(ys.min()), int(xs.max() + 1 - xs.min()), int(ys.max() + 1 - ys.min()))
maps('plic', gray, gray*0 + 40, body, bb)
G['plic'] = {'w': bb[2], 'h': bb[3], 'poly': smooth_poly(body, bb)[:1]}
ys2, xs2 = np.where(m > 0); fl = im[175:256, xs2.min():xs2.max() + 1]
cv2.imwrite(O + 'plic_flap.webp', fl, [cv2.IMWRITE_WEBP_QUALITY, 90]); G['plic']['flapImg'] = [int(fl.shape[1]), 81]
json.dump(G, open(O + 'geo.json', 'w'), separators=(',', ':'))
print({k: [len(p) for p in v['poly']] for k, v in G.items()}, G['banana']['hole'])
