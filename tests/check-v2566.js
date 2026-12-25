// check-v2566 — the round bar never shows on the result screen (v2.56.6).
// (The window.X sweep for const/let/class globals is check-v2565.)
// The harness below makes window the global object, as in a browser.
// node tests/check-v2566.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
// (1) The round bar follows the stage, on both game pages.
for (const p of ["fast-victorious.html", "stamp.html"]){
  const src = read(p);
  check(p + ": the round label carries no fixed text that a re-translation could put back", /<span class="round-label" id="roundLabel"><\/span>/.test(src));
  check(p + ": every stage placement syncs the round bar", /const d = mpDeriveStage\(\);\s*sdSyncRoundChrome\(d\);/.test(src));
  const fn = src.slice(src.indexOf(/function sdRoundLabelText\(/.test(src) ? "function sdRoundLabelText(" : "function sdSyncRoundChrome("), src.indexOf("function sdApplyStage("));
  const body = { cls: new Set() }; const label = { textContent: "" };
  const ctx = { document: { body: { classList: { add: c => body.cls.add(c), remove: c => body.cls.delete(c) } } },
    $: id => id === "roundLabel" ? label : null, RRG: { t: (k, o) => k + (o ? ":" + o.label : ""), refText: x => x }, refLabel: () => "Rev 1:1-3", getPassage: () => ({}),
    mpState: { active: false }, soloMatch: null, innerWidth: 1200 };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(fn + ((src.match(/\nfunction stRoundText\(\)\{[\s\S]*?\n\}/) || [""])[0]), ctx);
  ctx.sdSyncRoundChrome({ stage: "round", beat: "recite" });
  check(p + ": reciting shows the bar with the passage", body.cls.has("in-round") && /Rev 1:1-3/.test(label.textContent));
  ctx.sdSyncRoundChrome({ stage: "round", beat: "waiting" });
  check(p + ": handed in, others still playing: the bar says the round is in progress", body.cls.has("in-round") && /roundInProgress/.test(label.textContent));
  ctx.sdSyncRoundChrome({ stage: p === "stamp.html" ? "results" : "result", beat: "" });
  check(p + ": the result screen has no round bar", !body.cls.has("in-round"));
  ctx.sdSyncRoundChrome({ stage: "round", beat: "recite" }); ctx.sdSyncRoundChrome({ stage: "results", beat: "" });
  check(p + ": room results have no round bar", !body.cls.has("in-round"));
  ctx.sdSyncRoundChrome({ stage: "round", beat: "recite" }); ctx.sdSyncRoundChrome({ stage: "countdown", beat: "" });
  check(p + ": the countdown leaves the bar as it was (a round's start is unchanged)", body.cls.has("in-round"));
}
check("Stamp's bar says stamping, not reciting", /RRG\.t\("st\.roundLabel"/.test(read("stamp.html")) && !/RRG\.t\("sd\.roundLabel"/.test(read("stamp.html")));
console.log("check-v2566: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
