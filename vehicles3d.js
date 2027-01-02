/* vehicles3d.js : what a character can ride instead of its own car.
   x forwards, y up, z across. Every one keeps inside a lane: 3.8 long, 2.2 wide, 3.0 high. Looks only.
   They take the colours of the character's own car, so everybody's looks like theirs. */
import { THREE, P, merge, rod, box, cyl, ball, cone, put, HP, TAU, clamp } from './podium3d-kit.js?v=2';
import { RoundedBoxGeometry } from './vendor/three-0.160.0.RoundedBoxGeometry.js';
import { fit, coated } from './models3d.js?v=2.1157.0';
const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: 0 }), TWO = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide });
const RB = (L, w, h, d, r, c, p, q) => P(L, new RoundedBoxGeometry(w, h, d, 4, r), c, p, q);
const mesh = (L, m = MAT) => new THREE.Mesh(merge(L), m);
const tube = (L, pts, r, c, n = 24) => P(L, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, 10), c);
function sheet(L, f, nu, nv, col) { // f(u, v) -> [x, y, z]
  const pos = []; const q = (i, j) => f(i / nu, j / nv);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = q(i, j), b = q(i + 1, j), c = q(i + 1, j + 1), d = q(i, j + 1); pos.push(...a, ...b, ...c, ...a, ...c, ...d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  // smooth: the same point, the same normal
  const m = new Map(), N = g.attributes.normal, K = i => pos[i * 3].toFixed(3) + pos[i * 3 + 1].toFixed(3) + pos[i * 3 + 2].toFixed(3);
  for (let i = 0; i < N.count; i++) { const k = K(i), v = m.get(k) || new THREE.Vector3(); v.x += N.getX(i); v.y += N.getY(i); v.z += N.getZ(i); m.set(k, v); }
  for (let i = 0; i < N.count; i++) { const v = m.get(K(i)), l = v.length() || 1; N.setXYZ(i, v.x / l, v.y / l, v.z / l); }
  const o = { g, col }; if (typeof col === 'function') { o.col = v => col(v); } L.push(o); return o;
}
function wheel(r, w, hub, tyre = '#2b2f36') {
  const L = []; P(L, new THREE.TorusGeometry(r - w * .42, w * .5, 12, 30), tyre, [0, 0, 0], [0, 0, 0], [1, 1, 1.05]);
  P(L, new THREE.CylinderGeometry(r * .62, r * .62, w * .5, 22), hub, [0, 0, 0], [HP, 0, 0]); P(L, new THREE.CylinderGeometry(r * .2, r * .2, w * .75, 12), '#f4f6f8', [0, 0, 0], [HP, 0, 0]);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; P(L, new THREE.CylinderGeometry(r * .1, r * .1, w * .56, 8), '#2b2f36', [Math.cos(a) * r * .42, Math.sin(a) * r * .42, 0], [HP, 0, 0]); }
  return mesh(L);
}
/* thin lines of air that rush past, longer and faster the faster you go */
class Wind {
  constructor(n, box, col = '#ffffff') {
    const g = new THREE.PlaneGeometry(1, 1, 8, 1); g.translate(-.5, 0, 0);
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(col) } },
      vertexShader: 'attribute float aA; varying float vA; varying vec2 vU; void main(){ vA = aA; vU = uv; vec3 p = position; p.y += sin(uv.x * 3.1416 * 2.0 + instanceMatrix[3][2] * 5.0) * 1.1; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0); }',
      fragmentShader: 'uniform vec3 c; varying float vA; varying vec2 vU; void main(){ float a = smoothstep(0.0, .25, vU.x) * smoothstep(1.0, .55, vU.x) * smoothstep(.5, .1, abs(vU.y - .5)); gl_FragColor = vec4(c, a * vA); }' });
    this.o = new THREE.InstancedMesh(g, this.m, n); this.a = new Float32Array(n); g.setAttribute('aA', new THREE.InstancedBufferAttribute(this.a, 1)); this.o.frustumCulled = false; this.n = n; this.b = box; this.ph = 0; this.o.renderOrder = 6;
  }
  update(dt, v) {
    const s = clamp(Math.abs(v) / 7, 0, 1); this.k = (this.k || 0) + (s - (this.k || 0)) * Math.min(1, dt * 4); this.ph += dt * (.35 + this.k * 1.5);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -.95), [x0, x1, y0, y1, z0, z1] = this.b;
    for (let i = 0; i < this.n; i++) {
      const h = j => { const x = Math.sin((i + 1) * 127.1 + j * 311.7 + Math.floor(this.ph + i * .618) * 74.7) * 43758.5453; return x - Math.floor(x); }, f = (this.ph + i * .618) % 1, len = .7 + 1.9 * this.k * (.6 + .6 * h(4));
      M.compose(new THREE.Vector3(x1 + (x0 - x1) * f, y0 + (y1 - y0) * h(1), z0 + (z1 - z0) * h(2)), q, new THREE.Vector3(len, .06 + .045 * h(3), 1)); this.o.setMatrixAt(i, M); this.a[i] = Math.sin(Math.PI * f) * (.12 + .88 * this.k) * (.5 + .5 * h(5));
    }
    this.o.instanceMatrix.needsUpdate = true; this.o.geometry.attributes.aA.needsUpdate = true;
  }
}
const GREY = '#c9ced6', INK = '#2b2f36';
/* what the hands hold, set for each rider: the bar comes to them, not their arms to the bar. Measured on every one of the ten
   (tests/check-v23940.js): just within reach, clear of body and head. [how far ahead, how high, how far apart, and the glider's frame: half its width] */
