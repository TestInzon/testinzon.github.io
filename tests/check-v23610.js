// check-v23610.js: wherever a bot's name shows in the three games, the same small robot stands beside it. The owner, 25 Dec
// 2026: "do bots have indicators when theyre in the game?" Reads the pages without a browser. Every line that writes a
// player's name by itself, not through nameHTML, nameSigned, impNameHTML or botWords, must be on the list below with its
// reason, so a new place can't forget the robot. It also tries the helpers: who counts as a bot, a person with a bot's
// name, a bot that has left, both languages, nothing but "bot" said.   node tests/check-v23610.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x ? ": " + x : "")); } };
const app = read("app-common.js"), fn = (s, n) => { const i = s.indexOf("function " + n + "("); if (i < 0) return ""; let d = 0, j = s.indexOf("{", i); for (let k = j; k < s.length; k++){ if (s[k] === "{") d++; else if (s[k] === "}" && !--d) return s.slice(i, k + 1); } return ""; };

// ── every place that writes a name ──
const FILES = ["fast-victorious.html", "stamp.html", "impostor.html", "race-bar.js", "race-watch.js", "race3d.js", "fv-cine.js", "stamp-cine.js", "stamp-hall.js", "impostor-cine.js", "impostor-3d/game.js", "podium3d.js", "ready.js", "live.js", "teams.js", "lobby.js", "late.js"];
const LATER = "drawn by a helper that signs it, see below", PERSON = "never a bot", READ = "words for a screen reader, which say bot themselves";
const KNOWN = [
  [/chatPushEventT\(|impChatPushEvent(T|Direct)\(|push\(\{ kind: "event"/i, LATER], [/mpSetGameStatus\(RRG\.t\("sd\.botInRoom"/, LATER], [/RRG\.toast\(.*, null, (true|!team)\);/, LATER], [/^say\(|\bsay\("cine-|\bflip\(t\(|\btitle\(pid/, LATER],
  [/RRG\.t\("sd\.matchWinner"/, LATER], [/c\.txt = RRG\.t\(passed|txt = RRG\.t\("race\.level"/, LATER], [/return r\.team \? t\("rw\.with"/, LATER], [/"imp\.nightSees"|"imp\.nightMate"|const impName = ids\.map/, LATER], [/data-imp-mark="/, READ], [/cast\.forEach\(\(x, i\) => \{ const e = tags/, LATER], [/people\[r\.id\] = \{ name:/, LATER],
  [/x\.fillText\(name, 256, 58\)|c\.fillText\(s\.name, W \/ 2/, LATER],
  [/escapeHTML\(g\.name\)|escapeHTML\(r\.name\) \+ " <b>" \+ r\.num/, "a team's name"], [/function (chip|names)\((team|list)\)|escapeHTML\(name\((k|r\.team)\)\)|"tm\.(to|youAre|roundWin|joinThe)|"tm\.move"/, "a team's name"],
  [/friend-main|invite\.waitingFor|chat-name/, PERSON], [/fallback: \{ name: target/, "their card, which says Easy, Medium or Hard Bot"], [/imp\.hostAway|imp\.waitNext|sd\.stillReciting/, PERSON], [/b\.textContent !== \(p\.name/, PERSON], [/"rd\.waitMore"/, "a bot is always ready"],
  [/sd\.removePlayerTitle/, READ + " (the button beside a signed name)"], [/isBotSeat\(r\.id\) \? " \("|RRG\.isBot\(p\) \? ", "/, READ],
  [/esc\(o\.ask\)/, "a race track's name"], [/esc\(o\.name\) \+ \(o\.sign \|\| ""\)/, LATER],
  [/"imp\.ownBy"/, PERSON], [/bank\.own\.name/, "a word list's name"],
  [/"imp\.cardWith1"/, "an impostor's card has to look like everybody's: a robot in its headline would be seen from the side"]
];
const used = new Set();
const raw = l => { const code = l.replace(/\/\/ .*$/, "").trim();
  if (/\b(escapeHTML|esc)\([^()]{0,60}\bname\b/.test(code) && !/nameSigned\(/.test(code)) return code;
  return (/(textContent|innerText|fillText)[^;]{0,120}\b[nN]ame\b|\{ ?(name|who|a|b|player|names?): ?/.test(code) && /\bt\(|textContent|fillText|toast/.test(code) && !/botWords|nameHTML|nameSigned|impNameHTML/.test(code)) ? code : ""; };
const unsigned = code => { const k = KNOWN.findIndex(x => x[0].test(code)); if (k >= 0) used.add(k); return k < 0; };
for (const f of FILES){ const out = []; read(f).split("\n").forEach((l, i) => { const c = raw(l); if (c && unsigned(c)) out.push("line " + (i + 1) + "  " + c.slice(0, 120)); });
  check(f + " writes every player's name with the robot's helper", !out.length, "use nameHTML(player) or botWords(sentence), or list the line here with its reason: " + out.join(" | ")); }
check("the list of exceptions has nothing left over", used.size === KNOWN.length, KNOWN.filter((x, i) => !used.has(i)).map(x => x[0]).join("  "));
check("the check sees a name written by itself", [ 'html += "<b>" + escapeHTML(p.name) + "</b>";', 'box.textContent = player.name;', 'line.textContent = RRG.t("x.y", { name: p.name });' ].every(l => raw(l) && !KNOWN.some(x => x[0].test(l))));

// ── the places that sign what the lines above leave to them ──
const fv = read("fast-victorious.html"), st = read("stamp.html"), im = read("impostor.html"), ic = read("impostor-cine.js"), g3 = read("impostor-3d/game.js"), bar = read("race-bar.js"), r3 = read("race3d.js"), hall = read("stamp-hall.js"), pod = read("podium3d.js"), cine = read("fv-cine.js"), watch = read("race-watch.js");
for (const [n, p] of [["F&V", fv], ["Stamp", st]]){ check(n + ": the lobby's line is signed", /botWords\(/.test(fn(p, "mpSetGameStatus"))); check(n + ": the chat's events are signed", /chat-event[^\n]*botWords\(|botWords\([^\n]*chat-event/.test(p) || /botWords\(/.test(fn(p, "chatRender") + fn(p, "mpRenderChat"))); }
check("F&V: the winner's line is signed", /: botWords\(sdMatchWinnerLine\(room\)\);/.test(fv) && fv.split("sdMatchWinnerLine(").length === 3); check("Stamp: the round's banner too", /botWords\([^\n]*(win|tie|lead)/i.test(st));
check("toasts from a room are signed, others never", /inRoom && botWords\(/.test(app));
check("Impostor's film signs what it says", ["say", "title"].every(n => /botWords\(/.test(fn(ic, n))) && /impNameHTML\(/.test(ic)); check("and its 3D captions and name tags", /impNameHTML\(|nameHTML\(|botWords\(/.test(g3));
check("the race's line about who is near is signed", /botWords\(/.test(bar)); check("looking back along the race too", /innerHTML = botWords\(words\)/.test(watch));
check("the 3D race's names, Stamp's desks and the 3D podium carry it", /botSignDraw\b/.test(r3.slice(r3.indexOf("function nameTex("), r3.indexOf("function nameTex(") + 2500)) && /botSignDraw\(/.test(hall) && /nameHTML|nameSigned|botSign/.test(pod)); check("a winner's film as well", /sign: botSign\(/.test(fv) && /o\.sign/.test(cine));

check("a bot's card says that it is one, in all three games", [fv, st, im].every(p => /sd\.botBadge\./.test(p) && /fallback: \{[^\n]*badge: badge/.test(p)));

// ── the helpers ──
const src = app.slice(app.indexOf("const rrgBotNames = {}"), app.indexOf("function botSignDraw(")), words = k => app.match(new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{ en: "([^"]*)", ko: "([^"]*)"'));
const sign = words("sd.botSign"); check("it says bot, in both languages", sign && sign[1] === "bot" && sign[2] === "봇");
for (const ko of [0, 1]){ const c = { rrgT: k => { const m = words(k); return m ? m[1 + ko] : "??" + k; }, escapeHTML: s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"), mpState: { roomCode: "AB", room: { players: {} } } };
  vm.createContext(c); vm.runInContext(src.replace(/^const /, "var "), c); const L = ko ? "ko: " : "en: ", R = c.botSign("bot_abc_def"), one = s => s.split('class="tp-bot"').length - 1;
  check(L + "a bot by its record, its seat and its id", c.isBotSeat({ isBot: true }) && c.isBotSeat({ playerId: "bot_m3x_9ab" }) && c.isBotSeat("bot_m3x_9ab") && c.isBotSeat("botm3x9ab"));
  check(L + "a person never", !["player_abc", "p1", "", null, "bot", "both4UqzT0c1Xk9aLw2e7RrVn5sY", "botaaaaaaaaaaaaaaaaaaaaaaaaa"].some(x => c.isBotSeat(x)) && !c.isBotSeat({ playerId: "player_x", name: "bot" }));
  check(L + "one sign, one spoken word", one(c.nameHTML({ name: "Anna", isBot: true })) === 1 && R.includes('aria-label="' + sign[1 + ko] + '"') && R.includes('role="img"'));
  check(L + "no level and no role in it", !/easy|medium|hard|쉬움|보통|어려움|impostor|임포스터|title=/i.test(c.nameHTML({ name: "Anna", isBot: true, difficulty: "hard", role: "impostor" })) && c.nameHTML({ name: "Anna", isBot: true, difficulty: "hard" }) === c.nameHTML({ name: "Anna", isBot: true, difficulty: "easy" }));
  check(L + "a person's name stays as it was", c.nameHTML({ name: "Mia <b>" }) === "Mia &lt;b&gt;"); check(L + "a bot's name is made safe", c.nameHTML({ name: "<i>", isBot: true }).includes("&lt;i&gt;"));
  const say = ko ? "Anna 님이 Mia 님을 앞질렀어요" : "Anna passed Mia"; c.mpState.room.players = { bot_a_b: { name: "Anna", isBot: true }, p1: { name: "Mia" }, p2: { name: "Annabel" } };
  check(L + "in a sentence only the bot is signed", one(c.botWords(say)) === 1 && c.botWords(say).indexOf("Anna") < c.botWords(say).indexOf("tp-bot")); check(L + "not a longer name that begins the same", one(c.botWords("Annabel")) === 0); check(L + "a sentence is made safe", c.botWords("<img> Anna").includes("&lt;img&gt;") && !c.botWords("<img> Anna").includes("<img"));
  check(L + "a signed sentence stays in one piece, also where a box lays its children side by side", /^<span>.*<\/span>$/.test(c.botWords(say)) && c.botWords("Mia") === "Mia");
  delete c.mpState.room.players.bot_a_b; check(L + "a bot that has left keeps its sign in the chat", one(c.botWords("Anna left")) === 1);
  c.mpState.room.players.p3 = { name: "anna" }; check(L + "but a person with that name is never called a bot", one(c.botWords("Anna left")) === 0);
  delete c.mpState.room.players.p3; c.mpState.roomCode = "CD"; check(L + "and in another room nobody is", one(c.botWords("Anna left")) === 0); }

// ── one robot, everywhere the same ──
const css = read("icons.css"), build = read("tools/build-icons.js"), lobby = read("lobby.css");
check("the sign is part of the shared icons, made by tools/build-icons.js", /\.tp-bot\{/.test(css) && /\.tp-bot\{/.test(build) && /\.tp-nm\{/.test(css));
check("nothing else in the games draws a robot of its own", FILES.every(f => !/🤖/.test(read(f))));
check("the robot never gives way to the name", /\.tp-bot\{[^}]*flex:none/.test(css) && /\.tp-nm > :first-child\{[^}]*text-overflow:ellipsis/.test(css));
check("beside a round it stands under the name, so points leave the name whole", /sd-rail-players \.seat-main:has\(\.lv-say\) \.seat-name \.tp-bot\{ position:absolute/.test(read("app.css")) && /\.seat-name \.tp-nm\{ display:flex; flex-direction:column/.test(lobby));
console.log((fail ? "FAIL " : "PASS ") + "check-v23610: " + pass + " checks" + (fail ? ", " + fail + " failed" : "")); process.exit(fail ? 1 : 0);
