// check-v22660 — the winning team in its own colour (the owner, 25 Dec 2026, a thumbs-up on: "in the winning team's
// colour, since it's gold even when Blue wins"). Fails if the line over the results, the strip that flies across, the
// drawn podium or the 3D podium's card names a team in another colour than its own, gives a draw either team's colour,
// or writes on a colour it can't be read on. node tests/check-v22660.js
const fs = require("fs"), path = require("path"), vm = require("vm"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const T = {}; { const m = { exports: {} }; new Function("module", "RRG", "document", read("teams.js"))(m, { t: k => k }, undefined); Object.assign(T, m.exports.TPTeams); }
const fv = read("fast-victorious.html"), comic = read("comic.css"), css = read("teams.css") + read("fv-cine.css") + read("podium3d.css").replace(/, #[0-9A-F]{6}\)/g, ")");
const fn = (s, n) => { const i = s.indexOf("\nfunction " + n + "("); return s.slice(i, s.indexOf("\n}", i) + 2); };
// the line itself, through the page's own function
const line = (a, b, gone) => { const els = {}, $ = id => els[id] || (els[id] = { cls: "winner-banner", hidden: false, textContent: "", innerHTML: "", get className(){ return this.cls; }, set className(v){ this.cls = v; }, classList: { add(){}, remove(){}, toggle(){}, contains: () => false }, querySelector: () => null });
  const e = (id, pct) => ({ playerId: id, name: id, pct, correct: pct, total: 100, durationMs: 1000 }), subs = { a: e("a", a), b: e("b", b) }, r = { teams: true, status: "finished", round: 1, matchRound: 1, matchRounds: 2, players: { a: { name: "a", team: 1, online: true, joinedAt: 1 }, b: { name: "b", team: 2, online: true, joinedAt: 2 }, c: { name: "c", team: 1, online: true, joinedAt: 3 } }, submissions: subs };
  if (gone) delete r.players.b; r.session = T.award({ lastRound: 1, players: {} }, r, Object.values(subs), null);
  const c = { $, document: { querySelector: () => $("t") }, RRG: { t: k => k, ic: () => "", badge: () => "" }, TPTeams: T, mpState: { playerId: "a" }, avatarHTML: () => "", escapeHTML: String, nameHTML: r => String(r.name), botSign: () => "", botWords: String, sdNum: String, sdTitleText: String, titleDef: () => null, targetTimeMs: () => 0, isRealAttempt: () => true, acctAddButtonHTML: () => "", mpFormatDuration: String, mpBankOwnTitle(){}, sdRoomShells(){}, mpSortSubmissions: s => Object.values(s).sort((x, y) => y.pct - x.pct) };
  vm.createContext(c); vm.runInContext(fn(fv, "mpRenderLeaderboard"), c); c.mpRenderLeaderboard(r); return els.winnerBanner.cls; };
check("Blue wins: the line is Blue's", / tm-1$/.test(line(90, 50))); check("Gold wins: Gold's", / tm-2$/.test(line(50, 90)));
check("a draw is neither's", / tm-0$/.test(line(70, 70))); check("nor is a team that was alone at the end", / tm-0$/.test(line(90, 50, true)));
check("the strip is told the team", /FVCine\.winner\(\{[^}]*team: tm\.win/.test(fv) && /o\.team \? "tm-" \+ o\.team : "gold"/.test(read("fv-cine.js")));
check("the 3D card too", /if \(x\.team\) c\.setAttribute\("data-team", x\.team\)/.test(read("podium3d.js")));
// colours: every place, each team, and whether the words can be read
const hex = v => { const m = /var\((--[\w-]+)/.exec(v); if (m) v = (comic.match(new RegExp(m[1] + ":(#[0-9A-Fa-f]{6})")) || [])[1] || ""; if (/^#[0-9a-f]{3}$/i.test(v)) v = "#" + [...v.slice(1)].map(c => c + c).join(""); return v.toUpperCase(); };
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }, ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const own = { 1: hex("var(--comic-blue)"), 2: hex("var(--comic-gold)") };
for (const [what, sel] of [["the line", t => ".winner-banner.tm-" + (t === 3 ? 0 : t) + "{"], ["the drawn podium", t => ".tm-pod.tm-" + (t === 3 ? 9 : t) + " .podium-names{"], ["the 3D card", t => '.p3-card[data-team="' + (t === 3 ? 9 : t) + '"]{']]) for (const t of [1, 2, 3]){
  const i = css.lastIndexOf(sel(t)), rule = i < 0 ? "" : css.slice(i, css.indexOf("}", i)), bg = hex((rule.match(/background:([^;]+)/) || [])[1] || ""), ink = hex((rule.match(/[;{ ]color:([^;]+)/) || [])[1] || "");
  check(what + ", " + (t === 3 ? "a draw" : "team " + t) + ": its colour, readable (" + bg + " " + ink + ")", bg && ink && (t === 3 ? bg !== own[1] && bg !== own[2] : bg === own[t]) && ratio(bg, ink) >= 4.5); }
console.log("check-v22660: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
