// check-v2947 — Impostor: a double tap presses one button, not two (v2.94.7).
// Seen on Test: the last vote put the word grid under the same thumb, so a
// second tap spent the impostor's one guess; the next one left the results,
// and the next removed a player. Runs the page's own code.
// Fails if: a pointer tap goes through right after the screen changes; the
// keyboard is held up too.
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

check("the last impostor starts the next round, even after the host refreshes", /const last = \(\(room\.imp \|\| \{\}\)\.result \|\| \{\}\)\.impostorId \|\| [^\n]*\n  if \(last\) impState\.lastImpostorId = updates\["imp\/lastImpostorId"\] = last/.test(html) && /const prevImp = \(room\.imp && room\.imp\.lastImpostorId\) \|\|/.test(html));

// 2. The reveal catches taps while it is up: check-v21000 (the film took it over).
console.log("check-v2947: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
