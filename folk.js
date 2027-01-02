/* folk.js · the villagers of 13 Overworld: they stroll by day, are at home by night, and stop for whoever says hello
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "Random villagers as well to talk to who give tips and/or share their difficult but rewarding and hopeful journey memorising Revelation. Some
   villagers give general tips about 13 Pages and/or the 13 Pages Overworld"; "The 15 biomes should also have civilians walking around and the immersion tactics implemented there".
   Who lives where, their rounds and every word: folk-<place>.js. A further place needs that file and its name in PLACES, no code. Where they are at a moment: folk-core.js (the server's
   clock, the same for everybody, nothing over the wire). How they look and walk: folk3d.js.

     const F = TPFolk({ V, v, host, near, play, calm, riding, busy, name, tags })     square.js makes it once one stands in the village
        name()  what I am called        tags  where names and short words float        busy()  something else lies over the world        stage()  null, or where a win is celebrated: { x, z, q, d } from them to the eye
        sees()  what somebody is at just now, { swim, dive, boat, along, tele, view, race }: whatever they have done needs no tip any more
     F.tap(thing)     a villager was tapped: talks, or walks there      F.draw(w, h)  names and hellos, once a picture      F.told(what)  near.js: pressed or done      F.all  who there is      F.end()

   A villager never talks first: they wave and say one short hello to whoever comes close, once in a while. A talk stops them for me alone; afterwards they catch up with their own day a
   little quicker, or at once where nobody sees it. They go round people and vehicles, get up from a bench somebody wants, and nobody is ever stopped by one.
   One part of a story at each talk, one tip at each: what was heard is kept with the account ("worldFolkMet", one short text, folk-core.js read; a guest's on the device). */
