/* mountain3d.js: the Mountain. The first one Stamp the Word's opening film had.
   Since v2.415.0 the film flies over mountain-world.js; the clouds and petals are still drawn here, and the
   Mountain race track takes its tree with the twelve fruits from here (race-tracks/mountain.js).
   The owner, 25 Dec 2026: "very tall Mt. Fuji style", "lush and green
   mountain, but the top greenery is just coloured white", "nice fading from
   green to a white capped top", "with a river flowing through it", "a tree of
   life with 12 fruits".
   Fuji's shape with trees and meadows all over it; higher up the same trees
   and meadows turn white, slowly, with no line anywhere. The river springs up
   in front of the hall and runs down in falls and bends, past the tree. The
   building is our own, no real one. Everything that moves is a function of
   the time it is given.
     mountain(o)   a Group, foot at y = 0, middle at x = z = 0, best side to +z,
                   with .height, .radius, .light and .tick(t, { eye, doors }).
                   o.lite    for slow devices; o.mid between that and full
                   o.mini    very light, to stand behind a race: under 15,000
                             triangles and 6 draw calls, no hall doors, no sky
                   o.around  right from every side; without it only the side
                             that faces +z is made
                   o.bare    no sky, clouds, birds, petals (the caller has its own)
                   o.free(x, z)  true where no tree may stand (a road)
     shade(h, out, n)   the greenery's colour from 0 (foot, green) to 1 (top, white)
     ground(x, z), riverAt(r)    where the land and the water are
     river(points, width, { lite }), tree({ lite })   the water and the tree of
                   life alone, each with .tick(t)
     treeShape(kind, { lite, far })   0 round, 1 slim, 2 bush: one geometry, its
                   own shade in it, to be coloured by shade(h)
     petals(), puffs(), cloudTex(), skyDome(), leafy()   for a scene beside it */
import { THREE, TAU, HP, P, merge, box, cyl, ball, cone, rod, slab, paint, glow, tex, soft, flags, rnd, clamp, lerp, ease } from './podium3d-kit.js?v=2';

const smooth = (a, b, x) => ease((x - a) / (b - a)), C = h => new THREE.Color(h);
/* soft noise from the place alone: every device grows the same mountain */
const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j), h = (a, b) => rnd(a * 17.13 + b * 91.7); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); };
const fbm = (x, y) => n2(x, y) * 0.55 + n2(x * 2.1 + 7, y * 2.1) * 0.3 + n2(x * 4.3, y * 4.3 + 3) * 0.15;

export const H = 60, R = 112, TOP = 15;          // height, foot, and the flat top the hall stands on
const slope = r => H * Math.pow(1 - clamp((r - TOP) / (R - TOP), 0, 1), 2.15);
/* the river: for every distance from the middle one direction, and one height
   that goes down in steps: pool, fall, pool. a is measured from +z, to the right */
const LIP = 10.4, FALLS = 9;
export const riverA = r => { const d = Math.max(0, r - LIP), q = Math.min(1, d / 9); return q * (9.5 * Math.sin(d * 0.118) + 3.2 * Math.sin(d * 0.29 + 1)) / Math.max(r, 10); };
const stepped = r => { const q = clamp((r - LIP) / (R - LIP), 0, 1), k = Math.pow(q, 0.72) * FALLS, i = Math.floor(k), f = smooth(0.56, 0.86, k - i), at = j => slope(LIP + Math.pow(clamp(j / FALLS, 0, 1), 1 / 0.72) * (R - LIP)); return lerp(at(i), at(i + 1), f * 0.86 + 0.14 * (k - i)); };
export const riverY = r => r < LIP ? H - 0.42 : Math.min(stepped(r), slope(r) + 1.5) - 0.42;
export const riverW = r => 1.35 + clamp((r - LIP) / 40, 0, 1) * 1.7;
export const riverAt = r => { const a = riverA(r); return [Math.sin(a) * r, riverY(r), Math.cos(a) * r]; };
export function ground(x, z) {
  const r = Math.hypot(x, z), a = Math.atan2(x, z), far = clamp((r - TOP) / 22, 0, 1);
  let y = slope(r) + far * ((fbm(Math.sin(a) * 5 + 30, Math.cos(a) * 5 + 20 + r * 0.03) - 0.5) * 7.5 * (1 - 0.5 * r / R) + (fbm(x * 0.13 + 50, z * 0.13 + 50) - 0.5) * 2.6);
  if (z > 0) { const d = r * Math.abs(a - riverA(r)), w = riverW(r), k = smooth(w * 0.8, w * 0.8 + 3 + far * 3.5, d); y = lerp(riverY(r) - 0.55 * smooth(w * 1.15, w * 0.5, d) + 0.35 * smooth(w * 0.85, w * 1.25, d), y, k); }
  return y;
}
/* how white the greenery is: 0 all green, 1 all white; the noise lets the two mingle */
export const white = (y, n) => smooth(0.34, 0.86, y / H + (n - 0.5) * 0.34);

const GRASS = ['#4a9a30', '#6fb63c', '#2f7d30', '#93c84c'].map(C), PALE = ['#fbfffa', '#ffffff', '#e6f5ea', '#fffaf4'].map(C);
const LEAF = ['#2a7d38', '#43983a', '#1c6a3b', '#67ac3a', '#348a49'].map(C), LEAFW = [[1.14, 1.08, 1.11], [1.1, 1.06, 1.08], [1.08, 1.06, 1.1], [1.18, 1.05, 1.08], [1.12, 1.08, 1.11]].map(c => new THREE.Color(...c));   // over 1: the shade in the leaves is minty, so white needs a little more light

