/* float.js · every window in the world floats in it, beside whoever one talks to
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "Itd be great if these uis in the overworld were floating over the world"; "not break immersion by pulling up a full screen menu
   every time interacting with the world. But also optimisation so that slow devices don't miss out on the experience".

   One talk with one speaker. What it says and shows grows out of the speaker and goes back into them; the camera glides to where the speaker and one's own character are
   both in the free part of the picture. On a phone held upright it all lies low, at most half the picture, and the two stand above it; on an open Fold, a phone on its
   side and a computer it hangs beside the speaker. Words stay flat and upright, placed by a point in the world.

     const f = TPFloat({ V, host, at, high, tall, clear, near, calm, play, label, who, back, done, cam, noBack })
        V       the village (square-walk.js)              host    the element the world is drawn in (its size counts)
        at      [x, z] of the speaker, or a function      high    where its mouth is, metres above the ground (.9)
        tall    how much of the speaker is to be seen, metres (a tree; without it a character)        clear   [[x, z]] who stands there and may not come between
        cam     false: the camera stays as it is, only the picture moves over a little (one's own bag, a door, while riding)
        aside   true: somebody only asks something in passing: stick, buttons and the picture stay as they are, and it lies above them
        angle   from which side one sees the two, where the speaker knows it better: radians from the line between them, or a function of that line's own direction
        quiet   nobody is speaking (one picks a helper who isn't there yet): no tail
        stage   { wide, tall } metres round the speaker that the picture holds for now instead of the two (coach.js shows something there), null: the two again. Read anew with every picture
        view    where the eye is, for whoever shows something larger than a speaker (the page of sand, beach.js): view({ w, h }) the free part of the picture as shares of its height → { eye, at }, in the land's own metres
        still   nobody steps back for the picture (both hold on to something). Else whoever stands right before the speaker takes a step back, so that nobody covers the speaker's face
        noBack  whoever calls has the phone's back button in hand already
        door    a function: the button it comes out of and goes back into (the bag), instead of the speaker; null while that isn't to be seen
        near    farther away than this, metres, and the talk is over (5)           label   the speaker's name, for screen readers     who   the same, to be read over its words
        back()  Escape and the phone's back button: true when something was taken back, else the talk ends           done()  once it is all over
     f.say(words, [{ word, icon, main, more, go }], note)      a speech bubble with up to three short answers. go() may say or show the next thing; without a word from it the talk ends
             more: a small line under an answer that says what one gets. With it the answers are a choice that stays: one under the other, a ring before each, the tick in the one that holds (main)
             note: a small line under the words
     f.show(node, { label, gone })     the small window: your own element, at most half the picture on a phone. It takes the bubble's place. Give its scrolling part overflow:auto; its most is var(--fl-most). gone() when it is over.
             tall: words one reads (a verse): on a phone it may take a little more than half, if it needs it; "all": a card to choose on, which in a low window may also use nearly all of its height
     f.hold(yes)      stand quite still (a question is open). Typing, scrolling and a pointer over it do so by themselves
     f.leave()        back into the speaker
     f.end()          the same at once, without a movement (the page goes)
     TPFloat.now      the talk that is open, or null: no blue button, no tap on a house meanwhile

   Its tail points at the speaker from any side and follows them; where they are out of the picture it bends to that edge (say-tail.js).
   Cheap: nothing here has a loop of its own, it moves with the world's picture (V.also) and only writes what has changed. At Low and Ultra low there is no blur,
   no drift and no glow. Reduced motion: it stands still and only fades. Checked by tests/float.mjs; the plan: 13pages/friends-together/SCREEN.md. */
