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
     o.see: "friends"  only my friends see me and I see only them. Then I take no seat: all of me stands at world/own/UID, which nobody but my friends can read, and my id is one they can
     work out for themselves (own(UID)). o.friends { UID: NAME }, and N.friends(map) when they change: whose world/own I listen to, whichever way I am seen. Whoever is hidden never calls join
     N.holds = f  f(id) true: somebody shares a ride with them just now, so a blink of their line isn't a goodbye      N.cut  my own line is down
     N.keep(ids)  whoever I race with is heard however far off they are
     o.see: "ghost"  a site admin who looks in unseen (status.js, TPStatus.ghost()): I hear everybody who is seen by everybody, as in a seat, but I have none, and not one word of mine
     is written: no name, no place, no walk, no act, nothing left for when the line drops. Only a seat or a line of mine from before is taken away. N.id is "" then. Whoever is seen by
     friends only stays unseen by me, a friend's too: they chose who may
     o.sure()  → a promise of true: I may still be told of. Asked before I sit down and when the line comes back; no: on.end "unsure", or "line"
     N.way(m)  N.act(what, at, x)  what "feel": how I feel, x its name and, as an answer, whose ("hug:s12")  N.here(x, z)  where I am, every few seconds  N.dress({ a, l })  N.alive()  I moved  N.leave()  N.people()  N.id */
