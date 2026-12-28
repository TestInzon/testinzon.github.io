// v2.401.0: how strong the bots are, in all three games. The owner, 26 Dec 2026: "tailor the difficulties of the bots so that
// they're neither too easy or too hard on all of the three games." Pretend players of three kinds play whole rounds against
// each level, with the pages' own numbers, clocks and points; the shares below are what a level is held to.
//   node tests/check-v24010.js          the checks       node tests/check-v24010.js table    every share, to read
// The players. Speeds are measured: averages as in PACE (app-common.js), the spread from the same two studies (typing on a phone 36.2
// words a minute, SD 13.2, Palin et al. 2019; at a keyboard 51.6, SD 20.2, Dhakal et al. 2018). Beginner, average and strong are the
// tenth, the middle and the ninetieth of a hundred people. How much of the passage each has by heart is ASSUMED, nobody has measured it:
// So is the spread in tapping, a quarter (choosing among a few things differs less from one person to the next than typing does).
// By heart: a beginner 35 to 70 of 100 words, an average player 75 to 96, a strong one 95 to 100. Korean has no measured spread: the English one is used.
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const app = read("app-common.js"), st = read("stamp.html"), fv = read("fast-victorious.html"), im = read("impostor.html");
const from = (s, n) => { const i = s.search(new RegExp("\\n(async )?function " + n + "\\(")); return i < 0 ? "" : s.slice(i, s.indexOf("\n}", i) + 2); };
const between = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b));
let seed = 7;   // the same players every time
const R = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const N = () => Math.sqrt(-2 * Math.log(R() + 1e-12)) * Math.cos(6.28318 * R()), draw = (a, b) => a + R() * (b - a);

const c = { window: {} }; vm.createContext(c);
for (const v of ["niv2011", "korean"]) vm.runInContext(read("translations-" + v + ".js"), c);
vm.runInContext(between(app, "//__PACE_START__", "//__PACE_END__") + "\nthis.PACE = PACE; this.keysOf = paceKeys;", c);
vm.runInContext(between(st, "//__PURE_START__", "//__ST_PURE_END__") + "\nObject.assign(this, { SC: ST_SCORES, pts: stWordPoints, pause: stPauseMs });", c);
c.RRG = { pace: { P: c.PACE } }; c.stPauseMs = c.pause;
vm.runInContext("(function(){" + between(st, "//__BOT_PURE_START__", "//__BOT_PURE_END__").replace(/[\s\S]*?(?=const BOT_NAME_POOL)/, "") + "\nObject.assign(RRG, { SD: BOT_DIFFICULTIES, wait: stBotWordDelayMs }); })();", c);
const F = { Math: Object.create(Math, { random: { value: R } }) }; vm.createContext(F);
vm.runInContext(between(fv, "//__BOT_PURE_START__", "//__BOT_PURE_END__") + from(fv, "targetTimeMs") + /const TARGET_TIME_WPM[^\n]+\n[^\n]+/.exec(fv)[0].replace(/const /g, "var ") + "\n" +
  /const MP_GRACE_FRACTION[^\n]+\n[^\n]+/.exec(fv)[0].replace(/const /g, "var ") + from(fv, "graceMsFor") + "\nObject.assign(this, { D: BOT_DIFFICULTIES, dur: botDurationMs });", F);
const P = c.PACE, V = {};
for (const [l, v] of [["en", "niv2011"], ["ko", "korean"]]) V[l] = [].concat(...c.window.__TRANS_PARTS[v].map(x => x.verses.map(y => c.tokeniseWords(y[1]).map(t => t.raw))));
function passage(l, n){ for (;;){ const out = []; let k = Math.floor(R() * V[l].length), w = 0; while (w < n && k < V[l].length){ out.push(V[l][k]); w += V[l][k++].length; } if (w >= n * 0.8) return out; } }
const SPREAD = { phone: 13.22 / 36.17, keyboard: 20.2 / 51.56, tap: 0.25 };
const WHO = { beginner: { z: -1.28, know: [0.35, 0.70] }, average: { z: 0, know: [0.75, 0.96] }, strong: { z: 1.28, know: [0.95, 1] } };
const speed = (who, dev) => Math.max(0.3, 1 + SPREAD[dev] * (WHO[who].z + 0.35 * N()));

