/* race-works.js: what several tracks share: slopes beside the road, a
   bridge, a gallery, the ramp where the lanes part, trees, houses, and the
   place behind the cars at the 3, 2, 1. Only the tracks that use it load it. */
import { THREE, P, merge, paint, glow, sky, tex, rnd, clamp, lerp, HP, TAU } from './podium3d-kit.js?v=1';
export { THREE, P, merge, paint, glow, sky, tex, rnd, clamp, lerp, HP, TAU };
export const C = h => new THREE.Color(h);
export const box = new THREE.BoxGeometry(1, 1, 1), ball = new THREE.IcosahedronGeometry(1, 1), rock = new THREE.IcosahedronGeometry(1, 0), cyl = new THREE.CylinderGeometry(1, 1, 1, 10), cone = new THREE.ConeGeometry(1, 1, 8), bead = new THREE.OctahedronGeometry(1, 1), pole = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
{ const p = ball.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i).normalize(); ball.attributes.normal.setXYZ(i, v.x, v.y, v.z); } }
/* a colour that wanders between two others, the same at the same spot */
export const mix = (a, b) => { const x = C(a), y = C(b), z = C(a); return (k => z.copy(x).lerp(y, clamp(k, 0, 1))); };
export const speck = (x, y) => rnd(Math.round(x * 7) * 1.37 + Math.round(y * 5) * 3.11);

