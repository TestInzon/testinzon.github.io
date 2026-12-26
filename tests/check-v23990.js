// check-v23990 — the day's shells come by themselves (the owner, 26 Dec 2026: "Maybe shells can be automatically collected when
// they open up 13 pages in case they forget to like click on the notification and press collect", "it flies over to their
// shells area", "increases the shells like one by one").
// Fails if:
//   · a gift waits for a press again, anywhere, or a dot or a sign asks for one;
//   · it is taken before the account's own data has come, on a page nobody looks at, in a round, or twice;
//   · the very first one, which brings a pop-up, comes into a game;
//   · it was taken, the page was left before it was shown, and the next page says nothing;
//   · a guest's shells are lost when they sign in to an account that has some, or any of them counts twice.
// How it looks: tests/bell.mjs.   node tests/check-v23990.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; console.log((ok ? "PASS  " : "FAIL  ") + n + (ok || x === undefined ? "" : " " + JSON.stringify(x).slice(0, 400))); };
require(path.join(root, "shells.js")); const C = globalThis.TPShellsCore, P = C.P, D = 86400000, H = 3600000, T0 = Date.UTC(2026, 11, 28, 1), at = t => ({ now: t, day: C.dayNo(t, -660), stamp: t }), day = at(T0).day, all = C.balance;

// 1. A guest signs in to an account that has shells of its own
{
  const account = x => Object.assign({ purse: { earned: 500, spent: 100, today: 0, dayAt: T0 - 2 * D }, told: 1 }, x), play = evs => evs.reduce((h, e) => (C.apply(h, e, at(T0)) || { h }).h, { born: 5 }), round = k => ({ type: "round", key: k, pct: 100, words: 50 });
  const bring = (a, g) => C.apply(a, { type: "guest", n: all(g), house: g }, at(T0 + H)), g = play([{ type: "gift" }, round("a"), { type: "verses", verses: ["1:1", "1:2"] }]), r = bring(account(), g);
  check("everything the guest earned comes along, but no second welcome", r.got === all(g) - P.welcome && all(r.h) === 400 + r.got, [r.got, all(g)]);
  check("the same guest only once", bring(r.h, g) === null); check("another one again", bring(r.h, Object.assign({}, g, { born: 6 })) !== null);
  const had = account({ gift: { n: 3, k: day, at: T0, a: 8 } }), r2 = bring(had, g); check("today's gift isn't paid twice, the days in a row stay the account's", r2.got === all(g) - P.welcome - 2 * P.gift[0] && r2.h.gift.n === 3 && r2.h.gift.k === day, r2.h.gift);
  const y = account({ gift: { n: 3, k: day - 1, at: T0 - D, a: 8 } }), r3 = bring(y, g); check("a gift the guest had closes the account's for today, one step on", r3.h.gift.k === day && r3.h.gift.n === 4 && !C.giftNow(r3.h, at(T0 + 9 * H)).open, r3.h.gift);
  const v = account({ v: { 1: 1 } }), r4 = bring(v, g); check("a verse the account was paid for doesn't count", r4.got === all(g) - P.welcome - P.verse && r4.h.v[1] === 3, r4.h.v);
  const s = account({ day: { k: day, solo: P.soloDay } }), r5 = bring(s, g); check("rounds alone: no more than a day allows", r5.got === all(g) - P.welcome - P.solo && r5.h.day.solo === P.soloDay + 1, r5.got);
  const rich = Object.assign({}, g, { purse: { earned: 99999, spent: 0 } }); check("never more than a day's worth", bring(account(), rich).got === P.dayCap);
  const only = bring(account({ gift: { n: 0, k: day, at: T0, a: 5 } }), play([{ type: "gift" }])); check("nothing new: nothing paid, nothing broken", only.got === 0 && !only.parts.length && all(only.h) === 400);
}

