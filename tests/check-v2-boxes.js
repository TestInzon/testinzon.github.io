// tests/check-v2-boxes.js: every locked box in Impostor holds the longest thing that can go into it (27 Dec 2026).
//
// Found by playing the new rounds hard: a clue of 57 to 60 Korean letters was one byte too long for its box and could never
// be sent, and with four people in the parts of the night, those who were out saw nobody's choice. A box that is too small
// throws an error nobody sees. Fails when:
//   the longest text, in Korean, emoji or quotes, or the longest list of players doesn't fit its box
//   a box is sent whose size has no name here (a new one has to be added below)
//   a clue's box is longer than the database takes (300 letters)
//   a card is ever put into the room unlocked
//   the host's own list of who is out goes on differing from the room's after a new page
//   a name and its clue are pulled apart in a tile that a long clue beside it has made tall
//   the last notes stand in any other order than the newest first
//   the last notes stand above the clues while those are shown one by one (two long ones push a clue off a phone)
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 400))); } };
const html = read("impostor.html"), rounds = read("impostor-rounds.js"), bank = (() => { const w = {}; vm.runInNewContext(read("impostor-bank.js"), { window: w, console }); return w.IMPOSTOR_BANK; })();
const size = n => +((new RegExp("\\b" + n + " = (\\d+)").exec(rounds + html) || [])[1] || 0), bytes = o => Buffer.byteLength(JSON.stringify(o));
const id = i => ("U" + i + "aBcDeFgHiJkLmNoPqRsTuVwXyZ01234").slice(0, 28), key = "A".repeat(44), word = bank.categories.flatMap(c => c.words.map(w => w.w)).sort((a, b) => Buffer.byteLength(b) - Buffer.byteLength(a))[0];
const letters = n => ["가".repeat(n), "🙂".repeat(n / 2), "\"".repeat(n), "\\".repeat(n), "a".repeat(n)], longest = (n, of) => Math.max(...letters(n).map(s => bytes(of(s))));
const max = (id, tag) => +(new RegExp("<" + tag + "[^>]*id=\"" + id + "\"[^>]*maxlength=\"(\\d+)\"").exec(html) || [])[1];
const clue = max("impClueInput", "input"), chat = max("impChatInput", "input"), note = max("impNoteInput", "textarea");
check("the three boxes to write in have a longest text", clue > 0 && chat > 0 && note > 0, [clue, chat, note]);
const four = {}; [0, 1, 2, 3].forEach(i => { four[id(i)] = id(i + 4); });   // two impostors, the Guardian and the Watchman, all people
const need = {
  IMP_CLUE_BYTES: longest(clue, t => ({ t })), IMP_PICK_BYTES: longest(note, n => ({ to: id(1), n })), IMP_GCHAT_BYTES: longest(chat, text => ({ text })),
  IMP_GNIGHT_BYTES: bytes({ picks: four }), IMP_NEWS_BYTES: bytes({ d: 10, who: id(1), bad: 1 }), IMP_CHOICE_BYTES: bytes({ v: 1 }),
  IMP_GHOST_BYTES: bytes({ impostors: [id(0), id(1)], word, key, g: id(2), w: id(3) }), IMP_CARD_BYTES: Math.max(bytes({ round: 9999, role: "impostor", partners: [id(1)] }), bytes({ round: 9999, role: "faithful", word, job: "watchman" }))
};
Object.keys(need).forEach(k => check(k + " holds the longest there is", size(k) >= need[k], [size(k), need[k]]));
// every place that locks something names one of these
const calls = [...rounds.matchAll(/\bimp(?:Seal|BoxWith)\(/g)].map(m => { let d = 0, i = m.index + m[0].length - 1, args = [], at = i + 1; for (; i < rounds.length; i++){ const c = rounds[i]; if ("({[".includes(c)) d++; if (")}]".includes(c)){ d--; if (!d){ args.push(rounds.slice(at, i)); break; } } if (c === "," && d === 1){ args.push(rounds.slice(at, i)); at = i + 1; } } return args; }).filter(a => !/^\s*obj\s*$/.test(a[0]) && a[0] !== "key");
const sizeOf = a => a.map(s => s.trim()).find(s => /_BYTES/.test(s)) || "";
check("there are the boxes we know", calls.length >= 8, calls.length);
check("every box has a size with a name that is measured here", calls.every(a => need[sizeOf(a)] || /IMP_HAND_BYTES/.test(sizeOf(a))), calls.filter(a => !need[sizeOf(a)] && !/IMP_HAND_BYTES/.test(sizeOf(a))).map(a => a.join(",").slice(0, 120)));
check("a clue's box is no longer than the database takes", Math.ceil((12 + size("IMP_CLUE_BYTES") + 16) / 3) * 4 <= 300, Math.ceil((12 + size("IMP_CLUE_BYTES") + 16) / 3) * 4);
// a seat without a key
const lock = html.slice(html.indexOf("async function impLockCards("), html.indexOf("\n}", html.indexOf("async function impLockCards(")) + 2);
(async () => {
  const S = { window: { crypto: globalThis.crypto }, TextEncoder, Uint8Array, JSON, Object, Math, impSubtle: () => globalThis.crypto.subtle, impRandom: n => globalThis.crypto.getRandomValues(new Uint8Array(n)), impB64: u => Buffer.from(u).toString("base64"), impUnB64: s => new Uint8Array(Buffer.from(s, "base64")), IMP_EC: { name: "ECDH", namedCurve: "P-256" }, IMP_CARD_BYTES: size("IMP_CARD_BYTES") };
  S.impCardSecret = (k, pub) => globalThis.crypto.subtle.deriveKey({ name: "ECDH", public: pub }, k, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  vm.createContext(S); vm.runInContext(lock, S); const pair = await crypto.subtle.generateKey(S.IMP_EC, true, ["deriveKey"]), pk = S.impB64(await crypto.subtle.exportKey("raw", pair.publicKey));
  const out = await S.impLockCards({ a: { round: 3, role: "faithful", word: "Manna" }, b: { round: 3, role: "impostor", partners: [] } }, { a: { cardKey: pk }, b: {} });
  check("a seat without a key gets a card nobody can read, as long as the others", !/Manna|impostor|faithful/.test(JSON.stringify(out)) && Object.keys(out.a).sort().join() === Object.keys(out.b).sort().join() && out.a.box.length === out.b.box.length, out);
  // the host's own list
  const agrees = rounds.slice(rounds.indexOf("function impDealAgrees("), rounds.indexOf("\n}", rounds.indexOf("function impDealAgrees(")) + 2), T = { impSaveDeal(){ T.saved = true; }, Object }; vm.createContext(T); vm.runInContext(agrees, T);
  const d = { out: { x: { day: 1 }, y: { day: 2 } }, votes: [{}, {}] }; T.impDealAgrees({ imp: { day: 2, out: { x: { day: 1 } } } }, d); check("whoever the room has never heard of being out is in again, and the vote is counted once more", Object.keys(d.out).join() === "x" && d.votes.length === 1 && T.saved, d);
  const e = { out: { x: { day: 1 } }, votes: [{}] }; T.impDealAgrees({ imp: { day: 2, out: { x: { day: 1 } } } }, e); check("and what the room does know stays", Object.keys(e.out).join() === "x" && e.votes.length === 1, e);
  const reads = html.split("\n").concat(rounds.split("\n")).filter(l => /impState\.deal = (JSON\.parse|v\.deal)/.test(l)); check("wherever the list comes from storage or another page it is held against the room", reads.length >= 2 && reads.every(l => /dealFound = true/.test(l)) && /if \(impState\.dealFound\)\{ impState\.dealFound = false; impDealAgrees\(room, deal\); \}/.test(html), reads);
  check("the host's list is read from storage in one place, once", (html.match(/getItem\("impDeal:/g) || []).length === 1 && /if \(impState\.deal\) return impState\.deal;/.test(html), (html.match(/getItem\("impDeal:/g) || []).length);
  const night = rounds.slice(rounds.indexOf("async function impNightOver("), rounds.indexOf("\n}", rounds.indexOf("async function impNightOver("))); check("the night's end notes who was taken after its last wait", night.indexOf("deal.out[taken] =") > night.lastIndexOf("await "), night.lastIndexOf("await "));
  const ui = read("impostor-ui.css"), rest = +(/#impRoundArea > \*\{ order:(\d+)/.exec(ui) || [])[1], notes = +(/data-beat="reveal"\] #impRoundArea > #impLastNotes\{ order:(\d+)/.exec(ui) || [])[1];
  check("while the clues are shown the last notes stand under them", rest > 0 && notes > rest && !/data-beat="reveal"\][^{]*#impClueArea[^{]*\{[^}]*order/.test(ui), [rest, notes]);
  check("beside a very long clue, a name and its short clue stay together", /\.imp-clue-list li, \.imp-clue-list li\.imp-pending\{[^}]*align-content:center/.test(ui));
  // in the order they went: a night comes before the vote of its day (they stood by the players' ids, so in any order)
  const at = {}; vm.createContext(at); vm.runInContext(/function impOutAt\(o\)\{.*\}/.exec(rounds)[0], at); const went = [["b", { day: 1 }], ["a", { day: 2, night: true }], ["d", { day: 2 }], ["c", { day: 3, night: true }]];
  check("the last notes stand newest first", went.map(x => at.impOutAt(x[1])).every((n, i, all) => !i || n > all[i - 1]) && /impNoteLine\(notes\[pid\]\); \}\)\.sort\(function\(a, b\)\{ return impOutAt\(imp\.out\[b\]\) - impOutAt\(imp\.out\[a\]\); \}\)/.test(html), went.map(x => at.impOutAt(x[1])));
  console.log((fail ? "FAILED" : "ok") + " check-v2-boxes: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
