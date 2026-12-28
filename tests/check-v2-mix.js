// check-v2-mix — Impostor's two choices beside the topics (the owner, 26 December 2026: "make 5th option “Random” so one of the categories
// are chosen at random. make 6th option “All” that combines all the words!").
//   1. the names, and All holds every word once, found the same way by the deal, the board, the bots and the last guess;
//   2. Random draws every topic about as often, and never the same one three rounds running;
//   3. with All nothing before the results names the word's own topic;
//   4. the bots play All: enough different openings, nobody wins nearly always, quick enough for a phone;
//   5. a room with an older page in it.      node tests/check-v2-mix.js [table]
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL " + n); } };
let seed = 26; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const html = read("impostor.html"), I = { window: {}, Math: Object.create(Math, { random: { value: R } }) }, fn = n => { const i = html.indexOf("function " + n + "("); return html.slice(i, html.indexOf("\n}", i) + 2); };
vm.createContext(I);
vm.runInContext(read("impostor-bank.js") + "\n" + html.split("//__IMPOSTOR_PURE_START__")[1].split("//__IMPOSTOR_PURE_END__")[0] + "\n" + fn("impGridEntries") + fn("impGroupsOf") + "\nfunction impCategoryLabel(id){ return id; }\n" +
  "this.G = { BANK: window.IMPOSTOR_BANK, impCategoryById, impMixById, impHomeOf, impDrawCategory, impEntryFor, impGridEntries, impGroupsOf, impMakeImpostorBrain, impBotFaithfulClue, impBotDaysVote, impTallyVotes, impPickRandom, impClueWordScore };", I);
const G = I.G, B = G.BANK, topics = B.categories, words = topics.flatMap(c => c.words), All = G.impCategoryById(B, "all"), pick = l => G.impPickRandom(l, R);

// 1.
check("Random and All, in both languages, after the topics", B.mix.map(m => m.id + "|" + m.name + "|" + m.nameKo).join() === "random|Random|무작위,all|All|전체");
check("All is every word of every topic, once", All.words.length === words.length && new Set(All.words.map(w => w.w)).size === words.length && All.name === "All" && All.nameKo === "전체");
check("Random is a draw, never a list of words of its own", G.impCategoryById(B, "random") === null);
const imp = { categoryId: "all", grid: All.words.map(w => w.w) };
check("the bots find every word of the board, and the word that was dealt", G.impGridEntries(imp).length === words.length && words.every(w => G.impEntryFor(B, "all", w.w) === w));
const g = G.impGroupsOf(imp.grid);
check("the board stands in its topics, in the owner's order", g.map(x => x.id).join() === topics.map(c => c.id).join() && g.every((x, i) => x.words.join("|") === topics[i].words.map(w => w.w).join("|")));
check("every word knows its own topic, for the results", topics.every(c => c.words.every(w => G.impHomeOf(B, w.w) === c && w.home === c.id)));

