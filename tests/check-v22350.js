// check-v22350 — Impostor plays the owner's own list of words (the owner, 25 December 2026: "I've updated the
// Impostor words by topic, please update the numbering, the korean translations and everything").
//   1. the four topics and 55 words, in his order, English and Korean;
//   2. two words that look alike stay two words, and a word taken off the list still reads in a room dealt before;
//   3. a clue may use an everyday word out of a long phrase, and still may not give the phrase away;
//   4. bots have enough to say for every word, and their clues fit the word they are for;
//   5. long phrases are set smaller, in both languages;
//   6. a category named like the start of a sentence never lands inside one.      node tests/check-v22350.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL " + n); } };
const html = read("impostor.html"), pure = html.split("//__IMPOSTOR_PURE_START__")[1].split("//__IMPOSTOR_PURE_END__")[0], ctx = vm.createContext({ window: {}, console });
const fn = n => { const i = html.indexOf("function " + n + "("); return html.slice(i, html.indexOf("\n}", i) + 2); };
vm.runInContext(read("impostor-bank.js") + "\n" + pure + "\n" + fn("impWordSize") + fn("impGridEntries") + "\nthis.G = { BANK: window.IMPOSTOR_BANK, impClueError, impWordForms, impBankEntry, impEntryFor, impGridEntries, impBotFaithfulClue, impMakeImpostorBrain, impClueWordScore, impLegalClues, impWordSize };", ctx);
const G = ctx.G, cats = G.BANK.categories, all = cats.flatMap(c => c.words);

// 1. His list.
const LIST = {
  titles: ["Jesus has been referred to as…|예수님은 여러 이름으로 불려 왔어요…", "Morningstar|새벽별", "Alpha and Omega|알파와 오메가", "Lamb of God|하나님의 어린 양", "King of Kings|만왕의 왕", "Lion of Judah|유대 지파의 사자", "Bridegroom|신랑", "Root of David|다윗의 뿌리", "The Amen|아멘", "Son of God|하나님의 아들", "Immanuel|임마누엘", "True Witness|참된 증인"],
  tabernacle: ["Inside & around the Tabernacle|성막 안과 주변", "Ark of the Covenant|언약궤", "Veil|휘장", "Altar of Sacrifice|번제단", "Altar of Incense|분향단", "Consecrated Bread|진설병", "Aaron’s Staff|아론의 지팡이", "Two Tablet Stones|두 돌판", "Cherubim|그룹", "Water Basin|물두멍", "7 Golden Lampstands|일곱 금 촛대", "Holy Place|성소", "Most Holy Place|지성소", "Golden Jar of Manna|만나를 담은 금항아리", "God|하나님"],
  jerusalem: ["Heaven|천국", "Holy City New Jerusalem|거룩한 성 새 예루살렘", "Mount Zion|시온 산", "Tree of Life|생명나무", "River of the Water of Life|생명수의 강", "Sea of Glass|유리 바다", "Twelve Gates|열두 문", "Throne of God|하나님의 보좌", "Temple of God|하나님의 성전", "Twelve Foundations|열두 기초석", "The Bride|신부", "New Heaven New Earth|새 하늘 새 땅", "Barn|곳간"],
  signs: ["Mysteries, Plagues & Blessings|비밀과 재앙과 복", "Seven Seals|일곱 인", "Seven Trumpets|일곱 나팔", "Seven Bowls|일곱 대접", "Right to eat from Tree of Life|생명나무의 과실을 먹을 권세", "Crown of Life|생명의 면류관", "Hidden Manna|감추었던 만나", "Not be hurt at all by the Second Death|둘째 사망의 해를 받지 아니함", "White Stone|흰 돌", "Iron Scepter|철장", "Morning Star|새벽 별", "Dressed in White|흰 옷을 입음", "Name written in the Book of Life|생명책에 기록된 이름", "Pillar in the Temple of God|하나님 성전의 기둥",
    "Name of God, New Jerusalem, and Jesus’ new name written on him|하나님의 이름과 새 예루살렘의 이름과 예수님의 새 이름이 기록됨", "Right to sit on Jesus’ throne|예수님의 보좌에 함께 앉을 권세", "Mystery of the 7 Stars 7 Golden Lampstands|일곱 별과 일곱 금 촛대의 비밀", "Mystery of the Beast with 7 Heads and 10 Horns|일곱 머리와 열 뿔 가진 짐승의 비밀", "Mystery of the Last 7th Trumpet|마지막 일곱째 나팔의 비밀"]
};
check("four topics, their saved ids unchanged", cats.map(c => c.id).join() === Object.keys(LIST).join());
cats.forEach(c => check(c.id + " is the owner's list, in his order", [c.name + "|" + c.nameKo].concat(c.words.map(w => w.w + "|" + w.ko)).join("\n") === LIST[c.id].join("\n")));
check("55 words", all.length === 55);

