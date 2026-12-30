/* mountain-world.js: the Mountain and the whole country round it. Built in Blender by tools/blender/mountain/ (land.py
   lets rain carve the ground, grow.py grows the trees leaf by leaf, light.py lights all of it); the files are in
   places3d/mountain/. The owner, 26 Dec 2026: "this is a whole world somehow. And I'm just entering into that one spot".
     world({ lite, hand })   a promise of { group, tick(t, { eye }), light, height(...) } : land to the horizon, lakes,
                  the river with its falls, forests, sky. y = 0 is the foot, the lake lies at LAKE, the flat top at H.
     riverAt(s)   a point of the river, s metres down from its spring; the best side looks to +z
   Light and the shadows of the trees are in the pictures, so nothing here is lit while it is drawn. */
import { THREE, clamp, lerp, ease } from './podium3d-kit.js?v=2';
import { file, picture } from './place-kit.js';
export const H = 130.5, TOP = 15, LAKE = -7, SUN = new THREE.Vector3(.46, .60, .58).normalize(), HAZE = '#cde2f6';
const M = 'mountain/';
/* the air: far things lose their warm colours first and turn to the haze of the horizon; low down in the valleys a thin mist lies, so
   that one ridge stands clear of the next */
const AIR = `uniform vec3 air; vec3 far_(vec3 c, vec3 w){ float d = distance(w, cameraPosition), hi = exp(-max(0., w.y) / 260.); vec3 k = exp(-pow(d * .00090, 1.25) * vec3(1.42, 1.04, .78) * mix(.62, 1., hi)); float m = .34 * (1. - exp(-d * .0021 * exp(-max(0., w.y + 2.) / 24.))); return mix(c * k + air * (1. - k), vec3(.90, .95, 1.), m); }`;
/* the soft shadows of clouds, drifting slowly over the country; the white top stays in the sun */
const CLOUD = `float hc_(vec2 p){ vec3 a_ = fract(vec3(p.xyx) * .1031 + .29); a_ += dot(a_, a_.yzx + 9.73); return abs(fract((a_.x + a_.y) * a_.z) * 2. - 1.); } float nc_(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hc_(i), hc_(i + vec2(1, 0)), f.x), mix(hc_(i + vec2(0, 1)), hc_(i + vec2(1, 1)), f.x), f.y); }
  float cl_(vec2 w, float t){ vec2 p = w / 92. + vec2(.055, .03) * t; return smoothstep(.50, .66, nc_(p) * .68 + nc_(p * 2.3 + 7.) * .32) * smoothstep(44., 84., length(w)); }`, SHADE = 'mix(vec3(1.), vec3(.62, .69, .79), ';
const END = '\n#include <colorspace_fragment>\n', NOISE = `float h_(vec2 p){ vec3 a_ = fract(vec3(p.xyx) * .1031 + .29); a_ += dot(a_, a_.yzx + 9.73); return abs(fract((a_.x + a_.y) * a_.z) * 2. - 1.); } float n_(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h_(i), h_(i + vec2(1, 0)), f.x), mix(h_(i + vec2(0, 1)), h_(i + vec2(1, 1)), f.x), f.y); }`;
const SKY = `uniform sampler2D sky; vec3 sky_(vec3 d){ float a = atan(d.x, -d.z) / 3.14159265, u = abs(mod(a + 1.5, 2.) - 1.), e = asin(clamp(d.y, -1., 1.)) / 1.2566; vec3 c = texture2D(sky, vec2(u, clamp(e, .004, .995))).rgb; return c; }`;
const col = h => ({ value: new THREE.Color(h) });
let RIVER = null; const RL = () => RIVER.length - 1;
export const riverAt = s => { const k = clamp(s, 0, RL()), i = Math.min(RL() - 1, Math.floor(k)), f = k - i, a = RIVER[i], b = RIVER[i + 1]; return a.map((v, j) => lerp(v, b[j], f)); };   // [x, y, z, half width]; one step is a metre

