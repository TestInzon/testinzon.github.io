/* ground-near.js: the ground close by, so that it never feels like one colour laid flat
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "Make the ground a bit detailed so when you get close to it, it doesn't feel just like one texture. Unless you're on ultra low, or unless you're on low graphics".
     NEAR_GROUND           GLSL: vec3 nearGround(vec3 col, vec3 p, vec3 dx, vec3 dy, float d)    p: metres, dx, dy: dFdx(p), dFdy(p), d: metres from the eye. Whatever lies flat gets
                           blades (green), grains and pebbles (sand, earth) or pores (stone), by its own colour; nothing is loaded, nothing repeats; gone at 17 m
     tufts(o)              real blades, daisies and pebbles standing round whoever walks here. o: { map, day: uDay, time: uT, many }  .group  .step(x, z)  .dispose() */
import { THREE } from './impostor-3d/stage.js';
export const NEAR_GROUND = `
  float ngH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float ngN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ngH(i), ngH(i + vec2(1., 0.)), f.x), mix(ngH(i + vec2(0., 1.)), ngH(i + vec2(1.)), f.x), f.y); }
  vec3 nearGround(vec3 c, vec3 p, vec3 dx, vec3 dy, float d){
    vec3 n = cross(dx, dy); float flat_ = smoothstep(.72, .9, abs(n.y) / max(length(n), 1e-9)), k = flat_ * (1. - smoothstep(7., 17., d)); if (k < .01) return c;
    vec2 q = p.xz; float px = max(length(dx.xz), length(dy.xz)), f1 = 1. - smoothstep(.25, .8, px * 30.), f2 = 1. - smoothstep(.25, .8, px * 6.), green = smoothstep(1.02, 1.22, c.g / max(max(c.r, c.b), .001)), tan_ = c.r / max(c.b, .001), warm = smoothstep(1.12, 1.5, tan_) * (1. - smoothstep(2.4, 3.2, tan_)) * (1. - green); /* sand and earth, not wood */
    float big = ngN(q * .9), mid = ngN(q * 3.1 + 7.); vec2 r = vec2(q.x * .82 - q.y * .57, q.x * .57 + q.y * .82);
    float blade = ngN(q * vec2(30., 7.)) * .5 + ngN(r * vec2(27., 6.) + 31.) * .5, grain = ngN(q * 34.);
    vec2 cq = q * 4.2, ci = floor(cq); float h = ngH(ci), rr = .12 + .16 * ngH(ci + 9.); vec2 cc = cq - ci - vec2(.5) - (vec2(ngH(ci + 3.), ngH(ci + 5.)) - .5) * .4; float peb = smoothstep(rr, rr * .72, length(cc)) * step(.66, h) * warm * f2;
    float m = mix((grain - .5) * .16 * f1 + (mid - .5) * .10, (blade - .5) * .62 * f1 + (mid - .5) * .16 + (big - .5) * .12, green);
    vec3 o = c * (1. + k * m); o = mix(o, o * vec3(1.13, 1.05, .74), k * green * smoothstep(.45, .85, big) * .5); return mix(o, c * (.74 + .5 * ngH(ci + 1.)) * (1. - .55 * clamp(cc.y / rr, -.6, .6)), peb * k * .85); }`;
