/* stamp-hall.js: the hall at the top of the Mountain, where Stamp the Word's
   test is about to begin (stamp-cine3d.js). The owner, 25 Dec 2026: "the
   characters are about to start doing a test", "in a nice building", "3D
   countdown and all. with all the characters present".
   A long bright room of our own: white stone, golden ribs, tall windows with
   the white trees outside, a round window at the far end. In front of that
   window stands the stone the golden stamp comes down on: each blow leaves the
   next number standing there. Desks face +z, where the camera is.
     hall({ lite })      { group, light, update(t, { hit }) }
     desks(seats)        the desks with all that lies on them
     numbers(), bigStamp()  the 3, 2, 1 and the golden stamp
     medal()                the golden seal that stands there when the test is over */
import { THREE, TAU, HP, P, merge, box, cyl, ball, cone, rod, slab, paint, glow, tex, soft, beam, flags, rnd, clamp, lerp, ease, easeOut } from './podium3d-kit.js?v=2';
import { treeShape, shade } from './mountain3d.js';

const C = h => new THREE.Color(h), GOLD = '#f0b93a', PALE = '#ffe08a', STONE = '#fffaf0', mesh = (L, m, sh) => { const q = new THREE.Mesh(merge(L), m || paint()); q.receiveShadow = !!sh; return q; };
export const ROOM = { w: 11, back: -15, front: 20, h: 6.4 };          // half width, far wall, door wall, where the round roof starts
const seal = (c, x, y, r, a, b) => { c.fillStyle = a; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = b; c.lineWidth = r * 0.09; c.beginPath(); c.arc(x, y, r * 0.8, 0, TAU); c.stroke(); c.fillStyle = b; c.beginPath(); for (let i = 0; i < 24; i++) { const q = i / 24 * TAU, k = r * (i % 2 ? 0.34 : 0.6); c.lineTo(x + Math.cos(q) * k, y + Math.sin(q) * k); } c.fill(); c.fillStyle = a; c.beginPath(); c.arc(x, y, r * 0.2, 0, TAU); c.fill(); };

