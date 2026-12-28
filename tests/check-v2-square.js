// tests/check-v2-square.js — the village (square.html): one switch, every word in both languages, nobody writes a word of their own to a stranger,
// what goes over the wire is what the rules allow (13pages/friends-together/RULES.md), and the 3D parts ask only for files that exist.
//   node tests/check-v2-square.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"); let n = 0, bad = 0;
const check = (t, ok, x) => { n++; if (!ok){ bad++; console.log("FAIL  " + t + (x ? " — " + x : "")); } };
const page = read("square.html"), js = read("square.js"), net = read("square-net.js"), seat = read("leave-seat.js");
check("one switch puts the village away", /window\.TP_SQUARE = (true|false);/.test(seat) && /ON: root\.TP_SQUARE !== false/.test(js));
check("who can meet is chosen in one place", (js.match(/WHO: "(everyone|friends)"/g) || []).length === 1);
const words = js.match(/\["(?:[^"\\]|\\.)*", ?"(?:[^"\\]|\\.)*"\]/g) || [], KO = /[가-힣]/, HOLD = /\{\w+\}/g; check("its words are found", words.length > 40, words.length);
words.forEach(w => { const [a, b] = JSON.parse(w.replace(/", ?"/, '","')); if (!/[A-Za-z]/.test(a)) return; check("both languages: " + a.slice(0, 40), !KO.test(a) && KO.test(b), b); check("the same places to fill in: " + a.slice(0, 40), String((a.match(HOLD) || []).sort()) === String((b.match(HOLD) || []).sort())); check("no dash in what people read: " + a.slice(0, 40), !/[–—]/.test(a + b)); });
check("nobody can type in the village", !/<input|<textarea|contenteditable/i.test(page + js));
check("a line goes over the wire as its number only", /act\("say", RRG\.serverNow\(\), i\)/.test(js) && /var s = SAYS\[\+x\]/.test(js));
global.TPWay = {}; global.window = undefined; const m = {}; new Function("module", "globalThis", net)(m, { TPWay: {} });
check("a hundred seats", m.exports.SEATS === 100); const acts = /ACTS = (\/.*?\/), FACE/.exec(net)[1]; check("only the actions the rules know", acts === "/^(wave|dance|five|ask|say|cheer|doze|up)$/", acts);
check("ten characters, none of the first five", /FACE = \/\^\(dolphin\|wombat\|turtle\|cockatoo\|koala\|platypus\|kookaburra\|magpie\|kangaroo\|wallaby\)\$\//.test(net));
check("no account id reaches the page's people", !/uid/.test(net.slice(net.indexOf("function clean("), net.indexOf("function act("))));
for (const f of ["square3d.js", "square-walk.js", "planet3d.js", "planet-land.js", "ground-near.js", "water-sun.js"]) for (const [, i] of read(f).matchAll(/from '\.\/([^'?]+)/g)) check(f + " finds " + i, fs.existsSync(path.join(root, i)));
for (const f of ["square", "square-park", "square-far"]) for (const e of [".w3d", ".w3d.gz"]) check("places3d/" + f + e, fs.existsSync(path.join(root, "places3d", f + e)));
const map = JSON.parse(/<script type="importmap">(.*?)<\/script>/s.exec(page)[1]).imports; for (const f of ["square3d.js", "square-walk.js", "planet3d.js", "planet-land.js", "ground-near.js", "water-sun.js"]) for (const [, i, q] of read(f).matchAll(/from '(\.\/[^'?]+)(\?v=[^']+)?'/g)) check(f + ": " + i + " has its version, in the import or on the page", !!q || !!map[i], i);
check("Low and Ultra low get no blades and no glare", /eased\(\) < 4/.test(read("square-walk.js")));
console.log("check-v2-square: " + (n - bad) + "/" + n); process.exit(bad ? 1 : 0);
