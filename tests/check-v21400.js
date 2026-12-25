// check-v21400 — Impostor's narrator (v2.140.0): every line recorded, English
// and Korean alike, the same on every device, Cinematic mode only.
// node tests/check-v21400.js — runs impostor-narrator.js itself.
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
function world(lang){
  const w = { t: 0, q: [], played: [], stopped: [], fetched: [], on: null, bar: null };
  const later = (f, ms, every) => { const j = { f, at: w.t + (ms || 0), every }; w.q.push(j); return j; }, drop = j => { w.q = w.q.filter(x => x !== j); };
  const node = () => ({ textContent: "", hidden: true, offsetWidth: 0, classList: { add(){}, remove(){} }, setAttribute(){} });
  const c = { RRG: { langPref: () => lang }, impState: { code: "ABC234", room: { status: "playing", imp: { phase: "night" } } }, Date: { now: () => w.t },
    TPSfx: { clip: n => { w.played.push([w.t, n]); return true; }, stopClip: n => w.stopped.push([w.t, n]), preloadClips: a => w.fetched.push(...a) },
    document: { createElement: () => (w.bar = node()), body: { appendChild(){} }, addEventListener: (e, f) => { if (e === "imp:moment") w.on = f; } },
    setTimeout: (f, ms) => later(f, ms), clearTimeout: drop, setInterval: (f, ms) => later(f, ms, ms), clearInterval: drop };
  c.window = c; vm.runInNewContext(read("impostor-narrator.js"), c);
  w.imp = c.impState.room.imp; w.state = c.impState; w.N = c.ImpNarrator;
  w.run = ms => { const end = w.t + ms; for (;;){ const j = w.q.filter(x => x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!j) break; w.t = j.at; if (j.every) j.at += j.every; else drop(j); j.f(); } w.t = end; };
  w.moment = (name, d) => { if (name === "night" || name === "clues") w.imp.phase = name; w.on({ detail: Object.assign({ name, round: 1, day: 1, impostors: 1, cinematic: true }, d) }); };
  w.said = () => w.played.map(p => p[1].replace(/^nar-..-|-\d+$/g, ""));
  return w;
}
const en = world("en"), ko = world("ko"), T = en.N.lines(), names = Object.keys(T);

// 1. The recordings
const bad = [], want = new Set();
names.forEach(m => T[m].forEach((r, i) => ["en", "ko"].forEach((l, k) => {
  if (k && r[1] === null){ if (!/-one$/.test(m) || !T[m.replace(/-one$/, "")][i][1]) bad.push(m + " has no Korean"); return; }
  const f = "nar-" + l + "-" + m + "-" + (i + 1) + ".mp3", p = path.join(root, "assets/sfx", f); want.add(f);
  const b = fs.existsSync(p) ? fs.readFileSync(p) : Buffer.alloc(0);
  if (b.length < 5000 || b.length > 60000) bad.push(f + " " + b.length);
  else if (Math.abs(b.length / 8 - r[2 + k]) > 260) bad.push(f + " is not as long as the page thinks");   // 64 kbit/s: 8 bytes a ms
  if (!(r[2 + k] > 1000 && r[2 + k] <= 5600)) bad.push(f + " runs " + r[2 + k] + " ms");
})));
check("every line has its recording, in both languages, and none is longer than 5.6 s" + (bad.length ? ": " + bad.join(", ") : ""), !bad.length);
check("no recording is left over", fs.readdirSync(path.join(root, "assets/sfx")).filter(f => /^nar-/.test(f)).every(f => want.has(f)));
check("nothing grim: silenced and banished, never killed", !/kill|dead|die\b|death|murder|죽|살해|처형|사망/i.test(JSON.stringify(T)));
check("English lines are English and Korean lines Korean", names.every(m => T[m].every(r => !/[가-힣]/.test(r[0]) && (r[1] === null || !/[A-Za-z]/.test(r[1])))));

// 2. The same version everywhere, and never twice running
const off = [];
names.forEach(m => { for (const code of ["ABC234", "ZZZ999", "K7M2PQ"]) for (let t = 6; t < 30; t++){
  const a = en.N.line(m, { code, turn: t }), b = ko.N.line(m, { code, turn: t }), next = en.N.line(m, { code, turn: t + 1 });
  if (a.clip.slice(-1) !== b.clip.slice(-1)) off.push(m + " EN/KO");
  if (T[m].length < 2 || a.text === next.text) off.push(m + " repeats");
} });
check("English and Korean screens hear the same version, a new one each day" + (off.length ? ": " + [...new Set(off)].join(", ") : ""), !off.length);
check("the first night never says another day ends", [...Array(40).keys()].every(t => !/Another day/.test(en.N.line("night", { code: "ABC234", turn: t, first: true }).text)));

