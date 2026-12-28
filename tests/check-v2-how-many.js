// tests/check-v2-how-many.js (the owner, 28 December 2026: "'up to 10 players' can be a different colour to stand out in the
// activity descriptions") How many can play stands once, in TPSeat.ROOMS (leave-seat.js). Fails when a page or script keeps a
// room size of its own, when somebody types such a number into a sentence, when an activity's card or first page has no line,
// when a changed number wouldn't reach the line, or when the colour is hard to read.   node tests/check-v2-how-many.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let bad = 0, n = 0; const check = (what, ok, more) => { n++; if (!ok){ bad++; console.log("FAIL " + what + (more ? ": " + more : "")); } };

// 1 · the table, as the site makes it
const src = read("leave-seat.js"), part = src.slice(src.indexOf("var ROOMS = {"), src.indexOf("window.TPSeat = {"));
const make = (lang, change) => { const c = vm.createContext({ document: { documentElement: { getAttribute: () => lang } } }); vm.runInContext((change || (s => s))(part) + "\nthis.ROOMS = ROOMS; this.html = manyHTML; this.say = many;", c); return c; };
const en = make("en"), ko = make("ko"), ALL = ["showdown", "stamp", "impostor", "where", "origin"];
check("every activity stands in the table", ALL.every(k => en.ROOMS[k] && en.ROOMS[k].most > 1 && en.ROOMS[k].fewest >= 1 && en.ROOMS[k].fewest <= en.ROOMS[k].most) && Object.keys(en.ROOMS).length === ALL.length);
ALL.forEach(k => { const r = en.ROOMS[k], who = k === "origin" ? " people" : " players";   // nobody "plays" Origin
  check(k + ": the line says what the table says, in both languages", en.say(k) === (r.fewest > 1 ? r.fewest + " to " + r.most + who : "Up to " + r.most + who) && ko.say(k).includes(r.most + "명") && (r.fewest < 2 || ko.say(k).includes(r.fewest + "명"))); });
