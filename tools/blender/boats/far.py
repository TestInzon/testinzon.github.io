"""far.py [BOATS]: each boat once more in a few faces, as one sees it from 28 metres on: all its parts in one piece, the sail as it hangs at the quay. Written from the finished *-lite.fish files, needs no Blender.
A harbour full of boats is two drawings that way (boat3d.js, `herd`)."""
import sys, os, json, struct, gzip, math
import numpy as np
at = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../boats')
def read(n):
    b = open(f'{at}/{n}-lite.fish', 'rb').read(); m = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + m]); p, t = h['pts'], h['tris']; o = 8 + m; v = np.frombuffer(b, '<i2', p * 3, o).reshape(-1, 3) / 8000 * h.get('s', 1); o += p * 6 + (2 if p % 2 else 0); c = np.frombuffer(b, np.uint8, p * 4, o).reshape(-1, 4); o += p * 4; return v, c, np.frombuffer(b, '<u2', t * 3, o).reshape(-1, 3).astype(int), h
def turned(v, a, sx=1): c, s = math.cos(a), math.sin(a); v = v * [sx, 1, 1]; return np.c_[v[:, 0] * c + v[:, 2] * s, v[:, 1], -v[:, 0] * s + v[:, 2] * c]
PAINT = np.array([[240, 230, 210], [10, 80, 190], [200, 60, 50], [205, 150, 95], [120, 80, 45], [40, 130, 120], [245, 180, 45]], float)
def thin(v, c, f, cell): # what lies in one cell and wears the same paint becomes one point: the stripe round the hull stays a stripe
    x = c[:, :3].astype(float); x = x / x.max(1, keepdims=True); y = PAINT / PAINT.max(1, keepdims=True); k = np.c_[np.round(v / cell).astype(int), np.argmin(((x[:, None] - y[None]) ** 2).sum(2), 1)]; _, i, n = np.unique(k, axis=0, return_inverse=True, return_counts=True); i = i.ravel(); V = np.stack([np.bincount(i, v[:, a]) / n for a in range(3)], 1); C = np.stack([np.bincount(i, c[:, a].astype(float)) / n for a in range(4)], 1); g = i[f]; g = g[(g[:, 0] != g[:, 1]) & (g[:, 1] != g[:, 2]) & (g[:, 0] != g[:, 2])]; s = np.sort(g, 1); _, j = np.unique(s, axis=0, return_index=True); return V, C, g[np.sort(j)]
def join(L):
    V, C, F, n = [], [], [], 0
    for v, c, f in L: V.append(v); C.append(c); F.append(f + n); n += len(v)
    return np.concatenate(V), np.concatenate(C), np.concatenate(F)
def write(name, L):
    v, c, f = join(L); use = np.unique(f); to = np.zeros(len(v), int); to[use] = np.arange(len(use)); v, c, f = v[use], c[use], to[f]; h = dict(v=1, name=name, s=2., len=round(float(np.ptp(v[:, 2])), 3), nose=round(float(v[:, 2].max()), 3), pts=len(v), tris=len(f)); q = json.dumps(h, separators=(',', ':')).encode(); q += b' ' * (-len(q) % 4)
    raw = b'FSH1' + struct.pack('<I', len(q)) + q + np.round(v / 2 * 8000).astype('<i2').tobytes() + (b'\0\0' if len(v) % 2 else b'') + np.round(c).astype(np.uint8).tobytes() + f.astype('<u2').tobytes()
    for tag in ('', '-lite'): open(f'{at}/{name}{tag}.fish', 'wb').write(raw); open(f'{at}/{name}{tag}.fish.gz', 'wb').write(gzip.compress(raw, 9, mtime=0))
    print(name, len(v), 'points', len(f), 'triangles', len(gzip.compress(raw, 9)), 'bytes')
def pole(a, b, r0, r1, col, n=4): # a mast, a boom: as thick as it is, or one saw sails without masts (30 Dec 2026)
    a, b = np.array(a, float), np.array(b, float); d = (b - a) / np.linalg.norm(b - a); e = np.cross(d, [1, 0, 0] if abs(d[0]) < .8 else [0, 0, 1]); e /= np.linalg.norm(e); g = np.cross(d, e); R = np.array([[math.cos(t), math.sin(t)] for t in np.arange(n) / n * 2 * math.pi + math.pi / 4])
    V = np.concatenate([a + r0 * (R[:, :1] * e + R[:, 1:] * g), b + r1 * (R[:, :1] * e + R[:, 1:] * g)]); F = np.array([t for i in range(n) for t in ((i, (i + 1) % n, n + i), ((i + 1) % n, n + (i + 1) % n, n + i))] + [(n, n + 1 + i, n + 2 + i) for i in range(n - 2)]); c = V[F].mean(1) - (a + b) / 2; k = np.einsum('ij,ij->i', np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), c) < 0; F[k] = F[k][:, ::-1]
    return V, np.tile([[*col, 0]], (len(V), 1)).astype(float), F
def cloth(P, C): P = np.array(P, float); n = len(P); f = np.array([(0, i, i + 1) for i in range(1, n - 1)]); return np.concatenate([P, P]), np.tile([[*C, 0]], (2 * n, 1)).astype(float), np.concatenate([f, f[:, ::-1] + n])
def hullof(v, c, f, top): k = (v[f][:, :, 1] < top).all(1); return v, c, f[k] # what stands up from it comes as poles and cloth
TAN, DARK, CORAL, WHITE, BLUE, GOLD = (208, 150, 92), (150, 98, 58), (190, 62, 52), (248, 241, 228), (12, 84, 192), (236, 176, 52)
# the small one: hull, mast, boom, the sail in its three colours as it hangs at the quay (turned .35, drawn in to .62), the pennant
v, c, f, h = read('sail'); L = [thin(*hullof(v, c, f, 1.02), np.array([.30, .22, .62])), pole([0, .10, 1.02], [0, 6.12, 1.02], .115, .070, TAN)]; T = lambda q: (turned(np.array(q, float), .35, .62) + [0, 0, 1.02]); y0, y1, l = 2.92, 5.85, 2.72
b = T([[0, y0 - .035, 0], [0, y0 - .035, -l - .16]]); L.append(pole(b[0], b[1], .075, .062, TAN)); w = lambda u: l * (1 - u) ** .86 + .06; bel = lambda u, k: .46 * math.sin(math.pi * k ** .8) * math.sin(math.pi * min(1, .12 + u * .9)) ** .8 * (w(u) / l) ** .5; row = lambda u: [[bel(u, k), y0 + (y1 - y0) * u, -.05 - w(u) * k] for k in (0, .5, 1)]
for a, d, col in ((0, .157, WHITE), (.157, .252, BLUE), (.252, .287, WHITE), (.287, .317, GOLD), (.317, .62, WHITE), (.62, 1, WHITE)): A, B = T(row(a)), T(row(d)); L += [cloth([A[0], A[1], B[1], B[0]], col), cloth([A[1], A[2], B[2], B[1]], col)]
L.append(cloth([[0, 6.02, .98], [0, 5.70, .98], [0, 5.83, .14]], CORAL)); write('sail-far', L)
# the one for six: hull with its stand and wheel, the pennant on its pole
v, c, f, _ = read('six'); write('six-far', [thin(*hullof(v, c, f, 1.45), np.array([.40, .24, .80])), pole([.90, .75, -3.56], [.90, 2.76, -3.70], .045, .036, TAN), cloth([[.90, 2.70, -3.70], [.90, 2.32, -3.68], [.98, 2.42, -4.74]], CORAL)])
