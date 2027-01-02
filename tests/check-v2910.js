// v2.91.0: achievements and Fast & Victorious titles show drawn badge art
// (badges/<art>.svg, built by tools/build-badges.js) in place of emoji.
// The owner approved the set on Dec 24 after two rounds of fixes: the sunflower's
// leaves were hidden under its petals, the flag's checks spilled past the
// flag (a transform on the clipped group moved the clip), and the shine lay
// over the drawing and greyed the outlines. This check keeps those fixed:
//  - every achievement, title and Origin mirror entry names art that exists;
//  - the committed badges match the builder;
//  - in every badge the drawing is drawn last (nothing over the outlines),
//    every pattern is clipped to its shape, and no clipped element carries a
//    transform;
//  - tiles, the detail pop-up, toasts (hub and Origin) and every F&V title
//    line draw the badge, and the toast message stays text.
// The pixel checks (parts hidden, spills onto the rim) need Python:
//   BADGE_AUDIT=/tmp/b.json node tools/build-badges.js && python3 tools/audit-badges.py /tmp/b.json
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), cp = require("child_process");
const root = path.join(__dirname, "..");
let pass = 0, fail = 0;
function check(msg, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + msg); } }
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const app = read("app-common.js"), fv = read("fast-victorious.html"), org = read("origin.html"), icons = read("icons.js");

