// v2.270.0: a car drives at its player's own pace and keeps rolling between words (the owner, 25 Dec 2026: "slower to not
// look like they're constantly stopping waiting for the finished word"), and who finishes first crosses first, however
// far back the car was ("animate their car like zooming past"). Types whole passages at 20, 40 and 80 words a minute in
// both languages, as the player's own screen and as everybody else's see it, and races ten to the line.
// Before: a car stood still 55% of the time at 20 words a minute, 27% at 40, 5% at 80.      node tests/check-v22700.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), rd = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8"), src = rd("race-motion.js"), rb = rd("race-bar.js"), r3 = rd("race3d.js"), fv = rd("fast-victorious.html"), st = rd("stamp.html");
const mk = () => { const c = {}; vm.runInNewContext(src + ";this.M = RaceMotion", c); return c.M; };
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
let seed = 5; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, N = () => Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(6.2832 * R());
const EN = "The revelation from Jesus Christ which God gave him to show his servants what must soon take place He made it known by sending his angel to his servant John who testifies to everything he saw that is the word of God and the testimony of Jesus Christ".split(" ");
const KO = "예수 그리스도의 계시라 이는 하나님이 그에게 주사 반드시 속히 될 일을 그 종들에게 보이시려고 그 천사를 그 종 요한에게 보내어 지시하신 것이라 요한은 하나님의 말씀과 예수 그리스도의 증거 곧 자기의 본 것을 다 증거하였느니라".split(" ");
// somebody typing: long words take longer, no two letters alike, now and then a moment to think
function typist(W, wpm, own){
  const L = W.map(w => w.length + 1 + (W[0] === KO[0] ? w.length : 0)), avg = L.reduce((a, b) => a + b) / L.length, per = 6e4 / wpm / avg, keys = [], done = [], ups = [];
  let t = 1500, sent = -1e9;
  W.forEach((w, i) => { if (R() < .08) t += 6e4 / wpm * .8 * R(); for (let c = 1; c <= L[i]; c++){ t += per * Math.exp(N() * .35 - .06); keys.push([t, c / L[i]]); } done.push(t); });
  done.forEach((d, i) => { if (own) return ups.push([d, i + 1]); const at = d - sent >= 700 ? d : sent + 720, l = ups[ups.length - 1]; if (l && l[2] === at) l[1] = i + 1; else { sent = at; ups.push([at + 60 + R() * 120, i + 1, at]); } });
  return { keys, done, ups };
}
[["EN", EN], ["KO", KO]].forEach(([lang, W]) => [20, 40, 80].forEach(wpm => [true, false].forEach(own => {
  let still = 0, all = 0, ahead = 0, back = 0;
  for (let g = 0; g < 4; g++){
    const M = mk(), n = W.length, o = { word: 1 / n }, E = typist(W, wpm, own); let u = 0, k = 0, was = 0, d = 0; M.set("a", 0, 0, o);
    for (let t = 0; t < E.done[n - 1]; t += 1000 / 60){
      while (u < E.ups.length && E.ups[u][0] <= t){ M.set("a", E.ups[u][1] / n, E.ups[u][0], o); u++; }
      if (own) while (k < E.keys.length && E.keys[k][0] <= t){ if (E.keys[k][1] < 1) M.type("a", E.keys[k][1], E.keys[k][0]); k++; }
      const m = M.at("a", t); if (m.x < was - 1e-9) back++; was = m.x; if (t < E.done[0] + 800) continue;
      all++; if (m.v < wpm / 60 / n * .12) still++; ahead = Math.max(ahead, m.x * n - (() => { while (d < n && E.done[d] <= t) d++; return d; })()); } }
  const who = lang + " " + wpm + " words a minute, " + (own ? "your own car" : "somebody else's");
  check(who + ": stands still " + (100 * still / all).toFixed(1) + "% of the time, at most 7", still / all < .07); check(who + ": never more than about a word too far (" + ahead.toFixed(2) + ")", ahead < 1.15); check(who + ": never backwards", !back); })));
