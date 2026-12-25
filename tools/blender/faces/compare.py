"""compare.py OUT OLDROOT NEWROOT id,id : today's face beside the new one, large, then round at 96, 64, 48 and 32 px on light and dark"""
import sys,os; from PIL import Image,ImageDraw
out,A,B,ids=sys.argv[1:5]; ids=[i for i in ids.split(',') if os.path.exists(f'{B}/avatars/big/{i}.webp')]; W=1180; H=400; o=Image.new('RGB',(W*2,H*((len(ids)+1)//2)),'white'); BG='#8fc3e8'
def rnd(i,s): m=Image.new('L',(s*4,s*4)); ImageDraw.Draw(m).ellipse((0,0,s*4-1,s*4-1),fill=255); return i.resize((s,s),1),m.resize((s,s),1)
for k,i in enumerate(ids):
    x0,y0=k%2*W,k//2*H
    for j,R in enumerate((A,B)):
        f=Image.open(f'{R}/avatars/big/{i}.webp').convert('RGBA'); s=Image.open(f'{R}/avatars/{i}.webp' if os.path.exists(f'{R}/avatars/{i}.webp') else f'{R}/avatars/{i}.png').convert('RGBA')
        c=Image.new('RGBA',f.size,'#eef1f5'); c.alpha_composite(f); o.paste(c.convert('RGB').resize((H-10,H-10),1),(x0+j*H,y0))
        for d,bg in enumerate(('#ffffff','#10131a')):
            y=y0+j*195+d*97; ImageDraw.Draw(o).rectangle((x0+810,y,x0+W-8,y+96),fill=bg); x=x0+816
            for z in (92,64,48,32):
                c=Image.new('RGBA',s.size,BG); c.alpha_composite(s); im,m=rnd(c.convert('RGB'),z); o.paste(im,(x,y+(96-z)//2),m); x+=z+14
o.save(out)
