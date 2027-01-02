// check-v2870 — Origin's controls do not overlap (v2.87.0).
// Found Dec 24 on Test: (1) desktop: the round next-chapter arrow, fixed at
// mid-height, sat on the "?" at the end of the controls row; (2) phones: the
// pickers' chevron sat on the last letters ("NIV 2011") because the phone
// padding shorthand took the chevron's room back; (3) phones: the reveal pad
// kept +54px from the old bottom tab bar and floated over the passage
// heading; (4) phones: the "i" note ran to the screen edges.
// Fails if: the arrows lose sideArrowsClear or it stops keeping them below the
// controls (run with made-up boxes); any picker rule leaves less right padding
// than the chevron needs, on any page; the phone pad/shield go back up or the
// reading panel's bottom room no longer clears the pad; the info box loses its
// side margin; the save notes sit where the pad now sits.
// node tests/check-v2870.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const org = fs.readFileSync(path.join(root, "origin.html"), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }

// (2) Chevron room, every page and stylesheet: wherever a select gets a drawn
// chevron at "right Npx", every later select rule that sets padding must keep
// right padding >= N + chevron width (10) + 4px gap.
const files = fs.readdirSync(root).filter(f => /\.(html|css)$/.test(f));
let chevronPages = 0;
for (const f of files){
  const src = fs.readFileSync(path.join(root, f), "utf8");
  const pos = src.match(/select\s*\{[^}]*background-position:\s*right\s+(\d+)px/);
  if (!pos) continue;
  chevronPages++;
  const need = parseInt(pos[1], 10) + 10 + 4;
  const rules = [...src.matchAll(/(^|[}\n])\s*([^{}]*\bselect\b[^{}]*)\{([^}]*)\}/g)].filter(m => !/user-select|querySelector/.test(m[2]));
  // Within one media block, the last rule wins: track the right padding as rules go.
  let right = null, bad = [], pending = null;
  for (const m of rules){
    const body = m[3];
    const sh = body.match(/(?:^|;)\s*padding:\s*([^;]+)/);
    if (sh){ const v = sh[1].trim().split(/\s+/); right = parseInt(v.length === 1 ? v[0] : v[1], 10); }
    const pr = body.match(/padding-right:\s*(\d+)px/);
    if (pr) right = parseInt(pr[1], 10);
    // A short-hand that drops the room counts only if the very next select
    // rule does not give it back.
    if (pending && !(pr && right >= need)) bad.push(pending);
    pending = null;
    if ((sh || pr) && /(^|,)\s*select\b/.test(m[2].trim()) && right < need) pending = m[2].trim() + " → " + right + "px";
  }
  if (pending) bad.push(pending);
  check(f + ": every picker keeps " + need + "px for its chevron" + (bad.length ? " (" + bad.join("; ") + ")" : ""), !bad.length);
}
check("found the drawn chevron on Origin", chevronPages >= 1);

// (3) Phone reveal pad back level with the zoom pill; shield follows it;
// the reading panel's bottom room clears the pad; save notes moved above.
check("phone pad at 72px / 20px", /\.reveal-pad \{ display: flex; bottom: 72px; \} \.reveal-pad\.bb-away \{ bottom: 20px; \}/.test(org));
check("phone shield follows the pad", /\.reveal-shield \{ display: block; bottom: 46px; \}/.test(org));
const padTop = 72 + 42, panel = org.match(/\.chapter-panel \{ padding: 1\.2rem var\(--space-4\) ([\d.]+)rem; \}/);
check("last lines can scroll clear of the pad (" + (panel ? panel[1] : "?") + "rem)", !!panel && parseFloat(panel[1]) * 16 >= padTop + 16);
const save = org.match(/\.save-indicator \{ bottom: (\d+)px; right: 72px; \}/);
check("save note sits above the pad", !!save && parseInt(save[1], 10) >= padTop + 8);

