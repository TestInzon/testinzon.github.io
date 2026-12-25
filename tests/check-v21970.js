// v2.197.0: on the flat road a name stays with its car while two cars pass each other. Seen in a real room of four on
// Test: the name of whoever passed you vanished at that very moment. Why nobody caught it: the checks asked that no
// two names overlap, and a hidden name never does. This one drives whole races and counts how often a name is
// missing (before: 12 to 20% of the time with four cars, a third with ten).   node tests/check-v21970.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const src = fs.readFileSync(path.join(__dirname, "../race-bar.js"), "utf8"), i = src.indexOf("function rbWidth("), j = src.indexOf("function sdRaceLabels(");
const c = { rrgSeenAt: m => m.at }; vm.runInNewContext("const RB_WIDE = new Map();\n" + src.slice(i, src.indexOf("\n}", j) + 2), c);
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
[[320, 2, 0, .5], [320, 4, 0, .8], [412, 4, 0, .8], [320, 6, 2, 1.5], [320, 10, 14, 3], [412, 10, 9, 3], [980, 10, 4, 3]].forEach(([W, n, most, jumps]) => {
  let hid = 0, tot = 0, moved = 0, clash = 0;
  for (let k = 0; k < 120; k++){
    const seats = Array.from({ length: n }, (_, id) => { const st = { v: {}, setProperty(p, v){ this.v[p] = parseFloat(v); } }, nm = { offsetWidth: 56 + R() * 62, style: st, dataset: {} };
      return { id, nm, w: nm.offsetWidth, from: R() * .1, by: .004 + R() * .006, mk: { at: 0, querySelector: () => nm }, was: null }; });
    const rows = seats.map(s => ({ id: s.id, p: 0, lane: s.id % 2, me: s.id === 0 })), mk = {}; seats.forEach(s => { mk[s.id] = s.mk; });
    for (let t = 0; t < 90; t++){
      seats.forEach((s, j) => { s.mk.at = rows[j].p = Math.min(1, s.from + s.by * t); }); c.sdRaceLabels({ clientWidth: W }, rows, mk);
      const v = seats.map(s => { const vis = s.nm.style.visibility !== "hidden", x = 2 + s.mk.at * (W - 62), l = (s.mk.at > .8 ? x + 48 - s.w : x) + s.nm.style.v["--ldx"]; return { vis, lane: s.id % 2, row: +s.nm.dataset.row, l, r: l + s.w }; });
      v.forEach((a, j) => { tot++; if (!a.vis) hid++; const k2 = a.vis + "" + a.row; if (seats[j].was && seats[j].was !== k2) moved++; seats[j].was = k2;
        if (a.vis) v.forEach((b, q) => { if (q > j && b.vis && a.lane === b.lane && a.row === b.row && a.l < b.r - .5 && b.l < a.r - .5) clash++; }); });
    } }
  check(n + " cars on " + W + "px: names missing " + (100 * hid / tot).toFixed(1) + "%, at most " + most, 100 * hid / tot <= most);
  check(n + " cars on " + W + "px: names don't hop about", moved / 120 / n <= jumps);
  check(n + " cars on " + W + "px: no name on another", clash === 0); });
console.log((fail ? "FAIL " : "PASS ") + pass + " checks" + (fail ? ", " + fail + " failed" : "")); process.exit(fail ? 1 : 0);
