"""rounds the shapes to a millimetre and the paint's places to half a point: the files squeeze a sixth smaller"""
import sys,struct,json,gzip,numpy as np
def slim(p):
    B=open(p,'rb').read(); n=struct.unpack('<H',B[2:4])[0]; hd=json.loads(B[4:4+n]); at=4+n; out=b''
    def two(a): a=np.asarray(a).astype('int64')&65535; return bytes((a&255).astype('uint8'))+bytes((a>>8).astype('uint8'))
    def rd(c):
        nonlocal at; a=np.frombuffer(B,'u1',c,at).astype(int)|np.frombuffer(B,'u1',c,at+c).astype(int)<<8; at+=2*c; return a
    for name,nv,nf,_ in hd['parts']:
        for k in range(5):
            v=np.cumsum(rd(nv))&65535
            if k<3: v=np.where(v>32767,v-65536,v); v=np.round(v/2)*2
            else: v=np.minimum(65535,np.round(v/16)*16)
            out+=two(np.diff(v.astype(int),prepend=0))
        out+=two(rd(nf*3))
    raw=B[:4+n]+out; assert len(raw)==len(B); open(p,'wb').write(raw); open(p+'.gz','wb').write(gzip.compress(raw,9,mtime=0)); return hd,len(B),len(gzip.compress(B,9)),len(gzip.compress(raw,9))
if __name__=='__main__':
    for h in sys.argv[1:]: hd,a,b,c=slim(h); print(h.split('/')[-1],[x[:3] for x in hd['parts']],a,b,c)
