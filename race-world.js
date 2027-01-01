/* race-world.js: the land a race track lies in, out to the horizon.
   The owner, 26 Dec 2026: "it would be nice to make it look like we're going
   somewhere … like this is a whole world somehow. And I'm just entering into
   that one spot"; "they can ride on the ground itself based on the theme".
   The land is made beforehand (heights, a picture from above, the river, where
   trees and houses stand) and lies in assets/worlds/:
     <id>.bin(.gz)      heights near (fine) and far (coarse), the river, the things
     <id>-near.webp     the land within a few hundred metres, from above
     <id>-far.webp      the same out to the horizon, kilometres away
     kit.bin(.gz)       trees, rocks and houses, made in Blender
     ground.webp        the feel of grass, earth and rock (red, green, blue)
     wheat.webp         a tuft of ripe wheat
     loadWorld(id)      { mid, half, group, height(x, z), wet(x, z), tick(t), use() } or null
     soil(o)            the material of all ground, on the road's sides too
     tufts(list, dark)  standing wheat that sways: [x, y, z, size, turn]
   Everything that moves is a function of the time it is given. */
import { THREE, clamp, lerp } from './podium3d-kit.js?v=2';
import { airy } from './race-air.js?v=2.1061.0';

const HERE = new URL('./assets/worlds/', import.meta.url).href, V = new URL(import.meta.url).search, SQUEEZED = typeof DecompressionStream === 'function';
const read = name => window.TPWorldFile ? window.TPWorldFile(name) : fetch(HERE + name + V).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(name + ' ' + r.status)));
/* files are stored squeezed; a browser that can't unsqueeze them takes the plain one */
const data = (name, mark) => { const plain = () => read(name); return SQUEEZED ? read(name + '.gz').then(b => String.fromCharCode(...new Uint8Array(b, 0, 4)) === mark ? b : new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()).catch(plain) : plain(); };
const open = (b, mark) => { const h = new Uint8Array(b, 0, 4); if (String.fromCharCode(...h) !== mark) throw new Error('not a ' + mark); const n = new DataView(b).getUint32(4, true); return [JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), 8 + n]; };
const pics = new Map();
function pic(name, o = {}) { // a picture that several worlds use is loaded once
  if (pics.has(name)) return pics.get(name); let t; const ok = new Promise(done => { try { t = new THREE.TextureLoader().load(HERE + name + V, () => done(true), undefined, () => done(false)); } catch (e) { t = new THREE.Texture(); done(false); } });
  t.anisotropy = 4; if (o.color !== false) t.colorSpace = THREE.SRGBColorSpace; if (o.tile) t.wrapS = t.wrapT = THREE.RepeatWrapping; const p = { t, ok }; pics.set(name, p); return p;
}
const clock = { value: 0 };

/* Ground: the colour comes from the land's picture or from the points, the feel of it from ground.webp: grass
   where it is green, rock where it is pale or grey, earth elsewhere. Over ripe wheat the wind runs in waves. */
const NOISE = `
uniform sampler2D feel; uniform float uT; varying vec3 vGround;
vec3 soilOf(vec3 c, vec3 p) {
  float lo = min(c.r, min(c.g, c.b)), hi = max(c.r, max(c.g, c.b)), green = clamp((c.g - c.r) * 10.0 + 0.25, 0.0, 1.0), pale = smoothstep(0.62, 0.86, lo / max(hi, 0.001));
  vec3 up = normalize(cross(dFdx(p), dFdy(p))); vec2 q = p.xz; float steep = smoothstep(0.30, 0.55, 1.0 - abs(up.y)); vec2 wall = vec2(abs(up.x) > abs(up.z) ? p.z : p.x, p.y);
  vec3 a = mix(texture2D(feel, q * 0.17).rgb, texture2D(feel, wall * 0.17).rgb, steep), b = texture2D(feel, q.yx * 0.047 + 0.37).rgb, t = a * 0.62 + b * 0.38;
  float k = mix(mix(t.g, t.r, green), t.b, pale) - 0.5; c *= 1.0 + k * mix(1.15, 0.5, smoothstep(0.55, 0.9, lo));
  WIND
  return c;
}`;
export function soil(o = {}) {
  const m = new THREE.MeshLambertMaterial(o.map ? { map: o.map } : { vertexColors: true }), wind = o.wind ? 'float gold = smoothstep(0.25, 0.5, c.r - c.b) * smoothstep(0.0, 0.1, c.r - c.g); c *= 1.0 + gold * 0.13 * sin(uT * 1.5 + p.x * 0.11 + p.z * 0.06 + 1.6 * sin(p.z * 0.05 + uT * 0.35)) * smoothstep(-0.4, 0.9, sin(p.x * 0.023 - uT * 0.42 + p.z * 0.031));' : '';
  m.onBeforeCompile = s => { s.uniforms.feel = { value: pic('ground.webp', { color: false, tile: true }).t }; s.uniforms.uT = clock;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGround;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE.replace('WIND', wind)).replace('#include <color_fragment>', '#include <color_fragment>\nvec3 bare = diffuseColor.rgb; float ice = smoothstep(0.60, 0.88, min(bare.r, bare.b)) * smoothstep(0.80, 0.94, bare.b / max(bare.g, 0.001)); diffuseColor.rgb = soilOf(bare, vGround) * mix(vec3(1.0), vec3(1.02, 1.06, 1.14), ice); totalEmissiveRadiance += vec3(0.10, 0.125, 0.16) * ice;'); };
  m.customProgramCacheKey = () => 'soil' + (o.wind ? 'w' : ''); return airy(m);
}

