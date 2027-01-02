/* water-sun.js: the sun on open water, so bright that one can hardly look into it
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "the sun shining down should allow the water to bloom and make it hard to see. Like in real life."; not on Low and Ultra low.
   Shared by every water in the world: the village's river, the sea, the lakes one fishes in, the water one drives past.
     SUN_ON_WATER          GLSL: vec3 sunOnWater(vec3 col, vec3 p, vec3 eye, vec3 sun, float t, float k)   p, eye: metres, y up; sun: towards it; k: how much (0: nothing)
     lowered(sun, out)     the same sun, but standing low, for the reflection alone: straight above, the light would lie at one's own feet and nobody would see it
     dazzle({ water, tall })   the glow that lies over the picture round the brightest spot. water(x, z): is there water; tall(x, z): how high what stands there is.
                           .sprite (into the scene), .step(dt, { eye: [x, y, z], sun, level, k, put(sprite, x, y, z), who, me })  .now = 0..1
                           who: up to four people near the eye, each { a, b } feet and head in the scene: the glow stays behind them.   me: [x, z] whom the eye follows: towards the sun it is weaker
   It comes and goes slowly (never flickers), it is gone with the sun behind, and names and buttons lie above it, being words on the page. */
import { THREE } from './impostor-3d/stage.js';
export const SUN_ON_WATER = `
  float swH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec3 sunOnWater(vec3 col, vec3 p, vec3 eye, vec3 sun, float t, float k){
    float wide = (abs(dFdx(p.x)) + abs(dFdy(p.x)) + abs(dFdx(p.z)) + abs(dFdy(p.z))) * 4.2; if (k < .01) return col; vec3 e = eye - p; float d = length(e); e /= d; vec3 h = e + sun; float lean = dot(h.xz, h.xz) / max(h.y * h.y, 1e-4), lane = exp(-lean * 3.4);
    if (lane < .004) return col; vec2 q = p.xz; float a = sin(q.x * 2.1 + t * 1.1 + 1.7 * sin(q.y * .8)), b = sin(q.y * 3.3 - t * 1.5 + 1.3 * sin(q.x * 1.1)), w = .5 + .25 * a + .25 * b;
    vec2 c = vec2(q.x * .8 - q.y * .6, q.x * .6 + q.y * .8) * 4.2 + vec2(t * .3 + .5 * a, -t * .2 + .5 * b), i = floor(c), f = fract(c) - .5 + (vec2(swH(i + 3.), swH(i + 8.)) - .5) * .62; float s = swH(i), blink = pow(.5 + .5 * sin(t * (2. + 3. * s) + s * 40.), 5.), dot_ = smoothstep(min(.10 + .16 * s, .016 * d) /* a sparkle is light, no thing: from close by it stays as small as from afar. In centimetres it swelled to a white egg for whoever jumped in (2 Jan 2027) */, .0, length(f * vec2(1., 1.7))) * step(.42, swH(i + 5.)) * blink * (1. - smoothstep(.25, .9, wide));
    return col + vec3(1., .965, .87) * k * (lane * (.08 + .30 * w) + lane * lane * lane * (.22 + .50 * w) + dot_ * lane * 1.4); }`;
