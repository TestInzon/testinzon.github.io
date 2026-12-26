"""temple.py: the hall at the top, seen from outside. Our own building, no real one: white stone, golden ribs, blue domes. Its floor is y = 0."""
from stone import *
from carkit import _box,_ball,_cyl,_ring,_tube
from grow import stage
EXPO=.80
W='#ece6da'; S1='#d9ccb4'; S2='#e6dcc8'; G='#e9b23c'; G2='#ffd978'; B='#3d82bd'; B2='#2c659b'; WOOD='#8a4f27'
def window(x,y,z,w,h,ry=0,g='#ffe9b0',d=.22): # light behind, a golden frame, bars
    M=T((x,y,z),(0,ry,0)); put(prism(arch(w,h),.04,M @ T((0,0,-d))),g,'glow'); put(_tube(move(rim(w+.10,h+.05),M @ T((0,0,.02))),.075,8),G,'gold'); tube(G,move([(0,0,-d+.09),(0,h-.03,-d+.09)],M),.032,seg=5); 
    for q in (.30,.60): tube(G,move([(-w/2,h*q,-d+.09),(w/2,h*q,-d+.09)],M),.028,seg=5)
    box(S1,w+.5,.16,.34,M @ Vector((0,-.10,.06)),.03,(0,ry,0))
def dome(x,y,z,r,k=1.15,seg=28,ribs=12): # blue tiles, golden ribs, a golden ball and spike
    n=9; lathe(B,[(r*math.cos(i/n*HP*.97),r*k*math.sin(i/n*HP*.97)) for i in range(n+1)],(x,y,z),'tile',seg)
    for i in range(ribs): a=i/ribs*2*PI; tube(G,[(x+(r+.015)*math.cos(t)*math.cos(a),y+(r+.015)*k*math.sin(t),z+(r+.015)*math.cos(t)*math.sin(a)) for t in [j/8*HP*.95 for j in range(9)]],.032*max(1,r),seg=5)
    ring(G,r*1.03,.09*max(.8,r*.7),(x,y+.02,z),(HP,0,0),u=seg); t=y+r*k; lathe(G,[(r*.20,-.05),(r*.22,.10),(r*.12,.2),(r*.10,.34),(r*.16,.44),(r*.05,.56)],(x,t,z),'gold',14); ball(G2,r*.13+.04,(x,t+.68,z)); tube(G,[(x,t+.6,z),(x,t+1.7,z)],.03,seg=6); ball(G2,.075,(x,t+1.72,z),u=10,v=8)
def tower(x,z,r=1.15,h=10.2):
    lathe(S1,[(r+.32,-.2),(r+.32,.55),(r+.20,.68),(r+.05,.75)],(x,0,z),seg=24); lathe(W,[(r,.7),(r*.985,h*.35),(r*.96,h*.7),(r*.94,h)],(x,0,z),seg=32)
    for y in (3.0,6.2,h-.1): ring(G,r*(1.03-.006*y),.085,(x,y,z),(HP,0,0),u=32)
    lathe(S2,[(r*.96,h-.3),(r*1.18,h),(r*1.22,h+.18),(r*1.0,h+.25)],(x,0,z),seg=32) # the bell room, open all round
    for i in range(8): a=i/8*2*PI+PI/8; cyl(W,.13,.12,1.7,(x+math.cos(a)*r*.86,h+1.05,z+math.sin(a)*r*.86),seg=12); ring(G,.14,.04,(x+math.cos(a)*r*.86,h+1.72,z+math.sin(a)*r*.86),(HP,0,0),u=12,v=5)
    cyl('#ffe9b0',r*.55,r*.55,1.6,(x,h+1.05,z),stuff='glow',seg=20); lathe(S2,[(r*.92,0),(r*1.10,.12),(r*1.08,.28),(r*1.02,.36)],(x,h+1.88,z),seg=32); dome(x,h+2.2,z,r*1.0,1.25,24,8)
    for y,q in ((1.6,1.7),(4.0,1.6),(7.0,2.1)): window(x,y,z+r*.985,.5,q,0,d=.10)
