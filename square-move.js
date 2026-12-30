/* square-move.js · running, jumping and climbing in the village: joins the sums (move-core.js, move-ground.js) to the people in it (together3d.js), their bodies, the dust and the line.
   The owner, 29 Dec 2026: movements "satisfying and without limit", "travelling satisfyingly and addictingly easy".
     const mover = moves({ map, level, reach, lite, calm, clock, line(text), did(what, strength, person), puffs, more(x, z), tops })
       line     goes over the wire where a walk's line goes ("w"): one line is a whole jump, everybody works out the rest       did   something to hear or feel
     mover.tops(file)   how high everything reaches (places3d/square-tops.json); until then one walks and jumps on the ground alone
     mover.press(true | false)   the button      mover.busy   am I up in the air, on a roof, in the water      mover.high   not on the village's own ground
     mover.G   the ground    mover.mine   the state of me, or null      for together3d.js: step(p, dt, t, stick, yaw, me), told(p, m), wear(p, w), floor(p)
   Whoever stands still on the ground, sits, rides or follows a tapped way is not in here: then everything is as it was. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { POSES, KIND_POSES, OWN_POSES } from './characters3d.js';
const T = window.TPMove, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), turnTo = (a, b) => { const d = b - a; return d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI; }, soft = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/* ── the shapes ── which way each upper arm (a) and forearm (f) points: outwards, up, ahead. Legs: how far ahead a thigh swings, in radians */
const arm = (a, f, curl = 0) => ({ a, f, curl }), both = (a, f, curl) => ({ L: arm(a, f, curl), R: arm(a, f, curl) });
Object.assign(POSES, {
  mvUp: { L: arm([.80, -.40, -.45], [.62, -.10, -.40], .4), R: arm([.50, .84, .22], [.22, .95, .20], .8), fan: .7, legL: -.45, legR: .95 },
  mvDown: { ...both([.93, .26, .10], [.80, .56, .16]), fan: 1, legL: .42, legR: -.22 },
  mvTwo: { ...both([.62, .76, .16], [.36, .92, .14]), fan: 1, legL: .85, legR: -.55 },
  mvTuck: { ...both([.46, -.50, .74], [-.05, -.25, .96], .6), fan: .1, legL: 1.45, legR: 1.35, chest: .20 },
  mvLeap: { ...both([.36, .30, .90], [.16, .34, .93], .1), fan: .5, legL: -.55, legR: -.28 },
  mvKick: { L: arm([.86, .40, -.10], [.70, .68, .10]), R: arm([.86, .10, .30], [.70, .45, .45]), fan: 1, legL: 1.05, legR: -.40 },
  mvWall: { ...both([.55, .52, .66], [.22, .80, .56]), fan: .5, legL: .55, legR: .10 },
  mvHang: { ...both([.40, .74, .56], [.12, .84, .52], .7), fan: .3, legL: .20, legR: -.18 },
  mvPush: { ...both([.62, -.60, .40], [.20, -.86, .40]), fan: .3, legL: 1.15, legR: .10 },
  mvSkid: { L: arm([.90, .20, .38], [.80, .40, .45]), R: arm([.86, -.12, -.42], [.80, .20, -.30]), fan: 1, legL: .62, legR: .25 },
  mvSlide: { sit: 1, ...both([.66, .74, .05], [.34, .93, .10]), fan: 1 },
  mvSwim: { ...both([.55, .10, .82], [.20, .10, .97]), fan: .4, legL: .1, legR: -.1 },
  mvDart: { ...both([.46, -.50, -.46], [.34, -.72, -.54]), fan: .2, legL: -.12, legR: -.12 },
  /* the moves that only one of them has (own-moves.js) */
  mvCrouch: { ...both([.42, -.62, -.55], [.30, -.40, -.80], .5), fan: .2, legL: .95, legR: .95, chest: .30 },
  mvSpring: { ...both([.34, .94, .10], [.14, .98, .16]), fan: .9, legL: -.30, legR: -.18 },
  mvHopL: { L: arm([.96, .20, .10], [.84, .52, .10]), R: arm([.60, -.40, .60], [.10, -.10, .95], .4), fan: .8, legL: .75, legR: -.25 },
  mvHopR: { R: arm([.96, .20, .10], [.84, .52, .10]), L: arm([.60, -.40, .60], [.10, -.10, .95], .4), fan: .8, legR: .75, legL: -.25 },
  mvDig: { ...both([.30, -.20, .93], [.06, -.72, .70], .5), fan: .6, legL: .50, legR: .20, chest: .35 },
  mvBall: { ...both([.50, -.55, .72], [-.20, -.60, .85], .8), fan: 0, legL: 1.62, legR: 1.55, chest: .45 },
  mvNap: { sit: 1, ...both([.52, -.70, .42], [-.45, -.12, .88], .5), fan: .1, chest: .20 },
  mvTwirl: { ...both([.98, .12, .05], [.96, .22, .05]), fan: 1, legL: .10, legR: .55 },
  mvClimb: { ...both([.50, .56, .66], [.12, .70, .70], .8), fan: .3, legL: .55, legR: .55 }
});
/* wings don't bend: they point where the upper arm would */
const wing = (a, f) => ({ a, f: f || a, curl: 0 }), pair = (a, f) => ({ L: wing(a, f), R: wing(a, f) });
/* Roo and Wally: both hind legs as one, in every jump, kick, skid and climb too (walk3d.js, bounds) */
const PAIR = /^(roo|wally)$/; for (const id of ['roo', 'wally']) OWN_POSES[id] = { ...OWN_POSES[id], ...Object.fromEntries(Object.entries(POSES).filter(([k, p]) => /^mv/.test(k) && (p.legL || 0) !== (p.legR || 0)).map(([k, p]) => { const m = Math.abs(p.legL || 0) > Math.abs(p.legR || 0) ? p.legL : p.legR, leg = { mvUp: -.30, mvDown: .30, mvTwo: .95, mvLeap: -.42, mvKick: 1.0, mvPush: .75 }[k] ?? m; return [k, { legL: leg, legR: leg }]; })) };
Object.assign(KIND_POSES.wings, { mvUp: pair([.80, .56, .05]), mvTwo: pair([.62, .76, .10]), mvDown: pair([.95, .28, .05]), mvLeap: pair([.92, .10, -.30]), mvKick: pair([.86, .48, .05]), mvWall: pair([.72, .30, .50]), mvHang: pair([.62, .66, .40]), mvPush: pair([.80, -.52, .25]), mvSkid: pair([.92, .28, .20]), mvSlide: { sit: 1, ...pair([.45, .88, .16]) }, mvSwim: pair([.80, .02, .58]), mvTwirl: pair([.98, .14, .05]), mvTuck: pair([.52, -.70, .45]), mvClimb: pair([.55, .62, .56]) });
const SWIMS = T.FINS, SHAPE = { first: 'mvUp', second: 'mvTwo', third: 'mvTuck', side: 'mvTuck', leap: 'mvLeap', twirl: 'mvTwirl', kick: 'mvKick', bounce: 'mvTwo', fly: 'mvLeap', stroke: 'mvLeap', '': 'mvDown', spring: 'mvSpring', pop: 'mvSpring', ball: 'mvBall', race: 'mvLeap' };

