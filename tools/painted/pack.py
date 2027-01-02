"""pack.py OUT : every model of farm.py in three finenesses, packed small: OUT/farm.gz (all) and OUT/farm-s.gz (for weak devices: without the finest). pack.py OUT trees : OUT/trees.gz and trees-s.gz from trees.py. pack.py OUT village : OUT/village-things.gz and village-things-s.gz from village.py (pack.py OUT village board: only that one anew). Read by painted3d.js
A model's points: place (int16 in its box), normal (int8), colour (uint8, square root), mark (edge, kind, sky: uint8), eight suns (uint8), brush strokes' uv (int16, 1/256). `walls` : what stops one there and
how high it is, seen from above in cells of 20 cm, for world-ground.js"""
import os,sys,json,gzip,struct,time; import farm as X; from farm import *; from scipy import ndimage as ni
NAMES='barn pump wheel tail silo bale scarecrow fence cart gate sunflower pumpkin hen sheaf'.split(); SOLID='barn silo cart pump gate'.split()
def walls(k,c=.2):
    V=np.concatenate([p['V'] for p in k]); F=[];n=0
    for p in k:
        if p['mat']!=LEAF: F.append(p['F']+n)
        n+=len(p['V'])
    T=V[np.concatenate(F)]; lo,hi=V.min(0)-.1,V.max(0)+.1; nx,nz=[int(math.ceil((hi[i]-lo[i])/c)) for i in (0,2)]; w=np.zeros((nz,nx),bool); H=np.zeros((nz,nx))
    for t in T: # points over each face, dense enough for the cells
        m=max(2,int(max(np.linalg.norm(t[1]-t[0]),np.linalg.norm(t[2]-t[0]),np.linalg.norm(t[2]-t[1]))/(c*.45))+1); a=np.array([(i/m,j/m) for i in range(m+1) for j in range(m+1-i)]); q=t[0]+a[:,:1]*(t[1]-t[0])+a[:,1:]*(t[2]-t[0]); i,j=((q[:,0]-lo[0])/c).astype(int),((q[:,2]-lo[2])/c).astype(int); on=(q[:,1]>.45)&(q[:,1]<1.3); w[j[on],i[on]]=True; np.maximum.at(H,(j,i),q[:,1])
    w=ni.binary_fill_holes(ni.binary_closing(np.pad(w,8),np.ones((7,7)))[8:-8,8:-8]|w); H=np.where(w,np.maximum(H,.5),0); top=np.zeros((nz,nx)) # what one lands on from above, eaves and all
    for t in T:
        if t[:,1].max()<1.35: continue
        m=max(2,int(max(np.linalg.norm(t[1]-t[0]),np.linalg.norm(t[2]-t[0]),np.linalg.norm(t[2]-t[1]))/(c*.45))+1); a=np.array([(i/m,j/m) for i in range(m+1) for j in range(m+1-i)]); q=t[0]+a[:,:1]*(t[1]-t[0])+a[:,1:]*(t[2]-t[0]); i,j=((q[:,0]-lo[0])/c).astype(int),((q[:,2]-lo[2])/c).astype(int); on=q[:,1]>1.35; np.maximum.at(top,(j[on],i[on]),q[on,1])
    top=ni.grey_closing(np.pad(top,3),(3,3))[3:-3,3:-3]; H=np.concatenate([H,np.where(w,0,top)]); return dict(x0=round(float(lo[0]),3),z0=round(float(lo[2]),3),c=c,nx=nx,nz=nz),np.round(H*10).clip(0,255).astype(np.uint8)
def one(name,l,d=None):
    W=None
    if d is None: lod(l); k=globals()[name](); W=walls(k) if l==0 and name in SOLID else None; d=build(k,cull=True,rays=32)
    P=d['P']; lo,hi=P.min(0),P.max(0); s=np.maximum(np.maximum(hi-lo,1e-3)/65535,.0015);
    # a millimetre and a half is fine enough, and packs in half the room
    q=np.round((P-lo)/s).astype(np.int64); n=len(P)
    mark=np.stack([d['E'],d['K']/8,np.round(d['AO']*24)/24],1); uv=np.round(d['UV']*256).astype(np.int64); uv-=(np.floor(uv.mean(0)/256)*256).astype(np.int64); uv=uv.clip(-32767,32767)
    # neighbours in memory are neighbours in the picture: deltas pack better
    by=lambda a,t:a.astype(t).T.tobytes(); dl=lambda a:np.diff(a,axis=0,prepend=0)
    parts=[by(dl(q)&65535,'<u2'),by(dl(np.round(d['N']*127).astype(np.int64))&255,np.uint8),by(dl(np.round(np.sqrt(d['C'].clip(0,1))*255).astype(np.int64))&255,np.uint8),by(np.round(mark*255),np.uint8),by(np.round(d['S'].reshape(-1,8)*5)*51,np.uint8),by(dl(uv)&65535,'<u2'),(dl(d['F'].reshape(-1,1).astype(np.int64))&(65535 if n<65536 else 0)).astype('<u2').tobytes()]
    return dict(n=n,t=len(d['F']),lo=[round(float(v),4) for v in lo],s=[float('%.6g'%v) for v in s]),b''.join(parts),W
