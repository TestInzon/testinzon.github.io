"""trees.py : the world's trees in the painted style (13pages/style-check.md: "Plants are leaves, each one looking out, over a dark heart. Never smooth or faceted balls").
oak, gum (an Australian one: pale trunk, forked, flat cushions of blue-green leaves), fruit (an apple tree), fir. Four finenesses: 0 close by, 1 to 50 m, 2 to 130 m, 3 as far as one sees.
python trees.py NAME OUT.json [0-3]"""
import rays; from iron import *; import chunky as K
FINE=0
def fin(*a): return a[min(FINE,len(a)-1)]
def lodt(n): global FINE; FINE=n; K.lod(min(n,2))
BARK='#8a6548'
def leafy(k,B,n,size,cols,seed,heart,flat=.84,droop=.75,fold=.16): # B: cushions [r,x,y,z]; n leaves over all of them, shared out by their size
    k.crown=getattr(k,'crown',[])+[(b,flat) for b in B]; lo=min(b[2]-b[0]*flat for b in B); hi=max(b[2]+b[0]*flat for b in B)
    for j,b in enumerate(B): # the dark heart one sees between the leaves
        m=fin((9,6),(7,4),(5,3),(4,3)); k.add(ball(1,m[0],m[1]) if FINE else lathe([(math.sin(PI*i/6)*1.0 if 0<i<6 else 0,-math.cos(PI*i/6)) for i in range(7)],9),LEAF,heart,M((b[1],b[2],b[3]),(0,j*1.3,0),(b[0]*fin(.86,.84,.90,.94),b[0]*flat*fin(.86,.84,.88,.92),b[0]*fin(.86,.84,.90,.94))),var=0,crown=1)
    if not n: return
    A=np.array([b[0]**2 for b in B]); A=A/A.sum(); t=0
    for j,b in enumerate(B):
        nn=max(3,round(n*A[j]*1.35)) # some lie inside another cushion and go
        for i in range(nn):
            u=1-2*(i+.5)/nn; w=math.sqrt(1-u*u); a=i*2.39996+seed+j; d=np.array([math.cos(a)*w,u,math.sin(a)*w]); p=np.array([b[1],b[2],b[3]])+d*np.array([1,flat,1])*b[0]*(1+.05*J(seed+i*3+j)); t+=1
            if any(np.linalg.norm((p-np.array([c[1],c[2],c[3]]))/np.array([1,flat,1]))<c[0]*.90 for q,c in enumerate(B) if q!=j): continue
            o=unit(d*np.array([1,1.1,1])+np.array([0,.42,0])); r=np.array([J(t+seed),J(t*3+seed),J(t*5+seed)]); y=unit(np.array([0,droop,0])-d*np.array([.55,0,.55])+.55*r); y=unit(y-o*np.dot(y,o)*.8); x=unit(np.cross(y,o)); z=np.cross(x,y)
            h=(p[1]-lo)/(hi-lo); q=min(len(cols)-1,max(0,int(h*len(cols)*.92+.55*J(t*7+seed)+.25))); s=size*(.78+.5*R(t*11+seed))
            if FINE==0: L=leaf(s*.55); k.add((np.array(L[0])*np.array([.86,1,1]),L[1],L[2]),LEAF,cols[q],basis(p,x,y,z),var=.10,crown=1)
            else: k.add(hard([([(0,-1.0*s*.55,-.10*s),(.50*s*.55,-.05*s,.05*s),(0,.80*s*.55,-.05*s),(-.50*s*.55,-.05*s,.05*s)],0)]),LEAF,cols[q],basis(p,x,y,z),var=.10,crown=1)
def trunk(k,path,w0,w1,col=BARK,seed=1,roots=5,mat=WOOD): # a squared bole of a few broad planes, its roots in the ground
    n=fin(9,6,4,3); P=smoothly(path,fin(9,5,3,2)); V=[];F=[];E=[]
    for j,p in enumerate(P):
        t=j/(len(P)-1); r=w0+(w1-w0)*t**.8; foot=max(0,1-(p[1])/.55) if p[1]<.55 else 0
        for i in range(n): a=i*TAU/n+.4*t; e=r*(1+.10*J(i*3+seed)*(1 if FINE<2 else 0))*(1+foot*(.42+.40*(i%2))); V.append((p[0]+math.cos(a)*e,p[1],p[2]+math.sin(a)*e))
    for j in range(len(P)-1):
        for i in range(n): a,b=j*n+i,j*n+(i+1)%n; F+=[(a,a+n,b+n),(a,b+n,b)]; E+=[0,0]
    uv=np.array([(((i%n)/n)*TAU*w0*1.2,V[i][1]) for i in range(len(V))]); k.add((np.array(V,float),np.array(F),np.array(E,float),uv),mat,col,var=0)
