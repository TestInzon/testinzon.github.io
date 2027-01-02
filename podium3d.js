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
var CROWD = 700, ONE = 5800, PHOTO = 7200;   // the same marks as in podium3d-scene.js
/* Impostor: when each shot of its ending begins, in ms (podium3d-side.js). Two bars to four in its music, 144 beats a minute:
   every cut falls on a bar (tools/win-music.py). first: they are there; the last picture is held as long as anybody looks. */
var BAR = 5000 / 3;
var WAIT = 10000, LATE = 2200;      // Impostor's ending: how long it may be made behind the curtain, and how long the picture may stand still, before the drawn one takes over
function beats(win){
  var T = { open: 0, walk: 2600, wait: 5200, first: 7200 }, at = function(n){ return Math.round(T.first + n * BAR); };
  T.behind = at(2); T.faces = at(3); if (win === "wolf"){ T.bow = at(5); T.party = at(6); T.one = at(8); T.photo = at(9); } else { T.party = at(5); T.one = at(7); T.photo = at(8); }
  return T;
}
var TX = {
  en: { p1: "1st place", p2: "2nd place", p3: "3rd place", w1: "Winner", w1s: "Winners", t1: "Winning team", soon: "And the winner is…", skip: "Skip", one: "We are one", alt: "Winner podium", town: "The civilians win!", wolf: "The impostor wins!", wolves: "The impostors win!", caught: "Together, they found the truth.", back: "Caught, and still one step ahead.", hidden: "Nobody saw it coming.", side: "How it ended", dark: "And the winners are…", and: " & ", more: "+{n}" },
  ko: { p1: "1위", p2: "2위", p3: "3위", w1: "우승", w1s: "공동 우승", t1: "우승 팀", soon: "우승자는 바로…", skip: "건너뛰기", one: "우리는 하나", alt: "시상대", town: "시민의 승리!", wolf: "임포스터의 승리!", wolves: "임포스터의 승리!", caught: "함께 진실을 찾아냈어요.", back: "잡혔지만 한 수 위였어요.", hidden: "아무도 눈치채지 못했어요.", side: "라운드의 끝", dark: "승리한 쪽은 바로…", and: " & ", more: "외 {n}명" }
};
function lang(){ try { return RRG.langPref() === "ko" ? "ko" : "en"; } catch(e){ return "en"; } }
function t(k){ return TX[lang()][k]; }
function calm(){ try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch(e){ return false; } }
function sfx(){ return window.TPSfx || null; }
function clip(n, g, at){ var S = sfx(); if (S && S.clip) try { S.clip(n, { gain: g, at: at || 0 }); } catch(e){} }

