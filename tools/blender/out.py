"""out.py OUTDIR NAME... : a car or another vehicle, ready for the game: NAME.v3d.gz, and NAME-lite for the race, where a car is small
A small header (json), then for every group (body, wf, wr, paddle, wing, glass) the points in 1/4000, which colour, how open to the sky, and the faces."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import json,gzip,struct
from rides import *
def slim(o,k=1):
    n=sum(len(p.vertices)-2 for p in o.data.polygons)
    if k<1:
        if n>=60 or (n>=36 and o['stuff']=='rubber'): mods(o,('DECIMATE',dict(ratio=max(.18,.40 if n>2500 else .28 if n>400 else .34 if n>150 else .6 if n>=60 else .34),use_collapse_triangulate=True)))
        return
    if n>=150: mods(o,('DECIMATE',dict(ratio=.74 if n>2500 else .62 if n>400 else .7,use_collapse_triangulate=True)))
def delta(a,t): a=np.asarray(a,np.int64); d=np.diff(a,axis=0,prepend=np.zeros((1,)+a.shape[1:],np.int64)); return d.astype(t)
def planes(a): # the bytes of one kind together: squeezes better
    b=a.astype(a.dtype.newbyteorder('<')).tobytes(); k=a.dtype.itemsize; m=np.frombuffer(b,np.uint8).reshape(-1,k); return m.T.tobytes()
def walk(f): # the faces in an order that goes from neighbour to neighbour
    E={}; n=len(f)
    for i,t in enumerate(f):
        for k in range(3): E.setdefault((min(t[k],t[k-1]),max(t[k],t[k-1])),[]).append(i)
    seen=np.zeros(n,bool); out=[]
    for s0 in range(n):
        if seen[s0]: continue
        st=[(s0,0)]
        while st:
            i,r=st.pop()
            if seen[i]: continue
            seen[i]=True; t=f[i]; out.append((t[r],t[(r+1)%3],t[(r+2)%3]))
            t=out[-1]
            for a,b in ((t[2],t[0]),(t[1],t[2])):
                for j in E[(min(a,b),max(a,b))]:
                    if not seen[j]: q=list(f[j]); st.append((j,q.index(b)))
    return np.array(out,np.int32)
def high(F): # how far behind the newest point: nought for a new one
    h=0; o=np.empty(F.size,np.int64)
    for i,v in enumerate(F.ravel()):
        o[i]=h-v
        if v==h: h+=1
    return o
def write(n,out,fine=1):
    s=make(n) if n in CARS else (reset(),RIDES[n]())[1]
    for o in PARTS: slim(o,fine)
    D=bake(); inks=[]; head=dict(v=1,spec={k:v for k,v in s.items() if k!='at'},inks=inks,parts=[]); B=[]
    for g,L in D.items():
        if g=='wr' and 'wf' in D: continue # the same wheel, larger
        P=[];R=[];A=[];F=[];k=0
        for role,stuff,p,nn,f,a in L:
            key=[role,stuff]
            if key not in inks: inks.append(key)
            # the points in the order the faces use them
            f=walk(f); order=np.full(len(p),-1); c=0
            for i in f.ravel():
                if order[i]<0: order[i]=c; c+=1
            inv=np.argsort(np.where(order<0,1<<30,order),kind='stable')[:c]; P.append(p[inv]);A.append(a[inv]);R.append(np.full(c,inks.index(key)));F.append(order[f]+k);k+=c
        P=np.concatenate(P);A=np.concatenate(A);R=np.concatenate(R);F=np.concatenate(F)
        Q=np.stack([P[:,0],P[:,2],-P[:,1]],1) # back to the game's axes
        B+=[planes(delta(np.round(Q*4000),np.int16).T.copy()),R.astype(np.uint8).tobytes(),delta(np.round(np.clip(A,0,1)*63),np.int8).tobytes(),planes(high(F).astype(np.uint16))]
        head['parts'].append([g,len(P),len(F)])
    n+='-lite' if fine<1 else ''; h=json.dumps(head,separators=(',',':')).encode(); h+=b' '*(-len(h)%4); raw=b'V3D1'+struct.pack('<I',len(h))+h+b''.join(B)
    os.makedirs(out,exist_ok=True); open(f'{out}/{n}.v3d','wb').write(raw); z=gzip.compress(raw,9,mtime=0); open(f'{out}/{n}.v3d.gz','wb').write(z); print(n,{p[0]:p[2] for p in head['parts']},len(raw)//1024,len(z)//1024,'kB'); return head
if __name__=='__main__':
    for n in sys.argv[2:] or list(CARS)+list(RIDES): write(n,sys.argv[1]); write(n,sys.argv[1],.5)
