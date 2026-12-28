// check-v21310.js — v2.131.0 · seeing each other live, one race for every
// device, and one moment for everybody to start. node tests/check-v21310.js
const fs = require("fs"), path = require("path"), vm = require("vm"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const fn = (s, name) => { const i = s.indexOf("function " + name + "("); let d = 0; for (let k = s.indexOf("{", s.indexOf(")", i)); k < s.length; k++){ if (s[k] === "{") d++; if (s[k] === "}" && !--d) return s.slice(i, k + 1); } };
const live = read("live.js"), css = read("live.css"), rb = read("race-bar.js"), r3 = read("race3d.js"), ac = read("app-common.js");
const pages = ["fast-victorious.html", "stamp.html"].map(f => [f, read(f)]);

// ── live.js, run as shipped in a stand-in page ──
const el = () => ({ style: { setProperty(){} }, dataset: {}, classList: { add(){}, remove(){}, toggle(){}, contains: () => false }, appendChild(){}, remove(){}, setAttribute(){}, querySelector: () => el(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 10, height: 10 }) });
const box = { document: { createElement: el, addEventListener(){}, querySelector: () => null, querySelectorAll: () => [], body: el(), documentElement: { clientWidth: 1000 }, hidden: false },
  RRG: { t: k => k }, avatarById: () => null, DEFAULT_AVATAR_ID: "", setTimeout: () => 1, clearTimeout(){}, setInterval: () => 1, requestAnimationFrame: () => 1, performance: { now: () => 0 }, Date, Math, JSON };
box.window = box; box.addEventListener = () => {}; vm.createContext(box); vm.runInContext(live, box);
const L = box.TPLive;
const room = lv => ({ status: "lobby", hostId: "a", players: { a: { name: "A" }, b: Object.assign({ name: "B" }, lv ? { lv: lv } : {}) } });
L.attach({ me: () => "a", room: () => null, ref: () => null, zone: () => "off", spots: [] });
check("the first room is drawn", L.take(room("s.10.20")) === false);
check("a pointer moving draws nothing again", L.take(room("s.60.20")) === true);
const r = room("s.61.20"); L.take(r); check("and never reaches the rest of the page", r.players.b.lv === undefined);
const said = room("s.61.20"); said.players.b.name = "C"; check("anything else does draw", L.take(said) === false);
["<img>", "s.10", "hello", "s.10.20x", "", 7, null].forEach(v => check("not a place: " + v, !Object.keys(L._parse(v)).length));
check("what is sent can hold a place (in a game, or a word of Origin), away, a streak or a slip, and no text", /var FORM = \/\^\(\?:\(\[a-z\]\{1,2\}\\d\{0,2\}\|w\\d\{1,2\}-\\d\{1,3\}-\\d\{1,3\}\)\\\.\(\\d\{1,3\}\)\\\.\(\\d\{1,3\}\)\(\[tp\]\?\)\|\(z\)\|h\(\\d\{1,3\}\)\|\(o\)\\d\{1,3\}\)\$\//.test(live));
check("nothing reads what somebody types", !/e\.target\.value|\.innerText|e\.key\b/.test(fn(live, "point")) && !/\.value\b/.test(live.replace(/firebase[^\n]*/g, "")));
check("the more people, the fewer messages from each", /return 600 \+ 230 \* others\(room\(\)\)\.length/.test(live));
check("nothing is sent alone, hidden away or switched off", /zone\(\) === "off" \|\| quiet\(r, page\.me\(\)\) \|\| !others\(r\)\.length/.test(live) && /r\.liveSee !== false/.test(live));
{ const off = Object.assign(room(), { liveSee: false }), free = { me: () => "a", room: () => off, ref: () => null, zone: () => "free", spots: [] };
  L.attach(free); const shut = L.zone(); L.attach(Object.assign({ always: true }, free)); check("a room switched off: quiet where there is a switch, live in Stamp the Word", shut === "off" && L.zone() === "free");
  L.attach({ me: () => "a", room: () => null, ref: () => null, zone: () => "off", spots: [] }); }
check("pointers wait while a host is being replaced", /r\.players \|\| \{\}\)\[r\.hostId\] \|\| \{\}\)\.online === false\) return;/.test(live));
check("with reduced motion nothing glides", /prefers-reduced-motion/.test(css));

