/* near.js — v2.718.0, v2.889.0 · what can be done right here: one blue button, a small round "+2" for the rest, and the world's one line of words, for everybody who builds something in the world
   ─────────────────────────────────────────────────────────────────
   The plan of the screen, agreed by the owner on 28 Dec 2026 ("All of it."): 13pages/friends-together/SCREEN.md. Whoever builds a thing registers it here; nobody draws a button.
     const near = TPNear({ host, me, yaw, lang, clock, busy, night, play, line, hold })
        me()  { x, z, y } or null      yaw()  which way the eyes look (the camera's yaw)      busy()  true: something lies over the world, so no button      high()  true: up on a roof or high in the air, so only what has air: true      night()  for `when`
        may()   answers f(id, entry, where): may it be done in the state one is in? The one table for it: world-may.js, square.js gives it
     near.add({ id, at: [x, z], r, icon, word: [EN, KO], go, … })     again with the same id: the newer one counts        near.drop(id)
        r        from how far, metres (2.5)           at      a place, or a function that answers one         far()     its own measure of how far it is, in place of `at`
        to       [x, z]: how far one can go up to it, where a wall stops one. From `at` to there one is at it all the way (a door behind its porch); `at` alone is a thing one walks into, or up to
        on       true: also from a seat or a ride that stands or rolls slowly (a door), under what I am in
        in       true: I am in it (a seat, a boat, a vehicle): it comes before all others                     last      true: only when there is nothing else (fishing at the water's edge)
        first    true: of two things at one spot this one is the blue one, whichever I face (what a job brings to somebody, above "Say hello"; with `in`, what lies right beside a boat or a swimmer, before "Get out" and "Dive")
        idle     true: it merely waits (my parked vehicle, a bench): unless I look at it or stand right at it, even a `last` one comes first, or a car behind me takes the water away
        who      [EN, KO] or a function that answers it: the name of whoever is spoken to. In the open card it stands in place of a word that two of them share
        when     "day" or "night": only then          word    verb first, two or three words                   icon      the inside of a 24 x 24 drawing, or a name of RRG.ic
        can()    false: not just now
        at the other time the button says "At night" or "By day" in place of its verb, and pressed, when that is
     near.say(words, { of, rank, ms, hint, by })     the ONE place for words, top middle: words [EN, KO] or already in the right language; "" with `of`: mine may go
        rank     0 the connection   1 a kind warning   2 what just happened (as it is)   3 a hint         hint   its name: shown twice in all, then never again; how long it stands is worked out from its words
        can()    only while this is so: a hint about something on foot has no place on a ride
        by       the button these words speak of: "bag", "set", "map", "jump", "own", "fly", "boost", "stick", "face" or "go" (the blue one). They stand beside it and point to it (hint-by.js), and a hint waits until it is there. Words about no button, or about several, go without
     near.did(name)     somebody has done what that hint says: it goes, for good
        o.told(what)  hears of both: the name of what was done, and "go:" with the id of what was pressed (folk.js gives no tip about what somebody has done)
        o.line(words, ms, e)  puts them on the page, e.by: beside which button      o.there(by)  is that button there      o.hold()  true: only 0 and 1 come through (a verse window, a fish on the line)      o.fast()  true: flying or driving fast, so no hint begins or stands      o.hush()  true: hints wait, everything else comes (the arrival at a place, arrive.js)
     near.step(dt)   once a picture          near.now   the id that shows, "" for none          near.two   the id of the second one          near.list          near.press(id)          near.end()
   near.more          the ids behind "+2", near.two the first of them          near.has(id)          can it be pressed just now, wherever it stands
   Which one is blue: the one I am in, else what one comes for (a door, a merchant, a stall) and looks at, else the nearest of those, then what merely waits (idle: a bench, a parked car, a boat), last the water.
   Nothing that can be done here hides anything else (the owner, 29 Dec 2026: "double triple interactions with things around you shouldn't override what can be pressed"):
     one thing: the blue button. More: beside it, level with it, one small round button says how many more ("+2"). Never a second button with words (the owner, 30 Dec 2026: "let's make sure these
     stacked controls look neat and not busy"). Pressed, all of it opens as one card: one column, one width, signs under signs and words under words. The blue one stays where it is, at the card's foot.
     The card shuts with a choice, with a tap beside it, as one walks on, with the cross. Keys: E the blue one, F the second, X the card, then 1 to 9
   And nothing changes under a thumb: what stands there stays as long as it can be done. Whatever comes later takes the next free place and never moves the blue one; two change places only after
   .9 s in which the other one is wanted more, never while a finger is down; and who presses within .3 s of a change gets what stood there before, or nothing if that is gone.
   Held by tests/check-v2-near.js (the sums) and tests/near-all.mjs (somebody walks up to everything that is registered, from eight sides, until it touches). */
