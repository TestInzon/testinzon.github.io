# The little pictures of the games' own music (v2.238.0): 32 x 32 squares, drawn
# here, four screen dots each, like the six beside them. python3 tools/music-art.py
from PIL import Image, ImageDraw
import os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "music", "art")
def new(bg):
    im = Image.new("RGB", (32, 32), bg); return im, ImageDraw.Draw(im)
def save(im, name): im.resize((128, 128), Image.NEAREST).save(os.path.join(OUT, name + ".png"), optimize=True)

# Race Day: a chequered flag over the road
im, d = new("#E2483D")
for x, y, w in ((1, 6, 5), (2, 11, 3), (24, 21, 5), (1, 17, 4)): d.rectangle((x, y, x + w - 1, y), fill="#FF8A7A")
d.rectangle((0, 25, 31, 31), fill="#2B2F3A")
for x in range(1, 32, 8): d.rectangle((x, 28, x + 3, 28), fill="#FACC15")
d.rectangle((8, 4, 9, 26), fill="#8A5A2B"); d.rectangle((8, 3, 9, 3), fill="#FACC15")
for i in range(6):
    dy = (0, 1, 1, 0, -1, -1)[i]
    for j in range(5):
        x, y = 10 + i * 3, 5 + j * 3 + dy
        d.rectangle((x, y, x + 2, y + 2), fill="#FFFFFF" if (i + j) % 2 else "#1B1E27")
save(im, "own-race")

# Stamp by Stamp: a wooden stamp and the mark it has just left
im, d = new("#FCE7C8")
for x, y in ((3, 4), (27, 6), (4, 14), (28, 15)): d.point((x, y), fill="#E9C48C")
d.rectangle((13, 2, 18, 3), fill="#C97B3C"); d.rectangle((12, 4, 19, 7), fill="#C97B3C"); d.rectangle((13, 4, 14, 5), fill="#EBA96A")
d.rectangle((14, 8, 17, 11), fill="#A65F28"); d.rectangle((9, 12, 22, 15), fill="#C97B3C"); d.rectangle((9, 12, 22, 12), fill="#EBA96A"); d.rectangle((9, 16, 22, 17), fill="#B3261E")
d.rectangle((9, 21, 22, 29), fill="#D9382E"); d.rectangle((10, 22, 21, 28), fill="#FCE7C8")
for x, y in ((12, 25), (13, 26), (14, 27), (15, 26), (16, 25), (17, 24), (18, 23)): d.rectangle((x, y - 1, x, y), fill="#D9382E")
for x in (5, 6, 25, 26): d.point((x, 19 if x in (5, 26) else 20), fill="#D9382E")
save(im, "own-stamp")

# Who Is It?: a mask at night, one eye on you
im, d = new("#1E1B4B")
d.ellipse((22, 2, 28, 8), fill="#FDE68A"); d.ellipse((20, 1, 26, 7), fill="#1E1B4B")
for x, y in ((3, 4), (9, 2), (15, 5), (30, 20), (2, 24), (28, 27)): d.point((x, y), fill="#C7D2FE")
d.rectangle((4, 12, 27, 17), fill="#A78BFA"); d.rectangle((3, 11, 7, 15), fill="#A78BFA"); d.rectangle((24, 11, 28, 15), fill="#A78BFA")
d.rectangle((5, 18, 13, 19), fill="#A78BFA"); d.rectangle((18, 18, 26, 19), fill="#A78BFA"); d.rectangle((7, 20, 11, 20), fill="#8B6FE8"); d.rectangle((20, 20, 24, 20), fill="#8B6FE8")
d.rectangle((3, 11, 5, 11), fill="#C4B5FD"); d.rectangle((26, 11, 28, 11), fill="#C4B5FD"); d.rectangle((6, 12, 25, 12), fill="#C4B5FD")
for x in (8, 19): d.rectangle((x, 14, x + 4, 17), fill="#0F0D2B")
d.rectangle((10, 14, 11, 16), fill="#FFFFFF"); d.rectangle((21, 14, 22, 16), fill="#FFFFFF"); d.point((11, 15), fill="#1E1B4B"); d.point((22, 15), fill="#1E1B4B")
for x, y in ((14, 23), (15, 22), (16, 22), (17, 23), (17, 24), (16, 25), (15, 26), (15, 28)): d.rectangle((x, y, x + 1, y), fill="#FACC15")
save(im, "own-hush")

# Home Sweet Shell: a small house in the evening, a shell for its window, a note from the chimney
im, d = new("#2C6E8F")
for x, y in ((3, 5), (12, 2), (27, 11), (2, 16)): d.point((x, y), fill="#BFE6F2")
for i in range(9): d.rectangle((15 - i, 8 + i, 16 + i, 8 + i), fill="#F2745F" if i % 3 else "#FF9C86")
d.rectangle((8, 17, 23, 27), fill="#FCE7C8"); d.rectangle((8, 17, 23, 17), fill="#E9C48C"); d.rectangle((0, 28, 31, 31), fill="#3FA36B"); d.rectangle((0, 28, 31, 28), fill="#6CCB8C")
d.rectangle((10, 21, 13, 27), fill="#8A5A2B"); d.point((13, 24), fill="#FACC15")
d.rectangle((17, 20, 21, 23), fill="#FF9FB5"); d.rectangle((18, 19, 20, 19), fill="#FF9FB5"); d.rectangle((18, 24, 20, 24), fill="#F2745F")
for x in (17, 19, 21): d.rectangle((x, 20, x, 22), fill="#FFD3DD")
d.rectangle((21, 8, 23, 13), fill="#C97B3C")
d.rectangle((25, 2, 25, 6), fill="#FACC15"); d.rectangle((26, 2, 28, 2), fill="#FACC15"); d.rectangle((28, 2, 28, 5), fill="#FACC15"); d.rectangle((24, 6, 25, 7), fill="#FACC15"); d.rectangle((27, 5, 28, 6), fill="#FACC15")
save(im, "own-house")

# Top Shelf: books by lamp light, one of them alight, a note over it
im, d = new("#4A2248")
for x, y in ((3, 5), (10, 9), (27, 3), (22, 8)): d.point((x, y), fill="#E8C6E0")
for x, w, h, c in ((3, 4, 13, "#3D5FA8"), (7, 3, 11, "#B23A3A"), (10, 4, 14, "#3F8A55"), (19, 4, 12, "#7A4AA6"), (23, 3, 14, "#2A8290"), (26, 3, 11, "#B0702A")):
    d.rectangle((x, 26 - h, x + w - 1, 25), fill=c); d.rectangle((x, 28 - h, x + w - 1, 28 - h), fill="#F0C35A"); d.rectangle((x, 23, x + w - 1, 23), fill="#F0C35A")
d.rectangle((15, 10, 17, 23), fill="#FACC15"); d.rectangle((15, 12, 17, 12), fill="#FFF6D6"); d.rectangle((15, 21, 17, 21), fill="#FFF6D6")
d.rectangle((1, 26, 30, 28), fill="#A9653A"); d.rectangle((1, 26, 30, 26), fill="#D08C58"); d.rectangle((1, 29, 30, 29), fill="#5A2F17")
d.rectangle((16, 2, 16, 6), fill="#FFF6D6"); d.rectangle((17, 2, 19, 2), fill="#FFF6D6"); d.rectangle((19, 2, 19, 5), fill="#FFF6D6"); d.rectangle((15, 6, 16, 7), fill="#FFF6D6"); d.rectangle((18, 5, 19, 6), fill="#FFF6D6")
save(im, "own-library")
