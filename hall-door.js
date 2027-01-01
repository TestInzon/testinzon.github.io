/* hall-door.js · the great door of Stamp's hall, on top of the Mountain
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "they can enter and the door opens to collect the accessories. Others can see the door opening but they can only enter if they've collected 13 pages";
   "Users who have 13 pages can go in and out of the building freely. Those without cannot go inside yet".

     const D = TPHallDoor({ V, near, host, ver, calm, riding, me, act, recites })
        act(what, x)     tells whoever is near (square-net.js): "door" somebody with all thirteen pages stands before it, "recite" somebody recites here, "off" at its end
     D.told(id, what, x)  the same from somebody else      D.step(dt)      D.end()
   What there is to do: "Recite Revelation" (door-recite.js), "Knock" until one has the thirteen pages, "Go in" from then on, or simply walking through the doorway: the room, and the way
   out of it, is hall-inside.js. The doors open by themselves for whoever has them all, for everybody
   near to see, stay open while somebody of these stands there, and close softly again. Nobody walks through an open wing. Whoever hasn't all pages is stopped at the doorstep by the light in it. Whoever hasn't got them yet hears kindly how many there are and both ways to get the rest.
   The lamps and the pages on the frame: hall-door3d.js. Checked by tests/check-v2-door-recite.js and tests/door-recite.mjs */
