/* Impostor's actors: the ten shared characters (characters3d.js), seated at the table, dressed for the place.
   The film works out every pose from the time alone, so a pose here is set outright, never eased.
   Nothing here knows who the impostor is. */
import { THREE, clamp, lerp, P, merge, RB } from './stage.js';
import { loadCharacter, CHARACTER_IDS, POSES, KIND_POSES } from '../characters3d.js';
import { dressing, room } from './wardrobe.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), SIZE = { koki: 1.3 }, SEAT = -0.42; // the characters are about 2 tall; a stool's top is at -0.42
const hold = new Map(); // one of each stays loaded while somebody is in a room, so another place or another film finds it at once
/* the characters of a film; it waits for these before it is made */
export async function cast(ids, light, looks = [], rest = () => null) {   // rest: asked after each of them, so that the page has its turn
  const opt = { detail: light ? 'light' : 'full', shadows: !light };
  await Promise.all([...new Set(ids)].map(i => { const k = i + '|' + opt.detail; if (!hold.has(k)) { const p = loadCharacter(CHARACTER_IDS[i], opt); hold.set(k, p); p.catch(() => hold.delete(k)); } return hold.get(k); }));
  const l = []; try { for (let n = 0; n < ids.length; n++) { l.push(await loadCharacter(CHARACTER_IDS[ids[n]], { ...opt, seed: 'seat' + n, look: looks[n] })); const w = rest(); if (w) await w; } } catch (e) { l.forEach(c => c.dispose()); throw e; } return l;
}
export function letGo() { for (const p of hold.values()) p.then(c => c.dispose()).catch(() => {}); hold.clear(); }

/* from the shoulder to the tip of the hand or wing, and how much a long wing is drawn in to sit at a table */
/* how far back from the table somebody sits: a coat, a round tummy or folded wings need room when they lean in to write.
   Measured with every outfit in every movement; check-v21880 measures it again */
const BACK = { kiki: 0.21, wally: 0.08, maggie: 0.30, wommy: 0.1, paddy: 0.15, koki: 0.06, roo: 0.09, koda: 0.045 };
/* short legs are held out a little, or the feet hang lower than what one sits on and stand in the stool (L.sits in tests/clip-kit.mjs) */
const LEGS = { wommy: 0.6, lumi: 0.3, koki: 0.5, koda: 0.2, paddy: 0.3, kiki: 0.6, maggie: 0.25 };
const UP = { wommy: 0.03, paddy: 0.015, finn: -0.02, roo: -0.012 }; // a little higher or lower, so that everybody rests on the stool, neither in it nor above it
const TIP = { finn: 0.37, wommy: 0.46, lumi: 0.56, koki: 0.44, koda: 0.5, paddy: 0.5, kiki: 0.88, roo: 0.42, wally: 0.48, maggie: 1.28 };
/* the size of a hand from the point it reaches with: how far it goes on, and how thick it is */
const HAND = 0.085; // half a hand
const PALM = { finn: [0.12, 0.06], wommy: [0.14, 0.08], lumi: [0.18, 0.2], koki: [0.45, 0.26], koda: [0.18, 0.13], paddy: [0.14, 0.08], kiki: [0.48, 0.28], roo: [0.18, 0.16], wally: [0.16, 0.13], maggie: [0.46, 0.26] };
/* where the hands go for a card, a slip of paper and a pencil: ahead, up, to the side */
const GRIP = { hold: [[0.72, 0.42, 0.24], [0.72, 0.42, -0.24]], slip: [[0.72, 0.36, 0.3], [0.72, 0.36, -0.38]], pen: [[0.82, 0.36, 0.17], [0.74, 0.27, -0.26]] };

/* both arms reach for a point; the arm grows a little when it is just too short, as in a cartoon */
const ax = V(0, 0, 0), bx = V(0, 0, 0), pole = V(0, 0, 0), tmp = V(0, 0, 0);
function reach(M, target, g, on) { // on: how far the hand is over the table, 0 to 1; the elbow comes up with it
  const max = (M.l1 + M.l2) * 1.32; tmp.copy(target).sub(M.at); let d = tmp.length(); if (d > max) { tmp.multiplyScalar(max / d); d = max; } const far = Math.max(1, d / ((M.l1 + M.l2) * 0.985)), a = M.l1 * far, b = M.l2 * far; d = Math.max(d, Math.abs(a - b) + 0.02);
  ax.copy(tmp).normalize(); pole.set((M.wing ? 0.6 : 1) * g, lerp(-0.45, 0.35, on), lerp(0.05, -0.3, on)); pole.addScaledVector(ax, -pole.dot(ax)).normalize(); // elbows out and down
  const c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), s = Math.sqrt(1 - c * c); bx.copy(ax).multiplyScalar(c).addScaledVector(pole, s);
  return { up: bx.clone(), fore: tmp.clone().addScaledVector(bx, -a).normalize(), far };
}