// Fast & Victorious: more words right wins, then the quicker one; whoever is not done when the clock after the first runs out hands in what is there
// quick: somebody else in the room, as quick as Hard, is home first and starts that clock
function fvWins(level, who, dev, lang, n, quick){
  const w = [].concat(...passage(lang, n)), t = w.length, D = F.D[level], bad = Math.min(t, Math.round((1 - draw(D.minAcc, D.maxAcc)) * t));
  const bot = { right: t - bad, ms: F.dur(t, level, lang === "ko" ? "korean" : "niv2011", R()) }, me = { right: 0, ms: 0 }, k = draw(...WHO[who].know), sp = speed(who, dev);
  w.forEach(x => { const known = R() < k; if (known) me.right++; if (known || R() < 0.5) me.ms += (c.keysOf(x) + 1) / P.keys[lang][dev] * 60000 / sp; });
  me.ms += Math.ceil(t / P.wordsAThought) * P.thinkMs / Math.sqrt(sp);
  const first = Math.min(bot.ms, me.ms, quick ? F.dur(t, "hard", "niv2011") : Infinity), end = first + F.graceMsFor(first, t);
  for (const x of [bot, me]) if (x.ms > end){ x.right = Math.round(x.right * end / x.ms); x.ms = end; }
  return me.right !== bot.right ? me.right > bot.right : me.ms < bot.ms;
}
// Stamp the Word: a word not known is guessed from the sentence and the few chips one time in two, and better after each wrong tap
function stWins(level, who, lang, n, hidden, limit){
  const D = c.RRG.SD[level], vs = passage(lang, n), masks = vs.map(v => { const m = v.map((_, i) => i).filter(() => R() < hidden); return m.length ? m : [0]; });
  const run = tap => { const o = { pts: 0, ms: 0, done: [] }; let row = 0; for (const m of masks){ for (let j = 0; j < m.length; j++) for (let wrong = 0; ; wrong++){
    const a = tap(m[j] - (j ? m[j - 1] + 1 : 0), wrong, m.length - j); o.ms += a.ms; if (limit && o.ms > limit) return o; if (a.ok){ o.pts += c.pts(++row); break; } row = 0; } o.pts += c.SC.verse; o.done.push(o.ms); } return o; };
  const acc = draw(D.minAcc, D.maxAcc), bot = run((reads, wrong) => ({ ms: c.RRG.wait(level, reads, lang, wrong, R), ok: R() < acc }));
  const k = draw(...WHO[who].know), sp = Math.max(0.3, 1 + SPREAD.tap * (WHO[who].z + 0.35 * N())); let known = false;
  const me = run((reads, wrong, left) => { if (!wrong) known = R() < k; const ok = known ? R() < 0.98 : R() < Math.max(1 / Math.max(1, Math.max(4, left) - wrong), Math.min(0.9, 0.5 + 0.2 * wrong));
    return { ok, ms: c.pause(wrong) + ((wrong ? 0 : reads * 60000 / P.read[lang]) + P.thinkMs * (known ? 1 : 1.5) + P.tapMs) / sp * (0.75 + R() * 0.5) }; });
  vs.forEach((_, i) => { const a = me.done[i] ?? Infinity, b = bot.done[i] ?? Infinity; if (a < Infinity || b < Infinity) (a <= b ? me : bot).pts += c.SC.firstStamp; });
  return me.pts !== bot.pts ? me.pts > bot.pts : me.ms <= bot.ms;
}
const LEVELS = ["easy", "medium", "hard"], M = 400, show = process.argv[2] === "table", rows = [];
const share = f => { let n = 0; for (let i = 0; i < M; i++) if (f()) n++; return Math.round(100 * n / M); };
const GAMES = [];
for (const lang of ["en", "ko"]){
  for (const dev of ["phone", "keyboard"]) for (const n of [15, 60, 250]) GAMES.push([`Fast & Victorious, ${lang}, ${dev}, ${n} words`, (l, w) => fvWins(l, w, dev, lang, n)]);
  for (const [n, h, s] of [[20, 0.3, 0], [80, 0.3, 0], [80, 1, 90], [250, 0.6, 180]]) GAMES.push([`Stamp the Word, ${lang}, ${n} words, ${h * 100}% hidden${s ? ", " + s + " s" : ""}`, (l, w) => stWins(l, w, lang, n, h, s * 1000)]);
}
for (const [name, f] of GAMES){
  const r = {}; for (const w in WHO) r[w] = LEVELS.map(l => share(() => f(l, w)));
  if (show) console.log(name.padEnd(52), Object.keys(r).map(w => w + " " + r[w].map(x => x + "%").join(" ")).join("   "));
  check(`${name}: a beginner beats Easy most of the time (${r.beginner[0]}%)`, r.beginner[0] >= 60 && r.beginner[0] <= 88);
  // (v2.462.0) Fast & Victorious's Hard types as the owner does ("match the hard bot to my timing"), so a strong player wins less often
  // there: about one time in four with a few words, two in five with many, where one more word right decides. Stamp's Hard is as it was
  check(`${name}: Hard pushes a strong player and can be beaten (${r.strong[2]}%)`, r.strong[2] >= (/^Fast/.test(name) ? 20 : 36) && r.strong[2] <= 78);
  check(`${name}: the levels stand in order for everybody`, Object.values(r).every(x => x[0] >= x[1] && x[1] >= x[2]) && r.average[0] >= 90 && r.average[2] <= 20);
}

