/* status.js — v2.204.0 · the player's online status, shared by the hub
   (app-common.js) and Origin (origin.html, which loads no app-common).
   ─────────────────────────────────────────────────────────────────
   The owner, 23 Dec 2026: "allow users to change their Online status…
   Away in orange, Grey as if Offline, Red as if Busy… even if they
   are Green as in Available, and they selected Offline, they will
   actually never show up as Online or Orange or Red". Then: "when
   Busy, when popups are quiet they are still visible in home page
   and as a toast as usual".

   The four choices: available (green), away (orange), busy (red),
   offline ("Appear offline", grey). The choice lives with the
   account at users/<uid>/prefs/onlineStatus (owner-read, so it
   follows the player to every device), and is mirrored publicly at
   presence/<uid>/status for friends' clients. Appear offline also
   sets prefs/showStatus + profile/showStatus to false (the v2.21.1
   hide switch it replaces), so older clients that only know that
   switch hide the player too.

   APPEAR OFFLINE NEVER LEAKS. A page whose player chose it writes NO
   connection entry at all (presence/<uid>/conns stays empty from this
   client), and every reader goes through TPStatus.read, where any of
   status === "offline", showStatus === false or no live/parked
   connection means grey — before any colour is considered.

   AUTOMATIC AWAY (Available only; a status picked by hand never
   changes by itself). A page counts as idle after IDLE_MS without
   input. Two records carry it:
   · presence/<uid>/idle/<connId> = { at, ago } while a CONNECTED tab
     is idle (a lobby or match tab never lets its connection go).
     Removed on input; its onDisconnect removes it too.
   · presence/<uid>/parked/<connId> = { at, ago } written just BEFORE
     conn.js lets an idle or hidden tab's connection go (its saving
     rule for the free plan's 100 connections). The tab is still open
     but holds no connection, so without this record the player would
     drop straight to grey. Removed when the tab reconnects.
   at = server time of the write, ago = ms since the last input then,
   so the last input happened at (at - ago) in server time.
   The reader: any live, non-idle connection → green; live but all
   idle → orange; no live connection but a parked record younger than
   PARK_CAP_MS → green if the last input was under IDLE_MS ago, else
   orange; nothing → grey. A parked tab that is then closed cannot
   write anything (it holds no connection), so its record simply ages
   out after PARK_CAP_MS.

   WHAT AN AVAILABLE PLAYER IS DOING (v2.204.0, the owner, 25 Dec 2026:
   "for those who are Available, let it dynamically change to Studying in
   Origin or Being Fast & Victorious or Stamping the Word…"). It rides on the
   connection entry itself: presence/<uid>/conns/<connId> = { t, a }, a =
   one of DOINGS. So it goes the moment the page goes, costs no write of its
   own when a page opens, and an older page simply reads "Available".
   · It counts while the page of that game (or Origin) is open in front:
     choosing, lobby, round, results alike. A page hidden for HID_MS stops
     counting, unless the player sits in a room there.
   · Written only while the choice is Available. Away, Busy and Appear offline
     write none, and doing() answers only where read() says "available", so
     an automatic Away hides it too.
   · Several pages at once: a game comes before Origin (DOINGS' order).
   · Impostor's word is the same for everybody in the room.

   THE LINE AND ITS MENU (same day: "four big selectors just doesn't sit
   right"). pickerHTML draws one small line: the light, the words, an arrow.
   A tap opens the four choices beside it. The menu is one element at the end
   of <body>, placed by hand, so no panel can cut it off and it is the same on
   every page, Origin included. A page says what a choice does with onPick.

   GHOST ADMIN (the owner, 30 Dec 2026: "For admins, allow to hide from everyone",
   "But can still see them", "alternate inside Appear offline"). Appear offline has
   a second way for admins (desk.js, admins/<uid>). To everybody else it is Appear
   offline and nothing more: the same records, the same words. What it adds:
   · In the world nobody sees them, and they see whoever is seen by everybody
     (square-see.js, square-net.js).
   · Nothing they do reaches anybody by accident: guard() below stands in front of
     every write and lets nothing through to the places other people read. It is
     asked before anything is sent; who has to know asks TPStatus.ghost().
   · It lives at users/<uid>/prefs/onlineStatus = "ghost", which only they can read,
     so it is known at the very moment the status is. prefs/unseen says it once more
     for a page that wakes up and must ask before it speaks (sure()).
     It was prefs/ghost until v2.1144.0, the very name under which ghost.js keeps whether one
     races one's best self. A race page kept a copy of this "true" on the device and wrote
     it back after Ghost Admin was over: the account said "unseen" for good, and in
     13 Universe that admin and their friends never saw each other, without a word (the
     owner, 2 Jan 2027). One name, one meaning: tests/check-v2-pref-names.js.
   · Whoever isn't an admin and writes that word into their own account appears
     offline, no more. */
