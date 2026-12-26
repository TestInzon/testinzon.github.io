"""camp.py OUTDIR [samples] : the forest camp by its lake, in a valley of firs under the mountains. y=0 is the camp's own ground."""
from land import *
import os,json
W=World(); WATER=-.62
def lake(x,z): # below 1 is water
    x,z=np.asarray(x,float),np.asarray(z,float); return ((x-4)/(98+10*np.sin(z/17)))**2+((z+53)/(38.6-3.0*smooth(8,14,x)*smooth(62,40,x)+3.2*np.sin(x/13+.6)*smooth(25,50,np.abs(x))+.7*np.sin(x/5.1)))**2
def ground(x,z):
    x,z=np.asarray(x,float),np.asarray(z,float); r=np.hypot(x,z); L=lake(x,z); h=.10*noise(x/2.3,z/2.3)*smooth(5,9,r)+1.1*noise(x/9,z/9)*smooth(17,34,r)+6*noise(x/43+3,z/43)*smooth(34,90,r)
    h=h+smooth(26,120,z)*17+smooth(46,150,np.abs(x))*19*smooth(1.0,2.2,L)+smooth(-95,-180,z)*34; b=smooth(1.12,.93,L); h=h*(1-b)-3.2*smooth(1.16,.80,L)
    h=np.where(L>1.16,np.maximum(h,-.38+.02*noise(x,z)),h)              # no pools behind the shore
    h=h+4.4*np.exp(-(((x+30)/8.5)**2+((z+43)/6.5)**2)**1.5)            # the island
    h=h+13*np.exp(-((x-58)**2+(z+12)**2)/420)                          # the look-out's hill
    return h
ROADS=[[(6.2,-9.6),(8.8,-10.9),(12.2,-12.4),(18,-13.2),(27,-11.6),(40,-13.5),(58,-20),(90,-14)],[(9,-1.5),(14,-1.6),(22,1.5),(33,2),(48,-6),(56,-10)],[(-9,-5.6),(-14,-6.4),(-21,-8),(-35,-9),(-50,-13),(-78,-18),(-110,-14)],[(-1,9.5),(-1.5,16),(-5,27),(-2,42),(6,62),(4,95)]]
RC=[curve(r) for r in ROADS]; RP=np.concatenate(RC)
WAYS=np.concatenate([np.array(w) for w in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'camp-ways.json')))]) # where people walk: rig/ways.mjs writes it from place-camp.js
def onway(x,z,m): return np.min(np.hypot(WAYS[:,0]-x,WAYS[:,1]-z))<m
def offroad(x,z): return np.min(np.hypot(RP[:,0]-x,RP[:,1]-z))
CANVAS=lambda g=1.0,c='#ffffff':dict(glow=('#ff9a4a',.55*g,c,.42)) if g else dict(glow=('#000000',0,c,.42)) # sun comes through the cloth by day, the lamp by night
def tent(c1,c2,k=1.,lit=1,open_=True,ropes=(1,-1)):
    """a canvas tent, its door to z; lit: a lamp inside shines through"""
    pc=Piece(); w,h,d=1.75*k,2.45*k,3.4*k; n=8; wd='#7a5636'
    def side(s,u,v): sag=.10*k*math.sin(v*PI)*(1+.35*math.cos(u*TAU*2)); return (s*(w*v-sag*.55),h*(1-v)-sag-.07*k*math.sin(u*PI)*(1-v)+.03,(u-.5)*d)
    for s in (1,-1):
        for i in range(n):
            g=grid(1,6,lambda u,v:side(s,(i+u)/n,v)); F=g[1] if s<0 else g[1][:,::-1]; c=c1 if i%2 else c2; o=CANVAS((1 if c==c1 else 1.3) if lit else 0,c); pc.add((g[0],F),c,var=.02,low=(0,.8,.85),**o); pc.add((g[0]-[s*.02,.02,0],F[:,::-1]),c,var=0,**(dict(glow=('#ffa050',1.0,'#ffffff',.03)) if lit else {}))
        # a hem in waves along the ground
        for i in range(16): u0,u1=i/16,(i+1)/16; p,q=side(s,u0,1),side(s,u1,1); m=((p[0]+q[0])/2+s*.10*k,-.02,(p[2]+q[2])/2); V=[p,q,m]; pc.add((V,[(0,1,2),(0,2,1)]),c2,var=0)
    for e in (1,-1): # gables: the back is shut, the front hangs open in two wings
        z=e*d/2; mid=h*.985
        if e<0 or not open_: V=[(-w,0,z),(w,0,z),(0,mid,z),(-w*.5,h*.5,z+e*.04),(w*.5,h*.5,z+e*.04),(0,0,z+e*.05),(0,h*.45,z+e*.06)]; F=[(0,5,3),(5,6,3),(3,6,2),(5,1,4),(5,4,6),(6,4,2)]; pc.add((V,F if e>0 else [f[::-1] for f in F]),c1,var=0,**CANVAS(1.2 if lit else 0,c1)); pc.add((V,F if e<0 else [f[::-1] for f in F]),c1,var=0,**(dict(glow=('#ffb060',1.5,'#ffffff',.05)) if lit else {}))
        else:
            for s in (1,-1):
                V=[(s*w,0,z),(0,mid,z),(s*w*.60,0,z+.30*k),(s*w*.80,h*.10,z+.10),(s*w*.46,h*.44,z+.14*k),(s*w*.72,0,z-.06)]; F=[(0,3,1),(3,4,1),(3,2,4),(0,2,3)]; F=F if s>0 else [f[::-1] for f in F]; pc.add((V,F),c1,var=0,**CANVAS(.9 if lit else 0,c1)); pc.add((V,[f[::-1] for f in F]),c2,var=0,**CANVAS(1.4 if lit else 0,c2))
                pc.add(ball(.05*k,5,3),'#fff3df',M((s*w*.46,h*.44,z+.17*k)))
    pc.add(([(-w*.96,.03,-d/2),(w*.96,.03,-d/2),(w*.96,.03,d/2),(-w*.96,.03,d/2)],[(0,2,1),(0,3,2)]),'#6d5a4a',var=0)
    if lit and open_: pc.add(box(1.1*k,.16*k,.62*k,.05*k),'#c8553d',M((-.45*k,.12,-.5*k))); pc.add(box(.4*k,.2*k,.5*k,.08*k),'#fff3df',M((-.45*k,.22*k,-1.0*k))); pc.add(cyl(.12*k,.12*k,.26*k,8),'#ffe0a0',M((.55*k,.05,.3*k)),glow=('#ffd08a',5,'#fff2d0',.4),var=0)
    pc.add(tube([(0,h+.02,-d/2-.18),(0,h-.05,0),(0,h+.02,d/2+.18)],.045*k,6),wd)
    for e in (1,-1):
        z=e*(d/2+.10); pc.add(tube([(0,0,z),(0,h+.16,z)],.05*k,6,.04*k),wd); pc.add(ball(.075*k,6,4),'#e0a93a',M((0,h+.20,z)))
        for s in (1,-1) if e<0 else ropes: p=(s*(w+.85*k),0,z*1.12); pc.add(tube([(s*w*.45,h*.55,e*d/2),(p[0],.10,p[2])],.012,3,caps=False),'#e9e2d2',opt=1); pc.add(tube([(p[0]+s*.05,-.05,p[2]),(p[0]-s*.03,.22,p[2])],.03,4),wd)
    return pc
