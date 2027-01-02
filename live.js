/* live.js — v2.131.0 · the players in a room see each other live
   ─────────────────────────────────────────────────────────────
   The owner, 25 Dec 2026: "the games should really feel like they are
   competing with other people. And should feel live, especially if
   they're away from each other … see everyone's whereabouts, like what
   are they thinking … even if it means being able to see each other's
   cursors, with their avatar or name on it."

   One file for every game, and for anything else people do together:
   · pointers: in a lobby, between rounds and wherever a page says the
     players are free, each player's avatar and name stands where they
     point; on a phone it goes to where they tap or type;
   · places: while they play, the page says which element a player has got
     to, and they stand in it (Stamp the Word: the blank they are on);
   · what they are doing, beside their name and over their car: typing,
     thinking, on a run, a slip, away.

   What goes over the wire: one short text, "lv", in the player's own
   seat. A phone and a computer lay the same page out differently, so it
   is never a place on the screen: it is a named part of the page and how
   far across and down that part ("s3.50.40": the fourth seat card). Only
   parts a page has listed are ever named, so a private card, a vote or a
   word bank cannot be told on.

   The free plan has 100 places and 10 GB a month, so:
   · nothing is sent when nobody else is there to see it, when the page is
     hidden, or when nothing changed;
   · a pointer is sent at most every 0.8 to 1.9 seconds (longer in a fuller
     room, and with more than ten only a tap or typing is) and glides between; during a round the state rides along with
     the progress the game writes anyway;
   · "lv" alone never redraws the page (take() below).
   Everything moves by transform. With reduced motion nothing glides. */
