// check-v23740: shells under stress (the owner, 25 Dec 2026: "do a stress test on functions we haven't done it on yet",
// "focus on accessory and shell and achievements functionalities"). What went wrong once and must not again:
//  · whoever left the results at once, or lost the line, got no shells for the round;
//  · a finished round paid nothing when its player left before the others were done;
//  · another time zone on the device began the day's limits again; a clock far ahead closed the daily gift for good.
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; console.log((ok ? "PASS " : "FAIL ") + n + (ok || x === undefined ? "" : " " + JSON.stringify(x).slice(0, 400))); };
require(path.join(root, "shells.js")); const C = globalThis.TPShellsCore, P = C.P, H = 3600000, D = 24 * H, T0 = Date.UTC(2026, 11, 28, 1);
const at = (t, off = -660) => ({ now: t, day: C.dayNo(t, off), stamp: t }), all = h => C.balance(h);

// 1. Two thousand made-up lives: earning, buying, in any order, over days and time zones
{
  let seed = 11; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(R() * a.length)], bad = {};
  const wrong = (k, x) => { (bad[k] = bad[k] || []).push(x); };
  for (let life = 0; life < 2000; life++){
    let h = null, now = T0 + R() * D, off = -660, sums = [];
    for (let i = 0; i < 50; i++){
      now += pick([1000, 60000, H, 5 * H, 9 * H, D, 3 * D]) * R() * 2; if (R() < .05) off = pick([-660, -600, -540, 480, 0]);
      const c = at(now, off), before = all(h), kind = pick(["solo", "solo", "room", "room", "verses", "review", "chapter", "badge", "gift", "buy"]);
      if (kind === "buy"){
        const item = pick(["v-glider", "v-skateboard", "c-koala-sun", "c-turtle-sun", "v-nope"]), n = C.buy(h || {}, item);
        if (!n){ if (C.price(item) && before >= C.price(item) && !((h || {}).owned || {})[item]) wrong("refused though there is enough", item); continue; }
        if (before - all(n) !== C.price(item)) wrong("another price", item);
        if (n.purse.spent > n.purse.earned) wrong("below nought", n.purse);
        if (C.buy(n, item)) wrong("bought twice", item);
        h = n; continue;
      }
      const e = kind === "solo" ? { type: "round", key: "k" + Math.floor(R() * 40), pct: pick([0, 59, 60, 100]), words: pick([4, 5, 50]) }
        : kind === "room" ? { type: "round", key: "r" + Math.floor(R() * 40), pct: 100, words: 50, people: ["a", "b", "c", "d"].slice(0, 1 + Math.floor(R() * 4)), friends: ["a", "c"] }
        : kind === "verses" ? { type: "verses", verses: [pick(["1:1", "2:29", "22:21", "x"]), "3:" + (1 + Math.floor(R() * 22))] }
        : kind === "review" ? { type: "review", key: "rv" + i, n: Math.floor(R() * 14), all: R() < .5, next: pick([null, c.day + 1, c.day + 4]) }
        : kind === "chapter" ? { type: "chapter", c: String(1 + Math.floor(R() * 22)) } : kind === "badge" ? { type: "badge", id: pick(["a1", "a2", "all_one", "origin_x"]) } : { type: "gift" };
      const r = C.apply(h, e, c); if (!r) continue;
      if (all(r.h) - before !== r.got || r.got < 0 || !Number.isInteger(all(r.h))) wrong("the total isn't what was said", [kind, before, all(r.h), r.got]);
      if (r.parts.reduce((n, x) => n + x.n, 0) + ((h || {}).owe || 0) !== r.got + (r.h.owe || 0)) wrong("a shell lost on the way", r.parts);
      const again = C.apply(r.h, e, at(now + 500, off)); if (again && again.parts.some(x => x.k !== "double")) wrong("the same " + kind + " twice", again.parts);
      sums = sums.filter(x => x[0] > now - 20 * H).concat([[now, r.got]]); if (sums.reduce((n, x) => n + x[1], 0) > 2 * P.dayCap) wrong("more than the day's limit allows", sums.length);
      h = r.h;
    }
  }
  check("2,000 lives, 100,000 things: every total right, nothing twice, never below nought", !Object.keys(bad).length, Object.keys(bad).map(k => [k, bad[k].length, bad[k][0]]));
}
// 2. The day
{
  const solo = (h, k, c) => { const r = C.apply(h, { type: "round", key: k, pct: 100, words: 50 }, c); return r.h; };
  let h = {}; for (let i = 0; i < P.soloDay; i++) h = solo(h, "a" + i, at(T0 + i)); const full = all(h);
  h = solo(h, "west", at(T0 + 9, 480)); h = solo(h, "back", at(T0 + 19)); check("another time zone on the device begins no new day", all(h) === full, [full, all(h)]);
  h = solo(h, "next", at(T0 + D)); check("the next day does", all(h) === full + P.solo);
  const g = C.apply({}, { type: "gift" }, at(T0 + 400 * D)).h; check("a gift taken with a clock 400 days ahead: the next one opens all the same", C.giftNow(g, at(T0)).open && C.apply(g, { type: "gift" }, at(T0)).got > 0);
  const p = C.apply(C.apply({}, { type: "round", key: "x", pct: 100, words: 9 }, at(T0 + 400 * D)).h, { type: "badge", id: "b" }, at(T0)).h; check("and the day's limit goes by the right clock again", p.purse.dayAt === T0);
  const r = { type: "review", key: "rv|1", n: 3, all: true }; const one = C.apply({}, r, at(T0)); check("a review sent twice over a bad line pays once", !!one && C.apply(one.h, r, at(T0 + 1000)) === null && C.apply(one.h, Object.assign({}, r, { key: "rv|2" }), at(T0 + 1000)).got > 0);
  const day = at(T0).day, y = C.apply({ gift: { n: 0, k: day - 1, at: 1, a: 5 }, purse: { earned: 5, spent: 0, today: 5, dayAt: 1 } }, { type: "round", key: "late", pct: 100, words: 50, day: day - 1 }, at(T0));
  check("a round that waited for the line counts for its own day, and doubles that day's gift", y.h.gift.x === 1 && y.h.day.k === day - 1);
  const z = C.apply({ day: { k: day, solo: 1 } }, { type: "round", key: "late", pct: 100, words: 50, day: day - 1 }, at(T0)); check("but never turns a day back", z.h.day.k === day && z.h.day.solo === 2);
}
// 3. The page: what is earned waits on the device until the account has it
(async () => {
  const store = {}, sleep = ms => new Promise(r => setTimeout(r, ms));
  let db = null, answer = "yes", sent = 0;
  function page(){
    const el = { style: { setProperty(){} }, getAttribute: () => "en", setAttribute(){}, removeAttribute(){}, classList: { contains: () => false, add(){}, remove(){} } };
    const doc = { documentElement: el, body: el, hidden: false, addEventListener(){}, querySelectorAll: () => [], querySelector: () => null, getElementById: () => null };
    const w = { document: doc, location: { hostname: "x", pathname: "/friends.html" }, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, setTimeout, clearTimeout, setInterval: () => 0, clearInterval(){}, Date, JSON, Math, Promise, console, fetch: () => Promise.reject() };
    w.window = w; w.globalThis = w;
    const ref = { transaction(fn){ sent++; const next = fn(db ? JSON.parse(JSON.stringify(db)) : null); if (answer === "never") return new Promise(() => {}); if (answer === "lost"){ db = next || db; return new Promise(() => {}); } if (next) db = JSON.parse(JSON.stringify(next, (k, v) => v && v[".sv"] ? Date.now() : v)); return Promise.resolve({ committed: !!next, snapshot: { val: () => db } }); } };
    w.RRG = { user: { uid: "me" }, _authResolved: true, _db: { ref: () => ref }, serverNow: () => Date.now(), friends: {}, identity: () => ({ avatarId: "koala" }) };
    vm.runInNewContext(read("shells.js"), w); return w.TPShells;
  }
  const left = () => JSON.parse(store["tp_house|due|me"] || "[]").length, open = async () => { const t = page(); t.hear("me", db); await sleep(30); return t; };
  db = { purse: { earned: 100, spent: 0, today: 0, dayAt: Date.now() - H }, told: 1 };
  let t = await open(); await t.round({ key: "r1", pct: 100, words: 30, people: ["a"] }); check("page: paid, and nothing is left waiting", db.purse.earned === 100 + P.tog[0] && !left());
  answer = "never"; t.round({ key: "r2", pct: 100, words: 30, people: ["a"] }); t.badge("imp_x"); await sleep(20); check("page: no answer: it waits on the device", db.purse.earned === 100 + P.tog[0] && left() === 2);
  answer = "yes"; await open(); check("page: the next page sends it", db.purse.earned === 100 + 2 * P.tog[0] + P.badge && !left(), [db.purse, left()]);
  await open(); check("page: and only once", db.purse.earned === 100 + 2 * P.tog[0] + P.badge);
  answer = "lost"; t = await open(); t.round({ key: "r3", pct: 100, words: 30, people: ["a"] }); await sleep(20); const got = db.purse.earned; answer = "yes"; await open(); check("page: saved, but the answer never came: sent again, paid once", got === 100 + 3 * P.tog[0] + P.badge && db.purse.earned === got && !left(), [got, db.purse.earned, left()]);
  t = await open(); t.badges({ imp_x: { ts: Date.now() }, imp_new: { ts: Date.now() }, imp_old: { ts: 1700000000000 }, origin_first_light: { ts: Date.now() } }); await sleep(60);
  check("page: an achievement that was never paid is paid, once; old ones and Origin's aren't", db.ach.imp_new === 1 && !db.ach.imp_old && !db.ach.origin_first_light && db.purse.earned === got + P.badge, [db.ach, db.purse.earned]);
  // 4. Where it is called from
  const app = read("app-common.js"), fv = read("fast-victorious.html"), st = read("stamp.html"), sh = read("shells.js");
  check("the account's achievements are looked through once a page", /if \(firstSeen && window\.TPShells\) TPShells\.badges\(RRG\.achievements\)/.test(app));
  check("leaving after a finished round pays for it, before the seat goes", /sdLeaveShells\(room\);\n  if \(mpState\.alone\)\{ TPAlone\.leave\(room\); return; \}\n  mpState\.leaving = true/.test(fv) && /const myId = mpState\.playerId;\n  stLeaveShells\(room\);/.test(st));
  const lv = fv.slice(fv.indexOf("function sdLeaveShells"), fv.indexOf("function sdLeaveShells") + 900); check("only what was handed in, once, by the same key, and bots are nobody", /mpState\.shellsFor === key/.test(lv) && /if \(!mine/.test(lv) && /!ps\[id\]\.isBot/.test(lv));
  check("the fresh start before Live drops what waits, too", /each\("tp_house\|", drop\)/.test(read("fresh.js")) && /DUE = "tp_house\|due\|"/.test(sh));
  check("a new day opens the gift under a page that stands in front", /setInterval\(newDay, 30000\)/.test(sh));
  // 5. The race: what was made for one car goes when the car goes, and tests/vehicles.mjs drives them all
  const race = read("race3d.js"), leave = race.slice(race.indexOf("  leave() {"), race.indexOf("  update(dt, t) {")); check("a car that is put away takes its name, its stickers and its vehicle's parts out of memory", /label3; n\.material\.map\.dispose\(\)/.test(leave) && /this\.stick/.test(leave) && /this\.V\.dispose\(\); else this\.V\.root\.traverse\(free\)/.test(leave));
  check("and every vehicle is driven with the other browser checks", /one node tests\/vehicles\.mjs/.test(read("tests/run-all.sh")));
  console.log(`check-v23740: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
