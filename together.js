/* together.js — v2.692.0 · several people in one place, live: what goes over the wire
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "a way for users to see each other and interact with each other like a visit a friend". A friend's garage uses it
   (visit-live.js), and so can any other place. Who stands where is told by together-core.js, drawn by together3d.js or together2d.js.

     rooms/CODE = { game: "visit", hostId, status: "lobby", createdAt,
                    players: { ID: { name, uid, avatarId, look, isHost, online, offlineSince, joinedAt, tab } },
                    m:  { ID: { w: a line of TPWay, d: what they do, "wave|time|with whom" } },
                    go: { by, name, game, ts, yes: { ID: true }, code },      let's play that: the activity's own code comes last
                    shot: { by, id, ts, data, pic, yes: { ID: true }, keep: { ID: "ask" or true or false } } }      let's step into that photo; who is in it has its id in their seat (mem);
                    out in a seat: they are on their way out of the door, into the village (way-out.js)
   It is the games' own kind of room, so the rules in force hold for it as they are: read by whoever is signed in and knows the code, written by
   whoever has a seat in it. It takes none of the 100 places of its own, because the page's one line carries it.

     var N = TPTogether.join({ ref, me, seat, host, on: {
          in(id, seat), seat(id, seat), out(id, why), way(id, m), act(id, what, at, x), go(go), shot(s), away(id, since), end(why) } })
        why somebody is gone: "left" or "lost"; why it is over: "closed" the host shut it, "lost" the host's line, "put" the host showed me out,
        "tab" I sit in it on another page now
     N.way(m)   N.act(what, at, x)   N.set(fields of my seat)   N.go(o) .yes() .no()   N.out(id)   N.leave(close)   N.people()   N.on()   N.sent
   Nobody trusts what comes: names are cut, lines are read by TPWay.read, an act has to be one we know.
   Costs (measured, 13pages/friends-together/BASE.md): one walk is one write of about forty letters. */
