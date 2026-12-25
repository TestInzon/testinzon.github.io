# Draws the tab icon and the four app icons from the owner's two doves (26 Dec 2026):
#   python3 tools/build-app-icons.py <a bold font file>     (needs Pillow)
# tools/dove-line.svg and tools/dove-solid.svg are his drawings, traced to clean curves
# (nowhere more than 2 of 1600 px beside his line). To change a picture, change those.
# · The tab icon is the solid dove in blue, for everybody; lighter on a dark tab.
# · App icons: line or solid, black or blue (homescreen.js, "ICONS"), on plain white, a full
#   square: the phone rounds it. "maskable" ones, which Android may cut to any shape, keep
#   the dove inside the middle circle of 80 %.
# · His line is 14 of 1600 wide and fades to grey on a phone, so the icons draw it twice as
#   wide; the 1 then starts a little lower, to keep the gap under the dove's neck.
# · The ones for Test carry a band, so two on one phone can be told apart.
# It also writes the eight manifests, which differ in name and icons only.
import json, os, re, sys
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, "..")
out = os.path.join(root, "assets", "homescreen"); os.makedirs(out, exist_ok=True)
BLACK, BLUE, PALE, MIDDLE, WHITE = (0x23, 0x1F, 0x20), (0x00, 0x64, 0xD1), (0x6C, 0xB2, 0xFF), (0x2B, 0x86, 0xEE), (255, 255, 255)
WIDE = 28; S = 2048

def paths(name): return re.findall(r'<path d="([^"]+)"', open(os.path.join(here, name)).read())
def points(d):
    # M, L, H, V, C, Z, all in absolute numbers
    p, at = [], (0, 0)
    for c, rest in re.findall(r"([MLHVCZ])([^MLHVCZ]*)", d):
        n = [float(x) for x in re.findall(r"-?\d+(?:\.\d+)?", rest)]
        if c == "Z": continue
        if c == "H": n = [n[0], at[1]]
        if c == "V": n = [at[0], n[0]]
        if c != "C": n = n[:2]; at = tuple(n); p.append(at); continue
        for i in range(0, len(n), 6):
            a, b, e = n[i:i + 2], n[i + 2:i + 4], n[i + 4:i + 6]
            for k in range(1, 81):
                t = k / 80; u = 1 - t
                p.append(tuple(u ** 3 * at[j] + 3 * u * u * t * a[j] + 3 * u * t * t * b[j] + t ** 3 * e[j] for j in (0, 1)))
            at = tuple(e)
    return p
LINE = [points(d) for d in paths("dove-line.svg")]; SOLID = [points(d) for d in paths("dove-solid.svg")]
LINE[2][0] = (586, 418)
BOX = {}
for k, ps, pad in (("line", LINE, WIDE / 2), ("solid", SOLID, 0)):
    xs, ys = [q[0] for p in ps for q in p], [q[1] for p in ps for q in p]; BOX[k] = (min(xs) - pad, min(ys) - pad, max(xs) + pad, max(ys) + pad)

def dove(kind, colour, height, middle):
    # white square, the dove `height` of it high, its middle at `middle`
    im = Image.new("RGB", (S, S), WHITE); d = ImageDraw.Draw(im); x0, y0, x1, y1 = BOX[kind]; z = S * height / (y1 - y0)
    put = lambda q: ((q[0] - (x0 + x1) / 2) * z + S / 2, (q[1] - (y0 + y1) / 2) * z + S * middle)
    if kind == "solid":
        for p in SOLID: d.polygon([put(q) for q in p], fill=colour)
    else:
        w = WIDE * z / 2
        for p in LINE:
            a = [put(q) for q in p]
            for m, n in zip(a, a[1:]):
                far = ((n[0] - m[0]) ** 2 + (n[1] - m[1]) ** 2) ** .5; many = max(1, int(far / 2))
                for i in range(many + 1): x, y = m[0] + (n[0] - m[0]) * i / many, m[1] + (n[1] - m[1]) * i / many; d.ellipse((x - w, y - w, x + w, y + w), fill=colour)
    return im
