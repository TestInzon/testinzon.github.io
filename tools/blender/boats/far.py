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
v, c, f, h = read('sail'); m = h['mast'] if 'mast' in h else [0, 0, 1.02]; a = thin(v, c, f, np.array([.30, .22, .62])); v, c, f, _ = read('sail-cloth'); b = thin(turned(v, .35, .62) + [0, 0, 1.02], c, f, np.array([.34, .62, .62])); write('sail-far', [a, b])
v, c, f, _ = read('six'); a = thin(v, c, f, np.array([.40, .24, .80])); P = [np.array([.90, .75, -3.56]), np.array([.90, 2.62, -3.69])]; r = np.array([[.05, 0, 0], [-.03, 0, .045], [-.03, 0, -.045]]); pole = (np.concatenate([P[0] + r, P[1] + r]), np.tile([[221, 164, 104, 0]], (6, 1)), np.array([[i, (i + 1) % 3, 3 + i] for i in range(3)] + [[(i + 1) % 3, 3 + (i + 1) % 3, 3 + i] for i in range(3)])); write('six-far', [a, pole])
