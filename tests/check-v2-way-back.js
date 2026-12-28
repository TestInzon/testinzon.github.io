// check-v2-way-back (v2.676.0): whoever is sent from a page of their studies into a game finds a way back to that page there (the owner, 28 Dec 2026: "after
// that activity there should be a button to go back to this page rather than me coming from my study ui and getting stuck in a game"; "Do this for any part of
// Review that issues a game"). Fails if:
//   · a script of the reviews and study plans opens a game without the way back (way-back.js): this is the list of ways in, a new one is caught here;
//   · a place has no name or no button text, in English or Korean, or its address isn't a page or a part of one that there is;
//   · a game a person is sent to doesn't show it: on its set-up, among the results' ways on, and in the questions one leaves by;
//   · its memory of where somebody came from stays on the device for the next person.
// Played in tests/way-back.mjs. node tests/check-v2-way-back.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; if (!ok) console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x).slice(0, 400))); };
const back = read("way-back.js"), app = read("app-common.js"), PLACES = new Function("return " + /var PLACES = (\{[^}]+\})/.exec(back)[1])();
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
  ["back." + id, "back.to." + id].forEach(k => { const m = new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)" \\}').exec(app); check(k + " in both languages", !!m && !/[가-힣]/.test(m[1]) && /[가-힣]/.test(m[2])); if (m && k.includes(".to.")) check(k + " says that it leads back", /^Back to /.test(m[1]) && /로 돌아가기$/.test(m[2]), m.slice(1)); });
});
[["now", "title"], ["plan", "goalH"], ["verses", "vVerses"], ["calendar", "vCal"], ["past", "pastH"]].forEach(([id, k]) => { const a = new RegExp("\\b" + k + ':\\s*\\{ en: "([^"]+)", ko: "([^"]+)"').exec(page), b = new RegExp('"back\\.' + id + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"').exec(app); check(id + ": the name the page itself has", !!a && !!b && a[1] === b[1] && a[2] === b[2], [a && a.slice(1), b && b.slice(1)]); });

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
console.log(`way-back: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
