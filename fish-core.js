/* fish-core.js — v2.720.0 · fishing in the world of 13 Pages: everything that decides, without a page
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "Maybe allow them to fish as well. And if they fish and they manage to catch a fish after like playing a little mini game where
   they have to tug a fish, then they have to recite a random verse in Revelation, and that verse will be in 20% hidden, stamp the word style"; "six shells";
   "you can catch 10 a day". Nobody loses: a fish that pulls too hard only gets some line back, and one that swims off comes again.

   ALL NUMBERS stand in N. What a day allows and what is paid is kept in shells.js (P.fish, P.fishDay), because shells are given there and nowhere else.
     TPFish.write(m) / read(line)   what somebody is doing with their rod, one short line, sent only when that changes:
          { k, t, x, z, s, f }   k: c thrown at t, the float comes down at x, z · h a fish is on · g it is out of the water · y kept · n it swims off · e packed up
                                 s: a number all waits and pulls are worked out from, the same on every page   f: which fish
     TPFish.waits(s, mood)          when it nibbles and when it bites, ms after the float has come down
     TPFish.pull(s, i)              the pulls of this fish: calm for so long, then it darts for so long
     TPFish.tug(s, f, easy)         the little game: T.step(dt, held) → T { left 1..0, strain 0..1, dart, warn, slips, done }
     TPFish.water(place)            which waters there are        TPFish.pick(place, s, hour) the fish that bites
     TPFish.gather(place, G, now)   where the fish gather just now (only a boat's driver is shown it)   TPFish.good(…, x, z)
     TPFish.throwAt(G, x, z, q)     where a float can go from here, or null: no water near enough
   Checked by tests/check-v2-fish.js. */
