// check-v23100: Stamp the Word is played by tapping only (the owner, 26 Dec 2026: "yes taps only", "no need to add similar
// words that don't belong", "wrong consecutive taps lead to a longer pause", "we have to scale the bot speed as well").
// Runs the page's own functions: a tap, the rest after a wrong one, the chips, and whole rounds of the computer players.
//   node tests/check-v23100.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x))); } };
const st = read("stamp.html"), app = read("app-common.js"), css = read("app.css");
const fn = (name, s = st) => { const i = s.search(new RegExp("\\n(async )?function " + name + "\\(")); return i < 0 ? "" : s.slice(i, s.indexOf("\n}", i) + 2); };
const between = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b)), line = re => (st.match(re) || [""])[0];

// ── nothing to type in, nothing to switch off ──
check("no box, no Stamp button, no hint, no switch", !/stInput|stWordBtn|stHintBtn|BankToggle|stTyped|wordBank/.test(st + app + css + read("stamp-words.js")));
check("no text still speaks of typing or of the bank being off", !/Typing works too|word bank|단어 은행|First letter|첫소리/i.test(app + between(st, "<body", "<script src=\"icons")));
check("a room or a saved set-up from before is played like any other", !/\.bank\b/.test(st) && /"-b1"/.test(read("stamp-words.js")));
check("hints kept by an older page count as words to look at again", (() => { const c = {}; vm.createContext(c); vm.runInContext(fn("stLogRead") + "\nthis.r = JSON.stringify([stLogRead({ 0: { m: [1], h: [1, 3], s: 1 }, 2: { m: [] } }), stLogRead(null)]);", c); return c.r; })() === '[{"0":{"m":[1,3],"s":1},"2":{"m":[]}},{}]');

