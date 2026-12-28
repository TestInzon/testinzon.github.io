/* stickers.js · what friends leave in each other's garages: a sticker or a verse (the owner, 28 Dec 2026: "Stickers when looked into show who they
   received it from and when. Friends only. They can be removed from wall and trashed or removed and stashed away or even just kept there. Stashed
   stickers or verses can be accessed in the house to be viewed / placed on the wall again some other time later").
   Chosen, never typed: sixty stickers of our own (assets/stickers), and twenty-four kind verses.

   · A gift stands on the GIVER's own profile, users/<giver>/profile/gifts/<friend>/<key> = { k, t }, like a wave (app-common.js). Only friends can
     read it and nobody else can write it, so no sticker ever carries a wrong name, and no Firebase rule had to change. One a day for each friend,
     and no more than WAIT at a time until they have looked. It goes once the other side has collected it (profile/got).
   · My house collects them into users/<me>/stickers/<giver>_<key> = { f, n, t, k, s, at, w }: who, their name then, when, what; s: "up" on the wall,
     "in" the stash, "no" binned (kept as a short note, or it would come again); at: where, one place for each character's garage; w: not looked at.
     Each in a transaction, so two devices never collect one twice. A full wall: the new one waits in the stash. Nothing is ever thrown away by itself.
   · Whoever visits sees the wall as users/<me>/trackers/wall tells it: what and when, never from whom. Only their own they know again.
   · Blocked: all of theirs come off, and come back if they are let in again. No friend any more: what they gave stays.
   The drawing in 3D: stickers3d.js. The pages: house.js, garage-visit.js, home-room.js; the bell: bell.js. Checked by tests/check-v2-stickers.js. */
