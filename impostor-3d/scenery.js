/* Scenery several of Impostor's places share: a sky that turns from night to day, falling snow or rain round the
   lens, birds, pines, books. Everything is placed by time alone. */
import { THREE, P, merge, S, RB, rod, TAU, HP, canvasTex, rnd, clamp } from './stage.js';
const O = new THREE.Object3D(), blob = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const paint = (stops, more) => canvasTex(1024, 512, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h * 0.62); stops.forEach(([k, col]) => q.addColorStop(k, col)); c.fillStyle = q; c.fillRect(0, 0, w, h); if (more) more(c, w, h); });
const glowT = (core, a, b) => canvasTex(256, 256, (c, w) => { const q = c.createRadialGradient(w / 2, w / 2, 30, w / 2, w / 2, 127); q.addColorStop(0, a); q.addColorStop(1, b); c.fillStyle = q; c.fillRect(0, 0, w, w); c.fillStyle = core; blob(c, w / 2, w / 2, 48); });
/* the sky round everything: night and day pictures, a moon that sets and a sun that rises. at: [x, z] on the sky */
export function sky(g, o) {
  const R = o.R || 60, night = paint(o.night, (c, w, h) => { for (let i = 0; i < (o.stars ?? 240); i++) { c.fillStyle = `rgba(255,245,215,${0.3 + rnd(i) * 0.7})`; blob(c, rnd(i * 2 + 1) * w, rnd(i * 3 + 2) * h * 0.4, rnd(i + 3) > 0.93 ? 2.2 : 1.1); } });
  const day = paint(o.day, (c, w, h) => { c.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < (o.clouds ?? 24); i++) { const x = rnd(i + 4) * w, y = h * (0.2 + rnd(i + 9) * 0.2), k = 0.4 + rnd(i) * 0.8; for (let j = 0; j < 5; j++) blob(c, x + j * 13 * k, y - Math.sin(j * 0.8) * 7 * k, 10 * k); } });
  const mk = (r, m, y) => { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 20), m); e.rotation.y = y; g.add(e); return e; }, dm = new THREE.MeshBasicMaterial({ map: day, side: THREE.BackSide, fog: false, transparent: true, opacity: 0, depthWrite: false });
  mk(R, new THREE.MeshBasicMaterial({ map: night, side: THREE.BackSide, fog: false }), 0.4); const D2 = mk(R - 2, dm, 0.9); D2.renderOrder = -3;
  const pic = (t, s, at) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); m.position.set(at[0], 10, at[1]); m.renderOrder = -2; g.add(m); return m; };
  const moon = pic(glowT('#fff1c9', 'rgba(255,240,200,.5)', 'rgba(255,240,200,0)'), R * 0.27, o.moon || [11, -R * 0.76]), sun = pic(glowT('#fffbe6', 'rgba(255,226,150,.8)', 'rgba(255,205,130,0)'), R * 0.4, o.sun || [-R * 0.16, -R * 0.75]), my = o.my ?? R * 0.32;
  const mid = new THREE.Vector3(), face = m => { mid.set(0, 2, 0); g.updateWorldMatrix(true, false); m.lookAt(g.localToWorld(mid)); }; return D => { dm.opacity = D; D2.visible = sun.visible = D > 0.001; sun.material.opacity = Math.min(1, D * 1.6); sun.position.y = 1 + my * 0.75 * D; face(sun); moon.material.opacity = 1 - D; moon.position.y = my - D * 9; face(moon); };
}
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
export function pine(L, x, y, z, k, c = ['#2f5f48', '#35694a'], snow) { rod(L, [x, y, z], [x, y + 1.1 * k, z], 0.16 * k, '#4a3226', 0.13 * k, 6); for (let i = 0; i < 4; i++) { const r = (1.15 - i * 0.26) * k, h = 1.15 * k, h0 = y + (0.75 + i * 0.68) * k; P(L, new THREE.ConeGeometry(r, h, 9), c[i % c.length], [x, h0 + h / 2, z], [0, i, 0]); if (snow) P(L, new THREE.ConeGeometry(r * 0.72, h * 0.62, 9), snow, [x, h0 + h * 0.72, z], [0, i, 0]); } }
export const BOOKS = ['#8f2a38', '#2f5d6b', '#c48a3a', '#4d6e4b', '#5a3d6b', '#b8a888', '#274060', '#7a4a2c'];
/* a row of books standing on a shelf along x, their backs to +z */
export function row(L, x0, x1, y, z, seed, h = 0.62, d = 0.34) { let x = x0, i = 0; while (x < x1 - 0.1) { const w = 0.1 + rnd(seed + i) * 0.13, hh = h * (0.68 + rnd(seed * 3 + i) * 0.3), lean = rnd(seed * 7 + i * 5) > 0.9 ? 0.18 : 0; if (rnd(seed * 5 + i) > 0.05) { const c = BOOKS[Math.floor(rnd(seed * 2 + i * 3) * BOOKS.length)]; P(L, new THREE.BoxGeometry(w, hh, d), c, [x + w / 2, y + hh / 2, z], [0, 0, lean]); if (rnd(seed + i * 9) > 0.45) P(L, new THREE.BoxGeometry(w * 0.8, 0.03, 0.012), '#e6c878', [x + w / 2 - lean * hh * 0.25, y + hh * 0.76, z + d / 2], [0, 0, lean]); } x += w + 0.012 + lean * hh; i++; } }
/* a street lamp: post into L, its light into G */
export function post(L, G, x, y, z, h = 3.3, c = '#22202e') { rod(L, [x, y, z], [x, y + h, z], 0.08, c, 0.055, 6); P(G, S(0.24, 12, 8), '#ffe3a0', [x, y + h + 0.16, z]); P(L, new THREE.ConeGeometry(0.3, 0.2, 10), c, [x, y + h + 0.45, z]); }
/* a wall seen from inside only: from behind it isn't there, so a lens may stand outside the room */
export function inner(L, pts, holes, col, pos, ry, uvCol) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p)))); const g = new THREE.ShapeGeometry(s); g.deleteAttribute('uv'); P(L, g, col, pos, [0, ry, 0]); }
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export const arch = (x0, y0, x1, y1, n = 12) => { const r = (x1 - x0) / 2, c = (x0 + x1) / 2, o = [[x0, y0], [x1, y0]]; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; o.push([c + Math.cos(a) * r, y1 - r + Math.sin(a) * r]); } return o; };
