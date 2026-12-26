"""fetches the grains (wood, bark, stone, cloth) from Poly Haven, free for any use (CC0), into tex/. Only the shape of the grain is
used, as an even grey; every colour is ours, so nothing of the picture itself is on the site."""
import json, os, urllib.request
from kit import GRAIN, HERE
os.makedirs(HERE+'/tex',exist_ok=True)
for n in sorted({g[0] for g in GRAIN.values()}):
    p=f'{HERE}/tex/{n}.jpg'
    if os.path.exists(p): continue
    q=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'homes'})).read()
    d=json.loads(q(f'https://api.polyhaven.com/files/{n}')); k=[x for x in d if x.lower().startswith(('diff','col'))][0]; open(p,'wb').write(q(d[k]['1k']['jpg']['url'])); print(n)
