// check-v2930 — Stamp the Word, played end to end alone, with bots and with
// ten seats (24 Dec 2026). Fails if any of these comes back:
//  1 a second match in the same room opening dead (reused round number)
//  2 a seat field left over from the last round (stWords, stWord)
//  3 a phone or Korean keyboard's word refused after the first one
//  4 a solo round, or a room where everyone is done, waiting out the clock
//  5 the room waiting on a host who is gone, or closing on everyone
//  6 a refresh losing the points; a second start writing them back to 0
//  7 chips sliding, no blanks at all, the same blanks every solo match
//  8 the lobby's Preview empty; a link that can't join saying nothing
// It runs the page's own functions. node tests/check-v2930.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const st = read("stamp.html"), css = read("app.css"), lob = read("lobby.css"), app = read("app-common.js");
const fn = name => { let i = st.indexOf("\nfunction " + name + "("); if (i < 0) i = st.indexOf("\nasync function " + name + "("); if (i < 0) return ""; const j = st.indexOf("\n}", i); return st.slice(i, j + 2); };
const src = (...n) => n.map(fn).join("\n");

// 1 + 2 — every way back to the lobby gives the next match a new number, and
// every write that touches a seat's points goes through the one reset
["mpCloseGame", "stMatchReset", "stAdvanceRound"].forEach(n =>
  check(n + " moves the round number on", /round: \(room\.round \|\| 1\) \+ 1/.test(fn(n))));
["mpCloseGame", "stMatchReset", "stAdvanceRound", "mpCompleteStart"].forEach(n => check(n + " resets seats through stSeatReset", /stSeatReset\(updates, \w+, (null|0)\)/.test(fn(n))));
check("no seat reset is written by hand", (st.match(/\+ "\/stVerse"\] =/g) || []).length === 1);
{ const c = { u: {} }; vm.createContext(c); vm.runInContext(src("stSeatReset") + "\nstSeatReset(u, 'a', 0);", c);
  const written = (fn("stWriteProgress").match(/\.update\(\{([\s\S]*?)\}\)/) || [])[1] || "";
  const fields = [...written.replace(/\/\/.*/g, "").matchAll(/(st\w+):/g)].map(m => m[1]);
  check("a stamp writes its fields (" + fields + ")", fields.length >= 4);
  fields.forEach(f => check("the reset covers " + f, ("players/a/" + f) in c.u)); }

// 3 — the word box, driven the way keyboards drive it
function box(words){
  const el = { value: "", disabled: false, focus(){} }, got = [], wrong = [];
  const c = { $: () => el, stPlay: { finished: false }, i: 0, window: {}, got, wrong,
    stExpected: () => c.i < words.length ? { norm: c.normWord(words[c.i]) } : null, stStampWord(){ got.push(words[c.i]); c.i++; }, stWrongWord(){ wrong.push(el.value); } };
  vm.createContext(c);
  vm.runInContext(fn("normWord") + "\nconst stTyped = { used: '', commit: false };\n" + src("stInputClear", "stTypedRest", "stInputSync", "stOnInput", "stOnComposed", "stCommitInput"), c);
  return { el, got, wrong, input(v, composing){ el.value = v; c.stOnInput({ isComposing: !!composing }); }, end(){ c.stOnComposed(); }, commit(){ c.stCommitInput(); } };
}
{ const b = box(["the", "revelation", "from"]); // Android: each space arrives as text
  for (const w of ["the", "revelation", "from"]){ for (const ch of w + " ") b.input(b.el.value + ch); }
  check("Android: three words with spaces all stamp", b.got.length === 3 && !b.wrong.length && b.el.value === ""); }
{ const b = box(["the", "revelation"]); // Gboard composes English, then hands over with the space
  b.input("t", true); b.input("the", true); check("a word still held by the keyboard stamps at once", b.got.length === 1 && b.el.value === "the");
  b.end(); b.input(b.el.value + " "); b.input("revelation", true); b.end();
  check("...and the next one follows cleanly", b.got.length === 2 && !b.wrong.length && b.el.value === ""); }
{ const b = box(["예수", "그리스도의"]); // Korean, typed straight on: 수 briefly becomes 숙
  ["ㅇ", "예", "옛", "예수", "예숙", "예수그", "예수그리스도의"].forEach(v => b.input(v, true)); b.end();
  check("Korean: both words stamp with no space between, none wrong", b.got.length === 2 && !b.wrong.length && b.el.value === ""); }
{ const b = box(["예수", "그리스도의"]); b.input("예수", true); b.end(); b.input(" "); b.input("그리스도의", true); b.end();
  check("Korean: with a space too", b.got.length === 2 && !b.wrong.length); }
{ const b = box(["the", "word"]); b.input("the", true); b.input("The ", false); b.input("word", false);
  check("a keyboard's own capital on a stamped word isn't a mistake", b.got.length === 2 && !b.wrong.length); }
{ const b = box(["the"]); b.input("teh "); check("a wrong word still counts as wrong, once, and stays for fixing", b.wrong.length === 1 && b.el.value === "teh"); b.commit(); check("...and again on Enter", b.wrong.length === 2 && !b.got.length); }
check("a composing key is left to the keyboard", /if \(e\.isComposing \|\| e\.keyCode === 229\)/.test(st) && /addEventListener\("compositionend", stOnComposed\)/.test(st));

