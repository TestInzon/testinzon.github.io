#!/usr/bin/env python3
# tools/close.py: measures how far each hat, flower and ear piece reaches beyond its character's head, for the close look at a face
# (WORN in character.js: left, top, right in a picture 768 across, 10 of air). Run it after a piece was made or redrawn and copy its lines.
#   python3 tools/close.py [character]          Needs Pillow and numpy.
import glob, os, re, sys
import numpy as np
from PIL import Image
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../avatars/wear/big"); js = open(os.path.join(A, "../../../character.js"), encoding="utf8").read()
HEAD = {k: [int(x) for x in v.split(",")] for k, v in re.findall(r"(\w+): \[([\d, ]+)\]", js[js.index("var HEAD"):js.index("var WORN")])}
for i, h in HEAD.items():
    if sys.argv[1:] and i not in sys.argv[1:]: continue
    for f in sorted(glob.glob(f"{A}/{i}-*.webp")):
        p = os.path.basename(f)[len(i) + 1:-5]
        if "-" in p or p.endswith("2"): continue
        a = np.asarray(Image.open(f).convert("RGBA").resize((768, 768), Image.LANCZOS))[..., 3] > 60; y, x = np.where(a); l, t, r = max(0, x.min() - 10), max(0, y.min() - 10), min(768, x.max() + 10)
        if t < h[3] - 90: print(f'"{i}-{p}": [{l}, {t}, {r}],')
