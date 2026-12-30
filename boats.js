/* boats.js — v2.720.0 · the rental boats, for whoever is in the world: getting in, steering, riding along, fishing from them, getting out again
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "rental boats that just need to be returned, so to speak, or just like left alone and then it'll spawn back to its place"; "going around the sea and then
   fishing together"; "give an incentive for the driver"; "he can drive to spots with more fish". Free, one steers, everybody can fish, one gets out whenever one likes.
     const O = TPBoats({ V, B, ground, berths, first, clock, lang, calm, level, fishing, near, say, line, things, person, sound, host })
        V        the world's own view (stick, walk, look, G, also)       B   boats() of boat3d.js       ground   { kind, free, height, under(x, z, high)? }: may a boat pass under a bridge there
        berths   [[kind, x, z, q], …] of this place, first: the number its boats begin with             level(x, z)  the water's height
        fishing  fishing.js's own object        near   { add({ id, at, r, word, icon, go, first }), drop(id) }: the world's one blue button        say(words)  the world's one line of words
        line(l)  my own line while I steer, null when I don't any more        things   where the boats are kept for everybody (TPBoats.shared, or null: alone)
        person(seat)  the person who has that seat in the world, or null       sound(name)
     O.step(dt)  once a picture, before the people move        O.heard(who, line)  what somebody near says        O.id, O.seat  the boat I am in ("" none)   O.steers   O.driver()  who steers it
     O.state()    every boat, for a map: [{ id, kind, x, z, q, state: "free" at its berth | "taken" | "left", back: milliseconds until it goes home at the latest (left alone; 0 else), room: free seats }]
     O.spots(t)   where fish gather now (only shown to whoever steers)      O.end()
   Numbers, seats and lines: boat-core.js. Looks: boat3d.js. The rules for world/t: friends-together/RULES.md. */
