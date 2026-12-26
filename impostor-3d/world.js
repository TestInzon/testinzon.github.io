/* A whole world round the table, built and lit in Blender (tools/blender/world.py): the spot itself, the streets out of it,
   the land and the mountains. The light of the night and of the day is already in the points, so a phone only mixes
   the two: no lamps to work out, no pictures, and one draw for hundreds of houses and trees. Everything moves by time alone. */
import { THREE, merge, rnd, TAU, lerp } from './stage.js';
const BASE = new URL('../places3d/', import.meta.url).href, VER = '?v=1'; // raise it whenever a file in places3d/ changes
const files = new Map(), SQUEEZED = typeof DecompressionStream === 'function';
/* the file: see write() in world.py */
function read(buf) {
  const V = new DataView(buf), n = V.getUint32(4, true), B = new Uint8Array(buf); if (B[0] !== 87 || B[1] !== 51) throw new Error('not a world'); const head = JSON.parse(new TextDecoder().decode(B.subarray(8, 8 + n))), parts = {}, [fine, tint] = head.fine; let at = 8 + n;
  for (const [name, nv, nf, core, scale, mid] of head.parts) {
    const pos = new Int16Array(nv * 4); for (let k = 0; k < 3; k++) { const a = at + k * nv, b = a + 3 * nv; for (let i = 0, s = 0; i < nv; i++) { s = (s + (B[a + i] | B[b + i] << 8)) << 16 >> 16; pos[i * 4 + k] = s; } } at += nv * 6;
    const tone = () => { const c = new Uint8ClampedArray(nv * 4), g = at, r = at + nv, b = at + 2 * nv; for (let i = 0, G = 0, R = 0, L = 0; i < nv; i++) { G = (G + B[g + i]) & 255; R = (R + B[r + i]) << 24 >> 24; L = (L + B[b + i]) << 24 >> 24; const v = G * fine; c[i * 4] = v + R * tint; c[i * 4 + 1] = v; c[i * 4 + 2] = v + L * tint; } at += 3 * nv; return new Uint8Array(c.buffer); }, night = tone(), day = head.props ? null : tone(), more = B.subarray(at, at += nv); if (day) for (let i = 0; i < nv; i++) night[i * 4 + 3] = more[i];
    const m = nf * 3, idx = new (nv > 65535 ? Uint32Array : Uint16Array)(m); for (let i = 0, top = 0; i < m; i++) { const h = B[at + i] | B[at + m + i] << 8; idx[i] = top - h; if (!h) top++; } at += m * 2;
    parts[name] = { pos, night, day, more, idx, core, scale, mid };
  }
  return { ...head, parts };
}
export function world(name) {
  let p = files.get(name); if (p) return p; const get = e => fetch(BASE + name + e + VER).then(r => { if (!r.ok) throw new Error('world missing: ' + name); return r.arrayBuffer(); });
  p = (SQUEEZED ? get('.w3d.gz').then(b => new Uint8Array(b, 0, 1)[0] === 87 ? b : new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()).catch(() => get('.w3d')) : get('.w3d')).then(read);
  files.set(name, p); p.catch(() => files.delete(name)); return p;
}
export const HAZE = `float hz = 1. - exp(-pow(max(0., vD - uHz.x) / uHz.y, 1.15)); hz = min(hz, uHz.z);`;
/* things that move or are moved, and the passers-by: the game's own lamps light them, the file holds colour and the shade in the corners */
export const PROP = new THREE.MeshLambertMaterial({ vertexColors: true }), CLOTH2 = ['#ffffff', '#ffffff'];
PROP.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor.rgb = color.rgb * color.rgb;'); }; PROP.customProgramCacheKey = () => 'prop';
/* some parts of a file as one shape; tint: [main, second], for what is to take a colour; the same twice is made once */
const made = new Map();
export function shape(W, names, tint, light) { // light: without the smallest pieces
  const key = names.join() + (tint || '') + (light ? 1 : 0); let m = made.get(W); if (!m) made.set(W, m = new Map()); if (m.has(key)) return m.get(key); const T = (tint || CLOTH2).map(c => { const k = new THREE.Color(c); return [k.r, k.g, k.b].map(Math.sqrt); });
  const L = names.map(n => W.parts[n]), nv = L.reduce((a, p) => a + p.night.length / 4, 0), P = new Float32Array(nv * 3), C = new Uint8Array(nv * 4), N = new Float32Array(nv * 3), B = new Uint8Array(nv), I = []; let o = 0;
  for (const p of L) { const n = p.night.length / 4, nn = new Float32Array(n * 3); up(p, nn); N.set(nn, o * 3); for (let i = 0; i < n; i++) { const t = T[(p.more[i] & 15) - 1]; for (let k = 0; k < 3; k++) { P[(o + i) * 3 + k] = p.pos[i * 4 + k] / p.scale + p.mid[k]; C[(o + i) * 4 + k] = p.night[i * 4 + k] * (t ? t[k] : 1); } B[o + i] = p.more[i] >> 4; } for (let i = light ? p.core[0] * 3 : 0; i < p.idx.length; i++) I.push(p.idx[i] + o); o += n; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setIndex(I); g.userData.bone = B; g.computeBoundingSphere(); m.set(key, g); return g;
}
/* the world of one film: its materials know the hour (day), how low the lamps are (dim), and the red moment of a reveal (bad) */
export function makeWorld(W, kit, o = {}) {
  const u = { uDay: { value: 0 }, uDim: { value: 1 }, uBad: { value: 0 }, uT: { value: 0 }, uOpen: { value: 0 }, uHz: { value: new THREE.Vector3(...(o.haze || [28, 300, 0.82])) }, uHn: { value: new THREE.Color(o.night || '#4a4f8f') }, uHd: { value: new THREE.Color(o.day || '#cfe2ee') } };
  const DECL = 'attribute vec4 night; attribute vec4 dayc; uniform float uT; varying vec3 vN, vC; varying float vD;', SWAY = 'float uK = length(modelMatrix[0].xyz); transformed.x += night.a * sin(uT * 1.15 + position.x * uK * .7 + position.z * uK * .5) * .16 / uK; transformed.z += night.a * sin(uT * .9 + position.z * uK * .8) * .1 / uK;';
  const FR = 'uniform float uDay, uDim, uBad; uniform vec3 uHz, uHn, uHd; varying vec3 vN, vC; varying float vD;', MIX = 'vec3 nn = vN * uDim; nn = mix(nn, dot(nn, vec3(.4, .5, .2)) * vec3(1.05, .45, 1.25), uBad * .75); vec3 col = mix(nn, vC, uDay);' + HAZE + 'hz *= 1. - .3 * uDay; col = mix(col, mix(uHn * mix(1., uDim, .6), uHd, uDay), hz);';
  const plain = new THREE.ShaderMaterial({ uniforms: u, vertexShader: DECL + 'void main(){ vec3 transformed = position;' + SWAY + 'vN = night.rgb * night.rgb; vC = dayc.rgb * dayc.rgb; vec4 p = modelViewMatrix * vec4(transformed, 1.); vD = -p.z; gl_Position = projectionMatrix * p; }', fragmentShader: FR + 'void main(){' + MIX + 'gl_FragColor = vec4(col, 1.);\n#include <colorspace_fragment>\n}' });
  const water = new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'attribute vec4 night; attribute vec4 dayc; varying vec3 vN, vC, vW; varying float vD; void main(){ vN = night.rgb * night.rgb; vC = dayc.rgb * dayc.rgb; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 p = viewMatrix * w; vD = -p.z; gl_Position = projectionMatrix * p; }',
    fragmentShader: FR + 'uniform float uT; varying vec3 vW; void main(){' + MIX + 'vec2 q = vW.xz; float a = sin(q.x * 1.7 + uT * .9 + sin(q.y * .9)) * sin(q.y * 2.6 - uT * 1.3 + sin(q.x * .6)); float g = smoothstep(.55, .95, a) * (1. - hz * .7); vec3 e = normalize(cameraPosition - vW); float f = pow(1. - max(e.y, 0.), 3.); col = mix(col, mix(vec3(.16, .17, .42), vec3(.62, .80, .92), uDay), f * .6 * (1. - hz)); col += g * mix(vec3(.75, .72, .55), vec3(.8), uDay) * (.25 + .5 * f); gl_FragColor = vec4(col, 1.);\n#include <colorspace_fragment>\n}' });
  /* the ground of the square itself: the lamp over the table and everybody's shadow fall on it as they happen */
  const floor = new THREE.MeshLambertMaterial(); floor.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 night; attribute vec4 dayc; uniform float uOpen; varying vec3 vN, vC; varying float vD;').replace('#include <project_vertex>', '#include <project_vertex>\nfloat op = floor(night.a * 255. + .5), hi = floor(op / 16.); vN = night.rgb * night.rgb * pow(6., uOpen * hi / 15.); vC = dayc.rgb * dayc.rgb * pow(6., uOpen * (op - hi * 16.) / 15.); vD = -mvPosition.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FR).replace('#include <lights_fragment_begin>', `vec3 geometryPosition = -vViewPosition, geometryNormal = normal, geometryViewDir = vec3(0.), geometryClearcoatNormal = vec3(0.); IncidentLight directLight; vec3 lampLight = vec3(0.);
      #if NUM_SPOT_LIGHTS > 0
        getSpotLightInfo(spotLights[0], geometryPosition, directLight); float up = clamp(dot(normal, directLight.direction) * 1.15, 0., 1.); lampLight = directLight.color * up;
        #if defined(USE_SHADOWMAP) && NUM_SPOT_LIGHT_SHADOWS > 0
          SpotLightShadow sh0 = spotLightShadows[0]; lampLight *= directLight.visible && receiveShadow ? getShadow(spotShadowMap[0], sh0.shadowMapSize, sh0.shadowBias, sh0.shadowRadius, vSpotLightCoord[0]) : 1.;
        #endif
      #endif`).replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', '').replace('#include <opaque_fragment>', MIX + 'col += vC * lampLight * .36; outgoingLight = col;\n#include <opaque_fragment>').replace('#include <fog_fragment>', ''); }; floor.customProgramCacheKey = () => 'worldfloor';
  const g = new THREE.Group(), all = {};
  for (const n in W.parts) {
    const p = W.parts[n], G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(p.pos, 4)); G.setAttribute('night', new THREE.BufferAttribute(p.night, 4, true)); G.setAttribute('dayc', new THREE.BufferAttribute(p.day, 4, true)); G.setIndex(new THREE.BufferAttribute(p.idx, 1));
    kit.light ? G.setDrawRange(p.core[0] * 3, p.idx.length - p.core[0] * 3) : G.setDrawRange(0, p.core[1] * 3);
    const flat = n.startsWith('ground'); if (flat) { const f = new Float32Array(p.pos.length / 4 * 3); G.setAttribute('normal', new THREE.BufferAttribute(up(p, f), 3)); }
    const m = new THREE.Mesh(G, n === 'water' ? water : flat ? floor : plain); m.scale.setScalar(1 / p.scale); m.position.set(...p.mid); m.receiveShadow = flat; const q = p.pos, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < q.length; i += 4) for (let k = 0; k < 3; k++) { const v = q[i + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } m.name = n; m.userData.box = new THREE.Box3(new THREE.Vector3(...lo), new THREE.Vector3(...hi)); m.frustumCulled = false; g.add(m); all[n] = m;
  }
  const H = heaven(o, u); g.add(H.group); const L = halos(W.glow || [], o); g.add(L.points);
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4();
  return { group: g, parts: all, u, cull(cam) { cam.updateMatrixWorld(); fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const n in all) { const m = all[n]; if (!m.userData.placed) { m.updateWorldMatrix(true, false); m.userData.placed = 1; m.userData.box.applyMatrix4(m.matrixWorld); } m.visible = !m.userData.away && fr.intersectsBox(m.userData.box); if (kit.light && m.visible) { const from = W.parts[n].core[m.userData.box.distanceToPoint(cam.position) > 22 ? 2 : 0] * 3; m.geometry.setDrawRange(from, W.parts[n].idx.length - from); } } }, // from afar a phone leaves out what is too small to see
    /* for a stage seen from one side: what stands between the lens and the middle goes (near7 to near11 are the front, at +z), and the table's shade with the table */
    clear() { u.uOpen.value = 1; for (const n in all) if (/^near([789]|1[01])$/.test(n)) all[n].userData.away = 1, all[n].visible = false; }, sky: H, update(t, k) { u.uT.value = t; u.uDay.value = k.day; u.uDim.value = 1 - 0.45 * (k.dim || 0); u.uBad.value = k.bad || 0; H.tick(t, k); L.tick(t, k); } };
}
function up(p, out) { // the normals of the ground, from its own faces
  const P = p.pos, I = p.idx; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 4, b = I[i + 1] * 4, c = I[i + 2] * 4, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { const j = q / 4 * 3; out[j] += x; out[j + 1] += y; out[j + 2] += z; } }
  for (let i = 0; i < out.length; i += 3) { const l = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1; out[i] /= l; out[i + 1] /= l; out[i + 2] /= l; } return out;
}
/* the sky: two sets of colours, a moon with its halo, stars, and clouds that drift; no picture to fetch or to draw first */
export function heaven(o, u) {
  const g = new THREE.Group(), c = x => ({ value: new THREE.Color(x) }), N = o.skyN || ['#141b52', '#3a3f8c', '#7a5f9e'], D = o.skyD || ['#4c9be2', '#a6d6f1', '#ffe9c9'], moon = new THREE.Vector3(...(o.moon || [0.22, 0.36, -0.9])).normalize(), sun = new THREE.Vector3(...(o.sun || [-10, 12, 7.5])).normalize();
  const uu = { uDay: u.uDay, uBad: u.uBad, uDim: u.uDim, uT: u.uT, n0: c(N[0]), n1: c(N[1]), n2: c(N[2]), d0: c(D[0]), d1: c(D[1]), d2: c(D[2]), mo: { value: moon }, su: { value: sun } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(430, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: uu, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 n0, n1, n2, d0, d1, d2, mo, su; uniform float uDay, uBad, uDim, uT;
      float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + vec2(1.)), f.x), f.y); }
      void main(){ vec3 v = normalize(d); float y = max(v.y, 0.); vec3 n = mix(n2, mix(n1, n0, smoothstep(.12, .7, y)), smoothstep(0., .16, y)), a = mix(d2, mix(d1, d0, smoothstep(.1, .75, y)), smoothstep(0., .2, y));
      float m = dot(v, mo), disc = smoothstep(.99895, .9992, m); vec3 r = v - mo * m; float sp = ns(r.xy * 95. + 7.); n += vec3(.55, .52, .42) * pow(max(m, 0.), 90.) * .55 + vec3(1., .9, .7) * pow(max(m, 0.), 900.) * .5; n = mix(n, vec3(1., .95, .80) * (.86 + .14 * smoothstep(.35, .6, sp)), disc);
      a += vec3(1., .8, .5) * pow(max(dot(v, su), 0.), 24.) * .5; vec2 q = v.xz / (v.y + .22) * 1.5 + vec2(uT * .006, 0.); float w = ns(q) * .55 + ns(q * 2.3 + 3.) * .3 + ns(q * 5.1) * .15, k = smoothstep(.50, .74, w) * smoothstep(.02, .16, v.y); a = mix(a, mix(vec3(1., .97, .93), vec3(1., .86, .74), smoothstep(.2, 0., y)), k * .85); n = mix(n, n * .72 + vec3(.16, .15, .30), k * .5 * (1. - disc));
      vec3 col = mix(n, a, uDay); col = mix(col, vec3(.32, .10, .42) + n * .2, uBad * .7); gl_FragColor = vec4(col, 1.);\n#include <colorspace_fragment>\n}` }));
  dome.renderOrder = -5; dome.frustumCulled = false; g.add(dome);
  const n = 260, P = new Float32Array(n * 3), S = new Float32Array(n); for (let i = 0; i < n; i++) { const a = rnd(i) * TAU, y = 0.1 + rnd(i + 40) * 0.85, r = Math.sqrt(1 - y * y); P[i * 3] = Math.cos(a) * r * 400; P[i * 3 + 1] = y * 400; P[i * 3 + 2] = Math.sin(a) * r * 400; S[i] = rnd(i + 90); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('s', new THREE.BufferAttribute(S, 1)); const stars = new THREE.Points(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: u.uT, uDay: u.uDay }, vertexShader: 'attribute float s; uniform float t; varying float a; void main(){ a = .45 + .55 * sin(t * (1. + s * 2.) + s * 60.); a = mix(1., a, .5) * (.4 + .6 * s); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = 1.5 + s * s * 3.5; }', fragmentShader: 'uniform float uDay; varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(1., .96, .85, (1. - smoothstep(.1, .5, d)) * a * (1. - uDay)); }' })); stars.renderOrder = -4; stars.frustumCulled = false; g.add(stars);
  return { group: g, tick(t, k) { stars.visible = k.day < 0.8; if (k.cam) g.position.set(k.cam.x * 0.9, 0, k.cam.z * 0.9); } };
}
/* the soft shine round lamps */
export function halos(L, o) {
  const n = L.length, P = new Float32Array(n * 3), S = new Float32Array(n); L.forEach(([x, y, z, k], i) => { P.set([x, y, z], i * 3); S[i] = k || 1; }); const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('s', new THREE.BufferAttribute(S, 1)); const v = { k: { value: 1 }, vh: { value: 800 }, t: { value: 0 } };
  const m = new THREE.Points(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: v, vertexShader: 'attribute float s; uniform float vh, t; varying float a; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; a = (.9 + .1 * sin(t * 9. + s * 50. + position.x)) * smoothstep(.6, 3., -p.z) * exp(p.z * .008); gl_PointSize = min(420., 1.55 * s * vh * projectionMatrix[1][1] * .5 / max(-p.z, .5)); }', fragmentShader: 'uniform float k; varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2., q = max(0., 1. - d); gl_FragColor = vec4(vec3(1., .70, .32) * (q * q * .42 + pow(q, 8.) * .5) * a * k, 1.); }' })); m.frustumCulled = false; m.renderOrder = 3;
  return { points: m, tick(t, k) { v.t.value = t; v.k.value = (1 - k.day * 0.93) * (1 - 0.3 * (k.dim || 0)); if (k.vh) v.vh.value = k.vh; m.visible = v.k.value > 0.02; } };
}
/* smoke from the chimneys: soft puffs that rise, grow and thin out. at: [[x, y, z], ...] */
export function smoke(at, each = 6) {
  const n = at.length * each, P = new Float32Array(n * 3), S = new Float32Array(n * 2); for (let i = 0; i < n; i++) { P.set(at[Math.floor(i / each)], i * 3); S[i * 2] = (i % each) / each + rnd(i) * 0.1; S[i * 2 + 1] = rnd(Math.floor(i / each) + 9); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('s', new THREE.BufferAttribute(S, 2)); const v = { t: { value: 0 }, vh: { value: 800 }, c: { value: new THREE.Color() } }, N = new THREE.Color('#8f8fc4'), D = new THREE.Color('#ffffff');
  const m = new THREE.Points(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: v, vertexShader: 'attribute vec2 s; uniform float t, vh; varying float a; void main(){ float k = fract(t * .085 + s.x + s.y); vec3 q = position + vec3(k * k * 2.6 + sin(k * 7. + s.y * 9.) * .14, k * 4.2, sin(k * 5. + s.y * 4.) * .2); vec4 p = modelViewMatrix * vec4(q, 1.); a = smoothstep(0., .08, k) * pow(1. - k, 1.4) * .5 * smoothstep(1., 4., -p.z); gl_Position = projectionMatrix * p; gl_PointSize = min(300., (.45 + k * 2.3) * vh * projectionMatrix[1][1] * .5 / max(-p.z, .5)); }', fragmentShader: 'uniform vec3 c; varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c, a * (1. - smoothstep(.15, 1., d)));\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = 2;
  return { points: m, tick(t, k) { v.t.value = t; if (k.vh) v.vh.value = k.vh; v.c.value.copy(N).lerp(D, k.day); } };
}
