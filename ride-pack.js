/* ride-pack.js — v2.807.0 · the hang glider folded on its owner's back, for whoever walks
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "Allow them to walk around with their hang glider so that they don't have to always use it just to get around with it." So on foot it is a pack:
   the two wings folded together, nose up, in the wing's own colours, held by two shoulder straps. It opens only to fly (ride3d.js).
     const p = pack(w, { main, dark, trim }, lite)      w a Character, standing or walking      p.show(yes)   p.end()
   Where it lies is worked out on each one: the body, a shell, a fin, a hat or a scarf are read once, and it lies as close behind them as it can without touching. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { P, merge, rod, ball } from './podium3d-kit.js?v=2';
import { coated } from './models3d.js?v=2.1183.0';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, u) => a + (b - a) * u, CLOTH = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, side: THREE.DoubleSide }), MADE = new Map(), LIES = new WeakMap();
/* one folded wing: a slim bundle, thick below the nose and thin at the tip, with the folds of the cloth along it */
function bundle(L, s, col, nu, nv) {
  const r = v => .034 + .072 * Math.pow(Math.sin(Math.PI * clamp(v * .86 + .13, 0, 1)), .75) * (1 - v * .42), pos = [], at = (i, j) => { const v = j / nv, a = i / nu * 6.2831853, k = r(v) * (1 + .13 * Math.cos(a * 7) * Math.min(1, v * 6)), x = s * (.066 + .030 * Math.sin(v * 2.6)) + Math.cos(a) * k * .92, z = -.085 + Math.sin(a) * k * .80; return [x, 1 - v, z]; };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); pos.push(...a, ...b, ...c, ...a, ...c, ...d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const m = new Map(), N = g.attributes.normal, K = i => pos[i * 3].toFixed(3) + pos[i * 3 + 1].toFixed(3) + pos[i * 3 + 2].toFixed(3); for (let i = 0; i < N.count; i++) { const v = m.get(K(i)) || V3(0, 0, 0); v.x += N.getX(i); v.y += N.getY(i); v.z += N.getZ(i); m.set(K(i), v); } for (let i = 0; i < N.count; i++) { const v = m.get(K(i)), l = v.length() || 1; N.setXYZ(i, v.x / l, v.y / l, v.z / l); }
  L.push({ g, col });
}
/* the whole pack, one metre long, nose up; its front lies on z = 0 and everything is behind that */
function shape(c, lite) {
  const key = [c.main, c.dark, c.trim, !!lite].join(); if (MADE.has(key)) return MADE.get(key); const L = [], n = lite ? 1 : 2, bands = v => { const y = 1 - v.y; return y < .16 ? c.dark : y < .42 ? c.main : y < .58 ? c.trim : y < .84 ? c.main : c.dark; };
  for (const s of [1, -1]) { bundle(L, s, bands, 10 * n, 16 * n); const e = [[s * .075, .985, -.09], [s * .165, .72, -.10], [s * .150, .40, -.10], [s * .075, .05, -.09]]; P(L, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(e.map(q => V3(...q))), 7 * n, .013, 6), '#ffffff'); }
  rod(L, [0, 1.0, -.055], [0, .06, -.055], .016, '#c9ced6'); ball(L, .042, c.dark, [0, 1.0, -.075]);      // the keel and the nose
  for (const [y, w, d] of [[.74, .172, .168], [.34, .150, .150]]) P(L, new THREE.TorusGeometry(1, .075, 5, 14 * n).rotateX(Math.PI / 2), '#262f3d', [0, y, -.087], [0, 0, 0], [w, .22, d * .52]);      // two bands that keep it together
  const g = merge(L); MADE.set(key, g); return g;
}
/* how far back whoever it is reaches at each height, all they wear included, as they were made: head, body, shell and fin, without arms and legs. A tail counts from where it begins */
function lies(w) {
  const sum = w.acc.length + (w.id || ''), was = LIES.get(w); if (was && was.sum === sum) return was; const n = 60, step = .04, Z = new Float32Array(n).fill(9), chest = w.bones.chest, base = V3(0, 0, 0); for (let b = chest; b && b.isBone; b = b.parent) base.add(b.userData.rest || b.position);
  const put = (x, y, z, air) => { if (Math.abs(x) > .235) return; const i = Math.floor(y / step); for (const k of [i - 1, i, i + 1]) if (k >= 0 && k < n) Z[k] = Math.min(Z[k], z - air); }, v = V3(), NO = /arm|fore|hand|leg|foot|ear|wing/i;
  w.root.traverse(m => { if (!m.isMesh || m.userData.pack || m.userData.cloth || !m.geometry.attributes.position || m.parent && m.parent.userData.left) return; const P_ = m.geometry.attributes.position, every = P_.count > 9000 ? 3 : 1;
    if (m.isSkinnedMesh) { const I = m.geometry.attributes.skinIndex, W = m.geometry.attributes.skinWeight, B = m.skeleton.bones, no = B.map(b => NO.test(b.name)), hd = B.map(b => /head|neck/.test(b.name)), k = m === w.mesh ? 2.2 : m.scale.x; for (let i = 0; i < P_.count; i += every) { let q = 0; for (let j = 1; j < 4; j++) if (W.getComponent(i, j) > W.getComponent(i, q)) q = j; const b = I.getComponent(i, q); if (no[b]) continue; put(P_.getX(i) * k, P_.getY(i) * k, P_.getZ(i) * k, hd[b] ? .05 : -.026); } return; }
    let bone = m.parent, M = null; m.updateMatrix(); M = m.matrix.clone(); while (bone && !bone.isBone && bone !== w.root) { bone.updateMatrix(); M.premultiply(bone.matrix); bone = bone.parent; } if (!bone || !bone.isBone || NO.test(bone.name)) return; const at = V3(0, 0, 0); for (let b = bone; b && b.isBone; b = b.parent) at.add(b.userData.rest || b.position); const air = /head|neck/.test(bone.name) ? .05 : -.004; for (let i = 0; i < P_.count; i += every) { v.fromBufferAttribute(P_, i).applyMatrix4(M).add(at); put(v.x, v.y, v.z, air); } });
  /* the line it lies on. It is folded short, so that it ends under the head and lies flat against the back (the owner, 29 Dec 2026, with a picture of it standing off): as near as it goes,
     leaning in or out as their back does */
  const H = w.info.head.top, long = clamp(H * .335, .46, .68), neck = w.bones.neck.userData.rest.y + base.y, zAt = y => Z[clamp(Math.floor(y / step), 0, n - 1)]; let best = null;
  for (let y1 = neck + .05; y1 >= neck - .24; y1 -= .02) for (let s = -.6; s <= .5; s += .04) { const c = 1 / Math.hypot(1, s), y0 = y1 - long * c; if (y0 < .22) continue; let z0 = 9, sum_ = 0, m = 0; for (let y = y0; y <= y1; y += step / 2) { const z = zAt(y); if (z < 8) z0 = Math.min(z0, z + s * (y - y0)); } if (z0 > 8) continue; for (let y = y0; y <= y1; y += step / 2) { const z = zAt(y); if (z < 8) { sum_ += z - (z0 - s * (y - y0)); m++; } } const cost = sum_ / Math.max(1, m) + Math.abs(s) * .03 + Math.abs(y1 - neck) * .06; if (!best || cost < best.cost) best = { cost, y0, s, z0 }; }
  const o = { sum, long, base, neck, ...(best || { y0: .4, s: .2, z0: -.4 }) }; LIES.set(w, o); return o;
}
/* how far the body reaches at each height and in each direction from its middle: the real skin with a shell, a shirt and a scarf on it, read all over, since an oval round a turtle's shell stands far off its
   chest. Gives a place on it and which way is out, in the chest's own space */
