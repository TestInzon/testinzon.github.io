/* 13 Pages: a coat of short fur for the furry ones of the ten 3D characters.
   The skin is drawn a few more times, each time a little further out, with only the tips of the hairs left. Nothing extra is fetched.
   Looks only: it knows a character's shape, what it wears and how quickly the pictures follow each other, nothing about the game.
   Used by characters3d.js; the light models (slow phones, races) go without. */
import * as THREE from './vendor/three-0.160.0.module.min.js';

/* how long the hair is, in the characters' own size (about 2 tall). The others have feathers or bare skin */
export const HAIR = { wommy: .025, koda: .029, paddy: .021, wally: .012, roo: .011, quokka: .010, possum: .015, bilby: .010, numbat: .010, quoll: .010, glider: .012 };
const MOST = 12, SCALE = 150;
const coats = new Set();
let fine = true; // edges as soft as the rest, where the picture is drawn with several dots for each one
/* A device that can't keep up gets fewer layers, then none, and the last ones grow shorter until they are gone. Whether it keeps up is found out in one place for
   all 3D (TPGL.eased in app-common.js, v2.639.0). Until then the coats judged it themselves by the time between two pictures: a scene that draws
   30 a second on purpose always looked slow, the coats went away for a moment, nothing got quicker, and from then on they stayed for good, on slow devices too. */
const eased = () => { const T = globalThis.TPGL; return T && T.eased ? T.eased() : 0; };
let gone = eased() >= 4 ? 1 : 0, goneAt = 0;   // 1: no fur
const layers = () => {
  const e = eased(), now = performance.now(), dt = Math.min(.1, (now - goneAt) / 1000); if (dt > .004) { goneAt = now; gone = e >= 4 ? Math.min(1, gone + dt * .8) : Math.max(0, gone - dt * .8); }
  if (gone >= 1) return 0; let n = 0; for (const c of coats) if (c.C.root.parent) n++; const l = n <= 2 ? 12 : n <= 5 ? 8 : 5; return e ? Math.max(3, l - Math.min(2, e) * 3) : l;
};

/* points on what a character wears, where they are while it stands at rest; things in the hands don't count */
function points(C, list) {
  const out = [], v = new THREE.Vector3(), w = new THREE.Vector3(), u = new THREE.Vector3(), m = new THREE.Matrix4(), one = new THREE.Vector3();
  const add = (geo, M) => {
    const P = geo.attributes.position, I = geo.index, n = I ? I.count : P.count, at = (i, t) => t.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(M);
    for (let i = 0; i + 2 < n; i += 3) {
      at(i, v); at(i + 1, w); at(i + 2, u); const k = Math.min(9, Math.ceil(Math.max(v.distanceTo(w), w.distanceTo(u), u.distanceTo(v)) / .05));
      for (let a = 0; a <= k; a++) for (let b = 0; a + b <= k; b++) { one.set(0, 0, 0).addScaledVector(v, a / k).addScaledVector(w, b / k).addScaledVector(u, 1 - (a + b) / k); out.push(one.x, one.y, one.z); }
    }
  };
  for (const root of list) {
    if (!root || !root.visible || !root.parent) continue; for (const k of root.children) if (k.isSkinnedMesh) add(k.geometry, m.makeScale(2.2, 2.2, 2.2).clone());      // cloth from My house that follows the skin (v2.409.0)
    const M = new THREE.Matrix4(); let b = root;
    for (; b && !b.isBone; b = b.parent) { b.updateMatrix(); M.premultiply(b.matrix); }
    if (!b || /^(hand|fore|arm|fingers|index|thumb|leg|foot|tail)/.test(b.name)) continue;
    w.set(0, 0, 0); for (let n = b; n && n.isBone; n = n.parent) w.add(n.userData.rest); M.premultiply(m.makeTranslation(w.x, w.y, w.z));
    (function walk(o, M) { if (!o.visible) return; if (o.isMesh && !o.isSkinnedMesh && o.geometry.attributes.position) add(o.geometry, M); for (const c of o.children) { c.updateMatrix(); walk(c, M.clone().multiply(c.matrix)); } })(root, M);
  }
  return out;
}

/* what was fitted before, by the body's shape: then by where the things on it are */
const FITS = new WeakMap(), mark = (h, l) => { for (let i = 0; i < l.length; i++) h = Math.imul(h ^ Math.round(l[i] * 8192), 16777619); return h >>> 0; };

