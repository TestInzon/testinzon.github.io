/* golden3d.js: one of the twelve golden blessings (Revelation 2 and 3) by itself, turned to its good side, round its own middle: for the scene in which they are
   given (blessings3d.js) and for the places in Stamp's hall where each of them waits (world-hall.js).
     const q = await golden(id, piece, { lite })     { p, g: a group to be placed and turned, r: half as big as it is, b: what it is made of; b.drop() when it goes }
   Each character has its own size of every piece (tools/blender/wear), so whoever comes sees theirs. */
import { THREE } from './podium3d-kit.js?v=2';
import { built, folded, apart } from './characters3d-wear.js?v=16';
const BIG = { pillar: 1.55, scepter: 1.5, whiterobe: 1.25, throneseat: 1.35, lifeshield: 1.2, lifecrown: 1, mannajar: 1.5, namestone: 1.55, lifebook: 1.5, threenames: 1.1, treefruit: 1.05 }, V = (x, y, z) => new THREE.Vector3(x, y, z);
/* what is worn on the back is shown from its good side and without the strap: the one loop that goes right round a body is left out */
const BACK = ['lifeshield', 'scepter', 'pillar'], strapless = g => {
  const P = g.attributes.position, I = g.index.array, up = new Map(), id = new Int32Array(P.count), of = []; for (let i = 0; i < P.count; i++) { const k = Math.round(P.getX(i) * 4e3) + '_' + Math.round(P.getY(i) * 4e3) + '_' + Math.round(P.getZ(i) * 4e3); let q = up.get(k); if (q === undefined) { up.set(k, q = of.length); of.push(q); } id[i] = q; }
  const top = i => { while (of[i] !== i) i = of[i] = of[of[i]]; return i; }; for (let i = 0; i < I.length; i += 3) { const a = top(id[I[i]]); of[top(id[I[i + 1]])] = a; of[top(id[I[i + 2]])] = a; }
  const hi = {}; let far = null; for (const i of I) { const q = top(id[i]), z = P.getZ(i); if (!(hi[q] >= z)) hi[q] = z; if (far === null || hi[q] > hi[far]) far = q; } g.setIndex(Array.from(I).filter((_, n) => top(id[I[n - n % 3]]) !== far));      // only the strap reaches round to the chest
  g.boundingBox = null; const b = new THREE.Box3(), v = V(0, 0, 0); for (const i of g.index.array) b.expandByPoint(v.fromBufferAttribute(P, i)); g.boundingBox = b; };
export async function golden(id, p, { lite } = {}) {
  const b = await built(id + '-' + p + (lite ? '-lite' : '')), g = new THREE.Group(), in_ = new THREE.Group(), box = new THREE.Box3(), u = V(0, 0, 0);
  if (p === 'throneseat') { const w = apart(id + '-' + p, lite); if (w) b.parts = w.parts; const F = folded({ hind: 1, arm: 1, leg: 1, seat: 1 }, {}); for (const n in b.parts) { b.parts[n].matrixAutoUpdate = false; b.parts[n].matrix.copy(F[n]); } }
  for (const n in b.parts) { const m = b.parts[n]; m.frustumCulled = false; if (!lite) m.castShadow = true; in_.add(m);
    if (BACK.includes(p)) strapless(m.geometry); else { const q = m.geometry.attributes.position, c = m.geometry.boundingBox = new THREE.Box3(); for (const i of m.geometry.index.array) c.expandByPoint(u.fromBufferAttribute(q, i)); }
    if (!m.matrixAutoUpdate) m.geometry.boundingBox.applyMatrix4(m.matrix); box.union(m.geometry.boundingBox); }
  const s = box.getSize(V(0, 0, 0)), k = (BIG[p] || .95) / Math.max(s.x, s.y, s.z), turn = new THREE.Group(); box.getCenter(in_.position).multiplyScalar(-k); in_.scale.setScalar(k);
  turn.rotation.y = BACK.includes(p) ? Math.PI : 0; turn.add(in_); g.add(turn); g.visible = false; return { p, b, g, r: Math.max(s.x, s.y) * k / 2 };
}
