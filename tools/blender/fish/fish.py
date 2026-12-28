"""fish.py OUTDIR [name ...]: the fish of the world of 13 Pages, each a shape of our own, drawn here (no sort is copied from another game).
A fish swims towards +z, y up, about 1 long from nose to tail. Body: rings along its length; fins: thin leaves with rays; eyes: large, looking a little
ahead, one iris, one pupil, one spark each. The light in the corners is measured and painted in. NAME.fish.gz: a line of json, then points, colours, faces."""
import sys, os, json, gzip, struct, math
import numpy as np, bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
TAU = math.pi * 2
def hexc(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def smooth(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, k): k = np.asarray(k, float); k = k[..., None] if np.ndim(k) else k; return np.asarray(a) * (1 - k) + np.asarray(b) * k
def curve(P, t): # a soft line through points (t, value)
    P = np.array(P, float); x, y = P[:, 0], P[:, 1]; m = np.gradient(y, x); i = np.clip(np.searchsorted(x, t) - 1, 0, len(x) - 2); h = x[i + 1] - x[i]; u = (t - x[i]) / h
    return (2 * u**3 - 3 * u**2 + 1) * y[i] + (u**3 - 2 * u**2 + u) * h * m[i] + (-2 * u**3 + 3 * u**2) * y[i + 1] + (u**3 - u**2) * h * m[i + 1]
def rnd(i): s = math.sin(i * 127.1 + 11.7) * 43758.5453; return s - math.floor(s)
class Mesh:
    def __init__(s): s.V = []; s.C = []; s.F = []; s.n = 0; s.K = []
    def add(s, V, C, F, kind): V = np.asarray(V, float); C = np.broadcast_to(np.asarray(C, float), V.shape); s.V.append(V); s.C.append(C); s.F.append(np.asarray(F, int) + s.n); s.K.append(np.full(len(V), kind)); s.n += len(V)
    def done(s): return np.concatenate(s.V), np.concatenate(s.C), np.concatenate(s.F), np.concatenate(s.K)
def sheet(nu, nv, close=False): # faces of a grid nu x nv, v goes round if close
    F = []
    for i in range(nu - 1):
        for j in range(nv if close else nv - 1): a = i * nv + j; b = i * nv + (j + 1) % nv; F += [[a, a + nv, b], [b, a + nv, b + nv]]
    return F
# kinds: how a point moves (fish3d.js): 0 body and all that sits on it, 1 a fin that waves, 2 the left side fin, 3 the right one
def body(M, f, nu=46, nv=36):
    L = f['len']; t = (1 - np.cos(np.linspace(0, math.pi, nu))) / 2; top = curve(f['top'], t); low = curve(f['low'], t); wide = curve(f['wide'], t); mid = curve(f.get('mid', [(0, 0), (.5, 0), (1, 0)]), t); a = np.linspace(0, TAU, nv, endpoint=False); e = f.get('box', .92)
    V = []; UV = []
    for i in range(nu):
        cs, sn = np.cos(a), np.sin(a); x = np.sign(sn) * np.abs(sn)**e * wide[i]; y = np.where(cs > 0, np.abs(cs)**e * top[i], -np.abs(cs)**e * low[i]) + mid[i]; z = np.full(nv, L * (.5 - t[i])); V.append(np.stack([x, y, z], 1)); UV.append(np.stack([np.full(nv, t[i]), cs], 1))
    V = np.concatenate(V); UV = np.concatenate(UV); f['at'] = lambda tt, ang: surf(f, tt, ang)
    C = np.clip(f['skin'](UV[:, 0], UV[:, 1], V), 0, 1); C[:nv] = C[nv:2 * nv].mean(0); n = len(V); nose = V[:nv].mean(0); nose[2] += .004; end = V[-nv:].mean(0); V = np.r_[V, [nose], [end]]; C = np.r_[C, [C[0]], [C[n - 1]]]
    M.add(V, C, sheet(nu, nv, True) + [[n, i, (i + 1) % nv] for i in range(nv)] + [[n + 1, n - nv + (i + 1) % nv, n - nv + i] for i in range(nv)], 0)
def surf(f, t, ang): # a place on the skin, and which way it looks: t from the nose, ang from the back (0) down to the belly (pi)
    def p(t, a): e = f.get('box', .92); c, s = math.cos(a), math.sin(a); T = np.array([t]); return np.array([math.copysign(abs(s)**e, s) * curve(f['wide'], T)[0], (abs(c)**e * curve(f['top'], T)[0] if c > 0 else -abs(c)**e * curve(f['low'], T)[0]) + curve(f.get('mid', [(0, 0), (.5, 0), (1, 0)]), T)[0], f['len'] * (.5 - t)])
    P = p(t, ang); d = 1e-3; n = np.cross(p(t, ang + d) - P, p(t + d, ang) - P); n /= np.linalg.norm(n) or 1; n = n if n[0] * math.sin(ang) + n[1] * math.cos(ang) > 0 else -n; return P, n
def ball(M, at, r, col, squash=(1, 1, 1), nu=14, nv=18, kind=0, turn=None):
    V = []
    for i in range(nu): th = math.pi * i / (nu - 1); V += [[math.sin(th) * math.cos(p) * squash[0], math.cos(th) * squash[1], math.sin(th) * math.sin(p) * squash[2]] for p in np.linspace(0, TAU, nv, endpoint=False)]
    V = np.array(V) * r; V = V @ turn.T if turn is not None else V; M.add(V + at, col, sheet(nu, nv, True), kind)
def eye(M, f, s): # on the skin, turned a little ahead; white, iris, pupil and one spark up and ahead
    E = f['eye']; P, n = surf(f, E['t'], E['a']); P = P * [s, 1, 1]; n = n * [s, 1, 1]; R = E['r']; look = np.array([s * E.get('out', .72), E.get('up', .10), E.get('ahead', .62)]); look /= np.linalg.norm(look); c = P - n * R * E.get('sink', .42)
    nu, nv = 30, 30; up = np.array([0, 1., 0]); u = np.cross(up, look); u /= np.linalg.norm(u); v = np.cross(look, u); V = []; C = []; iris, dark, white = hexc(E['iris']), hexc('#1d1712'), hexc('#fffdf8')
    for i in range(nu):
        th = math.pi * (i / (nu - 1))**1.35
        for p in np.linspace(0, TAU, nv, endpoint=False):
            d = look * math.cos(th) + (u * math.cos(p) + v * math.sin(p)) * math.sin(th); V.append(c + d * R); a = math.degrees(th); k = np.clip(.5 + .5 * math.sin(p), 0, 1); ir = mix(iris * 1.18, iris * .62, k)
            C.append(mix(mix(mix(dark, ir, smooth(E.get('pupil', 27), E.get('pupil', 27) + 4, a)), dark * 1.6, smooth(43, 46, a)), white, smooth(47, 50, a)))
    M.add(V, C, sheet(nu, nv, True), 0)
    d = look + v * .40 + u * .30 * s * -1; d /= np.linalg.norm(d); d2 = look - v * .38 + u * .26 * s; d2 /= np.linalg.norm(d2); ball(M, c + d * R * .93, R * .20, hexc('#ffffff'), nu=9, nv=12); ball(M, c + d2 * R * .96, R * .08, hexc('#ffffff'), nu=7, nv=9)
    if E.get('lid'): # a soft lid above, so that it looks kind and never stares
        V = []; col = hexc(E['lid']); nu, nv = 9, 20
        for i in range(nu):
            for j in range(nv): az = math.pi * (-.06 + 1.12 * j / (nv - 1)); el = math.radians(58 + 60 * i / (nu - 1)); d = look * math.cos(el) + (u * math.cos(az) + v * math.sin(az)) * math.sin(el); V.append(c + d * R * (1.075 - .02 * i / nu))
        M.add(V, col, sheet(nu, nv), 0)
def fin(M, root, tip, kind, col, edge, rays=9, thick=.016, nu=10, wave=.0, frill=.0, spot=None): # between a line on the body and its outer edge; both lists of 3D points
    root = np.array(root, float); tip = np.array(tip, float); nv = rays * 4 + 1
    def along(P, u): d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; d /= d[-1]; return np.stack([curve(list(zip(d, P[:, k])), u) for k in range(3)], 1)
    w = np.linspace(0, 1, nv); A = along(root, w); B = along(tip, w); N = np.cross(B - A, np.gradient(A * .5 + B * .5, axis=0)); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9; a, b = hexc(col), hexc(edge)
    ray = .5 + .5 * np.cos(w * TAU * rays); V = []; C = []
    for side in (1, -1):
        for i in range(nu):
            t = i / (nu - 1); P = A * (1 - t) + B * t; out = 1 - (1 - ray)**2 * frill * t**3; P = A + (P - A) * out[:, None]; h = thick * (1 - t)**.8 * np.sin(np.pi * np.clip(w, .02, .98))**.35 + .0035; h = h * (1 + .45 * ray * (1 - t * .5)); P = P + N * (side * h)[:, None] + N * (wave * t * t * np.sin(w * TAU * 1.5))[:, None]
            V.append(P); C.append(mix(mix(np.broadcast_to(a, (nv, 3)), np.broadcast_to(b, (nv, 3)), np.full(nv, smooth(.35, 1, t))), np.broadcast_to(b * .82, (nv, 3)), (1 - ray) * .32 * smooth(.1, .6, t)))
    V = np.concatenate(V); C = np.concatenate(C); F1 = np.array(sheet(nu, nv)); F2 = F1[:, ::-1] + nu * nv; e = []
    k = nu * nv
    for j in range(nv - 1): p = (nu - 1) * nv + j; e += [[p, p + k, p + 1], [p + 1, p + k, p + k + 1]]
    for i in range(nu - 1):
        for j, o in ((0, 1), (nv - 1, 0)): p = i * nv + j; q = p + nv; e += [[p, q + k, p + k], [p, q, q + k]] if o else [[p, p + k, q + k], [p, q + k, q]]
    M.add(V, C, np.concatenate([F1, F2, np.array(e)]), kind)
def mouth(M, f): # a small smile round the nose, a soft tube, with corners that turn up
    m = f['mouth']; V = []; n = 26; r = m.get('r', .012); col = hexc(m['col']); L = []
    for j in range(n):
        u = -1 + 2 * j / (n - 1); a = math.pi - .02 - abs(u) * m['wide']; t = m['t'] + m.get('back', .04) * u * u; P, nn = surf(f, t, a); s = -1 if u < 0 else 1; P = P * [s, 1, 1]; nn = nn * [s, 1, 1]; L.append((P + nn * r * .15 + np.array([0, m['y'] + m.get('smile', .03) * u**2, 0]), nn))
    for j in range(n):
        d = L[min(j + 1, n - 1)][0] - L[max(j - 1, 0)][0]; d /= np.linalg.norm(d); a = L[j][1] - d * d.dot(L[j][1]); a /= np.linalg.norm(a); b = np.cross(d, a); k = r * (1 - .55 * abs(-1 + 2 * j / (n - 1))**6); V += [L[j][0] + (a * math.cos(p) + b * math.sin(p)) * k for p in np.linspace(0, TAU, 7, endpoint=False)]
    M.add(V, col, sheet(n, 7, True), 0)
def whisker(M, f, t, a, to, r=.013, col='#ffffff'):
    for s in (1, -1):
        P, n = surf(f, t, a); P = P * [s, 1, 1]; Q = P + np.array(to) * [s, 1, 1]; mid = P + np.array([to[0] * .7 * s, to[1] * .1, to[2] * .35]); V = []; m = 12
        for j in range(m): u = j / (m - 1); c = P * (1 - u)**2 + 2 * mid * u * (1 - u) + Q * u * u; d = 2 * (mid - P) * (1 - u) + 2 * (Q - mid) * u; d /= np.linalg.norm(d); x = np.cross(d, [0, 1, .01]); x /= np.linalg.norm(x); y = np.cross(d, x); k = r * (1 - u * .72); V += [c + (x * math.cos(p) + y * math.sin(p)) * k for p in np.linspace(0, TAU, 6, endpoint=False)]
        V.append(Q); F = sheet(m, 6, True) + [[(m - 1) * 6 + i, len(V) - 1, (m - 1) * 6 + (i + 1) % 6] for i in range(6)]; M.add(V, hexc(col), F, 1)
def cheek(c, V, f, col='#ff9d8a', k=.55, r=.055): # the blush under the eye, painted into the skin
    for s in (1, -1): P, n = surf(f, f['eye']['t'] + f['eye'].get('ct', .035), f['eye']['a'] + f['eye'].get('ca', .62)); d = np.linalg.norm((V - P * [s, 1, 1]) * [1, 1.15, .9], axis=1); c = mix(c, hexc(col), k * (1 - smooth(r * .35, r, d)))
    return c
def scales(t, V, n=17, k=.07): # a fine pattern of scales, seen only near
    u = t * n; row = np.floor(u); a = np.arctan2(V[:, 0], V[:, 1]) * 5.2 + (row % 2) * .5; d = np.hypot(u - row - .15, (a - np.floor(a) - .5) * 1.1); return 1 - k * smooth(.42, .62, d) * smooth(.27, .36, t) * (1 - smooth(.86, .95, t))
def tail(M, f, h, l, fork, col, edge, rays=11, at=.97, wave=.02, frill=.10, low=1.):
    z = f['len'] * (.5 - at); y0 = curve(f.get('mid', [(0, 0), (.5, 0), (1, 0)]), np.array([at]))[0]; a = curve(f['top'], np.array([at]))[0] * .9; b = curve(f['low'], np.array([at]))[0] * .9
    root = [[0, y0 + a * math.cos(p), z + .012] for p in np.linspace(0, math.pi, 7)]; root = [[0, y0 + (a + b) / 2 * u, z + .015] for u in np.linspace(1, -1, 7)]
    tip = [[0, y0 + h * math.sin(p) * (1 if p > 0 else low), z - l * (1 - fork * (1 - abs(math.sin(p))**1.25)) * (.62 + .38 * math.cos(p * .55))] for p in np.linspace(math.pi * .47, -math.pi * .47, 15)]
    fin(M, root, tip, 1, col, edge, rays, .022, 11, wave, frill)
def back(M, f, t0, t1, hs, lean, col, edge, rays=9, wave=.012, frill=.12, under=False, thick=.018): # a fin along the back, or under the belly
    ts = np.linspace(t0, t1, 11); R = []; T = []
    for i, t in enumerate(ts): P, n = surf(f, t, math.pi if under else 0.); P = P * [0, 1, 1]; s = -1 if under else 1; u = i / 10; R.append(P - np.array([0, s * .02, 0])); T.append(P + np.array([0, s * max(.004, curve(hs, np.array([u]))[0]), -lean * (.35 + .65 * u)]))
    fin(M, R, T, 1, col, edge, rays, thick, 9, wave, frill)
def side(M, f, t, a, long, wide, droop, col, edge, rays=7, open_=.75, frill=.12):
    for s in (1, -1):
        P, n = surf(f, t, a); P = P * [s, 1, 1] - n * [s, 1, 1] * .012; R = [P + np.array([0, (u - .5) * wide * -.42, (u - .5) * -.03]) for u in np.linspace(0, 1, 6)]
        T = [P + np.array([s * long * open_ * (.55 + .45 * math.sin(p)) * math.cos((p - 1.4) * .4), -droop * u - (u - .35) * wide, -long * (.42 + .58 * math.sin(p + .35))]) for u in np.linspace(0, 1, 11) for p in [.25 + u * 2.35]]
        if s < 0: R = R[::-1]; T = T[::-1]
        fin(M, R, T, 2 if s > 0 else 3, col, edge, rays, .012, 8, .008, frill)

# ── the sorts ── each spec: shape of the body (t from the nose), skin(t, up, V) in sRGB, eyes, fins
FISH = {}
def sort(name, water):
    def d(g): FISH[name] = (water, g); return g
    return d
@sort('ribbon', 'river')
def ribbon(M): # gold, with a long tail like a bow that has come undone
    f = dict(len=.74, top=[(0, .015), (.05, .075), (.2, .165), (.42, .205), (.7, .125), (.9, .055), (1, .05)], low=[(0, .015), (.05, .07), (.2, .15), (.42, .19), (.7, .11), (.9, .05), (1, .045)], wide=[(0, .012), (.05, .062), (.2, .125), (.42, .135), (.7, .075), (.9, .03), (1, .022)],
             eye=dict(t=.185, a=1.18, r=.062, iris='#3f7fb5', lid='#f0932b', up=.06), mouth=dict(t=.045, wide=1.0, y=.012, smile=.030, col='#a8452a', back=.05))
    f['skin'] = lambda t, up, V: cheek(mix(mix(hexc('#ffb63d'), hexc('#f47a26'), smooth(.05, .95, up)), hexc('#fff0cc'), 1 - smooth(-.85, -.05, up)) * scales(t, V)[:, None], V, f)
    body(M, f); eye(M, f, 1); eye(M, f, -1); mouth(M, f); tail(M, f, .30, .50, .46, '#ff9a34', '#fff1d8', 13, wave=.05, frill=.16); back(M, f, .30, .80, [(0, .06), (.25, .17), (.6, .13), (1, .05)], .13, '#f98a2c', '#fff1d8', 9); back(M, f, .60, .82, [(0, .03), (.4, .13), (1, .05)], .12, '#ff9a34', '#fff1d8', 5, under=True); side(M, f, .36, 1.95, .20, .13, .05, '#ffa63f', '#fff1d8'); return f
@sort('pebble', 'river')
def pebble(M): # round and speckled like a stone in the stream
    f = dict(len=.62, top=[(0, .02), (.05, .10), (.2, .20), (.45, .235), (.72, .14), (.92, .058), (1, .05)], low=[(0, .02), (.05, .10), (.2, .185), (.45, .20), (.72, .115), (.92, .05), (1, .045)], wide=[(0, .02), (.05, .10), (.2, .18), (.45, .195), (.72, .10), (.92, .035), (1, .025)],
             eye=dict(t=.20, a=1.12, r=.066, iris='#6f8f3a', lid='#7f8f97', up=.08), mouth=dict(t=.04, wide=1.05, y=.0, smile=.034, col='#5d4a4a', back=.05))
    def skin(t, up, V):
        c = mix(mix(hexc('#9fb0b6'), hexc('#6f838d'), smooth(.1, .95, up)), hexc('#f4efe2'), 1 - smooth(-.75, .0, up))
        for i in range(44): P = surf(f, .30 + rnd(i + 90) * .58, .12 + rnd(i) * 1.75)[0] * [1 if i % 2 else -1, 1, 1]; r = .016 + .020 * rnd(i + 200); c = mix(c, hexc(['#4d626c', '#dfe7e4', '#5a6f78'][i % 3]), .8 * (1 - smooth(r * .7, r, np.linalg.norm(V - P, axis=1))))
        return cheek(c, V, f, '#ffa695', .6, .06)
    f['skin'] = skin; body(M, f, 54, 44); eye(M, f, 1); eye(M, f, -1); mouth(M, f); tail(M, f, .17, .22, .10, '#7f959e', '#e9efe9', 9, wave=.015); back(M, f, .30, .82, [(0, .05), (.3, .10), (.7, .09), (1, .04)], .07, '#6f8690', '#dfe8e6', 9); back(M, f, .62, .84, [(0, .02), (.45, .075), (1, .03)], .06, '#7f959e', '#e9efe9', 5, under=True); side(M, f, .38, 1.9, .17, .13, .03, '#8fa3ab', '#f0f3ec'); return f
@sort('whiskers', 'river')
def whiskers(M): # an old gentleman of the deep pools
    f = dict(len=.92, top=[(0, .02), (.04, .075), (.14, .13), (.32, .15), (.62, .10), (.88, .055), (1, .045)], low=[(0, .02), (.04, .06), (.14, .105), (.32, .125), (.62, .08), (.88, .045), (1, .04)], wide=[(0, .03), (.04, .12), (.14, .185), (.32, .155), (.62, .08), (.88, .03), (1, .02)], box=.95,
             eye=dict(t=.125, a=.86, r=.052, iris='#a5682a', lid='#48684f', up=.20, ahead=.66, ct=.04, ca=.7), mouth=dict(t=.03, wide=1.25, y=.012, smile=.030, col='#3d3a35', back=.03, r=.013))
    f['skin'] = lambda t, up, V: cheek(mix(mix(hexc('#7fa074'), hexc('#4d7056'), smooth(0, .9, up + .12 * np.sin(V[:, 2] * 21 + V[:, 0] * 9))), hexc('#efe6c4'), 1 - smooth(-.75, -.05, up)), V, f, '#f4a08a', .5, .05)
    body(M, f); eye(M, f, 1); eye(M, f, -1); mouth(M, f); whisker(M, f, .035, 1.75, (.23, -.13, -.10), .014, '#e9dfb8'); whisker(M, f, .03, 2.35, (.10, -.16, -.03), .011, '#e9dfb8'); tail(M, f, .15, .20, .02, '#5d8264', '#cfe0a8', 9); back(M, f, .26, .42, [(0, .07), (.35, .15), (1, .05)], .10, '#5d8264', '#cfe0a8', 5); back(M, f, .52, .90, [(0, .03), (.4, .075), (1, .04)], .05, '#5d8264', '#cfe0a8', 9, under=True); side(M, f, .27, 1.85, .19, .13, .05, '#6b9070', '#cfe0a8'); return f

# ── more of them, Dec 28 2026: the reef, the lake, the desert spring, and those that only bite at night ──
def belly(c, up, col, a=-.75, b=-.02): return mix(c, hexc(col), 1 - smooth(a, b, up))
def dots(c, V, f, n, cols, r0, r1, seed=0, k=.85, t0=.26, t1=.90, hi=2.1):
    for i in range(n): P = surf(f, t0 + rnd(i + 90 + seed) * (t1 - t0), .10 + rnd(i + seed) * hi)[0] * [1 if i % 2 else -1, 1, 1]; r = r0 + (r1 - r0) * rnd(i + 200 + seed); c = mix(c, hexc(cols[i % len(cols)]), k * (1 - smooth(r * .72, r, np.linalg.norm(V - P, axis=1))))
    return c
@sort('coral', 'sea')
def coral(M): # tall and round, the pink of the reef, plum spots, fins like the shallow sea
    f = dict(len=.60, top=[(0, .02), (.05, .09), (.2, .21), (.45, .285), (.72, .17), (.92, .060), (1, .052)], low=[(0, .02), (.05, .08), (.2, .19), (.45, .255), (.72, .15), (.92, .055), (1, .048)], wide=[(0, .015), (.05, .07), (.2, .125), (.45, .135), (.72, .075), (.92, .032), (1, .024)],
             eye=dict(t=.20, a=1.16, r=.062, iris='#2f8f8a', lid='#f2788a', up=.07), mouth=dict(t=.04, wide=.95, y=.004, smile=.032, col='#8f3a4d', back=.05))
    def skin(t, up, V): c = belly(mix(np.broadcast_to(hexc('#ff93a0'), (len(t), 3)), hexc('#ee6680'), smooth(-.1, 1, up)), up, '#ffe9e2', -.85, -.15); c = dots(c, V, f, 26, ['#8a4aa5', '#a862bf'], .014, .026, 3, .8, .34, .88, 1.5); return cheek(c * scales(t, V)[:, None], V, f, '#ff6f6f', .5, .055)
    f['skin'] = skin; body(M, f, 54, 44); eye(M, f, 1); eye(M, f, -1); mouth(M, f); tail(M, f, .19, .22, .06, '#35b3b0', '#d9fbf3', 9, wave=.02); back(M, f, .26, .86, [(0, .05), (.3, .12), (.7, .13), (1, .05)], .10, '#35b3b0', '#d9fbf3', 11); back(M, f, .56, .86, [(0, .03), (.5, .12), (1, .04)], .09, '#35b3b0', '#d9fbf3', 7, under=True); side(M, f, .37, 1.95, .18, .13, .03, '#5cc7c0', '#e6fdf6'); return f
@sort('stripe', 'sea')
def stripe(M): # lemon yellow with four thin lines of blue from the eye to the tail
    f = dict(len=.70, top=[(0, .016), (.05, .075), (.2, .155), (.42, .19), (.72, .115), (.92, .05), (1, .044)], low=[(0, .016), (.05, .065), (.2, .135), (.42, .165), (.72, .10), (.92, .046), (1, .042)], wide=[(0, .014), (.05, .066), (.2, .12), (.42, .13), (.72, .07), (.92, .03), (1, .022)],
             eye=dict(t=.175, a=1.16, r=.058, iris='#2d62b8', lid='#ffd23a', up=.07), mouth=dict(t=.04, wide=.95, y=.006, smile=.028, col='#9a6a1c', back=.05))
    def skin(t, up, V):
        c = belly(mix(np.broadcast_to(hexc('#ffd83d'), (len(t), 3)), hexc('#f7b91e'), smooth(0, 1, up)), up, '#fff7d6', -.85, -.25); y = up + .16 * np.sin(t * 2.6)
        for v in (.62, .36, .10, -.16): c = mix(c, hexc('#2f86d8'), .92 * (1 - smooth(.036, .056, np.abs(y - v))) * smooth(.20, .26, t) * (1 - smooth(.90, .95, t)))
        return cheek(c, V, f, '#ff9a6a', .5, .05)
    f['skin'] = skin; body(M, f, 64, 48); eye(M, f, 1); eye(M, f, -1); mouth(M, f); tail(M, f, .22, .26, .34, '#ffc829', '#fff4c4', 11, wave=.02); back(M, f, .28, .84, [(0, .06), (.3, .12), (.65, .08), (1, .04)], .09, '#ffc829', '#fff4c4', 11); back(M, f, .60, .84, [(0, .02), (.45, .085), (1, .03)], .07, '#ffc829', '#fff4c4', 5, under=True); side(M, f, .35, 1.95, .19, .11, .04, '#ffd45a', '#fff8dc'); return f
@sort('beaky', 'sea')
def beaky(M): # a reef parrot: sea green and rose, with a cheerful beak
    f = dict(len=.80, top=[(0, .035), (.04, .095), (.16, .165), (.40, .195), (.72, .125), (.92, .062), (1, .056)], low=[(0, .030), (.04, .080), (.16, .145), (.40, .175), (.72, .11), (.92, .056), (1, .052)], wide=[(0, .026), (.04, .085), (.16, .135), (.40, .145), (.72, .08), (.92, .036), (1, .028)],
             eye=dict(t=.175, a=1.08, r=.054, iris='#c9782a', lid='#2fae9e', up=.10), mouth=dict(t=.022, wide=1.15, y=.004, smile=.030, col='#fff3d8', back=.03, r=.017))
    def skin(t, up, V):
        c = mix(np.broadcast_to(hexc('#36bfa8'), (len(t), 3)), hexc('#2a94b8'), smooth(-.2, 1, up)); n = t * 13; a = np.arctan2(V[:, 0], V[:, 1]) * 4 + (np.floor(n) % 2) * .5; d = np.hypot(n - np.floor(n) - .3, a - np.floor(a) - .5); c = mix(c, hexc('#f08fa8'), .85 * smooth(.40, .56, d) * smooth(.27, .34, t) * (1 - smooth(.86, .93, t))); c = mix(c, hexc('#f08fa8'), .9 * (1 - smooth(.02, .035, np.abs(V[:, 1] - .015 - .02 * np.sin(t * 20)))) * (1 - smooth(.14, .2, t)) * smooth(.03, .06, t)); return cheek(belly(c, up, '#c9f2dc', -.95, -.45), V, f, '#ff9f9f', .55, .05)
    f['skin'] = skin; body(M, f, 64, 52); eye(M, f, 1); eye(M, f, -1); mouth(M, f); tail(M, f, .21, .24, .22, '#2fa6c4', '#ffc2cf', 11, wave=.02); back(M, f, .26, .88, [(0, .05), (.2, .085), (.8, .085), (1, .04)], .05, '#f08fa8', '#bff0ea', 13); back(M, f, .58, .88, [(0, .03), (.4, .07), (1, .03)], .05, '#f08fa8', '#bff0ea', 7, under=True); side(M, f, .34, 1.9, .21, .13, .04, '#3bc2b4', '#ffd3db'); return f
@sort('hump', 'sea')
def hump(M): # the kind old one of the reef, blue green, with a round forehead and a fine pattern
    f = dict(len=1.0, top=[(0, .05), (.035, .13), (.10, .225), (.20, .245), (.42, .225), (.72, .14), (.92, .075), (1, .068)], low=[(0, .035), (.035, .085), (.12, .15), (.42, .19), (.72, .12), (.92, .066), (1, .062)], wide=[(0, .04), (.035, .10), (.12, .16), (.40, .17), (.72, .095), (.92, .042), (1, .034)],
             eye=dict(t=.155, a=1.20, r=.050, iris='#d9962f', lid='#2f8f98', up=.05), mouth=dict(t=.022, wide=1.22, y=-.012, smile=.030, col='#ffd9c0', back=.03, r=.022))
    def skin(t, up, V):
        c = mix(np.broadcast_to(hexc('#4fb7a6'), (len(t), 3)), hexc('#23798f'), smooth(-.2, 1, up)); q = np.sin(t * 74 + np.sin(up * 9) * 1.4) * np.sin(up * 11 + t * 18); c = mix(c, hexc('#b9ead0'), .42 * smooth(.35, .8, q) * smooth(.28, .36, t) * (1 - smooth(.88, .95, t)))
        for v in (.10, -.10): c = mix(c, hexc('#0f4f68'), .7 * (1 - smooth(.010, .018, np.abs(V[:, 1] - .075 - v * .35 - (t - .155) * .25))) * smooth(.17, .19, t) * (1 - smooth(.27, .30, t)))
        return cheek(belly(c, up, '#dff3d8', -.95, -.40), V, f, '#ffa796', .5, .05)
    f['skin'] = skin; body(M, f, 68, 52); eye(M, f, 1); eye(M, f, -1); mouth(M, f); tail(M, f, .24, .25, .02, '#2b8a99', '#e7f7b8', 13, wave=.02); back(M, f, .30, .90, [(0, .05), (.3, .09), (.75, .13), (1, .06)], .08, '#2b8a99', '#e7f7b8', 13); back(M, f, .56, .90, [(0, .03), (.5, .12), (1, .05)], .08, '#2b8a99', '#e7f7b8', 9, under=True); side(M, f, .30, 1.9, .23, .15, .05, '#46a9a6', '#eefac8'); return f
@sort('lantern', 'sea')
def lantern(M): # night: deep blue, with a row of small warm lights along its side
    f = dict(len=.66, top=[(0, .018), (.05, .085), (.18, .15), (.40, .17), (.72, .095), (.92, .044), (1, .038)], low=[(0, .018), (.05, .075), (.18, .135), (.40, .15), (.72, .085), (.92, .040), (1, .036)], wide=[(0, .016), (.05, .075), (.18, .12), (.40, .125), (.72, .065), (.92, .028), (1, .02)],
             eye=dict(t=.17, a=1.14, r=.070, iris='#ffd166', lid='#33407e', up=.07), mouth=dict(t=.04, wide=1.0, y=.0, smile=.034, col='#aab6ee', back=.05))
    def skin(t, up, V):
        c = belly(mix(np.broadcast_to(hexc('#44559f'), (len(t), 3)), hexc('#262f66'), smooth(-.1, .9, up)), up, '#a9b8ea', -.9, -.3)
        for i in range(9):
            P = surf(f, .30 + i * .070, 1.72)[0]
            for q in (1, -1): d = np.linalg.norm(V - P * [q, 1, 1], axis=1); c = mix(c, hexc('#ffc24d'), .55 * (1 - smooth(.012, .034, d))); c = mix(c, hexc('#fff3c0'), 1 - smooth(.010, .015, d))
        return cheek(c, V, f, '#e08fb8', .5, .05)
    f['skin'] = skin; body(M, f, 64, 48); eye(M, f, 1); eye(M, f, -1); mouth(M, f); tail(M, f, .19, .27, .40, '#3a4a92', '#ffe0a0', 11, wave=.03); back(M, f, .28, .74, [(0, .05), (.3, .14), (1, .05)], .10, '#3a4a92', '#ffe0a0', 9); back(M, f, .60, .82, [(0, .02), (.4, .09), (1, .03)], .08, '#3a4a92', '#ffe0a0', 5, under=True); side(M, f, .35, 1.9, .23, .12, .04, '#5162ad', '#ffe7b5'); return f
@sort('reed', 'lake')
def reed(M): # slim and green like the reeds it stands in
    f = dict(len=.96, top=[(0, .022), (.05, .055), (.2, .100), (.45, .108), (.75, .080), (.92, .046), (1, .042)], low=[(0, .022), (.05, .048), (.2, .092), (.45, .100), (.75, .072), (.92, .042), (1, .038)], wide=[(0, .030), (.05, .070), (.2, .095), (.45, .095), (.75, .058), (.92, .028), (1, .02)],
             eye=dict(t=.155, a=1.02, r=.050, iris='#c89b2c', lid='#7fae4a', up=.13), mouth=dict(t=.03, wide=1.15, y=.004, smile=.022, col='#4c6a2c', back=.05, r=.011))
    def skin(t, up, V): c = belly(mix(np.broadcast_to(hexc('#9cc75a'), (len(t), 3)), hexc('#5d8d3b'), smooth(-.1, .9, up)), up, '#f6f3cf', -.8, -.1); w = np.sin(t * 60 + np.sin(up * 4)); c = mix(c, hexc('#4b7a34'), .55 * smooth(.45, .75, w) * smooth(-.35, .1, up) * smooth(.24, .30, t) * (1 - smooth(.90, .95, t))); return cheek(c, V, f, '#f7a98a', .5, .042)
    f['skin'] = skin; body(M, f, 72, 44); eye(M, f, 1); eye(M, f, -1); mouth(M, f); tail(M, f, .155, .22, .34, '#e98b3a', '#ffe2b0', 11); back(M, f, .60, .82, [(0, .05), (.35, .125), (1, .05)], .08, '#d9823a', '#ffe2b0', 7); back(M, f, .62, .82, [(0, .03), (.4, .10), (1, .04)], .07, '#e98b3a', '#ffe2b0', 6, under=True); side(M, f, .29, 2.0, .16, .10, .05, '#e59a4c', '#ffebc6'); return f
@sort('copper', 'lake')
def copper(M): # a round carp with large scales, warm as an old kettle
    f = dict(len=.82, top=[(0, .022), (.05, .085), (.2, .17), (.42, .215), (.72, .135), (.92, .062), (1, .055)], low=[(0, .022), (.05, .07), (.2, .15), (.42, .18), (.72, .115), (.92, .055), (1, .05)], wide=[(0, .024), (.05, .085), (.2, .145), (.42, .16), (.72, .09), (.92, .036), (1, .028)],
             eye=dict(t=.165, a=1.10, r=.054, iris='#7a5a2a', lid='#c9743a', up=.09), mouth=dict(t=.03, wide=1.05, y=-.004, smile=.026, col='#7a3a20', back=.04))
    def skin(t, up, V): c = belly(mix(np.broadcast_to(hexc('#e09448'), (len(t), 3)), hexc('#ad5a2c'), smooth(-.1, 1, up)), up, '#ffe9c4', -.85, -.2); n = t * 15; a = np.arctan2(V[:, 0], V[:, 1]) * 4.4 + (np.floor(n) % 2) * .5; d = np.hypot((n - np.floor(n) - .15), (a - np.floor(a) - .5) * 1.15); c = c * (1 - .26 * smooth(.40, .58, d) * smooth(.28, .34, t) * (1 - smooth(.88, .95, t)))[:, None]; c = mix(c, hexc('#ffd79a'), .30 * (1 - smooth(.0, .32, d)) * smooth(.28, .34, t) * (1 - smooth(.88, .95, t))); return cheek(c, V, f, '#ff9170', .5, .05)
    f['skin'] = skin; body(M, f, 72, 56); eye(M, f, 1); eye(M, f, -1); mouth(M, f); whisker(M, f, .035, 1.95, (.09, -.10, -.03), .012, '#ffe3b8'); tail(M, f, .21, .26, .30, '#b8552e', '#ffd8a6', 11); back(M, f, .30, .80, [(0, .10), (.2, .13), (.7, .075), (1, .04)], .08, '#b8552e', '#ffd8a6', 11); back(M, f, .66, .84, [(0, .03), (.4, .09), (1, .03)], .07, '#c9643a', '#ffd8a6', 5, under=True); side(M, f, .33, 1.95, .19, .13, .05, '#cf7440', '#ffe0b4'); return f
@sort('star', 'lake')
def star(M): # night: the evening sky on its back
    f = dict(len=.78, top=[(0, .018), (.05, .070), (.2, .140), (.42, .165), (.72, .105), (.92, .048), (1, .042)], low=[(0, .018), (.05, .062), (.2, .125), (.42, .145), (.72, .092), (.92, .044), (1, .040)], wide=[(0, .02), (.05, .072), (.2, .118), (.42, .125), (.72, .068), (.92, .028), (1, .02)],
             eye=dict(t=.17, a=1.12, r=.058, iris='#8fb4ff', lid='#3b4a8c', up=.08), mouth=dict(t=.035, wide=1.0, y=.002, smile=.030, col='#6f7fc0', back=.05))
    def skin(t, up, V): c = mix(mix(np.broadcast_to(hexc('#6f86d6'), (len(t), 3)), hexc('#2b3570'), smooth(-.25, .55, up)), hexc('#f0dcf2'), 1 - smooth(-.75, -.15, up)); c = dots(c, V, f, 60, ['#ffffff', '#fff2b8', '#d9e6ff'], .0065, .0145, 11, 1., .24, .92, 1.25); return cheek(c, V, f, '#ff9fc0', .5, .05)
    f['skin'] = skin; body(M, f, 84, 64); eye(M, f, 1); eye(M, f, -1); mouth(M, f); tail(M, f, .21, .27, .36, '#4a5aa8', '#e8ddff', 11, wave=.02); back(M, f, .32, .62, [(0, .07), (.3, .13), (1, .05)], .08, '#3d4c98', '#e8ddff', 8); back(M, f, .62, .84, [(0, .03), (.4, .085), (1, .03)], .07, '#5a6cc0', '#e8ddff', 5, under=True); side(M, f, .34, 1.95, .19, .12, .05, '#6a7dcc', '#efe6ff'); return f
@sort('dust', 'spring')
def dust(M): # red like the ground round its spring
    f = dict(len=.62, top=[(0, .018), (.05, .080), (.2, .165), (.42, .195), (.72, .12), (.92, .054), (1, .048)], low=[(0, .018), (.05, .07), (.2, .145), (.42, .165), (.72, .10), (.92, .048), (1, .044)], wide=[(0, .018), (.05, .078), (.2, .135), (.42, .145), (.72, .08), (.92, .032), (1, .024)],
             eye=dict(t=.19, a=1.14, r=.062, iris='#5b8a3c', lid='#c8553a', up=.07), mouth=dict(t=.04, wide=1.0, y=.004, smile=.032, col='#7c2f1e', back=.05))
    def skin(t, up, V): c = belly(mix(np.broadcast_to(hexc('#e2754a'), (len(t), 3)), hexc('#b8452f'), smooth(0, 1, up)), up, '#ffe2bd', -.8, -.1); b = np.sin(t * 27 + .6); c = mix(c, hexc('#8f3324'), .55 * smooth(.35, .75, b) * smooth(-.30, .15, up) * smooth(.28, .34, t) * (1 - smooth(.86, .92, t))); return cheek(c, V, f, '#ff8a6a', .5, .055)
    f['skin'] = skin; body(M, f, 60, 48); eye(M, f, 1); eye(M, f, -1); mouth(M, f); tail(M, f, .17, .21, .10, '#d9a24a', '#fff0c8', 9); back(M, f, .28, .82, [(0, .07), (.25, .12), (.55, .07), (.8, .10), (1, .04)], .07, '#d9a24a', '#fff0c8', 11); back(M, f, .62, .84, [(0, .02), (.45, .08), (1, .03)], .06, '#d9a24a', '#fff0c8', 5, under=True); side(M, f, .37, 1.95, .17, .12, .03, '#e0ae5c', '#fff4d6'); return f
@sort('opal', 'spring')
def opal(M): # every colour a little, like the stones people dig for there
    f = dict(len=.68, top=[(0, .016), (.05, .070), (.2, .150), (.42, .185), (.72, .115), (.92, .050), (1, .044)], low=[(0, .016), (.05, .062), (.2, .135), (.42, .160), (.72, .10), (.92, .046), (1, .042)], wide=[(0, .014), (.05, .064), (.2, .118), (.42, .128), (.72, .070), (.92, .030), (1, .022)],
             eye=dict(t=.18, a=1.15, r=.060, iris='#4a9fc0', lid='#b9d8ea', up=.07), mouth=dict(t=.04, wide=.95, y=.006, smile=.030, col='#7f8fb0', back=.05))
    def skin(t, up, V):
        q = t * 2.4 + up * .55 + .22 * np.sin(up * 5 + t * 14); k = [hexc(x) for x in ('#a9e6dc', '#bcd4fb', '#e3c6f4', '#ffd0d6', '#ffe9bd', '#c4f0cd')]; i = np.floor(q * 2.1).astype(int) % 6; u = q * 2.1 - np.floor(q * 2.1); K = np.array(k); c = K[i] * (1 - smooth(0, 1, u))[:, None] + K[(i + 1) % 6] * smooth(0, 1, u)[:, None]; return cheek(belly(c * scales(t, V, 15, .10)[:, None], up, '#ffffff', -.95, -.35), V, f, '#ff9fb0', .5, .05)
    f['skin'] = skin; body(M, f, 64, 48); eye(M, f, 1); eye(M, f, -1); mouth(M, f); tail(M, f, .22, .30, .34, '#a9c8f4', '#ffffff', 11, wave=.03, frill=.14); back(M, f, .28, .82, [(0, .06), (.3, .15), (.7, .10), (1, .04)], .11, '#c3b2ee', '#ffffff', 9); back(M, f, .60, .84, [(0, .03), (.4, .11), (1, .04)], .09, '#a9e0d8', '#ffffff', 5, under=True); side(M, f, .36, 1.95, .19, .13, .04, '#bcd9f6', '#ffffff'); return f
@sort('moon', 'river')
def moon(M): # night: silver white, with fins like a veil
    f = dict(len=.68, top=[(0, .016), (.05, .078), (.2, .165), (.42, .200), (.70, .120), (.9, .052), (1, .046)], low=[(0, .016), (.05, .070), (.2, .148), (.42, .180), (.70, .105), (.9, .048), (1, .042)], wide=[(0, .013), (.05, .064), (.2, .12), (.42, .13), (.70, .072), (.9, .03), (1, .022)],
             eye=dict(t=.185, a=1.16, r=.064, iris='#7d8fd6', lid='#c9d6f0', up=.07), mouth=dict(t=.045, wide=1.0, y=.008, smile=.030, col='#8a93bd', back=.05))
    def skin(t, up, V): c = belly(mix(np.broadcast_to(hexc('#e6eefc'), (len(t), 3)), hexc('#a9bce8'), smooth(.1, 1, up)), up, '#ffffff', -.8, -.2); d = np.hypot((t - .52) * 1.9, up - .30); m = (1 - smooth(.20, .23, d)) * smooth(.155, .185, np.hypot((t - .49) * 1.9, up - .40)); c = mix(c, hexc('#fff0b0'), .95 * m); return cheek(c * scales(t, V, 16, .06)[:, None], V, f, '#ffa9bf', .5, .055)
    f['skin'] = skin; body(M, f, 72, 56); eye(M, f, 1); eye(M, f, -1); mouth(M, f); tail(M, f, .32, .46, .40, '#b9c9f2', '#ffffff', 13, wave=.06, frill=.12); back(M, f, .28, .78, [(0, .07), (.3, .19), (.65, .14), (1, .05)], .14, '#b9c9f2', '#ffffff', 9); back(M, f, .58, .82, [(0, .03), (.4, .15), (1, .05)], .13, '#c5d3f6', '#ffffff', 5, under=True); side(M, f, .36, 1.95, .22, .14, .05, '#cfdaf8', '#ffffff'); return f

def shade(V, F): # how open each point is to the sky: rays from it against the fish itself
    tree = BVHTree.FromPolygons([tuple(v) for v in V], [tuple(int(i) for i in f) for f in F]); N = np.zeros_like(V); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for k in range(3): np.add.at(N, F[:, k], fn)
    N /= np.linalg.norm(N, axis=1)[:, None] + 1e-12; D = []; n = 40
    for i in range(n): y = 1 - 2 * (i + .5) / n; r = math.sqrt(1 - y * y); D.append([r * math.cos(i * 2.39996), y, r * math.sin(i * 2.39996)])
    D = np.array(D); out = np.ones(len(V))
    for i in range(len(V)):
        h = w = 0; o = Vector(V[i] + N[i] * .004)
        for d in D:
            c = d.dot(N[i])
            if c <= .05: continue
            w += c; hit = tree.ray_cast(o, Vector(d), .35)
            if hit[0] is not None: h += c * (1 - hit[3] / .35 * .6)
        out[i] = 1 - h / max(w, 1e-6)
    return out, N
def light(V, C, F, K, k): # the same with fewer faces, for phones
    me = bpy.data.meshes.new('f'); me.from_pydata([tuple(v) for v in V], [], [tuple(int(i) for i in f) for f in F]); a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, np.ones(len(C))].ravel()); kk = me.attributes.new('k', 'INT', 'POINT'); kk.data.foreach_set('value', K.astype(np.int32)); ob = bpy.data.objects.new('f', me); bpy.context.collection.objects.link(ob)
    m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = k; m.use_collapse_triangulate = True; e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); n = len(q.vertices); v = np.empty(n * 3); q.vertices.foreach_get('co', v); c = np.empty(n * 4); q.color_attributes['c'].data.foreach_get('color', c); t = np.empty(n, np.int32); q.attributes['k'].data.foreach_get('value', t); f = np.array([list(p.vertices) for p in q.polygons]); return v.reshape(-1, 3), c.reshape(-1, 4)[:, :3], f, t
