// check-v2-way-back (v2.676.0): whoever is sent from a page of their studies into a game finds a way back to that page there (the owner, 28 Dec 2026: "after
// that activity there should be a button to go back to this page rather than me coming from my study ui and getting stuck in a game"; "Do this for any part of
// Review that issues a game"). Fails if:
//   · a script of the reviews and study plans opens a game without the way back (way-back.js): this is the list of ways in, a new one is caught here;
//   · a place has no name or no button text, in English or Korean, or its address isn't a page or a part of one that there is;
//   · a game a person is sent to doesn't show it: on its set-up, among the results' ways on, and in the questions one leaves by;
//   · anywhere on the site a script sends a person to another page and leaves the way back out, or a page has no place and no name for it (v2.682.0);
//   · its memory of where somebody came from stays on the device for the next person.
// Played in tests/way-back.mjs. node tests/check-v2-way-back.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; if (!ok) console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x).slice(0, 400))); };
const back = read("way-back.js"), app = read("app-common.js"), PLACES = new Function("return " + /var PLACES = (\{[^}]+\})/.exec(back)[1])(), NAMES = new Function("return " + /var NAMES = (\{[\s\S]+?\n  \});/.exec(back)[1])();
const GAMES = ["fast-victorious", "stamp", "where", "impostor"], plain = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'])\/\/.*$/gm, "$1");

