/* The director of Impostor's 3D film. It is given a list of moments (a clue, a vote, a reveal) and works out
   every frame from the time alone, so all phones see the same shot at the same moment, somebody who joins
   late lands on the right one, and a slow phone only draws fewer frames.
   Nothing here knows who the impostor is until the moment "reveal" says so: tests/check compares the pixels. */
import { THREE, clamp, lerp, ease, easeOut, back, rnd, wob, uni, toon, inkMat, glowMat, solid, canvasTex, shaft, P, merge, S, RB, rod, TAU, HP } from './stage.js';
import { acting } from './actor.js';
import { clearOf } from '../podium3d-kit.js?v=2';
import { lens } from '../lens.js';
export { cast, letGo } from './actor.js';
import { PLACES, makeTable, makeLamp } from './places.js';
export { ready } from './places.js';
import { shades } from './folk.js';
import { tieBands } from './tie.js';
import { makeStand, makeNote, makeGuardian, DAWN, signs, SIDED, UP as CALL, RISE, HIGH, WALK, OFF } from './stand.js';

/* The chip's instructions are ready, and all it knows about them is asked now, while it answers: whatever shows only later
   (rain outside a window) would ask at its first picture, and a chip that is stuck by then would hold the whole page */
const askedAll = all => { all = all || []; if (!all.every(p => p.isReady())) return false; for (const p of all) { p.getUniforms(); p.getAttributes(); } return true; };
export const CLUE = 3.3; // seconds a clue stays in close-up
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), WIDE = { finn: .9, wommy: .95, lumi: .98, koki: 1, koda: 1.06, paddy: 1.2, kiki: 1.2, roo: 1, wally: .95, maggie: 1.03 }, FORE = { paddy: -.38, roo: -.2, wally: -.2 }, ROOM = { roo: .72, wally: .72, paddy: .75, maggie: .68, kiki: .68, wommy: .38, lumi: .32, koda: .24, finn: .1 }, HOPS = { roo: 1, wally: 1, paddy: 2 };      // broad ones at the table, tails on the stand, the room a back, a shell or a tail needs before the Guardian's cloak, and who hops off the stand: a long tail would be dragged through its edge (1: it goes up in the air, 2: flat and stiff)

/* a page opened before v2.424.0 has no TPGL yet: it does without */
const GL = { size(r, w, h, px) { if (globalThis.TPGL) return globalThis.TPGL.size(r, w, h, px); r.setPixelRatio(px); r.setSize(w, h, false); }, free(r) { if (globalThis.TPGL) globalThis.TPGL.free(r); else r.dispose(); } };
export const rendererFor = (canvas, keep) => new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!keep });
/* A film is made in pieces, so that whoever waits for it can give the page its turn in between (v2.639.0). makeFilm: all of it at once;
   filmed: piece by piece, with rest() asked after each: null, or something to wait for. gone(): nobody wants it any more, then what is there goes away again. */
