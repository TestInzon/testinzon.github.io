#!/usr/bin/env python3
"""sheets.py NEW [OLD]: contact sheets of a run of tools/pictures/run.mjs, by area, and what changed since the run before.

NEW/<area>/**/*.jpg|png     the pictures            NEW/sheets/<area>, <part>, <n>.jpg   the sheets: every picture with its name on top
NEW/prints.json             a small grey print of every picture, so that the next run can tell what changed without the old pictures
OLD                         an earlier run (or its prints.json). Names on the sheets: yellow as before, ORANGE changed, GREEN new.
NEW/sheets/changed, <n>.jpg only what is new or changed: look at these first. NEW/README.md counts it all.

A picture counts as changed when more than one part in a hundred of it differs clearly (pages), or one in eight (13 Universe: clouds, leaves and
villagers never stand still there, so its sheets are looked at every time). The marks save looking twice; they never say that a picture is right."""
import sys, os, json, base64, re, zlib
from PIL import Image, ImageDraw, ImageFont
NEW = sys.argv[1]; OLD = sys.argv[2] if len(sys.argv) > 2 else ""
SKIP = {"sheets"}; W, H = 64, 64
try: FONT = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 14)
except OSError: FONT = ImageFont.load_default()

def prints(i): return zlib.compress(i.convert("L").resize((W, H), Image.BOX).tobytes(), 9)
def differs(a, b, moving):
    a, b = zlib.decompress(base64.b64decode(a)), zlib.decompress(base64.b64decode(b))
    n = sum(abs(x - y) > 10 for x, y in zip(a, b)); return n > len(a) * (.125 if moving else .01)

was = {}
if OLD:
    f = OLD if OLD.endswith(".json") else os.path.join(OLD, "prints.json")
    if os.path.exists(f): was = json.load(open(f))
now, state, tree = {}, {}, {}
for area in sorted(d for d in os.listdir(NEW) if os.path.isdir(os.path.join(NEW, d)) and d not in SKIP):
    for d, _, fs in sorted(os.walk(os.path.join(NEW, area))):
        for f in sorted(fs):
            if not f.lower().endswith((".jpg", ".png")): continue
            p = os.path.join(d, f); k = os.path.relpath(p, NEW)
            try: i = Image.open(p); i.load()
            except Exception as e: print("unreadable:", k, e); continue
            now[k] = base64.b64encode(prints(i)).decode(); state[k] = "new" if k not in was else "changed" if differs(now[k], was[k], area == "universe") else "same"
            part = os.path.relpath(d, os.path.join(NEW, area)); part = "" if part == "." else part
            if area in ("pages", "windows"):      # one sheet for each page and kind of screen
                m = re.match(r"(.+?)[-~+_.]", f); wide = re.search(r"-(foldup|foldside|pc|side)-", f); part = (m.group(1) if m else f) + (", wide" if wide else ", phone")
            tree.setdefault((area, part), []).append(k)
json.dump(now, open(os.path.join(NEW, "prints.json"), "w"))
# a picture of the dark look that is bright all over: something there forgot the dark (the garage door, Jan 2, 2027). Pressing "Light" or "Auto" is meant to.
glare = [k for k, v in now.items() if "-dark" in k and not re.search("Light|Auto|라이트|자동", k) and sum(zlib.decompress(base64.b64decode(v))) > 190 * W * H]
gone = sorted(k for k in was if k not in now and any(k.startswith(a + os.sep) for a, _ in tree))

COL = {"same": (255, 230, 120), "changed": (255, 140, 40), "new": (110, 225, 120)}
def sheet(name, ks):
    """rows of pictures with the same shape, at most 2000 by 2000, so that each can still be read"""
    def width(k): i = Image.open(os.path.join(NEW, k)); r = i.width / i.height; return i.width if 1500 < i.width <= 2000 and k.startswith('motion') else 660 if r > 1.5 else 490 if r > .8 else 325
    out, rows, row, x, last = [], [], [], 0, 0
    for k in ks:
        w = width(k)
        if row and (x + w > 2000 or w != last): rows.append(row); row, x = [], 0
        row.append((k, w)); x += w + 8; last = w
    if row: rows.append(row)
    made, page, h = [], [], 0
    for r in rows:
        ims = []
        for k, w in r: i = Image.open(os.path.join(NEW, k)).convert("RGB"); ims.append((k, i.resize((w, max(1, int(i.height * w / i.width))), Image.LANCZOS)))
        rh = max(i.height for _, i in ims) + 24
        if page and h + rh > 2000: made.append((page, h)); page, h = [], 0
        page.append((ims, rh)); h += rh
    if page: made.append((page, h))
    for n, (page, h) in enumerate(made):
        s = Image.new("RGB", (max(sum(i.width + 8 for _, i in ims) for ims, _ in page), h), (40, 40, 48)); d = ImageDraw.Draw(s); y = 0
        for ims, rh in page:
            x = 0
            for k, i in ims:
                t = os.path.splitext(os.path.basename(k))[0]; most = int(i.width / 8.4); d.text((x + 3, y + 3), t if len(t) <= most else "…" + t[-most + 1:], fill=COL[state[k]], font=FONT); s.paste(i, (x, y + 22)); x += i.width + 8
            y += rh
        f = os.path.join(NEW, "sheets", name + (f", {n + 1}" if len(made) > 1 else "") + ".jpg"); s.save(f, quality=84); out.append(f)
    return out

os.makedirs(os.path.join(NEW, "sheets"), exist_ok=True); clean = lambda t: re.sub(r"[^\w ,.가-힣-]+", " ", t)
lines = ["# Pictures of every screen", "", f"{len(now)} pictures in {len(tree)} sheets" + (f"; since the run before: {sum(v == 'changed' for v in state.values())} changed, {sum(v == 'new' for v in state.values())} new, {len(gone)} no longer there" if was else "; no earlier run to compare with") + ".", "", "Somebody looks at every sheet, enlarged, as a stranger would: cut off, covered, floating, off centre, sunk in, unclear, out of style. The commands' own findings are in log.txt of each area; that they passed says nothing about how it looks.", ""]
for (area, part), ks in tree.items():
    fs = sheet(clean(area + (", " + part if part else "")), ks); c = sum(state[k] != "same" for k in ks); lines.append(f"- {area}{', ' + part if part else ''}: {len(ks)} pictures, {len(fs)} sheet{'s' if len(fs) > 1 else ''}" + (f", {c} new or changed" if was else ""))
if was: ch = [k for k in now if state[k] != "same"]; fs = sheet("changed", ch) if ch else []; lines += ["", f"New or changed, {len(ch)} pictures: sheets/changed"]
if glare: lines += ["", "BRIGHT in the dark look: " + ", ".join(glare)]; print(lines[-1])
if gone: lines += ["", "No longer there: " + ", ".join(gone[:60]) + (" …" if len(gone) > 60 else "")]
open(os.path.join(NEW, "README.md"), "w").write("\n".join(lines) + "\n"); print(lines[2])
