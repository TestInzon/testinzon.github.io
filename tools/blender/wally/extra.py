"""extra.py FOLDER JSON : writes extra numbers into both of Wally's models in FOLDER (see README.md here)"""
import struct,json,gzip,sys
D,kv=sys.argv[1],json.loads(sys.argv[2])
for n in ('wally','wally-lite'):
    f=f'{D}/{n}.glb'; b=open(f,'rb').read(); L=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+L]); g['extras'].update({k:v for k,v in kv.items() if k!='face'}); g['extras']['sockets']['face'][1]=kv.get('face',g['extras']['sockets']['face'][1])
    js=json.dumps(g,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); r=struct.pack('<III',0x46546C67,2,28+len(js)+len(b)-28-L)+struct.pack('<II',len(js),0x4E4F534A)+js+b[20+L:]; open(f,'wb').write(r); open(f+'.gz','wb').write(gzip.compress(r,9,mtime=0)); print({k:g['extras'].get(k) for k in ('height','tall','sitDrop','sitLeg','sitTail','restArm')},g['extras']['head'],g['extras']['neckR'],g['extras']['sockets'])
