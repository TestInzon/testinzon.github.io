// check-v21820.js — v2.182.0 · the places taken, and the moments 25, 50, 75 and
// 100 of the 100 are reached (tally.js; read in the admin area by capacity.js, since v2.654.0). Keeps: the count on every
// page that connects and nothing else; no name or ID in a note; the owner's ID
// out of this public repo; the page private by rule, in English and Korean.
// node tests/check-v21820.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const same = (n, a, b) => check(n + ": " + JSON.stringify(a), JSON.stringify(a) === JSON.stringify(b));
(async () => {
  const pages = fs.readdirSync(root).filter(f => /\.html$/.test(f) && /src="conn\.js/.test(read(f)));
  check("pages that connect", pages.length >= 12); pages.forEach(f => check(f + " loads tally.js right after conn.js", /src="conn\.js[^\n]*\n(?:<script src="leave-seat[^\n]*\n)?(?:<script src="one-lobby[^\n]*\n)?<script src="tally\.js/.test(read(f))));
  const T = JSON.parse(read("database.rules.json")).rules.tally, busy = read("capacity.js"), stub = read("busy.html"), code = read("tally.js");
  // private
  check("only the owner's account reads the notes", T.marks[".read"] === "auth != null && auth.uid === 'OWNER_ID'" && !T[".read"] && !T.pass[".read"] && !T.pass.$uid.$k[".read"]);
  check("a pass is read by its own person only", T.pass.$uid[".read"] === "auth != null && auth.uid === $uid");
  check("the owner's ID isn't in the repo's page or code", !/["'][A-Za-z0-9]{28}["']/.test(busy + code));
  check("a note holds a mark, a time and a waiting number, nothing else", Object.keys(T.marks.$id).filter(k => k[0] !== ".").sort().join() === "$other,m,t,w" && T.marks.$id.$other[".validate"] === false);
  check("a note can't be changed or deleted", /!data\.exists\(\)/.test(T.marks.$id[".write"]) && !T.marks[".write"] && !T[".write"]);
  const seats = [...T.c.at[".write"].matchAll(/seats\/(\d+)'\)\.exists\(\) \? 1 : 0/g)].map(m => +m[1]);
  check("the rule counts the same seats as the code", seats.length === 120 && seats.every((n, i) => n === i) && /SEATS = 120\b/.test(code));
  check("the old address leads to the part of the admin area, holds nothing else, and nothing links to it", /name="robots" content="noindex"/.test(stub) && /location\.replace\("admin\.html#capacity"\)/.test(stub) && /<meta http-equiv="refresh" content="0; url=admin\.html#capacity">/.test(stub) && !/firebase-config|app-common/.test(stub) && !fs.readdirSync(root).some(f => /\.(html|js)$/.test(f) && f !== "busy.html" && /["'\/]busy\.html["'#?]/.test(read(f))));
  check("the admin area loads it before admin.js, and only that page does", /src="capacity\.js\?v=[\d.]+"><\/script>\s*<script src="admin\.js/.test(read("admin.html")) && fs.readdirSync(root).filter(f => /\.html$/.test(f) && /src="capacity\.js/.test(read(f))).join() === "admin.html");
  check("it is only read there, never written", !/\.(set|update|remove|push|transaction)\(/.test(busy));
  check("its name stands once", busy.split("Site capacity").length === 3 && busy.split("자리 현황").length === 2 && !/Site capacity"|자리 현황/.test(read("admin.js") + read("admin.html")));   // once in the opening note, once in S
  check("who counts and who doesn't stands with the number, not at the end of the page", (() => { const f = busy.slice(busy.indexOf("var first ="), busy.indexOf("var how =")); return /t\("yesD"\)/.test(f) && /t\("notD"\)/.test(f); })());
  check("an account the rules keep from the times is told so in words, and isn't asked again and again", /times === "no" \? null/.test(busy) && /owner \? "shutMe" : "shut"/.test(busy));
  check("on a full site it is still read, by plain request, and never written that way", /LOOKS = \/\^\\\/tally\\\/\(marks\|seats\)\$\//.test(read("plain.js")) && (read("plain.js").match(/LOOKS\.test/g) || []).length === 1);
  const words = [...busy.matchAll(/\w+: \{ en: "((?:[^"\\]|\\.)*)", ko: "((?:[^"\\]|\\.)*)" \}/g)]; check("every line has its Korean", words.length >= 20 && words.length === busy.split('{ en: "').length - 1 && words.every(m => /[가-힣]/.test(m[2])));
  // nothing that stood on the old page is gone
  const CC = {}; vm.createContext(CC); CC.Intl = Intl; vm.runInContext(busy, CC); const C = CC.TPCapacityCore;
  same("the marks, newest first, nothing that isn't one", C.sorted({ a: { m: "25", t: 5 }, b: { m: "50", t: 9 }, c: { m: "30", t: 7 }, d: null, e: { m: "25", t: 9 } }).map(m => m.m + "@" + m.t), ["50@9", "25@9", "25@5"]);
  same("the places, also as a list with gaps", [C.taken([1, null, 3]), C.taken({ 7: 1, 99: 2 }), C.taken(null)], [2, 2, 0]); same("Sunday noon in Sydney", C.spot(Date.UTC(2027, 0, 3, 1)), { day: 6, h: 12 });
  check("the week, the list, what is counted and Show more are all there", ["capWeek", "cap-list", "cap-key", 't("how1")', 't("how2")', 't("away")', "capMore"].every(x => busy.includes(x)));
  // when to note, when to take down
  const w = { setTimeout, clearTimeout, console, Date, Math, Promise, Object, JSON }; w.window = w; vm.runInNewContext(code, w); const due = w.TPTally.due;
  same("24", due(24, {}), { note: [], down: [] }); same("25", due(25, null), { note: [25], down: [] }); same("a rush to 80", due(80, { 25: "a" }), { note: [50, 75], down: [] });
  same("21, still up", due(21, { 25: "a" }), { note: [], down: [] }); same("20", due(20, { 25: "a" }), { note: [], down: [25] }); same("100", due(100, { 25: "a", 50: "b", 75: "c" }), { note: [100], down: [] }); same("86", due(86, { 25: "a", 50: "b", 75: "c", 100: "d" }), { note: [], down: [] });
  // a pretend database: sits once, right after asking for the clean-up; without the rule it stops
  const run = async allowed => { const log = [], on = {}; let auth; const ref = p => ({ child: c => ref(p + "/" + c), on: (e, f) => { on[p] = f; }, get: async () => { log.push("get " + p); if (!allowed) throw new Error("Permission denied"); return { val: () => null }; }, update: async v => { log.push("update " + Object.keys(v).map(k => k.replace(/\d+/g, "#")).join()); }, remove: async () => { log.push("remove"); }, onDisconnect: () => ({ remove: async () => { log.push("on leaving, remove " + p.replace(/\d+/g, "#")); }, cancel: async () => {} }) });
    w.TPTally.attach({ app: { auth: () => ({ onAuthStateChanged: f => { auth = f; } }) }, ref }, { TIMESTAMP: 1 }, 0);
    on[".info/connected"]({ val: () => true }); await new Promise(r => setTimeout(r, 30)); const guest = log.length; auth({ uid: "me" }); await new Promise(r => setTimeout(r, 60)); const one = log.length; if (!allowed){ on[".info/connected"]({ val: () => false }); on[".info/connected"]({ val: () => true }); await new Promise(r => setTimeout(r, 60)); } return { guest, log, again: log.length - one }; };
  const yes = await run(true), no = await run(false);
  check("somebody with no ID asks for nothing", yes.guest === 0 && no.guest === 0);
  const u = yes.log.findIndex(x => /^update/.test(x)), l = yes.log.findIndex(x => /^on leaving/.test(x)); check("the clean-up is asked for before the seat is taken", l >= 0 && l < u); same("one seat, with its pass", yes.log[u], "update seats/#,pass/me/#");
  check("without the rule it never writes, and doesn't ask again", !no.log.some(x => /update|leaving/.test(x)) && no.again === 0);
  check("a new connection is left to the page for a second (v2.191.0)", /calm = 1000;/.test(code) && /else soon\(\);/.test(code) && /TPTally\.attach\(db\)/.test(read("conn.js")));
  check("somebody whose four seats hang is looked at again (v2.191.0)", /setTimeout\(sit, 60000\)/.test(code));
  check("the hours under the chart are short in Korean (v2.191.0)", /ko\(\) \? h \+ "시"/.test(busy));
  console.log("check-v21820: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
})();
