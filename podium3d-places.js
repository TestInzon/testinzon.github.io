/* podium3d-places.js: what stands behind the winner podium.
   finish:   Fast & Victorious. The race's own finish line at sunset, with
             full grandstands, flags, balloons and the racers' cars parked.
   festival: Stamp the Word. A lantern festival where giant stamps come down
             and burst into the sky as seals.
   Each is { group, light, update(t, { e, joy, won, calm }), lighter() }.
   Ground is y = 0, the podium stands at the middle and faces +z. */
import { THREE, TAU, HP, P, put, merge, box, cyl, ball, cone, rod, slab, paint, glow, tex, soft, sky, flags, crowd, stripes, rnd, clamp, lerp, ease, easeOut } from './podium3d-kit.js?v=2';

const mesh = (L, m, sh) => { const q = new THREE.Mesh(merge(L), m || paint()); q.receiveShadow = !!sh; return q; };
function stand(L, w, rows, spots, cols, roof) { // a grandstand, front edge at z = 0, going back
  for (let r = 0; r < rows; r++) { box(L, w, 0.7 + r * 0.75, 1.1, r % 2 ? '#dfe6ee' : '#f4f7fa', [0, (0.7 + r * 0.75) / 2, -r * 1.1 - 0.55]); box(L, w, 0.14, 0.5, r % 2 ? '#e8414f' : '#2f7fc4', [0, 0.77 + r * 0.75, -r * 1.1 - 0.85]); }
  box(L, w, 0.55, 0.12, '#1b4f86', [0, 0.75, 0.05]); box(L, w, 0.1, 0.16, '#ffd24a', [0, 1.05, 0.06]);
  if (roof) { const y = 0.75 * rows + 4.4, d = rows * 1.1 + 1.4; box(L, w + 0.8, 0.22, d, '#f4f7fa', [0, y, -d / 2 + 0.8], [0.07, 0, 0]); box(L, w + 0.84, 0.34, 0.14, '#e8414f', [0, y - 0.12, 0.82]); for (let i = 0; i <= 4; i++) rod(L, [(i / 4 - 0.5) * w, 0, -rows * 1.1], [(i / 4 - 0.5) * w, y, -rows * 1.1], 0.12, '#b9c4d0'); }
  const n = Math.floor(w / cols); for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) if (rnd(i * 13 + r * 7 + w) > 0.24) spots.push([(i + 0.5 - n / 2) * cols + (rnd(i + r * 31) - 0.5) * 0.3, 0.7 + r * 0.75, -r * 1.1 - 0.45, 0]);
}

/* ---------- Fast & Victorious: the finish line ----------
   o.world: only what people have put up for the day (the arch, flags, balloons, the cars) and those who watch, for the
   track's own world round it (raced() below).
   o.grid (v2.179.0): the same place seen at the start, for the 3, 2, 1
   (race3d.js): the road comes towards you, and there is no arch and no podium. */
