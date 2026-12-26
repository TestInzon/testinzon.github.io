/* The director of Impostor's 3D film. It is given a list of moments (a clue, a vote, a reveal) and works out
   every frame from the time alone, so all phones see the same shot at the same moment, somebody who joins
   late lands on the right one, and a slow phone only draws fewer frames.
   Nothing here knows who the impostor is until the moment "reveal" says so: tests/check compares the pixels. */
import { THREE, clamp, lerp, ease, easeOut, back, rnd, wob, uni, toon, inkMat, glowMat, solid, canvasTex, shaft, P, merge, S, RB, rod, TAU, HP } from './stage.js';
import { makeActor } from './actor.js';
import { clearOf } from '../podium3d-kit.js?v=2';
import { lens } from '../lens.js';
export { cast, letGo } from './actor.js';
import { PLACES, makeTable, makeLamp } from './places.js';
export { ready } from './places.js';
import { shades } from './folk.js';
import { tieBands } from './tie.js';

/* The chip's instructions are ready, and all it knows about them is asked now, while it answers: whatever shows only later
   (rain outside a window) would ask at its first picture, and a chip that is stuck by then would hold the whole page */
const asked = all => { all = all || []; if (!all.every(p => p.isReady())) return false; for (const p of all) { p.getUniforms(); p.getAttributes(); } return true; };
export const CLUE = 3.3; // seconds a clue stays in close-up
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);

