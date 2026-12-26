// check-v2-bot-roles.js — what Impostor's bots say about the Guardian and the Watchman, on the stand and in a last note
// (the owner, 26 December 2026: "no one is meant to know who is the guardian while they're having their time to choose", "Same for Watchman").
// Plays rounds of several days with the page's own code and counts the four parts apart: whoever is asked, claims, denies or keeps still
// is an impostor no more often than anybody else, says it in the same words and after the same pause.
// node tests/check-v2-bot-roles.js [rounds]        1200 without a number; TABLE=1 shows the figures
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, why) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (why ? "\n      " + why : "")); } };
const html = read("impostor.html"), talk = read("impostor-talk.js"), ears = read("impostor-ears.js"), rounds = read("impostor-rounds.js");

let seed = Number(process.env.SEED) || 11; const R = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(R() * a.length)], shuffle = a => a.map(x => [R(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);

// ── The page, without a page ──
const of = (s, n) => { const i = s.search(new RegExp("(^|\\n)function " + n + "\\(")); if (i < 0) throw new Error("no " + n); const e = s.indexOf("\n}", i), l = s.slice(i + 1, s.indexOf("\n", i + 1)); return /\}\s*(\/\/.*)?$/.test(l) && !/\{\s*$/.test(l) ? l : s.slice(i, e + 2); };
let now = 1e9, queue = [], kept = {}, sent = [];
class Clock extends Date { static now(){ return now; } }
const G = vm.createContext({ console, document: {}, Date: Clock, Math: Object.create(Math, { random: { value: R } }), setTimeout: (f, ms) => { queue.push([now + Math.max(0, ms || 0), queue.length, f]); return queue.length; }, clearTimeout(){}, sessionStorage: { setItem: (k, v) => { kept[k] = v; }, getItem: k => kept[k] || null } });
vm.runInContext("var window = globalThis, LANG = 'en'; var RRG = { strings: {}, langPref: () => LANG, t: (k, p) => { const s = RRG.strings[k]; return s ? s[LANG].replace(/\\{(\\w+)\\}/g, (m, n) => p && p[n] !== undefined ? p[n] : m) : k; } }; const impState = {}; let CHAT = null;", G);
vm.runInContext(read("impostor-bank.js") + "\n" + html.split("//__IMPOSTOR_PURE_START__")[1].split("//__IMPOSTOR_PURE_END__")[0], G);
vm.runInContext(["impDayKey", "impIsOut", "impAliveIds", "impVoterIds", "impPastClues", "impParts", "impPartsOf"].map(n => of(rounds, n)).join("\n") + "\n" + ["impPlayerOrder", "impSeatedIds", "impWatching", "impPlayerName", "impKo", "impIsHost", "impGridEntries", "impBotBrainFor", "impBotPoints", "impBotDays", "impBotDoubts", "impBotDoubtsThem", "impBotSendsAway", "impChatText"].map(n => of(html, n)).join("\n") +
  "\nfunction impHostDeal(){ return impState.deal; }\nfunction impBotSays(id, name, key, params){ CHAT({ from: id, name, key, params: params || {}, event: false }); }\nfunction say(f){ CHAT = f; }\n" + /const IMP_GUARD_MIN[^\n]+/.exec(rounds)[0] + "\n" + /const IMP_WATCH_MIN[^\n]+/.exec(rounds)[0] + "\nfunction impCinematic(){ return true; }\n" + /const IMP_BOT_TALK = [^\n]+/.exec(html)[0] + "\nthis.TALK = IMP_BOT_TALK; this.state = impState;", G);
vm.runInContext(ears + "\n" + talk, G);
const T = G.ImpTalkCore, LINES = {}; T.eachLine((k, l) => { LINES[k] = l; });
const run = until => { for (;;){ queue.sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (!queue.length || queue[0][0] > until) break; const q = queue.shift(); now = Math.max(now, q[0]); q[2](); } now = until; };

const holds = (text, words) => words.filter(w => /[가-힣]/.test(w) ? text.replace(/\s/g, "").includes(w.replace(/\s/g, "")) && w.length > 1 : new RegExp("\\b" + w.replace(/[^\w ]/g, ".") + "\\b", "i").test(text));

// ── Understanding ──
const say = JSON.parse(read("tests/impostor-role-lines.json")), cast = ["Mia", "Daniel", "민수"].map(n => ({ id: n, name: n, bot: false })).concat(["Ezra", "Lydia", "Titus"].map(n => ({ id: n, name: n, bot: true })));
const got = say.map(([text, act, who, part, bad]) => { const h = G.ImpEars.hear(text, { me: "Mia", players: cast, clues: { Ezra: ["bright"], Lydia: ["first light"], Titus: ["letters"] }, words: ["Morningstar", "새벽별"], phase: "debate", roles: true, last: { id: "Titus", about: null } });
  const a = act === "none" ? ["none", "trust", "agree", "unsure", "praise", "selfdefend"].includes(h.act) : h.act === act || act === "accuse" && h.act === "vote"; return a && (act === "none" || !who || h.who.includes(who)) && (act !== "claim" || typeof bad !== "boolean" || h.bad === bad) && (act !== "askpart" || !part || h.part === part); });
check("nine lines in ten about the parts are understood", got.filter(Boolean).length / got.length >= 0.9, got.filter(Boolean).length + " of " + got.length);
const off = ["ezra is sus", "who do you suspect", "에스라 수상해", "what does your clue mean ezra", "hi everyone", "단서 봤는데 이상해"].filter(x => G.ImpEars.hear(x, { me: "Mia", players: cast, clues: {}, words: [], phase: "debate", roles: true }).act !== G.ImpEars.hear(x, { me: "Mia", players: cast, clues: {}, words: [], phase: "debate" }).act);
check("a line without a part in it is read as before", !off.length, off.join("; "));

// ── Somebody who asks gets an answer, also when the bots have just talked a lot (v2.555.0 kept still after five lines of theirs) ──
{ const core = G.ImpTalkCore, log = [1, 2, 3, 4, 5].map(i => ({ at: 1000 + i, from: "b" + i, bot: true })).concat({ at: 1010, from: "Mia", bot: false }), T0 = { phase: "debate", log, lines: 5 };
  check("a question gets its answer after five lines by bots, a line of their own accord doesn't come", core.room4(T0, 1020, true, true) && !core.room4(T0, 1020, false, false) && !core.room4(Object.assign({}, T0, { lines: core.FLOOD + core.ASKED }), 1020, true, true) && !core.room4(Object.assign({}, T0, { phase: "vote", lines: core.SOFT }), 1020, true, true)); }

// ── A round too small for a Watchman, and the round's end ──
{ const core = G.ImpTalkCore, T0 = { bots: ["Ezra", "Lydia"], people: 2, phase: "debate", log: [], spoke: {}, once: {}, roles: true, watch: false, saved: [], tell: {}, was: {}, lines: 0 }, ask = (T, text) => { const h = G.ImpEars.hear(text, { me: "Mia", players: cast, clues: {}, words: [], phase: T.phase, roles: true }); return core.plan(T, h, { from: "Mia", at: 1, bot: false }, R).map(s => s.kind + " " + s.pid + " " + s.about); };
  const none = ["watchman, who did you see?", "파수꾼 누구 봤어?", "Ezra are you the Watchman?", "Ezra 파수꾼이야?", "I'm the Watchman and it's Ezra"].map(t => [t, ask(T0, t).join()]).filter(x => !/^noWatch/.test(x[1])); check("with too few for a Watchman, a bot says so", !none.length, JSON.stringify(none));
  const end = Object.assign({}, T0, { phase: "results", watch: true, was: { guard: "Lydia", watch: "Mia" } }); check("at the end the Guardian answers for itself, and a person's part is told by a bot", ask(end, "who was the Guardian?").join() === "wasPart Lydia Mia" && /^partWas \w+ Mia$/.test(ask(end, "누가 파수꾼이었어?").join()), JSON.stringify([ask(end, "who was the Guardian?"), ask(end, "누가 파수꾼이었어?")])); }

// ── Rounds ──
const BOTS = ["Ezra", "Lydia", "Hannah", "Titus", "Priscilla", "Silas", "Boaz", "Naomi"], PEOPLE = ["Mia", "Daniel"], LV = ["easy", "medium", "hard"], SIDE = p => p === "wolf" ? 1 : 0;
const asked = {}, claims = { guard: [0, 0], watch: [0, 0], found: [0, 0] }, heads = [0, 0], waits = {}, words = {}, stands = {}, notes = {}, stays = {}, leaked = [], twice = [], holesIn = [], wrong = [], finds = { real: [0, 0], made: [0, 0] }, blame = [0, 0];
const stayed = [], settled = [], nightNotes = [0, 0], sends = { talk: [[0, 0], [0, 0]], rounds: [[0, 0], [0, 0]] };
const count = (o, k, part, v) => { const t = (o[k] = o[k] || {}), x = (t[part] = t[part] || {}); x[v] = (x[v] || 0) + 1; };
const real = [0, 0], chance = [0, 0];   // how often the Watchman's bot finds an impostor, against pure chance
const QS = { part: [["are you the Guardian, {b}?", "guard"], ["{b} 수호자야?", "guard"], ["{b} are you the Watchman?", "watch"], ["{b} 파수꾼이에요?", "watch"], ["{b} what's your role?", ""]], saw: [["{b} who did you check last night?", "watch"], ["{b} 밤에 누구 확인했어?", "watch"]] };
function round(i){
  kept = {}; queue = []; now += 1e7; const size = 4 + i % 7, people = PEOPLE.slice(0, 1 + i % 2), ids = shuffle(people.concat(shuffle(BOTS).slice(0, size - people.length))), wolves = shuffle(ids).slice(0, size >= 7 ? 2 : 1), civ = shuffle(ids.filter(x => !wolves.includes(x)));
  const guardian = civ[0], watchman = size >= 7 ? civ[1] : null, cat = G.IMPOSTOR_BANK.categories[i % G.IMPOSTOR_BANK.categories.length], word = pick(cat.words), players = {};
  const PART = id => wolves.includes(id) ? "wolf" : id === guardian ? "guardian" : id === watchman ? "watchman" : "civilian", bot = id => !people.includes(id);
  ids.forEach((id, k) => { players[id] = { name: id, joinedAt: k + 1, isBot: bot(id), difficulty: bot(id) ? pick(LV) : undefined }; });
  const imp = { phase: "clues", day: 1, days: wolves.length > 1 ? 5 : 2, size, categoryId: cat.id, grid: cat.words.map(e => e.w), turnOrder: ids, clues: {}, out: {}, past: {} }, room = { status: "playing", round: 7e6 + i, hostId: people[0], players, imp };
  const N = { saved: [] }, deal = { round: 7e6 + i, word: word.w, impostorIds: wolves, impostorId: wolves[0], guardianId: guardian, watchmanId: watchman, out: imp.out, votes: [], clues: {}, categoryId: cat.id };
  Object.assign(G.state, { room, code: "ROLE", playerId: people[0], deal, botBrains: {}, roomRef: { child: () => ({ set: () => ({ catch(){} }) }) } });
  G.LANG = i % 2 ? "ko" : "en"; let waiting = null; const used = {}, log = [];
  const look = (m, where) => { for (const g of ["en", "ko"]){ G.LANG = g; const t = G.impChatText(m.key, m.params); if (/\{|undefined|“”/.test(t)) holesIn.push(m.key); if (holds(t.replace(/“[^”]*”/g, ""), G.impWordForms(word)).length) leaked.push(t); } G.LANG = i % 2 ? "ko" : "en"; if (used[m.key]) twice.push(m.key); used[m.key] = 1; };
  if (process.env.READ) console.log("\n== " + ids.map(x => x + (x === guardian ? " (Guardian)" : x === watchman ? " (Watchman)" : wolves.includes(x) ? " (impostor)" : "")).join(", ") + "  word " + word.w);
  G.say(m => { m.at = now; log.push(m); look(m); if (process.env.READ) console.log("   " + m.from + ": " + G.impChatText(m.key, m.params)); const p = PART(m.from), kind = m.key.split(".")[2]; if (!G.impAliveIds(room).includes(m.from)) wrong.push(m.from);
    if (waiting && waiting.to === m.from && !waiting.done){ waiting.done = true; const w = waiting.kind; count(asked, w, p, /^(claim(Guard|Watch)|found|toldYou)/.test(kind) ? "tells" : kind); { const g = /^(claim(Guard|Watch)|found|toldYou)/.test(kind) ? "telling " + (SIDE(p) ? "impostor" : "others") : p; if (w === "part" && size >= 7 || g !== p) (waits[g] = waits[g] || []).push(now - waiting.at); } if (/Hush|sawNone|savedMe/.test(kind)) count(words, kind, SIDE(p), m.key); }
    if (/^(claim(Guard|Watch)|found)/.test(kind) && !log.some(x => x !== m && x.from === m.from && /\.(claim(Guard|Watch)|found)/.test(x.key || ""))) claims[/Guard/.test(kind) ? "guard" : "watch"][SIDE(p)]++;
    G.ImpTalk.hear([m]); });
  const alive = () => G.impAliveIds(room), human = (text, to, kind) => { waiting = to ? { to, kind, at: now, done: false } : null; const from = people.find(p => alive().includes(p)); if (!from) return; if (process.env.READ) console.log(" " + from + ": " + text); G.ImpTalk.hear([{ from, name: from, text, event: false, at: now }]); run(now + 8000); if (waiting && !waiting.done) count(asked, kind, PART(to), "silent"); waiting = null; };
  const watch = () => { if (!watchman || !alive().includes(watchman)) return; const may = alive().filter(y => y !== watchman && !(y in (deal.known || {}))); if (!may.length) return; const x = G.impBotWatches(may, only => G.impBotPoints(room, deal, watchman, only), R), n = may.filter(y => wolves.includes(y)).length / may.length;
    if (imp.day > 1){ real[0] += wolves.includes(x) ? 1 : 0; real[1]++; chance[0] += n; chance[1]++; } (deal.known = deal.known || {})[x] = wolves.includes(x); };
  watch();   // the first night, before any clue
  for (let day = 1; day <= 3; day++){
    imp.day = day; imp.phase = "clues"; alive().forEach(id => { const lv = players[id].difficulty || "medium", c = wolves.includes(id) ? G.impBotBrainFor(id, G.impGridEntries(imp), lv).giveClue([]) : G.impBotFaithfulClue(word, lv, Object.values(imp.clues), R, cat.words); imp.clues[id] = { text: c ? c.t : "", ko: c ? c.k : "" }; });
    imp.phase = "debate"; run(now + 500); if (i % 3 === 0) G.ImpTalk.open(room, G.TALK); run(now + 16000);
    const bots = shuffle(alive().filter(bot)); if (!bots.length) break; if (day === 1) alive().filter(bot).forEach(b => heads[SIDE(PART(b))]++);
    if (N.saved.includes(bots[0]) || day > 1 && N.saved.length && alive().includes(N.saved[0]) && bot(N.saved[0])) human(R() < 0.5 ? N.saved[0] + " who saved you?" : N.saved[0] + " 누가 살려줬어?", N.saved[0], "saved");
    const [q] = pick(QS.part.filter(x => watchman || x[1] !== "watch")); human(q.replace("{b}", bots[0]), bots[0], "part");
    if (watchman && bots[1]){ human(pick(QS.saw)[0].replace("{b}", bots[1]), bots[1], "saw"); human(R() < 0.5 ? "watchman, who did you see?" : "파수꾼 누구 봤어?"); }
    alive().filter(bot).forEach(b => { const v = G.ImpTalk.vote(room, b); if (v && N.saved.includes(v)) wrong.push("vote for a saved one"); });
    // the stand
    const on = pick(alive()); imp.phase = "stand"; imp.stand = { pid: on };
    { const n = log.length, me = people.find(p => alive().includes(p)); if (me){ human(R() < 0.5 ? on + " why did you give that clue?" : on + " 왜 그 단서 썼어요?"); if (log.slice(n).some(m => m.from === on)) wrong.push("whoever stands there answers beside their speech"); if (log.slice(n).some(m => (on === me) !== /laterStandYou/.test(m.key))) wrong.push("the wrong words to whoever stands there"); } }
    { const b = alive().filter(x => bot(x) && x !== on)[0]; if (b){ const n = log.length; human(b + " are you the Guardian?", b, "beside"); if (log.slice(n).some(m => !/\.(later|help)Stand(You)?\./.test(m.key))) wrong.push("talk beside the stand"); } } if (bot(on)){ const s = G.ImpTalk.speech(room, on); s.forEach(x => look(x)); if (process.env.READ) console.log(" [stand] " + on + ": " + s.map(x => G.impChatText(x.key, x.params)).join(" / ")); if (!s.length || s.length > 2) wrong.push("speech " + s.length); if (s[0]) count(stands, "first", PART(on), /^(claim|found)/.test(s[0].kind) ? "tells" : s[0].kind); if (s[1]) count(stands, "second", PART(on), s[1].kind); }
    alive().filter(b => bot(b) && b !== on).forEach(b => { const s = G.ImpTalk.stay(room, b, on), M = G.ImpTalk._state.minds[b], f = M && M.told && M.finds.filter(x => x.id === on && !x.gone)[0], side = SIDE(PART(on)); if (s === null) return; if (f && s === f.bad || b === watchman && deal.known && on in deal.known && s === deal.known[on]) stayed.push(b); if (PART(b) !== "wolf"){ sends.talk[side][s ? 1 : 0]++; sends.rounds[side][G.impBotSendsAway(room, deal, b, on) ? 0 : 1]++; } });
    alive().filter(b => bot(b) && b !== on).forEach(b => count(stays, SIDE(PART(on)) ? "for an impostor" : "for a civilian", PART(b), G.ImpTalk.stay(room, b, on) ? "stay" : "away"));
    imp.phase = "decide"; { const n = log.length; human("what now?"); human("도와줘"); if (log.slice(n).some(m => !/\.(later|help)Decide\./.test(m.key) || m.from === on)) wrong.push("talk while choosing " + log.slice(n).map(m => m.key)); } imp.phase = "stand";
    if (R() < 0.6){ if (bot(on)){ const n = G.ImpTalk.note(room, on); if (n) look(n); if (n && process.env.READ) console.log(" [note] " + on + ": " + G.impChatText(n.key, n.params)); count(notes, "note", PART(on), n ? n.kind : "none"); if (n && n.kind === "noteGuard" && PART(on) === "civilian") wrong.push("a civilian's note claims"); }
      imp.past[day] = { clues: imp.clues, votes: {} }; imp.out[on] = { role: wolves.includes(on) ? "impostor" : "innocent", day }; }
    if (!wolves.some(w => alive().includes(w)) || alive().length <= 3) break;
    // the night
    imp.phase = "night"; imp.clues = {}; run(now + 9000); const pool = alive().filter(x => !wolves.includes(x)), hit = G.impBotNightPick(pool, [], wolves, R, N.saved), safe = alive().includes(guardian) && (R() < 0.3 ? hit : G.impBotGuards(alive(), guardian, N.saved, R)) === hit; (imp.nights = imp.nights || {})[day + 1] = safe ? { s: hit } : { t: hit }; if (safe){ N.saved.push(hit); deal.saved = N.saved; } else {
      imp.day = day + 1;   /* as the page has it: the new day has begun, nobody has given a clue */
      if (bot(hit)){ const n = G.ImpTalk.note(room, hit); nightNotes[1]++; if (n){ nightNotes[0]++; look(n); if (n.params && n.params.pid && !alive().includes(n.params.pid)) wrong.push("a note about somebody who is out"); } if (G.ImpTalk._state.mindsOf === G.state.code + ":" + G.impDayKey(room)) settled.push(hit); }
      imp.out[hit] = { role: "innocent", day, night: true }; }
    imp.day = day + 1; watch();
  }
}
const N0 = +process.argv[2] || 1200, table = process.env.TABLE; for (let i = 0; i < N0; i++) round(i);
{ const x = real[0] / chance[0]; check("a made-up night finds an impostor as often as the Watchman's bot does", Math.abs(x - +/SEES_BAD = ([\d.]+)/.exec(talk)[1]) < 0.25, x.toFixed(2) + " times chance"); if (table) console.log("the Watchman's bot finds an impostor " + x.toFixed(2) + " times chance"); } if (table) console.log(JSON.stringify({ asked, claims, heads, stands, notes, stays }, null, 1));
const sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0), shareOf = (o, parts, v) => { let a = 0, n = 0; parts.forEach(p => { a += (o[p] || {})[v] || 0; n += sum(o[p]); }); return [a, n]; }, z = ([a, n], [b, m]) => { const p = (a + b) / (n + m); return (a / n - b / m) / Math.sqrt(Math.max(1e-9, p * (1 - p) * (1 / n + 1 / m))); }, pc = ([a, n]) => (100 * a / n).toFixed(1) + "% of " + n;
const GOOD = ["civilian", "guardian", "watchman"];
for (const k of ["part", "saw"]){ const a = shareOf(asked[k], ["wolf"], "tells"), b = shareOf(asked[k], GOOD, "tells"); check("asked (" + k + "), an impostor tells of a part as often as the others", Math.abs(z(a, b)) < 3.3, pc(a) + ", others " + pc(b)); const q = shareOf(asked[k], ["wolf"], "silent"), r = shareOf(asked[k], GOOD, "silent"); check("asked (" + k + "), nobody keeps still more often", Math.abs(z(q, r)) < 3.3, pc(q) + ", others " + pc(r)); }
{ const a = shareOf(stands.first, ["wolf"], "tells"), b = shareOf(stands.first, GOOD, "tells"); check("on the stand too", Math.abs(z(a, b)) < 3.3, pc(a) + ", others " + pc(b)); }
{ const f = g => waits[g].reduce((a, b) => a + b, 0) / waits[g].length, apart = l => { const x = l.filter(g => (waits[g] || []).length > 40), v = x.map(f); const se = Math.sqrt(x.map(g => 640 ** 2 / waits[g].length).sort((p, q) => q - p).slice(0, 2).reduce((p, q) => p + q, 0)); return [(Math.max(...v) - Math.min(...v)) / Math.max(4 * se, Math.min(...v) * 0.05), x.map(g => g + " " + Math.round(f(g)) + " ms of " + waits[g].length).join(", ")]; };
  const a = apart(["civilian", "guardian", "watchman", "wolf"]), b = apart(["telling impostor", "telling others"]); if (table) console.log(a[1]); check("the pause before not telling is the same for all four parts", a[0] < 1, a[1]); check("the pause before telling is the same, true or not", b[0] < 1, b[1]); }
for (const k in words){ const [c, w] = [words[k][0] || {}, words[k][1] || {}], n = sum(c), m = sum(w); if (m < 60) continue; let chi = 0, df = -1; [...new Set([...Object.keys(c), ...Object.keys(w)])].forEach(x => { const t = (c[x] || 0) + (w[x] || 0), e = t * n / (n + m), g = t * m / (n + m); chi += ((c[x] || 0) - e) ** 2 / e + ((w[x] || 0) - g) ** 2 / g; df++; }); check("the same words for both sides: " + k, chi < df + 4.5 * Math.sqrt(2 * df), "chi " + chi.toFixed(1) + " for " + df); }
check("a note at night settles nobody's mind for the new day, and everybody has one", nightNotes[1] > 50 && !settled.length && nightNotes[0] === nightNotes[1], settled.length + ", " + nightNotes.join(" of "));
check("Send away or Stay fits what a bot said it saw, and what the Watchman's bot knows", !stayed.length, stayed.length + " times");
{ const p = (o, i) => o[i][0] / (o[i][0] + o[i][1]), d = [0, 1].map(i => p(sends.talk, i) - p(sends.rounds, i)); check("bots send away as often as a round is measured with", d.every(x => Math.abs(x) < 0.06), JSON.stringify(sends)); }
check("a civilian never claims a part", !((asked.part.civilian || {}).tells) && !((asked.saw.civilian || {}).tells) && !((stands.first.civilian || {}).tells));
check("the real ones and the impostors both claim", ["guard", "watch"].every(k => claims[k][0] > 5 && claims[k][1] > 5), JSON.stringify(claims));
check("no line holds the word", !leaked.length, leaked[0]); check("no line has a hole in it", !holesIn.length, holesIn[0]); check("nothing is said twice in a round", !twice.length, twice.slice(0, 3).join()); check("whoever is out says nothing, and nobody votes for somebody who was saved", !wrong.length, wrong.length + " " + wrong[0]);
console.log("check-v2-bot-roles: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