// 4 — solo ends when done; a room ends when nobody is left to play
check("finishing or skipping the last verse can end a solo round", /stSoloMaybeDone\(\)/.test(fn("stCompleteVerse")) && /stSoloMaybeDone\(\)/.test(fn("stSkipVerse")));
{ const c = {}; vm.createContext(c);
  vm.runInContext("function mpPlayerEntries(r){ return r.p; }\n" + ["stSeatDone", "stSeatsIn", "stAllDone"].map(fn).join("\n"), c);
  const R = p => ({ stampRound: { verses: [1, 2] }, p });
  check("one still stamping: the round goes on", !c.stAllDone(R([{ stVerse: 2 }, { stVerse: 1 }])));
  check("a seat with no stamp yet: goes on", !c.stAllDone(R([{ stVerse: 2 }, {}])));
  check("a bot still stamping: goes on", !c.stAllDone(R([{ stVerse: 2 }, { isBot: true, stVerse: 0 }])));
  check("all done: ends", c.stAllDone(R([{ stVerse: 2 }, { isBot: true, stVerse: 2 }])));
  check("a dropped or watching seat isn't waited for", c.stAllDone(R([{ stVerse: 2 }, { online: false }, { heldOut: true }]))); }

// 5 — nobody waits on a missing host
check("the sweep runs on the scoreboard and the results", ["mpArmSweepTimer", "mpSweepOffline", "mpSweepHostGone"].every(n => /"scoreboard", "finished"/.test(fn(n))));
check("the results screen arms it", /room\.status === "finished"\)\{\n    mpArmSweepTimer\(\);/.test(st));
{ const c = { mpState: { playerId: "c", isHost: false }, mpCanManage: () => false, mpPlayerEntries: r => r }; vm.createContext(c); vm.runInContext(fn("stStepInDelay"), c);
  const r = [{ playerId: "a", isHost: true }, { playerId: "b", online: false }, { playerId: "bot", isBot: true }, { playerId: "c" }, { playerId: "d" }];
  const mine = c.stStepInDelay(r); c.mpState.playerId = "d"; const next = c.stStepInDelay(r);
  check("the longest-seated player present steps in, the next a little later", mine === 4000 && next > mine); }
/* v2.272.0: the results have no time limit, so only everyone's Ready is stepped in for (stBeatTick) */
check("the results: whoever is next steps in once all are ready", /over < \(gone && mpPickHeir\(room, room\.hostId\) === mpState\.playerId \? 0 : stStepInDelay\(room\)\)/.test(fn("stBeatTick")) && !/scoreboard/.test(fn("stStepInArm")));
["starting", "playing"].forEach(s => check("a step-in exists for " + s, new RegExp('status === "' + s + '"\\) (mpCompleteStart|stBankRound|stAdvanceRound)\\(now\\)').test(fn("stStepInArm"))));

