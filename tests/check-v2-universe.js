// check-v2-universe: 13 Universe's own page (universe.html, universe.js; the owner, 2 Jan 2027: "make a 13 Universe landing page with all things 13 Universe including
// the Garage. In the top left pill just name as “Universe”"). It counts nothing itself, so what it leans on must still be there, and its two lists must be the world's.
//   node tests/check-v2-universe.js      The page itself, pressed and measured: tests/universe.mjs
const fs = require("fs"), path = require("path"), root = process.env.TP_ROOT || path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"); let n = 0, bad = 0; const check = (t, ok) => { n++; if (!ok){ bad++; console.log("FAIL  " + t); } };
const U = read("universe.js"), H = read("universe.html"), C = read("universe.css"), S = read("square.html"), Q = read("square.js"), A = read("app-common.js"), M = read("music.js");
const obj = (s, re) => { const m = re.exec(s); return m ? new Function("return " + m[1])() : null; }, W = obj(U, /var W = (\{[\s\S]*?\n\});/);
check("every text in both languages, without a dash", Object.entries(W).every(([, v]) => v.length === 2 && v[0] && /[가-힣]/.test(v[1]) && !/[가-힣]/.test(v[0]) && !/[—–]/.test(v.join("")) && String((v[0].match(/\{\w\}/g) || []).sort()) === String((v[1].match(/\{\w\}/g) || []).sort())));
Object.keys(W).forEach(k => check("the text " + k + " is used", new RegExp('t\\((?:k\\b|yes \\?[^)]*"' + k + '"|"' + k + '")|bit\\("' + k + '"|: "' + k + '"').test(U)));
/* the same picture as the world opens with, asked for by the same line, and laid at the same place: going in changes nothing one sees */
const line = s => (/\(function\(\)\{ var d = [^\n]*TP_STILL = [^\n]*?\}\)\(\);/.exec(s) || [""])[0]; check("the picture behind is the one the world opens with", !!line(H) && line(H) === line(S));
const ver = /open-"[^;]*?(\?v=\d+)"/; check("and the one it changes to by day and by night", (ver.exec(U) || [])[1] === (/\.webp(\?v=\d+)";/.exec(line(S)) || [])[1]);
check("it lies as on the loading page", /\.un-back img\{[^}]*object-fit:cover; object-position:50% 50%/.test(C) && /\.sq-still\{ object-fit:cover; object-position:50% 50%/.test(read("square.css")));
/* places: what has a quest of its own every day, and who is open */
const quest = o => Object.keys(o || {}).sort().join(); check("a quest every day: the same places as on the world's map (DAILY in square.js)", quest(obj(U, /QUEST = (\{[^}]*\})/)) === quest(obj(Q, /DAILY = (\{[^}]*\})/)));
const places = Object.keys(obj(Q, /NAMED = (\{[^}]*\})/)), songs = [...M.slice(M.indexOf("var SONGS = ["), M.indexOf("].map(function(x){ return { id: \"ow-\"")).matchAll(/^\s*\["(\w+)"/gm)].map(m => m[1]), keeps = read("shells.js").match(/var KEEPS = \{[\s\S]*?\};/)[0];
check("every open place has its stamp here (" + songs.join(" ") + ")", songs.length > 5 && places.slice().sort().join() === songs.slice().sort().join()); places.forEach(p => check(p + " has its name and its picture", new RegExp("\\b" + p + ": \\[").test(keeps) && fs.existsSync(path.join(root, "assets/world/song-" + p + ".webp"))));
/* whoever hangs up a job has a face here */
const J = require(path.join(root, "jobs-core.js")), face = obj(U, /FACE = (\{[^}]*\})/); new Set(Object.values(J.JOBS).map(j => j.by)).forEach(by => check("the face of " + by, fs.existsSync(path.join(root, face[by] || "assets/merchants/" + by + ".webp"))));
/* what it leans on */
[["shells.js", /\bdoor: doorHTML\b/], ["shells.js", /\bknown: function|known:/], ["my-book.js", /listen: listen/], ["my-book.js", /html: html/], ["world-songs.js", /sings: sings/], ["world-songs.js", /LEAD: LEAD/], ["leave-seat.js", /far: function\(\)/], ["world-verse.js", /pages: pagesNow/]].forEach(([f, re]) => check(f + " still gives it " + re, re.test(read(f))));
check("nothing is kept or counted here", !/localStorage\.setItem|rrgPrefSet|\.set\(|TPShells\.(job|road|quest|week|wear)\(/.test(U));
/* the pill, the menu, the way back */
check('the pill at the top left says "Universe", 유니버스', /page === "universe" \? rrgT\("shell\.universe"\) : "Pages"/.test(A) && /"shell\.universe":\s*\{ en: "Universe", ko: "유니버스" \}/.test(A) && /body\.un-page \.tb-word\{ display:inline/.test(C));
check("the world lights the menu's row too", /key === "universe" && page === "square"/.test(A)); check("it has its name for the way back", /universe: "universe\.html"/.test(read("way-back.js")) && /universe: \["13 Universe", "13 유니버스"/.test(read("way-back.js"))); check("and belongs to the one app", /"universe"/.test(read("one-app.js")));
check("going in and out of the world is no detour: no way back on its name board", (U.match(/data-no-back/g) || []).length > 2);
console.log("check-v2-universe: " + (n - bad) + "/" + n); process.exit(bad ? 1 : 0);
