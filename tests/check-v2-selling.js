// Selling at the merchants (merchant.js, shells.js): half of what was paid, only what shells can buy again, never twice, never lost.   node tests/check-v2-selling.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let ok = 0, bad = 0; const check = (n, c, more) => { c ? ok++ : (bad++, console.log("FAIL " + n + (more === undefined ? "" : "  " + JSON.stringify(more)))); };
require(path.join(root, "shells.js")); const C = Object.assign({}, globalThis.TPShellsCore), P = C.P, BAG = C.BAG, IDS = Object.keys(C.ACC), num = v => v || 0; C.buyCore = C.buy; Object.assign(C.WORLD, C.SOON);      // those waiting for their places, too: the same rules hold for them
const bal = h => C.balance(h), rich = (n, o) => Object.assign({ purse: { earned: n, spent: 0, today: 0, dayAt: 1 } }, o), now = 1798460000000, day = Math.floor(now / 864e5), at = { now, day, stamp: now };

// every accessory there is, bought and sold
for (const id of IDS) for (const p of C.pieces(id)){ const it = "a-" + id + "-" + p, h = C.buyCore(rich(500), it), s = C.sellCore(h, it);
  if (!(s && s.got === C.price(it) / 2 && bal(s.h) === 500 - C.price(it) / 2 && !s.h.owned[it])) check("sold for half: " + it, false, s); else ok++; }
const W = Object.keys(C.WORLD);
for (const w of W){ const it = "w-" + w, cost = C.WORLD[w][1];
  if (cost){ const s = C.sellCore(C.buyCore(rich(500), it), it); check(it + " for half", s && s.got === cost / 2 && bal(s.h) === 500 - cost / 2); }
  else check(it + " was earned and is never for sale", C.sellCore(rich(0, { owned: { [it]: 1 } }), it) === null && C.sellCore(rich(0, { owned: { [it]: 160 } }), it) === null && !C.goods({ owned: { [it]: 1 } }, "koala").length); }
check("25 pieces of the world are earned, 17 can be bought and sold", W.filter(w => !C.WORLD[w][1]).length === 25 && W.filter(w => C.WORLD[w][1]).length === 17);
// by how it was got: a piece that costs shells but was given is worth nothing back, and so is anything unknown
check("given, not bought", C.sellCore(rich(0, { owned: { "w-pumpkin": 1 } }), "w-pumpkin") === null);
check("what was really paid counts, not today's price", C.sellCore(rich(200, { purse: { earned: 200, spent: 90 }, owned: { "w-pumpkin": 90 } }), "w-pumpkin").got === 45 && C.sellCore({ purse: { earned: 200, spent: 75 }, owned: { "w-pumpkin": 75 } }, "w-pumpkin").got === 37);
for (const it of ["v-glider", "h-beanbag", "p-car-mint", "c-koala-sky", "a-koala-nothing", "a-nobody-crown", "w-constructor", "", "constructor", null]) check("not for sale: " + it, C.sellCore(rich(0, { owned: { "v-glider": 1200, "h-beanbag": 80, "p-car-mint": 60, "c-koala-sky": 40, "a-koala-nothing": 120, "a-nobody-crown": 120, "w-constructor": 120, constructor: 100 } }), it) === null);
check("not owned, or an empty house", C.sellCore(rich(9), "a-koala-crown") === null && C.sellCore({}, "a-koala-crown") === null && C.sellCore(null, "a-koala-crown") === null);
// twice: the second page finds nothing
{ const h = C.buyCore(rich(300), "a-koala-crown"), a = C.sellCore(h, "a-koala-crown"); check("a sale never pays twice", a && C.sellCore(a.h, "a-koala-crown") === null); check("the house handed in is left as it was", h.owned["a-koala-crown"] === C.ACC_PRICE && h.purse.spent === C.ACC_PRICE);
  let x = rich(1000), n = 0; for (let i = 0; i < 20; i++){ const b = C.buyCore(x, "a-koala-crown"); if (!b) break; x = C.sellCore(b, "a-koala-crown").h; n++; } check("buying and selling round and round only costs", bal(x) === 1000 - C.ACC_PRICE / 2 * n && n === 20 && x.purse.earned === 1000, [bal(x), n]); }
