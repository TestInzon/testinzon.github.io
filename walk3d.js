/* walk3d.js — v2.560.0, v2.596.0 · through your own garage in the eyes of your character (house3d.js, look-around.js).
   The owner, 26 Dec 2026: "Look around : looks good, and can even go in the POV of the avatar and move around. For people viewing
   another person profile just the regular look around."
     const F = walker({ S, C, who: () => character, out: () => [what is no obstacle], calm })
     F.on(true|false)    into the character's head, and back to where the camera stood, at once: look-around.js closes the eyes for that moment
     F.push(side, ahead, turn) the thumb pad or the keys, each -1 to 1      F.look(dx, dy) in radians      F.to(ray) walk to where the floor was tapped
     F.go(x, z) walk to that spot by oneself
     F.step(dt)          F.apply(fov)   after the room's own camera is set     F.mix   0 outside, 1 inside
     F.print(R)          their shadow, just before the room is drawn      F.view()   where they look, for the head
   How far the stick is pushed is how fast they go (the owner, 27 Dec 2026: "tastefully increase speed the farther the joystick is pushed away from
   center"): pace() is one soft curve from a stroll to a run. The body under the eyes takes real steps for it (stride): a foot that stands stays where it stands until the
   other one is down, the head turns first and the body follows with small steps, the arms swing against the legs and trail behind a turn ("my arms and body
   should naturally shuffle around right? not be stiff armed when turning"). It is seen by its shadow alone (ownshade.js).
   Eyes at that character's own height, slow, never bobbing: a view that nods makes people feel sick. What stands there is measured from
   the room itself as the walk begins (furnishings, vehicle, walls, plants), so whatever somebody arranged is in the way where it stands. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { OWN } from './ownshade.js';
const CELL = .075, X0 = -14, Z0 = -3.4, NX = 374, NZ = 282, FAR = 13, SHY = 1.4, WIDE = .27, STEP = .30, RUN = 2.7, STROLL = 1.35, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const cell = (x, z) => { const i = Math.floor((x - X0) / CELL), k = Math.floor((z - Z0) / CELL); return i < 0 || k < 0 || i >= NX || k >= NZ ? -1 : k * NX + i; };
/* as far as somebody can go: thirteen metres out into the land, which goes on for seventeen more (the owner, 27 Dec 2026: "allow to walk around as far as
   possible"). Not behind the house, which has no back. Inside only where the room was painted for eyes */
const out = (x, z) => Math.hypot(x, z - 4);
export const within = (x, z) => out(x, z) < FAR && (Math.abs(x) < 3.25 ? z > -2.25 : z > (Math.abs(x) < 5.2 ? 3.4 : 1.2));
/* what of these meshes stands between the knees and the eyes of somebody just there, and how high the floor is. The land falls away with distance
   (fall, as in tools/blender/homes/yards.py), so everything is measured from the ground below it. o.ramp: a ladder; o.wet: where there is water nobody goes in */