// ── one race ──
const rm = fs.readFileSync(path.join(__dirname, "../race-motion.js"), "utf8"), motion = () => { const m = { window: {} }; vm.runInNewContext(rm + ";this.M = RaceMotion", m); return m.M; };
const run = fps => { const M = motion(), o = { word: .1 }; M.set("x", 0, 0, o); M.set("x", .4, 100, o); for (let t = 100; t < 700; t += 1000 / fps) M.at("x", t); M.set("x", .9, 700, o); for (let t = 700; t < 1000; t += 1000 / fps) M.at("x", t); return M.at("x", 1000).x; };
check("ten frames a second or 120: the same place at the same moment", Math.abs(run(10) - run(120)) < 1e-9);
check("a car never runs backwards, nor much more than a word past its mark, also after a jump", (() => { const M = motion(); M.set("z", 0, 0, { word: .1 }); M.set("z", .5, 0, { word: .1 }); let was = 0; for (let t = 0; t < 9000; t += 16){ const x = M.at("z", t).x; if (x < was - 1e-9 || x > .62) return false; was = x; } return was >= .5; })());
check("both roads ask the same motion", /RaceMotion\.at\(/.test(rb.slice(rb.indexOf("const sdRaceAnim"))) && /motion\(\)/.test(r3) && /typeof RaceMotion/.test(r3));
pages.forEach(([f, s]) => {
  check(f + ": your own car stands where the room was told you are", f[0] === "f" ? /sdToldWords\(room, p\) \/ total/.test(fn(s, "sdRaceRows")) && !/sdLocalAttempted/.test(fn(s, "sdRaceRows")) : /stPlay\.told === undefined \? stPlay\.words : stPlay\.told/.test(fn(s, "stRaceRows")) && /play\.told = play\.words;/.test(fn(s, "stWriteProgress")));
  // ── one moment to start ──
  check(f + ": the start is sent ahead and held until its moment", /MP_START_LEAD_MS = 1500;/.test(s) && /mpGateHold\(/.test(fn(s, "mpOnRoomValue")) && /Math\.max\(/.test(fn(s, f === "stamp.html" ? "mpStartWrite" : "mpCompleteStart")));
  check(f + ": the clock is set by the round trip", /TPLive\.tuneClock\(/.test(s));
  check(f + ": live.js and its styles are loaded", /<script src="live\.js\?v=/.test(s) && /href="live\.css\?v=/.test(s));
  // v2.283.0: Stamp the Word has no switch for it, and doesn't mind one set by an older page
  if (f[0] === "f") check(f + ": the host can switch it off", /id="lobbySee"/.test(s) && /liveSee/.test(s));
  else check(f + ": always on, with nothing left of the switch", !/lobbySee|liveSee|sd\.lv\.see/.test(s) && /TPLive\.attach\(\{\s*always: true,/.test(s));
  const at = s.indexOf("TPLive.attach("), a = s.slice(at, s.indexOf("\n});", at)), sp = a.slice(a.indexOf("spots"));
  check(f + ": no place in the list shows a word of the round", at > 0 && !/stBank|stVerse|typeInput|stInput|data-chip|st-chip|stWord/.test(sp.slice(0, sp.indexOf("]"))));
});
{ const s = pages[1][1], c = s.slice(s.indexOf("function stClaim(")); const t = { mpNowEst: () => 5000, ST_CLAIM_MS: 1500, firebase: { database: { ServerValue: { TIMESTAMP: 4600 } } } };
  vm.runInNewContext(fn(s, "stClaim") + ";this.c = stClaim", t);
  const first = t.c("fast", 4500)(null); check("first to stamp: whoever did it first", t.c("slow", 4300)(first).by === "slow" && t.c("late", 4550)(first) === undefined);
  t.mpNowEst = () => 9000; check("and it is settled after a moment", t.c("slow", 4300)(first) === undefined);
  check("the last stamps of a round are waited for, not cut", /stFin/.test(s) && /ST_LATE_MS = 2500/.test(s)); }
const KO = [...ac.matchAll(/"((?:lv|race|sd\.lv\.see)[\w.]*)":\s*\{ en: "([^"]+)", ko: "([^"]+)"/g)];
check("every new line is in both languages", KO.length >= 14 && KO.every(x => /[가-힣]/.test(x[3]) && !/[가-힣]/.test(x[2])));
console.log((fail ? "FAILED" : "OK") + " check-v21310: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