(function(root){
"use strict";
var GAP = 12, ROOM = 1.65, FREE = 1.2 /* so far to the side of the line from the eye to the speaker I stand, or a koala's ear and hat hide half a face (.95 until 2 Jan 2027) */, clamp = function(x, a, b){ return Math.min(b, Math.max(a, x)); };
/* where it lies and what stays free of it, both in px of the picture. high_: what can be seen above a phone's keyboard. side: 1 the speaker stands at the right */
function place(W, H, seen, size, side, safe){
  var low = W < 600 && H >= W, m = low ? (root.TPCosy && TPCosy.ON ? 14 : 10) : Math.max(GAP, Math.round(Math.min(W, H) * .035)), typing = seen < H - 120, foot = m + (typing ? 0 : safe || 0), w, most;
  if (low || typing && W < 600){ w = W - 2 * m; most = Math.floor(seen * (typing ? .62 : size === "all" ? seen < 700 ? .82 : .735 : size === "tall" ? .62 : size === "say" && seen < 600 ? .535 : .5)) - foot; return { low: true, w: Math.min(w, 460), most: most, tight: (size === "tall" || size === "all") && !typing ? Math.floor(seen * .5) - foot < 360 : most < 360, m: m, foot: foot }; }
  w = size === "say" ? Math.min(340, Math.round(W * .42)) : Math.min(440, Math.round(W * (W < 900 ? .5 : .4))); var thin = seen < 520 || size === "all" && seen < 640; most = Math.min(size === "say" ? 420 : 620, seen - 2 * (thin ? 10 : Math.max(m, Math.round(seen * .08))));
  return { low: false, w: w, most: most, tight: most < 360, m: thin ? 10 : m, foot: foot, side: side };
}
root.TPFloatCore = { place: place };
if (typeof document === "undefined") return;

function Talk(o, from_, going){
  var V = o.V, host = o.host, K = V.look, dead = false, open = true, held = false, kind = "", back = document.activeElement, scrolled = 0, over_ = false, pushed = false, lastT = 0, shown = 0;
  var calm = typeof o.calm === "function" ? o.calm : function(){ return !!o.calm; }, play = o.play || function(){}, eased = function(){ return root.TPGL ? TPGL.eased() : 0; }, plain = function(){ return calm() || eased() >= 4; };      // Low and Ultra low; the blur goes one step earlier
  var at = function(){ return typeof o.at === "function" ? o.at() : o.at; }, mouth = o.high || .9;
  var E = document.createElement("div"); E.className = "fl"; E.innerHTML = '<div class="fl-move"><div class="fl-in"><div class="fl-box" role="dialog" aria-modal="false" tabindex="-1"></div></div></div>'; E.classList.toggle("by-keys", keys); host.appendChild(E);
  var move = E.firstChild, inn = move.firstChild, box = inn.lastChild, tip = root.TPTail(inn, { before: box, most: 28, wide: 14 }), L = null, P = { x: 0, y: 0, vx: 0, vy: 0, amp: 0, t: Math.random() * 9, w: "" }, A = null, rest = null;
  if (!o.aside) host.classList.add("fl-on"); T.now = null;

  /* ── the picture ── the speaker, and me, in what the window leaves free ── */
  var cam = { k: 0, e: null, a: null, sx: 0, sy: 0, ang: null, yaw0: K.to.yaw, swing: 0, side: 1 }, had = K.view, tmp = null, eye_ = null, near_ = null, ow = "";
  /* how high something solid stands there, or -99: posts, benches, walls and rails too (move-ground.js), not what only hangs above */
  function solid(x, z){ var G = V.moves && V.moves.G, h; if (!G || !G.known) return V.tall(x, z); h = V.map.height(x, z); x = G.wall(x, z, h + .05); return x > h + .15 ? x : -99; }
  /* how high an awning, an eave or a crown hangs there over the ground one walks on, or 0 */
  function over(x, z){ var G = V.moves && V.moves.G, h; if (!G || !G.known) return 0; h = G.above(x, z); return h > V.map.height(x, z) + 1.2 ? h : 0; }
  /* am I in the leaves of one of these trees? A fir is a cone, any other a ball on its trunk (village-painted.js, SHAPE) */
  function leaves(T, x, y, z){ for (var i = 0; i < T.length; i++){ var t = T[i], h = (y - t.y) / t.k, d = Math.hypot(x - t.x, z - t.z) / t.k; if (t.fir ? h > .4 && h < 4.7 && d < 1.75 * (4.7 - h) / 4 + .15 : h > 1.3 && h < 4.1 && d < 1.55 * Math.sqrt(Math.max(0, 1 - Math.pow((h - 2.7) / 1.4, 2)))) return true; } return false; }
  /* what stands in the way from there: a post before one of the two, or right before the glass. The world thins such things out by itself while one walks; in a talk a half faded post stood before the guide's feet
     (the main chat's look at a picture, 30 Dec 2026), so another side is taken. → [before the two, near the eye] */
  function inWay(ang, me, s){
    var W = host.clientWidth, H = host.clientHeight, q_ = Math.atan2(me.x - s[0], me.z - s[1]) + ang, side = (s[0] - me.x) * Math.cos(q_) - (s[1] - me.z) * Math.sin(q_) >= 0 ? 1 : -1, K_ = !L ? {} : L.low || side === L.side ? L : { x: W - L.x - L.w, y: L.y, w: L.w, h: L.h, free: { x: W - L.free.x - L.free.w, y: L.free.y, w: L.free.w, h: L.free.h } } /* from there the window goes to the other side */, F = K_.free || (H > W ? { w: W, h: H * .5 } : { w: Math.max(W * .5, W - 440), h: H }), low = L ? L.low : H > W && W < 600, P_ = pose(ang, me, s, F, low, W, H, V.cam.fov), e = P_[0], g = P_[1], n = 0, near = 0, face = 0, T = (V.map.trees || []).filter(function(t){ return Math.hypot(t.x - e[0], t.z - e[2]) < 9; });
    var vx = g[0] - e[0], vz = g[2] - e[2], vy = g[1] - e[1], l = Math.hypot(vx, vz) || 1; vx /= l; vz /= l; vy /= l;
    function ray(x, y, z, far, stop, land){ var L_ = Math.hypot(x - e[0], z - e[2]), k, was_ = 0; for (k = .4; k < Math.min(far, L_ - stop); k += .16){ var Y, t = k / L_, h = solid(e[0] + (x - e[0]) * t, e[2] + (z - e[2]) * t); Y = e[1] + (y - e[1]) * t; if (h > -90 && h > Y + .03 || land && V.map.height(e[0] + (x - e[0]) * t, e[2] + (z - e[2]) * t) > Y + .05 /* a hill's crown */ || T.length && leaves(T, e[0] + (x - e[0]) * t, Y, e[2] + (z - e[2]) * t)) return true; h = over(e[0] + (x - e[0]) * t, e[2] + (z - e[2]) * t); if (h){ h -= Y; if (was_ && h > 0 !== was_ > 0) return true; } was_ = h; } return false; }      /* through a roof from below or above; what one looks along under is in nobody's way */
    [[s, (o.tall || 1.25)], [[me.x, me.z], me.tall || 1.3]].forEach(function(X, i){ if (o.tall && !i) return; var y = V.map.height(X[0][0], X[0][1]); [[.03, 1], [.2, 1], [.5, 1.5], [.92, 3]].forEach(function(u){ (i ? [-.7, -.35, 0, .35, .7] /* the world opens a window as wide as this on me */ : [-.45, -.22, 0, .22, .45]).forEach(function(w){ if (ray(X[0][0] + vz * w, y + X[1] * u[0], X[0][1] - vx * w, 99, Math.abs(w) > .4 ? .6 : .34, u[0] > .1 && Math.abs(w) < .3)){ n += Math.abs(w) > .4 ? .5 : u[1]; if (u[1] > 1 && Math.abs(w) < .3) face++; }; }); }); });
    /* what the world thins out before the glass (land-light.js: up to 3.4 metres), wherever it would show in the picture beside the window; over a phone's low window their feet stand right above it (lower()) */
    var px = Math.tan(V.cam.fov * Math.PI / 360) / (H / 2), cx = F.x + F.w / 2 || W / 2, cy = F.y + F.h / 2 || H / 4, end = low ? H * .5 : H, foot = (V.map.height(s[0], s[1]) - e[1]) / l, x, y; for (x = .03; x < 1; x += .094) for (y = .02; y < 1; y += .16){ var X = x * W, Y = y * end, up = low ? vy + (foot - vy) * (Y - cy) / Math.max(40, end - cy) : vy - (Y - cy) * px, si = (X - cx) * px; if (L && !low && X > K_.x && X < K_.x + K_.w && Y > K_.y && Y < K_.y + K_.h) continue; if (ray(e[0] + (vx - vz * si) * 5, e[1] + up * 5, e[2] + (vz + vx * si) * 5, 3.7, 0)){ near++; break; } }
    x = over(e[0], e[2]); if (x && Math.abs(x - e[1]) < 1.1) near += 6; /* the eye right under a stall's roof or on it: half the picture was its thinned out rim (float.mjs, clear; 2 Jan 2027) */
    return [n, near, face];
  }
  /* whoever else of the village stands about here: the picture isn't taken from behind their hat (the book quokka's filled a corner of it while one read the noticeboard, 2 Jan 2027) */
  function company(s, me){ var N = root.TPSquare && root.TPSquare.near, L_ = []; if (!N || !N.list || !N.list.forEach) return L_; N.list.forEach(function(e, id){ if (!/^(m-|guide$|coach$|postie$)/.test(id)) return; var q = typeof e.at === "function" ? e.at() : e.at; if (q && Math.hypot(q[0] - s[0], q[1] - s[1]) > .6 && Math.hypot(q[0] - me.x, q[1] - me.z) < 9) L_.push(q); }); return L_; }
  function choose(me){      // from which side: where nothing stands between, the speaker's face more than mine
    var s = at(), dx = me.x - s[0], dz = me.z - s[1], a = Math.atan2(dx, dz), mx = (me.x + s[0]) / 2, mz = (me.z + s[1]) / 2, y = V.map.height(s[0], s[1]) + 1, best = null, cur = K.yaw, like = o.angle == null ? null : typeof o.angle === "function" ? o.angle(a) : o.angle; var stand = company(s, me);
    /* whoever asks for a side of their own (like) gets it, or the nearest one with a clear view */
    var L_ = like == null ? [.95, -.95, 1.25, -1.25, .6, -.6, 1.5, -1.5, .3, -.3, .8, -.8, 1.1, -1.1] : [0, .15, -.15, .3, -.3, .45, -.45, .6, -.6].map(function(b){ return like + b; }).concat(o.tall ? [] : [-like, -like - .15, -like + .15, -like - .3, -like + .3, -like - .5]);
    L_.forEach(function(b, i){ var n = Math.sin(a + b), c = Math.cos(a + b), bad = like == null ? Math.min(i, 9) * .35 : i > 8 ? 2.5 : Math.abs(b - like) * 3, r, w; for (r = .8; r < 8.6; r += .3) if (V.tall(mx + n * r, mz + c * r) > y + r * .14 - .2) bad += (9 - r) * 1.4;
      (o.clear || []).concat(stand).forEach(function(g){ [mx, s[0], me.x].forEach(function(X, j){ var Z = [mz, s[1], me.z][j], ex = mx + n * 6, ez = mz + c * 6, vx = X - ex, vz = Z - ez, k = clamp(((g[0] - ex) * vx + (g[1] - ez) * vz) / (vx * vx + vz * vz), 0, 1); if (k < .97 && Math.hypot(g[0] - ex - vx * k, g[1] - ez - vz * k) < .95) bad += 3; }); });
      if (!o.tall && Math.cos(b) > -.2) bad += Math.max(0, FREE - Math.hypot(dx, dz) * Math.abs(Math.sin(b))) * 7;      // my back never before the speaker's face
      if (o.tall) bad += Math.max(0, .75 - Math.abs(b)) * 8;      // my back never before what is read
      else if (like != null) bad += Math.max(0, .5 - Math.abs(b)) * 6 + Math.max(0, Math.abs(b) - 1.2) * 6;      // nor from behind the speaker
      if (like == null) bad += Math.abs(Math.atan2(Math.sin(a + b - cur), Math.cos(a + b - cur))) * .55; if (best && bad >= best.bad) return; w = inWay(b, me, s); bad += (w[0] ? 4 + w[0] * 1.2 : 0) + (w[1] ? 2 + w[1] : 0); if (!best || bad < best.bad) best = { bad: bad, b: b, way: w, back: o.tall ? 0 : Math.max(0, FREE - Math.hypot(dx, dz) * Math.abs(Math.sin(b))) }; });
    cam.ang = best.b; cam.way = best.way; cam.back = best.back; cam.fit = !!L; cam.a0 = a; var q = a + cam.ang; cam.side = (s[0] - mx) * Math.cos(q) - (s[1] - mz) * Math.sin(q) >= 0 ? 1 : -1;
  }
  /* no side shows us both clearly, right beside a post or behind a bench: I step to where one does, once in a talk. So do I when every other side is shut and my own back stands before the speaker's face (the merchant at the beach, 2 Jan 2027) */
  var aside_ = false; function step_aside(me){
    var s = at(), w = cam.way; if (aside_ || !w || !(w[0] || w[1] || cam.back > .2) || o.still || o.stage || o.cam === false || !V.G.to || !L || me.going || me.riding || V.G.doing && V.G.doing("me")) return; aside_ = true; var d = clamp(Math.hypot(me.x - s[0], me.z - s[1]), ROOM, 2.6), a = Math.atan2(me.x - s[0], me.z - s[1]), keep = [cam.ang, cam.way, cam.side, cam.back], from = w[0] * 1.2 + w[1];
    [.4, -.4, .8, -.8, 1.2, -1.2, 1.7, -1.7].some(function(b){ var x = s[0] + Math.sin(a + b) * d, z = s[1] + Math.cos(a + b) * d; if (!V.map.free(x, z) || Math.abs(V.map.height(x, z) - V.map.height(s[0], s[1])) > .35) return false; choose({ x: x, z: z, tall: me.tall }); if (cam.way[0] || cam.way[1] || cam.back > .2) return false; keep = null; V.G.to(x, z, Math.atan2(s[0] - x, s[1] - z)); return true; });
    if (keep){ cam.ang = keep[0]; cam.way = keep[1]; cam.side = keep[2]; cam.back = keep[3]; }
  }
  /* whoever stands nose to nose with the speaker covers their face from nearly every side (the owner's picture, 30 Dec 2026): a step back, or to the side where there is no room, and then the talk */
  function room(){
    var m = V.G.me, s = at(); if (o.still || o.tall || o.cam === false || !m || !s || !V.G.to || m.riding || V.G.doing && V.G.doing("me") === "sit") return; var d = Math.hypot(m.x - s[0], m.z - s[1]), a = d > .05 ? Math.atan2(m.x - s[0], m.z - s[1]) : 0; if (d < .03 /* that is me speaking */) return;
    if (d >= ROOM - .25){ var q = Math.atan2(s[0] - m.x, s[1] - m.z); if (!m.going && Math.abs(Math.atan2(Math.sin(q - m.q), Math.cos(q - m.q))) > .5) V.G.to(m.x, m.z, q); return; }      // whoever stands with their back to the speaker turns round
    /* all the way round, for whoever stands on a bridge or at the water's edge behind them; the ground may be a step higher or lower there */
    [.35, .8].some(function(h){ return [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.5, -1.5, 2, -2, 2.5, -2.5, Math.PI].some(function(b){ var x = s[0] + Math.sin(a + b) * ROOM, z = s[1] + Math.cos(a + b) * ROOM; if (!V.map.free(x, z) || Math.abs(V.map.height(x, z) - V.map.height(s[0], s[1])) > h) return false; V.G.to(x, z, Math.atan2(s[0] - x, s[1] - z)); return true; }); });
  }
  function view(C, me, dt){
    if (dead || !open || !me) return null; if (o.view){ if (!L || !host.clientWidth) return cam.last || null; var z_ = o.view({ w: L.free.w / host.clientHeight, h: L.free.h / host.clientHeight, tan: Math.tan((V.cam ? V.cam.fov : 45) * Math.PI / 360) }), e_ = calm() || !cam.e ? 1 : 1 - Math.exp(-dt * 4); if (!cam.e){ cam.e = z_.eye.slice(); cam.a = z_.at.slice(); } else for (var j_ = 0; j_ < 3; j_++){ cam.e[j_] += (z_.eye[j_] - cam.e[j_]) * e_; cam.a[j_] += (z_.at[j_] - cam.a[j_]) * e_; } return cam.last = { eye: cam.e, at: cam.a }; } var s = at(), W = host.clientWidth, H = host.clientHeight; if (!L || !W) return cam.last || null;
    var am = Math.atan2(me.x - s[0], me.z - s[1]) - cam.a0; if (cam.ang === null || !cam.fit || !cam.s || o.tall && Math.abs(Math.atan2(Math.sin(am), Math.cos(am))) > .15 /* the board, from the step that was just taken: it was shown from its back */ || Math.hypot(s[0] - cam.s[0], s[1] - cam.s[1]) + Math.hypot(me.x - cam.s[2], me.z - cam.s[3]) > .9 && !me.going){ var side = cam.side; choose(me); step_aside(me); cam.s = [s[0], s[1], me.x, me.z]; if (cam.side !== side) lay(); }      // now that it is known how much room the window leaves; or one of the two has moved to another spot: looked at anew
    var sw = clamp(Math.atan2(Math.sin(K.to.yaw - cam.yaw0), Math.cos(K.to.yaw - cam.yaw0)), -.5, .5); cam.swing += (sw - cam.swing) * (1 - Math.exp(-dt * 6));      // a finger can still look round the two a little
    var P_ = pose(cam.ang + cam.swing, me, s, L.free, L.low, W, H, C.fov), e = P_[0], g = P_[1], h = calm() || !cam.e ? 1 : 1 - Math.exp(-dt * 5);
    if (!cam.e){ cam.e = e.slice(); cam.a = g.slice(); } else for (var i = 0; i < 3; i++){ cam.e[i] += (e[i] - cam.e[i]) * h; cam.a[i] += (g[i] - cam.a[i]) * h; }
    return cam.last = { eye: cam.e, at: cam.a, /* nobody's face is hidden: then the world opens no window on me either, a bench before my feet is a bench */ clear: !!cam.way && cam.way[2] < 2 };
  }
  /* where the eye stands and where it looks, ang from the line between the two: what view() does and what choose() tries out */
  function pose(ang, me, s, F, low, W, H, fov){
    var dx = me.x - s[0], dz = me.z - s[1], far = Math.hypot(dx, dz), d = Math.min(3.2, far), a = Math.atan2(dx, dz), mid = d * (low ? .55 : .44) /* Roo and Wally have a tail behind them */, mx = s[0] + Math.sin(a) * mid, mz = s[1] + Math.cos(a) * mid, y = V.map.height(s[0], s[1]), tan = Math.tan(fov * Math.PI / 360);
    var q = a + ang, G = o.stage, wide = G ? G.wide : d * Math.abs(Math.sin(ang)) + (low ? 1.95 : W < 900 ? 2.05 : 2.4 /* a koala's ears, too: one stood cut off at the picture's edge (2.05 until 2 Jan 2027) */), tall = G ? G.tall : Math.max(1.85, (me.tall || 1.3) + .62, o.tall || 0), r = clamp(Math.max(tall * 1.06 / (2 * tan * F.h / H), wide / (2 * tan * F.w / H)), 3.3, G ? 12 : 9), n = Math.sin(q), c = Math.cos(q);
    // where little room is left beside the window, the glance moves towards me until I am in the picture: at the thick tree, on an open Fold, one stood just past its edge (29 Dec 2026)
    var half = r * tan * F.w / H - .35, sn = Math.abs(Math.sin(ang)), to = far - half / Math.max(.05, sn + half * Math.cos(ang) / r); if (G){ var hw = G.wide / 2, ext = d * Math.abs(Math.sin(ang)) + .8, off = F.w > F.h * 1.1 && ext > hw ? (ext - hw) / 2 : 0; mx = s[0] + Math.sin(a) * off; mz = s[1] + Math.cos(a) * off; if (off) r = clamp(Math.max(r, (hw + ext) / (2 * tan * F.w / H)), 3.3, 12); } /* where there is width enough I stay in the picture too */ else if (to > mid) { mx = s[0] + Math.sin(a) * to; mz = s[1] + Math.cos(a) * to; }
    /* whoever of the two is nearer to the eye reaches farther down in the picture: back until their feet are in it (beside a window at the side; over a phone's, lower() sees to it) */
    if (!G && !low && !o.tall){ var p = Math.max(0, (me.x - mx) * n + (me.z - mz) * c), most = tan * Math.min(1, F.h / H) * .93, e_; for (; r < 8; r += .08){ e_ = 1 + r * .13; if (e_ / Math.max(.3, r - p) - (e_ - tall * .47) / r < most) break; } }
    /* over a hill's crown or a bank one looks from a little higher, until both stand there down to their feet: on the lighthouse's hill the grass hid everybody up to the belt (2 Jan 2027) */
    var ey = y + 1.0 + r * .13, up_ = ey, ex = mx + n * r, ez = mz + c * r; if (!o.tall) [s, [me.x, me.z]].forEach(function(f){ var fy = V.map.height(f[0], f[1]) + .04, t, g; for (t = .1; t < .9; t += .08){ g = V.map.height(ex + (f[0] - ex) * t, ez + (f[1] - ez) * t) + .05; if (g > ey + (fy - ey) * t) up_ = Math.max(up_, (g - t * fy) / (1 - t)); } }); ey = Math.min(up_, ey + 1.5);
    return [[ex, ey, ez], [mx, y + tall * .47, mz]];
  }
  /* over a phone's low window both stand whole, their feet just above it: the picture comes down (or goes up) until they do */
  var down = 0; function lower(dt){
    if (!L.low || o.view || o.tall || o.aside || o.stage || o.cam === false || !A || !A.foot || L.seen < L.H - 120) return down = 0; var e = L.free.y + L.free.h - A.foot; if (Math.abs(e) > 3) down = clamp(down + e * (calm() ? .5 : 1 - Math.exp(-dt * 3)), -L.H * .12, L.H * .42); return down;
  }
  /* the glass is shifted instead of the head being turned: walls stay upright, and a tap still finds what lies under it */
  /* does it still have our shift? After a race the race's own camera wiped it with every picture, and it was given back only once it had moved by half a dot: as the window came to rest, the whole world jumped aside and
     back, picture by picture (the owner, 2 Jan 2027: "on this page there is flickering in the beginning", "world behind it"; tests/window-calm.mjs). So it is looked at each time */
  function holds(C){ var q = C.view; return q === undefined /* under water there is no such glass (reef.js) */ || !!q && q.enabled && Math.abs(q.offsetX - cam.sx) < .5 && Math.abs(q.offsetY - cam.sy) < .5; }
  function shift(dt){
    var W = host.clientWidth, H = host.clientHeight, F = L && open ? L.free : null, x = F ? W / 2 - (F.x + F.w / 2) : 0, y = F ? H / 2 - (F.y + F.h / 2) - lower(dt) : 0, h = calm() ? 1 : 1 - Math.exp(-dt * (open ? 4.2 : 5.5)); cam.sx += (x - cam.sx) * h; cam.sy += (y - cam.sy) * h;
    if (Math.abs(x - cam.sx) < .3) cam.sx = x; if (Math.abs(y - cam.sy) < .3) cam.sy = y; var w = Math.round(cam.sx * 2) / 2 + "," + Math.round(cam.sy * 2) / 2 + "," + W + "," + H; if (w === cam.w && (!cam.sx && !cam.sy || [V.cam, V.ground.flat].every(holds))) return; cam.w = w;
    [V.cam, V.ground.flat].forEach(function(C){ if (!cam.sx && !cam.sy) C.clearViewOffset(); else C.setViewOffset(W, H, cam.sx, cam.sy, W, H); });
  }
  if (o.cam !== false) K.view = view; if (from_){ cam.sx = from_[0]; cam.sy = from_[1]; }

  /* ── where it lies ── */
  var highest = 0;      // the tallest it has been in this talk: the two stand still above it while words come and go
  function seen(){ var v = root.visualViewport; return v && v.scale < 1.05 ? Math.min(host.clientHeight, v.height + Math.max(0, v.offsetTop)) : host.clientHeight; }
  function lay(){
    if (dead) return; var W = host.clientWidth, H = host.clientHeight, top = root.visualViewport && visualViewport.scale < 1.05 ? Math.max(0, visualViewport.offsetTop) : 0, S = seen(), safe = parseFloat(getComputedStyle(E).paddingBottom) || 0; if (!W) return;
    var p = place(W, H, S, kind === "show" && content && content.tall ? content.tall === "all" ? "all" : "tall" : kind, cam.side, safe); E.classList.toggle("is-low", p.low); E.classList.toggle("is-tight", p.tight); E.classList.toggle("is-left", !p.low && p.side < 0); box.style.width = p.w + "px"; box.style.maxHeight = p.most + "px"; box.style.setProperty("--fl-most", p.most + "px"); /* before it is measured: on a phone held sideways it was laid twice, and jumped */ var h = Math.min(p.most, box.offsetHeight), x, y, free;
    var lid = top + (H < 460 ? 10 : 62);      // the place's name and the line of words at the top
    /* a bubble hangs at its speaker's height, a window in the middle; the free part is told for the tallest it may become, so that the picture stands still while it grows */
    if (p.low){ x = Math.round((W - p.w) / 2); y = S - p.foot - h; highest = Math.max(highest, h); free = { x: 0, y: lid, w: W, h: Math.max(120, S - p.foot - (S < H - 120 ? h : highest) - lid - 14) }; }
    else { x = p.side > 0 ? W - p.m - p.w - (H < 460 ? 0 : Math.round(W * .015)) : p.m + Math.round(W * .015); y = Math.round(Math.max(top + p.m, (S + top - h) * (kind === "say" ? .42 : .5))); free = p.side > 0 ? { x: 0, y: top, w: x - 14, h: S - top } : { x: x + p.w + 14, y: top, w: W - x - p.w - 14, h: S - top }; }
    if (o.aside){ if (p.low || H < 460){ x = Math.round((W - p.w) / 2); y = H < 460 ? 10 : lid; } free = { x: 0, y: 0, w: W, h: H }; }      // above everything there is to press, and the picture stays where it is
    var was = L; L = { x: x, y: y, w: p.w, h: h, low: p.low, above: !!o.aside && (p.low || H < 460), side: p.side, free: free, W: W, H: H, top: top, seen: S }; if (!was || was.x !== x || was.y !== y || was.h !== h || was.w !== p.w || was.low !== p.low){ inn.style.left = x + "px"; inn.style.top = y + "px"; rest = null; P.w = ""; tail(); }
    E.classList.toggle("is-rich", eased() < 2 && !plain());
  }
  /* a point in the world as px of the picture, with k: how many of them a metre is there. out: it isn't in it (behind me, or past an edge); then x and y only say which way it is */
  function seenAt(x, y, z){
    var C = V.cam; tmp = V.ground.show(x, y, z, tmp || C.position.clone()); eye_ = (eye_ || tmp.clone()).copy(tmp).applyMatrix4(C.matrixWorldInverse); var deep = -eye_.z, k = L.H / (2 * Math.tan(C.fov * Math.PI / 360) * Math.max(.4, deep));
    if (deep < .2) return { x: eye_.x < 0 ? -L.W : 2 * L.W, y: L.H / 2, out: true, k: k }; tmp.project(C); x = (tmp.x + 1) / 2 * L.W; y = (1 - tmp.y) / 2 * L.H; return { x: x, y: y, out: x < 4 || x > L.W - 4 || y < 4 || y > L.H - 4, k: k };
  }
  /* the speaker's mouth: at the front of a face, and the face is turned to me. own: that is me, and nothing points at whoever listens. foot: how low the feet of the two reach, no bubble over them */
  function where(){
    var s = at(), m = V.G.me; if (!s || !V.cam || !L) return null; var d = m ? Math.hypot(m.x - s[0], m.z - s[1]) : 0, f = !o.tall && d > .5 ? .2 / d : 0, p = seenAt(s[0] + (m ? (m.x - s[0]) * f : 0), V.map.height(s[0], s[1]) + mouth, s[1] + (m ? (m.z - s[1]) * f : 0)); p.own = !!m && d < .03;
    if (m && !p.own){ var c = seenAt(m.x, m.y + (m.tall || 1.3) * .5, m.z); p.me = c.x; c = seenAt(m.x, m.y, m.z).y; p.foot = Math.max(c, seenAt(s[0], V.map.height(s[0], s[1]), s[1]).y); } return p;
  }
  /* at once where it belongs, not on the way there: it is seen only from now on, or grows out of the bubble that stood here */
  function settle(){ if (!A || !L) return; near_ = null; var B = pull(); P.x = clamp(B.x, 4 - L.x, L.W - 4 - L.w - L.x); P.y = clamp(B.y, L.top + 4 - L.y, L.seen - 4 - L.h - L.y); P.vx = P.vy = 0; move.style.transform = P.w = "translate3d(" + Math.round(P.x) + "px," + Math.round(P.y) + "px,0)"; }
  /* the tail (say-tail.js): short, its tip a little beside the head, in the free room between the two of us (beside a phone's low window) or at the cheek (a window at the side), and never over the body */
  function tail(){
    if (!L || !A) return; var x = A.x - L.x - P.x, y = A.y - L.y - P.y, wavy = root.TPCosy && TPCosy.ON ? (kind === "say" ? 4 : 7) : 0, e = { r: 28, out: wavy }, by = Math.min(.40, mouth * .45) * A.k, to = A.me != null && A.x > A.me ? -1 : 1;
    if (A.own || o.quiet) tip.none(); else if (A.out) tip.away(L.w, L.h, A.x < L.W / 2 ? -1 : 1, L.low, e);
    else if (L.above) tip.aim(L.w, L.h, [[x, y - .3 * A.k, 0, x > L.w / 2 ? -14 : 14]], e); else if (L.low) tip.aim(L.w, L.h, [[x + to * by * .55, y + .06 * A.k, 2, to * 16]], e);
    else tip.aim(L.w, L.h, [[x + (L.side > 0 ? 1 : -1) * by, y, 4, 14]], e);
    if (gate) return; var g = Math.round(clamp(x, -L.W, L.W * 2)) + "px " + Math.round(clamp(y, -L.H, L.H * 2)) + "px"; if (g !== ow && (!ow || shown > .5 || !E.classList.contains("in")) /* while it grows it grows out of one spot: that spot swayed along with whoever holds the bag */) inn.style.transformOrigin = ow = g;
  }
  /* a bubble comes to its speaker, so that the tail can stay short: at the side to their cheek. On a phone it lies low and the two come to it (lower). It stays there while they only sway */
  function pull(){
    var x = 0, y = 0; if (kind === "say" && !A.out && !A.own && !o.tall && L.seen > L.H - 120){ if (L.above) y = clamp(A.y - .3 * A.k - 30 - L.y - L.h, 0, L.H * .24); else if (o.aside) x = y = 0; else if (L.low) y = 0; else { x = A.x + (L.side > 0 ? 1 : -1) * (.45 * A.k + 34) - (L.side > 0 ? L.x : L.x + L.w); x = L.side > 0 ? Math.min(0, x) : Math.max(0, x); y = A.y - L.y - L.h * .62; } }
    if (!near_ || Math.abs(near_.x - x) > 20 || Math.abs(near_.y - y) > 20) near_ = { x: x, y: y }; return near_;
  }
  /* once a picture of the world: follows the speaker softly, drifts a little, and stands on whole points while one reads closely */
  /* a list that goes on below the window's edge says so: it fades out there, and a small arrow waits until the end is reached. A button cut in half looked like a broken card (30 Dec 2026) */
  var goes = document.createElement("span"), soon_ = 0, long_ = null; goes.className = "fl-more"; goes.setAttribute("aria-hidden", "true"); goes.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>'; inn.appendChild(goes);
  function below(){
    var e = null, n = 0; [box].concat([].slice.call(box.querySelectorAll("div, form, section, ul"))).forEach(function(x){ var d = x.scrollHeight - x.clientHeight; if (d > 4 && x.clientHeight > 60 && d > n && /auto|scroll/.test(getComputedStyle(x).overflowY) && !x.classList.contains("is-long") /* a long verse has its own arrow (world-verse.js): two of them stood side by side */){ e = x; n = d; } });
    var on = !!e && e.scrollHeight - e.scrollTop - e.clientHeight > 14 /* less than a line: only the rim of a card, and an arrow lay over it for nothing */, foot = null; if (on){
      /* a button that stays at the foot (position:sticky): what goes on is what lies behind it */ [].forEach.call(e.querySelectorAll("button, .wv-two"), function(x){ if (x.offsetHeight && getComputedStyle(x).position === "sticky" && x.getBoundingClientRect().top > e.getBoundingClientRect().top + e.clientHeight / 2) foot = x; });
      if (foot){ var end = -1e9; [e, foot.parentNode].forEach(function(p){ [].forEach.call(p.children, function(x){ if (x !== foot && !x.contains(foot) && x.offsetHeight) end = Math.max(end, x.getBoundingClientRect().bottom); }); }); on = end - foot.getBoundingClientRect().top > 4; }
      else { var all = document.createRange(); all.selectNodeContents(e); on = all.getBoundingClientRect().bottom - e.getBoundingClientRect().bottom > 4; } }      // only the window's own room is left below: nothing more to come, so no arrow over the last row (the bag on a tablet, 2 Jan 2027)
    if (long_ && long_ !== e) long_.classList.remove("fl-cut"); long_ = e; if (e) e.classList.toggle("fl-cut", on); goes.classList.toggle("on", on); if (on){ var b = box.getBoundingClientRect(), r = e.getBoundingClientRect(), k = box.offsetHeight / Math.max(1, b.height), up = foot ? Math.round((r.bottom - foot.getBoundingClientRect().top) * k + 9) : 0;      // the fade and the arrow above it, never over it
      e.classList.toggle("fl-foot", !!foot); e.style.setProperty("--fl-foot", up + "px"); var room = Math.round((b.bottom - r.bottom) * k), edge = !foot && room > 30; /* a list with something under it: the arrow sits on its rim, never on a row somebody reads or presses (2 Jan 2027) */ goes.classList.toggle("on-rim", edge); e.classList.toggle("on-rim", edge); goes.style.bottom = (edge ? room - 13 : Math.max(0, room) + 5 + up) + "px"; } else if (e) e.classList.remove("fl-foot");
  }
  function step(dt){
    if ((soon_ -= dt) < 0){ soon_ = .3; if (open) below(); }
    if (dead) return; if (V.G.me && open){ var s = at(), m = V.G.me; if (!s || Math.hypot(m.x - s[0], m.z - s[1]) > (o.near || 5)){ leave(); return; } } shift(dt); if (!L) return; var night = V.time < .5; if (night !== P.night) E.classList.toggle("is-night", P.night = night); A = where() || A; if (!A) return; if (!open) return;
    if (!E.classList.contains("in") && kind && (K.in || 0) >= .74) out();
    shown += dt; if (!rest || shown < 1.5 || !P.t0 && (P.t0 = 1)){ rest = rest || { x: A.x, y: A.y }; if (shown < 1.5){ rest.x = A.x; rest.y = A.y; } }      // the camera is still on its way
    var still = held || over_ || performance.now() - scrolled < 700 || box.contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName), lite = plain(), B = pull(), tx = B.x, ty = B.y;
    if (!lite){ P.amp += ((still ? 0 : 1) - P.amp) * (1 - Math.exp(-dt * 4)); if (!still) P.t += dt; tx += clamp((A.x - rest.x) * .22, -16, 16) + Math.sin(P.t * .7) * 2.2 * P.amp; ty += clamp((A.y - rest.y) * .22, -12, 12) + Math.sin(P.t * .95 + 1) * 3.4 * P.amp; }
    if (still && P.amp < .05){ tx = Math.round(P.x); ty = Math.round(P.y); P.x = tx; P.y = ty; P.vx = P.vy = 0; } else { var k = 34, c = 2 * Math.sqrt(k); P.vx += ((tx - P.x) * k - P.vx * c) * dt; P.vy += ((ty - P.y) * k - P.vy * c) * dt; P.x += P.vx * dt; P.y += P.vy * dt; }
    P.x = clamp(P.x, 4 - L.x, L.W - 4 - L.w - L.x); P.y = clamp(P.y, L.top + 4 - L.y, L.seen - 4 - L.h - L.y); var q = Math.max(1, Math.round((root.devicePixelRatio || 1) * 2)), w = "translate3d(" + Math.round(P.x * q) / q + "px," + Math.round(P.y * q) / q + "px,0)"; if (w !== P.w){ P.w = w; move.style.transform = w; } tail();
  }
  V.also.push(step); room();

  /* ── what it shows ── */
  /* ── out of a button ── (the owner, 2 Jan 2027, of the bag: "can it smoothly look like it's appearing from the bag button when pressed?") It lies on the button first, as large as that, and grows from there to its own place; going, the same way back. gate: k: how small it begins, { x, y } the one point of the window that stands still: so chosen that the small window's middle lies on the button's. Halfway pressed again it turns round right there: what it looks like just now is where the next movement begins */
  var gate = null, grows = null; function door(){
    var b = o.door && o.door(), r, h; if (!b || !L || !b.offsetWidth) return gate; r = b.getBoundingClientRect(); h = host.getBoundingClientRect();
    var k = clamp(Math.min(r.height, r.width) / Math.max(L.w, L.h, 1), .06, .4); gate = { b: b, k: k, x: (r.left + r.width / 2 - h.left - L.x - P.x - k * L.w / 2) / (1 - k), y: (r.top + r.height / 2 - h.top - L.y - P.y - k * L.h / 2) / (1 - k) }; inn.style.transformOrigin = ow = Math.round(gate.x) + "px " + Math.round(gate.y) + "px"; return gate;
  }
  function looks(){ var c = getComputedStyle(inn), m = /matrix\(([-\d.e]+)/.exec(c.transform); return { k: m ? +m[1] : 1, o: +c.opacity }; }
  function grow(from){
    if (!inn.animate) return; if (grows) grows.cancel(); grows = null; if (calm()){ grows = inn.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 }); return; }
    if (from){ /* a window out of the bubble: the same piece becomes larger, its words come in as it arrives */ var to = inn.getBoundingClientRect(), o_ = "0 0", sx = from.width / to.width, sy = from.height / to.height, X = from.left - to.left, Y = from.top - to.top; box.animate([{ transform: "translate(" + X + "px," + Y + "px) scale(" + sx + "," + sy + ")", transformOrigin: o_ }, { transform: "none", transformOrigin: o_ }], { duration: 300, easing: "cubic-bezier(.2,.9,.3,1)" }); [].forEach.call(box.children, function(e){ e.animate([{ opacity: 0 }, { opacity: 0, offset: .35 }, { opacity: 1 }], { duration: 300 }); }); [].forEach.call(inn.children, function(e){ if (e !== box) e.animate([{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], { duration: 340 }); }); return; }
    if (door()){ var back = !!going && going.b === gate.b, g = back ? going : { k: gate.k, o: 0 }; E.classList.toggle("turned", back); /* it hadn't gone yet: what lies in it stays as it is (cosy.css) */ grows = inn.animate([{ transform: "scale(" + g.k + ")", opacity: g.o }, { opacity: 1, offset: .2 }, { transform: "scale(1)", opacity: 1 }], { duration: 320 - 140 * g.k, easing: "cubic-bezier(.3,.55,.2,1)" }); return; }
/* one movement from nothing to full size, and no stop on the way: it had four pictures with a curve of its own between each two, so it came to rest at half its size and set off again (the owner, 2 Jan 2027, of the
       bag: "it briefly slows in the middle then continues"). Checked by tests/check-v2-even.js */
    grows = inn.animate([{ transform: "scale(.3)", opacity: 0 }, { opacity: 1, offset: .35 }, { transform: "scale(1)", opacity: 1 }], { duration: 300, easing: "cubic-bezier(.18,.9,.28,1)" });
  }
  function mine_(){ var s = at(), m = V.G.me; return !!s && !!m && Math.hypot(m.x - s[0], m.z - s[1]) < .03; }
  function out(){ if (!open || E.classList.contains("in")) return; A = where() || A; settle(); tail(); E.classList.add("in"); shown = 0; grow(); }
  function put(k, fill, label){
    let_go(); var from = kind && !calm() ? inn.getBoundingClientRect() : null; kind = k; E.dataset.kind = k; box.setAttribute("aria-label", label || o.label || ""); while (box.firstChild) box.removeChild(box.firstChild); held = false; fill(box); if (V.G.me && cam.ang === null && !(o.cam === false && mine_())) choose(V.G.me); /* my own bag needs no side to be looked at from: trying them out took its time right as it opened */ lay(); if (root.TPCosy) TPCosy.seal(inn); /* once it is as large as it will be, not again while it grows */
    if (!A && L){ A = where(); } if (from) settle(); tail(); E.classList.add("on"); if (from) grow(from); else if (calm() || o.cam === false) out(); else setTimeout(out, 1400);      // the camera first: it comes out of the speaker once both faces are in the picture (step)
    if (!pushed && !o.noBack){ pushed = true; try { history.pushState(Object.assign({}, history.state, { fl: 1 }), ""); } catch(e){ pushed = false; } }
  }
  function answer(b){ if (!open) return; var n = turn; play("tap"); if (b.go) b.go(); if (open && n === turn && !held) leave(); }
  var turn = 0, content = null; function say(words, L_, note){
    turn++; put("say", function(h){ if (o.who){ var n = document.createElement("p"); n.className = "fl-who"; n.setAttribute("aria-hidden", "true"); n.textContent = o.who; h.appendChild(n); } var p = document.createElement("p"); p.className = "fl-words"; p.id = "flW"; p.textContent = words; h.appendChild(p); if (note){ var q = document.createElement("p"); q.className = "fl-note"; q.textContent = note; h.appendChild(q); } if (L_ && L_.length){ var r = document.createElement("div"), set = L_.some(function(a){ return !!a.more; }); r.className = "fl-answers" + (set ? " is-set" : ""); L_.slice(0, 3).forEach(function(a){ var b = document.createElement("button"); b.type = "button"; if (a.main) b.className = set ? "on" : "primary" /* the one that holds now is chosen, it doesn't mean "go on" */; b.innerHTML = (set ? '<i class="fl-ring" aria-hidden="true">' + (a.main ? a.icon || "" : "") + "</i>" : a.icon || "") + "<span></span>"; b.lastChild.textContent = a.word; if (set) b.setAttribute("aria-pressed", a.main ? "true" : "false"); if (a.more){ var u = document.createElement("small"); u.textContent = a.more; b.lastChild.appendChild(u); } if (a.end) b.insertAdjacentHTML("beforeend", a.end); /* what it brings */ b.addEventListener("click", function(){ answer(a); }); r.appendChild(b); }); h.appendChild(r); } }, note ? words + " " + note : words);
    var f = box.querySelector("button.primary") || box.querySelector("button") || box; f.focus({ preventScroll: true }); return F;
  }
  function show(node, x){ turn++; put("show", function(h){ h.appendChild(node); content = { node: node, tall: x && x.tall }; }, x && x.label); content = { node: node, gone: x && x.gone, home: null, tall: x && x.tall }; return F; }
  /* whoever showed something hears that it is over, once: the element is theirs again */
  function let_go(){ var c = content; content = null; if (c && c.gone) c.gone(); }
  function undo(){
    open = false; T.now = null; host.classList.remove("fl-on"); if (K.view === view) K.view = had; if (o.cam !== false) K.to.yaw = K.yaw; root.removeEventListener("keydown", key, true); root.removeEventListener("popstate", popped); root.removeEventListener("resize", lay); if (root.visualViewport){ visualViewport.removeEventListener("resize", lay); visualViewport.removeEventListener("scroll", lay); } if (eye) eye.disconnect();
    if (back && back.isConnected) try { back.focus({ preventScroll: true }); } catch(e){}
  }
  function leave(){
    if (!open) return F; undo(); let_go(); play("close"); var a = null, was = grows && /running|paused/.test(grows.playState) ? looks() : { k: 1, o: 1 }, ms = calm() ? 140 : 260; tail(); if (grows) grows.cancel(); grows = null; if (inn.animate && E.classList.contains("in")) if (!calm() && door()){ ms = Math.round(90 + 130 * was.k); a = grows = inn.animate([{ transform: "scale(" + was.k + ")", opacity: was.o }, { opacity: 1, offset: .72 }, { transform: "scale(" + gate.k + ")", opacity: 0 }], { duration: ms, easing: "cubic-bezier(.45,.05,.75,.35)", fill: "forwards" }); } else a = inn.animate(calm() ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(.45)", opacity: 1, offset: .6 }, { transform: "scale(.05)", opacity: 0 }], { duration: ms, easing: "cubic-bezier(.5,0,.8,.4)", fill: "forwards" });
    E.classList.add("out"); setTimeout(gone, a ? ms + 10 : 0); if (pushed){ pushed = false; if (history.state && history.state.fl) history.back(); } return F;
  }
  function gone(){ while (box.firstChild) box.removeChild(box.firstChild); E.remove(); if (o.done){ var d = o.done; o.done = null; d(); } var n = performance.now(), i; (function wait(){ if (dead) return; if (!cam.sx && !cam.sy || performance.now() - n > 3000) end(); else setTimeout(wait, 200); })(); }
  function end(){ if (dead) return; if (open){ undo(); let_go(); } dead = true; var i = V.also.indexOf(step); if (i >= 0) V.also.splice(i, 1); [V.cam, V.ground.flat].forEach(function(C){ C.clearViewOffset(); }); E.remove(); if (o.done){ var d = o.done; o.done = null; d(); } }
  function key(e){
    if (!open) return; if (e.key === "Escape"){ e.preventDefault(); e.stopImmediatePropagation(); if (!(o.back && o.back())) leave(); return; }
    if (e.key === "Tab"){ var bs = [].filter.call(box.querySelectorAll("button, a[href], input, textarea, [tabindex='0']"), function(b){ return !b.disabled && b.getClientRects().length; }), i = bs.indexOf(document.activeElement); if (bs.length){ e.preventDefault(); e.stopImmediatePropagation(); bs[(i + (e.shiftKey ? -1 : 1) + bs.length) % bs.length].focus(); } return; }
    if (box.contains(e.target)) e.stopImmediatePropagation();      // the world's own keys (jump, map) rest while one is in here
  }
  function popped(){ if (!open || !pushed) return; if (o.back && o.back()){ try { history.pushState(Object.assign({}, history.state, { fl: 1 }), ""); } catch(e){} return; } pushed = false; leave(); }
  root.addEventListener("keydown", key, true); root.addEventListener("popstate", popped); root.addEventListener("resize", lay); if (root.visualViewport){ visualViewport.addEventListener("resize", lay); visualViewport.addEventListener("scroll", lay); }
  var eye = root.ResizeObserver ? new ResizeObserver(function(){ if (open){ lay(); below(); /* another page of the same window: the arrow of the one before stood over it for a moment */ } }) : null; if (eye) eye.observe(box);
  E.addEventListener("scroll", function(){ scrolled = performance.now(); soon_ = 0; }, true); box.addEventListener("pointerenter", function(e){ if (e.pointerType === "mouse") over_ = true; }); box.addEventListener("pointerleave", function(){ over_ = false; }); ["pointerdown", "wheel"].forEach(function(n){ box.addEventListener(n, function(e){ e.stopPropagation(); }, { passive: true }); });
  var F = { aside: !!o.aside, say: say, show: show, hold: function(v){ held = !!v; return F; }, leave: leave, end: end, el: E, get open(){ return open; }, get kind(){ return kind; }, get at(){ return A; }, get spot(){ return at(); }, get way(){ return cam.way; }, get lies(){ return L; }, lay: lay, get shifted(){ return dead ? null : [cam.sx, cam.sy]; }, /* while it goes back into its button: how far it is */ get going(){ return dead || open || !gate || !E.isConnected || !grows ? null : Object.assign(looks(), { b: gate.b }); }, holds: function(n){ return !!content && content.node === n; } }; T.now = F; return F;
}
/* a ring round what has the focus is for whoever goes by the keyboard */
var keys = false; function by(v){ return function(e){ if (v && (e.metaKey || e.ctrlKey || e.altKey)) return; keys = v; if (T.now) T.now.el.classList.toggle("by-keys", v); }; } root.addEventListener("keydown", by(true), true); root.addEventListener("pointerdown", by(false), true);
/* one that is still going away ends for good, and the new one takes over where the picture stands: two of them moved it against each other */
var last = null; function T(o){ var c = last && last.shifted, g = last && last.going; if (T.now) T.now.end(); if (last) last.end(); return last = Talk(o, c, g); }
T.now = null; root.TPFloat = T;
})(typeof window !== "undefined" ? window : globalThis);