export class Coat {
  constructor(C) {
    this.C = C; this.on = []; this.cloth = []; this.stale = true;
    const src = C.mesh.geometry, g = this.geo = new THREE.InstancedBufferGeometry(), n = src.attributes.position.count;
    for (const k in src.attributes) g.setAttribute(k, src.attributes[k]);
    g.boundingSphere = src.boundingSphere; g.setAttribute('ly', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: MOST }, (_, i) => i + 1)), 1));
    g.setAttribute('hair', this.hair = new THREE.BufferAttribute(new Uint8Array(n), 1, true));
    const base = C.material, u = base.userData.u, m = this.material = new THREE.MeshStandardMaterial({ map: base.map, roughness: .85 });
    this.u = { uFL: { value: HAIR[C.id] / 2.2 }, uFS: { value: SCALE }, uFN: { value: 8 }, uWind: { value: this.wind = new THREE.Vector4(0, 0, 0, 0) }, uGust: this.gust = { value: 0 } };      // wind in the fur (ride3d.js): where it blows to, and how hard. Two sums for each point, no layer more
    m.onBeforeCompile = s => {
      base.onBeforeCompile(s); Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ly, hair; varying float vLy, vHair; uniform float uFL, uFN; uniform vec4 uWind; uniform float uGust;')
        .replace('vRest = position * 2.2;', `vRest = position * 2.2; vLy = ly / uFN; vHair = hair; { vec3 n0 = normalize(normal), dn = vec3(0., -1., 0.); dn -= n0 * dot(dn, n0); float k = hair * uFL;
          transformed += n0 * k * vLy * (1. - .35 * vLy) + dn * k * vLy * vLy * .95 * (1. - .7 * abs(uWind.w));
          if (uWind.w > .01) { vec3 wd = uWind.xyz - n0 * dot(uWind.xyz, n0); transformed += (wd * (1.15 + .55 * sin(dot(position, vec3(9., 23., 7.)) + uGust)) - n0 * .30) * k * vLy * vLy * uWind.w; } }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
          varying float vLy, vHair; uniform float uFS;
          float h31(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }`)
        .replace('#include <map_fragment>', `
          vec3 cp = vRest * uFS * vec3(1., .40, 1.); float wide = length(fwidth(cp)); /* asked before any if or discard, see gDot in characters3d.js */
          float keep = vHair;
          if (vMask.r > .5 && vRest.z > uFaceZ) { /* none over the eyes and the mouth, short around them */
            keep *= smoothstep(1.10, 1.32, length((vec2(abs(vRest.x), vRest.y) - uEye.xy) / uEye.zw));
            { vec4 B = vRest.x < 0. ? uBrowR : uBrowL; if (B.w > .0005) keep *= mix(.30, 1., smoothstep(1., 1.5, length((vec2(abs(vRest.x), vRest.y) - uBrow.xy - vec2(0., B.x)) / vec2(uBrow.z * 1.1, .055)))); }
            if (uHasMouth > .5) { float my = uMouth.x + uMouth.z * .5 - uMouthB.y * .5; vec2 mr = vec2(uMouth.y * 1.06 + .010, abs(uMouth.z) * .6 + uMouthB.y * .62 + .022); my -= uTeeth.z * uTeeth.y * .4; mr.y += uTeeth.z * uTeeth.y * .55; keep *= smoothstep(1., 1.28, length(vec2(vRest.x, vRest.y - my) / mr));
              if (uMouthB.w > .01) keep *= smoothstep(1.15, 1.45, length((vec2(vRest.x, vRest.y - uMouth.x) - vec2(0., uMouthC.z)) / (uMouthC.xy * uMouthB.w))); }
          }
          if (keep < .12) discard;
          vec3 ci = floor(cp), cf = fract(cp) - .5; float rnd = h31(ci), rr = length(cf + (vec3(rnd, fract(rnd * 7.3), fract(rnd * 13.7)) - .5) * .5);
          float edge = .72 * (1. - vLy / ((.45 + .6 * rnd) * keep)) - rr;
          #ifdef ALPHA_TO_COVERAGE
            float soft = clamp(edge / max(.02, wide * .55) + .5, 0., 1.); if (soft < .04) discard;
          #else
            if (edge < 0.) discard;
          #endif
          #include <map_fragment>
          #ifdef ALPHA_TO_COVERAGE
            diffuseColor.a = soft;
          #endif
          float tipK = mix(.86, 1.14, vLy) * (.94 + .12 * rnd);`)
        .replace('#include <opaque_fragment>', 'outgoingLight *= tipK;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'tp-coat-5'; m.alphaToCoverage = fine; if (fine) m.defines.ALPHA_TO_COVERAGE = '';
    const k = this.mesh = new THREE.SkinnedMesh(g, m); k.name = C.id + '-coat'; k.userData.coat = this; k.bind(C.skeleton, new THREE.Matrix4()); k.frustumCulled = C.mesh.frustumCulled; k.boundingSphere = C.mesh.boundingSphere; k.receiveShadow = C.mesh.receiveShadow; k.raycast = () => {};
    /* as many layers as the crowd and the device allow; none where a hair would be thinner than a dot of the screen */
    const at = new THREE.Vector3(), size = new THREE.Vector2();
    k.onBeforeRender = (R, S, cam) => {
      const q = R.getContextAttributes(), f = R.getRenderTarget() ? R.getRenderTarget().samples > 0 : !!q.antialias; if (f !== m.alphaToCoverage) { fine = m.alphaToCoverage = f; if (f) m.defines.ALPHA_TO_COVERAGE = ''; else delete m.defines.ALPHA_TO_COVERAGE; m.needsUpdate = true; }
      let n = layers(); R.getDrawingBufferSize(size); const T = R.getRenderTarget(), h = T ? T.height : size.y, d = at.setFromMatrixPosition(C.root.matrixWorld).distanceTo(cam.position), px = h * cam.projectionMatrix.elements[5] * .5 / (cam.isPerspectiveCamera ? Math.max(.1, d) : 1) * C.root.matrixWorld.getMaxScaleOnAxis() / SCALE;
      if (px < .9) n = 0; else if (px < 1.4) n = Math.min(n, 5); this.u.uFN.value = Math.max(1, n); this.u.uFL.value = HAIR[C.id] / 2.2 * Math.min(1, .12 + n * .075) * (1 - gone); // fewer layers, shorter hair: no gaps between them
      g.instanceCount = n;
    };
    C.root.add(k); coats.add(this);
  }
  /* flat where something lies on it: hats, bands, scarves, clothes. Worked out once, when what is worn has changed, and kept: the same animal in the
     same things comes back with every scene (v2.639.0: five coats in one picture held Impostor's page for a fifth of a second) */
  /* easy: true, for whoever comes into a place that is being walked in (v2.771.0): a few milliseconds of it with each picture, and the fur is seen once it is
     fitted; in one go it stopped a slow phone for a third of a second */
  fit() {
    if (this.stale !== 'half') this.work = this.fitting(); const t0 = performance.now(); let r = this.work.next(); while (!r.done && !(this.easy && performance.now() - t0 > 3)) r = this.work.next(); this.stale = r.done ? false : 'half'; if (r.done) this.work = null;
  }
  *fitting() {
    if (this.easy && !this.fitted) this.mesh.visible = false; const C = this.C, g = C.mesh.geometry, P = g.attributes.position, K = g.attributes.cmask, H = this.hair, n = P.count, cell = .12, near = .035, far = .11, S = 4096;
    const pts = points(C, [C.own, ...C.acc, ...this.on]); yield; let q = mark(2166136261, pts); for (const c of this.cloth) for (let i = 0; i < n; i++) q = Math.imul(q ^ (c[i] ? i + 1 : 0), 16777619);
    let kept = FITS.get(g); if (!kept) FITS.set(g, kept = new Map()); const key = q + '|' + pts.length + '|' + this.cloth.length; let F = kept.get(key);
    if (!F) {
      yield; const box = new Map(), by = new Set(), at = (x, y, z) => ((x + 64) * S + y + 64) * S + z + 64;
      for (let i = 0; i < pts.length; i += 3) { const k = at(Math.floor(pts[i] / cell), Math.floor(pts[i + 1] / cell), Math.floor(pts[i + 2] / cell)); let b = box.get(k); if (!b) box.set(k, b = []); b.push(i); }
      for (const k of box.keys()) for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) by.add(k + (x * S + y) * S + z);      // every room something reaches into: most of the body is in none
      yield; const A = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        if (i % 64 === 63) yield;
        let h = K.getZ(i); if (!(h > 0) || this.cloth.some(c => c[i])) continue;
        const x = P.getX(i) * 2.2, y = P.getY(i) * 2.2, z = P.getZ(i) * 2.2, k0 = at(Math.floor(x / cell), Math.floor(y / cell), Math.floor(z / cell));
        if (by.has(k0)) {
          let best = far * far;
          for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const l = box.get(k0 + (p * S + q) * S + r); if (l) for (const j of l) { const dx = pts[j] - x, dy = pts[j + 1] - y, dz = pts[j + 2] - z, s = dx * dx + dy * dy + dz * dz; if (s < best) best = s; } }
          h *= Math.min(1, Math.max(0, (Math.sqrt(best) - near) / (far - near)));
        }
        A[i] = Math.round(h * 255);
      }
      const I = g.index.array, J = []; for (let i = 0; i < I.length; i += 3) if (A[I[i]] > 30 || A[I[i + 1]] > 30 || A[I[i + 2]] > 30) J.push(I[i], I[i + 1], I[i + 2]);
      if (kept.size > 11) kept.delete(kept.keys().next().value); kept.set(key, F = { A, J: n > 65535 ? new Uint32Array(J) : new Uint16Array(J) });
    }
    H.array.set(F.A); H.needsUpdate = true; this.geo.setIndex(new THREE.BufferAttribute(F.J, 1)); this.mesh.visible = F.J.length > 0; this.fitted = true;
  }
  dispose() { coats.delete(this); this.geo.dispose(); this.material.dispose(); }
}
