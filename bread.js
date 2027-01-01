/* bread.js · a loaf of bread from every harvested verse, to be broken with somebody
   ─────────────────────────────────────────────────────────────────
   The owner, 2 Jan 2027, to the idea "turn sheaves into bread to share": "yes", and "what would the bread do": a verse harvested in Harvest Field (field.js) makes one loaf. Shared with somebody who is near,
   anywhere in 13 Universe, it energises both for a day, as a rest at a campfire does (energy.js; never more than that), and the other one reads the verse it came from. One loaf a harvest.
     TPBread.core      without a page: tests/check-v2-bread.js
     var D = TPBread.open({ V, B, near, host, ver, me, id(), lang(), clock(), play(name, o), calm, people(), may(), send(x), turn(id), lit(id), thank(id), gone(k) })      square.js
        me      how the page calls oneself ("me")      id()  how the others call me, "" while nobody sees me (hidden, a ghost, no line): then nothing can be shared
        send(x) the act over the wire                  lit(id)  energise somebody, on every screen by itself (energy.js, E.lit)            thank(id)  the feeling "Thanks" to them
     D.bake("5:9")    a verse was harvested      D.give(id)      D.heard(from, x, at)  somebody's act "bread" (x = "s12:91": for whom, which verse)      D.can(id)      D.n  how many loaves      D.step(dt)      D.end()
   KEPT: users/UID/bread/N = when it was harvested, N the verse's number (tree-core.js counts the same way), until it is shared. Only with an account: whoever plays as a guest meets nobody.
   OVER THE WIRE: one act like a feeling, about twenty letters; no new rule, no new connection. */