// 3. A round, moment by moment
let w = world("en"); w.moment("deal"); w.moment("night", { first: true }); w.run(12000);
check("night, then the impostor is woken", w.said().join() === "night,wake-one");
check("the second line waits for the first", w.played[1][0] >= w.N.line("night", { code: "ABC234", turn: 6, first: true }).ms);
check("only what the day can use is fetched, before it is needed", w.fetched.length > 10 && new Set(w.fetched).size <= 30 && w.played.every(p => w.fetched.includes(p[1])));
w.imp.phase = "clues"; w.moment("morning", { pid: "b" }); w.run(1500); w.moment("clues"); w.run(9000);
check("the morning is finished before the clues are asked for, or they are left to the screen", w.said()[2] === "morning" && !w.stopped.some(s => /morning/.test(s[1]) && s[0] < w.played[2][0] + w.N.line("morning", { code: "ABC234", turn: 6 }).ms));
w.imp.phase = "debate"; w.moment("debate"); w.run(300); w.imp.phase = "vote"; w.moment("vote");
check("a new screen cuts the old line off", w.stopped.some(s => /debate/.test(s[1])) && w.said().slice(-1)[0] === "vote");
w.moment("debate"); w.moment("vote");
check("a page that flickers back a phase doesn't say it twice", w.said().filter(x => x === "vote").length === 1 && w.said().filter(x => x === "debate").length === 1);
w.imp.phase = "steal"; w.imp.result = { accusedId: "b", tied: ["b", "c"] }; w.moment("banished", { pid: "b" }); w.moment("tie"); w.run(4000); w.moment("was-impostor", { pid: "b" });
check("a tied vote says it was tied, and only then who", w.said().slice(-2).join() === "tie,was-impostor");
w.imp.phase = "results"; w.imp.result.stealSuccess = true; const n0 = w.played.length; w.run(4000); w.moment("innocents-win");
check("no victory line when the impostor stole the word", w.played.length === n0);
w = world("en"); w.moment("deal", { impostors: 2 }); w.moment("night", { impostors: 2 }); w.run(11000);
check("two impostors are woken together", w.said()[1] === "wake");
w.imp.phase = "night"; w.imp.last = { accusedId: "b", role: "impostor" }; w.moment("was-impostor", { impostors: 2, day: 2 });
check("the first of two caught: one is still hiding", w.said().slice(-1)[0] === "one-more");
check("and that line was fetched the day before", w.fetched.includes(w.played[w.played.length - 1][1]));
w.imp.out = { b: { role: "impostor" } }; w.run(5000); w.moment("night", { impostors: 2, day: 2 }); w.run(11000);
check("the one left is woken alone", w.said().slice(-1)[0] === "wake-one");
w = world("ko"); w.moment("night", { quiet: true }); w.run(9000);
check("a night with no silencing never asks for a choice", w.said()[0] === "night" && !w.said().some(x => /wake/.test(x)));
w = world("en"); ["deal", "night", "morning", "debate", "vote", "banished", "was-impostor", "innocents-win"].forEach(m => w.moment(m, { cinematic: false })); w.run(9000);
check("fast mode has no narrator", !w.played.length && !w.bar);
w = world("en"); w.moment("night"); w.run(300); w.state.room = null; w.run(400);
check("leaving the room ends it within half a second", w.stopped.length === 1 && w.bar.hidden && !w.N.speaking());

// 4. The page
const html = read("impostor.html"), app = read("app-common.js"), css = read("impostor-cine.css");
check("impostor.html loads it after the film", html.indexOf("impostor-narrator.js?v=") > html.indexOf("impostor-cine.js?v=") && html.indexOf("impostor-cine.js?v=") > 0);
check("the subtitle never takes a tap", /\.imp-narrator\{[^}]*pointer-events:none/.test(css));
check("the music steps back while it speaks", /ImpNarrator\.speaking\(\)\) \? \.12/.test(read("impostor-cine.js")));
const credit = { "impostor.html": "credit.narrator", "settings.html": "credit.voices", "fast-victorious.html": "credit.announcer", "stamp.html": "credit.announcer" };
check("the voices are credited wherever they are heard, in both languages", Object.keys(credit).every(f => read(f).includes('data-i18n="' + credit[f] + '"') && new RegExp('"' + credit[f].replace(".", "\\.") + '":\\s*\\{ en: "[^"]*elevenlabs\\.io", ko: "[^"]*[가-힣][^"]*elevenlabs\\.io"').test(app)));
console.log("check-v21400: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