export const BAR = { none: [.45, 1.47, .49], finn: [.16, 1.60, .44], wommy: [.22, 1.51, .59], lumi: [.40, 1.48, .44], koki: [.34, 1.51, .46], koda: [.22, 1.51, .49], paddy: [.22, 1.51, .51], kiki: [.43, 1.48, .62], roo: [.40, 1.48, .44], wally: [.27, 1.49, .44], maggie: [.52, 1.50, .60] };
/* how each of the ten sits on the motorbike: [how much further ahead, how much higher] than the saddle's own place, measured from the underside of each one's body against the bike beneath it
   (tools/saddles.mjs writes it, tests/clip-seat.mjs asks), so that everybody sits on the saddle and nobody round it. The bar comes up with them */
export const SADDLE = { finn: [0, 0.03], wommy: [0, 0.356], lumi: [0, 0.343], koki: [0, 0.234], koda: [0, 0.207], paddy: [0, 0.286], kiki: [0, 0.274], roo: [0, 0.322], wally: [0, 0.291], maggie: [0, 0.269] };
/* and the footrests, right under each one's own soles: [how far ahead, how high, how far out] */
export const PEGS = { wommy: [-0.273, 0.973, 0.402], lumi: [-0.223, 0.948, 0.514], koki: [-0.29, 0.913, 0.32], koda: [-0.209, 0.87, 0.483], paddy: [-0.232, 0.886, 0.475], kiki: [-0.323, 0.908, 0.386], roo: [-0.262, 0.767, 0.554], wally: [-0.221, 0.881, 0.741], maggie: [-0.378, 0.772, 0.364] };
export const LEGS = { none: [.75, .28, .5], koda: [.62, .47, .4], wommy: [.72, .34, .45], wally: [.72, .54, .4] };
const FRAME = { none: [0.22, 0.22, 0.42, 0.66], finn: [0.13, 0.52, 0.37, 0.76], wommy: [0.16, 0.45, 0.53, 0.84], lumi: [0.22, 0.36, 0.34, 0.86], koki: [-0.05, 0.27, 0.39, 1.0], koda: [0.13, 0.46, 0.43, 1.03], paddy: [0.26, 0.53, 0.45, 0.76], kiki: [0.42, 0.26, 0.56, 0.98], roo: [0.28, 0.33, 0.32, 0.62], wally: [0.21, 0.41, 0.34, 0.68], maggie: [0.5, 0.36, 0.47, 0.84] };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), way = (a, b, r, n = 10) => new THREE.TubeGeometry(new THREE.LineCurve3(V3(...a), V3(...b)), 1, r, n), knob = (r, p) => new THREE.SphereGeometry(r, 12, 8).translate(...p);
/* two places to hold on a bar that runs across: palms on it from above and behind */
function places(o, x, y, z, r, back) {
  const h = {}; for (const [s, q] of [['L', -1], ['R', 1]]) { const g = new THREE.Group(), up = V3(-Math.sin(back), Math.cos(back), 0), al = V3(0, 0, 1); g.position.set(x, y, z * q); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(al, up, al.clone().cross(up))); g.userData.r = r; o.add(g); h[s] = g; } h.kind = back; return h;
}
/* where the glider's wing carries its pilot: right above the back */
export const HANG = [-.42, 2.44];
/* how the wing sits on that place: [how far ahead, how steep, how wide]. On weak devices, seen from high up in a race: further back, nose up, so the pilot shows */
const WING = c => c.small ? [.12, .42, 1.22] : [.50, .10, 1.42], WIDE = [1.18, 1.1];
/* where a post of the frame meets the cross tube under the sail, z metres to the side of its pilot; two: how far each of two pilots hangs from the middle (ride-two.js, grow: the wing is that much wider then) */
function joint(c, z, two = 0) {
  const [far, up, wide] = WING(c), W = wide * (two ? .55 + two * 1.35 : 1), k = Math.min(1, (two + z) / W / .72), x = (-.28 - .14 * k) * WIDE[0] * (two ? 1.10 : 1), y = (.03 + .14 * k) * WIDE[1] * (two ? 1.05 : 1), cs = Math.cos(up), sn = Math.sin(up);
  return [HANG[0] + far * cs + x * cs - y * sn, HANG[1] - .06 + far * sn + x * sn + y * cs, k * .72 * W - two];
}
/* o: the group the bar stands in; who: the rider's key, or none yet */
const HOLDS = {
  motorbike(o, who, c) {
    const [dx, up] = SADDLE[who] || [0, 0], [x0, y0, z] = BAR[who] || BAR.none, x = x0 + dx, y = y0 + up, L = [];
    for (const s of [1, -1]) {
      const C = new THREE.CatmullRomCurve3([V3(.63, 1.35, 0), V3(.62, 1.35 + (y - 1.35) * .6, .13 * s), V3(x + (.60 - x) * .45, y, (z - .13) * .8 * s), V3(x + .02, y, (z - .09) * s), V3(x, y, (z + .10) * s)], false, 'centripetal'); L.push([new THREE.TubeGeometry(C, 18, .028, 9), '#dfe4ea', 'chrome'], [way([x + .01, y, (z - .09) * s], [x, y, (z + .10) * s], .042, 12), '#23262c', 'rubber'], [knob(.044, [x, y, (z + .115) * s]), c.trim, 'paint'], [knob(.0425, [x + .01, y, (z - .09) * s]), '#23262c', 'rubber']);
      const m = V3(x + .13, y + .19, (z + .07) * s); L.push([way([x + (.60 - x) * .3 + .02, y, (z - .13) * s], m.toArray(), .012, 6), '#2b2f36', 'plastic'], [new THREE.SphereGeometry(1, 14, 10).scale(.035, .062, .09).translate(...m.toArray()), c.main, 'paint'], [new THREE.CylinderGeometry(.052, .052, .008, 16).rotateZ(HP).translate(m.x - .035, m.y, m.z), '#dfeaf4', 'chrome']);
    }
    // the bridge that holds the fork's two legs together, and the clamp on it that holds the bar (29 Dec 2026: the bar stood in the air a hand above the fork)
    L.push([way([.675, 1.27, -.20], [.675, 1.27, .20], .040, 12), '#8b94a1', 'metal'], [way([.695, 1.24, 0], [.632, 1.352, 0], .046, 14), '#8b94a1', 'metal'], [new THREE.SphereGeometry(1, 14, 10).scale(.052, .046, .075).translate(.63, 1.352, 0), '#dfe4ea', 'chrome']); for (const s of [1, -1]) L.push([knob(.056, [.675, 1.275, .19 * s]), '#dfe4ea', 'chrome']);
    if (PEGS[who]) { const [px, py, pz] = PEGS[who], h = py - .034; for (const s of [1, -1]) L.push([way([px, h, .16 * s], [px, h, (pz + .07) * s], .018, 10), '#8b94a1', 'metal'], [way([px, h, (pz - .09) * s], [px, h, (pz + .09) * s], .034, 12), '#23262c', 'rubber'], [knob(.034, [px, h, (pz + .09) * s]), c.trim, 'paint'], [knob(.034, [px, h, (pz - .09) * s]), '#23262c', 'rubber'], [way([px, h, .20 * s], [-.16, .66, .17 * s], .016, 8), '#8b94a1', 'metal']); }
    o.add(coated(L)); return places(o, x, y, z, .042, .5);
  },
  /* two under one wing (ride-two.js): inner is the side where the other one hangs; no post there, and the bar goes on to the middle between them */
  glider(o, who, c, inner = 0, mid = 0) {
    const [x, y, z, w] = FRAME[who] || FRAME.none, L = [[way([x, y, inner < 0 ? -mid : -w], [x, y, inner > 0 ? mid : w], .032, 12), '#c9ced6', 'metal']]; if (inner) L.push([knob(.05, [x, y, mid * inner]), '#5b636f', 'metal']);
    const J = joint(c, w * .96, inner ? mid / .95 : 0);
    for (const s of [1, -1]) L.push(...(s === inner ? [] : [[way([J[0], J[1], J[2] * s], [x, y, w * s], .030, 12), '#c9ced6', 'metal'], [knob(.05, [J[0], J[1], J[2] * s]), c.dark, 'paint'], [knob(.05, [x, y, w * s]), '#5b636f', 'metal']]), [way([x, y, (z - .11) * s], [x, y, (z + .11) * s], .044, 14), '#23262c', 'rubber']);
    o.add(coated(L)); return places(o, x, y, z, .044, .75);
  }
};
function bars(r, kind, c) { let o = null; const put = (who, ...more) => { if (o) { r.remove(o); o.traverse(m => { if (m.geometry) m.geometry.dispose(); }); } o = new THREE.Group(); r.add(o); return HOLDS[kind](o, who, c, ...more); }; put(); return put; }
/* the pilot hangs in it: a quilted flying jacket from the collar to below the hips, closed all round, with webbing over the shoulders, a zip and
   a buckle (the owner, 26 Dec 2026: two narrow bands looked like swimwear; so never bands, nor bare skin between two pieces), and four lines
   from the webbing on the back to one ring under the wing */
