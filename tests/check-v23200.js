// v2.320.0: whoever is home can look along the race at the players still on the way (the owner, 25 Dec 2026: "when finishing
// a race before others, allow me to scrub through the preview to see the players lagging behind").   node tests/check-v23200.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), rd = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const src = rd("race-watch.js"), rb = rd("race-bar.js"), r3 = rd("race3d.js"), css = rd("live.css"), app = rd("app-common.js"), fv = rd("fast-victorious.html"), st = rd("stamp.html");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
function page(){
  const cl = () => { const s = new Set(); return { add: (...a) => a.forEach(x => s.add(x)), remove: (...a) => a.forEach(x => s.delete(x)), contains: x => s.has(x), toggle: (x, v) => v === undefined ? (s.has(x) ? s.delete(x) : s.add(x)) : v ? s.add(x) : s.delete(x) }; };
  const el = () => { const A = {}, kids = {}; const e = { style: {}, dataset: {}, classList: cl(), className: "", textContent: "", set innerHTML(v){ this.textContent = v; }, clientWidth: 300, hidden: false, tabIndex: 0, firstChild: null, setAttribute: (k, v) => A[k] = String(v), getAttribute: k => k in A ? A[k] : null, addEventListener(){}, appendChild(){}, remove(){}, querySelector: q => kids[q] || (kids[q] = el()), A }; return e; };
  const at = {}, c = { document: { createElement: () => { const e = el(); e.firstChild = el(); return e; }, documentElement: { lang: "en" } }, performance: { now: () => 0 }, requestAnimationFrame(){}, localStorage: { getItem: () => null, setItem(){} }, RRG: { t: (k, o) => k + (o ? "|" + o.name + "|" + (o.n === undefined ? "" : o.n) : "") }, RaceMotion: { at: id => ({ x: at[id] || 0 }) }, avatarById: () => null, isBotSeat: () => false, botWords: String, DEFAULT_AVATAR_ID: "x", key: "r1" };
  c.window = c; c.rrgRaceKey = () => c.key; vm.createContext(c); vm.runInContext(src, c);
  const shell = id => { const s = el(); s.id = id; s._rw = el(); s._rw._faces = {}; s._rw.hidden = true; s.isConnected = true; return s; };
  const row = (id, p, x) => { at[id] = p; return Object.assign({ id, name: id, p, me: id === "me", finished: p >= 1, avatarId: "a" }, x); };
  return { W: c.RaceWatch, shell, row, c };
}
{ // when it is there
  const g = page(), s = g.shell("raceBarWait"), seen = rows => { g.W.paint(s, rows, 100); return !s._rw.hidden; };
  check("there once you're home and somebody isn't", seen([g.row("me", 1), g.row("ada", .3)]));
  check("not before you're home", !seen([g.row("me", .9), g.row("ada", .3)]));
  check("not when everybody is home, or alone", !seen([g.row("me", 1), g.row("ada", 1)]) && !seen([g.row("me", 1)]));
  check("not for those who have gone", !seen([g.row("me", 1), g.row("ada", .3, { offline: true })]));
  check("gone when the round is over", seen([g.row("me", 1), g.row("ada", .3)]) && !seen(null));
  const t = g.shell("stRace"); g.W.paint(t, [g.row("me", 1), g.row("ada", .3)], 100); check("in Stamp the Word on its round screen", !t._rw.hidden);
  const u = g.shell("raceBarRound"); g.W.paint(u, [g.row("me", 1), g.row("ada", .3)], 100); check("not on the road you type under", u._rw.hidden);
}
{ // following, and back by itself
  const g = page(), s = g.shell("raceBarWait"), P = (a, b, x) => g.W.paint(s, [g.row("me", 1), g.row("ada", a, x), g.row("ben", b, x)], 100);
  P(.2, .5); check("it starts at the finish line, where the road looks as always", g.W.state().mode === "end" && g.W.view(s) === null);
  g.W.follow("ada"); let v = g.W.view(s); check("a face goes along with that player", v && v.id === "ada" && Math.abs(v.x - .2) < 1e-9); P(.4, .5); check("and stays with them", Math.abs(g.W.view(s).x - .4) < 1e-9);
  check("it says how far they still have to go", s._rw.querySelector(".rw-hint-t").textContent === "rw.go|ada|60");
  check("another road isn't moved by it", g.W.view(g.shell("raceBarWait")) === null);
  P(.4, .95); check("back to the finish when somebody comes in close", g.W.state().mode === "end"); g.W.follow("ada"); P(.42, .96); check("once for each of them", g.W.state().mode === "follow");
  P(.42, 1); check("not again as they cross", g.W.state().mode === "follow"); P(.95, 1); check("whoever you go along with, you see over the line", g.W.state().mode === "follow"); P(1, 1); check("then it is over", g.W.state().mode === "end");
  g.c.key = "r2"; P(.1, .2, { team: 1 }); check("a new round starts at the finish line", g.W.state().mode === "end"); g.W.follow("ada"); check("two teams: no player's number", s._rw.querySelector(".rw-hint-t").textContent === "rw.with|ada|");
  g.W.follow("me"); check("your own face leads back to the finish", g.W.state().mode === "end");
}
{ const g = page(), s = g.shell("stRace"), P = b => g.W.paint(s, [g.row("me", 1), g.row("ada", .2), g.row("ben", b)], 11); P(.5); g.W.follow("ada"); P(10 / 11); check("a short road: one word before the end is close", g.W.state().mode === "end"); }
check("both roads ask it where to look", /RaceWatch\.view\(shell\)/.test(rb) && /RaceWatch\.view\(shellNow\)/.test(r3) && (rb.match(/RaceWatch\.paint\(shell/g) || []).length === 3);
// After v2.320.0, seen on Test only: on a short road the flat race turned over between its two looks with every frame, because a
// yes-or-no was "undefined" there. Runs the very line for a road nobody has looked along yet.
{ const line = (/back = (!!\([^;]+\));/.exec(rb) || [])[1]; let v; try { v = vm.runInNewContext("(" + line + ")", { watch: null, shell: {}, plain: 300, view: 300 }); } catch(e){ v = e; } check("a road nobody looks along is told yes or no, never nothing", v === false && /far = len > view \+ 1 \|\| back;/.test(rb)); }
check("both games have it, after the race", [fv, st].every(h => h.indexOf("race-watch.js?v=") > h.indexOf("race-bar.js?v=")));
check("a face on the line is only a face: the games' button colour leaves it alone", (require("fs").readFileSync(require("path").join(__dirname, "../game-surface.css"), "utf8").match(/\.i3-place, \.rw-face,/g) || []).length === 2);
check("the page still scrolls up and down under a finger", /\.rw-on \.rb-track, \.rw-on \.r3d-host\{[^}]*touch-action:pan-y/.test(css) && /\.rw-line\{[^}]*touch-action:pan-y/.test(css) && /button\.rw-face\{[^}]*touch-action:pan-y/.test(css));
check("faces and the line are 44 high", /button\.rw-face\{[^}]*width:44px; height:44px/.test(css) && /\.rw-line\{[^}]*height:44px/.test(css));
check("keys and what is said aloud", /role="slider" tabindex="0"/.test(src) && ["ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"].every(k => src.includes(k)) && /aria-valuetext/.test(src) && /aria-pressed/.test(src));
check("with less movement asked for: no nudge, no glide", /prefers-reduced-motion:reduce[^\n]*rw-hand[^\n]*animation:none/.test(css) && /S\.held \|\| still/.test(src));
["hint", "end", "atEnd", "bar", "face", "home", "go", "with"].forEach(k => { const m = app.match(new RegExp('"rw\\.' + k + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"')); check("words: rw." + k, !!m && /[가-힣]/.test(m[2]) && (m[1].match(/\{\w+\}/g) || []).sort().join() === (m[2].match(/\{\w+\}/g) || []).sort().join()); });
// until now the faces were asked for by character alone, so a bot with hazel eyes stood there plain, and its plain picture was fetched mid race
check("a face wears what its player wears: the whole row is asked, not a part of it", /avatarSrc\(r\)/.test(src) && !/avatarSrc\(\{/.test(src));
check("it reads no typing of anybody's", !/typeInput|stInput|transcript|submission/.test(src));
console.log("check-v23200: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