(function(root){
"use strict";
var NEAR = 4 /* metres: as far as an arm and a friend's arm, and a small toss */, BREAK = 950, EAT = 2400 /* ms after the act: it breaks; it is eaten, and both light up */;
var COUNT = [20, 29, 22, 11, 14, 17, 17, 13, 21, 11, 19, 17, 18, 20, 8, 21, 18, 24, 21, 15, 27, 21];
function no(k){ var m = /^(\d+):(\d+)$/.exec(k || ""); if (!m || !(+m[2] >= 1) || !(+m[2] <= COUNT[m[1] - 1])) return 0; for (var i = 0, n = +m[2]; i < m[1] - 1; i++) n += COUNT[i]; return n; }
function ref(n){ n = +n; if (!(n >= 1 && n <= 404) || n % 1) return ""; for (var i = 0; i < 22; i++){ if (n <= COUNT[i]) return i + 1 + ":" + n; n -= COUNT[i]; } return ""; }
/* "s12:91" → { to: "s12", k: "5:10" }, or null */
function read(x){ var m = /^([a-z0-9]{1,12}):(\d{1,3})$/.exec(String(x || "")), k = m && ref(m[2]); return k ? { to: m[1], k: k } : null; }
/* what the account holds, the oldest loaf first. Firebase gives back a list when the numbers are small */
function loaves(v){ var L = []; if (v && typeof v === "object") Object.keys(v).forEach(function(n){ if (ref(n) && +v[n] > 0) L.push({ k: ref(n), t: +v[n] }); }); return L.sort(function(a, b){ return a.t - b.t || no(a.k) - no(b.k); }); }
var core = { no: no, ref: ref, read: read, loaves: loaves, NEAR: NEAR };
var W = {
  word: ["Share bread", "빵 나누기"], bag: ["Bread to share", "나눌 빵"],
  made: ["{r} gives a loaf of bread. Share it, and you’re both energised for a day.", "{r} 말씀으로 빵이 생겼어요. 나누면 둘 다 하루 동안 기운이 나요."],
  hint: ["You have bread. Share it with somebody near you.", "빵이 있어요. 가까이 있는 사람과 나눠 보세요."],
  gave: ["You shared bread with {name}", "{name}님과 빵을 나눴어요"], got: ["{name} shared bread with you", "{name}님이 빵을 나눠 줬어요"],
  of: ["From the harvest of {r}", "{r} 말씀을 추수한 빵"], thanks: ["Say thanks", "고마워요"], far: ["They walked on. The bread is still yours.", "상대방이 멀어졌어요. 빵은 그대로 있어요."],
  page: ["Every verse you harvest gives a loaf. Share it with anybody near you in 13 Universe: you’re both energised for a day, and they read the verse it came from.", "추수한 구절마다 빵이 한 덩이씩 생겨요. 13 유니버스에서 가까이 있는 사람과 나누면 둘 다 하루 동안 기운이 나고, 그 사람은 빵이 된 말씀을 읽어요."]
};
var ICON = '<path d="M4 14.500c0-4.500 3.600-7.500 8-7.500s8 3 8 7.500c0 2-1.200 3-3 3H7c-1.800 0-3-1-3-3z"/><path d="M8.300 9.200l1.700 2.600M12 8.400l1.700 2.600M15.600 9.300l1.500 2.300"/>';
var PIC = '<svg class="bd-pic" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON + '</svg>';
function fill(s, v){ return String(s).replace(/\{(\w+)\}/g, function(m, k){ return v && v[k] != null ? v[k] : m; }); }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

function open(o){
  var V = o.V, near = o.near, dead = false, L = [], M = null, fetching = null, ref_ = null, off = null, busy = 0, whom = "", wait = 0, card = null, told = {};
  function l(p, v){ return fill(p[o.lang() === "ko" ? 1 : 0], v); } function both(p, v){ return p.map(function(s, i){ var w = {}; for (var k in v) w[k] = Array.isArray(v[k]) ? v[k][i] : v[k]; return fill(s, w); }); }
  function name(id){ var p = o.people()[id]; return p ? p.name : ""; }
  function look3d(){ return fetching || (fetching = o.B ? import("./bread3d.js" + o.ver).then(function(m){ if (!dead) M = m.bread3d({ B: o.B, V: V, calm: o.calm }); return M; }).catch(function(e){ console.warn("bread", e); return null; }) : Promise.resolve(null)); }
  /* ── what the account holds ── heard on the line that is open anyway */
  function mine(){ var u = typeof RRG !== "undefined" && RRG.user ? RRG.user.uid : ""; if (off){ off(); off = null; } L = []; ref_ = null; if (!u) return changed(); ref_ = RRG._db.ref("users/" + u + "/bread"); var at = ref_, cb = at.on("value", function(s){ if (dead || at !== ref_) return; L = loaves(s.val()); changed(); }, function(){}); off = function(){ at.off("value", cb); }; }
  function changed(){ if (L.length) look3d(); if (o.changed) o.changed(); }
  function bake(k){ var n = no(k), u = {}; if (!n || !ref_ || dead) return false; u[n] = root.firebase.database.ServerValue.TIMESTAMP; ref_.update(u).catch(function(){}); look3d(); near.say(both(W.made, { r: k }), { of: "bread", rank: 2, ms: 6400 }); return true; }

  /* ── somebody is near ── the button waits beside whatever else can be done there; it never takes the place of a door */
  function dist(id){ var m = V.G.me, q = V.G.place(id); return m && q ? Math.hypot(q.x - m.x, q.z - m.z) : 99; }
  function can(id){ return !!L.length && !busy && !card && !!o.id() && !!o.people()[id] && dist(id) <= NEAR && (!o.may || o.may()); }
  near.add({ id: "bread", at: function(){ var q = whom && V.G.place(whom); return q ? [q.x, q.z] : [9999, 9999]; }, r: NEAR, idle: true, on: true, icon: ICON, word: W.word, can: function(){ return !!whom && can(whom); }, go: function(){ give(whom); } });
  function seek(){ var best = "", d = NEAR; if (L.length && o.id()) Object.keys(o.people()).forEach(function(id){ var e = dist(id) - (id === whom ? .5 : 0); if (e < d){ d = e; best = id; } }); whom = best; if (whom && can(whom)) near.say(W.hint, { hint: "bread", rank: 3 }); }

  /* ── sharing ── */
  function give(id){
    if (!can(id)) return false; var b = L[0], n = no(b.k), at = o.clock() + 200; busy = 1; near.did("bread"); o.turn(id); o.send(at, id + ":" + n); L = L.slice(1); if (ref_) ref_.child(String(n)).remove().catch(function(){}); if (o.changed) o.changed();
    show(o.me, id, b.k, at); near.say(both(W.gave, { name: name(id) }), { of: "bread", rank: 2, ms: 3600 }); setTimeout(function(){ busy = 0; }, EAT + 900); return true;
  }
  function heard(from, x, at){ var e = read(x); if (!e || dead || !o.people()[from]) return; var to = e.to === o.id() ? o.me : e.to, key = from + "|" + at; if (told[key] || to !== o.me && !o.people()[to] || to === from) return; told[key] = 1; look3d(); show(from, to, e.k, at); if (to === o.me) received(from, e.k, at); }
  /* the loaf in the giver's hands, broken in two, and each half eaten. Without the picture both still light up */
  function show(a, b, k, at){
    var late = o.clock() - at, me_ = a === o.me || b === o.me, d = me_ ? 0 : Math.min(dist(a), dist(b)); if (late > 2500) return lit(a, b);
    Promise.race([look3d(), new Promise(function(ok){ setTimeout(ok, 600); })]).then(function(){ if (dead) return; if (M) M.share(a === o.me ? "me" : a, b === o.me ? "me" : b, at, o.clock); glad(a, b); var t = at + BREAK - o.clock(); setTimeout(function(){ if (!dead && d < 18) o.play("breadBreak", me_ ? {} : { soft: true }); }, Math.max(0, t)); setTimeout(function(){ lit(a, b); }, Math.max(0, at + EAT - o.clock())); });
  }
  function glad(a, b){ [a, b].forEach(function(id){ var p = V.G.people.get(id), w = p && p.w; if (w && w.express) w.express("happy", { hold: 3.2 }); }); }
  function lit(a, b){ if (dead) return; o.lit(a); o.lit(b); }

  /* ── for me ── the verse it came from, in a small window in passing: nothing stops, and it goes by itself. With something else open only the line says it, and the button lets one read it */
  function received(from, k, at){
    var who = name(from), till = performance.now() + 45000; near.say(both(W.got, { name: who }), { of: "bread", rank: 2, ms: 3800 });
    near.add({ id: "bread:read", at: function(){ var m = V.G.me; return m ? [m.x, m.z] : [9999, 9999]; }, r: 1, idle: true, on: true, icon: "book", word: ["Read " + k, k + " 읽기"], can: function(){ return performance.now() < till && !card && !busy; }, go: function(){ till = 0; window_(from, who, k); } });
    setTimeout(function(){ if (!dead && !card && root.TPFloat && !TPFloat.now && o.free()) { till = 0; window_(from, who, k); } }, Math.max(0, at + EAT + 500 - o.clock())); setTimeout(function(){ if (!dead && performance.now() >= till) near.drop("bread:read"); }, 45500);
  }
  function window_(from, who, k){
    if (!root.TPFloat || !root.TPReview || card) return; var R = root.TPReview; R.loadText(R.defaultTr()).then(function(ch){
      if (dead || card || TPFloat.now) return; var e = document.createElement("div"); e.className = "wv-in bd-card"; e.innerHTML = '<div class="wv-head"><span class="bd-loaf" aria-hidden="true">' + PIC + '</span><h2 tabindex="-1">' + esc(RRG.refText("Revelation " + k)) + '</h2><button type="button" class="wv-x" data-bd="x" aria-label="' + esc(RRG.t("common.close")) + '">' + RRG.ic("x") + '</button></div><p class="bd-who">' + esc(l(W.got, { name: who })) + '</p><div class="wv-verse is-read" tabindex="0"><span class="wv-w">' + esc(R.verseText(ch, k)) + '</span></div><div class="bd-row"><button type="button" class="primary" data-bd="thanks">' + RRG.ic("heart") + "<span>" + esc(l(W.thanks)) + "</span></button></div>";
      var f = card = TPFloat({ V: V, host: o.host, at: function(){ var q = V.G.place(from) || V.G.me; return q ? [q.x, q.z] : [0, 0]; }, high: 1, near: 1e9, cam: false, aside: true, noBack: true, quiet: true, calm: o.calm, play: function(){}, label: k }), t = setTimeout(function(){ if (card === f) f.leave(); }, 9000 + R.verseText(ch, k).length * 70);
      e.addEventListener("click", function(x){ var b = x.target.closest("[data-bd]"); if (!b) return; clearTimeout(t); if (b.getAttribute("data-bd") === "thanks" && o.people()[from]) o.thank(from); f.leave(); });
      f.show(e, { label: k, gone: function(){ clearTimeout(t); if (card === f) card = null; near.drop("bread:read"); } });
    }).catch(function(){});
  }

  /* the bag's line: how many, and from which verses */
  function page(){ return '<p class="bd-tell">' + esc(l(W.page)) + '</p><ul class="bd-list">' + L.map(function(b){ return "<li>" + PIC + "<span>" + esc(l(W.of, { r: b.k })) + "</span></li>"; }).join("") + "</ul>"; }
  mine(); var acc = typeof RRG !== "undefined" && RRG.user ? RRG.user.uid : ""; if (typeof RRG !== "undefined" && RRG.onChange) RRG.onChange(function(){ if (dead) return; var u = RRG.user ? RRG.user.uid : ""; if (u !== acc){ acc = u; mine(); } });
  return { bake: bake, give: give, heard: heard, can: can, page: page, icon: ICON, W: W, get n(){ return L.length; }, get list(){ return L; }, get card(){ return card; }, get look(){ return M; },
    step: function(dt){ if (dead) return; if (M) M.step(dt); if ((wait -= dt) > 0) return; wait = .25; seek(); },
    end: function(){ dead = true; if (off) off(); if (M) M.end(); M = null; if (card) card.end(); near.drop("bread"); near.drop("bread:read"); } };
}
root.TPBread = { core: core, W: W, ICON: ICON, open: open }; if (typeof module !== "undefined") module.exports = root.TPBread;
})(typeof window !== "undefined" ? window : globalThis);
