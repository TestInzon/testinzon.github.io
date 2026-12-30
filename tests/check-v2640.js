// check-v2640 — the rebuilt match lobby (v2.64.0), shared by Fast &
// Victorious and Stamp the Word. The owner, 23 Dec 2026, on the old lobby:
// "terrible use of space. Feel free to redo this entire UI/UX".
// Fails if: the lobby loses its two-column shape or the owner's phone order;
// the room code shows twice again; a script id the lobby used goes
// missing; a lobby string lacks Korean or carries an emoji; open seats,
// badges or the count stop rendering; chat system lines go back to being
// stored already translated, or a reload announces the player again; a
// lobby traveller is judged "inside the panel" by its parent again;
// Stamp's bot ✕ or ⋯ button lose their handlers again.
// node tests/check-v2640.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }

const app = read("app-common.js"), css = read("lobby.css"), appcss = read("app.css"), js = read("lobby.js");
const pages = { "fast-victorious.html": read("fast-victorious.html"), "stamp.html": read("stamp.html") };

// The string table, run for real (en + ko lookups).
const tableSrc = app.slice(app.indexOf("const RRG_STRINGS"), app.indexOf("\n};", app.indexOf("const RRG_STRINGS")) + 3);
const T = vm.runInNewContext(tableSrc + "; RRG_STRINGS");
const HANGUL = /[\uAC00-\uD7A3]/;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/u;

// The ids the lobby's scripts use — every one must still exist exactly once.
const LOBBY_IDS = ["lobbyPanel","mpLobbyTitle","mpGameStatus","shareBlock","roomCodeBig","shareCaption","lobbyInviteArea",
  "inviteFriendsList","inviteNoFriends","inviteSendBtn","inviteFriendsNote","mpSentInvites","roomPassage","lobbyPeekRow",
  "lobbyPeekBtn","lobbyScopeWrap","lobbyScopeBtn","lobbyScopeEditor","lbChapterSel","lbFromSel","lbEndChapterSel","lbToSel",
  "lobbyScopeApply","lobbyScopeCancel","playersAnchor","mpPlayerList","sessionBoardAnchor","sessionBoardWrap","sessionBoard",
  "botPanel","mpAddBotBtn","botDifficultyRow","botNote","chatAnchor","chatWrap","chatMessages","chatInput","chatSendBtn","chatNote",
  "pgBar","pgBarMain","mpLeaveBtn","pgBarCode","pgBarCopyBtn","mpRejoinBtn","mpCancelStartBtn","mpMuteBtn","mpStartBtn",
  "pgLeaveConfirm","pgLeaveYes","pgLeaveNo","lvPlayerCount","lvInviteBtn","lvInvitePop","lvInviteClose"];
const FV_IDS = ["lobbyRoundsRange","lobbyRoundsLabel","lobbyLiveRow","lobbyLiveCounter","hidePctLobbyAnchor"];
const ST_IDS = ["stLobbySettings","stLobbySettingsLine","stLobbyControls","stLobbyHideRange","stLobbyHideLabel","stLobbyLenModes",
  "stLobbyRoundsRange","stLobbyRoundsLabel"];