const more = make("en", s => s.replace(/(stamp:\s*\{ fewest: 1, most: )\d+/, "$187"));
check("a changed number is on the line at once", more.say("stamp") === "Up to 87 players" && /tp-ic-users/.test(more.html("stamp")), more.say("stamp"));

// 2 · the rooms take their size from it, and nobody keeps another
[["fast-victorious.html", /const MP_MAX_PLAYERS = TPSeat\.ROOMS\.showdown\.most;/], ["stamp.html", /const MP_MAX_PLAYERS = TPSeat\.ROOMS\.stamp\.most;/],
 ["impostor.html", /const IMP_MIN_PLAYERS = TPSeat\.ROOMS\.impostor\.fewest, IMP_MAX_PLAYERS = TPSeat\.ROOMS\.impostor\.most;/],
 ["where-together.js", /MAX = TPSeat\.ROOMS\.where\.most/], ["study-room.js", /function most\(\)\{ return TPSeat\.ROOMS\[which\(\)\]\.most; \}/]].forEach(([f, re]) => check(f + " takes its room's size from the table", re.test(read(f))));
const files = fs.readdirSync(root).filter(f => /\.(html|js)$/.test(f) && !/^(translations|changelog|three|handbook-numbers)/.test(f));
files.forEach(f => { const m = /\b[A-Z_]*M(?:AX|IN)_PLAYERS\s*=\s*\d+/.exec(read(f)); check(f + ": no room size of its own", !m, m && m[0]); });
// The page of a game asks for the table before the script that fills it could be missing
["home.html", "fast-victorious.html", "stamp.html", "impostor.html", "where.html", "origin.html"].forEach(f => { const s = read(f), at = s.indexOf('src="leave-seat.js'), own = s.search(/TPSeat\.ROOMS|src="app-common\.js/); check(f + " loads the table first", at > 0 && (own < 0 || at < own)); });

// 3 · nobody types the number into a sentence. What is no room size, each with its reason:
const FINE = [/ten people|열 명/];   // the "We are one!" badge: ten, whatever a room holds
const SAYS = [/\bup to (?:\d+|ten|twenty|thirty)\b[^".<>]{0,24}\b(?:players?|friends|people|of you)\b/i, /\b\d+\s*(?:–|-|to)\s*\d+ (?:players|people|friends)\b/i, /\balready has \d+ players/i, /\(\d+ players\)/i, /최대 \d+명/, /\d+\s*(?:–|-)\s*\d+명/, /\d+명부터 \d+명까지/, /\d+명까지 (?:함께|할 수|들어)/, /이미 \d+명/];
const plain = s => s.replace(/<!--[\s\S]*?-->/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'\\])\/\/[^\n]*/g, "$1");
files.forEach(f => plain(read(f)).split("\n").forEach(line => SAYS.forEach(re => { const m = re.exec(line); if (m && !FINE.some(x => x.test(m[0]))) check(f + ": how many can play is typed into a sentence (use a line with data-players, or {max})", false, m[0]); })));
check("the search finds one that is typed", SAYS.some(re => re.test("with friends, up to 10 players.")) && SAYS.some(re => re.test("친구들과 최대 10명까지 함께도.")));

// 4 · the line is there: every card on Home, each first page, the window behind a cover, the study window
const home = read("home.html");
ALL.forEach(k => check("Home's card of " + k + " has the line under its words", new RegExp('<div class="tile-sub"><span data-i18n="home\\.tile\\w+Sub">[^<]+</span><span class="how-many" data-players="' + k + '"></span></div>').test(home)));
[["fast-victorious.html", "showdown", 2], ["stamp.html", "stamp", 2], ["impostor.html", "impostor", 1]].forEach(([f, k, want]) => check(f + " has it under its headings", read(f).split('<p class="how-many" data-players="' + k + '"></p>').length - 1 === want));
check("What's that verse again? has it on both of its steps", read("where.js").split('TPSeat.manyHTML("where")').length - 1 === 2);
check("the window behind a cover has it, for the activity it shows", /id="tcMany"><\/p>/.test(read("app-common.js")) && /#tcMany"\)\.setAttribute\("data-players", key\); TPSeat\.manyIn\(el\)/.test(read("app-common.js")));
check("the window for studying together has it", /class="how-many">' \+ TPSeat\.manyHTML\(which\(\)\)/.test(read("study-room.js")));
check("another language fills the lines again", /function rrgApplyI18n[\s\S]{0,1500}TPSeat\.manyIn\(r\)/.test(read("app-common.js")));

// 5 · a colour of its own that can be read, and not the blue of what can be pressed
const css = read("selector.css"), hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)), lum = h => { const c = hex(h); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }, ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const light = (/:root\{ --many:(#\w{6})/.exec(css) || [])[1], dark = (/\[data-theme="dark"\]\{ --many:(#\w{6})/.exec(css) || [])[1];
check("light and dark have their colour", !!light && !!dark);
if (light && dark){ ["#FFFFFF", "#F7FAFC", "#EFF5FB"].forEach(b => check("light: readable on " + b, ratio(light, b) >= 4.5, ratio(light, b).toFixed(2))); ["#131D27", "#1B2A3A", "#182635"].forEach(b => check("dark: readable on " + b, ratio(dark, b) >= 4.5, ratio(dark, b).toFixed(2))); }
const games = (/body\.game-page \.panel > \.how-many\{ --many:(#\w{6})/.exec(css) || [])[1];   // the palest dots of the four coloured panels, measured on pictures
check("the games' panels have a paler one", !!games); if (games) [["Fast & Victorious", "#A26B49"], ["Stamp", "#3D7153"], ["Impostor", "#5D72A0"]].forEach(([k, b]) => check(k + ": readable even on the palest dot", ratio(games, b) >= 3, ratio(games, b).toFixed(2)));
console.log(bad ? bad + " of " + n + " failed" : "ok: " + n + " checks, how many can play stands in one place"); process.exit(bad ? 1 : 0);
