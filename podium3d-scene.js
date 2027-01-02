/* podium3d-scene.js: the winner podium as a 3D scene (loaded by podium3d.js).
   The owner, 25 Dec 2026: "make it like a scene where the models are animated
   and celebrated", with "a environment behind it".

   One podium, camera and timing for all three games; only the place behind it
   changes (podium3d-places.js). Rules it keeps:
     · everything is a function of the ceremony's own clock (e, in
       milliseconds), so every screen shows the same moment, a late joiner
       lands in the right one and a slow phone skips frames, not time;
     · people who share a place share a step, and in a team game nobody is
       singled out: no light, camera, size or place of their own;
     · nobody looks sad: everyone who isn't on a step comes to clap;
     · it ends on everybody: the steps sink away and all of them run in for
       one group picture, side by side in the order of their seats. */
import { THREE, TAU, HP, P, merge, slab, box, ball, cyl, paint, glow, tex, soft, beam, rnd, clamp, lerp, ease, easeOut, back, clearOf } from './podium3d-kit.js?v=2';
import { go, round, slow, fireworks, rising } from './podium3d-show.js?v=2.1170.0';
import { lens } from './lens.js?v=2.1170.0';

export const RISE = 0.5, BENCH = 0.85, ROW = 1.86;      // ROW: from one row of the picture to the next, so that a tail has room
const GAP = 1.78, HEIGHTS = { 1: 2.05, 2: 1.4, 3: 0.95 };
const TOP = { 1: '#ffd65c', 2: '#e3ebf5', 3: '#eba873' }, SIDE = { 1: '#e39a00', 2: '#93a4ba', 3: '#a85c2c' };

/* ---------- where everybody stands ---------- */
/* how far each row is moved sideways (in gaps), so that nobody stands right
   behind somebody: rows of an even split would line up without it */
function stagger(lens) {
  const s = []; let was = null;
  lens.forEach(n => { const half = ((n - 1) % 2) / 2, k = was !== null && half === was ? 0.5 : 0; s.push(k); was = (half + k) % 1; });
  const m = Math.max(...s) / 2; return s.map(k => k - m);
}
/* The chip's instructions are ready, and all it knows about them is asked now, while it answers: whatever shows only later
   (rain outside a window) would ask at its first picture, and a chip that is stuck by then would hold the whole page */
export const asked = all => { all = all || []; if (!all.every(p => p.isReady())) return false; for (const p of all) { p.getUniforms(); p.getAttributes(); } return true; };
/* somebody who runs to a row at the back is up on its bench before they reach it: 0 beside it, 1 over it */
export const onBench = (lay, x) => ease((lay.ow / 2 + 0.95 - Math.abs(x)) / 0.7);
export function plan(groups, others, team, narrow, order, most = 5) { // most: how many side by side before a second row begins
  const steps = [], spots = {};
  const size = n => { const cols = n <= most ? n : Math.ceil(n / 2), rows = n <= most ? 1 : 2; return { cols, rows, w: Math.max(2.5, cols * GAP + 0.75), d: rows === 1 ? 2.3 : 3.9 }; };
  const find = p => groups.filter(g => g.place === p)[0];
  const one = find(1), s1 = size(one ? one.ids.length : 1);
  const add = (g, x, z, s) => {
    const h = team && g.place === 1 ? 2.5 : team ? 0.55 : HEIGHTS[g.place]; steps.push({ place: g.place, x, z, w: s.w, d: s.d, h, rows: s.rows });
    const sh = stagger(s.rows > 1 ? [s.cols, g.ids.length - s.cols] : [1]);
    g.ids.forEach((id, i) => {
      const r = Math.floor(i / s.cols), inRow = r === 0 ? Math.min(s.cols, g.ids.length) : g.ids.length - s.cols, c = i % s.cols;
      /* the row behind stands in the gaps of the row in front, which leaves room behind it for a long tail */
      spots[id] = { place: g.place, x: x + (c - (inRow - 1) / 2 + sh[r]) * GAP, y: h + (s.rows > 1 ? r * RISE : 0), z: z + (s.rows === 1 ? 0.1 : r === 0 ? s.d / 2 - 0.92 : -s.d / 2 + 0.95), i, n: g.ids.length, lift: r };
    });
  };
  if (one) add(one, 0, 0, s1);
  if (team) { const g = find(2); if (g) { const s = size(g.ids.length); add(g, 0, s1.d / 2 + s.d / 2 + 0.05, s); } }
  else { const a = find(2), b = find(3); if (a) { const s = size(a.ids.length); add(a, -(s1.w + s.w) / 2, 0, s); } if (b) { const s = size(b.ids.length); add(b, (s1.w + s.w) / 2, 0, s); } }
  let x0 = Infinity, x1 = -Infinity, front = 0;
  for (const s of steps) { x0 = Math.min(x0, s.x - s.w / 2); x1 = Math.max(x1, s.x + s.w / 2); front = Math.max(front, s.z + s.d / 2); }
  others.forEach((id, i) => { const side = i % 2 ? 1 : -1, k = Math.floor(i / 2); spots[id] = { place: 0, x: side > 0 ? x1 + 1.0 + k * (narrow ? 0.45 : 1.05) : x0 - 1.0 - k * (narrow ? 0.45 : 1.05), y: 0, z: 1.5 + k * (narrow ? 1.8 : 1.42), side, i, n: others.length, turn: -side * 0.85 }; });
  /* the group picture: rows by seat, the row behind in the gaps */
  const all = order || Object.keys(spots), per = all.length <= most ? all.length : narrow && all.length > 6 ? 4 : Math.ceil(all.length / 2), rows = [];
  for (let i = 0; i < all.length; i += per) rows.push(all.slice(i, i + per));
  const one_ = {}, shift = stagger(rows.map(r => r.length)); let ow = 0;
  rows.forEach((r, j) => r.forEach((id, i) => { const x = (i - (r.length - 1) / 2 + shift[j]) * 1.5; ow = Math.max(ow, Math.abs(x)); one_[id] = { x, z: (rows.length - 1) * ROW / 2 - j * ROW - (rows.length === 1 ? 0.07 * x * x : 0) + 0.6, y: j * BENCH }; }));
  let a = x0, b = x1; for (const id in spots) { a = Math.min(a, spots[id].x - 0.9); b = Math.max(b, spots[id].x + 0.9); }
  return { steps, spots, x0, x1, front, a, b, mid: (x0 + x1) / 2, one: one_, ow: ow * 2 + (rows.length > 1 ? 2.6 : 1.9), rows: rows.length };
}

