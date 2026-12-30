/* stamp-hall.js: the hall at the top of the Mountain, where Stamp the Word's
   test is about to begin (stamp-cine3d.js). The owner, 25 Dec 2026: "the
   characters are about to start doing a test", "in a nice building", "3D
   countdown and all. with all the characters present".
   A long bright room of our own: white stone, golden ribs, tall windows with
   the white trees outside, a round window at the far end. In front of that
   window stands the stone the golden stamp comes down on: each blow leaves the
   next number standing there. Desks face +z, where the camera is.
     hall({ lite, sun }) { group, light, update(t, { hit }) }     sun: how bright, { tint, lift }, where one walks through it (world-hall.js): the films stand far from the floor at the door
                                                                floor: a floor of one's own, for whoever stands on it (hall-floor.js); rays: how strong the light falls in through the windows
     desks(seats)        the desks with all that lies on them
     numbers(), bigStamp()  the 3, 2, 1 and the golden stamp
     medal()                the golden seal that stands there when the test is over */
import { THREE, TAU, HP, P, merge, box, cyl, ball, cone, rod, slab, paint, glow, tex, soft, beam, flags, rnd, clamp, lerp, ease, easeOut } from './podium3d-kit.js?v=2';
import { baked, lit, picture, leafTree } from './place-kit.js';

const C = h => new THREE.Color(h), GOLD = '#f0b93a', PALE = '#ffe08a', STONE = '#fffaf0', mesh = (L, m, sh) => { const q = new THREE.Mesh(merge(L), m || paint()); q.receiveShadow = !!sh; return q; };
const SUN = { tint: [1.42, 1.34, 1.24], lift: .66, fog: true };   // the hall as the sun makes it: warm and light, its shadows soft
const HAZE = ['#fff1d4', 9, 82];   // sunlit air towards the far end: its colour, where it begins, where nothing would be left to see
export const ROOM = { w: 11, back: -15, front: 20, h: 6.4 };          // half width, far wall, door wall, where the round roof starts
const seal = (c, x, y, r, a, b) => { c.fillStyle = a; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = b; c.lineWidth = r * 0.09; c.beginPath(); c.arc(x, y, r * 0.8, 0, TAU); c.stroke(); c.fillStyle = b; c.beginPath(); for (let i = 0; i < 24; i++) { const q = i / 24 * TAU, k = r * (i % 2 ? 0.34 : 0.6); c.lineTo(x + Math.cos(q) * k, y + Math.sin(q) * k); } c.fill(); c.fillStyle = a; c.beginPath(); c.arc(x, y, r * 0.2, 0, TAU); c.fill(); };

/* the walls, windows, columns, roof, the round window's frame, the stone and the pots were built and lit in Blender
   (tools/blender/mountain/room.py), sunlight on the floor and all. Here comes what moves or shines by itself */
