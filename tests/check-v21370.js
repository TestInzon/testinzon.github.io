// check-v21370.js — v2.137.0 · Impostor's players see each other live, and
// nothing they do gives the word or the impostor away. node tests/check-v21370.js
const fs = require("fs"), path = require("path"), vm = require("vm"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const fn = (s, name) => { const i = s.indexOf("function " + name + "("); let d = 0; for (let k = s.indexOf("{", s.indexOf(")", i)); k < s.length; k++){ if (s[k] === "{") d++; if (s[k] === "}" && !--d) return s.slice(i, k + 1); } };
const s = read("impostor.html"), live = read("live.js"), at = s.indexOf("TPLive.attach("), a = s.slice(at, s.indexOf("\n  });", at));
const o = new Function("impState", "impWatching", "return " + a.slice(a.indexOf("{")) + "\n}")({ playerId: "me", code: "X", room: null }, (r, p) => p === "out");
const zone = (st, ph) => o.zone({ status: st, imp: { phase: ph } });
check("lobby, clues, their showing, debate and results are live", ["clues", "reveal", "debate", "results"].every(p => zone("playing", p) === "free") && zone("lobby") === "free");
check("the night, the vote, the guess and anything new are not", ["vote", "steal", "night", "dawn", undefined].every(p => zone("playing", p) === "off"));
const sel = o.spots.map(x => x.sel).join(" ");
check("the card, the words, the vote and the guess are not places", o.spots.length > 5 && !/Reveal|impGrid|Night|Ghost|Vote|Steal|[lL]obbyPanel|RoundArea|RoundPanel/.test(sel));
const box = id => { const i = s.indexOf('id="' + id + '"'); let d = 0; const re = /<(\/?)(div|ul|p)\b[^>]*>/g; re.lastIndex = s.lastIndexOf("<", i); let m; while ((m = re.exec(s))){ d += m[1] ? -1 : 1; if (!d) return s.slice(i, m.index); } return ""; };
["mpPlayerList", "impClueList", "impClueRow", "chatWrap", "impReadyRow", "impSettings", "botPanel", "impNextRoundRow", "impResultArea"].forEach(id => check("nothing secret stands inside #" + id, box(id) !== "" && !/impRevealBox|impGhostBox|impNightList|impGrid|impVoteList|impStealPicks/.test(box(id))));
const T = (phase, clues) => ({ status: "playing", imp: { phase: phase, clues: clues } });
check("while clues are written, each reads as thinking or writing until theirs is in", o.turn(T("clues"), "b") && !o.turn(T("clues", { b: 1 }), "b") && !o.turn(T("clues"), "out") && !o.turn(T("vote"), "b"));
check("a bot's line comes and goes too: nothing says who is one", /p\.isBot \? botHand\(id, now\)/.test(live) && (() => { const f = new Function(fn(live, "botHand") + "return botHand;")(), seen = new Set(); for (let t = 0; t < 12; t++) seen.add(f("bot_x1", 1e12 + t * 1000)); return seen.size === 2; })());
check("a pointer moving draws nothing again", /if \(window\.TPLive && TPLive\.take\(room\)\) return;/.test(s));
check("the clock is set by the round trip and let go on leaving", /TPLive\.tuneClock\(/.test(s) && /impTuneStop\(\); impTuneStop = null; \}/.test(s));
check("the host can switch it off, in the same words as the other games", /for="impSeeToggle"><span[^>]*data-i18n="sd\.lv\.see"/.test(s) && /child\("liveSee"\)\.set\(on \? null : false\)/.test(s));
check("the same place tapped twice shows twice", /flag === "p" && out\.sent ===/.test(live));
console.log((fail ? "FAILED" : "OK") + " check-v21370: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
