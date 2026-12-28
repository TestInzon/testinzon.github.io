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
    if (typeof mpState !== "undefined" && mpState.alone) return "";   // v2.402.0: alone with bots there is nobody to be the host of
    if (player.isHost) return ' <span class="seat-badge is-host">' + t("sd.lv.host") + "</span>";
    if (player.isCoHost) return ' <span class="seat-badge is-cohost">' + t("sd.lv.cohost") + "</span>";
    return "";
  }
  function openSeatsHTML(n, max){
    // v2.652.0: up to ten as ever. In a room for thirty the rest isn't drawn, there is one seat to invite with.
    var out = "", to = n < 10 ? Math.min(10, max) : Math.min(n + 1, max);
    for (var i = n; i < to; i++){
      if (i === n){
        out += '<li class="seat-open seat-invite"><button type="button" class="seat-open-btn" data-lv-invite="1">' +
          '<span class="seat-ghost" aria-hidden="true"></span><span class="seat-open-t">' + t("sd.lv.invite") + "</span></button></li>";
      } else {
        out += '<li class="seat-open" aria-hidden="true"><span class="seat-ghost"></span><span class="seat-open-t">' + t("sd.lv.openSeat") + "</span></li>";
      }
    }
    return out;
  }

  // ── A pop-over opens at the button that was pressed (v2.154.0) ──
  // The owner, 25 Dec 2026, on his phone: "the pop up is a little bit far away
  // from where I initially pressed invite". It hung from the room code card,
  // while the Invite he pressed is an empty seat, two screens up. Now it goes
  // under the button, or over it where there is more room, or beside it for a long list, always between the
  // top pills and the bottom bar; what doesn't fit scrolls inside it.
  // It is placed on the page, not on the glass, so it moves with its button.
  var GAP = 8, EDGE = 12;
  function placeBy(pop, by){
    var home = pop.offsetParent || document.documentElement, h = home.getBoundingClientRect(), b = by.getBoundingClientRect();
    var vv = window.visualViewport, vh = vv ? vv.offsetTop + vv.height : window.innerHeight, vw = document.documentElement.clientWidth;
    var bar = $("pgBar"), menu = document.querySelector("#topbar .tb-menu, #topbar button"), top = EDGE, bottom = vh - EDGE;
    if (menu){ var m = menu.getBoundingClientRect(); if (m.bottom > 0 && m.bottom < vh / 3) top = m.bottom + EDGE; }
    if (bar && !bar.hidden){ var br = bar.getBoundingClientRect(); if (br.top < bottom && br.top > top) bottom = br.top - EDGE; }
    pop.style.maxHeight = "none"; pop.style.left = pop.style.right = pop.style.top = pop.style.bottom = "auto";
    var w = pop.offsetWidth, need = pop.scrollHeight + pop.offsetHeight - pop.clientHeight, below = bottom - b.bottom - GAP, above = b.top - GAP - top;
    var under = below >= need || below >= above, room = Math.max(under ? below : above, Math.min(need, 220, bottom - top)), hgt = Math.min(need, room);
    var y = under ? Math.min(b.bottom + GAP, bottom - hgt) : Math.max(b.top - GAP - hgt, top);
    // v2.308.0: and inside the card its button is on, in line with what the card holds: the bot list hung over the card's edge.
    var card = by.closest ? by.closest(".panel") : null, l = EDGE, r = vw - EDGE;
    if (card){ var c = card.getBoundingClientRect(), cs = getComputedStyle(card), cl = c.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft), cr = c.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight);
      if (cr - cl >= w){ l = Math.max(l, cl); r = Math.min(r, cr); } }
    var x = Math.max(l, Math.min(b.left + b.width / 2 - w / 2, r - w)), beside = false;
    // v2.637.0: a list that would be cut under or over its button opens beside it, from the top pills to the bottom bar (the owner on the
    // Invite window: "can be taller if affordable"). Where nothing fits beside it, on a phone, a very short one lies over its button instead.
    if (hgt < need && bottom - top > room + 48){
      var right = b.right + GAP, left = b.left - GAP - w, fits = right + w <= vw - EDGE ? right : left >= EDGE ? left : null;
      if (fits !== null || room < Math.min(need, 420)){
        room = bottom - top; hgt = Math.min(need, room);
        y = Math.max(top, Math.min((fits === null ? b.top + b.height / 2 - hgt / 2 : b.top), bottom - hgt)); if (fits !== null){ x = fits; beside = true; }
      }
    }
    pop.style.maxHeight = room + "px";
    pop.style.left = (x - h.left - home.clientLeft) + "px"; pop.style.top = (y - h.top - home.clientTop) + "px";
    pop.style.setProperty("--pop-from", (b.left + b.width / 2 - x) + "px " + (beside ? (b.top + b.height / 2 - y) + "px" : under ? "0" : "100%"));
  }

  // ── Invite friends pop-over ──
  function inviteAvailable(){
    var area = $("lobbyInviteArea");
    return !!(area && !area.classList.contains("hidden"));
  }
  var from = "";   // which Invite opened it: the seats are redrawn when somebody joins, so its name is kept, not the button
  function opener(){ return (from && document.querySelector(from)) || $("lvInviteBtn"); }
  function replace(){ if (popOpen() && opener()) placeBy($("lvInvitePop"), opener()); }
  function popSet(open, sel){
    var pop = $("lvInvitePop"), btn = $("lvInviteBtn");
    if (!pop) return;
    var was = opener();
    if (open) from = sel || "#lvInviteBtn";
    pop.hidden = !open;
    if (btn) btn.setAttribute("aria-expanded", open && from === "#lvInviteBtn" ? "true" : "false");
    if (open){
      replace();
      var first = pop.querySelector("input, button:not(.lv3-pop-x), a");
      if (first) try { first.focus({ preventScroll: true }); } catch(e){}
      if (window.ResizeObserver && !pop._watched){
        pop._watched = true;   // the list fills in, a friend comes online, somebody takes a seat
        var ro = new ResizeObserver(function(){ requestAnimationFrame(replace); });
        Array.prototype.forEach.call(pop.children, function(c){ ro.observe(c); });
        if ($("mpPlayerList")) ro.observe($("mpPlayerList"));
      }
    } else if (was && pop.contains(document.activeElement)) try { was.focus({ preventScroll: true }); } catch(e){}
  }
  function popOpen(){ return !!($("lvInvitePop") && !$("lvInvitePop").hidden); }
  if (window.addEventListener) window.addEventListener("resize", replace);

  // The phone's chat button lies on nothing that can be pressed, however far somebody has scrolled: in a lobby it stands in the bar at
  // the bottom, in a round of Impostor in the place that the bell leaves free. (In the other two games' rounds the bar at the top keeps a place.)
  var chatRO = null, chatChip = null;
  function chatPlace(){
    var p = $("impChatPill") || $("sdChatPill"); if (!p) return;
    var acts = document.querySelector("#pgBar .pg-bar-actions"), inBar = document.body.classList.contains("pgbar-on") && acts, home = inBar ? acts : document.body;
    if (p.parentNode !== home){ if (inBar){ var m = $("mpMuteBtn"); acts.insertBefore(p, m && m.parentNode === acts ? m.nextSibling : acts.firstChild); } else home.appendChild(p); }
    var bell = !inBar && !p.hidden && document.body.classList.contains("imp-page") && document.querySelector(".topbar .tb-bell"), r = bell && bell.getBoundingClientRect(), at = !!(r && r.width);
    p.classList.toggle("at-bell", at);
    // the name beside it is drawn anew, or comes in its own letters a moment later: the bell moves, and the button with it
    var chip = at && $("profileChipBtn"); if (chip && chip !== chatChip && window.ResizeObserver){ chatChip = chip; if (chatRO) chatRO.disconnect(); chatRO = new ResizeObserver(chatPlace); chatRO.observe(chip); }
    if (at){ p.style.setProperty("--cb-x", r.left + "px"); p.style.setProperty("--cb-y", r.top + "px"); }
  }
  if (window.MutationObserver && document.addEventListener){
    var watchChat = function(){
      var p = $("impChatPill") || $("sdChatPill"), top = document.querySelector(".topbar"); if (!p || !document.body.classList) return;
      var o = new MutationObserver(chatPlace); o.observe(document.body, { attributes: true, attributeFilter: ["class"] }); o.observe(p, { attributes: true, attributeFilter: ["hidden"] }); if (top) o.observe(top, { childList: true, subtree: true });
      window.addEventListener("resize", chatPlace); chatPlace();
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watchChat); else watchChat();
  }

  // A seat pressed while the seats are drawn again (somebody joins, a friend's
  // state changes) is a new seat by the time the finger lifts, and the browser
  // then reports no click. The press still counts, on the seat that stands there.
  var held = null, SEAT = "#mpPlayerList button, #mpPlayerList [data-player-row], #mpPlayerList [data-imp-player-row]";
  document.addEventListener("pointerdown", function(ev){
    var b = ev.target && ev.target.closest && ev.target.closest(SEAT);
    held = b ? { el: b, x: ev.clientX, y: ev.clientY } : null;
  }, true);
  document.addEventListener("click", function(){ held = null; }, true);
  document.addEventListener("pointerup", function(ev){
    var h = held; if (!h || h.el.isConnected || Math.abs(ev.clientX - h.x) + Math.abs(ev.clientY - h.y) > 24) return;
    setTimeout(function(){
      if (held !== h) return;   // the click came after all
      held = null;
      var at = document.elementFromPoint(h.x, h.y), b = at && at.closest && at.closest(SEAT);
      if (b && b.className === h.el.className) b.click();
    }, 60);
  }, true);

  document.addEventListener("click", function(ev){
    var tgt = ev.target;
    if (!tgt || !tgt.closest) return;
    if (tgt.closest("#mpAddBotBtn")) requestAnimationFrame(function(){ var m = $("botDifficultyRow"); if (m && m.offsetParent) placeBy(m, $("mpAddBotBtn")); });
    if (tgt.closest("#lvInviteBtn")){ popSet(!popOpen() || from !== "#lvInviteBtn", "#lvInviteBtn"); return; }
    if (tgt.closest("#lvInviteClose")){ popSet(false); return; }
    if (tgt.closest("[data-lv-invite]")){
      if (inviteAvailable()) popSet(!popOpen() || from !== "[data-lv-invite]", "[data-lv-invite]");
      else { var copy = $("pgBarCopyBtn"); if (copy) copy.click(); sayCopied(); }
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
    if (popOpen()){ var b = opener(); popSet(false); if (b) b.focus({ preventScroll: true }); }
    var row = $("botDifficultyRow");
    if (row && !row.classList.contains("hidden")){ row.classList.add("hidden"); var a = $("mpAddBotBtn"); if (a) a.focus(); }
  });

  // A guest's Invite copies the invite, and the line that says so is at the top
  // of the lobby: off the screen, it is said where they are.
  function sayCopied(){
    setTimeout(function(){
      var line = $("mpGameStatus"), r = line && line.getBoundingClientRect();
      if (r && line.textContent && r.bottom < 70 && typeof RRG !== "undefined" && RRG.toast) RRG.toast(line.textContent);
    }, 350);
  }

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
  // v2.248.0: a setting shows what the room has, also on the page of the host
  // or co-host who touched it last. That page used to skip a control that still
  // had the focus, so after a co-host's change it went on showing the old one.
  // Only a slider being dragged right now is left alone.
  var heldNow = null;
  document.addEventListener("pointerdown", function(e){ heldNow = e.target; }, true);
  ["pointerup", "pointercancel"].forEach(function(k){ document.addEventListener(k, function(){ heldNow = null; }, true); });
  function isHeld(el){ return !!el && heldNow === el; }
  window.TPLobby = { held: isHeld, setCount: setCount, badgeHTML: badgeHTML, openSeatsHTML: openSeatsHTML, placeBy: placeBy, menuButtonHTML: menuButtonHTML, plainLabel: plainLabel, closeInvite: function(){ popSet(false); } };
})();
