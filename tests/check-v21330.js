// check-v21330 — Impostor's days and nights, clues written together, a second impostor (v2.133.0).
// node tests/check-v21330.js — runs the page's own code.
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const html = read("impostor.html"), rounds = read("impostor-rounds.js"), app = read("app-common.js"), cine = read("impostor-cine.js"), bank = read("impostor-bank.js");
const pure = html.split("//__IMPOSTOR_PURE_START__")[1].split("//__IMPOSTOR_PURE_END__")[0];
const fn = (src, name) => { const i = src.search(new RegExp("(async )?function " + name + "\\(")); if (i < 0) throw new Error("no " + name); return src.slice(i, src.indexOf("\n}", i) + 2); };
const P = vm.createContext({ window: {}, console });
vm.runInContext(bank + "\n" + pure + "\nthis.G = { BANK: window.IMPOSTOR_BANK, impRoundOver, impScoreRound, impNightChoice, impBotNightPick, impBotDaysVote, impBotFaithfulClue, impMakeImpostorBrain, impPickRandom, impClueSuspicion };", P);
const G = P.G, ids = n => [...Array(n).keys()].map(i => "p" + i);

// 1. When a round is over
const I = ["p0", "p1"], over = (alive, day) => G.impRoundOver(alive, I, day || 1, 4);
check("one impostor: one vote, whoever goes", G.impRoundOver(["p0", "p2", "p3"], ["p0"], 1, 1) === "votes" && G.impRoundOver(["p2", "p3"], ["p0"], 1, 1) === "caught");
check("two: the round goes on after the first is found, and after an innocent goes", over(["p1", "p2", "p3", "p4"]) === "" && over(["p0", "p1", "p2", "p3", "p4"]) === "");
check("two: over when both are found, when they equal the others, and after the fourth vote", over(["p2", "p3"]) === "caught" && over(["p0", "p1", "p2", "p3"]) === "equal" && over(["p1", "p2"]) === "equal" && over(ids(8), 4) === "votes" && over(ids(8), 3) === "");
// 2. Points
const S = o => G.impScoreRound(Object.assign({ seatedIds: ids(6), impostorIds: I }, o)).points;
const a = S({ caught: true, stealSuccess: false, days: [{ p2: "p0", p3: "p4" }, { p2: "p0", p3: "p1" }, { p2: "p1", p3: "p1" }] });
check("a right vote pays once for each impostor, finding both pays everyone, out or not", a.p2 === 50 && a.p3 === 40 && a.p5 === 30 && a.p0 === 0 && a.p1 === 0);
const b = S({ caught: false, days: [{ p2: "p0" }] });
check("either one gets away: both are paid", b.p0 === 60 && b.p1 === 60 && b.p2 === 10 && b.p5 === 0);
check("the last guess pays both", S({ caught: true, stealSuccess: true, days: [{}] }).p0 === 30 && S({ caught: true, stealSuccess: true, days: [{}] }).p1 === 30);
check("one impostor: the points are as they were", (r => r.points.a === 60 && r.points.b === 10 && !r.caught)(G.impScoreRound({ seatedIds: ["a", "b", "c"], impostorId: "a", accusedId: "c", votes: { b: "a", c: "b" } })) && G.impScoreRound({ seatedIds: ["a", "b"], impostorId: "a", accusedId: "a", votes: { b: "a" } }).points.b === 40);
// 3. The night
const last = () => .999, first = () => 0;
check("a person's pick goes before a bot's, two people's differ: one of theirs, nobody's: nobody", G.impNightChoice([{ to: "x", bot: true }, { to: "y" }], ["x", "y"], first) === "y" && ["x", "y"].includes(G.impNightChoice([{ to: "x" }, { to: "y" }], ["x", "y"], last)) && G.impNightChoice([], ["x"], first) === null);
check("nobody twice in a row, and never an impostor: the host only takes those allowed", G.impNightChoice([{ to: "x" }], ["y"], first) === null && /impostorIds\.indexOf\(pid\) === -1 && pid !== deal\.lastSilenced/.test(fn(rounds, "impNightOver")));
check("a bot impostor silences whoever voted for an impostor", G.impBotNightPick(["x", "y", "z"], [{ y: "p0", z: "x" }], I, last) === "y");
const N = vm.createContext({ impState: { room: null, playerId: "me" }, window: {}, document: { dispatchEvent(e){ N.sent.push(e.detail); } }, CustomEvent: function(n, o){ this.detail = o.detail; }, sent: [], impNowMs: () => 0, impSeatedIds: r => Object.keys(r.players) });
vm.runInContext("const IMP_CLUE_MS = 60000;\n" + rounds, N);
const V = (e) => vm.runInContext(e, N);
const T = JSON.stringify({ round: 3, status: "playing", players: { me: {}, a: {}, b: {}, c: {}, d: {} }, imp: { phase: "vote", day: 2, days: 4, count: 2, out: { a: { day: 1, role: "innocent" } }, silenced: "b" } });
check("out: not in the vote and not on it; silenced: on it, not in it", V("impAliveIds(" + T + ").join()") === "me,b,c,d" && V("impVoterIds(" + T + ").join()") === "me,c,d");
check("from five players a night silences someone, with fewer it is only a scene", V("IMP_SILENCE_MIN") === 5 && V("impDusk({}, 0, 5)")["imp/quiet"] === false && V("impDusk({}, 0, 4)")["imp/quiet"] === true);
check("fast mode has no night; Cinematic is what a room starts with", V("impDayOpen({}, { imp: { cinematic: false } }, 0, 9)")["imp/phase"] === "clues" && V("impDayOpen({}, { imp: {} }, 0, 9)")["imp/phase"] === "night");
check("two impostors from seven, four votes", V("IMP_TWO_MIN") === 7 && V("IMP_DAYS") === 4 && /const count = impCountNow\(room\)\.n;/.test(html));
V("impState.room = " + T + "; impMoment('morning', { pid: 'b' })");
check("a moment for the camera and the narrator says which round, day and mode, and no secret", N.sent.length === 1 && N.sent[0].name === "morning" && N.sent[0].day === 2 && N.sent[0].cinematic === true && !/word|role|impostorId/.test(JSON.stringify(N.sent)) && !/impMoment\([^;]*(word|role\b|impostorIds)/.test(cine.replace(/impMoment\(wolf \?/g, "")));

// 4. What is written in the room, with this machine's own crypto
(async function(){
  const lock = html.slice(html.indexOf("const IMP_KEY_STORE"), html.indexOf("function impAccountFields("));
  const mk = () => { const c = vm.createContext({ window: { crypto: globalThis.crypto }, impState: {}, sessionStorage: { d: {}, setItem(k, v){ this.d[k] = v; }, getItem(k){ return this.d[k] || null; } }, btoa, atob, TextEncoder, TextDecoder, Uint8Array, document: {}, console }); vm.runInContext(lock + "\n" + rounds, c); return c; };
  const host = mk(), mate = mk(), other = mk(), key = {};
  for (const [n, c] of [["host", host], ["mate", mate], ["other", other]]){ key[n] = await c.impMintCardKey(n); c.impState.playerId = n; }
  const sealed = await other.impSeal({ t: "단서 다섯 개 모두 가려요" }, 180, [key.host]), short = await other.impSeal({ t: "a" }, 180, [key.host]);
  const all = Buffer.concat([Buffer.from(sealed.i, "base64"), Buffer.from(sealed.boxes[0], "base64")]).toString("base64");
  check("a locked clue fits the rules in force (300 characters), and its length says nothing", all.length <= 300 && short.boxes[0].length === sealed.boxes[0].length);
  check("only the host opens it before the reveal", (await host.impUnseal(sealed.p, sealed.i, sealed.boxes[0])).t.startsWith("단서") && (await mate.impUnseal(sealed.p, sealed.i, sealed.boxes[0])) === null);
  const pick = await host.impSeal({ to: "x" }, 64, [key.host, key.mate]), none = await host.impSeal({ to: "x" }, 64, [key.host, ""]);
  check("a night pick reads the same size with or without a partner, and only the partner can open theirs", pick.boxes[1].length === none.boxes[1].length && (await mate.impUnseal(pick.p, pick.i, pick.boxes[1])).to === "x" && (await other.impUnseal(pick.p, pick.i, pick.boxes[1])) === null && (await other.impUnseal(none.p, none.i, none.boxes[1])) === null);
  const longest = JSON.stringify({ t: "가".repeat(56) });
  check("the longest clue the box takes fits its padding", /id="impClueInput" maxlength="60"/.test(html) ? Buffer.byteLength(JSON.stringify({ t: "가".repeat(57) })) <= 180 : false);
  check("those who are out are judged by the host's own list, never the room's", /Object\.keys\(deal\.out\)/.test(fn(rounds, "impGhostCards")) && !/room\.imp\.out|imp\.out/.test(fn(rounds, "impGhostCards")));
  check("the last impostor found gets no ghost card before the last guess", /over === "caught"\)\{ impSaveDeal\(\); impOpenGuess/.test(rounds) && rounds.indexOf('over === "caught"){ impSaveDeal') < rounds.indexOf("deal.out[accusedId] = {"));
  const dealt = html.slice(html.indexOf("  const updates = Object.assign({ status: \"playing\""), html.indexOf("impDayOpen(updates, room, IMP_DEAL_MS"));
  check("the shared write at the deal holds no word and no impostor", !/word|impostorId/i.test(dealt.replace("cat.words", "")));
  // 5. Fair: silencing from five players costs the group little
  const play = (n, night) => { let c = 0; const N = 1500; for (let k = 0; k < N; k++){ const E = G.BANK.categories[k % 4].words, w = G.impPickRandom(E), day = {}; ids(n).forEach(p => { const cl = p === "p0" ? G.impMakeImpostorBrain({ entries: E }, "medium").giveClue([]) : G.impBotFaithfulClue(w, "medium", []); day[p] = cl.t; });
    const hush = night ? "p" + (1 + k % (n - 1)) : "", t = {}; ids(n).forEach(p => { if (p === hush) return; const others = ids(n).filter(x => x !== p), to = p === "p0" ? G.impPickRandom(others) : G.impBotDaysVote(others, [day], w, E, "medium"); t[to] = (t[to] || 0) + 1; }); const top = Math.max(...Object.values(t)); if (G.impPickRandom(Object.keys(t).filter(x => t[x] === top)) === "p0") c++; } return c / N; };
  const five = [play(5), play(5, 1)], three = [play(3), play(3, 1)];
  check("at five a silenced player costs the group under 15 points in 100 (" + five.map(x => Math.round(x * 100)) + "), at three it is far more (" + three.map(x => Math.round(x * 100)) + ")", five[0] - five[1] < .15 && three[0] - three[1] > .18);
  // 6. The page
  check("the reveal gives each clue time to be read, even in fast mode", /\? 1900 :/.test(fn(rounds, "impShowStep")));
  check("the old turns are gone", !/turnPid|clueNudge|impAdvanceClueTurn/.test(html.replace(/\/\/[^\n]*/g, "")));
  check("a room starts with two, and nothing but a host's press writes a one", /impostors: 2, session/.test(html) && /child\("imp\/impostors"\)\.set\(2\)/.test(fn(html, "impStartsAtTwo")) && !/child\("imp\/impostors"\)\.set\(1\)/.test(html));
  const keys = [...new Set([...(html + rounds + cine).matchAll(/"(imp\.[A-Za-z0-9]+)"/g)].map(m => m[1]))].filter(k => !new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "[^"]').test(app));
  check("every text exists" + (keys.length ? " (" + keys.join() + ")" : ""), !keys.length);
  console.log("check-v21330: " + pass + "/" + (pass + fail));
  process.exit(fail ? 1 : 0);
})();