def write(name, out):
    water, g = FISH[name]; M = Mesh(); f = g(M); V, C, F, K = M.done(); A, N = shade(V, F); C = np.clip(C * (.52 + .48 * A)[:, None], 0, 1); info = dict(v=1, name=name, water=water, len=round(float(V[:, 2].max() - V[:, 2].min()), 3), nose=round(float(V[:, 2].max()), 3), high=round(float(np.ptp(V[:, 1])), 3), mid=round(f['len'] * .12, 3))
    for tag, k in (('', .62), ('-lite', .20)):
        v, c, fa, kk = light(V, C, F, K, k); info['pts'], info['tris'] = len(v), len(fa); h = json.dumps(info, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
        raw = b'FSH1' + struct.pack('<I', len(h)) + h + np.round(v * 8000).astype('<i2').tobytes() + (b'\0\0' if len(v) % 2 else b'') + np.c_[np.round(c * 255), kk].astype(np.uint8).tobytes() + fa.astype('<u2').tobytes()
        os.makedirs(out, exist_ok=True); open(f'{out}/{name}{tag}.fish', 'wb').write(raw); z = gzip.compress(raw, 9, mtime=0); open(f'{out}/{name}{tag}.fish.gz', 'wb').write(z); print(name + tag, len(v), len(fa), len(z) // 1024, 'kB')
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for n in sys.argv[2:] or FISH: write(n, sys.argv[1])
