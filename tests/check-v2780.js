// check-v2780 — study plan lands on the setup, Origin explains its levels,
// Stamp names its translation, "Try again" is single player only (v2.78.0).
// The owner, 24 Dec 2026: agreed to three journey fixes from the recite-screen
// walk, and "'Try Again' shouldn't appear anywhere but Single Player".
// Fails if: a study plan's hand-over stops opening the solo setup or
// naming the verses; Origin's level line or its per-level option text goes;
// Stamp's verse line loses the translation; a game shows Try again while a
// room is joined (it showed on a room round's own result before); a
// non-game "retry" is labelled Try again again; any new string is missing
// its Korean.
// node tests/check-v2780.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const fv = read("fast-victorious.html"), st = read("stamp.html"), org = read("origin.html"), app = read("app-common.js");
const strip = s => s.replace(/<!--[\s\S]*?-->/g, "");

// 1. Study plan → solo setup with the verses named.
const hand = fv.slice(fv.indexOf('sessionStorage.getItem("tpStudyPassage")'), fv.indexOf('\nRRG.nameField($("mpNameInput")'));
check("study plan hand-over opens the solo setup", /sdSetChooseStep\("solo"\)/.test(hand));
check("study plan hand-over names the verses", /planPick = d;\s*planPickPaint\(\);/.test(hand));
check("setup panel has the plan line under its title", /data-i18n="sd\.setupH"[^\n]*\n[\s\S]{0,400}<p class="plan-pick" id="planPickNote" hidden><\/p>/.test(fv));
check("the plan line goes once the player picks other verses", /else planPick = null;/.test(fv) && /\["versionSel", "chapterSel", "endChapterSel", "fromSel", "toSel"\]\.forEach[\s\S]{0,200}planPickPaint/.test(hand));

