// check-v2-verse-source: which verses the world asks (verse-source.js), one setting seen in four places. The owner, 28 Dec 2026: "if a person has a study plan for one
// chapter or more, automatically change the verse challenges to those verses"; "Still implement a switch in the study plan"; a guide in the village who asks "a specific
// set of chapters or verses, or based on your current study plan. Or go off of all of Revelation 1 to 22". Fails if:
//   · a plan of a whole chapter doesn't switch by itself, a shorter one does, or one that is done, past its date or gone still asks;
//   · a choice made by hand doesn't stand, or all of Revelation chosen without a plan keeps the next plan from coming by itself;
//   · the same few verses come over and over, or what is due and still to learn doesn't come sooner than what is known;
//   · a tap counts as a verse learned, or something in the world asks a verse past the setting.
// node tests/check-v2-verse-source.js            In a browser: tests/verse-source.mjs
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; if (!ok) console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x).slice(0, 300))); };
const S = require("../verse-source.js"), Q = require("../verse-quest.js"), eng = read("goals.js"), G = new Function(eng.slice(eng.indexOf("//__GOAL_ENGINE_START__"), eng.indexOf("//__GOAL_ENGINE_END__")) + "return { keys: gKeys, hasWholeChapter: gHasWholeChapter, plan: gPlan, learned: gLearned };")();
const day = 20815, goal = (c1, v1, c2, v2, o) => Object.assign({ id: "g", c1, v1, c2, v2, vc: S.COUNT.slice(c1 - 1, c2).join(","), tr: "niv2011", end: day + 40, mock: 7, wd: "0123456", min: 20, made: day - 3, pace: 1, done: 0 }, o), three = goal(1, 1, 3, 22), src = (p, g, d) => S.source(p, g, d || day, G);
let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ── what holds ──
check("the book as the fishing knows it", S.ALL.length === 404 && S.ALL.join() === Q.ALL.join());
check("nobody chose, no plan: all of Revelation", src(null, null).m === "all" && src(null, null).keys.length === 404 && src(null, null).by === "auto");
check("a plan of three chapters comes by itself", src(null, three).m === "plan" && src(null, three).by === "auto" && src(null, three).keys.length === 71, src(null, three).keys.length);
check("one whole chapter is enough", src(null, goal(4, 1, 4, 11)).m === "plan"); check("a few verses are not: they stay mixed", src(null, goal(4, 1, 4, 10)).m === "all"); check("nor two halves of two chapters", src(null, goal(4, 2, 5, 13)).m === "all");
check("one whole chapter with a bit more is", src(null, goal(4, 1, 5, 3)).m === "plan");
check("a short plan can be chosen", src({ m: "plan" }, goal(4, 1, 4, 3)).keys.join() === "4:1,4:2,4:3");
for (const p of [null, { m: "auto" }, { m: "plan" }]) check("a plan that is done, past its date or deleted asks nothing " + JSON.stringify(p), src(p, goal(1, 1, 3, 22, { done: day - 1 })).m === "all" && src(p, goal(1, 1, 3, 22, { end: day - 1 })).m === "all" && src(p, null).m === "all" && src(p, null).keys.length === 404);
check("on the date itself it still asks", src(null, goal(1, 1, 3, 22, { end: day })).m === "plan");
const pick = { m: "pick", c1: 12, v1: 7, c2: 13, v2: 2 };
check("chosen verses stand, with a plan or without", src(pick, three).m === "pick" && src(pick, null).keys.length === 13, src(pick, null).keys);
check("all of Revelation, chosen, stands with a plan", src({ m: "all" }, three).m === "all" && src({ m: "all" }, three).by === "hand");
for (const bad of ["x", 5, { m: "pick" }, { m: "pick", c1: 3, v1: 1, c2: 2, v2: 1 }, { m: "pick", c1: 1, v1: 21, c2: 1, v2: 21 }, { m: "pick", c1: 22, v1: 1, c2: 23, v2: 1 }, { m: "pick", c1: 2, v1: 9, c2: 2, v2: 3 }, { m: "all", was: { m: "all", was: { m: "plan" } } }]) check("what makes no sense does no harm " + JSON.stringify(bad), src(bad, null).keys.length === 404 && /^(auto|all)$/.test(S.clean(bad).m));

// ── choosing ──
const ch = (v, p, g) => S.chosen(v, p, g, day, G), ot = (p, g) => S.other(p, g, day, G);
check("one tap from the plan to all of Revelation and back", ot(null, three).m === "all" && ot(ot(null, three), three).m === "plan");
check("one tap from chosen verses and back to the same ones", JSON.stringify(ot(ot(pick, three), three)) === JSON.stringify(pick) && JSON.stringify(ot(ot(pick, null), null)) === JSON.stringify(pick));
check("a short plan that runs is one tap away, too", src(null, goal(4, 1, 4, 3)).m === "all" && ot(null, goal(4, 1, 4, 3)).m === "plan"); check("without a plan or a choice there is nothing to tap", ot(null, null) === null && ot({ m: "all", was: { m: "plan" } }, null) === null && ot(null, goal(1, 1, 3, 22, { done: day })) === null);
check("all of Revelation without a plan is no word against the next one", ch({ m: "all" }, null, null).m === "auto" && src(ch({ m: "all" }, null, null), three).m === "plan"); check("with a plan it is", ch({ m: "all" }, null, three).m === "all" && src(ch({ m: "all" }, null, three), three).m === "all");
check("chosen verses are remembered when one goes to all of Revelation", ch({ m: "all" }, pick, null).was.c1 === 12);