// 2. Alike, and taken off.
const js = G.impBankEntry(G.BANK, "Morningstar"), ms = G.impBankEntry(G.BANK, "Morning Star");
check("Morningstar and Morning Star are two words, in two topics", js && ms && js !== ms && js.ko === "새벽별" && ms.ko === "새벽 별" && !cats.some(c => c.words.includes(js) && c.words.includes(ms)));
const norm = s => s.toLowerCase().replace(/[^a-z0-9가-힣]/g, "");
["w", "ko"].forEach(k => check("no other two words look alike (" + k + ")", all.filter((x, i) => all.findIndex(y => norm(y[k]) === norm(x[k])) !== i).map(x => x.w).join() === "Morning Star"));
check("nothing taken off the list is dealt, or shadows a word that is", G.BANK.retired.every(r => !all.some(w => w.w === r.w)));
const old = ["Mercy Seat", "Holy of Holies", "Laver", "Aaron's Rod", "Ten Commandments"], room = { categoryId: "tabernacle", grid: ["Veil"].concat(old) };
check("a room dealt before the change still reads in both languages", old.every(w => /[가-힣]/.test((G.impBankEntry(G.BANK, w) || {}).ko || "")) && G.impGridEntries(room).length === 6);
old.forEach(w => { const e = G.impEntryFor(G.BANK, "tabernacle", w), prior = []; let n = 0; for (let i = 0; i < 9; i++){ const c = G.impBotFaithfulClue(e, "medium", prior); if (c && c.t && c.k){ n++; prior.push({ text: c.t, ko: c.k }); } } check(w + ": its bots still have six clues or more", n >= 6); });

// 3. Fair with phrases.
const err = (w, clue) => !!G.impClueError(clue, G.impWordForms(G.impBankEntry(G.BANK, w)), []);
const LONG = "Name of God, New Jerusalem, and Jesus’ new name written on him";
[[LONG, "his name for all"], [LONG, "something new"], [LONG, "written by him"], [LONG, "이름이 많다"], ["Name written in the Book of Life", "a name of his own"], ["Name written in the Book of Life", "이름을 안다"],
 ["Right to eat from Tree of Life", "right by him"], ["Not be hurt at all by the Second Death", "not at all by him"], ["Not be hurt at all by the Second Death", "받지 않는다"], ["Mystery of the Last 7th Trumpet", "the last one"], ["Right to sit on Jesus’ throne", "모두 함께"],
 ["7 Golden Lampstands", "성소에 있다"], ["God", "good to us"]].forEach(([w, c]) => check("fair: \"" + c + "\" for " + w, !err(w, c)));
[[LONG, "a new name"], [LONG, "새 이름"], [LONG, "새이름을 받는다"], [LONG, "name of jesus"], [LONG, "예루살렘"], ["Name written in the Book of Life", "name in a book"], ["Name written in the Book of Life", "a written name"], ["Name written in the Book of Life", "생명을 얻는다"],
 ["7 Golden Lampstands", "seven of them"], ["7 Golden Lampstands", "7 of them"], ["7 Golden Lampstands", "lamps"], ["Seven Seals", "7 of them"], ["Mystery of the Last 7th Trumpet", "the seventh"], ["Mystery of the Beast with 7 Heads and 10 Horns", "ten horns"], ["Not be hurt at all by the Second Death", "death"],
 ["Dressed in White", "흰옷"], ["Holy City New Jerusalem", "거룩하다"], ["God", "god"], ["God", "하나님께"], ["Most Holy Place", "성소 안"], ["Aaron’s Staff", "aarons"], ["Tree of Life", "life"]].forEach(([w, c]) => check("gives it away: \"" + c + "\" for " + w, err(w, c)));

