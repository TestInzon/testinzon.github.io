/* bell.js — v2.318.0 · the bell beside the pill at the top right, and its list.
   The owner, 25 Dec 2026, on the shells card: "remove this from homescreen and
   ponder appending this to a notification area that can be expanded to see this
   interactive view", then "yes please" to a bell on every page, and "sound
   effect when pressed?".

   · One list for everything that is waiting, the most urgent first: game
     invites, friend requests, today's shells (opens in place into the whole card
     of shells.js), reviews due, new achievements, a 3D background unlocked.
     Answered here it is gone everywhere, because it is the same record; nothing
     is counted twice, so the menu button's own red count is gone.
   · The bell shows a number for people who wait for an answer, a dot for the
     rest, and only for what hasn't been seen. Seen = the list was opened, or the
     thing stood in front of the player anyway (SEES: the invites on Home, the
     requests on Friends, an achievement's own message...). Kept at
     users/<uid>/prefs/bell/<key>: 1, so a second device or tab knows it too; a
     guest's on this device (tp_bell). A key goes once its thing is gone.
   · While a round is played (count, film, vote, podium) the bell isn't there,
     the list closes, and what comes waits: quiet(). In Impostor it is the room
     that says so, never a role, so it is the same for everybody at the table.
   · Opening rings it softly, closing touches it (sfx.js). By itself it rings only for a person: a friend waves, somebody asks to be friends
     or invites (v2.665.0, "Somebody calls" below), once, while the player is here.
   · No connection of its own, one small listener. Reviews are read at most once
     a day here (stats/review), else review.js says how many are due (dues()).
   · What decides is in core, without a page: tests/check-v23180.js runs it.

     TPBell.sync()      something may have changed: called by app-common.js, Origin, shells.js
     TPBell.saw(keys)   seen elsewhere     TPBell.dues(store)   from review.js
     TPBell.close(), isOpen()
   A page without app-common.js (Origin) hands in what is needed: TPBell.use(). */