/* a page opened before v2.424.0 has no TPGL yet: it does without */
const GL = { size(r, w, h, px) { if (globalThis.TPGL) return globalThis.TPGL.size(r, w, h, px); r.setPixelRatio(px); r.setSize(w, h, false); }, free(r) { if (globalThis.TPGL) globalThis.TPGL.free(r); else r.dispose(); } };
export const rendererFor = (canvas, keep) => new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!keep });
export function makeFilm(canvas, opt) {
  // opt: cast [character numbers], people [the loaded characters, from cast()], place, font, pics { front, wolf }, light, marks. Who the impostor is, it is told only at the reveal.
  const N = opt.cast.length, light = opt.light || false;
  const renderer = opt.renderer || rendererFor(canvas, opt.keep);
  renderer.shadowMap.enabled = !light; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.1, 140);
  const kit = { mat: toon({ rim: 1 }), set: toon({}), ink: light ? null : inkMat(), glow: glowMat(), win: glowMat(), light, cloth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }) };
  const texL = new THREE.TextureLoader(); const pic = u => { const t = texL.load(u, () => { t.ok = 1; }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const front = pic(opt.pics.front), wolf = pic(opt.pics.wolf);
  const cardG = new THREE.PlaneGeometry(0.46, 0.616), edgeG = RB(0.5, 0.656, 0.02, 0.01); edgeG.deleteAttribute('uv'); const edgeL = []; P(edgeL, edgeG, '#fffaf0'); const edgeM = merge(edgeL);
  const plain = canvasTex(128, 170, (c, w, h) => { c.fillStyle = '#e9edf8'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9d3ea'; c.beginPath(); c.roundRect(12, 12, w - 24, h - 24, 12); c.fill(); });
  kit.card = () => { const g = new THREE.Group(), e = new THREE.Mesh(edgeM, kit.set); e.castShadow = true; const a = new THREE.Mesh(cardG, new THREE.MeshBasicMaterial({ map: front, color: '#e4dccf' })); a.position.z = 0.0135; const b = new THREE.Mesh(cardG, new THREE.MeshBasicMaterial({ map: plain, color: '#e4dccf' })); b.position.z = -0.0135; b.rotation.y = Math.PI; g.add(e, a, b); g.userData = { inner: b.material }; if (kit.ink) { const i = new THREE.Mesh(edgeM, kit.ink); g.add(i); } return g; };

  /* seats: an arc open to the front, the way a stage or a TV set is, for 3 to 10 people */
  const spread = N <= 3 ? 2.2 : lerp(2.9, 4.75, (N - 4) / 6), Rs = Math.max(2.5, (N - 1) * 1.56 / spread), Rt = Rs - 0.66;
  const seat = i => { const a = -HP + (N > 1 ? (i / (N - 1) - 0.5) * spread : 0); return { a, x: Math.cos(a) * Rs, z: Math.sin(a) * Rs, ry: Math.PI - a }; };
  const seats = opt.cast.map((_, i) => seat(i)), top = 0.22;
  const room = PLACES[opt.place](kit); scene.add(room.group);
  scene.add(makeTable(kit, Rt, opt.place)); const lamp = makeLamp(kit, opt.place); scene.add(lamp);
  const A = opt.cast.map((c, i) => { const a = makeActor(c, opt.place, kit, opt.people[i]); a.root.position.set(seats[i].x, 0, seats[i].z); a.root.rotation.y = seats[i].ry; scene.add(a.root); a.s = seats[i]; a.seat = i; return a; });
  const sat = A.map(a => [a.s.x * (1 + a.back / Rs), a.s.z * (1 + a.back / Rs)]), own = PLACES[opt.place].set; scene.add(own.stools(kit, sat)); // a stool stands where its sitter needs it
  const spots = shades(sat.map(([x, z]) => ({ k: 1.35, g: { visible: true, position: V(x, room.floor, z) } }))); spots.tick(); scene.add(spots.mesh); // and a soft shade where it meets the floor, on every device
  // slips of paper with the clues, pencils
  const slips = A.map(a => { const g = new THREE.Group(), e = []; P(e, RB(0.74, 0.44, 0.012, 0.005), '#fff8e6'); g.add(solid(e, kit.set, kit.ink)); a.body.add(g); const pe = []; rod(pe, [0, 0, 0], [0, 0.42, 0], 0.028, '#f2b632', 0.028, 6); rod(pe, [0, 0, 0], [0, -0.08, 0], 0.028, '#f3dcb8', 0.004, 6); P(pe, S(0.03, 8, 6), '#e8657a', [0, 0.43, 0]); const p = solid(pe, kit.set, kit.ink); a.body.add(p); return { g, p, line: null }; });
  const writeSlip = c => { const S0 = slips[c.seat]; if (!S0 || !c.text || S0.text === c.text) return; if (S0.line) { S0.line.material.map.dispose(); S0.line.material.dispose(); S0.line.geometry.dispose(); S0.g.remove(S0.line); } S0.text = c.text; const tx = canvasTex(296, 176, (x, w, h) => { x.fillStyle = '#fff8e6'; x.fillRect(0, 0, w, h); x.fillStyle = '#9db4dd'; for (let k = 1; k < 5; k++) x.fillRect(10, k * 36, w - 20, 2); x.fillStyle = '#2a2140'; x.textAlign = 'center'; x.textBaseline = 'middle'; let f = 62; do { x.font = `${f}px ${opt.font}`; f -= 2; } while (x.measureText(c.text).width > w - 30); x.fillText(c.text, w / 2, h / 2 + 4); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.416), new THREE.MeshBasicMaterial({ map: tx, color: '#efe6d8' })); m.position.z = 0.009; slips[c.seat].g.add(m); slips[c.seat].line = m; };
  // red string: who voted for whom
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
  // light: the lamp above the table is the same in every place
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
     Any moment may say how light it is: day 0 (night) to 1. */
  let marks = [];
  const F = { opt, scene, cam, renderer, seats, actors: A, N, room, lift: 0 };
  // a moment that names somebody who isn't at this table (they left, or were removed, while it was on) is left out: no camera,
  // no eyes and no card can go to an empty place (tests/comings.mjs)
  const sits = s => s === undefined || s === null || (s >= 0 && s < N), here = m => sits(m.seat) && (m.tied || []).every(sits);
  const only = m => { if (Array.isArray(m.wolf) && !m.wolf.every(sits)) m.wolf = m.wolf.filter(sits); if (m.votes) for (const k in m.votes) if (!sits(+k) || !sits(m.votes[k])) delete m.votes[k]; return m; };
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
  const CALM = { write: 1, debate: 1, choose: 1, say: 1, clue: 1, guess: 1, sleep: 1 };

  /* ---------- acting: the same for everyone, by seat and time, never by role ---------- */
  const hd = i => V(seats[i].x, 1.12, seats[i].z);
  const local = (i, p) => V(p.x - seats[i].x, 0, p.z - seats[i].z).applyAxisAngle(UP, -seats[i].ry);
  const look = (i, p, py = 1.12, share = 0.72) => {
    const q = local(i, p), w = clamp(Math.atan2(-q.z, q.x), -1.5, 1.5), v = Math.atan2(py - 1.2, Math.hypot(q.x, q.z));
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
      hit(m.at, 0.5, { ...REST, brow: -0.25, arch: 0.8, tilt: 0.12, pitch: 0.12, gy: 0.7, ay: 0.95, az: 0.55 }); if (t > m.at) { p.gx = Math.sin((t - m.at) * 0.9) * 0.8; p.az += Math.sin(t * 6) * 0.05; }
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
    leave(p, i, t, m, r, hit) { if (i === m.seat) { hit(m.at, 0.4, { ...REST, brow: 0.3, tilt: 0.12 }); const u = Math.max(0, t - m.at - 0.15); p.bob += Math.abs(Math.sin(u * 6.5)) * 0.16 * ease((u - 0.12) / 0.45); } else hit(m.at + r(49) * 0.4, 0.5, { ...REST, ...look(i, V(seats[m.seat].x * 1.6, 0, seats[m.seat].z * 1.6)), brow: 0.35, ay: 0.2, az: 0.8 }); }
  };
  function act(i, t) {
    const p = { ...REST }, r = n => rnd(i * 17.3 + n), hit = (at, d, b) => { if (t > at) mixPose(p, b, ease((t - at) / d)); };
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
    const i = a.seat, c = a.card, dm = lastOf(t, 'deal'); c.visible = false; if (!dm) return;
    const rx = 0.98, pile = i % 2 * 0.012, d = dm.at + 0.35 + i * 0.16, down = dm.at + 4.65; if (t <= d) return; c.visible = true;
    const k = easeOut((t - d) / 0.75), p = V(Rs, top + 0.03, 0).lerp(V(rx, top + 0.02, 0), k); p.y += Math.sin(k * Math.PI) * 0.08;
    Qe(qA, [-HP, 0, HP]); if (k < 1) { qB.setFromAxisAngle(UP, (1 - k) * 7); qA.premultiply(qB); }
    let h = ease((t - d - 1.15) / 0.45) - ease((t - down) / 0.4); const side = ease((t - down) / 0.4); p.z += side * 0.42; p.x += side * 0.05;
    const up = shown(i, t), rv = lastOf(t, 'reveal', m => m.seat === i), T = rv && up ? rv.at + rv.d : Infinity;
    if (up) { const u = ease((t - up.at) / 0.5); h = Math.max(h, u); p.z -= u * 0.42; }
    p.lerp(V(0.8, 0.38, 0), h); qA.slerp(Qe(qB, [-0.3, HP, 0]), h); let z = 1 - 0.12 * h;
    c.position.copy(p); c.quaternion.copy(qA);
    if (t > T - 0.45) { const f = ease((t - T + 0.45) / 0.55), g = back((t - T) / 0.5); qB.setFromAxisAngle(UP, f * Math.PI); c.quaternion.premultiply(qB); c.position.y += f * 0.02; c.position.x += 0.12 * g; z *= 1 + 0.1 * clamp(g, 0, 1.2); }
    c.scale.setScalar(z); clear(c, 0.25, 0.328, z); c.position.y += pile * (1 - h);
    c.userData.inner.map = t > T - 0.45 && rv.wolf ? wolf : plain;
  }
  function slipAt(a, t) {
    const i = a.seat, { g, p } = slips[i], first = marks.find(m => m.k === 'write'), mine = marks.find(m => m.k === 'clue' && m.seat === i), w = !!first && t > first.at - 0.2; g.visible = w; p.visible = false; if (!w) return;
    const u = mine ? ease((t - mine.at - 0.15) / 0.45) - ease((t - mine.at - CLUE + 0.1) / 0.4) : 0, inK = easeOut((t - first.at + 0.2) / 0.4), up = shown(i, t), cl = up ? ease((t - up.at + 0.3) / 0.5) : 0;
    g.position.set(lerp(lerp(1.5, 0.98, inK), 0.8, u), lerp(top + 0.03, 0.34, u), -0.04 - cl * 0.62); eu.set(lerp(-HP, -0.08, u), HP, 0, 'YXZ'); g.quaternion.setFromEuler(eu); clear(g, 0.37, 0.22); g.position.y += (0.03 + i % 2 * 0.012) * (1 - u);   // slips lie on the cards, never in them
    if (slips[i].line) slips[i].line.visible = !!mine && t > mine.at; // nobody's words show before their turn
    const cur = nowAt(t); p.visible = cur.k === 'write' && (cur.who === undefined || cur.who === i); p.position.set(0.86 + Math.sin(t * 13 + i * 2) * 0.05, top + 0.14, 0.16 + Math.sin(t * 6.5 + i) * 0.09); p.rotation.set(0.35, 0, -0.5);
  }

  /* ---------- the camera ----------
     a shot gives where the lens is (p), what it looks at (q), and how much of the world must fit across (w) and down (h) */
  const near = (i, dist, yaw, y, ty = 1.12, side = 0) => { const s = seats[i], d = V(-s.x, 0, -s.z).normalize().applyAxisAngle(UP, yaw); const p = V(s.x, 0, s.z).add(d.clone().multiplyScalar(dist)); p.y = y; const q = V(s.x, ty, s.z).add(d.clone().applyAxisAngle(UP, HP).multiplyScalar(side)); return [p, q]; };
  const mix = (a, b, k) => [a[0].clone().lerp(b[0], k), a[1].clone().lerp(b[1], k)], orbit = (a, R, y, ty) => [V(Math.cos(a) * R, y, Math.sin(a) * R), V(0, ty, 0)];
  const WW = Rs * 2 + 1.7;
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
    leave(u, m, tall) { const c = near(m.seat, 3.3, 0.3, 1.6, 0.85); return { p: c[0], q: c[1], w: tall ? 2.4 : 4, h: 2.9, hand: 0.4, cut: 1 }; },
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
    reveal(v, m, tall) { // from behind their back, up over the neighbours' heads, down to their face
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
  const glass = light ? null : lens(renderer), PLAIN = { write: 1, choose: 1, debate: 1, count: 1 };
  const focus = (m, s, br, d) => br || PLAIN[m.k] || s.id && /^(write|debate|choose)/.test(s.id) ? null : s.w < 3.4 && s.h < 3 ? { from: 0.2, to: d + 0.9, open: 0.15 } : { from: 0.2, to: d + Rs + 1.6, open: 0.20 };
  F.lens = glass;

  F.show = (t, o = {}) => {
    const m = nowAt(t); if (m.k === 'tie') { F.tie(t - m.at, m.tied, m.win, m.plan); F.last.m = m; return; }
    const still = o.still, asp = F.w / F.h, tall = asp < 0.9;
    let s = LENS[m.k](t - m.at, m, tall); if (still) { const held = F.held && F.held.id === (s.id || m.k + m.i) ? F.held : { id: s.id || m.k + m.i, s: LENS[m.k](Math.min(t - m.at + 2.5, Math.max(0, m.end - m.at - 0.01)), m, tall) }; F.held = held; if ((held.s.id || held.id) === held.id) s = held.s; }
    if (F.band && !s.br) { const q = s.q.clone(); q.y = Math.max(q.y, 1.2); s = { ...s, q, drop: 0, h: Math.max(s.h, 1.55 / (F.band[1] - F.band[0])) }; } // heads whole in the room between the words and the card
    const br = s.br ? room.broll[s.br] : null, inside = !br || !br.out;
    for (const a of A) {
      const s0 = seats[a.seat], lv = m.k === 'leave' && m.seat === a.seat ? Math.max(0, t - m.at - 0.15) : 0, far = 1 + (ease(lv / 1.7) * 1.9 + ease(lv / 0.3) * 0.45) / Rs; a.root.visible = !F.gone.has(a.seat) && lv < 1.75;   /* gone just before OUT comes down on the empty place (impostor-cine.js: 1.9 s) */
      if (room.exit && lv) { const e = s0.x < 0 ? -1 : 1, b = 1 + ease(lv / 0.35) * 0.5 / Rs; a.root.position.set(s0.x * b + e * ease(lv / 1.75) * 4.6, 0, s0.z * b); a.root.rotation.y = lerp(s0.ry, e > 0 ? (s0.ry > Math.PI ? TAU : 0) : Math.PI, ease(lv / 0.5)); } // a step back, then along the path, behind the others
      else { a.root.position.set(s0.x * far, 0, s0.z * far); a.root.rotation.y = s0.ry + ease(lv / 0.5) * Math.PI; } if (!a.root.visible) { a.card.visible = slips[a.seat].g.visible = slips[a.seat].p.visible = false; continue; }   /* their card and their slip go with them */  // hops away from the table, back to the room
      if (lv) a.root.position.y = 0.24 * ease(lv / 0.12) * (1 - ease((lv - 0.9) / 0.35)); // up off the stool first, so no tail is dragged through it
      a.pose(act(a.seat, t), t); cardAt(a, t); slipAt(a, t); if (lv) { a.card.visible = false; slips[a.seat].g.visible = false; }
    }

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
    const dim = Math.max(ac ? ease((t - ac.at) / 1.2) * g3 : 0, m.k === 'choose' ? 0.35 * ease((t - m.at) / 1.5) : 0, zz * 0.8), hush = rv ? ease((t - rv.at) / Math.min(1, rv.d)) * (1 - ease((t - T + 0.2) / 0.25)) : 0;
    const bad = rv && rv.wolf ? ease((t - T) / 0.35) * (1 - (af ? ease((t - af.at) / 0.6) : 0)) : 0, pop = t > T && rv.wolf ? Math.exp(-(t - T) * 4) : 0, day = o.day ?? (won ? Math.max(dayAt(t), ease((t - af.at - 0.2) / 2.2)) : dayAt(t)), Dy = room.day, mx = (a, b) => lerp(a, b, day);
    if (br) { const [p, q, fv] = br.at(still ? 0.6 : s.k); aim(V(...p), V(...q), asp < 1 ? clamp(fv * 1.22, 20, 62) : fv); }
    const bright = br && br.out ? 2.3 : br && br.lit ? 2.6 * (1 - day) + day : 1;
    key.intensity = Lt.keyK * mx(1, Dy.lamp) * (1 - 0.3 * dim - 0.42 * hush - zz * 0.45 + pop * 0.7) * (0.985 + 0.015 * Math.sin(t * 13)); hemi.intensity = mx(Lt.amb, Dy.amb) * (1 - 0.5 * dim - 0.2 * hush) * bright; moon.intensity = mx(Lt.moonK, Dy.moonK) * (1 - 0.2 * dim) * (br && br.out ? 1.6 : 1); fill.intensity = 0.55 * (1 - 0.6 * dim); face.intensity = 1.9 * (1 - 0.25 * hush);
    key.color.set(Lt.key).lerp(cc.set('#ff6a8c'), bad * 0.45); hemi.color.set(Lt.sky).lerp(cc.set(Dy.sky), day).lerp(cc.set('#7a3cff'), bad * 0.8); hemi.groundColor.set(Lt.ground).lerp(cc.set(Dy.ground), day); moon.color.set(Lt.moon).lerp(cc.set(Dy.moon), day); if (Dy.at) moon.position.set(...Lt.moonAt).lerp(o3.position.set(...Dy.at), day); scene.background.set(Lt.bg).lerp(cc.set(Dy.bg), day); scene.fog.color.set(Lt.fog[0]).lerp(cc.set(Dy.fog), day); face.color.copy(key.color); uni.rim.value.set(Lt.rim).lerp(cc.set('#ffb13a'), bad); uni.rimK.value = 0.3 + bad * 0.35;
    beam.material.uniforms.a.value = (K.beam || (opt.place === 'study' ? 0.17 : 0.1)) * (1 - 0.4 * hush + pop) * (1 - 0.85 * day);
    const sw = still ? 0 : Math.sin(t * 1.15) * 0.018 + (rv && t > rv.at ? Math.sin((t - rv.at) * 3.1) * 0.1 * Math.exp(-(t - rv.at) * 0.45) : 0); lamp.rotation.z = beam.rotation.z = sw; key.position.x = Math.sin(sw) * 1.2;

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
    room.update(t, { still, calm: CALM[m.k], dim, day, bad, vh: F.h * renderer.getPixelRatio(), bt: br && br.walk !== undefined ? br.walk + s.k * br.d : strollT(t), out: br && br.out, cam: cam.position, k: br ? s.k : 0, door: br && br.door ? s.k * br.d : undefined, cuckoo: br && br.cuckoo, ski: br && br.ski || undefined, show: br && br.show ? s.k * br.d : undefined, bush: br && br.bush ? s.k * br.d : undefined, bird: br && br.bird ? 3.4 + s.k * br.d : undefined });
    mute.quaternion.copy(cam.quaternion); frame(asp); if (room.cull) room.cull(cam); if (glass) glass.draw(scene, cam, still ? null : focus(m, s, br, cam.position.distanceTo(br ? v3 : s.q))); else renderer.render(scene, cam);
    if (br) for (const c of scene.children) if (c.userData.set) c.visible = c.userData.was;
    F.last = { k: m.k, m, shot: s.id || m.k + m.i, br: s.br, who: s.who, tag: !!s.tag, whip: still ? 0 : s.whip || 0, bad, pop: still ? 0 : pop, dim, hush };
  };
  const v3 = V(0, 0, 0);
  F.head = (i, dy = 0.78) => { if (!seats[i]) return null; v3.set(seats[i].x, 1.12 + dy, seats[i].z).project(cam); return [(v3.x + 1) / 2, (1 - v3.y) / 2, v3.z < 1]; };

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
  F.compiled = () => asked(renderer.info.programs);
  F.warm = () => { if (glass) glass.draw(scene, cam, { from: 0.2, to: 4, open: 0.15 }); }; // the lens asks the chip for its few instructions now, while it answers
  F.dispose = keep => { if (glass) glass.dispose();
    for (const a of A) a.dispose();
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) for (const m of [].concat(o.material)) { for (const k of ['map', 'gradientMap']) if (m[k]) m[k].dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); });
    if (key.shadow.map) key.shadow.map.dispose(); if (!keep) { GL.free(renderer); }
  };
  F.setMarks(opt.marks || [{ k: 'lobby', at: 0 }]);
  return F;
}
