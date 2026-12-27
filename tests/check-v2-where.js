// tests/check-v2-where.js · "Where is it written?" (where.js, where-places.js; the owner, 27 December 2026).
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

// 2. all three Bibles
const TEXT = {}; for (const [f0, k] of [["translations-niv2011.js", "niv2011"], ["translations-niv1984.js", "niv1984"], ["translations-korean.js", "korean"]]){ const w = {}; new Function("window", read(f0))(w); TEXT[k] = {}; w.__TRANS_PARTS[k].forEach(c => c.verses.forEach(v => { TEXT[k][c.chapter + ":" + v[0]] = v[1]; })); }
let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const k in TEXT){
  const t = x => TEXT[k][x], keys = Object.keys(TEXT[k]);
  check(k + ": 404 verses", keys.length === 404);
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
const src = read("where.js"), S = [...src.slice(src.indexOf("var S = {"), src.indexOf("\n};", src.indexOf("var S = {"))).matchAll(/(\w+):\s*\{ en: "([^"]*)", ko: "([^"]*)"/g)], slots = s => (s.match(/\{\w+\}/g) || []).sort().join();
check("English and Korean, the same gaps, no long dash", S.length > 45 && S.every(m => m[2] && /[가-힣]/.test(m[3]) && !/[가-힣—–]/.test(m[2]) && !/[—–]/.test(m[3]) && slots(m[2]) === slots(m[3])), S.filter(m => !/[가-힣]/.test(m[3]) || slots(m[2]) !== slots(m[3])).map(m => m[1]));
const used = new Set([...src.matchAll(/(?:T|lab)\(([^()]*)/g)].flatMap(m => [...m[1].matchAll(/"(\w+)"/g)].map(x => x[1])).concat([...src.matchAll(/\? "(\w+)" : "(\w+)"/g)].flatMap(m => [m[1], m[2]])).concat(["easy", "medium", "tough"].flatMap(l => [l, l + "D"])));
check("no word is left over", S.every(m => used.has(m[1])), S.filter(m => !used.has(m[1])).map(m => m[1]));

const tog = read("where-together.js"), S2 = [...tog.slice(tog.indexOf("var S = {"), tog.indexOf("\n};", tog.indexOf("var S = {"))).matchAll(/(\w+):\s*\{ en: "([^"]*)", ko: "([^"]*)"/g)];
check("together: English and Korean, the same gaps, no long dash", S2.length > 30 && S2.every(m => m[2] && /[가-힣]/.test(m[3]) && !/[가-힣—–]/.test(m[2]) && !/[—–]/.test(m[3]) && slots(m[2]) === slots(m[3])), S2.filter(m => slots(m[2]) !== slots(m[3])).map(m => m[1]));
const used2 = new Set([...tog.matchAll(/T\(([^;]*)/g)].flatMap(m => [...m[1].matchAll(/"(\w+)"/g)].map(x => x[1]))); check("together: no word is left over", S2.every(m => used2.has(m[1])), S2.filter(m => !used2.has(m[1])).map(m => m[1]));
// together: one count and no names; an answer is written by whoever gives it, the room moves on once
check("together: nobody's answer is shown with a name", !/name\(id\)[^\n]*plain|plain\([^\n]*name\(/.test(tog)); check("together: the room is moved on by a transaction that only the first one gets through", /function move\(x, fn\)[^\n]*transaction\([^\n]*c\.i === x\.i && !!c\.open === !!x\.open/.test(tog));
check("together: what comes from the room never becomes somebody's own record", (tog.match(/P\.answer\(/g) || []).length === 1 && /function record\(x, a, sent\)\{ if \(!sent/.test(tog));
check("together: the room knows the page", /written: \{ en: "Where is it written\?", ko: "어디에 기록되었을까\?", at: "where\.html", ic: "search", study: true \}/.test(read("one-lobby.js")));

check("a friend comes in by the link and by \"Join\" on an invite", /getItem\("rrgJoinInvite"\) \|\| code; sessionStorage\.removeItem/.test(tog) && /!RRG\._authResolved && n < 80\)[^\n]*if \(code\) TPStudy\.join\(code, true\); else TPStudy\.back\(\)/.test(tog));
{ const of = f => [...read(f).matchAll(/<script src="([^"?]+)/g)].map(m => m[1]), own = ["goals.js", "stamp-words.js", "review-page.js"], have = of("where.html"), miss = of("review.html").filter(x => !have.includes(x) && !own.includes(x)); check("the page has every shared file Reviews has (rest.js came to all pages while this one was being built)", !miss.length, miss); }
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

  // 7. the ways in and what has to know the page
  const app = read("app-common.js"), html = read("where.html"), has = (f0, re) => check(f0 + " knows the page: " + re, re.test(read(f0)));
  has("home.html", /<a class="game-tile" href="where\.html">/); has("origin.html", /class="sb-item" href="where\.html"/); check("the menu", /item\("where\.html"/.test(app)); check("the card's cover, both languages", ["", "-en"].every(x => fs.existsSync(path.join(root, "assets/covers/cover-where-accessories" + x + ".webp"))));
  has("one-app.js", /"where"/); has("visits.js", /where: "/); has("ahead.js", /page: "where\.html"/); has("status.js", /"where": "where"/); has("handbook.js", /"where\.html": "where"/); has("review-page.js", /href="where\.html"/); has("leave-seat.js", /"tpWhereRound"/); has("report.js", /"where"/);
  check("the records come before the page that uses them", html.indexOf("review.js?") < html.indexOf("where-places.js?") && html.indexOf("where-places.js?") < html.indexOf("where.js?") && read("review.html").includes("where-places.js?"));
  check("alone: no room, no place", !/rooms\/|TPRooms|mpState/.test(src));
  console.log("check-v2-where: " + (n - bad) + "/" + n); process.exit(bad ? 1 : 0);
})();
