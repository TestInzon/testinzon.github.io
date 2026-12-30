// tests/check-v2-handbook.js (the owner, 26 December 2026: "a handbook somewhere in the game that is constantly updated
// depending on the changes?") The handbook and the tips say what the games do. Fails when a number in a game changed and
// the handbook's didn't, when the code of a rule changed and nobody has read its part since, when a number is typed into a
// text, when English and Korean differ in what they count, when a text names a button that is called something else now,
// or when a page lost its way in.   node tests/check-v2-handbook.js
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"), has = f => fs.existsSync(path.join(root, f));
let bad = 0, n = 0; const check = (name, ok, x) => { n++; if (!ok) bad++; console.log((ok ? "PASS  " : "FAIL  ") + name + (ok || x === undefined ? "" : "\n      " + (typeof x === "string" ? x : JSON.stringify(x)))); };
const tool = require("../tools/handbook.js");

// 1. numbers
let text = ""; try { text = tool.text(); } catch (e){ check("every number of the handbook is still in the games", false, e.message); }
if (text) check("the handbook's numbers are the games' numbers", text === read("handbook-numbers.js"), "a number in a game changed: run  node tools/handbook.js  and read what the handbook and the tips say with it");
// 2. rules
const seen = JSON.parse(read("tests/handbook-read.json")); let now = {}; try { now = tool.rules(); } catch (e){ check("the code of every rule is found", false, e.message); }
for (const part of Object.keys(now)){
  const off = Object.keys(now[part]).filter(k => (seen[part] || {})[k] !== now[part][k]).concat(Object.keys(seen[part] || {}).filter(k => !now[part][k]));
  check("the rules behind the part \"" + part + "\" are as they were when it was last read", !off.length, "changed: " + off.join(", ") + "\n      Is what handbook-book.js says about it still true, in English and Korean? Put it right in the same commit, then:  node tools/handbook.js read " + part);
}
// 3. texts
const win = {}; new Function("window", read("handbook-numbers.js"))(win); new Function("window", read("handbook-book.js"))(win);
const fake = { document: { documentElement: { getAttribute: () => "en" } } }; new Function("window", "document", read("tips.js"))(fake, fake.document);
const pairs = []; (function walk(v, at){ if (Array.isArray(v) && v.length === 2 && v.every(x => typeof x === "string")) pairs.push([at, v]); else if (v && typeof v === "object") Object.keys(v).forEach(k => k !== "icon" && walk(v[k], at + "." + k)); })(win.TPBook.PARTS.map(p => Object.assign({}, p)), "part");
Object.keys(fake.TPTips.words).forEach(k => pairs.push(["tip." + k, fake.TPTips.words[k]]));
new Function("window", read("handbook-try.js"))(win); const TRY = win.TPTry; Object.keys(TRY.words).forEach(k => pairs.push(["try." + k, TRY.words[k]]));   // the examples to play
check("there are texts to look at", pairs.length > 150, pairs.length);
const slots = s => (s.match(/\{[\w.]+\}/g) || []).sort().join(), plain = s => s.replace(/\{[\w.]+\}/g, "").replace(/13 Pages|\b(0|100)%|3D|\b[1-5](st|nd|rd|th|등)/g, "");
check("no number is typed into a text: it comes from the game, as {st.word} does", !pairs.some(([, v]) => v.some(s => /\d/.test(plain(s).replace(/13 (Overworld|오버월드)/g, "")))), pairs.filter(([, v]) => v.some(s => /\d/.test(plain(s).replace(/13 (Overworld|오버월드)/g, "")))).map(x => x[1]));
check("English and Korean count the same things", pairs.every(([, v]) => slots(v[0]) === slots(v[1])), pairs.filter(([, v]) => slots(v[0]) !== slots(v[1])).map(x => x[1]));
check("every number a text asks for is there", pairs.every(([at, v]) => /^try/.test(at) || (v[0].match(/\{([\w.]+)\}/g) || []).every(s => s.slice(1, -1) in win.TPNumbers)), pairs.filter(([, v]) => (v[0].match(/\{([\w.]+)\}/g) || []).some(s => !(s.slice(1, -1) in win.TPNumbers))));
const same = /^(Origin|Sealed|\+?\{[\w.]+\})$/;
check("everything is there in Korean", pairs.every(([, v]) => same.test(v[1]) || /[가-힣]/.test(v[1]) && !/[가-힣]/.test(v[0])), pairs.filter(([, v]) => !same.test(v[1]) && !/[가-힣]/.test(v[1])));
check("no long dash, short lines", !pairs.some(([, v]) => /[—–]/.test(v.join()) || v[0].length > 210), pairs.filter(([, v]) => /[—–]/.test(v.join()) || v[0].length > 210));
// 4. what a button is called, it is called here
const site = read("app-common.js"), all = [0, 1].map(i => pairs.map(p => p[1][i]).join("\n")), label = k => { const m = new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{\\s*en: "([^"]*)", ko: "([^"]*)"').exec(site); return m && [m[1], m[2]]; };
for (const k of ["nav.showdown", "nav.stamp", "nav.impostor", "nav.origin", "nav.where", "nav.house", "sd.modeMulti", "sd.createMatch", "imp.createRoom", "sd.previewPassage", "sd.gradeMe", "st.kindTimed", "st.kindWhole", "st.skipBtn", "imp.cineMode", "org.sealedBtn", "org.randomiseBtn", "org.wordCount", "sd.lv.easy", "sd.lv.medium", "sd.lv.hard", "ach.title", "nav.settings"]){
  const l = label(k); check(k + " is called the same here as on its button", !!l && l.every((s, i) => all[i].includes(s)), l || "no such word any more"); }
// 5. pictures, signs, parts
const ids = win.TPBook.PARTS.map(p => p.id), icons = read("icons.css");
check("each part once", new Set(ids).size === ids.length); check("every part's sign is drawn", [...JSON.stringify(win.TPBook.PARTS).matchAll(/"icon":"([\w-]+)"/g)].every(m => icons.includes(".tp-ic-" + m[1])));
win.TPShells = { waysHTML: () => "" }; global.window = win; const html = ids.map(i => win.TPBook.html(i, false) + win.TPBook.html(i, true)).join("");
const lost = [...new Set([...html.matchAll(/src="([^"?]+)/g)].map(m => m[1]))].filter(f => !has(f)); check("every picture is there", !lost.length, lost); check("nothing is left unfilled", !/\{[\w.]+\}|undefined/.test(html), (/.{30}(\{[\w.]+\}|undefined).{10}/.exec(html) || [])[0]);
const signs = [...new Set([...html.matchAll(/tp-ic-([\w-]+)/g)].map(m => m[1]))].filter(i => !new RegExp("\\.tp-ic-" + i + "[ ,{:]").test(icons)); check("every sign in a text is drawn", !signs.length, signs);
// 5b. the examples to play: the Bible's own words, the games' own rules and words, and nothing written anywhere
const bible = [["translations-niv2011.js", "niv2011"], ["translations-korean.js", "korean"]].map(([f, k]) => { const w = {}; new Function("window", read(f))(w); return (c, v) => w.__TRANS_PARTS[k].find(x => x.chapter === c).verses.find(x => x[0] === v)[1]; });
for (const [name, x, c, v] of [["Stamp's", TRY.VERSE, 3, 11], ["Origin's", TRY.COVERS, 1, 8]]) check(name + " example is the whole verse, as the site has it", x.text.every((s, i) => s.replace(/[\[\]]/g, "") === bible[i](c, v)) && x.ref.every(s => s.endsWith(c + ":" + v)), x.text.map((s, i) => [s, bible[i](c, v)]));
for (const [k, key] of [["notNext", "st.notNext"], ["rest", "st.notNextRest"], ["sealed", "st.sealed"], ["run", "sd.liveStreak"]]){ const l = label(key); check("the example says " + key + " as the game does", !!l && l.every((s, i) => s === TRY.words[k][i]), [l, TRY.words[k]]); }
const stamp = read("stamp.html"), rests = new Function("return " + /const ST_PAUSE = (\[[^\]]*\])/.exec(stamp)[1])(), N = win.TPNumbers;
check("a wrong tap in the example rests as long as in the game", [1, 2, 3, 4, 5, 9].every(n => TRY.restMs(n) === rests[Math.min(n, rests.length) - 1]), rests); check("and a right one pays what the game pays", [1, N["st.row1"] - 1, N["st.row1"], N["st.row2"] - 1, N["st.row2"], 99].every(n => TRY.pay(n) === N["st.word"] + (n >= N["st.row2"] ? N["st.row2x"] : n >= N["st.row1"] ? N["st.row1x"] : 0)));
check("the examples write nothing, pay nothing and know no room", !/localStorage|sessionStorage|firebase|RRG|TPShells|mpState|rrgPref|_db\b/i.test(read("handbook-try.js").replace(/\/\*[\s\S]*?\*\//g, "")));
{ const org = read("origin.html"), css = read("handbook.css"), look = (a, i) => [...org.matchAll(new RegExp("--" + a + ":\\s*(#[0-9A-F]{6})", "gi"))].map(m => m[1].toUpperCase())[i];
  check("the covers have Origin's colours, light and dark", [["hidden-bg", "hid"], ["revealed-bg", "see"], ["revealed-border", "edge"], ["jesus-red", "red"]].every(([a, b]) => { const mine = [...css.matchAll(new RegExp("--" + b + ":(#[0-9A-Fa-f]{6})", "g"))].map(m => m[1].toUpperCase()); return mine[0] === look(a, 0) && mine[1] === look(a, 1); }));
  check("a second press covers a word again in Origin, and it still sounds as here", /else\{sp\.classList\.remove\('revealed'\)/.test(org) && /TPSfx\.play\(verseDone \? "seal" : "flick"\)/.test(org)); check("Origin prints that verse in red", (org.match(/"1:8":\[\[0,\d+\]\]/g) || []).length >= 2); }
// 5c. shells, by activity: each names what its page really asks to be paid
const shells = read("shells.js"), js = s => new Function("return " + s)(), PAYS = js(/var PAYS = (\{[^}]*\})/.exec(shells)[1]), EVERY = js(/EVERY = (\[[^\]]*\]);/.exec(shells)[1]);
const asks = f => new Set([...read(f).matchAll(/TPShells\.(round|verses|chapter|review|fish|tip|job)\(/g)].map(m => m[1])), LINES = { round: ["h1", "h7"], verses: ["h3"], chapter: ["h6"], review: ["h2"], fish: ["hFish", "hBottle"], tip: ["hSteer"], job: ["hJob"] };
const PAGES = { stamp: ["stamp.html"], fv: ["fast-victorious.html"], impostor: ["impostor.html"], origin: ["origin.html"], where: ["where.js", "where-together.js"], review: ["review.js"], village: ["verse-quest.js", "waterside.js", "jobs.js"] };
check("the activities are the ones there are", Object.keys(PAYS).join() === Object.keys(PAGES).join(), Object.keys(PAYS));
for (const a of Object.keys(PAGES)){
  const got = new Set(PAGES[a].flatMap(f => [...asks(f)])); if (a === "fv" && /guestVerseAdd\(.*allHidden|RRG\.recordGame\(/.test(read("fast-victorious.html")) && asks("app-common.js").has("verses")) got.add("verses");   // its verses are paid in app-common.js
  const want = [...got].flatMap(k => LINES[k]).concat(got.has("round") ? [a === "impostor" ? "h4b" : "h4"] : []).sort().join(); check("shells: " + a + " names what it pays and nothing else", want === PAYS[a].slice().sort().join(), [want, PAYS[a]]); }
check("Impostor's round has no verses, so its line about playing alone names none", !/TPShells\.round\(\{ key: "imp\|[^\n]*verses:/.test(read("impostor.html")) && !/verse|구절/.test(/h4b: [^\n]*/.exec(shells)[0])); check("what every day and every achievement pays stays in sight", EVERY.join() === "h8,h5,hWarm" /* and being energised, which counts for everything (30 Dec 2026) */);
check("the handbook and My house show the same selector and lines", /TPShells\.waysHTML\(/.test(read("handbook-book.js")) && /waysHTML\("sh-how"/.test(shells) && /howHTML\(\)/.test(read("house.js")));
for (const [k, key] of [["in_stamp", "nav.stamp"], ["in_fv", "nav.showdown"], ["in_impostor", "nav.impostor"], ["in_origin", "nav.origin"], ["in_where", "nav.where"]]){ const m = new RegExp(k + ': \\{ en: "([^"]*)", ko: "([^"]*)"').exec(shells); check("shells call " + key + " by its name", !!m && label(key).join() === m.slice(1).join(), m && m.slice(1)); }
{ const at = shells.indexOf("var S = {"), keys = [...shells.slice(at, shells.indexOf("\n  };", at)).matchAll(/(?:^\s+|\}, )(\w+): \{ en:/gm)].map(m => m[1]), twice = keys.filter((k, i) => keys.indexOf(k) !== i); check("no text of the shells is there twice", keys.length > 60 && !twice.length, twice); }
// 5d. Impostor's two sides
const imp1 = win.TPBook.part("impostor").blocks[0].sides; check("Impostor opens with a side for whoever knows the word and one for the impostor", !!imp1 && imp1.map(x => x.id).join() === "civilian,impostor");
{ const say = i => JSON.stringify(imp1[i]); check("both sides read that they win together, and the last guess stands with the impostor", /win together/.test(say(0)) && /win together/.test(say(1)) && say(1).includes("imp.guess") && !say(0).includes("{imp."));
  const k = win.TPBook.html("impostor", false); check("it opens on the same side for everybody", /data-hb-side="civilian" aria-pressed="true" class="active"/.test(k) && /data-hb-of="impostor" hidden/.test(k) && !/myReveal|impState/.test(read("handbook-book.js"))); check("and the handbook asks nobody who they are", !/myReveal|isImp|impostorId/.test(read("handbook.js"))); }
// 6. the ways in
const pages = fs.readdirSync(root).filter(f => f.endsWith(".html") && /character\.js\?v=/.test(read(f)));
check("every page with the pill has it", pages.length >= 12 && pages.every(f => /handbook\.js\?v=/.test(read(f)) && /handbook\.css\?v=/.test(read(f))), pages);
check("a page fetches what the handbook says only when it is opened", !pages.some(f => /handbook-book\.js/.test(read(f))));
const opens = f => [...read(f).matchAll(/data-handbook="(\w*)"/g)].map(m => m[1]);
check("the menu opens it, on Origin too", /class="sb-item" data-handbook=""/.test(site) && /class="sb-item" data-handbook=""/.test(read("origin.html"))); check("Settings opens it", opens("settings.html").length === 1);
for (const [f, id] of [["stamp.html", "stamp"], ["fast-victorious.html", "fv"], ["impostor.html", "impostor"]]){
  const s = read(f), lobby = s.slice(s.indexOf('class="lv3-title"'), s.indexOf('class="lv3-title"') + 700);
  check(f + ": its first page and its lobby open its own part", opens(f).length === 2 && opens(f).every(x => x === id) && lobby.includes("hb-ask")); check(f + ": has its tip", /tips\.js\?v=/.test(s) && /tips\.css\?v=/.test(s) && /handbook-numbers\.js\?v=/.test(s)); }
// 7. the tip
check("the points stand in the opening's tip and the handbook, not in Stamp's settings", !/pointsNote/.test(read("stamp.html") + site)); check("the tip counts Stamp's points", /st\.word.*st\.verse.*st\.row1/.test(fake.TPTips.words.stamp[0]));
const imp = read("impostor-cine.js"), call = (/TPTips\.show\("impostor", (\{[^}]*\})/.exec(imp) || [])[1]; check("Impostor's tip is the same for everybody: it knows how many impostors there are and which round it is, nothing else", call === '{ two: imp.count > 1, again: turn.length }', call); check("and never asks for a role", !/myReveal|playerId|impostorId/.test(read("tips.js")));
for (const f of ["stamp-cine.js", "fv-cine.js", "impostor-cine.js"]) check(f + ": the tip comes with the opening and goes with it", /TPTips\.show\(/.test(read(f)) && /TPTips\.over\(\)/.test(read(f)));
check("a phone's back closes the handbook", /\["#handbookSheet", "\.hb-x"\]/.test(read("soft.js")));
console.log(`handbook: ${n - bad} of ${n} checks passed`); process.exit(bad ? 1 : 0);
