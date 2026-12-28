/* check-v22210.js: what is heard never tells who the impostor is (the owner, 25 Dec
   2026: the card's sound, for people in one room, "Same for everyone").
   Plays the same round on the made-up clock of check-v21000 in one seat, with the
   word, as the impostor, as one of two, and with a card that is locked, and fails
   if a sound, its time or a moment given to the narrator and the 3D film differs
   before the results. Then the presses only a phone's own player makes: the
   night's pick and the clue. Then every line that knows the role and makes a sound. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let bad = 0, n = 0; const check = (t, ok, x) => { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + t + (ok || x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 400))); };
const film = read("tests/check-v21000.js"), html = read("impostor.html"), rounds = read("impostor-rounds.js"), cine = read("impostor-cine.js");
const from = film.indexOf("const code = read("), to = film.indexOf("const P = {");
const stage = new Function("read", "vm", film.slice(from, to) + "\nreturn stage;")(read, vm);

// ── one round in one seat, up to the vote ──
const P = {}; ["me", "a", "b", "c", "d", "e", "f"].forEach((p, i) => { P[p] = { name: "Player " + i, isBot: p !== "me" }; });
const SEATS = { word: { role: "faithful", word: "Immanuel" }, impostor: { role: "impostor" }, "one of two": { role: "impostor", partners: ["a"] }, locked: { role: "locked" } };
function heard(lang, o, card){
  const s = stage(lang, { still: o.still }), room = (phase, more) => ({ status: "playing", round: 1, players: P, imp: Object.assign({ phase, categoryId: "c", count: o.count, days: o.count > 1 ? 4 : 1, day: 1, cinematic: !o.fast }, more) });
  s.ctx.impCanWrite = r => ((r || {}).imp || {}).phase === "clues";
  const mine = Object.assign({ round: 1 }, card);
  s.draw({ status: "lobby", round: 0, players: P, imp: {} });
  if (!o.late) s.ctx.impState.myReveal = mine;
  const first = room("clues", o.count > 1 && !o.fast ? { phase: "night", nightFrom: 5000 } : {});
  s.draw(first); s.run(1500);
  const turned = s.clock; s.tap(); s.run(200);
  if (o.late){ s.ctx.impState.myReveal = mine; s.draw(first); }
  s.run(1500); s.ready(); s.run(900);
  s.draw(room("clues")); s.run(3000);
  s.ctx.document.querySelector = () => null; s.draw(room("reveal")); s.cine.clue("a", 1, 7); s.run(2000);
  s.draw(room("debate")); s.run(3000); s.draw(room("vote", { votes: {} })); s.run(3000);
  return { turned, list: s.sounds.map(x => (x.at - 1000) + " " + x.n), moments: s.moments.join(), after: s.sounds.filter(x => x.at >= turned && x.at < turned + 1000).map(x => (x.at - turned) + " " + x.n).join() };
}
for (const lang of ["en", "ko"]) for (const count of [1, 2]) for (const fast of [false, true]) for (const still of [false, true]) for (const late of [false, true]){
  const o = { count, fast, still, late }, base = heard(lang, o, SEATS.word), t = [lang, count + (count > 1 ? " impostors" : " impostor"), fast ? "Fast" : "Cinematic", still && "still pictures", late && "card lands late"].filter(Boolean).join(", ");
  const other = Object.keys(SEATS).slice(1).map(k => [k, heard(lang, o, SEATS[k])]).filter(([, h]) => h.list.join() !== base.list.join() || h.moments !== base.moments);
  check(t + ": the same sounds at the same times in every seat", base.list.length >= 5 && !other.length, other.map(([k, h]) => [k, h.list, base.list]));
  check(t + ": the turned card is answered by one held breath", base.after === "0 flip,340 hush", base.after);
}

// ── the player's own presses ──
const fn = (src, name) => { const i = src.search(new RegExp("(async )?function " + name + "\\(")); return src.slice(i, src.indexOf("\n}", i) + 2); };
function press(card, act){
  const sounds = [], els = {}, el = () => ({ value: "", textContent: "" }), players = { me: {}, a: {}, b: {}, c: {} };
  const ctx = vm.createContext({ console, Object, $: i => els[i] || (els[i] = el()), ImpCine: { sfx: x => sounds.push(x) }, RRG: { t: k => k }, impIsHost: () => true, impSubtle: () => null, impDayKey: () => "1", impNoteDown(){}, impHushes: () => false, impNowMs: () => 9, impWatching: () => false, impRenderNight(){}, impAliveIds: r => Object.keys(r.players), impCanWrite: () => true, containsProfanity: () => false, impPastClues: () => ["star"], impWordFormsOf: w => [w], impClueFormsOf: w => [w], impClueErrText: e => e, sessionStorage: { setItem(){} }, impRenderRound(){},
    impState: { code: "A", playerId: "me", myReveal: Object.assign({ round: 1 }, card), room: { round: 1, players, imp: { phase: act.phase, nightFrom: 1 } }, roomRef: { child: () => ({ set: () => Promise.resolve() }) } } });
  const at = Math.min(...["const IMP_HANGUL", "function impNorm(", "function impTokens("].map(x => html.indexOf(x))), end = html.indexOf("\n}", html.indexOf("function impClueError(")) + 2;
  vm.runInContext(html.slice(at, end) + (/(const|let) IMP_MAX_CLUE_WORDS/.test(html.slice(at, end)) ? "" : "\nvar IMP_MAX_CLUE_WORDS = 5;") + "\n" + ["impNightTargets", "impNightPick", "impSubmitClue"].map(x => fn(rounds, x)).join("\n"), ctx);
  if (act.pick) ctx.impNightPick(act.pick); else { ctx.$("impClueInput").value = act.clue; ctx.impSubmitClue(); }
  return sounds.join() || "nothing of its own";
}
for (const [t, act] of [["a pick at night", { phase: "night", pick: "b" }], ["a clue", { phase: "clues", clue: "a light" }], ["the word itself as a clue", { phase: "clues", clue: "Immanuel" }], ["part of the word as a clue", { phase: "clues", clue: "Imma" }], ["an empty clue", { phase: "clues", clue: "" }], ["a clue too long", { phase: "clues", clue: "one two three four five six seven" }]]){
  const h = Object.entries(SEATS).filter(([k]) => k !== "locked").map(([, c]) => { try { return press(c, act); } catch(e){ return "broke: " + e.message; } });
  check(t + " sounds the same from every seat", h.every(x => x === h[0]) && !/broke/.test(h[0]), h);
}

// ── every line that knows the role and makes a sound is after the reveal ──
const KNOWN = [   // public: the room has just been shown it
  /^\s*steps?\b|^\s*\{ at: /,   // the verdict's own steps, after the vote
];
for (const f of ["impostor.html", "impostor-rounds.js", "impostor-cine.js", "impostor-narrator.js", "live.js"]){
  const src = f === "impostor-cine.js" ? cine.slice(0, cine.indexOf("// ── 2. Title cards")) + cine.slice(cine.indexOf("function yourTurn")) .split("\n").slice(0, 12).join("\n") : read(f);
  const l = src.split("\n").map((x, i) => [i + 1, x]).filter(([, x]) => /\bsfx\(|TPSfx\.(play|clip)|vibrate\(/.test(x) && /\bwolf\b|\brole\b|partners|myReveal|impostorIds?\b/.test(x) && !KNOWN.some(k => k.test(x)));
  check(f + ": no sound is chosen by the role", !l.length, l);
}
check("nothing makes a phone buzz", ![...["impostor.html", "impostor-rounds.js", "impostor-cine.js", "impostor-narrator.js", "app-common.js", "sfx.js"]].some(f => /\bvibrate\(/.test(read(f))));
{ const g = read("impostor-3d/game.js"), t = g.split("\n").filter(x => /turned\(/.test(x) && !/^function turned/.test(x)).map(x => x.trim().split("(")[0].replace(/'/g, "").split(":")[0]);
  check("the 3D film sounds a wolf only at the verdict", t.length >= 3 && t.every(x => /^(was-impostor|was-innocent|unmasked|impostors-win)$/.test(x)) && !/myReveal/.test(g), t); }
console.log(bad ? bad + " of " + n + " FAILED" : "all " + n + " checks passed"); process.exit(bad ? 1 : 0);
