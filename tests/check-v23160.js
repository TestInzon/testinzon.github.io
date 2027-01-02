// check-v23160.js: what is fetched ahead of time (ahead.js). The owner, 26 Dec 2026: "so less downloading and lagging
// mid round / game?", "or even from sign up". Reads the lists without a browser: every file on them exists and is the one the
// games really use, no script is asked for under two addresses (it would come down twice), it is the same for everybody
// (nothing here may know who the impostor is), and it keeps to its manners: no data with the data saver on, no line to
// Firebase, no service worker.   node tests/check-v23160.js   tests/ahead.mjs plays the games and looks at the line itself.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8"), LIST = process.env.TP_LIST && new Set(fs.readFileSync(process.env.TP_LIST, "utf8").split("\n")) /* an upload unpacks the words only and hands over the list of all files */, there = f => LIST ? LIST.has(path.posix.normalize(f.split("?")[0])) : fs.existsSync(path.join(root, f.split("?")[0]));
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x ? ": " + x : "")); } };
const src = read("ahead.js"), code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const pages = fs.readdirSync(root).filter(f => /\.html$/.test(f) && /<script src="app-common\.js/.test(read(f)));

const HEADS = (read("app-common.js").match(/\{ id: "\w+", name: "\w+", src: "avatars\/\w+\.webp\?v=\d+"/g) || []).map(s => s.match(/avatars[^"]+/)[0]);

// ── the lists ──
function load(page, o){ o = o || {}; const asked = [], ls = Object.assign({}, o.ls), store = { getItem: k => k in ls ? ls[k] : null, setItem: (k, v) => { ls[k] = String(v); } };
  const w = { location: { pathname: "/" + page }, navigator: { connection: o.line || {} }, localStorage: store, sessionStorage: { getItem: () => null, setItem(){} }, URL, JSON, Object, Array, String, Number, Date, Promise, Math, RegExp, performance: { now: () => 0, getEntriesByType: () => [] },
    addEventListener(){}, setInterval(){}, setTimeout: (f, ms) => setTimeout(f, Math.min(ms, 1)), fetch: (u, q) => { asked.push(u.replace("https://x.test/", "")); if (o.role && q.priority !== "low") asked.push("LOUD"); const f = u.replace("https://x.test/", ""); return Promise.resolve({ ok: there(f), text: () => Promise.resolve(there(f) ? read(f.split("?")[0]) : ""), arrayBuffer: () => Promise.resolve({ byteLength: 10 }) }); } };
  w.document = { currentScript: { src: "https://x.test/ahead.js?v=9.9.9" }, baseURI: "https://x.test/", documentElement: { lang: o.lang || "en" }, readyState: "complete", hidden: false, getElementById: () => null, querySelector: () => null }; w.AVATARS = HEADS.map(src => ({ src })); w.window = w; vm.createContext(w); vm.runInContext(src, w); return { w, asked, ls, A: w.TPAhead }; }
const quietly = ms => new Promise(f => setTimeout(f, ms));
(async () => {
  const L = load("profile.html"), G = L.A.GAMES, music = read("music.js"), g3 = read("impostor-3d/game.js");
  check("the games on the list are the five of the site", Object.keys(G).join() === "showdown,stamp,origin,where,impostor");
  for (const k of Object.keys(G)){ const g = G[k]; check(k + ": its page is there", there(g.page)); if (!g.back) continue;
    for (const l of ["en", "ko"]) for (const s of ["inked", "soft"]){ const f = "assets/backdrops/bg-" + g.back + "-" + s + "-" + l + ".webp"; check(k + ": " + f + " is there", there(f)); }
    const own = new RegExp('of: "' + k + '"[\\s\\S]*?calm: \\["([^"]+)"').exec(music); check(k + ": its first music is the one the page starts with", own && own[1] === g.music && there("assets/sfx/" + g.music + ".mp3"), own && own[1]);
    (g.mods || []).forEach(f => check(k + ": " + f + " is there", there(f))); (g.pics || []).forEach(f => check(k + ": " + f + " is there and is the one the film shows", there(f) && g3.includes(f))); }
  L.A.ENGINE.forEach(f => check("every game's 3D: " + f + " is there", there(f)));
  check("the head pictures are the ten a player can pick, from their own list", /typeof AVATARS/.test(src) && !/avatars\//.test(code) && HEADS.length === 10 && HEADS.every(there));

  // ── who asks for what ──
  const run = async (page, o, ms) => { const r = load(page, o); await quietly(ms || 400); return r; };
  const sign = await run("index.html"), home = await run("home.html"), again = await run("home.html", { ls: { tp_last_game: "stamp" } }), thin = await run("home.html", { ls: { tp_last_game: "stamp" }, line: { type: "cellular" } });
  check("the sign-in page brings Home with its scripts and styles", sign.asked.includes("home.html") && sign.asked.some(u => /^home\.css|^app-common\.js|^status\.js/.test(u)), sign.asked.slice(0, 6).join());
  check("Home brings what every game draws with, and the ten heads", home.asked.some(u => /three-0/.test(u)) && home.asked.includes("characters3d.js?v=9.9.9") && home.asked.filter(u => /^avatars\//.test(u)).length === 10, home.asked.join());
  check("Home brings no game to somebody who hasn't played one", !home.asked.some(u => /stamp|fast-v|impostor/.test(u)));
  check("Home brings the game played last", again.asked.some(u => u === "stamp.html") && again.asked.some(u => /^stamp-cine3d\.js/.test(u)), again.asked.length + " files");
  check("but not on mobile data", !thin.asked.some(u => u === "stamp.html") && thin.asked.length > 5);
  for (const p of ["index.html", "home.html"]) for (const line of [{ saveData: true }, { effectiveType: "2g" }, { effectiveType: "slow-2g" }]) check(p + ": nothing at all with " + JSON.stringify(line), !(await run(p, { line, ls: { tp_last_game: "stamp" } }, 60)).asked.length);
  for (const x of [sign, home, again]) check("everything asked for exists, once each", x.asked.every(u => there(u)) && new Set(x.asked).size === x.asked.length, x.asked.filter((u, i, a) => !there(u) || a.indexOf(u) !== i).join());
  { const r = load("home.html"); r.A.game("stamp", true); await quietly(500); check("a game's card brings its music, its background, its page", r.asked.some(u => /st2-calm/.test(u)) && r.asked.some(u => /bg-stamp-inked-en/.test(u)) && r.asked.includes("stamp.html")); }
  { const r = load("home.html", { ls: { rrgMusicEnabled: "0" }, lang: "ko" }); r.A.game("showdown", true); await quietly(500); check("no music for somebody who has it off, and the Korean background in Korean", !r.asked.some(u => /\.mp3/.test(u)) && r.asked.some(u => /bg-fv-inked-ko/.test(u))); }
  check("a page the person plays on is remembered, on this device alone", load("impostor.html").ls.tp_last_game === "impostor" && !load("house.html").ls.tp_last_game);

  // ── its manners ──
  check("no line to Firebase, no service worker, no message out", !/firebase|\.ref\(|serviceWorker|sendBeacon|XMLHttp|https?:\/\/[a-z]/i.test(code));
  check("it waits while somebody types, plays a round, or looks elsewhere", /document\.hidden/.test(code) && /playing\(\)/.test(code) && /keydown/.test(code) && /prerendering/.test(code));
  check("it goes behind what the page itself asks for", /priority: "low"/.test(code) && !/priority: "high"/.test(code));
  // the same for everybody in the room: nobody's list of downloads may tell who the impostor is
  const body = (s, n) => { const i = s.search(new RegExp("function " + n + "\\s*\\(")); let d = 0, j = s.indexOf("{", i); for (let k = j; k < s.length; k++){ if (s[k] === "{") d++; else if (s[k] === "}" && !--d) return s.slice(i, k + 1); } return ""; };
  const parts = { "ahead.js": code, "impostor-3d/game.js, ahead": body(g3, "ahead"), "impostor-narrator.js, ahead": body(read("impostor-narrator.js"), "ahead") };
  for (const k of Object.keys(parts)) check(k + " knows no role and no word", parts[k].length > 60 && !/myReveal|role|partners|impostorIds|faithful|secret|impKey|impDeal|playerId/.test(parts[k]));
  check("what the narrator gets ready is the same days for all, from the room's code", /first: !d/.test(parts["impostor-narrator.js, ahead"]));

  // ── what the film plays is on its list ──
  { const cues = JSON.parse(/const CUES = (\[[^\]]+\])/.exec(g3)[1].replace(/'/g, '"')), life = (/const LIFE = \{[\s\S]*?\n?\};/.exec(g3) || [""])[0]; const said = [...new Set([...g3.matchAll(/\bplay\('([a-z0-9]+)'/g)].map(m => m[1]))];
    check("the film's sounds were found", said.length >= 8 && life.length > 200); said.forEach(n => check("the film's sound " + n + " is fetched ahead, and is there", (cues.includes(n) || life.includes("'" + n + "'")) && there("assets/sfx/i3-" + n + ".mp3"))); }

  // ── on every page, once ──
  check("every page that signs people in has it, once, not in the way", pages.length >= 12 && pages.every(f => (read(f).match(/<script src="ahead\.js\?v=[\d.]+" async><\/script>/g) || []).length === 1), pages.filter(f => !/ahead\.js/.test(read(f))).join());
  check("a game's card asks for its game", /TPAhead\.game\(/.test(read("app-common.js")));

  // ── one address for each script, or it comes down twice ──
  const files = [].concat(fs.readdirSync(root).filter(f => /\.js$/.test(f)), ...["race-tracks", "impostor-3d", "vendor"].map(d => fs.readdirSync(path.join(root, d)).filter(f => /\.js$/.test(f)).map(f => d + "/" + f))), by = {};
  files.forEach(f => { for (const m of read(f).matchAll(/(?:^|[;\n])\s*(?:import|export)\s[^;'"]*?from\s*['"](\.[^'"?]+)(\?v=[\d.]+)?['"]/g)){ const t = path.posix.join(path.posix.dirname(f), m[1]); (by[t] = by[t] || []).push([f, m[2] || ""]); } });
  Object.keys(by).forEach(t => { const own = [...new Set(by[t].map(x => x[1]).filter(v => v))]; check(t + " is imported under one number", own.length < 2, by[t].map(x => x[0] + " " + x[1]).join(", ")); });
  // an empty number is another address too, and a number written by hand in a script stays behind for ever: whoever was here before keeps the old file (blessings, 30 Dec 2026)
  { const L = files.filter(f => /\.(js|css)\?v=['"](?!\s*\+)/.test(read(f)) || f !== "release.js" && /['"]\?v=2\.\d+\.\d+['"]/.test(read(f))); check("no address with an empty number or one that no release raises", !L.length, L.join(", ")); }
  check("no address with a number that a merge left as X", !files.concat(pages).some(f => /\?v=X/.test(read(f))));
  // a release renumbers the pages, race3d.js AND the lists in the pages: one line left behind fetches that file twice, in the middle of a match
  const now = (/ahead\.js\?v=([\d.]+)/.exec(read("home.html")) || [])[1], behind = [];
  ["race3d.js"].concat(fs.readdirSync(root).filter(f => /\.html$/.test(f) && /importmap/.test(read(f)))).forEach(f => (read(f).match(/\.js\?v=2\.[\d.]+\d/g) || []).forEach(u => { if (u.split("=")[1] !== now) behind.push(f + " " + u); }));
  check("race3d.js and the pages' lists carry this release's number, every line", !!now && !behind.length, behind.join(", "));
  // without a number: only where the page's own list (importmap) gives it one
  const maps = {}; fs.readdirSync(root).filter(f => /\.html$/.test(f)).forEach(f => { const m = /<script type="importmap">([\s\S]*?)<\/script>/.exec(read(f)); if (m){ const i = JSON.parse(m[1]).imports; maps[f] = Object.keys(i).map(k => k.replace("./", "")); Object.keys(i).forEach(k => check(f + ": " + k + " in its list exists, with a number", there(i[k]) && i[k].startsWith(k + "?v="))); } });
  const where = { "fount3d": ["square.html"], "bread3d": ["square.html"], "mime3d": ["square.html"], "world-bottles": ["square.html"], "folk3d": ["square.html"], "world-weather": ["square.html"], "mountain-slide3d": ["square.html"], "drawn-felt": ["square.html"], "own-body": ["square.html"], "world-life": ["square.html"], "world-tracks": ["square.html"], "harbour3d": ["square.html"], "helmet3d": ["square.html"], "under3d": ["square.html"], "world-finds": ["square.html"], "world-hall": ["square.html"], "hall-floor": ["square.html"], "golden3d": ["square.html"], "world-model": ["square.html"], "world-field": ["square.html"], "world-farm": ["square.html"], "rest3d": ["square.html"], "world-circuit": ["square.html"], "world-beach": ["square.html"], "world-race": ["square.html"], "painted3d": ["square.html"], "village-painted": ["square.html"], "village-houses": ["square.html"], "village-rooms": ["square.html"], "world-woods": ["square.html"], "square3d": ["square.html"], "feelings3d": ["square.html"], "planet3d": ["square.html"], "ground-near": ["square.html"], "water-sun": ["square.html"], "planet-land": ["square.html"], "village-rim": ["square.html"], "world-beyond": ["square.html"], "world-ground": ["square.html"], "mill-sails": ["square.html"], "chapel-bell": ["square.html"], "sprint-dust": ["square.html"], "square-walk": ["square.html"], "square-move": ["square.html"], "blessings3d": ["square.html"], "merchants3d": ["square.html"], "guide3d": ["square.html"], "coach3d": ["square.html"], "lyle3d": ["square.html"], "helper3d": ["square.html"], "race-fly": ["fast-victorious.html"], "stamp-": ["stamp.html"], "mountain-world": ["stamp.html"], "mountain-": ["stamp.html", "square.html"], "place-kit": ["stamp.html"], "house3d": ["house.html", "home.html", "photos.html"], "house-show3d": ["house.html", "photos.html"], "homes3d": ["house.html", "home.html", "photos.html"], "furnish3d": ["house.html", "home.html", "photos.html"], "arrange3d": ["house.html", "home.html", "photos.html"], "ownshade": ["house.html", "home.html", "photos.html"], "walk3d": ["house.html", "home.html", "photos.html"], "together3d": ["house.html", "photos.html"], "photo3d": ["house.html", "home.html", "photos.html"], "photo-in": ["house.html", "photos.html"], "impostor-3d/": ["impostor.html"], "podium3d-impostor": ["impostor.html"], "podium3d-side": ["impostor.html"], "podium3d-scene": ["fast-victorious.html", "stamp.html", "impostor.html"] };
  Object.keys(by).filter(t => !/^vendor\//.test(t)).forEach(t => by[t].filter(x => !x[1]).forEach(([f]) => { const w = Object.keys(where).filter(k => f.startsWith(k))[0]; check(f + " imports " + t + " without a number: its page gives it one", w && where[w].every(p => (maps[p] || []).includes(t)), w ? where[w].join() : "add the page here"); }));
  // every page is walked as a browser does it: its scripts, whatever they load later, each name looked up in the page's own list
  // (26 Dec 2026: Home got the garage without the list, so it fetched the characters and the vehicles twice)
  const say = /(?:^|[;\n])\s*(?:import|export)\s[^;'"]*?from\s*['"](\.[^'"?]+)(\?v=[\d.]+)?['"]|\bimport\(\s*['"](\.[^'"?]+\.js)(\?v=[\d.]+)?['"]\s*(\+)?/g;
  // asked for by nobody there: the garage only takes the cars out of race3d.js, never its flights; the podium opens Impostor's stage for Impostor alone
  const never = { "race-fly.js": ["home.html", "house.html", "photos.html"], "podium3d-impostor.js": ["fast-victorious.html", "stamp.html"], "podium3d-side.js": ["fast-victorious.html", "stamp.html"] };
  let walked = 0; fs.readdirSync(root).filter(f => /\.html$/.test(f)).forEach(page => {
    const html = read(page).replace(/<!--[\s\S]*?-->/g, ""), m = /<script type="importmap">([\s\S]*?)<\/script>/.exec(html), list = m ? JSON.parse(m[1]).imports : {}, at = {}, todo = [], seen = new Set();
    const go = (u, from) => { const [f, v] = u.split("?v="); if (!there(f) || (never[f] || []).includes(page)) return; (at[f] = at[f] || {})[v || "no number"] = from; if (!seen.has(u)){ seen.add(u); todo.push([f, v || ""]); } };
    for (const s of html.matchAll(/<script[^>]* src="([^":]+\.js(?:\?v=[\d.]+)?)"/g)) go(s[1], page);
    while (todo.length){ const [f, v] = todo.pop(); walked++; for (const x of read(f).matchAll(say)){ const t = path.posix.join(path.posix.dirname(f), x[1] || x[3]), n = x[2] || x[4] || (x[5] ? "?v=" + (v || now) : ""), to = list["./" + t]; go(n ? t + n : to ? to.replace("./", "") : t, f); } }
    const two = Object.keys(at).filter(f => Object.keys(at[f]).length > 1), bare = Object.keys(at).filter(f => at[f]["no number"] && !/^vendor\//.test(f));
    check(page + ": no script comes under two addresses", !two.length, two.map(f => f + " " + JSON.stringify(at[f])).join(", ")); check(page + ": every script comes with a number, so an old one never stays", !bare.length, bare.map(f => f + " from " + at[f]["no number"]).join(", ")); });
  check("the walk goes past the pages' own scripts", walked > 300, walked);
  console.log((fail ? "FAIL " : "PASS ") + "check-v23160: " + pass + " checks" + (fail ? ", " + fail + " failed" : "")); process.exit(fail ? 1 : 0);
})();