// (v2.511.0) The owner, 26 Dec 2026: "Adjust medium to be 50/50 winning against average players": in every kind of round, not only on average.
// 2,000 rounds of each kind leave about 1 in 100 to chance. With a few words the time decides more often, so there somebody at a keyboard still wins 52 to 58 and on a phone 47 to 51:
// no bot can be even with both. Before, an average player won 52 to 64 in Fast & Victorious and 47 to 62 in Stamp the Word.
const EVEN = { fv: [], st: [] }, even = (g, name, n, f) => { let k = 0; for (let i = 0; i < n; i++) if (f()) k++; const p = 100 * k / n; EVEN[g].push(p); if (show) console.log("average v Medium, " + name.padEnd(46), p.toFixed(1) + "%");
  check(`${name}: Medium is even with an average player (${p.toFixed(1)}%)`, p >= 43.5 && p <= 59.5); };
for (const lang of ["en", "ko"]){
  for (const dev of ["phone", "keyboard"]) for (const n of [8, 15, 30, 60, 120, 250, 600]) even("fv", `Fast & Victorious, ${lang}, ${dev}, ${n} words`, 2000, () => fvWins("medium", "average", dev, lang, n));
  for (const dev of ["phone", "keyboard"]) for (const n of [15, 81, 250]) even("fv", `Fast & Victorious, ${lang}, ${dev}, ${n} words, a quick one in the room`, 2000, () => fvWins("medium", "average", dev, lang, n, true));
  for (const [n, h, s] of [[10, 1, 0], [20, 0.3, 0], [20, 1, 0], [40, 0.3, 60], [80, 0.3, 0], [80, 0.6, 0], [80, 1, 0], [80, 1, 90], [250, 0.3, 180], [250, 0.6, 180], [250, 1, 180]])
    even("st", `Stamp the Word, ${lang}, ${n} words, ${h * 100}% hidden${s ? ", " + s + " s" : ""}`, 1200, () => stWins("medium", "average", lang, n, h, s * 1000));
}
for (const g in EVEN){ const m = EVEN[g].reduce((a, b) => a + b) / EVEN[g].length; if (show) console.log(g, "all kinds together", m.toFixed(1) + "%"); check(`${g}: 50 in 100 over all kinds of rounds (${m.toFixed(1)}%)`, Math.abs(m - 50) <= 2.5); }