(function(root){
  "use strict";
  if (root.TPStickersOn === false) return;      // the one switch for all of it stands at the top of bell.js

  // ── The core ── no page, no clock: the check runs it
  var DAY = 86400000, MOST = 12, WAIT = 5, KEEP = 400, HOUR = 3600000;
  var WHO = ["dolphin", "wombat", "turtle", "cockatoo", "koala", "platypus", "kookaburra", "kangaroo", "wallaby", "magpie"], MOODS = ["hello", "lovely", "bravo", "thanks", "strong", "play"];
  // Kind ones only: a verse of judgement on somebody's wall would be a hard word from a friend
  var VERSES = ["1:3", "1:8", "3:8", "3:20", "4:11", "5:10", "5:13", "7:12", "7:17", "11:15", "15:3", "19:6", "19:7", "19:9", "21:1", "21:3", "21:4", "21:5", "21:7", "21:23", "22:5", "22:14", "22:17", "22:21"];
  function verse(k){ var m = /^v-(\d+)-(\d+)$/.exec(k || ""); return m && VERSES.indexOf(m[1] + ":" + m[2]) >= 0 ? [+m[1], +m[2]] : null; }
  function knows(k){ var p = String(k || "").split("-"); return !!verse(k) || p.length === 2 && WHO.indexOf(p[0]) >= 0 && MOODS.indexOf(p[1]) >= 0; }
  function num(v){ return typeof v === "number" && isFinite(v) ? v : 0; }
  function sameDay(a, b){ return new Date(a).toDateString() === new Date(b).toDateString(); }
  function list(store, state, blocked){ return Object.keys(store || {}).filter(function(id){ var r = store[id]; return r && r.s === state && knows(r.k) && !(blocked || {})[r.f]; }).map(function(id){ var r = store[id]; return { id: id, f: r.f, n: r.n || "", t: num(r.t), k: r.k, s: r.s, at: r.at || {}, w: !!r.w }; }).sort(function(a, b){ return a.t - b.t || (a.id < b.id ? -1 : 1); }); }
  // What the friends gave that isn't here yet. infos: { uid: { name, gifts } }
  function arriving(store, infos, blocked, now){
    var out = [], up = list(store, "up", blocked).length, all = Object.keys(store || {}).filter(function(id){ return (store[id] || {}).s !== "no"; }).length;
    Object.keys(infos || {}).forEach(function(f){ if ((blocked || {})[f]) return; var g = infos[f].gifts || {}; Object.keys(g).forEach(function(key){ var e = g[key] || {}, id = f + "_" + key; if (!/^[\w-]{1,40}$/.test(key) || !knows(e.k) || !num(e.t) || e.t > now + DAY || (store || {})[id]) return; out.push({ id: id, f: f, n: String(infos[f].name || "").slice(0, 40), t: e.t, k: e.k }); }); });
    out.sort(function(a, b){ return a.t - b.t || (a.id < b.id ? -1 : 1); }); out.over = Math.max(0, all + out.length - KEEP); out.length = Math.max(0, out.length - out.over);
    out.forEach(function(e){ e.s = up < MOST ? "up" : "in"; if (e.s === "up") up++; }); return out;
  }
  // The short notes of binned ones whose gift is gone from the giver's side too
  function done(store, infos){ return Object.keys(store || {}).filter(function(id){ var r = store[id] || {}; return r.s === "no" && infos[r.f] && infos[r.f].known && !(infos[r.f].gifts || {})[id.slice(String(r.f).length + 1)]; }); }
  // May I leave one there now? "", "today", "waiting"
  function may(gifts, got, now){ var L = Object.keys(gifts || {}).map(function(k){ return num((gifts[k] || {}).t); }); return L.some(function(t){ return t <= now + 60000 && sameDay(t, now); }) ? "today" : L.filter(function(t){ return t > num(got); }).length >= WAIT ? "waiting" : ""; }
  function old(gifts, got, now){ return Object.keys(gifts || {}).filter(function(k){ var t = num((gifts[k] || {}).t); return t < num(got) - HOUR && now - t > DAY + 2 * HOUR; }); }
  function mark(s){ var h = 2166136261; for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); }      // says "yours" to whoever gave it, and nothing to anybody else
  function tell(up, avatar){ return avatar + "|" + up.map(function(e){ var key = e.id.slice(e.f.length + 1); return [key, mark(e.f + "|" + key), e.k, e.t, e.at[avatar] || ""].join(","); }).join("|"); }      // plain letters only: quotes would not come through safe.js
  function hear(s, avatar, me, mine){      // mine: what I left there and they haven't collected
    var L = String(s || "").split("|"), a = L.shift(), had = {}; L = L.slice(0, MOST).map(function(e){ e = e.split(","); e[3] = +e[3]; return e; });
    var out = L.filter(function(e){ return e[0] && knows(e[2]) && num(e[3]) && !had[e[0]] && (had[e[0]] = 1); }).map(function(e){ return { id: e[0] + "." + e[1], k: e[2], t: e[3], mine: e[1] === mark(me + "|" + e[0]), at: a === avatar && /^-?\d+\.-?\d+\.-?\d+\.\d+$/.test(e[4] || "") ? e[4] : "" }; });
    Object.keys(mine || {}).forEach(function(key){ var e = mine[key] || {}; if (!had[key] && knows(e.k) && num(e.t) && out.length < MOST) out.push({ id: key + "." + mark(me + "|" + key), k: e.k, t: e.t, mine: true, at: "" }); });
    return out.sort(function(a, b){ return a.t - b.t || (a.id < b.id ? -1 : 1); });
  }
  /* The badge "Every good gift!" (stk_all, James 1:17, v2.708.0): a sticker of each of the ten characters, whoever gave it and whatever became of it since.
     Every new one carries c until it has been noted at stats/stuck, in one go with taking the c away: a page closed in between loses nothing, one is never
     noted twice, and after a fresh start (fresh.js) old ones on the wall don't bring the badge back */
  function noted(store){ var up = {}; Object.keys(store || {}).forEach(function(id){ var r = store[id] || {}, who = String(r.k || "").split("-")[0]; if (!r.c) return; up["stickers/" + id + "/c"] = null; if (WHO.indexOf(who) >= 0) up["stats/stuck/" + who] = true; }); return up; }
  function met(stuck){ return WHO.filter(function(w){ return (stuck || {})[w]; }); }
  root.TPStickersCore = { noted: noted, met: met, WHO: WHO, MOODS: MOODS, VERSES: VERSES, MOST: MOST, WAIT: WAIT, KEEP: KEEP, knows: knows, verse: verse, list: list, arriving: arriving, done: done, may: may, old: old, tell: tell, hear: hear, mark: mark };
  if (typeof document === "undefined") return;

  // ── Words ──
  var MOOD = { hello: ["Hello!", "안녕하세요!"], lovely: ["Lovely garage!", "차고가 멋져요!"], bravo: ["Well done!", "참 잘했어요!"], thanks: ["Thank you!", "고마워요!"], strong: ["You can do it!", "할 수 있어요!"], play: ["Let's play!", "같이 놀아요!"] };
  var SAY = { from: ["From {name}", "{name}님이 줬어요"], some: ["a friend", "친구"], mine: ["You left this", "내가 남겼어요"], theirs: ["From a friend of {name}", "{name}님의 친구가 남겼어요"] };      // what the circle says, for whoever looks round (aim.js)
  var VER = (function(){ try { return (/\?v=[\d.]+/.exec(document.currentScript.src) || [""])[0]; } catch(e){ return ""; } })(), ART = "assets/stickers/", ARTV = "?v=2";
  function ko(){ return RRG.langPref() === "ko" ? 1 : 0; }
  function ref(k){ var v = verse(k); return v ? (ko() ? "계 " : "Rv ") + v[0] + ":" + v[1] : ""; }
  function name(k){ return verse(k) ? ref(k) : MOOD[k.split("-")[1]][ko()]; }
  function when(t, clock){ try { return new Intl.DateTimeFormat(ko() ? "ko" : "en-AU", clock ? { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" } : { day: "numeric", month: "short" }).format(t); } catch(e){ return new Date(t).toLocaleDateString(); } }
  // The verse in the reader's language
  function version(){ return ko() ? "korean" : "niv2011"; }      // as in Reviews
  var asked = {};
  function text(k, then){
    var v = verse(k), ver = version(), P = root.__TRANS_PARTS = root.__TRANS_PARTS || {}; if (!v) return "";
    if (P[ver]){ var c = P[ver].filter(function(c){ return c.chapter === v[0]; })[0], q = c && c.verses.filter(function(e){ return parseInt(e[0], 10) === v[1]; })[0]; return q ? q[1] : ""; }
    if (!asked[ver]) asked[ver] = new Promise(function(ok){ var s = document.createElement("script"); s.src = "translations-" + ver + ".js" + VER; s.onload = ok; s.onerror = function(){ delete asked[ver]; ok(); }; document.head.appendChild(s); }).then(function(){ if (P[ver]) told(); });
    if (then) asked[ver].then(then); return "";
  }
  var PAPER = [["#fff8e4", "#e9b949"], ["#eaf6ff", "#5aa4dc"], ["#fdeef1", "#e0798f"], ["#ecf8ec", "#63b26b"]];
  function paper(k){ return PAPER[VERSES.indexOf(verse(k).join(":")) % PAPER.length]; }
  function html(k, big){
    if (verse(k)){ var p = paper(k), t = text(k); return '<span class="stk stk-v' + (big ? " big" : "") + '" style="--paper:' + p[0] + ";--tape:" + p[1] + '"><i></i><b>' + ref(k) + "</b>" + (t ? "<em" + (t.length > (ko() ? 70 : 135) ? ' class="long"' : "") + ">" + escapeHTML(t) + "</em>" : "") + "</span>"; }
    return '<span class="stk"><img src="' + ART + k + ".webp" + ARTV + '" alt="" width="384" height="384"><img src="' + ART + "w-" + k.split("-")[1] + (ko() ? "-ko" : "-en") + ".webp" + ARTV + '" alt="" width="384" height="384"></span>';
  }
  // ── The same as a picture, for the walls in 3D ──
  function img(src){ return new Promise(function(ok, no){ var i = new Image(); i.onload = function(){ ok(i); }; i.onerror = no; i.src = src; }); }
  function pic(k){
    var S = 384, c = document.createElement("canvas"), x = c.getContext("2d"); c.width = c.height = S;
    if (!verse(k)) return Promise.all([img(ART + k + ".webp" + ARTV), img(ART + "w-" + k.split("-")[1] + (ko() ? "-ko" : "-en") + ".webp" + ARTV)]).then(function(L){ x.shadowColor = "rgba(20,24,34,.45)"; x.shadowBlur = 14; x.shadowOffsetX = 3; x.shadowOffsetY = 6; x.drawImage(L[0], 14, 10, S - 28, S - 28); x.shadowColor = "transparent"; x.drawImage(L[1], 14, 10, S - 28, S - 28); return c; });
    var go = function(){
      var p = paper(k), t = text(k), face = ko() ? "'Noto Sans KR', sans-serif" : "Lexend, 'Noto Sans KR', sans-serif", w = S - 64, h = S - 78, X = 32, Y = 42;
      x.shadowColor = "rgba(20,24,34,.42)"; x.shadowBlur = 14; x.shadowOffsetX = 3; x.shadowOffsetY = 6; x.fillStyle = p[0]; x.beginPath(); x.roundRect(X, Y, w, h, 14); x.fill(); x.shadowColor = "transparent";
      x.strokeStyle = p[1]; x.lineWidth = 4; x.beginPath(); x.roundRect(X + 10, Y + 10, w - 20, h - 20, 8); x.stroke();
      x.save(); x.translate(S / 2, Y + 1); x.rotate(-.04); x.globalAlpha = .82; x.fillStyle = p[1]; x.fillRect(-58, -18, 116, 34); x.globalAlpha = 1; x.restore();
      x.fillStyle = "#1d2b3f"; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.font = "700 50px " + face; x.fillText(ref(k), S / 2, Y + 82);
      var size = 34, L; for (; size > 13; size--){ x.font = "500 " + size + "px " + face; L = []; var line = ""; t.split(" ").forEach(function(q){ var n = line ? line + " " + q : q; if (x.measureText(n).width > w - 52 && line){ L.push(line); line = q; } else line = n; }); L.push(line); if (L.length * size * 1.28 < h - 118) break; }
      var y0 = Y + 100 + (h - 118 - L.length * size * 1.28) / 2 + size; L.forEach(function(q, i){ x.fillText(q, S / 2, y0 + i * size * 1.28); }); return c;
    };
    var fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load("700 50px Lexend"), document.fonts.load("500 30px 'Noto Sans KR'", "가")]).catch(function(){}) : Promise.resolve();
    return fonts.then(function(){ return text(k) ? go() : new Promise(function(ok){ text(k, function(){ ok(go()); }); }); });
  }

  // ── The account ──
  var store = null, uid = "", ref_ = null, cb = null, cbs = [], fresh = "", now = function(){ return RRG.serverNow ? RRG.serverNow() : Date.now(); }, busy = {}, toldWall = null, gotAt = 0;
  function told(){ cbs.slice().forEach(function(f){ try { f(); } catch(e){ console.warn("stickers", e); } }); }
  function db(p){ return RRG._db.ref("users/" + uid + (p ? "/" + p : "")); }
  function quiet(p){ return Promise.resolve(p).then(function(){ return true; }, function(){ return false; }); }
  var WALL_KEY = "tp_stickers|";      // the wall is there with the garage, before the account has answered
  function follow(){
    var u = RRG.user ? RRG.user.uid : ""; if (u === uid) return; if (ref_) try { ref_.off("value", cb); } catch(e){} ref_ = cb = null; uid = u; store = null; toldWall = null; gotAt = 0; busy = {}; if (!u || !RRG._db){ uid = u && RRG._db ? u : ""; return; }
    try { store = JSON.parse(localStorage.getItem(WALL_KEY + u) || "null"); } catch(e){}
    ref_ = db("stickers"); cb = function(s){ var first = !store; store = s.val() || {}; follow.known = true; try { localStorage.setItem(WALL_KEY + uid, JSON.stringify(store)); } catch(e){} told(); collect(); note(); if (first) told(); }; follow.known = false; ref_.on("value", cb, function(){});
  }
  function infos(){ var o = {}; Object.keys(RRG.friends || {}).forEach(function(f){ var i = (RRG.friendInfo || {})[f]; if (i && i.name) o[f] = { name: i.name, gifts: i.gifts || null, known: i.gifts !== undefined }; }); return o; }
  var soon = 0;
  function collect(){
    clearTimeout(soon); if (!uid || !follow.known || !RRG._db) return;
    var I = infos(), L = arriving(store, I, RRG.blocked, now()), u = uid;
    L.forEach(function(e){ if (busy[e.id]) return; busy[e.id] = 1; var rec = { f: e.f, n: e.n, t: e.t, k: e.k, s: e.s, w: 1 }; if (!verse(e.k)) rec.c = 1;
      if (!fresh && e.s === "up") fresh = e.id;
      quiet(db("stickers/" + e.id).transaction(function(cur){ return cur === null ? rec : undefined; }, undefined, false)).then(function(){ setTimeout(function(){ if (uid === u) delete busy[e.id]; }, 4000); }); });
    /* all friends are here and all of theirs are in: tell them, so that their side can tidy up */
    var all = Object.keys(RRG.friends || {}), whole = RRG._friendsLoaded !== false && all.every(function(f){ return I[f] && I[f].known; }); if (!whole || L.length || L.over) { publish(); return; }
    var last = 0; Object.keys(I).forEach(function(f){ if ((RRG.blocked || {})[f]) return; Object.keys(I[f].gifts || {}).forEach(function(k){ last = Math.max(last, num((I[f].gifts[k] || {}).t)); }); });
    if (last > Math.max(gotAt, num((RRG.profile || {}).got))){ gotAt = now(); quiet(db("profile/got").set(firebase.database.ServerValue.TIMESTAMP)); }
    var gone = done(store, I); if (gone.length){ var up = {}; gone.slice(0, 50).forEach(function(id){ up[id] = null; }); quiet(db("stickers").update(up)); }
    publish();
  }
  function note(){ var up, u = uid; if (!u || !follow.known || !RRG._db || note.on === u) return; up = noted(store); if (!Object.keys(up).length) return; note.on = u; quiet(db("").update(up)).then(function(ok){ note.on = ""; if (ok) note(); }); }      // those that came meanwhile
  function earn(){ if (RRG.user && RRG._statsOf === RRG.user.uid && met((RRG.stats || {}).stuck).length === WHO.length && !(RRG.achievements || {}).stk_all) RRG.unlockAchievement("stk_all"); }
  function avatar(){ var a = avatarById((RRG.identity() || {}).avatarId); return a ? a.id : ""; }
  function publish(){
    if (!uid || !follow.known) return; var u = uid, a = avatar(); if (!a) return;
    if (toldWall === null){ toldWall = undefined; db("trackers/wall").once("value").then(function(s){ if (u === uid){ toldWall = s.val() || ""; publish(); } }, function(){ if (u === uid) toldWall = null; }); return; }
    if (toldWall === undefined) return; var up = list(store, "up", RRG.blocked), s = up.length ? tell(up, a) : ""; if (s === toldWall) return; toldWall = s; quiet(db("trackers").update({ wall: s || null }));
  }
  // My own old gifts, once they have been collected
  function tidy(){ var G = (RRG.profile || {}).gifts || {}, up = {}, n = 0; if (!uid || tidy.at && Date.now() - tidy.at < 600000) return; Object.keys(G).forEach(function(f){ var i = (RRG.friendInfo || {})[f], L = RRG.friends && RRG.friends[f] ? i && i.got ? old(G[f], i.got, now()) : [] : RRG._friendsLoaded === true ? old(G[f], now(), now()) : []; L.forEach(function(k){ up[f + "/" + k] = null; n++; }); }); if (n){ tidy.at = Date.now(); quiet(db("profile/gifts").update(up)); } }

  function change(id, up){ var rec = store && store[id]; if (!rec || !uid) return Promise.resolve(false); Object.keys(up).forEach(function(k){ if (up[k] === null) delete rec[k]; else rec[k] = up[k]; }); told(); publish(); return quiet(db("stickers/" + id).update(up)); }
  var API = {
    MOST: MOST, WHO: WHO, MOODS: MOODS, VERSES: VERSES.map(function(v){ return "v-" + v.replace(":", "-"); }), isVerse: function(k){ return !!verse(k); }, knows: knows,
    name: name, ref: ref, text: text, when: when, html: html, pic: pic, mood: function(m){ return MOOD[m][ko()]; }, size: function(){ return store ? list(store, "up", RRG.blocked).length + list(store, "in", RRG.blocked).length : 0; },
    known: function(){ return !uid || !!store; }, wall: function(){ return list(store, "up", RRG.blocked); }, stash: function(){ return list(store, "in", RRG.blocked).reverse(); }, one: function(id){ var r = store && store[id]; return r && r.s !== "no" && !(RRG.blocked || {})[r.f] ? Object.assign({ id: id }, r) : null; },
    down: function(id){ return change(id, { s: "in", w: null }); }, up: function(id){ if (API.wall().length >= MOST) return Promise.resolve(false); fresh = id; return change(id, { s: "up", w: null }); },
    bin: function(id){ var r = store && store[id]; if (!r) return Promise.resolve(null); var had = JSON.parse(JSON.stringify(r)), left = { f: r.f, t: r.t, s: "no" }; if (r.c){ left.k = r.k; left.c = 1; } store[id] = left; told(); publish(); return quiet(db("stickers/" + id).set(left)).then(function(ok){ return ok ? had : null; }); },
    back: function(id, had){ if (!store) return Promise.resolve(false); store[id] = had; if (had.s === "up") fresh = id; told(); publish(); return quiet(db("stickers/" + id).set(had)); },
    place: function(id, who, at){ var r = store && store[id]; if (!r || !uid) return; r.at = r.at || {}; r.at[who] = at; publish(); told(); return quiet(db("stickers/" + id + "/at/" + who).set(at)); },
    seen: function(id){ var r = store && store[id]; if (r && r.w) change(id, { w: null }); }, news: function(){ return list(store, "up", RRG.blocked).concat(list(store, "in", RRG.blocked)).filter(function(e){ return e.w; }); },
    // for house3d.js: my own wall in this character's garage; a friend's
    mine: function(who){ return { list: API.wall().map(function(e){ return { key: e.id, kind: e.k, at: (e.at || {})[who] || "", name: SAY.from[ko()].replace("{name}", e.n || SAY.some[ko()]) + " · " + when(e.t) }; }), art: pic, fresh: fresh, ver: version() }; },
    theirs: function(f, who, just){ return { list: API.at(f, who).map(function(e){ return { key: e.id, kind: e.k, at: e.at, name: e.mine ? SAY.mine[ko()] : SAY.theirs[ko()].replace("{name}", ((RRG.friendInfo || {})[f] || {}).name || "") }; }), art: pic, fresh: just || "", ver: version() }; },
    at: function(f, who){ var i = (RRG.friendInfo || {})[f] || {}; return hear((i.trackers || {}).wall, who, uid, ((RRG.profile || {}).gifts || {})[f]); },
    may: function(f){ return may(((RRG.profile || {}).gifts || {})[f], ((RRG.friendInfo || {})[f] || {}).got, now()); },
    give: function(f, k){
      if (!RRG.user || !RRG.profile || !(RRG.friends || {})[f] || !knows(k) || API.may(f) || navigator.onLine === false) return Promise.resolve("");      // without a line it would go up by itself hours later
      var key = Math.floor(now()).toString(36) + Math.random().toString(36).slice(2, 5), id = key + "." + mark(uid + "|" + key), at = now(), up = {}; up[f + "/" + key] = { k: k, t: firebase.database.ServerValue.TIMESTAMP };
      return Promise.race([db("profile/gifts").update(up).then(function(){ return true; }), new Promise(function(ok){ setTimeout(ok, 9000, false); })]).then(function(ok){
        if (!ok) return ""; var G = RRG.profile.gifts = RRG.profile.gifts || {}; G[f] = G[f] || {}; if (!G[f][key]) G[f][key] = { k: k, t: at }; told(); return id; }).catch(function(){ return ""; });
    },
    met: function(){ return !RRG.user || RRG._statsOf !== RRG.user.uid || !RRG.achievements || RRG.achievements.stk_all ? null : met((RRG.stats || {}).stuck); },      // of how many of the ten there is one so far; null: not known, or all had
    ready: function(){ follow(); collect(); tidy(); }, onChange: function(f){ cbs.push(f); }
  };
  root.TPStickers = API;
  if (typeof RRG !== "undefined" && RRG.onChange) RRG.onChange(function(){ follow(); clearTimeout(soon); soon = setTimeout(function(){ collect(); tidy(); note(); earn(); }, 120); });
  document.addEventListener("tp-lang-change", told);
})(typeof window !== "undefined" ? window : globalThis);
