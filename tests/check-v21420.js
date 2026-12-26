// check-v21420 — Impostor: what a first full round on Test showed (v2.142.0).
// node tests/check-v21420.js — runs the page's own code.
const fs = require("fs"), path = require("path"), vm = require("vm");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL " + n); } }
const html = read("impostor.html"), app = read("app-common.js");
const fn = name => { const i = html.indexOf("function " + name + "("); return html.slice(i, html.indexOf("\n}", i) + 2); };
const C = vm.createContext({ window: {}, console });
vm.runInContext(read("impostor-bank.js") + "\n" + html.split("//__IMPOSTOR_PURE_START__")[1].split("//__IMPOSTOR_PURE_END__")[0] + "", C);
check("with only bots left to vote, the debate is short, and nobody is counted 0 of 0", /people \? IMP_DEBATE_MS : IMP_BOTS_DEBATE_MS/.test(html) && /!st\.need\.length \? RRG\.t\("imp\.readyNobody"\)/.test(html));
check("the last impostor found isn't called in to the end", /r\.caught && pid === r\.accusedId \? \{ day: imp\.day \}/.test(fn("impVotedForHTML")));
check("the chat is at its newest line after it moves", /id === "chatWrap" && \$\("impChatMessages"\);\s*if \(log\) log\.scrollTop = log\.scrollHeight/.test(html));
const live = read("live.js"), Q = vm.createContext({ impIsOut: (r, p) => !!(r.imp.out || {})[p], impSilenced: (r, p) => r.imp.silenced === p });
const quiet = vm.runInContext("(" + html.slice(html.indexOf("quiet: function(room, pid)") + 7, html.indexOf("},\n    turn: function(room, pid)") + 1) + ")", Q);
const at = (phase, pid) => quiet({ status: "playing", imp: { phase, out: { o: { day: 1 } }, silenced: "s" } }, pid);
check("whoever is out points at nothing until the results, and someone silenced only writes", ["night", "clues", "reveal", "debate", "vote"].every(p => at(p, "o")) && !at("results", "o") && at("debate", "s") && at("reveal", "s") && !at("clues", "s") && !at("debate", "x") && !quiet({ status: "lobby" }, "o"));
check("the live file neither sends, draws nor words a quiet player", (live.match(/quiet\(r, (page\.me\(\)|id)\)/g) || []).length === 5);
console.log("check-v21420: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
