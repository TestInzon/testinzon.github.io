// check-v2440 — the passage picker (two boxes since v2.243.0; tapped since v2.44.0).
// The owner, 24 Dec 2026: a friend couldn't work out how to pick Rv 20 to 22; 25 Dec: "easier still",
// "like a drop down box each", "simple and non-populated". Pins, then the picker itself played on a small stand-in page. node tests/check-v2440.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
// v2.46.2: pages link local files with ?v= cache-busters; the pins read them without.
const read = f => { const t = fs.readFileSync(path.join(root, f), "utf8"); return /\.html$/.test(f) ? t.replace(/\?v=[\w.]+"/g, '"') : t; };
let pass = 0, fail = 0;
function check(name, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + name); } }
const common = read("app-common.js"), frame = read("verse-picker.css");
const src = common.slice(common.indexOf("const VP_REST"), common.indexOf("RRG.versePicker = rrgVersePicker;"));

// ── pins ──
const strings = [...common.matchAll(/"(vp\.\w+)":\s*\{ en: "([^"]+)", ko: "([^"]+)"/g)];
const used = [...new Set(src.match(/vp\.[a-zA-Z]+(?=")/g))];
check("every line the picker says exists, in English and Korean", used.length > 20 && used.every(k => strings.some(m => m[1] === k && (/[가-힣]/.test(m[3]) || !/[a-z]/i.test(m[3].replace(/\{\w+\}/g, ""))))));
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
const rule = sel => (frame.match(new RegExp(sel.replace(/[.*]/g, "\\$&") + "\\{([^}]*)\\}")) || [])[1] || "";
check("css: numbers are at least 42 by 46, so 22 chapters are four rows on a phone", /minmax\(42px, 1fr\)/.test(frame) && /\.vp-verses \.vp-v\{[^}]*min-height:46px/.test(frame));
check("css: what opens lies in the page, not on top of it", !/position:(absolute|fixed|sticky)|z-index/.test(rule(".vp-fold") + rule(".vp-boxes") + rule(".vp")));
check("css: its corners follow from the number buttons'", /border-radius:calc\(var\(--vp-r\) \+ var\(--vp-pad\) \+ var\(--vp-edge\)\)/.test(rule(".vp-fold")) && /padding:var\(--vp-pad\)/.test(rule(".vp-fold")));
check("css: a box has the look of a drop-down box (field colour, no shadow, a chevron)", /background:var\(--field-bg\)/.test(rule(".vp button.vp-box")) && /box-shadow:none/.test(rule(".vp button.vp-box")) && /content:""/.test(rule(".vp-box::after")));
check("what the old picker repeated is gone (banner, start over, single verses)", !/vp-again|vp-more|Start over|Pick single verses/.test(common + frame));
check("css: the pop is off for reduced motion", /no-preference\)\{\n  :is\([^)]*\) \.vp-pop/.test(frame));
// v2.114.0: the study plan has the same picker, not four dropdowns.
const plan = read("review-page.js");
check("study plan: the same tap picker, no from/to dropdowns", /RRG\.versePicker\(\{/.test(plan) && !/edC1|edV1|edC2|edV2/.test(plan));
check("study plan: a redraw of the sheet keeps the picker as it stands", /if \(host\) slot\.replaceWith\(host\);/.test(plan));
for (const f of ["stamp.html", "fast-victorious.html", "review.html", "where.html"]) check(f + ": loads the picker's look", /href="verse-picker\.css"/.test(read(f)));
check("css: one look for the games and the study plan's sheet", frame.split("\n").filter(l => /\.vp-(ref|ch|v|box|boxes|fold|acts|chapters|verses|hint)\b/.test(l) && /\{/.test(l)).every(l => /, \.rv-card\)|^\.rv-card/.test(l)));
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
  addEventListener(ev, fn){ this.on = fn; } contains(e){ return this === e || this.all().includes(e); } closest(s){ return s === "button" ? this : null; } focus(){ doc.activeElement = this; }
  get isConnected(){ return true; }
}
// The clock and the frames of the page stand still until the check says so.
const doc = { activeElement: null, on: {}, addEventListener(e, f){ this.on[e] = f; }, removeEventListener(e){ delete this.on[e]; } };
let timers = [], now = 1e6; const wait = () => { const t = timers; timers = []; t.forEach(f => f && f()); };
const ctx = { document: doc, requestAnimationFrame: () => 0, setTimeout: f => timers.push(f), clearTimeout: n => { if (n) timers[n - 1] = null; }, Array, Date: { now: () => now }, parseInt, Math, String, langPref: () => "en", window: { matchMedia: () => ({ matches: true }) }, escapeHTML: String, RRG: { t: (k, p) => { const m = strings.find(m => m[1] === k); return m[2].replace(/\{(\w+)\}/g, (_, x) => p[x]); } } };
vm.createContext(ctx);
vm.runInContext(src + "\nthis.mk = rrgVersePicker;", ctx);
const count = { 1: 20, 19: 21, 20: 15, 21: 27, 22: 21 }, seq = n => Array.from({ length: n }, (_, i) => i + 1);
function open(sel, extra){
  const host = new El(), o = { host, sel, sets: 0 };
  o.vp = ctx.mk(Object.assign({ host, chapters: () => Object.keys(count).map(Number), verses: c => seq(count[c] || 0), get: () => o.sel,
    set: r => { o.sel = Object.assign({}, r); o.sets++; o.vp.refresh(); } }, extra));
  o.on = e => host.on({ target: e, detail: 1 });
  o.num = n => host.all().find(e => e.getAttribute("data-vp-ch") === String(n) || e.getAttribute("data-vp-v") === String(n));
  o.tap = n => o.on(o.num(n));
  o.open = k => o.on(host.querySelector(".vp-box-" + k));
  o.press = c => o.on(host.querySelector("." + c));
  o.is = () => [o.sel.c1, o.sel.v1, o.sel.c2, o.sel.v2].join(",");
  o.say = c => host.querySelector(".vp-" + c).textContent;
  o.done = () => host.all().find(e => /vp-fold /.test(e.className) && !e.hidden).querySelector(".vp-done").textContent;
  o.box = k => o.say("box-" + k);
  o.shown = k => !host.querySelector(".vp-fold-" + k).hidden;
  return o;
}
const start = () => ({ c1: 1, v1: 1, c2: 1, v2: 3 });
let o = open(start());
check("at rest: two boxes and one line, no numbers", o.box("ch") === "1" && o.box("v") === "1 to 3" && o.say("ref") === "Revelation 1:1–3" && o.say("count") === "· 3 verses" && !o.shown("ch") && !o.shown("v"));
check("a box is a labelled button that says what it holds", o.host.querySelector(".vp-box-ch").getAttribute("aria-label") === "Chapters: 1" && o.host.querySelector(".vp-box-ch").getAttribute("aria-expanded") === "false" && o.host.querySelector(".vp-cap-ch").getAttribute("for") === o.host.querySelector(".vp-box-ch").getAttribute("id"));
o.open("ch");
check("a tap opens the chapters, chapter 1 partly picked", o.shown("ch") && !o.shown("v") && o.num(1).getAttribute("aria-pressed") === "mixed" && o.say("hint-ch") === "Tap the first and last chapter." && o.host.querySelector(".vp-box-ch").getAttribute("aria-expanded") === "true");
check("one number takes the Tab key", o.host.all().filter(e => e.hasAttribute("data-vp-ch") && e.tabIndex === 0).length === 1);
o.tap(20);
check("the first tap picks that whole chapter and stays open", o.is() === "20,1,20,15" && o.box("ch") === "20" && o.box("v") === "All verses" && o.shown("ch"));
check("and says both ways on: the last chapter, or only this one", o.say("hint-ch") === "Now tap the last chapter." && o.done() === "Only chapter 20");
const was = o.num(22);
o.tap(22);
check("the second tap picks everything between: Rv 20 to 22", o.is() === "20,1,22,21" && o.say("hint-ch") === "Now tap the last chapter." && o.box("ch") === "20 to 22" && o.say("ref") === "Revelation 20–22" && o.say("count") === "· 63 verses" && o.sets === 2);
check("the pick is seen before the box closes, the buttons in place", o.shown("ch") && o.num(22) === was && [20, 21, 22].every(c => /is-full/.test(o.num(c).className)) && ![1, 19].some(c => /is-full|in-sel/.test(o.num(c).className)));
o.tap(22);
check("a finger that taps twice there changes nothing", o.is() === "20,1,22,21");
wait();
check("then it closes by itself", !o.shown("ch") && !doc.on.click && !doc.on.keydown && doc.activeElement === o.host.querySelector(".vp-box-ch"));
o.open("ch"); o.tap(21); o.press("vp-done");
check("one chapter: tap it, then Only chapter 21", o.is() === "21,1,21,27" && !o.shown("ch") && o.box("ch") === "21");
o.open("ch"); o.tap(19); o.tap(19); wait();
check("or the same number twice", o.is() === "19,1,19,21" && !o.shown("ch"));
o.open("ch"); o.tap(19); o.tap(1); wait();
check("last chapter first works too", o.is() === "1,1,19,21");
o.open("ch"); o.tap(20); doc.on.click({ target: new El() });
check("a tap elsewhere closes it and keeps the pick", o.is() === "20,1,20,15" && !o.shown("ch"));
o.open("ch"); let kept = 0; doc.on.keydown({ key: "Escape", preventDefault(){ kept++; }, stopPropagation(){ kept++; } });
check("Escape too, and closes nothing else (the study plan's sheet)", !o.shown("ch") && kept === 2 && o.is() === "20,1,20,15");
o.open("ch"); o.open("v");
check("one box at a time", !o.shown("ch") && o.shown("v") && o.host.querySelector(".vp-sides").hidden === true && o.host.querySelector(".vp-all").hidden === true);
o.tap("20:9");
check("verses, first tap", o.is() === "20,9,20,9" && o.box("v") === "9" && o.say("hint-v") === "Now tap the last verse." && o.done() === "Only verse 9");
o.tap("20:4"); wait();
check("then the other end, in either order, and it closes", o.is() === "20,4,20,9" && o.box("v") === "4 to 9" && o.say("ref") === "Revelation 20:4–9" && o.say("count") === "· 6 verses" && !o.shown("v"));
o.open("v"); o.press("vp-all"); wait();
check("All verses again in one tap", o.is() === "20,1,20,15" && o.box("v") === "All verses" && !o.shown("v"));
o.open("ch"); o.tap(20); o.tap(22); wait(); o.open("v");
check("several chapters: first where it starts", o.host.querySelector(".vp-sides").hidden === false && o.say("hint-v") === "Chapter 20: where to start?" && !!o.num("20:4") && !o.num("22:4"));
o.tap("20:4");
check("then where it stops, in the last chapter", o.is() === "20,4,22,21" && o.say("hint-v") === "Chapter 22: where to stop?" && !!o.num("22:5") && !o.num("20:4"));
o.tap("22:5");
check("a double tap on the start doesn't pick the stop", o.is() === "20,4,22,21");
now += 1000; o.tap("22:5"); wait();
check("across chapters: Rv 20:4 to 22:5", o.is() === "20,4,22,5" && o.box("v") === "20:4–22:5" && o.say("ref") === "Revelation 20:4–22:5" && o.say("count") === "· 44 verses" && !o.shown("v"));
o.open("v"); o.on(o.host.querySelector(".vp-sides").children[1]); o.tap("22:9"); wait();
check("the stop alone can be changed", o.is() === "20,4,22,9");
o.open("ch"); o.tap(1); o.press("vp-done");
check("other chapters take all their verses", o.is() === "1,1,1,20" && o.box("v") === "All verses");
o = open(start()); o.open("ch"); o.tap(20); o.vp.refresh(); o.tap(22);
check("a redraw that changes nothing keeps a half-made pick", o.is() === "20,1,22,21");
o = open(start()); o.open("ch"); o.tap(20); o.sel = { c1: 1, v1: 1, c2: 1, v2: 20 }; o.vp.refresh();
check("a pick changed from elsewhere closes the box and shows", !o.shown("ch") && o.box("ch") === "1" && o.box("v") === "All verses");
o = open({ c1: NaN, v1: NaN, c2: NaN, v2: NaN });
check("nothing shows while the text is loading, then it does", o.host.hidden === true && (o.sel = start(), o.vp.refresh(), o.host.hidden === false));

console.log("check-v2440: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
