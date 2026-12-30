// check-v2-overworld: the world and its hub have one name each (the owner, 30 Dec 2026: 'Instead of "The village" make it "13 Overworld"',
// "Village Square can be the name of the hub"). The whole world is "13 Overworld", 13 오버월드; the square with its shops and houses, beside
// the lake, the Mountain, Harvest and the circuit, is "Village Square", 마을 광장. No text says just "the village", 마을, any more.
//   node tests/check-v2-overworld.js      Fails here? If it holds out at the lake too, write 13 Overworld, else Village Square.
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
let n = 0, bad = 0; const check = (t, ok) => { n++; if (!ok) { bad++; console.log("FAIL  " + t); } };
/* names of single things that carry the word */
const THINGS = /\bvillage (tree|bell)\b|마을 나무|마을의 종|마을의 (\{n\}번째 )?나무/gi;
const SAYS = /\bvillage\b|마을|the wide world|넓은 세상|바깥세상/i, NAMES = /Village Square|마을 광장/g;
/* what a text is: { en: "…", ko: "…" }, ["…", "…"], or between two tags. Comments don't count */
function texts(f, s) {
  const o = []; let m; const str = '"((?:\\\\.|[^"\\\\])*)"';
  if (/\.js$/.test(f)) s = s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ").replace(/\s\/\/ .*$/gm, " ");
  const both = new RegExp("en:\\s*" + str + ",\\s*ko:\\s*" + str, "g"), pair = new RegExp("\\[\\s*" + str + ",\\s*" + str + "\\s*[\\],]", "g"), four = new RegExp(str + ",\\s*" + str, "g");
  [both, pair, four].forEach(re => { while ((m = re.exec(s))) if (/[가-힣]/.test(m[2])) o.push(m[1], m[2]); }); if (/\.html$/.test(f)) { const t = s.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<style[\s\S]*?<\/style>/g, " "); (t.match(/>[^<>]+</g) || []).forEach(x => o.push(x.slice(1, -1).trim())); }
  return o;
}
let seen = 0, world = 0; const files = fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f) && !/^translations-/.test(f));
files.forEach(f => { let s = fs.readFileSync(path.join(root, f), "utf8"); if (f === "app-common.js") s = s.replace(/^  "ow\..*$/gm, ""); /* the race is called Overworld beside Classic, in the owner's own words of 30 Dec 2026: "either the Classic or Overworld version" */ [...new Set(texts(f, s))].forEach(t => { if (/13 Overworld|13 오버월드/.test(t)) world++; if (/overworld|오버월드/i.test(t) && !(f === "handbook-book.js" && /^(Overworld|오버월드)$/.test(t))) check(f + ': the name is written "13 Overworld", 13 오버월드: ' + t.slice(0, 90), !/overworld/i.test(t.replace(/13 Overworld/g, "")) && !/오버월드/.test(t.replace(/13 오버월드/g, "")));
  if (SAYS.test(t)) { seen++; check(f + ': neither "the village" nor "마을" alone, but 13 Overworld or Village Square: ' + t.slice(0, 120), !SAYS.test(t.replace(NAMES, "").replace(THINGS, "")) && !/\bthe Village Square\b/i.test(t)); } }); });
check("the texts were found (" + seen + " of the square, " + world + " of the world)", seen > 25 && world > 45);
check("the page's own title", /<title[^>]*>[^<]*13 Overworld/.test(fs.readFileSync(path.join(root, "square.html"), "utf8")));
console.log("check-v2-overworld: " + (n - bad) + "/" + n + (bad ? "" : ", " + world + " texts say 13 Overworld")); process.exit(bad ? 1 : 0);
