/* square-net.js: everybody in the village, live: what goes over the wire
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "let's do with everyone for now"; "if it was able to fit at least, the whole 100 people". A friend's garage is a room of six
   (together.js); this is one place for a hundred strangers, so it has rules of its own, and nobody hears more than they need:
     world/seats/S = uid        whose seat it is. Nobody can read it
     world/mine/UID = "S"       one seat for each person. Only they read it
     world/p/S = { n, a, l, h, t } the name, the character, what it wears, which character its helper is (none: not there), when it last moved. Everybody in the village hears this
     world/f/S = "x,z"          about where: told again after 7 m, at most every 15 s
     world/m/S = { w, d }       a line of TPWay, and what they do. Heard only from the nearest NEAR people
     world/hide/S/FROM = true   whoever blocked S: S's page leaves FROM out. Only S reads it
   No uid, no email, no account: a name and a character, as in every lobby. The rules: 13pages/friends-together/RULES.md. Until they are in force
   Firebase refuses the first word, and one walks about alone (on.alone).
     var N = TPSquareNet.join({ db, uid, seat: { n, a, l }, near, blocked: { NAME: true }, on: { in(id, p), out(id), way(id, m), act(id, what, at, x), count(n), alone(why), end(why) } })
     on.line(id, key, text, first)  a line that neither TPWay nor the acts can read, just as it came (boats, fishing: waterside.js); first: it stood there before I came near
     N.line(key, text)  a line of my own, "w" in place of my walk, "d" in place of an act, or "v": where my empty vehicle stands (square-ride.js; "" takes it away). on.line tells of all three
     N.way(m)  N.act(what, at, x)  N.here(x, z)  where I am, every few seconds  N.dress({ a, l })  N.alive()  I moved  N.leave()  N.people()  N.id */
