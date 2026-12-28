/* village-rim.js · where the village ends for now: a low wooden fence all the way round, open where the river runs, and a closed gate on every road that will
   go on one day. Nobody is stopped by nothing (the owner, 28 Dec 2026: "best to not limit where we can go as much possible to not ruin immersion").
     const F = rim(P, 'village', map, { light, far })      F.group      F.see()  what of it is in the picture      F.end()
   map: walkmap() in square3d.js; it lets people go as far as R - 1 */
import { THREE } from './impostor-3d/stage.js';
const TAU = Math.PI * 2;
export function rim(P, id, map, o = {}) {
  const R = (o.far || 104) + 1, LONG = 3.2, g = new THREE.Group(), made = [], wood = P.round(new THREE.MeshLambertMaterial({ color: '#8a6a4a' }), id); g.name = 'rim'; made.push(wood);
  const box = (w, h, d, x, y, z, turn = 0) => { const b = new THREE.BoxGeometry(w, h, d); if (turn) b.rotateZ(turn); return b.translate(x, y, z); };
  const one = L => { const pos = [], nor = [], ix = []; let k = 0; for (const b of L) { pos.push(...b.attributes.position.array); nor.push(...b.attributes.normal.array); for (const i of b.index.array) ix.push(i + k); k += b.attributes.position.count; b.dispose(); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setIndex(ix); made.push(q); return q; };
  const post = box(.17, 1.25, .17, -LONG / 2, .42, 0), fence = one([post, box(LONG, .13, .07, 0, .86, 0), ...(o.light ? [] : [box(LONG, .13, .07, 0, .46, 0)])]);
  const gate = one([box(.26, 1.9, .26, -LONG / 2, .75, 0), box(.26, 1.9, .26, LONG / 2, .75, 0), box(LONG, .14, .08, 0, 1.18, 0), box(LONG, .14, .08, 0, .30, 0), box(LONG * .5, .12, .06, -LONG / 4, .74, .01, .5), box(LONG * .5, .12, .06, LONG / 4, .74, .01, -.5)]);
  /* the ground just inside of it: a post stands as deep as the land does there */
  const N = Math.round(TAU * R / LONG), arcs = 8, S = [...Array(arcs)].map(() => [[], []]), parts = [], m = new THREE.Matrix4(), e = new THREE.Euler();
  for (let i = 0; i < N; i++) { const a = i / N * TAU, x = Math.cos(a) * R, z = Math.sin(a) * R, in_ = k => [x * (1 - k / R), z * (1 - k / R)]; const near = [1.5, 2.5, 4, 6, 9].map(in_).find(p => map.free(...p)) || in_(2); if (map.kind(...near) === 'water' || map.kind(...in_(3)) === 'water') continue; const y = map.height(...near), road = [2, 3].some(k => map.kind(...in_(k)) === 'road'), next = (i + 1) / N * TAU, n2 = [1.5, 2.5, 4].map(k => [Math.cos(next) * (R - k), Math.sin(next) * (R - k)]).find(p => map.free(...p)), lean = n2 ? Math.max(-.25, Math.min(.25, Math.atan2(map.height(...n2) - y, LONG))) : 0;
    e.set(0, -a - Math.PI / 2, 0); m.makeRotationFromEuler(e).multiply(new THREE.Matrix4().makeRotationZ(-lean)); m.setPosition(x, y, z); S[Math.floor(i / N * arcs)][road ? 1 : 0].push(m.clone()); }
  for (const pair of S) pair.forEach((L, k) => { if (!L.length) return; const q = new THREE.InstancedMesh(k ? gate : fence, wood, L.length), b = new THREE.Box3(), v = new THREE.Vector3(); L.forEach((t, i) => { q.setMatrixAt(i, t); b.expandByPoint(v.setFromMatrixPosition(t)); }); q.frustumCulled = false; q.name = 'rim'; g.add(q); parts.push([q, b.expandByScalar(2)]); });
  return { group: g, see() { for (const [q, b] of parts) q.visible = P.seen(id, b); }, end() { g.removeFromParent(); for (const [q] of parts) q.dispose(); for (const x of made) x.dispose(); } };
}