export function makeFilm(canvas, opt) { const g = making(canvas, opt); for (;;) { const r = g.next(); if (r.done) return r.value; } }
export async function filmed(canvas, opt, rest, gone = () => false) {
  const bin = {}, g = making(canvas, opt, bin); try { for (;;) { const r = g.next(); if (r.done) { bin.done = 1; return r.value; } const w = rest(); if (w) await w; if (gone()) return null; } }
  finally { if (!bin.done) { g.return(); if (bin.glass) bin.glass.dispose(); const done = (bin.actors || []).length; for (const a of bin.actors || []) a.dispose(); (opt.people || []).slice(done).forEach(c => c.dispose()); if (bin.scene) wipe(bin.scene); } }
}
const wipe = scene => scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) for (const m of [].concat(o.material)) { for (const k of ['map', 'gradientMap']) if (m[k]) m[k].dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); });
function* making(canvas, opt, bin = {}) {
  // opt: cast [character numbers], people [the loaded characters, from cast()], place, font, pics { front, wolf }, light, marks. Who the impostor is, it is told only at the reveal.
  const N = opt.cast.length, light = opt.light || false;
  const renderer = opt.renderer || rendererFor(canvas, opt.keep);
  renderer.shadowMap.enabled = !light; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = bin.scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.1, 140);
  const kit = { mat: toon({ rim: 1 }), set: toon({}), ink: light ? null : inkMat(), glow: glowMat(), win: glowMat(), light, cloth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }) };
  const texL = new THREE.TextureLoader(), coming = []; const pic = u => { let go = 0; coming.push(new Promise(f => { go = f; })); const t = texL.load(u, () => { t.ok = 1; go(); }, undefined, () => go()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const front = pic(opt.pics.front), wolf = pic(opt.pics.wolf);
  const cardG = new THREE.PlaneGeometry(0.46, 0.616), edgeG = RB(0.5, 0.656, 0.02, 0.01); edgeG.deleteAttribute('uv'); const edgeL = []; P(edgeL, edgeG, '#fffaf0'); const edgeM = merge(edgeL);
  const plain = canvasTex(128, 170, (c, w, h) => { c.fillStyle = '#e9edf8'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9d3ea'; c.beginPath(); c.roundRect(12, 12, w - 24, h - 24, 12); c.fill(); });
  kit.card = () => { const g = new THREE.Group(), e = new THREE.Mesh(edgeM, kit.set); e.castShadow = true; const a = new THREE.Mesh(cardG, new THREE.MeshBasicMaterial({ map: front, color: '#e4dccf' })); a.position.z = 0.0135; const b = new THREE.Mesh(cardG, new THREE.MeshBasicMaterial({ map: plain, color: '#e4dccf' })); b.position.z = -0.0135; b.rotation.y = Math.PI; g.add(e, a, b); g.userData = { inner: b.material }; if (kit.ink) { const i = new THREE.Mesh(edgeM, kit.ink); g.add(i); } return g; };

  /* seats: an arc open to the front, the way a stage or a TV set is, for 3 to 10 people */
  const spread = N <= 3 ? 2.2 : lerp(2.9, 4.75, (N - 4) / 6), Rs = Math.max(2.5, (N - 1) * 1.72 / spread), Rt = Rs - 0.66;
  /* broad ones get a little more of the table than slim ones, so elbows, ears and wings keep off the neighbour (tests/clip.mjs measures it) */
  const wide = opt.cast.map((_, i) => WIDE[(opt.people && opt.people[i] || 0).id] || 1), way = [0]; for (let i = 1; i < N; i++) way.push(way[i - 1] + (wide[i - 1] + wide[i]) / 2);
  const seat = i => { const a = -HP + (N > 1 ? (way[i] / way[N - 1] - 0.5) * spread : 0); return { a, x: Math.cos(a) * Rs, z: Math.sin(a) * Rs, ry: Math.PI - a }; };
  const seats = opt.cast.map((_, i) => seat(i)), top = 0.22;
  yield; const room = PLACES[opt.place](kit); scene.add(room.group); yield;
  const table = makeTable(kit, Rt, opt.place); scene.add(table); const lamp = makeLamp(kit, opt.place); scene.add(lamp);
  yield; const A = bin.actors = []; for (let i = 0; i < opt.cast.length; i++) { const a = yield* acting(opt.cast[i], opt.place, kit, opt.people[i]); A.push(a); yield; a.root.position.set(seats[i].x, 0, seats[i].z); a.root.rotation.y = seats[i].ry; scene.add(a.root); a.s = seats[i]; a.seat = i; if (a.C.coat && a.C.coat.stale) { a.C.coat.fit(); yield; } }
  const sat = A.map(a => [a.s.x * (1 + a.back / Rs), a.s.z * (1 + a.back / Rs)]), own = PLACES[opt.place].set; const stools = own.stools(kit, sat); stools.name = 'stool'; scene.add(stools); // a stool stands where its sitter needs it
  const spots = shades(sat.map(([x, z]) => ({ k: 1.35, g: { visible: true, position: V(x, room.floor, z) } }))); spots.tick(); scene.add(spots.mesh); // and a soft shade where it meets the floor, on every device
  /* where everybody is just now: at their place, or at the stand in front of the table (stand.js). Every look, camera and card goes by this, never by the chair */
  const at = seats.map(s => ({ ...s, y: 0, on: 0 })), Zs = Rs + 1.5, stand = makeStand(kit, opt.place, Zs, room.floor), note = makeNote(kit), sign = signs(), guard = makeGuardian(kit); scene.add(stand, note, guard);
  yield; const paddles = A.map(a => { const g = sign(kit); a.body.add(g); return g; });
  // slips of paper with the clues, pencils
  const slips = A.map(a => { const g = new THREE.Group(), e = []; P(e, RB(0.74, 0.44, 0.012, 0.005), '#fff8e6'); g.add(solid(e, kit.set, kit.ink)); a.body.add(g); const pe = []; rod(pe, [0, 0, 0], [0, 0.42, 0], 0.028, '#f2b632', 0.028, 6); rod(pe, [0, 0, 0], [0, -0.08, 0], 0.028, '#f3dcb8', 0.004, 6); P(pe, S(0.03, 8, 6), '#e8657a', [0, 0.43, 0]); const p = solid(pe, kit.set, kit.ink); a.body.add(p); return { g, p, line: null }; });
  const writeSlip = c => { const S0 = slips[c.seat]; if (!S0 || !c.text || S0.text === c.text) return; if (S0.line) { S0.line.material.map.dispose(); S0.line.material.dispose(); S0.line.geometry.dispose(); S0.g.remove(S0.line); } S0.text = c.text; const tx = canvasTex(296, 176, (x, w, h) => { x.fillStyle = '#fff8e6'; x.fillRect(0, 0, w, h); x.fillStyle = '#9db4dd'; for (let k = 1; k < 5; k++) x.fillRect(10, k * 36, w - 20, 2); x.fillStyle = '#2a2140'; x.textAlign = 'center'; x.textBaseline = 'middle'; let f = 62; do { x.font = `${f}px ${opt.font}`; f -= 2; } while (x.measureText(c.text).width > w - 30); x.fillText(c.text, w / 2, h / 2 + 4); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.416), new THREE.MeshBasicMaterial({ map: tx, color: '#efe6d8' })); m.position.z = 0.009; slips[c.seat].g.add(m); slips[c.seat].line = m; };
  yield; // red string: who voted for whom
  const strG = new THREE.CylinderGeometry(0.034, 0.034, 1, 8); strG.translate(0, 0.5, 0); const strM = new THREE.MeshBasicMaterial({ color: '#ff3b46' }); const pinL = []; P(pinL, S(0.075, 12, 8), '#ff3b46'); const pinG = merge(pinL);
  const strings = A.map(() => { const m = new THREE.Mesh(strG, strM); const h = new THREE.Mesh(pinG, kit.set); scene.add(m, h); return { m, h }; });
  // the wolf's shadow, seen only after the reveal
  const sh = new THREE.Shape(); sh.moveTo(-2.7, -3.4); sh.lineTo(-2.45, -2.2); sh.lineTo(-2.6, -2.0); sh.lineTo(-1.95, -1.35); sh.lineTo(-2.25, -1.0); sh.lineTo(-1.62, -0.62); sh.lineTo(-2.05, -0.1); sh.lineTo(-1.62, 0.02); sh.lineTo(-1.9, 0.62); sh.lineTo(-1.5, 0.72); sh.lineTo(-1.46, 1.3); sh.lineTo(-1.62, 2.0); sh.lineTo(-1.42, 3.0); sh.lineTo(-0.86, 2.35); sh.lineTo(-0.5, 1.95); sh.quadraticCurveTo(0, 2.12, 0.5, 1.95); sh.lineTo(0.86, 2.35); sh.lineTo(1.42, 3.0); sh.lineTo(1.62, 2.0); sh.lineTo(1.46, 1.3); sh.lineTo(1.5, 0.72); sh.lineTo(1.9, 0.62); sh.lineTo(1.62, 0.02); sh.lineTo(2.05, -0.1); sh.lineTo(1.62, -0.62); sh.lineTo(2.25, -1.0); sh.lineTo(1.95, -1.35); sh.lineTo(2.6, -2.0); sh.lineTo(2.45, -2.2); sh.lineTo(2.7, -3.4); sh.closePath();
  const eye = k => { const e = new THREE.Shape(); e.moveTo(k * 0.28, 0.62); e.quadraticCurveTo(k * 0.62, 0.98, k * 1.0, 1.0); e.quadraticCurveTo(k * 0.86, 0.52, k * 0.28, 0.62); return e; }; const smile = new THREE.Shape(); smile.moveTo(-0.72, 0.16); smile.quadraticCurveTo(0, -0.42, 0.82, 0.28); smile.quadraticCurveTo(0.1, -0.22, -0.72, 0.16);
  const wm = new THREE.MeshBasicMaterial({ color: '#12081f', transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide }), we = new THREE.MeshBasicMaterial({ color: '#ffc93a', transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide }); const wolfS = new THREE.Group(); wolfS.add(new THREE.Mesh(new THREE.ShapeGeometry(sh, 24), wm)); for (const s of [eye(1), eye(-1), smile]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 16), we); m.position.z = 0.03; m.renderOrder = 3; wolfS.add(m); } const glowT = canvasTex(256, 256, (c, w) => { const q = c.createRadialGradient(w / 2, w / 2, 10, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,120,70,1)'); q.addColorStop(0.45, 'rgba(214,40,110,.75)'); q.addColorStop(1, 'rgba(90,20,160,0)'); c.fillStyle = q; c.fillRect(0, 0, w, w); }); const wb = new THREE.MeshBasicMaterial({ map: glowT, transparent: true, opacity: 0, depthWrite: false, fog: false }); const wbm = new THREE.Mesh(new THREE.PlaneGeometry(10, 9), wb); wbm.position.set(0, 0.6, -0.06); wbm.renderOrder = -1; wolfS.add(wbm); wolfS.visible = false; scene.add(wolfS);
  // a speech bubble crossed out, over whoever may not talk today
  const mute = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.8), new THREE.MeshBasicMaterial({ map: canvasTex(256, 216, (c) => { c.lineJoin = c.lineCap = 'round'; c.fillStyle = '#fffdf6'; c.strokeStyle = '#170f22'; c.lineWidth = 12; c.beginPath(); c.roundRect(16, 14, 224, 140, 46); c.fill(); c.stroke(); c.beginPath(); c.moveTo(98, 150); c.lineTo(112, 200); c.lineTo(150, 150); c.fill(); c.stroke(); c.fillStyle = '#fffdf6'; c.fillRect(100, 138, 48, 14); c.fillStyle = '#170f22'; for (const x of [80, 128, 176]) { c.beginPath(); c.arc(x, 84, 12, 0, TAU); c.fill(); } c.strokeStyle = '#e2322f'; c.lineWidth = 20; c.beginPath(); c.moveTo(62, 128); c.lineTo(194, 40); c.stroke(); }), transparent: true, depthWrite: false, fog: false })); mute.visible = false; mute.renderOrder = 4; scene.add(mute);
  // confetti for the ending
  const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.17), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 130), o3 = new THREE.Object3D(), cc = new THREE.Color(); for (let i = 0; i < 130; i++) conf.setColorAt(i, cc.set(['#ffd23e', '#ff5f8f', '#4fb8ff', '#7ddf7a', '#ffffff', '#b98aff'][i % 6])); conf.frustumCulled = false; scene.add(conf);
  yield; // light: the lamp above the table is the same in every place
  const Lt = room.light, hemi = new THREE.HemisphereLight(Lt.sky, Lt.ground, Lt.amb); scene.add(hemi);
  const key = new THREE.SpotLight(Lt.key, Lt.keyK, 26, 1.05, 0.55, 1.5); key.position.set(0, 5.2, 0.4); key.target.position.set(0, 0, 0); key.castShadow = !light; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; key.shadow.camera.near = 1.9; key.shadow.camera.far = 14; scene.add(key, key.target);
  const face = new THREE.PointLight(Lt.key, 1.9, 7, 1.2); face.position.set(0, 1.15, 0.2); scene.add(face); // bounce from the table, so faces under the lamp stay readable
  const moon = new THREE.DirectionalLight(Lt.moon, Lt.moonK); moon.position.set(...Lt.moonAt); scene.add(moon);
  const fill = new THREE.DirectionalLight('#ffe9d0', 0.55); fill.position.set(0, 3, 9); scene.add(fill);
  scene.background = new THREE.Color(Lt.bg); scene.fog = new THREE.Fog(...Lt.fog); uni.rim.value.set(Lt.rim); uni.rimK.value = 0.3;
  const beam = shaft(0.85, 3.4, 4.9, Lt.key, opt.place === 'study' ? 0.17 : 0.1); beam.position.y = 4.2; scene.add(beam);


  /* ---------- the story: a list of moments ----------
     { k: kind, at: second, … }. A moment runs until the next one starts, however long that is, so the
     film can follow real people: a clue that takes four seconds or forty.
     lobby · open · deal · write { who? } · clue { seat, text } · debate · say { seat, talk } · choose ·
     hello { seat } (somebody has just come into the lobby) · count { votes: { seat: seat } } · tie { tied, win } · accused { seat } · reveal { seat, wolf, d } · hunt ·
     guess { seat } · after { win: 'town' | 'wolf', wolf: [seats] } · sleep · wake · silenced { seat } · leave { seat }
     stand { seat, says: [{ at, len }] } · decide { seat } · verdict { seat, order: [{ seat, away }] } · stays { seat } ·
     leave { seat } from the stand too · note { seat, open } · reveal { seat, wolf, d, empty: their card on the empty place }
     dawn { seat, kind: 'taken' | 'saved', hit }: what the night did; both begin alike, to the last second ·
     Any moment may say how light it is: day 0 (night) to 1. */
  let marks = [];
  const F = { opt, scene, cam, renderer, seats, actors: A, N, room, stand, at, table, note, lift: 0 }; // stand to note: for tests/flights.mjs
  // a moment that names somebody who isn't at this table (they left, or were removed, while it was on) is left out: no camera,
  // no eyes and no card can go to an empty place (tests/comings.mjs)
  const sits = s => s === undefined || s === null || (s >= 0 && s < N), here = m => sits(m.seat) && (m.tied || []).every(sits);
  const only = m => { if (Array.isArray(m.wolf) && !m.wolf.every(sits)) m.wolf = m.wolf.filter(sits); if (m.order) m.order = m.order.filter(o => sits(o.seat)); if (m.votes) for (const k in m.votes) if (!sits(+k) || !sits(m.votes[k])) delete m.votes[k]; return m; };
  F.setMarks = list => {
    marks = list.filter(here).map(only).sort((a, b) => a.at - b.at); if (!marks.length) marks = [{ k: 'lobby', at: 0 }];
    marks.forEach((m, i) => { m.i = i; m.end = i + 1 < marks.length ? marks[i + 1].at : Infinity; if (m.k === 'reveal' && m.d === undefined) m.d = 2.4; if (m.k === 'clue') writeSlip(m); });
    F.marks = marks;
  };
  F.write = (seat, text) => writeSlip({ seat, text });
  F.gone = new Set(); // seats that have left the table
  // the light of the day follows the moments, slowly
  const dayAt = t => { let d = 0; for (const m of marks) { if (m.at > t) break; if (m.day !== undefined) d = lerp(d, m.day, ease((t - m.at) / (m.dawn || 3))); } return d; };
  const nowAt = t => { let i = marks.length - 1; while (i > 0 && marks[i].at > t) i--; return marks[i]; };
  const lastOf = (t, k, f) => { for (let i = marks.length - 1; i >= 0; i--) { const m = marks[i]; if (m.at <= t && m.k === k && (!f || f(m))) return m; } return null; };
  /* ---------- the stand: who is there, and since when ----------
     from the call to the end of the vote; whoever may stay goes back to their place, whoever is sent away walks off, and only somebody with a last guess turns round once more */
  const STAND = { stand: 1, decide: 1, verdict: 1, stays: 1, leave: 1, note: 1, reveal: 1, guess: 1 }, BACK = 2.4; // seconds until the picture goes back to the table with them
  function court(t) { // the call that is on, or null
    const cur = nowAt(t); if (!STAND[cur.k]) return null; let k = cur.i; while (k >= 0 && marks[k].k !== 'stand') { if (!STAND[marks[k].k]) return null; k--; } if (k < 0) return null;
    const c = { m: marks[k], seat: marks[k].seat, u: t - marks[k].at, stays: null, left: null, guess: null }; for (let j = k + 1; j <= cur.i; j++) { const x = marks[j]; if (x.seat !== c.seat) continue; if (x.k === 'stays') c.stays = x; if (x.k === 'leave') { c.left = x; c.guess = null; } if (x.k === 'guess') c.guess = x; }
    c.gone = !!c.left && !c.guess && t > c.left.at + WALK; c.here = c.u >= RISE && !(c.stays && t >= c.stays.at + BACK) && !c.gone; return c;
  }
  const off = OFF[opt.place], offL = Math.hypot(...off), headTo = (x, z) => Math.atan2(-z, x), near0 = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  function place(t, c) {
    for (let i = 0; i < N; i++) { const w = at[i], q = seats[i]; w.x = q.x; w.z = q.z; w.ry = q.ry; w.y = 0; w.on = w.step = w.hop = w.tail = 0; }
    if (!c || !c.here) return; const w = at[c.seat], q = seats[c.seat], a = A[c.seat], ground = room.floor + a.feet; w.on = 1;
    const side = Math.abs(q.x) > 0.3 ? Math.sign(q.x) : c.seat % 2 ? 1 : -1, k = clamp((c.u - RISE) / 1.2, 0, 1), x0 = side * 2.9, z0 = Zs - 1.0; let g = 0;
    const fore = (FORE[(opt.people && opt.people[c.seat] || 0).id] || 0) * (opt.place === 'library' ? 0 : 1) * ease((k - 0.7) / 0.3);      // the library's stand is open behind, its lectern in front
    if (SIDED[opt.place]) stand.scale.x = side;
    w.x = lerp(x0, 0, k); w.z = lerp(z0, Zs, k) + fore; w.y = ground + HIGH * (ease((k - 0.3) / 0.16) + ease((k - 0.5) / 0.16)) / 2; const go = headTo(-x0, Zs - z0); w.ry = go + near0(go, HP) * ease((c.u - RISE - 1.0) / 0.55); g = 1 - ease((c.u - RISE - 1.1) / 0.2);
    if (c.left && !c.guess) { const u = t - c.left.at, d = ease(u / 0.6), v = clamp((u - 0.35) / (WALK - 0.35), 0, 1), run = v * v * (1.6 - 0.6 * v); w.x = off[0] * run; w.z = Zs + fore * (1 - d) + off[1] * run; const h = headTo(off[0], off[1]); w.ry = HP + near0(HP, h) * d; const far = run * offL; const hops = HOPS[(opt.people && opt.people[c.seat] || 0).id], s = clamp((far - 0.95) / 1.5, 0, 1);
      if (hops) { w.y = ground + HIGH * (1 - s * s) + (hops > 1 ? 1.7 : 1.1) * s * (1 - s); w.tail = Math.sin(Math.pow(s, 1.4) * Math.PI) * 0.65; } else w.y = ground + HIGH * (2 - ease((far - 1.1) / 0.28) - ease((far - 1.46) / 0.28)) / 2;
      g = ease((u - 0.3) / 0.3) * (hops ? 1 - ease((far - 0.7) / 0.25) * (1 - ease((far - 2.45) / 0.2)) : 1); }
    w.step = Math.sin(t * 8.6) * g; w.hop = Math.abs(Math.sin(t * 8.6)) * 0.05 * g;
  }
  const CALM = { write: 1, debate: 1, choose: 1, say: 1, clue: 1, guess: 1, sleep: 1 };

  /* ---------- acting: the same for everyone, by seat and time, never by role ---------- */
  const hd = i => V(at[i].x, 1.12 + at[i].y, at[i].z);
  const local = (i, p) => V(p.x - at[i].x, 0, p.z - at[i].z).applyAxisAngle(UP, -at[i].ry);
  const look = (i, p, py = p.y || 1.12, share = 0.72) => {
    const q = local(i, p), w = clamp(Math.atan2(-q.z, q.x), -1.5, 1.5), v = Math.atan2(py - 1.2 - at[i].y, Math.hypot(q.x, q.z));
    return { yaw: clamp(w * share, -1.05, 1.05), gx: clamp((w - clamp(w * share, -1.05, 1.05)) * 2.2, -1, 1), pitch: v * 0.55, gy: clamp(v * 1.5, -1, 1) };
  };
  const REST = { yaw: 0, pitch: 0, tilt: 0, gx: 0, gy: 0, lid: 0.1, brow: 0, arch: 0, lean: 0, bob: 0, turn: 0, mouth: 0, oh: 0, glad: 0, smile: 0.9, worry: 0, hold: 0, slip: 0, pen: 0, ay: 0.5, az: -0.5, by: 0.5, bz: -0.5 };
  const HOLD = { ay: 0.98, az: 0.02, by: 0.98, bz: 0.02, hold: 1 };
  const mixPose = (a, b, k) => { for (const q in b) a[q] = lerp(a[q], b[q], k); return a; };
  const MOOD = {
    easy: q => ({ brow: 0.05 + q(4) * 0.3, lid: 0.05, tilt: (q(5) - 0.5) * 0.18, smile: 0.7 + q(6) * 0.4 }),
    wary: q => ({ brow: -0.2 - q(4) * 0.35, lid: 0.14 + q(5) * 0.2, arch: q(6) > 0.5 ? 0.8 : -0.8, lean: 0.06 * q(7), smile: 0.1 + q(8) * 0.4 })
  };
  // looking about: at somebody, at the table, out into the place; a new look every few seconds
  const glance = (i, k, mood) => {
    const q = n => rnd(i * 31.7 + k * 7.31 + n), s = q(1); let to;
    if (s < 0.6) { let o = Math.floor(q(2) * N) % N; if (o === i || F.gone.has(o)) o = there((o + 1) % N, i); to = look(i, hd(o)); }
    else to = s < 0.82 ? look(i, V(0, 0, 0), 0.3) : look(i, V((q(3) - 0.5) * 8, 0, 5));
    return { ...REST, ...to, ...MOOD[mood](q) };
  };
  const about = (p, i, t, m, mood) => {
    const per = 2.5 + rnd(i * 3.3 + 61) * 1.7, u = (t - m.at) / per + rnd(i + 62), k = Math.floor(u);
    mixPose(p, mixPose(glance(i, k - 1, mood), glance(i, k, mood), ease((u - k) * per / 0.45)), ease((t - m.at - rnd(i + 60) * 0.25) / 0.5));
  };
  const writing = (p, i, t, m, r, hit) => {
    hit(m.at - 0.1 + r(5) * 0.3, 0.5, { ...REST, yaw: (r(6) - 0.5) * 0.3, pitch: -0.36, gy: -0.8, lean: 0.12, ay: 0.55, az: -0.3, by: 0.75, bz: -0.42, pen: 1, tilt: (r(7) - 0.5) * 0.25 });
    if (t < m.at) return;
    p.ay += Math.sin(t * 13 + i * 2) * 0.07; p.az += Math.sin(t * 19 + i) * 0.04; // the pencil
    const per = 4.4 + r(8) * 2, u = (t - m.at - 1.2 - r(8) * 1.6) / per, k = Math.floor(u), s = (u - k) * per, g = k < 0 ? 0 : ease(s / 0.3) - ease((s - 0.9) / 0.3); // a thought: eyes up, then back
    p.pitch += g * 0.5; p.gy += g * 1.5; p.gx += g * (rnd(i * 5 + k) > 0.5 ? 0.8 : -0.8);
  };
  // a wave to whoever is watching, the same for all: one arm up, the other hand stays on the table
  const wave = (p, i, t, at, len, c) => { const k = ease((t - at - 0.2) / 0.4) * (1 - ease((t - at - len + 0.7) / 0.5)); if (k <= 0) return; mixPose(p, { ...REST, ...look(i, c, c.y), brow: 0.45, lid: 0.02, smile: 1.1, mouth: 0.55, lean: 0.04, tilt: 0.08 * Math.sin((t - at) * 2.2), ay: -0.55 + 0.22 * Math.sin((t - at) * 8.5), az: 0.95 }, k); p.bob += 0.02 * k * Math.abs(Math.sin((t - at) * 4.2)); };
  const turnTo = (p, i, t, at, len, seat) => { if (rnd(i * 5.9 + seat) > 0.7) return; const a = at + 0.35 + rnd(i * 2.3 + seat) * 0.6; mixPose(p, { ...REST, ...look(i, hd(seat)), brow: 0.2, smile: 1 }, ease((t - a) / 0.45) * (1 - ease((t - at - len + 0.4) / 0.5))); };
  const ACT = {
    // before a match everybody is at ease; when the picture comes close, that one waves
    lobby(p, i, t, m) { about(p, i, t, m, 'easy'); const s = slot('lobby', t - m.at, m.i + (opt.seed || 0)); if (s.what !== 'meet') return; const e = met(s); if (e === i) wave(p, i, t, t - s.x, s.len, eyeOf(e, s.id)); else turnTo(p, i, t, t - s.x, s.len, e); },
    hello(p, i, t, m) { about(p, i, t, m, 'easy'); if (m.seat === i) wave(p, i, t, m.at, 4.2, eyeOf(i, m.i)); else turnTo(p, i, t, m.at, 4.2, m.seat); },
    open(p, i, t, m, r, hit) { hit(m.at + 0.4 + r(1), 0.7, { ...look(i, hd((i + 1) % N)), brow: 0.3 }); hit(m.at + 2.6 + r(2), 0.7, { ...look(i, V(0, 0, 3)), brow: 0 }); },
    // the deal: follow the card, take it, look, look up without a flicker
    deal(p, i, t, m, r, hit) {
      const a = m.at + 0.35 + i * 0.16;
      hit(a, 0.4, { ...look(i, V(0, 0, 0), 0.3), brow: 0.35 }); hit(a + 1.15, 0.45, { ...HOLD, yaw: 0, gx: 0, pitch: -0.2, gy: -0.7, brow: 0.1 });
      hit(m.at + 3.1, 0.35, { pitch: 0, gy: 0, gx: r(3) > 0.5 ? 1 : -1, lid: 0.42, brow: -0.35, arch: r(4) > 0.5 ? 1 : -1 }); hit(m.at + 3.95, 0.3, { gx: r(3) > 0.5 ? -1 : 1 });
      if (t > m.at + 5.6) about(p, i, t, { at: m.at + 5.6 }, 'wary');
    },
    write(p, i, t, m, r, hit) { if (m.who === undefined || m.who === i) writing(p, i, t, m, r, hit); else about(p, i, t, m, 'easy'); },
    // the writer lifts the slip, the rest turn to it
    clue(p, i, t, m, r, hit) {
      const a = m.at, n = m.i;
      if (m.seat === i) { hit(a + 0.15, 0.45, { ...REST, ay: 0.7, az: 0.42, by: 0.7, bz: 0.42, slip: 1, yaw: 0, brow: 0.55, lean: 0.03 }); hit(a + 2.6, 0.4, { gx: 0.9, arch: 0.6 }); }
      else { hit(a + 0.1 + r(n) * 0.4, 0.45, { ...REST, ...look(i, hd(m.seat)), brow: 0.15 }); hit(a + 1.6 + r(n + 20) * 0.6, 0.4, { brow: -0.45, lid: 0.34, arch: r(n + 30) > 0.5 ? 1 : -1, tilt: (r(n + 31) - 0.5) * 0.3 }); }
      if (t > a + CLUE + 0.6) about(p, i, t, { at: a + CLUE + 0.6 }, 'wary');
    },
    debate: (p, i, t, m) => about(p, i, t, m, 'wary'),
    // somebody talks: they lean in, everybody turns
    say(p, i, t, m, r, hit) {
      const a = m.at, talk = m.talk || 1.6;
      if (m.seat === i) {
        hit(a, 0.35, { ...REST, ...look(i, V(0, 0, 3.4)), brow: 0.35, lean: 0.12, ay: 0.1, az: 0.25 });
        if (t > a && t < a + talk) { p.mouth = Math.abs(Math.sin((t - a) * 11)) * 0.9; p.bob = Math.abs(Math.sin((t - a) * 7)) * 0.03; p.az += Math.sin((t - a) * 9) * 0.16; }
      } else hit(a + r(m.i) * 0.35, 0.4, { ...REST, ...look(i, hd(m.seat)), brow: -0.2, lid: 0.2, arch: (m.i + i) % 2 ? 0.7 : -0.7 });
    },
    choose: (p, i, t, m) => about(p, i, t, m, 'wary'),
    // everybody points at once, and the string runs
    count(p, i, t, m, r, hit) {
      const v = m.votes[i]; if (v === undefined || v === null) return about(p, i, t, m, 'wary');
      const q = local(i, hd(v)), w = Math.atan2(-q.z, q.x), a = m.at + 0.25;
      hit(a, 0.3, { ...REST, ...look(i, hd(v)), brow: -0.5, lid: 0.18, lean: 0.1, ...(w >= 0 ? { by: 0.5, bz: -0.5, ay: 0.5, az: -0.5 } : {}) });
      hit(a + 0.15, 0.22, w < 0 ? { ay: clamp(w, -1.2, 0.2), az: 0.12 } : { by: clamp(-w, -1.2, 0.2), bz: 0.12 });
    },
    accused(p, i, t, m, r, hit) {
      if (i !== m.seat) return hit(m.at + 0.1 + r(40) * 0.3, 0.5, { ...REST, ...look(i, hd(m.seat)), brow: 0.1, lid: 0.1, lean: 0.06 });
      hit(m.at, 0.4, { ...REST, ...HOLD, yaw: 0, brow: 0.5, worry: 0.5, smile: -0.2, lid: 0 }); hit(m.at + 1.0, 0.25, { gx: 0.9 }); hit(m.at + 1.7, 0.25, { gx: -0.9 }); hit(m.at + 2.4, 0.3, { gx: 0, gy: 0, pitch: -0.08, lid: 0.2, brow: 0 });
    },
    // from here on everybody knows
    reveal(p, i, t, m, r, hit) {
      const T = m.at + m.d;
      if (i === m.seat) { hit(m.at, 0.4, { ...REST, ...HOLD, yaw: 0, lid: 0.15 }); if (m.wolf) hit(T + 0.45, 0.3, { lid: 0.3, brow: -0.6, arch: 1, smile: 1.1, pitch: 0.05, gy: 0.1, lean: 0.08 }); else hit(T + 0.4, 0.3, { lid: 0.02, brow: 0.7, mouth: 0.8, smile: 1 }); }
      else hit(T + 0.55 + r(41) * 0.25, 0.25, { ...look(i, hd(m.seat)), brow: 0.95, lid: 0, lean: -0.08, mouth: 0.9, oh: 1, ay: -0.2, az: 0.5, by: -0.2, bz: 0.5 });
    },
    hunt: (p, i, t, m) => about(p, i, t * 1.6, { at: m.at * 1.6 }, 'wary'),
    guess(p, i, t, m, r, hit) {
      if (i !== m.seat) return hit(m.at + r(43) * 0.4, 0.5, { ...REST, ...look(i, hd(m.seat)), brow: -0.1, lid: 0.12, lean: 0.05 });
      hit(m.at, 0.5, { ...REST, brow: -0.25, arch: 0.8, tilt: 0.12, pitch: 0.12, gy: 0.7, ay: 0.95, az: 0.55 }); p.poses = [['think', 1]]; if (t > m.at) { p.gx = Math.sin((t - m.at) * 0.9) * 0.8; p.az += Math.sin(t * 6) * 0.05; }
    },
    after(p, i, t, m, r, hit) {
      const a = m.at + r(42) * 0.3, glad = m.win === 'none' ? true : (m.win === 'wolf') === [].concat(m.wolf).includes(i);
      if (glad) { hit(a, 0.3, { ...REST, lid: 1, glad: 1, brow: 0.8, mouth: 0.95, ay: 0.1, az: 0.85, by: 0.1, bz: 0.85, pitch: 0.1 }); }
      else hit(a, 0.35, { ...REST, lid: 0.25, brow: 0.4, worry: 0.8, smile: -0.5, tilt: r(44) > 0.5 ? 0.14 : -0.14, pitch: -0.12, ay: 0.9, az: 0.3, by: 0.9, bz: 0.3 }); // "oh no", hands to the cheeks
      const calm = ease((t - m.at - 6) / 1.2);
      if (t > a) { const v = ease((t - a) / 0.4) * (1 - calm); if (glad) { p.bob = Math.abs(Math.sin((t - a) * 6 + i)) * 0.09 * v; p.tilt = Math.sin((t - a) * 6 + i * 2) * 0.09 * v; } else p.yaw = Math.sin((t - a) * 3 + i) * 0.12 * v; }
      if (calm > 0) about(p, i, t, { at: m.at + 6 }, 'easy');
    },
    tie: (p, i, t, m) => about(p, i, t, m, 'wary'),
    // the night: everyone sleeps, all ten alike, whoever is awake behind their screen
    sleep(p, i, t, m, r, hit) { hit(m.at + 0.3 + r(45) * 0.7, 1.1, { ...REST, lid: 1, brow: 0.15, pitch: -0.42, gy: -0.6, tilt: r(46) > 0.5 ? 0.16 : -0.16, lean: 0.1, ay: 0.7, az: -0.35, by: 0.7, bz: -0.35 }); const k = ease((t - m.at - 1.4) / 0.8); p.bob += Math.sin(t * 1.25 + i) * 0.018 * k; p.pitch += Math.sin(t * 1.25 + i) * 0.03 * k; },
    wake(p, i, t, m, r, hit) { const a = m.at + 0.5 + r(47) * 0.7; hit(m.at - 1, 0.1, { ...REST, lid: 1, pitch: -0.4, tilt: r(46) > 0.5 ? 0.16 : -0.16 }); hit(a, 0.5, { ...REST, lid: 0.45, mouth: 0.7, pitch: 0.12, ay: 0.2, az: 0.9, by: 0.2, bz: 0.9 }); hit(a + 1.1, 0.5, { ...REST, lid: 0.06, brow: 0.35 }); if (t > a + 1.8) about(p, i, t, { at: a + 1.8 }, 'easy'); },
    silenced(p, i, t, m, r, hit) {
      ACT.wake(p, i, t, m, r, hit); const a = m.at + (m.hit || 2.1) - 0.2;
      if (i === m.seat) hit(a, 0.35, { ...REST, lid: 0, brow: 0.8, worry: 0.5, mouth: 0.3, oh: 1, ay: 1.0, az: 0.78, by: 1.0, bz: 0.78 }); // both hands at the mouth: not a word today
      else hit(a + r(48) * 0.4, 0.4, { ...REST, ...look(i, hd(m.seat)), brow: 0.5, lid: 0.03 });
    },
    /* The stand. Whoever is called looks up, gets up and goes; they speak with their hands, look from one to the next and wait. The others listen.
       What anybody does here goes by the seat and the time alone: a true word and a made-up one look alike. */
    stand(p, i, t, m, r, hit) {
      const u = t - m.at; if (i !== m.seat) { hit(m.at + 0.15 + r(m.i) * 0.35, 0.5, { ...REST, ...look(i, hd(m.seat)), brow: 0.1, lid: 0.1, lean: 0.05, smile: 0.3 }); if (u > 4) { const per = 3.1 + r(71) * 1.6, k = Math.floor(u / per + r(72)); hit(m.at + 4, 0.8, { ...look(i, hd(m.seat)), ...[{ brow: -0.3, lid: 0.22, arch: 0.7, tilt: 0.1 }, { brow: 0.35, lid: 0.04, arch: 0, tilt: -0.08 }, { brow: 0, lid: 0.12, arch: -0.6, tilt: 0.05 }][(k + i) % 3] }); } return; }
      if (u < RISE) { hit(m.at, 0.3, { ...REST, brow: 0.7, lid: 0, smile: 0.1, oh: 0.6, mouth: 0.2, pitch: 0.1, gy: 0.4 }); hit(m.at + 0.65, 0.5, { brow: 0.25, oh: 0, mouth: 0, lean: 0.16, bob: 0.14, pitch: -0.05, gy: 0 }); return; }
      speak(p, i, t, m, u);
    },
    decide(p, i, t, m, r, hit) { if (i === m.seat) return wait4(p, i, t, m, 0.5); about(p, i, t, m, 'wary'); const per = 3.4 + r(73) * 1.4, u = (t - m.at) / per + r(74), k = ease((u % 1) * per / 0.5) - ease(((u % 1) * per - per * 0.55) / 0.5); mixPose(p, { ...look(i, hd(m.seat)), brow: -0.1, lid: 0.12 }, k); },
    /* all signs come up with their backs to the light, and turn one after the other */
    verdict(p, i, t, m, r, hit) {
      const j = m.order.findIndex(o => o.seat === i), c = nowTurn(m, t); if (i === m.seat) { const e = m.order[Math.min(m.order.length - 1, Math.max(0, c))]; const a = m.at + turnAt(m, Math.max(0, c)) - 0.35; wait4(p, i, t, m, 0.6, e ? e.seat : undefined, a); return; }
      const mine = j >= 0 ? m.at + turnAt(m, j) : Infinity; hit(m.at + r(75) * 0.2, 0.45, { ...REST, ...(j >= 0 ? HOLDUP : {}), yaw: 0, brow: 0.05, lid: 0.08, smile: 0.2 }); if (j >= 0) { hit(mine - 0.25, 0.25, { brow: 0.35, lean: 0.05, lid: 0.03 }); hit(mine + 0.5, 0.4, { ...look(i, hd(m.seat), undefined, 0.5), brow: 0.05 }); } else hit(m.at + 0.4, 0.5, look(i, hd(m.seat)));
    },
    stays(p, i, t, m, r, hit) {
      const u = t - m.at; if (i === m.seat) { if (u < BACK) { wait4(p, i, t, m, 0.4); hit(m.at + 0.15, 0.35, { brow: 0.6, lid: 0.02, worry: 0.3 }); hit(m.at + 0.75, 0.55, { lid: 1, brow: 0.25, mouth: 0.35, smile: 0.7, worry: 0, pitch: -0.12, bob: -0.05 }); hit(m.at + 1.7, 0.4, { lid: 0.08, mouth: 0.1, smile: 1.1, pitch: 0.02, bob: 0, brow: 0.35 }); return; } hit(m.at + BACK, 0.3, { ...REST, smile: 1, brow: 0.35, lid: 0.05, ...look(i, hd(there((i + 1) % N, i))) }); if (u > BACK + 2.2) about(p, i, t, { at: m.at + BACK + 2.2 }, 'easy'); return; }
      const nb = Math.abs(i - m.seat) === 1; hit(m.at + 0.2 + r(76) * 0.4, 0.5, { ...REST, ...look(i, hd(m.seat)), brow: 0.35, smile: 0.7, lid: 0.05, ...(nb && u > BACK ? { tilt: 0.12 * (i - m.seat), lean: -0.05 } : {}) }); if (u > BACK + 2.4) about(p, i, t, { at: m.at + BACK + 2.4 }, 'easy');
    },
    // the morning after: everybody wakes alike and looks across; only from the hit on do they know why
    dawn(p, i, t, m, r, hit) {
      const H = m.at + (m.hit || DAWN.hit); if (i === m.seat) { hit(m.at - 1, 0.1, { ...REST, lid: 1, pitch: -0.4, tilt: 0.14, ay: 0.7, az: -0.35, by: 0.7, bz: -0.35 }); hit(H + 1.5, 0.5, { ...REST, lid: 0.4, mouth: 0.6, pitch: 0.1 }); hit(H + 2.3, 0.45, { ...REST, ...look(i, hd(there((i + 1) % N, i))), lid: 0.04, brow: 0.55, smile: 0.9 }); return; }
      ACT.wake(p, i, t, { ...m, at: m.at + 1.0 }, r, hit); const c = V(seats[m.seat].x, 0, seats[m.seat].z); hit(m.at + 2.7 + r(81) * 0.3, 0.55, { ...REST, ...look(i, c, 1.1), brow: 0.55, lid: 0.02, smile: 0.1 });
      if (m.kind === 'taken') hit(H + 0.15 + r(82) * 0.3, 0.35, { ...look(i, c, 0.7), brow: 0.8, worry: 0.7, mouth: 0.5, oh: 1, smile: -0.2 }); else hit(H + 0.3 + r(82) * 0.4, 0.5, { ...look(i, c, 1.1), brow: 0.5, smile: 1, mouth: 0.35, oh: 0, worry: 0 });
    },
    note(p, i, t, m, r, hit) { hit(m.at + r(77) * 0.4, 0.6, { ...REST, ...look(i, V(seats[m.seat].x, 0, seats[m.seat].z), 0.3), brow: 0.25, lid: 0.08, lean: 0.06, smile: 0.2 }); },
    leave(p, i, t, m, r, hit) { if (at[m.seat].on) { if (i === m.seat) { wait4(p, i, t, m, 0.3); hit(m.at, 0.4, { brow: 0.2, tilt: 0.05 }); p.poses = [['stand', 1]]; } else hit(m.at + r(49) * 0.4, 0.5, { ...REST, ...look(i, hd(m.seat)), brow: 0.3, smile: 0.2 }); return; } if (i === m.seat) { hit(m.at, 0.4, { ...REST, brow: 0.3, tilt: 0.12 }); const u = Math.max(0, t - m.at - 0.15); p.bob += Math.abs(Math.sin(u * 6.5)) * 0.16 * ease((u - 0.12) / 0.45); } else hit(m.at + r(49) * 0.4, 0.5, { ...REST, ...look(i, V(seats[m.seat].x * 1.6, 0, seats[m.seat].z * 1.6)), brow: 0.35, ay: 0.2, az: 0.8 }); }
  };
  const HOLDUP = { ay: 0.7, az: 0.42, by: 0.7, bz: 0.42, slip: 1 };
  /* when each sign turns, in seconds from the start of the verdict: a beat apart, and the last one after a breath */
  const FIRST = 1.0, turnAt = (m, j) => FIRST + j * (m.step || 0.9) + (j && j === m.order.length - 1 ? 0.9 : 0), nowTurn = (m, t) => { let k = -1; while (k + 1 < m.order.length && t - m.at >= turnAt(m, k + 1) - 0.35) k++; return k; };
  const HANDS = ['talk', 'present', 'shrug', 'talk', 'think', 'present'];
  function speak(p, i, t, m, u) {
    const says = (m.says || []).filter(x => x.at <= t), on = says.reduce((v, x) => Math.max(v, ease((t - x.at) / 0.25) * (1 - ease((t - x.at - x.len) / 0.4))), 0), k = Math.floor((u - RISE - 1.2) / 2.7), f = ease(((u - RISE - 1.2) - k * 2.7) / 0.7), h = j => j < 0 ? 'stand' : HANDS[(j + i) % HANDS.length];
    const per = 2.1, g = Math.floor(u / per), who = n => { const o = Math.floor(rnd(i * 13.1 + n * 5.7) * N) % N; return there(o, i); }, A0 = look(i, hd(who(g - 1))), B0 = look(i, hd(who(g))), z = ease((u - g * per) / 0.5);
    mixPose(p, { ...REST, brow: 0.3 + 0.15 * Math.sin(u * 0.9 + i), worry: 0.3, smile: 0.35, lid: 0.03, lean: 0.05 }, ease((u - RISE) / 0.3)); for (const q in A0) p[q] = lerp(A0[q], B0[q], z);
    p.poses = u < RISE + 1.2 ? [['stand', 1]] : [[h(k - 1), 1 - f], [h(k), f]]; p.talk = 0.35 + 0.65 * on;
    if (on > 0) { p.mouth = Math.abs(Math.sin(t * 9.5)) * 0.75 * on * (0.75 + 0.25 * Math.sin(t * 3.1)); p.bob += Math.abs(Math.sin(t * 4.75)) * 0.015 * on; }
  }
  /* waiting to hear: still, breathing, the eyes going from one to the next */
  function wait4(p, i, t, m, care, to, since) {
    const u = t - m.at, per = 1.9, g = Math.floor(u / per), who = n => there(Math.floor(rnd(i * 9.3 + n * 3.9) * N) % N, i), a = look(i, hd(who(g - 1))), b = look(i, hd(who(g))), z = ease((u - g * per) / 0.5); for (const q in a) p[q] = lerp(a[q], b[q], z);
    if (to !== undefined && at[to]) { const c = look(i, hd(to)), k = ease((t - since) / 0.35) * (1 - ease((t - since - 1.5) / 0.5)); for (const q in c) p[q] = lerp(p[q], c[q], k); }
    Object.assign(p, { brow: 0.25, worry: care, smile: 0.1, lid: 0.03, lean: 0, tilt: 0.03 * Math.sin(u * 0.8 + i), poses: [['stand', 0.75], ['think', 0]], talk: 0.15 }); p.bob += Math.sin(u * 1.7) * 0.012;
  }
  function act(i, t) {
    const p = { ...REST, poses: null, talk: 0 }, r = n => rnd(i * 17.3 + n), hit = (at, d, b) => { if (t > at) mixPose(p, b, ease((t - at) / d)); };
    const cur = nowAt(t); for (let k = Math.max(0, cur.i - 2); k <= cur.i; k++) ACT[marks[k].k](p, i, t, marks[k], r, hit);
    // breathing, a drifting gaze and blinks: one rule for all
    p.bob += Math.sin(t * 1.9 + i * 1.3) * 0.008; p.yaw += wob(t, i * 5.1) * 0.035; p.pitch += wob(t + 40, i * 3.7) * 0.02;
    const own = cur.k === 'clue' && (cur.seat === i || t > cur.at + CLUE * 0.7); // eyes stay open on the clue close-ups
    const bt = (t + r(50) * 3.4) % (2.8 + r(51) * 1.4); if (bt < 0.16 && !own) p.lid = Math.max(p.lid, Math.sin(bt / 0.16 * Math.PI) * 1.05);
    p.armA = [p.ay, p.az]; p.armB = [p.by, p.bz]; return p;
  }

  /* cards: from the lamp-lit middle to each hand, down on the table, up again for the one everybody looks at */
  const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), eu = new THREE.Euler();
  const Qe = (q, e) => q.setFromEuler(eu.set(e[0], e[1], e[2], 'YXZ'));
  const shown = (i, t) => { let on = null; for (const m of marks) { if (m.at > t) break; if (m.k === 'accused' || m.k === 'reveal' || m.k === 'hunt' || m.k === 'after' || m.k === 'deal') on = m.seat === i ? (on || m) : null; } return on; };
  // whatever is lifted, turned or held at the table stays above it: half its width and height, and how big it is just now
  const ex = V(0, 0, 0), clear = (o, w, h, s = 1) => { let d = 0.012; for (const [x, y] of [[w, 0], [0, h]]) d += Math.abs(ex.set(x, y, 0).applyQuaternion(o.quaternion).y) * s; o.position.y = Math.max(o.position.y, 0.206 + d); };
  function cardAt(a, t) {
    const i = a.seat, c = a.card, dm = lastOf(t, 'deal'); c.visible = false; if (!dm || at[i].on) return;
    const rx = 0.98, pile = i % 2 * 0.012, d = dm.at + 0.35 + i * 0.16, down = dm.at + 4.65; if (t <= d) return; c.visible = true;
    const k = easeOut((t - d) / 0.75), p = V(Rs, top + 0.03, 0).lerp(V(rx, top + 0.02, 0), k); p.y += Math.sin(k * Math.PI) * 0.08;
    Qe(qA, [-HP, 0, HP]); if (k < 1) { qB.setFromAxisAngle(UP, (1 - k) * 7); qA.premultiply(qB); }
    let h = ease((t - d - 1.15) / 0.45) - ease((t - down) / 0.4); const side = ease((t - down) / 0.4); p.z += side * 0.42; p.x += side * 0.05;
    const up = shown(i, t), rv = lastOf(t, 'reveal', m => m.seat === i), T = rv && up ? rv.at + rv.d : Infinity;
    if (up) { const u = ease((t - up.at) / 0.5); h = Math.max(h, u); p.z -= u * 0.42; }
    p.lerp(V((opt.people && opt.people[i] || 0).id === 'paddy' ? 0.99 : 0.8, 0.38, 0), h);      /* a long bill needs more room */ qA.slerp(Qe(qB, [-0.3, HP, 0]), h); let z = 1 - 0.12 * h;
    c.position.copy(p); c.quaternion.copy(qA);
    if (t > T - 0.45) { const f = ease((t - T + 0.45) / 0.55), g = back((t - T) / 0.5); qB.setFromAxisAngle(UP, f * Math.PI); c.quaternion.premultiply(qB); c.position.y += f * 0.02; c.position.x += 0.12 * g; z *= 1 + 0.1 * clamp(g, 0, 1.2); }
    c.scale.setScalar(z); clear(c, 0.25, 0.328, z); c.position.y += pile * (1 - h);
    c.userData.inner.map = t > T - 0.45 && rv.wolf ? wolf : plain;
  }
  function slipAt(a, t) {
    const i = a.seat, { g, p } = slips[i], first = marks.find(m => m.k === 'write'), mine = marks.find(m => m.k === 'clue' && m.seat === i), w = !!first && t > first.at - 0.2 && !at[i].on && nowAt(t).k !== 'verdict' && !(nowAt(t).k === 'note' && nowAt(t).seat === i); g.visible = w; p.visible = false; if (!w) return;
    const u = mine ? ease((t - mine.at - 0.15) / 0.45) - ease((t - mine.at - CLUE + 0.1) / 0.4) : 0, inK = easeOut((t - first.at + 0.2) / 0.4), up = shown(i, t), cl = up ? ease((t - up.at + 0.3) / 0.5) : 0;
    g.position.set(lerp(lerp(1.5, 0.98, inK), 0.8, u), lerp(top + 0.03, 0.34, u), -0.04 - cl * 0.62); eu.set(lerp(-HP, -0.08, u), HP, 0, 'YXZ'); g.quaternion.setFromEuler(eu); clear(g, 0.37, 0.22); g.position.y += (0.03 + i % 2 * 0.012) * (1 - u);   // slips lie on the cards, never in them
    if (slips[i].line) slips[i].line.visible = !!mine && t > mine.at; // nobody's words show before their turn
    const cur = nowAt(t); p.visible = cur.k === 'write' && (cur.who === undefined || cur.who === i); p.position.set(0.86 + Math.sin(t * 13 + i * 2) * 0.05, top + 0.14, 0.16 + Math.sin(t * 6.5 + i) * 0.09); p.rotation.set(0.35, 0, -0.5);
  }

  function paddleAt(a, m, t) {
    const g = paddles[a.seat], j = m.k === 'verdict' ? m.order.findIndex(o => o.seat === a.seat) : -1; g.visible = j >= 0; if (j < 0) return;
    const u = t - m.at, up = easeOut((u - 0.15 - rnd(a.seat + 5) * 0.2) / 0.55), T = turnAt(m, j), f = ease((u - T + 0.12) / 0.34), pop = u > T ? Math.exp(-(u - T - 0.1) * 5) * 0.12 * ease((u - T) / 0.1) : 0;
    g.position.set(0.86, lerp(-0.5, 0.43, up) + pop * 0.3, 0); g.rotation.set(0, HP + (1 - f) * Math.PI, 0); g.scale.setScalar(1 + pop); g.userData.set(u > T - 0.12 ? m.order[j].away : undefined);
  }

  /* ---------- the camera ----------
     a shot gives where the lens is (p), what it looks at (q), and how much of the world must fit across (w) and down (h) */
  const near = (i, dist, yaw, y, ty = 1.12, side = 0, home) => { const s = home ? seats[i] : at[i], up = home ? 0 : s.y, d = V(-s.x, 0, -s.z).normalize().applyAxisAngle(UP, yaw); const p = V(s.x, 0, s.z).add(d.clone().multiplyScalar(dist)); p.y = y + up; const q = V(s.x, ty + up, s.z).add(d.clone().applyAxisAngle(UP, HP).multiplyScalar(side)); return [p, q]; };
  const mix = (a, b, k) => [a[0].clone().lerp(b[0], k), a[1].clone().lerp(b[1], k)], orbit = (a, R, y, ty) => [V(Math.cos(a) * R, y, Math.sin(a) * R), V(0, ty, 0)];
  const WW = Rs * 2 + 1.7, slow4 = u => { u = clamp(u, 0, 1); return u * 0.7 + u * u * (3 - 2 * u) * 0.3; }, WORD = tall => tall ? 0.14 : 0.42; // room for what they say, under the face
  const over = (c, dist) => { if (dist > 2.05) c[0].y = Math.max(c[0].y, 0.66 + (dist - 2.1) * 0.4); return c; }; // over the table, never through its edge, however small somebody is
  // what stands on the table between an empty seat and the camera (a pile of books, a candle) makes room while a note lies there
  const things = table.children.slice(1).map(o => { const b = new THREE.Box3().setFromObject(o); return b.max.y - b.min.y < 0.05 && b.max.x - b.min.x > 0.16 || b.max.y > 1.2 ? null : { o, x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2, r: Math.min(b.max.x - b.min.x, b.max.z - b.min.z) / 2 }; }).filter(Boolean);
  const makeRoom = i => { const s = i >= 0 && seats[i], d = s && Math.hypot(s.x, s.z), n = s && noteAt(i); for (const q of things) { let hit = false; if (s) { const x = q.x - n.x, z = q.z - n.z, along = -(x * s.x + z * s.z) / d, off = Math.abs(x * s.z - z * s.x) / d; hit = along > -0.25 - q.r && along < 1.2 && off < 0.42 + q.r; } q.hit = hit; } for (const q of things) q.o.visible = !things.some(o => o.hit && Math.hypot(o.x - q.x, o.z - q.z) < 0.15); };   // a flame goes with its candle
  const noteAt = i => { const s = seats[i], k = (Rs - 1.02) / Rs; return V(s.x * k, 0.24, s.z * k); };
  // nobody's empty place is worth a close look: the next one along who still sits there
  const there = (i, not = -1) => { for (let k = 0; k < N; k++) { const j = (i + k) % N; if (j !== not && !F.gone.has(j)) return j; } return i; };
  const pair = i => { for (let k = 0; k < N - 1; k++) { const j = (i + k) % (N - 1); if (!F.gone.has(j) && !F.gone.has(j + 1)) return j; } return i; };
  const SHOT = {
    front(u, tall) { const m = mix([V(0.7, tall ? 4.4 : 3.0, 7.8), V(0, tall ? 0.75 : 0.72, -0.6)], [V(-0.5, tall ? 4.2 : 2.8, 7.0), V(0, tall ? 0.75 : 0.72, -0.6)], u); return { p: m[0], q: m[1], w: WW * (tall ? 0.94 : 1.12) - u * 0.4, h: 4.0 - u * 0.2, hand: 0.4, cut: 1, drop: 0.03, tag: 1 }; },
    high(u, tall) { const o = orbit(HP + 0.5 - ease(u) * 0.7, 5.9 - u * 0.5, 4.5 - u * 0.3, 0.25); return { p: o[0], q: V(0, 0.25, -0.35), w: WW * (tall ? 0.88 : 0.95), h: 5.2, hand: 0.3, cut: 1, drop: 0.04, tag: 1 }; },
    faces(u, tall) { const a = seats[0].a + 0.35, b = seats[N - 1].a - 0.35, m = lerp(a, b, 0.1 + ease(u) * 0.8); return { p: V(-Math.cos(m) * Rt * 0.42, 1.05, -Math.sin(m) * Rt * 0.42), q: V(Math.cos(m) * Rs, 1.02, Math.sin(m) * Rs), w: tall ? 1.8 : 3.3, h: 1.9, hand: 0.5, cut: 1 }; },
    side(u, tall) { const a = HP - 0.85 + u * 0.62; return { p: V(Math.cos(a) * (Rs + 2.3), tall ? 3.1 : 2.0, Math.sin(a) * (Rs + 2.1)), q: V(-0.1, 0.75, -0.4), w: tall ? WW * 0.8 : WW * 0.88, h: 3, hand: 0.8, cut: 1, drop: 0.03, tag: 1 }; },
    two(u, tall, n = 0) { const i = pair(N < 3 ? 0 : (N - 2 + n * 3) % (N - 1)), m = near(i, 2.7 - u * 0.4, 0.75 - u * 0.4, 1.25, 1.02, -0.62); return { p: m[0], q: m[1], w: tall ? 2.5 : 3.2, h: 1.9, hand: 0.8, cut: 1 }; },
    low(u, tall) { const o = orbit(HP + 0.85 - u * 0.55, Rt * 0.72, 0.62 + u * 0.12, 0.62); o[1] = V(Math.cos(-HP + 0.35) * Rs * 0.7, 0.72, Math.sin(-HP + 0.35) * Rs * 0.7); return { p: o[0], q: o[1], w: tall ? 2.3 : 4.6, h: 2.2, hand: 0.6, cut: 1, drop: 0.02 }; }
  };
  const solo = (i, u, n) => { const m = near(i, 2.75 - u * 0.35, [0.5, -0.45][n % 2] * (1 - u * 0.5), 1.35, 0.95); return { p: m[0], q: m[1], w: 2.2, h: 2.2, hand: 0.5, cut: 1 }; };
  const close = (i, u, n) => ({ ...solo(i, u, n), w: 2.5, h: 2.75, drop: -0.04, who: i });   // before a match: whole, hat and ears too, and the name beside
  const scenery = (n, inside) => { const all = Object.keys(room.broll).filter(k => !inside || !room.broll[k].out), k = all.length; return all[Math.floor(rnd(n * 3.7 + (opt.seed || 1)) * k) % k]; };
  // the long waits: one slow shot after another, never the same run twice. meet: close to one after the other, until everybody has had a turn
  const RUN = { lobby: ['front', 8, '*', 6, 'meet', 4.6, 'meet', 4.6, 'side', 7, '*', 6, 'meet', 4.6, 'faces', 9, '*', 6, 'meet', 4.6], write: ['high', 8, 'faces', 9, 'side', 8, '*', 6], debate: ['side', 6, 'two', 5, 'faces', 8, 'high', 6], choose: ['front', 7, 'side', 7, 'high', 7, 'faces', 9], sleep: ['*', 6.5, 'high', 7, '*', 6.5, 'front', 7], after: ['front', 8, '*', 6.5, 'faces', 9, '*', 6.5] };
  if (opt.fast) for (const k in RUN) if (k !== 'lobby') RUN[k] = RUN[k].filter((v, i, R) => (i % 2 ? R[i - 1] : v) !== '*').map(v => typeof v === 'number' ? v * 0.6 : v);
  function slot(kind, u, n) {
    const R = RUN[kind], total = R.reduce((s, v, i) => s + (i % 2 ? v : 0), 0), lap = Math.floor(u / total); let x = u - lap * total, i = 0; while (x >= R[i + 1]) { x -= R[i + 1]; i += 2; }
    return { what: R[i], x, len: R[i + 1], lap, i, id: n * 31 + lap * 13 + i };
  }
  function met(s) { const R = RUN.lobby; let c = 0, all = 0; for (let j = 0; j < R.length; j += 2) if (R[j] === 'meet') { if (j < s.i) c++; all++; } const e = (s.lap * all + c) % N; return e < 0 ? e + N : e; }
  function eyeOf(i, n) { return near(i, 2.6, [0.5, -0.45][Math.abs(n) % 2] * 0.75, 1.35)[0]; }   // where the lens is while it is close to somebody
  function running(kind, u, tall, n) {
    const s = slot(kind, u, n), k = s.x / s.len, id = s.id; if (s.what === 'meet') return { ...close(met(s), k, Math.abs(id)), id: kind + id };
    if (kind === 'lobby' && s.what === 'side' && N > 7) s.what = 'high';   // so many that the nearest hat would fill the picture
    return s.what === '*' ? { br: scenery(id, kind === 'write'), k, cut: 1, id: kind + id } : { ...SHOT[s.what](k, tall, id), id: kind + id };
  }
  const LENS = {
    sleep(u, m, tall) { return u < 4.5 ? { ...SHOT.front(u / 4.5, tall), tag: 0 } : running('sleep', u - 4.5, tall, m.i); },
    wake: (u, m, tall) => SHOT.front(Math.min(1, u / 6), tall),
    silenced(u, m, tall) { const h = (m.hit || 2.1) - 0.3; if (u < h) return SHOT.front(u / 6, tall); const k = easeOut(Math.min(1, (u - h) / 2.4)), c = near(m.seat, lerp(3.0, 2.3, k), 0.25 * (1 - k), 1.2, 0.74); return { p: c[0], q: c[1], w: tall ? 2.5 : 3.4, h: 3.2, drop: -0.1, hand: 0.5, cut: 1, id: 'hush' + m.i }; }, // room under the chin for the page's stamp, and over the head for the bubble
    /* the stand: one light finds them at their place; across the table, over the listeners, they step up into it; then slowly nearer while they speak,
       once along the faces that listen, and nearer again. Five pictures in seventeen seconds, and every one of them moves on slowly to its end. */
    stand(u, m, tall) {
      const id = n => 'stand' + m.i + n, side = seats[m.seat].x > 0 ? -1 : 1; let c, k;
      if (u < RISE) { k = u / RISE; c = near(m.seat, lerp(2.9, 2.6, k), 0.14, 1.2, 1.0, 0, 1); return { p: c[0], q: c[1], w: tall ? 2.0 : 3.4, h: 2.4, hand: 0.4, cut: 1, id: id('a') }; }
      if (u < 5) { k = slow4((u - RISE) / (5 - RISE)); return { p: V(side * (opt.place === 'train' ? lerp(1.9, 1.3, k) : lerp(3.0, 1.9, k)), lerp(3.7, 3.05, k), -lerp(Rs + 1.9, Rs + 1.0, k)), q: V(side * -0.1, lerp(0.1, -0.05, k), Zs), w: lerp(tall ? 4.4 : 8.2, tall ? 3.4 : 6.2, k), h: lerp(5.0, 3.9, k), hand: 0.4, cut: 1, drop: 0, id: id('b') }; }
      if (u < 9.4) { k = slow4((u - 5) / 4.4); c = over(near(m.seat, lerp(3.1, 2.4, k), side * lerp(0.42, 0.2, k), lerp(1.3, 1.1, k), lerp(0.75, 0.95, k)), lerp(3.1, 2.4, k)); return { p: c[0], q: c[1], w: tall ? lerp(2.2, 1.95, k) : 3.2, h: lerp(2.75, 2.4, k), hand: 0.5, cut: 1, drop: WORD(tall), id: id('c') }; }
      if (u < 12.6) { k = slow4((u - 9.4) / 3.2); const one = N < 6 ? seats[m.seat === (N >> 1) ? (N >> 1) - 1 : N >> 1].a : null, a = one !== null ? one + side * lerp(-0.07, 0.07, k) : lerp(seats[0].a, seats[N - 1].a, side > 0 ? lerp(0.28, 0.62, k) : lerp(0.72, 0.38, k)), d = Rs - 2.5; return { p: V(Math.cos(a) * d, 1.2, Math.sin(a) * d), q: V(Math.cos(a) * Rs, 0.98, Math.sin(a) * Rs), w: tall ? 1.9 : 3.6, h: 2.05, hand: 0.5, cut: 1, drop: WORD(tall), id: id('d') }; }
      k = slow4((u - 12.6) / 6); c = near(m.seat, lerp(1.84, 1.74, k), side * lerp(-0.3, -0.05, k), lerp(0.62, 0.86, k), lerp(0.9, 1.02, k)); return { p: c[0], q: c[1], w: tall ? lerp(1.85, 1.5, k) : 2.7, h: tall ? lerp(2.15, 1.8, k) : lerp(2.4, 2.1, k), hand: 0.5, cut: 1, drop: WORD(tall), id: id('e') };
    },
    // over their shoulder: everybody they have to convince; then their face again
    decide(u, m, tall) {
      if (u < 4.6) { const k = slow4(u / 4.6); return { p: V(-lerp(1.42, 1.02, k) - (tall ? 0.42 : 0.3), lerp(1.05, 0.9, k) + (tall ? 0.18 : 0), Zs + 1.42), q: V(lerp(0.75, 0.35, k), tall ? 0.7 : 0.62, -0.2), w: tall ? 3.6 : 6.6, h: 3.6, hand: 0.4, cut: 1, drop: 0.02, id: 'dec' + m.i }; }
      const k = slow4((u - 4.6) / 6.5), c = near(m.seat, lerp(1.98, 1.85, k), lerp(0.32, 0.1, k), 0.95, 0.96); return { p: c[0], q: c[1], w: tall ? lerp(2.0, 1.6, k) : 2.9, h: lerp(2.3, 1.85, k), hand: 0.5, cut: 1, id: 'decb' + m.i };
    },
    // along the signs as they turn, one glide without a cut; the last one waits for its breath; then to whom it is about
    verdict(u, m, tall) {
      const n = m.order.length, last = n ? turnAt(m, n - 1) : 0; if (!n || u > last + 1.05) { const k = slow4((u - last - 1.05) / 3), c = near(m.seat, lerp(1.98, 1.85, k), 0.12, 0.95, 1.0); return { p: c[0], q: c[1], w: tall ? lerp(1.7, 1.45, k) : 2.7, h: lerp(2.0, 1.75, k), hand: 0.4, cut: 1, id: 'verb' + m.i }; }
      /* one even glide: at each sign when it turns, its corners rounded off, coming to rest on the last. Where the next one sits far off, across empty chairs, the picture cuts to them instead: a glide would show nobody on the way */
      const A0 = m.order.map(o => seats[o.seat].a), T0 = m.order.map((_, j) => turnAt(m, j) + 0.12), gap = j => 2 * Rs * Math.sin(Math.min(Math.PI, Math.abs(A0[j] - A0[j - 1])) / 2), far = j => gap(j) > 3.0; let g = 0, z = n, from = -9, w0 = 0;
      for (let j = 1; j < n; j++) if (far(j)) { const c = lerp(T0[j - 1], T0[j], 0.6); if (u >= c) { g = j; from = c; w0++; } else { z = j; break; } }
      const line = v => { if (v <= T0[g]) return A0[g]; for (let j = g + 1; j < z; j++) if (v < T0[j]) return lerp(A0[j - 1], A0[j], (v - T0[j - 1]) / (T0[j] - T0[j - 1])); return A0[z - 1]; };
      const more = v => { for (let j = g + 1; j < z; j++) if (v > T0[j - 1] && v < T0[j]) return Math.max(0, gap(j) - 2.1) * Math.sin(Math.PI * (v - T0[j - 1]) / (T0[j] - T0[j - 1])) ** 2; return 0; };   // over one empty chair: a little wider, so that one of the two is always there
      let a = 0, wide = 0; for (let q = -4; q <= 4; q++) { a += line(u + q * 0.11) / 9; wide += more(u + q * 0.11) / 9; } const e0 = Math.max(from, n > 1 ? T0[n - 2] : 0), end = z < n ? 0 : slow4((u - e0) / (n > 1 ? last + 1.05 - e0 : 2)), d = Rs - lerp(2.75, 2.1, end);
      return { p: V(Math.cos(a) * d, 1.18, Math.sin(a) * d), q: V(Math.cos(a) * Rs, 0.84, Math.sin(a) * Rs), w: tall ? lerp(2.25, 1.6, end) + wide * 2.2 : 3.6, h: lerp(2.35, 1.9, end), hand: 0.3, cut: 1, id: 'ver' + (w0 ? 'bcdefghi'[w0 - 1] + '_' : '') + m.i };
    },
    stays(u, m, tall) {
      if (u < BACK) { const k = slow4(u / BACK), c = near(m.seat, lerp(1.95, 1.85, k), 0.1, 0.95, 0.98); return { p: c[0], q: c[1], w: tall ? 1.6 : 2.7, h: 1.95, hand: 0.4, cut: 1, id: 'stay' + m.i }; }
      const k = slow4((u - BACK) / 4), c = near(m.seat, lerp(3.7, 3.3, k), lerp(0.32, 0.16, k), 1.75, 0.8, 0, 1); return { p: c[0], q: c[1], w: tall ? 3.0 : 5.4, h: 3.0, hand: 0.4, cut: 1, id: 'stayb' + m.i };
    },
    // the morning: outside; a friend who sits two places away wakes and looks across; dark (the page closes its iris); then the place itself, slowly nearer
    dawn(u, m, tall) {
      const H = m.hit || DAWN.hit; if (u < DAWN.sky) return { br: 'sky', k: 0.45 + 0.3 * u / DAWN.sky, cut: 1, id: 'dsky' + m.i };
      if (u < DAWN.shut + 0.6) { const k = slow4((u - DAWN.sky) / (DAWN.shut + 0.6 - DAWN.sky)); let w = m.seat, far = -1; for (let j = 0; j < N; j++) { const d = Math.abs(j - m.seat); if (!F.gone.has(j) && d >= 2 && (far < 0 || Math.abs(far - m.seat) > d)) far = j; } w = far < 0 ? there((m.seat + 1) % N, m.seat) : far; const c = near(w, lerp(2.5, 2.05, k), w > m.seat ? -0.2 : 0.2, 1.2, 1.08); return { p: c[0], q: c[1], w: tall ? lerp(1.75, 1.45, k) : 2.2, h: lerp(1.8, 1.5, k), hand: 0.4, cut: 1, id: 'dface' + m.i }; }
      const k = slow4((u - H + 0.2) / 4.5), z = ease((u - H - 0.6) / 3), c = m.kind === 'taken' ? near(m.seat, lerp(3.0, 2.45, k), 0.22 * (1 - k), lerp(2.9, 2.45, k), lerp(-0.05, -0.1, k), 0, 1) : near(m.seat, lerp(3.4, 2.9, k), 0.12 * (1 - k), lerp(1.5, 1.38, z), lerp(1.62, 1.12, z), 0, 1);
      return { p: c[0], q: c[1], w: tall ? (m.kind === 'taken' ? 2.1 : 2.7) : 4.4, h: m.kind === 'taken' ? 2.4 : lerp(4.7, 3.0, z), hand: 0.35, cut: 1, id: 'dplace' + m.i };
    },
    // down to the empty place, to the folded slip that lies there, until it fills the picture and opens
    note(u, m, tall) { const O = m.open || 2.2, k = ease(u / (O + 0.3)), z = ease((u - O) / 4), c = near(m.seat, lerp(2.9, 1.5, k) - z * 0.12, lerp(0.35, 0.05, k), lerp(2.3, 1.55, k), lerp(0.62, 0.24, k), 0, 1); c[1].lerp(noteAt(m.seat), k); return { p: c[0], q: c[1], w: lerp(tall ? 2.6 : 4.2, tall ? 0.95 : 1.7, k), h: lerp(3.0, 1.15, k), hand: 0.35, cut: 1, drop: 0.02, id: 'note' + m.i }; },
    leave(u, m, tall) { const c0 = court(m.at + u); if (c0 && c0.gone) return { ...LENS.note(u - WALK, m, tall), id: 'gone' + m.i };   // their walk is over: to the empty seat, so that nobody vanishes in view, note or no note
      if (at[m.seat].on || c0) { const k = slow4(u / WALK), s = off[0] > 0 ? -1 : 1; return { p: V(s * lerp(1.1, 1.35, k), lerp(1.25, 1.45, k), Zs - lerp(3.2, 3.5, k)), q: V(-s * lerp(0, 0.35, k) * Math.min(1, Math.abs(off[0])) - (SIDED[opt.place] ? 0.34 * stand.scale.x : 0), lerp(0.05, -0.1, k), Zs + lerp(0, 1.2, k)), w: tall ? 3.0 : 5.4, h: 3.5, hand: 0.4, cut: 1, drop: 0.02, id: 'off' + m.i }; } const c = near(m.seat, 3.3, 0.3, 1.6, 0.85); return { p: c[0], q: c[1], w: tall ? 2.4 : 4, h: 2.9, hand: 0.4, cut: 1 }; },
    lobby: (u, m, tall) => running('lobby', u, tall, m.i + (opt.seed || 0)),
    hello: (u, m) => ({ ...close(m.seat, Math.min(1, u / 4.6), m.i), id: 'hello' + m.i }),
    open(u, m, tall) { if (m.sky && u < m.sky) return { br: 'sky', k: 0.25 + 0.75 * u / Math.max(m.sky, 3), cut: 1, id: 'sky' + m.i }; u -= m.sky || 0; const L = Math.min(5, m.end - m.at - (m.sky || 0)), k = ease(clamp((u + 0.4) / (L + 0.2), 0, 1)), c = mix([V(3.6, 4.6, 5.6), V(-0.6, 3.1, -7)], [V(0, tall ? 4.3 : 3.1, 7.4), V(0, tall ? 0.75 : 0.7, -0.6)], k); return { p: c[0], q: c[1], w: lerp(4.2, WW * (tall ? 0.92 : 1.2), k), h: lerp(4.6, 4.2, k), hand: 0.5, drop: 0.03 }; },
    deal(u, m, tall) { return u < 2.35 ? SHOT.low(u / 2.35, tall) : u < 7.4 ? { ...SHOT.faces(Math.min(1, (u - 2.35) / 5), tall), id: 'dealt' + m.i } : running('write', u - 7.4, tall, m.i); },
    write(u, m, tall) { return m.who !== undefined && u < 6 ? { ...solo(m.who, u / 6, m.i), id: 'solo' + m.i } : running('write', m.who !== undefined ? u - 6 : u, tall, m.i); },
    clue(v, m, tall) {
      const x = m.seat, n = m.i, u = clamp(v / CLUE, 0, 1), y0 = [0.42, -0.5, 0.3][n % 3];
      if (v > CLUE + 0.1) return running('write', v - CLUE, tall, m.i);
      if (u > 0.73) { const w = there((x + (n % 2 ? N - 2 : 2)) % N, x), z = (u - 0.73) / 0.27, c = near(w, 1.95 - z * 0.12, -y0 * 0.6, 1.16, 1.1); return { p: c[0], q: c[1], w: 1.6, h: 1.65, hand: 0.6, cut: 1, roll: 0.03 * (n % 2 ? 1 : -1), id: 'look' + n }; }
      const z = easeOut(u / 0.73), c = near(x, lerp(2.9, 2.15, z), lerp(y0, y0 * 0.35, z), lerp(1.45, 1.05, z), lerp(0.86, 0.84, z)), wh = 1 - ease(u / 0.1);
      if (wh > 0) c[1].lerp(near((x + 1) % N, 2.6, 0, 1.2, 0.9)[1], wh);
      return { p: c[0], q: c[1], w: lerp(2.4, 1.75, z), h: lerp(2.6, 2.02, z) * (tall ? 1 : 1.08), drop: tall ? 0.09 : 0.42, hand: 0.5, cut: 1, whip: wh, id: 'clue' + n };
    },
    debate: (u, m, tall) => running('debate', u, tall, m.i),
    say(u, m, tall) { if (u > 4.5) return running('debate', u - 4.5, tall, m.i); const k = easeOut(Math.min(1, u / 2.6)), c = near(m.seat, lerp(2.8, 2.45, k), (m.i % 2 ? 0.5 : -0.5) * (1 - k * 0.4), 1.25, 1.0); return { p: c[0], q: c[1], w: tall ? 1.9 : 2.8, h: 1.95, hand: 0.7, cut: 1, id: 'say' + m.i }; },
    choose: (u, m, tall) => running('choose', u, tall, m.i),
    count(u, m, tall) { const z = ease(clamp((u / 4.9 - 0.12) / 0.6, 0, 1)), c = mix([V(0, 2.6, Rs + 3.6), V(0, 0.85, -0.4)], [V(0.9, 5.2, 4.3), V(0, 0.2, -0.3)], z); return { p: c[0], q: c[1], w: WW * (tall ? 0.88 : 0.96), h: 4.4, hand: 0.5, cut: 1, drop: 0.03, tag: 1 }; },
    accused(v, m, tall) { const u = clamp(v / 3.4, 0, 1), c = near(m.seat, lerp(2.5, 1.7, easeOut(u)), 0.16 - u * 0.1, lerp(0.92, 1.04, u), lerp(0.98, 1.06, u)); return { p: c[0], q: c[1], w: lerp(2.1, 1.5, u), h: lerp(2.2, 1.6, u) * (tall ? 1 : 1.22), drop: tall ? 0.09 : 0.3, hand: 0.7, cut: 1, roll: 0.085 }; },
    reveal(v, m, tall) { if (m.empty) { const k = slow4(v / (m.d + 2.6)), pb = m.wolf ? ease((v - m.d - 0.1) / 1.6) : 0, c = near(m.seat, lerp(2.7, 2.3, k) + pb * 1.5, 0.1 * (1 - k), lerp(1.75, 1.3, k), lerp(0.42, 0.55, k) + pb * 0.6, 0, 1); return { p: c[0], q: c[1], w: (tall ? 1.7 : 3.0) + pb * 0.9, h: 2.0 + pb * 1.7, hand: 0.35, cut: 1, id: 'bare' + m.i }; } // from behind their back, up over the neighbours' heads, down to their face
      const u = clamp(v / (m.d + 0.25), 0, 1), z = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, a = m.d < 1.5 ? 0.5 * (1 - z) : Math.PI * (1 - z) * 0.97, s = clamp((v - m.d - 0.3) / 4.6, 0, 1), pb = m.wolf ? ease(clamp((v - m.d - 0.15) / 1.5, 0, 1)) : 0;
      const c = near(m.seat, lerp(2.7, 2.3, z) + pb * 1.75 - s * 0.2, a, lerp(1.75, 0.9, z) + (m.d < 1.5 ? 0 : 2.1 * Math.pow(Math.sin(Math.PI * Math.pow(z, 0.85)), 0.8)), lerp(0.9, 1.05, z) + pb * 0.42); return { p: c[0], q: c[1], w: lerp(2.6, tall ? 1.75 : 3.2, z) + pb * 0.75, h: lerp(2.6, 2.5, z) + pb * 1.75, hand: 0.4, cut: 1, roll: 0.085 * (1 - z) };
    },
    hunt(u, m, tall) { return { ...SHOT.faces(0.5 - 0.5 * Math.cos(u * 1.6), tall), whip: 0.2 }; },
    guess(v, m, tall) { const k = easeOut(Math.min(1, v / 5)), c = near(m.seat, lerp(3.0, 2.2, k), 0.35 * (1 - k), 1.2, 1.08); return { p: c[0], q: c[1], w: tall ? 1.9 : 3, h: 2.1, hand: 0.5, cut: 1, roll: 0.05 * k }; },
    after(v, m, tall) { if (v > 5.4) return running('after', v - 5.4, tall, m.i); const u = ease(clamp(v / 4.4, 0, 1)), c = mix([V(0, 1.5, Rs + 2.6), V(0, 0.95, -0.4)], [V(0, tall ? 4.4 : 2.9, 7.4), V(0, tall ? 1.15 : 1.0, -0.6)], u); return { p: c[0], q: c[1], w: WW * (tall ? 0.94 : 1.2), h: 4.2, hand: 0.3, cut: 1, drop: -0.02 }; }
  };

  for (const c of scene.children) if (!c.isLight && c !== room.group) c.userData.set = 1;
  F.size = (w, h, dpr) => { GL.size(renderer, w, h, dpr); uni.px.value = dpr * Math.max(0.8, Math.min(w, h) / 620); if (uni.vh) uni.vh.value = h * dpr; F.w = w; F.h = h; };
  F.shape = (w, h) => { F.w = w; F.h = h; }; // the camera alone: another shape at once, the same points until the box has come to rest
  const frame = asp => { cam.aspect = asp; if (F.lift) cam.setViewOffset(F.w, F.h, 0, F.h * F.lift, F.w, F.h); else if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); };
  const soft = (v, most) => most - 0.22 * Math.log(1 + Math.exp((most - v) / 0.22)); // never quite reaches it, and never stops with a jerk
  const aim = (p, q, fov, roll = 0) => { cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(q); cam.rotateZ(roll); cam.fov = fov; };
  /* passers-by slow to a stroll while people write or talk */
  const strollT = t => { let s = 0; for (const m of marks) { if (m.at > t) break; if (CALM[m.k]) s += (Math.min(t, m.end) - m.at) * 0.6; } return t - s; };
  const K = room.key || {}; // a place may ask for another lamp

  /* a lens that sees the faces sharp and lets the room behind them grow soft, as in a film (13pages/depth-check.md). It goes by the kind of shot alone, never by who somebody is,
     and everything stays sharp while people write, talk or choose, and in the wide views, where the haze makes the depth. Whatever has to be read lies before the faces, so it is always sharp */
  const glass = bin.glass = light ? null : lens(renderer), PLAIN = { write: 1, choose: 1, debate: 1, count: 1 };
  const focus = (m, s, br, d) => br || PLAIN[m.k] || s.id && /^(write|debate|choose)/.test(s.id) ? null : s.w < 3.4 && s.h < 3 ? { from: 0.2, to: d + 0.9, open: 0.15 } : { from: 0.2, to: d + Rs + 1.6, open: 0.20 };
  F.lens = glass;

  F.show = (t, o = {}) => {
    const m = nowAt(t); if (m.k === 'tie') { F.tie(t - m.at, m.tied, m.win, m.plan); F.last.m = m; return; }
    const still = o.still, asp = F.w / F.h, tall = asp < 0.9, C0 = court(t); place(t, C0); stand.visible = !!C0 && C0.u >= RISE && !(C0.stays && t >= C0.stays.at + BACK) && m.k !== 'note' && !m.empty && !(m.k === 'leave' && C0.gone);
    let s = LENS[m.k](t - m.at, m, tall); if (still && m.k !== 'verdict') { const held = F.held && F.held.id === (s.id || m.k + m.i) ? F.held : { id: s.id || m.k + m.i, s: LENS[m.k](Math.min(t - m.at + 2.5, Math.max(0, m.end - m.at - 0.01), m.k === 'leave' && C0 && !C0.gone ? WALK - 0.02 : 1e9), m, tall) }; F.held = held; if ((held.s.id || held.id) === held.id) s = held.s; }
    if (F.band && !s.br) { const q = s.q.clone(); q.y = Math.max(q.y, 1.2); s = { ...s, q, drop: 0, h: Math.max(s.h, 1.55 / (F.band[1] - F.band[0])) }; } // heads whole in the room between the words and the card
    if (s.id === 'dec' + m.i && opt.place === 'train') stand.visible = false; // the arch of the cart stands right before this lens
    const br = s.br ? room.broll[s.br] : null, inside = !br || !br.out;
    for (const a of A) {
      const s0 = seats[a.seat], lv = m.k === 'leave' && m.seat === a.seat && !C0 ? Math.max(0, t - m.at - 0.15) : 0, far = 1 + (ease(lv / 1.7) * 1.9 + ease(lv / 0.3) * 0.45) / Rs; a.root.visible = !F.gone.has(a.seat) && lv < 1.75;   /* gone just before OUT comes down on the empty place (impostor-cine.js: 1.9 s) */
      if (room.exit && lv) { const e = s0.x < 0 ? -1 : 1, b = 1 + ease(lv / 0.35) * 0.5 / Rs; a.root.position.set(s0.x * b + e * ease(lv / 1.75) * 4.6, 0, s0.z * b); a.root.rotation.y = lerp(s0.ry, e > 0 ? (s0.ry > Math.PI ? TAU : 0) : Math.PI, ease(lv / 0.5)); } // a step back, then along the path, behind the others
      else { a.root.position.set(s0.x * far, 0, s0.z * far); a.root.rotation.y = s0.ry + ease(lv / 0.5) * Math.PI; } if (!a.root.visible) { a.card.visible = slips[a.seat].g.visible = slips[a.seat].p.visible = false; continue; }   /* their card and their slip go with them */  // hops away from the table, back to the room
      if (lv) a.root.position.y = 0.24 * ease(lv / 0.12) * (1 - ease((lv - 0.9) / 0.35)); // up off the stool first, so no tail is dragged through it
      const w = at[a.seat], q = act(a.seat, t); a.C.root.visible = !(C0 && C0.gone && C0.seat === a.seat || !C0 && m.seat === a.seat && (m.k === 'dawn' && m.kind === 'taken' && t > m.at + (m.hit || DAWN.hit) - 0.7 || m.k === 'note' || m.empty));
      if (C0 && C0.stays && C0.seat === a.seat && t >= C0.stays.at + BACK) { const u = t - C0.stays.at - BACK, k = 1 - ease(u / 0.85); a.root.position.set(s0.x * (1 + 0.75 * k / Rs), 0.2 * Math.sin(Math.PI * clamp(u / 0.85, 0, 1)), s0.z * (1 + 0.75 * k / Rs)); } // a hop, and they sit among the others again
      if (w.on) { a.root.position.set(w.x, w.y, w.z); a.root.rotation.y = w.ry; q.poses = q.poses || [['stand', 1]]; q.step = w.step; q.bob += w.hop; if (HOPS[a.C.id] === 1) a.C.aside = w.tail; a.stand(q, t); } else { if (HOPS[a.C.id] === 1) a.C.aside = 0; a.pose(q, t); } paddleAt(a, m, t); cardAt(a, t); slipAt(a, t); if (m.k === 'dawn' && m.seat === a.seat) a.card.visible = slips[a.seat].g.visible = false; if (lv) { a.card.visible = false; slips[a.seat].g.visible = false; }
    }

    /* whoever watched over them: there when the light comes back, a step back into the dark, and gone before the sun is up */
    { const u = m.k === 'dawn' && m.kind === 'saved' ? t - m.at - (m.hit || DAWN.hit) : -1; guard.visible = u > -0.7 && u < 3.3 && !(br && br.out); if (guard.visible) { const q = seats[m.seat], out = V(q.x, 0, q.z).normalize(), side = V(-out.z, 0, out.x), k = ease((u - 1.5) / 1.6), d = Rs + 1.60 + (ROOM[A[m.seat].C.id] || 0) + k * 0.9, fl = ease((u - 2.2) / 0.7), o = guard.userData.halo; guard.position.copy(out.clone().multiplyScalar(d)).addScaledVector(side, -0.35 - k * 0.5); guard.position.y = room.floor + Math.abs(Math.sin(k * 7)) * 0.05; const c = near(m.seat, 3, 0.1, 1.4, 1, 0, 1)[0], home = Math.atan2(c.x - guard.position.x, c.z - guard.position.z); guard.rotation.y = home + ease((u - 1.4) / 1.1) * 2.2; guard.scale.setScalar(1.3); const inL = ease((u - 2.15) / 0.75), gs = 1.3 * (1 - 0.985 * inL); if (inL) { o3.position.copy(o.position).multiplyScalar(1.3 - gs).applyAxisAngle(UP, guard.rotation.y); guard.position.add(o3.position); guard.scale.setScalar(gs); } guard.children.forEach(x => { if (x !== o) x.visible = inL < 1; }); o.scale.setScalar((1 + fl * 1.5 + 0.05 * Math.sin(t * 7)) * 1.3 / gs); o.material.opacity = (0.9 + fl * 0.5) * (1 - ease((u - 2.75) / 0.5)); o.quaternion.copy(cam.quaternion).premultiply(qB.copy(guard.quaternion).invert()); } }
    note.visible = m.k === 'dawn' ? m.kind === 'taken' && !!m.note && t > m.at + (m.hit || DAWN.hit) - 0.7 : m.k === 'note' || m.k === 'reveal' && !!m.empty && marks[m.i - 1] && marks[m.i - 1].k === 'note'; if (note.visible) { const n = m.k === 'reveal' ? marks[m.i - 1] : m, u = m.k === 'dawn' ? -1 : t - n.at - (n.open || 2.2), q = noteAt(n.seat), k = ease(u / 0.8), s = seats[n.seat], shut = m.k === 'reveal' ? 1 : 0; note.position.copy(q).addScaledVector(V(-s.x, 0, -s.z).normalize(), shut * 0.02); note.position.y = (m.k === 'dawn' ? 0.262 : 0.262 - 0.02 * k) + k * 0.1 * (1 - shut); note.rotation.set(0, Math.atan2(-s.x, -s.z), 0); note.userData.open(m.k === 'reveal' ? 0.93 : m.k === 'note' ? k : 0); if (shut) note.position.addScaledVector(V(-s.z, 0, s.x).normalize(), 0.55); } makeRoom(m.k === 'leave' && C0 && C0.gone || m.k === 'reveal' && m.empty ? m.seat : note.visible ? (m.k === 'reveal' ? marks[m.i - 1] : m).seat : -1);

    // votes: the string leaves each hand and reaches the chosen seat
    const cnt = lastOf(t, 'count'), cut = cnt && marks[cnt.i + 1] ? marks[cnt.i + 1].at : Infinity;
    strings.forEach((g, i) => {
      const v = cnt ? cnt.votes[i] : null, a = cnt ? cnt.at + 0.6 + i * 0.12 : 0, off = ease((t - cut - 0.2) / 0.5), on = v !== undefined && v !== null && t > a && off < 1; g.m.visible = g.h.visible = on; if (!on) return;
      const f = seats[i], e = seats[v], k = easeOut((t - a) / 0.7), y = top + 0.3 + i * 0.012, u = 1 - 1.0 / Rs, A0 = V(f.x * u, y, f.z * u), d = V(e.x * u, y, e.z * u).sub(A0), len = d.length();
      g.m.position.copy(A0); g.m.quaternion.setFromUnitVectors(UP, d.normalize()); g.m.scale.set(1 - off, len * k, 1 - off); g.h.position.copy(A0).addScaledVector(d, len * k); g.h.scale.setScalar(1 - off);
    });

    // light follows the story
    const af = lastOf(t, 'after'), ac = lastOf(t, 'accused'), rv = lastOf(t, 'reveal'), T = rv ? rv.at + rv.d : Infinity, won = af && af.win === 'town' ? 1 : 0, g3 = af ? 1 - ease((t - af.at) / 0.7) : 1;
    const zz = m.k === 'sleep' ? ease((t - m.at) / 2) : m.k === 'wake' || m.k === 'silenced' ? 1 - ease((t - m.at) / 1.6) : 0; // how deep the sleep is
    const quiet = C0 ? ease((C0.u - 0.05) / 0.9) * (C0.stays ? 1 - ease((t - C0.stays.at - 0.35) / 1.7) : 1) : 0, gloom = m.k === 'dawn' ? 1 - ease((t - m.at - (m.hit || DAWN.hit) - 1.4) / 2.6) : 0, dim = Math.max(quiet * 0.7, gloom * 0.9, ac ? ease((t - ac.at) / 1.2) * g3 : 0, m.k === 'choose' ? 0.35 * ease((t - m.at) / 1.5) : 0, zz * 0.8), hush = rv ? ease((t - rv.at) / Math.min(1, rv.d)) * (1 - ease((t - T + 0.2) / 0.25)) : 0;
    const bad = rv && rv.wolf ? ease((t - T) / 0.35) * (1 - (af ? ease((t - af.at) / 0.6) : 0)) : 0, pop = t > T && rv.wolf ? Math.exp(-(t - T) * 4) : 0, day = o.day ?? (m.k === 'dawn' ? 0.1 * ease((t - m.at) / 1.6) + 0.9 * ease((t - m.at - (m.hit || DAWN.hit) - (m.kind === 'saved' ? 1.5 : 1.2)) / 2.8) : won ? Math.max(dayAt(t), ease((t - af.at - 0.2) / 2.2)) : dayAt(t)), Dy = room.day, mx = (a, b) => lerp(a, b, day);
    if (br) { const [p, q, fv] = br.at(still ? 0.6 : s.k); aim(V(...p), V(...q), asp < 1 ? clamp(fv * 1.22, 20, 62) : fv); }
    const bright = br && br.out ? 2.3 : br && br.lit ? 2.6 * (1 - day) + day : 1;
    key.intensity = Lt.keyK * mx(1, Dy.lamp) * (1 - 0.3 * dim - 0.42 * hush - zz * 0.45 + pop * 0.7) * (0.985 + 0.015 * Math.sin(t * 13)); hemi.intensity = mx(Lt.amb, Dy.amb) * (1 - 0.5 * dim - 0.2 * hush) * bright; moon.intensity = mx(Lt.moonK, Dy.moonK) * (1 - 0.2 * dim) * (br && br.out ? 1.6 : 1); fill.intensity = 0.55 * (1 - 0.6 * dim); face.intensity = 1.9 * (1 - 0.25 * hush);
    key.color.set(Lt.key).lerp(cc.set('#ff6a8c'), bad * 0.45); hemi.color.set(Lt.sky).lerp(cc.set(Dy.sky), day).lerp(cc.set('#7a3cff'), bad * 0.8); hemi.groundColor.set(Lt.ground).lerp(cc.set(Dy.ground), day); moon.color.set(Lt.moon).lerp(cc.set(Dy.moon), day); if (Dy.at) moon.position.set(...Lt.moonAt).lerp(o3.position.set(...Dy.at), day); scene.background.set(Lt.bg).lerp(cc.set(Dy.bg), day); scene.fog.color.set(Lt.fog[0]).lerp(cc.set(Dy.fog), day); face.color.copy(key.color); uni.rim.value.set(Lt.rim).lerp(cc.set('#ffb13a'), bad); uni.rimK.value = 0.3 + bad * 0.35;
    beam.material.uniforms.a.value = (K.beam || (opt.place === 'study' ? 0.17 : 0.1)) * (1 - 0.4 * hush + pop) * (1 - 0.85 * day);
    const sw = still ? 0 : Math.sin(t * 1.15) * 0.018 + (rv && t > rv.at ? Math.sin((t - rv.at) * 3.1) * 0.1 * Math.exp(-(t - rv.at) * 0.45) : 0); lamp.rotation.z = beam.rotation.z = sw; key.position.set(Math.sin(sw) * 1.2, 5.2, 0.4);

    if (gloom) { key.intensity *= 1 - 0.62 * gloom; face.intensity *= 1 - 0.5 * gloom; fill.intensity *= 1 - 0.3 * gloom; beam.material.uniforms.a.value *= 1 - 0.7 * gloom; if (guard.visible) { key.intensity += Lt.keyK * 0.35 * gloom; } }
    /* the stand has the one light: it finds them at their place, waits for them on the stand, and comes back to the empty place for the note and the card */
    if (C0) {
      if (stand.visible) stand.userData.tick(t); const back = C0.gone || C0.u < RISE, e = seats[C0.seat], tx = back ? e.x : 0, tz = back ? e.z : Zs, ty = back ? 0.6 : -0.4, Q = ease((C0.u - 0.1) / 0.75) * (C0.stays ? 1 - ease((t - C0.stays.at - 0.35) / 1.7) : 1), seen4 = m.k === 'verdict' ? ease((t - m.at) / 0.6) * (t - m.at > (m.order.length ? turnAt(m, m.order.length - 1) : 0) + 1.05 ? 0 : 1) : 0, K0 = Q * (1 - bad * 0.6);
      key.position.lerp(o3.position.set(tx * 0.72, 5.3, back ? tz * 0.72 : Zs - 1.9), Q); key.target.position.set(tx * Q, ty * Q, tz * Q); key.angle = lerp(1.05, back ? 0.34 : 0.32, Q); key.intensity = lerp(key.intensity, Lt.keyK * (back && C0.gone ? 1.0 : 1.6), K0);
      hemi.intensity *= 1 - 0.62 * K0 + 0.3 * seen4; moon.intensity *= 1 - 0.6 * K0; fill.intensity *= 1 - 0.5 * K0 + 0.4 * seen4; face.intensity *= 1 - 0.55 * K0 + 0.75 * seen4; face.position.set(0, 1.15, 0.2);
      if (!back) { face.position.z = lerp(0.2, m.k === 'verdict' && seen4 ? 0.2 : Zs - 1.7, Q); face.position.y = lerp(1.15, 0.6, Q); }
      beam.position.set(tx * Q, lerp(4.2, 5.2, Q), tz * Q); beam.scale.set(lerp(1, 0.42, Q), lerp(1, 1.45, Q), lerp(1, 0.42, Q)); beam.rotation.z = sw * (1 - Q); beam.material.uniforms.a.value = lerp(beam.material.uniforms.a.value, m.k === 'stand' && C0.u < 5 ? 0.85 : 0.5, Q) * (1 - 0.5 * seen4);
    } else if (key.angle !== 1.05) { key.angle = 1.05; key.target.position.set(0, 0, 0); beam.position.set(0, 4.2, 0); beam.scale.set(1, 1, 1); face.position.set(0, 1.15, 0.2); }

    // not a word today
    const hq = lastOf(t, 'silenced'), hh = hq ? hq.at + (hq.hit || 2.1) : 0, hk2 = hq ? back((t - hh) / 0.4) : 0; mute.visible = !!hq && t > hh && !F.gone.has(hq.seat) && (m === hq || m.k === 'debate' || m.k === 'choose' || m.k === 'write' || m.k === 'say' && m.seat !== hq.seat); if (mute.visible) { if (m === hq) { o3.position.setFromMatrixColumn(cam.matrixWorld, 0); mute.position.set(seats[hq.seat].x * 0.98 + o3.position.x * (asp > 1 ? 0.62 : 0.5), asp > 1 ? 1.62 : 1.9, seats[hq.seat].z * 0.98 + o3.position.z * (asp > 1 ? 0.62 : 0.5)); } else mute.position.set(seats[hq.seat].x * 0.98 + 0.62, 2.12, seats[hq.seat].z * 0.98); mute.scale.setScalar(Math.max(0.01, hk2) * (m === hq ? 0.66 : 0.95)); }

    // the shadow on the wall behind the one who was caught
    wolfS.visible = bad > 0.01; if (wolfS.visible) { const e = seats[rv.seat], l = Math.hypot(e.x, e.z), g = back((t - T - 0.1) / 0.7); wolfS.position.set(e.x / l * room.wall, 3.0, e.z / l * room.wall); wolfS.lookAt(0, 3.0, 0); wolfS.scale.setScalar(Math.max(0.01, 0.35 + 0.65 * g)); wolfS.scale.x *= 1 + 0.02 * Math.sin(t * 3); wm.opacity = 0.94 * bad; wb.opacity = 0.75 * bad * (0.94 + 0.06 * Math.sin(t * 5)); we.opacity = bad * ease((t - T - 0.45) / 0.2); }
    conf.visible = !!won && !still && t - af.at < 9; if (conf.visible) { const clear = clearOf(cam, A.filter(a => a.root.visible).map(a => { a.C.root.getWorldPosition(o3.position); return { x: o3.position.x, y: o3.position.y, z: o3.position.z, h: a.C.height * a.C.root.scale.x }; })); for (let i = 0; i < 130; i++) { const u = t - af.at - rnd(i) * 0.5, y = u < 0 ? -9 : 0.6 + 5.2 * u - 2.1 * u * u; o3.position.set((rnd(i + 5) - 0.5) * 7 * (0.35 + Math.min(1, u) * 0.75), Math.max(-1.86, y + rnd(i + 2) * 1.2), (rnd(i + 8) - 0.6) * 6); o3.rotation.set(u * (2 + rnd(i) * 5), i, u * (1 + rnd(i + 1) * 4)); o3.scale.setScalar(Math.max(1e-4, clear(o3.position))); o3.updateMatrix(); conf.setMatrixAt(i, o3.matrix); } conf.instanceMatrix.needsUpdate = true; }

    // lens
    if (br) { [scene.fog.near, scene.fog.far] = br.fog || (br.out ? [60, 170] : [30, 120]); cam.far = br.far || room.far || 160; for (const c of scene.children) if (c.userData.set) { c.userData.was = c.visible; c.visible = inside && c.visible; } }
    else {
      const hk = still ? 0 : (s.hand || 0), p = s.p.clone(), q = s.q.clone(); if (room.deep) p.lerp(q, clamp((p.z - soft(p.z, room.deep)) / Math.max(0.5, p.z - q.z), 0, 0.6)); // a narrow room: the camera stays this side of the wall, and sees wider instead
      const dist = p.distanceTo(q), drop = (s.drop ?? 0.09) * (tall ? 1 : 0.25), vh = Math.max(s.h, s.w / asp) * (m.k === 'clue' ? F.near || 1 : 1), fov = clamp(2 * Math.atan(vh / 2 / dist) * 180 / Math.PI, 12, 82); q.y -= vh * drop; p.y -= vh * drop * 0.35;
      p.x += wob(t, 1) * 0.022 * hk; p.y += wob(t, 7) * 0.016 * hk; q.x += wob(t, 3) * 0.018 * hk; q.y += wob(t, 5) * 0.014 * hk; if (pop && !still) { p.x += Math.sin(t * 70) * 0.03 * pop; p.y += Math.cos(t * 83) * 0.03 * pop; }
      aim(p, q, fov, still ? 0 : (s.roll || 0)); scene.fog.near = Lt.fog[1]; scene.fog.far = Lt.fog[2]; cam.far = room.far || 140;
    }
    // the place moves last: rain and snow fall round the lens
    room.update(t, { still, calm: CALM[m.k], dim: Math.max(dim, quiet * 1.6, gloom * 1.15), day, bad, vh: F.h * renderer.getPixelRatio(), bt: br && br.walk !== undefined ? br.walk + s.k * br.d : strollT(t), out: br && br.out, cam: cam.position, k: br ? s.k : 0, door: br && br.door ? s.k * br.d : undefined, cuckoo: br && br.cuckoo, ski: br && br.ski || undefined, show: br && br.show ? s.k * br.d : undefined, bush: br && br.bush ? s.k * br.d : undefined, bird: br && br.bird ? 3.4 + s.k * br.d : undefined });
    mute.quaternion.copy(cam.quaternion); frame(asp); if (room.cull) room.cull(cam); if (glass) glass.draw(scene, cam, still ? null : focus(m, s, br, cam.position.distanceTo(br ? v3 : s.q))); else renderer.render(scene, cam);
    if (br) for (const c of scene.children) if (c.userData.set) c.visible = c.userData.was;
    F.last = { k: m.k, m, shot: s.id || m.k + m.i, br: s.br, who: s.who, tag: !!s.tag, whip: still ? 0 : s.whip || 0, court: !!C0, bad, pop: still ? 0 : pop, dim, hush };
  };
  const v3 = V(0, 0, 0);
  F.head = (i, dy = 0.78) => { if (!at[i]) return null; v3.set(at[i].x, 1.12 + at[i].y + dy, at[i].z).project(cam); return [(v3.x + 1) / 2, (1 - v3.y) / 2, v3.z < 1]; };

  /* a tied vote: every tied player gets the same stare, the same light and the same turns; only the draw decides */
  const stare = (t, hit) => { const b = Math.max(0, Math.sin(t * 2.6)) * 0.03, p = { ...REST, ay: 0.6, az: -0.42, by: 0.6, bz: -0.42, brow: -0.55, lid: 0.1, smile: 0.3, lean: 0.05 + b, bob: b * 0.6, tilt: Math.sin(t * 2.6) * 0.04 }, q = ease((t - hit - 0.05) / 0.3); if (q > 0) { p.brow = lerp(p.brow, 0.8, q); p.lid = lerp(p.lid, 0, q); p.lean = 0; } p.armA = [p.ay, p.az]; p.armB = [p.by, p.bz]; return p; };
  F.tie = (t, tied, win, plan) => {
    const n = tied.length, W = tieBands(t, n, win, plan), H = F.h, w = F.w; let y = 0;
    key.intensity = Lt.keyK; hemi.intensity = Lt.amb; moon.intensity = Lt.moonK; fill.intensity = 0.55; face.intensity = 1.9; wolfS.visible = conf.visible = mute.visible = false; strings.forEach(s => { s.m.visible = s.h.visible = false; });
    for (const a of A) { a.card.visible = false; slips[a.seat].g.visible = slips[a.seat].p.visible = false; a.root.position.set(seats[a.seat].x, 0, seats[a.seat].z); a.root.rotation.y = seats[a.seat].ry; if (tied.includes(a.seat)) a.pose(stare(t, plan.hit), t); }
    room.update(80 + t, { bt: 80 + t }); renderer.setScissorTest(true); if (cam.view) cam.clearViewOffset(); renderer.setClearColor('#0d0918', 1); renderer.setScissor(0, 0, w, H); renderer.clear();
    for (let k = 0; k < n; k++) {
      const h = W.h[k] * H, big = W.h[k], gap = n > 1 ? 3 * (1 - big) : 0; if (h < 2 + gap) { y += h; continue; }
      const m = near(tied[k], lerp(2.0, 2.5, big), (k % 2 ? -1 : 1) * 0.3 * (1 - big), 1.08, 1.06), dx = W.x[k] * w, Y = H - y - h, asp = w / h, vh = Math.max(1.5, 1.75 / asp);
      renderer.setViewport(dx, Y, w, h); renderer.setScissor(Math.max(0, dx), Y + gap, Math.max(0, w - Math.abs(dx)), h - gap * 2);
      for (const a of A) a.root.visible = a.seat === tied[k]; // each has their own light, nobody beside them
      aim(m[0], m[1], clamp(2 * Math.atan(vh / 2 / m[0].distanceTo(m[1])) * 57.2958, 14, 70), (k % 2 ? -1 : 1) * 0.05 * (1 - big)); cam.aspect = asp; cam.updateProjectionMatrix(); if (Math.abs(dx) < w) { if (room.cull) room.cull(cam); renderer.render(scene, cam); } y += h;
    }
    renderer.setScissorTest(false); renderer.setViewport(0, 0, F.w, F.h); F.last = { k: 'tie', shot: 'tie', whip: 0, bad: 0, pop: W.hit * 0.5, dim: 0, hush: 0, bands: W };
  };
  /* its instructions for the chip, asked for without waiting: isReady() never holds the page, a first picture does */
  F.compile = () => renderer.compile(scene, cam);
  let lensed = !glass;   // the lens comes last: getting it ready asks the chip something, and that waits for all that was given to it before
  F.compiled = () => { if (!(globalThis.TPGL && globalThis.TPGL.asked ? globalThis.TPGL.asked(renderer) : askedAll(renderer.info.programs))) return false; if (lensed) return true; lensed = true; glass.ready(); return false; };
  /* the same as compile, a part at a time; then every shape and picture handed to the chip, one by one, before the first picture needs them all at once */
  F.compileAsWeGo = async (rest, gone) => { for (const o of scene.children.slice()) { if (gone()) return; let lamp = false; o.traverse(x => { lamp = lamp || x.isLight; }); if (lamp) continue; /* a light would count twice */ renderer.compile(o, cam, scene); const w = rest(); if (w) await w; } renderer.compile(scene, cam); };
  F.handOver = async gone => { await Promise.race([Promise.all(coming), new Promise(go => setTimeout(go, 2500))]); if (gone()) return; const T = new THREE.WebGLRenderTarget(4, 4, { samples: 4, colorSpace: THREE.SRGBColorSpace }); T.isXRRenderTarget = true; T.texture.internalFormat = 'RGBA8'; try { await globalThis.TPGL.handOver(renderer, scene, cam, T, gone); } finally { T.dispose(); } };
  F.warm = () => { if (glass) glass.draw(scene, cam, { from: 0.2, to: 4, open: 0.15 }); }; // the lens asks the chip for its few instructions now, while it answers
  F.dispose = keep => { if (glass) glass.dispose();
    for (const a of A) a.dispose();
    wipe(scene);
    if (key.shadow.map) key.shadow.map.dispose(); if (!keep) { GL.free(renderer); }
  };
  F.verdictAt = j => { const m = marks.filter(x => x.k === 'verdict').pop(); return m ? turnAt(m, j) : 0; };
  F.setMarks(opt.marks || [{ k: 'lobby', at: 0 }]);
  return F;
}
