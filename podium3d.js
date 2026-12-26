/* podium3d.js: puts the 3D winner podium on a results page.
   ─────────────────────────────────────────────────────────
   Used the same way by Fast & Victorious, Stamp the Word and Impostor:
     Podium3D.warm(avatarIds, free)   gets ready early (the two typing games
                                      need no call: warmRoom does it)
     Podium3D.open(host, o)           plays it inside `host`, over whatever flat
                                      podium host holds; o is described below
     Podium3D.close()                 takes it away again
   The page keeps its flat podium. It stays in use wherever 3D can't be drawn,
   isn't ready in time, or is too slow, and nothing here ever holds up the
   results or the next game: this only draws, it never writes to the room.

   o = { key, groups: [{ place, ids, total, title }], others: [ids], order: [ids],
         people: { id: { name, avatarId, me } }, at: { 1: ms, 2: ms, 3: ms },
         clock: () => ms since the ceremony began, place, team, teamName(g),
         sign, sounds, onSkip, onFlat }                                       */
(function(){
"use strict";
if (typeof document === "undefined" || !document.createElement) return;
var V = (function(){ var s = document.currentScript, m = s && /\?v=[\d.]+/.exec(s.src || ""); return m ? m[0] : ""; })();
var CROWD = 700, ONE = 3000, PHOTO = 4400;   // the same marks as in podium3d-scene.js
var TX = {
  en: { p1: "1st place", p2: "2nd place", p3: "3rd place", w1: "Winner", w1s: "Winners", t1: "Winning team", soon: "And the winner is…", skip: "Skip", one: "We are one", alt: "Winner podium", and: " & ", more: "+{n}" },
  ko: { p1: "1위", p2: "2위", p3: "3위", w1: "우승", w1s: "공동 우승", t1: "우승 팀", soon: "우승자는 바로…", skip: "건너뛰기", one: "우리는 하나", alt: "시상대", and: " & ", more: "외 {n}명" }
};
function lang(){ try { return RRG.langPref() === "ko" ? "ko" : "en"; } catch(e){ return "en"; } }
function t(k){ return TX[lang()][k]; }
function calm(){ try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch(e){ return false; } }
function sfx(){ return window.TPSfx || null; }
function clip(n, g, at){ var S = sfx(); if (S && S.clip) try { S.clip(n, { gain: g, at: at || 0 }); } catch(e){} }

var can = null;
function ok(){
  if (can !== null) return can;
  // Impostor's film draws already: no need to ask, which would wait for the chip
  can = "noModule" in HTMLScriptElement.prototype && (!!(window.Imp3D && Imp3D.film) || TPGL.can());
  return can;
}
/* a small or slow phone gets fewer people in the stands, simpler models and no shadows */
function lite(){
  var n = navigator, touch = false; try { touch = window.matchMedia("(pointer: coarse)").matches; } catch(e){}
  if (n.connection && n.connection.saveData) return true;
  // the race or Impostor's film has found out already: too slow for all of it, so the simple scene is tried
  if ((window.Imp3D && Imp3D.level < 2) || (window.Race3D && !window.Race3D.ok)) return true;
  return touch && ((n.deviceMemory && n.deviceMemory <= 4) || ((n.hardwareConcurrency || 8) <= 4 && !/iPhone|iPad|Macintosh/.test(n.userAgent || "")));
}
function detail(n){ return lite() || n > 6 || (window.innerWidth < 700 && n > 4) ? "light" : "full"; }

var mods = null, warmed = {};
function load(){
  if (!mods) mods = Promise.all([import("./podium3d-scene.js" + V), import("./podium3d-places.js" + V), import("./characters3d.js" + V)]);
  mods.catch(function(){ mods = null; });
  return mods;
}
var rest = function(){ return new Promise(function(go){ if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 500 }); else setTimeout(go, 50); }); };
/* Getting ready must never slow anybody's typing (v2.143.0). So while a round
   is on, only the files are brought in; the characters are made between rounds
   and on the results page, one at a time, whenever `free` says nobody types. */
