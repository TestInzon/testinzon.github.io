import numpy as np
def walk(f): # the faces in an order that goes from neighbour to neighbour
    E={}; n=len(f)
    for i,t in enumerate(f):
        for k in range(3): E.setdefault((min(t[k],t[k-1]),max(t[k],t[k-1])),[]).append(i)
    seen=np.zeros(n,bool); out=[]
    for s0 in range(n):
        if seen[s0]: continue
        st=[(s0,0)]
        while st:
            i,r=st.pop()
            if seen[i]: continue
            seen[i]=True; t=f[i]; t=(t[r],t[(r+1)%3],t[(r+2)%3]); out.append(t)
            for a,b in ((t[2],t[0]),(t[1],t[2])):
                for j in E[(min(a,b),max(a,b))]:
                    if not seen[j]: q=list(f[j]); st.append((j,q.index(b)))
    return np.array(out,np.int32)
def high(F):
    h=0; o=np.empty(F.size,np.int64)
    for i,v in enumerate(F.ravel()):
        o[i]=h-v
        if v==h: h+=1
    return o
