def tessellate_polygon(L):
    P=[tuple(p)[:2] for p in L[0]]; I=list(range(len(P))); A=sum(P[i-1][0]*P[i][1]-P[i][0]*P[i-1][1] for i in I); s=1 if A>0 else -1; o=[]
    cr=lambda a,b,c:((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))*s
    while len(I)>3:
        for k in range(len(I)):
            a,b,c=I[k-1],I[k],I[(k+1)%len(I)]
            if cr(P[a],P[b],P[c])<=1e-12: continue
            if any(cr(P[a],P[b],P[q])>=0 and cr(P[b],P[c],P[q])>=0 and cr(P[c],P[a],P[q])>=0 for q in I if q not in (a,b,c)): continue
            o.append((a,b,c)); I.pop(k); break
        else: I.pop(0)
    o.append(tuple(I)); return o
