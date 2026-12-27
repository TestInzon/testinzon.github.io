"""body.py : the ten bodies an accessory is fitted to, all in the game's own measures (x = the character's left, y up, z forwards, about 2 tall).
Body(name, kind): kind 'full' or 'lite' = the model of the game, 'face' = the body of the profile picture (tools/blender/faces), brought to
the same size, so one description of an accessory fits all three."""
import bpy,os,json,struct,numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from scipy import ndimage as ni
HERE=os.path.dirname(os.path.realpath(__file__)); ROOT=os.path.abspath(HERE+'/../../..'); FACE=os.environ.get('WEAR_FACES','/root/w/out/')
NAMES=dict(dolphin='finn',wombat='wommy',turtle='lumi',cockatoo='sunny',koala='koda',platypus='paddy',kookaburra='kiki',kangaroo='roo',wallaby='wally',magpie='maggie'); FILE=lambda n:'koki' if n=='sunny' else n
D=np.pi/180
def glb(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[28+n:]; T={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; K=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16)
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; t=np.dtype(T[a['componentType']]); k=K[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); s=v.get('byteStride',t.itemsize*k); c=a['count']
        r=np.frombuffer(B,np.uint8,offset=o,count=s*(c-1)+t.itemsize*k); r=np.lib.stride_tricks.as_strided(r,(c,t.itemsize*k),(s,1)).copy().view(t).reshape(c,k); return r.astype(float)/np.iinfo(t).max if a.get('normalized') else r
    p=j['meshes'][0]['primitives'][0]; o={k:acc(i) for k,i in p['attributes'].items()}; N=j['nodes']; J=j['skins'][0]['joints']; W={}
    def walk(i,t):
        t=t+np.array(N[i].get('translation',[0,0,0])); W[N[i]['name']]=t
        for c in N[i].get('children',[]): walk(c,t)
    walk(J[0],np.zeros(3)); info=next(x for x in (j.get('extras'),j['meshes'][0].get('extras'),N[-1].get('extras')) if x)
    return dict(P=o['POSITION']*2.2,N=o['NORMAL'],J=o['JOINTS_0'].astype(int),W=o['WEIGHTS_0'],F=acc(p['indices']).reshape(-1,3).astype(int),bones=[N[i]['name'] for i in J],rest=W,info=info)
def weld(V,F,q=5e4):
    k=np.round(V*q).astype(np.int64); _,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); return ix,inv.ravel()[F]
def comps(n,F):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]]]); return cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)),directed=False)[1]
def nrm(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def vnormals(V,F):
    n=np.zeros_like(V); q=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for i in range(3): np.add.at(n,F[:,i],q)
    return nrm(n)
class Frame:
    """a place round the head or the neck: angle a in degrees from the front, positive to the character's own left; y up along its (leaning) axis"""
    def __init__(s,body,parts,c,tilt=0.,roll=0.,ymin=-.5,ymax=.5,far=.95):
        s.c=np.array(c,float); a,b=tilt,roll; Rx=np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]); Rz=np.array([[np.cos(b),-np.sin(b),0],[np.sin(b),np.cos(b),0],[0,0,1]]); s.R=Rz@Rx
        s.A=np.arange(0,360,5.); s.Y=np.arange(ymin,ymax+.001,.02); G=np.full((len(s.Y),len(s.A)),np.nan)
        for i,y in enumerate(s.Y):
            o=Vector(s.c+s.R @ np.array([0,y,0]))
            for k,an in enumerate(s.A):
                d=Vector(s.R @ np.array([np.sin(an*D),0,np.cos(an*D)])); best=np.nan
                for bv in parts:       # the outermost skin of each part in this direction
                    st=o+d*far; h=bv.ray_cast(st,-d,far)
                    if h[0] is not None:
                        r=far-h[3]; best=r if not best>=r else best
                G[i,k]=best
        for i in range(len(G)):       # holes (ears, arms left out) are bridged from both sides
            g=G[i]; ok=~np.isnan(g)
            if ok.sum()>=6: x=np.r_[s.A[ok]-360,s.A[ok],s.A[ok]+360]; G[i]=np.interp(s.A,x,np.tile(g[ok],3))
            else: G[i]=0
        s.raw=G; s.G=ni.gaussian_filter(G,(.8,1.0),mode=('nearest','wrap'))
    def r(s,a,y):
        a,y=np.broadcast_arrays(np.asarray(a,float),np.asarray(y,float)); u=(a%360)/5; v=np.clip((y-s.Y[0])/.02,0,len(s.Y)-1.001); return ni.map_coordinates(np.c_[s.G,s.G[:,:1]],[v.ravel(),u.ravel()],order=1).reshape(a.shape)
    def p(s,a,r,y):
        a,r,y=np.broadcast_arrays(np.asarray(a,float),np.asarray(r,float),np.asarray(y,float)); return np.stack([np.sin(a*D)*r,y,np.cos(a*D)*r],-1)@s.R.T+s.c
    def on(s,a,out,y): return s.p(a,s.r(a,y)+out,y)
    def M(s,a,y,out=0.,up=0.,roll=0.,yaw=0.,k=1.):
        """where a thing stands on the skin: its +z looks away from it, +y up; up leans it back, roll turns it (degrees)"""
        an,u,q=(a+yaw)*D,-up*D,roll*D; Ry=np.array([[np.cos(an),0,np.sin(an)],[0,1,0],[-np.sin(an),0,np.cos(an)]]); Rx=np.array([[1,0,0],[0,np.cos(u),-np.sin(u)],[0,np.sin(u),np.cos(u)]]); Rz=np.array([[np.cos(q),-np.sin(q),0],[np.sin(q),np.cos(q),0],[0,0,1]])
        m=np.eye(4); m[:3,:3]=s.R@Ry@Rx@Rz*k; m[:3,3]=s.on(a,out,y); return m
