/* Passers-by, built in Blender (tools/blender/props.py → places3d/folk.w3d): six animals, never one of the ten players and never the
   five faces that may not be used. Each is one mesh that bends at the hips, the shoulders and the neck; placed by time alone. */
import { THREE, HP, rnd } from './stage.js';
import { world, shape, PROP } from './world.js';
const COATS = ['#5a7396', '#96605c', '#76855a', '#816c99', '#a5844e', '#4f7a78'], SCARF = ['#e0b04c', '#c8553d', '#e9dcc2', '#4f8a9a', '#8fae5a', '#d98a9a'], HATS = { fox: 'cap', rabbit: '', badger: 'cap', mouse: 'bonnet', frog: 'straw', hedgehog: '' };
const AT = [[0, 0.46, 0], [0.02, 1.14, 0], [0, 1.01, 0.2], [0, 1.01, -0.2], [0, 0.48, 0.115], [0, 0.48, -0.115]]; let F = null;
export const folkReady = async () => { F = await world('folk'); };
export function person(kit, kind, o = {}) { // o: kid, police, lantern, basket, coat, n
  const n = o.n || 1, parts = [kind, o.police ? 'police' : o.hat ?? HATS[kind], o.lantern ? 'lamp' : o.basket ? 'basket' : ''].filter(Boolean), src = shape(F, parts, [o.police ? '#2d4070' : o.coat || COATS[Math.floor(rnd(n) * 6)], o.police ? '#1b2646' : SCARF[Math.floor(rnd(n + 9) * 6)]], kit.light);
  const g = src.clone(), b = src.userData.bone, si = new Uint8Array(b.length * 4), sw = new Uint8Array(b.length * 4); for (let i = 0; i < b.length; i++) { si[i * 4] = b[i]; sw[i * 4] = 255; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
  const root = new THREE.Group(), bones = AT.map(p => { const q = new THREE.Bone(); q.position.set(...p); return q; }); for (let i = 1; i < 4; i++) { bones[i].position.sub(bones[0].position); bones[0].add(bones[i]); }
  const m = new THREE.SkinnedMesh(g, PROP); m.add(bones[0], bones[4], bones[5]); m.bind(new THREE.Skeleton(bones)); m.castShadow = false; m.frustumCulled = true; root.add(m); const k = o.kid ? 0.68 : 1.02; root.scale.setScalar(k); if (o.kid) { m.scale.set(1.05, 1, 1.05); bones[1].scale.setScalar(1.1); }
  if (o.lantern) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.12, 8), kit.glow2 || (kit.glow2 = new THREE.MeshBasicMaterial({ color: '#ffdf9a' }))); l.position.set(0.05, 0.41 - 1.01, -0.09); bones[3].add(l); }
  const [B, H, A1, A2, L1, L2] = bones, y0 = B.position.y;
  return { g: root, k, sit(reach = 1.1) { L1.rotation.z = 1.45; L2.rotation.z = 1.3; A1.rotation.set(0, 0, reach); A2.rotation.set(0, 0, 0.5); H.rotation.z = -0.06; }, step(d, still, t = 0) { // d: how far they have walked, so feet never slide
    const f = d / (0.95 * k) * Math.PI, s = still ? 0 : 1, w = o.kid ? 0.85 : 0.55, a = Math.sin(f); L1.rotation.z = a * w * s; L2.rotation.z = -a * w * s; A1.rotation.z = -a * w * 0.8 * s; A2.rotation.z = o.lantern || o.basket ? 0.28 + a * 0.08 * s : a * w * 0.8 * s; A1.rotation.x = 0.05; A2.rotation.x = -0.05 - (o.lantern || o.basket ? 0.12 : 0);
    B.position.y = y0 + Math.abs(Math.cos(f)) * (o.kid ? 0.09 : 0.035) * s; B.rotation.x = a * 0.045 * s; B.rotation.y = a * 0.10 * s; H.rotation.y = -a * 0.10 * s + Math.sin(d * 0.7 + n * 3) * 0.28; H.rotation.x = -a * 0.045 * s; H.rotation.z = Math.sin(f * 2) * 0.02 * s; } };
}
/* a way through the place: in by one road, across, out by another. roads: [x, y, z, ...] each, from the square outwards; everybody keeps left; side: how far from the middle */
export function way(roads, a, inside, b, side, y) {
  const L = (i, side) => { const r = roads[i], o = []; for (let k = 0; k < r.length; k += 3) { const j = Math.min(k, r.length - 6), dx = r[j + 3] - r[j], dz = r[j + 5] - r[j + 2], l = Math.hypot(dx, dz); o.push([r[k] - dz / l * side, r[k + 1] + y, r[k + 2] + dx / l * side]); } return o; };
  const c = new THREE.CatmullRomCurve3([...L(a, side).reverse(), ...inside.map(([x, z, up = 0]) => [x, y + up + 0.03, z]), ...L(b, -side)].map(p => new THREE.Vector3(...p)), false, 'centripetal'); c.arcLengthDivisions = 160; return c;
}
export function walk(p, c, round, from) { // round: seconds for the whole way
  const len = c.getLength(), a = new THREE.Vector3(), b = new THREE.Vector3();
  return t => { const u = ((t / round + from) % 1 + 1) % 1, d = u * len; c.getPointAt(u, a); c.getPointAt(Math.min(1, u + 0.006), b); p.g.position.copy(a); if (b.distanceToSquared(a) > 1e-8) p.g.rotation.y = Math.atan2(a.z - b.z, b.x - a.x); p.step(d, false); const e = Math.min(1, Math.min(u, 1 - u) * 40); p.g.visible = e > 0.02; };
}
/* a soft shade under everybody's feet, one draw for all */
export function shades(folk) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 v; void main(){ v = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; void main(){ float d = length(v) * 2.; gl_FragColor = vec4(.05, .04, .10, .5 * (1. - smoothstep(.15, 1., d))); }' }), folk.length), o = new THREE.Object3D(); m.frustumCulled = false; m.renderOrder = 1;
  return { mesh: m, tick() { folk.forEach((p, i) => { o.position.copy(p.g.position); o.position.y += 0.045; o.scale.setScalar(p.g.visible ? p.k : 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; } };
}
const PAINT = ['#c8443c', '#e9e6df', '#3f6e9a', '#d9a23e', '#5a7a62', '#39435a', '#a9b2c0', '#8a5a86', '#f3f1ea', '#5f7a86'];
/* many of one thing, one draw for each of its parts */
export function traffic(Q, g, n) { // Q: the file that holds 'car' and 'cartrim'
  const mk = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; g.add(m); return m; }, c = new THREE.Color(), o = new THREE.Object3D(), beam = new THREE.CircleGeometry(1, 16, -0.36, 0.72); beam.rotateX(-HP); beam.scale(5.2, 1, 4.4); beam.translate(1.3, 0.06, 0);
  const glow = new THREE.BufferGeometry(), V = []; for (const [x, w] of [[1.44, 0], [-1.42, 1]]) for (const z of [0.45, -0.45]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) V.push(x, 0.67 + b * 0.10, z + a * 0.16 * (w ? -1 : 1) * -1); glow.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); glow.setAttribute('color', new THREE.Float32BufferAttribute(V.flatMap((_, i) => i % 3 ? [] : i < 36 ? [1, 0.93, 0.72] : [1, 0.16, 0.12]), 3));
  const body = mk(shape(Q, ['car']), PROP), trim = mk(shape(Q, ['cartrim']), PROP), lamps = mk(glow, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })), beams = mk(beam, new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending })), all = [body, trim, lamps, beams]; for (let i = 0; i < n; i++) body.setColorAt(i, c.set(PAINT[Math.floor(rnd(i + 3) * PAINT.length)]));
  return (put, night) => { for (let i = 0; i < n; i++) { put(i, o); o.updateMatrix(); for (const m of all) m.setMatrixAt(i, o.matrix); } for (const m of all) m.instanceMatrix.needsUpdate = true; lamps.visible = beams.visible = night; };
}