def band(im, top, foot):
    d = ImageDraw.Draw(im); d.rectangle((0, round(S * top), S, round(S * foot)), fill=(0xF7, 0x90, 0x09))
    d.text((S / 2, S * (top + foot) / 2), "TEST", font=ImageFont.truetype(sys.argv[1], round(S * (foot - top) * .78)), fill=(0x10, 0x14, 0x18), anchor="mm")
    return im
def save(im, n, name): im.resize((n, n), Image.LANCZOS).quantize(64, dither=Image.Dither.NONE).save(os.path.join(root, "assets", name), optimize=True)

for kind in ("line", "solid"):
    for tone, colour in (("black", BLACK), ("blue", BLUE)):
        for tag in ("", "-test"):
            tall = .74 if kind == "line" else .72
            plain = band(dove(kind, colour, .62, .405), .79, .93) if tag else dove(kind, colour, tall, .5)
            mask = band(dove(kind, colour, .50, .40), .71, .83) if tag else dove(kind, colour, .60, .5)
            for name, im, n in (("icon-192", plain, 192), ("icon-512", plain, 512), ("maskable-192", mask, 192), ("maskable-512", mask, 512), ("apple", plain, 180)):
                save(im, n, "homescreen/%s-%s-%s%s.png" % (kind, tone, name, tag))
            file = lambda k, t, g: "manifest%s%s.webmanifest" % ("" if (k, t) == ("line", "black") else "-" + k + "-" + t, g)
            name = "13 Pages" + (" Test" if tag else "")
            json.dump({
                "name": name, "short_name": name, "description": "A community page for sealing the Word.",
                "id": "/", "start_url": "home.html", "scope": "./", "display": "standalone", "background_color": "#FFFFFF", "theme_color": "#194990",
                "icons": [{"src": "assets/homescreen/%s-%s-%s-%d%s.png" % (kind, tone, w, n, tag), "sizes": "%dx%d" % (n, n), "type": "image/png", "purpose": p} for w, p in (("icon", "any"), ("maskable", "maskable")) for n in (192, 512)],
                # any of the four may be the one on the phone, so Chrome is asked about all of them
                "related_applications": [{"platform": "webapp", "url": file(k, t, tag)} for k in ("line", "solid") for t in ("black", "blue")]
            }, open(os.path.join(root, file(kind, tone, tag)), "w"), indent=2); open(os.path.join(root, file(kind, tone, tag)), "a").write("\n")

# ── the tab ──
# The stem stands on whole pixels at 16 and 32, so it stays sharp there.
hexa = lambda c: "#%02X%02X%02X" % c
x0, y0, x1, y1 = BOX["solid"]; side = y1 - y0 + 4; vx, vy = x0 - side / 16 * 1, y0 - 2
open(os.path.join(root, "assets", "favicon.svg"), "w").write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="%.1f %.1f %.1f %.1f"><style>path{fill:%s}@media (prefers-color-scheme:dark){path{fill:%s}}</style>%s</svg>\n' % (vx, vy, side, side, hexa(BLUE), hexa(PALE), "".join('<path d="%s"/>' % d for d in paths("dove-solid.svg"))))
def tab(n):   # for browsers that take no SVG and so can't change with the tab: a blue that reads on light and dark
    m = Image.new("L", (n * 32, n * 32), 0); d = ImageDraw.Draw(m); z = n * 32 / side
    for p in SOLID: d.polygon([((q[0] - vx) * z, (q[1] - vy) * z) for q in p], fill=255)
    im = Image.new("RGBA", (n, n), MIDDLE + (0,)); im.putalpha(m.resize((n, n), Image.LANCZOS)); return im
tab(48).save(os.path.join(root, "assets", "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)], append_images=[tab(16), tab(32)])
save(dove("solid", BLUE, .72, .5), 192, "favicon-192.png")     # the picture on a notice
