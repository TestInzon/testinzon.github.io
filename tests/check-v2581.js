// check-v2581 — game names follow the page language (v2.58.1).
// The owner, 23 Dec 2026: Stamp the Word is "말씀 도장" in Korean.
// Root cause of names staying English in Korean: they were written as
// fixed English outside the string tables (RRG.gameName, the game card
// title, the tab title, the achievement section label, Origin's own invite
// and session code). Origin's copy also didn't know Stamp at all, so a
// Stamp invite or session there said "Fast & Victorious" and opened that
// game. This fails if a game name is written as fixed English anywhere
// that isn't an English string-table value or markup a translation swaps.
// node tests/check-v2581.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
function dict(src){
  const out = {};
  const re = /^\s*"([a-zA-Z0-9_.]+)":\s*\{\s*en:\s*("(?:[^"\\]|\\.)*")\s*(?:,\s*ko:\s*("(?:[^"\\]|\\.)*"))?/gm;
  let m; while ((m = re.exec(src))) out[m[1]] = { en: JSON.parse(m[2]), ko: m[3] ? JSON.parse(m[3]) : null };
  return out;
}
const app = read("app-common.js"), org = read("origin.html");
const APP = dict(app), ORG = dict(org);

// 1. The Korean name, both dictionaries.
for (const [n, D] of [["app-common.js", APP], ["origin.html", ORG]]){
  check(n + ": nav.stamp is Stamp the Word / 말씀 도장", D["nav.stamp"] && D["nav.stamp"].en === "Stamp the Word" && D["nav.stamp"].ko === "말씀 도장");
  const latin = Object.entries(D).filter(([k, v]) => v.ko && /Stamp/.test(v.ko)).map(([k]) => k);
  check(n + ": no Korean string still says Stamp" + (latin.length ? " (" + latin.join(", ") + ")" : ""), !latin.length);
  const stampKo = Object.entries(D).filter(([k, v]) => v.en && /Stamp the Word/.test(v.en)).filter(([k, v]) => !/말씀 도장/.test(v.ko || "")).map(([k]) => k);
  check(n + ": every English 'Stamp the Word' string says 말씀 도장 in Korean" + (stampKo.length ? " (" + stampKo.join(", ") + ")" : ""), !stampKo.length);
}
check("tab titles have both languages", APP["page.stamp"] && /말씀 도장/.test(APP["page.stamp"].ko) && APP["page.showdown"] && /빠른 승리/.test(APP["page.showdown"].ko));
check("stamp.html's <title> is translated", /<title data-i18n="page\.stamp">/.test(read("stamp.html")));
check("fast-victorious.html's <title> is translated", /<title data-i18n="page\.showdown">/.test(read("fast-victorious.html")));

// 2. RRG.gameName in both languages (run the real function with a fake rrgT).
const gn = app.match(/RRG\.gameName = function\(game\)\{[\s\S]*?\n\};/);
check("found RRG.gameName", !!gn);
if (gn){
  for (const lang of ["en", "ko"]){
    const ctx = { RRG: {}, rrgT: k => (APP[k] || {})[lang] || k };
    vm.runInNewContext(gn[0], ctx);
    const want = lang === "en" ? ["Stamp the Word", "Fast & Victorious"] : ["말씀 도장", "빠른 승리"];
    check("gameName(stamp) in " + lang, ctx.RRG.gameName("stamp") === want[0]);
    check("gameName(showdown) in " + lang, ctx.RRG.gameName("showdown") === want[1]);
    check("gameName(no field) = Fast & Victorious in " + lang, ctx.RRG.gameName(undefined) === want[1]);
    check("gameName(impostor) in " + lang, ctx.RRG.gameName("impostor") === (lang === "en" ? "Impostor" : "임포스터"));
  }
}
check("the game card title comes from the string table", /#tcTitle"\)\.textContent = rrgT\("nav\." \+ key\)/.test(app));

// 3. Origin's own game helpers know all three games.
const tg = org.match(/function tpGameUrl\(game\)\{[^\n]*\}\n\s*function tpGameName\(game\)\{[^\n]*\}/);
check("found Origin's tpGameUrl/tpGameName", !!tg);
if (tg){
  for (const lang of ["en", "ko"]){
    const ctx = { tpT: k => (ORG[k] || {})[lang] || k };
    vm.runInNewContext(tg[0] + "; this.u = tpGameUrl; this.n = tpGameName;", ctx);
    check("Origin: stamp opens stamp.html", ctx.u("stamp") === "stamp.html");
    check("Origin: impostor opens impostor.html", ctx.u("impostor") === "impostor.html");
    check("Origin: no game field opens fast-victorious.html", ctx.u(undefined) === "fast-victorious.html");
    check("Origin: Stamp's name in " + lang, ctx.n("stamp") === (lang === "en" ? "Stamp the Word" : "말씀 도장"));
  }
}
check("Origin's session pill and invite Join use tpGameUrl", /HUB \+ tpGameUrl\(s\.game\)/.test(org) && /location\.replace\(tpGameUrl\(inv\.game\)\)/.test(org));
check("Origin has the Stamp session-waiting string", ORG["org.sessionWaitingStamp"] && /말씀 도장/.test(ORG["org.sessionWaitingStamp"].ko));

// 4. Sweep: no game name as fixed English in code. Allowed: an `en:` value,
// a line whose markup carries data-i18n, the achievement defs (their English
// is the source the table is checked against), GAME_CARDS titles (data only),
// the showdown.html redirect stub, and visits.js (labels on the owner's own
// figures, which no visitor sees).
const NAME = /Stamp the Word|Fast &(?:amp;)? Victorious/;
const bad = [];
fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f) && f !== "showdown.html" && f !== "visits.js").forEach(f => {
  const s = read(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/<!--[\s\S]*?-->/g, "");
  s.split("\n").forEach((l, i) => {
    const line = l.replace(/(^|[^:\\])\/\/.*$/, "$1");
    if (!NAME.test(line)) return;
    if (/en:\s*"[^"]*(Stamp the Word|Fast & Victorious)/.test(line)) return;
    if (/data-i18n/.test(line)) return;
    if (/^(handbook-book|way-back|folk-[a-z]+)\.js$/.test(f) && /[가-힣]/.test(line)) return;   // both languages stand side by side there; check-v2-handbook.js check-v2-way-back.js and check-v2-folk.js hold the names to the site's
    if (/^\s*\{ id: "(showdown|st|origin)_/.test(line)) return;
    if (/^\s*title: "(Stamp the Word|Fast & Victorious)",$/.test(line)) return;
    bad.push(f + ": " + line.trim().slice(0, 80));
  });
});
check("no game name written as fixed English in code" + (bad.length ? "\n  " + bad.join("\n  ") : ""), !bad.length);

console.log("check-v2581: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
