/* race-life.js: what lives beside and above a race track (race-road.js).
   The owner, 25 Dec 2026: "in the maps it must be immersive … things flying in
   the air, animals and people being around, birds flying".
   Everything is a function of the room's clock, so every screen shows the same.
     beings   people and animals at the roadside: one drawing per kind for the
              whole road, however many stand there (track.kinds, and the folk)
     flyers   birds, an airship: they cross the picture (track.flyers)
     air      petals, seeds, dust: a box of them that goes along with the
              picture, thin enough that no car is ever hidden (track.air) */
import { THREE, P, merge, paint, glow, crowd, rnd, TAU, HP, clamp } from './podium3d-kit.js?v=2';

/* the townsfolk of the winner podium's stands: fox, rabbit, badger, mouse, frog, hedgehog */
let town = null; const folk = i => { town = town || crowd(Array.from({ length: 12 }, () => [0, 0, 0, 0])); return town.children[i * 2].geometry.clone(); };
const FOLK = {}; for (let i = 0; i < 6; i++) FOLK['folk' + i] = { make: () => folk(i), move: 'cheer' };
export const FOLKS = Object.keys(FOLK);
/* a bird seen from above and beside: a body and two wings; flapping turns the wings over (scale y) */
export function bird(body, wing, tail = body, span = 1) {
  const L = []; P(L, new THREE.SphereGeometry(0.16, 8, 6), body, [0, 0, 0], undefined, [2.1, 0.85, 0.85]); P(L, new THREE.ConeGeometry(0.07, 0.16, 6), '#3a3a3a', [0.4, 0, 0], [0, 0, -HP]); P(L, new THREE.ConeGeometry(0.14, 0.34, 5), tail, [-0.42, 0, 0], [0, 0, -HP], [1, 1, 0.4]);
  for (const k of [1, -1]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0.2, 0, 0.08 * k, -0.2, 0, 0.08 * k, 0.02, 0.3, 0.55 * k * span, 0.02, 0.3, 0.55 * k * span, -0.2, 0, 0.08 * k, -0.16, 0.26, 0.6 * k * span, 0.02, 0.3, 0.55 * k * span, -0.16, 0.26, 0.6 * k * span, -0.14, 0.42, 1.0 * k * span], 3)); g.computeVertexNormals(); L.push({ g, col: wing }); }
  return merge(L);
}
/* wings that beat from the shoulder, the tips following a little later, and now and then held still for a glide: for a bird with
   its wings spread along z (the dove of assets/worlds/kit.bin). t: the clock, one for the whole flock */
