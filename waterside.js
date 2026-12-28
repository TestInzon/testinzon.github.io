/* waterside.js — v2.720.0 · everything one does at the water and on it, put together for the world: fishing, the rental boats, and what the sea has of its own
   ─────────────────────────────────────────────────────────────────
     const S = await TPWaterside({ V, place, G, me, host, clock, lang, calm, near, say, sound, seat, person, others, at, line, act, busy })
        V, place   the world's view and which of its places this is      G   the place's map; under(x, z, high)? where a boat may pass beneath a bridge
        near       { add, drop }: the one blue button      say(words)  the one line of words      sound(name)
        at         db.ref("world"), or null: alone; seat() → my number there; person(seat) → who of company() has it; others() → [[x, z], …] of everybody
        line(l)    my own line while I steer (null: no longer)       act(l)  what I do, for those near: a line of TPFish
        berths     [[kind, x, z, q], …], first
     S.heard(seat, line)  what somebody near told: true if it was for me      S.on  am I busy at the water      S.ground() the picture's own part each time: S.step(dt)       S.end()
   The parts: fishing.js, fish3d.js, boats.js, boat3d.js, leviathan3d.js, verse-quest.js. Numbers: fish-core.js, boat-core.js. */
(function(root){
"use strict";
var W = { fish: ["Fish here", "낚시하기"], thanks: ["{n} thanks you for the ride!", "{n}님이 배를 몰아 줘서 고맙대요!"], huge: ["Something huge is passing by, far out. How gentle it looks!", "저 멀리 아주 큰 것이 지나가요. 참 순해 보여요!"], away: ["The fish have gone elsewhere for a while. Try another spot!", "물고기가 잠시 다른 데로 갔어요. 자리를 옮겨 봐요!"] };
var ICON = "<path d='M4 20.5L18.5 4'/><path d='M18.5 4c1.6 3 1.7 6.8 1.7 10.2'/><path d='M20.2 14.2v2.4a2 2 0 0 1-4 .2'/><circle cx='8.3' cy='17.4' r='1.9'/>";
root.TPWaterside = async function(o){
  var F3 = await import("./fish3d.js" + (o.v || "")), B3 = await import("./boat3d.js" + (o.v || "")), T = root.TPFish, V = o.V, HERE = o.place, P = V.P, water = V.water, dead = false, spots = [], spotsAt = -1, near = "", look = 0, gone = [], here = null, tips = null, sent = {}, LV = null;
  function l(p, n){ return p[o.lang() === "ko" ? 1 : 0].replace("{n}", n || ""); }
  function level(x, z){ return water ? water.height(x, z) : o.level; }
  function put(ob, x, y, z, q, lean){ return P.put(ob, HERE, x, y, z, q, lean); }
  function show(x, y, z, v){ return P.show(HERE, x, y, z, v); }
  var F = F3.fishes({ S: V.S, C: V.cam, company: V.G, put: put, show: show, water: level, lite: V.light, calm: o.calm(), clock: o.clock, ripple: water && water.ripple ? water.ripple.bind(water) : null, high: function(){ return V.gl.domElement.height; }, happened: function(w, id, m){ if (o.sound && (w === "plop" || w === "out" && id !== o.me().id)){ var p = V.G.people.get(id), d = p ? Math.hypot(p.x - o.me().x, p.z - o.me().z) : 99; if (d < 22) o.sound(w === "plop" ? "fishPlop" : "fishOut", { soft: id !== o.me().id }); } }, left: function(){ if (A) A.left(); } });
  var B = B3.boats({ shadow: V.shadow, eye: V.ground && V.ground.eye, aim: V.ground && V.ground.aim, S: V.S, company: V.G, put: put, show: show, level: level, lite: V.light, calm: o.calm(), clock: o.clock, rings: F.rings, drops: F.drops, wind: o.wind || function(){ return .8; } });
  function gather(t){ var s = Math.floor(t / T.N.spotFor); if (s !== spotsAt){ spotsAt = s; spots = T.gather(HERE, o.G, t); } return spots; }
  function away(x, z){ var t = o.clock(); gone = gone.filter(function(g){ return g.till > t; }); return gone.some(function(g){ return Math.hypot(g.x - x, g.z - z) < 24; }); }
  function mood(x, z){ var t = o.clock(); if (away(x, z)) return "none"; if (O.id){ var d = T.dry(O.id, t); if (d) return O.sideAt(x, z) === d ? "none" : "john"; } return T.good(gather(t), x, z) ? "rich" : ""; }
  var opts = { F: F, me: o.me, place: HERE, ground: Object.assign({}, o.G, { boat: function(x, z){ var d = 99; B.all.forEach(function(b, i){ if (!O || i !== O.id) d = Math.min(d, root.TPBoat.gap(b, x, z)); }); return d; } }), host: o.host, clock: o.clock, lang: o.lang, calm: o.calm, busy: o.busy, say: o.say, send: o.act, from: function(){ return O.spot(); }, steady: function(){ return O.still(); }, rider: function(){ return !!O.driver(); }, mood: mood, sound: function(n, x){ if (o.sound) o.sound("fish" + n[0].toUpperCase() + n.slice(1), x); }, shown: o.shown, kept: kept };
  /* "Other side" shows only in a boat */
  Object.defineProperty(opts, "over", { get: function(){ return O && O.id ? O.over : null; } });
  var A = root.TPFishing(opts), things = o.at ? root.TPBoats.shared({ at: o.at.child("t"), seat: o.seat, time: root.firebase.database.ServerValue.TIMESTAMP }) : o.things || null;
  var O = root.TPBoats({ V: V, B: B, ground: { kind: o.G.kind, free: function(x, z){ return o.G.free(x, z); }, height: o.G.height, under: o.G.under, edge: o.G.edge, known: o.G.known }, berths: o.berths || [], first: o.first || 0, level: level, clock: o.clock, lang: o.lang, calm: o.calm, fishing: A, near: o.near, say: o.say, line: o.line, things: things, person: o.person, others: o.others, full: function(by){ if (root.TPHelper) root.TPHelper.makeRoom(o.me() && o.me().id === by ? "me" : by); }, host: o.host, sound: o.sound, swim: o.swim, spots: function(t){ return gather(t).filter(function(e){ return !away(e[0], e[1]); }).map(function(e){ return { x: e[0], z: e[1] }; }); } });

  /* ── the driver's shell ── the owner: "one of the shells can go to the driver". The catcher's page has paid five (or put a fish worth five into the bag); the sixth is laid out, at the catch and not at the sale, for who knows whether both are here then, for whoever steers, who takes it.
     Not taken within twenty seconds (their line was lost): it stays with the catcher. So a fish is always six shells, whoever has them */
  function kept(m, r){
    if (r.key) stay(m); var d = O.driver(); if (!d || !(r.paid || r.kept) || !r.boat) return; var key = o.seat ? o.seat() + "_" + r.key.replace("|", "") : r.key;
    F.shell(o.me().id, who(d)); if (!o.at){ if (o.tip) o.tip(d, key); return; } var at = o.at.child("tip/" + d + "/" + key); at.set(root.firebase.database.ServerValue.TIMESTAMP).then(function(){ setTimeout(function(){ at.remove().then(function(){ back(r.key); }, function(){}); }, 20000); }, function(){ back(r.key); });
  }
  function back(key){ if (root.TPShells) TPShells.tip("b" + key); }
  function who(s){ var p = o.person && o.person(s); return p ? p.id : ""; }
  function took(key, from){ var p = o.person && o.person(from); if (!root.TPShells) return; TPShells.tip("d" + key).then(function(paid){ if (paid && o.say){ o.say(l(W.thanks, p && (p.info.name || p.name) || (o.lang() === "ko" ? "친구" : "Your friend"))); if (o.sound) o.sound("fishTip"); } if (p) F.shell(p.id, o.me().id); }); }
  function tipsOn(){ if (!o.at || tips || !o.seat()) return; var at = o.at.child("tip/" + o.seat()), cb = at.on("child_added", function(s){ var k = s.key, from = k.split("_")[0]; s.ref.remove().then(function(){ took(k, from); }, function(){}); }, function(){}); tips = function(){ at.off("child_added", cb); }; }

  /* ── too long in one spot ── the owner: "something large scares the fish away when somebody stays in one spot too long", and gently: it passes far off, it never comes near */
  function stay(m){ var t = o.clock(), p = o.me(); if (!here || Math.hypot(here.x - p.x, here.z - p.z) > 9) here = { x: p.x, z: p.z, t: t, n: 0 }; here.n++; if (here.n >= 4 && t - here.t > 150000 && !LV) rise(p, t); }
  async function rise(p, t){
    var a = open(p.x, p.z); gone.push({ x: p.x, z: p.z, till: t + 4 * 60000 }); here = null; if (!a){ if (o.say) o.say(l(W.away)); return; } if (o.act) o.act("lv|" + Math.round(t).toString(36) + "|" + Math.round(a.x) + ":" + Math.round(a.z) + ":" + Math.round((a.q + 7) * 10).toString(36)); pass(a, t);
  }
  /* far out, where there is water enough for it: the farthest open stretch one can see from here */
  function open(x, z){ var best = null; for (var i = 0; i < 24; i++){ var a = i / 24 * Math.PI * 2; for (var r = 75; r >= 42; r -= 6){ var X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, q = a + Math.PI / 2, ok = true; for (var u = -20; u <= 20 && ok; u += 5) for (var w = -6; w <= 6 && ok; w += 6) ok = T.deep(o.G, X + Math.sin(q) * u + Math.cos(q) * w, Z + Math.cos(q) * u - Math.sin(q) * w); if (ok){ if (!best || r > best.r) best = { x: X, z: Z, q: q, r: r }; break; } } } return best; }
  async function pass(a, t){ if (LV || dead) return; LV = { step: function(){}, end: function(){} }; try { var M = await import("./leviathan3d.js" + (o.v || "")); if (dead) return; LV = M.leviathan({ S: V.S, put: put, show: show, level: level, rings: F.rings, drops: F.drops, lite: V.light, calm: o.calm(), x: a.x, z: a.z, q: a.q, clock: o.clock, at: t, over: function(){ LV = null; } }); if (o.say) o.say(l(W.huge)); if (o.sound) o.sound("fishHuge"); setTimeout(function(){ if (!dead && o.say) o.say(l(W.away)); }, 9000); gazeAt = { x: a.x, z: a.z, t: t }; } catch(e){ LV = null; } }

  function step(dt){
    if (dead || !o.me()) return; F.draw(dt); B.draw(dt); O.step(dt); A.step(dt); if (LV) LV.step(dt); if ((look -= dt) > 0) return; look = .25; tipsOn();
    var b = O.id ? "boat" : "", can = !A.on && A.near && (O.id ? O.still() && !O.land() : true), k = can ? "fish" + b : ""; if (k !== near){ near = k; if (k) o.near.add({ id: "fish", far: function(){ return 0; }, in: !!b, word: W.fish, icon: ICON, go: function(){ A.start(); }, last: true }); else o.near.drop("fish"); }
  }
  /* ── whose picture it is ── the rod, the boat, or for a few seconds whatever goes by out there; from one to the other it glides */
  var gazeAt = null, src = "", from = null, out = null, k = 1, wasView = V.look.view;
  function view(C, p, dt, K){
    var t = o.clock(), st = A.state, r = null, n = "", g = gazeAt && t - gazeAt.t < 15500 && t - gazeAt.t > 1500 && !p.going && st !== "tug" && st !== "got" && st !== "ask"; if (gazeAt && (p.going || t - gazeAt.t > 15500)) gazeAt = null;
    if (g){ var a = Math.atan2(gazeAt.x - p.x, gazeAt.z - p.z), s = Math.sin(a), c = Math.cos(a), w = C.aspect < 1 ? 1.25 : 1; n = "gaze"; r = { eye: [p.x - s * 3.6 * w + c * .9, p.y + 2.5, p.z - c * 3.6 * w - s * .9], at: [p.x + s * 9, p.y + 1.35, p.z + c * 9] }; }
    else if (A.on){ n = "fish"; r = A.view(C, p, dt); } if (!r && O.id){ n = "boat"; r = O.view(C, p, dt, K); } if (!r){ src = ""; out = null; return wasView ? wasView(C, p, dt, K) : null; }
    if (n !== src){ from = src ? out : null; k = from ? 0 : 1; src = n; } if (k < 1){ k = Math.min(1, k + dt / (o.calm() ? .01 : 1.1)); var u = k * k * (3 - 2 * k), m = function(a, b){ return a.map(function(x, i){ return x + (b[i] - x) * u; }); }; r = { eye: m(from.eye, r.eye), at: m(from.at, r.at) }; } out = r; return r;
  }
  V.look.view = view; if (V.also) V.also.push(step);
  return { F: F, B: B, fishing: A, boats: O, mood: mood, pass: pass, lev: function(){ return LV; }, rise: rise, stay: stay, kept: kept, took: took, get on(){ return A.on || !!O.id; },
    heard: function(s, line){ if (typeof line !== "string") return false; if (/^[bB]/.test(line)) return O.heard(s, line); if (/^lv\|/.test(line)){ var m = /^lv\|([0-9a-z]{6,9})\|(-?\d{1,4}):(-?\d{1,4}):([0-9a-z]{1,3})$/.exec(line); if (m && Math.abs(o.clock() - parseInt(m[1], 36)) < 20000) pass({ x: +m[2], z: +m[3], q: parseInt(m[4], 36) / 10 - 7 }, parseInt(m[1], 36)); return !!m; }
      var f = T.read(line); if (!f) return false; var p = o.person && o.person(s); if (p) F.told(p.id, f); return true; },
    out: function(id){ F.gone(id); }, end: function(){ if (dead) return; O.end(); A.end(); dead = true; if (V.also && V.also.indexOf(step) >= 0) V.also.splice(V.also.indexOf(step), 1); V.look.view = wasView; if (tips) tips(); if (things && things.end) things.end(); if (LV) LV.end(); F.end(); B.end(); o.near.drop("fish"); }
  };
};
})(typeof window !== "undefined" ? window : globalThis);
