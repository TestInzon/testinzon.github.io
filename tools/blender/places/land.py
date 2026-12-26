"""land.py: what every place of Impostor shares: the land in rings, roads, mountains, woods, and the light worked out for night and day."""
from village import *
import village as VG
def sectors(near_r=17.5,mid_r=46):
    gnd=lambda x,z:'ground%d'%(int((math.atan2(z,x)+PI*1.25)//HP)%4)
    near=lambda x,z:'near%d'%(int((math.atan2(z,x)+PI*(1+1/12))//(PI/6))%12)
    far=lambda x,z:('far%d' if math.hypot(x,z)<mid_r else 'land%d')%(int((math.atan2(z,x)+PI*1.125)//(PI/4))%8)
    return gnd,near,far
def disc(W,f,col,gnd,n=20,m=56): # the ground under the table, in four parts
    V,F=grid(n,m,f); F=F[:,::-1]; c=V[F].mean(1); nm=np.array([gnd(a,b) for a,_,b in c])
    for q in sorted(set(nm)): W[q].add((V,F[nm==q]),col,var=0)
def rings(W,ground,col,far,r0=15.5,r1=262,na=132,cut=None,grow=.105):
    rs=[r0]
    while rs[-1]<r1: rs.append(rs[-1]+max(1.15,(rs[-1]-12)*grow))
    nr=len(rs)-1; V=np.array([(r*math.cos(TAU*k/na),0,r*math.sin(TAU*k/na)) for r in rs for k in range(na)]); V[:,1]=ground(V[:,0],V[:,2])-.05*(np.hypot(V[:,0],V[:,2])<17); F=[]
    for i in range(nr):
        for k in range(na): a,b=i*na+k,i*na+(k+1)%na; F+=[(a,b,a+na),(b,b+na,a+na)]
    F=np.array(F); 
    if cut is not None: F=F[~cut(V[F].mean(1))]
    c=V[F].mean(1); nm=np.array([far(a,b) for a,_,b in c])
    for q in sorted(set(nm)): W[q].add((V,F[nm==q]),col,var=0)
def ways(W,RC,ground,far,color,w=1.5,r0=10.5,skip=None):
    for ri,P in enumerate(RC):
        P=P[np.hypot(P[:,0],P[:,1])>r0]; n=len(P); t=np.gradient(P,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); V=[]
        for i in range(n):
            d=np.array([-t[i,1],t[i,0]]); r=np.hypot(*P[i])
            for q,s in enumerate((-1,-.45,.45,1)): p=P[i]+d*s*(w+.12*(R(i*4+q+ri)-.5)); y=float(ground(*p)); V.append((p[0],y+(.05+min(r,120)*.0022)*(1 if abs(s)<1 else .2),p[1]))
        F=np.array([t_ for i in range(n-1) for q in range(3) for t_ in ((i*4+q,i*4+q+1,i*4+q+4),(i*4+q+1,i*4+q+5,i*4+q+4))]); V=np.array(V); cz=V[F].mean(1)
        if skip is not None: F=F[~skip(cz)]; cz=V[F].mean(1)
        nm=np.array([far(a,b) for a,_,b in cz]); rc=lambda V:hexc(color)*(1+.12*noise(V[:,0]*.9,V[:,2]*.9)[:,None])
        for q in sorted(set(nm)): W[q].add((V,F[nm==q]),rc,var=0)
def tracks(RC,ground,lift=.05,r0=16.5): # where the passers-by walk
    o=[]
    for P in RC:
        s=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(P,axis=0).T))]); L=[]
        for q in np.arange(1.5,34,2.): x,z=np.interp(q,s,P[:,0]),np.interp(q,s,P[:,1]); L+=[round(float(x),2),round(float(ground(x,z))+(lift+min(math.hypot(x,z),120)*.0022)*max(0,min(1,(math.hypot(x,z)-r0+1))),3),round(float(z),2)]
        o.append(L)
    return o
def mountains(W,specs,part='hills',base=-4,arc=None): # (distance, height, steps, colour low, colour high, snow above)
    for lay,(R0,h0,na,c1,c2,snow) in enumerate(specs):
        V=[];F=[]; rows=(0,.35,.62,.84,1.)
        for j,q in enumerate(rows):
            for k in range(na):
                a=TAU*k/na; pk=abs(noise(k/na*(23 if lay else 17)+lay*7,lay*3+.5))+.45*abs(noise(k/na*61+3,1.5+lay)); pk=1-pk; hh=h0*(.35+.9*pk)*(arc(a) if arc else 1); rr=R0-(1-q)*(46+16*lay)+10*float(noise(k*.9,j*2.7+lay)); V.append((rr*math.cos(a),base+hh*q**1.25+(3+4*lay)*float(noise(k*1.7,j*3.1+lay))*(0<j<4),rr*math.sin(a)))
        for j in range(4):
            for k in range(na): a,b=j*na+k,j*na+(k+1)%na; F+=[(a,b,a+na),(b,b+na,a+na)] if (j+k)%2 else [(a,b,b+na),(a,b+na,a+na)]
        V=np.array(V); F=np.array(F); V2=V[F].reshape(-1,3); F2=np.arange(len(V2)).reshape(-1,3); cy=V[F].mean(1); u=smooth(0,h0,cy[:,1])[:,None]; c=hexc(c1)*(1-u)+hexc(c2)*u; sn=smooth(snow-7,snow+5,cy[:,1]+9*noise(cy[:,0]/14,cy[:,2]/14))[:,None]; c=c*(1-sn)+hexc('#f4f6fb')*sn; col=np.repeat(c,3,0); W[part].add((V2,F2),lambda V,col=col:col,var=0)
FIRC=['#2c5c44','#33684b','#28523f','#3b7050']
def fir(seed,k=1.,lod=0,snow=0): # a fir with boughs of its own; lod 1 and 2: pine() from afar
    if lod: 
        p=pine(seed,k*1.12,lod); 
        if snow: q=Piece(); [q.add((V,F),(lambda V,g_=hexc(['#2f5f4c','#356a55','#2a5648'][seed%3]):(lambda t:g_*(1-t)+hexc('#eef3fb')*t)((smooth(.02,.75,(V[:,1]-V[:,1].min())/max(1e-6,np.ptp(V[:,1])))*(.55+.45*snow))[:,None])),var=.04) if c!='#4e3627' else q.append((V,F,c,o)) for V,F,c,o in p]; return q
        return p
    pc=Piece(); H=5.2*k; pc.add(tube([(0,-.15,0),(.03*k,H*.5,0),(0,H*.97,.02)],.20*k,7,.02*k),'#54392a',low=(0,1.2*k,.7))
    for a in range(4): q=a*HP+seed; pc.add(tube([(math.cos(q)*.42*k,-.08,math.sin(q)*.42*k),(0,.35*k,0)],.05*k,4,.12*k),'#54392a')
    n=9
    for i in range(n):
        t=i/(n-1); y=H*(.20+.74*t); r=(1.38*(1-t)**.85+.16)*k; m=10 if i<4 else 8 if i<7 else 6
        for j in range(m):
            a=TAU*(j+.5*(i%2))/m+R(seed+i*3)*.3; l=r*(.88+.24*R(seed*7+i*11+j)); w=TAU*l/m*.62; dr=.20*l+.10*k*R(j+i); c,s=math.cos(a),math.sin(a); f=lambda u,v:(c*u*l-s*v,y-dr*u**1.6+(.17*k if u<.05 else 0),s*u*l+c*v)
            V=[f(.02,0),f(.55,w*.55),f(.55,-w*.55),f(.62,0),f(1,0),f(.80,w*.42),f(.80,-w*.42)]; V[3]=(V[3][0],V[3][1]+.075*k,V[3][2]); V[1]=(V[1][0],V[1][1]-.05*k,V[1][2]); V[2]=(V[2][0],V[2][1]-.05*k,V[2][2])
            F=[(0,1,3),(0,3,2),(3,1,5),(3,5,4),(3,4,6),(3,6,2)]; pc.add((V,F),FIRC[(i+j+seed)%4],low=(y-dr,y+.1*k,.80),var=.13,sway=(0,H,.16*k)); pc.add((np.array(V)-[0,.03,0],[f_[::-1] for f_ in F]),'#1f4433',var=.05,sway=(0,H,.16*k))
            if snow and R(seed+i*5+j)<snow: q=np.array(V)+[0,.028*k,0]; mid=q[3]; q=mid+(q-mid)*[.80,1,.80]; pc.add((q,F),'#f1f5fc',var=.02,sway=(0,H,.16*k))
    pc.add(([(math.cos(q)*.13*k,H*.93,math.sin(q)*.13*k) for q in np.arange(5)*TAU/5]+[(0,H*1.04,0)],[(5,(i+1)%5,i) for i in range(5)]),FIRC[1] if not snow else '#f1f5fc',sway=(0,H,.16*k)); return pc
def firs(W,ch,x,y,z,seed,k,snow=0,fine=True): # near ones: the fine tree where there is strength for it, a plain one for phones
    m=M((x,y,z),(0,seed*1.3,0)); 
    if fine: W[ch].put(fir(seed,k,0,snow),m,opt=1); W[ch].put(fir(seed,k,1,snow),m,lo=1)
    else: W[ch].put(fir(seed,k,1,snow),m)
ROCK={}
def rock(seed,tris=70):
    key=(seed%5,tris)
    if key not in ROCK: ROCK[key]=blob([((0,0,0),(.62,.42,.52)),((.25*math.cos(seed%5*2),.10,.2*math.sin(seed%5*2)),.36),((-.2,.05,.15),.33)],.10,tris,1,.10,seed%5+1)
    return ROCK[key]
def stones(W,ch,x,y,z,seed,k=1.,c=None,m_=(1,1,1)): W[ch].add(rock(seed),c or ['#8d8a88','#7f7d84','#9b958c'][seed%3],M((x,y,z),(0,seed*2.1,0),(k*m_[0],k*m_[1],k*m_[2])),low=(y-.3*k,y+.3*k,.7))
TUFT=[(np.array([(math.cos(q)*.05,0,math.sin(q)*.05),(math.cos(q+2)*.05,0,math.sin(q+2)*.05),(math.cos(q)*.16,.30+.08*(q%2),math.sin(q)*.16)]),[(0,1,2),(0,2,1)]) for q in (0,1.3,2.5,3.7,5)]
def grass(W,ch,x,y,z,i,cols=('#74a852','#86b85c','#629a48'),k=1.,opt=None):
    m=M((x,y,z),(0,i,0),(.8+R(i+2)*.7)*k)
    for q in TUFT: W[ch].add(q,cols[i%3],m,opt=i%2 if opt is None else opt,low=(0,.3,.8),sway=(0,.35,.05))
def fern(seed,k=1.):
    pc=Piece()
    for a in range(7):
        q=a*TAU/7+seed; c,s=math.cos(q),math.sin(q); L=.62*k*(.8+.4*R(a+seed)); P=[(c*L*u,k*.42*math.sin(u*2.3)+.02,s*L*u) for u in (0,.35,.7,1.)]; w=(.03,.13,.10,0); V=[]
        for (x,y,z),b in zip(P,w): V+=[(x-s*b*k,y,z+c*b*k),(x+s*b*k,y,z-c*b*k)]
        F=[t for i in range(3) for t in ((i*2,i*2+1,i*2+3),(i*2,i*2+3,i*2+2))]; col=['#4f8a4a','#5f9a50','#447a44'][a%3]; pc.add((V,F),col,sway=(0,.4,.05)); pc.add((V,[f[::-1] for f in F]),col,sway=(0,.4,.05))
    return pc
def wire(W,meta,near,a,b,sag,n,cols=('#ffd76a','#ff9d7a','#a8e0ff','#c8f0a0'),r=.10,k=.42):
    a,b=np.array(a,float),np.array(b,float); pt=lambda t:a+(b-a)*t-np.array([0,sag*4*t*(1-t),0]); ch=near(*((a+b)/2)[[0,2]]); W[ch].add(tube([pt(t) for t in np.linspace(0,1,13)],.018,4,caps=False),'#2a2436',var=0)
    for i in range(1,n): p=pt(i/n); c=cols[i%len(cols)]; W[ch].add(ball(r,6,5),c,M((p[0],p[1]-.12,p[2]),(0,0,0),(1,1.15,1)),glow=(c,2.6,c,.45),var=0); W[ch].add(plain(.05,.07,.05),'#2a2436',M((p[0],p[1]-.02,p[2])),var=0); meta['bulb'].append([round(float(p[0]),2),round(float(p[1])-.12,2),round(float(p[2]),2),k])
TABLE=[lathe([(0,2.0),(2.15,2.0),(2.15,2.12),(0,2.12)],20,(1,2)),lathe([(0,.35),(.3,.35),(.25,2.0),(0,2.0)],10)]
def mirror(W,res,part,eye,sky): # still water shows what stands behind it, seen from the table; sky: (night low, high, day low, high)
    from mathutils.bvhtree import BVHTree
    D=W.data[part]; P=D['V']; names=[n for n in W.data if n!=part and not n.startswith('near')]; V=np.concatenate([W.data[n]['V'] for n in names]); k=0; F=[]
    for n in names: q=W.data[n]; F.append(q['F'][:q['seg'][0]+q['seg'][1]]+k); k+=len(q['V'])
    F=np.concatenate(F); t=BVHTree.FromPolygons(V.tolist(),F.tolist()); d=P-np.array(eye); d/=np.linalg.norm(d,axis=1,keepdims=True); d[:,1]=np.abs(d[:,1])*1.15+.012; d/=np.linalg.norm(d,axis=1,keepdims=True); hits=[t.ray_cast(Vector(p)+Vector((0,.02,0)),Vector(q),900.) for p,q in zip(P,d)]
    for night in (1,0):
        c=np.concatenate([res[night][n] for n in names]); lo,hi=[hexc(q) for q in (sky[:2] if night else sky[2:])]; o=np.zeros_like(P)
        for i,h in enumerate(hits): o[i]=lo+(hi-lo)*min(1,d[i,1]*2.2) if h[0] is None else c[F[h[2]]].mean(0)
        res[night][part]=o
def finish(out,name,W,meta,cfg,smp,proxy=TABLE,after=None,GS=16):
    """cfg: night and day: dict(sky=(low,high,strength), sun=(direction, colour, strength, softness), k=how bright); lamps from meta['glow'] burn at night: cfg['lamp']=(colour, strength); extra=[lights]"""
    import pickle; t=time.time(); W.build(); print(W.count(),round(time.time()-t,1),'s',flush=True); ALL=list(W.data); res={}; W.hidden(); W.proxy=proxy
    for night in (1,0):
        c=cfg['night' if night else 'day']; W.scene(night); W.sky(*c['sky']); k=c.get('k',1.25 if night else .92)
        if c.get('sun'): W.light('SUN',*c['sun'])
        if night or c.get('lamps'):
            for g in meta['glow']: x,y,z,q=g[:4]; W.light('POINT',(x,y+c.get('up',.55),z),g[4] if len(g)>4 else cfg['lamp'][0],cfg['lamp'][1]*q*(1 if night else c['lamps']),.25)
        for l in c.get('extra',()): W.light(*l)
        G=[n for n in ALL if n.startswith('ground')]; W.stand(); lit=W.bake(G,smp*GS); W.noproxy(); bare=W.bake(G,smp*GS); lit={n:np.maximum(lit[n],bare[n]*.55) for n in lit} # what is darker than this turns to blots
        for n in G: a,b=[film(l[n]*W.data[n]['A'],k).mean(1)+.004 for l in (lit,bare)]; W.data[n].setdefault('S2',np.zeros(len(a),int)); W.data[n]['S2']+=np.round(np.clip(np.log(b/a)/math.log(6),0,1)*15).astype(int)*(16 if night else 1)
        if night: W.light('SPOT',(0,5.4+1.9,.4),'#ffca80',900,.3).data.spot_size=2.5
        lit.update(W.bake([n for n in ALL if n not in G],smp)); res[night]={n:film(lit[n]*W.data[n]['A']+W.data[n]['E'][:,:3 ] if night else lit[n]*W.data[n]['A']+W.data[n]['E'][:,3:],k) for n in ALL}
    for n in G: W.data[n]['S']=W.data[n].pop('S2')/255.
    if after: after(res)
    if out is None: return res # its owner puts it together with something else
    pickle.dump(res,open('/tmp/%s-lit.pkl'%name,'wb')); meta={k:v for k,v in meta.items() if not k.startswith('_')}
    for g in meta['glow']: del g[4:]
    write(out+'/'+name,W,res[1],res[0],meta); print(round(time.time()-t),'s')