(function(root){
"use strict";
var W = {
  get: ["Get in", "배에 타기"], out: ["Get out", "배에서 내리기"], take: ["Take the wheel", "키 잡기"], full: ["This boat is full. Another one is on its way.", "이 배는 꽉 찼어요. 다른 배가 곧 와요."],
  steer: ["You’re steering. The small circle shows where the fish are.", "배를 몰고 있어요. 작은 원에 물고기가 모인 곳이 보여요."], mast: ["The mast is too tall for the bridge. The boat for six fits under it.", "돛대가 높아서 다리 밑으로는 못 지나가요. 여섯 명이 타는 배는 지나갈 수 있어요."], along: ["You’re along for the ride. Fish whenever you like.", "함께 타고 가요. 언제든 낚시할 수 있어요."],
  offer: ["Whoever likes may take the wheel.", "누구든 키를 잡을 수 있어요."], gone: ["Nobody is steering. Take the wheel if you like.", "지금 배를 모는 사람이 없어요. 키를 잡아 보세요."], back: ["Back to the jetty in {t}", "{t} 뒤 선착장으로 돌아가요"], sonar: ["Where fish gather near the boat", "배 근처에 물고기가 모인 곳"]
};
var ICON = { boat: "<path d='M4 14h16l-2.4 5H6.6z'/><path d='M12 14V4l6 7h-6'/>", wheel: "<circle cx='12' cy='12' r='5.6'/><circle cx='12' cy='12' r='1.6'/><path d='M12 2.8v7.6M12 13.6v7.6M2.8 12h7.6M13.6 12h7.6'/>", out: "<path d='M4 15h9l-1.6 4H5.6z'/><path d='M13 9.5c2-3 5-3 7 0'/><path d='M20.4 5.8v4h-4'/>" };
var MAST = 6.25; // how high a sailing boat stands over the water
function clamp(x, a, b){ return x < a ? a : x > b ? b : x; }
root.TPBoats = function(o){
  var T = root.TPBoat, R = root.TPRide, V = o.V, B = o.B, G = V.G, sea = {}, L, all = {}, X = {}, heard = {}, id = "", seat = -1, sim = null, mine = null, sentAt = 0, last = 0, stick = { a: 0, b: 0 }, dead = false, at = 0, word = "", offered = false, wasStick = V.stick, wasWalk = V.walk, sonar = null, other = 0, hop = 0, away = {}, asked = 0, turned = 0;
  L = o.list || T.berths(o.berths, o.first || 0); L.forEach(function(b){ b.ids.forEach(function(i){ all[i] = b; }); });
  ["sail", "six"].forEach(function(k){ var low = k === "six"; sea[k] = T.sea({ kind: function(x, z){ var w = o.ground.kind(x, z); return w !== "water" && o.ground.under && o.ground.under(x, z, low ? 2.9 : MAST) ? "water" /* what lies over it is a bridge */ : w; }, free: o.ground.free, deep: function(x, z){ return o.ground.kind(x, z) === "water" && !o.ground.free(x, z) && !hull(x, z) || !hull(x, z) && !!(o.ground.under && o.ground.under(x, z, low ? 2.9 : MAST)); }, edge: o.ground.edge, known: o.ground.known }, o.level); });
  /* the other boats round mine are as solid as the shore. One that already lies across mine (its line came late) lets go again: the two drift apart */
  var round = []; function hull(x, z){ for (var i = 0; i < round.length; i++) if (T.gap(round[i], x, z) < .10) return true; return false; }
  function beside(dt){ round = []; B.all.forEach(function(b, i){ if (i === id || b.leaving || Math.hypot(b.x - sim.x, b.z - sim.z) > 14) return; var g = R.gap(sim, { kind: b.kind, x: b.x, z: b.z, q: b.q }); if (g.gap > .02) round.push(b); else { var k = Math.min(.05 - g.gap, dt * 1.4), x = sim.x + g.x * k, z = sim.z + g.z * k; if (T.water(o.ground, x, z)){ sim.x = x; sim.z = z; } sim.v *= Math.exp(-dt * 3); } }); }
  function l(p){ return p[o.lang() === "ko" ? 1 : 0]; }
  function me(){ return G.me; }
  function now(){ return o.clock(); }
  function ID(){ return o.things && o.things.me() || "me"; }
  function who(s){ return s === ID() ? me() : o.person ? o.person(s) : null; }

  /* ── where each boat is just now ── the one I steer: here; one that somebody near steers: their line; else where it was left, else its berth */
  function put(i){ var x = X[i], w = x && heard[i]; if (id === i && sim) return { x: sim.x, z: sim.z, q: sim.q, v: sim.v, w: sim.w }; if (w && x.s && w.by === x.s && now() - w.m.t < 90000){ var p = w.seen.at(now() - 160); if (R.still(p) || Math.abs(p.v) < .02) p.v = 0; return p; } var r = x && T.read.rest(x.v); if (r && !(empty(x) && T.left(r, now()) <= 0)) return parting(i, r) || { x: r.x, z: r.z, q: r.q, v: 0, w: 0 }; var b = all[i]; return { x: b.x, z: b.z, q: b.q, v: 0, w: 0 }; }
  function crew(x){ var c = {}; if (x && x.c) for (var k in x.c) if (x.c[k]) c[k] = x.c[k]; return c; }
  function empty(x){ for (var k in crew(x)) return false; return !(x && x.s); }
  function out(i){ var x = X[i]; if (!x) return i === id; if (i === id || !empty(x)) return true; var r = T.read.rest(x.v); return !!r && T.left(r, now()) > 0; }
  /* ── left alone ── how long it still waits (null: it isn't), everybody by the same moment, which stands in the boat's own line; in its last seconds it turns to open water and sails off */
  function alone(i){ var x = X[i], r = i !== id && x && empty(x) && T.read.rest(x.v); if (!r || T.moored(r, all[i])) return null; var k = T.left(r, now()); return k > 0 ? { r: r, left: k } : null; }
  var course = {}; function parting(i, r){ var k = empty(X[i]) && !T.moored(r, all[i]) ? T.left(r, now()) : 1e9; if (k > T.OFF) return null; var c = course[i]; if (!c || c.t !== r.t) c = course[i] = { t: r.t, at: T.off(T.kindOf(i), r, Object.assign({}, sea[T.kindOf(i)], { deep: function(x, z){ return sea[T.kindOf(i)].deep(x, z) && L.every(function(b){ var g = Math.hypot(b.x - x, b.z - z); return g > 4 || g > Math.hypot(b.x - r.x, b.z - r.z); }); } })) }; /* round the boats that lie at the jetty */ return c.at((T.OFF - Math.max(0, k)) / 1000); }
  /* somebody stands on it, or swims or stands beside it, as it is about to set out: a minute more. Their own page says so, once */
  var held = {}; function hold(i, r){ if (now() - (held[i] || 0) < 5000) return; held[i] = now(); var v = T.stay(r, now()); function mine_(){ if (X[i] && empty(X[i])) X[i].v = v; } if (o.things) o.things.hold(i, v).then(function(ok){ if (!ok) mine_(); /* without a seat in the world it waits at least here */ }); else mine_(); }
  function lonely(){ var p = me(), best = null, d = 7; B.all.forEach(function(b, i){ var a = alone(i); if (!a){ B.back(i, -1); B.fade(i, 1); return; } var g = T.gap(b, p.x, p.z), far = Math.hypot(b.x - p.x, b.z - p.z); if (a.left < T.OFF + T.HOLD && g < 3.6 /* wherever "Get in" can be there */ && Math.abs((p.y || 0) - o.level(b.x, b.z)) < 6) hold(i, a.r); if (!id && g < d){ d = g; best = { b: b, a: a }; }
      B.back(i, far < T.SIGHT ? a.left / T.LONG : -1, a.left > T.LONG - T.ALONE ? 0 : a.left > 60000 ? 1 : 2); B.fade(i, a.left < 1400 ? 0 : 1); }); clock(best); }
  /* the same in words, over the boat one walks up to */
  /* the other words in the picture: "Talk to me!", names, houses. Asked for only while the time shows, five times a second */
  var seen_ = [], seenAt = 0; function others(){ var t = performance.now(); if (t - seenAt < 200) return seen_; seenAt = t; var h = o.host.getBoundingClientRect(); return seen_ = Array.from(o.host.querySelectorAll(".gd-sign.on, .sq-sign.on, .vl-tag:not([hidden])")).map(function(e){ var r = e.getBoundingClientRect(), tail = e.classList.contains("gd-sign") ? 9 : 0; return [r.left - h.left, r.top - h.top - (tail ? 5 : 0), r.right - h.left, r.bottom - h.top + tail]; }).filter(function(r){ return r[2] > r[0] && r[3] > r[1]; }); }
  var sign = null, sx = 0; function clock(e){ var on = e && !(o.fishing && o.fishing.on) && !(o.busy && o.busy()) && V.cam; if (!on){ if (sign && sign._on) sign.classList.remove("on"), sign._on = false; return; } if (!sign){ sign = document.createElement("div"); sign.className = "bo-back"; o.host.appendChild(sign); }
    B.back(e.b.id, -1); /* its ring stands in the words now */ sign.style.setProperty("--k", (e.a.left / T.LONG).toFixed(3)); var s = Math.max(0, Math.ceil(e.a.left / 1000)), t = l(W.back).replace("{t}", Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2)); if (sign.textContent !== t){ var n = t.length; sign.textContent = t; if (sign._n !== n){ sign._n = n; sx = 0; } } sign.classList.toggle("soon", s <= 60);
    var W_ = o.host.clientWidth, H_ = o.host.clientHeight, v = sign._v = B.over(e.b.id, V.cam, sign._v); if (!sx) sx = sign.offsetWidth; var seen = v.z < 1 && Math.abs(v.x) < 1.15 && v.y > -1 && v.y < 1.6; if (seen){ var x = clamp((v.x + 1) / 2 * W_, sx / 2 + 12, W_ - sx / 2 - 12), lo = H_ < 460 ? 84 : 128, y = clamp((1 - v.y) / 2 * H_, lo, H_ * .62) - 40, fresh = !sign._on, m = sign._m = sign._m || { x: 0, y: 0 }, at = T.aside({ x: x - sx / 2, y: y, w: sx, h: sign._h || (sign._h = sign.offsetHeight) }, others(), [12, lo - 40, W_ - 12, Math.max(H_ * .62, lo + 40)], sign._to), to = sign._to = { x: at.x - x + sx / 2, y: at.y - y }, k = fresh ? 1 : .22; m.x += (to.x - m.x) * k; m.y += (to.y - m.y) * k; sign.style.transform = "translate(" + Math.round(x - sx / 2 + m.x) + "px," + Math.round(y + m.y) + "px)"; } if (seen !== sign._on){ sign._on = seen; sign.classList.toggle("on", seen); } }
  function state(){ var t = now(), A = []; L.forEach(function(b){ var here = T.lies(b, out); b.ids.forEach(function(i){ var a = alone(i), o_ = out(i), c = crew(X[i]), n = Object.keys(c).length, w; if (!o_ && i !== here) return; w = put(i); var free = !o_ || !a && empty(X[i]) && i !== id; A.push({ id: i, kind: T.kindOf(i), x: w.x, z: w.z, q: w.q, state: free ? "free" : a ? "left" : "taken", back: a ? Math.round(a.left) : 0, room: Math.max(0, T.KINDS[T.kindOf(i)].room - (i === id && !n ? 1 : n)) }); }); }); return A; }
  function told(v){ X = v || {}; if (id && X[id] && !dead){ var x = X[id], c = crew(x); if (c[seat] && c[seat] !== ID() && now() - at > 1500) moveOn(c); if (seat === 0 && x.s && x.s !== ID() && now() - at > 1500){ seat = 0; moveOn(c); } if (!x.s && seat > 0 && !asked){ asked = now(); say(W.gone); } if (x.s) asked = 0; } }
  /* somebody else had this seat a moment before: the next free one, or back on land */
  function moveOn(c){ var b = B.of(id), s = b ? T.seatFor(b, c, me().x, me().z) : -1; if (s < 0) return leave(); sit(id, s); }
  function say(p){ if (o.say) o.say(l(p)); }
  function snd(n, x){ if (o.sound) o.sound(n, x); }

  /* ── in and out ── */
  function board(i){ var b = B.of(i); if (!b || dead) return false; var c = crew(X[i]); if (X[i] && X[i].s) c[0] = c[0] || X[i].s; var s = T.seatFor(b, c, me().x, me().z); if (s < 0){ say(W.full); return false; } if (o.fishing && o.fishing.on) o.fishing.stop(); wasStick.call(V, 0, 0); sit(i, s, true); snd("boatOn"); say(s ? W.along : W.steer); return true; }
  /* ── fishing over the side ── from where one stands, to one's own side; "Other side": over to a free seat there, else across from where one is */
  function sideOf(s){ var K = B.of(id).K, a = K.stand[s]; return Math.abs(a[0]) < .1 && Math.abs(a[2]) < .1 ? 1 : Math.sin(a[2]) > 0 ? 1 : -1; }      // 1: to the left of whoever looks ahead
  function spot(){ var p = me(), b = id && B.of(id); if (!b) return { x: p.x, z: p.z, q: p.q }; var K = b.K.stand[seat], w = B.seat(b, seat, true), h = (other || sideOf(seat)) * (Math.abs(K[2]) < .1 ? 1.05 : Math.PI / 2); return { x: w.x, z: w.z, q: b.q + h }; }
  function over(){ var b = id && B.of(id); if (!b) return false; var c = crew(X[id]), want = -(other || sideOf(seat)), to = -1; if (seat > 0) b.K.seats.forEach(function(_, i){ if (i > 0 && !c[i] && i !== seat && Math.abs(b.K.stand[i][2]) > .1 && sideOf(i) === want && (to < 0 || Math.abs(b.K.stand[i][1] - b.K.stand[seat][1]) < Math.abs(b.K.stand[to][1] - b.K.stand[seat][1]))) to = i; }); if (to > 0){ var was = seat, i = id; if (o.things) o.things.free(i, was); other = 0; sit(i, to); } else { other = want; B.across(me(), other !== sideOf(seat) && taken(c, other)); } return true; }
  function taken(c, side){ var b = B.of(id); return b.K.stand.some(function(a, i){ return i !== seat && c[i] && sideOf(i) === side && Math.abs(a[1] - b.K.stand[seat][1]) < 1; }); }
  /* on which side of the boat a place in the water lies */
  function sideAt(x, z){ var b = B.of(id); return (x - b.x) * Math.cos(b.q) - (z - b.z) * Math.sin(b.q) > 0 ? 1 : -1; }
  var noes = 0;
  function sit(i, s, fresh){ var b = B.of(i); if (id && seat === 0 && s !== 0) drop(); var was = id; id = i; seat = s; at = now(); other = 0; if (s === 0) steer(b); B.sit(me(), i, s); if (fresh && V.look){ var K = V.look, d = b.q + Math.PI - K.yaw; K.to.yaw = K.yaw + d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI; K.held = 0; } if (o.things) o.things.sit(i, s, s === 0, T.write.rest(b, now())).then(function(ok){ if (ok) noes = 0; else if (id === i && seat === s && !dead){ /* refused in every seat: not a seat that somebody else had, so back on land instead of asking on and on */ if (++noes >= b.K.seats.length){ noes = 0; leave(); return; } X[i] = X[i] || {}; var c = crew(X[i]); c[s] = c[s] || "?"; moveOn(c); } }); else { X[i] = X[i] || { c: {} }; if (was && was !== i) delete X[was]; X[i].c = {}; X[i].c[s] = "me"; if (s === 0) X[i].s = "me"; } }
  function steer(b){ sim = T.start(b.kind, b.x, b.z, b.q); sim.v = b.v || 0; mine = null; sentAt = 0; stick = { a: 0, b: 0 }; offered = false; }
  function drop(){ if (!sim) return; if (o.line) o.line(null); sim = null; mine = null; offered = false; }
  /* land beside the boat, or null: the nearest place to stand within one good step of its side */
  function land(b, far){ var best = null, d = far || 2.6; for (var r = 0; r < b.K.long + 3.4; r += .4) for (var i = 0, n = Math.max(1, Math.ceil(r * 9)); i < n; i++){ var a = i / n * Math.PI * 2, x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r; if (!o.ground.free(x, z) || o.ground.under && o.ground.under(x, z, 2.9)) continue; var g = T.gap(b, x, z), h = o.ground.height(x, z) - o.level(b.x, b.z); if (g < d && g > .25 && h < 1.6 && h > -.6){ var p = me(), k = g + Math.hypot(p.x - x, p.z - z) * .15; if (!best || k < best.k) best = { x: x, z: z, k: k, g: g }; } } return best; }
  function leave(){ if (!id) return false; var b = B.of(id), i = id, s = seat, e = b && (land(b) || land(b, 5)); if (!e && o.swim) e = o.swim(b, seat); if (!e) e = nearest(b); if (o.fishing && o.fishing.on) o.fishing.stop(); if (o.things) o.things.off(i, s, T.write.rest(b, now()), !(X[i] && X[i].s) && Object.keys(crew(X[i])).length < 2); else { X[i] = { v: T.write.rest(b, now()), t: now() }; } drop(); id = ""; seat = -1; away[i] = now(); word = ""; B.off(me(), [e.x, e.z]); snd("boatOff"); if (sonar) sonar.hidden = true; return true; }
  function nearest(b){ for (var r = 3; r < 120; r += .7) for (var i = 0, n = Math.ceil(r * 3); i < n; i++){ var a = i / n * Math.PI * 2, x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r; if (o.ground.free(x, z)) return { x: x, z: z }; } return { x: b.x, z: b.z }; }
  function take(){ if (!id || seat === 0) return; if (o.fishing && o.fishing.on) o.fishing.stop(); var was = seat, i = id; if (o.things) o.things.free(i, was); sit(i, 0); snd("boatOn"); say(W.steer); }

  var shore_ = null;
  /* ── the one blue button ── getting in where a boat lies; aboard: out where there is land, the wheel where nobody has it, else fishing */
  function button(){
    var p = me(), w = null; if (!p || !o.near) return;
    if (!id){ var best = null, d = 2.7, cast = o.fishing && o.fishing.near; B.all.forEach(function(b, i){ if (b.leaving || !b.whole) return; var g = T.gap(b, p.x, p.z), to = Math.atan2(b.x - p.x, b.z - p.z) - p.q; if (g < d && !(away[i] && now() - away[i] < 900)){ d = g; best = i; } }); if (best) w = { id: "boat", word: W.get, icon: ICON.boat, idle: true, at: function(){ var b = B.of(best); return b ? [b.x, b.z] : null; }, far: function(){ var b = B.of(best), q = me(); return b ? T.gap(b, q.x, q.z) : 99; }, r: 3, go: function(){ board(best); }, key: "in" + best }; }
    else { var b = B.of(id), x = X[id], slow = Math.abs(b.v) < 1.1, free = seat > 0 && (!x || !x.s || offeredBy(x.s)); if (o.fishing && o.fishing.on) w = null; else if (slow && (shore_ = land(b))) w = { id: "boat", word: W.out, icon: ICON.out, in: true, at: function(){ return shore_ ? [shore_.x, shore_.z] : null; }, go: leave, key: "out" }; else if (free) w = { id: "boat", word: W.take, icon: ICON.wheel, in: true, go: take, key: "take" }; }
    var k = w ? w.key : ""; if (k !== word){ word = k; if (w) o.near.add(w); else o.near.drop("boat"); }
  }
  function offeredBy(s){ var h = heard[id]; return !!(h && h.by === s && h.offered); }

  /* ── once a picture ── */
  function step(dt){
    if (dead || !me()) return; var t = now();
    /* one of each berth's boats lies there; those under way or left somewhere are shown as well */
    var show = {}; L.forEach(function(b){ var i = T.lies(b, out); if (i && (B.of(i) || clear(b, i))) show[i] = 1; b.ids.forEach(function(j){ if (out(j)) show[j] = 1; }); });
    for (var i in show){ var w = put(i), far = Math.hypot(w.x - me().x, w.z - me().z), b = B.of(i); if (far > (V.light ? 70 : 170) && i !== id){ if (b) B.gone(i, true); continue; } if (!b || b.leaving) b = B.lay(i, T.kindOf(i), w.x, w.z, w.q); if (i !== id || !sim){ if (b.known && Math.hypot(b.x - w.x, b.z - w.z) < 4){ var k = 1 - Math.exp(-dt * 9); w = { x: b.x + (w.x - b.x) * k, z: b.z + (w.z - b.z) * k, q: b.q + (function(d){ return d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI; })(w.q - b.q) * k, v: w.v, w: w.w }; } B.move(i, w, dt); } }
    B.all.forEach(function(b, i){ if (!show[i]) B.gone(i); });
    if (sim && id){ var fish = !!(o.fishing && o.fishing.on), I = fish ? { go: 0, turn: 0, brake: true } : { go: stick.b, turn: stick.a, brake: false }; beside(dt); T.step(sim, I, sea[sim.kind], dt, null); B.move(id, sim, dt); bumps(sim); if (fish !== offered){ offered = fish; mine = null; } if (!mine && t - sentAt > 200 || mine && R.due(mine, t, Object.assign({}, sim, { kind: sim.kind }), last)){ var line = T.write.steer(id, sim, t, offered); if (o.line) o.line(line); mine = R.seen(T.read(line).m); last = sentAt = t; } if (o.things) o.things.rest(id, sim, t); }
    seats(); lonely(); hop -= dt; if (hop < 0){ hop = .25; button(); tidy(t); } if (id && seat === 0) radar(t); else if (sonar) sonar.hidden = true;
  }
  /* the next boat comes to a berth only once the last one has gone a good way from it */
  function clear(b, i){ var me_ = { kind: T.kindOf(i), x: b.x, z: b.z, q: b.q }; for (var j in all) if (j !== i && out(j)){ var w = put(j); if (Math.hypot(w.x - b.x, w.z - b.z) < 16 && R.gap(me_, { kind: T.kindOf(j), x: w.x, z: w.z, q: w.q }).gap < 3) return false; } return true; }
  var bumped = 0, mastAt = 0; function bumps(s){ (s.said || []).forEach(function(e){ if (e.what === "wall" && now() - bumped > 700){ bumped = now(); snd("boatBump"); if (s.kind === "sail" && o.ground.under && now() - mastAt > 20000) for (var r = 2; r < 7; r++) if (o.ground.under(s.x + Math.sin(s.q) * r, s.z + Math.cos(s.q) * r, 3) && !o.ground.under(s.x + Math.sin(s.q) * r, s.z + Math.cos(s.q) * r, MAST)){ mastAt = now(); say(W.mast); break; } } }); }
  /* everybody who is in a boat, as the shared list has it */
  function seats(){ var on = {}; for (var i in X) if (i !== id || true){ var c = crew(X[i]), b = B.of(i); if (!b) continue; for (var k in c){ var p = c[k] === ID() ? null : who(c[k]); if (!p || p === me()) continue; on[p.id] = 1; var a = B.on.get(p.id); if (!a || a.b !== b || a.seat !== +k) B.sit(p, i, +k, !a && Math.hypot(p.x - b.x, p.z - b.z) > 9); } } if (o.also) o.also(on); aids(on); B.on.forEach(function(a, pid){ if (on[pid] || me() && pid === me().id) return; var p = G.people.get(pid); if (p){ var e = land(a.b) || nearest(a.b); B.off(p, null); p.x = e.x; p.z = e.z; } else B.on.delete(pid); }); }
  /* helpers (helper3d.js) come along where a seat is free: nobody shares that seat with the others, so whoever real sits down in it has it, and the helper moves on or says goodbye */
  var aid = {}; function seatBy(pid, but){ var a = B.on.get(pid), i = a && a.b.id, to = -1; if (!a) return null; var c = crew(X[i]), K = a.b.K.stand; if (X[i] && X[i].s) c[0] = c[0] || X[i].s; a.b.K.seats.forEach(function(_, s){ if (s < 1 || c[s] || s === a.seat || i === id && s === seat) return; for (var h in aid) if (h !== but && aid[h].i === i && aid[h].s === s) return; if (to < 0 || Math.hypot(K[s][0] - K[a.seat][0], K[s][1] - K[a.seat][1]) < Math.hypot(K[to][0] - K[a.seat][0], K[to][1] - K[a.seat][1])) to = s; }); return to < 0 ? null : { i: i, s: to, b: a.b }; }
  function aids(on){ for (var h in aid){ var A = aid[h], p = G.people.get(h), a = B.on.get(A.by), c = crew(X[A.i]); if (!p || !a || a.b.id !== A.i){ delete aid[h]; continue; } if (c[A.s] || a.seat === A.s || A.i === id && A.s === seat){ var f = seatBy(A.by, h); if (!f){ delete aid[h]; if (o.full) o.full(A.by); continue; } A.s = f.s; } on[h] = 1; var w = B.on.get(h); if (!w || w.b !== a.b || w.seat !== A.s) B.sit(p, A.i, A.s); } }
  var rides = { room: function(by){ var f = seatBy(by); return f ? B.seat(f.b, f.s, true) : null; }, along: function(by, h){ if (h){ var f = seatBy(by, h), p = G.people.get(h); if (!f || !p) return false; aid[h] = { by: by, i: f.i, s: f.s }; B.sit(p, f.i, f.s); return true; } for (var k in aid) if (aid[k].by === by){ var q = G.people.get(k), a = B.on.get(k), e = a && (land(a.b) || nearest(a.b)); delete aid[k]; if (q && a) B.off(q, [e.x, e.z]); } } };
  /* left alone, nobody of those who might want it near: any page may send it home. Those who came with it are near it, or have another within a short walk */
  function tidy(t){ if (!o.things || Math.random() > .08) return; for (var i in X){ if (!empty(X[i])) continue; var r = T.read.rest(X[i].v); if (!r){ o.things.home(i); continue; } var d = 1e9; if (me()) d = Math.hypot(me().x - r.x, me().z - r.z); (o.others ? o.others() : []).forEach(function(q){ d = Math.min(d, Math.hypot(q[0] - r.x, q[1] - r.z)); }); if (t - r.t > T.ALONE && (T.home(r, t, d) || T.moored(r, all[i]))) o.things.home(i); } }

  /* ── the camera ── round the boat; it swings behind as the boat gets going, a finger turns it, two bring it nearer */
  function view(C, p, dt, K){
    if (!id) return null; var b = B.of(id); if (!b) return null; if (K.eyes) return null;
    K.held += dt; if (K.held > 1.4 && Math.abs(b.v) > .4){ var back = b.q + Math.PI, d = back - K.to.yaw; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; K.to.yaw += d * (1 - Math.exp(-dt * 1.3 * clamp(Math.abs(b.v) / 3, 0, 1))); } var k = 1 - Math.exp(-dt * 9), e = K.to.yaw - K.yaw; e -= Math.round(e / (2 * Math.PI)) * 2 * Math.PI; K.yaw += e * k; K.pitch += (K.to.pitch - K.pitch) * k; K.k += (K.to.k - K.k) * k;
    var r = (b.kind === "six" ? 9.2 : 8.2) * K.k * (C.aspect < 1 ? 1.32 : 1), pitch = clamp(K.pitch + .10, .07, 1.1), y = o.level(b.x, b.z); return { eye: [b.x + Math.sin(K.yaw) * Math.cos(pitch) * r, y + 1.1 + Math.sin(pitch) * r, b.z + Math.cos(K.yaw) * Math.cos(pitch) * r], at: [b.x + Math.sin(b.q) * .5, y + 1.35, b.z + Math.cos(b.q) * .5] };
  }
  V.stick = function(a, b, run){ if (!id) return wasStick.call(V, a, b, run); if (o.fishing && o.fishing.on) return; if (a || b) wasStick.call(V, 0, 0); if (seat === 0) stick = { a: clamp(a, -1, 1), b: clamp(b, -1, 1) }; };
  V.walk = function(x, z, q){ if (!id) return wasWalk.call(V, x, z, q); var b = B.of(id); if (b && Math.abs(b.v) < 1.1 && o.ground.free(x, z) && land(b)){ leave(); return wasWalk.call(V, x, z, q); } return 0; };

  /* ── the small sonar ── only for whoever steers: rings go out, fish come up as soft dots; ahead is up */
  function radar(t){
    if (!sonar){ sonar = document.createElement("canvas"); sonar.className = "bo-sonar"; sonar.width = sonar.height = 224; sonar.setAttribute("role", "img"); sonar.setAttribute("aria-label", l(W.sonar)); o.host.appendChild(sonar); } sonar.hidden = !!(o.fishing && o.fishing.on); if (sonar.hidden || t - turned < 50) return; turned = t;
    var c = sonar.getContext("2d"), b = B.of(id), N = 224, H = N / 2, far = 46, ring = (t % 2600) / 2600, S = o.spots ? o.spots(t, b.x, b.z) : []; c.clearRect(0, 0, N, N); c.save(); c.beginPath(); c.arc(H, H, H - 6, 0, 7); c.clip(); c.fillStyle = "rgba(6,52,92,.80)"; c.fillRect(0, 0, N, N);
    var n = Math.sin(b.q), k = Math.cos(b.q), step = 9, px = (H - 6) / far; for (var y = 0; y < N; y += step) for (var x = 0; x < N; x += step){ var u = (x + step / 2 - H) / px, f = (H - y - step / 2) / px; if (Math.hypot(u, f) > far) continue; var wx = b.x + n * f - k * u, wz = b.z + k * f + n * u; if (o.ground.kind(wx, wz) !== "water" || o.ground.free(wx, wz)){ c.fillStyle = "rgba(196,226,178,.55)"; c.fillRect(x, y, step, step); } }
    c.strokeStyle = "rgba(150,220,255,.30)"; c.lineWidth = 2; [1 / 3, 2 / 3, 1].forEach(function(r){ c.beginPath(); c.arc(H, H, (H - 7) * r, 0, 7); c.stroke(); }); if (!o.calm()){ c.strokeStyle = "rgba(170,235,255," + (.75 * (1 - ring)).toFixed(2) + ")"; c.lineWidth = 4; c.beginPath(); c.arc(H, H, (H - 7) * ring, 0, 7); c.stroke(); }
    S.forEach(function(s){ var dx = s.x - b.x, dz = s.z - b.z, f = dx * n + dz * k, u = -dx * k + dz * n, r = Math.hypot(f, u), e = Math.min(1, (far - 3) / r), X0 = H + u * e * px, Y0 = H - f * e * px, g = c.createRadialGradient(X0, Y0, 0, X0, Y0, r > far - 3 ? 9 : 24); g.addColorStop(0, "rgba(255,222,120,.95)"); g.addColorStop(1, "rgba(255,200,80,0)"); c.fillStyle = g; c.beginPath(); c.arc(X0, Y0, 26, 0, 7); c.fill(); if (r < far - 3) for (var i = 0; i < 4; i++){ var a = t / 900 + i * 1.7 + s.x, q = 7 + 4 * Math.sin(t / 700 + i * 2); fishy(c, X0 + Math.cos(a) * q, Y0 + Math.sin(a) * q * .8, a + 1.6); } });
    c.restore(); c.fillStyle = "#fff"; c.strokeStyle = "rgba(4,38,70,.9)"; c.lineWidth = 3; c.beginPath(); c.moveTo(H, H - 15); c.quadraticCurveTo(H + 10, H - 2, H + 7, H + 12); c.lineTo(H - 7, H + 12); c.quadraticCurveTo(H - 10, H - 2, H, H - 15); c.stroke(); c.fill(); c.strokeStyle = "rgba(255,255,255,.92)"; c.lineWidth = 6; c.beginPath(); c.arc(H, H, H - 5, 0, 7); c.stroke();
  }
  function fishy(c, x, y, a){ c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = "#fff8e2"; c.beginPath(); c.ellipse(0, 0, 6, 2.8, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-5, 0); c.lineTo(-10, -3.4); c.lineTo(-10, 3.4); c.fill(); c.restore(); }

  if (o.things) o.things.on(told);
  return {
    rides: rides, step: step, view: view, board: board, leave: leave, take: take, land: function(){ var b = B.of(id); return b && land(b); }, get id(){ return id; }, get seat(){ return seat; }, get steers(){ return !!sim; }, get sim(){ return sim; }, get list(){ return X; }, put: put, state: state,
    heard: function(by, line){ var m = T.read(line); if (!m || !all[m.id]) return false; heard[m.id] = { by: by, m: m.m, seen: R.seen(m.m), offered: m.offered }; return true; },
    /* who steers the boat I am in while I fish: the shell that hops over goes to them. Nobody for whoever steers it, and nobody while it is empty */
    driver: function(){ var x = X[id]; return id && seat > 0 && x && x.s && x.s !== ID() ? x.s : ""; }, spot: spot, over: over, sideAt: sideAt, seated: function(i){ return crew(X[i]); }, told: told,
    /* the line was gone for a moment: the shared list has forgotten who sits here. The same seat again, or the next free one if somebody took it meanwhile */
    back: function(){ if (!id || dead) return; var b = B.of(id), c = crew(X[id]); if (!b) return; if (c[seat] && c[seat] !== ID()) return moveOn(c); sit(id, seat); },
    still: function(){ var b = B.of(id); return !b || Math.abs(b.v) < .5; },
    end: function(){ if (dead) return; if (id) leave(); dead = true; V.stick = wasStick; V.walk = wasWalk; if (sonar) sonar.remove(); if (sign) sign.remove(); if (o.near) o.near.drop("boat"); }
  };
};
/* ── the boats as everybody shares them ── world/t/ID = { s: whose seat steers, v: where it was left, t: when, c: { 0..5: seats } }. In the world every person has a seat of
   their own (0 to 99, square-net.js); only that number stands here. A boat that lies at its berth isn't written down at all */
root.TPBoats.ICON = ICON;
root.TPBoats.shared = function(o){ // { at: db.ref("world/t"), seat: () => my seat, time: ServerValue.TIMESTAMP }
  var A = o.at, X = {}, f = null, cb = A.on("value", function(s){ X = s.val() || {}; var Y = {}; Object.keys(X).forEach(function(k){ if (root.TPBoat.kindOf(k)) Y[k] = X[k]; }); if (f) f(Y); }, function(){ if (o.refused) o.refused(); }), last = 0, was = "";
  function quiet(p){ return p.then(function(){ return true; }, function(){ return false; }); }
  function free(i, s){ var up = {}; up[i + "/c/" + s] = null; if (s === 0) up[i + "/s"] = ""; return up; }
  return { me: function(){ return o.seat(); }, on: function(g){ f = g; },
    sit: function(i, s, steers, rest){ var up = {}, x = X[i] || {}, m = o.seat(); if (!m) return Promise.resolve(false); up[i + "/c/" + s] = m; if (steers){ up[i + "/s"] = m; up[i + "/v"] = rest; up[i + "/t"] = o.time; last = Date.now(); was = rest; } var p = quiet(A.update(up)); p.then(function(ok){ if (ok) A.child(i + "/c/" + s).onDisconnect().remove(); if (ok && steers) A.child(i + "/s").onDisconnect().set(""); }); return p; },
    free: function(i, s){ A.child(i + "/c/" + s).onDisconnect().cancel(); return quiet(A.update(free(i, s))); },
    off: function(i, s, rest, last_){ A.child(i + "/c/" + s).onDisconnect().cancel(); /* the last one out of a boat that nobody steers says where it is left */ if (last_ && s){ var w = {}; w[i + "/s"] = o.seat(); w[i + "/v"] = rest; w[i + "/t"] = o.time; quiet(A.update(w)); } var up = free(i, s); if (s === 0){ A.child(i + "/s").onDisconnect().cancel(); up[i + "/v"] = rest; up[i + "/t"] = o.time; } else if (last_) up[i + "/s"] = ""; return quiet(A.update(up)); },
    /* where it is, for those far off and for when the line is lost: every fifteen seconds while it moves */
    rest: function(i, s, t){ if (Date.now() - last < 15000) return; last = Date.now(); var r = root.TPBoat.write.rest(s, t), w = r.split("|").slice(0, 2).join(); if (w === was) return; was = w; var up = {}; up[i + "/v"] = r; up[i + "/t"] = o.time; quiet(A.update(up)); },
    /* left alone, and somebody is at it just as it would set out: the new moment is written with one's own number at the wheel, which is taken back at once, for so the rules want it */
    hold: function(i, v){ var m = o.seat(), x = X[i] || {}, up = {}; if (!m || x.s || x.c) return Promise.resolve(false); up[i + "/s"] = m; up[i + "/v"] = v; up[i + "/t"] = o.time; A.child(i + "/s").onDisconnect().set(""); return quiet(A.update(up)).then(function(ok){ A.child(i + "/s").onDisconnect().cancel(); return ok && quiet(A.child(i + "/s").set("")); }); },
    home: function(i){ return quiet(A.child(i).remove()); }, end: function(){ A.off("value", cb); } };
};
})(typeof window !== "undefined" ? window : globalThis);