function sliceArray(src, head){
  const i = src.indexOf(head); if (i < 0) return "[]";
  const s = src.indexOf("[", i); let d = 0, q = null;
  for (let k = s; k < src.length; k++){
    const c = src[k];
    if (q){ if (c === "\\"){ k++; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === "`"){ q = c; continue; }
    if (c === "/" && src[k + 1] === "/"){ k = src.indexOf("\n", k); continue; }
    if (c === "[") d++; else if (c === "]"){ d--; if (!d) return src.slice(s, k + 1); }
  }
  return "[]";
}
const DEFS = vm.runInNewContext("(" + sliceArray(app, "const ACHIEVEMENT_DEFS") + ")");
const PROGRAMS = vm.runInNewContext("(" + sliceArray(app, "const ACH_PROGRAMS") + ")");
const TITLES = vm.runInNewContext("(" + sliceArray(fv, "const TITLE_DEFS") + ")");
const ORIGIN = vm.runInNewContext("(" + sliceArray(org, "var TP_ACHIEVEMENTS") + ")");
check("registries read (" + DEFS.length + " achievements, " + TITLES.length + " titles, " + ORIGIN.length + " Origin)", DEFS.length >= 24 && TITLES.length === 13 && ORIGIN.length === 10);

// 1. Every entry names art that exists; no emoji field is left.
const exists = a => typeof a === "string" && /^[A-Za-z0-9_]+$/.test(a) && fs.existsSync(path.join(root, "badges", a + ".svg"));
DEFS.forEach(d => check("achievement " + d.id + " has badge art (" + d.art + ")", exists(d.art) && !("emoji" in d)));
TITLES.forEach(t => check("title " + t.key + " has badge art", exists(t.art) && !("emoji" in t)));
ORIGIN.forEach(d => check("Origin " + d.id + " has the same art as the hub", exists(d.art) && (DEFS.find(x => x.id === d.id) || {}).art === d.art));
// v2.304.0: the badges after a round of Stamp the Word (stamp-titles.js) have art of their own
const STAMP = require(path.join(root, "stamp-titles.js")).TPStampTitles;
STAMP.LIST.forEach(k => check("Stamp's badge " + k + " has art", exists(STAMP.def(k).art)));
const used = new Set(DEFS.map(d => d.art).concat(TITLES.map(t => t.art), STAMP.LIST.map(k => STAMP.def(k).art)));
const files = fs.readdirSync(path.join(root, "badges")).filter(f => f.endsWith(".svg"));
check("every badge file is used (" + files.length + " files, " + used.size + " used)", files.every(f => used.has(f.slice(0, -4))));

// 2. Committed badges match the builder.
let fresh = true; try { cp.execFileSync("node", [path.join(root, "tools", "build-badges.js"), "--check"], { stdio: "pipe" }); } catch (e) { fresh = false; }
check("badges/ matches tools/build-badges.js", fresh);

// 3. Drawing rules, read from each SVG.
files.forEach(f => {
  const s = read(path.join("badges", f)), k = f.slice(0, -4);
  check(k + ": 128 x 128 view", /viewBox="0 0 128 128"/.test(s));
  const g = s.lastIndexOf('<g stroke="#0F1729" stroke-width="3"');
  const shine = s.indexOf("<ellipse cx=\"50\" cy=\"34\"");
  check(k + ": the shine sits under the drawing", shine > 0 && g > shine);
  // the drawing group is the last thing drawn: what follows it only closes groups
  let depth = 0, i = g, end = -1;
  const re = /<(\/)?g\b[^>]*?(\/)?>/g; re.lastIndex = g;
  let m; while ((m = re.exec(s))){ if (m[2]) continue; depth += m[1] ? -1 : 1; if (!depth){ end = re.lastIndex; break; } }
  check(k + ": nothing is drawn over the drawing", end > 0 && s.slice(end).replace(/\s/g, "") === "</svg>");
  check(k + ": no clipped element carries a transform", !/<[^>]*clip-path="[^"]*"[^>]*transform=|<[^>]*transform="[^"]*"[^>]*clip-path=/.test(s));
  const ids = new Set((s.match(/<clipPath id="([^"]+)"/g) || []).map(x => x.slice(14, -1)));
  const refs = (s.match(/clip-path="url\(#([^)]+)\)"/g) || []).map(x => x.slice(16, -2));
  check(k + ": every clip it uses is defined", refs.every(r => ids.has(r)));
  // patterns (halftone dots, the flag's checks) sit inside a clipped group
  [/fill="url\(#[^)]*-dots\)"/g, /data-pattern="1"/g].forEach(pat => {
    let mm; while ((mm = pat.exec(s))){
      const tagStart = s.lastIndexOf("<", mm.index);
      const own = s.slice(tagStart, s.indexOf(">", mm.index));
      const before = s.slice(0, tagStart);
      const open = (before.match(/<g\b[^>]*>/g) || []).length - (before.match(/<\/g>/g) || []).length;
      const lastClip = before.lastIndexOf('clip-path="url(');
      check(k + ": a pattern is clipped to its shape", /clip-path=/.test(own) || (lastClip > -1 && open > 0));
    }
  });
});
check("the flag's checks are a clipped pattern", /data-pattern="1" clip-path="url\(#race-flag\)"/.test(read("badges/race.svg")));

// 4. The helper, run as the page runs it.
const win = {}; vm.runInNewContext(icons, { window: win });
const img = win.TPIcons.badge("rooted");
check("TPIcons.badge draws an img of badges/rooted.svg with a version", /^<img class="tp-badge" src="badges\/rooted\.svg\?v=\d+\.\d+\.\d+" alt="" width="128" height="128"/.test(img));
check("TPIcons.badge cleans its input and draws nothing for none", win.TPIcons.badge('x" onerror="y') === win.TPIcons.badge("xonerrory") && win.TPIcons.badge("") === "");
const bv = (icons.match(/BADGE_V = "([\d.]+)"/) || [])[1];
check("the badge version is a released version (" + bv + ")", !!bv && read("CHANGELOG.md").indexOf("[" + bv + "]") !== -1);

// 5. Where badges show.
function sliceFn(src, name){
  const i = src.indexOf("function " + name + "("); const s = src.indexOf("{", i); let d = 0;
  for (let k = s; k < src.length; k++){ if (src[k] === "{") d++; else if (src[k] === "}"){ d--; if (!d) return src.slice(i, k + 1); } }
  return "";
}
{
  const ctx = { window: win, TPIcons: win.TPIcons, RRG: { fmtDate: () => "24 Dec 2026" }, escapeHTML: s => String(s), rrgT: k => k, rrgLabel: k => k, rrgIc: () => "",
    achName: d => d.name, achDetail: d => d.detail, ACHIEVEMENT_DEFS: DEFS, ACH_PROGRAMS: PROGRAMS };
  vm.runInNewContext(sliceFn(app, "rrgBadge") + ";" + sliceFn(app, "achievementsHTML") + ";this.html = achievementsHTML({ showdown_rooted: { ts: 1766500000000, program: 'showdown' } });", ctx);
  const n = (ctx.html.match(/<img class="tp-badge"/g) || []).length;
  check("every achievement tile draws its badge (" + n + "/" + DEFS.length + ")", n === DEFS.length);
  check("the earned sunflower tile shows rooted.svg", /data-ach="showdown_rooted" data-ach-earned="1"[^]*?badges\/rooted\.svg/.test(ctx.html));
  check("no emoji in the tiles", !/\p{Extended_Pictographic}/u.test(ctx.html));
}
check("the detail pop-up draws the badge", /\.ach-pop-badge"\)\.innerHTML = rrgBadge\(c\.art\)/.test(app) && /art: def\.art,/.test(app));
check("both toasts: message as text, badges put in front (ach-toast.js)", /else el\.textContent = msg;[\s\S]{0,160}if \(pics\) el\.insertAdjacentHTML\("afterbegin"/.test(read("ach-toast.js")) && /TPAch\.paint\(el, msg, arts, inRoom && botWords\(msg\)\)/.test(app) && /TPAch\.paint\(el, msg, arts\)/.test(org));
check("hub unlock passes the name and the art", /TPAch\.push\(\{ name: achName\(def\)[^;]*, art: def\.art\b[^;]*\}\);/.test(app));
check("Origin unlock passes the name and the art", /TPAch\.push\(\{ name: tpAchLabel\(def\), art: def\.art,/.test(org));
check("Origin loads the icon kit before its script", org.indexOf('src="icons.js') > 0 && org.indexOf('src="icons.js') < org.indexOf("TP_ACHIEVEMENTS"));
// v2.304.0: the board and the table come from round-badges.js, for both games; the podium line stays here
const rb = read("round-badges.js");
check("every F&V title line draws the badge", (fv.match(/RRG\.badge\(def\.art\) \+ escapeHTML\(sdTitleText\(def\.key\)\)/g) || []).length === 2 && (fv.match(/sdBadges\.(tag|line)\(/g) || []).length === 2 && /RRG\.badge\(def\.art\) \+ "<span class=\\"bdg-w\\">" \+ esc\(o\.text\(def\.key\)\)/.test(rb));
check("a landing badge starts large (v2.273.0)", /setProperty\("--bi", me \? "2\.3" : "1\.9"\)/.test(rb));
check("no page shows def.emoji any more", !/def\.emoji|c\.emoji/.test(app + fv + org));

// 6. Styles.
const css = read("icons.css"), appcss = read("app.css");
check("icons.css sizes the badges", /\.tp-badge\{[^}]*width:1\.5em/.test(css) && /\.ach-badge \.tp-badge, \.ach-pop-badge \.tp-badge\{[^}]*width:40px/.test(css));
check("locked tiles show the badge in grey", /\.ach-tile\.locked \.tp-badge\{ filter:grayscale\(1\); \}/.test(css));
check("tiles have room for the 40px badge", /--ach-tile-h:1[4-9]\dpx/.test(appcss));
check("no style is left for the old emoji spans", !/\.ach-emoji|\.ach-pop-emoji/.test(appcss + css));

console.log("check-v2910: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