(function(root){
"use strict";
var SEATS = 100, NEAR = 16, SEEN = 48, SEND = 180, STALE = 20 * 60000, FAR_EVERY = 15000, FAR_STEP = 7, BLINK = 15000, ACTS = /^(wave|dance|five|ask|say|cheer|doze|up|hop|sit|two|bell|feel|lap|race|door|recite|win|bread|drink)$/, LASTS = /^(dance|doze|sit|two|recite|f[chgyn])\|(?!.*\|off$)/, FACE = /^(dolphin|wombat|turtle|cockatoo|koala|platypus|kookaburra|magpie|kangaroo|wallaby)$/;
function now(){ return typeof RRG === "undefined" ? Date.now() : RRG.serverNow() || Date.now(); }
function quiet(p){ if (p && p.catch) p.catch(function(){}); return p; }
/* safe.js takes the quotation marks out of every word that comes from Firebase, so a look arrives as {ride:v-car}: they are put back here, or nobody would see what the others wear and ride */
function clean(id, v){ if (!v || typeof v.n !== "string" || !FACE.test(v.a)) return null; var l = null; try { l = v.l ? JSON.parse(String(v.l).replace(/"/g, "").replace(/[A-Za-z0-9_.-]+/g, '"$&"')) : null; } catch(e){} return { id: id, name: v.n.slice(0, 20), avatarId: v.a, look: l && typeof l === "object" ? l : null, h: FACE.test(v.h) ? v.h : "", t: +v.t || 0 }; }
function act(s){ var a = typeof s === "string" && s.length < 60 ? s.split("|") : [], t = parseInt(a[1], 36); return a.length >= 2 && ACTS.test(a[0]) && isFinite(t) ? { what: a[0], at: t, x: a[2] || "" } : null; }
/* the id of somebody seen by friends only: the same on every friend's page, small letters and numbers, so that a wave can name it. Nothing of the account can be read out of it */
function own(uid){ var a = 0x811c9dc5, b = 0x1b873593; for (var i = 0; i < uid.length; i++){ var c = uid.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 13; } return "f" + (a >>> 0).toString(36).padStart(7, "0").slice(-6) + (b >>> 0).toString(36).padStart(7, "0").slice(-6); }
/* What a line in the list may hold (Firebase's rules): one that doesn't fit is refused whole, and its player stood alone without a word (2 Jan 2027). So nobody loses their place over
   what they wear: too long a look leaves pieces out, an unknown helper stays at home, an unknown character is the one their own screen shows (app-common.js) */
var LOOK = /^[A-Za-z0-9{}\[\]":,._-]*$/; function fit(s){ var l = s.l || null, o, k; if (l && (l.length > 400 || !LOOK.test(l))){ try { o = JSON.parse(l); } catch(e){ o = {}; } Object.keys(o).forEach(function(q){ if (!LOOK.test(JSON.stringify(o[q]))) delete o[q]; }); if (typeof o.acc !== "object") delete o.acc; while (JSON.stringify(o).length > 400 && o.acc && (k = Object.keys(o.acc)).length) delete o.acc[k.pop()]; l = JSON.stringify(o); if (l.length > 400) l = null; } s.l = l; s.h = FACE.test(s.h) ? s.h : null; if (!FACE.test(s.a)) s.a = typeof DEFAULT_AVATAR_ID === "string" ? DEFAULT_AVATAR_ID : "dolphin"; return s; }
function join(o){
  fit(o.seat);
  var W = o.db.ref("world"), on = o.on, me = "", live = true, P = {}, F = {}, H = {}, gap = {}, sub = {}, off = [], U = {}, far = {}, must = {} /* heard however far off they are */, shy = o.see === "friends", ghost = o.see === "ghost", pos = null, told = null, toldAt = 0, stamped = 0, said = {}, cut = false, again_ = 0, turns = 0, hid = null, tMine = null, out = null, timer = 0, last = 0, near = o.near || NEAR, N, TS = root.firebase.database.ServerValue.TIMESTAMP;
  function is(k){ return k.charAt(0) === "f" ? k : "s" + k; }
  function at_(k){ return k.charAt(0) === "f" ? W.child("own/" + U[k]) : W.child("m/" + k); }
  function mineAt(){ return shy ? W.child("own/" + o.uid) : W.child("m/" + me); }
  function call(f){ if (live && on[f]) on[f].apply(on, [].slice.call(arguments, 1)); }
  function hear(at, type, f, soft){ var cb = at.on(type, function(s){ if (live) f(s.key, s.val()); }, function(){ if (live && !soft) lone("refused"); }); var u = function(){ at.off(type, cb); }; return u; }
  function lone(why){ if (!live) return; stop(); if (on.alone) on.alone(why); }
  function stop(){ live = false; clearTimeout(timer); clearInterval(N.clock); off.splice(0).forEach(function(f){ f(); }); Object.keys(sub).forEach(function(k){ sub[k](); }); sub = {}; Object.keys(far).forEach(function(k){ far[k](); }); far = {}; Object.keys(gap).forEach(function(k){ clearTimeout(gap[k]); }); gap = {}; }
  function mine(s){ var up = {}; up["seats/" + s] = o.uid; up["mine/" + o.uid] = s; up["p/" + s] = { n: o.seat.n, a: o.seat.a, l: o.seat.l || null, h: o.seat.h || null, t: TS }; up["f/" + s] = pos ? txt(pos) : "0,9"; up["m/" + s] = null; up["own/" + o.uid] = null; return up; }
  function none(s){ var up = {}; up["seats/" + s] = up["mine/" + o.uid] = up["p/" + s] = up["f/" + s] = up["m/" + s] = up["hide/" + s] = null; return up; }
  function txt(p){ var r = function(n){ return Math.max(-9999, Math.min(9999, Math.round(n) || 0)); }; return r(p[0]) + "," + r(p[1]); }
  /* a seat nobody has, or one whose owner has been silent too long; two who reach for the same one at the same moment: the second tries another */
  async function sit(){
    var had = (await W.child("mine/" + o.uid).once("value")).val(), all = (await W.child("p").once("value")).val() || {}, L = [], free = function(i){ return !all[i] || now() - (+all[i].t || 0) > STALE; };
    /* the seat of last time may still stand: this page loaded again within a second, or another page of mine. Then I move to a new one, and the other page hears that it is over (on.end "tab") */
    var note = had != null ? String(had) : "";
    had = had != null && all[had] && all[had].n === o.seat.n ? String(had) : "";
    /* a crowd comes at once and few seats are left: everyone I reached for may be taken in that same moment. Then I look again which are free, instead of walking about alone
       beside an empty seat (1 of 100, 2 Jan 2027). Only a seat that nobody took and that I still may not have is a real no */
    /* a real no has a reason in my own account, and it would stay one for good: then without my look, under the name the account has (mend), and with the seat of last time given back, which
       may stand there under a name I had then, or only half cleared */
    var ways = [[0, 0], [1, 0], [0, 1], [1, 1]].filter(function(w){ return !w[0] || note && !had; }), way = 0, back_ = had;
    for (var turn = 0; turn < 12; turn++){
      if (way && ways[way][1]) await mend(); had = ways[way][0] ? note : back_; if (!live) return "";
      L = []; var old = []; for (var i = 0; i < SEATS; i++) if (free(i) && String(i) !== had) (all[i] ? old : L).push(String(i)); L.sort(function(){ return Math.random() - .5; });
      if (L.length < 6) L = L.concat(old.sort(function(a, b){ return (+all[a].t || 0) - (+all[b].t || 0); })); if (!L.length) return "full"; L = L.slice(0, 6);      // nobody loses a seat while an empty one is there; then whoever has been silent longest
      for (var k = 0; k < L.length; k++) try { var up = mine(L[k]); if (had){ up["seats/" + had] = up["p/" + had] = up["f/" + had] = up["m/" + had] = up["hide/" + had] = null; } await W.update(up); return L[k]; } catch(e){ if (!live) return ""; }
      all = (await W.child("p").once("value")).val() || {}; if (!live) return ""; if (L.some(free) && ++way >= ways.length) return "refused";
    }
    return "full";
  }
  /* the barest line there is: the account's own name to the letter (Firebase compares it; an old account may only have the one it shows), and nothing worn until I sit */
  var mended = null; function mend(){ return mended = mended || (async function(){
    dressed = { l: o.seat.l, h: o.seat.h }; o.seat.l = o.seat.h = null; var at = o.db.ref("users/" + o.uid + "/profile/username"), n = null; try { n = (await at.once("value")).val(); } catch(e){}
    if (typeof n === "string" && n) o.seat.n = n; else if (n === null && o.seat.n) try { await at.set(o.seat.n); } catch(e){}      // the rules let an account write only the name it has been given
  })(); }
  var dressed = null; function redress(){ if (dressed){ var d = dressed; dressed = null; N.dress(d); } }
  function person(k, v){ var p = clean(is(k), v), was = P[k]; if (k === me){ if (p && p.name !== o.seat.n && !cut && !again_) over("line"); return; } if (!p || now() - p.t > STALE || (o.blocked || {})[p.name] || (o.may && !o.may(p.name))){ if (p && (o.blocked || {})[p.name] && me && !shy && !U[k]) quiet(W.child("hide/" + k + "/" + me).set(true)); gone(k); return; } clearTimeout(gap[k]); delete gap[k]; if (was && was.name !== p.name) gone(k); var seen = was && sub[k]; P[k] = p; if (seen && (was.avatarId !== p.avatarId || JSON.stringify(was.look) !== JSON.stringify(p.look) || was.h !== p.h)) call("dress", p.id, p); if (!was){ count(); pick(); } }
  function gone(k){ clearTimeout(gap[k]); delete gap[k]; if (!P[k]) return; drop(k); delete P[k]; count(); }
  /* a line that blinks is no goodbye: Firebase clears a seat at once and its page has it back some seconds later. Whoever shares a ride with somebody just then (N.holds) was thrown out of the sidecar by that, or lost
     their driver (the owner, 2 Jan 2027: "got forced off (maybe hit a tree?)"). They stay as they are for BLINK, and go only if nothing has come back by then */
  function left(k){ if (!P[k] || gap[k]) return; if (!held(k)) return gone(k); gap[k] = setTimeout(function(){ delete gap[k]; if (live) gone(k); }, BLINK); }
  function held(k){ return !!(N.holds && N.holds(is(k))); }
  function count(){ call("count", Object.keys(P).length + 1); }
  function drop(k){ if (!sub[k]) return; sub[k](); delete sub[k]; if (on.out) on.out(is(k)); }
  /* who is heard: the nearest; whoever is heard already gives way only to somebody clearly nearer */
  function pick(){
    if (!live || !pos || !me) return; var L = Object.keys(P).filter(function(k){ return F[k] && !H[k]; }).map(function(k){ if (must[is(k)]) return [k, -1]; var q = N.where && N.where(is(k)) || F[k]; return [k, Math.hypot(q[0] - pos[0], q[1] - pos[1]) * (sub[k] ? .55 : 1)]; }).filter(function(e){ return e[1] < SEEN; }).sort(function(a, b){ return a[1] - b[1]; }).slice(0, near), S = {};
    L.forEach(function(e){ S[e[0]] = 1; }); Object.keys(sub).forEach(function(k){ if (!S[k]) drop(k); });
    L.forEach(function(e){ var k = e[0]; if (sub[k]) return; var first = true, lastD = "", lastW = "", lastV = "", at = at_(k), cb = at.on("value", function(s){ if (!live || !P[k]) return; var v = s.val() || {}; if (!s.val() && held(k)) return; /* a blink: what they said last still holds */ if (U[k] && v.n) person(k, v); if (!P[k]) return; var m = v.w ? root.TPWay.read(v.w) : null, a = act(v.d); if (m) call("way", is(k), m); if (!m && typeof v.w === "string" && v.w !== lastW) call("line", is(k), "w", v.w, first); if ((v.v || "") !== lastV) call("line", is(k), "v", lastV = v.v || "", first); if (!a && typeof v.d === "string" && v.d !== lastD) call("line", is(k), "d", v.d, first); lastW = v.w; if (a && v.d !== lastD && (!first || now() - a.at < 2500 || /^(dance|doze|sit|two|bell)$/.test(a.what) && !/off$/.test(a.x))) call("act", is(k), a.what, a.at, a.x); lastD = v.d; first = false; }, function(){}); sub[k] = function(){ at.off("value", cb); }; call("in", is(k), P[k], F[k]); });
  }
  function send(k, v){ if (ghost) return; said[k] = v; out = out || {}; out[k] = v; if (timer) return; timer = setTimeout(flush, Math.max(0, last + SEND - Date.now())); }
  function flush(){ timer = 0; if (!live || !out) return; if (!me || cut || again_){ timer = setTimeout(flush, 400); return; } var up = out; out = null; last = Date.now(); N.sent += JSON.stringify(up).length; quiet(mineAt().update(up)); }
  /* a feeling is over in a moment, but whoever comes near later is still to see me sit, dance or fish: what it stood in front of is said once more after it */
  var under = "", underT = 0; function does(l){ clearTimeout(underT); under = LASTS.test(l) ? l : ""; send("d", l); }
  function feels(l){ clearTimeout(underT); if (/^dance/.test(under)) under = ""; send("d", l); if (under) underT = setTimeout(function(){ if (live && said.d === l) send("d", under); }, 2800); }
  N = { sent: 0, clock: 0, get id(){ return me && !ghost ? is(me) : ""; }, /* everybody who is here but doesn't stand there in full, there(id): who they are and roughly where (crowd3d.js draws them) */ crowd: function(there){ return Object.keys(P).filter(function(k){ return F[k] && !H[k] && !(sub[k] && (!there || there(is(k)))); }).map(function(k){ return { id: is(k), a: P[k].avatarId, x: F[k][0], z: F[k][1] }; }); },
    people: function(){ var R = {}; Object.keys(P).forEach(function(k){ R[is(k)] = P[k]; }); return R; }, heard: function(){ return Object.keys(sub).length; }, get cut(){ return cut || !!again_; } /* my line is down, or just coming back */, on: function(){ return live; },
    way: function(m){ send("w", root.TPWay.write(m)); }, act: function(what, at, x){ (what === "feel" || what === "bread" ? feels : does)(what + "|" + Math.round(at).toString(36) + (x !== undefined && x !== "" ? "|" + x : "")); },
    /* a line as it is, for whoever writes his own: how a boat goes ("w", in place of my walk), what somebody fishes ("d") */
    line: function(key, text){ if (key === "d") (/^sing\|/.test(text) ? feels : does)(text); else if (key === "w") send(key, text); else if (key === "v") send(key, text || null); },
    here: function(x, z){ pos = [x, z]; if (ghost || !me || !live || cut || again_) return; if (!told || Math.abs(x - told[0]) > 900 /* into Stamp's hall or out of it: at once, or whoever is there sees me only later */ || (Date.now() - toldAt > FAR_EVERY && Math.hypot(x - told[0], z - told[1]) > FAR_STEP)){ told = pos; toldAt = Date.now(); quiet((shy ? mineAt().child("f") : W.child("f/" + me)).set(txt(pos))); } pick(); },
    alive: function(){ if (!ghost && me && live && !cut && !again_ && Date.now() - stamped > 6 * 60000){ stamped = Date.now(); quiet((shy ? mineAt() : W.child("p/" + me)).child("t").set(TS)); } },
    dress: function(s){ Object.assign(o.seat, s); fit(o.seat); if (!ghost && me && live && !cut && !again_) quiet((shy ? mineAt() : W.child("p/" + me)).update({ a: o.seat.a, l: o.seat.l || null, h: o.seat.h || null, t: TS })); },
    hide: function(name){ o.blocked = o.blocked || {}; o.blocked[name] = true; Object.keys(P).forEach(function(k){ if (P[k].name === name){ if (!shy && !ghost && !U[k]) quiet(W.child("hide/" + k + "/" + me).set(true)); gone(k); } }); },
    friends: function(map){ o.friends = map || {}; if (!ghost && me && live) theirs(); },
    /* how many are heard: none while I doze */
    near: function(n){ near = n == null ? o.near || NEAR : n; pick(); },
    /* whoever races with me is heard all round the track (circuit-race.js): their ids, [] for nobody */
    keep: function(ids){ must = {}; (ids || []).forEach(function(i){ must[i] = 1; }); pick(); },
    leave: function(){ if (!live) return Promise.resolve(); var s = me; stop(); if (!s || ghost) return Promise.resolve(); var p = quiet(shy ? mineAt().remove() : W.update(none(s))); quiet((shy ? mineAt() : W).onDisconnect().cancel()); return p; } };
  function farewell(){ var g = none(me); delete g["mine/" + o.uid]; return quiet(W.onDisconnect().update(g)); }
  function hides(){ if (hid) hid(); H = {}; hid = hear(W.child("hide/" + me), "child_added", function(k){ H[k] = 1; gone(k); }, true); }
  /* ── the line breaks and comes back ── Firebase has cleared my seat by then (that is what my farewell asks for), and nobody sees me any more though I see them all.
     So once the line is there again, and also when my line in the list is gone for any other reason: the same seat again, with where I am and what I last said (how I walk, ride
     or steer). If somebody else sits there by now, on.end "line": the page meets the village afresh */
  function line(){ var at = o.db.ref(".info/connected"), cb = at.on("value", function(s){ if (!live) return; if (s.val() !== true){ cut = true; return; } if (cut){ cut = false; back(); } }); off.push(function(){ at.off("value", cb); if (hid) hid(); hid = null; }); }
  async function back(){
    if (o.sure && !(await o.sure())) return over("line");      // a page that slept: its admin may be a ghost by now, on another device. The page meets the village afresh, as what it is
    if (!live || cut) return; var turn = again_ = ++turns, tWas = tMine, ok = function(){ return live && turn === again_ && !cut; };
    try {
      await (shy ? mineAt() : W).onDisconnect().cancel();      // there and back: after this I have heard what changed while I was away
      if (shy) await new Promise(function(f){ setTimeout(f, 1500); }); if (!ok()) return;      // another page of mine that takes over is away for a moment, too
      var now_ = (await (shy ? mineAt() : W.child("p/" + me)).once("value")).val(), up = {}; if (!ok()) return;
      if (shy){ if ((await W.child("mine/" + o.uid).once("value")).val() != null) return over("tab"); if (!ok()) return; if (now_ && now_.n){ if (tWas && now_.t !== tWas) return over("tab"); up = now_; } else up = { n: o.seat.n, a: o.seat.a }; up.t = TS; up.f = pos ? txt(pos) : "0,9"; if (o.seat.l) up.l = o.seat.l; if (o.seat.h) up.h = o.seat.h; Object.assign(up, said); Object.keys(up).forEach(function(k){ if (up[k] == null) delete up[k]; }); await mineAt().set(up); }
      else { var at = (await W.child("mine/" + o.uid).once("value")).val(); if (at !== me) return over(at == null ? "line" : "tab"); if (now_ && now_.n !== o.seat.n) return over("line"); up = mine(me); delete up["own/" + o.uid]; up["m/" + me] = Object.keys(said).some(function(k){ return said[k] != null; }) ? said : null; await W.update(up); }
      if (!ok()) return; if (shy) quiet(mineAt().onDisconnect().remove()); else { farewell(); hides(); Object.keys(o.blocked || {}).length && W.child("p").once("value").then(function(s){ var A = s.val() || {}; if (live) Object.keys(A).forEach(function(k){ if ((o.blocked || {})[A[k].n]) person(k, A[k]); }); }).catch(function(){}); }
      told = pos; stamped = toldAt = Date.now(); again_ = 0; if (on.back) on.back(N.id);
    } catch(e){ if (ok()) over("line"); }
  }
  function over(why){ me = ""; stop(); if (on.end) on.end(why); }
  /* the friends who are seen by friends only: a line of each about where they are tells that they are there at all; everything else once they are near */
  function theirs(){
    var F0 = o.friends || {}; Object.keys(far).forEach(function(u){ if (!F0[u]){ far[u](); delete far[u]; gone(own(u)); } });
    Object.keys(F0).forEach(function(u){ if (far[u] || u === o.uid) return; var k = own(u), at = W.child("own/" + u + "/f"), cb = at.on("value", function(s){ if (!live) return; if (s.val() == null){ left(k); if (!gap[k]) delete F[k]; return; } U[k] = u; spot(k, s.val()); clearTimeout(gap[k]); delete gap[k]; if (P[k]) return; W.child("own/" + u).once("value").then(function(v){ if (live && far[u] && v.val()) person(k, v.val()); }).catch(function(){}); }, function(){ delete far[u]; }); far[u] = function(){ at.off("value", cb); }; });
  }
  /* seen by friends only: a seat of mine from before is given back, and another page of mine that is seen this way hears that it is over (its line is gone for a moment) */
  async function shyly(){
    var had = (await W.child("mine/" + o.uid).once("value")).val(), at = W.child("own/" + o.uid), up = had == null ? {} : none(String(had)); up["own/" + o.uid] = null; await W.update(up); if (!live) return;
    var v = { n: o.seat.n, a: o.seat.a, t: TS, f: pos ? txt(pos) : "0,9" }; if (o.seat.l) v.l = o.seat.l; if (o.seat.h) v.h = o.seat.h; await at.set(v); if (!live) return quiet(at.remove());
    me = own(o.uid); stamped = Date.now(); told = pos; toldAt = Date.now(); quiet(at.onDisconnect().remove()); line();
    off.push(hear(W.child("f"), "child_added", spot), hear(W.child("f"), "child_changed", spot), hear(W.child("p"), "child_added", person), hear(W.child("p"), "child_changed", person), hear(W.child("p"), "child_removed", left));
    off.push((function(){ var t = at.child("n"), cb = t.on("value", function(v){ if (live && !cut && !again_ && v.val() == null) back(); }); return function(){ t.off("value", cb); }; })());
    off.push((function(){ var t = at.child("t"), cb = t.on("value", function(v){ if (v.val()) tMine = v.val(); }); return function(){ t.off("value", cb); }; })());
    theirs(); N.clock = setInterval(pick, 4000); count(); if (on.seated) on.seated(N.id);
  }
  /* a ghost: what stood of mine is taken away (another page of mine hears that it is over), and then only ears */
  async function unseen(){
    var had = (await W.child("mine/" + o.uid).once("value")).val(), up = had == null ? {} : none(String(had)); if (had != null || (await W.child("own/" + o.uid).once("value")).val() != null){ up["own/" + o.uid] = null; await W.update(up); } if (!live) return;
    me = "ghost"; off.push(hear(W.child("f"), "child_added", spot), hear(W.child("f"), "child_changed", spot), hear(W.child("p"), "child_added", person), hear(W.child("p"), "child_changed", person), hear(W.child("p"), "child_removed", left));
    N.clock = setInterval(pick, 4000); count(); if (on.seated) on.seated("");
  }
  (async function(){
    try {
      if (ghost) return await unseen(); if (o.sure && !(await o.sure())) return over("unsure"); if (!live) return; if (shy){ try { await shyly(); } catch(e){ if (!live) return; await mend(); await shyly(); } return redress(); } var s = await sit(); if (!live){ if (/^\d+$/.test(s)) quiet(W.update(none(s))); return; } if (s === "refused" || s === "full") return lone(s); me = s; stamped = Date.now(); told = pos; toldAt = Date.now(); farewell();      // the note of my seat stays: Firebase looks at each line of such a farewell alone, and that one only goes together with the seat
      off.push(hear(W.child("f"), "child_added", spot), hear(W.child("f"), "child_changed", spot), hear(W.child("p"), "child_added", person), hear(W.child("p"), "child_changed", person), hear(W.child("p"), "child_removed", function(k){ if (k !== me) return left(k); if (!cut && !again_) back(); })); hides(); line(); theirs();
      off.push((function(){ var at = W.child("mine/" + o.uid), cb = at.on("value", function(v){ if (live && v.val() !== s){ me = ""; stop(); if (on.end) on.end(v.val() == null ? "out" : "tab"); } }); return function(){ at.off("value", cb); }; })());
      N.clock = setInterval(pick, 4000); count(); redress(); if (on.seated) on.seated(N.id);
    } catch(e){ lone("refused"); }
  })();
  function spot(k, v){ var a = String(v).split(","); if (!isFinite(+a[0]) || !isFinite(+a[1])) return; var was = F[k]; F[k] = [+a[0], +a[1]]; if (was && Math.abs(was[0] - F[k][0]) > 900) pick(); /* through the door of Stamp's hall: whoever is on that side sees it at once */ }
  return N;
}
root.TPSquareNet = { join: join, own: own, SEATS: SEATS };
if (typeof module !== "undefined") module.exports = root.TPSquareNet;
})(typeof window !== "undefined" ? window : globalThis);