function warm(ids, free){
  if (!ok() || !ids || ids.length < 2) return;
  var d = detail(ids.length), todo = ids.filter(function(id, i){ return ids.indexOf(id) === i && warmed[d + id] !== 2; });
  if (!todo.length || warming) return;
  warming = true;
  var S = sfx(); if (S && S.preloadClips) S.preloadClips(["roll", "boom", "fanfare", "cheer"]);
  load().then(function(m){
    return todo.reduce(function(p, id){ return p.then(rest).then(function(){
      if (free && !free()) return warmed[d + id] ? null : m[2].prefetch(id, d === "light").then(function(){ warmed[d + id] = 1; });
      return m[2].loadCharacter(id, { detail: d }).then(function(c){ warmed[d + id] = 2; keep.push(c); });
    }).catch(function(){}); }, Promise.resolve());
  }).catch(function(){}).then(function(){ warming = false; });
}
/* Fast & Victorious and Stamp the Word: called again and again during a match */
function warmRoom(){
  var room = typeof mpState !== "undefined" && mpState.active && mpState.room, stage = document.getElementById("stageRoot");
  if (window.StampCine && StampCine.closing && StampCine.closing() && StampCine.mode() === "film") return;   // the ending has the device to itself
  if (!room || now || document.hidden || (room.status !== "playing" && room.status !== "finished")) { since = 0; return; }
  var typing = function(){ return !stage || stage.dataset.stage === "round"; };
  // the first seconds of a match belong to the start itself
  since = since || Date.now(); if (Date.now() - since < 6000) return;
  var p = room.players || {}; warm(Object.keys(p).map(function(k){ return p[k].avatarId; }), function(){ return !typing(); });
}
var warming = false, since = 0;
var keep = [];   // holds the files in memory until the podium has used them
function unkeep(){ keep.splice(0).forEach(function(c){ try { c.dispose(); } catch(e){} }); warmed = {}; }

var now = null;
function el(cls, parent, text, tag){ var n = document.createElement(tag || "div"); n.className = cls; if (text !== undefined) n.textContent = text; if (parent) parent.appendChild(n); return n; }
function label(o, id){ return RRG.nameSigned(escapeHTML((o.people[id] || {}).name || ""), id); }   /* v2.361.0: with the robot beside a bot's */
function names(o, ids){ var a = ids.map(function(id){ return label(o, id); }); return a.length <= 3 ? a.join(t("and")) : a.slice(0, 2).join(", ") + " " + t("more").replace("{n}", a.length - 2); }

