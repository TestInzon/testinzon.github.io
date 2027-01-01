/* page-sign3d.js · the one sign of everybody who gives a page of the 13 pages: a column of golden light seen from far off, and close to them an angel's halo and their page
   ─────────────────────────────────────────────────────────────────
   The owner, 1 Jan 2027: "merchants who give the 13 pages around the map need to look special and noticeable so users talk to them and realise they are giving something amazing! Maybe an angel halo that appears."
     const G = signs({ V, light, calm })
       G.set([{ place, at: [x, z, turned], no, mine }])      who stands where, which page of the thirteen, and whether it is mine already: then only a quiet halo is left
       G.step(dt)        once a picture                       G.near(place)   how far the halo has come, 0 to 1           G.lit(f)   f(place): a halo has just appeared
       G.spot(place)     where the page floats, in the scene  G.hide(place, yes)   the page is on its way to somebody (win3d.js)
       G.end()
   The same for all thirteen, by day and by night, so that whoever has met one knows the next from across the lake. Never the villagers' golden mark (met.js): that one says "we haven't talked yet".
   One draw for all the columns, five for the one sign that is near. card(no) is the page itself, also for the celebration (win3d.js). Heights: TOP, measured over every hat (tests/win.mjs, tops). */
import * as THREE from './vendor/three-0.160.0.module.min.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), soft = x => { x = clamp(x); return x * x * (3 - 2 * x); }, back = x => { x = clamp(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
/* the highest point of head and hat, metres, and how far before the middle it is */
export const TOP = { harvest: [1.364, .05], circuit: [1.285, .05], beach: [1.293, .04], outback: [1.346, .03], camp: [1.301, .04], bridge: [1.281, .04], city: [1.344, .04], study: [1.31, .03], train: [1.283, .04], lodge: [1.386, .02], blossom: [1.34, .04], library: [1.337, .02], lake: [1.155, .07] };
const SEEN = 430 /* metres a column is seen from */, NEAR = 95, LIT = 15 /* so near the halo appears */;

