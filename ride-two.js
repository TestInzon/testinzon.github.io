/* ride-two.js — v2.731.0 · two friends on one ride
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "allow people to jump on your car or hoverboard or on every vehicle", "Without looking awkward". Everybody keeps a place of their own, and it is only
   there while a friend is ("the sidecar only appear if someone comes close, and presses a button to join", "the skateboard only looks short until the person goes next"):
     car, motorbike    a sidecar unfolds: its own seat, bar and wheel. It hangs on the ride by a hinge and stands on the ground by itself ("ensure the sidecar's wheels still touch the
                       ground", "the sidecar should lift up if its wheel is being pushed up by the mountain", "It should shuffle according to the world around it. Without breaking away")
     skateboard, hoverboard    the board grows longer; the friend stands behind, each keeps their own balance ("they don't need to hold hands")
     hang glider       the wing grows wider; the two hang side by side, each in a harness and with a bar of their own ("for gliders, they glide side by side")
     const f = friend(ride, w)     ride a Ride (ride3d.js) somebody sits in, w a Character
       f.sit() or f.hop(from, off, done)      there at once, or in a leap as Ride's          f.follow(dt, o, flying)   once a picture, from Ride.step()        f.leave() → w, free again
       f.fold()                    the friend's place folds away again and is gone (ride.two = null)                    f.end()   at once */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { P, merge, rod, ball } from './podium3d-kit.js?v=2';
import { coated } from './models3d.js?v=2.1180.0';
import { BAR } from './vehicles3d.js?v=2.1180.0';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), HP = Math.PI / 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, u) => a + (b - a) * u, near = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-dt * k)), _a = V3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4();
const tube = (L, p, r, col, n = 26) => P(L, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => V3(...q))), n, r, 7), col);
const smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, bounce = u => u >= 1 ? 1 : 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);      // a little further than it needs, and back