export function hall({ lite, stoneY = 3.5 } = {}) {
  const g = new THREE.Group(), L = [], G = [], { w, back, front, h } = ROOM, len = front - back, mid = (front + back) / 2, rise = 0.78;
  /* floor: big pale tiles, a blue runner up the middle */
  const ft = tex(512, 512, (c, W) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { c.fillStyle = (x + y) % 2 ? '#f6e9cf' : '#fdf7ea'; c.fillRect(x * 256, y * 256, 256, 256); c.strokeStyle = 'rgba(190,160,110,.5)'; c.lineWidth = 4; c.strokeRect(x * 256 + 2, y * 256 + 2, 252, 252); c.fillStyle = 'rgba(226,170,60,.55)'; c.beginPath(); c.moveTo(x * 256 + 128, y * 256 + 108); c.lineTo(x * 256 + 148, y * 256 + 128); c.lineTo(x * 256 + 128, y * 256 + 148); c.lineTo(x * 256 + 108, y * 256 + 128); c.fill(); } }); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(w * 2 / 4, len / 4);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, len).rotateX(-HP), new THREE.MeshLambertMaterial({ map: ft })); fl.position.set(0, 0, mid); fl.receiveShadow = !lite; g.add(fl);
  box(L, 3.4, 0.03, front - 1.6, '#2f6fc0', [0, 0.02, (front + 1.6) / 2]); for (const k of [1, -1]) box(L, 0.16, 0.035, front - 1.6, GOLD, [k * 1.5, 0.022, (front + 1.6) / 2]);
  /* walls with tall windows between columns */
  const n = 6, step = len / n, sky = tex(256, 512, (c, W, H) => { const q = c.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#6cbcf0'); q.addColorStop(0.55, '#c8eafb'); q.addColorStop(0.75, '#fff6df'); c.fillStyle = q; c.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { const x = rnd(i) * W, y = H * (0.80 + rnd(i + 9) * 0.2), r = 26 + rnd(i + 4) * 30; c.fillStyle = ['#ffffff', '#eef9f2', '#d9efe3'][i % 3]; for (let k = 0; k < 14; k++) { c.beginPath(); c.ellipse(x + Math.cos(k * 1.9) * r * 0.6, y + Math.sin(k * 2.7) * r * 0.5, r * 0.34, r * 0.24, k, 0, TAU); c.fill(); } } });
  const win = []; for (const k of [1, -1]) for (let i = 0; i < n; i++) { const z = back + (i + 0.5) * step, x = k * w;
    const s = new THREE.Shape(); s.moveTo(-step / 2, 0); s.lineTo(step / 2, 0); s.lineTo(step / 2, h + 0.1); s.lineTo(-step / 2, h + 0.1); s.closePath(); const o = new THREE.Path(), ww = 1.35, y0 = 1.5, y1 = 4.4; o.moveTo(-ww, y0); o.lineTo(-ww, y1); o.absarc(0, y1, ww, Math.PI, 0, true); o.lineTo(ww, y0); o.closePath(); s.holes.push(o);
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: lite ? 8 : 16 }); e.deleteAttribute('uv'); P(L, e, v => v.y < 1.1 ? '#f3e2c2' : STONE, [k > 0 ? x : x - 0.0, 0, z], [0, k * HP, 0]);
    win.push([k * (w + (k > 0 ? 0.5 : 0.5)), z, k]);
    P(L, new THREE.TorusGeometry(ww + 0.08, 0.13, 6, lite ? 12 : 22, Math.PI), GOLD, [x - k * 0.02, y1, z], [0, HP, 0]); for (const q of [-1, 1]) box(L, 0.2, y1 - y0, 0.24, GOLD, [x - k * 0.02, (y0 + y1) / 2, z + q * (ww + 0.08)]); box(L, 0.5, 0.24, ww * 2 + 0.7, GOLD, [x - k * 0.1, y0 - 0.1, z]);
    box(L, 0.12, y1 - y0 + ww, 0.1, PALE, [x + k * 0.2, (y0 + y1 + ww) / 2, z]); box(L, 0.12, 0.1, ww * 2, PALE, [x + k * 0.2, 3.1, z]); box(L, 0.12, 0.1, ww * 2, PALE, [x + k * 0.2, 4.4, z]); }
  for (const [x, z, k] of win) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 4.6), new THREE.MeshBasicMaterial({ map: sky })); m.position.set(x, 3.7, z); m.rotation.y = -k * HP; g.add(m); }
  for (const k of [1, -1]) for (let i = 0; i <= n; i++) { const z = back + i * step, x = k * (w - 0.25); cyl(L, 0.4, 0.46, h - 0.6, '#ffffff', [x, h / 2, z], undefined, 14); cyl(L, 0.62, 0.62, 0.35, GOLD, [x, 0.17, z], undefined, 14); cyl(L, 0.7, 0.45, 0.5, GOLD, [x, h - 0.3, z], undefined, 14); }
  /* the round roof with its ribs */
  const rf = new THREE.CylinderGeometry(w, w, len, lite ? 24 : 44, 1, true, 0, Math.PI); P(G, rf, v => C('#f3e6cb').lerp(C('#a9d3ee'), clamp((v.y - h) / (w * rise) * 1.25, 0, 1)), [0, h, mid], [-HP, -HP, 0], [rise, 1, 1]);
  for (let i = 0; i <= n; i++) P(L, new THREE.TorusGeometry(w - 0.12, 0.2, 6, lite ? 24 : 44, Math.PI), GOLD, [0, h, back + i * step], undefined, [1, rise, 1]);
  for (let i = 1; i < 10; i++) { const a = i / 10 * Math.PI; box(L, 0.14, 0.14, len, PALE, [Math.cos(a) * (w - 0.1), h + Math.sin(a) * (w - 0.1) * rise, mid]); }
  for (const k of [1, -1]) box(L, 0.5, 0.4, len, GOLD, [k * (w - 0.2), h, mid]);
  /* the far wall: a great round window full of light */
  const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h); s.absellipse(0, h, w, w * rise, 0, Math.PI, false); s.closePath(); const ry = stoneY + 3.9, rr = 4.3, hole = new THREE.Path(); hole.absarc(0, ry, rr, 0, TAU, true); s.holes.push(hole);
  const bw = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false, curveSegments: 40 }); bw.deleteAttribute('uv'); P(L, bw, v => v.y < 1.3 ? '#f3e2c2' : '#fff5e2', [0, 0, back - 0.6]);
  P(L, new THREE.TorusGeometry(rr, 0.34, 10, 56), GOLD, [0, ry, back + 0.05]); P(L, new THREE.TorusGeometry(rr + 0.75, 0.12, 6, 56), PALE, [0, ry, back + 0.02]); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; ball(L, 0.17, GOLD, [Math.cos(a) * (rr + 0.55), ry + Math.sin(a) * (rr + 0.55), back + 0.08], undefined, 8, 6); }
  for (let i = 0; i < 6; i++) box(L, rr * 2, 0.13, 0.16, GOLD, [0, ry, back - 0.2], [0, 0, i / 6 * Math.PI]);
  const lt = tex(512, 512, (c, W) => { const q = c.createRadialGradient(W / 2, W / 2, 10, W / 2, W / 2, W / 2); q.addColorStop(0, '#d8f1ff'); q.addColorStop(0.4, '#86cbf3'); q.addColorStop(1, '#3d92d8'); c.fillStyle = q; c.fillRect(0, 0, W, W); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.moveTo(W / 2, W / 2); c.arc(W / 2, W / 2, W, a, a + TAU / 48); c.fill(); } }), sunM = new THREE.MeshBasicMaterial({ map: lt, fog: false }), sun = new THREE.Mesh(new THREE.CircleGeometry(rr, 48), sunM); sun.position.set(0, ry, back - 0.45); g.add(sun);
  const ha = new THREE.Mesh(new THREE.PlaneGeometry(21, 21), new THREE.MeshBasicMaterial({ map: soft('rgba(255,246,214,.8)', 0.05), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.4 })); ha.position.set(0, ry, back + 0.6); g.add(ha);
  /* the stone the stamp comes down on, on three steps */
  const sz = back + 4.6; for (let i = 0; i < 3; i++) P(L, new THREE.CylinderGeometry(4.6 - i * 0.55, 4.8 - i * 0.55, 0.42, 48), i % 2 ? '#fff3dc' : '#efdfc0', [0, 0.21 + i * 0.42, sz]);
  P(L, new THREE.CylinderGeometry(2.55, 2.95, stoneY - 1.26, 48), v => C('#eedcb8').lerp(C('#fffaf0'), clamp((v.y - 1.2) / (stoneY - 1.2), 0, 1)), [0, (stoneY + 1.26) / 2, sz]); for (const y of [1.45, stoneY - 0.5]) P(L, new THREE.TorusGeometry(y < 2 ? 2.92 : 2.62, 0.14, 8, 48), GOLD, [0, y, sz], [HP, 0, 0]); P(L, new THREE.CylinderGeometry(2.95, 2.75, 0.4, 48), GOLD, [0, stoneY - 0.2, sz]); P(L, new THREE.CylinderGeometry(2.6, 2.6, 0.06, 48), '#fff6e0', [0, stoneY + 0.02, sz]);
  for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.33; ball(L, 0.2, PALE, [Math.sin(a) * 2.72, (stoneY + 1.2) / 2, sz + Math.cos(a) * 2.72], undefined, 10, 8); }
  /* white trees in golden pots, beside the stone and along the walls */
  const pots = [[-6.4, back + 3.4, 1.25], [6.4, back + 3.4, 1.25], [-9.2, back + 8.6, 1], [9.2, back + 8.6, 1], [-9.2, back + 20, 1], [9.2, back + 20, 1]]; pots.forEach(([x, z, k], j) => { cyl(L, 0.62 * k, 0.42 * k, 0.8 * k, GOLD, [x, 0.4 * k, z], undefined, 14); rod(L, [x, 0.7 * k, z], [x, 2.0 * k, z], 0.1 * k, '#b98c5e', 7); });
  g.add(mesh(L, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), !lite));
  { const im = new THREE.InstancedMesh(treeShape(0, { lite }), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), pots.length), D = new THREE.Object3D(); pots.forEach(([x, z, k], i) => { D.position.set(x, 1.05 * k, z); D.rotation.y = i * 1.7; D.scale.setScalar(1.75 * k); D.updateMatrix(); im.setMatrixAt(i, D.matrix); im.setColorAt(i, shade(1, C(0), 0.5)); }); im.castShadow = !lite; im.frustumCulled = false; g.add(im); }
  g.add(new THREE.Mesh(merge(G), glow({ side: THREE.DoubleSide })));
  /* long banners with a seal, swaying */
  const bt = tex(256, 768, (c, W, H) => { c.fillStyle = '#d8382c'; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, H - 90); c.lineTo(W / 2, H); c.lineTo(0, H - 90); c.fill(); c.strokeStyle = '#ffd65c'; c.lineWidth = 16; c.beginPath(); c.moveTo(14, 0); c.lineTo(14, H - 98); c.lineTo(W / 2, H - 16); c.lineTo(W - 14, H - 98); c.lineTo(W - 14, 0); c.stroke(); seal(c, W / 2, H * 0.36, 82, '#ffd65c', '#d8382c'); seal(c, W / 2, H * 0.68, 40, '#ffd65c', '#d8382c'); });
  const bm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { map: { value: bt }, t: { value: 0 } }, vertexShader: 'uniform float t; varying vec2 u; varying float s; void main(){ u = uv; vec3 p = position; float k = (1. - uv.y), w = sin(t * 1.5 + k * 3. + instanceMatrix[3][0] + instanceMatrix[3][2]) * .16 * k; p.z += w; s = .93 + w * .9; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0); }', fragmentShader: 'uniform sampler2D map; varying vec2 u; varying float s; void main(){ vec4 c = texture2D(map, u); if (c.a < .5) discard; gl_FragColor = vec4(c.rgb * s, 1.); \n#include <colorspace_fragment>\n }' });
  const bg = new THREE.PlaneGeometry(1.5, 4.5, 1, 10); bg.translate(0, -2.25, 0); const bl = []; for (const k of [1, -1]) for (let i = 1; i < n; i++) bl.push([k * (w - 1.05), 6.3, back + i * step, -k * HP * 0.82]); for (const k of [1, -1]) bl.push([k * 7.6, 9.6, back + 0.35, 0]);
  const ban = new THREE.InstancedMesh(bg, bm, bl.length), O = new THREE.Object3D(); bl.forEach((b, i) => { O.position.set(b[0], b[1], b[2]); O.rotation.set(0, b[3], 0); O.updateMatrix(); ban.setMatrixAt(i, O.matrix); }); ban.frustumCulled = false; g.add(ban);
  /* light falling in through the windows */
  const beams = []; if (!lite) for (const k of [-1]) for (let i = 0; i < n; i++) { const b = beam(0.9, 2.2, 13, '#fff2cc', 0.2); b.position.set(k * w, 5.4, back + (i + 0.5) * step); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0.86, -0.5, 0.12).normalize()); g.add(b); beams.push(b); }
  return { group: g, sz, stoneY, light: { bg: '#ffeec8', fog: ['#fff1d2', 26, 90], sky: '#fffaf0', ground: '#e2c79a', amb: 1.95, key: '#fff3dc', keyK: 1.9, keyAt: [-7, 12, 13], rim: '#ffe0a0', rimK: 1.7 },
    update(t, q) { bm.uniforms.t.value = t; ha.material.opacity = 0.16 + 0.03 * Math.sin(t * 1.4) + 0.5 * (q.hit || 0); beams.forEach((b, i) => { b.material.uniforms.a.value = 0.17 + 0.05 * Math.sin(t * 0.7 + i); }); } };
}