const fall = d => { d -= 7; return d > 0 ? .17 * d * d / (d + 5) : 0; }, WET = -.52;
export function survey(S, skip, tall, o = {}) {
  const top = new Float32Array(NX * NZ), full = new Uint8Array(NX * NZ), shut = new Uint8Array(NX * NZ), floor = new Float32Array(NX * NZ).fill(-99), base = new Float32Array(NX * NZ).fill(-99), a = new THREE.Vector3(), b = a.clone(), c = a.clone(), n = a.clone(), u = a.clone(), all = [], ramp = o.ramp;
  S.updateMatrixWorld(true);
  const go = o => { if (!o.visible || skip.includes(o)) return; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.name !== 'land' && !(o.material.transparent && o.name !== 'ground') && o.geometry.attributes.position) all.push(o); o.children.forEach(go); };
  const mesh = (m, see) => { const P = m.geometry.attributes.position, I = m.geometry.index, N = I ? I.count : P.count, at = i => I ? I.getX(i) : i;
    for (let t = 0; t < N; t += 3) { a.fromBufferAttribute(P, at(t)).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(P, at(t + 1)).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(P, at(t + 2)).applyMatrix4(m.matrixWorld);
      const lo = Math.min(a.y, b.y, c.y), hi = Math.max(a.y, b.y, c.y); if (hi < -4 || lo > tall + .1 || Math.max(a.x, b.x, c.x) < X0 || Math.min(a.x, b.x, c.x) > -X0 || Math.min(a.z, b.z, c.z) > 17.6 || Math.max(a.z, b.z, c.z) < Z0) continue;
      n.crossVectors(b.clone().sub(a), u.copy(c).sub(a)); const len = n.length() || 1, flat = Math.abs(n.y) / len > .55, k = Math.min(400, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / (CELL * .7)));
      for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) { const p = i / k, q = j / k, r = 1 - p - q, x = a.x * p + b.x * q + c.x * r, z = a.z * p + b.z * q + c.z * r, g = cell(x, z); if (g >= 0) see(g, x, a.y * p + b.y * q + c.y * r, z, flat); } } };
  go(S); const mid = g => [X0 + (g % NX + .5) * CELL, Z0 + (Math.floor(g / NX) + .5) * CELL];
  for (const m of all) if (m.name === 'ground') mesh(m, (g, x, y) => { if (y > base[g]) base[g] = y; });
  floor.set(base); for (const m of all) if (m.name !== 'ground') mesh(m, (g, x, y, z, flat) => { if (flat && y > floor[g] && y < (Math.abs(x) < 3.7 && z < 4.6 ? .30 : Math.max(base[g] + .22, out(x, z) < 8.5 ? .05 : -99))) floor[g] = y; });
  // out in the garden only what is as wide as two feet carries somebody: low leaves counted as floor, a step too high, and whoever came in among them stood fast (Koda's garden, 29 Dec 2026). Up to the knee one walks through them
  const low = new Uint8Array(NX * NZ); { const wide = new Uint8Array(NX * NZ), up = g => floor[g] - base[g] > .22 && base[g] > -50, SQ = []; for (let k = -2; k < 3; k++) for (let i = -2; i < 3; i++) SQ.push(k * NX + i); for (let g = 2 * NX + 2; g < NX * NZ - 2 * NX - 2; g++) if (up(g) && SQ.every(d => Math.abs(floor[g + d] - floor[g]) < .05)) for (const d of SQ) wide[g + d] = 1;
    for (let g = 0; g < NX * NZ; g++) { const [x, z] = mid(g); if (!wide[g] && up(g) && !(Math.abs(x) < 3.7 && z < 4.6)) { if (floor[g] - base[g] < .5) low[g] = 1; floor[g] = base[g]; } } }
  for (const m of all) if (m.name !== 'ground') mesh(m, (g, x, y, z) => { const h = floor[g] < -50 ? 0 : floor[g]; if (y > h + (low[g] ? .5 : Math.abs(x) < 3.7 && z < 4.6 ? .30 : .24) && y < h + tall) { full[g] = 1; if (y - h > top[g]) top[g] = y - h; } });
  { const seen = new Uint8Array(NX * NZ); for (let s = 0; s < NX * NZ; s++) { if (!full[s] || seen[s]) continue; seen[s] = 1; const L = [s]; let hi = 0; for (let h = 0; h < L.length; h++) { hi = Math.max(hi, top[L[h]]); for (const d of [1, -1, NX, -NX, NX + 1, NX - 1, 1 - NX, -1 - NX]) { const g = L[h] + d; if (g >= 0 && g < NX * NZ && full[g] && !seen[g]) { seen[g] = 1; L.push(g); } } } if (hi < .6 && L.length < 12) for (const g of L) full[g] = 0; } }      // a flower stops nobody
  const R = Math.ceil(WIDE / CELL), ring = []; for (let k = -R; k <= R; k++) for (let i = -R; i <= R; i++) if (Math.hypot(i, k) * CELL <= WIDE) ring.push([i, k]);
  if (ramp) for (let g = 0; g < NX * NZ; g++) { const [x, z] = mid(g); if (z < ramp[2] || z > ramp[3]) continue; if (Math.abs(x) < 1.1) full[g] = 0; if (x > ramp[0] && x < ramp[1]) floor[g] = ramp[4] + (ramp[5] - ramp[4]) * clamp((z - 4.2) / (ramp[3] - 4.2), 0, 1); }
  for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) { const g = k * NX + i, x = X0 + (i + .5) * CELL, z = Z0 + (k + .5) * CELL; if (!within(x, z)) shut[g] = 1; else if (floor[g] < -50) { if (Math.abs(x) < 3.3 && z < 3.8) floor[g] = 0; else shut[g] = 1; } else if (o.wet && floor[g] - base[g] < .03 && base[g] + fall(out(x, z)) < WET + .02) shut[g] = 1;
    if (full[g]) for (const [p, q] of ring) { const x = i + p, z = k + q; if (x >= 0 && z >= 0 && x < NX && z < NZ) shut[z * NX + x] = 1; } }
  if (ramp) for (let g = 0; g < NX * NZ; g++) { const [x, z] = mid(g); if (z > 4.2 && z < ramp[3] && (x > ramp[1] && x < ramp[1] + .4 || x < ramp[0] && x > ramp[0] - .4)) shut[g] = 1; }      // on or off it at its ends, not through its poles
  // out there nobody squeezes into a gap of a single cell either: one gets in by chance and finds only the same way back
  { const wide = new Uint8Array(NX * NZ); for (let g = 0; g < NX * NZ - NX - 1; g++) { const L = [g, g + 1, g + NX + 1, g + NX]; if (L.every((n, i) => !shut[n] && Math.abs(floor[n] - floor[L[(i + 1) % 4]]) <= STEP)) for (const n of L) wide[n] = 1; }
    for (let g = 0; g < NX * NZ; g++) { const [x, z] = mid(g); if (!wide[g] && !(Math.abs(x) < 3.7 && z < 4.6)) shut[g] = 1; } }
  // only the one large piece that hangs together: nobody begins in a pocket between two things, or on a ledge below the deck
  const part = new Int32Array(NX * NZ); let best = 0, most = 0, n_ = 0; for (let s = 0; s < NX * NZ; s++) { if (shut[s] || part[s]) continue; part[s] = ++n_; const L = [s];
    for (let h = 0; h < L.length; h++) for (const d of [1, -1, NX, -NX]) { const g = L[h] + d; if (g >= 0 && g < NX * NZ && !part[g] && !shut[g] && Math.abs(floor[g] - floor[L[h]]) <= STEP) { part[g] = n_; L.push(g); } } if (L.length > most) { most = L.length; best = n_; } }
  for (let g = 0; g < NX * NZ; g++) if (part[g] !== best) shut[g] = 1;
  return { full, shut, floor, steep: (x, z) => !!ramp && x > ramp[0] - .1 && x < ramp[1] + .1 && z > 4.1 && z < ramp[3], clear: (x, z) => { const g = cell(x, z); return g >= 0 && !shut[g]; }, y: (x, z) => { const g = cell(x, z); return g < 0 || floor[g] < -50 ? 0 : floor[g]; } };
}
/* from how far a stick is pushed (0 to 1) to metres a second: hardly anything near the middle, a stroll half way, a run at the rim, and nowhere a jump */
export const pace = u => { const x = clamp((u - .10) / .90, 0, 1); return RUN * x * (.30 + .70 * x * x * (1.8 - .8 * x)); };
const GHOST = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), AWAY = new THREE.MeshBasicMaterial({ visible: false });
const turnTo = (a, b) => { const d = b - a; return d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI; }, soft = x => x * x * (3 - 2 * x);
/* where a bone is when nobody does anything: as the model has it, never as it happens to be drawn just now. Whoever got off a vehicle was still on the way down when the feet were given back to them; that place was
   taken for their own, and whoever got on and off in quick turns was drawn farther out of themselves every time, Roo, Wally and Kiki by more than a metre (found on 2 Jan 2027, by a seat that was a hand's breadth out) */
const still = (b, B) => b === B.root ? NOT : b.userData.rest || b.position, NOT = new THREE.Vector3();
/* The body walks for itself. Each foot stands on a spot of the ground and stays there; when it is left too far behind, or the body has turned
   away from it, it is lifted, carried on and set down ahead. Legs reach for their feet, hips sink a little as they stride, and arms, chest and
   a spring do the rest. So nothing slides, whatever way and however fast somebody goes, and a turn on the spot is a shuffle */
