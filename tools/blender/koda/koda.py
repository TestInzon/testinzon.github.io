"""koda.py ROOT OUT [drop] : Koda's bare head lower and rounder, in one even grey. The dome above the brows comes down and in; face, eyes, ears (as one piece each), neck and the order of the points stay.
The shade the hat used to leave on the fur (a ring at its brim, a darker dome) is taken out of the picture, and out of every other colour by the same measure."""
import sys,json,struct,gzip,re,os,numpy as np
from PIL import Image
from scipy.spatial import cKDTree
R,O=sys.argv[1:3]; DROP=float(sys.argv[3]) if len(sys.argv)>3 else .14; Y0=1.44; TOP=1.955; H1=TOP-DROP
os.makedirs(O+'/skin',exist_ok=True); sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def rd(n):
    b=open(f'{R}/characters3d/{n}.glb','rb').read(); L=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+L]); o=28+L; pr=g['meshes'][0]['primitives'][0]
    def acc(i):
        a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; T={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5126:'<f4'}[a['componentType']]; w={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]; st=(v.get('byteStride') or w*np.dtype(T).itemsize)//np.dtype(T).itemsize; return np.frombuffer(b,T,a['count']*st,o+v['byteOffset']).reshape(-1,st).copy(),o+v['byteOffset']
    A=pr['attributes']; Pq,po=acc(A['POSITION']); Nq,no=acc(A['NORMAL']); U=acc(A['TEXCOORD_0'])[0][:,:2]; U=U/65535. if U.dtype==np.uint16 else U.astype(float); I=acc(pr['indices'])[0].reshape(-1,3).astype(int); J=acc(A['JOINTS_0'])[0]; W=acc(A['WEIGHTS_0'])[0]/255.; nm=[g['nodes'][q]['name'] for q in g['skins'][0]['joints']]
    w=lambda *s:sum(((J==nm.index(x))*W).sum(1) for x in s); return dict(b=b,g=g,L=L,Pq=Pq,po=po,Nq=Nq,no=no,U=U,I=I,P=Pq[:,:3]/32767*2.2,hd=w('head','jaw'),ear=w('earL','earR'),acc=pr)
def part(P,I):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    u,inv=np.unique(P.round(4),axis=0,return_inverse=True); inv=inv.ravel(); T=inv[I]; e=np.r_[T[:,:2],T[:,1:]]; lab=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(u),)*2),directed=False)[1]; return lab[inv]
TT=np.linspace(0,1.1,221); FF=np.r_[0,np.cumsum(sst(0,.32,(TT[1:]+TT[:-1])/2)*np.diff(TT))]; FF/=np.interp(1,TT,FF)      # nothing at the brows, then evenly: a dome stays a dome
def shape(P,old=None):
    t=np.clip((P[:,1]-Y0)/(TOP-Y0),0,1.1); y=P[:,1]-DROP*np.interp(t,TT,FF); return y,(y-Y0)/(H1-Y0),1-.05*sst(.25,1,t)
def go(n):
    w=rd(n); P,I=w['P'],w['I']; lab=part(P,I); skin=lab==np.bincount(lab).argmax(); m=skin&(w['ear']<.02)&(w['hd']>.5)
    ys=np.linspace(1.30,1.95,40); hw=np.array([np.abs(P[m&(np.abs(P[:,1]-y)<.02),0]).max() for y in ys]); hw=np.convolve(np.pad(hw,2,'edge'),[.1,.2,.4,.2,.1],'valid')
    _,h,_=shape(P,(ys,hw)); yy=np.linspace(Y0,1.90,200); q=np.zeros((200,3)); q[:,1]=yy; y1,h1,k1=shape(q,(ys,hw)); 
    print(n,'narrower by height',dict(zip(yy[::25].round(2),k1[::25].round(3)))); k=np.interp(P[:,1],yy,k1); y=shape(P,(ys,hw))[0]; zc=-.03
    mv=np.c_[P[:,0]*(k-1),y-P[:,1],(P[:,2]-zc)*(k-1)]*np.clip(w['hd']+w['ear'],0,1)[:,None]; mv[~skin]=0; e=w['ear']
    z=(e>.02)&(e<.5)&skin; a0=mv[z]*[1,1,1]; a0[:,0]*=np.sign(P[z,0]); a0=a0.mean(0)
    for s in (1,-1):
        a=a0*[s,1,1]; b=(P[:,0]*s>0)&(e>0); g=sst(0,.55,e[b])[:,None]; mv[b]=mv[b]*(1-g)+a*g; print('  ear',a.round(3))
    Q=P+mv; Pq,Nq=w['Pq'],w['Nq']; _,inv=np.unique(Pq[:,:3],axis=0,return_inverse=True); inv=inv.ravel(); nn=inv.max()+1
    def nor(X): a=np.cross(X[I[:,1]]-X[I[:,0]],X[I[:,2]]-X[I[:,0]]); t=np.zeros((nn,3)); [np.add.at(t,inv[I[:,j]],a) for j in range(3)]; t/=np.maximum(np.linalg.norm(t,axis=1,keepdims=True),1e-12); return t[inv]
    n0=Nq[:,:3]/127.; a,b=nor(P),nor(Q); v=np.cross(a,b); co=(a*b).sum(1)[:,None]; n1=n0*co+np.cross(v,n0)+v*(v*n0).sum(1)[:,None]/np.maximum(1+co,.1); n1/=np.linalg.norm(n1,axis=1,keepdims=True)
    B=bytearray(w['b']); Pq[:,:3]=np.round(Q/2.2*32767); B[w['po']:w['po']+Pq.nbytes]=Pq.tobytes(); Nq[:,:3]=np.round(n1*127); B[w['no']:w['no']+Nq.nbytes]=Nq.tobytes(); L=w['L']; g=w['g']; E=g['extras']
    at=lambda p:(lambda q:[round(float(q[0]*np.interp(p[1],yy,k1)),3),round(float(shape(q[None],(ys,hw))[0][0]),3),round(float((q[2]-zc)*np.interp(p[1],yy,k1)+zc),3)])(np.array(p,float))
    E['head']['top']=round(H1,3); E['height']=round(E['height']-DROP,3) if E['height']<=2 else E['height']; hat=E['sockets']['hat'][1]; E['sockets']['hat'][1]=at(hat); print('  hat',hat,E['sockets']['hat'][1]); ac=g['accessors'][w['acc']['attributes']['POSITION']]; q3=Pq[:,:3]; ac['min'],ac['max']=q3.min(0).tolist(),q3.max(0).tolist()
    js=json.dumps(g,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); body=bytes(B[20+L:]); x=struct.pack('<III',0x46546C67,2,20+len(js)+len(body))+struct.pack('<II',len(js),0x4E4F534A)+js+body; open(f'{O}/{n}.glb','wb').write(x); open(f'{O}/{n}.glb.gz','wb').write(gzip.compress(x,9,mtime=0)); paint(n,w,skin)
