// check-v21660: "We are one!" (v2.166.0): one achievement for the group picture of
// ten that ends every game. Judged by who is there, never by the device.
// node tests/check-v21660.js
const fs = require("fs"), path = require("path"), vm = require("vm"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const fn = (s, name) => { const i = s.indexOf("function " + name + "("); let d = 0; for (let k = s.indexOf("{", s.indexOf(")", i)); k < s.length; k++){ if (s[k] === "{") d++; if (s[k] === "}" && !--d) return s.slice(i, k + 1); } return ""; };
const app = read("app-common.js"), fv = read("fast-victorious.html"), st = read("stamp.html"), imp = read("impostor.html"), pod = read("podium3d.js");
const cut = (s, a) => s.slice(s.indexOf(a), s.indexOf("\n};", s.indexOf(a)) + 3), RULE = cut(app, "RRG.allTogether = ");
const crew = (n, bots) => Array.from({ length: n }, (_, i) => ({ name: "P" + i, isBot: i < (bots || 0) || undefined }));

// 1. the rule itself
const judge = (seats, me, have) => { const log = []; vm.runInNewContext(RULE + "; RRG.allTogether(seats, me, 500);", { seats, me, Math, window: { TPAch: 1 }, TPAch: { covered: ms => log.push("hold" + ms) }, RRG: { achievements: have, unlockAchievement: id => log.push(id) } }); return log.join(); };
{ const ten = crew(10), won = "hold500,all_one";
  check("ten people: every one of them, first seat to last", ten.every(p => judge(ten, p, {}) === won));
  check("nine people and a bot, nine people, or ten bots: nobody", [crew(10, 1), crew(9), crew(10, 10)].every(c => c.every(p => judge(c, p, {}) === "")));
  check("somebody who isn't in the picture doesn't get it", judge(ten, { name: "x" }, {}) === "" && judge(ten, undefined, {}) === "");
  check("somebody who has it isn't given it again, and nothing waits for it", judge(ten, ten[3], { all_one: { ts: 1 } }) === "");
  check("after a refresh, before the saved ones are in, it is left to the unlock itself, which waits for them", judge(ten, ten[3], null) === won && /if \(!RRG\.achievements\)\{ if \(RRG\._achWait\.indexOf\(id\) < 0\)/.test(app)); }

// 2. Fast & Victorious and Stamp: at the match's own recap, whatever is drawn
[["fast-victorious.html", fv, "sdRecapBuild"], ["stamp.html", st, "stRecapBuild"]].forEach(([file, src, name]) => {
  const body = fn(src, name), at = body.indexOf("RRG.allTogether("), line = body.slice(at, body.indexOf("\n", at));
  check(file + ": only for the end of a match, with everybody in the picture", at > body.indexOf('if (mode === "game"){') && at < body.indexOf("else gr.hidden = true") && /^RRG\.allTogether\(\(plan\.everybody \|\| plan\.rows\)\.map\(function\(r\)\{ return r\.player; \}\), me && me\.player, /.test(line));
  check(file + ": no 3D, a skip or teams have a say in it", !body.slice(0, at).includes("window.Podium3D") && !/Podium3D|snapped|TPTeams/.test(line) && !/allTogether/.test(src.replace(line, "")));
  check(file + ": the message waits until the picture's time is over", /plan\.deadline - \(mpServerNow\(\) \|\| Date\.now\(\)\) \+ 900\)/.test(line));
});

// 3. Impostor, run as shipped: nothing before the film is over
const play = o => { const log = [], timers = []; let busy = !!o.film; const seats = o.seats, players = {}; seats.forEach((p, i) => players["p" + i] = p);
  const c = { log, Math, Date, room: { round: 4, players, imp: { phase: o.phase || "results", result: o.result || { impostorId: "p1", word: "w" } } }, impState: { code: "C", playerId: o.me || "p3" }, impSeatedIds: () => Object.keys(players), impRoundFacts: () => o.idle ? null : {}, impRoundEarns: () => ["imp_first"], impTookPart: () => true, TPOwn: { COUNTS: 3 },
    ImpCine: { playing: () => busy }, setTimeout: f => timers.push(f), window: { Podium3D: 1, TPAch: 1 }, Podium3D: { ok: () => o.gl !== false, lasts: () => 23000 }, impEnding: r => ({ win: r.caught ? "town" : "wolf" }), TPAch: { covered: ms => log.push("hold" + ms) }, RRG: { recapMs: 13200, achievements: {}, unlockAchievement: id => log.push(id) } };
  vm.createContext(c); vm.runInContext(RULE + "\n" + fn(imp, "impBankRound") + "\nimpBankRound(room); impBankRound(room);", c);
  for (let i = 0; i < 5 && timers.length; i++) timers.shift()(); const during = log.join(); busy = false; for (let i = 0; i < 9 && timers.length; i++) timers.shift()(); return { during, after: log.join() }; };
{ const ten = crew(10), r = play({ seats: ten, film: true });
  check("Impostor: nothing at all while the film still runs, then once (" + r.after + ")", r.during === "" && r.after === "hold23000,all_one,imp_first");
  check("Impostor: also for whoever gave no clue and no vote", play({ seats: ten, idle: true }).after === "hold23000,all_one");
  check("Impostor: a device without 3D gets it too, with nothing to wait for", play({ seats: ten, gl: false }).after === "hold0,all_one,imp_first");
  check("Impostor: nine and a bot, a round called off, or a round still on: no", play({ seats: crew(10, 1) }).after === "imp_first" && play({ seats: ten, idle: true, result: { voided: true } }).after === "" && play({ seats: ten, phase: "vote" }).after === ""); }

// 4. its words, its place and its message
const T = (k) => (app.match(new RegExp('"' + k.replace(/\./g, "\\.") + '": \\{ en: "([^"]+)", ko: "([^"]+)"')) || []).slice(1);
check("it is called what the picture says, in both languages", ["en", "ko"].every((l, i) => T("ach.all_one.name")[i] === (pod.match(new RegExp("\\b" + l + ': \\{[^}]*?one: "([^"]+)"')) || [])[1] + "!"));
check("the achievements that belong to no one game, in a group of their own: ten together, and your best self beaten (v2.636.0)", (app.match(/program: "together"/g) || []).length === 2 && T("ach.groupTogether").join() === "Every game,모든 게임");
{ const said = [], w = {}; let run; vm.runInNewContext(read("ach-toast.js"), { window: w, Date, Math, setTimeout: f => { run = f; return 1; } }); w.TPAch.setup(l => said.push(l.map(x => x.name).join()));
  ["a", "b", "c"].forEach(n => w.TPAch.push({ name: n })); w.TPAch.push({ name: "one", first: true }); run();
  check("among several it is named first, never lost in 'and 1 more'", said[0] === "one,a,b,c" && /first: def\.program === "together"/.test(app)); }
console.log((fail ? "FAILED" : "OK") + " check-v21660: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