(function(root){
"use strict";
var NEAR = 6.5, HIGH = 2.4, READY = 26, KEEP = 11000, AGAIN = 8000, FAR = 70, WING = [[1.38, .30, .36], [1.46, .72, .36], [1.52, 1.12, .36] /* where the wings stand when they are open */, [.35, -.5, .62], [.95, -.5, .62] /* and the light between them, which nobody climbs */], ICONS = {
  door: "<path d='M6 20.500V7.500a6 6 0 0 1 12 0v13M3.500 20.500h17M12 2.500v18M10 12.500v1.500M14 12.500v1.500'/>",
  book: "<path d='M12 6.500C10 4.800 7 4.300 3.500 4.500v13.500c3.500-.2 6.500.3 8.500 2 2-1.700 5-2.200 8.500-2V4.500C17 4.300 14 4.800 12 6.500zM12 6.500V20'/>" };
var W = { recite: ["Recite Revelation", "요한계시록 외우기"], knock: ["Knock", "문 두드리기"], go: ["Go in", "들어가기"],
  some: ["You have {n} of 13 pages. Merchants on the road bring them, and so does reciting here.", "13쪽 중 {n}쪽이 있어요. 길에서 만나는 상인에게 받거나, 여기서 말씀을 외워도 받아요."],
  soon: ["You have {n} of 13 pages. See you inside!", "13쪽 중 {n}쪽이 있어요. 곧 안에서 만나요!"], open: ["The doors are open for you. Welcome!", "문이 열렸어요. 어서 들어오세요!"],
  stuck: ["The doors are stuck. Try again in a moment.", "문이 잘 안 열려요. 잠시 뒤에 다시 해 보세요."] };
//__DOOR_START__
/* who holds the doors open: me with all pages, or somebody who said so a moment ago and still stands there */
function open(me, others, now){ return !!(me && me.full && me.d < NEAR && me.h < HIGH) || others.some(function(p){ return now - p.at < KEEP && p.d < NEAR + 1.5; }); }
root.TPHallDoorCore = { open: open, NEAR: NEAR, KEEP: KEEP, AGAIN: AGAIN };
//__DOOR_END__
if (typeof document === "undefined") return;
function ko(){ return (document.documentElement.getAttribute("lang") || "").indexOf("ko") === 0; }
function t(k, p){ return W[k][ko() ? 1 : 0].replace(/\{(\w+)\}/g, function(m, x){ return p && p[x] !== undefined ? p[x] : m; }); }
function play(n, o){ try { if (root.TPSfx) TPSfx.play(n, o); } catch(e){} }

root.TPHallDoor = function(o){
  var V = o.V, B = V.beyond, M = B.mountain, sn = Math.sin(M.q), cs = Math.cos(M.q), said = {}, L = null, loading = false, dead = false, wide = 0, told = 0, was = false, spoke = 0, away = true, f = null, dirty = true, pop = false, t_ = 1, reciting = false, all = false, I = null, going = null, voiced = false, quiet_ = false, hail = 0, leaves = [], pressed = 0;
  /* from the land's numbers into the hall's own, and back */
  function inn(x, z){ var a = x - M.x, b = z - M.z; return [a * cs - b * sn, a * sn + b * cs]; } function out(x, z){ return [M.x + x * cs + z * sn, M.z - x * sn + z * cs]; }
  var AT = out(0, 1.5), MID = out(0, -.1);
  function pages(){ return root.TPWorld ? TPWorld.pages().length : 0; } function full(){ return !!root.TPWorld && pages() === TPWorld.core.ROAD.length; }
  function mine(){ var m = V.G.me; if (!m) return null; return { d: Math.hypot(m.x - MID[0], m.z - MID[1]), h: Math.abs((m.y === undefined ? V.map.height(m.x, m.z) : m.y) - V.map.height(AT[0], AT[1])), full: full() }; }
  function free(){ return !o.riding() && !(root.TPFloat && TPFloat.now); }
  function files(L){ return L.reduce(function(p, f){ return p.then(function(){ return new Promise(function(ok, no){ var css = /css$/.test(f), e; if (document.querySelector((css ? "link[href^='" : "script[src^='") + f + "']")) return ok(); e = document.createElement(css ? "link" : "script"); if (css){ e.rel = "stylesheet"; e.href = f + o.ver; } else e.src = f + o.ver; e.onload = ok; e.onerror = function(){ e.remove(); no(new Error(f)); }; document.head.appendChild(e); }); }); }, Promise.resolve()); }
  function stuck(){ o.near.say(W.stuck, { of: "hall", rank: 1 }); }

  /* ── reciting ── */
  function recite(){
    if (f || !root.TPFloat) return; play("tap"); files(["door-recite.css", "door-recite.js"]).then(function(){
      var m = V.G.me; if (dead || f || !m || TPFloat.now) return; var at = inn(m.x, m.z), x = Math.max(-1.5, Math.min(1.5, at[0])), p = out(x, 2.5); if (V.map.free(p[0], p[1])) V.G.to(p[0], p[1], Math.atan2(MID[0] - p[0], MID[1] - p[1]));
      f = TPFloat({ V: V, host: o.host, at: MID, high: 2.4, tall: 6.2, near: 9, still: true, angle: x > 0 ? -.42 : .42, calm: o.calm, play: play, label: t("recite"), back: function(){ return TPRecite.back(); }, done: function(){ f = null; tell(false); } });
      return TPRecite.open({ f: f, on: function(what, x){ if (what === "go") tell(true); else if (what === "rest") tell(false); else if (what === "verse") dirty = true; else if (what === "chapter"){ dirty = true; pop = x.first; if (x.first) cheer(x); if (x.page && x.pages >= 13) whole(); } } }); if (o.win && o.win()) o.win().ready();
    }).catch(function(e){ console.warn("recite", e); if (f) f.leave(); stuck(); });
  }
  function tell(on){ if (reciting === on) return; reciting = on; o.act("recite", on ? "" : "off"); }
  /* the thirteenth page came from reciting: the pages become the book out here, before the doors (win.js) */
  function whole(){ setTimeout(function(){ var w = o.win && o.win(), L = TPWorld.told(), no = TPWorld.core.ROAD.indexOf(L[L.length - 1]) + 1; if (dead || !f || !w || !w.can || !no) return; f.leave(); setTimeout(function(){ if (!dead) w.page({ no: no }); }, 420); }, 1500); }
  function cheer(x){ if (V.G.me && V.G.do && !o.riding()) try { V.G.do("me", "cheer", RRG.serverNow()); o.act("cheer", ""); reciting = false; } catch(e){} if (x.big && L && L.burst) L.burst(); document.dispatchEvent(new CustomEvent("tp-win", { detail: { much: x.big ? 2 : 1, still: true } })); }

  o.near.add({ id: "door:recite", at: AT, r: 3.4, icon: ICONS.book, word: W.recite, can: free, get first(){ return !all; }, go: recite });      // whoever has the whole book has come to go in
  o.near.add({ id: "door:hall", at: AT, r: 3, icon: ICONS.door, word: W.knock, can: function(){ return !all && free(); }, go: function(){ B.door.knock(); play("knock"); o.near.say([W.some[0].replace("{n}", pages()), W.some[1].replace("{n}", pages())], { of: "hall", ms: 7000 }); } });
  o.near.add({ id: "hall-in", at: AT, r: 3, icon: ICONS.door, word: W.go, first: true, can: function(){ return all && free() && !(I && I.busy); }, go: function(){ rooms().then(function(){ B.door.swing(1); return I.enter(); }, stuck); } });
  /* what is behind the doors: fetched once somebody with all pages is near (hall-inside.js) */
  function rooms(){ if (I) return Promise.resolve(I); if (going) return going; going = files(["blessings.css", "blessings.js", "world-names.js", "hall-inside.js"]).then(function(){ if (dead) throw new Error("gone"); I = root.TPHallInside(Object.assign({}, o, { door: api })); return I; }); going.catch(function(){ going = null; }); return going; }
  /* open wings stand in the way like any wall, shut ones are the wall already */
  function wings(yes){ var L = V.map.land, y = V.map.height(AT[0], AT[1]); if (!L || !L.put) return; if (yes && !leaves.length) [1, -1].forEach(function(k){ WING.forEach(function(w){ var p = out(k * w[0], w[1]), e = { x: p[0], z: p[1], r: w[2], r_: w[2], y0: y, y1: y + 3.7, what: "door" }; leaves.push(e); L.put(e); }); }); leaves.forEach(function(e){ e.r = yes ? e.r_ : -1; }); }

  function lamps(){
    if (L || loading || !B.hall || !B.hall.root) return; loading = true;
    import("./hall-door3d.js" + o.ver).then(function(m){ if (dead) return; L = m.lights({ chapters: 22, pages: 13 }); B.hall.root.add(L.group); L.group.updateMatrixWorld(true); dirty = true; pop = false; }).catch(function(e){ console.warn("lamps", e); });
  }
  function step(dt){
    if (dead) return; var m = mine(), now = Date.now(); if (!m) return; all = m.full; if (I) I.step(dt); if (m.d > FAR){ if (wide){ wide = 0; was = false; wings(false); B.door.swing(0); } away = true; return; }
    lamps(); if (L){ if (dirty && root.TPWorld){ var s = TPWorld.chapters(), at = {}, k; for (k in s.at) at[k] = s.at[k] / TPWorld.core.VERSES[k - 1]; L.set({ done: s.d, at: at, pages: pages(), part: TPWorld.core.partFor(s.d.length) }, pop); dirty = pop = false; } L.tick(dt); L.glow(B.door.wide()); }
    if ((t_ += dt) < .15) return; t_ = 0;
    var L_ = Object.keys(said).map(function(id){ var p = V.G.people.get(id); return { at: said[id], d: p ? Math.hypot(p.x - MID[0], p.z - MID[1]) : 1e9 }; }), is = open(m, L_, now);
    if (m.d < READY && root.TPWorldVoice && !voiced){ voiced = true; TPWorldVoice.ready("hall"); } if (m.full && m.d < READY && !quiet_) { quiet_ = true; rooms().then(function(i){ return i.ready(); }).catch(function(e){ console.warn("hall", e); setTimeout(function(){ quiet_ = false; }, 20000); }); }
    if (m.full && m.d < NEAR && m.h < HIGH && now - told > AGAIN && !reciting){ told = now; o.act("door", ""); }
    if (is !== was){ was = is; B.door.swing(is ? 1 : 0); wide = is ? 1 : 0; wings(is); if (m.d < 30){ var soft = { soft: m.d > 8 }; if (is){ play("doorUp", soft); var v = m.d < 12 && free() && root.TPWorldVoice ? TPWorldVoice.say("hall", m.full && !hail && fresh() ? "all" : "open") : null; if (m.full) hail = now; if (v) greet(m, is, v.words); if (!v || !v.heard) setTimeout(function(){ if (!dead) play("chapelBell", soft); }, 350); } } if (is) aside(); }
    if (m.d > 11) away = true; else if (away && m.d < 5 && m.h < HIGH && free()){ away = false; if (now - spoke > 25000) greet(m, is); }
    /* somebody without all pages who walks into the open doorway: the light holds them softly, and says when they can */
    if (is && !m.full && m.h < 1 && free() && V.G.me.going){ var p = inn(V.G.me.x, V.G.me.z); if (p[1] < 1.05 && Math.abs(p[0]) < 1.1 && now - pressed > 9000){ pressed = now; play("good", { soft: true }); greet(m, true); } }
  }
  /* nobody has given them anything in there yet: then the doors open for the first time */
  function fresh(){ return !!root.TPWorld && TPWorld.got && !Object.keys(TPWorld.got()).length; }
  /* what is said at the door; the voice's own words come first (world-voice.js) */
  function greet(m, is, first){ spoke = Date.now(); var n = pages(), w = first && m.full ? ["", ""] : m.full ? W.open : is ? W.soon : W.some; o.near.say([0, 1].map(function(i){ return ((first ? first[i] + " " : "") + w[i].replace("{n}", n)).trim(); }), { of: "hall", ms: m.full ? 3200 : 7000 }); }
  /* the wings swing outwards: whoever stands right before them takes a step back, so that nobody stands in one */
  function aside(){ var m = V.G.me, p; if (!m || o.riding()) return; p = inn(m.x, m.z); if (Math.abs(p[0]) < 2 && p[1] > -.3 && p[1] < 1.35 && (m.y || 0) < V.map.height(AT[0], AT[1]) + 1){ p = out(p[0], 1.75); V.G.to(p[0], p[1], Math.atan2(MID[0] - p[0], MID[1] - p[1])); } }
  function again(){ dirty = true; } if (root.TPShells && TPShells.onChange) TPShells.onChange(again);
  V.also.push(step);
  var api = { told: function(id, what){ if (what === "door"){ said[id] = Date.now(); return true; } return false; }, recite: recite, get open(){ return was; }, get lamps(){ return L; }, spot: AT, inn: inn, out: out,
    /* for the room behind it: which way one looks who comes out, how high the doorstep is, may I go in, how far open are the wings; opens(): at once, for whoever comes out */
    q: M.q, get high(){ return V.map.height(AT[0], AT[1]); }, get mine(){ return all; }, get wide(){ return B.door.wide(); }, opens: function(){ was = true; wide = 1; wings(true); B.door.swing(1); told = 0; }, get room(){ return I; }, rooms: rooms,
    end: function(){ dead = true; if (I) I.end(); wings(false); var i = V.also.indexOf(step); if (i >= 0) V.also.splice(i, 1); if (f) f.leave(); ["door:recite", "door:hall", "hall-in"].forEach(function(k){ o.near.drop(k); }); if (L) L.end(); } }; return api;
};
})(typeof window !== "undefined" ? window : globalThis);
