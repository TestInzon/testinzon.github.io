"""reef.py OUTDIR [name ...]: what grows and lies on the reef of the world of 13 Pages: corals, anemones, sea grass, rocks, a stone arch and the clams with the
pearls. Shapes of our own, drawn here. The owner, 28 Dec 2026: "make the ground underneath feel like there's like troughs", "some anemone because it feels like
Australia", "No like octopus or things like that".
y up, standing on 0, in metres. Corals are painted pale: each one that stands there gets a colour of its own (reef3d.js). kind (0 to 255): how far a point gives way to
the swell. The files are those of the fish (../fish/fish.py) and are read by the same reader."""
import sys, os, math, json, gzip, struct
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', d) for d in ('boats', 'fish')]
import numpy as np, bpy, boat
from fish import ball; boat.ball = ball
from fish import hexc, smooth, mix, curve, rnd, Mesh, sheet, light, TAU
from mathutils.bvhtree import BVHTree
from mathutils import Vector, noise
PARTS = {}
def part(name, faces, lite, reach=.6, close=False):
    def go(f): PARTS[name] = (f, faces, lite, reach, close); return f
    return go
def tube(M, P, R, C, n=8, k=0, cap=True, inside=False): # a round branch along P; R, C, k one for each point or one for all
    P = np.array(P, float); m = len(P); R = np.broadcast_to(R, m); k = np.broadcast_to(k, m); C = np.broadcast_to(C, (m, 3)); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; u = np.cross(T[0], [0, 0, 1] if abs(T[0][2]) < .9 else [1, 0, 0]); V = []; K = []; Q = []
    for i in range(m):
        u = u - T[i] * u.dot(T[i]); u /= np.linalg.norm(u); w = np.cross(T[i], u); a = np.linspace(0, TAU, n, endpoint=False); V += list(P[i] + R[i] * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w)); K += [k[i]] * n; Q += [C[i]] * n
    F = sheet(m, n, True)
    if cap: V.append(P[-1] + T[-1] * R[-1] * .8); Q.append(C[-1]); K.append(k[-1]); e = (m - 1) * n; F += [[e + i, len(V) - 1, e + (i + 1) % n] for i in range(n)]
    add(M, V, Q, F, K, inside)
def add(M, V, C, F, K, inside=False): # every piece looks outwards, but for the inside of a pipe
    V = np.asarray(V, float); F = np.asarray(F, int); o = V.mean(0); vol = np.einsum('ij,ij->', np.cross(V[F[:, 0]] - o, V[F[:, 1]] - o), V[F[:, 2]] - o); F = F[:, ::-1] if (vol < 0) != inside else F; M.V.append(V); M.C.append(np.broadcast_to(np.asarray(C, float), V.shape)); M.F.append(np.asarray(F, int) + M.n); M.K.append(np.broadcast_to(np.asarray(K, float), len(V))); M.n += len(V)
def dirs(n, up=.25, seed=0): # n ways out and up, evenly spread
    return [np.array([math.cos(a) * r, y, math.sin(a) * r]) for i in range(n) for y in [up + (1 - up) * ((i + .5) / n)] for r in [math.sqrt(max(0, 1 - y * y))] for a in [i * 2.39996 + seed]]
LOW, TIP = hexc('#c9b6ae'), hexc('#ffffff')

@part('stag', 2600, 520)
def stag(M): # a bush of antlers
    def grow(p, d, l, r, lvl, s):
        q = [p + d * l * t + np.array([0, .10 * l * t * t, 0]) for t in (0, .33, .66, 1)]; h = lambda y: mix(LOW, TIP, smooth(.05, .62, y) * (.7 if lvl < 2 else 1)); tube(M, q, [r, r * .92, r * .82, r * (.5 if lvl == 2 else .74)], [h(a[1]) for a in q], 7, [min(26, a[1] * 30) for a in q], True)
        if lvl == 2: return
        for i in range(3 if lvl else 3): a = i * 2.1 + s * 1.7; side = np.cross(d, [math.cos(a), .3, math.sin(a)]); side /= np.linalg.norm(side); e = d * .72 + side * .62 + np.array([0, .34, 0]); e /= np.linalg.norm(e); grow(q[2 + (i > 0)] * .98, e, l * (.72 - .06 * i), r * .74, lvl + 1, s * 1.3 + i)
    for i, d in enumerate(dirs(7, .42, .4)): grow(np.array([d[0] * .10, -.03, d[2] * .10]), d, .30 + .05 * rnd(i), .042, 0, i + 1.)