def cabin():
    """a house of logs with a porch; its door to z"""
    pc=Piece(); w,d,h=5.4,4.4,2.5; r=.165; lg=['#8a5c3a','#7d5233','#946540']; n=int(h/(r*1.82))
    for q in range(n):
        y=.42+q*r*1.82
        for s in (1,-1):
            for a,b,k in (((-w/2-.28,y,s*d/2),(w/2+.28,y,s*d/2),0),((s*w/2,y+r*.9,-d/2-.28),(s*w/2,y+r*.9,d/2+.28),1)):
                a,b=np.array(a),np.array(b); pc.add(tube([a+(b-a)*t for t in (0,.33,.66,1)],r,7),lg[(q+k+(s>0))%3],var=.10,opt=1)
                for e in (a,b): v=(b-a)/np.linalg.norm(b-a)*(1 if e is b else -1); pc.add(cyl(r*.86,r*.86,.02,7),'#d9b07a',M(e+v*.004,(HP if not k else 0,0,0) if False else (0,0,0)) @ (M((0,0,0),(0,0,-HP*np.sign(v[0]))) if not k else M((0,0,0),(HP*np.sign(v[2]),0,0))),opt=1)
    pc.add(plain(w+.1,h,d+.1),'#7d5233',M((0,.3+h/2,0)),lo=1); pc.add(plain(w-.1,h,d-.1),'#4a3020',M((0,.3+h/2,0)),opt=1)
    for k in range(16): a=k/16*TAU; x,z=(w/2+.1)*max(-1,min(1,1.42*math.cos(a))),(d/2+.1)*max(-1,min(1,1.42*math.sin(a))); pc.add(rock(k),['#8d8a88','#7f7d84','#9b958c'][k%3],M((x,.12,z),(0,k,0),(.62,.5,.5)))
    gb=1.55
    for s in (1,-1): V=[(s*w/2,h+.25,-d/2),(s*w/2,h+.25,d/2),(s*w/2,h+.25+gb,0)]; pc.add((V,[(0,2,1) if s>0 else (0,1,2)]),'#8a5c3a',var=0); [pc.add(tube([(s*w/2,h+.36+k*.3,-(d/2)*(1-k*.2)),(s*w/2,h+.36+k*.3,(d/2)*(1-k*.2))],r*.95,6),lg[k%3],opt=1) for k in range(4)]
    rf=Piece(); roofrows(rf,w+.2,d+.2,1.75,8,11,.55,.10,.05,back=1); pc.put(rf,M((0,h+.22,0)),dict(roof='#5f7a55',trim='#5b3a26'))
    # porch
    for k in range(7): pc.add(box(w+.3,.09,.24,.02),['#9a6f48','#8e6440'][k%2],M((0,.36,d/2+.20+k*.255)),var=.08)
    for x in (-w/2,-.9,.9,w/2): pc.add(tube([(x,0,d/2+1.72),(x,2.35,d/2+1.72)],.085,7),'#7d5233'); 
    pc.add(tube([(-w/2-.3,2.36,d/2+1.72),(w/2+.3,2.36,d/2+1.72)],.09,7),'#7d5233')
    for a,b in ((-w/2,-.9),(.9,w/2)):
        for y in (.72,1.12): pc.add(tube([(a,y,d/2+1.72),(b,y,d/2+1.72)],.05,6),'#8a5c3a')
        for k in range(1,5): x=a+(b-a)*k/5; pc.add(tube([(x,.40,d/2+1.72),(x,1.12,d/2+1.72)],.03,5),'#8a5c3a',opt=1)
    q=Piece(); roofrows(q,w+.5,3.9,.62,4,11,.1,.02,.02,back=1); keep=Piece(); keep.put(q,M((0,2.42,d/2-.02),(0,0,0),(1,1,1)),dict(roof='#5f7a55',trim='#5b3a26')); V_=[p for p in keep if p[0][:,2].min()>d/2-.35]; [pc.append(p) for p in V_]
    pc.add(box(w+.45,.04,2.02,.01),'#7d5233',M((0,2.68,d/2+.95),(.308,0,0))) # boards under the tiles
    for k in (1,-1): pc.add(box(w+.1,.04,2.86,.01),'#5b3a26',M((0,h+.22+.78,k*(d+.2)/4),(k*.652,0,0)))
    pc.add(plain(w-.05,1.5,d-.05),'#5d5a5c',M((0,-.38,0))); pc.add(plain(w-.1,1.4,1.75),'#4f3a2a',M((0,-.40,d/2+.9)))
    for y,z in ((.24,1.98),(.10,2.24)): pc.add(box(1.5,.12,.3,.03),'#8e6440',M((0,y,d/2+z)))
    door(pc,0,d/2+.14,2,wd=1.0,h=1.9,m=M((0,.36,0))); 
    for x in (-1.75,1.75): window(pc,x,1.62,d/2+.16,.95,.88,int(x)+3,box_=x>0,shut=True)
    for k in (-1,): window(pc,0,1.7,w/2+.16,.8,.8,k+4,box_=False,shut=False,m=M((0,0,0),(0,k*HP,0)))
    # stone chimney at the side
    for k in range(9): pc.add(box(.95-.045*k,.52,1.0-.045*k,.09),['#8d8a88','#7f7d84','#9b958c'][k%3],M((w/2+.42,.25+k*.52,-.4),(0,(k%2)*.06,0)),var=.08)
    pc.add(box(.86,.14,.9,.04),'#9b958c',M((w/2+.42,4.86,-.4)))
    # firewood, a bench, a lamp, a bear-proof bin, boots by the door
    for i in range(11): y,j=divmod(i,4); pc.add(cyl(.12,.12,.55,7),'#8a5c3a',M((-w/2+.35+j*.25+(y%2)*.12,.53+y*.21,d/2+.32),(HP,0,0))); pc.add(cyl(.105,.105,.01,7),'#d9b07a',M((-w/2+.35+j*.25+(y%2)*.12,.53+y*.21,d/2+.872),(HP,0,0)),var=.1)
    pc.add(box(1.25,.07,.4,.02),'#a5743c',M((1.75,.82,d/2+.55))); [pc.add(box(.09,.42,.34,.02),'#8a5c3a',M((1.75+k*.48,.60,d/2+.55))) for k in (1,-1)]
    for k in (0,1): pc.add(box(.13,.24,.15,.05),'#c8553d',M((.78+k*.19,.52,d/2+.42),(0,.2*k,0))); pc.add(box(.14,.09,.28,.04),'#c8553d',M((.78+k*.19,.45,d/2+.50),(0,.2*k,0)))
    return pc
