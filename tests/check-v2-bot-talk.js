// Impostor's bots answer the chat (impostor-ears.js, impostor-talk.js). The owner, 26 Dec 2026: "should we let bots to respond to the
// chat in impostor, responses depend on what was said in the chat", and before that "prioritise the impostors being able to keep their
// identity hidden". Whole debates are played here with the page's own code, a pretend clock and pretend people, and everything a bot
// does is counted for impostors and civilians apart: whether it answers, how soon, with what kind of line, how often it speaks up.
//   node tests/check-v2-bot-talk.js            the checks       node tests/check-v2-bot-talk.js 20000 table      more debates, every number
// tests/impostor-lines.json: lines as people type them, in English and Korean, written for this and not by real players. "unseen" are
// the ones that were kept back until the reader was done (80 in 100 were understood then; it has been taught some of them since).
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, why) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (why ? "\n      " + why : "")); } };
const html = read("impostor.html"), talk = read("impostor-talk.js"), ears = read("impostor-ears.js"), rounds = read("impostor-rounds.js");
const N = Number(process.argv[2]) || 1500, table = process.argv.includes("table");
let seed = Number(process.env.SEED) || 11; const R = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(R() * a.length)], shuffle = a => a.map(x => [R(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);

// ── The page, without a page ──
const of = (s, n) => { const i = s.search(new RegExp("(^|\\n)function " + n + "\\(")); if (i < 0) throw new Error("no " + n); const e = s.indexOf("\n}", i), l = s.slice(i + 1, s.indexOf("\n", i + 1)); return /\}\s*(\/\/.*)?$/.test(l) && !/\{\s*$/.test(l) ? l : s.slice(i, e + 2); };
let now = 1e9, queue = [], kept = {}, sent = [];
class Clock extends Date { static now(){ return now; } }
const G = vm.createContext({ console, document: {}, Date: Clock, Math: Object.create(Math, { random: { value: R } }), setTimeout: (f, ms) => { queue.push([now + Math.max(0, ms || 0), queue.length, f]); return queue.length; }, clearTimeout(){}, sessionStorage: { setItem: (k, v) => { kept[k] = v; }, getItem: k => kept[k] || null } });
vm.runInContext("var window = globalThis, LANG = 'en'; var RRG = { strings: {}, langPref: () => LANG, t: (k, p) => { const s = RRG.strings[k]; return s ? s[LANG].replace(/\\{(\\w+)\\}/g, (m, n) => p && p[n] !== undefined ? p[n] : m) : k; } }; const impState = {}; let CHAT = null;", G);
vm.runInContext(read("impostor-bank.js") + "\n" + html.split("//__IMPOSTOR_PURE_START__")[1].split("//__IMPOSTOR_PURE_END__")[0], G);
vm.runInContext(["impDayKey", "impIsOut", "impAliveIds", "impVoterIds", "impPastClues"].map(n => of(rounds, n)).join("\n") + "\n" + ["impPlayerOrder", "impSeatedIds", "impWatching", "impPlayerName", "impKo", "impIsHost", "impGridEntries", "impBotBrainFor", "impBotPoints", "impBotDays", "impBotDoubts", "impBotDoubtsThem", "impBotSendsAway", "impChatText"].map(n => of(html, n)).join("\n") +
  "\nfunction impHostDeal(){ return impState.deal; }\nfunction impBotSays(id, name, key, params){ CHAT({ from: id, name, key, params: params || {}, event: false }); }\nfunction say(f){ CHAT = f; }\n" + /const IMP_BOT_TALK = [^\n]+/.exec(html)[0] + "\nthis.TALK = IMP_BOT_TALK; this.state = impState;", G);
vm.runInContext(ears + "\n" + talk, G);
const T = G.ImpTalkCore, LINES = {}; T.eachLine((k, l) => { LINES[k] = l; });
const run = until => { for (;;){ queue.sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (!queue.length || queue[0][0] > until) break; const q = queue.shift(); now = Math.max(now, q[0]); q[2](); } now = until; };

// ── The lines a bot can say ──
const all = Object.entries(LINES), forms = [].concat(...G.IMPOSTOR_BANK.categories.map(c => c.words)).flatMap(e => [e.w, e.ko]);
check("every line stands in English and Korean, with the same names and clues in both", all.length > 200 && all.every(([, l]) => l.length === 2 && l[0] && l[1] && /[가-힣]/.test(l[1]) && !/[가-힣]/.test(l[0]) && (l[0].match(/\{\w+\}/g) || []).concat(l[1].match(/\{\w+\}/g) || []).every(x => /^\{(name|clue|mine|other)\}$/.test(x))), all.filter(([, l]) => l.length !== 2 || !l[1]).map(x => x[0]).join());
const clues = l => ["{clue}", "{mine}", "{other}"].every(x => l[0].includes(x) === l[1].includes(x));
check("a clue quoted in one language is quoted in the other", all.every(([, l]) => clues(l)), all.filter(([, l]) => !clues(l)).map(x => x[0]).join());
const holds = (text, words) => words.filter(w => /[가-힣]/.test(w) ? text.replace(/\s/g, "").includes(w.replace(/\s/g, "")) && w.length > 1 : new RegExp("\\b" + w.replace(/[^\w ]/g, ".") + "\\b", "i").test(text));
check("no line holds a word from the list", all.every(([, l]) => !holds(l.join(" "), forms).length), all.map(([k, l]) => [k, holds(l.join(" "), forms)]).filter(x => x[1].length).map(x => x.join(": ")).join("; "));
check("lines are short enough for a phone", all.every(([, l]) => l[0].length <= 95 && l[1].length <= 60));
check("no line is unkind, swears, or takes the faith lightly", all.every(([, l]) => !/\b(stupid|idiot|dumb|loser|shut up|hate|god|jesus|lord|pray|hell|damn|liar)\b|바보|멍청|닥쳐|하나님|예수|주님|기도|거짓말쟁이/i.test(l.join(" "))));
const roles = talk.split("\n").map((l, i) => [i + 1, l]).filter(([, l]) => /impImpostorIds\(deal\)|deal\.(word|impostor|guardian|watchman|known)/.test(l)), a = talk.indexOf("function think("), b = talk.indexOf("\n}", a), c = talk.indexOf("function nights("), d = talk.indexOf("\n}", c), at = n => talk.split("\n").slice(0, n - 1).join("\n").length;
check("the word and the parts are read in two places only, nights() and think()", a > 0 && roles.length > 0 && roles.every(([n]) => at(n) > a && at(n) < b || at(n) > c && at(n) < d), roles.map(x => x[0]).join());
check("a room is told of a bot's typing only where people's typing shows too", /\["vote", "night", "steal"\]\.indexOf\(phaseOf\(impState\.room\)\) === -1/.test(talk));

// ── Understanding ──
const lines = JSON.parse(read("tests/impostor-lines.json")).map(([lang, phase, from, bot, said, text, acts, who, answer, set]) => ({ lang, phase, from, bot, said, text, acts: acts.split("|"), who: who ? who.split("|") : [], answer, set }));
const PEOPLE = ["Mia", "Daniel", "민수", "지은"], BOTS = ["Ezra", "Lydia", "Hannah", "Titus", "Priscilla"], cast = PEOPLE.concat(BOTS).map(n => ({ id: n, name: n, bot: BOTS.includes(n) }));
const board = { Mia: ["bright"], Daniel: ["up high"], "민수": ["반짝반짝"], "지은": ["아침에 보여"], Ezra: ["shines", "빛난다"], Lydia: ["first light of day", "하루의 첫 빛"], Hannah: ["letters", "글자"], Titus: ["in the sky", "하늘에 있다"], Priscilla: ["holy", "거룩하다"] }, words = "Morningstar,새벽별,Alpha and Omega,알파와 오메가,Lamb of God,하나님의 어린 양,King of Kings,만왕의 왕,Lion of Judah,유대 지파의 사자,Bridegroom,신랑,Immanuel,임마누엘".split(",");
const knows = l => { const on = l.phase === "debate", v = { me: l.from, players: cast, clues: on ? board : {}, words: on ? words : [], phase: l.phase }; if (l.bot){ const p = G.ImpEars.people(l.said, { players: cast.filter(c => c.id !== l.bot) }); v.last = { id: l.bot, about: p[0] && p[0].id }; }
  const h = G.ImpEars.hear(l.text, v), act = h.act === "call" ? "askrole" : h.act; return { act, right: l.acts.includes(act) && (!["accuse", "trust", "vote", "askrole", "askclue", "why"].includes(l.acts[0]) || !l.who.length || l.who.some(w => h.who.includes(w))) }; };
const heard = lines.map(l => Object.assign({ l }, knows(l))), share = f => { const x = heard.filter(f); return x.filter(h => h.right).length / x.length; };
check("nine lines in ten of those it was taught on are understood, in both languages", ["en", "ko"].every(g => share(h => h.l.lang === g && h.l.set === "built") >= 0.95) && share(h => h.l.set === "unseen") >= 0.9, ["en", "ko"].map(g => g + " " + share(h => h.l.lang === g).toFixed(3)).join());
const quiet = heard.filter(h => h.l.answer === "no"); check("what is none of a bot's business stays unanswered", quiet.length > 100 && quiet.filter(h => h.act === "none").length / quiet.length >= 0.88, quiet.filter(h => h.act === "none").length + " of " + quiet.length);

// ── Debates ──
const LV = ["easy", "medium", "hard"], tally = {}, add = (k, wolf, v) => { const t = tally[k] || (tally[k] = [[0, 0, 0], [0, 0, 0]]); const x = t[wolf ? 1 : 0]; x[0]++; x[1] += v; x[2] += v * v; };
const sorts = {}, sort = (g, wolf, k) => { const t = sorts[g] || (sorts[g] = [{}, {}]), x = t[wolf ? 1 : 0]; x[k] = (x[k] || 0) + 1; };
let leaked = [], twice = 0, most = 0, mostSoft = 0, wrongMouth = 0, votes = 0, agreed = 0, answeredHuman = [0, 0], empty = 0, shows = [];
const byPhase = {}; lines.forEach(l => { (byPhase[l.phase] = byPhase[l.phase] || []).push(l); });
const chatter = byPhase.debate.concat(byPhase.debate, byPhase.lobby || []).filter(l => !/letters|글자|shines|빛난|거룩|holy|하늘에|in the sky|첫 빛|first light/i.test(l.text));
let PARTS = null; G.impPartsOf = () => PARTS || {};
function game(i){
  kept = {}; queue = []; now += 1e7;
  const nb = 2 + Math.floor(R() * 4), np = Math.max(1, Math.min(4, i % 3 === 0 ? 1 : 1 + Math.floor(R() * 4))), bots = shuffle(BOTS).slice(0, nb), people = shuffle(PEOPLE).slice(0, Math.max(np, 4 - nb)), ids = shuffle(bots.concat(people)), count = ids.length >= 7 ? 2 : 1;
  const cat = G.impCategoryById(G.IMPOSTOR_BANK, pick(G.IMPOSTOR_BANK.categories).id), word = pick(cat.words), wolves = shuffle(ids).slice(0, count), players = {};
  ids.forEach((id, k) => { players[id] = { name: id, joinedAt: k + 1, isBot: bots.includes(id), difficulty: bots.includes(id) ? pick(LV) : undefined }; });
  const imp = { phase: "clues", day: 1, days: count > 1 ? 3 : 1, categoryId: cat.id, grid: cat.words.map(e => e.w), turnOrder: ids, clues: {} };
  const room = { status: "playing", round: i + 1, hostId: people[0], players, imp }, deal = { round: i + 1, word: word.w, impostorIds: wolves, impostorId: wolves[0] }, civ = ids.filter(x => !wolves.includes(x)); if (i % 2 && ids.length > 3){ deal.guardianId = civ[0]; if (ids.length > 6) deal.watchmanId = civ[1]; }
  Object.assign(G.state, { room, code: "TEST", playerId: people[0], deal, botBrains: {}, roomRef: { child: () => ({ set: () => { shows.push(now); return { catch(){} }; } }) } });
  G.LANG = R() < 0.5 ? "en" : "ko";
  PARTS = i % 2 && ids.length > 3 ? { guardian: true, watchman: ids.length > 6 } : null;   // half of the debates with the Guardian and the Watchman
  const isWolf = id => wolves.includes(id), log = [], saidKeys = {}; let phase = "clues", waiting = null;
  G.say(m => { m.at = now; log.push(m); const l = LINES[m.key], w = isWolf(m.from), kind = m.key.split(".")[2];
    if (!l) return; if (saidKeys[m.key]) twice++; saidKeys[m.key] = 1;
    for (const g of ["en", "ko"]){ G.LANG = g; const text = G.impChatText(m.key, m.params); if (/\{|undefined|“”/.test(text)) empty++; if (holds(text.replace(/“[^”]*”/g, ""), G.impWordForms(word)).length) leaked.push(text); }
    if (!G.impVoterIds(room).includes(m.from)) wrongMouth++;
    const group = phase === "debate" ? "debate" : "beside"; sort(group, w, kind); add(group + " length", w, l[0].length);
    if (waiting && waiting.to === m.from){ add(group + " waits", w, now - waiting.at); waiting.done = true; sort(group + " named", w, kind); }
    G.ImpTalk.hear([m]); });
  const talkFor = (ms, gap, on) => { const end = now + ms, before = log.length; while (now < end){ run(now + gap * (0.5 + R()));
      if (waiting){ add((phase === "debate" ? "debate" : "beside") + " answers", isWolf(waiting.to), waiting.done ? 1 : 0); waiting = null; }
      if (now >= end) break; const from = pick(people), l = pick(on), to = pick(bots), ask = R() < 0.55;
      let text = l.text, key = null;
      if (ask){ const ways = G.LANG === "ko" ? ["{b} 의심스러워", "{b} 너지?", "{b} 단서 무슨 뜻이야?", "{b} 너 임포스터야?", "{b} 누구 의심해?", "{b} 단어 뭐야", "{b} 안녕"] : ["i think it's {b}", "{b} is sus", "{b} what does your clue mean?", "are you the impostor {b}?", "{b} who do you suspect?", "{b} what's the word", "hi {b}"]; text = pick(ways).replace("{b}", to); if (R() < 0.25) key = pick(["imp.qSuspect", "imp.qWhy", "imp.qTrust"]); if (phase !== "steal") waiting = { to, at: now, done: false }; }
      const m = key ? { from, name: from, key, params: { name: to, pid: to }, event: false, at: now } : { from, name: from, text, event: false, at: now };
      log.push(m); if (now > end - 5200) waiting = null; G.ImpTalk.hear([m]); }
    return log.slice(before).filter(m => LINES[m.key]).length; };
  mostSoft = Math.max(mostSoft, talkFor(35000, 6500, chatter));
  ids.forEach(id => { const lv = players[id].difficulty || pick(LV), c = isWolf(id) ? G.impBotBrainFor(id, G.impGridEntries(imp), lv).giveClue([]) : G.impBotFaithfulClue(word, lv, Object.values(imp.clues), R, cat.words); imp.clues[id] = { text: c ? c.t : "", ko: c ? c.k : "" }; });
  run(now + 9000); waiting = null; phase = imp.phase = "debate";
  G.ImpTalk.open(room, G.TALK); const start = log.length; run(now + 1500);
  const n = talkFor(75000, pick([3500, 6000, 12000]), chatter); most = Math.max(most, n);
  bots.forEach(b => { const mine = log.slice(start).filter(m => m.from === b); add("debate lines", isWolf(b), mine.length); });
  if (i % 5 === 0) G.ImpTalk._state.round = "";   // the host's page is loaded again
  phase = imp.phase = "vote"; waiting = null;
  bots.forEach(b => { const v = G.ImpTalk.vote(room, b), blamed = log.filter(m => m.from === b && /(doubt(Odd|Loose|Pass|Vote)|\.(who|change|voteYes|voteOther))\./.test(m.key || "")).map(m => m.params.pid).filter(Boolean).pop(); if (blamed){ votes++; if (v === blamed) agreed++; } add("has a vote in mind", isWolf(b), v ? 1 : 0); });
  mostSoft = Math.max(mostSoft, talkFor(20000, 6000, chatter));
  if (count === 1){ run(now + 9000); waiting = null; phase = imp.phase = "steal"; imp.result = { accusedId: wolves[0] }; const from = log.length; mostSoft = Math.max(mostSoft, talkFor(12000, 5000, chatter)); if (log.slice(from).some(m => m.key && LINES[m.key] && m.from === wolves[0])) wrongMouth++; }
  if (count > 1){ run(now + 9000); waiting = null; phase = imp.phase = "night"; imp.day = 2; imp.past = { 1: { clues: imp.clues, votes: {} } }; imp.clues = {}; mostSoft = Math.max(mostSoft, talkFor(20000, 6000, chatter)); }
}
for (let i = 0; i < N; i++) game(i);

// ── Somebody who says the same thing over and over ── (the impostor, say, against an honest player)
let led = 0, heads = 0, asked = 0, told = 0; 
for (let i = 0; i < 300; i++){
  kept = {}; queue = []; now += 1e7; const cat = G.IMPOSTOR_BANK.categories[i % G.IMPOSTOR_BANK.categories.length], word = pick(cat.words), ids = ["Mia", "Daniel"].concat(BOTS.slice(0, 4)), players = {}, clues = {};
  ids.forEach((id, k) => { players[id] = { name: id, joinedAt: k + 1, isBot: k > 1, difficulty: "medium" }; const c = G.impBotFaithfulClue(word, "medium", Object.values(clues), R, cat.words); clues[id] = { text: c.t, ko: c.k }; });
  const room = { status: "playing", round: 1e6 + i, hostId: "Mia", players, imp: { phase: "debate", day: 1, days: 1, categoryId: cat.id, grid: cat.words.map(e => e.w), turnOrder: ids, clues } };
  Object.assign(G.state, { room, playerId: "Mia", deal: { round: 1e6 + i, word: word.w, impostorIds: ["Mia"], impostorId: "Mia" }, botBrains: {} }); G.say(m => { m.at = now; G.ImpTalk.hear([m]); });
  for (let k = 0; k < 12; k++){ G.ImpTalk.hear([{ from: "Mia", name: "Mia", text: "it's Daniel, vote Daniel", event: false, at: now }]); run(now + 4000); }
  asked++; run(now + 9000); let got = 0; G.say(m => { got = 1; }); ["Ezra is sus", "Lydia what does your clue mean?", i % 2 ? "who does everyone suspect?" : "다들 누구 의심해?"].forEach((text, k) => { if (k === 2) got = 0; G.ImpTalk.hear([{ from: "Daniel", name: "Daniel", text, event: false, at: now }]); run(now + (k === 2 ? 9000 : 4000)); }); told += got;
  BOTS.slice(0, 4).forEach(b => { heads++; if (G.ImpTalk.vote(room, b) === "Daniel") led++; });
}
if (table) console.log("  one player blaming another twelve times: " + led + " of " + heads + " bots vote for them");
if (table) console.log("  a question to everybody in a busy debate is answered " + told + " times of " + asked);
check("a question to everybody is answered, in a busy debate too", told / asked >= 0.85, told + " of " + asked);
check("nobody wins the bots over by saying the same thing twelve times", led / heads >= 0.25 && led / heads <= 0.6, led + " of " + heads);

// ── "Why?" goes to the bot that blamed somebody, not to the one that only said "not me" (seen on Test) ──
let whyRight = 0, whyAll = 0;
for (let i = 0; i < 120; i++){
  kept = {}; queue = []; now += 1e7; const cat = G.IMPOSTOR_BANK.categories[i % G.IMPOSTOR_BANK.categories.length], word = pick(cat.words), ids = ["Mia"].concat(BOTS.slice(0, 3)), players = {}, clues = {};
  ids.forEach((id, k) => { players[id] = { name: id, joinedAt: k + 1, isBot: k > 0, difficulty: "medium" }; const c = G.impBotFaithfulClue(word, "medium", Object.values(clues), R, cat.words); clues[id] = { text: c.t, ko: c.k }; });
  const room = { status: "playing", round: 5e6 + i, hostId: "Mia", players, imp: { phase: "debate", day: 1, days: 1, categoryId: cat.id, grid: cat.words.map(e => e.w), turnOrder: ids, clues } }, [a, b] = ids.slice(1);
  Object.assign(G.state, { room, playerId: "Mia", deal: { round: 5e6 + i, word: word.w, impostorIds: [b], impostorId: b }, botBrains: {} }); G.say(() => {});
  const doubt = Object.keys(LINES).find(k => /^imp\.tk\.doubtOdd\./.test(k)), no = Object.keys(LINES).find(k => /^imp\.tk\.deny\./.test(k));
  G.ImpTalk.hear([{ from: a, name: a, key: doubt, params: { pid: b }, event: false, at: now }]); queue = []; now += 2000;
  G.ImpTalk.hear([{ from: b, name: b, key: no, params: {}, event: false, at: now }]); queue = []; now += 2000;
  let who = null; G.say(m => { who = who || m.from; }); G.ImpTalk.hear([{ from: "Mia", name: "Mia", text: i % 2 ? "why?" : "왜?", event: false, at: now }]); run(now + 9000);
  if (who){ whyAll++; if (who === a) whyRight++; }
}
check("why? is answered by whoever blamed somebody", whyAll >= 80 && whyRight / whyAll >= 0.9, whyRight + " of " + whyAll + " answers, 120 asked");

// ── Korean: the ending after a quoted clue goes by the clue's last sound ──
vm.runInContext("LANG = 'ko'", G);
const after = /”(가|이|는|은|를|을|와|과|로|으로|라고|이라고|였|이었|랑|이랑)(?=[\s,.?!는어도])/, ends = {};
all.forEach(([k, l]) => { const j = /[}]”(가|는|를|와|로|라고|였|랑)(?=[\s,.?!는어도])/.exec(l[1]); if (j) ends[j[1]] = k; if (/[}]”(이|은|을|과|으로|이라고|이었|이랑)(?=[\s,.?!어도])/.test(l[1])) ends.written = k; });
const said = (k, c) => after.exec(G.ImpTalk.tidy(LINES[k][1].replace(/\{(clue|mine|other)\}/g, c)) || "")[1];
check("the lines are written with the ending after a vowel, tidy() does the rest", !ends.written && Object.keys(ends).length >= 5, JSON.stringify(ends));
const want = { "가": "이", "는": "은", "를": "을", "와": "과", "로": "으로", "라고": "이라고", "였": "이었", "랑": "이랑" }, wrong = Object.keys(ends).filter(j => said(ends[j], "머리") !== j || said(ends[j], "왕관") !== want[j] || said(ends[j], "별") !== (j === "로" ? "로" : want[j]));
check("“머리”가 but “왕관”이, in every line", !wrong.length, wrong.join());
const loose = read("app-common.js").split("\n").filter(l => /[}]”(가|는|를|와|로|라고)(?=[\s,.?!])/.test(l));
check("no other line quotes a player's clue with a fixed ending", !loose.length, (loose[0] || "").slice(0, 120));
check("a chat line never breaks inside a Korean word", /\.chat-msg\{[^}]*word-break:keep-all/.test(read("app.css")));
check("the page sends every line through it", /ImpTalk\.tidy\(RRG\.t\(key, ImpTalk\.fill\(p\)\)\)/.test(html));
vm.runInContext("LANG = 'en'", G);