@part('table', 2200, 420, .5)
def table(M): # a wide plate on a foot, its top full of small fingers
    tube(M, [[0, -.05, 0], [.02, .12, 0], [.03, .28, .01], [.02, .37, .02]], [.15, .085, .10, .22], [LOW * .8] * 4, 12, 0, False); nr, na = 9, 44; V = []; C = []
    for side in (1, 0):
        for i in range(nr):
            for j in range(na): a = TAU * j / na; R = .78 * (1 + .10 * math.sin(3 * a + 1) + .06 * math.sin(7 * a) + .03 * math.sin(17 * a)); r = i / (nr - 1); y = .36 + .13 * r**1.6 + .02 * math.sin(5 * a) * r + (.045 * (1 - r**6) if side else -.0); V.append([math.cos(a) * R * r, y, math.sin(a) * R * r]); C.append(mix(LOW, TIP, .35 + .65 * smooth(.5, 1, r)) * (1 if side else .72))
    n = nr * na; F = [f[::-1] for f in sheet(nr, na, True)] + [[n + i for i in f] for f in sheet(nr, na, True)] + [f for j in range(na) for a, b in [((nr - 1) * na + j, (nr - 1) * na + (j + 1) % na)] for f in ([a, n + a, b], [b, n + a, n + b])]; add(M, V, C, F, 0)
    for i in range(130): r = .74 * math.sqrt((i + .5) / 130); a = i * 2.39996; b = r / .78; y = .40 + .13 * b**1.6; x = np.array([math.cos(a) * r, y, math.sin(a) * r]); h = .05 + .035 * rnd(i); tube(M, [x, x + [math.cos(a) * .012, h, math.sin(a) * .012]], [.019, .011], [mix(LOW, TIP, .6), TIP], 5)
@part('brain', 2600, 420, .4)
def brain(M): # a dome of winding furrows
    nu, nv = 40, 80; V = []; C = []
    for i in range(nu):
        for j in range(nv):
            th = .60 * math.pi * i / (nu - 1); a = TAU * j / nv; d = np.array([math.sin(th) * math.cos(a), math.cos(th), math.sin(th) * math.sin(a)]); p = Vector(d * 3.1); w = math.sin(9 * noise.noise(p) + 5 * noise.noise(p * 1.9 + Vector((3, 1, 7)))); g = smooth(-.35, .55, w); R = .40 * (1 + .05 * noise.noise(Vector(d * 1.3))) + .022 * g; V.append(d * R * [1, .86, 1] + [0, .075, 0]); C.append(mix(LOW * .70, TIP, g))
    add(M, V, C, [f[::-1] for f in sheet(nu, nv, True)], 0)
@part('fan', 1900, 460, .3)
def fan(M): # a net of fine twigs in one plane, it bends with the swell
    def grow(p, a, l, r, lvl, s):
        q = []; x = np.array(p, float); b = a
        for t in range(4): q.append(x.copy()); x = x + np.array([math.sin(b), math.cos(b), .06 * math.sin(s * 3 + t)]) * l / 3; b += .16 * math.sin(s * 5.1 + t)
        tube(M, q, np.linspace(r, r * .7, 4), [mix(LOW, TIP, smooth(0, .8, v[1])) for v in q], 6, [min(255, 230 * (max(0, v[1]) / .95)**1.5) for v in q])
        if lvl == 5: return
        for k, e in enumerate((-.42, .36) if lvl else (-.62, -.05, .55)): grow(q[-1] * .999, b + e + .12 * math.sin(s * 7 + k), l * .86, r * .76, lvl + 1, s * 1.37 + k * 2.1)
    grow((0, -.04, 0), 0, .20, .030, 0, 1.)
