/* world-shadow.js — v2.723.0 · a shadow for everybody and everything that moves in the world (the owner, 28 Dec 2026: "Will there be shadows")
   The houses' and trees' shadows are painted into the ground. Whoever walks there had a faint spot and nothing else, so they seemed to stand on glass.
   One picture of the ground from above goes along with me: into it everybody nearby is pressed flat, away from whatever lights them just now, and the
   ground looks itself up in it once. So a shadow lies on slopes, steps, bridges and the foot of a wall like paint, nothing can float, and ten people
   cost one small picture, not ten lamps.
     by day      away from the sun, as the painted ones lie, and none where a house or a tree already keeps the sun away
     by night    fainter, away from the moon; near a lamp the lamp decides
     always      a soft dark spot where the feet are; it shrinks and fades in a jump, while the shadow slides away from the feet
     Low         two flat pictures on the ground instead: that spot, and a long soft one away from the light (dab)
     const X = shadows({ gl, map, parts(), lamps, sun, moon, back(v), lay(x, z, q) })        map: walkmap(); back, lay: planet3d.js, left out on flat ground
     X.wear(material, at, wet)     wet: open water, where what lies on it is dark at its own height and not the bed's. The ground's own material learns to show them; at: its varying with the place in metres. Before its first picture
     X.add(root, o)           this moves: a character, a car, a boat. o.foot [wide, long] of the spot in metres, o.ground(x, z) what it stands over
     X.drop(root)             it left           X.has(root)
     X.draw(dt, { x, z, day, on, many })     once a frame, when everything stands where it will be drawn (matrices up to date)
     bare(S, has)   what moves in this scene and has no shadow: for the tests
     dab(p, k)   somebody of together3d.js who isn't in that picture: the flat ones, below */
import * as THREE from './vendor/three-0.160.0.module.min.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const HALF = 13;      // the picture is twice this wide
const REACH = 6.2;           // a lamp decides from here on
/* what the ground asks: sMap the people, sLie where sun (r) and moon (g) reach the bare ground and how high it is (b) */
export const ASK = `
uniform sampler2D sMap, sLie; uniform vec4 sBox, sAll; uniform vec3 sOn; uniform vec2 sLow;
vec3 shaded(vec3 p, float WET){ if (sOn.x < .5) return vec3(1.); vec2 q = (p.xz - sBox.xy) * sBox.z + .5, k = abs(q - .5); float e = max(k.x, k.y); if (e > .5) return vec3(1.);
  vec3 g = texture2D(sLie, (p.xz - sAll.xy) * sAll.zw).rgb; float h = p.y - (sLow.x + g.b * sLow.y), on = WET > .5 ? 1. : (1. - smoothstep(.30, .95, h)) * smoothstep(-1., -.5, h); on *= 1. - smoothstep(.44, .5, e); if (on < .01) return vec3(1.);
  float w = sBox.w; vec3 a = textureLod(sMap, q, 1.).rgb * .28; a += (textureLod(sMap, q + vec2(w, .4 * w), 1.4).rgb + textureLod(sMap, q + vec2(-.4 * w, w), 1.4).rgb + textureLod(sMap, q - vec2(w, .4 * w), 1.4).rgb + textureLod(sMap, q - vec2(-.4 * w, w), 1.4).rgb) * .18;
  float s = clamp(max(a.r * mix(g.g, g.r, sOn.y), a.b), 0., 1.) * on, f = clamp(a.g, 0., 1.) * on; return mix(vec3(1.), mix(vec3(.36, .37, .52), vec3(.38, .44, .58), sOn.y), s) * mix(vec3(1.), vec3(.34, .34, .42), f); }
`;
const FLAT = `uniform mat4 uFlat; uniform vec4 uL; uniform vec3 uG; uniform vec2 uUp; uniform vec3 uBox; varying float vH;
vec4 press(vec3 w){ vec3 q = (uFlat * vec4(w, 1.)).xyz, n = vec3(-uUp.x, 1., -uUp.y); float h = max(0., dot(n, q - uG)); vec3 d = uL.w > .5 ? q - uL.xyz : -uL.xyz; float t = h / max(-dot(n, d), .02); vec2 go = d.xz * t; float l = length(go); go *= min(1., 3.6 / max(l, .001)); vH = h; vec2 p = q.xz + go; return vec4((p - uBox.xy) / uBox.z, 0., 1.); }
`;
/* the flat ones, for weak devices and for whoever is too far off for the picture: a round spot under the feet that leans with the ground, smaller and
   fainter the higher somebody is above it, and a long soft one away from the sun or the moon. The long one is left out where the ground bends away under
   it (steps, an edge), where it would float, and where a house keeps the sun away.
     p.foot, p.turn, p.high: how wide and long it stands, how it is turned, how tall it is; people leave them out
     dab(p, k)     k: { map, put(obj, x, y, z, q, lean), off, day, sun, moon, tall(x, z) } */
