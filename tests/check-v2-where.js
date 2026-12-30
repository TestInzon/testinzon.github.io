// tests/check-v2-where.js · "What's that verse again?" (where.js, where-places.js; the owner, 27 December 2026).
// Fails when: a place somebody found is counted twice, lost on the way to the account or taken back by another device; a round
// brings the same words twice; an identical verse isn't right wherever it stands; a hint gives the answer away; the headings are
// no longer Origin's; English and Korean differ; or the page has lost one of its ways in.   node tests/check-v2-where.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let bad = 0, n = 0; const check = (name, ok, x) => { n++; if (!ok){ bad++; console.log("FAIL  " + name + (x === undefined ? "" : "\n      " + JSON.stringify(x))); } };
const P = require("../where-places.js"), W = require("../where.js"), D = 20450;

// 1. one verse's record
const go = (was, ...a) => a.reduce((r, [ok, d]) => P.apply(r, ok, d), was), f = (s) => P.read(s);
check("found: one, three, seven, fourteen, thirty days", [1, 3, 7, 14, 30].reduce((o, g) => { const r = go(o.r, [true, o.d]); return { r, d: f(r).d, ok: o.ok && f(r).d === o.d + g }; }, { r: undefined, d: D, ok: true }).ok);
check("missed: tomorrow, and from the beginning", (r => f(r).b === 0 && f(r).d === D + 11 && f(r).n)(go(undefined, [true, D], [true, D + 1], [true, D + 4], [false, D + 10])));
check("the first answer of a day stands", go(undefined, [false, D], [true, D]) === go(undefined, [false, D]) && go(undefined, [true, D], [false, D]) === go(undefined, [true, D]));
check("found before its day changes nothing, a miss does", (r => go(r, [true, D + 2]) === r && f(go(r, [false, D + 2])).n)(go(undefined, [true, D], [true, D + 1])));
check("the easy way knows half of the place: back after three days at the most, and never set back by it", (r => f(r).d === D + 7 && f(P.apply(r, true, D + 7, true)).d === D + 10)([0, 1, 4].reduce((r, d) => P.apply(r, true, D + d, true), undefined)) && f(P.apply("4.20450.0.20430", true, D, true)).b === 4);
check("late never fades it", f(go(undefined, [true, D], [true, D + 90])).b === 2);
check("what isn't a record is none", ["", "x", "9.1.0.1", "1.2.3", null, 7, {}].every(x => P.read(x) === null) && f(P.apply("junk", true, D)).b === 1);
check("due: the oldest first, nothing else", P.due({ "1:1": "1.20449.0.20448", "5:9": "0.20440.1.20439", "2:2": "1.20451.0.20450", bad: "1.1.0.1", "3:3": 7 }, D).join() === "5:9,1:1");