export async function finish(o) {
  const g = new THREE.Group(), L = [], G = [], people = [], F = [], w = o.half + 3;
  const cloud = (c, x, y, k, a) => { c.fillStyle = 'rgba(255,238,220,' + a + ')'; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(x + (i - 2.5) * 20 * k, y - Math.sin(i / 5 * Math.PI) * 11 * k, 22 * k, 11 * k, 0, 0, TAU); c.fill(); } };
  const dome = sky([[0, '#2f7fd0'], [0.45, '#7cc1ee'], [0.72, '#ffd9a0'], [0.9, '#ffb074'], [1, '#ff9468']], (c, W, H) => { for (let i = 0; i < 15; i++) cloud(c, rnd(i) * W, H * (0.26 + rnd(i + 20) * 0.18), 0.6 + rnd(i + 40) * 0.8, 0.8); const q = c.createRadialGradient(256, H * 0.47, 6, 256, H * 0.47, 90); q.addColorStop(0, 'rgba(255,250,220,1)'); q.addColorStop(0.2, 'rgba(255,240,180,.9)'); q.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = q; c.fillRect(130, 80, 260, 260); }, 0.55); if (!o.world) g.add(dome);
  /* the track and the finish line under the podium */
  const road = tex(1024, 512, (c, W, H) => { c.fillStyle = '#5a6270'; c.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { c.fillStyle = rnd(i) < 0.5 ? '#636c7a' : '#515966'; c.fillRect(rnd(i + 1) * W, rnd(i + 2) * H, 3, 3); } c.fillStyle = 'rgba(30,32,40,.35)'; for (let i = 0; i < 9; i++) c.fillRect(rnd(i + 5) * W, rnd(i + 9) * H, 200 + rnd(i) * 260, 5); });
  road.wrapS = road.wrapT = THREE.RepeatWrapping; road.repeat.set(5, 1);
  if (o.grid) road.repeat.set(1, 4);
  const rd = new THREE.Mesh(new THREE.PlaneGeometry(o.grid ? 29 : 110, o.grid ? 76 : 21).rotateX(-HP), new THREE.MeshLambertMaterial({ map: road })); rd.position.set(0, 0, o.grid ? 27 : 2.2); rd.receiveShadow = !o.lite; if (!o.world) g.add(rd);
  const chk = tex(512, 128, (c, W, H) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 16; x++) { c.fillStyle = (x + y) % 2 ? '#15171d' : '#f8f8f4'; c.fillRect(x * 32, y * 32, 32, 32); } });
  for (const z of o.world ? [] : [o.grid ? o.front : o.front + 1.15]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 2 + 8, 1.9).rotateX(-HP), new THREE.MeshLambertMaterial({ map: chk })); m.position.set(0, 0.012, z); m.receiveShadow = !o.lite; g.add(m); chk.wrapS = THREE.RepeatWrapping; chk.repeat.set(Math.round((w * 2 + 8) / 7.6), 1); }
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(260, 200).rotateX(-HP), new THREE.MeshLambertMaterial({ color: '#7fbf52' })); grass.position.set(0, -0.03, -20); if (!o.world) g.add(grass);
  const near = new THREE.Mesh(new THREE.PlaneGeometry(260, 60).rotateX(-HP), new THREE.MeshLambertMaterial({ color: '#8bcb5b' })); near.position.set(0, -0.02, 42.8); if (!o.world) g.add(near);
  if (o.world) {} else if (o.grid) for (const x of [-14.7, 14.7]) for (let i = -9; i < 40; i++) box(L, 0.5, 0.16, 1.18, i % 2 ? '#e8414f' : '#fbfbf7', [x, 0.06, i * 1.2 + 0.6]);
  else for (const z of [-8.4, 12.8]) for (let i = -38; i < 38; i++) box(L, 1.18, 0.16, 0.5, i % 2 ? '#e8414f' : '#fbfbf7', [i * 1.2 + 0.6, 0.06, z]);
  /* the grandstands: one across the back, two at the sides */
  if (!o.world) { const back = [], bs = []; stand(back, 34, o.lite ? 4 : 6, bs, 1.0, true); put(L, back, [0, 0, -11.2]); bs.forEach(p => people.push([p[0], p[1], p[2] - 11.2, 0])); }
  else for (let i = 0; i < (o.lite ? 14 : 34); i++) { const r = i % 2, k = Math.floor(i / 2) - (o.lite ? 3 : 8); people.push([k * 1.15 + r * 0.6 + (rnd(i) - 0.5) * 0.3, 0, -6.3 - r * 1.2 - rnd(i + 5) * 0.4, -k * 0.04]); }   // the whole land stays in sight behind them
  if (o.world) for (const k of [1, -1]) for (let i = 0; i < (o.lite ? 6 : 14); i++) people.push([k * (w + 2.6 + (i % 2) * 1.2 + rnd(i + 31) * 0.4), 0, -3.4 + Math.floor(i / 2) * 1.25 + (i % 2) * 0.5, -k * (0.75 + i * 0.03)]);
  else for (const k of [1, -1]) { const s = [], q = []; stand(s, 18, o.lite ? 3 : 5, q, 1.0, false); const a = -k * 0.72, x = k * (20 + w * 0.35), z = -4.5; put(L, s, [x, 0, z], [0, a, 0]); q.forEach(p => people.push([x + p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], z - p[0] * Math.sin(a) + p[2] * Math.cos(a), a])); }
  /* the finish arch with the game's own name */
  const ax = w + 1.7, ay = 7.1, az = -4.6;
  if (!o.grid) {
  for (const k of [1, -1]) { for (let i = 0; i < 7; i++) box(L, 0.95, 1.02, 0.95, i % 2 ? '#e8414f' : '#fbfbf7', [k * ax, 0.5 + i * 1.02, az]); box(L, 1.6, 0.4, 1.6, '#2b313c', [k * ax, 0.2, az]); ball(G, 0.42, '#ffe79a', [k * ax, ay + 0.75, az]); }
  const sg = tex(1024, 128, (c, W, H) => { c.fillStyle = '#0c3e66'; c.fillRect(0, 0, W, H); for (let x = 0; x < 64; x++) for (const y of [0, 1]) for (const t of [0, 7]) { c.fillStyle = (x + y) % 2 ? '#15171d' : '#f8f8f4'; c.fillRect(x * 16, (t ? H - 32 : 0) + y * 16 , 16, 16); } c.font = '400 60px Bangers, "Black Han Sans", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 10; c.strokeStyle = '#101318'; const k = Math.min(1, 900 / c.measureText(o.sign).width); c.translate(W / 2, H / 2 + 3); c.scale(k, 1); c.strokeText(o.sign, 0, 0); c.fillStyle = '#ffd24a'; c.fillText(o.sign, 0, 0); });
  const sw = ax * 2 + 0.95, sh = Math.min(2, sw / 6.6); box(L, sw, sh, 0.5, '#0c3e66', [0, ay, az]); const sm = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: sg })); sm.position.set(0, ay, az + 0.27); g.add(sm);
  }
  /* flags on poles, bunting to the arch */
  const FC = ['#ffd24a', '#e8414f', '#2f8fe0', '#3fae6a', '#ffffff', '#9a5fd0'];
  if (!o.world) for (let i = 0; i < 12; i++) { const x = (i - 5.5) * 3.1, z = -11.4 - (o.lite ? 4 : 6) * 1.1; const y = o.lite ? 8.4 : 9.9; rod(L, [x, y - 2.6, z + 6], [x, y, z + 6], 0.05, '#e9edf2', 6); F.push([x, y, z + 6, 0, 1.5, 0.85, FC[i % 6]]); }
  for (const k of [1, -1]) for (let i = 0; i < (o.world ? 3 : 4); i++) { const x = o.world ? k * Math.min(13.4, ax + 1.2 + i * 1.5) : k * (ax + 1.7 + i * 2.6), z = o.world ? -5.2 - i * 1.9 : -1.2 + i * 1.7; rod(L, [x, 0, z], [x, 5.4, z], 0.07, '#e9edf2', 7); F.push([x, 5.35, z, k > 0 ? 0 : Math.PI, 1.7, 1.05, FC[(i * 2 + (k > 0 ? 1 : 0)) % 6]]); }
  const B = []; if (!o.grid) for (const k of [1, -1]) for (let i = 0; i < 16; i++) { const q = i / 15, x = k * lerp(ax, ax + 13, q), y = lerp(ay, 6.2, q) - Math.sin(q * Math.PI) * 1.5, z = lerp(az, -6.5, q); B.push([x, y, z, 0, 0.62, 0.7, FC[i % 6]]); }
  /* tyres, cones, hills and trees */
  for (const k of o.grid ? [] : [1, -1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 3 - (i % 2); j++) P(L, new THREE.TorusGeometry(0.36, 0.17, 8, 16), j % 2 ? '#fbfbf7' : '#2a2e36', [k * (ax + 0.2 + i * 0.95), 0.18 + j * 0.34, -6.9], [HP, 0, 0]);
  if (!o.world) for (let i = 0; i < 9; i++) ball(L, 13 + rnd(i) * 9, ['#69ab49', '#5b9c47', '#78b957'][i % 3], [(i - 4) * 19, -8.5, -52 - rnd(i + 4) * 12], [1.5, 0.8, 0.8], 18, 10);
  if (!o.world) for (let i = 0; i < 18; i++) { const x = (i - 8.5) * 6.4 + rnd(i) * 3, z = -26 - rnd(i + 6) * 12, k = 1 + rnd(i + 8) * 0.8; rod(L, [x, 0, z], [x, 2.6 * k, z], 0.3, '#7a5233', 6); for (let j = 0; j < 3; j++) ball(L, 1.5 * k, ['#3f8f46', '#4a9e4d', '#367f40'][j], [x + (j - 1) * 0.9 * k, (3 + (j % 2) * 0.9) * k, z + rnd(i + j) * 0.8], undefined, 10, 7); }
  if (o.wild) { people.length = 0; for (let i = 0; i < 11; i++) { const k = i - 5, x = k * 1.75, z = -6.6 - Math.abs(k) * 0.12, y = 3.1 + (i % 2) * 0.5; rod(L, [x, 0, z], [x, y, z], 0.05, '#e9edf2', 6); F.push([x, y, z, 0, 1.15, 0.72, FC[i % 6]]); } }   // the Mountain has no animals but its white doves (the owner, 26 Dec 2026): flags stand where the others watch
  const base = mesh(L, null, !o.lite); g.add(base, mesh(G, glow()));
  const fl = flags(F), bt = B.length ? flags(B, true) : Object.assign(new THREE.Object3D(), { tick() {} }) /* the starting grid has no bunting; a sheet of none left an error behind */; g.add(fl, bt); const cr = crowd(o.lite ? people.filter((p, i) => i % 3 === 0) : people, ['#ffdcb4', 0.34]); g.add(cr);
  /* hot-air balloons */
  const bal = []; for (let i = 0; i < 4; i++) { const b = [], c1 = FC[i], c2 = i === 3 ? '#2f8fe0' : '#fff8ea'; P(b, new THREE.SphereGeometry(1.8, 24, 16), stripes(12, c1, c2), [0, 0, 0], [0, 0, 0], [1, 1.12, 1]); cone(b, 1.35, 1.5, c1, [0, -1.95, 0], [Math.PI, 0, 0], 18); box(b, 0.7, 0.55, 0.7, '#8a5a33', [0, -3.35, 0]); for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) rod(b, [x, -3.1, z], [x * 1.8, -2.2, z * 1.8], 0.03, '#5a3a22', 4); const m = mesh(b); m.userData = [[-17, 13, -30, 1.15], [13, 16, -38, 1.3], [24, 11.5, -26, 1], [-27, 18, -44, 1.3]][i]; m.scale.setScalar(m.userData[3]); g.add(m); bal.push(m); }
  /* the racers' own cars, parked behind the podium */
  const cars = []; if (window.Race3D && window.Race3D.parked) for (const [i, { id, ride, paint }] of o.cars.slice(0, o.lite ? 2 : 4).entries()) { try { const c = window.Race3D.parked(id, ride, false, paint), k = i % 2 ? 1 : -1, r = Math.floor(i / 2); c.position.set(k * (o.half + 2.2 + r * 3.4), 0, -2.4 + r * 0.7); c.rotation.y = -HP + k * (0.62 + r * 0.1); c.scale.setScalar(1.05); g.add(c); cars.push(c); } catch (e) {} }
  return { group: g, open: { p: [[-26, 13, 40], [-8, 4.6, 20]], q: [[2, 3.4, -4], [0, 2.6, 0]], f: [46, 40] }, party: { p: [[8, 5, 19], [22, 11, 34]], q: [[0, 3.6, 0], [-1, 7, -12]], f: [42, 48] }, sky: { at: [0, 11, -40], wide: 46, size: 1.5 }, light: { bg: '#ffc995', fog: ['#ffd9b0', 24, 95], sky: '#dcecff', ground: '#a88b6a', amb: 1.75, key: '#ffe2b4', keyK: 2.5, keyAt: [7, 11, 10], rim: '#ffb06a', rimK: 1.6, beam: '#fff0c0', beamK: 0.42 },
    update(t, s) { cr.tick(t, s.calm ? 0.4 : s.joy); fl.tick(s.calm ? 1 : t * 0.48 /* as calm as the flags of 13 Universe (land-light.js, CLOTH) */); bt.tick(s.calm ? 1 : t); dome.rotation.y = 0.55 + (s.calm ? 0 : t * 0.0012); bal.forEach((b, i) => { const u = b.userData, q = s.calm ? 0 : t; b.position.set(u[0] + Math.sin(q * 0.13 + i * 2) * 2.2, u[1] + Math.sin(q * 0.4 + i) * 0.6, u[2]); b.rotation.y = q * 0.1 + i; }); },
    lighter() { base.receiveShadow = false; bal[3].visible = false; } };
}
/* ---------- Fast & Victorious: in the place that was raced ----------
   The owner, 26 Dec 2026 (yes to "should it stand in the place you just raced, like on the beach or in the city?"). The start
   line of the track's own world (race-tracks/<id>.js, line()), in the light in which the race ended; the arch, the
   flags of the day and those who watch on it. id: the track; to: how far along it the last stretch went (0 to 1); V: the page's own ?v= */
