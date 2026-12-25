// check-v22080.js: the ten head pictures. Version 6: Maggie again, from the owner's softer sheet; version 5 (v2.217.0, Kiki again in v2.220.0): all ten from the owner's new sheets, each with its accessory
// ("make these as the currently set ones"); version 3 was the original sheets, version 2 the Canva round. A head picture that changes under the same address stays old in browsers that kept it, and on some
// pages only. Fails when a picture in avatars/ changed without raising ?v=, when a page asks for one with another number or
// none, or when one isn't a 256 x 256 PNG.   node tests/check-v22080.js   After a change: raise ?v= everywhere, then VERSION and SUMS.
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const VERSION = "6";
const SUMS = { dolphin: "262097c6b298536f", wombat: "4bb84d685868467f", turtle: "b983b8c84e82e98f", cockatoo: "935bb0ae7d46df3f", koala: "a976153cdc1879a7", platypus: "a940e029b5a44e90", kookaburra: "599f09a147261987", magpie: "d42fe7493c0db78d", kangaroo: "f56ac575966bfa84", wallaby: "c31d4f38bbf689b3" };
const ids = Object.keys(SUMS);
for (const id of ids){ const b = fs.readFileSync(path.join(root, "avatars", id + ".png"));
  check(id + ".png is the picture version " + VERSION + " stands for", crypto.createHash("sha256").update(b).digest("hex").slice(0, 16) === SUMS[id]);
  check(id + ".png is 256 x 256", b.toString("latin1", 1, 4) === "PNG" && b.readUInt32BE(16) === 256 && b.readUInt32BE(20) === 256); }
let asked = 0;
for (const f of fs.readdirSync(root).filter(f => /\.(html|js|css|webmanifest)$/.test(f))){ const s = fs.readFileSync(path.join(root, f), "utf8");
  for (const m of s.matchAll(/avatars\/(\w+)\.png(\?v=(\w+))?/g)){ asked++; check(f + " asks for " + m[1] + " with ?v=" + VERSION, m[3] === VERSION); }
  // put together from pieces, as Origin does: "avatars/" + id + ".png?v=6"
  for (const m of s.matchAll(/["']avatars\/["'][^;\n]*/g)){ asked++; check(f + " puts ?v=" + VERSION + " on the address it builds", m[0].includes(".png?v=" + VERSION)); } }
check("every place that shows them was read (" + asked + ")", asked >= 29);
console.log((fail ? "FAIL " : "PASS ") + "check-v22080: " + pass + " checks" + (fail ? ", " + fail + " failed" : "")); process.exit(fail ? 1 : 0);
