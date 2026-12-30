"""outfit.py OUT : what the emu coach wears (emu.py): a headband under the mop, a towel round the neck, a whistle on a cord, sweatbands at one stub and one ankle"""
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.realpath(__file__)),'..','quokka'))
from kit import *
import body as _b
_b.FILE=lambda n:'merchants/'+n
def coach(K):
    b=K.b; g=b.g; n=list(b.bones); q=K.q
    K.ink('hb','#ffcf3a','knit'); K.ink('hb2','#f4574a','knit'); K.ink('tw','#fffaf0','knit'); K.ink('tw2','#22b3b8','knit'); K.ink('cord','#f4574a','cloth'); K.ink('wh','#f4574a','plastic'); K.ink('wh2','#b93a30','plastic'); K.ink('sil','#dfe5ea','silver')
    hang=lambda p,bone,w=1.: p.update(J=np.tile([n.index(bone),0,0,0],(len(p['V']),1)),W=np.tile([1.,0,0,0],(len(p['V']),1)))
    # ---- the headband: broad, soft, a little higher behind, with a stripe
    f=b.frame('head',[0,1.72,.19],-.10); m=K.n(64,30); u=np.linspace(0,360,m,endpoint=False); mid=lambda a:.182-.006*np.cos(a*D); L=len(K.parts)
    for lo,hi,o,ink in ((-.034,.034,.0,'hb'),(-.011,.011,.0045,'hb2')):
        rows=[(lo,.002),(lo*1.02,.016+o),(lo*.55,.022+o),(hi*.55,.022+o),(hi*1.02,.016+o),(hi,.002)]; K.add(np.concatenate([f.on(u,x,mid(u)+y) for y,x in rows]),grid(len(rows),m,True),ink,80)
    [hang(p,'head') for p in K.parts[L:]]
    # ---- the towel: over the nape, both ends down the chest
    Nk=b.frame('neck',[0,1.13,.225],.12); Bd=b.frame('body',[0,.90,-.02],.0); L=len(K.parts)
    def down(y,x=.158):      # on the chest, always as far from the middle: the ends hang straight
        lo_,hi_=2.,70.
        for _ in range(22): m_=(lo_+hi_)/2; lo_,hi_=(m_,hi_) if Bd.on(m_,.060,y)[0]<x else (lo_,m_)
        return Bd.on(lo_,.060,y)
    h_=[down(y) for y in (-.150,-.100,-.050,0.,.050,.100)]+[Nk.on(a,o_,y) for a,o_,y in ((66,.028,.002),(92,.032,.018),(125,.036,.038),(155,.038,.047),(180,.038,.049))]
    from scipy.ndimage import gaussian_filter1d as soft
    P=spline(np.array(h_+[p*[-1,1,1] for p in h_[-2::-1]]),K.n(73,37)); P=(P+P[::-1]*[-1,1,1])/2; P=np.where(np.minimum(np.arange(len(P)),np.arange(len(P))[::-1])[:,None]<4,P,soft(P,K.n(2.2,1.1) if 0 else (2.2 if q else 1.1),axis=0,mode='nearest')); mdl=np.array([0,1.02,.0]); out=P-np.array([0,1,0])*0-np.array([0.,0.,.18]); out[:,1]=0; low=sm(1.10,1.0,P[:,1]); up=nrm((nrm(out)+[0,.75,0])*(1-low[:,None])+np.array([0,.12,1.])*low[:,None]+nrm(P*[1,0,1])*[1.1,0,0]*low[:,None]); up=nrm(soft(up,3. if q else 1.5,axis=0,mode='nearest')); T_=nrm(np.gradient(P,axis=0)); S_=nrm(np.cross(up,T_)); hz=nrm(np.stack([up[:,2],0*up[:,0],-up[:,0]],1)); hz=hz*np.sign((hz*S_).sum(1))[:,None]; S_=nrm(S_*(1-low[:,None])+hz*low[:,None]); up=nrm(np.cross(T_,S_)); w=.064+0*P[:,0]; th=.013; ring=[(-1,0),(-.92,.8),(-.4,1.),(.4,1.),(.92,.8),(1,0),(.92,-.8),(0,-1.),(-.92,-.8)]; V=np.concatenate([P[i]+np.array([S_[i]*a*w[i]+up[i]*(c*th+.004*math.cos(a*1.6)) for a,c in ring]) for i in range(len(P))]); k=len(ring); t=np.linspace(0,1,len(P)); F=grid(len(P),k,True); fi=np.repeat(np.array(['tw2' if .055<min(x,1-x)<.095 or .125<min(x,1-x)<.145 else 'tw' for x in (t[:-1]+t[1:])/2],object),k)
    e0=np.arange(k); caps=np.array([(0,i,i+1,i+1) for i in range(1,k-1)]); F=np.r_[F,caps[:,::-1],caps+(len(P)-1)*k]; fi=np.r_[fi,np.full(2*len(caps),'tw',object)]; K.add(V,F,fi,75)
    towel=K.parts[L:]
    # ---- the whistle on its cord, over the towel
    L2=len(K.parts); i_=np.linspace(.20,.80,9)*(len(P)-1); on=lambda i:P[int(round(i))]+up[int(round(i))]*.027; C=spline(np.array([Bd.on(6,.050,-.045),Bd.on(13,.070,.0)]+[on(i) for i in i_]+[Bd.on(-13,.070,.0),Bd.on(-6,.050,-.045)]),K.n(57,27)); C=(C+C[::-1]*[-1,1,1])/2; K.tube(C,.0085,'cord',K.n(7,4)); lo=(C[0]+C[-1])/2; M=T(*(lo+[0,-.052,.026]))@R('x',-6)@T(-.030,0,0)
    pr=np.array([(math.cos(a)*.044,math.sin(a)*.044) for a in np.linspace(100*D,360*D,K.n(16,9))]+[(.044,.020),(.120,.026),(.120,.054),(.0,.056)]); pr=pr[:, :]; K.slab(pr @ np.array([[1,0],[0,1]]),M,.052,'wh',.008); K.lathe([(.001,-.029),(.026,-.029),(.026,.029),(.001,.029)],M@R('x',90),'wh2',K.n(16,9)); K.box(M@T(.036,.052,0),.034,.012,.040,'wh2',.003); ringof(K,M@T(.030,.066,0),.014,.0045,'sil',K.n(14,8),5)
    # ---- sweatbands
    def band(bone,at,ax,r,h,flat=None):
        z=nrm(np.array(ax,float)); x=nrm(np.cross([.1,.2,1.],z)); m_=np.eye(4); m_[:3,:3]=np.stack([x,z,np.cross(x,z)],1); m_[:3,3]=at
        if flat: z=nrm(np.array(ax,float)); x=np.array([1.,.30,0]); x=nrm(x-z*(x@z)); m_[:3,:3]=np.stack([x*flat,z,np.cross(x,z)],1)
        K.lathe([(r*.9,-h),(r*1.02,-h*.96),(r*1.08,-h*.5),(r*1.08,-h*.3),(r*1.09,-h*.28),(r*1.09,h*.28),(r*1.08,h*.3),(r*1.08,h*.5),(r*1.02,h*.96),(r*.9,h)],m_,['hb','hb','hb','hb','hb2','hb','hb','hb','hb'],22,80); hang(K.parts[-1],bone)
    A=[np.array(b.rest[k]) for k in ('foreL','handL')]; an=nrm(np.array([1.,.30,0])); at=A[0]*.35+A[1]*.65; band('foreL',at-an*(.75/1.75)*((at-A[0])@an),A[1]-A[0],.108,.028,.62); band('footR',[-.169,.150,-.020],[0,1,.10],.052,.028)
    # what lies on the chest follows the chest and the foot of the neck, never a wing or a feather
    y=lambda V:sm(1.06,1.16,V[:,1])*.75
    for p in K.parts[L:L2]+K.parts[L2:L2+1]: k_=y(p['V']); p['J']=np.tile([n.index('chest'),n.index('neck'),0,0],(len(k_),1)); p['W']=np.c_[1-k_,k_,0*k_,0*k_]
    for p in K.parts[L2+1:]:
        if 'J' not in p: hang(p,'chest')
if __name__=='__main__':
    from out import write
    for q,end in ((1,''),(0,'-lite')):
        b=Body('emu','lite' if end else 'full'); b.g['P']; K=Kit(b,q); K.bone='skin'; K.name='coach'; coach(K); write(K,f'{sys.argv[1]}/coach{end}',dict(coat=(1.,1.,1.),ears=0))
