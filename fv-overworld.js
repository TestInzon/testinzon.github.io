/* fv-overworld.js · Classic or Overworld for Fast & Victorious
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "should we allow users to select either the Classic or Overworld version?" Classic: type the verse to move your car, up to 30 people. Overworld: drive yourself at the race day
   circuit of 13 Overworld (circuit-race.js), choose the next words at every arch, and say the verse at the end; up to 8. The host or a co-host picks at the top of the lobby, Classic is picked already.
   Off in one step: TPOverRace.ON = false below. Then there is no choice, and every race is Classic, as it always was.

   How the whole lobby gets there and back: this page stays open all the time, with its seat, its chat and its one connection. The circuit opens over it, a page of our own in a frame (square.html?race=lobby,
   over-race.js), and closes again. So nobody can lose the lobby on the way, a guest races like anybody else, and whoever opens the page anew is back in their seat and on the road.

   Lined up (the owner, 2 Jan 2027: "another character who can allow to start an actual driving racing match", "how many laps and bots and settings like this"): LINED = false below, and laps are three again and
   nobody opens this lobby from 13 Universe. Lyle at the start line there (lyle.js) leaves a note in this tab, "tp_race" { k: "1:3", laps, bots, level, ts }; the page makes a lobby as it does for friends who come
   from a garage, and noted() sets it up: this race, that verse, those laps and bots. From there on it is a lobby like any other.

   In the room (no new Firebase rule: whoever sits in a room may write in it):
     raceKind    "overworld", or nothing for Classic          raceVerse  a verse somebody asked for ("Another verse")          raceNo  how many races there were: another verse each time
     raceLaps    2 or 5; nothing for three
     ow          the race: { id, k: "1:3", ver, made, t: when it starts at the latest, call: who drives, people and bots (TPCircuitRaceCore.call), at: { who: "back" }, m: { who: a line } }
                 m is what everybody says of themselves, about once a second (circuit-race.js, "FROM OUTSIDE"): take() lifts it out before anything else on the page looks at the room
     players/ID/flat   this device can't show the circuit
   The room stays a lobby the whole time, so joining, chat, hosts and the sweep work as ever. Nothing is stored with an account. */