/* the things of kit.bin, each one light mesh with its shade baked into the colours */
/* kit.bin is what every world shares; kit-<id>.bin what only one track needs (LONE), loaded with it */
const LONE = ['outback', 'beach', 'blossom', 'circuit', 'city'], KITS = {}, kits = new Map(), load = f => { if (!kits.has(f)) kits.set(f, data(f, 'KIT1').then(b => { const [H, at] = open(b, 'KIT1'), K = KITS; for (const [n, np, nf, o] of H) { let p = at + o; const g = new THREE.BufferGeometry(), P = new Int16Array(b.slice(p, p + np * 6)), pos = new Float32Array(np * 3), nor = new Float32Array(np * 3), col = new Float32Array(np * 3), c = new THREE.Color(); p += np * 6; const N = new Int8Array(b, p, np * 3); p += np * 3; const C = new Uint8Array(b, p, np * 3); p += np * 3;
  for (let i = 0; i < np; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = P[i + k * np] / 1000; nor[i * 3 + k] = N[i + k * np] / 127; } c.setRGB(C[i] / 255, C[i + np] / 255, C[i + np * 2] / 255, THREE.SRGBColorSpace); c.toArray(col, i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(p, p + nf * 6)), 1)); g.computeBoundingSphere(); K[n] = g; } return K; }).catch(e => { kits.delete(f); throw e; })); return kits.get(f); };
const kit = id => Promise.all([load('kit.bin'), LONE.includes(id) && load('kit-' + id + '.bin')]).then(() => KITS);
export const thing = name => kitNow && kitNow[name]; let kitNow = null;
export const ready = id => kit(id).then(k => (kitNow = k, pic('ground.webp', { color: false, tile: true }).ok));

/* a tuft: three cards that lean outwards a little, so that it is full from above too */
let tuft = null, straw = null;
function tuftGeo() { if (tuft) return tuft; const pos = [], uv = [], ix = []; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + 0.3, c = Math.cos(a), s = Math.sin(a), o = [-s, c]; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = (u - 0.5) * (1 + v * 0.15), k = 0.05 + v * 0.26 * (i % 2 ? 1 : -1); pos.push(x * c + o[0] * k, v * 1.18, x * s + o[1] * k); uv.push(u, v); } const q = i * 4; ix.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
  tuft = new THREE.BufferGeometry(); tuft.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tuft.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); tuft.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); tuft.setIndex(ix); return tuft; }
