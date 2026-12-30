"""echidna_paint.py ROOT OUT : the echidna who is the village's postie, made the way paint.py makes the quokka (read there how), with its own measures: a longer face that runs out into the beak, no ears, a body for the coat of spines. python echidna_body.py ROOT OUT, echidna_paint.py ROOT OUT, then postie.py OUT for the beak, the spines, cap and satchel
is on the quokka: warm grey brown, darker on crown, ears and back, paler at the snout, throat and belly, dark paws, a black button of a nose, a soft blush"""
import os,sys,numpy as np
from PIL import Image
from scipy import ndimage as ni
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from skin import sst,H,lay
R,O=sys.argv[1:3]
FUR,DARK,PALE,PAW,NOSE,INNER,BLUSH=map(H,('#7A553D','#4C3428','#D9B48A','#46322A','#1B1412','#7A553D','#D98A6E'))
def go(src,name):
    z=np.load(f'{O}/{name}.npz'); tex=np.asarray(Image.open(f'{R}/characters3d/{src}.webp').convert('RGB')).astype(float)/255; h,w=tex.shape[:2]; keys=dict(P=z['P'],Q=z['Q'],N=z['N'],m=np.c_[z['nose'],z['ear']*0,z['paw'],z['foot'],z['head'],z['tail'],z['arm'],z['wrist']].astype(float)); out,got,tex=lay(z['U'],z['I'],np.concatenate([keys[k] for k in('P','Q','N','m')],1),tex)
    P,Q,N=out[...,:3],out[...,3:6],out[...,6:9]; nose,ear,paw,foot,hd,tail,arm,wrist=[out[...,9+i] for i in range(8)]; N=N/np.maximum(np.linalg.norm(N,axis=-1,keepdims=True),1e-6)
    # the fine light and dark of the painted fur, free of its colours and of Wally's shades
    lum=tex@[.3,.55,.15]; sat=(tex.max(-1)-tex.min(-1))/np.maximum(tex.max(-1),.01); cream=sst(.62,.45,sat)*sst(.45,.6,lum); s=w/1024*5.
    def soft(m): return ni.gaussian_filter(lum*m*got,s)/np.maximum(ni.gaussian_filter(m*got*1.,s),1e-4)
    base=soft(cream+1e-4)*cream+soft(1-cream+1e-4)*(1-cream); det=lum/np.maximum(base,.05)
    x,y,zz=np.abs(Q[...,0]),Q[...,1],Q[...,2]
    det=np.where((foot>.5)|(paw>.5),np.clip(det,.80,1.12),np.clip(det,.90,1.10)); det=np.where((hd<.5)&(foot<.5)&(paw<.5),1+(ni.gaussian_filter(det,.6)-1)*.45,det); edge=sst(.04,.5,ni.gaussian_filter(cream*1.,s*1.6)*(1-ni.gaussian_filter(cream*1.,s*1.6))*4)*(hd<.5); det=1+(det-1)*(1-edge)      # Wally's own belly line is no line here
    det=1+(det-1)*sst(2,9,ni.distance_transform_edt(got)*1024/w)
    rng=np.random.default_rng(4); G=rng.random((40,40,40)); no=lambda f:ni.map_coordinates(G,[(Q[...,i]*f)%39 for i in range(3)],order=1)-.5
    # only the length of a few hairs: larger spots looked like wear
    wob=no(60)*.5+no(120)*.5; c=np.ones((h,w,3))*FUR; mix=lambda c,to,m:c*(1-m[...,None])+to*m[...,None]
    back=sst(.10,-.55,N[...,2]+wob*.5)*(1-hd); c=mix(c,DARK,.55*back); crown=hd*sst(1.06,1.24,y+wob*.05)*(1-.45*sst(.0,.2,zz)); c=mix(c,DARK,.50*crown); c=mix(c,DARK,.40*hd*sst(.05,-.2,zz))
    c=mix(c,c*[1.10,1.08,1.04],hd*sst(.0,.25,zz)*.6); c*=(1+.03*no(9)+.05*wob)[...,None]
    # snout, cheeks' lower half, chin and throat
    m=np.hypot(x/.150,(y-.815)/np.where(y>.815,.072,.130)); snout=sst(1.24,.66,m+wob*.12)*sst(.20,.32,zz); c=mix(c,PALE,.86*snout*hd)
    jaw=sst(.812,.690,y+wob*.02+.16*np.maximum(x-.12,0))*sst(.02,.20,zz)*hd; c=mix(c,PALE,.74*jaw); eye=np.hypot((x-.172)/.105,(y-.965)/.105); c=mix(c,PALE,.30*sst(1.25,.7,eye+wob*.1)*hd*sst(.1,.2,zz))
    mask=np.hypot((x-.075)/.175,(y-.940)/.150); c=mix(c,PALE,.72*sst(1.18,.62,mask+wob*.12)*sst(.10,.24,zz)*hd)
    bs=np.hypot(x/.118,(y-.886)/.108); c=mix(c,H('#5c4339'),.96*sst(1.30,.86,bs+wob*.05)*sst(.20,.28,zz)*hd)
    # belly: a soft egg from throat to the feet
    wide=np.interp(y,[.0,.12,.25,.40,.55,.68],[.10,.17,.205,.195,.165,.15]); b=(1-hd)*(1-arm)*(1-np.clip(foot,0,1))*(1-tail)*sst(1.24,.80,x/wide+wob*.16)*sst(.0,.42,N[...,2]+.25*(y>.5)); c=mix(c,PALE,.90*b)
    c=mix(c,DARK,.60*sst(.2,.9,tail)*sst(.2,-.5,N[...,1])+.35*sst(.3,1,tail)); c=mix(c,DARK,.45*sst(.0,1.,wrist)); c=mix(c,PAW,.90*sst(.15,.95,paw+wob*.12)); c=mix(c,PAW,.80*sst(.30,.95,foot+wob*.12)*sst(-.03,.10,zz+wob*.03))
    # ears: fur outside, skin within, the edge stays fur
    inn=sst(.80,.98,ear)*sst(.45,.75,N[...,2]+wob*.12)*sst(1.205,1.235,y+wob*.03); c=mix(c,INNER,.85*inn); c=mix(c,DARK,.35*sst(.3,.9,ear)*(1-inn)*sst(1.185,1.225,y))
    bl=np.exp(-(((x-.232)/.050)**2+((y-.862)/.040)**2)**1.0)*hd*sst(.05,.15,zz); c=mix(c,BLUSH,.62*bl)
    # soft shade where things meet: under the head, at the arms' roots, between the thighs, at the ears' roots
    sh=1-.22*(1-hd)*sst(.55,.665,y)-.10*sst(1.215,1.17,y)*sst(.05,.5,ear)*sst(1.12,1.16,y)*0; c*=sh[...,None]
    nz=nose>.5; c[nz]=NOSE; c=np.where(nz[...,None],c*(1+.6*np.clip(N[...,1:2],0,1)),c*(1+(det-1)*np.where(b>.5,.8,1.15))[...,None])
    im=Image.fromarray((np.clip(c,0,1)*255).round().astype('u1')); im.save(f'{O}/{name}.webp',quality=88 if 'lite' not in name else 84,method=6); im.save(f'{O}/{name}.png'); print(name,im.size)
for a,b in (('wally','echidna'),('wally-lite','echidna-lite')): go(a,b)