const rnd = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
export function tufts(o) {
  const C = 1.05, N = o.many || 16, MAX = 620, g = new THREE.Group(), D = new THREE.Object3D(), K = new THREE.Color(); let ci = 1e9, cj = 1e9;
  const vs = 'attribute float bend; attribute vec3 tint; varying vec3 c; varying float up_; uniform float uT; void main(){ vec3 transformed = position; vec4 at = instanceMatrix * vec4(0., 0., 0., 1.); transformed.x += bend * .16 * sin(uT * 1.7 + at.x * .8 + at.z * .6); transformed.z += bend * .10 * sin(uT * 1.3 + at.z * .9); c = mix(tint, tint * instanceColor, step(tint.r, .92)); up_ = bend; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(transformed, 1.0); }';
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: o.time, uDay: o.day }, vertexShader: vs, fragmentShader: 'uniform float uDay; varying vec3 c; varying float up_; void main(){ vec3 k = c * (.72 + .38 * up_); gl_FragColor = vec4(mix(k * vec3(.10, .14, .30), k, uDay), 1.);\n#include <colorspace_fragment>\n}' });
  const geo = (tris) => { const p = [], b = [], c = []; for (const [v, h, t] of tris) { p.push(...v); b.push(h); c.push(...t); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('bend', new THREE.Float32BufferAttribute(b, 1)); G.setAttribute('tint', new THREE.Float32BufferAttribute(c, 3)); return G; };
  const grass = (n, tall, daisy) => { const T = [], G = [.27, .46, .10]; for (let i = 0; i < n; i++) { const a = i * 2.4, r = .02 + .055 * rnd(i, 1, 2), x = Math.cos(a) * r, z = Math.sin(a) * r, h = tall * (.6 + .4 * rnd(i, 3, 4)), w = .013, lx = Math.cos(a) * h * .42, lz = Math.sin(a) * h * .42; T.push([[x - Math.sin(a) * w, 0, z + Math.cos(a) * w], 0, G], [[x + Math.sin(a) * w, 0, z - Math.cos(a) * w], 0, G], [[x + lx, h, z + lz], 1, G]); }
    if (daisy) for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, y = tall * .92, W = k % 2 ? [.93, .93, .90] : [1, 1, .97]; T.push([[0, y, 0], .9, [.98, .72, .08]], [[Math.cos(a) * .042, y + .012, Math.sin(a) * .042], .9, W], [[Math.cos(a + .85) * .042, y + .012, Math.sin(a + .85) * .042], .9, W]); } return geo(T); };
  const stone = () => { const i = new THREE.IcosahedronGeometry(.05, 0), p = i.attributes.position, T = []; for (let k = 0; k < p.count; k++) { const s = .5 + .4 * Math.floor(k / 3) % 4 * .12 + (p.getY(k) > 0 ? .12 : -.1); T.push([[p.getX(k), p.getY(k) * .55 + .008, p.getZ(k)], 0, [s, s * .96, s * .88]]); } i.dispose(); return geo(T); };
  const set = [grass(7, .17), grass(9, .25), grass(5, .15, true), stone()].map(G => { const m = new THREE.InstancedMesh(G, mat, MAX); m.setColorAt(0, K.set('#fff')); m.count = 0; m.frustumCulled = false; g.add(m); return m; });
  return { group: g, material: mat,
    step(x, z) { const i0 = Math.round(x / C), j0 = Math.round(z / C); if (i0 === ci && j0 === cj) return; ci = i0; cj = j0; const n = [0, 0, 0, 0];
      for (let a = -N; a <= N; a++) for (let b = -N; b <= N; b++) { const i = i0 + a, j = j0 + b, X = (i + rnd(i, j, 1) - .5) * C, Z = (j + rnd(i, j, 2) - .5) * C, d = Math.hypot(X - x, Z - z); if (d > N * C) continue; const kind = o.map.kind(X, Z), h = rnd(i, j, 3); if (!o.map.free(X, Z)) continue;
        const w = kind === 'grass' ? h < .52 ? 0 : h < .72 ? 1 : h < .80 ? 2 : h < .83 ? 3 : -1 : kind === 'sand' || kind === 'road' ? h < .10 ? 3 : -1 : -1; if (w < 0 || n[w] >= MAX) continue;
        const s = (.75 + .6 * rnd(i, j, 4)) * Math.min(1, Math.max(0, (N * C - d) / 5)); D.position.set(X, o.map.height(X, Z) - .005, Z); D.rotation.set(0, rnd(i, j, 5) * 6.28, 0); D.scale.setScalar(Math.max(.001, s)); D.updateMatrix(); set[w].setMatrixAt(n[w], D.matrix); const q = rnd(i, j, 6); w < 3 ? K.setRGB(.85 + .4 * q, .92 + .2 * q, .8 + .4 * rnd(i, j, 7)) : K.setRGB(.8 + .3 * q, .8 + .28 * q, .8 + .25 * q); set[w].setColorAt(n[w]++, K); }
      set.forEach((m, k) => { m.count = n[k]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }); },
    dispose() { mat.dispose(); set.forEach(m => m.geometry.dispose()); } };
}
