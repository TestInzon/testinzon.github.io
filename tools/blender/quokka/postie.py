"""postie.py OUT : the echidna who welcomes people to the village and minds the noticeboard: beak, spines, a postie's cap and a satchel of letters"""
import sys; import os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE]
from kit import *
import body as _b
_b.FILE=lambda n:'merchants/'+n
def body(kind):
    b=Body('echidna',kind); b.hat=0; b.ear=[]; return b
def postie(K):
    b=K.b
    # ---- the beak: bare dark skin, slender, a little upturned
    K.ink('bk','#5c4339','cloth'); K.ink('bk2','#46322b','cloth'); C=np.array([0,.945,.060]); P=spline(C+np.array([[0,-.060,.255],[0,-.062,.33],[0,-.056,.42],[0,-.040,.50],[0,-.026,.555]]),K.n(16,9)); u=np.linspace(0,1,len(P)); r=np.interp(u,[0,.15,.4,.7,.9,1],[.098,.080,.058,.044,.038,.026]); L=len(K.parts)
    K.tube(P,r,'bk',K.n(20,12),stripe=lambda x:'bk'); [p.update(part='hat') for p in K.parts[L:]]
    # ---- the spines
    K.ink('s1','#e9cf9c','petal'); K.ink('s2','#f6e8c6','petal'); K.ink('s3','#7a5539','petal')
    rng=np.random.default_rng(7); W=b.g['W']; tail=(W*np.array([x.startswith('tail') for x in b.bones])[b.g['J']]).sum(1)
    def spine(p,n,L,r,part):
        m=np.eye(4); z=nrm(np.array(n,float)); x=nrm(np.cross(z,[.3,.1,1.])); m[:3,:3]=np.stack([x,z,np.cross(x,z)],1); m[:3,3]=p; k=K.n(6,4)
        (K.lathe([(r*.94,-.014),(r,.46*L),(r*.62,.80*L),(.0014,L)],m,['s1','s2','s3','s3'],5,70) if K.q else K.lathe([(r*.98,-.014),(r*.84,.68*L),(.0014,L)],m,['s1','s2','s3'],4,70)); K.parts[-1]['part']=part
    # evenly over the skin itself, both sides alike: first many points on its triangles, then only those with room round them
    I=np.asarray(b.allF).reshape(-1,3); TP=b.P[I]; TN=np.cross(TP[:,1]-TP[:,0],TP[:,2]-TP[:,0]); area=np.linalg.norm(TN,axis=1); w3=[a_[I].mean(1) for a_ in (b.warm,tail,b.whead)]
    def crowd(gap,keep,L,r,part,lay,m=60000):
        t=rng.choice(len(I),m,p=area/area.sum()); q=rng.random((m,2)); q=np.where((q.sum(1)>1)[:,None],1-q,q); p=TP[t,0]+(TP[t,1]-TP[t,0])*q[:,:1]+(TP[t,2]-TP[t,0])*q[:,1:]; n=TN[t]/np.maximum(area[t],1e-12)[:,None]
        ok=(w3[0][t]<.45)&(w3[1][t]<.5)&((w3[2][t]>.5)==(part=='hat'))&np.array([keep(*x) for x in np.c_[np.abs(p[:,0]),p[:,1:]]]); p,n=p[ok],n[ok]; tree=cKDTree(p); free=np.ones(len(p),bool); made=0
        for i in range(len(p)):
            if not free[i]: continue
            free[tree.query_ball_point(p[i],gap)]=False; e=edge(part,p[i])
            v=nrm(n[i]*(1-lay)+lay*nrm(np.array([p[i][0]*.8,-.42 if part=='hat' else -.16,-1.]))); spine(p[i],v,L*(.55+.45*e)*rng.uniform(.88,1.10),r*(.80+.20*e)*rng.uniform(.92,1.08),part); made+=1
        print(part,made)
    # towards the fur in front and below they grow shorter
    lim=lambda y:np.interp(y,[.17,.24,.34,.50,.62,.72],[-.13,-.085,-.045,-.03,-.055,-.10])      # how far round to the front the coat of spines goes, by height
    def edge(part,p): return min(1,max(0,((lim(p[1])-p[2])/.07 if part=='pack' else (.035-p[2])/.05)))
    crowd((.0285 if K.q else .044),lambda x,y,z:.185<y<.72 and z<lim(y),.150,(.0125 if K.q else .0165),'pack',.58)
    crowd((.0265 if K.q else .040),lambda x,y,z:z<.035 and .70<y<1.115,.130,(.0115 if K.q else .0155),'hat',.60)
    # ---- the postie's cap: blue would be the verse guide's, so red, with a letter on it
    K.ink('cap','#d8443c','cloth'); K.ink('cap2','#fff1d6','cloth'); K.ink('peak','#7c2723','plastic'); gold=K.ink('gold','#e8b13a','gold'); K.ink('env','#fffaf0','paper'); K.ink('envl','#c9a36a','paper')
    f=hat(K,'cap',.118,((0,1),(.28,1.0),(.46,1.10),(.74,1.12),(.92,.90),(1,.58)),band='cap2',bh=(-.006,.034),hem='cap2',y0=.0); L=len(K.parts); n=K.n(18,10); a=np.linspace(-58,58,n+1); w=.080*np.cos(a*D*1.5).clip(0,1)**.7
    Q=[f.on(a,.020,.012+0*a),f.on(a,.022+w*1.25,-.006-.022*np.cos(a*D)),f.on(a,.022+w*1.22,-.018-.022*np.cos(a*D)),f.on(a,.016,-.004+0*a)]; K.add(np.concatenate(Q),grid(4,n+1),'peak',60)
    r_=lambda y,k:float(f.r(np.array([0.]),0.)[0]+.014)*k; A_,B_=[np.array(f.p(np.array([0.]),np.array([r_(y,k)]),y)).reshape(-1)[:3] for y,k in ((.040,1.07),(.086,1.115))]; u_=nrm(B_-A_); z_=nrm(np.cross([1.,0,0],u_)); q=np.eye(4); q[:3,0]=[1,0,0]; q[:3,1]=u_; q[:3,2]=z_; q[:3,3]=(A_+B_)/2+z_*.006; K.box(q,.094,.064,.014,'env',.006); K.tube(ap(q,np.array([[-.044,.028,.009],[0,-.006,.011],[.044,.028,.009]])),.0036,'envl',5); [p.update(part='hat') for p in K.parts[L:]]
    # ---- a satchel of letters at the hip, its strap across the chest
    K.ink('bag','#a8693a','cloth'); K.ink('bag2','#7d4a26','cloth'); K.ink('l1','#fffaf0','paper'); K.ink('l2','#cfe6f7','paper'); K.ink('l3','#ffe2a8','paper'); g=Bo(K); m=g.M(62,-.105,.085,up=4)
    K.box(m,.215,.165,.090,'bag',.022); K.slab(np.array([[-.112,.092],[.112,.092],[.108,.0],[.06,-.030],[-.06,-.030],[-.108,.0]]),m@T(0,0,.050),.014,'bag2',.005); K.ball(m@T(0,-.012,.060)@S(1,1,.6),.013,'gold',8)
    for i,(x,a_,c) in enumerate(((-.055,8,'l1'),(.010,-6,'l2'),(.062,11,'l3'))): e=m@T(x,.098,-.012+.012*i)@R('z',a_); K.box(e,.092,.105,.008,c,.004); K.tube(ap(e,np.array([[-.042,.046,.006],[0,.012,.007],[.042,.046,.006]])),.0026,'envl',4)
    S_=laid(K,[g.on(62,.020,.0),g.on(38,.02,.07),g.on(8,.02,.135),g.on(-24,.02,.175),g.on(-55,.02,.215)],.010,60); K.tube(S_,.024,'bag2',K.n(8,5),flat=.40,up=nrm(np.gradient(S_,axis=0)*0+np.array([[math.sin(x*D),.25,math.cos(x*D)] for x in np.linspace(62,-55,len(S_))])))
    kerchief(K,'cap2',L=.100,w=.100)
from out import write
o=sys.argv[1]
for q,end in ((1,''),(0,'-lite')):
    b=body('lite' if end else 'full'); K=Kit(b,q); K.bone='skin'; K.name='postie'; postie(K); bind(K); write(K,f'{o}/postie{end}',dict(coat=(1.,1.,1.),ears=0)); print(end,sum(len(p['F']) for p in K.parts))
