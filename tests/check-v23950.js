// v2.379.0: Impostor's preview before a match has the room's own characters and sound (yes of the owner, 26 Dec 2026).
// Everybody comes close to the camera in turn, whoever comes in is greeted, each cut has its sound; and nothing in it
// can tell a role: there are none before a match, and the film is told none. node tests/check-v23950.js
const fs = require("fs"), path = require("path"), vm = require("vm"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const F = read("impostor-3d/film.js"), G = read("impostor-3d/game.js"), css = read("impostor-3d.css");
const body = (s, start) => { const i = s.indexOf(start); let d = 0, k = s.indexOf("{", i); for (let j = k; j < s.length; j++){ if (s[j] === "{") d++; else if (s[j] === "}" && --d === 0) return s.slice(i, j + 1); } return ""; };
const RUN = /const RUN = (\{ lobby: .*?\});/.exec(F)[1];
for (let N = 1; N <= 10; N++){
  const c = vm.createContext({ Math }); vm.runInContext("var N = " + N + ", RUN = " + RUN + ";" + body(F, "function slot(") + body(F, "function met("), c);
  const seen = {}; let kinds = "", was = "", place = 0, all = 0, two = 0;
  for (let t = 0; t < 400; t += 0.25){ const s = vm.runInContext(`(s => ({ ...s, e: s.what === "meet" ? met(s) : -1 }))(slot("lobby", ${t}, 5))`, c), id = s.lap + ":" + s.i; if (s.what === "*") place++; all++; if (s.e >= 0) seen[s.e] = (seen[s.e] || 0) + 0.25; if (id !== was){ if (s.what === "*" && kinds === "*") two++; kinds = s.what; was = id; } }
  const turns = Object.values(seen); check(N + " in the room: everybody gets a turn close to the camera", turns.length === N && Object.keys(seen).every(e => e >= 0 && e < N));
  check(N + " in the room: and about as long as anybody else", Math.max(...turns) - Math.min(...turns) <= 9.4);
  check("the place itself is still shown about a third of the time, never twice in a row", place / all > 0.22 && place / all < 0.45 && !two);
}
const lobby = body(F, "lobby(p, i, t, m)"), hello = body(F, "hello(p, i, t, m)"), wave = body(F, "const wave = "), turn = body(F, "const turnTo = "), greet = body(G, "function greet("), cut = body(G, "function onCut(");
check("the parts are there", [lobby, hello, wave, turn, greet, cut].every(x => x.length > 60));
check("no gesture before a match knows a role or a word", !/wolf|impostor|role|card|word/i.test(lobby + hello + wave + turn + greet));
check("a wave goes by seat and time alone", !/random|Date/.test(lobby + hello + wave + turn));
check("somebody new is greeted only in the lobby, and the film goes on after it", /room\.status !== 'lobby'\) return/.test(greet) && /k: 'hello'/.test(greet) && /k: 'lobby'/.test(greet));
check("nobody greets themselves, and a full room at the start isn't a queue of greetings", /p !== impState\.playerId/.test(G) && /met\.code === impState\.code/.test(G));
check("sound on the cuts: only before a match, not under the narrator, not when the window is out of sight", /r\.status !== 'lobby'/.test(cut) && /told\(\)/.test(cut) && /!seen/.test(cut) && /document\.hidden/.test(cut) && /inFull/.test(cut));
check("the place answers a tap at once with a sound of its own", /L\.br \|\| first/.test(cut) && /LIFE\[want\.place\]/.test(cut));
check("another hat or colour is seen at once", /look \|\| \{\}\)\.acc/.test(G.slice(G.indexOf("const keyOf"), G.indexOf("const keyOf") + 400)));
check("the name of whoever is close stands in the corner, beside the place's", /\.i3-tags\.one > span\{[^}]*right:12px[^}]*bottom:12px/.test(css) && /\.i3-plate\{[^}]*left:12px; bottom:12px/.test(css));
check("a bot's name with its robot is read, not laid out as a tag of its own", !/\.i3-tags span/.test(css) && /\.i3-tags > span\{/.test(css));
console.log(`check-v23950: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
