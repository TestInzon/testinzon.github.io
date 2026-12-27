// check-v21400 — Impostor's narrator (v2.140.0): every line recorded, English
// and Korean alike, the same on every device, Cinematic mode only. And no line
// may tell the room who holds which role (the owner, 26 Dec 2026).
// node tests/check-v21400.js — runs impostor-narrator.js itself.
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
function world(lang, count){
  const w = { t: 0, q: [], played: [], stopped: [], fetched: [], on: null, bar: null };
  const later = (f, ms, every) => { const j = { f, at: w.t + (ms || 0), every }; w.q.push(j); return j; }, drop = j => { w.q = w.q.filter(x => x !== j); };
  const node = () => ({ textContent: "", hidden: true, offsetWidth: 0, classList: { add(){}, remove(){} }, setAttribute(){} });
  const c = { IMP_DAYS: 4, IMP_DAYS_ONE: 2, impCinematic: () => true, impCountNow: () => ({ n: count || 1 }), RRG: { langPref: () => lang }, impState: { code: "ABC234", room: { status: "playing", imp: { phase: "night" } } }, Date: { now: () => w.t },
    TPSfx: { clip: n => { w.played.push([w.t, n]); return true; }, stopClip: n => w.stopped.push([w.t, n]), preloadClips: a => w.fetched.push(...a) },
    document: { createElement: () => (w.bar = node()), body: { appendChild(){} }, addEventListener: (e, f) => { if (e === "imp:moment") w.on = f; } },
    setTimeout: (f, ms) => later(f, ms), clearTimeout: drop, setInterval: (f, ms) => later(f, ms, ms), clearInterval: drop };
  c.window = c; vm.runInNewContext(read("impostor-narrator.js"), c);
  w.imp = c.impState.room.imp; w.state = c.impState; w.N = c.ImpNarrator;
  w.run = ms => { const end = w.t + ms; for (;;){ const j = w.q.filter(x => x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!j) break; w.t = j.at; if (j.every) j.at += j.every; else drop(j); j.f(); } w.t = end; };
  w.moment = (name, d) => { if (name === "night" || name === "clues") w.imp.phase = name; w.on({ detail: Object.assign({ name, round: 1, day: 1, impostors: 1, cinematic: true }, d) }); };
  w.said = () => w.played.map(p => p[1].replace(/^nar-..-|-\d+b?$/g, ""));
  return w;
}
const en = world("en"), ko = world("ko"), T = en.N.lines(), names = Object.keys(T);

// 1. The recordings
// The narrator itself names each clip: a recording made again has a new name.
const clipOf = (l, m, i) => { for (let t = 0; ; t++){ const x = (l === "en" ? en : ko).N.line(m, { code: "A", turn: t }); if (x.text === T[m][i][l === "en" ? 0 : 1]) return x.clip; } };
const bad = [], want = new Set();
names.forEach(m => T[m].forEach((r, i) => ["en", "ko"].forEach((l, k) => {
  if (k && r[1] === null){ if (!/-one$/.test(m) || !T[m.replace(/-one$/, "")][i][1]) bad.push(m + " has no Korean"); return; }
  const f = clipOf(l, m, i) + ".mp3", p = path.join(root, "assets/sfx", f); want.add(f);
  const b = fs.existsSync(p) ? fs.readFileSync(p) : Buffer.alloc(0);
  if (b.length < 5000 || b.length > 95000) bad.push(f + " " + b.length);
  else if (Math.abs(b.length / 8 - r[2 + k]) > 260) bad.push(f + " is not as long as the page thinks");   // 64 kbit/s: 8 bytes a ms
  if (!(r[2 + k] > 1000 && r[2 + k] <= (/^tonight|-watch$/.test(m) ? 12000 : 5600))) bad.push(f + " runs " + r[2 + k] + " ms");
})));
check("every line has its recording, in both languages, and none is too long: 12 s for a night's story, 5.6 s for the others" + (bad.length ? ": " + bad.join(", ") : ""), !bad.length);
check("no recording is left over", fs.readdirSync(path.join(root, "assets/sfx")).filter(f => /^nar-/.test(f)).every(f => want.has(f)));
check("nothing grim: taken, saved and banished, never killed", !/kill|dead|die\b|death|murder|죽|살해|처형|사망/i.test(JSON.stringify(T)));
check("nobody is silenced any more", !/silen|침묵|every voice|목소리/i.test(JSON.stringify(T)));
const nights = names.filter(m => /^(night|tonight)/.test(m)).flatMap(m => T[m]);
check("no line of the night calls on one role alone: only that player would move", nights.every(r => !/(^|[.!?…] )(Impostors?|Guardian|Watchman),|open your eyes|wake up/i.test(r[0]) && !/눈을 (떠|뜨)|(임포스터|수호자|파수꾼)(은|는|님)/.test(r[1])));
check("a night of choosing calls on everyone", ["tonight", "tonight-watch", "night-first-watch"].every(m => T[m].every(r => /Everyone, (make your choice|choose)\.$/.test(r[0]) && /모두 선택해 주세요\.$/.test(r[1]))));
check("the Watchman is named only where the game has one", ["tonight", "night-first"].every(m => T[m].every(r => !/Watchman|only wants the truth|파수꾼|진실/.test(r.join(" ")))));
check("English lines are English and Korean lines Korean", names.every(m => T[m].every(r => !/[가-힣]/.test(r[0]) && (r[1] === null || !/[A-Za-z]/.test(r[1])))));

