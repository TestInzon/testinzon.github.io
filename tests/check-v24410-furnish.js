// check-v24410: furnishings for the garage, looking round, and visits (the owner, 25 Dec 2026: "purchase items for the house",
// "a feature to look around the house, and see friend's houses by viewing their profiles"; "at least 10 items").
// Fails if: a thing is had without its price or stands without being owned; two things share one place; the shop and the 3D
// disagree about where a thing belongs; a shape, a picture, a name or a line is missing in either language; a file grows heavy;
// a page takes from somebody's profile more than it knows; a wave goes anywhere but on one's own profile, or more than once a day.
//   node tests/check-v24410-furnish.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 300))); } };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), kb = f => fs.existsSync(path.join(root, f)) ? fs.statSync(path.join(root, f)).size / 1000 : 0;
require(path.join(root, "shells.js")); const C = globalThis.TPShellsCore, T = C.THINGS, K = Object.keys(T), PLACES = [...new Set(K.map(k => T[k][0]))];
const h3 = read("house3d.js"), f3 = read("furnish3d.js"), ho = read("house.js"), app = read("app-common.js"), gv = read("garage-visit.js"), bell = read("bell.js"), html = read("house.html"), show = read("house-show3d.js");

// 1. The shop
check("at least ten things, in seven places", K.length >= 10 && PLACES.length === 7, [K.length, PLACES]);
check("every place has a choice, and in all but the corner something for 80 shells or less", PLACES.every(p => K.filter(k => T[k][0] === p).length >= 2 && (p === "corner" || K.some(k => T[k][0] === p && !C.keepOf(k) && T[k][1] <= 80))));
const SOLD = K.filter(k => !C.keepOf(k));      // a keepsake is given, never sold: tests/check-v2-keepsakes.js
check("each has its price, and only they have one", SOLD.every(k => C.price("h-" + k) === T[k][1] && T[k][1] >= 40) && ["h-throne", "h-", "h-cloud-red", "h-constructor", "h-toString"].every(x => C.price(x) === 0));
const h = C.buy({ purse: { earned: 100, spent: 0 } }, "h-cloud"); check("the price leaves the purse, once", C.balance(h) === 20 && !C.buy(h, "h-cloud") && !C.buy(h, "h-star"));
// 2. What stands
const own = { "h-cloud": 80, "h-star": 160 }; const at = (home, all) => C.homeOf(all ? home : { owned: own, home }, all);
check("what isn't owned doesn't stand there", JSON.stringify(at({ rug: "cloud", lamp: "star", seat: "beanbag" })) === JSON.stringify({ rug: "cloud", lamp: "star" }), at({ rug: "cloud", lamp: "star", seat: "beanbag" }));
check("a thing stands only in its own place", Object.keys(at({ seat: "cloud", rug: "star", door: "star" })).length === 0);
check("somebody else's garage takes only what this page knows", JSON.stringify(at({ rug: "wave", seat: "throne", wall: 7, lamp: null, table: { a: 1 }, cellar: "star", door: "constructor" }, true)) === '{"rug":"wave"}', at({ rug: "wave", seat: "throne", wall: 7, lamp: null, table: { a: 1 }, cellar: "star", door: "constructor" }, true));
// the lighthouse took another thing's place (the owner, 26 Dec 2026): whoever bought the old one has the new one, where it stood, and pays nothing
{ const was = { owned: { "h-lampstand": 160 }, home: { corner: "lampstand" }, purse: { earned: 500, spent: 160 } }, now = '{"corner":"lighthouse"}';
  check("who bought the old corner piece finds the new one in its place, at home and at a friend's", JSON.stringify(C.homeOf(was)) === now && JSON.stringify(C.homeOf({ corner: "lampstand" }, true)) === now && !T.lampstand && C.price("h-lampstand") === 0, C.homeOf(was));
  check("and can't pay for it a second time", !C.buy(was, "h-lighthouse") && !!C.buy({ purse: { earned: 500, spent: 0 } }, "h-lighthouse")); check("the old one is in no list of the shop", !/lampstand/.test(ho + f3)); }