def tower(): # the ranger's look-out
    pc=Piece(); H=9.5; wd='#7a5636'
    for x in (1,-1):
        for z in (1,-1): pc.add(tube([(x*2.1,-.6,z*2.1),(x*1.35,H,z*1.35)],.16,5),wd)
    for k in range(4):
        y=.8+k*2.3; a=lambda y:2.1-.75*(y+.6)/(H+.6)
        for s in range(4): m=M((0,0,0),(0,s*HP,0)); pc.add(tube([(-a(y),y,a(y)),(a(y+2.2),y+2.2,a(y+2.2))],.07,4),wd,m); pc.add(tube([(-a(y),y,a(y)),(a(y),y,a(y))],.07,4),wd,m)
    pc.add(box(4.6,.2,4.6,.05),'#8a5c3a',M((0,H,0))); pc.add(plain(3.1,1.0,3.1),'#8a5c3a',M((0,H+.6,0)))
    for s in range(4): m=M((0,0,0),(0,s*HP,0)); pc.add(quad(2.9,1.05),'#26384e',m @ M((0,H+1.6,1.5)),glow=('#ffb64d',1.9,'#8fb4d6',.1),var=0); pc.add(tube([(-2.2,H+1.0,2.2),(2.2,H+1.0,2.2)],.05,4),wd,m); [pc.add(plain(.12,2.1,.12),wd,m @ M((k*1.5,H+1.1,1.5))) for k in (-1,0)]
    V=[(-2.6,H+2.1,-2.6),(2.6,H+2.1,-2.6),(2.6,H+2.1,2.6),(-2.6,H+2.1,2.6),(0,H+3.7,0)]; pc.add((V,[(0,4,1),(1,4,2),(2,4,3),(3,4,0)]),'#5f7a55'); pc.add((V[:4],[(0,1,2),(0,2,3)]),'#5b3a26'); return pc