class Body:
    def __init__(s,n,kind='full'):
        s.n,s.kind=n,kind; g=glb(f'{ROOT}/characters3d/{FILE(n)}{"-lite" if kind=="lite" else ""}.glb'); s.info,s.rest,s.bones=g['info'],g['rest'],g['bones']; nm=np.array(s.bones); arm=np.array([b[:-1] in('arm','fore','hand','thumb','index','fingers') or b.startswith('fan') for b in nm]); s.g=g
        J,W=g['J'],g['W']; dom=nm[J[np.arange(len(J)),W.argmax(1)]]; ear=np.array([b.startswith('ear') for b in nm]); crest=np.array([b=='crest' for b in nm]); hd=np.array([b in('head','jaw') for b in nm]); leg=np.array([b[:-1] in('leg','foot') or b.startswith('tail') for b in nm])
        f=lambda m:(W*m[J]).sum(1); s.warm,s.wear,s.whead=f(arm),f(ear),f(hd|ear|crest); T=g['F']; t=lambda v,F:v[F].mean(1)
        ix,Fw=weld(g['P'],T); lab=comps(len(ix),Fw)[Fw[:,0]]
        if kind!='face':
            s.P,s.N,s.F=g['P'],nrm(g['N']),T; H=t(s.whead,T)>.5; ar=np.linalg.norm(np.cross(s.P[T[:,1]]-s.P[T[:,0]],s.P[T[:,2]]-s.P[T[:,0]]),axis=1); E=t(f(ear|crest),T)>.35; hl=np.bincount(lab[H],ar[H]).argmax(); s.headF=T[H&~E&(lab==hl)]; B=~H&(t(s.warm,T)<.30); bl=np.bincount(lab[~H]).argmax(); s.bodyF=T[B&(lab==bl)]; s.allF=T; s.earF=T[E]
            s.head=BVHTree.FromPolygons(s.P.tolist(),s.headF.tolist()); s.body=BVHTree.FromPolygons(s.P.tolist(),s.bodyF.tolist()); s.whole=BVHTree.FromPolygons(s.P.tolist(),T.tolist())
        else:
            z=np.load(FACE+n+'-face.npz'); e=s.info['face']['eye']; H=z['head|V']; L,R=z['eyeL|V'],z['eyeR|V']; ez=(L[:,2].min()+L[:,2].max())/2; s.cx=(L[:,0].mean()+R[:,0].mean())/2; gx=(R[:,0].mean()-L[:,0].mean())/2/e['x']
            b=np.abs(H[:,2]-ez)<.1; wf=np.ptp(H[b,0])/2; P=g['P']; hh=(s.whead>.5)&(f(ear|crest)<.3)&(np.abs(P[:,1]-e['y'])<.035); wg=np.ptp(P[hh,0])/2; s.S=S=(gx+wf/wg)/2
            tf=(ez-0,); to=lambda V:np.stack([(V[:,0]-s.cx)/S,(V[:,2]-ez)/S+e['y'],-V[:,1]/S],1); s.ez,s.ey=ez,e['y']; Hg=to(H)
            hv=P[(s.whead>.5)&(f(ear|crest)<.3)]; bk=lambda V,y:V[np.abs(V[:,1]-y)<.04][:,2]; s.dz=(bk(hv,e['y']+.12).max()+bk(hv,e['y']+.12).min()-bk(Hg,e['y']+.12).max()-bk(Hg,e['y']+.12).min())/2
            s.to=lambda V:to(V)+np.array([0,0,s.dz]); s.back=lambda V:np.stack([V[:,0]*S+s.cx,-(V[:,2]-s.dz)*S,(V[:,1]-e['y'])*S+ez],1)
            s.head=BVHTree.FromPolygons(s.to(H).tolist(),z['head|F'].tolist()); BV=s.to(z['body|V']); BF=z['body|F']; s.P,s.F=BV,BF; s.N=vnormals(BV,BF); s.N*=np.sign((s.N*(BV-BV.mean(0))).sum()); s.body=BVHTree.FromPolygons(BV.tolist(),BF.tolist()); s.bodyF=BF
            import re; q=re.search(r'^arm=(\[.*\])',open(os.path.join(os.environ.get('FACES','/root/w/faces'),n+'.py')).read(),re.M); q=eval(q[1]) if q else [(317,-.02,905,.99),(288,-.1,950,.90),(262,-.17,1005,.78),(242,-.27,1090,.62)]      # the arms, as the picture has them
            A=np.array(q,float); A=np.stack([np.interp(np.linspace(0,1,30),np.linspace(0,1,len(A)),A[:,i]) for i in range(4)],1); c=np.stack([(A[:,0]-512)/100,A[:,1],(512-A[:,2])/100],1); mid=np.r_[z['body|V'][:,0].min()+z['body|V'][:,0].max()]/2
            def armf(V):
                p=s.back(V); d=np.full(len(p),9.)
                for m in (0,1):
                    for w,r in zip(c,A[:,3]): e=w.copy(); e[0]=e[0] if not m else mid[0]*2-e[0]; d=np.minimum(d,np.linalg.norm(p-e,axis=1)-r)
                return np.clip(.5-d/.30,0,1)
            w0=abs(s.to(c[:1])[0,0]-s.to(np.array([[mid[0],0,0]]))[0,0])+.03; x0=s.to(np.array([[mid[0],0,0]]))[0,0]; s.armf=lambda V:np.maximum(armf(V),np.clip(.22+(np.abs(V[:,0]-x0)-w0-.35*np.clip(s.to(c[:1])[0,1]+.12-V[:,1],0,1))/.12,0,1)); s.armtop=s.to(c[:1])[0,1]
            V=[];F=[];o=0
            for k in z.files:
                if k.endswith('|V'): V.append(s.to(z[k])); F.append(z[k[:-1]+'F']+o); o+=len(V[-1])
            s.whole=BVHTree.FromPolygons(np.concatenate(V).tolist(),np.concatenate(F).tolist())
        s._f={}
    def pressed(s,k):
        """the whole character with its crest laid down to k of its size, as under a hat"""
        if s.kind=='face': return s.head
        g=s.g; w=(g['W']*np.array([b=='crest' for b in s.bones])[g['J']]).sum(1)[:,None]; c=s.rest['crest']*(2.2 if np.abs(s.P).max()>2.2*np.abs(s.rest['crest']).max() else 1); return BVHTree.FromPolygons((s.P+(c-s.P)*w*(1-k)).tolist(),s.allF.tolist())
    def frame(s,where,c,tilt=0.,roll=0.,**k):
        q=(where,tuple(c),tilt,roll,tuple(k.items()))
        if q not in s._f: s._f[q]=Frame(s,[s.head] if where=='head' else [s.body,s.head] if where=='neck' else [s.body],c,tilt,roll,**k)
        return s._f[q]