function strawMat() { if (straw) return straw; straw = new THREE.MeshLambertMaterial({ map: pic('wheat.webp').t, alphaTest: 0.42, side: THREE.DoubleSide });
  straw.onBeforeCompile = s => { s.uniforms.uT = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying float vWind;')
      .replace('#include <project_vertex>', 'vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0); float gust = sin(uT * 1.5 + mvPosition.x * 0.31 + mvPosition.z * 0.19) * 0.6 + sin(uT * 2.9 + mvPosition.x * 0.83 - mvPosition.z * 0.6) * 0.25 + 0.35; vWind = gust; float up = uv.y * uv.y; mvPosition.x += up * gust * 0.2; mvPosition.z += up * gust * 0.07; mvPosition.y -= up * gust * gust * 0.05; mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWind;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= (0.5 + 0.62 * vMapUv.y) * (1.0 + 0.16 * vWind);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }; straw.customProgramCacheKey = () => 'straw';
  return airy(straw); }
const D = new THREE.Object3D();
export function tufts(list) { const m = new THREE.InstancedMesh(tuftGeo(), strawMat(), list.length); list.forEach((p, i) => { D.position.set(p[0], p[1], p[2]); D.rotation.set(0, p[4], 0); D.scale.setScalar(p[3]); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }); m.computeBoundingSphere(); m.userData.shared = true; return m; }
export const wind = t => { clock.value = t; };

/* running water: ripples that travel, the sky in it where one looks along it */
export function water(o = {}) {
  const m = new THREE.MeshLambertMaterial({ color: o.color || '#3f93a6', transparent: true, opacity: o.opacity || 0.86, side: THREE.DoubleSide, depthWrite: false });
  m.onBeforeCompile = s => { s.uniforms.feel = { value: pic('ground.webp', { color: false, tile: true }).t }; s.uniforms.uT = clock; s.uniforms.sky = { value: new THREE.Color(o.sky || '#dff0f6') }; s.uniforms.run = { value: o.run === undefined ? 0.09 : o.run };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 flow; attribute float steep; varying vec2 vFlow; varying float vSteep; varying vec3 vGround;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow = flow; vSteep = steep; vGround = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D feel; uniform float uT, run; uniform vec3 sky; varying vec2 vFlow; varying float vSteep; varying vec3 vGround;').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 f = vFlow * vec2(0.11, 0.055); float r1 = texture2D(feel, f + vec2(0.02 * sin(uT * 0.7), -uT * run)).g, r2 = texture2D(feel, f * 1.7 + vec2(0.3, -uT * run * 1.45)).r, r = r1 * 0.6 + r2 * 0.4 - 0.5; vec3 eye = normalize(cameraPosition - vGround); float flat_ = pow(1.0 - clamp(abs(eye.y), 0.0, 1.0), 2.4);
      diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 + r * 1.1), sky, clamp(flat_ * 0.62 + smoothstep(0.17, 0.32, r) * 0.55, 0.0, 0.92)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.985, 1.0), vSteep * clamp(0.5 + r * 2.6, 0.0, 0.95));   /* where it is steep it runs white */ diffuseColor.a = clamp(diffuseColor.a + flat_ * 0.12 + vSteep * 0.1, 0.0, 1.0);`); };
  m.customProgramCacheKey = () => 'water'; return airy(m);
}

/* water a wheel deep over a road: clear, turquoise towards the middle, light dancing on the bed, a ragged rim of foam, wet ground beside it. half: to its edge, in metres; the sheet itself is wider */
export function ford(half) {
  const m = new THREE.MeshLambertMaterial({ color: '#4fc4cf', transparent: true, side: THREE.DoubleSide, depthWrite: false });
  m.onBeforeCompile = s => { s.uniforms.uT = clock; s.uniforms.wide = { value: half };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 flow; varying vec2 vFlow; varying vec3 vGround;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow = flow; vGround = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT, wide; varying vec2 vFlow; varying vec3 vGround;').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 f = vFlow; float q = sign(f.x), n1 = sin(f.y * 0.42 + q * 2.0) * 0.5 + sin(f.y * 1.07 + q * 4.1) * 0.28 + sin(f.y * 2.3 + q) * 0.14, e = wide - abs(f.x) + n1 * 0.9, lap = e + 0.1 * sin(uT * 1.7 + f.y * 0.9);
      vec2 g = f * vec2(1.5, 1.0) + vec2(0.0, -uT * 0.7); float v1 = sin(g.x + 1.3 * sin(g.y * 0.9 + uT * 0.6)) + sin(g.y * 1.2 + 1.2 * sin(g.x * 1.1 - uT * 0.5)), v2 = sin(g.x * 1.7 + 2.0 + 1.1 * sin(g.y * 1.3 - uT * 0.7)) + sin(g.y * 1.9 + 1.4 * sin(g.x * 0.8 + uT * 0.4)), r = (v1 + v2) * 0.12, near_ = 1.0 - smoothstep(60.0, 220.0, length(cameraPosition - vGround)), net = (pow(1.0 - min(1.0, abs(v1) * 0.9), 3.0) + 0.7 * pow(1.0 - min(1.0, abs(v2) * 0.9), 3.0)) * near_, low = pow(1.0 - clamp(abs(normalize(cameraPosition - vGround).y), 0.0, 1.0), 2.6);
      float deep = smoothstep(0.0, 2.8, lap), in_ = smoothstep(-0.05, 0.08, lap), rim = smoothstep(-0.06, 0.05, lap) * (1.0 - smoothstep(0.1, 0.42, lap)); vec3 w = mix(vec3(0.62, 0.86, 0.8), diffuseColor.rgb, deep) * (1.0 + r * 0.7); w = mix(w, vec3(0.93, 1.0, 1.0), clamp(net * 0.34 * deep + low * 0.5, 0.0, 0.95));
      float a = mix(0.3, 0.66, deep) + net * 0.06 + low * 0.2, foam = rim * (0.62 + 0.38 * sin(f.y * 3.1 + q + v1)); w = mix(w, vec3(1.0), foam); a = max(a, foam);
      float damp = 0.34 * smoothstep(-1.9, -0.1, e); diffuseColor.rgb = mix(vec3(0.17, 0.1, 0.045), w, in_); diffuseColor.a = mix(damp, clamp(a, 0.0, 0.94), in_) * smoothstep(-2.45, -1.0, vGround.y);`); };
  m.customProgramCacheKey = () => 'ford'; return airy(m);
}

