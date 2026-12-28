/* check-v22550.js: the impostor's page can't be told from anybody else's before the
   results (the owner, 25 Dec 2026: "prioritise the impostors being able to keep their
   identity hidden"). tests/hidden.mjs compares the two as painted, in a browser; this one
   needs none. Every card of every word, in both languages, is one text of about the same
   length in one place; nothing but the words is chosen by the role; the night offers
   everybody to everybody, and no tap leaves the page; what an error says doesn't
   tell who has a word; and somebody who is out shows the names only when asked. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let bad = 0, n = 0; const check = (t, ok, x) => { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + t + (ok || x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 500))); };
const html = read("impostor.html"), rounds = read("impostor-rounds.js"), cine = read("impostor-cine.js"), app = read("app-common.js"), css = ["app.css", "impostor-cine.css", "impostor-3d.css"].map(read).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
const fn = (src, name) => { const i = src.search(new RegExp("function " + name + "\\(")), one = src.slice(i, src.indexOf("\n", i)); return one.split("{").length === one.split("}").length && one.includes("{") ? one : src.slice(i, src.indexOf("\n}", i) + 2); };
const text = (k, lang, p) => { const l = app.split("\n").find(x => x.trim().startsWith('"' + k + '"')); return l ? vm.runInNewContext("({" + l.trim().replace(/,\s*$/, "") + "})")[k][lang].replace(/\{(\w+)\}/g, (_, x) => (p || {})[x]) : "MISSING " + k; };

// 1. Every card: line by line as long as every other one, what I am first (the owner, 28 Dec 2026: "make it clearer when someone
// receives their card", "without making it obvious for the person next to them"). tests/card.mjs measures them in a browser.
const bank = vm.createContext({ window: {} }); vm.runInContext(read("impostor-bank.js"), bank);
const topics = bank.window.IMPOSTOR_BANK.categories, words = topics.flatMap(c => c.words), IS = { en: /^(a civilian|the Guardian|the Watchman|(the|an) impostor)$/, ko: /^(시민|수호자|파수꾼|임포스터)(이에요|예요)$/ };
for (const lang of ["en", "ko"]) for (const nights of [false, true]) for (const topic of topics){
  const c = vm.createContext({ Math, impPartsOf: () => ({ guardian: nights, watchman: nights }), RRG: { t: (k, p) => text(k, lang, p) }, impKo: () => lang === "ko", impWordLabel: w => { const e = words.find(x => x.w === w); return lang === "ko" ? e.ko : w; }, impPlayerName: (r, p) => p, impBankEntry: (b, w) => words.find(x => x.w === w), window: {}, escapeHTML: x => x });
  vm.runInContext(html.match(/const IMP_HANGUL.*/)[0] + "\n" + ["impWide", "impCardFit", "impWordIs", "impCardText"].map(x => fn(html, x)).join("\n"), c);
  const grid = topic.words.map(w => w.w), room = count => ({ round: 1, imp: { count, grid } }), wide = x => c.impWide(x), at = `${lang}${nights ? ", with nights" : ""}, ${topic.id}: `;
  const good = (nights ? [undefined, "guardian", "watchman"] : [undefined]).flatMap(job => grid.map(word => c.impCardText(room(2), { role: "faithful", word, job }))), imp = [[1], [2, ["Mia"]], [2, ["Bartholomew the Younger"]]].map(([n, partners]) => c.impCardText(room(n), { role: "impostor", partners })), all = good.concat(imp);
  check(at + "every card has the same lines", !/MISSING/.test(JSON.stringify(all)) && all.every(x => Object.keys(x).every(k => !!x[k] === !!all[0][k])));
  check(at + "it says what I am at once, and in no other card's words", good.concat(imp).every(x => IS[lang].test(x.part)) && good.every(x => !/impostor|임포스터/i.test(Object.values(x).join())) && imp.every(x => /impostor|임포스터/.test(x.part)));
  for (const k of ["part", "night", "clue"]) if (all[0][k]){ const l = all.filter(x => !/Bartholomew/.test(x[k])).map(x => wide(x[k])), lo = Math.min(...l), hi = Math.max(...l); check(`${at}${k} is about as long on every card (${Math.round(lo)} to ${Math.round(hi)})`, hi / lo < 1.5, [...new Set(all.map(x => x[k]))]); }
  { const l = good.map(x => wide(x.word)); check(at + "the impostor's line about the word is as long as a word's could be", imp.every(x => wide(x.word) >= Math.min(...l) - 3 && wide(x.word) <= Math.max(...l) + 6 && !grid.some(w => x.word.includes(w))), imp.map(x => x.word)); }
}
for (const lang of ["en", "ko"]) for (const [k, l] of [["imp.markSuspicious", "imp.markTarget"], ["imp.markInnocent", "imp.markOnto"]]){ const c = vm.createContext({}); vm.runInContext(html.match(/const IMP_HANGUL.*/)[0] + "\n" + fn(html, "impWide"), c); const [a, b] = [k, l].map(x => c.impWide(text(x, lang))); check(`${lang}: "${text(k, lang)}" and "${text(l, lang)}" fill the same small place`, a <= 12 && b <= 12, [a, b]); }
// The small line under the word (`hint`, `hintKo` in the bank): short enough for two rows on the smallest phone. What it says is looked at in check-v22350.
{ const long = words.filter(w => !w.hint || !w.hintKo || w.hint.length > 40 || w.hintKo.length > 20).map(w => [w.w, w.hint, w.hintKo]), t = ["imp.cardOwn", "imp.cardTip1", "imp.cardTip2"].flatMap(k => [[text(k, "en"), 40], [text(k, "ko"), 21]]).filter(([x, n]) => x.length > n);
  check("the small line under a word, a typed word's and an impostor's tip fit in two rows", !long.length && !t.length, long.concat(t)); }

