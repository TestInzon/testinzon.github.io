/* mountain-top.js: what stands on the flat top of the Mountain (mountain-world.js): the hall seen from outside, the spring,
   and the tree of life with its twelve fruits. Hall and trunk were built and lit in Blender (tools/blender/mountain/).
     top({ lite })   a promise of { group, tick(t), doors(k), LIFE, HALL } ; y = 0 is the flat top's own ground
     lifeTree(o)     a promise of the tree alone, standing at 0, about 8.5 high, its fruits towards +z */
import { THREE, TAU, HP, P, merge, soft, flags, rnd, clamp } from './podium3d-kit.js?v=2';
import { baked, leafTree } from './place-kit.js';
export const LIFE = { x: -7.6, z: 7.4 }, HALL = { z: -4.6, front: 4.5, floor: .82 };
/* each fruit a colour of its own; neighbours are chosen so that no two like colours hang side by side */
export const FRUITS = ['#c5295c', '#77c1df', '#f7d147', '#20237a', '#65af48', '#da6a34', '#3b65a2', '#98c6b6', '#721d81', '#d89735', '#48a0e3', '#429457'];
const HANG = [[-1.55, 6.75], [0.1, 7.25], [1.75, 6.7], [-3.15, 5.35], [-1.5, 5.2], [0.2, 5.75], [1.85, 5.15], [3.3, 5.3], [-2.45, 3.95], [-0.8, 3.85], [0.95, 3.9], [2.6, 3.95]], FLAT = .86;
const BALLS = [[0, 5.5, -.5, 2.2], [-2.2, 4.7, -.3, 1.65], [2.3, 4.7, -.3, 1.65], [-1.2, 6.5, -.4, 1.5], [1.3, 6.45, -.4, 1.5], [0, 7.3, -.6, 1.25], [-3.4, 4.35, -.4, 1.1], [3.5, 4.4, -.4, 1.1], [-1.6, 3.95, .3, 1.05], [1.7, 3.95, .3, 1.05], [0, 4.4, .6, 1.25], [-2.7, 5.7, -.5, 1.1], [2.8, 5.7, -.5, 1.1], [0, 5.9, .7, 1.2], [-1.9, 5.4, .6, 1.0], [1.95, 5.35, .6, 1.0]];   // as in tools/blender/mountain/life.py
const skin = (x, y) => BALLS.reduce((z, b) => { const q = b[3] ** 2 - (x - b[0]) ** 2 - ((y - b[1]) / FLAT) ** 2; return q > 0 ? Math.max(z, b[2] + Math.sqrt(q)) : z; }, 0);
export async function lifeTree({ lite } = {}) {
  const o = new THREE.Group(), trunk = await baked('mountain/life', { least: .46 }); o.add(trunk.hall);
  const crown = leafTree({ balls: BALLS, n: lite ? 5200 : 15000, size: lite ? .46 : .30, low: '#6f9a94', high: '#fdfffb', seed: 5 }); o.add(crown);
  /* a fruit: round, a little narrower below, a dent where its stem goes in. It has light of its own, so that it keeps its colour in the shade */
  const body = new THREE.LatheGeometry([[0, -.92], [.30, -.86], [.62, -.62], [.88, -.22], [.95, .18], [.84, .56], [.56, .80], [.26, .80], [.06, .66], [0, .60]].map(q => new THREE.Vector2(q[0] * .47, q[1] * .47)), lite ? 16 : 28); body.translate(0, -.42, 0);
  const fm = new THREE.ShaderMaterial({ vertexShader: 'varying vec3 n, w, c; void main(){ c = instanceColor; mat4 m = modelMatrix * instanceMatrix; n = mat3(m) * normal; w = (m * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }', fragmentShader: `varying vec3 n, w, c; void main(){ vec3 N = normalize(n), v = normalize(cameraPosition - w), s = vec3(.46, .60, .58); float d = max(0., dot(N, s)), f = pow(1. - max(0., dot(N, v)), 3.), h = pow(max(0., dot(N, normalize(s + v))), 90.);
      vec3 o = c * (.56 + .62 * d + .16 * N.y) + c * vec3(.75, .85, 1.) * f * .40 + h * .75 + .05 * f; gl_FragColor = vec4(o, 1.);\n#include <colorspace_fragment>\n}` });
  const S = []; { const c = new THREE.CatmullRomCurve3([[0, -.10, 0], [.02, .08, 0], [.07, .30, -.10]].map(q => new THREE.Vector3(...q))); P(S, new THREE.TubeGeometry(c, 6, .035, 6), '#7a5230'); for (const k of [1, -1]) { const g = new THREE.SphereGeometry(.19, 12, 8); P(S, g, v => new THREE.Color(k > 0 ? '#5aa83a' : '#86c552'), [.05 + k * .17, .02 + k * .03, .06], [.3, 0, k * -.55], [1, .16, .5]); } }
  const halo = new THREE.PlaneGeometry(1.7, 1.7); halo.translate(0, -.42, -.34);
  const sets = [[body, fm], [merge(S), new THREE.MeshBasicMaterial({ vertexColors: true })], [halo, new THREE.MeshBasicMaterial({ map: soft('rgba(255,250,214,.9)', .25), transparent: true, depthWrite: false, opacity: .42 })]].map(q => { const m = new THREE.InstancedMesh(q[0], q[1], 12); m.frustumCulled = false; o.add(m); return m; });
  FRUITS.forEach((c, i) => sets[0].setColorAt(i, new THREE.Color(c))); const at = HANG.map(([x, y]) => [x, y, Math.max(...[-.42, 0, .42].flatMap(a => [-.75, -.35, .1].map(b => skin(x + a, y + b)))) + .50]), D = new THREE.Object3D();
  o.tick = t => { crown.tick(t); for (let i = 0; i < 12; i++) { D.position.set(...at[i]); D.rotation.set(Math.sin(t * 1.1 + i) * .05, i * 1.3, Math.sin(t * 1.3 + i * 1.9) * .07); for (const m of sets) { if (m === sets[2]) D.rotation.y = 0; D.updateMatrix(); m.setMatrixAt(i, D.matrix); } } for (const m of sets) m.instanceMatrix.needsUpdate = true; };
  o.tick(0); return o;
}
export async function top({ lite, hand } = {}) {
  const g = new THREE.Group(), [T, tree] = await Promise.all([baked('mountain/temple' + (lite || hand ? '-lite' : '')), lifeTree({ lite: lite || hand })]);
  const house = new THREE.Group(); house.position.set(0, -.02, HALL.z); for (const k in T) if (k !== 'left' && k !== 'right') house.add(T[k]); g.add(house);
  const hinge = ['right', 'left'].map(k => { const p = new THREE.Group(); p.position.set(k === 'right' ? 1.30 : -1.30, HALL.floor, HALL.front - .42); p.add(T[k]); house.add(p); return p; });
  tree.position.set(LIFE.x, -.05, LIFE.z); tree.rotation.y = .12; g.add(tree);
  /* water in the spring's round pool */
  const cz = 7.3, pg = new THREE.CircleGeometry(2.5, 48).rotateX(-HP), pm = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 w; varying vec2 q; void main(){ q = position.xz; w = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }', fragmentShader: `uniform float t; varying vec3 w; varying vec2 q; void main(){ float r = length(q), a = sin(r * 9. - t * 3.2) * .5 + sin(q.x * 5. + t * 1.7) * .25 + sin(q.y * 6.1 - t * 2.1) * .25; vec3 v = normalize(cameraPosition - w); float f = pow(1. - max(0., v.y), 3.); vec3 c = mix(vec3(.06, .42, .56), vec3(.30, .74, .80), smoothstep(.6, 2.4, r)); c = mix(c, vec3(.55, .78, .95), f * .6) + smoothstep(.55, .95, a) * .22 + smoothstep(.9, 0., r) * .5; gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}` }), pool = new THREE.Mesh(pg, pm); pool.position.set(0, .13, cz); g.add(pool);
  /* tufts of white grass and small flowers */
  const B = [], w = new THREE.Color(), blade = (x, z, h, a, lean, r) => { const s = new THREE.Vector3(Math.cos(a + HP), 0, Math.sin(a + HP)).multiplyScalar(r), m = [x + Math.cos(a) * lean * .35, h * .6, z + Math.sin(a) * lean * .35], e = [x + Math.cos(a) * lean, h, z + Math.sin(a) * lean], q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([x - s.x, -.05, z - s.z, x + s.x, -.05, z + s.z, m[0] + s.x * .8, m[1], m[2] + s.z * .8, m[0] - s.x * .8, m[1], m[2] - s.z * .8, ...e], 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(5).fill([0, 1, 0]).flat(), 3)); q.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4]); P(B, q, v => w.set('#8fb5a4').lerp(new THREE.Color('#f7fcf6'), clamp(v.y / .32, 0, 1)).clone()); };
  for (let i = 0; i < 9; i++) blade((rnd(i) - .5) * .22, (rnd(i + 3) - .5) * .22, .22 + rnd(i + 6) * .24, i / 9 * TAU + rnd(i + 9), .10 + rnd(i + 12) * .14, .016);
  { const [x, z, h] = [.10, .06, .40]; for (let i = 0; i < 6; i++) P(B, new THREE.CircleGeometry(.05, 5).rotateX(-HP), '#ffffff', [x + Math.cos(i / 6 * TAU) * .058, h, z + Math.sin(i / 6 * TAU) * .058]); P(B, new THREE.CircleGeometry(.030, 6).rotateX(-HP), '#ffd45c', [x, h + .008, z]); }
  const N = lite || hand ? 220 : 620, im = new THREE.InstancedMesh(merge(B), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), N), D = new THREE.Object3D(); let n = 0;
  for (let k = 0; n < N && k < N * 6; k++) { const r = 14.4 * Math.sqrt(rnd(k + .21)), a = rnd(k + .43) * TAU, x = Math.sin(a) * r, z = Math.cos(a) * r; if (z < 3.4 && Math.abs(x) < 10.2 || Math.hypot(x, z - cz) < 3.1 || Math.abs(x) < 1.7 && z > 7 || Math.hypot(x - LIFE.x, z - LIFE.z) < 1.5 || Math.abs(x) < 1.5 && z < 5) continue; D.position.set(x, 0, z); D.rotation.y = rnd(k) * TAU; D.scale.setScalar(.7 + rnd(k + .7) * .8); D.updateMatrix(); im.setMatrixAt(n++, D.matrix); } im.count = n; im.frustumCulled = false; g.add(im);
  /* two pennants on the towers */
  const fl = flags([1, -1].map(k => [k * 6.45, 15.55, HALL.z + 4.15, k > 0 ? .25 : Math.PI - .25, 1.9, .8, '#e8372a'])); g.add(fl);
  return { group: g, tree, tick(t) { tree.tick(t); fl.tick(t); pm.uniforms.t.value = t; }, doors(k) { hinge[0].rotation.y = 1.9 * k; hinge[1].rotation.y = -1.9 * k; } };
}