(function(root){
"use strict";
var PLACES = { village: [[0, 0], 130], lake: [[-205, -88], 130], harvest: [[-180, 270], 170], circuit: [[165, 245], 170], beach: [[310, 55], 175] };      // the middle, and from how far their file is fetched
var KEY = "worldFolkMet", SEE = 60, LIGHT = 44, FINE = 13, NEAR = 2.3, HAIL = 5.2, W = {
  hello: ["Say hello", "인사하기"], more: ["Go on", "계속 듣기"], bye: ["See you!", "또 만나요!"], thanks: ["Thank you!", "고마워요!"], another: ["One more tip", "하나 더 듣기"], verse: ["Revelation {r}", "요한계시록 {r}"], friend: ["friend", "친구"] };
function ko(){ return RRG.langPref() === "ko"; }
function l(p, o){ return p[ko() ? 1 : 0].replace(/\{(\w+)\}/g, function(m, x){ return o && o[x] !== undefined ? o[x] : m; }); }
function turn(a, b){ var d = b - a; return d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI; }
function heard(){ return TPFolkCore.read(rrgPrefGet(KEY, "")); }
/* what of the site somebody has tried already, from what the account and the device know. A tip about it isn't given any more */
var KNOWS = {
  plan: function(s){ return s.goals && Object.keys(s.goals).length || guest("rrgGuestGoals"); }, reviews: function(s){ return s.review && Object.keys(s.review).length || guest("rrgGuestReview"); }, bestself: function(){ return !!(RRG.achievements || {}).best_self; },
  "page:origin": function(s){ return s.wordsRevealed > 0 || earned("origin"); }, "game:stamp": function(s){ return !!s.stamp || earned("stamp"); }, "game:fv": function(s){ return !!s.tracks || (s.history && Object.keys(s.history).length) || earned("showdown"); }, "game:impostor": function(){ return earned("impostor"); }, "game:where": function(){ return earned("where"); }
};
function guest(k){ try { var x = JSON.parse(localStorage.getItem(k) || "null"); return !!x && Object.keys(x).length > 0; } catch(e){ return false; } }
function earned(program){ return Object.keys(RRG.achievements || {}).some(function(id){ var d = RRG.achievementDef && RRG.achievementDef(id); return !!d && d.program === program; }); }
/* and what one has done out here: kept on the device, for it only spares somebody a tip */
var did_ = null; function dids(){ if (!did_) try { did_ = JSON.parse(localStorage.getItem("tp_folk_did") || "{}") || {}; } catch(e){ did_ = {}; } return did_; }
function did(what){ var D = dids(); if (D[what]) return; D[what] = 1; try { localStorage.setItem("tp_folk_did", JSON.stringify(D)); } catch(e){} }
function knows(what){ if (dids()[what]) return true; var f = KNOWS[what]; try { return !!(f && f(RRG.stats || {})); } catch(e){ return false; } }
/* a verse as the site has it, whole, in the version one reads in. A mark that opened or closes outside this verse stands alone here: it goes */
function verse(r){ var P = root.TPReview, v = ((((root.TPShells && TPShells.house && TPShells.house()) || {}).world) || {}).tr; if (P.VERSIONS.indexOf(v) < 0 || (v === "korean") !== ko()) v = ko() ? "korean" : P.defaultTr() === "korean" ? "niv2011" : P.defaultTr(); return P.loadText(v).then(function(t){ return marks(P.verseText(t, r)); }, function(){ return ""; }); }
function marks(t){ t = String(t || "").replace(/`([^'`]*)'/g, "‘$1’"); var a = (t.match(/“/g) || []).length, z = (t.match(/”/g) || []).length; if (a < z) t = t.replace(/”(?=[^”]*$)/, ""); if (a > z) t = t.replace(/^([^“]*)“/, "$1"); return t.trim(); }

root.TPFolk = function(o){
  var V = o.V, near = o.near, L = [], dead = false, D3 = null, asked = {}, talkTo = null, T = 0, look = 0, tmp = null, scr = null, made = 0, offs = [];
  function now(){ return RRG.serverNow(); }
  /* ── who lives here ── the file of a place comes when one is on the way there */
  function places(){
    var m = V.G.me; if (!m) return; Object.keys(PLACES).forEach(function(p){ if (asked[p] || Math.hypot(m.x - PLACES[p][0][0], m.z - PLACES[p][0][1]) > PLACES[p][1]) return; if (p !== "village" && !(V.map.land && V.map.free(PLACES[p][0][0], PLACES[p][0][1]) !== undefined && ready(p))) return; asked[p] = 1;
      var e = document.createElement("script"); e.src = "folk-" + p + ".js" + o.v; e.onload = function(){ if (!dead) (root.TPFolkPlaces[p] || []).forEach(function(w){ move(w, p); }); }; e.onerror = function(){ asked[p] = 0; }; document.head.appendChild(e); });
  }
  function ready(p){ if (p === "lake") return !!V.beyond; var B = V.beyond, K = B && B.lands && B.lands[p]; return !!K && !!(K.dressed || K.built || V.benches.some(function(b){ return Math.hypot(b.at[0] - PLACES[p][0][0], b.at[1] - PLACES[p][0][1]) < 160; })); }
  function benches(){ var L = V.benches.slice(), B = V.beyond && V.beyond.lands; /* a place of its own has its benches in its own file */ if (B) Object.keys(B).forEach(function(n){ var w = B[n] && B[n].w; if (w && w.benches && n !== "homeland") w.benches.forEach(function(b){ var s = Math.sin(b[2]), c = Math.cos(b[2]); if (!L.some(function(x){ return Math.hypot(x.at[0] - b[0], x.at[1] - b[1]) < 1; })) L.push({ id: n, q: b[2], at: [b[0] + s * .17, b[1] + c * .17], front: [b[0] + s * 1.6, b[1] + c * 1.6], h: 49 }); }); }); return L; }
  function bench(at){ var b = null, d = 2.8; benches().forEach(function(x){ var r = Math.hypot(x.at[0] - at[0], x.at[1] - at[1]); if (r < d){ d = r; b = x; } }); return b; }
  function free(p){ return V.map.free(p[0], p[1]) ? p : V.ground.near(p[0], p[1]) || p; }
  function move(w, place){
    var S = w.spots.map(function(s){ var b = s.sit && bench(s.sit); if (s.sit && !b) return { at: free(s.sit), see: null }; if (b) return { at: free(b.front), sit: b, see: null }; return { at: free(s.at), see: s.see }; });
    var f = { id: w.id, w: w, place: place, who: { id: w.id, pace: w.pace, home: free(w.home), into: w.into, spots: S }, days: {}, lag: 0, x: 0, z: 0, y: 0, q: 0, vx: 0, vz: 0, dx: 0, dz: 0, out: false, M: null, load: false, seen: 0, hail: -1e9, hush: 0, up: 0, tag: null, says: null, fresh: true };
    L.push(f); near.add({ id: "folk-" + w.id, at: function(){ return [f.x, f.z]; }, r: NEAR, icon: "chat", idle: true, word: W.hello, who: w.name, can: function(){ return f.out && !!f.M && talkTo !== f && !(o.riding && o.riding()); }, go: function(){ talk(f); } });
  }
  function way(a, b){ return V.map.way(a[0], a[1], b[0], b[1]); }
  /* today's rounds, and tomorrow's a little before it grows light: worked out one a picture, so that no picture waits for them */
  var LATER = { later: true };
  function dayOf(f, n){ if (f.days[n]) return f.days[n]; if (made > 0) return null; made++;
    /* a day is thirty ways through the village, a third of a second of looking on a slow laptop, and all of it stood in one picture (2 Jan 2027): a few ways a picture now, the rest in the next ones. What is found is kept,
       so the day comes out the same as in one go */
    var K = f.ways && f.ways.n === n ? f.ways : f.ways = { n: n, all: {} }, t0 = performance.now(), d = null;
    try { d = TPFolkCore.plan(f.who, n, function(a, b){ var k = a + ">" + b; if (k in K.all) return K.all[k]; if (performance.now() - t0 > 8) throw LATER; return K.all[k] = way(a, b); }); } catch(e){ if (e !== LATER) throw e; return null; }
    f.days[n] = d; f.ways = null; Object.keys(f.days).forEach(function(k){ if (+k < n - 1) delete f.days[k]; }); return d; }

  /* ── once a picture ── */
  function step(dt){
    if (dead || !V.G.me) return; T += dt; made = 0; look -= dt; if (look <= 0){ look = .5; places(); saw(); } var d = TPFolkCore.day(now()), me = V.G.me;
    for (var i = 0; i < L.length; i++) one(L[i], dt, d, me);
    if (rank <= 0){ rank = .7; L.slice().sort(function(a, b){ return near_(a, me) - near_(b, me); }).forEach(function(f, i){ f.many = i >= (V.light ? 3 : 6); }); } rank -= dt;      // where many are together, the nearest ones are enough for a slow device
  }
  var rank = 0, gone_ = false; function near_(f, me){ return (f.out ? 0 : 1e4) + Math.hypot(f.x - me.x, f.z - me.z) - (talkTo === f ? 99 : 0); }
  function one(f, dt, d, me){
    var P = dayOf(f, d.n); if (!P) return; if (f.n !== d.n){ f.n = d.n; f.lag = 0; } var held = talkTo === f, far = Math.hypot(f.x - me.x, f.z - me.z), a = TPFolkCore.at(P, d.s - f.lag);
    /* behind their own day after a talk or a step aside: a shorter stay, a quicker walk, and at once where nobody sees it */
    if (held) f.lag += dt; else if (f.lag > 0) f.lag = far > SEE + 10 ? 0 : Math.max(0, f.lag - dt * (a.spot ? 4 : .45));
    if (f.lag > 600) f.lag = 600; a = TPFolkCore.at(P, d.s - f.lag); if (held) a.out = true;
    var tx = a.x, tz = a.z, seat = a.spot && a.spot.sit, sit = false;
    if (seat && a.left > 1.2){ var room = taken(f, seat); if (!room){ var c = Math.cos(seat.q), s = Math.sin(seat.q); tx = seat.at[0] + c * .40; tz = seat.at[1] - s * .40; sit = Math.hypot(f.x - tx, f.z - tz) < .5 || f.sat; f.on = seat; } else { tx += Math.cos(seat.q) * 1.3; tz -= Math.sin(seat.q) * 1.3; } }
    if (held && !sit){ tx = f.x - f.dx; tz = f.z - f.dz; }      // whoever is being talked to stays where they stand: they went on to their bench in the middle of a talk, away from the picture of the two
    var was = f.out; f.out = a.out; if (f.sat !== sit){ f.sat = sit; if (f.M) f.M.sit(sit); }
    if (!was || Math.hypot(tx - f.x, tz - f.z) > 6 || far > SEE + 20){ f.x = tx; f.z = tz; f.dx = f.dz = 0; f.q = sit ? seat.q : a.q; f.tv = f.vx = f.vz = 0; }
    else {
      if (!sit) aside(f, me, dt); else { f.dx *= .9; f.dz *= .9; } var gx = tx + f.dx, gz = tz + f.dz, k = 1 - Math.exp(-dt * 9), nx = f.x + (gx - f.x) * k, nz = f.z + (gz - f.z) * k, lim = 3.4 * dt, l_ = Math.hypot(nx - f.x, nz - f.z); if (l_ > lim){ nx = f.x + (nx - f.x) * lim / l_; nz = f.z + (nz - f.z) * lim / l_; }
      if (!sit && !V.map.free(nx, nz) && V.map.free(f.x, f.z) && V.map.free(tx, tz)){ nx = f.x + (tx - f.x) * k; nz = f.z + (tz - f.z) * k; f.dx *= .8; f.dz *= .8; }
      var vx = (nx - f.x) / Math.max(dt, .004), vz = (nz - f.z) / Math.max(dt, .004), e = 1 - Math.exp(-dt * 10); f.vx += (vx - f.vx) * e; f.vz += (vz - f.vz) * e; f.x = nx; f.z = nz;
      var v = Math.hypot(f.vx, f.vz), q = sit ? seat.q : held ? Math.atan2(me.x - f.x, me.z - f.z) : v > .25 ? Math.atan2(f.vx, f.vz) : a.v ? a.q : a.q; /* off gently, there gently: who set off walked the other way from one picture to the next */ { var d_ = -turn(f.q, q), w_ = 7, s_ = ((f.tv || 0) + w_ * d_) * dt, e_ = Math.exp(-w_ * dt); f.tv = ((f.tv || 0) - w_ * s_) * e_; f.q += (d_ + s_) * e_ - d_; }
    }
    show(f, dt, me, far, a);
  }
  /* the ground under a bench: whoever sits has that under them, and is lifted by their own seat (folk3d.js). The village's map knows its benches as something to stand on, the land out there knows none:
     taken off there too, everybody sat on the grass in the middle of the bench (the beach, the circuit, Harvest Field, the lake; seen in the beach's clip, 2 Jan 2027). So the grass round it is asked */
  function under(b){ if (b.under === undefined){ var h = V.map.height, c = Math.cos(b.q), s = Math.sin(b.q), top = h(b.at[0], b.at[1]), L = [h(b.at[0] + c * 1.6, b.at[1] - s * 1.6), h(b.at[0] - c * 1.6, b.at[1] + s * 1.6), h(b.at[0] + s * 1.2, b.at[1] + c * 1.2), h(b.at[0] - s * 1.2, b.at[1] - c * 1.2)].sort(function(x, y){ return x - y; }); b.under = top - (L[1] + L[2]) / 2 > b.h / 200 ? top - b.h / 100 : top; } return b.under; }
  /* somebody sits on that bench or comes right up to it: it is theirs */
  function taken(f, b){ var hit = false; V.G.people.forEach(function(p){ if (p && !hit && Math.hypot(p.x - b.at[0], p.z - b.at[1]) < (p === V.G.me && talkTo === f ? -1 : f.sat && !(p.act && p.act.still) && V.G.doing(p.id) !== "sit" ? .55 : .95)) hit = true; }); if (hit) f.up = T; return hit || T - f.up < 6; }
  /* out of the way of people and of whatever drives there, before they arrive */
  function aside(f, me, dt){
    var ax = 0, az = 0; V.G.people.forEach(function(p){
      if (!p || talkTo === f && p === me) return; var ride = !!p.riding, px = p.x, pz = p.z, vx = p.vx || 0, vz = p.vz || 0, v = Math.hypot(vx, vz), R = ride ? 2.1 : .95; if (Math.hypot(px - f.x, pz - f.z) > R + v * 1.3 + 1) return;
      var u = v > .3 ? Math.min(1.1, Math.max(0, ((f.x - px) * vx + (f.z - pz) * vz) / (v * v))) : 0, cx = px + vx * u, cz = pz + vz * u, ex = f.x - cx, ez = f.z - cz, d = Math.hypot(ex, ez); if (d >= R) return;
      if (d < .12){ ex = v > .3 ? -vz : Math.cos(f.q); ez = v > .3 ? vx : -Math.sin(f.q); d = Math.hypot(ex, ez) || 1; ax += ex / d * R; az += ez / d * R; return; } ax += ex / d * (R - d); az += ez / d * (R - d); });
    /* somebody's win is being celebrated (win.js): the ground between them and the eye stays free, and nobody strolls through it */
    var st = o.stage && o.stage(); if (st){ var c = Math.cos(st.q), n = Math.sin(st.q), to = (f.x - st.x) * n + (f.z - st.z) * c, by = (f.x - st.x) * c - (f.z - st.z) * n, W_ = 1.5 + Math.max(0, to) * .30; if (to > -1.8 && to < st.d + 1.2 && Math.abs(by) < W_){ var g = (by < 0 ? -1 : 1) * (W_ - Math.abs(by)); ax += c * g; az -= n * g; } }
    var m = Math.hypot(ax, az); if (m > 2.2){ ax *= 2.2 / m; az *= 2.2 / m; }
    if (m > .01){ var X = f.x + ax, Z = f.z + az; if (!V.map.free(X, Z)){ var s = V.map.slide(f.x, f.z, ax, az); ax = s[0] - f.x; az = s[1] - f.z; } f.dx += ax * Math.min(1, dt * 9); f.dz += az * Math.min(1, dt * 9); var h = Math.hypot(f.dx, f.dz); var far_ = st ? 4.5 : 2.6; if (h > far_){ f.dx *= far_ / h; f.dz *= far_ / h; } }
    else { var e = Math.exp(-dt * 1.1); f.dx *= e; f.dz *= e; }
  }

  /* ── the body ── made when one comes near, one after the other, and let go again far away. At High the finest one is there from FINE metres on: from farther away the lighter one looks the same */
  var busy = false; function body(f, fine){
    if (busy || f.load || f.M && !fine) return; busy = f.load = true; (D3 || (D3 = import("./folk3d.js" + o.v))).then(function(D){ return dead ? null : D.folk({ body: f.w.body, wear: f.w.wear, coat: f.w.coat, size: f.w.size, seed: f.id, light: V.light || fine !== true, calm: o.calm, shadows: !V.light, now: now() / 1000, step: null }); }).then(function(M){
      busy = false; f.load = false; if (!M) return; if (dead) return M.dispose(); M.fine = !V.light && fine === true; M.root.visible = false; if (f.sat) M.sit(true); V.S.add(M.root); if (f.M){ f.next = M; f.ready = 0; } else f.M = M; V.shadow(M.root, { foot: [.62 * (f.w.size || 1), .62 * (f.w.size || 1)], high: M.high, tap: "folk:" + f.id }); }).catch(function(e){ busy = false; f.load = false; if (!f.M) f.bad = true; else f.coarse = true; console.warn("folk", f.id, e); });
  }
  function show(f, dt, me, far, a){
    var see = V.light ? LIGHT : SEE; if (!f.M){ if (f.out && far < see + 12 && !f.bad && !f.many) body(f, far < FINE); return; } var on = f.out && far < see && !f.many && !gone_ && whole(f); if (f.M.root.visible !== on) f.M.root.visible = on; if (!on){ f.off = (f.off || 0) + dt; if (far > 150 && f.off > 30 && talkTo !== f){ f.M.dispose(); if (f.next) f.next.dispose(); f.M = f.next = null; f.off = f.ok = 0; } return; } f.off = 0;
    f.y = V.map.height(f.x, f.z); if (f.on){ var b = f.on, up = under(b), d_ = Math.hypot(f.x - b.at[0], f.z - b.at[1]), y = V.map.height(b.front[0], b.front[1]), k_ = Math.max(0, Math.min(1, 1.5 - d_)); if (d_ < 1.5) f.y = Math.min(f.y, y + (up - y) * k_); else if (!f.sat) f.on = null; }
    V.ground.put(f.M.root, f.x, f.y, f.z, f.q); f.M.walk(f.x, f.z, f.q, f.vx, f.vz);
    /* they look at whoever is close, and say hello once: never twice in a few minutes, never while one is busy */
    if (far < 9 && !f.asked){ f.asked = true; if (root.TPWorldVoice) TPWorldVoice.ready(f.w.voice || f.id); }
    var close = far < 4.2 || talkTo === f; if (close){ tmp = tmp || f.M.root.position.clone(); V.ground.show(me.x, me.y + (me.tall || 1.3) * .8, me.z, tmp); f.M.look(tmp); } else f.M.look(null);
    if (far < HAIL && far > 1.2 && T - f.hail > 240 && !talkTo && !(o.busy && o.busy()) && !(o.riding && o.riding()) && Math.hypot(me.vx || 0, me.vz || 0) < 3 && Math.abs(turn(f.q, Math.atan2(me.x - f.x, me.z - f.z))) < 1.5 && !L.some(function(g){ return g !== f && T - g.hail < 12; })) if (!document.querySelector(".gd-sign.on")) hail(f);      // one greeting at a time: the guide's and the postie's come first
    f.acc = (f.acc || 0) + dt; if (far > 26 && f.acc < (V.light ? .1 : .05)) return; f.M.update(f.acc, now() / 1000); f.acc = 0; if (!V.light) trade(f, far, dt);
  }
  /* the finer body for the lighter one, or the other way round: once it is ready, in one step, in the same place and pose */
  function trade(f, far, dt){
    var M = f.next; if (M){ M.root.visible = true; V.ground.put(M.root, f.x, f.y, f.z, f.q); M.walk(f.x, f.z, f.q, f.vx, f.vz); M.sit(!!f.sat); M.update(dt, now() / 1000); var all = true; M.root.traverse(function(e){ if (e.isMesh && !e.layers.mask) all = false; }); f.ready = all ? f.ready + 1 : 0; if (f.ready > 3){ var old = f.M; f.M = M; f.next = null; if (talkTo === f) M.talk(true); M.goOn(old); old.dispose(); } return; }
    if (!f.coarse && !busy && far < FINE && !f.M.fine) body(f, true); else if (f.M.fine && far > FINE + 9 && !busy) { body(f, "far"); }
  }
  /* a body and its clothes are drawn by programs of their own, and the world leaves out whatever isn't put together yet (square-walk.js, gate): they come into the picture together, never the glasses alone */
  function whole(f){ if (f.ok > 2) return true; var all = true; f.M.root.traverse(function(e){ if (e.isMesh && !e.layers.mask) all = false; }); f.ok = all ? (f.ok || 0) + 1 : 0; return f.ok > 2; }
  function hail(f){ f.hail = T; f.M.hello(); f.says = { t: greet(f), till: T + 3.6 }; }
  function greet(f){ var H = f.w.hello, h = heard()[f.id], n = h ? h.n : 0; return l(H[n % H.length], { name: (o.name && o.name()) || l(W.friend) }); }

  /* ── the talk ── one bubble at a time beside them (float.js); whoever walks off has left it */
  var f_ = null; function talk(f){
    if (f_ || !f.M) return; talkTo = f; var fresh = T - f.hail > 25, H = heard(), h = H[f.id] || { n: 0, told: [] }; f.hail = T; f.says = null; f.M.talk(true); if (fresh) f.M.hello(); var w = root.TPWorldVoice && TPWorldVoice.say(f.w.voice || f.id);      // their recorded hello (world-voice.js): its words stand first in the bubble, and whoever hears it needs no greeting sound
    f_ = TPFloat({ V: V, host: o.host, at: function(){ return [f.x, f.z]; }, high: f.M.eyes * .82 + (f.sat ? .4 : 0), who: l(f.w.name), label: l(f.w.name), calm: o.calm, play: o.play, done: over }); if (!w || !w.heard) o.play("open");
    var hi = w ? l(w.words) + " " : fresh ? greet(f) + " " : ""; if (f.w.story) story(f, h, hi); else tips(f, h, hi);
  }
  function save(f, h){ var H = heard(); H[f.id] = h; rrgPrefSet(KEY, TPFolkCore.write(H)); }
  function part(L_, i, hi, end){      // the bubbles of one part, one after the other
    var b = L_[i], last = i === L_.length - 1, A = last ? [{ word: l(W.bye), main: true, go: function(){ if (f_) f_.leave(); } }] : [{ word: l(W.more), main: true, go: function(){ part(L_, i + 1, "", end); } }]; if (last && end) end(); if (!f_) return;
    if (b.verse) f_.say(b.verse, A, l(W.verse, { r: b.r })); else f_.say(hi + l(b), A);
  }
  function story(f, h, hi){
    var k = TPFolkCore.next(f.w.story, h.n), B; if (k < 0){ B = [f.w.after[(h.n - f.w.story.length) % f.w.after.length]]; return part(B, 0, hi, function(){ save(f, { n: h.n + 1, told: [] }); }); }
    B = f.w.story[k]; if (B.indexOf("verse") < 0) return part(B, 0, hi, function(){ save(f, { n: h.n + 1, told: [] }); });
    var mine = f_; verse(f.w.verse).then(function(t){ if (f_ !== mine || dead) return; part(B.map(function(b){ return b === "verse" ? { verse: t, r: f.w.verse } : b; }).filter(function(b){ return !("verse" in b) || b.verse; }), 0, hi, function(){ save(f, { n: h.n + 1, told: [] }); }); });
  }
  function tips(f, h, hi){
    var t = TPFolkCore.tip(f.w.tips, knows, h.told[h.told.length - 1], h.told), told = h.told; if (t){ told = told.filter(function(x){ return x !== t.id; }).concat(t.id); h = { n: h.n + 1, told: told }; save(f, h); } else if (!f.w.tips.some(function(x){ return !(x.done && knows(x.done)) && !(x.need && !knows(x.need)); })) { save(f, { n: h.n + 1, told: told }); return part([f.w.after[0]], 0, hi); } else t = f.w.tips.filter(function(x){ return x.id === told[told.length - 1]; })[0];
    var more = TPFolkCore.tip(f.w.tips, knows, t.id, told), first = more && told.indexOf(more.id) < 0; f_.say(hi + l(t.say), [{ word: l(W.thanks), main: true, go: function(){ if (f_) f_.leave(); } }].concat(first ? [{ word: l(W.another), go: function(){ tips(f, h, ""); } }] : []));
  }
  function over(){ var f = talkTo; f_ = null; talkTo = null; if (f && f.M){ f.M.talk(false); f.hail = T; } }

  /* ── names and hellos over their heads ── the same bubble as people's (square.css, .vl-tag) */
  /* where they speak, in the picture, and how much room their face needs there */
  function mouth(f, w, h){ var p = scr, up = f.M.eyes - .22, m; V.ground.show(f.x + Math.sin(f.q) * .3, f.y + up + (f.sat ? .3 : 0), f.z + Math.cos(f.q) * .3, p); m = h / (2 * Math.tan(V.cam.fov * Math.PI / 360) * Math.max(.5, p.distanceTo(V.cam.position))); p.project(V.cam); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h, .46 * m]; }
  function draw(w, h, words, line){      // line: where a line of words lies { l, t, r, b, top: at the top of the picture }; what somebody says stays below it, as among players (square.js), and a name rests there
    var put = (words || []).map(function(p){ return [p.x, p.y, p.w, p.h]; }), lid = line && line.top ? Math.max(66, line.b + 2) : 66; if (line) put.push([(line.l + line.r) / 2, line.b, (line.r - line.l) / 2, line.b - line.t]); /* whoever speaks first, then the nearest: a name that would lie on one of those rests until there is room */ L.slice().sort(function(a, b){ return (b.says ? 1 : 0) - (a.says ? 1 : 0) || (a.dist || 0) - (b.dist || 0); }).forEach(function(f){
      var me = V.G.me, d = f.dist = me ? Math.hypot(f.x - me.x, f.z - me.z) : 99, on = f.out && !!f.M && f.M.root.visible && talkTo !== f && !(o.busy && o.busy()) && (d < 8 || f.says); if (f.says && f.says.till < T) f.says = null; if (!on){ if (f.tag && !f.tag.hidden) f.tag.hidden = true; return; }
      if (!f.tag){ f.tag = document.createElement("div"); f.tag.className = "vl-tag folk"; f.tag.innerHTML = '<div class="vl-says" hidden></div><div class="vl-name"></div>'; o.tags.appendChild(f.tag); }
      var b = f.tag.firstChild, n = f.tag.lastChild, nm = l(f.w.name), s = f.says ? f.says.t : ""; if (n.textContent !== nm) n.textContent = nm; if (f.said !== s){ f.said = s; b.textContent = s; b._tail = null; f.tag.classList.toggle("speaks", !!s); } if (b.hidden !== !s) b.hidden = !s;
      scr = scr || f.M.root.position.clone(); V.ground.show(f.x, f.y + f.M.high + (f.sat ? .36 : .06), f.z, scr); scr.project(V.cam); var x = (scr.x + 1) / 2 * w, y = (1 - scr.y) / 2 * h, see = scr.z < 1 && x > -20 && x < w + 20 && y > 20 && y < h; if (f.tag.hidden !== !see) f.tag.hidden = !see; if (!see) return; if (s) y = TPTail.over(y, mouth(f, w, h));
      var key = nm + s + w; if (f.key !== key){ f.key = key; f.wide = f.tag.offsetWidth; f.tall = f.tag.offsetHeight; } var half = f.wide / 2 + 6, X = Math.max(half, Math.min(w - half, x)); y = Math.max((s ? lid : 66) + f.tall, y); var lies = function(){ return put.filter(function(p){ return Math.abs(p[0] - X) < p[2] + half - 8 && y > p[1] - p[3] && y - f.tall < p[1]; })[0]; }; if (s) for (var up = 0, on_; up < 4 && (on_ = lies()); up++) y = Math.max(lid + f.tall, on_[1] - on_[3] - 4);      /* words go above words, never behind them, as among players (square.js) */
      var hid = !!lies(); if (f.hid !== hid){ f.hid = hid; f.tag.classList.toggle("under", hid); } if (!hid){ put.push([X, y, half - 6, f.tall]); if (words) words.push({ x: X, y: y, w: half - 6, h: f.tall }); } var t = "translate(" + X.toFixed(1) + "px," + y.toFixed(1) + "px) translate(-50%,-100%)"; if (f.at !== t) f.tag.style.transform = f.at = t; if (s) TPTail.head(b, [X, y], [mouth(f, w, h)], w);      // the tail every bubble has (say-tail.js), to their mouth
    });
  }
  function find(id){ return L.filter(function(f){ return f.id === id; })[0]; }
  function tap(thing){ var m = /^folk:(.+)$/.exec(thing || ""), f = m && find(m[1]); if (!f) return false; if (near.has("folk-" + f.id)) talk(f); else if (f.out){ var a = Math.atan2(V.G.me.x - f.x, V.G.me.z - f.z); V.walk(f.x + Math.sin(a) * 1.5, f.z + Math.cos(a) * 1.5, a + Math.PI); } return true; }
  rrgWatchPref(KEY, function(v){ var mine = rrgPrefGet(KEY, ""); if (!rrgPrefAdopt(KEY, v)) return; if (v && mine){ var J = TPFolkCore.write(TPFolkCore.join(TPFolkCore.read(v), TPFolkCore.read(mine))); if (J !== v) rrgPrefSet(KEY, J); } });
  /* what the blue button did, or a hint that is done with */
  var GO = { bell: "find:ring", spring: "find:spring", two: "find:mill", dive: "find:dive", under: "find:dive" }, HINT = { again: "did:again", climb: "did:climb", feel: "find:feel", harvest: "land:harvest" };
  function told(what){ var g = /^go:(.+)$/.exec(what), id = g && g[1]; if (g){ if (GO[id]) did(GO[id]); else if (/^skip:/.test(id)) did("find:skip"); else if (/^boat/.test(id)) did("find:boat"); } else if (HINT[what]) did(HINT[what]); }
  function saw(){ var S = o.sees ? o.sees() : {}, m = V.G.me; for (var k in S) if (S[k]) did("find:" + k); if (m && m.mv && m.mv.s && m.mv.s.mode === "chute") did("did:slide"); }
  function onDid(e){ var w = e.detail && e.detail.what; if (w) did("find:" + (w === "tree" ? "water" : w)); } document.addEventListener("tp-did", onDid); V.also.push(step); places();
  return { get all(){ return L; }, tap: tap, draw: draw, told: told, did: did, knows: knows, talk: function(id){ var f = find(id); if (f) talk(f); }, /* every bench and the ground under it (tests/folk.mjs) */ seats: function(){ return benches().map(function(b){ return { at: b.at, front: b.front, id: b.id || "", h: b.h, under: under(b) }; }); }, get talking(){ return talkTo ? talkTo.id : ""; }, way: way,
    hide: function(yes){ gone_ = !!yes; },      // for a picture without them (tests/village-light.mjs)
    end: function(){ if (dead) return; dead = true; document.removeEventListener("tp-did", onDid); if (f_) f_.end(); var i = V.also.indexOf(step); if (i >= 0) V.also.splice(i, 1); L.forEach(function(f){ near.drop("folk-" + f.id); if (f.tag) f.tag.remove(); if (f.M) f.M.dispose(); }); L = []; } };
};
root.TPFolk.marks = marks;
})(window);