// ── the rest: 1, 2, 3, then 4 seconds, back to 1 after a right tap ──
const rests = line(/const ST_PAUSE = .*;/) + fn("stPauseMs");
{ const c = {}; vm.createContext(c); vm.runInContext(rests + "\nthis.p = stPauseMs;", c); check("a longer pause for each wrong tap in a row, 4 seconds at most", [0, 1, 2, 3, 4, 5, 50].map(c.p).join() === "0,1000,2000,3000,4000,4000,4000"); }
function game(){
  let now = 1000; const timers = [], cls = () => { const s = new Set(); return { add: (...a) => a.forEach(x => s.add(x)), remove: (...a) => a.forEach(x => s.delete(x)), toggle: (x, on) => (on ? s.add(x) : s.delete(x)), contains: x => s.has(x) }; };
  const bank = { classList: cls(), attr: {}, setAttribute(k, v){ this.attr[k] = v; }, removeAttribute(k){ delete this.attr[k]; }, children: [], _still: 0 }, said = [], sounds = [];
  const verse = ["the", "word", "of", "god"], chip = (norm, i) => ({ norm, disabled: false, classList: cls(), offsetWidth: 1, focused: 0, focus(){ this.focused++; }, getAttribute: k => k === "data-norm" ? norm : String(i) });
  bank.children = verse.concat("lamb").map(chip);
  const c = { $: () => bank, performance: { now: () => now }, setTimeout: (f, ms) => timers.push({ at: now + ms, f }), clearTimeout(){}, sfx: s => sounds.push(s), window: {}, RRG: { t: k => k }, stLivePaint(){}, stFeedback: (t, ms) => said.push([t, ms || 0]), miss: [], stLogMiss: i => c.miss.push(i),
    stPlay: { solo: true, finished: false, verseIdx: 0, wordIdx: 0, words: 0 }, stSfx: { run: 0 }, stExpectedIdx: () => c.stPlay.wordIdx, stExpected: () => c.stPlay.wordIdx < 4 ? { norm: verse[c.stPlay.wordIdx] } : null,
    stBankChipsFor: () => bank.children, stStampWord(){ bank.children[c.stPlay.wordIdx].disabled = true; c.stPlay.wordIdx++; c.stPlay.words++; c.stSfx.run++; } };
  vm.createContext(c); vm.runInContext(rests + ["stResting", "stTapChip", "stRest", "stRestPaint", "stWrongWord"].map(n => fn(n)).join("\n"), c);
  return { c, bank, said, sounds, tap: (i, keyed) => c.stTapChip(bank.children[i], keyed), wait(ms){ const to = now + ms; timers.sort((a, b) => a.at - b.at); while (timers.length && timers[0].at <= to){ const t = timers.shift(); now = t.at; t.f(); } now = to; }, rest: () => Math.max(0, (c.stPlay.restUntil || 0) - now) };
}
{ const g = game(), got = []; for (let i = 0; i < 6; i++){ g.tap(4); got.push(g.rest()); g.wait(g.rest() + 30); }
  check("six wrong ones in a row", got.join() === "1000,2000,3000,4000,4000,4000", got);
  g.tap(0); g.tap(4); check("a right one starts it over", g.c.stPlay.words === 1 && g.rest() === 1000, g.rest()); }
{ const g = game(); g.tap(4); g.tap(0); g.tap(3); g.tap(4); check("while the bank rests no tap counts, right or wrong", g.c.stPlay.words === 0 && g.c.stPlay.wrongs === 1 && g.sounds.length === 1 && g.rest() === 1000);
  check("the resting shows: the bank goes quiet, the line has its ring", g.bank.classList.contains("st-resting") && g.bank.attr["aria-disabled"] === "true" && g.said.pop()[1] === 1000);
  g.wait(1030); check("and is over by itself", !g.bank.classList.contains("st-resting") && !("aria-disabled" in g.bank.attr)); g.tap(0); check("then the right tap stamps", g.c.stPlay.words === 1); }
{ const g = game(); g.bank._still = 1420; g.tap(4); check("a wrong tap while the chips are still coming in is no mistake", !g.c.stPlay.wrongs && !g.sounds.length && !g.c.miss.length); g.tap(0); check("a right one then counts", g.c.stPlay.words === 1); }
{ const g = game(); g.tap(0); g.tap(0); check("a second tap on a stamped chip is nothing", g.c.stPlay.words === 1 && !g.c.stPlay.wrongs); g.tap(1, true); check("on a keyboard the place moves on to the next chip", g.bank.children[2].focused === 1); }
{ const g = game(); g.tap(4); g.c.stPlay.finished = true; g.wait(1500); g.tap(0); check("nothing happens after the end", g.c.stPlay.words === 0); }
check("a held key doesn't run through the chips; no other key answers", /\$\("stBank"\)\.addEventListener\("keydown", function\(e\)\{ if \(e\.repeat && e\.key === "Enter"\) e\.preventDefault\(\); \}\);/.test(st));
check("skipping a verse doesn't end the rest", !/wrongs|restUntil/.test(fn("stSkipVerse")));
check("the line under the verse fits one row on a phone, both languages", ["st.notNext", "st.notNextRest"].every(k => { const m = app.match(new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"')); return m && m[1].length <= 32 && m[2].length <= 22; }));
// v2.409.0: each gap has its own word's size from the start, so nothing has to be kept free for it (tests/still.mjs measures it)
check("the verse has its whole height from the start, so no chip moves as it fills in", /st-gap st-blank/.test(fn("stRenderVerse")) && /data-w=/.test(fn("stRenderVerse")) && /\.st-gap\{ display:inline-block;[^}]*font-weight:700/.test(css) && /\.st-blank::before\{ content:attr\(data-w\); visibility:hidden/.test(css));
check("chips are big enough for a thumb", /#stageMain \.st-chip\{[^}]*min-height:44px/.test(css) && /prefers-reduced-motion|st-shake\{ animation:none/.test(css));

// ── the chips: the verse's own words, at least four, nothing that was added to mislead ──
{ const c = { mpState: { room: { matchRound: 1 }, roomCode: "A" }, stSolo: null }; vm.createContext(c); vm.runInContext(fn("stBankSeedShuffle") + fn("stBankChipsFor") + "\nthis.f = stBankChipsFor;", c);
  const V = (n, s) => ({ c: 1, v: n, tokens: s.split(" ").map(w => ({ raw: w, norm: w.toLowerCase() })) }), deal = (verses, masks, at) => { c.stPlay = { verses, masks }; return c.f(at || 0); };
  const many = deal([V(1, "a b c d e f g h")], [[0, 2, 4, 5, 6]]), few = deal([V(1, "a b c d e f"), V(2, "x y z")], [[1], [0, 2]]), tiny = deal([V(1, "a b")], [[0]]);
  check("five missing words: those five and no more", many.length === 5 && !many.some(x => x.decoy)); check("one missing word: four chips, the round's own words", few.length === 4 && few.filter(x => !x.decoy).length === 1 && few.every(x => "abcdefxyz".includes(x.norm)) && few.filter(x => "xz".includes(x.norm)).length === 2);
  check("a two word verse can't have four", tiny.length === 2); }

// ── the computer players: whole rounds, against the measured averages ──
const PACE = {}; vm.createContext(PACE); vm.runInContext(between(app, "//__PACE_START__", "//__PACE_END__") + "\nthis.P = PACE; this.lang = paceLang; this.stamp = paceStampMs;", PACE);
const T = { window: {} }; vm.createContext(T); const B = { RRG: { pace: { P: PACE.P, lang: PACE.lang } }, AVATARS: [] }; vm.createContext(B);
vm.runInContext(rests + between(st, "//__BOT_PURE_START__", "//__BOT_PURE_END__") + "\nthis.delay = stBotWordDelayMs; this.reads = stBotReads; this.D = BOT_DIFFICULTIES;", B);
const pure = {}; vm.createContext(pure); vm.runInContext(between(st, "//__ST_PURE_START__", "//__ST_PURE_END__") + "\nthis.mask = stMaskFor;", pure);
let seed = 5; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647;
// the pages' own verses: Revelation 1 in English and Korean
const verses = lang => { const c = {}; c.window = c; vm.createContext(c); vm.runInContext(read(lang === "ko" ? "translations-korean.js" : "translations-niv2011.js") + "\nthis.all = Object.values(this).concat(typeof TRANSLATIONS_KOREAN === 'undefined' ? [] : [TRANSLATIONS_KOREAN], typeof TRANSLATIONS_NIV2011 === 'undefined' ? [] : [TRANSLATIONS_NIV2011]);", c);
  let found = null; const look = (x, d) => { if (found || !x || typeof x !== "object" || d > 5 || x === c) return; if (Array.isArray(x) && x.length >= 20 && Array.isArray(x[0]) && typeof x[0][1] === "string"){ found = x; return; } Object.keys(x).forEach(k => look(x[k], d + 1)); };
  c.all.forEach(x => look(x, 0)); return (found || []).slice(0, 8).map(v => String(v[1]).split(/\s+/).filter(Boolean)); };
// one bot plays the round to its end; how long it took, and how long an average person takes over the same words
function round(diff, lang, hide){
  const vs = verses[lang], masks = vs.map((w, i) => pure.mask(w.length, hide, "r" + rnd() + i)), D = B.D[diff], acc = D.minAcc + rnd() * (D.maxAcc - D.minAcc), sim = { masks, verseIdx: 0, wordIdx: 0, wrongs: 0 };
  let ms = 0, n = 0; while (sim.verseIdx < masks.length){ ms += B.delay(diff, B.reads(sim), lang, sim.wrongs, rnd); if (rnd() < acc){ n++; sim.wrongs = 0; if (++sim.wordIdx >= masks[sim.verseIdx].length){ sim.verseIdx++; sim.wordIdx = 0; } } else sim.wrongs++; }
  const words = [].concat(...vs.map((w, i) => w.map((x, k) => ({ w: x, hidden: masks[i].includes(k) })))); return { a: ms / n, person: PACE.stamp(words, lang) / n };
}
["en", "ko"].forEach(l => { verses[l] = verses(l); });
check("the verses were found", verses.en.length === 8 && verses.ko.length === 8 && verses.en[0].length > 15);
const said = [];
["en", "ko"].forEach(lang => [30, 100].forEach(hide => { const got = {};
  ["easy", "medium", "hard"].forEach(d => { let a = 0, p = 0; for (let i = 0; i < 250; i++){ const r = round(d, lang, hide); a += r.a; p += r.person; } got[d] = a / p; got[d + "S"] = a / 250000; });
  said.push(`${lang} ${hide}%: ` + ["easy", "medium", "hard"].map(d => `${d} ${got[d + "S"].toFixed(2)} s a word (${got[d].toFixed(2)})`).join(", "));
  check(`${lang}, ${hide}% hidden: medium is near an average person who knows every word, easy a beginner, hard quicker (v2.401.0)`, got.medium > 1.05 && got.medium < 1.35 && got.easy > 2.4 && got.easy < 3.8 && got.hard > .7 && got.hard < .95, got); }));
check("a wrong tap costs a computer player the same rest", B.delay("medium", 0, "en", 2, () => .5) - B.delay("medium", 0, "en", 0, () => .5) === 2000);
check("the rest goes into its next try, and its slips count once a word, as anybody's", /stBotWordDelayMs\(sim\.difficulty, stBotReads\(sim\), sim\.lang, wrongs\)/.test(fn("botNext")) && /botNext\(botId, sim, sim\.wrongs\)/.test(fn("botTick")) && /if \(!sim\.wrongs\) sim\.facts\.slips\+\+; sim\.wrongs = \(sim\.wrongs \|\| 0\) \+ 1;/.test(fn("botStep")));
console.log(said.join("\n")); console.log(`check-v23100: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