def smoothly(P,n): P=np.array(P,float); t=np.linspace(0,1,len(P)); s=np.linspace(0,1,n); return np.stack([np.interp(s,t,P[:,i]) for i in range(3)],1) if len(P)<3 else np.stack([np.polyval(np.polyfit(t,P[:,i],min(3,len(P)-1)),s) for i in range(3)],1)
DEEP=1.3 # so far a trunk goes into the ground: on a steep slope the side towards the valley would hang in the air
OAKB=[[1.42,0,3.75,0],[1.10,1.08,3.1,.35],[1.04,-1.0,3.2,-.35],[.95,.1,3.0,-1.08],[.88,-.25,3.02,1.10]]
def oak():
    k=Kit(); trunk(k,[(0,-DEEP,0),(.02,.1,0),(.06,1.4,.03),(.02,2.6,0),(0,3.2,0)],.29,.17,roots=5)
    if FINE<2: [trunk(k,[(.03,1.75,0),(s*.42,2.45,z*.5),(s*.80,3.0,z)],.12,.07,seed=9+s) for s,z in ((1,.3),(-1,-.3))]
    leafy(k,[[1.95,0,3.42,0]] if FINE>2 else OAKB,fin(430,150,46,0),fin(.62,1.02,1.75),['#3f7d34','#4d8f3a','#5fa341','#77b549','#93c556'],3,'#356b31' if FINE<2 else '#4a8a3a' if FINE<3 else '#5b9d43'); return k
FRUITB=[[1.40,0,3.55,0],[1.05,.95,3.0,-.3],[1.0,-.85,3.05,.4],[.84,.15,2.95,.98]]
def fruit():
    k=Kit(); trunk(k,[(0,-DEEP,0),(-.02,.1,0),(-.08,1.1,.04),(.04,2.2,0),(0,3.0,0)],.27,.16,col='#8f6a4c',seed=4)
    if FINE<2: [trunk(k,[(0,1.45,0),(s*.40,2.2,z*.5),(s*.72,2.8,z)],.11,.06,col='#8f6a4c',seed=5+s) for s,z in ((1,-.25),(-1,.35))]
    leafy(k,[[1.9,0,3.3,0]] if FINE>2 else FRUITB,fin(400,140,44,0),fin(.58,.98,1.7),['#4a8a35','#5a9d3c','#6cae45','#86c04f','#a2cf5c'],11,'#3d7530' if FINE<2 else '#579a3e' if FINE<3 else '#68a945')
    n=fin(22,16,10,0)
    for i in range(n):
        b=FRUITB[i%4]; a=i*2.4+b[1]*2; u=-.62+.85*R(i+4); w=math.sqrt(1-u*u); p=np.array([b[1]+math.cos(a)*w*b[0]*1.03,b[2]+u*b[0]*.84-.03,b[3]+math.sin(a)*w*b[0]*1.03])
        if any(np.linalg.norm((p-np.array(c[1:]))/np.array([1,.84,1]))<c[0]*.98 for c in FRUITB if c is not b): continue
        r=fin(.15,.17,.21); k.add(ball(1,fin(8,5,4),fin(6,4,3)),PLAIN,('#d8362c','#e2483a','#efa032')[i%3],M(tuple(p),(0,0,0),(r,r*.94,r)),var=0)
        if FINE==0: k.add(tube([tuple(p+(0,r*.8,0)),tuple(p+(.02,r*1.35,0))],.014,4),PLAIN,'#5d4a34',var=0)
    return k
GUMB=[[1.12,.18,5.05,.05],[.92,1.38,4.35,.42],[.86,-1.28,4.62,-.30],[.74,.30,4.10,-1.22],[.70,-.42,3.78,1.12],[.60,-.95,5.35,.62]]
def gum(): # pale, smooth, with darker patches where the bark has come off; the crown in flat cushions with sky between them
    k=Kit(); P='#e6dccb'; trunk(k,[(0,-DEEP,0),(.02,.1,0),(.16,1.3,.02),(.02,2.5,.04),(.10,3.6,.05),(.16,4.6,.05)],.26,.09,col=P,seed=2,mat=PLASTER)
    if FINE<3: [trunk(k,p,w,.045,col=P,seed=i+3,mat=PLASTER) for i,(p,w) in enumerate((([(.06,2.3,.03),(.75,3.2,.22),(1.30,4.0,.40)],.13),([(.04,2.8,.04),(-.55,3.6,-.10),(-1.20,4.3,-.28)],.12),([(.08,2.55,0),(.22,3.2,-.60),(.28,3.8,-1.10)],.09),([(.03,2.4,.05),(-.18,2.9,.55),(-.40,3.4,1.02)],.09))[:fin(4,4,2)])]
    if FINE==0: # patches of old bark, lying on it
        Q=smoothly([(0,-DEEP,0),(.02,.1,0),(.16,1.3,.02),(.02,2.5,.04),(.10,3.6,.05),(.16,4.6,.05)],60)
        for i in range(8): # each pressed into the trunk where it really stands
            y=.45+i*.30; a=i*2.2; q=Q[np.abs(Q[:,1]-y).argmin()]; t=np.abs(Q[:,1]-y).argmin()/59; r=(.26+(.09-.26)*t**.8)*.93; k.add(slab([(-.075,-.14),(.05,-.17),(.075,.05),(.02,.17),(-.07,.10)],.03,.004),PLASTER,('#b9a48c','#cbb9a2','#a89a8c')[i%3],M((q[0]+math.sin(a)*r,y,q[2]+math.cos(a)*r),(0,a,0)),var=.05)
    leafy(k,[[1.35,.2,4.85,0],[1.1,-.3,4.2,.2]] if FINE>2 else GUMB[:fin(6,6,5)],fin(430,150,46,0),fin(.60,.96,1.6),['#527f56','#5f8f5f','#71a069','#88b174','#a3c083'],7,'#456e4a' if FINE<2 else '#5e8c5b' if FINE<3 else '#6f9d68',flat=.60,droop=1.0); return k
