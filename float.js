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
        still   nobody steps back for the picture (both hold on to something). Else whoever stands right before the speaker takes a step back, so that nobody covers the speaker's face
        noBack  whoever calls has the phone's back button in hand already
        near    farther away than this, metres, and the talk is over (5)           label   the speaker's name, for screen readers     who   the same, to be read over its words
        back()  Escape and the phone's back button: true when something was taken back, else the talk ends           done()  once it is all over
     f.say(words, [{ word, icon, main, more, go }], note)      a speech bubble with up to three short answers. go() may say or show the next thing; without a word from it the talk ends
             more: a small line under an answer that says what one gets. With it the answers are a choice that stays: one under the other, a ring before each, the tick in the one that holds (main)
             note: a small line under the words
     f.show(node, { label, gone })     the small window: your own element, at most half the picture on a phone. It takes the bubble's place. Give its scrolling part overflow:auto; its most is var(--fl-most). gone() when it is over
     f.hold(yes)      stand quite still (a question is open). Typing, scrolling and a pointer over it do so by themselves
     f.leave()        back into the speaker
     f.end()          the same at once, without a movement (the page goes)
     TPFloat.now      the talk that is open, or null: no blue button, no tap on a house meanwhile

   Its tail points at the speaker from any side and follows them; where they are out of the picture it bends to that edge (say-tail.js).
   Cheap: nothing here has a loop of its own, it moves with the world's picture (V.also) and only writes what has changed. At Low and Ultra low there is no blur,
   no drift and no glow. Reduced motion: it stands still and only fades. Checked by tests/float.mjs; the plan: 13pages/friends-together/SCREEN.md. */
