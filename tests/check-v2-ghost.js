// tests/check-v2-ghost.js · racing your own best run (ghost.js; the owner, 28 December 2026: "when racing against self, there can be a
// ghost model of self?"). Fails when: a run played again isn't the run that was driven; more is kept of a run than times, or more than a
// few hundred bytes; a run that isn't whole, by hand and possible takes the best one's place; the better of two devices' runs is lost, or a
// run made without a line, by a guest, or just before the page closed; anybody but whoever races alone gets to see it; it counts as a
// racer anywhere.   node tests/check-v2-ghost.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let bad = 0, n = 0; const check = (name, ok, x) => { n++; if (!ok){ bad++; console.log("FAIL  " + name + (x === undefined ? "" : "\n      " + JSON.stringify(x))); } }, plain = x => JSON.parse(JSON.stringify(x));
const box = o => ({ getItem: k => k in o ? o[k] : null, setItem: (k, v) => { o[k] = String(v); }, removeItem: k => { delete o[k]; } });
const world = (store, tab = {}) => { const c = { console, Date, Math, JSON, WeakMap, setInterval(){}, setTimeout: () => 0, clearTimeout(){}, addEventListener(){}, localStorage: box(store), sessionStorage: box(tab), document: { getElementById: () => null, querySelectorAll: () => [], addEventListener(){} } }; c.window = c; vm.createContext(c); vm.runInContext(read("ghost.js"), c); return c; };
const W = world({}), G = W.TPGhost, _ = G._;

// 1. a run, small, and played again as it was
const drive = (total, pace) => { const c = _.counts(total), at = []; let t = 0, k = 0; for (let w = 1; w <= total; w++){ t += pace(w); while (k < c.length && c[k] <= w){ at.push(t); k++; } } return { rec: { c: total, n: total, ms: Math.round(t), at: 1, m: _.pack(at), h: 1 }, t }; };
for (const [total, pace] of [[1, () => 900], [2, () => 700], [7, () => 450], [30, w => 300 + w % 5 * 120], [60, () => 333], [61, () => 333], [412, w => w % 40 ? 420 : 6000], [9800, () => 260]]){
  const d = drive(total, pace); let worst = 0, back = 0, t = 0, was = 0;
  for (let w = 1; w <= total; w++){ t += pace(w); const at = _.where(d.rec, t + 60).n; worst = Math.max(worst, Math.abs(at - w)); if (at < was) back++; was = at; }
  check(`${total} words: it is where I was then, within a sixtieth of the way`, worst <= Math.ceil(total / 60) + 1, worst); check(`${total} words: it never rolls back`, !back);
  check(`${total} words: home at the end, all of the way`, _.where(d.rec, d.t + 200).n === total && _.where(d.rec, d.t + 200).next === Infinity); check(`${total} words: small`, JSON.stringify(d.rec).length < 330, JSON.stringify(d.rec).length);
  let ask = 0, q = 0; while (q !== Infinity && ask < total + 5){ const x = _.where(d.rec, q + 1); if (x.next !== Infinity && x.next <= q){ ask = 1e9; break; } q = x.next; ask++; } check(`${total} words: it is asked again once a word at most`, ask <= total + 2, ask);
}
check("a rest in the middle is a rest again", (() => { const d = drive(30, w => w === 15 ? 9000 : 400).rec, a = _.where(d, 15 * 400 + 500).n; return a >= 14 && _.where(d, 15 * 400 + 5000).n <= 15; })());

