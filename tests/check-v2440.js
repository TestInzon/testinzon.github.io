// check-v2440 — the tap verse picker (v2.44.0). node tests/check-v2440.js
// Static pins plus a behaviour walk of RRG.versePicker on a stub host.
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
// v2.46.2: pages link local files with ?v= cache-busters; the pins read them without.
const read = f => { const t = fs.readFileSync(path.join(root, f), "utf8"); return /\.html$/.test(f) ? t.replace(/\?v=[\w.]+"/g, '"') : t; };
let pass = 0, fail = 0;
function check(name, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + name); } }
const common = read("app-common.js");

// ── static pins ──
check("picker: RRG.versePicker defined in app-common.js", /function rrgVersePicker\(opts\)/.test(common) && /RRG\.versePicker = rrgVersePicker/.test(common));
for (const k of ["vp.hint","vp.hintEnd","vp.chapters","vp.verses","vp.chapterAria","vp.verseAria"])
  check("strings: " + k + " has en and ko", new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "[^"]+", ko: "[^"]+" \\}').test(common));
for (const g of ["fast-victorious.html","stamp.html"]){
  const h = read(g);
  check("mount: " + g + " has the picker host inside the setup panel", h.indexOf('id="vpHost"') > h.indexOf('id="setupPanel"') && h.indexOf('id="vpHost"') < h.indexOf('id="chapterSel"'));
  check("mount: " + g + " keeps all four range selects (source of truth)", ["chapterSel","fromSel","endChapterSel","toSel"].every(id => h.indexOf('id="' + id + '"') > -1));
  check("mount: " + g + " declares sdVp with var (no TDZ when renderStudy runs first)", /\nvar sdVp = \(function\(\)\{/.test(h) && !/const sdVp/.test(h));
  check("mount: " + g + " writes picks through change events", /dispatchEvent\(new Event\("change"/.test(h));
  check("mount: " + g + " refreshes the picker from renderStudy", /function renderStudy\(\)\{[\s\S]*?sdVp\.refresh\(\);\n\}/.test(h));
}
const frame = read("game-frame.css");
check("css: range selects hide ONLY while the picker is on", /#setupPanel\.vp-on \.range-picker\{\s*display:none/.test(frame));
check("css: verse buttons are at least 52px tap targets", /\.vp-verses \.vp-v\{[^}]*min-height:52px/.test(frame));

// ── behaviour walk ──
const start = common.indexOf("function rrgVersePicker(opts){");
const end = common.indexOf("RRG.versePicker = rrgVersePicker;");
const src = common.slice(start, end);
const ctx = { RRG: { t: (k, p) => k + (p ? JSON.stringify(p) : "") }, escapeHTML: s => String(s) };
vm.createContext(ctx);
vm.runInContext(src + "\nthis.mk = rrgVersePicker;", ctx);
const data = { 1: [1,2,3,4,5], 2: [1,2,3,4,5,6,7] };
let sel = { c1: 1, v1: 1, c2: 1, v2: 3 }, sets = 0;
let handler = null;
const host = { innerHTML: "", addEventListener: (ev, fn) => { handler = fn; }, contains: () => true };
const vp = ctx.mk({ host, chapters: () => [1, 2], verses: c => data[c], get: () => sel,
  set: r => { sel = r; sets++; vp && vp.refresh(); } });   // the game's renderStudy calls refresh after a write
function btn(attr, val){ return { closest: () => ({ hasAttribute: a => a === attr, getAttribute: () => String(val) }) }; }
const click = (attr, val) => handler({ target: btn(attr, val) });
check("walk: first render shows chapter 1 verses", /data-vp-v="5"/.test(host.innerHTML) && !/data-vp-v="7"/.test(host.innerHTML));
click("data-vp-v", 2);
check("walk: first tap selects that one verse", sel.c1 === 1 && sel.v1 === 2 && sel.c2 === 1 && sel.v2 === 2);
check("walk: after the first tap the hint asks for the last verse", /vp\.hintEnd/.test(host.innerHTML));
click("data-vp-ch", 2);
check("walk: switching chapter keeps the half-made pick", /vp\.hintEnd/.test(host.innerHTML) && /data-vp-v="7"/.test(host.innerHTML));
click("data-vp-v", 4);
check("walk: second tap in another chapter makes a cross-chapter range", sel.c1 === 1 && sel.v1 === 2 && sel.c2 === 2 && sel.v2 === 4);
check("walk: after the range the hint resets", /vp\.hint[^E]/.test(host.innerHTML));
click("data-vp-v", 6); click("data-vp-v", 3);
check("walk: tapping the last verse first still orders the range", sel.c1 === 2 && sel.v1 === 3 && sel.c2 === 2 && sel.v2 === 6);
click("data-vp-v", 5); vp.refresh();
check("walk: an outside refresh (version change) drops a half-made pick", !/vp\.hintEnd/.test(host.innerHTML));
check("walk: every pick reached the selects through set()", sets === 5);

console.log("check-v2440: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
