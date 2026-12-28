// check-v2580 — every listed achievement can be earned and reads in both
// languages; Watchman is gone; long names scroll (v2.58.0).
// Root cause: v2.36.0 deleted the Continue button, the only way to earn
// 🌅 "Watchman on the wall!", but the achievement stayed listed, because
// nothing tied a listed achievement to the code that awards it. The owner saw a
// tile nobody can earn any more (23 Dec 2026: "Remove watchman achievement").
// Prevention: each Fast & Victorious achievement must match a title in
// TITLE_DEFS that sessionAwardRound can push, and each Origin achievement
// must have its own tpUnlock call (or be a word milestone the counter
// loop unlocks). A title with no path fails here unless it is in PARKED,
// with its reason, waiting on the owner's decision.
// node tests/check-v2580.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
function sliceFn(src, name){ const i = src.indexOf("function " + name + "("); let depth = 0, j = src.indexOf("{", i); for (; j < src.length; j++){ if (src[j] === "{") depth++; else if (src[j] === "}" && --depth === 0) break; } return src.slice(i, j + 1); }
function sliceArray(src, decl){ const i = src.indexOf(decl); if (i < 0) return null; let depth = 0, j = src.indexOf("[", i); const s = j; for (; j < src.length; j++){ if (src[j] === "[") depth++; else if (src[j] === "]" && --depth === 0) break; } return src.slice(s, j + 1); }

const app = read("app-common.js"), fv = read("fast-victorious.html"), org = read("origin.html"), css = read("app.css");
const DEFS = vm.runInNewContext("(" + sliceArray(app, "const ACHIEVEMENT_DEFS") + ")");
const PROGRAMS = vm.runInNewContext("(" + sliceArray(app, "const ACH_PROGRAMS") + ")");
const TITLES = vm.runInNewContext("(" + sliceArray(fv, "const TITLE_DEFS") + ")");
const ORIGIN = vm.runInNewContext("(" + sliceArray(org, "var TP_ACHIEVEMENTS") + ")");
check("registry, title pool and Origin mirror read", DEFS.length > 15 && TITLES.length > 10 && ORIGIN.length === 10);

// Titles that are listed but cannot be earned today, each with its reason.
// Removing an entry here (or giving it an award path) is a decision for the owner.
const PARKED = {
  // (empty) v2.60.0: "tongue" was parked here until the owner gave it a new path
};

