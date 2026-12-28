// tests/check-v2-merged.js · no file goes out with the marks of an unfinished merge in it. On 28 December 2026 square.js did (v2.732.0), and only the
// next push a few minutes later kept it off the site: the checks before the push had said so, and nothing stopped it.   node tests/check-v2-merged.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), bad = [];
(function walk(d){ for (const f of fs.readdirSync(path.join(root, d), { withFileTypes: true })){ const p = path.join(d, f.name); if (f.isDirectory()){ if (!/^(\.git|node_modules|assets)$/.test(f.name)) walk(p); } else if (/\.(m?js|css|html|json|py|sh|md)$/.test(f.name) && /^(<{7}|>{7}) \S/m.test(fs.readFileSync(path.join(root, p), "utf8"))) bad.push(p); } })("");
bad.forEach(f => console.log("FAIL  an unfinished merge in " + f)); console.log(`check-v2-merged: ${bad.length ? 0 : 1} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
