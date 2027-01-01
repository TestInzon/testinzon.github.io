#!/usr/bin/env python3
"""tools/seal.py : closes hair-thin cracks in the ground of a place, where two pieces meet.
     python3 tools/seal.py [look] square-light square
The ground is cut into pieces like a cake. tools/lighten.mjs makes each piece plainer by itself and keeps the points that two pieces share; where it
didn't know a point as shared, one piece ran straight past it and the other still went round by it: a crack up to 4 cm wide and 12 m long, through which
the sky shone (tests/seam.mjs, 2 Jan 2027). Here the straight side gets that point too, in every step for the distance.
And because every piece keeps its points in steps of its own (1.5 mm), two pieces never meet to the hair: a row of pale dots on the grass near by. So every
second piece gets a hem along its two cuts, 12 mm wide and a little lower, that goes in under its neighbour. Nothing else changes.
look: only says what is open, and ends with 1 if anything is."""
import gzip, json, os, struct, sys
import numpy as np
DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../places3d/')
def read(buf):
    n = struct.unpack('<I', buf[4:8])[0]; head = json.loads(buf[8:8 + n]); at = 8 + n; L = []
    for e in head['parts']:
        nv, nf, base = e[1], e[2], (e[6][0][0] if len(e) > 6 else e[2]) * 3; b = np.frombuffer(buf, np.uint8, nv * 13, at).reshape(13, nv); at += nv * 13; h = np.frombuffer(buf, np.uint8, nf * 6, at).reshape(2, -1).astype(np.int64); h = h[0] | h[1] << 8; at += nf * 6
        q = np.cumsum((b[:3].astype(np.int64) | b[3:6].astype(np.int64) << 8), 1); q = ((q + 32768) % 65536 - 32768).T; tone = np.stack([np.cumsum(b[6 + k].astype(np.int64)) % 256 for k in range(6)], 1)
        a = h[:base]; top = np.concatenate([[0], np.cumsum(a == 0)[:-1]]) if base else a; i0 = top - a; c = h[base:]; i1 = np.cumsum(np.where(c & 1, -((c + 1) // 2), c // 2))
        L.append({'e': e, 'q': q, 'tone': tone, 'sway': b[12].copy(), 'f': np.concatenate([i0, i1]).reshape(-1, 3)})
    assert at == len(buf); return head, L
def write(head, L):
    out = []
    for p in L:
        e, f = p['e'], p['f'].ravel(); base = (e[6][0][0] if len(e) > 6 else len(p['f'])) * 3; e[1], e[2] = len(p['q']), len(p['f']); d = np.diff(p['q'], axis=0, prepend=0) & 65535; b = np.zeros((13, e[1]), np.uint8); b[:3] = (d & 255).T; b[3:6] = (d >> 8).T; b[6:12] = (np.diff(p['tone'], axis=0, prepend=0) & 255).T; b[12] = p['sway']
        h = np.zeros(len(f), np.int64); seen = np.maximum.accumulate(np.concatenate([[-1], f[:base]]))[:-1] + 1 if base else f[:0]; h[:base] = seen - f[:base]; c = np.diff(f[base:], prepend=0); h[base:] = np.where(c < 0, -2 * c - 1, 2 * c); assert h.min() >= 0 and h.max() < 65536; out += [b.tobytes(), (h & 255).astype(np.uint8).tobytes(), (h >> 8).astype(np.uint8).tobytes()]
    j = json.dumps(head, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4); return b'W3D1' + struct.pack('<I', len(j)) + j + b''.join(out)
def steps(p, light): # the faces of a piece as they are drawn near by, and each plainer version: [first, end]
    e = p['e']; a = e[6] if len(e) > 6 else []; near = a[0][0] if a else len(p['f']); return [[e[3][0] if light else 0, near if light else min(near, e[3][1])]] + [[x[0], x[1]] for x in a]
def off_cut(P): x, z = P[:, 0], P[:, 2]; q = (np.arctan2(z, x) - np.pi / 8) / (np.pi / 4); return np.abs(q - np.round(q)) * np.pi / 4 * np.hypot(x, z) # how far from the line between two pieces
def openings(L, light):
    """points at which another piece has a corner and this one runs past: [piece, face, a, b, where]"""
    G = [p for p in L if p['e'][0].startswith('bare') and p['e'][0] != 'bare8']; grid = {}; rims = []
    for p in G:
        p['P'] = p['q'] / p['e'][4] + np.array(p['e'][5])
        for s0, s1 in steps(p, light):
            f = p['f'][s0:s1]; E = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); t = np.tile(np.arange(s0, s1), 3); w = np.round(p['P'] * 250).astype(np.int64); _, g = np.unique(w, axis=0, return_inverse=True); g = g.ravel(); k = np.sort(g[E], 1); ok = k[:, 0] != k[:, 1]; E, t, k = E[ok], t[ok], k[ok]; _, i, c = np.unique(k, axis=0, return_inverse=True, return_counts=True); o = off_cut(p['P']); hem = (o > .008) & (o < .017) & (int(p['e'][0][4:]) % 2 == 0); one = (c[i.ravel()] == 1) & ~hem[E].any(1); rims.append((p, E[one], t[one], s0 == steps(p, light)[0][0]))
    pts = [(p, v) for p, E, _, near in rims if near for v in np.unique(E)]; A = np.array([p['P'][v] for p, v in pts]); who = np.array([id(p) for p, _ in pts]); out = []
    for p, E, T, near in rims:
        for (a, b), t in zip(E, T):
            x, y = p['P'][a], p['P'][b]; d = y - x; ln = np.linalg.norm(d)
            if ln < .5: continue
            m = np.nonzero((who != id(p)) & (np.abs(A - (x + y) / 2).max(1) < ln / 2))[0]
            if not len(m): continue
            s = (A[m] - x) @ d / ln ** 2; r = np.linalg.norm(A[m] - x - s[:, None] * d, axis=1); flat = np.hypot(*(A[m] - x - s[:, None] * d)[:, [0, 2]].T); k = np.nonzero((s * ln > .05) & ((1 - s) * ln > .05) & (flat < .03) & (r > .0015) & (r < .2))[0]
            if len(k): j = k[np.argmin(np.abs(s[k] - .5))]; out.append((p, int(t), int(a), int(b), A[m[j]], float(r[j]), float(ln), near, float(s[j])))
    return out
def hems(L, light):
    """{ piece: { face: [[a, b], ...] } }: the edges along a cut that have no hem yet"""
    out = []
    for p in L:
        if p['e'][0] not in ('bare0', 'bare2', 'bare4', 'bare6'): continue
        P = p['P']; s0, s1 = steps(p, light)[0]; f = p['f'][s0:s1]; E = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); t = np.tile(np.arange(s0, s1), 3); w = np.round(P * 250).astype(np.int64); _, g = np.unique(w, axis=0, return_inverse=True); g = g.ravel(); k = np.sort(g[E], 1); ok = k[:, 0] != k[:, 1]; E, t, k = E[ok], t[ok], k[ok]; _, i, c = np.unique(k, axis=0, return_inverse=True, return_counts=True)
        r, off = np.hypot(P[:, 0], P[:, 2]), off_cut(P); d = {}
        for (a, b), j, n in zip(E, t, c[i.ravel()]):
            if n == 1 and off[a] < .006 and off[b] < .006 and abs(r[a] - r[b]) > .03: d.setdefault(int(j), []).append((int(a), int(b)))
        if d: out.append((p, d))
    return out
def point(p, at, tone, sway): p['q'] = np.concatenate([p['q'], np.round((at - np.array(p['e'][5])) * p['e'][4]).astype(np.int64)[None]]); p['tone'] = np.concatenate([p['tone'], tone[None]]); p['sway'] = np.append(p['sway'], sway); return len(p['q']) - 1
def rebuild(L): # p['new']: { face: the faces that stand in its place }
    for p in L:
        new = p.pop('new', None)
        if not new: continue
        f, e = [], p['e']; shift = np.cumsum([0] + [len(new[i]) - 1 if i in new else 0 for i in range(len(p['f']))])
        for i, q in enumerate(p['f'].tolist()): f += new.get(i, [q])
        mv = lambda i: int(i + shift[i]); e[3] = [mv(e[3][0]), mv(e[3][1]), mv(e[3][2])]
        if len(e) > 6: e[6] = [[mv(x[0]), mv(x[1]), x[2]] for x in e[6]]
        f = np.array(f); _, first = np.unique(f, return_index=True); order = f.ravel()[np.sort(first)]; order = np.concatenate([order, np.setdiff1d(np.arange(len(p['q'])), order)]); back = np.empty(len(order), np.int64); back[order] = np.arange(len(order)); p['f'] = back[f]; p['q'], p['tone'], p['sway'] = p['q'][order], p['tone'][order], p['sway'][order]
def seal(name, look):
    raw = gzip.open(DIR + name + '.w3d.gz').read(); head, L = read(raw); light = '-light' in name; assert read(write(head, L))[1][0]['f'].shape == L[0]['f'].shape
    O = openings(L, light); wide = [o for o in O if o[7]]; print(name + ':', len(wide), 'cracks near by,', len(O) - len(wide), 'farther off', *['\n   %s at %s, %.1f cm wide, %.1f m long' % (o[0]['e'][0], ', '.join('%.1f' % v for v in o[4]), o[5] * 100, o[6]) for o in wide])
    H = hems(L, light); print('  ', sum(len(x) for _, d in H for x in d.values()), 'edges without a hem')
    if look: return len(wide) + len(H)
    for turn in range(6):
        if not O: break
        done = set()
        for p, t, a, b, at, r, ln, near, s in O:
            if (id(p), t) in done: continue # one face, one cut at a time
            done.add((id(p), t)); tn = lambda q: np.where(np.arange(6) % 3 == 0, q, (q + 128) % 256 - 128); v = point(p, at, np.round(tn(p['tone'][a]) * (1 - s) + tn(p['tone'][b]) * s).astype(np.int64) % 256, p['sway'][a]); q = p['f'][t].tolist(); p.setdefault('new', {})[t] = [[v if x == b else x for x in q], [v if x == a else x for x in q]]
        rebuild(L)
        O = openings(L, light)
    for p, d in hems(L, light):
        P, got = p['P'], {}
        for t, es in d.items():
            q = p['f'][t].tolist(); add = [q]
            for a, b in es:
                c = [x for x in q if x != a and x != b][0]; u = P[b] - P[a]; n = np.array([u[2], 0, -u[0]]); n /= np.linalg.norm(n); n *= -np.sign(n @ (P[c] - P[a])); m = []
                for i in (a, b):
                    k = tuple(p['q'][i])
                    if k not in got: got[k] = point(p, P[i] + n * .012 + [0, -.006, 0], p['tone'][i], p['sway'][i])
                    m.append(got[k])
                add += [[b, a, m[0]], [b, m[0], m[1]]]
            p.setdefault('new', {})[t] = add
    rebuild(L); O = openings(L, light)
    new = write(head, L); open(DIR + name + '.w3d', 'wb').write(new); open(DIR + name + '.w3d.gz', 'wb').write(gzip.compress(new, 9, mtime=0)); print('  closed,', len([o for o in O if o[7]]), 'left,', len(hems(L, light)), 'without a hem;', len(raw), 'to', len(new), 'bytes'); return 0
if __name__ == '__main__':
    A = sys.argv[1:]; look = 'look' in A; sys.exit(1 if sum(seal(n, look) for n in A if n != 'look') else 0)
