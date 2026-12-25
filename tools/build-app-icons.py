# Draws the tab icon and the four app icons from the owner's two doves (26 Dec 2026):
#   python3 tools/build-app-icons.py     (needs Pillow)
# tools/dove-line.svg and tools/dove-solid.svg are his drawings, traced to clean curves
# (nowhere more than 2 of 1600 px beside his line). To change a picture, change those.
# · The tab icon is the solid dove in blue on a white circle, for everybody and every tab.
# · App icons: line or solid, black or blue (homescreen.js, "ICONS"), on plain white, a full
#   square: the phone rounds it. The "android" ones are for Android, which cuts them. The web's
#   own rule keeps a circle of 80 % free, but a home screen shortcut is cut like
#   an app's icon: the middle 72 of 108 is seen and only 66 of 108, a circle of radius 0.305, is
#   sure to stay (the owner's phone, 26 Dec 2026). The dove stays inside that, with some air, and
#   is still large enough where the picture is cut less, as in an app from Chrome.
# · His line is 14 of 1600 wide and fades to grey on a phone, so the icons draw it twice as
#   wide; the 1 then starts a little lower, to keep the gap under the dove's neck.
# · Test and Live share the pictures; only the name under them differs.
# It also writes the eight manifests, which differ in name and icons only.
import json, os, re
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, "..")
out = os.path.join(root, "assets", "homescreen"); os.makedirs(out, exist_ok=True)
BLACK, BLUE, WHITE = (0x23, 0x1F, 0x20), (0x00, 0x64, 0xD1), (255, 255, 255)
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
def save(im, n, name): im.resize((n, n), Image.LANCZOS).quantize(64, dither=Image.Dither.NONE).save(os.path.join(root, "assets", name), optimize=True)

for kind in ("line", "solid"):
    for tone, colour in (("black", BLACK), ("blue", BLUE)):
        plain, mask = dove(kind, colour, .74 if kind == "line" else .72, .5), dove(kind, colour, .48 if kind == "line" else .45, .5)
        for name, im, n in (("icon-192", plain, 192), ("icon-512", plain, 512), ("android-192", mask, 192), ("android-512", mask, 512), ("apple", plain, 180)):
            save(im, n, "homescreen/%s-%s-%s.png" % (kind, tone, name))
        for tag in ("", "-test"):
            file = lambda k, t, g: "manifest%s%s.webmanifest" % ("" if (k, t) == ("line", "black") else "-" + k + "-" + t, g)
            name = "13 Pages" + (" Test" if tag else "")
            json.dump({
                "name": name, "short_name": name, "description": "A community page for sealing the Word.",
                "id": "/", "start_url": "home.html", "scope": "./", "display": "standalone", "background_color": "#FFFFFF", "theme_color": "#194990",
                "icons": [{"src": "assets/homescreen/%s-%s-%s-%d.png" % (kind, tone, w, n), "sizes": "%dx%d" % (n, n), "type": "image/png", "purpose": p} for w, p in (("icon", "any"), ("android", "maskable")) for n in (192, 512)],
                # any of the four may be the one on the phone, so Chrome is asked about all of them
                "related_applications": [{"platform": "webapp", "url": file(k, t, tag)} for k in ("line", "solid") for t in ("black", "blue")]
            }, open(os.path.join(root, file(kind, tone, tag)), "w"), indent=2); open(os.path.join(root, file(kind, tone, tag)), "a").write("\n")

# ── the tab ──
# The smallest circle round the dove, and a rim of 8 % so no feather touches the edge. The
# stem stands on whole pixels at 16, 32 and 48, so it stays sharp there (a shift of under 1 %).
hexa = lambda c: "#%02X%02X%02X" % c
P = [q for p in SOLID for q in p]; mx, my = 900, 800; far = lambda q: ((q[0] - mx) ** 2 + (q[1] - my) ** 2) ** .5
for i in range(40000): f = max(P, key=far); mx += (f[0] - mx) / (i + 2); my += (f[1] - my) / (i + 2)
R = max(map(far, P)) * 1.08; px = R / 8; stem = BOX["solid"][0]; mx = stem - round((stem - mx + R) / px) * px + R
open(os.path.join(root, "assets", "favicon.svg"), "w").write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="%.1f %.1f %.1f %.1f"><circle cx="%.1f" cy="%.1f" r="%.1f" fill="#FFFFFF"/><g fill="%s">%s</g></svg>\n' % (mx - R, my - R, 2 * R, 2 * R, mx, my, R, hexa(BLUE), "".join('<path d="%s"/>' % d for d in paths("dove-solid.svg"))))
def tab(n):   # for browsers that take no SVG, and the picture on a notice
    many = max(8, 2048 // n) * n; z = many / (2 * R); disc, m = Image.new("L", (many, many), 0), Image.new("L", (many, many), 0)
    ImageDraw.Draw(disc).ellipse((0, 0, many - 1, many - 1), fill=255)
    for p in SOLID: ImageDraw.Draw(m).polygon([((q[0] - mx + R) * z, (q[1] - my + R) * z) for q in p], fill=255)
    im = Image.composite(Image.new("RGB", (n, n), BLUE), Image.new("RGB", (n, n), WHITE), m.resize((n, n), Image.LANCZOS)).convert("RGBA")
    im.putalpha(disc.resize((n, n), Image.LANCZOS)); return im
tab(48).save(os.path.join(root, "assets", "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)], append_images=[tab(16), tab(32)])
tab(192).save(os.path.join(root, "assets", "favicon-192.png"), optimize=True)