/* ── the sidecar ── a rounded little boat on one wheel. Its cross sections go round the bottom from rim to rim; the rim opens where one sits and closes at the nose and the tail */
const SEC = [[-1.02, .06, .10, .62], [-.98, .24, .24, .74], [-.84, .40, .34, .82], [-.55, .56, .46, .88], [-.10, .60, .49, .86], [.35, .57, .46, .79], [.75, .43, .37, .72], [1.10, .29, .29, .66], [1.32, .14, .17, .60], [1.38, .03, .05, .56]];      // x, half its width, half its height below the belt, how high the belt is
const secAt = x => { let i = 0; while (i < SEC.length - 2 && SEC[i + 1][0] < x) i++; const a = SEC[i], b = SEC[i + 1], u = clamp((x - a[0]) / (b[0] - a[0]), 0, 1); return [0, 1, 2, 3].map(k => mix(a[k], b[k], u)); };
const openAt = x => Math.PI * (1 - .47 * smooth((x + .86) / .30) * smooth((.58 - x) / .34));      // how far round the skin goes: all the way, or up to the rim
const skin = (x, f, off = 0) => { const [, w, h, y] = secAt(x), a = f, s = Math.sin(a), c = Math.cos(a), up = a => c > 0 ? h : h * .62; return V3(x, y - up() * c * (1) - (c > 0 ? 0 : 0) + 0 - off * c, 0).add(V3(0, 0, Math.sign(s) * Math.pow(Math.abs(s), .86) * (w + off))); };
function pod(c, lite) {
  const L = [], nx = lite ? 26 : 44, na = lite ? 18 : 30, shell = (off, col) => { const pos = [], idx = []; for (let i = 0; i <= nx; i++) { const u = i / nx, x = mix(-1.02, 1.38, (1 - Math.cos(u * Math.PI)) / 2), o = openAt(x); for (let j = 0; j <= na; j++) { const p = skin(x, mix(-o, o, j / na), off); pos.push(p.x, p.y, p.z); } } for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; if (off < 0) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); L.push([g, col, off < 0 ? 'cloth' : 'paint']); };
  shell(0, c.main); shell(-.035, '#2b303a');
  const rim = []; for (let i = 0; i <= 14; i++) { const x = mix(-.80, .52, i / 14); rim.push(skin(x, openAt(x), -.016)); } for (let i = 14; i >= 0; i--) { const x = mix(-.80, .52, i / 14); rim.push(skin(x, -openAt(x), -.016)); } L.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), lite ? 40 : 72, .038, lite ? 5 : 8, true), c.dark, 'cloth']);
  for (const s of [1, -1]) { const p = []; for (let i = 0; i <= 12; i++) { const x = mix(-.94, 1.27, i / 12); p.push(skin(x, s * 1.32, .004)); } L.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), lite ? 16 : 30, .022, 5), c.trim, 'paint']); }      // a line along each side
  L.push([new THREE.SphereGeometry(.10, 12, 9).scale(.7, 1, 1).translate(1.31, .66, 0), '#fff6c8', 'paint']);
  return L;
}
/* everything that belongs to the board moves outward from its middle, the deck between is drawn longer: set(0) as it was, set(1) d longer at each end */
function stretch(r, d) {
  const inv = new THREE.Matrix4(), m = new THREE.Matrix4(), mi = new THREE.Matrix4(), v = V3(), was = [], R = r.M.root, mv = x => x + d * clamp(x / .34, -1, 1); R.updateMatrixWorld(true); inv.copy(R.matrixWorld).invert(); const W = new Set(r.M.wheels || []), all = [];
  for (const w of W) { const x = w.position.x; was.push(k => { w.position.x = x + d * Math.sign(x) * Math.max(0, k) /* -1 puts everything back: the wheels went as far inward as they had been out, and stood in the middle under the board from the first friend on who got off (2 Jan 2027) */; }); }
  R.traverse(q => { if (!q.isMesh || q.isInstancedMesh || !q.geometry.attributes.position || q.material.type === 'ShaderMaterial') return; for (let p = q; p && p !== R; p = p.parent) if (W.has(p) || p.isSkinnedMesh || p === r.g) return; all.push(q); });
  for (const q of all) { m.multiplyMatrices(inv, q.matrixWorld); mi.copy(m).invert(); const g0 = q.geometry, g = g0.clone(), p0 = g0.attributes.position, p = p0.clone(), n = p.count, A = new Float32Array(n * 3), B = new Float32Array(n * 3); for (let i = 0; i < n; i++) { v.fromBufferAttribute(p0, i); A.set([v.x, v.y, v.z], i * 3); v.applyMatrix4(m); v.x = mv(v.x); v.applyMatrix4(mi); B.set([v.x, v.y, v.z], i * 3); } g.setAttribute('position', p); q.geometry = g;
    was.push(k => { if (k < 0) { q.geometry = g0; g.dispose(); return; } for (let i = 0; i < n; i++) p.setXYZ(i, mix(A[i * 3], B[i * 3], k), mix(A[i * 3 + 1], B[i * 3 + 1], k), mix(A[i * 3 + 2], B[i * 3 + 2], k)); p.needsUpdate = true; g.boundingSphere = null; g.boundingBox = null; }); }
  let last = -1; return k => { if (k === last) return; last = k; for (const f of was) f(k); };
}
/* how far out the car itself reaches on that side, its own trimmings included (Lumi's has a float there) */
function side(r) { let far = 0; const b = new THREE.Box3(), inv = new THREE.Matrix4(); r.body.updateMatrixWorld(true); inv.copy(r.body.matrixWorld).invert(); const m = new THREE.Matrix4(); r.body.traverse(q => { if (!q.isMesh || q.isSkinnedMesh || q.material.transparent) return; for (let p = q; p && p !== r.body; p = p.parent) if (p === r.g) return; if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); far = Math.max(far, b.copy(q.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, q.matrixWorld)).max.z); }); return far; }
/* measured (tests/wide-ride.mjs, with what they wear, standing, fast and in bends): how much room each needs in front on a board, how much behind somebody else, and to
   either side under the wing, so that nothing of the two ever meets: harness, arms, bill, crest, tail. After a change to a pose or a piece of theirs: measure again */
const FRONT = { finn: 1.14, wommy: 1.12, lumi: 1.11, koki: 1.37, koda: 1.19, paddy: 1.04, kiki: 1.06, roo: 1.02, wally: 1.59, maggie: .95 }, BEHIND = { finn: .38, wommy: .34, lumi: .22, koki: .38, koda: .21, paddy: .56, kiki: .57, roo: .27, wally: .32, maggie: .57 },
  UNDER = { finn: .47, wommy: .49, lumi: .47, koki: .52, koda: .63, paddy: .47, kiki: .58, roo: .47, wally: .47, maggie: .53 };