export function stride(w, calm, landed) {
  if (/^(roo|wally|kiki)$/.test(w.id)) return bounds(w, calm, landed);
  const HOPS = false, BIRD = { koki: 1, sunny: 1, kiki: 1, maggie: 1 }[w.id] === 1; let sp = 0; const B = w.bones, q = new THREE.Vector3(), rest = {}, L = ['L', 'R'].filter(k => B['leg' + k]), F = {}; let ph = 0, was = null, ts = 0, tv = 0, os = 0, ov = 0, twist = 0, lean = 0, bank = 0, sway = 0, go = 0, low = 0, hop = 0; const px = 0;
  const hip = k => rest[k] || (rest[k] = (() => { const p = new THREE.Vector3(); let b = B['leg' + k]; while (b && b !== w.root) { p.add(still(b, B)); b = b.parent; } const s = w.root.scale.y; return { x: p.x * s, z: p.z * s, y: Math.max(.12, p.y * s), at: still(B['leg' + k], B).clone() }; })());
  const under = (k, x, z, yaw) => { const h = hip(k), c = Math.cos(yaw), s = Math.sin(yaw); return [x + h.x * c + h.z * s, z - h.x * s + h.z * c]; };
  const G = {
    feet: F, get speed() { return go; }, /* set down somewhere else, after a jump: the feet begin anew where the body is */ here() { was = null; }, get turned() { return twist; },
    /* x, z, yaw: where the body is and which way it faces; vx, vz how it moves; look: how far the head has turned from the body */
    step(dt, x, z, yaw, vx, vz, look) {
      if (!was) { was = yaw; for (const k of L) { const [a, b] = under(k, x, z, yaw); F[k] = { x: a, z: b, q: yaw, t: 1 }; } }
      const v = Math.hypot(vx, vz), om = clamp(turnTo(was, yaw) / Math.max(dt, .004), -7, 7); was = yaw; go += (v - go) * (1 - Math.exp(-dt * (v > go ? 24 : 10)));
      sp += (clamp((go - 3.1) / 1.1, 0, 1) - sp) * (1 - Math.exp(-dt * 7)); const leg = L.length ? hip(L[0]).y : .3, run = clamp((go - 1.6) / 1.1, 0, 1), stand = .58 - .20 * run, reach = Math.min(leg * .62, .07 + go * .11);      // how much of a stride a foot stands, how far ahead it is set down
      const beat0 = go > .10 && L.length ? clamp(go * stand / (2 * reach), .9, 3.6) : 0, beat = beat0 ? beat0 + ((HOPS ? 2.05 : BIRD ? 4.1 : 2.9) * (1 + clamp((go - 4.6) * .075, 0, .26)) - beat0) * sp : 0, before = ph; if (beat) ph = (ph + dt * beat) % 1;
      const T = beat ? (1 - stand) / beat : .24;
      L.forEach((k, i) => { const f = F[k], o = F[L[1 - i]], [hx, hz] = under(k, x, z, yaw), dx = hx - f.x, dz = hz - f.z;
        if (f.t >= 1) { const p = i * .5, passed = beat && ((ph - p + 1) % 1 < (before - p + 1) % 1), off = Math.hypot(dx, dz), askew = Math.abs(turnTo(f.q, yaw));
          if (passed || off > leg * .95 || beat && off > leg * .72 && (!o || o.t > .7) && dx * vx + dz * vz > 0 || (!o || o.t >= 1) && !beat && (off > .055 || askew > .30)) { f.t = 0; f.fx = f.x; f.fz = f.z; f.fq = f.q; f.T = beat ? T : .22; f.k = beat ? 1 : clamp(.45 + askew * .8 + off * 3, .5, 1); } }
        if (f.t < 1) { f.t = Math.min(1, f.t + dt / f.T); const left = (1 - f.t) * f.T, e = soft(f.t), lead = beat ? stand / beat * .5 : 0, tx = hx + vx * (left + lead), tz = hz + vz * (left + lead), tq = yaw + om * (left + .06); f.x = f.fx + (tx - f.fx) * e; f.z = f.fz + (tz - f.fz) * e; f.q = f.fq + turnTo(f.fq, tq) * e; if (f.t >= 1 && landed) landed(go, f); }
        f.up = f.t < 1 ? Math.sin(Math.PI * f.t) * (.045 + .05 * Math.min(1, go / 2)) * (f.k || 1) : 0; });
      // Finn has no feet: small hops on his tail carry him, and turn him too
      if (!L.length) { const rate = go > .10 ? 1.5 + go * .55 : Math.abs(om) > .5 ? 1.9 : ph > 0 ? 1.9 : 0, q = ph + dt * rate; if (q >= 1) { ph = go > .10 || Math.abs(om) > .5 ? q % 1 : 0; if (landed) landed(Math.max(go, .2)); } else ph = q; hop = Math.sin(Math.PI * ph) * (.03 + .022 * go); }
      // the arms hang on a spring: they stay behind a turn and swing on after it
      const pull = -clamp(om, -4, 4) * .22, lifted = (F.L && F.L.t < 1 ? Math.sin(Math.PI * F.L.t) : 0) - (F.R && F.R.t < 1 ? Math.sin(Math.PI * F.R.t) : 0); sway += (lifted * (.075 - .04 * Math.min(1, go / 1.4)) - sway) * (1 - Math.exp(-dt * 14)); tv += ((pull - ts) * 90 - tv * 11) * dt; ts += tv * dt; const wide = Math.min(.32, Math.abs(om) * .085); ov += ((wide - os) * 80 - ov * 13) * dt; os += ov * dt;
      twist += (clamp(look * .34, -.30, .30) - twist) * (1 - Math.exp(-dt * 8)); lean += (.03 * Math.min(1, go) + .09 * run + (HOPS ? .16 : BIRD ? .10 : .13) * sp - lean) * (1 - Math.exp(-dt * 5)); bank += (clamp(om * go * .018, -.07 - .06 * sp, .07 + .06 * sp) - bank) * (1 - Math.exp(-dt * 5)); },
    /* on top of the pose (characters3d.js calls it, once a frame, after everything else is set) */
    wear(x, z, yaw) { const R = w.root, s = R.scale.y, c = Math.cos(yaw), n = Math.sin(yaw), W = {}; if (!was) return; let far = 0, fly = 1; const h_ = L.length ? hip(L[0]).y : .3;
      for (const k of L) { const f = F[k], [hx, hz] = under(k, x, z, yaw), dx = f.x - hx, dz = f.z - hz, side = (dx * c - dz * n) * (1 - sp), i = L.indexOf(k), w_ = 2 * Math.PI * (ph + (HOPS ? i * .04 : i * .5)), ahead = (dx * n + dz * c) * (1 - sp) + sp * h_ * (HOPS ? .55 * Math.cos(w_) - .10 : (BIRD ? .62 : .95) * Math.cos(w_)); W[k] = { side, ahead, up: sp * h_ * (HOPS ? .10 : .34) * Math.max(0, -Math.sin(w_)) }; if (sp > .5) fly = 0; else if (f.t >= 1) { far = Math.max(far, Math.hypot(side, ahead)); fly = 0; } }
      const leg = L.length ? hip(L[0]).y : .3, sink = leg - Math.sqrt(Math.max(.2 * leg * leg, leg * leg - Math.min(far, leg * .8) ** 2)); low += (sink - low) * .5; const k0 = calm ? .5 : 1, bob = fly && L.length ? .028 * k0 : 0;
      /* sprinting: Roo and Wally leap off both feet, the birds patter and rock, the others spring from foot to foot */ const leap = sp && L.length ? sp * k0 * (HOPS ? .26 * Math.max(0, Math.sin(2 * Math.PI * ((ph + .12) % 1))) : (BIRD ? .025 : .055) * Math.abs(Math.sin(2 * Math.PI * ph + .6))) : 0; if (sp && BIRD) B.root.rotation.z += sp * k0 * .10 * Math.sin(2 * Math.PI * ph);
      B.root.position.y += (bob - low * (1 - .6 * sp) + hop * k0 + leap) / s; B.root.rotation.x += lean * k0; B.root.rotation.z -= (bank + sway) * k0; B.root.position.x = px - sway * .55 * k0 / s;  // the weight goes over the foot that stands, from its own place each time, or a walker drifts off their feet
      if (B.chest) B.chest.rotation.y += twist; if (B.head) B.head.rotation.y -= twist;
      for (const k of L) { const l = B['leg' + k], f = F[k], h = hip(k), g = W[k], foot = B['foot' + k], reach = Math.max(.1, h.y - low), a = Math.atan2(g.ahead, reach), b = Math.atan2(g.side, reach); l.position.copy(h.at); l.position.y += (f.up * (1 - sp) + g.up) / s; l.rotation.set(-a, clamp(turnTo(yaw, f.q), -.6, .6), b, 'YXZ'); if (foot) { foot.rotation.x = a * .85 - (f.t < 1 ? .30 * Math.sin(Math.PI * f.t) * Math.min(1, go) : 0); foot.rotation.z = -b * .8; } }
      const run = clamp((go - 1.6) / 1.1, 0, 1), swing = Math.min(1, go / 1.1) * (.95 + .35 * run) * k0;
      for (const k of ['L', 'R']) { const m = B['arm' + k], e = B['fore' + k], g = k === 'L' ? 1 : -1, o = W[k] ? Math.atan2(W[k].ahead, hip(k).y) : -.34 * Math.cos(Math.PI * ph) * g * Math.sign(hop); if (!m) continue; const r = o * swing - (ts + sway * 2.6 * (1 - Math.min(1, go))) * g * k0;      // the arm goes back as its own leg goes ahead
        _a.setFromEuler(_e.set(r, 0, os * g * k0)); _b.copy(m.quaternion); m.quaternion.premultiply(_a);
        if (e && run > .01) { _c.setFromAxisAngle(_x, -.85 * run); e.quaternion.copy(_b.multiply(e.quaternion).premultiply(_c)).premultiply(_b.copy(m.quaternion).premultiply(_a.invert()).invert()); } } },
    /* the feet don't carry just now (in the air, in water): legs back in their places */ loose() { for (const k of L) if (rest[k]) B['leg' + k].position.lerp(rest[k].at, .4); },
    off() { B.root.position.x = px; for (const k of L) { const l = B['leg' + k]; if (rest[k]) l.position.copy(rest[k].at); l.rotation.order = 'XYZ'; const f = B['foot' + k]; if (f) f.rotation.z = 0; } if (B.head) B.head.rotation.z = 0; }
  };
  return G;
}
/* Kangaroos and wallabies don't walk (the owner, 30 Dec 2026: "standard kangaroos and wallabies cannot walk one hind foot after the other, as their back legs are built to move
   together as a pair"). Both hind feet stand and leave the ground as one: small soft hops when slow, long bounds when fast. The beat hardly changes with the speed, the bounds get longer, and the
   feet stand for a smaller part of each. The body tips forward from the hip, the tail swings against the legs, the short arms are held at the chest, the ears follow. Creeping along and turning on the
   spot they go on five: front paws and tail carry while both hind legs swing through. Where the body is and how fast it goes is nobody's business here: the same as for everybody else, and so is
   what the camera looks at (p.y never hops). The same things are answered as by stride */