// 1b. the three achievements: known for good, on two days, and ten different ones in a row the hard way
{ const T = P.VERSES, ch = c => Array.from({ length: T[c - 1] }, (_, i) => c + ":" + (i + 1)), all = T.map((_, i) => (i + 1) + ":1"), has = (s, id) => P.earns(s).includes(id);
  // a day of answers onto a store, as where-places.js lays them (a: 1 found, 3 found the hard way, false missed the hard way)
  const day = (s, d, l) => l.forEach(([k, a]) => { const was = s[k]; s[k] = P.apply(was, !!a, d, a === 2 || a === 4); if (s[k] !== was && (a === false || a >= 3)) s.hard = P.hard(s.hard, k, !!a); }) || s, on = (l, a) => l.map(k => [k, a]);
  check("404 verses in 22 chapters", T.length === 22 && T.reduce((a, b) => a + b) === 404);
  for (const [id, l] of [["wh_land", all], ["wh_city", ch(15)]]){
    const s = day({}, D, on(l, 1)), p = x => id === "wh_land" ? P.progress(x).land : P.progress(x).city;
    check(id + ": one day is not enough, and says how far", !has(s, id) && p(s).n === 0 && p(s).once === l.length);
    check(id + ": the same day again, or before the day, brings nothing", !has(day({ ...s }, D, on(l, 1)), id));
    check(id + ": one verse short is short", !has(day({ ...s }, D + 1, on(l.slice(1), 1)), id));
    check(id + ": a miss on the way is no second time", !has(day({ ...s }, D + 1, on(l.slice(1), 1).concat([[l[0], 0]])), id));
    check(id + ": the second day earns it", has(day({ ...s }, D + 1, on(l, 1)), id) && p(day({ ...s }, D + 1, on(l, 1))).n === l.length);
  }
  check("the city is the chapter nearest to whole", P.progress(day({}, D, on(ch(1).slice(0, 9), 1).concat(on(ch(15).slice(0, 6), 1)))).city.c === 15);
  check("a verse that no chapter holds counts nowhere", P.progress({ "15:9": "2.1.0.1", "23:1": "2.1.0.1", "0:1": "2.1.0.1" }).city === null);
  const ten = ch(5).slice(0, 10), run = l => P.progress(l).place.n;
  check("ten in a row the hard way", run(day({}, D, on(ten.slice(0, 9), 3))) === 9 && !has(day({}, D, on(ten.slice(0, 9), 3)), "wh_place") && has(day({}, D, on(ten, 3)), "wh_place") && has(day({}, D, on(ten, 4)), "wh_place"));
  check("a miss begins again, and only a hard one does", run(day({}, D, on(ten.slice(0, 9), 3).concat([["6:1", false], ["6:2", 3]]))) === 1 && run(day({}, D, on(ten.slice(0, 9), 3).concat([["6:1", 0]]))) === 9);
  check("the same few again never make ten", run([0, 1, 4, 11, 25].reduce((s, d) => day(s, D + d, on(ten.slice(0, 4), 3)), {})) === 4 && run(day(day({}, D, on(ten.slice(0, 9), 3).concat([["6:1", false]])), D, on(ten.slice(0, 9), 3))) === 0);
  check("found the medium way doesn't count for ten", run(day({}, D, on(ten, 1))) === 0);
}

// 2. all three Bibles
const TEXT = {}; for (const [f0, k] of [["translations-niv2011.js", "niv2011"], ["translations-niv1984.js", "niv1984"], ["translations-korean.js", "korean"]]){ const w = {}; new Function("window", read(f0))(w); TEXT[k] = {}; w.__TRANS_PARTS[k].forEach(c => c.verses.forEach(v => { TEXT[k][c.chapter + ":" + v[0]] = v[1]; })); }
let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const k in TEXT){
  const t = x => TEXT[k][x], keys = Object.keys(TEXT[k]);
  check(k + ": 404 verses", keys.length === 404);
  check(k + ": as many in each chapter as the achievements ask for", P.VERSES.every((n, i) => keys.filter(x => +x.split(":")[0] === i + 1).length === n));
  check(k + ": the four that stand word for word in four churches' letters", ["3:6", "3:13", "3:22"].every(x => P.same(t("2:29"), t(x))));
  let wrong = []; for (let i = 0; i < 150; i++){ const r = P.round(keys, {}, D, t, {}, rand); if (r.length !== 7 || new Set(r.map(x => P.words(t(x)).join(" "))).size !== 7) wrong.push(r); }
  check(k + ": seven verses a round, never the same words twice", !wrong.length, wrong[0]);
  const ch = keys.filter(x => /^3:/.test(x)), store = {}; ch.slice(0, 9).forEach((x, i) => { store[x] = "0." + (D - i) + ".1." + (D - 20); });
  const r = P.round(ch, store, D, t, { "3:20": true, "3:21": true }, rand);
  check(k + ": five to find again, and new ones, those by heart first", r.filter(x => store[x]).length === 5 && r.includes("3:20") && r.includes("3:21"), r);
  check(k + ": a passage of two verses is a round of two", P.round(["1:1", "1:2"], {}, D, t, {}, rand).length === 2);
}
check("twenty-two different first verses don't read alike", P.like(TEXT.niv2011["1:1"], TEXT.niv2011["4:1"]) < P.LIKE && P.like(TEXT.niv2011["6:3"], TEXT.niv2011["6:7"]) >= P.LIKE);

