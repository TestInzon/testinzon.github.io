"""life.py: the tree of life's trunk, boughs and roots; its leaves and its twelve fruits are made in the game (mountain-top.js), from the same balls."""
from stone import *
from carkit import _box,_ball,_tube
from grow import stage
BALLS=[(0,5.5,-.5,2.2),(-2.2,4.7,-.3,1.65),(2.3,4.7,-.3,1.65),(-1.2,6.5,-.4,1.5),(1.3,6.45,-.4,1.5),(0,7.3,-.6,1.25),(-3.4,4.35,-.4,1.1),(3.5,4.4,-.4,1.1),(-1.6,3.95,.3,1.05),(1.7,3.95,.3,1.05),(0,4.4,.6,1.25),(-2.7,5.7,-.5,1.1),(2.8,5.7,-.5,1.1),(0,5.9,.7,1.2),(-1.9,5.4,.6,1.0),(1.95,5.35,.6,1.0)]
BARK='#9a7450'
def limb(pts,r0,r1,seg=18,ridge=.10,tw=2.2,**k):
    P=np.array(pts,float); n=len(P); Q=[]
    for i in range(n-1):
        a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(n-1,i+2)]
        for t in np.arange(0,1,.2): Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    Q.append(P[-1]); Q=np.array(Q); bm=bmesh.new(); V=[]
    for i,q in enumerate(Q):
        t=i/(len(Q)-1); d=Q[min(i+1,len(Q)-1)]-Q[max(i-1,0)]; d/=np.linalg.norm(d); s=np.cross(d,[0,0,1.] if abs(d[2])<.8 else [1.,0,0]); s/=np.linalg.norm(s); w=np.cross(s,d); r=r0+(r1-r0)*t**.8
        V.append([bm.verts.new(q+(s*math.cos(a)+w*math.sin(a))*r*(1+ridge*math.sin(a*5+t*tw*3)+ridge*.6*math.sin(a*9-t*4)+.05*math.sin(t*19+a*2))) for a in [2*PI*j/seg for j in range(seg)]])
    for a,b in zip(V,V[1:]):
        for j in range(seg): bm.faces.new((a[j],b[j],b[(j+1)%seg],a[(j+1)%seg]))
    bm.faces.new(V[-1]); bm.faces.new(V[0]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return obj(bm,T())
def build():
    L=[limb([(0,-.4,0),(.22,1.0,.1),(-.10,2.2,0),(.08,3.7,0),(0,5.0,-.2)],.80,.26,28,.11)]
    for p,a,b in [([(.05,1.7,0),(.9,2.7,.15),(2.2,3.7,0),(3.2,4.5,-.2)],.36,.09),([(0,1.9,0),(-1.0,2.8,.15),(-2.3,3.8,0),(-3.2,4.5,-.2)],.36,.09),([(0,2.5,0),(.4,3.4,.7),(.9,4.3,.6)],.26,.09),([(0,2.7,0),(-.4,3.6,.5),(-1.1,4.8,.3)],.26,.09),([(0,2.6,0),(.2,3.6,-.7),(.6,5.0,-.9)],.26,.09)]: L.append(limb(p,a,b,14,.07))
    for i in range(8): a=i/8*2*PI+.25; r=.55+.5*(i%3)/2; L.append(limb([(math.cos(a)*.25,.85,math.sin(a)*.25),(math.cos(a)*.75,.30,math.sin(a)*.75),(math.cos(a+.15)*(1.3+r*.4),-.02,math.sin(a+.15)*(1.3+r*.4)),(math.cos(a+.3)*(1.8+r),-.35,math.sin(a+.3)*(1.8+r))],.30,.07,12,.08))
    o=join(L); mods(o,('REMESH',dict(mode='VOXEL',voxel_size=.05)),('SMOOTH',dict(factor=.5,iterations=3)),('DECIMATE',dict(ratio=.115,use_collapse_triangulate=True))); put(o,BARK,'wood'); print('trunk',len(o.data.polygons))
if __name__=='__main__':
    q=sys.argv[1]; S=stage(16,.95,4.2); build(); shade=[_ball(T((x,y,z),(0,0,0),(r*.86,r*.74,r*.86)),14,10) for x,y,z,r in BALLS[:13]]
    bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=1,y_segments=1,size=9); g=obj(bm,None,'snow'); g.data.materials.append(material('#dfe9e3','cloth'))
    for s in shade: s.data.materials.append(material('#e8f2ea','cloth'))
    ready(.6)
    if q=='look': look('out/life.png',(3,3.2,12),(0,3.6,0),34)
    else: light(int(q)); write('game/life',.95)