// whoever really stops, stops
{ const M = mk(), o = { word: .02 }; M.set("a", 0, 0, o); for (let i = 1; i <= 10; i++) M.set("a", i * .02, i * 1500, o); M.at("a", 16000); const v = M.at("a", 19500).v, x = M.at("a", 25000).x; check("three seconds after the last word the car has all but rolled out", v < .02 / 1.5 * .15); check("and never makes up the next word", x < .22); }
// ten racers: the road tells who is ahead, and the line who was first
{ let inv = 0, wrong = 0, early = 0, late = 0, slow = 0;
  for (let g = 0; g < 8; g++){
    const M = mk(), n = 40 + Math.floor(R() * 90), o = { word: 1 / n }, W = Array.from({ length: n }, (_, i) => EN[i % EN.length]), C = [];
    for (let i = 0; i < 10; i++){ const E = typist(W, 20 + R() * 70, false), lim = R() < .3 ? Math.floor(n * (.3 + R() * .6)) : n, done = E.done[lim - 1] + 300 + R() * 2000; C.push({ id: "c" + i, ups: E.ups.filter(u => u[1] <= lim && u[0] < done), done, see: done + 60 + R() * 120, k: 0, p: 0 }); M.set("c" + i, 0, 0, o); }
    C[1].done = C[0].done + 80; C[0].see = C[0].done + 90; C[1].see = C[1].done + 90; C[1].ups = C[1].ups.filter(u => u[0] < C[1].done);   // a photo finish in every race
    const held = {}, order = [];
    for (let t = 0; t < Math.max(...C.map(c => c.see)) + 2500; t += 1000 / 60){
      C.forEach(c => { while (c.k < c.ups.length && c.ups[c.k][0] <= t){ c.p = c.ups[c.k][1]; M.set(c.id, c.p / n, c.ups[c.k][0], o); c.k++; } if (!c.f && c.see <= t){ c.f = 1; M.set(c.id, 1, c.see, { word: 1 / n, done: c.done }); } });
      const x = C.map(c => M.at(c.id, t).x), now = [];
      C.forEach((c, i) => { if (!c.f && x[i] >= .9999) early++; if (x[i] >= .9995 && !c.home){ c.home = 1; now.push(c); slow = Math.max(slow, t - c.see); } });
      now.sort((a, b) => a.done - b.done).forEach(c => { if (order.length && c.done < order[order.length - 1]) wrong++; order.push(c.done); });
      C.forEach((a, i) => C.forEach((b, j) => { if (i !== j && !a.f && !b.f && a.p < b.p && x[i] > x[j]) inv = Math.max(inv, held[i + "-" + j] = (held[i + "-" + j] || 0) + 16.7); else held[i + "-" + j] = 0; })); }
    late += order.length < 10; }
  check("nobody a word behind shows ahead for longer than half a second (" + Math.round(inv) + " ms)", inv <= 500);
  check("nobody crosses before they have finished", !early); check("the line is crossed in the order the players finished", !wrong && !late); check("and the first is there in about a second (" + Math.round(slow) + " ms)", slow <= 1100); }
{ const M = mk(), o = { word: .02 }; ["slow", "fast"].forEach(i => M.set(i, 0, 0, o)); M.set("fast", .9, 500, o); M.set("slow", .1, 500, o); M.at("slow", 6000); M.set("slow", 1, 6000, { word: .02, done: 6000 }); check("far back and finished: it streaks", M.at("slow", 6200).rush > .5); M.set("fast", 1, 6100, { word: .02, done: 6100 });
  let first = ""; for (let t = 6100; t < 8000; t += 16) ["fast", "slow"].forEach(i => { if (!first && M.at(i, t).x >= .9995) first = i; }); check("and it crosses first, though the other stood right before the line", first === "slow"); M.clear(); M.set("slow", 0, 9000, o); check("a new round starts on the line", M.at("slow", 9000).x === 0); M.set("in", 1, 9000, { done: 5 }); check("who was home when you came is home", M.at("in", 9000).x === 1); }
// both roads and both games
check("the words move the cars from one place, also while no road shows", /rrgRaceMove\(rows, total\);\n\s+if \(!rbSeen/.test(rb) && !/RaceMotion\.set/.test(r3) && !/motion\(\)\.set/.test(r3));
check("no push, puff or jolt at every word", !/kick/.test(rb) && !/this\.kick/.test(r3));
check("in 3D the cheer comes over the line", /this\.p >= 1 && m\.x > 0\.999/.test(r3) && /Math\.min\(r\.p, 0\.9999\)/.test(r3));
check("drivers look along the road, and at the screen only on the start line and once home", /const to = film \|\| !go && !this\.home \? 1 : 0;/.test(r3) && /if \(film\) film\.eyes\(this\); else this\.who\.lookAt\(this\.sight\(/.test(r3) && /road\.at\(this\.x \+ 9/.test(r3) && !/lookAt\(\(grid \? gcam : camera\)\.position\)/.test(r3));
check("with reduced motion no streaks and no wobble", /CALM \? 0 : m\.rush/.test(r3) && /if \(reduce\) return;/.test(rb));
check("your own letters count in F&V, your own taps in Stamp (nothing is typed there since v2.310.0)", /RaceMotion\.type\(/.test(fv) && /\nfunction stRaceTap\(\)\{[\s\S]{0,300}RaceMotion\.type\(/.test(st) && /stWriteProgress\(false\); stRaceTap\(\);/.test(st));
["fast-victorious.html", "stamp.html"].forEach((f, i) => check(f + " loads race-motion.js before race-bar.js", (s => s.indexOf('src="race-motion.js') > 0 && s.indexOf('src="race-motion.js') < s.indexOf('src="race-bar.js'))([fv, st][i])));
console.log((fail ? "FAIL " : "PASS ") + pass + " checks" + (fail ? ", " + fail + " failed" : "")); process.exit(fail ? 1 : 0);
