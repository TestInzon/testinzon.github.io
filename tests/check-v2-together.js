/* Impostor is won together (the owner, 26 Dec 2026: "there are no points between
   civilians, it's a game where either the impostors win or the civilians win").
   No player may ever have a number, a place or a title of their own there again. */
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let bad = 0, n = 0; const check = (w, ok, more) => { n++; if (!ok) bad++; console.log((ok ? "PASS  " : "FAIL  ") + w + (ok || !more ? "" : ": " + more)); };
const html = read("impostor.html"), cine = read("impostor-cine.js"), rounds = read("impostor-rounds.js"), app = read("app-common.js"), book = read("handbook-book.js");
const fn = (src, name) => { const i = src.search(new RegExp("(async )?function " + name + "\\(")); if (i < 0) throw new Error("no " + name); return src.slice(i, src.indexOf("\n}", i) + 2); };

// 1. No words about points, places or a best player, in English or Korean
const keys = [...app.matchAll(/^\s*"(imp\.\w+)":\s*(\{.*)$/gm)], word = /\bpts?\b|\bpoints?\b|\bscores?\b|\brank|\b1st\b|\bbest player|\bMVP\b|점수|\{n\}점|\{points\}|순위|등수|\d등/i;
check("the game's texts were found", keys.length > 200, String(keys.length));
{ const x = keys.filter(k => word.test(k[2])).map(k => k[1]); check("no text of Impostor speaks of points, places or a best player", !x.length, x.join(", ")); }
const code = [html, rounds, cine].join("\n").replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$|<!--[\s\S]*?-->/gm, "");
check("the code keeps no score for a player", !/impScoreRound|IMP_SCORES|sessionPts|resultPts|session\.scores|\.points\b/.test(code), (code.match(/impScoreRound|IMP_SCORES|sessionPts|resultPts|session\.scores|\.{0,20}\.points\b/g) || []).join(", "));
{ const i = book.indexOf('id: "impostor", icon'), part = book.slice(i, book.indexOf("\n  { id:", i + 20)); check("the handbook's part has no tiles of points", i > 0 && !/tiles:/.test(part) && !/You keep your points|\{imp\.(catch|right|away|steal)\}/.test(part) && /Nobody gets points/.test(part)); }

// 2. The results: sides, in the order of the seats
const res = fn(html, "impRenderResults"), seats = fn(html, "impRenderPlayers");
check("the results are told by sides, the winners first, sorted by nothing", /"civilians", "impostors"\] : \["impostors", "civilians"/.test(res) && !/\.sort\(/.test(res));
check("a player's row says what they gave and voted, no number", !/data-pts|imp-res-pts/.test(html + cine + read("impostor-cine.css")) && !/session/.test(seats));
{ const story = keys.filter(k => /^imp\.(why|civiliansWin|impostorWins|impostorsWin|event(Civilians|Impostor)\w*Win)/.test(k[1])); check("why a side won names nobody", story.length >= 12 && story.every(k => !/\{name|\{guesser/.test(k[2])), String(story.length)); }

// 3. The tally: the rounds of each side, once a round
const fin = fn(html, "impFinishRound"), board = fn(html, "impRenderSession");
check("the board shows two sides and no name", /\["users", "civilians"\], \["mask", "impostors"\]/.test(board) && !/players|impPlayerName|name/i.test(board.replace(/imp-side-name/g, "")));
{ const c = vm.createContext({}); vm.runInContext(fn(html, "impWinners"), c);
  const body = fin.slice(fin.indexOf("transaction(function(cur){") + 25, fin.indexOf("  }, function(){"));
  const go = (cur, won, round) => vm.runInContext("(function(cur, won, room){" + body.slice(body.indexOf("{") + 1) + "})", c)(cur, won, { round });
  const a = go(null, "civilians", 1), b = go(a, "impostors", 2);
  check("one round is one win", a.wins.civilians === 1 && a.wins.impostors === 0 && b.wins.civilians === 1 && b.wins.impostors === 1 && b.lastRound === 2);
  check("the same round is never counted twice", go(b, "impostors", 2) === undefined);
  const old = go({ scores: { x: { name: "Joel", points: 90, rounds: 3 } }, lastRound: 3 }, "impostors", 4); check("a room from before the change goes on, and its points go", old.wins.impostors === 1 && !old.scores); }

// 4. The last guess decides: one, short, from memory, and the same length for a room on an older page
check("one guess ends it", /impState\.stealSel = \[word\]/.test(html) && /brain\.steal\(clues, botId, 1\)/.test(html) && !/impStealAllowance/.test(code));
{ const v = k => Number((html.match(new RegExp(k + " = (\\d+) \\* 1000")) || [])[1]); check("it is 20 seconds, 40 with every topic", v("IMP_STEAL_MS") === 20 && v("IMP_STEAL_ALL_MS") === 40); }
check("the hunted one guesses without the clues, everybody else keeps them", /impClueArea"\)\.classList\.toggle\("hidden", phase === "night" \|\| phase === "steal" && \(imp\.result \|\| \{\}\)\.accusedId === impState\.playerId\)/.test(html));
check("the clock begins after the film", /IMP_STEAL_FILM_MS \+ \(tied \?/.test(fn(html, "impStealDeadline")) && /impNowMs\(\) >= imp\.stealEndsAt - impStealMs\(imp\)/.test(html));

// 5. Both sides win about as often (the bots' own code)
{ const pure = html.split("//__IMPOSTOR_PURE_START__")[1].split("//__IMPOSTOR_PURE_END__")[0], P = vm.createContext({ window: {}, console });
  vm.runInContext(read("impostor-bank.js") + "\n" + pure + "\nthis.G = { B: window.IMPOSTOR_BANK, clue: impBotFaithfulClue, brain: impMakeImpostorBrain, vote: impBotDaysVote, pick: impPickRandom };", P); const G = P.G;
  const play = (k, lv) => { const E = G.pick(G.B.categories).words, w = G.pick(E), ids = [...Array(k).keys()].map(i => "p" + i).sort(() => Math.random() - .5), wolf = ids[Math.floor(Math.random() * k)], br = G.brain({ entries: E }, lv, Math.random), said = {}, prior = [];
    ids.forEach(p => { const c = p === wolf ? br.giveClue([]) : G.clue(w, lv, prior, Math.random, E); said[p] = c ? c.t : ""; if (c && p !== wolf) prior.push({ text: c.t, ko: c.k }); });
    const t = {}; ids.forEach(p => { const v = p === wolf ? br.vote(said, p) : G.vote(ids.filter(q => q !== p), [said], w, E, lv, Math.random); if (v) t[v] = (t[v] || 0) + 1; });
    const top = Math.max(...Object.values(t)), out = G.pick(Object.keys(t).filter(p => t[p] === top));
    return out === wolf && !br.steal(ids.filter(p => p !== wolf).map(p => ({ text: said[p], by: p })), wolf, 1).includes(w.w); };
  for (const lv of ["medium", "hard"]){ const r = [3, 5, 8].map(k => { let c = 0; for (let i = 0; i < 700; i++) c += play(k, lv); return Math.round(c / 7); }); check("civilians win between 32 and 60 of 100, " + lv + " bots, 3, 5 and 8 players (" + r + ")", r.every(x => x >= 32 && x <= 60)); } }
console.log(bad ? "check-v2-together: " + bad + " of " + n + " FAILED" : "check-v2-together: all " + n + " passed"); process.exit(bad ? 1 : 0);
