"""emu.py OUT [full|lite] : the emu who coaches in the village, a character of our own like the ten: bones with the same names (and one more, neck2, for the long neck), eyes, brows and
a beak that the game moves (characters3d.js, loadFolk). One smooth round body with the soft fine feather strokes that Maggie, Kiki and Sunny have, folded wings, a long blue neck, long bare legs with big
feet. The owner, 30 Dec 2026: "He should be a neat fella", "Smooth shape (but still has feathers) on the body"; rows of scales "look like a coat", and a bill in two dark halves "like he has two mouths":
no rows, no rims, and one bill, cut in two along its smile (bill), that shows one line when it is shut.
Writes OUT/emu.glb(.gz), OUT/emu-lite.glb(.gz) and their pictures. What the emu wears: outfit.py"""
import bpy,sys,os,json,struct,gzip,math,numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from PIL import Image
from scipy import ndimage as ni
from scipy.interpolate import CubicSpline
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE+'/../quokka',HERE+'/../wear']
from skin import lay,sst,H
from surfnets import surfnets
D=math.pi/180; nrm=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def ell(p,c,r): q=(p-np.array(c))/np.array(r); l=np.linalg.norm(q,axis=-1); g=np.linalg.norm(q/np.array(r),axis=-1); return l*(l-1)/np.maximum(g,1e-9)
def melt(k,*d):      # k below 0: what they share, with a soft edge
    if k<0: return -melt(-k,*[-e for e in d])
    a=d[0]
    for b in d[1:]: h=np.clip(.5+.5*(b-a)/k,0,1); a=b*(1-h)+a*h-k*h*(1-h)
    return a
def rod(p,L,R):
    """round a chain of points, thicker and thinner along it"""
    L=np.array(L,float); R=np.array(R,float); o=np.full(len(p),9.)
    for a,b,r,s in zip(L[:-1],L[1:],R[:-1],R[1:]): t=np.clip((p-a)@(b-a)/((b-a)@(b-a)),0,1); o=np.minimum(o,np.linalg.norm(p-a-t[:,None]*(b-a),axis=1)-(r+(s-r)*t))
    return o
def chain(P,n): P=np.array(P,float); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; return CubicSpline(t,P)(np.linspace(0,t[-1],n))
# ---- the shape, in the characters' own measure (they are about 1.9 high)
NECK=chain([(0,.98,.17),(0,1.14,.262),(0,1.29,.270),(0,1.44,.210),(0,1.62,.185)],26); NR=np.interp(np.linspace(0,1,26),[0,.25,.5,.75,1],[.225,.165,.122,.112,.125])
HC=np.array([0,1.720,.190]); EYE=dict(x=.158,y=1.748)
def mir(p): q=p.copy(); q[:,0]=np.abs(q[:,0]); return q
MID=np.array([0,.895,-.070]); TOP=nrm(np.array([0,.80,.60])); SIDE_=np.array([1.,0,0]); UP_=np.cross(TOP,SIDE_); COLLAR=.60
def flow(p):
    """how far from the neck towards the tail (0 at the collar, about 2.5 at the tail), and where round about (0..1): feathers lie along it"""
    q=p-MID; l=np.maximum(np.linalg.norm(q,axis=-1),1e-6); return np.arccos(np.clip(q@TOP/l,-1,1))-COLLAR,np.arctan2(q@SIDE_,q@UP_)/(2*math.pi)+.5
def body(p):
    q=mir(p); c,s=math.cos(.20),math.sin(.20); r=q-[0,.895,-.070]; r=np.stack([r[:,0],r[:,1]*c-r[:,2]*s,r[:,1]*s+r[:,2]*c],1); t=ell(r,(0,0,0),(.348,.305,.418)); t=melt(.14,t,ell(q,(0,.655,-.025),(.285,.170,.175))); t=melt(.10,t,ell(q,(0,.800,-.440),(.115,.075,.150)))      # hips, and a short round tail
    hd=melt(.08,ell(q,HC,(.292,.262,.280)),ell(q,HC+[.120,-.110,.045],(.180,.142,.200)))
    for x,L in ((0,[(0,1.930,.250),(0,2.045,.265),(0,2.110,.190),(0,2.095,.095)]),(.062,[(.050,1.930,.215),(.066,2.020,.215),(.074,2.062,.140),(.070,2.045,.065)])): hd=melt(.030,hd,rod(q,chain(L,12),np.interp(np.linspace(0,1,12),[0,.35,.75,1],[.058,.060,.042,.016] if not x else [.046,.046,.032,.012])))      # the tuft, short, combed back in one sweep
    return melt(.055,melt(.13,t,rod(p,NECK,NR)),hd)
