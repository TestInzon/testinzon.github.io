/* place-kit.js: opens the files that tools/blender/mountain/ writes (places3d/), and grows trees leaf by leaf.
     file(path)     a promise of the opened file: its head, and readers for what follows it
     baked(path)    a promise of { part name: mesh } whose light, shade and colour were worked out in Blender: nothing here has
                    to light it. Gold, glass and polished stone still mirror the sky as the lens moves
     leafTree(o)    a crown of leaves: o.balls [[x, y, z, radius], ...], o.n leaves, o.size, o.low and o.high colours
                    (shade and light), o.sun; one mesh, light and shade worked out from the balls themselves */
import { THREE, rnd, clamp } from './podium3d-kit.js?v=2';
const BASE = new URL('./places3d/', import.meta.url).href, version = '?v=1';   // raise it whenever a file in places3d/ changes
export const where = n => BASE + n + version;
export async function file(name) {   // a browser that can't open squeezed files shows the film's pictures instead (stamp-cine.js, ok)
  const r = await fetch(where(name + '.p3d.gz')); if (!r.ok) throw new Error('place missing: ' + name);
  let b = await r.arrayBuffer(); if (new Uint8Array(b, 0, 1)[0] !== 80) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const V = new DataView(b), n = V.getUint32(4, true), B = new Uint8Array(b), head = JSON.parse(new TextDecoder().decode(B.subarray(8, 8 + n))); let at = 8 + n;
  const two = c => { const o = new Uint16Array(c), a = at, d = at + c; for (let i = 0; i < c; i++) o[i] = B[a + i] | B[d + i] << 8; at += 2 * c; return o; };
  return { ...head, bytes: c => B.slice(at, at += c), shorts: c => { const o = new Int16Array(c); for (let i = 0; i < c; i++) o[i] = V.getInt16(at + i * 2, true); at += 2 * c; return o; },
    points(n, S) { const q = new Int16Array(two(n * 3).buffer), pos = new Float32Array(n * 3); for (let k = 0; k < 3; k++) for (let i = 0, s = 0; i < n; i++) { s = (s + q[k * n + i]) << 16 >> 16; pos[i * 3 + k] = s / S[k]; } return pos; },
    faces(c) { const h = two(c * 3), idx = new Uint32Array(c * 3); for (let i = 0, top = 0; i < idx.length; i++) { idx[i] = top - h[i]; if (!h[i]) top++; } return idx; } };
}
export const picture = (n, o = {}) => new Promise((ok, no) => new THREE.TextureLoader().load(where(n), t => { t.colorSpace = THREE.SRGBColorSpace; Object.assign(t, { anisotropy: 4 }, o); ok(t); }, undefined, no));
/* o.tint: the whole thing a little lighter or warmer; o.lift under 1: shade grows lighter, light stays. o.least: how dark the darkest corner may be (0 to 1). o.warm: the room's own light in what shines (inside), else the sky's. o.fog: the scene's own haze lies over it too */
export function bakedMaterial(o = {}) {
  const lift = o.lift ? ` diffuseColor.rgb = pow(diffuseColor.rgb, vec3(${o.lift.toFixed(3)}));` : '';
  const tint = (o.tint || [1, 1, 1]).map(v => v.toFixed(3)).join(', ');
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: !!o.fog, ...(o.side ? { side: o.side } : {}) });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float shine; varying float vSh; varying vec3 vN, vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSh = shine; vN = normalize(mat3(modelMatrix) * normal); vW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSh; varying vec3 vN, vW;').replace('#include <color_fragment>', `diffuseColor.rgb = vColor.rgb * vColor.rgb * vec3(${tint});${lift}
      if (vSh > .01) { vec3 v = normalize(vW - cameraPosition), n = normalize(vN), r = reflect(v, n); float fr = pow(1. - abs(dot(v, n)), 3.), y = r.y;
        vec3 hi = ${o.warm ? 'vec3(1., .96, .86)' : 'vec3(.80, .92, 1.)'}, lo = ${o.warm ? 'vec3(.62, .46, .26)' : 'vec3(.42, .44, .40)'}, e = mix(lo, hi, smoothstep(-.25, .30, y)) * (1. - .35 * smoothstep(.35, 1., y)) + pow(max(0., dot(r, normalize(vec3(.46, .60, .58)))), 24.) * vec3(1.5, 1.35, 1.0);
        vec3 c = diffuseColor.rgb; float l = clamp(dot(c, vec3(.4, .5, .1)) * 1.6, 0., 1.); if (vSh > .9) diffuseColor.rgb = c * (.46 + .95 * e) + vec3(.30, .24, .12) * pow(max(0., e.r - .72), 2.) * l; else diffuseColor.rgb = mix(c, e * (.45 + .55 * l), vSh * (.10 + .75 * fr)); }`);
  }; m.customProgramCacheKey = () => 'baked' + (o.warm ? 1 : 0) + tint + lift; return m;
}
/* a flat wall or floor whose light is a picture, brightened the same way as baked() does it */
export function lit(map, o = {}) {
  const m = new THREE.MeshBasicMaterial({ map, side: o.side || THREE.FrontSide, fog: !!o.fog }), tint = (o.tint || [1, 1, 1]).map(v => v.toFixed(3)).join(', '), lift = (o.lift || 1).toFixed(3);
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n diffuseColor.rgb = pow(diffuseColor.rgb * vec3(${tint}), vec3(${lift}));`); }; m.customProgramCacheKey = () => 'lit' + tint + lift; return m;
}
export async function baked(name, o = {}) {
  const F = await file(name), rest = o.rest || (() => null), out = {}, m = o.material || bakedMaterial(o);
  for (const [part, nv, nf] of F.parts) {
    const pos = F.points(nv, [500, 500, 500]), q = F.bytes(nv * 3), col = new Uint8Array(nv * 3); for (let k = 0; k < 3; k++) for (let i = 0, s = 0; i < nv; i++) { s = (s + q[k * nv + i]) & 255; col[i * 3 + k] = s * 2; } const sh = F.bytes(nv), g = new THREE.BufferGeometry(), shine = new Uint8Array(nv); for (let i = 0; i < nv; i++) shine[i] = Math.min(255, sh[i] * 2.55);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3, true)); g.setAttribute('shine', new THREE.BufferAttribute(shine, 1, true)); g.setIndex(new THREE.BufferAttribute(F.faces(nf), 1)); await rest(); g.computeVertexNormals(); await rest(); if (o.least) for (let i = 0; i < nv; i++) { const a = i * 3, L = o.least * 255, v = Math.max(col[a], col[a + 1], col[a + 2], 1); if (v < L) { const u = Math.min(2.2, L / v), w = (L - v * u) * .9; col[a] = col[a] * u + w; col[a + 1] = col[a + 1] * u + w * .86; col[a + 2] = col[a + 2] * u + w * .70; } }   // dim, never black
    out[part] = new THREE.Mesh(g, m); await rest();
  }
  return out;
}
const SUN = new THREE.Vector3(.46, .60, .58).normalize();
export function leafTree(o) { const g = leaves(o); let r = g.next(); while (!r.done) r = g.next(); return r.value; }
/* the same, a few hundred leaves at a time: rest() between them (TPGL.breather) */
export async function leafTreeIn(o, rest) { const g = leaves(o); let r = g.next(); while (!r.done) { await rest(); r = g.next(); } return r.value; }
function* leaves(o) {
  const { balls, n, size = .2, flat = .86, low = '#7fa39a', high = '#ffffff', sun = SUN, wide = .34, hang = .45, seed = 1 } = o, P = new Float32Array(n * 12), C = new Uint8Array(n * 16), I = new Uint32Array(n * 6), W = balls.map(b => b[3] * b[3]), tot = W.reduce((a, b) => a + b, 0);
  const a = new THREE.Vector3(), d = new THREE.Vector3(), l = new THREE.Vector3(), s = new THREE.Vector3(), f = new THREE.Vector3(), lo = new THREE.Color(low), hi = new THREE.Color(high), c = new THREE.Color(), F = [1, 1 / flat, 1]; let R = seed * 7919; const r = () => { R = (R * 16807) % 2147483647; return R / 2147483647; };
  let y0 = 1e9, y1 = -1e9; for (const b of balls) { y0 = Math.min(y0, b[1] - b[3]); y1 = Math.max(y1, b[1] + b[3]); }
  /* how much of a way out of the crown runs through leaves */
  const thick = (p, v) => { let t = 0; for (const b of balls) { const x = p.x - b[0], y = (p.y - b[1]) * F[1], z = p.z - b[2], vy = v.y * F[1], A = v.x * v.x + vy * vy + v.z * v.z, B = x * v.x + y * vy + z * v.z, D = B * B - A * (x * x + y * y + z * z - b[3] * b[3] * .92); if (D <= 0) continue; const q = Math.sqrt(D), t1 = (-B + q) / A, t0 = Math.max(0, (-B - q) / A); if (t1 > t0) t += t1 - t0; } return t; };
  const up = new THREE.Vector3(0, 1, 0); let k = 0, tries = 0;
  while (k < n && tries++ < n * 5) { if (tries % 400 === 0) yield;
    let w = r() * tot, i = 0; while (i < W.length - 1 && (w -= W[i]) > 0) i++; const b = balls[i], y = r() * 2 - 1, t = r() * 6.2832, q = Math.sqrt(1 - y * y); d.set(Math.cos(t) * q, y < -.6 ? -y : y, Math.sin(t) * q); const e = 1 - .34 * Math.pow(r(), 2.2); a.set(b[0] + d.x * b[3] * e, b[1] + d.y * b[3] * e * flat, b[2] + d.z * b[3] * e);
    if (balls.some((o, j) => j !== i && Math.hypot(a.x - o[0], (a.y - o[1]) * F[1], a.z - o[2]) < o[3] * .82)) continue;
    l.set((r() - .5) * 1.5, (r() - .5) * 1.5, (r() - .5) * 1.5).multiplyScalar(.6).addScaledVector(d, .55).addScaledVector(up, -hang).normalize(); s.crossVectors(l, d).normalize(); if (!(s.lengthSq() > .5)) s.set(1, 0, 0); f.crossVectors(s, l); const L = size * (.7 + .6 * r()), S = L * wide;
    const v = k * 12, put = (j, x, y, z) => { P[v + j * 3] = x; P[v + j * 3 + 1] = y; P[v + j * 3 + 2] = z; }; put(0, a.x, a.y, a.z); put(1, a.x + l.x * L * .45 + s.x * S, a.y + l.y * L * .45 + s.y * S, a.z + l.z * L * .45 + s.z * S); put(2, a.x + l.x * L - f.x * L * .12, a.y + l.y * L - f.y * L * .12, a.z + l.z * L - f.z * L * .12); put(3, a.x + l.x * L * .45 - s.x * S, a.y + l.y * L * .45 - s.y * S, a.z + l.z * L * .45 - s.z * S);
    const li = Math.exp(-thick(a, sun) * 1.5 / b[3]) * (.45 + .55 * Math.max(0, d.dot(sun))), sk = Math.exp(-thick(a, up) * .9 / b[3]), h = clamp((a.y - y0) / (y1 - y0), 0, 1), m = clamp(li * .78 + sk * .20 + h * .12 + (e - .8) * .3 + (r() - .5) * .16, 0, 1); c.copy(lo).lerp(hi, m);
    for (let j = 0; j < 4; j++) { const g = j === 2 ? 1.04 : j ? 1 : .86, o4 = k * 16 + j * 4; C[o4] = Math.min(255, Math.sqrt(c.r * g) * 255); C[o4 + 1] = Math.min(255, Math.sqrt(c.g * g) * 255); C[o4 + 2] = Math.min(255, Math.sqrt(c.b * g) * 255); C[o4 + 3] = r() * 255; }
    const o6 = k * 6, V = k * 4; I[o6] = V; I[o6 + 1] = V + 1; I[o6 + 2] = V + 2; I[o6 + 3] = V; I[o6 + 4] = V + 2; I[o6 + 5] = V + 3; k++;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('col', new THREE.BufferAttribute(C, 4, true)); g.setIndex(new THREE.BufferAttribute(I.subarray(0, k * 6), 1));
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 1 }, mist: { value: new THREE.Vector3(1, 1, 1) }, mz: { value: new THREE.Vector2(1e6, 2e6) } }, vertexShader: 'attribute vec4 col; uniform float t; uniform vec2 mz; varying float mk; varying vec3 c; void main(){ c = col.rgb * col.rgb; vec3 p = position; float w = sin(t * 1.9 + p.x * 1.3 + p.y + col.a * 3.) ; p += vec3(.020, .010, .012) * w * (.4 + col.a); vec4 q = vec4(p, 1.);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nq = modelViewMatrix * q; mk = smoothstep(mz.x, mz.y, -q.z); gl_Position = projectionMatrix * q; }', fragmentShader: 'uniform float k; uniform vec3 mist; varying float mk; varying vec3 c; void main(){ gl_FragColor = vec4(mix(c * k, mist, mk), 1.);\n#include <colorspace_fragment>\n}' });
  /* haze(colour, begins, ends): the same as THREE.Fog lays over the rest */
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.tick = t => { m.uniforms.t.value = t; }; mesh.haze = (col, a, b) => { const q = new THREE.Color(col); m.uniforms.mist.value.set(q.r, q.g, q.b); m.uniforms.mz.value.set(a, b); }; return mesh;
}
