"""an isosurface from a field on a grid (naive surface nets), numpy only: quads turned into triangles"""
import numpy as np
def surfnets(g,h,lo):
    s=g<0; n=np.array(g.shape); c=n-1
    cor=[(i,j,k) for i in(0,1) for j in(0,1) for k in(0,1)]
    S=[s[i:n[0]-1+i,j:n[1]-1+j,k:n[2]-1+k] for i,j,k in cor]; cnt=sum(x.astype(np.int8) for x in S); act=(cnt>0)&(cnt<8); idx=np.full(act.shape,-1,np.int64); A=np.argwhere(act); idx[tuple(A.T)]=np.arange(len(A))
    v=np.stack([g[A[:,0]+i,A[:,1]+j,A[:,2]+k] for i,j,k in cor],1); acc=np.zeros((len(A),3)); w=np.zeros(len(A))
    for a in range(8):
        for b in range(a+1,8):
            d=np.array(cor[b])-np.array(cor[a])
            if np.abs(d).sum()!=1: continue
            m=(v[:,a]<0)!=(v[:,b]<0); t=np.where(m,v[:,a]/np.where(m,v[:,a]-v[:,b],1),0); acc+=np.where(m[:,None],np.array(cor[a])+t[:,None]*d,0); w+=m
    V=(A+acc/w[:,None])*h+np.asarray(lo); Q=[]
    for ax in range(3):
        o=[0,0,0]; o[ax]=1; a=s[tuple(slice(0,n[i]-o[i]) for i in range(3))]; b=s[tuple(slice(o[i],n[i]) for i in range(3))]
        E=np.argwhere(a!=b); u,w_=(ax+1)%3,(ax+2)%3; ok=(E[:,u]>0)&(E[:,w_]>0)&(E[:,u]<c[u])&(E[:,w_]<c[w_]); E=E[ok]; q=[]
        for du,dw in((1,1),(0,1),(0,0),(1,0)):
            x=E.copy(); x[:,u]-=du; x[:,w_]-=dw; q.append(idx[tuple(x.T)])
        q=np.stack(q,1); f=a[tuple(E.T)]; q=np.where(f[:,None],q,q[:,::-1]); Q.append(q)
    return V,np.concatenate(Q)
if __name__=='__main__':
    n=60; x=np.linspace(-1.2,1.2,n); G=np.stack(np.meshgrid(x,x,x,indexing='ij'),-1); g=np.linalg.norm(G,axis=-1)-1; V,Q=surfnets(g,x[1]-x[0],[-1.2]*3); r=np.linalg.norm(V,axis=1); print(len(V),len(Q),r.min(),r.max(),Q.min()); c=np.cross(V[Q[:,2]]-V[Q[:,0]],V[Q[:,3]]-V[Q[:,1]]); print('outward',((c*V[Q[:,0]]).sum(1)>0).mean())
