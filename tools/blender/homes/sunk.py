"""python sunk.py <home>...   thin things that lie on a surface and partly sink into it: lines on a screen, hands of a clock, a picture in its frame.
The owner saw it first (26 Dec 2026): the radar in Finn's boathouse ended in the middle, because the glass leaned and its line didn't.
Looks from the game's camera at every thin piece, before the hidden faces are taken away. A piece fails when a surface less than 3 cm before it
covers part of it (or all of it). What moves is tried all the way round. Ends with 1 when something fails."""
import sys,os,json,hashlib,math,numpy as np,bpy,bmesh
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
sys.argv,ARG=[sys.argv[0]],sys.argv[1:]
import make as M; from kit import C,loose
def pieces(o,mw):
    bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); seen=set(); out=[]
    for v in bm.verts:
        if v.index in seen: continue
        st=[v]; seen.add(v.index); fs=set()
        while st:
            a=st.pop()
            for f in a.link_faces: fs.add(f.index)
            for e in a.link_edges:
                b=e.other_vert(a)
                if b.index not in seen: seen.add(b.index); st.append(b)
        out.append([[mw @ bm.faces[i].verts[k].co for k in range(len(bm.faces[i].verts))] for i in fs] if False else sorted(fs))
    F=[[mw @ x.co for x in f.verts] for f in bm.faces]; bm.free(); return F,out
def spots(f):
    c=sum(f,Vector())/len(f); L=[c]
    for i in range(1,len(f)-1):
        a,b,d=f[0],f[i],f[i+1]; e=max((b-a).length,(d-b).length,(a-d).length); n=min(14,max(1,int(e/.018)))
        for q in range(n):
            for w in ((.5,) if n>2 and min((b-a).length,(d-b).length,(a-d).length)<.03 else (.2,.5,.8)):
                t=(q+.5)/n; L.append(a.lerp(b.lerp(d,t),w) if (b-d).length>=(b-a).length else a.lerp(b,t).lerp(d,w*.9))
    return L
# looked at, enlarged, and right as they are: (home or '', group or '', x, y, z from, to, why)
ANY=(-99,99); RIGHT=[('','room',(-1,1),(0,.2),ANY,'the edge of the garage door behind the skirting'),
 ('koala','',ANY,(2.4,99),ANY,'leaves grow through each other'),('koala','x-bucket',ANY,ANY,ANY,'leaves in a bucket'),('koala','room',ANY,(0,.05),(0,2),'fallen leaves under the rug'),
 ('magpie','x-nest',ANY,ANY,ANY,'straw'),('turtle','room',(1.8,3.1),(1,2),(-2.8,-2.3),'tea in the cups, the pot in its cosy'),('turtle','x-plant',ANY,ANY,ANY,'leaves'),
 ('turtle','room',(-2.1,-1.8),(.5,1.2),ANY,'the dark case behind the pendulum'),('turtle','room',ANY,(2.8,3.1),ANY,'rope around the bamboo'),
 ('magpie','room',(2.9,3.2),(1.4,2.6),ANY,'the key: a bit in its shaft'),('magpie','room',ANY,(2.4,2.6),ANY,'the arms of the lamps go into the wall'),('magpie','ball',ANY,ANY,ANY,'mirrors on the ball'),
 ('wombat','room',(-3.1,-2.7),(1.9,2.2),ANY,'the ridge of a helmet'),('wombat','room',(2,3.4),(1.2,2.5),ANY,'lines of the grid behind the drawn rooms'),
 ('platypus','room',(-3.3,-3.1),(1.1,1.4),ANY,'the side window of the helmet, seen from its edge'),('cockatoo','room',(-2.8,-2.5),(1.8,2),ANY,'the handles of the scissors in their screw'),
 ('kookaburra','room',(2.6,2.9),(1.5,1.8),ANY,'rings around the microphone: their inner half'),('kookaburra','x-popcorn',ANY,ANY,ANY,'the stripe at the back of the tub'),
 ('wallaby','green',ANY,ANY,ANY,'blossoms and leaves of the wattle grow through each other'),('wallaby','room',(2.3,3.5),(.75,1.95),ANY,'ropes of the net where they cross its poles'),('wallaby','room',ANY,ANY,(-4.3,-3.5),'leaves in the round bushes outside'),('kangaroo','x-weights',ANY,ANY,ANY,'a bar through its discs'),('kangaroo','x-stool',ANY,ANY,ANY,'cloth on the legs')]
