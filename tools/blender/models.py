"""models.py OUT [name]: every model of the village by itself, before it is placed, into one file OUT (.models) that tests/models.mjs measures and tools/model-sheet.mjs draws.
   The owner, 29 Dec 2026, on a house one looked through under its gable: "How can we prevent? Bc not only one with modelling issue".
     PYTHONPATH=tools/blender python tools/blender/models.py /tmp/village.models      then   node tests/models.mjs /tmp/village.models      (tools/blender/places/check.sh does both)
   It lays the village out once and notes what each of its makers (a function that gives back a Piece) made, up to eight different ones of each.
   Another place: put its folder and module into PLACES below. The file: a line of JSON [[name, triangles], ...], then for each triangle nine floats and a colour, then one byte
   (1 it moves in the wind, 2 only strong devices, 4 only weak ones)."""
import sys,os,json,struct,numpy as np
H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[os.path.join(H,'places'),H]
PLACES=[('square','layout')]
ROLES=dict(wall='#efe4cf',roof='#a5483a',trim='#4a2f20',door='#4d6b8a',stone='#a39db0',brick='#9a5a46',tint='#d8503c') # colours to look at: a house gets its own when it is placed
def main(out,only=''):
    import importlib,world
    got=[];deep=[0];count={}
    def wrap(mod,name,f):
        def g(*a,**k):
            deep[0]+=1
            try: p=f(*a,**k)
            finally: deep[0]-=1
            if isinstance(p,world.Piece) and len(p) and deep[0]==0:
                sig=(name,sum(len(q[1]) for q in p),round(float(sum(np.abs(q[0]).sum() for q in p)),1))
                if sig not in count and sum(s[0]==name for s in count)<8 and only in name: count[sig]=1; got.append((name+('' if not a else ' '+','.join(str(round(q,2) if isinstance(q,float) else q) for q in a if isinstance(q,(int,float,str)))),world.Piece(p)))
            return p
        return g
    for m,start in PLACES:
        mod=importlib.import_module(m)
        for n in list(vars(mod)):
            f=vars(mod)[n]
            if callable(f) and getattr(f,'__module__','') in ('square','village') and n not in ('layout','ground','drawn','window','door','wall','roofrows','_roof','leaves_','steps_','hat'): setattr(mod,n,wrap(mod,n,f))
        if hasattr(mod,'ACTS'): mod.ACTS=tuple((*q[:-1],wrap(mod,q[-1].__name__,q[-1])) for q in mod.ACTS)
        mod.walkmap=lambda *a:{}; mod.rimline=lambda *a:[]; getattr(mod,start)()
        if hasattr(mod,'fountain'): mod.fountain()
    head=[];body=[]
    for name,p in got:
        T=[];C=[];B=[]
        for V,F,c,o in p:
            V=np.asarray(V,float);F=np.asarray(F,int).reshape(-1,3); t=V[F]; T.append(t.reshape(-1,9))
            try: q=np.asarray(c(V))[F].mean(1) if callable(c) else np.tile(world.hexc(ROLES.get(c,c)),(len(F),1))
            except Exception: q=np.full((len(F),3),.5)
            C.append(q[:,:3]); B.append(np.full(len(F),(1 if o.get('sway') is not None else 0)|(2 if o.get('opt') else 0)|(4 if o.get('lo') else 0),np.uint8))
        T=np.concatenate(T);C=np.concatenate(C);B=np.concatenate(B); head.append([name,len(T)]); body.append(np.concatenate([T,C],1).astype('<f4').tobytes()+B.tobytes())
    j=json.dumps(head).encode(); open(out,'wb').write(struct.pack('<I',len(j))+j+b''.join(body)); print(len(head),'models,',sum(h[1] for h in head),'triangles')
if __name__=='__main__': main(sys.argv[1],*(sys.argv[2:3]))
