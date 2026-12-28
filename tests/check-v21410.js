// check-v21410.js — v2.141.0 · Impostor's front page and lobby are the other two
// games' own: same parts, same ids, same places. node tests/check-v21410.js
// The old ids are listed so that work begun before v2.141.0 can't bring one back.
const fs = require("fs"), path = require("path"), read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const imp = read("impostor.html"), st = read("stamp.html"), fv = read("fast-victorious.html"), app = read("app-common.js"), lcss = read("lobby.css");
const has = (h, id) => h.includes('id="' + id + '"');
["joinFirst", "stageRoot", "stageMain", "lobbyPanel", "mpLobbyTitle", "mpGameStatus", "lvPlayerCount", "botPanel", "mpAddBotBtn", "botDifficultyRow", "mpPlayerList", "botNote", "sessionBoardWrap", "sessionBoard",
 "shareBlock", "roomCodeBig", "shareCaption", "pgBarCopyBtn", "lvInviteBtn", "lvInvitePop", "lvInviteClose", "lobbyInviteArea", "inviteFriendsList", "inviteNoFriends", "inviteSendBtn", "inviteFriendsNote", "mpSentInvites",
 "chatWrap", "pgBar", "pgBarMain", "mpLeaveBtn", "mpMuteBtn", "mpStartBtn", "pgLeaveConfirm", "pgLeaveYes", "pgLeaveNo"].forEach(id =>
  check("one name in all three games: #" + id, has(imp, id) && has(st, id) && has(fv, id)));
const OLD = { impStageRoot: "stageRoot", impStageMain: "stageMain", impLobbyPanel: "lobbyPanel (the round: impRoundPanel)", impPlayerList: "mpPlayerList", impSessionWrap: "sessionBoardWrap", impSessionBoard: "sessionBoard", impChatWrap: "chatWrap",
  impBotPanel: "botPanel", impAddBotBtn: "mpAddBotBtn", impBotDifficultyRow: "botDifficultyRow", impBotNote: "botNote", impStartBtn: "mpStartBtn", impStartNote: "mpGameStatus", impHostSetup: "impSettings", impLeaveBtn: "mpLeaveBtn or impRoundLeaveBtn",
  impCopyInviteBtn: "pgBarCopyBtn", impInviteFriendsBtn: "lvInviteBtn", impInviteFriendsPanel: "lobbyInviteArea", impRoomCodeBig: "roomCodeBig", impGameStatus: "mpGameStatus" };
["impostor.html", "impostor-cine.js", "impostor-cine.css", "app.css", "lobby.css"].forEach(f => { const t = read(f); Object.keys(OLD).forEach(o => check(f + " says " + o + ": it is " + OLD[o] + " now", !new RegExp("\\b" + o + "\\b").test(t))); });
// every id the page's script asks for is on the page
const ids = new Set([...imp.matchAll(/id="([A-Za-z0-9_-]+)"/g)].map(m => m[1])), asked = [...new Set([...imp.matchAll(/\$\("([A-Za-z0-9_-]+)"\)/g)].map(m => m[1]))].filter(i => !ids.has(i) && !/^(topbar|sidebar|achToast)$/.test(i));
check("the script asks only for what is on the page" + (asked.length ? ": " + asked.join(", ") : ""), !asked.length);
check("the code comes before making a room", imp.indexOf('id="impJoinBtn"') < imp.indexOf('id="impCreateBtn"') && imp.indexOf('id="impStatus"') < imp.indexOf('id="impCreateBtn"'));
const lob = imp.slice(imp.indexOf('id="lobbyPanel"'), imp.indexOf('id="impRoundPanel"')), rnd = imp.slice(imp.indexOf('id="impRoundPanel"'), imp.indexOf('id="pgBar"'));
check("the round has a panel of its own", /id="impRoundArea"/.test(rnd) && !/id="impRoundArea"/.test(lob) && /P\.impRoundPanel = "main"/.test(imp));
check("everyone sees what will be played", /id="impCategoryVal"/.test(lob) && /id="impBotsImpToggle"/.test(lob) && /\$\("impBotsImpToggle"\)\.disabled = !manage/.test(imp));
check("leaving asks first, in the lobby and in a round", /\$\("mpLeaveBtn"\)\.addEventListener\("click", function\(\)\{[^}]*pgLeaveConfirm/.test(imp) && /impRoundLeaveAsk/.test(rnd) && (imp.match(/addEventListener\("click", impLeaveRoom\)/g) || []).length === 2);
check("the first line says how many a round needs", /"imp\.lobbyNeed":\s*\{ en: "[^"]*\{min\} players[^"]*", ko: "[^"]*\{min\}명[^"]*"/.test(app) && /"imp\.lobbyNeed", \{[^}]*min: IMP_MIN_PLAYERS \}/.test(imp));
check("the seats and badges are lobby.js's", /TPLobby\.openSeatsHTML/.test(imp) && /TPLobby\.badgeHTML\(p\)/.test(imp) && /TPLobby\.setCount/.test(imp));
check("the chat button steps aside for the leave question", /body:has\(#pgLeaveConfirm:not\(\[hidden\]\)\) \.sd-chat-pill\{ display:none; \}/.test(lcss));
["imp.lv.category", "imp.lobbyNeed", "imp.lobbyReadyHost", "imp.lobbyReady"].forEach(k => check("both languages: " + k, new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{ en: "[^"]+", ko: "[^"]*[가-힣][^"]*"').test(app)));
console.log((fail ? "FAILED" : "OK") + " check-v21410: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
