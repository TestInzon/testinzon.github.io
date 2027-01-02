/* ride-sound.js — v2.731.0 · what every vehicle sounds like in the world, near and far
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "a car would obviously rum, rum, rum, rum, rum, and then, you know, it can generate a lot of speed".
     const V = voices({ line, own })      line() → { ctx, out } or null while nothing may sound (TPSfx.line, sfx.js)
     V.frame(Z.heard(), t?)               ten to twenty times a second: the loudest few (ride3d.js), each with how fast, how near, on what ground
     V.blip(id)                           a short "rum, rum" as somebody gets on          V.end()
   An engine is a row of small beats, one for each time it fires, made here once and kept: three rows, for slow, middling and quick, each played at the
   pace it was made for, so it never sounds like a mouse. The car's beats are uneven at rest, which is the "rum, rum"; it changes gear as it goes.
   A motorcycle has two cylinders, fires higher and barks. A hoverboard hums on G and D, the skateboard is its four wheels on that very ground, and a hang glider
   is the wind. The hits are Kenney's (sfx.js, ride…).
   The owner, 28 Dec 2026, of ElevenLabs: "if you want to make something quality, it's this month", "let's replace your ones with it. because they should be generally
   higher quality." So every vehicle, the wind and the water have recorded loops (assets/sfx/e-ride-…, 36 to 79 kB a vehicle): car and motorbike three each, at rest, middling
   and high, blended and bent by the same engine speed; the others by speed and ground. They are fetched quietly when such a vehicle is first heard. The worked out ones above
   play until they are there, and stay if they never come. REAL = false: only the worked out ones, and nothing is fetched. */
export const REAL = true;
const RATE = 22050, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/* fire: beats a second at rest and flat out; pat: how hard each beat is, in turn; body: [hz, how long it rings in s, how loud] */
const ENG = {
  car: { fire: [11.5, 66], pat: [1, .50, .74, .42], late: [0, .05, -.02, .04], body: [[74, .060, 1], [148, .042, .9], [330, .026, .95], [690, .013, .62]], gears: [4.4, 8.2, 12.2, 17.5], vol: .25, open: [900, 2700] },
  motorbike: { fire: [15, 92], pat: [1, .72], late: [0, -.22], body: [[104, .040, 1], [236, .028, .85], [520, .016, .70], [1150, .008, .34]], gears: [4.2, 7.6, 11.4, 15.2, 19], vol: .19, open: [820, 3300] }
};
/* the recorded loops: how many times a second each one fires, how long one round of it is, and how loud. Each file holds a little more than a round at both ends, so
   whatever the format adds there is never heard */
const REC = {
  car: { hz: [33.62, 56.6, 108.09], long: [3.7365, 2.7293, 2.6841], fire: [31, 168], vol: .40, bright: [1500, 7600] },
  motorbike: { hz: [19.39, 52.38, 80.53], long: [4.1946, 1.8045, 1.159], fire: [19.4, 128], vol: .36, bright: [1700, 8600] }
};
/* the others: how long one round of each file is */
/* the boards got faster on 2 Jan 2027: the same hum and wheels at their new top speed, not shriller */
const PACE = { hoverboard: .83, skateboard: .83 };
const LOOPS = { hoverboard: [3.2617, 2.9007], skateboard: [3.7104, 3.0115], glider: [4.4709], water: [1.9519] };
const longOf = kind => (REC[kind] || {}).long || LOOPS[kind];
const VER = new URL(import.meta.url).search;
/* the three of one kind, or null while they are on their way */
function tapes(ctx, kind) { const K = store(ctx), key = 'r' + kind; if (K[key] !== undefined) return K[key]; K[key] = null; Promise.all(longOf(kind).map((_, n) => n + 1).map(i => fetch(new URL('assets/sfx/e-ride-' + kind + '-' + i + '.mp3' + VER, import.meta.url)).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)))).then(L => { K[key] = L; }, () => { K[key] = false; }); return null; }
const ROWS = [1, 2.35, 5.2], KEEP = new WeakMap();
const store = ctx => { let k = KEEP.get(ctx); if (!k) KEEP.set(ctx, k = {}); return k; };
const h1 = n => { const y = Math.sin(n * 127.1 + 311.7) * 43758.5453; return y - Math.floor(y); };
/* every stroke of one row rings the same, only louder or softer: the ring is worked out once and laid down at each stroke. Worked out anew for every one of them it held the page for
   half a second as one got into a car on a slow laptop (2 Jan 2027) */
