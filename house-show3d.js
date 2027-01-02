/* house-show3d.js — v2.416.0 · My house: the show when something new is really theirs, and the silly poses.
   The owner, 25 Dec 2026: "an animation where it showcases and celebrates the new purchase? with music and all",
   "a funny showcase button where the user poses with their new stuff?"
     const G = stage(H)              H: what house3d.js open() gave
     G.show({ kind, col, piece, big })   kind: col, acc, ride or thing (place: where it stands); the moments below lie on the music (tools/house-tune.py)
     G.pose(not)                     another silly pose than the one named; gives its name
     G.stop()                        the room as it stands, at once
   It only moves what stands in the room already: the character, what it wears and rides, the lamps and the camera. The lamps are
   the room's own two, turned down and up, because one lamp more would make a phone stop and think in the middle of the music. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { POSES, KIND_POSES } from './characters3d.js';
import { lens } from './lens.js';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, out = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3), part = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const spring = t => t <= 0 ? 0 : Math.exp(-t * 5.5) * Math.sin(t * 17);      // what a landing leaves behind
export const BEAT = 60 / 104;
/* when the music lands, when it makes its last bow, when the home's own joke sounds, and when the house comes back (seconds) */
export const WHEN = { col: { land: BEAT, bow: 2 * BEAT, tag: 3.6 * BEAT, end: 3.3 }, acc: { land: 2 * BEAT, bow: 6 * BEAT, tag: 7.6 * BEAT, end: 4.9 }, thing: { land: 2 * BEAT, bow: 6 * BEAT, tag: 7.6 * BEAT, end: 4.9 }, ride: { land: 3 * BEAT, bow: 9 * BEAT, tag: 10.6 * BEAT, end: 6.1 }, pose: { land: BEAT / 2, tag: 1.8 * BEAT, end: 2.7 } };

/* ---------- the poses: arms from the directions the characters know already, so nothing goes through anything ---------- */
const up = { a: [.75, .6, .15], f: [.6, .8, .1], curl: 0 }, fist = { a: [.95, .02, .20], f: [.42, .90, .10], curl: 1 }, hip = { a: [.80, -.58, -.02], f: [.02, -.78, .62], curl: .8 }, wide = { a: [.96, .06, .22], f: [.96, .12, .20], curl: 0 }, low = { a: [.62, -.76, .16], f: [.62, -.76, .18], curl: 1 };
const NEW = {
  hsHero: { L: hip, R: { ...up, curl: 1 }, fan: .8, chest: -.10 }, hsMuscles: { L: fist, R: fist, fan: .7, chest: -.08 }, hsDisco: { L: low, R: { ...up, curl: 1 }, point: 1, fan: .7, roll: .10 },
  hsModel: { L: hip, R: { a: [.66, -.74, .14], f: [.60, -.78, .20] }, fan: .3, roll: -.07 }, hsStar: { L: { a: [.80, .52, .1], f: [.78, .60, .1], curl: 0 }, R: { a: [.80, .52, .1], f: [.78, .60, .1], curl: 0 }, fan: 1 }, hsWide: { L: wide, R: wide, fan: 1 },
  hsLean: { L: low, R: low, fan: .2, lean: .22 }, hsNap: { sit: 1, L: { a: [.62, -.74, .24], f: [.46, -.78, .42], curl: .3 }, R: { a: [.62, -.74, .24], f: [.46, -.78, .42], curl: .3 }, chest: .10 },
  hsCrawlL: { L: up, R: { a: [.76, -.62, .12], f: [.72, -.68, .12] }, fan: .8 }, hsCrawlR: { R: up, L: { a: [.76, -.62, .12], f: [.72, -.68, .12] }, fan: .8 },
  hsJabL: { L: { a: [.34, .02, .94], f: [.02, .04, 1], curl: 1 }, R: { a: [.45, -.62, .55], f: [-.10, .72, .62], curl: 1 }, fan: .2 }, hsJabR: { R: { a: [.34, .02, .94], f: [.02, .04, 1], curl: 1 }, L: { a: [.45, -.62, .55], f: [-.10, .72, .62], curl: 1 }, fan: .2 },
  hsReady: { L: { a: [.66, -.34, -.62], f: [.42, -.52, -.74], curl: .3 }, R: { a: [.66, -.34, -.62], f: [.42, -.52, -.74], curl: .3 }, lean: .42, legL: -.42, legR: -.42, chest: .10 },
  hsLeap: { L: { a: [.74, .62, .1], f: [.66, .74, .1], curl: 0 }, R: { a: [.74, .62, .1], f: [.66, .74, .1], curl: 0 }, legL: -.34, legR: -.12, lean: -.06 },
  hsHug: { L: { a: [.48, -.55, .68], f: [-.62, .10, .78], curl: .5 }, R: { a: [.48, -.55, .68], f: [-.62, .10, .78], curl: .5 }, fan: 0 }
};
Object.assign(POSES, NEW);
{ const w = KIND_POSES.wings, f = { a: [.70, .02, .71], f: [.60, .10, .79], curl: 0 }, rest = { a: null, f: null, curl: .12, palm: 0, thumb: [-.6, .8, -.1] }; Object.assign(w, { hsHero: { L: rest, R: { a: [.72, .70, .12], f: [.66, .75, .12], curl: 0 } }, hsModel: { L: rest, R: rest }, hsJabL: { L: f, R: rest }, hsJabR: { R: f, L: rest }, hsHug: { L: { a: [.70, -.62, .36], f: [.52, -.42, .74] }, R: { a: [.70, -.62, .36], f: [.52, -.42, .74] } }, hsLean: { L: rest, R: rest }, hsNap: { L: rest, R: rest }, hsMuscles: { L: { a: [.95, .20, .20], f: [.70, .70, .15] }, R: { a: [.95, .20, .20], f: [.70, .70, .15] } } }); }

/* ---------- light, paper and paint ---------- */
const glowTex = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(32, 4); x.lineTo(32, 60); x.moveTo(4, 32); x.lineTo(60, 32); x.stroke(); return new THREE.CanvasTexture(c); };
class Bits {      // many small things at once: paper, sparks, drops
  constructor(n, geo, mat, o = {}) { this.o = new THREE.InstancedMesh(geo, mat, n); this.o.frustumCulled = false; this.o.renderOrder = o.order || 0; this.n = n; this.i = 0; this.L = Array.from({ length: n }, () => ({ life: 0 })); this.flat = o.flat; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.p = V(0, 0, 0); this.s = V(1, 1, 1); this.c = new THREE.Color(); for (let i = 0; i < n; i++) this.o.setColorAt(i, this.c.set('#ffffff')); this.clear(); }
  add(b, col) { const k = this.i++ % this.n, q = this.L[k]; Object.assign(q, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, size: 1, grow: 0, a: Math.random() * 6, b: Math.random() * 6, w: 0, life: 1, max: 1, floor: -9, f: null }, b); q.max = q.life; this.o.setColorAt(k, this.c.set(col)); this.o.instanceColor.needsUpdate = true; }
  clear() { for (const q of this.L) q.life = 0; this.m.makeScale(0, 0, 0); for (let i = 0; i < this.n; i++) this.o.setMatrixAt(i, this.m); this.o.instanceMatrix.needsUpdate = true; this.o.visible = false; }
  step(dt, cam, keep) {
    let any = false;
    for (let i = 0; i < this.n; i++) {
      const q = this.L[i]; let s = 0;
      if (q.life > 0) {
        any = true; q.life -= dt; if (q.f) q.f(q, dt); else { q.vy -= q.g * dt; const d = Math.exp(-q.drag * dt); q.vx *= d; q.vy *= d; q.vz *= d; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < q.floor) { q.y = q.floor; q.vx = q.vy = q.vz = 0; q.w = 0; q.b = Math.PI / 2; } }
        q.a += q.w * dt; const age = 1 - Math.max(0, q.life) / q.max; s = q.size * Math.min(1, age * 14) * Math.min(1, (1 - age) * 5) * (1 + q.grow * age);
        this.p.set(q.x, q.y, q.z); if (keep && s && keep(this.p)) s = 0;      // nothing ever stands before a face
      }
      if (this.flat) this.q.copy(cam.quaternion); else this.q.setFromEuler(this.e.set(q.b || 0, q.a || 0, (q.a || 0) * .7));
      this.m.compose(this.p, this.q, this.s.set(s, s * (q.long || 1), s)); this.o.setMatrixAt(i, this.m);
    }
    this.o.visible = any; this.o.instanceMatrix.needsUpdate = true;
  }
  end() { this.o.removeFromParent(); this.o.geometry.dispose(); this.o.material.dispose(); this.o.dispose(); }
}
function raysMesh() {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color('#ffd36b') }, a: { value: 0 }, t: { value: 0 }, r: { value: 1 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform vec3 c; uniform float a, t, r; varying vec2 v; void main(){ float d = length(v), w = atan(v.y, v.x); float k = .5 + .5 * sin(w * 9. + t * .5); k = smoothstep(.35, .75, k) * .6 + smoothstep(.4, .8, .5 + .5 * sin(w * 5. - t * .33)) * .4; float g = exp(-d * d * 7.); float o = (k * r * smoothstep(1., .12, d) * .55 + g * mix(.8, .4, step(.5, r))) * a * smoothstep(1., .85, d); gl_FragColor = vec4(c * o, 1.); }' });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); o.visible = false; o.renderOrder = -1; return o;
}

