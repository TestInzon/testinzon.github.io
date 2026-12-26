/* What moves in the air of several of Impostor's places: falling snow round the lens, and birds. Everything is placed by time alone. */
import { THREE, P, merge, S, HP, rnd, clamp } from './stage.js';
const O = new THREE.Object3D();
/* snow (or rain) in a box that follows the lens, so a few hundred flakes fill any view */
export function falling(g, n, o = {}) {
  const [bx, by, bz] = o.box || [36, 22, 36], m = new THREE.InstancedMesh(o.geo || new THREE.SphereGeometry(o.size || 0.05, 6, 4), new THREE.MeshBasicMaterial({ color: o.col || '#ffffff', transparent: true, opacity: o.a ?? 0.92, depthWrite: false }), n); m.frustumCulled = false; g.add(m);
  const wrap = (v, s) => ((v % s) + s) % s;
  return { mesh: m, tick(t, cam, hide) { const cx = cam ? cam.x - (o.x || 0) : 0, cy = cam ? cam.y : 6, cz = cam ? cam.z : 0, v = o.speed || 1.5, w = o.wind || 0.7;
    for (let i = 0; i < n; i++) { const s = 0.6 + rnd(i + 3) * 0.9, x = cx - bx / 2 + wrap(rnd(i) * bx - cx + t * w * s + Math.sin(t * 0.7 + i) * 0.5, bx), y = cy - by / 2 + wrap(rnd(i + 9) * by - cy - t * v * s, by), z = cz - bz / 2 + wrap(rnd(i + 21) * bz - cz + Math.cos(t * 0.6 + i * 2) * 0.4, bz); O.position.set(x, y, z); O.rotation.set(0, 0, 0); O.scale.setScalar(hide && hide(x, y, z) || cam && (x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 < 9 ? 0 : s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); } m.instanceMatrix.needsUpdate = true; } };
}
/* birds: at(i, t) says where each one is; they face the way they fly */
export function flock(g, n, o = {}) {
  const c = o.col || '#1c2348', w = o.wing || '#28305c', b = [], q = []; P(b, S(0.16, 10, 8), o.belly || c, [0, 0, 0], [0, 0, 0], [2.1, 0.8, 0.8]); P(b, S(0.12, 8, 6), c, [0.33, 0.05, 0]); P(b, new THREE.ConeGeometry(0.05, 0.18, 6), o.beak || c, [0.48, 0.03, 0], [0, 0, -HP]); P(b, S(0.12, 8, 6), c, [-0.38, 0, 0], [0, 0, 0], [1.6, 0.25, 0.8]); P(q, S(0.34, 10, 6), w, [0, 0, 0.32], [0, 0, 0], [0.5, 0.1, 1.05]);
  const BG = merge(b), WG = merge(q), mat = o.mat || new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), all = [], a = new THREE.Vector3(), z = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const e = new THREE.Group(), l = new THREE.Mesh(WG, mat), r = new THREE.Mesh(WG, mat), rr = new THREE.Group(); r.rotation.y = Math.PI; rr.add(r); e.add(new THREE.Mesh(BG, mat), l, rr); e.scale.setScalar(o.k || 1); g.add(e); all.push({ e, l, rr }); }
  return { all, tick(t, at) { all.forEach((p, i) => { at(i, t, a); at(i, t + 0.05, z); p.e.position.copy(a); const s = z.sub(a); p.e.rotation.y = Math.atan2(-s.z, s.x); p.e.rotation.z = clamp(s.y * 3, -0.5, 0.5); const glide = o.glide ? clamp(Math.sin(t * 0.5 + i * 2) * 3, 0.12, 1) : 1, f = Math.sin(t * (o.beat || 8.5) + i * 1.7) * 0.75 * glide; p.l.rotation.x = -f; p.rr.rotation.x = f; }); } };
}