// 3. The shapes
const list = (/export const THINGS = \{([\s\S]*?)\n?\};/.exec(f3) || [])[1] || "", there = {}; for (const m of list.matchAll(/(\w+): \{ at: '(\w+)'/g)) there[m[1]] = m[2];
check("the shop and the 3D agree on every thing and its place", K.length === Object.keys(there).length && K.every(k => there[k] === T[k][0]), K.filter(k => there[k] !== T[k][0]));
check("every place has its spot, its look and its side in the show", PLACES.every(p => new RegExp("\\b" + p + ": \\{ at: \\[").test(f3) && new RegExp("\\b" + p + ": \\{ cx:").test(h3) && new RegExp("side0 = \\{[^}]*\\b" + p + ":").test(show)));
const bad = SOLD.filter(k => !(kb(`furnish/${k}.thing`) > 1 && kb(`furnish/${k}.thing`) < 125 && kb(`furnish/${k}.thing.gz`) > .5 && kb(`furnish/${k}.thing.gz`) < 42 && kb(`furnish/${k}.webp`) > 1 && kb(`furnish/${k}.webp`) < 60 && kb(`assets/house/things/${k}.webp`) > 1 && kb(`assets/house/things/${k}.webp`) < 40));
check("a shape, its paint and a picture for each, none of them heavy", !bad.length, bad.map(k => [k, kb(`furnish/${k}.thing`), kb(`furnish/${k}.thing.gz`), kb(`furnish/${k}.webp`), kb(`assets/house/things/${k}.webp`)]));
check("whoever stands or sits on a thing is set on its real height, in the house and in the show", /high: \/rug\|seat\/\.test\(place\)/.test(f3) && /who\.update\(dt, now\); if \(legs && legs\.inside\) standing\(\); else (if \(!throne\(dt\)\) )?settle\(\)/.test(h3) && /s\.settle\(a\.digs\)/.test(show));
check("and the browser checks for holes and feet are in the full run", /tests\/holes\.mjs/.test(read("tests/run-all.sh")) && /tests\/feet\.mjs/.test(read("tests/run-all.sh")));
check("nothing in furnish/ that nobody sells", fs.readdirSync(path.join(root, "furnish")).every(f => K.includes(f.split(".")[0])));
check("the badges keep their shelf: the lamp hangs left of it", (() => { const m = /lamp: \{ at: \[([-\d.]+)/.exec(f3); return m && +m[1] <= -2.4; })());
// 4. The words
const words = (/var THING = \{([\s\S]*?)\n  \};/.exec(read("things.js")) || [])[1] || ""; let W = {}; try { W = Function("return {" + words + "}")(); } catch (e) {}
check("a name and a line of its own for each, in both languages", K.every(k => (W[k] || []).length === 4 && W[k].every(x => x && x.length > 1) && /[가-힣]/.test(W[k][1]) && /[가-힣]/.test(W[k][3]) && !/[가-힣]/.test(W[k][0] + W[k][2])), K.filter(k => (W[k] || []).length !== 4));
check("no line is said twice", new Set(K.map(k => W[k] && W[k][2])).size === K.length);
// 4b. Arranged by whoever lives there (v2.558.0, the owner, 26 Dec 2026: "allowing the users a way to adjust where the furnishings go")
{ const all = Object.fromEntries(K.map(k => ["h-" + k, 80])), say = s => C.sayRoom(C.parseRoom(s));
  check("a garage is kept in one short line, and read back the same", say("cloud beanbag.-271.30.43 australia.0.-160.220") === "cloud beanbag.-271.30.43 australia.0.-160.220" && C.sayRoom(K.slice(0, 12).map(k => [k, -999, -999, 359])).length < 330);
  check("anything else in it is left out", say("throne cloud cloud constructor star.1.2 star.1.2.3.4 <b> beanbag.1e3.0.0 bath.9999.0.0 wave.1.2.3") === "cloud wave.1.2.3" && [null, undefined, 7, {}, [], true].every(x => C.parseRoom(x).length === 0), say("throne cloud cloud constructor star.1.2 star.1.2.3.4 <b> beanbag.1e3.0.0 bath.9999.0.0 wave.1.2.3"));
  check("never more than fit into a garage", C.MOST === 12 && C.parseRoom(K.slice(0, 20).concat(K.slice(0, 20)).join(" ")).length === 12 && C.parseRoom(K.concat(K).join(" ")).length === 0);
  const h1 = { owned: all, home: { rug: "cloud", seat: "beanbag" } }; check("whoever arranged nothing keeps the garage they had, for every character", JSON.stringify(C.roomOf(h1, "koala")) === JSON.stringify(C.roomOf(h1, "magpie")) && C.roomOf(h1, "koala").every(e => e.length === 1) && C.roomOf(h1, "koala").map(e => e[0]).sort().join() === "beanbag,cloud", C.roomOf(h1, "koala"));
  const h2 = C.setRoom(JSON.parse(JSON.stringify(h1)), "koala", [["bath", 10, 20, 30]]); check("one character's garage changes nobody else's", C.sayRoom(C.roomOf(h2, "koala")) === "bath.10.20.30" && C.roomOf(h2, "magpie").length === 2);
  check("what isn't owned can't be written in", C.roomOf({ owned: { "h-cloud": 80 }, rooms: { koala: "cloud beanbag star" } }, "koala").map(e => e[0]).join() === "cloud"); check("an emptied garage stays empty", C.roomOf({ owned: all, home: { rug: "cloud" }, rooms: { koala: "" } }, "koala").length === 0);
  const a3 = read("arrange3d.js"), ar = read("arrange.js"); check("where something may stand is asked of the measured room, everywhere", /F\.put\(/.test(a3) && /M\.fits\(kind/.test(f3) && !/position\.set\(.*parseRoom/.test(ho)); check("the test in a real browser is in the full run", /tests\/arrange\.mjs/.test(read("tests/run-all.sh")));
  const say2 = /var W = \{([\s\S]*?)\n  \};/.exec(ar); let A = {}; try { A = Function("return {" + say2[1] + "}")(); } catch (e) {} check("every line of Arrange in both languages", Object.keys(A).length > 18 && Object.values(A).every(x => x.length === 2 && !/[가-힣]/.test(x[0]) && /[가-힣]/.test(x[1]))); }
// 5. Visits
check("My house loads the visit after itself, with one number", /<script src="house\.js\?v=([\d.]+)"><\/script>\s*<script src="garage-visit\.js\?v=\1"><\/script>/.test(html));
check("a visit draws nothing of your own", /if \(window\.TPVisit\) return;/.test(ho) && ho.indexOf("if (window.TPVisit) return;") < ho.indexOf('var tab = ""'));
check("it changes nothing of theirs", !/_db|\.ref\(|firebase/.test(gv) && !/TPShells\.(buy|wear)/.test(gv));
check("whose garage stays on the device and goes at sign-out", /tp_visit/.test(read("leave-seat.js")) && !/#visit[=/]/.test(app));
check("only friends", /if \(!RRG\.friends\[uid\]\) return;/.test(app) && /RRG\.friends\[fuid\] && info\.avatarId && !rrgFp\.blockAsk \?/.test(app));
const wave = app.slice(app.indexOf("RRG.wave = function"), app.indexOf("RRG.waves = function"));
check("a wave stands on the visitor's own profile, once a day", /"users\/" \+ RRG\.user\.uid \+ "\/profile\/waves"/.test(wave) && /wavedToday\(uid\)\) return Promise\.resolve\(true\)/.test(wave) && !/ref\("users\/" \+ uid/.test(wave));
check("the bell says so in both languages, and leads back", /wave: \{ en: "[^"]+", ko: "[^"]*[가-힣][^"]*" \}/.test(bell) && /data-visit=/.test(bell));
console.log((fail ? "FAILED " : "") + "check-v24410-furnish: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