// ── The two parts side by side ──
const mean = x => x[1] / x[0], z = k => { const [c, w] = tally[k], v = x => Math.max(1e-9, x[2] / x[0] - mean(x) ** 2) / x[0]; return (mean(w) - mean(c)) / Math.sqrt(v(c) + v(w)); };
const show = k => `${k}: civilian ${mean(tally[k][0]).toFixed(3)}, impostor ${mean(tally[k][1]).toFixed(3)} (z ${z(k).toFixed(1)}, n ${tally[k][0][0]} and ${tally[k][1][0]})`;
if (table) Object.keys(tally).forEach(k => console.log("  " + show(k)));
const off = (k, most) => Math.abs(mean(tally[k][1]) - mean(tally[k][0])) / Math.max(1e-9, mean(tally[k][0])) <= most;
const same = {}; for (const g in sorts){ const [c, w] = sorts[g], sum = x => Object.values(x).reduce((a, b) => a + b, 0), cs = sum(c), ws = sum(w); same[g] = Object.keys(Object.assign({}, c, w)).map(k => ({ k, c: (c[k] || 0) / cs, w: (w[k] || 0) / ws })).sort((a, b) => Math.abs(b.c - b.w) - Math.abs(a.c - a.w));
  if (table) console.log("  " + g + " kinds, " + cs + " and " + ws + " lines, the widest apart: " + same[g].slice(0, 9).map(x => `${x.k} ${(100 * x.c).toFixed(1)}/${(100 * x.w).toFixed(1)}`).join(", ")); }
if (table) console.log({ most, mostSoft, twice, votes, agreed, leaked: leaked.length, empty, wrongMouth, typing: shows.length });
module.exports = { tally, sorts };
const near = (k, most) => check("impostor and civilian alike: " + k, off(k, most) || Math.abs(z(k)) < 3, show(k));
["debate answers", "beside answers", "debate waits", "beside waits", "debate length", "beside length", "has a vote in mind"].forEach(k => near(k, 0.03));
near("debate lines", 0.12);   // a clue that fits badly is asked about more, whoever wrote it
check("no bot ever says the word, whoever asks", !leaked.length, leaked[0]);
check("no line has a hole in it", !empty, String(empty));
check("whoever is out says nothing", !wrongMouth, String(wrongMouth));
check("nothing is said twice in a round", !twice, String(twice));
check("a debate never fills up with bots", most <= T.FLOOD + T.ASKED + 2 && mostSoft <= T.SOFT, most + ", " + mostSoft);
check("a bot votes for whom it blamed last", votes > 100 && agreed / votes >= 0.9, agreed + " of " + votes);
console.log("check-v2-bot-talk: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
