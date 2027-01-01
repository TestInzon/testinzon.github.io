/* field-net.js · the field everybody grows: what goes over the wire
   ─────────────────────────────────────────────────────────────────
   The owner, 2 Jan 2027, to "one shared field that everyone grows": "maybe let others see it. but you can also see a marker on the ones you planted so you can continue it? and others can see who planted or watered which one".
     field/s/N = 1 … 5                how far bed N has grown (N: the verse's number, 5:9 is 91). Everybody reads it, guests too: about 3 KB for the whole field
     field/w/N = { p, w, t, d, n }    who planted it, who watered it last ("" for whoever stays unnamed), when, when it last grew, how many times. Accounts read it, one bed at a time
     field/by/UID = { t }             when I last watered: one watering in four seconds
   Names aren't kept there, only whose account it was: whoever takes a new name has it on their beds too, and whoever goes is "somebody".
   Firebase itself (the rules: 13pages/friends-together/world/harvest/rules) lets a bed grow by one step, at most once in 20 hours, and only together with the line of who did it. Nothing gets smaller.
     var N = TPFieldNet.open({ db, uid(), named(), clock(), live(), on(L) })      on(L): beds (numbers) that have another stage now, or null for all
     N.near(yes)       somebody stands in the field: listen (with an account), or look now and then (a guest)       N.s { N: stage }       N.known      N.off  Firebase doesn't know the field: everybody has their own, as before
     N.water(N)        → Promise of { ok, sown, grew, why: "guest", "line", "off" }; kept on this device until it has arrived
     N.who(N)          → Promise of null or { p, w, t, n }      p, w: null, or { me, name, avatarId }, name "" for somebody unnamed or gone
     N.watch(N, f)     the same for the bed one stands at, again whenever it changes; N.watch(0) ends it
     N.end()
   Two at one bed in the same moment both count: whoever comes second is refused, looks again and tries once more. Checked by tests/check-v2-field.js and tests/field.mjs. */
