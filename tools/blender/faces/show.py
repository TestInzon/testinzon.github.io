"""show.py ID OUT : the assembled layers of one character laid on each other, as the site does it"""
import sys; from PIL import Image; from glob import glob; import re,os
i,out=sys.argv[1:3]; R=sys.argv[3] if len(sys.argv)>3 else 'new'; A=R+'/avatars/wear/big/'; P=sorted({re.sub(r'\.webp$','',os.path.basename(f))[len(i)+1:] for f in glob(A+i+'-*.webp')}); S=360
o=Image.new('RGB',(6*S,((len(P)+6)//6+1)*S),'white'); B=Image.open(A+i+'.webp').convert('RGBA'); U={'platypus':'boater','turtle':'sunhat','cockatoo':'raincoat'}.get(i)
L=[('',B)]
for p in P:
    c=B.copy()
    if '2' in p and 'raincoat' not in p: c.alpha_composite(Image.open(A+f'{i}-{U}.webp').convert('RGBA'))
    c.alpha_composite(Image.open(A+f'{i}-{p}.webp').convert('RGBA')); L.append((p,c))
for e in ('blue','green','grey'):
    c=B.copy(); c.alpha_composite(Image.open(R+f'/avatars/big/{i}-e-{e}.webp').convert('RGBA')); L.append((e,c))
for k,(p,c) in enumerate(L): o.paste(c.resize((S,S),1).convert('RGB'),(k%6*S,k//6*S))
o.crop((0,0,6*S,((len(L)+5)//6)*S)).save(out)
