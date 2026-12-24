// check-v2947 — Impostor: a double tap presses one button, not two (v2.94.7).
// Seen on Test: the last vote put the word grid under the same thumb, so a
// second tap spent the impostor's one guess; the next one left the results,
// and the next removed a player. Runs the page's own code.
// Fails if: a pointer tap goes through right after the screen changes; the
// keyboard is held up too; taps pass through the reveal; or the reveal's
// backdrop clears while its words are still showing.
// node tests/check-v2947.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const html = read("impostor.html"), css = read("app.css").replace(/\/\*[\s\S]*?\*\//g, "");

// 1. Taps rest after a screen change; the keyboard does not.
let now = 1000;
const a = html.indexOf("const IMP_TAP_REST"), b = html.indexOf("// ── Rendering ──", a);
const ctx = vm.createContext({ impState: {}, performance: { now: () => now } });
vm.runInContext(html.slice(a, b) + "\nthis.T = { rest: impRestTaps, held: impTapResting, ms: IMP_TAP_REST };", ctx);
const T = ctx.T;
check("taps are free before any change", !T.held({ detail: 1 }));
T.rest(T.ms); now += 300;
check("a second tap 0.3s later is held", T.held({ detail: 1 }) && T.held({ detail: 2 }));
check("the keyboard is never held", !T.held({ detail: 0 }));
now += T.ms;
check("taps are free again within a second", !T.held({ detail: 1 }) && T.ms <= 1000);
const render = html.slice(html.indexOf("function impRenderRoom(){"), html.indexOf("function impRenderPlayers("));
check("every change of phase, round or lobby rests the taps", /room\.status === "lobby" \? "lobby" : room\.round \+ ":" \+ \(\(room\.imp \|\| \{\}\)\.phase/.test(render) && /impRestTaps\(IMP_TAP_REST\)/.test(render));
check("the hold covers every button and player row in the game, before its own handler", /\$\("impStageRoot"\)\.addEventListener\("click", function\(e\)\{\s*if \(e\.target\.closest\("button, \[data-imp-player-row\]"\) && impTapResting\(e\)\)\{ e\.preventDefault\(\); e\.stopPropagation\(\); \}\s*\}, true\)/.test(html));

check("the debate keeps the chat box in view, not the title", /const whole = [^\n]*phase !== "debate"/.test(html));

check("the last impostor starts the next round, even after the host refreshes", /updates\["imp\/lastImpostorId"\] = impState\.deal\.impostorId/.test(html) && /const prevImp = \(room\.imp && room\.imp\.lastImpostorId\) \|\|/.test(html));

// 2. The reveal: words out first, then the backdrop, and no taps through it.
check("the reveal catches taps while it is up", /#impAnnounce\{[^}]*pointer-events:auto/.test(css));
check("only 'clearing' clears the backdrop", /#impAnnounce\.clearing\{[^}]*background:transparent/.test(css) && !/#impAnnounce\.flying\{/.test(css));
const from = html.indexOf("const IMP_CARD_FRONT"), fn = html.indexOf("function impAnnounceUnmask");
for (const reduced of [false, true]){
  const els = {}, q = []; let t = 0;
  const el = id => els[id] || (els[id] = { style: {}, hidden: true, innerHTML: "", cls: new Set(), classList: { add: c => els[id].cls.add(c), remove: (...c) => c.forEach(x => els[id].cls.delete(x)) }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 10, height: 10 }) });
  const c2 = vm.createContext({ $: el, RRG: { t: k => k }, escapeHTML: String, impCloudBurst(){}, impRestTaps(){}, impReducedMotion: () => reduced, Image: function(){}, setTimeout: (f, ms) => q.push([t + ms, f]) });
  vm.runInContext(html.slice(from, html.indexOf("\n}\n", fn) + 3) + "\nimpAnnounceUnmask('x');", c2);
  const layer = els.impAnnounce, words = els.impAnnounceContent; let gone = -1, clear = -1;
  while (q.length){ q.sort((x, y) => x[0] - y[0]); const [at, f] = q.shift(); t = at; f(); if (gone < 0 && words.style.opacity === "0") gone = t; if (clear < 0 && layer.cls.has("clearing")) clear = t; }
  const tag = reduced ? "reduced motion: " : "";
  check(tag + "the words go before the backdrop clears", gone > 0 && clear - gone >= (reduced ? 1 : 450));
  check(tag + "the reveal ends hidden and reset", layer.hidden && !layer.cls.size);
}
console.log("check-v2947: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
