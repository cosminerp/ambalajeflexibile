import cv2, numpy as np
O='/home/claude/eld/assets/r/'
def comp(name, film, W, H, scale=1.0, design=None, hik=1.0):
    sh=cv2.imread(O+name+'_sh.webp',cv2.IMREAD_UNCHANGED); hi=cv2.imread(O+name+'_hi.webp',cv2.IMREAD_UNCHANGED)
    pw,ph=int(W*scale),int(H*scale)
    sh=cv2.resize(sh,(pw,ph),interpolation=cv2.INTER_CUBIC); hi=cv2.resize(hi,(pw,ph),interpolation=cv2.INTER_CUBIC)
    a=sh[...,3:4]/255.0; S=sh[...,:3]/255.0; Hh=hi[...,:3]/255.0*hik
    base=np.ones((ph,pw,3))*np.array(film[::-1])/255.0
    if design is not None: base=design(base,pw,ph)
    out=base*S; out=1-(1-out)*(1-Hh)
    pad=40; canvas=np.ones((ph+2*pad,pw+2*pad,3))*np.array([0.94,0.95,0.96])
    shadow=np.zeros((ph+2*pad,pw+2*pad)); shadow[pad+8:pad+8+ph,pad+6:pad+6+pw]=a[...,0]
    shadow=cv2.GaussianBlur(shadow,(0,0),9)*0.33
    canvas*=(1-shadow[...,None])
    reg=canvas[pad:pad+ph,pad:pad+pw]; canvas[pad:pad+ph,pad:pad+pw]=reg*(1-a)+out*a
    return (canvas*255).astype(np.uint8)
def logo(base,pw,ph):
    b=(base*255).astype(np.uint8).copy()
    cv2.circle(b,(pw//2,int(ph*0.55)),int(pw*0.2),(30,40,200),-1)
    cv2.putText(b,'LIVADA',(int(pw*0.2),int(ph*0.82)),cv2.FONT_HERSHEY_DUPLEX,pw/260,(60,30,20),max(2,pw//120))
    return b/255.0
a=comp('maieu',(248,213,49),320*1.6,600*1.6,1,logo)
b=comp('banana',(29,61,154),400*1.6,500*1.6,1,logo)
c=comp('plic',(246,246,243),320*1.6,420*1.6,1,logo)
d=comp('sac',(169,227,194),600*1.2,800*1.2,1,logo)
H=max(x.shape[0] for x in (a,b,c,d)); out=np.ones((H,sum(x.shape[1] for x in (a,b,c,d)),3),np.uint8)*240; x=0
for im in (a,b,c,d): out[:im.shape[0],x:x+im.shape[1]]=im; x+=im.shape[1]
cv2.imwrite('/home/claude/eld/shots/r_test.jpg',out,[cv2.IMWRITE_JPEG_QUALITY,88])
print(out.shape)
