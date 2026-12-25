// check-v2860 — the friends online list is no card (v2.86.0).
// The owner, 24 Dec 2026: "this kind of box and gradient looks very AI".
// Fails if it gets a border, gradient, background or soft shadow back, or
// status is shown by colour alone.
// node tests/check-v2860.js
const fs = require("fs"), path = require("path");
const css = fs.readFileSync(path.join(__dirname, "..", "status.css"), "utf8");
const app = fs.readFileSync(path.join(__dirname, "..", "app-common.js"), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
// v2.307.0: the row left Home (the owner), the list beside the picture stays: plain rows, no card
check("no card and no gradient in the list", /\.fo-list \.fo-item\{[^}]*border:0; background:none; box-shadow:none/.test(css) && !/\.fo-[^{]*\{[^}]*gradient/.test(css) && !/fo-row/.test(css + app));
check("status is written as text beside the dot", /fo-st fo-st-' \+ f\.st/.test(app) && /TPStatus\.seenLabel\(f\.st/.test(app));
// v2.87.1: Korean "Available" means available (the owner: Korean matches English), not "online".
const vm = require("vm"); const ctx = { window: {}, document: { addEventListener(){}, querySelectorAll(){ return []; } }, addEventListener(){}, setInterval(){ return 0; }, localStorage: { getItem(){ return null; }, setItem(){} } }; ctx.window = ctx;
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "status.js"), "utf8"), ctx);
check("Korean Available is 대화 가능 (not 온라인)", ctx.TPStatus.t("status.available", "ko") === "대화 가능");
check("Korean Available's line says 대화 가능 too", /대화 가능/.test(ctx.TPStatus.t("status.sub.available", "ko")) && !/온라인/.test(ctx.TPStatus.t("status.sub.available", "ko")));
check("a cut-off name shows in full on hover", /class="fo-name" title="' \+ escapeHTML\(f\.name\)/.test(app));
console.log("check-v2860: " + (fail ? fail + " failed, " : "all ") + pass + " passed");
process.exit(fail ? 1 : 0);
