// check-v2440 — the tap passage picker (v2.44.0, whole chapters first since v2.113.0).
// The owner, 24 Dec 2026: a friend couldn't work out how to pick Rv 20 to 22: a tap on a chapter
// picked nothing. Pins, then the picker itself played on a small stand-in page. node tests/check-v2440.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
// v2.46.2: pages link local files with ?v= cache-busters; the pins read them without.
const read = f => { const t = fs.readFileSync(path.join(root, f), "utf8"); return /\.html$/.test(f) ? t.replace(/\?v=[\w.]+"/g, '"') : t; };
let pass = 0, fail = 0;
function check(name, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + name); } }
const common = read("app-common.js"), frame = read("verse-picker.css");
const src = common.slice(common.indexOf("const VP_START"), common.indexOf("RRG.versePicker = rrgVersePicker;"));

// ── pins ──
const strings = [...common.matchAll(/"(vp\.\w+)":\s*\{ en: "([^"]+)", ko: "([^"]+)"/g)];
const used = [...new Set(src.match(/vp\.[a-zA-Z]+(?=")/g))];
check("every line the picker says exists, in English and Korean", used.length > 15 && used.every(k => strings.some(m => m[1] === k && (/[가-힣]/.test(m[3])))));
check("no picker line is left over", strings.every(m => used.includes(m[1])));
check("the same blanks in both languages", strings.every(m => String((m[2].match(/\{\w+\}/g) || []).sort()) === String((m[3].match(/\{\w+\}/g) || []).sort())));
for (const g of ["fast-victorious.html", "stamp.html"]){
  const h = read(g);
  check(g + ": the picker sits in the setup panel, over its selects", h.indexOf('id="vpHost"') > h.indexOf('id="setupPanel"') && h.indexOf('id="vpHost"') < h.indexOf('id="chapterSel"'));
  check(g + ": and in the lobby's passage editor, over the lobby's", h.indexOf('id="lbVpHost"') > h.indexOf('id="lobbyScopeEditor"') && h.indexOf('id="lbVpHost"') < h.indexOf('id="lbChapterSel"'));
  check(g + ": every range on the page has a picker", (h.match(/<div class="range-picker">/g) || []).length === (h.match(/RRG\.versePickerOn\(\{/g) || []).length);
  check(g + ": the selects stay (source of truth)", ["chapterSel","fromSel","endChapterSel","toSel","lbChapterSel","lbFromSel","lbEndChapterSel","lbToSel"].every(id => h.includes('id="' + id + '"')));
  check(g + ": sdVp is a var (renderStudy may run first)", /\nvar sdVp = RRG\.versePickerOn/.test(h) && /\nvar sdLbVp = RRG\.versePickerOn/.test(h));
  check(g + ": renderStudy keeps both in step", /function renderStudy\(\)\{[\s\S]*?sdVp\.refresh\(\);[\s\S]{0,120}?sdLbVp\.refresh\(\);/.test(h));
  check(g + ": opening the editor starts from the room's passage", /if \(sdLbVp\) sdLbVp\.refresh\(true\);\n  \$\("lobbyScopeEditor"\)\.classList\.remove\("hidden"\)/.test(h));
  check(g + ": Start plays the passage picked but not set yet", /\$\("mpStartBtn"\)\.addEventListener\("click", async function\(\)\{\n  if \(!\$\("lobbyScopeEditor"\)\.classList\.contains\("hidden"\)\)\{\n    await mpSetLobbyPassage\(\);/.test(h));
}
for (const f of fs.readdirSync(root).filter(f => /\.html$/.test(f) && !/^(stamp|fast-victorious)/.test(f)))
  check(f + ": no from/to dropdowns without a picker", !/class="range-picker"/.test(read(f)));
check("css: selects hide only while a picker is on", /\.vp-on \.range-picker\{ display:none/.test(frame));
check("css: every chapter is in sight, no sideways row", /\.vp-chapters,\n:is\([^)]*\) \.vp-verses\{ display:grid/.test(frame) && !/vp-chapters[^}]*overflow-x/.test(frame));
check("css: numbers are at least 46 by 48", /minmax\(46px, 1fr\)/.test(frame) && /\.vp-verses \.vp-v\{[^}]*min-height:48px/.test(frame));
check("css: the pop is off for reduced motion", /no-preference\)\{\n  :is\([^)]*\) \.vp-pop/.test(frame));
// v2.114.0: the study plan has the same picker, not four dropdowns.
const plan = read("review-page.js");
check("study plan: the same tap picker, no from/to dropdowns", /RRG\.versePicker\(\{/.test(plan) && !/edC1|edV1|edC2|edV2/.test(plan));
check("study plan: a redraw of the sheet keeps the picker as it stands", /if \(host\) slot\.replaceWith\(host\);/.test(plan));
for (const f of ["stamp.html", "fast-victorious.html", "review.html"]) check(f + ": loads the picker's look", /href="verse-picker\.css"/.test(read(f)));
check("css: one look for the games and the study plan's sheet", frame.split("\n").filter(l => /\.vp-(ref|ch|v|more|again|chapters|verses|hint)\b/.test(l) && /\{/.test(l)).every(l => /, \.rv-card\)|^\.rv-card/.test(l)));
check("css: a sheet longer than the phone keeps its background to the end", !/\.rv-sheet\{[^}]*align-items:stretch/.test(read("review.css")));

// ── a small page to play on ──
class El {
  constructor(){ this.children = []; this.attrs = {}; this.style = {}; this.className = ""; this.text = ""; this.hidden = false; const me = this;
    this.classList = { toggle: (c, on) => { const s = new Set(me.className.split(" ").filter(Boolean)); on ? s.add(c) : s.delete(c); me.className = [...s].join(" "); } }; }
  set innerHTML(h){ this.children = []; const stack = [this];
    for (const m of h.matchAll(/<(\/?)(\w+)([^>]*)>|([^<]+)/g)){
      if (m[4]) stack[stack.length - 1].text += m[4];
      else if (m[1]) stack.pop();
      else { const e = new El(); for (const a of m[3].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) e.setAttribute(a[1], a[2] || ""); stack[stack.length - 1].children.push(e); stack.push(e); }
    } }
  set textContent(t){ this.text = t; } get textContent(){ return this.text; }
  setAttribute(k, v){ if (k === "class") this.className = v; else this.attrs[k] = String(v); }
  getAttribute(k){ return k in this.attrs ? this.attrs[k] : null; } hasAttribute(k){ return k in this.attrs; }
  all(){ return this.children.flatMap(c => [c, ...c.all()]); }
  querySelector(s){ return this.all().find(e => e.className.split(" ").includes(s.slice(1))) || null; }
  addEventListener(ev, fn){ this.on = fn; } contains(e){ return this.all().includes(e); } closest(){ return this; } focus(){}
}
const ctx = { parseInt, Math, String, langPref: () => "en", window: {}, escapeHTML: String, RRG: { t: (k, p) => { const m = strings.find(m => m[1] === k); return m[2].replace(/\{(\w+)\}/g, (_, x) => p[x]); } } };
vm.createContext(ctx);
vm.runInContext(src + "\nthis.mk = rrgVersePicker;", ctx);
const count = { 1: 20, 19: 21, 20: 15, 21: 27, 22: 21 }, seq = n => Array.from({ length: n }, (_, i) => i + 1);
function open(sel, extra){
  const host = new El(), o = { host, sel, sets: 0 };
  o.vp = ctx.mk(Object.assign({ host, chapters: () => Object.keys(count).map(Number), verses: c => seq(count[c] || 0), get: () => o.sel,
    set: r => { o.sel = Object.assign({}, r); o.sets++; o.vp.refresh(); } }, extra));
  o.tap = (attr, v) => host.on({ target: host.all().find(e => e.getAttribute("data-vp-" + attr) === String(v)) });
  o.is = () => [o.sel.c1, o.sel.v1, o.sel.c2, o.sel.v2].join(",");
  o.say = c => host.querySelector(".vp-" + c).textContent;
  o.ch = c => host.all().find(e => e.getAttribute("data-vp-ch") === String(c));
  return o;
}
const start = () => ({ c1: 1, v1: 1, c2: 1, v2: 3 });
let o = open(start());
check("start: what is picked is on top", o.say("ref") === "Revelation 1:1–3" && o.say("count") === "3 verses");
check("start: chapter 1 is marked as partly picked", o.ch(1).getAttribute("aria-pressed") === "mixed" && !/is-full/.test(o.ch(1).className));
check("start: the single verses are folded away", o.host.querySelector(".vp-single").hidden === true && /is-off/.test(o.host.querySelector(".vp-again").className));
o.tap("ch", 20);
check("one tap picks the whole chapter", o.is() === "20,1,20,15" && o.say("ref") === "Revelation 20" && o.say("count") === "Whole chapter · 15 verses");
check("and says how to add more", o.say("hint") === "Want more? Now tap the last chapter.");
const was = o.ch(22);
o.tap("ch", 22);
check("a second tap picks everything between: Rv 20 to 22", o.is() === "20,1,22,21" && o.say("ref") === "Revelation 20–22" && o.say("count") === "3 whole chapters · 63 verses" && o.sets === 2);
check("all three are marked, the rest are not", [20, 21, 22].every(c => /is-full/.test(o.ch(c).className)) && ![1, 19].some(c => /is-full|in-sel/.test(o.ch(c).className)));
check("the buttons stay in place (focus, a second tap)", o.ch(22) === was);
o.tap("ch", 19);
check("the next tap picks again", o.is() === "19,1,19,21");
o.tap("ch", 1);
check("last chapter first works too", o.is() === "1,1,19,21");
o.tap("again", "");
check("Start over goes back to the start", o.is() === "1,1,1,3" && o.say("hint") === "Tap one chapter, or tap the first and the last.");
o.tap("ch", 21); o.tap("ch", 21);
check("tapping a chapter twice keeps it", o.is() === "21,1,21,27");
o.tap("more", "");
check("single verses open for that chapter", !o.host.querySelector(".vp-single").hidden && !!o.host.all().find(e => e.getAttribute("data-vp-v") === "21:27"));
o.tap("v", "21:8");
check("first verse", o.is() === "21,8,21,8" && o.say("ref") === "Revelation 21:8");
o.tap("v", "21:4");
check("then the other end, in either order", o.is() === "21,4,21,8" && o.say("ref") === "Revelation 21:4–8" && o.say("count") === "5 verses");
o.tap("ch", 20);
check("a chapter tapped after verses starts a new pick", o.is() === "20,1,20,15");
o.tap("ch", 22); o.tap("v", "20:4"); o.tap("v", "22:5");
check("over several chapters: one tap for where it starts, one for where it stops", o.is() === "20,4,22,5" && o.say("ref") === "Revelation 20:4–22:5" && o.say("count") === "44 verses");
o = open(start()); o.tap("ch", 20); o.vp.refresh(); o.tap("ch", 22);
check("a redraw that changes nothing keeps a half-made pick", o.is() === "20,1,22,21");
o = open(start()); o.tap("ch", 20); o.sel = { c1: 1, v1: 1, c2: 1, v2: 20 }; o.vp.refresh(); o.tap("ch", 22);
check("a pick changed from elsewhere drops it", o.is() === "22,1,22,21");
o = open(start()); o.sel = { c1: 21, v1: 3, c2: 21, v2: 9 }; o.vp.refresh();
check("a saved pick of single verses comes back with them open", !o.host.querySelector(".vp-single").hidden);
o = open({ c1: NaN, v1: NaN, c2: NaN, v2: NaN });
check("nothing shows while the text is loading, then it does", o.host.hidden === true && (o.sel = start(), o.vp.refresh(), o.host.hidden === false));

console.log("check-v2440: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
