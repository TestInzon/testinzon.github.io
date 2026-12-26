/* podium3d-show.js: what makes an ending a film: shots with a camera that goes somewhere, a cheering crowd, fireworks,
   and lanterns or balloons that rise. All of it moves by the time it is given, so a slow device skips pictures, not time. */
import { THREE, TAU, HP, rnd, clamp, lerp } from './podium3d-kit.js?v=2';

/* ---------- shots ----------
   A shot begins with a cut, in full flight, and never stops to turn round: nearly even all the way, a little softer at both
   ends (the way of Impostor's scenery shots). p: where the lens is, q: where it looks, f: how wide it sees (degrees). */
export const slow = u => u * 0.75 + u * u * (3 - 2 * u) * 0.25;
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const go = (p0, p1, q0, q1, f0, f1 = f0) => u => { const k = slow(u); return { p: mix(p0, p1, k), q: mix(q0, q1, k), f: f0 + (f1 - f0) * k }; };
/* round a spot: how far, turned how much and how high (radians), from the first to the last picture */
export const round = (q0, q1, d, yaw, rise, f) => u => { const k = slow(u), q = mix(q0, q1, k), D = lerp(d[0], d[1], k), y = lerp(yaw[0], yaw[1], k), r = lerp(rise[0], rise[1], k); return { p: [q[0] + Math.sin(y) * D * Math.cos(r), q[1] + Math.sin(r) * D, q[2] + Math.cos(y) * D * Math.cos(r)], q, f }; };
/* how far away something w wide and h high fills the picture */
export const fit = (w, h, asp, f) => { const t = Math.tan(f * Math.PI / 360); return Math.max(h / 2 / t, w / 2 / (t * asp)); };
/* which shot it is now, and how far through it: [shot, 0 to 1] */
export function now(shots, e) { let i = 0; while (i + 1 < shots.length && e >= shots[i + 1].at) i++; const s = shots[i], end = s.d || (i + 1 < shots.length ? shots[i + 1].at - s.at : 9e9); return [s, clamp((e - s.at) / end, 0, 1), i]; }

/* ---------- fireworks ----------
   at: [[x, y, z, how wide], ...] where they open; one after the other, for as long as it is asked to. Points only: one drawing. */
