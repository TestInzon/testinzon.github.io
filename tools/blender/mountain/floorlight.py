"""the light on the floor of Stamp's hall without the floor's pattern (which the page draws itself, sharp: hall-floor.js).
   python3 floorlight.py floor.webp floor-light.webp   from the picture room.py makes: the picture divided by its own pattern"""
import sys,numpy as np
from PIL import Image
def gauss(a,s):
    r=int(s*3+1); k=np.exp(-.5*(np.arange(-r,r+1)/s)**2); k/=k.sum()
    for ax in (0,1): b=np.pad(a,[(r,r) if i==ax else (0,0) for i in (0,1)],mode='edge'); a=np.apply_along_axis(lambda v:np.convolve(v,k,'valid'),ax,b)
    return a
def grow(m,n):
    for _ in range(n): m=m|np.roll(m,1,0)|np.roll(m,-1,0)|np.roll(m,1,1)|np.roll(m,-1,1)
    return m
back,front=-15.,20.; lin=lambda h:np.array([((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)/255>.04045 else int(h[i:i+2],16)/255/12.92 for i in (1,3,5)])
im=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)/255; Y,X=im.shape[:2]; L=np.where(im>.04045,((im+.055)/1.055)**2.4,im/12.92)
x,y=np.meshgrid((np.arange(X)+.5)/X*22-11,(np.arange(Y)+.5)/Y*35)   # y: metres from the far wall
def pat(x,y):
    u=(x+11)%2.75-1.375; t=y%2.75-1.375; k=((np.floor((x+11)/2.75)+np.floor(y/2.75))%2)[...,None]; c=lin('#e9dcc2')*(1-k)+lin('#d5c19b')*k; d=np.abs(u)+np.abs(t); e=np.maximum(abs(u),abs(t))
    def A(m,col): c[m]=lin(col)
    A(e>1.355,'#b99a62'); A(d<.62,'#c9962f'); A(d<.52,'#3f77ae'); A(d<.24,'#e6c25c'); A((abs(d-1.32)<.035)&(k[...,0]>0),'#c9962f')
    for s in (-9.1,9.1): A(abs(x-s)<.09,'#c9962f'); A((abs(x-s)>.09)&(abs(x-s)<.30),'#4a80b4')
    z=y+back; rug=(abs(x)<1.72)&(z>1.7); A(rug,'#2f69ad'); A(rug&(abs(x)>1.44)&(abs(x)<1.60),'#e2b03f'); A((abs(x)<1.72)&(abs(z-1.86)<.08),'#e2b03f'); q=(z%1.6)-.8; A(rug&(abs(x)*1.1+abs(q)<.30)&(abs(x)<1.2),'#e2b03f'); A(rug&(abs(x)*1.1+abs(q)<.20),'#2f69ad'); A(rug&(abs(abs(x)-.95)*1.3+abs((z%.8)-.4)<.11),'#7fb0de'); return c
if __name__=='__main__':
    P=pat(x,y); R=(L/P)[...,:2].mean(-1); u=(x+11)%2.75-1.375; t=y%2.75-1.375; d=np.abs(u)+np.abs(t); e=np.maximum(abs(u),abs(t)); z=y+back
    dark=grow(im.max(-1)<.05,3); rug=(abs(x)<1.36)&(z>2.05); q=(z%1.6)-.8; rug&=~(abs(x)*1.1+abs(q)<.38)&~(abs(abs(x)-.95)*1.3+abs((z%.8)-.4)<.18)
    pale=(d>.70)&(abs(d-1.32)>.09)&(e<1.31)&(abs(abs(x)-9.1)>.36)&~((abs(x)<1.8)&(z>1.6)); ok=(pale|rug)&~dark
    CAP=1.25; full=(im[...,:2].max(-1)>.985); R[full]=CAP; R=np.minimum(R*np.where((abs(x)<1.72)&(z>1.7),.52,1.)*np.where(full,99,1),CAP)      # on the runner less was taken off: brought to the stone's measure
    print('stone',np.median(R[pale&~dark&~full]),'runner',np.median(R[rug&~full])); W=ok.astype(float); W[full&~dark]=1
    a,b=gauss(R*W,2.2),gauss(W,2.2); out=a/np.maximum(b,1e-4); a,b=gauss(R*W,12.),gauss(W,12.); wide=a/np.maximum(b,1e-9); m=np.clip(gauss(W,2.2)/.08,0,1); out=out*m+wide*(1-m); out=np.where(gauss(W,12.)<1e-5,.45,out)
    e=np.sqrt(np.clip(out/CAP,0,1)); Image.fromarray((e*255+.5).astype(np.uint8)).save(sys.argv[2],quality=84,method=6)