function open(host, o){
  if (now && now.key === o.key && now.host === host) return now;
  close();
  if (!ok() || !host) return null;
  var S = now = { key: o.key, host: host, o: o, shift: 0, dead: false, heard: {}, calm: calm() || !!o.still, first: o.at[1], frames: 0, slow: 0 };
  var n = o.order.length;
  host.classList.add("p3-on");
  var box = S.box = el("p3" + (S.calm ? " p3-calm" : ""), host); box.setAttribute("data-place", o.place);
  S.view = el("p3-view", box); S.view.setAttribute("role", "img"); S.label = function(){ S.view.setAttribute("aria-label", t("alt") + ": " + o.groups.map(function(g){ return t("p" + g.place) + " " + (o.team && o.teamName ? o.teamName(g) : g.ids.map(function(id){ return o.people[id].name + (RRG.isBot(id) ? " (" + RRG.t("sd.botSign") + ")" : ""); }).join(", ")); }).join("; ")); };
  S.curtain = el("p3-curtain", box); S.curtain.setAttribute("aria-hidden", "true"); el("p3-soon", S.curtain, t("soon"));
  S.tags = el("p3-tags", box); S.tags.setAttribute("aria-hidden", "true"); S.tag = {};
  o.order.forEach(function(id){ var p = o.people[id], q = el("p3-tag" + (p.me ? " me" : ""), S.tags); q.innerHTML = label(o, id); S.tag[id] = q; });
  S.cap = el("p3-cap", box); S.cap.setAttribute("aria-hidden", "true"); S.one = el("p3-one", box); S.one.setAttribute("aria-hidden", "true");
  S.flash = el("p3-flash", box); S.flash.setAttribute("aria-hidden", "true");
  if (!S.calm){ S.skip = el("p3-skip", box, t("skip"), "button"); S.skip.type = "button"; S.skip.addEventListener("click", function(){ skip(); }); }
  S.lang = lang(); S.label();
  /* one device's own clock (Impostor, whose film ends at its own moment on each): it starts with the first picture */
  if (o.local){ S.t0 = 0; o.clock = function(){ return S.t0 ? performance.now() - S.t0 : 0; }; S.wait = performance.now() + 9000; }
  var born = o.clock(), slim = lite();
  // too late for the winner's own moment: the flat podium takes over
  S.until = S.calm ? 1e12 : Math.max(S.first - 900, born + 1600);
  Promise.all([load(), o.set ? import("./podium3d-impostor.js" + V).then(function(X){ return X.ready(o.set.place).then(function(){ return X; }); }) : null]).then(function(got){
    var m = got[0], X = got[1], set = X && X.has(o.set.place) ? o.set.place : ""; // its file never came: the fair's own stage
    if (S.dead) return null;
    return TPGL.quiet(6000).then(function(free){
    if (S.dead) return null;
    if (!free){ flat(S); return null; }   // the chip hangs: the drawn podium
    var d = detail(n), rect = S.view.getBoundingClientRect();
    return m[0].make({ groups: o.groups, others: o.others, order: o.order, people: o.people, team: o.team, sched: { revealAt: o.at }, place: set ? X.room(set, o.set.day) : m[1].PLACES[o.place] || m[1].PLACES.festival, dress: set ? function(c){ X.dress(c, set, slim); } : null, gone: function(){ return S.dead; },
      character: function(id, c){ c.detail = d; return m[2].loadCharacter(id, c); }, lite: slim, calm: S.calm, narrow: rect.width < rect.height * 1.2, sign: o.sign,
      cars: o.order.map(function(id){ return { id: o.people[id].avatarId, ride: typeof avatarRide === "function" ? avatarRide(o.people[id]) : "", paint: typeof avatarPaint === "function" ? avatarPaint(o.people[id]) : "" }; }), epoch: 0 });
    });
  }).then(function(scene){
    if (!scene) return;
    if (S.dead){ scene.dispose(); return; }
    // The chip gets its instructions ready by itself; the page stays alive meanwhile, behind the curtain (v2.424.0)
    S.near = true; scene.compile(); var end = performance.now() + 8000;
    return new Promise(function(go){ (function look(){ if (S.dead || scene.compiled() || performance.now() > end) go(); else setTimeout(look, 30); })(); }).then(function(){
      if (S.dead){ scene.dispose(); return; }
      if (!scene.compiled()){ scene.dispose(); flat(S); return; }
      S.scene = scene; S.view.appendChild(scene.canvas); size(S);
      if (!S.raf) loop(S);
    });
  }).catch(function(e){ if (window.console && console.warn) console.warn("podium3d", e); flat(S); });
  if (window.ResizeObserver){ S.ro = new ResizeObserver(function(){ size(S); }); S.ro.observe(S.view); }
  loop(S);
  return S;
}
function size(S){
  if (!S.scene || S.dead) return;
  var w = S.view.clientWidth, h = S.view.clientHeight;
  if (w && h && (w !== S.w || h !== S.h)){ S.w = w; S.h = h; S.scene.resize(w, h); S.still = null; }
}
function time(S){ return Math.max(0, S.o.clock() + S.shift); }
function loop(S){
  S.raf = 0;
  if (S.dead) return;
  if (!S.host.isConnected){ close(); return; }
  var at = performance.now();
  try { frame(S, at); } catch(e){ if (window.console && console.warn) console.warn("podium3d", e); flat(S); return; }
  if (S.dead) return;
  if (S.calm || S.weak) S.timer = setTimeout(function(){ loop(S); }, S.calm ? 250 : 400);
  else S.raf = requestAnimationFrame(function(){ loop(S); });
}
function frame(S, at){
  var e = time(S), o = S.o;
  if (S.lang !== lang()){ S.lang = lang(); S.label(); S.capKey = ""; S.curtain.firstChild.textContent = t("soon"); if (S.skip) S.skip.textContent = t("skip"); }
  if (!S.scene){ if (!S.near && (o.local ? at > S.wait : e > S.until) && !S.skipped && !Podium3D.keep) flat(S); else words(S, e); return; }
  if (o.local && !S.t0) S.t0 = at;
  if (!S.shown){ S.shown = true; S.box.classList.add("p3-ready"); S.lastAt = 0; }
  // the results page is gone (back in the lobby): nothing to draw, and soon nothing to keep
  if (S.host.offsetParent === null) { S.lastAt = 0; S.gone = S.gone || at; if (at - S.gone > 2500) close(); return; }
  S.gone = 0;
  if (S.calm){ var still = e >= S.first + ONE ? "one" : "podium"; if (S.still !== still){ S.still = still; S.scene.draw(e); } }
  else S.scene.draw(e);
  words(S, e); if (!S.calm) sounds(S, e); pace(S, at);
}
/* the names, in the page's own letters: crisp on every screen, right in both languages */
function words(S, e){
  var o = S.o, one = e >= S.first + ONE + (S.calm ? 0 : 700), g = null;
  if (S.calm) S.box.classList.toggle("p3-all", !one);
  o.groups.forEach(function(x){ if (e >= o.at[x.place] + (x.place === 1 ? 170 : 0) && (!g || x.place < g.place)) g = x; });
  // it steps aside just before the next one is shown
  if (g && o.groups.some(function(x){ return x.place < g.place && e > o.at[x.place] - 700; })) g = null;
  if (e >= S.first + ONE - 150) g = null;
  var key = S.calm && !one ? "all" : g ? "g" + g.place : "";
  if (S.capKey !== key){
    S.capKey = key; S.cap.textContent = "";
    var list = key === "all" ? [2, 1, 3].map(function(p){ return o.groups.filter(function(x){ return x.place === p; })[0]; }).filter(Boolean) : g ? [g] : [];
    list.forEach(function(x){
      var c = el("p3-card", S.cap); c.setAttribute("data-p", x.place); if (x.team) c.setAttribute("data-team", x.team);
      el("p3-rank", c, x.place === 1 ? (o.team && o.groups.length > 1 ? t("t1") : x.ids.length > 1 ? t("w1s") : t("w1")) : t("p" + x.place));
      el("p3-name", c).innerHTML = o.team && o.teamName ? escapeHTML(o.teamName(x)) : names(o, x.ids);
      if (x.total) el("p3-pts", c, x.total);
      if (x.title) { var q = el("p3-title", c); q.innerHTML = x.title; }
    });
    S.cap.classList.toggle("on", !!list.length);
  }
  if (S.isOne !== one){ S.isOne = one; S.one.classList.toggle("on", one); }
  if (S.oneText !== S.lang){ S.oneText = S.lang; S.one.textContent = t("one"); }
  if (!S.scene) return;
  var tags = S.calm ? true : e > S.first + CROWD + 1300;
  S.scene.heads().forEach(function(h){
    var q = S.tag[h.id]; if (!q) return; var on = tags && h.on;
    if (q._on !== on){ q._on = on; q.classList.toggle("on", on); }
    if (on) q.style.transform = "translate(-50%,-100%) translate(" + h.x.toFixed(1) + "px," + Math.max(18, h.y).toFixed(1) + "px)";
  });
  if (!S.calm && !S.flashed && e >= S.first + PHOTO){ S.flashed = true; if (e < S.first + PHOTO + 400){ S.flash.classList.add("on"); if (S.skip) S.skip.classList.add("off"); } else if (S.skip) S.skip.classList.add("off"); }
}
function sounds(S, e){
  var o = S.o, f = S.first, v = o.loud || 1;
  function cue(k, at, fn){ if (S.heard[k] || e < at) return; S.heard[k] = true; if (e - at < 400) fn((e - at) / 1000); }
  if (o.sounds){
    cue("roll", f - 2600, function(d){ clip("roll", .75 * v, d); });
    [3, 2].forEach(function(p){ if (o.at[p]) cue("p" + p, o.at[p], function(){ clip("boom", .6 * v); }); });
    cue("win", f + 120, function(){ clip("fanfare", .75 * v); clip("cheer", .5 * v); });
  }
  cue("photo", f + PHOTO, function(){ clip("cheer", .45 * v); var T = sfx(); if (T && T.play) try { T.play("tick"); } catch(x){} });
}
/* too slow to enjoy: first a lighter picture, then a slow slide show, or the
   flat podium if the winner hasn't been shown yet */