function beats(ctx, kind, row) {
  const K = store(ctx), key = kind + row; if (K[key]) return K[key]; const E = ENG[kind], hz = E.fire[0] * ROWS[row], p = E.pat.length, n = Math.max(p, Math.round(hz * 1.3 / p) * p), len = Math.round(n / hz * RATE), b = ctx.createBuffer(1, len, RATE), d = b.getChannelData(0), even = row / 2.6, up = 1 + .10 * row, short = 1 / (1 + row * .35);
  const rings = E.body.map(([f, ring, loud]) => { const w = 2 * Math.PI * f * up / RATE, m = Math.min(len, Math.round(ring * short * RATE * 5)), R = new Float32Array(m); for (let k = 0; k < m; k++) R[k] = loud * Math.exp(-k / (ring * short * RATE)) * Math.min(1, k / 14) * Math.sin(w * k * (1 + .35 * Math.exp(-k / 90))); return R; }), fade = Float32Array.from({ length: 150 }, (_, k) => .20 * Math.exp(-k / 46));
  for (let i = 0; i < n; i++) { const at = (i + E.late[i % p] * (1 - even)) / hz, g = (E.pat[i % p] * (1 - even) + .78 * even) * (.93 + .14 * h1(i + row * 50)), k0 = Math.round(at * RATE); for (const R of rings) for (let k = 0, p = (k0 + len) % len; k < R.length; k++) { d[p] += g * R[k]; if (++p === len) p = 0; } for (let k = 0; k < 150; k++) d[(k0 + k + len) % len] += g * (h1(i * 999 + k) * 2 - 1) * fade[k]; }
  let top = 0; for (const x of d) top = Math.max(top, Math.abs(x)); for (let i = 0; i < len; i++) d[i] = Math.tanh(d[i] / top * 1.7) * .62; return K[key] = b;
}
/* noise that never repeats to the ear: soft for wind, with little stones in it for wheels */
function grit(ctx, stones) { const K = store(ctx), key = 'n' + stones; if (K[key]) return K[key]; const len = RATE * 3, b = ctx.createBuffer(1, len, RATE), d = b.getChannelData(0); let y = 0; for (let i = 0; i < len; i++) { const x = Math.random() * 2 - 1; y += (x - y) * .55; d[i] = y * .5; } if (stones) for (let s = 0; s < 260; s++) { const at = Math.floor(Math.random() * len), g = .25 + Math.random() * .75; for (let k = 0; k < 120; k++) d[(at + k) % len] += g * (Math.random() * 2 - 1) * Math.exp(-k / 22) * .8; } for (let i = 0; i < 400; i++) { const k = i / 400; d[i] = d[i] * Math.sqrt(k) + d[len - 400 + i] * Math.sqrt(1 - k); } const c = ctx.createBuffer(1, len - 400, RATE); c.getChannelData(0).set(d.subarray(0, len - 400)); return K[key] = c; }

