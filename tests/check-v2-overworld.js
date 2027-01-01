// check-v2-overworld: the world and its hub have one name each. Since 2 Jan 2027 players read "13 Universe", 13 유니버스 (the owner: "13 Overworld → 13 Universe
// (though it is the 13 overworld as well internally)"): files, ids, saved keys and notes like this one go on saying overworld. The square with its shops and houses, beside
// the lake, the Mountain, Harvest Field and the circuit, is "Village Square", 마을 광장 (30 Dec 2026). No text says just "the village", 마을.
// In Fast & Victorious the race is called Universe alone, beside Classic.
//   node tests/check-v2-overworld.js      Fails here? If it holds out at the lake too, write 13 Universe, else Village Square. "Overworld" stands in no text any more.
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
let n = 0, bad = 0; const check = (t, ok) => { n++; if (!ok) { bad++; console.log("FAIL  " + t); } };
/* names of single things that carry the word */
const THINGS = /\bvillage (tree|bell)\b|마을 나무|마을의 종|마을의 (\{n\}번째 )?나무/gi;
const SAYS = /\bvillage\b|마을|the wide world|넓은 세상|바깥세상/i, NAMES = /Village Square|마을 광장/g;
/* where "Universe" stands without its 13: the race beside Classic, and its rows */
const ALONE = /^(Universe|유니버스)$|\bthe Universe race\b|유니버스 경주/g;
/* what a text is: { en: "…", ko: "…" }, ["…", "…"], or between two tags. Comments don't count */
function texts(f, s) {
  const o = []; let m; const str = '"((?:\\\\.|[^"\\\\])*)"';
  if (/\.js$/.test(f)) s = s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ").replace(/\s\/\/ .*$/gm, " ");
  const both = new RegExp("en:\\s*" + str + ",\\s*ko:\\s*" + str, "g"), pair = new RegExp("\\[\\s*" + str + ",\\s*" + str + "\\s*[\\],]", "g"), four = new RegExp(str + ",\\s*" + str, "g");
  [both, pair, four].forEach(re => { while ((m = re.exec(s))) if (/[가-힣]/.test(m[2])) o.push(m[1], m[2]); }); if (/\.html$/.test(f)) { const t = s.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<style[\s\S]*?<\/style>/g, " "); (t.match(/>[^<>]+</g) || []).forEach(x => o.push(x.slice(1, -1).trim())); }
  return o;
}
/* whatever the page can show: every string of a script and everything between two tags or in an attribute, notes left out. A name of a file, an id or a key (no space, no big letter) is no text */
const OLD = /\bOver-?world\b|\bover world\b|OVERWORLD|오버 ?월드/;
function shown(f, s) { if (/\.html$/.test(f)) s = s.replace(/<!--[\s\S]*?-->/g, " "); return s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|\s)\/\/ .*$/gm, " ").replace(/^\s*\/\/.*$/gm, " "); }
let seen = 0, world = 0; const files = fs.readdirSync(root).concat(fs.readdirSync(path.join(root, "impostor-3d")).map(f => "impostor-3d/" + f)).filter(f => /\.(js|html|json|webmanifest|txt)$/.test(f) && !/^translations-|^files\.json$/.test(f));
files.forEach(f => { const s = fs.readFileSync(path.join(root, f), "utf8"), left = shown(f, s), at = OLD.exec(left); check(f + ": the old name stands where players can read it: " + (at ? left.slice(Math.max(0, at.index - 50), at.index + 40).replace(/\s+/g, " ") : ""), !at);
  if (!/\.(js|html)$/.test(f)) return; [...new Set(texts(f, s))].forEach(t => { if (/13 Universe|13 유니버스/.test(t)) world++;
  if (/universe|유니버스/i.test(t)) check(f + ': the name is written "13 Universe", 13 유니버스: ' + t.slice(0, 90), !/universe/i.test(t.replace(/13 Universe/g, "").replace(ALONE, "")) && !/유니버스/.test(t.replace(/13 유니버스/g, "").replace(ALONE, "")));
  if (SAYS.test(t)) { seen++; check(f + ': neither "the village" nor "마을" alone, but 13 Universe or Village Square: ' + t.slice(0, 120), !SAYS.test(t.replace(NAMES, "").replace(THINGS, "")) && !/\bthe Village Square\b/i.test(t)); } }); });
check("the texts were found (" + seen + " of the square, " + world + " of the world)", seen > 25 && world > 45);
/* names that are drawn, not written: on a canvas, a sign or round a postmark. They come from the same strings as above; the postmark on the stamp one arrives with is asked by name (the main chat, 2 Jan 2027) */
{ const W = require("../arrive.js").W; check("the postmark says 13 Universe, 13 유니버스", String(W.mark) === "13 Universe,13 유니버스"); }
check("the page's own title", /<title[^>]*>[^<]*13 Universe/.test(fs.readFileSync(path.join(root, "square.html"), "utf8")));
/* what is recorded: the words behind every voice stand in these two, so no voice says the old name */
["world-voice.js", "impostor-cine.js"].filter(f => fs.existsSync(path.join(root, f))).forEach(f => check(f + ": no voice says it", !OLD.test(shown(f, fs.readFileSync(path.join(root, f), "utf8")))));
/* English and Korean go together */
files.filter(f => /\.(js|html)$/.test(f)).forEach(f => { const s = shown(f, fs.readFileSync(path.join(root, f), "utf8")), str = '"((?:\\\\.|[^"\\\\])*)"'; [new RegExp("en:\\s*" + str + ",\\s*ko:\\s*" + str, "g"), new RegExp("\\[\\s*" + str + ",\\s*" + str + "\\s*[\\],]", "g")].forEach(re => { let m; while ((m = re.exec(s))) if (/[가-힣]/.test(m[2]) && /Universe/.test(m[1]) !== /유니버스/.test(m[2])) check(f + ": the name stands in one language only: " + m[1].slice(0, 80), false); }); });
console.log("check-v2-overworld: " + (n - bad) + "/" + n + (bad ? "" : ", " + world + " texts say 13 Universe")); process.exit(bad ? 1 : 0);