function bounds(w, calm, landed) {
  /* a kookaburra has short legs and hops too, never on hands and tail (San Francisco Zoo: "When on the ground they hop instead of walk"); cockatoos and magpies walk */ const BIRD = w.id === 'kiki', ROO = w.id === 'roo', TOE = .17, B = w.bones, L = ['L', 'R'], F = { L: { t: 1, up: 0 }, R: { t: 1, up: 0 } }, C = { x: 0, z: 0, q: 0 }, rest = {}, px = 0, pz = 0, k0 = calm ? .45 : 1, mix = (a, b, t) => a + (b - a) * t;
  const hip = k => rest[k] || (rest[k] = (() => { const p = new THREE.Vector3(); let b = B['leg' + k]; while (b && b !== w.root) { p.add(still(b, B)); b = b.parent; } const s = w.root.scale.y; let low_ = 0; if (B['foot' + k]) for (let b = B['foot' + k]; b && b !== B['leg' + k]; b = b.parent) low_ -= b.position.y; return { x: p.x * s, z: p.z * s, y: Math.max(.12, p.y * s), /* from the hip to the ankle */ to: Math.max(.10, low_ * s), at: still(B['leg' + k], B).clone() }; })());
  let was = null, ph = 0, on = false, air = false, go = 0, slow = 0, five = 0, r0 = [0, 0], y_ = 0, dip = 0, tuck = 0, lean = 0, rock = 0, bank = 0, twist = 0, tip = 0, tv = 0, ear = 0, ev = 0, last = 0, arms = 0, free = 1, D = .45, u_ = 0, small = 0, ts = 0, tw = 0, ot = 0, hy = null, hv = 0, since = 0;
  const beat = v => (BIRD ? 3.0 : ROO ? 2.05 : 2.5) * (v < 1.2 ? mix(1.12, 1, v / 1.2) : 1 + clamp((v - 3) * .045, 0, .16)), high = v => (BIRD ? .62 : ROO ? 1 : .84) * (v < 1.5 ? mix(.03, .08, v / 1.5) : v < 3.4 ? mix(.08, .13, (v - 1.5) / 1.9) : mix(.13, .21, clamp((v - 3.4) / 2.6, 0, 1)));
  const G = {
    feet: F, /* with something on that would swing along, a glider over the head, they go flatter: 0 to 1 */ soft: 1, get speed() { return go; }, here() { was = null; }, get turned() { return twist; }, get hop() { return { air, y: y_, five, ph }; },
    step(dt, x, z, yaw, vx, vz, look) {
      since += dt; const h = hip('L'), s = Math.sin(yaw), c = Math.cos(yaw), hx = x + s * h.z, hz = z + c * h.z; if (was === null) { was = yaw; C.x = hx; C.z = hz; C.q = yaw; ph = 0; on = air = false; y_ = tuck = dip = 0; }
      const v = Math.hypot(vx, vz), om = clamp(turnTo(was, yaw) / Math.max(dt, .004), -7, 7); was = yaw; go += (v - go) * (1 - Math.exp(-dt * (v > go ? 24 : 10))); ot += (Math.abs(om) - ot) * (1 - Math.exp(-dt * 8));
      const crawl = !BIRD && free > .6 /* not with a lantern in the hand */ && (go > .10 && go < .80 && v < 1 || go <= .10 && ot > .7); slow = crawl ? Math.min(1, slow + dt * 3) : Math.max(0, slow - dt * 6); five += ((slow > .5 ? 1 : 0) - five) * (1 - Math.exp(-dt * (slow > .5 ? 7 : 11)));
      const moving = go > .10, off = Math.hypot(C.x - hx, C.z - hz), askew = Math.abs(turnTo(C.q, yaw)); if (!on && (moving || off > .07 || askew > .34)) { on = true; ph = moving ? D * .55 : D * .4; small = moving ? 1 : clamp(.4 + askew * .5 + off * 2, .4, 1); }
      const f = beat(go) * (1 - .38 * five), H_ = (moving ? high(go) : .05 * small) * (1 - .78 * five) * k0 * G.soft; D = five > .5 ? .5 : go < 1 ? .46 : mix(.46, .24, clamp((go - 1) / 5, 0, 1));
      if (on) { ph += dt * f;
        if (!air && (ph >= D || off > h.y * .80 && (C.x - hx) * vx + (C.z - hz) * vz < 0)) { air = true; ph = Math.max(ph, D); r0 = [C.x - hx, C.z - hz]; }
        if (ph >= 1) { ph -= 1; air = false; const q = moving ? D / f * .5 : 0; C.x = hx + vx * q; C.z = hz + vz * q; C.q = yaw; if (landed) landed(Math.max(go, .15)); if (!moving) { on = false; ph = 0; } } }
      if (air) { const u = u_ = clamp((ph - D) / (1 - D), 0, 1), e = soft(clamp((u - .10) / .90, 0, 1)), q = moving ? D / f * .5 : 0; C.x = hx + r0[0] * (1 - e) + vx * q * e; C.z = hz + r0[1] * (1 - e) + vz * q * e; C.q += turnTo(C.q, yaw) * (1 - Math.exp(-dt * 14)); y_ = 4 * u * (1 - u) * H_; tuck = Math.sin(Math.PI * u) * h.y * (.10 + .24 * clamp(go / 4, 0, 1)) * (five > .5 ? .5 : 1); dip = 0; }
      else { const u = on ? clamp(ph / D, 0, 1) : 0; y_ = 0; tuck = 0; dip = on ? Math.sin(Math.PI * u) * h.y * (.07 + .13 * clamp(go / 4, 0, 1)) * (1 - five) * k0 : dip * Math.exp(-dt * 12); }
      /* both feet are one: each stands beside the same spot, whichever way the body has turned meanwhile */
      for (const k of L) { const w_ = hip(k).x, a = F[k]; a.x = C.x + w_ * c; a.z = C.z - w_ * s; a.q = C.q; a.t = air ? u_ : 1; a.up = air ? y_ + tuck : 0; }
      const run = clamp((go - .6) / 4.6, 0, 1); lean += ((moving ? .10 + (BIRD ? .17 : .46) * run * G.soft * (.4 + .6 * free) : 0) * (1 - five) + .92 * five * (w.acc && w.acc.length ? .70 : 1) /* with a load on, not quite so low */ - lean) * (1 - Math.exp(-dt * 7)); const ahead = ((C.x - hx) * s + (C.z - hz) * c) / h.y; rock += (ahead * .13 * (1 - five) - rock) * (1 - Math.exp(-dt * 22));
      /* the tail against the legs, a little behind them */ const want = clamp(ahead, -.8, .8) * (.70 * (1 - five) + .16 * five); tv += ((want - tip) * 260 - tv * 20) * Math.min(dt, .03); tip += tv * Math.min(dt, .03);
      const vy = (y_ - dip - last) / Math.max(dt, .004); last = y_ - dip; ev += ((clamp(-vy * .16, -.30, .22) - .16 * run - ear) * 150 - ev * 15) * Math.min(dt, .03); ear += ev * Math.min(dt, .03); arms += ((moving || five > .1 ? 1 : 0) - arms) * (1 - Math.exp(-dt * 8));
      tw += ((-clamp(om, -4, 4) * .16 - ts) * 90 - tw * 11) * Math.min(dt, .03); ts += tw * Math.min(dt, .03); twist += (clamp(look * .34, -.30, .30) - twist) * (1 - Math.exp(-dt * 8)); bank += (clamp(om * go * .02, -.14, .14) - bank) * (1 - Math.exp(-dt * 5)); },
    wear(x, z, yaw) { if (was === null) return; const R = w.root, sc = R.scale.y, h = hip('L'), s = Math.sin(yaw), c = Math.cos(yaw), dx = C.x - x - s * h.z, dz = C.z - z - c * h.z, ahead = dx * s + dz * c, side = dx * c - dz * s, leg = h.y, to = h.to, far = Math.min(Math.hypot(ahead, side), to * .93), sink = to - Math.sqrt(to * to - far * far); /* the hips come down as the legs reach out, and rise over them */ const raw = y_ - dip - sink, d_ = Math.min(.05, since); since = 0; if (hy === null || Math.abs(raw - hy) > .6) { hy = raw; hv = 0; } for (let i = 0; i < 4; i++) { hv += ((raw - hy) * 1500 - hv * 66) * d_ / 4; hy += hv * d_ / 4; } const give = hy - raw; /* and they do it softly: the knees take what is left over, the feet stay where they are */
      const tilt = (lean + rock) * k0, drop = five * leg * .34, q = B.root; q.rotation.x += tilt; q.rotation.z -= bank * k0; q.position.x = px; /* round the hip, so the feet stay where they stand */ q.position.y += (hy - drop + leg - leg * Math.cos(tilt)) / sc; q.position.z = pz - leg * Math.sin(tilt) / sc;
      if (B.chest) { B.chest.rotation.y += twist; B.chest.rotation.x += .10 * five; } if (B.head) { B.head.rotation.y -= twist; B.head.rotation.x -= w.acc && w.acc.length ? tilt * .66 : tilt * .82 + .10 * five; /* the head stays level; with something on their back not quite, or the ears lie in it */ }
      for (const k of L) { const l = B['leg' + k], foot = B['foot' + k], reach = to - sink, a = Math.atan2(ahead, reach), b = Math.atan2(side, reach), push = air ? Math.max(0, 1 - u_ * 3.2) : clamp((ph / D - .55) / .45, 0, 1) * (on ? 1 : 0), run = clamp(go / 3, 0, 1), heel = .85 * push * run * (1 - five); l.position.copy(hip(k).at); l.position.y += (dip + drop + tuck - give + /* up on the toes before they leave the ground */ TOE * Math.sin(heel) + hip(k).x * Math.sin(bank * k0)) / sc; l.rotation.set(-a - tilt, clamp(turnTo(yaw, C.q), -.5, .5), b, 'YXZ'); if (foot) { foot.rotation.x = a * (air ? .85 : 1) + heel - (air ? .34 * Math.sin(Math.PI * clamp((u_ - .35) / .65, 0, 1)) * run : 0); foot.rotation.z = -b * .8 + bank * k0; } }
      if (B.tail1) { B.tail1.rotation.x += (tip * (BIRD ? .6 : 1) - tilt * .62) * k0 - .30 * five; B.tail1.rotation.y += ts * (BIRD ? .25 : .8); } if (B.tail2) { B.tail2.rotation.x += (tip * (BIRD ? .4 : .75) + .10 * arms) * k0 + .30 * five; B.tail2.rotation.y += ts * 1.1; }
      for (const k of L) if (B['ear' + k]) B['ear' + k].rotation.x += ear * k0;
      /* hands that hold a lantern or wave stay at it */ free += ((w.poseName === 'stand' && !w.under ? 1 : 0) - free) * .12; const step = five * clamp(ahead / leg, -.6, .6); for (const k of L) { const m = B['arm' + k], e = B['fore' + k], g = k === 'L' ? 1 : -1; if (!m) continue; const held = BIRD ? 0 : arms * free, r = held * (1 - five) * (-.42 - tip * .22) + five * free * (-.62 + step * .8) - ts * g * .6; _a.setFromEuler(_e.set(r, 0, 0)); _b.copy(m.quaternion); m.quaternion.premultiply(_a);
        if (e) { _c.setFromAxisAngle(_x, -(1.15 + tip * .2) * held * (1 - five) - .1 * five * free); e.quaternion.copy(_b.multiply(e.quaternion).premultiply(_c)).premultiply(_b.copy(m.quaternion).premultiply(_a.invert()).invert()); } } },
    /* the feet don't carry just now (in the air, in water): legs back in their places */ loose() { for (const k of L) if (rest[k]) B['leg' + k].position.lerp(rest[k].at, .4); },
    off() { B.root.position.x = px; B.root.position.z = pz; for (const k of L) { const l = B['leg' + k]; if (rest[k]) l.position.copy(rest[k].at); l.rotation.order = 'XYZ'; const f = B['foot' + k]; if (f) f.rotation.z = 0; } if (B.head) B.head.rotation.z = 0; }
  };
  return G;
}
const _a = new THREE.Quaternion(), _b = new THREE.Quaternion(), _c = new THREE.Quaternion(), _e = new THREE.Euler(), _x = new THREE.Vector3(1, 0, 0);
/* the ways over a floor that was measured (survey): the nearest free spot, whether a straight step passes, and the shortest way round what stands
   there, as straight as it can be. For whoever walks through their own eyes, and for friends in one place (together3d.js) */
