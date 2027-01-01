// check-v22280 — what opens, closes or swaps within a page moves there (v2.228.0, the owner,
// 25 Dec 2026: "let's implement this smooth switch where we can and is appropriate", and
// "only consider it for ui that doesn't introduce layers on top").
// Fails if: a page isn't marked for it and isn't on the list of those left out, with the
// reason; a message that comes after the server's answer is put in place bare; glide.js
// touches a layer, takes long, moves with less motion asked for or leaves something behind.
// The movement itself is looked at in a browser by tests/swaps.mjs (run-all.sh runs it).
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
// Which part of a page: its <body>, or panels by id. A new page needs a line here.
const MARKED = { "index.html": 1, "settings.html": 1, "account.html": 1, "friends.html": 1, "add.html": 1, "profile.html": 1, "admin.html": 1, "review.html": 1, "house.html": 1, "photos.html": 1, "universe.html": 1,
  "stamp.html": ["setupPanel", "lobbyPanel"], "fast-victorious.html": ["setupPanel", "lobbyPanel"], "impostor.html": ["lobbyPanel"], "where.html": ["setupPanel", "lobbyPanel"] }   // the games: choosing and waiting, never the round itself;
const LEFT = {
  "square.html": "a place one walks about in: its cards lie over it with their own small movement (visit.css), nothing opens within the page",
  "home.html": "its games open as cards on a layer; nothing opens within the page",
  "origin.html": "the text itself: words hidden and shown many times in a row, and they must answer at once",
  "emailed.html": "nothing to press but its form", "showdown.html": "only sends on to another page", "busy.html": "only sends on to the admin area"
};
const pages = fs.readdirSync(root).filter(f => f.endsWith(".html"));
for (const f of pages){
  const m = MARKED[f], h = read(f) + (f === "where.html" ? read("where.js") + read("where-together.js") : "");   // that page's panels are written by its scripts
  check(f + " is marked, or left out with a reason", !!m !== !!LEFT[f]);
  if (!m) continue;
  check(f + " loads glide.js after app-common.js", h.indexOf('<script src="glide.js?v=') > h.indexOf('<script src="app-common.js?v=') && h.indexOf('<script src="app-common.js?v=') > 0);
  if (m === 1) check(f + ": the whole page is watched", /<body[^>]* data-glide>/.test(h));
  else m.forEach(id => check(f + ": #" + id + " and what stands around it", new RegExp('id="' + id + '" data-glide="body">').test(h)));
}
// Messages that come later: through TPGlide, so the lines below are pushed along gently.
const L = { "friends.html": ["friendsStatus"], "profile.html": ["profileStatus"], "account.html": ["pwPanelStatus"], "index.html": [] };
for (const f in L) for (const id of L[f]) check(f + ": " + id + " never appears bare", !new RegExp('\\$\\("' + id + '"\\)\\.textContent\\s*=(?!=)').test(read(f)) && new RegExp('TPGlide\\.say\\(\\$\\("' + id + '"\\)').test(read(f)));
check("sign-in's and Settings' later messages too", ["googleError", "emailError"].every(x => read("index.html").includes(x)) && (read("index.html").match(/TPGlide\.(say|around)\(/g) || []).length >= 5 && (read("settings.html").match(/TPGlide\.say\(/g) || []).length >= 2 && (read("account.html").match(/TPGlide\.(say|around)\(|show\(function/g) || []).length >= 8);
check("run-all.sh runs the browser check", /node tests\/swaps\.mjs/.test(read("tests/run-all.sh")));
// The movement
const js = read("glide.js"), num = n => +(js.match(new RegExp(n + " = (\\d+)")) || [])[1];
check("quick: 300 ms at most, closing no slower than opening", num("OPEN") <= 300 && num("CLOSE") <= num("OPEN"));
check("nothing on a layer is touched", /n\.over = pos === "fixed" \|\| pos === "absolute"/.test(js) && /n\.shut = n\.over \|\|/.test(js) && /if \(p === "fixed" \|\| p === "absolute" && [^\n]*return; \}   \/\/ on a layer/.test(js));
check("less motion asked for: only the change", /if \(before \|\| !root \|\| still\(\)\) return;/.test(js) && /if \(!root \|\| still\(\) \|\| before \|\| inside\) return change\(\);/.test(js));
check("the change itself never waits", !/preventDefault|stopPropagation|stopImmediatePropagation/.test(js));
check("nothing stays behind", /timer: setTimeout\(stop, ms \+ \d+\)/.test(js) && /document\.body\.style\.minHeight = b\.tall;/.test(js));
check("a page that is still scrolling when the press comes doesn't make the change jump", /b\.rolling \? 1 : \.6/.test(js) && /rolling: performance\.now\(\) - rolled < 250/.test(js) && /addEventListener\("scroll", rolls/.test(js));
console.log("check-v22280: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
