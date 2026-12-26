// v2.71.2: the emoji sweep (v2.67.0) took the separating space with the
// emoji in a few joined-on fragments: " 👑 Host" became "Host", so the
// Impostor seat read "TesterBHost · You", and F&V's session wins tail
// " · 🏆 " became " ·" ("·2"). Root cause: an emoji that also served as
// the gap between two joined pieces was removed together with that gap.
//
// This check keeps the gap rules in place:
//  1. Every tag/suffix string that is glued onto a name (keys ending in
//     Tag or Suffix) starts with a space, in English and Korean.
//  2. No string literal anywhere ends in a bare "·" that is then joined
//     to the next piece ("... ·" + x) and none starts with "·" right after
//     a join (x + "·..."): a middle dot always has a space on both sides.
//  3. The specific fixes stay: host/co-host tags, the wins tail with its
//     trophy icon, the Impostor empty-tally note, and the Auto theme icon.
"use strict";
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
let pass = 0, fail = 0;
function ok(cond, msg){ if (cond){ pass++; } else { fail++; console.log("FAIL: " + msg); } }
function read(f){ return fs.readFileSync(path.join(root, f), "utf8"); }

const common = read("app-common.js");

// 1. Tag/suffix strings start with a space (four since v2.141.0: Impostor shows badges).
const tagRe = /"([\w.]+(?:Tag|Suffix))"\s*:\s*\{\s*en:\s*("(?:[^"\\]|\\.)*")\s*,\s*ko:\s*("(?:[^"\\]|\\.)*")/g;
// imp.cluePassedTag stands alone after "Name: " (its own gap), so it is not glued on.
const STANDALONE = { "imp.cluePassedTag": true };
let m, tags = 0;
while ((m = tagRe.exec(common))){
  if (STANDALONE[m[1]]) continue;
  tags++;
  const en = JSON.parse(m[2]), ko = JSON.parse(m[3]);
  ok(/^\s/.test(en), m[1] + " (en) starts with a space: " + JSON.stringify(en));
  ok(/^\s/.test(ko), m[1] + " (ko) starts with a space: " + JSON.stringify(ko));
}
ok(tags >= 4, "found the tag/suffix strings (" + tags + ")");

// 2. No unspaced middle dot at a join, in any page or script.
ok(/imp-cl-text\\?">" \+\s*escapeHTML\(c\.text \? impClueText\(c\) : RRG\.t\("imp\.cluePassedTag"\)\)/.test(read("impostor.html")), "the clue-passed tag stands where the clue would");
const files = fs.readdirSync(root).filter(function(f){ return /\.(html|js)$/.test(f); });
files.forEach(function(f){
  const src = read(f);
  const endJoin = src.match(/"[^"\n]*\S·"\s*\+|"\s*·"\s*\+|'[^'\n]*\S·'\s*\+|'\s*·'\s*\+/g) || [];
  const bad = endJoin.filter(function(s){ return !/·\s["']\s*\+$/.test(s) && /·["']\s*\+$/.test(s); });
  ok(bad.length === 0, f + ": a string ends in '·' with no space before the next joined piece: " + bad.slice(0, 3).join(" | "));
  const startJoin = src.match(/\+\s*"·[^\s"]|\+\s*'·[^\s']/g) || [];
  ok(startJoin.length === 0, f + ": a joined string starts with '·' and no space: " + startJoin.slice(0, 3).join(" | "));
});

// 3. The specific fixes.
ok(/"sd\.hostTag":\s*\{ en: " · Host", ko: " · 호스트" \}/.test(common), "host tag keeps its separator, EN and KO");
ok(/"sd\.coHostTag":\s*\{ en: " · Co-host", ko: " · 공동 호스트" \}/.test(common), "co-host tag keeps its separator, EN and KO");
const fv = read("fast-victorious.html");
ok(fv.indexOf('" · " + RRG.ic("trophy") + sdNum(r.rec.wins)') !== -1, "F&V session wins tail has its gap and trophy icon (same as the count-up)");
ok(fv.indexOf('" ·" + r.rec.wins') === -1, "F&V wins tail no longer glues the dot to the number");
const imp = read("impostor.html");
ok(imp.indexOf('<li><span class="note">\' + escapeHTML(RRG.t("imp.tallyEmpty"))') !== -1, "Impostor empty tally reads as a small note, like F&V and Stamp");
ok(/"theme\.auto":\s*"contrast"/.test(read("icons.js")), "Auto theme button has an icon like Light and Dark");

// 4. Runtime: the Impostor seat line reads "Name · Host · You".
const hostEn = JSON.parse(common.match(/"sd\.hostTag":\s*\{ en: ("[^"]*")/)[1]);
const youEn = JSON.parse(common.match(/"imp\.youTag":\s*\{ en: ("[^"]*")/)[1]);
ok("TesterB" + hostEn + youEn === "TesterB · Host · You", "seat line reads 'TesterB · Host · You'");

console.log("check-v2712: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
