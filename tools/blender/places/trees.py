"""trees.py [SITE]: writes into the heads of places3d/square.w3d and square-light.w3d what stands in the village and isn't baked: read off square.py's own plan (THINGS), so it needs no Blender (no_blender.py)
and takes three seconds. After every new bake, before tests/unseen.mjs write; and after a change here alone.
walk.trees: [kind (0 a tree, 1 a fir), x, y, z in centimetres, size in hundredths], ... one after the other: the game stops one at the trunks alone, and thinks of the boughs over one's head
wood:       [which (0 oak, 1 fir, 2 fruit tree, 3 gum), x, y, z in centimetres, turned (hundredths), size (hundredths), colour of its leaves (TINTS in village-painted.js)], ... the painted trees
homes:      [[kind, x, y, z, turned, size, which colours, mirrored], ...]  the houses people live in (village-houses.js)
stuff:      { name: [[x, y, z, turned, size, how high it is stretched], ...] }  the painted things: tools/painted/village.py, road.py"""
import sys,os,json,struct,gzip,math; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.dirname(H)]
import no_blender,numpy as np,world,village,land
few=(np.array([[0,0,0],[.1,0,0],[0,.1,0],[0,0,.1]]),np.array([[0,1,2],[0,2,3],[0,3,1],[1,3,2]])) # what only Blender can shape comes out as next to nothing
for m in (world,village,land):
    for n in ('blob','frombpy'):
        if hasattr(m,n): setattr(m,n,lambda *a,**k:few)
    if hasattr(m,'tri'): m.tri=lambda *a,**k:[]
import square; square.layout(); site=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'../../..')
trees=[]; wood=[]; stuff={}; homes=[]; cm=lambda v:round(float(v)*100)
FEET=dict(bench=[(u,v) for u in (-1.08,1.08) for v in (-.27,.2)],lamppost=[(u*.17,v*.17) for u in (1,-1) for v in (1,-1)],log_=[(-1,0),(-.4,0),(.4,0),(.95,0)],stone_=[(u*.3,v*.3) for u in (1,-1) for v in (1,-1)])
for i,(name,a,m) in enumerate(square.THINGS):
    x,y,z=m[:3,3]; q=math.atan2(m[0,2],m[2,2]); c_,s_=math.cos(q),math.sin(q)
    if name in FEET and math.hypot(x,z)>square.PLAZA+1: # on a slope it goes down until the foot that would hang stands on the land as it is drawn
        low=min(square.LY(x+u*c_+v*s_,z-u*s_+v*c_) for u,v in FEET[name]); y=max(y-.30,min(y,low+(.02 if name=='log_' else 0)))
    k=float(np.linalg.norm(m[:3,1])); put=lambda n,s=1.,h=1.,up=0.: stuff.setdefault(n,[]).append([round(float(x),2),round(float(y)+up,2),round(float(z),2),round(q,2),round(s,2),round(h,2)])
    tree=lambda kd,s,t: wood.extend([kd,cm(x),cm(y),cm(z),cm(q%(2*math.pi)),cm(s),t]); own=lambda kd,s: trees.extend([kd,cm(x),cm(y),cm(z),cm(s)])
    if name=='home': homes.append([a[0],round(float(x),2),round(float(y),3),round(float(z),2),round(q,4),round(k,3),a[1],a[2]]); continue
    if name=='fir_': k*=a[1]; own(1,k); tree(1,(5.2*k+1.5)/5.52,i%3)
    elif name=='oak_': k*=a[1]; c=a[2]; own(0,k); tree({2:2,5:2,6:3}.get(c,0),k*.92,{5:7}.get(c,i%5)) # the birches are gums now: pale trunks, too
    elif name=='tree': k*=a[1]; c=a[3]; own(0,k); on=math.hypot(x,z)<17; tree(2 if on or c==2 else 0,k*.88,0 if on else c-2 if c>6 else i%5) # two orange trees in their stone rings on the square; every third one in the park is in blossom
    elif name=='lamppost': s=1.12; put('lamp',s,(a[0]+.36)/2.73/s) # its light where the light of the night was reckoned from (glow)
    elif name=='rock_': s=a[0]*1.12; top=y+.56*a[0]; bed=min(top-1.15*s,min(square.LY(x+s*.8*u,z+s*.8*v) for u,v in ((0,0),(1,0),(-1,0),(0,1),(0,-1)))-.04); put('rocka',s,(top-bed)/1.6/s,(top+bed)/2-y) # from the river's bed up out of the water
    elif name=='stone_': put('rocka',.47*k,.72)
    elif name=='bush_': s=k*(a[1] if len(a)>1 else 1.); put('bushb' if a[0]%2 else 'busha',s,1.,min(square.LY(x+u*s*.4,z+v*s*.4) for u,v in ((0,0),(1,0),(-1,0),(0,1),(0,-1)))-y) # it sits in the grass
    else: put({'stall':'stallb' if len(a)>1 and a[1] else 'stalla','shop':'shop'+str(a[1] if len(a)>1 else ''),'log_':'log'}.get(name,name),k)
