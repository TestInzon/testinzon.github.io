// tools/here.js: puts the address of the owner's counter in all its places at once: here.js and the policy line of every page.
//   node tools/here.js wss://its.address     (no path, no slash at the end)
//   node tools/here.js off                   THE WAY OUT: nothing is sent any more. Take the words out of Settings in the same release
//   node tools/here.js                       says what is in now
// Afterwards: raise the ?v= numbers, node tools/files.js, node tests/check-v2-here.js.
const fs = require("fs"), path = require("path"), root = process.env.TP_ROOT || path.join(__dirname, "..");
const at = f => path.join(root, f), read = f => fs.readFileSync(at(f), "utf8"), SPOT = /(var COUNTER = ")([^"]*)"/;
const pages = () => fs.readdirSync(root).filter(f => /\.html$/.test(f)), now = () => SPOT.exec(read("here.js"))[2];
const GOOD = /^wss:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+$/, LAST = " https://13pages.goatcounter.com;";      // it stands last in connect-src
function put(to){
  const was = now(); if (to && !GOOD.test(to)) throw new Error("not an address like wss://its.address: " + to);
  const all = pages().map(f => { let s = read(f); if (was) s = s.split(" " + was + ";").join(";"); if (s.split(LAST).length !== 2) throw new Error(f + ": its policy line isn't the one this tool knows"); return [f, to ? s.replace(LAST, LAST.slice(0, -1) + " " + to + ";") : s]; });
  all.forEach(([f, s]) => fs.writeFileSync(at(f), s)); fs.writeFileSync(at("here.js"), read("here.js").replace(SPOT, (m, a) => a + to + '"'));
}
module.exports = { now, pages, GOOD };
if (require.main === module){ const a = process.argv[2]; if (a) put(a === "off" ? "" : a); console.log("the counter's address: " + (now() || "none, nothing is sent") + ", " + pages().length + " pages"); }
