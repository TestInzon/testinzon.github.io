// check-v2980 — Stamp the Word: rounds carry on through the passage, runs
// earn extra, the first-letter hint, missed words, saved results
// (24 Dec 2026). It runs the page's own functions. node tests/check-v2980.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const st = read("stamp.html"), app = read("app-common.js"), rv = read("review.js"), rules = JSON.parse(read("database.rules.json")).rules;
const fn = name => { const i = st.search(new RegExp("\\n(async )?function " + name + "\\(")); if (i < 0) return ""; return st.slice(i, st.indexOf("\n}", i) + 2); };
const c = {}; vm.createContext(c);
vm.runInContext(st.slice(st.indexOf("//__ST_PURE_START__"), st.indexOf("//__ST_PURE_END__")) + "\nObject.assign(this, { S: ST_SCORES, pts: stWordPoints, extra: stStreakExtra, hint: stHintFor, next: stNextStart, mask: stMaskFor });", c);

// 1 — points
check("words in a row: 10 a word, 15 from the 5th, 20 from the 10th", [1, 4, 5, 9, 10, 40].map(n => c.pts(n, false)).join() === "10,10,15,15,20,20");
check("a hinted word earns half and no extra", c.pts(30, true) === 5);
check("the rules line says what the numbers are", ["10 points a word", "30 a finished verse", "From 5 right in a row each word earns 5 extra", "from 10 in a row 10 extra"].every(t => app.includes(t)) && /그 단어는 5점/.test(app) && c.S.word === 10 && c.S.verse === 30 && c.S.hint === 5);
check("bots earn the same way", /sim\.run\+\+;\s+sim\.points \+= stWordPoints\(sim\.run, false\)/.test(fn("botTick")) && /else sim\.run = 0;/.test(fn("botTick")));
check("no word is scored outside the one function", !/\+= ST_SCORES\.word/.test(st));