def build():
    # broad steps up to the doors
    for i in range(5): box([S1,S2][i%2],19.2-i*.9,.26,13.4-i*.75,(0,.0+i*.2-.10,.55-i*.10),.06)
    y=.82; f=4.5; w,d=8.8,9.4; wall=5.4; k=.98; R=w/2 # nave: half round roof
    n=28; gable=[(-R,0),(-R,wall)]+[(-math.cos(i/n*PI)*R,wall+math.sin(i/n*PI)*R*k) for i in range(1,n)]+[(R,wall),(R,0)]
    front=prism(gable,.7,T((0,y,f-.7))); ry=wall+1.98; hole=[_cyl(1.62,1.62,2,T((0,y+ry,f),(HP,0,0)),40),prism(arch(2.7,4.0),2,T((0,y-.01,f-1)))]
    put(cut(front,hole),W,'stone',fine=.46)
    side=join([_box(.6,wall,d,.02,T((s*(R-.3),y+wall/2,f-.7-d/2))) for s in (1,-1)]); put(side,W,'stone',fine=1.3); put(prism(gable,.4,T((0,y,f-.7-d))),W,'stone',fine=2.)
    bm=bmesh.new(); m=10; V=[[bm.verts.new((-math.cos(i/n*PI)*(R+.10),y+wall+math.sin(i/n*PI)*(R+.10)*k,f-.65-d*j/m)) for i in range(n+1)] for j in range(m+1)] # the roof
    for a,b in zip(V,V[1:]):
        for i in range(n): bm.faces.new((a[i],a[i+1],b[i+1],b[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); o=obj(bm,T()); 
    if sum(p.normal.z for p in o.data.polygons)<0: o.data.flip_normals()
    put(o,B,'tile',fine=.6)
    arc=lambda r,z,h=0:[(-math.cos(i/36*PI)*r,y+wall+h+math.sin(i/36*PI)*r*k,z) for i in range(37)]
    for j in range(6): tube(G,arc(R+.12,f-1.2-j*1.72),.075,seg=6)
    tube(G,arc(R+.06,f+.02),.20,seg=10); tube(G2,arc(R-.42,f+.02),.07,seg=8); tube(G,arc(R+.10,f-.72),.12,seg=8)
    for i in range(1,18): a=i/18*PI; ball(G2,.10,(-math.cos(a)*(R-.20),y+wall+math.sin(a)*(R-.20)*k,f+.05),u=10,v=7)
    for i in (3,6,9,12,15): a=i/18*PI; tube(G,[(-math.cos(a)*(R+.12),y+wall+math.sin(a)*(R+.12)*k,f-.7),(-math.cos(a)*(R+.12),y+wall+math.sin(a)*(R+.12)*k,f-d-.5)],.05,seg=5)
    # the round window: twelve petals of light
    put(_cyl(1.60,1.60,.05,T((0,y+ry,f-.34),(HP,0,0)),40),'#ffe7a6','glow'); ring(G,1.64,.19,(0,y+ry,f+.03),u=56,v=12); ring(G2,1.32,.06,(0,y+ry,f-.20),u=48,v=6); ring(G,.42,.10,(0,y+ry,f-.18),u=24)
    for i in range(12): a=i/12*2*PI; tube(G,[(math.cos(a)*.45,y+ry+math.sin(a)*.45,f-.20),(math.cos(a)*1.32,y+ry+math.sin(a)*1.32,f-.20)],.045,seg=6); b=a+PI/12; ring(G,.26,.045,(math.cos(b)*1.08,y+ry+math.sin(b)*1.08,f-.20),u=16,v=5)
    ball(G2,(.26,.26,.10),(0,y+ry,f-.14))
    for i in range(24): a=i/24*2*PI; ball(G2,.065,(math.cos(a)*1.94,y+ry+math.sin(a)*1.94,f+.03),u=8,v=6)
    # the doors: three arches, one inside the other
    for q,(ww,h,r,z) in enumerate(((3.7,4.55,.20,.10),(3.25,4.30,.15,.02),(2.85,4.10,.12,-.10))): put(_tube(move(rim(ww,h,24),T((0,y,f+z))),r,10),[W,G,S2][q],['stone','gold','stone'][q],fine=.9)
    put(prism(arch(2.62,3.95),.05,T((0,y,f-.62))),'#fff2c9','glow')
    # a cornice, and columns before the front
    box(S2,w+.5,.26,.5,(0,y+wall-.05,f+.05),.07); box(G,w+.55,.11,.56,(0,y+wall+.13,f+.06),.03,stuff='gold')
    for x in (-3.9,-2.35,2.35,3.9): column(x,y-.02,f+.42,wall-.12,.27)
    for x in (-3.12,3.12): window(x,y+1.0,f+.02,.86,2.9); ring(G,.36,.07,(x,y+4.6,f+.04),u=24); put(_cyl(.33,.33,.03,T((x,y+4.6,f+.02),(HP,0,0)),24),'#ffe9b0','glow')
    # the two aisles beside the nave, with buttresses
    for s in (1,-1):
        X=s*(R+1.35); a=_box(2.7,3.9,d-.9,.05,T((X,y+1.95,f-1.35-(d-.9)/2))); put(a,W,'stone',fine=1.3); box(S2,2.95,.22,d-.6,(X,y+3.95,f-1.35-(d-.9)/2),.06); box(G,3.0,.09,d-.55,(X,y+4.1,f-1.35-(d-.9)/2),.03,stuff='gold')
        rf=prism([(0,0),(0,1.25),(2.75,0)] if s>0 else [(0,0),(-2.75,0),(0,1.25)],d-.75,T((s*R,y+4.1,f-1.30-(d-.9)-.05))); put(rf,B,'tile',fine=.7)
        for j in range(4): zz=f-2.5-j*2.0; window(s*(R+2.72),y+.95,zz,.95,2.35,s*HP); box(S2,.5,4.3,.42,(s*(R+2.85),y+2.0,zz+1.0),.06); ball(G,.17,(s*(R+2.85),y+4.38,zz+1.0))
        window(X+s*.15,y+.95,f-1.33,1.0,2.4)
        tower(s*(R+2.05),f-.35)
    # a dome over the crossing, behind
    lathe(W,[(2.3,0),(2.3,1.5),(2.42,1.55),(2.42,1.8)],(0,y+wall+R*k-.75,f-6.6),seg=40,fine=.5); ring(G,2.42,.12,(0,y+wall+R*k+.98,f-6.6),(HP,0,0),u=40)
    for i in range(12): a=i/12*2*PI+.13; X,Z=math.cos(a)*2.33,f-6.6+math.sin(a)*2.33; put(prism(arch(.5,1.1),.04,T((X,y+wall+R*k-.42,Z),(0,HP-a,0))),'#ffe9b0','glow'); put(_tube(move(rim(.56,1.13),T((X,y+wall+R*k-.42,Z),(0,HP-a,0)) @ T((0,0,.04))),.045,6),G,'gold')
    dome(0,y+wall+R*k+1.02,f-6.6,2.32,1.12,40,12)
    # the doors themselves, each turning on its edge (its own group, standing at x = 0)
    for s,g in ((1,'right'),(-1,'left')):
        P=[(0,0),(1.28,0),(1.28,2.56)]+[(1.28*math.cos(t),2.56+1.28*math.sin(t)) for t in [i/10*HP for i in range(1,11)]]; P=[(1.28-x,q) if s>0 else (x-1.28,q) for x,q in P]; P=P if s<0 else P[::-1]
        sh=[(-1.28 if s>0 else 0,0)]; 
        pts=[(math.cos(i/10*HP)*1.28,2.56+math.sin(i/10*HP)*1.28) for i in range(11)]; L=[(0,0),(1.28,0)]+pts; L=[((q-1.28) if s>0 else (1.28-q),v) for q,v in L]; L=L if s>0 else L[::-1] # hinge at 0, the leaf towards the middle
        put(prism(L,.14,T((0,0,-.07)),.02),WOOD,'wood',grp=g,fine=.7)
        for q in (.45,1.35,2.25): box(G,1.15,.13,.20,(-s*.62,q,0),.03,stuff='gold',grp=g)
        for q in (.9,1.8): 
            for x in (.36,.88): box('#a5642f',.40,.62,.19,(-s*x,q,0),.05,stuff='wood',grp=g)
        ball(G2,.10,(-s*1.10,1.55,.14),grp=g); ring(G,.13,.03,(-s*1.10,1.42,.16),grp=g,u=16,v=6); tube(G,[(-s*x,2.7+v,.09) for x,v in ((.2,.0),(.45,.3),(.75,.45),(1.15,.55))],.04,sub=4,grp=g)
def spring(): # a round pool before the steps, open towards the river
    z=11.9; A=.13*2*PI; pts=[(math.sin(a)*2.55,.20,z+math.cos(a)*2.55) for a in np.linspace(A,2*PI-A,40)]; tube(W,pts,.30,'stone',12,fine=.8); tube(G,[(x,.47,q) for x,_,q in pts],.06,seg=6)
    for s in (1,-1): x,q=s*math.sin(A)*2.55,z+math.cos(A)*2.55; lathe(S2,[(.52,-.1),(.52,.12),(.40,.20),(.38,.62),(.50,.70),(.50,.80)],(x,0,q),seg=24); ball(G,.40,(x,1.16,q),u=22,v=16)
if __name__=='__main__':
    q=sys.argv[1]; S=stage(16,.80,4.0); build(); spring(); print('parts',len(PARTS))
    bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=1,y_segments=1,size=16); g=obj(bm,None,'snow'); g.data.materials.append(material('#eef5f0','cloth'))
    slim(.62 if q!='lite' else .34); ready(1.5 if q!='lite' else 3.,1. if q!='lite' else 1.9); print('triangles',sum(len(o.data.polygons) for o in PARTS))
    # the doors stand in place while light falls on them
    for o in PARTS:
        if o['grp'] in('left','right'): o.location=(1.30 if o['grp']=='right' else -1.30,-(4.5-.42),.82)
    if q=='look': look('out/temple.png',(-9,4.5,24),(0,5.6,0),34); look('out/temple2.png',(3.5,3.2,13.5),(0,4.4,4),30)
    else:
        light(int(q) if q!='lite' else 96)
        for o in PARTS: o.location=(0,0,0)
        write('game/temple'+('-lite' if q=='lite' else ''),EXPO)