function pace(S, at){
  if (S.calm || S.weak) return;
  if (S.lastAt){ var d = at - S.lastAt; if (d < 2000){ S.frames++; S.slow += d; } }
  S.lastAt = at;
  if (S.frames < 14) return;
  var avg = S.slow / S.frames; S.frames = 0; S.slow = 0; S.fps = Math.round(1000 / avg);
  if (Podium3D.keep) return;
  if (avg > 48 && !S.lighter){ S.lighter = 1; S.scene.lighter(); }
  else if (avg > 60 && S.lighter === 1){ S.lighter = 2; S.scene.lighter(); }
  else if (avg > 170 && S.lighter){ if (time(S) < S.first - 300) flat(S); else S.weak = true; }
}
function skip(){
  var S = now; if (!S || S.dead || S.skipped) return;
  S.skipped = true; S.shift = Math.max(0, S.first + PHOTO + 60 - S.o.clock());
  var T = sfx(); if (T && T.stopClip) try { T.stopClip("roll"); } catch(e){}
  ["roll", "p2", "p3", "win"].forEach(function(k){ S.heard[k] = true; });
  S.flashed = true; S.heard.photo = true; if (S.skip) S.skip.classList.add("off");
  if (S.o.onSkip) S.o.onSkip();
}
function flat(S){
  if (S.dead) return;
  var o = S.o; if (now === S) close(); if (o.onFlat) try { o.onFlat(); } catch(e){}
}
function close(){
  var S = now; if (!S) return;
  now = null; S.dead = true;
  if (S.raf) cancelAnimationFrame(S.raf); clearTimeout(S.timer);
  if (S.ro) S.ro.disconnect();
  if (S.scene) try { S.scene.dispose(); } catch(e){}
  if (S.box && S.box.parentNode) S.box.parentNode.removeChild(S.box);
  S.host.classList.remove("p3-on");
  if (S.scene) unkeep();
}
/* Fast & Victorious and Stamp the Word keep the same record of a finished
   match (groups of rows with a place, and when each place is shown). */
