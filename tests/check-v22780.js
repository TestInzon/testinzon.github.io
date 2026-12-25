// check-v22780: a match starts at 3 rounds in Fast & Victorious and Stamp the Word (the owner, 26 Dec 2026: "default rounds is 3
// rounds? for fast and victorious and stamp"). Fails when a slider, a new room or a game alone starts at another number, when the
// label and the slider say different things, when somebody's own pick is lost, or when an old saved 1 (never picked) stands in the way.
//   node tests/check-v22780.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), fv = read("fast-victorious.html"), st = read("stamp.html");
const at = (s, id) => { const m = s.match(new RegExp('id="' + id + '"[^>]*value="(\\d+)"')); return m && +m[1]; }, label = (s, id) => { const m = s.match(new RegExp('id="' + id + '">(\\d+)<')); return m && +m[1]; };
for (const [s, range, lab] of [[fv, "soloRoundsRange", "soloRoundsLabel"], [fv, "mpRoundsRange", "mpRoundsLabel"], [fv, "lobbyRoundsRange", "lobbyRoundsLabel"], [st, "stRoundsRange", "stRoundsLabel"]]) check(range + " starts at 3, and its label says so", at(s, range) === 3 && label(s, lab) === 3);
const line = n => (fv.match(new RegExp("^(?:const|let|function) " + n + "\\b.*$", "m")) || [""])[0], slider = {}, c = vm.createContext({ $: id => ({ value: String(slider[id]) }), parseInt });
vm.runInContext(["SD_ROUNDS_START", "sdRoundsPick", "sdRoundsKept", "mpPendingRounds"].map(line).join("\n") + "\nthis.P = sdRoundsPick; this.K = sdRoundsKept; this.pending = mpPendingRounds;", c);
check("a new room has 3 rounds", c.pending === 3 && /matchRounds: mpPendingRounds,/.test(fv));
check("somebody new gets 3", c.P(undefined, undefined) === 3); check("an old saved 1 was only the default: 3", c.P(undefined, 1) === 3); check("an old pick stays", c.P(undefined, 5) === 5 && c.P(undefined, 2) === 2);
slider.a = 1; check("one round, picked now, stays one round", c.P(c.K("a"), undefined) === 1); slider.a = 7; check("so does any other", c.P(c.K("a"), 1) === 7); slider.a = 3; check("3 is kept as not picked, so a new start would reach them", c.K("a") === 0 && c.P(0, 5) === 3);
check("both numbers are kept and put back that way", /soloN: sdRoundsKept\("soloRoundsRange"\), roomN: sdRoundsKept\("mpRoundsRange"\)/.test(fv) && /sdRoundsPick\(v\.soloN, v\.rounds\)/.test(fv) && /sdRoundsPick\(v\.roomN, v\.roomRounds\)/.test(fv));
check("Stamp the Word: a room without a number has 3 too", /rounds: typeof s\.roundsTotal === "number" \? s\.roundsTotal : 3/.test(st));
console.log(`check-v22780: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