def thrift(raw,weak=False): # what no eye can tell apart is written the same way, so it packs into nine tenths of the room (30 Dec 2026): from afar and on weak devices points to 3 mm and normals to three degrees, close by normals to one and a half; the strokes' places to a few centimetres. Doing it twice changes nothing
    n=struct.unpack('<I',raw[4:8])[0]; h=json.loads(raw[8:8+n]); b=bytearray(raw[8+n:])
    for m in h['models'].values():
        for l,q in enumerate(m['lods']):
            far=l>0 or weak; a,v=q['at'],q['n']; put=lambda o,x,t:b.__setitem__(slice(o,o+x.size*np.dtype(t).itemsize),(np.diff(x,axis=1,prepend=0)&(65535 if t!=np.uint8 else 255)).astype(t).tobytes()); get=lambda o,w,c,t:np.cumsum(np.frombuffer(bytes(b[o:o+v*c*w]),dtype=t).reshape(c,v).astype(np.int64),1)&(65535 if w==2 else 255)
            if far: put(a,np.minimum(np.round(get(a,2,3,'<u2')/2)*2,65534).astype(np.int64),'<u2')
            o=a+v*6; N=get(o,1,3,np.uint8); N=np.where(N>127,N-256,N); g=6 if far else 3; put(o,np.clip(np.round(N/g)*g,-126,126).astype(np.int64),np.uint8); o=a+v*23; U=get(o,2,2,'<u2'); U=np.where(U>32767,U-65536,U); g=16 if far else 8; put(o,np.clip(np.round(U/g)*g,-32752,32752).astype(np.int64),'<u2')
    return raw[:8+n]+bytes(b)
def save_(path,ls,made,names=NAMES,**more):
    head=dict(v=1,**more,models={}); body=b''
    for nm in names:
        L=[]
        for l in ls: h,b,W=made[nm,l]; L.append(dict(h,at=len(body))); body+=b
        head['models'][nm]=dict(lods=L); W=made[nm,ls[0]][2] if (nm,0) not in made else made[nm,0][2]
        if W: head['models'][nm]['walls']=dict(W[0],at=len(body)); body+=W[1].tobytes()
    j=json.dumps(head,separators=(',',':')).encode(); raw=thrift(b'PNT1'+struct.pack('<I',len(j))+j+body,path.endswith('-s.gz')); z=gzip.compress(raw,9,mtime=0); open(path,'wb').write(z); print(path,len(raw),len(z))
if __name__=='__main__' and sys.argv[1:2]==['thrift']: # pack.py thrift FILE.gz …: files that were packed before that
    for f in sys.argv[2:]: raw=gzip.open(f).read(); z=gzip.compress(thrift(raw,f.endswith('-s.gz')),9,mtime=0); print(f,os.path.getsize(f),len(z)); open(f,'wb').write(z)
elif __name__=='__main__' and sys.argv[2:]==['trees']: # the world's trees and what stands along the ways: close by and some way off (farther away world-beyond.js draws its own few faces)
    import trees as T, road as W; T.NAMES=T.NAMES+W.NAMES; made={(n,l):one(n,l,(W if n in W.NAMES else T).made(n,l)) for n in T.NAMES for l in (0,1)}; print({n:[made[n,l][0]['t'] for l in (0,1)] for n in T.NAMES}); save_(sys.argv[1]+'/trees.gz',(0,1),made,T.NAMES); save_(sys.argv[1]+'/trees-s.gz',(1,),made,T.NAMES)
