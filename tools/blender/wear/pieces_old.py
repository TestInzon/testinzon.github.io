"""pieces_old.py : some of the first twenty, whose 3D model is drawn by characters3d-more.js, once more for the small pictures alone, in the
same shape: a tile in the wardrobe shows what somebody gets. out.py makes no files for these."""
from pieces import *
@piece('magpie-paperhat','head')
def paperhat(K):
    """a sheet folded to a hat: a turned up brim, and a peak folded to a point"""
    K.crest=0; K.ink('paper','#a9cfe4','paper',True); K.ink('paper2','#c3e0ef','paper',True); K.ink('paper3','#86b4cd','paper',True); d=crown(K,0,.115)-1.929; m=T(.01,1.800+d,.140)@R('x',-6)@R('z',-5)@S(.94,1,1.06); W,Z=.355,.275
    n=56; t=np.arange(n)*2*np.pi/n; s,q=np.sin(t),np.cos(t); ring=lambda h,k,o=0.:np.c_[np.sign(s)*np.abs(s)**.92*(W*k+o),np.full(n,h),np.sign(q)*np.abs(q)**.92*(Z*k+o)*(1-.30*np.abs(s)**3)]
    side_=np.where((np.arange(n)<14)|(np.arange(n)>=42),np.where(np.arange(n)%28<14,'paper','paper2'),'paper3').astype(object)
    def wall(A,B,ink): V=ap(m,np.r_[A,B]); F=np.array([[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)]); K.add(V,F,ink if not isinstance(ink,str) else ink,8)
    lo,hi,inn=ring(-.045,1,.012),ring(.125,.985,.030),ring(.125,.985,.010); wall(lo,hi,side_); wall(hi,inn,'paper2'); wall(ring(-.045,1,-.012),lo,'paper3')
    ridge=np.c_[inn[:,0]*.5,np.full(n,.315),inn[:,2]*.46]; wall(inn-[0,.03,0],ridge,side_); top=np.tile([[0,.50,0]],(n,1)); V=ap(m,np.r_[ridge,top[:1]]); K.add(V,np.array([[i,(i+1)%n,n,n] for i in range(n)]),side_,8)
    for A,B in (((0,.118,Z+.036),(0,-.045,Z+.018)),((0,.13,Z*.98),(0,.49,.012))): K.tube(ap(m,np.array([A,B],float)),.0035,'paper3',4)