// ── 1. every way from the studies into a game ──
const ways = [];
["review.js", "review-page.js", "goals.js", "stamp-words.js", "plan-words.js"].forEach(f => plain(read(f)).split("\n").forEach((l, i) => {
  for (const m of l.matchAll(new RegExp("(.{0,40})[\"'](" + GAMES.join("|") + ")\\.html", "g"))){ ways.push(f + ":" + (i + 1)); check(f + " line " + (i + 1) + " sends somebody to " + m[2] + ": with the way back (TPBack.to or TPBack.href)", /TPBack\.(to|href)\($/.test(m[1]), l.trim().slice(0, 160)); }
  if (/TPSeat\.gameUrl|RRG\.gameUrl/.test(l)) check(f + " line " + (i + 1) + ": a game opened by RRG.gameUrl has no way back", false, l.trim().slice(0, 160));
}));
check("the ways in are the four known kinds: learn, practise the words missed in Stamp, find a verse again, open the game", ways.length === 4, ways);
const rev = plain(read("review.html")) + plain(read("home.html"));
check("the page's own markup opens no game past it", !new RegExp("id=\"rs[^>]*href=\"(" + GAMES.join("|") + ")").test(rev));

// ── 2. the places ──
const page = read("review-page.js"), views = /VIEWS = (\[[^\]]+\]|\{[^}]+\})/.exec(page);
Object.keys(PLACES).forEach(id => {
  const [file, part] = PLACES[id].split("#"); check(id + ": its page is there", fs.existsSync(path.join(root, file)));
  if (part && file === "review.html") check(id + ": and that part of it", !!views && views[1].includes(part), views && views[1]);
  const n = NAMES[id]; check(id + ": a name in both languages, and where the Korean button leads", !!n && n.length === 3 && n.every(Boolean) && /로$/.test(n[2]) && !/[가-힣]/.test(n[0]), n);
});
check("every name has its page", Object.keys(NAMES).every(id => PLACES[id])); check("the button says that it leads back", /ko\(\) \? NAMES\[id\]\[2\] \+ " 돌아가기" : "Back to " \+ NAMES\[id\]\[0\]/.test(back));
[["now", "title"], ["plan", "goalH"], ["verses", "vVerses"], ["calendar", "vCal"], ["past", "pastH"]].forEach(([id, k]) => { const a = new RegExp("\\b" + k + ':\\s*\\{ en: "([^"]+)", ko: "([^"]+)"').exec(page); check(id + ": the name the page itself has", !!a && a[1] === NAMES[id][0] && a[2] === NAMES[id][1], [a && a.slice(1), NAMES[id]]); });
[["home", "nav.home"], ["fv", "nav.showdown"], ["stamp", "nav.stamp"], ["where", "nav.where"], ["impostor", "nav.impostor"], ["origin", "nav.origin"], ["house", "house.title"], ["profile", "profile.title"], ["friends", "home.friendsH"], ["settings", "set.title"], ["account", "acct.pageTitle"]].forEach(([id, k]) => { const a = new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"').exec(app); check(id + ": the name the page itself has", !!a && a[1] === NAMES[id][0] && a[2] === NAMES[id][1], [a && a.slice(1), NAMES[id]]); });
{ const a = /title: \{ en: "([^"]+)", ko: "([^"]+)" \}/.exec(read("admin.js")); check("admin: the name the page itself has", !!a && a[1] === NAMES.admin[0] && a[2] === NAMES.admin[1], a && a.slice(1)); }

// ── 3. the games show it ──
["fast-victorious.html", "stamp.html", "where.html"].forEach(f => { const s = read(f); check(f + " has way-back.js, after app-common.js", s.indexOf("way-back.js?v=") > s.indexOf("app-common.js?v=") && s.indexOf("app-common.js?v=") > 0); });
["fast-victorious.html", "stamp.html"].forEach(f => { const s = read(f); check(f + ": painted whenever the stage changes, and told how one leaves", /function sdSyncStageChrome[\s\S]{0,1800}TPBack\.paint\(\)/.test(s) && /TPBack\.page\(\{ room:/.test(s));
  check(f + ": the row of the results and both questions are the ones it looks for", /class="btn-row after-row"/.test(s) && ["leaveGameConfirm", "leaveGameNo", "pgLeaveConfirm", "pgLeaveNo"].every(i => s.includes('id="' + i + '"')) && /class="rd-act"/.test(s)); });
const wh = read("where.js"), wt = read("where-together.js");
check("What's that verse again?: painted with every view, its results have the row", /function draw\([\s\S]{0,1400}TPBack\.paint\(\)/.test(wh) && /data-back-row/.test(wh) && /TPBack\.page\(\{ room:/.test(wt));
check("the question a round's cross asks has it", /TPBack\.ask\(box\)/.test(app)); check("a question over a round stands in front of its clock", +/in-round \.leave-round-ask\{[^}]*z-index:(\d+)/.exec(read("app.css"))[1] > +/\.tt\{[^}]*z-index:(\d+)/.exec(read("timer.css"))[1]);
check("the pages one comes back to have it, and look for the verses", ["home.html", "review.html"].every(f => /way-back\.js\?v=/.test(read(f))) && /TPBack\.show\(/.test(page) && /class="rs-chip'[^\n]*data-k=/.test(page));
check("one look for every pill that leads back", /\.rs-back, \.tp-back\{/.test(read("app.css")) && !/\.rs-back\{/.test(read("review.css")));
// ── 4. nobody else's ──
const keys = [...back.matchAll(/= "(tpBack\w+)"/g)].map(m => m[1]); check("what it keeps in the tab goes at sign-out (leave-seat.js)", keys.length === 2 && keys.every(k => new RegExp('tab: \\[[^\\]]*"' + k + '"').test(read("leave-seat.js"))), keys);
check("only places it knows count", /has\(m\[1\]\)/.test(back));

// ── 5. the whole site (v2.682.0; the owner, 28 Dec 2026: "This kind of practice should be implemented on the whole site. Thinking about the user journey") ──
// A link does it by itself (way-back.js). What is left is a step a script takes: rrgGo(page, true) or TPBack.on(page), not an address set by hand.
const FILE = [...new Set(Object.values(PLACES).map(p => p.split("#")[0]))], all = fs.readdirSync(root).filter(f => /\.(html|js)$/.test(f));
FILE.forEach(f => { const s = read(f), n = (s.match(/way-back\.js\?v=/g) || []).length; check(f + " has way-back.js, once", n === 1, n); });
check("every page a person can stay on has a name here", all.filter(f => /\.html$/.test(f) && /id="sidebar"|id="projSidebar"/.test(read(f)) && !FILE.concat("add.html", "index.html").includes(f)).length === 0, all.filter(f => /\.html$/.test(f) && /id="sidebar"|id="projSidebar"/.test(read(f)) && !FILE.concat("add.html", "index.html").includes(f)));
// sent on by the page itself, nobody pressed anything; or the way in, where there is nothing to go back to
const SENT = { "home.html": /home\.html#|"(friends|profile)\.html(#edit)?"\)/, "add.html": /./, "index.html": /./, "busy.html": /admin\.html#capacity/, "settings.html": /replace\("account\.html#accounts"\)/, "way-back.js": /./, "showdown.html": /./, "origin.html": /\? TPBack\.on\(/, "bell.js": /\? TPBack\.on\(/, "review.js": /"review\.html"/ };
const hop = new RegExp("(?:rrgGo\\(|location(?:\\.href)?\\s*=\\s*|location\\.(?:assign|replace)\\()[^;]{0,60}\"(" + FILE.filter(f => f !== "home.html").map(f => f.replace(".", "\\.")).join("|") + ")[^;]{0,40}", "g"), by = [];
all.forEach(f => plain(read(f)).split("\n").forEach((l, i) => { for (const m of l.matchAll(hop)){ if (/^rrgGo\([^;]*, true\)/.test(m[0]) || (SENT[f] && SENT[f].test(l))) continue; by.push(f + ":" + (i + 1) + " " + m[0]); } }));
check("no script sends somebody to another page without the way back (rrgGo(page, true), or TPBack.on(page))", by.length === 0, by);
check("rrgGo asks for it on a pressed step", /function rrgGo\(url, step\)\{[\s\S]{0,200}if \(step && window\.TPBack\) url = TPBack\.on\(url\)/.test(app));
check("it stands on every page: in a room, in My house, over Origin's text, under a page's name", ["a.home-link", "hsOver", "body > header:not(.topbar)", "unSign", "stageRoot"].every(q => back.includes(q)) && read("origin.html").includes('class="home-link"') && read("house.html").includes('id="hsOver"') && read("universe.html").includes('id="unSign"') && FILE.filter(f => !/origin|house|fast|stamp|where|impostor|home|universe/.test(f)).every(f => /\n<header>/.test(read(f))));
check("Impostor: painted with every stage, and told how one leaves", /setAttribute\("data-beat"[^\n]*\n\s*if \(window\.TPBack\) TPBack\.paint\(\)/.test(read("impostor.html")) && /TPBack\.page\(\{ room:/.test(read("impostor.html")));
console.log(`way-back: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