LEG=[(.165,.60,-.03),(.166,.355,-.045),(.170,.075,-.010)]
def leg(p):
    d=rod(p,[(.165,.62,-.03),(.166,.46,-.040),(.166,.355,-.045),(.169,.22,-.030),(.170,.070,-.010)],[.058,.046,.044,.037,.045]); d=melt(.03,d,ell(p,(.166,.355,-.046),(.057,.060,.060)))
    for a,l,r in ((0,.250,.050),(34,.200,.043),(-34,.200,.043)): c,s=math.cos(a*D),math.sin(a*D); d=melt(.032,d,rod(p,[(.170,.052,-.015),(.170+s*l*.62,.050,-.015+c*l*.62),(.170+s*l,.036,-.015+c*l)],[.047,r,r*.74]))
    d=melt(.03,d,rod(p,[(.170,.050,-.01),(.170,.040,-.090)],[.044,.033])); return np.maximum(d,-p[:,1]+.002)
def bill(p,low):
    """one bill, broad and short, cut in two along a smile: the lower half is a little narrower and lies under the upper one, both end in the same corners"""
    q=p-[0,1.664,.440]; cut,w,l=halves(q); return melt(-.004,l,cut+.0010) if low else melt(-.005,w,-cut)
def halves(q):      # where the cut runs (above it: the upper half), the whole bill, and the shape of its lower half
    x,y,z=q[:,0],q[:,1],q[:,2]; return y+.031-3.2*x**2+.05*np.maximum(z,0),melt(.03,ell(q,(0,-.004,.034),(.122,.060,.146)),ell(q,(0,.028,-.005),(.080,.050,.095))),ell(q,(0,-.020,.020),(.082,.033,.108))
ARM=[(.292,1.030,.040),(.352,.925,.045),(.374,.805,.055),(.366,.695,.070)]; AN=nrm(np.array([1.,.30,.0]))
def arm(p):
    """a folded wing: a flat leaf that lies along the body, three round tips"""
    q=p.copy(); c=np.array(ARM[1]); d=(q-c)@AN; q=q+np.outer(d,AN)*.75; A=np.array(ARM); t=melt(.03,rod(q,A,[.082,.108,.098,.052]))
    for dz,dy,r in ((-.062,-.035,.036),(0,-.062,.040),(.058,-.030,.034)): t=melt(.022,t,rod(q,[A[2]+[0,0,dz*.5],A[3]+[0,dy,dz]],[.055,r]))
    return t*.6
BONES=dict(root=(None,(0,0,0)),hips=('root',(0,.72,-.05)),chest=('hips',(0,.92,.0)),neck=('chest',(0,1.10,.225)),neck2=('neck',(0,1.29,.270)),head=('neck2',(0,1.480,.200)),jaw=('head',(0,1.640,.430)),
  legL=('hips',LEG[0]),legR=('hips',None),footL=('legL',LEG[2]),footR=('legR',None),armL=('chest',ARM[0]),armR=('chest',None),foreL=('armL',ARM[1]),foreR=('armR',None),handL=('foreL',ARM[2]),handR=('foreR',None),tail1=('hips',(0,.90,-.42)))
for k in BONES:
    if BONES[k][1] is None: a=BONES[k[:-1]+'L'][1]; BONES[k]=(BONES[k][0],(-a[0],a[1],a[2]))
NAMES=list(BONES); num={k:i for i,k in enumerate(NAMES)}; AT=np.array([BONES[k][1] for k in NAMES],float)
def surface(fn,lo,hi,h,ratio):
    ax=[np.arange(a-2*h,b+2.5*h,h) for a,b in zip(lo,hi)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1); g=fn(G.reshape(-1,3)).reshape(G.shape[:3]); V,Q=surfnets(g,h,[a[0] for a in ax])
    for _ in range(3): e=h*.2; d=np.stack([fn(V+np.eye(3)[i]*e)-fn(V-np.eye(3)[i]*e) for i in range(3)],1)/(2*e); V=V-d*(fn(V)/np.maximum((d**2).sum(1),1e-6))[:,None].clip(-h,h)
    return thin(V,Q,ratio)
