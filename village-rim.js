/* village-rim.js · where the village ends for now: a low wooden fence all the way round, open where the river runs, and a closed gate on every road that will
   go on one day. Nobody is stopped by nothing (the owner, 28 Dec 2026: "best to not limit where we can go as much possible to not ruin immersion").
     const F = rim(P, 'village', posts, { light })      F.group      F.see()  what of it is in the picture      F.end()
   posts: [[x, z, y, next], …] all the way round, from the place's own file (rimline() in tools/blender/places/square.py): each stands on the ground as it is
   drawn; next: 1 rails to the post that follows, 2 a gate, 3 a gate that stands open, 0 nothing; { open }: a post without rails is left out. A rail is never a piece of its own length laid somewhere: it is drawn from one post to
   the next one, whatever the land does between them (29 Dec 2026, the owner: "This fence is broken"; the rails leaned the wrong way on every slope).
   tests/village-whole.mjs looks after it. */
import { THREE } from './impostor-3d/stage.js';
export function rim(P, id, posts, o = {}) {
  const g = new THREE.Group(), made = [], wood = new THREE.Color('#8a6a4a'), old = new THREE.Color('#9a7a56'), mat = P.round(new THREE.MeshLambertMaterial({ vertexColors: true }), id); g.name = 'rim'; made.push(mat);
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), one = L => { const pos = [], nor = [], ix = []; let k = 0; for (const b of L) { pos.push(...b.attributes.position.array); nor.push(...b.attributes.normal.array); for (const i of b.index.array) ix.push(i + k); k += b.attributes.position.count; b.dispose(); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setIndex(ix); made.push(q); return q; };
  const cap = (r, y, h) => { const c = new THREE.ConeGeometry(r * 1.42, h, 4).rotateY(Math.PI / 4).translate(0, y + h / 2, 0); return c; };
  const HIGH = .98, stake = one([box(.17, HIGH + .4, .17, 0, (HIGH - .4) / 2, 0), cap(.085, HIGH, .09)]), tall = one([box(.27, 1.95, .27, 0, .575, 0), cap(.135, 1.55, .14)]);
  /* from 0 to 1 along x; the ends sit in the middle of their posts */
  const rails = one((o.light ? [.80] : [.80, .42]).map(y => box(1, .13, .07, .5, y, 0))), leaf = one([box(1, .12, .07, .5, 1.12, 0), box(1, .12, .07, .5, .28, 0), box(.045, .96, .08, .965, .70, 0), ...(o.light ? [] : [box(1, .10, .06, .5, .70, 0)]), new THREE.BoxGeometry(1, .10, .06).applyMatrix4(new THREE.Matrix4().set(1, 0, 0, .5, .80, 1, 0, .70, 0, 0, 1, 0, 0, 0, 0, 1))]);
  const N = posts.length, SETS = o.light ? 6 : 10, S = Array.from({ length: SETS }, () => [[], [], [], []]), parts = [], X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(), M = new THREE.Matrix4(), runs = [];
  const put = (i, k, m) => S[Math.floor(i / N * SETS)][k].push(m.clone()), along = (a, b) => { X.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); Z.set(-X.z, 0, X.x).normalize(); return M.makeBasis(X, Y, Z).setPosition(...a); };
  posts.forEach(([x, z, y, next], i) => { const q = posts[(i + 1) % N], p = posts[(i + N - 1) % N], big = next > 1 || p[3] > 1; if (o.open && !next && !p[3]) return; const a = [x, y, z], b = [q[0], q[2], q[1]]; Z.set(x, 0, z).normalize(); X.set(-Z.z, 0, Z.x); put(i, big ? 1 : 0, M.makeBasis(X, Y, Z.negate()).setPosition(...a));
    if (next === 1) { put(i, 2, along(a, b)); runs.push([a, b]); }
    if (next === 2) { const mid = [(x + q[0]) / 2, (y + q[2]) / 2, (z + q[1]) / 2], e = .02, l = [mid[0] + (x - mid[0]) * e, mid[1], mid[2] + (z - mid[2]) * e], r = [mid[0] + (b[0] - mid[0]) * e, mid[1], mid[2] + (b[2] - mid[2]) * e]; put(i, 3, along(a, l)); put(i, 3, along(b, r)); runs.push([a, l], [b, r]); }
    if (next === 3) { /* a gate that stands open: its two leaves lie back along the road, out of the way */ const w = Math.hypot(b[0] - x, b[2] - z) * .47, k = 1 / Math.hypot(x, z), ox = x * k * w, oz = z * k * w; for (const e of [a, b]) { const f = [e[0] + ox, e[1], e[2] + oz]; put(i, 3, along(e, f)); runs.push([e, f]); } } });
  /* each stretch is one piece, whatever it is made of: a call to the chip costs a phone more than these few corners (v2.797.0; it was up to four a stretch) */
  const shapes = [stake, tall, rails, leaf], tint = [wood, wood, old, old];
  for (const set of S) { const b = new THREE.Box3(), v = new THREE.Vector3(), pos = [], nor = [], col = [], ix = []; let k = 0;
    set.forEach((L, n) => L.forEach(t => { const q = shapes[n].clone().applyMatrix4(t); b.expandByPoint(v.setFromMatrixPosition(t)); b.expandByPoint(v.set(1, 0, 0).applyMatrix4(t)); pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array); const m = q.attributes.position.count; for (let i = 0; i < m; i++) col.push(tint[n].r, tint[n].g, tint[n].b); for (const i of q.index.array) ix.push(i + k); k += m; }));
    if (!k) continue; const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); w.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); w.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); w.setIndex(ix); made.push(w);
    const q = new THREE.Mesh(w, mat); q.frustumCulled = false; q.name = 'rim'; g.add(q); parts.push([q, b.expandByScalar(2)]); }
  return { group: g, runs, see() { for (const [q, b] of parts) q.visible = P.seen(id, b); }, end() { g.removeFromParent(); for (const x of made) x.dispose(); } };
}