(function(root){
"use strict";
var GAP = 12, ROOM = 1.65, clamp = function(x, a, b){ return Math.min(b, Math.max(a, x)); };
/* where it lies and what stays free of it, both in px of the picture. high_: what can be seen above a phone's keyboard. side: 1 the speaker stands at the right */
function place(W, H, seen, size, side, safe){
  var low = W < 600 && H >= W, m = low ? (root.TPCosy && TPCosy.ON ? 14 : 10) : Math.max(GAP, Math.round(Math.min(W, H) * .035)), typing = seen < H - 120, foot = m + (typing ? 0 : safe || 0), w, most;
  if (low || typing && W < 600){ w = W - 2 * m; most = Math.floor(seen * (typing ? .62 : .5)) - foot; return { low: true, w: Math.min(w, 460), most: most, m: m, foot: foot }; }
  w = size === "say" ? Math.min(340, Math.round(W * .42)) : Math.min(440, Math.round(W * (W < 900 ? .5 : .4))); most = Math.min(size === "say" ? 420 : 620, seen - 2 * (seen < 520 ? 10 : Math.max(m, Math.round(seen * .08))));
  return { low: false, w: w, most: most, m: seen < 520 ? 10 : m, foot: foot, side: side };
}
root.TPFloatCore = { place: place };
if (typeof document === "undefined") return;

function Talk(o, from_){
  var V = o.V, host = o.host, K = V.look, dead = false, open = true, held = false, kind = "", back = document.activeElement, scrolled = 0, over_ = false, pushed = false, lastT = 0, shown = 0;
  var calm = typeof o.calm === "function" ? o.calm : function(){ return !!o.calm; }, play = o.play || function(){}, eased = function(){ return root.TPGL ? TPGL.eased() : 0; }, plain = function(){ return calm() || eased() >= 4; };      // Low and Ultra low; the blur goes one step earlier
  var at = function(){ return typeof o.at === "function" ? o.at() : o.at; }, mouth = o.high || .9;
  var E = document.createElement("div"); E.className = "fl"; E.innerHTML = '<div class="fl-move"><div class="fl-in"><div class="fl-box" role="dialog" aria-modal="false" tabindex="-1"></div></div></div>'; E.classList.toggle("by-keys", keys); host.appendChild(E);
  var move = E.firstChild, inn = move.firstChild, box = inn.lastChild, tip = root.TPTail(inn, { before: box, most: 34, wide: 15 }), L = null, P = { x: 0, y: 0, vx: 0, vy: 0, amp: 0, t: Math.random() * 9, w: "" }, A = null, rest = null;
  if (!o.aside) host.classList.add("fl-on"); T.now = null;

  /* ── the picture ── the speaker, and me, in what the window leaves free ── */
  var cam = { k: 0, e: null, a: null, sx: 0, sy: 0, ang: null, yaw0: K.to.yaw, swing: 0, side: 1 }, had = K.view, tmp = null, eye_ = null, near_ = null, ow = "";
  /* what stands about in the village and how high and wide it is: a bench before the eye lies across both of us (the first minute's film, 30 Dec 2026). The board and the speaker are what one looks at, never in the way */
  var HIGH = { bench: [1, 1.05], lamp: [.3, 3.8], well: [1.2, 2.6], cart: [1.7, 1.6], stalla: [1.8, 3], stallb: [1.8, 3], log: [1, .8], busha: [1, 1.3], bushb: [1, 1.2], fountain: [3.4, 1.1], board: [1.5, 2.6] };
  function about(x, z){ var Y = V.yard && V.yard.stuff, out = []; if (Y) Object.keys(HIGH).forEach(function(n){ (Y[n] || []).forEach(function(p){ var d = Math.hypot(p.x - x, p.z - z); if (d < 13 && Math.abs(p.x - at()[0]) + Math.abs(p.z - at()[1]) > .8) out.push([p.x, p.z, HIGH[n][0] * (p.s || 1), p.y + HIGH[n][1] * (p.s || 1) * (p.h || 1)]); }); }); if (Y) (V.yard.trees || []).forEach(function(p){ if (Math.hypot(p.x - x, p.z - z) < 13) out.push([p.x, p.z, .9, 9]); }); return out; }
  /* how much of the two is hidden, seen from the side q, r metres away: 0 nothing */
  function hides(G, q, r, mx, mz, y, me){
    var s = at(), e = [mx + Math.sin(q) * r, y + 1 + r * .13, mz + Math.cos(q) * r], bad = 0; G.forEach(function(g){ [[s[0], s[1]], [me.x, me.z], [mx, mz]].forEach(function(T){ var vx = T[0] - e[0], vz = T[1] - e[2], l = vx * vx + vz * vz, k = l ? ((g[0] - e[0]) * vx + (g[1] - e[2]) * vz) / l : 0; if (k < -.05 || k > .97 || Math.hypot(e[0] + vx * k - g[0], e[2] + vz * k - g[1]) > g[2]) return; if (e[1] + (y + .4 - e[1]) * clamp(k, 0, 1) < g[3]) bad++; }); }); return bad;
  }
  /* how far away the eye stands (view): both of us and the window beside us have room */
  function away(ang, me){ var s = at(), H = host.clientHeight, F = L && L.free || { w: host.clientWidth, h: H }, G = o.stage, d = Math.min(3.2, Math.hypot(me.x - s[0], me.z - s[1])), tan = Math.tan((V.cam ? V.cam.fov : 45) * Math.PI / 360), wide = G ? G.wide : d * Math.abs(Math.sin(ang)) + (L && L.low ? 1.75 : 2.05), tall = G ? G.tall : Math.max(1.85, (me.tall || 1.3) + .62, o.tall || 0); return clamp(Math.max(tall * 1.06 / (2 * tan * F.h / H), wide / (2 * tan * F.w / H)), 3.3, G ? 12 : 9); }
  function choose(me){      // from which side: where no house stands between, the speaker's face more than mine
    var s = at(), dx = me.x - s[0], dz = me.z - s[1], a = Math.atan2(dx, dz), mx = (me.x + s[0]) / 2, mz = (me.z + s[1]) / 2, y = V.map.height(s[0], s[1]) + 1, best = null, cur = K.yaw, things = about(mx, mz); cam.a0 = a;
    [.95, -.95, 1.25, -1.25, .6, -.6, 1.5, -1.5, .3, -.3].forEach(function(b, i){ var n = Math.sin(a + b), c = Math.cos(a + b), bad = i * .35, r; for (r = .8; r < 8.6; r += .3) if (V.tall(mx + n * r, mz + c * r) > y + r * .14 - .2) bad += (9 - r) * 1.4; for (r = 1.6; r < 7.6; r += .5) [-.7, 0, .7].forEach(function(w){ if (!V.map.free(mx + n * r + c * w * r * .22, mz + c * r - n * w * r * .22)) bad += r < 4 ? .5 : .22; });      // benches, posts and beds before the two
      [s, [me.x, me.z]].forEach(function(X){ var ex = mx + n * 6, ez = mz + c * 6, l = Math.hypot(X[0] - ex, X[1] - ez), hit = 0, k; for (k = 1; k < l - .7; k += .22) if (!V.map.free(ex + (X[0] - ex) * k / l, ez + (X[1] - ez) * k / l)) hit++; bad += Math.min(4, hit * .8); });      // a lamp or a post right before one of the two (30 Dec 2026)
      (o.clear || []).forEach(function(g){ [mx, s[0], me.x].forEach(function(X, j){ var Z = [mz, s[1], me.z][j], ex = mx + n * 6, ez = mz + c * 6, vx = X - ex, vz = Z - ez, k = clamp(((g[0] - ex) * vx + (g[1] - ez) * vz) / (vx * vx + vz * vz), 0, 1); if (k < .97 && Math.hypot(g[0] - ex - vx * k, g[1] - ez - vz * k) < .95) bad += 3; }); });
      bad += hides(things, a + b, away(b, me), mx, mz, y - 1, me) * 5;
      if (!o.tall && Math.cos(b) > -.2) bad += Math.max(0, .95 - Math.hypot(dx, dz) * Math.abs(Math.sin(b))) * 7;      // my back never before the speaker's face
      var turn = Math.abs(Math.atan2(Math.sin(a + b - cur), Math.cos(a + b - cur))); bad += turn * .55; if (!best || bad < best.bad) best = { bad: bad, b: b }; });
    cam.ang = o.angle == null ? best.b : typeof o.angle === "function" ? o.angle(a) : o.angle;
    /* a side that was asked for: that one, or the nearest beside it from where nothing lies across */
    if (o.angle != null && things.length){ var want = cam.ang, least = 1e9; (o.tall ? [0, .2, -.2, .4, -.4, .55, -.55] /* the board is read from the front */ : [0, .2, -.2, .4, -.4, .6, -.6, .8, -.8]).forEach(function(t, i){ var d = away(want + t, me), q = a + want + t, n = hides(things, q, d, mx, mz, y - 1, me) * 5 + i * .3; if (o.tall) n += Math.max(0, .75 - Math.abs(want + t)) * 8 /* my back never before what is read */; if (!o.tall) n += Math.max(0, Math.abs(want + t) - 1.2) * 6 /* nor from behind the speaker */ + Math.max(0, .5 - Math.abs(want + t)) * 6; for (var r = .8; r < d; r += .3) if (V.tall(mx + Math.sin(q) * r, mz + Math.cos(q) * r) > y + r * .14 - .2){ n += 8; break; } if (n < least){ least = n; cam.ang = want + t; } }); }
    var q = a + cam.ang; cam.side = (s[0] - mx) * Math.cos(q) - (s[1] - mz) * Math.sin(q) >= 0 ? 1 : -1;
  }
  /* whoever stands nose to nose with the speaker covers their face from nearly every side (the owner's picture, 30 Dec 2026): a step back, or to the side where there is no room, and then the talk */
  function room(){
    var m = V.G.me, s = at(); if (o.still || o.tall || o.cam === false || !m || !s || !V.G.to || m.riding || V.G.doing && V.G.doing("me") === "sit") return; var d = Math.hypot(m.x - s[0], m.z - s[1]), a = d > .05 ? Math.atan2(m.x - s[0], m.z - s[1]) : 0; if (d < .03 /* that is me speaking */) return;
    if (d >= ROOM - .25){ var q = Math.atan2(s[0] - m.x, s[1] - m.z); if (!m.going && Math.abs(Math.atan2(Math.sin(q - m.q), Math.cos(q - m.q))) > .5) V.G.to(m.x, m.z, q); return; }      // whoever stands with their back to the speaker turns round
    /* all the way round, for whoever stands on a bridge or at the water's edge behind them; the ground may be a step higher or lower there */
    [.35, .8].some(function(h){ return [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.5, -1.5, 2, -2, 2.5, -2.5, Math.PI].some(function(b){ var x = s[0] + Math.sin(a + b) * ROOM, z = s[1] + Math.cos(a + b) * ROOM; if (!V.map.free(x, z) || Math.abs(V.map.height(x, z) - V.map.height(s[0], s[1])) > h) return false; V.G.to(x, z, Math.atan2(s[0] - x, s[1] - z)); return true; }); });
  }
  function view(C, me, dt){
    if (dead || !open || !me) return null; var s = at(); var am = Math.atan2(me.x - s[0], me.z - s[1]) - cam.a0; if (cam.ang === null || !cam.s || o.tall && Math.abs(Math.atan2(Math.sin(am), Math.cos(am))) > .15 /* the board, from the step that was just taken: it was shown from its back */ || Math.hypot(s[0] - cam.s[0], s[1] - cam.s[1]) + Math.hypot(me.x - cam.s[2], me.z - cam.s[3]) > .9 && !me.going){ choose(me); cam.s = [s[0], s[1], me.x, me.z]; }      // one of the two has moved to another spot: looked at anew
    var W = host.clientWidth, H = host.clientHeight; if (!L || !W) return cam.last || null;
    var dx = me.x - s[0], dz = me.z - s[1], far = Math.hypot(dx, dz), d = Math.min(3.2, far), a = Math.atan2(dx, dz), mid = d * (L.low ? .55 : .44) /* Roo and Wally have a tail behind them */, mx = s[0] + Math.sin(a) * mid, mz = s[1] + Math.cos(a) * mid, y = V.map.height(s[0], s[1]), tan = Math.tan(C.fov * Math.PI / 360);
    var sw = clamp(Math.atan2(Math.sin(K.to.yaw - cam.yaw0), Math.cos(K.to.yaw - cam.yaw0)), -.5, .5); cam.swing += (sw - cam.swing) * (1 - Math.exp(-dt * 6));      // a finger can still look round the two a little
    var q = a + cam.ang + cam.swing, F = L.free, G = o.stage, wide = G ? G.wide : d * Math.abs(Math.sin(cam.ang)) + (L.low ? 1.95 : 2.05), tall = G ? G.tall : Math.max(1.85, (me.tall || 1.3) + .62, o.tall || 0), r = clamp(Math.max(tall * 1.06 / (2 * tan * F.h / H), wide / (2 * tan * F.w / H)), 3.3, G ? 12 : 9), n = Math.sin(q), c = Math.cos(q);
    // where little room is left beside the window, the glance moves towards me until I am in the picture: at the thick tree, on an open Fold, one stood just past its edge (29 Dec 2026)
    var half = r * tan * F.w / H - .35, sn = Math.abs(Math.sin(cam.ang + cam.swing)), to = far - half / Math.max(.05, sn + half * Math.cos(cam.ang + cam.swing) / r); if (G){ var hw = G.wide / 2, ext = d * Math.abs(Math.sin(cam.ang)) + .8, off = F.w > F.h * 1.1 && ext > hw ? (ext - hw) / 2 : 0; mx = s[0] + Math.sin(a) * off; mz = s[1] + Math.cos(a) * off; if (off) r = clamp(Math.max(r, (hw + ext) / (2 * tan * F.w / H)), 3.3, 12); } /* where there is width enough I stay in the picture too */ else if (to > mid) { mx = s[0] + Math.sin(a) * to; mz = s[1] + Math.cos(a) * to; }
    var e = [mx + n * r, y + 1.0 + r * .13, mz + c * r], g = [mx, y + tall * .47, mz], h = calm() || !cam.e ? 1 : 1 - Math.exp(-dt * 5);
    if (!cam.e){ cam.e = e.slice(); cam.a = g.slice(); } else for (var i = 0; i < 3; i++){ cam.e[i] += (e[i] - cam.e[i]) * h; cam.a[i] += (g[i] - cam.a[i]) * h; }
    return cam.last = { eye: cam.e, at: cam.a };
  }
  /* over a phone's low window both stand whole, their feet just above it: the picture comes down (or goes up) until they do */
  var down = 0; function lower(dt){
    if (!L.low || o.tall || o.aside || o.stage || o.cam === false || !A || !A.foot || L.seen < L.H - 120) return down = 0; var e = L.free.y + L.free.h - A.foot; if (Math.abs(e) > 3) down = clamp(down + e * (calm() ? .5 : 1 - Math.exp(-dt * 3)), -L.H * .12, L.H * .42); return down;
  }
  /* the glass is shifted instead of the head being turned: walls stay upright, and a tap still finds what lies under it */
  function shift(dt){
    var W = host.clientWidth, H = host.clientHeight, F = L && open ? L.free : null, x = F ? W / 2 - (F.x + F.w / 2) : 0, y = F ? H / 2 - (F.y + F.h / 2) - lower(dt) : 0, h = calm() ? 1 : 1 - Math.exp(-dt * (open ? 4.2 : 5.5)); cam.sx += (x - cam.sx) * h; cam.sy += (y - cam.sy) * h;
    if (Math.abs(x - cam.sx) < .3) cam.sx = x; if (Math.abs(y - cam.sy) < .3) cam.sy = y; var w = Math.round(cam.sx * 2) / 2 + "," + Math.round(cam.sy * 2) / 2 + "," + W + "," + H; if (w === cam.w) return; cam.w = w;
    [V.cam, V.ground.flat].forEach(function(C){ if (!cam.sx && !cam.sy) C.clearViewOffset(); else C.setViewOffset(W, H, cam.sx, cam.sy, W, H); });
  }
  if (o.cam !== false) K.view = view; if (from_){ cam.sx = from_[0]; cam.sy = from_[1]; }

  /* ── where it lies ── */
  var highest = 0;      // the tallest it has been in this talk: the two stand still above it while words come and go
  function seen(){ var v = root.visualViewport; return v && v.scale < 1.05 ? Math.min(host.clientHeight, v.height + Math.max(0, v.offsetTop)) : host.clientHeight; }
  function lay(){
    if (dead) return; var W = host.clientWidth, H = host.clientHeight, top = root.visualViewport && visualViewport.scale < 1.05 ? Math.max(0, visualViewport.offsetTop) : 0, S = seen(), safe = parseFloat(getComputedStyle(E).paddingBottom) || 0; if (!W) return;
    var p = place(W, H, S, kind, cam.side, safe); E.classList.toggle("is-low", p.low); E.classList.toggle("is-tight", p.most < 360); E.classList.toggle("is-left", !p.low && p.side < 0); box.style.width = p.w + "px"; box.style.maxHeight = p.most + "px"; var h = Math.min(p.most, box.offsetHeight), x, y, free;
    var lid = top + (H < 460 ? 10 : 62);      // the place's name and the line of words at the top
    /* a bubble hangs at its speaker's height, a window in the middle; the free part is told for the tallest it may become, so that the picture stands still while it grows */
    if (p.low){ x = Math.round((W - p.w) / 2); y = S - p.foot - h; highest = Math.max(highest, h); free = { x: 0, y: lid, w: W, h: Math.max(120, S - p.foot - (S < H - 120 ? h : highest) - lid - 14) }; }
    else { x = p.side > 0 ? W - p.m - p.w - (H < 460 ? 0 : Math.round(W * .015)) : p.m + Math.round(W * .015); y = Math.round(Math.max(top + p.m, (S + top - h) * (kind === "say" ? .42 : .5))); free = p.side > 0 ? { x: 0, y: top, w: x - 14, h: S - top } : { x: x + p.w + 14, y: top, w: W - x - p.w - 14, h: S - top }; }
    if (o.aside){ if (p.low || H < 460){ x = Math.round((W - p.w) / 2); y = H < 460 ? 10 : lid; } free = { x: 0, y: 0, w: W, h: H }; }      // above everything there is to press, and the picture stays where it is
    var was = L; L = { x: x, y: y, w: p.w, h: h, low: p.low, above: !!o.aside && (p.low || H < 460), side: p.side, free: free, W: W, H: H, top: top, seen: S }; if (!was || was.x !== x || was.y !== y || was.h !== h || was.w !== p.w || was.low !== p.low){ inn.style.left = x + "px"; inn.style.top = y + "px"; rest = null; P.w = ""; tail(); }
    E.classList.toggle("is-rich", eased() < 2 && !plain()); box.style.setProperty("--fl-most", p.most + "px");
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
    var g = Math.round(clamp(x, -L.W, L.W * 2)) + "px " + Math.round(clamp(y, -L.H, L.H * 2)) + "px"; if (g !== ow) inn.style.transformOrigin = ow = g;
  }
  /* a bubble comes to its speaker, so that the tail can stay short: at the side to their cheek. On a phone it lies low and the two come to it (lower). It stays there while they only sway */
  function pull(){
    var x = 0, y = 0; if (kind === "say" && !A.out && !A.own && !o.tall && L.seen > L.H - 120){ if (L.above) y = clamp(A.y - .3 * A.k - 30 - L.y - L.h, 0, L.H * .24); else if (o.aside) x = y = 0; else if (L.low) y = 0; else { x = A.x + (L.side > 0 ? 1 : -1) * (.45 * A.k + 34) - (L.side > 0 ? L.x : L.x + L.w); x = L.side > 0 ? Math.min(0, x) : Math.max(0, x); y = A.y - L.y - L.h * .62; } }
    if (!near_ || Math.abs(near_.x - x) > 20 || Math.abs(near_.y - y) > 20) near_ = { x: x, y: y }; return near_;
  }
  /* once a picture of the world: follows the speaker softly, drifts a little, and stands on whole points while one reads closely */
  function step(dt){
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
  function grow(from){
    if (!inn.animate) return; inn.getAnimations().forEach(function(x){ x.cancel(); }); if (calm()){ inn.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 }); return; }
    if (from){ /* a window out of the bubble: the same piece becomes larger, its words come in as it arrives */ var to = inn.getBoundingClientRect(), o_ = "0 0", sx = from.width / to.width, sy = from.height / to.height, X = from.left - to.left, Y = from.top - to.top; box.animate([{ transform: "translate(" + X + "px," + Y + "px) scale(" + sx + "," + sy + ")", transformOrigin: o_ }, { transform: "none", transformOrigin: o_ }], { duration: 300, easing: "cubic-bezier(.2,.9,.3,1)" }); [].forEach.call(box.children, function(e){ e.animate([{ opacity: 0 }, { opacity: 0, offset: .35 }, { opacity: 1 }], { duration: 300 }); }); [].forEach.call(inn.children, function(e){ if (e !== box) e.animate([{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], { duration: 340 }); }); return; }
    inn.animate([{ transform: "scale(.05)", opacity: 0, easing: "cubic-bezier(.2,.75,.3,1)" }, { transform: "scale(.5)", opacity: 1, offset: .35, easing: "cubic-bezier(.2,.75,.3,1)" }, { transform: "scale(1.025)", opacity: 1, offset: .75, easing: "ease-in-out" }, { transform: "scale(1)", opacity: 1 }], { duration: 460 });
  }
  function out(){ if (!open || E.classList.contains("in")) return; A = where() || A; settle(); tail(); E.classList.add("in"); shown = 0; grow(); }
  function put(k, fill, label){
    let_go(); var from = kind && !calm() ? inn.getBoundingClientRect() : null; kind = k; E.dataset.kind = k; if (root.TPCosy) TPCosy.seal(inn); box.setAttribute("aria-label", label || o.label || ""); while (box.firstChild) box.removeChild(box.firstChild); held = false; fill(box); if (V.G.me && cam.ang === null) choose(V.G.me); lay();
    if (!A && L){ A = where(); } if (from) settle(); tail(); E.classList.add("on"); if (from) grow(from); else if (calm() || o.cam === false) out(); else setTimeout(out, 1400);      // the camera first: it comes out of the speaker once both faces are in the picture (step)
    if (!pushed && !o.noBack){ pushed = true; try { history.pushState(Object.assign({}, history.state, { fl: 1 }), ""); } catch(e){ pushed = false; } }
  }
  function answer(b){ if (!open) return; var n = turn; play("tap"); if (b.go) b.go(); if (open && n === turn && !held) leave(); }
  var turn = 0, content = null; function say(words, L_, note){
    turn++; put("say", function(h){ if (o.who){ var n = document.createElement("p"); n.className = "fl-who"; n.setAttribute("aria-hidden", "true"); n.textContent = o.who; h.appendChild(n); } var p = document.createElement("p"); p.className = "fl-words"; p.id = "flW"; p.textContent = words; h.appendChild(p); if (note){ var q = document.createElement("p"); q.className = "fl-note"; q.textContent = note; h.appendChild(q); } if (L_ && L_.length){ var r = document.createElement("div"), set = L_.some(function(a){ return !!a.more; }); r.className = "fl-answers" + (set ? " is-set" : ""); L_.slice(0, 3).forEach(function(a){ var b = document.createElement("button"); b.type = "button"; if (a.main) b.className = "primary"; b.innerHTML = (set ? '<i class="fl-ring" aria-hidden="true">' + (a.main ? a.icon || "" : "") + "</i>" : a.icon || "") + "<span></span>"; b.lastChild.textContent = a.word; if (set) b.setAttribute("aria-pressed", a.main ? "true" : "false"); if (a.more){ var u = document.createElement("small"); u.textContent = a.more; b.lastChild.appendChild(u); } b.addEventListener("click", function(){ answer(a); }); r.appendChild(b); }); h.appendChild(r); } }, note ? words + " " + note : words);
    var f = box.querySelector("button.primary") || box.querySelector("button") || box; f.focus({ preventScroll: true }); return F;
  }
  function show(node, x){ turn++; put("show", function(h){ h.appendChild(node); }, x && x.label); content = { node: node, gone: x && x.gone, home: null }; return F; }
  /* whoever showed something hears that it is over, once: the element is theirs again */
  function let_go(){ var c = content; content = null; if (c && c.gone) c.gone(); }
  function undo(){
    open = false; T.now = null; host.classList.remove("fl-on"); if (K.view === view) K.view = had; if (o.cam !== false) K.to.yaw = K.yaw; root.removeEventListener("keydown", key, true); root.removeEventListener("popstate", popped); root.removeEventListener("resize", lay); if (root.visualViewport){ visualViewport.removeEventListener("resize", lay); visualViewport.removeEventListener("scroll", lay); } if (eye) eye.disconnect();
    if (back && back.isConnected) try { back.focus({ preventScroll: true }); } catch(e){}
  }
  function leave(){
    if (!open) return F; undo(); let_go(); play("close"); var a = null; tail(); if (inn.animate) inn.getAnimations().forEach(function(x){ x.cancel(); }); if (inn.animate && E.classList.contains("in")) a = inn.animate(calm() ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(.45)", opacity: 1, offset: .6 }, { transform: "scale(.05)", opacity: 0 }], { duration: calm() ? 140 : 260, easing: "cubic-bezier(.5,0,.8,.4)", fill: "forwards" });
    E.classList.add("out"); setTimeout(gone, a ? (calm() ? 150 : 270) : 0); if (pushed){ pushed = false; if (history.state && history.state.fl) history.back(); } return F;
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
  var eye = root.ResizeObserver ? new ResizeObserver(function(){ if (open) lay(); }) : null; if (eye) eye.observe(box);
  E.addEventListener("scroll", function(){ scrolled = performance.now(); }, true); box.addEventListener("pointerenter", function(e){ if (e.pointerType === "mouse") over_ = true; }); box.addEventListener("pointerleave", function(){ over_ = false; }); ["pointerdown", "wheel"].forEach(function(n){ box.addEventListener(n, function(e){ e.stopPropagation(); }, { passive: true }); });
  var F = { aside: !!o.aside, say: say, show: show, hold: function(v){ held = !!v; return F; }, leave: leave, end: end, el: E, get open(){ return open; }, get kind(){ return kind; }, get at(){ return A; }, get spot(){ return at(); }, get lies(){ return L; }, lay: lay, get shifted(){ return dead ? null : [cam.sx, cam.sy]; }, holds: function(n){ return !!content && content.node === n; } }; T.now = F; return F;
}
/* a ring round what has the focus is for whoever goes by the keyboard */
var keys = false; function by(v){ return function(e){ if (v && (e.metaKey || e.ctrlKey || e.altKey)) return; keys = v; if (T.now) T.now.el.classList.toggle("by-keys", v); }; } root.addEventListener("keydown", by(true), true); root.addEventListener("pointerdown", by(false), true);
/* one that is still going away ends for good, and the new one takes over where the picture stands: two of them moved it against each other */
var last = null; function T(o){ var c = last && last.shifted; if (T.now) T.now.end(); if (last) last.end(); return last = Talk(o, c); }
T.now = null; root.TPFloat = T;
})(typeof window !== "undefined" ? window : globalThis);