def thin(V,Q,ratio):
    m=bpy.data.meshes.new('d'); m.from_pydata(V.tolist(),[],Q.tolist()); o=bpy.data.objects.new('d',m); bpy.context.scene.collection.objects.link(o); d=o.modifiers.new('d','DECIMATE'); d.ratio=ratio; d.use_collapse_triangulate=True; d.use_symmetry=True; d.symmetry_axis='X'; e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V=np.array([v.co[:] for v in e.vertices]); e.calc_loop_triangles(); F=np.array([t.vertices[:] for t in e.loop_triangles]); bpy.data.objects.remove(o,do_unlink=True); return V,F
def unwrap(V,F,margin=.006):
    m=bpy.data.meshes.new('u'); m.from_pydata(V.tolist(),[],F.tolist()); o=bpy.data.objects.new('u',m); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=62*D,island_margin=margin,area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT'); uv=np.array([l.uv[:] for l in m.uv_layers[0].data]); L=np.array([l.vertex_index for l in m.loops]); bpy.data.objects.remove(o,do_unlink=True); return uv.reshape(-1,3,2),L.reshape(-1,3)
def weights(P,kind,side):
    W=np.zeros((len(P),len(NAMES))); y=P[:,1]; s='L' if side>0 else 'R'
    if kind=='body':
        t=np.linalg.norm(P[:,None]-NECK[None],axis=2); k=t.argmin(1); on=np.clip(1-(t.min(1)-NR[k])/.07,0,1); along=k/25.
        hd=sst(1.430,1.560,y); hd=np.maximum(hd,sst(1.47,1.52,y)*(P[:,2]>.32)); n2=sst(.36,.60,along)*on*(1-hd); n1=np.maximum(0,sst(.10,.34,along)*on*(1-hd)-n2); rest=1-hd-n1-n2
        th=sst(.71,.55,y)*sst(.0,.10,np.abs(P[:,0])); hip=sst(1.0,.76,y)*(1-th); ch=1-th-hip; W[:,num['head']]=hd; W[:,num['neck2']]=n2; W[:,num['neck']]=n1; W[:,num['chest']]=rest*ch; W[:,num['hips']]=rest*hip
        for q,g in (('L',1),('R',-1)): W[:,num['leg'+q]]=rest*th*(P[:,0]*g>0)
    if kind=='leg': f=sst(.13,.07,y); f=np.maximum(f,(P[:,2]>.05)*sst(.16,.12,y)); W[:,num['foot'+s]]=f; W[:,num['leg'+s]]=1-f
    if kind=='up': W[:,num['head']]=1
    if kind=='low': W[:,num['jaw']]=1
    if kind=='arm':
        A=np.array(ARM)*[side,1,1]; d=[np.clip((P-a)@(b-a)/((b-a)@(b-a)),0,1) for a,b in zip(A[:-1],A[1:])]; t=sum(d); a=sst(.0,.35,t); f=sst(.75,1.25,t); h=sst(1.75,2.2,t); W[:,num['chest']]=1-a; W[:,num['arm'+s]]=a*(1-f); W[:,num['fore'+s]]=a*f*(1-h); W[:,num['hand'+s]]=a*f*h
    return W
def frond(o,y,z,L,w,bend,rows,thick=.10,cup=.25,curl=0.):
    """one long feather from o along y, its face to z: a flat closed leaf. Its picture: a stripe of the atlas"""
    t=np.linspace(0,1,rows); x=nrm(np.cross(y,z)); W=w*np.interp(t,[0,.14,.50,.82,1],[.50,.86,1.,.86,.34]); mid=o+np.outer(t*L,y)+np.outer(bend*L*t*t,z)+np.outer(curl*L*t*t,x); V=[];U=[]
    for i in range(rows):
        for k,(a,b) in enumerate(((-1,0),(0,1),(1,0),(0,-1))): V.append(mid[i]+x*a*W[i]+z*(b*W[i]*thick*2-cup*abs(a)*W[i])); U.append((.5+.5*a*.94,t[i],b))
    F=[]
    for i in range(rows-1):
        for k in range(4): a=i*4+k; b=i*4+(k+1)%4; F+=[(a,b,b+4),(a,b+4,a+4)]
    F+=[(0,2,1),(0,3,2)]; return np.array(V),np.array(F),np.array(U)
