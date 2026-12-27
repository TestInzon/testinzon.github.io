#!/usr/bin/env python3
# tools/looks.py: holds the small pictures (avatars/looks: a colour, an eye, both) against the large ones (avatars/big, laid on each other
# as character.js does it) for all ten characters, and writes down what it looked at. In v2.312.0 a character got a new head, her large
# pictures followed and 34 small ones didn't: whoever had picked an eye colour kept the old feathers.
# After any head, colour or eye changed: raise ?v= behind avatars/looks/ and avatars/big/ (shells.js, character.js), then run this.
# It writes tests/looks.json only when every pair is the same picture; tests/check-v23500.js reads that and needs no Python.
#   python3 tools/looks.py          Needs Pillow and numpy.
import hashlib, json, os, re, sys
import numpy as np
from PIL import Image
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); note = os.path.join(root, "tests/looks.json"); A = os.path.join(root, "avatars")
js = open(os.path.join(root, "shells.js"), encoding="utf8").read(); ch = open(os.path.join(root, "character.js"), encoding="utf8").read()
COLS = {k: re.findall(r'"(\w+)"', v) for k, v in re.findall(r'(\w+): \[((?:"\w+",? ?)+)\]', js[js.index("var COLS"):js.index("var RIDES")])}
EYES = re.findall(r'"(\w+)"', re.search(r"var EYES = \[([^\]]+)\]", js).group(1))
op = lambda *p: Image.open(os.path.join(A, *p)).convert("RGBA")
def on_grey(i): b = Image.new("RGBA", i.size, (238, 240, 245, 255)); b.alpha_composite(i); return b.convert("RGB")
grey = lambda i: np.asarray(i).astype(float) @ [.299, .587, .114]
def files(i): return ["looks/" + f for f in sorted(os.listdir(os.path.join(A, "looks"))) if f.startswith(i + "-")] + ["big/" + f for f in sorted(os.listdir(os.path.join(A, "big"))) if re.match(i + r"[-.]", f)]
def sums(i):
    h = hashlib.sha256()
    for f in files(i): h.update(f.encode() + b"\0" + open(os.path.join(A, f), "rb").read())
    return {"head": hashlib.sha256(open(os.path.join(A, i + ".png"), "rb").read()).hexdigest()[:16], "pictures": h.hexdigest()[:16]}
v = set(re.findall(r"\?v=(\d+)", " ".join(l for l in (js + ch).split("\n") if "avatars/looks/" in l or "avatars/big/" in l and "webp?v=" in l)
      .replace("avatars/turtle.webp?v=10", "")))
if len(v) != 1: sys.exit("The addresses of avatars/looks/ and avatars/big/ carry different numbers: " + str(v))
v = v.pop(); old = json.load(open(note)) if os.path.exists(note) else {"v": "", "ten": {}}; new = {"v": v, "ten": {}}; bad = []
for i in COLS:
    worst = (0, "")
    for c in [""] + COLS[i]:
        for e in [""] + EYES:
            large = op("big", i + ".webp")
            for l in (c, e and "e-" + e):
                if l: large.alpha_composite(op("big", i + "-" + l + ".webp"))
            name = "-".join(x for x in (i, c, e) if x); small = on_grey(op("looks", name + ".webp") if c or e else op(i + ".webp"))
            d = np.abs(grey(on_grey(large).resize((256, 256), Image.LANCZOS)) - grey(small)); spot = d.reshape(32, 8, 32, 8).mean((1, 3)).max()
            worst = max(worst, (round(float(spot), 1), name))
            if spot > 9 or d.mean() > 2: bad.append("%s: %.1f off on the whole, %.1f at its worst spot" % (name, d.mean(), spot))   # the same picture, saved twice: 5.2 at most; the old feathers: 29
    new["ten"][i] = sums(i); print(i, "small and large are the same picture, worst spot", worst)if not any(b.startswith(i) for b in bad) else print(i, "DIFFERENT")
if bad: sys.exit("Small and large don't come from the same head:\n" + "\n".join(bad))
if new["ten"] != old["ten"] and v == old["v"]: sys.exit("A picture changed under the address it had (?v=" + v + "): raise the number in shells.js and character.js, or browsers keep the old one.")
json.dump(new, open(note, "w"), indent=1); print("written: tests/looks.json, ?v=" + v)