/* the sea: clear at the edge, the sky in it farther out, and waves that come in, break and run up the sand */
export function sea(o = {}) {
  const m = new THREE.MeshLambertMaterial({ color: '#9fe3ea', transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false });
  m.onBeforeCompile = s => { s.uniforms.feel = { value: pic('ground.webp', { color: false, tile: true }).t }; s.uniforms.uT = clock; s.uniforms.sky = { value: new THREE.Color(o.sky || '#dff0f6') };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float deep; varying float vDeep; varying vec3 vGround;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDeep = deep; vGround = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D feel; uniform float uT; uniform vec3 sky; varying float vDeep; varying vec3 vGround;').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 q = vGround.xz; float r1 = texture2D(feel, q * 0.021 + vec2(uT * 0.006, uT * 0.009)).g, r2 = texture2D(feel, q * 0.055 + vec2(-uT * 0.011, uT * 0.013)).r, r = r1 * 0.55 + r2 * 0.45 - 0.5, n = texture2D(feel, q * 0.0045 + 0.2).g - 0.5; vec3 eye = normalize(cameraPosition - vGround); float far_ = length(cameraPosition - vGround), low = pow(1.0 - clamp(abs(eye.y), 0.0, 1.0), 3.0);
      float glint = smoothstep(0.16, 0.34, r) * (1.0 - smoothstep(180.0, 900.0, far_)) * 0.5; diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 + r), sky, clamp(low * 0.75 + glint, 0.0, 0.95)); diffuseColor.a = clamp(diffuseColor.a + low * 0.42 + glint * 0.5, 0.0, 0.8);
      float off = smoothstep(220.0, 900.0, far_) * smoothstep(0.0, 0.5, vDeep); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.012, 0.238, 0.42) * (1.0 + r * 0.5), sky, low * 0.55), off); diffuseColor.a = mix(diffuseColor.a, 0.96, off);   /* far out nobody sees the bed */
      /* the surf: three lines on their way in, thicker the shallower it gets; the last one runs up and draws back */
      float d = vDeep + r2 * 0.22 - 0.1, k = d * 2.1 + uT * 0.34 + n * 2.6, w = fract(k), band = smoothstep(0.0, 0.05, w) * (1.0 - smoothstep(0.07, 0.36, w)), on = smoothstep(1.55, 0.7, d) * smoothstep(-0.12, 0.05, d), edge = smoothstep(0.16, 0.05, abs(d - 0.07 - 0.07 * sin(uT * 0.8 + n * 9.0)));
      float foam = clamp(band * on * smoothstep(0.32, 0.56, r2 + band * 0.28) + edge * smoothstep(0.36, 0.55, r1 + 0.12) * 0.9, 0.0, 1.0) * (1.0 - smoothstep(350.0, 900.0, far_)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.98, 0.995, 1.0), foam); diffuseColor.a = max(diffuseColor.a * smoothstep(-0.04, 0.12, vDeep), foam * 0.92);`); };
  m.customProgramCacheKey = () => 'sea'; return airy(m);
}

/* what stands high up is white on top */
export const WHITE = new THREE.Color(0.93, 0.97, 1.0);
function snowy() { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => { s.uniforms.snowC = { value: WHITE }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float snow; varying float vSnow;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvSnow = clamp(snow * (0.72 + 0.5 * objectNormal.y) + (snow > 0.05 ? 0.25 * snow : 0.0), 0.0, 1.0);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 snowC; varying float vSnow;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, snowC * (0.72 + 0.5 * max(diffuseColor.g, diffuseColor.r)), vSnow);'); }; m.customProgramCacheKey = () => 'snowy'; return airy(m); }

/* a city at night: dark walls are full of windows, some lit warm, some cool, whole floors here and there; what is bright shines by itself. Far away the windows run together into a glow */
function nightly() { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vOut; varying float vWho;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vOut = normal; vWho = 0.0;\n#ifdef USE_INSTANCING\nvWho = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vOut; varying float vWho;\nfloat h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + vWho * 71.0) * 43758.5453); }').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 base = diffuseColor.rgb; float lum = max(base.r, max(base.g, base.b)), wall = step(abs(vOut.y), 0.35) * step(lum, 0.115) * step(base.r * 1.6, base.b); vec3 shine = base * smoothstep(0.42, 0.8, lum) * 0.95;
      vec2 t = normalize(vec2(vOut.z, -vOut.x) + 1e-5), q = vec2(dot(vAt.xz, t), vAt.y) / vec2(0.78, 0.86), w = fwidth(q); // before the if: inside it a chip may answer anything
      if (wall > 0.5) { vec2 c = floor(q), f = fract(q); float r = h2(c), row = h2(vec2(floor(vWho * 90.0), c.y)), on = step(0.56 - 0.34 * step(0.86, row), r) * step(0.1, vAt.y);
        float pane = smoothstep(0.14 - w.x, 0.14 + w.x, f.x) * smoothstep(0.86 + w.x, 0.86 - w.x, f.x) * smoothstep(0.24 - w.y, 0.24 + w.y, f.y) * smoothstep(0.8 + w.y, 0.8 - w.y, f.y); float k = h2(c + 40.0); vec3 lamp = k < 0.42 ? vec3(1.0, 0.72, 0.34) : k < 0.72 ? vec3(1.0, 0.85, 0.58) : k < 0.9 ? vec3(0.5, 0.78, 1.0) : vec3(1.0, 0.5, 0.72); lamp *= 0.55 + 0.45 * h2(c + 9.0);
        float blur_ = smoothstep(0.35, 1.0, max(w.x, w.y)); shine += mix(lamp * on * pane, vec3(0.21, 0.145, 0.115) * (0.35 + 1.1 * h2(floor(q / vec2(3.0, 2.0)) + 3.0)) * (1.0 - 0.6 * smoothstep(4.0, 9.0, max(w.x, w.y))), blur_); diffuseColor.rgb = mix(base * (0.8 + 0.5 * pane), base, blur_); }
      totalEmissiveRadiance += shine;`); };
  m.customProgramCacheKey = () => 'nightly'; return airy(m); }