// The accessories went from 120 to 80 (the owner's yes, 29 Dec 2026): the 40 come back, once, in whatever order somebody buys, sells and comes back, and nobody gains a shell by it
{ const A = IDS.flatMap(id => C.pieces(id).map(p => "a-" + id + "-" + p)), WAS = 120, back = WAS - C.ACC_PRICE, old = it => ({ purse: { earned: 1000, spent: WAS + 160, today: 0, dayAt: 1 }, owned: { [it]: WAS, "w-pumpkin": 160 }, worn: { [it.split("-")[1]]: { acc: { [it.split("-")[2]]: "own" } } } });
  check("80 of them, each for 80", A.length === 80 && A.every(it => C.price(it) === 80));
  check("the 40 come back once, it stays on, and nothing else changes", A.every(it => { const h = old(it), r = C.evenOut(h); return r.got === back && bal(r.h) === bal(h) + back && r.h.purse.earned === 1000 && r.h.owned[it] === 80 && r.h.owned["w-pumpkin"] === 160 && JSON.stringify(r.h.worn) === JSON.stringify(h.worn) && h.owned[it] === WAS && C.evenOut(r.h) === null; }));
  check("sold before they came back: the 40 and half of today's price, as after it", A.every(it => { const h = old(it), a = C.sellCore(h, it), b = C.sellCore(C.evenOut(h).h, it); return a.got === 40 && C.halfOf(h, it) === 40 && JSON.stringify(a.h) === JSON.stringify(b.h) && bal(a.h) === bal(h) + back + 40; }));
  check("bought today, or given: nothing comes back", A.every(it => C.evenOut(C.buyCore(rich(80), it)) === null && C.evenOut({ owned: { [it]: 1 } }) === null) && C.buyCore(rich(79), A[0]) === null);
  check("a piece of the world keeps its price and what was paid for it", C.price("w-bunting") === 120 && C.evenOut({ owned: { "w-bunting": 120, "w-pumpkin": 160, "h-bath": 160, "v-glider": 1200, "p-car-mint": 60, "c-koala-sky": 40 } }) === null);
  const all = A.concat(IDS.flatMap(id => C.SKINS[id].slice(1).map(s => "s-" + id + "-" + s)), ["w-pumpkin", "w-bunting"]), worth = h => bal(h) + Object.values(h.owned || {}).reduce((a, b) => a + b, 0), dear = it => it[0] === "a" ? WAS : it[0] === "s" ? 2 * C.price(it) : C.price(it);
  let h = rich(2000), top = true, seed = 11, did = [0, 0, 0, 0]; const rnd = n => (seed = seed * 48271 % 2147483647) % n;
  for (let i = 0; i < 40000; i++){ const x = all[rnd(all.length)], mine = Object.keys(h.owned || {}), k = rnd(4), g = k === 0 ? C.buyCore(h, x) : k === 1 ? (C.sellCore(h, mine.length ? mine[rnd(mine.length)] : x) || {}).h : k === 2 ? (C.evenOut(h) || {}).h : !(h.owned || {})[x] && bal(h) >= dear(x) ? (q => { q.purse.spent += dear(x) - C.price(x); q.owned[x] = dear(x); return q; })(C.buyCore(h, x)) : null;
    if (g){ did[k]++; if (worth(g) > worth(h) || bal(g) < 0 || g.purse.spent < 0 || !Number.isInteger(bal(g))) top = false; h = g; } if (bal(h) < 200) h = rich(2000); }
  check("40,000 random buys at both prices, sales and refunds: never a shell gained", top && did.every(n => n > 500), did); }
// worn: it comes off, everything else stays
{ let h = rich(2000); for (const i of ["a-koala-crown", "a-koala-moon", "w-pumpkin", "c-koala-sky"]) h = C.buyCore(h, i);
  h.worn = { koala: { col: "sky", acc: { crown: "sky", moon: "own" } }, magpie: { acc: { pumpkin: "own" } }, dolphin: { off: 1, acc: { pumpkin: "own" } } };
  let s = C.sellCore(h, "a-koala-crown").h; check("it comes off, the rest stays on", JSON.stringify(s.worn.koala) === '{"col":"sky","acc":{"moon":"own"}}', s.worn.koala);
  s = C.sellCore(h, "w-pumpkin").h; check("off everybody who had it on", C.wearers(h, "w-pumpkin").join() === "dolphin,magpie" && !s.worn.magpie && JSON.stringify(s.worn.dolphin) === '{"off":1}', s.worn);
  check("and the look others see", !JSON.stringify(C.lookOf(s, "magpie")).includes("pumpkin")); }
