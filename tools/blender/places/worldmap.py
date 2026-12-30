"""worldmap.py OUT.png [width samples] : the one world of 13 Pages as a model on a table, seen from a slant. All places lie on ONE road, a loop out of the
village and back into it (the owner, 28 Dec 2026: "nice to have everything in one road", "make it make sense", "levels to it, like a topography map").
The way round is one day: noon in the harvest, sunset in the outback, night in the city, dawn on the mountain, snow, then spring.
Houses and trees are village.py's and square.py's. Beside OUT.png it writes OUT.json: where each place stands in the picture."""
import json; import square; from square import *; import bpy
from mathutils import Vector
Piece.put=square._put # here everything is drawn as it is, also what the village paints (square.py, ghosts)
from bpy_extras.object_utils import world_to_camera_view
LOOP=[(9,3.5,5.1),(16,5.5,4.4),(24,4.5,3.4),(32,1.5,2.6),(38.5,3.5,2.0),(42,10.5,1.7),(38,18,1.5),(29,23,1.6),(19,24,2.2),(9,25,3.8),(0,25,4.2),(-9,23.7,3.4),(-17,22.2,2.9),(-24,20,3.0),(-33,15.5,3.0),(-39,9.5,2.2),(-41,2,2.4),(-37,-5,3.6),(-30,-10,5.0),(-22,-13.5,7.4),(-16.5,-18.5,10.4),(-9,-22,13.2),(0,-22.3,13.6),(8,-21.5,11.2),(15,-20.6,8.0),(23,-19.4,7.8),(29.5,-15.6,8.6),(26,-10.2,8.0),(18.5,-8.6,6.8),(12,-6.3,5.8),(8,-3.6,5.1)]
C=np.array(LOOP); K_=[]; n=len(LOOP)
for i in range(n-1):
    p0,p1,p2,p3=C[max(0,i-1)],C[i],C[i+1],C[min(n-1,i+2)]
    for t in np.linspace(0,1,14,endpoint=False): K_.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
K_.append(C[-1]); ROAD=np.array(K_)
def near_road(x,z):
    x,z=np.atleast_1d(np.asarray(x,float)),np.atleast_1d(np.asarray(z,float)); sh=x.shape; x,z=x.ravel(),z.ravel(); d=np.full(len(x),1e9); y=np.zeros(len(x)); w=np.zeros(len(x)); acc=np.zeros(len(x))
    for px,pz,py in ROAD: r=np.hypot(x-px,z-pz); k=r<d; d[k]=r[k]; g=np.exp(-(r/1.6)**2); w+=g; acc+=g*py
    y=np.where(w>1e-9,acc/np.maximum(w,1e-9),0); return d.reshape(sh),y.reshape(sh)
G=lambda x,z,cx,cz,rx,rz=None,p=2: np.exp(-(((np.asarray(x)-cx)/rx)**2+((np.asarray(z)-cz)/(rz or rx))**2)**(p/2))
BAY=lambda x,z:np.clip(1.25*G(x,z,-29.2,27,5.0,12.6,6),0,1)
def coast(x,z): # 1 inside, 0 outside
    a=np.arctan2(z/36,x/55); r=np.hypot(x/55,z/36)*(1+.055*np.sin(a*3+1)+.035*np.sin(a*7+2)+.02*np.sin(a*13)); k=1-smooth(.93,1.0,r); return k*(1-BAY(x,z))
def H(x,z):
    x,z=np.asarray(x,float),np.asarray(z,float); h=2.1+.9*noise(x/11,z/11)+.35*noise(x/4,z/4)
    h=h+(4.46-h)*G(x,z,0,0,13.5,12,5); h=h+13*G(x,z,-2,-29,24,11,2.4)+17*G(x,z,-10,-31.5,8.5,6.5,1.6)+9*G(x,z,7,-32.5,6,4.6,1.8)+7.5*G(x,z,-22,-27,7,5.5,1.9)+2.4*G(x,z,34,-19,6,5,3)+2.2*G(x,z,-22,8,4,7,3)
    h=h+5*G(x,z,22,-20,15,11,3)-2.2*G(x,z,17,-26,7,4.5,3); h=h+2.6*G(x,z,31,10.5,5,4.5,2); h=h+1.6*G(x,z,5,18,13,6,3)
    h=h*(1-.62*G(x,z,-31,5,10,9,4))+.75*G(x,z,-31,5,10,9,4); h=h*(1-.55*G(x,z,42,-4,9,8,4))+.6*G(x,z,42,-4,9,8,4); h=h*(1-.6*smooth(17,26,x)*smooth(16,24,z));
    h=h*1.12; st=1.3; q=h/st; f=q-np.floor(q); h=st*(np.floor(q)+smooth(.36,.66,f)); lk=G(x,z,-13,14.6,5.3,3.9,6); h=h*(1-lk)+1.7*lk # steps, as on a map made of layers
    d,y=near_road(x,z); k=(1-smooth(1.3,3.6,d))*(1-BAY(x,z)); h=h*(1-k)+(y-.05)*k; c=coast(x,z); return h*c-2.4*(1-c)
square.ground=village.ground=H; hy=lambda x,z:float(H(np.array([x]),np.array([z]))[0])
P=Piece()
# the land
nx,nz=(300,210) if len(sys.argv)<3 or int(sys.argv[2])<1200 else (620,430); V=[(x,0,z) for z in np.linspace(-41,40,nz) for x in np.linspace(-61,61,nx)]; V=np.array(V); V[:,1]=H(V[:,0],V[:,2]); F=np.array([t for j in range(nz-1) for i in range(nx-1) for a in (j*nx+i,) for t in ((a,a+nx,a+1),(a+1,a+nx,a+nx+1))]); keep=V[F][:,:,1].max(1)>-2.05; F=F[keep]
def tone(V):
    x,y,z=V.T; c=np.tile(hexc('#86b552'),(len(V),1)); mix=lambda c,h,k:c*(1-k[:,None])+hexc(h)*k[:,None]; sl=np.hypot(H(x+.2,z)-H(x-.2,z),H(x,z+.2)-H(x,z-.2))/.4
    c=mix(c,'#a4c95e',smooth(-.2,.7,noise(x/9,z/9))); c=mix(c,'#5f9a4c',smooth(.2,.9,noise(x/6+4,z/6))*.8); c=mix(c,'#9c7a45',.62*smooth(.35,1.0,sl)*(y<9.5)*(y>.8))
    q=.0; c=mix(c,'#c65f38',G(x,z,4,18.5,14.5,7.8,5)); c=mix(c,'#e3cf9a',np.clip(G(x,z,33,24,14,6,4)+G(x,z,48,14,6,10,4),0,1)*(y<2.4)); c=mix(c,'#4a4a7a',G(x,z,-32,5,11.5,10.5,5)); c=mix(c,'#d9b64e',G(x,z,24,10.5,6.5,4.6,6)*.0)
    m=smooth(8.5,11.5,y)*(z<-18); c=mix(c,'#8f9a86',m*smooth(.5,1.4,sl)); c=mix(c,'#f4f7fb',smooth(15.2,17.4,y+1.6*noise(x/3,z/3)+1.4*(x>-6)*(x<11))*(z<-18)); c=mix(c,'#efc6d2',G(x,z,17.5,-25,8.5,4.8,4)*.55); c=mix(c,'#e9dcae',smooth(.9,.25,y)*(y>-.6)); c=mix(c,'#c9b98e',smooth(-.4,-1.2,y)); return c