@part('pipes', 1500, 380, .5)
def pipes(M): # a family of open pipes
    for i, (x, z, h, r) in enumerate(((0, 0, .72, .095), (.19, .06, .52, .080), (-.16, .10, .60, .085), (.05, -.19, .44, .075), (-.12, -.13, .34, .065), (.17, -.13, .29, .06))):
        ln = np.array([x * .5, 0, z * .5]); P = [np.array([x, -.04, z]) + ln * t * t + [0, (h + .04) * t, 0] for t in (0, .2, .45, .7, .9, 1)]; R = [r * .72, r * .80, r * .92, r, r * 1.10, r * 1.08]; tube(M, P, R, [mix(LOW, TIP, t) for t in (0, .2, .45, .7, 1, 1)], 14, [70 * t * t for t in (0, .2, .45, .7, .9, 1)], False)
        q = P[::-1]; tube(M, [q[0], q[1] * 1, q[2]], [r * .92, r * .86, r * .7], [LOW * .8, LOW * .45, LOW * .25], 14, [70, 57, 34], False, True); a = np.linspace(0, TAU, 14, endpoint=False)
        T = P[-1] - P[-2]; T /= np.linalg.norm(T); u = np.cross(T, [0, 0, 1]); u /= np.linalg.norm(u); w = np.cross(T, u); o = [P[-1] + r * k * (np.cos(b) * u + np.sin(b) * w) + T * .012 * (k > 1) for k in (1.08, .92) for b in a]; add(M, o, TIP, [g for j in range(14) for g in ([j, 14 + j, (j + 1) % 14], [(j + 1) % 14, 14 + j, 14 + (j + 1) % 14], [j, (j + 1) % 14, 14 + j], [(j + 1) % 14, 14 + (j + 1) % 14, 14 + j])], 70)
@part('anemone', 3000, 700, .25)
def anemone(M): # a short stem and a crown of soft fingers with round tips
    a = np.linspace(0, TAU, 20, endpoint=False); P = [(.20, -.03), (.17, .05), (.18, .12), (.24, .17), (.20, .195), (.08, .19), (.0, .185)]; V = [[r * math.cos(b) * (1 + .05 * math.sin(5 * b)), y, r * math.sin(b)] for r, y in P for b in a]; add(M, V, np.repeat([hexc(c) for c in ('#b98f8a', '#c79a92', '#cfa39a', '#d8b0a4', '#c49c92', '#9c7a78', '#8a6a6c')], 20, 0), [f[::-1] for f in sheet(7, 20, True)], 0)
    n = 74
    for i in range(n):
        r = .055 + .18 * math.sqrt((i + .5) / n); b = i * 2.39996; out = r / .235; l = .25 + .06 * rnd(i) - .05 * (1 - out); d = np.array([math.cos(b), 0, math.sin(b)]); p = d * r + [0, .175 - .02 * (out > .9), 0]; q = [p + d * l * (.10 + .75 * out) * t**1.3 + np.array([0, l * (t - .42 * out * t * t), 0]) for t in (0, .3, .6, .85, 1)]
        tube(M, q, [.017, .016, .0145, .0175, .0165], [hexc('#d9c6b4'), hexc('#ece0cf'), hexc('#fbf4e8'), hexc('#ffffff'), hexc('#ffffff')], 6, [int(255 * t**1.4) for t in (0, .3, .6, .85, 1)])
@part('grass', 420, 150, .3)
def grass(M): # a tuft of sea grass
    for i in range(17):
        r = .15 * math.sqrt(rnd(i)); b = i * 2.39996; h = .34 + .40 * rnd(i + 40); d = np.array([math.cos(b), 0, math.sin(b)]); s = np.array([-d[2], 0, d[0]]); V = []; C = []; K = []
        for t in (0, .3, .6, .85, 1): c = d * (r + .13 * t * t) + [0, h * t - .02, 0]; w = .013 * (1 - .75 * t**3); V += [c - s * w, c + s * w]; C += [mix(LOW * .8, TIP, t)] * 2; K += [255 * t**1.5 * h / .74] * 2
        F = [g for k in range(4) for g in ([2 * k, 2 * k + 1, 2 * k + 2], [2 * k + 1, 2 * k + 3, 2 * k + 2])]; add(M, V, C, F, K)
