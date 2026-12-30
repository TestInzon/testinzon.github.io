"""folk_body.py ROOT OUT NAME... : the villagers with fur who stroll in the world and stop for a talk (villagers3d.js): an old possum, a bilby, a numbat, a spotted quoll and a
young sugar glider. Made the way tools/blender/quokka/body.py makes the quokka (read there how): Wally's finished model keeps its bones, skin, fingers and fine fur, and every
point goes where this animal has it. What makes each one stands in ANIMALS: head, width, ears, tail, nose, eyes, and in folk_paint.py its coat.
Writes OUT/<name>.glb(.gz), OUT/<name>-lite.glb(.gz), and what folk_paint.py needs"""
import sys,json,struct,gzip,os,numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); nrm=lambda v:np.array(v,float)/np.linalg.norm(v)
C0=np.array([0,1.28,.05]); C1=np.array([0,.945,.060])
def ell(p,c,r): q=(p-np.array(c))/np.array(r); l=np.linalg.norm(q,axis=-1); g=np.linalg.norm(q/np.array(r),axis=-1); return l*(l-1)/np.maximum(g,1e-9)
def melt(k,*d):
    a=d[0]
    for b in d[1:]: h=np.clip(.5+.5*(b-a)/k,0,1); a=b*(1-h)+a*h-k*h*(1-h)
    return a
# ---- what each one is. skull, cheek, snout: middle and radii round the head's own middle; ear: root, the way it points, length, half width at 0, 1/4, 1/2, 3/4, 1 of it, how far it opens outwards
# tail: three points and how thick (times Wally's) at 0, 1/4, .6, 1; bx: how wide the body is at the heights HX
HX=[0,.12,.30,.45,.60,.75,.88,1.0,1.1]
ANIMALS=dict(
 possum=dict(Name='Possum',skull=((0,.045,-.015),(.305,.270,.285)),cheek=((.140,-.110,.040),(.192,.165,.205)),snout=((0,-.085,.250),(.098,.080,.135)),bx=[1.1,1.20,1.40,1.50,1.54,1.50,1.38,1.27,1.18],
   ear=dict(root=(.185,1.150,.000),to=(.52,.85,-.02),L=.215,w=[.062,.094,.104,.088,.020],round=.52,open=.32),tail=((0,.19,-.235),(-.06,.060,-.52),(-.44,.20,-.60)),tr=[.95,1.05,1.55,1.75,1.55],nose=(-.052,.366,.74),
   eye=dict(x=.158,y=.985,rx=.064,ry=.072,iris='#3A2412',irisLow='#7A5230'),brow=dict(x=.164,y=1.106,rot=-.22,col='#F2EEE8',w=.048,h=.022,t=.0115),mouth=dict(y=.800,w=.112)),
 bilby=dict(Name='Bilby',skull=((0,.040,-.015),(.285,.262,.275)),cheek=((.125,-.110,.045),(.172,.150,.195)),snout=((0,-.075,.285),(.082,.070,.180)),bx=[1.05,1.12,1.24,1.30,1.32,1.32,1.30,1.25,1.18],
   ear=dict(root=(.128,1.150,-.005),to=(.34,.94,-.12),L=.500,w=[.050,.092,.108,.088,.018],round=.66,open=.40),tail=((0,.19,-.235),(.02,.10,-.52),(.14,.36,-.74)),tr=[.95,.70,.60,.80,.95],nose=(-.046,.452,.62),
   eye=dict(x=.158,y=.985,rx=.060,ry=.070,iris='#24140C',irisLow='#5C3A24'),brow=dict(x=.164,y=1.100,rot=-.24,col='#7B7580'),mouth=dict(y=.792,w=.104)),
 numbat=dict(Name='Numbat',skull=((0,.035,-.020),(.282,.255,.272)),cheek=((.122,-.110,.040),(.172,.150,.195)),snout=((0,-.078,.265),(.086,.072,.160)),bx=[1.08,1.16,1.28,1.34,1.36,1.34,1.30,1.25,1.18],
   ear=dict(root=(.162,1.165,.005),to=(.36,.93,-.02),L=.185,w=[.050,.066,.066,.052,.012],round=.50,open=.35),tail=((0,.19,-.235),(.04,.075,-.56),(.26,.40,-.80)),tr=[.95,1.10,1.75,2.10,1.90],nose=(-.050,.415,.62),
   eye=dict(x=.158,y=.985,rx=.059,ry=.067,iris='#24130B',irisLow='#6A3E22'),brow=dict(x=.164,y=1.098,rot=-.20,col='#5E2E18'),mouth=dict(y=.795,w=.108)),
 quoll=dict(Name='Quoll',skull=((0,.038,-.015),(.292,.262,.278)),cheek=((.132,-.112,.040),(.180,.156,.198)),snout=((0,-.080,.255),(.092,.076,.140)),bx=[1.08,1.14,1.24,1.28,1.30,1.30,1.28,1.24,1.18],
   ear=dict(root=(.178,1.150,.005),to=(.46,.89,-.02),L=.165,w=[.056,.082,.086,.068,.022],round=.50,open=.32),tail=((0,.19,-.235),(-.03,.065,-.54),(-.24,.30,-.78)),tr=[.95,.90,1.20,1.45,1.45],nose=(-.050,.378,.70),
   eye=dict(x=.158,y=.985,rx=.062,ry=.070,iris='#2A170C',irisLow='#6E4726'),brow=dict(x=.166,y=1.102,rot=-.20,col='#54371F'),mouth=dict(y=.800,w=.116)),
 glider=dict(Name='Glider',skull=((0,.045,-.015),(.312,.280,.288)),cheek=((.145,-.110,.045),(.190,.165,.205)),snout=((0,-.090,.232),(.078,.064,.110)),bx=[1.05,1.10,1.22,1.30,1.34,1.32,1.30,1.25,1.18],
   ear=dict(root=(.205,1.110,-.005),to=(.74,.67,.02),L=.230,w=[.060,.098,.106,.084,.022],round=.48,open=.30),tail=((0,.19,-.235),(.05,.07,-.55),(.42,.34,-.66)),tr=[.95,.95,1.40,1.60,1.35],nose=(-.066,.326,.56),
   eye=dict(x=.158,y=.985,rx=.074,ry=.084,iris='#1C100B',irisLow='#4A3022',ir=.064),brow=dict(x=.166,y=1.120,rot=-.22,col='#5B5F6B',w=.036),mouth=dict(y=.806,w=.092)),
)
def headfn(A):
    def head(p):
        q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1); return melt(.085,melt(.12,ell(q,*A['skull']),ell(q,*A['cheek'])),ell(q,*A['snout']))
    return head
