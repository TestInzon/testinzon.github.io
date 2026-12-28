// check-v22480 — two teams under stress (25 Dec 2026, Fast & Victorious).
// Fails if, in a match of two teams:
//  1 a team that leaves or drops turns it back into players ranked one by one
//  2 anybody but the page's own player can read off how one player did
//  3 somebody is moved while the results are up, or a round starts with an
//    empty team although there are two people to share out
//  4 a win counts twice for an account with two devices in the room, a move does something else than its button said, or nobody tells the
//    person who was moved
//  5 a lobby setting on any page goes by the focus and not by the room
//  6 a link or an invite to a room that can't be joined ends without a word
// It runs the pages' own functions. node tests/check-v22480.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// teams.js as a page has it: g holds that page's own names (since v2.331.0 the lobby's part lives there too, for both games)
const load = g => { const m = { exports: {} }, k = ["RRG", "mpState", "mpCanManage", "mpSetGameStatus", "chatPushEventT", "escapeHTML", "document"]; new Function("module", ...k, read("teams.js").replace("if (typeof document !== \"undefined\") wire();", ""))(m, ...k.map(x => g[x])); return m.exports.TPTeams; };
const lang0 = { t: k => k }, T = load({ RRG: { t: (k, v) => lang0.t(k, v) }, escapeHTML: String });
const fv = read("fast-victorious.html"), app = read("app-common.js");
const fn = (src, name) => { const i = src.search(new RegExp("\\n(?:async )?function " + name + "\\(")); if (i < 0) return ""; return src.slice(i, src.indexOf("\n}", i) + 2); };
const e = (id, pct, correct) => ({ playerId: id, name: id.toUpperCase(), pct, correct: correct === undefined ? pct : correct, wrong: 0, misspelt: 0, total: 100, durationMs: 1000 });
// a, b, c in Blue, d and e in Gold
const room = over => { const players = {}; "abcde".split("").forEach((id, i) => players[id] = { name: id.toUpperCase(), joinedAt: i + 1, online: true, team: i < 3 ? 1 : 2 }); return Object.assign({ teams: true, status: "playing", players, round: 1, matchRound: 1, matchRounds: 3, session: null }, over || {}); };
const subs = l => Object.fromEntries(l.map(x => [x.playerId, x]));

// ── 1 · whoever leaves, it stays a team match ──
const ways = {
  "a whole team presses Leave": r => { delete r.players.d; delete r.players.e; },
  "a whole team's lines drop": r => { r.players.d.online = r.players.e.online = false; },
  "only one player is left, after the others finished": r => { "bcde".split("").forEach(id => delete r.players[id]); }
};
const award = r => { const l = Object.values(r.submissions), s = { lastRound: r.round, players: {} }; l.forEach((x, i) => s.players[x.playerId] = { points: 100 - i, wins: i ? 0 : 1, lastPoints: 100 - i, titleKey: "star", fits: "star,seed" }); return T.award(s, r, l, null); };
for (const w in ways){
  const r = room({ submissions: subs([e("a", 100), e("b", 80), e("c", 60)]) }); if (/after/.test(w)) Object.assign(r.submissions, subs([e("d", 0, 0)])); ways[w](r);
  check(w + ": still a team match", T.live(r));
  r.session = award(r); r.status = "finished";
  check(w + ": nobody gets points or a title", Object.values(r.session.players).every(p => !p.points && !p.wins && !p.lastPoints && !p.titleKey));
  check(w + ": and no team wins", T.round(r) === null && T.final(r).together === true && T.final(r).win === 0);
}
{ const r = room(); ["b", "c", "d", "e"].forEach(id => delete r.players[id]); r.submissions = subs([e("a", 90)]); check("alone in a room is alone", !T.live(r)); check("nor without teams", !T.live(room({ teams: undefined }))); }
{ const r = room({ session: { teams: { from: 1, r: { r1: { a: 80, b: 90 }, r2: { a: 85, b: 90 } } } }, round: 2, matchRound: 2, status: "finished" });
  check("the better average wins the match", T.final(r).win === 2);
  delete r.players.a; delete r.players.b; delete r.players.c; check("the winners still win when the others have gone", T.final(r).win === 2);
  const q = room({ session: r.session, round: 2, matchRound: 2, status: "finished" }); delete q.players.d; delete q.players.e; check("a team that has gone isn't crowned over those who stayed", T.final(q).together === true); }

