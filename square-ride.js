/* square-ride.js — v2.731.0 · everybody's vehicles in the village: it joins riding (ride.js) to the place, the little planet and the line
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "allow people to use their vehicles anywhere"; "Try to do them all, overnight."
     const J = await rides(V, { box, lang, light, calm, clock, friend(id), name(id), line(text), stands(text), act(what, id), say(words, ms), warn(words, icon), typing, near, big, jumps, changed(on) })
       V          the village of square-walk.js, with me already in it          line     goes over the wire where a walk's line goes (w)      stands   my empty vehicle (v)
     J.told(id, line) → true: that was a ride      J.stands(id, line)     J.act(id, what, x)     J.gone(id)     J.seat("s12")  what the others call me
     J.riding   me on a vehicle, my own or a friend's       J.stick(x, y)   the stick while I ride       J.R   all of ride.js       J.end()
   Off in one step: RIDES in square.js. Then nothing of it is fetched. */
import { THREE } from './square3d.js?v=2.761.0';
import { riding, rideFloor } from './ride.js?v=2.761.0';
const EDGE = 104;
/* the small river through the village: nobody walks in it and no wheel does, but a hoverboard glides over it wherever its bank can be reached. Not beside a bridge (it bumps into
   that), not where it falls down the hill, and not through what stands on its bank. line: [x, z, level, half its width], a metre apart, free and height the walk map's → (x, z) → how high
   a hoverboard floats there: close over the water, or from bank to bank where those are high; null: no way over it here */