P.add((V,F),tone,var=0)
# the road
R_=ROAD; T=np.gradient(R_[:,:2],axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); N_=np.stack([-T[:,1],T[:,0]],1)
def ribbon(w0,w1,up,col,a=0,b=None,step=1):
    q=R_[a:b]; m=N_[a:b]; V=[];F=[]
    for i in range(len(q)):
        for w in (w0,w1): V.append((q[i,0]+m[i,0]*w,q[i,2]+up,q[i,1]+m[i,1]*w))
    for i in range(0,len(q)-1,step): k=i*2; F+=[(k,k+1,k+3),(k,k+3,k+2)]
    V=np.array(V); F=np.array(F); s=np.cross(V[F[0][1]]-V[F[0][0]],V[F[0][2]]-V[F[0][0]])[1]; P.add((V,F if s>0 else F[:,::-1]),col,var=0)
ribbon(-1.05,1.05,.10,'#f3ead6'); ribbon(-.86,.86,.13,'#6b6472'); ribbon(-.07,.07,.16,'#ffe9a8',step=3)
idx=lambda x,z:int(np.argmin(np.hypot(R_[:,0]-x,R_[:,1]-z)))
sea=lambda pc,x,z,s=.5,ry=0:P.put(pc,M((x,-1.0,z),(0,ry,0),s))
put=lambda pc,x,z,s=.5,ry=0,t=None,dy=0,**o:P.put(pc,M((x,hy(x,z)+dy,z),(0,ry,0),s),t,**o)
def tint(pc,h): return Piece([(v,f,(leafcol(h,1.12) if callable(c_) else c_),o) for v,f,c_,o in pc])
face=lambda x,z,cx=0,cz=0: math.atan2(cx-x,cz-z)
# 1 the village: the square's own houses round its fountain
P.add(cyl(6.2,6.2,.5,60),'#dccdbc',M((0,4.72,0))); P.add(ring(6.2,.14,60,5),'#b7a99c',M((0,5.2,0))); [P.add(ring(r,.05,48,4),'#c6b6a6',M((0,5.2,0)),var=0) for r in (2.4,3.7,5.0)]
P.put(fountain(),M((0,5.2,0),(0,0,0),.72)); ac=[(square.h_showdown,20,dict(trim='#fbf7ec')),(square.h_impostor,-28,dict(trim='#f0dfc4')),(square.h_where,208,dict(trim='#e0a93a')),(square.h_stamp,160,dict(trim='#3f6fc4'))]
for f,a,t in ac: a=math.radians(a); x,z=8.0*math.cos(a),8.0*math.sin(a)*.94; put(f(),x,z,.60,face(x,z),dict(paints(2),**t))
put(chapel(),0,-8.2,.74,0,paints(3)); i=0
for a in (-62,-118,248-10,262+16,-48,184,118,142,62,40,-8):
    a=math.radians(a); r=10.0+.8*(i%2); x,z=r*math.cos(a),r*math.sin(a)*.94; 
    if near_road(x,z)[0][0]>2.1 and z<6.5: put(house(i,4.0,3.6,3.6,['eaves','gable','shop'][i%3]),x,z,.56,face(x,z),paints(i))
    i+=1
for x,z,c in ((3.4,3.4,'#7a4fa0'),(-3.5,3.3,'#e0803a'),(4.4,-2.0,'#d8503c'),(-4.3,-2.2,'#46618c')): P.put(stall(c),M((x,5.22,z),(0,face(x,z),0),.56))
# 2 harvest
for i,(x,z,w,d,ry,c) in enumerate(((20,10.5,5,3.4,.1,'#e6c352'),(25.4,10.2,4.6,3.6,.05,'#d9a93f'),(20.5,14.6,5.2,3.4,.12,'#b7c457'),(26,14.4,5,3.6,0,'#efd36a'),(28.5,-3.2,4.6,3.2,-.3,'#e6c352'),(23,-1.4,4.4,3,-.1,'#c9b64c'))):
    g=grid(12,9,lambda u,v:(x+math.cos(ry)*(u-.5)*w+math.sin(ry)*(v-.5)*d,0,z-math.sin(ry)*(u-.5)*w+math.cos(ry)*(v-.5)*d)); g=drape(g,H,.10); P.add((g[0],g[1][:,::-1]),c,var=0); P.add(g,c,var=0)
    for r in range(5):
        for k in range(12): u,v=(k+.5)/12-.5,(r+.5)/5-.5; px,pz=x+math.cos(ry)*u*w+math.sin(ry)*v*d,z-math.sin(ry)*u*w+math.cos(ry)*v*d; P.add(ball(.20,5,4),c,M((px,hy(px,pz)+.18,pz),(0,k,0),(1,1.1,1)),var=.2)
def millw():
    m=Piece(); m.put(mill(),None,paints(1))
    for k in range(4): a=.4+k*HP; m.add(plain(.22,4.6,.14),'#8a6644',M((0,7.75,2.8),(0,0,a)) @ M((0,2.3,0))); m.add(plain(1.1,3.4,.05),'#f3e8d2',M((0,7.75,2.8),(0,0,a)) @ M((.6,2.7,0)))
    return m
put(millw(),31.5,10.5,.62,-.35)
# 3 the circuit: a loop with kerbs, a wheel, tents
cx,cz=43.5,-5.2
for w0,w1,up,c in ((.0,1.0,.16,'#565063'),(-.22,.0,.2,'#e8483c'),(1.0,1.22,.2,'#fbf7ec')):
    V=[];F=[]; m=72
    for i in range(m+1): a=TAU*i/m; [V.append((cx+math.cos(a)*(5.4+w),2.0+up,cz+math.sin(a)*(3.5+w))) for w in (w0,w1)]
    for i in range(m): k=i*2; F+=[(k,k+3,k+1),(k,k+2,k+3)]
    P.add((np.array(V),np.array(F)),c,var=0)