def fireside(): # round the fire: stones, wood, seats, the frame for the pot. The flames and the pot are the game's
    pc=Piece()
    for i in range(12): a=i/12*TAU; pc.add(rock(i),['#8d8a88','#7f7d84','#9b958c'][i%3],M((math.cos(a)*.95,.08,math.sin(a)*.95),(0,i,0),(.46,.52,.44)))
    pc.add(([(0,.05,0)]+[(math.cos(-TAU*k/12)*.8,.04,math.sin(-TAU*k/12)*.8) for k in range(12)],[(0,k+1,(k+1)%12+1) for k in range(12)]),'#ff8a3a',glow=('#ff6a20',1.6,'#ff8a40',.25),var=0)
    for i in range(6): a=i/6*TAU; pc.add(tube([(math.cos(a)*.74,.06,math.sin(a)*.74),(-math.cos(a)*.10,.58,-math.sin(a)*.10)],.10,7,.07),'#4a3022',glow=('#ff5a18',.18,'#000000',0))
    for x,z,a in ((-1.75,.5,.5),(1.85,.7,-.6),(.1,-2.2,0)):
        m=M((x,0,z),(0,a+HP if False else a,0)); pc.add(tube([(-1.02,.24,0),(-.3,.25,.02),(.4,.24,-.02),(1.02,.24,0)],.25,10),'#6b4a30',m,var=.05)
        for e in (1,-1): pc.add(cyl(.215,.215,.015,10),'#d9b07a',m @ M((e*1.02,.24,0),(0,0,-e*HP))); pc.add(ring(.12,.008,10,3),'#a8794a',m @ M((e*1.036,.24,0),(0,0,-e*HP)),opt=1)
        for e in (.62,-.62): pc.add(rock(int(e*9)),'#7f7d84',m @ M((e,.02,.16),(0,0,0),(.3,.25,.3)))
    for s in (1,-1): pc.add(tube([(s*1.28,-.1,0),(s*1.05,1.93,0)],.05,6),'#6b4a30'); pc.add(tube([(s*1.05,1.80,0),(s*1.20,2.06,0)],.035,5),'#6b4a30')
    pc.add(tube([(-1.3,1.93,0),(1.3,1.93,0)],.042,6),'#6b4a30'); return pc
