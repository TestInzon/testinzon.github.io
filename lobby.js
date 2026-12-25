/* ═══════════════════════════════════════════════════════════
   lobby.js — v2.62.0 · the rebuilt match lobby, shared by
   Fast & Victorious and Stamp the Word (the owner, 23 Dec 2026:
   "terrible use of space … feel free to redo this entire
   UI/UX"; the shared-multiplayer-code decision of the same day).

   The page's own room render still draws the seats; this file
   adds what both lobbies share:
   - the "3 / 10" count beside Players,
   - the Host / Co-host badges (plain words, no emoji),
   - the open seats, so a room reads as "room for 10" — the
     first one invites (the friend picker for a signed-in
     player, Copy invite for a guest),
   - the Invite friends pop-over and the Add bot menu
     (open, close on Escape or a tap outside).
   ═══════════════════════════════════════════════════════════ */
(function(){
  "use strict";
  function t(key){ return (typeof RRG !== "undefined" && RRG.t) ? RRG.t(key) : key; }
  function $(id){ return document.getElementById(id); }

  function setCount(n, max){
    var el = $("lvPlayerCount");
    if (el) el.textContent = n + " / " + max;
  }
  function badgeHTML(player){
    if (!player) return "";
    if (player.isHost) return ' <span class="seat-badge is-host">' + t("sd.lv.host") + "</span>";
    if (player.isCoHost) return ' <span class="seat-badge is-cohost">' + t("sd.lv.cohost") + "</span>";
    return "";
  }
  function openSeatsHTML(n, max){
    var out = "";
    for (var i = n; i < max; i++){
      if (i === n){
        out += '<li class="seat-open seat-invite"><button type="button" class="seat-open-btn" data-lv-invite="1">' +
          '<span class="seat-ghost" aria-hidden="true"></span><span class="seat-open-t">' + t("sd.lv.invite") + "</span></button></li>";
      } else {
        out += '<li class="seat-open" aria-hidden="true"><span class="seat-ghost"></span><span class="seat-open-t">' + t("sd.lv.openSeat") + "</span></li>";
      }
    }
    return out;
  }

  // ── Invite friends pop-over ──
  function inviteAvailable(){
    var area = $("lobbyInviteArea");
    return !!(area && !area.classList.contains("hidden"));
  }
  function popSet(open){
    var pop = $("lvInvitePop"), btn = $("lvInviteBtn");
    if (!pop) return;
    pop.hidden = !open;
    if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open){
      var first = pop.querySelector("input, button:not(.lv3-pop-x), a");
      if (first) try { first.focus({ preventScroll: true }); } catch(e){}
    }
  }
  function popOpen(){ return !!($("lvInvitePop") && !$("lvInvitePop").hidden); }

  document.addEventListener("click", function(ev){
    var tgt = ev.target;
    if (!tgt || !tgt.closest) return;
    if (tgt.closest("#lvInviteBtn")){ popSet(!popOpen()); return; }
    if (tgt.closest("#lvInviteClose")){ popSet(false); return; }
    if (tgt.closest("[data-lv-invite]")){
      if (inviteAvailable()) popSet(true);
      else { var copy = $("pgBarCopyBtn"); if (copy) copy.click(); }
      return;
    }
    // A difficulty picked closes the bot menu (the page adds the bot).
    if (tgt.closest("#botDifficultyRow [data-bot-difficulty]")){
      var row = $("botDifficultyRow");
      setTimeout(function(){ if (row) row.classList.add("hidden"); }, 0);
    }
  });
  document.addEventListener("pointerdown", function(ev){
    var tgt = ev.target;
    if (!tgt || !tgt.closest) return;
    if (popOpen() && !tgt.closest("#lvInvitePop") && !tgt.closest("#lvInviteBtn") && !tgt.closest("[data-lv-invite]")) popSet(false);
    var row = $("botDifficultyRow");
    if (row && !row.classList.contains("hidden") && !tgt.closest("#botPanel")) row.classList.add("hidden");
  });
  document.addEventListener("keydown", function(ev){
    if (ev.key !== "Escape") return;
    if (popOpen()){ popSet(false); var b = $("lvInviteBtn"); if (b) b.focus(); }
    var row = $("botDifficultyRow");
    if (row && !row.classList.contains("hidden")){ row.classList.add("hidden"); var a = $("mpAddBotBtn"); if (a) a.focus(); }
  });

  // v2.64.4: the player menu's buttons get drawn icons; the label's
  // own leading emoji (shared strings still carry them for other
  // pages) is dropped here.
  var MENU_ICON = { viewProfile: "user", sendFriendRequest: "userplus", makeCoHost: "star", removeCoHost: "star",
    promoteHost: "crown", moveTeam: "repeat", removePlayer: "door", removeBot: "door" };
  function plainLabel(label){
    return String(label == null ? "" : label).replace(/^[^0-9A-Za-z\u00C0-\u024F\u1100-\u11FF\u3130-\u318F\uAC00-\uD7AF]+/, "");
  }
  function menuButtonHTML(action, label){
    var ic = MENU_ICON[action];
    return '<button type="button" data-menu-action="' + action + '"' + (ic ? ' class="lv3-ic lv3-ic-' + ic + '"' : "") + ">" + plainLabel(label) + "</button>";
  }
  window.TPLobby = { setCount: setCount, badgeHTML: badgeHTML, openSeatsHTML: openSeatsHTML, menuButtonHTML: menuButtonHTML, plainLabel: plainLabel, closeInvite: function(){ popSet(false); } };
})();