// 2b. the hard way: a few words, and right wherever they stand
for (const k in TEXT){
  const t = x => TEXT[k][x], keys = Object.keys(TEXT[k]), few = k === "korean", many = [], off = [];
  for (const x of keys){ const p = P.part(x, keys, t, rand, few), at = keys.filter(y => P.holds(t(y), p.run)); if (!at.includes(x) || !p.run || (P.words(t(x)).length > 14 && p.run.split(" ").length > 13)) off.push([x, p]); if (at.length > 1) many.push(x); }
  check(k + ": the few words are the verse's own", !off.length, off[0]); check(k + ": nearly always one place to find", many.length < 24, many);
  console.log("      " + k + ": " + many.length + " verses whose few words stand in more than one place");
}

// 3. a wrong tap and a hint
const all = Array.from({ length: 22 }, (_, i) => i + 1);
check("after a wrong tap only the right side stays", W.left(all, 5, [9]).join() === all.slice(5).join() && W.left(all, 12, [9]).join() === all.slice(0, 11).join() && W.left(all, 5, [2, 9]).length === 21);
let ends = new Set(), lost = 0; for (let i = 0; i < 400; i++){ const g = 1 + Math.floor(rand() * 22), h = W.narrow(all, [g], rand); if (h.length !== 5 || !h.includes(g)) lost++; if (g > 6 && g < 17) ends.add(h.indexOf(g)); }
check("a hint leaves five, the right one anywhere among them", !lost && ends.size === 5, [lost, [...ends]]);

// 4. the headings are Origin's, word for word
const org = read("origin.html"), table = name => { const i = org.indexOf("const " + name + " = {"); return new Function("return " + org.slice(org.indexOf("{", i), org.indexOf("\n};", i) + 2))(); };
check("the headings, English", JSON.stringify(W.HEADINGS) === JSON.stringify(table("HEADINGS"))); check("and Korean", JSON.stringify(W.HEADINGS_KO) === JSON.stringify(table("HEADINGS_KO")));
check("a verse's own heading", W.head(5, 9, false) === "The Scroll and the Lamb" && W.head(20, 11, true) === "죽은 자들의 심판" && W.heads(2, false).length === 4);

