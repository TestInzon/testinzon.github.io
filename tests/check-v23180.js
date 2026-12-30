// check-v23180 — the bell beside the pill (v2.318.0). The owner, 25 Dec 2026, on the shells card on Home: "ponder appending this
// to a notification area that can be expanded to see this interactive view"; "yes please"; "sound effect when pressed?"
// Fails if:
//   · the number counts what was seen, what is answered, or anything but people; a dot shows for nothing new
//   · a mark outlives its thing (it would grow for ever) or goes before its thing has loaded (all would be new again)
//   · a page with the pill comes without the bell, or a second badge counts the same things on the menu button again
//   · the bell could show or open in a count, a round, a film, a vote or the podium, or say in Impostor what the room doesn't
//   · an invite lies over the words while somebody plays, alone too
//   · it rings by itself, opens a connection of its own, or needs a new Firebase rule
//   · a word is missing in either language
// How it looks and closes, on every page and width: tests/bell.mjs.
// node tests/check-v23180.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x))); } };
const js = read("bell.js"), css = read("bell.css"), app = read("app-common.js"), org = read("origin.html"), code = js.replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, "$1");
const w = {}; vm.runInNewContext(js, { window: w }); const C = w.TPBellCore, NOW = 1.8e12, H = 36e5, D = 24 * H, day = C.dayNo(NOW, -660);

// ── What is in the list ──
const s = o => Object.assign({ now: NOW, day, account: true, invites: {}, requests: {}, ach: {}, told: {}, gift: null, due: 0, seen: {} }, o), kinds = l => l.map(i => i.kind).join(" "), gift = { open: true, known: true, n: 5 };
const full = s({ invites: { AAAAAA: { from: "Ben", game: "stamp", ts: NOW - H }, BBBBBB: { from: "Cho", ts: NOW } }, requests: { u1: { name: "Dan", ts: NOW - D } }, gift, due: 3, ach: { st_first: { ts: NOW - H, program: "stamp" }, old: { ts: NOW - 9 * D, program: "stamp" } } }), l = C.items(full);
check("invites, requests, shells, reviews, achievements, in that order", kinds(l) === "invite invite request shells review badges", kinds(l));
check("the newest invite first", l[0].id === "BBBBBB" && l[1].who === "Ben" && l[1].game === "stamp"); check("an invite without a game is the first game's", l[0].game === "showdown");
check("an achievement of last week isn't news", l[5].of.length === 1 && l[5].of[0].id === "st_first");
check("the number is people who wait, nothing else", C.count(l).people === 3 && C.count(l).any);
check("nobody waits: a dot, no number", (c => c.people === 0 && c.any)(C.count(C.items(s({ due: 3 })))));
check("nothing: neither", (c => c.people === 0 && !c.any)(C.count(C.items(s({})))));
check("today's shells never make a dot: they come by themselves (v2.399.0)", [gift, { open: false, taken: true, known: true }, { open: true, known: false }].every(g => { const x = C.items(s({ gift: g })); return kinds(x) === "shells" && !C.count(x).any; }));
check("a guest has no invites, requests or achievements", kinds(C.items(Object.assign({}, full, { account: false }))) === "shells review");
check("a request withdrawn and an invite whose room has closed are gone", kinds(C.items(s({ invites: null, requests: null }))) === "");
const five = Object.fromEntries([1, 2, 3, 4, 5].map(i => ["a" + i, { ts: NOW - 6 * D + i * D, program: "stamp" }]));
check("the fifth achievement of a game brings its background once", C.items(s({ ach: five })).some(i => i.kind === "backdrop" && i.of.join() === "stamp" && i.fresh) && !C.items(s({ ach: Object.assign({}, five, { a5: null }) })).some(i => i.kind === "backdrop") && !C.items(s({ ach: five, told: { stamp: 1 } })).some(i => i.kind === "backdrop") && C.items(s({ ach: five, card: true })).some(i => i.kind === "backdrop" && !i.fresh));
check("three games' backgrounds are one line", (x => x.length === 1 && x[0].of.length === 3 && x[0].keys.length === 3)(C.items(s({ ach: Object.assign({}, ...["showdown", "stamp", "impostor"].map(g => Object.fromEntries(Object.entries(five).map(([k, v]) => [g + k, { ts: v.ts, program: g }])))) })).filter(i => i.kind === "backdrop")));
const ten = C.items(s({ invites: Object.fromEntries([...Array(10)].map((_, i) => ["ROOM0" + i, { ts: NOW - i, from: "P" + i }])) })); check("ten invites at once: ten, each with its own mark", C.count(ten).people === 10 && new Set(ten.map(i => i.keys[0])).size === 10 && C.FIRST === 3);

