/* 13 Pages: the accessories of My house that are built in Blender (tools/blender/wear/), each a small file of its own in
   characters3d/wear/, fetched by characters3d-own.js only when somebody wears it. What each is and where it sits: LIST below, the same
   as ACC in shells.js. A file holds points, which way the surface looks there, an ink, how open the place is to the sky, and,
   for what lies on the body, which bones it follows, so cloth bends with whoever wears it.
   Like characters3d.js, this file is never told who the impostor is. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
const BASE = new URL('./characters3d/wear/', import.meta.url).href, version = '?v=9'; // raise this number whenever a file in characters3d/wear/ changes
/* the place of each; what sits on 'body' follows the skin, the others one bone */
export const LIST = {
  'dolphin-coral': 'head', 'dolphin-fishhat': 'head', 'dolphin-net': 'body', 'dolphin-lifevest': 'body', 'dolphin-starfish': 'ear', 'dolphin-headphones': 'ear',
  'wombat-clover': 'neck', 'wombat-key': 'neck', 'wombat-dungarees': 'body', 'wombat-builder': 'body', 'wombat-ladybird': 'ear', 'wombat-pencil': 'ear',
  'turtle-teacup': 'head', 'turtle-watch': 'neck', 'turtle-apron': 'body', 'turtle-satchel': 'body', 'turtle-pearl': 'ear', 'turtle-snail': 'ear',
  'turtle-sunhat': 'head', 'cockatoo-star': 'head', 'cockatoo-rollers': 'head', 'cockatoo-ruff': 'neck', 'cockatoo-jumper': 'body', 'cockatoo-raincoat': 'body', 'cockatoo-sunflower': 'ear', 'cockatoo-comb': 'ear',
  'koala-crown': 'head', 'koala-beanie': 'head', 'koala-moon': 'neck', 'koala-pillow': 'neck', 'koala-blanket': 'body', 'koala-pyjamas': 'body', 'koala-gumflower': 'ear', 'koala-sign': 'ear',
  'platypus-duck': 'head', 'platypus-stones': 'neck', 'platypus-whistle': 'neck', 'platypus-fishvest': 'body', 'platypus-wetsuit': 'body', 'platypus-dragonfly': 'ear',
  'kookaburra-tophat': 'head', 'kookaburra-partyhat': 'head', 'kookaburra-waistcoat': 'body', 'kookaburra-sash': 'body', 'kookaburra-butterfly': 'ear', 'kookaburra-mic': 'ear',
  'kangaroo-laurel': 'head', 'kangaroo-towel': 'neck', 'kangaroo-robe': 'body', 'kangaroo-pouch': 'body', 'kangaroo-desertpea': 'ear', 'kangaroo-plaster': 'ear',
  'magpie-helmet': 'head', 'magpie-spoon': 'neck', 'magpie-smock': 'body', 'magpie-buttons': 'body', 'magpie-jewels': 'ear', 'magpie-ticket': 'ear',
  'wallaby-pot': 'head', 'wallaby-strawberry': 'neck', 'wallaby-bee': 'body', 'wallaby-runner': 'body', 'wallaby-olive': 'ear', 'wallaby-pinwheel': 'ear'
};
/* The pieces of the world (28 Dec 2026): each is one thing that fits all ten, so it stands here once: its place, and 1 when the same file serves
   everybody (world-lifecrown), set down on each head by the seat in its header. Bought or given: WORLD in shells.js. */
export const WORLD = { breadbasket: ['head', 1], bunting: ['neck', 0], fruits: ['neck', 0], cloud: ['head', 1], bigstamp: ['head', 1], waxseal: ['neck', 0], pumpkin: ['head', 1], sheaf: ['body', 0], trophy: ['head', 1], flagcape: ['body', 0], sandcastle: ['head', 1], bottle: ['neck', 0],
  // the twelve blessings, from Stamp's hall
  treefruit: ['ear', 0], lifecrown: ['head', 1], lifeshield: ['body', 0], mannajar: ['neck', 0], namestone: ['neck', 0], scepter: ['body', 0], daystar: ['head', 1], whiterobe: ['body', 0], lifebook: ['neck', 0], pillar: ['body', 0], threenames: ['head', 0], throneseat: ['body', 1] };
