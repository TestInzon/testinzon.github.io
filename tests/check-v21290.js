// check-v21290.js — v2.129.0 · a made-up score never counts, an honest one is never touched.
// Runs fair.js with the games' own marking and points. Fails if: a claim above
// what was typed or stamped stands; an honest result, however fast a person can
// be, is changed; or a game shows the room before fair.js has seen it.
// node tests/check-v21290.js
const fs = require("fs"), path = require("path"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const F = require("../fair.js").TPFair, fv = read("fast-victorious.html"), st = read("stamp.html");
const cut = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const g = new Function(cut(fv, "function normWord(", "//__PURE_END__") + cut(fv, "function sdBestRun(", "const SESSION_FINISH_POINTS") + "return { tokenise: tokeniseWords, grade: gradeRecitation, bestRun: sdBestRun };")();
const s = new Function(cut(st, "const ST_SCORES", "// Where the next round starts") + "return { points: r => stWordPoints(r), verse: ST_SCORES.verse + ST_SCORES.firstStamp, S: ST_SCORES };")();
// ── Fast & Victorious ──
[["EN", "The revelation from Jesus Christ, which God gave him to show his servants what must soon take place."], ["KO", "예수 그리스도의 계시라 이는 하나님이 그에게 주사 반드시 속히 될 일을 그 종들에게 보이시려고"]].forEach(([l, text]) => {
  const tokens = g.tokenise(text), o = Object.assign({ key: l, tokens }, g), words = text.split(" ");
  const result = (typed, ms) => { const m = g.grade(tokens, g.tokenise(typed), "type"); return { transcript: typed, pct: m.pct, correct: m.correct, misspelt: m.misspelt, wrong: m.wrong, missed: m.missed, total: m.total, bestRun: g.bestRun(m.marks), durationMs: ms, submittedAt: 1000 + ms + 400 }; };
  const run = subs => F.answers({ startedAt: 1000, submissions: subs }, o).submissions;
  // Honest: perfect, half, slips, nothing at all, and the fastest typist there is (about 220 words a minute).
  const honest = { a: result(text, 60000), b: result(words.slice(0, 6).join(" "), 30000), c: result(text.replace(words[2], "zzz"), 45000), d: result("", 90000), e: result(text, Math.round(tokens.length * 60000 / 220)), f: result(words.slice().reverse().join(" "), 50000) };
  check(l + ": honest results stay exactly as they are", JSON.stringify(run(JSON.parse(JSON.stringify(honest)))) === JSON.stringify(honest));
  const fake = Object.assign(result(words.slice(0, 3).join(" "), 20000), { pct: 100, correct: tokens.length, wrong: 0, missed: 0, bestRun: 99 }), real = result(words.slice(0, 3).join(" "), 20000);
  const out = run({ x: fake }).x;
  check(l + ": 100% claimed on three words counts as three words", out.pct === real.pct && out.correct === 3 && out.missed === real.missed && out.bestRun === 3);
  check(l + ": a full score with no words is nothing", run({ x: { pct: 100, correct: 50, total: 50, durationMs: 1 } }).x.pct === 0);
  check(l + ": odd values don't get through", ["100", null, NaN, Infinity, 1e9].every(v => { const r = run({ x: Object.assign(result("", 5000), { pct: v, correct: v }) }).x; return r.pct === 0 && r.correct === 0; }));
  check(l + ": the whole text in one second counts from when it arrived", run({ x: Object.assign(result(text, 1000), { submittedAt: 41000 }) }).x.durationMs === 40000);
  check(l + ": and never less than it takes to type", run({ x: Object.assign(result(text, 1000), { submittedAt: 0 }) }).x.durationMs === g.tokenise(text).length * 200);
  check(l + ": wrong words made up for the bonus don't count", run({ x: Object.assign(result("", 5000), { wrong: 999 }) }).x.wrong === 0);
});
{ // A passage far too long to line up is still held to the words that are there, quickly.
  const long = Array.from({ length: 11000 }, (_, i) => "word" + i).join(" "), tokens = g.tokenise(long), t = Date.now();
  const r = F.answers({ startedAt: 0, submissions: { x: { transcript: long.split(" ").slice(0, 5000).join(" "), pct: 100, correct: 11000, total: 11000, durationMs: 3e6 } } }, Object.assign({ key: "long", tokens }, g)).submissions.x;
  check("a whole book: held to what was typed, without a stall", r.correct === 5000 && r.pct === 45 && Date.now() - t < 1500);
}
// ── Stamp the Word ──
{ const masks = [[1, 3, 5, 7], [2, 4, 6, 8, 9, 10], [1, 2]], o = Object.assign({ now: 61000 }, s), room = p => ({ status: "playing", startedAt: 1000, stampRound: { masks }, players: { x: p } });
  let run = 0, pts = 0; const honest = [];   // every stamp of a perfect round, first to every verse
  masks.forEach((m, v) => m.forEach((_, i) => { pts += s.points(++run); const end = i === m.length - 1; if (end) pts += s.S.verse + s.S.firstStamp; honest.push({ stRound: pts, stWords: run, stVerse: v + (end ? 1 : 0) }); }));
  check("a perfect round is never cut, at any stamp", honest.every(p => { const c = JSON.stringify(p); return JSON.stringify(F.stamps(room(JSON.parse(c)), o).players.x) === c; }));
  const cutTo = p => F.stamps(room(p), o).players.x;
  check("points with no stamps are nothing", cutTo({ stRound: 99999, stWords: 0, stVerse: 0 }).stRound === 0);
  check("and never pass the best a whole round can give", cutTo({ stRound: 1e9, stWords: 1e9, stVerse: 1e9 }).stRound === pts);
  check("words can't come faster than fingers", F.stamps(room({ stRound: pts, stWords: 12, stVerse: 3 }), Object.assign({}, o, { now: 1000 - 2500 })).players.x.stWords === 5);
  check("no clock yet: nobody is cut", cutTo.call(null, honest[5]).stRound === honest[5].stRound && F.stamps(room(Object.assign({}, honest[11])), Object.assign({}, o, { now: null })).players.x.stRound === pts);
  check("only a round in play is looked at", F.stamps(Object.assign(room({ stRound: 500 }), { status: "scoreboard" }), o).players.x.stRound === 500);
}
// ── Both games look first ──
[["fast-victorious.html", fv, /mpRenderRoom\(mpGateHold\(mpFair\(room\)\)\);/], ["stamp.html", st, /TPFair\.stamps\(room,[\s\S]{0,220}mpRenderRoom\(mpGateHold\(room\)\);/]].forEach(([f, src, re]) => {
  const on = cut(src, "function mpOnRoomValue(", "function mpAttachRoom(");
  check(f + ": the room goes through fair.js before it is shown", re.test(on));
  check(f + ": and there is no other way in", (src.match(/\bmpRenderRoom\([^)]*(snap|\.val\()/g) || []).length === 0 && /<script src="fair\.js\?v=/.test(src));
});
console.log((fail ? "FAILED" : "OK") + " check-v21290: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