// (4) Info box keeps a side margin.
check("info box keeps a margin on phones", /\.layout-info \{[^}]*box-sizing: border-box; max-width: min\(38rem, calc\(100% - 2 \* var\(--space-4\)\)\)/.test(org));

// (1) Side arrows: run sideArrowsClear with made-up boxes.
const grab = name => { const i = org.indexOf("function " + name + "("); let d = 0, j = org.indexOf("{", i); for (let k = j; k < org.length; k++){ if (org[k] === "{") d++; else if (org[k] === "}" && --d === 0) return org.slice(i, k + 1); } return ""; };
const fn = grab("sideArrowsClear");
check("sideArrowsClear exists", !!fn);
check("arrow top is not animated (it follows scrolling)", /transition: border-color 0\.2s, color 0\.2s, background 0\.2s, opacity 0\.2s;/.test(org));
check("scroll, resize and the info box re-run it", /addEventListener\('scroll',[^\n]*sideArrowsClear\(\)/.test(org) && /addEventListener\('resize',\(\)=>sideArrowsClear\(\)\)/.test(org) && /const show=v=>\{box\.hidden=!v;sideArrowsClear\(\);\};/.test(org));
const mk = (bottom, hidden) => ({ hidden: !!hidden, getBoundingClientRect: () => ({ top: bottom - 30, bottom, height: bottom ? 30 : 0 }) });
const arrows = { arrowLeft: { style: { top: "" } }, arrowRight: { style: { top: "" } } };
let boxes;
const ctx = { settling: false, window: { innerHeight: 813 }, document: { querySelector: () => boxes.gc, getElementById: id => arrows[id] || boxes[id] } };
vm.createContext(ctx); vm.runInContext(fn || "function sideArrowsClear(){}", ctx);
const run = b => { boxes = b; arrows.arrowLeft.style.top = arrows.arrowRight.style.top = "x"; vm.runInContext("sideArrowsClear()", ctx); return [arrows.arrowLeft.style.top, arrows.arrowRight.style.top]; };
// Top of page at 1440x813 (the bug): controls end at 395, note 425, info box 480.
let t = run({ gc: mk(395), levelNote: mk(425), layoutInfo: mk(480), layoutSwitch: mk(500) });
const c = parseFloat(t[0]);
check("top of page: both arrows move below the controls (" + t.join(",") + ")", t[0] === t[1] && c - 20 >= 500 + 8);
t = run({ gc: mk(395), levelNote: mk(425), layoutInfo: mk(480, true), layoutSwitch: mk(0, true) });
check("hidden boxes do not count", parseFloat(t[0]) - 20 >= 425 + 8 && parseFloat(t[0]) - 20 < 480);
t = run({ gc: mk(-200), levelNote: mk(-170), layoutInfo: mk(0, true), layoutSwitch: mk(0, true) });
check("scrolled past the controls: back to mid-height", t[0] === "" && t[1] === "");

// (5) Found on the live walk: the menu and the account panel opened under the
// floating pad, zoom pill and chapter bar. Every fixed floating control on the
// reading page must sit below them.
const zOf = sel => { const m = org.match(new RegExp(sel.replace(/\./g, "\\.") + " \\{[^}]*?z-index: (\\d+)")); return m ? parseInt(m[1], 10) : null; };
const panels = [zOf(".sidebar"), zOf(".pp-panel")];
const floats = [...org.matchAll(/\n(\.(?:reveal-pad|reveal-shield|float-cluster|bottom-bar|zoom-readout|save-indicator|wr-sync-indicator)) \{[^}]*?z-index: (\d+)/g)].map(m => [m[1], parseInt(m[2], 10)]);
const top = Math.max(...floats.map(f => f[1]));
check("menu and account panel open above the floating controls (" + panels.join("/") + " > " + top + ")", floats.length >= 4 && panels.every(z => z !== null && z > top));
console.log(fail ? `check-v2870: ${pass} passed, ${fail} FAILED` : `check-v2870: all ${pass} passed`);
process.exit(fail ? 1 : 0);
