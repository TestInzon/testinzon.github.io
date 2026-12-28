/* tree-net.js · the village's tree: what goes over the wire
   ─────────────────────────────────────────────────────────────────
   One tree for everybody (tree-core.js), so nobody may set its number: Firebase itself only lets it rise by one, together with the verse and the line in the list
   (the rules: 13pages/friends-together/RULES.md, "The village's shared trees").
     tree/n   waterings since the first day        tree/g   how many trees are complete       tree/c   how many different verses the growing one has had
     tree/had/G/V = true                            which verses, for the tree G
     tree/by/UID = { t, l, k, v: { V: when } }      when I last watered, with which verse and which line; each verse again after 20 hours. Only its owner reads it
     tree/log/ID = { t, v, a, n }                   the list: when, which verse, which character, and the name, for whoever wants it there; neither for somebody who hides. Accounts read it
     var N = TPTreeNet.open({ db, uid(), me() → { a, n }, clock(), on: { count(n, g, c), log(list), had({ V: 1 }) }, live() })
     N.go()            listen (with an account and a place in the village), or only look once. Again whenever that has changed
     N.watch(on)       the list, and which verses are there: only while somebody stands near or has the card open
     N.water(V)        → Promise of { ok, first: nobody had said it for this tree, why: "guest", "line", "again" }; kept on this device until it has arrived
     N.may(V)          may I water with it now?         N.n, N.g, N.c, N.had, N.known        N.end()
   Two who water in the same moment both count: whoever comes second is refused, looks again and tries once more. */
