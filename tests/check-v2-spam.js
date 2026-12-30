// tests/check-v2-spam.js · the special button tapped on and on, ten times a second for a minute, by each of the ten (move-core.js, own(); ride-core.js, trick(); the owner, 30 December 2026: "so I can spam
// "spring" or "zigzag" etc. And if I spam it make it do something e.g. f they're already in mid air it's just the mid air dive").
// Fails when: a tap does nothing at once; somebody gains height without end, gets into a wall, stays stuck, or never comes down again; tapped faster than there are pictures some are lost; the others see somebody
// elsewhere than they are; a bird in flight climbs by it, or is faster than wings are.   node tests/check-v2-spam.js   (SAY=1: what each of them did)
"use strict";
const T = require("../move-core.js"), R = (require("../ride-core.js"), globalThis.TPRide); let bad = 0, n = 0; const check = (name, ok, x) => { n++; if (!ok) { bad++; console.log("FAIL  " + name + (x === undefined ? "" : "\n      " + JSON.stringify(x).slice(0, 900))); } };
const WHO = ["roo", "wally", "koda", "wommy", "koki", "kiki", "maggie", "finn"], sin = Math.sin, box = (x, z, a, b, c, d) => x > a && x < b && z > c && z < d;
/* the places: open grass, a flat roof eight metres up, a lake, a slope, a yard between two walls, planks */
const PLACES = {
  ground: { h: () => 0, kind: () => "grass" }, roof: { h: (x, z) => box(x, z, -5, 5, -5, 5) ? 8 : 0, kind: (x, z, y) => y > 7 ? "roof" : "grass", y: 8, most: 14.7 }, lake: { h: () => -8, kind: () => "water", sea: () => 0, y: -1, most: 6 },
  slope: { h: x => Math.max(-20, Math.min(20, x * .55)), kind: () => "grass", most: 27 }, walls: { h: (x, z) => x > 2 || x < -2 ? 12 : 0, kind: (x, z, y) => y > 11 ? "roof" : "grass", most: 18.7 }, trees: { h: (x, z) => Math.hypot(((x % 9) + 13.5) % 9 - 4.5, ((z % 9) + 13.5) % 9 - 4.5) < .6 ? 7 : 0, kind: (x, z, y) => y > 6 ? "leaves" : "grass", most: 13.7 }, planks: { h: () => 0, kind: () => "wood" } };
