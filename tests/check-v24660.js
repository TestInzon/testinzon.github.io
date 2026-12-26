/* check-v24660.js: people play Impostor in one room, so no sound may tell who the impostor is
   (the owner, 26 Dec 2026). tests/heard.mjs listens to whole rounds from two seats; this one
   needs no browser and holds the three places where a sound told something:
   the other impostor's tile at night, a clue that is turned down, the last note of a round. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let bad = 0, n = 0; const check = (t, ok, x) => { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + t + (ok || x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 400))); };
const rounds = read("impostor-rounds.js"), cine = read("impostor-cine.js"), html = read("impostor.html");
const fn = (src, name) => { const i = src.search(new RegExp("(async )?function " + name + "\\(")); return src.slice(i, src.indexOf("\n}", i) + 2); };

// every order of three presses among the others: the same sound, or none, from every seat
function night(card, presses){
  const heard = [], c = vm.createContext({ Object, Promise, ImpCine: { sfx: x => heard.push(x) }, impAliveIds: r => Object.keys(r.players), impWatching: () => false, impNowMs: () => 9, impDayKey: () => "1.1", impRenderNight(){}, impSubtle: () => null, IMP_PICK_BYTES: 64,
    impState: { playerId: "me", myReveal: Object.assign({ round: 1 }, card), room: { round: 1, hostId: "a", players: { me: {}, a: {}, b: {}, c: {} }, imp: { phase: "night", nightFrom: 1 } }, roomRef: {} } });
  vm.runInContext(fn(rounds, "impNightTargets") + "\n" + fn(rounds, "impNightPick"), c);
  return { heard: presses.map(p => { heard.length = 0; c.impNightPick(p); return heard.join("+") || "-"; }).join(" "), pick: (c.impState.nightPick || {}).pid };
}
const all = []; for (const x of "abc") for (const y of "abc") for (const z of "abc") for (const w of "abc") all.push([x, y, z, w]);
const odd = all.filter(l => new Set([{ role: "faithful", word: "Ark" }, { role: "impostor", partners: ["b"] }, { role: "impostor", partners: ["c"] }, { role: "locked" }].map(k => night(k, l).heard)).size > 1);
check(`the night: ${all.length} ways to press four times, each sounds the same whoever presses`, all.length === 81 && !odd.length, odd.slice(0, 3));
check("a new tile answers, the same tile again doesn't", night({ role: "faithful" }, ["a", "a", "b", "a"]).heard === "ready - ready ready", night({ role: "faithful" }, ["a", "a", "b", "a"]));
check("the other impostor is still never picked", all.every(l => night({ role: "impostor", partners: ["b"] }, l).pick !== "b"));
const show = fn(html, "impRenderNight");
check("the tile that lights up is the one that was pressed, on every page", /const pick = \[impState\.nightTap, impState\.nightPick\]/.test(show));
check("what the other impostor does stands in the small line alone, and the line that counts is everybody's", /impNightState"\)\.innerHTML = botWords\(imp\.quiet \? "" : RRG\.t\("imp\.nightCount"/.test(show) && /const about = !mate/.test(show) && (show.match(/\babout\b/g) || []).length === 2);

const clue = fn(rounds, "impSubmitClue");
check("a clue that is turned down makes no sound, whatever is wrong with it", !/sfx\(/.test(clue) && /impClueErrText\(err\)/.test(clue));
check("the last note of a round goes by how it ended, not by who hears it", /sfx\(r\.caught && !r\.stealSuccess \? "win" : "finish"\)/.test(cine) && !/sfx\([^)]*\b(won|seat|me)\b/.test(cine.slice(cine.indexOf("function results("), cine.indexOf("function confetti("))));
check("the browser listens to whole rounds with the others", /one node tests\/heard\.mjs/.test(read("tests/run-all.sh")));
console.log(bad ? bad + " of " + n + " FAILED" : "all " + n + " checks passed"); process.exit(bad ? 1 : 0);
