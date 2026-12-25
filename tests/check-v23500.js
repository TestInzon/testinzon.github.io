// v2.350.0 — a character's small pictures (avatars/looks) and large ones (avatars/big) come from the same head.
// Maggie's softer feathers stood in her large pictures while 34 small ones still had the old ones (found 26 Dec 2026).
// tools/looks.py compares them pixel by pixel and writes tests/looks.json; this holds the site to what it saw, without Python.
// Fails if: a head, a small or a large picture changed since it looked; one is missing or left over; an address has another ?v=.
const fs = require("fs"), path = require("path"), { createHash } = require("crypto"), root = path.join(__dirname, ".."), A = path.join(root, "avatars"), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x ? " " + JSON.stringify(x) : "")); } };
const seen = JSON.parse(read("tests/looks.json")), sh = read("shells.js"), sha = b => createHash("sha256").update(b).digest("hex").slice(0, 16), AGAIN = "python3 tools/looks.py";
const COLS = Object.fromEntries([...sh.slice(sh.indexOf("var COLS"), sh.indexOf("var RIDES")).matchAll(/(\w+): \[((?:"\w+",? ?)+)\]/g)].map(m => [m[1], m[2].match(/\w+/g)])), EYES = sh.match(/var EYES = \[([^\]]+)\]/)[1].match(/\w+/g), ids = Object.keys(COLS);
check("all ten were looked at", ids.length === 10 && Object.keys(seen.ten).sort().join() === ids.slice().sort().join());
const looks = fs.readdirSync(path.join(A, "looks")).sort(), big = fs.readdirSync(path.join(A, "big")).sort(), want = { looks: [], big: [] };
for (const id of ids){
  for (const c of [""].concat(COLS[id].map(c => "-" + c))) for (const e of [""].concat(EYES.map(e => "-" + e))) if (c || e) want.looks.push(id + c + e + ".webp");
  want.big.push(id + ".webp", ...COLS[id].map(c => id + "-" + c + ".webp"), ...EYES.map(e => id + "-e-" + e + ".webp"));
  const h = createHash("sha256"); for (const [d, l] of [["looks/", looks.filter(f => f.startsWith(id + "-"))], ["big/", big.filter(f => f.startsWith(id + "-") || f.startsWith(id + "."))]]) for (const f of l) h.update(d + f + "\0").update(fs.readFileSync(path.join(A, d + f)));
  check(id + ": the head is the one the small and large pictures were held against (" + AGAIN + ")", seen.ten[id] && sha(fs.readFileSync(path.join(A, id + ".png"))) === seen.ten[id].head);
  check(id + ": none of them changed since (" + AGAIN + ")", seen.ten[id] && h.digest("hex").slice(0, 16) === seen.ten[id].pictures);
}
for (const [d, have] of [["looks", looks], ["big", big]]) check("avatars/" + d + ": every picture, none left over", have.join() === want[d].sort().join(), have.filter(f => !want[d].includes(f)).concat(want[d].filter(f => !have.includes(f))).slice(0, 6));
// one number behind all their addresses, the one that was looked at: a picture that changes under the same address stays old in browsers
let asked = 0; for (const f of fs.readdirSync(root).filter(f => /\.(html|js|css)$/.test(f))) for (const l of read(f).split("\n")) if (/avatars\/(looks|big)\//.test(l)) for (const m of l.matchAll(/\.webp(?:\?v=(\w+))?["']/g)){ if (/avatars\/\w+$/.test(l.slice(0, m.index))) continue; asked++; check(f + " asks with ?v=" + seen.v, m[1] === seen.v, m[0]); }
check("their addresses were found (" + asked + ")", asked >= 5);
console.log("check-v23500: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
