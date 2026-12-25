// check-v2890 — the ten findings of the UI-skills review and the outlined
// pale-gradient boxes (v2.89.0; the owner's yes, 24 Dec 2026).
// Fails if any of these comes back:
//  1 a solo result that moves on by itself        6 a marked word with no tap answer
//  2 the Leave pill on screen during a round       7 a review line that contradicts itself
//  3 a round that opens without the count-in or    8 "Not yet" on badges before they load
//    without the typing box selected               9 picker numbers squeezed off-centre
//  4 no score in Stamp solo / a silent wrong chip 10 room or host wording in solo
//  5 Home or Account pushing the page down late   11 a pale gradient on an outlined box
// node tests/check-v2890.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const fv = read("fast-victorious.html"), st = read("stamp.html"), app = read("app-common.js");
const fn = (src, name) => { const i = src.indexOf("\nfunction " + name + "("); if (i < 0) return ""; const j = src.indexOf("\n}", i); return src.slice(i, j + 2); };

// 1
check("F&V: a solo result has no timer", fn(fv, "showResult").length > 500 && !/setTimeout\([^;]*soloNextRound|beatMs/.test(fn(fv, "showResult")));
check("Stamp: a solo result has no timer", fn(st, "stSoloEndRound") && !/setTimeout|beatMs/.test(fn(st, "stSoloEndRound")) && !/beatTimer/.test(st));
check("Next round acts only from a result (double tap)", /soloPhase !== "result"\) return/.test(fn(fv, "soloNextRound")) && /soloPhase !== "result"\) return/.test(fn(st, "stSoloNext")));