/* ---------- desks ---------- */
export const DESK = { h: 0.97, w: 1.72, d: 0.86, z: 0.80, seat: 0.45 };   // top of the desk, size, how far before the stool, how high the stool
export function desks(seats, { lite, font }) {
  const g = new THREE.Group(), L = [], w = DESK.w, d = DESK.d, wood = v => C('#c98a4b').lerp(C('#e0a866'), rnd(Math.floor(v.x * 7) + Math.floor(v.y * 3)));
  seats.forEach(s => { const at = (x, y, z) => [s.x + x, s.y + y, s.z + z], z0 = DESK.z;
    if (s.y > 0.01) P(L, slab(2.5, s.y, 2.55, 0.1), v => v.y > s.y - 0.06 ? '#fdf4e0' : '#e7d3ab', [s.x, 0, s.z + 0.3]);
    P(L, slab(w, 0.11, d, 0.1), '#e9b270', at(0, DESK.h - 0.11, z0)); P(L, slab(w - 0.14, DESK.h - 0.2, 0.1, 0.03), '#b9733a', at(0, 0.09, z0 + d / 2 - 0.12)); for (const k of [1, -1]) { P(L, slab(0.12, DESK.h - 0.1, d - 0.12, 0.03), '#a5622e', at(k * (w / 2 - 0.12), 0, z0)); } box(L, w - 0.1, 0.05, 0.03, GOLD, at(0, DESK.h - 0.17, z0 + d / 2 - 0.05));
    cyl(L, 0.42, 0.38, 0.12, '#d8382c', at(0, DESK.seat - 0.02, -0.05), undefined, 18); cyl(L, 0.13, 0.3, DESK.seat - 0.08, '#a5622e', at(0, (DESK.seat - 0.08) / 2, -0.05), undefined, 12); });
  const m = mesh(L, null, !lite); m.castShadow = !lite; g.add(m);
  /* the paper: lines with gaps to be stamped */
  const pt = tex(256, 320, (c, W, H) => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, W, H); c.fillStyle = '#d8382c'; c.fillRect(24, 26, 120, 14); for (let y = 0; y < 8; y++) { let x = 24; for (let i = 0; x < 214; i++) { const q = 18 + rnd(y * 7 + i) * 34; c.fillStyle = rnd(y * 5 + i + 0.5) < 0.3 ? '#ffd65c' : '#9fb0c4'; c.fillRect(x, 62 + y * 30, Math.min(q, 232 - x), 11); x += q + 10; } } });
  const pg = new THREE.PlaneGeometry(0.5, 0.62).rotateX(-HP), papers = new THREE.InstancedMesh(pg, new THREE.MeshLambertMaterial({ map: pt, side: THREE.DoubleSide }), seats.length); papers.frustumCulled = false; g.add(papers);
  /* the mark a stamp leaves on it: the same for everybody */
  const mt = tex(128, 128, c => { c.clearRect(0, 0, 128, 128); c.fillStyle = c.strokeStyle = '#d8382c'; c.lineWidth = 9; c.beginPath(); c.arc(64, 64, 56, 0, TAU); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(64, 64, 46, 0, TAU); c.stroke(); c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - HP, r = i % 2 ? 17 : 40; c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } c.fill(); });
  const seals = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.4, 0.4).rotateX(-HP), new THREE.MeshBasicMaterial({ map: mt, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), seats.length); seals.frustumCulled = false; seals.visible = false; g.add(seals);
  /* a small golden stamp and a pencil for each */
  const S = []; cyl(S, 0.115, 0.125, 0.1, '#d8382c', [0, 0.05, 0], undefined, 16); cyl(S, 0.12, 0.12, 0.05, GOLD, [0, 0.12, 0], undefined, 16); cyl(S, 0.035, 0.06, 0.14, GOLD, [0, 0.2, 0], undefined, 10); ball(S, 0.075, PALE, [0, 0.3, 0], undefined, 12, 9);
  const stamps = new THREE.InstancedMesh(merge(S), paint(), seats.length); stamps.frustumCulled = false; stamps.castShadow = !lite; g.add(stamps);
  const E = []; cyl(E, 0.028, 0.028, 0.36, '#ffce3a', [0, 0, 0], [0, 0, HP], 6); cone(E, 0.028, 0.08, '#f3dcb8', [0.22, 0, 0], [0, 0, -HP], 6); cyl(E, 0.03, 0.03, 0.05, '#ef7fb0', [-0.2, 0, 0], [0, 0, HP], 6); const pens = new THREE.InstancedMesh(merge(E), paint(), seats.length); pens.frustumCulled = false; g.add(pens);
  /* a name on the front of each player's desk; a golden seal on everybody else's */
  const TEAM = { 1: ['#1450C8', '#ffffff'], 2: ['#FFC21A', '#101318'] };
  const plates = seats.map(s => { const tm = s.name ? TEAM[s.team] : null, t = tex(512, 112, (c, W, H) => { c.fillStyle = tm ? tm[0] : '#fffaf0'; c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, 22); c.fill(); c.strokeStyle = tm ? (s.me ? '#ffffff' : '#101318') : s.me ? '#d8382c' : '#e0a52e'; c.lineWidth = 9; c.stroke(); if (!s.name) { seal(c, W / 2, H / 2, 38, '#e0a52e', '#fffaf0'); return; } let f = 66; const bot = typeof isBotSeat === 'function' && isBotSeat(s.id), k = bot ? 76 : 0; c.textAlign = 'center';   /* v2.361.0: a bot's name is followed by the small robot */
    c.textBaseline = 'middle'; do { c.font = '400 ' + f + 'px ' + font; f -= 2; } while (c.measureText(s.name).width > W - 60 - k && f > 24); c.fillStyle = tm ? tm[1] : s.me ? '#c22a20' : '#2a3040'; c.fillText(s.name, W / 2 - k / 2, H / 2 + 4, W - 50 - k); if (bot) botSignDraw(c, W / 2 - k / 2 + Math.min(c.measureText(s.name).width, W - 50 - k) / 2 + 12, H / 2 - 34, 64, tm ? tm[1] : '#2a3040'); });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.3), new THREE.MeshBasicMaterial({ map: t, transparent: true, color: '#fff4e2' })); q.position.set(s.x, s.y + 0.52, s.z + DESK.z + DESK.d / 2 - 0.055); g.add(q); return q; });
  const O = new THREE.Object3D(), put = (im, i, x, y, z, rx, ry, rz) => { O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.updateMatrix(); im.setMatrixAt(i, O.matrix); };
  /* jump: how high things on the desks are thrown just now; drop: seconds since the pencil of seat `who` began to roll */
  function update(t, { jump = 0, who = -1, drop = -1 }) {
    seats.forEach((s, i) => { const r = rnd(i + 3), top = s.y + DESK.h, z = s.z + DESK.z, j = jump * (0.6 + r * 0.6);
      put(papers, i, s.x - 0.02, top + 0.008 + j * 0.10, z + 0.06, j * 0.25, (r - 0.5) * 0.2, j * 0.2 * (r - 0.5)); put(stamps, i, s.x - 0.56, top + j * 0.26, z + 0.08, j * 0.5 * (r - 0.4), r * 3, j * 0.4 * (r - 0.5));
      let px = s.x + 0.5, py = top + 0.03 + j * 0.16, pz = z + 0.05, a = 0.5 + r * 0.5, rx = 0, rz = 0;
      if (i === who && drop > 0) { const roll = Math.min(drop, 0.5), f = Math.max(0, drop - 0.5), e = 0.39 + f * 0.5; a = 0; rx = drop * 9; pz = z + 0.05 + roll * 0.78 + Math.min(f, 0.75) * 0.5; px -= 0.1; py = Math.max(s.y + 0.05 + Math.abs(Math.sin(Math.max(0, f - 0.44) * 9)) * 0.16 * Math.exp(-Math.max(0, f - 0.44) * 5), top + 0.03 - 4.9 * f * f); rz = f > 0 && f < 0.44 ? f * 2 : 0; if (e > 9) pz += 0; }
      put(pens, i, px, py, pz, rx, a, rz); }); for (const m of [papers, stamps, pens]) m.instanceMatrix.needsUpdate = true;
  }
  /* the ending. since(i): seconds since the stamp struck seat i's paper (before that, less than nothing);
     held(i): { p, k, z } where the paper is held up, how far it has got there, how it leans, or null while it lies on the desk */
  const M = new THREE.Matrix4(), Mk = new THREE.Matrix4(), S1 = new THREE.Vector3(), Qa = new THREE.Quaternion(), Qb = new THREE.Quaternion(), Eu = new THREE.Euler(), Pa = new THREE.Vector3();
  function marks(since, held) {
    seals.visible = true;
    seats.forEach((s, i) => { const r = rnd(i + 3), top = s.y + DESK.h, z = s.z + DESK.z, u = since(i), h = held && held(i);
      /* the paper: on the desk, or up in the hand */
      Pa.set(s.x - 0.02, top + 0.008 + (u > 0 && u < 0.3 ? Math.sin(u / 0.3 * Math.PI) * 0.03 : 0), z + 0.06); Qa.setFromEuler(Eu.set(0, (r - 0.5) * 0.2, 0)); let big = 1;
      if (h) { Qb.setFromEuler(Eu.set(HP - 0.12, 0, 0)); Qb.premultiply(Qa.setFromEuler(Eu.set(0, 0, h.z))); Qa.setFromEuler(Eu.set(0, (r - 0.5) * 0.2, 0)).slerp(Qb, h.k); Pa.lerp(h.p, h.k); big = lerp(1, 1.3, h.k); }
      M.compose(Pa, Qa, S1.setScalar(big)); papers.setMatrixAt(i, M);
      /* its mark, a little askew like every real one: wide at the blow, then it sits */
      const k = u <= 0 ? 0.0001 : lerp(1.35, 1, easeOut(u / 0.16)); Mk.makeRotationY((r - 0.5) * 0.9); Mk.setPosition(0.03, 0.006, 0.05); Mk.premultiply(M); Mk.scale(S1.setScalar(k)); seals.setMatrixAt(i, Mk);
      /* the stamp: up from its place, over the paper, down, and back where it stood */
      const up = ease((u + 0.42) / 0.26), down = u > -0.08 ? clamp((u + 0.08) / 0.08, 0, 1) : 0, off = ease((u - 0.10) / 0.22), home = ease((u - 0.30) / 0.24), y = 0.42 * up * (1 - down * down) + 0.24 * off * (1 - home), x = up * (1 - home);
      put(stamps, i, lerp(s.x - 0.56, s.x + 0.01, x), top + 0.012 + y, lerp(z + 0.08, z + 0.11, x), 0, r * 3, -0.35 * Math.sin(Math.PI * clamp(x, 0, 1)));
      put(pens, i, s.x + 0.5, top + 0.03, z + 0.05, 0, 0.5 + r * 0.5, 0); });
    for (const m of [papers, stamps, pens, seals]) m.instanceMatrix.needsUpdate = true;
  }
  return { group: g, plates, update(t, o) { seals.visible = false; update(t, o); }, marks };
}

