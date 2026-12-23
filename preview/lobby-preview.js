// Preview harness for the rebuilt lobby (branch only, never on Test).
(function(){
  var q = new URLSearchParams(location.search);
  var lang = q.get("lang") === "ko" ? "ko" : "en";
  try { localStorage.setItem("tp_lang", lang); } catch(e){}
  document.documentElement.lang = lang;
  var theme = q.get("theme") === "dark" ? "dark" : "light";
  try { localStorage.setItem("tp_theme", theme); } catch(e){}
  var state = q.get("state") || "host";           // host | guest | empty | full
  var game = document.body.classList.contains("st-page") ? "stamp" : "fv";
  try { renderShell(); } catch(e){}
  if (theme === "dark") document.documentElement.setAttribute("data-theme", "dark"); else document.documentElement.removeAttribute("data-theme");
  var $ = function(id){ return document.getElementById(id); };
  var names = ["TesterB","Joycelyn","Daniel Kim","Bartholomew","김하늘","Priscilla","Tito","Ezekiel","Lydia","Barnabas"];
  var avs = ["koala","dolphin","wombat","turtle","cockatoo","platypus","kookaburra","magpie","kangaroo","wallaby"];
  var n = state === "empty" ? 1 : state === "full" ? 10 : 4;
  var meIdx = state === "guest" ? 1 : 0;
  var players = [];
  for (var i = 0; i < n; i++) players.push({ playerId: "p" + i, name: names[i], avatarId: avs[i], isHost: i === 0, isCoHost: i === 2, online: !(state === "full" && i === 7) });
  var canManage = state !== "guest";
  RRG.applyI18n(document);
  $("mpLobbyTitle").textContent = RRG.t("sd.lv.title");
  $("roomCodeBig").textContent = "PJKBS7";
  var st = $("mpGameStatus");
  st.textContent = n >= 2 ? RRG.t("sd.shareCode") : RRG.t("sd.startNowOrWait");
  st.setAttribute("data-kind", n >= 2 ? "ready" : "waiting");
  $("roomPassage").textContent = RRG.refText("Revelation 1:1–3");
  TPLobby.setCount(n, 10);
  $("mpPlayerList").innerHTML = players.map(function(p){
    var cls = "seat-card" + (p.online === false ? " is-offline" : "") + (i === meIdx ? "" : "") + (players.indexOf(p) === meIdx ? " is-me" : "");
    var pill = p.online === false ? '<span class="seat-pill pill-off">' + RRG.t("sd.lv.offline") + "</span>" : "";
    var rm = canManage && p.name === "Bartholomew" ? ' <button type="button" class="bot-remove" style="padding:2px 10px;">✕</button>' : "";
    var fr = (state === "host" && p.name === "Daniel Kim") ? ' <button type="button" class="small" data-addfriend="DK1234">' + RRG.t("fr.sendRequest") + "</button>" : "";
    return '<li class="' + cls + '" data-player-row="' + p.playerId + '"><span class="player-line">' + avatarHTML(p) +
      '<span class="seat-main"><span class="seat-name"><b>' + p.name + "</b>" + TPLobby.badgeHTML(p) + "</span></span>" + pill + fr + rm + "</span></li>";
  }).join("") + TPLobby.openSeatsHTML(n, 10);
  $("botPanel").classList.toggle("hidden", !canManage);
  $("botNote").textContent = canManage ? (n >= 10 ? RRG.t("sd.roomFullNote", { max: 10 }) : RRG.t("sd.botNote")) : "";
  if ($("lobbyScopeWrap")) $("lobbyScopeWrap").classList.toggle("hidden", !canManage);
  $("lobbyInviteArea").classList.toggle("hidden", state === "guest");
  ["lobbyRoundsRange","lobbyLiveCounter"].forEach(function(id){ if ($(id)) $(id).disabled = !canManage; });
  if ($("lobbyRoundsRange")){ $("lobbyRoundsRange").value = "3"; $("lobbyRoundsLabel").textContent = "3"; }
  $("mpStartBtn").classList.toggle("hidden", !canManage);
  $("mpStartBtn").textContent = RRG.t("sd.lv.start");
  if (state === "full"){
    var wrap = $("sessionBoardWrap"); wrap.classList.remove("is-empty");
    $("sessionBoard").innerHTML = players.slice(0,6).map(function(p, k){ return '<li><span class="player-line">' + avatarHTML(p) + " <b>" + p.name + '</b><span class="session-points">' + RRG.t("sd.sessionPts", { n: 24 - k * 4 }) + "</span></span></li>"; }).join("");
  } else $("sessionBoardWrap").classList.add("is-empty");
  var chat = $("chatMessages");
  var lines = [["ev", RRG.t("sd.joinedRoom", { name: "TesterB" })], ["ev", RRG.t("sd.joinedRoom", { name: "Joycelyn" })],
    ["msg", "Joycelyn", "dolphin", lang === "ko" ? "안녕하세요! 준비됐어요 🙌" : "Hi! Ready when you are 🙌"],
    ["msg", "TesterB", "koala", lang === "ko" ? "한 명만 더 기다려요" : "Waiting for one more"]];
  if (state === "empty") lines = lines.slice(0, 1);
  chat.innerHTML = lines.map(function(l){
    if (l[0] === "ev") return '<div class="chat-event">' + l[1] + "</div>";
    return '<div class="chat-msg">' + avatarHTML({ avatarId: l[2] }) + '<span><span class="chat-name">' + l[1] + ":</span> " + l[3] + "</span></div>";
  }).join("");
  if (window.innerWidth < 1100){
    $("sheetChatSlot").appendChild($("chatWrap"));
    $("sdChatPill").hidden = false; $("sdChatPillCount").hidden = false; $("sdChatPillCount").textContent = "2";
  }
  if (q.get("invite") === "1"){
    $("inviteFriendsList").innerHTML = ["owner-account","Kimberley","Vi"].map(function(nm, k){ return '<label class="invite-row"><input type="checkbox"' + (k === 1 ? " checked" : "") + '> ' + avatarHTML({ avatarId: avs[k + 3] }) + " <b>" + nm + '</b> <span class="note">' + (k === 0 ? RRG.t("sd.lv.offline") : "") + "</span></label>"; }).join("");
    $("lvInvitePop").hidden = false;
  }
  if ($("stLobbySettingsLine")){
    $("stLobbySettingsLine").textContent = RRG.t("st.lobbySettings", { pct: 50, sec: 90, rounds: 3 }) + " · " + RRG.t("st.bankOnShort");
    $("stLobbyControls").classList.toggle("hidden", !canManage);
  }
  if (q.get("bot") === "1") $("botDifficultyRow").classList.remove("hidden");
})();