// waiting for their places and their profile pictures (SOON in shells.js)
export const SOON = {
  // what the places of the road have
  swag: ['body', 0], opal: ['neck', 0], marshmallow: ['ear', 0], fireflies: ['neck', 0], ferry: ['head', 1], sailor: ['neck', 0], umbrella: ['head', 0], citylights: ['neck', 0], quill: ['ear', 0], magnifier: ['neck', 0], funnel: ['head', 1], suitcase: ['body', 0], snowglobe: ['head', 1], earmuffs: ['ear', 0], branches: ['head', 0], petalcape: ['body', 0], openbook: ['head', 1], bookworm: ['ear', 0]
};
if (globalThis.TP_SOON) Object.assign(WORLD, SOON);      // only for tests/clip.mjs and the pictures: they are measured and looked at before they are here
for (const w of ['dolphin', 'wombat', 'turtle', 'cockatoo', 'koala', 'platypus', 'kookaburra', 'kangaroo', 'wallaby', 'magpie']) for (const p in WORLD) LIST[w + '-' + p] = WORLD[p][0];
/* how each stuff takes the light: roughness, how much it mirrors the sky, how much cloth there is in it */
const STUFF = { cloth: [.85, 0, 1], linen: [.85, 0, .22], knit: [.9, 0, 1], straw: [.8, 0, .5], leaf: [.6, .06, 0], petal: [.7, .02, .15], wood: [.6, .06, 0], stone: [.55, .10, 0], paper: [.8, 0, .25], rubber: [.42, .16, 0], plastic: [.34, .22, 0], shell: [.35, .22, 0], pearl: [.18, .45, 0], glass: [.12, .6, 0], clear: [.08, .6, 0], glory: [.10, .97, -1], silver: [.24, 1, 0], gold: [.26, .95, 0], light: [.4, .1, 0] };
const SQUEEZED = typeof DecompressionStream === 'function', files = new Map();
function read(buf) {
  const V = new DataView(buf), B = new Uint8Array(buf); if (B[0] !== 87 || B[1] !== 51) throw new Error('not an accessory');
  const n = V.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(B.subarray(8, 8 + n))), [nv, nf] = head.n; let at = 8 + n;
  const two = c => { const o = new Uint16Array(c), a = at, b = at + c; for (let i = 0; i < c; i++) o[i] = B[a + i] | B[b + i] << 8; at += 2 * c; return o; };
  const run = (c, f) => { for (let i = 0, s = 0; i < c; i++) { s = (s + B[at + i]) & 255; f(i, s); } at += c; };
  const q = new Int16Array(two(nv * 3).buffer), k = head.bone === 'skin' ? 1 / 8800 : 1 / 4000, pos = new Float32Array(nv * 3); for (let c = 0; c < 3; c++) for (let i = 0, s = 0; i < nv; i++) { s = (s + q[c * nv + i]) << 16 >> 16; pos[i * 3 + c] = s * k; }
  const oc = [new Int8Array(nv), new Int8Array(nv)]; for (const o of oc) run(nv, (i, s) => { o[i] = s; });
  const nor = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) { let x = oc[0][i] / 127, y = oc[1][i] / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a < 0 ? -1 : 1); y = (1 - Math.abs(a)) * (y < 0 ? -1 : 1); } const l = Math.hypot(x, y, z) || 1; nor[i * 3] = x / l; nor[i * 3 + 1] = y / l; nor[i * 3 + 2] = z / l; }
  const ink = B.slice(at, at += nv), sky = new Float32Array(nv); run(nv, (i, s) => { sky[i] = s / 63; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (head.bone === 'skin') { const J = new Uint8Array(nv * 4), W = new Float32Array(nv * 4); for (let c = 0; c < 4; c++) for (let i = 0; i < nv; i++) J[i * 4 + c] = B[at++]; for (let c = 0; c < 4; c++) for (let i = 0; i < nv; i++) W[i * 4 + c] = B[at++]; for (let i = 0; i < nv; i++) { const s = W[i * 4] + W[i * 4 + 1] + W[i * 4 + 2] + W[i * 4 + 3] || 1; for (let c = 0; c < 4; c++) W[i * 4 + c] /= s; } g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); }
  const h = two(nf * 3), idx = nv > 65535 ? new Uint32Array(nf * 3) : new Uint16Array(nf * 3); for (let i = 0, top = 0; i < idx.length; i++) { idx[i] = top - h[i]; if (!h[i]) top++; }
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); return { ...head, g, ink, sky, looks: new Map() };
}
/* one accessory, near ('') or for a small view ('-lite') */
/* the one file of a world piece, as it sits on this head. Its foot is flat and a head is round, so the lowest part is bent over the head first
   (sit: how high up that reaches; lay: the head under it, 16 ways round, five steps of .08 out; the same as settle() in tools/blender/wear/pieces_world.py) */
