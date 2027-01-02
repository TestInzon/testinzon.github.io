/* podium3d-impostor.js: Impostor's side of the ending (podium3d-side.js).
   The place the group voted for and the clothes of that place, both taken from
   Impostor's own film (impostor-3d/places.js, impostor-3d/wardrobe.js), so a place
   added there has its ending as soon as it is named in VIEW.
   ready(id)            its file, asked for again when the line fails
   room(id)             the place, as podium3d-side.js wants one
   dress(c, id)         puts a character (characters3d.js) in its clothes */
import { THREE, rnd, lerp } from './podium3d-kit.js?v=2';
import { PLACES, B as view, ready as fetchPlace } from './impostor-3d/places.js';
import { dress as wear } from './impostor-3d/wardrobe.js';
import { toon, glowMat } from './impostor-3d/stage.js';
import { setQuality } from './impostor-3d/kit.js';
import { world, shape, PROP } from './impostor-3d/world.js';

/* ---------- the place ---------- */
export const has = id => !!PLACES[id];
/* Every place is a file of its own. A line that fails for a moment is asked again: the ending once stood in another place
   without a word when the file didn't come. Answers whether the place is here. */
export async function ready(id, wait = 700) {
  for (let i = 0; i < 4 && !PLACES[id]; i++) { if (i) await new Promise(r => setTimeout(r, wait * i)); try { await fetchPlace(id); } catch (e) { if (i === 3) console.warn('ending: the place ' + id + ' did not come', e); } }
  return has(id);
}
/* What the film shows of each place from outside: the way there (one of the place's own scenery shots), and the whole place
   celebrating: another view, flown away from it, so that it opens up. sky: where the fireworks open and the balloons rise, in the
   place's own measures: [x, y, z, how wide], and how big one of them is. inside: a room, with walls. A view of our own instead
   of a name: the lens far away and near, what it looks at, how wide it sees, its haze */
export const VIEW = {
  study: { open: 'sky', party: [[-30, 13, -44], [-36, 17, -52], [2, 11, 0], [4, 14, 0], 46, 48, [90, 620]], inside: 1, sky: [10, 27, 26, 44], size: 1 },
  library: { open: 'sky', party: 'lake', inside: 1, sky: [0, 20, -4, 34], size: 1.2 },
  lodge: { open: 'sky', party: [[-20, 6, 36], [-27, 10, 46], [3, 7, 0], [4, 11, 0], 46, 48, [60, 500]], inside: 1, sky: [8, 24, -16, 38], size: 1 },
  train: { open: 'sky', party: 'front', inside: 1, sky: [36, 20, -34, 40], size: 1.2 },
  camp: { open: 'valley', party: 'sky', sky: [4, 14, -34, 40], size: 1.2 },
  bridge: { open: 'city', party: 'sky', sky: [78, 62, -40, 130], size: 3.4 },
  village: { open: 'sky', party: 'valley', sky: [8, 13, -40, 40], size: 1.2 }
};
/* the townsfolk, from the same file as the film's passers-by: they stand, hop and throw their arms up. One drawing for each kind.
   spots: [x, y, z, which way they face (0: to the camera's side)] */
