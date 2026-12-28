/* podium3d-library.js: the podium of "What's that verse again?" (where.html). It stands on a great open book in a library by morning
   light: white stone, silver, gold and a light blue shade, as the owner asked on 28 Dec 2026 ("holy look ... gradient white silver
   and gold and lightblue"). The hall is built and lit in Blender (tools/blender/library/library.py); a phone only draws it. What
   moves here: the beams of the sun, gold dust in them, and at the win pages that fly up out of the book. */
import { THREE, TAU, HP, rnd, clamp, lerp, easeOut } from './podium3d-kit.js?v=2';
const BASE = new URL('./places3d/', import.meta.url).href, version = '?v=1';   // raise this number whenever library.w3 changes
let file = null;
async function fetched() {
  const get = async n => { const r = await fetch(BASE + n + version); if (!r.ok) throw new Error(n + ' ' + r.status); return r; };
  if (typeof DecompressionStream !== 'function') return (await get('library.w3')).arrayBuffer();
  const r = await get('library.w3.gz'), b = await r.arrayBuffer(), u = new Uint8Array(b); if (u[0] === 87) return b;   // somebody on the way has unsqueezed it already
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
export function read(buf, lite) {
  const B = new Uint8Array(buf), n = B[2] | B[3] << 8; if (B[0] !== 87 || B[1] !== 51) throw new Error('not the library');
  const h = JSON.parse(new TextDecoder().decode(B.subarray(4, 4 + n))), N = h.points, M = lite ? h.litePoints : N, T = h.tris * 3, pos = new Float32Array(M * 3), col = new Uint8Array(M * 3); let at = 4 + n;
  for (let k = 0; k < 3; k++) { let s = 0; for (let i = 0; i < M; i++) { s = (s + (B[at + i] | B[at + N + i] << 8)) & 65535; pos[i * 3 + k] = (s << 16 >> 16) / h.unit; } at += 2 * N; }
  for (let k = 0; k < 3; k++) { let s = 0; for (let i = 0; i < M; i++) { s = (s + B[at + i]) & 255; col[i * 3 + k] = s; } at += N; }
  const count = lite ? h.lite * 3 : T, ix = new Uint32Array(count); let top = 0; for (let i = 0; i < count; i++) { const d = B[at + i] | B[at + T + i] << 8 | B[at + 2 * T + i] << 16; ix[i] = top - d; if (!d) top++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); return g;
}
/* the colours in the file are as they show on the screen */
function painted() { const m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= pow(vColor.rgb, vec3(2.2));'); }; m.customProgramCacheKey = () => 'library'; return m; }
const glowing = (o, frag, vert) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: o, vertexShader: vert, fragmentShader: frag });
export async function library(o) {
  const buf = await (file = file || fetched().catch(e => { file = null; throw e; })), g = new THREE.Group(), hall = new THREE.Mesh(read(buf, o.lite), painted()); hall.matrixAutoUpdate = false; g.add(hall);
  /* the steps and the people throw a soft blue shade on the pages */
  let shade = null; if (!o.lite) { shade = new THREE.Mesh(new THREE.PlaneGeometry(23, 12).rotateX(-HP), new THREE.ShadowMaterial({ color: '#4a6a9c', opacity: 0.42 })); shade.position.set(0, 0.022, 0.6); shade.receiveShadow = true; g.add(shade); }
  /* beams from the windows of the vault on the right */
  const u = { t: { value: 0 }, k: { value: 1 } }, bp = [], bu = [], bi = [], n = o.lite ? 3 : 6;
  for (let i = 0; i < n; i++) { const z = lerp(-15, 13, i / (n - 1)), top = [10.2, 18, z - 2.4], end = [-4.5 - rnd(i) * 3, -0.6, z + 5.2], w = 1.5 + rnd(i + 3) * 0.9, b = bp.length / 3; bp.push(top[0], top[1], top[2] - w * 0.6, top[0], top[1], top[2] + w * 0.6, end[0], end[1], end[2] + w * 1.7, end[0], end[1], end[2] - w * 1.7); bu.push(0, 0, 1, 0, 1, 1, 0, 1); bi.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi);
  const beams = new THREE.Mesh(bg, glowing(u, 'varying vec2 v; varying float z; uniform float t, k; void main(){ float a = smoothstep(0., .4, v.x) * smoothstep(1., .6, v.x) * smoothstep(0., .12, v.y) * (1. - v.y * .72); a *= .8 + .2 * sin(t * .5 + z); gl_FragColor = vec4(1., .90, .66, 1.) * a * .20 * k; }', 'varying vec2 v; varying float z; void main(){ v = uv; z = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }')); beams.renderOrder = 4; beams.frustumCulled = false; g.add(beams);
  /* gold dust: it hangs in the light, and at the win it rises */
  const D = o.lite ? 90 : 320, dp = new Float32Array(D * 3), ds = new Float32Array(D); for (let i = 0; i < D; i++) { dp.set([(rnd(i) - 0.5) * 24, rnd(i + 900), -14 + rnd(i + 400) * 30], i * 3); ds[i] = rnd(i + 77); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('s', new THREE.BufferAttribute(ds, 1));
  const du = { t: { value: 0 }, joy: { value: 0 }, vh: { value: 700 } }, dust = new THREE.Points(dg, glowing(du, 'varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(1., .82, .42, 1.) * (1. - smoothstep(.0, 1., d)) * a; }', 'attribute float s; uniform float t, joy, vh; varying float a; void main(){ float y = fract(position.y + t * (.006 + .012 * s) + joy * (.35 + s * .5)); vec3 p = vec3(position.x + sin(t * .23 + s * 40.) * .7, y * 15., position.z + cos(t * .19 + s * 60.) * .6); vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; a = smoothstep(0., .1, y) * smoothstep(1., .8, y) * (.35 + .65 * abs(sin(t * (.6 + s) + s * 30.))) * (.7 + .5 * min(1., joy)); gl_PointSize = clamp(vh * (.05 + .05 * s) / -q.z, 1.5, 14.); }')); dust.frustumCulled = false; dust.renderOrder = 5; g.add(dust);
  /* pages out of the book: a cut later than the winner, up in a wide turn round the podium, never in front of a face */
  const N = o.lite ? 14 : 34, sheet = new THREE.PlaneGeometry(1.05, 1.4, 4, 1); { const p = sheet.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.pow(p.getX(i), 2) * 0.55); sheet.computeVertexNormals(); }
  const pages = new THREE.InstancedMesh(sheet, new THREE.MeshLambertMaterial({ color: '#fffaf0', emissive: '#8f8468', side: THREE.DoubleSide }), N), d = new THREE.Object3D(); pages.frustumCulled = false; g.add(pages);
  const T0 = o.first / 1000;
  return { group: g, open: { p: [[-9.5, 8.2, 25], [-4, 4.2, 18]], q: [[0, 3.4, -4], [0, 2.4, 0]], f: [52, 42] }, party: { p: [[8.4, 4.6, 17], [3, 7.2, 26]], q: [[0, 2.2, -1], [0, 2.5, -9]], f: [38, 50] }, sky: { at: [0, 9, -15], wide: 16, size: 0.7 }, paper: ['#ffd24a', '#8fd0ff', '#ffffff', '#ffe9a8', '#c9ddf5', '#f5b93a'],
    light: { bg: '#e8f1fb', sky: '#eaf4ff', ground: '#d9c9a4', amb: 2.1, key: '#fff0cf', keyK: 2.3, keyAt: [7, 11, 10], rim: '#fff3d0', rimK: 2.2, beam: '#fff0c8', beamK: 0.3 },
    update(t, s) {
      const q = s.calm ? 4 : t, sec = s.calm ? T0 + 3 : s.e / 1000 - T0; u.t.value = du.t.value = q; du.joy.value = s.calm ? 0 : clamp(sec, 0, 30) * 0.05; u.k.value = 1 + 0.5 * clamp(sec / 1.2, 0, 1);
      for (let i = 0; i < N; i++) { const wait = 0.15 + i * 0.09, a = sec - wait, per = 9 + rnd(i) * 4, w = a < 0 ? 0 : (a % per) / per, r = lerp(5.6, 9.6, w) + rnd(i + 9) * 2, an = rnd(i + 20) * TAU + w * 3.4, y = 0.2 + easeOut(w) * 13 + Math.sin(q * 1.1 + i) * 0.3, back = Math.min(1, Math.max(0, (2.6 - Math.sin(an) * r * 0.7) / 2)); d.position.set(Math.cos(an) * r, y, Math.sin(an) * r * 0.7 - 2.4); d.rotation.set(-1 + Math.sin(q * 1.7 + i) * 0.5, an * 1.4, Math.sin(q * 1.3 + i * 2) * 0.6); d.scale.setScalar(a < 0 ? 0.0001 : Math.max(0.0001, Math.min(1, w * 14) * Math.min(1, (1 - w) * 5) * back * 0.72)); d.updateMatrix(); pages.setMatrixAt(i, d.matrix); }
      pages.instanceMatrix.needsUpdate = true;
    }, lighter() { if (shade) shade.visible = false; beams.visible = false; } };
}
