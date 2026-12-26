// check-v21031 — a room that closes on its players really closes, and says
// why where they land. node tests/check-v21031.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const files = fs.readdirSync(root).filter(f => /\.(html|js)$/.test(f));
// A bare off() drops every listener on the node, a transaction's own among them.
check("no page or script lets go of a database node with a bare off()",
  files.filter(f => /\bRef\.off\(\)|\bref\.off\(\)/.test(read(f))).length === 0);
["stamp.html", "fast-victorious.html"].forEach(f => {
  const s = read(f), i = s.indexOf("\nfunction mpResetLocal("), reset = s.slice(i, s.indexOf("\n}\n", i));
  check(f + ": leaving lets go of our own listener", /\.off\("value", mpOnRoomValue\)/.test(reset));
  check(f + ": the reason goes on the page they land on", /else if \(message\) mpSetStatus\(message\);/.test(reset));
  check(f + ": and up front, once, when leaving was not their choice", /message !== RRG\.t\("sd\.leftMatch"\)\) TPHost\.gone\(message, over\)/.test(reset));
});
const app = read("app-common.js");
["sd.hostClosed", "sd.lobbyTimeout", "sd.removedByHost"].forEach(k => {
  const m = app.match(new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"'));
  check(k + " has English and Korean", !!m && /[가-힣]/.test(m[2]));
});
console.log("check-v21031: " + (fail ? fail + " failed, " : "") + pass + " passed");
process.exit(fail ? 1 : 0);
