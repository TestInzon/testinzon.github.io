/* The night train: a grand wide saloon with sofas, brass and lamps, and the country it runs through, all one world. The train stands still
   in the picture; 360 m of land run past and begin again: a village with its station, a crossing, woods, a stone viaduct over a river, fields.
   Built and lit in Blender (tools/blender/places/train.py and sets.py → places3d/); what moves is added here: the land, wheels, steam, straps,
   the train coming the other way, the guard, the tea trolley. */
import { THREE, TAU, HP, canvasTex, specks, rnd } from './stage.js';
import { FLOOR, B } from './places.js';
import { person, folkReady, way, walk, shades } from './folk.js';
import { flock } from './scenery.js';
import { coat, vest, shirt, cape, HATS, glasses, monocle, dark, knit, scarf, robe, beanie, peaked, pillbox, nightcap } from './wardrobe.js';
import { world, makeWorld, halos, smoke, shape, PROP } from './world.js';
let W = null, Q = null; const LONG = 360, SPEED = 13, LX = 13, WZ = 7.2, mod = (v, n) => ((v % n) + n) % n;
const FAR = { fog: [60, 420] };
const BROLL = {
  sky: B(5, [-52, 27, 56], [-19, 15, 30], [14, 1, 0], [6, 0.6, 0], 46, 40, FAR),
  bird: B(4.4, [2, 34, 21], [12, 33, 21], [6, 0, 0], [16, 0, 0], 46, 46, FAR),
  wheels: B(3.8, [30, -2.2, 13.5], [35, -2.0, 12.5], [40, -2.0, 0], [44, -1.6, 0], 44, 40, FAR),
  front: B(4.4, [74, 1.2, 17], [66, 1.6, 14.5], [40, 1.2, 0], [42, 1.4, 0], 38, 34, FAR),
  aisle: B(4.4, [-11.0, 0.7, -3.4], [-9.8, 0.8, -3.6], [2, 0.3, -5.0], [4, 0.3, -5.0], 46, 42, { lit: 1, walk: 3 }),
  window: B(4.2, [-4.6, 1.0, -3.6], [-3.4, 1.1, -3.8], [-3.6, 1.7, -9], [-1.6, 1.7, -9], 48, 44, { lit: 1, fog: [60, 420] }),
  rack: B(3.6, [5.4, 2.6, -2.6], [6.6, 2.9, -2.6], [7.6, 3.5, -7], [9.2, 3.5, -7], 42, 37, { lit: 1 }) };
/* who is about: as in place-village.js; the roads here: 0 the door to the engine, 1 the door to the sleeping car */
const LAP = 180;
const AISLE = z => [[9, z], [3, z], [-3, z], [-9, z]], ROUND = [[10.9, -3.6], [9.3, 0.4], [7.0, 3.7], [0, 4.35], [-7.0, 3.7], [-9.3, 0.4], [-10.9, -3.6]], back = L => L.slice().reverse(), beside = (L, d) => L.map(([x, z]) => { const r = 1 + d / Math.hypot(x, z); return [x * r, z * r]; }); // along the windows; round the table by the sofas
const WALK = [['badger', { police: 1, lantern: 1, n: 1 }, 1, back(AISLE(-5.95)), 0, 0.46, 3, 0.99], ['hedgehog', { n: 6, coat: '#f1ece0' }, 0, AISLE(-4.98), 1, 0.46, 3, 0.17], ['mouse', { kid: 1, n: 3, coat: '#d8873a' }, 0, ROUND, 1, 0.46, 3, 0.79],
  ['fox', { n: 2, coat: '#5a3d6b' }, 1, back(beside(ROUND, -0.95)), 0, 0.46, 3, 0.13]];
