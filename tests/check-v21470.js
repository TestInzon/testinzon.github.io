// check-v21470 — a number that counts up starts at its start (v2.147.0). The first
// frame's time can be a moment before the count began, and a big round then
// flashed "-45183". node tests/check-v21470.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const files = fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f));
// Every "how far along" worked out from a frame's time: never under nought.
let seen = 0;
files.forEach(f => read(f).split("\n").forEach((l, i) => {
  const m = l.match(/(?:const|let|var) (\w+) = ([^;]*\((?:now|t|ts) - (?:t0|begin|start\w*)\) \/ [^;]*)/);
  if (!m) return; seen++;
  check(f + ":" + (i + 1) + " is held at nought: " + l.trim().slice(0, 90), /Math\.max\(0,/.test(m[2]));
}));
check("it found the counts to look at (" + seen + ")", seen >= 5);
// Played: frames that arrive 2 s early, at the start, half way and after the end.
function play(src, call, el, ms){
  const shown = [], q = []; let html = "";
  Object.defineProperty(el, "textContent", { get: () => html, set: v => { html = v; shown.push(v); } });
  Object.defineProperty(el, "innerHTML", { get: () => html, set: v => { html = v; shown.push(v); } });
  const c = { performance: { now: () => 5000 }, requestAnimationFrame: f => q.push(f), setTimeout(){}, el, console, parseInt, String, Math,
    escapeHTML: x => x, RRG: { t: (k, o) => String(o.n), ic: () => "" }, calm: () => false, sound(){}, centre: () => ({ w: 0 }), ring(){}, flecks(){} };
  vm.createContext(c); vm.runInContext(src + "\n" + call, c);
  for (const at of [3000, 4999, 5000, 5000 + ms / 2, 5000 + ms * 3]){ const f = q.shift(); if (f) f(at); }
  return shown.map(Number);
}
const el = () => ({ isConnected: true, getAttribute: () => "0", classList: { add(){}, remove(){}, contains: () => false } });
["stamp.html", "fast-victorious.html"].forEach(f => {
  const s = read(f), i = s.indexOf("\nfunction sdCountUp("), src = s.slice(i, s.indexOf("\n}", i) + 2), got = play(src, "sdCountUp(el, 40, 100)", el(), 600);
  check(f + ": session points go from 40 to 100 and nowhere else (" + got + ")", got.length > 3 && got.every(v => v >= 40 && v <= 100) && got[got.length - 1] === 100);
});
{ const s = read("stamp-film.js"), at = s.indexOf("var run = el._sfRun"), a = s.lastIndexOf("function(", at), b = s.indexOf("\n  },", at);
  const m = s.slice(a, b) + "\n}", args = m.match(/^function\(([^)]*)\)/)[1];
  const got = play("var show = " + m + ";", "show(el, 1645)", el(), 1100);
  check("the score after a round goes from 0 to 1645 and nowhere else (" + args + ": " + got + ")", got.length > 3 && got.every(v => v >= 0 && v <= 1645) && got[got.length - 1] === 1645); }
console.log("check-v21470: " + (fail ? fail + " failed, " : "") + pass + " passed"); process.exit(fail ? 1 : 0);