// 2. The page
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const page = o => {   // o: { house, quiet, hidden, room, pill, answer, session }
    const listeners = {}, made = [], store = o.store || {}, session = o.session || {}, st = o; st.paid = 0;
    const el = () => ({ style: { setProperty(){} }, innerHTML: "", children: [], className: "", offsetWidth: 100, offsetHeight: 40, classList: { contains: () => false, add(){}, remove(){} }, getAttribute: () => "en", setAttribute(){}, removeAttribute(){}, addEventListener(){}, appendChild(){}, remove(){}, closest: () => null, contains: () => false, getClientRects: () => [1], getBoundingClientRect: () => ({ left: 0, top: 0, right: 100, bottom: 50, width: 100, height: 40 }), querySelector: () => el(), querySelectorAll: () => [], firstChild: null });
    const doc = { documentElement: el(), body: Object.assign(el(), { appendChild(e){ made.push(e.className || e.id); } }), addEventListener(k, f){ (listeners[k] = listeners[k] || []).push(f); }, querySelectorAll: () => [], querySelector: () => null, createElement: () => { const e = el(); e.firstChild = el(); return e; }, elementsFromPoint: () => [], getElementById: id => id === "profileChipBtn" && st.pill !== false ? el() : null, get hidden(){ return !!st.hidden; } };
    const mem = s => ({ getItem: k => k in s ? s[k] : null, setItem: (k, v) => { s[k] = String(v); }, removeItem: k => { delete s[k]; } });
    const w = { document: doc, location: { hostname: "x", pathname: o.at || "/home.html" }, localStorage: mem(store), sessionStorage: mem(session), innerWidth: 390, innerHeight: 800, setTimeout: (f, ms) => setTimeout(f, ms / 20), clearTimeout, setInterval: (f, ms) => { const t = setInterval(f, ms / 100); t.unref(); return t; }, clearInterval, Date, JSON, Math, Promise, console, fetch: () => Promise.resolve({ headers: { get: () => new Date().toUTCString() } }), TPBell: { quiet: () => !!st.quiet }, Element: function(){} };
    w.window = w; w.globalThis = w; if (o.room) w.mpState = { roomCode: "ABC" };
    const ref = { transaction(fn){ const next = fn(st.house ? JSON.parse(JSON.stringify(st.house)) : null); if (next){ st.paid++; st.house = JSON.parse(JSON.stringify(next, (k, v) => v && v[".sv"] ? Date.now() : v)); } return Promise.resolve({ committed: !!next, snapshot: { val: () => st.house } }); } };
    w.RRG = { user: o.guest ? null : { uid: "me" }, _authResolved: true, _db: { ref: () => ref }, serverNow: () => Date.now(), _serverOffsetMs: 0, friends: {}, identity: () => ({ avatarId: "koala", guest: !!o.guest }) };
    vm.createContext(w); if (o.room) vm.runInContext("var mpState = { roomCode: 'ABC' };", w); vm.runInContext(read("shells.js"), w); (listeners.DOMContentLoaded || []).forEach(f => f());
    return Object.assign(st, { T: w.TPShells, made, session, store, w, look(){ (listeners.visibilitychange || []).forEach(f => f()); } });
  };
  const today = () => C.dayNo(Date.now(), new Date().getTimezoneOffset()), house = (x = {}) => Object.assign({ purse: { earned: 100, spent: 0, today: 0, dayAt: 1 }, told: 1, gift: { n: 2, k: today() - 1, at: 1, a: 7 } }, x), taken = p => !!p.house && !!p.house.gift && p.house.gift.k === today();
  let p = page({ house: house(), store: { "tp_house|me": JSON.stringify(house()) } }); await sleep(300); check("not from what the device remembers: it waits for the account's own data", p.paid === 0);
  p.T.hear("me", p.house); await sleep(300); check("then it comes by itself, once, one step on", p.paid === 1 && taken(p) && p.house.gift.n === 3 && all(p.house) === 108, p.house); check("...and shows itself", p.made.includes("sh-token"), p.made); check("...and nothing is left to show", !p.session.tp_shells_unseen); await sleep(300); check("nothing more that day", p.paid === 1);
  p = page({ house: house(), quiet: true }); p.T.hear("me", p.house); await sleep(300); check("not in a round", p.paid === 0); p.quiet = false; await sleep(300); check("but as soon as it is over", p.paid === 1 && taken(p));
  p = page({ house: house(), hidden: true }); p.T.hear("me", p.house); await sleep(300); check("not on a page nobody looks at", p.paid === 0); p.hidden = false; p.look(); await sleep(300); check("but when they come back to it", p.paid === 1);
  p = page({ house: house(), pill: false }); p.T.hear("me", p.house); await sleep(250); check("not on a page without the count's home (sign-in)", p.paid === 0);
  p = page({ house: null, at: "/stamp.html" }); p.T.hear("me", p.house); await sleep(300); check("the very first one, with its pop-up, never comes into a game", p.paid === 0);
  p = page({ house: house(), room: true, at: "/stamp.html" }); p.T.hear("me", p.house); await sleep(300); check("later ones do, in a lobby", p.paid === 1);
  p = page({ house: null }); p.T.hear("me", null); await sleep(300); check("a new account gets its first with the welcome", p.paid >= 1 && all(p.house) === P.gift[0] + P.welcome && !p.made.includes("sh-token"), [p.house, p.made]);
  p = page({ guest: true }); await sleep(400); const g = JSON.parse(p.store.tp_house_guest || "{}"); check("a guest gets it too", all(g) === P.gift[0] + P.welcome, g);
  p = page({ house: house({ gift: { n: 3, k: today(), at: Date.now(), a: 8 }, purse: { earned: 108, spent: 0, today: 8, dayAt: Date.now() } }), session: { tp_shells_unseen: JSON.stringify({ who: "me", at: Date.now(), from: 100, to: 108, gift: 8 }) } }); p.T.hear("me", p.house); await sleep(300); check("taken on a page that was left at once: the next one shows it", p.paid === 0 && p.made.includes("sh-token"), p.made);
  p = page({ house: house({ gift: { n: 3, k: today(), at: Date.now(), a: 8 } }), session: { tp_shells_unseen: JSON.stringify({ who: "you", at: Date.now(), from: 100, to: 108, gift: 8 }) } }); p.T.hear("me", p.house); await sleep(300); check("but nobody else's", !p.made.includes("sh-token") && !p.session.tp_shells_unseen);
  p = page({ house: house({ gift: { n: 3, k: today(), at: 1, a: 8 } }) }); p.T.hear("me", p.house); await sleep(200); check("today's is there already", p.paid === 0); p.house.gift.k--; p.T.hear("me", p.house); await sleep(300); check("a new day under an open page", p.paid === 1);

  // 3. No press, no sign that asks for one
  const files = fs.readdirSync(root).filter(f => /\.(js|css|html)$/.test(f)), old = files.filter(f => /data-shells-get|data-gift\b|bell-get|gGet/.test(read(f))); check("no button to collect, no sign that one waits", !old.length, old);
  const sh = read("shells.js"), h8 = (sh.match(/h8n: \{ en: "([^"]*)", ko: "([^"]*)"/) || []); check("\"How shells work\" says so, in both languages", /by themselves/.test(h8[1]) && /저절로/.test(h8[2]), h8.slice(1)); check("the bell's row too", /gWait: \{ en: "[^"]+themselves[^"]*", ko: "[^"]*저절로/.test(sh));
  check("what flies can't be pressed", /\.sh-token, \.sh-fly\{[^}]*pointer-events:none/.test(read("shells.css")));
  console.log(`check-v23990: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e && e.stack || e)); process.exit(1); });
