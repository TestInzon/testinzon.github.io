# The pictures of a place for its arrival popup (arrive.js) and for its song's stamp in the Musical Conch (world-songs.js):
#   assets/world/arrive-<place>.webp      what stands there, cut out of the sky (480 wide; the top 30 % stands out over the frame)
#   assets/world/arrive-<place>-sky.webp  the sky behind it
#   assets/world/song-<place>.webp        both together, 300 x 200
# Made of four pictures taken in the world itself by tools/place-shots.mjs: before black and before white (their difference
# tells how much of the sky shines through), as it is, and the sky alone.
#   node tools/place-shots.mjs OUT [place ...]; python3 tools/place-stamps.py OUT [place ...]
# WIN: the left edge, the upper edge and the width of the frame in a picture of 900 x 900; what lies above `top` is left out.
import sys, os; from PIL import Image; import numpy as np
WIN=dict(village=(20,240,840,95),harvest=(30,215,855,60),mountain=(60,318,720,150),circuit=(40,322,840,230),beach=(85,318,790,262),lake=(0,205,900,40))
here=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','world'); src=sys.argv[1]
for p in sys.argv[2:] or WIN:
    f=lambda k: np.asarray(Image.open(f'{src}/{p}-{k}.png').convert('RGB').resize((900,900),Image.LANCZOS)).astype(float)/255
    k,w,s=f('k'),f('w'),f('s'); a=np.clip(1-(w-k).mean(2),0,1); a=np.where(a<.04,0,np.where(a>.97,1,a)); c=np.where(a[...,None]>0,np.clip(k/np.maximum(a[...,None],.04),0,1),0)
    x,y,W,top=WIN[p]; H=W*2/3; pop=.3*H; a=a.copy(); a[:top]=0; fade=np.clip((np.arange(len(a))-top)/14,0,1); a*=fade[:,None]
    I=Image.fromarray((np.dstack([c,a])*255+.5).astype('uint8'),'RGBA'); pad=Image.new('RGBA',(900,1300),(0,0,0,0)); pad.paste(I,(0,200)); y2=y+200
    # premultiplied while it is made smaller, so that no dark or white rim is drawn in
    A=np.asarray(pad.crop((int(x),int(y2-pop),int(x+W),int(y2+H)))).astype(float); A[...,:3]*=A[...,3:]/255; ch=[Image.fromarray(A[...,i].astype('float32')).resize((480,416),Image.LANCZOS) for i in range(4)]; B=np.dstack([np.asarray(z) for z in ch]); al=np.clip(B[...,3:],0,255); B=np.dstack([np.clip(B[...,:3]/np.maximum(al/255,.004),0,255)*(al>1),al])
    F=Image.fromarray((B+.5).clip(0,255).astype('uint8'),'RGBA'); F.save(f'{here}/arrive-{p}.webp',quality=80,method=6)
    S=Image.fromarray((s*255+.5).astype('uint8')).crop((int(x),int(max(0,y)),int(x+W),int(y+H))); S.resize((240,160),Image.LANCZOS).save(f'{here}/arrive-{p}-sky.webp',quality=72,method=6)
    T=S.resize((480,416),Image.LANCZOS).convert('RGBA'); T.alpha_composite(F); T.convert('RGB').crop((0,12,480,332)).resize((300,200),Image.LANCZOS).save(f'{here}/song-{p}.webp',quality=82,method=6)      # the whole landmark, its top too
    print(p,[os.path.getsize(f'{here}/{n}')//1024 for n in (f'arrive-{p}.webp',f'arrive-{p}-sky.webp',f'song-{p}.webp')],'KB')