// 2 — run each page's own rule and placement
[["F&V", fv], ["Stamp", st]].forEach(([n, src]) => {
  const ctx = { mpState: { active: true }, $: () => null };
  vm.createContext(ctx);
  vm.runInContext(fn(src, "sdLeaveOn") + fn(src, "sdPlacements"), ctx);
  const on = (s, b) => ctx.sdLeaveOn({ stage: s, beat: b || "" });
  check(n + ": no Leave pill while a round is played", !on("round", "recite") && !on("round", "") && !on("recite") && !on("countdown") && !on("pregame"));
  check(n + ": Leave pill on waiting and results", on("round", "waiting") && on("results") && on("result"));
  check(n + ": placement agrees", !ctx.sdPlacements("round", "recite", false).leaveWrap && !ctx.sdPlacements("recite", "", false).leaveWrap &&
    ctx.sdPlacements("round", "waiting", false).leaveWrap === "main" && ctx.sdPlacements("result", "", false).leaveWrap === "main");
  check(n + ": the round bar still has its ✕", /id="roundExitBtn"/.test(src) && /\$\("roundExitBtn"\)\.addEventListener\("click", function\(\)\{[\s\S]{0,500}else roundExit\(\);/.test(src));
  ctx.mpState.active = false;
  const cd = ctx.sdPlacements("countdown", "", true);
  check(n + ": a solo count-in places only the count", Object.keys(cd).join() === "countdownPanel");
});

// 3 — run F&V's solo start with a fake clock
(function(){
  const timers = []; let now = 1000; const log = [];
  const ctx = { Date: { now: () => now }, setTimeout: (f, ms) => { timers.push({ f, at: now + ms }); return timers.length; }, clearTimeout: i => { if (timers[i - 1]) timers[i - 1].dead = true; },
    mpState: { active: false }, sdStage: { soloPhase: "choose" }, soloMatch: { round: 1, total: 2, timer: null },
    passageSource: "chosen", soloDrawn: false, MP_COUNTDOWN_MS: 3600, mpCountdownMs: later => later ? 2400 : 3600, sdRenderRace(){}, sdApplyStage: () => log.push(ctx.sdStage.soloPhase),
    soloRoundStartedAt: 0, musicSoloRoundStart(){}, targetShow: t => log.push("clock@" + t), targetTimeMs: () => 1, getPassage: () => ({ tokens: [] }), mpSetGameStatus(){}, renderScaffold(){}, enterRoundChrome(){}, sdLiveGradeReset(){},
    $: () => ({ value: "x", classList: { remove(){} } }) };
  vm.createContext(ctx);
  vm.runInContext(fn(fv, "startSoloRound") + fn(fv, "soloCountdown") + fn(fv, "soloBegin"), ctx);
  ctx.startSoloRound();
  check("F&V solo: counts in first, no clock yet", log.join() === "countdown");
  timers.filter(t => !t.dead).forEach(t => { now = t.at; t.f(); });
  check("F&V solo: the clock starts when the count ends", log.join() === "countdown,clock@4600,recite" && ctx.soloRoundStartedAt === 4600);
  log.length = 0; timers.length = 0; ctx.startSoloRound(); ctx.sdStage.soloPhase = "choose"; timers.forEach(t => t.f());
  check("F&V solo: leaving during the count starts nothing", log.join() === "countdown");
})();
check("F&V: Try again runs the round start (fresh clock)", /\$\("retryBtn"\)[\s\S]{0,900}startSoloRound\(true\)/.test(fv));
check("F&V: the typing box is selected when a round opens, solo and room", /inp\.focus\(/.test(fn(fv, "sdFocusTyping")) && /d\.stage === "recite" \|\| \(d\.stage === "round" && d\.beat === "recite"\)\)\) sdFocusTyping\(\)/.test(fv));
check("Stamp: the word box is selected when a round opens", (st.match(/stInputFocus\((stSolo\.settings|stRoomSettings\(room\))\)/g) || []).length === 2 && /focus\(\{ preventScroll: true \}\)/.test(fn(st, "stInputFocus")));

// 4
check("Stamp solo: score and run are on screen", /id="stLiveScore"/.test(st) && /id="stLiveStreak"/.test(st) && /stLivePaint\(\)/.test(fn(st, "stRenderVerse")));
check("Stamp: typing and tapping share one wrong-word path", (st.match(/else stWrongWord\(/g) || []).length === 2 && /stSfx\.run = 0/.test(fn(st, "stWrongWord")) && /sfx\(/.test(fn(st, "stWrongWord")) && /st-wrong/.test(fn(st, "stWrongWord")));
const css = read("app.css");
check("the wrong word turns red and its line keeps its place", /#stageMain \.st-chip\.st-wrong[^{]*\{[^}]*color:var\(--red\)/.test(css) && /#stFeedback\{ min-height:/.test(css));

// 5
const home = read("home.html"), grand = read("grand.css"), acct = read("account.html");
check("Home holds Today's and Friends' places before the page's scripts", home.indexOf('hold("todayPanel"') > 0 && home.indexOf('hold("todayPanel"') < home.indexOf('id="studyPanel"'));
check("the held cards wait for the account before hiding", /is-held"\) && rvHasRRG\(\) && !RRG\.ready/.test(read("review.js")) && /!RRG\.ready && panel\.classList\.contains\("is-held"\)/.test(home));
check("Home's covers keep their shape before the art lands", /:not\(\.no-cover\) \.tile-visual\{[^}]*aspect-ratio:16 \/ 9/.test(grand) && !/has-cover \.tile-visual/.test(grand));
check("Account's status panel is there from the start", /<div class="panel" id="statusPanel">/.test(acct) && /\.status-hold\{ min-height:/.test(read("status.css")));

// 6, 8, 10 — the real app-common.js
(function(){
  const el = () => ({ classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } }, style: {}, setAttribute(){}, getAttribute(){ return null; }, appendChild(){}, addEventListener(){}, querySelectorAll(){ return []; }, querySelector(){ return null; }, dataset: {} });
  const ctx = { console, setTimeout(){ return 0; }, clearTimeout(){}, setInterval(){ return 0; }, clearInterval(){}, navigator: { language: "en", userAgent: "" }, location: { hash: "", pathname: "/", search: "", href: "" }, addEventListener(){}, matchMedia: () => ({ matches: false, addEventListener(){}, addListener(){} }),
    localStorage: { getItem: k => k === "tp_lang" ? ctx.__lang : null, setItem(){}, removeItem(){} }, sessionStorage: { getItem(){ return null; }, setItem(){}, removeItem(){} }, __lang: "en",
    document: Object.assign(el(), { documentElement: el(), body: el(), head: el(), createElement: el, getElementById: () => null, readyState: "loading", hidden: false }) };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  try { vm.runInContext(read("status.js"), ctx); } catch(e){}
  vm.runInContext(app + "\n;window.__R = RRG;", ctx);
  const R = ctx.__R;
  ["en", "ko"].forEach(L => {
    ctx.__lang = L;
    const w = R.markedWordHTML("throne", { status: "misspelt", said: 'thro"ne' }), x = R.markedWordHTML("Lamb", { status: "wrong", said: "lion" }), m = R.markedWordHTML("seven", { status: "missed" });
    check(L + ": every marked word can be tapped, focused and read out", [w, x, m].every(h => /data-mark-tip="[^"]+"/.test(h) && /tabindex="0"/.test(h) && /role="button"/.test(h) && !/ title=/.test(h)));
    check(L + ": the answer holds what was typed, safely", /thro&quot;ne/.test(w) && /lion/.test(x));
    const wait = R.achievementsHTML(null), none = R.achievementsHTML({});
    check(L + ": badges say nothing until the record loads", /ach-pending/.test(wait) && !/locked/.test(wait) && !wait.includes(R.t("ach.notYet")));
    check(L + ": a loaded, empty record still shows Not yet", /locked/.test(none) && none.includes(R.t("ach.notYet")));
    ["st.soloNextLine", "st.liveScore", "st.notNext", "sd.youMissed", "st.hideNoteRoom", "sd.hideNoteRoom"].forEach(k => {
      const t = R.t(k, { n: 3 });
      check(L + ": " + k + " is written in this language", t && t !== k && /[가-힣]/.test(t) === (L === "ko"));
      if (!/Room$/.test(k)) check(L + ": " + k + " says nothing of rooms or hosts", !/room|host|호스트|방에|방 안/i.test(t));
    });
  });
})();
check("both results mark words through the one maker", /RRG\.markedWordHTML/.test(fn(fv, "showResult")) && /RRG\.markedWordHTML/.test(read("review.js")) && !/class="w-(missed|misspelt|wrong)"/.test(fv + read("review.js")));
check("room wording is hidden while setting up solo", /data-choosestep="solo"\] #setupPanel :is\(\.room-only, \.multi-only\)\{ display:none/.test(css) && /class="note room-only" data-i18n="st\.hideNoteRoom"/.test(st) && /class="note room-only" data-i18n="sd\.hideNoteRoom"/.test(fv) && !/scaffold level|이 라운드의 도움 수준/.test(fv + read("app-common.js")));
check("Stamp's solo result uses its own line", /st\.soloNextLine/.test(fn(st, "stSoloPaint")) && !/st\.beatLine/.test(fn(st, "stSoloEndRound")));

// 7
check("Your reviews never claims nothing has slipped", !/No verse has slipped|놓친 구절이 없어요/.test(read("review-page.js")));

// 9
const gf = read("verse-picker.css");
check("picker buttons outrank the frame's button padding", /#stageMain, \.rv-card\) \.vp-verses \.vp-v\{[^}]*padding:0/.test(gf) && /#stageMain, \.rv-card\) \.vp-chapters \.vp-ch,/.test(gf));

// 11 — an outlined box must not wear a pale top-to-bottom gradient. Read
// every stylesheet and page style: a rule (or the same selector's rules)
// with a border and a vertical gradient between light colours fails.
const light = c => { const h = c.match(/#([0-9a-f]{6}|[0-9a-f]{3})\b/i), r = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/); let v;
  if (h){ const x = h[1].length === 3 ? h[1].replace(/./g, "$&$&") : h[1]; v = [0, 2, 4].map(i => parseInt(x.substr(i, 2), 16)); } else if (r) v = [+r[1], +r[2], +r[3]];
  else return /var\(--(panel|inset|inset-2|paper|paper-2|field-bg)\b/.test(c); return Math.min(...v) >= 215; };
const bad = [];
fs.readdirSync(root).filter(f => /\.(css|html)$/.test(f)).forEach(f => {
  let c = read(f); if (/\.html$/.test(f)) c = (c.match(/<style[^>]*>[\s\S]*?<\/style>/g) || []).join("\n");
  c = c.replace(/\/\*[\s\S]*?\*\//g, "");
  const by = {};
  for (const m of c.matchAll(/([^{}]+)\{([^{}]*)\}/g)) m[1].trim().split(/,(?![^(]*\))/).forEach(s => { s = s.trim(); by[s] = (by[s] || "") + ";" + m[2]; });
  Object.keys(by).forEach(s => {
    const g = by[s].match(/(?<!repeating-)linear-gradient\((?:180deg|to bottom),\s*((?:[^()]|\([^()]*\))+)\)/);
    if (!g || !/(^|;)\s*border(-color)?:\s*(?!0\b|none)/.test(by[s])) return;
    const stops = g[1].split(/,(?![^(]*\))/);
    if (stops.length >= 2 && stops.every(light)) bad.push(f + " " + s);
  });
});
check("no outlined box with a pale gradient: " + bad.join(" | "), bad.length === 0);
console.log("check-v2890: " + (fail ? fail + " failed, " : "all ") + pass + " passed");
process.exit(fail ? 1 : 0);