const JACKET = { cloth: '#56687f', edge: '#36445a', web: '#262f3d', zip: '#cdd5de' };
const HEM = { kiki: .17, roo: .20, wally: .22, maggie: .12, paddy: .09 };      // a tail that stands right under the edge comes out below it, never through it
function harness(r, who, c) {
  if (who.id === 'koki' && who.plumed) who.plumed(.86);      // her long feathers reached into the wing
  if (who.rests) who.rests('fly');      // what hangs in front would hang in the bar
  const B = who.bones, H = B.hips.userData.rest.y, Y = H + B.chest.userData.rest.y, top = Y + B.neck.userData.rest.y - .05, hem = Math.max(.27, Y - .40) + (HEM[who.id] || 0), J = JACKET, L = [], Q = Math.max(4, Math.round((top - hem) / .105)), rows = [], n = Q * 6,
    soft = Math.max(0, ...who.acc.map(q => q.userData.legs ? q.userData.thick : 0)),
    wrap = (R, a, b) => who.wrap(R.map(q => [q[0], q[1] + soft]), a, b), skin = (y, d, o) => who.skinAt(y, d, o + soft); // soft: trousers and sleeves worn under it
  const off = y => { const u = clamp((y - hem) / (top - hem), 0, 1) * Q; return .024 + .026 * Math.sqrt(Math.abs(Math.sin(u * Math.PI))); }, at = (y, d, o) => skin(y, d, off(y) + o);
  for (let k = 0; k <= n; k++) { const y = hem + (top - hem) * k / n; rows.push([y, off(y)]); }
  const roll = (y, h, o, i = -.01) => [[y - h / 2, i], [y - h / 2, o * .6], [y - h * .3, o * .94], [y, o], [y + h * .3, o * .94], [y + h / 2, o * .6], [y + h / 2, i]], web = (a, b, y0, y1, o) => wrap(rows.filter(q => q[0] >= y0 && q[0] <= y1).map(q => [q[0], .052 + o]), a, b);
  L.push([wrap(rows), J.cloth, 'cloth'], [wrap(roll(hem, .055, .062, -.10)), J.edge, 'cloth'], [wrap(roll(top, .07, .056)), J.edge, 'cloth'], [web(-2.6, 2.6, hem, top, .004), J.zip, 'metal']);
  for (const s of [-1, 1]) for (const [a, b] of [[24, 33], [146, 157]]) L.push([web(Math.min(a * s, b * s), Math.max(a * s, b * s), hem + .02, top - .02, .003), c.main, 'cloth']);
  const by = Y + .02; L.push([wrap([[by - .024, .058], [by + .024, .058]], -28, 28), J.web, 'cloth']); { const p = at(by, 0, .02); L.push([new THREE.BoxGeometry(.10, .075, .03).translate(p.x, p.y, Math.max(p.z, skin(by, 0, .068).z)), '#dfe4ea', 'chrome']); }
  const suit = who.strap(coated(L)); suit.userData.hem = hem; r.updateMatrixWorld(true); const inv = r.matrixWorld.clone().invert(), out = v => v.applyMatrix4(suit.matrixWorld).applyMatrix4(inv);
  const ends = [top - .08, hem + (who.id === 'wally' ? .17 : .10)].flatMap(y => [-151, 151].map(d => out(skin(y, d, .055)))), high = Math.max(...ends.map(e => e.y)), ring = V3(HANG[0], Math.min(HANG[1] - .22, high + .34), 0), hd = B.head, hr = [0, 1, 2].reduce((v, k) => { let b = hd; for (let i = 0; i < 9 && b && b.isBone; i++) { v[k] += b.userData.rest.getComponent(k); b = b.parent; } return v; }, [0, 0, 0]);
  /* a big head has no line through it: the line goes up behind it */
  let back = HANG[0]; for (let y = hr[1]; y <= who.info.head.top; y += .06) { const q = hd.localToWorld(V3(0, y - hr[1], who.info.head.back * Math.sqrt(1 - clamp((y - (hr[1] + who.info.head.top) / 2) / ((who.info.head.top - hr[1]) / 2), 0, 1) ** 2) - .08 - hr[2])).applyMatrix4(inv); if (q.y > high - .1) back = Math.min(back, q.x); } ring.x = back; const wing = V3(back, HANG[1], 0), W = ends.map(e => [way(e.toArray(), ring.toArray(), .014, 7), J.web, 'cloth']);
  W.push([way(ring.toArray(), wing.toArray(), .020, 8), J.web, 'cloth'], [new THREE.TorusGeometry(.04, .012, 6, 16).translate(...ring.toArray()), '#dfe4ea', 'chrome']);
  const m = coated(W); r.add(m); who.straps.push(m);
}
export const VEHICLES = {
  glider: { air: 'over', make(c) {
    const r = new THREE.Group(), wing = new THREE.Group(); r.add(wing);
    const S = 1.10, lead = z => .34 - 1.12 * Math.pow(Math.abs(z) / S, 1.08), trail = z => -1.42 + .26 * Math.abs(z) / S - .10 * Math.cos(z / S * Math.PI * 5), W = [], F = [];
    const at = (u, v) => { const z = -S + 2 * S * u, x0 = lead(z), x1 = trail(z), x = x0 + (x1 - x0) * v, k = Math.abs(z) / S; return [x, .05 + .20 * k + .15 * Math.sin(Math.PI * Math.min(1, v * 1.25 + .06)) * (1 - .55 * k) - .05 * v, z]; };
    const band = k => k < .20 ? c.main : k < .42 ? c.trim : k < .74 ? c.main : c.dark;
    for (let i = 0; i < 20; i++) sheet(W, (u, v) => at((i + u) / 20, v), 2, 10, band(Math.abs((i + .5) / 10 - 1)));
    const sail = mesh(W, TWO); wing.add(sail);
    for (const s of [1, -1]) { tube(F, [0, .25, .5, .75, 1].map(t => at(.5 + s * t * .5, .0)), .04, '#ffffff'); rod(F, [-.28, .02, 0], [-.42, .16, s * .72], .022, GREY); }
    rod(F, [.46, .04, 0], [-1.62, .02, 0], .032, GREY); ball(F, .06, c.dark, [.48, .04, 0]); rod(F, [-.42, .05, 0], [-.42, .52, 0], .022, GREY); ball(F, .035, c.dark, [-.42, .53, 0]);
    for (const p of [[.44, .05, 0], [-1.58, .04, 0], at(.03, .5), at(.97, .5)]) rod(F, [-.42, .52, 0], p, .007, '#8b94a1', 5);
    fit(sail, 'glider', 'wing', c); const spars = mesh(F); wing.add(spars); fit(spars, 'glider', '', c); { const [far, up, wide] = WING(c); wing.position.set(HANG[0] + far * Math.cos(up), HANG[1] - .06 + far * Math.sin(up), 0); wing.rotation.z = up; wing.scale.set(...WIDE, wide); }
    const holds = bars(r, 'glider', c);
    const w = new Wind(16, [-2.6, 2.5, -.1, 1.9, -1.05, 1.15]); r.add(w.o);
    // light strings of air off the two wing tips
    return { root: r, fly: .55, holds, harness: (who, at) => harness(at || r, who, c), frame: (at, who, ...more) => HOLDS.glider(at, who, c, ...more), seat: { at: [-.24, .86, 0], tilt: -.80, pose: 'fly', tall: 2.2, turn: .04 /* more, and what hangs round the neck swings into the bar */, lean: 0 }, update({ dt, t, v, calm }) {
      const k = clamp(Math.abs(v) / 6, 0, 1); w.o.visible = !calm; if (!calm) w.update(dt, v);
      sail.scale.y = 1 + (calm ? 0 : Math.sin(t * 9) * .05 * (.4 + k)); r.rotation.x = calm ? 0 : Math.sin(t * 1.3) * .05; r.position.y = calm ? 0 : Math.sin(t * 1.9) * .06; } };
  } },
  motorbike: { make(c) {
    const r = new THREE.Group(), L = [];
    ball(L, .34, c.main, [.32, 1.02, 0], [1.35, .82, .95]); RB(L, 1.05, .16, .52, .08, INK, [-.48, 1.02, 0], [0, 0, .06]); RB(L, .5, .3, .5, .1, c.main, [-.86, .9, 0], [0, 0, .25]); ball(L, .09, '#e8414f', [-1.13, .98, 0], [.7, .8, 1.5]);
    RB(L, .62, .5, .52, .14, '#8b94a1', [.06, .56, 0]); for (let i = 0; i < 4; i++) box(L, .5, .035, .6, '#5b636f', [.06, .42 + i * .1, 0]);
    for (const s of [1, -1]) { rod(L, [.68, 1.28, s * .19], [1.12, .48, s * .19], .05, GREY); rod(L, [-.2, .55, s * .22], [-1.06, .48, s * .22], .05, GREY); rod(L, [-.62, .95, s * .25], [-.95, .55, s * .25], .05, c.dark);
      tube(L, [[.2, .45, s * .3], [-.3, .33, s * .36], [-1.2, .36, s * .36]], .075, '#d9dee5'); cyl(L, .09, .09, .1, INK, [-1.24, .36, s * .36], [0, 0, HP]); }
    ball(L, .19, c.main, [.86, 1.2, 0], [.9, 1, 1]); ball(L, .155, '#fff6c8', [.95, 1.2, 0], [.75, 1, 1]);
    for (const [x, q] of [[1.12, .1], [-1.06, -.2]]) P(L, new THREE.TorusGeometry(.56, .1, 8, 20, 1.9), c.main, [x, .46, 0], [0, 0, .62 + q], [1, 1, 1.5]);
    P(L, new THREE.TorusGeometry(.2, .035, 6, 18), c.trim, [.32, 1.02, .325], [0, .1, 0], [1.2, .7, .3]); P(L, new THREE.TorusGeometry(.2, .035, 6, 18), c.trim, [.32, 1.02, -.325], [0, .1, 0], [1.2, .7, .3]);
    const body = fit(mesh(L), 'motorbike', 'body', c), glass = fit(mesh([]), 'motorbike', 'glass', c); r.add(body, glass); const f = fit(wheel(.48, .27, c.trim), 'motorbike', 'wf', c), b = fit(wheel(.48, .31, c.trim), 'motorbike', 'wf', c); f.position.set(1.12, .48, 0); b.position.set(-1.06, .48, 0); r.add(f, b);
    return { root: r, wheels: [f, b], wr: .48, holds: bars(r, 'motorbike', c), tails: { finn: [1.3, 0, 0, .45, 0], koki: 1.0, paddy: .55, roo: .38, wally: .45, maggie: .45, lumi: .5 }, lies: true, seat: { at: [-.36, 1.12, 0], pose: 'drive', tall: 2.1, turn: .16, lean: -.16 }, ex: [[-1.32, .40, .335]], update({ t, v, calm }) { r.rotation.x = calm ? 0 : Math.sin(t * 2.1) * .035 * clamp(Math.abs(v), 0, 1); } };
  } },
  skateboard: { make(c) {
    const r = new THREE.Group(), L = [], y = x => .36 + .26 * Math.pow(clamp((Math.abs(x) - .78) / .5, 0, 1), 1.6), hw = x => .36 * Math.sqrt(clamp(1 - Math.pow(Math.max(0, Math.abs(x) - .8) / .5, 2), 0, 1)) + .001;
    /* even steps along the edge: the nose is round, not cut off (as in tools/blender/rides.py) */ const along = u => { const t = Math.abs(1 - 2 * u); return (u < .5 ? 1 : -1) * (t < .2 ? 4 * t : .8 + .5 * Math.sin((t - .2) / .8 * HP)); };
    const top = d => (u, v) => { const x = along(u), h = hw(x); return [x, y(x) + d, -h + 2 * h * v]; };
    sheet(L, top(.045), 34, 6, INK); sheet(L, (u, v) => top(-.03)(u, 1 - v), 34, 6, c.main);
    for (const s of [1, -1]) { sheet(L, (u, v) => { const x = along(s > 0 ? u : 1 - u); return [x, y(x) - .03 + .075 * v, s * hw(x)]; }, 34, 1, c.trim); }
    for (const x of [.72, -.72]) { box(L, .2, .1, .18, GREY, [x, .28, 0]); rod(L, [x, .2, .3], [x, .2, -.3], .035, GREY); }
    r.add(fit(mesh(L, TWO), 'skateboard', 'body', c)); const ws = []; for (const x of [.72, -.72]) for (const s of [1, -1]) { const w = fit(wheel(.15, .15, c.trim, c.main), 'skateboard', 'wf', c); w.position.set(x, .15, s * .33); r.add(w); ws.push(w); }
    // electric (the owner, 28 Dec 2026): the motor's flat case between the wheels, a white light ahead and a red one behind
    { const E = []; RB(E, .86, .10, .34, .04, INK, [0, .265, 0]); RB(E, .50, .03, .20, .012, c.trim, [0, .212, 0]); for (const s of [1, -1]) { ball(E, .035, '#fff6c8', [.90, .285, s * .11], [.7, 1, 1]); ball(E, .035, '#ff4d5a', [-.90, .285, s * .11], [.7, 1, 1]); } r.add(mesh(E)); }
    const w = new Wind(7, [-2.2, 1.6, .2, 2.2, -.8, .9]); r.add(w.o);
    return { root: r, wheels: ws, wr: .15, seat: { at: [0, .41, 0], stand: 1, pose: 'board', tall: 2.25, face: .95, turn: 0, lean: -.07 }, ex: [], update({ dt, t, v, calm }) { w.o.visible = !calm; if (!calm) w.update(dt, v * .8); r.rotation.x = calm ? 0 : Math.sin(t * 1.7) * .05 * clamp(Math.abs(v), 0, 1); } };
  } },
  hoverboard: { make(c) {
    const r = new THREE.Group(), L = [], hw = x => .46 * Math.pow(clamp(1 - Math.pow(Math.abs(x) / 1.36, 3.2), 0, 1), .5) + .001, y = x => .02 + .16 * Math.pow(clamp((Math.abs(x) - .75) / .6, 0, 1), 1.7);
    const S = (d, k) => (u, v) => { const x = 1.36 - 2.72 * u, h = hw(x) * k; return [x, y(x) + d, -h + 2 * h * v]; };
    sheet(L, S(.09, .93), 36, 8, v => Math.abs(v.z) < .055 || (Math.abs(v.x) > .62 && Math.abs(v.x) < .74) ? c.trim : c.main); sheet(L, (u, v) => S(-.12, .7)(u, 1 - v), 36, 8, c.dark);
    for (const s of [1, -1]) { const rim = (d, k) => u => { const x = 1.36 - 2.72 * (s > 0 ? u : 1 - u); return [x, y(x) + d, s * hw(x) * k]; }, A = rim(.09, .93), B = rim(.0, 1.04), C = rim(-.12, .7); sheet(L, (u, v) => { const p = v < .5 ? [A(u), B(u), v * 2] : [B(u), C(u), v * 2 - 1]; return p[0].map((q, i) => q + (p[1][i] - q) * p[2]); }, 36, 4, v => v.y > y(v.x) + .03 ? c.trim : c.dark); }
    for (const x of [.78, -.78]) { P(L, new THREE.CylinderGeometry(.30, .24, .16, 24), GREY, [x, -.16, 0]); P(L, new THREE.TorusGeometry(.27, .045, 8, 26), c.main, [x, -.20, 0], [HP, 0, 0]); }
    r.add(fit(mesh(L, TWO), 'hoverboard', 'body', c));
    // two soft rings of light under it: it floats on air
    const G = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, c: { value: new THREE.Color('#8fe6ff') } }, vertexShader: 'varying vec2 u; void main(){ u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float t; uniform vec3 c; varying vec2 u; void main(){ float r = length(u), w = fract(r * 1.6 - t * 1.4); float a = smoothstep(1.0, .35, r) * (.35 + .65 * smoothstep(.0, .5, w) * smoothstep(1.0, .5, w)); gl_FragColor = vec4(c, a * .85); }' });
    const cones = []; for (const x of [.78, -.78]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-HP), G); m.position.set(x, -.50, 0); m.renderOrder = 4; r.add(m); cones.push(m); const k = new THREE.Mesh(new THREE.CylinderGeometry(.24, .44, .30, 28, 1, true), new THREE.MeshBasicMaterial({ color: '#9fe9ff', transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide })); k.position.set(x, -.36, 0); k.renderOrder = 5; r.add(k); }
    const w = new Wind(9, [-2.4, 2.0, -.1, 1.9, -.9, 1]); r.add(w.o);
    return { root: r, fly: .56, seat: { at: [0, .10, 0], stand: 1, pose: 'board', tall: 2.15, face: .95, turn: 0, lean: -.08 }, ex: [], update({ dt, t, v, calm }) { const k = calm ? 0 : 1; G.uniforms.t.value = k * t; w.o.visible = !calm; if (k) w.update(dt, v); const h = k * Math.sin(t * 2.2) * .06; r.position.y = h; for (const m of cones) m.position.y = -.50 - h; r.rotation.x = k * Math.sin(t * 1.6) * .06; r.rotation.z = k * Math.sin(t * 2.0 + 1) * .03; } };
  } }
};
/* the electric skateboard's small remote, in the rider's hand as long as they ride (the owner, 1 Jan 2027: "maybe make the user hold a remote like electric skateboards usually have"): a dark grip, a wheel for the
   thumb in the board's own colour that turns with the speed, and a small light, blue, golden while it boosts. In the hand's own bone, so it goes wherever the hand goes, and hands().keeps bends the fingers round it */
