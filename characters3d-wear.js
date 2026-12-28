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
/* how each stuff takes the light: roughness, how much it mirrors the sky, how much cloth there is in it */
const STUFF = { cloth: [.85, 0, 1], knit: [.9, 0, 1], straw: [.8, 0, .5], leaf: [.6, .06, 0], petal: [.7, .02, .15], wood: [.6, .06, 0], stone: [.55, .10, 0], paper: [.8, 0, .25], rubber: [.42, .16, 0], plastic: [.34, .22, 0], shell: [.35, .22, 0], pearl: [.18, .45, 0], glass: [.12, .6, 0], silver: [.24, 1, 0], gold: [.26, .95, 0], light: [.4, .1, 0] };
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
function file(name) {
  let p = files.get(name); if (p) return p;
  const get = e => fetch(BASE + name + e + version).then(r => { if (!r.ok) throw new Error('accessory missing: ' + name); return r.arrayBuffer(); });
  p = (SQUEEZED ? get('.w3d.gz').then(b => { const h = new Uint8Array(b, 0, 2); return h[0] === 87 ? b : new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).catch(() => get('.w3d')) : get('.w3d')).then(read);
  files.set(name, p); p.catch(() => { files.delete(name); }); return p;
}
export const here = new Map();      // what has arrived: 'koala-moon' or 'koala-moon-lite'
/* clothes with legs or sleeves show round the edges of a flying jacket; anything else on the body would only press through it, so it waits inside */
export const LEGS = ['wombat-dungarees', 'koala-pyjamas', 'platypus-wetsuit'];
/* what leaves no room for a character's own piece on another place, and hats that ears come through: under those an ear only stirs */
export const ALONE = ['cockatoo-raincoat'], EARS = ['koala-beanie'];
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
let coat = null;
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
            float m = vHow.y, metal = step(.9, m); outgoingLight = mix(outgoingLight, env * mix(vec3(1.), diffuseColor.rgb * 1.25, metal), clamp(metal > .5 ? .72 : m * (.10 + .90 * fr), 0., 1.) * mix(.3, 1., vHow.w)); } }
        #include <opaque_fragment>`);
  };
  coat.customProgramCacheKey = () => 'tp-wear-1'; return coat;
}
/* what characters3d-own.js puts on: a mesh in the colour asked for */
export function mesh(C, key, hex, light) {
  const m = here.get(key + (light ? '-lite' : '')) || here.get(key) || here.get(key + '-lite'); if (!m) return null; const g = coloured(m, hex);
  if (m.bone !== 'skin') return { bone: m.bone, crest: m.crest, mesh: new THREE.Mesh(g, material()) };
  const s = new THREE.SkinnedMesh(g, material()); s.bind(C.skeleton, new THREE.Matrix4()); return { bone: null, thick: m.thick, mesh: s };
}