def shell(M, up): # half a clam: wide in x, the hinge at z 0, its mouth at z .62; ribs that end in a wavy lip
    nu, nv = 14, 66; V = []; C = []; ys = 1 if up else -1; lip = lambda a: .058 * math.cos(a * 7 * 2)
    for side in (0, 1):
        for i in range(nu):
            for j in range(nv):
                t = i / (nu - 1); a = -.5 * math.pi * 1.04 + math.pi * 1.04 * j / (nv - 1); rib = math.cos(a * 14); r = t**.80; R = .60 + .07 * math.cos(a) ** 2 + .020 * rib * t; x = math.sin(a) * R * .92 * r; z = (math.cos(a) * R * r) * 1.02 + .0; y = .245 * (1 - r**2.3) * (1 - .25 * math.sin(a)**2) + .022 * rib * t * (1 - t) * 2 + lip(a) * ys * t**5 * math.cos(a)**.5 if math.cos(a) > 0 else 0
                y = y * ys - (.020 * ys if side else 0); V.append([x, y, z]); C.append(mix(hexc('#b9a68f'), hexc('#efe4d2'), .5 + .5 * rib) * (1 - .18 * (math.sin(t * 34) > .6)) if not side else mix(hexc('#fff6ee'), hexc('#e9d9ee'), t))
    n = nu * nv; f = np.array(sheet(nu, nv)); f = f if not up else f[:, ::-1]; F = list(f) + list(f[:, ::-1] + n)
    for j in range(nv - 1): a, b = (nu - 1) * nv + j, (nu - 1) * nv + j + 1; F += [[a, b, n + a], [b, n + b, n + a], [a, n + a, b], [b, n + a, n + b]]
    add(M, V, C, F, 0)
@part('clam-top', 2300, 520, .5)
def clamtop(M): shell(M, True)
@part('clam-low', 3300, 760, .5)
def clamlow(M): # with the soft blue mantle along the lip and a cushion for the pearl
    shell(M, False); nv = 60; P = []; V = []; C = []
    for j in range(nv): a = -1.50 + 3.0 * j / (nv - 1); P.append([math.sin(a) * .55, .020 + .058 * -math.cos(a * 14) * math.cos(a), .06 + math.cos(a) * .53])
    tube(M, P, [.050 * math.sin(math.pi * (j + .6) / nv)**.4 for j in range(nv)], [mix(hexc('#2f7fd6'), hexc('#49d6c8'), .5 + .5 * math.sin(j * 1.9)) for j in range(nv)], 8, 30)
    for i in range(12):
        for j in range(24): th = .5 * math.pi * i / 11; a = TAU * j / 24; V.append([.27 * math.sin(th) * math.cos(a), -.085 + .085 * math.cos(th) * (1 - .55 * math.exp(-(math.sin(th) / .32)**2)), .30 + .20 * math.sin(th) * math.sin(a)]); C.append(mix(hexc('#ffd9dc'), hexc('#f3a9bf'), math.sin(th)))
    add(M, V, C, [f[::-1] for f in sheet(12, 24, True)], 0)
def lump(M, balls, vox, seed, foot=True): # stones grown together out of balls [x, y, z, r], rough, with pink and violet crusts and sand at the foot
    vs, fs, n = [], [], 0; me = bpy.data.meshes.new('l'); import bmesh; bm = bmesh.new()
    for b in balls: g = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=b[3])['verts']; bmesh.ops.translate(bm, verts=g, vec=b[:3])
    bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new('l', me); bpy.context.collection.objects.link(ob); m = ob.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; s = ob.modifiers.new('s', 'SMOOTH'); s.iterations = 3; q = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); q.calc_loop_triangles(); V = np.array([v.co[:] for v in q.vertices]); N = np.array([v.normal[:] for v in q.vertices]); F = np.array([t.vertices[:] for t in q.loop_triangles]); bpy.data.objects.remove(ob); C = []
    big = max(b[3] for b in balls)
    for i in range(len(V)):
        p = Vector(V[i] / big * 1.25) + Vector((seed, 0, 0)); a = noise.fractal(p * 1.6, 1., 2., 4); r = 1 - abs(noise.noise(p * 2.7)) * 2; V[i] += N[i] * big * (.10 * a + .06 * r); k = noise.noise(p * 1.9 + Vector((9, 4, 2))); up = N[i][1]; c = mix(hexc('#8d8078'), hexc('#c8b69c'), smooth(-.5, .8, up + a * .6)); c = mix(c, hexc('#b5739a'), .62 * smooth(.12, .34, k)); c = mix(c, hexc('#7b86b8'), .50 * smooth(.14, .36, -k)); c = mix(c, hexc('#8fae7a'), .40 * smooth(.28, .5, noise.noise(p * 3.7)) * max(0, up)); C.append(c * (.80 + .35 * smooth(-.35, .4, r - .3)))
    C = np.array(C)
    if foot: C = np.array([mix(c, hexc('#eadcb8'), .75 * (1 - smooth(.0, .35, y + .08 * noise.noise(Vector((x * 2, z * 2, seed)))))) for c, (x, y, z) in zip(C, V)])
    add(M, V, C, F, 0)