def layout():
    meta=dict(glow=[],bulb=[],chim=[]); gnd,near,far=sectors()
    def landc(V):
        x,z=V[:,0],V[:,2]; r=np.hypot(x,z); g1,g2,g3,sd,bed=[hexc(c) for c in ('#5c8248','#6f9450','#7c8a4a','#c9b283','#4f7078')]; n=noise(x/7,z/7)[:,None]; m=noise(x/23+9,z/23)[:,None]; c=g1*(1-(n+1)/2)+g2*(n+1)/2; k=smooth(0,.6,m); c=c*(1-k)+g3*k; L=lake(x,z); s=(smooth(1.22,1.07,L))[:,None]; c=c*(1-s)+sd*s; b=smooth(.99,.86,L)[:,None]; c=c*(1-b)+bed*b; w=smooth(120,200,r)[:,None]; c=c*(1-w)+hexc('#3c6a4a')*w; return c*(1+.10*noise(x/2.6,z/2.6)[:,None])
    def sq(u,v): r=.02+u*17.5; a=v*TAU; x,z=r*math.cos(a),r*math.sin(a); return (x,float(ground(x,z)),z)
    def sqc(V):
        x,z=V[:,0],V[:,2]; r=np.hypot(x,z); d=np.array([offroad(a,b) for a,b in zip(x,z)]); e1,e2=hexc('#a5865c'),hexc('#8d7350'); n=noise(x*.8,z*.8)[:,None]; q=smooth(.8,4.5,r)[:,None]; n=n*q; k=np.maximum(smooth(8.6,5.6,r+1.1*n[:,0]),np.maximum(smooth(1.9,1.0,d),smooth(3.1,1.9,np.hypot(x-1.2,z+9.2))))[:,None]; return landc(V)*(1-k)+(e1*(1-(n+1)/2)+e2*(n+1)/2)*k*(1+.10*noise(x*3,z*3)[:,None]*q)
    disc(W,sq,sqc,gnd,33,90); rings(W,ground,landc,far); ways(W,RC,ground,far,'#a5865c',1.15,16.5); meta['roads']=tracks(RC,ground)
    g=lambda x,z:float(ground(x,z)); pl=lambda p,x,z,ry=0,k=1.,dy=0,**o:W[near(x,z) if math.hypot(x,z)<17.5 else far(x,z)].put(p,M((x,g(x,z)+dy,z),(0,ry,0),k),**o)
    # the camp itself
    pl(tent('#e2873b','#fff0d8',1.25,1,False,(1,)),-9.7,-9.4,.66); pl(tent('#3f86a0','#e9f1ec',1.05),-3.4,-12.0,.12); pl(tent('#c8503c','#fff0d8',1.1),10.4,3.2,-1.5); pl(tent('#7a9a4a','#f3ecd0',1.0),-11.6,4.6,1.95)
    pl(fireside(),1.2,-9.2); meta['fire']=[1.2,g(1.2,-9.2),-9.2]; meta['glow'].append([1.2,g(1.2,-9.2)+.7,-9.2,2.6,'#ff8a3c'])
    CB=(14.7,-7.3); cy=g(*CB)-.10; cm=M((CB[0],cy,CB[1]),(0,math.atan2(-CB[0]*1.0,-CB[1]*.35),0)); W[near(12.5,-6)].put(cabin(),cm,paints(1)); p=cm @ np.array([3.12,5.0,-.4,1]); meta['chim'].append([round(float(q),2) for q in p[:3]])
    for x,z in ((-1.75,0),(1.75,0)): p=cm @ np.array([x,1.9,2.9,1]); meta['glow'].append([*[round(float(q),2) for q in p[:3]],.5])
    # jetty with a lamp, boats
    y=WATER+.44; J=Piece()
    for i in range(15): J.add(box(1.55,.07,.40,.02),['#9a7450','#8a6644','#a57f58'][i%3],M((0,y,-.2-i*.43),(0,.02*(R(i)-.5),0)),var=.1)
    for i in range(4):
        for s in (1,-1): J.add(tube([(s*.74,-2.4,-.4-i*1.85),(s*.74,y+.62,-.4-i*1.85)],.085,7),'#6b4a30'); J.add(ring(.10,.025,8,4),'#d9c79a',M((s*.74,y+.40,-.4-i*1.85)))
    for s in (1,-1): J.add(tube([(s*.62,y-.10,0),(s*.62,y-.10,-6.4)],.07,5),'#6b4a30')
    J.add(tube([(.74,y+.5,-5.95),(.74,y+1.9,-5.95),(.45,y+2.0,-5.95)],.04,5),'#5b3a24'); J.add(lathe([(.08,-.30),(.13,-.24),(.13,0),(.05,.10)],7),'#ffd98a',M((.42,y+1.86,-5.95)),glow=('#ffb95a',7,'#fff2d0',.35),var=0)
    W[near(6.8,-15)].put(J,M((6.8,0,-13.3))); meta['glow'].append([7.2,y+1.7,-19.25,.8]); 
    boat=Piece(); hull=grid(12,6,lambda u,v:(lambda s,w:((u-.5)*3.4,.42+.22*abs(2*u-1)**3-.42*math.sin(v*PI)*w**.4,math.cos(v*PI)*.44*w))(0,max(.02,1-abs(2*u-1)**2.4))); boat.add(hull,'#3f7f8a',var=0); boat.add((hull[0]*[.96,1,.93]+[0,.03,0],hull[1][:,::-1]),'#c99a63',var=0); [boat.add(box(.22,.04,.74,.01),'#c99a63',M((x,.40,0))) for x in (-.7,.6)]
    W[near(9,-15.5)].put(boat,M((9.3,WATER-.16,-16.2),(0,1.25,0))); W[near(4.4,-13)].put(boat,M((3.2,g(3.2,-12.9)+.55,-12.9),(PI*.93,-.25,.02)),{'#3f7f8a':'#c8553d'})
    # signpost, bench, wood, crates, a kettle on a stump, a guitar, a telescope, washing line
    s=Piece(); s.add(tube([(0,-.2,0),(.02,2.5,0)],.085,7,.07),'#6b4a30')
    for y,q,c,L in ((2.18,.20,'#c99a63',1.15),(1.80,-.28,'#b5854f',1.0),(1.42,.12,'#c99a63',.9)):
        e=1 if q>0 else -1; P=[(-L*.38,-.13),(L*.45,-.13),(L*.62,0),(L*.45,.13),(-L*.38,.13)]; P=P if e>0 else [(-a,b) for a,b in P[::-1]]; s.add(slab(P,.06,.012),c,M((.06*e,y,.08),(0,q,0))); s.add(plain(L*.55,.03,.01),'#5b3a24',M((.06*e,y+.03,.115),(0,q,0)),var=0); s.add(plain(L*.40,.03,.01),'#5b3a24',M((0,y-.04,.115),(0,q,0)),var=0)
    pl(s,4.4,-10.9,-.3)
    st=lambda k=1:(lambda p:(p.add(lathe([(.40*k,-.1),(.33*k,.12),(.31*k,.5*k),(.27*k,.52*k),(0,.52*k)],11,(2,)),'#7a5636'),p.add(cyl(.27*k,.27*k,.012,11),'#d9b07a',M((0,.52*k,0))),p.add(ring(.16*k,.008,11,3),'#a8794a',M((0,.532*k,0)))) and p)(Piece())
    for i,(x,z,k) in enumerate(((-6.3,-6.9,1),(7.7,-5.0,.9),(-9.7,-1.9,1.1),(6.3,8.4,1.0),(-5.2,9.2,.9))): pl(st(k),x,z,i)
    ax=Piece(); ax.add(tube([(0,0,0),(.05,.8,0)],.03,6),'#c99a63'); ax.add(slab([(-.02,-.06),(.24,-.13),(.24,.13),(-.02,.06)],.05,.012),'#b9c2cc',M((.02,.06,0))); pl(ax,-6.3,-6.9,.4,1,.50)
    wood=Piece()
    for i in range(26): y,j=divmod(i,7); wood.add(cyl(.13,.13,.95,7),'#8a5c3a',M((-.85+j*.27+(y%2)*.13,.13+y*.235,-.48),(HP,0,0)),var=.12); wood.add(cyl(.112,.112,.01,7),'#d9b07a',M((-.85+j*.27+(y%2)*.13,.13+y*.235,.472),(HP,0,0)),var=.12)
    for k in (1,-1): wood.add(tube([(k*1.05,-.1,0),(k*1.02,1.2,0)],.05,5),'#6b4a30')
    pl(wood,-.9,-11.0,1.2); tl=Piece(); [tl.add(tube([(0,1.15,0),(math.cos(a)*.5,0,math.sin(a)*.5)],.028,5),'#8a5c3a') for a in (.5,2.6,4.7)]; tl.add(tube([(-.42,1.0,0),(.05,1.24,0)],.055,8),'#e0a93a'); tl.add(tube([(.05,1.24,0),(.62,1.53,0)],.085,9,.095),'#3f6f8a'); tl.add(ring(.10,.02,10,4),'#e0a93a',M((.62,1.53,0),(0,0,-1.1))); pl(tl,5.3,-12.7,1.2)
    gt=Piece(); gt.add(slab([(math.cos(a)*(.22+.05*math.cos(2*a)+.045*math.sin(a+PI)),math.sin(a)*.30) for a in np.linspace(0,TAU,18)[:-1]],.11,.02),'#d8903f',M((0,.32,0))); gt.add(cyl(.075,.075,.004,10),'#3a2418',M((0,.36,.056),(HP,0,0))); gt.add(box(.06,.72,.035,.01),'#6b4026',M((0,.90,.03))); gt.add(box(.10,.17,.03,.01),'#4a2a1a',M((0,1.32,.02))); gt.add(box(.16,.03,.02,.005),'#4a2a1a',M((0,.20,.06))); pl(gt,2.95,-7.95,-.35); W[near(2.9,-8)][-6:]=[(np.asarray(V),F,c,o) for V,F,c,o in W[near(2.9,-8)][-6:]]
    for x,z in ((-10.6,2.0),(-10.9,-1.6)): pl((lambda p:(p.add(tube([(0,-.2,0),(0,2.75,0)],.06,6),'#6b4a30'),p.add(tube([(-.3,2.6,0),(.3,2.6,0)],.035,5),'#6b4a30')) and p)(Piece()),x,z,.25)
    W[near(-10.7,.3)].add(tube([(-10.6,g(-10.6,2)+2.62,2.0),(-10.75,g(-10.7,.2)+2.50,.2),(-10.9,g(-10.9,-1.6)+2.62,-1.6)],.014,4),'#e9e2d2'); meta['wash']=[-10.6,round(g(-10.6,2)+2.58,3),2.0,-10.9,-1.6]
    ck=Piece(); ck.add(box(.72,.5,.5,.03),'#b98a55',M((0,.25,0))); [ck.add(ball(.10,6,4),['#d8503c','#e8b04a','#8fbf4a'][k%3],M((-.22+k%4*.15,.50+.04*(k//4),-.1+(k//4)*.18))) for k in range(8)]; pl(ck,-2.2,-6.9+.0,.6) if False else pl(ck,2.9,-12.0,.6)
    bp=Piece(); bp.add(box(.52,.70,.34,.14),'#c8553d',M((0,.38,0))); bp.add(box(.40,.30,.16,.07),'#a8432f',M((0,.28,.22))); bp.add(tube([(-.33,.80,0),(.33,.80,0)],.12,8),'#4f8a9a'); pl(bp,-5.6,-10.3,.3); pl(bp,8.4,1.0,-1.2,tint={'#c8553d':'#4f7e8a','#a8432f':'#3d6570','#4f8a9a':'#e8b04a'})
    # lamps on sticks along the ways, strings of lights
    def stick(h=2.3):
        p=Piece(); p.add(tube([(0,-.2,0),(.04,h*.6,0),(-.02,h,0),(.18,h+.18,0),(.40,h+.12,0)],.055,6,.035),'#6b4a30'); p.add(ring(.05,.01,6,3),'#2a2430',M((.40,h-.02,0),(HP,0,0))); p.add(lathe([(.10,-.36),(.14,-.34),(.14,-.10),(.10,-.06)],7),'#ffd98a',M((.40,h,0)),glow=('#ffb95a',7,'#fff2d0',.4),var=0); p.add(lathe([(.17,0),(.05,.12),(0,.13)],7),'#a83a34',M((.40,h-.07,0))); p.add(lathe([(.17,-.42),(.17,-.36),(0,-.35)],7),'#a83a34',M((.40,h,0))); return p
    for i,(x,z) in enumerate(((-10.4,-3.6),(7.9,-9.0),(8.9,6.6),(-8.6,7.4),(9.4,-.2),(-6.6,-8.0))): a=math.atan2(-z,-x); pl(stick(),x,z,-a); meta['glow'].append([round(x+.4*math.cos(a),2),round(g(x,z)+2.08,2),round(z+.4*math.sin(a),2),.75])
    for q in (3,4,5,7):
        P=RC[0 if q<5 else 2]; p=P[q*2+6]; d=P[q*2+7]-p; d/=np.hypot(*d); x,z=p+np.array([-d[1],d[0]])*1.6; pl(stick(2.0),x,z,q); meta['glow'].append([round(float(x),2),round(g(x,z)+1.8,2),round(float(z),2),.6])
    PO=[(-13.0,-12.2),(.2,-12.6),(9.3,-9.6),(-13.2,-2.6),(13.0,1.7)]; top=lambda i,h=5.4:(PO[i][0],g(*PO[i])+h,PO[i][1])
    for i in (1,2): pl((lambda p:p.add(tube([(0,-.3,0),(.05,3,0),(0,5.6,0)],.12,7,.07),'#6b4a30') and p)(Piece()),*PO[i])
    wire(W,meta,near,top(0),top(1),1.1,13); wire(W,meta,near,top(1),top(2),1.1,13); wire(W,meta,near,top(3),top(0),.7,9); wire(W,meta,near,top(2),top(4,5.0),1.0,12)
    for q in ((-13.2,9.0,-2.6),(13.0,8.8,1.7)): W[near(q[0]*.6,q[2]*.6)].add(tube([(0,7.62,0),(q[0]*.33,7.70,q[2]*.33),(q[0]*.7,8.2,q[2]*.7),q],.03,4),'#c9b48a',var=0) # the rope the table's lantern hangs from
    # trees close by: fine ones, tall
    NT=[(-13.0,-12.2,1.5),(-13.2,-2.6,1.6),(13.0,1.7,1.4),(-16.2,-14.4,2.1),(19.6,-9.4,2.0),(19.4,-5,1.9),(14.8,5.6,1.9),(12.4,9.6,1.6),(-14.9,1.2,2.0),(-12.4,9.4,1.8),(-15.6,6.2,1.6),(6.8,13.8,1.7),(-7.4,13.6,1.9),(-17.8,-2.6,2.2),(17.2,4.9,2.2),(10.2,13.4,2.1),(-10.8,14.2,1.5),(-16.9,-11.6,1.7),(21.5,-17,2.1)]
    for i,(x,z,k) in enumerate(NT): firs(W,near(x,z) if math.hypot(x,z)<17.5 else far(x,z),x,g(x,z)-.1,z,i,k)
    taken=[(x,z,.9) for x,z,_ in NT]+[(14.7,-7.3,4.2),(-9.7,-9.4,2.6),(-3.4,-12,2.3),(10.4,3.2,2.4),(-11.6,4.6,2.2),(6.8,-15,2),(8.6,-7.7,1.6)]; clear=lambda x,z,m:lake(x,z)>1.10 and not(abs(x)<7+(z-8)*.25 and 8<z<40) and offroad(x,z)>m and all(math.hypot(x-a,z-b)>r+m*.5 for a,b,r in taken)
    # what grows at the edge of the clearing
    for i in range(330):
        a=R(i)*TAU; r=7.4+R(i+500)**.8*9.6; x,z=r*math.cos(a),r*math.sin(a)
        if lake(x,z)<1.12 or offroad(x,z)<1.2 or math.hypot(x-1.2,z+9.2)<3.0 or onway(x,z,.75) or any(math.hypot(x-a_,z-b)<q-.4 for a_,b,q in taken[len(NT):]): continue
        ch=near(x,z)
        if i%9==0 and r>9.6 and offroad(x,z)>2.1 and not onway(x,z,1.7): W[ch].put(fern(i,1+.5*R(i+3)),M((x,g(x,z),z)),opt=1 if i%2 else None) if i%2 else W[ch].put(fern(i,1.2),M((x,g(x,z),z)))
        elif i%23==0: stones(W,ch,x,g(x,z),z,i,.4+.5*R(i+8))
        else:
            grass(W,ch,x,g(x,z),z,i,('#6f9a4a','#83ad56','#5c8a42'),.9)
            if i%5==0: W[ch].add(ball(.06,5,3),['#ffffff','#ffd35c','#c98af0','#ff8fae'][i%4],M((x+.03,g(x,z)+.30,z)))
    for i,(x,z,k) in enumerate(((7.6,-6.7,1),(7.9,-7.0,.7),(-6.0,-6.2,.9),(-5.7,-6.5,.6),(9.9,-4.0,1.1),(-9.9,3.0,1),(9.6,8.8,1.2))): m=M((x,g(x,z),z),(0,i,0),k); ch=near(x,z); W[ch].add(lathe([(.075,-.03),(.05,.12),(.055,.22)],7),'#f3ead6',m); W[ch].add(lathe([(.20,.20),(.17,.29),(.09,.36),(0,.38)],10),'#d8503c',m); W[ch].add(lathe([(.05,.20),(.20,.20)],8),'#f7e9d0',m); [W[ch].add(ball(.03,5,3),'#fff6e4',m @ M((math.cos(q*1.7)*.11,.335,math.sin(q*1.7)*.11))) for q in range(4)]
    for i in range(46): # stones and reeds along the shore
        x=-40+i*1.75+R(i)*1.2; z=-14.4+1.2*math.sin(x/5); 
        for _ in range(40):
            if lake(x,z)>1.05: z-=.18
            else: break
        ch=near(x,z) if math.hypot(x,z)<17.5 else far(x,z)
        if 5.6<x<8.0 or abs(x-9.3)<1.6: continue
        if i%3: stones(W,ch,x,g(x,z)+.05,z+.2,i,.5+.7*R(i+4),m_=(1.2,.8,1))
        else: [W[ch].add(tube([(x+dx,WATER-.2,z-.5+dz),(x+dx*1.25,WATER+1.0+.3*R(i+k),z-.5+dz)],.018,3,.008),'#7a9a4a',opt=k%2) for k,(dx,dz) in enumerate(((0,0),(.12,.08),(-.10,.12),(.05,-.12),(-.16,-.05)))]; W[ch].add(tube([(x,WATER+.75,z-.5),(x,WATER+1.0,z-.5)],.045,5),'#6b4326')
    # the woods, thick near the camp and thinner in the meadows; the far shore
    nt=0; 
    for i in range(9000):
        a=R(i+3)*TAU; r=17.6+(R(i+7001)**.66)*190; x,z=r*math.cos(a),r*math.sin(a)
        if not clear(x,z,2.7) or math.hypot(x-58,z+12)<5: continue
        f=float(noise(x/40+5,z/40+2)); 
        if f<-.34 and r<150 and R(i+11)>.25: continue
        if nt>2300: break
        k=(1.1+R(i+5)*.9)*(1.15 if r>60 else 1); lod=1 if r<40 else 2; W[near(x,z) if r<17.5 else far(x,z)].put(pine(i,k,lod) if R(i+13)>.12 else tree(i,k*1.1,lod,1+i%4),M((x,g(x,z)-.1,z),(0,i,0)),**(dict(opt=1) if r>46 and nt%5<4 else {})); nt+=1
    print('trees',nt)
    for i in range(60):
        a=R(i+91)*TAU; r=48+R(i+92)*130; x,z=r*math.cos(a),r*math.sin(a)
        if lake(x,z)>1.3 and offroad(x,z)>4: q=1.2+2.6*R(i+93); [W[far(x,z)].add(rock(i+j),['#8d8f93','#7c8088','#9a9a98'][(i+j)%3],M((x+q*1.2*j,g(x+q*1.2*j,z)+.1*q,z+q*(j%2)),(0,i+j,0),(q*(1.6-.4*j),q*(1.5-.4*j),q*1.3)),opt=1 if j else None) if j else W[far(x,z)].add(rock(i),['#8d8f93','#7c8088','#9a9a98'][i%3],M((x,g(x,z)+.1*q,z),(0,i,0),(q*1.6,q*1.5,q*1.3))) for j in range(3)]
    for i in range(7): a=i*.9; x,z=-30+math.cos(a)*(1.5+3*R(i)),-43+math.sin(a)*(1+2.4*R(i+4)); W[far(x,z)].put(pine(i,1.2+.6*R(i),1),M((x,g(x,z)-.1,z)))
    for i in range(12): a=i/12*TAU; x,z=-30+math.cos(a)*7.4,-43+math.sin(a)*5.6; W[far(x,z)].add(rock(i),'#8d8a88',M((x,WATER,z),(0,i,0),(1.6,1.2,1.3)))
    # across the water: a boathouse, another camp with its own fire, huts; the look-out above
    def shore(x): 
        z=-60.
        while lake(x,z)<1.13: z-=.5
        return z
    bx=16; bz=shore(bx); bh=Piece(); bh.put(cottage(3,5,3.0,6.5),M((0,.9,0))); [bh.add(tube([(sx,-3,sz),(sx,1.2,sz)],.16,5),'#6b4a30') for sx in (-2,2) for sz in (2,5,8)]; bh.add(plain(5.6,.18,9),'#8a6644',M((0,.95,4.4))); W[far(bx,bz)].put(bh,M((bx,g(bx,bz)*.3-.2,bz)),paints(2)); meta['glow']+= [[bx+s*2.6,2.6,bz+7,1.1] for s in (1,-1)]; W[far(bx,bz)].add(ball(.22,6,4),'#ffd98a',M((bx-2.6,2.2,bz+8.2)),glow=('#ffb95a',9,'#fff2d0',.4)); W[far(bx,bz)].add(ball(.22,6,4),'#ffd98a',M((bx+2.6,2.2,bz+8.2)),glow=('#ffb95a',9,'#fff2d0',.4))
    for i,x in enumerate((-15,-10,-5)): z=shore(x)-2-(i%2)*2; W[far(x,z)].put(tent(['#d8503c','#e8b04a','#4f8a9a'][i],'#fff0d8',1.25),M((x,g(x,z),z),(0,.3-.3*i,0)))
    x=-10; z=shore(x)+1.0; W[far(x,z)].add(lathe([(.5,0),(.7,.5),(.4,1.3),(0,2.0)],7),'#ffb13a',M((x,g(x,z),z)),glow=('#ff8a2a',5,'#ffb060',.6)); meta['glow'].append([x,g(x,z)+1,z,2.,'#ff8a3c'])
    for i,(x,z) in enumerate(((44,-96),(52,-93),(-52,-98),(-60,-94),(70,-88),(36,-101),(-24,34),(30,40),(-38,46))):
        if lake(x,z)>1.15: W[far(x,z)].put(hut(i),M((x,g(x,z),z),(0,i,0),1.15),paints(i)); taken.append((x,z,3))
    W[far(58,-12)].put(tower(),M((58,g(58,-12)-.2,-12),(0,.4,0))); meta['glow'].append([58,round(g(58,-12)+11.3,2),-12,2.2])
    # a waterfall down the cliff at the head of the lake
    fx,fz=-44,-100; ch=far(fx,fz); gy=g(fx,fz)
    for i,(dx,y,dz,k) in enumerate(((-9,1,0,5),(-4.6,2,-1.5,5.4),(4.8,2,-1.5,5.6),(9.6,1,0,5),(14,0,1,3.6),(-13.5,0,1,3.8),(-7,7,-3,4.4),(0,5,-5.5,6.4),(7.4,7.4,-3.2,4.6),(-3.6,11,-5.4,4),(4.2,11.4,-5.4,4.2),(-3.4,-.6,4.2,1.9),(3.8,-.6,4.4,2.1),(0,-1,5.4,1.3))): W[ch].add(rock(i+3),['#7f878c','#6f777e','#8d9396'][i%3],M((fx+dx,gy+y,fz+dz),(0,i*1.3,0),(k*1.25,k*1.15,k)),low=(-2,16,.72))
    for s_,wd,z_ in ((0,3.4,1.2),(1,2.0,1.7)): W[ch].add(grid(4,10,lambda u,v:((.5-u)*wd*(1+.35*v)+.3*math.sin(v*6+s_),12.6*(1-v)-1.2*(1-v)*s_,z_+3.4*v**.5-.5*abs(u-.5))),['#cfe4f4','#ffffff'][s_],M((fx,gy-1.2,fz)),glow=('#9fc4ea',.42,'#ffffff',.38),var=0)
    mountains(W,((262,42,120,'#3f6f62','#5f8a80',99),(338,104,132,'#5f76a0','#8a99c0',58)),arc=lambda a:1.0+.25*math.sin(a*2+4.2))
    def wt(u,v): x=-112+u*232; return (x,WATER,-11.5-v**1.35*86.5)
    W['water'].add(grid(76,26,wt),'#3b6f8c',var=0); return meta
if __name__=='__main__':
    out=sys.argv[1]; smp=int(sys.argv[2]) if len(sys.argv)>2 else 16; meta=layout(); cfg=dict(lamp=('#ffb060',150),night=dict(sky=('#6a7cba','#2a4088',1.05),sun=((5,9,-9),'#a4c4ff',2.7,.06)),day=dict(sky=('#ffe9cc','#8ec5f2',1.0),sun=((-9,12,6.5),'#ffecc8',4.2,.03)))
    finish(out,'camp',W,meta,cfg,smp,after=lambda res:mirror(W,res,'water',(0,1.4,6),('#6f8fb8','#1c2f70','#ffeec2','#6fb6ea')))
