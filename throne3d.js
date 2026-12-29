/* throne3d.js: the throne of the twelfth blessing opens and is sat on.
   The owner, 29 Dec 2026: worn it stays small, "but of course make it more substantial, maybe thicker. And then if they have an idle
   animation, it can open up to become like a proper throne and then they can sit on it."
     const T = throneOf(character)      null when they don't wear it (or it hasn't arrived)
     T.update(dt, still)                once a frame, right after character.update(). still: they stand and nobody steers them
     T.wait                             seconds of the ordinary standing before it opens (6)      T.up  true while it is anything but folded
     T.now(open)                        at once, for a picture                                    T.away()  before the character goes
   Any scene may use it: it stands in the character's own space, so it follows wherever and however large they are, on the planet too. It never
   moves the character's place in the scene, only the body within it, so nothing about where they are has to be told to anybody.
   On the first step everything flies back onto the back while they already walk: nobody waits for a throne.
   Not in a race and not in a round: there nobody calls it. Like characters3d.js, it is never told who the impostor is. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { apart, folded } from './characters3d-wear.js?v=12';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), part = (t, a, b) => clamp((t - a) / (b - a)), soft = u => u * u * (3 - 2 * u), out = u => 1 - (1 - u) ** 3, over = (u, k = 1.4) => 1 + (k + 1) * (u - 1) ** 3 + k * (u - 1) ** 2, mix = (a, b, u) => a + (b - a) * u;
const SEAT = .292, PAD = .125, SHUT = .30, OPEN = 1.75, CLOSE = .42;      // in the chair's measure: how high its cushion is, how far in front of its middle the back's cushion and the folded seat reach; then seconds
/* what the body is like below: how high it sits off the ground, and where its back is, without legs, arms and tail */
function seatOf(C) {
  const e = C.entry; if (e.seat) return e.seat; const g = C.mesh.geometry, P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, N = C.skeleton.bones.map(b => /^(root|hips|chest)$/.test(b.name)); let low = 9, back = 9;
  for (let i = 0; i < P.count; i++) { let k = 0; for (let q = 1; q < 4; q++) if (W.getComponent(i, q) > W.getComponent(i, k)) k = q; if (!N[I.getComponent(i, k)] || W.getComponent(i, k) < .6) continue; const y = P.getY(i) * 2.2, x = Math.abs(P.getX(i)) * 2.2; if (x < .22) { low = Math.min(low, y); back = Math.min(back, P.getZ(i) * 2.2); } }
  if (C.info.kind === 'fins') { let y = 0; for (let b = C.bones.tail1; b && b.isBone; b = b.parent) y += b.userData.rest.y; low = y - .15; }      // a tail for legs: it sits where the tail begins, and that lies ahead over the seat
  return e.seat = { low: low < 9 ? low : .1, back: back < 9 ? back : -.3 };
}
/* a tail that would stick through the back lies along the seat beside its owner: the turns of its two halves */
const TAIL = { roo: [.1, 1.5, 0, 0, .7, 0], wally: [.15, 2.1, 0, 0, .9, 0], paddy: [1.75, 0, 0, .1, 0, 0], maggie: [1.7, 0, 0, 0, 0, 0], finn: [-1.42, 0, 0, .1, 0, 0] };
const all = new WeakMap(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), p1 = new THREE.Vector3(), p2 = p1.clone(), s1 = p1.clone(), s2 = p1.clone(), q1 = new THREE.Quaternion(), q2 = q1.clone();
export function throneOf(C) {
  if (all.has(C)) return all.get(C); const worn = (C.acc || []).find(q => /-throneseat$/.test(q.userData.key || '')); if (!worn) return null;
  const A = apart(worn.userData.key, C.light); if (!A) return null; const T = new Throne(C, worn, A); all.set(C, T); return T;
}
class Throne {
  constructor(C, worn, A) {
    this.C = C; this.worn = worn; this.fit = A.fit; this.parts = A.parts; this.wait = 6; this.still = 0; this.t = 0; this.back = 0; this.g = new THREE.Group(); this.g.name = 'throne'; this.g.matrixAutoUpdate = false; this.g.visible = false; C.root.add(this.g);
    for (const n in A.parts) { const m = A.parts[n]; m.castShadow = m.receiveShadow = C.mesh.castShadow; m.frustumCulled = C.mesh.frustumCulled; this.g.add(m); }
    const s = seatOf(C), b = A.big; this.big = b; this.z = s.back + .05 - SHUT * b; this.sit = { y: SEAT * b - (s.low - (C.info.sitDrop ?? .16)) - .02, z: this.z + PAD * b - s.back + .02 }; this.from = new THREE.Matrix4(); this.F = {}; this.was = null;
  }
  get up() { return this.t > 0 || this.back > 0; }
  /* how the body stands on the seat while it hops there: up first, then down onto the cushion */
  body(u) { const o = this.at || (this.at = { y: 0, z: 0 }); o.y = mix(0, this.sit.y, soft(u)) + Math.sin(Math.PI * clamp(u)) * .34; o.z = mix(0, this.sit.z, soft(clamp(u * 1.15))); return o; }
  carried(m) { const C = this.C; C.root.updateMatrixWorld(true); return m.copy(C.root.matrixWorld).invert().multiply(this.worn.matrixWorld).multiply(this.fit); }
  between(a, b, u, lift = 0, squash = 0) { a.decompose(p1, q1, s1); b.decompose(p2, q2, s2); p1.lerp(p2, u); p1.y += lift; q1.slerp(q2, u); s1.lerp(s2, u); s1.y *= 1 - squash; s1.x *= 1 + squash * .5; s1.z *= 1 + squash * .5; this.g.matrix.compose(p1, q1, s1); this.g.matrixWorldNeedsUpdate = true; }
  stands(m) { return m.makeScale(this.big, this.big, this.big).setPosition(0, 0, this.z); }
  open(o) { folded(o, this.F); for (const n in this.parts) { this.parts[n].matrix.copy(this.F[n]); this.parts[n].matrixWorldNeedsUpdate = true; } this.o = { ...o }; }
  show(yes) { if (this.g.visible === yes) return; this.g.visible = yes; this.worn.visible = !yes; const C = this.C; if (C.coat) C.coat.stale = true; }
  /* t: seconds since it began to open */
  frame(t) {
    const C = this.C, u = soft(part(t, .08, .72)), fall = part(t, .30, .72), lift = Math.sin(Math.PI * part(t, .0, .72)) * .30 * (1 - fall * fall * .3), land = part(t, .72, 1.02), squash = land < 1 ? Math.sin(Math.PI * land) * .07 * (1 - land * .4) : 0;
    this.between(this.carried(m1), this.stands(m2), u, lift, squash);
    this.open({ hind: out(part(t, .34, .66)), arm: over(part(t, .80, 1.18)), leg: out(part(t, .98, 1.24)), seat: over(part(t, .86, 1.20), 1.1) });
    const h = part(t, .88, 1.36), b = this.body(h), dip = Math.sin(Math.PI * part(t, .66, .90)) * .05, sink = Math.sin(Math.PI * part(t, 1.34, 1.70)) * .045; this.put(b.y - dip - sink, b.z); this.tail(this.laid = soft(part(h, .1, .8)));
    if (t >= .86) this.rest(true);
    if (t >= .98 && this.was === null) { this.was = C.basePose || 'stand'; C.pose('throne', { speed: 11 }); }
    if (t >= 1.30 && !this.glad) { this.glad = true; C.express('happy', { hold: 2.2, then: 'smile' }); }
  }
  tail(u) { const T = TAIL[this.C.id], a = this.C.bones.tail1, b = this.C.bones.tail2; if (!T || !a || !u) return; for (const [q, i] of [[a, 0], [b, 3]]) if (q) { q.rotation.x = mix(q.rotation.x, T[i], u); q.rotation.y = mix(q.rotation.y, T[i + 1], u); q.rotation.z = mix(q.rotation.z, T[i + 2], u); } }
  /* somebody who walks for themselves (walk3d.js) has their feet set down on the ground: that rests while they sit, and has them again at the first step */
  legs() { const B = this.C.bones; return ['legL', 'legR', 'footL', 'footR'].map(n => B[n]).filter(Boolean); }
  rest(yes) { const C = this.C; if (yes) { if (C.step && !this.steps) { this.steps = C.step; C.step = null; for (const l of this.legs()) l.rotation.order = 'XYZ', l.rotation.z = 0; } } else if (this.steps) { C.step = this.steps; this.steps = null; this.bent = this.legs().map(l => [l, l.quaternion.clone()]); } }
  put(y, z) { const r = this.C.bones.root; r.position.y += y; r.position.z = (this.rz ??= r.position.z) + z; this.off = [y, z]; }
  update(dt, still) {
    const C = this.C, free = still && (this.was !== null ? C.basePose === 'throne' : !C.anim && /^(stand|present)$/.test(C.basePose || 'stand'));
    if (this.t > 0 && !free) { this.back = CLOSE; this.from.copy(this.g.matrix); this.start = { o: this.o, laid: this.laid, off: this.off.slice() }; this.t = 0; this.still = 0; if (this.was !== null) { if (C.basePose === 'throne') C.pose(this.was, { speed: 16 }); this.was = null; } this.glad = false; this.rest(false); }      // up and away
    if (this.back > 0) {
      this.back = Math.max(0, this.back - dt); const u = 1 - this.back / CLOSE, k = 1 - soft(part(u, 0, .62)), o = {}, a = this.start; for (const n in a.o) o[n] = a.o[n] * k; this.open(o); this.between(this.from, this.carried(m1), soft(u), Math.sin(Math.PI * u) * .12);
      const w = 1 - soft(part(u, 0, .8)); this.put(a.off[0] * w + Math.sin(Math.PI * part(u, 0, .8)) * .06, a.off[1] * w); this.tail(a.laid * w); if (this.bent) for (const [l, q] of this.bent) l.quaternion.slerp(q1.copy(q), 1 - soft(part(u, 0, .6))); if (!this.back) { this.bent = null; this.show(false); this.put(0, 0); } return this;
    }
    this.still = free ? this.still + dt : 0; if (!this.t && this.still < this.wait) return this;
    this.t = C.calm ? OPEN : Math.min(OPEN, this.t + dt); this.show(true); this.frame(this.t); return this;
  }
  now(open) { if (open) { this.still = this.wait; this.t = OPEN - 1e-6; this.show(true); this.frame(this.t); this.C.pose('throne', { instant: true }); } else { this.rest(false); this.t = this.back = this.still = 0; if (this.was !== null) { this.C.pose(this.was, { instant: true }); this.was = null; } this.show(false); this.put(0, 0); } return this; }
  away() { this.rest(false); this.show(false); this.g.removeFromParent(); all.delete(this.C); }
}