def build(out,q):
    rng=np.random.default_rng(11); bpy.ops.wm.read_factory_settings(use_empty=True); parts=[]
    V,F=surface(body,(-.42,.40,-.64),(.42,2.19,.60),.0125 if q else .020,.11 if q else .13); parts.append(('body',0,V,F)); tree=BVHTree.FromPolygons(V.tolist(),F.tolist())
    for g in (1,-1):
        a,b=surface(leg,(.02,.0,-.16),(.34,.66,.28),.0105 if q else .015,.13 if q else .095); a=a*[g,1,1]; b=b if g>0 else b[:,::-1]; parts.append(('leg',g,a,b))
    for g in (1,-1): a,b=surface(arm,(.18,.60,-.06),(.56,1.16,.22),.013 if q else .020,.15 if q else .12); a=a*[g,1,1]; b=b if g>0 else b[:,::-1]; parts.append(('arm',g,a,b))
    for k,l in (('up',0),('low',1)): a,b=surface(lambda p:bill(p,l),(-.15,1.56,.26),(.15,1.78,.68),(.0055 if l else .0062) if q else .0095,(.42 if l else .24) if q else (.34 if l else .20)); parts.append((k,0,a,b))
    P=[];I=[];U=[];W=[];K=[];B=[]; n=0; Vs=[];Fs=[];kd=[]
    for k,g,v,f in parts: Vs.append(v); Fs.append(f+n); kd+=[(k,g)]*len(v); n+=len(v)
    V=np.concatenate(Vs); F=np.concatenate(Fs); uv,Lp=unwrap(V,F); uv=uv*[1,.76]+[0,.24]      # the lower quarter of the picture is for the feathers
    key=np.c_[Lp.ravel(),np.round(uv.reshape(-1,2)*65535).astype(int)]; u,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); src=Lp.ravel()[ix]; T=inv.ravel().reshape(-1,3); P=V[src]; UV=uv.reshape(-1,2)[ix]; UV=np.c_[UV[:,0],1-UV[:,1]]
    vn=np.zeros_like(V); fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); [np.add.at(vn,F[:,i],fn) for i in range(3)]; N=nrm(vn)[src]; kinds=np.array([k for k,g in kd])[src]; Wt=np.zeros((len(P),len(NAMES)))
    for k,g,v,f in parts:
        pass
    sg=np.array([g for k,g in kd])[src]
    for k,g in {(a,b) for a,b in kd}: m=(kinds==k)&(sg==g); Wt[m]=weights(P[m],k,g)
    wv=np.unique(np.round(P*2e4).astype(int),axis=0,return_inverse=True)[1].ravel(); k_=wv.max()+1; ew=np.unique(np.sort(wv[np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]])],1),axis=0); dg=np.maximum(np.bincount(ew.ravel(),minlength=k_),1)[:,None]; w0=np.zeros((k_,len(NAMES))); np.add.at(w0,wv,Wt); w0/=np.bincount(wv,minlength=k_)[:,None]; w1=w0      # skin follows its bones softly: no fold where neck and chest or neck and head meet
    for _ in range(10 if q else 4): t_=np.zeros_like(w1); np.add.at(t_,ew[:,0],w1[ew[:,1]]); np.add.at(t_,ew[:,1],w1[ew[:,0]]); w1=.4*w1+.6*t_/dg
    m_=(kinds=='body'); Wt[m_]=w1[wv][m_]; Wt/=Wt.sum(1,keepdims=True)
    # ---- the feathers: rows from below upwards, each lying over the one under it, all hanging down and back
    fe=[]; near=lambda p:tree.find_nearest(Vector(p))
    def put(p,n,L,w,tone,bend=.10,lift=.0,down=(0,-1.,-.18),who=None,rows=None,curl=0.):
        d=np.array(down,float); y=nrm(d-n*(d@n)+n*lift); z=nrm(n-y*(n@y)); v,f,u=frond(p-n*.012,y,z,L,w,bend,rows or (6 if q else 4),curl=curl); fe.append((v,f,u,tone,who if who is not None else p))
    base=len(P); Pn=[P];Nn=[N];Un=[UV];Wn=[Wt];Tn=[T]; tones=6; fk=[np.zeros(len(P))]; kk=list(kinds)
    from scipy.spatial import cKDTree
    bo=np.where(kinds=='body')[0]; kt=cKDTree(P[bo])
    for v,f,u,tone,who in fe:
        a=v[f[:,1]]-v[f[:,0]]; b=v[f[:,2]]-v[f[:,0]]; fnn=np.cross(a,b); vol=np.einsum('ij,ij->i',v[f[:,0]]-v.mean(0),fnn).sum(); f=f if vol>0 else f[:,::-1]; fnn=fnn if vol>0 else -fnn; vv=np.zeros_like(v); [np.add.at(vv,f[:,i],fnn) for i in range(3)]
        col=(tone+(u[:,0]*.92+.04))/tones; row=.985-.215*(1-u[:,1]) if 0 else 1-.012-(.216*(1-u[:,1])); Un.append(np.c_[col,row]); w=np.zeros((len(v),len(NAMES)))
        if isinstance(who,str): w[:,num[who]]=1
        else: j=bo[kt.query(np.array(who))[1]]; w[:]=Wt[j]
        if tone>=0 and not isinstance(who,str): w[:]=w[0]
        n0=N[bo[kt.query(v)[1]]] if not isinstance(who,str) else 0; Pn.append(v); Nn.append(nrm(nrm(vv)+.9*n0)); Wn.append(w); Tn.append(f+base); base+=len(v); fk.append(np.full(len(v),1.)); kk+=['frond']*len(v)
    P=np.concatenate(Pn); N=np.concatenate(Nn); UV=np.concatenate(Un); Wt=np.concatenate(Wn); T=np.concatenate(Tn); kinds=np.array(kk); nb=len(Pn[0])
    # ---- how open to the sky each point is
    al=BVHTree.FromPolygons(P.tolist(),T.tolist()); m=36; a=np.arange(m)*2.39996; z=1-(np.arange(m)+.5)/m; hm=np.stack([np.cos(a)*np.sqrt(1-z*z),np.sin(a)*np.sqrt(1-z*z),z],1); sky=np.zeros(len(P))
    for i in range(len(P)):
        c=N[i]; uu=nrm(np.cross(c,[.3,.9,.2] if abs(c[1])<.9 else [1,0,0])); vv=np.cross(c,uu); st=Vector(P[i]+c*.006); s=0.
        for k in range(m): r=al.ray_cast(st,Vector(uu*hm[k,0]+vv*hm[k,1]+c*hm[k,2]),.40)[3]; s+=hm[k,2]*((r/.40)**.5 if r is not None else 1.)
        sky[i]=s/hm[:,2].sum()
    e_=np.concatenate([Tn[0][:,[0,1]],Tn[0][:,[1,2]],Tn[0][:,[2,0]]]); wv=np.unique(np.round(P[:nb]*2e4).astype(int),axis=0,return_inverse=True)[1].ravel(); ew=wv[e_]; k_=wv.max()+1; s_=np.bincount(wv,sky[:nb],k_)/np.bincount(wv,minlength=k_); dg=np.bincount(np.r_[ew[:,0],ew[:,1]],minlength=k_)      # the shade runs softly from point to point
    for _ in range(5): s_=.4*s_+.6*(np.bincount(ew[:,0],s_[ew[:,1]],k_)+np.bincount(ew[:,1],s_[ew[:,0]],k_))/np.maximum(dg,1)
    sky[:nb]=s_[wv]; picture(out,q,P[:nb],N[:nb],UV[:nb],T[:len(Tn[0])],kinds[:nb],sky[:nb],tones)
    save(out,q,P,N,UV,Wt,T,kinds,sky); return P,T
