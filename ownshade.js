/* ownshade.js — v2.606.0 · your own shadow while you walk about your garage (walk3d.js), on whatever it falls on.
   The owner, 27 Dec 2026: "my shadow is cut off when I reach too far end of the rocks (expected is my shadow persists despite how far away I walk
   from the main spot)". The room's own shadows fall on one flat sheet round the plate; beyond its edge they stopped. This one goes with you: a small
   picture of your body as the sun sees it, made anew for each frame, always the same few metres wide, so it is as sharp at the end of the garden as in
   the garage and has no edge to run into. The floor, the grass, a step, a rug, a wall and the vehicle each ask it whether the sun reaches them.
     shaded(material, leaf)   that material can be shaded by it; until somebody walks it costs nothing. leaf: grass, which has no side turned to the sun
     shaded(material, false, true)   and with a fine grain within a few steps: a stepping stone right before the feet was a flat pale patch, its one
                              painted picture is far too coarse for that
     OWN                      what all of them share: on, map, M (world to picture), at (the feet), sun (the way to it) */
import * as THREE from './vendor/three-0.160.0.module.min.js';
export const OWN = { oOn: { value: 0 }, oMap: { value: null }, oM: { value: new THREE.Matrix4() }, oAt: { value: new THREE.Vector3() }, oSun: { value: new THREE.Vector3(0, 1, 0) }, oFine: { value: 640 } };
const HEAD = `varying vec3 vOwn; uniform float oOn, oFine; uniform highp sampler2D oMap; uniform mat4 oM; uniform vec3 oAt, oSun;
float oLit(vec2 p, float z){ return step(z, texture2D(oMap, p).r); }
float oShade(vec3 q){ if (q.x < .004 || q.y < .004 || q.x > .996 || q.y > .996 || q.z > 1. || q.z < 0.) return 0.;
  vec2 g = q.xy * oFine - .5, i = floor(g), f = g - i; float s = 0.;      // sixteen looks, the outer ones weighed by how near they are: a soft, even edge
  for (int y = -1; y < 3; y++) for (int x = -1; x < 3; x++){ vec2 o = vec2(float(x), float(y)); float a = x < 0 ? 1. - f.x : x > 1 ? f.x : 1., b = y < 0 ? 1. - f.y : y > 1 ? f.y : 1.; s += a * b * oLit((i + o + .5) / oFine, q.z); }
  return 1. - s / 9.; }
`;
const DUST = `float oH(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float oDust(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(oH(i), oH(i + vec3(1,0,0)), f.x), mix(oH(i + vec3(0,1,0)), oH(i + vec3(1,1,0)), f.x), f.y), mix(mix(oH(i + vec3(0,0,1)), oH(i + vec3(1,0,1)), f.x), mix(oH(i + vec3(0,1,1)), oH(i + vec3(1,1,1)), f.x), f.y), f.z); }
`, NEAR = `
{ float oA = oOn > .5 ? 1. - smoothstep(2., 6.5, distance(cameraPosition, vOwn)) : 0.; if (oA > .01) { float q = .5 * oDust(vOwn * 9.) + .3 * oDust(vOwn * 37.) + .2 * oDust(vOwn * 110.), pit = smoothstep(.70, .86, oDust(vOwn * 46. + 7.)); gl_FragColor.rgb *= 1. + oA * ((q - .5) * .34 - pit * .10); } }`;
const FOOT = leaf => `
{ vec3 oN = cross(dFdx(vOwn), dFdy(vOwn)); vec2 oD = vOwn.xz - oAt.xz; float oR = dot(oD, oD);
  if (oOn > .5 && oR < 20.){ float turned = ${leaf ? '1.' : 'smoothstep(.0, .2, dot(normalize(oN) * sign(dot(oN, cameraPosition - vOwn)), oSun))'}, s = .70 * turned * oShade((oM * vec4(vOwn, 1.)).xyz), under = .80 * smoothstep(.40, .05, sqrt(oR)) * smoothstep(.30, .10, abs(vOwn.y - oAt.y));
    gl_FragColor.rgb *= mix(vec3(1.), vec3(.46, .48, .56), max(s, under)); } }      // darker and a little cooler, so grass stays green and wood brown
`;
export function shaded(m, leaf = false, near = false) {
  if (m.userData.shaded) return m; m.userData.shaded = true; const was = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') ? m.onBeforeCompile : null, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
  m.onBeforeCompile = (s, r) => { if (was) was.call(m, s, r); Object.assign(s.uniforms, OWN);
    s.vertexShader = 'varying vec3 vOwn;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 oP = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\noP = instanceMatrix * oP;\n#endif\nvOwn = (modelMatrix * oP).xyz; }');
    s.fragmentShader = HEAD + (near ? DUST : '') + s.fragmentShader.replace('#include <colorspace_fragment>', '#include <colorspace_fragment>' + (near ? NEAR : '') + FOOT(leaf)); };
  m.customProgramCacheKey = () => key + '|own' + (leaf ? 'leaf' : near ? 'near' : ''); return m;
}
