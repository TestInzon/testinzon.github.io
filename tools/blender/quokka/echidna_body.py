"""echidna_body.py ROOT OUT : the echidna who is the village's postie, made the way body.py makes the quokka (read there how), with its own measures: a longer face that runs out into the beak, no ears, a body for the coat of spines. python echidna_body.py ROOT OUT, echidna_paint.py ROOT OUT, then postie.py OUT for the beak, the spines, cap and satchel
model stay, and every point goes where a quokka has it: a round head with full cheeks and a small snout, no neck, a pear of a body on long hind feet, small round ears in the
fur, a short thin tail. The skin gets a paint of its own (paint). Writes OUT/echidna.glb(.gz), OUT/echidna-lite.glb(.gz) and their pictures"""
import sys,json,struct,gzip,os,numpy as np
from scipy.interpolate import PchipInterpolator
from scipy import ndimage as ni
from PIL import Image
R,O=sys.argv[1:3]; os.makedirs(O,exist_ok=True)
sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# ---- the head, as a shape round its own middle
C0=np.array([0,1.28,.05]); C1=np.array([0,.945,.060])
def ell(p,c,r): q=(p-np.array(c))/np.array(r); l=np.linalg.norm(q,axis=-1); g=np.linalg.norm(q/np.array(r),axis=-1); return l*(l-1)/np.maximum(g,1e-9)
def melt(k,*d):
    a=d[0]
    for b in d[1:]: h=np.clip(.5+.5*(b-a)/k,0,1); a=b*(1-h)+a*h-k*h*(1-h)
    return a
def head(p):
    x=np.abs(p[...,0]); q=np.stack([x,p[...,1],p[...,2]],-1)
    d=melt(.13,ell(q,(0,.030,-.015),(.292,.262,.275)),ell(q,(.128,-.112,.045),(.180,.150,.195)))      # skull, soft cheeks
    return melt(.13,d,ell(q,(0,-.055,.235),(.098,.090,.120)))                                          # it runs out into the beak
def ray(D,lo=.05,hi=.9):
    t=np.full(len(D),hi); 
    for _ in range(90): t=np.maximum(t-np.maximum(head(D*t[:,None]),0)*.8,lo)
    return t
Y=PchipInterpolator([-.05,.08,.13,.25,.393,.62,.85,.98,1.10],[-.05,.080,.105,.160,.250,.425,.590,.670,.735])
def trunk(p,sh=None):
    y=p[:,1]; q=p.copy(); q[:,1]=Y(y)
    if sh=='leg': bx=np.interp(y,[0,.12,.30,.45,.62],[.98,.97,.90,.92,1.05])
    else: bx=np.interp(y,[0,.12,.30,.45,.60,.75,.88,1.0,1.1],[1.16,1.28,1.46,1.52,1.52,1.46,1.36,1.27,1.18])
    q[:,0]=p[:,0]*bx
    zc=np.interp(y,[0,.3,.6,.9,1.1],[0,-.02,-.01,.02,.03]); bz=np.interp(y,[0,.12,.30,.6,.8,1.,1.1],[1,1,1.0,1.06,1.16,1.3,1.2]); q[:,2]=zc+(p[:,2]-zc)*bz+np.interp(y,[0,.3,.7,1.1],[0,.0,.02,.03]); return q
def glb(f):
    b=open(f,'rb').read(); L=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+L]); return b,L,g,bytearray(b[28+L:])
