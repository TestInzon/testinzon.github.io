/* tree-can3d.js · watering the village's tree: the can in somebody's hand, the water, and where it falls
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "everyone when they approach the plant ... they can water it"; "if they recite a verse in front of it, any verse from Revelation waters it".
     const C = pouring({ V, x, z, lite, calm, clock, fell(id, x, z), sound(name, mine) })     x, z: the middle of the bed. Then G.do(id, "water", at) shows it, everywhere at the same moment
     C.draw(dt) once a picture (V.also)      C.LONG  how long it takes      C.FALL  when the first water is on the earth      C.end()
   People stand on the ring round the bed (RING metres from the middle); the water falls just inside the kerb and runs to the roots by itself (tree3d.js, wet). */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { MOVES, arm } from './together-moves.js?v=2.1163.0';
import { spray } from './spray.js?v=2.1163.0';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HP = Math.PI / 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), soft = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, near = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-dt * k));
export const RING = 3.32, LONG = 4300, FALL = 1000, TILT = [520, 900], DRY = [2650, 3000], GONE = 3150;
const BIG = 1.16, SPEED = 2.25, G_ = 7.5, SHORT = { kiki: .80, koki: .90, maggie: .92 }, ROSE = V3(0, -.075, .455), a_ = V3(), b_ = V3(), c_ = V3(), M4 = new THREE.Matrix4();
/* a sky blue can with a golden rim, handle and rose; the hand is at the top of its handle, z the way it pours */
let shape = null; function can(lite) {
  if (!shape) {
    const blue = new THREE.MeshPhongMaterial({ color: '#4aa3e0', specular: '#9fc9e6', shininess: 70, side: THREE.DoubleSide }), gold = new THREE.MeshPhongMaterial({ color: '#eab43c', specular: '#fff0b8', shininess: 90, emissive: '#3a2400' }), inside = new THREE.MeshLambertMaterial({ color: '#2c6f9f', side: THREE.BackSide }), L = [], add = (g, m) => L.push([g, m]), n = lite ? 14 : 26;
    const side = [[.001, -.445], [.132, -.445], [.148, -.43], [.150, -.40], [.140, -.30], [.128, -.205], [.128, -.19]].map(p => new THREE.Vector2(...p)); add(new THREE.LatheGeometry(side, n), blue); add(new THREE.LatheGeometry(side.slice(1).map(p => new THREE.Vector2(p.x - .008, p.y + .004)), n), inside);
    add(new THREE.TorusGeometry(.129, .010, 8, n).rotateX(HP).translate(0, -.19, 0), gold); add(new THREE.TorusGeometry(.149, .008, 8, n).rotateX(HP).translate(0, -.425, 0), gold);
    const tube = (P, r, m, seg = 16) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => V3(...p))), lite ? 8 : seg, r, lite ? 6 : 9), m); tube([[0, -.195, .118], [0, -.075, .105], [0, 0, .055], [0, 0, -.055], [0, -.075, -.115], [0, -.20, -.128]], .0145, gold, 22);
    /* the spout, thick at the can and thin at its end */
    { const c = new THREE.CatmullRomCurve3([V3(0, -.375, .11), V3(0, -.335, .22), V3(0, -.19, .335), V3(0, -.10, .42)]), g = new THREE.TubeGeometry(c, 14, 1, lite ? 7 : 11), P = g.attributes.position, q = V3(), w = (lite ? 7 : 11) + 1; for (let i = 0; i < P.count; i++) { const u = Math.floor(i / w) / 14; c.getPointAt(u, q); a_.fromBufferAttribute(P, i).sub(q).multiplyScalar(.044 - .022 * u).add(q); P.setXYZ(i, a_.x, a_.y, a_.z); } add(g, blue); }
    const f = V3(0, .72, .69).normalize(), Q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), f), rose = new THREE.CylinderGeometry(.056, .022, .055, lite ? 10 : 18); rose.applyQuaternion(Q).translate(ROSE.x, ROSE.y, ROSE.z - .012); add(rose, gold); add(new THREE.SphereGeometry(.056, lite ? 10 : 18, 6, 0, Math.PI * 2, 0, HP).scale(1, .35, 1).translate(0, .027, 0).applyQuaternion(Q).translate(ROSE.x, ROSE.y, ROSE.z - .012), gold);
    shape = L;
  }
  const g = new THREE.Group(); g.name = 'can'; for (const [q, m] of shape) { const e = new THREE.Mesh(q, m); e.castShadow = !lite; g.add(e); } return g;
}
class Pour { // the can and the hand, in the character's own space
  constructor(p, at, o) {
    this.p = p; this.at = at; this.o = o; const w = p.w, s = w.root.scale.x || 1, a = arm(p), T = w.girth(); this.reach = a.long / s * (SHORT[w.id] || 1); this.hip = a.x / s; this.high = a.y / s; this.deep = w.armAt.R.z; this.T = T; this.can = can(o.lite); this.can.scale.setScalar(.001); w.root.add(this.can);
    this.bar = new THREE.Object3D(); this.bar.userData = { r: .0145, curl: .95 }; a_.set(0, 0, 1); b_.set(-.42, 1, 0).normalize(); c_.crossVectors(a_, b_); this.bar.quaternion.setFromRotationMatrix(M4.makeBasis(a_, b_, c_)); this.can.add(this.bar); this.tip = 0; this.k = 0; this.last = 0; this.pos = null; this.n = 0; this.fell = false; w.hold({ R: this.bar });
  }
  /* as far out as the arm is long, and the can beside the belly, never in it */
  place(tip) {
    const R = .155 * BIG, P = a_.set(-this.hip * 1.02 - .02, this.high - this.reach * (.42 - .30 * tip) + (this.high < .7 ? .13 * tip : 0), this.deep + this.reach * (.72 + .10 * tip)); for (let i = 0; i < 6; i++) {
      for (const y of [P.y - .22, P.y - .33, P.y - .42]) { const g = this.T[clamp(Math.floor(y / .05), 0, this.T.length - 1)], u = clamp((Math.abs(P.x) - R) / g[0], 0, 1), f = u < .98 ? g[1] * Math.sqrt(1 - u * u) + R + .02 : -9; if (P.z < f) P.z = Math.min(P.z + .05, f); }
      b_.set(-this.hip, this.high, this.deep); c_.subVectors(P, b_); const l = c_.length(), m = this.reach * 1.02; if (l > m) { const d = l - m; P.y += Math.sign(this.high - P.y) * Math.min(d, Math.abs(this.high - P.y)) * .7; P.x -= .012; c_.subVectors(P, b_); if (c_.length() > m) P.copy(b_).addScaledVector(c_, m / c_.length()); } }
    return P;
  }
  wear() {
    const t = this.o.clock(), u = t - this.at, dt = Math.min(.1, Math.max(0, (t - (this.last || t)) / 1000)); this.last = t; this.u = u; const want = u > TILT[0] && u < DRY[0] ? 1 : 0; this.tip = near(this.tip, want, 8, dt); this.k = u < GONE ? soft(u / 320) : 1 - soft((u - GONE) / 240);
    const q = this.place(this.tip); if (!this.pos) this.pos = q.clone(); else this.pos.lerp(q, 1 - Math.exp(-dt * 10)); this.can.position.copy(this.pos); const wob = this.tip * (this.o.calm ? 0 : 1) * Math.sin(t / 150) * .035; this.lean = -.06 + this.tip * .92 + wob; this.can.rotation.set(this.lean, 0, 0); this.can.scale.setScalar(Math.max(.001, this.k * BIG)); this.can.visible = this.k > .01;
    if (u > GONE + 250 && this.p.w.grips && this.p.w.grips.R === this.bar) this.p.w.hold(null);
  }
  /* where the rose is, in the place's flat metres */
  rose(v) { const c = Math.cos(this.lean), n = Math.sin(this.lean), y = (ROSE.y * c - ROSE.z * n) * BIG, z = (ROSE.y * n + ROSE.z * c) * BIG, s = this.p.w.root.scale.x || 1, x = this.pos.x + ROSE.x, Y = this.pos.y + y, Z = this.pos.z + z, S = Math.sin(this.p.q), C = Math.cos(this.p.q), p = this.p; return v.set(p.x + p.ax + (x * C + Z * S) * s, p.y + Y * s, p.z + p.az + (-x * S + Z * C) * s); }
  end() { if (this.p.w.grips && this.p.w.grips.R === this.bar) this.p.w.hold(null); this.can.removeFromParent(); if (this.rain) this.rain.end(); }
}
/* the water itself: fine threads out of the rose, each in its own arc, with drops running down them */
const RAIN = { v: `attribute vec3 way; attribute vec4 k; varying vec4 vk; void main(){ vk = k; vec4 p = viewMatrix * vec4(position, 1.); vec3 t = mat3(viewMatrix) * way, s = normalize(cross(t, p.xyz)); p.xyz += s * k.y * max(k.z, -p.z * .0011); gl_Position = projectionMatrix * p; }`,
  f: `varying vec4 vk; uniform float uT, uA, uB, uDay; void main(){ float u = vk.x; if (u > uA || u < uB) discard; float e = 1. - vk.y * vk.y, q = fract(u * 2.6 - uT * 3.4 + vk.w), d = smoothstep(.0, .25, q) * smoothstep(1., .55, q); float a = e * (.42 + .55 * d) * smoothstep(0., .04, u) * (1. - .35 * u); vec3 c = mix(vec3(.62, .84, .97), vec3(1.), d * .8); gl_FragColor = vec4(c * mix(.62, 1., uDay), a); }` };
