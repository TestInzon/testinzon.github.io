// check-v2-evening.js — a first evening stays small enough for GitHub Pages' 100 GB a month (the owner, 28 Dec 2026: "does that include them loading
// the page and its elements?"). tests/evening.json holds which files a new person fetched when tests/evening.mjs was last played; their sizes
// are counted afresh here, so a picture, sound or script that grows is found in the release that grows it. Fails when an evening passes evening.most
// in limits.js, when the announcement and a month of evenings together come near the limit, when the site comes near 1 GB, or when so many of
// those files have gone, or so much time has passed, that the evening must be played again: node tests/evening.mjs --write
"use strict";
const fs = require("fs"), path = require("path"), zlib = require("zlib"), root = path.join(__dirname, ".."), { crowd, launch, limits, evening } = require("./limits.js");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const E = JSON.parse(fs.readFileSync(path.join(root, "tests/evening.json"), "utf8")), seen = new Map(), near = 0.8;
const wire = f => { if (!seen.has(f)){ const p = path.join(root, f), b = fs.existsSync(p) ? fs.readFileSync(p) : null; seen.set(f, !b ? null : /\.(html|js|css|json|svg|webmanifest)$/.test(f) ? zlib.gzipSync(b, { level: 6 }).length : b.length); } return seen.get(f); };
for (const [kind, e] of Object.entries(E.kinds)){
  const here = e.files.filter(f => wire(f) !== null), gone = e.files.length - here.length, mb = here.reduce((n, f) => n + wire(f), 0) / 1e6;
  console.log(`  ${kind}: ${e.mb} MB when played (${E.day}), the same files are ${mb.toFixed(1)} MB today, ${gone} of ${e.files.length} are gone`);
  check(`${kind}: a first evening is ${mb.toFixed(1)} MB, more than the ${evening.most} in tests/limits.js: what grew, and does a new person need it?`, mb <= evening.most);
  check(`${kind}: ${gone} of the ${e.files.length} files are gone, so play it again: node tests/evening.mjs --write`, gone <= e.files.length * 0.1);
  check(`${kind}: every part of the evening was played`, Object.keys(e.parts).length === 10);
}
const top = Math.max(...Object.values(E.kinds).map(e => e.mb)); check(`limits.js counts ${evening.first} MB for a first evening, measured are ${top}`, evening.first >= top - 0.5);
check("the evening was played in the last 60 days (" + E.day + "): node tests/evening.mjs --write", (Date.now() - Date.parse(E.day)) / 864e5 < 60);
const T = limits.find(l => l.id === "traffic"), S = limits.find(l => l.id === "size"), day = T.need(launch), month = T.need(crowd);
check(`the announcement (${day.toFixed(1)} GB) and a month of evenings (${month.toFixed(1)} GB) come near GitHub's ${T.max} GB`, day + month <= T.max * near);
const all = d => fs.readdirSync(d, { withFileTypes: true }).reduce((n, x) => x.name === ".git" || x.name === "node_modules" ? n : n + (x.isDirectory() ? all(path.join(d, x.name)) : fs.statSync(path.join(d, x.name)).size), 0), gb = all(root) / 1e9;
check(`the site is ${gb.toFixed(2)} GB, limits.js says ${S.need(crowd)}: write today's`, gb <= S.need(crowd) * 1.25); check(`the site is ${gb.toFixed(2)} GB of the ${S.max} GB allowed`, gb <= S.max * near);
console.log(`  announcement ${day.toFixed(1)} GB for ${launch.inOneDay} people, a month of ${crowd.nightsInMonth} evenings with ${crowd.inOneDay} ${month.toFixed(1)} GB, "Download everything" ${evening.all} MB each: ${Math.floor((T.max - day - month) * 1000 / evening.all)} people could still do that\ncheck-v2-evening: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
