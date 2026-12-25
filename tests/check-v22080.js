// check-v22080.js: the ten head pictures. Version 3 (v2.209.0): all ten from the original sheets, as before 25 Dec 2026 (the
// owner: "lets also use their original sheets before today"); version 2 was the Canva round. A head picture that changes under the same address stays old in browsers that kept it, and on some
// pages only. Fails when a picture in avatars/ changed without raising ?v=, when a page asks for one with another number or
// none, or when one isn't a 256 x 256 PNG.   node tests/check-v22080.js   After a change: raise ?v= everywhere, then VERSION and SUMS.
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const VERSION = "3";
const SUMS = { dolphin: "a4aaf47af8f61392", wombat: "899cc2c28dfd6c02", turtle: "c16010183071d653", cockatoo: "63e2a30c89bec7d4", koala: "6e727d9997042efd", platypus: "b4aa8dcaa0659e0f", kookaburra: "1b6dad699a1b41c9", magpie: "dd6574f8d3021aff", kangaroo: "400a238f583ef231", wallaby: "1358fe21ff6ded88" };
const ids = Object.keys(SUMS);
for (const id of ids){ const b = fs.readFileSync(path.join(root, "avatars", id + ".png"));
  check(id + ".png is the picture version " + VERSION + " stands for", crypto.createHash("sha256").update(b).digest("hex").slice(0, 16) === SUMS[id]);
  check(id + ".png is 256 x 256", b.toString("latin1", 1, 4) === "PNG" && b.readUInt32BE(16) === 256 && b.readUInt32BE(20) === 256); }
let asked = 0;
for (const f of fs.readdirSync(root).filter(f => /\.(html|js|css|webmanifest)$/.test(f))){ const s = fs.readFileSync(path.join(root, f), "utf8");
  for (const m of s.matchAll(/avatars\/(\w+)\.png(\?v=(\w+))?/g)){ asked++; check(f + " asks for " + m[1] + " with ?v=" + VERSION, m[3] === VERSION); }
  // put together from pieces, as Origin does: "avatars/" + id + ".png?v=3"
  for (const m of s.matchAll(/["']avatars\/["'][^;\n]*/g)){ asked++; check(f + " puts ?v=" + VERSION + " on the address it builds", m[0].includes(".png?v=" + VERSION)); } }
check("every place that shows them was read (" + asked + ")", asked >= 29);
console.log((fail ? "FAIL " : "PASS ") + "check-v22080: " + pass + " checks" + (fail ? ", " + fail + " failed" : "")); process.exit(fail ? 1 : 0);
