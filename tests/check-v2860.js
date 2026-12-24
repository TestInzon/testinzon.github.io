// check-v2860 — the Friends online tile on Home is not a card (v2.86.0).
// The owner, 24 Dec 2026: "this kind of box and gradient looks very AI".
// Fails if: the Home tile gets a border, gradient, background or soft
// shadow back; hover, press or keyboard focus lose their visible change;
// status is shown by colour alone; a status colour drops under 4.5:1 on
// the panel (light or dark); reduced motion still moves it.
// node tests/check-v2860.js
const fs = require("fs"), path = require("path");
const css = fs.readFileSync(path.join(__dirname, "..", "status.css"), "utf8");
const app = fs.readFileSync(path.join(__dirname, "..", "app-common.js"), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const rule = sel => { const re = new RegExp("(^|\\n|\\}\\s*)" + sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*\\{([^}]*)\\}"); const m = css.match(re); return m ? m[2] : null; };
const tile = rule(".fo-row .fo-item");
check("Home tile rule exists", !!tile);
check("no border, background or shadow on the tile", /border:0/.test(tile) && /background:none/.test(tile) && /box-shadow:none/.test(tile) && !/gradient/.test(tile));
check("no gradient anywhere on .fo-row", !/\.fo-row[^{]*\{[^}]*gradient/.test(css));
check("portrait has the ink ring", /\.fo-row \.fo-item \.avatar-img\{[^}]*border:2\.5px solid var\(--ink/.test(css));
check("hover lifts the portrait with a hard shadow", /\.fo-row \.fo-item:hover \.avatar-wrap\{[^}]*translate\(-2px,-2px\)[^}]*3px 3px 0/.test(css));
check("press sets it down", /\.fo-row \.fo-item:active \.avatar-wrap\{[^}]*transform:none/.test(css));
check("keyboard focus draws a ring", /\.fo-row \.fo-item:focus-visible \.avatar-wrap\{[^}]*0 0 0 6px/.test(css));
check("status is written as text beside the dot", /fo-st fo-st-' \+ f\.st/.test(app) && /TPStatus\.seenLabel\(f\.st/.test(app));
check("reduced motion: no lift", /prefers-reduced-motion[^\n]*\.fo-row \.fo-item:hover \.avatar-wrap[^}]*transform:none/.test(css));
function lum(h){ const c = [1,3,5].map(i => parseInt(h.substr(i,2),16)/255).map(v => v <= .03928 ? v/12.92 : Math.pow((v+.055)/1.055, 2.4)); return .2126*c[0] + .7152*c[1] + .0722*c[2]; }
function ratio(a, b){ const x = lum(a), y = lum(b); return (Math.max(x,y) + .05) / (Math.min(x,y) + .05); }
[["available","light","#FFFFFF"],["away","light","#FFFFFF"],["busy","light","#FFFFFF"],["available","dark","#131D27"],["away","dark","#131D27"],["busy","dark","#131D27"]].forEach(([st, th, bg]) => {
  const re = th === "dark" ? new RegExp('html\\[data-theme="dark"\\] \\.fo-row \\.fo-st-' + st + '\\{ color:(#[0-9A-Fa-f]{6})') : new RegExp('(?:^|\\s)\\.fo-row \\.fo-st-' + st + '\\{ color:(#[0-9A-Fa-f]{6})');
  const m = css.match(re); check(st + " text " + th + " ≥ 4.5:1", m && ratio(m[1], bg) >= 4.5);
});
// v2.87.1: Korean "Available" means available (the owner: Korean matches English), not "online".
const vm = require("vm"); const ctx = { window: {}, document: { addEventListener(){}, querySelectorAll(){ return []; } }, addEventListener(){}, setInterval(){ return 0; }, localStorage: { getItem(){ return null; }, setItem(){} } }; ctx.window = ctx;
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "status.js"), "utf8"), ctx);
check("Korean Available is 대화 가능 (not 온라인)", ctx.TPStatus.t("status.available", "ko") === "대화 가능");
check("Korean Available's line says 대화 가능 too", /대화 가능/.test(ctx.TPStatus.t("status.sub.available", "ko")) && !/온라인/.test(ctx.TPStatus.t("status.sub.available", "ko")));
check("wide screens wrap the row (no hidden friends)", /@media \(min-width:600px\)\{ \.fo-row\{ flex-wrap:wrap; overflow-x:visible/.test(css));
check("a cut-off name shows in full on hover", /class="fo-name" title="' \+ escapeHTML\(f\.name\)/.test(app));
console.log("check-v2860: " + (fail ? fail + " failed, " : "all ") + pass + " passed");
process.exit(fail ? 1 : 0);