P.add(cyl(1,1,.6,40),'#8cc063',M((cx,1.45,cz),(0,0,0),(6.9,1,5.0))); 
def wheel():
    w=Piece(); [w.add(ring(3.4,.10,40,5),'#eef2f6',M((0,4.3,s*.35),(HP,0,0))) for s in (1,-1)]; [w.add(tube([(0,4.3,0),(3.4*math.cos(k*TAU/12),4.3+3.4*math.sin(k*TAU/12),0)],.05,4),'#cfd6de') for k in range(12)]
    [w.add(ball(.42,9,6),['#e8483c','#ffcf33','#3f8fd4','#5fb35a'][k%4],M((3.4*math.cos(k*TAU/12),4.3+3.4*math.sin(k*TAU/12)-.25,0))) for k in range(12)]; [w.add(tube([(s*1.7,0,q*.7),(0,4.3,q*.45)],.11,6),'#5f6f86') for s in (1,-1) for q in (1,-1)]; return w
def tent(c1,c2='#fff6e2',k=1.):
    w=Piece(); m=12
    for i in range(m): a,b=i/m*TAU,(i+1)/m*TAU; q=lambda t,r,y:(math.cos(t)*r,y,math.sin(t)*r); c=[c1,c2][i%2]; w.add(([q(a,1.5,0),q(b,1.5,0),q(b,1.5,1.3),q(a,1.5,1.3),(0,2.7,0),q(a,1.72,1.25),q(b,1.72,1.25)],[(0,2,1),(0,3,2),(5,4,6)]),c,var=0)
    w.add(tube([(0,2.6,0),(0,3.3,0)],.04,4),'#8a6644'); w.add(([(0,3.3,0),(.6,3.12,0),(0,2.95,0)],[(0,1,2),(0,2,1)]),'#e8483c'); return w
P.put(wheel(),M((42.0,2.2,-6.2),(0,.35,0),.78)); [P.put(tent(c),M((x,2.2,z),(0,.2,0),.62)) for x,z,c in ((45.6,-5.8,'#e8483c'),(46.6,-4.2,'#3f8fd4'),(44.2,-3.6,'#ffb52e'))]
# 4 the beach
def lighthouse():
    w=Piece(); [w.add(lathe([(1.3-.09*k,k*1.0),(1.21-.09*k,(k+1)*1.0)],18),['#e8483c','#fbf7ec'][k%2]) for k in range(6)]; w.add(cyl(1.05,1.05,.18,18),'#5b6470',M((0,6,0))); w.add(cyl(.55,.55,.9,12),'#fff0b0',M((0,6.1,0)),glow=('#ffe08a',3,'#ffe9a0',1.6),var=0); w.add(cyl(.8,.05,.7,14),'#e8483c',M((0,7,0))); return w
put(lighthouse(),46.8,16.5,.72)
for i,(x,z) in enumerate(((43.4,18.6),(41.2,21.6),(38.2,22.6),(35.2,26.0),(30.4,26.8),(26.2,27.2))):
    P.add(cyl(.03,.03,1.1,5),'#e9e2d6',M((x,hy(x,z),z))); m=10
    for k in range(m): a,b=k/m*TAU,(k+1)/m*TAU; P.add(([(x,hy(x,z)+1.32,z),(x+.85*math.cos(a),hy(x,z)+.98,z+.85*math.sin(a)),(x+.85*math.cos(b),hy(x,z)+.98,z+.85*math.sin(b))],[(0,2,1)]),[['#e8483c','#3f8fd4','#ffb52e'][i%3],'#fff6e2'][k%2],var=0)
    P.add(box(.4,.08,.95,.02),['#ffcf33','#5fc0d8'][i%2],M((x+.75,hy(x+.75,z)+.12,z+.1),(0,.3,0)))
def palm(s):
    w=Piece(); w.add(tube([(0,0,0),(.15,1.2,0),(.5,2.5,0)],.13,6,r1=.08),'#a07a50'); 
    for k in range(7): a=k*TAU/7+s; w.add(tube([(.5,2.5,0),(.5+.7*math.cos(a),2.75,.7*math.sin(a)),(.5+1.35*math.cos(a),2.2,1.35*math.sin(a))],.17,4,r1=.03),['#4f9a4a','#5fae55'][k%2])
    return w
[put(palm(i),x,z,.85,i) for i,(x,z) in enumerate(((45,12.6),(44.6,14.4),(34.4,20.2),(33,26.2),(25.6,25.8)))]
def sail(c): w=Piece(); w.put(rowboat('#fbf7ec'),M((0,0,0),(0,0,0),1.2)); w.add(tube([(0,.2,0),(0,3.6,0)],.05,5),'#8a6644'); w.add(([(.1,.7,0),(1.7,.8,0),(.1,3.5,0)],[(0,1,2),(0,2,1)]),c,var=0); w.add(([(-.1,.7,0),(-1.2,.8,0),(-.1,3.0,0)],[(0,1,2),(0,2,1)]),'#fbf7ec',var=0); return w
[P.put(sail(c),M((x,-1.0,z),(0,r,0),.8)) for x,z,r,c in ((44,30,.4,'#e8483c'),(52.5,24,-.5,'#ffb52e'),(-52,20,.3,'#3f8fd4'),(-40,33,2.8,'#ffcf33'),(16,35,.2,'#fbf7ec'))]
# 5 the outback
def mesa(r,h,n,c=('#b5502c','#c8663a')): w=Piece(); [w.add(lathe([(r*(1-.10*k),h*k/4),(r*(.97-.10*k),h*(k+1)/4),(0,h*(k+1)/4)],n,(1,)),c[k%2]) for k in range(4)]; return w
def uluru():
    v,f=ball(1,30,16); v=v.copy(); a=np.arctan2(v[:,2],v[:,0]); v*= (1+.035*np.sin(a*13)*(1-np.abs(v[:,1])))[:,None]; v[:,1]=np.sign(v[:,1])*np.abs(v[:,1])**.62; w=Piece(); w.add((v*[4.6,2.7,2.5],f),'#c05a30'); return w
