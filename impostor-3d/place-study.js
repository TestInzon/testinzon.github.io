/* The detective's room: two floors above a rainy street, with the case board, the fire and the great window, and the old town round
   the house, all one world: the window looks down on the very street from which one looks in on the table. Built and lit in Blender
   (tools/blender/places/study.py and sets.py → places3d/); what moves is added here: the fire, the clock, the record, a moth, the
   rain, the door when somebody comes, cars, and who is about in the street. */
import { THREE, TAU, HP, toon, canvasTex, shaft, specks, rnd, clamp, lerp } from './stage.js';
import { FLOOR, B, flicker } from './places.js';
import { person, folkReady, way, walk, shades, traffic } from './folk.js';
import { coat, vest, HATS, glasses, monocle, visor } from './wardrobe.js';
import { world, makeWorld, halos, smoke, shape, PROP, flames } from './world.js';
let W = null, Q = null; const A = 7.8 + 0.8, ST = FLOOR - 7.4, DX = -2.4;
const TOWN = { fog: [90, 620] };
const BROLL = {
  sky: B(5, [-26, 27, -31], [-9.5, 6.6, -21.6], [0, 3, -9], [0, 1.5, -8], 46, 42, TOWN),
  bird: B(4.4, [-13, 21, -17.5], [-4, 20, -17.5], [-13, -9, -17.4], [-4, -9, -17.4], 44, 44, TOWN),
  street: B(4.2, [-15.5, -7.6, -20.4], [-13.2, -7.5, -20.0], [2, -5.6, -12], [5, -5.0, -11.4], 50, 46, { fog: [90, 620], walk: 5 }),
  clock: B(3.6, [-3.0, 1.5, -2.6], [-3.8, 1.8, -3.6], [-5.6, 1.7, -8.0], [-5.7, 2.1, -8.0], 46, 38, { lit: 1 }),
  fire: B(3.6, [3.2, 0.6, 3.6], [3.6, 0.4, 2.8], [7.8, -0.3, 1.0], [8, -0.5, 1.2], 42, 36, { lit: 1 }),
  board: B(3.8, [-3.6, 2.3, 2.0], [-3.9, 2.5, -0.2], [-8.4, 2.4, 1.4], [-8.4, 2.5, -0.9], 46, 42, { lit: 1 }),
  window: B(4, [2.1, 1.75, -3.0], [1.2, 1.7, -3.2], [-0.8, 1.9, -9], [-0.6, 1.9, -9], 50, 44, { lit: 1, fog: [90, 620] }) };
/* who is about: as in place-village.js; the ways here: 0 out by the door to the landing, 1 and 2 our pavement to the right and left, 3 and 4 the one across the road */
const LAP = 180, S = ST - FLOOR + 0.17;
const ROUND = [[-2.4, 7.0], [0.4, 5.9], [4.2, 5.2], [6.3, 2.6], [6.4, -0.6], [5.5, -4.3], [2.6, -5.8], [-2.6, -5.8], [-5.5, -4.3], [-6.4, -0.6], [-5.6, 2.8], [-4.3, 5.3], [-2.9, 6.9]]; // round the room, beside the stools
const WALK = [['hedgehog', { n: 6, coat: '#7a4a5a', basket: 1 }, 0, ROUND, 0, 0.36, 3, 0.9], ['mouse', { kid: 1, n: 3, coat: '#c08a3a' }, 0, ROUND, 0, 0.36, 3, 0.38], ['badger', { police: 1, lantern: 1, n: 1 }, 1, [], 2, 0.8, 1, 0.43],
  ['rabbit', { n: 8, coat: '#5a6e9a', umbrella: '#c8503c' }, 2, [], 1, 0.8, 1, 0.49], ['fox', { n: 2, coat: '#3f6b8a', umbrella: '#e0b040' }, 3, [], 4, 0.6, 1, 0.04], ['frog', { n: 5, coat: '#a8506a', umbrella: '#4a8a9a' }, 4, [], 3, 0.6, 1, 0.8]];