// 2. which run is better
const R = (c, ms, x) => Object.assign({ c, n: 30, ms, at: 5, m: "a.a" }, x);
check("more right first, then faster", _.better(R(30, 9000), R(29, 4000)) && _.better(R(30, 8000), R(30, 9000)) && !_.better(R(30, 9000), R(30, 9000)) && !_.better(R(28, 100), R(30, 9000)));
check("nonsense out of an account is no run", [null, 5, "x", {}, R(0, 5), R(30, -1), R(30, 5, { m: "<b>" }), R(30, 5, { m: "" }), R(30, 5, { m: "a.".repeat(400) + "a" }), R("30", 5)].every(x => !_.fine(x)) && _.better(R(5, 5), { m: 3 }));
check("a name Firebase takes", !/[.#$\[\]\/]/.test(_.name("niv.2011/1:1#[x]$|h30")) && _.name("a_b") === "a_b" && _.name("x".repeat(500)).length <= 120);

// 3. one round after the other, on a pretend page
const page = (w, o) => { const s = { rk: "r1", t: 0, key: "niv_1", total: 30, start: 1000, ...o }; w.rrgRaceKey = () => s.rk; w.TPGhost._.page({ game: "fv", slow: 200, me: () => ({ avatarId: "koala", look: { ride: "v-glider" } }), paint(){ s.painted = (s.painted || 0) + 1; }, round: () => s.none ? null : { rk: s.rk, key: s.key, total: s.total, start: s.start, clock: () => s.start + s.t, late: true, drawn: s.drawn, verse: s.verse } }); return s; };
const signed = (w, uid, ref) => w.TPGhost._.who(() => uid ? { uid, db: ref } : { guest: true });
const me = [{ id: "solo", me: true, avatarId: "koala", look: { ride: "v-glider" }, p: 0 }], race = (w, s, rk, step, words = 30, o = {}) => { s.rk = rk; s.t = 0; const seen = [w.TPGhost.along(me).length]; for (let k = 1; k <= words; k++){ s.t += step; w.TPGhost.step(k); } return { t: w.TPGhost.over(Object.assign({ right: words, ms: s.t, n: words, home: true, ok: true }, o)), seen }; };
{ const store = {}, tab = {}, w = world(store, tab), g = w.TPGhost, s = page(w); signed(w, "");
  let r = race(w, s, "r1", 500); check("the first run: nobody beside me, and it is kept", r.seen[0] === 1 && r.t.first && !r.t.won && g.best("niv_1").ms === 15000); check("its words for it", g.lines(r.t)[0] === "gh.first");
  const kept = JSON.parse(store.tp_ghosts_guest).fv.niv_1; check("only times are kept, how I was dressed, and nothing else", Object.keys(kept).sort().join() === "a,at,c,h,l,m,ms,n" && /^[0-9a-z.]+$/.test(kept.m) && kept.a === "koala" && kept.l.ride === "v-glider", kept);
  s.rk = "r2"; s.t = 0; let rows = g.along(me); check("the second: a see-through me in front of the list, dressed as then", rows.length === 2 && rows[0].ghost === true && !rows[0].me && rows[0].id === "ghost" && rows[0].look.ride === "v-glider" && rows[1] === me[0]);
  s.t = 5100; rows = g.along(me); check("ten words on after five seconds, as then", Math.round(rows[0].p * 30) === 10, rows[0].p); s.t = 15050; check("home when I was home", g.along(me)[0].finished === true);
  check("a round somebody only opened keeps the best as it was", g.best("niv_1").ms === 15000);
  r = race(w, s, "r3", 400); check("faster: beaten, by how much, and it is the one to beat now", r.t.won && r.t.ms === -3000 && g.best("niv_1").ms === 12000 && g.lines(r.t)[0] === "gh.won");
  r = race(w, s, "r4", 450); check("slower: a kind word, and the best stays", !r.t.won && r.t.ms === 1500 && g.best("niv_1").ms === 12000 && g.lines(r.t)[0] === "gh.behind");
  r = race(w, s, "r5", 390, 30, { right: 28 }); check("faster, with two words fewer right: not better, and both are said", !r.t.won && r.t.words === -2 && /gh\.fewer/.test(g.lines(r.t)[1]) && /gh\.quick/.test(g.lines(r.t)[1]), g.lines(r.t));
  check("not whole, or handed in by the clock: no run", race(w, s, "r6", 300, 30, { ok: false }).t.counted === false && g.best("niv_1").ms === 12000);
  check("quicker than anybody can type: no run", race(w, s, "r7", 60).t.counted === false && g.best("niv_1").ms === 12000);
  check("told twice, it counts once", (race(w, s, "r8", 380), g.over({ right: 30, ms: 1, n: 30, ok: true }) === null));
  s.key = "other"; s.rk = "r9"; s.t = 0; check("other verses: nobody beside me", g.along(me).length === 1); s.key = "niv_1"; s.total = 31; s.rk = "r10"; check("nor on a road of another length", g.along(me).length === 1); s.total = 30;
  s.rk = "r11"; const ten = Array.from({ length: 10 }, (_x, i) => ({ id: "p" + i, me: !i, p: 0 })); check("ten on the road: no lane left", g.along(ten).length === 10); check("nine: there is", g.along(ten.slice(1).map((r, i) => ({ ...r, me: !i }))).length === 10);
  s.rk = "r12"; s.none = true; check("in a room with people: the rows as they came, and nothing written down", g.along(me) === me && (g.step(3), g.over({ right: 30, ms: 9000, ok: true }) === null)); s.none = false;
  // a refresh in the middle (alone with bots, alone.js): the same page's tab, a new page
  s.rk = "r13"; s.t = 0; g.along(me); for (let k = 1; k <= 12; k++){ s.t += 350; g.step(k); } const w2 = world(store, tab), s2 = page(w2, { rk: "r13", t: 5000 }); signed(w2, ""); check("after a refresh the race against the same run goes on", w2.TPGhost.along(me).length === 2 && Math.abs(w2.TPGhost.along(me)[0].p * 30 - 13) <= 1, w2.TPGhost.along(me)[0].p * 30); for (let k = 13; k <= 30; k++){ s2.t += 350; w2.TPGhost.step(k); } const t2 = w2.TPGhost.over({ right: 30, ms: s2.t, n: 30, home: true, ok: true }); check("and what was driven before counts", t2.won && w2.TPGhost.best("niv_1").ms === s2.t && _.where(w2.TPGhost.best("niv_1"), 12 * 350 + 80).n >= 11, t2);
  const w3 = world(store, {}), s3 = page(w3, { rk: "r14", t: 9000 }); signed(w3, ""); check("come back to without its beginning: raced, but never kept", w3.TPGhost.along(me).length === 2 && (w3.TPGhost.step(30), w3.TPGhost.over({ right: 30, ms: 9100, n: 30, ok: true, home: true }).counted === false));
}
{ // switched off
  const store = {}, w = world(store), g = w.TPGhost, s = page(w); let on = true; const as = () => ({ guest: true }); as.on = true; g._.who(as); race(w, s, "a", 500); as.on = false; s.rk = "b"; s.t = 0; check("switched off: nobody beside me, no lane, nothing for what is made ahead", g.along(me).length === 1 && !g.lane() && g.next(me) === me); const r = race(w, s, "c", 400); check("the best is still kept, for when it is switched on again", r.t.won && r.t.on === false && g.best("niv_1").ms === 12000); }
{ // verses that are drawn
  const w = world({}), g = w.TPGhost, s = page(w); signed(w, ""); check("no run yet: no lane is kept free", !g.lane()); race(w, s, "a", 500); s.start = 0; s.rk = "b"; s.key = ""; s.drawn = true; check("drawn verses: a lane is kept as soon as there is any run", g.lane() && g.next(me) === me); s.drawn = false; s.key = "new"; check("chosen verses without a run: none", !g.lane()); s.key = "niv_1"; check("with one: it is made ahead", g.lane() && g.next(me).length === 2); }

// 4. one account, two devices, a line that comes and goes
const cloud = {}, tidy = o => { for (const k in o) if (o[k] && typeof o[k] === "object"){ tidy(o[k]); if (!Object.keys(o[k]).length) delete o[k]; } return o; }, at = (p, v) => { const ks = p.split("/"); let a = cloud; ks.slice(0, -1).forEach(k => { a = a[k] = a[k] || {}; }); const l = ks[ks.length - 1]; if (v === undefined) return a[l] === undefined ? null : plain(a[l]); if (v === null) delete a[l]; else a[l] = plain(v); tidy(cloud); };
let ears = []; const tell = () => ears.forEach(e => { if (e.d.on) e.f({ val: () => at(e.p) }); });
const device = (store = {}) => { const w = world(store), d = { w, g: w.TPGhost, store, on: true, wait: [] }; const go = f => new Promise(yes => { const x = () => { f(); tell(); yes(); }; if (d.on) x(); else d.wait.push(x); });
  const db = { ref: p => ({ on: (k, f) => { ears.push({ d, p, f }); if (d.on) f({ val: () => at(p) }); return f; }, off: (k, f) => { ears = ears.filter(e => e.f !== f); }, transaction: f => go(() => { const v = f(at(p)); if (v !== undefined) at(p, v); }), remove: () => go(() => at(p, null)), set: v => go(() => at(p, v)) }) };
  d.s = page(w); d.sign = uid => d.g._.who(() => uid ? { uid, db } : { guest: true }); d.back = () => { d.on = true; d.wait.splice(0).forEach(f => f()); tell(); }; d.close = () => { ears = ears.filter(e => e.d !== d); d.wait = []; return device(store); }; d.race = (step, key) => { if (key) d.s.key = key; return race(w, d.s, "k" + Math.random(), step); }; return d; };
const tick = () => new Promise(r => setImmediate(r)), P = "users/u1/ghosts/fv/niv_1";
(async () => {
  let a = device(), b = device(); a.sign(""); a.race(500); check("a guest's run is on the device", !Object.keys(cloud).length && !!a.store.tp_ghosts_guest);
  a.sign("u1"); await tick(); await tick(); check("at sign-up it goes along", at(P) && at(P).ms === 15000 && !a.store.tp_ghosts_guest, cloud); b.sign("u1"); await tick(); check("the other device races against it", b.g.best("niv_1").ms === 15000);
  a.on = b.on = false; a.race(400); b.race(450); check("without a line it counts here at once", a.g.best("niv_1").ms === 12000 && b.g.best("niv_1").ms === 13500); a.back(); await tick(); b.back(); await tick(); await tick(); check("the better one stays, though it came first", at(P).ms === 12000 && b.g.best("niv_1").ms === 12000 && a.g.best("niv_1").ms === 12000, at(P)); check("nothing waits any more", !Object.keys({ ...a.store, ...b.store }).some(k => /due/.test(k)));
  a.on = false; a.race(300); a = a.close(); a.sign("u1"); await tick(); await tick(); check("a page closed before it was sent sends it the next time", at(P).ms === 9000, at(P));
  for (let i = 0; i < 45; i++){ a.race(500, "v" + i); at("users/u1/ghosts/fv/v" + i, { ...at("users/u1/ghosts/fv/v" + i), at: 1000 + i }); tell(); await tick(); await tick(); } const left = Object.keys(at("users/u1/ghosts").fv); check("the newest forty of a game stay, in the account too", left.length <= a.g.KEEP + 1 && left.includes("v44") && !left.includes("v0"), left.length); check("all of them together weigh a few kilobytes", JSON.stringify(at("users/u1/ghosts")).length < 16000, JSON.stringify(at("users/u1/ghosts")).length);
  const c = device(); at("users/u2/ghosts", { fv: { niv_1: { m: "<img onerror=1>", c: 99, n: 30, ms: 1 }, x: 7 }, 3: null }); c.sign("u2"); await tick(); check("nonsense in an account is nobody to race against", c.g.best("niv_1") === null && c.race(500).t.first === true);

  // the badge "Put on the new self!": five wins worth counting, the same first verse once a day, from any device
  { const T0 = { c: 24, n: 24, ms: 24 * 600 }, R = (o, w, ko) => a.g._.real({ ...T0, ...o }, { ...T0, ...w }, ko); a = device();
    check("a win counts against a real run", R({ ms: 24 * 500 }, {}) && R({}, { c: 15 }) && R({ ms: 24 * 400 }, {})); check("not against one gone slowly on purpose, nor one with hardly a word right", !R({ ms: 24 * 300 }, {}) && !R({}, { c: 11 }));
    check("nor on a short verse; the Korean Bible has fewer words", !R({ n: 19, c: 19 }, { n: 19, c: 19 }) && R({ n: 12, c: 12 }, { n: 12, c: 12 }, true) && !R({ n: 11, c: 11 }, { n: 11, c: 11 }, true));
    const W = "users/u3/ghosts/won", beat = (d, v) => { d.s.verse = "3-" + v; d.race(500, "b" + v); return d.race(400, "b" + v).t.badge; };
    a.sign(""); let r = beat(a, 1); check("a guest's win counts, and says how far along", r && r.n === 1 && r.t === 5, r); check("the same verse again on the same day doesn't", a.race(350).t.won && a.race(330).t.badge === null); a.sign("u3"); await tick(); await tick(); await tick(); check("it goes along at sign-up", Object.keys(at(W) || {}).length === 1, at(W));
    b = device(); b.sign("u3"); await tick(); r = beat(b, 2); await tick(); check("the other device counts on", r && r.n === 2 && Object.keys(at(W)).length === 2, r); await tick(); r = beat(a, 3); check("and the first one after it", r && r.n === 3, r);
    a.on = false; r = beat(a, 4); check("without a line it counts here", r && r.n === 4 && Object.keys(at(W)).length === 3); a = a.close(); a.sign("u3"); await tick(); await tick(); check("and is sent the next time", Object.keys(at(W)).length === 4, at(W));
    let got = 0; a.w.RRG = { achievements: {}, t: k => k, unlockAchievement: () => { got++; } }; r = beat(a, 5); await tick(); check("the fifth fills it, and earns it", got > 0 && r && r.n === 5 && Object.keys(at(W)).length === 5, r); check("only numbers of when, by day and verse", Object.entries(at(W)).every(([k, v]) => /^\d{8}_\d+-\d+$/.test(k) && typeof v === "number"), at(W)); a.close(); b.close(); }

  // 5. in the pages
  const fv = read("fast-victorious.html"), st = read("stamp.html"), bar = read("race-bar.js"), three = read("race3d.js"), app = read("app-common.js");
  for (const [f, s] of [["F&V", fv], ["Stamp", st]]){ check(f + ": the switch, the card, the files", /id="soloGhost" checked/.test(s) && /data-ghost-card role="status" hidden/.test(s) && /<script src="ghost\.js\?v=/.test(s) && /href="ghost\.css\?v=/.test(s)); check(f + ": only whoever is alone has a round to race", /if \(mpState\.active && !\(mpState\.alone && room\)\) return null;/.test(s)); check(f + ": loaded before the page's own script asks for it", s.indexOf('src="ghost.js') > s.indexOf('src="race-bar.js')); }
  check("only the round's own page writes it: nothing of it goes into a room", !/roomRef|rooms\//.test(read("ghost.js").replace(/\/\*[\s\S]*?\*\//g, "")));
  check("it makes no sound and leaves no trace in the 3D race", /if \(!this\.ghost\) SOUND\.finish/.test(three) && /&& !this\.ghost\) SOUND\.launch/.test(three) && /&& !this\.ghost && !\(this\.V/.test(three) && /if \(this\.ghost\) return;/.test(three) && /c !== me && !c\.ghost/.test(three)); check("no crown, no zoom, no words about it when bots race", /if \(r\.ghost\) return; if \(!leader/.test(bar) && /if \(!r\.ghost && RB_SLOTS/.test(bar) && /own \|\| !r\.ghost/.test(bar)); check("whoever looks along the race sees racers only", (bar.match(/RaceWatch\.paint\(shell, racers, total\)/g) || []).length === 2);
  check("nobody loses the 3D race for it", /warmed === fieldSig\(real\(rows\)\)/.test(three) && /plain = true; return; } if \(SHADE\.on\)/.test(three));
  const keys = [...app.matchAll(/"(gh\.[a-zA-Z]+)":\s*\{ en: "([^"]+)", ko: "([^"]+)"/g)]; check("every word in both languages, with the same gaps", keys.length >= 18 && keys.every(k => (k[2].match(/\{\w+\}/g) || []).sort().join() === (k[3].match(/\{\w+\}/g) || []).sort().join())); check("one name everywhere, and no spirits", keys.every(k => !/ghost|spirit|유령|귀신/i.test(k[2] + k[3])) && !/>[^<]*[Gg]host[^<]*</.test((fv + st).replace(/<!--[\s\S]*?-->|<script[\s\S]*?<\/script>/g, "")));
  check("the reset before Live clears them, on the device too", /"ghosts"/.test(read("tests/check-v22000.js")) && /tp_ghosts/.test(read("fresh.js"))); check("what a person leaves behind on a shared device is sorted", /tp_ghosts/.test(read("leave-seat.js")) || /tp_ghosts\|/.test(read("ghost.js")));
  console.log(`check-v2-ghost: ${n - bad}/${n}`); process.exit(bad ? 1 : 0);
})();