const G_ = P => ({ floor: (x, z, y) => { const h = P.h(x, z); return h <= y + .01 ? h : P.low == null && P.sea == null ? 0 : h; }, wall: P.h, kind: P.kind, sea: P.sea || (() => null), out: () => false, bed: P.sea ? () => -8 : undefined, level: () => 0 });
G_.slope = 1; const WAYS = { stands: () => [0, 0], runs: t => [sin(t * .7), Math.cos(t * .7)], pushes: () => [1, 0], turns: t => [sin(t * 5), Math.cos(t * 3)] }, say = {};
for (const who of WHO) for (const [pl, P] of Object.entries(PLACES)) for (const [w, f] of Object.entries(WAYS)) {
  const G = G_(P); if (pl === "slope") G.floor = (x, z) => P.h(x, z); const s = T.start(pl === "trees" ? 4.5 : 0, P.y || 0, 0, .3); s.who = who; s.fin = !!T.FINS[who]; if (pl === "lake") { s.mode = "swim"; s.on = false; }
  let top = -99, idle = 0, taps = 0, in_ = 0, far = 0, L = {}, since = 9, odd = 0, wild = 0, odd_ = 0; const dt = 1 / 60; let ghost = null, next = 200;
  for (let i = 0; i < 3600; i++) { const t = i * dt, d = f(t), tap = i % 6 === 0; if (tap) { if (taps && since > 1) { if (++odd_ > 1) idle++; } else odd_ = 0; taps++; s.tap = Math.min(4, s.tap + 1); since = 9; }
    const down = i % 6 < 3, I = { x: d[0], z: d[1], run: true, down: false, own: down }; T.step(s, I, G, dt); for (const e of s.did) { if (e[0] !== "land" && e[0] !== "splash") since = 0; L[e[0]] = (L[e[0]] || 0) + 1; }
    if (since === 9 && /^(dig|crouch|nap)$/.test(s.mode)) since = 1; top = Math.max(top, s.y); if (![s.x, s.y, s.z, s.vx, s.vz, s.vy].every(isFinite)) { wild = 1; break; } if (!/^(dig|climb|ledge|over|nap)$/.test(s.mode) && P.h(s.x, s.z) > s.y + 1.2) in_++;
    if (i === next) { const m = T.read(T.write(s, 1.7e12 + i * 1000 / 60, I)); if (!m) odd++; else ghost = T.seen(m, G); } if (ghost && i === next + 5) { const g = ghost.at(1.7e12 + i * 1000 / 60); far = Math.max(far, T.off(g, s)); ghost = null; next += 37; } }
  const y0 = top; for (let i = 0; i < 480 && !wild; i++) T.step(s, { x: 0, z: 0, own: false }, G, dt); const tag = who + ", " + pl + ", " + w, calm = /^(ground|swim|nap|climb|slide)$/.test(s.mode);
  (say[who] = say[who] || {})[pl] = Object.assign(say[who][pl] || {}, L); check(tag + ": each tap does something at once, or, just above the ground, as they land", idle <= 2, [idle, taps, L]); check(tag + ": no height without end", y0 <= (P.most || 6.8), y0); check(tag + ": never in a wall, never lost", !in_ && !wild, [in_, wild]);
  check(tag + ": friends see the same", !odd && far < 1.7, [odd, far]); check(tag + ": down again and free as soon as they stop", calm, s.mode); }
if (process.env.SAY) for (const k in say) console.log(k, JSON.stringify(say[k]));
/* tapped faster than there are pictures: ten pictures a second, one tap in each */
{ const G = G_(PLACES.ground), s = T.start(0, 0, 0, 0); s.who = "wally"; let k = 0; for (let i = 0; i < 100; i++) { s.tap = Math.min(4, s.tap + 1); for (let j = 0; j < 6; j++) { T.step(s, { x: 0, z: 0, own: false }, G, 1 / 60); k += s.did.filter(e => e[0] !== "land").length; } } check("not one of them is lost", k > 95, k); }
/* in flight */
for (const [who, kind] of [["koki", "loop"], ["kiki", "swoop"], ["maggie", "glide"]]) { const G = { y: () => 0, clear: () => true, kind: () => "grass", sky: 40 }, s = Object.assign(R.start("wings", 0, 0, 0, 0), { air: true, alt: 20, h: 20, v: 6, sp: 6, gam: 0, fl: 4, vy: 0, puff: 3 }); let top = 0, quick = 0, none = 0, taps = 0, L = 0, end = 20;
  for (let i = 0; i < 3600 && s.air; i++) { if (i % 6 === 0) { taps++; if (!R.trick(s, who, G)) none++; } R.step(s, { go: 1 }, G, 1 / 60); if (s.news) { L++; s.news = false; } top = Math.max(top, s.alt); quick = Math.max(quick, s.v); end = s.alt; }
  check(who + " in flight: every tap is taken", none <= 1, [none, taps]); check(who + " in flight: no height comes of it, and nothing faster than wings", top < 24 && end < 20 && quick < 13, [top, end, quick]); check(who + " in flight: the others hear of it three times a second at most", L / (taps / 10) < 3.2, L / (taps / 10));
  const m = R.read(R.write(R.told(Object.assign(R.start("wings", 0, 0, 0, 0), { air: true, alt: 20, h: 20, v: 6, sp: 6, trick: { k: "d", t: .1, v: 7, a: 1.7 } }), 1.7e12))); check(who + ": the dive goes over the wire", !!m && m.tr === "d", m); }
console.log(bad ? `check-v2-spam: ${bad} of ${n} FAILED` : `check-v2-spam: all ${n} passed`); process.exit(bad ? 1 : 0);
