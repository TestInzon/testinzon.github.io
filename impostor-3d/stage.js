/* Drawing kit for Impostor's 3D stage: comic shading (ink lines, dotted shade, warm rim),
   cards, clue slips and red string. */
import * as THREE from '../vendor/three-0.160.0.module.min.js';
import { P, merge, S, RB, rod, TAU, HP } from './kit.js';
import { clamp, lerp, ease, easeOut, back, rnd } from './ease.js';
export { clamp, lerp, ease, easeOut, back, rnd };
export const wob = (t, s) => Math.sin(t * 0.7 + s) * 0.6 + Math.sin(t * 1.31 + s * 2.3) * 0.3 + Math.sin(t * 2.17 + s * 4.1) * 0.1;

export const uni = { px: { value: 1 }, rim: { value: new THREE.Color('#ffcf8a') }, rimK: { value: 0.5 }, tint: { value: new THREE.Color('#1b1440') }, dotK: { value: 0.3 } };
function ramp(steps) { const d = new Uint8Array(steps.length * 4); steps.forEach((v, i) => { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.round(v * 255); d[i * 4 + 3] = 255; }); const t = new THREE.DataTexture(d, steps.length, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; }
export function toon(o = {}) {
  const m = new THREE.MeshToonMaterial({ vertexColors: !o.map, gradientMap: ramp(o.steps || [0.16, 0.5, 0.78, 1]), side: o.side || THREE.FrontSide, map: o.map || null });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uPx: uni.px, uRim: uni.rim, uRimK: { value: 0 }, uTint: uni.tint, uDot: uni.dotK });
    if (o.rim) sh.uniforms.uRimK = uni.rimK;
    sh.fragmentShader = 'uniform float uPx, uRimK, uDot; uniform vec3 uRim, uTint;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      { vec3 w = vec3(0.3, 0.59, 0.11);
        float lit = dot(outgoingLight, w) / max(dot(diffuseColor.rgb, w), 0.02);
        vec2 q = mat2(0.866, -0.5, 0.5, 0.866) * gl_FragCoord.xy / (5.0 * uPx);
        float dt = length(fract(q) - 0.5), r = 0.62 * (1.0 - smoothstep(0.12, 0.72, lit));
        outgoingLight = mix(outgoingLight, outgoingLight * 0.62 + uTint * 0.03, (1.0 - smoothstep(r - 0.08, r + 0.08, dt)) * uDot * step(0.02, r));
        float f = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
        outgoingLight += uRim * smoothstep(0.62, 0.74, f) * uRimK; }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'toon' + (o.map ? 'm' : '');
  return m;
}
export function inkMat(w = 0.011, col = '#170f22') {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { w: { value: w }, c: { value: new THREE.Color(col) } },
    vertexShader: 'uniform float w; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); p.xyz += n * w * clamp(-p.z * 0.42, 0.7, 2.6); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.0); }' });
}
export const glowMat = () => new THREE.MeshBasicMaterial({ vertexColors: true });
export function solid(list, mat, ink, shadow = true) { const g = merge(list), m = new THREE.Mesh(g, mat); m.receiveShadow = shadow; m.castShadow = shadow; if (ink) m.add(new THREE.Mesh(g, ink)); return m; }
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', { willReadFrequently: true }), w, h); /* painted by the page itself: handing it to the chip then waits for nothing */ const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

/* soft light shaft: brightest near the lamp, gone at the floor */
export function shaft(r0, r1, h, col, a) {
  const g = new THREE.CylinderGeometry(r0, r1, h, 40, 1, true); g.translate(0, -h / 2, 0);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(col) }, a: { value: a }, h: { value: h } },
    vertexShader: 'varying float y; varying vec3 n, v; void main(){ y = position.y; vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 c; uniform float a, h; varying float y; varying vec3 n, v; void main(){ float k = pow(1.0 + y / h, 1.6) * pow(abs(dot(n, v)), 1.5); gl_FragColor = vec4(c, k * a); }' }));
}
/* drifting specks (dust, fireflies, leaves) as one points cloud, placed by time alone */
export function specks(n, box, size, col, o = {}) {
  const p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = (rnd(i) - 0.5) * box[0]; p[i * 3 + 1] = rnd(i + 99) * box[1] + (box[3] || 0); p[i * 3 + 2] = (rnd(i + 7) - 0.5) * box[2]; s[i] = rnd(i + 55); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: o.solid ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(col) }, z: { value: size }, px: uni.px, k: { value: o.k ?? 1 }, tw: { value: o.twinkle || 0 }, sp: { value: o.speed || 0.3 }, vh: uni.vh || (uni.vh = { value: 800 }) },
    vertexShader: 'attribute float s; uniform float t, z, sp, vh, tw; varying float a; void main(){ vec3 q = position + vec3(sin(t*sp + s*40.0), sin(t*sp*0.8 + s*70.0), cos(t*sp*0.9 + s*20.0)) * 0.6; vec4 p = modelViewMatrix * vec4(q, 1.0); a = mix(1.0, smoothstep(0.1, 0.9, sin(t*(1.0 + s*1.5) + s*60.0)), tw); gl_Position = projectionMatrix * p; gl_PointSize = z * (0.5 + s) * vh / max(-p.z, 0.6); }',
    fragmentShader: 'uniform vec3 c; uniform float k; varying float a; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(c, (1.0 - smoothstep(0.1, 0.5, d)) * a * k); }' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.tick = t => { m.uniforms.t.value = t; }; return pts;
}
export function cone3(L, pos, r, h, col, seg = 5, rot = [0, 0, 0]) { P(L, new THREE.ConeGeometry(r, h, seg), col, pos, rot); }
export { THREE, P, merge, S, RB, rod, TAU, HP };