// the list: one's own first; only what brings something
{ const h = { owned: { "w-pumpkin": 160, "a-dolphin-coral": 120, "a-koala-crown": 120, "w-sheaf": 1, "v-glider": 1200 } }; check("the list", JSON.stringify(C.goods(h, "koala")) === '[["a-koala-crown",40],["w-pumpkin",80],["a-dolphin-coral",40]]', C.goods(h, "koala")); check("an empty one", !C.goods({}, "koala").length && !C.goods(null, "koala").length); }
// everything stays whole
{ let whole = true; for (const n of [35, 41, 121, 1199]) for (const it of ["a-koala-crown", "w-pumpkin"]){ const b = C.buyCore(rich(n + 160), it), s = b && C.sellCore(b, it); whole = whole && s && [s.h.purse.earned, s.h.purse.spent, s.got].every(Number.isInteger) && s.h.purse.spent >= 0; } check("whole shells", whole); }

// ── the bag of fish ──
const fish = (h, k, o) => C.apply(h, Object.assign({ type: "fish", key: k, f: "ribbon" }, o), at), sale = (h, k) => C.apply(h, { type: "sell", key: k }, at), was = BAG.on, bagOf = h => { const F = (h || {}).fish || {}; return { n: C.bagN(F), w: F.w || 0, sorts: F.b || {} }; };
BAG.on = false; check("switched off, a fish is paid for at once", bal(fish(rich(0), "a|1").h) === P.fish);
BAG.on = true;
{ let h = rich(0), r; for (let i = 0; i < P.fishDay; i++){ r = fish(h, "k|" + i, { f: i % 2 ? "ribbon" : "coral", boat: i === 0 }); h = r.h; }
  check("ten fish, one of them from a boat", bagOf(h).n === 10 && bagOf(h).w === 60 - P.driver && bagOf(h).sorts.coral === 5 && bal(h) === 0 && r.kept === P.fish, bagOf(h));
  check("an eleventh stays in the water, and the same line twice is one fish", fish(h, "k|x") === null && fish(fish(rich(0), "a|1").h, "a|1") === null);
  const s = sale(h, "s1"); check("one sale empties the bag and pays for all", s.got === 59 && bal(s.h) === 59 && bagOf(s.h).n === 0 && s.h.fish.n === 10 && s.h.fish.s.coral === 5, s);
  check("sold once: another page, another device, the same line sent again", sale(s.h, "s2") === null && sale(s.h, "s1") === null);
  check("switched back, what is in the bag can still be sold", (BAG.on = false, sale(h, "s9").got === 59)); BAG.on = true; }
check("an empty bag sells nothing", sale(rich(5), "s1") === null && sale({}, "s1") === null);
{ const h = fish(rich(0, { purse: { earned: 900, spent: 0, today: P.dayCap, dayAt: now } }), "a|1").h, s = sale(h, "s1"); check("a day that is full owes the shells, none are lost", s.got === 0 && s.h.owe === P.fish); }
// a guest who signs in brings the bag along, and no more fish than a day has
{ const g = n => { let h = { purse: { earned: P.welcome, spent: 0, today: 0, dayAt: now }, born: 5 }; for (let i = 0; i < n; i++) h = fish(h, "g|" + i).h; return h; }, join = (h, n) => { const G = g(n); return C.apply(h, { type: "guest", house: G, n: bal(G) }, at); };
  let a = rich(0); for (let i = 0; i < 4; i++) a = fish(a, "a|" + i).h; let j = join(a, 8);
  check("4 and 8 make 10", j && bagOf(j.h).n === 10 && bagOf(j.h).w === 60 && j.h.day.fish === 10 && j.got === 0, j && [bagOf(j.h), j.h.day.fish, j.got]);
  j = join(rich(0), 3); check("3 come along", bagOf(j.h).n === 3 && bagOf(j.h).w === 18 && j.h.fish.n === 3, j.h.fish);
  j = join(rich(0), 0); check("no fish, no bag", !j || !j.h.fish); }
BAG.on = was;
console.log(ok + " ok, " + bad + " failed"); process.exit(bad ? 1 : 0);
