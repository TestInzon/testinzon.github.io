// check-v2-bell-calls (v2.665.0): the bell calls once when a person does (the owner, 28 Dec 2026: "Notification bell isn't noticed easily especially when
// someone waves at you. Maybe make the notification bell animate at first time receiving the wave while I am actively using the site"). Fails if:
//   · a wave, a friend request or an invite that comes while somebody is here doesn't call, or shells, reviews or an achievement do;
//   · it calls again on the next page, tab or device, or for what came while they were away;
//   · Origin doesn't know of waves; it talks over a round, an open window or typing; Busy, less motion or Graphics at Low are passed over;
//   · its words are missing in one language.   In a browser: tests/calls.mjs.   node tests/check-v2-bell-calls.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"), bell = read("bell.js");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; if (!ok) console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x).slice(0, 300))); };
require(path.join(root, "bell.js")); const C = globalThis.TPBellCore, T = 1.8e12, MIN = 60000, k = C.key;
const S = o => Object.assign({ now: T, day: 20000, account: true, invites: {}, requests: {}, waves: {}, ach: {}, told: {}, gift: null, due: 0, seen: {} }, o);
const go = (o, s) => { const l = C.items(S(o)), r = C.calls(l, Object.assign({ seen: o.seen || {}, said: {}, came: {}, from: T - 10 * MIN }, s)); return { loud: r.loud.map(i => i.kind), soft: r.soft.map(i => i.kind) }; };
const now = { waves: { a: { ts: T - 1000, name: "Joy" } } }, all = { waves: now.waves, requests: { b: { ts: T - 1000, name: "Ben" } }, invites: { QWER: { ts: T - 1000, from: "Mina", game: "stamp" } } };
check("a wave that comes while I am here calls", go(now).loud.join() === "wave", go(now));
check("a friend request and an invite call too", go(all).loud.sort().join() === "invite,request,wave", go(all));
const w = k("w", "a", T - 1000);
check("told on this device: not again", !go(now, { said: { [w]: 1 } }).loud.length && !go(now, { said: { [w]: 1 } }).soft.length);
check("told on another device: not again, though it is still new", !go({ ...now, seen: { ["n:" + w]: 1 } }).loud.length && !go({ ...now, seen: { ["n:" + w]: 1 } }).soft.length && C.count(C.items(S({ ...now, seen: { ["n:" + w]: 1 } }))).any);
check("seen already: nothing", !go({ ...now, seen: { [w]: 1 } }).loud.length);
const old = { waves: { a: { ts: T - 60 * MIN, name: "Joy" } } }; check("came while away: only the small movement", go(old).soft.join() === "wave" && !go(old).loud.length, go(old));
check("a clock that runs behind on the sender's side: what this page didn't know at first calls", go({ requests: { b: { ts: T - 90 * MIN, name: "Ben" } } }, { came: { [k("f", "b", T - 90 * MIN)]: 1 } }).loud.join() === "request");
const rest = go({ due: 3, gift: { n: 5 }, ach: { x: { ts: T - 1000, program: "stamp" } } }); check("reviews, shells and achievements never call", !rest.loud.length && rest.soft.sort().join() === "badges,review", rest);
// what is kept
const m = (seen, add, l) => C.marks(seen, C.items(S(l)), add, { w: true });
check("the note that it was told goes once it was seen", m({ ["n:" + w]: 1 }, [w], now)["n:" + w] === null && m({ ["n:" + w]: 1 }, [w], now)[w] === 1);
check("and stays while it is new", !("n:" + w in m({ ["n:" + w]: 1 }, [], now))); check("and goes with its wave", m({ ["n:" + w]: 1 }, [], {})["n:" + w] === null);
// the page part
const cut = (a, b) => bell.slice(bell.indexOf(a), bell.indexOf(b, bell.indexOf(a))), part = cut("// ── Somebody calls", "// ── The list ──"), ready = cut("function ready()", "\n");
check("it waits for a round, a window, typing, and until somebody is there", ["quiet()", "plain()", "TPShells.taken()", "typedAt", "acted", "document.hidden"].every(x => ready.includes(x)), ready);
check("what takes the player is said by shells.js", /taken: taken/.test(read("shells.js")) && /rv-open/.test(read("shells.js").match(/function taken\(\)\{.*/)[0]) && /data-wh=round/.test(read("shells.js").match(/function taken\(\)\{.*/)[0]));
check("the first device to write the mark tells it, the others don't", /transaction\(function\(v\)\{ return v \? undefined : 1; \}/.test(part) && /if \(!mine /.test(part));
check("Busy: no ring, no line", /=== "busy"/.test(part) && /if \(busy \|\| many\) return swing\(true\);/.test(part)); check("less motion and Graphics at Low: nothing moves", /still\(\) \|\| .*gfx-low/.test(part) && /if \(calmly\(\)\) return;/.test(part));
check("it rings with the bell's own recording, nothing else", (part.match(/TPSfx\.play\("(\w+)"\)/g) || []).join() === 'TPSfx.play("bell")');
check("the line never takes the focus", !/\.focus\(/.test(part) && /tabindex="-1"/.test(part) && /role", "status"/.test(part));
const o = read("origin.html"), use = o.slice(o.indexOf("TPBell.use({"), o.indexOf("TPBell.use({") + 2600); check("Origin hands the bell its waves", /waves: function\(\)/.test(use) && /info\.waved = /.test(o)); check("and a press there leads to the friend's garage", /house\.html#visit/.test(bell));
["waves", "wavesN", "asks", "asksN", "newsN"].forEach(n => { const t = bell.match(new RegExp("\\b" + n + ": \\{ en: \"([^\"]+)\", ko: \"([^\"]+)\" \\}")); check(n + " in both languages, with the name", !!t && t[1].includes("{name}") && t[2].includes("{name}") && /[가-힣]/.test(t[2]) && /N$/.test(n) === t[1].includes("{n}") && /N$/.test(n) === t[2].includes("{n}")); });
const gone = read("leave-seat.js"); check("what the device keeps of it goes with the person", ["tp_bell_rung", "tp_here", "tp_bell_line"].every(x => gone.includes('"' + x + '"')));
console.log(`check-v2-bell-calls: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