ROCKS = {'rock-a': [[0, .3, 0, 1.0], [.9, .2, .3, .75], [-.7, .15, .5, .7], [.1, .9, -.2, .62], [-.3, .2, -.8, .6]], 'rock-b': [[0, .5, 0, .8], [.1, 1.4, .1, .66], [-.1, 2.2, 0, .50], [.7, .3, .2, .6], [-.6, .2, -.3, .55]],
  'arch': [[-3.3, .3, 0, 1.25], [-3.25, 1.7, .1, 1.0], [-2.85, 3.0, 0, .92], [-1.9, 4.05, -.1, .88], [-.6, 4.6, 0, .86], [.75, 4.6, .1, .88], [2.0, 4.0, .05, .92], [2.95, 2.9, 0, .98], [3.35, 1.6, -.1, 1.05], [3.4, .3, 0, 1.35], [-4.3, .1, .6, .9], [4.4, .1, -.5, .9]]}
@part('rock-a', 1500, 380, 1.2, True)
def rocka(M): lump(M, ROCKS['rock-a'], .11, 1.7)
@part('rock-b', 1500, 380, 1.2, True)
def rockb(M): lump(M, ROCKS['rock-b'], .11, 6.1)
@part('arch', 4200, 1100, 2.5, True)
def arch(M): lump(M, ROCKS['arch'], .20, 12.3)
NICHES = [[-1.32, .62], [-1.32, 1.20], [-1.32, 1.78]] + [[-1.32 * math.cos(math.pi * (i + 1) / 7), 2.16 + 1.12 * math.sin(math.pi * (i + 1) / 7)] for i in range(6)] + [[1.32, 1.78], [1.32, 1.20], [1.32, .62]]      # the same twelve stand in reef-core.js
def column(M, x, y0, y1, w, d, col): # square with soft edges, cut often enough to take the light
    a = np.linspace(0, TAU, 28, endpoint=False); f = lambda t: np.sign(np.round(t, 9)) * np.abs(t)**.28; V = [[x + w * float(f(math.cos(b))), y, d * float(f(math.sin(b)))] for y in np.linspace(y0, y1, 15) for b in a]; M.add(V, col, sheet(15, 28, True), 0)
def hollows(M, n=20, few=False): # the twelve, on both sides. few: cut coarsely by hand for weak devices, for thinned out by a program they turn into torn stars
    GOLD, SHADE = hexc('#eab23c'), hexc('#d9cdbb'); P = [(.150, .236, GOLD), (.158, .262, GOLD), (.140, .275, GOLD * 1.05), (.122, .264, GOLD * .85), (.108, .254, SHADE * .7), (.06, .253, SHADE * .55), (0, .253, SHADE * .5)]
    if few: P = [(.156, .236, GOLD * .9), (.142, .275, GOLD), (.110, .254, GOLD * .7), (.108, .254, SHADE * .6)]
    m = len(P); a = np.linspace(0, TAU, n, endpoint=False)
    for x, y in NICHES:
        for z in (1, -1):
            V = [[x + r * math.cos(b), y + r * math.sin(b), z * h] for r, h, c in P for b in a]; F = list(sheet(m, n, True)) + ([[(m - 1) * n, (m - 1) * n + i, (m - 1) * n + i + 1] for i in range(1, n - 1)] if few else [])
            V = np.array(V); F = [f if np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]])[2] * z > 0 or abs(np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]])[2]) < 1e-9 else f[::-1] for f in F]
            k = M.n; M.V.append(V); M.C.append(np.repeat([c for r, h, c in P], n, 0)); M.F.append(np.array(F) + k); M.K.append(np.zeros(len(V))); M.n += len(V)