// 4. The bots.
all.forEach(w => {
  check(w.w + ": six clues, all legal, at every strength", w.clues.length === 6 && G.impLegalClues(w, []).length === 6 && [1, 2, 3].every(s => w.clues.some(c => c.s === s) || (s === 1 && w.clues.some(c => c.s === 2))));
  check(w.w + ": at most five words a clue, no clue twice", w.clues.every(c => c.t.split(" ").length <= 5 && c.k.split(" ").length <= 5) && new Set(w.clues.map(c => c.t)).size === 6 && new Set(w.clues.map(c => c.k)).size === 6);
  const E = cats.find(c => c.words.includes(w)).words, lost = w.clues.filter(c => [c.t, c.k].some(t => !E.every(o => o === w || G.impClueWordScore(t, o) <= G.impClueWordScore(t, w) + 2))).map(c => c.t);
  check(w.w + ": its clues point to it, not elsewhere (two of six may lean on a neighbour)" + (lost.length ? " (" + lost.join("; ") + ")" : ""), lost.length < 3);
});
const N = 1500, hit = {};
cats.forEach(c => { let caught = 0; for (let i = 0; i < N; i++){ const w = c.words[i % c.words.length], prior = []; for (let p = 0; p < 4; p++){ const cl = G.impBotFaithfulClue(w, "medium", prior); prior.push({ text: cl.t, ko: cl.k, by: "p" + p }); } if (G.impMakeImpostorBrain({ entries: c.words }, "medium", () => 0).steal(prior, "x", 1)[0] === w.w) caught++; } hit[c.id] = caught / N; });
check("four bots' clues lead to the word in every topic (" + Object.keys(hit).map(k => k + " " + Math.round(hit[k] * 100) + "%").join(", ") + ")", Object.values(hit).every(x => x > 0.85));

// An impostor's bot used to say one and the same clue in every round of a topic ("king of beasts"), so anyone could spot it.
cats.forEach(c => ["medium", "hard"].forEach(level => { const said = {}; for (let i = 0; i < 400; i++){ const x = G.impMakeImpostorBrain({ entries: c.words }, level).giveClue([]).t; said[x] = (said[x] || 0) + 1; }
  const top = Object.keys(said).sort((x, y) => said[y] - said[x])[0]; check(c.id + ", " + level + ": the impostor's bot has four openings or more, none over 60% (" + top + " " + Math.round(said[top] / 4) + "%)", Object.keys(said).length > 3 && said[top] < 240); }));

// 5. Sizes: no phrase at the size of a short word.
check("short words keep their size", ["Veil", "Alpha and Omega", "Ark of the Covenant", "휘장", "유대 지파의 사자"].every(w => G.impWordSize(w) === ""));
check("phrases are set smaller", G.impWordSize(LONG) === " xlong" && G.impWordSize(G.impBankEntry(G.BANK, LONG).ko) === " xlong" && all.every(w => [w.w, w.ko].every(t => t.length < 30 || G.impWordSize(t))));
const cine = read("impostor-cine.js"), css = read("impostor-cine.css") + read("app.css");
// The card itself holds one small block of text since v2.255.0, whole for the longest phrase on every screen: tests/hidden.mjs measures it.
check("on the board, the last guess and its scene", (html.match(/impWordSize\(impWordLabel\(/g) || []).length >= 2 && (cine.match(/impWordSize\(/g) || []).length >= 2 && [".cine-guess .xlong", ".cine-scene > .cine-word.xlong", ".imp-chip:is(.long, .xlong)"].every(s => css.includes(s)));
// 6. A category's name can be the start of a sentence ("Jesus has been referred to as…"): it stands on its own, never inside a text.
const texts = read("app-common.js").split("\n").filter(l => /^\s*"imp\.[\w.]+":/.test(l) && l.includes("{category}"));
check("a text that carries the category ends with it, or gives it a line (" + texts.length + " texts)", texts.length === 2 && texts.every(l => (l.match(/\{category\}/g) || []).length === 2 && !/\{category\}(?!"|<\/p>)/.test(l)));
check("above the words the name has its own line", /id="impTopic"/.test(html) && !/"imp\.categoryLine":.*\{\w+\}/.test(read("app-common.js")) && ["app.css", "impostor-3d.css", "impostor-cine.css"].every(f => read(f).split("\n").every(l => !l.includes("#impCategoryLine") || l.includes("#impTopic"))));
check("in the lobby the chosen category is written where it can wrap (a list box cuts it on a phone)", /id="impCategoryShown"/.test(html) && (html.match(/\$\("impCategoryShown"\)/g) || []).length === 2 && /\.imp-sel > select\{[^}]*color:transparent/.test(read("impostor-cine.css")));
console.log((fail ? "FAILED" : "OK") + " check-v22350: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