/* water that falls: thick at the lip, torn into strands farther down, so that whoever is behind it shows through. flow.x: across, 0 in the middle; flow.y: metres on the way */
export function cascade() { const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, side: THREE.DoubleSide, depthWrite: false });
  m.onBeforeCompile = s => { s.uniforms.feel = { value: pic('ground.webp', { color: false, tile: true }).t }; s.uniforms.uT = clock;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 flow; varying vec3 vFlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow = flow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D feel; uniform float uT; varying vec3 vFlow;').replace('#include <color_fragment>', `#include <color_fragment>
      float down = vFlow.y * 0.045 - uT * 0.55, a = texture2D(feel, vec2(vFlow.x * 0.13, down)).g, b = texture2D(feel, vec2(vFlow.x * 0.31 + 0.4, down * 1.5)).r, c = texture2D(feel, vec2(vFlow.x * 0.07 + 0.7, down * 0.6)).b, r = a * 0.45 + b * 0.35 + c * 0.2; float k = vFlow.z;
      diffuseColor.rgb = mix(vec3(0.16, 0.50, 0.68), vec3(0.96, 0.99, 1.0), smoothstep(0.40 - 0.10 * k, 0.62 - 0.08 * k, r)); float side = 1.0 - smoothstep(0.62, 1.0, abs(vFlow.x) / 2.9 + (r - 0.5) * 0.9);
      diffuseColor.a = side * mix(0.95, clamp(0.36 + (r - 0.42) * 3.0, 0.22, 0.92), k);`); };
  m.customProgramCacheKey = () => 'cascade'; return airy(m); }

const lands = new Map();
/* the world of a track; the same one for the preview, the flight and the start line. null where there is none or it didn't come */
export function loadWorld(id, small) { if (!lands.has(id)) lands.set(id, build(id, small).catch(() => { lands.delete(id); return null; })); return lands.get(id); }
async function build(id, small) {
  const [b, K] = await Promise.all([data(id + '.bin', 'WRL1'), kit(id), ready(id)]), [H, at0] = open(b, 'WRL1'), [half, n] = H.near, [reach, m] = H.far, [mx, mz] = H.mid; let at = at0; const take = (T, k) => { const a = new T(b.slice(at, at + k * T.BYTES_PER_ELEMENT)); at += Math.ceil(k * T.BYTES_PER_ELEMENT / 4) * 4; return a; };
  const rows = (q, k) => { const d = take(Int16Array, q * q), o = new Float32Array(q * q); for (let j = 0; j < q; j++) for (let i = 0, v = 0; i < q; i++) { v += d[j * q + i]; o[j * q + i] = v / k; } return o; }, near = rows(n, 50), far = rows(m, 10);
  const pick = (A, q, R) => (x, z) => { const u = clamp((x - mx + R) / (2 * R) * (q - 1), 0, q - 1.001), v = clamp((z - mz + R) / (2 * R) * (q - 1), 0, q - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, c = v - j, p = j * q + i; return a + c < 1 ? A[p] + (A[p + 1] - A[p]) * a + (A[p + q] - A[p]) * c : A[p + q + 1] + (A[p + q] - A[p + q + 1]) * (1 - a) + (A[p + 1] - A[p + q + 1]) * (1 - c); };
  const hn = pick(near, n, half), hf = pick(far, m, reach), height = (x, z) => Math.abs(x - mx) < half && Math.abs(z - mz) < half ? hn(x, z) : hf(x, z);
  const things = {}; for (const [name, k, tint] of H.things) { const p = take(Int16Array, k * 3), q = take(Uint8Array, k * 2), t = tint ? take(Uint8Array, k) : null; things[name] = Array.from({ length: k }, (_, i) => [p[i * 3] / 4, p[i * 3 + 1] / 20, p[i * 3 + 2] / 4, q[i * 2] / 60, q[i * 2 + 1] / 255 * Math.PI * 2, t ? t[i] / 255 : 0]); }
  const land = (A, q, R) => { const pos = new Float32Array(q * q * 3), uv = new Float32Array(q * q * 2), nor = new Float32Array(q * q * 3), ix = new Uint32Array((q - 1) * (q - 1) * 6), cell = 2 * R / (q - 1); let o = 0;
    for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) { const p = j * q + i; pos[p * 3] = mx - R + i * cell; pos[p * 3 + 1] = A[p]; pos[p * 3 + 2] = mz - R + j * cell; uv[p * 2] = i / (q - 1); uv[p * 2 + 1] = 1 - j / (q - 1);
      const x = (A[j * q + Math.min(q - 1, i + 1)] - A[j * q + Math.max(0, i - 1)]) / (2 * cell), z = (A[Math.min(q - 1, j + 1) * q + i] - A[Math.max(0, j - 1) * q + i]) / (2 * cell), l = Math.hypot(x, z, 1); nor[p * 3] = -x / l; nor[p * 3 + 1] = 1 / l; nor[p * 3 + 2] = -z / l;
      if (i < q - 1 && j < q - 1) { ix[o++] = p; ix[o++] = p + q; ix[o++] = p + 1; ix[o++] = p + 1; ix[o++] = p + q; ix[o++] = p + q + 1; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); return g; };
  const picN = pic(id + (small ? '-near-s.webp' : '-near.webp')), picF = pic(id + '-far.webp'), windy = !!things.wheat, group = new THREE.Group(), ground = soil({ map: picN.t, wind: windy }), afar = soil({ map: picF.t, wind: windy });
  const A = new THREE.Mesh(land(near, n, half), ground), B = new THREE.Mesh(small && m % 2 ? land(far.filter((_, i) => !(i % m % 2) && !(Math.floor(i / m) % 2)), (m + 1) / 2, reach) : land(far, m, reach), afar); A.receiveShadow = true; group.add(B, A);
  const lit = H.snow ? snowy() : H.night ? nightly() : airy(new THREE.MeshLambertMaterial({ vertexColors: true })), stand = (g0, l) => { let g = g0; if (H.snow) { g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index); g.boundingSphere = g0.boundingSphere; g.setAttribute('snow', new THREE.InstancedBufferAttribute(new Float32Array(l.map(p => p[5])), 1)); } const im = new THREE.InstancedMesh(g, lit, l.length); l.forEach((p, i) => { D.position.set(p[0], p[1], p[2]); D.rotation.set(0, p[4], 0); D.scale.setScalar(p[3]); D.updateMatrix(); im.setMatrixAt(i, D.matrix); }); im.computeBoundingSphere(); im.name = 'things'; group.add(im); return im; };
  // full trees near the track, light ones farther away
  const FAR = { oak: 'oakfar', oak2: 'oakfar', fruit0: 'oakfar', fruit1: 'oakfar', fruit2: 'oakfar', fruit3: 'oakfar', oakmid: 'oakfar', fruitmid: 'oakfar', poplar: 'poplarfar', fir: 'firfar', gum: 'gumfar', gum2: 'gumfar', mulga: 'mulgafar', spinifex: 'spinifexfar', palm: 'palmfar', palm2: 'palmfar', marram: 'marramfar', cherry: 'cherryfar', cherry2: 'cherryfar', pine: 'pinefar', hanok: 'hanokfar', hanok2: 'hanokfar', tower0: 'farblock0', tower1: 'farblock0', tower2: 'farblock1', tower3: 'farblock1', tower4: 'farblock0', low0: 'farblock2', low1: 'farblock2' }, close = small ? 65 : 110, l = {}; for (const name in things) things[name].forEach((p, i) => { const off = Math.hypot(p[0] - mx, p[2] - mz); if (small && (i % 2 && (/far$|bush/.test(name) || off > 170) || name === 'marram' && off > 70 && i % 3)) return; const n = FAR[name] && K[FAR[name]] && Math.hypot(p[0] - mx, p[2] - mz) > (/^(spinifex|marram)$/.test(name) ? close * 0.8 : /^hanok/.test(name) ? close * 1.6 : /^(tower|low)/.test(name) ? close * 1.8 : close) ? FAR[name] : name; (l[n] = l[n] || []).push(p); });
  for (const name in l) if (K[name]) stand(K[name], l[name]);
  // the river: a band a little wider than its bed, so the banks draw the shore. runs: stretches between waterfalls, with their own height and width
  const runs = H.runs || (H.river ? [H.river] : []); let R = null; if (runs.length) { const pos = [], fl = [], st = [], ix = [], w = H.wide || 11, foam = (v, i) => { const a = v[Math.max(0, i - 2)], e = v[Math.min(v.length - 1, i + 2)]; return a.length > 2 ? clamp(((a[2] - e[2]) / (Math.hypot(e[0] - a[0], e[1] - a[1]) || 1) - 0.12) / 0.7, 0, 1) : 0; }; let s = 0; for (const riv of runs) riv.forEach((p, i) => { const a = riv[Math.max(0, i - 1)], e = riv[Math.min(riv.length - 1, i + 1)], l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, nx = -(e[1] - a[1]) / l, nz = (e[0] - a[0]) / l, y = p.length > 2 ? p[2] : H.water, k = (p.length > 3 ? p[3] : w) * (H.runs && riv === runs[0] ? Math.min(1, 0.25 + i * 0.25) : 1); if (i) s += Math.hypot(p[0] - a[0], p[1] - a[1]); for (const q of [-1, 1]) { pos.push(p[0] + nx * k * q, y, p[1] + nz * k * q); fl.push(q * (H.clear ? 6.2 : k), s); st.push(foam(riv, i)); } if (i) { const j = pos.length / 3 - 2; ix.push(j - 2, j - 1, j, j, j - 1, j + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('flow', new THREE.Float32BufferAttribute(fl, 2)); g.setAttribute('steep', new THREE.Float32BufferAttribute(st, 1)); g.setIndex(ix); R = new THREE.Mesh(g, H.clear ? ford(5.4) : water({ color: H.blue, sky: H.sky }));   /* clear ones have a ragged, foaming rim, as the ford in a race has */ R.renderOrder = 1; group.add(R); }
  // the sea: one clear sheet over a bed that is painted as deep as it lies; deep: metres of water, from which the surf comes
  let O = null; if (H.sea !== undefined) { const S = H.sea, pos = [], deep = [], ix = [], at1 = new Int32Array(n * n).fill(-1), cell = 2 * half / (n - 1), put = (x, z, d) => { pos.push(x, S, z); deep.push(d); return deep.length - 1; }, pt = p => at1[p] < 0 ? (at1[p] = put(mx - half + (p % n) * cell, mz - half + Math.floor(p / n) * cell, S - near[p])) : at1[p];
    const quad = (p, k) => ix.push(pt(p), pt(p + n * k), pt(p + k), pt(p + k), pt(p + n * k), pt(p + n * k + k)), B = small ? 8 : 5;   // out where it is deep and no surf runs one square does for many
    for (let J = 0; J < n - 1; J += B) for (let I = 0; I < n - 1; I += B) { let top = -1e9, low = 1e9; for (let j = J; j <= Math.min(n - 1, J + B); j++) for (let i = I; i <= Math.min(n - 1, I + B); i++) { const h = near[j * n + i]; top = Math.max(top, h); low = Math.min(low, h); } if (low > S + 0.05) continue;
      if (top < S - 1.8 && J + B < n && I + B < n) { quad(J * n + I, B); continue; } for (let j = J; j < Math.min(n - 1, J + B); j++) for (let i = I; i < Math.min(n - 1, I + B); i++) { const p = j * n + i; if (Math.min(near[p], near[p + 1], near[p + n], near[p + n + 1]) < S + 0.05) quad(p, 1); } }
    for (const [x0, x1, z0, z1] of [[-reach, reach, -reach, -half], [-reach, reach, half, reach], [-reach, -half, -half, half], [half, reach, -half, half]]) { const q = [put(mx + x0, mz + z0, 14), put(mx + x0, mz + z1, 14), put(mx + x1, mz + z0, 14), put(mx + x1, mz + z1, 14)]; ix.push(q[0], q[1], q[2], q[2], q[1], q[3]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('deep', new THREE.Float32BufferAttribute(deep, 1)); g.setIndex(ix); O = new THREE.Mesh(g, sea({ sky: H.sky })); O.renderOrder = 1; O.name = 'sea'; group.add(O); }
  await Promise.all([picN.ok, picF.ok]);
  const wet = (x, z) => { let d = 1e9; for (const riv of runs) for (let i = 1; i < riv.length; i++) { const [ax, az] = riv[i - 1], dx = riv[i][0] - ax, dz = riv[i][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return d; };
  const uv = (x, z) => [(x - mx + half) / (2 * half), 1 - (z - mz + half) / (2 * half)];
  let users = 0; const all = () => { const l = []; group.traverse(x => x.isMesh && l.push(x)); return l; };
  /* the same land in several scenes (the preview, the start line): use() gives it to one, end() takes it back; nobody there, nothing kept */
  const left = () => { if (--users > 0) return; lands.delete(id); for (const x of all()) { if (x.isInstancedMesh) x.dispose(); else { x.geometry.dispose(); x.material.dispose(); } } for (const p of [id + (small ? '-near-s.webp' : '-near.webp'), id + '-far.webp']) { const q = pics.get(p); if (q) q.t.dispose(); pics.delete(p); } };
  const use = () => { const g = new THREE.Group(); users++; for (const x of all()) { let y; if (x.isInstancedMesh) { y = new THREE.InstancedMesh(x.geometry, x.material, 0); y.instanceMatrix = x.instanceMatrix; y.instanceColor = x.instanceColor; y.count = x.count; y.boundingSphere = x.boundingSphere; } else y = new THREE.Mesh(x.geometry, x.material); y.receiveShadow = x.receiveShadow; y.renderOrder = x.renderOrder; y.name = x.name; y.userData.shared = true; g.add(y); }
    return { group: g, end() { g.clear(); left(); } }; };
  /* only what one sees from x, z looking towards lx, lz: a wedge of the same land, for the start line (its camera never turns far) */
  const coarse = q => { const o = []; for (let j = 0; j < q - 1; j += 2) for (let i = 0; i < q - 1; i += 2) { const p = j * q + i, d = p + 2 * q; o.push(p, d, p + 2, p + 2, d, d + 2); } return o; };
  const view = (x, z, lx, lz, wide = 0.95) => { const g = new THREE.Group(), own = [], a0 = Math.atan2(lz - z, lx - x), sees = (px, pz, r) => { const dx = px - x, dz = pz - z, d = Math.hypot(dx, dz); if (d < 45 + r) return true; const a = Math.abs(((Math.atan2(dz, dx) - a0) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); return a < wide + r / d; };
    for (const q of [A, B]) { const p = q.geometry.attributes.position, r = q === A ? 4 * half / n : 4 * reach / m, i0 = q === A && n % 2 ? coarse(n) : q.geometry.index.array, ix = []; for (let i = 0; i < i0.length; i += 3) if (sees(p.getX(i0[i]), p.getZ(i0[i]), r)) ix.push(i0[i], i0[i + 1], i0[i + 2]); const t = new THREE.BufferGeometry(); for (const k in q.geometry.attributes) t.setAttribute(k, q.geometry.attributes[k]); t.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); t.boundingSphere = q.geometry.boundingSphere; own.push(t); g.add(new THREE.Mesh(t, q.material)); }
    for (const q of [R, O]) if (q) { let e = q.geometry; if (q === O) { const p = e.attributes.position, i0 = e.index.array, ix = []; for (let i = 0; i < i0.length; i += 3) if (sees(p.getX(i0[i]), p.getZ(i0[i]), 20) || e.attributes.deep.getX(i0[i]) === 14) ix.push(i0[i], i0[i + 1], i0[i + 2]); e = new THREE.BufferGeometry(); for (const k in q.geometry.attributes) e.setAttribute(k, q.geometry.attributes[k]); e.setIndex(ix); e.boundingSphere = q.geometry.boundingSphere || (q.geometry.computeBoundingSphere(), q.geometry.boundingSphere); own.push(e); } const t = new THREE.Mesh(e, q.material); t.renderOrder = 1; g.add(t); }
    const h = {}; for (const name in things) for (const p of things[name]) { const d = Math.hypot(p[0] - x, p[2] - z), k = FAR[name] && K[FAR[name]] && d > (/^(hanok|tower|low)/.test(name) ? small ? 48 : 170 : small ? /^[pc]/.test(name) ? 24 : 36 : 85) ? FAR[name] : name; if (!K[k] || !sees(p[0], p[2], 6) || small && d > 110 && Math.round(p[0] + p[2]) % (d > 180 ? 5 : 3) || /bush|rock|bale|azalea/.test(k) && d > (small ? 90 : 170) || small && /^marram/.test(k) && d > 30 && Math.round(p[0] * 7 + p[2]) % 3) continue; (h[k] = h[k] || []).push(p); }
    const was = new Set(group.children); for (const k in h) stand(K[k], h[k]); for (const q of [...group.children]) if (!was.has(q)) { group.remove(q); own.push(q); g.add(q); }
    g.traverse(q => { q.userData.shared = true; }); users++; return { group: g, end() { for (const q of own) q.dispose(); g.clear(); left(); } }; };
  return { id, use, view, mid: [mx, mz], half, reach, group, height, wet, uv, ground, things, info: H, near: A, far: B, river: R, sway: windy ? (keep) => { const l = things.wheat.filter((p, i) => (!small || i % 2) && keep(p[0], p[2])); return tufts(l); } : null };
}