// ── 1. Watchman is gone everywhere ──
const SITE = ["app-common.js", "fast-victorious.html", "origin.html", "stamp.html", "impostor.html", "profile.html", "home.html", "friends.html", "settings.html", "index.html", "review.js", "showdown.html"];
check("no achievement entry for showdown_watchman", !DEFS.some(d => d.id === "showdown_watchman"));
check("no watchman title in TITLE_DEFS", !TITLES.some(t => t.key === "watchman"));
check("no ach.showdown_watchman strings", app.indexOf('"ach.showdown_watchman.') === -1);
SITE.forEach(f => {
  const src = read(f).replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter(l => !/^\s*\/\//.test(l)).join("\n");
  check(f + ": no Watchman text outside comments", !/["'`][^"'`\n]*Watchman on the wall[^"'`\n]*["'`]/.test(src) && src.indexOf("성벽 위의 파수꾼") === -1);
});

// ── 2. Every achievement has an earning path ──
const award = sliceFn(fv, "sessionAwardRound");
const pushed = {};
let m; const PUSH = /cands\.push\("(\w+)"\)/g;
while ((m = PUSH.exec(award))) pushed[m[1]] = true;
check("sessionAwardRound pushes titles", Object.keys(pushed).length >= 10);
check("titles bank as showdown_<key>", /String\(rec\.fits \|\| rec\.titleKey\)\.split\(","\)\.forEach\(function\(k\)\{ RRG\.unlockAchievement\("showdown_" \+ k\); \}\)/.test(fv));
const showdown = DEFS.filter(d => d.program === "showdown" && d.id !== "showdown_tracks");   // v2.377.0: that one takes seven races, so it is no title of a round
check("Fast & Victorious achievements and titles are the same set, in the same order",
  JSON.stringify(showdown.map(d => d.id)) === JSON.stringify(TITLES.map(t => "showdown_" + t.key)));
TITLES.forEach(t => {
  const def = DEFS.find(d => d.id === "showdown_" + t.key);
  check("title " + t.key + ": same badge art and name as its achievement", !!def && !!def.art && def.art === t.art && def.name === t.text);   // v2.91.0: art (was emoji)
  if (PARKED[t.key]) check("title " + t.key + " is parked and really has no path (else take it out of PARKED)", !pushed[t.key]);
  else check("title " + t.key + ": sessionAwardRound can award it", !!pushed[t.key]);
});
Object.keys(PARKED).forEach(k => check("parked " + k + " is still a listed title", TITLES.some(t => t.key === k)));
const tpUnlocked = {};
const TPU = /tpUnlock\("(\w+)"\)/g;
while ((m = TPU.exec(org))) tpUnlocked[m[1]] = true;
check("Origin's milestone loop still unlocks every milestone", /if \(def\.milestone && total >= def\.milestone\) tpUnlock\(def\.id\)/.test(org));
DEFS.filter(d => d.program === "origin").forEach(d => {
  check("Origin " + d.id + ": has an unlock path", !!tpUnlocked[d.id] || typeof d.milestone === "number");
});
check("every achievement belongs to a group shown on the profile", DEFS.every(d => PROGRAMS.some(p => p.id === d.program)));
// v2.70.0: the study-goal achievement is earned when a mock test passes every verse.
DEFS.filter(d => d.program === "goal").forEach(d => {
  check("study goal " + d.id + ": Reviews unlocks it", (read("review-page.js") + read("review.js")).indexOf('RRG.unlockAchievement("' + d.id + '")') !== -1);
});
check("ids are unique", new Set(DEFS.map(d => d.id)).size === DEFS.length);
check("Origin's mirror matches the registry's Origin entries",
  JSON.stringify(ORIGIN.map(d => [d.id, d.art, d.name, d.program, d.detail || ""])) ===
  JSON.stringify(DEFS.filter(d => d.program === "origin").map(d => [d.id, d.art, d.name, d.program, d.detail || ""])));

// ── 3. Every achievement reads in English and Korean, and no orphan strings ──
const S = '"((?:[^"\\\\]|\\\\.)*)"';
function dict(src){
  const out = {};
  const re = new RegExp('^\\s*"(ach\\.[a-zA-Z0-9_]+\\.(?:name|howto|detail))":\\s*\\{\\s*en:\\s*' + S + '\\s*,\\s*ko:\\s*' + S, "gm");
  let x; while ((x = re.exec(src))) out[x[1]] = { en: JSON.parse('"' + x[2] + '"'), ko: JSON.parse('"' + x[3] + '"') };
  return out;
}
const appD = dict(app), orgD = dict(org);
DEFS.forEach(d => {
  ["name", "howto"].concat(d.detail ? ["detail"] : []).forEach(part => {
    const e = appD["ach." + d.id + "." + part];
    check(d.id + "." + part + ": English and Korean in app-common", !!e && e.en.trim() !== "" && e.ko.trim() !== "");
  });
  check(d.id + ": English name matches the registry", !!appD["ach." + d.id + ".name"] && appD["ach." + d.id + ".name"].en === d.name);
});
ORIGIN.forEach(d => {
  check("Origin " + d.id + ": name in English and Korean in origin.html", !!orgD["ach." + d.id + ".name"] && !!orgD["ach." + d.id + ".name"].ko);
});
const ids = new Set(DEFS.map(d => d.id));
Object.keys(appD).concat(Object.keys(orgD)).forEach(k => {
  check("string " + k + " belongs to a listed achievement", ids.has(k.split(".")[1]));
});

// ── 4. A stored record for a removed id is ignored ──
// achievementsHTML draws the registry, never the stored map: run it on a
// map that still holds showdown_watchman (the owner has one, 21 Dec 2026).
{
  const ctx = { RRG: { fmtDate: () => "21 Dec 2026" }, escapeHTML: s => String(s), rrgT: k => k, rrgLabel: k => k, rrgIc: () => "", rrgBadge: () => "",
    achName: d => d.name, achDetail: d => d.detail, ACHIEVEMENT_DEFS: DEFS, ACH_PROGRAMS: PROGRAMS };
  vm.runInNewContext(sliceFn(app, "achievementsHTML") + ";this.html = achievementsHTML({ showdown_watchman: { ts: 1766300000000, program: 'showdown' }, showdown_pressed: { ts: 1766300000000, program: 'showdown' } });", ctx);
  const tiles = (ctx.html.match(/class="ach-tile/g) || []).length;
  check("a stored watchman record draws no tile", ctx.html.indexOf("showdown_watchman") === -1 && ctx.html.indexOf("Watchman") === -1);
  check("the grid has exactly one tile per listed achievement", tiles === DEFS.length);
  check("earned tiles still draw", /data-ach="showdown_pressed" data-ach-earned="1"/.test(ctx.html));
  check("every tile name sits in a scroll run", (ctx.html.match(/<span class="ach-name"><span class="ach-name-run">/g) || []).length === DEFS.length);
}
check("unlockAchievement refuses an id that is not listed", /RRG\.unlockAchievement = function\(id\)\{\s*const def = achievementDef\(id\);\s*if \(!def /.test(app));

// ── 5. Long names scroll; short ones don't; reduced motion wraps ──
check("names are one line", /\.ach-tile \.ach-name\{[^}]*white-space:nowrap/.test(css) && !/\.ach-tile \.ach-name\{[^}]*line-clamp/.test(css));
check("only a measured overflow animates", /\.ach-name\.ach-scroll \.ach-name-run\{[^}]*animation:achNameScroll/.test(css));
check("the scroll pauses at both ends and comes back", /@keyframes achNameScroll\{ 0%, 20%\{ transform:translateX\(0\); \} 80%, 100%\{ transform:translateX\(var\(--ach-shift/.test(css) && /achNameScroll[^;]*infinite alternate/.test(css));
{
  const i = css.indexOf("@keyframes achNameScroll"), rm = css.indexOf("@media (prefers-reduced-motion: reduce)", i);
  const block = rm > 0 ? css.slice(rm, css.indexOf("\n}\n", rm)) : "";
  check("reduced motion: no animation, the name wraps, the tile grows", /animation:none/.test(block) && /white-space:normal/.test(block) && /--ach-tile-h:1[2-9]\dpx/.test(block));
}
check("names are measured on render, resize and when fonts land", /RRG\.enhanceAchievements = function\(scope\)\{[\s\S]{0,200}achMarquee\(root\);/.test(app) && /document\.fonts\.ready\.then\(function\(\)\{ RRG\.enhanceAchievements\(document\); \}\)/.test(app));
{
  const ctx = {};
  vm.runInNewContext("const ACH_SCROLL_PX_PER_S = 28, ACH_SCROLL_MIN_S = 5;" + sliceFn(app, "achMarqueeTiming") + ";this.t = achMarqueeTiming;", ctx);
  check("a short overflow still takes the minimum time", ctx.t(10) === 5);
  check("a long overflow keeps the same glide speed", ctx.t(168) === 10);   // 168 px / 28 px/s = 6 s glide, 60% of a 10 s pass
}
{
  // The marquee itself on stub tiles: overflow scrolls, a fit stays still.
  function box(clientWidth, runWidth){
    const props = {}, classes = new Set();
    return { clientWidth, classList: { add: c => classes.add(c), remove: c => classes.delete(c), has: c => classes.has(c) },
      style: { setProperty: (k, v) => { props[k] = v; }, removeProperty: k => { delete props[k]; } },
      querySelector: () => ({ scrollWidth: runWidth }), props, classes };
  }
  const long = box(120, 190), fits = box(120, 100), hidden = box(0, 190);
  const ctx = { root: { querySelectorAll: () => [long, fits, hidden] } };
  vm.runInNewContext("const ACH_SCROLL_PX_PER_S = 28, ACH_SCROLL_MIN_S = 5;" + sliceFn(app, "achMarqueeTiming") + sliceFn(app, "achMarquee") + ";achMarquee(root);", ctx);
  check("an overflowing name scrolls by exactly its overflow", long.classes.has("ach-scroll") && long.props["--ach-shift"] === "-70px" && long.props["--ach-scroll-s"] === "5s");
  check("a name that fits does not move", !fits.classes.has("ach-scroll") && !("--ach-shift" in fits.props));
  check("a name not on screen yet is left for the next pass", !hidden.classes.has("ach-scroll"));
}

console.log(pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
