/* podium3d-side.js: how a round of Impostor ends, as a short film (loaded by podium3d.js).
   The owner, 26 Dec 2026: "the podium scene can be a bit more dramatic, triumphant, and longer", "there's none of the different
   scenes", and "this platform is all about being one. there are no points between civilians, it's a game where either the
   impostors win or the civilians win".

   So there are no steps and no ranks. One side has won, and all of it stands on one stage: the same light, the same size, the
   same time on the screen for everybody in it. Then both sides come together for one picture.
     the civilians win    it is still dark; the whole side leaps up, and the morning breaks over the place
     the impostors win    it stays night; a curtain opens, and there they are, sly and grand, while the town has to laugh
   The shots, one cut after the other: the place from outside · through the crowd to the empty stage · the wait · they are there ·
   the crowd, from behind them · along the faces · (the impostors take a bow) · the whole place celebrates · everyone together.
   Everything is a function of the ending's own clock (ms), so a slow device skips pictures, not time.
   It is shown only once the results are out; it is told which side won, and nothing before that. */
import { THREE, TAU, HP, P, merge, slab, box, ball, cyl, paint, glow, tex, soft, beam, flags, rnd, clamp, lerp, ease, easeOut, back, clearOf } from './podium3d-kit.js?v=2';
import { plan, onBench, PARTY, BENCH, RISE, ROW } from './podium3d-scene.js';
import { go, round, fit, now, fireworks, rising, smoke } from './podium3d-show.js';
import { lens } from './lens.js';

/* o.beats says when each shot begins (ms): beats() in podium3d.js, with the music */
const COLS = { town: ['#ffd24a', '#fff6da', '#58b4ff', '#7de0b1', '#ff8f6b', '#ffffff'], wolf: ['#ffd24a', '#ff4d6d', '#9a5cff', '#ffb13a', '#e23b8f', '#fff2c8'] };

/* the camera of the whole film: pure numbers, so that tests/flights.mjs can fly it. L: { w, h, back, front, high (metres of the
   stage), rows, n (how many won), lose (how many lost), one: plan()'s group picture, ow } ; asp: the picture's shape */
export function shots(T, L, asp, place, win, calm) {
  const tall = asp < 1.05, wolf = win === 'wolf', y = L.h, top = y + 1.25 + (L.rows > 1 ? 0.35 : 0), z = L.front, room = place.inside, all = L.w + 1.2;
  const D = Math.max(fit(all, 5.2, asp, 38), 6.4), from = (d, most) => room ? Math.min(d, most) : d, S = [];
  /* a room ends somewhere: what the lens can't step back for on a narrow screen, it sees wider for */
  const wide = (w, d, f) => Math.min(62, Math.max(f, 2 * Math.atan(w / 2 / (d * asp)) * 180 / Math.PI));
  const out = (s, k) => s ? (u => s.at(k && !s.away ? 1 - u * 0.92 : u)) : null;
  if (place.open) S.push({ name: 'the place from outside', at: T.open, out: place.open, f: out(place.open) });
  S.push({ name: 'through the crowd', at: place.open ? T.walk : -1e9, near: 1, f: go([tall ? 0.5 : 1.25, 1.25, z + 8.0], [0.15, 1.75, z + (tall ? 5.6 : 4.9)], [-0.5, y + 1.3, 0], [0, y + 1.1, 0], tall ? 52 : 44, tall ? 50 : 41) });
  S.push({ name: 'the wait', at: T.wait, f: round([0, y + 1.25, 0], [0, y + 1.15, 0], [from(D * 1.12, 10.4), from(D * 0.94, 9.6)], [-0.34, -0.2], [0.05, -0.02], wide(all, from(D, 10), 38)) });
  const d1 = wolf ? Math.max(fit(all + 0.6, 5.0, asp, 38), 5.6) : D;
  S.push({ name: 'they are there', at: T.first - 60, land: 1, f: round([0, top + 0.12, 0], [0, top + 0.05, 0], [from(d1 * 0.98, 9.6), from(d1 * 1.12, 10.4)], wolf ? [-0.3, 0.16] : [0.36, -0.14], wolf ? [-Math.min(0.14, (top - 0.6) / d1), -0.04] : [-Math.min(0.1, (top - 0.6) / d1), 0.07], wide(all, from(d1, 9.8), 38)) });
  const side = L.w / 2 + 0.2;
  S.push({ name: 'the crowd, from behind them', at: T.behind, near: 1, rev: 1, f: go([-side * 0.62, y + 3.5 + L.rows * 0.4, L.back - 2.5], [side * 0.10, y + 3.9 + L.rows * 0.4, L.back - 2.8], [side * 0.3, y - 1.2, z + 4.4], [-side * 0.12, y - 1.2, z + 4.4], tall ? 60 : 50) });
  /* along the faces: the same speed past everybody, from one end to the other */
  const close = tall ? 5.0 : 4.3;
  if (!wolf || !L.lose) { const e = Math.max(0.5, L.w / 2 - 1.1); S.push({ name: 'along the faces', at: T.faces, soft: close, f: go([-e - 0.35, top + 0.35, z + close - 1.0], [e + 0.35, top + 0.35, z + close - 1.0], [-e + 0.25, top + 0.02, 0], [e - 0.25, top + 0.02, 0], 38) }); }
  else { const e = L.arc; S.push({ name: 'along the faces', at: T.faces, near: 1, rev: 1, soft: close, f: go([e + 0.4, 1.62, z + 0.35], [-e - 0.4, 1.62, z + 0.35], [e - 0.2, 1.42, z + close + 0.2], [-e + 0.2, 1.42, z + close + 0.2], tall ? 50 : 44) }); }
  if (wolf) S.push({ name: 'a bow', at: T.bow, soft: 4.4, f: round([0, top - 0.02, 0], [0, top + 0.02, 0], [Math.max(fit(L.w - 0.4, 3.2, asp, 36), 4.2) * 1.08, Math.max(fit(L.w - 0.4, 3.0, asp, 36), 4.0)], [0.34, 0.05], [-0.06, 0.02], 36) });
  if (place.party) S.push({ name: 'the whole place celebrates', at: T.party, out: place.party, party: 1, f: out(place.party, 1) });
  const g = 0.42 * (L.many - 1), far = Math.max(fit(L.ow, 3.5 + (L.many - 1) * 0.95, asp, 34), 6.5), r1 = 0.07 + (L.many - 1) * 0.09;
  S.push({ name: 'everyone together', at: T.one, one: 1, d: 4200, f: calm ? round([0, 1.12 + g, 0], [0, 1.12 + g, 0], [far, far], [0, 0], [r1, r1], 34) : round([0, 1.5 + g, 0], [0, 1.12 + g, 0], [far * 1.3, far], [-0.22, 0], [r1 + 0.16, r1], 34) });
  return S;
}

