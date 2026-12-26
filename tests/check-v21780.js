// check-v21780 — Impostor's words leave room for a second impostor (v2.178.0).
// node tests/check-v21780.js — reads the page's words and runs its own count.
const fs = require("fs"), path = require("path"), vm = require("vm");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL " + n); } }
const app = read("app-common.js"), html = read("impostor.html"), home = read("home.html"), rounds = read("impostor-rounds.js");
const line = key => { const m = app.match(new RegExp('"' + key.replace(/\./g, "\\.") + '":\\s*\\{ en: "((?:[^"\\\\]|\\\\.)*)", ko: "((?:[^"\\\\]|\\\\.)*)" \\}')); return m ? [m[1], m[2]] : ["", ""]; };
// Read before a round, when nobody knows yet how many there will be.
["imp.how1", "imp.tagline", "game.impostor.desc", "home.tileImpostorSub"].forEach(k => {
  const l = line(k);
  check(k + " says impostor(s) in both languages", /impostor\(s\)/.test(l[0]) && /임포스터\(들\)/.test(l[1]));
});
const before = ["imp.how1", "imp.how2", "imp.how3", "imp.tagline", "imp.botsCanImp", "game.impostor.desc", "home.tileImpostorSub"].concat((app.match(/ach\.imp_\w+\.howto/g) || []));
check("nothing read before a round says there is only ever one", before.length > 14 && before.every(k => { const l = line(k); return l[0] && !/the impostor(?!\(s\))|but one\b|one player/i.test(l[0]) && !/한 사람만|한 명만/.test(l[1]); }));
check("the words written in the pages are the same as the ones in the list", html.includes('data-i18n="imp.how1">' + line("imp.how1")[0] + "<") && html.includes('data-i18n="imp.tagline">' + line("imp.tagline")[0] + "<") && html.includes('data-i18n="imp.botsCanImp">' + line("imp.botsCanImp")[0] + "<") && home.includes('data-i18n="home.tileImpostorSub">' + line("home.tileImpostorSub")[0] + "<"));
check("each achievement's how-to reads the same in its two places", (app.match(/\{ id: "imp_\w+",[^\n]*?howto: "[^"]*"/g) || []).every(r => line("ach." + r.match(/imp_\w+/)[0] + ".howto")[0] === r.match(/howto: "([^"]*)"/)[1]));
const two = vm.runInNewContext("(" + rounds.match(/function impTwoHidden[^\n]*/)[0] + ")");
check("in a round the number is the one everybody can see", !two({}) && !two({ count: 1 }) && two({ count: 2 }) && two({ count: 2, out: { a: { role: "innocent" } } }) && !two({ count: 2, out: { a: { role: "impostor" } } }));
check("the vote's question and the night's line follow it", line("imp.voteH2")[0] === "Who are the two impostors?" && line("imp.nightWatchOne")[0] === "The impostor is choosing." && (html + read("impostor-cine.js")).split(/impTwoHidden\(imp\) \? "imp\.(?:voteH2" : "imp\.voteH"|nightWatch" : "imp\.nightWatchOne")/).length === 4);
console.log("check-v21780: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