class Rain {
  constructor(S, lite) { const n = this.n = lite ? 6 : 13, m = this.m = lite ? 7 : 11, V = n * m * 2, K = new Float32Array(V * 4), I = []; this.P = new Float32Array(V * 3); this.W = new Float32Array(V * 3); this.L = Array.from({ length: n }, (_, i) => { const a = i * 2.39996, r = i ? Math.sqrt(i / (n - 1)) : 0; return [Math.cos(a) * r, Math.sin(a) * r]; });
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { for (const e of [0, 1]) K.set([j / (m - 1), e * 2 - 1, .0085, (i * .37) % 1], ((i * m + j) * 2 + e) * 4); if (j < m - 1) { const a = (i * m + j) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('way', new THREE.BufferAttribute(this.W, 3)); g.setAttribute('k', new THREE.BufferAttribute(K, 4)); g.setIndex(I); this.o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uA: { value: 0 }, uB: { value: -1 }, uDay: { value: 1 } }, vertexShader: RAIN.v, fragmentShader: RAIN.f })); this.o.frustumCulled = false; this.o.renderOrder = 6; S.add(this.o); }
  /* from the rose at (x, y, z), the way (S, C) goes, down to the earth */
  draw(x, y, z, S, C, ground, show, t, from, till, day) { const { n, m, P, W, L } = this, u = this.o.material.uniforms; for (let i = 0; i < n; i++) { const [a, b] = L[i], f = SPEED * (1 + b * .16), s = a * .30, up = .30 + b * .30, X = x + C * a * .055, Y = y + b * .035, Z = z - S * a * .055, T = (up + Math.sqrt(up * up + 2 * G_ * Math.max(.05, Y - ground))) / G_; let px = 0, py = 0, pz = 0; for (let j = 0; j < m; j++) { const q = j / (m - 1) * T; show(X + (S * f + C * s) * q, Y + up * q - G_ / 2 * q * q, Z + (C * f - S * s) * q, a_); const k = (i * m + j) * 6; P[k] = P[k + 3] = a_.x; P[k + 1] = P[k + 4] = a_.y; P[k + 2] = P[k + 5] = a_.z; if (j) for (const h of j === 1 ? [k - 6, k - 3, k, k + 3] : [k, k + 3]) { W[h] = a_.x - px; W[h + 1] = a_.y - py; W[h + 2] = a_.z - pz; } px = a_.x; py = a_.y; pz = a_.z; } }
    this.g.attributes.position.needsUpdate = this.g.attributes.way.needsUpdate = true; u.uT.value = t % 1000; u.uA.value = from; u.uB.value = till; u.uDay.value = day; this.o.visible = till < 1; }
  end() { this.o.removeFromParent(); this.g.dispose(); this.o.material.dispose(); }
}
export function pouring(o) {
  const V = o.V, all = new Map(), show = V.ground.show, drops = spray(V.S, o.lite ? 50 : 150, (x, y, z, v) => show(x, y, z, v)), v = V3();
  MOVES.water = (p, when, x) => {
    const one = new Pour(p, when, { ...o, calm: x.calm }); let glad = false; all.set(p.id, one); p.w.pose('stand', { speed: 9 }); p.w.express('focused');
    return { end: when + LONG, still: true, face: () => Math.atan2(o.x - p.x, o.z - p.z) + .10, look: () => { const u = one.u || 0; return u < DRY[0] ? V3(p.x + (o.x - p.x) * .42, .3, p.z + (o.z - p.z) * .42) : V3(o.x, o.top ? o.top() : 1, o.z); },
      wear: () => { one.wear(); if (one.u > GONE + 100 && !glad) { glad = true; p.w.pose('cheer', { speed: 9 }); p.w.express('cheering'); } }, off: () => { if (all.get(p.id) === one) all.delete(p.id); one.end(); } };
  };
  return { all, drops, LONG, FALL, RING,
    draw(dt) {
      for (const [id, e] of all) { if (!e.pos) continue; const u = e.u, from = TILT[1] - 130, p = e.p; if (u < from || u > DRY[0] + 700 || p.w.root.visible === false){ if (e.rain) e.rain.o.visible = false; continue; } if (!e.poured) { e.poured = true; if (o.sound) o.sound('pour', id); }
        if (u < DRY[0] || !e.out) e.rose(e.out = e.out || V3()); v.copy(e.out); const S = Math.sin(p.q), C = Math.cos(p.q), ground = .23, T = (.3 + Math.sqrt(.09 + 2 * G_ * Math.max(.05, v.y - ground))) / G_, x = v.x + S * SPEED * T, z = v.z + C * SPEED * T; if (!e.rain) e.rain = new Rain(V.S, o.lite); e.rain.draw(v.x, v.y, v.z, S, C, ground, show, o.clock() / 1000, (u - from) / 1000 / T, (u - DRY[0]) / 1000 / T, V.time);
        if (u > from + T * 1000 && u < DRY[0] + T * 1000) { if (!e.fell) { e.fell = true; if (o.fell) o.fell(id, x, z); } e.n += dt * (o.lite ? 14 : 46); for (; e.n > 1; e.n--) { const q = Math.random() * 6.28, r = Math.random() * .20; drops.puff(x + Math.cos(q) * r, ground, z + Math.sin(q) * r, Math.cos(q) * .6, .8 + Math.random() * .7, Math.sin(q) * .6, .030, .38, .9, '#e6f6ff', 5, .3); } } }
      drops.step(dt, o.dots ? o.dots() : 800);
    },
    end() { for (const e of [...all.values()]) e.p.stop(); drops.end(); delete MOVES.water; } };
}