@part('gate', 5200, 700, .6)
def gate(M, few=False): # white stone with twelve round hollows, a golden rim about each, sunk into the stone (pillars and arch are equally deep, or the rims hang before the pillars): the pearls are brought to it
    STONE, SHADE, GOLD = hexc('#f6efe2'), hexc('#d9cdbb'), hexc('#eab23c')
    for s in (-1, 1): boat.box(M, (s * 1.32, .10, 0), (.86, .26, .80), '#e6dac6', .06); boat.box(M, (s * 1.32, .29, 0), (.70, .16, .64), '#f6efe2', .05); column(M, s * 1.32, .32, 2.14, .23, .244, STONE); boat.box(M, (s * 1.32, 2.16, 0), (.62, .12, .54), '#eab23c', .05); boat.box(M, (s * 1.32, .40, 0), (.53, .06, .55), '#eab23c', .03)
    n = 48; A = [math.pi * i / (n - 1) for i in range(n)]; V = []; C = []; prof = [(-.23, -.20), (-.23, .20), (-.17, .245), (.17, .245), (.23, .20), (.23, -.20), (.17, -.245), (-.17, -.245)]
    for a in A:
        for r, z in prof: R = 1.32 + r; V.append([-R * math.cos(a), 2.20 + (1.16 + r) * math.sin(a), z]); C.append(STONE if abs(r) > .2 else SHADE * .5 + STONE * .5)
    F = [f for i in range(n - 1) for j in range(8) for p, q in [(i * 8 + j, i * 8 + (j + 1) % 8)] for f in ([p, q, p + 8], [q, q + 8, p + 8])]; add(M, V, C, F, 0)
    if not few: hollows(M)
    boat.ball(M, np.array([0, 3.60, 0]), .115, GOLD, (1, 1.25, 1), 12, 16)
@part('stand', 5600, 1600, .5)
def stand(M): # by the water in a village: two glass helmets on a shelf, for whoever has no fins, and a sign with a shell and a pearl. Its front looks along +z
    W, WARM, DEEP, NAVY, CREAM, GOLD = '#dda468', '#ecc189', '#a8703f', '#174a8c', '#fff5e3', '#eab23c'
    for x in (-.78, .78): boat.box(M, (x, .86, -.12), (.10, 1.80, .10), W, .03); boat.box(M, (x, .05, 0), (.14, .10, .62), DEEP, .03); boat.ball(M, np.array([x, 1.80, -.12]), .075, hexc(GOLD), (1, 1, 1), 10, 14)
    for y, d in ((.34, .44), (.74, .50)):
        for i in range(3): boat.box(M, (0, y, -.16 + i * d / 3.1), (1.62, .045, d / 3.4), WARM if i % 2 else W, .015)
    boat.box(M, (0, 1.52, -.10), (1.42, .46, .06), NAVY, .06); boat.box(M, (0, 1.52, -.072), (1.30, .35, .03), CREAM, .04)
    for x in (-.38, .38):
        boat.ball(M, np.array([x, 1.03, .0]), .215, hexc('#bfe6f2'), (1, .98, 1), 18, 26); boat.ball(M, np.array([x - .075, 1.10, .16]), .048, hexc('#ffffff'), (1.3, .8, .5), 8, 10); boat.ring(M, (x, .815, 0), .165, .038, GOLD, 'y', 28, 9); boat.ring(M, (x, .872, 0), .172, .016, '#b9812a', 'y', 28, 7); boat.ball(M, np.array([x, 1.245, 0]), .034, hexc('#b9812a'), (1, .8, 1), 8, 12)
    for k in range(3): boat.ring(M, (-.40, .40 + .05 * k, 0), .16 - .008 * k, .026, '#e9d6a8', 'y', 24, 7)      # a coil of rope, a pair of fins
    for x in (.24, .50): boat.box(M, (x, .385, .04), (.17, .035, .30), '#26a69a', .017); boat.box(M, (x, .41, -.12), (.11, .07, .12), '#1d7f78', .03)
    n = 9; fan_ = [math.pi * (i / (n - 1)) for i in range(n)]      # the shell on the sign, its pearl before it
    for a in fan_: d = np.array([math.cos(a), math.sin(a), 0]); tube(M, [np.array([0, 1.41, -.045]) + d * .02, np.array([0, 1.41, -.040]) + d * .13, np.array([0, 1.41, -.048]) + d * .215], [.012, .030, .036], [hexc('#ff9db2'), hexc('#ffb7c4'), hexc('#ffd6dc')], 8)
    boat.ball(M, np.array([0, 1.435, -.020]), .052, hexc('#fffaf4'), (1, 1, 1), 12, 16)
    for s_ in (-1, 1):
        for k in range(2): boat.ring(M, (s_ * (.36 + .13 * k), 1.47 + .09 * k, -.052), .034 + .012 * k, .008, '#2f8fd6', 'z', 20, 6)
