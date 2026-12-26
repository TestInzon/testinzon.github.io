/* The Harbour Bridge: the table stands on the footpath on its eastern side, with the road, the trains and the steel arch behind it and
   the whole harbour far below: the city, houses and boats on every shore, islands, a lighthouse. Built and lit in Blender
   (tools/blender/places/bridge.py and sets.py → places3d/); cars, trains, ferries, sails, gulls and passers-by are moved here.
   Facts kept: footpath east, eight road lanes, two railway tracks in the west, traffic on the left, one arch, four granite pylons.
   Nobody ever goes near the edge: whoever leaves the table walks off along the path (exit). */
import { THREE, P, S, RB, rod, TAU, HP, canvasTex, rnd, ease, lerp } from './stage.js';
import { lathe } from './kit.js';
import { FLOOR, B, box, cyl } from './places.js';
import { person, folkReady, way, walk, shades, traffic } from './folk.js';
import { flock } from './scenery.js';
import { coat, vest, shirt, cape, HATS, glasses, dark, knit, scarf, bucket, beanie, visor, overHead } from './wardrobe.js';
import { world, makeWorld, halos, shape, PROP } from './world.js';
let W = null, Q = null; const F0 = FLOOR, SEA = F0 - 30, LANE = 2.7, laneZ = i => -9.5 - i * LANE, RAIL = [-33.2, -36.6], mod = (v, n) => ((v % n) + n) % n;
const WIDE = { fog: [160, 1300] }; // the air between here and the shore
const BROLL = {
  sky: B(5, [-118, 74, 250], [-52, 46, 168], [80, 4, -10], [84, 14, -10], 50, 44, WIDE),
  city: B(5, [-34, 30, 74], [-22, 26, 66], [-150, -6, -60], [-140, 0, -70], 50, 44, WIDE),
  bird: B(4.4, [-17, 37, 9], [-6, 36, 9], [-17, 12, 0], [-6, 12, 0], 40, 40),
  ferry: B(4.4, [-8, -21, 66], [2, -20, 60], [44, -16, 10], [60, 0, 0], 50, 46, WIDE),
  cars: B(4.2, [6.5, 0.1, -5.9], [5.2, 0.4, -5.9], [-16, -1.2, -16], [-20, -0.9, -18], 46, 42),
  arch: B(4.2, [-7, -0.5, -4.6], [-5.4, -0.4, -4.6], [20, 14, -10], [30, 22, -14], 56, 52),
  walk: B(4.2, [-10.5, -0.6, 3.6], [-9.4, -0.5, 3.8], [4, -0.5, 4.4], [6, -0.4, 4.2], 44, 42, { walk: 5 }),
  gull: B(3.6, [3.4, 1.5, 5.0], [4.2, 1.7, 5.6], [6.4, 1.95, 8.4], [6.55, 2.05, 8.4], 40, 30) };
/* who is about: as in place-village.js; the ways here: 0 and 1 along the road side, to the right and to the left, 2 and 3 along the water */
const LAP = 210;
const WALK = [['badger', { police: 1, lantern: 1, n: 1 }, 1, [[-8.5, -5.5], [0, -5.5], [8.5, -5.5]], 0, 0.425, 2, 0.25], ['rabbit', { kid: 1, n: 4, coat: '#d8503c' }, 0, [[8.5, -4.65], [0, -4.65], [-8.5, -4.65]], 1, 0.425, 4, 0.57], ['frog', { n: 5, coat: '#5a6e8c' }, 1, [[-8.5, -5.5], [0, -5.5], [8.5, -5.5]], 0, 0.425, 2, 0.82],
  ['fox', { n: 2, coat: '#3f8a7a' }, 3, [[-8.5, 5.65], [0, 5.65], [8.5, 5.65]], 2, 0.425, 3, 0.28], ['hedgehog', { n: 6, coat: '#7a4a5a', basket: 1 }, 2, [[8.5, 6.5], [0, 6.5], [-8.5, 6.5]], 3, 0.425, 2, 0.55], ['mouse', { kid: 1, n: 3, coat: '#e0a93a' }, 2, [[8.5, 6.5], [0, 6.5], [-8.5, 6.5]], 3, 0.425, 2, 0.27]];
