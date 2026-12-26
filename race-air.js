/* race-air.js: the air over a track, so that far looks far.
   The owner, 26 Dec 2026: "introduce blur, fog, and shadows to create depth. goes for all maps and scenes".
     airOf(scene, { from, thin, mist, low, cloud, near })   the air of one scene, set anew before each of its pictures
        from   metres from the lens at which the haze begins: up to there everything keeps its full colour
        thin   how clear the day is: 1 as in the open country, 2 twice as clear
        mist   how thick the mist lies in the valleys, 0 to 0.4;  low: the height at which it is thickest
        cloud  how dark the shadows of the clouds are that drift over the land, 0 to 1;  near: none closer to the lens than this
     airy(material)   lets a material of the land take part. Cars, names, signs and lamps don't: they stay as clear as ever.
   Warm colours go first with the distance, as they do outside, and everything ends in the colour of the sky at the horizon.
   It is worked out point by point on the chip, a few sums each, and nothing is downloaded. */
import { THREE } from './podium3d-kit.js?v=2';
const A = { value: new THREE.Vector4() }, B = { value: new THREE.Vector4() }, C = THREE.ShaderChunk;
/* a material that knows nothing of it gets noughts here, and then its fog is the plain one, as before */
if (!C.fog_pars_fragment.includes('uAirA')) {
  C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vAir;');
  C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z; vAir = cameraPosition + mvPosition.xyz * mat3(viewMatrix);');
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vAir; uniform vec4 uAirA, uAirB;');   // A: from, thin, mist, low. B: cloud, near, time
  C.fog_fragment = `#ifdef USE_FOG
  if (uAirA.y > 0.0) {
    float far_ = length(vAir - cameraPosition);
    if (uAirB.x > 0.0) { vec2 p = vAir.xz * 0.034 + vec2(uAirB.z * 0.17, uAirB.z * 0.06); float c = sin(p.x + 1.4 * sin(p.y * 0.8 + 1.0)) + sin(p.y * 1.15 + 1.5 * sin(p.x * 0.55)) + 0.5 * sin(p.x * 2.1 - p.y * 1.7);
      gl_FragColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.70, 0.80), uAirB.x * smoothstep(0.15, 0.95, c) * smoothstep(uAirB.y, uAirB.y * 2.2, far_)); }
    float d = max(0.0, far_ - uAirA.x) * 0.0009 / uAirA.y; vec3 stay = 0.13 + 0.87 * exp(-pow(d, 1.25) * vec3(1.42, 1.04, 0.78));   // the last ranges stay a faint outline before the sky
   
    float mist = uAirA.z * exp(-max(0.0, vAir.y - uAirA.w) / 13.0) * smoothstep(uAirA.x, uAirA.x + 420.0, far_);
    gl_FragColor.rgb = mix(fogColor, gl_FragColor.rgb, stay * (1.0 - mist) * (1.0 - smoothstep(fogNear, fogFar, vFogDepth)));
  } else gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth));
#endif`;
}
export function airy(m) {
  if (m.userData.airy) return m; const own = q => Object.prototype.hasOwnProperty.call(m, q), old = own('onBeforeCompile') ? m.onBeforeCompile : null, name = own('customProgramCacheKey') ? m.customProgramCacheKey() : ''; m.userData.airy = true;
  m.onBeforeCompile = s => { if (old) old(s); s.uniforms.uAirA = A; s.uniforms.uAirB = B; }; m.customProgramCacheKey = () => 'air' + name; return m;
}
export const clock = { now: () => performance.now() / 1000 };
/* each place its own: a dusty plain, a clear coast, a misty valley in spring. Night has no clouds, its mist glows */
export const AIR = { circuit: { thin: 1.25, mist: 0.16, cloud: 0.62 }, mountain: { thin: 1.15, mist: 0.3, cloud: 0.6 }, outback: { thin: 1.2, mist: 0.12, cloud: 0.5 }, beach: { thin: 1.5, mist: 0.08, cloud: 0.45 }, harvest: { thin: 1.15, mist: 0.2, cloud: 0.62 }, city: { thin: 1.1, mist: 0.3, cloud: 0 }, blossom: { thin: 1.05, mist: 0.32, cloud: 0.5 } };
export function airOf(scene, o) { if (!o) { scene.userData.air = null; scene.onBeforeRender = scene.onAfterRender = () => {}; return; }
  scene.userData.air = o;
  scene.onBeforeRender = () => { const a = scene.userData.air; A.value.set(a.from, a.thin, a.mist || 0, a.low || 0); B.value.set(a.cloud || 0, a.near || 1, clock.now() % 3600, 0); };
  scene.onAfterRender = () => { A.value.set(0, 0, 0, 0); B.value.set(0, 0, 0, 0); };
}