/* ── the page ── warm paper, a golden frame, its number, lines of writing and a red seal */
const cards = new Map();
export function card(no) {
  if (cards.has(no)) return cards.get(no); const W = 192, H = 248, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), R = (a, b, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); };
  R(1, 1, W - 2, H - 2, 16); const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#fffdf0'); g.addColorStop(.6, '#fff3cf'); g.addColorStop(1, '#ffe7ac'); x.fillStyle = '#eeb02a'; x.fill(); R(8, 8, W - 16, H - 16, 11); x.fillStyle = g; x.fill(); R(15, 15, W - 30, H - 30, 7); x.strokeStyle = '#e3b04a'; x.lineWidth = 2.5; x.stroke();
  x.fillStyle = '#9a5b12'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 ' + (no > 9 ? 92 : 108) + 'px Lexend, "Noto Sans KR", system-ui, sans-serif'; x.fillText(String(no), W / 2, 88);
  x.strokeStyle = '#d2a55a'; x.lineWidth = 6; x.lineCap = 'round'; [[152, 42, 150], [170, 36, 156]].forEach(([y, a, b]) => { x.beginPath(); x.moveTo(a, y); x.lineTo(b, y); x.stroke(); });
  x.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, r = 23 + 1.9 * Math.sin(a * 9); x.lineTo(W / 2 + Math.cos(a) * r, 205 + Math.sin(a) * r); } x.fillStyle = '#c8372d'; x.fill(); x.beginPath(); x.arc(W / 2, 205, 14.5, 0, 7); x.strokeStyle = '#f0897c'; x.lineWidth = 3; x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; cards.set(no, t); return t;
}
/* a sheet that bends a little, like paper in the air */
export const sheet = (() => { let g = null; return () => { if (g) return g; g = new THREE.PlaneGeometry(.50, .646, 6, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -.9 * p.getX(i) * p.getX(i)); g.computeVertexNormals(); return g; }; })();
export const paper = no => new THREE.MeshBasicMaterial({ map: card(no), transparent: true, side: THREE.DoubleSide, toneMapped: false, alphaTest: .02 });
/* a round soft light */
export const glow = (() => { let t = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 1], [.18, .62], [.42, .24], [.7, .07], [1, 0]].forEach(([a, b]) => g.addColorStop(a, 'rgba(255,255,255,' + b + ')')); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return t = new THREE.CanvasTexture(c); }; })();
/* light that shows by day too: at night it only adds, by day it also covers a little of the bright sky behind it */
const MIX = { transparent: true, depthWrite: false, premultipliedAlpha: true, toneMapped: false };
/* ── a column of light ── it turns to the eye about its own middle, grows wider the farther one stands, and is thin air right before the eye. beams(n): n of them in one draw */
export function beams(n) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1, 1, 10).translate(0, .5, 0); g.index = q.index; g.setAttribute('position', q.attributes.position); const A = { foot: new Float32Array(n * 3), up: new Float32Array(n * 3), much: new Float32Array(n * 2) };
  g.setAttribute('foot', new THREE.InstancedBufferAttribute(A.foot, 3)); g.setAttribute('up', new THREE.InstancedBufferAttribute(A.up, 3)); g.setAttribute('much', new THREE.InstancedBufferAttribute(A.much, 2)); g.instanceCount = n;
  const u = { t: { value: 0 }, day: { value: 1 } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...MIX, side: THREE.DoubleSide, uniforms: u,
    vertexShader: 'attribute vec3 foot, up; attribute vec2 much; varying vec2 p; varying float k, far; void main(){ vec3 e = cameraPosition - foot; far = length(e); vec3 s = normalize(cross(up, e) + vec3(1e-5)); float f = smoothstep(25., 260., far); p = vec2(position.x * 2., position.y); k = much.x * smoothstep(' + SEEN.toFixed(1) + ', ' + (SEEN - 90).toFixed(1) + ', far) * smoothstep(1.5, 6., far); vec3 w = foot + up * (position.y * mix(26., 74., f) * much.y) + s * position.x * mix(3.4, 13., f) * (.75 + .5 * position.y) * sqrt(much.y); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); if (k < .004) gl_Position = vec4(2., 2., 2., 1.); }',
    fragmentShader: 'uniform float t, day; varying vec2 p; varying float k, far; void main(){ float x = p.x, y = p.y, c = exp(-x * x * 34.), w = exp(-x * x * 5.2) * (1. - x * x), r = .5 + .5 * sin(x * 15. + t * .55 + sin(y * 3. - t * .35) * 1.2); r *= .55 + .45 * sin(x * 31. - t * .8); float a = (c * .72 + w * (.24 + .30 * max(r, 0.))) * smoothstep(0., .05, y) * pow(1. - y, 1.25) * (.90 + .10 * sin(y * 26. + t * 2.2)); a = min(1., a * k * mix(1.25, 1.32, day)); vec3 col = mix(vec3(1., .66, .10), mix(vec3(1., .88, .50), vec3(1., .92, .52), day), clamp(c * 1.15, 0., 1.)); gl_FragColor = vec4(col * a, a * mix(.62, .97, day)); }' }));
  m.frustumCulled = false; m.renderOrder = 6; m.raycast = () => {}; m.name = 'columns';
  return { m, u, put(i, V, x, y, z, much, high = 1) { V.ground.show(x, y, z, a_); V.ground.show(x, y + 4, z, b_).sub(a_).normalize(); a_.toArray(A.foot, i * 3); b_.toArray(A.up, i * 3); A.much[i * 2] = much; A.much[i * 2 + 1] = high; for (const n_ of ['foot', 'up', 'much']) g.attributes[n_].needsUpdate = true; }, much(i, v) { if (Math.abs(A.much[i * 2] - v) > .003 || v === 0 && A.much[i * 2]) { A.much[i * 2] = v; g.attributes.much.needsUpdate = true; } }, end() { m.removeFromParent(); g.dispose(); q.dispose(); m.material.dispose(); } };
}
const a_ = new THREE.Vector3(), b_ = new THREE.Vector3();

