// tests/check-v2-journeys.js · where the stalls of Village Square lead (square.js, house.js). Found on 2 Jan 2027, playing every journey through 13 Overworld: "See what there is" at the home stall, with its
// lamps and rugs, opened the garage's vehicles, the same page as the workshop. Fails when a stall leads to a part of My house that the page doesn't know, or when two stalls lead to the same one.
// The same by pressing, and the rest of that evening's finds: tests/journeys.mjs
"use strict"; const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"); let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n, x === undefined ? "" : JSON.stringify(x)); } };
const S = read("square.js"), H = read("house.js"), L = Object.fromEntries([...(/SHOPS = \{([^}]*)\}/.exec(S) || ["", ""])[1].matchAll(/(\w+): "(\w+)"/g)].map(m => [m[1], m[2]]));
check("three stalls", Object.keys(L).join() === "ride,wear,home", L); check("each leads somewhere else", new Set(Object.values(L)).size === 3, L);
const tabs = (/\/\^#\(([a-z|]+)\)\$\//.exec(H) || ["", ""])[1].split("|"); for (const k in L) check(k + ": My house knows the way", tabs.includes(L[k]) || H.includes("/^#" + L[k] + "$/.test(location.hash)"), L[k]);
check("the home stall: Furnishings", L.home === "things" && /\/\^#things\$\/\.test\(location\.hash\)\)\{ tab = "garage"; part = "things";/.test(H)); check("the workshop: the vehicles", L.ride === "garage" && /part = "rides"/.test(H)); check("the clothes stall: the wardrobe", L.wear === "wardrobe");
console.log(`check-v2-journeys: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
