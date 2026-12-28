/* square-walk.js · walking through the village: the place, the planet it lies on, everybody in it, the camera and the hand that steers.
   The owner, 28 Dec 2026: "something that looks really nice and wide and expansive. But doesn't overload weaker computers. All at once."
   Everybody walks on flat ground as in a friend's garage (together3d.js does all of it, on a scene that is never drawn as it is); only just before the
   picture everything is laid onto the ball (planet3d.js), and taken down again after it. So walking, waving and what goes over the wire know nothing
   of the planet. No page and no words in here: square.js.
     const V = await village({ box, clock, said, steps, calm, light, tap(what), door(id), ready() })      what: { id } somebody, { house }, { shop }, null
     V.G         the company: add, leave, told, do, dance …           V.walk(x, z)  V.toDoor(id)  V.stick(side, ahead)     V.heads(w, h)
     V.shadow(root, { foot, high, ground })      something else that moves: it gets a shadow like the people (world-shadow.js)     V.bare()   who has none
     V.day(k)    1 day, 0 night        V.light(yes)       V.snap(ids)      V.stop() / V.go()       V.end() */
import { THREE, makeSquare, DAY, NIGHT } from './square3d.js?v=2.728.0';
import { planet } from './planet3d.js?v=2.728.0';
import { openLand } from './planet-land.js?v=2.728.0';
import { lens } from './lens.js';
import { dazzle } from './water-sun.js?v=2.728.0';
import { dab, bare } from './world-shadow.js?v=2.728.0';
import { company, topOf } from './together3d.js?v=2.728.0';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), turnTo = (a, b) => { const d = b - a; return d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI; }, HERE = 'village', PLACES = { village: { at: [90, 0, 0], wide: 112 } };
/* where the houses stand up into the camera's way: cells nobody can walk on, with a roof above them */
function roofs(sq) {
  const w = sq.map.w, T = new Float32Array(w.nx * w.nz).fill(-99), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const m of sq.parts) { if (/^(ground|water|far|tree|park)/.test(m.name)) continue; const P = m.geometry.attributes.position, I = m.geometry.index; if (!I) continue; const e = Math.min(I.count, (m.userData.core ? m.userData.core[1] : 1e9) * 3); for (let i = 0; i < e; i += 3) { a.fromBufferAttribute(P, I.getX(i)).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(P, I.getX(i + 1)).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(P, I.getX(i + 2)).applyMatrix4(m.matrixWorld); const top = Math.max(a.y, b.y, c.y); if (top < 1.6) continue; const x = (a.x + b.x + c.x) / 3, z = (a.z + b.z + c.z) / 3; for (const [p, q] of [[a.x, a.z], [b.x, b.z], [c.x, c.z], [x, z]]) { const u = Math.floor((p - w.x) / w.c), v = Math.floor((q - w.z) / w.c); if (u >= 0 && v >= 0 && u < w.nx && v < w.nz) { const k = v * w.nx + u; if (top > T[k]) T[k] = top; } } } }
  /* a lamp post, a sign, a rope pushes nobody's camera about (what is right before the eye thins out by itself): only what fills ten cells of the 25 round it */
  const L = T.slice(); for (let v = 0; v < w.nz; v++) for (let u = 0; u < w.nx; u++) { const k = v * w.nx + u; if (L[k] < 0) continue; let n = 0; for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { const U = u + p, V = v + q; if (U >= 0 && V >= 0 && U < w.nx && V < w.nz && L[V * w.nx + U] > 1.6 && L[V * w.nx + U] > L[k] - 2.5) n++; } if (n < 10) T[k] = -99; }
  return (x, z) => { const u = Math.floor((x - w.x) / w.c), v = Math.floor((z - w.z) / w.c); if (u < 1 || v < 1 || u >= w.nx - 1 || v >= w.nz - 1 || sq.map.free(x, z)) return -99; let t = -99; for (const d of [0, 1, -1, w.nx, -w.nx]) t = Math.max(t, T[v * w.nx + u + d]); return t; };
}
export async function village(o) {
  const lite = !!o.light, gl = window.TPGL.renderer('square' + (lite ? 0 : 1), canvas => new THREE.WebGLRenderer({ canvas, antialias: !lite, powerPreference: 'high-performance' })), cv = gl.domElement; gl.outputColorSpace = THREE.SRGBColorSpace; gl.toneMapping = THREE.NoToneMapping; gl.setClearColor('#9fd3f3'); cv.className = 'sq-canvas'; cv.setAttribute('aria-hidden', 'true'); o.box.prepend(cv);
  const S = new THREE.Scene(), flat = new THREE.PerspectiveCamera(44, 1, .1, 200), cam = new THREE.PerspectiveCamera(44, 1, .15, 700), P = planet({ R: 400, places: PLACES }); P.here(HERE);
  const sq = await makeSquare({ planet: P, place: HERE, light: lite, gl: lite ? null : gl }), map = sq.map, land = openLand(P, HERE, { light: lite }); if (o.gone && o.gone()) { sq.dispose(); land.end(); window.TPGL.free(gl); return null; } S.add(sq.group, land.group); sq.haze(110, 760, .5); S.matrixWorldAutoUpdate = false; /* picture() brings the places of all things up to date once, for the shadows and the picture together */ const shade = sq.shade;
  const amb = new THREE.HemisphereLight(DAY.sky, DAY.ground, DAY.amb), sun = new THREE.DirectionalLight(DAY.sun, DAY.sunK); S.add(amb, sun, sun.target); let day = 1, low = lite, tall = roofs(sq);
  const mark = new THREE.Mesh(new THREE.RingGeometry(.30, .42, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); mark.renderOrder = 2; S.add(mark); let markAt = null, markT = 9;
  const doors = sq.file.doors.map(([id, x, z, q, top]) => ({ id, x, z, q, top, front: [x + Math.sin(q) * 1.5, z + Math.cos(q) * 1.5] })), shops = sq.shops.map(([id, x, z, q]) => ({ id, x, z, q, front: [x + Math.sin(q) * (id === 'ride' ? 3.4 : 2.1), z + Math.cos(q) * (id === 'ride' ? 3.4 : 2.1)] }));
  const near = (x, z) => { if (map.free(x, z)) return [x, z]; for (let r = .5; r < 9; r += .5) for (let i = 0, n = Math.ceil(r * 8); i < n; i++) { const a = i / n * Math.PI * 2, p = x + Math.cos(a) * r, q = z + Math.sin(a) * r; if (map.free(p, q)) return [p, q]; } return null; };
  const passes = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(l / .25); if (l > 26) return false; for (let i = 0; i <= n; i++) if (!map.free(x0 + (x1 - x0) * i / (n || 1), z0 + (z1 - z0) * i / (n || 1))) return false; return true; };
  const ways = { near, passes, route: (x0, z0, x1, z1) => { const L = map.way(x0, z0, x1, z1); return L ? L.slice(1) : []; } }, floor = { clear: map.free, y: map.height, floor: true, shut: () => false };
  /* ── the camera ── behind whoever is me and a little above; a finger turns it, walking brings it round slowly by itself, houses push it closer */
  const K = { yaw: 0, pitch: .3, k: 1, to: { yaw: 0, pitch: .3, k: 1 }, at: new THREE.Vector3(), y: 0, up: 0, d: 6, held: 0, first: true, shot: null, eyes: false, z: 1, tz: 1, pull: 0 };
  const eye = new THREE.Vector3(), at = new THREE.Vector3(); K.aim = new THREE.Vector3();
  function camera(C, me, dt, G) {
    /* somebody else holds the camera for a while (fishing, a boat): K.view answers { eye, at }, and it glides there and back */
    if (K.view) { const e = K.view(C, me, dt, K); if (e) { K.in = Math.min(1, (K.in || 0) + dt / (o.calm ? .01 : .9)); const k = K.in * K.in * (3 - 2 * K.in); eye.lerpVectors(K.from || (K.from = eye.clone()), v.set(...e.eye), k); K.at.lerpVectors(K.was || (K.was = K.at.clone()), v.set(...e.at), k); K.aim.copy(K.at); me.w.root.visible = me.spot.visible = true; C.position.copy(eye); C.up.set(0, 1, 0); C.lookAt(K.at); C.updateMatrixWorld(); G.look.yaw = K.yaw; return; } } if (K.in) { K.in = 0; K.from = K.was = null; K.left = { eye: eye.clone(), at: K.at.clone(), t: 0 }; K.first = true; }
    const T = K.to, h = K.first || o.calm ? 1 : 1 - Math.exp(-dt * 10), f = K.first ? 1 : 1 - Math.exp(-dt * 7); K.held += dt; K.first = false;
    if (K.held > 1.6 && me.going && !K.shot) { const back = me.q + Math.PI, a = turnTo(T.yaw, back), v = Math.min(1, Math.hypot(me.vx, me.vz) / 2.2); if (Math.abs(a) < 2.5) T.yaw += a * (1 - Math.exp(-dt * .9 * v)); }
    K.yaw += turnTo(K.yaw, T.yaw) * h; K.pitch += (T.pitch - K.pitch) * h; K.k += (T.k - K.k) * h; const wide = C.aspect < 1 ? 1.62 : 1.08;
    const own = K.eyes && !K.shot; at.set(me.x + me.ax, me.y + (own ? me.tall : 1.32), me.z + me.az); if (me.act && me.act.high) at.y += me.act.high * .3; const two = K.mid ? K.mid() : null; if (two && Math.hypot(two[0] - at.x, two[1] - at.z) < 2.8) { at.x = (at.x + two[0]) / 2; at.z = (at.z + two[1]) / 2; } /* a photo or a high five for two: the middle between them */ K.at.lerp(at, f === 1 || K.at.distanceTo(at) > 6 ? 1 : f); const n = Math.sin(K.yaw), c = Math.cos(K.yaw), want = own ? 0 : 6.1 * K.k * wide;
    /* a house in the way: the eye comes closer, and where that would be too close it goes up and looks over it */
    const free = e => { if (own) return 0; const cp = Math.cos(e), sp = Math.sin(e); for (let r = .8; r < want + .5; r += .25) if (tall(K.at.x + n * cp * r, K.at.z + c * cp * r) > K.at.y + sp * r - .1) return Math.max(1.9, r - .7); return want; };
    let d = free(K.pitch + K.up), up = 0; if (!own && free(K.pitch) < Math.min(want, 3.6)) { let best = free(K.pitch) + .4; for (const u of [.3, .6, .9]) { const f = K.pitch + u < 1.25 ? free(K.pitch + u) : 0; if (f > best + .5) { best = f; up = u; if (f >= want) break; } } } K.up += (up - K.up) * (1 - Math.exp(-dt * 4)); const cp = Math.cos(K.pitch + K.up), sp = Math.sin(K.pitch + K.up);
    K.d += (d - K.d) * (d < K.d ? 1 - Math.exp(-dt * 16) : 1 - Math.exp(-dt * 3)); eye.set(K.at.x + n * cp * K.d, K.at.y + sp * K.d, K.at.z + c * cp * K.d); const g = map.free(eye.x, eye.z) ? map.height(eye.x, eye.z) : me.y - 1; K.y += (Math.max(0, g + .7 - eye.y) - K.y) * (1 - Math.exp(-dt * 8)); eye.y += K.y; G.look.yaw = K.yaw;
    if (K.still) { eye.set(...K.still[0]); K.at.set(...K.still[1]); } // for the page's still pictures (assets/square)
    /* through the character's own eyes (Change view): nothing of oneself is in the picture */
    me.w.root.visible = me.spot.visible = K.d > 1.15; if (K.d < 1.15) { K.at.lerp(at, .6); eye.set(K.at.x + n * cp * K.d, K.at.y + sp * K.d, K.at.z + c * cp * K.d); K.aim.set(eye.x - n * cp * 4, eye.y - sp * 4, eye.z - c * cp * 4); } else K.aim.copy(K.at);
    if (K.left) { /* and glides back to behind me */ const e = K.left, k = o.calm ? 1 : Math.min(1, (e.t += dt) / 1.1), u = k * k * (3 - 2 * k); eye.lerpVectors(e.eye, eye.clone(), u); K.aim.lerpVectors(e.at, K.aim.clone(), u); if (k >= 1) K.left = null; }
    C.position.copy(eye); C.up.set(0, 1, 0); C.lookAt(K.aim); C.updateMatrixWorld();
  }
  const G = company({ S, C: flat, floor, ways, soft: true, round: true, camera, speed: 1.6, lite, calm: o.calm, clock: o.clock, said: o.said, stepped: o.steps ? (mine, v) => o.steps(mine, v) : null, rest: p => { const m = G && G.me; return !!m && (Math.hypot(p.x - m.x, p.z - m.z) > (low ? 16 : 30)) && (seen + p.id.length) % 4 !== 0; } });
  let seen = 0, aid = null /* the helpers (helper3d.js), led here and drawn with everybody */; const first = [] /* what has to move before the people do: things for two */, also = [] /* what is drawn along with the people: fishing, boats */, WATER = sq.map.w.water ?? -6.3, blind_ = dazzle({ water: (x, z) => sq.map.kind(x, z) === 'water', tall }); S.add(blind_.sprite);
  /* the farther away, the softer (the owner, 28 Dec 2026, about the world): only on High graphics; everybody else has the haze alone. All one meets people at
     is sharp, and from high up, where the view is what one came for, sharpness reaches farther */
  const glass = lens(gl), SHARP = 20; let fine = false;
  /* onto the ball for the picture, and flat again before the next step */
  /* V.shadow(root, { foot: [wide, long], high, ground(x, z) }): whatever else moves here (a car, a boat, a merchant that isn't one of the company) says so once and has a
     shadow on every device; it goes by itself when the thing leaves the scene. People need nothing, they have theirs */
  const things = new Map(), shadow = (root, k = {}) => { if (things.has(root)) return; const p = { w: { root }, x: 0, z: 0, ax: 0, az: 0, over: 0, turn: 0, foot: k.foot, high: k.high, ground: k.ground, spot: new THREE.Mesh(undefined, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })) }; p.spot.renderOrder = 1; S.add(p.spot); things.set(root, p); if (shade) shade.add(root, k); };
  /* whoever sits in a boat throws their shadow on the water, not on the bed a metre below, and the boat's spot does for them too */
  const sea = () => sq.map.w.water ?? -6.3, afloat = p => !!p.riding && map.kind(p.x, p.z) === 'water';
  const shadows_ = () => { for (const [r, p] of things) { if (!r.parent) { p.spot.removeFromParent(); if (p.spot.userData.long) { p.spot.userData.long.removeFromParent(); p.spot.userData.long.material.dispose(); } p.spot.material.dispose(); things.delete(r); if (shade) shade.drop(r); continue; } v.setFromMatrixPosition(r.matrixWorld); if (v.lengthSq() < 1) continue; const a = P.back(HERE, v); [p.x, , p.z] = a; p.over = a[1] - (p.ground || map.height)(p.x, p.z); const e = r.matrixWorld.elements; p.turn = Math.atan2(e[8], e[10]); }
    for (const L of [G.people.values(), things.values()]) for (const p of L) if (p) { FLAT.off = !!shade && !!(shade.all.get(p.w.root) || {}).in; FLAT.day = day; FLAT.map = p.ground ? { height: p.ground } : map; if (p.riding && afloat(p)) { p.spot.visible = false; if (p.spot.userData.long) p.spot.userData.long.visible = false; continue; } dab(p, FLAT); if (p.spot.userData.long && !p.spot.visible) p.spot.userData.long.visible = false; } };
  const FLAT = { map, put: (m, x, y, z, q, n) => P.put(m, HERE, x, y, z, q, n), off: false, day: 1, sun: DAY.at, moon: NIGHT.at, tall: (x, z) => tall(x, z) };
  const v = new THREE.Vector3(), q0 = new THREE.Quaternion(), lift = () => { for (const p of G.people.values()) if (p) { const r = p.w.root; p.over = r.position.y - map.height(p.x + p.ax, p.z + p.az); P.put(r, HERE, r.position.x, r.position.y, r.position.z, p.q); } }, lower = () => { for (const p of G.people.values()) if (p) { p.w.root.rotation.set(0, p.q, 0); p.spot.rotation.set(0, 0, 0); p.set(); } };
  function light(dt) { const N = NIGHT, D = DAY; amb.color.set(N.sky).lerp(v3(D.sky), day); amb.groundColor.set(N.ground).lerp(v3(D.ground), day); amb.intensity = N.amb + (D.amb - N.amb) * day; sun.color.set(N.sun).lerp(v3(D.sun), day); sun.intensity = N.sunK + (D.sunK - N.sunK) * day; const me = G.me; v.set(...(day > .5 ? D.at : N.at)).applyQuaternion(me ? P.turn(HERE, me.x, me.z, 0, q0) : q0.identity()); sun.position.copy(v); }
  const c3 = new THREE.Color(), v3 = c => c3.set(c);
  let w = 0, h = 0, pr = 0; const size = () => { const a = o.box.clientWidth, b = o.box.clientHeight, r = Math.min(window.devicePixelRatio || 1, lite ? 1.1 : 1.75) * window.TPGL.dots(); if (a === w && b === h && r === pr || !a || !b) return; w = a; h = b; pr = r; gl.setPixelRatio(r); gl.setSize(a, b, false); flat.aspect = cam.aspect = a / b; flat.fov = cam.fov = a < b ? 52 : 44; flat.updateProjectionMatrix(); cam.updateProjectionMatrix(); };
  let t = 0, last = 0, raf = 0, on = false, dead = false, inHouse = '', quiet = 0; const up = new THREE.Quaternion();
  function picture(dt, blind) {
    size(); seen++; t += dt; if (K.z !== K.tz || K.zw !== w + h) { K.zw = w + h; K.z = Math.abs(K.z - K.tz) < .004 || o.calm ? K.tz : K.z + (K.tz - K.z) * (1 - Math.exp(-dt * 9)); const f = w < h ? 52 : 44; flat.fov = cam.fov = K.z === 1 ? f : 2 * Math.atan(Math.tan(f / 114.592) / K.z) * 57.2958; flat.updateProjectionMatrix(); cam.updateProjectionMatrix(); } lower(); for (const f of first) f(dt); if (aid) aid.step(dt); G.step(dt); if (aid) aid.draw(dt); const me = G.me; lift(); P.look(cam, HERE, eye.toArray(), K.aim.toArray()); light(dt); for (const f of also) f(dt);
    const rich = !lite && window.TPGL.eased() < 4 && o.rich !== false ? 1 : 0; sq.update(t, { day, cam: cam.position, vh: h * pr * K.z, fine: rich, eye: eye.toArray(), at: me ? [me.x, me.z] : null, up: P.turn(HERE, eye.x, eye.z, 0, up), dip: P.dip(eye.y + 5) }); sq.cull(cam);
    blind_.step(dt, { eye: eye.toArray(), sun: sq.u.uSu.value, level: WATER, k: rich * day, put: (m, x, y, z) => P.show(HERE, x, y, z, m.position) });
    markT += dt; mark.visible = markT < 1.2 && !!markAt; if (mark.visible) { P.put(mark, HERE, markAt[0], map.height(...markAt) + .05, markAt[1]); const k = 1 + .5 * Math.exp(-markT * 7); mark.scale.setScalar(k); mark.material.opacity = Math.max(0, .85 * (1 - markT / 1.2)); }
    /* everybody and everything that moves has a shadow: here, for all of them (world-shadow.js) */
    if (shade) for (const p of G.people.values()) if (p) { const e = shade.has(p.w.root) ? shade.all.get(p.w.root) : shade.add(p.w.root); e.ground = afloat(p) ? sea : map.height; } S.updateMatrixWorld(); if (shade) { if (seen % 30 === 0) for (const r of shade.all.keys()) if (!r.parent) shade.drop(r); const a = K.aim.x - eye.x, b = K.aim.z - eye.z, l = Math.hypot(a, b) || 1; shade.draw(dt, { x: K.at.x + a / l * 4.5, z: K.at.z + b / l * 4.5, day, on: rich, many: window.TPGL.eased() < 1 ? 16 : 10, me: me && me.w.root }); }
    shadows_();
    if (!blind) glass.draw(S, cam, fine && K.z < 1.05 ? { from: .5, to: SHARP + Math.max(0, eye.y - 2) * .8, open: .13 } : null); if (o.drawn) o.drawn(dt);
    if (me) { let best = '', d = 2.5; for (const x of [...doors, ...shops]) { const r = Math.hypot(x.front[0] - me.x, x.front[1] - me.z); if (r < d - (x.id === inHouse ? -.5 : 0)) { d = r; best = x.id; } } if (best !== inHouse) { inHouse = best; if (o.door) o.door(best); } }
  }
  const loop = n => { if (dead) return; raf = requestAnimationFrame(loop); if (!on || document.hidden) { last = n; return; } const awake = G.me && (G.me.going || G.me.act) || n - quiet < 9000; if (n - last < (awake ? 14 : 30)) return; if (!window.TPGL.awake(gl, awake ? 17 : 33)) return; const dt = Math.min(.06, (n - last) / 1000 || .016); last = n; picture(dt); };
  /* ── a tap ── somebody, a house, a stall, or the ground */
  const ray = new THREE.Raycaster(), mid = new THREE.Vector3(), hits = (x, y, z, r) => { P.show(HERE, x, y, z, mid); const l = mid.sub(ray.ray.origin).dot(ray.ray.direction); return l > 0 && ray.ray.distanceToPoint(P.show(HERE, x, y, z, mid)) < r ? l : 0; };
  function pick(x, y) {
    ray.setFromCamera(new THREE.Vector2(x, y), cam); let best = null, d = 1e9; for (const p of G.people.values()) if (p && p !== G.me) { const l = hits(p.x + p.ax, p.y + p.tall * .55, p.z + p.az, .62); if (l && l < d) { d = l; best = { id: p.id }; } } if (best) return best;
    let g = null, gl_ = 1e9; for (let l = .5; l < 150; l += l < 20 ? .2 : .6) { mid.copy(ray.ray.origin).addScaledVector(ray.ray.direction, l); const [a, b, c] = P.back(HERE, mid), k = map.free(a, c), top = k ? map.height(a, c) : -99; if (k && b <= top + .05) { g = [a, c]; gl_ = l; break; } if (!k && tall(a, c) > b) { gl_ = l; g = [a, c]; break; } if (b < -9) break; }
    for (const s of doors) { const l = hits(s.x - Math.sin(s.q) * 1.6, map.height(...s.front) + 2.3, s.z - Math.cos(s.q) * 1.6, 3.1); if (l && l < d && l < gl_ + 5) { d = l; best = { house: s.id }; } } for (const s of shops) { const l = hits(s.x, map.height(...s.front) + 1.5, s.z, 1.9); if (l && l < d && l < gl_ + 3) { d = l; best = { shop: s.id }; } }
    return best || (g ? { x: g[0], z: g[1] } : null);
  }
  const walk = (x, z, q) => { const go = G.to(x, z, q); if (go !== false) { const m = G.me && G.me.way; markAt = m && m.k === 'p' ? m.pts[m.pts.length - 1] : null; markT = 0; } quiet = performance.now(); return go; };
  /* ── the hand ── */
  const F = new Map(); let pinch = 0, moved = 0, downAt = 0; const el = o.hand || cv, spot = e => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; };
  const down = e => { if (e.button > 0) return; F.set(e.pointerId, [e.clientX, e.clientY]); try { el.setPointerCapture(e.pointerId); } catch (x) {} if (F.size === 1) { moved = 0; downAt = e.timeStamp; } else moved = 99; pinch = 0; quiet = performance.now(); };
  const move = e => { const a = F.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; quiet = performance.now(); if (F.size > 1) { F.set(e.pointerId, [e.clientX, e.clientY]); const [p, q] = [...F.values()], l = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch) zoom(pinch / Math.max(1, l)); pinch = l; return; } moved += Math.hypot(dx, dy); F.set(e.pointerId, [e.clientX, e.clientY]); if (moved > 7) turn(-dx * .0052, dy * .0042); };
  const lift_ = e => { if (!F.delete(e.pointerId)) return; pinch = 0; if (e.type === 'pointerup' && moved <= 7 && e.timeStamp - downAt < 600 && on) { const p = pick(...spot(e)); if (o.tap) o.tap(p); } };
  const wheel = e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -60, 60) * .0035)); quiet = performance.now(); };
  const turn = (a, b) => { K.to.yaw += a / K.z; K.to.pitch = clamp(K.to.pitch + b / K.z, K.eyes ? -.75 : -.02, K.eyes ? .85 : 1.05); K.held = 0; };
  /* pinching or the wheel: nearer and farther; all the way in one looks through one's own eyes, and out again one stands behind oneself. With the telescope up it draws things nearer */
  const zoom = k => { if (K.tele) return spy(K.tz / k); if (K.eyes) { K.pull = Math.max(0, K.pull + Math.log(k)); if (K.pull > .3) { eyes(false); K.to.k = .62; } return; } const n = K.to.k * k; K.to.k = clamp(n, .5, 2.1); K.pull = n < .5 ? K.pull + Math.log(n / .5) : 0; if (K.pull < -.3 && !K.view && !K.shot) eyes(true); };
  const eyes = v => { K.eyes = !!v; K.pull = 0; K.to.pitch = v ? .02 : .3; K.held = 0; quiet = performance.now(); if (o.eyes) o.eyes(K.eyes); return K.eyes; };
  /* the telescope: 0 puts it down, else how many times nearer */
  let was = null; const spy = z => { if (!z) { if (!K.tele) return 1; K.tele = false; K.tz = 1; eyes(was); return 1; } if (!K.tele) { was = K.eyes; K.tele = true; eyes(true); } K.tz = clamp(z, 1, 12); quiet = performance.now(); if (o.spied) o.spied(K.tz); return K.tz; };
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', lift_); el.addEventListener('pointercancel', lift_); el.addEventListener('wheel', wheel, { passive: false });
  const grade = () => { const e = window.TPGL.eased(); low = lite || e >= 2; sq.light = low; fine = !lite && e < 1 && o.blur !== false; }; document.addEventListener('tp-gfx', grade); grade();
  await window.TPGL.ready(gl, S, cam, S, 5000, () => dead).catch(() => {}); raf = requestAnimationFrame(loop);
  const api = { light: lite, gl, also, first, S, cam,
    /* the character's own eyes, or from behind */
    view: v => K.tele ? K.eyes : eyes(v), get eyes() { return K.eyes; }, spy, get spying() { return K.tele ? K.tz : 0; },
    /* what somebody builds into the place later on (two3d.js) */ sq, rebuilt() { tall = roofs(sq); },
    /* what a helper has to know of the place (helper3d.js) */
    set aid(h) { aid = h; }, get aid() { return aid; }, ground: { near, passes, tall: (x, z) => tall(x, z), eye: () => eye.toArray(), aim: () => K.aim.toArray(), put: (m, x, y, z, q, lean) => P.put(m, HERE, x, y, z, q, lean), show: (x, y, z, v) => P.show(HERE, x, y, z, v), flat },
    /* is there room behind somebody who looks that way, for the eye to stand where it usually does? */
    roomy(x, z, q) { const h = map.height(x, z) + 1.32, n = Math.sin(q + Math.PI), c = Math.cos(q + Math.PI); for (let r = .8; r < 10.5; r += .25) for (const s of [-.5, 0, .5]) if (tall(x + n * r + c * s, z + c * r - n * s) > h + r * .29 - .1) return false; return true; },
    G, map, P, shade, shadow, bare: () => { const R = new Set(things.keys()); for (const p of G.people.values()) if (p) R.add(p.w.root); return bare(S, n => R.has(n) && (!shade || shade.has(n))); }, doors, shops, canvas: cv, benches: (sq.file.benches || []).map(([x, z, q], i) => ({ id: 'bench' + i, q, at: [x + Math.sin(q) * .17, z + Math.cos(q) * .17], front: [x + Math.sin(q) * 1.6, z + Math.cos(q) * 1.6], h: 49 })), glow: sq.file.glow, pick, walk, turn, zoom, look: K, inside: () => inHouse,
    toDoor(id) { const s = doors.concat(shops).find(x => x.id === id); return s ? walk(...s.front, s.q + Math.PI) : false; },
    stick(a, b, run) { quiet = performance.now(); G.push(a, b, run); }, day(k) { day = clamp(k, 0, 1); }, get time() { return day; },
    more: () => sq.more(2).then(() => { tall = roofs(sq); }), go() { on = true; quiet = performance.now(); }, stop() { on = false; }, step: picture,
    /* names stand over the heads as they are seen on the ball, clear of a hat or a flower, and higher the more one looks down: then the back of a head stands above its front */
    heads(W, H) { const L = [], up = .04 + .3 * Math.max(0, Math.sin(K.pitch + K.up)); for (const p of G.people.values()) if (p) { P.show(HERE, p.x + p.ax, p.y + topOf(p.w) + up + (p.act && p.act.high ? p.act.high : 0), p.z + p.az, v); const far = v.distanceTo(cam.position); v.project(cam); L.push({ id: p.id, x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, away: v.z > 1 || Math.abs(v.x) > 1.2, far }); } return L.sort((a, b) => b.far - a.far); },
    /* signs of the houses: where they stand in the window, for the words over them */
    signs(W, H) { return doors.map(s => { P.show(HERE, s.x, map.height(...s.front) + s.top + .4, s.z, v); const far = v.distanceTo(cam.position); v.project(cam); return { id: s.id, x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, away: v.z > 1 || Math.abs(v.x) > 1.05 || v.y > 1.1, far }; }); },
    photo() { picture(0); const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); return c; },
    end() { dead = true; cancelAnimationFrame(raf); if (aid) aid.end(); document.removeEventListener('tp-gfx', grade); for (const [k, f] of [['pointerdown', down], ['pointermove', move], ['pointerup', lift_], ['pointercancel', lift_], ['wheel', wheel]]) el.removeEventListener(k, f); G.end(); glass.dispose(); sq.dispose(); land.end(); mark.geometry.dispose(); mark.material.dispose(); window.TPGL.free(gl); }
  };
  return api;
}
