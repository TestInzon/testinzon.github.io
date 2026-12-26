// check-v2-timer: one timer for everything with a time limit (the owner, 26 December 2026: "timer needs to be dramatic and
// obvious! Not just in voting time but usually everywhere"). Plays timer.js on a clock of its own: the second it shows, the
// moments it changes at, who hears it, how it ends, and that it goes when its moment is gone. And reads the pages: whatever
// counts down to a room's deadline does it through TPTimer, never as a small number of its own.
// tests/timer.mjs looks at it on real screens.
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x))); } };
const js = read("timer.js"), css = read("timer.css"), app = read("app-common.js"), fv = read("fast-victorious.html"), st = read("stamp.html"), imp = read("impostor.html"), cine = read("impostor-cine.js");

// ── a page and a clock of our own ──
function world(o = {}){
  let T = 5e6, n = 0; const jobs = new Map(), log = [], said = [];
  const el = tag => { const c = new Set(), kids = {}, e = { tag, style: { setProperty(k, v){ this[k] = v; }, getPropertyValue(k){ return this[k] || ""; }, removeProperty(k){ delete this[k]; } }, dataset: {}, hidden: false, children: [], text: "",
      classList: { add: (...x) => x.forEach(y => c.add(y)), remove: (...x) => x.forEach(y => c.delete(y)), contains: x => c.has(x), toggle: (x, on) => { if (on === undefined) on = !c.has(x); on ? c.add(x) : c.delete(x); return on; } }, setAttribute(){}, appendChild(x){ this.children.push(x); return x; }, animate(){ return { cancel(){} }; },
      querySelector(q){ return kids[q] = kids[q] || el(q); }, querySelectorAll: () => [], offsetTop: 70, offsetParent: null, getBoundingClientRect: () => ({ left: 0, top: 70, width: 390, height: 500, right: 390, bottom: 570 }), get lastChild(){ return kids.last = kids.last || el("span"); } };
    Object.defineProperty(e, "className", { get: () => [...c].join(" "), set: v => { c.clear(); v.split(/\s+/).filter(Boolean).forEach(x => c.add(x)); } });
    Object.defineProperty(e, "textContent", { get: () => e.text, set: v => { e.text = v; if (v && e.isSay) said.push(v); } }); Object.defineProperty(e, "innerHTML", { get: () => e.html || "", set: v => { e.html = v; } }); return e; };
  const made = [], doc = { documentElement: Object.assign(el("html"), { clientWidth: 390 }), body: el("body"), hidden: false, createElement: t => { const e = el(t); if (t === "p") e.isSay = true; made.push(e); return e; }, getElementById: id => id === "stageRoot" ? doc.stage : null, querySelector: () => null, addEventListener(k, f){ (doc.on = doc.on || {})[k] = f; }, createRange: () => ({ selectNodeContents(){}, getBoundingClientRect: () => ({ width: 0 }) }) }; doc.stage = el("div");
  const w = { document: doc, performance: { now: () => T }, setTimeout: (f, ms) => { jobs.set(++n, [T + Math.max(0, ms || 0), f]); return n; }, clearTimeout: i => jobs.delete(i), requestAnimationFrame: f => w.setTimeout(f, 16), addEventListener(){}, innerHeight: 844, pageYOffset: 0, matchMedia: () => ({ matches: !!o.still }), getComputedStyle: () => ({ transform: "none" }),
    RRG: { t: (k, p) => k + (p ? ":" + p.n : "") }, TPSfx: { play: (s, q) => log.push([T, s, q && q.soft ? "soft" : ""]) }, Math, Object, String, isNaN };
  w.window = w; vm.runInNewContext(js, w);
  const run = to => { for (;;){ const next = [...jobs].filter(([, j]) => j[0] <= to).sort((a, b) => a[1][0] - b[1][0])[0]; if (!next) break; jobs.delete(next[0]); T = Math.max(T, next[1][0]); next[1][1](); } T = Math.max(T, to); };
  const at0 = T, root_ = () => made.find(e => e.id === "tpTimer"), num = () => (root_().querySelector(".tt-num").html || "").replace(/<[^>]+>/g, "");
  return { w, doc, log, said, run, now: () => T, t0: at0, box: root_, num, show(x){ w.TPTimer.show(Object.assign({ key: "a", ends: at0 + 90000, total: 90000, now: () => T }, x)); }, play(ms, x){ const end = T + ms; while (T < end){ this.show(x); run(Math.min(end, T + 250)); } } };
}
{ const a = world(); a.play(200); check("it shows minutes at first", a.num() === "1:30", a.num()); a.play(29900); check("and seconds under a minute", a.num() === "60" || a.num() === "1:00", a.num()); a.play(1000); check("59 by itself", a.num() === "59", a.num());
  const heats = [], seen = []; for (let i = 0; i < 236; i++){ a.play(250); if (!a.w.TPTimer.on()) break; const h = +a.box().dataset.heat, s = +a.num(); if (h !== heats[heats.length - 1]){ heats.push(h); seen.push(s); } }
  check("calm, then yellow at 30, red at 10, biggest at 3", heats.join() === "0,1,2,3" && seen.slice(1).join() === "30,10,3", [heats, seen]);
  const st = a.w.TPTimer.struck(); check("every second struck once, within a twentieth of a second of the room's clock", new Set(st.map(x => x[0])).size === st.length && st.length >= 85 && st.every(x => x[0] * 1000 - x[1] >= 0 && x[0] * 1000 - x[1] < 50), st.filter(x => x[0] * 1000 - x[1] >= 50));
  const loud = a.log.map(x => Math.ceil((a.t0 + 90000 - x[0]) / 1000) + x[1]); check("silent before 30; two knocks there; one tock a second in the last ten, higher in the last three", !a.log.some(x => a.t0 + 90000 - x[0] > 30000) && loud.slice(0, 2).join() === "30stTock,30stTockHi" && [10, 9, 8, 7, 6, 5, 4].every(s => loud.includes(s + "stTock")) && [3, 2, 1].every(s => loud.includes(s + "stTockHi")), loud);
  check("a screen reader hears the start, 30 and 10, not every second", a.said.join() === "tm.left:90,tm.left:30,tm.left:10", a.said);
  a.w.TPTimer.over({}); check("at zero it says so", a.box().className.includes("up") && a.said[a.said.length - 1] === "sd.cnTime" && a.log[a.log.length - 1][1] === "stTime", a.said); a.run(a.now() + 2500); check("and goes", a.box().hidden); }
{ const a = world(); a.play(20000, { early: "All votes are in!" }); a.w.TPTimer.over(); check("everybody early: a tick and the word, a good sound, then gone", a.box().className.includes("in") && a.said.includes("All votes are in!") && a.log[a.log.length - 1][1] === "ready"); a.run(a.now() + 900); check("it can be read for a while", !a.box().hidden); a.run(a.now() + 1200); check("then it is gone", a.box().hidden && !a.w.TPTimer.on()); }
{ const a = world(); a.play(85000, { film: true }); check("where a film has the last ten seconds, it makes no sound of its own then", !a.log.some(x => a.t0 + 90000 - x[0] <= 10000), a.log); a.play(4900, { film: true }); a.w.TPTimer.over({}); check("and leaves zero to the film", a.box().hidden); }
{ const a = world(); a.play(89000, { mine: false }); check("who is done, or watches, hears nothing", !a.log.length, a.log); }
{ const a = world(); a.show(); a.run(a.now() + 1000); a.w.TPTimer.stop(); a.run(a.now() + 5000); check("a room left: gone at once, for good", a.box().hidden && !a.log.length); }
{ const a = world(); a.play(1000); a.run(a.now() + 6000); check("nobody asks for it any more: it goes by itself", a.box().hidden); }
{ const a = world(); a.show({ ends: a.t0 + 8400 }); check("whoever comes late gets the second that is on, without a blow", a.num() === "9" && !a.log.length && !a.w.TPTimer.struck().length, [a.num(), a.log]); }
{ const a = world(); a.show({ ends: a.t0 - 10 }); check("a deadline that has passed brings no timer", !a.box() || a.box().hidden); }
{ const a = world({ still: true }); a.play(3100); check("less movement: still there, still right", a.num() === "1:27" && a.box().className.includes("still"), a.num()); }
{ const a = world(); a.play(2000, { room: true }); const h = a.doc.documentElement; check("the page makes room for it", h.classList.contains("tt-room") && parseFloat(h.style["--tt-room"]) > 0, h.style["--tt-room"]); a.w.TPTimer.stop(); check("and takes it back", !h.classList.contains("tt-room")); }

