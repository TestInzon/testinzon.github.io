// check-v2970 — Korean player names (v2.97.0, the owner 24 Dec 2026).
// Fails if: a Korean name is refused, or an English one is treated differently
// than before; a name can look empty; two spellings of the same syllables are
// two names; any page keeps its own copy of the name pattern; a hint is in one
// language only; Korean swearing passes, or ordinary Korean is refused; Enter
// sends or saves while a syllable is still being put together; a renamed
// player's old name stays taken; or a 20-letter name can leave its box.
// node tests/check-v2970.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const app = read("app-common.js");
const pages = fs.readdirSync(root).filter(f => f.endsWith(".html"));

// 1. The rule itself, run.
const ctx = vm.createContext({ rrgT: k => k, RRG: {} });
vm.runInContext(app.slice(app.indexOf("const PROFANITY_BLOCKLIST"), app.indexOf("// Descriptions: the short line")) +
  app.slice(app.indexOf("function usernameKey("), app.indexOf("// Advisory live check")) +
  "\nthis.T = { v: validateUsername, p: containsProfanity, key: usernameKey, composing: rrgComposing };", ctx);
const T = ctx.T, twenty = "하나님의은혜로승리하는빌라델비아교회민준";
for (const n of ["민준", "민준 Kim_7", "서연-2", "ㅋㅋ 지우", twenty, "GraceKim", "Grace 7", "a_b-c"]) check("accepted: " + n, T.v(n).ok && T.v(n).name === n);
for (const [n, e] of [["김", "val.min"], [twenty + "가", "val.max"], ["민준!", "val.chars"], ["日本", "val.chars"], ["José", "val.chars"], ["\u3164\u3164", "val.chars"], ["\u115F\u1160", "val.chars"], ["  ", "val.choose"]]) check("refused: " + JSON.stringify(n), T.v(n).error === e);
const loose = "민준".normalize("NFD");
check("loose pieces become the same name", loose !== "민준" && T.v(loose).name === "민준" && T.key(loose) === T.key("민준"));

// 2. The same manners in Korean, and no innocent sentence caught.
for (const n of ["씨발", "씨-발", "씨1발", "시 발", "병신 민준", "개새끼", "ㅅㅂ", "보지"]) check("rude: " + n, T.p(n) && !T.v(n).ok);
for (const n of ["아저씨 발표", "질병 신고", "시발점", "다시 발견", "보지 마세요", "자지 말고 기도해요", "음녀 바벨론", "사탄은 거짓말쟁이", "광야 동산"]) check("ordinary: " + n, !T.p(n));
const bible = read("translations-korean.js").match(/[가-힣][가-힣 ,.]*/g) || [];
check("the Korean Revelation passes whole", bible.length > 300 && !bible.some(s => T.p(s)));

// 3. One copy of the rule; both languages say it.
for (const f of pages.concat("app-common.js")) check(f + " keeps no old pattern", !/\[A-Za-z0-9 _-\]\+\$/.test(read(f)));
check("the sign-in page asks the shared rule", /usernameCharsOk\(name\)/.test(read("index.html")));
for (const k of ["val.chars", "signin.checkChars"]){ const m = app.match(new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"')); check(k + " names Korean in both languages", m && /Korean/.test(m[1]) && /한글/.test(m[2]) && /영문/.test(m[2])); }

// 4. Enter while composing. Name, chat and clue boxes that act on Enter.
check("composing is told apart", T.composing({ isComposing: true }) && T.composing({ keyCode: 229 }) && !T.composing({ key: "Enter", keyCode: 13, isComposing: false }));
for (const [f, act] of [["profile.html", '$("edSaveBtn").click()'], ["fast-victorious.html", "chatSend()"], ["stamp.html", "chatSend()"], ["impostor.html", "impSubmitClue()"], ["impostor.html", "impChatSend()"]]){
  const line = read(f).split("\n").find(l => l.includes('"Enter"') && l.includes(act));
  check(f + ": Enter waits for the syllable, " + act, !!line && line.includes("!rrgComposing("));
}

// 5. A rename frees the old name, only if it is mine.
(async function(){
  for (const [owner, freed] of [["me", true], ["other", false], [null, false]]){
    let removed = false;
    ctx.RRG.user = { uid: "me" };
    ctx.RRG._db = { ref: () => ({ once: async () => ({ val: () => owner }), remove: async () => { removed = true; }, transaction: async f => { if (f(null) === null) removed = true; } }) };
    await ctx.RRG.releaseUsername("민준");
    check("old name owned by " + owner + (freed ? " is freed" : " is left"), removed === freed);
  }
  // 6. Long names stay in their boxes.
  const css = read("app.css"), pills = read("shell-pills.css"), race = read("race3d.js");
  check("a word wider than its box breaks", /\nbody\{ overflow-wrap:break-word; \}/.test(css) && /\.imp-vote-btn\{ max-width:100%; overflow-wrap:anywhere; \}/.test(css));
  check("the top bar's name keeps to the bar", /html \.tb-chip\{ min-width:0; \}/.test(pills) && /html \.tb-chip > span:last-child\{ min-width:0;[^}]*white-space:nowrap;[^}]*text-overflow:ellipsis/.test(pills));
  let drawn = "";
  const g = { measureText: s => ({ width: s.length * parseInt(g.font.match(/(\d+)px/)[1], 10) }), strokeText(){}, fillText(s){ drawn = s; } };
  const r = vm.createContext({ document: { createElement: () => ({ getContext: () => g }) }, THREE: { CanvasTexture: function(){} } });
  const a = race.indexOf("function nameTex("); vm.runInContext(race.slice(a, race.indexOf("\nconst cache", a)), r);
  r.nameTex(twenty, "#000", false); check("on the race track a long name keeps its beginning", drawn.startsWith("하나님") && drawn.endsWith("…") && g.measureText(drawn).width <= 600);
  r.nameTex("민준", "#000", false); check("and a short one is whole", drawn === "민준");
  console.log("check-v2970: " + pass + " passed, " + fail + " failed");
  process.exit(fail ? 1 : 0);
})();