def gate_(M, f, **k): # its boards are boat.py's
    class Own(Mesh):
        def add(m, V, C, F, kind): add(m, V, C, F, 0)
    b = Own(); f(b, **k); M.V, M.C, M.F, M.K, M.n = b.V, b.C, b.F, b.K, b.n
def sky(V, F, reach): # how much light from above each point gets
    tree = BVHTree.FromPolygons([tuple(v) for v in V], [tuple(int(i) for i in f) for f in F]); N = np.zeros_like(V); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for k in range(3): np.add.at(N, F[:, k], fn)
    N /= np.linalg.norm(N, axis=1)[:, None] + 1e-12; n = 30; D = [np.array([math.sqrt(1 - y * y) * math.cos(i * 2.39996), y, math.sqrt(1 - y * y) * math.sin(i * 2.39996)]) for i in range(n) for y in [1 - 1.35 * (i + .5) / n]]; out = np.ones(len(V))
    for i in range(len(V)):
        h = w = 0; o = Vector(V[i] + N[i] * .012 * reach)
        for d in D:
            c = d.dot(N[i]); 
            if c <= .05: continue
            w += c; hit = tree.ray_cast(o, Vector(d), reach)
            if hit[0] is not None: h += c * (1 - hit[3] / reach * .7)
        out[i] = 1 - h / max(w, 1e-6) if w else .6
    return out
def write(name, out):
    f, full, lite, reach, close = PARTS[name]; M = Mesh(); f(M) if name not in ('gate', 'stand') else gate_(M, f); V, C, F, K = M.done(); F = np.array([t for t in F if len({tuple(np.round(V[i], 5)) for i in t}) == 3]); s = max(1., np.abs(V).max() / 3.9); A = sky(V, F, reach); A = np.maximum(A, .72) if name == 'gate' else A; C = np.clip(C * (.45 + .55 * A)[:, None], 0, 1)
    for tag, want in (('', full), ('-lite', lite)):
        v, c, fa, kk = light(V, C, F, K, min(1., want / len(F)))
        if name == 'gate' and tag: # the stone thinned out, the hollows cut anew
            g = Mesh(); gate_(g, f, few=True); v, c, f_, kk = g.done(); f_ = np.array([t for t in f_ if len({tuple(np.round(v[i], 5)) for i in t}) == 3]); c = np.clip(c * (.45 + .55 * np.maximum(sky(v, f_, reach), .72))[:, None], 0, 1); v, c, fa, kk = light(v, c, f_, kk, min(1., want / len(f_))); h = Mesh(); hollows(h, 10, True); q = h.done(); fa = np.concatenate([fa, np.asarray(q[2]) + len(v)]); v, c, kk = np.concatenate([v, q[0]]), np.concatenate([c, q[1] * .9]), np.concatenate([kk, q[3]])
        info = dict(v=1, name=name, s=round(s, 4), high=round(float(v[:, 1].max()), 3), pts=len(v), tris=len(fa)); h = json.dumps(info, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
        raw = b'FSH1' + struct.pack('<I', len(h)) + h + np.round(v / s * 8000).astype('<i2').tobytes() + (b'\0\0' if len(v) % 2 else b'') + np.c_[np.round(np.clip(c, 0, 1) * 255), np.clip(kk, 0, 255)].astype(np.uint8).tobytes() + fa.astype('<u2').tobytes()
        os.makedirs(out, exist_ok=True); open(f'{out}/{name}{tag}.fish', 'wb').write(raw); z = gzip.compress(raw, 9, mtime=0); open(f'{out}/{name}{tag}.fish.gz', 'wb').write(z); print(name + tag, len(F), len(v), len(fa), len(z) // 1024, 'kB')
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for n in sys.argv[2:] or PARTS: write(n, sys.argv[1])
