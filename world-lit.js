/* world-lit.js — v2.892.0 · how light falls on whoever walks here: people, their clothes, vehicles, boats
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "also shadows on characters". Under a tree, a roof, behind a house one gets softly darker, and lighter coming out (world-still.js knows where); a hat's brim, a chin,
   a wing throw a soft shade on the body under them (High and Medium, for whoever is close by); at night a lamp warms the side that faces it. Never black, and a face stays a face: most of
   the sun's own part of the light is taken away, and a quarter of what the sky gives.
     lit(material, u)        three's own materials learn it, once; each point asks one picture, so it costs next to nothing. In every other scene it does nothing (cUse is 0)
     dress(root, u)          all of a figure            bodies()  the uniforms          lamps(u, P, id, list, at, day)   the four nearest lamps, once a picture
   Nobody has to think of it: whatever is made ready for the village's scene or comes into it is dressed (square-walk.js, S.userData.lit and meets) */
import * as THREE from './vendor/three-0.160.0.module.min.js';
export const bodies = () => ({ cBack: { value: new THREE.Matrix4() }, cLamp: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }, cSelf: { value: null }, cMine: { value: new THREE.Vector4(0, 0, 0, 0) } });
const VERT = `uniform highp sampler2D cNear, cFar; uniform highp vec4 cAt, cHow; uniform vec4 cUse, cLamp[4]; uniform highp mat4 cBack; varying float vHeld; varying vec3 vGlow; varying highp vec3 vFlat;
float heldUp(vec3 p){ vec2 u = p.xz - cHow.xy * p.y, d = abs(u - cAt.xy); float e = max(d.x, d.y), nw = cUse.x * (1. - smoothstep(cAt.z - 9., cAt.z, e)), fw = (1. - nw) * cUse.y * (1. - smoothstep(cAt.w - 70., cAt.w, e)), s = 0., w = 1. + max(0., p.y - 40.) * .004;
  if (nw > .01) { vec4 t = textureLod(cNear, u / 128., 2.); s += nw * t.r * smoothstep(.25 * w, 1.1 * w, t.g / max(t.r, .004) - 10. - p.y); } if (fw > .01) { vec4 t = textureLod(cFar, u / 512., .5); s += fw * t.r * smoothstep(.4 * w, 1.6 * w, t.g / max(t.r, .004) - 10. - p.y); } return clamp(s, 0., 1.); }
`, AT = `#include <project_vertex>
{ vHeld = 0.; vGlow = vec3(0.); vFlat = vec3(0., -1e3, 0.); if (cUse.x + cUse.y > .01) { vec4 c_ = vec4(transformed, 1.);
#ifdef USE_INSTANCING
 c_ = instanceMatrix * c_;
#endif
 c_ = modelMatrix * c_; vec3 a_ = (cBack * c_).xyz; float s_ = max(length(a_.xz), 1e-4), g_ = atan(s_, a_.y) * 400.; vFlat = vec3(a_.x / s_ * g_, length(a_) - 400., a_.z / s_ * g_); vHeld = heldUp(vFlat) * mix(cHow.z, cHow.w, smoothstep(104., 150., vFlat.y));
 #ifndef FLAT_SHADED
 vec3 n_ = normalize(transformedNormal); for (int i = 0; i < 4; i++) { if (cLamp[i].w < .01) continue; vec3 l_ = cLamp[i].xyz - c_.xyz; float r_ = length(l_), k_ = pow(max(0., 1. - r_ / 8.), 1.6) * cLamp[i].w; if (k_ > .001) vGlow += vec3(2.3, 1.36, .62) * k_ * (.18 + .82 * max(0., dot(n_, (viewMatrix * vec4(l_ / r_, 0.)).xyz))); }
 #endif
 } }`;
