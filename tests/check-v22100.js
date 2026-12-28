// check-v22100 — Edit mode opens and closes in one movement (v2.210.0, the owner, 25 Dec
// 2026: "smoothen the transition when clicking Edit mode so as if the elements move to
// their new spots and other elements fade out or fade in from or to a certain direction").
// Fails if: a way in or out of Edit mode, or the character picker, swaps the card without
// the movement; something the card shows or hides isn't named in it (it would blink); the
// swap waits for the movement; less motion isn't respected; the English/Korean words, the
// arrival at #edit or the achievements' "Show more" are touched by it.
// The movement itself is measured in a browser by tests/glide.mjs (run-all.sh runs it).
const fs = require("fs"), path = require("path"), vm = require("vm");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const html = read("profile.html"), js = read("glide.js"), run = read("tests/run-all.sh");
const fn = n => (html.match(new RegExp("function " + n + "\\([^)]*\\)\\{[\\s\\S]*?\\n\\}")) || [""])[0];
check("the page loads it before its own script", html.indexOf('<script src="glide.js?v=') > html.indexOf('<script src="app-common.js?v=') && html.indexOf('<script src="glide.js?v=') < html.indexOf("const prof ="));
// 1. Every door goes through the movement; the bare swap is only called inside it, or for an arrival.
const code = html.slice(html.indexOf('"use strict";')).replace(/\/\/[^\n]*/g, "");
check("closeEditor is called in one place only, inside the movement", (code.match(/closeEditor\(\)/g) || []).length === 2 && /moveCard\("up", function\(\)\{\s*closeEditor\(\);/.test(fn("backToCard")));
check("openEditor is called bare only for an arrival", (code.match(/openEditor\(\)/g) || []).length === 3 && /moveCard\("down", function\(\)\{\s*if \(!prof\.editing\) openEditor\(\);/.test(code) && /if \(behavior === "smooth"\) moveCard\("down", openEditor\); else openEditor\(\);/.test(code));
check("the switch, Cancel, Escape and Save all use it", /if \(this\.checked\)\{\s*moveCard\("down", openEditor\);/.test(code) && /\} else \{\s*backToCard\(\);/.test(code) && /\$\("edCancelBtn"\)\.addEventListener\("click", function\(\)\{ backToCard\(\); \}\)/.test(code) && /prof\.editing\)\{ ev\.preventDefault\(\); backToCard\(\); \}/.test(code) && /if \(saved\)\{\s*backToCard\(function\(\)\{ setProfileStatus/.test(code));
check("the character picker uses it, both ways", /moveCard\(open \? "down" : "up", function\(\)\{\s*showRing\(open\);/.test(code) && /classList\.toggle\("hidden", !open\)/.test(fn("showRing")));
check("an arrival at #edit lands without moving", (code.match(/scrollToEditProfile\("auto"\)/g) || []).length === 2);
// 2. Whatever applyEditMode shows or hides is a part; every part exists; partners name each other.
const parts = vm.runInNewContext("(" + (html.match(/const CARD_PARTS = (\[[\s\S]*?\n\]);/) || [0, "[]"])[1] + ")"), ids = parts.map(p => p.id);
const swapped = Array.from(fn("applyEditMode").matchAll(/"([a-zA-Z]+)"/g)).map(m => m[1]).filter(x => new RegExp('id="' + x + '"').test(html) && !/^(profileCard|edNameWrap|edDescWrap)$/.test(x));
check("every part the switch shows or hides moves (" + swapped.length + ")", swapped.length >= 9 && swapped.every(x => ids.includes(x)));
const card = html.slice(html.indexOf('<div class="panel" id="profilePanel">'), html.indexOf('<div class="panel" id="achPanel">'));
check("everything with a name on the card is a part, or stands inside one", Array.from(card.matchAll(/\sid="([^"]+)"/g)).map(m => m[1]).every(x => ids.includes(x) || /^(profilePanel|editModeToggle|profileView|profileCard|edNameWrap|edDescWrap|profileCode|shareCodeBtn|houseBtn|edCarousel|edSaveBtn|edCancelBtn|signOutBtn|guestLeaveBtn|cementBtn|listsPanel)$/.test(x)));
check("every part exists, once", ids.length === new Set(ids).size && ids.every(x => card.includes('id="' + x + '"')));
check("partners name each other, and rides lead to a part", parts.every(p => (!p.with || parts.find(q => q.id === p.with && q.with === p.id)) && (!p.ride || ids.includes(p.ride))));
check("name and description become their fields", parts.find(p => p.id === "profileName").with === "edNameInput" && parts.find(p => p.id === "profileDesc").with === "edDescInput");
// 3. The change comes first and once, whatever happens to the picture.
const calls = (reduce, hidden) => { let n = 0; const c = { document: { hidden, addEventListener(){}, getElementById(){ throw new Error("measured"); } }, Element: function(){}, matchMedia: () => ({ matches: reduce }), clearTimeout(){}, setTimeout(){} }; c.Element.prototype.animate = function(){}; c.window = c; c.addEventListener = () => {}; vm.runInNewContext(js, c); const r = c.TPGlide.run({ parts: [], dir: "up" }, () => { n++; return 7; }); return n === 1 && r === 7; };
check("less motion asked for, or the page out of sight: only the change", calls(true, false) && calls(false, true));
check("one direction in, its reverse out", /dir = o\.dir === "up" \? -SHIFT : SHIFT/.test(js) && (js.match(/\(p\.clip \? 0 : dir\)/g) || []).length === 2);
check("short: under half a second", +(js.match(/MS = (\d+)/) || [])[1] <= 500);
check("copies can't be pressed, focused or read out", /setAttribute\("inert", ""\)/.test(js) && /setAttribute\("aria-hidden", "true"\)/.test(js) && /pointer-events:none/.test(js) && /removeAttribute\("id"\)/.test(js));
check("nothing stays behind", /timer: setTimeout\(stop, MS \+ \d+\)/.test(js) && /c\.placed\.forEach\(function\(e\)\{ e\.remove\(\); \}\)/.test(js));
// 4. Achievements are drawn again only when they changed (closing used to fold an opened group).
check("achievements aren't redrawn for nothing", /if \(ach !== prof\.achDrawn\)\{\s*prof\.achDrawn = ach;/.test(html));
check("run-all.sh runs the browser check", /node tests\/glide\.mjs/.test(run));
console.log("check-v22100: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
