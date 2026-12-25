#!/usr/bin/env python3
# tools/heads.py: makes the light .webp the pages show from each head picture's PNG, the master (v2.316.0: 103 KB for all ten instead of 515).
# After a head picture changed: raise ?v= everywhere, then run this. It writes avatars/*.webp for the PNGs that changed and puts their sums
# in tests/check-v22080.js. Look at the new one enlarged beside its PNG. Its colours and eyes (avatars/looks, avatars/big) need the new head too: tools/looks.py.   python3 tools/heads.py   Needs Pillow.
import hashlib, io, os, re
from PIL import Image
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); check = os.path.join(root, "tests/check-v22080.js"); s = open(check, encoding="utf8").read()
sha = lambda b: hashlib.sha256(b).hexdigest()[:16]
def lines(name): return dict(re.findall(r'(\w+): "([0-9a-f]{16})"', re.search(r"const " + name + r" = \{[^}]*\}", s).group(0)))
sums, light, made = lines("SUMS"), lines("LIGHT"), lines("FROM")
for i in sums:
    png = open(os.path.join(root, "avatars", i + ".png"), "rb").read(); f = os.path.join(root, "avatars", i + ".webp")
    if made.get(i) != sha(png) or not os.path.exists(f):
        o = io.BytesIO(); Image.open(io.BytesIO(png)).convert("RGBA").save(o, "WEBP", quality=94, method=6, use_sharp_yuv=True, exact=True); open(f, "wb").write(o.getvalue()); print(i, len(png), "->", len(o.getvalue()))
    sums[i] = made[i] = sha(png); light[i] = sha(open(f, "rb").read())
for name, d in (("SUMS", sums), ("LIGHT", light), ("FROM", made)):
    s = re.sub(r"const " + name + r" = \{[^}]*\}", "const " + name + " = { " + ", ".join('%s: "%s"' % x for x in d.items()) + " }", s)
open(check, "w", encoding="utf8").write(s)