(function(){
  "use strict";
  var STATUSES = ["available", "away", "busy", "offline"];
  var GHOST = "ghost";   /* Appear offline, the admins' way. Never in STATUSES: nobody else ever hears the word */
  var IDLE_MS = 10 * 60 * 1000;
  /* v2.82.0 (stale connections): a page that loaded this file writes
     its connection as { t: <server time> } and re-writes it every
     BEAT_MS while connected. A { t } entry with no check-in for
     BEAT_STALE_MS is a leftover (its page went without removing it,
     e.g. a tab whose sign-in ended elsewhere, so the database refused
     its "remove me on disconnect"), and readers ignore it. A plain
     number is a page from before this (the Live site, an old tab):
     it never checks in, so it keeps OLD_CONN_MS of grace, long enough
     that an open old-code tab is not shown offline. Nothing is
     deleted here; readers only look past leftovers. */
  var BEAT_MS = 5 * 60 * 1000, BEAT_STALE_MS = 15 * 60 * 1000, OLD_CONN_MS = 24 * 60 * 60 * 1000;
  function connLive(v, now){
    if (now === null) return true;
    if (v && typeof v === "object" && typeof v.t === "number") return now - v.t <= BEAT_STALE_MS && now - v.t >= -60000;
    if (typeof v === "number") return now - v <= OLD_CONN_MS && now - v >= -60000;
    return false;
  }
  var PARK_CAP_MS = 60 * 60 * 1000;
  /* What can be shown, the first one winning when several pages are open. */
  var DOINGS = ["impostor", "showdown", "stamp", "where", "origin", "world"];
  var DOING_PAGES = { "impostor": "impostor", "fast-victorious": "showdown", "stamp": "stamp", "where": "where", "origin": "origin", "square": "world" };
  var HID_MS = 60 * 1000;
  var CACHE_PREFIX = "tp_online_status_";
  var STR = {
    "status.available":     { en: "Available", ko: "대화 가능" },
    "status.away":          { en: "Away", ko: "자리 비움" },
    "status.busy":          { en: "Busy", ko: "바쁨" },
    "status.offline":       { en: "Appear offline", ko: "오프라인으로 표시" },
    "status.seen.offline":  { en: "Offline", ko: "오프라인" },
    "status.doing.origin":   { en: "Studying in Origin", ko: "Origin에서 공부하는 중" },
    "status.doing.where":    { en: "Finding that verse again", ko: "그 구절을 찾는 중" },
    "status.doing.showdown": { en: "Being Fast & Victorious", ko: "빠르게 승리하는 중" },
    "status.doing.stamp":    { en: "Stamping the Word", ko: "말씀에 도장 찍는 중" },
    "status.doing.impostor": { en: "Not being an Impostor", ko: "절대 임포스터 아님" },
    "status.doing.world":    { en: "Out in 13 Universe", ko: "13 유니버스에 있는 중" },
    "status.sub.available": { en: "Friends also see what you're doing. Away by itself after 10 quiet minutes.", ko: "대화 가능과 지금 하는 것이 친구에게 보여요. 10분 동안 활동이 없으면 자리 비움으로 바뀌어요." },
    "status.sub.away":      { en: "Until you change it.", ko: "바꿀 때까지 그대로예요." },
    "status.sub.busy":      { en: "Pop-ups stay quiet. Invites and requests still show on Home.", ko: "팝업은 조용해지고, 초대와 요청은 홈에 계속 보여요." },
    "status.sub.offline":   { en: "Friends always see you as offline, whatever you're doing.", ko: "무엇을 하든 친구에게 항상 오프라인으로 보여요." },
    "status.plain":         { en: "Offline", ko: "오프라인" },
    "status.ghost":         { en: "Ghost Admin", ko: "유령 관리자" },
    "status.ways":          { en: "How you appear offline", ko: "오프라인으로 표시하는 방법" },
    "ghost.keep":           { en: "Stay unseen", ko: "계속 숨어 있기" },
    "ghost.ok":             { en: "OK", ko: "확인" },
    "ghost.here":           { en: "Stay in it", ko: "로비에 있기" },
    "ghost.stopT":          { en: "Nobody sees you now", ko: "지금은 아무도 나를 볼 수 없어요" },
    "ghost.stopP":          { en: "Others would notice this, so Ghost Admin holds it back. Turn it off and try again.", ko: "다른 사람이 알아차릴 수 있어서 유령 관리자가 막았어요. 끄고 다시 해 보세요." },
    "ghost.stopGo":         { en: "Turn it off", ko: "유령 관리자 끄기" },
    "ghost.roomT":          { en: "Go in and be seen?", ko: "들어가면 내 모습이 보여요" },
    "ghost.roomP":          { en: "Everyone in there will see you, so Ghost Admin ends. You can choose it again under Appear offline.", ko: "안에 있는 모두에게 내가 보이기 때문에 유령 관리자가 꺼져요. ‘오프라인으로 표시’에서 다시 고를 수 있어요." },
    "ghost.roomGo":         { en: "Go in", ko: "들어가기" },
    "ghost.insideT":        { en: "Leave this room first", ko: "먼저 이 방에서 나가 주세요" },
    "ghost.insideP":        { en: "The people here see you. Choose Ghost Admin once you're out.", ko: "여기 있는 사람들에게는 내가 보여요. 나간 다음 유령 관리자를 골라 주세요." },
    "ghost.leftT":          { en: "Leave your lobby?", ko: "로비에서 나갈까요?" },
    "ghost.leftP":          { en: "You're still in room {code}, and its players see you.", ko: "아직 {code} 방에 있어서 그곳 사람들에게 내가 보여요." },
    "ghost.leftGo":         { en: "Leave and go unseen", ko: "나가고 숨기" },
    /* what tap and hold says (hint.js): on 13 Pages, and in the village */
    "status.on.site":       { en: "13 Pages", ko: "13 Pages" },
    "status.on.world":      { en: "13 Universe", ko: "13 유니버스" },
    "status.tip.offline":   { en: "Friends see you as offline, whatever you're doing.", ko: "무엇을 하든 친구에게 오프라인으로 보여요." },
    "status.tip.offlineW":  { en: "People there still see you. “Who sees me” in the Settings there can hide you.", ko: "거기 있는 사람들에게는 그대로 보여요. 거기 설정의 ‘누가 나를 보나요’에서 숨을 수 있어요." },
    "status.tip.ghost":     { en: "You look offline to everyone, friends too.", ko: "친구를 포함한 모두에게 오프라인으로 보여요." },
    "status.tip.ghostW":    { en: "You see the others. Nobody sees you, and nobody can find you on the map.", ko: "나는 다른 사람들을 볼 수 있어요. 아무도 나를 볼 수 없고, 지도에서도 찾을 수 없어요." },
    "status.group":         { en: "Online status", ko: "온라인 상태" },
    "status.section":       { en: "Status", ko: "상태" },
    "status.saved":         { en: "Saved. Friends now see you as {status}.", ko: "저장했어요. 이제 친구에게 {status}(으)로 보여요." },
    "status.savedOffline":  { en: "Saved. Friends now always see you as offline.", ko: "저장했어요. 이제 친구에게 항상 오프라인으로 보여요." },
    /* v2.81.0: Origin's friends-online count (Origin loads no app-common). */
    "fo.title":             { en: "Friends online", ko: "온라인 친구" },
    "fo.all":               { en: "All friends", ko: "모든 친구" },
    "fo.btnLabel":          { en: "Friends online: {n}", ko: "온라인 친구: {n}명" }
  };
  function lang(l){ return l === "ko" ? "ko" : "en"; }
  function t(key, l, params){
    var e = STR[key]; if (!e) return key;
    var s = lang(l) === "ko" && e.ko ? e.ko : e.en;
    if (params) Object.keys(params).forEach(function(k){ s = s.split("{" + k + "}").join(params[k]); });
    return s;
  }
  function valid(s){ return STATUSES.indexOf(s) >= 0; }
  /* The chosen status from the two account prefs. A missing
     onlineStatus with the old hide switch off is Appear offline (the
     fold); either one saying hidden wins, so a stale or older-client
     write can only ever make the player MORE private. */
  function effective(onlinePref, showPref){
    if (onlinePref === GHOST) return GHOST;
    if (onlinePref === "offline" || showPref === false) return "offline";
    return valid(onlinePref) ? onlinePref : "available";
  }
  function esc(s){ return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function keys(o){ return (o && typeof o === "object") ? Object.keys(o) : []; }
  /* THE READER RULE. raw = the presence/<uid> record; now = server
     time (null while unknown); showStatus = the profile's public
     mirror. legacyOnline = the hub's pre-v2.24.1 legacy reading of
     a record with no pv marker (passed in, so that rule stays in one
     place). Returns one of the four statuses. */
  function read(raw, now, showStatus, legacyOnline){
    if (showStatus === false) return "offline";
    if (!raw || typeof raw !== "object") return "offline";
    if (raw.status === "offline") return "offline";
    var allConns = raw.conns || {}, idle = raw.idle || {}, parked = raw.parked || {};
    var conns = keys(allConns).filter(function(k){ return connLive(allConns[k], now); });
    var mode = null; /* "active" | "idle" */
    if (conns.length){
      mode = conns.some(function(k){ return !idle[k]; }) ? "active" : "idle";
    } else {
      var best = null;
      keys(parked).forEach(function(k){
        var p = parked[k]; if (!p || typeof p.at !== "number") return;
        if (now !== null && (now - p.at > PARK_CAP_MS || now - p.at < -60000)) return;
        var la = p.at - (typeof p.ago === "number" ? p.ago : IDLE_MS);
        if (best === null || la > best) best = la;
      });
      if (best !== null) mode = (now !== null && now - best < IDLE_MS) ? "active" : "idle";
      /* The legacy reading only ever speaks for a pre-conns record (no
         pv marker); a conns-era record with no live conn is offline. */
      else if (legacyOnline && raw.pv !== 2) mode = "active";
    }
    if (mode === null) return "offline";
    if (raw.status === "busy") return "busy";
    if (raw.status === "away") return "away";
    return mode === "active" ? "available" : "away";
  }
  /* When will read() give a different answer with no new data?
     (A parked record crossing the 10-minute or the cap mark.) The
     hub re-reads its friends on a timer and redraws only on change,
     so this is informational; kept for tests. */
  /* What a friend is doing, or null. Only ever beside "available". */
  function doing(raw, now, showStatus, legacyOnline){
    if (read(raw, now, showStatus, legacyOnline) !== "available") return null;
    var conns = raw.conns || {}, idle = raw.idle || {}, seen = {};
    keys(conns).forEach(function(k){
      if (idle[k] || !connLive(conns[k], now) || !conns[k]) return;
      if (DOINGS.indexOf(conns[k].a) >= 0) seen[conns[k].a] = 1;
    });
    for (var i = 0; i < DOINGS.length; i++) if (seen[DOINGS[i]]) return DOINGS[i];
    return null;
  }
  function dotClass(st){ return st === GHOST ? " st-ghost" : st === "available" ? " on" : (valid(st) ? " st-" + st : ""); }
  /* v2.174.0 (the owner: the light "fades into that color"). Pages draw their
     bars and lists again whole, often right after a change, and a new dot has no
     old colour to fade from. So what each dot showed last is kept here, by name:
     "me", or the friend's uid. look() is for a dot being written as HTML, paintDot
     for one that stands there already. */
  var TURN_MS = 600, dots = {};
  function dotLook(st, key, from){
    var d = key && (dots[key] || (dots[key] = { st: st })), now = Date.now(), cls = dotClass(st);
    if (!d) return { cls: cls, style: "" };
    if (d.st !== st){ d.was = from || (valid(d.st) ? "var(--st-" + d.st + ")" : d.st === GHOST ? "var(--st-offline)" : ""); d.at = now; d.st = st; }
    var gone = d.was ? now - d.at : TURN_MS;
    return gone < TURN_MS ? { cls: cls + " turn", style: "--was:" + d.was + ";animation-delay:-" + gone + "ms" } : { cls: cls, style: "" };
  }
  function paintDot(dot, st, key){
    if (!dot) return;
    if (dots[key] && dots[key].st === st && dot.classList.contains(dotClass(st).trim())) return;   /* a fade on its way isn't started over */
    var from = "", look;
    try { if (/\bpdot\b/.test(dot.className)) from = getComputedStyle(dot).backgroundColor; } catch(e){}
    look = dotLook(st, key, from);
    dot.className = "pdot"; dot.setAttribute("style", look.style);
    void dot.offsetWidth;
    dot.className = "pdot" + look.cls;
  }
  function seenLabel(st, l, d){
    if (st === GHOST) return t("status.ghost", l);
    if (st === "available" && DOINGS.indexOf(d) >= 0) return t("status.doing." + d, l);
    return st === "offline" ? t("status.seen.offline", l) : t("status." + st, l);
  }
  /* ── The status line and its menu ──
     pickerHTML(cur, { lang, at, disabled }): at names the place ("panel",
     "settings", "account", "profile"), so a line that is drawn again while its
     menu is open is found again. */
  function lineWords(cur, l){ return seenLabel(cur, l, cur === "available" ? selfDoing() : null); }
  function lineText(cur, l){ return cur === "offline" ? t("status.offline", l) : lineWords(cur, l); }
  function lineLabel(cur, l){
    var own = t("status." + (cur === GHOST ? "offline" : cur), l), words = lineText(cur, l);
    return t("status.group", l) + ": " + own + (words !== own ? ", " + words : "");
  }
  function pickerHTML(cur, opts){
    opts = opts || {}; var l = lang(opts.lang);
    if (!valid(cur) && cur !== GHOST) cur = "available";
    return '<button type="button" class="status-line" data-status-open="' + esc(opts.at || "line") + '" data-status-cur="' + cur + '" data-lang="' + l + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(lineLabel(cur, l)) + '"' + (opts.disabled ? " disabled" : "") + ">" +
      '<span class="sp-dot st-' + cur + '" aria-hidden="true"></span><span class="sl-text">' + esc(lineText(cur, l)) + '</span><span class="sl-chev" aria-hidden="true"></span></button>';
  }
  /* tap and hold, or the mouse at rest: what it does (hint.js, fetched with the menu) */
  function tip(n){ return ' data-hint="status.tip.' + n + '"'; }
  function menuHTML(cur, l){
    return STATUSES.map(function(s){
      var on = s === cur || s === "offline" && cur === GHOST;
      return '<button type="button" class="sp-opt' + (on ? " sel" : "") + '" role="menuitemradio" tabindex="-1" aria-checked="' + (on ? "true" : "false") + '" data-status-pick="' + s + '"' + (s === "offline" ? tip("offline") : "") + ">" +
        '<span class="sp-dot st-' + s + '" aria-hidden="true"></span>' +
        '<span class="sp-text"><b>' + esc(t("status." + s, l)) + '</b><span class="sp-sub">' + esc(t("status.sub." + s, l)) + "</span></span>" +
        '<span class="sp-check" aria-hidden="true"></span></button>';
    }).join("") + (admin() ? waysHTML(cur, l) : "");
  }
  /* an admin's two ways of appearing offline, inside that row */
  function waysHTML(cur, l){
    return '<div class="sp-ways' + (cur === GHOST || cur === "offline" ? " sel" : "") + '" role="group" aria-label="' + esc(t("status.ways", l)) + '">' + ["offline", GHOST].map(function(s){
      return '<button type="button" class="sp-way' + (s === cur ? " on" : "") + '" role="menuitemradio" tabindex="-1" aria-checked="' + (s === cur ? "true" : "false") + '" data-status-pick="' + s + '"' + tip(s) + '><span class="sp-dot st-' + s + '" aria-hidden="true"></span>' + esc(t(s === GHOST ? "status.ghost" : "status.plain", l)) + "</button>";
    }).join("") + "</div>";
  }
  /* Every line on the page shows cur (nothing given: each keeps its own choice
     and only the words are looked at again). Written only where it differs. */
  function syncPickers(cur, root){
    try {
      (root || document).querySelectorAll(".status-line").forEach(function(b){
        var c = valid(cur) || cur === GHOST ? cur : b.getAttribute("data-status-cur"), l = b.getAttribute("data-lang");
        var words = lineText(c, l), text = b.querySelector(".sl-text"), dot = b.querySelector(".sp-dot");
        if (b.getAttribute("data-status-cur") !== c){ b.setAttribute("data-status-cur", c); if (dot) dot.className = "sp-dot st-" + c; }
        if (text && text.textContent !== words) text.textContent = words;
        b.setAttribute("aria-label", lineLabel(c, l));
      });
      if (menu && !menu.hidden && (valid(cur) || cur === GHOST)) marks(cur);
    } catch(e){}
  }
  function marks(cur){
    var out = cur === GHOST ? "offline" : cur;
    menu.querySelectorAll("[data-status-pick]").forEach(function(b){
      var way = b.classList.contains("sp-way"), on = b.getAttribute("data-status-pick") === (way ? cur : out);
      b.classList.toggle(way ? "on" : "sel", on); b.setAttribute("aria-checked", on ? "true" : "false");
    });
    var two = menu.querySelector(".sp-ways"); if (two) two.classList.toggle("sel", out === "offline");
  }
  /* the words of the holds. A page without hint.js fetches it with its first menu */
  var tips = null, VER = (/[?&]v=[\d.]+/.exec((document.currentScript || {}).src || "") || [""])[0];
  function tipsOn(){
    if (tips) return; tips = {};
    var words = function(){ ["offline", GHOST].forEach(function(s){ TPHint.words("status.tip." + s, function(){
      if (!menuOpen()) return "";
      var l = lang(menu.getAttribute("lang")); return [[t("status.on.site", l), t("status.tip." + s, l)], [t("status.on.world", l), t("status.tip." + s + "W", l)]];
    }); }); };
    if (window.TPHint) return words();
    var e = document.createElement("script"); e.src = "hint.js" + VER; e.onload = words; e.onerror = function(){ tips = null; }; document.head.appendChild(e);
  }
  var menu = null, menuAt = null, menuBy = null, pickers = [], closeTimer = null;
  function shown(e){ return !!(e && e.isConnected && e.getClientRects().length); }
  function opener(){
    if (shown(menuBy)) return menuBy;
    menuBy = null;
    document.querySelectorAll('.status-line[data-status-open="' + menuAt + '"]').forEach(function(b){ if (!menuBy && shown(b)) menuBy = b; });
    if (menuBy) menuBy.setAttribute("aria-expanded", "true");
    return menuBy;
  }
  function menuOpen(){ return !!(menu && !menu.hidden && menuAt); }
  /* Beside its line, under it or over it, wherever it fits; always whole on the
     screen. A short screen gets the names without the small print. */
  function place(){
    var b = opener(); if (!b){ closeMenu(false); return; }
    var r = b.getBoundingClientRect(), vv = window.visualViewport, GAP = 6, EDGE = 12;
    var top = (vv ? vv.offsetTop : 0) + EDGE, bottom = (vv ? vv.offsetTop + vv.height : window.innerHeight) - EDGE, vw = document.documentElement.clientWidth;
    if (r.bottom < top || r.top > bottom){ closeMenu(false); return; }
    menu.style.maxHeight = "none"; menu.classList.remove("tight");
    var below = bottom - r.bottom - GAP, above = r.top - GAP - top;
    /* Too little room on either side: the names alone, so all four are seen. */
    if (menu.offsetHeight > Math.max(below, above)) menu.classList.add("tight");
    var need = menu.offsetHeight, w = menu.offsetWidth, under = below >= need || (above < need && below >= above);
    var room = under ? below : above, h = Math.min(need, room >= Math.min(need, 120) ? room : bottom - top);
    var y = under ? Math.min(r.bottom + GAP, bottom - h) : Math.max(r.top - GAP - h, top);
    var x = Math.max(EDGE, Math.min(r.left + r.width / 2 > vw / 2 ? r.right - w : r.left, vw - EDGE - w));
    menu.style.maxHeight = h + "px"; menu.style.left = x + "px"; menu.style.top = y + "px";
    menu.style.transformOrigin = (r.left + r.width / 2 - x) + "px " + (under ? "0" : "100%");
  }
  function makeMenu(){
    menu = document.createElement("div");
    menu.className = "status-menu status-pick"; menu.id = "tpStatusMenu"; menu.hidden = true;
    menu.setAttribute("role", "menu");
    document.body.appendChild(menu);
    /* The pages close their own panels on a press outside them; the menu stands
       outside every panel, so its presses stay with it. */
    menu.addEventListener("pointerdown", function(e){ e.stopPropagation(); });
    menu.addEventListener("click", function(e){
      e.stopPropagation();
      var o = e.target && e.target.closest ? e.target.closest("[data-status-pick]") : null;
      if (!o || !menuOpen()) return;
      choose(o.getAttribute("data-status-pick"));
    });
  }
  /* One choice, from the menu or from a page's own question */
  function choose(st){
    if (st === GHOST && !admin()) return;
    closeMenu(true);
    if (st === GHOST && !ghost()){
      if (inside()) return ghostSays("inside");
      /* still in a room from another page or device: its players would go on seeing one */
      return (window.TPRooms && TPRooms.held ? TPRooms.held("") : Promise.resolve(null)).catch(function(){ return null; }).then(function(h){
        if (!h) return picked(st);
        return ghostSays("left", { code: h.code }).then(function(a){ return a === "go" && TPRooms.out(h.code, h.playerId).then(function(ok){ if (ok) picked(st); }); });
      });
    }
    picked(st);
  }
  function picked(st){
    pickers.forEach(function(fn){ try { fn(st); } catch(err){} });
    syncPickers(st);
  }
  function openMenu(by){
    if (!menu) makeMenu();
    clearTimeout(closeTimer);
    var l = lang(by.getAttribute("data-lang")), cur = by.getAttribute("data-status-cur");
    menuBy = by; menuAt = by.getAttribute("data-status-open");
    menu.setAttribute("aria-label", t("status.group", l)); menu.setAttribute("lang", l);
    menu.innerHTML = menuHTML(cur, l);
    menu.hidden = false; menu.classList.remove("open"); tipsOn();
    if (window.TPHint) TPHint.paint();
    by.setAttribute("aria-expanded", "true");
    place();
    void menu.offsetWidth; menu.classList.add("open");
    var on = menu.querySelector(".sp-way.on") || menu.querySelector(".sp-opt.sel") || menu.querySelector(".sp-opt");
    if (on) try { on.focus({ preventScroll: true }); } catch(e){ on.focus(); }
  }
  function closeMenu(back){
    if (!menuOpen()) return;
    var b = opener(); menuAt = null; menuBy = null;
    if (b) b.setAttribute("aria-expanded", "false");
    if (back && b) try { b.focus({ preventScroll: true }); } catch(e){ b.focus(); }
    menu.classList.remove("open");
    closeTimer = setTimeout(function(){ if (!menuOpen()) menu.hidden = true; }, 180);
  }
  document.addEventListener("click", function(e){
    var b = e.target && e.target.closest ? e.target.closest("[data-status-open]") : null;
    if (!b || b.disabled) return;
    if (menuOpen() && opener() === b) closeMenu(true); else openMenu(b);
  });
  window.addEventListener("pointerdown", function(e){
    if (!menuOpen() || menu.contains(e.target)) return;
    var b = opener(); if (b && b.contains(e.target)) return;
    closeMenu(false);
  }, true);
  window.addEventListener("keydown", function(e){
    if (!menuOpen()){
      var b = e.key === "ArrowDown" && e.target && e.target.closest ? e.target.closest("[data-status-open]") : null;
      if (b && !b.disabled){ e.preventDefault(); openMenu(b); }
      return;
    }
    if (e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); closeMenu(true); return; }
    if (e.key === "Tab"){ closeMenu(true); return; }
    var all = [].slice.call(menu.querySelectorAll(".sp-opt, .sp-way")), i = all.indexOf(document.activeElement), n = all.length;
    var to = e.key === "ArrowDown" ? (i + 1) % n : e.key === "ArrowUp" ? (i + n - 1) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to >= 0){ e.preventDefault(); e.stopPropagation(); all[to].focus(); if (window.TPHint && TPHint.rest) TPHint.rest(all[to]); }
  }, true);
  window.addEventListener("scroll", function(e){ if (menuOpen() && !(e.target && e.target.nodeType === 1 && menu.contains(e.target))) place(); }, true);
  window.addEventListener("resize", function(){ if (menuOpen()) place(); });
  function cacheGet(uid){ try { var v = localStorage.getItem(CACHE_PREFIX + uid); return valid(v) || v === GHOST ? v : null; } catch(e){ return null; } }
  function cacheSet(uid, st){ try { localStorage.setItem(CACHE_PREFIX + uid, st); } catch(e){} }

  /* ── The writer: this page's idle + parked records ── */
  var TS = function(){ return window.firebase && firebase.database ? firebase.database.ServerValue.TIMESTAMP : Date.now(); };
  var w = { db: null, uid: null, connId: null, chosen: null, registered: false, idleOn: false, sent: null };
  var listeners = [];
  var localLast = Date.now();
  function lastInput(){
    try { if (window.TPConn && TPConn.lastInput) return TPConn.lastInput(); } catch(e){}
    return localLast;
  }
  function base(){ return w.db.ref("presence/" + w.uid); }
  /* What this page would show its player as doing. */
  var pageName = String((window.location && window.location.pathname) || "").split("/").pop().replace(/\.html$/, "");
  var pageDoing = Object.prototype.hasOwnProperty.call(DOING_PAGES, pageName) ? DOING_PAGES[pageName] : null;
  var hiddenAt = document.hidden ? 1 : 0;
  function inRoom(){ try { return !!(window.TPConn && TPConn.state && TPConn.state().holding); } catch(e){ return false; } }
  function myDoing(){
    if (!pageDoing || w.chosen !== "available") return null;
    /* 13 Overworld has its own "Who sees me" (square-see.js): friends hear of it only where friends may see me there */
    if (pageDoing === "world" && !(window.TPSee && /^(all|friends)$/.test(TPSee.now()))) return null;
    return !hiddenAt || Date.now() - hiddenAt < HID_MS || inRoom() ? pageDoing : null;
  }
  window.addEventListener("load", function(){ if (window.TPSee && TPSee.on) TPSee.on(syncDoing); });
  function selfDoing(){ return w.idleOn ? null : myDoing(); }
  /* This page's connection entry, the one shape every writer uses. */
  function connEntry(){
    var e = { t: TS() }, d = myDoing();
    if (d) e.a = d;
    w.sent = d;
    return e;
  }
  function syncDoing(){
    if (!w.registered || !w.db || !w.uid || !w.chosen || w.chosen === "offline" || myDoing() === w.sent) return;
    try { if (window.TPConn && TPConn.state && !TPConn.state().connected) return; } catch(e){}
    var e_ = connEntry(); spoken(w, function(){ if (w.registered) try { base().child("conns/" + w.connId).set(e_).catch(function(){}); } catch(e){} });
    notify();
  }
  function notify(){ listeners.forEach(function(fn){ try { fn(); } catch(e){} }); }
  function checkIdle(){
    syncDoing();
    var idle = Date.now() - lastInput() >= IDLE_MS;
    if (!w.registered || !w.db || !w.uid){ if (w.idleOn !== idle){ w.idleOn = idle; notify(); } return; }
    if (idle === w.idleOn) return;
    w.idleOn = idle;
    try {
      var ref = base().child("idle/" + w.connId);
      if (idle) ref.set({ at: TS(), ago: Date.now() - lastInput() }); else ref.remove();
    } catch(e){}
    notify();
  }
  /* Called by the page right after its connection entry is written
     (sign-in and every reconnect). */
  function onRegistered(db, uid, connId){
    w.db = db; w.uid = uid; w.connId = connId; w.registered = true; w.idleOn = false;
    try {
      var b = base();
      b.child("idle/" + connId).onDisconnect().remove();
      b.child("idle/" + connId).remove();
      b.child("parked/" + connId).remove();
      /* Tidy parked records that aged out (a parked tab that was
         closed); only our own node, which we may write. */
      b.child("parked").once("value").then(function(s){
        var v = s.val() || {}, now = Date.now();
        Object.keys(v).forEach(function(k){
          if (k !== connId && v[k] && typeof v[k].at === "number" && now - v[k].at > PARK_CAP_MS + 300000) b.child("parked/" + k).remove();
        });
      }).catch(function(){});
      tidyConns(db, b, connId);
    } catch(e){}
    checkIdle();
  }
  /* v2.83.0 (step 2, the owner's yes Dec 24): when a page registers, it
     clears its OWN player's leftover connections: the ones every
     reader already ignores (connLive false). Own node only (we may
     write it), never our own conn, never a live one. Uses server
     time so a wrong device clock can't delete a fresh entry. */
  function staleConnKeys(conns, now, ownId){
    var v = conns || {};
    return Object.keys(v).filter(function(k){ return k !== ownId && !connLive(v[k], now); });
  }
  function tidyConns(db, b, connId){
    db.ref(".info/serverTimeOffset").once("value").then(function(o){
      var off = Number(o.val()) || 0;
      return b.child("conns").once("value").then(function(s){
        var now = Date.now() + off;
        staleConnKeys(s.val(), now, connId).forEach(function(k){
          b.child("conns/" + k).remove().catch(function(){});
          b.child("idle/" + k).remove().catch(function(){});
        });
      });
    }).catch(function(){});
  }
  /* The page is going quiet (Appear offline, or sign-out): remove this
     page's idle and parked records, plus every one THIS BROWSER
     minted when prefix is given (sign-out covers its other tabs). */
  function onUnregistered(prefix){
    var b = w.db && w.uid ? base() : null;
    w.registered = false; w.idleOn = false;
    if (!b) return Promise.resolve();
    var cid = w.connId;
    try { b.child("idle/" + cid).onDisconnect().cancel(); } catch(e){}
    return b.transaction(function(cur){
      if (!cur || typeof cur !== "object") return cur;
      ["idle", "parked"].forEach(function(node){
        if (!cur[node] || typeof cur[node] !== "object") return;
        Object.keys(cur[node]).forEach(function(k){ if (k === cid || (prefix && k.indexOf(prefix) === 0)) delete cur[node][k]; });
        if (!Object.keys(cur[node]).length) delete cur[node];
      });
      return cur;
    }).catch(function(){});
  }
  /* conn.js is about to let this tab's connection go (idle or hidden):
     leave a parked record so friends see Away, not Offline. Resolves
     once the server has it (or quickly if there is nothing to say). */
  function beforeRelease(){
    if (!w.registered || !w.db || !w.uid || w.chosen === "offline") return Promise.resolve();
    try {
      return base().child("parked/" + w.connId).set({ at: TS(), ago: Date.now() - lastInput() }).catch(function(){});
    } catch(e){ return Promise.resolve(); }
  }
  function publish(db, uid, st){
    if (st === GHOST) st = "offline";      /* what others may read: Appear offline, as ever */
    if (!db || !uid || !valid(st)) return;
    try { db.ref("presence/" + uid + "/status").set(st).catch(function(){}); } catch(e){}
  }
  /* The account write: pref, old switch + its public mirror, presence
     mirror. The page applies the choice through its own presence code. */
  function save(db, uid, st){
    if (!db || !uid || !valid(st) && !(st === GHOST && admin())) return;
    var show = st !== "offline" && st !== GHOST;
    if (admin()) try { db.ref("users/" + uid + "/prefs/unseen").set(st === GHOST ? true : null).catch(function(){}); } catch(e){}
    cacheSet(uid, st);
    try { db.ref("users/" + uid + "/prefs/onlineStatus").set(st).catch(function(){}); } catch(e){}
    try { db.ref("users/" + uid + "/prefs/showStatus").set(show).catch(function(){}); } catch(e){}
    try { db.ref("users/" + uid + "/profile/showStatus").set(show).catch(function(){}); } catch(e){}
    publish(db, uid, st);
  }
  function selfShown(){
    if (!w.chosen) return null;
    return w.chosen === "available" && w.idleOn ? "away" : w.chosen;
  }
  var lastCheck = 0;
  function onInput(){
    localLast = Date.now();
    if (w.idleOn && Date.now() - lastCheck > 500){ lastCheck = Date.now(); setTimeout(checkIdle, 0); }
  }
  ["pointerdown", "keydown", "touchstart", "wheel", "scroll"].forEach(function(ev){
    window.addEventListener(ev, onInput, { capture: true, passive: true });
  });
  window.addEventListener("pointermove", function(){ if (w.idleOn) onInput(); else localLast = Date.now(); }, { passive: true });
  document.addEventListener("visibilitychange", function(){
    hiddenAt = document.hidden ? Date.now() : 0;
    if (!hiddenAt){ onInput(); syncDoing(); }
  });
  setInterval(checkIdle, 15000);
  /* The check-in: while this page holds a registered, connected entry,
     re-write it every BEAT_MS (one tiny write per tab per 5 minutes). */
  setInterval(function(){
    if (!w.registered || !w.db || !w.uid || w.chosen === "offline") return;
    try { if (window.TPConn && TPConn.state && !TPConn.state().connected) return; } catch(e){}
    spoken(w, function(){ if (w.registered) try { base().child("conns/" + w.connId).set(connEntry()).catch(function(){}); } catch(e){} });
  }, BEAT_MS);
  listeners.push(function(){ syncPickers(); });

  /* ── Ghost Admin ── */
  var ghosts = [], still = 0;
  function admin(){ return !!(window.TPDesk && TPDesk.role && TPDesk.role()); }
  /* Until the account has spoken, what this device remembers of it: a ghost stays one while a page opens. */
  function ghost(){
    if (w.chosen === null){ var me = ""; try { me = window.TPSeat && TPSeat.who() || ""; } catch(e){} return !!me && cacheGet(me) === GHOST && admin(); }
    return !!w.ghost && (admin() || !(window.TPDesk && TPDesk.asked && TPDesk.asked()));
  }
  function turned(was, knew){
    var is = ghost(); if (is === was) return;
    still = is && knew ? Date.now() + 2500 : 0;      /* seen until this moment: what takes one's leave may still be written */
    ghosts.forEach(function(fn){ try { fn(is); } catch(e){} });
  }
  /* the list of admins has answered: whoever isn't on it only appears offline */
  document.addEventListener("tp-desk-change", function(){ var is = ghost(); if (is !== seenGhost){ seenGhost = is; ghosts.forEach(function(fn){ try { fn(is); } catch(e){} }); notify(); } });
  var seenGhost = false; ghosts.push(function(is){ seenGhost = is; });
  /* A page that slept may not know yet that its admin has become a ghost elsewhere. Before it tells others anything after a
     break it asks the account itself (prefs/unseen has no listener, so the answer comes from there). Everybody else: at once, no question. */
  // everybody but an admin speaks at once; an admin's page asks first
  function spoken(w, say){ if (!admin()) say(); else sure(w.db, w.uid).then(function(ok){ if (ok) say(); }); }
  function sure(db, uid){
    if (ghost()) return Promise.resolve(false);
    if (!admin() || !db || !uid) return Promise.resolve(true);
    return db.ref("users/" + uid + "/prefs/unseen").once("value").then(function(s){ return s.val() !== true; }, function(){ return false; });
  }
  /* the account has said which status it is, or nobody is signed in; three seconds at most */
  function known(){
    return new Promise(function(done){ var t0 = Date.now(); (function look(){ var me = ""; try { me = window.TPSeat && TPSeat.who() || ""; } catch(e){} if (!me || w.chosen !== null || Date.now() - t0 > 3000) return done(); setTimeout(look, 60); })(); });
  }
  /* The guard. It stands in front of every write of the page (plain.js puts it there) and says no, while one is a ghost, to
     whatever other people could read: the world, rooms, the village's tree, one's presence, anybody else's account, and on
     one's own profile the parts that move by themselves or are meant for a friend. Taking something of one's own away is always allowed. */
  var OTHERS = /^(world|open|tree)(\/|$)/, OWN = /^profile\/(waves|gifts|got|jobs)(\/|$)/;
  function nothing(v){ return v === null || v === undefined; }
  function tells(path, me){
    if (OTHERS.test(path)) return true;
    if (/^rooms(\/|$)/.test(path)) return !/^rooms\/-waiting(\/|$)/.test(path);
    if (/^presence\//.test(path)) return true;
    var u = /^users\/([^\/]+)\/?(.*)$/.exec(path); if (!u) return false;
    return u[1] !== me ? true : OWN.test(u[2]);
  }
  function stops(path, v, how, me){
    path = path.replace(/^\/+|\/+$/g, "");
    if (how === "update") return Object.keys(v || {}).some(function(k){ return !nothing(v[k]) && tells((path ? path + "/" : "") + k.replace(/^\/+/, ""), me); });
    if (how === "transaction" && /^presence\/[^\/]+$/.test(path)) return false;      /* only ever takes one's own lines away */
    if (how === "set" && nothing(v)) return false;
    return tells(path, me);
  }
  function guard(proto){
    if (proto.__tpGuard) return; proto.__tpGuard = true;
    var was = { set: proto.set, update: proto.update, transaction: proto.transaction, push: proto.push, onDisconnect: proto.onDisconnect };
    var asks = function(ref, v, how){
      if (!ghost() || Date.now() < still) return false;
      var me = "", path = ""; try { me = (ref.database.app.auth().currentUser || {}).uid || ""; path = decodeURIComponent(new URL(ref.toString()).pathname); } catch(e){ return false; }
      if (!stops(path, v, how, me)) return false;
      if (how !== "onDisconnect" && Date.now() - localLast < 4000 && !/^\/(presence|world)\//.test(path) && !/\/profile\/(jobs|got)/.test(path)) ghostSays("stop");
      return true;
    };
    var no = function(cb){ var e = new Error("GHOST: nothing is told while one is unseen"); e.code = "GHOST"; if (typeof cb === "function") setTimeout(function(){ cb(e, false, null); }, 0); var p = Promise.reject(e); p.catch(function(){}); return p; };
    proto.set = function(v, cb){ return asks(this, v, "set") ? no(cb) : was.set.apply(this, arguments); };
    proto.update = function(v, cb){ return asks(this, v, "update") ? no(cb) : was.update.apply(this, arguments); };
    proto.transaction = function(fn, cb){ return asks(this, fn, "transaction") ? no(cb) : was.transaction.apply(this, arguments); };
    proto.push = function(v, cb){ return v !== undefined && asks(this, v, "push") ? no(cb) : was.push.apply(this, arguments); };
    proto.onDisconnect = function(){
      var real = was.onDisconnect.apply(this, arguments); if (!asks(this, 1, "onDisconnect")) return real;
      var none = function(){ return Promise.resolve(); }; return { set: none, update: none, remove: none, setWithPriority: none, cancel: function(){ return real.cancel(); } };
    };
  }
  /* The small window: it says why something didn't go, or asks before one is seen again. In the look of "Leave your other lobby?"
     (one-lobby.js, on every page). "go": the ghost is over, and one appears offline as anybody can. */
  var asking = null;
  function ghostSays(what, p){
    if (asking) return asking;
    if (!window.TPRooms || !TPRooms.say) return Promise.resolve("stay");
    var l = lang(document.documentElement.getAttribute("lang")), x = function(k){ return t("ghost." + what + k, l, p); }, keep = t("ghost.keep", l);
    return asking = TPRooms.say(what === "inside" ? [x("T"), x("P"), t("ghost.ok", l), ""] : [x("T"), x("P"), what === "left" ? t("ghost.here", l) : keep, x("Go")]).then(function(a){
      asking = null; if (a !== "go") return "stay";
      if (what !== "left") choose("offline");
      return "go";
    }, function(){ asking = null; return "stay"; });
  }
  /* sitting in a room on this page: there one can't be unseen */
  function inside(){ try { return !!(window.TPSeat && TPSeat.here && TPSeat.here()) || document.documentElement.classList.contains("vl-on"); } catch(e){ return false; } }

  window.TPStatus = {
    STATUSES: STATUSES, IDLE_MS: IDLE_MS, PARK_CAP_MS: PARK_CAP_MS, STR: STR,
    DOINGS: DOINGS, DOING_PAGES: DOING_PAGES, HID_MS: HID_MS, doing: doing, selfDoing: selfDoing, connEntry: connEntry,
    BEAT_MS: BEAT_MS, BEAT_STALE_MS: BEAT_STALE_MS, OLD_CONN_MS: OLD_CONN_MS, connLive: connLive, staleConnKeys: staleConnKeys,
    t: t, valid: valid, effective: effective, read: read, dotClass: dotClass, dotLook: dotLook, paintDot: paintDot, seenLabel: seenLabel,
    pickerHTML: pickerHTML, syncPickers: syncPickers, onPick: function(fn){ pickers.push(fn); }, closeMenu: function(){ closeMenu(false); }, cacheGet: cacheGet, cacheSet: cacheSet,
    onRegistered: onRegistered, onUnregistered: onUnregistered, beforeRelease: beforeRelease,
    publish: publish, save: save,
    /* chosen(): what everything that writes or shows goes by, one of the four; a ghost appears offline. mine(): for the player's own eyes, "ghost" too */
    setChosen: function(st){ var was = ghost(), knew = w.chosen !== null; w.chosen = st === GHOST ? "offline" : valid(st) ? st : null; w.ghost = st === GHOST; turned(was, knew); syncDoing(); notify(); },
    chosen: function(){ return w.chosen; },
    mine: function(){ return ghost() ? GHOST : w.chosen; },
    GHOST: GHOST, ghost: ghost, admin: admin, sure: sure, known: known, guard: guard, onGhost: function(fn){ ghosts.push(fn); }, ghostSays: ghostSays, choose: choose, _stops: stops,
    selfShown: selfShown,
    idle: function(){ return w.idleOn; },
    onChange: function(fn){ listeners.push(fn); },
    _checkIdle: checkIdle
  };
})();