export function stage(H) {
  const s0 = H.stage(), { S, C, R, room, plate, rug, apron, amb, sun, calm, lite } = s0, id = s0.id, home = room.home;
  const paper = new Bits(lite ? 70 : 150, new THREE.PlaneGeometry(.075, .13), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), spark = new Bits(lite ? 40 : 70, new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), { flat: true, order: 5 });
  const drops = new Bits(lite ? 24 : 46, new THREE.SphereGeometry(.09, 12, 9), new THREE.MeshStandardMaterial({ roughness: .3 })), rays = raysMesh(), step = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.2, .12, 48), new THREE.MeshStandardMaterial({ color: '#b3bac6', roughness: .6 })), rim = new THREE.Mesh(new THREE.TorusGeometry(1.14, .022, 8, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd36b' }));
  step.add(rim); rim.position.y = .062; step.receiveShadow = true; step.visible = false; S.add(paper.o, spark.o, drops.o, rays, step);
  const mats = new Map(), walls = (o, f) => { if (o === s0.car.g) return; f(o); o.children.forEach(c => walls(c, f)); };      // the walls and the floor, never what stands on the plate: whoever sat there went dark with the room (v2.425.0)
  walls(room.group, m => { if (m.isMesh && m.material.color && !mats.has(m.material)) mats.set(m.material, m.material.color.clone()); }); mats.set(apron.material, apron.material.color.clone());
  const WAS = { amb: amb.intensity, sun: sun.intensity, at: sun.position.clone(), col: sun.color.clone(), bg: S.background.clone(), up: amb.position.clone(), low: amb.groundColor.clone() }, dark = new THREE.Color();
  let now = null, last = '', own = 0;

  /* room: how bright the walls are; soft: the light all round, front: the lamp on whoever is in it; back: a lamp from behind, for the shape alone */
  let lamps = null;
  function light(roomK, soft, front, back) {
    if (roomK < 1) roomK *= home.show || 1;
    for (const [m, c] of mats) m.color.copy(c).multiplyScalar(roomK); for (const h of Object.values(H.stage().things.here)) h.mat.color.setScalar(roomK);      // the things carry their own light: theirs goes down with the room's
    S.background.copy(WAS.bg).lerp(dark.set(home.d === '#ffffff' ? home.r : home.d).multiplyScalar(roomK < .2 ? .05 : .22), clamp((1 - roomK) * 2, 0, 1)); amb.intensity = WAS.amb * soft; sun.intensity = WAS.sun * (front || back); lamps = null;
    amb.position.copy(WAS.up); amb.groundColor.copy(WAS.low); sun.position.copy(WAS.at); sun.color.copy(WAS.col); if (!front) { sun.position.set(1.5, 4.5, -7); sun.color.set('#bcd6ff'); }
  }
  /* in a show the lamps stand with the camera: a soft one beside the lens, so that no wing and no hat puts a face in the shade, gold from behind along every edge, and the lamp itself from the camera's left */
  const toEye = V(0, 0, 0), left = V(0, 0, 0);
  function follow() {
    if (!lamps) return; toEye.copy(C.position).sub(aim).setY(0).normalize(); left.set(-toEye.z, 0, toEye.x).negate(); amb.position.copy(toEye).multiplyScalar(.9).setY(.45); amb.groundColor.set('#ffb95e').multiplyScalar(lamps.edge);
    if (lamps.front) sun.position.copy(toEye).multiplyScalar(5.6).addScaledVector(left, 3.4).setY(4.6).add(sun.target.position);
  }
  const sharp = (behind, open) => { if (focus) { focus.behind = behind; focus.open = open; } };
  const set = (roomK, soft, front, back, edge) => { light(roomK, soft, front, back); lamps = { front, edge }; };
  /* depth (13pages/depth-check.md; the owner: "introduce blur, fog, and shadows to create depth"): whoever it is about is sharp from front to back, the room
     behind grows soft and hazy, and a soft dark spot lies where feet and platform touch the ground. A light device gets no lens, and a slow one gives it up */
  const glass = lite ? null : lens(R), haze = new THREE.Fog('#000000', 9, 60), thick = V(0, 0, 0); let focus = null, slow = 0, seen = 0, over = false;
  const spot = (r, k) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, `rgba(58,30,8,${k})`); g.addColorStop(.45, `rgba(58,30,8,${k * .6})`); g.addColorStop(1, 'rgba(58,30,8,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.renderOrder = 1; return m; };
  const feet = spot(.74, .5), under = spot(1.75, .6); feet.position.y = .063; under.position.y = -.026; step.add(feet, under);
  function deep(dt) {      // once a frame, when the camera stands
    if (!focus) return; const d = C.position.distanceTo(aim); haze.near = d + focus.behind; haze.far = haze.near + 26; haze.color.copy(S.background).lerp(dark.set('#d9b88a').multiplyScalar(.55), .5);
    if (glass && !glass.off && dt && !(window.TPGL.held && window.TPGL.held())) { seen++; if (seen > 6) slow = slow * .85 + (dt > .045 ? .15 : 0); if (slow > .6) glass.off = true; }      // over 45 ms a picture, again and again
  }
  const through = (s, c) => glass.draw(s, c, focus && { from: 0, to: C.position.distanceTo(aim) + focus.behind, open: focus.open });
  const eye = V(0, 0, 0), aim = V(0, 0, 0);
  /* a shot: what it looks at, how high and wide that is, from which side, from how far below; lift: how much of the picture's foot stays free for the words; the camera steps back for it, so that no head leaves at the top */
  function shoot(o) {
    const a = C.aspect, need = Math.max(o.h / 2 / (1 - 1.6 * (o.lift || 0)), o.w / 2 / a), fov = o.fov || clamp(Math.atan(need / 8.2) * 360 / Math.PI, 30, 54), t = Math.tan(fov * Math.PI / 360), d = need / t, y = (o.yaw || 0), p = o.pitch || 0, lift = (o.lift || 0) * 2 * d * t;      // a tall screen gets a wider lens, not a camera out in the street
    if (C.fov !== fov) { C.fov = fov; C.updateProjectionMatrix(); }
    aim.set(o.at[0], o.at[1] - lift, o.at[2]); eye.set(aim.x + Math.sin(y) * Math.cos(p) * d, aim.y + Math.sin(p) * d, aim.z + Math.cos(y) * Math.cos(p) * d);
    const far = d * Math.cos(y) * Math.cos(p); if (eye.y < .22) { aim.y += (.22 - eye.y) * .55; eye.y = .22; } if (Math.abs(eye.x) > 3.1 && far < 5) eye.x = 3.1 * Math.sign(eye.x);
    C.position.copy(eye); C.lookAt(aim); C.rotateZ(o.roll || 0); C.updateMatrixWorld(); follow();
  }
  const headAt = V(0, 0, 0), ndc = V(0, 0, 0);
  /* is that point before the character's face, as the camera sees it? */
  function faces() {
    const w = H.stage().who, b = w.bones.head; b.updateWorldMatrix(true, false); headAt.set(0, .32, .1).applyMatrix4(b.matrixWorld); const hd = headAt.distanceTo(C.position); ndc.copy(headAt).project(C); const nx = ndc.x, ny = ndc.y, r = .62 / (hd * Math.tan(C.fov * Math.PI / 360)), q = C.view && C.view.enabled ? C.view : null, kx = C.aspect * (q ? q.width / q.fullWidth : 1), ky = q ? q.height / q.fullHeight : 1;      // in the house the picture goes on past the part the camera is set for
    return p => { if (p.distanceTo(C.position) > hd + .35) return false; ndc.copy(p).project(C); return Math.hypot((ndc.x - nx) * kx, (ndc.y - ny) * ky) < r; };
  }
  const gold = [home.r === '#2F353D' ? '#4aa8ec' : home.r, home.w, '#ffd23f', '#ffffff', '#f4695c', '#4fcfa0', '#4aa8ec'];
  function confetti(n, x, z, cols = gold) {      // two fountains beside, and a rain behind
    if (calm) return; n = Math.round(n * (lite ? .5 : 1));
    for (let i = 0; i < n; i++) { const c = cols[i % cols.length], g = i % 3; if (g === 2) paper.add({ x: x + (Math.random() - .5) * 6, y: 3.2 + Math.random() * 1.2, z: z - .9 - Math.random() * .8, vy: -.4, g: .7, drag: .6, w: 5 + Math.random() * 5, life: 3.6, floor: .06 }, c); else { const q = g ? 1 : -1; paper.add({ x: x + q * 2.0, y: .3, z: z + .2 - Math.random() * .7, vx: -q * (Math.random() * 1.7 - .5), vy: 4.6 + Math.random() * 2.4, vz: -.5 + Math.random() * .7, g: 5.4, drag: .8, w: 6 + Math.random() * 6, life: 2.8, floor: .06 }, c); } }
  }
  // they start on a ring: all from one point, they were one burnt out white spot (v2.437.0)
  function burst(at, n, cols, sp = 3, size = .34) { if (calm) return; for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random() * .3, e = (Math.random() - .3) * 1.6, v = sp * (.5 + Math.random() * .7), r = v * .13; spark.add({ x: at.x + Math.cos(a) * Math.cos(e) * r, y: at.y + Math.sin(e) * r, z: at.z + Math.sin(a) * Math.cos(e) * r, vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v + .8, vz: Math.sin(a) * Math.cos(e) * v, g: 2.2, drag: 2.2, size: size * (.6 + Math.random() * .7), life: .5 + Math.random() * .5 }, cols[i % cols.length]); } }
  function splash(at, n, col, sp = 3.4, big = 1) { if (calm) return; for (let i = 0; i < n; i++) { const a = i / n * TAU, v = sp * (.55 + Math.random() * .6); drops.add({ x: at.x + Math.cos(a) * .25, y: at.y, z: at.z + Math.sin(a) * .25, vx: Math.cos(a) * v * .7, vy: 1.6 + Math.random() * 2.6, vz: Math.sin(a) * v * .7, g: 8, drag: .4, size: (.5 + Math.random() * 1.1) * big, life: 1.2, floor: .05 }, i % 5 === 4 ? '#ffffff' : col); } }
  const head = w => { w.bones.head.updateWorldMatrix(true, false); return V(0, .3, .12).applyMatrix4(w.bones.head.matrixWorld); };

  /* ---------- one frame of whatever is on ---------- */
  function run(a) { stop(); now = a; a.t0 = performance.now(); a.marks = {}; H.act(frame); }
  function frame(dt, clock) {
    const a = now; if (!a) return false; const s = H.stage(); if (!s.who || s.who !== a.who || s.car !== a.car) { stop(); return false; }
    const t = a.t = a.at != null ? a.at : (performance.now() - a.t0) / 1000; own = a.dt = Math.min(dt, .05);
    if (a.end && t >= a.end) { const f = a.done; stop(); if (f) f(); return false; }
    s.things.update(a.dt, clock);
    const once = (k, at, f) => { if (t >= at && !a.marks[k]) { a.marks[k] = 1; f(); } };
    a.f(t, a.dt, once, s); deep((performance.now() - (a.was || 0)) / 1000 * (a.was ? 1 : 0)); a.was = performance.now();
    s.who.lookAt(a.look ? a.look(t) : C.position); s.who.update(a.dt * (a.slow ? a.slow(t) : 1), a.who.now + a.dt * (a.slow ? a.slow(t) : 1)); if (a.over) a.over(t, s.who); s.settle(a.digs);
    if (s.car.v) s.car.v.update({ dt: a.dt, t: clock, v: s.spin ? 4 : 0, calm });
    if (rays.visible) { rays.quaternion.copy(C.quaternion); rays.material.uniforms.t.value = calm ? 1 : t; }
    const keep = faces(); paper.step(a.dt, C, keep); spark.step(a.dt, C, a.near ? null : keep); drops.step(a.dt, C, keep); return true;
  }
  function stop() {
    if (!now) return; const a = now; now = null; H.act(null); if (a.undo) a.undo(); paper.clear(); spark.clear(); drops.clear(); rays.visible = step.visible = false; light(1, 1, 1); focus = null; S.fog = null; seen = slow = 0; if (glass) { H.glass(null); glass.resize(); } C.fov = 30; C.updateProjectionMatrix();
    const s = H.stage(); s.car.g.position.set(0, a.y, 0); s.car.g.rotation.set(0, 0, 0); s.car.g.visible = plate.visible = true; s.who.root.visible = true; s.who.anim = ''; s.place(); s.aim(); s.who.lookAt(C.position); s.who.update(.4, s.who.now);
  }
  const base = s => ({ who: s.who, car: s.car, y: s.car.g.position.y });

  /* ---------- the show ---------- */
  function show(o) {
    const s = H.stage(), w = s.who, W = WHEN[o.kind], a = Object.assign(base(s), { end: calm ? 0 : W.end, done: o.done }), cols = o.col ? [o.col, '#ffffff', o.col, '#ffe9a8'] : ['#ffd36b', '#ffffff', gold[0], '#ffe9a8'];
    const lift = C.aspect < .8 ? .03 : .10; rays.visible = true; rays.material.uniforms.c.value.set(o.col || (o.big > 1 ? '#ffd36b' : '#ffe2a0'));
    if (calm) { a.t0 = 0; a.at = W.bow + .4; }      // less motion: one still, bright picture of the last bow
    if (o.kind === 'ride') ride(a, o, lift); else if (o.kind === 'thing') thing(a, o, lift); else dress(a, o, cols, lift);
    const S0 = s.spin; run(Object.assign(a, { S0 })); focus = { behind: 1.6, open: .3 }; S.fog = haze; if (glass) H.glass(through); if (a.first) a.first(); H.step(.016, w.now + .016); H.draw(); return W;
  }
  function dress(a, o, cols, lift) {
    const w = a.who, W = WHEN[o.kind], T = W.land, colour = o.kind === 'col', at = [0, 0, .55]; let fly = null, bits = [], box = null;
    const place = o.piece ? w.acc[o.piece.i] : w.own, spot = place ? place.userData.spot : 'neck', high = spot === 'head' || spot === 'ear', B = w.info.head, top = w.height * 1.02;
    a.first = () => { S.add(w.root); w.root.scale.setScalar(1.02); w.root.position.set(at[0], .12, at[2]); w.root.rotation.set(0, .1, 0); w.pose('stand', { instant: true }); w.express(colour ? 'curious' : 'surprised', { instant: true }); plate.visible = false; if (rug) rug.visible = false; step.visible = true; step.position.set(at[0], .06, at[2]);
      if (!colour && place) { fly = new THREE.Group(); const q = new THREE.Group(); for (const m of place.children) { const c = new THREE.Mesh(m.geometry, m.material); c.renderOrder = m.renderOrder; q.add(c); } box = new THREE.Box3().setFromObject(q); const c = box.getCenter(V(0, 0, 0)), z = box.getSize(V(0, 0, 0)), k = 1.02 / Math.max(z.x, z.y, z.z * .8); q.position.copy(c).multiplyScalar(-1); fly.add(q); fly.userData.k = k; S.add(fly); place.visible = calm; fly.visible = !calm; } };
    a.undo = () => { if (fly) fly.removeFromParent(); if (place) place.visible = true; if (rug) rug.visible = true; };
    const home_ = V(0, 0, 0), poseAt = W.bow, mid = high ? top - .42 : top * .5 + .1;
    a.look = t => t < T && !colour ? V(at[0], 3.4, at[2] + 1.6) : C.position;
    a.f = (t, dt, once) => {
      const hit = t - T, k = hit < 0 ? 0 : 1;
      if (hit < 0) set(.05, .46 + .10 * part(t, 0, T), 0, .55, .5); else set(mix(.37, .31, ease(hit / .5)), mix(1.08, 1, ease(hit / .4)), mix(1.3, 1.2, ease(hit / .4)), 0, 1.8);
      rays.position.set(at[0], hit < 0 ? 1.5 : 1.35, -.9); rays.scale.setScalar(hit < 0 ? 4.2 : 7.4); rays.material.uniforms.a.value = hit < 0 ? .34 * part(t, .05, T) : mix(.46, .46, ease(hit / .7)); rays.material.uniforms.r.value = hit < 0 ? 0 : 1;
      if (colour) { if (hit < 0) for (let i = 0; i < 2; i++) { const q = t * 13 + i * Math.PI, h = .35 + t / T * 1.5; if (!calm) spark.add({ x: at[0] + Math.cos(q) * .85, y: h, z: at[2] + Math.sin(q) * .85, size: .3, life: .45, vy: .3 }, i ? '#ffffff' : o.col); } }
      else if (fly) {
        const f = part(t, T - .16, T); fly.visible = hit < 0 && !calm; home_.set(0, 0, 0); if (box) box.getCenter(home_); home_.applyMatrix4(place.matrixWorld);
        // it turns once in the light, high above, then comes down where it belongs
        const y0 = top + 1.02, big = fly.userData.k * (.2 + .8 * out(t / .45)); fly.position.set(mix(at[0], home_.x, f * f), mix(y0 + Math.sin(t * 3) * .04, home_.y, f * f), mix(at[2] + .1, home_.z, f * f)); fly.rotation.set(.18 * (1 - f), (1 - out(t / T)) * -TAU * 1.05 + w.root.rotation.y, 0); fly.scale.setScalar(mix(big, 1.02, f)); if (hit < 0 && Math.random() < .5 && !calm) spark.add({ x: fly.position.x + (Math.random() - .5) * 1.1, y: fly.position.y + (Math.random() - .5) * .8, z: fly.position.z + .3, size: .22, life: .5, vy: .3 }, '#ffe9a8');
        place.visible = hit >= 0 || calm;
      }
      once('land', T, () => { const p = high ? head(w).add(V(0, .3, 0)) : V(at[0], mid, at[2] + .1); w.express('excited', { instant: true }); w.pose(colour ? 'hsWide' : 'cheer', { speed: 16 }); if (colour) splash(V(at[0], .9, at[2]), 40, o.col); burst(p, lite ? 11 : 20, cols, 4.8, .27); confetti(colour ? 60 : 90, at[0], at[2], colour ? [o.col, '#ffffff', o.col, '#ffd23f'] : gold); });
      once('bow', poseAt, () => { w.pose(o.bow || 'hsHero', { speed: 15 }); w.express(o.face || 'laughing'); confetti(colour ? 30 : 70, at[0], at[2], colour ? [o.col, '#ffffff'] : gold); burst(V(at[0], 1.2, at[2] - .5), lite ? 8 : 16, cols, 4, .3); });
      once('tag', W.tag, () => w.express('happy'));
      const sp = spring(hit); w.root.scale.set(1.02 * (1 + sp * .06), 1.02 * (1 - sp * .09), 1.02 * (1 + sp * .06)); w.root.rotation.y = colour ? .1 + (hit > 0 ? -TAU * out(hit / .62) : 0) : .1;
      // three shots: close in the dark, round it in the light, then all of it for the bow
      sharp(1.2, t < T ? .2 : t < poseAt || colour ? .2 : .3); if (t < T) shoot(colour ? { at: [at[0], 1.15, at[2]], h: 2.5, w: 2.3, yaw: -.25, pitch: .02, lift } : { at: [at[0], top + .52 - .1 * out(t / T), at[2]], h: 2.35 - .15 * t, w: 2.0, yaw: -.42 + .3 * t / T, pitch: -.12, lift });
      else if (t < poseAt || colour) { const u = part(t, T, colour ? W.end : poseAt); shoot({ at: [at[0], mix(colour ? 1.05 : mid, 1.12, colour ? out(u * 1.6) : 0), at[2]], h: (colour ? mix(1.9, 3.05, out(u * 1.5)) : high ? mix(1.95, 1.7, ease(u)) : mix(2.75, 2.5, ease(u))) - .3 * Math.exp(-hit * 6), w: colour ? 2.5 : 1.75, yaw: colour ? mix(-.34, .22, ease(u)) : mix(-.52, .42, ease(u)), pitch: colour ? .02 : -.06, lift, roll: sp * .02 }); }
      else { const u = part(t, poseAt, W.end); shoot({ at: [at[0], 1.18, at[2]], h: mix(3.35, 3.05, out(u * 1.4)), w: 2.9, yaw: mix(-.26, -.12, u), pitch: -.10, lift }); }
    };
  }
  /* something for the garage: it hangs or falls in its own light in the dark, lands on the music, and its owner is the first to try it */
  function thing(a, o, lift) {
    const w = a.who, W = WHEN.thing, T = W.land, h = H.stage().things.here[o.thing] || H.stage().things.of(o.place); if (!h) throw new Error('nothing stands there');
    const c = h.box.getCenter(V(0, 0, 0)), z = h.box.getSize(V(0, 0, 0)), I = h.inner, hangs = /wall|lamp|door/.test(o.place), sits = o.place === 'seat', seated = !!H.stage().things.sits, flat = o.place === 'rug', side0 = { rug: .1, seat: .3, corner: .14, wall: .62, table: .42, lamp: .1, door: .04 }[o.place] || 0, back = o.place === 'wall' && !h.g.rotation.y, side = back ? .1 : side0, aside = back ? .85 : o.place === 'corner' ? .75 : 0, P0 = w.root.position.clone(), q0 = w.root.rotation.y, tall = clamp(Math.max(z.y, flat ? 1.5 : 0) * 1.5, 1.25, 3), broad = clamp((o.place === 'wall' && !back ? z.z * .75 : z.x) * 1.3, 1.2, 4.4), mid = flat ? .6 : c.y;
    a.first = () => { h.in = 0; w.express('curious', { instant: true }); w.root.visible = calm; };      // whose it is comes into the picture afterwards, never before the thing
    a.undo = () => { I.position.y = 0; I.scale.setScalar(1); w.root.visible = true; w.root.position.copy(P0); w.root.rotation.y = q0; for (const e of Object.values(H.stage().things.here)) e.mat.color.setScalar(1); };
    a.look = t => t < W.bow - .3 && !(sits || flat) ? c : C.position;
    a.f = (t, dt, once) => {
      const hit = t - T, f = 1 - part(t, T - .34, T), sp = spring(hit);
      if (hit < 0) set(.05, .46 + .10 * part(t, 0, T), 0, .9, .5); else set(mix(.6, .48, ease(hit / .5)), mix(1.08, 1, ease(hit / .4)), mix(1.3, 1.2, ease(hit / .4)), 0, 1.6);
      if (t > W.bow) { const k = ease((t - W.bow) / .5); set(mix(.48, .8, k), 1, 1.18, 0, 1.4); }
      h.mat.color.setScalar(hit < 0 ? .55 + .45 * part(t, 0, .4) : 1 + .35 * Math.exp(-hit * 5));      // its own light stays on it
      if (!calm) { if (hangs) I.scale.setScalar(hit < 0 ? mix(.01, .82, out(t / .5)) : 1 + sp * .16); else { I.position.y = hit < 0 ? (.16 + .34 * out(1 - t / T)) * (1 - (1 - f) * (1 - f)) * Math.max(.8, z.y) : 0; I.rotation.y = hit < 0 ? -1.6 * (1 - out(t / T)) : 0; I.scale.set(1 + Math.max(0, sp) * .08, 1 - sp * .13, 1 + Math.max(0, sp) * .08); } }
      rays.position.set(c.x * .92, mid, Math.max(-1.9, c.z - .8)); rays.scale.setScalar(hit < 0 ? 3.4 : 6); rays.material.uniforms.a.value = o.place === 'wall' && !back ? 0 : hit < 0 ? .3 * part(t, .05, T) : mix(.45, .28, ease(hit / .7)); rays.material.uniforms.r.value = hit < 0 ? 0 : 1; if (!(sits || flat)) w.root.visible = calm || t > W.bow;
      if (hit < 0 && Math.random() < .5 && !calm) spark.add({ x: c.x + (Math.random() - .5) * z.x * 1.2, y: mid + (Math.random() - .3) * z.y, z: c.z + z.z / 2 + .1, size: .2, life: .5, vy: .3 }, '#ffe9a8');
      if ((sits || flat) && !calm) { const at = T + .9, g = 1 - part(t, at - .34, at); w.root.visible = t > at - .34; w.root.position.y = P0.y + 2.3 * g * g - spring(t - at) * .05; if (t > at) I.scale.y = 1 - spring(t - at) * .16; once('on', at, () => { w.express('laughing', { instant: true }); burst(V(P0.x, P0.y + .3, P0.z + .3), lite ? 8 : 16, ['#ffd36b', '#ffffff'], 3, .16); }); }
      once('land', T, () => { if (!(sits || flat)) { w.express('excited', { instant: true }); if (!seated) w.pose('cheer', { speed: 14 }); } burst(V(c.x + .1, mid, c.z + z.z / 2), lite ? 10 : 18, ['#ffd36b', '#ffffff', gold[0], '#ffe9a8'], 3.4, .17); confetti(70, clamp(c.x, -1.6, 1), .2); });
      once('bow', W.bow, () => { if (aside && !seated) w.root.position.x = P0.x + aside; if (!seated) w.pose(flat ? 'hsHero' : 'hsModel', { speed: 13 }); w.express('laughing'); confetti(70, -1, .4); });
      once('tag', W.tag, () => w.express('happy'));
      sharp(t < W.bow ? z.z / 2 + .6 : Math.max(1.6, .6 - h.box.min.z), .3);      // the thing itself is always sharp, the wall behind it may soften
      const near = (h_, y_, u) => shoot({ at: [c.x, mid + (sits || flat ? .25 * ease(u) : 0), c.z + (hangs ? 0 : .1)], h: h_, w: broad * h_ / tall, yaw: y_, pitch: hangs && c.y > 2.6 ? -.10 : .06, lift, roll: sp * .02 });
      if (t < T) near(tall * mix(1.12, 1, t / T), side - .22 + .16 * t / T, 0); else if (t < W.bow) { const u = part(t, T, W.bow); near(tall * mix(1.0, sits || flat ? 1.5 : 1.12, ease(u)), mix(side - .06, side + .12, ease(u)), u); }
      else { const u = part(t, W.bow, W.end), x0 = Math.min(P0.x - .5, h.box.min.x - (o.place === 'wall' ? .1 : .05)), x1 = Math.max(P0.x + (aside ? 1.45 : .6), Math.min(h.box.max.x, 1.4)), y1 = Math.max(1.9, h.box.max.y); shoot({ at: [(x0 + x1) / 2, y1 / 2 + .1, .1], h: y1 + 1.0 - .2 * out(u), w: (x1 - x0) * 1.12, yaw: mix(.1, .22, ease(u)), pitch: .02, lift }); }
    };
  }
  /* what each vehicle does for its bow, and in its poses: the whole of it moves, with whoever is on it, so everything stays where it belongs */
  const lay = (g, y0, px, py, th) => { const c = Math.cos(th), n = Math.sin(th); g.rotation.z = th; g.position.x = px - (px * c - py * n); g.position.y = y0 + py - (px * n + py * c); };
  const TRICK = {
    skateboard: (g, y, u) => { const h = Math.sin(Math.PI * clamp(u, 0, 1)); g.position.y = y + h * 1.0; g.rotation.y = -TAU * ease(u); g.rotation.z = .5 * Math.sin(Math.PI * clamp(u * 1.6, 0, 1)); },
    hoverboard: (g, y, u) => { g.position.y = y + .75 * Math.sin(Math.PI * clamp(u, 0, 1)); g.rotation.y = TAU * 2 * ease(u); g.rotation.x = .22 * Math.sin(TAU * clamp(u, 0, 1)); },
    motorbike: (g, y, u) => lay(g, y, -.92, .40, .62 * (u < .45 ? out(u / .45) : 1 - ease((u - .45) / .55))),
    glider: (g, y, u) => { g.position.y = y + .5 * Math.sin(Math.PI * clamp(u, 0, 1)); g.rotation.x = .55 * Math.sin(TAU * clamp(u, 0, 1)); g.rotation.z = .16 * Math.sin(Math.PI * clamp(u, 0, 1)); },
    car: (g, y, u) => { g.position.y = y + .34 * Math.abs(Math.sin(Math.PI * 2 * clamp(u, 0, 1))); g.rotation.z = .10 * Math.sin(TAU * clamp(u, 0, 1)); }
  };
  function ride(a, o, lift) {
    const w = a.who, g = a.car.g, W = WHEN.ride, T = W.land, kind = a.car.ride, air = kind === 'glider', cut = 6 * BEAT, top = Math.max(air ? 3.75 : 0, head(w).y + .72), tall = top + .35, mid = top * .5 + .02, spin = H.stage().spin, k0 = spin ? spin.position.clone() : null, big = o.big || 1, own_ = kind === 'car', X = .2, WX = own_ ? 4.7 : 0, leap = lift > .05 && /board/.test(kind) ? 1 : 0;      // their own car: they stand beside it, a step nearer, and a tall screen shows both
    a.first = () => { if (own_) w.root.position.set(-.98, .02, 1.3); w.root.visible = calm; w.express('excited', { instant: true }); };
    a.undo = () => { if (spin) spin.position.copy(k0); };
    a.f = (t, dt, once) => {
      const hit = t - T; w.root.visible = calm || t > T - .3;
      if (hit < 0) set(.07, .14 + .08 * part(t, 0, T), 0, 2.2, .5); else set(mix(.36, .30, ease(hit / .6)), mix(1.08, 1, ease(hit / .4)), mix(1.3, 1.2, ease(hit / .4)), 0, 1.8);
      rays.position.set(X, 1.7, -1.5); rays.scale.setScalar(hit < 0 ? 6 : 9.5 + big); rays.material.uniforms.a.value = hit < 0 ? .10 + .42 * part(t, .1, T) : mix(.42, .42 + .03 * big, ease(hit / .8)); rays.material.uniforms.r.value = hit < 0 ? .15 : 1;
      if (spin && !calm) { const f = 1 - part(t, T - .3, T); if (air) spin.position.set(k0.x - 2.2 * f * f, k0.y, k0.z); else spin.position.set(k0.x, k0.y + 2.6 * f * f - (hit > 0 ? spring(hit) * .06 : 0), k0.z); }      // it jumps on in the dark, and the light finds it there
      once('land', T, () => { w.express('cheering', { instant: true }); burst(V(.2, .5, .6), lite ? 16 : 30, ['#ffd36b', '#ffffff', gold[0]], 5.6, .32); confetti(80 + 40 * big, .2, .3); });
      once('mid', 3 * BEAT + 4 * BEAT, () => confetti(20 * big, .2, .3));
      once('bow', W.bow, () => { w.express('laughing'); confetti(60 + 50 * big, .2, .3); burst(V(.2, mid, -.8), lite ? 14 : 26, ['#ffd36b', '#ffffff', gold[0]], 5.5, .42); if (big > 2) for (const q of [-1.9, 2.3]) burst(V(q, 3, -.6), lite ? 8 : 18, ['#ffd36b', '#ff9ecb', '#9ad7ff'], 3.4, .4); });
      const u = part(t, W.bow - 1.5 * BEAT, W.bow); if (!calm) TRICK[kind](g, a.y, u); const down = spring(t - W.bow); if (!calm && t > W.bow) g.position.y = a.y - Math.abs(down) * .05;
      const turn = hit < 0 ? -1.25 + .25 * t / T : t < cut ? mix(-1.0, -.42, out(hit / (cut - T))) : -.5 + .06 * Math.sin((t - cut) * 1.4); plate.rotation.y = turn; const c = Math.cos(turn), n = Math.sin(turn);
      sharp(t >= cut && t < W.bow - 1.5 * BEAT ? .95 : 1.9, t >= cut && t < W.bow - 1.5 * BEAT ? .17 : .36); if (hit < 0) shoot({ at: [own_ ? -.12 : X, mid - .25, .3], h: tall * .84, w: (WX || 3.3) - .3 * t / T, yaw: .42 - .16 * t / T, pitch: -.10, lift });
      else if (t < cut) { const v = part(t, T, cut); shoot({ at: [own_ ? mix(-.12, X, ease(v * 1.4)) : X, mid, .3], h: own_ ? tall + .35 : tall - .5 * Math.exp(-hit * 5), w: WX || (air ? 3.7 : 3.5), yaw: mix(own_ ? .16 : .5, own_ ? -.2 : -.3, ease(v)), pitch: -.07, lift, roll: spring(hit) * .025 }); }
      else if (t < W.bow - 1.5 * BEAT) { const p = head(w), v = part(t, cut, W.bow - 1.5 * BEAT); shoot({ at: [p.x, p.y - .12, p.z], h: 1.75, w: 1.6, yaw: mix(.36, .16, v), pitch: -.04, lift }); }      // whose it is: the face
      else { const v = part(t, W.bow - 1.5 * BEAT, W.end); shoot({ at: [X, mid + (air ? .1 : .3) + leap * .3, .3], h: tall * 1.2 + leap * .6 - .25 * out(v * 1.5), w: WX || (air ? 4.1 : 3.8), yaw: mix(-.22, .04, ease(v)), pitch: -.06, lift, roll: down * .02 }); }
    };
  }

  /* ---------- the silly poses ---------- */
  const say = (f, face, m) => ({ f, face, m });
  const POSE = {
    hero: { pose: 'hsHero', face: 'determined', gag: w => w.express('laughing'), cam: { h: 2.9, yaw: -.35, pitch: -.16 } },
    muscles: { pose: 'hsMuscles', face: 'determined', gag: w => w.express('proud'), f: (t, w) => { const k = Math.sin(t * 22) * .035 * (t < 1.1 ? 1 : .2); w.root.rotation.z = k; }, cam: { h: 2.3, y: 1.35, yaw: .25, pitch: -.12 } },
    disco: { pose: 'hsDisco', face: 'excited', gag: w => { w.pose('hsWide', { speed: 14 }); w.express('laughing'); }, f: (t, w) => { w.root.rotation.y = .22 + (t > 1.04 ? TAU * out((t - 1.04) / .55) : 0); w.root.rotation.z = Math.sin(t * TAU / BEAT / 2) * .05; }, cam: { h: 2.9, yaw: .3, pitch: -.05, roll: .08 } },
    model: { pose: 'hsModel', face: 'proud', f: (t, w) => { w.root.rotation.y = mix(2.45, -.2, t > 1.04 ? out((t - 1.04) / .4) : 0); }, gag: w => w.express('happy'), cam: id === 'wally' ? { h: 3.1, w: 2.75, x: -.22, y: 1.12, yaw: -.1, pitch: 0 } : { h: 2.6, yaw: -.1, pitch: 0 } },      // his long tail and feet stay in the picture
    star: { pose: 'hsStar', face: 'laughing', f: (t, w, y) => { const u = part(t, .1, 1.04); w.root.position.y = y + 1.0 * Math.sin(Math.PI * Math.pow(u, .7)); w.root.rotation.z = .12 * Math.sin(t * 9) * (1 - u); }, gag: w => { w.pose('cheer', { speed: 16 }); }, cam: { h: 3.5, y: 1.55, yaw: .1, pitch: -.2 } },
    lean: { pose: 'hsLean', face: 'curious', gag: w => w.express('surprised'), cam: { h: 1.95, w: 1.7, y: 'eyes', yaw: .02, pitch: .06, fov: 66 }, near: 1 },
    /* one that only this one would do: the joke of its home */
    koda: { pose: 'hsNap', face: 'prayerful', f: (t, w, y) => { if (t > 1.04) { const u = t - 1.04; w.root.position.y = y + .55 * Math.sin(Math.PI * clamp(u / .42, 0, 1)); } else w.root.rotation.z = .10 * ease(t / .9); }, look: t => t < 1.04 ? 'down' : null, gag: w => { w.pose('hsWide', { speed: 22 }); w.express('surprised', { instant: true }); }, cam: { h: 2.85, y: 1.2, yaw: -.2, pitch: 0 } },
    koki: { pose: 'hsModel', face: 'proud', over: (t, w) => { const u = part(t, .95, 1.6), c = w.bones.crest; w.bones.head.rotation.y += Math.sin(u * TAU * 1.5) * .8 * (1 - u); w.bones.head.rotation.z += Math.sin(u * TAU) * .3 * (1 - u); if (c) c.rotation.x = -.6 * Math.sin(u * TAU * 1.5 - .6) * (1 - u * .6); }, gag: w => { w.pose('hsHero', { speed: 12 }); }, cam: { h: 1.75, y: 'head', yaw: .3, pitch: 0 } },
    kiki: { pose: 'hsHug', face: 'laughing', f: (t, w) => { const j = Math.abs(Math.sin(t * 15)) * .05; w.root.rotation.x = (t < 1.0 ? -.20 * out(t / .4) : mix(-.20, .34, ease((t - 1) / .35))) + j; }, gag: w => { w.pose('droop', { speed: 9 }); w.express('laughing'); }, cam: { h: 2.6, y: 1.15, yaw: .45, pitch: .02 } },
    maggie: { pose: 'point', face: 'surprised', prop: 'shine', f: (t, w, y) => { if (t > 1.04) { const u = clamp((t - 1.04) / .4, 0, 1); w.root.position.x = w.userX + .75 * ease(u); w.root.position.y = y + .3 * Math.sin(Math.PI * u); w.root.rotation.y = .22 + .5 * Math.sin(Math.PI * u); } }, look: t => t < 1.3 ? 'shine' : null, gag: w => { w.pose('hsModel', { speed: 16 }); w.express('proud'); }, cam: { h: 2.9, y: 1.1, x: .45, yaw: -.1, pitch: .06 } },
    paddy: { pose: 'hsCrawlL', face: 'happy', f: (t, w, y, once) => { const u = part(t, 0, .35) * (1 - part(t, 2.2, 2.6)); w.root.rotation.order = 'YXZ'; w.root.rotation.y = mix(.22, .62, u); w.root.rotation.x = 1.1 * u; w.root.position.y = y + u * (.75 + .10 * Math.sin(t * 5)); w.root.rotation.z = .16 * Math.sin(t * 5) * u; for (let i = 0; i < 8; i++) once('s' + i, .3 + i * .3, () => w.pose(i % 2 ? 'hsCrawlR' : 'hsCrawlL', { speed: 11 })); }, bubbles: 1, gag: w => w.express('laughing'), cam: { h: 2.9, w: 2.7, y: 1.4, x: .42, yaw: -.32, pitch: .02 } },
    lumi: { pose: 'stand', face: 'smile', slow: t => t < .29 ? 1 : .16, f: (t, w, y, once) => { once('late', .42, () => { w.pose('hsStar', { speed: 9 }); w.express('excited'); }); w.root.position.y = y + .22 * ease(part(t, .5, 2.6)); }, gag: () => 0, cam: { h: 2.9, yaw: -.3, pitch: -.08 }, push: .35 },
    finn: { pose: 'hsStar', face: 'excited', f: (t, w, y, once) => { const u = part(t, .05, 1.04), h = Math.sin(Math.PI * u); w.root.position.y = y + 1.15 * h; w.root.rotation.y = .22 + TAU * 2 * ease(u); w.root.rotation.z = .5 * Math.sin(TAU * u) * h; once('wet', 1.02, () => splash(V(w.root.position.x, .15, w.root.position.z), 30, '#7ccdf5', 4)); }, gag: w => { w.pose('hsWide', { speed: 16 }); w.express('laughing'); }, cam: { h: 3.6, y: 1.6, yaw: .1, pitch: -.1 } },
    wommy: { pose: 'cheer', face: 'determined', f: (t, w, y, once) => { const d = t < 1.04 ? ease(part(t, .15, .95)) : 1 - out((t - 1.04) / .32); w.root.position.y = y - 1.55 * d + (t > 1.04 ? .35 * Math.sin(Math.PI * part(t, 1.1, 1.6)) : 0); w.root.rotation.y = .22 + (t < 1.04 ? t * 9 : 0); for (let i = 0; i < 8; i++) once('d' + i, .16 + i * .1, () => splash(V(w.root.position.x, .05, w.root.position.z), 7, i % 2 ? '#8a5a34' : '#a97446', 3)); }, dirt: 1, gag: w => { w.express('laughing', { instant: true }); w.pose('hsWide', { speed: 18 }); splash(V(w.root.position.x, .1, w.root.position.z), 16, '#8a5a34', 4); }, cam: { h: 2.9, y: 1.05, yaw: .1, pitch: .10 } },
    /* he takes his time, and then he jumps so high that the picture is empty for a while, but for the wattle he shook loose up there */
    wally: { pose: 'hsReady', face: 'determined', f: (t, w, y, once) => {
      const R = w.root, wind = t < 1.04 ? ease(part(t, .02, .30)) : 0, go = part(t, 1.04, 1.54), fall = part(t, 1.80, 2.02); w.aside = t < 1.04 ? .34 * wind : t < 2.02 ? -.30 : 0;
      R.position.y = y + (t < 1.04 ? 0 : t < 1.6 ? 8 * go : 8 * (1 - fall * fall)); R.visible = t < 1.54 || t > 1.78; R.rotation.y = .22 + .62 * wind;
      const sq = t < 1.04 ? .17 * wind + .06 * part(t, .75, 1.02) + .010 * Math.sin(t * 46) * part(t, .5, .8) : t < 2.02 ? -.10 : .22 * Math.exp(-(t - 2.02) * 7) * Math.cos((t - 2.02) * 19); R.scale.set(1.02 * (1 + sq * .5), 1.02 * (1 - sq), 1.02 * (1 + sq * .5));
      once('off', 1.04, () => { w.pose('hsLeap', { speed: 30 }); w.express('excited', { instant: true }); splash(V(R.position.x, .06, R.position.z), 14, '#f2b51d', 2.6, .5); });
      for (let i = 0; i < 9; i++) once('w' + i, 1.26 + i * .06, () => drops.add({ x: R.position.x + Math.sin(i * 2.4) * .75, y: 3, z: R.position.z + Math.cos(i * 2.4) * .35, vx: Math.sin(i * 4) * .3, vy: -1.8, g: 2.4, drag: .8, size: .45 + (i % 3) * .2, life: 1.5, floor: .05 }, i % 4 === 3 ? '#7fb24a' : '#f2b51d'));
      once('back', 2.02, () => { w.pose('hsWide', { speed: 24 }); w.express('laughing', { instant: true }); splash(V(R.position.x, .06, R.position.z), 22, '#f2b51d', 3.2, .55); }); },
      look: t => t < .95 && t > .3 ? 'up' : null, gag: () => 0, cam: { h: 2.9, y: 1.15, yaw: .10, pitch: -.03 } },
    roo: { pose: 'hsJabL', face: 'determined', f: (t, w, y, once) => { for (let i = 0; i < 4; i++) once('j' + i, .3 + i * .18, () => w.pose(i % 2 ? 'hsJabL' : 'hsJabR', { speed: 24 })); w.root.position.y = y + .05 * Math.abs(Math.sin(t * 9)); }, shake: 1.04, gag: w => { w.pose('hsMuscles', { speed: 14 }); w.express('laughing'); burst(head(w).add(V(.5, .1, -.4)), 12, ['#ffd23f', '#ffffff'], 3, .3); }, cam: { h: 2.3, y: 'head', yaw: .28, pitch: -.02, fov: 44 } },
    /* and with what they ride */
    trick: { on: 1, pose: '', face: 'cheering', f2: (t, g, y, kind) => TRICK[kind](g, y, part(t, .2, 1.04)), gag: w => w.express('laughing'), cam: { h: 4.3, w: 4.6, y: 1.75, x: 'plate', yaw: -.2, pitch: -.08 } },
    hands: { on: 1, free: 'hsWide', face: 'laughing', f2: (t, g, y, kind) => { g.rotation.x = .06 * Math.sin(t * 7); if (kind === 'motorbike') lay(g, y, -.92, .40, .26 * ease(part(t, .15, .5)) * (1 - ease(part(t, 2, 2.6)))); }, gag: w => w.express('surprised'), cam: { h: 3.2, w: 3.0, y: 1.9, x: 'plate', yaw: .25, pitch: -.12 } },
    spinny: { on: 1, pose: '', face: 'surprised', turn: t => TAU * 1.5 * ease(part(t, .05, 1.6)), gag: w => w.express('laughing'), cam: { h: 3.9, w: 4.2, y: 1.6, x: 'plate', yaw: 0, pitch: .06, roll: -.05 } },
    bounce: { car: 1, pose: 'present', face: 'proud', f2: (t, g, y) => { const u = part(t, .29, 2.2), k = Math.abs(Math.sin(t * TAU / BEAT / 2)) * (1 - ease(part(t, 1.9, 2.3))) * (u > 0 ? 1 : 0); g.position.y = y + .26 * k; g.rotation.z = .05 * Math.sin(t * TAU / BEAT / 2) * (u > 0 && u < 1 ? 1 : 0); }, gag: w => { w.pose('cheer', { speed: 14 }); w.express('laughing'); }, cam: { h: 3.4, w: 5.9, y: 1.35, x: 1.35, yaw: 0, pitch: -.02 } }
  };
  const SHARED = ['hero', 'muscles', 'disco', 'model', 'star', 'lean'];
  function choices() { const s = H.stage(), L = POSE[id] ? SHARED.concat(id, id) : SHARED.slice(); if (s.want.close) return L; return s.car.v ? L.concat('trick', s.car.ride === 'glider' ? 'spinny' : 'hands', 'spinny') : L.concat('bounce'); }
  let bag = [];
  function next(not) { const L = [...new Set(choices())], left = bag.filter(k => L.includes(k) && k !== not); if (!left.length) { const first = !last; bag = L.filter(k => k !== not); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } if (first) for (const k of ['trick', 'bounce', id]) if (bag.includes(k)) bag = [k, ...bag.filter(x => x !== k)]; return bag.shift(); } bag = left; return bag.shift(); }      // all of them once before one comes back
  const shine = new THREE.Mesh(new THREE.OctahedronGeometry(.11), new THREE.MeshBasicMaterial({ color: '#fff4c2' })), hole = new THREE.Mesh(new THREE.TorusGeometry(.62, .22, 10, 28).rotateX(Math.PI / 2).scale(1, .55, 1), new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 1 })); shine.visible = hole.visible = false; S.add(shine, hole);
  function pose(want) {
    const key = POSE[want] ? want : next(last), p = POSE[key]; last = key; stop();
    const s = H.stage(), w = s.who, W = WHEN.pose, a = Object.assign(base(s), { end: calm ? 2.4 : W.end, near: p.near, digs: p.dirt, slow: calm ? null : p.slow }), riding = !!s.spin; let x = 0, y = 0, z = 0;
    if (riding && !p.on) { s.place(true); }      // off the board for a moment: the flash hides the step
    s.aim(); const p0 = C.position.clone(), q0 = C.quaternion.clone(), turn0 = plate.rotation.y, ry = w.root.rotation.y, moveCar = riding && !p.on;
    x = w.root.position.x; y = w.root.position.y; z = w.root.position.z; w.userX = x; const on = H.stage().spin;
    if (moveCar) plate.rotation.y = -.62;
    a.undo = () => { shine.visible = hole.visible = false; w.root.rotation.set(0, ry, 0); w.root.rotation.order = 'XYZ'; w.aside = null; };
    const pq = new THREE.Quaternion(), pp = V(0, 0, 0);
    if (calm) a.at = 1.6;
    a.look = t => { const l = p.look && p.look(t); return l === 'up' ? V(w.root.position.x + .5, 5, w.root.position.z + 1.2) : l === 'down' ? V(w.root.position.x, -.6, w.root.position.z + 1.6) : l === 'shine' ? shine.position : C.position; };
    a.over = calm ? null : p.over || (p.prop ? (t, w) => { if (t > 1.42) { w.root.updateMatrixWorld(true); shine.position.copy(V(0, -.10, .32).applyMatrix4(w.sockets.face.matrixWorld)); } } : null);      // found, and carried off in the beak
    if (calm) { a.end = 0; a.stopAt = performance.now() + 2600; }
    a.f = (t, dt, once) => {
      if (calm && performance.now() > a.stopAt) { a.end = .01; return; }
      once('in', 0, () => { w.express('excited', { instant: true }); });
      once('flash', calm ? 0 : W.land - .06, () => { if (p.free) { w.hold(null); w.pose(p.free, { speed: 22, instant: calm }); } else if (p.pose) w.pose(p.pose, { speed: 22, instant: calm }); w.express(p.face, { instant: true }); if (p.prop) { shine.visible = true; shine.position.set(x + .95, .16, z + .15); burst(shine.position, 8, ['#fff4c2', '#ffffff'], 1.6, .3); } if (p.dirt) { hole.visible = true; hole.position.set(x, .02, z); } });
      once('gag', calm ? 0 : W.tag, () => { if (!calm || !p.f) p.gag(w); });
      if (shine.visible) { shine.rotation.y = t * 4; }
      if (p.bubbles && Math.random() < .35 && t < 2.3 && !calm) spark.add({ x: x + .5 + Math.random() * .3, y: 1.1 + Math.random() * .5, z: z + .5, vy: 1 + Math.random(), size: .2, life: .8 }, '#bfe9ff');
      if (p.f && !on && !calm) p.f(t, w, y, once); if (p.f2 && !calm) p.f2(t, a.car.g, a.y, a.car.ride); if (p.turn && !calm) plate.rotation.y = turn0 + p.turn(t);
      // the camera goes in, holds, and goes home again
      const c = p.cam, hd = c.y === 'eyes' ? w.info.face.eye.y * 1.02 - .12 : c.y === 'head' ? w.height * 1.02 * (w.info.head ? (w.info.head.top / w.height * .80) : .7) : c.y || 1.2, k = (calm ? 1 : out(part(t, 0, W.land + .05))) * (1 - ease(part(t, calm ? 9 : 2.25, W.end))), sh = p.shake && !calm ? spring(t - p.shake) : 0;
      shoot({ at: [c.x === 'plate' ? plate.position.x : x + (c.x || 0), hd, c.x === 'plate' ? plate.position.z : z], h: c.h * (1 - (p.push || .06) * part(t, W.land, W.end)), w: c.w || c.h * .72, yaw: c.yaw, pitch: c.pitch, roll: (c.roll || 0) + sh * .16, fov: c.fov });
      if (sh) C.position.x += sh * .1; const f = C.fov; pp.copy(C.position); pq.copy(C.quaternion); C.position.copy(p0).lerp(pp, k); C.quaternion.copy(q0).slerp(pq, k); C.fov = mix(30, f, k); C.updateProjectionMatrix(); C.updateMatrixWorld();
    };
    run(a); return key;
  }
  /* everything drawn once out of sight, so that the first burst doesn't make a phone think */
  async function warm() {      // first with the haze, then without: what the room is drawn with in the meantime is what it was
    const L = [paper.o, spark.o, drops.o, rays, step, shine, hole], all = f => { const v = L.map(o => o.visible); L.forEach(o => { o.visible = true; }); try { f(); } catch (e) {} S.fog = null; L.forEach((o, i) => { o.visible = v[i]; }); };
    /* part by part, with a breath between: all at once held a slow laptop for half a second, just when somebody began to look round (v2.1164.0) */
    const breathe = window.TPGL.breather(6); for (const o of [...S.children]) { if (over || now) return; if (!o.isLight) for (const fog of [haze, null]) { all(() => { S.fog = fog; R.compile(o, C, S); }); const w = breathe(); if (w) await w; } } if (room.out.front) room.out.front(false); /* which posts step aside for a show: worked out now, not at the press */ if (glass) glass.ready(); let there = false; for (let i = 0; i < 20 && !there && !over; i++) there = await window.TPGL.built(R); if (!there || over || now) return;      // a chip that is still at it is left alone: drawing now would hold the page until it is done
    all(() => { if (glass) { S.fog = haze; glass.draw(S, C, { from: 0, to: 6, open: .2 }); glass.resize(); S.fog = null; } H.draw(); });
  }
  return { show, pose, stop, warm, choices, on: () => !!now, at(t) { if (now) now.at = t; }, POSE: Object.keys(POSE),
    end() { over = true; stop(); if (glass) glass.dispose(); for (const m of [feet, under]) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } paper.end(); spark.end(); drops.end(); for (const m of [rays, step, rim, shine, hole]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } } };
}
