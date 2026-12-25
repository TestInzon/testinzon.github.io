// check-v2810 — Origin's top bar shows the friends-online count too (v2.81.0).
// Origin loads no app-common, so it reads the friends list itself.
// Fails if: Origin's count does not go through TPStatus.read (Appear
// offline could leak); it shows with nobody online; it is not beside
// the player's picture; its listeners are not dropped on sign-out; its
// strings lack Korean.
// node tests/check-v2810.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const o = read("origin.html");
const fo = o.slice(o.indexOf("Friends online on Origin's top bar"), o.indexOf('document.addEventListener("tp-lang-change", function(){ tpFoPaint(); });'));
check("the block exists", fo.length > 2000);
check("reads the player's own friends list, friends' public profile and presence", /users\/" \+ uid \+ "\/friends"/.test(fo) && /users\/" \+ f \+ "\/profile"/.test(fo) && /"presence\/" \+ f/.test(fo));
check("every friend goes through the one reader rule (showStatus included)", /TPStatus\.read\(raw, tpFoNow\(\), i\.show, legacy\)/.test(fo) && /filter\(function\(x\)\{ return x\.st !== "offline"; \}\)/.test(fo));
check("hidden with nobody online", /!list\.length\) \{ if \(btn\) btn\.remove\(\)/.test(fo));
check("sits right before the bell, or the player's picture", /before = bell && bell\.parentNode === bar \? bell : chip/.test(fo) && /bar\.insertBefore\(btn, before\)/.test(fo));
check("attached with presence, dropped on sign-out", /tpStatusAttach\(\);\s*tpFoAttach\(\);/.test(o) && /tpFoDetach\(\);\s*uid = null;/.test(o));
check("opening one pop-over closes the other", /function tpOpenPanel\(\)\{\s*if \(tpFo\.open\) tpFoClose\(\);/.test(o) && /function tpFoOpen\(\)\{\s*if \(panelOpen\) tpClosePanel\(\);/.test(o));
// Strings, from status.js
const ctx = { console, Date, Math, JSON, Promise, setTimeout, clearTimeout, setInterval: () => 0, localStorage: { getItem: () => null, setItem(){} },
  addEventListener(){}, document: { addEventListener(){}, hidden: false, querySelectorAll(){ return []; } } };
ctx.window = ctx; vm.createContext(ctx); vm.runInContext(read("status.js"), ctx);
const S = ctx.TPStatus;
check("fo strings in English and Korean", ["fo.title", "fo.all", "fo.btnLabel"].every(k => S.STR[k] && S.STR[k].en && S.STR[k].ko && S.STR[k].en !== S.STR[k].ko) && S.t("fo.btnLabel", "ko", { n: 2 }) === "온라인 친구: 2명");
// Appear offline never counts, whatever the record holds.
check("Appear offline / hidden never counted", S.read({ pv: 2, conns: { a: 1 }, status: "offline" }, Date.now(), true, false) === "offline" && S.read({ pv: 2, conns: { a: 1 }, status: "available" }, Date.now(), false, false) === "offline");
console.log("check-v2810: " + (fail ? fail + " failed, " : "all ") + pass + " passed");
process.exit(fail ? 1 : 0);