function recap(host, plan, x){
  var people = {}, seats = x.seats.map(function(p){ return p.playerId; }), has = {}, top = plan.groups.filter(function(g){ return g.place <= 3; });
  plan.rows.forEach(function(r){ has[r.id] = 1; people[r.id] = { name: r.player.name || RRG.t("shell.player"), avatarId: r.player.avatarId, look: r.player.look || null, me: r.id === x.me }; });
  var order = seats.filter(function(id){ return has[id]; }); plan.rows.forEach(function(r){ if (order.indexOf(r.id) < 0) order.push(r.id); });
  var bySeat = function(rows){ return order.filter(function(id){ return rows.some(function(r){ return r.id === id; }); }); };
  return open(host, { key: x.key, groups: top.map(function(g){ return { place: g.place, ids: bySeat(g.rows), team: g.team, rows: g.rows, total: x.total(g), title: x.title ? x.title(g) : "" }; }),
    others: bySeat(plan.groups.filter(function(g){ return g.place > 3; }).reduce(function(a, g){ return a.concat(g.rows); }, [])),
    order: order, people: people, at: plan.sched.revealAt, clock: function(){ return x.now() - plan.startAt; }, place: x.place, team: !!plan.teams, teamName: x.teamName, sign: x.sign || "", sounds: x.sounds, onSkip: x.onSkip, onFlat: x.onFlat });
}
/* Impostor: the end of a round. rows: [{ id, name, avatarId, me, points }] in the
   order of the seats. Points alone decide the steps; level points share one.
   Whoever has none claps with everyone, and all stand in the group picture. */
function round(host, x){
  var got = x.rows.map(function(r){ return r.points; }).filter(function(p, i, a){ return p > 0 && a.indexOf(p) === i; }).sort(function(a, b){ return b - a; }).slice(0, 3);
  if (x.rows.length < 2 || !got.length) return null;
  var ids = function(rows){ return rows.map(function(r){ return r.id; }); }, people = {}, places = got.map(function(p, i){ return i + 1; });
  x.rows.forEach(function(r){ people[r.id] = { name: r.name, avatarId: r.avatarId, look: r.look || null, me: r.me }; });
  return open(host, { key: x.key, groups: got.map(function(p, i){ return { place: i + 1, ids: ids(x.rows.filter(function(r){ return r.points === p; })), total: x.total(p) }; }),
    others: ids(x.rows.filter(function(r){ return got.indexOf(r.points) < 0; })), order: ids(x.rows), people: people, at: RRG.podiumAt(places), clock: function(){ return 0; }, local: true, set: { place: x.place, day: x.day }, place: "round",
    still: !!(window.Imp3D && Imp3D.level === 0) && !Podium3D.keep, sounds: true, loud: .7, onFlat: x.onEnd, onSkip: function(){} });
}
setInterval(warmRoom, 1500);
/* keep: for tests on a computer without a graphics chip (?3d=always, as in race3d.js) */
var Podium3D = window.Podium3D = { recap: recap, ok: ok, warm: warm, round: round, open: open, close: close, skip: skip, active: function(){ return !!now; }, building: function(){ return !!now && !now.shown; }, state: function(){ return now; }, keep: /[?&]3d=always/.test(location.search), text: TX };
})();
