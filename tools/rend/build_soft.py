"""Hărți de cute MOI din pozele bagstodoor: păstrăm doar valurile mari, fără mototoleală și fără marginile tăiate.
   Ies în assets/r/<nume>_sh.webp (multiply) și _hi.webp (screen), opace, pe tot dreptunghiul; conturul îl desenează editorul (vector)."""
import cv2, numpy as np, json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
R='/home/claude/eld/raw/'; O='/home/claude/eld/assets/r/'
exec(open(os.path.join(os.path.dirname(__file__),'build_assets.py')).read().split('def maps')[0].split("os.makedirs(O, exist_ok=True)")[1])  # obj_mask

def soft(gray, mask, name, amp=0.5, hamp=0.55, sig=0.02, hole=None, rect=None):
    ys,xs=np.where(mask>0); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    if rect: x0,y0,x1,y1=rect
    g=gray[y0:y1,x0:x1].astype(np.float32); m=mask[y0:y1,x0:x1].astype(np.uint8)
    if hole is not None: m=m*hole[y0:y1,x0:x1].astype(np.uint8)
    h,w=g.shape
    core=cv2.erode(m,np.ones((9,9),np.uint8))            # fără marginea întunecată a pozei
    g8=np.clip(g,0,255).astype(np.uint8)
    g8=cv2.inpaint(g8,(1-core).astype(np.uint8)*255,12,cv2.INPAINT_TELEA)
    g=g8.astype(np.float32)
    s=max(2.0, sig*w)
    low=cv2.GaussianBlur(g,(0,0),s)                       # doar valurile mari
    N=float(np.percentile(low[core>0],62))
    S=np.clip(low/N,0,1.2); S=1-(1-np.minimum(S,1))*amp
    Hh=np.clip((low-N)/(255-N),0,1); Hh=cv2.GaussianBlur(Hh,(0,0),s*0.6)*hamp
    sh=np.clip(S*255,0,255).astype(np.uint8); hi=np.clip(Hh*255,0,255).astype(np.uint8)
    cv2.imwrite(O+name+'_sh.webp', sh, [cv2.IMWRITE_WEBP_QUALITY, 86])
    cv2.imwrite(O+name+'_hi.webp', hi, [cv2.IMWRITE_WEBP_QUALITY, 86])
    print(name, w, h, 'N', round(N,1), 'S min', round(float(S.min()),3), 'H max', round(float(Hh.max()),3))

im=cv2.imread(R+'maieu_alb.png'); m,gray=obj_mask(im); soft(gray,m,'maieu',amp=0.42,hamp=0.45,sig=0.016)
im=cv2.imread(R+'banana_alb.png'); m,gray=obj_mask(im)
hm=np.zeros_like(m); cv2.rectangle(hm,(340,175),(461,210),1,-1)
gi=cv2.inpaint(im,(hm*255).astype(np.uint8),9,cv2.INPAINT_TELEA); gray2=cv2.cvtColor(gi,cv2.COLOR_BGR2GRAY).astype(int)
soft(gray2,m,'banana',amp=0.38,hamp=0.5,sig=0.022)
soft(gray2,m,'sac',amp=0.34,hamp=0.45,sig=0.026)
im=cv2.imread(R+'plic.png'); gray=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(int)
m=((gray<246)).astype(np.uint8); m[:4,:]=0; m[:,:4]=0; m[-4:,:]=0; m[:,-4:]=0
m[(im[...,0].astype(int)-im[...,2].astype(int)>30)]=0
n,lab,st,_=cv2.connectedComponentsWithStats(m); k=1+np.argmax(st[1:,cv2.CC_STAT_AREA]); m=(lab==k).astype(np.uint8)
body=m.copy(); body[:256,:]=0
soft(gray,body,'plic',amp=0.5,hamp=0.5,sig=0.012)