(function(root){
"use strict";
var GONE = 45000, SEND = 180, SHOT = 90000, ACTS = /^(wave|dance|five|ask|say|photo|cheer|sit|again)$/;
var CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function code(){ var a = new Uint32Array(6), s = ""; root.crypto.getRandomValues(a); for (var i = 0; i < 6; i++) s += CHARS[a[i] % CHARS.length]; return s; }
function now(){ return typeof RRG === "undefined" ? Date.now() : RRG.serverNow() || Date.now(); }
function quiet(p){ if (p && p.catch) p.catch(function(){}); return p; }
/* who sits there, as far as a page may believe it */
function clean(id, p){
  if (!p || typeof p !== "object" || typeof p.name !== "string") return null;
  return { id: id, name: p.name.slice(0, 40), avatarId: String(p.avatarId || "").slice(0, 40), look: p.look && typeof p.look === "object" ? p.look : null, host: p.isHost === true, online: p.online !== false, since: +p.offlineSince || 0, joinedAt: +p.joinedAt || 0, tab: p.tab || "", out: p.out === true, mem: /^[a-z2-7]{12}$/.test(p.mem || "") ? p.mem : "" };
}
function act(s){ var a = typeof s === "string" && s.length < 90 ? s.split("|") : [], t = parseInt(a[1], 36); return a.length >= 2 && ACTS.test(a[0]) && isFinite(t) ? { what: a[0], at: t, x: a[2] || "" } : null; }
function shot(s){ if (!s || typeof s !== "object" || typeof s.by !== "string" || typeof s.data !== "string" || s.data.length > SHOT || !/^[a-z2-7]{12}$/.test(s.id || "") || !isFinite(s.ts)) return null; var pic = typeof s.pic === "string" && s.pic.length < 40000 && /^data:image\/jpeg;base64,[A-Za-z0-9+\/]+={0,2}$/.test(s.pic) ? s.pic : ""; return { by: s.by, ts: +s.ts, id: s.id, data: s.data, pic: pic, yes: s.yes && typeof s.yes === "object" ? s.yes : {}, keep: s.keep && typeof s.keep === "object" ? s.keep : {} }; }
function join(o){
  var ref = o.ref, me = o.me, on = o.on, S = {}, off = [], live = true, tab = Math.random().toString(36).slice(2, 10), out = null, timer = 0, last = 0, clock = 0, drop = null, host = o.host || "", N;
  function hear(at, type, f){ var cb = at.on(type, f, function(){ if (live && type === "value") end("closed"); }); off.push(function(){ at.off(type, cb); }); }
  function end(why){ if (!live) return; stop(); on.end(why); }
  function stop(){ live = false; clearTimeout(timer); clearInterval(clock); off.splice(0).forEach(function(f){ f(); }); }
  function call(f){ if (on[f]) on[f].apply(on, [].slice.call(arguments, 1)); }
  // written in one go, at most five times a second; what is newer replaces what waits
  function send(k, v){ out = out || {}; out[k] = v; if (timer) return; timer = setTimeout(flush, Math.max(0, last + SEND - Date.now())); }
  function flush(){ timer = 0; if (!live || !out) return; var up = out; out = null; last = Date.now(); N.sent += JSON.stringify(up).length; quiet(ref.child("m/" + me).update(up)); }
  function mine(){ return Object.assign({}, o.seat, { uid: me, isHost: host === me, online: true, offlineSince: null, tab: tab }); }
  // a line that breaks marks the seat; the host alone in the place takes the whole of it along
  function mind(){ var alone = host === me && Object.keys(S).filter(function(k){ return k !== me; }).length === 0, want = alone ? "all" : "seat"; if (drop === want) return; drop = want; var seat = ref.child("players/" + me); quiet(ref.onDisconnect().cancel().then(function(){ return alone ? ref.onDisconnect().remove() : seat.onDisconnect().update({ online: false, offlineSince: firebase.database.ServerValue.TIMESTAMP }); })); }
  function seated(id, raw){
    var p = clean(id, raw); if (!p) return; var was = S[id]; S[id] = p;
    if (id === me){ if (raw.tab && raw.tab !== tab) return end("tab"); if (raw.online === false && N.up) quiet(ref.child("players/" + me).update({ online: true, offlineSince: null })); }
    if (!was) call("in", id, p); else call("seat", id, p, was);
    if (id !== me && (!was || was.online !== p.online)) call("away", id, p.online ? 0 : p.since || now()); mind();
  }
  function unseated(id, why){ if (!S[id]) return; delete S[id]; if (id === me) return end("put"); call("out", id, why || "left"); mind(); }
  N = { sent: 0, up: true, me: me, tab: tab, people: function(){ return S; }, on: function(){ return live; }, host: function(){ return host; },
    way: function(m){ send("w", TPWay.write(m)); }, act: function(what, at, x){ send("d", what + "|" + Math.round(at).toString(36) + (x ? "|" + x : "")); },
    set: function(f){ Object.assign(o.seat, f); quiet(ref.child("players/" + me).update(f)); },
    go: function(g){ return quiet(ref.child("go").set(g ? Object.assign({ by: me, ts: now() }, g) : null)); }, yes: function(){ return quiet(ref.child("go/yes/" + me).set(true)); }, no: function(){ return quiet(ref.child("go/yes/" + me).set(false)); },
    // a photo to step into together (photo-in.js): its recipe as one line, who comes along, who would like to keep it
    shot: function(s){ return quiet(ref.child("shot").set(Object.assign({ by: me, ts: now() }, s))); }, along: function(yes){ return quiet(ref.child("shot/yes/" + me).set(yes)); }, keep: function(id, v){ return quiet(ref.child("shot/keep/" + id).set(v)); },
    out: function(id){ var up = {}; up["players/" + id] = null; up["m/" + id] = null; return quiet(ref.update(up)); },
    leave: function(close){      // all of it sent at once, and the note for a lost line taken back last: a page that is closing may not hear an answer any more
      if (!live) return Promise.resolve(); stop(); var p, me_ = ref.child("players/" + me), up = {};
      if (host === me && close !== false) p = quiet(ref.remove()); else { up["m/" + me] = null; quiet(ref.update(up)); p = quiet(me_.remove()); }
      quiet(me_.onDisconnect().cancel()); quiet(ref.onDisconnect().cancel()); return p; }
  };
  // my seat first: only who sits may write
  var sit = function(){ return ref.child("players/" + me).update(mine()); };
  N.ready = (o.make ? sit() : ref.child("hostId").once("value").then(function(s){ host = s.val() || ""; if (!host) throw new Error("closed"); return sit(); })).then(function(){
    if (!live) return N; var P = ref.child("players"), M = ref.child("m");
    hear(ref.child("hostId"), "value", function(s){ if (!s.exists()) end("closed"); else host = s.val(); });
    hear(P, "child_added", function(s){ seated(s.key, s.val()); }); hear(P, "child_changed", function(s){ if (live) seated(s.key, s.val()); }); hear(P, "child_removed", function(s){ if (live) unseated(s.key); });
    var told = function(s){ if (!live || s.key === me) return; var v = s.val() || {}, m = TPWay.read(v.w), a = act(v.d), w = told[s.key] || (told[s.key] = {}); if (m && w.w !== v.w){ w.w = v.w; call("way", s.key, m); } if (a && w.d !== v.d){ w.d = v.d; if (now() - a.at < 12000 || a.what === "dance") call("act", s.key, a.what, a.at, a.x); } };
    hear(M, "child_added", told); hear(M, "child_changed", told); hear(M, "child_removed", function(s){ delete told[s.key]; });
    hear(ref.child("go"), "value", function(s){ var g = s.val(); call("go", g && typeof g === "object" && /^[a-z]{1,20}$/.test(g.game || "") && now() - g.ts < 180000 ? g : null); });
    hear(ref.child("shot"), "value", function(s){ call("shot", shot(s.val())); });
    // the line: back again, my seat says so; somebody away too long is let go by the host, and a host away too long ends it
    var info = ref.root.child(".info/connected"), first = true; hear(info, "value", function(s){ var up = s.val() === true; if (up && !N.up){ drop = null; ref.child("hostId").once("value").then(function(h){ if (!live) return; if (!h.exists()) return end("closed"); quiet(sit()); mind(); }).catch(function(){}); } if (first && !up){ first = false; return; } first = false; N.up = up; call("line", up); });
    clock = setInterval(function(){ var t = now(); Object.keys(S).forEach(function(id){ var p = S[id]; if (id === me || p.online || !p.since || t - p.since < GONE) return; if (id === host){ if (N.up) end("lost"); } else if (host === me){ N.out(id); } }); }, 3000);
    return N;
  });
  return N;
}
/* a new place with me as its host */
async function make(db, me, seat, more){
  for (var i = 0; i < 6; i++){
    var c = code(), ref = db.ref("rooms/" + c), room = Object.assign({ createdAt: Date.now(), hostId: me, status: "lobby", players: {} }, more); room.players[me] = Object.assign({}, seat, { uid: me, isHost: true, online: true });
    var r = await ref.transaction(function(cur){ return cur === null ? room : undefined; }, undefined, false); if (r && r.committed) return { code: c, ref: ref };
  }
  throw new Error("no code");
}
root.TPTogether = { join: join, make: make, act: act, clean: clean, shot: shot, SHOT: SHOT, GONE: GONE };
})(typeof window !== "undefined" ? window : globalThis);