const slips = [];
["tonight", "tonight-watch", "night-first-watch"].forEach(m => T[m].forEach((r, i) => ["en", "ko"].forEach((l, k) => {
  let x; for (let t = 0; !x || x.text !== r[k]; t++) x = (k ? ko : en).N.line(m, { code: "A", turn: t });
  const p = x.parts, ends = p.map((a, j) => (j + 1 < p.length ? p[j + 1][0] : x.ms + 600) - a[0]);
  if (p.length < 2 || p.map(a => a[1]).join(" ") !== r[k] || p[0][0] !== 0 || ends.some(e => e < 1600 || e > 5200) || p.some(a => a[1].length > 62)) slips.push(x.clip + " " + JSON.stringify(p));
})));
check("a night's story is written a sentence at a time, with the voice: none lost, none too short to read, none a wall of words" + (slips.length ? ": " + slips.join(", ") : ""), !slips.length);
{ const v = world("en"); v.moment("night", { calls: ["impostor", "guardian"], day: 2 }); v.run(200); const a = v.bar.textContent; v.run(v.N.line("tonight", { code: "ABC234", turn: 7 }).ms - 400); const z = v.bar.textContent; v.run(1500);
  check("the subtitle moves on with the voice, ends on the call to everybody, and goes", a !== z && /^Everyone, /.test(z) && v.bar.hidden); }

// 2. The same version everywhere, three of each moment, and never twice running
const off = [], num = x => x.clip.match(/-(\d+)b?$/)[1];
names.forEach(m => { for (const code of ["ABC234", "ZZZ999", "K7M2PQ"]) for (let t = 6; t < 30; t++){
  const a = en.N.line(m, { code, turn: t }), b = ko.N.line(m, { code, turn: t }), next = en.N.line(m, { code, turn: t + 1 });
  if (num(a) !== num(b)) off.push(m + " EN/KO");
  if (T[m].length < 3 || a.text === next.text) off.push(m + " repeats");
} });
check("English and Korean screens hear the same version, a new one each day" + (off.length ? ": " + [...new Set(off)].join(", ") : ""), !off.length);
check("the first night never says another day ends", [...Array(40).keys()].every(t => !/Another day/.test(en.N.line("night", { code: "ABC234", turn: t, first: true }).text)));