def paint(n,w,skin):
    src=lambda s:f'{R}/characters3d/{n}.webp' if not s else f'{R}/characters3d/skin/koda-{s}'+('-lite' if n.endswith('lite') else '')+'.webp'
    A=np.asarray(Image.open(src('')).convert('RGB')).astype(float); S=A.shape[0]; P,U,I=w['P'],w['U']*S-.5,w['I']; X=np.full((S,S,3),np.nan); ear=np.zeros((S,S)); own=np.zeros((S,S),bool)
    for t in I[(skin[I]).all(1)&(P[I][:,:,1].max(1)>1.15)]:
        u=U[t]; lo=np.maximum(np.floor(u.min(0)-1),0).astype(int); hi=np.minimum(np.ceil(u.max(0)+1),S-1).astype(int); gx,gy=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1)); d=(u[1,1]-u[2,1])*(u[0,0]-u[2,0])+(u[2,0]-u[1,0])*(u[0,1]-u[2,1])
        if abs(d)<1e-9: continue
        a=((u[1,1]-u[2,1])*(gx-u[2,0])+(u[2,0]-u[1,0])*(gy-u[2,1]))/d; b=((u[2,1]-u[0,1])*(gx-u[2,0])+(u[0,0]-u[2,0])*(gy-u[2,1]))/d; c=1-a-b; lim=max(2.2/np.sqrt(abs(d)),1e-3); ok=(a>=-lim)&(b>=-lim)&(c>=-lim); ins=(a>=0)&(b>=0)&(c>=0); f=ok&(ins|~own[gy,gx]); q=a[f][:,None]*P[t[0]]+b[f][:,None]*P[t[1]]+c[f][:,None]*P[t[2]]; X[gy[f],gx[f]]=q; ear[gy[f],gx[f]]=a[f]*w['ear'][t[0]]+b[f]*w['ear'][t[1]]+c[f]*w['ear'][t[2]]; own[gy[f],gx[f]]|=ins[f]
    M=np.isfinite(X[:,:,0])&(ear<.35); lum=A@[.3,.59,.11]; sat=A.max(2)-A.min(2); fur=M&own&(lum>85)&(sat<30)&(ear<.05); D=X[fur]; T=cKDTree(D); lf=lum[fur]
    q=M&(X[:,:,1]>1.06); C=X[q]; cell,inv=np.unique((C/.02).round().astype(int),axis=0,return_inverse=True); inv=inv.ravel(); low=np.array([np.average(lf[i],weights=np.exp(-((D[i]-c*.02)**2).sum(1)/(2*.035**2))) if len(i:=T.query_ball_point(c*.02,.09)) else np.nan for c in cell]); 
    ring=M&(np.abs(X[:,:,1]-1.48)<.05)&fur; face=np.percentile(lum[M&fur&(np.abs(X[:,:,1]-1.40)<.06)&(X[:,:,2]>.15)&(np.abs(X[:,:,0])>.2)],50); aim=face; bad=~np.isfinite(low); low[bad]=aim
    g=np.ones((S,S)); near=cKDTree(cell*.02); dd,ii=near.query(C,k=6); wt=np.exp(-dd**2/(2*.014**2))+1e-9; g[q]=aim/((low[ii]*wt).sum(1)/wt.sum(1)); Y,Z=np.nan_to_num(X[:,:,1]),np.nan_to_num(X[:,:,2]); fr=sst(-.12,.12,Z); bl=(fr*sst(1.38,1.50,Y)+(1-fr)*(.25*sst(1.02,1.2,Y)+.75*sst(1.10,1.42,Y)))*sst(.35,.05,ear); g=1+(np.clip(g,.8,1.45)-1)*bl; g[~M]=1
    print('  grey of the face %.0f, dome before %.0f..%.0f'%(aim,np.nanpercentile(low,3),np.nanpercentile(low,97)))
    for s in ('','frost','storm','gum','candy','mango'):
        a=np.asarray(Image.open(src(s)).convert('RGB')).astype(float); keep=(a.max(2)-a.min(2)>=0); r=np.clip(a*g[:,:,None],0,255).round().astype('u1'); sz=os.path.getsize(src(s)); out=src(s).replace(f'{R}/characters3d',O)
        for ql in range(94,60,-2):
            Image.fromarray(r).save(out,quality=ql,method=6)
            if os.path.getsize(out)<=sz*1.04: break
for n in ('koda','koda-lite'): go(n)
