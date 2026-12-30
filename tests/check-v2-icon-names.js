// tests/check-v2-icon-names.js · every drawing a page asks for by name exists in icons.css: a missing one shows as a plain square
// (30 December 2026: "map" before 13 Overworld on My profile).   node tests/check-v2-icon-names.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
const have = new Set([...read("icons.css").matchAll(/^\.tp-ic-([a-z]+)\s*\{/gm)].map(m => m[1])); let bad = 0, asked = 0;
const ask = (f, n) => { asked++; if (!have.has(n)) { bad++; console.log("FAIL  " + f + " asks for the drawing \"" + n + "\", icons.css has none"); } };
for (const f of fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f))) { const s = read(f);
  for (const m of s.matchAll(/\btp-ic-([a-z]+)(?=["' ])/g)) ask(f, m[1]);
  for (const m of s.matchAll(/\b(?:RRG\.ic|TPIcons\.html)\(\s*["']([a-z]+)["']/g)) ask(f, m[1]);
  for (const m of s.matchAll(/\bic:\s*["']([a-z]+)["']/g)) ask(f, m[1]); }
if (have.size < 60 || asked < 100) { bad++; console.log("FAIL  only " + have.size + " drawings, " + asked + " asked for"); }
console.log(bad ? "FAIL  " + bad : "PASS  " + asked + " drawings asked for, all " + have.size + " there"); process.exit(bad ? 1 : 0);
