// check-v2800 — Origin's "i" explains why 100% changes the layout (v2.80.0).
// The owner, 24 Dec 2026: at 100% Origin sets each verse out in short lines on
// purpose (a reveal shows a piece of a verse, not the whole verse, for quick
// recall of bits); he wanted a low-key "i" that says so.
// Fails if: the info box or its strings go; the "i" appears outside 100%
// (line mode is 100% outside exams, mergeAdjacent's own test) or in an exam;
// the button loses its label, aria-expanded/aria-controls, Escape or hover
// peek; the icon becomes an emoji or a letter.
// node tests/check-v2800.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const org = fs.readFileSync(path.join(__dirname, "..", "origin.html"), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
check("info box sits under the level line", /<p class="level-note" id="levelNote"[^>]*><\/p>[\s\S]{0,500}<p class="layout-info" id="layoutInfo" role="note" hidden><\/p>/.test(org));
check("line mode is still 100% outside exams (what the i explains), unless the player shows verses as normal (v2.84.0)", /const lineMode=!examOn&&globalPct>=100&&!normalLayout;/.test(org));
check("updateLevelNote syncs the i", /updateLevelNote\(\)\{[\s\S]{0,700}layoutInfoSync\(\);\n\}/.test(org));
for (const k of ["org.layoutWhyBtn", "org.layoutWhy"]){
  const m = org.match(new RegExp('"' + k.replace(/\./g, "\\.") + '": \\{ en: "([^"]+)", ko: "([^"]+)" \\}'));
  check(k + " has English and Korean", !!(m && m[1] && m[2] && m[1] !== m[2]));
}
const grab = name => { const i = org.indexOf("function " + name + "("); let d = 0, j = org.indexOf("{", i); for (let k = j; k < org.length; k++){ if (org[k] === "{") d++; else if (org[k] === "}" && --d === 0) return org.slice(i, k + 1); } return ""; };
const fn = grab("layoutInfoSync");
check("the i is a drawn icon with a label, aria-expanded and aria-controls", /<svg viewBox="0 0 24 24" aria-hidden="true">/.test(fn) && /setAttribute\('aria-label',label\)/.test(fn) && /aria-controls','layoutInfo'/.test(fn) && /aria-expanded/.test(fn));
check("tap/click toggles, hover peeks on a mouse, Escape closes", /btn\.onclick=/.test(fn) && /\(hover: hover\)/.test(fn) && /onmouseenter/.test(fn) && /e\.key==='Escape'/.test(fn));
// Run it.
const mk = () => ({ children: [], hidden: true, textContent: "", attrs: {}, appendChild(c){ this.children.push(c); }, setAttribute(k, v){ this.attrs[k] = v; } });
let note, box;
const ctx = { document: { getElementById: id => id === "levelNote" ? note : id === "layoutInfo" ? box : null, createElement: () => mk(), createTextNode: t => ({ t }) },
  window: { matchMedia: () => ({ matches: true }) }, tpT: k => k, globalPct: 30 };
vm.createContext(ctx);
vm.runInContext("var layoutInfoPinned=false;\nfunction layoutSwitchSync(){}\nfunction sideArrowsClear(){}\n" + fn, ctx);
const run = pct => { note = mk(); box = mk(); box.hidden = false; ctx.globalPct = pct; vm.runInContext("layoutInfoSync()", ctx); return { btn: note.children.find(c => c.id === "layoutInfoBtn"), box }; };
check("no i at 90%", !run(90).btn && run(90).box.hidden === true);
check("no i in an exam", !run("exam").btn);
const r = run(100);
check("i at 100%, closed until tapped", !!r.btn && r.box.hidden === true && r.box.textContent === "org.layoutWhy");
r.btn.onclick(); check("tap opens it", r.box.hidden === false && r.btn.attrs["aria-expanded"] === "true");
r.btn.onkeydown({ key: "Escape" }); check("Escape closes it", r.box.hidden === true && r.btn.attrs["aria-expanded"] === "false");
r.btn.onmouseenter(); check("hover peeks", r.box.hidden === false); r.btn.onmouseleave(); check("leaving hides an unpinned peek", r.box.hidden === true);
console.log(fail ? `check-v2800: ${pass} passed, ${fail} FAILED` : `check-v2800: all ${pass} passed`);
process.exit(fail ? 1 : 0);