const FRAG = `uniform highp sampler2D cSelf; uniform highp vec4 cMine, cHow; varying float vHeld; varying vec3 vGlow; varying highp vec3 vFlat;
float byMyself(){ if (cMine.w < .01) return 0.; highp vec2 q = (vFlat.xz - cHow.xy * vFlat.y - cMine.xy) * cMine.z + .5; vec2 k = abs(q - .5); if (max(k.x, k.y) > .49) return 0.; float s = 0.; for (int i = 0; i < 4; i++) { vec2 o = i == 0 ? vec2(.4, 1.) : i == 1 ? vec2(-1., .4) : i == 2 ? vec2(-.4, -1.) : vec2(1., -.4); s += smoothstep(.05, .11, texture2D(cSelf, q + o * .0034).r - 5. + cMine.w - 100. - vFlat.y); } return s * .25; }
`, SUN = `#include <lights_fragment_end>
{ float own_ = byMyself() * mix(cHow.z, cHow.w, smoothstep(104., 150., vFlat.y)), up_ = max(vHeld * .74, own_ * .70); reflectedLight.directDiffuse *= 1. - up_; reflectedLight.indirectDiffuse *= mix(vec3(1.), vec3(.76, .79, .88), max(vHeld, own_ * .55)); reflectedLight.directSpecular *= 1. - max(vHeld, own_) * .9; reflectedLight.directDiffuse += vGlow * diffuseColor.rgb * RECIPROCAL_PI; }`;
const LIT = new WeakSet(), KEYS = ['cNear', 'cFar', 'cAt', 'cHow', 'cUse', 'cBack', 'cLamp', 'cSelf', 'cMine'];
export const known = m => LIT.has(m);
export function lit(m, u) {
  if (!m || LIT.has(m) || m.userData.ball || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return false; LIT.add(m);
  const own = k => Object.prototype.hasOwnProperty.call(m, k), was = own('onBeforeCompile') ? m.onBeforeCompile : null, key = own('customProgramCacheKey') ? m.customProgramCacheKey : null, U = u;
  m.onBeforeCompile = function (s, r) { if (was) was.call(m, s, r); if (!s.vertexShader.includes('heldUp') /* a coat over a body that has it already */) { if (!s.fragmentShader.includes('#include <lights_fragment_end>') || !s.vertexShader.includes('#include <project_vertex>')) return; s.vertexShader = VERT + s.vertexShader.replace('#include <project_vertex>', AT); s.fragmentShader = FRAG + s.fragmentShader.replace('#include <lights_fragment_end>', SUN); } for (const k of KEYS) s.uniforms[k] = U[k]; };
  m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|lit'; m.needsUpdate = true; return true;
}
/* a flat shadow of somebody (world-shadow.js, dab) fades where the sun is held up anyway */
export function fades(m, u) { if (LIT.has(m)) return m; LIT.add(m); m.onBeforeCompile = s => { for (const k of KEYS) s.uniforms[k] = u[k]; s.vertexShader = VERT + s.vertexShader.replace('#include <project_vertex>', AT.replace('#ifndef FLAT_SHADED', '#if 0')); s.fragmentShader = 'varying float vHeld; ' + s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a *= 1. - .92 * min(1., vHeld * 1.25);'); }; m.customProgramCacheKey = () => 'fades'; m.needsUpdate = true; return m; }
export const dress = (root, u) => { let n = 0; root.traverse(q => { for (const m of [].concat(q.material || [])) if (lit(m, u)) n++; }); return n; };
/* the four lamps nearest to where one looks: [[x, y, z, how strong], …] in the place's own metres */
const L4 = [], at3 = new THREE.Vector3(); export function lamps(u, P, id, list, at, day) { const L = u.cLamp.value, k = 1 - Math.min(1, Math.max(0, (day - .08) / .42)); L4.length = 0; if (k > 0) for (const l of list) { const d = Math.hypot(l[0] - at.x, l[2] - at.z); if (d > 26) continue; let i = L4.length; while (i && L4[i - 1][0] > d) i--; if (i < 4) { L4.splice(i, 0, [d, l]); L4.length = Math.min(4, L4.length); } }
  for (let i = 0; i < 4; i++) { const e = L4[i]; if (!e) { L[i].w = 0; continue; } P.show(id, e[1][0], e[1][1], e[1][2], at3); L[i].set(at3.x, at3.y, at3.z, k * (e[1][3] ?? .8) * Math.min(1, (26 - e[0]) / 6)); } }