/* ---------- each character's own way to celebrate ----------
   u = seconds since they landed. Feet stay the origin, except where the move
   turns the whole body: then it turns about the body's middle (rx, ry, rz).
   Returned pose and face go to the character itself. Each one is a loop, so
   the party goes on for as long as the page does. */
const hop = (u, len, h) => { const k = (u % len) / len; return h * 4 * k * (1 - k); };
const seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
export const PARTY = {
  dolphin: { len: 4, at(u) { // Finn: a high backflip, then a sway on his tail
    if (u < 1.1) { const k = u / 1.1; return { y: 2.5 * 4 * k * (1 - k) * 0.82, rx: -TAU * ease(seg(u, 0.1, 1.0)), pose: 'cheer', face: 'excited', splash: u > 0.95 || u < 0.12 }; }
    return { y: Math.abs(Math.sin((u - 1.1) * 5.4)) * 0.18, rz: Math.sin((u - 1.1) * 5.4) * 0.16, ry: Math.sin((u - 1.1) * 2.7) * 0.35, pose: u < 2.7 ? 'wave' : 'cheer', face: 'laughing' }; } },
  wombat: { len: 4, at(u) { // Wommy: a stomping hip dance and one proud spin
    if (u < 1.7 || u > 2.8) { const s = Math.sin(u * 7.5); return { y: Math.abs(s) * 0.22, x: s * 0.2, rz: -s * 0.2, ry: s * 0.3, pose: 'cheer', face: 'happy' }; }
    const k = seg(u, 1.7, 2.8); return { y: 0.9 * 4 * k * (1 - k), ry: TAU * ease(k), pose: 'jump', face: 'excited' }; } },
  turtle: { len: 4.6, at(u) { // Lumi: spins on her shell, legs in the air, and springs up
    const down = ease(seg(u, 0.1, 0.6)) - ease(seg(u, 2.3, 2.8)), sp = ease(seg(u, 0.4, 2.5));
    return { rx: -1.35 * down, y: -0.42 * down + hop(clamp(u - 2.4, 0, 0.7), 0.7001, 1.1), spin: TAU * 3 * sp, pose: 'cheer', face: u < 2.6 ? 'laughing' : 'happy', rz: u > 3.1 ? Math.sin(u * 6) * 0.1 : 0 }; } },
  cockatoo: { len: 4, at(u) { // Sunny: flutters up, bobbing his crest to the beat
    const up = ease(seg(u, 0, 0.7)) - ease(seg(u, 2.3, 3)); return { y: up * (1.25 + 0.18 * Math.sin(u * 9)), x: up * Math.sin(u * 3.1) * 0.3, rz: Math.sin(u * 3.1) * -0.18, rx: up ? 0.12 * Math.sin(u * 9) : 0.1 * Math.sin(u * 11), pose: u % 0.36 < 0.18 && up > 0.1 ? 'cheer' : up > 0.1 ? 'present' : 'cheer', face: 'excited', quick: true }; } },
  koala: { len: 4, at(u) { // Koda: a slow sway that bursts into a star jump
    if (u < 0.75) return { rz: Math.sin(u * 4.2) * 0.2, x: Math.sin(u * 4.2) * 0.12, pose: 'wave', face: 'happy' };
    const v = u - 0.75; return { y: hop(Math.min(v, 3.19), 0.8, 1.15), ry: Math.sin(v * 3.9) * 0.3, pose: 'jump', face: 'laughing' }; } },
  platypus: { len: 4, at(u) { // Paddy: turns round to drum his flat tail, then a jump back
    const a = ease(seg(u, 0.1, 0.5)) - ease(seg(u, 2, 2.5)), dr = Math.abs(Math.sin(u * 11)); return { ry: Math.PI * 0.78 * a, rx: a * (0.2 + 0.14 * dr), y: a * dr * 0.12 + hop(clamp(u - 2, 0, 0.7), 0.7001, 1.0) + (u > 2.8 ? Math.abs(Math.sin(u * 6)) * 0.22 : 0), pose: 'cheer', face: 'laughing' }; } },
  kookaburra: { len: 4, at(u) { // Kiki: laughs with her whole body, then flaps a turn
    if (u < 1.6 || u > 2.9) return { rx: -0.32 - 0.07 * Math.sin(u * 24), y: 0.06 * Math.abs(Math.sin(u * 12)), rz: Math.sin(u * 2.2) * 0.12, pose: 'present', face: 'laughing' };
    const k = seg(u, 1.6, 2.9); return { y: 1.0 * 4 * k * (1 - k), ry: TAU * ease(k), pose: 'cheer', face: 'excited' }; } },
  magpie: { len: 4.4, at(u) { // Maggie: one swoop round over the step, and a bow
    const k = ease(seg(u, 0, 2.1)), up = Math.sin(Math.PI * seg(u, 0, 2.1)); if (u < 2.1) return { x: Math.sin(TAU * k) * 1.0, z: (Math.cos(TAU * k) - 1) * 0.55, y: up * 1.7, ry: TAU * k, rz: -0.35 * up, rx: 0.3 * up, pose: 'cheer', face: 'excited' };
    const bow = ease(seg(u, 2.2, 2.6)) - ease(seg(u, 3.1, 3.5)); return { rx: 0.62 * bow, y: u > 3.5 ? Math.abs(Math.sin(u * 7)) * 0.2 : 0, pose: bow > 0.2 ? 'present' : 'wave', face: 'proud' }; } },
  kangaroo: { len: 4, at(u) { // Roo: three bounds, each higher, the last with a full turn
    const h = [0.8, 1.4, 2.3], d = [0.62, 0.78, 1.0]; let a = 0; for (let i = 0; i < 3; i++) { if (u < a + d[i]) { const k = (u - a) / d[i]; return { y: h[i] * 4 * k * (1 - k), ry: i === 2 ? TAU * ease(k) : (i ? -0.25 : 0.25), rx: -0.1, pose: 'jump', face: 'excited' }; } a += d[i]; }
    return { rz: Math.sin(u * 7) * 0.12, y: Math.abs(Math.sin(u * 7)) * 0.16, pose: 'cheer', face: 'laughing' }; } },
  wallaby: { len: 3.6, at(u) { // Wally: a quick hop dance, side, side, spin
    const b = 0.45, i = Math.floor(u / b), k = (u % b) / b, xs = [0, -0.34, 0.34, 0, 0, 0, -0.34, 0.34, 0]; const spin = i === 3 || i === 4;
    return { x: lerp(xs[i] || 0, xs[i + 1] || 0, ease(k)), y: 0.5 * 4 * k * (1 - k) * (spin ? 1.5 : 1), ry: spin ? TAU * ease((u - 3 * b) / (2 * b)) : ((xs[i + 1] || 0) - (xs[i] || 0)) * 0.7, pose: i % 2 ? 'jump' : 'cheer', face: 'happy' }; } }
};
const KNOWN = id => PARTY[id] ? id : 'dolphin';