put(uluru(),6.5,18.2,1,.12,dy=-.5); [put(mesa(r,h,11),x,z,1,r) for x,z,r,h in ((-.8,16.4,1.5,2.5),(1.7,15.0,1.0,3.5),(13.8,16.2,1.2,2.6),(15.6,19.6,1.5,1.7),(-3.6,20.6,.9,1.6))]
def acacia(s): w=Piece(); w.add(tube([(0,0,0),(.1,1.0,0),(-.1,1.7,0)],.10,5),'#6b4a33'); [w.add(ball(.85-.15*k,9,5),['#8a9a4a','#7a8c40'][k%2],M(((k-1)*.65,1.9+.18*(k%2),.2*(k-1)),(0,s,0),(1,.36,.9))) for k in range(3)]; return w
[put(acacia(i),x,z,.85,i) for i,(x,z) in enumerate(((11.5,21.6),(1.6,21.8),(-3.4,17.6),(12.8,14.2),(17.6,16.6),(9.6,28.2),(3,28.4),(-2.6,28)))]
# 6 the camp by its lake
P.add(cyl(1,1,.02,48),'#3f8fb4',M((-13,2.35,14.6),(0,0,0),(5.6,1,4.2)),var=0)
def tentA(c): w=Piece(); w.add(([(-1.1,0,1.3),(1.1,0,1.3),(0,1.7,1.3),(-1.1,0,-1.3),(1.1,0,-1.3),(0,1.7,-1.3)],[(0,2,5),(0,5,3),(1,4,5),(1,5,2),(3,5,4)]),c); w.add(([(-1.1,0,1.3),(-.1,0,1.3),(0,1.7,1.3),(1.1,0,1.3),(.1,0,1.3)],[(0,1,2),(4,3,2)]),c); w.add(([(-.1,0,1.22),(.1,0,1.22),(0,1.7,1.22)],[(0,1,2)]),'#ffcf7a',glow=('#ffb347',2,'#ffb347',1.6)); return w
[put(tentA(c),x,z,.95,r) for x,z,r,c in ((-11.6,20.4,.2,'#e9d9b0'),(-15.4,20.0,.5,'#d98a4a'),(-8.0,18.6,-.7,'#7fae9a'))]; P.put(jetty(5),M((-12.6,2.75,18.0),(0,0,0),.6))
for k in range(5): a=k*TAU/5; P.add(cyl(.10,.03,.75,6),'#ffa63a',M((-13.4+.16*math.cos(a),hy(-13.4,20.6)+.05,20.7+.16*math.sin(a))),glow=('#ff9a2e',6,'#ff8a1e',5),var=0)
P.put(rowboat('#d8503c'),M((-14.6,2.45,13.6),(0,.6,0),.7))
# 7 the harbour bridge: the road itself goes over the bay
a,b=idx(-23.2,20.3),idx(-34,15); q=R_[a:b+1]; m=N_[a:b+1]; 
for s in (1,-1):
    e=[(p[0]+n_[0]*s*1.25,p[2],p[1]+n_[1]*s*1.25) for p,n_ in zip(q,m)]; L=len(e); arc=lambda t,h:h*4*t*(1-t); up=[(x,y+.35+arc(i/(L-1),4.4),z) for i,(x,y,z) in enumerate(e)]; lo=[(x,y+.1+arc(i/(L-1),3.4),z) for i,(x,y,z) in enumerate(e)]
    P.add(tube(up,.14,6),'#5f6b78'); P.add(tube(lo,.12,6),'#5f6b78'); P.add(tube([(x,y+.05,z) for x,y,z in e],.13,5),'#76828e')
    for i in range(1,L-1,2): P.add(tube([up[i],lo[i]],.05,4),'#6b7784'); P.add(tube([lo[i],e[i]],.04,4),'#6b7784')
    for i in (0,L-1): x,y,z=e[i]; P.add(box(1.0,5.6,1.0,.08),'#d9c6a4',M((x,y-1.0,z))); P.add(box(1.2,.25,1.2,.05),'#c7b38f',M((x,y+1.8,z)))
# 8 the city by night
r8=[(-33.5,1.5,1.7,6.4),(-30.6,.4,1.5,8.6),(-27.8,1.6,1.7,5.2),(-35.6,4.4,1.5,5.0),(-32.4,4.4,1.6,9.6),(-26.0,4.4,1.5,6.6),(-34.4,7.6,1.6,7.4),(-31.4,8.0,1.5,5.4),(-28.2,8.4,1.7,7.6),(-25.0,7.6,1.4,4.6),(-29.0,11.4,1.4,4.4),(-32.4,11.4,1.3,3.6),(-45.2,3.6,1.4,5.6),(-45.6,7.0,1.5,4.2),(-44.4,.4,1.3,3.8)]
for i,(x,z,w,h) in enumerate(r8):
    if near_road(x,z)[0][0]<1.9: continue
    y=hy(x,z); P.add(box(w*1.15,h,w,.05),['#39365f','#2f3a66','#453a6b','#343058'][i%4],M((x,y+h/2-.3,z))); c=['#ffd36b','#ff8fd0','#7fe0ff','#ffe9a8'][i%4]
    for s in range(4):
        for r in range(int(h/.55)-1):
            for k in range(3):
                if R(i*50+s*20+r*3+k)<.68: ww=w*1.15 if s%2==0 else w; dd=w if s%2==0 else w*1.15; P.add(quad(.22,.30),c if R(r+k*7+i)<.75 else '#fff6d8',M((x,y+.35+r*.55,z),(0,s*HP,0)) @ M(((k-1)*ww*.29,0,dd/2+.02)),glow=(c,3,c,2.6),var=0)
x,z=-29.4,5.4; y=hy(x,z); P.add(lathe([(.55,0),(.28,2),(.24,9)],10),'#b9b4e6',M((x,y,z))); P.add(ball(1.35,18,10),'#ff6fc0',M((x,y+9.6,z),(0,0,0),(1,.72,1)),glow=('#ff6fc0',2.4,'#ff6fc0',1.1),var=0); P.add(ring(1.42,.13,28,5),'#7fe0ff',M((x,y+9.6,z)),glow=('#7fe0ff',4,'#7fe0ff',3),var=0); P.add(tube([(x,y+10.4,z),(x,y+12.6,z)],.05,5),'#e6e2ff')
# 9 the detective's street (Impostor's place): his tall brick house with the glass over the door, dark blocks with lit windows round it
def flats(w_,d_,h_,wall,seed,lit=.45):
    w=Piece(); w.add(box(w_,h_,d_,.05),wall,M((0,h_/2,0)),var=.03); w.add(box(w_+.24,.26,d_+.24,.04),'#3a3246',M((0,h_+.05,0)))
    for f in range(4):
        a=f*HP; ww,dd=(w_,d_) if f%2==0 else (d_,w_); n=max(2,int(ww/1.15)); m=int((h_-1.0)/1.35)
        for i in range(n):
            for j in range(m):
                on_=R(seed*31+f*7+i*3+j*11+.4)<lit; w.add(quad(.52,.78),'#ffd27a' if on_ else '#2c3350',M((0,0,0),(0,a,0)) @ M(((i-(n-1)/2)*1.12,1.25+j*1.35,dd/2+.02)),glow=('#ffc56a',3,'#ffc56a',2.2) if on_ else None,var=0)
    return w
