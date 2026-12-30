/* near.js — v2.718.0 · the world's one blue button, and its one line of words, for everybody who builds something in the world
   ─────────────────────────────────────────────────────────────────
   The plan of the screen, agreed by the owner on 28 Dec 2026 ("All of it."): 13pages/friends-together/SCREEN.md. Whoever builds a thing registers it here; nobody draws a button.
     const near = TPNear({ host, me, yaw, lang, clock, busy, night, play, line, hold })
        me()  { x, z, y } or null      yaw()  which way the eyes look (the camera's yaw)      busy()  true: something lies over the world, so no button      high()  true: in the air or on a roof, so only what has air: true      night()  for `when`
     near.add({ id, at: [x, z], r, icon, word: [EN, KO], go, … })     again with the same id: the newer one counts        near.drop(id)
        r        from how far, metres (2.5)           at      a place, or a function that answers one         far()     its own measure of how far it is, in place of `at`
        in       true: I am in it (a seat, a boat, a vehicle): it comes before all others                     last      true: only when there is nothing else (fishing at the water's edge)
        first    true: of two things at one spot this one stands on top, whichever I face (what a job brings to somebody, above "Say hello")
        idle     true: it merely waits (my parked vehicle): unless I look at it or stand right at it, even a `last` one comes first, or a car behind me takes the water away
        when     "day" or "night": only then          word    verb first, two or three words                   icon      the inside of a 24 x 24 drawing, or a name of RRG.ic
        can()    false: not just now
        at the other time the button says "At night" or "By day" in place of its verb, and pressed, when that is
     near.say(words, { of, rank, ms, hint })     the ONE place for words, top middle: words [EN, KO] or already in the right language; "" with `of`: mine may go
        rank     0 the connection   1 a kind warning   2 what just happened (as it is)   3 a hint         hint   its name: shown twice in all, then never again; how long it stands is worked out from its words
        can()    only while this is so: a hint about something on foot has no place on a ride
     near.did(name)     somebody has done what that hint says: it goes, for good
        o.line(words, ms)  puts them on the page      o.hold()  true: only 0 and 1 come through (a verse window, a fish on the line)      o.fast()  true: flying or driving fast, so no hint begins or stands
     near.step(dt)   once a picture          near.now   the id that shows, "" for none          near.two   the id of the second one          near.list          near.press(id)          near.end()
   Which one, if there are several: the one I am in, else the one I look at within its reach, else the nearest. It changes only after .4 s, so it doesn't flicker between two.
   Two things possible at one spot: both can be pressed, one above the other, the one I face on top (29 Dec 2026: nobody guesses that one has to turn round first). Keys E and F. */
