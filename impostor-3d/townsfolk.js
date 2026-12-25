/* Passers-by: simple animal townsfolk, never one of the ten players and never the five faces we may not use.
   Muted colours, dot eyes, a plain walk; each is placed by time alone. */
import { THREE, P, merge, S, RB, rod, TAU, HP, solid, rnd, lerp } from './stage.js';
import { lathe, xf } from './kit.js';
const SP = {
  fox: ['#b5683c', '#f0e2d0', L => { for (const k of [1, -1]) { P(L, new THREE.ConeGeometry(0.1, 0.26, 10), '#b5683c', [-0.02, 0.3, 0.15 * k], [0.2 * k, 0, 0]); } P(L, S(0.13, 12, 8), '#f0e2d0', [0.22, -0.06, 0], [0, 0, -0.1], [1.5, 0.7, 0.8]); P(L, S(0.04, 8, 6), '#2a1a14', [0.41, -0.05, 0]); }],
  rabbit: ['#a89a94', '#efe6de', L => { for (const k of [1, -1]) P(L, S(0.09, 10, 8), '#a89a94', [-0.04, 0.46, 0.1 * k], [0.12 * k, 0, 0.12], [0.6, 2.9, 0.8]); P(L, S(0.12, 12, 8), '#efe6de', [0.2, -0.08, 0], [0, 0, 0], [0.8, 0.7, 1.1]); P(L, S(0.035, 8, 6), '#c77f86', [0.3, -0.03, 0]); }],
  badger: ['#6a6a74', '#f0eee8', L => { P(L, S(0.27, 14, 10), '#f0eee8', [0.045, 0.0, 0], [0, 0, 0], [1, 1.02, 0.34]); for (const k of [1, -1]) { P(L, S(0.24, 14, 10), '#34343e', [0.055, 0.02, 0.085 * k], [0, 0, 0], [1, 0.98, 0.42]); P(L, S(0.07, 8, 6), '#34343e', [-0.04, 0.24, 0.17 * k]); } P(L, S(0.11, 12, 8), '#f0eee8', [0.24, -0.08, 0], [0, 0, 0], [1.2, 0.7, 0.8]); P(L, S(0.045, 8, 6), '#1c1c24', [0.37, -0.05, 0]); }],
  mouse: ['#8f8a86', '#e6d6cc', L => { for (const k of [1, -1]) { P(L, S(0.17, 12, 8), '#8f8a86', [-0.05, 0.22, 0.23 * k], [0, 0, 0], [0.35, 1, 1]); P(L, S(0.12, 12, 8), '#d9a9a4', [-0.0, 0.22, 0.235 * k], [0, 0, 0], [0.3, 1, 1]); } P(L, S(0.09, 10, 8), '#e6d6cc', [0.23, -0.07, 0], [0, 0, 0], [1.4, 0.8, 0.9]); P(L, S(0.035, 8, 6), '#c77f86', [0.36, -0.05, 0]); }],
  frog: ['#7d9a5e', '#dfe6c0', L => { for (const k of [1, -1]) P(L, S(0.1, 12, 8), '#7d9a5e', [0.06, 0.24, 0.14 * k]); P(L, S(0.22, 14, 8), '#dfe6c0', [0.07, -0.12, 0], [0, 0, 0], [1, 0.5, 1.1]); }],
  hedgehog: ['#d9b48c', '#f0dcc0', L => { P(L, S(0.31, 14, 10), '#6a4e3a', [-0.07, 0.05, 0], [0, 0, 0], [0.95, 1.02, 1.05]); for (let i = 0; i < 16; i++) { const a = rnd(i) * 2.6 + 0.3, b = (rnd(i + 7) - 0.5) * 2.4; P(L, new THREE.ConeGeometry(0.035, 0.16, 5), '#54402f', [-0.09 - Math.cos(a - 1.2) * 0.26 * 0.5, 0.08 + Math.sin(a) * 0.28, Math.sin(b) * 0.27], [Math.sin(b), 0, 0.7 + a * 0.3]); } P(L, S(0.1, 10, 8), '#f0dcc0', [0.22, -0.05, 0], [0, 0, 0], [1.4, 0.8, 0.9]); P(L, S(0.04, 8, 6), '#2a1a14', [0.36, -0.03, 0]); }]
};
const COATS = ['#5a6e8c', '#8c5a5a', '#6e7a56', '#7a648c', '#9a7a4a', '#4f6e6e'];
export function person(kit, kind, o = {}) { // o: kid, police, umbrella, lantern, coat
  const [fur, light, extra] = SP[kind], g = new THREE.Group(), L = [], H = [], coat = o.police ? '#26355c' : o.coat || COATS[Math.floor(rnd(o.n || 1) * 6)];
  lathe(L, [[0.001, 0.42], [0.3, 0.42], [0.31, 0.55], [0.26, 0.85], [0.2, 1.08], [0.001, 1.14]], coat); P(L, new THREE.TorusGeometry(0.17, 0.05, 8, 18), o.police ? '#1b2646' : light, [0, 1.09, 0], [HP, 0, 0]);
  if (o.police) { P(L, new THREE.TorusGeometry(0.29, 0.03, 6, 20), '#14141c', [0, 0.72, 0], [HP, 0, 0]); for (let i = 0; i < 3; i++) P(L, S(0.026, 6, 5), '#f0c75a', [0.27 - i * 0.02, 0.82 + i * 0.1, 0]); }
  P(H, S(0.28, 18, 12), kind === 'hedgehog' || kind === 'badger' ? (kind === 'badger' ? '#34343e' : fur) : fur, [0, 0, 0]); extra(H); for (const k of [1, -1]) { P(H, S(0.034, 8, 6), '#17121c', kind === 'frog' ? [0.14, 0.26, 0.14 * k] : [0.235, 0.06, 0.115 * k]); if (kind === 'badger') P(H, S(0.014, 6, 4), '#ffffff', [0.268, 0.075, 0.112 * k]); }
  if (o.police) { lathe(H, [[0.3, 0.14], [0.31, 0.17], [0.27, 0.2], [0.26, 0.34], [0.17, 0.5], [0.001, 0.56]], '#26355c', [0, 0.02, 0]); P(H, S(0.05, 8, 6), '#f0c75a', [0.255, 0.33, 0], [0, 0, 0], [0.5, 1.2, 1]); P(H, S(0.04, 8, 6), '#f0c75a', [0, 0.6, 0]); }
  xf(L, H, [0.02, 1.36, 0]);
  if (o.umbrella) { rod(L, [0.12, 0.9, 0.3], [0.12, 2.0, 0.24], 0.018, '#2a2030', 0.018, 5); lathe(L, [[0.001, 0.22], [0.62, 0.0], [0.68, 0.0], [0.56, 0.14], [0.3, 0.3], [0.001, 0.36]], o.umbrella, [0.12, 1.72, 0.22]); }
  const body = solid(L, kit.set, kit.ink, false); g.add(body);
  const limb = (c, r, len, foot) => { const l = []; rod(l, [0, 0, 0], [0, -len, 0], r, c, r * 0.9, 8); P(l, S(r * 1.35, 10, 6), foot, [r * 0.5, -len, 0], [0, 0, 0], [1.5, 0.75, 1]); return merge(l); };
  const lg = limb(o.police ? '#1b2646' : '#4a4250', 0.075, 0.4, '#2a2230'), ag = limb(coat, 0.065, 0.4, fur), mk = (geo, x, y, z) => { const m = new THREE.Group(); m.position.set(x, y, z); m.add(new THREE.Mesh(geo, kit.set)); if (kit.ink) m.add(new THREE.Mesh(geo, kit.ink)); g.add(m); return m; };
  const l1 = mk(lg, 0, 0.46, 0.12), l2 = mk(lg, 0, 0.46, -0.12), a1 = mk(ag, 0, 1.0, 0.25), a2 = mk(ag, 0, 1.0, -0.25);
  if (o.lantern) { const q = []; P(q, RB(0.14, 0.2, 0.14, 0.03), '#ffe3a0', [0.04, -0.62, 0]); a2.add(new THREE.Mesh(merge(q), kit.glow)); }
  const k = o.kid ? 0.68 : 1.02; g.scale.setScalar(k); if (o.kid) body.scale.set(1.05, 1, 1.05);
  return { g, k, step(d, still) { // d: distance walked, so feet never slide
    const f = d / (0.95 * k) * Math.PI, s = still ? 0 : 1, sw = o.kid ? 0.85 : 0.55; l1.rotation.z = Math.sin(f) * sw * s; l2.rotation.z = -Math.sin(f) * sw * s; a1.rotation.z = o.umbrella ? 1.5 : -Math.sin(f) * sw * 0.8 * s; a2.rotation.z = o.lantern ? 0.5 : Math.sin(f) * sw * 0.8 * s; a1.rotation.x = 0.12; a2.rotation.x = -0.12; body.position.y = Math.abs(Math.cos(f)) * (o.kid ? 0.09 : 0.035) * s; body.rotation.x = Math.sin(f) * 0.04 * s; } };
}
/* walk a polyline at a steady pace, starting again when the end is reached (both ends are out of sight) */
export function stroll(p, pts, speed, off, y) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal'), len = c.getLength(), a = new THREE.Vector3(), b = new THREE.Vector3();
  return (t, stand) => { const d = ((t * speed + off) % len + len) % len, u = d / len; c.getPointAt(u, a); c.getPointAt(Math.min(1, u + 0.004), b); p.g.position.copy(a); if (b.distanceToSquared(a) > 1e-8) p.g.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x); p.step(d, stand); };
}
