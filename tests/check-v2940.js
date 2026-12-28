// check-v2940 — Impostor made playable by real people (v2.94.0).
// node tests/check-v2940.js — runs the game's own code from the page:
//   1. the word bank in English and Korean, every clue legal in both;
//   2. Korean clues are accepted, and give-aways are caught in both languages;
//   3. bots give an honest human a fair vote, and never run out of clues;
//   4. each player's card opens only with that player's key;
//   5. the round can't hang (ties, leavers) and the page's own rules.
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const html = read("impostor.html"), css = read("app.css").replace(/\/\*[\s\S]*?\*\//g, ""), app = read("app-common.js");
const pure = html.split("//__IMPOSTOR_PURE_START__")[1].split("//__IMPOSTOR_PURE_END__")[0];
const ctx = vm.createContext({ window: {}, console });
vm.runInContext(read("impostor-bank.js") + "\n" + pure + "\nthis.G = { BANK: window.IMPOSTOR_BANK, impClueError, impWordForms, impBankEntry, impClueWordScore, impMakeImpostorBrain, impBotFaithfulClue, impBotPickClue, impFreshClues, impBotFaithfulVote, impTallyVotes, impPickRandom, impBotRandomAvatarId };", ctx);
const G = ctx.G, words = G.BANK.categories.flatMap(c => c.words);

// 1. The bank.
check("every category has a Korean name", G.BANK.categories.every(c => /[가-힣]/.test(c.nameKo || "")));
check("116 words, each with a Korean word of its own", words.length === 116 && new Set(words.map(w => w.ko)).size === 116 && words.every(w => /[가-힣]/.test(w.ko)));
check("five tags each, in both languages", words.every(w => w.tags.length === 5 && (w.tagsKo || []).length === 5));
const badClues = [];
words.forEach(w => w.clues.forEach(c => {
  if (!/[가-힣]/.test(c.k || "")) badClues.push(w.w + ": no Korean for " + c.t);
  [c.t, c.k].forEach(t => { const e = G.impClueError(t, G.impWordForms(w), []); if (e) badClues.push(w.w + ": \"" + t + "\" " + e); });
}));
check("every clue is legal in both languages" + (badClues.length ? " — " + badClues.slice(0, 5).join("; ") : ""), !badClues.length);
const clue = (w, t) => G.impBankEntry(G.BANK, w).clues.some(c => c.t === t);
check("clues say what Revelation says: no temple was seen (21:22), the victors stand beside the sea (15:2)",
  !clue("Temple of God", "seen in the city") && !clue("Sea of Glass", "victors stand on it"));

// 2. Clues in either language.
const lamb = ["Lamb of God", "하나님의 어린 양"], tree = ["Tree of Life", "생명나무"], seals = ["Seven Seals", "일곱 인"];
check("a Korean clue is accepted", G.impClueError("온유하신 분", lamb, []) === null);
check("the Korean word is caught, spaced or not", !!G.impClueError("하나님의 어린양", lamb, []) && !!G.impClueError("어린양이에요", lamb, []));
check("part of a Korean word is caught", !!G.impClueError("큰 나무", tree, []));
check("the English word is caught too in a mixed room", !!G.impClueError("the lamb", lamb, []));
check("a one-syllable word doesn't ban every word holding it", G.impClueError("인자하신 분", seals, []) === null);
check("an apostrophe is not an extra word", G.impClueError("the king's own beloved son", ["Veil"], []) === null);
check("the same clue twice is refused in Korean", !!G.impClueError("거룩하다", lamb, [{ text: "holy", ko: "거룩하다" }]));
check("six words are too many", /at most/.test(G.impClueError("one two three four five six", lamb, [])));

// 3. The bots.
const OWN = ["he is always near", "what we hope for", "my favourite", "a great comfort", "읽을 때마다 좋아요", "제일 기억에 남아요"];
function solo(bots, level, n){
  let human = 0, caught = 0;
  for (let i = 0; i < n; i++){
    const E = G.BANK.categories[i % G.BANK.categories.length].words, w = G.impPickRandom(E), imp = 1 + Math.floor(Math.random() * bots);
    const brain = G.impMakeImpostorBrain({ entries: E }, level), by = {}, prior = [];
    for (let p = 0; p <= bots; p++){
      const c = p === 0 ? { t: G.impPickRandom(OWN) } : p === imp ? brain.giveClue([]) : G.impBotFaithfulClue(w, level, prior);
      prior.push({ text: c.t, ko: c.k }); by["p" + p] = c.t;
    }
    const v = { p0: "p" + (1 + Math.floor(Math.random() * bots)) };
    for (let p = 1; p <= bots; p++) v["p" + p] = p === imp ? brain.vote(by, "p" + p) : G.impBotFaithfulVote(w, by, "p" + p, level, Math.random, E);
    const t = G.impTallyVotes(v, Object.keys(by)), a = t.accused || G.impPickRandom(t.leaders);
    if (a === "p0") human++; if (a === "p" + imp) caught++;
  }
  return { human: human / n, caught: caught / n };
}
// The share below is over all topics, so one bad topic could hide in it (the places, 28 December 2026: "what" and "great" stood in two clues, and hard bots blamed 46 of 100 honest humans there).
G.BANK.categories.forEach(c => { const hit = OWN.flatMap(o => c.words.filter(w => G.impClueWordScore(o, w) > 0).map(w => o + " > " + w.w)); check(c.id + ": a human's vague words point at no word of the topic" + (hit.length ? " (" + hit.join("; ") + ")" : ""), !hit.length); });
["easy", "medium", "hard"].forEach(level => {
  const r = solo(4, level, 1200);   // 400 were too few: it failed now and then by chance
  check(level + ": an honest human using their own words is rarely accused (" + Math.round(r.human * 100) + "%, was 84 to 99%)", r.human < 0.3);
  check(level + ": the impostor is caught more often than the human (" + Math.round(r.caught * 100) + "%)", r.caught > r.human);
});
let dry = 0;
words.forEach(w => { const prior = []; for (let i = 0; i < 9; i++){ const c = G.impBotFaithfulClue(w, "medium", prior); if (!c){ dry++; break; } prior.push({ text: c.t, ko: c.k }); } });
check("nine faithful bots all find a real clue for every word (" + dry + " ran dry)", dry === 0);
// v2.100.1: a bot doesn't hand back a word already used ("Waiting for a wedding", then "wedding").
const bride = G.impBankEntry(G.BANK, "Bridegroom"), echo = [];
["easy", "medium", "hard"].forEach(l => { for (let i = 0; i < 200; i++){
  [G.impBotFaithfulClue(bride, l, [{ text: "Waiting for a wedding" }]), G.impBotPickClue(bride, G.BANK.categories[0].words, l, [{ text: "Waiting for a wedding" }])]
    .forEach(c => { if (/wedding/i.test(c.t)) echo.push(c.t); }); } });
check("no bot repeats a word from an earlier clue" + (echo.length ? " (" + echo[0] + ")" : ""), !echo.length);
check("the same in Korean, whatever its ending", G.impFreshClues([{ t: "a", k: "혼인 잔치" }, { t: "b", k: "기다림" }], [{ text: "혼인을 기다린 사람들" }]).every(c => c.k !== "혼인 잔치"));
check("with nothing fresh left it still gives a clue", G.impFreshClues([{ t: "wedding", k: "" }], ["a wedding"]).length === 1);
const react = vm.runInNewContext(html.slice(html.indexOf("function impImpostorIds("), html.indexOf("// Is the round over")) + "(" + html.slice(html.indexOf("function impBotReactLines("), html.indexOf("function impBotReactions(")) + ")");
const caughtR = { impostorId: "b1", caught: true, stealSuccess: true };
check("the impostor never says they had no idea or knew it", !["imp.botReact1", "imp.botReact5"].some(k => react("b1", caughtR, {}).includes(k) || react("b1", { impostorId: "b1", caught: false }, {}).includes(k)));
check("only a bot that voted right says it knew", react("b2", caughtR, { b2: "b1" }).includes("imp.botReact1") && !react("b2", caughtR, { b2: "me" }).includes("imp.botReact1"));
check("a bot clue carries its Korean", !!G.impBotFaithfulClue(words[0], "easy", []).k);
const faces = []; for (let i = 0; i < 10; i++) faces.push(G.impBotRandomAvatarId(Math.random, faces));
check("ten players get ten different pictures", new Set(faces).size === 10);

// 4. Locked cards, run with this machine's own crypto.
const lockCode = html.slice(html.indexOf("const IMP_KEY_STORE"), html.indexOf("function impAccountFields("));
(async function(){
  const mk = () => vm.createContext({ window: { crypto: globalThis.crypto }, impState: {}, sessionStorage: { d: {}, setItem(k, v){ this.d[k] = v; }, getItem(k){ return this.d[k] || null; } }, btoa, atob, TextEncoder, TextDecoder, Uint8Array });
  const host = mk(), a = mk(), b = mk();
  [host, a, b].forEach(c => vm.runInContext(lockCode, c));
  const players = { a: { cardKey: await a.impMintCardKey("a") }, b: { cardKey: await b.impMintCardKey("b") } };
  const out = await host.impLockCards({ a: { round: 1, role: "faithful", word: "Alpha and Omega" }, b: { round: 1, role: "impostor" } }, players);
  const raw = JSON.stringify(out);
  check("the room data holds no word and no role", !/Alpha|faithful|impostor|"role"|"word"/.test(raw));
  check("both cards are the same length", out.a.box.length === out.b.box.length);
  check("each player opens their own card", (await a.impOpenCard(out.a, "a")).word === "Alpha and Omega" && (await b.impOpenCard(out.b, "b")).role === "impostor");
  check("nobody opens another player's card", (await b.impOpenCard(out.a, "b")).role === "locked");
  a.impState.cardKey = null;
  check("a refreshed page still opens its card", (await a.impOpenCard(out.a, "a")).word === "Alpha and Omega");

  // 5. The page.
  const D = vm.runInNewContext("let n = 0; const impSaveDeal = () => saved.push(1), impPickRandom = l => l[n++ % l.length];" + html.slice(html.indexOf("function impDrawTie("), html.indexOf("function impResolveWithAccused(")) + "; impDrawTie", { saved: [] });
  const deal = {}, first = D(deal, "1.1", ["b", "c"]);
  check("a tie is drawn once, and a refreshed host doesn't draw again", ["b", "c"].includes(first) && D(JSON.parse(JSON.stringify(deal)), "1.1", ["b", "c"]) === first && D(deal, "1.2", ["b", "c"]) !== first);
  check("a dropped host doesn't close the room", !/onDisconnect\(\)\.set\("closed"\)/.test(html));
  const glue = html.slice(html.indexOf("//__IMPOSTOR_PURE_END__")).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  check("game lines are stored as keys, so each screen reads its own language", !/impChatPushEvent\(|impChatPush\([^)]*RRG\.t\(/.test(glue));
  check("no English sentence is written into the page by hand", !/(textContent|innerHTML|SetStatus\(|SetGameStatus\()[^;\n]*"[A-Z][a-z]+ [a-z]+ [a-z]+/.test(glue));
  const evs = [...new Set([...glue.matchAll(/"(imp\.[A-Za-z0-9]+)"/g)].map(m => m[1]))], missing = evs.filter(k => !["", "1", "None"].some(x => app.includes('"' + k + x + '":')));
  check("every text the page asks for exists" + (missing.length ? " — " + missing.join(", ") : ""), !missing.length);
  const koLatin = [...app.matchAll(/"(imp\.[A-Za-z0-9]+|nav\.impostor|page\.impostor)":\s*\{ en: "(?:[^"\\]|\\.)*", ko: "((?:[^"\\]|\\.)*)"/g)].filter(m => /Impostor/.test(m[2])).map(m => m[1]);
  check("Korean texts call the game 임포스터" + (koLatin.length ? " — " + koLatin.join(", ") : ""), !koLatin.length);
  // since v2.141.0 Impostor's stage has the other games' name, so one rule reaches all three
  ["[data-layout=\"rail\"]{", "[data-layout=\"rail\"][data-rail=\"collapsed\"]{", "[data-rail=\"collapsed\"] .sd-rail-body{", "[data-rail=\"collapsed\"] .sd-rail-strip{"].forEach(s =>
    check("side panel rule reaches Impostor's stage: " + s, css.split("\n").some(l => l.includes("#stageRoot" + s.slice(0, -1)))));
  check("the chat never opens as a sheet by itself", (html.match(/impSheetSet\(true/g) || []).length === (html.match(/addEventListener\("click", function\(\)\{\s*(if \(!impChatInline\([^\n]*\)\)\{ )?impSheetSet\(true/g) || []).length);
  // The owner brought it back on 24 Dec 2026: check-v2960 covers the menus.
  console.log("check-v2940: " + pass + "/" + (pass + fail));
  process.exit(fail ? 1 : 0);
})();
