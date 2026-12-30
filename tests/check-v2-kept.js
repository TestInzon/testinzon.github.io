// check-v2-kept: what a round was worth waits on the device until the account has it (found by stress testing single player
// with bots: "Stress test those single player bots", the owner, 26 Dec 2026). A round that ended while the line was down, and
// the page closed, was in nobody's record. Runs RRG.kept (app-common.js) with each game's own save: nothing is lost, nothing
// is counted twice. In a real browser it was tried by dropping the line and leaving the page.   node tests/check-v2-kept.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x))); } };
const app = read("app-common.js"), imp = read("impostor.html"), words = read("stamp-words.js"), wait = () => new Promise(r => setTimeout(r, 5));
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw Error("not there: " + a); return s.slice(i, j); };

// one device (disk) and one account (db); every page is a new world
function page(disk, db, line, uid = "u1"){
  const ls = { getItem: k => k in disk ? disk[k] : null, setItem: (k, v) => { disk[k] = String(v); }, removeItem: k => { delete disk[k]; } };
  const ref = p => ({ child: x => ref(p + "/" + x), set: () => Promise.resolve(), update: () => Promise.resolve(), once: () => Promise.resolve({ val: () => db[p] || null }),
    transaction: f => new Promise((ok, no) => { if (line.mode === "refused") return no(Object.assign(Error("PERMISSION_DENIED"), { code: "PERMISSION_DENIED" })); if (line.mode === "error") return no(Error("disconnect")); if (line.mode === "down") return;
      const v = f(db[p] === undefined ? null : JSON.parse(JSON.stringify(db[p]))); if (v !== undefined) db[p] = JSON.parse(JSON.stringify(v)); if (line.mode === "lostanswer") return; ok({ committed: v !== undefined, snapshot: { val: () => db[p] } }); }) });
  const RRG = { user: { uid }, available: true, stats: null, _db: { ref }, unlockAchievement(){}, t: k => k };
  const c = vm.createContext({ RRG, localStorage: ls, console, Promise, JSON, Math, Date, Object, Array, String, setTimeout, rrgGoalRelearn(){}, heartAfterRecital(){}, reviewJoins: () => false, reviewTell(){}, module: undefined }); c.window = c;
  vm.runInContext(cut(app, "RRG.kept = (function(){", "RRG.deleteAccount = async"), c); vm.runInContext(words, c);
  vm.runInContext("var IMP_DAYS_GOAL = 7, IMP_ROUNDS_GOAL = 20;" + cut(imp, "function impStoreMerge(", "function impCategoryById(") + cut(imp, "function impSaveRound(", "function impBankRound("), c);
  return c;
}
const game = (c, right) => c.RRG.recordGame({ pct: right, correct: right, total: 100 }, "type", { translation: "NIV", chapter: 1, from: 1, to: 1, label: "Rev 1:1", verseKeys: ["1:1"], track: "beach", allHidden: false });
const stamp = (c, key, n) => c.TPStampWords.save({ key, now: Date.now(), words: n, run: 1, verses: [], final: false });
const impo = (c, key) => { const d = { f: { won: true, isImp: false, company: true }, key, day: 9 }; c.RRG.kept.keep("u1", "impostor", "imp|" + key, d); return c.impSaveRound("u1", d, "imp|" + key); };
const S = "users/u1/stats", owed = d => JSON.parse(d["tp_kept|u1"] || "[]").length;
(async () => {
  for (const [name, send, count, at] of [["F&V", (c, i) => game(c, 40 + i), s => (s || {}).gamesPlayed || 0, S], ["Stamp", (c, i) => stamp(c, "k" + i, 7), s => ((s || {}).words || 0) / 7, S + "/stamp"], ["Impostor", (c, i) => impo(c, "R:" + i), s => (s || {}).n || 0, S + "/impostor"]]){
    { const disk = {}, db = {}, line = { mode: "ok" }, c = page(disk, db, line); await send(c, 1); check(name + ": a good line saves at once and keeps nothing", count(db[at]) === 1 && owed(disk) === 0, [db[at], disk]); }
    for (const mode of ["down", "error", "lostanswer"]){ const disk = {}, db = {}, line = { mode }, c = page(disk, db, line);
      for (let i = 1; i <= 3; i++){ send(c, i); await wait(); }
      check(`${name}, ${mode}: three rounds wait on the device`, owed(disk) === 3, disk);
      line.mode = "ok"; const n = page(disk, db, line); await n.RRG.kept.due("u1"); await wait(); check(`${name}, ${mode}: the next page counts each once`, count(db[at]) === 3 && owed(disk) === 0, [count(db[at]), owed(disk)]);
      const m = page(disk, db, line); await Promise.all([m.RRG.kept.due("u1"), m.RRG.kept.due("u1")]); check(`${name}, ${mode}: and never again`, count(db[at]) === 3); }
    { const disk = {}, db = {}, line = { mode: "lostanswer" }, c = page(disk, db, line); send(c, 1); await wait(); line.mode = "ok"; const n = page(disk, db, line); await send(n, 2); await n.RRG.kept.due("u1"); check(name + ": one that arrived before a newer one is known too", count(db[at]) === 2 && owed(disk) === 0, count(db[at])); }
    { const disk = {}, db = {}, c = page(disk, db, { mode: "refused" }); await send(c, 1); await wait(); check(name + ": what the rules refuse is not asked again", owed(disk) === 0); }
    { const disk = {}, db = {}, line = { mode: "down" }; send(page(disk, db, line), 1); await wait(); line.mode = "ok"; const o = page(disk, db, line, "u2"); await o.RRG.kept.due("u1"); check(name + ": nobody else's account gets it", !db[at] && owed(disk) === 1); }
    { const disk = {}, db = {}, line = { mode: "down" }, c = page(disk, db, line); send(c, 1); await wait(); c.RRG.kept.due("u1"); await wait(); line.mode = "ok"; await c.RRG.kept.due("u1"); check(name + ": while the first try is still out, the same page sends no second one", owed(disk) === 1 && !db[at]); }
  }
  { const disk = {}, db = {}, line = { mode: "down" }, c = page(disk, db, line); game(c, 50); await wait(); const l = JSON.parse(disk["tp_kept|u1"]); l[0].at -= 8 * 86400000; disk["tp_kept|u1"] = JSON.stringify(l); line.mode = "ok"; await page(disk, db, line).RRG.kept.due("u1"); check("after a week it is let go", !db[S]); }
  { const disk = {}, db = {}, line = { mode: "down" }, c = page(disk, db, line); for (let i = 0; i < 40; i++) c.RRG.kept.keep("u1", "impostor", "x" + i, {}); check("thirty at most on a device", owed(disk) === 30); }
  { const disk = { "tp_kept|u1": "{broken" }, db = {}, c = page(disk, db, { mode: "ok" }); await c.RRG.kept.due("u1"); await game(c, 10); check("a broken note stops nothing", db[S].gamesPlayed === 1); }
  check("the account's first word sends what waits", /RRG\.stats = snapshot\.val\(\);\s*rrgEmit\(\);\s*RRG\.kept\.due\(uid\);/.test(app));
  check("the reset before Live clears it", /each\("tp_kept\|", drop\)/.test(read("fresh.js")));
  // what was earned waits too: noted before it is sent, and earned with its message on the next page that hears the account
  { const un = cut(app, "RRG.unlockAchievement = function(id){", "RRG.allTogether"), first = cut(app, 'users/" + uid + "/achievements"), function(snapshot){', "rrgEmit();");
    const world = (disk, db, line) => { const c = page(disk, db, line); c.told = []; c.db2 = db; c.line = line; vm.runInContext(`RRG.achievements = null; RRG._achWait = []; RRG._achPending = {}; RRG._achOnWay = 0; RRG.TPShells = null; var TPAch = { push: x => told.push(x.id) }, firebase = { database: { ServerValue: { TIMESTAMP: 1 } } }; function achievementDef(id){ return { id: id, program: "stamp" }; } function achName(){ return "x"; } function achDetail(){ return ""; }
      RRG._db = { ref: p => ({ set: v => new Promise((ok, no) => { if (line.mode === "refused") return no(Error("PERMISSION_DENIED")); if (line.mode === "down") return; db2[p] = v; ok(); }) }) }; ` + un + `; function heard(){ const uid = "u1", mine = {}; Object.keys(db2).forEach(k => { const m = /achievements\\/(.+)/.exec(k); if (m) mine[m[1]] = db2[k]; }); (function(snapshot){` + first.slice(first.indexOf("{") + 1) + `})({ val: () => Object.keys(mine).length ? mine : null }); }`, c); return c; };
    const got = db => Object.keys(db).filter(k => /achievements/.test(k)).length;
    for (const when of ["after", "before"]){ const disk = {}, db = {}, line = { mode: "down" }, a = world(disk, db, line); if (when === "after") a.heard(); a.RRG.unlockAchievement("one"); await wait(); check(`an achievement earned without a line, ${when} the account was heard: it waits`, owed(disk) === 1 && !got(db));
      line.mode = "ok"; const b = world(disk, db, line); b.heard(); await wait(); check("the next page has it, with its message", got(db) === 1 && b.told.join() === "one" && owed(disk) === 0, [got(db), b.told, disk]); const d = world(disk, db, line); d.heard(); await wait(); check("once", d.told.length === 0); }
    { const disk = {}, db = {}, a = world(disk, db, { mode: "refused" }); a.heard(); a.RRG.unlockAchievement("one"); await wait(); check("what the rules refuse is let go", owed(disk) === 0); }
    { const disk = {}, db = { "users/u1/achievements/one": 1 }, a = world(disk, db, { mode: "ok" }); a.RRG.unlockAchievement("one"); a.heard(); await wait(); check("one the account has already says nothing", a.told.length === 0 && owed(disk) === 0, [a.told, disk]); } }
  // every save of a round's worth goes this way: a new game must too
  // the circuit's laps need no list of what is owed: they are noted on the device first, and every visit lays the device's and the account's together (the better time, the more laps: twice is once, check-v2-circuit.js)
  const laps = c => /function send\(\)\{ var k = owner; keep\(k, rec\);/.test(c) && /sum = C0\.lay\(rec, far\); if \(JSON\.stringify\(sum\) !== JSON\.stringify\(C0\.lay\(far, \{\}\)\)\) send\(\);/.test(c) && /transaction\(function\(cur\)\{ return C0\.lay\(cur, mine\); \}\)/.test(c);
  const direct = fs.readdirSync(root).filter(f => /\.(html|js)$/.test(f)).flatMap(f => (read(f).match(/\/stats(\/\w+)?"\)\s*(\.child\("\w+"\))?\.transaction\(/g) || []).map(x => f + " " + x));
  check("each place that adds a round to the stats is known here", direct.every(x => /^(impostor\.html|where-places\.js|app-common\.js|circuit\.js) /.test(x)) && direct.filter(x => /^app-common/.test(x)).length === 1 && /RRG\.kept\.kind\("verses"/.test(read("app-common.js")) && /RRG\.kept\.keep\(uid, "verses"/.test(read("app-common.js")) && /RRG\.kept\.of\(uid, "where"\)/.test(read("where-places.js")) && laps(read("circuit.js")), direct)   // where-places.js notes the answers with RRG.kept first;
  console.log(`check-v2-kept: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL ", e); process.exit(1); });