export const REMOTE = 'R';
export function remote(who, c) {
  const s = REMOTE, H = who.bones['hand' + s]; if (!H) return null; const p = who.palm(s), R = who.armRest[s], f = R.f, n = p.n, a = new THREE.Vector3().crossVectors(f, n).normalize(); if (a.z < 0) a.negate(); const k = clamp(p.at / .075, .8, 1.25), g = new THREE.Group(), L = [];
  rod(L, [0, -.085, 0], [0, .055, 0], .034, INK); rod(L, [0, .055, 0], [0, .105, .012], .042, INK); rod(L, [0, -.092, 0], [0, -.080, 0], .037, c.main); g.add(mesh(L, TWO)); const W = []; rod(W, [-.022, 0, 0], [.022, 0, 0], .034, c.main); rod(W, [-.024, .020, 0], [.024, .020, 0], .009, c.trim); const wheel_ = mesh(W, TWO); wheel_.position.set(0, .088, .044); g.add(wheel_);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.011, 8, 6), new THREE.MeshBasicMaterial({ color: '#7fd4ff' })); lamp.position.set(0, .122, .014); g.add(lamp); g.scale.setScalar(k);
  const z = new THREE.Vector3().copy(f), x = new THREE.Vector3().crossVectors(a, z); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, a, z)); g.position.copy(f).multiplyScalar(p.at).addScaledVector(n, p.skin + .030 * k); g.name = 'remote'; H.add(g); who.keeps = s;
  /* a bird's palm lies under its feathers: it holds the remote between the tips of them, where one sees it (followed point by point, as the helper's lantern is) */
  let tip = -1; if (who.info.kind === 'wings') { const P = who.mesh.geometry.attributes.position, h = who.handAt[s], D = p.i.map(i => [(P.getX(i) * 2.2 - h.x) * f.x + (P.getY(i) * 2.2 - h.y) * f.y + (P.getZ(i) * 2.2 - h.z) * f.z, i]).sort((q, r) => q[0] - r[0]), e = D[Math.floor(D.length * .97)]; if (e) tip = e[1]; } const v = new THREE.Vector3();
  return { g, step(go, push) { if (tip >= 0) { who.mesh.getVertexPosition(tip, v).applyMatrix4(who.mesh.matrixWorld); H.worldToLocal(v); g.position.copy(v).addScaledVector(f, .01).addScaledVector(n, .02); } wheel_.rotation.x += (go * .9 - wheel_.rotation.x) * .25; lamp.material.color.set(push ? '#ffc83d' : '#7fd4ff'); }, end() { who.keeps = null; g.removeFromParent(); g.traverse(m => { if (m.geometry) m.geometry.dispose(); }); lamp.material.dispose(); } };
}
/* the steering wheel, brought to the driver: how far ahead (x), how far above the seat's line (y), its size, and how far it leans.
   Measured on every driver: just in front of the chest, as far apart as the shoulders, within reach of the arms (tests/check-v23940.js) */