export async function hall({ lite, light = lite, stoneY = 3.6, sun = {}, floor: own = null, rays = 1 } = {}) {
  const BRIGHT = { ...SUN, ...sun };
  const { w, back, front, h } = ROOM, g = new THREE.Group(), tall = stoneY > 5, len = front - back, sz = back + 4.6, ry = tall ? 9.8 : 7.5, rr = 4.3;
  const shape = tall ? 'tall' : 'wide', [room, floor, view, ...W] = await Promise.all([baked('mountain/room-' + shape + (light ? '-lite' : ''), { warm: true, least: .42, ...BRIGHT }), own || picture('mountain/floor.webp'), picture('mountain/view.webp'), ...['far', 'right', 'left'].map(k => picture('mountain/wall-' + shape + '-' + k + '.webp'))]);
  for (const k in room) g.add(room[k]);
  /* the plain walls: their light and shade are pictures, so nothing smudges between two points */
  const flat = (o, q, map) => { const s = new THREE.Shape(o.map(p => new THREE.Vector2(...p))), P0 = q.w, m = new THREE.ShapeGeometry(Object.assign(s, { holes: q.holes.map(h => new THREE.Path(h.map(p => new THREE.Vector2(...p)))) }), 1), a = m.attributes; for (let i = 0; i < a.position.count; i++) a.uv.setXY(i, a.position.getX(i) / P0 + .5, a.position.getY(i) / q.h); const r = new THREE.Mesh(m, lit(map, { ...BRIGHT, side: THREE.DoubleSide })); g.add(r); return r; };
  const roof = h + .2 + (w + .1) * .78, bow = [...Array(49)].map((_, i) => [-Math.cos(i / 48 * Math.PI) * (w + .1), h + .2 + Math.sin(i / 48 * Math.PI) * (w + .1) * .78]), circle = [...Array(48)].map((_, i) => [Math.cos(i / 48 * TAU) * rr, ry + Math.sin(i / 48 * TAU) * rr]);
  flat([[-w - .1, 0], ...bow, [w + .1, 0]], { w: 22.2, h: roof, holes: [circle] }, W[0]).position.set(0, 0, back);
  const arch = x => [[x - 1.35, 1.55], ...[...Array(15)].map((_, i) => [x - Math.cos(i / 14 * Math.PI) * 1.35, 4.45 + Math.sin(i / 14 * Math.PI) * 1.35]), [x + 1.35, 1.55]], open = [...Array(6)].map((_, i) => arch(-len / 2 + (i + .5) * len / 6));
  for (const k of [1, -1]) { const m = flat([[-len / 2, 0], [len / 2, 0], [len / 2, h + .5], [-len / 2, h + .5]], { w: len, h: h + .5, holes: open }, W[k > 0 ? 1 : 2]); m.position.set(k * (w + .02), 0, (front + back) / 2); m.rotation.y = -k * HP; }
  if (own) g.add(floor); else { const fl = new THREE.Mesh(new THREE.PlaneGeometry(22, len).rotateX(-HP), lit(floor, BRIGHT)); fl.position.set(0, 0, (front + back) / 2); g.add(fl); }
  if (!lite && !own) { const sh = new THREE.Mesh(new THREE.PlaneGeometry(22, 20).rotateX(-HP), new THREE.ShadowMaterial({ opacity: .34, color: '#4a2f10' })); sh.position.set(0, .012, 0); sh.receiveShadow = true; g.add(sh); }
  /* the world outside the windows: the forest's white tops, the ranges and the sky */
  for (const k of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(64, 22), new THREE.MeshBasicMaterial({ map: view, color: '#fffaf0', fog: false })); m.position.set(k * (w + 9), 5.2, 2); m.rotation.y = -k * HP; if (k < 0) m.scale.x = -1; if (k < 0) m.material.side = THREE.DoubleSide; g.add(m); }
  /* the round window: twelve petals of blue glass with the light behind them */
  const lt = tex(1024, 1024, (c, W) => { const R = W / 2, q = c.createRadialGradient(R, R, 10, R, R, R); q.addColorStop(0, '#fffdf0'); q.addColorStop(.20, '#d3eeff'); q.addColorStop(.55, '#6fb9ee'); q.addColorStop(1, '#2f7fcb'); c.fillStyle = q; c.fillRect(0, 0, W, W);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.save(); c.translate(R, R); c.rotate(a + TAU / 24); const p = c.createLinearGradient(R * .2, 0, R * .75, 0); p.addColorStop(0, i % 2 ? 'rgba(255,255,255,.75)' : 'rgba(226,244,255,.55)'); p.addColorStop(1, i % 2 ? 'rgba(120,190,240,.35)' : 'rgba(64,140,214,.45)'); c.fillStyle = p; c.beginPath(); c.moveTo(R * .21, 0); c.quadraticCurveTo(R * .46, R * .20, R * .72, 0); c.quadraticCurveTo(R * .46, -R * .20, R * .21, 0); c.fill(); c.fillStyle = i % 2 ? 'rgba(255,214,120,.85)' : 'rgba(255,240,196,.9)'; c.beginPath(); c.arc(R * .835, 0, R * .085, 0, TAU); c.fill(); c.restore(); }
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,255,255,${.03 + rnd(i) * .06})`; const a = rnd(i + .3) * TAU, r = Math.sqrt(rnd(i + .6)) * R, s = 10 + rnd(i + .9) * 34; c.fillRect(R + Math.cos(a) * r, R + Math.sin(a) * r, s, s * .7); } });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(rr, 56), new THREE.MeshBasicMaterial({ map: lt, fog: false })); disc.position.set(0, ry, back - .44); g.add(disc);
  const ha = new THREE.Mesh(new THREE.PlaneGeometry(21, 21), new THREE.MeshBasicMaterial({ map: soft('rgba(255,246,214,.8)', .05), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: .4 })); ha.position.set(0, ry, back + .6); g.add(ha);
  /* the white trees in their golden pots, leaf by leaf */
  const pots = [[-6.6, back + 3.2, 1.25], [6.6, back + 3.2, 1.25], [-9.1, back + 8.75, 1], [9.1, back + 8.75, 1], [-9.1, back + 20.4, 1], [9.1, back + 20.4, 1]], B = [[0, 3.1, 0, .82], [.5, 2.75, .2, .56], [-.5, 2.8, .15, .58], [.1, 2.65, -.5, .55], [-.1, 2.7, .52, .55], [.28, 3.55, .05, .55], [-.32, 3.5, -.1, .5], [.0, 3.95, 0, .38]];
  const lt0 = leafTree({ balls: B, n: light ? 700 : 1500, size: light ? .34 : .24, low: '#b3bfa9', high: '#fffef6', sun: new THREE.Vector3(-.5, .74, .45).normalize(), seed: 3 }), im = new THREE.InstancedMesh(lt0.geometry, lt0.material, pots.length), D = new THREE.Object3D(); pots.forEach(([x, z, k], i) => { D.position.set(x, 0, z); D.rotation.y = i * 1.7; D.scale.setScalar(k); D.updateMatrix(); im.setMatrixAt(i, D.matrix); }); im.frustumCulled = false; lt0.haze(...HAZE); g.add(im);
  /* long banners with a seal, swaying: light blue like Finn (the owner, 26 Dec 2026) */
  const n = 6, step = len / n, bt = tex(256, 768, (c, W, H) => { const q = c.createLinearGradient(0, 0, W, 0); q.addColorStop(0, '#5fb6ec'); q.addColorStop(.3, '#a5dcfb'); q.addColorStop(.62, '#7ac8f5'); q.addColorStop(1, '#56aee6'); c.fillStyle = q; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, H - 90); c.lineTo(W / 2, H); c.lineTo(0, H - 90); c.fill(); c.strokeStyle = '#f0bf45'; c.lineWidth = 12; c.beginPath(); c.moveTo(16, 0); c.lineTo(16, H - 98); c.lineTo(W / 2, H - 18); c.lineTo(W - 16, H - 98); c.lineTo(W - 16, 0); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(32, 0); c.lineTo(32, H - 106); c.lineTo(W / 2, H - 38); c.lineTo(W - 32, H - 106); c.lineTo(W - 32, 0); c.stroke(); seal(c, W / 2, H * .36, 78, '#fbd566', '#2f86c6'); seal(c, W / 2, H * .66, 38, '#fbd566', '#2f86c6'); });
  const bm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { map: { value: bt }, t: { value: 0 } }, vertexShader: 'uniform float t; varying vec2 u; varying float s; void main(){ u = uv; vec3 p = position; float k = (1. - uv.y), w = sin(t * 1.5 + k * 3. + instanceMatrix[3][0] + instanceMatrix[3][2]) * .16 * k + sin(uv.x * 9.) * .03; p.z += w; s = .90 + w * 1.1 + .10 * uv.y; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0); }', fragmentShader: 'uniform sampler2D map; varying vec2 u; varying float s; void main(){ vec4 c = texture2D(map, u); if (c.a < .5) discard; gl_FragColor = vec4(c.rgb * s, 1.); \n#include <colorspace_fragment>\n }' });
  const bg = new THREE.PlaneGeometry(1.35, 4.1, 6, 10); bg.translate(0, -2.05, 0); const bl = []; for (const k of [1, -1]) bl.push([k * 8.6, tall ? 11.6 : 10.4, back + .5, 0]);
  const ban = new THREE.InstancedMesh(bg, bm, bl.length), O = new THREE.Object3D(); bl.forEach((b, i) => { O.position.set(b[0], b[1], b[2]); O.rotation.set(0, b[3], 0); O.updateMatrix(); ban.setMatrixAt(i, O.matrix); }); ban.frustumCulled = false; g.add(ban);
  /* sunlight falling in through the windows on the left */
  const beams = []; if (!lite) for (let i = 0; i < n; i++) { const b = beam(.9, 1.9, 10.5, '#ffe9bd', .2); b.position.set(-w + .1, 4.6, back + (i + .5) * step); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(.74, -.57, -.36).normalize()); g.add(b); beams.push(b); }
  return { group: g, sz, stoneY, light: { bg: '#ffeec8', fog: HAZE, sky: '#fff6e6', ground: '#d8b98a', amb: 1.75, key: '#fff0d2', keyK: 2.1, keyAt: [-9, 12, 10], rim: '#cfe4ff', rimK: 1.5 },
    update(t, q) { bm.uniforms.t.value = t; lt0.tick(t * .5); ha.material.opacity = .13 + .03 * Math.sin(t * 1.4) + .5 * (q.hit || 0); beams.forEach((b, i) => { b.material.uniforms.a.value = (.21 + .04 * Math.sin(t * .7 + i)) * rays; }); } };
}

/* polished gold: what is painted gold also mirrors the room, the bright windows round about, the warm floor below, the blue roof above */
const gild = m => { m.fog = false; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `vec3 rV = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix); float rY = rV.y, rA = atan(rV.x, rV.z);
      vec3 room = mix(vec3(.50, .30, .12), vec3(1., .90, .66), smoothstep(-.35, .12, rY)); room = mix(room, vec3(.62, .60, .58), smoothstep(.42, .75, rY)); room += vec3(1.1, 1., .78) * smoothstep(.55, .95, sin(rA * 9.)) * smoothstep(-.06, .10, rY) * (1. - smoothstep(.30, .46, rY));
      float rF = .30 + .55 * pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.5); outgoingLight = mix(outgoingLight, diffuseColor.rgb * room * 1.02 + room * room * .04, rF);\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'gild'; return m; };