def detective():
    w=flats(4.4,4.0,8.2,'#7c3a30',3,.3); w.add(box(4.7,.3,4.3,.05),'#d9c3a0',M((0,2.6,0))); w.add(quad(2.3,1.9),'#ffd88a',M((0,6.2,2.05)),glow=('#ffc56a',5,'#ffc56a',3.4),var=0); [w.add(box(.10,1.95,.08,.01),'#4a2620',M((x,6.2,2.08))) for x in (-1.15,0,1.15)]
    d=Piece(); door(d,.9,2.02,3,wd=1.0,h=1.9); w.put(d,None,dict(door='#2f5a54',stone='#d9c3a0')); w.add(box(1.7,1.5,.14,.05),'#23283c',M((-.95,3.5,2.1))); w.add(torus_(.42,.09),'#f2c96a',M((-1.05,3.62,2.2)),var=0); w.add(tube([(-.78,3.34,2.2),(-.42,2.98,2.2)],.08,5),'#f2c96a',var=0); return w
def torus_(r,t): return tube([(r*math.cos(a),r*math.sin(a),0) for a in np.linspace(0,TAU,17)],t,6)
put(detective(),-38.6,-6.4,.72,.25)
for i,(x,z,a,b,h,q) in enumerate(((-41.6,-9.2,3.6,3.2,9.6,0),(-38.0,-10.4,4.2,3.2,7.4,.1),(-34.6,-9.8,3.4,3.4,10.6,-.1),(-42.6,-5.2,3.0,3.4,6.8,.3),(-33.0,-6.2,3.4,3.2,8.0,-.4))): put(flats(a,b,h,['#3b3654','#45405e','#352f4c','#4a4160','#3f3a58'][i],i+9),x,z,.62,q)
[P.put(lamppost(3.0),M((x,hy(x,z),z),(0,0,0),.62)) for x,z in ((-39.0,-3.6),(-35.0,-4.2),(-39.6,-8.2),(-33.2,-9.6))]
# 10 the railway: a station, a viaduct across the valley behind the village, the night train on it
rl=curve([(-31.5,-6.6),(-24,-8.8),(-16,-11.6),(-8,-12.6),(0,-12.4),(8,-12.6),(15,-14.6),(24,-15.4)],10); ry_=lambda t:6.4+1.8*t; m=len(rl); pts=[(p[0],ry_(i/(m-1)),p[1]) for i,p in enumerate(rl)]
tt=np.gradient(np.array(pts),axis=0); nn=np.stack([-tt[:,2],0*tt[:,0],tt[:,0]],1); nn/=np.linalg.norm(nn,axis=1,keepdims=True); A=np.array(pts)
for i in range(m-1): d=A[i+1]-A[i]; l=np.linalg.norm(d); c=(A[i]+A[i+1])/2; P.add(box(l*1.04,.34,1.5,.04),'#cfc8c0',M(c,(0,-math.atan2(d[2],d[0]),0)),var=.03); [P.add(plain(l*1.04,.08,.08),'#4a4550',M(c+nn[i]*s*.38+[0,.22,0],(0,-math.atan2(d[2],d[0]),0))) for s in (1,-1)]
SPAN=4
for i in range(0,m-1-SPAN,SPAN):
    c=(A[i]+A[i+SPAN])/2; d=A[i+SPAN]-A[i]; l=float(np.hypot(d[0],d[2])); a_=-math.atan2(d[2],d[0]); g=min(hy(A[i][0],A[i][2]),hy(c[0],c[2])); top_=float(c[1])-.15
    if top_-g<1.6 or near_road(c[0],c[2])[0][0]<1.0: continue
    half=l/2; pw=.34; rr=half-pw; sp=top_-.35-rr*.9
    for u0 in np.linspace(-half,half,15)[:-1]:
        u=u0+half/14; y0=g-.6 if abs(u)>rr else sp+rr*.9*math.sqrt(max(0,1-(u/rr)**2)); P.add(box(half/7+.01,top_-y0,1.24,.0),'#b9b0ae',M((c[0]+math.cos(-a_)*u,(top_+y0)/2,c[2]+math.sin(-a_)*u),(0,a_,0)),var=0)
def along(i): i=min(max(i,0),m-1.001); k=int(i); return A[k]+(A[k+1]-A[k])*(i-k),-math.atan2(tt[k][2],tt[k][0])
for k,i in enumerate((46.0,42.6,39.2,35.8)):
    p,a=along(i*m/71); q=M(p+[0,.95,0],(0,a,0))
    if k==0: P.add(cyl(.42,.42,1.7,14),'#8a2230',q @ M((-.6,0,0),(0,0,-HP))); P.add(box(.9,1.15,.95,.05),'#7a1c2a',q @ M((-.75,.1,0))); P.add(cyl(.12,.2,.6,10),'#26242e',q @ M((.75,.35,0))); [P.add(ball(.32+.16*j,9,6),'#ffffff',q @ M((.5-.75*j,1.35+.42*j,0)),glow=('#ffffff',.2,'#ffffff',.25),var=0) for j in range(4)]; P.add(box(1.9,.2,.9,.03),'#26242e',q @ M((0,-.5,0)))
    else:
        P.add(box(2.1,.95,.95,.06),['#2f5b4a','#355a78'][k%2],q); P.add(box(2.2,.14,1.05,.04),'#e6dcc8',q @ M((0,.52,0))); [P.add(quad(.34,.36),'#ffd98a',q @ M((u*.6,.10,s*.49),(0,0 if s>0 else PI,0)),glow=('#ffc56a',4,'#ffc56a',2.6),var=0) for u in (-1,0,1) for s in (1,-1)]
    [P.add(cyl(.17,.17,.08,9),'#2b2a30',q @ M((u,-.52,s*.5),(HP,0,0))) for u in (-.65,.65) for s in (1,-1)]
x,z=-29.4,-5.2; put(cottage(3,6.4),x,z,.62,PI+.2,dict(wall='#e8d3a8',roof='#a4503c',trim='#5b3a26',door='#46618c',stone='#a49c9a',brick='#9a5a46'))
# 11 the mountain, 12 the lodge in the snow
def fruit(s,c): w=Piece(); w.put(tree(s,.95,1,0)); [w.add(ball(.16,5,4),c,M((math.cos(k*2.4)*1.05,2.6+.55*math.sin(k*1.7),math.sin(k*2.4)*1.05))) for k in range(9)]; return w
i=0
for x,z in ((-25,-16.5),(-22.5,-18.5),(-26.5,-20),(-20.8,-9.8),(-13.4,-15.2),(-25.6,-13),(-11,-17.6),(-28.6,-17),(-17,-14.6),(-29.5,-14)):
    if near_road(x,z)[0][0]>1.7: put(fruit(i,['#e8483c','#ffb52e','#c95fa8'][i%3]),x,z,.62,i)
    i+=1
