/* hall-floor.js · the floor of Stamp's hall for whoever walks on it: marble squares with their blue and gold inlay, and the blue runner up the middle
   ─────────────────────────────────────────────────────────────────
   As one picture it was 44 dots to a metre: enough for the films, which look from far off, and a blur under one's feet. Here the pattern is worked out for each dot of the screen, so an edge is an
   edge however near one comes, and it needs no larger file. Only the light on it is a picture (floor-light.webp, made by tools/blender/mountain/floorlight.py from the films' own floor).
     const F = await hallFloor({ light })      { mesh, shade(X), end() }      in the hall's own metres; X: shadows() of world-shadow.js, for whoever stands on it
   The numbers of the pattern are those of paint_floor() in tools/blender/mountain/room.py. */
import { THREE, HP } from './podium3d-kit.js?v=2';
import { picture } from './place-kit.js';
import { ROOM } from './stamp-hall.js';
const lin = h => { const c = new THREE.Color(h); return `vec3(${[c.r, c.g, c.b].map(v => v.toFixed(4)).join(', ')})`; };
const FRAG = `uniform sampler2D map; uniform vec3 eye; varying vec3 vP;
float on(float d, float w){ return clamp(.5 - d / w, 0., 1.); }   /* 1 where d is below nought, its edge one dot of the screen wide */
float hash(vec2 p){ vec3 a_ = fract(vec3(p.xyx) * .1031 + .29); a_ += dot(a_, a_.yzx + 33.33); return fract((a_.x + a_.y) * a_.z); } /* never the one with a sine: phones round it differently (tests/check-v2-noise.js) */
void main(){
  vec2 p = vP.xz; vec2 g = abs(dFdx(p)) + abs(dFdy(p)); float w = max(max(g.x, g.y), 1e-4) * .9, near = 1. - smoothstep(.004, .02, w);
  float z = p.y, r = z + 15.; vec2 q = vec2(p.x + 11., r), c = floor(q / 2.75), u = abs(q - (c + .5) * 2.75); float d = u.x + u.y, e = max(u.x, u.y), odd = mod(c.x + c.y, 2.);
  /* the stone: each square a little its own */
  vec3 col = mix(${lin('#ece0c8')}, ${lin('#cdb489')}, odd) * (.955 + .09 * hash(c)); vec3 gold = ${lin('#d49a2c')}, blue = ${lin('#3572b0')}; float shine = 0.;
  float k = on(1.355 - e, w); col = mix(col, ${lin('#a88a55')}, k * .8);
  k = on(abs(d - 1.32) - .030, w) * odd; col = mix(col, gold, k); shine = k;
  k = on(d - .62, w); col = mix(col, gold, k); shine = max(shine, k); k = on(d - .53, w); col = mix(col, blue, k); shine -= k * .6; k = on(abs(d - .40) - .012, w) * near; col = mix(col, ${lin('#8fc0ec')}, k); k = on(d - .24, w); col = mix(col, ${lin('#f0c860')}, k); shine = max(shine, k); k = on(d - .11, w); col = mix(col, ${lin('#fff3cf')}, k * .8);
  { float s = abs(abs(p.x) - 9.1); k = on(s - .30, w); col = mix(col, blue, k); k = on(abs(s - .30) - .022, w) + on(s - .09, w); k = min(k, 1.); col = mix(col, gold, k); shine = max(shine, k); }
  /* the runner: woven, with a border of gold */
  float rug = on(abs(p.x) - 1.72, w) * on(1.78 - z, w);
  if (rug > 0.) { float a = abs(p.x), m = mod(z, 1.6) - .8, f = a * 1.1 + abs(m); vec3 R = ${lin('#2a63ab')}, Y = ${lin('#e6b544')};
    R = mix(R, ${lin('#1f4f93')}, on(1.36 - a, w)); k = on(abs(a - 1.52) - .08, w) + on(abs(z - 1.92) - .05, w); R = mix(R, Y, min(k, 1.)); k = on(abs(a - 1.385) - .012, w); R = mix(R, Y, k);
    k = on(abs(f - .25) - .035, w); R = mix(R, Y, k); k = on(f - .10, w); R = mix(R, Y, k); { float b = abs(a - .95) * 1.3 + abs(mod(z, .8) - .4); k = on(b - .11, w); R = mix(R, ${lin('#9ccbf2')}, k); }
    /* its threads, only as near as one can see them */ float th = sin(p.x * 210.) * sin(p.y * 150.); R *= 1. + .10 * th * (1. - smoothstep(.0015, .006, w)); R *= .97 + .03 * sin(p.y * 38. + sin(p.x * 3.) * .6);
    col = mix(col, R, rug); shine *= 1. - rug; }
  float L = texture2D(map, vec2(p.x / 22. + .5, 1. - r / 35.)).r; L = L * L * 1.25; L = mix(L, .50 + (L - .50) * .42, smoothstep(.5, .7, L)); vec3 light = mix(vec3(.99, .99, 1.02), vec3(1.05, 1., .90), smoothstep(.5, .8, L)) * L * 1.42;
  col *= light; vec3 v = normalize(eye - vP);
#ifdef FINE
  /* polished: the round window with its light stands in it, far off more than right before one's feet; its gold shines a little */
  { float n = clamp(v.y, .0, 1.), fr = .03 + .50 * pow(1. - n, 4.); vec3 ray = vec3(-v.x, v.y, -v.z); float s = (z + 15.) / max(-ray.z, .02); vec2 h = vec2(p.x + ray.x * s, ray.y * s); float o = length(h - vec2(0., 7.5)) , soft = .5 + .06 * s; vec3 win = mix(vec3(.62, .86, 1.), vec3(1., .97, .82), smoothstep(2.6, 0., o)) * (1. - smoothstep(4.3 - soft, 4.3 + soft, o)); vec3 room = mix(vec3(.72, .60, .42), vec3(.98, .92, .80), smoothstep(0., 7., h.y)); vec3 m = ray.z < 0. ? mix(room, win * 1.25, 1. - smoothstep(4.3 - soft, 4.3 + soft, o)) : room; col = mix(col, m, fr * (1. - .93 * rug) * .52); col += gold * shine * .22 * pow(max(0., 1. - n), 1.5); }
#endif
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`;
export async function hallFloor({ light } = {}) {
  const map = await picture('mountain/floor-light.webp', { colorSpace: THREE.NoColorSpace }), len = ROOM.front - ROOM.back, g = new THREE.PlaneGeometry(22, len).rotateX(-HP);
  const m = new THREE.ShaderMaterial({ defines: light ? {} : { FINE: 1 }, uniforms: { map: { value: map }, eye: { value: new THREE.Vector3() } }, vertexShader: 'varying vec3 vP; void main(){ vP = position; vP.z += ' + ((ROOM.front + ROOM.back) / 2).toFixed(3) + '; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: FRAG });
  const mesh = new THREE.Mesh(g, m); mesh.position.set(0, 0, (ROOM.front + ROOM.back) / 2); mesh.name = 'hall-floor'; const v = new THREE.Vector3(), M = new THREE.Matrix4();
  mesh.onBeforeRender = (gl, S, cam) => { v.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(M.copy(mesh.matrixWorld).invert()); v.z += mesh.position.z; m.uniforms.eye.value.copy(v); m.uniformsNeedUpdate = true; };
  return { mesh, shade(X) { X.wear(m, 'vP'); m.needsUpdate = true; }, end() { map.dispose(); m.dispose(); g.dispose(); } };
}