export function fireworks(at, cols, small) {
  const tail = small ? 2 : 4, M = (small ? 40 : 84) * tail, N = at.length, P = new Float32Array(N * M * 3), D = new Float32Array(N * M * 4), C = new Float32Array(N * M * 3), c = new THREE.Color(), w = new THREE.Color('#fff6da');
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const o = i * M + j, q = Math.floor(j / tail), h = i * M + q, a = rnd(h) * TAU, y = 1 - 2 * (q + 0.5) / (M / tail), r = Math.sqrt(1 - y * y), ring = i % 3 === 2 && q % 2, k = at[i][3] * (ring ? 1.12 : 0.62 + 0.38 * Math.sqrt(rnd(h + 7)));
    P.set([at[i][0], at[i][1], at[i][2]], o * 3); D.set([Math.cos(a) * (ring ? 1 : r) * k, ring ? Math.sin(a) * 0.25 * k : y * k, Math.sin(a) * (ring ? 1 : r) * k, i + (j % tail) / 10], o * 4); c.set(cols[(i * 2 + (ring ? 1 : 0)) % cols.length]).lerp(w, rnd(h + 3) * 0.35); C.set([c.r, c.g, c.b], o * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('dir', new THREE.BufferAttribute(D, 4)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const u = { t: { value: -1 }, vh: { value: 600 }, every: { value: 0.3 }, n: { value: N }, big: { value: 1 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: 'attribute vec4 dir; attribute vec3 color; uniform float t, vh, every, n, big; varying vec4 c; void main(){ float seat = floor(dir.w), late = fract(dir.w) * 10., a = mod(t - seat * every, n * every) - late * .055; if (t < seat * every || a < 0.) a = 99.; float k = 1. - exp(-2.6 * a); vec3 p = position + dir.xyz * k; p.y -= length(dir.xyz) * .10 * a * a; float f = clamp(1.3 - a * .60, 0., 1.) * (1. - late * .2); f *= .72 + .28 * sin(a * 31. + dir.x * 40.); c = vec4(color * (1.25 + 2.4 * exp(-a * 6.)), f); vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = a > 3. ? 0. : clamp(vh * big * length(dir.xyz) * .13 / -q.z, 2.5, 30.) * (.5 + .5 * f); }',
    fragmentShader: 'varying vec4 c; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c.rgb, c.a * (1. - smoothstep(.15, 1., d))); }' }));
  m.frustumCulled = false; m.renderOrder = 6; m.tick = (t, vh) => { m.visible = t > 0; u.t.value = t; if (vh) u.vh.value = vh; }; return m;
}

/* ---------- a puff of soft smoke ----------
   it bursts out along the floor from the middle of something w wide, and is gone after a second. t: seconds since then */
export function smoke(w, y, col, n) {
  const P = new Float32Array(n * 3), S = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(i), k = 0.35 + 0.65 * rnd(i + 2); P.set([Math.cos(a) * k, rnd(i + 4), Math.sin(a) * k * 0.6], i * 3); S.set([rnd(i + 6), rnd(i + 8)], i * 2); }
  const g = new THREE.BufferGeometry(), u = { t: { value: -1 }, vh: { value: 600 }, w: { value: w }, y: { value: y }, c: { value: new THREE.Color(col) } }; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('s', new THREE.BufferAttribute(S, 2));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
    vertexShader: 'attribute vec2 s; uniform float t, vh, w, y; varying float a, k; void main(){ float v = 1. - exp(-3.4 * t); vec3 p = vec3(position.x * w * (.35 + .62 * v), y + .12 + position.y * .55 + t * (.35 + s.x * .75), position.z * w * (.3 + .5 * v) + .4); vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; k = s.y; a = smoothstep(0., .10, t) * pow(clamp(1. - t / (.85 + .55 * s.x), 0., 1.), 1.3) * .62; gl_PointSize = min(vh * (.75 + .8 * v + .4 * s.y) * projectionMatrix[1][1] * .5 / -q.z, 420.); }',
    fragmentShader: 'uniform vec3 c; varying float a, k; void main(){ vec2 p = gl_PointCoord - .5; float d = length(p) * 2., b = .5 + .5 * sin(p.x * 9. + k * 20.) * sin(p.y * 8. + k * 9.); gl_FragColor = vec4(c * (.82 + .25 * (.5 - p.y) + .06 * b), a * (1. - smoothstep(.25 + .2 * b, 1., d)));\n#include <colorspace_fragment>\n}' }));
  m.frustumCulled = false; m.renderOrder = 5; m.tick = (t, vh) => { m.visible = t > 0 && t < 1.5; u.t.value = t; u.vh.value = vh; }; return m;
}

/* ---------- lanterns by night, balloons by day ----------
   n of them rise out of a field: from: [x, y, z], over: [how wide, how high, how deep], size in metres */
export function rising(n, from, over, size, kind, cols) {
  const lamp = kind === 'lantern', g = lamp ? new THREE.CylinderGeometry(0.34, 0.26, 0.86, 10, 1) : new THREE.SphereGeometry(0.42, 12, 10); if (!lamp) { g.scale(1, 1.18, 1); }
  const m = new THREE.InstancedMesh(g, lamp ? new THREE.ShaderMaterial({ vertexShader: 'varying float y; varying vec3 c; void main(){ y = position.y; c = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying float y; varying vec3 c; void main(){ gl_FragColor = vec4(mix(vec3(1., .93, .68), c, smoothstep(-.4, .45, y)), 1.);\n#include <colorspace_fragment>\n}' }) : new THREE.MeshPhongMaterial({ shininess: 70, specular: '#8a8a8a' }), n), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < n; i++) m.setColorAt(i, c.set(cols[i % cols.length])); m.frustumCulled = false;
  m.tick = t => { m.visible = t > 0; if (!m.visible) return; for (let i = 0; i < n; i++) { const late = rnd(i + 11) * 1.6, v = over[1] * (0.13 + 0.09 * rnd(i + 5)), y = Math.max(0, t - late) * v; o.position.set(from[0] + (rnd(i) - 0.5) * over[0] + Math.sin(t * 0.7 + i) * size * 0.5, from[1] + y, from[2] + (rnd(i + 3) - 0.5) * over[2]); o.rotation.set(Math.sin(t + i) * 0.08, i, Math.cos(t * 0.8 + i) * 0.08); o.scale.setScalar(t < late ? 1e-4 : size * (0.8 + 0.5 * rnd(i + 7)) * clamp((t - late) * 3, 0, 1)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; };
  return m;
}