// ── What was seen ──
const K = l.flatMap(i => i.keys), all = { i: true, f: true, g: true, r: true, a: true, b: true }, seen = C.marks({}, l, K, all);
check("opening the list marks all of it", K.length === 6 && K.every(k => seen[k] === 1)); check("then it is quiet", (c => !c.any && !c.people)(C.count(C.items(Object.assign({}, full, { seen })))));
check("the same friend invites again: new again", C.count(C.items(Object.assign({}, full, { seen, invites: { AAAAAA: { from: "Ben", game: "stamp", ts: NOW + 1 } } }))).people === 1);
check("midnight: tomorrow's shells and reviews are new, today's invites aren't", (c => c.any && c.people === 0)(C.count(C.items(Object.assign({}, full, { seen, day: day + 1 })))));
check("Sydney's midnight, not Greenwich's", C.dayNo(Date.UTC(2026, 11, 25, 12, 59), -660) + 1 === C.dayNo(Date.UTC(2026, 11, 25, 13, 0), -660));
check("a mark goes with its thing", (u => Object.keys(u).length === 1 && u[l[2].keys[0]] === null)(C.marks(seen, C.items(Object.assign({}, full, { requests: {} })), [], all)));
check("but not while its kind is still loading", !Object.keys(C.marks(seen, C.items(s({})), [], { i: false, f: false, g: false, r: false, a: false, b: false })).length);
check("marks are names the database takes", ["a.b", "x/y", "[z]", "#1$"].every(x => !/[.#$\/\[\]]/.test(C.key("a", x, 5)))); check("two devices that mark at once write only their own lines", /ref\.update\(up\)/.test(code) && !/ref\.set\(/.test(code));
check("reviews: due today and before, by review.js's own days", C.dueNow(C.histogram({ "1:1": { d: day }, "1:2": { d: day - 3 }, "1:3": { d: day + 1 }, streak: { d: day } }), day) === 2);

// ── Where it stands ──
const pages = fs.readdirSync(root).filter(f => /\.html$/.test(f) && f !== "showdown.html" && f !== "busy.html"), pill = pages.filter(f => /app-common\.js\?/.test(read(f)) || /profileChipBtn/.test(read(f)));
check("every page with the pill loads the bell, its looks before the shared movement", pill.length >= 13 && pill.every(f => { const h = read(f); return h.indexOf('src="bell.js?') > 0 && h.indexOf('href="bell.css?') > 0 && h.indexOf('href="bell.css?') < h.indexOf('href="motion.css?'); }), pill.filter(f => !/src="bell\.js\?/.test(read(f))));
check("one place counts what waits: no second badge on the menu button", !/sbDoorBadge|menuWaiting|tb-badge/.test(app + org + read("app.css"))); check("the hub and Origin put it in before the pill whenever the bar is drawn", /TPBell\.place\(\)/.test(app) && /TPBell\.place\(\)/.test(org));
check("Origin hands in all the list asks for", ["me", "invites", "requests", "ach", "face", "badge", "game", "join", "dismiss", "accept", "decline", "banner", "opening"].every(k => new RegExp("\\n    (?:.*[,}] )?" + k + ": function").test(org.slice(org.indexOf("TPBell.use({"), org.indexOf("TPBell.use({") + 3400))));
check("shells.js, which gives it today's shells, is there before the page is ready", pill.filter(f => f !== "admin.html").every(f => /<script src="shells\.js\?v=[\d.]+"><\/script>/.test(read(f))) && /DOMContentLoaded", start/.test(code));
check("answered in the list, it is the same record as everywhere", /acceptFriendRequest\(u\)/.test(code) && /declineFriendRequest\(u\)/.test(code) && /joinInvite\(code\)/.test(code) && /dismissInvite\(code\)/.test(code));

// ── Not now ── the page's own state decides; the same questions for everybody at the table
const Q = js.slice(js.indexOf("function quiet(){"), js.indexOf("// ── The bell ──")), quiet = o => { const r = { __rrgRoundActive: !!o.act, Podium3D: { active: () => !!o.pod } }; if (o.prize !== undefined) r.__tpPrizeWait = () => { if (o.prize === "x") throw 1; return o.prize; };
  return vm.runInNewContext("(function(root, document){ " + Q + " return quiet(); })", {})(r, { documentElement: { classList: { contains: () => !!o.visit } }, body: { classList: { contains: c => (o.cls || "").split(" ").includes(c) } }, getElementById: id => id === "rdBtn" && o.rd !== undefined ? { hidden: !o.rd } : null }); };
check("a page: there", !quiet({})); check("a round, alone or in a room: not there", quiet({ cls: "in-round" }) && quiet({ act: 1 })); check("the podium: not there, even with Ready below it", quiet({ pod: 1, prize: false }) && quiet({ pod: 1, rd: true, cls: "rdbar-on" }));
check("a count, a film, the wait: the game says so", quiet({ prize: true }) && quiet({ prize: "x" })); check("the results stand until everyone is Ready: there again", !quiet({ prize: true, rd: true, cls: "rdbar-on" }) && quiet({ prize: true, rd: false, cls: "rdbar-on" }) && quiet({ prize: true, rd: true }));
check("Impostor's results stand while the room still says playing: there", !quiet({ act: 1, prize: false })); check("every game tells", ["fast-victorious.html", "stamp.html", "impostor-cine.js"].every(f => /window\.__tpPrizeWait = function/.test(read(f))));
check("it asks for no role, card or word", !/\brole\b(?!["=])|myReveal|impostorId|deal\b|\.word\b/.test(code)); check("gone, it can't be pressed or heard, and its place stays", /btn\.inert = q/.test(code) && /\.tb-bell\.is-away\{ visibility:hidden; \}/.test(css)); check("the list closes as a round starts, and doesn't open in one", /if \(q && openAt\) close\(true\)/.test(code) && /if \(openAt \|\| quiet\(\)/.test(code));
check("an invite waits until the round is over, alone too", /__rrgRoundActive === true \|\| \(window\.TPBell && TPBell\.quiet\(\)\)/.test(app) && /__rrgRoundActive === true \|\| \(window\.TPBell && TPBell\.quiet\(\)\)/.test(org) && /if \(over && src\(\)\.banner\) src\(\)\.banner\(\)/.test(code));

// ── Sound, movement, cost ──
const plays = [...code.matchAll(/TPSfx\.play\("(\w+)"\)/g)].map(m => m[1]).sort().join(); check("it sounds at a press: open, close, a friend accepted, a friend thanked; and once by itself, when a person calls (v2.665.0, check-v2-bell-calls)", plays === "bell,bell,bellOff,confirm,confirm", plays); check("news moves the bell and makes no sound", /swing\(true\)/.test(code) && !/play/.test(code.slice(code.indexOf("function swing"), code.indexOf("function paint"))));
const sfx = read("sfx.js"); check("both sounds are in the player and in the site", ["bell", "bellOff"].every(n => new RegExp("\\b" + n + ": +\\[(?:\\d|\\[)").test(sfx)) && ["k-bell-in", "k-bell-out"].every(n => sfx.includes('"' + n + '"') && fs.existsSync(path.join(root, "assets/sfx/" + n + ".mp3"))));
check("less motion asked for: the bell and the list hold still", /prefers-reduced-motion/.test(js) && /prefers-reduced-motion: reduce/.test(css)); check("the phone's back closes it", /new root\.CloseWatcher/.test(code));
check("one small listener and one reading, no connection of its own", (code.match(/\.on\("value"/g) || []).length === 1 && (code.match(/\.once\("value"\)/g) || []).length === 1 && !/firebase\.|initializeApp|goOnline|goOffline/.test(code));
const rules = fs.existsSync(path.join(root, "database.rules.json")) ? read("database.rules.json") : ""; check("marks live in the player's own settings: no new Firebase rule", /"users\/" \+ p\.uid \+ "\/prefs\/bell"/.test(code) && !/"bell"/.test(rules));
check("someone else on this device doesn't get them", /"tp_bell", "tp_bell_due"/.test(read("leave-seat.js")));

// ── Words ──
const S = vm.runInNewContext("(" + js.slice(js.indexOf("var S = {") + 8, js.indexOf("\n  };", js.indexOf("var S = {")) + 4) + ")"), slots = t => (t.match(/\{\w+\}/g) || []).sort().join();
check("every line in English and Korean, with the same names in it", Object.keys(S).length > 25 && Object.values(S).every(v => v.en && v.ko && /[가-힣]/.test(v.ko) && !/[가-힣]/.test(v.en) && slots(v.en) === slots(v.ko)), Object.keys(S).filter(k => slots(S[k].en) !== slots(S[k].ko)));
check("every line that is asked for is there, and none is left over", [...code.matchAll(/\bw\(([^()]*?)(?:,\s*\{|\))/g)].flatMap(m => [...m[1].matchAll(/"(\w+)"/g)].map(x => x[1])).every(k => S[k]) && Object.keys(S).every(k => new RegExp('"' + k + '"').test(code)), Object.keys(S).filter(k => !new RegExp('"' + k + '"').test(code)));
check("an empty list has a kind line", /none|calm/.test(code) && S.none.en.length > 20 && S.calm.en.length > 20); check("no name is written out without being made safe", /return p\[x\] == null \? "" : esc\(p\[x\]\)/.test(code));
console.log("check-v23180: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