(function(){
"use strict";
if (typeof document === "undefined" || !document.createElement) return;
var FORM = /^(?:([a-z]{1,2}\d{0,2}|w\d{1,2}-\d{1,3}-\d{1,3})\.(\d{1,3})\.(\d{1,3})([tp]?)|(z)|h(\d{1,3})|(o)\d{1,3})$/;
var THINK_MS = 5000, TYPE_MS = 2600, FADE_MS = 14000, SLIP_MS = 1800;
var COLOUR = { dolphin: "#1874B4", wombat: "#8A5530", turtle: "#2F7F2C", cockatoo: "#A85B08", koala: "#4A4F57",
  platypus: "#5A3A22", kookaburra: "#1F5FA8", magpie: "#2F353D", kangaroo: "#B5501A", wallaby: "#8B2E1E" };
var page = null, layer = null, seen = {}, cursors = {}, lastSig = "", lastSeat = {}, ticker = 0;
var out = { want: "", sent: "", at: 0, timer: 0, typingTill: 0, slips: 0, hot: 0 };

/* Origin loads no app-common.js: there study-room.js stands in for it. */
function t(k, p){ return (typeof RRG !== "undefined" ? RRG : window.TPRoomHub).t(k, p); }
function parse(v){
  var m = typeof v === "string" ? FORM.exec(v) : null;
  if (!m) return {};
  if (m[1]) return { spot: m[1], x: Math.min(100, +m[2]), y: Math.min(100, +m[3]), typing: m[4] === "t", press: m[4] === "p" };
  if (m[5]) return { away: true };
  if (m[7]) return { slip: true };
  return { hot: +m[6] };
}
function room(){ return page && page.room(); }
function zone(){ var r = room(); return page && r && (page.always || r.liveSee !== false) ? page.zone(r) : "off"; }
function others(r){
  var me = page.me(), pl = (r && r.players) || {};
  return Object.keys(pl).filter(function(id){ return id !== me && !pl[id].isBot && pl[id].online !== false; });
}

/* v2.142.0: someone the page keeps quiet (Impostor: out of the round and
   knowing who it is) points at nothing: nothing is
   sent for them, and nothing they sent is drawn. */
function quiet(r, id){ return !!(page.quiet && page.quiet(r, id)); }

/* ── what this player sends ── */
function gap(){ return 600 + 230 * others(room()).length; }
function send(v, soon){
  out.want = v;
  if (out.timer){ if (!soon) return; clearTimeout(out.timer); }
  out.timer = setTimeout(flush, Math.max(soon ? 60 : 0, out.at + gap() - Date.now()));
}
function flush(){
  out.timer = 0;
  var r = room(), ref = page && page.ref();
  if (!r || !ref || out.want === out.sent || zone() === "off" || quiet(r, page.me()) || !others(r).length) return;
  /* A host who has dropped out is about to be replaced: that changes the
     whole room at once, and pointers going on would keep starting it over. */
  if (((r.players || {})[r.hostId] || {}).online === false) return;
  out.sent = out.want; out.at = Date.now();
  ref.child("players/" + page.me() + "/lv").set(out.sent).catch(function(){});
}
/* During a round: the text to write along with the player's progress. */
function ride(){
  var v = document.hidden ? "z" : out.hot >= 3 ? "h" + Math.min(999, out.hot) : "";
  out.want = out.sent = v; out.at = Date.now();
  if (out.timer){ clearTimeout(out.timer); out.timer = 0; }
  return v || null;
}
function spotOf(el, x, y){
  if (!el || !el.closest) return null;
  if (page.spotOf) return page.spotOf(el, x, y);   /* Origin: the word under the pointer ("w0-3-7": chapter, verse, word) */
  for (var i = 0; i < page.spots.length; i++){
    var s = page.spots[i], hit = el.closest(s.sel);
    if (!hit) continue;
    if (s.no && el.closest(s.no)) return null;
    if (!s.each) return { key: s.key, el: hit };
    if (s.key === "s" && window.TPBig && TPBig.big(room()) && (room() || {}).status !== "lobby") return null;   // v2.652.0: there each page has its own team first (teams.js), so the third row is somebody else on another page
    var n = Array.prototype.indexOf.call(document.querySelectorAll(s.sel), hit);   // as find() below counts them; two digits since v2.652.0 (big-room.js)
    return n >= 0 && n < 100 ? { key: s.key + n, el: hit } : null;
  }
  return null;
}
function point(el, x, y, flag, soon){
  if (!page || zone() !== "free") return;
  if (!flag && window.TPBig && TPBig.big(room())) return;   // v2.652.0: with more than ten, thirty arrows would wander over the page: only where somebody taps or types
  var s = spotOf(el, x, y);
  if (!s) return;
  var b = s.el.getBoundingClientRect();
  if (!b.width || !b.height) return;
  var px = Math.round(Math.max(0, Math.min(1, (x - b.left) / b.width)) * 100), py = Math.round(Math.max(0, Math.min(1, (y - b.top) / b.height)) * 100);
  var was = parse(out.want);
  if (!flag && was.spot === s.key && Math.abs(was.x - px) < 3 && Math.abs(was.y - py) < 5) return;
  if (flag === "p" && out.sent === s.key + "." + px + "." + py + "p") px = px ? px - 1 : 1;   /* the same place tapped again is a new tap */
  send(s.key + "." + px + "." + py + (flag || ""), soon);
}
var lastMove = 0;
document.addEventListener("pointermove", function(e){
  if (!page || e.pointerType === "touch" || Date.now() - lastMove < 120) return;
  lastMove = Date.now();
  if (Date.now() < out.typingTill) return;
  point(e.target, e.clientX, e.clientY, "", false);
}, { passive: true });
document.addEventListener("pointerdown", function(e){ if (page) point(e.target, e.clientX, e.clientY, "p", true); }, { passive: true, capture: true });
document.addEventListener("input", function(e){
  if (!page || !e.target || !/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || /^(checkbox|range)$/.test(e.target.type)) return;
  var b = e.target.getBoundingClientRect(), first = Date.now() >= out.typingTill;
  out.typingTill = Date.now() + TYPE_MS;
  if (page.typing) page.typing(e.target);
  if (first) point(e.target, b.left + b.width * 0.3, b.top + b.height * 0.3, "t", true);
  clearTimeout(out.stop);
  out.stop = setTimeout(function(){ if (/t$/.test(out.want)) send(out.want.slice(0, -1), true); }, TYPE_MS);
}, { passive: true, capture: true });
document.addEventListener("visibilitychange", function(){
  if (!page || zone() === "off") return;
  if (document.hidden){ out.back = out.want; out.at = 0; send("z", true); }
  else { out.at = 0; send(out.want === "z" ? (/^[a-z]+[\d-]*\./.test(out.back || "") ? out.back.replace(/[tp]$/, "") : "") : out.want, true); refresh(); }
});

/* ── what this player sees ── */
/* A page hands every room it gets to take(). The live texts are lifted out
   and kept here; true means nothing else changed, so there is nothing to
   draw again. With ten people pointing, that is most of what arrives. */
function take(r){
  var pl = (r && r.players) || {}, now = Date.now(), moved = false;
  Object.keys(pl).forEach(function(id){
    var v = typeof pl[id].lv === "string" ? pl[id].lv : "";
    delete pl[id].lv; delete pl[id].tk;   /* tk: a clock being set (tuneClock) */
    var s = seen[id];
    if (!s){ seen[id] = { v: v, at: v ? now - FADE_MS + 6000 : 0, step: now }; moved = moved || !!v; }
    else if (s.v !== v){ s.v = v; s.at = now; s.fresh = true; moved = true; news(id); }
  });
  Object.keys(seen).forEach(function(id){ if (!pl[id]) delete seen[id]; });
  var sig = JSON.stringify(r), same = sig === lastSig;
  lastSig = sig;
  if (same && moved) refresh();
  return same;
}
/* v2.207.0: with ten in a room, a slow phone spent all its time drawing the
   others' counts, and its own keys came up a second late. The page always
   knows the newest room; when drawing one takes long, and nothing but counts
   has changed, the next drawing waits (half a second at most). Your own seat,
   who is here, who is done and every change of stage are drawn at once. */
/* v2.652.0: in a room of more than ten somebody's news comes every moment, so the line is
   plainly there: the page needn't ask, and thirty pages asking were a third of the traffic. */
function news(id){ if (window.TPBig && page && id !== page.me() && TPBig.big(room())) lineAt = Date.now(); }
var calm = { at: 0, cost: 0, sig: "", timer: 0 };
var COUNTS = /^(progressWords|stRound|stVerse|stWord|stWords|stBackW|claims|chat)$/;
function matters(r){
  var me = page ? page.me() : "";
  return JSON.stringify(r, function(k, v){ return k === me ? JSON.stringify(v) : COUNTS.test(k) ? undefined : v; });
}
function wait(r, again){
  var sig = matters(r), left = Math.min(500, calm.cost * 8) - (performance.now() - calm.at);
  var hold = r.status === "playing" && sig === calm.sig && calm.cost > 12 && left > 4;
  calm.sig = sig;
  if (hold){ if (!calm.timer) calm.timer = setTimeout(function(){ calm.timer = 0; again(); }, left); return true; }
  clearTimeout(calm.timer); calm.timer = 0;
  return false;
}
function drew(from){
  calm.at = performance.now();
  calm.cost = calm.cost * 0.6 + (calm.at - from) * 0.4;
}
/* The page says how far a player has got; a change means they are at it. */
function step(id, n){
  var s = seen[id] || (seen[id] = { v: "", at: 0, step: Date.now() });
  if (s.n !== n){ s.n = n; s.step = Date.now(); news(id); }
}
function botHand(id, now){
  var n = 0;
  for (var i = 0; i < id.length; i++) n = (n * 31 + id.charCodeAt(i)) % 997;
  return ((now / 1000 + n) % 11) < 4 + n % 3 ? "type" : "think";
}
function stateOf(id, p, done){
  var s = seen[id];
  if (!s || !p) return "";
  if (p.online === false) return "off";
  if (done) return "done";
  var v = parse(s.v), now = Date.now();
  if (v.away) return "away";
  if (zone() === "play"){
    if (page.united && page.united(room())) return "type";   /* v2.138.0: with teams, nobody's streak or slip is pointed out */
    if (v.slip && now - s.at < SLIP_MS) return "slip";
    if (now - s.step >= THINK_MS) return "think";
    return v.hot >= 3 ? "hot" + v.hot : "type";
  }
  /* Everyone has something to write (Impostor's clues): writing, or still
     thinking it over. A bot has no hands to watch: its line comes and goes
     like anybody's (that it is a bot is said beside its name, v2.361.0). */
  if (page.turn && page.turn(room(), id)) return p.isBot ? botHand(id, now) : v.typing ? "type" : "think";
  /* A bot that is about to answer in Impostor's chat (impostor-talk.js): how long it types stands where a person's place would. */
  if (p.isBot) return v.spot === "ch" && v.typing && now - s.at < v.x * 100 ? "chat" : "";
  if (v.spot && now - s.at < 20000){
    if (v.typing && v.spot === "ch") return "chat";
    var sp = page.spots.filter(function(q){ return q.key === v.spot || (q.each && v.spot.indexOf(q.key) === 0); })[0];
    return sp && sp.say ? "at:" + sp.say : "";
  }
  return "";
}
function words(state){
  if (!state) return "";
  if (state.indexOf("hot") === 0) return t("lv.hot", { n: state.slice(3) });
  if (state.indexOf("at:") === 0) return t("lv." + state.slice(3));
  if (state === "type" && page.hand) return t("lv." + page.hand);   /* Stamp the Word: nothing is typed there */
  return t("lv." + state);
}

function L(){
  if (layer) return layer;
  layer = document.createElement("div");
  layer.className = "lv-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);
  return layer;
}
var ARROW = '<svg class="lv-arrow" viewBox="0 0 24 26" width="22" height="24"><path d="M3 2 L20 13 L12 14.4 L8.4 22.5 Z" fill="var(--lv)" stroke="#101114" stroke-width="2.4" stroke-linejoin="round"/></svg>';
function cursor(id, p){
  var c = cursors[id];
  if (!c){
    c = document.createElement("div");
    c.className = "lv-cur lv-new";
    c.innerHTML = ARROW + '<span class="lv-who"><img alt=""><b></b><em><i></i><i></i><i></i></em></span>';
    L().appendChild(c);
    cursors[id] = c;
  }
  var src = page.src ? page.src(p) : avatarById(p.avatarId) || avatarById(DEFAULT_AVATAR_ID) ? avatarSrc(p) : "", img = c.querySelector("img"), b = c.querySelector("b");
  if (src && img.getAttribute("src") !== src) img.setAttribute("src", src);
  if (b.textContent !== (p.name || "")) b.textContent = p.name || "";
  c.style.setProperty("--lv", COLOUR[p.avatarId] || "#1450C8");
  return c;
}
function shown(el){
  if (!el || !el.isConnected) return null;
  var b = el.getBoundingClientRect();
  return b.width && b.height ? b : null;
}
/* Where a named part is on THIS screen; on a phone the chat may be folded
   into its button. */
function find(key, id){
  if (page.find) return page.find(key, id);
  for (var i = 0; i < page.spots.length; i++){
    var s = page.spots[i], el = null;
    if (s.each){
      var no = /^([a-z]+)(\d+)$/.exec(key);
      if (!no || no[1] !== s.key) continue;
      el = document.querySelectorAll(s.sel)[+no[2]];
    } else if (s.key === key) el = document.querySelector(s.sel);
    else continue;
    var b = shown(el);
    if (b) return { b: b, fold: false };
    el = s.fold && document.querySelector(s.fold);
    b = shown(el);
    return b ? { b: b, fold: true, fixed: getComputedStyle(el).position === "fixed" } : null;
  }
  return null;
}
function put(c, x, y, cls){
  x = Math.round(x + window.scrollX); y = Math.round(y + window.scrollY);
  var tf = "translate(" + x + "px," + y + "px)";
  /* a name near the right edge opens to the left */
  c.classList.toggle("lv-flip", x > window.scrollX + document.documentElement.clientWidth - 130);
  if (c._tf !== tf){ c._tf = tf; c.style.transform = tf; }
  if (c.dataset.as !== cls) c.dataset.as = cls;
  if (c.classList.contains("lv-new")) requestAnimationFrame(function(){ requestAnimationFrame(function(){ c.classList.remove("lv-new"); }); });
}
function drop(id){ var c = cursors[id]; if (!c) return; delete cursors[id]; c.classList.add("lv-new"); setTimeout(function(){ c.remove(); }, 260); }
/* where the n-th of m small faces stands on a blank: inside it, however narrow it is and however many they are. They stood over the first letters of the next word (Jan 2, 2027) */
function stands(b, at, n, m, w){
  if (at === "under") return b.left + n * 11;
  var step = m > 1 ? Math.min(10, Math.max(0, b.width - w) / (m - 1)) : 0, wide = (m - 1) * step + w;
  return (at === "end" ? b.right - wide + 1 : b.left + (b.width - wide) / 2) + n * step;
}
function paint(){
  var r = room(), z = zone(), keep = {}, now = Date.now(), pl = (r && r.players) || {}, me = page && page.me();
  if (r && z === "free") others(r).forEach(function(id){
    var s = seen[id], v = s && parse(s.v);
    if (!v || !v.spot || now - s.at > (page.fade || FADE_MS) || quiet(r, id)) return;
    var at = find(v.spot, id);
    if (!at) return;
    var c = cursor(id, pl[id]);
    keep[id] = true;
    put(c, at.b.left + at.b.width * (at.fold ? 0.2 : v.x / 100), at.b.top + at.b.height * (at.fold ? 0.1 : v.y / 100), "point");
    c.classList.toggle("lv-typing", !!v.typing);
    c.classList.toggle("lv-rest", now - s.at > 6000);
    if (s.fresh && v.press){ c.classList.remove("lv-press"); void c.offsetWidth; c.classList.add("lv-press"); }
    s.fresh = false;
  });
  if (r && z === "play" && page.carets){
    var on = [], all = page.carets(r).filter(function(q){ return q.id !== me && pl[q.id] && q.el; });
    all.forEach(function(q){
      var b = shown(q.el);
      if (!b) return;
      var n = on.filter(function(e){ return e === q.el; }).length;
      on.push(q.el);
      if (n > 3) return;
      var c = cursor(q.id, pl[q.id]);
      keep[q.id] = true;
      /* in a blank there is room to stand; by a word already there, only
         under it; in the blank being filled in, at its far end */
      var w = 18, x = stands(b, q.at, n, Math.min(4, all.filter(function(e){ return e.el === q.el; }).length), w);
      put(c, x, q.at === "under" ? b.bottom - 6 : b.top + (b.height - w) / 2, q.at);
      c.classList.toggle("lv-rest", stateOf(q.id, pl[q.id]) === "think" || stateOf(q.id, pl[q.id]) === "away");
    });
  }
  Object.keys(cursors).forEach(function(id){ if (!keep[id]) drop(id); });
}
function says(){
  var r = room(), z = zone(), pl = (r && r.players) || {}, me = page && page.me();
  document.querySelectorAll("[data-lv-say]").forEach(function(el){
    var id = el.getAttribute("data-lv-say"), p = pl[id];
    var st = z === "off" || !p || id === me || p.heldOut || quiet(r, id) ? "" : stateOf(id, p, page.done && page.done(r, id));
    if (st === "off") st = "";   /* the seat says so itself */
    var kind = st.replace(/\d+$/, "").replace(/^at:.*/, "at"), txt = words(st);
    if (el.textContent !== txt) el.textContent = txt;
    if (el.dataset.k !== kind) el.dataset.k = kind;
  });
}
/* For the race: what to show over a player's car. */
function over(id){
  var r = room(), p = r && (r.players || {})[id];
  if (!p || zone() !== "play" || id === page.me()) return "";
  var st = stateOf(id, p, page.done && page.done(r, id));
  return st === "think" || st === "away" || st === "slip" ? st : /^hot(\d+)/.test(st) && +st.slice(3) >= 10 ? "hot" : "";
}
var due = 0;
function refresh(){
  if (due || !page) return;
  due = requestAnimationFrame(function(){ due = 0; if (!page) return; paint(); says(); if (page.painted) page.painted(); });
}
function reset(){
  clearTimeout(calm.timer); calm = { at: 0, cost: 0, sig: "", timer: 0 };
  lastSig = ""; seen = {}; out.want = out.sent = ""; out.hot = 0; out.typingTill = 0;
  if (out.timer){ clearTimeout(out.timer); out.timer = 0; }
  Object.keys(cursors).forEach(drop);
}
window.addEventListener("resize", refresh);

/* The server's clock, set properly. Firebase's own figure
   (.info/serverTimeOffset) reads as late as the message that brought it was
   slow: on a line a second behind, that player's round opened a second after
   everyone else's. So a player's page writes the server's time to its own
   seat a few times and halves the round trip, keeping the quickest. */
function tuneClock(ref, set){
  var best = null, n = 0, over = false;
  (function once(){
    if (over || n++ >= 4) return;
    var t0 = Date.now(), p0 = performance.now(), nap = naps;
    ref.set(firebase.database.ServerValue.TIMESTAMP).then(function(){
      var trip = performance.now() - p0;
      if (nap === naps) heard();
      return ref.once("value").then(function(s){
        var v = s.val();
        if (typeof v !== "number" || over) return;
        if (!best || trip < best.trip){ best = { trip: trip, off: Math.round(v - (t0 + trip / 2)) }; set(best.off, trip); }
        setTimeout(once, 500);
      });
    }).catch(function(){ setTimeout(once, 900); });
  })();
  return function(){ over = true; };
}

/* v2.379.0 — a page that was away only writes what is still true. A phone that
   was locked, or whose line dropped, wakes up believing the room is as it left
   it: its timers go off at once, and Firebase keeps whatever is written without
   a line and sends it when the line is back. So a host who lost the line in the
   3, 2, 1 opened the round once more when they came back: the results everybody
   was reading turned into a round again, and that match never ended.
   known(): this page has heard from the server without a gap, so what it knows
   is true. still(): asks first (a mark in one's own seat; its answer comes after
   everything that was missed), then says whether the room is where it was: the
   same room, round and stage. when(fn): does fn at once, or then, or never. */
var AWAY_GAP_MS = 2500;
var lineAt = 0;   /* v2.652.0: when a big room's news last came in (news) */
var fresh = true, beat = Date.now(), naps = 0, asking = null, askedFor = "", heardAt = Date.now(), restUntil = 0;
function heard(){ fresh = true; beat = heardAt = Date.now(); }
function doubt(){ fresh = false; naps++; }
function known(){ if (typeof mpState !== "undefined" && mpState.alone || typeof impState !== "undefined" && impState.alone) return true;   /* v2.398.0: that room is in this page */
  if (Date.now() - beat > AWAY_GAP_MS){ doubt(); beat = Date.now(); } return fresh; }
function here(){
  var mp = typeof mpState !== "undefined", s = mp ? mpState : typeof impState !== "undefined" ? impState : null, r = s && s.room;
  if (!s) return page && page.here ? page.here() : null;   /* Origin */
  if (!r || !s.roomRef || !s.playerId || s.leaving || s.alone) return null;
  var imp = r.imp || {};
  return { ref: s.roomRef.child("players/" + s.playerId + "/tk"), lobby: r.status === "lobby", at: [mp ? s.roomCode : s.code, r.status, r.round || 1, !!r.gate, imp.phase || "", imp.day || 0].join("|") };
}
/* The line can also die without a word (a lift, a tunnel, a phone that slept):
   the browser goes on believing in it for minutes, and the player looks at an
   old picture of the race. So the page asks now and then, and when no answer
   comes it takes a new line (TPConn.again). Each time a little later, so that a
   line that is only slow is left alone. */
var ASK_EVERY_MS = 10000, ASK_LOBBY_MS = 30000, NO_ANSWER_MS = [6000, 15000, 30000];
function ask(ref){
  var key = String(ref);
  if (asking && askedFor === key) return asking;
  askedFor = key;
  var late = 0, timer = 0, wait = function(){
    timer = setTimeout(function(){ if (window.TPConn && TPConn.again) TPConn.again(); late++; wait(); }, NO_ANSWER_MS[Math.min(late, NO_ANSWER_MS.length - 1)]);
  };
  var mine = asking = new Promise(function(done){
    (function once(n){
      var nap = naps;
      ref.set(firebase.database.ServerValue.TIMESTAMP).then(function(){
        /* asleep again since it was asked: the answer may be from before that */
        if (nap !== naps && n < 20){ once(n + 1); return; }
        heard(); done(true);
      }, function(){
        if (n < 5) setTimeout(function(){ once(n + 1); }, 900); else done(false);
      });
    })(0);
    wait();
  }).then(function(v){ clearTimeout(timer); if (asking === mine) asking = null; if (!v) restUntil = Date.now() + ASK_EVERY_MS; return v; });
  return mine;
}
function settle(ref){ return known() ? Promise.resolve(true) : ask(ref); }
function watchLine(){
  var ok = known(), at = document.hidden ? null : here(), quiet = Date.now() - Math.max(heardAt, lineAt);
  beat = Date.now();
  if (!at || Date.now() < restUntil) return;
  if (ok && quiet < (at.lobby ? ASK_LOBBY_MS : ASK_EVERY_MS)) return;
  /* nobody at the lobby for a while: nothing to keep up with */
  if (ok && at.lobby && window.TPConn && TPConn.lastInput && Date.now() - TPConn.lastInput() > 120000) return;
  ask(at.ref);
}
setInterval(watchLine, 500);
function still(){
  var was = here();
  if (!was) return Promise.resolve(false);
  return settle(was.ref).then(function(ok){ var now = ok && here(); return !!now && now.at === was.at; });
}
function when(fn){
  if (known()){ fn(); return; }
  still().then(function(yes){ if (yes) fn(); });
}

window.TPLive = {
  /* { me, room, ref: functions; always: no room can switch it off (Stamp the Word); zone(room): "free" | "play" | "off";
       spots: [{ key, sel, each, no, fold, say }] (or spotOf(el), find(key, id), src(player), here(), fade: Origin), quiet(room, id), carets(room), done(room, id), typing(el), painted(), united(room): teams } */
  attach: function(o){
    page = o;
    if (!ticker) ticker = setInterval(function(){ if (room() && !document.hidden) refresh(); }, 1000);
  },
  take: take, wait: wait, drew: drew, reset: reset, refresh: refresh, step: step, over: over, ride: ride,
  hot: function(n){ out.hot = n; },
  slip: function(){ out.hot = 0; if (zone() === "play") send("o" + (out.slips = (out.slips + 1) % 1000), false); },
  tuneClock: tuneClock,
  known: known, still: still, when: when, doubt: doubt,
  /* v2.259.0: how long ago this player left the page, in ms; 0 while they are on it. */
  away: function(id){ var s = seen[id]; return s && parse(s.v).away ? Math.max(1, Date.now() - s.at) : 0; },
  /* v2.272.0: when this player last did anything the others can see (0: not yet). */
  sign: function(id){ var s = seen[id]; return s ? s.at : 0; },
  zone: zone, _parse: parse, _state: stateOf, _out: out
};
})();
