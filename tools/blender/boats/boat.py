"""boat.py OUTDIR [name ...]: the two rental boats of the world of 13 Pages, drawn here: a sailboat for three, a launch for six (the owner, 28 Dec 2026: "Maybe some
can be like the six people boat, or some can be like the three people boat, like a sailboat"). The bow points along +z, y up, the water at y 0, in metres; where people
sit and what they hold stands in boat3d.js. Parts that move are files of their own: sail-cloth (turns round the mast), sail-tiller, six-wheel. Made with fish.py's own tools."""
import sys, os, json, gzip, struct, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fish'))
import numpy as np, bpy
from fish import Mesh, sheet, hexc, smooth, mix, curve, ball, shade, TAU
WOOD, WARM, DEEP, CREAM, BLUE, NAVY, GOLD, RED, ROPE = '#dda468', '#ecc189', '#a8703f', '#fff5e3', '#0a62d0', '#174a8c', '#f2b52c', '#d9483b', '#e9d6a8'
class Solid(Mesh): # closed pieces always look outwards, however their faces were written
    def add(s, V, C, F, kind):
        V = np.asarray(V, float); F = np.asarray(F, int); e = {}
        for f in F:
            for a, b in ((0, 1), (1, 2), (2, 0)): k = tuple(sorted((tuple(np.round(V[f[a]], 4)), tuple(np.round(V[f[b]], 4))))); e[k] = e.get(k, 0) + 1
        if sum(n % 2 for n in e.values()) < len(e) * .02 and np.einsum('ij,ij->', np.cross(V[F[:, 0]], V[F[:, 1]]), V[F[:, 2]]) < 0: F = F[:, ::-1]
        Mesh.add(s, V, C, F, kind)
D = 1. # how finely everything is cut: 1, and less for phones
def cut(n, least=5): return max(least, int(round(n * D)))
def tube(M, P, r, col, n=10, cap=True, flat=1.):
    n = cut(n); P = np.array(P, float); m = len(P); r = np.broadcast_to(np.asarray(r, float), (m,)); V = []; d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; a = np.cross(d[0], [0, 1, 0] if abs(d[0][1]) < .9 else [1, 0, 0]); a /= np.linalg.norm(a)
    for i in range(m): a = a - d[i] * a.dot(d[i]); a /= np.linalg.norm(a); b = np.cross(d[i], a); V += [P[i] + (a * math.cos(p) + b * math.sin(p) * flat) * r[i] for p in np.linspace(0, TAU, n, endpoint=False)]
    F = sheet(m, n, True)
    if cap: V += [P[0], P[-1]]; k = m * n; F = F + [[k, i, (i + 1) % n] for i in range(n)] + [[k + 1, k - n + (i + 1) % n, k - n + i] for i in range(n)]
    M.add(V, hexc(col) if isinstance(col, str) else col, F, 0)
def box(M, at, size, col, r=.03, ry=0., rx=0.): # a board with soft edges
    s = np.array(size) / 2; r = min(r, *(s * .95)); V = []; nu, nv = 6 if D < 1 else 8, 12 if D < 1 else 20
    for i in range(nu):
        th = math.pi * (i / (nu - 1)); 
        for j in range(nv):
            p = TAU * j / nv; d = np.array([math.sin(th) * math.cos(p), math.cos(th), math.sin(th) * math.sin(p)]); q = np.sign(np.round(d, 6)) * (s - r) + d * r; V.append(q)
    V = np.array(V); c, n = math.cos(rx), math.sin(rx); V = V @ np.array([[1, 0, 0], [0, c, n], [0, -n, c]]); c, n = math.cos(ry), math.sin(ry); V = V @ np.array([[c, 0, -n], [0, 1, 0], [n, 0, c]]); M.add(V + np.array(at), hexc(col), sheet(nu, nv, True), 0)