(function(root){
  "use strict";
  /* The one switch for stickers and verses in garages (stickers.js): false, and nobody sees or leaves any, on no page. What was given stays in the
     accounts. It stands here because the bell is on every page and comes before the rest */
  root.TPStickersOn = true;
  var DAY = 86400000, KEEP = 3 * DAY, FIRST = 3, NEED = 5, MOST = 80;

  // ── The core ──
  function num(v){ return typeof v === "number" && isFinite(v) ? v : 0; }
  function dayNo(ms, offMin){ return Math.floor((ms - offMin * 60000) / DAY); }
  // A key may not hold . # $ / [ ] (it is a name in the database).
  function key(kind, id, ts){ return kind + ":" + String(id).replace(/[.#$\/\[\]\s]/g, "-") + (ts ? "_" + num(ts).toString(36) : ""); }
  function latest(map){ return Object.keys(map || {}).map(function(k){ return [k, map[k] || {}]; }).sort(function(a, b){ return num(b[1].ts) - num(a[1].ts) || (a[0] < b[0] ? -1 : 1); }); }
  // v2.626.0: a day asks for ten, and three more if that empties the pile; the rest can wait. The same sum as rvPortion in review.js.
  function dueNow(h, day){
    var n = 0, left = Math.max(0, 10 - num((h || {})["t" + day])); Object.keys(h || {}).forEach(function(d){ if (+d <= day) n += num(h[d]); });
    return n <= left + 3 ? n : left;
  }
  function histogram(r){ var h = {}, last = 0, did = 0; Object.keys(r || {}).forEach(function(k){ var d = r[k] && r[k].d; if (!/^\d+:\d+$/.test(k) || typeof d !== "number") return; h[d] = (h[d] || 0) + 1;
      var t = num(r[k].t), on = t ? dayNo(t, new Date(t).getTimezoneOffset()) : 0; if (on > last) last = on, did = 0; if (on && on === last) did++; }); if (did) h["t" + last] = did; return h; }      // t…: answered on the last day with reviews
  /* s: { now, day, account, invites, requests, ach, told, gift, due, seen }
     ach: null until it is known; gift: TPShells.gift(); due: verses; told: backgrounds the player has heard of; card: this page tells it itself */
  function items(s){
    var out = [], seen = s.seen || {}, add = function(o){ o.fresh = o.keys.some(function(k){ return !seen[k]; }) && !o.calm; out.push(o); };
    if (s.account) latest(s.invites).forEach(function(p){ add({ kind: "invite", id: p[0], keys: [key("i", p[0], p[1].ts)], who: p[1].from || "", game: p[1].game || "showdown", ts: num(p[1].ts), people: true }); });
    if (s.account) latest(s.requests).forEach(function(p){ add({ kind: "request", id: p[0], keys: [key("f", p[0], p[1].ts)], who: p[1].name || "", info: p[1].info, ts: num(p[1].ts), people: true }); });
    if (s.account) latest(s.waves).forEach(function(p){ add({ kind: "wave", id: p[0], keys: [key("w", p[0], p[1].ts)], who: p[1].name || "", info: p[1].info, ts: num(p[1].ts) }); });      // v2.441.0: a friend came by
    if (s.account) latest(s.gifts).forEach(function(p){ add({ kind: "stick", id: p[0], keys: [key("s", p[0], p[1].ts)], who: p[1].name || "", info: p[1].info, verse: !!p[1].verse, ts: num(p[1].ts) }); });      // v2.697.0: and left something on the wall (stickers.js)
    if (s.account) latest(s.helps).forEach(function(p){ add({ kind: "help", id: p[0], keys: [key("h", p[0], p[1].ts)], who: p[1].name || "", info: p[1].info, ts: num(p[1].ts) }); });      // and asks for help with the job of the week (jobs-week.js)
    // friends who cheer me on (shells.js, "Cheering friends on"): one line for all of them, and one for all who say thank you. What is answered or three days old goes once it was seen, its mark stays (old)
    out.old = [];
    if (s.account && s.cheers) ["cheer", "thanks"].forEach(function(kind){
      var L = latest(s.cheers).filter(function(p){ return (p[1].n === "t") === (kind === "thanks"); }).map(function(p){ var e = p[1]; return { id: p[0], key: key(kind.charAt(0), p[0], e.ts), who: e.name || "", info: e.info, n: e.n, ts: num(e.ts), done: kind === "thanks" || num(e.mine) >= num(e.ts), here: num(s.open) > 0 && num(e.mine) >= s.open }; });
      var now_ = L.filter(function(e){ var stays = !seen[e.key] || !e.done && s.now - e.ts < KEEP || kind === "thanks" && s.now - e.ts < DAY || e.here; if (!stays) out.old.push({ keys: [e.key] }); return stays; }), todo = now_.filter(function(e){ return !e.done; }), of = todo.length ? todo.concat(now_.filter(function(e){ return e.done && !seen[e.key]; })) : now_;
      if (of.length) add({ kind: kind, id: kind, keys: now_.map(function(e){ return e.key; }), of: of, who: of[0].who, info: of[0].info, ts: of[0].ts, n: of.length, todo: todo.map(function(e){ return e.id; }) });
    });
    if (s.gift) add({ kind: "shells", id: "shells", keys: [key("g", s.day)], gift: s.gift, calm: true });      // v2.399.0: they come by themselves and show it: no dot
    if (s.desk && s.desk.admin && s.desk.made !== null) add({ kind: "desk", id: "desk", keys: ["q:" + s.desk.made], n: s.desk.fresh, calm: !s.desk.fresh });   // an admin's inbox (desk.js)
    if (s.desk) s.desk.mine.slice(0, 3).forEach(function(r){ add({ kind: "answer", id: r.id, keys: [key("o", r.id, r.at)], name: r.name, fixed: r.st === "fixed", text: r.text || "" }); });   // what became of my own report
    if (s.due > 0) add({ kind: "review", id: "review", keys: [key("r", s.day)], n: s.due });
    if (s.account && s.ach){
      var got = latest(s.ach).filter(function(p){ return p[1].ts && s.now - p[1].ts < KEEP; });
      if (got.length) add({ kind: "badges", id: "badges", keys: got.map(function(p){ return key("a", p[0]); }), of: got.map(function(p){ return { id: p[0], program: p[1].program || "" }; }) });
      var open = ["showdown", "stamp", "impostor"].filter(function(g){
        if ((s.told || {})[g]) return false;      // its own card said so, or it is in use
        var ts = Object.keys(s.ach).filter(function(id){ return (s.ach[id] || {}).program === g; }).map(function(id){ return num(s.ach[id].ts); }).sort(function(a, b){ return a - b; });
        return ts.length >= NEED && ts[NEED - 1] && s.now - ts[NEED - 1] < KEEP;
      });
      if (open.length) add({ kind: "backdrop", id: "backdrop", keys: open.map(function(g){ return key("b", g); }), of: open, calm: !!s.card });
    }
    return out;
  }
  function count(list){ return { people: list.filter(function(i){ return i.people && i.fresh; }).length, any: list.some(function(i){ return i.fresh; }) }; }
  /* Who calls, and which news only moves the bell a little (v2.665.0). A call: somebody waves, asks (to be friends, or for help) or invites, and it came while the player was here:
     since they came (from), or after this page first knew what there was (came). said: told on this device; seen["n:" + key]: told on another one */
  var CALLS = { help: 1, wave: 1, stick: 1, request: 1, invite: 1, cheer: 1, thanks: 1 };
  function calls(list, s){
    var out = { loud: [], soft: [] }, seen = s.seen || {};
    list.forEach(function(i){
      if (!i.fresh || i.calm || !i.keys.some(function(k){ return !seen[k] && !seen["n:" + k] && !(s.said || {})[k]; })) return;
      (CALLS[i.kind] && ((s.came || {})[i.keys[0]] || i.ts >= s.from) ? out.loud : out.soft).push(i);
    });
    return out;
  }
  // What to write: new keys in, keys of things that are gone out. A kind that hasn't loaded yet keeps its keys.
  function marks(seen, list, add, knows){
    var here = {}, up = {};
    list.concat(list.old || []).forEach(function(i){ i.keys.forEach(function(k){ here[k] = 1; }); });
    add.forEach(function(k){ if (!seen[k]) up[k] = 1; });
    Object.keys(seen).forEach(function(k){
      var of = /^[ne]:/.test(k) ? k.slice(2) : "";      // "told once", "energised by it already": goes with its news, or once that was seen
      if (of ? up[of] === 1 || seen[of] || (!here[of] && knows[of.charAt(0)]) : !here[k] && !up[k] && knows[k.charAt(0)]) up[k] = null;
    });
    return up;
  }
  root.TPBellCore = { items: items, count: count, calls: calls, marks: marks, key: key, dueNow: dueNow, histogram: histogram, dayNo: dayNo, KEEP: KEEP, FIRST: FIRST };
  if (typeof document === "undefined") return;

  // ── Words ──
  var S = {
    title: { en: "What's new", ko: "새 소식" }, newN: { en: "What's new, {n} waiting", ko: "새 소식 {n}개" }, dot: { en: "What's new, something waits", ko: "새 소식 있음" },
    invite: { en: "<b>{name}</b> invited you to {game}", ko: "<b>{name}</b>님이 {game}에 초대했어요" }, friend: { en: "A friend", ko: "친구" },
    join: { en: "Join", ko: "참가" }, dismiss: { en: "Dismiss", ko: "닫기" }, gameOver: { en: "That game has ended", ko: "그 게임은 종료됐어요" },
    request: { en: "<b>{name}</b> sent you a friend request", ko: "<b>{name}</b>님이 친구 요청을 보냈어요" }, someone: { en: "Someone", ko: "누군가" },
    wave: { en: "<b>{name}</b> came by your garage and waved", ko: "<b>{name}</b>님이 차고에 와서 손을 흔들었어요" }, waveD: { en: "See theirs and wave back", ko: "놀러 가서 나도 인사하기" },
    waves: { en: "<b>{name}</b> waved at you", ko: "<b>{name}</b>님이 손을 흔들었어요" }, wavesN: { en: "<b>{name}</b> and {n} more waved at you", ko: "<b>{name}</b>님 외 {n}명이 손을 흔들었어요" },
    stick: { en: "<b>{name}</b> left a sticker in your garage", ko: "<b>{name}</b>님이 차고에 스티커를 남겼어요" }, stickV: { en: "<b>{name}</b> left you a verse in your garage", ko: "<b>{name}</b>님이 차고에 말씀을 남겼어요" }, stickD: { en: "See it on your wall", ko: "벽에서 보기" }, sticksN: { en: "<b>{name}</b> and {n} more left you something", ko: "<b>{name}</b>님 외 {n}명이 선물을 남겼어요" },
    help: { en: "<b>{name}</b> asks for your help", ko: "<b>{name}</b>님이 같이 하자고 해요" }, helpD: { en: "This week’s job, on the noticeboard", ko: "게시판에 붙은 이번 주의 일" }, helpN: { en: "<b>{name}</b> and {n} more ask for your help", ko: "<b>{name}</b>님 외 {n}명이 같이 하자고 해요" },
    asks: { en: "<b>{name}</b> wants to be friends", ko: "<b>{name}</b>님이 친구 요청을 보냈어요" }, asksN: { en: "<b>{name}</b> and {n} more want to be friends", ko: "<b>{name}</b>님 외 {n}명이 친구 요청을 보냈어요" },
    newsN: { en: "News from <b>{name}</b> and {n} more", ko: "<b>{name}</b>님 외 {n}명의 새 소식" },
    cheer: { en: "<b>{name}</b> encourages you", ko: "<b>{name}</b>님이 응원해요" }, cheerN: { en: "<b>{name}</b> and {n} more encourage you", ko: "<b>{name}</b>님 외 {n}명이 응원해요" },
    thanks: { en: "<b>{name}</b> says thank you!", ko: "<b>{name}</b>님이 고맙대요!" }, thanksN: { en: "<b>{name}</b> and {n} more say thank you!", ko: "<b>{name}</b>님 외 {n}명이 고맙대요!" },
    thank: { en: "Say thanks", ko: "고마워요" }, thankN: { en: "Thank all {n}", ko: "{n}명에게 고마워요" }, thanked: { en: "You said thank you", ko: "고맙다고 전했어요" }, on: { en: "Energised!", ko: "기운 충전!" },
    accept: { en: "Accept", ko: "수락" }, decline: { en: "Decline", ko: "거절" }, friends: { en: "You and <b>{name}</b> are now friends", ko: "<b>{name}</b>님과 친구가 됐어요" }, gone: { en: "This request isn't there any more", ko: "이 요청은 더 이상 없어요" },
    failed: { en: "That didn't go through. Please try again.", ko: "처리하지 못했어요. 다시 시도해 주세요." }, offline: { en: "You're offline. Try again once you're back online.", ko: "오프라인이에요. 다시 연결되면 눌러 주세요." },
    all: { en: "Show {n} more", ko: "{n}개 더 보기" },
    shells: { en: "Today's shells", ko: "오늘의 조가비" },
    due1: { en: "1 verse to type from memory", ko: "기억해서 쓸 구절 1개" }, dueN: { en: "{n} verses to type from memory", ko: "기억해서 쓸 구절 {n}개" }, dueD: { en: "A few minutes keep them fresh.", ko: "잠깐이면 다시 또렷해져요." },
    ach1: { en: "New achievement", ko: "새 업적" }, achN: { en: "{n} new achievements", ko: "새 업적 {n}개" }, more: { en: "and {n} more", ko: "외 {n}개" },
    desk: { en: "Bug reports", ko: "문제 신고" }, desk1: { en: "1 new report", ko: "새 신고 1개" }, deskN: { en: "{n} new reports", ko: "새 신고 {n}개" }, desk0: { en: "Nothing new", ko: "새 신고 없음" },
    fixed: { en: "Fixed: {name}", ko: "고쳤어요: {name}" }, fixedD: { en: "Thank you for telling us!", ko: "알려 주셔서 고마워요!" }, answer: { en: "About your report: {name}", ko: "보내 주신 신고: {name}" },
    bd: { en: "3D background unlocked", ko: "3D 배경이 열렸어요" }, bdN: { en: "{n} 3D backgrounds unlocked", ko: "3D 배경 {n}개가 열렸어요" }, bdD: { en: "{game}, in Settings", ko: "{game}, 설정에서" },
    calm: { en: "Nothing else right now. Invites and friend requests come here.", ko: "지금은 이게 전부예요. 초대와 친구 요청이 여기로 와요." },
    none: { en: "All quiet. Invites, friend requests and new achievements come here.", ko: "조용하네요. 초대, 친구 요청, 새 업적이 여기로 와요." },
    wait: { en: "Looking for news…", ko: "새 소식을 찾는 중…" }
  };
  function lang(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0 ? "ko" : "en"; }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function w(k, p){ var s = S[k][lang()]; return p ? s.replace(/\{(\w+)\}/g, function(m, x){ return p[x] == null ? "" : esc(p[x]); }) : s; }
  function ago(ts){
    var s = Math.max(0, (now() - ts) / 1000), u = s < 3600 ? ["minute", 60] : s < DAY / 1000 ? ["hour", 3600] : ["day", 86400], n = Math.floor(s / u[1]);
    try { return ts ? new Intl.RelativeTimeFormat(lang(), { numeric: "auto", style: "short" }).format(n ? -n : 0, n ? u[0] : "second") : ""; } catch(e){ return ""; }
  }
  function ic(n){ return '<span class="tp-ic tp-ic-' + n + '" aria-hidden="true"></span>'; }

  // ── Whose news ── the hub's app-common.js, or what Origin hands in
  var own = null;
  function studied(g){ var c = root.TPRoomsCore; return c && c.studied ? c.studied(g) : null; }   // friends studying together: a room, not a game (one-lobby.js)
  function R(){ return typeof RRG !== "undefined" ? RRG : null; }
  var hub = {
    me: function(){ var r = R(); if (!r) return null; var idn = r.identity ? r.identity() : null; return { uid: r.user ? r.user.uid : "", guest: !r.user && !!(idn && idn.guest), db: r._db, now: r.serverNow && r.serverNow() }; },
    invites: function(){ return R().invites || {}; },
    requests: function(){ var r = R(), m = (r.friendRequests || {}).in || {}, out = {}; Object.keys(m).forEach(function(u){ var i = (r.friendReqInfo || {})[u] || {}; out[u] = { name: i.name || (m[u] || {}).name, ts: (m[u] || {}).ts, info: i }; }); return out; },
    waves: function(){ return R().waves ? R().waves() : {}; },
    gifts: function(){ return R().gifts ? R().gifts() : {}; },
    helps: function(){ return R().helps ? R().helps() : {}; },
    cheers: function(){ return R().cheers ? R().cheers() : {}; }, thank: function(ids){ return R().cheer(ids, "t").then(function(ok){ return { ok: ok }; }); },
    ach: function(){ return R().achievements || null; },
    face: function(info){ return typeof avatarHTML === "function" ? avatarHTML(info || {}) : ""; },
    badge: function(id){ var r = R(), d = (r.ACHIEVEMENT_DEFS || []).filter(function(x){ return x.id === id; })[0]; return d ? { name: r.achName ? r.achName(d) : "", art: d.art } : null; },
    game: function(g){ return R().gameName(g); },
    join: function(code){ R().joinInvite(code); }, dismiss: function(code){ R().dismissInvite(code); },
    accept: function(u){ return R().acceptFriendRequest(u); }, decline: function(u){ return R().declineFriendRequest(u); },
    banner: function(){ var r = R(); if (r.inviteBannerSync) r.inviteBannerSync(); },
    opening: function(){ var r = R(); if (r.closeProfilePanel) r.closeProfilePanel(); if (r.closeFriendsOnline) r.closeFriendsOnline(); if (r.inviteBannerSeen) r.inviteBannerSeen(); if (r.sweepDeadInvites) r.sweepDeadInvites(); }
  };
  function src(){ return own || hub; }
  function me(){ try { return src().me() || {}; } catch(e){ return {}; } }
  function now(){ return me().now || Date.now(); }
  function today(){ var t = now(); return dayNo(t, new Date(t).getTimezoneOffset()); }

  /* a ghost admin (status.js) hears nobody while it lasts; their marks stay as they are, and what came stands here afterwards */
  function unheard(){ return !!(root.TPStatus && TPStatus.ghost && TPStatus.ghost()); }

  // ── What was seen ──
  var KEY = "tp_bell", DUE = "tp_bell_due", seen = {}, who = null, ref = null, cb = null, heard = false, since = 0;
  function read(k){ try { return JSON.parse(localStorage.getItem(k) || "null"); } catch(e){ return null; } }
  function write(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
  function follow(){
    var p = me(), id = p.uid || (p.guest ? "guest" : "");
    if (id !== who){
      if (ref) try { ref.off("value", cb); } catch(e){}
      ref = cb = null; who = id; heard = !p.uid; since = Date.now(); kept = {}; loaded = { i: false, f: false }; first = {}; came = {}; hush();
      if (openAt && !id) close(true);
      var mine = read(KEY); seen = mine && mine.who === id && mine.k ? mine.k : {};
    }
    if (root.TPDesk) TPDesk.who(p);
    if (p.uid && p.db && !ref){
      ref = p.db.ref("users/" + p.uid + "/prefs/bell");
      cb = function(s){ heard = true; seen = s.val() || {}; write(KEY, { who: who, k: seen }); paint(); };
      ref.on("value", cb, function(){});
    }
    return p;
  }
  function saw(keys){
    var p = follow(); if (!who) return;
    var l = list(), g = l.gift, gh = unheard(), up = marks(seen, l, [].concat(keys), { i: !gh && (p.guest || loaded.i), f: !gh && (p.guest || loaded.f), w: !gh && !!src().waves && (p.guest || loaded.f), s: !gh && !!src().gifts && (p.guest || loaded.f), h: !gh && !!src().helps && (p.guest || loaded.f), c: !gh && !!src().cheers && (p.guest || loaded.f), t: !gh && !!src().cheers && (p.guest || loaded.f), g: !!g, r: l.dueKnown, o: l.deskKnown, a: !!src().ach && (p.guest || !!src().ach()), b: !!src().ach && (p.guest || !!src().ach()) });
    var ks = Object.keys(up); if (!ks.length) return;
    if (ks.some(function(k){ return k.indexOf("q:") === 0; })) Object.keys(seen).forEach(function(k){ if (k.indexOf("q:") === 0 && !up[k]) up[k] = null; });   // the inbox keeps one mark: how far it was read
    ks = Object.keys(up);
    ks.forEach(function(k){ if (up[k]) seen[k] = 1; else delete seen[k]; });
    if (Object.keys(seen).length > MOST) Object.keys(seen).slice(0, -MOST).forEach(function(k){ delete seen[k]; up[k] = null; });
    write(KEY, { who: who, k: seen });
    if (ref) try { var q = ref.update(up); if (q && q.catch) q.catch(function(){}); } catch(e){}
    paint();
  }

  // ── Reviews due ── how many verses on which day, from review.js, or read here once a day
  var asking = 0;
  function dueStore(){
    if (who === "guest"){ var g = read("rrgGuestReview"); return g && g.r ? { day: today(), h: histogram(g.r) } : { day: today(), h: {} }; }
    var d = read(DUE); return d && d.who === who && d.h ? d : null;
  }
  function dues(store){ if (!store) return; follow(); if (who && who !== "guest") write(DUE, { who: who, day: today(), at: Date.now(), h: histogram(store.r) }); paint(); }
  function ask(old){
    var p = me(), d = dueStore(); if (!p.uid || !p.db || Date.now() - asking < 60000 || document.hidden) return;
    if (d && d.day === today() && Date.now() - num(d.at) < old) return;
    asking = Date.now(); var u = p.uid;
    p.db.ref("users/" + u + "/stats/review").once("value").then(function(s){ if (who === u){ write(DUE, { who: u, day: today(), at: Date.now(), h: histogram(s.val()) }); paint(); } }).catch(function(){});
  }

  // ── The list of now ──
  var loaded = { i: false, f: false }, deskNew = 0;
  function told(){ var v = read("tp_acct_backdrop") || {}, t = Object.assign({}, v.told); ["showdown", "stamp", "impostor"].forEach(function(g){ if (v[g] === "soft") t[g] = 1; }); return t; }
  function list(){
    var p = me(), ghost = unheard(), x = src(), sh = root.TPShells, day = today(), d = dueStore(), gift = sh && sh.gift ? sh.gift() : null, h = sh ? sh.house() : null;
    var due = d ? dueNow(d.h, day) : 0; if (h && h.rev && h.rev.d === day || read("tp_acct_reviews") === false) due = 0;     // done on another device, or reviews are switched off
    var desk = root.TPDesk ? TPDesk.news(seen, now()) : null; if (desk){ deskNew = openAt ? Math.max(deskNew, desk.fresh) : 0; if (openAt) desk.fresh = deskNew; }   // read while the list is open: it still says how many
    var l = items({ now: now(), day: day, account: !!p.uid, invites: p.uid && !ghost ? x.invites() : {}, requests: p.uid && !ghost ? x.requests() : {}, waves: p.uid && !ghost && x.waves ? x.waves() : {}, gifts: p.uid && !ghost && x.gifts && root.TPStickersOn ? x.gifts() : {}, helps: p.uid && !ghost && x.helps ? x.helps() : {}, cheers: p.uid && !ghost && x.cheers ? x.cheers() : {}, open: openAt ? openAt + now() - Date.now() - 1000 : 0, ach: p.uid ? x.ach() : {}, told: told(), card: !!root.TPBackdrop /* there its own card comes first */, gift: gift, due: due, desk: desk, seen: seen });
    var kind = l.filter(function(i){ return i.kind === "cheer" || i.kind === "thanks"; })[0]; if (kind) kind.lit = true; l.deskKnown = !!(desk && desk.known); l.gift = gift; l.dueKnown = !!d; return l;
  }

  // ── Not now ──
  function quiet(){
    var b = document.body;
    if (!b || b.classList.contains("in-round") || document.documentElement.classList.contains("vl-on")) return true;      // vl-on: together in a garage (visit-live.js)
    try { if (root.Podium3D && root.Podium3D.active && root.Podium3D.active() && !(root.Podium3D.over && root.Podium3D.over())) return true; } catch(e){}
    var go = document.getElementById("rdBtn"); if (go && !go.hidden && b.classList.contains("rdbar-on")) return false;   // the results stand until everyone is Ready: time to look
    if (root.__tpPrizeWait) try { return !!root.__tpPrizeWait(); } catch(e){ return true; }   // a game's own word; in Impostor its results stand while the room still says "playing"
    return root.__rrgRoundActive === true;
  }

  // ── The bell ──
  var btn = null, held = false, wasQuiet = null, calm = 0;
  function make(){
    btn = document.createElement("button"); btn.type = "button"; btn.id = "tbBell"; btn.className = "tb-bell";
    btn.setAttribute("aria-haspopup", "dialog"); btn.setAttribute("aria-expanded", "false");
    btn.innerHTML = ic("bell") + '<span class="bell-n" aria-hidden="true" hidden></span>';
    btn.addEventListener("click", function(){ if (openAt) close(); else open(); });
    btn.addEventListener("focus", function(){ held = true; }); btn.addEventListener("blur", function(){ if (btn.isConnected) held = false; });
  }
  // The bar is drawn anew now and then: the same bell goes back in, right before the pill.
  function place(){
    var bar = document.querySelector(".topbar"), chip = document.getElementById("profileChipBtn"); once();      // with the bar's first picture
    if (!bar || !chip || chip.parentNode !== bar){ if (btn) btn.remove(); return false; }
    if (!btn) make();
    if (chip.previousElementSibling !== btn){ bar.insertBefore(btn, chip); if (held && (!document.activeElement || document.activeElement === document.body)) btn.focus({ preventScroll: true }); }
    return true;
  }
  function still(){ try { return document.hidden || !Element.prototype.animate || root.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch(e){ return true; } }
  function swing(soft){
    var i = btn && btn.querySelector(".tp-ic"); if (!i || still()) return;
    i.animate([0, 15, -12, 8, -5, 2, 0].map(function(d){ return { transform: "rotate(" + (soft ? d * .6 : d) + "deg)" }; }), { duration: soft ? 420 : 760, easing: "ease-out" });
  }
  function inRoom(){ try { return !!(typeof mpState !== "undefined" ? mpState : impState).room; } catch(e){ return false; } }
  function paint(){
    var on = place(); if (!on){ if (openAt) close(true); return; }
    var q = quiet(); if (wasQuiet && !q && inRoom()){ calm = calm || Date.now(); if (Date.now() - calm < 1200) q = true, setTimeout(sync, 400); } else calm = 0;   // between two films there can be a moment's rest
    if (q !== wasQuiet){ calm = 0; var over = wasQuiet === true && !q; wasQuiet = q; btn.classList.toggle("is-away", q); btn.inert = q; if (q && openAt) close(true); if (over && src().banner) src().banner(); }   // the round is over: an invite that waited shows now
    var l = list(), c = count(l), known = heard || Date.now() - since > 4000, n = btn.querySelector(".bell-n");
    if (openAt){ var add = []; l.forEach(function(i){ if (i.fresh) i.keys.forEach(function(k){ if (!seen[k]) add.push(k); }); }); draw(l); if (add.length){ lightUp(l, true); saw(add); } }
    var show = !openAt && !q && known && c.any, text = show && c.people ? (c.people > 9 ? "9+" : String(c.people)) : "";
    n.textContent = text; n.classList.toggle("is-dot", show && !text); if (n.hidden === show) n.hidden = !show;
    if (show) tell(l); else if (openAt || q) hush();
    var says = !show ? w("title") : c.people ? w("newN", { n: c.people }) : w("dot");
    if (btn.getAttribute("aria-label") !== says){ btn.setAttribute("aria-label", says); btn.setAttribute("title", w("title")); }
  }

  // ── Somebody calls (v2.665.0) ──
  /* The owner, 28 Dec 2026: "Notification bell isn't noticed easily especially when someone waves at you. Maybe make the notification bell animate at
     first time receiving the wave while I am actively using the site." So for a person (a wave, a friend request, an invite) the bell swings and rings
     once, and a line under it says who for a few seconds; an invite has its own card for that. Once: not on the next page, tab or device ("n:" + key in
     the account's marks says it was told). It waits while a round, a window or typing has the player, and while nobody touches the page. What came while
     they were away, and all other news, moves the bell a little, once, without a sound. Several close together are one. Busy (status.js): no sound, no line.
     Less motion, or Graphics at Low: only its gold in place of the swing. LINE = false takes the line away, the rest stays. */
  var LINE = true, RUNG = "tp_bell_rung", HERE = "tp_here", GATHER = 600, AWAY = 60000, IDLE = 180000, ONE = 20000, STAND = 5000;
  var first = {}, came = {}, acted = Date.now(), typedAt = 0, from = 0, goT = 0, again = 0, line = null, lineT = 0, lineOf = [];
  ["pointerdown", "pointermove", "wheel", "touchstart", "scroll"].forEach(function(e){ root.addEventListener(e, function(){ acted = Date.now(); }, { capture: true, passive: true }); });
  root.addEventListener("keydown", function(){ acted = typedAt = Date.now(); }, true); root.addEventListener("input", function(){ acted = typedAt = Date.now(); }, true);
  // Since when somebody has been here without a break, over all pages and tabs. A phone in a pocket makes a break.
  function here(){
    if (document.hidden || document.prerendering) return;
    var t = Date.now(), h = read(HERE) || {}; if (!(h.z > t - AWAY && h.z <= t + 1000 && h.a <= t)) h = { a: t, z: 0 };
    from = h.a; if (t - h.z > 10000) write(HERE, { a: h.a, z: t });
  }
  function rung(){ var r = read(RUNG); return r && r.who === who && r.k ? r : { who: who, k: {}, at: [] }; }
  function note(items, loud){
    var r = rung(), t = Date.now(); items.forEach(function(i){ i.keys.forEach(function(k){ r.k[k] = 1; }); });
    Object.keys(r.k).slice(0, -MOST).forEach(function(k){ delete r.k[k]; });
    if (loud) r.at = (r.at || []).filter(function(a){ return t - a < 600000; }).concat(t); write(RUNG, r);
  }
  // is the bell itself to be seen: not under a window, a film, the menu
  function plain(){ var b = btn.getBoundingClientRect(), e = b.width && document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!e && btn.contains(e); }
  function ready(){ return !document.hidden && !document.prerendering && !quiet() && plain() && !document.querySelector(".sh-drop, .sh-token") && !(root.TPShells && TPShells.taken && TPShells.taken()) && Date.now() - typedAt > 2000 && Date.now() - acted < IDLE; }
  function stands(i){ return sees.indexOf({ wave: "w", request: "f", invite: "i" }[i.kind]) >= 0 && (i.kind !== "invite" || root.__rrgInvitesVisible === true); }      // the page itself shows it
  function news(l){
    var x = src(), skew = now() - Date.now();
    ["invite", "request"].forEach(function(k){      // the sender's clock may be wrong: what this page didn't know at first came just now
      if (!loaded[k === "invite" ? "i" : "f"]) return; var all = l.filter(function(i){ return i.kind === k; });
      if (!first[k]){ first[k] = {}; all.forEach(function(i){ first[k][i.keys[0]] = 1; }); } else all.forEach(function(i){ if (!first[k][i.keys[0]]) came[i.keys[0]] = 1; });
    });
    var c = calls(l, { seen: seen, said: rung().k, came: came, from: from + skew }); c.loud = c.loud.filter(function(i){ return !stands(i); }); return c;
  }
  function tell(l){
    if (!heard || !who || goT) return; carry(l);
    var c = news(l); if (!c.loud.length && !c.soft.length) return;
    if (!ready()){ if (!again && !document.hidden) again = setTimeout(function(){ again = 0; paint(); }, Date.now() - acted < IDLE ? 800 : 3000); return; }
    // whoever last touched another device is asked there first
    goT = setTimeout(function(){
      goT = 0; if (openAt || !btn || !btn.isConnected || !ready()) return paint();
      var n = news(list()), t = Date.now(), at = rung().at || [], last = at[at.length - 1] || 0; if (!n.loud.length && !n.soft.length) return;
      var busy = root.TPStatus && TPStatus.chosen && TPStatus.chosen() === "busy", kind = n.soft.filter(function(i){ return i.kind === "cheer" || i.kind === "thanks"; });
      if (!n.loud.length){      // friends cheered while I was away: their words are there when I come back, without a sound
        note(n.soft); swing(true); if (kind.length && !busy){ var up = []; kind.forEach(function(i){ i.keys.forEach(function(k){ if (!seen[k]) up.push("n:" + k); }); }); say(kind); saw(up); } return;
      }
      note(n.soft); note(n.loud, t - last > ONE);
      var many = at.filter(function(a){ return t - a < 600000; }).length > 2;      // a link that went round a big group: after three in ten minutes the number is enough
      claim(n.loud, function(mine){
        if (!mine || openAt || quiet()) return;
        if (busy || many) return swing(true);
        if (t - last > ONE) ring(); say(n.loud);
      });
    }, c.loud.length && Date.now() - acted > AWAY ? GATHER * 3 : GATHER);
  }
  // One device tells it: the first to write the mark
  function claim(items, then){
    var done = false, end = function(ok){ if (!done){ done = true; then(ok); } }, ks = [].concat.apply([], items.map(function(i){ return i.keys.filter(function(k){ return !seen[k] && !seen["n:" + k]; }); })), up = {}; if (!ref || !ks.length) return end(true);
    try { ref.child("n:" + ks[0]).transaction(function(v){ return v ? undefined : 1; }, function(err, ok){ end(!!err || ok); }, false); ks.slice(1).forEach(function(k){ up["n:" + k] = 1; }); if (ks.length > 1) ref.update(up).catch(function(){}); } catch(e){ end(true); }
    setTimeout(function(){ end(true); }, 1500);
  }
  function calmly(){ return still() || document.documentElement.classList.contains("gfx-low"); }
  function ring(){
    if (root.TPSfx) TPSfx.play("bell");
    btn.classList.add("is-calling"); setTimeout(function(){ if (btn && !line) btn.classList.remove("is-calling"); }, STAND); if (calmly()) return;
    btn.querySelector(".tp-ic").animate([0, 24, -20, 16, -12, 8, -4, 0].map(function(d, n){ return { transform: "rotate(" + d + "deg) scale(" + (n && n < 7 ? 1.3 : 1) + ")" }; }), { duration: 1150, easing: "ease-in-out" });
    btn.animate([{ transform: "none" }, { transform: "scale(1.16)" }, { transform: "none" }], { duration: 460, easing: "cubic-bezier(.22,.61,.21,1)" });
    var h = document.createElement("span"); h.className = "bell-halo"; h.setAttribute("aria-hidden", "true"); btn.insertBefore(h, btn.querySelector(".bell-n"));      // under the number
    h.animate([{ transform: "scale(1)", opacity: .9 }, { transform: "scale(1.9)", opacity: 0 }], { duration: 760, iterations: 2, easing: "cubic-bezier(.22,.61,.21,1)", fill: "both" }); setTimeout(function(){ h.remove(); }, 1600);
  }
  function words(items){
    var one = items[0], many = function(i){ return i.of && (i.kind === "cheer" || i.kind === "thanks") ? i.of.length : 1; }, n = items.reduce(function(s, i){ return s + many(i); }, 0) - 1, kind = items.every(function(i){ return i.kind === one.kind; }) ? one.kind : "", p = { name: one.who || w(one.kind === "request" ? "someone" : "friend"), n: n };
    if (kind === "cheer" || kind === "thanks") return w(kind === "cheer" ? (n ? "cheerN" : "cheer") : n ? "thanksN" : "thanks", p) + (kind === "cheer" && !n ? "<br>" + quote(one.of[0].n) : "");
    return !n ? w(kind === "wave" ? "waves" : kind === "help" ? "help" : kind === "stick" ? (one.verse ? "stickV" : "stick") : "asks", p) : w(kind === "wave" ? "wavesN" : kind === "help" ? "helpN" : kind === "stick" ? "sticksN" : kind ? "asksN" : "newsN", p);
  }
  function quote(n){ var L = root.TPShellsCore && TPShellsCore.CHEERS[n]; return L ? (lang() === "ko" ? "“" + esc(L[1]) + "”" : "“" + esc(L[0]) + "”") : ""; }
  /* Whoever is cheered on or thanked is energised from the moment they see it, once for each word: in the line under the bell, or in the open list. "e:" + key says that it has happened, on whichever device */
  function lightUp(items, opened){
    var ks = []; items.forEach(function(i){ if (i.kind === "cheer" || i.kind === "thanks") i.keys.forEach(function(k){ if (!seen[k] && !seen["e:" + k]) ks.push(k); }); });
    if (!ks.length || !root.TPShells || !TPShells.energise) return false; TPShells.energise(); if (opened && root.TPSfx) setTimeout(function(){ TPSfx.play("energised", { soft: true }); }, 260);
    if (!opened) saw(ks.map(function(k){ return "e:" + k; })); return true;
  }
  function say(items){
    items = items.filter(function(i){ return i.kind !== "invite"; }); if (!LINE || !items.length || !place()) return;      // an invite has its own card
    items = items.concat((line ? lineOf : []).filter(function(o){ return !items.some(function(i){ return i.kind === o.kind && i.id === o.id; }); })); lineOf = items; var was = line, b = btn.getBoundingClientRect(), chip = document.getElementById("profileChipBtn").getBoundingClientRect();
    if (!line){
      line = document.createElement("div"); line.className = "bell-say"; line.setAttribute("role", "status"); line.style.top = Math.round(b.bottom + 6) + "px"; line.style.left = "0";
      line.addEventListener("click", function(ev){ ev.stopPropagation(); hush(); open(); }); document.body.appendChild(line);
    }
    line.innerHTML = '<button type="button" tabindex="-1"><span class="bell-face">' + src().face(items[0].info) + '</span><span class="bell-says">' + words(items) + (items.some(function(i){ return i.kind === "cheer" || i.kind === "thanks"; }) ? '<small class="bell-on">' + flame() + w("on") + "</small>" : "") + "</span></button>";
    line.style.left = Math.max(12, Math.round(chip.right - line.offsetWidth)) + "px"; btn.classList.add("is-calling"); if (!was && !calmly()) line.firstChild.animate([{ opacity: 0, transform: "translateY(-10px)" }, { opacity: 1, transform: "none" }], { duration: 280, easing: "cubic-bezier(.22,.61,.21,1)" });
    try { sessionStorage.setItem("tp_bell_line", JSON.stringify({ who: who, at: Date.now(), k: items.map(function(i){ return i.keys[0]; }) })); } catch(e){}
    lightUp(items);
    clearTimeout(lineT); lineT = setTimeout(function(){ try { sessionStorage.removeItem("tp_bell_line"); } catch(e){} lineT = setTimeout(leave, STAND - 2000); }, 2000);
  }
  function flame(){ return root.TPShells && TPShells.ember ? '<span class="bell-flame" aria-hidden="true">' + TPShells.ember + "</span>" : ""; }
  function leave(){
    if (!line) return; if (line.matches(":hover") && !document.hidden){ lineT = setTimeout(leave, 700); return; }
    var x = line; if (calmly()) return hush(); x.firstChild.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-8px)" }], { duration: 200, easing: "ease-in", fill: "forwards" }); lineT = setTimeout(hush, 200);
  }
  function hush(){ clearTimeout(lineT); if (line) line.remove(); line = null; lineOf = []; if (btn) btn.classList.remove("is-calling"); }
  // Left the page before the line could be read: the next one shows it again, without the ring
  function carry(l){
    if (line) return; var v = null; try { v = JSON.parse(sessionStorage.getItem("tp_bell_line") || "null"); if (v && ready()) sessionStorage.removeItem("tp_bell_line"); } catch(e){}
    if (!v || v.who !== who || Date.now() - num(v.at) > 15000 || !ready()) return; var it = l.filter(function(i){ return i.fresh && v.k.indexOf(i.keys[0]) >= 0; }); if (it.length) say(it);
  }

  // ── The list ──
  var pop = null, openAt = 0, unfolded = false, whole = false, kept = {}, rows = {}, watcher = null, freshAt = {}, order = [];
  function build(){
    pop = document.createElement("div"); pop.id = "bellPop"; pop.className = "pp-panel bell-pop"; pop.tabIndex = -1;
    pop.setAttribute("role", "dialog"); pop.setAttribute("aria-labelledby", "bellT");
    pop.innerHTML = '<h2 class="bell-title" id="bellT"></h2><ul class="bell-list"></ul><p class="bell-end" role="status"></p>';
    pop.addEventListener("click", press);
    document.body.appendChild(pop);
  }
  function pic(i){ return '<span class="bell-p">' + face(i) + "</span>"; }
  function face(i){
    if (i.kind === "invite") return '<img class="bell-pic" src="assets/icons/icon-' + ({ stamp: "stamp", impostor: "impostor", origin: "origin", written: "where" }[i.game] || "showdown") + '.svg" alt="" width="44" height="44">';
    if (i.kind === "request" || i.kind === "wave" || i.kind === "stick" || i.kind === "help") return '<span class="bell-pic bell-face">' + src().face(i.info) + "</span>";
    if (i.kind === "cheer" || i.kind === "thanks") return '<span class="bell-pic bell-face bell-faces" aria-hidden="true">' + i.of.slice(0, 5).map(function(e){ return src().face(e.info); }).join("") + (i.of.length > 5 ? "<b>+" + (i.of.length - 5) + "</b>" : "") + "</span>";
    if (i.kind === "backdrop") return '<img class="bell-pic" src="assets/backdrops/small/bg-' + { showdown: "fv", stamp: "stamp", impostor: "impostor" }[i.of[0]] + "-soft-" + lang() + '.webp" alt="" width="44" height="44">';
    var art = i.kind === "badges" ? badgePic(i) : "";
    return '<span class="bell-pic ' + (art ? "bell-art" : "bell-sign") + '">' + (i.kind === "shells" ? root.TPShells.icon() : art || ic({ badges: "trophy", desk: "inbox", answer: i.fixed ? "check" : "chat" }[i.kind] || "calendar")) + "</span>";
  }
  function badgePic(i){ var b = src().badge(i.of[0].id); return b && b.art && root.TPIcons && TPIcons.badge ? TPIcons.badge(b.art) : ""; }
  function text(title, sub){ return '<span class="bell-t"><span class="bell-l">' + title + "</span>" + (sub ? '<span class="bell-s">' + sub + "</span>" : "") + "</span>"; }
  function row(i){
    var k = kept[i.kind + i.id], t, note = k && k.note ? '<p class="bell-note" role="alert">' + k.note + "</p>" : "";
    if (k && k.done) return pic(i) + text(k.done);
    if (i.kind === "invite" || i.kind === "request"){
      var inv = i.kind === "invite", name = i.who || w(inv ? "friend" : "someone");
      t = inv ? (studied(i.game) ? root.TPRoomsCore.study("invited", { name: "<b>" + name + "</b>", game: studied(i.game).name }) : w("invite", { name: name, game: src().game(i.game) })) : w("request", { name: name });
      return pic(i) + text(t, esc(ago(i.ts))) + '<span class="bell-do"><button type="button" class="primary" data-bell="' + (inv ? "join" : "accept") + '"' + (k && k.busy ? " disabled" : "") + ">" + w(inv ? "join" : "accept") + '</button><button type="button" class="bell-no" data-bell="' + (inv ? "dismiss" : "decline") + '"' + (k && k.busy ? " disabled" : "") + ">" + w(inv ? "dismiss" : "decline") + "</button></span>" + note;
    }
    if (i.kind === "wave") return '<button type="button" class="bell-go" data-visit="' + esc(i.id) + '">' + pic(i) + text(w("wave", { name: i.who || w("friend") }), w("waveD")) + ic("right") + "</button>";
    if (i.kind === "stick") return link("house.html#stickers", i, w(i.verse ? "stickV" : "stick", { name: i.who || w("friend") }), w("stickD"));
    if (i.kind === "help") return link("square.html", i, w("help", { name: i.who || w("friend") }), w("helpD"));
    if (i.kind === "cheer" || i.kind === "thanks"){
      var many = i.of.length - 1, said = []; i.of.forEach(function(e){ var q = quote(e.n); if (q && said.indexOf(q) < 0) said.push(q); });
      return '<div class="bell-kind' + (many ? " is-many" : "") + '">' + pic(i) + text(w(i.kind === "cheer" ? (many ? "cheerN" : "cheer") : many ? "thanksN" : "thanks", { name: i.who || w("friend"), n: many }), (said.length ? '<span class="bell-q">' + said.slice(0, 3).map(function(q){ return "<span>" + q + "</span>"; }).join(" ") + "</span>" : "") + esc(ago(i.ts))) + "</div>" +
        (i.kind === "thanks" ? "" : i.todo.length ? '<span class="bell-do"><button type="button" class="primary" data-bell="thank"' + (k && k.busy ? " disabled" : "") + ">" + (i.todo.length > 1 ? w("thankN", { n: i.todo.length }) : w("thank")) + "</button></span>" : '<p class="bell-done">' + ic("check") + w("thanked") + "</p>") +
        (i.lit && root.TPShells && TPShells.warmTill && TPShells.warmTill() ? '<p class="bell-warm">' + flame() + "<span>" + esc(TPShells.warmTill()) + "</span></p>" : "") + note;
    }
    if (i.kind === "desk") return link("admin.html", i, w("desk"), i.n ? w(i.n === 1 ? "desk1" : "deskN", { n: i.n }) : w("desk0"));
    if (i.kind === "answer") return link("settings.html#reportPanel", i, w(i.fixed ? "fixed" : "answer", { name: i.name }), i.text ? esc(i.text) : w("fixedD"));
    if (i.kind === "review") return link("review.html", i, w(i.n === 1 ? "due1" : "dueN", { n: i.n }), w("dueD"));
    if (i.kind === "badges"){
      var names = i.of.map(function(o){ var b = src().badge(o.id); return b && b.name; }).filter(Boolean), more = i.of.length - Math.min(2, names.length);
      if (!names.length){ names = i.of.map(function(o){ return /^(showdown|stamp|impostor)$/.test(o.program) ? src().game(o.program) : ""; }).filter(function(g, n, all){ return g && all.indexOf(g) === n; }); more = 0; }   // Origin knows its own by name, the others by their game
      return link("profile.html#ach-" + (i.of[0].program || "showdown"), i, i.of.length === 1 ? w("ach1") : w("achN", { n: i.of.length }), esc(names.slice(0, 2).join(", ")) + (names.length && more > 0 ? " " + w("more", { n: more }) : ""));
    }
    if (i.kind === "backdrop") return link("settings.html#backdropPanel", i, i.of.length === 1 ? w("bd") : w("bdN", { n: i.of.length }), w("bdD", { game: i.of.map(function(g){ return src().game(g); }).join(", ") }));
    // the line is the head of the card that opens under it, in the card's own words (shells.js), so nothing stands there twice
    var card = rows.shellsshells && rows.shellsshells.li.querySelector(".sh-gift"), say = function(q){ var e = card && card.querySelector(q); return e ? esc(e.textContent) : ""; };
    return '<button type="button" class="bell-go" data-bell="fold" aria-expanded="' + unfolded + '" aria-controls="bellShells">' + pic(i) + text((say("h2") || w("shells")) + ic("right"), say("p")) + "</button>" +
      (i.gift.taken ? '<span class="sh-done tp-ic tp-ic-check" aria-hidden="true"></span>' : "");
  }
  function link(href, i, a, b){ return '<a class="bell-go" href="' + href + '">' + pic(i) + text(a, b) + ic("right") + "</a>"; }
  // Rows keep their place while the list is open: what is answered or gone says so where it stood, so nothing moves under a finger.
  function draw(l){
    if (!pop) return;
    if (rows.shellsshells) root.TPShells.repaint();
    var ul = pop.querySelector(".bell-list"), first = !ul.children.length, ids = {}, people = l.filter(function(i){ return i.people; }), rest = l.filter(function(i){ return !i.people; });
    pop.querySelector(".bell-title").textContent = w("title");
    Object.keys(rows).forEach(function(id){ var r = rows[id]; if (r.i.people && !people.some(function(i){ return i.kind + i.id === id; })) people.push(r.i); });
    people = people.filter(function(i){
      var id = i.kind + i.id, k = kept[id], here = l.indexOf(i) >= 0;
      if (!here && !(k && (k.done || k.busy))) kept[id] = { done: w(i.kind === "invite" ? "gameOver" : "gone") };
      return !(k && k.away);
    });
    var old = function(i){ return order.indexOf(i.kind + i.id); };
    if (!first) people.sort(function(a, b){ return old(a) - old(b); });       // those that came since stand on top, the others don't change places
    order = people.map(function(i){ return i.kind + i.id; });
    var hide = whole ? 0 : Math.max(0, people.length - FIRST); if (hide === 1) hide = 0;
    var show = people.slice(0, people.length - hide).concat(hide ? [{ kind: "all", id: "all", n: hide }] : [], rest), at = null;
    show.forEach(function(i){
      var id = i.kind + i.id, r = rows[id], html; if (r || i.kind !== "shells") html = i.kind === "all" ? '<button type="button" class="bell-all" data-bell="all">' + w("all", { n: i.n }) + "</button>" : '<div class="bell-row">' + row(i) + "</div>";
      ids[id] = 1; if (i.fresh) freshAt[id] = 1;
      if (!r){
        var li = document.createElement("li"); li.className = "bell-item is-" + i.kind; li.setAttribute("data-id", id);
        li.innerHTML = '<div class="bell-in"></div>' + (i.kind === "shells" ? '<div class="bell-fold" id="bellShells"><div class="bell-fold-in"><div data-shells-day="door"></div></div></div>' : "");
        r = rows[id] = { li: li, html: "" };
        if (i.kind === "shells"){ ul.appendChild(li); root.TPShells.repaint(); html = '<div class="bell-row">' + row(i) + "</div>"; }
        if (!first) grow(li);
      }
      r.i = i;
      if (r.html !== html){ var f = r.li.contains(document.activeElement) && document.activeElement.getAttribute("data-bell"); r.html = html; r.li.firstElementChild.innerHTML = html; if (f){ var b = r.li.querySelector('[data-bell="' + f + '"]'); if (b) b.focus({ preventScroll: true }); else pop.focus({ preventScroll: true }); } }
      r.li.classList.toggle("is-new", !!freshAt[id]);
      if (i.kind === "shells"){ r.li.classList.toggle("is-open", unfolded); r.li.querySelector(".bell-fold").inert = !unfolded; }
      var next = at ? at.nextElementSibling : ul.firstElementChild; if (next !== r.li) ul.insertBefore(r.li, next);
      at = r.li;
    });
    Object.keys(rows).forEach(function(id){ if (!ids[id]){ shrink(rows[id].li); delete rows[id]; } });
    var busy = (!who || !heard) && Date.now() - Math.max(since, openAt) < 6000 && !l.length, some = show.some(function(i){ return i.kind !== "shells"; });
    var end = pop.querySelector(".bell-end"), says = busy ? w("wait") : !show.length ? w("none") : some ? "" : w("calm");
    if (end.textContent !== says) end.textContent = says;
  }
  function grow(li){ if (still()) return; requestAnimationFrame(function(){ if (!li.isConnected) return; var h = li.offsetHeight; li.style.overflow = "clip"; li.animate([{ height: 0, opacity: 0 }, { height: h + "px", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.22,.61,.21,1)" }).onfinish = function(){ li.style.overflow = ""; }; }); }
  function shrink(li){ if (still() || !li.isConnected) return li.remove(); li.inert = true; li.style.overflow = "clip"; var a = li.animate([{ height: li.offsetHeight + "px", opacity: 1 }, { height: 0, opacity: 0 }], { duration: 200, easing: "ease-in", fill: "forwards" }); a.onfinish = function(){ li.remove(); }; setTimeout(function(){ li.remove(); }, 600); }

  function press(ev){
    var v = !R() && ev.target.closest && ev.target.closest("[data-visit]"); if (v){ try { sessionStorage.setItem("tp_visit", v.getAttribute("data-visit")); } catch(e){} close(true); location.href = window.TPBack ? TPBack.on("house.html#visit") : "house.html#visit"; return; }      // Origin; elsewhere RRG.visit
    var b = ev.target.closest && ev.target.closest("[data-bell]"); if (!b) return;
    var li = b.closest(".bell-item"), r = rows[li.getAttribute("data-id")], what = b.getAttribute("data-bell"), i = r && r.i, id = i && i.kind + i.id; if (!i) return;
    if (what === "fold"){ unfolded = !unfolded; draw(list()); return; }
    if (what === "all"){ whole = true; draw(list()); pop.focus({ preventScroll: true }); return; }
    if (navigator.onLine === false){ kept[id] = { note: w("offline") }; return draw(list()); }
    if (what === "join"){ close(true); src().join(i.id); return; }
    if (what === "dismiss"){ kept[id] = { done: " ", away: true }; src().dismiss(i.id); return draw(list()); }
    kept[id] = { busy: true }; draw(list());
    if (what === "thank") return Promise.resolve(src().thank(i.todo)).then(function(o){ kept[id] = o && o.ok ? null : { note: w("failed") }; if (o && o.ok && root.TPSfx) TPSfx.play("confirm"); }, function(){ kept[id] = { note: w("failed") }; }).then(function(){ if (openAt) draw(list()); });
    var yes = what === "accept";
    Promise.resolve(src()[what](i.id)).then(function(o){
      kept[id] = o && o.ok ? (yes ? { done: w("friends", { name: i.who || w("someone") }) } : { done: " ", away: true }) : { note: w("failed") };
      if (yes && o && o.ok && root.TPSfx) TPSfx.play("confirm");
    }, function(){ kept[id] = { note: w("failed") }; }).then(function(){ if (openAt) draw(list()); });
  }

  function open(){
    if (openAt || quiet() || !place()) return;
    try { src().opening(); } catch(e){}
    hush(); if (!pop) build();
    pop.querySelector(".bell-list").innerHTML = ""; rows = {}; kept = {}; freshAt = {}; order = []; unfolded = whole = false; openAt = Date.now();
    btn.setAttribute("aria-expanded", "true"); btn.classList.add("is-open");
    paint(); ask(900000);
    pop.scrollTop = 0; pop.classList.remove("pp-open"); void pop.offsetWidth; pop.classList.add("pp-open");
    try { pop.focus({ preventScroll: true }); } catch(e){}
    if (root.TPSfx) TPSfx.play("bell"); swing(false);
    if (root.CloseWatcher) try { watcher = new root.CloseWatcher(); watcher.onclose = function(){ watcher = null; close(); }; } catch(e){ watcher = null; }   // the phone's back
  }
  function close(silent){
    if (!openAt) return; openAt = 0;
    var inside = pop.contains(document.activeElement);
    pop.classList.remove("pp-open"); btn.setAttribute("aria-expanded", "false"); btn.classList.remove("is-open");
    if (watcher){ var x = watcher; watcher = null; x.onclose = null; try { x.destroy(); } catch(e){} }
    if (inside && silent !== true && btn.isConnected) try { btn.focus({ preventScroll: true }); } catch(e){}
    if (silent !== true && root.TPSfx) TPSfx.play("bellOff");
    paint();
  }
  document.addEventListener("pointerdown", function(ev){ if (openAt && !pop.contains(ev.target) && !btn.contains(ev.target) && !(ev.target.closest && ev.target.closest(".tc-backdrop"))) close(); }, true);
  document.addEventListener("keydown", function(ev){ if (ev.key === "Escape" && openAt && !document.documentElement.classList.contains("tc-open")) close(); });
  document.addEventListener("focusin", function(ev){ if (openAt && ev.target !== document.body && !pop.contains(ev.target) && ev.target !== btn && !(ev.target.closest && ev.target.closest(".tc-backdrop"))) close(true); });

  // ── What stands in front of the player anyway has been seen ──
  var SEES = { "home.html": "ri", "friends.html": "f", "review.html": "r", "profile.html": "a", "house.html": "g", "admin.html": "q" }, sees = SEES[(location.pathname.split("/").pop() || "index.html")] || "";
  function look(){
    if (!sees || document.hidden || document.prerendering || !heard || quiet()) return;
    var keys = [];
    list().forEach(function(i){ var k = i.keys[0].charAt(0); if (i.fresh && sees.indexOf(k) >= 0 && (k !== "i" || root.__rrgInvitesVisible === true)) keys = keys.concat(i.keys); });
    if (keys.length) saw(keys);
  }

  // ── Room for it ──
  // The menu, the bell and the face stay whole on every width. What gives way, one after the other, until it fits: the site's
  // name beside the logo, the player's name, the friends (one tap away in the menu), the logo, the gaps. Measured, not guessed: with a
  // music button, friends and "Return to Session" there are too many combinations for fixed widths.
  var FIT = ["", "word", "word name", "word friends", "word friends name", "word friends name mark", "word friends name mark tight"], watched = null, ro = null, mo = null;
  function fits(bar){
    var face = bar.lastElementChild; while (face && !face.offsetWidth) face = face.previousElementSibling; if (!face) return true;
    var r = face.getBoundingClientRect(), edge = bar.getBoundingClientRect().right - (parseFloat(getComputedStyle(bar).paddingRight) || 0), name = face.classList.contains("tb-chip") && face.lastElementChild;
    if (r.right > edge + 1 || r.width < 39) return false;
    return !name || !name.getClientRects().length || name.tagName !== "SPAN" || name.clientWidth >= 36 || name.scrollWidth <= name.clientWidth + 1 && name.offsetHeight < 28;
  }
  function fit(){
    var bar = document.querySelector(".topbar"), n = 0; if (!bar || !bar.offsetWidth) return;
    do { "word name friends mark tight".split(" ").forEach(function(c){ bar.classList.toggle("fit-" + c, (" " + FIT[n] + " ").indexOf(" " + c + " ") >= 0); }); size(); } while (!fits(bar) && ++n < FIT.length);
  }
  function room(){
    var bar = document.querySelector(".topbar"); if (!bar || bar === watched) return; watched = bar;
    if (ro) ro.disconnect(); if (mo) mo.disconnect();
    if (root.ResizeObserver){ ro = new ResizeObserver(fit); ro.observe(bar); }
    if (root.MutationObserver){ mo = new MutationObserver(fit); mo.observe(bar, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["hidden"] }); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    fit();
  }

  // ── The name once ──
  // The owner, 28 Dec 2026: the pill at the top left and the big logo said 13 Pages twice. A page whose <html> has data-name carries the big
  // one (Home, Origin, sign-in): "logo" while that is in view, "bar" once two thirds of it are under the bar or the page has it folded away,
  // as Home does over the garage on a phone. How it looks: shell-pills.css, the name once. An observer watches, the page does nothing while it
  // scrolls. Before the first press, turn or key the change is made at once: a page that opens further down opens as it is.
  var named = false, wide = null, was = null;
  // the new width is there at once, never in a slide: fit() reads the bar right after
  function size(){
    var h = document.documentElement, m = named && document.querySelector(".tb-mark"); if (!m) return;
    if (wide && m !== was){ if (was) wide.unobserve(was); wide.observe(was = m); }
    var w = (m.offsetWidth ? m.offsetWidth + 3 : 0) + "px", on = h.classList.contains("tb-slides"); if (w === h.style.getPropertyValue("--tb-name")) return;
    h.classList.remove("tb-slides"); h.style.setProperty("--tb-name", w); void m.offsetWidth; if (on) h.classList.add("tb-slides");
  }
  function once(){
    var h = document.documentElement, big = document.querySelector(".logo-band .logo-shine"), LINE = 56; if (named || !h.hasAttribute("data-name") || !document.querySelector(".topbar")) return; named = true;
    if (!big || !root.IntersectionObserver) return h.setAttribute("data-name", "bar");
    function now(){
      var r = big.getBoundingClientRect(), there = r.height > 20 && big.closest(".logo-band").offsetWidth > 40 && r.bottom - Math.max(LINE, r.top) > r.height * .34, to = there ? "logo" : "bar";
      if (h.getAttribute("data-name") !== to) h.setAttribute("data-name", to);
    }
    now(); new IntersectionObserver(now, { rootMargin: "-" + LINE + "px 0px 0px 0px", threshold: [0, .34, .5, 1] }).observe(big);
    var first = ["wheel", "touchstart", "pointerdown", "keydown"];
    function moves(){ h.classList.add("tb-slides"); first.forEach(function(k){ root.removeEventListener(k, moves, true); }); root.removeEventListener("scroll", now); }
    first.forEach(function(k){ root.addEventListener(k, moves, { capture: true, passive: true }); }); root.addEventListener("scroll", now, { passive: true });
    // how wide the name is: the word goes on a phone and where the bar is full (fit). The bar is drawn anew when somebody signs in
    wide = root.ResizeObserver && new ResizeObserver(size);
    size(); if (root.MutationObserver) new MutationObserver(size).observe(document.querySelector(".topbar"), { childList: true });
  }

  // ── When to look again ──
  var due = 0;
  function sync(){ if (due) return; due = 1; Promise.resolve().then(function(){ due = 0; follow(); paint(); }); }
  // ── What scrolls under the bar (v2.556.0) ──
  // The owner, 26 Dec 2026, on his phone: the bell lay on the words of a card. Once something
  // is under the bar, body.is-under lets it melt away there (shell-pills.css), on every page.
  function under(){
    var home = document.body.classList.contains("home-page"), first = home ? [].concat.apply([], [".logo-band", "#homeMain"].map(function(q){ var e = document.querySelector(q), r = e && e.getBoundingClientRect(); return r && r.height > 10 ? [r.top] : []; })) : [];
    document.body.classList.toggle("is-under", home ? first.length > 0 && Math.min.apply(null, first) < 64 : window.scrollY > 8);
  }
  function start(){
    here(); follow(); paint(); room(); once();
    var late = 0; window.addEventListener("scroll", function(){ if (!late) late = requestAnimationFrame(function(){ late = 0; under(); }); }, { passive: true }); under();
    if (root.TPShells) TPShells.onChange(sync);
    var st = document.getElementById("stageRoot");
    if (root.MutationObserver){ new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["class"] }); if (st) new MutationObserver(sync).observe(st, { attributes: true, attributeFilter: ["data-stage", "data-beat"] }); }
    // the game's own clock moves a count or the podium on without telling anybody
    if (st || document.getElementById("impStage") || typeof impState !== "undefined") setInterval(function(){ if (btn && quiet() !== wasQuiet) paint(); }, 400);
    var day = today(), n = 0;
    setInterval(function(){ if (document.hidden) return; here(); look(); if (today() !== day){ day = today(); paint(); } if (++n % 4 === 0 && !quiet()) ask(DAY); }, 1500);
    if (root.TPSfx && TPSfx.preload) TPSfx.preload(root.TPDoor && root.TPDoor.ON ? ["bell", "bellOff", "knock"] : ["bell", "bellOff"]);      // v2.410.0: at once, twelve kilobytes: a press may come any moment (it was after four seconds)
    setTimeout(paint, 4100);
  }
  document.addEventListener("tp-lang-change", function(){ kept = {}; sync(); });
  document.addEventListener("tp-backdrop-change", sync);
  document.addEventListener("visibilitychange", function(){ if (!document.hidden){ here(); sync(); } });
  root.addEventListener("storage", function(ev){ if (ev.key === KEY && who === "guest"){ var v = read(KEY); if (v && v.who === who) seen = v.k || {}; } if (/^(tp_bell|tp_house|tp_mine|rrgGuestReview)/.test(ev.key || "")) sync(); });
  root.addEventListener("pagehide", function(){ close(true); hush(); });
  document.addEventListener("tp-reviews-change", function(){ paint(); });
  root.TPBell = { use: function(o){ own = o; }, sync: sync, place: function(){ paint(); room(); }, saw: function(k){ saw(k); }, dues: dues, open: open, close: function(){ close(true); }, isOpen: function(){ return !!openAt; }, calling: function(){ return !!line; }, quiet: quiet, came: function(kind){ loaded[kind] = true; }, core: root.TPBellCore };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})(typeof window !== "undefined" ? window : globalThis);