(function(root){
"use strict";
var TWICE = .35, REACH = 2.5, HOLD = .4, SWAP = .9, THUMB = .3, SEE = .62, SIDE = 1.75, SLOW = .35, STAY = .5;      // metres; seconds; radians to each side that count as looking at it; from where on something lies behind me; and how much more a thing that shows already is allowed, radians and metres
function turn(a, b){ var d = b - a; return Math.abs(d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI); }
/* how far p is from the way between a and b */
function gap(a, b, x, z){ if (!b) return Math.hypot(a[0] - x, a[1] - z); var u = b[0] - a[0], v = b[1] - a[1], l = u * u + v * v, k = l ? Math.min(1, Math.max(0, ((x - a[0]) * u + (z - a[1]) * v) / l)) : 0; return Math.hypot(a[0] + u * k - x, a[1] + v * k - z); }
/* L: what is registered      p: me      yaw: the camera's; it looks along yaw + half a turn      shown: the ids that stand there already */
/* everything that can be done here, the most wanted first: [{ id, k }], k in hundreds. What I look at comes before what lies aside, also of the things I am in: from a boat at the bank the land gives
   "Get out", the water "Fish here". What only waits and what is there anyway comes after what one came for */
function all(L, p, yaw, night, high, shown, may){
  var A = []; if (!p) return A;
  L.forEach(function(e, id){
    var other = e.when && (e.when === "night") !== !!night; if (other && (e.last || e.in)) return; if (e.can && !e.can()) return; if (high && !e.air) return; var a = typeof e.at === "function" ? e.at() : e.at, d = e.far ? e.far() : a ? gap(a, e.to, p.x, p.z) : 0, r = e.r || REACH; if (!e.in && !(d <= r) || may && !may(id, e, a)) return;
    var is = !!shown && shown.indexOf(id) >= 0, f = a; if (a && e.to){ var l = Math.hypot(e.to[0] - a[0], e.to[1] - a[1]) || 1; f = [e.to[0] + (e.to[0] - a[0]) / l * 1.5, e.to[1] + (e.to[1] - a[1]) / l * 1.5]; } /* a door is looked at where the house is, also from right before the wall */
    var by = f ? turn(yaw + Math.PI, Math.atan2(f[0] - p.x, f[1] - p.z)) : 9, seen = !e.in && !e.last && f && (!e.far && !e.to && d <= .3 || by < SEE + (is ? SLOW : 0)), k = other ? 400 : e.in ? (e.last ? 10 : a && by > SIDE ? 20 : 0) - (e.first ? 25 : 0) : e.last ? 300 : e.first ? 60 : e.idle ? (seen || d <= 1.1 ? 250 : 350) : seen ? 100 : 200;
    A.push({ id: id, k: k + Math.min(9, Math.max(0, d - (is ? STAY : 0))), in: !!e.in, on: !!e.on, other: !!other });
  });
  A.sort(function(x, y){ return x.k - y.k; }); return A.filter(function(e, i){ return !i || !e.other && !A[0].other && (e.in === A[0].in || e.on); });
}
function picks(L, p, yaw, night, high){ return all(L, p, yaw, night, high).slice(0, 2).map(function(e){ return e.id; }); }
/* two that say the same ("Say hello", "Say hello"): with the card open each says its name instead. [{ id, word, who }] in, { id: name } out */
function twice(A){ var out = {}; A = A.filter(Boolean); A.forEach(function(e){ if (e.who && A.some(function(x){ return x !== e && x.word === e.word; })) out[e.id] = e.who; }); return out; }
function pick(L, p, yaw, night){ return picks(L, p, yaw, night)[0] || ""; }
/* the places: S.ids, the first is blue, the rest behind "+2". A: what all() says just now, t: seconds, still: a finger is down, or "more" is open */
function places(){
  var S = { ids: [], miss: {}, want: "", since: 0, step: function(A, t, has, still){
    var now = A.map(function(e){ return e.id; });
    S.ids = S.ids.filter(function(id){ if (now.indexOf(id) >= 0){ delete S.miss[id]; return true; } if (!has(id)){ delete S.miss[id]; return false; } if (S.miss[id] == null) S.miss[id] = t; if (t - S.miss[id] < HOLD || still === "finger") return true; delete S.miss[id]; return false; });
    if (S.ids.length && now.length && !S.ids.some(function(id){ return now.indexOf(id) >= 0; })) return S.ids;      /* all of it is something else now (I sat down): not one by one */
    now.forEach(function(id){ if (S.ids.indexOf(id) < 0) S.ids.push(id); });
    var i = 0; while (i < 2 && S.ids[i] === now[i]) i++; if (i > 1 || i >= now.length || S.ids.some(function(id){ return now.indexOf(id) < 0; })){ S.want = ""; if (!still && S.ids.length === now.length) S.ids = now; return S.ids; }
    var w = now.slice(0, 2).join(); if (w !== S.want){ S.want = w; S.since = t; } if (!still && t - S.since >= SWAP){ S.ids = now; S.want = ""; } return S.ids;
  } }; return S;
}
var OTHER = { night: ["At night", "밤에 만나요"], day: ["By day", "낮에 만나요"] }, SOON = { night: ["That's for the night. It gets dark in {n} min.", "밤에 할 수 있어요. {n}분 뒤에 어두워져요."], day: ["That's for the day. It gets light in {n} min.", "낮에 할 수 있어요. {n}분 뒤에 밝아져요."] };
/* the queue: who waits, in which order. One line stands at a time; something more important, or something newer from the same hand, takes its place at once */
/* a hint never stands on the heels of another, never while somebody flies or drives fast, and not for longer than it takes to read (29 Dec 2026: over a ride one line after the other stood in the picture) */
var GAP = 9, LATE = 20, LEFT = 60;                                  // seconds between two hints; how long one waits for its moment before it is dropped, unseen and uncounted; and metres from where it was said at which it is over
function reading(w){ w = String(w); return Math.max(3000, Math.min(5200, 1500 + w.length * (/[가-힣]/.test(w) ? 75 : 45))); }
function queue(show){
  var Q = [], cur = null, left = 0, still = 99, fast = false, hush = false, n = 0;
  function ready(e){ return e.rank < 3 || !fast && !hush && (!e.can || e.can()) && (!e.hint || still > GAP); }
  function set(e){ if (cur && cur.rank === 3 && !cur.done) still = 0; cur = e; if (e) e.up = 0; left = e ? e.ms / 1000 : 0; show(e ? e.words : "", e ? e.ms : 0, e); }
  function next(hold){ if (cur && cur.rank === 3) still = cur.done ? GAP - 1 : 0; Q.sort(function(a, b){ return a.rank - b.rank || a.n - b.n; }); for (var i = 0; i < Q.length; i++) if (ready(Q[i]) && (!hold || Q[i].rank < 2)) return set(Q.splice(i, 1)[0]); if (cur) set(null); }
  return { get now(){ return cur; }, wait: Q,
    say: function(w, x){ x = x || {}; var e = { words: w, of: x.of || "", rank: x.rank == null ? 2 : x.rank, ms: x.ms || 3200, n: ++n, hint: x.hint || "", by: x.by || "", can: x.can || null, age: 0 }; if (e.hint && (cur && cur.hint === e.hint || Q.some(function(q){ return q.hint === e.hint; }))) return; if (e.of) for (var i = Q.length - 1; i >= 0; i--) if (Q[i].of === e.of) Q.splice(i, 1); if (!w){ if (cur && cur.of === e.of) next(); return; }
      if (cur && cur.words === w){ left = e.ms / 1000; return; } var mine = !!cur && !!e.of && e.of === cur.of; if (ready(e) && (!cur || mine || e.rank < cur.rank)){ if (cur && cur.rank < 3 && !mine && left > 1.2){ cur.ms = left * 1000; Q.push(cur); } set(e); return; } Q.push(e); if (Q.length > 3){ Q.sort(function(a, b){ return a.rank - b.rank || a.n - b.n; }); Q.length = 3; } },
    /* somebody has done it: the hint goes, though never in a flash, and is not waited for */
    did: function(name){ for (var i = Q.length - 1; i >= 0; i--) if (Q[i].hint === name) Q.splice(i, 1); if (cur && cur.hint === name) cur.done = true, left = Math.min(left, Math.max(0, 1.4 - cur.up)); still = Math.max(still, GAP - 1); /* what comes next may be told a second later */ },
    step: function(dt, hold, quick, quiet){ fast = !!quick; hush = !!quiet; still += dt; if (cur) cur.up += dt; for (var i = Q.length - 1; i >= 0; i--) if (Q[i].rank === 3 && (Q[i].age += dt) > LATE) Q.splice(i, 1);
      /* a place is being arrived at: a hint that stands already makes room, the two together had lain over one's own face. One hardly begun comes back afterwards */ if (hush && cur && cur.rank === 3){ var w = cur; if (w.up < 2 && !w.done){ w.age = 0; Q.push(w); } cur = null; still = GAP + 1; show("", 0, null); }
      if (cur && ((left -= dt) <= 0 || cur.rank === 3 && (fast || cur.can && !cur.can()))) next(hold); else if (!cur && Q.length) next(hold); } };
}
root.TPNear = function(o){
  var words = queue(function(w, ms, e){ if (e && e.hint) kept(e.hint, kept(e.hint) + 1); if (o.line) o.line(w, ms, e); }), L = new Map(), P = places(), T = 0, can = [], dead = false, look = 0, open = false, finger = 0, rest = el("div", "nr-rest"), list = document.createElement("div"), b = button("nr-go", "E", 0), more = el("button", "nr-more"), stood = null, AWAY = .7 /* metres one has walked on, and the card shuts */;
  list.className = "nr-list"; rest.appendChild(list); if (root.TPCosy) TPCosy.seal(rest);
  more.type = "button"; more.hidden = rest.hidden = true; more.setAttribute("data-fades", "new"); rest.setAttribute("role", "group"); more.innerHTML = "<b></b><kbd aria-hidden='true'>X</kbd>"; more.setAttribute("aria-keyshortcuts", "X"); more.addEventListener("click", function(){ opened(!open); });
  function el(t, c){ var e = document.createElement(t); e.className = c; o.host.appendChild(e); return e; }
  function button(c, k, n, host){ var b = document.createElement("button"); b.type = "button"; b.className = c; b.hidden = true; b.setAttribute("data-fades", "new"); b.innerHTML = "<span class='nr-ic' aria-hidden='true'></span><b></b><kbd aria-hidden='true'>" + k + "</kbd>"; b.setAttribute("aria-keyshortcuts", k); b._s = ""; b._n = n; b._is = b._pre = null; b._at = -9; (host || o.host).appendChild(b);
    b.addEventListener("pointerdown", function(){ finger = real() + 1.5; b._down = [meant(b), real()]; }); b.addEventListener("click", function(){ var d = b._down; b._down = null; if (d && real() < calm) return; press(d && real() - d[1] < 2 ? d[0] : b._is && b._is[0]); /* without a finger (a screen reader, Enter) it is what it says */ }); return b; }
  function real(){ return performance.now() / 1000; }      // a thumb's own time: T stays behind it where there are only a few pictures a second
  function lifted(){ finger = 0; }
  function ids(){ return P.ids.filter(function(id){ return L.has(id); }); }
  /* what a thumb meant: what stood there when it set off. Something that came in only just now wasn't meant; what it took the place of was, if it can still be done */
  function meant(b){ var w = b._pre; if (!w || real() - b._at >= THUMB) return b._is ? b._is[0] : ""; return can.indexOf(w[0]) >= 0 && L.has(w[0]) && L.get(w[0]).word === w[1] ? w[0] : null; }
  /* a second tap in the same moment does nothing yet: the blue one has grown and lies where "+2" was a moment ago */
  var calm = 0; function opened(v){ v = !!v && P.ids.length > 1; if (v === open) return; open = v; if (v) calm = real() + TWICE; var m = o.me(); stood = v && m ? [m.x, m.z] : null; if (o.play) o.play(v ? "open" : "close"); draw(); }
  function press(id){ if (id === null) return false; var e = L.get(typeof id === "string" && id ? id : P.ids[0]); if (!e || dead || o.busy && o.busy()) return false; if (o.may && !o.may()(e.id, e, typeof e.at === "function" ? e.at() : e.at)){ look = 0; return false; } /* it stood there a moment longer than it can be done */ if (o.play) o.play("tap"); open = false; var x = other(e); if (x){ var at = o.clock ? o.clock() : Date.now(), left = root.TPDay ? Math.ceil(root.TPDay.now(at).till / 60000) /* not always by the next half hour: world-day.js, LIT */ : 30 - new Date(at).getUTCMinutes() % 30; say([0, 1].map(function(i){ return SOON[e.when][i].replace("{n}", Math.max(1, left)); })); } else { e.go(); if (o.told) o.told("go:" + e.id); } look = 0; return true; }
  function other(e){ return !!e.when && (e.when === "night") !== !!(o.night && o.night()); }
  function kept(name, to){ var H = {}; try { H = JSON.parse(localStorage.getItem("tp_near_hints") || "{}") || {}; if (to){ H[name] = to; localStorage.setItem("tp_near_hints", JSON.stringify(H)); } } catch(e){} return H[name] || 0; }
  function say(w, x){ x = x || {}; w = w && typeof w !== "string" ? w[o.lang && o.lang() === "ko" ? 1 : 0] : w || ""; if (x.hint){ if (kept(x.hint) >= 2 || o.mute && o.mute()) return; if (x.rank == null) x = Object.assign({}, x, { rank: 3, ms: reading(w) });
      /* what is told of a place stays with that place: whoever is set down elsewhere meanwhile isn't told of it there (Harvest's beds of verses had been told of at Village Square, 2 Jan 2027) */
      var p = o.me && o.me(), may = x.can, by = x.by, px = p && p.x, pz = p && p.z; if (p && x.rank === 3) x = Object.assign({}, x, { can: function(){ var m = o.me(); return !(o.mute && o.mute()) && !(m && Math.hypot(m.x - px, m.z - pz) > LEFT) && (!by || !o.there || o.there(by)) && (!may || may()); } }); /* and whatever wants quiet, a race above all, takes a hint down that stands already */ } words.say(w, x); }
  var done = {}; function did(name){ if (done[name]) return; if (o.told) o.told(name); done[name] = 1; if (kept(name) < 9) kept(name, 9); words.did(name); }
  function draw(){
    var off = !!(o.busy && o.busy()), n = off ? 0 : Math.max(0, P.ids.length - 1), ko = o.lang && o.lang() === "ko"; if (!n) open = false; names = !open ? {} : twice(P.ids.map(function(id){ var e = L.get(id); return e && !other(e) ? { id: id, word: e.word[ko ? 1 : 0], who: typeof e.who === "function" ? e.who() : e.who && e.who[ko ? 1 : 0] } : null; })); paint(b, P.ids[0], off);
    var s = n + "|" + open + ko; if (more._s !== s){ more._s = s; more.hidden = !n; more.classList.toggle("on", open); o.host.classList.toggle("nr-open", open); more.children[0].innerHTML = open ? "<svg viewBox='0 0 24 24' width='24' height='24' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round' style='display:block'><path d='M6 6l12 12M18 6L6 18'/></svg>" : "+" + n; more.setAttribute("aria-label", open ? ko ? "닫기" : "Close" : ko ? "여기서 할 수 있는 것 " + n + "개 더" : n + " more here"); more.setAttribute("aria-expanded", open); }
    rest.hidden = !open; for (var i = 0; i < Math.max(open ? n : 0, list.children.length); i++) paint(list.children[i] || button("nr-go nr-also", String(i + 1), i + 1, list), open ? P.ids[i + 1] : "", off);
    /* one width for all of them, as wide as the longest: asked for only when a word has changed */
    var k = b._s + open + [].map.call(list.children, function(e){ return e._s; }).join(); if (k !== list._k){ list._k = k; o.host.style.removeProperty("--nr-card"); if (open){ list.classList.add("sizing"); b.classList.add("sizing"); var w = b.offsetWidth; [].forEach.call(list.children, function(e){ if (!e.hidden) w = Math.max(w, e.offsetWidth); }); list.classList.remove("sizing"); b.classList.remove("sizing"); o.host.style.setProperty("--nr-card", (w + 1) + "px"); } o.host.style.setProperty("--nr-w", (b.offsetWidth || 0) + "px"); }
  }
  var names = {}; /* in the open card: whom each of two "Say hello" means */
  function paint(b, id, off){ var e = id && !off ? L.get(id) : null, x = e && other(e), W = e && (x ? OTHER[e.when] : e.word), ko = o.lang && o.lang() === "ko", w_ = e ? names[id] || W[ko ? 1 : 0] : "", s = e ? id + "|" + w_ + "|" + e.icon : ""; if (s === b._s) return; b._s = s; b._pre = b._is; b._at = real(); b._is = e ? [id, e.word] : null; b.hidden = !e; if (!e) return; b.classList.toggle("soon", !!x); b.children[0].innerHTML = /</.test(e.icon || "") ? "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'>" + e.icon + "</svg>" : e.icon && typeof RRG !== "undefined" ? RRG.ic(e.icon) : ""; b.children[1].textContent = w_; if (names[id]) b.setAttribute("aria-label", W[ko ? 1 : 0] + ": " + names[id]); else b.removeAttribute("aria-label"); b.classList.remove("in"); void b.offsetWidth; b.classList.add("in"); }
  function key(e){
    if (dead || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; var c = e.code, n = open && /^Digit([1-9])$/.exec(c), esc = open && e.key === "Escape"; if (c !== "KeyE" && c !== "KeyF" && c !== "KeyX" && !n && !esc) return; var t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) || document.querySelector("[aria-modal='true']")) return;
    if (n || esc){ /* while the rest lies open the digits are its own */ e.preventDefault(); e.stopImmediatePropagation(); if (esc) opened(false); else if (P.ids[+n[1]]) press(P.ids[+n[1]]); return; }
    if (c === "KeyX" ? P.ids.length > 1 && !more.hidden && (opened(!open), 1) : c === "KeyF" ? P.ids[1] && press(P.ids[1]) : press(meant(b))) e.preventDefault();
  }
  /* a tap beside the card shuts it; that tap still does what it is for */
  function beside(e){ if (open && !(e.target.closest && e.target.closest(".nr-rest, .nr-go, .nr-more"))) opened(false); }
  addEventListener("pointerdown", beside, true); addEventListener("keydown", key, true); addEventListener("pointerup", lifted); addEventListener("pointercancel", lifted);
  return {
    say: say, did: did, words: words, list: L, get now(){ return ids()[0] || ""; }, get two(){ return ids()[1] || ""; }, get more(){ return ids().slice(1); }, has: function(id){ return ids().indexOf(id) >= 0; }, get el(){ return b; }, press: press, open: opened, get opened(){ return open; } /* is the card open */,
    add: function(e){ L.set(e.id, e); if (!P.ids.length) look = 0; }, drop: function(id){ if (L.delete(id) && P.ids.indexOf(id) >= 0) look = 0; /* its place is given away with the next picture: whoever comes straight back with another word keeps it */ },
    /* I have just done something that changes everything here (got into a boat, jumped out of it): nothing of before keeps its place for the moment it is usually given */ fresh: function(){ P.ids = []; P.miss = {}; P.want = ""; look = 0; },
    step: function(dt){ if (dead) return; look -= dt; T += dt; if (open && stood){ var m = o.me(); if (!m || Math.hypot(m.x - stood[0], m.z - stood[1]) > AWAY) opened(false); } if (look <= 0){ look = .12; var A = all(L, o.me(), o.yaw ? o.yaw() : 0, o.night && o.night(), !!(o.high && o.high()), P.ids.slice(0, 2), o.may && o.may()); can = A.map(function(e){ return e.id; }); P.step(A, T, function(id){ return L.has(id); }, finger > real() ? "finger" : open ? "open" : ""); } draw(); words.step(dt, !!(o.hold && o.hold()), !!(o.fast && o.fast()), !!(o.hush && o.hush())); },
    end: function(){ if (dead) return; dead = true; o.host.classList.remove("nr-open"); removeEventListener("pointerdown", beside, true); removeEventListener("keydown", key, true); removeEventListener("pointerup", lifted); removeEventListener("pointercancel", lifted); b.remove(); more.remove(); rest.remove(); L.clear(); }
  };
};
root.TPNear.pick = pick; root.TPNear.picks = picks; root.TPNear.all = all; root.TPNear.gap = gap; root.TPNear.twice = twice; root.TPNear.places = places; root.TPNear.queue = queue; if (typeof module !== "undefined") module.exports = { twice: twice, pick: pick, picks: picks, all: all, gap: gap, places: places, queue: queue, reading: reading };
})(typeof window !== "undefined" ? window : globalThis);