/* real leaves, standing out all over a crown: balls [x, y, z, radius], how many, how long */
function leaves(L, balls, n, len, lo, hi, a, b, flat = 0.9) {
  const g = new THREE.BufferGeometry(), p = [], nn = [], cl = [], N = new THREE.Vector3(), U = new THREE.Vector3(), S = new THREE.Vector3(), at = new THREE.Vector3(), c = new THREE.Color(), A = C(a), B = C(b), tot = balls.reduce((q, x) => q + x[3] * x[3], 0);
  const put = (v, q) => { p.push(v.x, v.y, v.z); nn.push(N.x, N.y, N.z); cl.push(q.r, q.g, q.b); }; let i = 0;
  for (const q of balls) for (let m = Math.ceil(n * q[3] * q[3] / tot); m > 0; m--) { i++; const y = rnd(i * 1.3 + len) * 1.8 - 0.8, t = rnd(i * 2.7 + 5) * TAU, w = Math.sqrt(Math.max(0, 1 - y * y)); N.set(Math.cos(t) * w, y, Math.sin(t) * w); at.set(q[0], q[1], q[2]).addScaledVector(N, q[3] * 0.97); at.y = q[1] + (at.y - q[1]) * flat;
    if (balls.some(o => o !== q && Math.hypot(at.x - o[0], (at.y - o[1]) / flat, at.z - o[2]) < o[3] * 0.93)) continue;
    U.set(rnd(i + 0.2) - 0.5, -0.35 - rnd(i + 0.4) * 0.5, rnd(i + 0.6) - 0.5).addScaledVector(N, 0.62).normalize(); S.crossVectors(N, U).normalize(); const l = len * (0.7 + rnd(i + 0.8) * 0.6), k = clamp((at.y - lo) / (hi - lo), 0, 1); c.copy(A).lerp(B, clamp(k + (rnd(i + 0.9) - 0.5) * 0.5, 0, 1));
    const e = at.clone().addScaledVector(U, l), m1 = at.clone().addScaledVector(U, l * 0.42), x = m1.clone().addScaledVector(S, l * 0.27), z = m1.clone().addScaledVector(S, -l * 0.27), d = c.clone().multiplyScalar(0.7); put(at, d); put(e, c); put(x, c); put(at, d); put(z, d); put(e, c); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); let j = 0; const f = Object.assign(() => 0, {}); P(L, g, v => { const o = j++ * 3; return c.setRGB(cl[o], cl[o + 1], cl[o + 2]); }); return f;
}
const cb = new THREE.Color();
export function shade(h, out = new THREE.Color(), n = 0.5) { const i = Math.floor(clamp(n, 0, 0.999) * 5); return fade(out.copy(LEAF[i]), cb.copy(LEAFW[i]), white(h * H, n * 0.45 + 0.275)); }
/* from green to white by way of a fresh pale green, never through grey */
const MID = C('#a4d977'), fade = (out, w, k) => k < 0.45 ? out.lerp(MID, k / 0.45 * 0.62) : out.lerp(MID, 0.62).lerp(w, (k - 0.45) / 0.55);
export const treeShape = (kind = 0, o = {}) => treeGeo(kind, !!o.lite || !!o.far, !!o.far);
function treeGeo(kind, lite, far, mini) {
  const L = [], dark = (lo, hi, a, b) => v => { const k = clamp((v.y - lo) / (hi - lo), 0, 1); return C(a).lerp(C(b), k); }, n = mini ? 5 : lite ? 6 : 8, m = mini ? 3 : lite ? 4 : 5;
  if (kind === 0) { // a round tree
    if (!lite) cyl(L, 0.09, 0.13, 0.6, '#8d7a63', [0, 0.25, 0], undefined, 5);
    [[0, 1.05, 0, 0.72], [0.42, 0.82, 0.16, 0.5], [-0.4, 0.86, -0.1, 0.52], [0.05, 0.8, 0.44, 0.46], [0, 1.5, -0.05, 0.5]].slice(0, lite ? 3 : 5).forEach((b, i, all) => { ball(L, b[3], dark(0.35, 1.9, '#c0e0cf', '#dcefe4'), [b[0], b[1], b[2]], [1, 0.9, 1], n, m); if (!i && !far) leaves(L, all, lite ? 34 : 110, lite ? 0.36 : 0.31, 0.1, 1.7, '#cbe7d8', '#ffffff'); });
  } else if (kind === 1) { // a slim one, three skirts of leaves
    [[0.62, 1.0, 0.75], [0.5, 0.95, 1.3], [0.34, 0.85, 1.85]].forEach(c => cone(L, c[0], c[1], dark(0.3, 2.2, '#badccb', '#ffffff'), [0, c[2], 0], undefined, n));
  } else { ball(L, 0.42, dark(0, 0.7, '#c6e4d5', '#e4f3ea'), [0, 0.22, 0], [1.2, 0.8, 1.1], n, m); ball(L, 0.3, dark(0, 0.7, '#c6e4d5', '#e4f3ea'), [0.4, 0.16, 0.12], [1.1, 0.8, 1], n, m); if (!far) leaves(L, [[0, 0.22, 0, 0.47], [0.4, 0.16, 0.12, 0.32]], lite ? 14 : 34, 0.24, 0, 0.6, '#b4dac6', '#ffffff', 0.8); }
  return merge(L);
}
/* leaves: small light and dark tufts all over a tree, in its own colour */
export function leafy(size = 5.2, o = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLf;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLf = position * ' + size.toFixed(2) + ';\n#ifdef USE_INSTANCING\nvLf += instanceMatrix[3].xyz;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vLf; float lh(vec3 p){ p = fract(p * .1031 + .29); p += dot(p, p.zyx + 9.73); return abs(fract((p.x + p.y) * p.z) * 2. - 1.); }
      vec2 lc(vec3 x){ vec3 i = floor(x), f = fract(x); float d = 8., id = 0.; for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int c = 0; c <= 1; c++) { vec3 g = vec3(float(a), float(b), float(c) - step(f.z, .5)); float h = lh(i + g); vec3 o = g + .5 + .38 * (vec3(h, fract(h * 17.), fract(h * 41.)) * 2. - 1.) - f; float q = dot(o, o); if (q < d) { d = q; id = h; } } return vec2(sqrt(d), id); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q = lc(vLf); float e = smoothstep(.70, .30, q.x), wh = smoothstep(.35, .8, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))); diffuseColor.rgb *= mix(mix(vec3(.55, .70, .68), vec3(.84, .93, .90), wh), vec3(mix(1.14, 1.05, wh)), e * (.55 + .45 * q.y)); }`);
  }; m.customProgramCacheKey = () => 'leafy' + size; return m;
}
const water = () => new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, fogC: { value: C('#cfe9f7') } }, transparent: true,
  vertexShader: 'attribute float fall; varying vec2 u; varying float f, d; void main(){ u = uv; f = fall; vec4 p = modelViewMatrix * vec4(position, 1.0); d = -p.z; gl_Position = projectionMatrix * p; }',
  fragmentShader: `uniform float t; uniform vec3 fogC; varying vec2 u; varying float f, d;
    float h(vec2 p){ vec3 a_ = fract(vec3(p.xyx) * .1031 + .29); a_ += dot(a_, a_.yzx + 9.73); return abs(fract((a_.x + a_.y) * a_.z) * 2. - 1.); }
    float n(vec2 p){ vec2 i = floor(p), q = fract(p); q = q * q * (3. - 2. * q); return mix(mix(h(i), h(i + vec2(1, 0)), q.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), q.x), q.y); }
    void main(){ float run = u.y - t * mix(2.6, 6.5, f);
      float a = n(vec2(u.x * 7., run * .55)), b = n(vec2(u.x * 17. + 5., run * 1.1)), e = abs(u.x - .5) * 2.;
      vec3 deep = mix(vec3(.10, .55, .74), vec3(.34, .82, .90), a);
      float foam = smoothstep(.60, .82, b * .55 + a * .45 + f * .34) + smoothstep(.78, 1., e + a * .16) * .8;
      vec3 c = mix(deep, vec3(.97, 1., 1.), clamp(foam, 0., 1.) * mix(.8, .96, f));
      c += pow(n(vec2(u.x * 26., run * 2.6)), 9.) * 1.4;
      c = mix(c, fogC, smoothstep(120., 380., d) * .45);
      gl_FragColor = vec4(c, smoothstep(1.02, .86, e));
      #include <colorspace_fragment>
    }` });
/* soft things that always face you: clouds, mist, petals near the lens. list: [x, y, z, width, height, alpha, turn, drift] */
export function puffs(list, map) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv;
  const a = new Float32Array(list.length * 4), b = new Float32Array(list.length * 4); list.forEach((p, i) => { a.set([p[0], p[1], p[2], p[5]], i * 4); b.set([p[3], p[4], p[6] || 0, p[7] || 0], i * 4); });
  g.setAttribute('at', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('sz', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = list.length;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: map }, t: { value: 0 }, k: { value: 1 }, near: { value: 9 } },
    vertexShader: 'attribute vec4 at, sz; uniform float t, near; varying vec2 u; varying float o; void main(){ u = uv; vec3 w = at.xyz; w.x += sin(t * .13 + sz.w * 6.3) * sz.w * 2. + t * sz.w * .5; vec4 p = modelViewMatrix * vec4(w, 1.0); float s = sin(sz.z), k = cos(sz.z); vec2 q = position.xy * sz.xy; p.xy += vec2(q.x * k - q.y * s, q.x * s + q.y * k); o = at.w * smoothstep(near * .25, near, -p.z); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform sampler2D map; uniform float k; varying vec2 u; varying float o; void main(){ vec2 q = texture2D(map, u).rg; float a = o * k; gl_FragColor = vec4((vec3(.80, .885, .965) * max(0., q.x - q.y) + vec3(q.y)) * a, q.x * a); }', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const s = new THREE.Mesh(g, m); s.frustumCulled = false; s.tick = t => { m.uniforms.t.value = t; }; return s;
}
/* red: how thick the cloud is there; green: how much of that is lit from above (the rest is its blue shade) */
export function cloudTex() {
  const m = tex(384, 240, (c, W, Hh) => { c.fillStyle = '#000'; c.fillRect(0, 0, W, Hh); const s = W / 256;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 46; i++) { const a = rnd(i + pass * 60) * TAU, d = Math.pow(rnd(i + 200), 0.7), x = W / 2 + Math.cos(a) * d * 82 * s, up = Math.sin(a) * d * 34 * s, y = Hh / 2 + 8 * s + (up > 0 ? up * 0.6 : up) - (pass ? 5 * s : 0), r = (24 + rnd(i + 90) * 20 - d * 12) * s;
      const q = c.createRadialGradient(x, y, 1, x, y, r), col = pass ? '255,255,0' : '255,0,0', o = pass ? 0.34 : 0.42; for (let k = 0; k <= 8; k++) q.addColorStop(k / 8, `rgba(${col},${o * (1 - ease(k / 8))})`); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); }
  }); m.colorSpace = THREE.NoColorSpace; return m;
}
/* petals on the wind: each one's place comes from the time and from where the lens is */
export function petals(n, spread, size, col = ['#ffffff', '#fff3f0', '#f3fbf4']) {
  const g = new THREE.BufferGeometry(), pt = [[0, -0.5, 0], [0.3, -0.12, 0.16], [0.3, 0.28, 0.16], [0, 0.5, 0.02], [-0.3, 0.28, 0.16], [-0.3, -0.12, 0.16]]; g.setAttribute('position', new THREE.Float32BufferAttribute(pt.flat(), 3)); g.setIndex([0, 1, 3, 1, 2, 3, 0, 3, 5, 3, 4, 5]);   // a petal, bent along its middle
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, o: { value: new THREE.Vector3() }, w: { value: spread }, z: { value: size }, k: { value: 1 } },
    vertexShader: 'attribute vec4 s; uniform float t, w, z; uniform vec3 o; varying vec3 c; varying float a; void main(){ vec3 v = vec3(1.5 + s.w, -.75 - s.x * .5, .4) * t; vec3 q = mod(s.xyz * w + v - o, w) - .5 * w; q.x += sin(t * (1. + s.y) + s.z * 20.) * .4; float r = t * (1.5 + s.x * 2.5) + s.w * 20., n = sin(r), k = cos(r); vec3 p = position * z * (.6 + s.w * .8); p = vec3(p.x * k - p.z * n, p.y, p.x * n + p.z * k); float n2 = sin(r * .7), k2 = cos(r * .7); p = vec3(p.x, p.y * k2 - p.z * n2, p.y * n2 + p.z * k2); vec4 e = viewMatrix * vec4(q + o + p, 1.0); c = instanceColor * (.86 + .14 * k); a = smoothstep(.5, 0., abs(length(q) / w - .0) - .0) * smoothstep(3., 8., -e.z); gl_Position = projectionMatrix * e; }',
    fragmentShader: 'uniform float k; varying vec3 c; varying float a; void main(){ gl_FragColor = vec4(c, min(1., a * 1.6) * k); \n#include <colorspace_fragment>\n }' });
  const im = new THREE.InstancedMesh(g, m, n), s = new Float32Array(n * 4), cc = new THREE.Color(); for (let i = 0; i < n; i++) { s.set([rnd(i), rnd(i + 0.31), rnd(i + 0.57), rnd(i + 0.83)], i * 4); im.setColorAt(i, cc.set(col[i % col.length])); im.setMatrixAt(i, new THREE.Matrix4()); }
  g.setAttribute('s', new THREE.InstancedBufferAttribute(s, 4)); im.frustumCulled = false; im.tick = (t, eye) => { m.uniforms.t.value = t; m.uniforms.o.value.copy(eye); }; return im;
}
export function skyDome(rad, sunA, sunY) {
  const t = tex(2048, 1024, (c, W, Hh) => {
    const q = c.createLinearGradient(0, 0, 0, Hh * 0.62); [[0, '#2b86d9'], [0.42, '#5fb4ee'], [0.68, '#a9dcf7'], [0.80, '#fdf0d2'], [0.88, '#fff3da'], [1, '#e8f4fb']].forEach(s => q.addColorStop(...s)); c.fillStyle = q; c.fillRect(0, 0, W, Hh);
    const sx = W * sunA, sy = Hh * sunY; for (const [r, a] of [[430, 0.34], [210, 0.5], [84, 0.85]]) { const g = c.createRadialGradient(sx, sy, 2, sx, sy, r); g.addColorStop(0, `rgba(255,250,226,${a})`); g.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = g; c.fillRect(sx - r, sy - r, r * 2, r * 2); }
    for (let i = 0; i < 26; i++) { const x = rnd(i) * W, y = Hh * (0.2 + rnd(i + 20) * 0.25), k = 0.5 + rnd(i + 40); for (let j = 0; j < 9; j++) { const px = x + (j - 4) * 26 * k, r = (18 + rnd(i * 9 + j) * 16) * k, g = c.createRadialGradient(px, y, 0, px, y, r * 1.6); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.save(); c.translate(0, y * 0.62); c.scale(1, 0.38); c.fillRect(px - r * 2, y - r * 2, r * 4, r * 4); c.restore(); } }
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 40, 20), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -10; return m;
}

/* the hall on the top, seen from outside: white stone, golden ribs, a round
   window over the doors, two slim towers with banners. Faces +z. */
export const HALL = { z: -4.6, w: 12.4, d: 9, h: 7.2 };
function hall(g, lite, mini) {
  if (mini) { // the same building in a few strokes, one mesh
    const L = [], { w, d, h } = HALL, f = d / 2, y = 0.8, wall = h * 0.56, O = '#f0b93a', W = '#fffaf0', ry = y + wall + 2.05, disc = (r, c, x, yy, z, n = 14) => P(L, new THREE.CircleGeometry(r, n), c, [x, yy, z]);
    box(L, w + 4, 1.1, d + 3.4, '#efe6d4', [0, 0.2, 0]); box(L, w, wall, d, W, [0, y + wall / 2, 0]); cyl(L, w / 2, w / 2, d, v => Math.abs(v.z) > f - 0.05 ? W : '#fbeed3', [0, y + wall, 0], [HP, 0, 0], 18); box(L, w + 0.7, 0.34, d + 0.7, O, [0, y + wall, 0]);
    for (const z of [-f, 0, f]) P(L, new THREE.TorusGeometry(w / 2 + 0.05, 0.24, 4, 14, Math.PI), O, [0, y + wall, z]);
    for (const z of [f + 0.1, -f - 0.1]) { const k = Math.sign(z), a = k < 0 ? Math.PI : 0; P(L, new THREE.TorusGeometry(1.7, 0.26, 4, 16), O, [0, ry, z]); P(L, new THREE.CircleGeometry(1.7, 14), '#ffe9ae', [0, ry, z], [0, a, 0]); for (const x of [-4.35, 0, 4.35]) { box(L, x ? 1.5 : 2.6, x ? 2.6 : 3.2, 0.16, x ? '#ffe9ae' : '#b9732e', [x, y + (x ? 1.4 : 1.6), z - k * 0.04]); } for (const x of [-5.85, -2.4, 2.4, 5.85]) cyl(L, 0.32, 0.36, wall, '#ffffff', [x, y + wall / 2, z + k * 0.35], undefined, 7); }
    for (const k of [1, -1]) { const x = k * (w / 2 + 1.15), z = f - 1.1; cyl(L, 1, 1.15, h + 1.9, W, [x, y + (h + 1.9) / 2, z], undefined, 10); P(L, new THREE.SphereGeometry(1.25, 10, 5, 0, TAU, 0, HP), O, [x, y + h + 1.7, z], undefined, [1, 1.3, 1]); rod(L, [x, y + h + 3, z], [x, y + h + 5.2, z], 0.08, O, 4); P(L, new THREE.PlaneGeometry(2.3, 1.1), '#e8372a', [x + 1.15, y + h + 4.6, z]); }
    const o = new THREE.Mesh(merge(L), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); o.position.set(0, H, HALL.z); g.add(o); return o;
  }
  const L = [], G = [], W = '#fffaf0', S = '#e9dfcc', O = '#f0b93a', { w, d, h } = HALL, f = d / 2, seg = lite ? 14 : 26;
  for (let i = 0; i < 4; i++) P(L, slab(w + 4.6 - i * 1.0, 0.3, d + 4 - i * 0.9, 0.2), i % 2 ? '#fff6e6' : S, [0, i * 0.3 - 0.35, 0]);
  const y = 0.8, wall = h * 0.56, arch = (x, z, ww, hh, col, into, dep = 0.12, ry = 0) => { const s = new THREE.Shape(); s.moveTo(-ww / 2, 0); s.lineTo(-ww / 2, hh - ww / 2); s.absarc(0, hh - ww / 2, ww / 2, Math.PI, 0, true); s.lineTo(ww / 2, 0); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: dep, bevelEnabled: false, curveSegments: 14 }); e.deleteAttribute('uv'); P(into, e, col, [x, y, z], [0, ry, 0]); };
  /* the body, with a round roof along its length; its front is a half round wall */
  P(L, new THREE.BoxGeometry(w, wall, d), W, [0, y + wall / 2, 0]);
  const hs = new THREE.Shape(); hs.absellipse(0, 0, w / 2, w / 2 * 0.86, 0, Math.PI, false); hs.closePath(); const half = new THREE.ExtrudeGeometry(hs, { depth: d, bevelEnabled: false, curveSegments: seg }); half.deleteAttribute('uv'); P(L, half, v => Math.abs(v.z) > f - 0.01 ? W : '#fbeed3', [0, y + wall, -f]);
  for (let i = 0; i <= 6; i++) P(L, new THREE.TorusGeometry(w / 2 + 0.1, i % 6 ? 0.13 : 0.24, 6, seg, Math.PI), O, [0, y + wall, lerp(-f, f, i / 6)], [0, 0, 0], [1, 0.86, 1]);
  for (let i = 1; i < 8; i++) { const a = i / 8 * Math.PI; box(L, 0.12, 0.12, d + 0.2, O, [Math.cos(a) * (w / 2 + 0.05), y + wall + Math.sin(a) * (w / 2 + 0.05) * 0.86, 0], [0, 0, a]); }
  box(L, w + 0.7, 0.3, d + 0.7, O, [0, y + wall, 0]); box(L, w + 0.45, 0.24, d + 0.45, S, [0, y + wall - 0.28, 0]);
  /* the front: doors, arches, columns, the round window */
  const Z = f + 0.02; arch(0, Z, 2.9, 3.9, O, L, 0.3); for (const x of [-4.35, 4.35]) { arch(x, Z, 1.7, 3.0, O, L, 0.16); arch(x, Z + 0.06, 1.36, 2.8, '#ffe9ae', G, 0.13); }
  for (const x of [-5.85, -2.75, 2.75, 5.85]) { cyl(L, 0.3, 0.34, wall, '#ffffff', [x, y + wall / 2, Z + 0.45], undefined, 12); cyl(L, 0.46, 0.46, 0.22, O, [x, y + 0.1, Z + 0.45], undefined, 12); cyl(L, 0.5, 0.36, 0.3, O, [x, y + wall - 0.35, Z + 0.45], undefined, 12); }
  const ry = y + wall + 2.05; P(L, new THREE.TorusGeometry(1.75, 0.26, 10, 40), O, [0, ry, Z + 0.1]); P(G, new THREE.CircleGeometry(1.7, 40), v => { const k = Math.hypot(v.x, v.y - ry) / 1.7; return C('#fffbe8').lerp(C('#ffd774'), k); }, [0, ry, Z + 0.06]);
  for (const x of [-3.1, 3.1]) { P(L, new THREE.TorusGeometry(0.62, 0.14, 8, 28), O, [x, ry - 1.05, Z + 0.06]); P(G, new THREE.CircleGeometry(0.6, 28), '#ffe9ae', [x, ry - 1.05, Z + 0.04]); }
  for (let i = 0; i < 17; i++) { const a = lerp(0.2, Math.PI - 0.2, i / 16); ball(L, 0.17, i % 2 ? '#ffe08a' : O, [Math.cos(a) * (w / 2 - 0.62), y + wall + Math.sin(a) * (w / 2 - 0.62) * 0.86, Z + 0.02], undefined, 8, 6); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; box(L, 3.4, 0.11, 0.12, O, [0, ry, Z + 0.1], [0, 0, a]); } cyl(L, 0.42, 0.42, 0.18, O, [0, ry, Z + 0.12], [HP, 0, 0], 20);
  for (const k of [1, -1]) for (let i = 0; i < 4; i++) { const z = lerp(-f + 1.2, f - 1.2, i / 3); arch(k * (w / 2 + (k > 0 ? 0.02 : 0.12)), z + (k > 0 ? 0.5 : -0.5) * 0, 1.3, 2.9, '#ffe9ae', G, 0.1, HP); }
  /* two slim towers */
  for (const k of [1, -1]) { const x = k * (w / 2 + 1.15), z = f - 1.1; cyl(L, 1.0, 1.15, h + 1.9, W, [x, y + (h + 1.9) / 2 - 0.3, z], undefined, 18); for (const q of [0.05, 0.52, 0.93]) cyl(L, 1.16 - q * 0.08, 1.16 - q * 0.08, 0.2, O, [x, y + (h + 1.9) * q, z], undefined, 18);
    P(L, new THREE.SphereGeometry(1.16, 18, 10, 0, TAU, 0, HP), O, [x, y + h + 1.55, z], undefined, [1, 1.35, 1]); rod(L, [x, y + h + 3, z], [x, y + h + 5, z], 0.06, O, 6); ball(L, 0.17, '#ffe08a', [x, y + h + 5.05, z]); arch(x, z + 1.06, 0.62, 2.1, '#ffe9ae', G, 0.1); }
  const m = new THREE.Mesh(merge(L), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), q = new THREE.Mesh(merge(G), glow({ fog: true })), o = new THREE.Group(); o.add(m, q);
  /* the doors swing open; behind them there is only light */
  const D = [1, -1].map(k => { const e = [], s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(1.28, 0); s.lineTo(1.28, 2.3); s.absarc(0, 2.3, 1.28, 0, HP, false); s.closePath(); const b = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false, curveSegments: 12 }); b.deleteAttribute('uv'); P(e, b, '#b9732e', [-1.28, 0, 0]); for (const yy of [0.5, 1.5, 2.4]) box(e, 1.0, 0.12, 0.2, O, [-0.6, yy, 0.06]); ball(e, 0.1, '#ffe08a', [-1.1, 1.3, 0.2]); const v = new THREE.Mesh(merge(e), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), pv = new THREE.Group(); pv.add(v); pv.position.set(k * 1.28, y, Z + 0.32); pv.scale.x = k; o.add(pv); return pv; });
  const lt = []; arch(0, Z + 0.26, 2.56, 3.6, '#fffbea', lt, 0.05); o.add(new THREE.Mesh(merge(lt), glow({ fog: false })));
  o.doors = k => D.forEach((p, i) => { p.rotation.y = (i ? -1 : 1) * 1.9 * k; });
  const F = [1, -1].map(k => [k * (w / 2 + 1.15), y + h + 4.85, f - 1.1, k > 0 ? 0.25 : Math.PI - 0.25, 2.5, 1.15, '#e8372a']); const fl = flags(F); o.add(fl); o.tick = t => fl.tick(t * 0.48); /* as calm as the flags of 13 Universe (land-light.js, CLOTH) */
  o.position.set(0, H, HALL.z); g.add(o); return o;
}

/* the tree of life beside the river, with its twelve fruits, each a colour of
   its own. Neighbours are chosen so that no two like colours hang side by side. */
export const LIFE = { x: -7.6, z: 7.4 };
export const FRUITS = ['#c5295c', '#77c1df', '#f7d147', '#20237a', '#65af48', '#da6a34', '#3b65a2', '#98c6b6', '#721d81', '#d89735', '#48a0e3', '#429457'];
const HANG = [[-1.5, 6.5], [0.1, 7.05], [1.7, 6.45], [-3.0, 5.15], [-1.45, 4.95], [0.2, 5.45], [1.75, 4.9], [3.15, 5.05], [-2.35, 3.55], [-0.75, 3.55], [0.95, 3.6], [2.5, 3.5]];
export function tree({ lite, mini } = {}) {
  lite = lite || mini;
  const L = [], T = [], o = new THREE.Group(), bark = v => C('#b98c5e').lerp(C('#e9cfa4'), clamp(v.y / 4, 0, 1));
  const limb = (pts, r0, r1) => { const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), k = mini ? 4 : lite ? 8 : 14, gm = new THREE.TubeGeometry(cv, k, 1, 14), p = gm.attributes.position, q = new THREE.Vector3(), m = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 15) / k; cv.getPointAt(u, m); q.fromBufferAttribute(p, i).sub(m).multiplyScalar(lerp(r0, r1, Math.pow(u, 0.7)) * (1 + 0.12 * Math.sin((i % 15) / 14 * TAU * 3))).add(m); p.setXYZ(i, q.x, q.y, q.z); } gm.deleteAttribute('uv'); gm.computeVertexNormals(); P(T, gm, bark); };
  limb([[0, -0.3, 0], [0.25, 1.1, 0.1], [-0.12, 2.3, 0], [0.1, 3.6, 0]], 0.95, 0.4); limb([[0.1, 1.6, 0], [1.1, 2.6, 0.2], [2.5, 3.6, 0]], 0.42, 0.14); limb([[0, 1.8, 0], [-1.2, 2.7, 0.2], [-2.6, 3.7, 0]], 0.42, 0.14); limb([[0, 2.4, 0], [0.4, 3.4, 0.9], [0.8, 4.4, 1.2]], 0.34, 0.12);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; limb([[Math.cos(a) * 0.3, 0.5, Math.sin(a) * 0.3], [Math.cos(a) * 1.0, 0.1, Math.sin(a) * 1.0], [Math.cos(a) * 1.7, -0.25, Math.sin(a) * 1.7]], 0.4, 0.14); }
  const lf = v => C('#a6d5bc').lerp(C('#cfe9dc'), clamp((v.y - 2.9) / 3.6, 0, 1)), n = mini ? 8 : lite ? 12 : 20, m = mini ? 5 : lite ? 8 : 14;
  [[0, 5.5, -0.5, 2.3], [-2.2, 4.7, -0.3, 1.75], [2.3, 4.7, -0.3, 1.75], [-1.2, 6.4, -0.4, 1.6], [1.3, 6.4, -0.4, 1.6], [0, 7.1, -0.6, 1.35], [-3.3, 4.4, -0.4, 1.15], [3.4, 4.4, -0.4, 1.15], [-1.6, 3.9, 0.2, 1.1], [1.7, 3.9, 0.2, 1.1], [0, 4.3, 0.4, 1.3], [0, 5.4, -2.0, 2.0], [-2, 5, -1.8, 1.6], [2, 5, -1.8, 1.6]].forEach((b, i, all) => { ball(L, b[3], lf, [b[0], b[1], b[2]], [1, 0.86, 1], n, m); if (!i) leaves(L, all, mini ? 150 : lite ? 800 : 3400, mini ? 1 : lite ? 0.62 : 0.46, 1.6, 6.4, '#c4e6d5', '#ffffff', 0.86); });
  /* the fruits: their own light in them, so each keeps its colour in the shade */
  const at = i => { const p = HANG[i]; return [p[0], p[1], 2.12 - Math.abs(p[0]) * 0.17 - Math.abs(p[1] - 4.7) * 0.28]; };
  if (mini) { FRUITS.forEach((c, i) => { const p = at(i); ball(T, 0.55, v => C(c).multiplyScalar(0.95 + 0.35 * clamp((v.y - p[1] + 0.5) / 0.5, -0.4, 1)), [p[0], p[1] - 0.5, p[2]], undefined, 9, 7); }); o.add(new THREE.Mesh(merge(T.concat(L)), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); o.tick = () => {}; return o; }
  o.add(new THREE.Mesh(merge(T), paint())); const crown = new THREE.Mesh(merge(L), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); o.add(crown);
  const body = new THREE.SphereGeometry(0.46, 20, 14), sm = [], out = new THREE.SphereGeometry(0.495, 16, 12); body.translate(0, -0.5, 0); out.translate(0, -0.5, 0); rod(sm, [0, -0.1, 0], [0.03, 0.34, -0.15], 0.045, '#8a5f38', 5); ball(sm, 0.16, '#5fae3c', [0.17, 0.02, 0.04], [1.25, 0.35, 0.7], 8, 5);
  const mt = new THREE.MeshPhongMaterial({ shininess: 70, specular: '#8f8f8f' }); mt.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor * .4;'); };
  const halo = new THREE.MeshBasicMaterial({ map: soft('rgba(255,250,214,.9)', 0.25), transparent: true, depthWrite: false, opacity: 0.55 }), hg = new THREE.PlaneGeometry(1.9, 1.9); hg.translate(0, -0.5, -0.4);
  const sets = [[body, mt], [out, new THREE.MeshBasicMaterial({ side: THREE.BackSide })], [merge(sm), paint()], [hg, halo]].map(q => { const im = new THREE.InstancedMesh(q[0], q[1], 12); im.frustumCulled = false; o.add(im); return im; });
  FRUITS.forEach((c, i) => { sets[0].setColorAt(i, C(c)); sets[1].setColorAt(i, C(c).multiplyScalar(0.34)); });
  const D = new THREE.Object3D(); o.tick = t => { for (let i = 0; i < 12; i++) { D.position.set(...at(i)); D.rotation.set(Math.sin(t * 1.1 + i) * 0.06, 0, Math.sin(t * 1.3 + i * 1.9) * 0.09); D.updateMatrix(); for (const m of sets) m.setMatrixAt(i, D.matrix); } for (const m of sets) m.instanceMatrix.needsUpdate = true; crown.rotation.z = Math.sin(t * 0.7) * 0.008; halo.opacity = 0.5 + 0.12 * Math.sin(t * 1.6); };
  o.tick(0);
  return o;
}

const LIGHT = { bg: '#bfe3f8', fog: ['#cfe9f7', 150, 640], sky: '#e3f3ff', ground: '#c6dcc8', amb: 2.35, key: '#fff0cf', keyK: 2.3, keyAt: [46, 60, 58] };
/* bright water along points [x, y, z]; it foams by itself where it falls */
export function river(points, width) {
  const RP = [], RU = [], RF = [], RI = []; let run = 0;
  points.forEach((p, i) => { const a = points[Math.max(0, i - 1)], q = points[Math.min(points.length - 1, i + 1)], ww = Array.isArray(width) ? width[i] : width, tx = q[0] - a[0], tz = q[2] - a[2], l = Math.hypot(tx, tz) || 1, drop = clamp((a[1] - q[1]) / l / 1.9 - 0.35, 0, 1); if (i) run += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]);
    for (const k of [-1, 1]) { RP.push(p[0] + tz / l * ww * k, p[1] + 0.12 + drop * 0.12, p[2] - tx / l * ww * k); RU.push((k + 1) / 2, run); RF.push(drop); } if (i) { const A = i * 2 - 2; RI.push(A, A + 1, A + 2, A + 1, A + 3, A + 2); } });
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(RP, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(RU, 2)); rg.setAttribute('fall', new THREE.Float32BufferAttribute(RF, 1)); rg.setIndex(RI);
  const m = new THREE.Mesh(rg, water()); m.material.side = THREE.DoubleSide; m.frustumCulled = false; m.tick = t => { m.material.uniforms.t.value = t; }; return m;
}

export function mountain(o = {}) {
  const mini = !!o.mini, lite = !!o.lite || mini, mid = !!o.mid && !lite, bare = !!o.bare || mini, round = !!o.around, g = new THREE.Group(), free = o.free || (() => false);
  const sky = bare ? null : skyDome(620, 0.80, 0.30); if (sky) g.add(sky);
  /* the ground: rings, close together near the top */
  const rings = mini ? 28 : lite ? 84 : 132, rays = mini ? 56 : (lite ? 110 : 190) * (round ? 1.3 : 1) | 0, arc = round ? Math.PI : 2.15, pos = [], col = [], uv = [], idx = [], c = new THREE.Color(), w = new THREE.Color();
  for (let i = 0; i <= rings; i++) { const r = i === 0 ? 0.01 : R * 1.02 * Math.pow(i / rings, 1.25); for (let j = 0; j <= rays; j++) { const q = j / rays * 2 - 1, a = Math.sign(q) * Math.pow(Math.abs(q), round ? 1.2 : 1.45) * arc, x = Math.sin(a) * r, z = Math.cos(a) * r, y = ground(x, z); pos.push(x, y, z); uv.push(x / 5, z / 5);
    const n = fbm(x * 0.09 + 9, z * 0.09 + 9), m = fbm(x * 0.3, z * 0.3 + 40), k = white(y, fbm(x * 0.16 + 80, z * 0.16)); c.copy(GRASS[2]).lerp(GRASS[0], smooth(0.2, 0.5, n)).lerp(GRASS[1], smooth(0.45, 0.72, n)).lerp(GRASS[3], smooth(0.6, 0.8, m) * 0.7); w.copy(PALE[2]).lerp(PALE[0], smooth(0.25, 0.5, n)).lerp(PALE[3], smooth(0.6, 0.8, m) * 0.6); fade(c, w, k); col.push(c.r, c.g, c.b);
    if (i && j) { const A = (i - 1) * (rays + 1) + j - 1, B = A + 1, D = i * (rays + 1) + j - 1, E = D + 1; idx.push(A, D, B, B, D, E); } } }
  const land = new THREE.BufferGeometry(); land.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); land.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); land.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); land.setIndex(idx); land.computeVertexNormals();
  const tuft = tex(256, 256, (x, W) => { x.fillStyle = '#f2f2f2'; x.fillRect(0, 0, W, W); for (let i = 0; i < 900; i++) { const a = rnd(i) * W, b = rnd(i + 3) * W, k = 214 + Math.floor(rnd(i + 7) * 41); x.strokeStyle = `rgba(${k},${k},${k},.7)`; x.lineWidth = 2; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 2, b - 6, a + (rnd(i + 5) - 0.5) * 12, b - 11); x.stroke(); } for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.arc(rnd(i + 31) * W, rnd(i + 57) * W, 2.4, 0, TAU); x.fill(); } }); tuft.wrapS = tuft.wrapT = THREE.RepeatWrapping;
  g.add(new THREE.Mesh(land, new THREE.MeshLambertMaterial({ vertexColors: true, map: tuft })));
  /* the trees: the same ones all the way up; only their leaves change */
  const N = o.trees || (mini ? 120 : (lite ? 1700 : mid ? 3600 : 4600) * (round ? 1.35 : 1)), sets = [[], [], [], [], []], O = new THREE.Object3D(); let seed = 0;
  for (let tries = 0; tries < N * 3 && sets.reduce((q, x) => q + x.length, 0) < N; tries++) {
    seed++; const top = rnd(seed) < 0.42, r = top ? 9 + 36 * Math.sqrt(rnd(seed + 0.2)) : TOP + 6 + (R * 0.86 - TOP) * Math.sqrt(rnd(seed + 0.2)), a = (rnd(seed + 0.4) * 2 - 1) * (round ? Math.PI : r < 24 ? 2.6 : 1.7), x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (free(x, z)) continue;
    if (Math.abs(x) < HALL.w / 2 + 3.4 && z > HALL.z - 8 && z < HALL.z + HALL.d / 2 + 4.6) continue;
    const low = z > LIFE.z - 3 && Math.abs(x - LIFE.x) < 6 && r < 27; if (Math.hypot(x - LIFE.x, z - LIFE.z) < 3.2 || (low && rnd(seed + 0.15) < 0.4)) continue;   // the tree of life stands free, and nothing stands before it
    const d = r * Math.abs(a - riverA(r)); if (z > 0 && d < riverW(r) + (r < 20 ? 1.9 : 1.2)) continue;
    if (fbm(x * 0.075 + 20, z * 0.075 + 60) > (r < 44 ? 0.66 : 0.56) && rnd(seed + 0.9) > 0.14) continue;             // a meadow
    const y = ground(x, z), kind = low || d < riverW(r) + 3 && rnd(seed + 0.6) < 0.5 || r < 40 && rnd(seed + 0.65) < 0.42 ? 2 : fbm(x * 0.05 + 3, z * 0.05) + rnd(seed + 0.7) * 0.4 - clamp((52 - r) / 14, 0, 1) > 0.72 ? 1 : 0;   // the slim ones stay below: up in the white they would look like snow on firs
    sets[mini ? 3 : r < 47 ? kind : kind === 0 ? 3 : kind === 1 ? 1 : 4].push([x, y - 0.12, z, (kind === 2 ? 0.9 : 1.05) * (0.7 + rnd(seed + 0.8) * 0.75) * (r > 40 ? 1.25 : 0.86) * (mini ? 2.7 : lite ? 1.18 : 1), seed]);
  }
  const leaf = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  sets.forEach((S, k) => { if (!S.length) return; const im = new THREE.InstancedMesh(treeGeo(k > 2 ? (k - 3) * 2 : k, lite || mid || k > 2, k > 2, mini), leaf, S.length); S.forEach((p, i) => { O.position.set(p[0], p[1], p[2]); O.rotation.set((rnd(p[4]) - 0.5) * 0.14, rnd(p[4] + 0.1) * TAU, (rnd(p[4] + 0.3) - 0.5) * 0.14); const s = p[3]; O.scale.set(s, s * (0.9 + rnd(p[4] + 0.5) * 0.3), s); O.updateMatrix(); im.setMatrixAt(i, O.matrix); const j = Math.floor(rnd(p[4] + 0.6) * 5); fade(c.copy(LEAF[j]), w.copy(LEAFW[j]), white(p[1], fbm(p[0] * 0.16 + 80, p[2] * 0.16) * 0.55 + rnd(p[4] + 0.7) * 0.45)); im.setColorAt(i, c); }); im.frustumCulled = false; g.add(im); });
  /* tufts of grass and small flowers, as white as the leaves above them */
  if (!mini) { const GN = lite ? 420 : mid ? 950 : 1700, t = []; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, h = 0.34 + rnd(i) * 0.26; P(t, new THREE.ConeGeometry(0.035, h, 3), v => C('#9fcfb0').lerp(C('#ffffff'), clamp(v.y / 0.4, 0, 1)), [Math.cos(a) * 0.12, h / 2 - 0.03, Math.sin(a) * 0.12], [Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45]); }
    for (const [x, z, h] of [[0.05, 0.1, 0.52], [-0.16, -0.04, 0.4]]) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; ball(t, 0.055, '#ffffff', [x + Math.cos(a) * 0.06, h, z + Math.sin(a) * 0.06], [1, 0.45, 1], 5, 3); } ball(t, 0.035, '#ffd35c', [x, h + 0.03, z], undefined, 5, 3); }
    const im = new THREE.InstancedMesh(merge(t), leaf, GN); let i = 0; for (let k = 0; i < GN && k < GN * 4; k++) { const r = 9.5 + 40 * Math.pow(rnd(k + 0.21), 0.8), a = (rnd(k + 0.43) * 2 - 1) * 1.7, x = Math.sin(a) * r, z = Math.cos(a) * r, d = r * Math.abs(a - riverA(r)); if (Math.abs(x) < HALL.w / 2 + 2.6 && z < HALL.z + HALL.d / 2 + 2.6 || z > 0 && d < riverW(r) + 0.4) continue; const y = ground(x, z), q = white(y, fbm(x * 0.16 + 80, z * 0.16)); O.position.set(x, y, z); O.rotation.set(0, rnd(k) * TAU, 0); O.scale.setScalar(0.8 + rnd(k + 0.7) * 0.9); O.updateMatrix(); im.setMatrixAt(i, O.matrix); im.setColorAt(i, c.copy(GRASS[3]).lerp(w.set('#ffffff'), q)); i++; } im.count = i; im.frustumCulled = false; g.add(im); }
  /* the river */
  const rp = [], rw = [], n = mini ? 90 : lite ? 260 : 520; for (let i = 0; i <= n; i++) { const r = lerp(LIP - 2.2, R * 0.98, Math.pow(i / n, 1.12)); const q = riverAt(r); if (mini) q[1] = Math.max(q[1], slope(r) - 0.2) + 0.45; rp.push(q); rw.push(riverW(r) * 1.12); }
  const flow = river(rp, rw); g.add(flow);
  /* the spring before the steps: a round pool of white stone, open to the river */
  if (!mini) { const sp = [], CZ = LIP - 3.1; P(sp, new THREE.TorusGeometry(2.55, 0.28, 10, 44, TAU * 0.72), '#fffaf0', [0, H + 0.08, CZ], [HP, 0, HP + TAU * 0.14]); for (const k of [1, -1]) { const q = TAU * 0.14; ball(sp, 0.42, '#f0b93a', [k * Math.sin(q) * 2.55, H + 0.3, CZ + Math.cos(q) * 2.55]); } g.add(new THREE.Mesh(merge(sp), paint()));
  { const pg = new THREE.CircleGeometry(2.6, 40).rotateX(-HP), m = pg.attributes.position.count, fa = new Float32Array(m); pg.setAttribute('fall', new THREE.BufferAttribute(fa, 1)); const pm = new THREE.Mesh(pg, flow.material); pm.position.set(0, riverY(LIP - 2) + 0.115, CZ); g.add(pm); } }
  const T = bare ? null : cloudTex(), mist = []; let last = 0; for (let r = LIP + 1; r < R * 0.8; r += 0.5) { const a = riverY(r), b = riverY(r + 0.5); if (last > 1 && a - b < 0.5) { const p = riverAt(r); for (let k = 0; k < (lite ? 1 : 3); k++) mist.push([p[0] + (k - 1) * 1.2, p[1] + 0.8, p[2] + 0.6, 4.6 + k, 2.6, 0.5, 0, 0]); } last = a - b; }
  const fog = T ? puffs(mist, T) : null; if (fog) g.add(fog);
  const top = hall(g, lite, mini), tol = tree({ lite, mini }), parts = [flow, tol]; tol.position.set(LIFE.x, ground(LIFE.x, LIFE.z) + 0.05, LIFE.z); tol.rotation.y = 0.12; g.add(tol); if (top.tick) parts.push(top); if (fog) parts.push(fog);
  g.height = H; g.radius = R; g.light = LIGHT; g.tick = (t, q) => { for (const p of parts) p.tick(t, q); };
  if (bare) return g;
  /* a sea of clouds round the foot, and thinner ones across the slope */
  const sea = [], ring = (lite ? 26 : 46) * (round ? 2 : 1); for (let i = 0; i < (lite ? 60 : 130); i++) { const a = (rnd(i + 0.1) * 2 - 1) * (round ? Math.PI : 2.4), r = R * (0.62 + Math.pow(rnd(i + 0.3), 0.8) * 2.1), k = 0.8 + rnd(i + 0.5) * 1.2; sea.push([Math.sin(a) * r, 1 + rnd(i + 0.7) * 6 - r * 0.012, Math.cos(a) * r, 74 * k, 30 * k, 0.95, 0, rnd(i + 0.9) * 1.2]); }
  for (let i = 0; i < ring; i++) { const a = (i / ring * 2 - 1) * (round ? Math.PI : 1.75) + rnd(i) * 0.1, r = R * (0.88 + rnd(i + 0.4) * 0.3); sea.push([Math.sin(a) * r, 0.5 + rnd(i + 0.6) * 5, Math.cos(a) * r, 52 + rnd(i) * 30, 20 + rnd(i + 0.2) * 9, 1, 0, rnd(i) * 0.5]); }
  if (!round) sea.sort((p, q) => p[2] - q[2]); for (let i = 0; i < 9; i++) sea.push([(i - 4) * 27 + rnd(i) * 14, 17 + rnd(i + 3) * 9, 62 - Math.abs(i - 4) * 6, 34 + rnd(i + 5) * 18, 8 + rnd(i + 7) * 4, 0.42, 0, 1]);
  if (!round) for (let i = 0; i < 9; i++) sea.push([(rnd(i + 0.2) - 0.5) * 70 + 20, -14 + rnd(i + 0.4) * 22, 190 + rnd(i + 0.6) * 30, 60, 26, 1, 0, 0]);   // the camera comes up through these
  const cl = puffs(sea, T); cl.renderOrder = 2; g.add(cl);
  /* far mountains above the clouds */
  const fm = []; [[-330, 44, -260, 130], [-210, 30, -330, 110], [290, 40, -290, 140], [420, 30, -180, 120], [-450, 26, -120, 120]].forEach((m, i) => cone(fm, m[3], m[1] * 2, i % 2 ? '#a9cfe8' : '#b6d8ee', [m[0], m[1] * 0.4, m[2]], undefined, 26)); g.add(new THREE.Mesh(merge(fm), glow({ fog: true })));
  /* white birds, circling */
  const BN = lite ? 7 : 14, bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.35, 0, 0, 0.4, 1, 0, 0.05, 0, 0, 0.4, 0, 0, -0.35, -1, 0, 0.05], 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(6).fill([0, 1, 0]).flat(), 3));
  const bm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'uniform float t; varying float s; void main(){ vec3 p = position; float f = sin(t * 7.5 + float(gl_InstanceID) * 1.7); p.y += abs(p.x) * f * .55; p.x *= 1. - .18 * abs(f); s = .9 + .1 * f * sign(p.x); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0); }', fragmentShader: 'varying float s; void main(){ gl_FragColor = vec4(vec3(s, s, s * .99), 1.); \n#include <colorspace_fragment>\n }' });
  const birds = new THREE.InstancedMesh(bg, bm, BN); birds.frustumCulled = false; g.add(birds);
  const pet = petals(lite ? 80 : 220, 26, 0.2); g.add(pet);
  g.tick = (t, q = {}) => { for (const p of parts) p.tick(t, q); cl.tick(t); if (top.doors) top.doors(q.doors || 0); if (q.eye) { pet.tick(t, q.eye); sky.position.copy(q.eye).multiplyScalar(0.9); } bm.uniforms.t.value = t;
    for (let i = 0; i < BN; i++) { const a = t * (0.32 + rnd(i) * 0.1) + i * 0.4 + rnd(i + 3), r = 17 + rnd(i + 5) * 9; O.position.set(Math.cos(a) * r, H + 9 + rnd(i + 7) * 7 + Math.sin(t + i) * 0.7, Math.sin(a) * r * 0.8 + 4); O.rotation.set(0, -a, 0.3); O.scale.setScalar(0.72); O.updateMatrix(); birds.setMatrixAt(i, O.matrix); } birds.instanceMatrix.needsUpdate = true; };
  return g;
}