elif __name__=='__main__' and sys.argv[2:3]==['homes']: # the village's houses: OUT/homes.gz (from some way off, the middle, the skyline: everybody) and OUT/home-NAME.gz (close by, strong devices). Behind each shape one byte a point more: what a house may wear in a colour of its own (homes.py, slot)
    import homes as H; from concurrent.futures import ProcessPoolExecutor as E_; names=sys.argv[3:] or H.NAMES; keep='/tmp/homes-made'; os.makedirs(keep,exist_ok=True); import pickle
    def job(a):
        n,l=a; k=H.made(n,l); d=build(k,cull=l<2,rays=(40,48,64,64)[l],pull=(.09,.22,.28,.35)[l]); h,b,_=one(n,l,d); pickle.dump((dict(h,slot=len(b)),b+d['T'].tobytes(),None),open(f'{keep}/{n}{l}','wb'))
    with E_(3) as e: list(e.map(job,[(n,l) for n in names for l in map(int,os.environ.get('LODS','0123'))]))
    made={(n,l):pickle.load(open(f'{keep}/{n}{l}','rb')) for n in H.NAMES for l in range(4) if os.path.exists(f'{keep}/{n}{l}')}; print({n:[made[n,l][0]['t'] for l in range(4) if (n,l) in made] for n in H.NAMES})
    import homeplan; save_(sys.argv[1]+'/homes.gz',(1,2,3),{k:v for k,v in made.items() if k[1]},H.NAMES,plan=homeplan.PLAN); [save_(f'{sys.argv[1]}/home-{n}.gz',(0,),made,[n]) for n in names if (n,0) in made]
elif __name__=='__main__' and sys.argv[2:3]==['halls']: # the activities' own houses (halls.py), in the houses' four finenesses: OUT/halls.gz (from some way off to the skyline) and OUT/hall-NAME.gz (close by, strong devices)
    import halls as H; names=sys.argv[3:] or H.NAMES; LODS=[int(c) for c in os.environ.get('LODS','0123')]; made={}
    for n in names:
        for l in LODS: k=H.made(n,l); d=build(k,cull=l<2,rays=(40,48,64,64)[l],pull=(.09,.22,.28,.35)[l]); h,b,_=one(n,l,d); made[n,l]=(dict(h,slot=len(b)),b+d['T'].tobytes(),None)
    print({n:[made[n,l][0]['t'] for l in LODS] for n in names}); L=[l for l in LODS if l]; L and save_(sys.argv[1]+'/halls.gz',L,made,names); 0 in LODS and [save_(f'{sys.argv[1]}/hall-{n}.gz',(0,),made,[n]) for n in names]
elif __name__=='__main__' and sys.argv[2:]==['race']: # the race day circuit
    import race as X; globals().update({n:getattr(X,n) for n in X.NAMES}); names=X.NAMES; SOLID=X.SOLID; made={(n,l):one(n,l) for n in names for l in (0,1,2)}; print({n:[made[n,l][0]['t'] for l in (0,1,2)] for n in names}); save_(sys.argv[1]+'/circuit.gz',(0,1,2),made,names); save_(sys.argv[1]+'/circuit-s.gz',(1,2),made,names)
elif __name__=='__main__' and sys.argv[2:3]==['only']: # only the models named: pack.py DIR only circuit pits puts them into the files circuit.gz and circuit-s.gz that lie in DIR, all others stay byte for byte (far.py's tyres too). tent at the beach: the circuit's own
    import race as R_,beach as B_; X=B_ if sys.argv[3]=='beach' else R_; of=lambda n:n if hasattr(X,n) and n in X.NAMES else 0; globals().update({n:getattr(X if of(n) else R_,n) for n in sys.argv[4:]}); SOLID=X.SOLID+['tent']; new={(n,l):one(n,l) for n in sys.argv[4:] for l in (0,1,2)}
    for f,ls in ((sys.argv[3],(0,1,2)),(sys.argv[3]+'-s',(1,2))):
        raw=gzip.open(f'{sys.argv[1]}/{f}.gz').read(); n=struct.unpack('<I',raw[4:8])[0]; head=json.loads(raw[8:8+n]); body=raw[8+n:]; ats=sorted([q['at'] for m in head['models'].values() for q in m['lods']]+[m['walls']['at'] for m in head['models'].values() if 'walls' in m]+[len(body)]); cut=lambda at:body[at:ats[ats.index(at)+1]]; made={}; bare=lambda q:{k:v for k,v in q.items() if k!='at'}
        for nm,m in head['models'].items():
            W=(bare(m['walls']),np.frombuffer(cut(m['walls']['at'])[:2*m['walls']['nx']*m['walls']['nz']],np.uint8)) if 'walls' in m else None
            for l,q in zip(ls,m['lods']): made[nm,l]=(bare(q),cut(q['at']),W)
        for nm in sys.argv[4:]:
            for l in ls: made[nm,l]=new[nm,l][:2]+(new[nm,0][2],)
            print(nm,[made[nm,l][0]['t'] for l in ls])
        save_(f'{sys.argv[1]}/{f}.gz',ls,made,list(head['models']))