/* ---------- what stands on the stone at the end: a golden seal ---------- */
export function medal(lite) { // stands on its foot at y = 0 and is 2.5 high
  const L = [], K = [], n = 20, R = 1.12, star = new THREE.Shape(), rim = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, r = i % 2 ? R : R * 0.88; rim[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } rim.closePath();
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + HP, r = i % 2 ? 0.26 : 0.62; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } star.closePath();
  const ex = (s, d, b) => { const e = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: lite ? 1 : 3, curveSegments: 4 }); e.deleteAttribute('uv'); return e; }, cy = 1.36;
  P(L, ex(rim, 0.26, 0.05), v => C('#e88a14').lerp(C('#ffd84a'), clamp((v.y - 0.2) / 2.3, 0, 1)), [0, cy, -0.13]); P(L, new THREE.CylinderGeometry(0.86, 0.86, 0.06, 40).rotateX(HP), '#d8382c', [0, cy, 0.19]); P(L, new THREE.TorusGeometry(0.86, 0.06, 8, 40), '#fff0a8', [0, cy, 0.21]);
  P(L, ex(star, 0.06, 0.04), v => C('#ffb52a').lerp(C('#fff0a8'), clamp((v.y - 0.8) / 1.2, 0, 1)), [0, cy, 0.22]);
  for (const k of [1, -1]) P(L, ex((() => { const s = new THREE.Shape(); s.moveTo(-0.22, 0); s.lineTo(0.22, 0); s.lineTo(0.22, -1.0); s.lineTo(0, -0.8); s.lineTo(-0.22, -1.0); s.closePath(); return s; })(), 0.05, 0.02), '#2f6fc0', [k * 0.42, 1.0, -0.2], [0, 0, k * 0.26]);
  const e = new THREE.ExtrudeGeometry(rim, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.13, bevelSegments: 1 }); e.deleteAttribute('uv'); P(K, e, '#3a1606', [0, cy, -0.2]);
  const m = new THREE.Mesh(merge(L), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: '#a08040', emissive: '#6a3000', emissiveIntensity: 0.3 })), g = new THREE.Group(); m.castShadow = !lite; g.add(new THREE.Mesh(merge(K), new THREE.MeshBasicMaterial({ color: '#3a1606', side: THREE.BackSide })), m); g.visible = false; return g;
}