// the page's own lines for it, in both languages
const words = lang => (k, v) => { const m = app.match(new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{ en: "((?:[^"\\\\]|\\\\.)*)", ko: "([^"]*)"')); let s = m ? m[lang === "ko" ? 2 : 1] : "??" + k; Object.keys(v || {}).forEach(x => s = s.split("{" + x + "}").join(v[x])); return s; };
for (const lang of ["en", "ko"]){
  const t = lang0.t = words(lang), els = {}, $ = id => els[id] || (els[id] = { h: "", get textContent(){ return this.h; }, set textContent(v){ this.h = v; }, get innerHTML(){ return this.h; }, set innerHTML(v){ this.h = v; }, hidden: false, classList: { add(){}, remove(){}, toggle(){}, contains: () => false }, querySelector: () => null });
  const c = { $, document: { querySelector: () => $("table") }, RRG: { t, ic: () => "", badge: () => "" }, TPTeams: T, mpState: { playerId: "a" }, avatarHTML: () => "", escapeHTML: x => String(x), nameHTML: r => String(r.name), botSign: () => "", botWords: String, sdNum: String, sdTitleText: String, titleDef: () => null, targetTimeMs: () => 0, isRealAttempt: () => true, acctAddButtonHTML: () => "", mpFormatDuration: String, mpBankOwnTitle(){}, sdRoomShells(){}, mpSortSubmissions: s => Object.values(s).sort((x, y) => y.pct - x.pct) };
  vm.createContext(c); vm.runInContext(fn(fv, "mpRenderLeaderboard") + fn(fv, "sdMatchWinnerLine"), c);
  for (const w in ways){ const r = room({ submissions: subs([e("a", 100), e("b", 80), e("c", 60), e("d", 0, 0)]), status: "finished" }); ways[w](r); r.session = { lastRound: 1, players: {} };
    els.winnerBanner = undefined; $("winnerBanner"); c.mpRenderLeaderboard(r); const said = els.winnerBanner.h + els.leaderboardBody.h + c.sdMatchWinnerLine(r);
    check(lang + ", " + w + ": no player is named or numbered (" + said + ")", said.length > 4 && !/\b[A-E]\b|\d|\?\?/.test(said)); } }
{ const w = fn(fv, "acctMaybeRecordWin");
  // db: what the account holds; every page counts through it
  const page = (r, me, db) => { const node = k => ({ child: x => node(x), transaction: f => { const v = f(db[k] === undefined ? null : db[k]); if (v !== undefined) db[k] = v; const res = { committed: v !== undefined }; return { then(g){ g(res); return { catch(){} }; }, catch(){} }; } }); const c = { TPTeams: T, winTrack: { key: "" }, sdSavedFor: () => "u", mpAllSubmitted: () => true, mpSortSubmissions: s => Object.values(s).sort((x, y) => y.pct - x.pct), mpState: { roomCode: "R", playerId: me, active: true }, RRG: { user: { uid: "u" }, available: true, db: () => ({ ref: () => node("stats") }) } }; vm.createContext(c); vm.runInContext(w, c); c.acctMaybeRecordWin(r); return db; };
  const l = [e("a", 100), e("b", 80), e("c", 60), e("d", 70), e("e", 75)], r = room({ submissions: subs(l) }), run = (q, id) => page(q, id, {}).wins || 0;
  check("everybody in the winning team has won, and nobody else", eq("abcde".split("").map(id => run(r, id)), [1, 1, 1, 0, 0]));
  const db = {}; page(r, "a", db); page(r, "a", db); check("a win is one win, also with the account open on two devices", db.wins === 1);
  page(Object.assign({}, r, { round: 2 }), "a", db); check("and the next round's is the next", db.wins === 2);
  const g = room({ submissions: subs(l.slice(0, 3)) }); ways["a whole team presses Leave"](g); check("no win against a team that has gone", eq("abc".split("").map(id => run(g, id)), [0, 0, 0])); }

// ── 2 · nobody's own number ──
check("no average while people are still in the round", !/teamWait|soFarRound/.test(fv + app) && !/status === "playing" \? TPTeams\.roundOf/.test(fv));
check("the card with only a heading is gone between rounds", /#leaderboardPanel:has\(table\.leaderboard\[hidden\]\):not\(:has\(#winnerBanner\)\)\{ display:none; \}/.test(read("teams.css")));

// ── 3 · an empty team ──
{ const r = room(); delete r.players.d; delete r.players.e;
  r.status = "finished"; check("nobody is moved while the results are up", eq(T.need(r), {}));
  r.players.f = { joinedAt: 9, online: true }; check("a newcomer does get a team then", eq(T.need(r), { f: 2 })); delete r.players.f;
  r.status = "starting"; check("as the round starts the newest goes across", eq(T.need(r), { c: 2 }));
  r.status = "lobby"; check("in the lobby too", eq(T.need(r), { c: 2 })); }
{ const r = room(); r.players.d.online = r.players.e.online = false; r.status = "starting"; check("a team that is only offline people is empty", eq(T.need(r), { c: 2 }));
  r.players.c.team = 2; check("and then it isn't", eq(T.need(r), {}));
  const q = room(); q.players.c.online = false; q.players.d.online = false; q.status = "starting"; check("one missing in each team moves nobody", eq(T.need(q), {}));
  const o = room(); "bcde".split("").forEach(id => o.players[id].online = false); o.status = "starting"; check("one person alone is left where they are", eq(T.need(o), {})); }

// ── 4 · moves ──
{ const run = (team, want) => { let wrote = null; const r = room({ status: "lobby" }); r.players.b.team = team; const P = load({ RRG: { t: k => k }, document: { getElementById: () => ({}) }, mpCanManage: () => true, mpState: { playerId: "a", room: r, roomRef: { update: () => Promise.resolve(), child: p => ({ set: t => { wrote = p.split("/")[1] + t; return Promise.resolve(); } }) } } }); P.move("b", want); return wrote; };
  check("Move to Gold moves to Gold", run(1, 2) === "b2"); check("Move to Gold does nothing when somebody was quicker", run(2, 2) === null); check("Switch team switches", run(2) === "b1"); }
const sw = read("stamp.html");
check("the menu keeps the team it named, in both games", [fv, sw].every(fv => /playerMenu\.moveTo = TPTeams\.of\(room, playerId\) === 1 \? 2 : 1;/.test(fn(fv, "mpOpenPlayerMenu")) && /const moveTo = playerMenu\.moveWant \|\| playerMenu\.moveTo; playerMenu\.moveWant = 0;[^\n]*\s*mpClosePlayerMenu\(\);/.test(fn(fv, "mpMenuDispatch")) && /TPTeams\.move\(playerId, moveTo\)/.test(fn(fv, "mpMenuDispatch"))));
check("whoever was moved is told", /RRG\.toast\(t\("tm\.now"/.test(read("teams.js")) && [fv, sw].every(s => /TPTeams\.paint\(room, canManage\);/.test(s)));

// ── 5 · a setting shows the room ──
["fast-victorious.html", "stamp.html", "impostor.html"].forEach(f => { const s = read(f), bad = [...s.matchAll(/document\.activeElement !== (\w+)[^\n]*(?:\n[^\n]*){0,2}?\b\1\.(?:value|checked) = [^\n]*\broom\b|document\.activeElement !== (\w+)[^\n]*(?:\n[^\n]*){0,2}?\b\2\.(?:value|checked) = (?:String\()?s\./g)].map(m => m[0].slice(0, 60)); check(f + ": no lobby setting waits for the focus to go " + bad, !bad.length); });
{ const l = {}, c = { window: {}, document: { addEventListener: (k, f) => (l[k] = l[k] || []).push(f), getElementById: () => null, querySelector: () => null } }; const s = read("lobby.js"), i = s.indexOf("  var heldNow"); vm.createContext(c); vm.runInContext(s.slice(i, s.indexOf("  window.TPLobby", i)) + "\nwindow.held = isHeld;", c); const a = {}; const go = (k, t) => l[k].forEach(f => f({ target: t }));
  check("only a slider under the finger is left alone", !c.window.held(a) && (go("pointerdown", a), c.window.held(a)) && (go("pointerup"), !c.window.held(a)) && (go("pointerdown", a), go("pointercancel"), !c.window.held(a)));
  check("and both lobbies can ask", /TPLobby = \{ held: isHeld,/.test(s) && /TPLobby\.held\(/.test(fv) && /TPLobby\.held\(/.test(read("stamp.html"))); }
// ── 6 · a room that can't be joined says so where you land ──
[["fast-victorious.html", "sdJoinSettle"], ["stamp.html", "stJoinSettle"]].forEach(([f, name]) => { const s = read(f), body = fn(s, name);
  check(f + ": the reason is shown with the way in", /sdSetChooseStep\("multi"\)/.test(body) && /RRG\.toast\(why\)/.test(body));
  const runs = [fn(s, "mpRestoreSessionRun"), fn(s, "mpGoBackIn")].join("\n"), joins = runs.match(/await mpJoinRoom\(\);/g) || [], told = runs.match(new RegExp("await mpJoinRoom\\(\\);\\s*" + name + "\\(\\);", "g")) || [];
  check(f + ": every way in by itself does (" + told.length + " of " + joins.length + ")", joins.length >= 4 && told.length === joins.length); });
["tm.alone", "tm.together", "tm.now", "tm.oneDraw"].forEach(k => check(k + " in English and Korean", !/\?\?/.test(words("en")(k)) && /[가-힣]/.test(words("ko")(k))));

// ── 7 · the chat, in the order it was said, open at its newest line ──
["fast-victorious.html", "stamp.html"].forEach(f => { const s = read(f), kids = [];
  const box = { scrollTop: 0, scrollHeight: 99, get firstChild(){ return kids[0] || null; }, get lastElementChild(){ return kids[kids.length - 1] || null; }, insertBefore(d, b){ kids.splice(b ? kids.indexOf(b) : kids.length, 0, d); } };
  const c = { $: () => box, mpState: { room: {} }, TPOpen: { heard: m => m }, chat: { seen: {}, countFrom: Infinity }, sfxChat(){}, botWords: String, chatEventLine: m => m.text, Date, requestAnimationFrame: g => g(), sdChatVisible: () => true,
    document: { createElement: () => ({ get previousElementSibling(){ return kids[kids.indexOf(this) - 1] || null; }, get nextSibling(){ return kids[kids.indexOf(this) + 1] || null; } }) } };
  vm.createContext(c); vm.runInContext(fn(s, "chatRender") + fn(s, "chatToEnd"), c);
  ["-c", "-a", "-b", "-d", "-a"].forEach(k => c.chatRender(k, { kind: "event", text: k }));
  check(f + ": a line stands where it was said (" + kids.map(k => k.innerHTML) + ")", kids.map(k => k.innerHTML).join("") === "-a-b-c-d" && box.scrollTop === 99);
  check(f + ": moving the chat keeps it at the newest line", /\n  chatToEnd\(\);/.test(fn(s, "sdApplyStage")) && /if \(id === "chatWrap"\) chatToEnd\(\);/.test(fn(s, "sdRestoreAnchor"))); });
{ const s = read("impostor.html"); check("impostor.html: the same", /\.sort\(function\(a, b\)\{\s*return \(chat\[a\]\.at \|\| 0\) - \(chat\[b\]\.at \|\| 0\);/.test(fn(s, "impChatRender")) && /log\.scrollTop = log\.scrollHeight/.test(s)); }

console.log("check-v22480: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