/* land on both sides. far, near: the edges, in metres from the road; land(s, d, far): its height; hue(s, d, far, v): its colour */
export function slopes(c, far, near, land, hue) {
  for (const f of [1, 0]) { const ds = f ? far : near, sg = f ? -1 : 1; for (let i = 1; i < ds.length; i++) { const e = d => s => [sg * (c.H + d), land(s, d, f)], p = e(ds[i - 1]), q = e(ds[i]), m = (ds[i - 1] + ds[i]) / 2; c.strip(c.a, c.b, 2, f ? q : p, f ? p : q, (v, s) => hue(s, m, f, v)); } }
}
export const gully = c => s => { let k = 0; for (const m of c.marks) if (m.kind === 'bridge') k = Math.max(k, c.bump(s, m.s, m.half * 0.55, m.half * 0.55)); return k; };
export const DEEP = 3.6;   // how deep a gully is: shallow enough to see the water in it
/* the road's bends: gentler towards the far side than away from it, so that what lies far out there (the sea, the towers) never folds over itself */
export const bends = f => s => { const t = f(s); return t > 0 ? t * 0.55 : t; };
/* marks one after another, clear of the start and the finish */
export const order = (kinds, make, every = 46) => c => { const a = 15, b = c.len - 14, n = Math.max(1, Math.round((b - a) / every)), first = Math.round(c.from * 8), l = []; for (let i = 0; i < n; i++) { const kind = kinds[(i + first) % kinds.length], s = a + (i + 0.5) * (b - a) / n, m = { kind, s, ...make[kind] }; const w = Math.min(m.half, (b - a) / n / 2); if (m.high) m.high *= Math.min(1, w / m.half * 1.05); m.half = w; l.push(m); } return l; };
/* a bridge over a gully: o.water, o.wall, o.post, o.knob */
export function bridge(c, m, o) {
  const { H, a, b } = c; if (m.s < a || m.s >= b) return;
  c.strip(m.s - 9, m.s + 9, 1.5, () => [-H - 26, 0.3 - DEEP], () => [H + 22, 0.3 - DEEP], typeof o.water === 'function' ? o.water : (v, s) => (Math.sin(v.x * 1.9 + v.z * 1.3) + Math.sin(v.z * 2.7 - v.x) > 1.1 ? '#d9f4ff' : o.water), true);
  const L = m.half; for (const e of [-1, 1]) { const l = e * (H + 0.62); for (let x = -L; x < L - 0.01; x += 1) if (o.wall) c.P(box, o.wall, m.s + x + 0.5, l, o.rail ? 0.95 : 0.42, null, o.rail ? [1.04, 0.16, 0.16] : [1.02, 0.84, 0.34]); for (let x = -L; x <= L; x += L / 2) { c.P(box, o.post, m.s + x, l, 0.62, null, [0.5, 1.24, 0.5]); if (o.knob) c.P(ball, o.knob, m.s + x, l, 1.42, null, [0.32, 0.32, 0.32]); } c.P(box, o.under || o.post, m.s, e * (H - 0.1), -0.55, null, [L * 2 + 0.6, 1, 0.8]); for (const x of [-L * 0.55, L * 0.55]) c.P(box, o.under || o.post, m.s + x, e * (H - 1), -2.2, null, [0.9, 3, 0.9]); }
}
/* a gallery: a roof over the first lane only, open towards the camera, so that no car is ever hidden */
export function gallery(c, m, o) {
  const { H, a, b } = c, u0 = Math.max(a, m.s - m.half), u1 = Math.min(b, m.s + m.half), top = 6.4, over = Math.min(3, H * 0.5); if (u1 <= u0) return;
  c.strip(u0, u1, 2, () => [-H - 7, top + 2], s => [-H - 1.5, top + 1.2 + Math.sin(s * 1.7) * (o.rough || 0)], o.hill || o.roof); c.strip(u0, u1, 2, s => [-H - 1.5, top + 1.2 + Math.sin(s * 1.7) * (o.rough || 0)], s => [-H + over, top + Math.sin(s * 2.3) * (o.rough || 0)], o.roof);
  c.strip(u0, u1, 2, s => [-H + over, top + Math.sin(s * 2.3) * (o.rough || 0)], () => [-H + over - 0.2, top - 0.9], o.edge); c.strip(u0, u1, 2, () => [-H - 0.6, top + 1], () => [-H - 0.45, 0], o.wall); c.veil(u0, u1, o.shade || '#0d1524', 0.28);
  for (let x = -m.half; x <= m.half + 0.1; x += 4) { const s = m.s + x; if (s < a || s >= b) continue; c.P(box, o.post, s, -H - 0.35, 3, null, [0.7, 6, 0.5]); c.P(box, o.beam || o.post, s, -H + over / 2 - 0.5, top - 0.4, null, [0.7, 0.6, over + 1]); c.P(box, o.post, s, H + 0.7, 0.5, null, [0.7, 1, 0.6]); if (o.lamp) c.shine(ball, o.lamp, s + 2, -H - 0.1, 3.6, null, [0.3, 0.34, 0.3]); }
}
/* where the lanes part: the ground between them, and the far lanes' ramp on arches when they go over */
export function parting(c, m, o) {
  const u0 = Math.max(c.a, m.s - m.half), u1 = Math.min(c.b, m.s + m.half), edge = s => c.mid - c.gapAt(s) / 2; if (u1 <= u0) return;
  c.strip(u0, u1, 1.5, s => [edge(s) + Math.min(0.5, c.gapAt(s) / 4), 0.02], s => [c.mid + c.gapAt(s) / 2, 0.02], o.floor, true);
  if (m.high > 1) { const y = s => c.liftAt(s, true), w = s => Math.min(0.42, c.gapAt(s) / 5), rail = s => y(s) + Math.min(0.6, y(s) * 0.5);
    c.strip(u0, u1, 1.5, s => [edge(s) - 0.05, y(s) + 0.02], s => [edge(s) - 0.04, rail(s)], o.wall, true); c.strip(u0, u1, 1.5, s => [edge(s) - 0.05, rail(s)], s => [edge(s) + w(s), rail(s)], o.cap, true); c.strip(u0, u1, 1.5, s => [edge(s) + w(s), rail(s)], s => [edge(s) + w(s), -0.1], o.wall, true);
    for (let s = Math.ceil(u0 / 2.6) * 2.6; s < u1; s += 2.6) { const h = y(s); if (h > 1.3) { c.P(box, o.arch, s, edge(s) + 0.4, h * 0.3, null, [1.5, h * 0.6, 0.1], false); c.P(ball, o.arch, s, edge(s) + 0.4, h * 0.6, null, [0.75, 0.6, 0.06], false); } } }
  if (o.dress) for (let i = 0; i < 9; i++) { const s = m.s + (i / 8 - 0.5) * m.half * 1.2, g = c.gapAt(s); if (s >= c.a && s < c.b && g > 2.6) o.dress(s, c.mid + 0.8 + rnd(i) * 0.6, i); }
}
/* leaves lit from above: dark below, light on top */
export const leaves = (lo, hi, y, r) => { const f = mix(lo, hi); return v => f((v.y - y + r) / (2 * r)); };