export async function make(o) {
  const calm = !!o.calm, lite = !!o.lite, wolf = o.win === 'wolf', T = o.beats, first = T.first;
  const gl = window.TPGL.renderer('podium' + (lite ? 0 : 1), canvas => new THREE.WebGLRenderer({ canvas, antialias: !lite, powerPreference: 'high-performance' })), canvas = gl.domElement;
  let px = Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 2), W = 1, H = 1, asp = o.narrow ? 0.9 : 1.6, dead = false, weak = 0;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, 0.25, 400), glass = lite || calm ? null : lens(gl);
  if (!lite) { gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; }
  const gone = () => dead || !!(o.gone && o.gone());   // they went on while this was being built: nothing more is made
  /* made in pieces of a few milliseconds (v2.1170.0): in one go it held the page for two seconds, behind "And the winners are..." */
  const breathe = window.TPGL.breather ? window.TPGL.breather(6) : () => null, rest = async () => { const w = breathe(); if (w) await w; return gone(); }, leave = () => { window.TPGL.free(gl); return null; };

  /* where everybody stands: the winning side together on one stage, the others by it, and all of them in the last picture */
  const lay = plan([{ place: 1, ids: o.won }], [], true, o.narrow, o.order, o.narrow ? 3 : 5), step = lay.steps[0], y0 = wolf ? 1.15 : 1.0, L = { w: Math.max(step.w, wolf ? 3.6 : 3.2) + 0.5, h: y0, back: -step.d / 2 - 0.35, front: step.d / 2 + 0.35, rows: step.rows, n: o.won.length, lose: o.lost.length, ow: lay.ow, many: lay.rows };
  const aisle = o.narrow ? 1.35 : 1.7, sideOf = i => i % 2 ? 1 : -1; L.arc = 1.2 + Math.max(0, Math.ceil(o.lost.length / 2) - 1) * (o.lost.length > 6 ? 1.14 : 1.2);
  const spot = {};
  o.won.forEach((id, i) => { const s = lay.spots[id]; spot[id] = { won: 1, x: s.x, y: y0 + (s.y - step.h), z: s.z, i, n: o.won.length, run: s.x < 0 || !s.x && i % 2 ? -1 : 1 }; });
  /* those who lost: the caught ones beside the stage; the town, when it was fooled, before it, half on each side of the way */
  o.lost.forEach((id, i) => { const k = Math.floor(i / 2), s = sideOf(i); spot[id] = wolf ? { x: s * (0.95 + k * (o.lost.length > 6 ? 1.14 : 1.2)), y: 0, z: L.front + 3.0 + (k % 2) * 1.25 - k * 0.1, i, n: o.lost.length, turn: Math.PI - s * 0.06 * k, run: s } : { x: s * (L.w / 2 + 1.15 + k * 1.2), y: 0, z: L.front - 0.3 + k * 0.72, i, n: o.lost.length, turn: -s * 0.45, run: s }; });

  if (await rest()) return leave(); const place = await o.place({ lite, half: L.w / 2, front: L.front, back: L.back - (wolf ? 1.1 : 0.4), aisle, lead: wolf && o.lost.length ? 2.3 : 0, rest });
  if (!place || await rest()) return leave();
  scene.add(place.group); gl.localClippingEnabled = true;
  scene.background = new THREE.Color(); scene.fog = new THREE.Fog('#000', 40, 400); cam.far = place.far || 400;
  const Lit = { bg: scene.background, fog: scene.fog, hemi: new THREE.HemisphereLight(), key: new THREE.DirectionalLight(), rim: new THREE.DirectionalLight() }; scene.add(Lit.hemi, Lit.key, Lit.key.target, Lit.rim);
  Lit.key.position.set(5, 11, 10); Lit.rim.position.set(-4, 7, -9);
  const show = new THREE.SpotLight(wolf ? '#ffe6b0' : '#fff0cc', 0, 0, 0.42, 0.55, 0); show.position.set(1.5, 9.5, 7.5); show.target.position.set(0, y0 + 0.8, 0); scene.add(show, show.target);
  if (!lite) { Lit.key.castShadow = true; Lit.key.shadow.mapSize.set(1024, 1024); const s = Lit.key.shadow.camera, r = Math.max(8, L.w / 2 + 4); s.left = -r; s.right = r; s.top = r; s.bottom = -r; s.far = 50; Lit.key.shadow.bias = -0.0008; Lit.key.shadow.normalBias = 0.05; }

  /* the stage */
  const set = new THREE.Group(), deck = new THREE.Group(); scene.add(set); set.add(deck);
  const solid = (list, m) => { const q = new THREE.Mesh(merge(list), m || paint()); q.castShadow = q.receiveShadow = !lite; return q; }, dp = L.front - L.back, gold = '#f2c14a';
  { const A = [], body = wolf ? '#3a2350' : '#a5643a', cap = wolf ? '#5a3474' : '#e2b277';
    P(A, slab(L.w, y0, dp, 0.2), v => v.y > y0 - 0.07 ? cap : new THREE.Color(body).multiplyScalar(0.72 + 0.4 * clamp(v.y / y0, 0, 1)));
    P(A, slab(L.w + 0.06, 0.12, dp + 0.06, 0.22), gold, [0, y0 - 0.2, 0]); P(A, slab(L.w + 0.1, 0.16, dp + 0.1, 0.22), wolf ? '#241433' : '#7a4526', [0, 0, 0]);
    if (step.rows > 1) P(A, slab(L.w - 0.4, RISE, step.d / 2 - 0.05, 0.14), v => v.y > RISE - 0.07 ? cap : body, [0, y0, -step.d / 4 - 0.1]);
    for (let i = 0; i < 2; i++) P(A, slab(2.2 - i * 0.1, y0 * (2 - i) / 3, 0.42, 0.08), wolf ? '#8c2744' : '#c8794a', [0, 0, L.front + 0.2 + i * 0.4]);
    deck.add(solid(A)); }
  /* bulbs along its edge: they chase one another, and all shine when somebody stands there */
  const bn = Math.round(L.w / 0.42), bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.062, 8, 6), new THREE.MeshBasicMaterial(), bn), dm = new THREE.Object3D(), cc = new THREE.Color(); bulbs.frustumCulled = false;
  for (let i = 0; i < bn; i++) { dm.position.set((i - (bn - 1) / 2) * (L.w - 0.3) / (bn - 1), y0 - 0.36, L.front + 0.06); dm.updateMatrix(); bulbs.setMatrixAt(i, dm.matrix); bulbs.setColorAt(i, cc.set('#fff')); } deck.add(bulbs);
  if (await rest()) { dispose(); return null; }
  const cloth = { open: () => {}, tick: () => {} }, zb = L.back - 0.35, drop = new THREE.Group(); set.add(drop);
  if (wolf) { /* a theatre's curtain with the wolf of the game's own card behind it */
    const w = Math.max(L.w * 0.86, 4.4), hi = 5.1, A = []; for (const s of [1, -1]) cyl(A, 0.09, 0.11, hi + 0.2, gold, [s * (w / 2 + 0.16), (hi + 0.2) / 2, zb], undefined, 10), ball(A, 0.2, gold, [s * (w / 2 + 0.16), hi + 0.3, zb]);
    box(A, w + 0.5, 0.2, 0.2, gold, [0, hi, zb]); drop.add(solid(A));
    const pleat = (g, n, d) => { const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * n) * d); g.computeVertexNormals(); return g; }, red = new THREE.MeshLambertMaterial({ color: '#b3213f', side: THREE.DoubleSide }), dark = new THREE.MeshLambertMaterial({ color: '#4b2566', side: THREE.DoubleSide });
    const val = new THREE.Mesh(pleat(new THREE.PlaneGeometry(w, 0.72, 90, 3), 9, 0.07), new THREE.MeshLambertMaterial({ color: '#8f1732', side: THREE.DoubleSide })); val.position.set(0, hi - 0.42, zb + 0.16); drop.add(val);
    const wall = new THREE.Mesh(pleat(new THREE.PlaneGeometry(w, hi - 0.2, 60, 1), 6, 0.05), dark); wall.position.set(0, hi / 2, zb - 0.22); drop.add(wall);
    const half = [1, -1].map(s => { const g = pleat(new THREE.PlaneGeometry(w / 2 + 0.1, hi - 0.3, 60, 1), 11, 0.09); g.translate(-s * (w / 4 + 0.05), 0, 0); const m = new THREE.Mesh(g, red); m.position.set(s * w / 2, hi / 2 - 0.02, zb + 0.06); m.castShadow = !lite; drop.add(m); return m; });
    const card = new THREE.Group(), pic = new THREE.TextureLoader().load('assets/cards/impostor-back-wolf-smirk.webp'); pic.colorSpace = THREE.SRGBColorSpace; pic.anisotropy = 4;
    const ch = 3.5, cw = ch * 472 / 632, C = []; box(C, cw + 0.2, ch + 0.2, 0.06, '#fff6da', [0, 0, -0.05]); card.add(new THREE.Mesh(merge(C), glow())); const face = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), new THREE.MeshBasicMaterial({ map: pic })); card.add(face); card.position.set(0, y0 + 2.2, zb - 0.06); drop.add(card);
    cloth.open = k => { half.forEach(m => { m.scale.x = lerp(1, 0.16, k); }); }; cloth.tick = (t, u) => { card.rotation.z = Math.sin(t * 1.1) * 0.02; card.position.y = y0 + lerp(1.2, 2.2, back(clamp(u / 0.6, 0, 1))); face.material.color.setScalar(clamp(0.25 + u * 1.4, 0.25, 1)); };
  } else { /* bunting over the town's stage, between two poles with a lantern each */
    const w = L.w + 1.5, hi = 4.7, A = [], F = []; for (const s of [1, -1]) { cyl(A, 0.08, 0.11, hi, '#8a5230', [s * w / 2, hi / 2, zb], undefined, 10); ball(A, 0.17, gold, [s * w / 2, hi + 0.1, zb]); }
    drop.add(solid(A)); const cols = ['#e8414f', '#ffd24a', '#2f8fe0', '#fff6da', '#3fae6a'];
    for (let r = 0; r < 2; r++) { const n = Math.round(w / 0.42); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1; F.push([u * w / 2, hi - 0.1 - r * 0.75 - (0.75 + r * 0.25) * (1 - u * u), zb + 0.03 + r * 0.05, 0, 0.34, 0.42, cols[(i + r * 2) % 5]]); } }
    const fl = flags(F, true); drop.add(fl); cloth.tick = t => fl.tick(t);
  }
  if (await rest()) { dispose(); return null; }
  /* low benches for the last picture, so the rows behind can be seen */
  const bench = new THREE.Group(); scene.add(bench); if (lay.rows > 1) { const A = []; for (let j = 1; j < lay.rows; j++) P(A, slab(lay.ow - 0.6, BENCH * j, 1.45, 0.14), v => v.y > BENCH * j - 0.07 ? '#fff3d8' : '#d9b88a', [0, 0, (lay.rows - 1) * ROW / 2 - j * ROW + 0.55]); const m = new THREE.Mesh(merge(A), paint()); m.receiveShadow = !lite; bench.add(m); }

  /* the people */
  const actors = [], everyone = o.won.concat(o.lost), shadowM = new THREE.MeshBasicMaterial({ map: soft('rgba(8,10,24,.6)', 0.1), transparent: true, depthWrite: false }), shadowG = new THREE.PlaneGeometry(2, 1.7).rotateX(-HP);
  await Promise.all(everyone.map(async (id, i) => {
    const who = o.people[id], sp = spot[id], c = await o.character(who.avatarId, { detail: lite || everyone.length > 7 && !sp.won ? 'light' : 'full', seed: id, calm, shadows: !lite, look: who.look });
    if (await rest() || gone()) { c.dispose && c.dispose(); return; }
    const out = new THREE.Group(), turn = new THREE.Group(), inn = new THREE.Group(), blob = new THREE.Mesh(shadowG, shadowM); out.add(turn); turn.position.y = 0.95; turn.add(inn); inn.position.y = -0.95; inn.add(c.root); scene.add(out, blob);
    if (o.dress) try { o.dress(c); } catch (x) { console.warn('podium3d', x); }   // clothes of the place
    if (!lite) c.root.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = false; } });
    actors.push({ id, c, sp, out, turn, inn, blob, kind: PARTY[who.avatarId] ? who.avatarId : 'dolphin', pose: '', face: '', i, h: c.height || 2, at: new THREE.Vector3() });
  }));
  if (gone()) { dispose(); return null; }
  actors.sort((a, b) => a.i - b.i);

  if (await rest()) { dispose(); return null; }
  /* beams that search, then find them; paper; and what fills the sky over the whole place */
  const beams = [-1, 1].map(k => { const b = beam(0.12, 1.5, 12, wolf ? '#ffdca0' : '#fff3cc', 0); b.position.set(k * 5.2, 10.4, 2.5); set.add(b); return b; });
  const cols = COLS[wolf ? 'wolf' : 'town'], CN = calm ? 0 : lite ? 90 : 280, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), Math.max(1, CN)); conf.frustumCulled = false; conf.visible = false; for (let i = 0; i < CN; i++) conf.setColorAt(i, cc.set(cols[i % 6])); scene.add(conf);
  function confetti(u, half) {
    conf.visible = CN > 0 && u > 0; if (!conf.visible) return; const clear = clearOf(cam, actors.filter(a => a.out.visible).map(a => ({ x: a.out.position.x, y: a.out.position.y, z: a.out.position.z, h: a.h })));
    for (let i = 0; i < conf.count; i++) {
      const s = i % 2 ? 1 : -1, d = rnd(i) * 0.25, late = i % 3 === 0; let x, y, z;
      if (!late && u < 7) { const v = Math.max(0, u - d), f = (1 - Math.exp(-1.5 * v)) / 1.5; x = s * (half + 1.6) - s * f * (3 + rnd(i + 5) * 10); y = 0.4 + f * (12 + rnd(i + 9) * 11) - v * v * 0.16 - v * 1.5; z = 1.5 + f * (rnd(i + 3) - 0.6) * 9; if (y < 0.05) y = -5; }
      else { const len = 6 + rnd(i) * 3, v = (u + rnd(i + 2) * len) % len; x = (rnd(i + 4) - 0.5) * (half * 2 + 9); y = 10 - v * 1.75; z = (rnd(i + 6) - 0.55) * 11 + 2; if (y < 0.03 || v > u + 0.01) y = -5; }
      dm.position.set(x + Math.sin(u * 2 + i) * 0.18, y, z); dm.rotation.set(u * (2 + rnd(i) * 4) + i, u * 1.7 + i, i); dm.scale.setScalar(Math.max(1e-4, clear(dm.position))); dm.updateMatrix(); conf.setMatrixAt(i, dm.matrix);
    }
    dm.scale.setScalar(1); conf.instanceMatrix.needsUpdate = true;
  }
  /* the morning sun falls in from behind */
  const sun = wolf ? [] : [-1, 0, 1].map(i => { const b = beam(0.5, 2.3, 17, '#ffe2a0', 0); b.position.set(-8 + i * 2.6, 11 + i * 0.4, -8.5); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(9, -11.5, 8.5 - i).normalize()); scene.add(b); return b; });
  /* a puff on the stage: that is how impostors arrive */
  const puff = wolf && !calm ? smoke(L.w, y0, '#d9c6ee', lite ? 26 : 60) : null; if (puff) set.add(puff);
  const sky = place.sky, up = new THREE.Group(); scene.add(up); let works = null, rise = null;
  if (sky && !calm) { const [sx, sy, sz] = sky.at, n = lite ? 7 : 12, at = Array.from({ length: n }, (_, i) => [sx + (rnd(i * 5 + 2) - 0.5) * sky.wide * 1.5, sy + (rnd(i * 5 + 3) - 0.35) * sky.wide * 0.42, sz + (rnd(i * 5 + 4) - 0.5) * sky.wide * 0.5, sky.wide * (0.22 + 0.14 * rnd(i * 5))]);
    if (wolf) { works = fireworks(at, cols, lite); up.add(works); }
    rise = rising(lite ? 26 : 60, [sx, sy - sky.wide * 0.55, sz + sky.wide * 0.25], [sky.wide * 2.1, sky.wide * 1.3, sky.wide * 1.2], sky.size * (wolf ? 1.5 : 2.1), wolf ? 'lantern' : 'balloon', wolf ? ['#ff9a3c', '#ff7a4a', '#ffc25a'] : ['#e8414f', '#ffd24a', '#2f8fe0', '#3fae6a', '#ff8ac0', '#fff6da']); up.add(rise); }
  /* the same lanterns or balloons by the last picture, small and far behind */
  const near = calm ? null : rising(lite ? 10 : 22, [0, 0.5, -9], [26, 13, 6], 0.75, wolf ? 'lantern' : 'balloon', wolf ? ['#ff9a3c', '#ff7a4a', '#ffc25a'] : ['#e8414f', '#ffd24a', '#2f8fe0', '#3fae6a', '#ff8ac0']); if (near) scene.add(near);

  let film = shots(T, L, asp, place, o.win, calm), cur = null; const V = new THREE.Vector3(), Q = new THREE.Vector3(), CROWD = new THREE.Vector3(0, 1.2, L.front + 7);
  const dayAt = e => wolf ? 0 : e < first ? 0.10 : lerp(0.10, 1, ease((e - first - 100) / 1900));

  const LAND = 170;
  function actor(a, e, t, dt) {
    const s = a.sp, u = (e - first - LAND) / 1000; let x = s.x, y = s.y, z = s.z, rx = 0, ry = s.turn || 0, rz = 0, spin = 0, sq = 1, pose = 'cheer', face = 'happy', on = true, look = cam.position;
    if (cur && cur.rev && s.won) look = CROWD;
    if (s.won && wolf) { /* up out of the stage in a puff of smoke; a sly look round; then the party */
      const k = (u + 0.42) / 0.42; on = k > 0; y = lerp(y - 2.2, y, back(clamp(k, 0, 1)));
      if (u < 1.5) { pose = 'think'; face = 'determined'; ry = lerp(s.i % 2 ? -0.9 : 0.9, 0, ease(u / 0.7)); if (u > 0.55) { pose = 'present'; face = 'curious'; } }
      else if (e >= T.bow && e < T.party) { const v = (e - T.bow) / 1000, bow = ease((v - 0.15) / 0.4) - ease((v - 0.95) / 0.4); rx = 0.72 * bow; pose = v < 1.35 ? 'present' : 'wave'; face = v < 1.2 ? 'proud' : 'laughing'; y += v > 1.35 ? Math.abs(Math.sin((v - 1.35) * 6)) * 0.12 : 0; }
      else party(1.5, s.n > 1 ? 0.35 : 1);
    } else if (s.won) { /* the whole side at once, from both ends, a beat apart, and up */
      const lane = L.front + 1.1 + (L.rows > 1 && s.z > 0 ? 1.7 : 0), land = (L.rows > 1 ? s.n - 1 - s.i : s.i) * Math.min(70, 520 / s.n) / 1000,      /* the row at the back goes up first, and nearer to the stage */ k = (u - land + 0.95) / 0.95; on = k > 0;
      if (k < 1) { const q = clamp(k, 0, 1), X = s.x + s.run * (L.w / 2 + 2.6); face = 'excited'; pose = 'jump'; if (q < 0.45) { const v = q / 0.45; x = lerp(X, s.x + s.run * 1.9, v); z = lane; y = 0.7 * 4 * v * (1 - v); } else { const v = (q - 0.45) / 0.55; x = lerp(s.x + s.run * 1.9, s.x, v); z = lerp(lane, s.z, v);      /* round the stage, then up onto it, not through it */ y = lerp(0, s.y, v) + 1.9 * 4 * v * (1 - v) * 0.8; } ry = -s.run * 0.9 * (1 - ease((q - 0.6) / 0.4)); }
      else if (e >= T.faces && e < T.party) { /* while the picture goes along their faces, nobody turns away or rolls on their back */
        const r = rnd(a.i + 5), v = (u * 0.85 + r * 3) % 2.7; ry = Math.sin(t * 2.1 + r * 9) * 0.16; if (v < 1.3) { y += hop(v, 0.65, 0.34); pose = 'cheer'; face = 'laughing'; } else { rz = Math.sin(t * 5 + r * 6) * 0.07; pose = r > 0.5 ? 'wave' : 'cheer'; face = v < 2 ? 'excited' : 'happy'; } }
      else party(land, 0.35);
    } else if (wolf) { /* the town: it looks for them everywhere, is amazed, and then has to laugh */
      const r = rnd(a.i + 3); if (u < 0) { pose = r > 0.5 ? 'think' : 'stand'; face = e > T.wait ? 'worried' : r > 0.4 ? 'curious' : 'thinking'; ry += Math.sin(t * 1.7 + r * 9) * 0.75; look = Q.set(s.x + Math.sin(t * 1.7 + r * 9) * 4, 1.6, z - 4); }
      else { look = cur && cur.rev ? (cur.soft ? cam.position : Q.set(0, y0 + 1.4, 0)) : Q.set(0, y0 + 1.4, 0); const v = u - r * 0.35; if (v < 1.5) { pose = v < 0.1 ? 'stand' : 'jump'; face = 'surprised'; y = hop(v, 0.5, 0.35); } else { const w = (v * 0.8 + r * 4) % 3.4; if (w < 1.1) { pose = 'cheer'; face = 'laughing'; y = hop(w, 0.55, 0.3); } else if (w < 1.9 && r > 0.45) { pose = 'shrug'; face = 'laughing'; } else { pose = 'clap'; face = w > 2.6 ? 'happy' : 'laughing'; rz = Math.sin(t * 3 + r * 6) * 0.05; } } }
    } else { /* found: a shrug, and then they clap for the others */
      const k = (u - 0.9) / 1.0; on = k > 0; const q = clamp(k, 0, 1); x = lerp(s.x + s.run * 4, s.x, easeOut(q)); y = q < 1 ? Math.abs(Math.sin(q * Math.PI * 3)) * 0.2 : 0; if (q < 1) { pose = 'stand'; face = 'worried'; ry = -s.run * 0.9; } else { const v = u - 1.9, w = v % 3.6; if (v < 1.5) { pose = 'shrug'; face = 'laughing'; } else { pose = w < 2.4 ? 'clap' : 'cheer'; face = 'happy'; } } }
    function party(from, room) { const v = u - from, pt = PARTY[a.kind], w = v % (pt.len + 0.0001), m = v < 0.35 && !wolf ? { pose: 'cheer', face: 'excited' } : pt.at(clamp(w, 0, pt.len)), k = room < 1 ? L.rows > 1 ? 0.35 : 0.6 : 1; x += (m.x || 0) * room; z += (m.z || 0) * room; y += (m.y || 0) * k; rx = (m.rx || 0) * (room < 1 && a.kind !== 'dolphin' && (a.kind !== 'turtle' || L.rows > 1) ? 0.45 : 1); ry += m.ry || 0; rz = m.rz || 0; spin = m.spin || 0; pose = m.pose; face = m.face; sq = 1 - 0.24 * Math.exp(-7 * v) * Math.cos(v * 17); }
    /* everybody, whichever side: run in, stand together, move as one */
    const p = lay.one[a.id], k1 = (e - T.one + 160 - Math.min(4, Math.abs(p.x) / 1.5) * 90) / 1150;
    if (e >= T.one) { on = k1 > 0 || calm; spin = rx = rz = 0; sq = 1; look = cam.position; const q = clamp(k1, 0, 1), s1 = p.x < 0 || !p.x && a.i % 2 ? -1 : 1;
      if (q < 1) { const b = (q * 3) % 1; x = lerp(p.x + s1 * (5.5 + Math.abs(p.x) * 0.3), p.x, easeOut(q)); z = p.z; y = p.y * onBench(lay, x) + 0.45 * 4 * b * (1 - b) * (1 - q * 0.4); ry = -s1 * 0.9 * (1 - ease((q - 0.55) / 0.45)); pose = 'jump'; face = 'excited'; }
      else { x = p.x; z = p.z; ry = -p.x * 0.05; const v = (e - T.photo) / 1000, w = v % 3.6; y = p.y; if (v < 0) { pose = 'wave'; face = 'happy'; } else if (w < 1.3) { y = p.y + hop(w, 0.65, 0.75); pose = 'cheer'; face = 'laughing'; } else { rz = Math.sin((w - 1.3) * TAU / 1.15) * 0.1; pose = w < 2.5 ? 'cheer' : 'wave'; face = 'happy'; } } }
    if (cur && (cur.out || wolf && !s.won && !cur.near && !cur.one)) on = false;   // nobody's back stands before the curtain when it opens
    if (calm) { y = e >= T.one ? p.y : s.y; rx = rz = spin = 0; }      // a picture that stands still: nobody hangs in the air
    a.out.visible = on; a.blob.visible = on && (lite || bare); if (!on) { a.fresh = true; return; }
    a.out.position.set(x, y, z); a.turn.rotation.set(rx, ry, rz, 'YXZ'); a.inn.rotation.y = spin; a.out.scale.set(1 + (1 - sq) * 0.5, sq, 1 + (1 - sq) * 0.5);
    const floor = e >= T.one ? p.y : s.y; a.blob.position.set(x, floor + 0.05, z); a.blob.scale.setScalar(clamp(1.1 - Math.abs(y - floor) * 0.25, 0.35, 1.1));
    const snap = !!a.fresh || calm; if (a.pose !== pose) { a.c.pose(pose, { hold: 9e9, instant: snap }); a.pose = pose; } if (a.face !== face) { a.c.express(face, { hold: 9e9, instant: snap }); a.face = face; }
    a.c.narrow = actors.length > 1 ? 1 : 0; a.c.lookAt(a.at.copy(look)); a.c.update(calm ? 0.0001 : dt, t); if (snap) a.c.update(0.4, t); a.fresh = false; a.run = e >= T.one && k1 < 1;
  }
  const hop = (u, len, h) => { const k = (u % len) / len; return u < 0 ? 0 : h * 4 * k * (1 - k); };

  let lastE = null, shotI = -1, bare = false, thin = false;      // bare: no shadows but the soft ones on the ground; thin: nothing in the air, nobody in the stands
  /* answers whether a picture was drawn: podium3d.js watches that it goes on */
  function draw(e) {
    if (dead) return false; if (calm) e = e >= T.one ? T.photo + 900 : first + 2600;
    const t = calm ? 12 : e / 1000, jump = lastE === null || e < lastE || e - lastE > 400, dt = lastE === null ? 0.016 : clamp((e - lastE) / 1000, 0, 0.1); lastE = e;
    let [s, k, i] = now(film, e); if (calm && !s.one) { s = film.filter(q => q.land)[0]; k = 0.8; } cur = s; if (i !== shotI || jump) { shotI = i; for (const a of actors) a.fresh = true; }
    /* the camera */
    const c = s.f(k); cam.position.set(...c.p); cam.position.y = Math.max(s.out ? -1e9 : 0.45, cam.position.y); if (!calm) { const u = e - first; if (u > 100 && u < 520) cam.position.y += Math.sin(u * 0.09) * 0.07 * (1 - u / 520); }   // they land, and the ground shakes
    if (cam.fov !== c.f) { cam.fov = c.f; cam.updateProjectionMatrix(); } cam.lookAt(V.set(...c.q)); cam.updateMatrixWorld();
    /* the light: it goes down for the wait, comes back with them, and for the town it is the morning that comes */
    const won = e > first, day = calm && !wolf ? 1 : dayAt(e), dim = calm || s.out ? 0 : ease((e - T.wait + 300) / 900) * 1.35 * (1 - ease((e - first + 40) / 160)), hit = won ? Math.exp(-(e - first) / 380) : 0;
    place.view(s.out ? 0 : s.rev ? 2 : 1, !!s.near); place.fog(Lit, s.out); place.light(Lit, day, dim); Lit.hemi.intensity += hit * 0.9;
    set.visible = !s.out && !s.one; drop.visible = !s.rev; bench.visible = !!s.one && lay.rows > 1; show.intensity = s.out || s.one ? 0 : (won ? (wolf ? 2.4 : 1.2 * (1 - day * 0.7)) + hit * 2 : 0);
    const uw = (e - first - LAND) / 1000; cloth.open(calm ? 1 : ease((e - first + 330) / 620)); cloth.tick(t, calm ? 3 : uw + 0.35);
    const lit = won ? 1 : 0.25; for (let i = 0; i < bn; i++) bulbs.setColorAt(i, cc.setRGB(1, 0.86, 0.5).multiplyScalar(won || calm ? 0.75 + 0.45 * Math.sin(t * 9 - i * 1.2) : ((i - Math.floor(t * 9)) % 5 + 5) % 5 === 0 ? 1 : lit)); bulbs.instanceColor.needsUpdate = true;
    for (const a of actors) actor(a, e, t, dt);
    if (set.visible) beams.forEach((b, i) => { const k = i ? 1 : -1, f = ease((e - first + 200) / 360), sx = Math.sin(e * 0.0019 + i * 2.4) * (L.w / 2 + 2.2), tx = lerp(sx, k * L.w * 0.16, f), tz = lerp(Math.cos(e * 0.0015 + i) * 1.6, 0, f); b.quaternion.setFromUnitVectors(V.set(0, -1, 0), Q.set(tx - b.position.x, y0 * f - b.position.y, tz - b.position.z).normalize()); b.material.uniforms.a.value = (s.rev ? 0.12 : 0.22 + 0.42 * dim) * (1 - 0.75 * day) * clamp((e - T.walk) / 500, 0, 1) + hit * 0.25; });
    for (const b of sun) { b.visible = !s.out; b.material.uniforms.a.value = 0.34 * day * (s.rev ? 0.3 : 1) * (0.9 + 0.1 * Math.sin(t * 0.8)); }
    if (puff) puff.tick(uw + 0.35, H * gl.getPixelRatio());
    confetti(calm || s.out ? 0 : s.one ? 3 + (e - T.one) / 1000 : uw, s.one ? lay.ow / 2 : L.w / 2);
    const vh = H * gl.getPixelRatio(); up.visible = !!s.party || !!s.one && !place.inside; if (works) works.tick(s.party ? (e - T.party) / 1000 + 1.6 : s.one ? (e - T.one) / 1000 + 3 : 0, vh); if (rise) rise.tick(s.party ? (e - T.party) / 1000 + 2.6 : 0); if (near) near.tick(s.one && !place.inside ? (e - T.one) / 1000 + 4 : 0);
    place.update(t, { how: s.out ? 0 : 1, joy: won ? 1 : e > T.wait ? 0.05 : 0.14, won, calm, cam, day, dim, bad: wolf ? hit * 0.55 : 0, vh });
    if (thin) { up.visible = false; beams.forEach(b => { b.visible = false; }); sun.forEach(b => { b.visible = false; }); }
    if (window.TPGL.awake && !window.TPGL.awake(gl)) return false;   // a chip that hangs is given nothing more
    if (glass && weak < 1 && s.soft) glass.draw(scene, cam, { from: 0.6, to: s.soft + 1.6 + (L.rows > 1 ? 1.9 : 0), open: 0.13 }); else gl.render(scene, cam);
    return true;
  }
  function resize(w, h) { W = w; H = h; asp = w / h; cam.aspect = asp; cam.updateProjectionMatrix(); window.TPGL.size(gl, w, h, px); film = shots(T, L, asp, place, o.win, calm); if (glass) glass.resize(); shotI = -1; }
  /* where a person's name goes on the screen: just over their head, in the last picture */
  function heads() { return actors.map(a => { if (!a.out.visible || a.run || !cur || !cur.one && !calm) return { id: a.id, on: false }; const q = a.out.position; V.set(q.x, q.y + a.h + (a.kind === 'cockatoo' ? 0.5 : 0.2), q.z).project(cam); return { id: a.id, on: V.z < 1, x: (V.x + 1) / 2 * W, y: (1 - V.y) / 2 * H }; }); }
  /* Too slow: one thing less at a time, what shows least first; answers whether anything was left to take away. Nothing here may ask the chip for a new drawing
     instruction (v2.1170.0): the shadows used to be switched off for every surface at once, which had all of them put together anew, and the picture stood still
     for a second in the middle of a jump (TPGL.unshade). */
  const LESS = [
    () => !!glass,      // the soft background: weak says so in draw()
    () => { if (lite) return false; bare = true; window.TPGL.unshade(Lit.key); return true; },
    () => fewer(0.75),
    () => { thin = true; conf.count = Math.ceil(CN / 3); if (place.lighter) place.lighter(); return true; },
    () => fewer(0.55)
  ];
  function fewer(k) { const q = Math.max(0.55, Math.min(window.devicePixelRatio || 1, 1.5) * k); if (q >= px) return false; px = q; window.TPGL.size(gl, W, H, px); return true; }
  function lighter() { while (weak < LESS.length) if (LESS[weak++]()) return true; return false; }
  function dispose() {
    dead = true; for (const a of actors) { try { a.c.dispose && a.c.dispose(); } catch (e) {} } if (glass) glass.dispose();
    scene.traverse(m => { if (m.geometry) m.geometry.dispose(); const l = m.material ? [].concat(m.material) : []; l.forEach(q => { for (const k in q) if (q[k] && q[k].isTexture) q[k].dispose(); q.dispose(); }); if (m.isInstancedMesh) m.dispose(); });
    window.TPGL.free(gl);
  }
  /* One picture of each kind of shot before anybody looks, so that no cut has to wait for what it shows for the first time. Then the same one again, by the clock
     (v2.1170.0): what is too much for this device goes before the first picture that is seen, not in the middle of the film. Answers false when even the lightest is a
     slide show: then podium3d.js has a celebration that is drawn. */
  const done = async ms => { const c = gl.getContext(), t = performance.now(); if (!c.fenceSync || c.isContextLost()) return 0; const m = c.fenceSync(c.SYNC_GPU_COMMANDS_COMPLETE, 0); c.flush(); while (!c.isContextLost() && c.getSyncParameter(m, c.SYNC_STATUS) !== c.SIGNALED) { if (performance.now() - t > ms) { c.deleteSync(m); return ms; } await new Promise(go => setTimeout(go, 4)); } c.deleteSync(m); return performance.now() - t; };
  const MOST = 40, NEVER = 190, took = [];      // took: for the checks, how long a picture took at each step
  /* A surface that is cut away before the stage (clippingPlanes in podium3d-impostor.js) needs its own instruction, and three.js puts that one together ahead only if the last picture was
     cut in the same way. It didn't know, so the whole place was put together in the middle of the first picture, with the page standing still (v2.1170.0). */
  let asked = false;
  async function compile() {
    const cut = [], whole = [], met = new Set(); let as = null;
    scene.traverse(m => { if (!m.material || [].concat(m.material).every(q => met.has(q) && !m.isSkinnedMesh && !m.isInstancedMesh)) return; let c = null; for (const q of [].concat(m.material)) { met.add(q); if (q.clippingPlanes && q.clippingPlanes.length) c = q; } if (c) { cut.push(m); as = as || c; } else whole.push(m); });
    const T = new THREE.WebGLRenderTarget(4, 4), dot = new THREE.Scene(), eye = new THREE.PerspectiveCamera(), flat = new THREE.PlaneGeometry(0.1, 0.1), sun = gl.shadowMap.autoUpdate;
    const like = q => { const m = new THREE.Mesh(flat, new THREE.MeshBasicMaterial(q ? { clippingPlanes: q.clippingPlanes, clipIntersection: q.clipIntersection } : {})); m.position.z = -3; dot.clear(); dot.add(m); gl.shadowMap.autoUpdate = false; gl.setRenderTarget(T); gl.render(dot, eye); gl.setRenderTarget(null); gl.shadowMap.autoUpdate = sun; m.material.dispose(); };
    try { for (const [list, q] of [[cut, as], [whole, null]]) { if (list.length) like(q); for (const m of list) { gl.compile({ traverse: f => f(m), traverseVisible() {} }, cam, scene); if (await rest()) return; } } if (glass) glass.ready(); asked = true; } finally { flat.dispose(); T.dispose(); }
  }
  /* every shape and picture reaches the chip by itself, a few milliseconds at a time */
  async function handOver() { const T = new THREE.WebGLRenderTarget(4, 4, { samples: lite ? 0 : 4, colorSpace: THREE.SRGBColorSpace }); T.isXRRenderTarget = true; T.texture.internalFormat = 'RGBA8'; try { await window.TPGL.handOver(gl, scene, cam, T, gone); } finally { T.dispose(); } }
  async function ahead(w, h, go, free) {
    if (!w || !h) return true; resize(w, h); await handOver(); for (const e of [first + 900, T.behind + 300, T.faces + 300, T.party + 900, T.one + 1300, 200]) { if (dead) return true; draw(e); if (await done(free ? 2e4 : 6000) >= 6000 && !free) return false; }
    if (free) return true; const all = performance.now() + 3000; let ms = 0;
    for (;;) { ms = 0; for (const e of [300, first + 900, T.party + 1200, T.one + 2300]) { if (dead) return true; draw(e); await done(1500); draw(e + 20); ms = Math.max(ms, await done(1500)); } took.push(Math.round(ms)); if (ms <= MOST || performance.now() > all || !lighter()) break; }
    return Math.min(...took) < NEVER;
  }
  return { canvas, draw, ahead, resize, heads, lighter, dispose, took, above: () => actors.filter(a => a.out.visible).map(a => a.out.position.y - a.blob.position.y + 0.05), compile, compiled: () => asked && window.TPGL.asked(gl), lost: () => gl.getContext().isContextLost(), info: () => gl.info.render, film: () => film, shot: () => cur && cur.name, place: o.placeId };
}