(function(root){
"use strict";
var REACH = 2.5, HOLD = .4, SEE = .62, SIDE = 1.75;      // metres; seconds; radians to each side that count as looking at it; and from where on something lies behind me
function turn(a, b){ var d = b - a; return Math.abs(d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI); }
/* L: what is registered      p: me      yaw: the camera's; it looks along yaw + half a turn */
/* up to two ids: the first on top. What I look at comes before what lies aside, also of the things I am in: from a boat at the bank the land gives "Get out", the water "Fish here".
   A second one only when it can be done now, and only inside what I am in while I am in something */
function picks(L, p, yaw, night, high){
  var A = []; if (!p) return A;
  L.forEach(function(e, id){
    var other = e.when && (e.when === "night") !== !!night; if (other && (e.last || e.in)) return; if (e.can && !e.can()) return; if (high && !e.air) return; var a = typeof e.at === "function" ? e.at() : e.at, d = e.far ? e.far() : a ? Math.hypot(a[0] - p.x, a[1] - p.z) : 0, r = e.r || REACH; if (!e.in && !(d <= r)) return;
    var by = a ? turn(yaw + Math.PI, Math.atan2(a[0] - p.x, a[1] - p.z)) : 9, seen = !e.in && !e.last && a && d > .3 && by < SEE, k = (other ? 400 : e.in ? (e.last ? 10 : a && by > SIDE ? 20 : 0) : e.last ? 300 : e.first ? 60 : seen ? 100 : e.idle && d > 1.1 ? 350 : 200) + Math.min(9, Math.max(0, d)); A.push({ id: id, k: k, in: !!e.in, other: !!other });
  });
  A.sort(function(x, y){ return x.k - y.k; }); return A.filter(function(e, i){ return !i || !e.other && !A[0].other && e.in === A[0].in; }).slice(0, 2).map(function(e){ return e.id; });
}
function pick(L, p, yaw, night){ return picks(L, p, yaw, night)[0] || ""; }
var OTHER = { night: ["At night", "밤에 만나요"], day: ["By day", "낮에 만나요"] }, SOON = { night: ["That's for the night. It gets dark in {n} min.", "밤에 할 수 있어요. {n}분 뒤에 어두워져요."], day: ["That's for the day. It gets light in {n} min.", "낮에 할 수 있어요. {n}분 뒤에 밝아져요."] };
/* the queue: who waits, in which order. One line stands at a time; something more important, or something newer from the same hand, takes its place at once */
/* a hint never stands on the heels of another, never while somebody flies or drives fast, and not for longer than it takes to read (29 Dec 2026: over a ride one line after the other stood in the picture) */
var GAP = 9, LATE = 20;                                  // seconds between two hints; and how long one waits for its moment before it is dropped, unseen and uncounted
function reading(w){ w = String(w); return Math.max(3000, Math.min(5200, 1500 + w.length * (/[가-힣]/.test(w) ? 75 : 45))); }
function queue(show){
  var Q = [], cur = null, left = 0, still = 99, fast = false, n = 0;
  function ready(e){ return e.rank < 3 || !fast && (!e.can || e.can()) && (!e.hint || still > GAP); }
  function set(e){ if (cur && cur.rank === 3 && !cur.done) still = 0; cur = e; if (e) e.up = 0; left = e ? e.ms / 1000 : 0; show(e ? e.words : "", e ? e.ms : 0, e); }
  function next(hold){ if (cur && cur.rank === 3) still = cur.done ? GAP - 1 : 0; Q.sort(function(a, b){ return a.rank - b.rank || a.n - b.n; }); for (var i = 0; i < Q.length; i++) if (ready(Q[i]) && (!hold || Q[i].rank < 2)) return set(Q.splice(i, 1)[0]); if (cur) set(null); }
  return { get now(){ return cur; }, wait: Q,
    say: function(w, x){ x = x || {}; var e = { words: w, of: x.of || "", rank: x.rank == null ? 2 : x.rank, ms: x.ms || 3200, n: ++n, hint: x.hint || "", can: x.can || null, age: 0 }; if (e.hint && (cur && cur.hint === e.hint || Q.some(function(q){ return q.hint === e.hint; }))) return; if (e.of) for (var i = Q.length - 1; i >= 0; i--) if (Q[i].of === e.of) Q.splice(i, 1); if (!w){ if (cur && cur.of === e.of) next(); return; }
      if (cur && cur.words === w){ left = e.ms / 1000; return; } var mine = !!cur && !!e.of && e.of === cur.of; if (ready(e) && (!cur || mine || e.rank < cur.rank)){ if (cur && cur.rank < 3 && !mine && left > 1.2){ cur.ms = left * 1000; Q.push(cur); } set(e); return; } Q.push(e); if (Q.length > 3){ Q.sort(function(a, b){ return a.rank - b.rank || a.n - b.n; }); Q.length = 3; } },
    /* somebody has done it: the hint goes, though never in a flash, and is not waited for */
    did: function(name){ for (var i = Q.length - 1; i >= 0; i--) if (Q[i].hint === name) Q.splice(i, 1); if (cur && cur.hint === name) cur.done = true, left = Math.min(left, Math.max(0, 1.4 - cur.up)); still = Math.max(still, GAP - 1); /* what comes next may be told a second later */ },
    step: function(dt, hold, quick){ fast = !!quick; still += dt; if (cur) cur.up += dt; for (var i = Q.length - 1; i >= 0; i--) if (Q[i].rank === 3 && (Q[i].age += dt) > LATE) Q.splice(i, 1); if (cur && ((left -= dt) <= 0 || cur.rank === 3 && (fast || cur.can && !cur.can()))) next(hold); else if (!cur && Q.length) next(hold); } };
}
root.TPNear = function(o){
  var words = queue(function(w, ms, e){ if (e && e.hint) kept(e.hint, kept(e.hint) + 1); if (o.line) o.line(w, ms); }), L = new Map(), now = "", two = "", next = "", held = 0, dead = false, look = 0, b = button("nr-go", "E"), b2 = button("nr-go nr-two", "F");
  function button(c, k){ var b = document.createElement("button"); b.type = "button"; b.className = c; b.hidden = true; b.setAttribute("data-fades", "new"); b.innerHTML = "<span class='nr-ic' aria-hidden='true'></span><b></b><kbd aria-hidden='true'>" + k + "</kbd>"; b.setAttribute("aria-keyshortcuts", k); b._s = ""; o.host.appendChild(b); return b; }
  function press(id){ var e = L.get(typeof id === "string" ? id : now); if (!e || dead || o.busy && o.busy()) return false; if (o.play) o.play("tap"); var x = other(e); if (x){ var m = new Date(o.clock ? o.clock() : Date.now()).getUTCMinutes(); say([0, 1].map(function(i){ return SOON[e.when][i].replace("{n}", e.when === "night" ? Math.max(1, 60 - m) : Math.max(1, 30 - m)); })); } else e.go(); look = 0; return true; }
  function other(e){ return !!e.when && (e.when === "night") !== !!(o.night && o.night()); }
  function kept(name, to){ var H = {}; try { H = JSON.parse(localStorage.getItem("tp_near_hints") || "{}") || {}; if (to){ H[name] = to; localStorage.setItem("tp_near_hints", JSON.stringify(H)); } } catch(e){} return H[name] || 0; }
  function say(w, x){ x = x || {}; w = w && typeof w !== "string" ? w[o.lang && o.lang() === "ko" ? 1 : 0] : w || ""; if (x.hint){ if (kept(x.hint) >= 2 || o.mute && o.mute()) return; if (x.rank == null) x = Object.assign({}, x, { rank: 3, ms: reading(w) }); } words.say(w, x); }
  var done = {}; function did(name){ if (done[name]) return; done[name] = 1; if (kept(name) < 9) kept(name, 9); words.did(name); }
  function draw(){ paint(b, now); paint(b2, two); if (b.classList.contains("up") !== !b2.hidden || b2._w !== b2._s){ b2._w = b2._s; b.classList.toggle("up", !b2.hidden); if (!b2.hidden) b.style.setProperty("--nr-w", b2.offsetWidth + 10 + "px"); } }
  function paint(b, id){ var e = L.get(id), x = e && other(e), W = e && (x ? OTHER[e.when] : e.word), ko = o.lang && o.lang() === "ko", off = !e || !!(o.busy && o.busy()), s = off ? "" : id + "|" + W[ko ? 1 : 0] + "|" + e.icon; if (s === b._s) return; b._s = s; b.hidden = off; if (off) return; b.classList.toggle("soon", !!x); b.children[0].innerHTML = /</.test(e.icon || "") ? "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'>" + e.icon + "</svg>" : e.icon && typeof RRG !== "undefined" ? RRG.ic(e.icon) : ""; b.children[1].textContent = W[ko ? 1 : 0]; b.classList.remove("in"); void b.offsetWidth; b.classList.add("in"); }
  function key(e){ if (dead || e.code !== "KeyE" && e.code !== "KeyF" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; var t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) || document.querySelector("[aria-modal='true']")) return; if (e.code === "KeyF" ? two && press(two) : press()) e.preventDefault(); }
  b.addEventListener("click", function(){ press(); }); b2.addEventListener("click", function(){ press(two); }); addEventListener("keydown", key);
  return {
    say: say, did: did, words: words, list: L, get now(){ return now; }, get two(){ return two; }, get el(){ return b; }, press: press,
    add: function(e){ L.set(e.id, e); if (!now) look = 0; if (e.id === now) b._s = ""; if (e.id === two) b2._s = ""; }, drop: function(id){ L.delete(id); if (id === now){ now = two; two = ""; } else if (id === two) two = ""; else return; next = now; look = 0; draw(); },
    step: function(dt){ if (dead) return; look -= dt; held += dt; if (look <= 0){ look = .12; var id = picks(L, o.me(), o.yaw ? o.yaw() : 0, o.night && o.night(), !!(o.high && o.high())).join("\n"); if (id !== next){ next = id; held = 0; } } if (next !== (two ? now + "\n" + two : now) && (held > HOLD || !now || !L.has(now))){ var n = next.split("\n"); now = n[0]; two = n[1] || ""; } draw(); words.step(dt, !!(o.hold && o.hold()), !!(o.fast && o.fast())); },
    end: function(){ if (dead) return; dead = true; removeEventListener("keydown", key); b.remove(); b2.remove(); L.clear(); }
  };
};
root.TPNear.pick = pick; root.TPNear.picks = picks; root.TPNear.queue = queue; if (typeof module !== "undefined") module.exports = { pick: pick, picks: picks, queue: queue, reading: reading };
})(typeof window !== "undefined" ? window : globalThis);