export const ways = M => {
  const near = (tx, tz) => { if (M.clear(tx, tz)) return [tx, tz]; for (let r = CELL; r < 4; r += CELL) for (let i = 0, n = Math.ceil(r * 40); i < n; i++) { const a = i / n * Math.PI * 2, p = tx + Math.cos(a) * r, s = tz + Math.sin(a) * r; if (M.clear(p, s)) return [p, s]; } return null; };
  const taken = (R, p, s) => { for (const c of R) if (Math.hypot(p - c[0], s - c[1]) < c[2]) return true; return false; };      // round: [[x, z, r], …], whoever stands there
  const passes = (x0, z0, x1, z1, round) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (CELL * .12)); let h = M.y(x0, z0); for (let i = 1; i <= n; i++) { const p = x0 + (x1 - x0) * i / n, s = z0 + (z1 - z0) * i / n; if (!M.clear(p, s) || round && taken(round, p, s)) return false; const g = M.y(p, s); if (Math.abs(g - h) > STEP) return false; h = g; } return true; };
  const route = (x, z, tx, tz, round) => { const from = cell(x, z), dist = new Float32Array(NX * NZ).fill(1e9), back = new Int32Array(NX * NZ).fill(-1), L = [from]; dist[from] = 0; let best = from, far = 1e9;
    for (let h = 0; h < L.length; h++) { const g = L[h], i = g % NX, k = (g - i) / NX, d = Math.hypot(X0 + (i + .5) * CELL - tx, Z0 + (k + .5) * CELL - tz); if (d < far) { far = d; best = g; }
      for (const [p, s] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = i + p, b = k + s, n = b * NX + a; if (a < 0 || b < 0 || a >= NX || b >= NZ || M.shut[n] || Math.abs(M.floor[n] - M.floor[g]) > STEP || p && s && (M.shut[k * NX + a] || M.shut[b * NX + i]) || round && taken(round, X0 + (a + .5) * CELL, Z0 + (b + .5) * CELL)) continue; const w = dist[g] + (p && s ? 1.414 : 1); if (w < dist[n] - 1e-4) { dist[n] = w; back[n] = g; L.push(n); } } }
    const P = []; for (let g = best; g >= 0 && g !== from; g = back[g]) P.push([X0 + (g % NX + .5) * CELL, Z0 + (Math.floor(g / NX) + .5) * CELL]); P.reverse(); const out = []; let at = [x, z], i = 0; while (i < P.length) { let j = P.length - 1; while (j > i && !passes(...at, ...P[j], round)) j -= Math.max(1, (j - i) >> 3); at = P[j]; out.push(at); i = j + 1; } return out; };
  return { near, passes, route };
};
/* the middle of the face as each of them stands (measured), Lumi a little lower and Roo a little higher: a small one and a tall one see another room */
export const EYES = { finn: 1.43, wommy: 1.41, lumi: 1.12, sunny: 1.10, koda: 1.41, paddy: 1.50, kiki: 1.40, maggie: 1.60, roo: 1.70, wally: 1.17 };
export function walker(H) {
  let tilt = 0, M = null, on = false, mix = 0, yaw = 0, pitch = 0, yawTo = 0, pitchTo = 0, x = 0, z = 0, y = 0, tall = 1.3, vx = 0, vz = 0, side = 0, ahead = 0, veer = 0, way = null, gone = 0, hid = [], stood = null, face = 0, body = null, fast = false, hurry = 0, eye = null; const e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3();
  let pic = null, sun = null; const WIDTH = 1.75, outside = () => z > 3.2 || M.y(x, z) < -.12;
  const near = (a, b) => ways(M).near(a, b), passes = (...p) => ways(M).passes(...p), route = (a, b) => ways(M).route(x, z, a, b);
  const F = {
    get mix() { return mix; }, get inside() { return on; }, get body() { return body; }, get face() { return face; }, get speed() { return Math.hypot(vx, vz); }, get at() { return { x, z, y, yaw, pitch, tall, walking: !!way || Math.hypot(vx, vz) > .02, face, gone }; }, get map() { return M; },
    on(yes) { if (on === !!yes) return; on = !!yes; side = ahead = veer = vx = vz = 0; tilt = 0; fast = false; way = null; if (!on) { back(); mix = 0; seen(); OWN.oOn.value = 0; return; }
      const w = H.who(), root = w.root; stood = root.parent && root.parent.isScene ? { p: root.position.clone(), q: root.rotation.y } : null; w.root.updateMatrixWorld(true); v.setFromMatrixPosition(root.matrixWorld);
      tall = EYES[w.id] || 1.4; w.root.updateMatrixWorld(true); M = survey(H.S, H.out(), Math.max(1.05, tall + .12), H.land()); const s = near(stood ? v.x : -1.5, stood ? v.z : 1.2) || [0, 3]; [x, z] = s; y = M.y(x, z);
      // first of all they look into their own room
      yaw = yawTo = Math.atan2(x - .2, z + 1.6); pitch = pitchTo = -.05; mix = 1; face = yaw + Math.PI; body = stride(w, H.calm, v => { gone++; if (H.stepped) H.stepped(outside(), v); }); hide(); follow(); },
    /* something new came into the room, or they changed clothes: measured again, and on they go from the same spot */
    again() { if (!on) return; const w = H.who(), root = w.root; stood = root.parent && root.parent.isScene ? { p: root.position.clone(), q: root.rotation.y } : null; hide(); M = survey(H.S, H.out(), Math.max(1.05, tall + .12), H.land()); const s = near(x, z); if (s) [x, z] = s; way = null; y = M.y(x, z); body.off(); body = stride(w, H.calm, v => { gone++; if (H.stepped) H.stepped(outside(), v); }); follow(); },
    /* side and ahead: -1 to 1, how far a stick is pushed or a key held; run: held down for it on a keyboard */
    push(a, b, run = false) { side = clamp(a, -1, 1); ahead = clamp(b, -1, 1); fast = run; if (side || ahead) way = null; },
    /* a stick or keys that turn the view: right is right and up is up, slow near the middle */
    swing(a, b) { const l = Math.hypot(a, b), k = l > .08 ? Math.min(1, (l - .08) / .92) ** 1.7 / l : 0; veer = a * k; tilt = b * k; if (way && l > .08) way.free = true; },
    look(dx, dy) { yawTo += dx; pitchTo = clamp(pitchTo + dy, -1.25, .95); if (way) way.free = true; },
    /* where the head turns to: a point far out along the view, never the eye itself, which is inside the head (it twitched) */
    view() { return on ? (eye = eye || new THREE.Vector3()).set(x - Math.sin(yaw) * Math.cos(pitch) * 6, y + 1.4 + Math.sin(pitch) * 6, z - Math.cos(yaw) * Math.cos(pitch) * 6) : null; },
    to(ray) { if (!on) return false; const o = ray.ray.origin, d = ray.ray.direction; let p = null; for (let t = .2; t < 26; t += .04) { const a = o.x + d.x * t, b = o.z + d.z * t, h = o.y + d.y * t; if (cell(a, b) < 0) break; if (h <= M.y(a, b) + .02) { p = [a, b]; break; } if (h > .3 && h < tall && M.full[cell(a, b)]) { p = [a, b]; break; } } if (!p) return false; const s = near(...p); if (!s) return false; way = route(...s); if (!way.length) { way = null; return false; } if (H.calm) { [x, z] = way[way.length - 1]; y = M.y(x, z); way = null; } return true; },
    /* a few steps to a spot of the floor, the eyes going along (way-out.js: back inside after a no) */
    go(a, b) { if (!on) return false; const s = near(a, b); if (!s) return false; side = ahead = veer = tilt = 0; if (H.calm) { [x, z] = s; y = M.y(x, z); yaw = yawTo = Math.PI; way = null; return true; } way = route(...s); if (!way.length) { way = null; return false; } return true; },
    step(dt) { if (!on) return; const g = 1 - Math.exp(-dt * 18);
      let tx = 0, tz = 0; const l = Math.hypot(side, ahead);
      if (way) { const [px, pz] = way[0], d = Math.hypot(px - x, pz - z), last = way.length === 1; let far = d; for (let i = 1; i < way.length; i++) far += Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]);
        if (d < .05 || !last && d < .16 && passes(x, z, ...way[1])) { way.shift(); if (!way.length) way = null; } else { const s = Math.min(STROLL + .9 * soft(clamp((far - 2.5) / 3, 0, 1)), .3 + far * 1.9); tx = (px - x) / d * s; tz = (pz - z) / d * s; if (!way.free && d > .25) { yawTo += turnTo(yawTo, Math.atan2(-(px - x), -(pz - z))) * (1 - Math.exp(-dt * 2.2)); pitchTo += (-.05 - pitchTo) * (1 - Math.exp(-dt * 1.5)); } } }
      else if (l > 0) { const s = fast === null ? pace(Math.min(1, l)) : fast ? RUN * .92 : STROLL, a = side / l * s, f = ahead / l * s; tx = Math.cos(yaw) * a - Math.sin(yaw) * f; tz = -Math.sin(yaw) * a - Math.cos(yaw) * f; }
      if (M.steep(x, z)) { const v = Math.hypot(tx, tz), k = v > .55 ? .55 / v : 1; tx *= k; tz *= k; }      // down a ladder nobody runs
      { const d = out(x, z), k = clamp((FAR - .15 - d) / SHY, 0, 1), px = x / (d || 1), pz = (z - 4) / (d || 1), o = tx * px + tz * pz; if (k < 1 && o > 0) { tx -= px * o * (1 - k); tz -= pz * o * (1 - k); } }      // where the walk ends the steps grow short, without a bump
      hurry = Math.hypot(tx, tz) > Math.hypot(vx, vz) ? 5.5 : 9; const k = 1 - Math.exp(-dt * hurry); vx += (tx - vx) * k; vz += (tz - vz) * k;
      yawTo -= veer * dt * 2.7; pitchTo = clamp(pitchTo + tilt * dt * 1.7, -1.25, .95); yaw += (yawTo - yaw) * g; pitch += (pitchTo - pitch) * g;
      const x0 = x, z0 = z, free = (p, s, h) => M.clear(p, s) && Math.abs(M.y(p, s) - h) <= STEP, n = Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / (CELL * .8)));      // however fast, no thin thing is jumped over
      for (let i = 0; i < n; i++) { const h = M.y(x, z), nx = x + vx * dt / n, nz = z + vz * dt / n;
        if (free(nx, nz, h)) { x = nx; z = nz; } else if (free(nx, z, h)) { x = nx; vz *= .6; } else if (free(x, nz, h)) { z = nz; vx *= .6; }      // along a wall, never through it
        else { vx = vz = 0; if (way) { const g = cell(x, z), i = g % NX, q = 1 - Math.exp(-dt * 10); x += (X0 + (i + .5) * CELL - x) * q; z += (Z0 + ((g - i) / NX + .5) * CELL - z) * q; } break; } }
      if (way) { way.t = (way.t || 0) + dt; const d = Math.hypot(way[0][0] - x, way[0][1] - z); if (way.leg !== way.length || d < way.best - .02) { way.leg = way.length; way.best = d; way.slow = 0; } else way.slow += dt;      // caught at a corner: the way is found anew from here
        if (way.t > 40 || way.tries > 3) way = null; else if (way.slow > .4) { const { free, t, tries = 0 } = way, end = way[way.length - 1]; way = Math.hypot(end[0] - x, end[1] - z) > .3 ? route(...end) : []; if (way.length) Object.assign(way, { free, t, tries: tries + 1 }); else way = null; } } y += (M.y(x, z) - y) * (1 - Math.exp(-dt * 10));
      // the head goes first; the body comes after it with small steps, and turns part of the way towards where it walks
      const rx = (x - x0) / Math.max(dt, .001), rz = (z - z0) / Math.max(dt, .001), v = Math.hypot(rx, rz), look = yaw + Math.PI; let aim = look;
      if (v > .25) { let m = turnTo(look, Math.atan2(rx, rz)); if (Math.abs(m) > 1.9) m -= Math.sign(m) * Math.PI; aim = look + clamp(m * .55, -.75, .75); F.turns = 1; } else { const d = Math.abs(turnTo(face, look)); if (d > .50) F.turns = 1; else if (d < .07) F.turns = 0; }
      if (F.turns) face += turnTo(face, aim) * (1 - Math.exp(-dt * (v > .25 ? 9 : 6.5))); const d = turnTo(face, look); if (Math.abs(d) > 1.05) face = look - Math.sign(d) * 1.05;      // no neck goes further
      body.step(dt, x, z, face, rx, rz, turnTo(face, look)); follow(); },
    /* their own shadow: what the sun sees of them, a few metres round, made anew for each picture */
    print(R) { if (!on) return; const root = H.who().root; if (!hid.length) hide(); if (!pic) { const n = R.capabilities.maxTextureSize >= 2048 ? 640 : 512; pic = new THREE.WebGLRenderTarget(n, n, { depthTexture: new THREE.DepthTexture(n, n), generateMipmaps: false }); sun = new THREE.OrthographicCamera(-WIDTH, WIDTH, WIDTH, -WIDTH, .1, 12); OWN.oMap.value = pic.depthTexture; OWN.oFine.value = n; }
      const s = OWN.oSun.value.copy(H.sun).normalize(); sun.position.set(x, y + .85, z).addScaledVector(s, 6); sun.lookAt(x, y + .85, z); sun.updateMatrixWorld(); sun.updateProjectionMatrix(); OWN.oAt.value.set(x, y, z);
      OWN.oM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(sun.projectionMatrix).multiply(sun.matrixWorldInverse);
      const auto = R.shadowMap.autoUpdate; GHOST.depthWrite = true; R.shadowMap.autoUpdate = false; R.setRenderTarget(pic); R.clear(); R.render(root, sun); R.setRenderTarget(null); R.shadowMap.autoUpdate = auto; GHOST.depthWrite = false; OWN.oOn.value = 1; },
    /* for the checks: the body drawn as others would see it */
    show() { seen(); if (on) H.who().step = () => body.wear(x, z, face); },
    /* the room's own camera has been set: now it goes into the head. An upright phone sees less to the sides, a wide window no more than is calm */
    apply() { if (!on) return; const C = H.C; C.position.set(x, y + tall, z); C.quaternion.setFromEuler(e.set(pitch, yaw, 0)); C.fov = C.aspect > 1 ? clamp(2 * Math.atan(Math.tan(.66) / C.aspect) * 57.3, 46, 62) : 58; C.near = .06; C.updateProjectionMatrix(); }
  };
  /* one's own body isn't drawn, but its shadow walks along. Each mesh of the body gets another material for that time; the materials themselves
     stay as they are, because others wear them too: the whole glider vanished with its pilot's jacket (the owner, 27 Dec 2026: "intermittent hang glider missing") */
  const hide = () => { seen(); H.who().root.traverse(o => { if (o.isMesh) { const m = [].concat(o.material)[0]; hid.push([o, o.material, o.castShadow]); o.material = m.transparent || /-coat$/.test(o.name) ? AWAY : GHOST; o.castShadow = false; } }); H.who().step = () => body.wear(x, z, face); };
  const seen = () => { for (const [o, m, c] of hid) { if (o.material === GHOST || o.material === AWAY) o.material = m; o.castShadow = c; } hid = []; };
  const follow = () => { const r = H.who().root; r.position.set(x, y, z); r.rotation.y = face; };
  const back = () => { const w = H.who(); if (body) body.off(); w.step = null; body = null; if (stood) { w.root.position.copy(stood.p); w.root.rotation.y = stood.q; } };
  return F;
}