// ── its look ──
const bare = css.replace(/\/\*[\s\S]*?\*\//g, "");
check("it never takes a tap", /\.tt\{[^}]*pointer-events:none/.test(bare) && /\.tt-edge\{[^}]*pointer-events:none/.test(bare));
check("only transform and opacity run by themselves", [...bare.matchAll(/@keyframes [^{]+\{((?:[^{}]*\{[^{}]*\})*)/g)].every(m => !/[{;]\s*(?!transform|opacity)[a-z-]+\s*:/.test(m[1])));
check("less movement stops all of it", /prefers-reduced-motion: reduce\)\{ \.tt \*, \.tt\{ animation:none !important; transition:none !important/.test(bare));
check("struck, it swells downwards, or its bells leave the screen", /\.tt-in\{ transform-origin:50% -60%/.test(bare) && /transform-origin:50% -60%; transition/.test(bare));
check("every figure has the same room, so the clock doesn't twitch", /\.tt-num b\{[^}]*width:\.54em/.test(bare));
check("it knows no role", !/impostor(?!-count\.js)|role(?!=)|reveal|partners/i.test(js.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "").replace(/setAttribute\("role", "status"\)/, "")));
["tm.left", "tm.in", "imp.allVoted", "imp.allClues", "imp.timeToVote", "imp.guessIn", "imp.nightOver", "sd.firstHome"].forEach(k => check(k + " in both languages", new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "[^"]+", ko: "[^"]+"').test(app)));

// ── who uses it ──
check("Impostor loads it, before its film", /timer\.css\?v=/.test(imp) && imp.indexOf('src="timer.js?v=') > 0 && imp.indexOf('src="timer.js?v=') < imp.indexOf('src="impostor-count.js?v='));
{ const a = world(); a.play(3000, { key: "a", early: "one" }); a.show({ key: "b" }); check("the next moment closes this one first", a.box().className.includes("in") && a.said.includes("one") && !a.w.TPTimer.on()); a.play(1700, { key: "b" }); check("then it has its own", a.w.TPTimer.on() === "b"); }
{ const a = world(); a.play(3000); a.w.TPTimer.over(); a.play(3000); check("one that has closed stays closed, however often it is asked for", a.box().hidden && !a.w.TPTimer.on()); a.play(500, { ends: a.now() + 60000 }); check("the same moment in the next match opens again", a.w.TPTimer.on() === "a"); }
{ const a = world(); a.play(10000); a.play(250, { ends: a.now() + 1200 }); check("an end that is suddenly a second away: everybody is done, no alarm", a.box().className.includes("in") && !a.log.some(x => /Tock|Time/.test(x[1])), a.log); }
{ const a = world(); a.play(500, { intro: "sd.firstHome" }); check("it can open with words", a.box().className.includes("say") && a.num() !== "1:30"); a.play(2000, { intro: "sd.firstHome" }); check("and then the number", !a.box().className.includes("say") && a.num() === "1:28", a.num()); }
{ const a = world(); a.play(89500, { slam: true }); a.w.TPTimer.over(); check("where the page has its own hit at zero, it ticks to the end and just goes", a.box().hidden && a.log.filter(x => /stTock/.test(x[1])).length >= 11 && !a.log.some(x => x[1] === "stTime")); }
{ const a = world(); a.play(500, { room: true }); const h = a.doc.documentElement; a.w.TPTimer.over({ stay: true }); check("another timed moment follows: the page keeps the room", h.classList.contains("tt-room")); a.run(a.now() + 4000); check("none came: it takes it back", !h.classList.contains("tt-room")); }

const plain = s => s.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, "").replace(/(^|[^:"'])\/\/[^\n]*/g, "$1"), pages = { "impostor.html": imp, "fast-victorious.html": fv, "stamp.html": st };
Object.keys(pages).forEach(f => check(f + " loads it", /timer\.css\?v=/.test(pages[f]) && /src="timer\.js\?v=/.test(pages[f])));
// every deadline a round has: a new one fails here until it has the clock too (startAt is the 3, 2, 1)
const KNOWN = { "impostor.html": ["nightEndsAt", "turnEndsAt", "debateEndsAt", "voteEndsAt", "standEndsAt", "decideEndsAt", "stealEndsAt"], "fast-victorious.html": ["graceEndsAt"], "stamp.html": ["endsAt"] };
Object.keys(KNOWN).forEach(f => { const s = plain(pages[f]), found = [...new Set([...s.matchAll(/\b([a-z]*[eE]ndsAt)\b/g)].map(m => m[1]))].filter(k => !/^(recap|beat)EndsAt$/.test(k) /* how long a scene of the results stays, on this page alone */), at = s.indexOf({ "impostor.html": "function impTimer(", "fast-victorious.html": "function fvTimer(", "stamp.html": "function stRenderClock(" }[f]), body = s.slice(at, s.indexOf("\n}", at));
  check(f + ": each of its deadlines is known here", found.every(k => KNOWN[f].includes(k)), found); check(f + ": and has the big clock", at > 0 && /TPTimer\.show\(/.test(body) && (f === "stamp.html" ? /ends: ends/.test(body) : KNOWN[f].every(k => body.includes(k)))); });
check("Stamp's clock is given the round's deadline, in a room and alone", /stRenderClock\(\[[^\]]*\]\.join\(":"\), ends, mpNowEst/.test(st) && /ends = room\.stampRound\.endsAt/.test(st) && /stRenderClock\("solo:" \+ stSolo\.endsAt, stSolo\.endsAt, Date\.now/.test(st));
check("nobody's time left is a small number in the text any more", !/impClueClock|impNightClock|impDebateTimer|impStealClock|impVoteClock/.test(imp) && !/graceLine|graceRing|waitingClock/.test(fv) && !/"st\.timeLeft"|"sd\.graceLeft"|"imp\.clueClock"/.test(app + st + fv + imp));
check("nor does anything else tick or glow for the last ten", !/sfx\("warn"\)/.test(plain(fv) + plain(cine)) && !/edge\("hot"\)/.test(plain(fv)) && !/sf-last/.test(read("stamp-film.js") + read("stamp-film.css")));
check("a moment that ends closes it, a room left stops it", /was\.phase !== is\.phase \|\|[^\n]*TPTimer\.over\(/.test(cine) && /TPTimer\.stop\(\)/.test(cine) && /TPTimer\.stop\(\)/.test(fv) && /TPTimer\.stop\(\)/.test(st));
console.log((fail ? "FAILED" : "OK") + " check-v2-timer: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