export const makeActor = (i, place, kit, C) => { const g = acting(i, place, kit, C); for (;;) { const r = g.next(); if (r.done) return r.value; } };
export function* acting(i, place, kit, C) { // in steps, as dressing() is; C: a character from cast(); kit: { cloth, card }
  const root = new THREE.Group(), body = new THREE.Group(), hand = new THREE.Group(); root.add(body); body.add(hand);
  const K = SIZE[C.id] || 1.2, lift = clamp(0.98 - (C.info.face.eye.y - (C.info.sitDrop ?? 0.16)) * K - SEAT, 0, 0.3) + (UP[C.id] || 0), SY = SEAT + lift, BX = BACK[C.id] || 0; // somebody small sits on a cushion, so every face is at the same height
  let cushion = null; if (lift > 0.03) { const L = []; P(L, RB(0.66, lift + 0.05, 0.66, 0.06), '#8e2f45'); P(L, RB(0.68, 0.03, 0.68, 0.012), '#e0b04c', [0, 0.01, 0]); const m = cushion = new THREE.Mesh(merge(L), kit.cloth); m.name = 'cushion'; m.position.set(-BX, SEAT + lift / 2 - 0.02, 0); m.castShadow = m.receiveShadow = !kit.light; root.add(m); }
  C.root.scale.setScalar(K); C.root.position.set(-BX, SY, 0); C.root.rotation.y = Math.PI / 2; body.add(C.root); // the film's seats look along x
  const card = kit.card ? kit.card() : null; if (card) hand.add(card);
  const B = C.bones, wp = n => B[n].getWorldPosition(V(0, 0, 0)), arm = {}; C.root.removeFromParent(); const r0 = C.root.rotation.y; C.root.rotation.y = 0; C.root.scale.setScalar(1); C.root.position.set(0, 0, 0);
  for (const b of Object.values(B)) { b.quaternion.identity(); b.scale.setScalar(1); b.position.copy(b.userData.rest); } C.root.updateMatrixWorld(true);
  for (const s of ['L', 'R']) { const a = wp('arm' + s), f = wp('fore' + s), l1 = f.distanceTo(a), full = TIP[C.id] * 0.9 - l1, size = Math.min(1, 0.5 / full); arm[s] = { at: a.clone(), l1, l2: full * size, size, wing: C.info.kind === 'wings', fore: B['fore' + s].userData.rest.clone(), hand: B['hand' + s].userData.rest.clone() }; }
  yield; const clothes = yield* dressing(C, place, kit), clothed = C.root.children.some(q => q.name === 'the clothes' && q.visible), free = room(C); yield; // measured and dressed standing up, as the characters were drawn
  C.root.rotation.y = r0; C.root.scale.setScalar(K); C.root.position.set(-BX, SY, 0); body.add(C.root);
  C.pose('sit', { instant: true });
  const wings = C.info.kind === 'wings' || C.info.kind === 'fins', F = C.face, b = C.body, drop = C.info.sitDrop ?? 0.16;
  const target = V(0, 0, 0), HANG = C.hang;
  const A = { i, C, back: BX, root, body, hand, card, clothes };
  const seen = p => {
    /* face */
    const up = Math.max(0, p.brow), down = Math.max(0, -p.brow), shut = p.lid > 0.86;
    F.up = up * 0.75 - down * 0.3; F.tilt = -down * 0.75 + (p.worry || 0) * 0.7; F.upR = p.arch * 0.5; F.tiltR = -p.arch * 0.18; F.gx = p.gx; F.gy = p.gy; F.big = up > 0.6 ? (up - 0.6) * 0.15 : 0;
    F.lid = 0; F.low = p.mouth > 0.5 && !p.oh ? 0.12 : 0; F.arc = p.glad > 0.5 ? -0.42 : 0.38; F.shift = p.glad > 0.5 ? -0.12 : -0.28;
    const oh = p.oh || 0, open = p.mouth * (1 - oh); F.o = oh * Math.min(1, p.mouth * 1.4); F.open = open; F.curve = lerp(p.smile, 0.8, Math.min(1, open)); F.wide = lerp(lerp(0.72, 1, clamp(p.smile, 0, 1)), 0.86, Math.min(1, open)); F.jaw = p.mouth * 0.85; F.teeth = clamp(p.smile * 1.6 - 0.4, 0, 1); F.skew = p.arch * 0.05; F.spark = p.glad || 0;
    F.hx = free ? Math.min(-p.pitch, free.nod) : -p.pitch; // a chin stops where a scarf begins
    F.hy = p.yaw; F.hz = p.tilt; F.blush = 1;
  };
  A.pose = (p, t) => {
    seen(p); if (up_) sitDown();
    /* body: arms reach for where the hands are wanted, given as a turn and a height from the shoulder */
    b.sit = 1; b.lean = p.lean * 0.8; b.turn = p.turn; b.y = p.bob; b.legL = b.legR = LEGS[C.id] || 0; b.chest = 0; b.tail = 0; b.roll = 0;
    const grip = {};
    for (const [s, k, q] of [['R', 1, p.armA], ['L', -1, p.armB]]) { // the film's +z is the character's own right
      const g = -k, c = Math.cos(q[1]); let x = 0.1 + c * Math.cos(q[0]) * 0.66, y = 0.44 + Math.sin(q[1]) * 0.66, z = k * (0.5 - c * Math.sin(q[0]) * 0.66);
      for (const n in GRIP) if (p[n] > 0) { const G = GRIP[n][k > 0 ? 0 : 1]; x = lerp(x, G[0] + (n === 'hold' && C.id === 'paddy' ? .18 : 0), p[n]); y = lerp(y, G[1], p[n]); z = lerp(z, G[2], p[n]); }
      /* a hand is either short of the table or on top of it, never in it: 0.575 is where the edge begins, seen from the stool */
      const M = arm[s], [far, thick] = PALM[C.id], dip = Math.max(0, p.lean), rest = 0.2 + thick + dip * 0.5, edge = 0.575 - far - dip * 0.35; // leaning in brings the hands forward and down
      if (M.wing && x > edge && y < rest + 0.12) x = lerp(edge, x, clamp((y - rest) / 0.12, 0, 1)); // wings rest in the lap: up on the table they would cover the beak
      const on = clamp((x - edge + 0.075) / 0.1, 0, 1); if (y < rest && !M.wing) y = lerp(y, rest, on);
      target.set(-z / K, (y - SY) / K + drop - p.bob, (x + BX) / K); const fit = C.entry.fit, v = (target.y - fit.y0) / (fit.y1 - fit.y0);
      if (v < 1.05) { const deg = Math.atan2(target.x, target.z) * 57.3, r = Math.hypot(target.x, target.z) || 1e-3, q = fit.at(clamp(v, 0, 1), deg, M.wing ? 0.24 : 0.15), R = Math.hypot(q.x, q.z); if (r < R) { target.x *= R / r; target.z *= R / r; } } // never inside the tummy
      if (free && !M.wing && target.y > (free.at(0, 1) || M).lo - 0.1 && target.distanceTo(M.at) > (M.l1 + M.l2) * 1.32) target.x = g * Math.max(g * target.x, 0.24); /* an arm too short to fold in front of a necklace stays beside it */ const Z = free && free.at(target.x, target.z); if (Z) { const r = Math.hypot(target.x, target.z) || 1e-3, R = Z.r + thick * (M.wing ? 1.3 : 0.7) + 0.02, under = Z.lo - thick - 0.03; if (free.ring) target.y = Math.min(target.y, under); else { if (r < R && target.y > under && target.y < Z.hi + thick) { const z = M.wing && y < rest + 0.12 ? Math.max(target.z, (edge + BX) / K) : 9; target.x *= R / r; target.z = Math.min(z, target.z * R / r); } } } // nor through what is worn round the neck
      const w = reach(M, target, g, M.wing ? 0 : on * clamp((1 - y) / 0.25, 0, 1));
      b['a' + s][0] = w.up.x * g; b['a' + s][1] = w.up.y; b['a' + s][2] = w.up.z; b['f' + s][0] = w.fore.x * g; b['f' + s][1] = w.fore.y; b['f' + s][2] = w.fore.z;
      b['curl' + s] = p.curl ?? 0.35; b['point' + s] = p.point ? 1 : 0; b['palm' + s] = 0; b['fan' + s] = wings ? 0.1 : 0; grip[s] = w.far;
    }
    C.talking = 0; C.talkTo = 0; C.look.x = C.look.y = 0; C.lookTarget = null; C.anim = ''; C.animW = 0; C.update(0, t);
    for (const s of ['L', 'R']) { B['fore' + s].position.copy(arm[s].fore).multiplyScalar(grip[s]); B['hand' + s].position.copy(arm[s].hand).multiplyScalar(grip[s]); B['fore' + s].scale.setScalar(arm[s].size); }
    const u = C.material.userData.u; u.uLidL.value.x = u.uLidR.value.x = clamp(p.lid - 0.04, 0, 1); // the film blinks for everybody by one rule
  };
  /* on their own feet, as they stand on the stand (stand.js): the eyes stay as high above the root as they are at the table, so
     every camera that knows a seat knows this too. p.poses: which poses, and how much of each; p.step: legs walking; p.talk: hands that talk */
  let up_ = false; const YS = 0.98 - C.info.face.eye.y * K, flats = {}, flat = n => { if (!flats[n]) { C.pose(n); flats[n] = C.bodyTo; C.pose('sit', { instant: false }); } return flats[n]; }, sitF = C.flat({ ...POSES.sit, ...((KIND_POSES[C.info.kind] || {}).sit || {}) });
  A.feet = -YS; // how far the soles are under the root
  /* a hand on the tummy lies on the coat, not in it: the whole arm gives way a little, from the shoulder (30 Dec 2026: Roo's thumb looked out of the jumper) */
  const inv = new THREE.Matrix4(), hv = V(0, 0, 0), to = V(0, 0, 0), sv = V(0, 0, 0), turn = new THREE.Quaternion(), rest = n => { const o = V(0, 0, 0); for (let q = B[n]; q && q.isBone; q = q.parent) o.add(q.userData.rest || q.position); return o; }, chest0 = rest('chest');
  const onCoat = () => { const fit = C.entry.fit; C.root.updateMatrixWorld(true); inv.copy(B.chest.matrixWorld).invert(); for (const s of ['L', 'R']) { hv.setFromMatrixPosition(B['hand' + s].matrixWorld).applyMatrix4(inv).add(chest0); const v = (hv.y - fit.y0) / (fit.y1 - fit.y0); if (v < -0.1 || v > 0.95) continue; const q = fit.at(clamp(v, 0, 1), Math.atan2(hv.x, hv.z) * 57.3, 0.05 + HAND), R = Math.hypot(q.x, q.z), d = Math.hypot(hv.x, hv.z) || 1e-3; if (d >= R) continue; to.set(hv.x * R / d, hv.y, hv.z * R / d).sub(chest0); hv.sub(chest0); sv.copy(B['arm' + s].position); turn.setFromUnitVectors(hv.sub(sv).normalize(), to.sub(sv).normalize()); B['arm' + s].quaternion.premultiply(turn); } };
  const sitDown = () => { up_ = false; C.root.position.set(-BX, SY, 0); if (cushion) cushion.visible = true; C.animOld = ''; for (const k in sitF) b[k] = Array.isArray(sitF[k]) ? sitF[k].slice() : sitF[k]; };
  A.stand = (p, t) => {
    seen(p); up_ = true; if (cushion) cushion.visible = false; C.root.position.set(0, YS, 0);
    let sum = 0; for (const [, w] of p.poses) sum += w; for (const k in b) if (Array.isArray(b[k])) b[k][0] = b[k][1] = b[k][2] = 0; else b[k] = 0;
    for (const [n, w0] of p.poses) { const f = flat(n), w = w0 / (sum || 1); for (const k in b) if (Array.isArray(b[k])) for (let i = 0; i < 3; i++) b[k][i] += f[k][i] * w; else b[k] += f[k] * w; }
    b.sit = 0; b.lean = p.lean * 0.5; b.turn = p.turn; b.y = p.bob; b.legL = (p.step || 0) * 0.55; b.legR = -b.legL;
    C.talking = 0; C.talkTo = 0; C.look.x = C.look.y = 0; C.lookTarget = null; C.anim = ''; C.animOld = 'talk'; C.animW = p.talk || 0; C.update(0, t); if (clothed) onCoat();
    for (const s of ['L', 'R']) { B['fore' + s].position.copy(arm[s].fore); B['hand' + s].position.copy(arm[s].hand); B['fore' + s].scale.setScalar(1); }
    const u = C.material.userData.u; u.uLidL.value.x = u.uLidR.value.x = clamp(p.lid - 0.04, 0, 1);
  };
  A.dispose = () => { for (const d of clothes) d(); C.dispose(); };
  return A;
}