SKIN,SKIN2,DARK,BROWN,BROWN2,LEGC,LEG2,BILL,BILL2,BLUSH,MOUTH=map(H,('#B9DCE6','#86BCD2','#5A4038','#94704F','#C39B72','#A8927F','#7D6A5E','#7B7078','#544C58','#F58F7C','#8E2B2E'))
def picture(out,q,P,N,U,T,kinds,sky,tones):
    S=1024 if q else 512; code=np.select([kinds=='body',kinds=='leg',kinds=='arm',kinds=='up',kinds=='low'],[0,1,2,3,4]).astype(float); o,got,_=lay(U,T,np.c_[P,N,code,sky],np.zeros((S,S,3))); Q,Nn,cd,ao=o[...,:3],o[...,3:6],np.round(o[...,6]),o[...,7]; Nn=nrm(Nn); x,y,z=np.abs(Q[...,0]),Q[...,1],Q[...,2]
    rng=np.random.default_rng(5); G=rng.random((48,48,48)); no=lambda fx,fy,fz:ni.map_coordinates(G,[(Q[...,i]*f+3)%47 for i,f in enumerate((fx,fy,fz))],order=1)-.5; fine=no(60,22,60)*.6+no(120,40,120)*.4; wide=no(7,7,7); mix=lambda c,to,a:c*(1-a[...,None])+np.asarray(to)*a[...,None]
    c=np.ones((S,S,3))*BROWN; c=mix(c,BROWN2,np.clip(.35+wide*.9+fine*.8,0,1))
    # the body: emu brown, darker along the back, lighter down the chest, and soft fine strokes that lie the way feathers lie
    u_,v_=flow(Q); hair=lambda m,n,sd: ni.map_coordinates(np.random.default_rng(sd).random((m+1,64)),[np.mod(v_*m,m),np.clip(u_*n+8,0,62)],order=1)-.5; strokes=hair(150,7,1)*.6+hair(64,4,2)*.6+hair(300,12,3)*.35
    front=sst(-.35,.85,Nn[...,2])*sst(.40,.75,y); back=sst(.1,.95,Nn[...,1])*sst(.25,-.35,Nn[...,2]); c=np.ones((S,S,3))*H('#9A7250'); c=mix(c,H('#C29A72'),front*.85); c=mix(c,H('#7C583F'),np.clip(back+.7*sst(1.9,2.6,u_),0,1)*.8); c=c*(1+.20*strokes+.05*wide)[...,None]
    # the neck: bare blue skin, brown feathers fading in from the chest, a dark mane behind, dark crown
    nk=sst(.14,-.16,u_+.16*strokes); c=mix(c,SKIN2,nk); c=mix(c,SKIN,nk*sst(1.26,1.62,y)*sst(-.2,.5,Nn[...,2]))
    ringy=.5+.5*np.sin((y+.012*np.sin(Q[...,0]*30))*95); c=mix(c,SKIN2*.86,.28*nk*sst(1.50,1.42,y)*ringy**3)
    d=np.sqrt((x/.262)**2+((y-1.690)/np.where(y>1.69,.205-.075*np.exp(-(x/.045)**2),.30))**2); face=sst(1.08,.94,d+.10*fine)*sst(.14,.26,z)      # the open face: a soft heart
    crown=sst(1.50,1.62,y)*(1-face)*(1-sst(.20,.34,z)*sst(1.66,1.58,y)); mane=sst(.0,-.6,Nn[...,2])*sst(1.14,1.36,y); c=mix(c,DARK,np.clip(np.maximum(crown,mane)*(.97+.2*fine),0,1)); c=mix(c,H('#7A5A4C'),np.clip(np.maximum(crown,mane)*(.16+.9*np.maximum(fine,0))*(1-.5*sst(1.9,1.6,y)),0,.4))
    c=mix(c,SKIN*1.06,.60*face*sst(1.78,1.62,y)); c=mix(c,[.93,.96,.96],.45*face*np.exp(-(((x-.158)/.125)**2+((y-1.748)/.125)**2)))
    c=mix(c,MOUTH*.8,sst(.056,.044,x)*sst(1.615,1.624,y)*sst(1.668,1.658,y-3.2*x*x)*sst(.40,.43,z))      # the throat, only to be seen between the two halves when they open
    bl=np.exp(-(((x-.222)/.054)**2+((y-1.628)/.040)**2)); c=mix(c,BLUSH,.72*bl*sst(.22,.30,z))
    lg=np.ones((S,S,3))*LEGC; sc=.5+.5*np.sin(y*150+3*np.sin(Q[...,0]*50)); lg=mix(lg,LEG2,.55*sc**4*sst(.10,.14,y)*sst(.60,.45,y)); lg=mix(lg,LEG2,.55*sst(.2,-.6,Nn[...,2])); ax=Q[...,2]; toe=sst(.165,.195,np.hypot(np.abs(x-.170),ax+.015)); lg=mix(lg,H('#3F3A3E'),toe*sst(.0,.35,Nn[...,1]+.3)*.9); lg=mix(lg,np.ones(3)*.78,.18*np.clip(Nn[...,1],0,1)*sst(.12,.05,y)); lg=mix(lg,BROWN,sst(.47,.55,y+.03*fine))
    c=np.where((cd==1)[...,None],lg,c); 
    al=np.clip((ARM[0][1]+.09-y)/(ARM[0][1]+.09-ARM[3][1]+.10),0,1); st_=no(70,7,70)*.6+no(34,4,34)*.5; ar=np.ones((S,S,3))*H('#8F6848'); ar=mix(ar,H('#6F4E39'),sst(.55,1.,al)*.75); ar=mix(ar,H('#AE855F'),sst(.35,.0,al)*.5); ar=ar*(1+.18*st_)[...,None]; c=np.where((cd==2)[...,None],ar,c)
    bi=mix(np.ones((S,S,3))*BILL,BILL2,sst(.50,.62,z)*.7); bi=mix(bi,np.ones(3)*.8,.22*np.clip(Nn[...,1],0,1)*(cd!=4)); bi=np.where((cd==4)[...,None],bi*.96,bi); nos=np.exp(-(((x-.036)/.010)**2+((z-.515)/.018)**2))*sst(.2,.6,Nn[...,1]); bi=mix(bi,H('#2B272C'),nos*.9)
    cut,wh,lo_=(a.reshape(S,S) for a in halves(Q.reshape(-1,3)-[0,1.664,.440])); inside=np.where(cd==3,sst(.012,.004,cut)*sst(-.006,-.014,lo_)*sst(-.004,-.010,wh),sst(-.020,-.011,cut)*sst(.45,.8,Nn[...,1])*sst(-.0075,-.0115,lo_)); bi=mix(bi,H('#3A2F36'),(cd==3)*sst(.0050,.002,np.abs(cut))*.7*(1-inside)); bi=mix(bi,MOUTH,inside); tong=(cd==4)*np.exp(-((x/.044)**4+((z-.49)/.075)**4)); bi=mix(bi,H('#DE7A78'),tong*inside); c=np.where((cd>=3)[...,None],bi,c); hair=(cd==0)*sst(1.93,1.96,y+.35*np.abs(z-.2)*0); c=mix(c,H('#8A6656'),hair*(.10+.30*sst(.3,1.,np.sin(np.arctan2(Q[...,0],.09)*17+4*wide))))
    sh=np.clip((ao-.25)/.65,0,1); shade=mix(np.ones((S,S,3))*[.62,.52,.56],np.ones(3),sh); shade=np.where((cd>=3)[...,None],.5+.5*shade,shade); c=c*shade*(1+.10*fine[...,None])*(1+.05*Nn[...,1][...,None])
    im=(np.clip(c,0,1)*255).round().astype('u1')
    # ---- the feathers' stripes: dark at the root, light at the tip, a soft vein and hair lines
    h0=int(S*.772); hh=S-h0; w=S//tones; yy=(np.arange(hh)+.5)/hh; yy=1-yy; xx=(np.arange(w)+.5)/w*2-1; X,Y=np.meshgrid(xx,np.linspace(1,0,hh)); Yt=1-np.linspace(0,1,hh)[:,None]*np.ones((1,w)); r2=np.random.default_rng(3)
    for t,(a,b) in enumerate((('#7B5A41','#B98F68'),('#8A664A','#CDA67C'),('#997251','#DEBB90'),('#A9835E','#ECD0A8'),('#4C362F','#8A6452'),('#5A4037','#9C745E'))):
        L=ni.gaussian_filter(r2.random((hh,w)),(S/30,S/420))-.5; L=L/np.abs(L).max(); tt=np.clip(1-np.linspace(0,1,hh)[::-1][:,None]+0*X,0,1); tt=1-tt      # 0 at the root, 1 at the tip
        k=sst(.12,.98,tt+.10*L); col=H(a)*(1-k[...,None])+H(b)*k[...,None]; col=col*(1-.16*np.exp(-(X/.06)**2)*(1-tt*.8))[...,None]*(1+.11*L)[...,None]*(1-.16*np.abs(X)**3)[...,None]*(.66+.34*sst(.0,.38,tt))[...,None]; im[h0:,t*w:(t+1)*w]=(np.clip(col,0,1)*255).astype('u1')
    im[h0:,tones*w:]=im[h0:,tones*w-1:tones*w]; Image.fromarray(im).save(f'{out}/emu{"" if q else "-lite"}.webp',quality=90 if q else 86,method=6)