const ROLL = { road: [.55, 1], stone: [1, 1.1], wood: [1, .72], sand: [.55, .42], grass: [.42, .5], snow: [.34, .40], water: [.7, .8], air: [0, 1], off: [0, 1] };
/* one ride's voice */
class Voice {
  constructor(L, kind, t, real) {
    this.may = !!real; this.real = real && REC[kind]; const c = this.c = L.ctx; this.kind = kind; this.out = c.createGain(); this.out.gain.value = 0; this.out.connect(L.out); this.S = []; this.rev = 0; this.gear = 0; this.kick = 0; this.last = t;
    const src = (b, to) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(to); s.start(t, Math.random() * b.duration * .9); this.S.push(s); return { s, g }; }, filter = (type, f, q) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; x.connect(this.out); return x; };
    this.src = src;
    if (ENG[kind]) { this.f = filter('lowpass', 600, .5); this.g1 = c.createGain(); this.g1.connect(this.f); this.rows = [0, 1, 2].map(i => src(beats(c, kind, i), this.g1)); }
    if (kind === 'hoverboard') { this.f = filter('lowpass', 900, .5); this.hum = [98, 146.83, 293.66, 392].map((hz, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = i < 2 ? 'sawtooth' : 'triangle'; o.frequency.value = hz; o.detune.value = [-4, 5, 7, -6][i]; g.gain.value = [.046, .030, .050, .024][i]; o.connect(g); g.connect(this.f); o.start(t); this.S.push(o); return { o, g, hz }; }); }
    this.nf = filter('bandpass', 700, kind === 'glider' ? .6 : .7); this.n = src(grit(c, kind === 'glider' || kind === 'hoverboard' ? 0 : 1), this.nf);
    if (kind === 'glider') { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 7.3; g.gain.value = 0; o.connect(g); g.connect(this.n.g.gain); o.start(t); this.S.push(o); this.flap = { o, g }; }
  }
  to(p, x, t, k = .06) { p.setTargetAtTime(x, t, k); }
  /* the recorded ones take over, softly */
  taped(t) { const B = this.real && tapes(this.c, this.kind); if (!B) return; const c = this.c, R = this.real; this.tapes = null; this.f2 = c.createBiquadFilter(); this.f2.type = 'lowpass'; this.f2.frequency.value = R.bright[0]; this.f2.Q.value = .4; const g = c.createGain(); g.gain.value = 0; this.f2.connect(g); g.connect(this.out); this.tapes = B.map((b, i) => { const q = this.src(b, this.f2); q.s.loopStart = .26; q.s.loopEnd = .26 + R.long[i]; return q; }); this.to(g.gain, 1, t, .12); this.to(this.g1.gain, 0, t, .12); const old = this.rows; setTimeout(() => { for (const q of old) try { q.s.stop(); } catch (e) {} }, 1500); }
  /* the others: loops beside what is worked out, which steps back (this.m, 1 to 0) */
  loops(t) { if (!this.may || this.L) return !!this.L; const B = tapes(this.c, this.kind); if (!B) return false; this.L = B.map((b, i) => { const q = this.src(b, this.out); q.s.loopStart = .26; q.s.loopEnd = .26 + longOf(this.kind)[i]; return q; }); return true; }
  /* water under it, whatever it is */
  wet(h, v, t) { const on = h.ground === 'water' && h.h < 1 && v > .4; if (!this.W) { if (!on || !this.may) return false; const B = tapes(this.c, 'water'); if (!B) return false; const q = this.W = this.src(B[0], this.out); q.s.loopStart = .26; q.s.loopEnd = .26 + LOOPS.water[0]; } const f = clamp(v / 9, 0, 1.2); this.to(this.W.g.gain, on ? .05 + .44 * f : 0, t, on ? .09 : .16); this.to(this.W.s.playbackRate, .82 + .34 * f, t, .1); return true; }
  frame(h, t, loud) {
    const dt = clamp(t - this.last, .01, .3), v = Math.abs(h.v) * (PACE[this.kind] || 1), th = clamp(h.go || 0, 0, 1), G = ROLL[h.ground] || ROLL.road, mine = h.me; this.last = t; const near = mine ? 1 : Math.max(0, 1 / (1 + (h.far / 7) ** 2) - .025) * .9, passing = this.far == null || mine ? 0 : clamp((h.far - this.far) / dt, -16, 16); this.far = h.far; const dop = 1 - passing / 95; this.to(this.out.gain, near * loud, t, .09);
    if (this.rows) {
      if (this.real && !this.tapes) this.taped(t); const E = ENG[this.kind], g = E.gears, n = g.length; if (this.gear < n - 1 && v > g[this.gear] * .97) { this.gear++; this.rev -= .16; } else if (this.gear > 0 && v < g[this.gear - 1] * .78) this.gear--;
      const lo = this.gear ? .22 : 0, want = lo + (1 - lo) * clamp(v / g[this.gear], 0, 1) * (.74 + .26 * (this.gear + 1) / n) + th * (v < 1 ? .16 : .05) + this.kick; this.kick *= Math.exp(-dt / .16); this.rev += (want - this.rev) * (1 - Math.exp(-dt / (want > this.rev ? .10 : .16))); const r = clamp(this.rev, 0, 1.1), hz = E.fire[0] * Math.pow(E.fire[1] / E.fire[0], r), x = Math.log(hz / E.fire[0] / ROWS[0]) / Math.log(2.28);      // where between the three rows
      this.rows.forEach((q, i) => { const w = clamp(1 - Math.abs(clamp(x, 0, 2) - i), 0, 1); this.to(q.s.playbackRate, hz * dop / (E.fire[0] * ROWS[i]), t, .035); this.to(q.g.gain, Math.sqrt(w) * E.vol * (.52 + .30 * r + .34 * th), t, .05); }); this.to(this.f.frequency, E.open[0] + (E.open[1] - E.open[0]) * clamp(.16 + th * .5 + r * .42, 0, 1), t, .07);
      if (this.tapes) { const R = this.real, z = R.fire[0] * Math.pow(R.fire[1] / R.fire[0], r), L = R.hz.map(Math.log), y = clamp(Math.log(z), L[0], L[2]), i = y > L[1] ? 1 : 0, u = (y - L[i]) / (L[i + 1] - L[i]), W = [0, 0, 0]; W[i] = Math.cos(u * Math.PI / 2); W[i + 1] = Math.sin(u * Math.PI / 2);
        this.tapes.forEach((q, k) => { this.to(q.s.playbackRate, z * dop / R.hz[k], t, .035); this.to(q.g.gain, W[k] * R.vol * (.50 + .26 * r + .38 * th), t, .05); }); this.to(this.f2.frequency, R.bright[0] + (R.bright[1] - R.bright[0]) * clamp(.10 + th * .55 + r * .40, 0, 1), t, .07); }
      const wet = this.wet(h, v, t), rough = { sand: .5, grass: .30, snow: .32, water: .7, stone: .16, wood: .24, road: .10 }[h.ground] || 0, slip = h.slip || 0; this.to(this.n.g.gain, (wet && h.ground === 'water' ? .1 : rough) * clamp(v / 9, 0, 1) * .34 + slip * .13, t, slip ? .04 : .1); this.to(this.nf.frequency, slip > .3 ? 1750 : { sand: 1500, snow: 1100, grass: 800, wood: 420, water: 1900 }[h.ground] || 950, t, .1); this.to(this.n.s.playbackRate, .7 + v / 22, t, .1);
    } else if (this.kind === 'hoverboard') { const u = 1 + v / 7.6 * .34 + th * .05, R = this.loops(t), wet = this.wet(h, v, t), f = clamp(v / 9, 0, 1.1); if (R) { this.to(this.L[0].s.playbackRate, u * dop, t, .14); this.to(this.L[0].g.gain, .19 - .05 * f, t, .12); this.to(this.L[1].s.playbackRate, u * dop, t, .14); this.to(this.L[1].g.gain, .006 + .15 * f + th * .03, t, .12); if (!this.hush) { this.hush = 1; for (const q of this.hum) this.to(q.g.gain, 0, t, .15); } } for (const q of this.hum) this.to(q.o.frequency, q.hz * u * dop, t, .14); this.to(this.f.frequency, 620 + v * 130 + th * 300, t, .12); this.to(this.n.g.gain, clamp(v / 8, 0, 1.3) * (h.ground === 'water' && !wet ? .42 : R ? .13 : .22), t, .15); this.to(this.nf.frequency, (h.ground === 'water' ? 1300 : 700) + v * 110, t, .15); }
    else if (this.kind === 'skateboard') { const R = this.loops(t), f = clamp(v / 7.6, 0, 1.2);
      /* electric: the hoverboard's hum, deeper and very soft, and the wind one rides into (the glider's), louder the faster */
      if (this.may && !this.E) { const A = tapes(this.c, 'hoverboard'), B = tapes(this.c, 'glider'); if (A && B) { this.E = [this.src(A[0], this.out), this.src(B[0], this.out)]; this.E.forEach((q, i) => { q.s.loopStart = .26; q.s.loopEnd = .26 + LOOPS[i ? 'glider' : 'hoverboard'][0]; }); } } if (this.E) { this.to(this.E[0].s.playbackRate, (.62 + .34 * f + th * .03) * dop, t, .12); this.to(this.E[0].g.gain, .03 + .05 * f + th * .025, t, .12); this.to(this.E[1].s.playbackRate, .86 + .30 * f, t, .3); this.to(this.E[1].g.gain, .16 * f * f, t, .3); }
      const  wet = this.wet(h, v, t), g = h.ground, on = clamp(v / 6, 0, 1.5) ** .8; if (R) { const soft = { sand: .22, grass: .24, snow: .16, water: 0, air: 0, off: 0 }[g], a = soft != null ? soft : g === 'stone' || g === 'wood' ? .10 : .95, b = g === 'stone' ? .80 : g === 'wood' ? .55 : 0, r = clamp((.62 + v / 13) * (g === 'wood' ? .80 : 1), .55, 1.7), k = G[0] ? .06 : .025; this.to(this.L[0].g.gain, a * on * .6, t, k); this.to(this.L[1].g.gain, b * on * .6, t, k); this.to(this.L[0].s.playbackRate, r * dop, t, .07); this.to(this.L[1].s.playbackRate, r * dop, t, .07); this.to(this.n.g.gain, (h.slip || 0) * .20 + (/sand|grass|snow/.test(g) ? .16 * on : g === 'water' && !wet ? .3 * on : 0), t, .05); } else this.to(this.n.g.gain, G[0] * Math.pow(clamp(v / 6, 0, 1.6), .8) * .62 + (h.slip || 0) * .16, t, G[0] ? .05 : .02); this.to(this.nf.frequency, (430 + v * 75) * G[1], t, .07); this.to(this.n.s.playbackRate, .55 + v / 8, t, .07); }
    else { const up = h.h > .1, R = this.loops(t), f = clamp(v / 11, 0, 1.1); this.wet(h, v, t); if (R) { this.to(this.L[0].g.gain, up ? .12 + .24 * f : .05 * f, t, .3); this.to(this.L[0].s.playbackRate, .80 + .32 * f, t, .3); } this.to(this.n.g.gain, (up ? .20 + clamp(v / 11, 0, 1) * .20 : clamp(v / 6, 0, 1) * .05) * (R ? .22 : 1), t, .3); this.to(this.nf.frequency, 420 + v * 62, t, .3); this.to(this.flap.g.gain, up ? .035 + clamp(v / 11, 0, 1) * .05 + (h.beat || 0) * .16 : 0, t, h.beat ? .08 : .3); this.to(this.flap.o.frequency, h.beat > .2 ? (7 + 8 * h.beat) / 6.2832 : 5.2 + v * .28, t, h.beat ? .08 : .3); /* a bird's own beat is heard, one soft stroke each */ }
  }
  end(t) { this.to(this.out.gain, 0, t, .07); for (const s of this.S) s.stop(t + .5); setTimeout(() => { try { this.out.disconnect(); } catch (e) {} }, 900); }
}
/* fetched ahead, for whoever is about to ride */
export const fetchTapes = (ctx, kind) => REAL && longOf(kind) ? tapes(ctx, kind) : null;
export function voices(o) {
  const M = new Map(), most = o.most || 3, real = o.real != null ? o.real : REAL; const clear = t => { for (const v of M.values()) v.end(t); M.clear(); }; let was = null;
  return {
    on: M,
    frame(L0, t0) { const L = o.line(); if (!L) { if (was) clear(was.ctx.currentTime); was = null; return; } was = L; const t = t0 ?? L.ctx.currentTime, H = L0.filter(h => h.me || h.far < 38).slice(0, most), keep = new Set(); for (const h of H) { const key = h.id; keep.add(key); let v = M.get(key); if (v && v.kind !== h.kind) { v.end(t); v = null; } if (!v) M.set(key, v = new Voice(L, h.kind, t, real)); v.frame(h, t, h.me ? 1 : .8); } for (const [k, v] of M) if (!keep.has(k)) { v.end(t); M.delete(k); } },
    blip(id) { const v = M.get(id); if (v) { v.kick = .34; setTimeout(() => { v.kick = .42; }, 260); } }, end() { if (was) clear(was.ctx.currentTime); }
  };
}
/* what rides() tells (happened), as a sound: Kenney's hits (sfx.js). Whoever only hears it from elsewhere hears it softer */
const HITS = { bump: 'rideBump', knock: 'rideKnock', wall: 'rideKnock',  land: 'rideThump', thump: 'rideThump', on: 'rideOn', off: 'rideOff', call: 'rideCall', open: 'rideOpen', fold: 'rideOff', splash: 'rideSplash' };
export const NAMES = [...new Set(Object.values(HITS)), 'walkOut'];
export function hit(what, x = {}) { const F = window.TPSfx; if (!F) return; if (what === 'step') { F.play('walkOut', { soft: true }); return; } if (what === 'came') { F.play(ENG[x.kind] ? 'rideCame' : 'rideCall'); return; } if (what === 'push' || what === 'boost') { F.play('raceBoost', { level: what === 'boost' ? 1 : x.n + 1 }); return; } if (what === 'spark') { F.play('raceGift', { soft: x.n < 2 }); return; } if (what === 'hop') { F.play('mvJump', { soft: true }); return; } if (what === 'spin') { F.play('mvLeap'); return; } if (what === 'float') { F.play('mvJump3', { soft: true }); return; } if (what === 'down') { F.play('rideThump', { soft: true }); return; } if (HITS[what]) F.play(HITS[what], { soft: !x.mine && !/^(on|off|call)$/.test(what) || (what === 'knock' || what === 'wall') && x.v < 2.5 || what === 'thump' && x.v < 3.4 }); }