// ── which one comes ──
const played = (s, o, n) => { const had = [], out = []; for (let i = 0; i < n; i++){ const k = S.next(s, Object.assign({ had: had.slice(-40), rand, day }, o)); out.push(k); had.push(k); } return out; };
{ const s = src(null, three), L = {}, r = {}; G.keys(three).slice(0, 20).forEach((k, i) => { L[k] = true; r[k] = { d: i < 4 ? day : day + 9 }; });
  const P = G.plan(three, day, L), out = played(s, { r, learned: L, today: P.todayKeys }, 3000), n = f => out.filter(f).length / 3000, due = n(k => r[k] && r[k].d <= day) / 4, known = n(k => r[k] && r[k].d > day) / 16, today = n(k => P.todayKeys.includes(k)) / P.todayKeys.length, late = n(k => /^3:(1[5-9]|2)/.test(k)) / 8;
  check("only the plan's verses", out.every(k => s.keys.includes(k)), out.find(k => !s.keys.includes(k))); check("never one of the last eight", out.every((k, i) => !out.slice(Math.max(0, i - 8), i).includes(k)));
  check("what is due and today's new ones come at least twice as often as what is known", due > known * 2 && today > known * 2, { due, today, known }); check("known ones still come, and the plan's end too", known > .002 && late > .002, { known, late }); check("within a week of ten a day most of the plan has been met", new Set(out.slice(0, 70)).size > 38, new Set(out.slice(0, 70)).size); }
for (const [n, p] of [[1, { m: "pick", c1: 5, v1: 9, c2: 5, v2: 9 }], [2, { m: "pick", c1: 5, v1: 9, c2: 5, v2: 10 }], [3, { m: "pick", c1: 5, v1: 9, c2: 5, v2: 11 }], [9, { m: "pick", c1: 5, v1: 1, c2: 5, v2: 9 }]]){ const out = played(src(p, null), {}, 600), c = {}; out.forEach(k => { c[k] = (c[k] || 0) + 1; }); check(n + " chosen: each comes about as often as the others", Object.keys(c).length === n && Math.min(...Object.values(c)) > 600 / n * .7, c); if (n > 2) check(n + " chosen: never the same twice in a row", out.every((k, i) => k !== out[i - 1])); }

// ── one setting, and nothing past it ──
const quest = read("verse-quest.js"), world = read("world-verse.js"), files = fs.readdirSync(root).filter(f => /\.js$/.test(f));
check("the pref is written in one place", files.filter(f => /"worldVerses"/.test(read(f))).join() === "verse-source.js"); check("the four places choose through it", ["verse-quest.js", "review-page.js", "guide.js"].every(f => /TPVerses\.choose\(/.test(read(f))));
check("only verse-quest.js recites for the world, and the tree, the field in Harvest, the race day circuit, the sand of the beach road and the houses one may step into, where one picks the verse oneself, and the noticeboard with its faded letter, whose verse is read out again later, and its job of the week, which is about one chapter or one letter: the rest asks through it, and these follow the setting too", files.filter(f => f !== "world-verse.js" && /TPWorld\.recite\(/.test(read(f))).sort().join() === "beach.js,circuit.js,field.js,indoors.js,jobs-week.js,jobs.js,tree.js,verse-quest.js" && /TPVerses\.next\(/.test(read("jobs.js")) && /TPVerses\.now\(/.test(read("circuit.js")) && /TPVerses\.now\(/.test(read("beach.js")) && /TPVerses\.now\(/.test(read("field.js")) && /TPVerses\.now\(/.test(read("tree.js")));
check("each of the three keeps its own waiting verse", /\(m === "all" \? "" : "\|" \+ m\)/.test(quest)); check("a tap is no verse learned", /if \(X\.way >= 100 && !X\.near\) \(X\.typed = X\.typed \|\| \{\}\)\[key\(\)\]/.test(world) && !/versesLearned/.test(quest + read("fishing.js") + read("guide.js")));
check("loaded before what asks", /"goals\.js"\], \["TPVerses", "verse-source\.js"\], \["TPWorld"/.test(read("square-water.js")) && /goals\.js[\s\S]*verse-source\.js[\s\S]*review-page\.js/.test(read("review.html")));
for (const f of ["verse-quest.js", "guide.js", "review-page.js"]) for (const m of read(f).matchAll(/\["([A-Z][^"\]]{3,})", "([^"]+)"\]/g)) check(f + ": every line in both languages: " + m[1], /[가-힣]/.test(m[2]) || f === "review-page.js", m[2]);
console.log(`check-v2-verse-source: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
