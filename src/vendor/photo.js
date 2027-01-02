;(function(){const cache=new Map();window.AmbalabPhoto=async function(m,N=400,dec=true,plain=false,back=0,svgIn){const embed=true;const reels=globalThis.AMBALAB_REELS||{};
const F=N*N,raw={width:N,height:N,channels:3},rng=Ambalab2.rng;
const Buffer={allocUnsafe:n=>new Uint8Array(n),alloc:n=>new Uint8Array(n),from:o=>new Uint8Array(o)}
const mat=(w,h)=>{let canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;return canvas}
const dc=canvas=>canvas.getContext('2d',{willReadFrequently:true})
function rgbCanvas(b,ww=N,hh=N){
 const canvas=mat(ww,hh),ctx=dc(canvas),pix=ctx.createImageData(ww,hh),a=pix.data
 for(let j=0,k=0;j<a.length;j+=4,k+=3){a[j]=b[k];a[j+1]=b[k+1];a[j+2]=b[k+2];a[j+3]=255}
 ctx.putImageData(pix,0,0)
 return canvas
}
function rgbData(ctx,w,h){
 let u=ctx.getImageData(0,0,w,h).data,b=new Uint8Array(w*h*3)
 for(let j=0,k=0;j<u.length;j+=4,k+=3){b[k]=u[j];b[k+1]=u[j+1];b[k+2]=u[j+2]}
 return b
}
async function rawimg(path,side=0){
 if(cache.has(path+side))return cache.get(path+side)
 const im=new Image()
 im.src=reels[path]
 await im.decode()
 let w=side||im.naturalWidth,h=side||im.naturalHeight
 const canvas=mat(w,h),ctx=dc(canvas)
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(im,0,0,w,h)
 let b=side?rgbData(ctx,w,h):ctx.getImageData(0,0,w,h).data
 let res={w,h,b}
 if(cache.size>7)cache.delete(cache.keys().next().value)
 if(side<1700)cache.set(path+side,res);return res
}
async function artRaster(svg,wd){
 const w=Math.round(wd),im=new Image(),canvas=mat(w,w),ctx=dc(canvas)
 im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
 await im.decode();ctx.drawImage(im,0,0,w,w);return ctx.getImageData(0,0,w,w).data
}
function shadows(mask){
 let c=mat(N,N),ctx=dc(c),img=ctx.createImageData(N,N),a=img.data
 for(let i=0;i<mask.length;i++)a[i*4+3]=mask[i]
 ctx.putImageData(img,0,0)
 return function(radius){
  let x=mat(N,N),y=dc(x)
  y.filter='blur('+radius+'px)'
  y.drawImage(c,0,0)
  let out=y.getImageData(0,0,N,N).data,res=new Uint8Array(F)
  for(let i=0;i<mask.length;i++)res[i]=out[i*4+3]
  return res
 }
}
function cropRGB(b,l,t,ww){
 let img=rgbCanvas(b),c=mat(N,N),ctx=dc(c)
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(img,l,t,ww,ww,0,0,N,N)
 return rgbData(ctx,N,N)
}

const clip=x=>x<0?0:x>1?1:x,byte=x=>x<0?0:x>255?255:x+.5|0
const rgb=s=>s.match(/[a-fA-F0-9]{2}/g).map(a=>parseInt(a,16))
const pos=[ // x,y,logo-width,tilt, perspective
[.49,.53,.49,-.019,0],[.483,.647,.366,.007,.21],[.499,.59,.409,-.007,0],[.5,.525,.455,.002,0],[.495,.557,.558,-.018,.39],
[.495,.5,.53,-.043,.08],[.493,.592,.44,.01,0],[.507,.568,.511,.014,-.02],[.50,.578,.469,.015,0],[.501,.563,.553,.01,.17]]
pos.push([.481,.505,.47,.035,.16],[.492,.499,.512,-.015,.545],[.504,.592,.554,0,.255])
function quality(a,b){return a*(1-b)+b*255}
function print(p,q,k,ink,t,shade,shine,amount,grain){
 const a=ink[t+3]*.0039*amount
 if(a<.003)return
 const spec=(1-shine)*shade
 for(let ch=0;ch<3;ch++){
 let v=ink[t+ch]*spec+255*shine+grain
 q[k+ch]=byte(p[k+ch]+(v-p[k+ch])*a)
 }
}
const masterGrey=[158,226,212,218,220,170,206,151,121,62,132,62,155,211,216]
async function flat(m,dec,svg){
 const {c,i,roll,rc,clear}=m,rand=rng((c*100+i+1)*149111+dec*9301)
 const id=c===0&&dec&&!m.forceOpen?12:m.master
 let {b:src,w,h}=await rawimg('masters/'+id+'.png')
 const normal=masterGrey[id],max=roll?(id%2?167:214):250
 let bgId=dec?m.room:m.simp
 const {b:bg}=await rawimg('rooms/'+bgId+'.png',N)
 const b=Buffer.allocUnsafe(F*3),q=Buffer.allocUnsafe(F*3),mask=Buffer.alloc(F)
 let angle=c===7?(dec?(rand()-.5)*.24:0):dec?(rand()>.5?1:-1)*(.081+rand()*.239):m.angle
 if(dec&&roll&&i%5===3)angle*=1.33
 if(c===5&&(!dec||i%4!==2))angle-=Math.PI/2
 if(c===0&&dec&&i%5===2)angle+=.27
 let cs=Math.cos(angle),sn=Math.sin(angle)
 let ratio=m.w/(m.h+((!c&&id!==12)?50:0))
 if(c===6)ratio=.76+(ratio-1)*.056; if(roll)ratio=.72+(ratio-.77)*.42+(rand()-.5)*.055
 if(c===1)ratio=ratio*1.04
 let perspective=c===7?0:dec?(rand()-.31)*.17:(rand()-.5)*.052
 let height=N*(dec?.857+rand()*.054:.897+rand()*.035)/(Math.max(Math.abs(cs)+ratio*Math.abs(sn),ratio*Math.abs(cs)+Math.abs(sn))+Math.abs(perspective)*.41)
 let width=height*ratio
 let midx=N*(.5+(rand()-.5)*(dec?.046:.022)),midy=N*(.50+(rand()-.5)*.021)
 const fx=m.scl,logoWidth=m.continuous?width:Math.min(fx*width,(c===2?.698:c===1?.604:roll?.63:.741)*height)
 const size=Math.max(46,Math.round(logoWidth)),ink=await artRaster(svg,size)
 const centerY=c===6?.615:id===12?.561:m.centre,centerX=c===5?.48:.5
 const target=rgb(m.base),tape=rgb(m.drawhex||'ffffff')
 let seed=rand()*2147483647|0
 const flip=c===7||c===5?false:rand()<.48
 const ampl=c===7?.001:(rand()*.7+.4)*(roll?.006:.009),phase=rand()*6.28,phase2=rand()*6.28
 const wrinkle=new Float32Array(4096),bend=new Float32Array(4096),ripple=new Float32Array(4096)
 for(let t=0;t<4096;t++){let d=t/4096;wrinkle[t]=Math.sin(d*13+phase)+.41*Math.cos(d*34+phase2)+.18*Math.cos(d*57+phase);bend[t]=Math.cos(d*8+phase2)+.36*Math.sin(37*d+phase);ripple[t]=Math.sin(29*d+phase)+.28*Math.cos(88*d+phase2)}
 const fall=(dec?.05:.031),gloss=rc?.90:1,exp=dec?.934:.97
 const op=clear?(m.f===24?.132:.49):1
 const hi=[.096,.089,.092,.057,.063,.078][c]
 const shadow=c===7?.29:roll?1:clear?.54:1
 const border=roll?.15:0
 const Z=m.simp*9+3
 const flipped=dec&&rand()<.23
 const hton=dec?0:[0,28,5,17,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,33,1,10,3][bgId]
 let loX=N,loY=N,hiX=0,hiY=0
 for(let y=0;y<N;y++){
  const yy=y-midy
  for(let x=0;x<N;x++){
   const ix=y*N+x,k=ix*3,kbg=flipped?(y*N+(N-1-x))*3:k
   const dy=(-sn*(x-midx)+cs*yy)/height
   const u=(cs*(x-midx)+sn*yy)/width/(1+dy*perspective)+.5
   let v=dy+.5
   if(u<-.025||u>1.025||v<-.026||v>1.026) continue
   let cy=clip(v)*4095|0,cx=clip(u)*4095|0
   let sx=u+ampl*wrinkle[cy]*(roll?.32:.93),sy=v+ampl*bend[cx]*(roll?.40:.72)
   if(flip)sx=1-sx
   if(sx<0||sx>=1||sy<0||sy>=1)continue
   let edge=sx
   if(!c&&id!==12){
    const t=Math.max(.052,Math.min(.138,50/(m.h+50)))
    sy=sy<t?sy*.088/t:.088+.912*(sy-t)/(1-t)
   }
   if(c===5&&sx>.875&&sy>.155){
    let lim=id===10?.980:.973,dist=lim-sx
    if(dist>0&&dist<.078) sx=lim-(dist<.035?dist*.875:dist-.004375*(.078-dist)/.043)
   }
   const mX=sx*(w-1),mY=sy*(h-1),u0=mX|0,v0=mY|0,off=(v0*w+u0)*4
   const al=clip((src[off+3]-45)/186)
   if(al===0)continue
   let a=mX-u0,g=mY-v0,j=off+w*4
   const r=(src[off]*(1-a)+src[off+4]*a)*(1-g)+(src[j]*(1-a)+src[j+4]*a)*g
   const green=(src[off+1]*(1-a)+src[off+5]*a)*(1-g)+(src[j+1]*(1-a)+src[j+5]*a)*g
   const bl=(src[off+2]*(1-a)+src[off+6]*a)*(1-g)+(src[j+2]*(1-a)+src[j+6]*a)*g
   let l=roll?(id%2?green*.66+r*.34:green*.73+r*.27):(green*.6+r*.27+bl*.13)
   const extra=(l-normal)
   let glossiness=clip(extra/(max-normal))*.69*gloss
   if(!roll&&extra>0)glossiness=clip(extra/(max-normal))*.66*gloss
   const shade=exp*(1+Math.min(.097,extra/(roll?normal*1.18:normal*.93)) +.009*wrinkle[cy]+.007*ripple[cx]+(.92-sx-sy)*fall)
   const base=shade*(1-glossiness)
   let noise=((seed=(Math.imul(seed,1664525)+1013904223)|0)/2147483648)*(rc?5.8:3)
   if(rc&&noise>5.77)noise=-(noise-5.77)*1080
   if(c===6&&sx>.867&&sy<.18||!c&&id===0&&sy<.088-.004*(sx-.5)+.00085*wrinkle[cx]||id===1&&sy<.086){
    b[k]=byte(r);b[k+1]=byte(green);b[k+2]=byte(bl)
   }else{
    for(let d=0;d<3;d++){
      let color=target[d]
      if(clear)color=bg[kbg+d]*(1-op)+color*op+hton*.5
      b[k+d]=byte(color*base+glossiness*253+noise+((d===0?2:d===2?-2:0)*dec))
    }
   }
   if(c===5&&sy>.148&&sx>.859){
    const ex=id===10?.979:.972
    let dist=ex-sx+.0012*ripple[cy],cc=id===10?.512:.505
    const front=clip(1600*(.025-dist))*clip(1600*(dist-.002))
    const gap=clip((r-Math.min(green,bl)+r-80)/85)*+(Math.abs(sy-cc)<.043&&dist<.041)
    const line=clip(700*(.025-dist))*clip(1550*(dist-.024))
    for(let d=0;d<3;d++){
      let tval=tape[d]
      let val=b[k+d]*(1-.36*front)+(.85*tval+22)*.36*front
      if(gap)val=val*(1-gap)+tval*gap*(.995+(r-226)*.0035)
      b[k+d]=byte(val*(1-.18*line))
    }
   }
   mask[ix]=(al*255)|0
   if(x<loX)loX=x;if(x>hiX)hiX=x;if(y<loY)loY=y;if(y>hiY)hiY=y
   q[k]=b[k];q[k+1]=b[k+1];q[k+2]=b[k+2]
   const dx=(u-centerX)*width+(wrinkle[cy]*.0017+bend[cx]*.0013)*width
   const dyy=(v-centerY)*(m.continuous?width/(c===6?.76:1):height)+(ripple[cx]*.0017+bend[cy]*.0014)*height
   const tx=((c===5?dyy:dx)+size*.5)|0,ty=((c===5?-dx:dyy)+size*.5)|0
   if((c!==6||sy>.225)&&tx>=0&&tx<size&&ty>=0&&ty<size)print(b,q,k,ink,4*(tx+ty*size),shade,.68*glossiness,.992,noise*.73)
  }
 }
const shad=shadows(mask),fine=shad(Math.max(.45,4*N/1440)),soft=shad((c===0?23:19)*N/1440)
 const factor=N/1440*(c===7?.46:1);let smallOffset=N*Math.round((c===0?6:4)*factor)+Math.round(3*factor),bigOffset=N*Math.round((c===0?18:13)*factor)+Math.round(10*factor)
 for(let k=0,ix=0;ix<F;ix++,k+=3){
  let a=mask[ix]/255
  if(a===1)continue
  let kbg=flipped?(((ix/N|0)*2+1)*N-1-ix)*3:k
  let sh=(ix>bigOffset&&ix%N>12)?1-shadow*(fine[ix-smallOffset]*.00098+soft[ix-bigOffset]*.00117):1
  for(let d=0;d<3;d++){
   let bgv=(bg[kbg+d]+hton)*sh
   b[k+d]=byte(bgv*(1-a)+b[k+d]*a)
   q[k+d]=byte(bgv*(1-a)+q[k+d]*a)
  }
 }
 return plain?b:q
}
pos.push([.481,.505,.47,.035,.16],[.492,.499,.512,-.015,.545],[.504,.592,.554,0,.255])
async function live(m,svg){
 let {hero,c,i}=m,rand=rng((c*100+i+1)*49504)
 const {b:src}=await rawimg('masters/h'+hero+'.png',N),target=rgb(m.base)
 const b=Buffer.from(src),q=Buffer.from(src)
 let [x0,y0,scale,tilt,keystone]=pos[hero]
 let size=Math.round(N*scale*m.scl/(c>=4?.653:c===1?.832:.803)),ink=await artRaster(svg,size)
 const mean=[203,206,191,202,210,218,193,195,193,230,222,202,229][hero]
 const g0=[56,68,55,57,67,48,48,42,63,71,97,51,82][hero]
 const r0=[1,1,13,1,4,1,0,1,3,5,23,2,6][hero]
 const a=rand()*6.28,flipped=rand()>.5&&c!==5
 const tape=rgb(m.drawhex||'ffffff')
 let seed=rand()*2147483647|0
 const edge=new Float32Array(N)
 if(c===5){
 for(let y=N*.235|0;y<N*.956;y++){
  let x=N-1
  for(;x>N*.7;x--){let j=3*(y*N+x);if(src[j+2]-Math.max(src[j+1],src[j])>64)break}
  edge[y]=x/N
 }}
 for(let y=0;y<N;y++){
  const sy=y/N,warp=.0017*Math.sin(sy*22+a)+.00085*Math.cos(sy*46+a)
  const left=1+(sy-y0)*keystone
  const side=edge[y]
  for(let x=0;x<N;x++){
    let sx=x/N,ix=3*(y*N+x),d=flipped?3*(y*N+N-1-x):ix
    const r=src[d],g=src[d+1],blue=src[d+2]
    let mask=clip((blue-Math.max(g,r)-3)/23)
    if(!mask||blue<12){if(flipped)for(let k=0;k<3;k++)q[ix+k]=b[ix+k]=src[d+k]; continue}
    const lum=(blue-mean)*.48+(g-g0)*.25+(r-r0)*.27,shine=clip((r-r0)*.00272+(g-g0)*.00136)
    let noise=((seed=(Math.imul(seed,1664525)+1013904223)|0)/2147483648)*(m.rc?5.9:3)
    const shade=(.941+Math.min(.102,lum/199))*(1+(sy-.5)*.043)
    let f=(1-shine)*shade
    for(let k=0;k<3;k++)q[ix+k]=b[ix+k]=byte(mask*(target[k]*f+shine*254+noise)+(1-mask)*src[d+k])
    if(c===5&&side>.70&&sx>side-.057){
     let dist=side-sx,center=.561,delta=(sy-center)/.026
     let band=clip((dist-.004)*1200)*clip((.026-dist)*1000),cut=clip(14*(1-delta*delta-(dist/.029)**2))
     let pocket=clip(.046*1100-dist*1100)
     let weld=clip(1-Math.abs(dist-.045)*550)+clip(1-Math.abs(dist-.041)*650)
     for(let k=0;k<3;k++){
      let color=b[ix+k]*(1-.32*band)+(.86*tape[k]+20)*.32*band
      color=color*(1-.067*pocket-.28*weld)+noise*1.6*pocket
      if(cut>0)color=color*(1-cut)+cut*(tape[k]*(.94+lum*.0015)+noise)
      b[ix+k]=q[ix+k]=byte(color)
     }
    }
    const tx=(((sx-(flipped?1-x0:x0)+warp)+(sy-y0)*tilt)/left*N+size*.5)|0
    const ty=(((sy-y0)-(sx-x0)*tilt)/left*N+size*.5)|0
    if(tx>=0&&tx<size&&ty>=0&&ty<size)print(b,q,ix,ink,4*(c===5?ty+(size-1-tx)*size:tx+ty*size),shade,.68*shine,.978*mask,noise*.8)
  }
 }
 const z=1+rand()*([.021,.034,.108,.059,.067,.117,.012,.026,.023,.013,.067,.076,.008][hero]),ww=Math.floor(N/z),leftMargin=Math.round((N-ww)*rand()),topMargin=Math.floor((N-ww)*.52)
 return cropRGB(plain?b:q,leftMargin,topMargin,ww)
}
async function execute(){
const svg=svgIn||Ambalab2.svg(m,back,"piece",embed);return dec&&m.hero>=0&&!m.forceOpen?await live(m,svg):await flat(m,+dec,svg);}
let out=rgbCanvas(await execute());return out
}})();