/* ---------- the numbers and the stamp ---------- */
/* each one outline, so that nothing meets in a seam */
function digit(n) {
  const s = new THREE.Shape(), D = Math.PI / 180, arc = (x, y, r, a, b, cw) => s.absarc(x, y, r, a * D, b * D, cw), to = p => p.forEach(q => s.lineTo(...q));
  if (n === 3) { const a = 0.45, b = -0.365; arc(0, a, 0.58, 155, -37.2, true); arc(0, b, 0.655, 45.2, -155, true); arc(0, b, 0.235, -155, 90, false); to([[-0.17, b + 0.235], [-0.17, a - 0.16]]); arc(0, a, 0.16, -90, 155, false); }
  else if (n === 2) { arc(0, 0.4, 0.63, 168, -38, true); to([[0.01, -0.62], [0.66, -0.62], [0.66, -1.03], [-0.66, -1.03], [-0.66, -0.78]]); arc(0, 0.4, 0.21, -38, 168, false); }
  else { s.moveTo(-0.14, 1.03); to([[0.23, 1.03], [0.23, -0.62], [0.6, -0.62], [0.6, -1.03], [-0.6, -1.03], [-0.6, -0.62], [-0.21, -0.62], [-0.21, 0.5], [-0.56, 0.34], [-0.56, 0.74]]); }
  s.closePath(); return [s];
}
export function numbers(lite) { // each stands on its foot at y = 0 and is 2.06 high
  const o = {}, mt = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: '#a08040', emissive: '#6a3000', emissiveIntensity: 0.35 }), ink = new THREE.MeshBasicMaterial({ color: '#3a1606', side: THREE.BackSide });
  for (const n of [1, 2, 3]) { const L = [], K = [], g = new THREE.Group(); digit(n).forEach((s, i) => { const e = new THREE.ExtrudeGeometry(s, { depth: 0.44 - i * 0.004, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.045, bevelSegments: lite ? 1 : 3, curveSegments: lite ? 12 : 24 }); e.deleteAttribute('uv'); P(L, e, v => v.z > 0.215 ? C('#ff8a12').lerp(C('#ffe04a'), clamp((v.y + 1.03) / 2.06, 0, 1)) : v.z > -0.1 ? '#e8691c' : '#b23a10', [0, 1.08, -0.22]);
      const k = new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.115, bevelSegments: 1, curveSegments: 12 }); k.deleteAttribute('uv'); P(K, k, '#3a1606', [0, 1.08, -0.27]); });
    const m = new THREE.Mesh(merge(L), mt); m.castShadow = !lite; g.add(new THREE.Mesh(merge(K), ink), m); g.visible = false; o[n] = g; }
  return o;
}
export function bigStamp(lite) { // its face is at y = 0, looking down
  const L = [], pr = p => { const q = new THREE.LatheGeometry(p.map(v => new THREE.Vector2(...v)), lite ? 24 : 48); q.deleteAttribute('uv'); return q; }, gold = v => C('#c4740a').lerp(C('#ffcb3f'), clamp(0.5 + 0.5 * Math.sin(v.y * 1.9 + Math.atan2(v.x, v.z) * 1.0), 0, 1) * 0.75 + 0.1);
  P(L, pr([[0.001, 0], [2.1, 0], [2.2, 0.08], [2.2, 0.34]]), '#d8382c'); P(L, pr([[2.2, 0.34], [2.42, 0.42], [2.48, 0.62], [2.42, 0.98], [2.2, 1.1], [1.2, 1.3], [0.62, 1.75], [0.46, 2.4], [0.5, 3.0], [0.74, 3.35], [1.05, 3.85], [1.12, 4.4], [0.95, 4.95], [0.55, 5.3], [0.001, 5.4]]), gold);
  for (const [r, y, q] of [[2.45, 0.72, 0.1], [0.66, 1.72, 0.12], [0.62, 3.1, 0.12]]) P(L, new THREE.TorusGeometry(r, q, 8, 40), '#fff0a8', [0, y, 0], [HP, 0, 0]); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; ball(L, 0.13, i % 2 ? '#d8382c' : '#fffaf0', [Math.cos(a) * 2.46, 0.72, Math.sin(a) * 2.46], undefined, 8, 6); }
  const m = new THREE.Mesh(merge(L), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: '#c8a860', emissive: '#5a3600', emissiveIntensity: 0.3 })); m.castShadow = !lite; const g = new THREE.Group(); g.add(m); return g;
}