// 3. A round, moment by moment
const five = { calls: ["impostor", "guardian"] }, seven = { calls: ["impostor", "guardian", "watchman"], impostors: 2 }, at = (o, x) => Object.assign({}, o, x);
let w = world("en"); w.moment("deal"); w.moment("night", at(five, { first: true, quiet: true })); w.run(9000);
check("five players: the first night is said to be safe", w.said().slice(-1)[0] === "night-first" && w.played.slice(-1)[0][0] + T["night-first"][0][2] <= 8500);
w.imp.phase = "clues"; w.moment("morning-quiet"); w.run(6000); w.moment("night", at(five, { day: 2 })); w.run(14000);
check("their second night is one story for everybody", w.said().slice(-1)[0] === "tonight");
check("only what the day can use is fetched, before it is needed", w.fetched.length > 10 && new Set(w.fetched).size <= 60 && w.played.every(p => w.fetched.includes(p[1])));
w.imp.phase = "clues"; w.moment("morning-taken", { pid: "b", day: 2 }); w.run(1500); w.moment("clues", { day: 1 }); w.run(9000);
check("the morning is finished before the clues are asked for, or they are left to the screen", w.said().slice(-2).concat("x").indexOf("taken") !== -1 && !w.stopped.some(s => /taken/.test(s[1]) && s[0] < w.played.find(p => /taken/.test(p[1]))[0] + 2600));
w.moment("morning-saved", { pid: "b", day: 3 }); check("somebody saved has a line of its own", w.said().slice(-1)[0] === "saved");
w = world("ko"); w.moment("night", at(seven, { first: true })); w.run(14000);
check("seven players: safe, and everybody chooses, since the Watchman watches already", w.said().join() === "night-first-watch");
for (const l of ["en", "ko"]){
  const all = [{}, { b: { role: "impostor" } }, { c: { role: "innocent" } }, { b: { role: "impostor" }, c: { role: "innocent" } }].map(out => { const v = world(l); v.imp.out = out; v.moment("night", at(seven, { day: 3 })); v.run(20000); return v.played.map(p => p.join()).join(); });
  check(l + ": the night sounds the same whoever is out", new Set(all).size === 1 && /tonight-watch/.test(all[0]));
}
w = world("en"); w.moment("night", { quiet: true, first: true, calls: ["impostor"] }); w.run(9000);
check("three or four players: no word of a rule their game doesn't have", w.said()[0] === "night" && !w.said().some(x => /first|tonight/.test(x)));
w = world("en"); w.imp.size = 5; w.moment("night", { quiet: true, first: true, calls: [] }); w.run(9000);
check("a quiet first night without its list of roles goes by the starting size", w.said().slice(-1)[0] === "night-first");
w = world("en"); w.moment("vote"); w.run(3000); w.moment("tie"); w.run(4200); w.moment("stand", { pid: "b" }); w.run(3500); w.moment("decide"); w.run(3500); w.moment("stays", { pid: "b" }); w.run(3000);
check("the stand: drawn, heard, decided, stays", w.said().join() === "vote,tied,stand,decide,stays");
w.moment("stand", { pid: "c" }); w.run(3500); w.moment("banished", { pid: "c" }); w.run(1000); w.moment("note", { pid: "c" }); w.run(5000);
check("a second one on the stand is called up too, and the last note waits for the line before it", w.said().slice(-3).join() === "stand,banished,note" && !w.stopped.some(s => /banished/.test(s[1]) && s[0] < w.played.slice(-1)[0][0] - 700));
w = world("en"); w.imp.phase = "debate"; w.moment("debate"); w.run(300); w.imp.phase = "vote"; w.moment("vote");
check("a new screen cuts the old line off", w.stopped.some(s => /debate/.test(s[1])) && w.said().slice(-1)[0] === "vote");
w.moment("debate"); w.moment("vote");
check("a page that flickers back a phase doesn't say it twice", w.said().filter(x => x === "vote").length === 1 && w.said().filter(x => x === "debate").length === 1);
w.imp.phase = "steal"; w.imp.result = { accusedId: "b", tied: ["b", "c"] }; w.run(4000); w.moment("was-impostor", { pid: "b" });
w.imp.phase = "results"; w.imp.result.stealSuccess = true; const n0 = w.played.length; w.run(4000); w.moment("innocents-win");
check("no victory line when the impostor stole the word", w.played.length === n0);
w = world("en"); w.moment("deal", { impostors: 2 }); w.imp.phase = "night"; w.moment("was-impostor", { impostors: 2, day: 2 });
check("the first of two caught: one is still hiding", w.said().slice(-1)[0] === "one-more");
check("and that line was fetched the day before", w.fetched.includes(w.played[w.played.length - 1][1]));
w = world("en"); ["deal", "night", "morning-taken", "stand", "note", "debate", "vote", "banished", "was-impostor", "innocents-win"].forEach(m => w.moment(m, { cinematic: false })); w.run(9000);
check("fast mode has no narrator", !w.played.length && !w.bar);
w = world("en"); w.moment("night", five); w.run(300); w.state.room = null; w.run(400);
check("leaving the room ends it within half a second", w.stopped.length === 1 && w.bar.hidden && !w.N.speaking());

// 4. The page
const html = read("impostor.html"), app = read("app-common.js"), css = read("impostor-cine.css");
check("impostor.html loads it after the film", html.indexOf("impostor-narrator.js?v=") > html.indexOf("impostor-cine.js?v=") && html.indexOf("impostor-cine.js?v=") > 0);
check("the subtitle never takes a tap", /\.imp-narrator\{[^}]*pointer-events:none/.test(css));
check("the music steps back while it speaks", /const behind = [^;]*ImpNarrator\.speaking\(\)\)[^;]*;/.test(read("impostor-cine.js")) && /want\.behind \? BEHIND/.test(read("music.js")));
// Whatever a night of any day asks for was fetched in the lobby already: with one impostor (two days) and with two (four).
[["en", 3, 1], ["ko", 5, 1], ["en", 8, 2], ["ko", 10, 2]].forEach(([l, n, count]) => {
  const w = world(l, count), R = read("impostor-rounds.js"), days = +new RegExp(count > 1 ? "IMP_DAYS = (\\d+)" : "IMP_DAYS_ONE = (\\d+)").exec(R)[1], players = {}; for (let i = 0; i < n; i++) players["p" + i] = { name: "x" };
  Object.assign(w.state.room, { round: 0, players }); w.N.ahead(w.state.room); const ready = new Set(w.fetched), late = [];
  for (let day = 0; day <= days; day++){ w.fetched.length = 0; w.moment(day ? "night" : "deal", { round: 1, day: day || 1, first: day < 2, calls: n >= 7 ? ["guardian", "watchman"] : n >= 4 ? ["guardian"] : [] }); late.push(...w.fetched.filter(x => !ready.has(x))); }
  check(`${l}, ${n} players, ${days} days: no line of the narrator is fetched during the round` + (late.length ? ": " + late.length + ", " + late.slice(0, 3) : ""), ready.size > 25 && !late.length);
});
// The voices' credit: the foot of the page, tests/check-v21600.js
console.log("check-v21400: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