export function lowered(sun, out = new THREE.Vector3()) { const r = Math.hypot(sun.x, sun.z) || 1; return out.set(sun.x / r, Math.min(sun.y / r, .24), sun.z / r).normalize(); }
export function dazzle(o) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 }, uA: { value: 0 }, uWho: { value: [...Array(8)].map(() => new THREE.Vector4(0, 0, 0, 0)) } },
    vertexShader: `varying vec2 v; varying vec3 vS; varying vec4 vB[4]; uniform float uA; uniform vec4 uWho[8]; vec2 on(vec3 w){ vec4 q = projectionMatrix * viewMatrix * vec4(w, 1.); return vec2(q.x / q.w * projectionMatrix[1][1] / projectionMatrix[0][0], q.y / q.w); }
      void main(){ v = position.xy * 2.; vec4 p = modelViewMatrix * vec4(0., 0., 0., 1.); p.xy += position.xy * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * p; vS = vec3(gl_Position.x * projectionMatrix[1][1] / projectionMatrix[0][0], gl_Position.y, gl_Position.w); for (int i = 0; i < 4; i++) vB[i] = uWho[i * 2].w > .5 ? vec4(on(uWho[i * 2].xyz), on(uWho[i * 2 + 1].xyz)) : vec4(9., 9., 9., 9.01); }`,
    fragmentShader: `varying vec2 v; varying vec3 vS; varying vec4 vB[4]; uniform float uK, uA;\n      /* whoever stands before it: a soft shape from feet to head, the glow goes round it (29 Dec 2026: on the first bridge to Harvest one walked towards the sun and hardly saw oneself) */ float body(vec4 b){ vec2 s = vS.xy / vS.z, d = b.zw - b.xy; float L = max(length(d), .001), k = clamp(dot(s - b.xy, d) / (L * L), .12, .86); return smoothstep(.40, .74, length(s - b.xy - d * k) / L); }\n      void main(){ float r = length(v), a = atan(v.y, v.x), g = max(0., 1. - r); float ray = .5 + .5 * sin(a * 6. + uA) * sin(a * 9. - uA * .7); float l = pow(g, 3.4) * .34 + pow(g, 10.) * .22 + pow(g, 1.7) * ray * .09; for (int i = 0; i < 4; i++) l *= mix(.06, 1., body(vB[i])); gl_FragColor = vec4(vec3(1., .97, .90) * l * uK, 1.);\n#include <colorspace_fragment>\n}` });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); s.frustumCulled = false; s.renderOrder = 50; s.visible = false; let now = 0, far = 14, t = 0;
  return { sprite: s, get now() { return now; }, step(dt, c) {
    let sum = 0, at = 0; const [x, y, z] = c.eye, r = Math.hypot(c.sun.x, c.sun.z) || 1, sx = c.sun.x / r, sz = c.sun.z / r, H = Math.max(.5, y - c.level);
    const shut = (ux, uz, end) => { if (o.tall) for (let l = 1; l < end; l += Math.max(1, l * .11)) if (o.tall(x + ux * l, z + uz * l) > y - H * l / Math.max(l, H * 4.2) + .3) return true; return false; };
    if (c.k > .01) for (let l = 2.5; l < 95; l *= 1.22) { const X = x + sx * l, Z = z + sz * l; if (o.water(X, Z)) { const low = H / l, k = Math.exp(-((low - .24) ** 2) / .09); sum += k; at += k * l; } }
    /* the glow lies over the whole picture, so what stands before that water puts it out: straight ahead altogether, and as much as it covers on either side (29 Dec 2026: it shone on the wall of a house with the river behind it) */
    let free = sum && !shut(sx, sz, at / sum) ? 1 : 0; if (free) { let n = 0; for (const a of [-.24, -.12, .12, .24]) { const q = Math.cos(a), w = Math.sin(a); if (shut(sx * q - sz * w, sx * w + sz * q, at / sum)) n++; } free = (1 - n / 4) ** 2; }
    /* towards the sun whoever one follows stands in the middle of it: there it is weaker, so that the way, the horizon and they themselves can be seen */
    let calm = 1; if (c.me) { const a = c.me[0] - x, b = c.me[1] - z, l = Math.hypot(a, b); if (l > .5) calm = 1 - .52 * Math.min(1, Math.max(0, ((a * sx + b * sz) / l - .80) / .16)); }
    const U = m.uniforms.uWho.value; for (let i = 0; i < 4; i++) { const w = c.who && c.who[i]; if (w) { U[i * 2].set(w.a.x, w.a.y, w.a.z, 1); U[i * 2 + 1].set(w.b.x, w.b.y, w.b.z, 1); } else U[i * 2].w = 0; }
    const want = Math.min(1, sum / 2.6) * c.k * free * calm; now += (want - now) * (1 - Math.exp(-dt * (want > now ? 2.2 : 3.4))); if (sum) far += (at / sum - far) * (1 - Math.exp(-dt * 2)); t += dt; s.visible = now > .012; if (!s.visible) return;
    m.uniforms.uK.value = now; m.uniforms.uA.value = t * .12; s.scale.setScalar(Math.hypot(far, H) * 1.25); c.put(s, x + sx * far, c.level, z + sz * far);
  }, dispose() { m.dispose(); s.geometry.dispose(); } };
}
