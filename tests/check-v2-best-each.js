// tests/check-v2-best-each.js — a passage's best belongs to that passage (stress test of 28 Dec 2026).
// Fast & Victorious kept "New personal best!" under a name read off getPassage(), which carries none: every passage had one
// best together, on the device under "tp_pb|undefined|typing" and in the account under fvBest/undefined. After one perfect round
// no other passage could ever have a new best, and an easier one was praised as a record.
//   1. whatever a page reads off getPassage() is something getPassage() gives (both races, every place)
//   2. the best is kept under the passage's own name; what stood under "undefined" is left where it is and never read again
//   3. rrgSavePref keeps nothing under a name that was never made
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0; const bad = [], check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : " " + JSON.stringify(x))); };
const body = (s, at) => { let i = s.indexOf("{", at), n = 0, j = i; for (; j < s.length; j++){ if (s[j] === "{") n++; else if (s[j] === "}" && !--n) break; } return s.slice(i, j + 1); };
const fn = (s, name) => { const at = s.indexOf("function " + name + "("); return at < 0 ? "" : s.slice(at, s.indexOf("{", at)) + body(s, at); };

for (const f of ["fast-victorious.html", "stamp.html"]){
  const s = read(f), give = /return \{([^}]*)\};\s*\}$/.exec(fn(s, "getPassage")), has = give ? give[1].split(",").map(x => x.split(":")[0].trim()) : [];
  check(f + ": getPassage gives verses and words", has.includes("verses") && has.includes("tokens"), has);
  // the function each call stands in: from the last line that opens one at the left edge, to its closing line
  let at = -1, n = 0;
  while ((at = s.indexOf("getPassage()", at + 1)) >= 0){
    const line = s.slice(s.lastIndexOf("\n", at) + 1, s.indexOf("\n", at)), v = /(?:const|let|var|,)\s*(\w+) = getPassage\(\)(?!\.)/.exec(line); if (!v || /function getPassage/.test(line)) continue;
    const from = s.lastIndexOf("\nfunction ", at), end = s.indexOf("\n}", at), part = s.slice(Math.max(from, 0), end); n++;
    const asked = [...new Set([...part.slice(part.indexOf("getPassage()")).matchAll(new RegExp("(?<![\\w.])" + v[1] + "\\.(\\w+)(?!\\s*=[^=])", "g"))].map(m => m[1]))].filter(k => !has.includes(k));
    check(f + " " + (/function (\w+)/.exec(part) || [])[1] + ": reads only what a passage has", !asked.length, asked);
  }
  check(f + ": its places are found", n >= 3, n);
}
const fv = read("fast-victorious.html");
check("the best is kept under the passage's name", /const pbName = refLabel\(p\), pbKey = "tp_pb\|" \+ pbName \+ "\|typing"/.test(fv) && /sdPbSaveAccount\(pbName,/.test(fv));
const c = vm.createContext({}); vm.runInContext(fn(fv, "refLabel"), c);
const names = new Set(); for (let ch = 1; ch <= 22; ch++) for (let a = 1; a <= 8; a++) for (let b = a; b <= 8; b++) names.add(c.refLabel({ chapter: ch, endChapter: ch, from: a, to: b }));
check("792 passages, 792 names", names.size === 792, names.size);
// the account's bests and the device's, both ways, with the old one of all together in both
const store = { "tp_pb|undefined|typing": '{"pct":100,"ms":1}', "tp_pb|Revelation 1:1|typing": '{"pct":90,"ms":5000}' }, sent = {}; let hear = null;
const w = vm.createContext({ console, encodeURIComponent, decodeURIComponent, JSON, Object, localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, key: i => Object.keys(store)[i], get length(){ return Object.keys(store).length; } },
  TPSeat: { claim(){} }, rrgSavePref: (k, v) => { sent[k] = v; }, rrgWatchPref: (k, f) => { hear = f; } });
const a = fv.indexOf("function sdPbBetter("), z = fv.indexOf("\n});", fv.indexOf('rrgWatchPref("fvBest"')) + 4; vm.runInContext(fv.slice(a, z), w);
hear({ undefined: { pct: 100, ms: 2 }, "Revelation%202%3A1": { pct: 80, ms: 9000 } });
check("a best of the account comes to the device", JSON.parse(store["tp_pb|Revelation 2:1|typing"] || "{}").pct === 80);
check("a best of the device goes to the account", !!sent["fvBest/Revelation%201%3A1"], sent);
check("the old one of all passages goes nowhere", !Object.keys(sent).some(k => /undefined/.test(k)) && store["tp_pb|undefined|typing"] === '{"pct":100,"ms":1}', sent);
// a name that was never made
const app = read("app-common.js"), g = vm.createContext({ said: [], TPSeat: { owe: k => g.said.push(k) } }); vm.runInContext(fn(app, "rrgSavePref"), g);
["fvBest/undefined", "undefined", "x/null", "x/NaN", "", "a//b"].forEach(k => g.rrgSavePref(k, 1)); check("nothing is kept under a name that was never made", !g.said.length, g.said);
["lang", "fvBest/Revelation%201%3A1", "whereSetup", "nullable"].forEach(k => g.rrgSavePref(k, 1)); check("and every real choice still is", g.said.length === 4, g.said);
if (bad.length){ console.log("check-v2-best-each: " + bad.length + " FAILED\n  " + bad.join("\n  ")); process.exit(1); }
console.log("check-v2-best-each: all " + pass + " passed");