Y=PchipInterpolator([-.05,.08,.13,.25,.393,.62,.85,.98,1.10],[-.05,.080,.105,.160,.250,.425,.590,.670,.735])
def glb(f): b=open(f,'rb').read(); L=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+L]),bytearray(b[28+L:])
def go(R,O,who,lite):
    A=ANIMALS[who]; head=headfn(A); src='wally-lite' if lite else 'wally'; name=who+('-lite' if lite else ''); g,B=glb(f'{R}/characters3d/{src}.glb'); pr=g['meshes'][0]['primitives'][0]; N=g['nodes']; jn=g['skins'][0]['joints']
    def ray(D,lo=.05,hi=.9):
        t=np.full(len(D),hi)
        for _ in range(90): t=np.maximum(t-np.maximum(head(D*t[:,None]),0)*.8,lo)
        return t
    def trunk(p,sh=None):
        y=p[:,1]; q=p.copy(); q[:,1]=Y(y); bx=np.interp(y,[0,.12,.30,.45,.62],[.98,.97,.90,.92,1.05]) if sh=='leg' else np.interp(y,HX,A['bx']); q[:,0]=p[:,0]*bx
        zc=np.interp(y,[0,.3,.6,.9,1.1],[0,-.02,-.01,.02,.03]); bz=np.interp(y,[0,.12,.30,.6,.8,1.,1.1],[1,1,1.0,1.06,1.16,1.3,1.2]); q[:,2]=zc+(p[:,2]-zc)*bz+np.interp(y,[0,.3,.7,1.1],[0,.0,.02,.03]); return q
    def acc(i):
        a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; T={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5126:'<f4'}[a['componentType']]; w={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]; st=(v.get('byteStride') or w*np.dtype(T).itemsize)//np.dtype(T).itemsize
        return np.frombuffer(B,T,a['count']*st,v['byteOffset']).reshape(-1,st),v['byteOffset']
    Pq,po=acc(pr['attributes']['POSITION']); P=Pq[:,:3]/32767*2.2; Nq,no=acc(pr['attributes']['NORMAL']); J=acc(pr['attributes']['JOINTS_0'])[0]; W=acc(pr['attributes']['WEIGHTS_0'])[0]/255.; W=W/W.sum(1,keepdims=True); I=acc(pr['indices'])[0].reshape(-1,3).astype(int); ib,ibo=acc(g['skins'][0]['inverseBindMatrices']); U=acc(pr['attributes']['TEXCOORD_0'])[0][:,:2]/65535.
    par={c:i for i,nd in enumerate(N) for c in nd.get('children',[])}
    def at(i): t=np.array(N[i].get('translation',[0,0,0]),float); return t+(at(par[i]) if i in par else 0)
    nm=[N[i]['name'] for i in jn]; X={k:at(i) for k,i in zip(nm,jn)}; w=lambda *s:sum(((J==nm.index(x))*W).sum(1) for x in s); F1=lambda f,p:f(np.array([p],float))[0]
    _,inv=np.unique(np.round(P*5e4).astype(int),axis=0,return_inverse=True); inv=inv.ravel(); T=inv[I]; e=np.r_[T[:,:2],T[:,1:]]; lab=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(inv.max()+1,)*2),directed=False)[1][inv]; nose=lab!=np.bincount(lab).argmax()
    def hd(p): v=(p-C0)*np.array([1,1.06,1]); l=np.maximum(np.linalg.norm(v,axis=1),1e-6); D=v/l[:,None]; return C1+D*ray(D)[:,None]
    ears=w('earL','earR'); hw=w('head','jaw')+ears; Q=np.zeros_like(P); new={}; wst={}; H=hd(P); Q+=H*(w('head','jaw'))[:,None]; E_=A['ear']; along=np.zeros(len(P))
    for s,sg in (('L',1),('R',-1)):
        a0=np.array([sg*.185,1.475,-.055]); ax=nrm([sg*.40,.915,-.06]); th=np.array([0,.07,1.]); th=nrm(th-ax*(th@ax)); sd=np.cross(ax,th)
        v=P-a0; u=v@ax; k=v@sd; t=v@th; big=w('ear'+s)>.85; S=np.clip(u/u[big].max(),0,1); b_=np.linspace(0,1,15); mi=np.array([(k[big&(np.abs(S-q)<.06)].min(),k[big&(np.abs(S-q)<.06)].max(),t[big&(np.abs(S-q)<.06)].mean()) if (big&(np.abs(S-q)<.06)).sum()>3 else (np.nan,)*3 for q in b_])
        for c_ in range(3): ok=np.isfinite(mi[:,c_]); mi[:,c_]=np.interp(b_,b_[ok],mi[ok,c_])
        lo,hi,tm=[np.interp(S,b_,mi[:,c_]) for c_ in range(3)]; kk=(k-(lo+hi)/2)/np.maximum((hi-lo)/2,.012); half=PchipInterpolator([0,.25,.5,.75,1],E_['w'])(S); rd=E_.get('round',.80); half=np.where(S>rd,np.interp(rd,[0,.25,.5,.75,1],E_['w'])*np.sqrt(np.clip(1-((S-rd)/(1.005-rd))**2,.004,1)),half); u2=np.where(u>0,S*E_['L'],u*.6); k=np.clip(kk,-1.15,1.15)*half; t=(t-tm)*(.40 if E_['L']<.3 else .55)
        root=np.array(E_['root'])*[sg,1,1]; ax2=nrm(np.array(E_['to'])*[sg,1,1]); th2=np.array([sg*E_['open'],.0,1.]); th2=nrm(th2-ax2*(th2@ax2)); sd2=np.cross(ax2,th2); bend=-.10*np.clip(u2,0,None)**2/max(E_['L'],.01) if E_['L']>.3 else 0*u2
        E=root+u2[:,None]*ax2+k[:,None]*sd2+(t*.92+bend)[:,None]*th2; m=w('ear'+s); g_=sst(.0,.75,m)*(P[:,0]*sg>0); Q+=(E*g_[:,None]+H*(1-g_)[:,None])*m[:,None]; new['ear'+s]=root; along=np.where(m>.3,S,along)
        sh=X['arm'+s]; to=np.array([sg*.240,.588,.055]); f=lambda p,sh=sh,to=to:to+(p-sh)*np.array([.80,.80,.95])
        el_,wr=X['fore'+s],X['hand'+s]; d1,d2=el_-sh,wr-el_; t1=np.clip((P-sh)@d1/(d1@d1),0,1); t2=np.clip((P-el_)@d2/(d2@d2),0,1); m1=sh+d1*t1[:,None]; m2=el_+d2*t2[:,None]; r1,r2=np.linalg.norm(P-m1,axis=1),np.linalg.norm(P-m2,axis=1); near=sst(-.03,.03,r1-r2)[:,None]; mid=m1*(1-near)+m2*near; al=t1*(1-near[:,0])+(1+t2)*near[:,0]
        AR=[k+s for k in('arm','fore','hand','thumb','index','fingers')]; wst[s]=np.interp(al,[1.15,2.],[0,1])*(w(*AR)>.5); fat=np.interp(al,[0,.5,1.,1.6,2.],[1.10,1.22,1.24,1.14,1.03]); Q+=f(mid+(P-mid)*fat[:,None])*w(*AR)[:,None]
        for k in AR: new[k]=f(X[k])
        ft=lambda p,sg=sg:np.stack([sg*.215+(p[...,0]-sg*.265)*.98,p[...,1]*.95,p[...,2]*A.get('foot',.86)+.045],-1); Q+=ft(P)*w('foot'+s)[:,None]; new['foot'+s]=F1(lambda p:trunk(p,'leg'),X['foot'+s]); new['foot'+s][1]=.10; new['leg'+s]=F1(lambda p:trunk(p,'leg'),X['leg'+s])
    Q+=trunk(P)*w('root','hips','chest','neck')[:,None]+trunk(P,'leg')*w('legL','legR')[:,None]
    path=np.array([X['tail1'],X['tail2'],[.36,.05,-.98]]); a_,b_,c_=map(np.array,A['tail']); sT=np.zeros(len(P))
    def tail(p,keep=False):
        d1=path[1]-path[0]; l1=np.linalg.norm(d1); d2=path[2]-path[1]; l2=np.linalg.norm(d2); s1=np.clip((p-path[0])@d1/l1/l1,-.6,1); s2=np.clip((p-path[1])@d2/l2/l2,0,1.3); on=np.where((s2>0)[:,None],path[1]+d2*s2[:,None],path[0]+d1*s1[:,None]); off=p-on; s=np.where(s2>0,l1+s2*l2,s1*l1)/(l1+l2); u=np.clip(s,-.3,1.3)[:,None]
        mid=np.where(u<0,a_+(b_-a_)*2*u*.9,(1-u)**2*a_+2*u*(1-u)*b_+u*u*c_)
        # a bushy tail that turns up: what lies round Wally's line lies round the new line
        T0=np.where((s2>0)[:,None],d2/l2,d1/l1); T1=np.where(u<0,b_-a_,2*(1-u)*(b_-a_)+2*u*(c_-b_)); T1=T1/np.linalg.norm(T1,axis=1,keepdims=True); ax=np.cross(T0,T1); sn=np.linalg.norm(ax,axis=1,keepdims=True); cs=(T0*T1).sum(1,keepdims=True); k=ax/np.maximum(sn,1e-6); off=off*cs+np.cross(k,off)*sn+k*(k*off).sum(1,keepdims=True)*(1-cs)
        fat=np.interp(s,[-.2,0,.25,.6,1],A['tr']); out=mid+off*fat[:,None]
        if keep: sT[:]=np.clip(s,0,1.1)
        return out
    Q+=tail(P,True)*w('tail1','tail2')[:,None]; new['tail1']=F1(tail,X['tail1']); new['tail2']=F1(tail,X['tail2'])
    c=P[nose].mean(0); ny,nz,ns=A['nose']; Q[nose]=C1+np.array([0,ny,nz])+(P[nose]-c)*ns
    for k in('hips','chest','neck'): new[k]=F1(trunk,X[k])
    new['head']=np.array([0,.690,.045]); new['jaw']=np.array([0,.745,.11]); new['root']=X['root']
    c=np.bincount(inv); Q=np.stack([np.bincount(inv,Q[:,k])/c for k in range(3)],1); E=np.r_[I[:,:2],I[:,1:],I[:,[2,0]]]; E=inv[np.r_[E,E[:,::-1]]]; dg=np.maximum(np.bincount(E[:,0],minlength=len(Q)),1)[:,None]
    mix_=np.bincount(inv,((hw>.02)&(hw<.98))|((w('tail1')>.02)&(w('tail1')<.98))|((ears>.02)&(ears<.98))|(w('footL','footR')>.02)&(w('footL','footR')<.98)|(w('armL','armR')>.005)&(w('armL','armR')<.995)|(w('legL','legR')>.01)&(w('legL','legR')<.99)&(P[:,1]>.22))/c; mix_=(mix_>0).astype(float)
    avg=lambda x:np.stack([np.bincount(E[:,0],x[E[:,1],i],len(x)) for i in range(x.shape[1])],1)/dg
    for _ in range(2): mix_=np.maximum(mix_,.6*avg(mix_[:,None])[:,0])
    for _ in range(9 if lite else 26): Q=Q+(avg(Q)-Q)*(.5*np.clip(mix_,0,1))[:,None]
    fine=np.bincount(inv,np.clip(hw+w('handL','handR','thumbL','thumbR','indexL','indexR','fingersL','fingersR','footL','footR')+nose,0,1))/c; go_=1-sst(.0,.45,fine)
    for _ in range(3): go_=np.minimum(go_,avg(go_[:,None])[:,0])
    for k_ in range(16 if lite else 70):
        for m_ in(.55,-.57): Q=Q+(avg(Q)-Q)*(m_*go_)[:,None]
    Qw=Q; Q=Q[inv]; f=np.cross(Q[I[:,1]]-Q[I[:,0]],Q[I[:,2]]-Q[I[:,0]]); n=np.stack([sum(np.bincount(inv[I[:,k]],f[:,i],len(Qw)) for k in range(3)) for i in range(3)],1); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12); n1=n[inv]
    print(name,'size',Q.min(0).round(3),Q.max(0).round(3))
    q=np.round(Q/2.2*32767).astype('<i2'); pq=Pq.copy(); pq[:,:3]=q; B[po:po+pq.nbytes]=pq.tobytes(); nq=Nq.copy(); nq[:,:3]=np.round(n1*127); B[no:no+nq.nbytes]=nq.tobytes(); ac=g['accessors'][pr['attributes']['POSITION']]; ac['min'],ac['max']=q.min(0).tolist(),q.max(0).tolist()
    for x,k in zip(jn,nm): p=par.get(x); N[x]['translation']=[round(float(t),5) for t in new[k]-(new[N[p]['name']] if p is not None else 0)]
    ib=ib.copy()
    for i,k in enumerate(nm): ib[i,12:15]=-new[k]
    B[ibo:ibo+ib.nbytes]=ib.astype('<f4').tobytes(); X_=g['extras']; X_.update(id=who,name=A['Name'],height=1.26,sitDrop=.05,sitLeg=1.2,neckR=[.24,.21]); X_.pop('tall',0); X_['head']=dict(w=.32,front=.36,back=-.24,top=1.255)
    X_['face']['z']=.12; X_['face']['eye'].update({**dict(rx=.058,ry=.066,ir=.053,ia=1.10,ix=-.010,iy=-.002,pr=.62,glint=[.010,.026,.0165],lash='#1D110B'),**A['eye']}); X_['face']['brow'].update({**dict(w=.040,h=.018,t=.0075,rot=-.20),**A['brow']})
    X_['face']['mouth'].update({**dict(curve=.052,cleft=.012,t=.0050,line='#3A2117',inner='#661C1E',tongue='#DE7A78',open=.060,ow=.024,oh=.032,oy=-.022,phil=.032),**A['mouth']})
    X_['sockets']=dict(hat=['head',[0,1.245,.05]],face=['head',[0,.985,.35]],neck=['neck',[0,.66,.05]],back=['chest',[0,.45,-.24]],chest=['chest',[0,.50,.28]],waist=['hips',[0,.30,0]],handL=['handL',None],handR=['handR',None])
    js=json.dumps(g,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); r=struct.pack('<III',0x46546C67,2,28+len(js)+len(B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(B),0x004E4942)+bytes(B); open(f'{O}/{name}.glb','wb').write(r); open(f'{O}/{name}.glb.gz','wb').write(gzip.compress(r,9,mtime=0))
    np.savez(f'{O}/{name}.npz',P=P,Q=Q,U=U,I=I,N=n1,nose=nose,ear=ears,paw=w('handL','handR','thumbL','thumbR','indexL','indexR','fingersL','fingersR'),foot=w('footL','footR'),head=hw,tail=w('tail1','tail2'),arm=w('armL','armR','foreL','foreR'),wrist=np.clip(np.maximum(*[wst[k] for k in 'LR']),0,1),sT=sT,sE=along)
if __name__=='__main__':
    R,O=sys.argv[1:3]; os.makedirs(O,exist_ok=True)
    for x in sys.argv[3:] or ANIMALS: go(R,O,x,False); go(R,O,x,True)
