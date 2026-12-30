"""folk_paint.py ROOT OUT NAME... : each villager's own coat over the skin folk_body.py has shaped (how: tools/blender/quokka/paint.py): the fine strokes of Wally's painted fur stay, every colour is
new and laid by where a point is on the animal. MARKS holds what is only its own: a numbat's stripes, a quoll's spots, a glider's line, a bilby's tail"""
import os,sys,numpy as np
from PIL import Image
from scipy import ndimage as ni
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE+'/../quokka'); from skin import sst,H,lay
mixc=lambda c,to,m:c*(1-m[...,None])+np.asarray(to)*m[...,None]
COATS=dict(      # fur, dark (back, crown), pale (snout, belly), paws, nose, inside of the ear, blush; how far the pale goes: snout, jaw, belly; how dark back and crown
 possum=('#A9A3A0','#6E676A','#F1E8DC','#8B7F80','#C77F78','#EDB5AC','#E99A8C',dict(back=.45,crown=.20,paw=.55)),
 bilby=('#AFA9B4','#7F7A88','#FBF3E8','#F3E6DA','#E79A96','#F4BDB2','#F0A096',dict(back=.40,crown=.25,paw=.75)),
 numbat=('#BE6E3F','#7E3D22','#F7E3C6','#A85F38','#1C1210','#E3A288','#EA8A6C',dict(back=.35,crown=.42,paw=.35)),
 quoll=('#A77B4E','#76522F','#F4E3C8','#8A6240','#C9807A','#E6A898','#E79078',dict(back=.35,crown=.30,paw=.45)),
 glider=('#8F98A8','#5C6474','#FBF5EA','#D9B8AE','#D98C8C','#E9AFA8','#F09C98',dict(back=.35,crown=.05,paw=.70)))