// 6 — points survive
check("a refresh resumes the seat", ["verseIdx = Math.min(own.stVerse", "wordIdx = own.stWord", "points = own.stRound"].every(t => fn("stPlayInit").includes(t)));
check("a bot resumes too", /points: p\.stRound \|\| 0/.test(fn("botStartRound")));
check("one client writes a round's start", /child\("startLock"\)\.transaction/.test(fn("mpCompleteStart")));
check("the drop mark is written once, and again after a drop", /if \(mpState\.discKey === discKey\) return;/.test(fn("mpRegisterDisconnect")) && /mpState\.discKey = ""/.test(fn("mpHealOwnSeat")));

// 7 — blanks and chips
{ const pure = st.slice(st.indexOf("//__ST_PURE_START__"), st.indexOf("//__ST_PURE_END__")), c = {}; vm.createContext(c); vm.runInContext(pure + "\nthis.f = stMaskFor;", c);
  check("a short verse always hides a word", c.f(3, 10, "x").length === 1 && c.f(1, 10, "x").length === 1);
  check("the asked share still holds", c.f(20, 50, "x").length === 10 && c.f(20, 100, "x").length === 20 && c.f(20, 0, "x").length === 0);
  const seeds = new Set(); for (let i = 0; i < 6; i++) seeds.add(c.f(20, 50, "solo|" + i).join()); check("another match, other blanks", seeds.size > 4); }
check("solo draws a fresh seed", /seed: "solo\|" \+ Math\.random\(\)/.test(fn("sdSoloStart")) && /stSolo\.seed \+ \(stSolo\.redo/.test(fn("stSoloBegin")));
{ const c = {}; vm.createContext(c); vm.runInContext(fn("stBankSpend") + `
  this.a = [{norm:"his"},{norm:"god"},{norm:"his"},{norm:"zz",decoy:true}]; a[2].spent = true; stBankSpend(a, ["his"]);
  this.b = [{norm:"his"},{norm:"god"},{norm:"his"}]; stBankSpend(b, ["his","god"]);`, c);
  check("the chip that was tapped is the one that goes", !c.a[0].spent && c.a[2].spent && !c.a[3].spent);
  check("typed or restored words spend one chip each", c.b.filter(x => x.spent).length === 2 && !c.b[2].spent); }
check("a spent chip keeps its place", /\.st-chip\.st-spent\{ visibility:hidden; \}/.test(css) && /st-spent/.test(fn("stRenderBank")));
check("hiding starts at 10%", (st.match(/id="st(Lobby)?HideRange" min="10"/g) || []).length === 2);

// 8 — lobby, join, screens
check("the pickers get the passage, never the whole room", /mpApplyPassage\(room\.passage\)/.test(st) && !/mpApplyPassage\(room\)/.test(st));
check("a failed link or invite is explained", (st.match(/await mpJoinRoom\(\);\n\s+stJoinSettle\(\);/g) || []).length === (st.match(/await mpJoinRoom\(\);/g) || []).length && /RRG\.toast\(why\)/.test(fn("stJoinSettle")));
check("points show in a room, not only solo", /row\.hidden = !stPlay;/.test(fn("stLivePaint")));
check("phone seats share the row evenly", !/#mpPlayerList\{ grid-template-columns:1fr 1fr/.test(lob));
check("the typing row and Skip really go once you have finished", /#stInputRow\[hidden\], #stSkipRow\[hidden\]\{ display:none; \}/.test(css));
check("the podium comes before the ranking", /\[data-recap-mode="game"\] #recapBoardWrap\{ order:1;/.test(css));
["st.timeUp", "st.sequenceDone", "st.waitLine", "st.matchTie"].forEach(k => { const m = app.match(new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"')); check(k + " has English and Korean", !!(m && m[1] && /[가-힣]/.test(m[2]))); });

console.log("check-v2930: " + (fail ? fail + " failed, " : "") + pass + " passed");
process.exit(fail ? 1 : 0);