window.TPOverRace = (function(){
  "use strict";
  var ON = true, LINED = true;
  var MOST = 8;   // as many as the grid of the circuit has places (circuit-race-core.js, SEATS); the handbook reads it here
  var WAIT = 40000 /* so long the race itself waits for whoever loads slowly */, LONGEST = 10 * 60000, LATE = 120000 /* whoever is home and still seals keeps the others waiting no longer than this */;
  var VER = (function(){ try { return (/\?v=[\d.]+/.exec(document.currentScript.src) || [""])[0]; } catch(e){ return ""; } })();
  var page = null, K = null, coreIs = null, open_ = null, said = "", solo = { kind: "", no: 0, verse: "", laps: 3 }, gone = {}, flatTold = "", heard = { id: "", m: {} };
  function $(id){ return document.getElementById(id); }
  function t(k, p){ return RRG.t("ow." + k, p); }
  function esc(s){ return escapeHTML(String(s == null ? "" : s)); }
  function hash(s){ var h = 2166136261; for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h ^ (h >>> 13)) >>> 0; }
  function ref_(k){ return RRG.refText("Revelation " + k); }
  function calm(){ return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function core(){ return coreIs || (coreIs = new Promise(function(ok, no){ if (window.TPCircuitRaceCore){ K = window.TPCircuitRaceCore; return ok(K); } var e = document.createElement("script"); e.src = "circuit-race-core.js" + VER; e.onload = function(){ K = window.TPCircuitRaceCore; ok(K); }; e.onerror = function(){ coreIs = null; e.remove(); no(new Error("core")); }; document.head.appendChild(e); })); }

  /* ── which race it is ── */
  function humans(room){ var P = room.players || {}; return Object.keys(P).filter(function(id){ return P[id] && !P[id].isBot; }); }
  function bots(room){ var P = room.players || {}; return Object.keys(P).filter(function(id){ return P[id] && P[id].isBot; }); }
  function by(room){ var P = room.players || {}; return function(a, b){ return (P[a].joinedAt || 0) - (P[b].joinedAt || 0) || (a < b ? -1 : 1); }; }
  var can = { yes: false, at: -1e9 }; function flat(){ if (!can.yes && performance.now() - can.at > 30000) can = { yes: !!(window.TPGL && TPGL.gives && TPGL.gives()), at: performance.now() }; return !can.yes || !!gone.flat; }      // asking takes a chip's place each time: once is enough
  /* why it can't be Overworld just now, though it is picked: "" or a whole sentence for everybody */
  function why(room){
    var H = humans(room), P = room.players || {}; if (H.length > MOST) return t("many", { n: H.length });
    var f = H.filter(function(id){ return P[id].flat; }).sort(by(room))[0]; if (f) return f === page.me() ? t("flatMe") : t("flat", { name: P[f].name });
    return "";
  }
  function over(room){ return ON && !!room && room.raceKind === "overworld" && !why(room); }

  /* ── the verse ── out of what the lobby has chosen: the race wants a verse of a certain length. Another one each race; the host may ask for another. None of them fits: the nearest one in the Bible that does */
  function pool(p){
    var L = [], a = p.chapter, z = p.endChapter || a; if (!K || !a) return { L: L };
    for (var c = a; c <= z; c++) page.verses(p.ver, c).forEach(function(v){ if (c === a && v[0] < p.from || c === z && v[0] > p.to) return; if (K.many(c + ":" + v[0])) L.push(c + ":" + v[0]); });
    if (L.length) return { L: L };
    var all = []; for (c = 1; c <= 22; c++) page.verses(p.ver, c).forEach(function(v){ all.push(c + ":" + v[0]); });
    var i = Math.max(0, all.indexOf(a + ":" + p.from)); for (var d = 1; d < all.length; d++){ if (all[i + d] && K.many(all[i + d])) return { L: [all[i + d]], near: true }; if (all[i - d] && K.many(all[i - d])) return { L: [all[i - d]], near: true }; }
    return { L: L };
  }
  function passage(room){ return room ? room.passageSource === "random" ? room.passageRange || room.passage : room.passage : page.passage(); }
  function verse(room){
    var p = passage(room) || {}, P = pool(p), no = room ? room.raceNo || 0 : solo.no, asked = room ? room.raceVerse : solo.verse; if (!P.L.length) return null; if (asked && P.L.indexOf(asked) >= 0) return { k: asked, L: P.L, near: P.near, ver: p.ver };
    return { k: P.L[(hash(room ? page.code() : "alone") + no) % P.L.length], L: P.L, near: P.near, ver: p.ver };
  }
  function text(ver, k){ var m = k.split(":"), v = page.verses(ver, +m[0]).filter(function(x){ return x[0] === +m[1]; })[0]; return v ? v[1] : ""; }

  /* ── who is still out there ── */
  function people(ow){ var L = ow && ow.call && ow.call.p || []; return Object.keys(L).map(function(i){ return L[i]; }); }
  function word(ow, id){ var l = ow && heard.id === ow.id && heard.m[id], u = l && K && K.unline(l); return u && u.seed === ow.call.seed ? u : null; }
  /* "" on the way, "grid" there, "home" over the line, "sealed", "back" in the lobby again */
  function state(ow, id){ if ((ow.at || {})[id] === "back") return "back"; var u = word(ow, id); return !u ? "" : u.left ? "back" : u.sealed ? "sealed" : u.home ? "home" : "grid"; }
  function out(room){
    var ow = room && room.ow, now = page.now(), P = room && room.players || {}; if (!ow || !ow.call || now > ow.t + LONGEST) return []; if (!K) core().then(function(){}, function(){});
    var L = people(ow).map(function(c){ return c.i; }).filter(function(id){ return P[id] && P[id].online !== false && state(ow, id) !== "back"; });
    if (L.length && L.every(function(id){ var u = word(ow, id); return u && u.home && now - ((u.t || ow.t) + u.home) > LATE; })) return [];
    return L;
  }

  /* ── the choice, at the top of the lobby and alone ── */
  var CARDS = [["classic", ""], ["over", "overworld"]];
  function card(c, on, most){ return '<button type="button" class="ow-card' + (on ? " mine" : "") + '" data-ow="' + (c[1] || "classic") + '" aria-pressed="' + on + '"><img src="assets/tracks/kind-' + c[0] + (RRG.langPref() === "ko" ? "-ko" : "") + ".webp" + VER + '" width="960" height="540" alt=""><span><b>' + esc(t(c[0])) + '</b><small>' + esc(t(c[0] + "P")) + (most ? " <i>" + esc(t("most", { n: most })) + "</i>" : "") + "</small></span></button>"; }
  function put(e, h){ if (e._h === h) return; var f = document.activeElement, k = f && e.contains(f) && f.dataset.ow; e._h = h; e.innerHTML = h; if (k){ var b = e.querySelector('[data-ow="' + k + '"]'); if (b) b.focus({ preventScroll: true }); } }
  function build(id){ var e = $(id); if (!e) return null; if (!e._ow){ e._ow = true; e.innerHTML = '<h3 class="ow-ask"></h3><div class="ow-cards" role="group"></div><p class="ow-note" role="status"></p><p class="ow-verse"></p><div class="ow-laps" hidden></div><p class="ow-out" role="status"></p>'; e.addEventListener("click", pressed); } e.hidden = !ON; return e; }
  function faces(L, P){ return '<span class="ow-faces">' + L.slice(0, 8).map(function(id){ return avatarHTML(P[id]); }).join("") + "</span>"; }
  function line(v, may, chance){ return !v ? "" : "<span>" + esc(chance ? t("chance") : t(v.near ? "near" : "verse", { v: ref_(v.k) })) + "</span>" + (may && !chance && v.L.length > 1 ? '<button type="button" class="ow-other" data-ow="other"><span class="tp-ic tp-ic-repeat" aria-hidden="true"></span>' + esc(t("other")) + "</button>" : ""); }
  /* two, three or five laps: whoever manages the lobby picks, the others read it */
  function laps(room){ var n = room ? room.raceLaps : solo.laps; return LINED && (n === 2 || n === 5) ? n : 3; }
  function lapsRow(e, room, on, may){ var w = e.querySelector(".ow-laps"), n = laps(room); w.hidden = !on || !LINED; if (w.hidden) return; put(w, '<span id="' + e.id + 'Laps">' + esc(t("laps")) + "</span>" + (may ? '<div class="tp-seg lv3-seg" role="group" aria-labelledby="' + e.id + 'Laps">' + [2, 3, 5].map(function(x){ return '<button type="button" data-ow="laps' + x + '" class="' + (x === n ? "active" : "") + '" aria-pressed="' + (x === n) + '">' + x + "</button>"; }).join("") + "</div>" : "<b>" + n + "</b>")); }
  function paint(room){
    if (!page) return; if (!room) return paintSolo(); var e = build("lobbyKind"); if (!e) return; if (!ON || room.status !== "lobby"){ e.hidden = true; $("lobbyPanel").classList.remove("is-over"); return; }
    var kind = room.raceKind === "overworld", no = kind ? why(room) : "", on = kind && !no, may = page.manage(), L = out(room), P = room.players || {}, b = bots(room).length - Math.max(0, MOST - humans(room).length);
    e.querySelector(".ow-ask").textContent = t(may ? "ask" : "asked"); put(e.querySelector(".ow-cards"), CARDS.map(function(c){ return card(c, c[1] ? on : !on, c[1] ? MOST : page.most); }).join("")); e.classList.toggle("is-set", !may);
    var n = e.querySelector(".ow-note"), w = no || on && b > 0 && t("bots", { n: b }) || (!kind && humans(room).length > MOST && said === "many" ? why(room) : ""); n.hidden = !w; if (n.textContent !== w) n.textContent = w;
    var v = e.querySelector(".ow-verse"); v.hidden = !on; if (on){ if (!K) core().then(function(){ if (page.room()) paint(page.room()); }, function(){}); else put(v, line(verse(room), may, room.passageSource === "random")); ahead(); } lapsRow(e, room, on, may);
    var o = e.querySelector(".ow-out"), ow = room.ow; o.hidden = true; if (L.length){ o.hidden = false; put(o, faces(L, P) + "<span>" + esc(t("on", { v: ref_(ow.k) })) + "</span>"); } else if (ow && ow.call && page.now() < ow.t + 30 * 60000){ var h = result(ow, P); if (h){ o.hidden = false; put(o, h); } }
    $("lobbyPanel").classList.toggle("is-over", on);
  }
  /* the last race in one line: who was first home, and who has sealed it */
  function result(ow, P){
    var H = people(ow).map(function(c){ var u = word(ow, c.i) || {}; return { id: c.i, m: u.home, z: u.sealed }; }).filter(function(x){ return x.m; }); if (!H.length) return ""; var S = H.filter(function(x){ return x.z; });
    return faces((S.length ? S : H).map(function(x){ return x.id; }).filter(function(id){ return P[id]; }), P) + "<span>" + esc(S.length === H.length && H.length > 1 ? t("one", { v: ref_(ow.k) }) : S.length ? t("sealed", { v: ref_(ow.k), n: S.length, m: H.length }) : t("raced", { v: ref_(ow.k) })) + "</span>";
  }
  function paintSolo(){
    var e = build("soloKind"); if (!e || !ON) return; var on = solo.kind === "overworld", no = on && flat() ? t("flatMe") : ""; if (no) on = false; var L = window.TPAlone ? TPAlone.bots().length - (MOST - 1) : 0;
    e.querySelector(".ow-ask").textContent = t("ask"); put(e.querySelector(".ow-cards"), CARDS.map(function(c){ return card(c, c[1] ? on : !on, 0); }).join("")); var w = no || on && L > 0 && t("bots", { n: L }) || "", n = e.querySelector(".ow-note"); n.hidden = !w; if (n.textContent !== w) n.textContent = w;
    var v = e.querySelector(".ow-verse"); v.hidden = !on; if (on){ if (!K) core().then(paintSolo, function(){}); else put(v, line(verse(null), true, page.random())); ahead(); } lapsRow(e, null, on, true); e.querySelector(".ow-out").hidden = true; $("setupPanel").classList.toggle("is-over", on);
  }
  function pressed(e){
    var b = e.target.closest("[data-ow]"), k = b && b.getAttribute("data-ow"), room = page.room(); if (!b) return; if (room && !page.manage()){ page.say(t("host")); return; } if (window.TPSfx) TPSfx.play("tap");
    if (k === "other"){ var v = verse(room); if (!v) return; var next = v.L[(v.L.indexOf(v.k) + 1) % v.L.length]; if (room) page.ref().child("raceVerse").set(next).catch(function(){}); else { solo.verse = next; paintSolo(); } return; }
    var lp = /^laps([235])$/.exec(k); if (lp){ var n = +lp[1]; if (room) page.ref().child("raceLaps").set(n === 3 ? null : n).catch(function(){}); else { solo.laps = n; paintSolo(); } return; }
    var kind = k === "overworld" ? k : ""; if (!room){ solo.kind = kind; paintSolo(); return; } if (kind === (room.raceKind || "")){ if (kind && why(room)) page.say(why(room)); return; } page.ref().child("raceKind").set(kind || null).catch(function(){});
  }
  /* once Overworld is picked, what the circuit needs is fetched ahead, a few files at a time, so that everybody lines up sooner */
  var fetched = false; function ahead(){
    var c = navigator.connection || {}; if (fetched || c.saveData || /(^|-)2g/.test(c.effectiveType || "") || flat()) return; fetched = true;
    fetch("square.html").then(function(r){ return r.text(); }).then(function(h){ var m = /\}\)\("(\.js\?v=[\d.]+)", "([^"]*)", "([^"]*)", "([^"]*)"\)/.exec(h), L = []; if (!m) return; m[2].split(" ").concat(m[3].split(" ")).forEach(function(u){ if (!/^https:/.test(u)) L.push(/\.js$|\?/.test(u) ? u : u + m[1]); }); L.push(m[4].split(" ")[0]); MORE.forEach(function(u){ L.push(u + VER); });
      (function next(){ var u = L.shift(); if (!u || open_) return; fetch(u, { priority: "low" }).then(function(r){ return r.blob(); }).catch(function(){}).then(next); })(); }).catch(function(){ fetched = false; });
  }
  var MORE = ["world-beyond.js", "world-circuit.js", "world-race.js", "circuit-core.js", "circuit.js", "circuit-race-core.js", "circuit-wheel.js", "circuit-race.js", "count-in.js", "review.js", "goals.js", "verse-source.js", "square-ride.js"];

  /* ── off to the circuit ── */
  function made(P, H, B, v, laps){      // people first, then bots; in no fixed order: nobody has the front row for being the host
    if (!v) return null; var L = H.slice(0, MOST), now = page.now(); for (var i = L.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)), x = L[i]; L[i] = L[j]; L[j] = x; } function who(id){ var p = P[id]; return { id: id, name: p.name || "", avatarId: p.avatarId || DEFAULT_AVATAR_ID, look: p.look || null, level: p.difficulty || "medium" }; }
    var c = K.call({ k: v.k, people: L.map(who), bots: B.slice(0, MOST - L.length).map(who), laps: laps, stunts: !!K.STUNTS }); return c && { id: c.seed.toString(36) + Math.floor(now / 1000).toString(36), t: now + WAIT, k: v.k, ver: v.ver, made: now, call: c };
  }
  /* the page's own start asks here first. True: it is taken care of */
  function start(room){
    var L = out(room), P = room.players || {}; if (!ON) return false;
    if (L.length){ page.say(t("wait", { names: L.map(function(id){ return P[id].name; }).join(", ") })); return true; } if (room.raceKind !== "overworld") return false; if (why(room)) return false;      // everybody has read why: this one is Classic
    core().then(function(){
      room = page.room(); if (!room || !over(room) || out(room).length) return; var H = humans(room).filter(function(id){ return P[id] && P[id].online !== false; }).sort(by(room)), ow = made(P, H, bots(room).sort(by(room)), verse(room), laps(room)); if (!ow) return page.say(RRG.t("sd.startFailed"));
      return page.ref().child("ow").transaction(function(was){ return was && was.made && ow.made - was.made < 4000 ? undefined : ow; }).then(function(r){ if (r && r.committed === false) return; page.ref().update({ raceNo: (room.raceNo || 0) + 1, raceVerse: null }).catch(function(){}); page.chat("ow.chat", { v: ow.k }); });
    }).catch(function(){ page.say(RRG.t("sd.startFailed")); }); return true;
  }
  /* alone, with the bots of the set-up */
  function startSolo(){
    if (!ON || solo.kind !== "overworld" || flat()) return false; if (open_) return true;
    core().then(function(){ var B = window.TPAlone ? TPAlone.bots() : [], room = { players: { me: page.solo() } }; B.forEach(function(b){ room.players[b.id] = b.p; }); var v = verse(null); if (!v) return; var ow = made(room.players, ["me"], B.map(function(b){ return b.id; }), v, laps(null)); if (!ow) return; solo.room = { players: room.players, ow: ow }; go(ow, true); }).catch(function(){ page.say(RRG.t("sd.startFailed")); }); return true;
  }

  /* ── the room, before anything else on the page looks at it ── lifts out what the vehicles say, so that live.js finds nothing new in it and nothing is drawn */
  function take(room){
    if (!ON || !room || !room.ow) return; heard = { id: room.ow.id, m: room.ow.m || {} }; delete room.ow.m; if (open_ && !open_.solo && open_.ow.id === room.ow.id) open_.hear(room);
  }
  /* ── lined up in 13 Universe ── what Lyle's card said (lyle.js), once, as this lobby begins and only by whoever made it */
  function noted(room){
    var n = null; if (!LINED || !page.bot || room.status !== "lobby" || room.hostId !== page.me()) return; try { n = JSON.parse(sessionStorage.getItem("tp_race") || "null"); if (n) sessionStorage.removeItem("tp_race"); } catch(e){} if (!n || !(Date.now() - n.ts < 180000) || room.raceKind) return;
    var m = /^(\d{1,2}):(\d{1,2})$/.exec(n.k || ""), p = page.passage() || {}, up = { raceKind: "overworld" }, lv = { e: "easy", m: "medium", h: "hard" }, i = 0, most = Math.max(0, Math.min(7, Math.floor(+n.bots) || 0)); if (n.laps === 2 || n.laps === 5) up.raceLaps = n.laps;
    if (m && page.verses(p.ver, +m[1]).some(function(v){ return v[0] === +m[2]; })){ up.raceVerse = n.k; up.passageSource = "chosen"; up.passageRange = null; up.passage = { ver: p.ver, chapter: +m[1], endChapter: +m[1], from: +m[2], to: +m[2], label: "Revelation " + n.k }; }
    page.ref().update(up).then(function(){ return (function next(){ if (i++ >= most || !page.room()) return; var l = lv[n.level] || lv["emh".charAt(Math.floor(Math.random() * 3))]; return Promise.resolve(page.bot(l)).then(next); })(); }).catch(function(){});
  }
  /* every change of the room: is there a race I am in and not at? */
  function room_(room){
    if (!page || !ON) return; noted(room); var me = page.me(), P = (room.players || {})[me], ow = room.ow;
    if (P && !!P.flat !== flat() && flatTold !== me + flat()){ flatTold = me + flat(); page.ref().child("players/" + me + "/flat").set(flat() ? true : null).catch(function(){}); }
    if (open_ && !open_.solo && (!ow || ow.id !== open_.ow.id || room.status !== "lobby")) shut();
    if (open_ && !open_.solo) open_.room(room);
    if (!open_ && ow && ow.call && room.status === "lobby" && P && page.now() < ow.t + LONGEST && !gone[ow.id] && people(ow).some(function(c){ return c.i === me; })) core().then(function(){ var r = page.room(); if (!open_ && r && r.ow && r.ow.id === ow.id && state(r.ow, me) !== "back") go(r.ow); }, function(){});
    paint(room);
  }

  /* ── over the lobby ── */
  function go(ow, alone){
    if (open_) shut(); var me = alone ? "me" : page.me(), C = people(ow), my = C.filter(function(c){ return c.i === me; })[0]; if (!my) return; if (alone) heard = { id: ow.id, m: {} };
    var O = open_ = { ow: ow, solo: !!alone, ear: null, step: 0, tries: 0, hello: 0, sent: 0, begun: performance.now(), scroll: [window.scrollX, window.scrollY], focus: document.activeElement };
    function is(){ var r = page.room(); return open_ === O && !!r && !!r.ow && r.ow.id === O.ow.id; }
    function here(c){ if (alone) return true; var r = page.room(), q = r && r.players && r.players[c.i]; return !!q && q.online !== false && state(O.ow, c.i) !== "back"; }
    function there(c){ return c.i === me && O.there || /^(grid|home|sealed)$/.test(state(O.ow, c.i)); }
    O.room = function(r){ O.ow = r.ow; cover(); }; O.hear = function(r){ O.ow = r.ow; if (O.ear) O.ear(heard.m); if (!O.there) cover(); };
    O.tick = setInterval(function(){ if (open_ !== O) return clearInterval(O.tick); size(); if (!O.there && !O.slow && performance.now() - O.begun > 75000){ O.slow = true; cover(); } }, 500);
    var e = O.e = document.createElement("div"); e.className = "ow-stage"; e.id = "owStage"; e.setAttribute("role", "dialog"); e.setAttribute("aria-label", t("go"));
    e.innerHTML = '<iframe class="ow-frame" title="' + esc(t("over")) + '" allow="autoplay; fullscreen"></iframe><div class="ow-cover"><picture><source media="(max-aspect-ratio: 1/1)" srcset="assets/tracks/over-cover-tall.webp' + VER + '"><img src="assets/tracks/over-cover.webp' + VER + '" alt=""></picture><div class="ow-box"><h2>' + esc(t("go")) + '</h2><p class="ow-ref">' + esc(ref_(ow.k)) + '</p><div class="ow-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div><div class="ow-crew"></div><p class="ow-slow" hidden>' + esc(t("slow")) + '</p><button type="button" class="ow-stay">' + esc(t(alone ? "stop" : "stay")) + "</button></div></div>";
    e.querySelector(".ow-stay").addEventListener("click", function(){ if (window.TPSfx) TPSfx.play("tap"); O.back("stay"); });
    /* what the frame asks of the lobby (over-race.js) */
    O.link = {
      call: ow.call, id: me, tr: ow.ver, solo: !!alone, who: person(my), now: function(){ return page.now(); },
      say: function(x){ if (alone) heard.m[me] = x; else if (is()) page.ref().child("ow/m/" + me).set(x).catch(function(){}); }, on: function(f){ O.ear = f; if (f) f(heard.m); },
      said: function(k){ if (k > O.step){ O.step = k; cover(); } }, anew: function(){ O.anew(); }, there: function(){ O.there = true; O.step = 1; cover(); lift(); }, home: function(){}, back: function(k){ O.back(k); }, fail: function(slow){ if (!slow) gone.flat = true; O.back(slow ? "late" : "fail"); },
      awake: function(){ var n = Date.now(); if (n - (O.woke || 0) < 4000) return; O.woke = n; if (window.TPConn && TPConn.touched) TPConn.touched(); }
    };
    function person(c){ var l = null; try { l = c.l ? JSON.parse(c.l) : null; } catch(x){} return { name: c.n, avatarId: c.a, look: l }; }
    function cover(){
      var k = O.there ? 1 : Math.max(.04, O.step), bar = e.querySelector(".ow-bar"); bar.firstChild.style.width = Math.round(k * 100) + "%"; bar.setAttribute("aria-valuenow", Math.round(k * 100)); e.querySelector(".ow-slow").hidden = !O.slow;
      var h = C.filter(here).map(function(c){ return '<span class="' + (there(c) ? "is-here" : "") + '">' + avatarHTML(person(c)) + "</span>"; }).join(""), w = e.querySelector(".ow-crew"); if (w._h !== h){ w._h = h; w.innerHTML = h; }
    }
    function lift(){ if (O.lifted) return; O.lifted = true; setTimeout(function(){ e.classList.add("is-there"); try { e.firstChild.contentWindow.focus(); } catch(x){} }, 60); }
    O.back = function(k){ gone[O.ow.id] = 1; if (!alone && is()) page.ref().child("ow/at/" + me).set("back").catch(function(){}); shut(k); if (k === "fail" || k === "late"){ page.say(t(k === "fail" ? "noGo" : "late")); if (!alone && page.room()) room_(page.room()); else paintSolo(); } };
    document.body.appendChild(e); cover(); void e.offsetWidth; e.classList.add("on"); if (window.TPSfx) TPSfx.play("start"); document.documentElement.classList.add("ow-busy"); page.quiet(true);
    /* the line may go while the page is on its way: what comes back empty, or with a file missing, is fetched anew, sooner than anybody has to press something */
    O.anew = function(){ if (open_ !== O || O.there) return; O.tries++; if (performance.now() - O.begun > 120000) return O.back("late"); O.hello = 0; O.ear = null; O.sent = performance.now(); e.firstChild.src = "square.html?race=lobby"; };
    e.firstChild.addEventListener("load", function(){ var w = e.firstChild.contentWindow, ok = false; if (open_ !== O || !O.sent || O.there) return; try { ok = !!(O.hello && w.TPSquare && w.TPSquare.raceWith); } catch(x){} if (!ok) setTimeout(function(){ O.anew(); }, Math.min(8000, 1000 * O.tries + 500)); if (!ok && O.tries > 2 && !O.slow){ O.slow = true; cover(); } });
    var begin = function(){ if (open_ !== O) return; document.documentElement.classList.add("ow-on"); size(); O.anew(); }; setTimeout(begin, calm() ? 60 : 420);
    function size(){ var v = window.visualViewport; if (!v || v.scale > 1.01) return; var h = Math.round(v.height) + "px", y = Math.round(v.offsetTop) + "px"; if (e.style.height !== h) e.style.height = h; if (e.style.top !== y) e.style.top = y; } O.size = size; if (window.visualViewport){ visualViewport.addEventListener("resize", size); visualViewport.addEventListener("scroll", size); }
  }
  function shut(k){
    var O = open_; if (!O) return; open_ = null; clearInterval(O.tick); if (window.visualViewport){ visualViewport.removeEventListener("resize", O.size); visualViewport.removeEventListener("scroll", O.size); } O.ear = null; document.documentElement.classList.remove("ow-on", "ow-busy"); window.scrollTo(O.scroll[0], O.scroll[1]);
    O.e.classList.remove("on"); O.e.classList.add("off"); try { O.e.firstChild.contentWindow.TPLobbyRace.quiet(); } catch(e){} setTimeout(function(){ try { O.e.firstChild.contentWindow.TPLobbyRace.end(); } catch(e){} try { O.e.firstChild.src = "about:blank"; } catch(e){} O.e.remove(); }, calm() ? 0 : 380); page.quiet(false); if (O.solo){ if (k !== "stay" && k !== "fail" && k !== "late"){ solo.no++; solo.verse = ""; } solo.room = null; paintSolo(); } else if (page.room()) paint(page.room());
    try { if (O.focus && O.focus.isConnected) O.focus.focus({ preventScroll: true }); } catch(e){}
  }

  return { get ON(){ return ON; }, get LINED(){ return ON && LINED; }, MOST: MOST, laps: laps, attach: function(p){ page = p; if (ON) paintSolo(); document.addEventListener("tp-lang-change", function(){ ["lobbyKind", "soloKind"].forEach(function(i){ var e = $(i); if (e) e.querySelectorAll("*").forEach(function(x){ x._h = null; }); }); if (page.room()) paint(page.room()); else paintSolo(); }); setInterval(function(){ var r = page.room(); if (r && ON && r.status === "lobby" && r.ow && !open_) paint(r); }, 3000); },
    take: take, room: room_, start: start, solo: startSolo, over: over, why: why, verse: verse, out: out, paint: paint, paintSolo: paintSolo, gone: function(){ if (open_ && !open_.solo) shut(); flatTold = ""; }, get at(){ return !!open_; }, get _o(){ return open_; }, child: function(w){ if (!open_ || open_.e.firstChild.contentWindow !== w) return null; open_.ear = null; open_.hello = 1; return open_.link; } };
})();