// 2 — the hint
check("English: the first letter, past a quote mark", c.hint("“Write,") === "W" && c.hint("seven") === "s");
check("Korean: the first consonant, never the whole syllable", c.hint("예수") === "ㅇ" && c.hint("그") === "ㄱ" && c.hint("힘") === "ㅎ" && c.hint("‘빛") === "ㅂ");
check("the hint shows only with the word bank off", /b\.hidden = !settings \|\| settings\.wordBank \|\| stPlay\.finished/.test(fn("stRenderHint")) && /#stHintBtn\[hidden\]\{ display:none; \}/.test(read("app.css")));

// 3 — rounds carry on
const P = (v, bot) => ({ stVerse: v, isBot: bot });
check("the next round starts after the furthest player", c.next(0, 20, [P(7), P(3)]) === 7 && c.next(7, 20, [P(6)]) === 13);
check("a fast bot doesn't pull people along; bots alone do move", c.next(0, 20, [P(4), P(15, true)]) === 4 && c.next(0, 20, [P(9, true)]) === 9);
check("past the end it comes round, and a finished course starts where it did", c.next(15, 20, [P(8)]) === 3 && c.next(0, 3, [P(3)]) === 0);
check("nobody moved: the same verse again; an old room with no start: the first", c.next(5, 20, [P(0)]) === 5 && c.next(undefined, 20, [P(undefined)]) === 0);
{ const b = { versesInRange: () => [1, 2, 3, 4].map(v => [v, "a b c", 1]), versesFor: () => [[9, "x y z"]], tokeniseWords: t => t.split(" "), stMaskFor: c.mask };
  vm.createContext(b); vm.runInContext(fn("stBuildRound") + "\nthis.f = stBuildRound;", b);
  const r = b.f({}, { hidePct: 50 }, 2, "s", 2), d = b.f({ ver: "x", practice: [{ c: 3, v: 9 }] }, { hidePct: 30 }, 1, "s", 0, () => [2]);
  check("every round is the full course, from its start", r.verses.map(v => v.v).join() === "3,4,1,2" && r.masks.length === 4);
  check("practice plays only its verses, missed words hidden first", d.verses.length === 1 && d.verses[0].c === 3 && d.masks[0].join() === "2"); }
check("a new match opens the passage again", ["mpCloseGame", "stAutoReturnLobby"].every(n => /stNext: null/.test(fn(n))) && /\(room\.matchRound \|\| 1\) > 1 \? room\.stNext : 0/.test(fn("mpCompleteStart")));
check("words missed before are hidden first, and the share still holds", c.mask(10, 20, "z", [7, 3]).join() === "3,7" && c.mask(10, 50, "z", [7]).length === 5 && c.mask(10, 50, "z", []).join() === c.mask(10, 50, "z").join());

// 4 — which words were missed
{ const g = { stPlay: null, stSfx: { run: 0 }, window: { sessionStorage: { setItem(){} } } }; vm.createContext(g);
  vm.runInContext(["stLogNote", "stLogKeep", "stExpectedIdx", "stHinted", "stRoundVerses", "stMergeRounds"].map(fn).join("\n") + "\nfunction stExpected(){ return true; }\nthis.note = stLogNote; this.list = stRoundVerses; this.merge = stMergeRounds;", g);
  const play = { verses: [{ c: 1, v: 1 }, { c: 1, v: 2 }, { c: 1, v: 3 }], masks: [[0, 2], [1, 3], [4]], verseIdx: 0, wordIdx: 0, log: {}, logKey: "" };
  g.stPlay = play; g.note("m", 2); g.note("m", 2); play.verseIdx = 1; g.note("h", 1); g.note("h", 3); g.note("m", 3); play.wordIdx = 1;
  const l = g.list(play);
  check("a word missed twice counts once; one missed after a hint is missed", l.length === 2 && l[0].m.join() === "2" && l[0].clean.join() === "0" && l[1].h.join() === "1" && l[1].m.join() === "3");
  check("the verse the clock cut off only counts words you met; later ones not at all", l[1].clean.length === 0 && !l.some(v => v.v === 3));
  const m = g.merge([[{ c: 1, v: 2, k: "1:2", m: [], h: [3], clean: [1] }], [{ c: 1, v: 1, k: "1:1", m: [0], h: [], clean: [] }, { c: 1, v: 2, k: "1:2", m: [3], h: [], clean: [] }]]);
  check("rounds join in passage order, a miss in any round standing", m.map(v => v.k).join() === "1:1,1:2" && m[1].m.join() === "3" && !m[1].h.length); }
check("a refresh keeps the round's log", /stLogResume\(\)/.test(fn("stPlayInit")));

// 5 — what is saved
const W = require(path.join(root, "stamp-words.js"));
{ const round = (key, over) => Object.assign({ key, now: 1000, tr: "niv2011", words: 8, run: 6, verses: [], match: null }, over);
  const a = W.merge(null, round("r1", { verses: [{ k: "1:1", miss: [3, 5], clean: [1] }], match: { setup: "q", points: 300, won: true } }));
  check("the first match saves its best, words, run and win", a.store.best.q === 300 && a.prev === null && a.store.words === 8 && a.store.run === 6 && a.store.matches === 1 && a.store.wins === 1 && a.store.miss["1:1"].w === "3,5");
  check("the same round is never saved twice", W.merge(a.store, round("r1")) === null);
  const b = W.merge(a.store, round("r2", { run: 2, verses: [{ k: "1:1", miss: [], clean: [5] }], match: { setup: "q", points: 200, won: false } }));
  check("a word stamped right leaves the list; a lower score never replaces a best", b.fixed === 1 && b.store.miss["1:1"].w === "3" && b.store.best.q === 300 && b.prev === 300 && b.store.run === 6 && b.store.wins === 1);
  const z = W.merge(b.store, round("r3", { verses: [{ k: "1:1", miss: [], clean: [3] }] }));
  check("a verse with nothing left goes", !("1:1" in z.store.miss) && z.fixed === 1);
  const t = W.merge(b.store, round("r4", { tr: "korean", verses: [{ k: "1:1", miss: [0], clean: [] }] }));
  check("another translation's word numbers are never mixed in", t.store.miss["1:1"].w === "0" && t.store.miss["1:1"].tr === "korean");
  check("a clean word from another translation clears nothing", W.merge(b.store, round("r5", { tr: "korean", verses: [{ k: "1:1", miss: [], clean: [3] }] })).store.miss["1:1"].w === "3");
  const many = W.merge(null, round("r6", { verses: Array.from({ length: 80 }, (_, i) => ({ k: "2:" + (i + 1), miss: [1], clean: [] })) }));
  check("the list stays short", Object.keys(many.store.miss).length === W.MAX);
  check("nothing undefined is written (Firebase refuses it)", !JSON.stringify([a, b, t], (k, v) => v === undefined ? "UNDEF" : v).includes("UNDEF")); }
{ const r = { b: 5, d: 130, n: false, l: 1, t: 9, h: "100p" }, got = W.sooner(Object.assign({}, r), 101);
  check("a missed verse's review comes tomorrow; its box and record stay", got.d === 102 && ["b", "n", "l", "t", "h"].every(k => got[k] === r[k]));
  check("one due sooner, or not memorised, is left alone", W.sooner({ d: 102 }, 101) === undefined && W.sooner({ d: 90 }, 101) === undefined && W.sooner(null, 101) === undefined);
  const e = {}; vm.createContext(e); vm.runInContext("var RV_DAY_MS = 86400000;\n" + rv.slice(rv.indexOf("function rvDay("), rv.indexOf("function rvDayToDate(")) + "this.d = rvDay;", e);
  check("the same day number as the reviews", [0, 1798000000000, 1798089849262].every(ms => e.d(ms) === W.day(ms))); }
check("a best is kept per setup, alone and in a room apart", W.setupKey({ roundsTotal: 3, roundLenSec: 90, hidePct: 50, wordBank: true }, false) === "s-r3-s90-h50-b1" && W.setupKey({ roundsTotal: 3, roundLenSec: 90, hidePct: 50, wordBank: false }, true) === "m-r3-s90-h50-b0");
check("the store sits in the player's own stats, which the rules already let only them write", /"users\/" \+ u\.uid \+ "\/stats"/.test(read("stamp-words.js")) && rules.users.$uid[".write"] === "auth != null && auth.uid === $uid" && rules.users.$uid.stats[".read"] === "auth != null && auth.uid === $uid");
check("memorised verses are never written here", !/versesMemorised/.test(read("stamp-words.js")));
check("a practice round never counts as a match or a best", /final && !solo\.practice/.test(fn("stSoloSave")));

// 6 — words, both languages
const keys = [...new Set([...st.matchAll(/RRG\.t\((?:hints \? )?"(st\.[A-Za-z]+)"/g), ...read("review-page.js").matchAll(/RRG\.t\("(st\.[A-Za-z]+)"/g), ...st.matchAll(/data-i18n="(st\.[A-Za-z]+)"/g)].map(m => m[1]).concat(["st.wordsKey", "st.wordsKeyHint", "st.bestNew", "st.bestIs", "st.seeWordsNone"]))];
keys.forEach(k => { const m = app.match(new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"')); check(k + " has English and Korean with the same blanks", !!m && /[가-힣]/.test(m[2]) && (m[1].match(/\{\w+\}/g) || []).sort().join() === (m[2].match(/\{\w+\}/g) || []).sort().join()); });
console.log("check-v2980: " + (fail ? fail + " failed, " : "") + pass + " passed");
process.exit(fail ? 1 : 0);
