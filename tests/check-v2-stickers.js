// check-v2-stickers: what friends leave in each other's garages (the owner, 28 Dec 2026: "Stickers when looked into show who they received it from and
// when. Friends only. They can be removed from wall and trashed or removed and stashed away or even just kept there").
// Fails if: something can be written there instead of chosen; a gift stands anywhere but on the giver's own profile, or its name comes from anybody but the
// friend list; a visitor's page hears from whom; one comes twice, or again after it was binned; a full wall loses one; a blocked friend's still hangs; a
// verse isn't in all three Bibles or doesn't fit its card; a picture, a word or a place in one of the ten garages is missing; the counts friends see are
// written over the wall; the one switch no longer reaches everything.
//   node tests/check-v2-stickers.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 300))); } };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), H = 3600000, D = 24 * H, now = Date.UTC(2026, 11, 28, 2);
require(path.join(root, "stickers.js")); const C = globalThis.TPStickersCore, st = read("stickers.js"), s3 = read("stickers3d.js"), gi = read("sticker-give.js"), ho = read("house.js"), app = read("app-common.js"), bell = read("bell.js"), gv = read("garage-visit.js"), or = read("origin.html");

// 1. Chosen, never typed
check("only what we drew and chose", C.knows("koala-hello") && C.knows("v-21-4") && !["v-2-5", "v-14-10", "koala-hate", "eagle-hello", "", null, "<b>-hello", "v-21-4-x", "constructor-hello"].some(C.knows));
check("no box to type in, on either side", !/<input|<textarea|contenteditable/i.test(gi + st + (/function stickersHTML[\s\S]*?\n  function shopHTML/.exec(ho) || [""])[0]));
check("never one of the first five", !/eagle|chick\b|lion|sheep|tiger/i.test(C.WHO.join()) && C.WHO.length === 10);
// 2. Coming in
const F = { a: { name: "Joy", known: true, gifts: { k1: { k: "koala-hello", t: now - H }, k2: { k: "v-21-4", t: now - 2 * H } } }, b: { name: "Ben", known: true, gifts: { x: { k: "turtle-play", t: now - 3 * H }, bad: { k: "typed words", t: now }, late: { k: "koala-play", t: now + 9 * D }, "no/key": { k: "koala-play", t: now } } } };
let L = C.arriving({}, F, {}, now); check("oldest first, with the friend's own name and what we know only", L.map(e => e.id + e.n + e.s).join() === "b_xBenup,a_k2Joyup,a_k1Joyup", L);
const S = {}; L.forEach(e => { S[e.id] = { f: e.f, n: e.n, t: e.t, k: e.k, s: e.s }; }); check("nothing comes twice", C.arriving(S, F, {}, now).length === 0);
S.a_k1 = { f: "a", t: S.a_k1.t, s: "no" }; check("binned: it doesn't come again", C.arriving(S, F, {}, now).length === 0 && C.list(S, "up").length === 2 && C.done(S, F).length === 0);
check("its short note goes once the giver's side is tidy, never before that is known", C.done(S, { a: { known: true, gifts: null } }).join() === "a_k1" && !C.done(S, { a: { known: false } }).length && !C.done(S, {}).length);
check("a blocked friend: nothing of theirs shows or comes, and it is all there again afterwards", !C.arriving({}, F, { a: 1 }, now).some(e => e.f === "a") && C.list(S, "up", { a: 1 }).length === 1 && C.list(S, "up", {}).length === 2);
const many = {}; for (let i = 0; i < 20; i++) many["m" + i] = { k: "koala-hello", t: now - i * H }; L = C.arriving({}, { a: { name: "Joy", gifts: many } }, {}, now); check("a full wall: the rest wait in the stash, none is lost", L.filter(e => e.s === "up").length === C.MOST && L.length === 20 && L.slice(C.MOST).every(e => e.s === "in"));
const full = {}; for (let i = 0; i < C.KEEP; i++) full["z_" + i] = { f: "z", n: "Z", t: i + 1, k: "koala-hello", s: "in" }; L = C.arriving(full, F, {}, now); check("hundreds in the stash: new ones wait at the giver's, none is thrown away", L.length === 0 && L.over === 3, [L.length, L.over]);
// 3. Giving
const day = t => { const d = new Date(now); d.setHours(12); return d.getTime() + t; }, noon = day(0); check("one a day for each friend", C.may({ x: { t: noon - H } }, 0, noon) === "today" && C.may({ x: { t: noon - D } }, 0, noon) === "" && C.may(null, 0, noon) === "");
const wait = {}; for (let i = 1; i <= C.WAIT; i++) wait["w" + i] = { t: noon - i * D }; check("not more than " + C.WAIT + " until they have looked", C.may(wait, 0, noon) === "waiting" && C.may(wait, noon - H, noon) === "");
check("mine are cleared only once collected, and not on the day itself", C.old(wait, 0, noon).length === 0 && C.old({ n: { t: noon - H } }, noon, noon).length === 0 && C.old(wait, noon, noon).length === C.WAIT - 1, C.old(wait, noon, noon));
check("a gift stands on the giver's own profile, with the server's clock", /db\("profile\/gifts"\)\.update\(up\)/.test(st) && /t: firebase\.database\.ServerValue\.TIMESTAMP/.test(st) && /function db\(p\)\{ return RRG\._db\.ref\("users\/" \+ uid \+/.test(st) && (st.match(/_db\.ref\(/g) || []).length === 1);
check("each is collected in a transaction", /stickers\/" \+ e\.id\)\.transaction\(function\(cur\)\{ return cur === null \? rec : undefined; \}/.test(st));
// 4. What a visitor hears
const up = C.list({ joyuid_k1: { f: "joyuid", n: "Joy", t: now, k: "koala-hello", s: "up", at: { koala: "-10.200.-290.0" } }, benuid_k9: { f: "benuid", n: "Ben", t: now - H, k: "v-21-4", s: "up" } }, "up"), told = C.tell(up, "koala");
check("the wall is told without a name or an account", !/Joy|Ben|joyuid|benuid/.test(told) && !/["'<>`\\]/.test(told), told);
L = C.hear(told, "koala", "benuid", {}); check("and heard whole; only their own is known again", L.length === 2 && L[0].mine && !L[1].mine && L[1].at === "-10.200.-290.0" && L[0].k === "v-21-4", L);
check("in another character's garage it finds its own places", C.hear(told, "turtle", "x", {}).every(e => e.at === ""));
check("what I left just now is there for me at once, and not twice", C.hear(told, "koala", "me", { q: { k: "koala-play", t: now } }).length === 3 && C.hear(told, "koala", "benuid", { k9: { k: "v-21-4", t: now - H } }).length === 2);
check("nonsense in an account shows nothing", [null, "", "koala", "koala|", "|||", "koala|a,b,nope,5,", "koala|a,b,koala-hello,x,", 7].every(x => C.hear(x, "koala", "me", {}).length === 0) && C.hear("koala|a,b,koala-hello,5,javascript:1", "koala", "me", {})[0].at === "");
check("the counts friends see never wipe the wall", !/trackers"\)\.set\(/.test(app + or) && (app.match(/\/trackers"\)\.update\(trackersFromStats/g) || []).length === 4 && /t\.wall = value\.wall/.test(app));
// 5. The verses, word for word from the site's own Bibles
global.window = global; ["niv1984", "niv2011", "korean"].forEach(v => { eval(read("translations-" + v + ".js")); const P = window.__TRANS_PARTS[v]; C.VERSES.forEach(r => { const [c, n] = r.split(":").map(Number), ch = P.find(x => x.chapter === c), q = ch && ch.verses.find(e => parseInt(e[0], 10) === n); check(r + " is in " + v + " and fits its card", q && q[1].length > 20 && q[1].length < 270, q && q[1].length); }); }); delete global.window;
check("twenty-four of them, each once", C.VERSES.length === 24 && new Set(C.VERSES).size === 24);
// 6. Pictures, places, words
C.WHO.forEach(w => C.MOODS.forEach(m => { const f = path.join(root, "assets/stickers", w + "-" + m + ".webp"); check(w + "-" + m + " is there and light", fs.existsSync(f) && fs.statSync(f).size < 60000); })); C.MOODS.forEach(m => ["en", "ko"].forEach(l => check("the words " + m + " " + l, fs.existsSync(path.join(root, "assets/stickers", "w-" + m + "-" + l + ".webp")))));
C.WHO.forEach(w => { const p = (new RegExp("\\n  " + w + ": '([^']+)'").exec(s3) || [])[1]; check(w + "'s garage has a place for a whole wall", p && p.split(" ").length > C.MOST && p.split(" ").every(x => /^-?\d+\.\d+\.-?\d+\.\d+$/.test(x)), p && p.split(" ").length); });
for (const [f, s] of [["house.js", ho], ["sticker-give.js", gi]]) for (const m of s.matchAll(/\b(\w+): \["((?:[^"\\]|\\.)*)", "((?:[^"\\]|\\.)*)"\]/g)) if (f !== "house.js" || /^st[A-Z]|^stickers$|^undo$/.test(m[1])){ check(f + " " + m[1] + ": both languages, the same names in them", m[2] && /[가-힣]/.test(m[3]) && (m[2].match(/\{\w+\}/g) || []).sort().join() === (m[3].match(/\{\w+\}/g) || []).sort().join(), m[0]); }
// 7. The one switch, the bell, the pages
check("one switch at the top of bell.js, and all of it asks it", /root\.TPStickersOn = true;/.test(bell) && /if \(root\.TPStickersOn === false\) return;/.test(st) && /if \(!window\.TPStickers\) return;/.test(gi) && /window\.TPStickers \|\| null/.test(ho) && /x\.gifts && root\.TPStickersOn \?/.test(bell) && /if \(window\.TPStickers\) s\.stuck/.test(read("garage-room.js")) && /window\.TPStickerGive \?/.test(gv));
check("the bell hears of it on every page, Origin too", /gifts: function\(\)/.test(bell) && /gifts: function\(\)/.test(or) && /stick: 1/.test(bell));
for (const f of ["house.html", "home.html"]){ const h = read(f); check(f + ": loads them, the drawing under this release's number", /<script src="stickers\.js\?v=/.test(h) && /"\.\/stickers3d\.js": "\.\/stickers3d\.js\?v=/.test(h)); }
// v2.701.0: on Test the part was missing for half an hour: a merge had put stickers.js behind the scripts that ask for it as they load
for (const [f, first, then] of [["house.html", "stickers.js", ["house-show.js", "house.js", "garage-visit.js", "sticker-give.js"]], ["house.html", "sticker-give.js", ["garage-visit.js"]], ["house.html", "bell.js", ["stickers.js"]], ["home.html", "stickers.js", ["home-room.js"]], ["home.html", "bell.js", ["stickers.js"]]]){ const h = read(f), at = n => h.indexOf('<script src="' + n + "?v="); check(f + ": " + first + " stands before what asks for it", at(first) > 0 && then.every(n => at(n) > at(first)), then.map(at).concat(at(first))); }
// v2.708.0: a place that the owner's furniture hides is taken last; a friend's verse is set out as my own ones are; what comes while others are being noted is noted too
check("new ones go where nothing is before them, seen from where one stands", /const LEVELS = \[g => free\(g, \[\], 1\) && seen\(g, EYES\)/.test(read("stickers3d.js")) && /for \(const ok of LEVELS\) if \(g = L\.find\(ok\)\) break;/.test(read("stickers3d.js")));
check("who left a verse and when doesn't run on from its words", /p: K\.when\(e\.t, true\), v: K\.isVerse/.test(read("sticker-give.js")) && /sees && sees\.v \|\| ""/.test(read("garage-visit.js")));
check("noting starts again for those that came meanwhile", /note\.on = ""; if \(ok\) note\(\);/.test(read("stickers.js")));
check("My house has them in a part of their own, with a way back from the bin", /\["stickers"\]/.test(ho) && /data-hs="st-undo"/.test(ho) && /"house\.html#stickers"/.test(bell));
console.log(`check-v2-stickers: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
