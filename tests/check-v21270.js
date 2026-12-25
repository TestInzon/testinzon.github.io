// check-v21270.js — v2.127.0 · the site opens quickly on mobile data.
// The logo and the game icons were pictures of 530 to 800 KB shown at the size
// of a thumbnail: 3.2 MB of a first visit, unseen. Fails if a page, a style or a
// script loads a picture over 400 KB, or a logo or icon over 160 KB.
// node tests/check-v21270.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const used = new Set();
fs.readdirSync(root).filter(f => /\.(html|js|css)$/.test(f)).forEach(f => { for (const m of fs.readFileSync(path.join(root, f), "utf8").matchAll(/["'(\/]((?:assets|avatars)\/[\w.\/-]+\.(?:png|webp|jpe?g|gif|svg))/g)) used.add(m[1]); });
check("pictures found", used.size >= 15);
used.forEach(u => { const p = path.join(root, u); if (!fs.existsSync(p)) return; const kb = Math.round(fs.statSync(p).size / 1000), small = /logo|icons\//.test(u);
  check(u + " is " + kb + " KB, at most " + (small ? 160 : 400) + ": save it at the size it is shown, as WebP", kb <= (small ? 160 : 400)); });
console.log((fail ? "FAILED" : "OK") + " check-v21270: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