def uvs(name): return glb(f'{R}/characters3d/{name}.glb')
def go(src,name):
    b,L,g,B=glb(f'{R}/characters3d/{src}.glb'); pr=g['meshes'][0]['primitives'][0]; N=g['nodes']; jn=g['skins'][0]['joints']
    def acc(i):
        a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; T={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5126:'<f4'}[a['componentType']]; w={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]; st=(v.get('byteStride') or w*np.dtype(T).itemsize)//np.dtype(T).itemsize
        return np.frombuffer(B,T,a['count']*st,v['byteOffset']).reshape(-1,st),v['byteOffset']
    Pq,po=acc(pr['attributes']['POSITION']); P=Pq[:,:3]/32767*2.2; Nq,no=acc(pr['attributes']['NORMAL']); J=acc(pr['attributes']['JOINTS_0'])[0]; W=acc(pr['attributes']['WEIGHTS_0'])[0]/255.; W=W/W.sum(1,keepdims=True); I=acc(pr['indices'])[0].reshape(-1,3).astype(int); ib,ibo=acc(g['skins'][0]['inverseBindMatrices']); U=acc(pr['attributes']['TEXCOORD_0'])[0][:,:2]/65535.
    par={c:i for i,nd in enumerate(N) for c in nd.get('children',[])}
    def at(i): t=np.array(N[i].get('translation',[0,0,0]),float); return t+(at(par[i]) if i in par else 0)
    nm=[N[i]['name'] for i in jn]; X={k:at(i) for k,i in zip(nm,jn)}; w=lambda *s:sum(((J==nm.index(x))*W).sum(1) for x in s)
    F1=lambda f,p:f(np.array([p],float))[0]
    # the nose is a piece of its own
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _,inv=np.unique(np.round(P*5e4).astype(int),axis=0,return_inverse=True); inv=inv.ravel(); T=inv[I]; e=np.r_[T[:,:2],T[:,1:]]; lab=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(inv.max()+1,)*2),directed=False)[1][inv]; nose=lab!=np.bincount(lab).argmax()
    # ---- where every point goes
    def hd(p):
        v=p-C0; v=v*np.array([1,1.06,1]); l=np.maximum(np.linalg.norm(v,axis=1),1e-6); D=v/l[:,None]; return C1+D*ray(D)[:,None]
    ears=w('earL','earR'); hw=w('head','jaw')+ears; Q=np.zeros_like(P); new={}; wst={}
    H=hd(P); Q+=H*(w('head','jaw'))[:,None]
    for s,sg in (('L',1),('R',-1)):
        # an ear: short, round, in the fur, nearer the middle
        a0=np.array([sg*.185,1.475,-.055]); ax=np.array([sg*.40,.915,-.06]); ax/=np.linalg.norm(ax); th=np.array([0,.07,1.]); th-=ax*(th@ax); th/=np.linalg.norm(th); sd=np.cross(ax,th)
        v=P-a0; u=v@ax; k=v@sd; t=v@th; big=w('ear'+s)>.85; S=np.clip(u/u[big].max(),0,1); b_=np.linspace(0,1,15); mi=np.array([(k[big&(np.abs(S-q)<.06)].min(),k[big&(np.abs(S-q)<.06)].max(),t[big&(np.abs(S-q)<.06)].mean()) if (big&(np.abs(S-q)<.06)).sum()>3 else (np.nan,)*3 for q in b_])
        for c_ in range(3): ok=np.isfinite(mi[:,c_]); mi[:,c_]=np.interp(b_,b_[ok],mi[ok,c_])
        lo,hi,tm=[np.interp(S,b_,mi[:,c_]) for c_ in range(3)]; kk=(k-(lo+hi)/2)/np.maximum((hi-lo)/2,.012); RR=.092; h_=S*1.72*RR-.0*RR; half=RR*np.sqrt(np.clip(1-((h_-.72*RR)/RR)**2,.0,1)); u2=np.where(u>0,h_,u*.6); k=np.clip(kk,-1.15,1.15)*half; t=(t-tm)*.40; wd=1.
        root=np.array([sg*.150,1.190,.010]); ax2=np.array([sg*.34,.94,-.03]); ax2/=np.linalg.norm(ax2); th2=np.array([sg*.28,.0,1.]); th2-=ax2*(th2@ax2); th2/=np.linalg.norm(th2); sd2=np.cross(ax2,th2)
        E=root+u2[:,None]*ax2+(k*wd)[:,None]*sd2+(t*.92)[:,None]*th2; m=w('ear'+s); g_=0*m; Q+=(E*g_[:,None]+H*(1-g_)[:,None])*m[:,None]; new['ear'+s]=root
        # arms: a little shorter and rounder, where the wider shoulders are
        sh=X['arm'+s]; to=np.array([sg*.240,.588,.055]); f=lambda p,sh=sh,to=to:to+(p-sh)*np.array([.80,.80,.95])
        # rounder than a wallaby's: thicker round its own middle line, most at the upper arm, running out at the wrist
        el_,wr=X['fore'+s],X['hand'+s]; d1,d2=el_-sh,wr-el_; t1=np.clip((P-sh)@d1/(d1@d1),0,1); t2=np.clip((P-el_)@d2/(d2@d2),0,1); m1=sh+d1*t1[:,None]; m2=el_+d2*t2[:,None]; r1,r2=np.linalg.norm(P-m1,axis=1),np.linalg.norm(P-m2,axis=1); near=sst(-.03,.03,r1-r2)[:,None]; mid=m1*(1-near)+m2*near; along=t1*(1-near[:,0])+(1+t2)*near[:,0]
        wst[s]=np.interp(along,[1.15,2.],[0,1])*(w(*(k+s for k in('arm','fore','hand','thumb','index','fingers')))>.5); fat=np.interp(along,[0,.5,1.,1.6,2.],[1.10,1.22,1.24,1.14,1.03]); Pa=mid+(P-mid)*fat[:,None]; Q+=f(Pa)*w(*(k+s for k in('arm','fore','hand','thumb','index','fingers')))[:,None]
        for k in('arm','fore','hand','thumb','index','fingers'): new[k+s]=f(X[k+s])
        ft=lambda p,sg=sg:np.stack([sg*.215+(p[...,0]-sg*.265)*.98,p[...,1]*.95,p[...,2]*1.02+.055],-1); Q+=ft(P)*w('foot'+s)[:,None]; new['foot'+s]=F1(lambda p:trunk(p,'leg'),X['foot'+s]); new['foot'+s][1]=.10
        new['leg'+s]=F1(lambda p:trunk(p,'leg'),X['leg'+s])
    Q+=trunk(P)*w('root','hips','chest','neck')[:,None]+trunk(P,'leg')*w('legL','legR')[:,None]
    # the tail: short, thin, down to the ground
    t0=np.array([0,.34,-.286]); path=np.array([X['tail1'],X['tail2'],[.36,.05,-.98]]); base=F1(trunk,t0)
    def tail(p):
        d1=path[1]-path[0]; l1=np.linalg.norm(d1); d2=path[2]-path[1]; l2=np.linalg.norm(d2); s1=np.clip((p-path[0])@d1/l1/l1,-.6,1); s2=np.clip((p-path[1])@d2/l2/l2,0,1.3); on=np.where((s2>0)[:,None],path[1]+d2*s2[:,None],path[0]+d1*s1[:,None]); off=p-on; s=np.where(s2>0,l1+s2*l2,s1*l1)/(l1+l2)
        a=np.array([0,.19,-.235]); b_=np.array([.0,.09,-.33]); c=np.array([.0,.075,-.42]); u=np.clip(s,-.3,1.3)[:,None]; mid=np.where(u<0,a+(b_-a)*2*u*.9,(1-u)**2*a+2*u*(1-u)*b_+u*u*c); return mid+off*np.interp(s,[-.2,0,.25,.6,1],[.95,.60,.34,.30,.30])[:,None]
    Q+=tail(P)*w('tail1','tail2')[:,None]; new['tail1']=F1(tail,X['tail1']); new['tail2']=F1(tail,X['tail2'])
    if nose.any():
        c=P[nose].mean(0); tip=C1+np.array([0,-.026,.560]); Q[nose]=tip+(P[nose]-c)*[.56,.60,.60]
    for k in('hips','chest','neck'): new[k]=F1(trunk,X[k])
    new['head']=np.array([0,.690,.045]); new['jaw']=np.array([0,.745,.11]); new['root']=X['root']
    # points that lie on each other stay together; a little smoothing where two parts meet
    c=np.bincount(inv); Q=np.stack([np.bincount(inv,Q[:,k])/c for k in range(3)],1); E=np.r_[I[:,:2],I[:,1:],I[:,[2,0]]]; E=inv[np.r_[E,E[:,::-1]]]; dg=np.bincount(E[:,0],minlength=len(Q))[:,None]
    mix_=np.bincount(inv,((hw>.02)&(hw<.98))|((w('tail1')>.02)&(w('tail1')<.98))|((ears>.02)&(ears<.98))|(w('footL','footR')>.02)&(w('footL','footR')<.98)|(w('armL','armR')>.005)&(w('armL','armR')<.995)|(w('legL','legR')>.01)&(w('legL','legR')<.99)&(P[:,1]>.22))/c; mix_=(mix_>0).astype(float)
    for _ in range(2): t=np.zeros_like(mix_); np.add.at(t,E[:,0],mix_[E[:,1]]); mix_=np.maximum(mix_,.6*t/dg[:,0])
    for _ in range(26 if 'lite' not in src else 9): t=np.zeros_like(Q); np.add.at(t,E[:,0],Q[E[:,1]]); Q=Q+(t/dg-Q)*(.5*np.clip(mix_,0,1))[:,None]
    # what is left of folds and steps goes, all over the body, without the shape growing thinner; not at fingers, toes, ears and face, which are fine as they are
    fine=np.bincount(inv,np.clip(hw+w('handL','handR','thumbL','thumbR','indexL','indexR','fingersL','fingersR','footL','footR')+nose,0,1))/c; go_=1-sst(.0,.45,fine)
    for _ in range(3): t=np.zeros_like(go_); np.add.at(t,E[:,0],go_[E[:,1]]); go_=np.minimum(go_,t/dg[:,0])
    for k_ in range(70 if 'lite' not in src else 16):
        for m_ in(.55,-.57): t=np.zeros_like(Q); np.add.at(t,E[:,0],Q[E[:,1]]); Q=Q+(t/dg-Q)*(m_*go_)[:,None]
    Qw=Q; Q=Q[inv]; f=np.cross(Q[I[:,1]]-Q[I[:,0]],Q[I[:,2]]-Q[I[:,0]]); n=np.zeros((len(Qw),3)); [np.add.at(n,inv[I[:,k]],f) for k in range(3)]; n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12); n1=n[inv]
    print(name,'size',Q.min(0).round(3),Q.max(0).round(3),'head width %.3f'%np.ptp(Q[(w('head')>.9),0]))
    q=np.round(Q/2.2*32767).astype('<i2'); pq=Pq.copy(); pq[:,:3]=q; B[po:po+pq.nbytes]=pq.tobytes(); nq=Nq.copy(); nq[:,:3]=np.round(n1*127); B[no:no+nq.nbytes]=nq.tobytes(); ac=g['accessors'][pr['attributes']['POSITION']]; ac['min'],ac['max']=q.min(0).tolist(),q.max(0).tolist()
    for x,k in zip(jn,nm): p=par.get(x); N[x]['translation']=[round(float(t),5) for t in new[k]-(new[N[p]['name']] if p is not None else 0)]
    ib=ib.copy()
    for i,k in enumerate(nm): ib[i,12:15]=-new[k]
    B[ibo:ibo+ib.nbytes]=ib.astype('<f4').tobytes(); X_=g['extras']; X_.update(id='echidna',name='Echidna',height=1.24,sitDrop=.05,sitLeg=1.2,neckR=[.24,.21]); X_.pop('tall',0); X_['head']=dict(w=.32,front=.36,back=-.24,top=1.255)
    X_['face']['z']=.12; X_['face']['eye'].update(x=.150,y=.992,rx=.054,ry=.063,iris='#1E1210',irisLow='#5A3A2A',ir=.053,ia=1.10,ix=-.010,iy=-.002,pr=.62,glint=[.010,.026,.0165],lash='#1D110B'); X_['face']['brow'].update(x=.156,y=1.092,w=.036,h=.016,t=.0070,rot=-.20,col='#3A271E')
    X_['face']['mouth'].update(y=.782,w=.105,curve=.052,cleft=.012,t=.0050,line='#3A2117',inner='#661C1E',tongue='#DE7A78',open=.060,ow=.024,oh=.032,oy=-.022,phil=.032)
    X_['sockets']=dict(hat=['head',[0,1.245,.05]],face=['head',[0,.985,.35]],neck=['neck',[0,.66,.05]],back=['chest',[0,.45,-.24]],chest=['chest',[0,.50,.28]],waist=['hips',[0,.30,0]],handL=['handL',None],handR=['handR',None])
    js=json.dumps(g,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); r=struct.pack('<III',0x46546C67,2,28+len(js)+len(B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(B),0x004E4942)+bytes(B); open(f'{O}/{name}.glb','wb').write(r); open(f'{O}/{name}.glb.gz','wb').write(gzip.compress(r,9,mtime=0))
    np.savez(f'{O}/{name}.npz',P=P,Q=Q,U=U,I=I,N=n1,nose=nose,ear=ears,paw=w('handL','handR','thumbL','thumbR','indexL','indexR','fingersL','fingersR'),foot=w('footL','footR'),head=hw,tail=w('tail1','tail2'),arm=w('armL','armR','foreL','foreR'),wrist=np.clip(np.maximum(*[wst[k] for k in 'LR']),0,1))
for a,b_ in (('wally','echidna'),('wally-lite','echidna-lite')): go(a,b_)
