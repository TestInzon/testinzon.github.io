/* The village square, in a valley of its own: houses and streets down the hill, a river with a stone bridge, a mill, farms, a castle
   and the mountains behind. Built and lit in Blender (tools/blender/village.py and props.py → places3d/); what moves is added here. */
import { THREE, P, S, RB, rod, TAU, HP, specks, rnd, ease, clamp } from './stage.js';
import { lathe, leaf, xf } from './kit.js';
import { FLOOR, B } from './places.js';
import { person, folkReady, way, walk, shades } from './folk.js';
import { flock } from './scenery.js';
import { coat, vest, shirt, cape, only, crown, flower, HATS } from './wardrobe.js';
import { world, makeWorld, halos, smoke, shape, PROP } from './world.js';
let W = null, Q = null; const OWL = [7.83, 4.02, -5.46];
const BROLL = {
  sky: B(5, [-26, 34, 62], [-1, 10, 16], [6, -8, -40], [0, 0, -3], 50, 42),
  valley: B(5, [-9, 13, 13], [-2, 11, 9], [14, -4, -60], [16, -2, -60], 46, 42),
  bird: B(4.4, [-6.5, 21, 3], [-0.5, 20.4, 2.6], [-6.5, -1.9, -3.2], [-0.5, -1.9, -3.2], 42, 42, { bird: 1 }),
  bell: B(3.8, [1.6, 6.6, -9.4], [-0.4, 7.2, -10.6], [-3.6, 6.7, -16.4], [-3.6, 6.9, -16.4], 40, 33),
  walk: B(4.2, [-2.2, -0.75, -4.4], [-0.6, -0.65, -4.4], [1.6, -0.6, -10], [3.6, -0.5, -10], 46, 44, { walk: 59 }),
  street: B(4.4, [2.2, 0.2, -7.4], [3.4, 0.6, -11.6], [6, -1.4, -30], [12, -3, -56], 44, 40, { walk: 62 }),
  owl: B(3.4, [4.4, 1.5, -3.4], [5.0, 1.7, -3.9], [7.8, 2.5, -5.46], [7.8, 2.6, -5.46], 34, 28),
  mill: B(4.6, [-33, 9, -21], [-31, 9.6, -24], [-44, 8, -43], [-43, 8.6, -43], 44, 40),
  window: B(3.6, [8.2, 0.1, -1.6], [8.7, 0.4, -2.6], [10.9, 0.5, -7.6], [11.1, 0.7, -7.7], 44, 38) };
/* who is about: [animal, what they have, the road they come by (0 the bridge, 1 east, 2 west, 3 south), the way across the square, the road they leave by, how far from its middle, how many times in LAP seconds, where they begin]
   All come round again together, and the beginnings were searched for (tests/check-v24120-places.js) so that nobody ever walks into anybody and somebody is always about. */
const LAP = 180;
const WEST = [[-8.4, -3.6], [-6.0, -3.7], [-4.7, -5.4]], EAST = [[9.0, -4.3], [7.4, -4.0], [5.9, -4.6]], back = L => L.slice().reverse(), beside = (L, d) => L.map(([x, z]) => { const r = 1 + d / Math.hypot(x, z); return [x * r, z * r]; }); // past the stalls, and between the well and the cart
const WALK = [['badger', { police: 1, lantern: 1, n: 1 }, 2, [...WEST, [-3.6, -7.8], [-0.4, -9.7]], 0, 0.5, 2, 0.946], ['fox', { n: 2, coat: '#8f5464', basket: 1 }, 1, [EAST[0], EAST[1], [5.5, -4.3], [3.9, -6.9]], 0, 0.5, 2, 0.982], ['mouse', { kid: 1, n: 3, coat: '#c06a50' }, 1, [EAST[0], [7.3, -3.7], [5.2, -3.9], [3.2, -6.6]], 0, 0.45, 2, 0.872],
  ['rabbit', { kid: 1, n: 4, coat: '#4f8794' }, 0, [[-0.6, -8.8], [-3.0, -6.9], ...back(beside(WEST, -0.75))], 2, 0.5, 4, 0.986], ['frog', { kid: 1, n: 5, coat: '#cc9440' }, 0, [[-0.4, -8.2], [-2.6, -6.4], ...back(beside(WEST, -1.0))], 2, 0.45, 4, 0.802], ['hedgehog', { n: 6, coat: '#76855a' }, 3, [[6.4, 6.6], [7.6, 2.0], [7.1, -2.0], [7.6, -3.8], [9.0, -4.3]], 1, 0.4, 2, 0.89],
  ['rabbit', { n: 7, coat: '#816c99', basket: 1 }, 3, [[-6.2, 6.6], [-7.3, 2.4], [-7.3, -1.2], [-8.4, -2.9]], 2, 0.4, 2, 0.595], ['mouse', { n: 8, coat: '#5a7396' }, 0, [[4.3, -8.6], [4.9, -7.0], ...back(EAST)], 1, 0.3, 2, 0.373]];