def save(out,q,P,N,U,Wt,T,kinds,sky):
    o=np.argsort(-Wt,axis=1)[:,:4]; w=np.take_along_axis(Wt,o,1); w=w/w.sum(1,keepdims=True); wi=np.round(w*255).astype(int); wi[:,0]+=255-wi.sum(1); o=np.where(wi>0,o,0); face=(kinds=='body')&(P[:,1]>1.50)&(P[:,2]>.18); mask=np.c_[face*255,np.where((kinds=='up')|(kinds=='low'),95,np.where(kinds=='leg',40,0)),np.clip(sky*255,0,255),0*P[:,0]].astype('u1')
    pq=np.zeros((len(P),4),'<i2'); pq[:,:3]=np.round(P/2.2*32767); nq=np.zeros((len(P),4),'i1'); nq[:,:3]=np.round(nrm(N)*127); ib=np.tile(np.eye(4,dtype='<f4').T.reshape(16),(len(NAMES),1)); ib[:,[0,5,10]]=2.2; ib[:,12:15]=-AT
    B=b'';views=[];acc=[]
    def add(a,ct,ty,norm=False,stride=None,target=34962,count=None,**k): nonlocal B; b=a.tobytes(); v=dict(buffer=0,byteOffset=len(B),byteLength=len(b)); v.update({'target':target} if target else {}); v.update({'byteStride':stride} if stride else {}); views.append(v); acc.append(dict(bufferView=len(views)-1,componentType=ct,count=count or len(a),type=ty,**({'normalized':True} if norm else {}),**k)); B+=b+b'\0'*(-len(b)%4)
    add(pq,5122,'VEC3',True,8,min=pq[:,:3].min(0).tolist(),max=pq[:,:3].max(0).tolist()); add(nq,5120,'VEC3',True,4); add(np.round(np.clip(U,0,1)*65535).astype('<u2'),5123,'VEC2',True); add(o.astype('u1'),5121,'VEC4'); add(wi.astype('u1'),5121,'VEC4',True); add(mask,5121,'VEC4',True); add(order(T).astype('<u2').ravel(),5123,'SCALAR',target=34963); add(ib.astype('<f4'),5126,'MAT4',target=None)
    nodes=[]
    for k in NAMES: p=BONES[k][0]; d=dict(name=k,translation=[round(float(v),5) for v in AT[num[k]]-(AT[num[p]] if p else 0)]); ch=[num[c] for c in NAMES if BONES[c][0]==k]; d.update({'children':ch} if ch else {}); nodes.append(d)
    nodes.append(dict(name='emu',mesh=0,skin=0)); e=EYE
    X=dict(id='emu',name='Emu',height=2.0,kind='wings',restArm=0,jaw=.42,sitDrop=.40,sitLeg=1.3,neckR=[.125,.125],head=dict(w=.31,front=.47,back=-.09,top=1.98),
      face=dict(z=.20,rim='#e4e6ea',eye=dict(x=e['x'],y=e['y'],rx=.076,ry=.092,iris='#7A3A0C',irisLow='#E08A2A',ir=.060,ia=1.24,ix=-.012,iy=-.003,pr=.58,glint=[0,.033,.018],lash='#1C1413'),brow=dict(x=.170,y=1.872,w=.056,h=.022,t=.0095,rot=-.20,col='#4A332B',auto=1),mouth=None),
      sockets=dict(hat=['head',[0,1.98,.18]],face=['head',[0,1.75,.45]],neck=['neck2',[0,1.32,.26]],back=['chest',[0,.95,-.42]],chest=['chest',[0,1.0,.36]],waist=['hips',[0,.75,0]],handL=['handL',None],handR=['handR',None]))
    g=dict(asset=dict(version='2.0',generator='13pages characters3d'),extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],scene=0,scenes=[dict(nodes=[0,len(NAMES)])],nodes=nodes,meshes=[dict(primitives=[dict(attributes=dict(POSITION=0,NORMAL=1,TEXCOORD_0=2,JOINTS_0=3,WEIGHTS_0=4,_MASK=5),indices=6,material=0)])],materials=[dict(pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.7))],textures=[dict(source=0)],images=[dict(uri=f'emu{"" if q else "-lite"}.webp')],skins=[dict(joints=list(range(len(NAMES))),inverseBindMatrices=7)],accessors=acc,bufferViews=views,buffers=[dict(byteLength=len(B))],extras=X)
    js=json.dumps(g,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); r=struct.pack('<III',0x46546C67,2,28+len(js)+len(B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(B),0x004E4942)+B; f=f'{out}/emu{"" if q else "-lite"}.glb'; open(f,'wb').write(r); z=gzip.compress(r,9,mtime=0); open(f+'.gz','wb').write(z); print(os.path.basename(f),len(P),'points',len(T),'faces',len(r)//1024,len(z)//1024,'kB, high',P[:,1].max().round(3))
def order(T): return T
if __name__=='__main__':
    o=sys.argv[1]; os.makedirs(o,exist_ok=True)
    for k in sys.argv[2:] or ('full','lite'): build(o,k=='full')
