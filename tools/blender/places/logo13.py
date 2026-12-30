"""logo13.py : the outline of the 13, for whoever makes one of stone or gold (square.py, tools/painted/village.py)"""
import re,math,os; HERE=os.path.dirname(os.path.abspath(__file__))
def dove(): # the logo's own outline (tools/dove-solid.svg): x to the right, y up, one unit high
    o=[]
    for d in re.findall(r'<path d="([^"]+)"',open(HERE+'/../../dove-solid.svg').read()):
        t=re.findall(r'[MLHVCSZ]|-?\d*\.?\d+',d); P=[]; i=0; c=None; x=y=0.
        while i<len(t):
            if t[i].isalpha(): c=t[i]; i+=1
            if c=='Z': continue
            n=dict(M=2,L=2,H=1,V=1,C=6)[c]; a=[float(q) for q in t[i:i+n]]; i+=n
            if c=='H': x=a[0]; P.append((x,y))
            elif c=='V': y=a[0]; P.append((x,y))
            elif c in 'ML': x,y=a; P.append((x,y))
            else:
                for k in range(1,9): u=k/8; w=1-u; P.append((w**3*x+3*w*w*u*a[0]+3*w*u*u*a[2]+u**3*a[4],w**3*y+3*w*w*u*a[1]+3*w*u*u*a[3]+u**3*a[5]))
                x,y=a[4],a[5]
        Q=[]
        for p in P:
            q=((p[0]-886)/1022,(1318.5-p[1])/1022)
            if not Q or math.hypot(q[0]-Q[-1][0],q[1]-Q[-1][1])>.012: Q.append(q)
        if math.hypot(Q[0][0]-Q[-1][0],Q[0][1]-Q[-1][1])<.012: Q.pop()
        A=sum(Q[i-1][0]*Q[i][1]-Q[i][0]*Q[i-1][1] for i in range(len(Q))); o.append(Q if A>0 else Q[::-1])
    return o