var can = null;
function ok(){
  if (TPGL.flat && TPGL.flat()) return false;      // Ultra low: the flat podium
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
function warm(ids, free, looks){
  if (!ok() || !ids || ids.length < 2) return;
  var d = detail(ids.length); if (looks) load().then(function(m){ return m[2].bring(looks, d === "light"); }).catch(function(){});      // v2.547.0: what they wear, too
  var todo = ids.filter(function(id, i){ return ids.indexOf(id) === i && warmed[d + id] !== 2; });
  if (!todo.length || warming) return;
  warming = true;
  var S = sfx(); if (S && S.preloadClips) S.preloadClips(["roll", "boom", "fanfare", "cheer", "i3-win-end"]);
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
  var p = room.players || {}; warm(Object.keys(p).map(function(k){ return p[k].avatarId; }), function(){ return !typing(); }, Object.keys(p).map(function(k){ return p[k].look; }));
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
  if (!host || !ok() && !o.side) return null;      // Impostor: without 3D its ending is drawn
  var S = now = { key: o.key, host: host, o: o, shift: 0, dead: false, heard: {}, calm: calm(), first: o.at[1], oneAt: o.side ? o.side.beats.one : o.at[1] + ONE, photo: o.side ? o.side.beats.photo : o.at[1] + PHOTO, gaps: [], from: 0 };
  var n = o.order.length;
  host.classList.add("p3-on");
  var box = S.box = el("p3" + (S.calm ? " p3-calm" : ""), host); box.setAttribute("data-place", o.place);
  S.view = el("p3-view", box); S.view.setAttribute("role", "img"); S.label = function(){ if (o.side){ S.view.setAttribute("aria-label", t(o.side.head) + " " + t(o.side.how) + " " + o.side.won.map(function(id){ return o.people[id].name; }).join(", ")); return; } S.view.setAttribute("aria-label", t("alt") + ": " + o.groups.map(function(g){ return t("p" + g.place) + " " + (o.team && o.teamName ? o.teamName(g) : g.ids.map(function(id){ return o.people[id].name + (RRG.isBot(id) ? " (" + RRG.t("sd.botSign") + ")" : ""); }).join(", ")); }).join("; ")); };
  S.curtain = el("p3-curtain", box); S.curtain.setAttribute("aria-hidden", "true"); el("p3-soon", S.curtain, t(o.side ? "dark" : "soon")); if (o.side) box.classList.add("p3-side");
  S.tags = el("p3-tags", box); S.tags.setAttribute("aria-hidden", "true"); S.tag = {};
  o.order.forEach(function(id){ var p = o.people[id], q = el("p3-tag" + (p.me ? " me" : ""), S.tags); q.innerHTML = label(o, id); S.tag[id] = q; });
  S.cap = el("p3-cap", box); S.cap.setAttribute("aria-hidden", "true"); S.one = el("p3-one", box); S.one.setAttribute("aria-hidden", "true");
  S.flash = el("p3-flash", box); S.flash.setAttribute("aria-hidden", "true");
  if (!S.calm){ S.skip = el("p3-skip", box, t("skip"), "button"); S.skip.type = "button"; S.skip.addEventListener("click", function(){ skip(); }); }
  S.lang = lang(); S.label();
  /* one device's own clock (Impostor, whose film ends at its own moment on each): it starts with the first picture */
  if (!ok()){ drawn(S, "no 3D"); return S; }
  if (o.local){ S.t0 = 0; o.clock = function(){ return S.t0 ? performance.now() - S.t0 : 0; }; S.wait = performance.now() + (o.weary ? .6 : 1) * Podium3D.wait; }      // weary: the scenes before it came down to one picture a shot. It used to be a single still picture then, for good, somebody in mid air (v2.1170.0); the lightest scene is tried, and measured
 
  var born = o.clock(), slim = lite();
  // too late for the winner's own moment: the flat podium takes over
  S.until = S.calm ? 1e12 : Math.max(S.first - 900, born + 1600);
  var make = o.side ? side : steps;
  make(S, slim, n).then(function(scene){
    if (!scene) return;
    if (S.dead || S.drawn){ scene.dispose(); return; }
    // The chip gets its instructions ready by itself; the page stays alive meanwhile, behind the curtain (v2.424.0)
    if (!o.side) S.near = true; scene.compile(); var end = performance.now() + Podium3D.wait;
    return new Promise(function(go){ (function look(){ if (S.dead || S.drawn || scene.compiled() || performance.now() > end) go(); else setTimeout(look, 30); })(); }).then(function(){
      if (S.dead || S.drawn){ scene.dispose(); return; }
      if (!scene.compiled()){ scene.dispose(); S.why = "the chip isn't ready"; flat(S); return; }
      return Promise.resolve(scene.ahead && !S.calm ? scene.ahead(S.view.clientWidth, S.view.clientHeight, o.side ? null : function(){ return o.clock() < S.until - 900; }, Podium3D.keep) : 0).then(function(well){
        S.took = scene.took;
        if (S.dead || S.drawn){ scene.dispose(); return; }
        if (o.side && well === false){ scene.dispose(); S.why = "too slow"; flat(S); return; }
        S.scene = scene; S.view.appendChild(scene.canvas); size(S);
        if (!S.raf) loop(S);
      });
    });
  }).catch(function(e){ if (window.console && console.warn) console.warn("podium3d", e); flat(S); });
  if (window.ResizeObserver){ S.ro = new ResizeObserver(function(){ size(S); }); S.ro.observe(S.view); }
  watch(S);
  loop(S);
  return S;
}
/* the places on steps: Fast & Victorious and Stamp the Word */
function steps(S, slim, n){
  var o = S.o, rect = S.view.getBoundingClientRect();
  /* Fast & Victorious: in the world of the track that was raced. It has until shortly before the podium must begin; a small device,
     or one whose race was drawn flat, keeps the finish line it had */
  var R = o.place === "finish" && !slim && !S.calm && window.Race3D && Race3D.ok && o.track && Race3D.drawn && Race3D.drawn(o.track.id) ? o.track : null, raced = null;
  return load().then(function(m){
    if (S.dead) return null;
    /* What's that verse again?: the library, a file of its own, so that the games don't fetch it. Without it, Stamp's fair never stands in: the drawn podium */
    if (o.place === "library") return import("./podium3d-library.js" + V).then(function(f){ raced = f.library; return m; });
    var world = R ? m[1].raced(R.id, R.to, V).then(function(f){ raced = f; }, function(e){ if (window.console && console.warn) console.warn("podium3d", e); }) : null;
    return Promise.race([Promise.resolve(world), new Promise(function(go){ setTimeout(go, Math.max(400, S.until - o.clock() - 2200)); })]).then(function(){ return m; });
  }).then(function(m){
    if (!m || S.dead) return null;
    return TPGL.quiet(6000).then(function(free){
      if (S.dead) return null;
      if (!free){ flat(S); return null; }   // the chip hangs: the drawn podium
      var d = detail(n);
      return m[0].make({ groups: o.groups, others: o.others, order: o.order, people: o.people, team: o.team && !o.groups.some(function(g){ return g.place === 3; }), sched: { revealAt: o.at }, place: raced || m[1].PLACES[o.place] || m[1].PLACES.festival, gone: function(){ return S.dead; },
        character: function(id, c){ c.detail = d; return m[2].loadCharacter(id, c); }, lite: slim, calm: S.calm, narrow: rect.width < rect.height * 1.2, sign: o.sign,
        cars: o.order.map(function(id){ return { id: o.people[id].avatarId, ride: typeof avatarRide === "function" ? avatarRide(o.people[id]) : "", paint: typeof avatarPaint === "function" ? avatarPaint(o.people[id]) : "" }; }), epoch: 0 });
    });
  });
}
/* Impostor: the side that won, as one. In the place that was voted for, or not at all: another place never stands in for it
   (once the fair's stage did, without a word, when the place's file was late). S.why says what went wrong, for the checks. */
function side(S, slim, n){
  var o = S.o, d = o.side, rect = S.view.getBoundingClientRect(), get = function(f, k){ return import(f + V).catch(function(e){ if (k > 2 || S.dead) throw e; return new Promise(function(go){ setTimeout(go, 700 * (k + 1)); }).then(function(){ return get(f, k + 1); }); }); };
  return Promise.all([get("./podium3d-side.js", 0), get("./podium3d-impostor.js", 0), get("./characters3d.js", 0)]).then(function(m){
    return m[1].ready(d.place).then(function(here){
      if (S.dead || S.drawn) return null;
      if (!here){ S.why = "no place"; throw new Error("the place " + d.place + " is not here"); }
      // the film's last pictures first: it stands still while this is being made. A slow chip gets a second chance, with the simple scene
      return TPGL.quiet(6000).then(function(free){ if (free || S.dead || S.drawn) return free; slim = true; return TPGL.quiet(9000); });
    }).then(function(free){
      if (S.dead || S.drawn || free === null) return null;
      if (!free){ S.why = "the chip hangs"; flat(S); return null; }
      S.box.setAttribute("data-place", d.place);
      return m[0].make({ win: d.win, won: d.won, lost: d.lost, beats: d.beats, order: o.order, people: o.people, place: m[1].room(d.place), dress: function(c){ m[1].dress(c, d.place, slim); }, gone: function(){ return S.dead || S.drawn; },
        character: function(id, c){ if (slim || n > 6 && c.detail !== "full" || window.innerWidth < 700 && n > 4) c.detail = "light"; return m[2].loadCharacter(id, c); }, lite: slim, calm: S.calm, narrow: rect.width < rect.height * 1.05 });
    });
  });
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
  if (S.calm || S.drawn) S.timer = setTimeout(function(){ loop(S); }, 250);
  else S.raf = requestAnimationFrame(function(){ loop(S); });
}
function frame(S, at){
  var e = time(S), o = S.o;
  if (S.lang !== lang()){ S.lang = lang(); S.label(); S.capKey = ""; S.curtain.firstChild.textContent = t(o.side ? "dark" : "soon"); if (S.skip) S.skip.textContent = t("skip"); }
  if (S.drawn){ if (S.host.offsetParent === null){ S.gone = S.gone || at; if (at - S.gone > 2500) close(); } else S.gone = 0; sideWords(S, e); fits(S); return; }
  if (!S.scene){ if (!S.near && (o.local ? at > S.wait : e > S.until) && !S.skipped && !Podium3D.keep) flat(S); else words(S, e); return; }
  if (o.local && !S.t0) S.t0 = at;
  if (!S.shown){ S.shown = true; S.box.classList.add("p3-ready"); S.lastAt = 0; }
  // the results page is gone (back in the lobby): nothing to draw, and soon nothing to keep
  if (S.host.offsetParent === null) { S.lastAt = 0; S.gone = S.gone || at; if (at - S.gone > 2500) close(); return; }
  S.gone = 0;
  if (S.calm){ var still = e >= S.oneAt ? "one" : "podium"; if (S.still !== still){ S.still = still; S.scene.draw(e); } }
  else if (S.scene.draw(e) !== false) pace(S, at);
  words(S, e); if (!S.calm) sounds(S, e);
}
/* the names, in the page's own letters: crisp on every screen, right in both languages */
function words(S, e){
  if (S.o.side){ sideWords(S, e); return; }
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
/* Impostor: which side won, when it is there and once more under the last picture, with how it happened. Everybody's name
   stands over their head in that picture, and nowhere before it: nobody is picked out. */
function sideWords(S, e){
  var d = S.o.side, key = S.drawn ? "end" : S.calm ? (e >= S.oneAt ? "end" : "won") : e >= S.photo - 250 ? "end" : e >= S.first + 260 && e < d.beats.behind - 150 ? "won" : "", id = key + S.lang;
  if (S.wordKey !== id){
    S.wordKey = id; S.box.setAttribute("data-win", d.win); S.one.textContent = ""; S.one.classList.toggle("on", !!key);
    if (key){ el("p3-head", S.one, t(d.head)); if (key === "end") el("p3-how", S.one, t(d.how)); }
  }
  if (!S.scene) return;
  var tags = key === "end"; S.scene.heads().forEach(function(h){ var q = S.tag[h.id]; if (!q) return; var on = tags && h.on; if (q._on !== on){ q._on = on; q.classList.toggle("on", on); } if (on) q.style.transform = "translate(-50%,-100%) translate(" + h.x.toFixed(1) + "px," + Math.max(18, h.y).toFixed(1) + "px)"; });
  if (S.skip && !S.skipOff && e >= S.photo){ S.skipOff = true; S.skip.classList.add("off"); }
}
function sideSounds(S, e){
  var d = S.o.side, T = d.beats;
  function cue(k, at, name, gain, late){ if (S.heard[k] || e < at) return; S.heard[k] = true; if (e - at < (late || 400)) clip(name, gain, (e - at) / 1000); }
  cue("wait", T.first - 5400, "i3-win-wait", .8, 3000);
  cue("win", T.first, d.win === "wolf" ? "i3-win-wolf" : "i3-win-town", .9, 6000);
}
function sounds(S, e){
  if (S.o.side){ sideSounds(S, e); return; }
  var o = S.o, f = S.first, v = o.loud || 1;
  function cue(k, at, fn){ if (S.heard[k] || e < at) return; S.heard[k] = true; if (e - at < 400) fn((e - at) / 1000); }
  if (o.sounds){
    cue("roll", f - 2600, function(d){ clip("roll", .75 * v, d); });
    [3, 2].forEach(function(p){ if (o.at[p]) cue("p" + p, o.at[p], function(){ clip("boom", .6 * v); }); });
    cue("win", f + 120, function(){ clip("fanfare", .75 * v); clip("cheer", .5 * v); });
  }
  // the whole place celebrates (podium3d-scene.js, film), and under the picture of everyone one last great chord
  cue("party", f + 3900, function(){ clip("cheer", .5 * v); clip("boom", .4 * v); });
  cue("photo", f + PHOTO, function(){ clip("i3-win-end", .7 * v); clip("cheer", .45 * v); var T = sfx(); if (T && T.play) try { T.play("tick"); } catch(x){} });
}
/* Too slow to enjoy: one thing less at a time (lighter() in the scenes), by the gap between two pictures that were really drawn. The middle one counts, so
   one stop says nothing. When nothing is left to take away and it is a slide show all the same, the drawn ending takes over, at once. It used to jump to the last
   picture and go on at two and a half a second, for good (the owner, 2 January 2027, on a friend's laptop: "the ending celebration page either stuck or not
   playing but I do see Roo up in the sky", v2.1170.0). */
function pace(S, at){
  var last = S.drewAt; S.drewAt = at; if (S.calm || Podium3D.keep || !last) return;
  S.gaps.push(Math.min(1000, at - last)); var n = S.gaps.length; if (n < 9 && (n < 3 || S.gaps.reduce(function(a, b){ return a + b; }) < 1200)) return;
  var mid = S.gaps.slice().sort(function(a, b){ return a - b; })[n >> 1], held = window.TPGL && TPGL.held && TPGL.held(); S.gaps = []; S.fps = Math.round(1000 / mid);
  if (mid <= (held ? 90 : 48)){ S.tries = 0; return; }      // what was picked in Settings is kept, as long as it moves
  if (mid > 500){ S.why = "too slow"; flat(S); return; }      // one or two pictures a second: nothing that could be left out makes up for that
  var less = S.scene.lighter() !== false; while (less && mid > 170 && S.scene.lighter() !== false);      // a slide show already: all of it at once
  if (less){ S.lighter = (S.lighter || 0) + 1; S.drewAt = 0; S.tries = 0; return; }
  if (mid > 170 && (S.tries = (S.tries || 0) + 1) > 1){ S.why = "too slow"; flat(S); }
}
/* Whatever stops the picture (a chip that doesn't answer any more, or is taken away by the computer), nobody is left with somebody in mid air. */
function watch(S){
  var n = 0;
  S.eye = setInterval(function(){
    if (S.dead || S.drawn || S.calm || !S.shown){ n = 0; return; }
    if (document.hidden || S.host.offsetParent === null || Podium3D.keep){ n = 0; S.drewAt = 0; S.gaps = []; return; }      // nobody looks: nothing is drawn
    if (S.scene && S.scene.lost && S.scene.lost()){ S.why = "the chip was taken away"; flat(S); return; }
    if (S.seen !== S.drewAt){ S.seen = S.drewAt; n = 0; return; }
    if (++n * 250 >= LATE){ S.why = "the picture stands still"; flat(S); }
  }, 250);
}
/* as large as everybody fits in with their names, over the words: on a phone held either way, with two or with ten */
function fits(S){
  var hall = S.hall, w = S.view.clientWidth - 20, h = S.view.clientHeight - S.one.offsetHeight - 34, key = w + "x" + h, d = S.o.side; if (!hall || S.fitted === key || w < 60) return; S.fitted = key;
  var won = d.won.length, lost = d.lost.length, town = d.win === "town", size = 190, small = 0;
  function rows(list){ var out = [], at = 0, high = 0; list.forEach(function(x){ var wide = Math.max(x[0], 64) + 10; if (at && at + wide > w + 10){ out.push(high); at = high = 0; } at += wide; high = Math.max(high, x[1]); }); if (at) out.push(high); return out; }
  function many(n, one, high){ var l = []; while (n--) l.push([one, high]); return l; }
  for (; size > 34; size -= 3){ small = Math.max(32, Math.round(size * (town ? .74 : .6))); var a = many(won, size, size * 1.25 + 24), b = many(lost, small, small + 26), all = town ? rows(a.concat(b)) : rows(a).concat(rows(b)); if (all.reduce(function(x, y){ return x + y + 6; }, 0) <= h) break; }
  hall.style.setProperty("--d", size + "px"); hall.style.setProperty("--l", small + "px"); hall.style.bottom = S.one.offsetHeight + 22 + "px";
}
/* Impostor's ending without 3D: the place as a picture, the side that won on its stage, the others beside it, paper from above. Only the style sheet moves it, so it runs
   on anything, and a page that stops for a moment never leaves anybody in the air for good. */
function drawn(S, why){
  if (S.dead || S.drawn) return;
  var o = S.o, d = o.side, town = d.win === "town"; S.drawn = true; S.drawnAt = performance.now(); S.why = why || S.why || ""; clearInterval(S.eye);
  if (S.scene) try { S.scene.dispose(); } catch(e){} S.scene = null; S.view.textContent = "";
  if (window.console && console.info) console.info("podium3d: the ending is drawn, " + S.why);
  var face = function(id, i, side){ var p = o.people[id], q = el("p3-doll" + (p.me ? " me" : ""), side); q.style.setProperty("--i", i); q.innerHTML = "<span class=\"p3-hop\">" + avatarHTML(p) + "</span><small class=\"p3-tag on" + (p.me ? " me" : "") + "\">" + label(o, id) + "</small>"; };
  var room = el("p3-room", S.view); room.style.backgroundImage = "url(\"assets/places/" + d.place + (town ? "-day" : "-night") + (S.view.clientHeight > S.view.clientWidth ? "-tall" : "") + ".webp" + V + "\")";
  var hall = S.hall = el("p3-hall", S.view), won = el("p3-won", hall), lost = d.lost.length ? el("p3-lost", hall) : null;
  d.won.forEach(function(id, i){ face(id, i, won); }); if (lost) d.lost.forEach(function(id, i){ face(id, i, lost); });
  var paper = el("p3-paper", S.view); for (var i = 0; i < 26; i++) el("", paper, "", "i").style.cssText = "left:" + (i * 37 % 100) + "%;--c:" + ["#ffd24a", "#fff6da", town ? "#58b4ff" : "#ff4d6d", town ? "#7de0b1" : "#9a5cff", "#ff8f6b"][i % 5] + ";animation-delay:-" + (i * 7 % 50) / 10 + "s;animation-duration:" + (4 + i * 13 % 25 / 10) + "s";
  S.box.classList.add("p3-ready", "p3-drawn"); S.shown = true; S.tags.hidden = true; if (S.skip) S.skip.classList.add("off");
  if (!S.calm){ if (!S.heard.win) clip(town ? "i3-win-town" : "i3-win-wolf", .9); S.heard.wait = S.heard.win = true; }
  clearTimeout(S.timer); if (S.raf) cancelAnimationFrame(S.raf); S.raf = 0; loop(S);
}
function skip(){
  var S = now; if (!S || S.dead || S.skipped || S.drawn) return;
  S.skipped = true; S.shift = Math.max(0, S.photo + 60 - S.o.clock());
  var T = sfx(); if (T && T.stopClip) try { T.stopClip("roll"); if (S.o.side) ["i3-win-wait", "i3-win-town", "i3-win-wolf"].forEach(function(n){ T.stopClip(n); }); } catch(e){}
  if (S.o.side) clip("i3-win-end", .9);   // the last chord alone
  ["roll", "p2", "p3", "wait", "win"].forEach(function(k){ S.heard[k] = true; });
  S.flashed = true; S.heard.photo = true; if (S.skip) S.skip.classList.add("off");
  if (S.o.onSkip) S.o.onSkip();
}
function flat(S){
  if (S.dead) return;
  if (S.o.side){ drawn(S, S.why); return; }
  var o = S.o; if (now === S) close(); if (o.onFlat) try { o.onFlat(); } catch(e){}
}
function close(){
  var S = now; if (!S) return;
  now = null; S.dead = true;
  if (S.raf) cancelAnimationFrame(S.raf); clearTimeout(S.timer); clearInterval(S.eye);
  if (S.ro) S.ro.disconnect();
  if (S.scene) try { S.scene.dispose(); } catch(e){}
  if (S.box && S.box.parentNode) S.box.parentNode.removeChild(S.box);
  S.host.classList.remove("p3-on");
  if (S.scene || S.drawn) unkeep();
}
/* Fast & Victorious and Stamp the Word keep the same record of a finished
   match (groups of rows with a place, and when each place is shown). */
function recap(host, plan, x){
  var people = {}, seats = x.seats.map(function(p){ return p.playerId; }), has = {}, top = plan.groups.filter(function(g){ return g.place <= 3; });
  var cast = plan.cast || plan.rows;   // v2.652.0: of more than ten, those who stand there (big-room.js)
  cast.forEach(function(r){ has[r.id] = 1; people[r.id] = { name: r.player.name || RRG.t("shell.player"), avatarId: r.player.avatarId, look: r.player.look || null, me: r.id === x.me }; });
  var order = seats.filter(function(id){ return has[id]; }); cast.forEach(function(r){ if (order.indexOf(r.id) < 0) order.push(r.id); });
  var bySeat = function(rows){ return order.filter(function(id){ return rows.some(function(r){ return r.id === id; }); }); };
  return open(host, { key: x.key, groups: top.map(function(g){ return { place: g.place, ids: bySeat(g.rows), team: g.team, name: g.name, rows: g.rows, total: x.total(g), title: x.title ? x.title(g) : "" }; }),
    others: bySeat(plan.groups.filter(function(g){ return g.place > 3; }).reduce(function(a, g){ return a.concat(g.rows); }, [])),
    order: order, people: people, at: plan.sched.revealAt, clock: function(){ return x.now() - plan.startAt; }, place: x.place, track: x.track, team: !!plan.teams, teamName: x.teamName, sign: x.sign || "", sounds: x.sounds, onSkip: x.onSkip, onFlat: x.onFlat });
}
/* Impostor: the end of a round (podium3d-side.js). No points and no ranks: one side has won, and all of it stands together.
   x: { key, win: "town" or "wolf", how: "caught", "back" (caught, but the word was guessed) or "hidden", place,
        rows: [{ id, name, avatarId, look, me, won }] in the order of the seats, onEnd } */
function round(host, x){
  var won = x.rows.filter(function(r){ return r.won; }), lost = x.rows.filter(function(r){ return !r.won; }), ids = function(l){ return l.map(function(r){ return r.id; }); };
  if (x.rows.length < 2 || !won.length || !x.place) return null;
  var people = {}, T = beats(x.win); x.rows.forEach(function(r){ people[r.id] = { name: r.name, avatarId: r.avatarId, look: r.look || null, me: r.me }; });
  return open(host, { key: x.key, groups: [{ place: 1, ids: ids(won) }], others: ids(lost), order: ids(x.rows), people: people, at: { 1: T.first }, clock: function(){ return 0; }, local: true, place: x.place,
    side: { win: x.win, how: x.how, head: x.win === "town" ? "town" : won.length > 1 ? "wolves" : "wolf", won: ids(won), lost: ids(lost), beats: T, place: x.place },
    weary: !!(window.Imp3D && Imp3D.level === 0) && !Podium3D.keep, sounds: true, onFlat: x.onEnd, onSkip: function(){} });
}
/* how long it takes until everybody stands together, for what has to wait for that (achievements) */
function lasts(win){ return beats(win).photo + 2600; }
setInterval(warmRoom, 1500);
/* keep: for tests on a computer without a graphics chip (?3d=always, as in race3d.js) */
var Podium3D = window.Podium3D = { wait: WAIT, recap: recap, ok: ok, warm: warm, round: round, lasts: lasts, beats: beats, open: open, close: close, skip: skip, active: function(){ return !!now; }, over: function(){ return !!now && !!now.shown && (now.drawn ? performance.now() - now.drawnAt > 6000 : time(now) > now.photo + 2600); } /* everybody stands together and only waves on: other things may come again */, building: function(){ return !!now && !now.shown; }, state: function(){ return now; }, keep: /[?&]3d=always/.test(location.search), text: TX };
})();
