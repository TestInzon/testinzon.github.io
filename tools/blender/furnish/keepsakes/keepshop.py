"""python keepshop.py <place>... [spp]   the keepsakes for the garage: the shapes of keepsakes.py and real_bits.py on the little table, as light as a
phone can carry, with their light painted in: out/keep<place>.thing, .thing.gz and .webp. The name on the plate isn't here: furnish3d.js writes it, in
the player's own language. FACES=n for another weight."""
import sys,os; sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
import light,bpy,bmesh,kit,shop as S,make as M,bake as B,garage_bits as g,keepsakes as K,real_bits
from kit import *; from mathutils.bvhtree import BVHTree
SIZE=.34; FACES={'mountain':12000,'village':6500,'circuit':6500,'train':6500,'blossom':6500,'beach':5500,'harvest':6000,'lodge':6000,'library':5500,'bridge':6000,'city':5000,'camp':5500,'study':4500,'outback':4500,'lake':4500}
LAMP=dict(camp=((0,.75,.2),26,'#ffab4a'),lake=((-.2,.75,.45),16,'#ffc46a'))
K.words=(lambda w:lambda s,size,m,M=None,bend=0,**k:0 if bend else w(s,size,m,M,bend=bend,**k))(K.words)      # no letters on the plate
NOWP=['']; real_bits.TREES[:]=[165,1.28]
K.fade=real_bits.fade=(lambda f:lambda stops,lo,hi,*a,**k:f(stops,*[.68+(v+K.TOP)*SIZE-K.TOP for v in (lo,hi)],*a,**k))(K.fade)      # a colour by height: here everything stands on the table, and smaller
def moving(name,pivot):
    v=(S.T(*[S.SPOT['table'][0],(0,S.SPOT['table'][1],0),1]).inverted() @ XF[0]) @ Vector(pivot); g.PIVOT[('keep'+NOWP[0],name)]=[round(v.x,4),round(v.y-.68,4),round(v.z,4)]; kit.group('x-keep'+NOWP[0]+'-'+name)
def still(): kit.group('x-keep'+NOWP[0])
real_bits.moving,real_bits.still=moving,still
def piece(p):
    fn=[x for x in K.SET if x[0]==p][0]
    def go():
        NOWP[0]=p
        g.side_table(); X=XF[0]; XF[0]=X @ T((0,.68,0),(0,0,0),SIZE); K.onto(fn[4],'The village square'); XF[0]=X
        kit.group('x-keep'+p)
    return go
def light_sight(o):
    """what nobody can see goes, shapes face outwards, each face once: furnish3d.js shows both sides of a keepsake"""
    if not o.name.startswith('x-keep'): return sight(o)
    p,*bit=o.name[6:].split('-'); n=900 if bit else int(os.environ.get('FACES',FACES[p])); light.TINY=.0045 if p=='mountain' else .0032; light.K=1.25 if p=='mountain' else 1; light.thin(o,n*4); hide(o); light.thin(o,n); light.round_(o); os.environ.get("STAT") and (light.stat(o),sys.exit())
def hide(o):
    bm=bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); mw=o.matrix_world; inv=mw.inverted(); E=[inv@e for e in S.eyes()]; c=sum(E,Vector())/len(E); done=set(); flip=[]
    isles=[]
    for f in bm.faces:      # each bit, and which of its faces look the same way as its first
        if f.index in done: continue
        isl=[f]; same={f.index:1}; done.add(f.index); op=0
        for g_ in isl:
            for l in g_.loops:
                k=l.link_loop_radial_next; far=len(l.edge.link_faces)!=2; op+=far
                if not far and k.face.index not in done: done.add(k.face.index); same[k.face.index]=same[g_.index]*(1 if k.vert!=l.vert else -1); isl.append(k.face)
        isles.append((isl,same,op))
    votes={}; Tr=BVHTree.FromBMesh(bm,epsilon=0); gone=[]; turn=[]
    for f in bm.faces:
        V=[v.co for v in f.verts]; mid=f.calc_center_median(); P=[mid]+[mid.lerp(v,.86) for v in V]+[mid.lerp((a+b)/2,.9) for a,b in zip(V,V[1:]+V[:1])]; L=max((v-mid).length for v in V)
        if L>.04: k=min(10,int(L/.02)); P+=[mid.lerp(V[0].lerp(V[1].lerp(V[2],j/k),i/k),.96) for i in range(1,k+1) for j in range(k+1)]
        see=[0,0]; weak=[0,0]
        for e in E:
            c_=f.normal.dot((e-mid).normalized()); k=0 if c_>0 else 1
            for p in P:
                d=e-p; n=d.length; d/=n
                if Tr.ray_cast(p+d*.0005,d,n)[0] is None:      # from the face towards the eye: free all the way?
                    if abs(c_)>.18: see[k]+=1
                    else: weak[k]+=1
                    break
            if abs(see[0]-see[1])>5: break
        if not sum(see)+sum(weak): gone.append(f)
        votes[f.index]=(see[0]-see[1]+.01*(weak[0]-weak[1]))*f.calc_area()**.5
    for isl,same,op in isles:      # a closed bit outwards, an open one towards whoever looks
        m_=sum((g_.calc_center_median() for g_ in isl),Vector())/len(isl); v=sum(votes.get(g_.index,0)*same[g_.index] for g_ in isl) if op else sum(same[g_.index]*g_.normal.dot(g_.calc_center_median()-m_)*g_.calc_area() for g_ in isl); turn+=[g_ for g_ in isl if (v>=0)!=(same[g_.index]>0)]
    n=len(bm.faces); bmesh.ops.reverse_faces(bm,faces=turn); bmesh.ops.delete(bm,geom=gone,context='FACES'); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); bm.to_mesh(o.data); print('  seen %d of %d, turned %d'%(len(bm.faces),n,len(turn))); bm.free()
sight=S.sight
S.sight=light_sight
# white things stay soft: a little less light in the paint
LESS=dict(mountain=.74,lodge=.84,library=.86,lake=.84,train=.95,camp=.95); NOW=['']; B.tone=(lambda t:lambda a:t(a*LESS.get(NOW[0],.93)))(B.tone)
PX=int(os.environ.get('PX','768'))
for x in K.SET: S.THINGS['keep'+x[0]]=('table',piece(x[0]),1,PX)
if __name__=='__main__':
    a=sys.argv[1:]; spp=int(a.pop()) if a[-1].isdigit() else 24
    for n in a: NOW[0]=n; S.run('keep'+n,spp)