(function(root){
"use strict";
var SEATS = 100, NEAR = 16, SEEN = 48, SEND = 180, STALE = 20 * 60000, FAR_EVERY = 15000, FAR_STEP = 7, ACTS = /^(wave|dance|five|ask|say|cheer|doze|up|hop|sit|two)$/, FACE = /^(dolphin|wombat|turtle|cockatoo|koala|platypus|kookaburra|magpie|kangaroo|wallaby)$/;
function now(){ return typeof RRG === "undefined" ? Date.now() : RRG.serverNow() || Date.now(); }
function quiet(p){ if (p && p.catch) p.catch(function(){}); return p; }
/* safe.js takes the quotation marks out of every word that comes from Firebase, so a look arrives as {ride:v-car}: they are put back here, or nobody would see what the others wear and ride */
function clean(id, v){ if (!v || typeof v.n !== "string" || !FACE.test(v.a)) return null; var l = null; try { l = v.l ? JSON.parse(String(v.l).replace(/"/g, "").replace(/[A-Za-z0-9_.-]+/g, '"$&"')) : null; } catch(e){} return { id: id, name: v.n.slice(0, 20), avatarId: v.a, look: l && typeof l === "object" ? l : null, h: FACE.test(v.h) ? v.h : "", t: +v.t || 0 }; }
function act(s){ var a = typeof s === "string" && s.length < 60 ? s.split("|") : [], t = parseInt(a[1], 36); return a.length >= 2 && ACTS.test(a[0]) && isFinite(t) ? { what: a[0], at: t, x: a[2] || "" } : null; }
function join(o){
  var W = o.db.ref("world"), on = o.on, me = "", live = true, P = {}, F = {}, H = {}, sub = {}, off = [], pos = null, told = null, toldAt = 0, stamped = 0, out = null, timer = 0, last = 0, near = o.near || NEAR, N, TS = root.firebase.database.ServerValue.TIMESTAMP;
  function call(f){ if (live && on[f]) on[f].apply(on, [].slice.call(arguments, 1)); }
  function hear(at, type, f){ var cb = at.on(type, function(s){ if (live) f(s.key, s.val()); }, function(){ if (live) lone("refused"); }); var u = function(){ at.off(type, cb); }; return u; }
  function lone(why){ if (!live) return; stop(); if (on.alone) on.alone(why); }
  function stop(){ live = false; clearTimeout(timer); clearInterval(N.clock); off.splice(0).forEach(function(f){ f(); }); Object.keys(sub).forEach(function(k){ sub[k](); }); sub = {}; }
  function mine(s){ var up = {}; up["seats/" + s] = o.uid; up["mine/" + o.uid] = s; up["p/" + s] = { n: o.seat.n, a: o.seat.a, l: o.seat.l || null, h: o.seat.h || null, t: TS }; up["f/" + s] = pos ? txt(pos) : "0,9"; up["m/" + s] = null; return up; }
  function none(s){ var up = {}; up["seats/" + s] = up["mine/" + o.uid] = up["p/" + s] = up["f/" + s] = up["m/" + s] = up["hide/" + s] = null; return up; }
  function txt(p){ return Math.round(p[0]) + "," + Math.round(p[1]); }
  /* a seat nobody has, or one whose owner has been silent too long; two who reach for the same one at the same moment: the second tries another */
  async function sit(){
    var had = (await W.child("mine/" + o.uid).once("value")).val(), all = (await W.child("p").once("value")).val() || {}, L = [];
    /* the seat of last time may still stand: this page loaded again within a second, or another page of mine. Then I move to a new one, and the other page hears that it is over (on.end "tab") */
    for (var i = 0; i < SEATS; i++) if (!all[i] || now() - (+all[i].t || 0) > STALE) L.push(String(i));
    L.sort(function(){ return Math.random() - .5; }); had = had != null && all[had] && all[had].n === o.seat.n ? String(had) : ""; if (had) L = L.filter(function(k){ return k !== had; });
    for (var k = 0; k < Math.min(6, L.length); k++) try { var up = mine(L[k]); if (had){ up["seats/" + had] = up["p/" + had] = up["f/" + had] = up["m/" + had] = up["hide/" + had] = null; } await W.update(up); return L[k]; } catch(e){ if (!live) return ""; }
    return L.length ? "refused" : "full";
  }
  function person(k, v){ var p = clean("s" + k, v), was = P[k]; if (k === me) return; if (!p || now() - p.t > STALE || (o.blocked || {})[p.name] || (o.may && !o.may(p.name))){ if (p && (o.blocked || {})[p.name] && me) quiet(W.child("hide/" + k + "/" + me).set(true)); gone(k); return; } if (was && was.name !== p.name) gone(k); var seen = was && sub[k]; P[k] = p; if (seen && (was.avatarId !== p.avatarId || JSON.stringify(was.look) !== JSON.stringify(p.look) || was.h !== p.h)) call("dress", p.id, p); if (!was){ count(); pick(); } }
  function gone(k){ if (!P[k]) return; drop(k); delete P[k]; count(); }
  function count(){ call("count", Object.keys(P).length + 1); }
  function drop(k){ if (!sub[k]) return; sub[k](); delete sub[k]; if (on.out) on.out("s" + k); }
  /* who is heard: the nearest; whoever is heard already gives way only to somebody clearly nearer */
  function pick(){
    if (!live || !pos || !me) return; var L = Object.keys(P).filter(function(k){ return F[k] && !H[k]; }).map(function(k){ var q = N.where && N.where("s" + k) || F[k]; return [k, Math.hypot(q[0] - pos[0], q[1] - pos[1]) * (sub[k] ? .55 : 1)]; }).filter(function(e){ return e[1] < SEEN; }).sort(function(a, b){ return a[1] - b[1]; }).slice(0, near), S = {};
    L.forEach(function(e){ S[e[0]] = 1; }); Object.keys(sub).forEach(function(k){ if (!S[k]) drop(k); });
    L.forEach(function(e){ var k = e[0]; if (sub[k]) return; var first = true, lastD = "", lastW = "", lastV = "", at = W.child("m/" + k), cb = at.on("value", function(s){ if (!live || !P[k]) return; var v = s.val() || {}, m = v.w ? root.TPWay.read(v.w) : null, a = act(v.d); if (m) call("way", "s" + k, m); if (!m && typeof v.w === "string" && v.w !== lastW) call("line", "s" + k, "w", v.w, first); if ((v.v || "") !== lastV) call("line", "s" + k, "v", lastV = v.v || "", first); if (!a && typeof v.d === "string" && v.d !== lastD) call("line", "s" + k, "d", v.d, first); lastW = v.w; if (a && v.d !== lastD && (!first || now() - a.at < 2500 || /^(dance|doze|sit|two)$/.test(a.what) && !/off$/.test(a.x))) call("act", "s" + k, a.what, a.at, a.x); lastD = v.d; first = false; }, function(){}); sub[k] = function(){ at.off("value", cb); }; call("in", "s" + k, P[k], F[k]); });
  }
  function send(k, v){ out = out || {}; out[k] = v; if (timer) return; timer = setTimeout(flush, Math.max(0, last + SEND - Date.now())); }
  function flush(){ timer = 0; if (!live || !out) return; if (!me){ timer = setTimeout(flush, 400); return; } var up = out; out = null; last = Date.now(); N.sent += JSON.stringify(up).length; quiet(W.child("m/" + me).update(up)); }
  N = { sent: 0, clock: 0, get id(){ return me ? "s" + me : ""; }, people: function(){ var R = {}; Object.keys(P).forEach(function(k){ R["s" + k] = P[k]; }); return R; }, heard: function(){ return Object.keys(sub).length; }, on: function(){ return live; },
    way: function(m){ send("w", root.TPWay.write(m)); }, act: function(what, at, x){ send("d", what + "|" + Math.round(at).toString(36) + (x !== undefined && x !== "" ? "|" + x : "")); },
    /* a line as it is, for whoever writes his own: how a boat goes ("w", in place of my walk), what somebody fishes ("d") */
    line: function(key, text){ if (key === "w" || key === "d") send(key, text); else if (key === "v") send(key, text || null); },
    here: function(x, z){ pos = [x, z]; if (!me || !live) return; if (!told || (Date.now() - toldAt > FAR_EVERY && Math.hypot(x - told[0], z - told[1]) > FAR_STEP)){ told = pos; toldAt = Date.now(); quiet(W.child("f/" + me).set(txt(pos))); } pick(); },
    alive: function(){ if (me && live && Date.now() - stamped > 6 * 60000){ stamped = Date.now(); quiet(W.child("p/" + me + "/t").set(TS)); } },
    dress: function(s){ Object.assign(o.seat, s); if (me && live) quiet(W.child("p/" + me).update({ a: o.seat.a, l: o.seat.l || null, h: o.seat.h || null, t: TS })); },
    hide: function(name){ o.blocked = o.blocked || {}; o.blocked[name] = true; Object.keys(P).forEach(function(k){ if (P[k].name === name){ quiet(W.child("hide/" + k + "/" + me).set(true)); gone(k); } }); },
    /* how many are heard: none while I doze */
    near: function(n){ near = n == null ? o.near || NEAR : n; pick(); },
    leave: function(){ if (!live) return Promise.resolve(); var s = me; stop(); if (!s) return Promise.resolve(); var p = quiet(W.update(none(s))); quiet(W.onDisconnect().cancel()); return p; } };
  (async function(){
    try {
      var s = await sit(); if (!live){ if (/^\d+$/.test(s)) quiet(W.update(none(s))); return; } if (s === "refused" || s === "full") return lone(s); me = s; stamped = Date.now(); told = pos; toldAt = Date.now(); var gone_ = none(s); delete gone_["mine/" + o.uid]; quiet(W.onDisconnect().update(gone_));      // the note of my seat stays: Firebase looks at each line of such a farewell alone, and that one only goes together with the seat
      off.push(hear(W.child("f"), "child_added", spot), hear(W.child("f"), "child_changed", spot), hear(W.child("p"), "child_added", person), hear(W.child("p"), "child_changed", person), hear(W.child("p"), "child_removed", gone), hear(W.child("hide/" + s), "child_added", function(k){ H[k] = 1; gone(k); }));
      off.push((function(){ var at = W.child("mine/" + o.uid), cb = at.on("value", function(v){ if (live && v.val() !== s){ me = ""; stop(); if (on.end) on.end(v.val() == null ? "out" : "tab"); } }); return function(){ at.off("value", cb); }; })());
      N.clock = setInterval(pick, 4000); count(); if (on.seated) on.seated(N.id);
    } catch(e){ lone("refused"); }
  })();
  function spot(k, v){ var a = String(v).split(","); if (isFinite(+a[0]) && isFinite(+a[1])) F[k] = [+a[0], +a[1]]; }
  return N;
}
root.TPSquareNet = { join: join, SEATS: SEATS };
if (typeof module !== "undefined") module.exports = root.TPSquareNet;
})(typeof window !== "undefined" ? window : globalThis);