export function friend(r, w) {
  if (w.home) w.home();
  const K = r.kind, board = K === 'skateboard' || K === 'hoverboard', av = r.colors || { main: '#3aa0e0', dark: '#1e5f94', trim: '#f4efe2' }, lite = r.o.lite, calm = r.o.calm, big = r.big, mine = [], mats = [], own = (m, free = true) => { m.traverse(q => { if (q.isMesh) { q.castShadow = !lite; if (free) mine.push(q.geometry); } }); return m; };
  const mat = o => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...o }); mats.push(m); return m; };
  const f = Object.create(r), h = w.info, spin = new THREE.Group(), g = new THREE.Group(), base = V3(0, 0, 0); spin.rotation.order = 'YZX'; g.add(spin); spin.add(w.root); w.root.removeFromParent(); spin.add(w.root); w.root.position.set(0, 0, 0); w.root.rotation.set(0, HP, 0);
  Object.assign(f, { who: w, friend: true, legs: null, lines: null, suit: null, fit: null, hopT: null, hopOff: false, hopDone: null, sat: true, hide: false, two: null, g, turnG: spin, holds: null, up: 0, going: 1, lean: 0, stand: 0, tuck: 0, apart: 0, aside: 0, fore: 0, prone: 0, fwd: 0, into: 0 });
  const broad = q => { const n = q.info.head; return (q.id === 'koda' || q.info.id === 'koda' ? .60 : Math.max(n.rx || n.x || .46, .46)) * q.root.scale.x; };      // half as wide as they are, ears and cheeks
  let grow = () => {}, gone = () => {}, road = null;

  if (K === 'car' || K === 'motorbike') {
    const wings = q => ({ kiki: .10, maggie: .10, koki: .06 }[q.info.id] || 0), Z = K === 'car' ? Math.max(1.74, side(r) + .66) : clamp(broad(r.who) + (h.id === 'koda' ? .64 : Math.max(h.head.rx || h.head.x || .46, .46)) * 2.05 / (h.head.top - (h.sitDrop ?? .16)) + .46 + (h.id === 'koda' || r.who.info.id === 'koda' ? .07 : 0) + wings(w) + wings(r.who), 1.46, 2.20), low = K === 'car' ? .02 : .06, X = K === 'car' ? -.18 : -.30, J = V3(X, .45, K === 'car' ? .55 : .16), H = new THREE.Group(), car = new THREE.Group(); H.position.copy(J); car.position.set(0, low - J.y, Z - J.z); H.add(car); r.body.add(H); f.H = H; f.R = (Z + .78) * big; base.set(X, low, Z);
    car.add(own(coated(pod(av, lite)))); const A = [], arm = K === 'car' ? [[.45, .42], [-.45, .42]] : [[.50, .55], [-.42, .52]]; for (const [x, y] of arm) rod(A, [x, y, -.42], [x, y, -Z + J.z], .045, '#aeb6c0'); rod(A, [-.18, .46, .40], [-.18, .46, .74], .05, '#aeb6c0');
    car.add(own(new THREE.Mesh(merge(A), mat({ roughness: .4, metalness: .3 }))));
    const T_ = []; P(T_, new THREE.TorusGeometry(.33, .115, 10, lite ? 18 : 30), '#2a2d33'); P(T_, new THREE.CylinderGeometry(.25, .25, .09, 20).rotateX(HP), av.trim); ball(T_, .08, '#cfd5dc', [0, 0, .06]); const wh = own(new THREE.Mesh(merge(T_), mat({ roughness: .7 }))), wy = .44 - low; wh.position.set(-.18, wy, .78); car.add(wh); f.wheel = wh;
    const guard = own(coated([[new THREE.TorusGeometry(.47, .12, 8, lite ? 14 : 24, 2.2).scale(1, 1, 1.25).rotateZ(.47).translate(-.18, wy, .78), av.main, 'paint']])); car.add(guard); f.guard = guard;
    // the seat, like the one in the car: sat low, both hands on a bar in front
    w.root.scale.setScalar(2.05 / (h.head.top - (h.sitDrop ?? .16))); w.root.position.set(-.06, -.42, 0); g.position.set(-.16, .93, 0); car.add(g);
    const bar = new THREE.Group(), B = [], at = BAR[h.id] || BAR.none, hz = Math.min(at[2], .42), bz = hz + .13;      // as far ahead, as high and as wide as on the motorcycle, measured for each of the ten
    tube(B, [[0, -.27, -bz], [0, .0, -bz], [0, .06, .16 - bz], [0, .06, bz - .16], [0, .0, bz], [0, -.27, bz]], .034, '#c9ced6'); bar.add(own(new THREE.Mesh(merge(B), mat({ roughness: .35, metalness: .4 })))); const top = .45 + (at[1] - .80) * .976; bar.position.set(Math.max(.30, at[0] + .02), top, 0); car.add(bar); f.holds = {};
    for (const [q, d] of [['L', -1], ['R', 1]]) { const o = new THREE.Group(); o.position.set(0, .06, d * hz); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(0, 0, 1), V3(-.6, .8, 0).normalize(), V3(0, 0, 1).cross(V3(-.6, .8, 0).normalize()))); o.userData.r = .034; bar.add(o); f.holds[q] = o; }
    f.kind = 'car'; f.fit = () => { if (window.Race3D && Race3D.tuck) Race3D.tuck(w); if (h.id === 'lumi') w.root.position.y += .06;      // the shell is as wide as the rim
      if (w.bones.tail1) w.bones.tail1.scale.setScalar({ maggie: .16, kiki: .2, koki: .25, finn: .5, wally: .3, roo: .3, paddy: .4 }[h.id] || .4); for (const q of ['L', 'R']) { const l = w.bones['leg' + q]; if (l) { l.position.x *= .7; l.scale.multiplyScalar(/roo|wally/.test(h.id) ? .62 : .85); } } };
    const spot = r.spot.clone(); spot.material = r.spot.material.clone(); mats.push(spot.material); spot.scale.set(2.9 * big / .9, 1, 1.9 * big / .9); r.root.add(spot);
    grow = k => { H.scale.setScalar(Math.max(.02, k)); spot.material.opacity = k; }; gone = () => { H.removeFromParent(); spot.removeFromParent(); };
    /* its wheel on the ground. hub: the wheel's own height, with its own weight: pushed up by whatever it rolls onto, and it falls by itself where the ground falls away. pod: what one sits in,
       on a spring above it; in a bend it is pressed down or lifted a little. The hinge turns as the two of them ask, never further than it can: so the ride may stand level while the sidecar
       climbs, and a motorcycle leans while the sidecar stays flat */
    const S = { hub: 0, hv: 0, pod: 0, pv: 0, floor: null, tip: 0 }, D = (Z + .78 - J.z) * big, rad = .44 * big, fx = (X - .18) * big;
    road = (dt, o) => {
      const G = r.G || r.o.ground, sx = Math.sin(o.q), sz = Math.cos(o.q), at = (f_, s) => (r.on || G.y)(o.x + sx * f_ - sz * s, o.z + sz * f_ + sx * s), y = clamp(at(fx, f.R), r.y - 1.6, r.y + 1.6), floor = y + rad, fresh = S.floor === null || Math.abs(S.floor - floor) > 1.2 || calm;
      if (fresh) { S.hub = S.pod = floor; S.hv = S.pv = 0; } else { const n = Math.ceil(dt / .011), d = dt / n, v0 = clamp((floor - S.floor) / Math.max(dt, .004), -7, 4.2), sway = -clamp(o.v * o.w * .014, -.12, .12) * big, rough = ({ stone: .012, grass: .030, wood: .010, snow: .012, sand: .018 }[G.kind(o.x, o.z)] || .004) * clamp(Math.abs(o.v) / 4, 0, 1.4), bump = Math.sin((r.dist || 0) * 2.9 + 2) * Math.sin((r.dist || 0) * 1.15) * rough;
        for (let i = 0; i < n; i++) { S.hv -= 13 * d; S.hub += S.hv * d; const fl = S.floor + (floor - S.floor) * (i + 1) / n; if (S.hub <= fl) { S.hub = fl; S.hv = Math.max(0, v0 * .8); } S.pv += ((S.hub + sway + bump - S.pod) * 170 - (S.pv - S.hv * .4) * 13) * d; S.pod += S.pv * d; } S.pod = clamp(S.pod, S.hub - .13 * big, S.hub + .16 * big); }
      S.floor = floor; r.tilt.updateMatrix(); r.inner.updateMatrix(); r.body.updateMatrix(); const M = _m.multiplyMatrices(r.tilt.matrix, r.inner.matrix).multiply(r.body.matrix).elements, zl = Math.hypot(M[8], M[9], M[10]) || 1, own_ = Math.asin(clamp(-M[9] / zl, -1, 1)), py = _a.copy(J).applyMatrix4(_m).y - .18 * M[1], want = Math.asin(clamp((py - (S.pod - r.y)) / D, -.75, .75)), turn = clamp(want - own_, -.62, .62), roll = own_ + turn;
      const low_ = py - Math.sin(roll) * D + r.y; if (turn >= .62 && S.hub < low_ - .13 * big) { S.hub = low_ - .13 * big; S.hv = Math.max(S.hv, -1); }      // the ride has jumped: it hangs on the hinge and comes along
      const ga = at(fx + .7, f.R * .8), gb = at(fx - .7, f.R * .8), pitch = Math.atan2(clamp(ga - gb, -1, 1), 1.4), mine_ = Math.atan2(M[1], Math.hypot(M[0], M[2])); S.tip = near(S.tip, calm ? 0 : clamp((pitch - mine_) * .5, -.13, .13), 9, dt);
      H.rotation.set(turn, 0, S.tip, 'ZXY'); wh.position.y = wy + clamp((S.hub - low_) / big, -.15, .15); guard.position.y = (wh.position.y - wy) * .55; wh.rotation.z = -(r.dist || 0) / rad; f.lean = roll * .55; f.roll = roll; f.S = S;
      spot.position.set(X * big, y - r.y + .05 - (r.leap_ || 0), Z * big); spot.rotation.set(Math.atan2(clamp(at(0, (Z - .5) * big) - at(0, (Z + .5) * big), -1, 1), big), 0, pitch, 'ZXY');
    };
    f.jolt = v => { S.pv -= v; };
  }
  if (board) {
    // a longer board, and a place for each: as far apart as the two of them are wide
    const s = r.M.seat, gap = clamp(((FRONT[r.who.info.id] || 1.2) + (BEHIND[h.id] || .4)), 1.12, 2.2), x0 = s.at[0], set = stretch(r, gap / 2 - .02);
    // what stands out behind the one in front, and ahead of the one behind
    w.root.scale.setScalar(s.tall / (h.tall ?? h.head.top)); w.root.rotation.y = HP + s.face; g.position.set(x0 - gap / 2, s.at[1], s.at[2]); r.body.add(g);
    f.pose_ = 'boardB'; if (r.hopT == null) r.who.pose('boardA');
    const tail = r.who.info.id === 'wally' && r.who.bones.tail1;      // his long tail lay on the feet behind him in a fast bend: a little shorter while somebody stands there
    grow = k => { set(k); if (tail) tail.scale.setScalar(1 - .22 * k); r.at.x = x0 + gap / 2 * k; if (r.hopT == null) r.g.position.x = r.at.x; f.at.x = x0 - gap / 2; }; gone = () => { set(-1); if (tail) tail.scale.setScalar(1); r.at.x = x0; r.g.position.x = x0; if (r.who && r.hopT == null) r.who.pose('board'); }; f.gap = gap;
  }
  if (K === 'glider') {
    // one wing for two, wider; to the pilot's right a second frame like the pilot's own, with its harness. The pilot moves over to the left, and the wing's lines with them
    const s = r.M.seat, B = new THREE.Group(), s0 = r.wing.s.clone(); r.twinK = 1; w.root.scale.setScalar(s.tall / ((h.tall ?? h.head.top) - (h.sitDrop ?? .16))); const APART = Math.max(.84, (UNDER[h.id] || .5) + (UNDER[r.who.info.id] || .5)) + .14 /* room between the two, also in a bend (the owner, 1 Jan 2027: on a picture from above one seemed to hang inside the other) */; r.M.root.add(B); r.twin = B; base.set(0, 0, APART); w.root.position.set(0, -.95 * w.root.scale.x, 0); g.position.set(...s.at); g.rotation.z = s.tilt || 0; f.holds = r.M.frame(B, w.id, -1, APART * .95); own(B); B.add(g);
    const again = (...more) => { if (!r.who || r.hopT != null) return; r.who.hold(r.M.holds(r.who.id, ...more)); r.suit(r.who); }; again(1, APART * .95);      // whoever lets go of a bar loses the harness too (characters3d.js, hold), so it is put on again
    f.suit = () => { const p = g.position.clone(), q = g.rotation.clone(), k = g.scale.x; g.position.copy(f.at); g.rotation.set(0, 0, f.atZ); g.scale.setScalar(1); w.pose('fly', { instant: true }); w.update(0, 0); r.root.updateMatrixWorld(true); r.M.harness(w, B); f.lines = w.straps[w.straps.length - 1]; g.position.copy(p); g.rotation.copy(q); g.scale.setScalar(k); w.pose('jump', { instant: true }); w.pose('fly'); };
    f.steps = v => { if (!r.air && r.o.stepped) r.o.stepped(v); };
    grow = k => { r.apart = -APART * k; r.wing.s.set(s0.x * mix(1, 1.10, k), s0.y * mix(1, 1.05, k), s0.z * mix(1, .55 + APART * 1.35, k)); r.twinZ = APART; for (const c of B.children) if (c !== g) c.scale.setScalar(Math.max(.02, k)); }; f.gap = APART * 2; gone = () => { r.apart = 0; r.wing.s.copy(s0); r.twin = null; B.removeFromParent(); again(); };
  }
  f.at = g.position.clone(); f.atZ = g.rotation.z; f.k = w.root.scale.x; f.base = base;
  /* once a picture, after the ride itself has moved */
  f.follow = (dt, o, flying) => {
    f.up = clamp(f.up + dt / (calm ? .05 : .42) * f.going, 0, 1); grow(f.going > 0 ? calm ? f.up : bounce(f.up) : smooth(f.up)); if (road) road(dt, o); const a = (base.x + f.at.x) * big, b = base.z * big, sx = Math.sin(o.q), sz = Math.cos(o.q); f.x = o.x + sx * a - sz * b; f.z = o.z + sz * a + sx * b;      // where they are, for their feet and their name
    wave(dt); if (f.who) { r.rider.call(f, dt, o, flying); if (road && f.hopT == null) spin.rotation.x = -f.roll * .85; } if (f.going < 0 && f.up <= 0 && !f.who) f.end();
  };
  f.hop = (from, off, done) => { r.hop.call(f, { x: from.x - base.x * big, y: from.y - base.y * big, z: from.z - base.z * big, q: from.q }, off, done); };
  f.eye = v => { const x = f.x, z = f.z; f.x = r.x; f.z = r.z; r.eye.call(f, v); f.x = x; f.z = z; return v; }; 
  /* a wave from the second seat: one hand lets go for two seconds */
  f.wave = () => { f.waved = calm ? 1.2 : 2.2; }; const wave = dt => { if (!(f.waved > 0)) return; f.waved -= dt; if (f.waved <= 0 && f.holds) { w.grips = f.holds; } else if (f.holds && w.grips === f.holds) w.grips = { ...f.holds, R: null }; };
  f.wear = () => { r.wear.call(f); if (f.waved > 0 && f.hopT == null) { const A = w.bones.armR, u = Math.min(1, f.waved * 3, ((calm ? 1.2 : 2.2) - f.waved) * 4); A.quaternion.premultiply(_q.setFromEuler(_e.set(-.2 * u, 0, (1.9 + Math.sin(f.waved * 13) * .28) * -u))); } }; f.sit = () => { f.up = 1; grow(1); w.pose(f.pose_ || (f.kind === 'car' ? 'drive' : r.M.seat.pose), { instant: true }).hold(f.holds); if (f.fit) f.fit(); if (f.suit) f.suit(); }; f.leave = () => r.leave.call(f); f.fold = () => { f.going = -1; };
  f.end = () => { if (f.who) f.leave(); gone(); for (const q of mine) q.dispose(); for (const q of mats) q.dispose(); if (r.two === f) r.two = null; };
  w.express('happy', { hold: 1.2 }); w.step = () => f.wear(); grow(0); r.two = f; return f;
}