function bent(P, N, h, T) {
  const at = (x, z) => { const r = Math.min(Math.hypot(x, z) / .08, 3.999), a = (Math.atan2(x, z) / Math.PI * 8 + 16) % 16, q = r | 0, u = r - q, w = (a | 0) % 16, v = a - (a | 0), o = (w + 1) % 16; return ((T[q * 16 + w] * (1 - v) + T[q * 16 + o] * v) * (1 - u) + (T[q * 16 + 16 + w] * (1 - v) + T[q * 16 + 16 + o] * v) * u) / 1000; };
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2], t = Math.min(Math.max(y / h, 0), 1), f = 1 - t * t * (3 - 2 * t); if (!f) continue;
    const d = at(x, z), e = .01, gx = (at(x + e, z) - at(x - e, z)) / (2 * e) * f, gz = (at(x, z + e) - at(x, z - e)) / (2 * e) * f, up = N[i + 1] / Math.max(.2, 1 - d * 6 * t * (1 - t) / h); P[i + 1] = y + d * f; N[i] -= gx * up; N[i + 1] = up; N[i + 2] -= gz * up; }
}
/* the throne is a chair that is carried folded: its seat goes up like a theatre's, its arms go up beside the back, and what they stand on slides in.
   How far each part is open, 0 to 1, gives where it stands in the chair's own measure (the hinges: HINGE in tools/blender/wear/throne.py) */