// 2. One place for both, and nothing else asks for the role.
const deal = cine.slice(cine.indexOf("function deal("), cine.indexOf("// ── 2. Title cards"));
check("the film turns one card for everyone: no picture, class or color by the role", !/wolf|danger|\brole\s*===\s*"impostor"/.test(deal) && /impCardHTML\(impState\.room, mine\)/.test(deal));
check("every line of a card is as tall as the tallest any player could have there", /impCardHTML\(room, rev\)/.test(fn(html, "impRenderReveal")) && /impSameSize\(say\(mine\[k\]\), others\.map\(say\)\)/.test(fn(html, "impCardHTML")) && /const mine = impCardText\(room, rev\), all = impCardsOf\(room\)/.test(fn(html, "impCardHTML")));
check("how a card's words look goes by the line, never by the role", !/\.imp-word\b|\.cine-face\.wolf|\.cine-role \.(cine-word|imp-role)|\.ic-(imp|guard|watch|civ|wolf)/.test(css) && /\["you", "part", "at", "night", "word", "is", "clue"\]/.test(fn(html, "impCardHTML")) && !/role|job|impostor/.test(fn(html, "impCardHTML")));
check("no picture on a card: it could be told from across a table", !/<img|<svg|RRG\.ic|avatarHTML/.test(fn(html, "impCardHTML") + fn(html, "impCardText")));
check("what I am is the largest line", /\.imp-card-text \.ic-part\{ font-size:1\.55em; font-weight:700;/.test(css));
// Every line that reads a card's role, each with its reason. A new one has to be looked at, then listed.
const KNOWN = [
  [/rev\.role === "locked"/, "a card this device can't open"], [/const imp = rev\.role === "impostor", mate/, "impCardText: the words"], [/wolf = rev\.role === "impostor" && !watching/, "the night's small question"],
  [/wolf = rev\.round === room\.round/, "the marks' two small words in their little window"], [/const mate = wolf &&/, "the night: the other one's pick, in the line that counts"], [/mate = rev\.role === "impostor" && \(rev\.partners/, "sealing a pick for the other one"], [/role === "faithful" \? impState\.myReveal\.word/, "a clue may not be the word"],
  [/return grid\.map\(function\(w\)\{ return \{ role: "faithful", word: w \}/, "impCardsOf: every card there could be, for the room each line takes"], [/\{ role: "impostor", partners: \(room\.imp \|\| \{\}\)\.count > 1 && long/, "the same"], [/deal\.out\[pid\] = \{ day/, "an impostor who left, told to all"], [/any = \(imp\.grid/, "the board's card, as tall as any"], [/const with2 =/, "the night: the other one is no target"], [/mine\.role/, "the film: the words, or a card that is locked"], [/role: "impostor", partners: deal\.impostorIds/, "the deal"], [/reveals\[pid\] = /, "the deal"], [/: \{ round: deal\.round, role: "faithful"/, "the deal"]
];
for (const [f, src] of [["impostor.html", html], ["impostor-rounds.js", rounds], ["impostor-cine.js", cine], ["impostor-narrator.js", read("impostor-narrator.js")], ["live.js", read("live.js")]]){
  const l = src.split("\n").map((x, i) => [i + 1, x.replace(/\/\/ .*$/, "")]).filter(([, x]) => /(\brev|\bmine|myReveal(?: \|\| \{\})?\)?)\.(role|partners)\b|role: "(impostor|faithful)"/.test(x) && !KNOWN.some(([k]) => k.test(x)));
  check(f + ": nothing new asks for the role", !l.length, l);
}

// 3. The night.
{ const drawn = [], sent = [], c = vm.createContext({ console, Object, Promise, impState: { playerId: "me", myReveal: { round: 1, role: "impostor", partners: ["b"] }, room: { round: 1, hostId: "a", players: { me: {}, a: {}, b: {}, c: {} }, imp: { phase: "night" } }, roomRef: { child: k => ({ set: v => { sent.push(k); return Promise.resolve(); } }) } }, impAliveIds: r => Object.keys(r.players), impWatching: () => false, impNoteDown(){}, impNowMs: () => 9, impDayKey: () => "1.1", ImpCine: { sfx(){} }, impRenderNight: () => drawn.push(1), impSubtle: () => ({}), IMP_PICK_BYTES: 64, impSeal: (v) => { sent.push(v.to); return Promise.resolve({ p: 1, i: 1, boxes: [1, 2] }); } });
  vm.runInContext(fn(rounds, "impNightTargets") + "\n" + fn(rounds, "impNightPick"), c);
  check("as many tiles for the impostor as for anybody", c.impNightTargets(c.impState.room).join() === "me,a,b,c");
  c.impNightPick("a"); const kept = c.impState.nightPick.pid; c.impNightPick("b");
  check("the other impostor can be pressed like anybody, and nothing leaves the page for any tap", kept === "a" && c.impState.nightPick.pid === "b" && drawn.length === 2 && !sent.length, [c.impState.nightPick, sent]);
  c.impNightPick("c"); check("then somebody else can be", c.impState.nightPick.pid === "c"); }
const night = fn(html, "impRenderNight"); check("one heading at night, and nothing that counts", /!watching \? "imp\.nightAsk"/.test(fn(html, "impRenderHead")) && !/nightAsk"/.test(night) && !/nightAskImp/.test(html + app) && !/nightCount/.test(html + app));

// 4. Errors, and what stays open.
check("an error never says that this player has a word", /gives the word away"\) !== -1\) return RRG\.t\("imp\.clueTooClose"\)/.test(html) && !/your word|the word itself|gives the word/i.test(["imp.clueTooClose", "imp.clueWriteFirst", "imp.clueTooLong", "imp.clueDup"].map(k => text(k, "en")).join()));
check("a card, and the names on the page of somebody who is out, close when the round moves on or the tab is left", /lastPhase !== phase\)\{ impState\.revealShown = impState\.ghostShown = false/.test(html) && /document\.hidden && \(impState\.revealShown \|\| impState\.ghostShown\)/.test(html));
check("somebody who is out sees the names only when they ask", /g\.impostors && impState\.ghostShown\s*(\/\/.*)?\n\s*\? "<p>"/.test(html) && /impState\.ghostShown && watched/.test(night));
check("the browser's check runs with the others", /node tests\/hidden\.mjs/.test(read("tests/run-all.sh")));
console.log(bad ? bad + " of " + n + " FAILED" : "all " + n + " checks passed"); process.exit(bad ? 1 : 0);
