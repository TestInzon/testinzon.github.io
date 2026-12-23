// check-v2840 — Origin's "Show verses as normal" switch at 100% (v2.84.0).
// The owner, 24 Dec 2026: keep the split line layout at 100% as the default, and
// add a switch back to the normal layout; the choice follows the player's
// account. The "i" note mentions the switch.
// Fails if: the switch row or its strings go (English and Korean); line mode
// stops honouring the switch; the switch shows outside 100% or in an exam;
// it stops being a real switch (role, aria-checked) or stops redrawing and
// saving; the choice drops out of the device save, the account copy or the
// load; the "i" note stops naming the switch in both languages.
// node tests/check-v2840.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const org = fs.readFileSync(path.join(__dirname, "..", "origin.html"), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const str = k => { const m = org.match(new RegExp('"' + k.replace(/\./g, "\\.") + '": \\{ en: "([^"]+)", ko: "([^"]+)" \\}')); return m ? { en: m[1], ko: m[2] } : null; };
const sw = str("org.layoutNormal"), why = str("org.layoutWhy");
check("switch label in English and Korean", !!(sw && sw.en === "Show verses as normal" && sw.ko && sw.ko !== sw.en));
check("the i note names the switch in English", !!(why && sw && why.en.includes(sw.en)));
check("the i note names the switch in Korean", !!(why && sw && why.ko.includes(sw.ko)));
check("switch row sits under the i note", /<p class="layout-info" id="layoutInfo" role="note" hidden><\/p>[\s\S]{0,400}<p class="layout-switch" id="layoutSwitch" hidden><\/p>/.test(org));
check("off by default", /let normalLayout=false;/.test(org));
check("line mode honours the switch", /const lineMode=!examOn&&globalPct>=100&&!normalLayout;/.test(org));
check("device save keeps it", /el:examLevel,nl:normalLayout,s:\{\}\}/.test(org) && /normalLayout=!!d\.nl;/.test(org));
check("account copy keeps it both ways", /el: d\.el \|\| null, nl: !!d\.nl \}/.test(org) && /nl: !!set\.nl, s: \{\}/.test(org));
check("layoutInfoSync draws the switch with the i", /function layoutInfoSync\(\)\{[\s\S]{0,400}layoutSwitchSync\(on\);/.test(org));
const grab = name => { const i = org.indexOf("function " + name + "("); let d = 0, j = org.indexOf("{", i); for (let k = j; k < org.length; k++){ if (org[k] === "{") d++; else if (org[k] === "}" && --d === 0) return org.slice(i, k + 1); } return ""; };
const fn = grab("layoutSwitchSync");
const mk = () => ({ children: [], hidden: true, textContent: "", innerHTML: "", attrs: {}, appendChild(c){ this.children.push(c); }, setAttribute(k, v){ this.attrs[k] = v; } });
let row, calls = [];
const ctx = { document: { getElementById: id => id === "layoutSwitch" ? row : null, createElement: () => mk() }, tpT: k => k, normalLayout: false };
["buildAllChapters", "positionTrack", "updateArrows", "updateNav", "debounceSave"].forEach(n => { ctx[n] = () => calls.push(n); });
vm.createContext(ctx);
vm.runInContext(fn, ctx);
const run = on => { row = mk(); row.hidden = false; vm.runInContext("layoutSwitchSync(" + on + ")", ctx); return row.children[0]; };
check("hidden when the i is hidden (below 100%, exams)", !run(false) && row.hidden === true);
const b = run(true);
check("shown at 100% as a switch, off", !!b && row.hidden === false && b.attrs.role === "switch" && b.attrs["aria-checked"] === "false");
check("label from the strings", b && b.children[1] && b.children[1].textContent === "org.layoutNormal");
b.onclick();
check("tap turns it on, redraws and saves", ctx.normalLayout === true && b.attrs["aria-checked"] === "true" && ["buildAllChapters", "debounceSave"].every(n => calls.includes(n)));
b.onclick();
check("tap again turns it off", ctx.normalLayout === false && b.attrs["aria-checked"] === "false");
console.log(fail ? `check-v2840: ${pass} passed, ${fail} FAILED` : `check-v2840: all ${pass} passed`);
process.exit(fail ? 1 : 0);