/* ---------- the camera ---------- */
const FOV = 34, TAN = Math.tan(FOV * Math.PI / 360);
function fit(w, h, asp) { return Math.max(h / 2 / TAN, w / 2 / (TAN * asp)); }

/* The film of a podium: pure numbers, so that tests/flights.mjs can fly it. at: when each place is shown, open and party: the place's own
   two flights ({ p: [from, to], q: [looks at], f: [how wide] }), asp: the picture's shape */
export function film({ lay, at, marks, asp, team, others, open, party, calm }) {
  const S = [], first = at[1], top = p => lay.steps.filter(s => s.place === p)[0] || { x: 0, h: 1.5, w: 3, z: 0, d: 2 }, F = 34, far = (w, h) => fit(w, h, asp), mid = lay.mid, span = lay.x1 - lay.x0, total = lay.b - lay.a;
  const fly = v => go(v.p[0], v.p[1], v.q[0], v.q[1], v.f[0], v.f[1]), one = top(1), whole = Math.max(far(span + 1.2, 5.6), 6);
  S.push({ name: 'the place from far', at: -1e9, f: open && !calm ? fly(open) : round([mid, 3, 0], [mid, 2.2, 0], [far(Math.min(total, span + 3) + 1.2, 6) * 1.7, whole * 1.05], [0.7, 0.12], [0.5, 0.1], F) });
  marks.forEach(p => { const s = top(p), t0 = at[p], sd = team ? 0 : p === 2 ? 1 : p === 3 ? -1 : 0;
    if (p !== 1) { S.push({ name: 'place ' + p, at: t0 - 620, f: round([s.x, s.h + 0.95, s.z], [s.x, s.h + 0.95, s.z], [far(s.w + 1.1, 4.4) * 1.05, far(s.w + 1.1, 4.4) * 0.97], [sd * 0.5 + (sd ? 0 : -0.2), sd * 0.24 + (sd ? 0 : 0.12)], [-0.02, 0.03], F) }); return; }
    if (marks.length > 1) S.push({ name: 'the wait', at: t0 - 1250, f: round([mid * 0.5 + s.x * 0.5, 2.3, 0], [s.x, s.h + 1.0, s.z], [whole * 1.02, whole * 0.86], [-0.16, -0.08], [0.02, -0.03], F) });
    const d = far(s.w + 1.0, 5.1); S.push({ name: 'they are there', at: t0 - 60, f: round([s.x, s.h + 1.35, s.z], [s.x, s.h + 1.35, s.z], [d * 0.98, d * 1.14], [-0.42, 0.18], [team ? 0.06 : -Math.min(0.1, (s.h + 0.7) / d), team ? 0.16 : 0.05], F) }); });
  /* along the faces of all who stand on the steps, from the lowest end to the other, the same speed past everybody */
  const l = lay.steps.reduce((a, s) => s.x < a.x ? s : a, one), r = lay.steps.reduce((a, s) => s.x > a.x ? s : a, one), both = team && lay.steps.length > 1, z = lay.front + (both ? 5.6 : 3.6), side = team ? [[-Math.max(1, one.w / 2 - 1.4), one], [Math.max(1, one.w / 2 - 1.4), one]] : [[r.x, r], [l.x, l]], hi = q => q[1].h + (q[1].rows > 1 ? 1.7 : 1.4) - (both ? 0.75 : 0);   // two teams: both of them, one behind the other
  S.push({ name: 'along the faces', at: first + 2300, f: go([side[0][0], hi(side[0]) + 0.35, z], [side[1][0] * 0.9, hi(side[1]) + 0.45, z], [side[0][0], hi(side[0]) - 0.15, 0], [side[1][0] * 0.9, hi(side[1]) - 0.1, 0], asp < 1.05 ? 48 : 40) });
  S.push({ name: 'the whole place celebrates', at: first + 3900, party: 1, f: party ? fly(party) : round([mid, 2.4, 0], [mid, 4, 0], [whole * 1.1, whole * 1.9], [0.3, 0.5], [0.12, 0.3], F) });
  const g = 0.42 * (lay.rows - 1), wide = Math.max(far(lay.ow, 3.5 + (lay.rows - 1) * 0.95), 6.5), up = 0.07 + (lay.rows - 1) * 0.09;
  S.push({ name: 'everyone together', at: first + ONE, one: 1, d: 3600, f: calm ? round([0, 1.12 + g, 0], [0, 1.12 + g, 0], [wide, wide], [0, 0], [up, up], F) : round([0, 1.5 + g, 0], [0, 1.12 + g, 0], [wide * 1.28, wide], [-0.2, 0], [up + 0.15, up], F) });
  return S;
}

