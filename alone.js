/* alone.js — v2.398.0 · bots in single player (Fast & Victorious, Stamp the Word)
   ─────────────────────────────────────────────────────────────────────────────
   The owner, 26 Dec 2026: "Maybe bots can be added in the single player mode as
   well." With bots a match alone is the match of a room: the same bots, names,
   levels, race, results and podium, drawn and judged by the same code. Only the
   room is not in Firebase: it lies in this page's own memory (store, below), so
   it takes none of the 100 places, needs no line, and nobody can come in.
   · Without a bot, playing alone is what it always was (sdSoloStart).
   · mpState.alone is true while such a match is on. What is only about other
     people is off then: chat, code, invites, presence, "Return to Session",
     the server's clock. There is no lobby: a match starts from the set-up and
     ends there, with the same bots.
   · Bots never count as people: shells are those of a round alone.
   · A refresh goes on where the match was, in the same tab, for ten minutes
     (sessionStorage, tpAlone:<game>; tpAloneBots:<game> are the bots in the
     set-up). A new visit starts with none.
     TPAlone.setup(page)   once, by the game's page (see there)
     TPAlone.start()       the Start button; false when there is no bot
     TPAlone.crowd()       me and the bots in the set-up, as a room would hold them, or null
     TPAlone.paint()       the Players part of the set-up
     TPAlone.over(room)    the match went back to its beginning: to the set-up */