const HINGE = { seat: [.225, .205], arm: [.55, .165], foot: .15 };
export function folded(open, out = {}) {
  const at = n => (out[n] || (out[n] = new THREE.Matrix4())).identity(), swing = (n, [y, z], u) => { const a = -(1 - u) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); return at(n).set(1, 0, 0, 0, 0, c, -s, y - c * y + s * z, 0, s, c, z - s * y - c * z, 0, 0, 0, 1); }, slide = (m, y, u) => { const k = .04 + .96 * u; return m.multiply(new THREE.Matrix4().set(1, 0, 0, 0, 0, k, 0, y * (1 - k), 0, 0, 1, 0, 0, 0, 0, 1)); };
  at('back'); slide(at('hind'), HINGE.foot, open.hind); swing('seat', HINGE.seat, open.seat); swing('arm', HINGE.arm, open.arm); slide(swing('leg', HINGE.arm, open.arm), HINGE.arm[0] - .01, open.leg); return out;
}
const SHUT = { hind: 0, seat: 0, arm: 0, leg: 0 };
function packed(m, g) { const F = folded(SHUT), P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3(), k = new THREE.Matrix3(); for (const [n, from, many] of m.parts) { k.getNormalMatrix(F[n]); for (let i = from; i < from + many; i++) { v.fromBufferAttribute(P, i).applyMatrix4(F[n]); P.setXYZ(i, v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(k).normalize(); N.setXYZ(i, v.x, v.y, v.z); } } }
function seated(m, who) {
  const f = m.fit[who], M = v => new THREE.Matrix4().set(...v.slice(0, 12), 0, 0, 0, 1), g = new THREE.BufferGeometry();
  g.setAttribute('position', m.g.attributes.position.clone()); g.setAttribute('normal', m.g.attributes.normal.clone()); g.setIndex(m.g.index); if (m.seat) g.applyMatrix4(M(m.seat)); if (m.parts) packed(m, g); g.normalizeNormals();
  if (m.sit) bent(g.attributes.position.array, g.attributes.normal.array, m.sit, m.lay[who]); g.applyMatrix4(M(f)); g.normalizeNormals(); g.computeBoundingSphere();
  return { ...m, g, crest: f[12], looks: new Map(), whole: m, who };
}
function file(name) {
  let p = files.get(name); if (p) return p;
  const one = /^([a-z]+)-([a-z]+)(-lite)?$/.exec(name); if (one && one[1] !== 'world' && WORLD[one[2]] && WORLD[one[2]][1]) { p = file('world-' + one[2] + (one[3] || '')).then(m => seated(m, one[1])); files.set(name, p); p.catch(() => { files.delete(name); }); return p; }
  const get = e => fetch(BASE + name + e + version).then(r => { if (!r.ok) throw new Error('accessory missing: ' + name); return r.arrayBuffer(); });
  p = (SQUEEZED ? get('.w3d.gz').then(b => { const h = new Uint8Array(b, 0, 2); return h[0] === 87 ? b : new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).catch(() => get('.w3d')) : get('.w3d')).then(read);
  files.set(name, p); p.catch(() => { files.delete(name); }); return p;
}
export const here = new Map();      // what has arrived: 'koala-moon' or 'koala-moon-lite'
/* clothes with legs or sleeves show round the edges of a flying jacket; anything else on the body would only press through it, so it waits inside */
export const LEGS = ['wombat-dungarees', 'koala-pyjamas', 'platypus-wetsuit'];
/* what leaves no room for a character's own piece on another place, and hats that ears come through: under those an ear only stirs */
export const ALONE = ['cockatoo-raincoat', 'koala-earmuffs', 'magpie-earmuffs', 'magpie-marshmallow', 'magpie-bookworm', 'magpie-treefruit', 'magpie-quill'], EARS = ['koala-beanie'];
export const knows = key => Object.hasOwn(LIST, key);
/* fetches what somebody wears; one that can't be had is simply not worn */
export function fetchAll(keys, light) { return Promise.all(keys.filter(knows).map(k => { const n = k + (light ? '-lite' : ''); return here.has(n) ? null : file(n).then(m => { here.set(n, m); }, () => {}); })); }
const lum = q => .3 * q.r + .55 * q.g + .15 * q.b;
function coloured(m, hex) {
  const key = hex || ''; let g = m.looks.get(key); if (g) return g;
  const main = m.inks.find(i => i[2]), L = main ? lum(new THREE.Color(main[0])) : 1, T = hex && new THREE.Color(hex), n = m.ink.length, col = new Float32Array(n * 3), how = new Float32Array(n * 4);
  const inks = m.inks.map(([c, s, d]) => { const q = new THREE.Color(c); if (T && d) { const r = lum(q) / L; q.setRGB(Math.min(1, T.r * r), Math.min(1, T.g * r), Math.min(1, T.b * r)); } return [q.r, q.g, q.b, ...(STUFF[s] || STUFF.cloth)]; });
  for (let i = 0; i < n; i++) { const k = inks[m.ink[i]]; col[i * 3] = k[0]; col[i * 3 + 1] = k[1]; col[i * 3 + 2] = k[2]; how[i * 4] = k[3]; how[i * 4 + 1] = k[4]; how[i * 4 + 2] = k[5]; how[i * 4 + 3] = m.sky[i]; }
  g = new THREE.BufferGeometry(); for (const a in m.g.attributes) g.setAttribute(a, m.g.attributes[a]); g.setIndex(m.g.index); g.boundingSphere = m.g.boundingSphere; g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('how', new THREE.BufferAttribute(how, 4)); m.looks.set(key, g); return g;
}
let coat = null, pane = null;
/* the same, to look through: a bottle, a jar. Clear in the middle, fuller towards its edge */
function clear() { if (pane) return pane; material(); pane = coat.clone(); pane.transparent = true; pane.depthWrite = false; pane.side = THREE.FrontSide; pane.defines = { ...pane.defines, SEE_THROUGH: 1 }; pane.onBeforeCompile = coat.onBeforeCompile; pane.customProgramCacheKey = () => 'tp-wear-see'; return pane; }
/* one material for all: the same light as the skin, a weave and soft creases on cloth, and a plain sky over a plain ground mirrored in what shines */
function material() {
  if (coat) return coat; coat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, metalness: 0 });
  coat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 how; varying vec4 vHow; varying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHow = how;\n#ifdef USE_SKINNING\nvAt = position * 2.2;\n#else\nvAt = position;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec4 vHow; varying vec3 vAt; uniform mat3 normalMatrix;
        float dot3(vec3 p) { p = fract(p * .3183099 + vec3(.1, .2, .3)); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float soft3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(dot3(i), dot3(i + vec3(1, 0, 0)), f.x), mix(dot3(i + vec3(0, 1, 0)), dot3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(dot3(i + vec3(0, 0, 1)), dot3(i + vec3(1, 0, 1)), f.x), mix(dot3(i + vec3(0, 1, 1)), dot3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `diffuseColor.rgb *= vColor.rgb;
        float fine = smoothstep(1.4, .35, fwidth(vAt.x) * 150. + fwidth(vAt.y) * 150.); /* before the if, see gDot in characters3d.js */
        if (vHow.z > .01) { diffuseColor.rgb *= 1. + vHow.z * (.14 * (soft3(vAt * 11.) - .5) + .12 * (soft3(vAt * 34.) - .5) + .15 * fine * (.5 * soft3(vAt * vec3(60., 260., 60.)) + .5 * soft3(vAt * vec3(260., 60., 260.)) - .45)); }
        diffuseColor.rgb *= mix(vec3(.42, .38, .42), vec3(1.06), smoothstep(.05, .85, vHow.w));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vHow.x;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (vHow.z > .4) { float e = .006; vec3 dent = vec3(soft3((vAt + vec3(e, 0., 0.)) * 16.), soft3((vAt + vec3(0., e, 0.)) * 16.), soft3((vAt + vec3(0., 0., e)) * 16.)) - soft3(vAt * 16.); normal = normalize(normal - normalMatrix * dent * .8 * vHow.z); }`)
      .replace('#include <opaque_fragment>', `{ vec3 vv = normalize(vViewPosition); float f1 = 1. - clamp(dot(normal, vv), 0., 1.);
          outgoingLight += diffuseColor.rgb * (.05 + .05 * diffuseColor.rgb) + diffuseColor.rgb * (.14 * f1 + .40 * f1 * f1 * f1) * (1. - vHow.y);
          if (vHow.y > .01) { vec3 rr = inverseTransformDirection(reflect(-vv, normal), viewMatrix); float fr = f1 * f1 * f1 * f1, sf = .04 + vHow.x * .5;
            vec3 sky = mix(vec3(1., .99, .97), vec3(.62, .76, .92), smoothstep(0., .9, rr.y)), low = mix(vec3(.55, .52, .50), vec3(.22, .20, .20), smoothstep(0., -.7, rr.y)), env = mix(low, sky, smoothstep(-sf, sf, rr.y)); env += smoothstep(.80 - sf * .3, .90 + sf * .2, dot(rr, normalize(vec3(.35, .8, .48)))) * (1. - vHow.x) * .9;
            float m = vHow.y, metal = step(.9, m); outgoingLight = mix(outgoingLight, env * mix(vec3(1.), diffuseColor.rgb * 1.25, metal), clamp(metal > .5 ? .72 : m * (.10 + .90 * fr), 0., 1.) * mix(.3, 1., vHow.w)); }
          /* glory: the gold of the twelve blessings alone. It is lit from within and rimmed with light, so nobody takes a bought piece for one of them */
          if (vHow.z < -.5) outgoingLight = outgoingLight * .92 + diffuseColor.rgb * .17 + vec3(1., .80, .38) * (.02 + .62 * f1 * f1);
          #ifdef SEE_THROUGH
          diffuseColor.a = mix(.20, .85, f1 * f1) + .55 * smoothstep(.93, .97, dot(inverseTransformDirection(reflect(-vv, normal), viewMatrix), normalize(vec3(.35, .8, .48))));
          #endif
        }
        #include <opaque_fragment>`);
  };
  coat.customProgramCacheKey = () => 'tp-wear-1'; return coat;
}
/* trousers: where a hip folds, fur and cloth lie in each other's folds and the fur showed through (Koda's pyjamas in a bend on a board, 29 Dec 2026). From the waist to above the hem they are drawn as if they
   lay six centimetres nearer, so what is only just over them stays under them. Hands, sleeves and feet are left alone */
let legs = null;
function trousers() {
  if (legs) return legs; material(); legs = coat.clone(); legs.onBeforeCompile = s => { coat.onBeforeCompile(s); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 nr = projectionMatrix * (mvPosition + vec4(0., 0., .06 * smoothstep(.07, .11, position.y) * smoothstep(.34, .28, position.y) * length(modelMatrix[0].xyz), 0.)); gl_Position.z = nr.z / nr.w * gl_Position.w; }`); };
  legs.customProgramCacheKey = () => 'tp-wear-legs-1'; return legs;
}
/* the last faces of a file with `clear` in its head are glass: a shape of their own over the rest, with the same points */
function glassOf(g, n) { if (!g.userData.see) { const w = new THREE.BufferGeometry(); for (const a in g.attributes) w.setAttribute(a, g.attributes[a]); w.setIndex(new THREE.BufferAttribute(g.index.array.slice(n * 3), 1)); w.boundingSphere = g.boundingSphere; g.setDrawRange(0, n * 3); g.userData.see = w; } return g.userData.see; }
function over(mesh, w) { if (w) { w.renderOrder = 1; w.name = 'glass'; mesh.add(w); } return mesh; }
/* anything else drawn in the same workshop (merchants3d.js): its parts as meshes, in the colour asked for, and what its header says */
export async function built(name, hex) {
  const m = await file(name), g = coloured(m, hex), parts = {};
  for (const [n, , , from, many] of m.parts || [['all', 0, 0, 0, m.g.index.count / 3]]) { const q = new THREE.BufferGeometry(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.setIndex(new THREE.BufferAttribute(g.index.array.subarray(from * 3, (from + many) * 3), 1)); q.boundingSphere = g.boundingSphere; parts[n] = new THREE.Mesh(q, material()); parts[n].name = n; }
  return { head: m, parts, drop() { for (const n in parts) parts[n].geometry.dispose(); } };
}
/* the same as one mesh that follows the skin of somebody who is no player's character (merchants3d.js) */
export async function dressed(C, name) { const m = await file(name), g = coloured(m), s = new THREE.SkinnedMesh(g, material()); s.name = 'worn'; s.bind(C.skeleton, new THREE.Matrix4()); if (m.clear !== undefined) { const w = new THREE.SkinnedMesh(glassOf(g, m.clear), clear()); w.bind(C.skeleton, new THREE.Matrix4()); over(s, w); } return { head: m, mesh: s }; }
/* the same chair in its parts, for throne3d.js: { part: mesh }, how it is carried, and how large it stands open. null when it isn't here */
export function apart(key, light) {
  const m = here.get(key + (light ? '-lite' : '')) || here.get(key) || here.get(key + '-lite'); if (!m || !m.whole || !m.parts) return null; const g = coloured(m.whole), out = {};
  for (const [n, , , from, many] of m.parts) { const q = new THREE.BufferGeometry(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.setIndex(new THREE.BufferAttribute(g.index.array.subarray(from * 3, (from + many) * 3), 1)); q.boundingSphere = g.boundingSphere; out[n] = new THREE.Mesh(q, material()); out[n].name = 'throne-' + n; out[n].matrixAutoUpdate = false; }
  return { parts: out, fit: new THREE.Matrix4().set(...m.fit[m.who].slice(0, 12), 0, 0, 0, 1), big: m.open[m.who][0] };
}
/* what characters3d-own.js puts on: a mesh in the colour asked for */
/* what hangs on a cord in front is drawn up close to the chest at a steering wheel or a handlebar, and hangs free again when one gets off; the cord stays as it is. q: the piece as it is worn.
   (A jar or a book hung right in the steering wheel: seen on 2 Jan 2027. It used to lie down on a motorbike's tank; since everybody sits on top of the saddle the tank is too far below.) */
/* which corners belong to the cord: every closed part that also goes round the back */
function ropes(g) {
  const P = g.attributes.position, n = P.count, up = new Int32Array(n).map((_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, at = new Map(), F = g.index.array, back = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 4000) + ',' + Math.round(P.getY(i) * 4000) + ',' + Math.round(P.getZ(i) * 4000), o = at.get(k); if (o === undefined) at.set(k, i); else up[top(i)] = top(o); }
  for (let i = 0; i < F.length; i += 3) { up[top(F[i])] = top(F[i + 1]); up[top(F[i + 2])] = top(F[i + 1]); } for (let i = 0; i < n; i++) if (P.getZ(i) < -.05) back[top(i)] = 1; return Uint8Array.from({ length: n }, (_, i) => back[top(i)]);
}
const HANGS = ['bell', 'binoculars', 'bottle', 'fireflies', 'kiki', 'lifebook', 'magnifier', 'mannajar', 'namestone', 'opal', 'pouch', 'satchel', 'waxseal'], laid = new WeakMap(), NEAR = .52;
export function hang(q, down) {
  if (!HANGS.includes((q.userData.key || '').replace(/^[a-z]+-/, ''))) return; const L = []; q.traverse(m => { if (m.isMesh) L.push(m); }); if (!L.length) return;
  if (!down) { for (const m of L) if (m.userData.up) { m.geometry = m.userData.up; m.userData.up = null; } return; } if (L[0].userData.up) return;
  const P = L[0].geometry.attributes.position, cord = ropes(L[0].geometry); let y0 = -9, z0 = 0, low = 9; for (let i = 0; i < P.count; i++) if (!cord[i]) y0 = Math.max(y0, P.getY(i)); else if (Math.abs(P.getX(i)) < .06 && P.getZ(i) > .05 && P.getY(i) < low) { low = P.getY(i); z0 = P.getZ(i); }
  for (const m of L) {
    const from = m.geometry, k = q.userData.key === 'kiki' ? .7 : down === 'fly' ? .40 : NEAR, had = laid.get(from) || laid.set(from, {}).get(from); let g = had[k]; if (!g) {
      g = new THREE.BufferGeometry(); for (const a in from.attributes) g.setAttribute(a, from.attributes[a]); g.setIndex(from.index); const p = from.attributes.position.clone(); for (let i = 0; i < p.count; i++) if (!cord[i]) p.setXYZ(i, p.getX(i) * k, y0 + (p.getY(i) - y0) * k, z0 + (p.getZ(i) - z0) * k);
      g.setAttribute('position', p); g.computeBoundingSphere(); had[k] = g; }
    m.userData.up = from; m.geometry = g; }
}
/* clothes in a car: below the cabin's rim a hem is drawn in close, under the fur, or it comes out through the car's side (a white robe did, down to the wheels: 2 Jan 2027). RIM: how high the rim is on each of the ten, from the hips (0) to the chest (1), measured in their own car. SNUG: the widest one is a little closer above the rim too */
const gathered = new WeakMap(), HEM_IN = .60, RIM = { finn: .55, wommy: .46, lumi: .70, koki: .80, koda: .71, paddy: .66, kiki: .63, roo: .33, wally: .45, maggie: .56 }, SNUG = { 'wombat-whiterobe': .925 };
export function gather(q, id, on, tank) {
  if (/-(whiterobe|lifeshield)$/.test(q.userData.key || '')) hitch(q, tank);
  q.traverse(m => { if (!m.isSkinnedMesh || /-(pouch|satchel)$/.test(q.userData.key || '')) return; if (!on) { if (m.userData.long) { m.geometry = m.userData.long; m.userData.long = null; } return; } if (m.userData.long) return;
    const from = m.geometry, snug = 1 - (SNUG[q.userData.key] || 1); let g = gathered.get(from); if (!g) { g = new THREE.BufferGeometry(); for (const a in from.attributes) g.setAttribute(a, from.attributes[a]); g.setIndex(from.index); const p = from.attributes.position.clone(), B = m.skeleton, at = b => new THREE.Vector3().setFromMatrixPosition(B.boneInverses[B.bones.findIndex(x => x.name === b)].clone().invert()).y, low = at('hips'), tall = at('chest') - low, line = low + (RIM[id] + .06) * tall; let n = 0;
      for (let i = 0; i < p.count; i++) { const d = Math.min(1, (line - p.getY(i)) / (tall * .4)), u = Math.max(0, Math.min(1, (line + tall * .45 - p.getY(i)) / (tall * .45))) * snug; if (d <= 0 && !u) continue; const e = Math.max(0, d), k = (1 - u) * (1 - (1 - HEM_IN) * e * e * (3 - 2 * e)); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); n++; }
      if (n) { g.setAttribute('position', p); g.computeBoundingSphere(); } else g = from; gathered.set(from, g); }
    if (g !== from) { m.userData.long = from; m.geometry = g; } });
}
/* on a motorbike a long robe is hitched up over the knees, or its hem hangs in the tank and the engine; a shield on the back rides a little higher, clear of the saddle */
const hitched = new WeakMap();
function hitch(q, on) {
  q.traverse(m => { if (!m.isMesh) return; if (!on) { if (m.userData.low) { m.geometry = m.userData.low; m.userData.low = null; } return; } if (m.userData.low || m.userData.long) return;
    const from = m.geometry; let g = hitched.get(from); if (!g) { g = new THREE.BufferGeometry(); for (const a in from.attributes) g.setAttribute(a, from.attributes[a]); g.setIndex(from.index); const p = from.attributes.position.clone(), B = m.skeleton;
      if (B) { const at = b => new THREE.Vector3().setFromMatrixPosition(B.boneInverses[B.bones.findIndex(x => x.name === b)].clone().invert()).y, low = at('hips'), line = low + (at('chest') - low) * .35; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < line) p.setY(i, line - (line - y) * .42); }
        /* and it lies on the lap: no longer pulled along by the legs, which go out to the footrests */ const I = g.attributes.skinIndex.clone(), legs = new Set(B.bones.map((b, i) => /^(leg|foot|toe|tail)/.test(b.name) ? i : -1)), hip = B.bones.findIndex(b => b.name === 'hips'); for (let i = 0; i < I.count; i++) for (let j = 0; j < 4; j++) if (legs.has(I.getComponent(i, j))) I.setComponent(i, j, hip); g.setAttribute('skinIndex', I); }
      else { let top = -9; for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i)); for (let i = 0; i < p.count; i++) p.setY(i, top - (top - p.getY(i)) * .86); }
      g.setAttribute('position', p); g.computeBoundingSphere(); hitched.set(from, g); }
    m.userData.low = from; m.geometry = g; });
}
/* a jumper cut close to the hips is let out where the leg bends, or the fur comes through its fold with one foot up on a motorbike (29 Dec 2026). How far, in the model's own measure (somebody is .9 high there) */
const EASE = { 'wallaby-bee': .024 }, ARMS = { 'dolphin-whiterobe': .03, 'wombat-whiterobe': .03 } /* and at the shoulder, along the cloth's own outside: with the hands at a wheel the skin came through beside the collar, seen through one's own eyes (30 Dec 2026) */, eased = new WeakSet();
function puff({ position: P, normal: N, skinIndex: I, skinWeight: W }, C, far) {
  if (eased.has(P)) return; eased.add(P); const A = C.skeleton.bones.map(b => /^(arm|shoulder|hand|fore|wing)/.test(b.name));
  for (let i = 0; i < P.count; i++) { let l = 0; for (let j = 0; j < 4; j++) if (A[I.getComponent(i, j)]) l += W.getComponent(i, j); const k = far * Math.min(1, 6 * l * (1 - l)); P.setXYZ(i, P.getX(i) + N.getX(i) * k, P.getY(i) + N.getY(i) * k, P.getZ(i) + N.getZ(i) * k); }
}
function ease({ position: P, skinIndex: I, skinWeight: W }, C, far) {
  if (eased.has(P)) return; eased.add(P); const N = C.skeleton.bones.map(b => /^(leg|foot|tail)/.test(b.name)); let mid = 0, low = 9; for (let i = 0; i < P.count; i++) { mid += P.getZ(i) / P.count; low = Math.min(low, P.getY(i)); }
  for (let i = 0; i < P.count; i++) { let l = 0; for (let j = 0; j < 4; j++) if (N[I.getComponent(i, j)]) l += W.getComponent(i, j); const x = P.getX(i), z = P.getZ(i) - mid, k = 1 + far * 4 * l * (1 - l) * Math.min(1, Math.max(0, (P.getY(i) - low - .02) / .05)) / (Math.hypot(x, z) || 1); P.setX(i, x * k); P.setZ(i, mid + z * k); }
}
/* down in the knees on a board the same jumper hangs from the hips behind: a thigh that comes up would press its hem down there, through the deck. A second set of weights, which Character.kneel puts on and off */
const hung = new WeakMap(); function hangs(g, C) {
  const was = hung.get(g.attributes.position), h = new THREE.BufferGeometry(); for (const a in g.attributes) h.setAttribute(a, /^skin/.test(a) ? was ? was[a] : g.attributes[a].clone() : g.attributes[a]); h.setIndex(g.index); if (was) return h; hung.set(g.attributes.position, h.attributes);
  const P = g.attributes.position, I = h.attributes.skinIndex, W = h.attributes.skinWeight, B = C.skeleton.bones.map(b => b.name), hips = B.indexOf('hips'); let mid = 0; for (let i = 0; i < P.count; i++) mid += P.getZ(i) / P.count;
  for (let i = 0; i < P.count; i++) { const k = Math.min(1, Math.max(0, (mid + .02 - P.getZ(i)) / .10)) * .85; if (!k) continue; let at = -1, s = 0; for (let j = 0; j < 4; j++) if (I.getComponent(i, j) === hips) at = j; for (let j = 0; j < 4; j++) if (/^leg/.test(B[I.getComponent(i, j)])) { if (at < 0) { at = j; I.setComponent(i, j, hips); continue; } const w = W.getComponent(i, j) * k; s += w; W.setComponent(i, j, W.getComponent(i, j) - w); } if (at >= 0) W.setComponent(i, at, W.getComponent(i, at) + s); }
  return h;
}
export function mesh(C, key, hex, light) {
  const m = here.get(key + (light ? '-lite' : '')) || here.get(key) || here.get(key + '-lite'); if (!m) return null; const g = coloured(m, hex); if (m.bone === 'skin' && C.shins) C.shins(g); const see = m.clear !== undefined && glassOf(g, m.clear); if (EASE[key]) ease(g.attributes, C, EASE[key]); if (ARMS[key]) puff(g.attributes, C, ARMS[key]);
  if (m.bone !== 'skin') return { bone: m.bone, crest: m.crest, mesh: over(new THREE.Mesh(g, material()), see && new THREE.Mesh(see, clear())) };
  const s = new THREE.SkinnedMesh(g, LEGS.includes(key) ? trousers() : material()); s.bind(C.skeleton, new THREE.Matrix4()); if (EASE[key] && C.shins) s.userData.hung = [g, hangs(g, C)]; if (see) { const w = new THREE.SkinnedMesh(see, clear()); w.bind(C.skeleton, new THREE.Matrix4()); over(s, w); } return { bone: null, thick: m.thick, mesh: s };
}