const KINDS = [['fox', 'cap'], ['rabbit'], ['badger', 'cap'], ['mouse', 'bonnet'], ['frog', 'straw'], ['hedgehog']], COAT = ['#5a7396', '#96605c', '#76855a', '#816c99', '#a5844e', '#4f7a78', '#c06a50', '#cc9440'], SCARF = ['#e0b04c', '#c8553d', '#e9dcc2', '#4f8a9a'];
function arms() { // the arms are parts 2 and 3 of the file; they turn about the shoulders
  const m = PROP.clone(); m.clippingPlanes = null; const base = PROP.onBeforeCompile, u = m.userData.u = { t: { value: 0 }, joy: { value: 0 } };
  m.onBeforeCompile = s => { base(s); Object.assign(s.uniforms, { uTm: u.t, uJoy: u.joy });
    const turn = v => `if (bone > 1.5 && bone < 3.5) { float sd = bone < 2.5 ? 1. : -1., ph = instanceMatrix[3].x * 5.1 + instanceMatrix[3].z * 3.7, up = uJoy * clamp(1.5 + .8 * sin(ph), .55, 1.) * (2.45 + .38 * sin(uTm * (8. + sin(ph)) + ph + sd * .6)), cs = cos(-up * sd), sn = sin(-up * sd); ${v} }`;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float bone; uniform float uTm, uJoy;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + turn('objectNormal.yz = vec2(objectNormal.y * cs - objectNormal.z * sn, objectNormal.y * sn + objectNormal.z * cs);')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + turn('vec3 sh = vec3(0., 1.01, .2 * sd), r = transformed - sh; transformed = sh + vec3(r.x, r.y * cs - r.z * sn, r.y * sn + r.z * cs);')); };
  m.customProgramCacheKey = () => 'cheering'; m.dispose = () => {}; return m;
}
let cloth = null;
async function cheering(spots, small, rest) {
  const F = await world('folk'), g = new THREE.Group(), o = new THREE.Object3D(), sets = []; cloth = cloth || arms();
  for (let k = 0; k < 12; k++) { const mine = spots.map((p, i) => [p, i]).filter(([, i]) => i % 12 === k); if (!mine.length) continue;
    if (rest && await rest()) return null;
    const src = shape(F, KINDS[k % 6], [COAT[(k * 3) % 8], SCARF[k % 4]], small), geo = src.clone(); geo.setAttribute('bone', new THREE.BufferAttribute(Float32Array.from(src.userData.bone), 1));
    const im = new THREE.InstancedMesh(geo, cloth, mine.length); im.frustumCulled = false; g.add(im); sets.push([im, mine]); }
  g.tick = (t, joy) => { cloth.userData.u.t.value = t; cloth.userData.u.joy.value = joy; for (const [im, mine] of sets) { mine.forEach(([p, i], n) => {
    const r = rnd(i), a = Math.abs(Math.sin(t * (4.2 + r * 1.6) + r * 9)), kid = i % 5 === 3 ? 0.72 : 1; o.position.set(p[0], p[1] + a * (0.03 + 0.34 * joy * (0.4 + r)), p[2]);
    o.rotation.set(0, p[3] - Math.PI / 2 + Math.sin(t * 1.3 + r * 20) * (0.3 - 0.18 * joy), Math.sin(t * (3 + r) + r * 30) * 0.06 * joy); o.scale.setScalar((1.02 + r * 0.16) * kid); o.updateMatrix(); im.setMatrixAt(n, o.matrix); }); im.instanceMatrix.needsUpdate = true; } };
  return g;
}
export function room(id) {
  return async function (o) {
    setQuality(o.lite ? 0.55 : 0.85);
    const Y = VIEW[id] || { open: 'sky', party: 'bird', sky: [0, 14, -30, 36], size: 1 }, kit = { mat: toon({ rim: 1 }), set: toon({}), ink: null, glow: glowMat(), win: glowMat(), light: !!o.lite }, p = PLACES[id](kit); if (o.rest && await o.rest()) return null; const L = p.light, N = p.day || L, g = new THREE.Group(), all = new THREE.Group(); g.add(all);
    const K = Y.inside ? 1.55 : 1.3, Z0 = Y.inside ? -1.2 : -2.4, Y0 = -p.floor * K - 0.02, put = v => [v[0] * K, v[1] * K + Y0, v[2] * K + Z0];
    p.group.scale.setScalar(K); p.group.position.set(0, Y0, Z0); all.add(p.group);
    const paving = p.apron ? p.apron() : null; if (paving) p.group.add(paving); // ground right up to the camera, where a place has an edge
    /* nothing of the place may stand between the camera and the stage: seen from the front, what is nearer than that is cut away, but for the ground */
    const far = new THREE.Plane(new THREE.Vector3(0, 0, -1), o.front + 2.6), low = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.2);
    p.group.traverse(m => { m.castShadow = false; if (m.isPointLight || m.isSpotLight) m.distance *= K; if (m.isMesh && m.material) for (const q of [].concat(m.material)) if (!q.uniforms && q.side !== THREE.BackSide) { q.clippingPlanes = [far, low]; q.clipIntersection = true; } });
    /* the townsfolk: rows behind the stage, some at its sides, and two blocks before it with a way through the middle */
    const back = [], front = [], n = o.lite ? 10 : Y.inside ? 15 : 24, w = o.half, deep = o.lite ? 2 : 3;
    for (let i = 0; i < n; i++) { const r = i % 2, k = Math.floor(i / 2) - (n / 2 - 1) / 2, x = k * 1.3 + r * 0.6 + (rnd(i) - 0.5) * 0.3; back.push([x, r * 0.3, o.back - 1.1 - r * 1.2 - rnd(i + 5) * 0.4 + Math.abs(x) * 0.07, -x * 0.06]); }
    for (const s of [1, -1]) for (let i = 0; i < (o.lite ? 2 : 4); i++) back.push([s * (w + 3.4 + (i % 2) * 1.1 + rnd(i) * 0.3), 0, -0.8 - Math.floor(i / 2) * 1.5, -s * 0.75]);
    for (const s of [1, -1]) for (let r = 0; r < deep; r++) for (let i = 0; i < (o.lite ? 3 : 4); i++) front.push([s * (o.aisle + i * 1.15 + (r % 2) * 0.45 + (rnd(i + r * 7 + (s + 1) * 9) - 0.5) * 0.3), 0, o.front + 2.5 + (o.lead || 0) + r * 1.35 + rnd(i * 3 + r) * 0.3, Math.PI - s * (0.1 + i * 0.05)]);
    const A = await cheering(back, o.lite, o.rest), B = A && await cheering(front, o.lite, o.rest); if (!B) return null; g.add(A, B); let few = false;
    let was = -1; const mix = (a, b, k, c) => c.set(a).lerp(C2.set(b), k), C2 = new THREE.Color(), shot = name => { const b = Array.isArray(name) ? { ...view(5, ...name.slice(0, 6)), fog: name[6] } : p.broll[name]; return b && { fog: b.fog || [60, 400], d: b.d, away: Array.isArray(name), at: k => { const [a, q, f] = b.at(k); return { p: put(a), q: put(q), f }; } }; };
    return { group: g, clip: true, inside: !!Y.inside, far: (p.far || 160) * K, open: shot(Y.open), party: shot(Y.party), sky: { at: put(Y.sky), wide: Y.sky[3] * K, size: Y.size * K },
      /* how it is looked at: 1 from the front, 2 from behind the stage, 0 from outside; near: whether those before the stage are in the picture */
      view(how, near) { if (how !== was) { was = how; if (p.clear) p.clear(how); far.constant = how === 1 ? o.front + 2.6 : 9e5; if (paving) paving.visible = !!how; A.visible = how === 1 && !few; } B.visible = !!how && near && !few; },
      /* the light of this moment: day 0 to 1, dim 0 to 1 */
      light(S, day, dim) { const k = 1 - 0.55 * dim; mix(L.bg, N.bg, day, S.bg); mix(L.fog[0], N.fog, day, S.fog.color); mix(L.sky, N.sky, day, S.hemi.color); mix(L.ground, N.ground, day, S.hemi.groundColor); S.hemi.intensity = lerp(1.5, 1.9, day) * k; mix(L.key, '#fff1d2', day, S.key.color); S.key.intensity = lerp(1.9, 2.3, day) * k; mix(L.moon, N.moon, day, S.rim.color); S.rim.intensity = lerp(1.9, 1.3, day) * (1 - 0.3 * dim); },
      fog(S, out) { const f = out ? out.fog : [p.light.fog[1], p.light.fog[2]]; S.fog.near = f[0] * K; S.fog.far = f[1] * K; },
      update(t, s) { p.update(t + 40, { calm: false, dim: s.dim, day: s.day, bad: s.bad, bt: t + 40, cam: s.cam.position, vh: s.vh, out: !s.how }); if (p.cull) p.cull(s.cam); if (s.how) { if (A.visible) A.tick(t, s.calm ? 0.4 : s.joy); if (B.visible) B.tick(t + 7, s.calm ? 0.4 : s.joy); } },
      lighter() { few = true; A.visible = B.visible = false; } };
  };
}

/* ---------- the clothes ----------
   The film's own wardrobe, measured and cut on the character as it stands. */
export function dress(c, place, lite) {
  /* standing up, arms out, at the origin: the way the wardrobe measures */
  const at = c.root.parent; c.root.removeFromParent();
  for (const b of Object.values(c.bones)) { b.quaternion.identity(); b.scale.setScalar(1); b.position.copy(b.userData.rest); } c.root.updateMatrixWorld(true);
  const made = wear(c, place, { cloth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), light: !!lite }) || [], gone = c.dispose.bind(c);
  if (at) at.add(c.root);
  c.dispose = () => { for (const d of made) try { d(); } catch (e) {} gone(); };
}