const lit = color => new THREE.MeshBasicMaterial({ vertexColors: true, color });
function bridge(kit) {
  const g = new THREE.Group(), w = makeWorld(W, kit, { haze: [60, 900, 0.74], night: '#4a4a86', day: '#cfe3ee', skyN: ['#101a4a', '#363c84', '#8a6a9c'], skyD: ['#4c9be2', '#a6d6f1', '#ffe9c9'], moon: [-0.30, 0.34, -0.9], sun: [-10, 12, 7.5], deep: ['#15244e', '#2f7f9e'] }), win = lit('#ffffff'), o3 = new THREE.Object3D(); w.group.position.y = F0; g.add(w.group);
  const put = (n, x = 0, y = 0, z = 0, up = g, mat = PROP) => { const m = new THREE.Mesh(shape(Q, [n]), mat); m.position.set(x, y, z); up.add(m); return m; };
  const small = halos(W.bulb.map(([x, y, z, k]) => [x, y, z, k]), { reach: 0.0022 }); small.points.position.y = F0; g.add(small.points);
  // what drives: cars in eight lanes, a bus that keeps its own gap, two trains
  const n = kit.light ? 24 : 56, SPAN = 330, road = traffic(Q, g, n), bus = new THREE.Group(); put('bus', 0, 0, 0, bus); put('buswin', 0, 0, 0, bus, win); g.add(bus);
  const trains = [0, 1].map(() => { const t = new THREE.Group(); for (let i = 0; i < 6; i++) { const s = i === 5 ? Math.PI : 0, k = i === 0 || i === 5 ? 0 : 1, c = new THREE.Group(); put('train' + k, 0, 0, 0, c); put('trainwin' + k, 0, 0, 0, c, win); c.position.x = -i * 10.4; c.rotation.y = s; t.add(c); } g.add(t); return t; });
  // what floats: three ferries with their wakes, sails
  const wakeM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: w.u.uT, d: w.u.uDay }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float t, d; varying vec2 v; void main(){ float x = 1. - v.x, y = abs(v.y - .5) * 2., arm = smoothstep(.16, 0., abs(y - .12 - x * .8)), mid = smoothstep(.16 + x * .1, 0., y) * .7, k = (arm + mid) * pow(1. - x, 1.5) * (.75 + .25 * sin(x * 60. + t * 6. + y * 9.)); gl_FragColor = vec4(mix(vec3(.55, .62, .85), vec3(1.), d), k * .8);\n#include <colorspace_fragment>\n}' });
  const boats = [1.7, 1.5, 1.6].map(k => { const b = new THREE.Group(), f = put('ferry', 0, 0, 0, b); put('ferrywin', 0, 0, 0, b, win); const q = new THREE.Mesh(new THREE.PlaneGeometry(26, 11).rotateX(-HP), wakeM); q.position.set(-8.5, 0.12, 0); b.add(q); b.scale.setScalar(k); b.userData.f = f; g.add(b); return b; });
  const sails = [[-30, 62, 0], [18, 104, 1], [64, 76, 2], [120, 120, 0], [-6, 150, 2], [96, 48, 1], [30, -96, 0], [120, -90, 2]].map(([x, z, i]) => { const m = put('sail' + i, x, SEA + 0.1, z); m.scale.setScalar(1.7); m.rotation.y = rnd(x + 40) * TAU; return m; });
  // gulls in the air, one on the wires
  const gulls = flock(g, kit.light ? 6 : 10, { col: '#f4f6fa', wing: '#c4ccd8', beak: '#e8903a', k: 1.25, glide: 1, beat: 6 }), gull = put('gull', 6.0, F0 + 3.99, 8.38), head = put('gullhead', 0.22, 0.40, 0, gull); gull.rotation.y = 2.2; gull.scale.setScalar(1.1);
  const who = [], folk = WALK.slice(0, kit.light ? 5 : 6).map(([k, o, a, inside, b, side, laps, from]) => { const p = person(kit, k, o); g.add(p.g); who.push(p); return walk(p, way(W.roads, a, inside, b, side, F0), LAP / laps, from); }), feet = shades(who); g.add(feet.mesh);
  return { group: g, wall: 7.4, floor: F0, broll: BROLL, far: 1100, exit: 1, cull: w.cull, clear(how = 1) { w.clear(how); gull.visible = how !== 1; },
    apron() { const m = new THREE.InstancedMesh(shape(Q, ['paving']), PROP, 60), o = new THREE.Object3D(); for (let i = 0; i < 60; i++) { o.position.set(-27 + (i % 10) * 6, F0 - 0.012, 12 + Math.floor(i / 10) * 6.08); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.frustumCulled = false; return m; }, // for the winners' stage the paving runs on towards the camera, so nobody ever stands by an open edge
    light: { sky: '#94a0ee', ground: '#5f5a70', amb: 1.0, key: '#ffcf8a', keyK: 34, moon: '#a9b8ff', moonK: 1.15, moonAt: [5, 9, -9], fog: ['#4a4a86', 60, 900], rim: '#b9c6ff', bg: '#363c84' }, day: { sky: '#eaf4ff', ground: '#c0b8ac', amb: 1.5, moon: '#ffecc4', moonK: 2.4, at: [-10, 12, 7.5], fog: '#cfe3ee', bg: '#a6d6f1', lamp: 0.25 },
    update(t, o) {
      const D = o.day || 0, k = { day: D, dim: o.dim, bad: o.bad, cam: o.cam, vh: o.vh }, bt = o.bt ?? t; w.update(t, k); small.tick(t, k); win.color.setRGB(lerp(1, 0.42, D), lerp(1, 0.52, D), lerp(1, 0.64, D));
      road((i, e) => { const l = i % 8, d = l < 4 ? -1 : 1, v = 9.5 + rnd(l + 40) * 3.5, per = Math.ceil(n / 8); e.position.set((mod(t * v + (i >> 3) * SPAN / per + rnd(l + 9) * 20 + rnd(i) * 9, SPAN) - SPAN / 2) * d + 30, F0 - 0.42, laneZ(l)); e.rotation.set(0, d > 0 ? 0 : Math.PI, 0); e.scale.setScalar(l === 1 ? 0.0001 : 1); /* the second lane is the bus's own */ }, D < 0.55); bus.position.set(160 - mod(t * (9.5 + rnd(41) * 3.5) + 60, SPAN) + 35, F0 - 0.42, laneZ(1)); bus.rotation.y = Math.PI;
      const a = mod(t, 34), b = mod(t + 15, 39); trains[0].position.set(230 - a * 16.5, F0 - 0.36, RAIL[0]); trains[0].rotation.y = Math.PI; trains[1].position.set(-170 + b * 16.5, F0 - 0.36, RAIL[1]); trains[0].visible = a < 25; trains[1].visible = b < 28;
      [[0, 34, 4.2, 0], [1, 62, -3.6, 90], [2, -78, 3.9, 160]].forEach(([i, z, v, off]) => { const L = 330, u = mod(t * Math.abs(v) + off, L) / L, x = lerp(-62, 236, v > 0 ? u : 1 - u), q = boats[i], e = Math.min(1, Math.min(u, 1 - u) * 14); q.position.set(x, SEA, z + 12 * Math.sin(u * TAU)); q.rotation.y = (v > 0 ? 0 : Math.PI) - Math.atan2(12 * TAU * Math.cos(u * TAU), 298) * (v > 0 ? 1 : -1); q.scale.setScalar([1.7, 1.5, 1.6][i] * Math.max(0.001, e)); q.userData.f.rotation.x = Math.sin(t * 1.2 + i) * 0.012; });
      sails.forEach((m, i) => { m.position.y = SEA + 0.1 + Math.sin(t * 1.1 + i) * 0.14; m.rotation.z = Math.sin(t * 0.8 + i * 2) * 0.05; m.rotation.x = Math.sin(t * 0.6 + i) * 0.06; });
      gulls.tick(t, (i, q, v) => { const s = (o.bird ?? t) * (0.32 + (i % 3) * 0.05) + (q - t) * (0.32 + (i % 3) * 0.05) + i * 1.7, r = 9 + (i % 4) * 3; v.set(Math.cos(s) * r * 1.5 + (i % 2 ? 10 : -8), 7 + (i % 3) * 2.2 + Math.sin(s * 1.7) * 0.9, 17 + Math.sin(s) * r * 0.45); }); const gt = t % 6.5; head.rotation.y = (ease((gt - 0.6) / 0.2) - ease((gt - 2.2) / 0.2)) * 0.9 - (ease((gt - 3.2) / 0.2) - ease((gt - 5) / 0.2)) * 1.1; head.position.y = 0.40 + (gt > 5.4 && gt < 6 ? Math.abs(Math.sin((gt - 5.4) * 10.5)) * 0.03 : 0);
      for (const p of folk) p(bt); if (kit.light && o.cam) { who.forEach(p => { if (p.g.position.distanceToSquared(o.cam) > 900) p.g.visible = false; }); } feet.tick(); } };
}
const mesh = (n, kit, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(shape(Q, [n]), PROP); m.position.set(x, y, z); m.castShadow = m.receiveShadow = !kit.light; return m; };
bridge.load = async () => { [W, Q] = await Promise.all([world('bridge'), world('bridge-props'), folkReady()]); };
export default Object.assign(bridge, {
  set: {
  table(kit, R) { // fish and chips on a checked cloth, lemonade, field glasses, a folded map
    const g = new THREE.Group(), m = Math.min(1.25, R * 0.52), s = m * 1.12, t = mesh('table', kit); t.scale.set(R / 2.1, 1, R / 2.1); g.add(t);
    const paper = (w, h, draw, x, z, r) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: canvasTex(512, Math.round(512 * h / w), draw) })); q.rotation.set(-HP, 0, r); q.position.set(x, 0.214, z); q.receiveShadow = !kit.light; g.add(q); };
    paper(1.62 * s, 1.24 * s, (c, w, h) => { c.fillStyle = '#fbf8ee'; c.fillRect(0, 0, w, h); const q = w / 12; c.fillStyle = 'rgba(58,110,176,.42)'; for (let i = 0; i < 12; i += 2) c.fillRect(i * q, 0, q, h); for (let i = 0; i * q < h; i += 2) c.fillRect(0, i * q, w, q); }, -0.27 * s, 0.02, 0.16); paper(0.85 * m, 0.6 * m, (c, w, h) => { c.fillStyle = '#e9e2cc'; c.fillRect(0, 0, w, h); c.fillStyle = '#8fbcd4'; c.beginPath(); c.moveTo(0, h * 0.34); c.bezierCurveTo(w * 0.3, h * 0.2, w * 0.6, h * 0.55, w, h * 0.36); c.lineTo(w, h * 0.66); c.bezierCurveTo(w * 0.6, h * 0.85, w * 0.3, h * 0.5, 0, h * 0.68); c.fill(); c.strokeStyle = '#6a6a78'; c.lineWidth = 16; c.beginPath(); c.moveTo(w * 0.46, h * 0.16); c.lineTo(w * 0.54, h * 0.88); c.stroke(); c.strokeStyle = 'rgba(80,80,90,.35)'; c.lineWidth = 3; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(w * i / 4, 0); c.lineTo(w * i / 4, h); c.stroke(); } }, 0.84 * m, -0.4 * m, -0.25);
    const f = mesh('fish', kit, -0.27 * s, 0.216, 0.02 * s); f.scale.setScalar(s); f.rotation.y = -0.12; const b = mesh('binoc', kit, 0.98 * m, 0.212, 0.12 * m); b.rotation.y = 0.4; g.add(f, mesh('bottle', kit, 0.72 * m, 0.212, 0.60 * m), b); g.userData.top = 0.22; return g; },
  stools(kit, at) { const m = new THREE.InstancedMesh(shape(Q, ['stool']), PROP, at.length), o = new THREE.Object3D(); at.forEach(([x, z], i) => { o.position.set(x, 0, z); o.rotation.y = i * 1.3; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = !kit.light; m.frustumCulled = false; return m; },
  lamp(kit) { const g = new THREE.Group(); g.position.y = 4.25; const f = new THREE.Mesh(shape(Q, ['flame']), kit.flame || (kit.flame = new THREE.MeshBasicMaterial({ color: '#ffe2a6' }))), h = halos([[0, 0.0, 0, 1.5]]); h.tick(0, { day: 0.25 }); h.always = 1; g.add(new THREE.Mesh(shape(Q, ['lantern']), PROP), f, h.points); return g; } },
  wear: {
    finn(T) { shirt(T, { c: '#f6f4ec', cuff: '#1f4e86', len: 0.6, on: p => { for (let v = 0.08; v < 0.98; v += 0.13) p.all('#1f4e86', v, v + 0.055); } }); T.kerchief('#d8503c'); beanie(T, '#1f4e86', '#173c69', '#d8503c', 0.255, { z: 0.135, nod: -0.34, up: -0.07 }); }, // the deckhand from the ferry
    wommy(T) { shirt(T, { c: '#e9e6df', cuff: '#c9c4b6', on: p => { p.apron('#8d96a4', '#6a7484', 0.76, 60); for (let i = 0; i < 12; i++) { p.c.fillStyle = ['#aab4c2', '#6a7484', '#c4ccd8'][i % 3]; p.c.beginPath(); p.c.arc(p.X(-52 + rnd(i) * 104), p.Y(0.08 + rnd(i + 9) * 0.8), (6 + rnd(i + 4) * 10) * p.u, 0, TAU); p.c.fill(); } } }); T.hat(HATS.cap('#e9e6df', '#8d96a4', '#6a7484', 0.27), -0.03, { side: -0.04, z: 0.06 }); }, // the bridge painter
    lumi(T) { vest(T, { c: '#f0b93a', edge: '#c98a1c', btn: '#ffffff', shirt: '#eaf6f8', cuff: '#f0b93a', span: 94, side: 64 }); const L = []; P(L, RB(0.13, 0.2, 0.3, 0.03), '#2a2e3a'); cyl(L, 0.085, 0.085, 0.1, '#4a5262', [0.09, 0, 0], [0, 0, HP], 18); cyl(L, 0.06, 0.06, 0.02, '#9fd0e8', [0.145, 0, 0], [0, 0, HP], 18); box(L, 0.06, 0.05, 0.1, '#b9c0cc', [0, 0.12, 0.07]); T.hung(L, 0.84, 0.09, 0.8, '#b5533a', 0.11); }, // the visitor with the camera
    koki(T) { shirt(T, { c: '#d8443c', cuff: '#ffffff', on: p => { for (const s of [1, -1]) { p.line([[s * 58, 0], [s * 58, 1]], '#ffffff', 14); p.line([[s * 68, 0], [s * 68, 1]], '#ffffff', 14); } p.line([[0, 0], [0, 1]], '#8f2a22', 8); p.hem('#ffffff', 0, 0.05); } }); }, // the evening runner
    koda(T) { vest(T, { c: '#f4e04a', edge: '#e07a2a', btn: '#e07a2a', shirt: '#2f3a5a', cuff: '#24304a', on: p => { p.all('#e9eef4', 0.3, 0.38); for (const s of [1, -1]) p.line([[s * 40, 0.3], [s * 40, 1]], '#e9eef4', 20); } }); T.hat(HATS.cap('#2f3a5a', '#24304a', '#f4e04a', 0.27), -0.02); }, // the night watch
    paddy(T) { vest(T, { c: '#f08a2a', edge: '#b5601a', btn: '#e9eef4', shirt: '#4a6b8a', cuff: '#35506e', on: p => { p.all('#f4f0d0', 0.34, 0.42); p.all('#f4f0d0', 0.62, 0.69); } }); hard(T, '#ffd23e', 0.33); }, // the engineer
    kiki(T) { coat(T, { c: '#3a5a8a', edge: '#e9e6df', lapel: '#2c4870', btn: '#f0b93a', belt: '#2c4870', buckle: '#f0b93a' }); overHead(T, { c: '#d8443c', bar: '#2a2e3a', r: 0.12, w: 0.026, back: 0.1, down: 0.46, mic: '#2a2e3a' }); }, // the traffic reporter
    roo(T) { shirt(T, { c: '#5a6a80', cuff: '#404e62', len: 0.62, on: p => { p.line([[0, 0], [0, 1]], '#39455a', 9); p.all('#8a96a8', 0.68, 0.76); for (const s of [1, -1]) { p.line([[s * 12, 1], [s * 34, 0.3]], '#e07a2a', 16); } p.belt('#e07a2a', '#e9eef4', 0.24, 0.09); } }); T.hat(HATS.cap('#5a6a80', '#404e62', '#e07a2a', 0.2), -0.02); }, // the one who climbs the arch, harness on
    wally(T) { shirt(T, { c: '#eaf2f8', cuff: '#2f5d8a', on: p => { p.all('#2f5d8a', 0, 0.4); for (const s of [1, -1]) p.line([[s * 34, 0.38], [s * 36, 1.02]], '#d8a23e', 26); } }); T.tie('#8f2a38'); T.hat(bucket('#2f5d8a', '#d8a23e', 0.21), -0.02, { side: -0.02 }); }, // on the way home from school
    maggie(T) { vest(T, { c: '#7a2a3a', edge: '#e9b83b', btn: '#e9b83b', shirt: '#f3f1ea', cuff: '#7a2a3a' }); scarf(T, '#e9b83b', '#2b3140'); T.hat(HATS.fedora('#2b3140', '#e9b83b', 0.38), -0.06); } // the busker
  }
});
/* a builder's helmet */
function hard(T, c, r) { T.need.head = 1; const L = []; lathe(L, [[r * 1.02, 0], [r * 1.0, 0.1], [r * 0.84, 0.23], [r * 0.5, 0.31], [0.001, 0.335]], c); P(L, RB(r * 1.7, 0.05, 0.1, 0.02), dark(c, 0.86), [0, 0.3, 0]); lathe(L, [[r * 1.0, -0.02], [r * 1.18, -0.02], [r * 1.18, 0.012], [r * 1.0, 0.03]], dark(c, 0.92)); P(L, S(r * 0.6, 18, 10), c, [r * 0.82, 0, 0], [0, 0, -0.16], [0.9, 0.1, 1.15]); return T.hat(L, -0.04); }