def marks(who,c,d):
    x,y,z,N,wob,hd,tail,sT,ear,arm=(d[k] for k in('x','y','z','N','wob','hd','tail','sT','ear','arm')); X=d['X']; body=(1-hd)*(1-sst(.2,.8,tail)); tl=sst(.35,.8,tail)
    if who=='numbat':
        band=.5+.5*np.cos((y-.12+.25*np.maximum(-z,0)*0+wob*.012)*2*np.pi/.088); on=body*(1-arm)*sst(.08,-.10,N[...,2]+wob*.25)*sst(.13,.17,y)*sst(.62,.56,y); c=mixc(c,H('#5E2C1B'),on*sst(.35,.05,band)*.80); c=mixc(c,H('#FFF1DC'),on*sst(.62,.86,band)*.95)
        # the dark line through the eye with a pale one over and under it
        ln=lambda off,wd:np.exp(-((y-(.985+off)-.10*(x-.158)*0)/wd)**4)*hd*sst(.075,.125,x+wob*.02)*sst(-.16,-.05,z)*(1-ear); c=mixc(c,H('#FCE9CE'),ln(.0,.100)*.75); c=mixc(c,H('#54281A'),ln(-.004,.038)*.92)
        c=mixc(c,H('#E2A878'),tl*(.30+.5*sst(.2,1,sT))*(.7+wob)); 
    if who=='quoll':
        rng=np.random.default_rng(8); S=[]      # round cream spots over back, sides and thighs, no two too near, both sides alike in number, not in place
        for _ in range(4000):
            a,h=rng.uniform(-np.pi,np.pi),rng.uniform(.13,.60); p=np.array([a,h])
            if abs(a)<1.05: continue
            if all(np.hypot((((a-s[0]+np.pi)%(2*np.pi))-np.pi)*.24,h-s[1])>.062+s[2] for s in S): S.append((a,h,rng.uniform(.016,.030)))
        an=np.arctan2(X,z+.0); on=body*(1-arm)*sst(-.62,-.30,N[...,1])      # not on the belly's underside, where a round spot would be drawn out to a line
        for a,h,r in S: dd=np.hypot((((an-a+np.pi)%(2*np.pi))-np.pi)*np.hypot(x,z),y-h); c=mixc(c,H('#FFF6E6'),on*sst(r*1.18,r*.82,dd+wob*.006)*.96)
        for a,b,r in ((.085,1.165,.024),(.215,1.085,.022),(.0,1.205,.020),(.265,.985,.017)): dd=np.hypot(x-a,y-b); c=mixc(c,H('#FFF6E6'),hd*(1-ear)*sst(.02,-.02,z-.20)*sst(-.32,-.05,z)*sst(r*1.15,r*.8,dd+wob*.006)*.95)
        for a,h,r in S[:14]: dd=np.hypot((((an-a+np.pi)%(2*np.pi))-np.pi)*np.maximum(np.hypot(x,z),.1),y-(1.03+(h-.36)*.75)); c=mixc(c,H('#FFF6E6'),hd*(1-ear)*sst(-.04,-.09,z)*sst(r*1.15,r*.8,dd+wob*.006)*.95)
    if who=='glider':
        ln=np.exp(-((x-.0)/(.040+.02*sst(1.0,1.2,y)))**4)*hd*sst(.905,.955,y)*sst(-.36,-.25,z+0*x); c=mixc(c,H('#343A48'),ln*.92); c=mixc(c,H('#3C4250'),np.exp(-(X/.036)**4)*(1-sst(.2,.8,tail))*sst(.10,-.15,N[...,2])*sst(.05,-.05,z)*sst(1.0,.9,y)*.88)
        ey=np.hypot((x-.158)/.120,(y-.985)/.122); c=mixc(c,H('#4C5362'),sst(1.12,.86,ey+wob*.08)*hd*sst(.02,.14,z)*.80); c=mixc(c,H('#343A48'),tl*sst(.72,.92,sT+wob*.05)*.9)
        c=mixc(c,H('#FBF5EA'),hd*np.exp(-(((x-.215)/.06)**2+((y-.845)/.05)**2))*.8*sst(.0,.1,z))
        flap=body*(1-arm)*np.exp(-((np.abs(np.arctan2(x,z))-1.42)/.10)**2)*sst(.12,.18,y)*sst(.60,.52,y); c=mixc(c,H('#434A59'),flap*.8)
    if who=='bilby': c=mixc(c,H('#2F2B33'),tl*sst(.10,.22,sT+wob*.04)*sst(.64,.56,sT+wob*.04)*.95); c=mixc(c,H('#FFFDF8'),tl*sst(.58,.66,sT+wob*.04)*.98); m=np.exp(-(((x)/.05)**2))*hd*sst(.24,.34,z)*sst(.99,.90,y); c=mixc(c,H('#FBF3E8'),m*.45)
    if who=='possum':
        c=mixc(c,H('#3A353B'),tl*sst(.14,.40,sT+wob*.05)*.93); ey=np.hypot((x-.158)/.105,(y-.985)/.110); c=mixc(c,H('#7C7478'),sst(1.25,.90,ey+wob*.08)*hd*sst(.02,.14,z)*.55)
        old=hd*np.exp(-(((x-.245)/.075)**2+((y-.83)/.085)**2))*sst(.0,.1,z); c=mixc(c,H('#FBF6EF'),old*.8); c=mixc(c,H('#FBF6EF'),hd*sst(1.10,1.20,y)*np.exp(-(x/.09)**2)*sst(-.1,.1,z)*.6); c=mixc(c,H('#FFFFFF'),ear*sst(.55,.98,d['sE'])*.5)
    return c
