// tests/check-v2-guess.js — whoever is out guesses in secret who the impostors are (the owner, 27 Dec 2026: "Yes", "Make look good").
// Runs the page's own code: who may guess, what a tap and the seal do, that nothing goes to the room before the results, and what the others read then.
const fs = require("fs"), path = require("path"), vm = require("vm"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const rounds = read("impostor-rounds.js"), html = read("impostor.html"), words = read("app-common.js"); let pass = 0; const bad = [];
const check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : " " + JSON.stringify(x))); };
const fn = (src, n) => { const i = src.indexOf("function " + n + "("); if (i < 0) throw new Error("no " + n); let d = 0, j = src.indexOf("{", i); const s = j; do { if (src[j] === "{") d++; if (src[j] === "}") d--; j++; } while (d); return src.slice(i, j); };
const code = ["impIsOut", "impAliveIds", "impHiddenCount", "impMayGuess", "impGuessPicks", "impGuessTap", "impGuessSeal", "impGuessOf", "impNotesOpenAll", "impNotes", "impNotesKeep"].map(n => fn(rounds, n)).join("\n");
const world = () => { const store = {}, wrote = [], S = { wrote, impState: { code: "ABC", playerId: "me", roomRef: { update: u => { wrote.push(u); return Promise.resolve(); } } }, IMP_NOTE_MAX: 140, containsProfanity: () => false, impSeatedIds: r => Object.keys(r.players), sessionStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } } }; vm.createContext(S); vm.runInContext(code, S); return S; };
const room = (o, phase = "debate", count = 2) => ({ status: "playing", round: 3, players: { me: {}, a: {}, b: {}, c: {}, d: {}, e: {} }, imp: Object.assign({ phase, count, day: 1, out: { me: { day: 1, role: "innocent" } } }, o) });

{ const S = world(), who = (n, r, want) => check(n, S.impMayGuess(r) === want);
  who("a civilian who is out may guess", room(), true); who("somebody still in may not", room({ out: { a: { role: "innocent" } } }), false); who("an impostor who is out may not", room({ out: { me: { role: "impostor" } } }), false);
  who("not at the results", room({}, "results"), false); who("not while the last one found guesses the word", room({}, "steal"), false); who("not when every impostor is found", room({ out: { me: { role: "innocent" }, a: { role: "impostor" } } }, "debate", 1), false);
  check("as many as are still hidden", S.impHiddenCount(room().imp) === 2 && S.impHiddenCount(room({ out: { a: { role: "impostor" } } }).imp) === 1); }
{ const S = world(), r = room(), picks = () => [...S.impGuessPicks(r)].join();
  check("no seal with nobody picked", !S.impGuessSeal(r)); S.impGuessTap(r, "a"); check("nor with one of two", !S.impGuessSeal(r)); S.impGuessTap(r, "b"); S.impGuessTap(r, "c"); check("a third lets the first go", picks() === "b,c", picks()); S.impGuessTap(r, "b"); check("the same tap takes it back", picks() === "c"); S.impGuessTap(r, "me"); check("not oneself", picks() === "c"); S.impGuessTap(r, "a");
  r.imp.out.a = { role: "innocent" }; check("whoever goes out isn't picked any more", picks() === "c" && !S.impGuessSeal(r)); S.impGuessTap(r, "d");
  check("sealed", S.impGuessSeal(r) && !S.impMayGuess(r) && !S.impGuessTap(r, "b") && !S.impGuessSeal(r)); S.impState.notes = null; check("a refresh keeps it", !S.impMayGuess(r)); check("nothing went to the room", !S.wrote.length);
  S.impNotesOpenAll(r); check("nor when the page is asked too early", !S.wrote.length); r.imp.phase = "results"; r.imp.result = {}; S.impNotesOpenAll(r); S.impNotesOpenAll(r); check("at the results it goes there, once", S.wrote.length === 1 && [...S.wrote[0]["imp/guess/me"]].join() === "c,d", S.wrote);
  r.imp.guess = { me: ["c", "d"], a: { 0: "b", 1: "nobody", 2: "b" }, b: "c", c: ["c", 5] }; const of = p => [...S.impGuessOf(r, p)].join(); check("the others read it, and only real players", of("me") === "c,d" && of("a") === "b" && of("b") === "" && of("c") === "", [of("me"), of("a"), of("b"), of("c")]); r.imp.phase = "debate"; check("never before the results", of("me") === ""); r.round = 4; check("a new round, a new guess", S.impMayGuess(r)); }
{ const S = world(), r = room(); S.impGuessSeal(r, true); check("whoever has looked can't guess any more", !S.impMayGuess(r)); r.imp.phase = "results"; r.imp.result = {}; S.impNotesOpenAll(r); check("and the room hears nothing of it", !S.wrote.length); }

const parts = ["impMayGuess", "impGuessPicks", "impGuessTap", "impGuessSeal"].map(n => fn(rounds, n)).concat(["impRenderGuess", "impGuessPress"].map(n => fn(html, n))).join("\n");
check("no code of the guess writes to the room or speaks of it", !/roomRef|\.child\(|impSeal\(|impChatPush|impMoment|TPLive/.test(parts)); check("live.js knows nothing of it", !/[gG]uess/.test(read("live.js")) || !/impGuess|data-imp-guess/.test(read("live.js")));
check("it is never answered: the same sound, whoever was picked", !/ghost\.impostors|impostorId/.test(parts) && (fn(html, "impGuessPress").match(/sfx\("stamp"\)/g) || []).length === 1);
check("it goes with the round", /IMP_ROUND_FIELDS = \[[^\]]*"guess"/.test(rounds)); check("it goes along to another device", /guess: on && impNotes\(room\)\.guess/.test(rounds) && /v\.guess && impState\.room/.test(rounds));
check("no points for it", !/right|points|score|addShells/i.test(parts));
for (const k of ["outGuess", "outGuess2", "guessBtn", "guessTap", "guessTap2", "guessSeal", "guessSealed", "guessWas", "guessRight", "guessWrong"]) check("in both languages: " + k, new RegExp(`"imp\\.${k}": \\{ en: "[^"]+", ko: "[^"]*[가-힣]`).test(words));
console.log(bad.length ? "check-v2-guess: FAIL\n  " + bad.join("\n  ") : `check-v2-guess: ${pass} passed`); process.exit(bad.length ? 1 : 0);