// 2.
const drawn = [], many = {}; let three = 0;
for (let i = 0; i < 8000; i++){ const c = G.impDrawCategory(B, drawn.slice(-2), R); drawn.push(c.id); many[c.id] = (many[c.id] || 0) + 1; if (i > 1 && drawn[i - 1] === c.id && drawn[i - 2] === c.id) three++; }
check("Random draws every topic about as often (" + topics.map(c => Math.round(many[c.id] / 80) + "%").join(", ") + ")", topics.every(c => many[c.id] > 0.85 * 8000 / topics.length && many[c.id] < 1.15 * 8000 / topics.length));
check("never the same topic three rounds running, twice may happen", three === 0 && drawn.some((x, i) => x === drawn[i - 1]));
const deal = fn("impDealRound"), again = fn("impPlayAgain");
check("the draw is made once, by the page that deals, and remembered", /choice === "random" \? impDrawCategory\(window\.IMPOSTOR_BANK, drawn\)/.test(deal) && /"imp\/drawn": choice === "random" \? drawn\.concat\(cat\.id\)\.slice\(-2\) : null/.test(deal) && (html.match(/impDrawCategory\(/g) || []).length === 2);
check("playing again draws again", /live\.imp\.nextCat === "random" \? "random"/.test(again) && /"imp\/nextCat": choice/.test(deal));

// 3. What a page or the room holds before the results.
const room = deal.slice(deal.indexOf("const updates"), deal.indexOf("impDayOpen"));
check("the room is told All, not the word's topic", !/impHomeOf|\.home\b/.test(deal) && /"imp\/categoryId": cat\.id, "imp\/categoryName": cat\.name/.test(room));
const users = html.split("\nfunction ").filter(f => /impHomeOf\(/.test(f.slice(f.indexOf("{")))).map(f => f.slice(0, f.indexOf("("))).sort().join();
check("only the board's groups and the results ask for a word's topic (" + users + ")", users === "impGroupsOf,impRenderResults");
check("no film, sound or voice does", ["impostor-cine.js", "impostor-rounds.js", "impostor-narrator.js", "impostor-3d/film.js", "impostor-3d/game.js"].filter(f => fs.existsSync(path.join(root, f))).every(f => !/impHomeOf|\.home\b/.test(read(f))));
check("the words are never folded away: whoever opened them would show that they need them", !/fold|aria-expanded/.test(fn("impRenderBoard")) && !/impBoardBtn/.test(html));

// 4. Five seats, as in check-v24010: a person hears a clue about another topic altogether as odd.
const strength = {}; words.forEach(w => w.clues.forEach(x => { strength[x.t] = x.s; }));
const OWN = ["he is always near", "what we hope for", "my favourite", "a great comfort", "sounds familiar"], own = good => ({ t: pick(OWN), own: good ? (R() < 0.8 ? 0.6 : 1.3) : (R() < 0.5 ? 1.3 : 3) });
function table(E, kind, level){
  const w = pick(E), ids = ["p0", "p1", "p2", "p3", "p4"], wolf = kind === "me" ? "p0" : "p1", bot = i => kind === "people" ? i === wolf : i !== "p0", mine = topics.find(c => c.words.includes(w)).words, brain = G.impMakeImpostorBrain({ entries: E }, level, R), said = {}, prior = [], text = {}, v = {};
  const hears = x => x.own || (G.impClueWordScore(x.t, w) > 0 ? 0.6 : Math.max([0, 1.3, 3, 6][strength[x.t] || 3], mine.some(o => G.impClueWordScore(x.t, o) > 0) ? 0 : 4));
  ids.forEach(i => { let x; if (!bot(i)) x = own(i !== wolf); else if (i === wolf) x = brain.giveClue([]); else { x = G.impBotFaithfulClue(w, level, prior, R, E); prior.push({ text: x.t, ko: x.k }); } said[i] = x; text[i] = x.t; });
  ids.forEach(i => { const o = ids.filter(x => x !== i); if (bot(i)) v[i] = i === wolf ? brain.vote(text, i) : G.impBotDaysVote(o, [text], w, E, level, R);
    else if (i === wolf) v[i] = pick(o); else { const s = o.map(x => Math.pow(hears(said[x]), 1.6)); let at = R() * s.reduce((a, b) => a + b, 0), k = 0; while ((at -= s[k]) >= 0 && k < 3) k++; v[i] = o[k]; } });
  const t = G.impTallyVotes(v, ids), a = t.accused || pick(t.leaders);
  return { caught: a === wolf, blamed: a === "p0", named: kind !== "me" && a === wolf && brain.steal(ids.filter(i => i !== wolf).map(i => ({ text: text[i], by: i })), wolf, 1)[0] === w.w };
}
const N = process.argv[2] === "table" ? 1500 : 110;
for (const level of ["easy", "medium", "hard"]){
  const run = kind => { const l = Array.from({ length: N }, () => table(All.words, kind, level)), of = k => Math.round(100 * l.filter(x => x[k]).length / N); return { caught: of("caught"), blamed: of("blamed"), won: of("caught") - of("named") }; };
  const bots = run("bots"), me = run("me"), people = run("people");
  if (N > 1000) console.log("All, " + level + ": bot impostor among bots", bots, "among people", people, "| a person as impostor", me);
  check(`All, ${level}: a bot impostor among bots is caught ${bots.caught}%, the others win outright ${bots.won}%`, bots.caught >= 30 && bots.caught <= 80 && bots.won >= 8 && bots.won <= 70);
  check(`All, ${level}: a person as the impostor is caught ${me.caught}%, an honest one blamed ${bots.blamed}%`, me.caught >= 16 && me.caught <= 76 && bots.blamed <= 45);
  check(`All, ${level}: people find a bot impostor ${people.caught}%, not nearly always`, people.caught <= 92);
}
["easy", "medium", "hard"].forEach(level => { const said = {}; for (let i = 0; i < 80; i++){ const t = G.impMakeImpostorBrain({ entries: All.words }, level, R).giveClue([]).t; said[t] = (said[t] || 0) + 1; }
  const top = Math.max(...Object.values(said)); check(`All, ${level}: ${Object.keys(said).length} different openings, the commonest ${Math.round(top / 0.8)}%`, Object.keys(said).length >= 8 && top <= 40); });
const t0 = process.hrtime.bigint(); for (let i = 0; i < 20; i++) G.impMakeImpostorBrain({ entries: All.words }, "hard", R).giveClue([]);
const ms = Number(process.hrtime.bigint() - t0) / 2e7; check("a bot impostor thinks for a moment only (" + ms.toFixed(0) + " ms here)", ms < 120);

// 5.
check("Random and All are offered only while the host's page knows them", /impRenderCategories\(impIsHost\(\) \|\| imp\.mix === room\.hostId, /.test(html) && /child\("imp\/mix"\)\.set\(impState\.playerId\)/.test(html));
check("what the room shows is what is dealt, whatever an older co-host's page names", /impDealRound\(null, impChoiceOk\(\(room\.imp \|\| \{\}\)\.nextCat\) \? room\.imp\.nextCat : cat\)/.test(html));
check("a word chosen in the last guess looks chosen, says so, and stands on its closed door", /#impStealPicks \.imp-pick\.picked,[^{]*\{ background:var\(--gs-act\); color:var\(--gs-act-ink\)/.test(read("impostor-ui.css")) && /aria-pressed=\\"" \+ picked/.test(html) && /held \? "<small>"/.test(html));
console.log((fail ? "FAILED" : "OK") + " check-v2-mix: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