def go(R,O,who,lite):
    src='wally-lite' if lite else 'wally'; name=who+('-lite' if lite else ''); fur,dark,pale,paw_,nos,inner,blush=map(H,COATS[who][:7]); K=COATS[who][7]
    z=np.load(f'{O}/{name}.npz'); tex=np.asarray(Image.open(f'{R}/characters3d/{src}.webp').convert('RGB')).astype(float)/255; h,w=tex.shape[:2]; keys=dict(P=z['P'],Q=z['Q'],N=z['N'],m=np.c_[z['nose'],z['ear'],z['paw'],z['foot'],z['head'],z['tail'],z['arm'],z['wrist'],z['sT'],z['sE']].astype(float)); out,got,tex=lay(z['U'],z['I'],np.concatenate([keys[k] for k in('P','Q','N','m')],1),tex)
    Q,N=out[...,3:6],out[...,6:9]; nose,ear,paw,foot,hd,tail,arm,wrist,sT,sE=[out[...,9+i] for i in range(10)]; N=N/np.maximum(np.linalg.norm(N,axis=-1,keepdims=True),1e-6)
    lum=tex@[.3,.55,.15]; sat=(tex.max(-1)-tex.min(-1))/np.maximum(tex.max(-1),.01); cream=sst(.62,.45,sat)*sst(.45,.6,lum); s=w/1024*5.
    soft=lambda m:ni.gaussian_filter(lum*m*got,s)/np.maximum(ni.gaussian_filter(m*got*1.,s),1e-4)
    base=soft(cream+1e-4)*cream+soft(1-cream+1e-4)*(1-cream); det=lum/np.maximum(base,.05); x,y,zz=np.abs(Q[...,0]),Q[...,1],Q[...,2]
    det=np.where((foot>.5)|(paw>.5),np.clip(det,.80,1.12),np.clip(det,.90,1.10)); det=np.where((hd<.5)&(foot<.5)&(paw<.5),1+(ni.gaussian_filter(det,.6)-1)*.45,det); edge=sst(.04,.5,ni.gaussian_filter(cream*1.,s*1.6)*(1-ni.gaussian_filter(cream*1.,s*1.6))*4)*(hd<.5); det=1+(det-1)*(1-edge); det=1+(det-1)*sst(2,9,ni.distance_transform_edt(got)*1024/w)
    G=np.random.default_rng(4).random((40,40,40)); no=lambda f:ni.map_coordinates(G,[(Q[...,i]*f)%39 for i in range(3)],order=1)-.5
    wob=no(60)*.5+no(120)*.5; c=np.ones((h,w,3))*fur
    c=mixc(c,dark,K['back']*sst(.10,-.55,N[...,2]+wob*.5)*(1-hd)); c=mixc(c,dark,K['crown']*hd*sst(1.06,1.24,y+wob*.05)*(1-.45*sst(.0,.2,zz))); c=mixc(c,dark,(K['crown']*.8)*hd*sst(.05,-.2,zz)); c=mixc(c,np.clip(c*[1.08,1.07,1.05],0,1),hd*sst(.0,.25,zz)*.6); c*=(1+.03*no(9)+.05*wob)[...,None]
    d=dict(X=Q[...,0],x=x,y=y,z=zz,N=N,wob=wob,hd=hd,tail=tail,sT=sT,sE=sE,ear=ear,arm=arm)
    c=marks(who,c,d) if who in('numbat','quoll','glider') else c
    # snout, cheeks' lower half, chin and throat, belly
    m=np.hypot(x/.150,(y-.815)/np.where(y>.815,.072,.130)); c=mixc(c,pale,.88*sst(1.24,.66,m+wob*.12)*sst(.20,.32,zz)*hd); c=mixc(c,pale,.78*sst(.812,.690,y+wob*.02+.16*np.maximum(x-.12,0))*sst(.02,.20,zz)*hd)
    if who in('quoll','bilby'): c=mixc(c,pale,.30*sst(1.25,.7,np.hypot((x-.172)/.105,(y-.965)/.105)+wob*.1)*hd*sst(.1,.2,zz))
    wide=np.interp(y,[.0,.12,.25,.40,.55,.68],[.10,.17,.205,.195,.165,.15]); b=(1-hd)*(1-arm)*(1-np.clip(foot,0,1))*(1-tail)*sst(1.24,.80,x/wide+wob*.16)*sst(.0,.42,N[...,2]+.25*(y>.5)); c=mixc(c,pale,.92*b)
    c=mixc(c,dark,.25*sst(.2,.9,tail)*sst(.2,-.5,N[...,1])); c=mixc(c,paw_,.6*K['paw']*sst(.0,1.,wrist)); c=mixc(c,paw_,.95*sst(.15,.95,paw+wob*.12)*min(1,K['paw']+.3)); c=mixc(c,paw_,.90*min(1,K['paw']+.3)*sst(.30,.95,foot+wob*.12)*sst(-.03,.10,zz+wob*.03))
    c=marks(who,c,d) if who in('bilby','possum') else c
    inn=sst(.80,.98,ear)*sst(.35,.70,N[...,2]+.35*np.sign(Q[...,0])*N[...,0]+wob*.10)*sst(.10,.24,sE+wob*.03)*sst(1.02,.90,sE); c=mixc(c,inner,.88*inn); c=mixc(c,dark,.18*sst(.3,.9,ear)*(1-inn)*sst(.3,.6,sE))
    c=mixc(c,blush,.66*np.exp(-(((x-.232)/.050)**2+((y-.862)/.040)**2))*hd*sst(.05,.15,zz)); c*=(1-.22*(1-hd)*sst(.55,.665,y))[...,None]
    nz=nose>.5; c[nz]=nos; c=np.where(nz[...,None],c*(1+.5*np.clip(N[...,1:2],0,1)),c*(1+(det-1)*np.where(b>.5,.8,1.15))[...,None])
    Image.fromarray((np.clip(c,0,1)*255).round().astype('u1')).save(f'{O}/{name}.webp',quality=84 if lite else 88,method=6); print(name,'painted')
if __name__=='__main__':
    R,O=sys.argv[1:3]
    for x in sys.argv[3:] or COATS: go(R,O,x,False); go(R,O,x,True)
