/* crowd3d.js · everybody else in a full village
   The owner, 28 Dec 2026: "it'd be nice if it was able to fit at least, the whole 100 people". Sixteen are heard live and stand there in full, on a weak device ten: more would be too much for
   the line and for a phone. Until now nobody saw the rest, only their number. Here they are, as small pictures that turn with them and walk: one drawing for all of them together.
   Nothing more goes over the wire: where everybody is, roughly, is told anyway (world/f, square-net.js). Whoever comes near becomes a whole person, and this one steps out.
     const C = await crowd({ onto, height(x, z), clear(x, z), light, calm })      C.group into the scene
     C.set([{ id, a, x, z }])      who is here and not live just now        C.step(dt, { cam, eye, me: [x, z], day })      once a picture        C.where(id)  [x, z]      C.end()
   The pictures: tools/crowd-pictures.mjs. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
export const SHEET = { WHO: ['dolphin', 'wombat', 'turtle', 'cockatoo', 'koala', 'platypus', 'kookaburra', 'magpie', 'kangaroo', 'wallaby'], SIDES: 5, STEPS: 3, COLS: 13, ROWS: 12, CELL: [2.4, 2.4] };
const MOST = 100, PACE = 2.1, TAU = Math.PI * 2, turn = a => a - Math.round(a / TAU) * TAU;
export async function crowd(o) {
  const { WHO, SIDES, STEPS, COLS, ROWS, CELL } = SHEET, T = await new THREE.TextureLoader().loadAsync('assets/square/crowd' + (o.light ? '-light' : '') + '.webp?v=1'); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = o.light ? 1 : 4; T.generateMipmaps = true; T.minFilter = THREE.LinearMipmapLinearFilter; T.flipY = false;
  const at = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4), how = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 2), 2); at.setUsage(THREE.DynamicDrawUsage); how.setUsage(THREE.DynamicDrawUsage);
  const quad = flat => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(flat ? [-.6, 0, -.52, .6, 0, -.52, .6, 0, .52, -.6, 0, .52] : [-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex(flat ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]); g.setAttribute('aAt', at); g.setAttribute('aHow', how); g.instanceCount = 0; return g; };
  const uDay = { value: 1 }, uEye = { value: new THREE.Vector3() }, body = new THREE.ShaderMaterial({ transparent: true, uniforms: { uMap: { value: T }, uDay, uEye },
    vertexShader: 'attribute vec4 aAt; attribute vec2 aHow; uniform vec3 uEye; varying vec2 vU; varying float vIn; void main(){ vec3 foot = aAt.xyz, b = onBall(foot).xyz, up = normalize(onBall(foot + vec3(0., 1., 0.)).xyz - b), side = normalize(cross(up, uEye - b));\n'
      + 'vec3 p = b + side * position.x * ' + CELL[0].toFixed(2) + ' + up * (position.y * ' + CELL[1].toFixed(2) + ' - .17); float c = aHow.x, flip = aHow.y; vec2 k = vec2(mod(c, ' + COLS + '.), floor(c / ' + COLS + '.)); float x = position.x * flip + .5; vU = (k + vec2(x, 1. - position.y)) / vec2(' + COLS + '., ' + ROWS + '.); vIn = aAt.w; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
    fragmentShader: 'uniform sampler2D uMap; uniform float uDay; varying vec2 vU; varying float vIn; void main(){ vec4 t = texture2D(uMap, vU); float a = smoothstep(.12, .75, t.a) * vIn; if (a < .06) discard; vec3 c = t.rgb * mix(vec3(.42, .44, .74), vec3(1.), uDay); gl_FragColor = vec4(c, a);\n#include <colorspace_fragment>\n}' }),
    dab = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: {}, vertexShader: 'attribute vec4 aAt; varying vec2 v; varying float vIn; void main(){ v = position.xz / vec2(.6, .52); vIn = aAt.w; gl_Position = projectionMatrix * viewMatrix * onBall(aAt.xyz + position + vec3(0., .035, 0.)); }', fragmentShader: 'varying vec2 v; varying float vIn; void main(){ float d = length(v); gl_FragColor = vec4(.16, .13, .16, .42 * vIn * (1. - smoothstep(.1, 1., d))); }' });
  const group = new THREE.Group(), under = new THREE.Mesh(quad(true), dab), all = new THREE.Mesh(quad(false), body); under.renderOrder = 1; all.renderOrder = 2; group.add(under, all); for (const m of group.children) { m.frustumCulled = false; o.onto(m.material); }
  const P = new Map(); let L = [];
  return { group, get size() { return P.size; }, where(id) { const p = P.get(id); return p && p.want ? [p.x, p.z] : null; },
    set(list) { const now = new Set(); for (const e of list) { const a = WHO.indexOf(e.a); if (a < 0 || now.size >= MOST) continue; now.add(e.id); let p = P.get(e.id); if (!p) P.set(e.id, p = { x: e.x, z: e.z, q: (e.id.length * 2.4 + parseInt(e.id.replace(/\D/g, '') || '0', 10) * 1.7) % TAU, in: 0, far: 0, d: 0 }); p.a = a; p.want = true; p.to = [e.x, e.z]; if (Math.hypot(p.x - e.x, p.z - e.z) > 45) { p.x = e.x; p.z = e.z; p.in = 0; } }
      for (const [id, p] of P) if (!now.has(id)) p.want = false; L = [...P.values()]; },
    step(dt, k) {
      const clear_ = Math.max(1.6, k.me ? Math.hypot(k.me[0] - k.eye[0], k.me[1] - k.eye[2]) + .2 : 0) /* nobody of them between the eye and me: I would not see where I walk */; uDay.value = k.day; k.cam.getWorldPosition(uEye.value); let n = 0;
      for (const [id, p] of P) { const dx = p.to[0] - p.x, dz = p.to[1] - p.z, d = Math.hypot(dx, dz), v = d > .05 ? Math.min(d / Math.max(dt, .001), Math.max(PACE, d / 9)) : 0; if (v) { p.x += dx / d * v * dt; p.z += dz / d * v * dt; p.far += v * dt; p.q += turn(Math.atan2(dx, dz) - p.q) * (1 - Math.exp(-dt * 7)); } p.going = d > .12;
        /* never in a wall: whoever's way leads through one is not to be seen on that stretch */ if (!(p.t > 0)) { p.t = .25; p.ok = o.clear(p.x, p.z); p.y = o.height(p.x, p.z); } p.t -= dt; if (p.going) p.y += (o.height(p.x, p.z) - p.y) * (1 - Math.exp(-dt * 12));
        const near = Math.hypot(p.x - k.eye[0], p.z - k.eye[2]), to = p.want && p.ok && near > clear_ ? 1 : 0; p.in += Math.sign(to - p.in) * Math.min(Math.abs(to - p.in), dt / (o.calm ? .01 : .35)); p.d = near; if (!p.want && p.in <= 0) P.delete(id); }
      if (L.length !== P.size) L = [...P.values()]; L.sort((a, b) => b.d - a.d);
      for (const p of L) { if (p.in <= 0) continue; const see = Math.atan2(k.eye[0] - p.x, k.eye[2] - p.z), a = turn(see - p.q), side = Math.min(SIDES - 1, Math.round(Math.abs(a) / (Math.PI / 4))), beat = Math.floor(p.far / .42) % 4, s = p.going ? [1, 0, 2, 0][beat] : 0;
        at.setXYZW(n, p.x, p.y + (p.going && !o.calm && s === 0 ? .03 : 0), p.z, p.in); how.setXY(n, p.a * SIDES * STEPS + s * SIDES + side, a < 0 ? -1 : 1); n++; }
      all.geometry.instanceCount = under.geometry.instanceCount = n; group.visible = n > 0; at.needsUpdate = how.needsUpdate = true;
    }, end() { group.removeFromParent(); for (const m of group.children) { m.geometry.dispose(); m.material.dispose(); } T.dispose(); } };
}