wf=curve([(-13.5,-25.5),(-13.0,-23),(-13.8,-21),(-14.2,-19.4)],8); V=[]; 
for i,p in enumerate(wf): y=hy(*p)+.16; V+=[(p[0]-.5,y,p[1]),(p[0]+.5,y,p[1])]
P.add((np.array(V),[t for i in range(len(wf)-1) for k in (i*2,) for t in ((k,k+2,k+1),(k+1,k+2,k+3))]),'#bfe6f5',var=0,glow=('#bfe6f5',.3,'#bfe6f5',.25))
def lodge():
    w=Piece()
    for k in range(9): w.add(cyl(.19,.19,5.0,8),['#8a5b38','#7c5032'][k%2],M((2.5,.19+k*.34,1.75),(0,0,HP))); w.add(cyl(.19,.19,5.0,8),['#8a5b38','#7c5032'][k%2],M((2.5,.19+k*.34,-1.75),(0,0,HP))); [w.add(cyl(.19,.19,3.8,8),['#7c5032','#8a5b38'][k%2],M((s*2.3,.36+k*.34,1.9),(-HP,0,0))) for s in (1,-1)]
    for s in (1,-1): v=[(-2.9,3.0,s*2.4),(2.9,3.0,s*2.4),(2.9,5.0,0),(-2.9,5.0,0)]; f=[(0,1,2),(0,2,3)] if s>0 else [(0,2,1),(0,3,2)]; w.add((np.array(v)+[0,.22,0],f),'#ffffff',var=0); w.add((np.array(v),[q[::-1] for q in f]),'#6b472e'); w.add(box(5.9,.3,.24,.08),'#ffffff',M((0,3.12,s*2.42)))
    for s in (1,-1): w.add(([(s*2.4,3.0,-1.8),(s*2.4,3.0,1.8),(s*2.4,4.7,0)],[(0,1,2),(0,2,1)]),'#8a5b38')
    w.add(plain(.8,2.6,.8),'#9a938f',M((1.4,4.8,-.6))); w.add(plain(.95,.2,.95),'#ffffff',M((1.4,6.15,-.6))); [w.add(quad(.8,.8),'#ffcf7a',M((x,1.7,1.97)),glow=('#ffb95a',5,'#ffb95a',4),var=0) for x in (-1.4,1.4)]; w.add(plain(.95,1.9,.1),'#7a2f2a',M((0,.95,1.97))); return w
put(lodge(),2.6,-26.0,.78,-.12)
def snowpine(s): w=Piece(); w.put(pine(s,1.3,1)); [w.add(lathe([(.95-.24*k,0),(.10,.62)],8),'#ffffff',M((0,1.35+.95*k,0)),var=0) for k in range(3)]; return w
i=0
for x,z in ((-2.4,-25.6),(6.8,-25.4),(-4.6,-26.8),(8.6,-26.8),(-.6,-28.6),(5,-29.2),(-5.4,-19.4),(1.4,-19.2),(4.4,-18.8),(-1.8,-18.6),(-19.5,-22.5),(-21,-24.5),(-17.6,-25.2),(-23.6,-22.6)):
    if near_road(x,z)[0][0]>1.5: put(snowpine(i) if z<-18.0 and hy(x,z)>10.5 else pine(i,1.3,1),x,z,.72,i)
    i+=1
# a tunnel between the snow and the spring
i=idx(9.5,-21.3); x,z,y=R_[i]; a=-math.atan2(T[i][1],T[i][0]); v,f=ball(1,26,14); P.add((v*[3.0,3.3,3.6]*(1+.08*np.sin(v[:,:1]*9+v[:,2:]*7)),f),'#8f9a86',M((x,y-.4,z),(0,a,0))); P.add(([p for p in (v*[2.7,3.0,3.3]+[0,.5,0])],[q for q in f if (v[q][:,1]>.55).all()]),'#f4f7fb',M((x,y-.35,z),(0,a,0)),var=0)
for s in (1,-1): m=M((x,y,z),(0,a,0)) @ M((s*2.75,0,0),(0,s*HP,0)); P.add(slab([(-1.3,0),(1.3,0)]+[(1.3*math.cos(t),1.0+1.15*math.sin(t)) for t in np.linspace(0,PI,12)],.5,.05),'#d9cdbd',m); P.add(slab([(-.98,0),(.98,0)]+[(.98*math.cos(t),.95+.9*math.sin(t)) for t in np.linspace(0,PI,12)],.05,.01),'#1f1c26',m @ M((0,0,.52)),var=0)
# 13 the blossom valley, its hall with two roofs
def hanok():
    w=Piece(); w.add(box(6.4,.6,4.6,.05),'#c9bfb4',M((0,.3,0)))
    for lev,(W_,D_,y) in enumerate(((5.4,3.6,.6),(3.6,2.4,3.3))):
        [w.add(cyl(.13,.13,1.7,8),'#a83a32',M((x*W_/2,y,z*D_/2))) for x in (-1,-.33,.33,1) for z in (1,-1)]; w.add(box(W_-.2,1.6,D_-.2,.02),'#f3e3c6',M((0,y+.8,0))); [w.add(quad(.7,.9),'#ffdf9a',M((x*W_/3,y+.8,D_/2-.08)),glow=('#ffcf7a',2,'#ffcf7a',.8)) for x in (-1,0,1)]
        w.add(box(W_+.3,.2,D_+.3,.03),'#3f7a62',M((0,y+1.72,0))); n1=8; o=1.0; V=[];F=[]
        for j in range(5):
            t=j/4
            for k in range(33): u=k/32*4; s=int(u)%4; f_=u-int(u) if k<32 else 0; s=s if k<32 else 0; cr=[(-1,1),(1,1),(1,-1),(-1,-1),(-1,1)]; a0,a1=cr[s],cr[s+1]; px,pz=a0[0]+(a1[0]-a0[0])*f_,a0[1]+(a1[1]-a0[1])*f_; e=abs(2*f_-1)**3*.45; ww,dd=(W_/2+o)*(1-t)+(W_*.33)*t,(D_/2+o)*(1-t)+.05*t; V.append((px*ww,y+1.75+1.5*t**.8*1.0+e*(1-t),pz*dd))
        for j in range(4):
            for k in range(32): a_=j*33+k; F+=[(a_,a_+1,a_+34),(a_,a_+34,a_+33)]
        w.add((np.array(V),np.array(F)),'#3a4250',var=.03); w.add((np.array(V)-[0,.1,0],np.array(F)[:,::-1]),'#3f7a62',var=0); w.add(box(W_*.7,.24,.34,.05),'#2f3642',M((0,y+3.3,0)))
    return w