function train(kit) {
  const g = new THREE.Group(), w = makeWorld(W, kit, { haze: [30, 230, 0.90], night: '#4a4a8c', day: '#cfe3ee', skyN: ['#101a4a', '#363c84', '#8a6a9c'], skyD: ['#4c9be2', '#a6d6f1', '#ffe9c9'], moon: [-0.30, 0.34, -0.9], sun: [-8, 11, 9], deep: ['#15244e', '#1f7aa0'] }), o3 = new THREE.Object3D(); w.group.position.y = FLOOR; g.add(w.group);
  const put = (n, x = 0, y = 0, z = 0, up = g, mat = PROP) => { const m = new THREE.Mesh(shape(Q, [n]), mat); m.position.set(x, up === g ? y + FLOOR : y, z); up.add(m); return m; }, set = (m, i) => { o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); };
  const small = halos(W.run.map(([x, y, z, k]) => [x, y + FLOOR, z, k]), { reach: 0.004 }); g.add(small.points); const at0 = W.run.map(p => p[0]), sp = small.points.geometry.attributes.position;
  // the engine: wheels, rods, steam that the wind lays back, the lamps' beam
  const out = new THREE.Group(); g.add(out); const wheels = [0, 1].map(k => { const L = W.wheels.filter((q, i) => (i < 4) === !k), m = new THREE.InstancedMesh(shape(Q, ['wheel' + (k || '')]), PROP, L.length * 2); m.frustumCulled = false; out.add(m); return [m, L]; });
  const rods = [1, -1].map(z => put('crank', W.wheels[1][0], 0, z * 5.35, out)); const steam = smoke([[0, 0, 0]], kit.light ? 9 : 16); steam.points.position.set(W.steam[0], FLOOR + W.steam[1], 0); steam.points.rotation.z = 1.12; steam.points.scale.setScalar(4.2); out.add(steam.points);
  const beamG = new THREE.ConeGeometry(6, 34, 20, 1, true); beamG.translate(0, -17, 0); beamG.rotateZ(HP); const beam = new THREE.Mesh(beamG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 } }, vertexShader: 'varying float u; void main(){ u = position.x / 34.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float k; varying float u; void main(){ gl_FragColor = vec4(vec3(1., .86, .56) * .16 * k * pow(1. - clamp(u, 0., 1.), 1.6), 1.); }' })); beam.position.set(W.beam[0], FLOOR + W.beam[1], 0); beam.rotation.z = -0.05; out.add(beam);
  // light from the windows on the ground beside the train
  const pane = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-HP), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float k; varying vec2 v; void main(){ float a = smoothstep(0., .25, v.x) * smoothstep(1., .75, v.x) * smoothstep(0., .5, v.y) * smoothstep(1., .85, v.y); gl_FragColor = vec4(vec3(1., .70, .32) * a * .34 * k, 1.); }' }), 44); for (let i = 0; i < 44; i++) { const s = i % 2 ? 1 : -1, k = i >> 1; o3.position.set(12 - k * 3.6, FLOOR - 3.22, s * 9.4); o3.rotation.set(0, s > 0 ? Math.PI : 0, 0); o3.scale.set(3.0, 1, 4.4); set(pane, i); } pane.frustumCulled = false; out.add(pane);
  // the train that comes the other way, with light in every window
  const win = new THREE.MeshBasicMaterial({ vertexColors: true }), other = new THREE.Group(); for (let i = 0; i < 5; i++) { const s = i === 4 ? Math.PI : 0, k = i === 0 || i === 4 ? 0 : 1, c = new THREE.Group(); put('train' + k, 0, 0, 0, c); put('trainwin' + k, 0, 0, 0, c, win); c.position.x = -i * 10.35; c.rotation.y = s; other.add(c); } other.scale.setScalar(2.1); other.position.set(0, FLOOR - 2.95, -19.6); other.rotation.y = Math.PI; g.add(other);
  // inside: straps that swing, passengers on the sofas, the trolley, dust in the light
  const straps = new THREE.InstancedMesh(shape(Q, ['strap']), PROP, 9); straps.frustumCulled = false; const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 26, 6).rotateZ(HP), new THREE.MeshLambertMaterial({ color: '#d9a441' })); bar.position.set(0, FLOOR + 6.02, -3.9); g.add(straps, bar);
  const sit = [['rabbit', { n: 8, coat: '#4f7e8a' }, -9.25, 5.92, Math.PI], ['frog', { kid: 1, n: 5, coat: '#e0a93a' }, -11.95, 5.92, 0], ['mouse', { n: 9, coat: '#a8506a' }, 7.95, 5.92, Math.PI]].slice(0, kit.light ? 2 : 3).map(([k, o, x, z, ry]) => { const p = person(kit, k, o); p.g.position.set(x, FLOOR + (o.kid ? 0.42 : 0.22), z); p.g.rotation.y = ry; p.step(0, true); p.sit(0.7); g.add(p.g); return p; });
  const wave = [[44, 13.2, 'rabbit', 4, '#d8503c'], [58, 12.8, 'mouse', 7, '#4f7e8a'], [74, 13.4, 'frog', 5, '#e0a93a']].slice(0, kit.light ? 2 : 3).map(([x, z, k, n, coat]) => { const p = person(kit, k, { kid: 1, n, coat }); p.g.rotation.y = HP; g.add(p.g); return [p, x, z]; });
  const cart = put('trolley'), dust = specks(kit.light ? 24 : 50, [18, 4, 10, -1], 0.006, '#ffe2ae', { k: 0.4, speed: 0.1 }); g.add(dust); const who = [], folk = WALK.map(([k, o, a, inside, b, side, laps, from]) => { const p = person(kit, k, o); g.add(p.g); who.push(p); return walk(p, way(W.roads, a, inside, b, side, FLOOR), LAP / laps, from); }), feet = shades([...who, ...wave.map(q => q[0])]); g.add(feet.mesh);
  const birds = flock(g, 7, { k: 1.3, glide: 1 }); let inn = true, stage = false;
  return { group: g, wall: 6.4, deep: 6.85, floor: FLOOR, broll: BROLL, far: 700, key: { beam: 0.13 }, clear(how = 1) { w.clear(how); stage = !!how; /* the winners' stage is seen from inside, its camera stands where the wall was */ },
    cull(cam) { const p = cam.position; inn = stage || Math.abs(p.x) < LX + 0.3 && Math.abs(p.z) < WZ && p.y < 6 && p.y > FLOOR; w.parts.skin.userData.away = w.parts.cars.userData.away = inn; if (w.parts.rack) w.parts.rack.userData.away = inn && (stage || p.z > 4.2 && p.y > 2.7); out.visible = !inn; w.cull(cam); },
    light: { sky: '#98a0e0', ground: '#7a4434', amb: 0.92, key: '#ffd08e', keyK: 34, moon: '#9fb4ff', moonK: 0.95, moonAt: [-3, 5, -9], fog: ['#4a4a8c', 40, 340], rim: '#b9c6ff', bg: '#363c84' }, day: { sky: '#eaf3ff', ground: '#c9987c', amb: 1.45, moon: '#ffeec8', moonK: 1.9, at: [-8, 11, 9], fog: '#cfe3ee', bg: '#a6d6f1', lamp: 0.6 },
    update(t, o) {
      const D = o.day || 0, k = { day: D, dim: o.dim, bad: o.bad, cam: o.cam, vh: o.vh }, bt = o.bt ?? t, sw = o.still ? 0 : 1, gone = t * SPEED + 40; w.update(t, k); const now = w.run(gone, LONG); small.tick(t, k); at0.forEach((x, i) => sp.setX(i, now(x))); sp.needsUpdate = true; win.color.setScalar(1 - 0.5 * D);
      steam.tick(t * 2.6, k); beam.material.uniforms.k.value = Math.max(0, 1 - 1.4 * D); pane.material.uniforms.k.value = Math.max(0, 1 - 1.4 * D); if (out.visible || !o.cam) { for (const [m, L] of wheels) { L.forEach(([x, y, r], i) => { for (const s of [0, 1]) { o3.position.set(x, FLOOR + y, s ? -4.35 : 4.35); o3.rotation.set(0, 0, -gone / r + s * HP); o3.scale.setScalar(r); set(m, i * 2 + s); } }); m.instanceMatrix.needsUpdate = true; } const [, y, r] = W.wheels[1]; rods.forEach((m, s) => { const a = -gone / r + s * HP; m.position.x = W.wheels[1][0] + Math.cos(a) * r * 0.5; m.position.y = FLOOR + y + Math.sin(a) * r * 0.5; }); }
      const T = mod(t + 3, 27), on = T < 7; other.visible = on; if (on) other.position.x = 190 - T * 46 - 60;
      for (let i = 0; i < 9; i++) { o3.position.set(-11 + i * 2.75, FLOOR + 6.0, -3.9); o3.rotation.set(sw * Math.sin(t * 1.7 + i * 0.3) * 0.07, 0, sw * (Math.sin(t * 2.3 + i * 0.2) * 0.09 + Math.sin(t * 5.1 + i) * 0.025)); o3.scale.setScalar(1); set(straps, i); } straps.instanceMatrix.needsUpdate = true; dust.tick(t);
      for (const p of folk) p(bt); const p = who[1].g, r = p.rotation.y; cart.visible = p.visible && Math.abs(p.position.x) < 14; cart.position.set(p.position.x + Math.cos(r) * 1.0, FLOOR, p.position.z - Math.sin(r) * 1.0); cart.rotation.y = r; sit.forEach((q, i) => { q.g.rotation.x = Math.sin(t * 1.3 + i * 2) * 0.03; });
      for (const [q, x, z] of wave) { const X = now(x), h = Math.abs(Math.sin(t * 5 + x)); q.g.visible = Math.abs(X) < 60; q.g.position.set(X, FLOOR - 1.62 + h * 0.35, z); q.step(t * 2, false); } feet.tick();
      birds.tick(t, (i, q, a) => { a.set(-22 + mod(q * 1.6 + 20, 48) - Math.abs(i - 3) * 1.0, 11 + Math.sin(q * 0.8 + i) * 0.6, -38 + (i - 3) * 1.4); }); } };
}
const mesh = (n, kit, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(shape(Q, [n]), PROP); m.position.set(x, y, z); m.castShadow = m.receiveShadow = !kit.light; return m; };
train.load = async () => { [W, Q] = await Promise.all([world('train'), world('train-props'), folkReady()]); };
export default Object.assign(train, {
  set: {
  table(kit, R) { // a white cloth, the evening tea, two tickets
    const g = new THREE.Group(), s = Math.min(1.25, R * 0.52), t = mesh('table', kit); t.scale.set(R / 2.1, 1, R / 2.1); g.add(t);
    const flat = (geo, w, h, draw, x, y, z, r) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: canvasTex(w, h, draw) })); m.rotation.set(-HP, 0, r); m.position.set(x, y, z); m.receiveShadow = !kit.light; g.add(m); }; flat(new THREE.CircleGeometry(0.92 * s, 48), 512, 512, (c, w, h) => { c.fillStyle = '#f6f0e2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#23405e'; c.lineWidth = 7; for (const r of [0.46, 0.42]) { c.beginPath(); c.arc(w / 2, h / 2, w * r, 0, TAU); c.stroke(); } }, 0, 0.213, 0, 0);
    g.add(mesh('teapot', kit, -0.06 * s, 0.214, 0)); for (const [x, z, r] of [[0.5, 0.35, 0.4], [-0.6, 0.42, 2.2], [0.42, -0.45, 5.2], [-0.55, -0.4, 3.6]]) { const c = mesh('cup', kit, x * s, 0.214, z * s); c.rotation.y = r; g.add(c); }
    for (const [x, z, r, c, y] of [[1.10, 0.02, 0.3, '#e8c06a', 0.216], [1.08, 0.20, -0.2, '#d98a7a', 0.219]]) flat(new THREE.PlaneGeometry(0.4, 0.2), 512, 256, (k, w, h) => { k.fillStyle = c; k.fillRect(0, 0, w, h); k.strokeStyle = '#5b2d1c'; k.lineWidth = 12; k.strokeRect(22, 22, w - 44, h - 44); k.fillStyle = '#5b2d1c'; k.beginPath(); k.arc(w * 0.24, h / 2, 34, 0, TAU); k.fill(); k.fillRect(w * 0.42, h * 0.32, w * 0.42, 22); k.fillRect(w * 0.42, h * 0.56, w * 0.3, 18); }, x * s, y, z * s, r); g.userData.top = 0.22; return g; },
  stools(kit, at) { const m = new THREE.InstancedMesh(shape(Q, ['stool']), PROP, at.length), o = new THREE.Object3D(); at.forEach(([x, z], i) => { o.position.set(x, 0, z); o.rotation.y = i * 1.3; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = !kit.light; m.frustumCulled = false; return m; },
  lamp(kit) { const g = new THREE.Group(); g.position.y = 4.25; const f = new THREE.Mesh(shape(Q, ['flame']), kit.flame || (kit.flame = new THREE.MeshBasicMaterial({ color: '#ffe2a6' }))), h = halos([[0, 0.02, 0, 1.5]]); h.tick(0, { day: 0.25 }); h.always = 1; g.add(new THREE.Mesh(shape(Q, ['lantern']), PROP), f, h.points); return g; } },
  wear: {
    finn(T) { coat(T, { c: '#f1ece0', edge: '#1f4e86', lapel: '#1f4e86', btn: '#d9a441', top: 24, bottom: 10 }); T.bow('#1f4e86', '#d9a441', 0.94, 1.0); peaked(T, '#f3f1ea', '#1f4e86', '#d9a441', 0.275, { z: 0.135, nod: -0.34, up: -0.065 }); }, // the ship's captain, on land for once
    wommy(T) { shirt(T, { c: '#5a7a9a', cuff: '#3f5a78', on: p => { p.stripes('#e8eef4', 12, 5); p.apron('#3f5a78', '#28405a', 0.76, 58); } }); T.kerchief('#c0392b'); T.hat(HATS.cap('#5a7a9a', '#3f5a78', '#e8eef4', 0.27), -0.03, { side: -0.04, z: 0.06 }); }, // the engine driver
    lumi(T) { vest(T, { c: '#2f8a86', edge: '#d9a441', btn: '#ffd76a', shirt: '#fdf6e6', cuff: '#2f8a86', span: 94, side: 64 }); scarf(T, '#ff9db5', '#fdf6e6'); }, // off to see the sea
    koki(T) { coat(T, { c: '#7d2230', edge: '#fee23d', lapel: '#5f1824', btn: '#fee23d', top: 26, bottom: 12, belt: '#2a1a14', buckle: '#fee23d', cut: 0.15 }); }, // the guard with the whistle
    koda(T) { robe(T, { c: '#5a6a8a', edge: '#a9cf8f', on: p => p.stripes('#6a7a9a', 18, 8, 0.7) }); nightcap(T, '#5a6a8a', '#a9cf8f'); }, // from the sleeping car
    paddy(T) { coat(T, { c: '#4d6e4b', edge: '#8a5a34', lapel: '#8a5a34', btn: '#e8c871', on: p => p.check('#5f8360', 20, 0.45) }); T.tie('#c48a3a'); T.hat(HATS.bowler('#4d6e4b', '#8a5a34', 0.3), -0.04); }, // the travelling salesman, a case full of maps
    kiki(T) { vest(T, { c: '#1d2436', edge: '#d9a441', btn: '#d9a441', shirt: '#fbfaf4', cuff: '#d9a441' }); T.bow('#c0392b', '#8f2a38', 0.95, 1.1); }, // the dining-car waiter
    roo(T) { coat(T, { c: '#c48a4a', edge: '#6b3f22', lapel: '#a8703a', btn: '#6b3f22', belt: '#6b3f22', buckle: '#e8c871' }); scarf(T, '#8f2a38', '#f1dfb4'); }, // the explorer, always on the move
    wally(T) { shirt(T, { c: '#8f2a38', cuff: '#d9a441', len: 0.6, on: p => { p.line([[0, 0], [0, 1]], '#d9a441', 7); for (const v of [0.2, 0.4, 0.6, 0.8]) for (const s of [1, -1]) p.button(s * 14, v, '#d9a441', 11); p.hem('#d9a441', 0, 0.04); p.hem('#d9a441', 0.93, 0.08); } }); pillbox(T, '#8f2a38', '#d9a441'); }, // the bell hop
    maggie(T) { cape(T, '#23283a', '#d9a441'); T.bow('#f3f1ea', '#d9a441', 0.93, 0.9); T.hat(HATS.boater('#f3f1ea', '#23283a', 0.38), -0.05); } // the opera singer, on tour
  }
});