// 2. Origin's levels explained.
check("Origin has the level line under the controls", /<p class="level-note" id="levelNote"/.test(strip(org)));
check("level line updates on every level change (list, select, Sealed, language)",
  /function buildPctOptions\(\)\{[\s\S]*?updateLevelNote\(\);\n\}/.test(org) &&
  /releaseFocus\(e\.target\);\s*updateLevelNote\(\);/.test(org) &&
  /lastPct\[currentTranslation\]=globalPct;\s*updateLevelNote\(\);\s*applyWordCount\(\);/.test(org) &&
  /tp-lang-change',function\(\)\{[\s\S]{0,200}buildPctOptions\(\)/.test(org));
check("each exam level names its chapters in the list", /tpT\(wide\?"org\.lvlOpt":"org\.lvlOptShort", \{ id: l\.id, a: a, b: b \}\)/.test(org));
for (const k of ["org.lvlOpt", "org.lvlOptShort", "org.noteExam", "org.notePct", "org.noteZero", "org.noteFull"]){
  const m = org.match(new RegExp('"' + k.replace(/\./g, "\\.") + '": \\{ en: "([^"]+)", ko: "([^"]+)" \\}'));
  check("Origin " + k + " has English and Korean", !!(m && m[1] && m[2] && m[1] !== m[2]));
}
// Run updateLevelNote with the page's own LEVELS.
const grab = (src, name) => { const i = src.indexOf("function " + name + "("); let d = 0, j = src.indexOf("{", i); for (let k = j; k < src.length; k++){ if (src[k] === "{") d++; else if (src[k] === "}" && --d === 0) return src.slice(i, k + 1); } return ""; };
const strs = {}; (org.match(/"org\.(?:noteExam|notePct|noteZero|noteFull)": \{ en: "[^"]+", ko: "[^"]+" \}/g) || []).forEach(l => { const m = l.match(/"([^"]+)": \{ en: "([^"]+)", ko: "([^"]+)" \}/); strs[m[1]] = { en: m[2], ko: m[3] }; });
const el = { textContent: "" };
const ctx = { document: { getElementById: () => el }, STR: strs, LANG: "en" };
vm.createContext(ctx);
vm.runInContext(org.match(/const LEVELS=\[[\s\S]*?\];/)[0].replace("const LEVELS", "var LEVELS") + "\nvar EXAM_PER_LEVEL=100; var globalPct=30, examLevel='A';\n" +
  "function layoutInfoSync(){}\nfunction tpT(k,p){ var s=STR[k][LANG]; for (var x in (p||{})) s=s.split('{'+x+'}').join(p[x]); return s; }\n" + grab(org, "updateLevelNote"), ctx);
const note = (pct, lvl, lang) => { ctx.LANG = lang; vm.runInContext("globalPct=" + JSON.stringify(pct) + "; examLevel=" + JSON.stringify(lvl) + "; updateLevelNote();", ctx); return el.textContent; };
check("level B reads as an exam on Revelation 4–7", /Level B is an exam on Revelation 4–7: 100 words/.test(note("exam", "B", "en")));
check("level G in Korean names 20–22장", /레벨 G는 계시록 20–22장 시험/.test(note("exam", "G", "ko")));
check("30% says about 30% hidden", /^30%: about 30%/.test(note(30, "A", "en")));
check("100% says every word is hidden (not 'about 100%')", /^100%: every word is hidden/.test(note(100, "A", "en")));
check("0% says nothing is hidden", /^0%: nothing is hidden/.test(note(0, "A", "en")));

check("Origin's exam score says Level / 레벨 in the screen language", /'<span class="lvl-score">'\+tpT\("org\.level"\)\+' '\+lv\.id/.test(org));
// 3. Stamp names the translation.
check("Stamp's verse line adds the translation", /RRG\.verName\(stPlay\.ver\)/.test(st) && /stPlay\.ver = room\.passage\.ver;/.test(st) && /stPlay\.ver = stSolo\.passage\.ver;/.test(st));

// 4. Try again: single player only.
for (const [n, s] of [["Fast & Victorious", fv], ["Stamp the Word", st]]){
  check(n + ": Try again hidden whenever a room is joined", /\$\("retryBtn"\)\.style\.display = inRoom \? "none" : "";/.test(s));
  check(n + ": no other code shows Try again", !/\$\("retryBtn"\)\.style\.display = (?!inRoom)/.test(s));
}
const tryLabels = [];
fs.readdirSync(root).filter(f => /\.(html|js)$/.test(f)).forEach(f => {
  const s = read(f);
  (s.match(/[A-Za-z]+:\s*\{ en: "Try again"/g) || []).forEach(m => tryLabels.push(f + " " + m.split(":")[0]));
  (s.match(/"[\w.]+":\s*\{ en: "Try again"/g) || []).forEach(m => tryLabels.push(f + " " + m.split(":")[0]));
  if (/>Try again</.test(s) && !/id="retryBtn" class="primary" data-i18n="sd\.tryAgain">Try again</.test(s)) tryLabels.push(f + " markup");
});
check("the only 'Try again' label is the games' solo button (found: " + tryLabels.join(", ") + ")", tryLabels.length === 1 && /app-common\.js "sd\.tryAgain"/.test(tryLabels[0]));
check("review load-failure buttons say Reload / 다시 불러오기", /retry:\s+\{ en: "Reload", ko: "다시 불러오기" \}/.test(read("review.js")) && /retry:\s+\{ en: "Reload", ko: "다시 불러오기" \}/.test(read("review-page.js")));
check("without a study plan the line doesn't speak of one (v2.633.0)", /planPick\.plan === false \? "sd\.freePick" : "sd\.planPick"/.test(fv) && /plan: !!goal\.id/.test(read("goals.js")) && /"sd\.freePick":\s*\{ en: "Chosen for you: \{ref\} · \{ver\}", ko: "[^"]+" \}/.test(app));
check("sd.planPick has English and Korean", /"sd\.planPick":\s*\{ en: "Today's verses from your study plan: \{ref\} · \{ver\}", ko: "[^"]+" \}/.test(app));

console.log(fail ? `check-v2780: ${pass} passed, ${fail} FAILED` : `check-v2780: all ${pass} passed`);
process.exit(fail ? 1 : 0);