/* rain: thin strokes that fall round the lens, and none under a roof */
function rain(g, n) {
  const P = new Float32Array(n * 6), E = new Float32Array(n * 2); for (let i = 0; i < n; i++) for (const k of [0, 1]) { P.set([rnd(i), rnd(i + 0.3), rnd(i + 0.6)], i * 6 + k * 3); E[i * 2 + k] = k; } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('e', new THREE.BufferAttribute(E, 1)); const u = { t: { value: 0 }, c: { value: new THREE.Vector3() }, k: { value: 1 } };
  const m = new THREE.LineSegments(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `attribute float e; uniform float t; uniform vec3 c; varying float a; void main(){ vec3 b = vec3(34., 22., 34.), p = position * b; p.y -= t * (15. + 5. * position.x); p.x -= t * 1.4; p = mod(p - c, b) - b * .5 + c; p += e * vec3(.045, .62, 0.);
    vec4 q = viewMatrix * vec4(p, 1.); bool dry = abs(p.x) < 9.4 && abs(p.z) < 9.4 && p.y < 11. || p.x > -5.3 && p.x < .5 && p.z > 9. && p.z < 13.4 && p.y < 6.; a = smoothstep(.8, 4., -q.z) * (1. - smoothstep(12., 17., -q.z)) * (.55 + .45 * e); gl_Position = dry ? vec4(2., 2., 2., 1.) : projectionMatrix * q; }`, fragmentShader: 'uniform float k; varying float a; void main(){ gl_FragColor = vec4(.74, .82, 1., a * .42 * k); }' })); m.frustumCulled = false; m.renderOrder = 4; g.add(m);
  return { tick(t, cam, k) { u.t.value = t % 400; u.k.value = k; m.visible = k > 0.02; if (cam) u.c.value.copy(cam); } };
}
function study(kit) {
  const g = new THREE.Group(), w = makeWorld(W, kit, { haze: [34, 330, 0.80], night: '#4a4c86', day: '#cfe2ee', skyN: ['#10183c', '#2f3a76', '#6a5f9c'], skyD: ['#5aa6e6', '#b2daf1', '#ffe6c4'], moon: [0.18, 0.36, -0.9], sun: [-7, 10, -9] }); w.group.position.y = FLOOR; g.add(w.group);
  const put = (n, x = 0, y = 0, z = 0, up = g) => { const m = new THREE.Mesh(shape(Q, [n]), PROP); m.position.set(x, up === g ? y + FLOOR : y, z); up.add(m); return m; }, [fx, fy, fz] = W.fire;
  const puffs = smoke(W.chim, kit.light ? 5 : 8); puffs.points.position.y = FLOOR; g.add(puffs.points); const small = halos(W.bulb); small.points.position.y = FLOOR; g.add(small.points);
  // the fire and its light, sparks
  const tong = flames(9); tong.mesh.position.set(fx + 0.12, FLOOR + fy, fz); tong.mesh.scale.set(0.8, 0.98, 1.55); g.add(tong.mesh); const glow = kit.light ? null : new THREE.PointLight('#ff8a3c', 16, 10, 1.6); if (glow) { glow.position.set(fx - 1.2, FLOOR + 1.2, fz); g.add(glow); }
  const sparks = specks(kit.light ? 20 : 36, [0.7, 2.0, 1.3, FLOOR + 0.4], 0.011, '#ffb13a', { twinkle: 1, speed: 1.3 }); sparks.position.set(fx, 0, fz); g.add(sparks); const dust = specks(kit.light ? 50 : 90, [9, 5, 9, -1], 0.006, '#ffe2ae', { k: 0.5, speed: 0.12 }); g.add(dust);
  const ray = shaft(1.6, 3.6, 9.5, '#ffe2a8', 0); ray.position.set(0, 4.3, -A + 0.5); ray.rotation.x = -1.0; g.add(ray); // the sun through the great window
  // the tall clock, the record, the moth round the lamp
  const [cx, cy, cz] = W.clock, h1 = put('hand0', cx, cy, cz + 0.03), h2 = put('hand1', cx, cy, cz + 0.045), pend = put('pend', cx, cy - 0.95, cz - 0.08), disc = put('disc', ...W.disc);
  const moth = put('moth'), wa = put('wing', 0.02, 0.01, 0, moth), wb = put('wing', -0.02, 0.01, 0, moth); wb.scale.x = -1;
  // the door: frosted glass with the house number, and it opens for whoever comes
  const leaf = new THREE.Group(); leaf.position.set(DX + 1.1, FLOOR, A - 0.10); put('door', 0, 0, 0, leaf); g.add(leaf);
  const gl = canvasTex(256, 320, (c, w, h) => { c.fillStyle = '#f7d58c'; c.fillRect(0, 0, w, h); const q = c.createLinearGradient(0, 0, w, h); q.addColorStop(0, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(190,120,40,.35)'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2114'; c.font = '100px Bangers,sans-serif'; c.textAlign = 'center'; c.fillText('13', w / 2, 150); c.strokeStyle = '#3a2114'; c.lineWidth = 7; c.beginPath(); c.arc(w / 2 - 6, 216, 26, 0, TAU); c.moveTo(w / 2 + 13, 236); c.lineTo(w / 2 + 34, 260); c.stroke(); });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 2.24), new THREE.MeshBasicMaterial({ map: gl })), back = new THREE.Mesh(pane.geometry, new THREE.MeshBasicMaterial({ color: '#d9b06a' })); pane.position.set(1.10, 3.45, 0.0); back.position.copy(pane.position); back.rotation.y = Math.PI; leaf.add(pane, back);
  // outside: rain, cars, people under umbrellas
  const wet = rain(g, kit.light ? 420 : 1100), n = kit.light ? 6 : 10, road = traffic(Q, g, n);
  const who = [], folk = WALK.slice(0, kit.light ? 5 : 6).map(([k, o, a, inside, b, side, laps, from]) => { const p = person(kit, k, o); g.add(p.g); who.push(p); if (o.umbrella) { const m = new THREE.Mesh(shape(Q, ['umbrella'], [o.umbrella, o.umbrella]), PROP); m.position.set(0.30, 1.98, 0.22); m.rotation.z = 0.20; p.g.add(m); p.roof = m; p.arm = p.g.children[0].skeleton.bones[2]; } return walk(p, way(W.roads, a, inside, b, side, FLOOR), LAP / laps, from); }), feet = shades(who); g.add(feet.mesh);
  let stage = false;
  return { group: g, wall: 6.9, floor: FLOOR, broll: BROLL, far: 700, cull(cam) { const p = cam.position; w.parts.skin.userData.away = stage || Math.abs(p.x) < A && Math.abs(p.z) < A && p.y < 7.8; w.cull(cam); }, clear(how = 1) { w.clear(how); stage = !!how; /* the winners' stage is seen from inside */ leaf.visible = how !== 1; },
    light: { sky: '#9aa0dc', ground: '#6a3f34', amb: 0.9, key: '#ffd79a', keyK: 34, moon: '#8fa6ff', moonK: 0.85, moonAt: [0.6, 5.5, -9], fog: ['#4a4c86', 60, 500], rim: '#a9bcff', bg: '#2f3a76' }, day: { sky: '#e9f2ff', ground: '#c99a78', amb: 1.4, moon: '#ffe9c4', moonK: 1.9, at: [-7, 10, -9], fog: '#cfe2ee', bg: '#b2daf1', lamp: 0.62 },
    update(t, o) {
      const D = o.day || 0, k = { day: D, dim: o.dim, bad: o.bad, cam: o.cam, vh: o.vh }, bt = o.bt ?? t; w.update(t, k); small.tick(t, k); puffs.tick(t, k); sparks.tick(t); dust.tick(t); tong.tick(t); if (glow) glow.intensity = 16 * flicker(t, 2) * (1 - 0.5 * (o.dim || 0)) * (1 - 0.35 * D);
      ray.material.uniforms.a.value = 0.20 * D; ray.visible = D > 0.02; pend.rotation.z = Math.sin(t * Math.PI) * 0.11; h2.rotation.z = -t * 0.02 - 0.3; h1.rotation.z = -1.4; disc.rotation.y = -t * 3.4; moth.visible = !o.calm; moth.position.set(Math.cos(t * 1.9) * (0.80 + 0.2 * Math.sin(t * 3.1)), 2.62 + 0.25 * Math.sin(t * 2.7), Math.sin(t * 1.9) * 0.85); moth.rotation.y = -t * 1.9; wa.rotation.z = Math.sin(t * 40) * 0.9; wb.rotation.z = -wa.rotation.z;
      wet.tick(t, o.cam, 1 - D); road((i, e) => { const d = i % 2 ? -1 : 1, v = 6.2 + rnd(i % 2 + 40) * 1.4, x = ((t * v + (i >> 1) * 240 / Math.ceil(n / 2) + rnd(i) * 16) % 240 + 240) % 240 - 120; e.position.set(x * d, ST + 0.02, d > 0 ? -18.9 : -15.3); e.rotation.set(0, d > 0 ? 0 : Math.PI, 0); e.scale.setScalar(1.12); }, D < 0.55);
      let near = 9; for (const p of folk) p(bt); who.forEach((p, i) => { if (i < 2 && p.g.visible) near = Math.min(near, Math.hypot(p.g.position.x - DX, p.g.position.z - A - 0.2)); if (p.roof) { p.roof.visible = D < 0.5; if (p.roof.visible) p.arm.rotation.set(-0.1, 0, 2.1); } if (kit.light && o.cam && p.g.position.distanceToSquared(o.cam) > 1600) p.g.visible = false; }); const op = clamp((2.6 - near) / 1.1, 0, 1), e = op * op * (3 - 2 * op); leaf.rotation.y = Math.PI + e * 1.5; feet.tick(); } };
}
const mesh = (n, kit, x = 0, y = 0, z = 0, r = 0) => { const m = new THREE.Mesh(shape(Q, [n]), PROP); m.position.set(x, y, z); m.rotation.y = r; m.castShadow = m.receiveShadow = !kit.light; return m; };
study.load = async () => { [W, Q] = await Promise.all([world('study'), world('study-props'), folkReady()]); };
export default Object.assign(study, { set: {
  table(kit, R) { // a case spread out: the map of the town with the way somebody took, notes, photos, a magnifying glass, tea
    const g = new THREE.Group(), s = Math.min(1.25, R * 0.52), T = 0.214, t = mesh('table', kit); t.scale.set(R / 2.1, 1, R / 2.1); g.add(t); const paper = (w, h, draw, x, z, rot, lift = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon({ map: canvasTex(512, Math.round(512 * h / w), draw) })); m.rotation.set(-HP, 0, rot); m.position.set(x, T + lift, z); m.receiveShadow = !kit.light; g.add(m); };
    paper(1.75 * s, 1.25 * s, (c, w, h) => { c.fillStyle = '#e6d3a8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9ae78'; c.lineWidth = 3; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(w * i / 4, 0); c.lineTo(w * i / 4, h); c.stroke(); } c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); c.strokeStyle = '#8fb3c4'; c.lineWidth = 26; c.beginPath(); c.moveTo(0, h * 0.72); c.bezierCurveTo(w * 0.3, h * 0.5, w * 0.55, h * 0.98, w, h * 0.62); c.stroke(); c.strokeStyle = '#a88c5c'; c.lineWidth = 4; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(rnd(i) * w, 0); c.lineTo(rnd(i + 20) * w, h); c.stroke(); c.beginPath(); c.moveTo(0, rnd(i + 40) * h); c.lineTo(w, rnd(i + 60) * h); c.stroke(); } c.strokeStyle = '#c23a34'; c.lineWidth = 7; c.setLineDash([16, 12]); c.beginPath(); c.moveTo(w * 0.2, h * 0.75); c.lineTo(w * 0.42, h * 0.3); c.lineTo(w * 0.74, h * 0.4); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(w * 0.74, h * 0.4, 22, 0, TAU); c.stroke(); }, 0, 0, 0.12);
    paper(0.5, 0.62, (c, w, h) => { c.fillStyle = '#f6efe0'; c.fillRect(0, 0, w, h); c.fillStyle = '#8a7f98'; for (let i = 0; i < 9; i++) c.fillRect(50, 60 + i * 58, w - 100 - rnd(i) * 160, 12); }, -0.75 * s, -0.42 * s, 0.5, 0.004);
    const pot = mesh('teapot', kit, -0.86 * s, T, 0.24 * s, 2.6); pot.scale.setScalar(0.8); g.add(pot, mesh('loupe', kit, 0.40 * s, T, 0.26 * s, -0.4), mesh('photos', kit, 0.92 * s, T, -0.42 * s, -0.3)); for (const [x, z, r] of [[-0.62, 0.72, 0.6], [0.98, 0.52, 2.2], [-0.30, -0.98, 4]]) { const c = mesh('cup', kit, x * s, T, z * s, r); g.add(c); } g.userData.top = 0.22; return g; },
  stools(kit, at) { const m = new THREE.InstancedMesh(shape(Q, ['stool']), PROP, at.length), o = new THREE.Object3D(); at.forEach(([x, z], i) => { o.position.set(x, 0, z); o.rotation.y = i * 1.3; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = !kit.light; m.frustumCulled = false; return m; },
  lamp(kit) { const g = new THREE.Group(); g.position.y = 4.25; const f = new THREE.Mesh(shape(Q, ['flame']), kit.flame || (kit.flame = new THREE.MeshBasicMaterial({ color: '#ffe2a6' }))); g.add(new THREE.Mesh(shape(Q, ['lantern']), PROP), f); return g; } },
  wear: {
    finn(T) { coat(T, { c: '#1f4e86', edge: '#e9f1fb', lapel: '#173c69', btn: '#ffd76a' }); T.tie('#e8574a'); T.hat(HATS.fedora('#1f4e86', '#ffffff', 0.36), -0.032, { z: 0.155, nod: -0.4 }); }, // harbour detective
    wommy(T) { coat(T, { c: '#4f6b3a', edge: '#c9a45c', lapel: '#3d5530', btn: '#6b4226', on: p => p.check('#5f7d47', 20, 0.45) }); T.tie('#c9a45c'); T.hat(HATS.cap('#4f6b3a', '#3d5530', '#c9a45c', 0.27), -0.03, { side: -0.04, z: 0.06 }); }, // bush inspector, the leaf left free
    lumi(T) { vest(T, { c: '#167a72', edge: '#0f5a54', btn: '#ffd76a', shirt: '#eaf6f2', cuff: '#ff7aa2', span: 94, side: 64 }); T.bow('#ff7aa2', '#d81b60', 0.93, 1.1); T.hat(HATS.beret('#167a72', 0.33), -0.05, { side: -0.12, roll: 0.24 }); }, // reef investigator, the shell left free
    koki(T) { coat(T, { c: '#35506e', edge: '#fee23d', lapel: '#263c54', btn: '#fee23d', top: 40, cut: 0.15 }); glasses(T, '#d9a514'); }, // sharp-eyed, the crest and scarf left free
    koda(T) { coat(T, { c: '#3a3f4b', edge: '#59606e', lapel: '#2b2f39', btn: '#a9cf8f', on: p => p.stripes('#4d5463', 9, 3) }); T.tie('#7fae62'); T.hat(HATS.bowler('#3a3f4b', '#7fae62', 0.27), -0.04); }, // gentleman sleuth
    paddy(T) { coat(T, { c: '#c89f63', edge: '#a87f45', lapel: '#b38a4f', btn: '#5a3a22', belt: '#8a6434', buckle: '#e8c871' }); T.tie('#3b7fa6'); T.hat(HATS.fedora('#c89f63', '#3b7fa6', 0.43), -0.05); }, // the trench coat, for a rainy river
    kiki(T) { coat(T, { c: '#6d3a1f', edge: '#4a90e2', lapel: '#54290f', btn: '#ffd76a' }); T.bow('#4a90e2', '#2d6cb5', 0.95, 1.1); monocle(T); }, // chestnut coat, the crest left free
    roo(T) { vest(T, { c: '#b5482a', edge: '#8c3219', btn: '#ffd76a', shirt: '#f1e6d2', cuff: '#d9c6a2' }); T.bow('#2f5d3a', '#1f4229', 0.95); visor(T, '#2f5d3a', '#3f8a50'); }, // outback reporter
    wally(T) { vest(T, { c: '#e2a33b', edge: '#b97a1c', btn: '#7a3218', shirt: '#f4e3bd', cuff: '#e2a33b' }); T.bow('#8b2e1e', '#641c10', 0.95); T.hat(HATS.fedora('#8b4a26', '#ffd23e', 0.2), -0.02, { side: -0.03 }); }, // the keen apprentice
    maggie(T) { coat(T, { c: '#f3f1ea', edge: '#1f2226', lapel: '#2f353d', btn: '#e9b83b' }); T.tie('#e9b83b'); T.hat(HATS.fedora('#f3f1ea', '#2f353d', 0.41), -0.06); } // black and white, like her feathers
  }
});
