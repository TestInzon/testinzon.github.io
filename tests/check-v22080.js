// check-v22080.js: the ten head pictures. Version 6: Maggie again, from the owner's softer sheet; version 5 (v2.217.0, Kiki again in v2.220.0): all ten from the owner's new sheets, each with its accessory
// ("make these as the currently set ones"); version 3 was the original sheets, version 2 the Canva round. A head picture that changes under the same address stays old in browsers that kept it, and on some
// pages only. Fails when a picture in avatars/ changed without raising ?v=, when a page asks for one with another number or
// none, or when one isn't a 256 x 256 PNG.   node tests/check-v22080.js   After a change: raise ?v= everywhere, then VERSION and SUMS.
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const VERSION = "10";
const SUMS = { dolphin: "adfe6062e3b30574", wombat: "79d98a0817bf0119", turtle: "77fb13b025c2d4b8", cockatoo: "cbab216a68eebc3d", koala: "9b13e83daccb0aa0", platypus: "2cfc0ff95461a885", kookaburra: "dd0e24acb54223bf", magpie: "4e993fecc91ea469", kangaroo: "44f81896dd58bc67", wallaby: "b52827dfed8e5c5f" };
// v2.316.0: the pages show the .webp beside each PNG (a fifth of the size, looked at enlarged side by side); the PNG stays as the master. After a PNG changed: python3 tools/heads.py.
const LIGHT = { cockatoo: "e144fececa4f3048", dolphin: "849c56339f2432a0", kangaroo: "905c03eb5efd2e1e", koala: "192903f5fb87a064", kookaburra: "d3ada912501786b1", magpie: "38cb0692f6f567ee", platypus: "b036b8ad97acf23e", turtle: "3ffc5fa1c5b75c4d", wallaby: "6dd171bc4983db54", wombat: "41396b3167166aa8" };
const FROM = { dolphin: "adfe6062e3b30574", wombat: "79d98a0817bf0119", turtle: "77fb13b025c2d4b8", cockatoo: "cbab216a68eebc3d", koala: "9b13e83daccb0aa0", platypus: "2cfc0ff95461a885", kookaburra: "dd0e24acb54223bf", magpie: "4e993fecc91ea469", kangaroo: "44f81896dd58bc67", wallaby: "b52827dfed8e5c5f" };   // the PNG each was made from (tools/heads.py writes both lines)
const ids = Object.keys(SUMS);
const wide = b => { const k = b.toString("latin1", 12, 16); return k === "VP8X" ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : k === "VP8L" ? [1 + (b.readUInt32LE(21) & 16383), 1 + (b.readUInt32LE(21) >> 14 & 16383)] : [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383]; };
for (const id of ids){ const b = fs.readFileSync(path.join(root, "avatars", id + ".png"));
  check(id + ".png is the picture version " + VERSION + " stands for", crypto.createHash("sha256").update(b).digest("hex").slice(0, 16) === SUMS[id]);
  check(id + ".png is 256 x 256", b.toString("latin1", 1, 4) === "PNG" && b.readUInt32BE(16) === 256 && b.readUInt32BE(20) === 256);
  const w = fs.readFileSync(path.join(root, "avatars", id + ".webp")); check(id + ".webp was made from it (else: python3 tools/heads.py)", FROM[id] === SUMS[id] && crypto.createHash("sha256").update(w).digest("hex").slice(0, 16) === LIGHT[id]); check(id + ".webp is 256 x 256 and light", wide(w).join() === "256,256" && w.length < 16000); }
let asked = 0;
for (const f of fs.readdirSync(root).filter(f => /\.(html|js|css|webmanifest)$/.test(f))){ const s = fs.readFileSync(path.join(root, f), "utf8");
  for (const m of s.matchAll(/avatars\/(\w+)\.(?:png|webp)(\?v=(\w+))?/g)){ asked++; check(f + " asks for " + m[1] + " with ?v=" + VERSION, m[3] === VERSION); }
  // put together from pieces, as Origin does: "avatars/" + id + ".png?v=6"
  for (const m of s.matchAll(/["']avatars\/["'][^;\n]*/g)){ asked++; check(f + " puts ?v=" + VERSION + " on the address it builds", m[0].includes(".webp?v=" + VERSION)); } }
check("no page asks for the heavy PNG", !fs.readdirSync(root).filter(f => /\.(html|js|css)$/.test(f)).some(f => /avatars\/\w+\.png/.test(fs.readFileSync(path.join(root, f), "utf8"))));
check("every place that shows them was read (" + asked + ")", asked >= 29);
console.log((fail ? "FAIL " : "PASS ") + "check-v22080: " + pass + " checks" + (fail ? ", " + fail + " failed" : "")); process.exit(fail ? 1 : 0);