export async function raced(id, to, V) {
  const T = (await import('./race-tracks/' + id + '.js' + V)).default, { airOf } = await import('./race-air.js' + V); if (!await (await import('./race-world.js' + V)).loadWorld(id, false)) return null;   // it has to be here before the podium is made
  return async o => {
    const road = window.Race3D && Race3D.paper && T.road ? () => Race3D.paper(T.road) : undefined, at = await T.line({ grid: true, lite: o.lite, half: 13, front: o.front + 1.2, from: to, to, cars: [], sign: '', paper: road }), day = await finish({ ...o, world: true, wild: id === 'mountain' }), g = new THREE.Group(), l = at.light, night = new THREE.Color(l.bg).getHSL({}).l < 0.45;
    g.add(at.group, day.group); at.group.traverse(m => { if (m.isMesh && m.renderOrder === -1) m.receiveShadow = !o.lite; });   // the road takes the podium's shadow, or it seems to float
    const F = 40, [from, to_] = { city: [[-13, 9, 31], [13, 8.5, 29]], beach: [[-19, 10.5, 37], [17, 9.5, 33]] }[id] || [[-21, 12, 43], [19, 11, 37]];   // how far away the lens may go: no tower and no palm in its way
    return { group: g, air: s => airOf(s, at.air), end() { if (at.end) at.end(); }, night, raced: id,
      open: { p: [from, [-8, 4.8, 21]], q: [[2, 3.6, -4], [0, 2.6, 0]], f: [48, F] }, party: { p: [[8, 5.5, 20], to_], q: [[0, 3.4, 0], [-2, 6.5, -12]], f: [42, 50] }, sky: { at: [0, 12, -52], wide: 60, size: 2 },
      light: { bg: l.bg, fog: [l.fog[0], ...(l.reach || [46, 130])], far: l.far, sky: l.sky, ground: l.ground, amb: l.amb, key: l.key, keyK: l.keyK, keyAt: l.from || [5, 11, 13], rim: night ? '#9fb4ff' : '#fff3da', rimK: night ? 1.5 : 0.9, beam: '#fff0c0', beamK: night ? 0.42 : 0.16 },
      update(t, s) { at.update(t, { e: s.e, joy: s.joy, won: s.won, calm: s.calm }); day.update(t, s); }, lighter() { day.lighter(); } };
  };
}