export function moves(o) {
  const later = o.more || (() => -99), G = window.moveGround({ map: o.map, tops: o.file || null, level: o.level, reach: o.reach, more: later, light: o.lite, depth: o.depth }); let ground = G;
  /* the ground is one object for everybody who keeps it; when the heights arrive it learns them */
  const H = { floor: (x, z, y) => ground.floor(x, z, y), wall: (x, z, y) => ground.wall(x, z, y), kind: (x, z, y) => ground.kind(x, z, y), sea: (x, z) => ground.sea(x, z), out: (x, z) => ground.out(x, z), back: (x, z) => ground.back(x, z), who: (x, z) => ground.who(x, z), soft: (x, z, y) => ground.soft(x, z, y), chute: (x, z, y, room) => ground.chute(x, z, y, room), ride: (s, I, dt) => ground.ride(s, I, dt), base: (x, z, y) => ground.base(x, z, y), above: (x, z) => ground.above(x, z), bed: (x, z) => ground.bed(x, z), level: (x, z) => ground.level(x, z), get known() { return ground.known; } };
  let s = null, btn = false, own = null, dest = null, line = null, sentAt = 0, apart = 0, tried = 0, lastMode = ''; const I = { x: 0, z: 0, run: false, down: false, own: false }; let mine_ = false;
  const upon = p => H.base(p.x, p.z, p.y);
  /* what the others know of me: worked out here as they do it, from my own last line. Only when that strays from where I am do they hear again */
  const send = (p, t) => { const text = T.write(s, t - s.rest * 1000, I), m = T.read(text); if (!m) return; line = { sim: T.seen(m, H), at: t }; sentAt = t; own = p.way = { k: 'm', t, x: s.x, z: s.z }; o.line(text); };
  const stands = (p, t) => { soon = null; const m = window.TPWay.stands(s.x, s.z, s.q, t); own = p.way = m; line = null; sentAt = t; o.line(window.TPWay.write(m)); };
  /* a jump waits a moment: with it goes when the button was let go, and most jumps are one single line */
  let soon = null; const WAIT = 150, leap_ = (p, t) => { if (soon) flush(t); soon = { s: { ...s, did: [] }, I: { ...I }, t: t - s.rest * 1000, at: t, rel: -1 }; own = p.way = { k: 'm', t, x: s.x, z: s.z }; };
  const flush = t => { const w = soon; soon = null; const text = T.write(w.s, w.t, w.I, w.rel), m = T.read(text); if (!m) return; line = { sim: T.seen(m, H), at: t }; sentAt = t; o.line(text); };
  /* the more people there are, and the farther off the nearest of them stands, the fewer words: nobody sees half a metre from across the river */
  let k_at = 0, k_is = 1; const few = t => { if (t - k_at < 500) return k_is; k_at = t; const d = o.near ? o.near() : 0; return k_is = Math.min(3, (M.many < 13 ? 1 : M.many < 41 ? 1.5 : 2) * (d < 12 ? 1 : d < 25 ? 1.6 : 2.6)); };
  const news = (p, t, jumped) => {
    if (jumped) return leap_(p, t); if (soon) { if (soon.rel < 0 && !s.held && soon.s.held) soon.rel = (t - soon.at) / 1000; if (t - soon.at < WAIT) return; flush(t); return; }
    const calm_ = T.still(s, I); if (!line) return calm_ ? 0 : send(p, t); if (calm_ && !line.rests){ if (upon(s) && !btn) return; send(p, t); line.rests = true; return; } if (calm_) return;
    if (line.rests) return send(p, t); const q = line.sim.at(t), d = T.off(q, s), dt = t - sentAt; if (dt < 200) return; const way = Math.abs(line.sim.I.x - I.x) + Math.abs(line.sim.I.z - I.z);
    const k_ = few(t); if (d > (dt < 420 ? .9 : s.on ? .5 : .7) * k_ || way > .7 && !(Math.hypot(I.x, I.z) > .05) || (t - line.sim.m.t) / 1000 > T.HOLD - .45 && way + Math.hypot(I.x, I.z) > .05) send(p, t);
  };
  const happens = (p, L, s_) => { for (const [what, n] of L) {
    if (what === 'jump') { p.mv.up = performance.now(); p.mv.flat = 0; } if (what === 'land') { p.mv.flat = clamp(n * .017, .03, .24); p.mv.roll = s_.was_ === 'leap' && Math.hypot(s_.vx, s_.vz) > 3 ? 0 : -1; p.body.here(); } if (what === 'bounce') p.mv.flat = .26;
    if (!o.calm && o.puffs) { const k = H.kind(s_.x, s_.z, s_.y), w = s_.mode === 'swim' ? 'water' : k === 'road' || k === 'wood' || k === 'roof' ? 'stone' : k === 'leaves' ? 'grass' : k, ring = m => { for (let i = 0; i < m; i++) o.puffs.puff(p.x + p.ax, p.y, p.z + p.az, s_.q + i / m * Math.PI * 2, w); }; if (what === 'land' && n > 5) ring(n > 11 ? 5 : 3); if (what === 'jump' && n) ring(3); if (what === 'kick') { o.puffs.puff(p.x - s_.vx * .06, p.y + .3, p.z - s_.vz * .06, s_.q, 'stone'); } if (what === 'leap') ring(2); if (what === 'splash' || what === 'stroke') ring(5); }
    o.did(what, n, p, s_); } if (s_.mode !== 'swim' || s_.kind) s_.was_ = s_.kind; };
  const drag = (p, s_) => { if (o.calm || !o.puffs) return; const v = Math.hypot(s_.vx, s_.vz), slides = s_.mode === 'dig' || s_.mode === 'ball' && v > 4 || s_.mode === 'skid' || s_.mode === 'slide' && v > 2 || s_.mode === 'chute' && v > 9 && s_.hop < .05; if (!slides && !s_.push) return; p.mv.d = (p.mv.d || 0) + 1; if (p.mv.d % (s_.mode === 'dig' ? 3 : 5) === 0) { const k = H.kind(s_.x, s_.z, s_.y), e = s_.mode === 'dig' || s_.mode === 'ball'; o.puffs.puff(p.x + p.ax + (e ? (Math.random() - .5) * .5 : 0), p.y + (s_.push ? .7 : 0), p.z + p.az + (e ? (Math.random() - .5) * .5 : 0), s_.q, e && !/road|stone|rock/.test(k) ? /sand|snow/.test(k) ? k : 'grass' : 'stone'); } };
  /* nobody stays stuck, whatever the reason (free-net.js): whoever can't get away for a second and a half climbs out to the nearest free ground, the way one climbs over a wall */
  const net = window.TPFree ? window.TPFree({ G: () => H, home: () => o.home || [0, 9] }) : null; const freed = (p, to, all) => { const d = Math.hypot(to.x - s.x, to.z - s.z), h = Math.abs(to.y - s.y); if (isFinite(d + h) && d < 9 && h < 4 && H.sea(to.x, to.z) === null) { s.vx = s.vz = 0; T.pull(s, [to.x, to.z, to.y], true); s.grab.v = 1.2; } else { const q = isFinite(s.q) ? s.q : 0; M.from(p, { x: to.x, y: to.y, z: to.z, q, v: 0 }); p.x = to.x; p.y = to.y; p.z = to.z; if (!isFinite(p.q)) p.q = q; p.ax = p.az = 0; } all.push(['over', 1]); };
  const M = {
    G: H, net, get mine() { return s; }, get ground() { return ground; }, ground_: H, /* under the water: down, and out of breath (under.js) */ dive() { M.goes = true; }, get under() { return !!s && s.mode === 'dive'; }, tired: false, goes: false,
    tops(file) { ground = window.moveGround({ map: o.map, tops: file, level: o.level, reach: o.reach, more: later, light: o.lite, depth: o.depth }); if (M.dress) M.dress(ground); return ground; },
    /* the button beside Jump: what only I can do (own-moves.js) */ own(yes) { mine_ = !!yes; if (mine_) M.owned = true; }, get who() { return s && s.who; },
    press(yes) { btn = !!yes; if (btn) M.pressed = true; }, get busy() { return !!s && (!s.on || s.mode !== 'ground' || !upon(s)); }, get high() { return !!s && !upon(s); }, get air() { return !!s && s.mode === 'air'; }, get climbs() { return !!s && s.mode === 'climb'; }, get held() { return btn; },
    /* somebody else takes me over: a seat, a ride, a tapped way */
    /* down from the air, off a ride: on they run, with the speed they came in with, wherever that is */
    from(p, k) { if (net) net.clear(); soon = null; line = null; dest = null; own = p.way; s = T.start(k.x, k.y, k.z, k.q); s.vx = Math.sin(k.q) * k.v; s.vz = Math.cos(k.q) * k.v; if (k.vy != null) s.vy = k.vy; s.fin = !!SWIMS[p.w.id]; s.out = k.v > 2; if (k.y > H.floor(k.x, k.z, k.y) + .25 || H.sea(k.x, k.z) !== null) { s.on = false; s.mode = 'air'; s.off = 0; s.press = 9; } p.mv = { s, flat: 0, roll: -1, cam: k.y }; if (p.act && p.act.still) p.stop(); },
    /* something has grown to where they stand (the village's tree): softly aside, away from its middle c, to r metres from it */
    aside(p, c, r) { let a = p.x - c[0], b = p.z - c[1]; const l = Math.hypot(a, b); if (l < .05) { a = Math.sin(p.q); b = Math.cos(p.q); } else { a /= l; b /= l; } if (!s) M.from(p, { x: p.x, y: p.y || H.floor(p.x, p.z, 1), z: p.z, q: p.q, v: 0 }); const x = c[0] + a * r, z = c[1] + b * r; T.pull(s, [x, z, H.floor(x, z, s.y + .5)], true); s.grab.T = .55; s.grab.v = .4; },
    /* how many people are in the village just now */ many: 1,
    /* on the way to a spot no path leads to */ direct: false,
    drop() { if (net) net.clear(); soon = null; s = null; line = null; dest = null; }, 
    /* where this person is after dt; null: not in here */
    step(p, dt, t, stick, yaw, me) {
      if (p !== me) return other(p, t, dt); if (p.riding) { if (s) M.drop(); p.mv = null; M.pressed = false; return null; }
      let l = stick ? Math.hypot(stick.a, stick.b) : 0; const go = btn || M.pressed || mine_ || M.owned;
      if (!s) { if (p.act && p.act.still && !l && (!go || p.act.rod)) /* a dance, a wave, a hand held up: the button ends it with a jump, only the rod is kept */ { M.pressed = false; return null; } if (!l && !go && !M.direct) { p.mv = null; return null; } if (p.act && p.act.still) p.stop(); s = T.start(p.x, p.y, p.z, p.q); s.vx = p.vx || 0; s.vz = p.vz || 0; if (Math.hypot(s.vx, s.vz) > 8) s.vx = s.vz = 0; s.fin = !!SWIMS[p.w.id]; line = null; if (p.way.k === 'p' && !stick) dest = p.way; own = p.way; p.mv = { s, flat: 0, roll: -1, cam: p.y }; }
      else if (Math.hypot(p.x - s.x, p.z - s.z) > .02) { s.x = p.x; s.z = p.z; if (s.on) s.y = H.floor(s.x, s.z, p.y + .3); else s.y = Math.max(s.y, H.floor(s.x, s.z, -99)); /* never into the ground there */ }      // somebody set me down elsewhere
      if (p.way !== own) { if (p.way.k === 'p') dest = p.way; own = p.way; line = null; } if (l) dest = null; if (!dest) M.direct = false; else if (M.direct && (tried += dt) > .5) { tried = 0; const e = dest.pts[dest.pts.length - 1]; if (o.can && o.can(s.x, s.z, e[0], e[1])) M.direct = false; }
      if (dest && !M.direct && s.on && upon(s) && s.mode === 'ground' && !go) { const e = dest.pts[dest.pts.length - 1], q = dest.q; M.drop(); p.mv = null; if (o.to) o.to(e[0], e[1], q); return null; }
      if (l) { const c = Math.cos(yaw), n = Math.sin(yaw); I.x = c * stick.a - n * stick.b; I.z = -n * stick.a - c * stick.b; if (stick.run === null) { /* a thumb: how far it is pushed */ } } else if (dest) { const e = dest.pts[dest.pts.length - 1], a = e[0] - s.x, b = e[1] - s.z, d = Math.hypot(a, b); if (d < .3) dest = null; I.x = d > .3 ? a / d * .98 : 0; I.z = d > .3 ? b / d * .98 : 0; } else I.x = I.z = 0;
      I.run = !!(stick && stick.run) || !!dest && !!o.hurry && o.hurry(); I.down = btn || M.pressed; M.pressed = false; I.under = M.goes; M.goes = false; I.own = mine_ || !!M.owned; M.owned = false; s.who = p.w.id; s.tired = M.tired;
      /* a press shorter than a picture still counts: did holds what happened in all the small steps of this picture */
      const all = []; let left = Math.min(dt, .25); while (left > 1e-6) { const d = Math.min(left, 1 / 60); T.step(s, I, H, d); I.under = false; if (!mine_) I.own = false; for (const e of s.did) all.push(e); left -= d; if (!btn) I.down = false; }
      if (net) { const to = net.step(dt, { x: s.x, y: s.y, z: s.z, wish: [I.x, I.z], press: I.down || btn, swims: s.mode === 'swim' || s.mode === 'dive', falls: s.mode === 'air' && s.vy < 0, held: !!s.grab || s.mode === 'chute' || s.mode === 'crouch' || s.mode === 'nap' || s.mode === 'dig', how: s.mode }); if (to) freed(p, to, all); }
      p.mv = p.mv || { flat: 0, roll: -1, cam: s.y }; p.mv.s = s; const a = answer(p, s, dt); p.x = s.x; p.z = s.z; happens(p, all, s); drag(p, s); news(p, t, all.some(e => /^(jump|kick|leap|grab|over|bounce|stroke|hop|fly|chute|under|surface|nap|crouch|spring|zig|dig|pop|ball|unroll|race)$/.test(e[0])));
      if (T.still(s, I) && !btn && upon(s) && !dest) { stands(p, t); M.drop(); p.mv = null; a.rest = true; } return a;
    },
    /* somebody's line, read (T.read): shown from its own moment on, until then the one before goes on */
    told(p, m) { p.next = { m, sim: T.seen(m, H) }; if (p.act && p.act.still && (Math.hypot(m.ix, m.iz) > .05 || !p.act.rod && m.mode !== 'ground')) p.stop(); },
    /* they are told otherwise again: standing, a tapped way, a ride */
    quit(p) { p.sim = p.next = p.mv = null; },
    floor: p => p.mv && p.mv.s ? (x, z) => H.floor(x, z, p.mv.s.y + .1) : null,
    wear, shape
  };
  const LATE = 300; function other(p, t, dt) {
    if (p.next && t - LATE >= p.next.m.t) { p.sim = p.next.sim; p.next = null; if (!p.mv) p.mv = { flat: 0, roll: -1, cam: p.y }; const n = p.sim.at(t - LATE), e = [p.x - n.x, p.y - n.y, p.z - n.z]; p.mv.e = Math.hypot(...e) < 8 ? e : null; } if (!p.sim) return null; const s_ = p.sim.at(t - LATE), e = p.mv.e; p.mv.s = s_; const a = answer(p, s_, 0);
    /* a new line never moves anybody at once: what it says otherwise is made up for within a quarter of a second */
    if (e) { const k = Math.exp(-dt * 11); a.x += e[0] *= k; a.y += e[1] *= k; a.z += e[2] *= k; p.x = a.x; p.z = a.z; if (Math.abs(e[0]) + Math.abs(e[1]) + Math.abs(e[2]) < .01) p.mv.e = null; } happens(p, p.sim.did.splice(0), s_); drag(p, s_); return a;
  }
  /* the camera follows the ground one stands on, not each jump: up only when somebody rises far above it */
  const answer = (p, s_, dt) => { const m = p.mv, y = s_.y + (s_.on ? s_.soft || 0 : 0); if (dt) { const to = s_.on || s_.mode === 'swim' || s_.mode === 'climb' || s_.mode === 'ledge' || s_.mode === 'dive' ? s_.y : clamp(m.cam, s_.y - 1.25, s_.y + .15); m.cam += (to - m.cam) * (1 - Math.exp(-dt * (s_.mode === 'chute' ? 16 : s_.mode === 'climb' ? 5 : s_.on ? 7 : 11))); } return { x: s_.x, z: s_.z, y, q: s_.q, mv: s_, air: !s_.on || s_.mode === 'slide' || s_.mode === 'skid' || s_.mode === 'chute' }; };

  /* ── the body ── */
  function shape(p, s_) {
    const m = p.mv, w = p.w; if (!m) { if (!p.act) w.pose('stand', { speed: 12 }); return; } let n = 'stand', v = 14; if (s_.mode === 'climb' || s_.mode === 'ground' && s_.hill > .5) { n = 'mvClimb'; v = 14; } /* on hands and feet up what is as steep as a roof */ else if (s_.mode === 'air') { n = s_.push ? 'mvWall' : s_.kind === 'zig' ? s_.n ? 'mvHopL' : 'mvHopR' : SHAPE[s_.kind] || 'mvDown'; v = 18; if ((s_.kind === 'first' || s_.kind === 'second' || s_.kind === 'spring' || s_.kind === 'pop' || s_.kind === 'bounce' || s_.kind === 'kick' || s_.kind === 'stroke') && s_.vy < -1.5 || s_.kind === 'third' && s_.air > .80 || s_.kind === 'side' && s_.air > .62) { n = 'mvDown'; v = 9; } } else if (s_.mode === 'nap') { n = 'mvNap'; v = 7; } else if (s_.mode === 'crouch') { n = 'mvCrouch'; v = 20; } else if (s_.mode === 'dig') { n = 'mvDig'; v = 24; } else if (s_.mode === 'ball') { n = 'mvBall'; v = 26; } else if (s_.mode === 'ledge') { n = s_.t < s_.grab.T * .5 ? 'mvHang' : 'mvPush'; v = 22; } else if (s_.mode === 'over') { n = 'mvTuck'; v = 22; } else if (s_.mode === 'skid') { n = 'mvSkid'; v = 24; } else if (s_.mode === 'slide') { n = 'mvSlide'; v = 12; } else if (s_.mode === 'chute') { n = s_.hop > .25 ? 'mvTwo' : 'mvSlide'; v = 14; } else if (s_.mode === 'swim' || s_.mode === 'dive') { n = s_.fin && Math.hypot(s_.vx, s_.vz) > (m.n === 'mvDart' ? 2.6 : 3.4) ? 'mvDart' : 'mvSwim'; v = 7; } else if (m.roll >= 0) { n = 'mvTuck'; v = 26; }
    if (m.n !== n) { m.n = n; if (n !== 'stand' || !p.act) w.pose(n, { speed: v }); if (n === 'mvTuck' && s_.kind === 'third') w.express('laughing', { hold: 1.2 }); else if (n === 'mvLeap') w.express('happy', { hold: .8 }); }
  }
  /* the heap of earth that travels along over whoever digs below: a few turned up clods, made when somebody first digs */
  let clods = null; const EARTH = { sand: 0xE3C48F, snow: 0xEEF4FA, field: 0x9A6B45 };
  const heap = (w, m, s_, low, k) => { if (low < .02) { if (m.heap) m.heap.visible = false; return; }
    if (!m.heap || m.heap.parent !== w.root) { if (!clods) { const at = [[0, .02, 0, .50, .34], [.34, .02, .12, .28, .20], [-.33, .01, .08, .30, .19], [.08, .02, .36, .30, .22], [-.10, .01, -.36, .33, .18], [.27, .03, -.27, .20, .14], [-.42, .01, -.20, .14, .10], [.52, .01, -.06, .12, .09], [.16, .30, .06, .13, .10], [-.14, .27, .12, .11, .09], [-.05, .01, .60, .12, .09]], P = [], one = new THREE.IcosahedronGeometry(1, 1), g = one.attributes.position; at.forEach(([x, y, z, r, h], j) => { const c = Math.cos(j * 2.1), d = Math.sin(j * 2.1); for (let i = 0; i < g.count; i++) { const X = g.getX(i), Y = g.getY(i), Z = g.getZ(i), n = 1 + .13 * Math.sin(X * 5.1 + j) * Math.cos(Z * 4.3 - j) + .07 * Math.sin(Y * 9 + X * 7); P.push(x + (X * c - Z * d) * r * n, y + Math.max(-.1, Y * h * n), z + (X * d + Z * c) * r * n); } }); clods = new THREE.BufferGeometry(); clods.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); clods.computeVertexNormals(); one.dispose(); }
      m.heap = new THREE.Mesh(clods, new THREE.MeshLambertMaterial({ color: 0x8A5E3C, flatShading: true })); m.heap.castShadow = m.heap.receiveShadow = !o.lite; w.root.add(m.heap); }
    const h = m.heap, t = s_.t, q = o.calm ? 0 : 1; h.visible = true; h.material.color.setHex(EARTH[H.kind(s_.x, s_.z, s_.y)] || 0x8A5E3C); h.scale.set(low * 1.12 / k, low * (1.05 + q * .12 * Math.sin(t * 27)) / k, low * 1.12 / k); h.rotation.y = q * Math.sin(t * 19) * .12; };
  /* on top of the pose, once a frame. Answers false when the feet walk (then walk3d.js does the legs) */
  function wear(p, w, dt) {
    const m = p.mv, s_ = m.s, B = w.bones, R = B.root, k = w.root.scale.y || 1, hip = (w.tall_ || (w.tall_ = B.legL ? (() => { let y = 0, b = B.legL; while (b && b !== w.root) { y += b.position.y; b = b.parent; } return Math.max(.3, y * 1.25); })() : .55)), T_ = s_.t, quiet = o.calm;
    /* turned round the middle of the body and not round the feet */
    const turn = a => { R.rotation.x += a; R.position.y += hip - hip * Math.cos(a); R.position.z -= hip * Math.sin(a); };
    m.flat *= Math.exp(-dt * 11); const up = s_.mode === 'air' && !quiet ? clamp(s_.vy * .012, -.05, .11) : 0, f = m.flat * (quiet ? .3 : 1); R.scale.x *= 1 + f * .55 - up * .5; R.scale.z *= 1 + f * .55 - up * .5; R.scale.y *= 1 - f + up;
    if (s_.mode !== 'ball' && !(s_.mode === 'air' && s_.kind === 'ball')) m.ba = 0; if (s_.mode !== 'dig') { if (m.low) m.low = Math.max(0, m.low - dt * 6.5); if (m.low) R.position.y -= 1.9 * m.low / k; } if (m.low || m.heap) heap(w, m, s_, m.low || 0, k);
    if (s_.mode === 'nap') { const u = soft(T_ / .5), b = Math.sin(T_ * 1.9) * (quiet ? .3 : 1); R.position.y += .10 * u / k; R.rotation.x -= .16 * u; R.scale.y *= 1 + b * .012; R.scale.x *= 1 - b * .008; if (B.head) { B.head.rotation.x += (.30 + b * .035) * u; B.head.rotation.z += .16 * u; } if (!m.shut || T_ - m.shut > 1.5) { m.shut = T_ || .01; w.express('prayerful', { hold: 2 }); } return true; } m.shut = 0;
    if (s_.mode === 'crouch') { const u = clamp(T_ / .75, 0, 1), sh = u >= 1 && !quiet ? Math.sin(T_ * 46) * .012 : 0; R.scale.y *= 1 - .20 * u; R.scale.x *= 1 + .10 * u; R.scale.z *= 1 + .10 * u; R.rotation.x += .12 + .16 * u; R.position.x += sh; if (B.tail1) B.tail1.rotation.x -= .35 * u; return true; }
    if (s_.mode === 'dig') { m.low = quiet ? soft(T_ / .26) : soft(T_ / .26); R.position.y -= 1.9 * m.low / k; turn(quiet ? .3 : .9 * soft(T_ / .16)); R.rotation.y += quiet ? 0 : Math.sin(T_ * 40) * .10; for (const e of ['L', 'R']) { const a = B['arm' + e]; if (a) { _q.setFromAxisAngle(_x, Math.sin(T_ * 44 + (e === 'L' ? 0 : Math.PI)) * .55); a.quaternion.premultiply(_q); } } return true; }
    if (s_.mode === 'ball' || s_.mode === 'air' && s_.kind === 'ball') { m.ba = (m.ba || 0) + dt * Math.hypot(s_.vx, s_.vz) / .52; if (quiet) { R.position.y -= .10 / k; R.rotation.x += .5; return true; } turn(m.ba); R.position.y -= (hip - .44) / k; return true; }
    if (s_.mode === 'ground') { if (m.roll < 0) return false; m.roll += dt / .36; if (m.roll >= 1 || quiet) { m.roll = -1; p.body.here(); return false; } turn(m.roll * Math.PI * 2); R.position.y -= .22 * Math.sin(m.roll * Math.PI); return true; }
    if (s_.mode === 'air') {
      if (s_.push) { R.rotation.x += .10; R.position.z += .10; return true; }
      if (s_.kind === 'third' && !quiet) turn(soft((s_.air - .10) / .66) * Math.PI * 2); else if (s_.kind === 'side' && !quiet) turn(-soft((s_.air - .04) / .56) * Math.PI * 2);
      else if (s_.kind === 'stroke' && s_.fin && !quiet) { /* out of the water in a bow, nose first up and nose first in again */ turn((Math.PI / 2 - Math.atan2(s_.vy, Math.max(2.5, Math.hypot(s_.vx, s_.vz))) * .95) * soft((T_ + .10) / .22)); if (B.head) B.head.rotation.x -= .45; if (B.tail1) B.tail1.rotation.x -= w.id === 'paddy' ? .7 : 0; }
      else if (s_.kind === 'leap' || s_.kind === 'stroke') turn((quiet ? .5 : 1.05) * soft((T_ + .04) / .16) * (s_.vy > -3 ? 1 : clamp(1 + (s_.vy + 3) * .10, .55, 1))); else if (s_.kind === 'zig') { R.rotation.z += (s_.n ? -1 : 1) * .20 * (quiet ? .3 : 1); R.rotation.x += .10; } else if (s_.kind === 'twirl') { R.rotation.y += quiet ? 0 : soft(s_.t / .5) * Math.PI * 4; } else if (s_.kind === 'kick') R.rotation.x += -.22 * Math.exp(-s_.air * 5) + .10; else { R.rotation.x += clamp(s_.vy * .022, -.10, .16) * (Math.hypot(s_.vx, s_.vz) > 2 ? 1 : .3); for (const e of ['L', 'R']) { const l = B['leg' + e]; if (l) l.rotation.x += Math.sin(s_.air * 9 + (e === 'L' || PAIR.test(w.id) ? 0 : 3.1)) * .10; } }
      return true;
    }
    if (s_.mode === 'climb') { const v = s_.vy + Math.hypot(s_.vx, s_.vz) * .6, c = (m.c = (m.c || 0) + dt * v * 4.6); R.rotation.x += .06; R.rotation.z += Math.sin(c) * .07; for (const e of ['L', 'R']) { const z = Math.sin(c + (e === 'L' ? 0 : Math.PI)), l = B['leg' + e], a = B['arm' + e]; if (l) l.rotation.x += (PAIR.test(w.id) ? Math.sin(c) : z) * -.38; if (a) { _q.setFromAxisAngle(_x, -z * .42); a.quaternion.premultiply(_q); } } if (B.head) B.head.rotation.x -= .22 * clamp(s_.vy, 0, 1); return true; }
    if (s_.mode === 'ledge') { const u = clamp(T_ / s_.grab.T, 0, 1); R.rotation.x += .05 + .42 * Math.sin(u * Math.PI); return true; }
    if (s_.mode === 'over') { const u = clamp(T_ / s_.grab.T, 0, 1); R.rotation.x += .30 * Math.sin(u * Math.PI); R.rotation.z += .35 * Math.sin(u * Math.PI); return true; }
    if (s_.mode === 'skid') { R.rotation.x -= .34; R.position.y -= .05 / k; return true; }
    if (s_.mode === 'slide') { const g = T.lean(s_, H), a = Math.atan(Math.min(2.4, Math.hypot(g[0], g[1]))); R.rotation.x += a * .55; return true; }
    if (s_.mode === 'chute') { /* sits square on the boards under them, so in a bend the head comes in over the middle and stays off the rim; only out of a hop they turn with it softly */ m.bk = (m.bk || 0) + ((s_.bank || 0) - (m.bk || 0)) * (1 - Math.exp(-dt * (s_.hop > .05 ? 9 : 40))); R.rotation.x += Math.atan(s_.fall || 0); const w_ = s_.mid || 0, a_ = v => Math.asin(clamp(v / 1.25, -1, 1)), l_ = clamp(m.bk * .82, a_(w_ - .34), a_(w_ + .34)); R.rotation.z -= l_; R.position.y += .12 + .34 * Math.min(.5, Math.abs(m.bk - l_)); if (B.tail1 && w.id !== 'finn') B.tail1.rotation.x += .42; /* a long tail lies on the boards behind, not in them */ return true; }
    if ((s_.mode === 'swim' || s_.mode === 'dive') && s_.fin && m.n === 'mvDart') {      /* whoever lives in the water: arms back, the whole body in waves from the hip, flat over the water; under it nose down on the way down and up on the way up */
      const low_ = s_.mode === 'dive', v = Math.hypot(s_.vx, s_.vz), c = (m.c = (m.c || 0) + dt * (5.5 + v * .85)), wave = quiet ? .3 : 1, f = clamp((v - 2.4) / 1.6, 0, 1); m.nod = (m.nod || 0) + ((low_ ? Math.atan2(-s_.vy, Math.max(2, v)) * .9 : 0) - (m.nod || 0)) * (1 - Math.exp(-dt * 5)); turn(m.nod + 1.04 + .30 * f + Math.sin(c) * .10 * wave); R.position.y += (.26 + .20 * f + Math.sin(c + 1.2) * .07 * wave) / k; const d_ = turnTo(m.q_ ?? s_.q, s_.q); m.q_ = s_.q; m.ln = (m.ln || 0) + (clamp(-d_ / Math.max(dt, .008) * .16, -.5, .5) - (m.ln || 0)) * (1 - Math.exp(-dt * 6)); R.rotation.z += m.ln;
      for (const e of ['L', 'R']) { const l = B['leg' + e], a = B['arm' + e]; if (l) l.rotation.x += Math.sin(c - 1.4 + (e === 'L' ? 0 : .5)) * .42 * wave; if (a) { _q.setFromAxisAngle(_x, Math.sin(c + .6) * .22 * wave); a.quaternion.premultiply(_q); } } if (B.tail1) B.tail1.rotation.x += Math.sin(c - 1.1) * (w.id === 'paddy' ? .34 : .5) * wave - (w.id === 'paddy' ? low_ ? 1.05 : .85 : 0) /* a beaver's flat tail lies behind, it doesn't stand up */; if (B.head) B.head.rotation.x -= .86 + Math.sin(c) * .07 * wave; return true; }
    if (s_.mode === 'swim' || s_.mode === 'dive') { const low_ = s_.mode === 'dive', v = Math.hypot(s_.vx, s_.vz), go = clamp(v / 1.6, 0, 1), c = (m.c = (m.c || 0) + dt * (2.2 + v * 1.9)); m.ln = 0; m.nod = (m.nod || 0) + ((low_ ? clamp(-s_.vy * .30, -.75, .75) * (.35 + .65 * go) + .16 + .26 * go : 0) - (m.nod || 0)) * (1 - Math.exp(-dt * 5)); /* under water flat, nose down on the way down and up on the way up */ turn(.12 + go * .92 + m.nod); R.position.y += (.20 * go + Math.sin(c * .9) * .035) / k; R.rotation.z += Math.sin(c) * .10 * go;
      for (const e of ['L', 'R']) { const z = c + (e === 'L' ? 0 : Math.PI), l = B['leg' + e], a = B['arm' + e]; if (l) l.rotation.x += Math.sin(c * 2.1 + (e === 'L' ? 0 : Math.PI)) * (PAIR.test(w.id) ? .52 : .34); /* one after the other, the kangaroos too: in water, and only there */ if (a) { _q.setFromAxisAngle(_x, go > .2 ? Math.sin(z) * .95 : Math.sin(c * 1.3) * .22); a.quaternion.premultiply(_q); } } if (B.tail1 && SWIMS[w.id]) B.tail1.rotation.x += Math.sin(c * 2) * .4 * go; if (B.head) B.head.rotation.x -= (low_ ? .98 : .70) * go; return true; }
    return true;
  }
  const _q = new THREE.Quaternion(), _x = new THREE.Vector3(1, 0, 0);
  return M;
}
