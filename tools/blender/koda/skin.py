import sys,json,struct,numpy as np
b=open(sys.argv[1]+'/characters3d/koda.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); o=20+n+8; pr=g['meshes'][0]['primitives'][0]
def acc(i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; dt={5122:'<i2',5123:'<u2',5121:'u1',5120:'i1',5126:'<f4',5125:'<u4'}[a['componentType']]; w={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]; s=np.dtype(dt).itemsize; st=v.get('byteStride') or w*s; at=o+v.get('byteOffset',0)+a.get('byteOffset',0)
    return np.array([np.frombuffer(b,dt,w,at+k*st) for k in range(a['count'])])
P=acc(pr['attributes']['POSITION'])*2.2/32767; I=acc(pr['indices']).reshape(-1,3); J=acc(pr['attributes']['JOINTS_0']); W=acc(pr['attributes']['WEIGHTS_0']).astype(float); W/=W.sum(1,keepdims=True)
names=[g['nodes'][j]['name'] for j in g['skins'][0]['joints']]; arm=np.array([any(x in q.lower() for x in('arm','fore','hand','finger','thumb','ear')) for q in names]); aw=(W*arm[J]).sum(1)
print(names, P.min(0),P.max(0))
def table(c,tilt,ys,noarm):
    T=I if not noarm else I[(aw[I]<.35).all(1)]
    ct,st=np.cos(tilt),np.sin(tilt); R=np.array([[1,0,0],[0,ct,-st],[0,st,ct]]); Q=(P-np.array(c))@R; A,B,C=Q[T[:,0]],Q[T[:,1]],Q[T[:,2]]; out=[]
    for y in ys:
        row=[]
        for a in range(0,181,10):
            a=np.radians(a); best=[]
            for s in (1,-1):
                d=np.array([s*np.sin(a),0,np.cos(a)]); O=np.array([0,y,0]); e1,e2=B-A,C-A; h=np.cross(d,e2); D=(e1*h).sum(1); ok=np.abs(D)>1e-12; f=np.where(ok,1/np.where(ok,D,1),0); S=O-A; u=f*(S*h).sum(1); q=np.cross(S,e1); v=f*(q@d); t=f*(e2*q).sum(1); m=ok&(u>=-1e-6)&(v>=-1e-6)&(u+v<=1+1e-6)&(t>0); best.append(t[m].max() if m.any() else np.nan)
            row.append(int(round(1000*np.nanmax(best))) if np.isfinite(best).any() else None)
        v=np.array([np.nan if x is None else x for x in row],float); g=np.isfinite(v); row=[int(round(x)) for x in np.interp(np.arange(len(v)),np.where(g)[0],v[g])]; out.append(row)
    return out

ys=eval(sys.argv[3]); r=table([0,float(sys.argv[2]),0],-.42,ys,True)
new="  koda: { c: %s, tilt: -0.42, roll: 0, half: true, y: %s, rows: [\n%s] },"%(json.dumps([0,float(sys.argv[2]),0]),json.dumps(ys),',\n'.join('    '+json.dumps(x,separators=(',',':')) for x in r)); print(new)
if len(sys.argv)>4:
    p=sys.argv[1]+'/characters3d-own.js'; t=open(p).read(); i=t.index('  koda: { c:'); j=t.index(']] },',i)+5; open(p,'w').write(t[:i]+new+t[j:])