// 5. words
const src = read("where.js"), S = [...src.slice(src.indexOf("var S = {"), src.indexOf("\n};", src.indexOf("var S = {"))).matchAll(/(\w+):\s*\{ en: "([^"]*)", ko: "([^"]*)"/g)], slots = s => (s.replace("{eul}", "").match(/\{\w+\}/g) || []).sort().join();
check("English and Korean, the same gaps, no long dash", S.length > 45 && S.every(m => m[2] && /[가-힣]/.test(m[3]) && !/[가-힣—–]/.test(m[2]) && !/[—–]/.test(m[3]) && slots(m[2]) === slots(m[3])), S.filter(m => !/[가-힣]/.test(m[3]) || slots(m[2]) !== slots(m[3])).map(m => m[1]));
const used = new Set([...src.matchAll(/(?:T|lab)\(([^()]*)/g)].flatMap(m => [...m[1].matchAll(/"(\w+)"/g)].map(x => x[1])).concat([...src.matchAll(/\? "(\w+)" : "(\w+)"/g)].flatMap(m => [m[1], m[2]])).concat(["easy", "medium", "tough"].flatMap(l => [l, l + "D"])));
check("no word is left over", S.every(m => used.has(m[1])), S.filter(m => !used.has(m[1])).map(m => m[1]));

const tog = read("where-together.js"), S2 = [...tog.slice(tog.indexOf("var S = {"), tog.indexOf("\n};", tog.indexOf("var S = {"))).matchAll(/(\w+):\s*\{ en: "([^"]*)", ko: "([^"]*)"/g)];
check("together: English and Korean, the same gaps, no long dash", S2.length > 30 && S2.every(m => m[2] && /[가-힣]/.test(m[3]) && !/[가-힣—–]/.test(m[2]) && !/[—–]/.test(m[3]) && slots(m[2]) === slots(m[3])), S2.filter(m => slots(m[2]) !== slots(m[3])).map(m => m[1]));
const rest2 = tog.slice(tog.indexOf("\n};", tog.indexOf("var S = {"))), used2 = new Set([...rest2.matchAll(/"(\w+)"/g)].map(x => x[1]).concat(["ch", "v"].flatMap(w => ["Next", "Prev", "On", "Back"].map(d => w + d)))); check("together: no word is left over", S2.every(m => used2.has(m[1])), S2.filter(m => !used2.has(m[1])).map(m => m[1]));
// together: the owner, 28 Dec 2026: "see what they got wrong and right after they select, and if others also got it right or wrong". Whoever is
// still choosing sees who found it, never where; one pick each; what somebody learns is their own.
{ const us = tog.slice(tog.indexOf("function us(x)"), tog.indexOf("/* With points, a moment after")); check("together: a face says found or not, never what was picked", us.length > 900 && !/plain\(|place\(|a\.k/.test(us) && /\? "ok" : on && id !== me\(\) \? said\[id\] \? "has" : "wait" : said\[id\] \? "no"/.test(us)); check("together: in the order of the seats, never by who was right", /function seats\(\)[^\n]*joinedAt/.test(tog) && /ids = seats\(\)\.filter/.test(us) && !/\.sort\(/.test(us)); }
check("together: no red and no cross for a miss", !/"✗"|ic\("x"\)/.test(tog.slice(tog.indexOf("function us(x)"), tog.indexOf("/* With points, a moment after"))) && !/\.wh-one\.no[^}]*var\(--red\)/.test(read("where.css")));
check("together: one pick each, and none once the answer is there", /function send\(v, x\)\{\s*if \(!x \|\| x\.open \|\| x\.over \|\| ans\(x\.i\)\[me\(\)\]\) return;/.test(tog));
check("together: a line from somebody who knows the answer waits for those still choosing", /if \(waits\(m\)\)\{ held\+\+; return ""; \}/.test(tog) && /if \(x && !x\.over && ans\(x\.i\)\[me\(\)\]\) m\.v = /.test(tog));
check("together: the room is moved on by a transaction that only the first one gets through", /function move\(x, fn\)[^\n]*transaction\([^\n]*c\.i === x\.i && !!c\.open === !!x\.open && !!c\.over === !!x\.over/.test(tog));
check("together: what comes from the room never becomes somebody's own record", (tog.match(/P\.answer\(/g) || []).length === 1 && tog.indexOf("P.answer(") > tog.indexOf("function send(v, x)") && tog.indexOf("P.answer(") < tog.indexOf('document.addEventListener("click"', tog.indexOf("function send(v, x)")));
check("together: without points the end ranks nobody", /if \(podiumOf\(x\)\) return ended\(x, whole\);/.test(tog) && !/podium|rank|winner|1st/i.test(tog.slice(tog.indexOf("if (podiumOf(x)) return ended(x, whole);") + 45, tog.indexOf("\n}", tog.indexOf("if (podiumOf(x)) return ended(x, whole);")))));
{ const c = { document: { addEventListener(){} } }, far = tog.slice(tog.indexOf("function far(v, k){"), tog.indexOf("function place(v)")), say = new Function("T", "K", far + "return far;")((k, p) => k + (p ? p.n : ""), { chOf: k => +k.split(":")[0], vOf: k => +k.split(":")[1] });
  check("together: how far a pick was, in words that are true", [["3", "5:9", "chOn2"], ["4", "5:9", "chNext1"], ["6", "5:9", "chPrev1"], ["9", "5:9", "chBack4"], ["5:8", "5:9", "vNext1"], ["5:10", "5:9", "vPrev1"], ["5:2", "5:9", "vOn7"], ["5:14", "5:9", "vBack5"], ["4:9", "5:9", "chNext1"], ["-", "5:9", "sureNo"]].every(x => say(x[0], x[1]) === x[2])); }
// its name, the owner's of 28 Dec 2026, the same wherever somebody reads it, and the old one nowhere
{ const files = fs.readdirSync(root).filter(x => /\.(js|html|css)$/.test(x)), OLD = /Where is it written|어디에 기록되었을까|어디에 기록되었는지/, old = files.filter(x => OLD.test(read(x))); check("the old name is gone everywhere", !old.length, old);
  const EN = "What's that verse again?", KO = "그 구절이 뭐였더라?", places = ["app-common.js", "origin.html", "one-lobby.js", "shells.js", "review-page.js", "handbook-book.js"]; check("the new one stands in both languages wherever it is written", places.every(x => read(x).includes(EN) && read(x).includes(KO)), places.filter(x => !read(x).includes(KO))); }
check("together: the room knows the page", /written: \{ en: "What's that verse again\?", ko: "그 구절이 뭐였더라\?", at: "where\.html", ic: "search", study: true \}/.test(read("one-lobby.js")));

check("a friend comes in by the link and by \"Join\" on an invite", /getItem\("rrgJoinInvite"\) \|\| code; sessionStorage\.removeItem/.test(tog) && /!RRG\._authResolved && n < 80\)[^\n]*if \(code\) TPStudy\.join\(code, true\); else if \(TPRooms\.brings\("written"\) \|\| !aloneBack\(\)\) TPStudy\.back\(\)/.test(tog));
{ const of = f => [...read(f).matchAll(/<script src="([^"?]+)/g)].map(m => m[1]), own = ["goals.js", "verse-source.js", "stamp-words.js", "review-page.js", "grand.js"], have = of("where.html"), miss = of("review.html").filter(x => !have.includes(x) && !own.includes(x)); check("the page has every shared file Reviews has (rest.js came to all pages while this one was being built)", !miss.length, miss); }
check("its card stands on Home under Study, after Origin", /id="studyPanel"[\s\S]*data-cover="origin"[\s\S]*href="where\.html"[\s\S]*id="gamesPanel"/.test(read("home.html")));
// Until the account has answered it is still "whoever this device remembers"; RRG._authResolved is undefined till then, never false
check("a round begun before the account has loaded belongs to it", /!RRG\._authResolved && boot && boot\.uid/.test(read("where-places.js")) && !/_authResolved === false/.test(read("where-places.js")));

// 6. the way to the account: a pretend one that answers late, refuses, or is somebody else's too
function page(o){
  const ls = o.ls || {}, kept = o.kept || {}, tree = o.tree, c = { console, setTimeout, Promise, JSON, Object, Math, Date, __rrgBoot: { account: o.boot || null }, localStorage: { getItem: k => k in ls ? ls[k] : null, setItem: (k, v) => { ls[k] = String(v); } } };
  const list = uid => kept[uid] = kept[uid] || [], drop = (uid, ref) => { kept[uid] = list(uid).filter(x => x.ref !== ref); }, kinds = {};
  c.RRG = { user: o.uid ? { uid: o.uid } : null, stats: o.stats || null, _authResolved: o.resolved !== false,
    _db: { ref: p => ({ transaction: fn => o.gate().then(() => { const uid = p.split("/")[1], at = tree[uid] = tree[uid] || {}, to = fn(at.where ? JSON.parse(JSON.stringify(at.where)) : null); if (to !== undefined) at.where = to; return { committed: true }; }) }) },
    kept: { keep: (u, kind, ref, data) => { drop(u, ref); list(u).push({ kind, ref, data: JSON.parse(JSON.stringify(data)) }); }, done: drop, later(){}, of: (u, kind) => list(u).filter(x => x.kind === kind), kind: (k, fn) => { kinds[k] = fn; } } };
  c.window = c; vm.createContext(c); vm.runInContext(read("where-places.js"), c); return { P: c.TPPlaces, RRG: c.RRG, ls, kept, due: uid => Promise.all(list(uid).map(x => kinds[x.kind](uid, x.data, x.ref))) };
}
const tick = ms => new Promise(r => setTimeout(r, ms || 0));
(async () => {
  let open; const gate = () => new Promise(r => { open = r; }), now = () => Promise.resolve();
  { const g = page({ gate: now, tree: {} }); g.P.answer("5:9", true, D); check("a guest's stay on the device", f(JSON.parse(g.ls.rrgGuestWhere).r["5:9"]).b === 1 && !Object.keys(g.kept).length && g.P.store()["5:9"] !== undefined); }
  { const tree = {}, a = page({ uid: "u", gate, tree }); a.P.answer("1:1", true, D); a.P.answer("1:2", false, D); a.P.answer("1:3", true, D);
    check("known here at once, before the account answers", Object.keys(a.P.store()).length === 3 && !tree.u);
    check("one entry waits, not one a verse", a.kept.u.length === 1);
    // the page is closed now: another page of this device sends what waits
    const b = page({ uid: "u", gate: now, tree, kept: a.kept }); await b.due("u"); await tick(5); check("closed at once: nothing is lost", ["1:1", "1:2", "1:3"].every(k => tree.u.where[k]) && !b.kept.u.length, [tree, b.kept]);
    open(); await tick(5); check("sent twice, counted once", f(tree.u.where["1:1"]).b === 1 && f(tree.u.where["1:1"]).d === D + 1); }
  { const tree = {}, a = page({ uid: "u", gate, tree }); a.P.answer("1:1", true, D); const first = open; a.P.answer("1:2", true, D); first(); await tick(5); check("what was found meanwhile is sent next", !!tree.u.where["1:1"] && !tree.u.where["1:2"] && a.kept.u.length === 1); open(); await tick(5); check("and arrives", !!tree.u.where["1:2"] && !a.kept.u.length); }
  { const tree = { u: { where: { "7:7": "2.20460.0.20457" } } }, a = page({ uid: "u", gate: now, tree }), b = page({ uid: "u", gate: now, tree }); a.P.answer("1:1", true, D); b.P.answer("2:2", true, D); b.P.answer("1:1", false, D); await tick(10); check("two devices: both stay, the first answer of the day stands, the rest is untouched", f(tree.u.where["1:1"]).b === 1 && !!tree.u.where["2:2"] && tree.u.where["7:7"] === "2.20460.0.20457", tree); }
  { const tree = {}, a = page({ uid: "", resolved: false, boot: { uid: "u", stats: { where: { "3:3": "1.20449.0.20448" } } }, gate: now, tree }); check("before the account has loaded: its places are known", a.P.who() === "u" && !!a.P.store()["3:3"]); a.P.answer("4:4", true, D); check("and what is found waits for it, not among a guest's", !a.ls.rrgGuestWhere && a.kept.u.length === 1); a.RRG.user = { uid: "u" }; await a.due("u"); await tick(5); check("then it is sent", !!tree.u.where["4:4"]); }
  { const tree = {}, a = page({ uid: "u", gate: () => Promise.reject(new Error("network")), tree }); a.P.answer("1:1", true, D); await tick(5); check("no line: it waits", a.kept.u.length === 1); const b = page({ uid: "u", gate: () => Promise.reject(new Error("PERMISSION_DENIED")), tree, kept: a.kept }); await b.due("u"); await tick(5); check("refused for good: it doesn't ask for ever", !b.kept.u.length); }

  // the achievements on their way: over two devices, closed at once, and a guest's
  { const ten = Array.from({ length: 10 }, (_, i) => "5:" + (i + 1)), got = pg => { const l = []; pg.RRG.unlockAchievement = id => { l.push(id); return true; }; return l; };
    const tree = {}, a = page({ uid: "u", gate: now, tree }); got(a); for (const k of ten.slice(0, 6)) a.P.answer(k, true, D, false, true); await tick(10);
    check("six hard ones here", tree.u.where.hard === ten.slice(0, 6).join());
    const b = page({ uid: "u", gate: now, tree, stats: { where: JSON.parse(JSON.stringify(tree.u.where)) } }), l = got(b); for (const k of ten.slice(6)) b.P.answer(k, true, D, false, true);
    check("the other four on another device: it arrives, once the tenth is found", l.join() === "wh_place", l); await tick(10); check("and the account knows all ten", tree.u.where.hard === ten.join(), tree.u.where.hard);
    const c1 = page({ uid: "u", gate: now, tree: {}, stats: { where: tree.u.where } }), l1 = got(c1); c1.P.award(); check("closed before it was told: told the next time", l1.join() === "wh_place");
    const boot = page({ uid: "", resolved: false, boot: { uid: "u", stats: { where: tree.u.where } }, gate: now, tree: {} }), l2 = got(boot); boot.P.award(); check("nothing is asked for while the account loads", !l2.length);
    const g = page({ gate: now, tree: {} }), l3 = got(g); for (const k of ten) g.P.answer(k, true, D, false, true); check("a guest is told once that an account keeps it", l3.join() === "wh_place" && JSON.parse(g.ls.rrgGuestWhere).r.hard === ten.join()); g.P.answer("6:1", true, D, false, true); g.P.award(); check("and not at every verse", l3.length === 1);
    const tm = {}, m = page({ uid: "u", gate, tree: tm }); got(m); m.P.answer("5:1", true, D, false, true); const first = open; m.P.answer("5:2", false, D, false, true); check("a hard miss begins again here at once", m.P.progress(m.P.store()).place.n === 0); first(); await tick(5); open(); await tick(5); check("and in the account", tm.u.where.hard === "" && f(tm.u.where["5:2"]).n, tm); }

  check("no numbers before the account has said what it knows", /function late\(\)\{ if \(!P\.who\(\) && !RRG\._authResolved && RRG\.bootOwner && RRG\.bootOwner\(\) !== "guest"\) return true;[^\n]*\n  return !!P\.who\(\) && !\(RRG\.user && RRG\._statsOf === RRG\.user\.uid && RRG\.achievements\); \}/.test(src) && /wait \? "\\u00a0"/.test(src) && /late\(\) \? "\\u00a0" : T\("mapNone"\)/.test(src) && /RRG\._statsOf = uid;[^\n]*\n\s*RRG\.stats = snapshot\.val\(\);/.test(read("app-common.js")));

  // 7. the ways in and what has to know the page
  const app = read("app-common.js"), html = read("where.html"), has = (f0, re) => check(f0 + " knows the page: " + re, re.test(read(f0)));
  has("home.html", /<a class="game-tile" href="where\.html">/); has("origin.html", /class="sb-item" href="where\.html"/); check("the menu", /item\("where\.html"/.test(app)); check("the card's cover, both languages", ["", "-en"].every(x => fs.existsSync(path.join(root, "assets/covers/cover-where-accessories" + x + ".webp"))));
  has("one-app.js", /"where"/); has("visits.js", /where: "/); has("ahead.js", /page: "where\.html"/); has("status.js", /"where": "where"/); has("handbook.js", /"where\.html": "where"/); has("review-page.js", /TPBack\.href\("where\.html"\)/); has("leave-seat.js", /"tpWhereRound"/); has("report.js", /"where"/);
  check("the records come before the page that uses them", html.indexOf("review.js?") < html.indexOf("where-places.js?") && html.indexOf("where-places.js?") < html.indexOf("where.js?") && read("review.html").includes("where-places.js?"));
  // On Test the headings stood in plain letters: our own computer adds every font by itself, so nobody missed the link (28 Dec 2026).
  for (const f of fs.readdirSync(root).filter(f => f.endsWith(".html"))) if (/<body class="[^"]*\bgs\b/.test(read(f)) || /href="comic\.css/.test(read(f))) check(f + ": asks for the comic letters, English and Korean", /fonts\.googleapis\.com\/css2\?family=Bangers&family=Black\+Han\+Sans/.test(read(f)));
  const eul = vm.runInNewContext("(" + (src.match(/function eul\(s\)\{.*\}/) || ["function(){}"])[0] + ")"); check("Korean: 2장을, 3:15를, 5:10을", eul("2장") === "을" && eul("3:15") === "를" && eul("5:10") === "을" && eul("나무") === "를");
  check("alone: no room, no place", !/rooms\/|TPRooms|mpState/.test(src));
  console.log("check-v2-where: " + (n - bad) + "/" + n); process.exit(bad ? 1 : 0);
})();