elif __name__=='__main__' and sys.argv[2:3]==['beach']: # the beach road (beach.py), and the bathing boxes that stand beside the harbour too (homes.py). pack.py OUT beach NAME …: only those anew
    import beach as X, homes as H, pickle; from concurrent.futures import ProcessPoolExecutor as E_; SOLID=X.SOLID+['huts']; names=X.NAMES+['huts']; keep='/tmp/beach-made'; os.makedirs(keep,exist_ok=True)
    def job(a):
        n,l=a; k=H.made('beach',l) if n=='huts' else (X.K.lod(l),X.shape_(n))[1]; W=walls(k) if l==0 and n in SOLID else None; h,b,_=one(n,l,build(k,cull=True,rays=32)); pickle.dump((h,b,W),open(f'{keep}/{n}{l}','wb'))
    with E_(4) as e: list(e.map(job,[(n,l) for n in (sys.argv[3:] or names) for l in (0,1,2)]))
    made={(n,l):pickle.load(open(f'{keep}/{n}{l}','rb')) for n in names for l in (0,1,2)}; print({n:[made[n,l][0]['t'] for l in (0,1,2)] for n in names}); save_(sys.argv[1]+'/beach.gz',(0,1,2),made,names); save_(sys.argv[1]+'/beach-s.gz',(1,2),made,names)
elif __name__=='__main__' and sys.argv[2:3]==['borrow']: # pack.py DIR borrow circuit tent beach: a model that another place has already goes into this place's files as it is, byte for byte (the merchant's striped stall)
    def read_(f): raw=gzip.open(f).read(); n=struct.unpack('<I',raw[4:8])[0]; h=json.loads(raw[8:8+n]); return h,raw[8+n:]
    def bits(h,b,m):
        ats=sorted([q['at'] for x in h['models'].values() for q in x['lods']]+[x['walls']['at'] for x in h['models'].values() if 'walls' in x]+[len(b)]); cut=lambda at:b[at:ats[ats.index(at)+1]]; x=h['models'][m]; return [(q,cut(q['at'])) for q in x['lods']],(x['walls'],cut(x['walls']['at'])) if 'walls' in x else None
    for e in ('','-s'):
        src,name,dst=sys.argv[3:6]; (h0,b0),(h,b)=read_(f'{sys.argv[1]}/{src}{e}.gz'),read_(f'{sys.argv[1]}/{dst}{e}.gz'); assert name not in h['models']; L,W=bits(h0,b0,name); m={'lods':[]}
        for q,d in L: m['lods'].append({**q,'at':len(b)}); b+=d+b'\0'*(-len(d)%4)
        if W: m['walls']={**W[0],'at':len(b)}; b+=W[1]+b'\0'*(-len(W[1])%4)
        h['models'][name]=m; t=json.dumps(h,separators=(',',':')).encode(); t+=b' '*(-len(t)%4); open(f'{sys.argv[1]}/{dst}{e}.gz','wb').write(gzip.compress(b'PNT1'+struct.pack('<I',len(t))+t+b,9,mtime=0)); print(dst+e,name,[q['t'] for q in m['lods']])
elif __name__=='__main__' and sys.argv[2:]==['rest']: # where one rests: campfire, billy, pit stop, warm spring (rest.py): OUT/rest.gz and rest-s.gz
    import rest as X; made={(n,l):one(n,l,X.made(n,l)) for n in X.NAMES for l in (0,1)}; X.K.lod(0); made['awning',0]=made['awning',0][:2]+(walls(X.awning()),) # what the pit stop's posts and canvas are for feet and wings
    print({n:[made[n,l][0]['t'] for l in (0,1)] for n in X.NAMES}); save_(sys.argv[1]+'/rest.gz',(0,1),made,X.NAMES); save_(sys.argv[1]+'/rest-s.gz',(1,),made,X.NAMES)
elif __name__=='__main__' and sys.argv[2:]==['fount']: # the drinking well on the Mountain's top (fount.py): OUT/fount.gz and fount-s.gz
    import fount as X; made={(n,l):one(n,l,X.made(n,l)) for n in X.NAMES for l in (0,1)}; print({n:[made[n,l][0]['t'] for l in (0,1)] for n in X.NAMES}); save_(sys.argv[1]+'/fount.gz',(0,1),made,X.NAMES); save_(sys.argv[1]+'/fount-s.gz',(1,),made,X.NAMES)
