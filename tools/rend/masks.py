import cv2, numpy as np, sys
def mask_of(f, thr=246, close=5):
    im=cv2.imread(f); b,g,r=[im[...,i].astype(int) for i in range(3)]
    gray=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
    m=(gray<thr).astype(np.uint8)
    blue=(b-r>35)&(b>120)          # cote albastre
    m[blue]=0
    m[:4,:]=0; m[:, :4]=0; m[-4:,:]=0; m[:,-4:]=0
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((close,close),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(m)
    k=1+np.argmax(st[1:,cv2.CC_STAT_AREA]); m=(lab==k).astype(np.uint8)
    # umple găurile interioare mici (dar nu gaura mânerului)
    return im,m
for f in sys.argv[1:]:
    im,m=mask_of(f)
    x,y,w,h=cv2.boundingRect(m); print(f,'bbox',x,y,w,h)
    vis=im.copy(); vis[m==0]=(vis[m==0]*0.3+np.array([0,0,180])*0.7).astype(np.uint8)
    cv2.imwrite('/home/claude/eld/shots/m_'+f, vis)