# pieces that lie in something on purpose, told by their size (thin, wide): the dark strip in the joint of two boards (kit.boards), and the knots of canes that stand side by side
SHAPES=[('',(.049,.051),(.087,.089)),('turtle',(.027,.036),(.13,.2))]
def meant(home,g,s): return g=='room' and any(h in ('',home) and t[0]<=s[0]<=t[1] and w[0]<=s[1]<=w[1] for h,t,w in SHAPES)
def right(home,g,p): return any(h in ('',home) and q in ('',g) and all(a<=v<=b for v,(a,b) in zip(p,(x,y,z))) for h,q,x,y,z,_ in RIGHT)
bad_all=0; ARG=[a for a in ARG if a[0]!='-']
for home in ARG:
    O,info=M.start(home)
    O['plate'].location=C @ Vector((1.12,0,-.35)); O['rug'].location=C @ Vector((-1.55,0,.85))
    for g,p in info.get('pivot',{}).items():
        if g in O: O[g].location=C @ Vector(p)
    bpy.context.view_layer.update(); V=[];F=[];own=[];P=[]; mv=info.get('move',{}); eyes=[C @ M.eye('car',2.0)[0],C @ M.eye('ride',1.4)[0]]
    for g,o in O.items():
        if g=='far': continue
        f,isl=pieces(o,o.matrix_world); lab={}
        for n,i in enumerate(isl):
            for k in i: lab[k]=len(P)+n
        for k,q in enumerate(f): b=len(V); V+=q; F.append(list(range(b,b+len(q)))); own.append(lab.get(k,-1))
        P+=[(g,[f[k] for k in i]) for i in isl]
    T=BVHTree.FromPolygons(V,F,epsilon=0); rows=[]
    def flat(q): a=sum(((q[i]-q[0]).cross(q[i+1]-q[0]) for i in range(1,len(q)-1)),Vector()).length/2; return a,a/max(1e-9,max((q[i]-q[j]).length for i in range(len(q)) for j in range(i)))
    A=[flat([V[i] for i in f]) for f in F]; whole=[sum(flat(f)[0] for f in fs) for _,fs in P]
    for n,(g,fs) in enumerate(P):
        X=np.array([v[:] for f in fs for v in f]); c=X.mean(0); w=np.linalg.svd(X-c,full_matrices=False)[2]; s=sorted(np.ptp((X-c)@w.T,axis=0))
        if s[0]>.05 or not .05<s[2]<2.2: continue
        E_=[]; Y=(X-c)@w.T; c=c+((Y.max(0)+Y.min(0))/2)@w; E_=[max(1e-6,float(np.ptp(Y[:,i]))*1.001) for i in (0,1)]
        turns=[None]
        if 'turn' in mv.get(g,{}): turns=[i*math.tau/24 for i in range(24)]
        for a in turns:
            if a is None: R=None
            else: pv=C @ Vector(info['pivot'][g]); ax=(C.to_3x3() @ Vector((0,0,1))).normalized(); R=Matrix.Translation(pv) @ Matrix.Rotation(a,4,ax) @ Matrix.Translation(-pv)
            hid=vis=0; B={}; both=len({(f[1]-f[0]).cross(f[2]-f[1]).dot(eyes[0]-f[0])>0 for f in ([[R @ v for v in f] for f in fs] if R else fs)})>1   # a solid thing: its far side doesn't count
            for f in fs:
                f=[R @ v for v in f] if R else f; nrm=(f[1]-f[0]).cross(f[2]-f[1])
                if s[1]>2.5*s[0] and s[0]>.003 and R is None and abs(nrm.normalized().dot(Vector(w[2])))<.6: continue   # its edges may go in, its broad side may not
                if both and nrm.dot(eyes[0]-f[0])<=0: continue
                for p in spots(f):
                    q0=[(ax_,int(5.999*((p-(R@Vector(c) if R else Vector(c))).dot((R.to_3x3()@Vector(w[ax_])) if R else Vector(w[ax_]))/E_[ax_]+.5))) for ax_ in (0,1)]; h0=hid; v0=vis
                    d=p-eyes[0]; l=d.length; d/=l; at=eyes[0]; gone=0; tr=0
                    while tr<6:      # past the piece itself, and past itself where it stood before it turned
                        h=T.ray_cast(at,d,l-gone+.002); tr+=1
                        if h[0] is None: vis+=1; break
                        far=(h[0]-eyes[0]).length; k=own[h[2]]
                        if k==n or (R and P[k][0]==g): 
                            if not R and far>l-.004: vis+=1; break
                            gone=far+.0004; at=eyes[0]+d*gone; continue
                        if far>l-.0015: vis+=1
                        elif l-far<.03 and A[h[2]][1]>.018 and whole[k]>whole[n]: hid+=1
                        break
                    for b_ in q0: z_=B.setdefault(b_,[0,0]); z_[0]+=hid-h0; z_[1]+=vis-v0
            cut=[b_ for b_,(h_,v_) in B.items() if h_>=3 and h_>.9*(h_+v_)]   # a whole stretch of it is under
            if cut and hid/(hid+vis)>.16: rows.append((hid/(hid+vis),hid+vis,g,None if a is None else round(math.degrees(a)),[round(x,2) for x in (C.inverted() @ Vector(c))],[round(float(x),3) for x in s]))
    rows=[r for r in rows if not right(home,r[2],r[4]) and not meant(home,r[2],r[5])]; rows.sort(key=lambda r:-r[0]*r[1]); bad_all+=len(rows); print('SUNK' if rows else 'fine',home,len(rows),'of',len(P),flush=True); [print('  %3d%% of %4d %s turn %s at %s size %s'%(100*r[0],*r[1:])) for r in rows[:40]]
if not bad_all:      # tests/check-sunk.js reads it: a room changed after its last good look fails there
    p=os.path.join(os.path.dirname(os.path.abspath(__file__)),'sunk.json'); J=json.load(open(p)) if os.path.exists(p) else {}
    h=lambda f:hashlib.sha256(open(os.path.join(os.path.dirname(p),f),'rb').read()).hexdigest()[:16]
    for home in ARG: J[home]=h('rooms/'+home+'.py')+h('kit.py')
    json.dump(J,open(p,'w'),indent=1,sort_keys=True)
sys.exit(1 if bad_all else 0)
