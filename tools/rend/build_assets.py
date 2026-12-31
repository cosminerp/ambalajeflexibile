"""Pregătește randările de pe bagstodoor.ro pentru designer:
   - masca obiectului (fără umbrele originale și fără cote)
   - harta de umbre (multiply) și harta de lumini (screen), normalizate pe tonul de bază al foliei
   - conturul normalizat (0..1) pentru editor"""
import cv2, numpy as np, json, os
R='/home/claude/eld/raw/'; O='/home/claude/eld/assets/r/'
os.makedirs(O, exist_ok=True)

def obj_mask(im, thr=246):
    b,g,r=[im[...,i].astype(int) for i in range(3)]
    gray=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(int)
    m=(gray<thr).astype(np.uint8)
    m[(b-r>35)&(b>120)]=0
    m[:4,:]=0; m[:,:4]=0; m[-4:,:]=0; m[:,-4:]=0
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(m)
    k=1+np.argmax(st[1:,cv2.CC_STAT_AREA]); m=(lab==k).astype(np.uint8)
    # umbra originală cade spre dreapta-jos: tăiem după linia cea mai întunecată de la capătul fiecărui segment
    H,W=m.shape
    cut=m.copy()
    for y in range(H):
        row=m[y]; xs=np.where(np.diff(np.concatenate([[0],row,[0]]))!=0)[0]
        for a,bb in zip(xs[0::2],xs[1::2]):
            w0=max(a,bb-34); seg=gray[y,w0:bb]
            if bb-a>40 and len(seg): j=w0+int(np.argmin(seg)); cut[y,j+1:bb]=0
    for x in range(W):
        col=m[:,x]; ys=np.where(np.diff(np.concatenate([[0],col,[0]]))!=0)[0]
        for a,bb in zip(ys[0::2],ys[1::2]):
            w0=max(a,bb-34); seg=gray[w0:bb,x]
            if bb-a>40 and len(seg): j=w0+int(np.argmin(seg)); cut[j+1:bb,x]=0
    cut=cv2.morphologyEx(cut,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(cut)
    k=1+np.argmax(st[1:,cv2.CC_STAT_AREA]); return (lab==k).astype(np.uint8), gray

def maps(gray, mask, N=None, name='x', hole=None, hi_k=0.75):
    ys,xs=np.where(mask>0); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    g=gray[y0:y1,x0:x1].astype(np.float32); m=mask[y0:y1,x0:x1].astype(np.float32)
    if hole is not None: m*=hole[y0:y1,x0:x1]
    if N is None: N=float(np.percentile(g[m>0],60))
    S=np.clip(g/N,0,1); Hh=np.clip((g-N)/(255-N),0,1)*hi_k
    a=cv2.GaussianBlur(m,(3,3),0.7)
    sh=np.dstack([S*255]*3+[a*255]).astype(np.uint8); hi=np.dstack([Hh*255]*3+[a*255]).astype(np.uint8)
    cv2.imwrite(O+name+'_sh.webp', cv2.cvtColor(sh,cv2.COLOR_RGBA2BGRA), [cv2.IMWRITE_WEBP_QUALITY, 88])
    cv2.imwrite(O+name+'_hi.webp', cv2.cvtColor(hi,cv2.COLOR_RGBA2BGRA), [cv2.IMWRITE_WEBP_QUALITY, 88])
    # contur normalizat
    cs,_=cv2.findContours((m>0.5).astype(np.uint8),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    polys=[]
    for c in cs:
        if cv2.contourArea(c)<30: continue
        c=cv2.approxPolyDP(c,0.8,True)[:,0,:]
        polys.append([[round(float(px)/(x1-x0),4),round(float(py)/(y1-y0),4)] for px,py in c])
    print(name,'bbox',x0,y0,x1-x0,y1-y0,'N',round(N,1),'poli',[len(p) for p in polys])
    return {'w':int(x1-x0),'h':int(y1-y0),'N':round(N,1),'poly':polys}

G={}
# --- maieu
im=cv2.imread(R+'maieu_alb.png'); m,gray=obj_mask(im); G['maieu']=maps(gray,m,name='maieu')
# --- banană (gaura mânerului devine transparentă)
im=cv2.imread(R+'banana_alb.png'); m,gray=obj_mask(im)
hole=np.ones_like(m,dtype=np.float32); cv2.rectangle(hole,(346,181),(455,204),0,-1)
hole=cv2.GaussianBlur(hole,(3,3),0.8)
hm=np.zeros_like(m); cv2.rectangle(hm,(346,181),(455,204),1,-1)
ys,xs=np.where(m>0); bx0,by0=xs.min(),ys.min(); bw,bh=xs.max()+1-bx0,ys.max()+1-by0
G['banana']=maps(gray,m,name='banana',hole=hole)
G['banana']['hole']=[round((346-bx0)/bw,4),round((181-by0)/bh,4),round(110/bw,4),round(24/bh,4)]
# --- sac (din banană, cu gaura acoperită)
gi=cv2.inpaint(im, ((hm>0)|(cv2.dilate(hm,np.ones((15,15),np.uint8))>0)).astype(np.uint8)*255, 9, cv2.INPAINT_TELEA)
gray2=cv2.cvtColor(gi,cv2.COLOR_BGR2GRAY).astype(int)
G['sac']=maps(gray2,m,name='sac')
# --- plic: corpul (sub clapetă) și clapeta deschisă
im=cv2.imread(R+'plic.png'); gray=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(int)
m=((gray<246)).astype(np.uint8); m[:4,:]=0; m[:,:4]=0; m[-4:,:]=0; m[:,-4:]=0
m[(im[...,0].astype(int)-im[...,2].astype(int)>30)]=0
n,lab,st,_=cv2.connectedComponentsWithStats(m); k=1+np.argmax(st[1:,cv2.CC_STAT_AREA]); m=(lab==k).astype(np.uint8)
body=m.copy(); body[:256,:]=0
G['plic']=maps(gray,body,name='plic')
ys,xs=np.where(m>0); x0,x1=xs.min(),xs.max()+1
fl=im[175:256,x0:x1]; cv2.imwrite(O+'plic_flap.webp', fl, [cv2.IMWRITE_WEBP_QUALITY, 90])
G['plic']['flapImg']=[int(x1-x0),81]
json.dump(G,open(O+'geo.json','w'),separators=(',',':'))
print('ok', os.listdir(O))
