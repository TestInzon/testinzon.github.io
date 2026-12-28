# open-jetty.py: opens the village's jetty in the walk map of a finished file, without baking it again: its boards and the few steps down to them.  python3 open-jetty.py
import json,struct,base64,gzip,numpy as np
F='places3d/square.w3d'; b=bytearray(open(F,'rb').read())
for o in (4,8,12):
    l=struct.unpack_from('<I',b,o)[0]
    try: j=json.loads(bytes(b[o+4:o+4+l])); break
    except Exception: pass
w=j['walk']; nx,nz,c=w['nx'],w['nz'],w['c']; d=np.frombuffer(base64.b64decode(w['d']),np.uint8).reshape(nz,nx); q=(np.cumsum(d.astype(int),1)&255); k=(w['hi']-w['lo'])/254
jx,jz,jy,jl=j['jetty']; xs=w['x']+(np.arange(nx)+.5)*c; zs=w['z']+(np.arange(nz)+.5)*c; I=np.nonzero(np.abs(xs-jx)<.8)[0]; print('jetty',jx,jz,jy,jl,'columns',xs[I])
for z in np.arange(jz+7,jz-jl-1,-.5): print(round(float(z),1),[None if q[int((z-w['z'])/c),i]==255 else round(w['lo']+q[int((z-w['z'])/c),i]*k,2) for i in I],end=' ')
top=None
for n in np.nonzero(zs>jz)[0]:
    if all(q[n,i]!=255 for i in I): top=n; break
print('\nland begins',zs[top]); H=w['lo']+q[top,I].mean()*k; n0=np.nonzero(zs>jz+.9)[0][0]
for n in range(np.nonzero(zs>jz-jl+.35)[0][0],top):
    y=jy+.04 if n<n0 else jy+.04+(H-jy-.04)*(n-n0+1)/(top-n0+1); q[n,I]=round((max(w['lo'],y)-w['lo'])/k)
for n in range(np.nonzero(zs>jz-jl+.35)[0][0],top+1): pass
q=q.astype(np.uint8); w['d']=base64.b64encode(np.diff(q.astype(np.int16),axis=1,prepend=0).astype(np.uint8).tobytes()).decode(); s=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode()
raw=bytes(b[o+4:o+4+l]); i=raw.index(b'"d":"')+5; e=raw.index(b'"',i); new=raw[:i]+w['d'].encode()+raw[e:]; assert len(new)==len(raw); b[o+4:o+4+l]=new; open(F,'wb').write(b); open(F+'.gz','wb').write(gzip.compress(bytes(b),9,mtime=0)); print('done')