(function(root){
"use strict";
var KEEP = "tp_field_due|", REST = 4000, LOOK = 45000, WEEK = 7 * 864e5;
function wait(ms){ return new Promise(function(ok){ setTimeout(ok, ms); }); }
function stages(v){ var o = {}; if (v && typeof v === "object") Object.keys(v).forEach(function(n){ var s = +v[n]; if (+n >= 1 && +n <= 404 && s >= 1) o[n] = Math.min(5, s); }); return o; }
function open(o){
  var C = root.TPFieldCore, T = o.db.ref("field"), N, dead = false, here = false, off = null, timer = 0, trying = false, sending = false, busy = Promise.resolve(), mine = 0, people = {}, eye = null;
  /* an account asks on the line it has anyway; a guest with a plain web request, which takes none of the hundred places */
  async function look(){
    if (o.live()) try { return (await T.child("s").once("value")).val(); } catch(e){ if (refused(e)) N.off = true; throw e; }
    var u = new URL(T.child("s").toString()); u.pathname += ".json"; return fetch(u.href).then(function(r){ if (r.status === 401 || r.status === 403) N.off = true; if (!r.ok) throw Error(r.status); return r.json(); });
  }
  function told(v){ if (dead) return; var was = N.s, now = stages(v), first = !N.known, L = Object.keys(Object.assign({}, was, now)).filter(function(n){ return was[n] !== now[n]; }); N.s = now; N.known = true; if (first) o.on(null); else if (L.length) o.on(L); }
  function near(yes){
    if (dead || N.off) return; yes = !!yes; if (yes === here && !!off === (yes && N.known && !!o.live())) return; here = yes;
    if (!here){ if (off) off(); off = null; clearInterval(timer); timer = 0; return; }
    if (!N.known){ if (trying) return; trying = true; look().then(function(v){ trying = false; told(v); go(); }, function(){ trying = false; if (!N.off && !dead) setTimeout(function(){ if (here && !N.known){ here = false; near(true); } }, 15000); }); return; } go();
  }
  function go(){
    if (dead || !here) return; if (o.live()){ clearInterval(timer); timer = 0; if (!off){ var at = T.child("s"), cb = at.on("value", function(s){ told(s.val()); }, function(){ off = null; }); off = function(){ at.off("value", cb); }; } hand(); }
    else if (!timer) timer = setInterval(function(){ if (!document.hidden) look().then(told, function(){}); }, LOOK);
  }
  /* ── who ── */
  function person(u){ if (u === o.uid()) return Promise.resolve({ me: true, uid: u, name: "", avatarId: "" }); if (!u) return Promise.resolve({ name: "", avatarId: "" }); var P = o.db.ref("users/" + u + "/profile");
    return people[u] || (people[u] = Promise.all([P.child("username").once("value"), P.child("avatarId").once("value")]).then(function(v){ return { uid: u, name: String(v[0].val() || "").slice(0, 20), avatarId: String(v[1].val() || "") }; }, function(){ delete people[u]; return { name: "", avatarId: "" }; })); }
  function names(x){ if (!x) return null; return Promise.all([person(x.p), x.w === undefined ? null : person(x.w)]).then(function(L){ return { p: L[0], w: L[1], t: +x.t || 0, n: +x.n || 0 }; }); }
  function who(n){ if (N.off || !o.uid()) return Promise.resolve(null); return T.child("w/" + n).once("value").then(function(s){ return names(s.val()); }).catch(function(){ return null; }); }
  /* the bed one stands at: whoever waters it beside me is on its sign at once. 0: none */
  function watch(n, f){ if (eye) eye(); eye = null; if (!n || dead || N.off || !o.uid()) return; var at = T.child("w/" + n), gone = false, cb = at.on("value", function(s){ Promise.resolve(names(s.val())).then(function(w){ if (!gone && !dead) f(w); }); }, function(){}); eye = function(){ gone = true; at.off("value", cb); }; }
  /* ── watering ── */
  function due(L){ try { var k = KEEP + (o.uid() || ""); if (L === undefined) return (JSON.parse(localStorage.getItem(k) || "[]") || []).filter(function(e){ return e && e.n && Date.now() - e.t < WEEK; }); if (L.length) localStorage.setItem(k, JSON.stringify(L.slice(-40))); else localStorage.removeItem(k); } catch(e){} return []; }
  function refused(e){ return /denied/i.test(String(e && (e.code || e.message))); }
  async function pour(n){
    var u = o.uid(), TS = root.firebase.database.ServerValue.TIMESTAMP; if (!u) return { why: "guest" };
    for (var i = 0; i < 12; i++){
      var rest = mine + REST + 300 - o.clock(); if (rest > 0) await wait(Math.min(rest, REST + 300)); if (dead) return { why: "line" };
      var v = await Promise.all([T.child("s/" + n).once("value"), T.child("w/" + n).once("value")]), x = C.pour(n, +v[0].val() || 0, v[1].val(), u, !!o.named(), o.clock(), TS);
      try { await T.update(x.up); mine = o.clock(); if (x.grew && N.known && (N.s[n] || 0) < x.s){ N.s[n] = x.s; o.on([n]); } return { ok: true, sown: x.sown, grew: x.grew }; }
      catch(e){ if (!refused(e)) throw e; if (i === 3){ var t = await T.child("by/" + u + "/t").once("value"); mine = Math.max(mine, +t.val() || 0); } await wait(40 + Math.random() * 160 * (i + 1)); }
    }
    return { why: "line" };
  }
  function done(n){ due(due().filter(function(e){ return e.n !== n; })); }
  /* what waits on this device is handed in one after the other */
  function hand(){ if (dead || sending || N.off || !o.uid() || !o.live()) return; var L = due(); if (L.length) water(L[0].n, true).then(function(r){ if (r.ok) setTimeout(hand, 0); }); }
  function water(n, kept){
    n = +n; if (!o.uid()) return Promise.resolve({ why: "guest" }); if (N.off) return Promise.resolve({ why: "off" }); var u = o.uid(); if (!kept) due(due().filter(function(e){ return e.n !== n; }).concat({ n: n, t: Date.now() })); if (!o.live()) return Promise.resolve({ why: "line" });
    return busy = busy.then(function(){ if (o.uid() !== u) return { why: "line" }; sending = true; return pour(n); }).then(function(r){ sending = false; if (o.uid() === u && r.ok) done(n); return r; }, function(){ sending = false; return { why: "line" }; });
  }
  function back(){ setTimeout(hand, 1500); } root.addEventListener("online", back);
  return N = { s: {}, known: false, off: false, near: near, water: water, who: who, watch: watch, waits: function(){ return due().length; }, forget: function(){ mine = 0; watch(0); var h = here; near(false); if (h) near(true); },
    end: function(){ dead = true; if (eye) eye(); eye = null; clearInterval(timer); if (off) off(); off = null; root.removeEventListener("online", back); } };
}
root.TPFieldNet = { open: open, stages: stages }; if (typeof module !== "undefined") module.exports = root.TPFieldNet;
})(typeof window !== "undefined" ? window : globalThis);