/* ---------- desks ---------- */
export const PAPER = { w: .44, d: .55, mark: .12 };   // its size, and how far below its middle it is sealed
export const HELD = 1.22;   // a paper held up is shown a little larger
export const DESK = { h: 0.97, w: 1.72, d: 0.86, z: 0.80, seat: 0.45 };   // top of the desk, size, how far before the stool, how high the stool
export const STOOL = { k: .85, r: .357 };   // how large the stool is drawn, and its cushion's radius then
/* desk and stool come as one model: the stool is all that stands low in the middle and near: the desk's legs are 0.7 to either side, its carved front hangs a metre away */
const apart = g => g.userData.apart || (g.userData.apart = (() => { const P = g.attributes.position, I = g.index.array, L = [[], []]; for (let i = 0; i < I.length; i += 3) { const low = [0, 1, 2].every(k => P.getY(I[i + k]) < .5 && Math.hypot(P.getX(I[i + k]), P.getZ(I[i + k])) < .5); L[+low].push(I[i], I[i + 1], I[i + 2]); }
  return L.map(q => { const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(q); return o; }); })());
const MODELS = {}; const models = lite => MODELS[lite] || (MODELS[lite] = baked('mountain/desk' + (lite ? '-lite' : ''), { warm: true }));
export async function desks(seats, { lite, font }) {
  const g = new THREE.Group(), M3 = await models(!!lite), n = seats.length, Z = new THREE.Object3D(), many = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; g.add(m); return m; };
  /* Each stool stands where its character sits and is turned to their height, as at a piano (s.stool). Until 30 Dec 2026 all stood alike: nine of ten sank
     into theirs, Kiki sat half beside it, and a loose cushion hung in the air behind Paddy and Wommy */
  const [table, stool] = apart(M3.desk.geometry), sets = (geo, at) => { const wood = many(geo, M3.desk.material); seats.forEach((s, i) => { at(s); Z.updateMatrix(); wood.setMatrixAt(i, Z.matrix); }); Z.scale.set(1, 1, 1);
    if (!lite) { wood.castShadow = true; const sh = many(geo, new THREE.ShadowMaterial({ opacity: .26, color: '#3a1d08', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); sh.instanceMatrix = wood.instanceMatrix; sh.receiveShadow = true; } return wood; };
  sets(table, s => Z.position.set(s.x, s.y, s.z)).name = 'desk'; sets(stool, s => { Z.position.set(s.x, s.y, s.z + s.stool.z + .05 * STOOL.k); Z.scale.set(STOOL.k, s.stool.h / .465, STOOL.k); }).name = 'stool';
  /* where a desk and a stool meet the floor it is dark and soft, on every device, also where no shadow is reckoned */
  const un = tex(256, 256, (c, W) => { const blot = (x, y, rx, ry, a) => { c.save(); c.translate(x * W, y * W); c.scale(rx * W, ry * W); const q = c.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(58,30,8,${a})`); q.addColorStop(.45, `rgba(58,30,8,${a * .72})`); q.addColorStop(1, 'rgba(58,30,8,0)'); c.fillStyle = q; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); }; for (const x of [.32, .5, .68]) blot(x, .66, .28, .24, .30); blot(.5, .26, .24, .20, .42); });
  const under = many(new THREE.PlaneGeometry(2.9, 2.9).rotateX(-HP), new THREE.MeshBasicMaterial({ map: un, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 })); seats.forEach((s, i) => { Z.position.set(s.x, s.y + .016, s.z + .52); Z.updateMatrix(); under.setMatrixAt(i, Z.matrix); }); under.renderOrder = 1;
  /* each row further back stands on a broad step of its own */
  const rows = {}; seats.forEach(s => { if (s.y > .01) (rows[s.row] = rows[s.row] || []).push(s); }); const L = [];
  for (const r in rows) { const q = rows[r], y = q[0].y, z = q[0].z + .28, half = Math.max(...q.map(s => Math.abs(s.x))) + 1.55, far = 2.9; P(L, slab(half * 2, y, far, .10), v => { const f = v.z - z > far / 2 - .12, t = clamp(v.y / y, 0, 1); return C(f ? '#b89c70' : '#cdb58c').lerp(C(f ? '#ecd9b2' : '#f3e6c9'), t); }, [0, 0, z]); box(L, half * 2 - .16, .05, .03, '#e2b03f', [0, y - .13, z + far / 2 + .005]); }
  if (L.length) { const geo = merge(L); g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true }))); if (!lite) { const sh = new THREE.Mesh(geo, new THREE.ShadowMaterial({ opacity: .30, color: '#4a2f10', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); sh.receiveShadow = true; g.add(sh); } }
  /* the paper: lines with gaps to be stamped */
  const pt = tex(256, 320, (c, W, H) => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, W, H); c.fillStyle = '#d8382c'; c.fillRect(24, 26, 120, 14); for (let y = 0; y < 8; y++) { let x = 24; for (let i = 0; x < 214; i++) { const q = 18 + rnd(y * 7 + i) * 34; c.fillStyle = rnd(y * 5 + i + 0.5) < 0.3 ? '#ffd65c' : '#9fb0c4'; c.fillRect(x, 62 + y * 30, Math.min(q, 232 - x), 11); x += q + 10; } } });
  const pg = new THREE.PlaneGeometry(PAPER.w, PAPER.d).rotateX(-HP), papers = new THREE.InstancedMesh(pg, new THREE.MeshLambertMaterial({ map: pt, side: THREE.DoubleSide }), seats.length); papers.frustumCulled = false; g.add(papers);
  /* the mark a stamp leaves on it: the same for everybody */
  const mt = tex(128, 128, c => { c.clearRect(0, 0, 128, 128); c.fillStyle = c.strokeStyle = '#d8382c'; c.lineWidth = 9; c.beginPath(); c.arc(64, 64, 56, 0, TAU); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(64, 64, 46, 0, TAU); c.stroke(); c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - HP, r = i % 2 ? 17 : 40; c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } c.fill(); });
  const seals = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.33, 0.33).rotateX(-HP), new THREE.MeshBasicMaterial({ map: mt, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), seats.length); seals.frustumCulled = false; seals.visible = false; g.add(seals);
  /* a stamp and a pencil for each */
  const stamps = many(M3.stamp.geometry, M3.stamp.material), pens = many(M3.pencil.geometry, M3.pencil.material); stamps.castShadow = pens.castShadow = !lite;
  /* a name on the front of each player's desk; a golden seal on everybody else's */
  const TEAM = { 1: ['#1450C8', '#ffffff'], 2: ['#FFC21A', '#101318'], 3: ['#1B7F45', '#ffffff'], 4: ['#C7261D', '#ffffff'], 5: ['#6B35B5', '#ffffff'], 6: ['#FF9CCB', '#101318'] };
  const plates = seats.map(s => { const tm = s.name ? TEAM[s.team] : null, t = tex(512, 112, (c, W, H) => { c.fillStyle = tm ? tm[0] : '#fffaf0'; c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, 22); c.fill(); c.strokeStyle = tm ? (s.me ? '#ffffff' : '#101318') : s.me ? '#d8382c' : '#e0a52e'; c.lineWidth = 9; c.stroke(); if (!s.name) { seal(c, W / 2, H / 2, 38, '#e0a52e', '#fffaf0'); return; } let f = 66; const bot = typeof isBotSeat === 'function' && isBotSeat(s.id), k = bot ? 76 : 0; c.textAlign = 'center';   /* v2.361.0: a bot's name is followed by the small robot */
    c.textBaseline = 'middle'; do { c.font = '400 ' + f + 'px ' + font; f -= 2; } while (c.measureText(s.name).width > W - 60 - k && f > 24); c.fillStyle = tm ? tm[1] : s.me ? '#c22a20' : '#2a3040'; c.fillText(s.name, W / 2 - k / 2, H / 2 + 4, W - 50 - k); if (bot) botSignDraw(c, W / 2 - k / 2 + Math.min(c.measureText(s.name).width, W - 50 - k) / 2 + 12, H / 2 - 34, 64, tm ? tm[1] : '#2a3040'); });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.3), new THREE.MeshBasicMaterial({ map: t, transparent: true, color: '#fff4e2' })); q.position.set(s.x, s.y + 0.52, s.z + DESK.z + DESK.d / 2 - 0.055); g.add(q); return q; });
  const O = new THREE.Object3D(), put = (im, i, x, y, z, rx, ry, rz) => { O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.updateMatrix(); im.setMatrixAt(i, O.matrix); };
  /* paper and stamp lie where short arms reach them: near the stool, not in the middle of the desk */
  const PX = -.13, PZ = -.14, SX = -.47, SZ = -.27, MZ = PZ - PAPER.mark, AT = Math.PI, top = s => s.y + DESK.h;
  /* jump: how high things on the desks are thrown just now; drop: seconds since the pencil of seat `who` began to roll */
  function update(t, { jump = 0, who = -1, drop = -1 }) {
    seats.forEach((s, i) => { const r = rnd(i + 3), y = top(s), z = s.z + DESK.z, j = jump * (0.6 + r * 0.6);
      put(papers, i, s.x + PX, y + 0.006 + j * 0.10, z + PZ, j * 0.25, AT + (r - 0.5) * 0.12, j * 0.2 * (r - 0.5)); put(stamps, i, s.x + SX, y + .001 + j * 0.26, z + SZ, j * 0.5 * (r - 0.4), r * 3, j * 0.4 * (r - 0.5));
      let px = s.x + 0.52, py = y + 0.026 + j * 0.16, pz = z + 0.10, a = 0.5 + r * 0.5, rx = 0, rz = 0;
      if (i === who && drop > 0) { const roll = Math.min(drop, 0.5), f = Math.max(0, drop - 0.5); a = 0; rx = drop * 9; pz = z + 0.10 + roll * 0.72 + Math.min(f, 0.75) * 0.5; px -= 0.1; py = Math.max(s.y + 0.03 + Math.abs(Math.sin(Math.max(0, f - 0.44) * 9)) * 0.16 * Math.exp(-Math.max(0, f - 0.44) * 5), y + 0.026 - 4.9 * f * f); rz = f > 0 && f < 0.44 ? f * 2 : 0; }
      put(pens, i, px, py, pz, rx, a, rz); }); for (const m of [papers, stamps, pens]) m.instanceMatrix.needsUpdate = true;
  }
  /* the ending. since(i): seconds since the stamp struck seat i's paper (before that, less than nothing);
     held(i): { p, k, z } where the paper is held up, how far it has got there, how it leans, or null while it lies on the desk */
  const M = new THREE.Matrix4(), Mk = new THREE.Matrix4(), S1 = new THREE.Vector3(), Qa = new THREE.Quaternion(), Qb = new THREE.Quaternion(), Eu = new THREE.Euler(), Pa = new THREE.Vector3();
  /* where a stamp is, u seconds after it struck: up from its place, over the paper, down, and back. Its hand asks here too */
  function stampAt(i, u, out) {
    const s = seats[i], up = ease((u + 0.42) / 0.26), down = u > -0.08 ? clamp((u + 0.08) / 0.08, 0, 1) : 0, off = ease((u - 0.10) / 0.22), home = ease((u - 0.30) / 0.24), x = up * (1 - home);
    out.p.set(lerp(s.x + SX, s.x + PX, x), top(s) + 0.002 + 0.17 * up * (1 - down * down) + 0.10 * off * (1 - home), s.z + DESK.z + lerp(SZ, MZ, x)); out.z = -0.30 * Math.sin(Math.PI * clamp(x, 0, 1)); return out;
  }
  const SA = { p: new THREE.Vector3(), z: 0 };
  function marks(since, held) {
    seals.visible = true;
    seats.forEach((s, i) => { const r = rnd(i + 3), y = top(s), z = s.z + DESK.z, u = since(i), h = held && held(i);
      /* the paper: on the desk, or up in the hand */
      Pa.set(s.x + PX, y + 0.006 + (u > 0 && u < 0.3 ? Math.sin(u / 0.3 * Math.PI) * 0.02 : 0), z + PZ); Qa.setFromEuler(Eu.set(0, AT + (r - 0.5) * 0.12, 0)); let big = 1;
      if (h) { Qb.setFromEuler(Eu.set(HP - 0.10, 0, 0)); Qb.premultiply(Qa.setFromEuler(Eu.set(0, 0, h.z))); Qa.setFromEuler(Eu.set(0, AT + (r - 0.5) * 0.12, 0)).slerp(Qb, h.k); Pa.lerp(h.p, h.k); big = lerp(1, HELD, h.k); }
      M.compose(Pa, Qa, S1.setScalar(big)); papers.setMatrixAt(i, M);
      /* its mark, a little askew like every real one: wide at the blow, then it sits */
      const k = u <= 0 ? 0.0001 : lerp(1.35, 1, easeOut(u / 0.16)); Mk.makeRotationY((r - 0.5) * 0.9); Mk.setPosition(0, 0.004, PAPER.mark); Mk.premultiply(M); Mk.scale(S1.setScalar(k)); seals.setMatrixAt(i, Mk);
      stampAt(i, u, SA); put(stamps, i, SA.p.x, SA.p.y, SA.p.z, 0, r * 3, SA.z);
      put(pens, i, s.x + 0.52, y + 0.026, z + 0.10, 0, 0.5 + r * 0.5, 0); });
    for (const m of [papers, stamps, pens, seals]) m.instanceMatrix.needsUpdate = true;
  }
  return { group: g, plates, update(t, o) { seals.visible = false; update(t, o); }, marks, stampAt, PZ, SX };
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
  const m = new THREE.Mesh(merge(L), gild(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: '#a08040', emissive: '#6a3000', emissiveIntensity: 0.3 }))), g = new THREE.Group(); m.castShadow = !lite; g.add(new THREE.Mesh(merge(K), new THREE.MeshBasicMaterial({ color: '#3a1606', side: THREE.BackSide })), m); g.visible = false; return g;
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
  const o = {}, mt = gild(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: '#a08040', emissive: '#6a3000', emissiveIntensity: 0.35 })), ink = new THREE.MeshBasicMaterial({ color: '#3a1606', side: THREE.BackSide });
  for (const n of [1, 2, 3]) { const L = [], K = [], g = new THREE.Group(); digit(n).forEach((s, i) => { const e = new THREE.ExtrudeGeometry(s, { depth: 0.44 - i * 0.004, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.045, bevelSegments: lite ? 1 : 3, curveSegments: lite ? 12 : 24 }); e.deleteAttribute('uv'); P(L, e, v => v.z > 0.215 ? C('#ff8a12').lerp(C('#ffe04a'), clamp((v.y + 1.03) / 2.06, 0, 1)) : v.z > -0.1 ? '#e8691c' : '#b23a10', [0, 1.08, -0.22]);
      const k = new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.115, bevelSegments: 1, curveSegments: 12 }); k.deleteAttribute('uv'); P(K, k, '#3a1606', [0, 1.08, -0.27]); });
    const m = new THREE.Mesh(merge(L), mt); m.castShadow = !lite; g.add(new THREE.Mesh(merge(K), ink), m); g.visible = false; o[n] = g; }
  return o;
}
export function bigStamp(lite) { // its face is at y = 0, looking down
  const L = [], pr = p => { const q = new THREE.LatheGeometry(p.map(v => new THREE.Vector2(...v)), lite ? 24 : 48); q.deleteAttribute('uv'); return q; }, gold = v => C('#c4740a').lerp(C('#ffcb3f'), clamp(0.5 + 0.5 * Math.sin(v.y * 1.9 + Math.atan2(v.x, v.z) * 1.0), 0, 1) * 0.75 + 0.1);
  P(L, pr([[0.001, 0], [2.1, 0], [2.2, 0.08], [2.2, 0.34]]), '#d8382c'); P(L, pr([[2.2, 0.34], [2.42, 0.42], [2.48, 0.62], [2.42, 0.98], [2.2, 1.1], [1.2, 1.3], [0.62, 1.75], [0.46, 2.4], [0.5, 3.0], [0.74, 3.35], [1.05, 3.85], [1.12, 4.4], [0.95, 4.95], [0.55, 5.3], [0.001, 5.4]]), gold);
  for (const [r, y, q] of [[2.45, 0.72, 0.1], [0.66, 1.72, 0.12], [0.62, 3.1, 0.12]]) P(L, new THREE.TorusGeometry(r, q, 8, 40), '#fff0a8', [0, y, 0], [HP, 0, 0]); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; ball(L, 0.13, i % 2 ? '#d8382c' : '#fffaf0', [Math.cos(a) * 2.46, 0.72, Math.sin(a) * 2.46], undefined, 8, 6); }
  const m = new THREE.Mesh(merge(L), gild(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: '#c8a860', emissive: '#5a3600', emissiveIntensity: 0.3 }))); m.castShadow = !lite; const g = new THREE.Group(); g.add(m); return g;
}
