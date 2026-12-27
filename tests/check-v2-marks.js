/* check-v2-marks.js — two impostors to start with, and what players note down for themselves (v2.505.0).
   The owner, 27 Dec 2026: "default total impostors to two"; as a civilian at night "it looks like I can ... select who
   to silence. maybe don't make it seem like I can"; "for civilians allow them a chance to mark people as suspicious or
   innocent (but it's only visible to them). allow impostors to mark people as well as like Target and something else".
   How it looks from both sides: tests/hidden.mjs. */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (t, ok, x) => { ok ? pass++ : fail++; if (!ok) console.log("FAIL  " + t + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 400))); };
const html = read("impostor.html"), rounds = read("impostor-rounds.js"), app = read("app-common.js"), css = read("impostor-cine.css"), book = read("handbook-book.js");
const fn = (src, n) => { const i = src.search(new RegExp("(async )?function " + n + "\\(")); if (i < 0) throw new Error("no " + n); const l = src.slice(i, src.indexOf("\n", i)); return /\}\s*(\/\/.*)?$/.test(l) ? l : src.slice(i, src.indexOf("\n}", i) + 2); };
const line = k => { const m = new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "((?:[^"\\\\]|\\\\.)*)", ko: "([^"]*)"').exec(app); return m ? [m[1], m[2]] : ["", ""]; };

// 1. How many impostors.
const C = vm.createContext({ IMP_TWO_MIN: 7, IMP_TWO_PEOPLE: 3, impDealSeatedIds: r => Object.keys(r.players).filter(p => r.players[p].online !== false) });
vm.runInContext(fn(rounds, "impCountNow"), C);
const room = (people, bots, imp, away) => { const players = {}; for (let i = 0; i < people; i++) players["p" + i] = { online: i < (away || 0) ? false : true }; for (let i = 0; i < bots; i++) players["b" + i] = { isBot: true }; return { players, imp: Object.assign({ impostors: 2 }, imp) }; };
const n = (...a) => C.impCountNow(room(...a));
check("two from seven to ten, one below", [3, 4, 5, 6].every(k => n(k, 0).n === 1 && n(k, 0).why === "few" && n(k, 0).more === 7 - k) && [7, 8, 9, 10].every(k => n(k, 0).n === 2) && n(1, 6).n === 2);
check("a one that was picked stays one, however many join", [3, 7, 10].every(k => n(k, 0, { impostors: 1 }).n === 1 && !n(k, 0, { impostors: 1 }).why));
check("somebody who has lost the line isn't counted: they wouldn't be dealt a card", n(7, 0, {}, 1).n === 1);
check("when bots can't be impostors, two need three people, or both would be known", n(2, 6, { botsCanImpostor: false }).why === "people" && n(3, 5, { botsCanImpostor: false }).n === 2 && n(1, 6, { botsCanImpostor: true }).n === 2);
check("a room made by an older page plays one until its host's page is new", C.impCountNow({ players: room(8, 0).players, imp: {} }).n === 1 && /impIsHost\(\)\)\{[^\n]*impStartsAtTwo\(room\)/.test(html));
check("the deal and the lobby ask the same function", /const count = impCountNow\(room\)\.n;/.test(fn(html, "impDealRound")) && /now = impCountNow\(room\)/.test(fn(html, "impRenderSettings")));
check("nobody is told in the chat when the seventh comes or goes", !/impChatPushEventT\("imp\.eventBackToOne"/.test(html));
check("the first page says from how many there are two, the number the game uses", line("imp.how1").every(s => s.includes("7")) && /const IMP_TWO_MIN = 7;/.test(rounds) && html.includes(line("imp.how1")[0]) && html.includes(line("imp.how3")[0]));
const guardMin = +(rounds.match(/const IMP_GUARD_MIN = (\d+);/) || [])[1];
check("and it tells of the nights: from the number the game uses, with the first one safe, the same in the page and in both languages", guardMin > 1 && line("imp.how4")[0].startsWith("At night,") && line("imp.how4")[1].startsWith("밤에는 ") && line("imp.how4")[0].includes("(from " + guardMin + " players)") && line("imp.how4")[1].includes("(" + guardMin + "명부터)") && /\. The first night is safe\.$/.test(line("imp.how4")[0]) && /첫날 밤은 안전해요\.$/.test(line("imp.how4")[1]) && html.includes('data-i18n="imp.how4">' + line("imp.how4")[0] + "<"));
check("the vote asks for both while both hide", /two impostors/.test(line("imp.voteH2")[0]) && /두(\s|\\u00a0)명/.test(line("imp.voteH2")[1]));

// 2. The night's pick and the marks never leave this tab.
const store = {}, me = "me", ids = ["me", "a", "b", "c", "d"];
const S = vm.createContext({ console, Object, JSON, RRG: { t: k => k, ic: s => "[" + s + "]" }, escapeHTML: s => s, sessionStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } }, localStorage: { getItem: () => null, setItem(){} }, impWatching: (r, p) => !!(r.imp.out || {})[p], impAliveIds: r => Object.keys(r.players).filter(p => !(r.imp.out || {})[p]), impRenderPlayers(){}, impRenderRound(){} });
const part = rounds.slice(rounds.indexOf("function impNotes("), rounds.indexOf("function impNightPick("));
vm.runInContext("const impState = this.impState = { code: 'ABC', playerId: 'me', roomRef: new Proxy({}, { get(){ throw new Error('the room was asked'); } }) };\n" + part, S);
const R = (o, round) => ({ status: "playing", round: round || 1, players: Object.fromEntries(ids.map(p => [p, {}])), imp: Object.assign({ phase: "debate", day: 1 }, o) });
let r = S.impState.room = R();
S.impMarkSet("a", "eye"); S.impMarkSet("b", "shield");
check("a mark is set, and the room is never touched", S.impNotes(r).marks.a === "eye" && S.impNotes(r).marks.b === "shield");
S.impMarkSet("a", "shield"); check("one player holds one mark", S.impNotes(r).marks.a === "shield"); S.impMarkSet("a", "shield"); check("the same press takes it off", !("a" in S.impNotes(r).marks));
S.impMarkSet("me", "eye"); check("not on yourself", !S.impNotes(r).marks.me);
S.impState.notes = null; check("a refresh keeps them", S.impNotes(r).marks.b === "shield");
check("new cards, no marks", !Object.keys(S.impNotes(R({}, 2)).marks).length);
r = S.impState.room = R({ out: { c: { day: 1, role: "innocent" } } }); S.impMarkSet("c", "eye"); check("not on somebody who is out", !S.impNotes(r).marks.c);
S.impState.room = R({ phase: "results" }); check("at the results nothing is marked any more", S.impMarkHTML(S.impState.room, "b") === "");
check("no code of theirs writes to the room, or speaks of them there", !/roomRef|\.child\(|impSeal|impChatPush|sfx\(|impMoment/.test(part) && (rounds + html).split("impNotes(").length > 6 && !/impNotes\([^)]*\)[^\n]*roomRef/.test(rounds + html));
check("nobody sees that a seat is pressed in a round: live.js leaves the list alone there", /key: "s", sel: "#mpPlayerList > li", each: true, no: "\.sd-rail-players, #impSheetPlayersSlot"/.test(html) && !/sel: "[^"]*impPlayerMenu/.test(html));

// 3. The same for both roles.
for (const [who, rev, words] of [["a civilian", { round: 1, role: "faithful", word: "Ark" }, "imp.markSuspicious imp.markInnocent"], ["an impostor", { round: 1, role: "impostor" }, "imp.markTarget imp.markOnto"], ["a locked card", { round: 1, role: "locked" }, "imp.markSuspicious imp.markInnocent"], ["the last round's card", { round: 0, role: "impostor" }, "imp.markSuspicious imp.markInnocent"]]){
  S.impState.myReveal = rev; const w = S.impMarkWords(R()); check("the words for " + who, w.eye + " " + w.shield === words, w); }
check("the sign and what a screen reader says of it know no role", !/myReveal|role ===|partners/.test(fn(rounds, "impSignHTML") + fn(rounds, "impMarkHTML") + fn(rounds, "impMarkSet")) && ["imp.signEye", "imp.signShield", "imp.markWho", "imp.markTip", "imp.markOnly"].every(k => line(k).every(s => s && !/impostor|suspic|innocent|target|임포스터|의심|결백|표적|눈치/i.test(s))));
check("by day the night's pick stands on the card alone", /impCardNote\(room\)/.test(fn(html, "impRenderReveal")) && !/\.day\b/.test(fn(rounds, "impMarkHTML")) && !/marks\[/.test(fn(rounds, "impNightPick")));

// 4. What was right, told at the results.
const end = o => R(Object.assign({ phase: "results", votes: { a: "me", b: "c" }, past: { 1: { votes: { d: "me" } } }, out: { c: { day: 1, role: "innocent" }, d: { day: 1, role: "innocent", night: true } }, result: { accusedId: "a" } }, o));
S.impState.notes = { key: "ABC:1", marks: { a: "eye", b: "shield", c: "eye", d: "shield" }, day: { 1: "a", 2: "b" } };
let q = S.impMarksRight(end(), ["a", "d"]); check("a civilian: an eye on an impostor, a shield on anybody else, and the nights", q.right === 2 && q.total === 4 && q.nights === 2 && q.nightsRight === 1, q);
S.impState.notes = { key: "ABC:1", marks: { a: "shield", b: "shield", c: "eye", d: "eye" }, day: { 1: "d" } };
q = S.impMarksRight(end(), ["me", "x"]); check("an impostor: a target who is out, somebody onto them who voted for them, and no guesses at night", q.right === 3 && q.total === 4 && q.nights === 0, q);

// 5. Found, and in both languages.
check("every text in both languages", ["impsForNow", "countPeople", "cardNightThought", "cardNightNone", "marksRight", "nightsRight", "markSuspicious", "markInnocent", "markTarget", "markOnto", "markOnly", "markTip", "markWho", "signEye", "signShield"].every(k => line("imp." + k)[0] && /[가-힣]/.test(line("imp." + k)[1])));
check("a line says how, until the first mark; the tips and the handbook too", /imp\.markTip/.test(fn(html, "impRenderPlayers")) && /impostorMark: \["/.test(read("tips.js")) && /Private marks/.test(book));
check("it can be reached and left by keyboard", /class="imp-mark-btn"/.test(html) && /"Escape"/.test(html.slice(html.indexOf('$("impPlayerMenu").addEventListener("keydown"'))) && /\.imp-mark-btn:focus-visible/.test(css));
check("the mark has a corner of its own", /\.imp-mark\{[^}]*left:-7px; top:-7px/.test(css) && /\.imp-seat-tick\{ position:absolute; right:-5px; bottom:-4px/.test(css));
console.log("check-v2-marks: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