const FOOT = [.58, .50], UP = V(0, 1, 0), nn = V(), lean = new THREE.Quaternion(), blot = f => { let t = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); f(x, (a, b, r, k, e) => { x.save(); x.translate(a, b); x.scale(1, e || 1); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(26,28,46,${k})`); g.addColorStop(.55, `rgba(26,28,46,${k * .72})`); g.addColorStop(1, 'rgba(26,28,46,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.restore(); }); return t = new THREE.CanvasTexture(c); }; };
const DOT = blot((x, b) => b(32, 64, 31, .62, 2)), LONG = blot((x, b) => { b(32, 78, 24, .40, 1.7); b(32, 40, 27, .42, 1.15); });
let DOTG = null, LONGG = null;
export function dab(p, k) {
  const s = p.spot, a = clamp(1 - Math.max(0, p.over || 0) / 1.3, 0, 1); s.visible = !k.off && p.w.root.visible; if (!s.visible) return;
  if (!s.userData.long) { DOTG = DOTG || new THREE.PlaneGeometry(1.2, 1.1).rotateX(-Math.PI / 2); LONGG = LONGG || new THREE.PlaneGeometry(1.15, 2.1).rotateX(-Math.PI / 2).translate(0, 0, -.95); s.geometry.dispose(); s.geometry = DOTG; s.material.map = DOT(); s.material.needsUpdate = true; const m = s.userData.long = new THREE.Mesh(LONGG, s.material.clone()); m.material.map = LONG(); m.renderOrder = 1; m.raycast = () => {}; s.parent.add(m); }
  const { map } = k, x = p.x + p.ax, z = p.z + p.az, y = map.height(x, z), g = map.slope ? map.slope(x, z) : [0, 0], gx = clamp(g[0], -.7, .7), gz = clamp(g[1], -.7, .7), L = s.userData.long;
  nn.set(-gx, 1, -gz).normalize(); lean.setFromUnitVectors(UP, nn); const f = p.foot || FOOT, t = p.turn || 0, big = .55 + .45 * a; if (t) lean.setFromUnitVectors(UP, nn.applyAxisAngle(UP, -t)); k.put(s, x, y + .035, z, t, lean); if (t) lean.setFromUnitVectors(UP, nn.set(-gx, 1, -gz).normalize()); s.scale.set(big * f[0] / FOOT[0], 1, big * f[1] / FOOT[1]); s.material.opacity = a * a; s.updateMatrixWorld(true);
  const n = k.day > .5 ? k.sun : k.moon, l = Math.hypot(n[0], n[2]), dx = -n[0] / l, dz = -n[2] / l, up = Math.max(0, p.over || 0) * l / n[1]; if (!(p.lookAgain-- > 0)) { p.lookAgain = 9; let ok = 1; for (const r of [.7, 1.3, 1.9]) if (Math.abs(map.height(x + dx * r, z + dz * r) - (y + (gx * dx + gz * dz) * r)) > .11) ok = 0; if (ok && k.tall) for (let r = .8; r < 15; r += .6) if (k.tall(x - dx * r, z - dz * r) > y + .8 + r * n[1] / l) { ok = 0; break; } p.casts = ok; }
  p.cast = (p.cast ?? p.casts) + (p.casts - (p.cast ?? p.casts)) * .12; const o = p.cast * (k.day > .5 ? step(.52, .95, k.day) : .75 * step(.48, .1, k.day)); L.visible = o > .02; if (L.visible) { k.put(L, x + dx * up, y + .03 + (gx * dx + gz * dz) * up, z + dz * up, 0, lean); L.quaternion.multiply(lean.setFromAxisAngle(UP, Math.atan2(-dx, -dz))); L.scale.set(Math.max(f[0], f[1]) / FOOT[0], 1, (p.high || 1.7) / 1.7); L.material.opacity = o; L.updateMatrixWorld(true); }
}
/* what moves in this scene and has no shadow: for the tests. Every body with bones counts, and whatever says userData.moves; userData.noShadow is the way out */
export const bare = (S, has) => { const L = []; S.traverse(m => { if (!m.isSkinnedMesh && !m.userData.moves || /-coat$/.test(m.name)) return; for (let n = m; n; n = n.parent) if (has(n) || n.userData.noShadow) return; L.push(m.name || m.uuid); }); return L; };
export function shadows(o) {
  const { gl, map } = o, w = map.w, all = new Map(), wide = w.nx * w.c, deep = w.nz * w.c, lo = w.lo, high = Math.max(1, w.hi - w.lo);
  const U = { sMap: { value: null }, sLie: { value: null }, sBox: { value: new THREE.Vector4(0, 0, 1 / (2 * HALF), .002) }, sAll: { value: new THREE.Vector4(w.x, w.z, 1 / wide, 1 / deep) }, sOn: { value: V() }, sLow: { value: new THREE.Vector2(lo, high) } };
  /* ── the people, pressed flat ── */
  const own = () => ({ uFlat: { value: new THREE.Matrix4() }, uL: { value: new THREE.Vector4() }, uG: { value: V() }, uUp: { value: new THREE.Vector2() }, uBox: { value: V(0, 0, HALF) }, uK: { value: new THREE.Vector4() } }), mix = { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
  const ink = 'uniform vec4 uK; varying float vH; void main(){ float f = 1. - .22 * smoothstep(.2, 2.2, vH); gl_FragColor = vec4(uK.x * f, 0., uK.y * f, 1.); }';
  const bones = new THREE.ShaderMaterial({ ...mix, uniforms: own(), vertexShader: '#include <common>\n#include <skinning_pars_vertex>\n' + FLAT + 'void main(){ vec4 s = bindMatrix * vec4(position, 1.), q = s;\n#ifdef USE_SKINNING\nq = (getBoneMatrix(skinIndex.x) * skinWeight.x + getBoneMatrix(skinIndex.y) * skinWeight.y + getBoneMatrix(skinIndex.z) * skinWeight.z + getBoneMatrix(skinIndex.w) * skinWeight.w) * s;\n#endif\ngl_Position = press(q.xyz); }', fragmentShader: ink });
  const stiff = new THREE.ShaderMaterial({ ...mix, uniforms: own(), vertexShader: FLAT + 'void main(){ vec4 q = vec4(position, 1.);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\ngl_Position = press((modelMatrix * q).xyz); }', fragmentShader: ink });
  const foot = new THREE.ShaderMaterial({ ...mix, uniforms: { uG: { value: V() }, uBox: { value: V(0, 0, HALF) }, uK: { value: new THREE.Vector4() } }, vertexShader: 'uniform vec3 uG, uBox; uniform vec4 uK; varying vec2 v; void main(){ v = position.xy; vec2 p = v * uK.xy; float c = cos(uK.z), s = sin(uK.z); p = vec2(p.x * c + p.y * s, p.y * c - p.x * s) + uG.xz; gl_Position = vec4((p - uBox.xy) / uBox.z, 0., 1.); }', fragmentShader: 'uniform vec4 uK; varying vec2 v; void main(){ float r = length(v); gl_FragColor = vec4(0., uK.w * pow(max(0., 1. - r * r), 1.5), 0., 1.); }' });
  const stage = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), disc = new THREE.PlaneGeometry(2, 2); stage.matrixWorldAutoUpdate = false; let pic = null, size = 0, turn = false;
  const M = new THREE.Matrix4(), q0 = new THREE.Quaternion(), one = V(1, 1, 1), v = V(), at = V();
  function twins(e) { // what of it is large enough to throw a shadow. Fur is only a finger's breadth more than the body under it
    for (const t of e.twins) stage.remove(t); e.twins = []; const walk = (n, top) => { if (!top && !n.visible || n.userData.noShadow) return; if (n.isMesh && !/-coat$/.test(n.name) && n.geometry.attributes.position && !(n.material && !Array.isArray(n.material) && (n.material.blending === THREE.AdditiveBlending || n.material.transparent && n.material.opacity < .5 || n.material.colorWrite === false))) {
      const g = n.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (n.isSkinnedMesh || g.boundingSphere.radius * n.matrixWorld.getMaxScaleOnAxis() > .05) { let t; if (n.isSkinnedMesh) { t = new THREE.SkinnedMesh(g, bones); t.bindMode = 'detached'; t.skeleton = n.skeleton; t.bindMatrix = n.bindMatrix; t.bindMatrixInverse = n.bindMatrixInverse; } else if (n.isInstancedMesh) { t = new THREE.InstancedMesh(g, stiff, 0); t.instanceMatrix = n.instanceMatrix; t.count = n.count; } else t = new THREE.Mesh(g, stiff);
        t.matrixAutoUpdate = t.matrixWorldAutoUpdate = false; t.matrixWorld = n.matrixWorld; t.frustumCulled = false; t.raycast = () => {}; t.updateMatrixWorld = () => {}; const u = t.material.uniforms, m = t.material; t.onBeforeRender = () => { u.uFlat.value.copy(e.flat); u.uL.value.copy(e.L); u.uG.value.copy(e.g); u.uUp.value.copy(e.up); u.uK.value.copy(e.ink); m.uniformsNeedUpdate = true; }; e.twins.push(t); stage.add(t); } } for (const c of n.children) walk(c, false); }; walk(e.root, true); e.fresh = 45 + all.size % 7;
  }
  /* what lights it: the sun, the moon or the nearest lamp. One at a time; when that changes the old shadow fades before the new one comes: never two suns */
  function lit(e, day, dt) {
    let want = 'sun', k = step(.52, .95, day), L = null; if (day < .52) { want = 'moon'; k = .74 * step(.48, .1, day); let d = REACH + (typeof e.by === 'number' ? .8 : 0); (o.lamps || []).forEach((l, i) => { const h = l[1] - e.g.y, r = Math.hypot(l[0] - e.g.x, l[2] - e.g.z) - (e.by === i ? .7 : 0); if (h > 1.5 && h < 5.5 && r < d) { d = r; want = i; L = l; } }); if (L) k = step(.48, .1, day) * (.50 + .45 * step(REACH, 1.2, d)); }
    if (e.by === undefined) { e.by = want; e.k = k; } if (e.by !== want) { e.k -= dt * 5; if (e.k <= .02) { e.k = 0; e.by = want; } } else e.k += (k - e.k) * (1 - Math.exp(-dt * 6));
    if (typeof e.by === 'number') { const l = o.lamps[e.by]; e.L.set(l[0], l[1], l[2], 1); e.ink.set(0, e.k, 0, 0); } else { const a = e.by === 'sun' ? o.sun : o.moon; v.set(...a).normalize(); e.L.set(v.x, v.y, v.z, 0); e.ink.set(e.k, 0, 0, 0); }
  }
  /* ── where the sun and the moon reach the ground at all: worked out once from the place itself, seen from each of them ── */
  let lie = null, had = -1; function bare() {
    const P = o.parts().filter(m => !/^water/.test(m.name)); if (P.length === had) return; had = P.length; const n = 512, nx = w.nx, nz = w.nz, H = new Uint16Array(nx * nz); for (let j = 0, i = 0; j < nz; j++) for (let a = 0; a < nx; a++, i++) H[i] = THREE.DataUtils.toHalfFloat(map.height(w.x + (a + .5) * w.c, w.z + (j + .5) * w.c));
    const tall = new THREE.DataTexture(H, nx, nz, THREE.RedFormat, THREE.HalfFloatType); tall.minFilter = tall.magFilter = THREE.LinearFilter; tall.needsUpdate = true; lie = lie || new THREE.WebGLRenderTarget(n, n, { depthBuffer: false }); U.sLie.value = lie.texture; const big = Math.min(2048, gl.capabilities.maxTextureSize), R = Math.hypot(wide, deep) / 2 + 2, see = [], pics = [], sc = new THREE.Scene(); sc.matrixWorldAutoUpdate = false;
    const m = new THREE.ShaderMaterial({ colorWrite: false, side: THREE.DoubleSide, vertexShader: 'void main(){ gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }' }), was = P.map(p => { const g = p.geometry, d = [g.drawRange.start, g.drawRange.count], t = new THREE.Mesh(g, m); g.setDrawRange(0, Infinity); t.matrixAutoUpdate = t.matrixWorldAutoUpdate = false; t.updateMatrixWorld = () => {}; t.matrixWorld = p.matrixWorld; t.frustumCulled = false; sc.add(t); return [g, d]; });
    for (const a of [o.sun, o.moon]) { const c = new THREE.OrthographicCamera(-R, R, R, -R, 1, 260), t = new THREE.WebGLRenderTarget(big, big, { depthTexture: new THREE.DepthTexture(big, big, THREE.UnsignedIntType), generateMipmaps: false }); c.position.set(w.x + wide / 2, lo, w.z + deep / 2).addScaledVector(v.set(...a).normalize(), 130); c.lookAt(w.x + wide / 2, lo, w.z + deep / 2); c.updateMatrixWorld(); gl.setRenderTarget(t); gl.clear(); gl.render(sc, c); see.push(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); pics.push(t); }
    for (const [g, d] of was) g.setDrawRange(...d);
    const f = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { h: { value: tall }, a: { value: pics[0].depthTexture }, b: { value: pics[1].depthTexture }, A: { value: see[0] }, B: { value: see[1] }, box: { value: new THREE.Vector4(w.x, w.z, wide, deep) }, low: U.sLow, px: { value: 1 / big } }, vertexShader: 'varying vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'varying vec2 v; uniform sampler2D h; uniform highp sampler2D a, b; uniform mat4 A, B; uniform vec4 box; uniform vec2 low; uniform float px; float free(highp sampler2D t, mat4 M, vec3 p){ vec3 q = (M * vec4(p, 1.)).xyz * .5 + .5; float s = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) s += step(q.z - .0011, texture2D(t, q.xy + vec2(float(x), float(y)) * px * 1.5).r); return s / 9.; } void main(){ float y = texture2D(h, v).r; vec3 p = vec3(box.x + v.x * box.z, y + .22, box.y + v.y * box.w); gl_FragColor = vec4(free(a, A, p), free(b, B, p), (y - low.x) / low.y, 1.); }' }), quad = new THREE.Mesh(disc, f); quad.frustumCulled = false; const s2 = new THREE.Scene(); s2.add(quad); gl.setRenderTarget(lie); gl.render(s2, eye);
    for (const t of pics) { t.depthTexture.dispose(); t.dispose(); } tall.dispose(); f.dispose(); m.dispose();
  }
  const X = {
    uniforms: U, all, HALF,
    wear(m, name, wet) { Object.assign(m.uniforms, U); if (!m.fragmentShader.includes('gl_FragColor')) throw new Error('nothing to shade'); m.fragmentShader = ASK + m.fragmentShader.replace('gl_FragColor', 'vec3 sh_ = shaded(' + name + ', ' + (wet ? '1.' : '0.') + '); col *= sh_; gl_FragColor' /* a name of its own: written in one step, our test browser left it out */); return m; },
    has: r => all.has(r), add(root, p = {}) { if (all.has(root)) return all.get(root); const e = { root, foot: p.foot || FOOT, ground: p.ground || map.height, twins: [], fresh: 0, flat: new THREE.Matrix4(), L: new THREE.Vector4(), g: V(), up: new THREE.Vector2(), ink: new THREE.Vector4(), pad: null, in: false }; const d = e.pad = new THREE.Mesh(disc, foot), u = foot.uniforms; d.frustumCulled = false; d.matrixAutoUpdate = d.matrixWorldAutoUpdate = false; e.dab = new THREE.Vector4(); d.onBeforeRender = () => { u.uG.value.copy(e.g); u.uK.value.copy(e.dab); foot.uniformsNeedUpdate = true; }; stage.add(d); all.set(root, e); return e; },
    drop(root) { const e = all.get(root); if (!e) return; for (const t of e.twins) stage.remove(t); stage.remove(e.pad); all.delete(root); },
    draw(dt, k) {
      const n = k.on ? k.many > 10 ? 1024 : 768 : 0; U.sOn.value.set(n ? 1 : 0, k.day > .5 ? 1 : 0, 0); if (!n) { for (const e of all.values()) e.in = false; return; }
      if (size === n && dt < .025 && (turn = !turn)) return; // at sixty pictures a second every other one is enough: nobody walks further than a finger's breadth in between
      const before = gl.getRenderTarget(), clear = gl.getClearColor(new THREE.Color()), alpha = gl.getClearAlpha(); gl.setClearColor(0, 0); bare();
      if (n !== size) { if (pic) pic.dispose(); size = n; pic = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); U.sMap.value = pic.texture; U.sBox.value.w = 1.6 / n; }
      /* the picture moves in whole dots, or the edges would shimmer while one walks */
      const px = 2 * HALF / n, cx = Math.round(k.x / px) * px, cz = Math.round(k.z / px) * px; U.sBox.value.x = cx; U.sBox.value.y = cz; for (const m of [bones, stiff, foot]) m.uniforms.uBox.value.set(cx, cz, HALF);
      const L = []; for (const e of all.values()) { const r = e.root; if (!r.parent) { e.in = false; continue; } at.setFromMatrixPosition(r.matrixWorld); if (o.back && at.lengthSq() < 1) { e.in = false; continue; } /* not put anywhere yet: it would lie in the ball's middle and darken everything */ if (o.back) { v.copy(at); const p = o.back(v); e.x = p[0]; e.y = p[1]; e.z = p[2]; } else { e.x = at.x; e.y = at.y; e.z = at.z; } e.far = Math.max(Math.abs(e.x - cx), Math.abs(e.z - cz)); if (e.far < HALF * .88 && !r.userData.noShadow && (r.visible || r === k.me)) L.push(e); e.in = false; }
      L.sort((a, b) => a.far - b.far); L.length = Math.min(L.length, k.many || 12); for (const e of L) e.in = true;
      for (const e of all.values()) { e.pad.visible = e.in; if (!e.in) { for (const t of e.twins) t.visible = false; continue; } const r = e.root; if (--e.fresh < 0) twins(e); for (const t of e.twins) t.visible = true;
        at.setFromMatrixPosition(r.matrixWorld); if (o.lay) { o.lay(e.x, e.z, 0, q0).invert(); e.flat.compose(v.set(e.x, e.y, e.z), q0, one).multiply(M.makeTranslation(-at.x, -at.y, -at.z)); } else e.flat.identity();
        e.g.set(e.x, e.ground(e.x, e.z), e.z); const s = e.ground === map.height && map.slope ? map.slope(e.x, e.z) : [0, 0]; e.up.set(clamp(s[0], -.7, .7), clamp(s[1], -.7, .7)); lit(e, k.day, dt);
        const up = Math.max(0, e.y - e.g.y), a = clamp(1 - up / 1.3, 0, 1); M.multiplyMatrices(e.flat, r.matrixWorld); const el = M.elements; e.dab.set(e.foot[0] * (.5 + .5 * a), e.foot[1] * (.5 + .5 * a), Math.atan2(el[8], el[10]), .92 * a * a); }
      gl.setRenderTarget(pic); gl.clear(); gl.render(stage, eye); gl.setRenderTarget(before); gl.setClearColor(clear, alpha);
    },
    /* how dark it is on the ground there, 0 to 255: [by the sun or moon, under the feet, by a lamp]. For the tests */
    at(x, z) { const b = new Uint8Array(4), q = U.sBox.value, i = Math.floor(((x - q.x) * q.z + .5) * size), j = Math.floor(((z - q.y) * q.z + .5) * size); if (!pic || i < 0 || j < 0 || i >= size || j >= size) return null; gl.readRenderTargetPixels(pic, i, j, 1, 1, b); return [b[0], b[1], b[2]]; },
    end() { for (const r of [...all.keys()]) X.drop(r); if (pic) pic.dispose(); if (lie) lie.dispose(); bones.dispose(); stiff.dispose(); foot.dispose(); disc.dispose(); U.sOn.value.x = 0; }
  };
  return X;
}