export function plumage() { const m = paint({ side: THREE.DoubleSide }), t = { value: 0 }; m.emissive = new THREE.Color('#8e979f');
  m.onBeforeCompile = s => { s.uniforms.uT = t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
    { float id = float(gl_InstanceID), side = sign(position.z), a = max(0.0, abs(position.z) - 0.09); if (a > 0.0) { float beat = smoothstep(-0.55, 0.1, sin(uT * 0.75 + id * 1.9)), w = uT * 11.0 + id * 2.3, u = mix(0.16, 0.18 + 0.8 * sin(w), beat), v = mix(0.1, 0.15 + 1.0 * sin(w - 0.9), beat), i = min(a, 0.42), o = a - i; transformed.z = side * (0.09 + i * cos(u) + o * cos(v)); transformed.y += i * sin(u) + o * sin(v); } }`); };
  m.customProgramCacheKey = () => 'plumage'; m.userData.t = t; return m; }
/* birds that go round a place in the world, each on its own ring: over(i) gives [x, y, z, radius] */
export function circling(make, n, over, size = 1) { const m = new THREE.InstancedMesh(make(), plumage(), n), d = new THREE.Object3D(); m.frustumCulled = false; d.rotation.order = 'YXZ';
  m.userData.tick = t => { m.material.userData.t.value = t; for (let i = 0; i < n; i++) { const [x, y, z, r] = over(i), a = t * (5.5 + rnd(i)) / r + Math.floor(i / 3) * 2.1 + (i % 3) * 0.13 * 24 / r; d.position.set(x + Math.cos(a) * r, y + Math.sin(t * 0.5 + i) * 0.7, z + Math.sin(a) * r); d.rotation.set(-0.28, -a - HP, 0); d.scale.setScalar(size * (0.9 + rnd(i + 4) * 0.2)); d.updateMatrix(); m.setMatrixAt(i, d.matrix); } m.instanceMatrix.needsUpdate = true; };
  m.userData.tick(0); return m; }
export function makeLife(o) {
  const { track, group, lite } = o, kinds = { ...FOLK, ...(track.kinds || {}) }, skin = paint({ side: THREE.DoubleSide }), lamp = glow({ side: THREE.DoubleSide }), pools = new Map(), here = new Map(), cap = o.crowd || (lite ? 14 : 26);   // crowd: the whole map is in the picture at once (race-fly.js)
  const d = new THREE.Object3D(), q = new THREE.Quaternion(), e = new THREE.Euler(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
  function pool(kind) { let p = pools.get(kind); if (!p) { const m = new THREE.InstancedMesh(kinds[kind].make(), kinds[kind].glow ? lamp : skin, cap); m.frustumCulled = false; m.count = 0; group.add(m); p = { m, list: [], move: kinds[kind].move || 'stand' }; pools.set(kind, p); } return p; }
  function sort() { for (const p of pools.values()) p.list = []; for (const l of here.values()) for (const b of l) { const p = pool(b.kind); if (p.list.length < cap) p.list.push(b); } for (const p of pools.values()) p.m.count = p.list.length; }
  /* where each stands is worked out once, when its piece of road is built */
  function add(k, kind, pos, quat, size) { if (!here.has(k)) here.set(k, []); here.get(k).push({ kind, pos: pos.clone(), quat: quat.clone(), size, r: rnd(pos.x * 3.1 + pos.z * 1.7) }); }
  const flyers = (track.flyers || []).map((f, i) => { const n = lite ? Math.ceil(f.n / 2) : f.n, m = new THREE.InstancedMesh(f.make(), f.wings ? plumage() : f.glow ? lamp : skin, n); m.frustumCulled = false; group.add(m); return { ...f, n, m, i }; });
  const A = track.air && { ...track.air, n: lite ? Math.round(track.air.n * 0.55) : track.air.n }; let air = null;
  if (A) { air = new THREE.InstancedMesh(A.make ? A.make() : new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, transparent: true, opacity: A.opacity || 0.92, depthWrite: false, fog: false }), A.n); air.frustumCulled = false; air.renderOrder = 4; const c = new THREE.Color(); for (let i = 0; i < A.n; i++) air.setColorAt(i, c.set(A.colors[i % A.colors.length])); group.add(air); }
  const mod = (x, n) => ((x % n) + n) % n;
  function tick(t, s, V) {   // s: { joy, calm }, V: the camera's view (look, X, F, pos, d, wide)
    for (const p of pools.values()) { p.list.forEach((b, i) => { const r = b.r; d.position.copy(b.pos); d.quaternion.copy(b.quat); let z = b.size, sy = 1;
      if (p.move === 'cheer') { const a = Math.abs(Math.sin(t * (4.2 + r * 1.6) + r * 9)); d.position.y += a * (0.05 + 0.3 * s.joy * (0.5 + r)); d.quaternion.multiply(q.setFromEuler(e.set(0, Math.sin(t * 2 + r * 20) * 0.15, Math.sin(t * (3 + r) + r * 30) * (0.05 + 0.09 * s.joy)))); sy = 1 - 0.06 * s.joy * (1 - a); }
      else if (p.move === 'graze') { const k = Math.max(0, Math.sin(t * 0.7 + r * 30)); d.quaternion.multiply(q.setFromEuler(e.set(0, Math.sin(t * 0.3 + r * 20) * 0.5, -0.12 * k * k))); }
      else if (p.move === 'hop') { const u = mod(t * 0.5 + r * 7, 5), on = u < 3; if (on) { const h = Math.abs(Math.sin(u * Math.PI * 1.5)); d.position.addScaledVector(v.set(1, 0, 0).applyQuaternion(d.quaternion), u * 2.4 - 3.6); d.position.y += h * 0.9 * b.size; d.quaternion.multiply(q.setFromEuler(e.set(0, 0, 0.25 - h * 0.4))); } else d.position.addScaledVector(v.set(1, 0, 0).applyQuaternion(d.quaternion), (u - 3) / 2 * -7.2 + 3.6); if (!on) z = b.size * Math.max(0.001, 1 - Math.sin((u - 3) / 2 * Math.PI) * 1.4); }
      else if (p.move === 'sway') d.quaternion.multiply(q.setFromEuler(e.set(Math.sin(t * 1.3 + r * 9) * 0.05, 0, Math.sin(t * 1.7 + r * 20) * 0.07)));
      else if (p.move === 'wave') { sy = 1; d.quaternion.multiply(q.setFromEuler(e.set(0, Math.sin(t * 3 + r * 9) * 0.35, 0))); }
      else if (p.move === 'spin') d.quaternion.multiply(q.setFromEuler(e.set(0, 0, t * 0.8 + r * 6)));
      else if (p.move === 'bob') { d.position.y += Math.sin(t * 1.4 + r * 9) * 0.14; d.quaternion.multiply(q.setFromEuler(e.set(Math.sin(t * 1.1 + r * 5) * 0.09, 0, Math.sin(t * 1.3 + r * 7) * 0.07))); }
      d.scale.set(z, z * sy, z); d.updateMatrix(); p.m.setMatrixAt(i, d.matrix); }); p.m.instanceMatrix.needsUpdate = true; }
    if (!V) return;
    for (const f of flyers) { if (f.wings) f.m.material.userData.t.value = t; for (let i = 0; i < f.n; i++) { const r = rnd(i + f.i * 17), r2 = rnd(i * 3 + 5 + f.i), W = V.wide * 1.7 + 30, dir = f.back ? -1 : 1, flock = f.flock ? Math.floor(i / f.flock) : i, fr = rnd(flock + f.i * 9), x = mod(t * f.speed * (0.9 + fr * 0.25) + fr * W * 3 + (f.flock ? (i % f.flock) * (f.loose ? 2.3 + r * 1.6 : 1.7) : 0), W) - W / 2;
      const y = f.y + (f.flock ? fr * 2 + (f.loose ? r2 * 1.8 : 0) : r * 2) + (f.level ? 0 : Math.sin(t * 0.8 + r * 9) * 0.5), z = f.z + (f.flock ? (fr - 0.5) * 6 + ((i % f.flock) % 2 ? 1 : -1) * (i % f.flock) * 0.9 : (r2 - 0.5) * 9);
      d.position.copy(V.look).addScaledVector(V.X, x * dir).addScaledVector(V.F, -z); d.position.y += y; d.rotation.set(0, Math.atan2(-V.X.z, V.X.x) + (dir < 0 ? Math.PI : 0), 0); const z0 = f.size * (0.85 + r * 0.3), flap = f.flap ? Math.sin(t * f.flap + r * 20) * 0.9 + 0.25 : 1; d.scale.set(z0, z0 * flap, z0); d.updateMatrix(); f.m.setMatrixAt(i, d.matrix); } f.m.instanceMatrix.needsUpdate = true; }
    if (air) { const bx = V.wide * 1.25, by = 13, bz = Math.min(46, V.d * 0.95), w = t + 1.7 * Math.sin(t * 0.41) + 0.8 * Math.sin(t * 0.93), c = v.copy(V.look).addScaledVector(V.F, bz * 0.36), show = Math.round(A.n * (1 - 0.75 * s.calm)), cx = c.dot(V.X), cz = c.dot(V.F), yaw = Math.atan2(-V.X.z, V.X.x);
      for (let i = 0; i < A.n; i++) { const r = rnd(i), r2 = rnd(i + 300), r3 = rnd(i + 600), x = mod(r * bx + w * A.wind[0] * (0.7 + r2 * 0.6) - cx, bx) - bx / 2, y = by - mod(r2 * by + t * A.wind[1] * (0.7 + r3 * 0.6), by), z = mod(r3 * bz + Math.sin(t * 0.5 + r * 9) * 1.2 - cz, bz) - bz / 2;
        d.position.copy(c).addScaledVector(V.X, x).addScaledVector(V.F, z); d.position.y = V.look.y - 1.5 + y; d.rotation.set(t * (1.1 + r) + r * 9, yaw + t * (0.7 + r2) + r3 * 9, t * 0.6 + r2 * 9); d.scale.setScalar(i < show ? A.size * (0.7 + r * 0.7) * clamp((V.d - z - bz * 0.36) / 12, 0.25, 1) : 0.0001); d.updateMatrix(); air.setMatrixAt(i, d.matrix); } air.instanceMatrix.needsUpdate = true; }
  }
  return { add, sort, tick, gone(k) { here.delete(k); }, dispose() { for (const p of pools.values()) { p.m.geometry.dispose(); p.m.dispose(); } for (const f of flyers) { f.m.geometry.dispose(); if (f.wings) f.m.material.dispose(); f.m.dispose(); } if (air) { air.geometry.dispose(); air.material.dispose(); air.dispose(); } skin.dispose(); lamp.dispose(); } };
}
export { P, merge, TAU };