/* Behind the cars at the 3, 2, 1: sky, land, road, checkered line. dress(L, g, S) adds the place itself:
   L is lit, S shines by itself. It returns { light, update(t, still) }. */
export function startPlace(o, p, dress) {
  const g = new THREE.Group(), L = [], S = []; g.add(sky(p.sky, p.paint));
  const land = new THREE.Mesh(new THREE.PlaneGeometry(260, 200).rotateX(-HP), new THREE.MeshLambertMaterial({ color: p.land })); land.position.y = -0.04; g.add(land);
  const rd = tex(512, 1024, (x, W, H) => { x.fillStyle = p.road.base; x.fillRect(0, 0, W, H); for (let i = 0; i < 1500; i++) { x.fillStyle = p.road.specks[i % 2]; x.fillRect(rnd(i + 1) * W, rnd(i + 2) * H, 3, 3); } }); rd.wrapT = THREE.RepeatWrapping; rd.repeat.set(1, 4);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(29, 90).rotateX(-HP), new THREE.MeshLambertMaterial({ map: rd })); road.position.z = 20; g.add(road);
  const chk = tex(512, 128, (x, W, H) => { for (let q = 0; q < 4; q++) for (let r = 0; r < 16; r++) { x.fillStyle = (r + q) % 2 ? '#15171d' : '#f8f8f4'; x.fillRect(r * 32, q * 32, 32, 32); } }); chk.wrapS = THREE.RepeatWrapping; chk.repeat.set(4, 1);
  const start = new THREE.Mesh(new THREE.PlaneGeometry(29, 1.9).rotateX(-HP), new THREE.MeshLambertMaterial({ map: chk })); start.position.set(0, 0.012, o.front); g.add(start);
  const kb = p.kerb || ['#e8414f', '#fbfbf7']; for (const x of [-14.7, 14.7]) for (let i = -20; i < 40; i++) P(L, box, kb[(i + 20) % 2], [x, 0.06, i * 1.2 + 0.6], undefined, [0.5, 0.16, 1.18]);
  const moves = dress(L, g, S) || (() => {}); g.add(new THREE.Mesh(merge(L), paint())); if (S.length) g.add(new THREE.Mesh(merge(S), glow({ fog: false })));
  return { group: g, light: p.light, update(t, s) { moves(s && s.calm ? 0 : t); } };
}
export const puffs = (col, n, y0, y1) => (c, W, H) => { for (let i = 0; i < n; i++) { c.fillStyle = col; const x = rnd(i) * W, y = H * (y0 + rnd(i + 20) * (y1 - y0)), k = 0.5 + rnd(i + 40); for (let j = 0; j < 6; j++) { c.beginPath(); c.ellipse(x + (j - 2.5) * 17 * k, y - Math.sin(j / 5 * Math.PI) * 9 * k, 19 * k, 9 * k, 0, 0, TAU); c.fill(); } } };
/* side by side at the start line: n things on either side of the road */
export const beside = (n, near, far, f) => { for (let i = 0; i < n; i++) f(i, (i % 2 ? 1 : -1) * lerp(near, far, rnd(i)), -26 + rnd(i + 60) * 36, 0.9 + rnd(i + 30) * 0.8); };