def fir(): # tiers of hanging branches, each a broad, folded frond; long and short by turns
    k=Kit(); trunk(k,[(0,-DEEP,0),(0,.1,0),(0,1.4,0),(0,3.4,0)],.24,.09,col='#7d5a42',seed=6); T=[(1.72,1.05,1.35),(1.48,1.80,1.30),(1.24,2.52,1.22),(1.0,3.20,1.12),(.74,3.84,1.02),(.46,4.42,1.10)]; T=T if FINE<1 else [(1.70,1.05,1.7),(1.36,2.05,1.6),(1.0,3.05,1.5),(.60,4.0,1.5)] if FINE<2 else [(1.62,1.05,2.3),(1.15,2.35,2.0),(.66,3.75,1.75)] if FINE<3 else [(1.58,1.05,2.7),(1.0,2.9,2.6)]
    C=['#2f6b48','#35754c','#3c7f50','#448a55','#4e965c','#5ba465']; k.crown=[]
    for j,(r,y,h) in enumerate(T):
        n=fin(13,9,6,5); c=C[min(5,round(j*5/(len(T)-1)))]; top=C[min(5,round(j*5/(len(T)-1))+1)]
        k.add(lathe([(r*.70,y+.10),(r*.42,y+h*.45),(0,y+h)],fin(9,7,6,5)),LEAF,'#28583d' if FINE<2 else c,var=0,fir=1)
        if FINE>2: continue
        for i in range(n):
            a=(i+.5*(j%2))*TAU/n+.2*J(i+j*7); l=r*(1.08 if i%2 else .88); w=r*TAU/n*.62; d=np.array([math.sin(a),0,math.cos(a)]); s=np.array([d[2],0,-d[0]]); u=np.array([0,1.,0]); a0=d*r*.10+u*(y+h*.82); m=d*l*.62+u*(y+h*.30+.05*J(i)); e=d*l+u*(y-.12-.08*(i%2)); ridge=m+u*.10
            if FINE==0: Q=[a0,m-s*w+d*.02-u*.05,e-s*w*.55+u*.06,e+d*.06,e+s*w*.55+u*.06,m+s*w+d*.02-u*.05,ridge]; k.add((np.array(Q),np.array([(0,1,6),(1,2,6),(2,3,6),(3,4,6),(4,5,6),(5,0,6)]),np.zeros(6)),LEAF,top if i%2 else c,var=.09,fir=1)
            else: Q=[a0,m-s*w,e,m+s*w,ridge]; k.add((np.array(Q),np.array([(0,1,4),(1,2,4),(2,3,4),(3,0,4)]),np.zeros(4)),LEAF,top if i%2 else c,var=.09,fir=1)
    return k
NAMES=['oak','fir','fruit','gum']
def made(name,l,rays=32):
    lodt(l); k=globals()[name](); d=build(k,cull=False,rays=rays); P=d['P']; lf=d['K']==LEAF
    # soft light on a crown: each leaf is lit as the cushion it lies on, a little as itself
    if name=='fir': c=np.stack([P[:,0],np.full(len(P),.55)*np.hypot(P[:,0],P[:,2])+.12,P[:,2]],1); S=c/np.maximum(np.linalg.norm(c,axis=1,keepdims=True),1e-6)
    else:
        B=np.array([list(b)+[f] for b,f in k.crown]); D=(P[:,None]-B[None,:,1:4])/np.stack([np.ones(len(B)),B[:,4],np.ones(len(B))],1)[None]; q=np.linalg.norm(D,axis=2)-B[None,:,0]; j=np.abs(q).argmin(1); S=D[np.arange(len(P)),j]; S/=np.maximum(np.linalg.norm(S,axis=1,keepdims=True),1e-6); mid=(P-np.array([0,B[:,2].mean()-.6,0])); mid/=np.maximum(np.linalg.norm(mid,axis=1,keepdims=True),1e-6); S=S*.6+mid*.5
    N=np.where(lf[:,None],S*.85+d['N']*.22*np.sign((d['N']*S).sum(1))[:,None],d['N']); d['N']=N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-6); return d
if __name__=='__main__': d=made(sys.argv[1],int(sys.argv[3]) if len(sys.argv)>3 else 0); print(sys.argv[1],FINE,len(d['P']),'points',len(d['F']),'triangles'); save(d,sys.argv[2])
