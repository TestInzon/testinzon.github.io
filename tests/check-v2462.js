// check-v2462 — every local stylesheet and script on the live pages carries
// one shared ?v= cache-buster, so a deploy reaches browsers at once (v2.46.2:
// the v2.46.0 walk saw a stale comic.css). node tests/check-v2462.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const pages = ["index.html","home.html","friends.html","profile.html","settings.html","origin.html","fast-victorious.html","stamp.html","impostor.html"];
const versions = new Set();
for (const p of pages){
  const h = fs.readFileSync(path.join(root, p), "utf8");
  const refs = [...h.matchAll(/(?:href|src)="((?!https?:|\/\/|data:|assets\/|#)[\w.\/-]+\.(?:css|js))(\?v=([\w.]+))?"/g)];
  check(p + ": has local css/js links", refs.length > 0);
  const bare = refs.filter(m => !m[2]).map(m => m[1]);
  check(p + ": every local css/js link is versioned" + (bare.length ? " (bare: " + bare.join(", ") + ")" : ""), bare.length === 0);
  refs.forEach(m => m[3] && versions.add(m[3]));
}
check("one shared version across the pages (" + [...versions].join(", ") + ")", versions.size === 1);
const top = (fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8").match(/## \S+ \[(\d+\.\d+\.\d+)\]/) || [])[1];
check("the version matches the newest CHANGELOG entry (" + top + ")", versions.has(top));
console.log("check-v2462: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