(function(){
"use strict";
var MAX = 10, KEEP_MS = 10 * 60000, SAVE_MS = 700, LEVELS = ["easy", "medium", "hard"];
var page = null, bots = [], now = null;
function $(id){ return document.getElementById(id); }
function t(k, p){ return RRG.t(k, p); }
function esc(s){ return escapeHTML(String(s == null ? "" : s)); }
function get(k){ try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch(e){ return null; } }
function put(k, v){ try { if (v) sessionStorage.setItem(k, JSON.stringify(v)); else sessionStorage.removeItem(k); } catch(e){} }

/* ── the room in the page's memory ──
   What the games use of a Firebase reference, and nothing more, with the same
   manners: what is empty isn't there, a list with its numbers in a row comes back
   as a list, listeners hear one picture of everything written in one go. */
function parts(p){ return String(p || "").split("/").filter(Boolean); }
function copy(v){ return v === undefined || v === null ? null : JSON.parse(JSON.stringify(v)); }
function tidy(v){
  if (v === undefined || v === null || (typeof v === "number" && !isFinite(v))) return null;
  if (typeof v !== "object") return v;
  if (v[".sv"] === "timestamp") return Date.now();
  var o = {}; Object.keys(v).forEach(function(k){ var x = tidy(v[k]); if (x !== null) o[k] = x; });
  return Object.keys(o).length ? o : null;
}
function listed(v){
  if (!v || typeof v !== "object") return v;
  var k = Object.keys(v), most = k.every(function(x){ return /^\d+$/.test(x); }) ? Math.max.apply(null, k) : NaN;
  if (k.length && most < k.length * 2){ var a = []; for (var i = 0; i <= most; i++) a.push(v[i] === undefined ? null : listed(v[i])); return a; }
  var o = {}; k.forEach(function(x){ o[x] = listed(v[x]); }); return o;
}
function store(tree, changed){
  tree = tidy(copy(tree)) || {};
  var ears = [], due = false, n = 0;
  function read(p){ var v = tree, ks = parts(p); for (var i = 0; i < ks.length; i++){ if (v === null || typeof v !== "object" || !Object.prototype.hasOwnProperty.call(v, ks[i])) return null; v = v[ks[i]]; } return v === undefined ? null : v; }
  function lay(p, v){
    var ks = parts(p), up = [], at = tree; v = tidy(copy(v));
    if (!ks.length){ tree = v || {}; return; }
    for (var i = 0; i < ks.length - 1; i++){
      if (at[ks[i]] === null || typeof at[ks[i]] !== "object"){ if (v === null) return; at[ks[i]] = {}; }
      up.push([at, ks[i]]); at = at[ks[i]];
    }
    if (v === null) delete at[ks[ks.length - 1]]; else at[ks[ks.length - 1]] = v;
    up.reverse().forEach(function(x){ if (!Object.keys(x[0][x[1]]).length) delete x[0][x[1]]; });
  }
  function shot(p){
    var v = listed(copy(read(p)));
    return { key: parts(p).slice(-1)[0] || null, val: function(){ return v; }, exists: function(){ return v !== null; }, child: function(k){ return shot(p + "/" + k); } };
  }
  function hear(e){
    if (e.off) return;
    var is = read(e.p), said = JSON.stringify(is);
    if (e.seen === said) return;
    var first = e.seen === undefined, was = first ? {} : JSON.parse(e.seen) || {};
    e.seen = said;
    if (e.what === "value"){ e.f(shot(e.p)); return; }
    var kids = Object.keys(is && typeof is === "object" ? is : {}).sort();
    if (e.what === "child_added") (first && e.last ? kids.slice(-e.last) : kids).filter(function(k){ return was[k] === undefined; }).forEach(function(k){ e.f(shot(e.p + "/" + k)); });
  }
  function tell(){
    if (changed) changed();
    if (due) return; due = true;
    Promise.resolve().then(function(){ due = false; ears.slice().forEach(function(e){ try { hear(e); } catch(x){ setTimeout(function(){ throw x; }); } }); });
  }
  function ok(v){ return Promise.resolve(v); }
  var later = { set: ok, update: ok, remove: ok, cancel: ok };
  function ref(p, last){
    p = parts(p).join("/");
    var r = {
      key: parts(p).slice(-1)[0] || null, toString: function(){ return "alone:/" + p; },
      child: function(k){ return ref(p + "/" + k); },
      set: function(v){ lay(p, v); tell(); return ok(); },
      remove: function(){ return r.set(null); },
      update: function(o){ Object.keys(o).forEach(function(k){ lay(p + "/" + k, o[k]); }); tell(); return ok(); },
      push: function(v){ var c = ref(p + "/-A" + Date.now().toString(36) + ("00000" + (++n).toString(36)).slice(-6)); if (v !== undefined) c.set(v); return Object.assign(ok(c), c); },
      transaction: function(f, done){ var v = f(listed(copy(read(p)))), yes = v !== undefined; if (yes){ lay(p, v); tell(); } var is = shot(p); if (done) Promise.resolve().then(function(){ done(null, yes, is); }); return ok({ committed: yes, snapshot: is }); },
      once: function(){ return ok(shot(p)); },
      on: function(what, f){ var e = { p: p, what: what, f: f, last: last }; ears.push(e); Promise.resolve().then(function(){ if (e.seen === undefined) hear(e); }); return f; },
      off: function(what, f){ for (var i = ears.length; i--;) if (ears[i].p === p && (!what || ears[i].what === what) && (!f || ears[i].f === f)){ ears[i].off = true; ears.splice(i, 1); } },
      onDisconnect: function(){ return later; },
      limitToLast: function(k){ return ref(p, k); }
    };
    return r;
  }
  return { ref: ref(""), read: function(){ return tree; } };
}

/* ── kept for a refresh ── */
function name(what){ return what + ":" + page.game; }
function keep(){
  if (!now) return;
  clearTimeout(now.timer); now.timer = 0;
  put(name("tpAlone"), { code: now.code, me: now.me, name: now.name, who: TPSeat.who(), at: Date.now(), room: now.store.read() });
}
function drop(){ if (now) clearTimeout(now.timer); now = null; put(name("tpAlone"), null); document.documentElement.classList.remove("tp-alone"); }
function open(code, me, who, room){
  now = { code: code, me: me, name: who, timer: 0, store: store(room, function(){ if (now && !now.timer) now.timer = setTimeout(keep, SAVE_MS); }) };
  // without a line the page may not have Firebase's own script; its one word is needed
  if (typeof firebase === "undefined") window.firebase = { database: { ServerValue: { TIMESTAMP: { ".sv": "timestamp" } } } };
  document.documentElement.classList.add("tp-alone");
  mpState.alone = true; mpState.playerId = me; mpState.serverOffsetMs = 0; mpState.seatToken = "";
  mpAttachRoom(now.store.ref, code, true, who, true);
}

/* ── the bots in the set-up ── */
function me(){ var r = rrgSoloRacer(); return { name: r.name, avatarId: r.avatarId, look: r.look, isHost: true, online: true }; }
function seats(){ var o = { me: me() }; bots.forEach(function(b){ o[b.id] = b.p; }); return o; }
function crowd(){
  if (!page || !bots.length || mpState.active) return null;
  return { status: "lobby", round: 1, hostId: "me", players: seats() };
}
function add(level){
  if (LEVELS.indexOf(level) < 0 || bots.length >= MAX - 1 || mpState.active) return;
  var ps = seats(), l = Object.keys(ps).map(function(k){ return ps[k]; });
  var nm = botPickName(l.map(function(p){ return p.name; }), null); if (!nm) return;
  var av = botRandomAvatarId(null, l.map(function(p){ return p.avatarId; }));
  bots.push({ id: mpMakeId("bot"), p: { name: nm, avatarId: av, isHost: false, online: true, isBot: true, difficulty: level, look: TPShellsCore.botLook(ps, av) } });
  changed(); if (page.sound) page.sound("bot");
  var c = $("soloSeats").lastElementChild; if (c) c.classList.add("row-pop");
}
function remove(id){
  bots = bots.filter(function(b){ return b.id !== id; }); changed();
  if (page.sound) page.sound("leave");
  var b = $("soloAddBotBtn"); if (b) b.focus({ preventScroll: true });
}
function changed(){ put(name("tpAloneBots"), bots.length ? { who: TPSeat.who(), bots: bots } : null); paint(); try { rrgSoloWarm(); } catch(e){} }
function card(p, id){
  return '<li class="seat-card' + (id ? "" : " is-me") + '"><span class="player-line">' + avatarHTML(p) +
    '<span class="seat-main"><span class="seat-name"><b>' + nameHTML(p) + "</b></span>" +
    '<span class="al-level">' + (id ? '<i class="lv3-diff d-' + p.difficulty + '"></i>' + esc(t("sd.lv." + p.difficulty)) : esc(t("race.you"))) + "</span></span>" +
    (id ? '<button type="button" class="bot-remove" data-solo-remove="' + esc(id) + '" aria-label="' + esc(t("sd.removeBot") + ": " + p.name) + '"><span class="tp-ic tp-ic-x" aria-hidden="true"></span></button>' : "") + "</span></li>";
}
function paint(){
  if (!page || !$("soloSeats")) return;
  var full = bots.length >= MAX - 1, list = $("soloSeats"), html = bots.length ? card(me(), "") + bots.map(function(b){ return card(b.p, b.id); }).join("") : "";
  if (list._html !== html){ list._html = html; list.innerHTML = html; }
  list.hidden = !bots.length;
  $("soloCount").textContent = (bots.length + 1) + " / " + MAX;
  $("soloAddBot").hidden = full; if (window.TPOverRace) TPOverRace.paintSolo();
  var go = $("soloBtn"), key = bots.length ? "sd.lv.start" : "sd.playSolo";
  if (go.getAttribute("data-i18n") !== key){ go.setAttribute("data-i18n", key); go.textContent = t(key); }
}

/* ── a match ── */
function start(){
  if (!bots.length) return false;
  if (mpState.active || transGateBlock()) return true;
  var code = makeRoomCode(), id = (RRG.user && RRG.user.uid) || mpMakeId("player"), at = Date.now(), who = me().name, room = page.room(code, id);
  room.players = {};
  room.players[id] = Object.assign({}, me(), mpAccountFields(), { name: who, isHost: true, online: true, joinedAt: at });
  bots.forEach(function(b, i){ room.players[b.id] = Object.assign({}, b.p, { joinedAt: at + 1 + i }); });
  Object.assign(room, { createdAt: at, hostId: id, status: "starting", startAt: at + mpCountdownMs(), round: 1, matchRound: 1 });
  mpClearStartTimers();
  open(code, id, who, room);
  begin(mpCountdownMs() - MP_START_LEAD_MS);
  return true;
}
function begin(ms){
  mpState.startTimers.push(setTimeout(function(){ if (mpStillStarting() && mpState.room) mpCompleteStart(mpState.room); }, Math.max(0, ms)));
}
/* Back in the set-up, with the same bots: after the last results, a cancelled
   count, or Leave. A moment later, so that whoever wrote it is done first. */
function over(room){
  if (!mpState.alone || (now && now.closing)) return;
  if (now) now.closing = true;
  var was = now;
  setTimeout(function(){ if (now === was && mpState.alone) leave(room); }, 0);
}
function leave(room){
  var r = room || mpState.room;
  if (r && r.passageRange){ mpState.appliedPassageKey = ""; mpApplyPassage(r.passageRange); }   // the range drawn from, not the verses drawn last
  mpState.leaving = true;
  mpResetLocal("");
  mpState.alone = false; drop();
  sdSetChooseStep("solo"); sdApplyStage(); paint();
}
/* After a refresh or back and forward, in this tab: the match goes on. */
function resume(){
  var s = get(name("tpAlone")), kind = "";
  if (!s) return;
  try { kind = performance.getEntriesByType("navigation")[0].type; } catch(e){}
  var fresh = s.room && s.at > Date.now() - KEEP_MS && s.at <= Date.now() + 1000 && s.who === TPSeat.who() && /^(reload|back_forward)$/.test(kind);
  var other = false;
  try { other = /[?&]code=/i.test(location.search) || !!sessionStorage.getItem("rrgJoinInvite") || !!sessionStorage.getItem("rrgCreateInvite") || !!rrgSessionGet(); } catch(e){}
  if (!fresh || other || mpState.active || s.room.status === "lobby"){ put(name("tpAlone"), null); return; }
  sdSetChooseStep("solo");
  open(s.code, s.me, s.name, s.room);
  if (s.room.status === "starting") begin((s.room.startAt || 0) - Date.now() - MP_START_LEAD_MS);
}

function menu(open){ $("soloBotMenu").classList.toggle("hidden", !open); $("soloAddBotBtn").setAttribute("aria-expanded", open ? "true" : "false"); if (open && window.TPLobby) TPLobby.placeBy($("soloBotMenu"), $("soloAddBotBtn")); }
/* p: { game: "stamp" or "showdown", room(code, me): the room's own fields as the page makes them, sound(name) } */
function setup(p){
  page = p;
  var was = get(name("tpAloneBots"));
  if (was && Array.isArray(was.bots) && was.who === TPSeat.who()) bots = was.bots.filter(function(b){ return b && b.id && b.p && LEVELS.indexOf(b.p.difficulty) >= 0; }).slice(0, MAX - 1);
  $("soloAddBotBtn").addEventListener("click", function(){ menu($("soloBotMenu").classList.contains("hidden")); });
  $("soloBotMenu").addEventListener("click", function(e){ var b = e.target.closest("[data-solo-bot]"); if (b){ menu(false); add(b.getAttribute("data-solo-bot")); } });
  $("soloSeats").addEventListener("click", function(e){ var b = e.target.closest("[data-solo-remove]"); if (b) remove(b.getAttribute("data-solo-remove")); });
  document.addEventListener("pointerdown", function(e){ if (!(e.target.closest && e.target.closest("#soloAddBot"))) menu(false); });
  document.addEventListener("keydown", function(e){ if (e.key === "Escape" && !$("soloBotMenu").classList.contains("hidden")){ menu(false); $("soloAddBotBtn").focus(); } });
  document.addEventListener("tp-lang-change", paint);
  window.addEventListener("pagehide", keep);
  document.addEventListener("visibilitychange", function(){ if (document.hidden) keep(); });
  paint();
}
window.TPAlone = { MAX: MAX, setup: setup, start: start, crowd: crowd, paint: paint, over: over, leave: leave, resume: resume, add: add, store: store, bots: function(){ return bots.slice(); } };
})();
