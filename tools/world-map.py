#!/usr/bin/env python3
"""tools/world-map.py DIR · joins the tiles of tools/world-map.mjs into assets/world/world.webp, and the village alone, finer, into assets/world/village.webp.
The open sea becomes one colour (map.json, "sea"), which the maps go on with where the picture ends; lands nobody can reach yet are left out ("away").
How large and where: map.json. Needs Pillow and numpy."""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
D = sys.argv[1] if len(sys.argv) > 1 else '/tmp/world-map'; H = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'world'); M = json.load(open(os.path.join(H, 'map.json')))
x0, z0, x1, z1 = M['box']; T = M['tile']; K = 5; nx, nz = (x1 - x0) // T, (z1 - z0) // T; im = Image.new('RGB', (nx * T * K, nz * T * K))
for j in range(nz):
    for i in range(nx): im.paste(Image.open(os.path.join(D, f'{i}_{j}.png')).convert('RGB').resize((T * K, T * K), Image.LANCZOS), (i * T * K, j * T * K))
# how far each metre lies from land: whatever isn't blue is land, also where the water is pale
m = np.asarray(im.resize(((x1 - x0), (z1 - z0)), Image.BOX)).astype(int); land = (m[..., 2] - m[..., 0] < 26) | (m[..., 2] < m[..., 1] - 26)
yy, xx = np.mgrid[z0:z1, x0:x1]
for (x, z, r) in M.get('land', []): land |= (xx - x) ** 2 + (yy - z) ** 2 < r * r # snow and blue roofs are no water
for (x, z, r) in M.get('away', []): land &= (xx - x) ** 2 + (yy - z) ** 2 > r * r
land = np.asarray(Image.fromarray((land * 255).astype('uint8')).filter(ImageFilter.MedianFilter(5))) > 127
far = np.where(land, 0, 99).astype('float32')
for d in range(1, 40): # a round distance, near enough: rings of growing discs
    g = np.asarray(Image.fromarray(((far < 99) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3) if d % 3 else ImageFilter.GaussianBlur(1.2))) > (127 if d % 3 else 60); far[(far == 99) & g] = d
far = np.asarray(Image.fromarray(np.minimum(far, 40).astype('uint8') * 6).filter(ImageFilter.GaussianBlur(2))).astype('float32') / 6
# every shore goes over into the deep in the same way: each land brought a sheet of water of its own, and their straight edges showed
sea, shoal = np.array(M['sea'], 'float32'), np.array(M['shoal'], 'float32'); g = np.clip((far - 3) / 19, 0, 1)[..., None]; g = 1 - (1 - g) ** 2; blue = Image.fromarray((shoal + (sea - shoal) * g).astype('uint8')).resize(im.size, Image.BICUBIC)
k = np.clip((far - .6) / 4, 0, 1); k = Image.fromarray((k * k * (3 - 2 * k) * 255).astype('uint8')).resize(im.size, Image.BICUBIC); im.paste(blue, (0, 0), k)
im.resize((round((x1 - x0) * M['px']), round((z1 - z0) * M['px'])), Image.LANCZOS).save(os.path.join(H, 'world.webp'), quality=M.get('q', 72), method=6)
vx, vz, r = M['village']; im.crop(((vx - r - x0) * K, (vz - r - z0) * K, (vx + r - x0) * K, (vz + r - z0) * K)).save(os.path.join(H, 'village.webp'), quality=70, method=6)
print(im.size, {f: os.path.getsize(os.path.join(H, f)) for f in ('world.webp', 'village.webp')})
