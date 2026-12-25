# Draws the home screen icons from our own logo: python3 tools/build-homescreen-icons.py
# (needs Pillow). A full, unrounded square: the phone rounds it. The logo keeps inside the
# middle circle of 80 % on the "maskable" ones, which Android may cut to any shape.
# The ones for Test carry a band, so two on one phone can be told apart.
import os, sys
from PIL import Image, ImageDraw, ImageFont
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
out = os.path.join(root, "assets", "homescreen"); os.makedirs(out, exist_ok=True)
logo = Image.open(os.path.join(root, "assets", "logo-icon.png")).convert("RGBA"); logo = logo.crop(logo.getbbox())
S = 1024
def ground():
    # Home's deep blue, darker still at the edges, so the logo's blue letters stand off it
    im = Image.new("RGB", (S, S)); px = im.load()
    a, b = (0x0B, 0x2E, 0x70), (0x04, 0x12, 0x33)
    for y in range(S):
        for x in range(S):
            d = min(1, (((x - S / 2) / (S * .72)) ** 2 + ((y - S * .40) / (S * .72)) ** 2) ** .5); d = d * d * (3 - 2 * d)
            px[x, y] = tuple(round(a[i] + (b[i] - a[i]) * d) for i in range(3))
    return im.convert("RGBA")
G = ground()
def draw(width, test):
    im = G.copy(); w = round(S * width); h = round(w * logo.height / logo.width)
    y = round((S - h) / 2 - (S * .085 if test else S * .01))
    im.alpha_composite(logo.resize((w, h), Image.LANCZOS), ((S - w) // 2, y))
    if test:
        d = ImageDraw.Draw(im); t, b = round(S * .70), round(S * .86); d.rectangle((0, t, S, b), fill=(0xF7, 0x90, 0x09, 255))
        f = ImageFont.truetype(sys.argv[1], round(S * .135)); d.text((S / 2, (t + b) / 2), "TEST", font=f, fill=(0x10, 0x14, 0x18, 255), anchor="mm")
    return im.convert("RGB")
for tag, test in (("", False), ("-test", True)):
    plain, mask = draw(.84, test), draw(.67, test)
    for name, im, n in (("icon-192", plain, 192), ("icon-512", plain, 512), ("maskable-192", mask, 192), ("maskable-512", mask, 512), ("apple-touch-icon", plain, 180)):
        im.resize((n, n), Image.LANCZOS).save(os.path.join(out, name + tag + ".png"), optimize=True)
