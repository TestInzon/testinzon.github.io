/* two3d.js — v2.727.0 · two people at one thing, as one sees it: who stands at which handle, their hands on it, the camera, and the thing itself moving with them
   ─────────────────────────────────────────────────────────────────
   Things that need two (two-core.js: the beat and the line; two.js: the button, the words, the verse; the owner, 28 Dec 2026). A thing is a file of its own
   (two-mill3d.js) and knows nothing of people: it says where the two stand, where their hands go, and shows whatever is so far done.
     const D = await duo({ V, make, clock, calm, lite, sound(name, o), told(line), on: { stand(), left(), slip(id), hit(id), done(friend) } })
       V      the place (square-walk.js)          make(ctx) → a thing: { id, need, spots: [{ of(character) → { at: [x, z], lift }, q, lamp: [x, z] }, …], middle: [x, z],
              hand(side) "L" or "R", hands(side, bar, turn) puts the bar where the hand of whoever stands at that side is, set({ t, dt, day, n, turn, at, u, slip }), view(tall, wide) → { eye, at }, length: seconds, dust: [from, to] }
     D.take(side)  I walk to a handle; without a side to the nearer free one           D.leave()       D.press() → "hit", "slip" …     D.mine   my line or null
     D.told(id, line, at)   somebody else's                                          D.partner()  "", "helper" or their id            D.away(id)
     D.step(dt)    before the company's step       D.state   { ids, n, at, u }        D.end()
   "me" is mine, "~helper" my helper, "~helper:ID" somebody else's. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import './two-core.js?v=2.729.0';
const C = window.TPTwoCore || globalThis.TPTwoCore, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), turnTo = (a, b) => { const d = b - a; return d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI; }, smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
export async function duo(o) {
  const V = o.V, G = V.G, M = V.map, T = await o.make({ THREE, sq: V.sq, map: M, calm: o.calm, lite: o.lite, sound: o.sound }); if (!T) return null; V.rebuilt();
  const lines = new Map(), arms = [0, 1].map(() => new THREE.Object3D()), state = { ids: ['', ''], n: 0, at: 0, u: -1 }; let mine = null, going = null, turn = 0, jolt = 0, dead = false, t = 0, cheered = 0, shownN = 0, wasHits = {}, tell = '';
  const me = () => G.me, spot = (s, p) => T.spots[s].of(p.w.id), near = (p, s, d = .3) => { const a = spot(s, p).at; return Math.hypot(p.x - a[0], p.z - a[1]) < d; }, helperOf = id => id === 'me' ? '~helper' : '~helper:' + id;
  /* who holds a side: a person before a helper, and of two persons whoever was there first */
  const person = s => { let best = '', at = Infinity; for (const [id, e] of lines) if (!e.L.off && e.L.side === s && (e.since < at || e.since === at && id < best) && (id === 'me' || G.has(id))) { best = id; at = e.since; } return best; };
  const holder = s => { const p = person(s); if (p) return p; const q = person(1 - s); return q && lines.get(q).L.helper ? helperOf(q) : ''; };
  const say = () => { const x = mine ? C.write(mine) : T.id + ':off'; if (x !== tell) { tell = x; o.told(x); } };
  const put = (id, L, since) => { const e = lines.get(id); if (e) { e.L = L; } else lines.set(id, { L, since }); };
  /* ── the hands ── */
  function hold(p, s) {
    if (p.act && p.act.two) { /* the hand goes to it once one stands there and has turned */ const e = p.act; if (!e.grip && Math.abs(turnTo(p.q, T.spots[s].q)) < .2 && Math.abs(M.height(p.x, p.z) + (p.lift || 0) - p.y) < .03) { e.grip = true; T.hands(s, arms[s], turn); p.w.hold({ [T.hand(s)]: arms[s], kind: 'two-' + T.id }); } return; } p.stop(); p.what = 'two'; const w = p.w, other = () => G.people.get(state.ids[1 - s]); w.pose('stand', { speed: 9 }); w.express('happy'); p.lift = spot(s, p).lift;
    p.act = { two: true, end: Infinity, still: false, face: () => T.spots[s].q, look: () => { const q = other(), u = (t + s * 2.3) % 5; if (q && u > 3.4) return new THREE.Vector3(q.x, q.y + q.tall, q.z); const m = T.gaze ? T.gaze(s, state) : null; return m ? new THREE.Vector3(...m) : V.ground.flat.position; }, off: q => { q.w.hold(null); q.lift = 0; } };
  }
  const free = p => { if (p && p.act && p.act.two) p.stop(); };
  /* ── my helper and other people's ── the helper goes to the handle that is left; a real friend who comes takes it over */
  const jobs = new Map(); function helpers() {
    const H = V.aid; for (const [id, e] of lines) { const s = 1 - e.L.side, want = !e.L.off && e.L.helper && !person(s) && !(state.at && state.u > 6.5), h = H && H.all.get(id), j = jobs.get(id); if (want && h && h.p && h.state === 'here' && !h.seat) { if (!j || h.job !== j) { const q = { at: spot(s, h.p).at, q: T.spots[s].q, lamp: T.spots[s].lamp, on: p => { if (!state.at) hold(p, s); }, off: p => p && free(p) }; jobs.set(id, q); h.work(q); } } else if (j) { jobs.delete(id); if (h && h.job === j) h.work(null, T.spots[s].off); } }
    for (const [id, j] of jobs) if (!lines.has(id)) { jobs.delete(id); const h = H && H.all.get(id); if (h && h.job === j) h.work(null); }
  }
  const D = {
    thing: T, state, get mine() { return mine; }, get walking() { return going !== null; }, spots: T.spots,
    partner() { if (!mine) return ''; const p = person(1 - mine.side); return p || (mine.helper ? 'helper' : ''); },
    /* is the other one there with their hands on it */
    ready() { if (!mine) return false; const p = G.people.get(state.ids[1 - mine.side]); return !!(p && p.act && p.act.grip && me().act && me().act.grip); },
    side() { const m = me(), L = [0, 1].filter(s => !person(s)); if (!L.length || !m) return -1; return L.sort((a, b) => Math.hypot(m.x - spot(a, m).at[0], m.z - spot(a, m).at[1]) - Math.hypot(m.x - spot(b, m).at[0], m.z - spot(b, m).at[1]))[0]; },
    take(s) { if (s == null) s = D.side(); if (s < 0 || mine || state.at) return false; const e = { ...T.spots[s], ...spot(s, me()) }; if (near(me(), s, .12)) { going = s; return true; } if (V.walk(...e.at, e.q) === false) return false; going = s; return true; },
    helper(on) { if (!mine || mine.helper === !!on) return; mine.helper = !!on; say(); },
    leave() { going = null; if (!mine) return; mine = null; lines.delete('me'); free(me()); say(); if (o.on.left) o.on.left(); },
    press() { if (!mine || state.at || !D.ready()) return ''; const r = C.press(mine, o.clock()); if (r === 'hit') say(); else if (r === 'slip') { jolt = 1; if (o.on.slip) o.on.slip('me'); } return r; },
    told(id, L, at) { if (!L || L.thing !== T.id) return; if (L.off) { D.away(id); return; } put(id, L, at); },
    away(id) { if (!lines.has(id)) return; lines.delete(id); const p = G.people.get(id); if (p) free(p); },
    step(dt) {
      if (dead) return; t += dt; const now = o.clock(), m = me(); for (const id of [...lines.keys()]) if (id !== 'me' && !G.has(id)) lines.delete(id);
      if (going !== null && m) { if (person(going)) { going = null; } else if (!m.going && near(m, going, .5)) { mine = C.start(T.id, going, false, now); put('me', mine, now); going = null; say(); if (o.on.stand) o.on.stand(); } else if (!m.going && ++D.idle > 40) { going = null; } else if (m.going) D.idle = 0; }
      if (mine && m && !near(m, mine.side, .55)) D.leave(); if (mine && person(mine.side) !== 'me') { /* two reached for the same one */ D.leave(); }
      if (mine && mine.helper && person(1 - mine.side)) D.helper(false);
      state.ids = [holder(0), holder(1)]; const a = person(0), b = person(1), A = a ? lines.get(a).L : null, B = b ? lines.get(b).L : null, r = A && A.helper && !B ? C.run(A, null, T.need) : B && B.helper && !A ? C.run(B, null, T.need) : C.run(A, B, T.need);
      if (r.at && r.at !== state.done && now - r.at < T.length * 1000 && !state.at) { state.at = state.done = r.at; cheered = 0; } if (state.at) { state.u = (now - state.at) / 1000; if (state.u > T.length) { state.at = 0; state.u = -1; for (const e of lines.values()) e.L.hits = []; } } else state.n = r.n;
      if (state.at) state.n = T.need; if (state.n > shownN) { if (o.on.hit) o.on.hit(state.n); } shownN = state.n;
      for (const [id, e] of lines) { const k = e.L.hits.length, was = wasHits[id] || 0; wasHits[id] = k; if (k > was && was + 1 < 40 && !(state.n > 0 && r.last && now - r.last < 500)) jolt = Math.max(jolt, .35); }
      /* the handles: half a turn for each beat both have hit, a little give when only one has pushed */
      jolt = Math.max(0, jolt - dt * 2.2); const back = state.at ? smooth(T.length - 6, T.length - 1, state.u) : 0, to = Math.PI * state.n * (1 - back) + Math.sin(jolt * 9) * jolt * .3; turn += (to - turn) * (1 - Math.exp(-dt * (o.calm ? 20 : 6.5)));
      helpers(); for (const s of [0, 1]) { const p = G.people.get(state.ids[s]); if (p && (person(s) || p.act && p.act.two) && !(state.at && state.u > .7)) { if (!p.going && near(p, s, .5)) hold(p, s); } T.hands(s, arms[s], turn); arms[s].updateMatrixWorld(true); }
      if (state.at) { /* hands off, both cheer, and the flour flies */ const u = state.u; if (u > .7 && u < T.length - 1 && cheered < 1) { cheered = 1; for (const s of [0, 1]) free(G.people.get(state.ids[s])); } if (u > 1.7 && u < 6 && cheered < 2) { cheered = 2; for (const s of [0, 1]) { const p = G.people.get(state.ids[s]); if (p && !p.going) p.do('cheer', now); } } if (u > 4 && u < 7 && cheered < 3) { cheered = 3; for (const s of [0, 1]) { const p = G.people.get(state.ids[s]); if (p) p.w.express('laughing'); } if (o.on.done && mine) o.on.done(D.partner()); } if (u > 6 && mine) { mine = null; lines.delete('me'); say(); } }
      T.set({ t, dt, day: V.time, n: state.n, turn, at: state.at, u: state.u, slip: jolt, stands: [0, 1].map(s => { const p = G.people.get(state.ids[s]); return p && p.lift ? { at: [p.x, p.z], lift: p.lift } : null; }), heads: state.at ? [0, 1].map(s => { const p = G.people.get(state.ids[s]); return p ? [p.x, p.y + p.tall, p.z] : null; }) : null });
    },
    idle: 0, view() { const c = V.ground.flat; return T.view(c.fov, c.aspect, state.u); },
    end() { dead = true; mine = null; for (const [id, j] of jobs) { const h = V.aid && V.aid.all.get(id); if (h && h.job === j) h.work(null); } for (const p of G.people.values()) free(p); T.end(); }
  };
  return D;
}
