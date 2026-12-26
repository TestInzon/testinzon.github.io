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

// 1. Every card: as long as every other one.
const bank = vm.createContext({ window: {} }); vm.runInContext(read("impostor-bank.js"), bank);
const words = bank.window.IMPOSTOR_BANK.categories.flatMap(c => c.words);
for (const lang of ["en", "ko"]) for (const nights of [false, true]){
  const c = vm.createContext({ impPartsOf: () => ({ guardian: nights, watchman: nights }), RRG: { t: (k, p) => text(k, lang, p) }, impKo: () => lang === "ko", impWordLabel: w => lang === "ko" ? w.ko : w.w, impPlayerName: (r, p) => p, escapeHTML: x => x });
  vm.runInContext(html.match(/const IMP_HANGUL.*/)[0] + "\n" + html.match(/const IMP_CARD_LONG.*/)[0] + "\n" + ["impWide", "impCardText", "impCardHTML"].map(x => fn(html, x)).join("\n"), c);
  const jobs = nights ? [undefined, "guardian", "watchman"] : [undefined], w = jobs.flatMap(job => words.map(x => c.impCardText({}, { role: "faithful", word: x, job }))), imp = [undefined, ["Mia"], ["Bartholomew the Younger"]].map(p => c.impCardText({}, { role: "impostor", partners: p })), long = x => c.impWide(x.key + " " + x.rest);
  const all = w.map(long), lo = Math.min(...all), hi = Math.max(...all);
  check(`${lang}${nights ? ", with nights" : ""}: ${w.length} words, every card is about as long (${Math.round(lo)} to ${Math.round(hi)})`, w.length > 40 && hi / lo < 1.35 && !/MISSING/.test(JSON.stringify([w, imp])), [lo, hi]);
  check(`${lang}: the impostor's is one of them (${imp.map(x => Math.round(long(x))).join(", ")})`, imp.every(x => long(x) >= lo && long(x) <= hi), imp);
  check(lang + ": the first sentence says it at once", imp.every(x => /impostor|임포스터/.test(x.key)) && w.every((x, i) => x.key.includes(lang === "ko" ? words[i % words.length].ko : words[i % words.length].w) && !/impostor|임포스터/i.test(x.key + x.rest)));
  for (const [k, l] of [["imp.markSuspicious", "imp.markTarget"], ["imp.markInnocent", "imp.markOnto"]]){ const [a, b] = [k, l].map(x => c.impWide(text(x, lang))); check(`${lang}: "${text(k, lang)}" and "${text(l, lang)}" fill the same small place`, a <= 12 && b <= 12, [a, b]); }
}

// 2. One place for both, and nothing else asks for the role.
const deal = cine.slice(cine.indexOf("function deal("), cine.indexOf("// ── 2. Title cards"));
check("the film turns one card for everyone: no picture, class or color by the role", !/wolf|danger|\brole\s*===\s*"impostor"/.test(deal) && /impCardHTML\(impCardText\(/.test(deal));
check("the board's card is as tall as the tallest any player could have", /any = \(imp\.grid/.test(fn(html, "impRenderReveal")) && /impSameSize\(impCardHTML\(mine\), any\.map\(impCardHTML\)\)/.test(fn(html, "impRenderReveal")));
check("one rule for how a card's words look", !/\.imp-word\b|\.cine-face\.wolf|\.cine-role \.(cine-word|imp-role)/.test(css) && (css.match(/\.imp-card-text\{/g) || []).length === 2);
check("the first sentence stands out by its weight alone", /impCardHTML\(c\)\{ return "<b>"/.test(html) && /\.imp-card-text b\{ font-weight:700; \}/.test(css) && (css.match(/\.imp-card-text b\b/g) || []).length === 1);
// Every line that reads a card's role, each with its reason. A new one has to be looked at, then listed.
const KNOWN = [
  [/rev\.role === "locked"/, "a card this device can't open"], [/const imp = rev\.role === "impostor", mate/, "impCardText: the words"], [/wolf = rev\.role === "impostor" && !watching/, "the night's small question"],
  [/wolf = rev\.round === room\.round/, "the marks' two small words in their little window"], [/const mate = wolf &&/, "the night: the other one's pick, in the line that counts"], [/mate = rev\.role === "impostor" && \(rev\.partners/, "sealing a pick for the other one"], [/role === "faithful" \? impState\.myReveal\.word/, "a clue may not be the word"],
  [/deal\.out\[pid\] = \{ day/, "an impostor who left, told to all"], [/any = \(imp\.grid/, "the board's card, as tall as any"], [/const with2 =/, "the night: the other one is no target"], [/mine\.role/, "the film: the words, or a card that is locked"], [/role: "impostor", partners: deal\.impostorIds/, "the deal"], [/reveals\[pid\] = /, "the deal"], [/: \{ round: deal\.round, role: "faithful"/, "the deal"]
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
