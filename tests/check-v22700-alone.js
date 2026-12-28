// v2.270.0: the race track is there for one player, alone in a room and in single player (the owner, 25 Dec 2026:
// "suddenly I can't see the live race track, I still want to see my character", "yes please single player too").
// Runs the page's own code: who is on the road, what the line above it says, and whose lane is whose.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), rd = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const rb = rd("race-bar.js"), fv = rd("fast-victorious.html"), st = rd("stamp.html"), ac = rd("app-common.js"), r3 = rd("race3d.js");
const fn = (s, n) => { const i = s.indexOf("function " + n + "("); if (i < 0) throw new Error("no " + n); return s.slice(i, s.indexOf("\n}", i) + 2); }, one = (s, n) => { const i = s.indexOf("function " + n + "("); return s.slice(i, s.indexOf("\n", i)); };
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const T = {}; ["race.offYou", "race.toGo", "race.atLine", "race.you", "race.over"].forEach(k => { const l = ac.split("\n").find(x => x.includes('"' + k + '"')); check(k + " is there in both languages", !!l && /en: "/.test(l) && /ko: "[^"]*[가-힣]/.test(l)); if (l) T[k] = vm.runInNewContext("({" + l.trim().replace(/,$/, "") + "})")[k]; });
const t = lang => (k, o) => { const s = T[k]; return s ? String(lang === "en" && s.one && o && o.n === 1 ? s.one : s[lang]).replace(/\{n\}/g, o && o.n) : k; };
// Fast & Victorious, single player
const F = { mpState: { active: false, room: null }, soloMatch: { startAt: 77 }, sdStage: { soloPhase: "recite" }, sdProg: { round: "solo77", last: 12 }, sdRaceTotal: () => 48, Math, Object, String,
  RRG: { identity: () => ({ name: "Payton", avatarId: "koala" }), t: t("en") } };
vm.createContext(F); vm.runInContext(["rrgSoloRound", "rrgSoloRacer", "rrgRaceKey"].map(n => n === "rrgSoloRound" ? one(rb, n) : fn(rb, n)).join("\n") + "\n" + one(fv, "sdSoloRunning") + "\n" + fn(fv, "sdRaceRows"), F);
let r = F.sdRaceRows(); check("F&V single player: your own character is on the road", r && r.length === 1 && r[0].me && r[0].avatarId === "koala" && r[0].p === 12 / 48);
F.soloMatch = { startAt: 99 }; r = F.sdRaceRows(); check("F&V: a new round and every retry begin on the line", r[0].p === 0);
F.sdStage.soloPhase = "result"; F.mpState.room = null; r = F.sdRaceRows(); check("F&V: no road on the result", !r);
F.RRG.identity = () => null; check("somebody without a name is You", F.rrgSoloRacer().name === "You");
["fast-victorious.html", "stamp.html"].forEach(f => { const s = f[0] === "f" ? fv : st; check(f + ": one racer in a room is enough", !/rows\.length >= 2 \? rows/.test(s) && /return rows\.length \? rows : null;/.test(s)); });
check("F&V: the road is drawn as a round by yourself opens", /soloPhase = "recite";\n\s+sdLiveGradeReset\(\);\n\s+sdApplyStage\(\);\n\s+sdRenderRace\(\);/.test(fv));
// Stamp the Word, single player
const S = Object.assign({}, F, { sdStage: { soloPhase: "round" }, stSolo: { startAt: 5 }, stPlay: { solo: true, words: 3, finished: false, masks: [[1, 2, 3], [4, 5, 6]] } }); delete S.soloMatch;
vm.createContext(S); vm.runInContext(fn(rb, "rrgSoloRacer") + "\n" + fn(st, "stSoloRows"), S);
let q = S.stSoloRows(); check("Stamp single player: your own character is on the road", q && q.road === 6 && q.rows[0].p === .5 && q.rows[0].me); S.stPlay.words = 6; S.stPlay.finished = true; q = S.stSoloRows(); check("Stamp: over the line at the end", q.rows[0].p === 1 && q.rows[0].finished);
check("Stamp: the road is drawn at the start and after every word", (st.match(/stRenderRace\(null\);/g) || []).length >= 2);
// the line above the road
["en", "ko"].forEach(lang => { let out = ""; const span = { set textContent(v){ out = v; }, get textContent(){ return out; }, set innerHTML(v){ out = v; }, dataset: {}, className: "", classList: { toggle(){}, add(){}, remove(){}, contains(){ return false; } }, parentNode: { dataset: {}, classList: { toggle(){}, add(){}, remove(){} }, style: {} } };
  const C = { RRG: { t: t(lang) }, performance: { now: () => 1e5 }, Date, Math, RB_PASS_MS: 2200, setTimeout(){}, clearTimeout(){}, document: {}, window: {}, escapeHTML: x => x, botWords: x => x }; vm.createContext(C); vm.runInContext(fn(rb, "rrgChase"), C);
  const shell = { querySelector: () => span }, say = (n, fin) => { C.rrgChase(shell, [{ id: "a", me: true, name: "P", p: n / 48, finished: !!fin, team: 0 }], 48); return out; };
  const L = [0, 8, 47, 48].map(n => say(n)); L.push(say(48, 1));
  check(lang + ": from the start to the line: " + L.join(" | "), L[0] === T["race.offYou"][lang] && /40/.test(L[1]) && /\b1\b|1단어/.test(L[2]) && L[3] === T["race.atLine"][lang] && L[4] === T["race.over"][lang]);
  check(lang + ": never 0 words, never a word about others", !L.some(x => /\b0\b|ahead|behind|앞서|뒤/.test(x))); });
// a lane is yours for the round
{ const seen = [], C = { RRG: { ic: () => "", t: () => "" }, window: {}, RB_SLOTS: { key: "", n: 0, of: {}, home: {}, zoom: {} }, rbSeen: () => true, performance, RaceMotion: { clear(){}, set(){}, at: () => ({ x: 0 }) }, rbPhone: () => false, rrgChase(){}, rrgRaceBarPaint: (s, rows) => seen.push(rows.map(x => x.id + x.slot + x.lane + x.lanes).join()), rrgRaceKey: () => C.key, key: "1", escapeHTML: x => x };
  vm.createContext(C); vm.runInContext(fn(rb, "rrgRaceMove") + "\n" + fn(rb, "rrgRacePaint"), C); const sh = { style: {}, hidden: false, firstChild: 1, querySelector: () => ({}), hasAttribute: () => false, classList: { toggle(){}, remove(){} } }, rows = s => s.split("").map(id => ({ id }));
  C.rrgRacePaint(sh, rows("abcd"), 9); C.rrgRacePaint(sh, rows("bd"), 9); C.rrgRacePaint(sh, rows("d"), 9); C.key = "2"; C.rrgRacePaint(sh, rows("d"), 9);
  check("who leaves moves nobody: " + seen.join(" / "), seen.join("/") === "a004,b114,c204,d314/b114,d314/d314/d001"); }
check("the 3D road goes by the same lanes", /const slotOf = /.test(r3) && /n = lanesFor\(rows\)/.test(r3) && !/buildTrack\(rows\.length\)/.test(r3));
console.log((fail ? "FAIL " : "PASS ") + pass + " checks" + (fail ? ", " + fail + " failed" : "")); process.exit(fail ? 1 : 0);