export function overBrook(line, free, height) {
  const n = line.length, P = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l, o = { u, v, fall: Math.abs(b[2] - a[2]) > .2, rim: [9, 9], bank: [0, 0] };
    for (const s of [0, 1]) { const k = s ? -1 : 1; for (let d = 0; d < p[3] + 1; d += .05) { const x = p[0] - v * d * k, z = p[1] + u * d * k; if (free(x, z)) { o.rim[s] = d - p[3]; o.bank[s] = height(x, z); break; } } } return o; });
  const under = i => !!P[i] && Math.min(...P[i].rim) < 0, at = new Set(); P.forEach((o, i) => { o.ok = !under(i) && !under(i - 1) && !under(i + 1) && !o.fall && Math.min(...o.rim) < .9; for (const s of [0, 1]) if (o.rim[s] > .9) o.bank[s] = o.bank[1 - s]; });
  line.forEach((p, i) => { if (P[i].ok) for (let x = -1; x < 2; x++) for (let z = -1; z < 2; z++) at.add(Math.floor(p[0] / 4) + x + ',' + (Math.floor(p[1] / 4) + z)); });
  return (x, z) => { if (!at.has(Math.floor(x / 4) + ',' + Math.floor(z / 4))) return null; let d = 9, k = 0; for (let i = 0; i < n; i++) { const q = Math.hypot(line[i][0] - x, line[i][1] - z); if (q < d) { d = q; k = i; } } const o = P[k]; if (!o.ok) return null;
    const dx = x - line[k][0], dz = z - line[k][1], along = dx * o.u + dz * o.v, off = dz * o.u - dx * o.v, half = line[k][3], e = Math.abs(off) - half, s = off > 0 ? 0 : 1, m = P[along < 0 ? k - 1 : k + 1], f = m && m.ok ? Math.min(1, Math.abs(along)) : 0, on = i => o.bank[i] + ((m || o).bank[i] - o.bank[i]) * f;
    let r = 0; for (const q of [P[k - 1], o, P[k + 1]]) if (q && q.rim[s] < .9) r = Math.max(r, q.rim[s]); if (o.rim[s] > .9) r = .1; if (e > r + (o.rim[s] > .9 ? 0 : .3)) return null;
    const t = Math.min(1, Math.max(0, .5 - off / 2 / (half + r))), bank = on(0) + (on(1) - on(0)) * t, k_ = Math.min(1, Math.max(0, e / Math.max(.1, r))), y = Math.max(line[k][2], bank - .3); return y + (bank - y) * k_; };
}
export async function rides(V, o) {
  const { G, map, P, S, gl, look: K } = V, HERE = V.here || 'village', me = () => G.me, water = V.level ?? -6.3, D = new THREE.PerspectiveCamera(50, 1, .1, 200), e = { eye: [0, 0, 0], at: [0, 0, 0] }; let seat = '', dead = false, fov = 0;
  /* the ground as riding asks for it (13pages/friends-together/vehicles/RIDING.md). All of it in the place's own flat metres; only what is seen is laid onto the ball */
  const brook = V.water && V.water.stream ? overBrook(V.water.stream.line, map.free, map.height) : () => null, small = (x, z) => map.free(x, z) ? null : brook(x, z), kinds = o.kind || map.kind;
  const wet = (x, z) => map.kind(x, z) === 'water' && !map.free(x, z), place = {
    free: map.free, height: (x, z) => { if (wet(x, z)) return water; const b = small(x, z); return b == null ? map.height(x, z) : b; }, kind: (x, z) => small(x, z) != null ? 'water' : kinds(x, z), wide: EDGE + 6, spots: { shops: [...V.doors, ...V.shops].map(s => [s.id, s.front[0], s.front[1], s.q]) },
    top: (x, z) => { const t = V.tall ? V.tall(x, z) : -99; return t > -90 ? t : map.free(x, z) || map.kind(x, z) === 'water' ? place.height(x, z) : map.height(x, z) + 2.2; },
    over: (x, z) => { const t = V.tall ? V.tall(x, z) : -99; return t > -90 ? t : place.height(x, z); },
    put: (m, x, y, z, q) => P.put(m, HERE, x, y, z, q), show: (x, y, z, v) => P.show(HERE, x, y, z, v), get ripple() { return V.water && V.water.ripple; }, get water() { return V.water && V.water.height; },
    look: (C, from, to) => { e.eye = from.toArray(); e.at = to.toArray(); } }, F = rideFloor(() => place);
  const R = riding({ S, C: D, R: gl, company: G, floor: F, ways: V.ways, wet: o.wet, hulls: o.hulls, shadow: V.shadow, host: o.box, lang: o.lang, clock: o.clock, lite: o.light, calm: o.calm, typing: o.typing, near: o.near, big: o.big, jumps: o.jumps, own: false, foot: () => {}, say: o.say, warn: o.warn,
    friend: o.friend, name: o.name, send: { ride: l => o.line(l), stands: l => o.stands(l), act: (w, id) => o.act(w, id) } });
  /* whoever walks goes round what stands there */
  if (V.floor) V.floor.clear = F.clear;
  /* first the rides, then the people, then the picture; the last two things are the camera's lean and its width, which only a ride has */
  const step = G.step; G.step = dt => { if (!dead) { hand(dt); R.step(dt); } step(dt); };
  const after = () => { for (const p of G.people.values()) if (p && p.riding) p.spot.visible = false; const v = R.view, on = R.riding && !(o.wet && o.wet()) && !K.shot && !V.spying; if (on || fov) { const base = V.cam.aspect < 1 ? 52 : 44, to = on ? v.fov : base; fov = on ? 1 : Math.abs(V.cam.fov - base) < .2 ? 0 : 1; const f = fov ? V.cam.fov + (to - V.cam.fov) * .14 : base, n = on && v.first ? .08 : .15; if (on) V.cam.rotateZ(-v.roll); V.cam.fov = f; V.cam.near = n; V.cam.updateProjectionMatrix(); V.cam.updateMatrixWorld(); } };
  V.also.push(after);
  /* the finger turns the same camera, on foot and on wheels; so does the page's button for one's own eyes */
  let yaw = K.to.yaw, pitch = K.to.pitch, was = false; const hand = () => { const on = R.riding && !(o.wet && o.wet()), v = R.view; if (on !== was) { was = on; if (on) { before = K.view; K.view = hold; } else if (K.view === hold) K.view = before; if (!on && v.yaw != null) { K.to.yaw = K.yaw = v.yaw + Math.PI + (v.turned || 0); K.to.pitch = K.pitch = V.eyes ? .02 : .3; K.d = 5; } if (o.changed) o.changed(on); } if (on) { v.look(K.to.yaw - yaw, pitch - K.to.pitch); v.hold(K.held < .25); K.to.yaw = yaw; K.to.pitch = pitch; if (v.first !== !!V.eyes) v.first = !!V.eyes; } else { yaw = K.to.yaw; pitch = K.to.pitch; } };
  let before = null; const hold = (C, p, dt, k) => { const x = before && before(C, p, dt, k); if (x) return x; if (dead || !p.riding || k.shot || V.spying) return null; D.aspect = C.aspect; R.camera(D, p, dt); return e; };
  /* while I ride, nothing sends me walking */
  const keep = {}; for (const n of ['to', 'near', 'push']) { keep[n] = G[n]; if (keep[n]) G[n] = (...a) => R.riding ? n === 'push' ? undefined : false : keep[n](...a); }
  /* the others call me by my seat, my own page calls me by another name */
  const mine = () => me() ? me().id : '', inward = l => !seat || typeof l !== 'string' ? l : l.replace(/^(o\|[0-9a-z]+\||r[a-z]\.)(s\d+|f[0-9a-z]{12})(?=\||$)/, (m, a, s) => s === seat ? a + mine() : m), lines = new Map();
  const J = { R, get riding() { return R.riding; }, seat(s) { seat = s || ''; },
    told(id, line) { const r = /^(r[a-z][.|]|o\|)/.test(line || ''); if (r) lines.set(id, line); else lines.delete(id); if (!r) { const a = R.Z.all.get(id); if (a && (a.on || a.wants)) R.told(id, line); return false; } if (!G.people.get(id)) return true; return R.told(id, inward(line)); },
    stands: (id, line) => R.stands(id, line || ''), act: (id, what, x) => R.act(id, what, x === seat ? mine() : x), came(id) { const l = lines.get(id); if (l) R.told(id, inward(l)); }, gone(id) { lines.delete(id); R.gone(id); },
    stick: (x, y) => R.ui && R.ui.stick(x, y), paint: () => R.paint(),
    end() { if (dead) return; dead = true; G.step = step; for (const n in keep) if (keep[n]) G[n] = keep[n]; if (K.view === hold) K.view = before; const i = V.also.indexOf(after); if (i >= 0) V.also.splice(i, 1); if (V.floor) V.floor.clear = map.free; R.end(); } };
  return J;
}