const STEER = { finn: [0.385, 0.24, 0.97, 0.12], wommy: [0.465, 0.30, 1.07, 0.08], lumi: [0.435, 0.31, 0.93, 0.2], koki: [0.475, 0.23, 1.07, 0.08], koda: [0.46, 0.2, 1.03, 0.12], paddy: [0.51, 0.25, 0.97, 0.06], kiki: [0.645, 0.3, 1.14, 0.08], roo: [0.42, 0.36, 1.0, 0.14], wally: [0.41, 0.15, 0.94, 0.08], maggie: [0.665, 0.4, 1.07, 0.08] };
/* wear: puts the model's own part on a mesh drawn by code */
export function helm(key, cy, wear) {
  const [x, y, k, lean] = STEER[key], o = new THREE.Group(), w = new THREE.Group(), R = .29 * k; o.position.set(x, cy + y, 0); o.rotation.z = -lean; o.add(w);
  const m = wear(new THREE.Mesh(new THREE.TorusGeometry(.29, .031, 6, 24).rotateY(Math.PI / 2), TWO), 'st'), size = new THREE.Group(); size.scale.setScalar(k); size.add(m); w.add(size);
  const a = new THREE.Vector3(x, cy + y, 0), b = new THREE.Vector3(1.04, cy - .06, 0), c = wear(new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1, 8).rotateZ(Math.PI / 2).translate(.5, 0, 0), TWO), 'sc'), col = new THREE.Group(); col.add(c); col.position.copy(a); col.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), b.clone().sub(a).normalize()); col.scale.x = b.distanceTo(a);
  /* the hands on it, at a quarter to three. They go round with it as far as arms go; then one after the other lets go, comes back along the rim and takes hold again, as anybody steers */
  const holds = {}, H = [], al = new THREE.Vector3(), up = new THREE.Vector3(), M = new THREE.Matrix4(); let on = 0, still = 0;
  const lay = h => { const A = (h.q > 0 ? .16 : Math.PI - .16) + h.off + on, c = Math.cos(A), n = Math.sin(A); up.set(-.55, n, c).normalize(); al.set(0, c * h.q, -n * h.q); h.g.position.set(-h.out * .035 * k, n * R, c * R); h.g.quaternion.setFromRotationMatrix(M.makeBasis(al, up, c_.crossVectors(al, up))); }, c_ = new THREE.Vector3();
  for (const [s, q] of [['L', -1], ['R', 1]]) { const g = new THREE.Group(), h = { g, q, off: 0, out: 0, t: 0, from: 0, to: 0 }; g.userData.r = .031 * k; w.add(g); holds[s] = g; H.push(h); lay(h); }
  /* to: how far it is turned, in radians, to the left above nought; a full turn and more is fine. REACH: as far as a hand goes along with it, up and, where one's own belly is, down */
  const reach = (h, s) => s * h.q > 0 ? .46 : .34, turn = (to, dt) => { const was = on, far = to - on, most = 9 * dt; on += Math.abs(far) > most ? Math.sign(far) * most : far; const d = on - was; w.rotation.x = on; still = Math.abs(d) < .25 * dt ? still + dt : 0;
    for (const h of H) { const o = H[h.q > 0 ? 0 : 1]; if (h.t > 0) { h.t = Math.max(0, h.t - dt / .17); const e = 1 - h.t, u = e * e * (3 - 2 * e); h.off = h.from + (h.to - h.from) * u; h.out = Math.sin(Math.PI * e); } else { h.off -= d; h.out = 0; const s_ = Math.sign(h.off), rest = still > .7 && Math.abs(h.off) > .45; if (!(o.t > .25) && (Math.abs(h.off) > reach(h, s_) || rest)) { h.t = 1; h.from = h.off; h.to = rest ? 0 : -s_ * reach(h, -s_) * .6; } else h.off = Math.max(-reach(h, -1) - .1, Math.min(reach(h, 1) + .1, h.off)); } lay(h); } };
  const all = new THREE.Group(); all.add(o, col); return { all, w, holds, turn };
}
/* put a character on it. who: a Character; car: null, or how the race turns drivers to the screen */
/* what a seat asks of whoever sits in it: where the tail lies and how the legs hang. Said again after every hold(), which forgets it: a rider who had hopped on had the tail in the saddle (2 Jan 2027) */
export function settle(V, who) { who.aside = V.tails && V.tails[who.id] || null; who.astride = V.lies ? LEGS[who.id] || LEGS.none : null; if (V.lies && who.rests) who.rests(true); }
export function mount(V, who) {
  if (who.home) who.home(); const s = V.seat, h = who.info, base = s.stand ? 0 : (h.sitDrop ?? .16), k = s.tall / ((h.tall ?? h.head.top) - base), g = new THREE.Group(), spin = new THREE.Group(); spin.rotation.order = 'YZX';
  if (V.holds && !s.stand && s.pose !== 'fly') s.lean = -.16 - (h.id === 'maggie' ? .20 : h.id === 'kiki' ? .08 : 0); who.root.scale.setScalar(k); who.root.rotation.y = s.stand ? HP - s.face : HP; who.root.position.set(0, s.stand ? .018 : s.pose === 'fly' ? -.95 * k : -.32, 0);
  g.position.set(...s.at); if (V.tails && h.kind === 'fins') g.position.y += .18; /* a tail lies back along the seat, or above it */ if (V.lies && SADDLE[h.id]) { g.position.x += SADDLE[h.id][0]; g.position.y += SADDLE[h.id][1]; } g.rotation.z = s.tilt || 0; g.add(spin); spin.add(who.root); who.pose(s.pose, { instant: true }).hold(V.holds ? V.holds(who.id) : null); settle(V, who); if (V.harness) { V.root.add(g); who.update(0, 0); V.harness(who); } return { g, spin };
}