for (const [p, s] of Object.entries(pages)){
  const ids = LOBBY_IDS.concat(p === "stamp.html" ? ST_IDS : FV_IDS);
  const missing = ids.filter(id => (s.match(new RegExp('id="' + id + '"', "g")) || []).length !== 1);
  check(p + ": every lobby id exists exactly once" + (missing.length ? " (" + missing.join(", ") + ")" : ""), !missing.length);

  const a = s.indexOf('id="lobbyPanel"'), b = s.indexOf("<!-- v2.26.1: the click-a-player menu lives at body level", a);
  const panel = s.slice(a, b);
  check(p + ": the lobby wears the rebuilt layout", /class="panel hidden lv3" id="lobbyPanel"/.test(s));
  // DOM order: main column (title, players, settings), side column (code, chat).
  const order = ['class="lv3-main"', 'class="lv3-title"', 'class="lv3-players"', 'class="lv3-settings"', 'class="lv3-side"', 'id="shareBlock"', 'class="lv3-chat"'].map(k => panel.indexOf(k));
  check(p + ": columns in order — title, players, settings | code, chat", order.every((v, i) => v > 0 && (i === 0 || v > order[i - 1])));
  // The room code shows once: the bar's copy is gone, its span hidden.
  check(p + ": the bar's code is hidden (the code shows once)", /<div class="pg-bar-mid" hidden><span class="pg-bar-code" id="pgBarCode">/.test(s));
  check(p + ": Copy invite lives in the code card", panel.includes('id="pgBarCopyBtn"'));
  check(p + ": the guest's waiting line sits beside Start", /<span class="lv3-wait" data-i18n="sd.lv.waitHost">/.test(s));
  check(p + ": lobby.css and lobby.js load after the shell pills", s.indexOf("lobby.css?v=") > s.indexOf("shell-pills.css?v=") && s.indexOf("lobby.js?v=") > 0);
  // Every key the lobby + bar markup names has English and Korean.
  const bar = s.slice(s.indexOf('<div id="pgBar"'), s.indexOf("</div>\n</div>", s.indexOf('<div id="pgBar"')));
  const keys = [...new Set([...(panel + bar).matchAll(/data-i18n(?:-aria|-ph)?="([^"]+)"/g)].map(m => m[1]))];
  const bad = keys.filter(k => !T[k] || !T[k].en || !HANGUL.test(T[k].ko || ""));
  check(p + ": every lobby string has English and Korean" + (bad.length ? " (" + bad.join(", ") + ")" : ""), !bad.length);
  // Chat: system lines are stored by key; a reload is not a new arrival.
  check(p + ": no system line is stored pre-translated", !/chatPushEvent\(RRG\.t\(/.test(s) && /function chatPushEventT\(key, params\)/.test(s));
  check(p + ": a reload that takes back its own seat does not announce a join",
    /function mpAttachRoom\(ref, code, isHost, name, returning, waits\)/.test(s) && /if \(!returning\) chatPushEventT\(waits \? "late\.joined" : "sd\.joinedRoom"/.test(s) &&
    /mpAttachRoom\(mpState\.db\.ref\("rooms\/" \+ s\.code\), s\.code, room\.hostId === s\.playerId, s\.name \|\| players\[s\.playerId\]\.name \|\| "Player", true\)/.test(s));
  check(p + ": chat lines redraw on a language switch", /div\.__tpEvent\) div\.innerHTML = botWords\(chatEventLine\(div\.__tpEvent\)\)/.test(s));
  // Run the reader-side line builder: a Korean reader sees Korean for a keyed line.
  const fns = s.slice(s.indexOf("function chatEventText(key, params)"), s.indexOf("\n}\n", s.indexOf("function chatEventLine(msg)")) + 3);
  const ctxKo = { RRG: { t: (k, p) => { const e = T[k]; let x = e ? e.ko : k; Object.keys(p || {}).forEach(n => { x = x.split("{" + n + "}").join(String(p[n])); }); return x; }, refText: l => l.replace("Revelation", "계시록") } };
  try { vm.runInNewContext(fns + "; this.line = chatEventLine;", ctxKo); } catch(e){ ctxKo.line = () => null; }
  check(p + ": an English writer's join reads in Korean for a Korean reader", ctxKo.line({ kind: "event", key: "sd.joinedRoom", params: { name: "TesterB" }, text: "TesterB joined the room" }) === "TesterB님이 방에 들어왔어요");
  check(p + ": a passage line's reference follows the reader's language", String(ctxKo.line({ kind: "event", key: "sd.passageChanged", params: { name: "A", label: "Revelation 1:1–3" } }) || "").includes("계시록 1:1–3"));
  check(p + ": an older line without a key still shows its text", ctxKo.line({ kind: "event", text: "old line" }) === "old line");
  // The class of bug behind the move: travellers inside sections, not direct children.
  check(p + ": no code judges a lobby traveller by its direct parent", !/parentNode\.id !== "lobbyPanel"/.test(s) && !/chatEl\.parentNode === \$\("lobbyPanel"\)/.test(s));
  check(p + ": phones keep the lobby chat behind the chat button", /if \(!desktop\) put\("chatWrap", "sheetChat"\);/.test(s) && /sheetStages = d\.stage === "round" \|\| d\.stage === "results" \|\| d\.stage === "pregame"/.test(s));
  check(p + ": open seats ride the player list in the lobby only", /room\.status === "lobby" && window\.TPLobby \? TPLobby\.openSeatsHTML\(players\.length, (?:MP_MAX_PLAYERS|Math\.max\(players\.length, seatsNow\))\)/.test(s));
  check(p + ": seats carry the Host / Co-host badge", /TPLobby\.badgeHTML\(/.test(s));
  check(p + ": an empty session board hides in the lobby", /classList\.toggle\("is-empty", !any(Points)?\)/.test(s));
}
// Stamp's two dead row buttons (since v2.28.0), found by this build's sweep.
const st = pages["stamp.html"];
check("stamp: the bot ✕ carries the attribute its handler reads", /class="bot-remove" data-remove-bot="/.test(st) && !/data-bot-remove/.test(st));
check("stamp: the ⋯ button opens the player menu", /closest\("\.row-menu-btn\[data-menu-for\]"\)/.test(st));

// lobby.js, run for real.
const doc = { els: { lvPlayerCount: { textContent: "" } }, getElementById(id){ return this.els[id] || null; }, addEventListener(){} };
const ctx = { document: doc, window: {}, setTimeout, RRG: { t: k => (T[k] || {}).en || k } };
ctx.window = ctx;
vm.runInNewContext(js, ctx);
const L = ctx.TPLobby;
check("lobby.js loads and exposes TPLobby", !!L);
if (L){
  L.setCount(4, 10);
  check("the count reads 4 / 10", doc.els.lvPlayerCount.textContent === "4 / 10");
  const seats = L.openSeatsHTML(4, 10);
  check("4 players → 6 open seats", (seats.match(/<li class="seat-open/g) || []).length === 6);
  check("the first open seat invites", /^<li class="seat-open seat-invite"><button type="button" class="seat-open-btn" data-lv-invite="1">/.test(seats));
  check("a full room draws no open seats", L.openSeatsHTML(10, 10) === "");
  check("host badge", /seat-badge is-host">Host</.test(L.badgeHTML({ isHost: true })));
  check("co-host badge", /seat-badge is-cohost">Co-host</.test(L.badgeHTML({ isCoHost: true })));
  check("no badge for a player", L.badgeHTML({}) === "");
}
check("lobby.js reads RRG without window (v2.56.5 rule)", !/window\.RRG/.test(js));

// The new labels are plain words (drawn icons ride lobby.css).
const lvKeys = Object.keys(T).filter(k => /^(sd|st)\.lv\./.test(k));
check("there are new lobby labels", lvKeys.length >= 30);
// (✓ and ✗ are the counter's own marks, quoted in its description.)
const plain = x => x.replace(/[✓✗]/g, "");
check("no new lobby label carries an emoji", lvKeys.every(k => !EMOJI.test(plain(T[k].en)) && !EMOJI.test(plain(T[k].ko))));
check("every new lobby label has Korean", lvKeys.every(k => HANGUL.test(T[k].ko)));

// CSS: two columns on desktop, the owner's phone order below the desktop line.
check("desktop: two columns", /#lobbyPanel\.lv3\{\s*display:grid;[^}]*grid-template-columns:minmax\(0,1fr\) minmax\(300px,32%\)/.test(css));
const narrow = css.slice(css.indexOf("@media (max-width:1099px)"));
check("below 1100px: players, settings, code, chat", /grid-template-areas:"title" "players" "settings" "code" "chat"/.test(narrow) && /\.lv3-main, #lobbyPanel\.lv3 \.lv3-side\{ display:contents; \}/.test(narrow));
check("phone: one open seat (the invite)", /li\.seat-open:not\(\.seat-invite\)\{ display:none; \}/.test(css.slice(css.indexOf("@media (max-width:699px)"))));
check("the waiting line shows only when Start, Back and Cancel are all hidden", /\.pg-bar-actions:has\(#mpStartBtn\.hidden\):has\(#mpRejoinBtn\.hidden\):has\(#mpCancelStartBtn\.hidden\) \.lv3-wait\{ display:inline-flex; \}/.test(css));
check("the old three-zone rules are gone from app.css", !/#stageRoot\[data-stage="pregame"\] #shareBlock\{ grid-column:1; grid-row:2; \}/.test(appcss));

console.log("check-v2640: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