// Impostor: five seats. How a clue sounds to somebody who knows the word: it fits; it is loose, fitting the whole topic; it is about another word
const I = { window: {}, Math: Object.create(Math, { random: { value: R } }) }; vm.createContext(I);
vm.runInContext(read("impostor-bank.js") + "\n" + between(im, "//__IMPOSTOR_PURE_START__", "//__IMPOSTOR_PURE_END__") + "\nthis.G = { BANK: window.IMPOSTOR_BANK, impClueWordScore, impMakeImpostorBrain, impBotFaithfulClue, impBotDaysVote, impTallyVotes, impPickRandom, impSuspicion: IMP_SUSPICION };", I);
const G = I.G, pick = G.impPickRandom, OWN = ["he is always near", "what we hope for", "my favourite", "a great comfort", "sounds familiar"];
const strength = {}; G.BANK.categories.forEach(k => k.words.forEach(w => w.clues.forEach(x => { strength[x.t] = x.s; })));
const hears = (cl, w) => cl.own || (G.impClueWordScore(cl.t, w) > 0 ? 0.6 : [0, 1.3, 3, 6][strength[cl.t] || 3]), SHARP = { beginner: 1, average: 1.6, strong: 2.4 };
const own = good => ({ t: pick(OWN), own: good ? (R() < 0.8 ? 0.6 : 1.3) : (R() < 0.5 ? 1.3 : 3) });
function table(kind, level, skill){   // kind: who is a bot. "people": only the impostor; "bots": all but p0; "me": all but p0, who is the impostor
  const E = pick(G.BANK.categories).words, w = pick(E), ids = ["p0", "p1", "p2", "p3", "p4"], wolf = kind === "me" ? "p0" : "p1", bot = i => kind === "people" ? i === wolf : i !== "p0";
  const brain = G.impMakeImpostorBrain({ entries: E }, level, R), said = {}, prior = [], text = {}, v = {};
  ids.forEach(i => { let x; if (!bot(i)) x = own(i !== wolf); else if (i === wolf) x = brain.giveClue([]); else { x = G.impBotFaithfulClue(w, level, prior, R, E); prior.push({ text: x.t, ko: x.k }); } said[i] = x; text[i] = x.t; });
  ids.forEach(i => { const o = ids.filter(x => x !== i); if (bot(i)) v[i] = i === wolf ? brain.vote(text, i) : G.impBotDaysVote(o, [text], w, E, level, R);
    else if (i === wolf) v[i] = pick(o); else { const s = o.map(x => Math.pow(hears(said[x], w), SHARP[skill])); let at = R() * s.reduce((a, b) => a + b, 0), k = 0; while ((at -= s[k]) >= 0 && k < 3) k++; v[i] = o[k]; } });
  const t = G.impTallyVotes(v, ids), a = t.accused || pick(t.leaders);
  return { caught: a === wolf, blamed: a === "p0", wrong: bot(wolf) && hears(said[wolf], w) >= 3, named: kind === "bots" && a === wolf && brain.steal(ids.filter(i => i !== wolf).map(i => ({ text: text[i], by: i })), wolf, 1)[0] === w.w };
}
const imp = LEVELS.map(level => { const o = {}, play = (kind, skill) => Array.from({ length: kind === "people" ? 3000 : 700 }, ()   /* 700 people alone were too few: a gap of 11 looked like 2 once */ => table(kind, level, skill)), of = (l, k) => Math.round(100 * l.filter(x => x[k]).length / l.length);
  const people = play("people", "average"), bots = play("bots", "average"), me = play("me", "average");
  Object.assign(o, { found: of(people, "caught"), wrong: of(people, "wrong"), caught: of(bots, "caught"), blamed: of(bots, "blamed"), won: of(bots, "caught") - of(bots, "named"), me: of(me, "caught") });
  if (show) console.log("Impostor, " + level + ":", JSON.stringify(o)); return o; });
const down = (k, by) => imp[0][k] - by >= imp[1][k] && imp[1][k] - by >= imp[2][k], up = (k, by) => imp[0][k] + by <= imp[1][k] && imp[1][k] + by <= imp[2][k], say = k => imp.map(o => o[k] + "%").join(", ");
check("Impostor: people find an Easy impostor bot most often, a Hard one least (" + say("found") + ")", down("found", 4) && imp[0].found >= 60 && imp[2].found <= 55);
check("Impostor: Easy slips, Hard hardly ever says something plainly about another word (" + say("wrong") + ")", down("wrong", 10) && imp[2].wrong <= 20);
check("Impostor: a person who is the impostor is found by Easy bots least, by Hard ones most (" + say("me") + ")", up("me", 5) && imp[0].me <= 40 && imp[2].me <= 68);
check("Impostor: with bots at every other seat both sides win about as often, at every level, now that the last guess decides (" + say("won") + ")", imp.every(o => o.won >= 28 && o.won <= 60));
check("Impostor: an honest person in their own words is rarely blamed (" + say("blamed") + ")", imp.every(o => o.blamed <= 33));
// nothing a bot does in the talk depends on its side but whom it names
const talks = read("impostor-talk.js"), lines = from(talks, "open");
check("Impostor: bots speak and doubt as often on either side (every word they say: check-v2-bot-talk.js)", /talk\[\(room\.players\[pid\] \|\| \{\}\)\.difficulty\] \|\| talk\.medium\)\.speaks/.test(lines) && /talk\[M\.level\] \|\| talk\.medium\)\.doubts/.test(lines) && !/impostor/i.test(lines) && /ImpTalk\.open\(room, IMP_BOT_TALK\)/.test(im));
check("Impostor: a bot impostor still gets the topic's words only", /impMakeImpostorBrain\(\{ entries: entries \}, difficulty, Math\.random\)/.test(im));
console.log("check-v24010: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