/* after the winner lands (ms): the others come, everyone runs in, the picture. In between: along the faces, and the
   whole place */
export const CROWD = 700, ONE = 5800, PHOTO = 7200;

export async function make(o) {
  const calm = !!o.calm, lite = !!o.lite;
  const gl = window.TPGL.renderer('podium' + (lite ? 0 : 1), canvas => new THREE.WebGLRenderer({ canvas, antialias: !lite, powerPreference: 'high-performance' })), canvas = gl.domElement;
  let px = Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 2);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 0.3, 220), glass = lite || calm ? null : lens(gl);
  if (!lite) { gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; }
  let W = 1, H = 1, asp = 1.6, dead = false;

  const first = o.sched.revealAt[1], marks = Object.keys(o.sched.revealAt).map(Number).sort((a, b) => o.sched.revealAt[a] - o.sched.revealAt[b]);
  const lay = plan(o.groups, o.others, !!o.team, o.narrow, o.order);
  const crowdAt = first + CROWD, oneAt = first + ONE, photoAt = first + PHOTO;
  const total = lay.b - lay.a;

  /* the place */
  const place = await o.place({ lite, calm, span: lay.x1 - lay.x0, half: Math.max(lay.x1, -lay.x0), front: lay.front, first, marks: o.sched.revealAt, cars: o.cars || [], sign: o.sign || '' });
  const gone = () => dead || !!(o.gone && o.gone());   // they went on while this was being built: nothing more is made
  if (gone()) { if (place.end) place.end(); window.TPGL.free(gl); return null; }
  scene.add(place.group);
  gl.localClippingEnabled = !!place.clip;   // a room is open on the camera's side
  const li = place.light;
  scene.background = new THREE.Color(li.bg); if (li.fog) scene.fog = new THREE.Fog(li.fog[0], li.fog[1], li.fog[2]); if (li.far) cam.far = li.far; if (place.air) place.air(scene);
  scene.add(new THREE.HemisphereLight(li.sky, li.ground, li.amb));
  const key = new THREE.DirectionalLight(li.key, li.keyK); key.position.set(...li.keyAt); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(li.rim, li.rimK); rim.position.set(-li.keyAt[0] * 0.8, 7, -9); scene.add(rim);
  if (!lite) { key.castShadow = true; key.shadow.mapSize.set(1024, 1024); const s = key.shadow.camera, r = Math.max(8, total / 2 + 2); s.left = -r; s.right = r; s.top = r; s.bottom = -r; s.far = 50; key.shadow.bias = -0.0008; key.shadow.normalBias = 0.05; }

  /* the steps, each with its number and a laurel of its colour */
  const steps = {};
  for (const s of lay.steps) {
    const g = new THREE.Group(), L = [], c = s.place;
    P(L, slab(s.w - 0.04, s.h, s.d, 0.16), v => v.y > s.h - 0.07 ? TOP[c] : new THREE.Color(SIDE[c]).lerp(new THREE.Color(TOP[c]), clamp(v.y / s.h, 0, 1) * 0.55));
    P(L, slab(s.w - 0.04, 0.12, s.d + 0.1, 0.18), '#fff6dc', [0, s.h - 0.2, 0]);
    if (s.rows > 1) P(L, slab(s.w - 0.3, RISE, s.d / 2 - 0.12, 0.14), v => v.y > s.h + RISE - 0.07 ? TOP[c] : SIDE[c], [0, s.h, -s.d / 4]);
    const nh = Math.min(1.25, s.h * 0.74), nt = tex(256, 256, (x, w) => { x.font = '400 220px Bangers, "Black Han Sans", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 26; x.strokeStyle = '#101318'; x.strokeText(String(c), 122, 138); x.fillStyle = '#fffdf4'; x.fillText(String(c), 122, 138); });
    const m = new THREE.Mesh(merge(L), paint()); m.castShadow = m.receiveShadow = !lite; g.add(m);
    if (s.h > 0.7) { const n = new THREE.Mesh(new THREE.PlaneGeometry(nh, nh), new THREE.MeshBasicMaterial({ map: nt, transparent: true })); n.position.set(0, (s.h - 0.2) / 2, s.d / 2 + 0.035); g.add(n); }
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48).rotateX(-HP), new THREE.MeshBasicMaterial({ color: c === 1 ? '#fff0a8' : '#ffffff', transparent: true, depthWrite: false })); ring.position.y = s.h + 0.04; g.add(ring);
    g.position.set(s.x, 0, s.z); scene.add(g); steps[c] = { g, ring, s };
  }

  /* low benches for the picture, so the rows behind can be seen */
  const bench = new THREE.Group(); scene.add(bench); bench.visible = false;
  if (lay.rows > 1) { const L = []; for (let j = 1; j < lay.rows; j++) P(L, slab(lay.ow - 0.6, BENCH * j, 1.45, 0.14), v => v.y > BENCH * j - 0.07 ? '#fff3d8' : '#d9b88a', [0, 0, (lay.rows - 1) * ROW / 2 - j * ROW + 0.55]); const m = new THREE.Mesh(merge(L), paint()); m.receiveShadow = !lite; bench.add(m); }

  /* the people */
  const actors = [], everyone = [];
  o.groups.forEach(g => g.ids.forEach(id => everyone.push(id))); o.others.forEach(id => everyone.push(id));
  const shadowT = soft('rgba(8,10,24,.6)', 0.1), shadowM = new THREE.MeshBasicMaterial({ map: shadowT, transparent: true, depthWrite: false }), shadowG = new THREE.PlaneGeometry(2, 1.7).rotateX(-HP);
  await Promise.all(everyone.map(async (id, i) => {
    const who = o.people[id], sp = lay.spots[id];
    const c = await o.character(who.avatarId, { detail: lite || everyone.length > 6 && sp.place === 0 ? 'light' : 'full', seed: id, calm, shadows: !lite, look: who.look });
    if (gone()) { c.dispose && c.dispose(); return; }
    const out = new THREE.Group(), turn = new THREE.Group(), inn = new THREE.Group(), blob = new THREE.Mesh(shadowG, shadowM);
    out.add(turn); turn.position.y = 0.95; turn.add(inn); inn.position.y = -0.95; inn.add(c.root); scene.add(out, blob);
    if (o.dress) try { o.dress(c); } catch (x) { console.warn('podium3d', x); }   // clothes of the place
    if (!lite) c.root.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = false; } });
    actors.push({ id, c, sp, out, turn, inn, blob, kind: KNOWN(who.avatarId), pose: '', face: '', i, h: c.height || 2, at: new THREE.Vector3() });
  }));
  if (gone()) { dispose(); return null; }
  actors.sort((a, b) => a.i - b.i);

  /* lights that search, then find the winners */
  const spots = [-1, 1].map(k => { const b = beam(0.12, 1.5, 11, li.beam || '#fff3cc', 0); b.position.set(k * 6.5, 10, 2.5); scene.add(b); return b; });
  /* confetti: thrown up from both sides, then drifting down */
  const CN = calm ? 0 : lite ? 90 : 260, cols = place.paper || ['#ffd24a', '#1fa2f5', '#ffffff', '#e8372a', '#7de0b1', '#ff8ac0'];
  const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), Math.max(1, CN)), dm = new THREE.Object3D(), cc = new THREE.Color();
  conf.frustumCulled = false; conf.visible = false; for (let i = 0; i < CN; i++) conf.setColorAt(i, cc.set(cols[i % 6])); scene.add(conf);
  function confetti(u) { // u = seconds since the winner landed
    conf.visible = CN > 0 && u > 0; if (!conf.visible) return;
    const clear = clearOf(cam, actors.filter(a => a.out.visible).map(a => ({ x: a.out.position.x, y: a.out.position.y, z: a.out.position.z, h: a.h })));
    for (let i = 0; i < CN; i++) {
      const s = i % 2 ? 1 : -1, d = rnd(i) * 0.25, late = i % 3 === 0; let x, y, z;
      if (!late && u < 7) { const v = Math.max(0, u - d), k = 1.5, f = (1 - Math.exp(-k * v)) / k; x = s * (lay.x1 - lay.mid + 1.6) + lay.mid - s * f * (3 + rnd(i + 5) * 10); y = 0.4 + f * (12 + rnd(i + 9) * 11) - v * v * 0.16 - v * 1.5; z = 1.5 + f * (rnd(i + 3) - 0.6) * 9; if (y < 0.05) y = -5; }
      else { const len = 6 + rnd(i) * 3, v = (u + rnd(i + 2) * len) % len; x = lay.mid + (rnd(i + 4) - 0.5) * (total + 8); y = 10 - v * 1.75; z = (rnd(i + 6) - 0.55) * 11 + 2; if (y < 0.03 || v > u + 0.01) y = -5; }
      dm.position.set(x + Math.sin(u * 2 + i) * 0.18, y, z); dm.rotation.set(u * (2 + rnd(i) * 4) + i, u * 1.7 + i, i); dm.scale.setScalar(Math.max(1e-4, clear(dm.position))); dm.updateMatrix(); conf.setMatrixAt(i, dm.matrix);
    }
    dm.scale.setScalar(1);
    conf.instanceMatrix.needsUpdate = true;
  }
  /* droplets for a dolphin's landing */
  const dropN = actors.some(a => a.kind === 'dolphin' && a.sp.place === 1) && !calm ? 26 : 0, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 6, 5), new THREE.MeshBasicMaterial({ color: '#c9f1ff' }), Math.max(1, dropN)); drops.frustumCulled = false; drops.visible = false; scene.add(drops);

  /* and what fills the sky when the whole place is seen */
  const up = new THREE.Group(); scene.add(up); up.visible = false; let works = null, rise = null;
  if (place.sky && !calm) { const [sx, sy, sz] = place.sky.at, w = place.sky.wide; if (place.night) { works = fireworks(Array.from({ length: lite ? 6 : 11 }, (_, i) => [sx + (rnd(i * 5 + 2) - 0.5) * w * 1.6, sy + rnd(i * 5 + 3) * w * 0.4, sz + (rnd(i * 5 + 4) - 0.5) * w * 0.5, w * (0.16 + 0.1 * rnd(i * 5))]), cols, lite); up.add(works); }
    rise = rising(lite ? 24 : 54, [sx, 1, sz + w * 0.3], [w * 2, w * 0.8, w * 0.9], place.sky.size, place.night ? 'lantern' : 'balloon', place.night ? ['#ff9a3c', '#ff7a4a', '#ffc25a'] : cols); up.add(rise); }
  const at = p => o.sched.revealAt[p], V = new THREE.Vector3(), W1 = new THREE.Vector3();
  const topOf = p => { const s = steps[p] && steps[p].s; return s ? s : { x: 0, h: 1.5, w: 3, z: 0, d: 2 }; };
  W1.set(topOf(1).x, topOf(1).h + 1.3, topOf(1).z);

  /* the shots, one cut after the other (the owner, 26 Dec 2026, of the endings: "more dramatic, triumphant, and longer", "different
     scenes"): the place from far · each of those who come up · the wait · the winners · along the faces · the whole place · everyone.
     In a team nobody gets a picture of their own: every shot holds a whole team, or goes past everybody at the same speed. */
  let shots = [];
  function direct() {
    shots = film({ lay, at: o.sched.revealAt, marks, asp, team: !!o.team, others: o.others.length, open: place.open, party: place.party, calm });
  }
  direct();
  let lastShot = null;
  function camera(e) {
    let i = 0; while (i + 1 < shots.length && e >= shots[i + 1].at) i++;
    const s = shots[i], end = s.d || (shots[i + 1] ? shots[i + 1].at - Math.max(s.at, 0) : 9e9), c = s.f(clamp((e - Math.max(s.at, 0)) / end, 0, 1), e); lastShot = s;
    cam.position.set(c.p[0], Math.max(0.5, c.p[1]), c.p[2]); if (!calm) { const u = e - first; if (u > 100 && u < 520) cam.position.y += Math.sin(u * 0.09) * 0.07 * (1 - u / 520); }   // the landing shakes the ground
    if (cam.fov !== c.f) { cam.fov = c.f; cam.updateProjectionMatrix(); } cam.lookAt(V.set(...c.q));
  }

  const LAND = 170; // the winner lands a breath after the drum roll ends
  function actor(a, e, T, dt) {
    const s = a.sp, t0 = s.place ? at(s.place) : crowdAt + 900 + a.sp.i * 80; let x = s.x, y = s.y, z = s.z, rx = 0, ry = s.turn || 0, rz = 0, spin = 0, sq = 1, pose = 'cheer', face = 'happy', on = true, wet = false;
    const stag = s.n > 1 ? s.i * Math.min(90, 420 / s.n) : 0;   // a group runs up together, a beat apart
    if (s.place === 1) {
      const land = t0 + LAND + stag - (s.n > 1 ? 200 : 0), k = (e - land + 620) / 620; on = k > 0;
      if (k < 1) { const q = Math.max(0, k); const behind = (steps[1] ? steps[1].s : s).d || 2.3; z = lerp(s.z - behind / 2 - 1.3 + (s.z < 0 ? 0.9 : 0), s.z, ease((q - 0.34) / 0.62)); y = lerp(-0.2, s.y, ease(q * 1.9)) + 1.7 * 4 * q * (1 - q) * 0.8;      /* up from behind the step and over its edge, not through it */ ry = -1.6 * (1 - ease(q)); pose = 'jump'; face = 'excited'; }
      else { const u = (e - land) / 1000, pt = PARTY[a.kind], v = u % (pt.len + 0.0001), room = s.n > 1 ? 0.12 : 1; let m;
        if (u < 0.35) m = { pose: 'cheer', face: 'excited' }; else m = pt.at(clamp(v, 0, pt.len));
        x += (m.x || 0) * room; z += (m.z || 0) * room; y += (m.y || 0) * (s.n > 1 ? 0.72 : 1); rx = (m.rx || 0) * (s.n > 1 && a.kind !== 'dolphin' && (a.kind !== 'turtle' || s.lift !== undefined && steps[s.place] && steps[s.place].s.rows > 1) ? 0.5 : 1); ry += m.ry || 0; rz = (m.rz || 0) * (s.n > 1 ? 0.5 : 1); spin = m.spin || 0; pose = m.pose; face = m.face; wet = m.splash; a.u = u;
        sq = 1 - 0.24 * Math.exp(-7 * u) * Math.cos(u * 17); }
    } else {
      const land = t0 + stag, k = (e - land + 900) / 900, from = s.place === 2 ? -1 : s.place === 3 ? 1 : s.side; on = k > 0;
      if (k < 1) { const q = Math.max(0, k); face = 'excited';
        if (s.place) { const X0 = s.x + from * 5.5, Xm = s.x + from * 2.1; if (q < 0.42) { const v = q / 0.42; x = lerp(X0, Xm, v); y = 0.8 * 4 * v * (1 - v); } else { const v = (q - 0.42) / 0.58; x = lerp(Xm, s.x, v); y = lerp(0, s.y, v) + (0.9 + s.y * 0.3) * 4 * v * (1 - v); } ry = -from * 1.1 * (1 - ease((q - 0.6) / 0.4)); z += (1 - q) * 1.1; pose = 'jump'; }
        else { x = lerp(s.x + from * 5, s.x, q); y = Math.abs(Math.sin(q * Math.PI * 3)) * 0.4; pose = 'cheer'; } }
      else { const u = (e - land) / 1000, r = rnd(a.i + 3), won = e > first + LAND; sq = 1 - 0.22 * Math.exp(-7 * u) * Math.cos(u * 17);
        /* clapping for whoever has just come up, a hop now and then */
        const w = (u * 0.9 + r * 4) % 4; if (u < 1.1 && s.place) { y += Math.abs(Math.sin(u * 5.8)) * 0.3 * (1 - u / 1.1); pose = 'cheer'; face = 'excited'; }
        else if (w < 1.2 && (won || !s.place)) { y += hop(w, 0.6, 0.42); pose = 'cheer'; face = 'laughing'; } else { pose = 'clap'; face = won && r > 0.5 ? 'excited' : 'happy'; rz = Math.sin(T * 3 + r * 6) * 0.05; }
        if (s.place && won) ry = (W1.x - s.x) * (o.team ? 0 : 0.09); }
    }
    const k1 = (e - oneAt + 160 - Math.min(4, Math.abs(lay.one[a.id].x) / 1.5) * 90) / 1150;      // whoever stands in the middle runs first
    if (e >= oneAt) { /* everybody, whatever their place: a cut, then they run in from both sides, stand together, move as one. Each comes from the side they stand on, so nobody runs through anybody */
      const p = lay.one[a.id], q = clamp(k1, 0, 1), s1 = p.x < 0 || !p.x && a.i % 2 ? -1 : 1; on = k1 > 0 || calm; spin = 0; sq = 1; wet = false; rx = rz = 0;
      if (q < 1) { const b = (q * 3) % 1; x = lerp(p.x + s1 * (5.5 + Math.abs(p.x) * 0.3), p.x, 1 - Math.pow(1 - q, 3)); z = p.z; y = p.y * onBench(lay, x) + 0.45 * 4 * b * (1 - b) * (1 - q * 0.4); ry = -s1 * 0.9 * (1 - ease((q - 0.55) / 0.45)); pose = 'jump'; face = 'excited'; }
      else { x = p.x; z = p.z; ry = -p.x * 0.05; const u = (e - photoAt) / 1000, w = u % 3.6;
        if (u < 0) { y = p.y; pose = 'wave'; face = 'happy'; } else if (w < 1.3) { y = p.y + hop(w, 0.65, 0.75); pose = 'cheer'; face = 'laughing'; } else { y = p.y; rz = Math.sin((w - 1.3) * TAU / 1.15) * 0.1; pose = w < 2.5 ? 'cheer' : 'wave'; face = 'happy'; } }
    }
    if (calm) { y = e >= oneAt ? lay.one[a.id].y : s.y; rx = rz = spin = 0; }      // a picture that stands still: nobody hangs in the air
    a.out.visible = on; a.blob.visible = on && (lite || weak > 1); if (!on) { a.fresh = true; return; }
    /* from one part to the next the body turned by up to twenty degrees in a single picture (tests/head-turn.mjs): what would be such a step is carried on and let go of softly */
    { const q = ry - (a.ry0 ?? ry), d = q - Math.round(q / TAU) * TAU, v = d / Math.max(dt, 0.004), step = !a.fresh && a.rate !== null && Math.abs(v - a.rate) * dt > 0.07; if (a.fresh || calm) a.off = a.offV = 0; else if (step) a.off = (a.off || 0) - d; a.rate = a.fresh || step ? null : v; a.ry0 = ry; if (a.off) { const s_ = ((a.offV || 0) + 9 * a.off) * dt, e_ = Math.exp(-9 * dt); a.offV = ((a.offV || 0) - 9 * s_) * e_; a.off = (a.off + s_) * e_; ry += a.off; } }
    a.out.position.set(x, y, z); a.turn.rotation.set(rx, ry, rz, 'YXZ'); a.inn.rotation.y = spin; a.out.scale.set(1 + (1 - sq) * 0.5, sq, 1 + (1 - sq) * 0.5);
    const floor = k1 > 0.3 ? lay.one[a.id].y : s.y; a.blob.position.set(x, floor + 0.05, z); a.blob.scale.setScalar(clamp(1.1 - (y - floor) * 0.25, 0.35, 1.1));
    if (a.pose !== pose) { a.c.pose(pose, { hold: 9e9, instant: !!a.fresh || calm }); a.pose = pose; }
    if (a.face !== face) { a.c.express(face, { hold: 9e9, instant: !!a.fresh || calm }); a.face = face; }
    if (s.place !== 1 && e > first - 200 && k1 <= 0) a.c.lookAt(a.at.copy(W1).setX(lerp(W1.x, cam.position.x, 0.3))); else a.c.lookAt(a.at.copy(cam.position));
    a.c.narrow = e < oneAt && s.place === 1 && s.n === 1 ? 0.35 : everyone.length > 1 ? 1 : 0;      // how much room there is for wings
    a.c.update(calm ? 0.0001 : dt, T); if (a.fresh || calm) a.c.update(0.4, T); a.fresh = false;
    a.wet = wet; a.e1 = k1 >= 1; a.run = k1 > 0 && k1 < 1;
  }

  /* the lens (lens.js): everybody on the steps is sharp, and what stands behind them grows softer the farther away it is. The wide views of the
     place stay clear. Somebody who comes in farther away is in focus within half a second, a new shot at once */
  const sight = { from: 0.3, to: 9, open: 0.2 }; let seenIn = null;
  function look(dt) {
    if (!lastShot || lastShot.party || lastShot.at < 0) { seenIn = lastShot; return null; }
    let d = 0; for (const a of actors) if (a.out.visible) d = Math.max(d, a.out.position.distanceTo(cam.position)); d += 1.2;
    sight.to = seenIn === lastShot ? lerp(sight.to, d, 1 - Math.exp(-dt * 7)) : d; seenIn = lastShot; return sight;
  }
  let lastE = null;
  function draw(e) {
    if (dead) return false; let there = true;
    if (calm) e = e >= oneAt ? photoAt + 900 : oneAt - 900;
    const T = calm ? 12 : (o.epoch || 0) + e / 1000, dt = lastE === null ? 0.016 : clamp((e - lastE) / 1000, 0, 0.1); lastE = e;
    for (const p in steps) { const S = steps[p], k = e / 620 - (3 - p) * 0.16; S.g.position.y = calm ? 0 : lerp(-S.s.h - 0.3, 0, back(k)); S.g.visible = e < oneAt && S.g.position.y > -S.s.h - 0.35; const u = (e - at(p) - (p === '1' ? LAND : 0)) / 1000; S.ring.visible = !calm && u > 0 && u < 0.7; if (S.ring.visible) { S.ring.scale.set(1 + u * S.s.w * 1.1, 1, 1 + u * S.s.w * 1.1); S.ring.material.opacity = 0.95 * (1 - u / 0.7); } }
    bench.visible = lay.rows > 1 && e >= oneAt;
    camera(e); cam.updateMatrixWorld();
    for (const a of actors) actor(a, e, T, dt);
    const won = e > first, joy = clamp((e - at(marks[0])) / 600, 0, 1) * (won ? 1 : 0.35);
    spots.forEach((b, i) => { const k = i ? 1 : -1, s = topOf(1), f = ease((e - first + 150) / 350), g = ease((e - oneAt) / 900), sx = Math.sin(e * 0.0021 + i * 2.4) * 6, tx = lerp(lerp(sx, s.x, f), k * lay.ow * 0.2, g), tz = lerp(Math.cos(e * 0.0017 + i) * 1.5, s.z, f), dx = tx - b.position.x, dz = tz - b.position.z, dy = -(b.position.y - (won ? s.h * (1 - g) : 0)); b.visible = !calm || true; b.rotation.set(0, 0, 0); b.quaternion.setFromUnitVectors(V.set(0, -1, 0), new THREE.Vector3(dx, dy, dz).normalize()); b.material.uniforms.a.value = (li.beamK || 0.5) * clamp(e / 700, 0, 1) * (1 - 0.45 * clamp((e - first - 3500) / 1500, 0, 1)); });
    confetti(calm ? 0 : (e - first - LAND) / 1000);
    if (dropN) { const f = actors.filter(a => a.kind === 'dolphin' && a.sp.place === 1)[0], v = f && f.u !== undefined && e > first + LAND && e < oneAt ? f.u % 4 : 9, u = v - 1.05; drops.visible = u > 0 && u < 0.8; if (drops.visible) { for (let i = 0; i < dropN; i++) { const q = i / dropN * TAU; dm.position.set(f.sp.x + Math.cos(q) * u * (1.6 + rnd(i) * 1.6), f.sp.y + 0.15 + u * (3.4 + rnd(i + 4) * 2) - u * u * 7.5, f.sp.z + Math.sin(q) * u * 1.8); dm.rotation.set(0, 0, 0); dm.scale.setScalar(1.3 - u); dm.updateMatrix(); drops.setMatrixAt(i, dm.matrix); } dm.scale.setScalar(1); drops.instanceMatrix.needsUpdate = true; } }
    const inParty = !!(lastShot && lastShot.party); up.visible = !calm && inParty; if (works) works.tick(inParty ? (e - first - 3900) / 1000 + 1.5 : 0, H * gl.getPixelRatio()); if (rise) rise.tick(inParty ? (e - first - 3900) / 1000 + 2.4 : 0);
    place.update(T, { e, joy, won, calm, cam });
    if (!window.TPGL.awake || window.TPGL.awake(gl)) { if (glass) glass.draw(scene, cam, look(dt)); else gl.render(scene, cam); } else there = false;   // a chip that hangs is given nothing more
    return there;
  }
  function resize(w, h) { W = w; H = h; asp = w / h; cam.aspect = asp; cam.updateProjectionMatrix(); window.TPGL.size(gl, w, h, px); if (glass) glass.resize(); direct(); }
  /* where a person's name goes on the screen: just over their head */
  function heads() { return actors.map(a => { if (!a.out.visible || a.run || lastShot && lastShot.party) return { id: a.id, on: false }; { const q = a.out.position; V.set(q.x, q.y + a.h + (a.kind === 'cockatoo' ? 0.5 : 0.2), q.z); } V.project(cam); return { id: a.id, on: V.z < 1, x: (V.x + 1) / 2 * W, y: (1 - V.y) / 2 * H, place: a.sp.place }; }); }
  /* too slow: one thing less at a time, and nothing that needs new shaders in the middle of the picture (v2.1170.0); answers whether anything was left to take away */
  let weak = 0; const fewer = k => { const q = Math.max(0.55, Math.min(window.devicePixelRatio || 1, 1.5) * k); if (q >= px) return false; px = q; window.TPGL.size(gl, W, H, px); return true; };
  const LESS = [() => { if (!glass) return false; glass.off = true; glass.resize(); return true; }, () => { if (lite) return false; window.TPGL.unshade(key); return true; }, () => fewer(0.7), () => { if (!place.lighter) return false; place.lighter(); return true; }, () => fewer(0.55)];
  function lighter() { while (weak < LESS.length) if (LESS[weak++]()) return true; return false; }
  function dispose() {
    dead = true; if (place.end) try { place.end(); } catch (e) {}   // the land is shared with the race: it goes back before the rest is thrown away
    if (glass) glass.dispose();
    for (const a of actors) { try { a.c.dispose && a.c.dispose(); } catch (e) {} }
    scene.traverse(m => { if (m.geometry) m.geometry.dispose(); const l = m.material ? [].concat(m.material) : []; l.forEach(q => { for (const k in q) if (q[k] && q[k].isTexture) q[k].dispose(); q.dispose(); }); if (m.isInstancedMesh) m.dispose(); });
    window.TPGL.free(gl);
  }
  /* one picture of each kind of shot before anybody looks, so that no cut waits for what it shows for the first time; only while there is time */
  async function ahead(w, h, time) { if (!w || !h) return; resize(w, h); for (const e of [first + 4600, first + 900, photoAt, 200]) { if (dead || time && !time()) break; draw(e); if (!await window.TPGL.quiet(1200)) break; } lastE = null; for (const a of actors) a.fresh = true; }
  return { canvas, draw, ahead, resize, heads, lighter, dispose, compile: () => { gl.compile(scene, cam); if (glass) glass.ready(); }, compiled: () => asked(gl.info.programs), lost: () => gl.getContext().isContextLost(), info: () => gl.info.render };
}