put(hanok(),17.6,-25.6,.72,-.1,dy=.1); i=0
for x,z in ((12.4,-24.4),(13.4,-27.0),(22.4,-24.6),(23.6,-27),(20.4,-28.6),(15.6,-22.7),(20.8,-22.2),(26.6,-22.4),(18.6,-17.8),(22.4,-16.9),(14,-17.8),(28,-24.4),(11.6,-28.4)):
    if near_road(x,z)[0][0]>1.4: put(tint(tree(i,1.1,i%2,0),['#f4b8cc','#f7c8d6','#ef9fbc'][i%3]),x,z,.72,i)
    i+=1
# 14 the old library, 15 Stamp's hall
def oldlib():
    st='#e4dccd'; w=Piece(); w.put(steps_(6.0,2.6,4,'#d9d0c0'),M((0,0,2.4))); w.add(box(9.6,3.9,5.0,.06),st,M((0,2.35,-.4))); w.add(box(10.0,.4,5.4,.05),'#f1eadc',M((0,4.35,-.4))); w.add(box(10.0,.5,5.4,.05),'#cfc5b4',M((0,.25,-.4)))
    for x in (-3.95,-2.95,2.95,3.95): w.add(quad(.62,2.3),'#ffdf9c',M((x,2.3,2.12)),glow=('#ffcf7a',3.4,'#ffcf7a',2.4),var=0); w.add(box(.06,2.3,.05,.0),'#8a7a5c',M((x,2.3,2.14)))
    for s in (1,-1): [w.add(quad(.62,2.3),'#ffdf9c',M((s*4.82,2.3,z),(0,s*HP,0)),glow=('#ffcf7a',3.4,'#ffcf7a',2.4),var=0) for z in (-1.8,-.4,1.0)]
    [w.add(cyl(.27,.23,3.3,12),'#f6f0e4',M((x,.75,3.3))) for x in (-2.1,-1.25,1.25,2.1)]; w.add(box(5.2,.45,1.9,.05),'#f1eadc',M((0,4.25,3.0))); w.add(([(-2.7,4.45,3.98),(2.7,4.45,3.98),(0,5.75,3.98),(-2.7,4.45,1.5),(2.7,4.45,1.5),(0,5.75,1.5)],[(0,1,2),(3,5,4),(0,2,5),(0,5,3),(1,4,5),(1,5,2)]),'#ece4d5',var=0)
    d=Piece(); door(d,0,2.16,3,wd=1.3,h=2.4); w.put(d,M((0,.6,0)),dict(door='#5b3a26',stone='#f1eadc')); w.put(book(.62,'#7a2f3a'),M((0,4.95,4.05))); w.add(cyl(2.1,2.1,.9,26),'#e4dccd',M((0,4.5,-.7))); w.add(lathe([(2.2,0),(2.1,.55),(1.72,1.15),(1.1,1.62),(.4,1.86),(0,1.9)],28),'#5f9a86',M((0,5.4,-.7))); w.add(cyl(.12,.05,.6,8),'#e0a93a',M((0,7.25,-.7))); return w
put(oldlib(),33.4,-19.4,.72,-.35)
def hall(): # as in Stamp's film and mountain-top.js: white stone, golden ribs, the golden wheel, blue domes, a tower with a flag on either side
    st='#f7f4ee'; gold='#e8ac34'; blue='#2f78bd'; w=Piece(); w.put(steps_(9.6,6.6,3,'#e6e0d4')); w.add(box(7.0,3.3,4.6,.05),st,M((0,2.1,-.5))); w.add(box(7.3,.26,5.0,.04),gold,M((0,3.82,-.5)),var=0)
    arch=lambda r,z,n=14:[(r*math.cos(a),3.85+r*math.sin(a),z) for a in np.linspace(0,PI,n+1)]
    A_=arch(2.75,1.95); w.add((A_+[(0,3.85,1.95)]+[(x,y,-2.6) for x,y,_ in A_]+[(0,3.85,-2.6)],[(15,k,k+1) for k in range(14)]+[(31,16+k+1,16+k) for k in range(14)]),st,var=0); w.add(([q for k in range(15) for q in (A_[k],(A_[k][0],A_[k][1],-2.6))],[t for k in range(14) for a in (2*k,) for t in ((a,a+1,a+3),(a,a+3,a+2))]),blue,var=0)
    w.add(tube(arch(2.75,2.0),.17,6),gold,var=0); w.add(tube(arch(2.75,-.4),.10,5),gold,var=0); w.add(cyl(1.18,1.18,.18,26),gold,M((0,5.1,2.02),(HP,0,0)),var=0); w.add(cyl(.95,.95,.2,26),'#fbe7b0',M((0,5.1,2.03),(HP,0,0)),var=0); [w.add(box(.08,1.95,.06,.0),gold,M((0,5.1,2.17),(0,0,q*PI/6)),var=0) for q in range(6)]; w.add(cyl(.3,.3,.26,16),gold,M((0,5.1,2.05),(HP,0,0)),var=0)
    [w.add(cyl(.24,.21,2.9,10),'#ffffff',M((x,.45,2.35))) for x in (-2.9,-2.1,2.1,2.9)]; [w.add(box(1.5,.24,.9,.03),gold,M((x,3.45,2.3)),var=0) for x in (-2.5,2.5)]
    w.add(plain(1.5,2.0,.1),'#8a4f24',M((0,1.45,1.86)),var=0); w.add(cyl(.75,.75,.1,20),'#8a4f24',M((0,2.4,1.86),(HP,0,0)),var=0); w.add(tube([(.95,.45,1.98),(.95,2.4,1.98)]+[(.95*math.cos(a),2.4+.95*math.sin(a),1.98) for a in np.linspace(.2,PI-.2,9)]+[(-.95,2.4,1.98),(-.95,.45,1.98)],.13,6),gold,var=0); w.add(box(.05,2.6,.05,.0),gold,M((0,1.75,1.94)),var=0)
    def dome(r,y,x,z,h=1.):
        w.add(lathe([(r,0),(r*.94,.38*r*h),(r*.72,.76*r*h),(r*.40,1.0*r*h),(0,1.10*r*h)],20),blue,M((x,y,z)),var=0); [w.add(tube([(x+r*q*math.cos(a),y+e*r*h,z+r*q*math.sin(a)) for q,e in ((1.01,0),(.95,.39),(.73,.78),(.41,1.02),(0,1.12))],.05*max(1,r),4),gold,var=0) for a in np.linspace(0,TAU,9)[:-1]]; w.add(ball(.16*r+.05,8,6),gold,M((x,y+1.2*r*h,z)),var=0)
    w.add(cyl(1.5,1.5,.8,22),st,M((0,6.0,-1.2))); w.add(cyl(1.6,1.6,.16,22),gold,M((0,6.75,-1.2)),var=0); dome(1.5,6.85,0,-1.2)
    for s in (1,-1):
        x=s*4.25; w.add(cyl(.86,.80,7.2,18),st,M((x,.3,.5))); [w.add(cyl(.93,.93,.14,18),gold,M((x,y,.5)),var=0) for y in (2.4,4.8)]; w.add(cyl(1.12,1.0,.4,18),st,M((x,7.4,.5))); [w.add(cyl(.10,.10,1.3,6),'#ffffff',M((x+.72*math.cos(a),7.8,.5+.72*math.sin(a)))) for a in np.linspace(0,TAU,9)[:-1]]; w.add(cyl(.55,.55,1.3,12),'#fbe7b0',M((x,7.8,.5)),var=0); w.add(cyl(.98,.98,.18,18),gold,M((x,9.1,.5)),var=0); dome(.92,9.25,x,.5,1.1); w.add(cyl(.05,.05,1.5,6),gold,M((x,10.4,.5)),var=0); w.add(plain(1.3,.7,.06),'#6cc4f4',M((x+s*.68,11.4,.5)),var=0)
    return w
