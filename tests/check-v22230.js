// check-v22230 — Word of God (하나님의 말씀) stays out of Impostor's words
// (the owner, 25 December 2026, on number 11 of Names & Titles of Jesus: "let's remove #11 from this one").
// It may not come back in either language, in any topic, however it is spaced; and the eleven that are left
// still make whole rounds: clues from the bots, a vote, a last guess. node tests/check-v22230.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL " + n); } };
const pure = read("impostor.html").split("//__IMPOSTOR_PURE_START__")[1].split("//__IMPOSTOR_PURE_END__")[0], ctx = vm.createContext({ window: {}, console });
vm.runInContext(read("impostor-bank.js") + "\n" + pure + "\nthis.G = { BANK: window.IMPOSTOR_BANK, impBotFaithfulClue, impBotStealWords, impBotDaysVote, impMakeImpostorBrain, impBankEntry };", ctx);
const G = ctx.G, cats = G.BANK.categories, flat = s => String(s).toLowerCase().replace(/[^a-z가-힣]/g, "").replace(/^the/, "");
const OUT = ["Word of God", "하나님의 말씀"].map(flat);
for (const c of cats) for (const w of c.words) check(c.id + ": " + w.w + " is not the word the owner took out", !OUT.includes(flat(w.w)) && !OUT.includes(flat(w.ko)));
check("asked for by name, the bank doesn't know it", G.impBankEntry(G.BANK, "Word of God") === null);
for (const f of ["impostor.html", "impostor-rounds.js", "impostor-cine.js", "impostor-narrator.js"]) check(f + " doesn't bring it in by another way", !/word of god|하나님의 ?말씀/i.test(read(f)));
const titles = cats.find(c => c.id === "titles").words;
check("Names & Titles of Jesus has its other eleven", titles.map(w => w.w).join() === "Morningstar,Alpha and Omega,Lamb of God,King of Kings,Lion of Judah,Bridegroom,Root of David,The Amen,Son of God,Immanuel,True Witness");
check("the other topics keep their twelve", cats.length === 4 && cats.every(c => c.id === "titles" || c.words.length === 12));
const line = read("app-common.js").split("\n").filter(l => /^\s*"imp\.[\w.]+":/.test(l));
check("no text in the game counts the words (it found " + line.length + " texts)", line.length > 100 && !line.some(l => /\b(eleven|twelve|1[12]) ?(words)?\b|열둘|열두|열하나|1[12]개/i.test(l)));
for (const level of ["easy", "medium", "hard"]) for (const w of titles){
  const brain = G.impMakeImpostorBrain({ entries: titles }, level, Math.random), given = [], day = {};
  const wolf = brain.giveClue([]); given.push({ text: wolf.t, ko: wolf.k }); day.p0 = wolf.t;
  for (let p = 1; p <= 3; p++){ const c = G.impBotFaithfulClue(w, level, given, Math.random); check(w.w + ", " + level + ": bot " + p + " has a clue in both languages", c && c.t && /[가-힣]/.test(c.k)); if (c){ given.push({ text: c.t, ko: c.k }); day["p" + p] = c.t; } }
  check(w.w + ", " + level + ": a bot votes", ["p0", "p2", "p3"].includes(G.impBotDaysVote(["p0", "p2", "p3"], [day], w, titles, level, Math.random)));
  const g = G.impBotStealWords(titles, Object.values(day), level, Math.random, 2);
  check(w.w + ", " + level + ": two last guesses, from the eleven", g.length === 2 && g[0] !== g[1] && g.every(x => titles.some(t => t.w === x)));
}
console.log((fail ? "FAILED" : "OK") + " check-v22230: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
