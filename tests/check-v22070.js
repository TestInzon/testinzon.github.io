// v2.207.0: typing stays quick on a slow phone in a room of ten. The owner, 25 Dec 2026: "prioritize on making sure
// that the game is fair and square no matter what device you're coming from, whether fast or slow". Measured with nine
// busy friends on a phone six times slower than our computer: a letter came up 0.9 s late, now 0.2 to 0.3 (alone in the
// room 0.15). Why nobody caught it: the checks timed slow phones in rooms of three.   node tests/check-v22070.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8"); let pass = 0, fail = 0;
const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const live = read("live.js"), a = live.indexOf("var calm = {"), b = live.indexOf("/* The page says how far a player has got;");
let now = 0, timers = []; const c = { page: { me: () => "me" }, performance: { now: () => now }, setTimeout: (f, ms) => { timers.push({ f, at: now + ms }); return timers.length; }, clearTimeout: id => { if (timers[id - 1]) timers[id - 1].f = null; } };
vm.runInNewContext(live.slice(a, b), c);
const room = o => { const pl = { me: { name: "Me", progressWords: o.mine || 0 } }; for (let i = 0; i < 9; i++) pl["p" + i] = { name: "F" + i, online: true, progressWords: (o.k || 0) + i, stRound: o.k || 0 }; Object.assign(pl.p1, o.p1); return Object.assign({ status: "playing", hostId: "p0", players: pl, claims: { x: o.k } }, o.room); };
// a page that needs `ms` for each drawing gets a count from somebody every 160 ms for 20 s
function run(ms, kind){ now += 1e5; timers = []; let drawn = 0, busy = 0, latest = null, longest = 0, owed = 0; vm.runInNewContext("calm = { at: 0, cost: 0, sig: '', timer: 0 }", c);
  const draw = r => { latest = r; if (c.wait(r, () => draw(latest))) return; const t = now; now += ms; busy += ms; drawn++; if (owed) longest = Math.max(longest, t - owed); owed = 0; c.drew(t); };
  const start = now; for (let k = 0; now < start + 20000; k++){ const next = Math.max(now, start + k * 160); for (;;){ const t = timers.filter(x => x.f && x.at <= next).sort((x, y) => x.at - y.at)[0]; if (!t) break; now = Math.max(now, t.at); const f = t.f; t.f = null; f(); } now = Math.max(now, next); if (!owed) owed = now; draw(room(kind(k))); }
  return { drawn, busy: busy / 200, longest }; }
const slow = run(90, k => ({ k })), fast = run(3, k => ({ k })), mine = run(90, k => ({ k, mine: k }));
check("a slow page spends at most a quarter of its time on the others' counts (" + slow.busy.toFixed(0) + "%)", slow.busy <= 25);
check("and nobody's car waits longer than half a second or so (" + slow.longest.toFixed(0) + " ms)", slow.longest <= 700);
check("a quick page draws every one (" + fast.drawn + ")", fast.drawn >= 120);
check("your own word is always drawn at once", mine.drawn >= 100);
{ // nothing that matters ever waits
  const at = room({ k: 5 });
  const c2 = r => { const k = { page: c.page, performance: c.performance, setTimeout: () => 1, clearTimeout(){} }; vm.runInNewContext(live.slice(a, b) + ";calm.cost=100;calm.at=performance.now();calm.sig=matters(first);this.held=wait(next,function(){});", Object.assign(k, { first: at, next: r })); return k.held; };
  check("a count alone waits", c2(room({ k: 6 })) === true);
  [["someone hands in", { k: 5, room: { submissions: { p2: { pct: 90 } } } }], ["someone drops", { k: 5, p1: { online: false } }], ["a new host", { k: 5, room: { hostId: "p3" } }], ["the round ends", { k: 6, room: { status: "finished" } }],
   ["someone is done", { k: 5, p1: { submitted: true } }], ["Stamp's seat is finished", { k: 5, p1: { stFin: 2 } }], ["the last seconds begin", { k: 6, room: { graceEndsAt: 5 } }], ["your own count", { k: 5, mine: 1 }]].forEach(([n, o]) => check(n + ": at once", c2(room(o)) === false)); }
for (const f of ["fast-victorious.html", "stamp.html"]){ const s = read(f), r = s.slice(s.indexOf("function mpRenderRoom("), s.indexOf("function mpDrawRoom(")); check(f + ": the page knows the newest room even while its picture waits", r.indexOf("mpState.room = room;") > -1 && r.indexOf("mpState.room = room;") < r.indexOf("TPLive.wait(") && /TPLive\.drew\(from\)/.test(r)); }
const rb = read("race-bar.js"); const tick = rb.slice(rb.indexOf("function camera("), rb.indexOf("return { set: set, watch: watch };"));
check("the race measures nothing sixty times a second", !/clientWidth|offsetWidth|offsetParent|getBoundingClientRect|innerWidth/.test(tick));
check("nor does the background ask where the page is scrolled", /if \(scrolled\)\{ scrolled = false; scrollY = scrollNow\(\); \}/.test(read("app-common.js")));
console.log((fail ? "FAIL " : "PASS ") + pass + " checks" + (fail ? ", " + fail + " failed" : "")); process.exit(fail ? 1 : 0);