export async function world(o = {}) {
  const lite = !!o.lite, hand = !!o.hand, g = new THREE.Group(), small = lite || hand, half = small ? '-half' : '', U = { air: col(HAZE), t: { value: 0 } };
  const [L, T, R, near, far, skin, sky, trees] = await Promise.all([file(M + (lite ? 'land-lite' : 'land')), file(M + (small ? 'trees-lite' : 'trees')), file(M + 'river'), picture(M + 'near' + half + '.webp'), picture(M + 'far' + half + '.webp'), picture(M + 'skin.webp', { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 }), picture(M + 'sky.webp', { wrapS: THREE.MirroredRepeatWrapping, generateMipmaps: false, minFilter: THREE.LinearFilter }), picture(M + 'trees' + half + '.webp', { premultiplyAlpha: false })]);
  { const q = R.shorts(R.n * 4), n = R.n; RIVER = []; for (let i = 0; i < n; i++) RIVER.push([q[i] / 100, q[n + i] / 100, q[2 * n + i] / 100, q[3 * n + i] / 100]); }
  /* ---------- the sky ---------- */
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2600, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { sky: { value: sky }, air: U.air }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: SKY + 'uniform vec3 air; varying vec3 d; void main(){ vec3 n = normalize(d); gl_FragColor = vec4(mix(air, sky_(n), smoothstep(-.01, .05, n.y)), 1.);' + END + '}' })); dome.renderOrder = -10; dome.frustumCulled = false; g.add(dome);
  /* ---------- the land ---------- */
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(L.points(L.n, [16, 100, 16]), 3)); lg.setIndex(new THREE.BufferAttribute(L.faces(L.f), 1)); lg.computeVertexNormals(); skin.colorSpace = THREE.NoColorSpace;
  const lm = new THREE.ShaderMaterial({ uniforms: { near: { value: near }, far: { value: far }, skin: { value: skin }, ...U, cut: { value: -1e4 } }, vertexShader: 'varying vec3 w, nn; void main(){ w = position; nn = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: CLOUD + AIR + `uniform sampler2D near, far, skin; uniform float cut, t; varying vec3 w, nn; void main(){ if (w.y < cut) discard; vec2 a = (w.xz - vec2(0., 130.)) / 600. + .5, b = w.xz / 3000. + .5; a.y = 1. - a.y; b.y = 1. - b.y;
      vec3 F = texture2D(far, clamp(b, .001, .999)).rgb, N = texture2D(near, clamp(a, .001, .999)).rgb; float e = max(abs(w.x), abs(w.z - 130.)); vec3 c = mix(N, F, smoothstep(284., 298., e));
      float d = distance(w, cameraPosition), up = normalize(nn).y, st = smoothstep(.80, .55, up), q = smoothstep(95., 8., d), q2 = smoothstep(420., 60., d);
      float gr = texture2D(skin, w.xz * .21).r * .62 + texture2D(skin, w.xz * .047 + .3).r * .38; vec3 an = abs(normalize(nn)); an.y = 0.; an /= an.x + an.z + .001; vec2 h = vec2(w.x * an.z + w.z * an.x, w.y);
      float rk = (texture2D(skin, vec2(w.z, w.y) * .062).g * an.x + texture2D(skin, vec2(w.x, w.y) * .062).g * an.z) * .7 + (texture2D(skin, w.zy * .19).b * an.x + texture2D(skin, w.xy * .19).b * an.z) * .3;
      c *= mix(1., mix(1., .30 + gr * 1.40, q), 1. - st); c *= mix(1., mix(1., .22 + rk * 1.56, q2), st);
      c *= ${SHADE}cl_(w.xz, t)); gl_FragColor = vec4(far_(c, w), 1.);` + END + '}' });
  const land = new THREE.Mesh(lg, lm); land.frustumCulled = false; g.add(land);
  /* ---------- the forest: each tree a picture that turns to the lens, white where the top is white ---------- */
  const n = T.n, tp = T.points(n, [16, 50, 16]), kind = T.bytes(n), size = T.bytes(n), pale = T.bytes(n), lit = T.bytes(n);
  { const q = new THREE.PlaneGeometry(1, 1), ig = new THREE.InstancedBufferGeometry(), k = new Uint8Array(n * 4); q.translate(0, .5, 0); ig.index = q.index; ig.attributes.position = q.attributes.position; ig.attributes.uv = q.attributes.uv; for (let i = 0; i < n; i++) k.set([kind[i], size[i], pale[i], lit[i]], i * 4);
    ig.setAttribute('at', new THREE.InstancedBufferAttribute(tp, 3)); ig.setAttribute('k', new THREE.InstancedBufferAttribute(k, 4)); ig.instanceCount = n;
    const tm = new THREE.ShaderMaterial({ uniforms: { map: { value: trees }, ...U, cell: { value: trees.image.width / 4 } }, side: THREE.DoubleSide,
      vertexShader: CLOUD + `attribute vec3 at; attribute vec4 k; uniform float t; varying vec2 u; varying vec3 w; varying float white, li, sh, cs; void main(){ float s = k.y / 80. * (k.x == 5. ? 1.75 : 4.2), r = fract(sin(at.x * 12.9 + at.z * 78.2) * 43758.5), f = r < .5 ? -1. : 1.;
        vec3 e = cameraPosition - at; float l = length(e.xz); vec2 dir = l > .001 ? e.xz / l : vec2(0., 1.); vec3 rt = vec3(dir.y, 0., -dir.x), up = normalize(vec3(-dir.x, 0., -dir.y) * clamp(e.y / max(l, 1.), -.2, .7) * .55 + vec3(0., 1., 0.));
        float x = position.x * f, y = position.y; vec3 p = at + rt * position.x * s * (.92 + r * .16) + up * (y - .032) * s * (.90 + fract(r * 7.) * .22); p.xz += vec2(.022, .012) * sin(t * 1.3 + at.x * .21 + r * 6.3) * y * y * s;
        u = vec2((mod(k.x, 4.) + x + .5) / 4., 1. - (floor(k.x / 4.) + 1. - y) / 2.); w = p; white = k.z / 255.; li = k.w / 255.; sh = y; cs = cl_(at.xz, t); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: AIR + `uniform sampler2D map; varying vec2 u; varying vec3 w; varying float white, li, sh, cs; void main(){ vec4 c = texture2D(map, u); float aa = fwidth(c.a) + .001, a = (c.a - .42) / aa + .5; if (a < .5) discard;
        float g = dot(c.rgb, vec3(.30, .59, .11)); vec3 snow = mix(vec3(.46, .60, .62), vec3(1.0, .995, .965), smoothstep(.02, .32, g)); c.rgb = mix(c.rgb, mix(vec3(.55, .75, .30) * (.35 + g * 2.6), snow, smoothstep(.25, .8, white)), smoothstep(0., .45, white));
        c.rgb *= mix(.50, 1.06, li) * mix(.70, 1., smoothstep(0., .45, sh)); c.rgb *= ${SHADE}cs); gl_FragColor = vec4(far_(c.rgb, w), 1.);` + END + '}' });
    const im = new THREE.Mesh(ig, tm); im.frustumCulled = false; g.add(im); }
  /* ---------- the lakes: they mirror the sky, and on strong devices the Mountain itself ---------- */
  const mir = { value: null }, mk = { value: 0 }, wm = new THREE.ShaderMaterial({ transparent: true, uniforms: { sky: { value: sky }, mir, mk, ...U }, vertexShader: 'varying vec3 w; varying vec4 q; void main(){ w = (modelMatrix * vec4(position, 1.)).xyz; q = projectionMatrix * viewMatrix * vec4(w, 1.); gl_Position = q; }',
    fragmentShader: NOISE + AIR + SKY + `uniform sampler2D mir; uniform float t, mk; varying vec3 w; varying vec4 q; void main(){ vec3 v = normalize(cameraPosition - w); float d = distance(w, cameraPosition), k = 1. / (1. + d * .006);
      vec2 p = w.xz; float a = n_(p * .42 + t * vec2(.35, .5)) + n_(p * 1.1 - t * vec2(.6, .3)) * .6 + n_(p * 2.9 + t * vec2(.2, -.9)) * .35, b = n_(p * .42 + vec2(.8, 0.) + t * vec2(.35, .5)) + n_(p * 1.1 + vec2(.5, 0.) - t * vec2(.6, .3)) * .6 + n_(p * 2.9 + vec2(.3, 0.) + t * vec2(.2, -.9)) * .35, c = n_(p * .42 + vec2(0., .8) + t * vec2(.35, .5)) + n_(p * 1.1 + vec2(0., .5) - t * vec2(.6, .3)) * .6 + n_(p * 2.9 + vec2(0., .3) + t * vec2(.2, -.9)) * .35;
      vec3 n = normalize(vec3((a - b) * .16 * k, 1., (a - c) * .16 * k)); float f = .03 + .97 * pow(1. - max(0., dot(n, v)), 5.); vec3 r = reflect(-v, n); r.y = abs(r.y); vec3 s = sky_(normalize(r)); if (mk > 0.) { vec2 m = q.xy / q.w * .5 + .5; m += n.xz * vec2(.10, .22); s = mix(s, texture2D(mir, clamp(m, .002, .998)).rgb, mk); }
      float gl = pow(max(0., dot(normalize(r + vec3(0., .05, 0.)), vec3(.4602, .6003, .5803))), 220.) * 2.5; gl_FragColor = vec4(far_(s * vec3(.93, .98, 1.) + gl, w), clamp(f * 1.15 + .10 + gl, 0., .96));` + END + '}' });
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(3800, 3800).rotateX(-Math.PI / 2), wm); lake.position.y = LAKE; lake.renderOrder = 1; lake.frustumCulled = false; g.add(lake);
  /* ---------- the river: heavy, clear, white where it falls ---------- */
  const N = RIVER.length, X = small ? 4 : 8, rp = [], ru = [], rf = [], ri = []; { let run = 0; for (let i = 0; i < N; i++) { const p = RIVER[i], a = RIVER[Math.max(0, i - 1)], b = RIVER[Math.min(N - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, fall = clamp((a[1] - b[1]) / l / 1.6, 0, 1), W = p[3] * 1.12; if (i) run += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]);
      for (let j = 0; j <= X; j++) { const k = j / X * 2 - 1, bulge = (1 - k * k) * fall * .55; rp.push(p[0] + dz / l * W * k + dx / l * bulge, p[1] + .06 + (1 - k * k) * .10, p[2] - dx / l * W * k + dz / l * bulge); ru.push(j / X, run); rf.push(fall, p[3], clamp((N - 12 - i) / 60, 0, 1)); if (i && j) { const A = i * (X + 1) + j; ri.push(A - X - 2, A - 1, A - X - 1, A - X - 1, A - 1, A); } } } }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2)); rg.setAttribute('fl', new THREE.Float32BufferAttribute(rf, 3)); rg.setIndex(ri);
  const rm = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { sky: { value: sky }, ...U }, vertexShader: 'attribute vec3 fl; varying vec2 u; varying vec3 w, f; void main(){ u = uv; f = fl; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: NOISE + AIR + SKY + `uniform float t; varying vec2 u; varying vec3 w, f; void main(){ float x = (u.x - .5) * f.y * 2., e = abs(u.x - .5) * 2., sp = mix(3.2, 9., f.x), y = u.y - t * sp; float a = n_(vec2(x * 1.3, y * .32)), b = n_(vec2(x * 3.7 + 4., y * .62)), c = n_(vec2(x * 9., y * mix(1.1, .55, f.x)));
      vec3 deep = mix(vec3(.028, .33, .45), vec3(.10, .52, .60), a), v = normalize(cameraPosition - w); vec3 n = normalize(vec3((a - .5) * .5, 1.4, (b - .5) * .5)), r = reflect(-v, n); r.y = abs(r.y); deep = mix(deep, sky_(normalize(r)), .10 + .55 * pow(1. - max(0., dot(n, v)), 4.));
      float foam = smoothstep(.62, .86, b * .55 + c * .35 + a * .15 + f.x * .55) , shore = smoothstep(.74, .98, e + (b - .5) * .30) * .55; float k = clamp(max(foam * mix(.55, 1., f.x), shore), 0., 1.); vec3 o = mix(deep, mix(vec3(.80, .90, .95), vec3(1.), c), k); o += pow(c, 12.) * .6 * (1. - f.x);
      gl_FragColor = vec4(far_(o, w), smoothstep(1.02, .84, e + (b - .5) * .12) * mix(.86, .97, f.x) * f.z);` + END + '}' });
  const flow = new THREE.Mesh(rg, rm); flow.renderOrder = 2; flow.frustumCulled = false; g.add(flow);
  /* where the falls strike: [x, y, z, how deep] */
  const falls = []; for (let i = 1, top = null; i < N; i++) { const d = RIVER[i - 1][1] - RIVER[i][1]; if (d > .8 && top === null) top = RIVER[i - 1][1]; else if (d <= .8 && top !== null) { falls.push([RIVER[i][0], RIVER[i][1], RIVER[i][2], top - RIVER[i][1], RIVER[i][3]]); top = null; } }
  /* the Mountain upside down in the lake: drawn small, only while the lens is low over the water */
  let rt = null; const mc = new THREE.PerspectiveCamera(), flip = new THREE.Matrix4().makeScale(1, -1, 1).setPosition(0, 2 * LAKE, 0);
  function mirror(gl, scene, cam, k = 1) {
    if (small) return; if (!rt) { rt = new THREE.WebGLRenderTarget(768, 432, { samples: 0 }); rt.texture.colorSpace = THREE.LinearSRGBColorSpace; mir.value = rt.texture; }
    mc.projectionMatrix.copy(cam.projectionMatrix); mc.matrixWorld.copy(flip).multiply(cam.matrixWorld); mc.matrixWorldInverse.copy(mc.matrixWorld).invert(); mc.matrixAutoUpdate = mc.matrixWorldAutoUpdate = false;
    const h = [lake, flow].map(m => { const v = m.visible; m.visible = false; return [m, v]; }), sides = []; lm.uniforms.cut.value = LAKE - .05; g.traverse(m => { if (m.isMesh && m.material.side === THREE.BackSide) { sides.push(m); m.material.side = THREE.FrontSide; } }); land.material.side = THREE.BackSide;
    const old = gl.getRenderTarget(); gl.setRenderTarget(rt); gl.clear(); gl.render(scene, mc); gl.setRenderTarget(old); h.forEach(([m, v]) => { m.visible = v; }); sides.forEach(m => { m.material.side = THREE.BackSide; }); land.material.side = THREE.FrontSide; lm.uniforms.cut.value = -1e4; mk.value = k;
  }
  return { group: g, falls, mirror, still() { mk.value = 0; }, uniforms: U, sky, tick(t, q = {}) { U.t.value = t; if (q.eye) dome.position.copy(q.eye); },
    dispose() { g.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); [near, far, skin, sky, trees].forEach(t => t.dispose()); if (rt) rt.dispose(); } };
}