elif __name__=='__main__' and sys.argv[2:3]==['rooms']: # the inside of the houses one can walk into, and their doors (rooms.py): OUT/room-NAME.gz and room-NAME-s.gz, each fetched when somebody comes near such a house
    import rooms as X; from concurrent.futures import ProcessPoolExecutor as E_; names=sys.argv[3:] or list(X.ROOM)
    def job(a): n,l=a; return one(n,l,X.made(n,l))
    J=[(n+e,l) for n in names for e in ('','-door') for l in (0,1)]
    with E_(3) as e: made=dict(zip(J,e.map(job,J)))
    print({n:[made[n,l][0]['t'] for l in (0,1)] for n,l in J if l==0}); [save_(f'{sys.argv[1]}/room-{n}{w}.gz',ls,made,[n,n+'-door'],room=X.ROOM[n]) for n in names for w,ls in (('',(0,1)),('-s',(1,)))]
elif __name__=='__main__' and sys.argv[2:]==['harbour']: # the harbour on the village's river: OUT/harbour.gz and harbour-s.gz, copy both to places3d/
    import harbour as X; made={(n,l):one(n,l,X.made(n,l)) for n in X.NAMES for l in (0,1)}; print({n:[made[n,l][0]['t'] for l in (0,1)] for n in X.NAMES}); save_(sys.argv[1]+'/harbour.gz',(0,1),made,X.NAMES); save_(sys.argv[1]+'/harbour-s.gz',(1,),made,X.NAMES)
elif __name__=='__main__' and sys.argv[2:]==['village']: # what stands on the village's square and round it (village.py), one process for each model: OUT/village-things.gz and village-things-s.gz
    import village as V; V.NAMES=[n for n in V.NAMES if n in os.environ.get('ONLY',' '.join(V.NAMES)).split()]; from concurrent.futures import ProcessPoolExecutor as E_
    def job(a): n,l=a; return one(n,l,V.made(n,l))
    J=[(n,l) for n in V.NAMES for l in (0,1)]
    with E_(4) as e: made=dict(zip(J,e.map(job,J)))
    print({n:[made[n,l][0]['t'] for l in (0,1)] for n in V.NAMES}); save_(sys.argv[1]+'/village-things.gz',(0,1),made,V.NAMES); save_(sys.argv[1]+'/village-things-s.gz',(1,),made,V.NAMES)
elif __name__=='__main__' and sys.argv[2:3]==['village'] and len(sys.argv)>3: # only the models named: pack.py OUT village board puts them into the village-things files that lie in OUT, all others stay byte for byte
    import village as V
    for f,ls in (('village-things',(0,1)),('village-things-s',(1,))):
        raw=gzip.open(f'{sys.argv[1]}/{f}.gz').read(); n=struct.unpack('<I',raw[4:8])[0]; head=json.loads(raw[8:8+n]); body=raw[8+n:]; made={}; names=list(head['models']); ats=sorted([q['at'] for m in head['models'].values() for q in m['lods']]+[m['walls']['at'] for m in head['models'].values() if 'walls' in m]+[len(body)])
        for nm,m in head['models'].items():
            assert 'walls' not in m
            for l,q in zip(ls,m['lods']): made[nm,l]=({k:v for k,v in q.items() if k!='at'},body[q['at']:ats[ats.index(q['at'])+1]],None)
        for nm in sys.argv[3:]:
            for l in ls: made[nm,l]=one(nm,l,V.made(nm,l))
            if nm not in names: names.append(nm)
            made.setdefault((nm,0),made[nm,ls[0]])
        save_(f'{sys.argv[1]}/{f}.gz',ls,made,names)
elif __name__=='__main__':
    t=time.time(); made={(n,l):one(n,l) for n in NAMES for l in (0,1,2)}; print({n:[made[n,l][0]['t'] for l in (0,1,2)] for n in NAMES},round(time.time()-t),'s'); save_(sys.argv[1]+'/farm.gz',(0,1,2),made); save_(sys.argv[1]+'/farm-s.gz',(1,2),made)
    for n in SOLID: h,H=made[n,0][2]; H=H.reshape(2*h['nz'],h['nx']); print(n,h); [print(''.join('%3d'%v if v else '  .' for v in r[::2])) for r in H[::2]]