(function(root){
"use strict";
//__FISH_START__
var N = {
  hide: 20,                         // so many of a hundred words of the verse are hidden
  throw_: [3.6, 7.2],               // metres a float flies, the least and the most
  fly: 850,                         // ms in the air
  wait: [4200, 9500], rich: [1600, 3800],      // until it bites: anywhere, and where the fish gather
  hook: 3200,                       // ms one has to press once it bites
  reel: 5.6,                        // seconds of winding in, without the pulls
  calm: [1.5, 2.7], dart: [.75, 1.25], warn: .42,      // seconds: it rests, it pulls, and it shows so much before that it is going to
  snap: .62,                        // seconds one can hold against a pull before the line slips
  slip: .24,                        // so much of the way it gets back then
  tires: .22,                       // and each time it slips the fish is a little more tired, so whoever is slow brings it in as well
  long: 15,                         // after so many seconds it tires by itself, more and more
  spots: 3, spotFor: 20 * 60000, spotWide: 7      // where they gather: so many places in a water, for so long, so wide (metres)
};
/* the fish: which water, how hard it pulls (1: usual), how large in cm, how often it comes. Their shapes: tools/blender/fish */
var FISH = {
  ribbon:   { of: "river", pull: .9,  cm: [28, 46], often: 4, en: "Ribbon tail",   ko: "리본꼬리" },
  pebble:   { of: "river", pull: 1,   cm: [18, 34], often: 4, en: "Pebbleback",    ko: "조약돌고기" },
  whiskers: { of: "river", pull: 1.3, cm: [52, 96], often: 2, named: 1, en: "Old Whiskers",  ko: "수염 할아버지" },
  /* new ones only at the end of this list: a line tells a fish by its place in it. night: only while it is dark */
  coral:    { of: "sea", pull: 1,   cm: [20, 38], often: 4, en: "Coralback",   ko: "산호등고기" },
  stripe:   { of: "sea", pull: .9,  cm: [18, 32], often: 4, en: "Bluestripe",  ko: "파란줄고기" },
  beaky:    { of: "sea", pull: 1.1, cm: [30, 58], often: 3, en: "Reef parrot", ko: "산호앵무" },
  hump:     { of: "sea", pull: 1.4, cm: [90, 160], often: 1, named: 1, en: "Grandpa Reef", ko: "산호 할아버지" },
  lantern:  { of: "sea", pull: 1,   cm: [16, 30], often: 6, night: 1, en: "Lanternfin", ko: "등불고기" },
  reed:     { of: "lake", pull: 1.1, cm: [34, 72], often: 4, en: "Reed dart",   ko: "갈대고기" },
  copper:   { of: "lake", pull: 1.2, cm: [36, 80], often: 4, en: "Copper carp", ko: "구리잉어" },
  star:     { of: "lake", pull: 1,  cm: [22, 40], often: 4, night: 1, en: "Starback", ko: "별등고기" },
  dust:     { of: "spring", pull: .9, cm: [10, 22], often: 4, en: "Red dust perch", ko: "붉은흙고기" },
  opal:     { of: "spring", pull: 1, cm: [14, 26], often: 2, en: "Opal fish", ko: "오팔고기" },
  moon:     { of: "river", pull: 1, cm: [24, 44], often: 5, night: 1, en: "Moonfin", ko: "달빛고기" }
};
var LIST = Object.keys(FISH), PLACES = { village: "river", beach: "sea", camp: "lake", bridge: "sea", outback: "spring", lake: "lake" };
function rnd(s, i){ var h = (s ^ Math.imul(i + 1, 2654435761)) >>> 0; h = Math.imul(h ^ h >>> 15, 2246822519); h = Math.imul(h ^ h >>> 13, 3266489917); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function mix(a, u){ return a[0] + (a[1] - a[0]) * u; }
function hash(t){ var h = 2166136261; for (var i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; }
/* mood: "rich" where they gather, "john" on the right side of the boat (they come at once), "none" on the other one, or when something large has just gone by */
function waits(s, mood){ if (mood === "none") return { nibbles: [], bite: Infinity, gone: Infinity }; if (mood === "john"){ var q = 500 + 600 * rnd(s, 1); return { nibbles: [], bite: q, gone: q + N.hook }; } var good = mood === "rich" || mood === true, end = mix(good ? N.rich : N.wait, rnd(s, 1)), n = good ? 1 : 1 + Math.floor(rnd(s, 2) * 2.2), L = []; for (var i = 0; i < n; i++) L.push(end * (.35 + .5 * (i + rnd(s, 5 + i) * .7) / n)); return { nibbles: L, bite: end, gone: end + N.hook }; }
function pull(s, i){ return { calm: mix(N.calm, rnd(s, 40 + i * 3)), dart: mix(N.dart, rnd(s, 41 + i * 3)), side: rnd(s, 42 + i * 3) < .5 ? -1 : 1 }; }
/* The tug. Winding in while it rests brings it closer. While it pulls, let go; whoever holds on feels the line strain, and after a good half second it slips and the
   fish gets some of the way back. That is all that can happen. easy: one press, and the hands do the rest by themselves (for whoever can't hold and let go) */
function tug(s, f, easy){
  var F = FISH[f] || { pull: 1 }, i = 0, p = pull(s, 0), at = 0, T = { left: 1, strain: 0, dart: false, warn: false, side: p.side, slips: 0, done: false, t: 0, easy: !!easy, held: false, i: 0 };
  function go(dt, held){
    T.t += dt; at += dt; var calm = p.calm / Math.sqrt(F.pull);
    if (at >= calm + p.dart * F.pull){ at -= calm + p.dart * F.pull; p = pull(s, ++i); T.side = p.side; T.i = i; calm = p.calm / Math.sqrt(F.pull); }
    T.dart = at >= calm; T.warn = !T.dart && calm - at < N.warn; if (T.easy) held = !T.dart && !T.warn; T.held = held;
    if (T.dart){
      if (held){ T.strain += dt / (N.snap + T.slips * N.tires); T.left = Math.min(1, T.left + dt * .10); if (T.strain >= 1){ T.strain = .35; T.slips++; T.left = Math.min(1, T.left + N.slip / Math.sqrt(T.slips)); } }
      else { T.strain = Math.max(0, T.strain - dt * .9); T.left = Math.min(1, T.left + dt * .035); }
    } else { T.strain = Math.max(0, T.strain - dt * (held ? .5 : 1.4)); T.left += held ? -dt * (1 + Math.max(0, T.t - N.long) / 6) / (N.reel * (.7 + .3 * F.pull)) : dt * .01; if (T.left > 1) T.left = 1; if (T.left <= 0){ T.left = 0; T.done = true; } }
  }
  T.step = function(dt, held){ for (var n = Math.ceil(dt / .02), k = 0; k < n && !T.done; k++) go(dt / n, held); return T; };
  return T;
}
/* what somebody else sees of a tug: about how far it is, from the moment it was on */
function seen(s, f, ms){ var T = tug(s, f, true), t = Math.min(ms / 1000, 25); T.step(t, true); return T; }
function pick(of, s, night){ var L = LIST.filter(function(k){ return FISH[k].of === of && (!FISH[k].night || night); }), all = L.reduce(function(n, k){ return n + FISH[k].often; }, 0), u = rnd(s, 3) * all; for (var i = 0; i < L.length; i++) if ((u -= FISH[L[i]].often) < 0) return L[i]; return L[0] || ""; }
function cm(f, s){ var F = FISH[f]; return F ? Math.round(mix(F.cm, Math.pow(rnd(s, 9), 1.4))) : 0; }
/* ── where ── G: the place's ground (WORLD.md): kind(x, z) "water" and not free: deep enough */
function deep(G, x, z){ return G.kind(x, z) === "water" && (G.deep ? G.deep(x, z) : !G.free(x, z)); }
/* the line on its way: through no wall and under no roof (G.top(x, z): how high the highest thing there is, leaves apart; G.y: whose hands hold the rod, how high they stand), over no boat (G.boat(x, z): metres to the next one), and once it is over the water over nothing else either, a jetty's posts for one */
function open(G, x, z, X, Z, y){ if (!G.top) y = undefined; var n = Math.max(2, Math.ceil(Math.hypot(X - x, Z - z) / .3)), wet = false; for (var i = 1; i <= n; i++){ var a = x + (X - x) * i / n, b = z + (Z - z) * i / n; if (G.boat && G.boat(a, b) < .5 || y !== undefined && !wet && G.top(a, b) > y + 1.45 - .2 * i / n) return false; if (deep(G, a, b)) wet = true; else if (wet) return false; if (wet && i > n * .4 && (!deep(G, a + .4, b) || !deep(G, a - .4, b) || !deep(G, a, b + .4) || !deep(G, a, b - .4))) return false; } return true; }
function throwAt(G, x, z, q, far, y){
  var best = null, want = far || 5.6;
  for (var i = 0; i < 9; i++){ var a = q + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .26; for (var d = N.throw_[0]; d <= N.throw_[1]; d += .4){ var X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (!deep(G, X, Z) || !deep(G, X + .7, Z) || !deep(G, X - .7, Z) || !deep(G, X, Z + .7) || !deep(G, X, Z - .7)) continue; var bad = Math.abs(d - want) + Math.ceil(i / 2) * .7 + (open(G, x, z, X, Z, y) ? 0 : 9); if (!best || bad < best.bad) best = { x: X, z: Z, q: a, d: d, bad: bad }; } if (best && best.bad < 9 && i > 2) break; }
  return best;
}
/* may one fish from here, and which way: the nearest water, looked for all round, first where one is looking. y: how high one stands; with it nobody fishes in a house or under a roof (the owner, 2 Jan 2027: "shouldn't be able to fish while indoors"), from a boat it is left out */
function shore(G, x, z, q, y){ if (y !== undefined && G.roofed && G.roofed(x, z, y)) return null; for (var i = 0; i < 12; i++){ var a = (q || 0) + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 6, t = throwAt(G, x, z, a, 0, y); if (t && t.bad < 9) return t; } return null; }
function gather(place, G, now){ var L = [], slot = Math.floor(now / N.spotFor), w = G.w || { x: -56, z: -92, nx: 224, nz: 272, c: .5 }; for (var n = 0; n < N.spots; n++) for (var k = 0; k < 60; k++){ var s = hash(place + slot + "|" + n + "|" + k), x = w.x + rnd(s, 1) * w.nx * w.c, z = w.z + rnd(s, 2) * w.nz * w.c; if (deep(G, x, z) && deep(G, x + 2, z) && deep(G, x - 2, z) && deep(G, x, z + 2) && deep(G, x, z - 2) && L.every(function(e){ return Math.hypot(e[0] - x, e[1] - z) > N.spotWide * 1.6; })){ L.push([x, z]); break; } } return L; }
function good(L, x, z){ return L.some(function(e){ return Math.hypot(e[0] - x, e[1] - z) < N.spotWide; }); }
/* half an hour each, for everybody the same: night from the full hour, day from half past (the owner: "a day and night cycle. Which can also change what activities are available") */
function night(now){ return root.TPDay ? root.TPDay.now(now).dark /* the world's own clock, with the nights it leaves out (world-day.js) */ : Math.floor(now / 1800000) % 2 === 0; }
/* ── the other side ── John 21:6, the owner, 28 Dec 2026: "the fish aren't being caught on one side of the boat, so they'll have to fish on just the other side of the boat.
   Sometimes." Now and then, for so long, the same for everybody in that boat: which side has none (1: to the left of whoever looks ahead), or 0 */
var SIDE = { every: 8 * 60000, share: .24 };
function dry(boat, now){ var s = hash(boat + "|" + Math.floor(now / SIDE.every)); return rnd(s, 1) < SIDE.share ? rnd(s, 2) < .5 ? 1 : -1 : 0; }
/* ── the line ── "fc|<t>|x:z:s:f", places in tenths of a metre, the fish by its number in the list, or how the water is: "fc" thrown "fh" on the hook "fg" out "fy" kept
   "fn" swam off "fe" packed up. The world's own rule for what somebody does (square/rules) takes it as it is */
var KINDS = "chgyne", MOODS = { rich: "r", john: "j", none: "n" };
function write(m){ var f = m.k === "c" ? MOODS[m.mood] || "" : m.f ? LIST.indexOf(m.f).toString(36) : ""; return "f" + m.k + "|" + Math.round(m.t).toString(36) + (m.k === "e" ? "" : "|" + Math.round(m.x * 10) + ":" + Math.round(m.z * 10) + ":" + (m.s >>> 0).toString(36) + (f ? ":" + f : "")); }
function read(l){ var m = /^f([chgyne])\|([0-9a-z]{6,9})(?:\|(-?\d{1,5}):(-?\d{1,5}):([0-9a-z]{1,7})(?::([0-9a-z]))?)?$/.exec(typeof l === "string" && l.length < 60 ? l : ""), o; if (!m || m[1] !== "e" && m[3] === undefined) return null; if (m[1] === "e") return { k: "e", t: parseInt(m[2], 36) };
  o = { k: m[1], t: parseInt(m[2], 36), x: +m[3] / 10, z: +m[4] / 10, s: parseInt(m[5], 36) >>> 0, f: "", mood: "" }; if (m[1] === "c"){ for (var k in MOODS) if (MOODS[k] === m[6]) o.mood = k; } else if (m[6] !== undefined){ o.f = LIST[parseInt(m[6], 36)] || ""; if (!o.f) return null; } return o; }
var CORE = { N: N, FISH: FISH, LIST: LIST, PLACES: PLACES, KINDS: KINDS, rnd: rnd, waits: waits, pull: pull, tug: tug, seen: seen, pick: pick, cm: cm, deep: deep, throwAt: throwAt, shore: shore, open: open, gather: gather, good: good, write: write, read: read, night: night, dry: dry, SIDE: SIDE, water: function(p){ return PLACES[p] || ""; } };
//__FISH_END__
root.TPFish = CORE; if (typeof module !== "undefined") module.exports = CORE;
})(typeof window !== "undefined" ? window : globalThis);