(function(root){
"use strict";
var SHOWN = 20, KEEP = "tp_tree_due|", WEEK = 7 * 864e5;
function list(v){ var o = {}; if (Array.isArray(v)) v.forEach(function(x, i){ if (x) o[i] = 1; }); else Object.keys(v || {}).forEach(function(k){ o[k] = 1; }); return o; }
function wait(ms){ return new Promise(function(ok){ setTimeout(ok, ms); }); }
function open(o){
  var K = root.TPTreeCore, T = o.db.ref("tree"), off = [], logOff = null, live = false, dead = false, mine = null, mineOf = "", near = false, busy = Promise.resolve(), sending = false, timer = 0, N;
  function call(f, a, b, c){ if (!dead && o.on[f]) o.on[f](a, b, c); }
  /* a plain web request: it takes none of the hundred places */
  async function look(path){ var u = new URL(T.child(path).toString()); u.pathname += ".json"; return fetch(u.href).then(function(r){ if (!r.ok) throw Error(r.status); return r.json(); }); }
  function told(){ if (N.known) call("count", N.n, N.g, N.c); }
  function hears(k){ var at = T.child(k), cb = at.on("value", function(s){ var g = N.g; N[k] = Math.max(0, +s.val() || 0); N.got[k] = 1; N.known = !!(N.got.n && N.got.g && N.got.c); if (k === "g" && g !== N.g){ N.had = {}; N.knows = false; } if (k !== "n" && near && s.val() !== null) late(); told(); }, function(){}); off.push(function(){ at.off("value", cb); }); }
  function go(){
    var want = !!o.live(); if (dead) return; if (mineOf !== (o.uid() || "")){ mine = null; mineOf = o.uid() || ""; } if (want && !live){ live = true; ["n", "g", "c"].forEach(hears); hand(); } if (!want && live){ live = false; off.splice(0).forEach(function(f){ f(); }); }
    if (!live) return once(); watch(near);
  }
  function once(){ return Promise.all([look("n"), look("g"), look("c")]).then(function(v){ if (dead || live) return; N.n = +v[0] || 0; N.g = +v[1] || 0; N.c = +v[2] || 0; N.known = true; told(); }).catch(function(){}); }
  function had(){ var g = N.g; if (g >= K.TREES || dead) return Promise.resolve(N.had); return (live ? T.child("had/" + g).once("value").then(function(s){ return s.val(); }) : look("had/" + g)).then(function(v){ if (g !== N.g) return had(); N.had = list(v); N.knows = true; call("had", N.had); return N.had; }).catch(function(){ return N.had; }); }
  var lateT = 0; function late(){ if (lateT || dead) return; lateT = setTimeout(function(){ lateT = 0; if (near && Object.keys(N.had).length !== N.c) had(); }, 1200); }      // somebody said a new one: which, and not more often than that
  function watch(on){
    near = !!on; clearInterval(timer); if (near){ had(); if (!live) timer = setInterval(function(){ if (!document.hidden) once(); }, 30000); }
    if (near && live && !logOff){ var q = T.child("log").orderByChild("t").limitToLast(SHOWN), cb = q.on("value", function(s){ var L = []; s.forEach(function(e){ var x = e.val() || {}; if (K.ref(x.v)) L.push({ id: e.key, t: +x.t || 0, v: String(x.v), a: String(x.a || ""), n: x.n ? String(x.n).slice(0, 20) : "" }); }); L.reverse(); N.log = L; call("log", L); }, function(){}); logOff = function(){ q.off("value", cb); }; }
    if ((!near || !live) && logOff){ logOff(); logOff = null; }
  }
  /* ── my own verses ── read once, then kept up here */
  function own(){ var u = o.uid(); if (!u) return Promise.resolve({ v: {} }); if (mine) return Promise.resolve(mine); return T.child("by/" + u).once("value").then(function(s){ var x = s.val() || {}, v = {}; if (Array.isArray(x.v)) x.v.forEach(function(t, i){ if (t) v[i] = +t; }); else Object.keys(x.v || {}).forEach(function(k){ v[k] = +x.v[k]; }); return mine = { t: +x.t || 0, v: v }; }); }
  function may(V){ return !mine || K.again(mine.v[V], o.clock()); }
  function due(L){ try { var k = KEEP + (o.uid() || ""); if (L === undefined) return JSON.parse(localStorage.getItem(k) || "[]") || []; if (L.length) localStorage.setItem(k, JSON.stringify(L)); else localStorage.removeItem(k); } catch(e){} return []; }
  function refused(e){ return /denied/i.test(String(e && (e.code || e.message))); }
  /* one watering, as the rules want it: everything together or nothing */
  async function pour(V){
    var u = o.uid(), TS = root.firebase.database.ServerValue.TIMESTAMP, UP = root.firebase.database.ServerValue.increment(1); if (!u) return { why: "guest" };
    for (var i = 0; i < 9; i++){
      var m = await own(), rest = m.t + K.REST + 300 - o.clock(); if (!K.again(m.v[V], o.clock())) return { why: "again" }; if (rest > 0) await wait(Math.min(rest, K.REST + 300));
      var s = await Promise.all([T.child("g").once("value"), T.child("c").once("value"), T.child("n").once("value")]), g = +s[0].val() || 0, c = +s[1].val() || 0, n = +s[2].val() || 0;
      if (g < K.TREES && K.now(n, g, c).next){ await T.update({ g: g + 1, c: 0 }).catch(function(){}); continue; }      // the tree is complete: the next one begins with this verse
      var said = g >= K.TREES || !!(await T.child("had/" + g + "/" + V).once("value")).val(), id = T.child("log").push().key, me = o.me(), up = {}, B = "by/" + u + "/";
      up.n = UP; up[B + "t"] = TS; up[B + "l"] = String(V); up[B + "k"] = id; up[B + "v/" + V] = TS; up["log/" + id] = { t: TS, v: String(V) }; if (me.a) up["log/" + id].a = me.a; if (me.n) up["log/" + id].n = me.n; if (!said){ up["had/" + g + "/" + V] = true; up.c = UP; }
      try { await T.update(up); if (mine){ mine.t = o.clock(); mine.v[V] = mine.t; } N.had[V] = 1; if (Math.random() < .05) tidy(); return { ok: true, first: !said, id: id }; }
      catch(e){ if (!refused(e)) throw e; mine = null; await wait(60 + Math.random() * 180 * (i + 1)); }
    }
    return { why: "line" };
  }
  /* what waits on this device is handed in one after the other. Whether one has arrived already the 20 hours say, so nothing counts twice */
  function hand(){
    if (sending || !o.uid() || !live) return busy; var L = due(); if (!L.length) return busy; sending = true; var u = o.uid();
    return busy = pour(L[0].v).then(function(r){ sending = false; if (o.uid() === u && (r.ok || r.why === "again")){ due(due().filter(function(e){ return e.v !== L[0].v; })); setTimeout(hand, 0); } }, function(){ sending = false; });
  }
  function water(V){
    V = String(V); if (!o.uid()) return Promise.resolve({ why: "guest" }); due(due().filter(function(e){ return e.v !== V; }).concat({ v: V, t: Date.now() })); if (!live) return Promise.resolve({ why: "line" });
    var u = o.uid(), after = sending ? busy : Promise.resolve(), p = after.then(function(){ sending = true; return pour(V); }).then(function(r){ sending = false; if (o.uid() === u && (r.ok || r.why === "again")) due(due().filter(function(e){ return e.v !== V; })); return r; }, function(){ sending = false; return { why: "line" }; });
    busy = p; return p;
  }
  /* a line older than a week goes, now and then, by whoever waters: the list never grows for ever */
  function tidy(){ var old = o.clock() - WEEK - 6e4; T.child("log").orderByChild("t").endAt(old).limitToFirst(10).once("value").then(function(s){ var up = {}; s.forEach(function(e){ if ((e.val() || {}).t <= old) up[e.key] = null; }); if (Object.keys(up).length) return T.child("log").update(up); }).catch(function(){}); }
  function back(){ setTimeout(hand, 1500); } root.addEventListener("online", back);
  N = { n: 0, g: 0, c: 0, had: {}, log: [], got: {}, known: false, knows: false, go: go, watch: watch, water: water, may: may, own: own, verses: had, get live(){ return live; }, waits: function(){ return due().length; },
    end: function(){ dead = true; clearInterval(timer); root.removeEventListener("online", back); off.splice(0).forEach(function(f){ f(); }); if (logOff) logOff(); logOff = null; } };
  return N;
}
root.TPTreeNet = { open: open, list: list };
if (typeof module !== "undefined") module.exports = root.TPTreeNet;
})(typeof window !== "undefined" ? window : globalThis);