/* ---------- Stamp the Word: the lantern festival ---------- */
const INK = ['#ffd24a', '#ff5a5f', '#4cc3ff', '#7de08a', '#ff9ad0'];
function sealTex(i) { // a stamped seal: ring, dots and a sign (star, dove, crown, heart, flame)
  return tex(256, 256, (c, W) => { const q = c; q.translate(128, 128); q.strokeStyle = q.fillStyle = '#fff'; q.lineWidth = 11; q.beginPath(); q.arc(0, 0, 112, 0, TAU); q.stroke(); q.lineWidth = 4; q.beginPath(); q.arc(0, 0, 94, 0, TAU); q.stroke(); for (let k = 0; k < 24; k++) { q.beginPath(); q.arc(Math.cos(k / 24 * TAU) * 103, Math.sin(k / 24 * TAU) * 103, 2.4, 0, TAU); q.fill(); }
    q.beginPath(); if (i % 5 === 0) { for (let k = 0; k < 10; k++) { const r = k % 2 ? 28 : 68, a = k / 10 * TAU - HP; q.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }
    else if (i % 5 === 1) { q.moveTo(0, 58); q.bezierCurveTo(-90, -4, -52, -72, 0, -30); q.bezierCurveTo(52, -72, 90, -4, 0, 58); }
    else if (i % 5 === 2) { q.moveTo(-62, 42); q.lineTo(-70, -34); q.lineTo(-32, 0); q.lineTo(0, -56); q.lineTo(32, 0); q.lineTo(70, -34); q.lineTo(62, 42); }
    else if (i % 5 === 3) { q.moveTo(-66, 8); q.quadraticCurveTo(-34, -8, -14, -10); q.quadraticCurveTo(-26, -56, -6, -66); q.quadraticCurveTo(14, -40, 22, -16); q.quadraticCurveTo(46, -34, 62, -14); q.lineTo(76, -6); q.lineTo(60, 0); q.quadraticCurveTo(48, 40, 2, 38); q.quadraticCurveTo(-30, 36, -66, 8); }
    else { q.moveTo(0, -70); q.bezierCurveTo(8, -26, 52, -14, 46, 24); q.bezierCurveTo(42, 62, -42, 62, -46, 24); q.bezierCurveTo(-48, -4, -22, -10, -18, -34); q.bezierCurveTo(-6, -24, -4, -14, -4, -8); q.bezierCurveTo(2, -26, 6, -48, 0, -70); }
    q.closePath(); q.fill(); });
}
export async function festival(o) {
  const g = new THREE.Group(), L = [], G = [], people = [], w = o.half + 2.6;
  const dome = sky([[0, '#0d1140'], [0.5, '#2a2a78'], [0.8, '#6a3f98'], [0.95, '#c85f94'], [1, '#ff9a78']], null, 0.9); g.add(dome);
  const gr = new THREE.Mesh(new THREE.CircleGeometry(70, 48).rotateX(-HP), new THREE.MeshLambertMaterial({ color: '#3c4a6e' })); gr.position.y = -0.36; g.add(gr);
  const star = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 4), new THREE.MeshBasicMaterial({ color: '#fff3d6', fog: false }), 150); { const q = new THREE.Object3D(); for (let i = 0; i < 150; i++) { const a = rnd(i) * TAU, b = 0.16 + rnd(i + 70) * 1.1; q.position.set(Math.cos(a) * Math.cos(b) * 84, Math.sin(b) * 84, Math.sin(a) * Math.cos(b) * 84); q.scale.setScalar(0.5 + rnd(i + 9) * 0.9); q.updateMatrix(); star.setMatrixAt(i, q.matrix); } } g.add(star);
  /* a round wooden stage with footlights */
  const R = w + 2.6; P(L, new THREE.CylinderGeometry(R, R + 0.15, 0.3, 64), v => v.y > 0.1 ? (Math.floor((v.x + 60) / 1.1) % 2 ? '#b9793f' : '#a96c36') : '#5b3420', [0, -0.16, 0], [0, 0, 0], [1, 1, 0.78]);
  const plank = tex(1024, 1024, (c, W, H) => { for (let i = 0; i < 24; i++) { const k = 0.86 + rnd(i) * 0.26; c.fillStyle = 'rgb(' + Math.round(196 * k) + ',' + Math.round(132 * k) + ',' + Math.round(76 * k) + ')'; c.fillRect(i * W / 24, 0, W / 24 + 1, H); c.fillStyle = 'rgba(60,30,14,.55)'; c.fillRect(i * W / 24, 0, 3, H); for (let j = 0; j < 3; j++) c.fillRect(i * W / 24, rnd(i * 3 + j) * H, W / 24, 3); } c.strokeStyle = 'rgba(255,214,120,.85)'; c.lineWidth = 12; c.beginPath(); c.arc(W / 2, H / 2, W * 0.46, 0, TAU); c.stroke(); });
  const deck = new THREE.Mesh(new THREE.CircleGeometry(R, 64).rotateX(-HP), new THREE.MeshLambertMaterial({ map: plank })); deck.scale.z = 0.78; deck.position.y = 0.0; deck.receiveShadow = !o.lite; g.add(deck);
  for (let i = 0; i < 34; i++) { const a = i / 34 * TAU; ball(G, 0.13, i % 2 ? '#ffe08a' : '#ffb25a', [Math.cos(a) * (R + 0.02), -0.06, Math.sin(a) * (R + 0.02) * 0.78], undefined, 8, 6); }
  /* striped tents and stalls round the back */
  const tent = (x, z, k, a, b) => { P(L, new THREE.CylinderGeometry(2.1 * k, 2.1 * k, 2.3 * k, 20, 1), stripes(10, a, b, x, z), [x, 1.15 * k - 0.3, z]); P(L, new THREE.ConeGeometry(2.65 * k, 2 * k, 20, 1), stripes(10, a, b, x, z), [x, 3.3 * k - 0.3, z]); ball(G, 0.2 * k, '#ffe79a', [x, 4.45 * k - 0.3, z]); box(G, 0.95 * k, 1.5 * k, 0.1, '#ffcf6a', [x, 0.75 * k - 0.3, z + 2.08 * k]); };
  [[-15.5, -12, 1.25, '#e8414f', '#fff3df'], [-9.5, -16, 1.4, '#2f8fe0', '#fff3df'], [9.5, -16.5, 1.35, '#f2b41f', '#fff3df'], [15.8, -11.5, 1.25, '#3fae6a', '#fff3df'], [-21, -5, 1.2, '#9a5fd0', '#fff3df'], [21, -4.5, 1.2, '#ff7a4a', '#fff3df']].forEach(a => tent(...a));
  for (let i = 0; i < 11; i++) ball(L, 9 + rnd(i) * 7, '#2b2f66', [(i - 5) * 13, -5, -40 - rnd(i + 4) * 8], [1.5, 0.8, 0.8], 16, 9);
  /* a big wheel of lights */
  const wh = new THREE.Group(), wl = [], wg = []; for (const z of [0.5, -0.5]) { P(wl, new THREE.TorusGeometry(6, 0.1, 6, 48), '#cfd6ff', [0, 0, z]); for (let i = 0; i < 12; i++) rod(wl, [0, 0, z], [Math.cos(i / 12 * TAU) * 6, Math.sin(i / 12 * TAU) * 6, z], 0.05, '#aab4ea', 5); } for (let i = 0; i < 48; i++) ball(wg, 0.14, INK[i % 5], [Math.cos(i / 48 * TAU) * 6.1, Math.sin(i / 48 * TAU) * 6.1, 0.55], undefined, 6, 5); wh.add(mesh(wl), mesh(wg, glow()));
  const cab = []; for (let i = 0; i < 12; i++) { const b = []; ball(b, 0.62, INK[i % 5], [0, -0.75, 0], [1, 0.75, 0.9], 12, 8); cone(b, 0.72, 0.45, '#fff3df', [0, -0.1, 0], undefined, 12); const m = mesh(b); wh.add(m); cab.push(m); } wh.position.set(-3.5, 7.4, -24); g.add(wh);
  for (const k of [1, -1]) rod(L, [-3.5 + k * 3.4, -0.4, -24.9], [-3.5, 7.4, -24.9], 0.2, '#8f98d6');
  /* townsfolk behind the stage */
  for (let r = 0; r < 4; r++) for (let i = 0; i < 26; i++) { const x = (i - 12.5) * 1.12 + (r % 2) * 0.5 + (rnd(i + r * 40) - 0.5) * 0.4; people.push([x, -0.36 + r * 0.42, -R * 0.78 - 1.3 - r * 1.15, 0]); } for (let r = 1; r < 4; r++) box(L, 31, 0.42 * r, 1.15, '#4c4a80', [0, -0.36 + 0.21 * r, -R * 0.78 - 1.35 - r * 1.15]);
  for (const k of [1, -1]) for (let i = 0; i < 9; i++) people.push([k * (R + 1 + (i % 3) * 1.05), -0.36, -5 + Math.floor(i / 3) * 1.3, -k * 0.9]);
  box(L, 32, 0.12, 0.12, '#ffd24a', [0, 0.62, -R * 0.78 - 0.55]); for (let i = 0; i < 15; i++) rod(L, [(i - 7) * 2.2, -0.36, -R * 0.78 - 0.55], [(i - 7) * 2.2, 0.72, -R * 0.78 - 0.55], 0.06, '#f4f1e8', 6);
  /* strings of lanterns and pennants from masts */
  const masts = [[-R - 1.2, -4.8], [R + 1.2, -4.8], [-R - 3.4, 3.4], [R + 3.4, 3.4]], LP = [], B = [];
  for (const [x, z] of masts) { rod(L, [x, -0.36, z], [x, 7.6, z], 0.12, '#f4f1e8', 8); ball(G, 0.24, '#ffe79a', [x, 7.75, z]); }
  for (const [a, b, sag, n] of [[0, 1, 1.7, 22], [2, 0, 1.0, 9], [1, 3, 1.0, 9]]) for (let i = 1; i < n; i++) { const k = i / n, x = lerp(masts[a][0], masts[b][0], k), z = lerp(masts[a][1], masts[b][1], k), y = 7.5 - Math.sin(k * Math.PI) * sag; if (i % 2) LP.push([x, y - 0.3, z, i]); else B.push([x, y, z, a === 0 && b === 1 ? 0 : 1.2, 0.62, 0.75, INK[(i / 2) % 5]]); }
  for (const [a, b, sag] of [[0, 1, 1.7], [2, 0, 1.0], [1, 3, 1.0]]) { let p = null; for (let i = 0; i <= 14; i++) { const k = i / 14, q = [lerp(masts[a][0], masts[b][0], k), 7.5 - Math.sin(k * Math.PI) * sag, lerp(masts[a][1], masts[b][1], k)]; if (p) rod(L, p, q, 0.025, '#e9e4d6', 4); p = q; } }
  const lan = new THREE.InstancedMesh(new THREE.SphereGeometry(0.26, 12, 9), new THREE.MeshBasicMaterial(), LP.length), dm = new THREE.Object3D(), cc = new THREE.Color(); LP.forEach((p, i) => lan.setColorAt(i, cc.set(['#ffb347', '#ff7a6b', '#ffe08a', '#ffa0c8'][i % 4]))); g.add(lan);
  const bt = flags(B, true); g.add(bt); const deckM = mesh(L, null, !o.lite); g.add(deckM, mesh(G, glow())); const cr = crowd(o.lite ? people.filter((p, i) => i % 2 === 0) : people, ['#5a4a9a', 0.45]); g.add(cr);
  /* paper lanterns rising into the night */
  const rise = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.22, 0.55, 8), new THREE.MeshBasicMaterial({ color: '#ffb45c' }), 18); rise.frustumCulled = false; g.add(rise);
  /* the giant stamps: each comes down, prints its mark, and the mark bursts in the sky */
  const T0 = o.first / 1000, N = o.lite ? 3 : 4, ST = [];
  for (let i = 0; i < N; i++) { const s = [], col = INK[i], k = i % 2 ? 1 : -1, r = Math.floor(i / 2); P(s, slab(2.7, 0.55, 2.0, 0.2), '#8a5636', [0, 0.32, 0]); P(s, slab(2.5, 0.3, 1.8, 0.18), col, [0, 0, 0]); const pr = [[0.001, 0.86], [0.55, 0.86], [0.34, 1.5], [0.3, 2.0], [0.62, 2.55], [0.66, 2.95], [0.42, 3.3], [0.001, 3.38]].map(a => new THREE.Vector2(a[0], a[1])); P(s, new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(24), 24), '#c98a50'); P(s, new THREE.TorusGeometry(0.45, 0.09, 8, 24), '#ffd24a', [0, 1.02, 0], [HP, 0, 0]);
    const m = mesh(s); m.castShadow = !o.lite; g.add(m); const t = sealTex(i), mk = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1).rotateX(-HP), new THREE.MeshBasicMaterial({ map: t, color: col, transparent: true, depthWrite: false, opacity: 0 })); const x = k * (o.half + 2.5 + r * 3.3), z = r ? -0.6 : -3.3; mk.position.set(x, 0.03, z); g.add(mk);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, color: col, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); g.add(b); ST.push({ m, mk, b, x, z, k, i, r }); }
  const SP = 14, spk = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 6, 5), new THREE.MeshBasicMaterial({ fog: false }), SP * N); spk.frustumCulled = false; for (let i = 0; i < SP * N; i++) spk.setColorAt(i, cc.set(INK[Math.floor(i / SP)])); g.add(spk);
  const other = Object.keys(o.marks).filter(p => +p !== 1).map(p => o.marks[p] / 1000).sort((a, b) => a - b), PER = 2.6;
  const thump = (i, s) => { // seconds since stamp i last came down (or -seconds until it does)
    const start = T0 + 0.1 + i * 0.42; if (s >= start - 0.6) { const u = s - start; return u < PER - 0.6 && u >= -0.6 ? u : ((u + 0.6) % PER) - 0.6; }
    if (other[i] !== undefined) return s - other[i] - 0.05; return -9; };
  return { group: g, night: true, open: { p: [[-24, 14, 38], [-7, 4.6, 20]], q: [[2, 4, -4], [0, 2.8, 0]], f: [46, 40] }, party: { p: [[7, 4, 19], [20, 12, 36]], q: [[0, 4.4, 0], [0, 8, -12]], f: [42, 50] }, sky: { at: [0, 13, -34], wide: 40, size: 1.1 }, light: { bg: '#3a2f74', fog: ['#4a3a80', 38, 110], sky: '#a9b0ff', ground: '#8a5a50', amb: 1.5, key: '#ffe0b0', keyK: 2.5, keyAt: [4, 11, 10], rim: '#a78bff', rimK: 2.2, beam: '#fff0c8', beamK: 0.6 },
    update(t, s) {
      const q = s.calm ? 3 : t, sec = s.calm ? T0 + 0.6 : s.e / 1000; cr.tick(t, s.calm ? 0.4 : s.joy); bt.tick(q); wh.rotation.z = q * 0.12; cab.forEach((c, i) => { const a = i / 12 * TAU; c.position.set(Math.cos(a) * 6, Math.sin(a) * 6, 0); c.rotation.z = -q * 0.12 + Math.sin(q + i) * 0.08; });
      LP.forEach((p, i) => { dm.position.set(p[0] + Math.sin(q * 1.1 + i) * 0.06, p[1], p[2] + Math.sin(q * 0.9 + i) * 0.1); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1.18, 1); dm.updateMatrix(); lan.setMatrixAt(i, dm.matrix); }); lan.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 18; i++) { const k = (q * 0.035 + rnd(i)) % 1; dm.position.set((rnd(i + 3) - 0.5) * 50 + Math.sin(q * 0.4 + i) * 0.8, 1 + k * 26, -16 - rnd(i + 5) * 14); dm.rotation.set(0, 0, Math.sin(q * 0.7 + i) * 0.1); dm.scale.setScalar(1.2 * Math.min(1, (1 - k) * 5)); dm.updateMatrix(); rise.setMatrixAt(i, dm.matrix); } rise.instanceMatrix.needsUpdate = true;
      for (const a of ST) { const u = thump(a.i, sec); let y = 5.2 + Math.sin(q * 1.3 + a.i * 2) * 0.25, tl = 0.12 * a.k; if (u > -0.6 && u < 0) { const k = 1 + u / 0.6; y = lerp(y, 6.3, ease(k / 0.45)); if (k > 0.45) { y = lerp(6.3, 0.16, Math.pow((k - 0.45) / 0.55, 2.6)); tl *= 1 - (k - 0.45) / 0.55; } } else if (u >= 0 && u < 0.35) { y = 0.16; tl = 0; } else if (u >= 0.35 && u < 1.3) { const k = ease((u - 0.35) / 0.95); y = lerp(0.16, y, k); tl *= k; }
        a.m.position.set(a.x, y, a.z); a.m.rotation.set(0.05, a.k * -0.3, tl); a.m.scale.set(1, u >= 0 && u < 0.35 ? 1 - 0.16 * Math.exp(-u * 12) * Math.cos(u * 30) : 1, 1);
        a.mk.material.opacity = u >= 0 ? 0.95 * clamp((PER - 0.6 - u) / 0.5, 0, 1) : 0; const v = u - 0.12, on = v > 0 && v < 1.7 && sec > T0 - 0.2, sz = on ? 7.2 * easeOut(v / 0.5) * (1 + v * 0.08) : 0.001, bx = a.x * 1.15 + a.k * 1.2, by = 8.6 + (a.r ? 1.8 : 0) + easeOut(v / 0.5) * 1.8, bz = -13;
        a.b.visible = on; if (on) { a.b.position.set(bx, by, bz); a.b.scale.setScalar(sz); a.b.quaternion.copy(s.cam.quaternion); a.b.rotateZ(0.2 * a.k); a.b.material.opacity = clamp((1.7 - v) / 1.1, 0, 1); }
        for (let j = 0; j < SP; j++) { const an = j / SP * TAU, r = on ? easeOut(v / 0.7) * 5.2 : 0; dm.position.set(bx + Math.cos(an) * r, by + Math.sin(an) * r - (on ? v * v * 1.1 : 0), bz + 0.4); dm.rotation.set(0, 0, 0); dm.scale.setScalar(on ? 1.7 * clamp((1.6 - v) / 1.2, 0, 1) + 0.001 : 0.001); dm.updateMatrix(); spk.setMatrixAt(a.i * SP + j, dm.matrix); } }
      dm.scale.setScalar(1); spk.instanceMatrix.needsUpdate = true;
    }, lighter() { deckM.receiveShadow = false; rise.visible = false; } };
}
export const PLACES = { finish, festival };