# the noticeboard stands beside the way in from the south, turned to where people arrive (jobs.js, BOARD). It isn't in the baked light: it was built after it
stuff['board']=[[-6.2,round(float(square.LY(-6.2,4.2)),2),4.2,.80,1.,1.]]
# the castle stands on rock: its hill falls away to the north, and its towers and the hall between them seemed to hang down over the slope (the owner's picture, 30 Dec 2026). [x, z in the castle's own metres, size, how far its head reaches over the castle's floor]
CRAG=((0,-4.3,2.7,.5),(-2.6,-6.3,1.9,-.9),(2.5,-6.2,2.1,-1.3),(-5.6,-5.2,2.0,-.7),(6.0,-4.9,2.2,-1.6),(-5.9,-1.2,1.5,.6),(6.4,-.9,1.8,-.3),(8.9,2.4,1.7,-1.0),(-8.7,4.0,1.4,1.7),(8.1,5.6,1.3,-.9)); ROCK=[]
for i,(u,v,s,top) in enumerate(CRAG):
    y0=float(square.gy(30,-90))-.4; q=.12; x=30+.92*(u*math.cos(q)+v*math.sin(q)); z=-90+.92*(-u*math.sin(q)+v*math.cos(q)); top+=y0; bed=min(top-1.3*s,min(square.LY(x+s*.8*a,z+s*.8*b) for a,b in ((0,0),(1,0),(-1,0),(0,1),(0,-1)))-.3); k_=s
    stuff.setdefault('rocka' if i%2 else 'rockb',[]).append([round(x,2),round((top+bed)/2,2),round(z,2),round(i*1.7,2),round(s,2),round((top-bed)/1.6/s,2)]); ROCK.append((x,z,s*1.02))
print({k:len(v) for k,v in stuff.items()},len(wood)//7,'trees')
def wider(h): # a bench is for two now (road.py): what the walk map leaves free beside a narrower one is closed; run twice it changes nothing
    import base64; w=h['walk']; nx,nz=w['nx'],w['nz']; q=np.cumsum(np.frombuffer(base64.b64decode(w['d']),np.uint8).reshape(nz,nx),1,dtype=np.int64)&255; X,Z=np.meshgrid(w['x']+(np.arange(nx)+.5)*w['c'],w['z']+(np.arange(nz)+.5)*w['c'])
    for x,z,r in h['benches']: c_,s_=math.cos(r),math.sin(r); u=(X-x)*c_-(Z-z)*s_; v=(X-x)*s_+(Z-z)*c_; q[(np.abs(u)<1.30+.34)&(np.abs(v)<.80+.34)]=255
    for x,z,r in ROCK: q[np.hypot(X-x,Z-z)<r+.30]=255
    ok=np.zeros_like(q,bool); todo=[(int((8-w['z'])/w['c']),int((0-w['x'])/w['c']))]; ok[todo[0]]=True # a gap between two rocks that nobody can walk into is closed too
    while todo:
        j,i=todo.pop()
        for a,b in ((j,i+1),(j,i-1),(j+1,i),(j-1,i)):
            if 0<=a<nz and 0<=b<nx and not ok[a,b] and q[a,b]!=255: ok[a,b]=True; todo.append((a,b))
    q[~ok]=255
    w['d']=base64.b64encode(np.diff(q.astype(np.int16),axis=1,prepend=0).astype(np.uint8).tobytes()).decode()
for f in ('square','square-light'):
    p=os.path.join(site,'places3d',f+'.w3d'); b=open(p,'rb').read(); n=struct.unpack('<I',b[4:8])[0]; h=json.loads(b[8:8+n]); h['walk']['trees']=trees; h['wood']=wood; h['stuff']=stuff; h['homes']=homes; wider(h)
    q=json.dumps(h,separators=(',',':')).encode(); q+=b' '*(-len(q)%4); b=b[:4]+struct.pack('<I',len(q))+q+b[8+n:]; open(p,'wb').write(b); open(p+'.gz','wb').write(gzip.compress(b,9,mtime=0)); print(f,len(trees)//5,'trees')