export function signs(o) {
  const { V, light, calm } = o, S = V.S, L = new Map(), HALO = new THREE.TorusGeometry(.245, .027, light ? 6 : 10, light ? 26 : 44).rotateX(Math.PI / 2), FLAT = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); let B = null, t = 0, heard = null, dead = false;
  { const p = HALO.attributes.position, n = HALO.attributes.normal, C = new Float32Array(p.count * 3), a = new THREE.Color('#ffb400'), b = new THREE.Color('#fff6c8'), c = new THREE.Color(); for (let i = 0; i < p.count; i++) c.lerpColors(a, b, soft(.5 + .6 * n.getY(i))).toArray(C, i * 3); HALO.setAttribute('color', new THREE.BufferAttribute(C, 3)); }
  const rings = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 20, 64, 64, 64); [[0, 0], [.45, .10], [.66, .42], [.74, 1], [.80, .42], [1, 0]].forEach(([a, b]) => g.addColorStop(a, 'rgba(255,255,255,' + b + ')')); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const shine = (map, col) => { const k = new THREE.MeshBasicMaterial({ ...MIX, map, color: col, side: THREE.DoubleSide }); k.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <premultiplied_alpha_fragment>', 'gl_FragColor.rgb *= gl_FragColor.a; gl_FragColor.a *= .38;'); }; return k; };
  /* little lights that rise round whoever stands in it */
  const N = light ? 10 : 22, DUST = new THREE.BufferGeometry(); { const P = new Float32Array(N * 3); for (let i = 0; i < N; i++) P.set([i / N * 6.2832 * 5.3, .55 + .55 * ((i * 37) % 23) / 23, (i * 0.618034) % 1], i * 3); DUST.setAttribute('position', new THREE.BufferAttribute(P, 3)); }
  const near = e => {      // what is only there when somebody is near
    const g = new THREE.Group(), T = TOP[e.place] || [1.35, .04], halo = new THREE.Mesh(HALO, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true })), ring = new THREE.Mesh(FLAT, shine(rings, '#ffcf4d')); g.name = 'sign-' + e.place; halo.name = 'halo'; halo.position.set(0, T[0] + .17, T[1]); halo.rotation.x = .17; halo.add(ring); ring.scale.setScalar(.90); g.add(halo);
    const N_ = { g, halo, ring, k: 0, h: 0, lit: false }; if (!e.mine) {
      const page = new THREE.Mesh(sheet(), paper(e.no)), aura = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shine(glow(), '#ffc63a')), floor = new THREE.Mesh(FLAT, shine(rings, '#ffc63a')); page.name = 'page'; floor.position.y = .07; floor.scale.setScalar(3.5); floor.material.polygonOffset = true; floor.material.polygonOffsetFactor = -4; floor.material.polygonOffsetUnits = -40; aura.renderOrder = 4; page.renderOrder = 5; floor.renderOrder = 2; g.add(aura, page, floor);
      const dust = new THREE.Points(DUST, new THREE.ShaderMaterial({ ...MIX, uniforms: { t: { value: 0 }, k: { value: 0 }, h: { value: 800 } }, vertexShader: 'uniform float t, k, h; varying float a; void main(){ float u = fract(position.z + t * .13); float q = position.x + t * .45; vec3 p = vec3(sin(q) * position.y, .1 + u * 2.3, cos(q) * position.y); vec4 m = modelViewMatrix * vec4(p, 1.); a = k * smoothstep(0., .12, u) * smoothstep(1., .6, u); gl_Position = projectionMatrix * m; gl_PointSize = clamp(.085 * h * projectionMatrix[1][1] * .5 / -m.z, 2., 26.); }', fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; float s = a * (smoothstep(1., .0, d) * .5 + smoothstep(.45, .1, d)); gl_FragColor = vec4(vec3(1., .86, .42) * s, s * .45); }' })); dust.frustumCulled = false; dust.renderOrder = 5; g.add(dust); Object.assign(N_, { page, aura, floor, dust, yaw: 0 }); }
    g.traverse(m => { m.raycast = () => {}; m.castShadow = m.receiveShadow = false; }); V.ground.put(g, e.at[0], V.map.height(e.at[0], e.at[1]), e.at[1], e.at[2]); S.add(g); return N_;
  }, drop = e => { if (!e.N) return; e.N.g.removeFromParent(); e.N.g.traverse(m => { if (m.material) m.material.dispose(); if (m.name === '' && m.geometry && m.geometry !== FLAT && m.geometry !== DUST && m.geometry !== HALO) m.geometry.dispose(); }); e.N = null; };
  const api = {
    set(all) {
      const keep = new Set(all.map(e => e.place)); let news = !B; for (const [p, e] of L) if (!keep.has(p)) { drop(e); L.delete(p); news = true; }
      for (const n of all) { const e = L.get(n.place); if (!e) { L.set(n.place, { ...n, k: n.mine ? 0 : 1, go: false }); news = true; } else { if (e.mine !== n.mine) { e.mine = n.mine; drop(e); } e.at = n.at; e.no = n.no; } }
      if (news) { if (B) B.end(); B = beams(Math.max(1, L.size)); S.add(B.m); let i = 0; for (const e of L.values()) { e.i = i++; B.put(e.i, V, e.at[0], V.map.height(e.at[0], e.at[1]) + 2.0, e.at[1], e.k); } }
    },
    step(dt) {
      if (dead || !B) return; t += dt; const m = V.G.me, H = V.canvas ? V.canvas.height : 800; if (!m) return; B.u.t.value = calm ? 0 : t; B.u.day.value = V.time; B.m.visible = !(V.hall && V.inHall);
      for (const e of L.values()) {
        const to = e.mine || e.go ? 0 : 1; if (e.k !== to) e.k = clamp(e.k + Math.sign(to - e.k) * dt / 1.2); B.much(e.i, e.k * (e.N ? .72 : 1)); const d = Math.hypot(m.x - e.at[0], m.z - e.at[1]); if (d > NEAR + 8) { if (e.N) drop(e); continue; } if (d > NEAR && !e.N) continue; if (!e.N) e.N = near(e);
        const N_ = e.N, on = d < LIT + (N_.lit ? 6 : 0) || e.mine; if (on && !N_.lit) { N_.lit = true; if (!e.mine && heard) heard(e.place, d); } else if (!on) N_.lit = false; N_.h = clamp(N_.h + (on ? dt / .75 : -dt / .4)); N_.k = clamp(N_.k + (e.go ? -dt / .25 : dt / .5));
        const T = TOP[e.place] || [1.35, .04], h = calm ? (N_.h > 0 ? 1 : 0) : back(N_.h), bob = calm ? 0 : Math.sin(t * 1.9 + e.no); N_.halo.visible = N_.h > 0; N_.halo.scale.setScalar(Math.max(.001, (e.mine ? .86 : 1.06) * h)); N_.halo.position.y = T[0] + .17 + (1 - soft(N_.h)) * .5 * (e.mine || calm ? 0 : 1) + bob * .012; N_.halo.rotation.z = calm || e.mine ? 0 : Math.sin(t * 1.3) * .05; N_.ring.material.opacity = e.mine ? .22 : (.72 + .20 * bob) * soft(N_.h);
        if (!N_.page) continue; /* the page turns to whoever looks, and is larger the farther they stand: what it is can be told from across a field */
        const big = clamp(d / 10, 1.3, 3.6), y = T[0] + .85 + (big - 1.3) * .36 + bob * .045, k = soft(N_.k); N_.page.visible = N_.aura.visible = k > 0; N_.page.position.set(0, y, 0); N_.aura.position.copy(N_.page.position); N_.g.updateWorldMatrix(true, false); a_.copy(V.cam.position); N_.g.worldToLocal(a_); const yaw = Math.atan2(a_.x, a_.z); N_.page.rotation.set(0, yaw + (calm ? 0 : Math.sin(t * .9) * .42), calm ? 0 : Math.sin(t * 1.3) * .05); N_.page.scale.setScalar(Math.max(.001, big * k)); N_.aura.rotation.y = yaw; N_.aura.position.x -= Math.sin(yaw) * .06; N_.aura.position.z -= Math.cos(yaw) * .06; N_.aura.scale.setScalar(Math.max(.001, big * k * (1.9 + .10 * bob))); N_.aura.material.opacity = .85;
        const f = soft(1 - (d - 14) / 26) * k; N_.floor.visible = f > .01; N_.floor.material.opacity = f * (.60 + .18 * bob); N_.floor.scale.setScalar(3.4 + .12 * bob); N_.dust.visible = f > .01 && !calm; N_.dust.material.uniforms.t.value = t; N_.dust.material.uniforms.k.value = f; N_.dust.material.uniforms.h.value = H;
      }
    },
    near: p => { const e = L.get(p); return e && e.N ? e.N.h : 0; }, lit(f) { heard = f; }, spot(p, v = new THREE.Vector3()) { const e = L.get(p); if (!e) return null; if (e.N && e.N.page) return e.N.page.getWorldPosition(v); const T = TOP[p] || [1.35]; return V.ground.show(e.at[0], V.map.height(e.at[0], e.at[1]) + T[0] + .85, e.at[1], v); }, hide(p, yes) { const e = L.get(p); if (e) e.go = !!yes; }, get all() { return L; }, get columns() { return B; },
    end() { dead = true; for (const e of L.values()) drop(e); if (B) B.end(); HALO.dispose(); FLAT.dispose(); DUST.dispose(); rings.dispose(); } };
  return api;
}