def ring(M, at, R, r, col, axis='z', n=36, m=10, bands=None):
    V = []; C = []; n = cut(n, 14); m = cut(m)
    for i in range(n):
        a = TAU * i / n; c = np.array([math.cos(a), math.sin(a), 0]); col_ = hexc(col if not bands or (i * bands * 2 // n) % 2 == 0 else CREAM)
        for j in range(m): p = TAU * j / m; q = c * (R + r * math.cos(p)) + np.array([0, 0, r * math.sin(p)]); q = q if axis == 'z' else q[[2, 1, 0]] if axis == 'x' else q[[0, 2, 1]]; V.append(q + np.array(at)); C.append(col_)
    F = [[i * m + j, ((i + 1) % n) * m + j, i * m + (j + 1) % m] for i in range(n) for j in range(m)] + [[i * m + (j + 1) % m, ((i + 1) % n) * m + j, ((i + 1) % n) * m + (j + 1) % m] for i in range(n) for j in range(m)]; M.add(V, np.array(C), F, 0)
def both(V, F): return V, np.r_[np.array(F), np.array(F)[:, ::-1]]
RIM = [] # the line of the top edge, [along, half the width, how high]: inside it no water is drawn (boat3d.js, Lids)
def hull(M, L, beam, sheer, keel, paint, floor=.16, thick=.07, full=.62, nu=40):
    """L long; beam, sheer, keel: lines over 0 (stern) to 1 (bow)"""
    nu = cut(nu); v = np.array([0, .12, .25, .37, .48, .58, .67, .75, .799, .807, .821, .829, .834, .846, .90, .954, .966, 1] if D == 1 else [0, .2, .4, .58, .72, .833, .847, .954, .966, 1]); nv = len(v); t = np.linspace(0, 1, nu); t = t + .06 * np.sin(t * TAU) * -.5; B = curve(beam, t); S = curve(sheer, t); K = curve(keel, t); z = (t - .5) * L
    def side(sg, inn): 
        P = []
        for i in range(nu): a = v * math.pi / 2; x = np.maximum(B[i] - inn, 0) * np.sin(a)**full; y = K[i] + inn * .8 + (S[i] - K[i] - inn * .8) * (1 - np.cos(a))**.86; P.append(np.stack([sg * x, y, np.full(nv, z[i] - inn * smooth(.86, 1, t[i]) * 2 + inn * (1 - smooth(0, .04, t[i])))], 1))
        return np.concatenate(P)
    # closed all round (the owner, 2 Jan 2027: "boat looks like I can see water through a little bit of it"): inside, the two sides meet in the middle where the beam has run out, a board lies on
    # the top edge from the outer side to the inner one, also across the stern, and the stem closes the bow. The rail only lies on it. tests/check-v2-hulls.js looks through each from all round
    def strip(a, b, col, up): # between two lines of points, looking the way `up` says
        a, b = np.array(a, float), np.array(b, float); n = len(a); Q = np.r_[a, b]; f = np.array([t_ for i in range(n - 1) for t_ in ([i, i + 1, n + i], [i + 1, n + i + 1, n + i])]); k = np.cross(Q[f[:, 1]] - Q[f[:, 0]], Q[f[:, 2]] - Q[f[:, 0]]); w_ = k @ np.array(up, float) < 0; f[w_] = f[w_][:, ::-1]; M.add(Q, hexc(col), f, 0)
    for sg in (1, -1):
        O = side(sg, 0); I = side(sg, thick); u = np.repeat(t, nv); w = np.tile(v, nu); F = np.array(sheet(nu, nv)); F = F if sg < 0 else F[:, ::-1]
        M.add(O, paint(u, w, O), F, 0); I[:, 1] = np.maximum(I[:, 1], floor - .02); plank = .5 + .5 * np.cos(w * TAU * 6); M.add(I, mix(np.broadcast_to(hexc(WARM), I.shape), np.broadcast_to(hexc(DEEP), I.shape), smooth(.93, 1, plank) * .55), F[:, ::-1], 0)
        e = np.arange(nu) * nv + nv - 1; strip(O[e], I[e], DEEP, (0, 1, 0)); strip([[0, S[0], z[0]], O[nv - 1]], [[0, S[0], z[0] + thick], I[nv - 1]], DEEP, (0, 1, 0)); r = np.arange(nv) + (nu - 1) * nv; strip(O[r], O[r] * [0, 1, 1], DEEP, (0, 0, 1))
    # the floor, boards from stern to bow
    m = cut(33, 13); V = []; C = []; nf = max(i for i in range(nu) if K[i] < floor - .02) + 1      # it ends where the keel has come up to it: before, a narrow plank went out through the bow
    for i in range(nf):
        a = np.arccos(np.clip(1 - np.clip((floor - K[i]) / max(.05, S[i] - K[i]), 0, 1)**(1 / .86), -1, 1)); h = max(.02, (B[i] - thick * .6) * math.sin(a)**full)
        for x in np.linspace(-1, 1, m): V.append([x * h, floor, z[i]]); g = abs(((x * h) / .23) % 1 - .5) * 2; C.append(mix(hexc(WOOD), hexc(DEEP), .55 * smooth(.86, .98, g)))
    M.add(V, np.array(C), sheet(nf, m), 0)
    # the board across the stern
    V = []; C = []
    for inn in (0, thick):
        for sg in (1, -1):
            for j in range(nv): a = v[j] * math.pi / 2; x = max(B[0] - inn, .01) * math.sin(a)**full; y = K[0] + inn * .8 + (S[0] - K[0] - inn * .8) * (1 - math.cos(a))**.86; V += [[sg * x, y, z[0] + inn], [0, y, z[0] + inn]]; q = np.array([[x, y, z[0]]]); C += [paint(np.zeros(1), v[j:j + 1], q)[0] if inn == 0 else hexc(WARM)] * 2
    F = []
    for k in range(4):
        o = k * nv * 2
        for j in range(nv - 1): p = o + j * 2; f = [[p, p + 1, p + 2], [p + 1, p + 3, p + 2]]; F += f if k in (0, 3) else [q[::-1] for q in f]
    M.add(V, np.array(C), F, 0)
    rail = [[B[i] - thick / 2, S[i] + .012, z[i]] for i in range(0, nu)]; rail = rail[:-1] + [[0, S[-1] + .015, z[-1] - .02]] + [[-x, y, zz] for x, y, zz in rail[:-1]][::-1]; tube(M, rail + [rail[0]], .052, DEEP, 9, False, .75)
    RIM.append([[round(float(x), 3) for x in (z[i], max(0, B[i] - thick * .5), S[i])] for i in range(0, nu, 1 if nu < 24 else 2)] + [[round(float(z[-1] - .02), 3), 0, round(float(S[-1]), 3)]]); return dict(t=t, B=B, S=S, z=z)
def bench(M, z, w, y=.40, deep=.42, col=WARM, pad=None, x=0): box(M, (x, y - .03, z), (w, .06, deep), col, .025); box(M, (x, .26, z), (w * .82, .22, .06), DEEP, .02); (box(M, (x, y + .035, z), (w * .94, .09, deep * .9), pad, .045) if pad else None)
def stripes(top, band, low, line=None):
    def f(u, w, P):
        y = P[:, 1]; c = np.broadcast_to(hexc(top), P.shape).copy(); g = .5 + .5 * np.cos(w * TAU * 7); c = c * (1 - .10 * smooth(.92, 1, g))[:, None]; c = mix(c, hexc(band), smooth(.835, .845, w) * (1 - smooth(.955, .965, w))); c = mix(c, hexc(low), 1 - smooth(.10, .115, y)); return mix(c, hexc(line or GOLD), smooth(.80, .806, w) * (1 - smooth(.822, .828, w)))
    return f
CORAL = '#ef6f5e'
PARTS = {}
def part(name):
    def d(g): PARTS[name] = g; return g
    return d
@part('sail')
def sail(M): # light, white and blue, one mast
    H = hull(M, 5.2, [(0, .72), (.2, .98), (.5, 1.10), (.78, .80), (.93, .34), (1, .02)], [(0, .70), (.35, .60), (.7, .72), (1, 1.10)], [(0, -.12), (.4, -.30), (.8, -.24), (.94, .02), (1, .55)], stripes(CREAM, BLUE, '#b9473c')); info = dict(mast=[0, 0, 1.02])
    bench(M, -1.72, 1.30, pad='#3b82d6'); bench(M, -.42, 1.92, pad='#3b82d6'); bench(M, 1.02, 1.55, y=.42, deep=.34)
    tube(M, [[0, .12, 1.02], [0, 2.6, 1.02], [0, 6.05, 1.02]], [.095, .080, .050], WOOD, 14); ball(M, np.array([0, 6.10, 1.02]), .075, hexc(GOLD)); ring(M, (0, .60, 1.02), .10, .03, DEEP, 'y', 20, 8)
    # the pennant, and a coil of rope
    V = [[0, 6.0 - .30 * (v + (1 - 2 * v) * .5 * u) + .03 * math.sin(u * 7), 1.02 - .04 - u * .85 ] for u in np.linspace(0, 1, 12) for v in np.linspace(0, 1, 5)]; V = [[.06 * math.sin(6 * (1.02 - p[2])) * (1.02 - p[2]), p[1], p[2]] for p in V]; V = np.array(V); F = np.array(sheet(12, 5)); M.add(V + [.009, 0, 0], hexc(CORAL), F, 0); M.add(V - [.009, 0, 0], hexc(CORAL), F[:, ::-1], 0)
    for k in range(3): ring(M, (.10, .19 + .05 * k, 1.62), .15 - .012 * k, .028, ROPE, 'y', 22, 7)
    tube(M, [[0, 6.0, 1.02], [0, 3.4, 1.95], [0, 1.12, 2.48]], .011, ROPE, 5); [tube(M, [[0, 5.2, 1.02], [s * .74, .74, 1.62]], .011, ROPE, 5) for s in (1, -1)]; [ball(M, np.array([s * x, .34, z]), .10, hexc('#f4f1e8'), (.8, 1.5, .8), cut(9), cut(12, 8)) for s in (1, -1) for z, x in ((-.9, 1.12), (.55, 1.13))]; return info
@part('sail-cloth')
def cloth(M): # round the mast at 0, 0; the boom goes back along -z, high enough to pass over every head
    y0, y1, l = 2.92, 5.85, 2.72; tube(M, [[0, y0 - .035, -.02], [0, y0 - .035, -l - .14]], [.062, .050], WOOD, 10); ball(M, np.array([0, y0 - .035, -l - .15]), .058, hexc(DEEP)); [ring(M, (0, y0 + (y1 - y0) * u, 0), .092 - .035 * u, .016, ROPE, 'y', 14, 6) for u in (.07, .27, .47, .67, .86)]; # the sail is laced to both: hoops round the mast, its foot on the boom
    nu, nv = cut(30), cut(16); V = []; C = []
    for i in range(nu):
        u = i / (nu - 1); y = y0 + (y1 - y0) * u; w = l * (1 - u)**.86 + .06
        for j in range(nv):
            k = j / (nv - 1); belly = .46 * math.sin(math.pi * k**.8) * math.sin(math.pi * min(1, .12 + u * .9))**.8 * (w / l)**.5; V.append([belly, y - .05 * k * (1 - u), -.05 - w * k]); c = hexc('#fffaf0'); c = mix(c, hexc(BLUE), float(smooth(.155, .16, u) * (1 - smooth(.25, .255, u)))); c = mix(c, hexc(GOLD), float(smooth(.285, .29, u) * (1 - smooth(.315, .32, u)))); C.append(np.asarray(c) * (1 - .06 * float(smooth(.9, 1, .5 + .5 * math.cos(u * TAU * 5)))))
    V = np.array(V); C = np.array(C); F = np.array(sheet(nu, nv)); V2 = V + np.array([.012, 0, 0]); M.add(V, C, F, 1); M.add(V2, C, F[:, ::-1], 1); return {}
@part('sail-tiller')
def tiller(M): # turns round 0, 0 at the stern: the rudder behind, the bar over the bench
    box(M, (0, .02, -.16), (.05, 1.0, .26), WOOD, .02); tube(M, [[0, .72, -.10], [0, .80, .28], [0, .84, .80]], [.036, .032, .030], DEEP, 10); ball(M, np.array([0, .845, .83]), .045, hexc(GOLD)); return {}
@part('six')
def six(M): # broad and steady, the wheel at the stern, room for five more
    hull(M, 7.4, [(0, 1.06), (.2, 1.30), (.55, 1.42), (.8, 1.10), (.94, .48), (1, .02)], [(0, .80), (.35, .66), (.7, .76), (1, 1.22)], [(0, -.20), (.4, -.34), (.8, -.28), (.94, .02), (1, .62)], stripes('#2f9e9a', CREAM, '#7a3b33'), nu=52)
    bench(M, -3.12, 1.75, pad='#f0a93a'); [bench(M, z, .82, pad='#f0a93a', x=s * .74) for z in (-.95, .62) for s in (1, -1)]; bench(M, 1.92, 1.60, pad='#f0a93a', deep=.40)
    # the stand with the wheel, a life ring on it, a lantern and a flag at the stern
    box(M, (0, .52, -2.02), (.62, .76, .26), CREAM, .06); box(M, (0, .93, -2.02), (.74, .07, .36), DEEP, .03); ring(M, (0, .52, -1.86), .20, .062, RED, 'z', 40, 12, 4); tube(M, [[0, .70, -2.14], [0, .84, -2.32]], .035, DEEP, 9)
    for x in (-.90, .90): box(M, (x, .838, -3.56), (.30, .045, .30), WARM, .018)      # a small board in each corner of the stern, on the rail: it carries the lantern and the flag's pole
    L = np.array([-.88, .845, -3.55]); box(M, L + [0, .03, 0], (.20, .05, .20), DEEP, .018); ball(M, L + [0, .17, 0], .115, hexc('#ffe9a8'), (1, 1.1, 1)); box(M, L + [0, .31, 0], (.21, .05, .21), DEEP, .02); ring(M, L + [0, .37, 0], .045, .012, DEEP, 'z', 16, 6)
    tube(M, [[.90, .75, -3.56], [.90, 2.75, -3.70]], [.034, .024], WOOD, 9); ball(M, np.array([.90, 2.78, -3.705]), .05, hexc(GOLD)); nu, nv = 18, 7; V = []      # one long pennant in one colour: no country's flag
    for i in range(nu):
        for j in range(nv): u = i / (nu - 1); v = j / (nv - 1); V.append([.90 + .11 * math.sin(u * 7) * u, 2.70 - .40 * (.5 + (v - .5) * (1 - .92 * u)) - .10 * u * u, -3.72 - 1.05 * u])
    V = np.array(V); F = np.array(sheet(nu, nv)); M.add(V + [.009, 0, 0], hexc(CORAL), F, 0); M.add(V - [.009, 0, 0], hexc(CORAL), F[:, ::-1], 0)
    for s in (1, -1):
        for z, x in ((-2.0, 1.40), (-.1, 1.50), (1.7, 1.30)): ball(M, np.array([s * x, .36, z]), .12, hexc('#f4f1e8'), (.8, 1.5, .8), cut(9), cut(12, 8)); 
    for k in range(3): ring(M, (.62, .20 + .055 * k, -1.62), .17 - .012 * k, .030, ROPE, 'y', 22, 7)
    return {}
@part('six-wheel')
def wheel(M): # turns round z at 0, 0, 0
    ring(M, (0, 0, 0), .27, .030, DEEP, 'z', 36, 9); ball(M, np.zeros(3), .062, hexc(GOLD), (1, 1, .7))
    for k in range(6): a = TAU * k / 6; d = np.array([math.cos(a), math.sin(a), 0]); tube(M, [d * .03, d * .36], [.016, .020], WOOD, 8)
    return {}
def made(name, d):
    global D
    D = d; M = Solid(); info = PARTS[name](M); V, C, F, K = M.done(); info = dict(info, rim=RIM.pop()) if RIM else info; F = np.array([f for f in F if len({tuple(np.round(V[i], 5)) for i in f}) == 3]); A, N = shade(V * .45, F); return info, V, np.clip(C * (.54 + .46 * A)[:, None], 0, 1), F, K
def write(name, out):
    for tag, d in (('', 1.), ('-lite', .45)):
        info, v, c, fa, kk = made(name, d); s = .5; info.update(v=1, name=name, s=1 / s, len=round(float(np.ptp(v[:, 2])), 3), nose=round(float(v[:, 2].max()), 3)); info['pts'], info['tris'] = len(v), len(fa); h = json.dumps(info, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
        raw = b'FSH1' + struct.pack('<I', len(h)) + h + np.round(v * s * 8000).astype('<i2').tobytes() + (b'\0\0' if len(v) % 2 else b'') + np.c_[np.round(c * 255), kk].astype(np.uint8).tobytes() + fa.astype('<u2').tobytes()
        os.makedirs(out, exist_ok=True); open(f'{out}/{name}{tag}.fish', 'wb').write(raw); z = gzip.compress(raw, 9, mtime=0); open(f'{out}/{name}{tag}.fish.gz', 'wb').write(z); print(name + tag, len(v), len(fa), len(z) // 1024, 'kB')
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    for n in a[1:] or PARTS: write(n, a[0])