# woods wherever nothing stands
BUSY=[(0,0,12.6),(24,12,8),(31.5,10.5,3.5),(43.5,-5,8.2),(37,24,10),(46,17,6),(6,18.5,12.5),(14,18,5),(-3,18,6),(-13,16.5,6.6),(-32,5,12),(-29,27,8),(-39,-8,5.5),(-29.4,-5.2,3.4),(3,-26,5.5),(17.5,-25.5,6),(33.4,-19.4,4.6),(20.4,-12.2,3.8),(26,-2,5.5),(-13.6,-22.5,2.2)]
nt=0
for i in range(2600):
    x,z=(R(i+.3)-.5)*112,(R(i+900.7)-.5)*74
    if coast(np.array(x),np.array(z))<.985 or near_road(x,z)[0][0]<1.7 or any(math.hypot(x-a,z-b)<r for a,b,r in BUSY) or np.min(np.hypot(rl[:,0]-x,rl[:,1]-z))<1.3: continue
    y=hy(x,z)
    if y<.9 or y>15.5 or noise(x/7+3,z/7)<-.12: continue
    if nt>330: break
    pn=z<-13 or noise(x/9,z/9)>.25; put(snowpine(i) if y>11.2 and z<-17 else pine(i,1.15,2) if pn else tree(i,1.05,2,i%5),x,z,.60+.2*R(i+4),i); nt+=1
print('woods',nt)
# P: where one leaves one's vehicle; signposts at the lookouts
if __name__=='__main__':
    out=sys.argv[1]; wpx=int(sys.argv[2]) if len(sys.argv)>2 else 960; smp=int(sys.argv[3]) if len(sys.argv)>3 else 16; t=time.time(); W2=World(); W2['map'].put(P); W2.build(); print('triangles',W2.count()); W2.scene(0); o=W2.ob['map']; print('built',round(time.time()-t))
    sc=bpy.context.scene; sc.render.resolution_x=wpx; sc.render.resolution_y=int(wpx*.625); sc.cycles.samples=smp; sc.cycles.use_denoising=True; sc.render.film_transparent=False; sc.view_settings.view_transform='Standard'; sc.render.threads_mode='AUTO'
    def mat(n,c,ro=.5,tr=0,al=1.): m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*hexc(c),1); b.inputs['Roughness'].default_value=ro; b.inputs['Transmission Weight'].default_value=tr; b.inputs['Alpha'].default_value=al; return m
    def cube(sx,sy,sz,at,m,bev): bpy.ops.mesh.primitive_cube_add(size=1,location=at); q=bpy.context.object; q.scale=(sx,sy,sz); bpy.ops.object.transform_apply(scale=True); b=q.modifiers.new('b','BEVEL'); b.width=bev; b.segments=4; q.data.materials.append(m); return q
    cube(126,84,2.4,(0,.5,-3.4),mat('bed','#c9b98e',.9),.6); cube(126,84,1.55,(0,.5,-1.78),mat('sea','#3f9fc4',.12,0,.62),.5); cube(130,88,2.6,(0,.5,-4.3),mat('wood','#8a5b38',.55),.9); cube(900,900,1,(0,0,-6.1),mat('table','#f0e6d6',.8),.1)
    w=sc.world or bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; b=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value=(*hexc('#dfeaf8'),1); b.inputs[1].default_value=.75
    def light(k,at,c,e,s): L=bpy.data.lights.new(k,k); L.color=tuple(hexc(c)); L.energy=e; ob=bpy.data.objects.new(k,L); ob.location=at; bpy.context.collection.objects.link(ob); return ob,L
    q,L=light('SUN',(0,0,0),'#fff0d2',3.4,0); L.angle=.03; q.rotation_euler=Vector((.62,.42,-.72)).to_track_quat('-Z','Y').to_euler()
    for x,z,y,c,e in ((-31,6,13,'#8a6bff',1500),(-27,10,5,'#ff6fc0',500),(-38,2,5,'#5f8fff',500),(-13.4,20.7,4.4,'#ff9a3a',220),(3,-23,16,'#ffb95a',160)): q,L=light('POINT',(x,-z,y),c,e,1); L.shadow_soft_size=1.2
    cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co; cam.lens=50; cam.clip_end=900; co.location=(0,-150,108); d=Vector((0,2.6,3.2))-co.location; co.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); bpy.context.view_layer.update()
    AT=dict(village=(0,0,12),harvest=(24,11,8),circuit=(42,-6,9.5),beach=(46.8,16.5,8),outback=(6.5,18,8),camp=(-13,18.5,6),bridge=(-28.6,17.6,9),city=(-31,4,14),study=(-41.6,-7,9.5),train=(-16,-11.4,10),mountain=(-9,-31,31),lodge=(2.6,-26,20.5),blossom=(17.6,-25.6,14.5),library=(33.4,-19.4,15.5),hall=(20.4,-12.2,13))
    json.dump({k:[round(v.x,4),round(1-v.y,4)] for k,p in AT.items() for v in (world_to_camera_view(sc,co,Vector((p[0],-p[1],p[2]))),)},open(out[:-4]+'.json','w')); sc.render.filepath=out; bpy.ops.render.render(write_still=True); print(round(time.time()-t),'s')
