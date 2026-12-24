# Badge art check, run after every change to tools/build-badges.js:
#   BADGE_AUDIT=/tmp/badges.json node tools/build-badges.js && python3 tools/audit-badges.py /tmp/badges.json
# (needs Python with cairosvg and Pillow; not part of tests/run-all.sh)
# Fails (exit 1) when:
#  1. a pattern (checks, halftone dots) is not clipped to its shape, or a
#     transform sits on the clipped element or inside it (it would move the
#     clip away from the shape: the cause of the flag's stray checks);
#  2. a key part (data-k) is less than 70% visible in the finished badge,
#     or any other part less than 25% (data-under marks a deliberate overlay
#     such as an outline drawn again on top);
#  4. anything in the frame (such as the shine) is drawn over the drawing:
#     it would grey the black outlines, so the drawing must come last.
#  3. the glyph spills past the face onto the rim (the word-count ribbon is
#     the one shape allowed to cross the rim, inside its own band).
import json, sys, io, re
import xml.etree.ElementTree as ET
import cairosvg
from PIL import Image, ImageChops

SVGNS = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVGNS)
S = 256
RIBBON_OK = {"words_100", "words_500", "words_1000", "words_5000"}

def png(svg):
    return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode(), output_width=S, output_height=S))).convert("RGB")

def changed(a, b, mask=None):
    d = ImageChops.difference(a, b).convert("L").point(lambda v: 255 if v > 18 else 0)
    if mask is not None:
        d = ImageChops.multiply(d, mask)
    return d.histogram()[255]

def tag(el):
    return el.tag.split("}")[-1]

outside = Image.new("L", (S, S), 0)
px = outside.load()
c, r = S / 2, 44.8 * S / 128  # face edge plus its soft edge
for y in range(S):
    for x in range(S):
        if (x + .5 - c) ** 2 + (y + .5 - c) ** 2 > r * r:
            px[x, y] = 255
band = outside.copy()          # outside the face, minus the ribbon band
bp = band.load()
for y in range(int(78 * S / 128), int(110 * S / 128)):
    for x in range(S):
        bp[x, y] = 0

def pattern_problems(svg_text, where):
    probs = []
    root = ET.fromstring(svg_text)
    parent = {ch: p for p in root.iter() for ch in p}
    for el in root.iter():
        is_pattern = el.get("data-pattern") == "1" or re.search(r"url\(#[^)]*-dots\)", el.get("fill", "") or "")
        if el.get("clip-path") and el.get("transform"):
            probs.append(where + ": a transform sits on a clipped element (moves the clip)")
        if not is_pattern:
            continue
        a, clipped = el, False
        while a is not None:
            if a.get("clip-path"):
                clipped = True
                break
            a = parent.get(a)
        if not clipped:
            probs.append(where + ": a pattern is not clipped to its shape")
        for d in el.iter():
            if d is not el and d.get("transform"):
                probs.append(where + ": a pattern cell carries its own transform")
                break
    return probs

def main(path):
    data = json.load(open(path))
    problems, notes = [], []
    for b in data:
        key, frame = b["key"], b["frame"]
        root = ET.fromstring('<g xmlns="%s">%s</g>' % (SVGNS, b["glyph"]))
        parts = list(root)
        strs = [ET.tostring(p, encoding="unicode") for p in parts]
        clips = "".join(s for p, s in zip(parts, strs) if tag(p) == "clipPath")
        whole = frame.replace("@@GLYPH@@", "".join(strs))
        problems += pattern_problems(whole, key)
        tail = frame.split("@@GLYPH@@", 1)[1]
        if re.sub(r"\s", "", tail) != "</g></svg>":
            problems.append(key + ": something is drawn over the drawing (outlines would turn grey)")
        if b.get("fit") and "-disc)" in b["glyph"]:
            problems.append(key + ": glyph uses the face clip but is scaled (the clip would shift)")
        base = png(frame.replace("@@GLYPH@@", clips))
        full = png(whole)
        spill = changed(full, base, band if key in RIBBON_OK else outside)
        if spill > 6:
            problems.append("%s: glyph spills onto the rim (%d px at %d px size)" % (key, spill, S))
        for i, (p, s) in enumerate(zip(parts, strs)):
            if tag(p) == "clipPath" or p.get("data-under") == "1":
                continue
            area = changed(png(frame.replace("@@GLYPH@@", clips + s)), base)
            if area < 30:
                continue
            vis = changed(full, png(frame.replace("@@GLYPH@@", "".join(x for j, x in enumerate(strs) if j != i))))
            ratio = vis / area
            need = 0.7 if p.get("data-k") == "1" else 0.25
            if ratio < need:
                problems.append("%s: part %d <%s>%s only %d%% visible (needs %d%%)" % (key, i, tag(p), " (key)" if p.get("data-k") else "", ratio * 100, need * 100))
        notes.append(key)
    for x in problems:
        print("PROBLEM", x)
    print("checked %d badges: %d problems" % (len(notes), len(problems)))
    return 1 if problems else 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