function village(kit) {
  const g = new THREE.Group(), w = makeWorld(W, kit, {}), o3 = new THREE.Object3D(); w.group.position.y = FLOOR; g.add(w.group);
  const put = (n, x, y, z) => { const m = new THREE.Mesh(shape(Q, [n]), PROP); m.position.set(x, y + FLOOR, z); g.add(m); return m; };
  const bell = put('bell', ...W.bell), mill = put('sails', ...W.mill.slice(0, 3)), owl = put('owl', ...OWL), head = new THREE.Mesh(shape(Q, ['owlhead']), PROP); bell.rotation.y = W.bellry; mill.rotation.order = 'YXZ'; mill.rotation.y = W.mill[3]; mill.scale.setScalar(W.mill[4]); owl.rotation.y = -2.4; owl.scale.setScalar(0.95); head.position.set(0.02, 0.5, 0); owl.add(head);
  const puffs = smoke(W.chim, kit.light ? 5 : 8); puffs.points.position.y = FLOOR; g.add(puffs.points);
  const small = halos(W.bulb.map(([x, y, z, k]) => [x, y, z, k])); small.points.position.y = FLOOR; g.add(small.points);
  const flies = specks(40, [20, 3, 20, FLOOR + 0.3], 0.016, '#d8ff8a', { twinkle: 1, speed: 0.5 }); g.add(flies);
  const lv = new THREE.InstancedMesh(new THREE.CircleGeometry(0.065, 6), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 18), cc = new THREE.Color(); for (let i = 0; i < 18; i++) lv.setColorAt(i, cc.set(['#d98a3a', '#e8b04a', '#8fae4a', '#c8603a'][i % 4])); lv.frustumCulled = false; g.add(lv);
  const birds = flock(g, 9, { k: 1.5, glide: 1 });
  const who = [], folk = WALK.slice(0, kit.light ? 5 : 8).map(([k, o, a, inside, b, side, laps, from]) => { const p = person(kit, k, o); g.add(p.g); who.push(p); return walk(p, way(W.roads, a, inside, b, side, FLOOR), LAP / laps, from); }), feet = shades(who); g.add(feet.mesh);
  return { group: g, wall: 7.6, floor: FLOOR, broll: BROLL, far: 900, cull: w.cull, clear: w.clear,
    light: { sky: '#8f9cf0', ground: '#6a5f6e', amb: 1.0, key: '#ffca80', keyK: 34, moon: '#a9b8ff', moonK: 1.2, moonAt: [5, 9, -9], fog: ['#4a4f8f', 40, 400], rim: '#b9c6ff', bg: '#3a3f8c' }, day: { sky: '#eaf4ff', ground: '#c8ae8c', amb: 1.5, moon: '#ffe9c4', moonK: 2.4, at: [-10, 12, 7.5], fog: '#cfe2ee', bg: '#a6d6f1', lamp: 0.25 },
    update(t, o) {
      const D = o.day || 0, k = { day: D, dim: o.dim, bad: o.bad, cam: o.cam, vh: o.vh }, bt = o.bt ?? t; w.update(t, k); small.tick(t, k); puffs.tick(t, k); flies.visible = D < 0.6; flies.tick(t);
      bell.rotation.z = Math.sin(t * 2.1) * 0.3 * clamp(1 - Math.abs((t % 23) - 1.5) / 5, 0, 1); mill.rotation.z = -t * 0.45;
      const u = t % 9; head.rotation.y = (ease((u - 1) / 0.5) - ease((u - 4) / 0.5)) * 1.1 - (ease((u - 5.5) / 0.5) - ease((u - 8) / 0.5)) * 0.9; head.rotation.x = (ease((u - 2.2) / 0.4) - ease((u - 3.4) / 0.4)) * 0.35;
      for (let i = 0; i < 18; i++) { const q = (t * 0.07 + rnd(i)) % 1; o3.position.set(-10 + q * 20, 4 - q * 5.8 + Math.sin(t + i) * 0.3, -8 + rnd(i + 3) * 4 + Math.sin(t * 0.8 + i * 2) * 0.5); o3.rotation.set(t * 1.3 + i, t + i, i); o3.scale.set(1, 0.5, 1); o3.updateMatrix(); lv.setMatrixAt(i, o3.matrix); } lv.instanceMatrix.needsUpdate = true;
      const T = ((o.bird ?? t) + 1.5) % 24; birds.tick(t, (i, x, a) => { const s = T + (x - t); a.set(-44 + s * 4.3 - Math.ceil(i / 2) * 1.2, 11 + rnd(i + 4) * 0.8 + Math.sin(s * 0.6 + i) * 0.5, -34 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.3); });
      for (const p of folk) p(bt); if (kit.light && o.cam) { const high = o.cam.y > 14; who.forEach(p => { if (p.g.position.distanceToSquared(o.cam) > 900) p.g.visible = false; }); owl.visible = bell.visible = !high; } feet.tick(); } }; // from high above a phone leaves out what is too small to see
}
village.load = async () => { [W, Q] = await Promise.all([world('village'), world('village-props'), folkReady()]); };
/* the table, its supper, the stools and the lantern, all from the workshop too */
const mesh = (n, kit, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(shape(Q, [n]), PROP); m.position.set(x, y, z); m.castShadow = m.receiveShadow = !kit.light; return m; };
export default Object.assign(village, {
  set: {
  table(kit, R) { const g = new THREE.Group(), s = Math.min(1.2, R * 0.5), t = mesh('table', kit); t.scale.set(R / 2.1, 1, R / 2.1); const r = mesh('runner', kit, 0, 0.205, 0); r.scale.set(R * 1.5, 1, 0.86 * s); r.castShadow = false; g.add(t, r, mesh('supper', kit, -0.42 * s, 0, 0), mesh('posy', kit, 0.02, 0.212, -0.22 * s)); [[0.42, 0.18], [0.6, -0.05], [0.36, -0.12]].forEach(([x, z], i) => g.add(mesh('apple' + i, kit, x * s, 0.212, z * s))); g.userData.top = 0.22; return g; },
  stools(kit, at) { const m = new THREE.InstancedMesh(shape(Q, ['stool']), PROP, at.length), o = new THREE.Object3D(); at.forEach(([x, z], i) => { o.position.set(x, 0, z); o.rotation.y = i * 1.3; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = !kit.light; m.frustumCulled = false; return m; },
  lamp(kit) { const g = new THREE.Group(); g.position.y = 4.25; const f = new THREE.Mesh(shape(Q, ['flame']), kit.flame || (kit.flame = new THREE.MeshBasicMaterial({ color: '#ffe2a6' }))), h = halos([[0, 0.3, 0, 1.5]]); h.tick(0, { day: 0.25 }); h.always = 1; g.add(new THREE.Mesh(shape(Q, ['lantern']), PROP), f, h.points); return g; } },
  /* what each of the ten wears here */
  wear: {
    finn(T) { coat(T, { c: '#f2b632', edge: '#d18f16', lapel: '#d9a022', btn: '#1874b4', top: 26, bottom: 14 }); T.hat(HATS.sou('#f2b632', '#1874b4', 0.33), -0.075, { z: 0.14, nod: -0.36 }); }, // the fisherman
    wommy(T) { shirt(T, { c: '#b43c2e', cuff: '#7d2419', on: p => { p.check('#7d2419', 22, 0.55); p.apron('#8a5a34', '#5f3b1f', 0.74); } }); T.kerchief('#6fae45'); }, // the woodcutter
    lumi(T) { shirt(T, { c: '#fff3df', cuff: '#ff7aa2', on: p => { p.apron('#ff9db5', '#e8658a', 0.7, 54); only(94, '#e8658a')(p); } }); T.bow('#e8658a', '#d81b60', 0.93, 1.1); crown(T); }, // the flower seller
    koki(T) { coat(T, { c: '#1f5f94', edge: '#fee23d', lapel: '#174a75', btn: '#fee23d', belt: '#8a6010', buckle: '#fee23d', cut: 0.15 }); const L = []; lathe(L, [[0.001, 0.1], [0.05, 0.09], [0.075, 0.0], [0.115, -0.08], [0.1, -0.085], [0.001, -0.06]], '#f0b92c'); P(L, S(0.03, 10, 8), '#8a6010', [0, -0.09, 0]); T.front(L, 0.5, 0.1, { k: 0.8 }); }, // the town crier, with his bell
    koda(T) { cape(T, '#6f8f5f', '#4d6e4b'); const L = []; for (const s of [1, 0, -1]) { const F = [], H = []; leaf(F, [0, -0.1, 0], [HP, 0, 0], 0.1, '#a9cf8f', '#5f8a4c'); xf(H, F, [0, 0, 0], [0, HP, 0]); xf(L, H, [s ? 0.012 : 0.03, 0, 0], [-s * 0.55, 0, 0]); } P(L, S(0.035, 10, 8), '#e4c15a', [0.05, 0, 0]); T.front(L, 0.9, 0.09); }, // the herbalist
    paddy(T) { vest(T, { c: '#3b7fa6', edge: '#275c7a', btn: '#f2c230', shirt: '#f1e6d2', cuff: '#d9c6a2' }); T.kerchief('#c0392b'); T.hat(HATS.boater('#e8cd8a', '#c0392b', 0.42), -0.03); }, // the ferryman
    kiki(T) { coat(T, { c: '#2d5f9e', edge: '#f1d9a0', lapel: '#224a7d', btn: '#ffd76a', on: p => p.line([[-70, 1], [52, 0.2]], '#7a4a26', 26) }); const L = []; P(L, RB(0.12, 0.24, 0.3, 0.04), '#8f5a30'); P(L, RB(0.13, 0.1, 0.31, 0.04), '#7a4a26', [0, 0.07, 0]); P(L, RB(0.05, 0.05, 0.06, 0.012), '#ffd76a', [0.06, 0.03, 0]); T.pin('hips', L, T.fit.at(0.26, 56, 0.1), [0, -56 / 360 * TAU, 0]); T.bow('#f1d9a0', '#d8b46a', 0.95, 0.9); }, // the night post, with a satchel
    roo(T) { shirt(T, { c: '#d9b98a', cuff: '#a8652f', on: p => p.apron('#5b4030', '#3c2a1f', 0.76, 56) }); T.kerchief('#c8552b'); }, // the blacksmith
    wally(T) { shirt(T, { c: '#fff6e4', cuff: '#ffd23e', on: p => { p.stripes('#f1dfb4', 14, 4); p.apron('#ffe08a', '#e2a33b', 0.74, 52); } }); T.kerchief('#e2a33b'); T.hat(HATS.baker('#fffaf0', '#f1e3c6', 0.17), -0.03); }, // the baker
    maggie(T) { shirt(T, { c: '#4a2f63', cuff: '#e9b83b', len: 0.4, on: p => { p.hem('#e9b83b', 0, 0.04); p.line([[0, 0], [0, 1]], '#e9b83b', 8); p.shape([[-62, 1.03], [-54, 0.8], [-30, 0.7], [-12, 0.76], [0, 0.66], [12, 0.76], [30, 0.7], [54, 0.8], [62, 1.03]], '#fbfaf4'); p.line([[-54, 0.8], [-30, 0.7], [-12, 0.76], [0, 0.66], [12, 0.76], [30, 0.7], [54, 0.8]], '#d9d3c0', 4); } }); T.ring(0.97, 0.06, '#fbfaf4', { out: 0.02 }); const L = []; P(L, S(0.045, 12, 10), '#e9b83b', [0, 0, 0], [0, 0, 0], [0.6, 1, 1]); T.front(L, 0.9, 0.07); } // the chapel singer
  }
});
