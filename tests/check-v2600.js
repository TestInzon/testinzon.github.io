// check-v2600 — 🔥 "Tongue of fire!" is earned by 25 correct words in a row (v2.60.0).
// The owner (23 Dec 2026) chose the unbroken run for the title that lost its
// speaking-room path in v2.36.0. Each submission carries bestRun (the
// longest run of correct words), and sessionAwardRound offers "tongue" at
// TONGUE_RUN or more. The how-to reads the same in English and Korean.
// node tests/check-v2600.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const fv = read("fast-victorious.html"), app = read("app-common.js");
const a = fv.indexOf("//__SESSION_PURE_START__"), b = fv.indexOf("//__SESSION_PURE_END__");
check("pure session section found", a > 0 && b > a);
const ctx = {};
vm.runInNewContext(fv.slice(a, b) + ";this.sdBestRun = sdBestRun; this.award = sessionAwardRound; this.TONGUE_RUN = TONGUE_RUN; this.TITLE_RANK = TITLE_RANK;", ctx);
check("TONGUE_RUN is 25 (the owner: \"First yup\" to 25 words)", ctx.TONGUE_RUN === 25);

// ── the run ──
const M = s => s.split("").map(c => ({ status: { c: "correct", m: "misspelt", w: "wrong", x: "missed" }[c] }));
check("no marks: 0", ctx.sdBestRun([]) === 0 && ctx.sdBestRun(null) === 0);
check("all correct: the whole length", ctx.sdBestRun(M("ccccc")) === 5);
check("a misspelt word ends a run", ctx.sdBestRun(M("cccmcc")) === 3);
check("a wrong word ends a run", ctx.sdBestRun(M("ccwcccc")) === 4);
check("a missed word ends a run", ctx.sdBestRun(M("cxcc")) === 2);
check("the longest run counts, not the last", ctx.sdBestRun(M("ccccccwcc")) === 6);

// ── the award ──
function round(entries){ return ctx.award(null, entries, { round: 1, playersPresent: entries.map(e => e.playerId), wordCount: 40 }).results; }
const base = { pct: 90, correct: 36, wrong: 4, total: 40, durationMs: 60000 };
{
  // Two finishers so the 25-run player isn't also "fastest" and is outranked only by haste.
  const r = round([
    Object.assign({}, base, { playerId: "a", bestRun: 25, durationMs: 90000, pct: 85 }),
    Object.assign({}, base, { playerId: "b", bestRun: 24, durationMs: 50000, pct: 92 })
  ]);
  check("25 in a row earns Tongue of fire", r.a.titleKey === "tongue");
  check("24 in a row does not", r.b.titleKey !== "tongue");
}
{
  const r = round([Object.assign({}, base, { playerId: "c", pct: 80 })]);
  check("a submission from an older build (no bestRun) is not offered it", r.c.titleKey !== "tongue");
}
{
  const r = round([Object.assign({}, base, { playerId: "d", pct: 100, correct: 40, wrong: 0, bestRun: 40 })]);
  check("a perfect game still shows Perfect scroll (higher priority)", r.d.titleKey === "perfect");
}
check("Tongue of fire keeps its place between haste and star", ctx.TITLE_RANK.tongue === ctx.TITLE_RANK.haste + 1 && ctx.TITLE_RANK.star === ctx.TITLE_RANK.tongue + 1);

// ── submissions carry bestRun ──
check("the player's submission carries bestRun", /total: grade\.total,\s*bestRun: sdBestRun\(grade\.marks\),\s*\/\/ v2\.60\.0: 🔥 Tongue of fire!\s*\/\/ v2\.8\.0/.test(fv));
check("bot submissions carry bestRun", /function botSubmit[\s\S]{0,900}bestRun: sdBestRun\(grade\.marks\)/.test(fv));
check("the old speaking-room path is gone", !/pct >= 85[\s\S]{0,80}tongue/.test(fv));

// ── how-to, English and Korean ──
check("registry how-to", app.indexOf('id: "showdown_tongue",        emoji: "🔥", name: "Tongue of fire!",            program: "showdown", howto: "Recite 25 words in a row without a mistake in a Fast & Victorious game." }') !== -1);
check("English and Korean how-to", app.indexOf('"ach.showdown_tongue.howto": { en: "Recite 25 words in a row without a mistake in a Fast & Victorious game.", ko: "빠른 승리 게임에서 실수 없이 25단어를 연속으로 맞히세요." }') !== -1);
check("no speaking-game how-to left", app.indexOf("speaking game") === -1 && app.indexOf("말하기 게임") === -1);

console.log(pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
