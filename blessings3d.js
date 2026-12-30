/* blessings3d.js: the twelve blessings of Revelation 2 and 3 are given, in the hall on top of the Mountain (stamp-hall.js). Loaded by blessings.js.
   The owner, 28 Dec 2026: "going up to the hall and kind of like receiving the reward of the 12 blessings".
   Whoever has all thirteen pages walks up to the round window, where twelve lights wait. One after another they come down and are what
   Revelation says, and stand about them like a gate; the crown of life comes last and is set on their head. Then the seat on the throne opens, and they sit.
     const M = await make({ id, look, tall, lite, hand, calm, character, rest })     character(id, opt) as in stamp-cine3d.js; nobody: the gate alone, for the still pictures
     M.draw(e)   the picture e milliseconds after the beginning; M.resize(w, h); M.dispose(); M.gl
   T: the marks, for the words, the sounds and the music (one piece made to them, 120 beats a minute: a gift opens on every first beat, from 6 s to 26 s,
      the crown at 28 s, it is set down at 30 s, the throne opens at 32 s); ORDER: which comes when; at(i): when the i-th opens */
import { THREE, TAU, clamp, lerp, ease, easeOut, back, rnd, soft, clearOf } from './podium3d-kit.js?v=2';
import { petals } from './mountain3d.js';
import { lens } from './lens.js';
import { hall, ROOM } from './stamp-hall.js';
import { stride } from './walk3d.js?v=';
import { built, folded, apart } from './characters3d-wear.js?v=15';
import { throneOf } from './throne3d.js?v=';
export const ORDER = ['treefruit', 'lifeshield', 'mannajar', 'namestone', 'scepter', 'daystar', 'whiterobe', 'lifebook', 'pillar', 'threenames', 'throneseat', 'lifecrown'];
export const T = { stand: 4000, turn: 5000, first: 5450, each: 2000, crown: 26900, set: 30000, open: 32000, end: 40000 };
export const at = i => i < 11 ? T.first + i * T.each + 450 : T.crown + 500;
const V = (x, y, z) => new THREE.Vector3(x, y, z), seg = (e, a, b) => clamp((e - a) / (b - a), 0, 1), WORN = ['lifecrown', 'throneseat', 'namestone', 'treefruit'], BIG = { pillar: 1.55, scepter: 1.5, whiterobe: 1.25, throneseat: 1.35, lifeshield: 1.2, lifecrown: 1, mannajar: 1.5, namestone: 1.55, lifebook: 1.5, threenames: 1.1, treefruit: 1.05 }, SPOT = { x: 0, z: -2.6 };
export async function make(o) {
  const lite = !!o.lite, tall = !!o.tall, gl = o.gl || window.TPGL.renderer('hall' + (lite ? 0 : 1), canvas => new THREE.WebGLRenderer({ canvas, antialias: !lite && !o.hand, powerPreference: 'high-performance' })), rest = o.rest || (() => Promise.resolve()), cam = new THREE.PerspectiveCamera(40, 1, .2, 400), glass = lens(gl); glass.off = lite;
  if (!lite) { gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; }
  let dead = false, asp = 1.6; const S = new THREE.Scene(), room = await hall({ lite, light: lite || !!o.hand, stoneY: tall ? 5.9 : 3.6 }), li = room.light; await rest();
  S.background = new THREE.Color(li.bg); S.fog = new THREE.Fog(...li.fog); S.add(room.group, new THREE.HemisphereLight(li.sky, li.ground, li.amb)); const key = new THREE.DirectionalLight(li.key, li.keyK), rim = new THREE.DirectionalLight(li.rim, li.rimK), gold = new THREE.PointLight('#ffdf8a', 0, 9, 1.6); key.position.set(-5, 11, 12); rim.position.set(3, 9, -14); S.add(key, key.target, rim, gold);
  if (!lite) { key.castShadow = true; key.shadow.mapSize.set(1024, 1024); const c = key.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.far = 40; key.shadow.bias = -.0008; key.shadow.normalBias = .05; }
  /* who receives them: as they came, and with what was given */
  const who = async look => { const c = await o.character(o.id, { detail: lite ? 'light' : 'full', look, seed: 'me', shadows: !lite, calm: o.calm }); c.root.visible = false; S.add(c.root); await rest(); return c; };
  const acc = Object.assign({}, (o.look || {}).acc); const A = await who(o.look), B = await who(Object.assign({}, o.look, { off: o.id, acc: Object.fromEntries(WORN.map(p => ['a-' + o.id + '-' + p, 'own'])) })); let feet = null, throne = null;
  /* what is worn on the back is shown from its good side and without the strap: the one loop that goes right round a body is left out */
  const BACK = ['lifeshield', 'scepter', 'pillar'], strapless = g => {
    const P = g.attributes.position, I = g.index.array, up = new Map(), id = new Int32Array(P.count), of = []; for (let i = 0; i < P.count; i++) { const k = Math.round(P.getX(i) * 4e3) + '_' + Math.round(P.getY(i) * 4e3) + '_' + Math.round(P.getZ(i) * 4e3); let q = up.get(k); if (q === undefined) { up.set(k, q = of.length); of.push(q); } id[i] = q; }
    const top = i => { while (of[i] !== i) i = of[i] = of[of[i]]; return i; }; for (let i = 0; i < I.length; i += 3) { const a = top(id[I[i]]); of[top(id[I[i + 1]])] = a; of[top(id[I[i + 2]])] = a; }
    const hi = {}; let far = null; for (const i of I) { const q = top(id[i]), z = P.getZ(i); if (!(hi[q] >= z)) hi[q] = z; if (far === null || hi[q] > hi[far]) far = q; } g.setIndex(Array.from(I).filter((_, n) => top(id[I[n - n % 3]]) !== far));      // only the strap reaches round to the chest
    g.boundingBox = null; const b = new THREE.Box3(), v = V(0, 0, 0); for (const i of g.index.array) b.expandByPoint(v.fromBufferAttribute(P, i)); g.boundingBox = b; };
  /* the twelve, each round its own middle */
  const things = []; for (const p of ORDER) { const b = await built(o.id + '-' + p + (lite ? '-lite' : '')), g = new THREE.Group(), in_ = new THREE.Group(), box = new THREE.Box3(); if (p === 'throneseat') { const w = apart(o.id + '-' + p, lite); if (w) b.parts = w.parts; const F = folded({ hind: 1, arm: 1, leg: 1, seat: 1 }, {}); for (const n in b.parts) { b.parts[n].matrixAutoUpdate = false; b.parts[n].matrix.copy(F[n]); } }
    for (const n in b.parts) { const m = b.parts[n]; m.frustumCulled = false; if (!lite) m.castShadow = true; in_.add(m); if (BACK.includes(p)) strapless(m.geometry); else { const q = m.geometry.attributes.position, u = V(0, 0, 0); const c = m.geometry.boundingBox = new THREE.Box3(); for (const i of m.geometry.index.array) c.expandByPoint(u.fromBufferAttribute(q, i)); } if (!m.matrixAutoUpdate) m.geometry.boundingBox.applyMatrix4(m.matrix); box.union(m.geometry.boundingBox); } const s = box.getSize(V(0, 0, 0)), k = (BIG[p] || .95) / Math.max(s.x, s.y, s.z); box.getCenter(in_.position).multiplyScalar(-k); in_.scale.setScalar(k); const turn = new THREE.Group(); turn.rotation.y = BACK.includes(p) ? Math.PI : 0; turn.add(in_); g.add(turn); g.visible = false; S.add(g); things.push({ p, b, g, r: Math.max(s.x, s.y) * k / 2 }); await rest(); }
  if (dead) return null;
  /* lights: a small star each, with a wide soft glow */
  const starT = soft('rgba(255,251,226,1)', .08), glowT = soft('rgba(255,224,140,.85)', .02), add = (map, s, op = 1) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: op })); m.scale.setScalar(s); m.visible = false; S.add(m); return m; };
  const L = ORDER.map((p, i) => ({ star: add(starT, .5), glow: add(glowT, 2), i })), flash = add(glowT, 6), halo = add(glowT, 9), wash = add(starT, 30);
  const SN = lite ? 60 : 170, sp = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.034), new THREE.MeshBasicMaterial({ fog: false }), SN), D = new THREE.Object3D(), cc = new THREE.Color(); for (let i = 0; i < SN; i++) sp.setColorAt(i, cc.set(['#ffd24a', '#fff3b8', '#ffb52e', '#ffffff'][i % 4])); sp.frustumCulled = false; sp.visible = false; S.add(sp);
  const ringM = new THREE.MeshBasicMaterial({ color: '#ffe9a0', transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), ring = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 64).rotateX(-Math.PI / 2), ringM); ring.position.set(SPOT.x, .03, SPOT.z); ring.visible = false; S.add(ring);
  /* while they are given the far end of the hall goes quiet and blue, so that gold shines before it; with the crown the light comes back */
  const dc = document.createElement('canvas'); dc.width = 4; dc.height = 128; { const x = dc.getContext('2d'), g = x.createLinearGradient(0, 128, 0, 0); g.addColorStop(0, 'rgba(24,52,104,0)'); g.addColorStop(.10, 'rgba(24,52,104,.12)'); g.addColorStop(.30, 'rgba(24,52,104,.8)'); g.addColorStop(1, 'rgba(24,52,104,1)'); x.fillStyle = g; x.fillRect(0, 0, 4, 128); }
  const dim = new THREE.Mesh(new THREE.PlaneGeometry(40, 9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(dc), transparent: true, depthWrite: false, fog: false })); dim.material.map.colorSpace = THREE.SRGBColorSpace; dim.position.set(SPOT.x, 4.5, SPOT.z - 1.5); dim.renderOrder = -1; dim.visible = false; S.add(dim);
  const pet = petals(lite ? 30 : 90, 15, .12); S.add(pet);
  const CN = lite ? 80 : 220, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.13, .08), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), CN); for (let i = 0; i < CN; i++) conf.setColorAt(i, cc.set(['#ffd24a', '#fff0b0', '#f7b52c', '#ffffff', '#a5dcfb'][i % 5])); conf.frustumCulled = false; conf.visible = false; S.add(conf);
  /* where a light waits: a ring in front of the round window, one to each of its petals. Where a blessing stands once given: a gate round whoever got it, five on each side and one on top */
  const wy = tall ? 9.8 : 7.5, wait = (i, v) => { const a = TAU / 4 - i / 12 * TAU; return v.set(Math.cos(a) * 2.9, wy + Math.sin(a) * 2.9, ROOM.back + 1.2); };
  const GATE = i => { const n = i < 5 ? i : i > 5 ? 10 - i : 5, side = i < 5 ? -1 : i > 5 ? 1 : 0; return tall ? [side * (n < 4 ? 1.30 : .90), side ? .60 + n * .82 : 4.35, -.5 - (side ? 0 : .2)] : [side ? side * [2.05, 2.38, 2.38, 2.02, 1.12][n] : 0, side ? [.62, 1.50, 2.38, 3.10, 3.60][n] : 3.92, -.45]; };
  const SEATS = [0, 10, 1, 9, 2, 8, 3, 7, 4, 6, 5], home = (i, v) => { const q = GATE(SEATS[i]); return v.set(SPOT.x + q[0], q[1], SPOT.z + q[2]); }, front = (i, v) => i === 11 ? v.set(SPOT.x, B.height + 1.05, SPOT.z + .1) : v.set(SPOT.x, A.height + (tall ? .88 : .76), SPOT.z + .7);
  const p0 = V(0, 0, 0), p1 = V(0, 0, 0), p2 = V(0, 0, 0), eye = cam.position, look = V(0, 0, 0); let was = null, spot = '';
  const face = (c, pose, expr, now) => { if (c._p !== pose || now) { c.pose(pose, { hold: 9e9, instant: !!now, speed: 9 }); c._p = pose; } if (c._f !== expr || now) { c.express(expr, { hold: 9e9, instant: !!now }); c._f = expr; } };
  const along = e => { const u = seg(e, 0, T.stand); return lerp(4.6, SPOT.z, u * .6 + u * (2 - u) * .4); };      // how far they have walked
  function person(e, t, dt, cut) {
    const on = e < T.set ? A : B, off = on === A ? B : A; off.root.visible = false; on.root.visible = !o.nobody; const q = on.root;
    if (e < T.turn) { const z = along(e), v = was === null || cut ? 0 : (z - q.position.z) / Math.max(dt, .004), yaw = Math.PI * (1 - ease(seg(e, T.stand + 250, T.turn))); q.position.set(SPOT.x, 0, z); q.rotation.y = yaw; face(on, 'stand', e < T.stand - 700 ? 'curious' : 'surprised', cut); on.lookAt(e < T.stand + 350 ? p0.set(0, wy - 1.5, ROOM.back) : eye);
      if (!feet || cut) { if (feet) feet.off(); feet = stride(on, o.calm, () => {}); } on.update(cut ? .5 : dt, t); if (e < T.stand + 200) feet.step(dt, q.position.x, z, yaw, 0, clamp(v, -3.2, 0), 0); return; }
    if (feet) { feet.off(); feet = null; } q.position.set(SPOT.x, 0, SPOT.z); q.rotation.y = 0; let pose = 'stand', expr = 'happy', to = p0.copy(eye);
    if (e < T.crown) { const i = Math.floor((e - T.first) / T.each), u = (e - T.first - i * T.each) / 1000; if (i >= 0 && i < 11) { to = u < 1.45 ? p0.copy(front(i, p1)) : home(i, p0); expr = u < .40 ? 'curious' : u < .9 ? 'surprised' : i % 3 === 1 ? 'laughing' : i % 3 ? 'happy' : 'excited'; pose = u > .5 && u < 1.5 ? (i % 4 === 3 ? 'pray' : i % 2 ? 'present' : 'stand') : 'stand'; } }
    else if (e < T.set) { pose = 'pray'; expr = e < T.crown + 1500 ? 'surprised' : 'prayerful'; to = e < T.crown + 2300 ? things[11].g.position : p0.set(0, .9, SPOT.z + 3); }
    else if (e < T.open) { pose = 'cheer'; expr = 'cheering'; } else { pose = 'stand'; expr = e < T.open + 2400 ? 'excited' : 'proud'; }
    if (on === B && throne && throne.up && !cut) pose = on._p; face(on, pose, expr, cut); on.lookAt(to); q.position.y = e >= T.set && e < T.open - 300 ? Math.abs(Math.sin((e - T.set) / 1000 * 6.4)) * .12 : 0; on.update(cut ? .5 : dt, t);
    if (on === B) { if (!throne) throne = throneOf(B); if (throne) { throne.wait = 0; if (cut && throne.now) throne.now(e > T.open + 2200 ? 1 : 0); throne.update(dt, e > T.open); } }
  }
  function burst(u, at_, k, seed) { const f = (1 - Math.exp(-3.4 * u)) / 3.4; sp.visible = u >= 0 && u < 1.1; if (!sp.visible) return; for (let i = 0; i < SN; i++) { const a = rnd(i * 1.37 + seed * 50 + .1) * TAU, c = rnd(i * 2.71 + seed * 31 + 7.3) * 2 - 1, s = Math.sqrt(1 - c * c), v = (1.2 + rnd(i * 3.19 + seed * 17 + 3.7) * 3.4) * k; D.position.set(at_.x + Math.cos(a) * s * v * f, at_.y + c * v * f - 1.1 * u * u, at_.z + Math.sin(a) * s * v * f); D.rotation.set(u * 7 + i, u * 5, i); D.scale.setScalar(Math.max(.001, (.5 + rnd(i) * 1.2) * (1 - u / 1.1))); D.updateMatrix(); sp.setMatrixAt(i, D.matrix); } sp.instanceMatrix.needsUpdate = true; }
  function gifts(e, t) {
    flash.visible = false; let shine = 0; burst(-1); const calm = o.calm ? .3 : 1;
    ORDER.forEach((p, i) => {
      const q = things[i], l = L[i], go = i < 11 ? T.first + i * T.each : T.crown, u = (e - go) / 1000, fly = i < 11 ? .55 : 1.1, wake = 900 + i * 210, up = clamp((e - wake) / 400, 0, 1);
      l.star.visible = l.glow.visible = up > 0 && u < fly; q.g.visible = u >= fly;
      if (u < fly) { wait(i, p0); if (u > 0) { front(i, p2); const k = ease(u / fly); p1.set(lerp(p0.x, p2.x, k) + Math.sin(k * Math.PI) * (i % 2 ? 1.2 : -1.2) * (i < 11 ? 1 : 0), lerp(p0.y, p2.y, k) + Math.sin(k * Math.PI) * .5, lerp(p0.z, p2.z, k)); p0.copy(p1); } l.star.position.copy(p0); l.glow.position.copy(p0); const near_ = 1 - .72 * ease(clamp(u / fly, 0, 1)), tw = 1 + .14 * Math.sin(t * 3 + i * 1.7); l.star.scale.setScalar(1.15 * back(up) * tw * near_); l.glow.scale.setScalar(3.0 * up * tw * near_); return; }
      const w = u - fly, open = back(w / .32), v = q.g; front(i, p2); let s = Math.max(.001, open);
      if (i < 11) { const stay = 1.42 - fly, k = ease((w - stay) / .55), sc = tall ? .58 : .74; home(i, p1); v.position.lerpVectors(p2, p1, k); v.position.y += Math.sin(k * Math.PI) * .35 + Math.sin(t * 1.3 + i) * .035 * k * calm; s *= lerp(1, sc, k); v.rotation.set(0, (1 - ease(w / .9)) * -2.2 + Math.sin(t * .8 + i) * .22 * calm, 0);
        /* the throne in the gate goes to whoever sits down on it; what is worn at the end leaves a little gold where it stood */
        if (WORN.includes(p) && e > T.set) { const z = seg(e, T.set, T.set + 380); s *= 1 - z; v.visible = z < 1; } }
      else { const down = ease((w - .95) / 1.0); p1.set(SPOT.x, B.height + .16, SPOT.z + .02); v.position.lerpVectors(p2, p1, down); v.rotation.set(0, (1 - down) * (w * 1.4 - 2.6), 0); s *= lerp(1.25, .82, down); if (e >= T.set) v.visible = false; }
      v.scale.setScalar(Math.max(.001, s));
      if (w < 1.1) { burst(w, p2, i === 11 ? 1.6 : 1, i); flash.visible = true; flash.position.copy(p2); flash.position.z -= .1; flash.scale.setScalar(lerp(1.4, 4.4, easeOut(w / .5))); flash.material.opacity = Math.max(0, 1 - w / .75); shine = Math.max(shine, Math.exp(-w * 3)); }
      /* a quiet light behind each that has its place */
      if (i < 11 && v.visible) { l.glow.visible = true; l.glow.position.copy(v.position); l.glow.position.z -= .3; l.glow.scale.setScalar(1.5 * s + .5); l.glow.material.opacity = .34 + .08 * Math.sin(t * 1.6 + i); }
    });
    const c = (e - T.set) / 1000; ring.visible = c >= 0 && c < .9; if (ring.visible) { ring.scale.setScalar(.6 + 6 * easeOut(c / .9)); ringM.opacity = .9 * (1 - c / .9); }
    wash.visible = c > -.14 && c < .6; if (wash.visible) { wash.position.copy(eye).lerp(p0.set(0, 1.6, SPOT.z), .3); wash.material.opacity = c < 0 ? 1 + c / .14 : 1 - c / .6; } if (c >= 0 && c < 1.1) { burst(c, p0.set(SPOT.x, B.height, SPOT.z), 2.2, 40); shine = 1; }
    const q = .62 * ease(seg(e, T.stand, T.first + 200)) * (1 - ease(seg(e, T.set - 120, T.set + 900))); dim.visible = q > .004; dim.material.opacity = q;
    const all = ease(seg(e, T.crown, T.set)); halo.visible = all > 0; halo.position.set(SPOT.x, 1.9, SPOT.z - 1.2); halo.scale.setScalar(lerp(3, tall ? 7 : 8.5, all) * (1 + .03 * Math.sin(t * 2))); halo.material.opacity = .62 * all * (1 - .45 * ease(seg(e, T.set + 400, T.set + 2600)));
    gold.position.set(SPOT.x, 2.6, SPOT.z + 1.6); gold.intensity = 5 * shine + 7 * all; return shine;
  }
  function party(e) { const s = (e - T.set) / 1000; conf.visible = s > 0; if (s <= 0) return; const clear = clearOf(cam, [{ x: SPOT.x, y: 0, z: SPOT.z, h: B.height }]); for (let i = 0; i < CN; i++) { const wave = i % 3 === 0 ? 0 : i % 3 === 1 ? .5 : (T.open - T.set) / 1000 + 1.4, u = s - wave - rnd(i + 5) * .5, side = i % 2 ? 1 : -1, w = 1 - Math.exp(-2.2 * Math.max(0, u)); D.position.set(side * (tall ? 3 : 5.4) - side * w * (1 + rnd(i) * (tall ? 4 : 8)), .8 + w * (4.2 + rnd(i + 11) * 3.4) - .34 * u * u - .3 * u + Math.sin(u * 4 + i) * .1, SPOT.z + lerp(-3, 2.2, rnd(i + 23)) + Math.sin(u * 3 + i) * .2); D.rotation.set(u * (4 + i % 5), u * 3 + i, u * (2 + i % 4)); D.scale.setScalar(u > 0 && D.position.y > 0 ? Math.max(.0001, (.8 + rnd(i + 2) * .7) * clear(D.position)) : .0001); D.updateMatrix(); conf.setMatrixAt(i, D.matrix); } conf.instanceMatrix.needsUpdate = true; }
  /* one long look without a cut: down the hall behind them, up to the lights, and round to their face; close for each gift, and wide when the gate is whole */
  const fit = (w, h, f) => { const k = Math.tan(f * Math.PI / 360); return Math.max(h / (2 * k), w / (2 * k * asp)); };
  function camera(e) {
    const f = tall ? 46 : 36, d1 = fit(tall ? 2.6 : 5.4, tall ? 4.2 : 3.75, f), d2 = fit(tall ? 3.45 : 6.0, tall ? 5.4 : 4.7, f), g = tall ? ease(seg(e, T.first + 1400, T.first + 6000)) : ease(seg(e, T.first + 7000, T.crown + 200)), last = ease(seg(e, T.set - 200, T.set + 1500)), z = along(e);
    const a = ease(seg(e, T.stand - 900, T.turn + 500)), wide = lerp(d1, d2, g) * (1 - .05 * seg(e, T.crown + 300, T.set)) * lerp(1, 1.04, last) - .5 * seg(e, T.open, T.end), y = lerp(tall ? 1.95 : 1.72, tall ? 2.35 : 2.12, g);
    eye.set(lerp(tall ? 1.1 : 2.2, .35 * Math.sin(e / 5200), a), lerp(tall ? 2.5 : 2.1, y + .15, a), lerp(z + (tall ? 6.4 : 6.2), SPOT.z + wide, a)); look.set(0, lerp(tall ? 4.2 : 3.0, y + (tall ? .05 : -.02), a), lerp(z - 6, SPOT.z, a)); cam.fov = lerp(tall ? 60 : 50, f, a); cam.updateProjectionMatrix(); cam.lookAt(look);
    const c = (e - T.set) / 1000; if (c > 0 && !o.calm) { const q = Math.exp(-c * 6); eye.y += Math.sin(c * 60) * .04 * q; } return { from: 1, to: lerp(40, eye.z - SPOT.z + 3.2, a), open: .22, near: false, wall: 0 };
  }
  const asleep = () => { const P = window.TPGL; return !!(P && P.awake) && !P.awake(gl); };
  function draw(e, still) {
    if (dead || !still && asleep()) return; e = clamp(e, 0, T.end + 60000); const cut = was === null || still || e < was || e - was > 400, dt = cut ? .016 : (e - was) / 1000, t = 20 + e / 1000; 
    const see = camera(e); cam.updateMatrixWorld(); person(e, t, dt, cut || spot !== (e < T.set ? 'a' : 'b')); spot = e < T.set ? 'a' : 'b'; was = e; const s = gifts(e, t); party(e); room.update(t, { hit: s * .35 + .25 * ease(seg(e, T.crown, T.set)) }); pet.tick(t, eye); glass.draw(S, cam, see);
  }
  return { gl, cam, scene: S, things, draw, person: B, resize(w, h) { glass.resize(); asp = w / h; cam.aspect = asp; cam.updateProjectionMatrix(); window.TPGL.size(gl, w, h, Math.min(Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 2), Math.sqrt((lite ? 1.1e6 : 2.4e6) / (w * h)))); },
    dispose() { dead = true; if (feet) feet.off(); if (throne) throne.away(); A.dispose(); B.dispose(); things.forEach(q => q.b.drop()); S.traverse(m => { if (m.geometry) m.geometry.dispose(); [].concat(m.material || []).forEach(x => { for (const k in x) if (x[k] && x[k].isTexture) x[k].dispose(); x.dispose(); }); }); glass.dispose && glass.dispose(); } };
}