const ROUND = new Map(), STEP = .04, WAYS = 48;
function reach(w) {
  const key = w.id + w.acc.length + (w.mesh ? w.mesh.geometry.uuid : '') + w.acc.map(q => q.uuid).join(); if (ROUND.has(key)) return ROUND.get(key); const rows = 45, A = new Float32Array(rows * WAYS), chest = w.bones.chest, base = V3(0, 0, 0); for (let b = chest; b && b.isBone; b = b.parent) base.add(b.userData.rest || b.position);
  const t = w.girth(), mid = y => { const r = t[clamp(Math.floor(y / .05), 0, t.length - 1)]; return (r[1] + r[2]) / 2; }, C = mid(base.y), put = (x, y, z) => { const j = Math.floor(y / STEP); if (j < 0 || j >= rows) return; const d = Math.hypot(x, z - C), i = (Math.round(Math.atan2(x, z - C) / 6.2831853 * WAYS) + WAYS) % WAYS, k = j * WAYS + i; if (A[k] < d) A[k] = d; };
  const LIMB = /arm|fore|hand|leg|foot|ear|wing|tail|head|jaw/i, edges = (P_, F, use, at) => { const n = F ? F.count : P_.count, a = V3(), b = V3(), c = V3(); for (let i = 0; i < n; i += 3) { const [p, q, r] = F ? [F.getX(i), F.getX(i + 1), F.getX(i + 2)] : [i, i + 1, i + 2]; if (!use(p) || !use(q) || !use(r)) continue; at(p, a); at(q, b); at(r, c); const k = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / .035)); for (let u = 0; u <= k; u++) for (let v = 0; v <= k - u; v++) { const x = u / k, y = v / k, z = 1 - x - y; put(a.x * x + b.x * y + c.x * z, a.y * x + b.y * y + c.y * z, a.z * x + b.z * y + c.z * z); } } };
  w.root.traverse(m => { if (!m.isMesh || m.userData.pack || m.userData.cloth || !m.geometry.attributes.position || m.parent && m.parent.userData.left) return; const P_ = m.geometry.attributes.position, F = m.geometry.index;
    if (m.isSkinnedMesh) { const I = m.geometry.attributes.skinIndex, W = m.geometry.attributes.skinWeight, B = m.skeleton.bones.map(b => !LIMB.test(b.name)), k = m === w.mesh ? 2.2 : m.scale.x; edges(P_, F, i => { let q = 0; for (let j = 1; j < 4; j++) if (W.getComponent(i, j) > W.getComponent(i, q)) q = j; return B[I.getComponent(i, q)]; }, (i, o) => o.fromBufferAttribute(P_, i).multiplyScalar(k)); return; }
    let bone = m.parent; m.updateMatrix(); const M = m.matrix.clone(); while (bone && !bone.isBone && bone !== w.root) { bone.updateMatrix(); M.premultiply(bone.matrix); bone = bone.parent; } if (!bone || !bone.isBone || LIMB.test(bone.name)) return; const at = V3(0, 0, 0); for (let b = bone; b && b.isBone; b = b.parent) at.add(b.userData.rest || b.position); edges(P_, F, () => true, (i, o) => o.fromBufferAttribute(P_, i).applyMatrix4(M).add(at)); });
  const far = (y, deg) => { const j0 = Math.floor((y - .03) / STEP), j1 = Math.floor((y + .03) / STEP), c = deg / 360 * WAYS; let most = 0; for (let j = j0; j <= j1; j++) for (let i = Math.floor(c - .5); i <= Math.ceil(c + .5); i++) if (j >= 0 && j < rows) most = Math.max(most, A[j * WAYS + (i % WAYS + WAYS) % WAYS]); return most; };
  const o = { on(y, deg, out) { const a = deg * Math.PI / 180, n = V3(Math.sin(a), 0, Math.cos(a)), oval = w.skinAt(y, deg, 0), r = Math.hypot(oval.x + base.x, oval.z + base.z - C), f = far(y, deg), /* where the skin there belongs to the head or an arm, the oval goes on */ d = (f < r * .8 ? r : Math.min(f, r + .02)) + out; return [V3(n.x * d - base.x, y - base.y, C + n.z * d - base.z), n]; } }; if (ROUND.size > 40) ROUND.clear(); ROUND.set(key, o); return o;
}
/* where a big head keeps it off the back, a soft bag fills what is between, or it would hang in the air behind them */
function padding(w, o, hem, top, soft) {
  const line = y => o.z0 - o.base.z - o.s * (y - o.y0) - .02, hi = top - .02, lo = Math.min(Math.max(hem, o.y0 + .03), hi - .26), nv = 10, nu = 16, pos = [], gap = line((lo + hi) / 2) - w.skinAt((lo + hi) / 2, 180, 0).z; if (gap > -.035) return null;
  const at = (i, j) => { const v = j / nv, y = mix(lo, hi, v), e = Math.pow(1 - Math.pow(Math.abs(v * 2 - 1), 3.2), 1 / 3.2), f = w.skinAt(y, 180, .012 + soft).z + .03, b = Math.min(f - .02, line(Math.max(y, o.y0))), m = (f + b) / 2, d = (f - b) / 2, a = i / nu * 6.2831853, p = q => Math.sign(q) * Math.pow(Math.abs(q), .62); return [p(Math.cos(a)) * .135 * mix(.72, 1, e) * (e > .001 ? 1 : 0), y - o.base.y, m + p(Math.sin(a)) * d * mix(.6, 1, e) * (e > .001 ? 1 : 0)]; };
  const idx = [], g = new THREE.BufferGeometry(); for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) pos.push(...at(i, j)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * nu + i, b = j * nu + (i + 1) % nu; idx.push(a, a + nu, b, b, a + nu, b + nu); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); return g;
}
/* a flat band along points on the body: P [[where, which way is out], …] in the chest's own space, wide, in so many pieces from point to point */
function band(P, wide, k) {
  const C = new THREE.CatmullRomCurve3(P.map(q => q[0]), false, 'centripetal'), n = (P.length - 1) * k, pos = [], idx = [], t = V3(), a = V3(), side = V3(); for (let i = 0; i <= n; i++) { const u = i / n, f = u * (P.length - 1), j = Math.min(P.length - 2, Math.floor(f)), p = C.getPoint(u); C.getTangent(u, t); a.copy(P[j][1]).lerp(P[j + 1][1], f - j).addScaledVector(t, 0); a.addScaledVector(t, -a.dot(t)).normalize(); side.crossVectors(t, a).normalize().multiplyScalar(wide / 2); pos.push(p.x - side.x, p.y - side.y, p.z - side.z, p.x + a.x * .012, p.y + a.y * .012, p.z + a.z * .012, p.x + side.x, p.y + side.y, p.z + side.z); }
  for (let i = 0; i < n; i++) for (const q of [0, 1]) { const b = i * 3 + q; idx.push(b, b + 1, b + 3, b + 1, b + 4, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const WIDE = .90;
/* whatever else is carried on the back waits while the glider is there: characters3d-own.js, hang() */
const alone = (w, yes) => { w.packed = yes; if (w.rests) w.rests(false); };
export function pack(w, c, lite) {
  alone(w, true);
  const o = lies(w), g = new THREE.Group(), body = new THREE.Mesh(shape(c, lite), CLOTH); body.userData.pack = true; body.castShadow = !lite; g.add(body); body.scale.set(WIDE, o.long, WIDE); body.position.set(-o.base.x, o.y0 - o.base.y, o.z0 - o.base.z); body.rotation.x = -Math.atan(o.s);
  /* two straps, as on a rucksack: from the pack's top over the shoulder, down the chest, round the side under the arm and back into the pack's foot. Each is one band that lies on the body and
     ends inside the pack, so nothing of it hangs in the air */
  const soft = Math.max(0, ...w.acc.map(q => q.userData.legs ? q.userData.thick : 0)), under = w.id === 'lumi' ? -.13 : 0, /* a turtle's shell reaches out past the arm: the strap goes in beneath the arm and under the shell's edge */ R = reach(w), top = o.neck - .035, hem = Math.max(.30, o.neck * .52), L = [], line = y => o.z0 - o.base.z - o.s * (y - o.y0);
  for (const s of [-1, 1]) { const N = [], on = (y, d, e = 0) => N.push(R.on(y, d * s, .014 + e)), back = (y, x) => N.push([V3(s * x - o.base.x, y - o.base.y, line(y) - .05), V3(0, .3, -1).normalize()]), lo = mix(hem, top, .32);
    const y1 = Math.min(o.y0 + o.long * .84 / Math.hypot(1, o.s), top - .01), y0 = o.y0 + o.long * .16; back(y1, .085); on(Math.max(y1, top - .10), 158); on(top - .03, 146); on(top, 126, .004); on(top + .012, 104, .008); on(top + .012, 82, .008); on(top, 60, .004); on(top - .035, 42); on(mix(lo, top, .62), 33); on(mix(lo, top, .28), 34); on(lo, 46); on(lo - .015, 72, under); on(lo - .02, 102); on(lo - .01, 132); on(Math.min(lo, Math.max(y0, lo - .06)), 156); back(Math.min(y0 + .02, lo), .085); L.push([band(N, .052, 4), '#2f3a4a', 'cloth']); }
  const by = mix(hem, top, .62); { const N = []; for (let d = -34; d <= 34; d += 17) N.push(R.on(by, d, .012)); L.push([band(N, .040, 4), '#2f3a4a', 'cloth']); } { const q = R.on(by, 0, .016)[0]; L.push([new THREE.BoxGeometry(.085, .062, .026).translate(q.x, q.y, q.z), c.trim, 'paint']); } { const q = padding(w, o, hem, top, soft); if (q) L.push([q, c.dark, 'cloth']); } const straps = coated(L); straps.userData.pack = straps.userData.straps = true; g.add(straps); w.bones.chest.add(g); g.userData.pack = true;
  return { g, lies: o, show(yes) { if (g.visible !== yes) { g.visible = yes; alone(w, yes); } }, end() { alone(w, false); g.removeFromParent(); straps.geometry.dispose(); } };
}
