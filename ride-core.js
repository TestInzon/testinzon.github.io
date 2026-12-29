/* ride-core.js — v2.731.0 · how every vehicle moves in the world, in one table, and how it is told to others in as few letters as a walk
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "really make it fun to see how each vehicle works", "make it realistic. If the skateboard's running over sand, it's
   probably going to be slow. But if you're going downhill, even if it's a skateboard, you're gonna get acceleration", "allow them to brake. But make
   sure the controls are also really easy to use". Only in the world everybody walks about in: the typing races don't know this file, there nobody
   is faster for what they ride (race-motion.js).

     TPRide.KINDS                      the table: one line a vehicle. All ten characters' own cars are the one line "car"
     TPRide.GROUND                     what each ground does to each of them
     TPRide.start(kind, x, z, q, y)    somebody's ride, standing          TPRide.step(s, input, G, dt, near)   on by dt (steps of its own, so a slow
                                       phone and a quick computer end up in the same place)
       input  { go: -1..1, turn: -1..1 (right is +), brake: true, up: -1..1 and jump: true for the glider }
       G      { y(x, z), clear(x, z), kind(x, z), top(x, z)?, known(x, z)?, edge(x, z)? }     the ground, as survey() in walk3d.js gives it, and more
       near   { people: [{ id, x, z }], rides: [{ id, x, z, q, v, kind }] }     only those one may meet: who is blocked isn't in it
       s.said fills with what happened: { what: "bump" | "knock" | "wall" | "jump" | "land" | "up", … }
     TPRide.write(s, t) .read(line)    "rc|t|x,z|q|v,u|w"     c: which vehicle (LETTER)   t: the server's clock in base 36   x, z: centimetres   q: hundredths
                                       of a radian   v: centimetres a second now, u: soon   w: thousandths of a radian a second; whoever flies: |h,to   its height
                                       in the place's own metres now and soon, in tenths
     Two on one ride: s.with = the friend's id, and the line says so in its first piece: "rc.s12|…". Whoever rides along says one line, once, in place of a walk's: TPRide.sit(id, t, off)
                                       "o|t|s12" on the ride of s12, with |1 at its end: I'd like to get off. TPRide.sits(line) → { k: "o", t, on, off } or null
     TPRide.seen(m)                    others work out from one line where that ride is: .at(now) → { x, z, q, v, w, h } h: null on the ground, else its height in the place's metres
     TPRide.off(seen, now, s)          how far a page that only knows the last line would be from there
   No page, no Firebase, no 3D in here: tests/check-v2-ride.js runs it as it is.
   Where the numbers come from (Dec 28, 2026; measured in play by the check above, in metres and seconds):
     - a car turns within 10.8 to 11.6 m from kerb to kerb, 5.4 to 5.8 m round (Audi A4, Cadillac CTS); a motorcycle on full lock within 2.6 m round
       (Honda Africa Twin). So at a crawl the motorcycle turns TIGHTER, as in life. In a bend taken fast a car holds better (four tyres to two), and a
       motorcycle must lean over first: its bends are wider and begin later. Both stand here in the village's own size, about two thirds
     - braking: an upright motorcycle tips at about 5 m/s2, a car holds 8 to 9 and more
     - a skateboard rolls at 12 to 14 km/h pushed along, and far past 80 downhill (ours is electric and goes about twice the first); in loose sand a tyre has ten to twenty times the drag it has on asphalt
     - a hang glider flies best at 45 to 60 km/h, in the village's size 30; it takes off from a run */
(function(root){
"use strict";
/*   top     m/s flat out on a road          pick  how it gathers speed at first (m/s2)     most   never faster, downhill either
     round   the tightest turn (radius, m)   grip  how hard it can be thrown into a bend (m/s2): the turn widens with v2 / grip
     quick   how soon the turn begins (1/s)  spin  turning on the spot (radians a second)
     brake   m/s2      roll  what slows it when nobody pushes (m/s2)      air   and what grows with speed
     slide   how much of a slope it feels    long, wide  its size on the ground (half)      kind   beside people no faster than this
     wet     crosses water */
var KINDS = {
  car:        { top: 13.0, pick: 6.4, most: 16.5, round: 3.7, grip: 9.0, quick: 7.0, spin: 0,   brake: 10.0, roll: .80, air: .0020, slide: 1.0, back: 4.0, long: 1.45, wide: .84, kind: 2.0 },
  motorbike:  { top: 14.5, pick: 7.6, most: 18.0, round: 2.0, grip: 5.6, quick: 3.4, spin: 0,   brake: 6.4,  roll: .70, air: .0036, slide: .90, back: 1.6, long: 1.25, wide: .42, kind: 2.2 },
  hoverboard: { top: 7.6,  pick: 3.8, most: 11.5, round: 1.3, grip: 6.0, quick: 4.6, spin: 2.4, brake: 5.2,  roll: .32, air: .0075, slide: 1.0, back: 2.2, long: .85, wide: .44, kind: 2.8, wet: true },
  /* electric (the owner, 28 Dec 2026: "go as fast as the hoverboard", "it's still fast when it's on ground. And it's a leisurely ride. And you can really feel the wind on your
     skin"): nobody pushes, one leans to go. Long smooth curves: it takes a bend up slowly and holds it, where the hoverboard flicks round. Only where wheels roll */
  skateboard: { top: 7.6,  pick: 3.0, most: 12.0, round: 2.0, grip: 5.4, quick: 2.7, spin: 1.3, brake: 4.6,  roll: .16, air: .0058, slide: 1.0, back: 1.6, long: .80, wide: .40, kind: 3.0, motor: true },
  /* on foot under the wing; in the air see fly() */
  glider:     { top: 5.4,  pick: 6.0, most: 6.4,  round: .8,  grip: 9.0, quick: 7.0, spin: 3.2, brake: 9.0,  roll: 3.0, air: 0,     slide: .35, back: 1.4, long: .60, wide: .60, kind: 2.4 },
  /* no vehicle at all: a bird's own two wings (WING below). On the ground it is on foot */
  wings:      { top: 5.4,  pick: 6.0, most: 8.0,  round: .6,  grip: 9.0, quick: 9.0, spin: 3.2, brake: 9.0,  roll: 3.0, air: 0,     slide: .35, back: 1.4, long: .45, wide: .45, kind: 2.4 }
};
/* the glider in the air: v flat, held up, in a dive; w its turn. The owner, 28 Dec 2026: "it can go up a certain height, as if they have like a rocket booster almost, but
   it's just a really nice high jump", "but it can't go higher than that", "they'll still need to travel up the mountain", "glide down, glide forward".
     high   how high the wind lifts it, once, in metres; so near the ground, or the water, it also carries it on for as long as one likes
     glide  higher up, off a mountain, it comes down slowly by itself: metres ahead for each metre down (a real one: 10 to 15; from the mountain, 170 m, that would be once round our little planet)
     swoop  how much of a dive it wins back by pulling up       low, skim   never nearer to a roof, to the water, while it flies on */
var AIR = { wing: 1.7, v: 8.6, slow: 7.4, fast: 11.6, w: .92, low: 2.6, skim: 1.3, high: 12, glide: 8, swoop: 4, climb: 2.8, boost: 6.4, sink: 4.2, hop: 5.2, off: 3.9 };
/* the birds fly by themselves (the owner, 28 Dec 2026: "maybe we'll let them because anyway they fly", "they have stamina, so it's not as good as having a hang glider", "should I be allowed
   to abandon the hang glider and just start regular flying if Im a bird?"). One button: held it beats its wings and rises, let go it glides down.
     high   never higher than this over where it has walked up to        puff   seconds of beating, all in all; on the ground it gets its breath back, rest seconds for each second
     glide  metres ahead for each metre down (the glider: 8, and none at all low down)      up   how fast it rises */
var WING = { wing: 1.0, v: 6, slow: 3, w: 2.0, low: .9, skim: .9, high: 7, puff: 4, rest: .8, up: 2.0, glide: 4, sink: 4.2 };
/* nobody gets a mountain for nothing. What somebody has climbed on their own feet or wheels counts (earned: a height in metres), and never more than where they are now.
   In the air they get no higher than that and one lift, and landing on a ledge earns nothing: from ledge to ledge there is no way up, for a glider and for a bird
     earned: before; y0, y1: the ground under them before and now. While in the air: Math.min(earned, their own height) */
function climbed(earned, y0, y1){ return earned == null ? y1 : Math.min(y1, earned + Math.max(0, y1 - y0)); }
/* [share of the top speed, share of the grip and brakes, how many times the drag] */
var ALL = [1, 1, 1], GROUND = {
  road:  { car: ALL, motorbike: ALL, hoverboard: ALL, skateboard: ALL, glider: ALL },
  wood:  { car: [.92, .95, 1], motorbike: [.92, .90, 1], hoverboard: ALL, skateboard: [1.04, 1, .8], glider: ALL },
  stone: { car: [.92, .95, 1.2], motorbike: [.92, .92, 1.2], hoverboard: ALL, skateboard: [.86, .95, 1.8], glider: ALL },
  grass: { car: [.72, .78, 1.7], motorbike: [.76, .72, 1.7], hoverboard: [.92, .95, 1.1], skateboard: [.48, .85, 5], glider: [.96, 1, 1] },
  sand:  { car: [.50, .60, 3.2], motorbike: [.46, .50, 3.6], hoverboard: [.86, .90, 1.3], skateboard: [.22, .80, 13], glider: [.80, .9, 1] },
  snow:  { car: [.62, .38, 1.6], motorbike: [.55, .32, 1.8], hoverboard: [.94, .80, 1.1], skateboard: [.30, .55, 7], glider: [.84, .8, 1] },
  /* a ford everybody can wade through; deep water carries only what floats above it (wet) */
  water: { car: [.40, .70, 4.5], motorbike: [.36, .60, 5], hoverboard: [.96, .72, 1.2], skateboard: [.20, .70, 14], glider: [.60, 1, 1] }
};
var FLIES_ = { glider: 1, wings: 1 };
/* two on one ride: how much further it reaches. A sidecar stands out to the right, so its middle lies further over: off, to the right of the driver */
var SIDE = { car: 2.25, motorbike: 2.7 }, SIZE = {}, TWO = {}; for (var j0 in KINDS){ var v0 = KINDS[j0], w0 = SIDE[j0]; SIZE[j0] = { off: 0, long: v0.long, wide: v0.wide }; TWO[j0] = w0 ? { off: (w0 - v0.wide) / 2, long: Math.max(v0.long, (w0 + v0.wide) / 2), wide: (w0 + v0.wide) / 2 } : { off: 0, long: v0.long + (FLIES_[j0] ? 0 : .55), wide: v0.wide + (FLIES_[j0] ? .45 : 0) }; }
/* its outline on the ground: { x, z, long, wide }, wherever that lies. o: { kind, with or two } */
function shape(o, x, z, q){ var S = (o.with || o.two ? TWO : SIZE)[o.kind] || { off: 0, long: KINDS[o.kind].long, wide: KINDS[o.kind].wide }; /* a kind that came later: boats (boat-core.js) */ return S.off ? { x: x - Math.cos(q) * S.off, z: z + Math.sin(q) * S.off, long: S.long, wide: S.wide } : { x: x, z: z, long: S.long, wide: S.wide }; }
/* with a sidecar a motorcycle no longer leans: it steers like something on three wheels */
var TRIKE = {}; for (var j1 in KINDS.motorbike) TRIKE[j1] = KINDS.motorbike[j1]; TRIKE.round = 3.4; TRIKE.grip = 7.4; TRIKE.quick = 6; TRIKE.brake = 8;
function how(s){ return s.with && s.kind === "motorbike" ? TRIKE : KINDS[s.kind]; }
var FLIES = { glider: AIR, wings: WING }, LETTER = { car: "c", motorbike: "m", hoverboard: "h", skateboard: "s", glider: "g", wings: "w" }, NAME = {}; for (var k in LETTER) NAME[LETTER[k]] = k;
var H = 1 / 120, G9 = 9.8, TAU = Math.PI * 2, FAR = 130;
function clamp(x, a, b){ return x < a ? a : x > b ? b : x; }
function turnTo(a, b){ var d = b - a; return d - Math.round(d / TAU) * TAU; }
function on(G, x, z){ return GROUND[G.kind ? G.kind(x, z) : "road"] || GROUND.grass; }
/* which ways it points: q as the characters': 0 looks along +z, a quarter turn along +x. Right is where a rider's right hand is: q grows smaller */
function start(kind, x, z, q, y){ return { kind: KINDS[kind] ? kind : "car", x: x, z: z, q: q || 0, y: y || 0, v: 0, w: 0, turn: 0, a: 0, kx: 0, kz: 0, vy: 0, h: 0, to: 0, air: false, want: 0, puff: WING.puff, slope: 0, ground: "road", rest: 0, earn: null, alt: 0, aim: 0, top: 0, calm: {}, press: {}, skip: {}, hold: 0, t: 0, near: 1, said: [], with: null }; }

/* may it be there? Deep water stops wheels and feet, and carries what floats */
function deep(G, x, z){ return G.deep ? G.deep(x, z) : !!G.kind && G.kind(x, z) === "water" && !G.clear(x, z); }
function can(s, G, x, z){ return KINDS[s.kind].wet ? G.clear(x, z) || deep(G, x, z) && !(G.edge && G.edge(x, z)) : G.clear(x, z) && !(G.deep && G.deep(x, z)); }
/* does it stand free there? Its two ends and its middle, each as wide as it is */
var RIM = []; var RIN = []; for (var i = 0; i < 8; i++){ RIM.push([Math.cos(i / 8 * TAU), Math.sin(i / 8 * TAU)]); RIN.push([Math.cos((i + .5) / 8 * TAU) * .62, Math.sin((i + .5) / 8 * TAU) * .62]); }
function hits(s, G, x, z, q){
  var V = shape(s, x, z, q), n = [0, 0], c = 0, sx = Math.sin(q), sz = Math.cos(q), e = Math.max(0, V.long - V.wide), y0 = s.air ? null : s.gy, r = Math.max(.05, V.wide - .27);      // clear() keeps the width of somebody walking free already
  for (var j = -1; j <= 1; j++){ if (!e && j) continue; var px = V.x + sx * e * j, pz = V.z + sz * e * j;
    for (var i = 0; i < (r > .7 ? 17 : 9); i++){ var o = i < 8 ? RIM[i] : i > 8 ? RIN[i - 9] : [0, 0], a = px + o[0] * r, b = pz + o[1] * r; if (!can(s, G, a, b) || y0 != null && Math.abs(G.y(a, b) - y0) > .42 + .5 * Math.hypot(a - x, b - z)){ c++; n[0] -= o[0] || 0; n[1] -= o[1] || 0; if (i === 8){ n[0] -= sx * j * 2; n[1] -= sz * j * 2; } } } }
  if (!c) return null; var l = Math.hypot(n[0], n[1]); return l < 1e-6 ? { x: -sx * Math.sign(s.v || 1), z: -sz * Math.sign(s.v || 1), c: c } : { x: n[0] / l, z: n[1] / l, c: c };
}
/* how steep it goes on ahead: metres up for each metre on */
function slopeAt(s, G){ var d = Math.max(.6, KINDS[s.kind].long * .8), sx = Math.sin(s.q) * d, sz = Math.cos(s.q) * d, a = can(s, G, s.x + sx, s.z + sz) ? G.y(s.x + sx, s.z + sz) : null, b = can(s, G, s.x - sx, s.z - sz) ? G.y(s.x - sx, s.z - sz) : null, m = G.y(s.x, s.z); if (a == null) a = b == null ? m : 2 * m - b; if (b == null) b = 2 * m - a; return clamp((a - b) / (2 * d), -.7, .7); }

/* beside people it goes slowly by itself, however hard somebody pushes: as fast as it can still stop before them */
function beside(s, near){
  var V = KINDS[s.kind], S = shape(s, s.x, s.z, s.q), cap = 99, sx = Math.sin(s.q), sz = Math.cos(s.q), dir = s.v < -.2 ? -1 : 1, L = near && near.people || [], b = V.brake * .55;
  for (var i = 0; i < L.length; i++){ var p = L[i]; if (s.skip[p.id] > s.t) continue; var dx = p.x - S.x, dz = p.z - S.z, f = (dx * sx + dz * sz) * dir - S.long, r = Math.abs(dx * sz - dz * sx) - S.wide - .40; if (f < -S.long * 2 - .3 || f > 30 || r > 3.2) continue;
    var gap = Math.max(0, f), wide = .35 + gap * .10;      // the further off, the more they may still step in its way
    if (r < wide) cap = Math.min(cap, Math.sqrt(V.kind * V.kind * .55 + 2 * b * Math.max(0, gap - .5))); else cap = Math.min(cap, Math.sqrt(V.kind * V.kind + 2 * b * Math.max(0, gap - .3)) + (r - wide) * 3.4); }
  return cap;
}
/* never faster than the land ahead can be fetched: about a second and a half to spare */
function ahead(s, G, v){ if (!G.known) return 99; var sx = Math.sin(s.q), sz = Math.cos(s.q), d = Math.abs(v) < .3 ? 1 : Math.sign(v), far = 26; for (var r = 2; r <= far; r += 3) if (!G.known(s.x + sx * d * r, s.z + sz * d * r)) return Math.max(0, (r - 3.5) / 1.5); return 99; }

function one(s, I, G, near, dt){
  if (s.air) return fly(s, I, G, near, dt);
  var V = how(s), g = on(G, s.x, s.z)[s.kind] || ALL, go = clamp(I.go || 0, -1, 1), v = s.v, a = 0;
  s.gy = G.y(s.x, s.z); if (s.earn == null) s.earn = s.gy; s.ground = G.kind ? G.kind(s.x, s.z) : "road"; s.slope += (slopeAt(s, G) - s.slope) * Math.min(1, dt * 14);
  if (s.kind === "wings"){ if (I.flap && s.puff > .15 && !s.jumped){ lift(s, G); return; } if (!I.flap) s.jumped = false; }
  if (s.kind === "glider"){ if (I.jump && !s.jumped){ s.want = 1.6; } s.jumped = !!I.jump; if (s.want > 0){ s.want -= dt; go = 1; if (s.straight ? s.want < 1.5 : v >= AIR.off && open(s, G)){ s.straight = false; if (lift(s, G)) return; } } }
  if (freed(s, I, G, dt)) return;
  // wedged nose first in a corner and still pushing: it backs out by itself, turns to where there is most room, and rolls that way for a moment, as anybody would
  if (s.hx == null || go < .3 || I.brake || s.near < 5 || Math.hypot(s.x - s.hx, s.z - s.hz) > .7){ s.hx = s.x; s.hz = s.z; s.ht = s.t; if (go < .3) s.backT = -9; } else if (V.kind !== 9 && s.t - s.ht > (V.spin ? 1.1 : 1.5)){ /* not a boat (boat-core.js): that slides along the shore */ s.backN = s.bx != null && Math.hypot(s.x - s.bx, s.z - s.bz) < 2.5 ? Math.min(4, (s.backN || 0) + 1) : 0; s.bx = s.x; s.bz = s.z; var gone = 1.25 + s.backN * .55; s.backT = s.t + gone; s.ht = s.t + gone; s.freeQ = room(s, G); } /* stuck again at the same place: further back this time */ var out1 = s.backT > s.t; if (s.freeQ != null && (out1 || s.backT > s.t - 1.1 && go > 0)){ var dq = turnTo(s.q, s.freeQ), tq = s.q + Math.sign(dq) * Math.min(Math.abs(dq), dt * 1.5); if (!hits(s, G, s.x, s.z, tq)) s.q = tq; I = { go: go, turn: out1 ? 0 : clamp(-dq * 2, -1, 1) }; if (out1) go = -1; }
  var top = V.top * g[0], hill = G9 * s.slope / Math.sqrt(1 + s.slope * s.slope) * V.slide * (s.slope > 0 && (V.pick > 5 || V.motor) ? .45 : 1);      // an engine climbs, feet get tired
  var cap = Math.min(s.kind === "glider" && s.want > 0 ? 99 : s.near = beside(s, near), ahead(s, G, v));
  if (I.brake){ a = -Math.sign(v) * V.brake * g[1]; if (Math.abs(v) < V.brake * dt * 1.5){ v = 0; a = 0; } }
  else if (go > .04){ var t = top * go; if (v < 0) a = V.brake * .8 * g[1]; else if (v < t) a = V.pick * Math.min(1, .35 + g[0] * .65) * (.35 + .65 * go) * (1 - (v / t) * (v / t)); }
  else if (go < -.04){ if (v > .25) a = -V.brake * .85 * g[1] * Math.min(1, -go * 1.4); else { var r = -V.back * g[0] * -go; if (v > r) a = -V.pick * .5 * (1 - (v / r) * (v / r)) - .2; } }
  if (!I.brake){ var over = go > .04 ? clamp((v / (top * go) - 1) / .05, 0, 1) : go < -.04 && v < 0 ? 0 : 1, drag = (V.roll * g[2] + V.air * v * v * (1 + (g[2] - 1) * .3)) * over; a -= hill; if (Math.abs(v) > .02 || Math.abs(hill) > drag) a -= Math.sign(v || -hill) * drag; else if (go < .04 && go > -.04){ a = 0; v = 0; } if (go > -.04 && go < .04 && Math.abs(v) < .25 && V.slide * Math.abs(s.slope) < .22){ a = 0; v *= Math.max(0, 1 - dt * 8); if (Math.abs(v) < .03) v = 0; } }
  if (Math.abs(v) > cap) { a = 0; v = Math.sign(v) * Math.max(cap, Math.abs(v) - V.brake * .95 * dt); }
  if (go > .3 && !I.brake && v < 1.5 && v > -.2 && s.slope > 0 && a < .9) a = .9 + (.9 - Math.min(.9, v * .6));      // however steep, however deep the grass: whoever pushes on gets on, if only at a walk
  var was = s.v; v = clamp(v + a * dt, -V.back * 1.4, V.most); if (Math.abs(v) > cap && Math.abs(v) > Math.abs(was)) v = Math.sign(v) * Math.max(cap, Math.abs(was)); s.a += ((v - was) / dt - s.a) * Math.min(1, dt * 12);
  // the bend: as tight as it can at a crawl, wider and wider the faster it goes
  s.turn += (clamp(I.turn || 0, -1, 1) - s.turn) * (1 - Math.exp(-dt * V.quick)); var R = Math.max(V.round, v * v / (V.grip * g[1])), w = -s.turn * v / R; if (V.spin) w -= s.turn * V.spin * Math.max(0, 1 - Math.abs(v) / 2.2) * (v < -.1 ? -1 : 1);
  s.w = w; s.mean = s.mean == null ? w : s.mean + (w - s.mean) * dt * 2.4; v -= Math.sign(v) * Math.min(Math.abs(v), Math.abs(w * v) * .055 * dt * 3); s.v = v; s.q += w * dt; s.want = Math.max(0, s.want);
  move(s, G, near, dt); s.earn = climbed(s.earn, s.gy, G.y(s.x, s.z));
}
function move(s, G, near, dt){
  var V = KINDS[s.kind], x = s.x + (Math.sin(s.q) * s.v + s.kx) * dt, z = s.z + (Math.cos(s.q) * s.v + s.kz) * dt, k = Math.exp(-dt * 5.5); s.kx *= k; s.kz *= k; if (Math.hypot(s.kx, s.kz) < .03) s.kx = s.kz = 0;
  var n = hits(s, G, x, z, s.q);
  if (n && !V.wet && Math.abs(s.v) > .3 && !(s.calm.shore > s.t)){ var fr = V.long + .7, d1 = Math.sign(s.v); if (deep(G, s.x + Math.sin(s.q) * fr * d1, s.z + Math.cos(s.q) * fr * d1)){ s.said.push({ what: "shore", v: Math.abs(s.v) }); s.calm.shore = s.t + 6; } }
  if (n){      // along a wall, never through it: what goes into it is lost or thrown back, the rest carries on
    var was = hits(s, G, s.x, s.z, s.q), sx = Math.sin(s.q), sz = Math.cos(s.q), into = -(sx * n.x + sz * n.z) * s.v;
    if (was && was.c >= n.c){ out(s, G); if (Math.abs(s.v) > 4) s.v *= Math.exp(-dt * 7); } else {
      if (into > .1){ var hard = into > 2.2; if (hard && (s.calm.wall || 0) < s.t){ s.said.push({ what: "wall", v: into }); s.calm.wall = s.t + .7; } var tx = -n.z, tz = n.x; if (tx * sx + tz * sz < 0){ tx = -tx; tz = -tz; } if (s.v < 0){ tx = -tx; tz = -tz; } var along = tx * sx + tz * sz;
        if (Math.abs(along) > .35 && Math.abs(s.v) > .4){ s.q += turnTo(s.q, Math.atan2(tx, tz) + (s.v < 0 ? Math.PI : 0)) * Math.min(1, dt * 5); s.v -= s.v * Math.min(1, dt * (hard ? 7 : 2.5)); } else { s.v = hard ? -s.v * .22 : 0;      // nose first and somebody still pushes: it turns to the freer side by itself
          if (!s.aside || s.asideT < s.t){ var l = 0, r = 0; for (var j = 1; j <= 5; j++){ var h = .35 * j; if (!l && !hits(s, G, s.x + Math.sin(s.q + h) * 1.3, s.z + Math.cos(s.q + h) * 1.3, s.q + h)) l = 6 - j; if (!r && !hits(s, G, s.x + Math.sin(s.q - h) * 1.3, s.z + Math.cos(s.q - h) * 1.3, s.q - h)) r = 6 - j; } s.aside = Math.abs(s.turn) > .25 ? -Math.sign(s.turn) : l === r ? (s.kink = -(s.kink || 1)) : l > r ? 1 : -1; } s.asideT = s.t + .5; s.q += s.aside * dt * 2.1; }
        if (hard){ s.kx += n.x * Math.min(2.4, into * .30); s.kz += n.z * Math.min(2.4, into * .30); } else { s.kx += n.x * .5; s.kz += n.z * .5; } }
      var free = [[s.x + (x - s.x), s.z], [s.x, z], [s.x + n.x * .02, s.z + n.z * .02]]; x = s.x; z = s.z; for (var i = 0; i < 3; i++) if (!hits(s, G, free[i][0], free[i][1], s.q)){ x = free[i][0]; z = free[i][1]; break; }
      s.x = x; s.z = z; }
  } else { s.x = x; s.z = z; }
  meet(s, G, near, dt);
}
/* nobody is ever held (the owner, 28 Dec 2026: "audit places we can get stuck"). Whoever pushes for some seconds and gets nowhere is brought out by itself, the way one would park out: a few metres back and
   forth, as it can steer, to the nearest place with a clear stretch ahead. It is looked for a little in each step, so no picture waits for it. Letting go of the stick or braking stops it at once */
var HEAD = 16, NOOK = 2.6;
function fits(E, x, z, h){ E.o.gy = E.G.y(x, z); return !hits(E.o, E.G, x, z, E.q0 + h * TAU / HEAD); }
function key(x, z, h){ return Math.round(x * 2) * 4096 + Math.round(z * 2) * 16 * 4096 * 4 + h; }
function seek(E, n){
  while (n-- > 0){ if (E.at >= E.L.length || E.L.length > 9000){ if (E.loose) return -1; E.loose = true; E.L = [E.L[0]]; E.at = 0; E.seen = {}; continue; }
    var i = E.at++, c = E.L[i]; if (i && Math.hypot(c[0] - E.x, c[1] - E.z) > 2.4){ var a = E.q0 + c[2] * TAU / HEAD, ok = true; for (var d = .7; d < 6.4 && ok; d += .7) ok = fits(E, c[0] + Math.sin(a) * d, c[1] + Math.cos(a) * d, c[2]); if (ok) return i; }
    for (var m = 0; m < (E.loose ? 8 : 6); m++){ var dh = m < 6 ? (m >> 1) === 0 ? 0 : (m >> 1) === 1 ? 1 : -1 : m === 6 ? 1 : -1, w = m > 5 ? 0 : m & 1 ? -.62 : .62, h = (c[2] + dh + HEAD) % HEAD, b = E.q0 + (c[2] + dh * .5) * TAU / HEAD, x = c[0] + Math.sin(b) * w, z = c[1] + Math.cos(b) * w; if (Math.hypot(x - E.x, z - E.z) > 16) continue; var k = key(x - E.x, z - E.z, h); if (E.seen[k]) continue; E.seen[k] = 1; if (!fits(E, x, z, h)) continue; E.L.push([x, z, h, i, w]); } }
  return null;
}
/* no way out at all, walled in on every side (something was put there): straight to the nearest clearing */
function clearing(E){ for (var r = 1.5; r < 30; r += 1) for (var i = 0; i < 20; i++){ var a = i / 20 * TAU, x = E.x + Math.sin(a) * r, z = E.z + Math.cos(a) * r; for (var h = 0; h < HEAD; h += 2){ var q = E.q0 + h * TAU / HEAD, ok = true; for (var d = 0; d < 6.4 && ok; d += .7) ok = fits(E, x + Math.sin(q) * d, z + Math.cos(q) * d, h); if (ok) return [x, z, h, 0, 1, 5]; } } return null; }
function freed(s, I, G, dt){
  var go = I.go || 0, push = Math.abs(go) > .3 && !I.brake && !(s.want > 0) && KINDS[s.kind].kind !== 9 && s.kind !== "wings" && s.near > 1;
  if (!push){ s.nook = s.esc = null; return false; } var E = s.esc;
  if (!E){ var N = s.nook; if (!N || Math.hypot(N.x - s.x, N.z - s.z) > 1.9){ s.nook = { x: s.x, z: s.z, t: s.t }; return false; } if (s.t - N.t < NOOK) return false;
    E = s.esc = { G: G, x: s.x, z: s.z, q0: s.q, o: { kind: s.kind, with: s.with, v: 0, gy: 0, air: false }, L: [[s.x, s.z, 0, -1, 0]], at: 0, seen: {}, way: null, t: s.t }; }
  if (!E.way){ var i = seek(E, 120); if (i === null){ s.v *= Math.exp(-dt * 9); s.kx = s.kz = s.w = 0; return true; } E.way = []; if (i < 0){ var o = clearing(E); if (!o){ s.nook = s.esc = null; return false; } E.way.push(o); } for (; i > 0; i = E.L[i][3]) E.way.unshift(E.L[i]); E.L = E.seen = null; }
  var c = E.way[0], q = E.q0 + c[2] * TAU / HEAD, dx = c[0] - s.x, dz = c[1] - s.z, l = Math.hypot(dx, dz), dq = turnTo(s.q, q), need = Math.max(l / (c[5] || 2.6), Math.abs(dq) / 2.4), k = need <= dt ? 1 : dt / need; s.x += dx * k; s.z += dz * k; s.q += dq * k; s.v += ((c[4] < 0 ? -2.4 : c[4] ? 2.4 : 0) - s.v) * Math.min(1, dt * 8); s.w = s.mean = dq * k / dt; s.kx = s.kz = 0; s.a = 0; s.near = 99; if (k === 1) E.way.shift();
  if (!E.way.length){ s.nook = s.esc = null; s.hx = null; s.backT = -9; s.freeQ = null; s.v = Math.max(2, s.v); } s.earn = climbed(s.earn, s.gy, G.y(s.x, s.z)); return true;
}
/* which way there is most room from here, the way ahead counting a little more */
function room(s, G){ var best = -1, q = s.q; for (var i = 0; i < 16; i++){ var a = s.q + i / 16 * TAU, r = 0; while (r < 7 && !hits(s, G, s.x + Math.sin(a) * (r + .6), s.z + Math.cos(a) * (r + .6), a)) r += .6; r += Math.cos(a - s.q) * .8 + 1; if (r > best){ best = r; q = a; } } return q; }
/* wedged in, or something was put there: the nearest place it fits */
function out(s, G){ for (var r = .04; r < 5; r += r < .6 ? .04 : .2) for (var i = 0; i < 16; i++){ var a = i / 16 * TAU, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r; if (!hits(s, G, x, z, s.q)){ var k = Math.min(1, .12 / r); if (r < .12) { s.x = x; s.z = z; } else { s.x += (x - s.x) * k; s.z += (z - s.z) * k; } s.v *= .9; return; } } }
/* somebody would like to sit beside or behind me and a wall is in the way: the nearest place, a step aside or a little turned, where both fit. null: nowhere near */
function space(s, G, who){ var two = { kind: s.kind, with: who, v: 0, gy: s.gy, air: false }, one = { kind: s.kind, v: 0, gy: s.gy, air: false }, best = null, B = 1e9; for (var r = 0; r <= 2.01; r += .25) for (var i = 0; i < (r ? 12 : 1); i++) for (var j = -4; j <= 4; j++){ var c = r + Math.abs(j) * .24; if (c >= B) continue; var a = s.q + i / 12 * TAU, x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r, q = s.q + j * .3; if (hits(two, G, x, z, q)) continue; for (var k = 1, ok = true; k < 5 && ok; k++) ok = !hits(one, G, s.x + (x - s.x) * k / 5, s.z + (z - s.z) * k / 5, s.q + j * .3 * k / 5); if (ok){ B = c; best = { x: x, z: z, q: q }; } } return best; }
/* the nearest points of two rides, each a line with a round end */
function gapOf(a, b){ var A = shape(a, a.x, a.z, a.q), B = shape(b, b.x, b.z, b.q), ea = Math.max(0, A.long - A.wide), eb = Math.max(0, B.long - B.wide), best = null; for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++){ var ax = A.x + Math.sin(a.q) * ea * i, az = A.z + Math.cos(a.q) * ea * i, bx = B.x + Math.sin(b.q) * eb * j, bz = B.z + Math.cos(b.q) * eb * j, d = Math.hypot(ax - bx, az - bz); if (!best || d < best.d) best = { d: d, x: (ax - bx) / (d || 1), z: (az - bz) / (d || 1) }; } best.gap = best.d - A.wide - B.wide; return best; }
/* people wobble and stay where they are, the ride stops and rolls back a little; two rides bounce off each other like bumper cars, both alike */
function meet(s, G, near, dt){
  if (!near) return; var V = shape(s, s.x, s.z, s.q), L = near.people || [], sx = Math.sin(s.q), sz = Math.cos(s.q), e = Math.max(0, V.long - V.wide);
  for (var i = 0; i < L.length; i++){ var p = L[i]; if (s.skip[p.id] > s.t) continue; var u = clamp((p.x - V.x) * sx + (p.z - V.z) * sz, -e, e), dx = V.x + sx * u - p.x, dz = V.z + sz * u - p.z, d = Math.hypot(dx, dz) || 1e-6, deep = V.wide + .36 - d; if (deep <= 0){ if (deep < -.6) s.press[p.id] = 0; continue; }
    var nx = dx / d, nz = dz / d, into = -(sx * nx + sz * nz) * s.v; if (into <= .05) continue;      // they walk into it, or it is leaving already
    s.press[p.id] = (s.press[p.id] || 0) + dt; if (into > .55 && !(s.calm[p.id] > s.t)){ s.said.push({ what: "bump", id: p.id, v: into, x: -nx, z: -nz }); s.calm[p.id] = s.t + 3; s.press[p.id] += .5; s.jam = Math.max(0, (s.jam || 0) - (s.t - (s.jamT || 0)) * .10) + .8; s.jamT = s.t; }
    knock(s, nx * Math.min(1.5, .7 + into * .35), nz * Math.min(1.5, .7 + into * .35)); if (Math.abs(sx * nx + sz * nz) > .5) s.v *= .12; else { s.v *= 1 - Math.min(.9, dt * 6); s.q += turnTo(s.q, Math.atan2(-nz * Math.sign(-nz * sx + nx * sz), nx * Math.sign(-nz * sx + nx * sz))) * Math.min(1, dt * 3); }
    if (s.press[p.id] > 2.2 || s.jam > 2.2){ s.press[p.id] = s.jam = 0; for (var j = 0; j < L.length; j++) if (Math.hypot(L[j].x - s.x, L[j].z - s.z) < 3.2) s.skip[L[j].id] = s.t + 3; } }      // nobody can lock a ride in by standing there, a row of friends neither: after two or three bumps it slips by
  L = near.rides || [];
  for (i = 0; i < L.length; i++){ var o = L[i], B = KINDS[o.kind]; if (!B || s.skip[o.id] > s.t || Math.hypot(o.x - s.x, o.z - s.z) > V.long + B.long + (s.with || o.two ? 3 : .4) || Math.abs((o.h || 0) - (s.h || 0)) > 1.6) continue; var c = gapOf(s, o), k; if (c.gap >= 0) continue;
    var rel = (Math.sin(o.q) * (o.v || 0) - sx * s.v) * c.x + (Math.cos(o.q) * (o.v || 0) - sz * s.v) * c.z;
    if (s.calm[o.id] > s.t){ k = Math.min(-c.gap, 5 * dt) * .6; shove(s, G, c.x * k, c.z * k); var m = -(sx * c.x + sz * c.z) * s.v; if (m > 0) s.v *= 1 - Math.min(1, dt * 7); s.press[o.id] = (s.press[o.id] || 0) + dt; if (s.press[o.id] > 3){ s.skip[o.id] = s.t + 2.5; s.press[o.id] = 0; } continue; }
    if (rel <= .25){ k = Math.min(-c.gap, 3 * dt) * .6; shove(s, G, c.x * k, c.z * k); continue; }
    boing(s, o.id, c.x, c.z, rel); s.said.push({ what: "knock", id: o.id, v: rel, x: c.x, z: c.z }); }
}
/* the same throw on both sides, whoever saw it first. nx, nz point from the other one to me */
function boing(s, id, nx, nz, rel){ var p = clamp(1.2 + rel * .40, 1.6, 6), m = -(Math.sin(s.q) * nx + Math.cos(s.q) * nz) * s.v; knock(s, nx * p, nz * p); if (m > 0) s.v *= .35; s.calm[id] = s.t + .8; s.press[id] = 0; s.w0 = (nx * Math.cos(s.q) - nz * Math.sin(s.q)) * Math.min(1, rel * .12); s.q += s.w0 * .22; }
function knock(s, x, z){ s.kx = x; s.kz = z; }
function shove(s, G, dx, dz){ if (!hits(s, G, s.x + dx, s.z + dz, s.q)){ s.x += dx; s.z += dz; } }

/* ── the glider ── a run, a jump, one high lift, and from then on the wind behind it: on, to the sides and down, but never up a mountain */
function under(s, G, x, z){ return G.top ? G.top(x, z, s.air ? s.alt : undefined) : G.y(x, z); }      // the third: how high whoever flies is, for boughs one flies in under
function open(s, G){ var sx = Math.sin(s.q), sz = Math.cos(s.q), y = G.y(s.x, s.z); for (var r = 1; r < 5; r += 1) if (G.known && !G.known(s.x + sx * r, s.z + sz * r) || under(s, G, s.x + sx * r, s.z + sz * r) > y + 1 + r * .9) return false; return true; }
function lift(s, G){
  var W = s.kind === "wings", y = G.y(s.x, s.z), L = Math.max(s.earn + FLIES[s.kind].high, W ? y + .4 : -1e9), sx = Math.sin(s.q), sz = Math.cos(s.q);
  if (W ? L - y < 1.5 : L - y < 2.5 && G.y(s.x + sx * 8, s.z + sz * 8) > y - 1.5){ s.want = 0; if (!(s.calm.spent > s.t)){ s.said.push({ what: "spent" }); s.calm.spent = s.t + 5; } if (!W) return false; }      // it has had its lift; from here on foot, or down
  s.air = true; s.want = 0; s.vy = W ? Math.min(2.4, .8 + Math.max(0, L - y)) : Math.min(AIR.hop, 1.6 + Math.max(0, L - y)); s.h = .02; s.alt = y + .02; s.top = L; s.aim = L; s.base = y; s.down = false; s.fl = 0; s.side = 0; s.jumped = true; s.said.push({ what: "jump" }); return true;
}
/* is there a wall that way which it can't fly over? A slope one could stand on is none: there it lands */
function walled(s, G, q, top, far){ var sx = Math.sin(q), sz = Math.cos(q); for (var r = 2; r <= far; r += 2){ var x = s.x + sx * r, z = s.z + sz * r, t = under(s, G, x, z); if (t > top - .5 && !(G.clear(x, z) && t - G.y(x, z) < .4)) return true; } return false; }
/* could it come down at x, z, going a? Where one can stand, with a little room to run out (the owner, 28 Dec 2026: "Allow landing in most places") */
function spot(s, G, x, z, a, far, here){ var sx = Math.sin(a), sz = Math.cos(a); for (var k = -1; k <= (far || 4); k += 1){ var p = x + sx * k, q = z + sz * k; if (!G.clear(p, q) || G.edge && G.edge(p, q) || (here ? under(s, G, p, q) : G.top ? G.top(p, q) : G.y(p, q)) > G.y(p, q) + (k < 2 ? .4 : .9)) return false; } return true; }      // here: it is there already, perhaps low under the boughs; any other spot needs the open sky
function strip(s, G, near, far_){ var best = null, B = 1e9, L = near && near.people || []; for (var i = 0; i < 24; i++){ var a = s.q + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU / 24, sx = Math.sin(a), sz = Math.cos(a); for (var r = 2; r <= 60; r += r < 16 ? 2 : 4){ var c = r + Math.abs(turnTo(s.q, a)) * 4; if (c >= B) break; var x = s.x + sx * r, z = s.z + sz * r; if (!spot(s, G, x, z, a, 3)) continue; var ok = true; for (var n = 0; n < L.length && ok; n++) ok = Math.hypot(L[n].x - x - sx, L[n].z - z - sz) > 2; if (ok && s.kind === "wings") for (var k = 1; k < r && ok; k += 1) ok = !solid(s, G, s.x + sx * k, s.z + sz * k, s.alt, 1e9); if (ok){ B = c; best = { x: x, z: z }; break; } if (s.kind === "wings" && r > 12) break; } } return best || (s.kind === "wings" && !far_ ? strip({ kind: "glider", x: s.x, z: s.z, q: s.q, alt: s.alt }, G, near, true) : null); }
/* what a flyer can't go through and can't be lifted over: a wall, a tower, the sails of a mill */
function solid(s, G, x, z, py, L){ var t = under(s, G, x, z); if (s.kind === "wings") return t > py + .3 && !(G.clear(x, z) && (t - G.y(x, z) < .4 || py - G.y(x, z) < 2.4)); /* a bird goes round a house or comes out from under a tree, nothing throws it over */ return t > py + .3 && t > L - .2 && !(G.clear(x, z) && t - G.y(x, z) < .4 && t - py < .9); }
function standing(s, G, x, z){ return G.clear(x, z) && under(s, G, x, z) - G.y(x, z) < .4; }
/* the wings of a glider reach further than a bird's */
function span(s){ return FLIES[s.kind].wing; }
/* which way out of it: away from all that stands within a wing's length. null: nothing there */
function face(s, G, x, z, py, L){ var wide = span(s), nx = 0, nz = 0, c = 0; for (var i = 0; i < 12; i++){ var a = i / 12 * TAU, p = Math.sin(a), q = Math.cos(a); if (solid(s, G, x + p * wide, z + q * wide, py, L)){ nx -= p; nz -= q; c++; } if (solid(s, G, x + p * wide * .5, z + q * wide * .5, py, L)){ nx -= p * 1.5; nz -= q * 1.5; c++; } } if (!c && !solid(s, G, x, z, py, L)) return null; var l = Math.hypot(nx, nz); if (l < .05) return { x: -Math.sin(s.q), z: -Math.cos(s.q), c: 25 }; return { x: nx / l, z: nz / l, c: c }; }
/* alt: its height in the place's own metres; h: how high above the ground straight below; top: as high as it may be just now */
function fly(s, I, G, near, dt){
  var W = s.kind === "wings", A = FLIES[s.kind], beat = W && !!I.flap && s.puff > 0, sx = Math.sin(s.q), sz = Math.cos(s.q), up = clamp(I.up == null ? I.go || 0 : I.up, -1, 1), y = G.y(s.x, s.z), py = s.alt, r, t; s.fl += dt; s.gy = y; s.ground = G.kind ? G.kind(s.x, s.z) : "road"; s.base += (y - s.base) * (1 - Math.exp(-dt * .9));
  if (W){ if (beat) s.puff = Math.max(0, s.puff - dt); s.beat = beat; if (!I.flap) s.jumped = false; }
  var was_ = s.down; if (W) s.down = !beat && !(I.go > .1) && s.fl > .5 && py - Math.max(y, under(s, G, s.x, s.z)) < 4.5; /* it looks for a place to sit down by itself, unless somebody flies it on */ else if (I.brake || I.jump && !s.jumped) s.down = s.fl > .6; if (!W) s.jumped = !!I.jump; if (W); else if (s.down){ if (up <= .1) s.upT = s.t; else if (s.upT != null && s.upT > s.downT && s.t - s.upT > .45) s.down = false; } else s.upT = null; if (s.down && !was_) s.downT = s.t;      // whoever only goes on pushing forward still lands; to fly on one lets go and pushes again
  s.earn = Math.min(s.earn, py); var L = s.earn + A.high, first = s.fl < 3 && !s.down && up > -.1; if (W){ s.top = Math.max(L, s.base == null ? y : G.y(s.x, s.z) + .4); } else { if (!first) s.top = Math.min(s.top - s.v / AIR.glide * dt, py + AIR.swoop); s.top = Math.min(L, Math.max(s.top, s.base + AIR.high)); } var top = s.top;
  // what stands in the way ahead lifts it over, as far as the wind can: a roof, a tree
  var need = -99; for (r = 0; r <= (W ? 8 : 24); r += 2) if (!W || !s.settle && under(s, G, s.x + sx * r, s.z + sz * r) > y + .5 && under(s, G, s.x + sx * r, s.z + sz * r) < py + 1.2 && !standing(s, G, s.x + sx * r, s.z + sz * r)) need = Math.max(need, under(s, G, s.x + sx * r, s.z + sz * r) + (W ? .6 : 1.5) - Math.max(0, r - (W ? 2 : 5)) * .34); need = Math.min(need, top);
  var free = (W ? G.clear(s.x, s.z) : spot(s, G, s.x, s.z, s.q, 2, true)) && !(near && near.people || []).some(function(p){ var f = (p.x - s.x) * sx + (p.z - s.z) * sz, l = Math.abs((p.x - s.x) * sz - (p.z - s.z) * sx); return f > -1 && f < (W ? 1 : 3.5) && l < 1.1; });
  for (r = 3; free && !W && r <= Math.min(14, 2.5 + (py - y) * 2.2); r += 1.5) if (under(s, G, s.x + sx * r, s.z + sz * r) > G.y(s.x + sx * r, s.z + sz * r) + .9) free = false;      // nothing in the way down
  var roof = under(s, G, s.x, s.z), low = W && G.clear(s.x, s.z) && py < roof - .8 || roof <= y + .4 && (free || s.settle && G.clear(s.x, s.z)), least = roof + (s.ground === "water" ? A.skim : A.low); s.free = low;
  if (s.down) s.aim = Math.min(s.aim, py + .5) - AIR.sink * .8 * dt; else if (up > .1) s.aim += AIR.climb * up * dt * 1.2; else if (up < -.1) s.aim += AIR.sink * up * dt * 1.2;
  var goes = low && (s.down || up < -.1 || s.aim < y + 1.5); s.aim = clamp(s.aim, goes ? y - .5 : Math.min(least, top), top); var goal = goes && s.aim < y + 1.5 ? s.aim : Math.min(top, Math.max(s.aim, need)); s.goal = goal;
  if (W){ var rise = beat ? WING.up : -Math.max(.9, s.v / WING.glide); if (s.settle) rise = -1.5; if (py > top - 1 && rise > 0) rise = clamp((top - py) * 1.5, -1.2, rise); if (!low && py < least && py > roof - 1) rise = Math.max(rise, Math.min(3, (least - py) * 2.5)); if (py < need && need <= top + .1 && I.go > .1) rise = Math.max(rise, Math.min(4.5, (need - py) * 2.5)); goes = low && !beat; goal = py + rise * 1.5; s.goal = py + rise * 1.1; s.aim = goal; }
  var vy = W ? rise : clamp((goal - py) * 1.5, -AIR.sink, first ? AIR.boost : need > py ? 7 : AIR.climb); if (py - y < 1.6 && vy < 0) vy = Math.max(vy, -1.1 - (py - y) * .9);      // a soft last metre
  s.vy += (vy - s.vy) * (1 - Math.exp(-dt * (need > py ? 7 : 3.2))); py += s.vy * dt; t = under(s, G, s.x + sx * 1.6, s.z + sz * 1.6); if (!W && !s.settle && py < t + .5 && t > G.y(s.x + sx * 1.6, s.z + sz * 1.6) + .9) py = Math.max(py, Math.min(t + .5, py + dt * 15, L));      // over the eaves, never through them
  var flare = goal < y + 1 && py - y < (W ? 1.2 : 2.2) && !beat; s.flare = flare; var want = flare ? 3.4 : up > .1 && !s.down ? AIR.v + (AIR.slow - AIR.v) * up : up < -.1 ? AIR.v + (AIR.fast - AIR.v) * -up : AIR.v; if (need > py + 1) want = Math.min(want, AIR.slow); want = Math.min(want, Math.max(4.6, ahead(s, G, s.v))); if (W) want = I.go > .1 ? WING.slow + (WING.v - WING.slow) * Math.min(1, I.go) : I.go < -.3 ? .3 : s.land ? 2.6 : low && need > py - 1.5 ? .5 : 1.2 + clamp((py - y - 2) / 3, 0, 1) * 2.6; if (s.settle) want = 0; s.v += (want - s.v) * (1 - Math.exp(-dt * (s.settle ? 5 : W ? 2.6 : flare ? 1.8 : 1.1)));
  // at the end of the world, or where nothing has been fetched yet, the wind brings it round in a wide bend; and before a rock face it turns to the freer side
  var turn = clamp(I.turn || 0, -1, 1), back = null; if (G.edge) back = G.edge(s.x + sx * 6, s.z + sz * 6); if (!back && G.known && !G.known(s.x + sx * 12, s.z + sz * 12)) back = { x: -sx - sz * .6, z: -sz + sx * .6 };
  // Land was pressed and nobody steers: it looks for a free strip by itself and turns towards it
  if (s.lost > (W ? 11 : 16) || s.help > s.t); else if (!s.down || Math.abs(turn) > .2 || low && !s.settle && py - y < 6) s.land = s.settle = null; else if (!back){ if (!s.land && !(s.landT > s.t)){ s.land = strip(s, G, near); s.landT = s.t + .7; } if (s.land){ var lx = s.land.x - s.x, lz = s.land.z - s.z; var ld = Math.hypot(lx, lz); s.settle = ld < (s.settle ? 5 : 2.4) && !(s.settle && !G.clear(s.land.x, s.land.z)); var lq = turnTo(s.q, Math.atan2(lx, lz));
      if (s.settle){ turn = 0; s.kx += (lx * 3 - s.kx) * Math.min(1, dt * 9); s.kz += (lz * 3 - s.kz) * Math.min(1, dt * 9); } else { turn = clamp(-lq * 1.6, -1, 1); if (ld < 12){ s.v += (Math.max(3.4, ld * .62) - s.v) * (1 - Math.exp(-dt * 3)); s.q += clamp(lq, -1.6 * dt, 1.6 * dt); } } } }      // right above it it comes down as under a parachute
  // it has looked for a way down for long and something is always in between: it is carried over whatever that is, straight to the spot
  s.lost = W ? beat || Math.abs(I.go || 0) > .1 || Math.abs(I.turn || 0) > .2 ? 0 : (s.lost || 0) + dt : s.down && Math.abs(I.turn || 0) <= .2 ? (s.lost || 0) + dt : 0; if (s.lost > (W ? 11 : 16) && !s.land) s.land = strip({ kind: "glider", x: s.x, z: s.z, q: s.q, alt: py }, G, near); if (!s.mark || s.settle || Math.hypot(s.mark.x - s.x, s.mark.y - py, s.mark.z - s.z) > 1.6 || W && !(I.go > .1)) s.mark = { x: s.x, y: py, z: s.z, t: s.t }; else if (s.t - s.mark.t > 3){ s.help = s.t + 7; s.land = strip({ kind: "glider", x: s.x, z: s.z, q: s.q, alt: py }, G, near); s.mark = null; }      // somebody flies and flies and comes no further: the same helps them out
  var carried = (s.lost > (W ? 11 : 16) || s.help > s.t) && s.land; if (carried){ var cl = Math.hypot(s.land.x - s.x, s.land.z - s.z) || 1, cv = Math.min(4, cl * 2); s.settle = true; turn = 0; s.v *= Math.exp(-dt * 4); s.kx += ((s.land.x - s.x) / cl * cv - s.kx) * Math.min(1, dt * 6); s.kz += ((s.land.z - s.z) / cl * cv - s.kz) * Math.min(1, dt * 6); if (py < least && !low) py += 3 * dt; }
  if (back){ var d = turnTo(s.q, Math.atan2(back.x, back.z)); if (Math.abs(d) > .5) turn = -Math.sign(d) * 1.25; s.side = 0; }
  else if (walled(s, G, s.q, top, 16)){ if (!s.side) for (r = .35; r < 3.2 && !s.side; r += .35){ var a = walled(s, G, s.q + r, top, 14), b = walled(s, G, s.q - r, top, 14); if (!a || !b) s.side = !a && !b ? (turn < 0 ? 1 : turn > 0 ? -1 : 1) : a ? -1 : 1; } turn = -(s.side || 1) * 1.35; } else s.side = 0;
  s.turn += (turn - s.turn) * (1 - Math.exp(-dt * (W ? 6 : s.side ? 4 : 2.6))); s.w = -s.turn * A.w * (1 + .25 * (1 - s.v / A.v)); s.mean = s.mean == null ? s.w : s.mean + (s.w - s.mean) * dt * 2.4; s.q += s.w * dt;
  var nx = s.x + (Math.sin(s.q) * s.v + s.kx) * dt, nz = s.z + (Math.cos(s.q) * s.v + s.kz) * dt, kk = Math.exp(-dt * 4); t = under(s, G, nx, nz);
  // it never holds anybody: what goes into a wall is lost, the rest carries on along it, and the nose comes round to the freer side
  var f = carried ? null : face(s, G, nx, nz, py, L);
  if (f){ var into = -(Math.sin(s.q) * f.x + Math.cos(s.q) * f.z) * s.v; if (into > 0){ var ta = Math.atan2(f.x, f.z), a1 = turnTo(s.q, ta + 1.35), a2 = turnTo(s.q, ta - 1.35), to = !s.side && Math.abs(Math.abs(a1) - Math.abs(a2)) < .25 ? (s.turn < 0 ? Math.max(a1, a2) : Math.min(a1, a2)) : s.side ? (s.side > 0 ? Math.max(a1, a2) : Math.min(a1, a2)) : Math.abs(a1) < Math.abs(a2) ? a1 : a2; if (!s.side) s.side = to < 0 ? -1 : 1; if (Math.abs(to) > 2.6) to = -Math.sign(to) * (TAU - Math.abs(to)); s.q += clamp(to, -3.4 * dt, 3.4 * dt); s.v += (Math.max(W ? 2.4 : 4.4, s.v * .8) - s.v) * Math.min(1, dt * 6); if (into > 2 && !(s.calm.wall > s.t)){ s.said.push({ what: "wall", v: 2 }); s.calm.wall = s.t + 1.5; } nx += f.x * into * dt; nz += f.z * into * dt; }
    var k = Math.min(3.2, .6 + f.c * .22) * dt; nx += f.x * k; nz += f.z * k;
    if (solid(s, G, nx, nz, py, L)){ nx = s.x; nz = s.z; for (r = .15; r < 14; r += r < 1 ? .15 : .5){ var hit = null; for (i = 0; i < 16 && !hit; i++){ var b_ = i / 16 * TAU, gx = s.x + Math.sin(b_) * r, gz = s.z + Math.cos(b_) * r; if (!solid(s, G, gx, gz, py, L)) hit = [gx, gz]; } if (hit){ var m_ = Math.min(1, 6 * dt / r); nx = s.x + (hit[0] - s.x) * m_; nz = s.z + (hit[1] - s.z) * m_; break; } } }
  }
  s.x = nx; s.z = nz;
  s.kx *= kk; s.kz *= kk; s.a *= .98; s.near = 99; y = G.y(s.x, s.z); s.h = py - y;
  if (near) for (var i = 0, N = near.rides || []; i < N.length; i++){ var o = N[i]; if (!FLIES[o.kind] || !(o.h > .3) || Math.abs(o.h - s.h) > 1.6 || s.calm[o.id] > s.t) continue; var ex = s.x - o.x, ez = s.z - o.z, l = Math.hypot(ex, ez) || 1; if (l > 2.2) continue; boing(s, o.id, ex / l, ez / l, 3); s.said.push({ what: "knock", id: o.id, v: 3, x: ex / l, z: ez / l }); }
  if (s.h <= .03 && s.fl > (W ? .2 : .5)){ if ((W ? G.clear(s.x, s.z) : low) || y > top - .6 && G.clear(s.x, s.z)){ s.air = false; s.h = 0; s.vy = 0; s.v = Math.min(s.v, 4); s.base = null; s.lost = s.help = 0; s.mark = null; s.land = s.settle = null; s.turn *= .5; s.want = 0; s.flare = false; s.earn = Math.min(s.earn, y); s.said.push({ what: "land", v: s.v }); } else { s.h = .03; s.aim = Math.max(s.aim, Math.min(top, y + AIR.low)); s.vy = Math.max(s.vy, 1.5); } }
  s.alt = y + s.h;
}

/* on by dt, in steps of a hundred-and-twentieth of a second, whatever the page draws */
function step(s, I, G, dt, near){ s.said = []; s.rest = Math.min(.25, s.rest + dt); while (s.rest >= H){ s.rest -= H; s.t += H; one(s, I || {}, G, near, H); } if (!s.air && s.h){ s.h = 0; } s.y = G.y(s.x, s.z) + s.h; return s; }
/* standing still, nothing to tell */
function still(s){ return !s.air && Math.abs(s.v) < .05 && !s.kx && !s.kz && Math.abs(s.w) < .02 && !(s.want > 0); }

/* ── the line ── */
function n(x, k){ return Math.round(x * (k || 100)); }
function num(x, k){ return /^-?\d{1,6}$/.test(x) ? +x / (k || 100) : NaN; }
function told(s, t){ var V = how(s), u = s.air ? s.v : clamp(s.v + s.a * .85, -V.back * 1.4, V.most); if (!s.air && (s.v >= 0) !== (u >= 0)) u = 0; return { k: "r", kind: s.kind, with: s.with || null, t: t, x: s.x, z: s.z, q: s.q - Math.round(s.q / TAU) * TAU, v: s.v, u: still(s) ? 0 : u, w: s.mean == null ? s.w : s.w * .5 + s.mean * .5, h: s.air ? s.alt : null, to: s.air ? s.alt + clamp((s.goal == null ? s.alt : s.goal) - s.alt, -6, 6) - (s.kind === "glider" && s.goal > s.base + AIR.high + 1 ? .8 : 0) : null }; }
function write(s, t){ var m = s.k === "r" ? s : told(s, t); return "r" + LETTER[m.kind] + (m.with ? "." + m.with : "") + "|" + Math.round(m.t).toString(36) + "|" + n(m.x) + "," + n(m.z) + "|" + n(m.q) + (m.v || m.u || m.w || m.h != null ? "|" + n(m.v) + "," + n(m.u) + "|" + n(m.w, 1000) + (m.h != null ? "|" + n(m.h, 10) + "," + n(m.to, 10) : "") : ""); }
function read(line){
  if (typeof line !== "string" || line.length > 120) return null; var p = line.split("|"), w2 = /^(r[a-z])\.([A-Za-z0-9_-]{1,32})$/.exec(p[0]); if (w2){ p[0] = w2[1]; w2 = w2[2]; } var kind = p[0].length === 2 && p[0][0] === "r" ? NAME[p[0][1]] : null, t = /^[0-9a-z]{6,9}$/.test(p[1] || "") ? parseInt(p[1], 36) : NaN; if (!kind || !isFinite(t) || (p.length !== 4 && p.length !== 6 && p.length !== 7)) return null;
  var a = p[2].split(","), x = num(a[0]), z = num(a[1]), q = num(p[3]), v = 0, u = 0, w = 0, h = null, to = null, V = KINDS[kind]; if (a.length !== 2 || !(Math.abs(x) <= FAR) || !(Math.abs(z) <= FAR) || !(Math.abs(q) <= 6.4)) return null;
  if (p.length > 4){ var b = p[4].split(","); v = num(b[0]); u = num(b[1]); w = num(p[5], 1000); var lim = p.length === 7 ? 13 : V.most + .1; if (b.length !== 2 || !(Math.abs(v) <= lim) || !(Math.abs(u) <= lim) || !(Math.abs(w) <= 4)) return null; }
  if (p.length === 7){ var c = p[6].split(","); h = num(c[0], 10); to = num(c[1], 10); if (!FLIES[kind] || c.length !== 2 || !(h >= -60 && h <= 200) || !(to >= -60 && to <= 200)) return null; }
  return { k: "r", kind: kind, with: w2 || null, t: t, x: x, z: z, q: q, v: v, u: u, w: w, h: h, to: to };
}
/* whoever rides along: one line when they get on, one when they'd like to get off, nothing in between; where they are the driver's line says */
function sit(id, t, off){ return "o|" + Math.round(t).toString(36) + "|" + id + (off ? "|1" : ""); }
function sits(line){ var p = /^o\|([0-9a-z]{6,9})\|([A-Za-z0-9_-]{1,32})(\|1)?$/.exec(typeof line === "string" ? line : ""); return p ? { k: "o", t: parseInt(p[1], 36), on: p[2], off: !!p[3] } : null; }
/* what everybody else works out from it: it goes on as it went, gathers or loses speed as it said, and after a while without news it rolls out */
var COAST = 3600, P = 1 / 40;
function seen(m){
  var s = { x: m.x, z: m.z, q: m.q, v: m.v, h: m.h }, n = 0, was = s, W = null;
  function on1(){ was = { x: s.x, z: s.z, q: s.q, v: s.v, h: s.h }; var late = n * P * 1000 > COAST, u = late ? 0 : m.u, w = late ? 0 : m.v && Math.abs(m.v) > 1 && m.h == null ? m.w * clamp(Math.abs(s.v / m.v), .2, 1.6) : m.w; if (m.h != null && late) u = m.u; s.v += (u - s.v) * (1 - Math.exp(-P / .85)); s.q += w * P; s.x += Math.sin(s.q) * s.v * P; s.z += Math.cos(s.q) * s.v * P; if (m.h != null) s.h += (m.to - s.h) * (1 - Math.exp(-P / 1.1)); n++; }
  return { m: m, at: function(now){ var t = Math.max(0, now - m.t) / 1000; if (!m.v && !m.u && !m.w && m.h == null) return { x: m.x, z: m.z, q: m.q, v: 0, w: 0, h: null }; if (t < (n - 1) * P){ s = { x: m.x, z: m.z, q: m.q, v: m.v, h: m.h }; n = 0; was = s; } t = Math.min(t, 12); while (n * P < t) on1(); var k = clamp(1 - (n * P - t) / P, 0, 1); return { x: was.x + (s.x - was.x) * k, z: was.z + (s.z - was.z) * k, q: was.q + (s.q - was.q) * k, v: was.v + (s.v - was.v) * k, w: n * P * 1000 > COAST ? 0 : m.w, h: m.h == null ? null : was.h + (s.h - was.h) * k }; } };
}
function off(e, now, s){ var a = e.at(now); return { far: Math.hypot(a.x - s.x, a.z - s.z), turn: Math.abs(turnTo(a.q, s.q)), h: a.h == null || !s.air ? 0 : Math.abs(a.h - s.alt) }; }
/* is a new line due? Seldom: only when the others would see it somewhere else, or it has gone on long without a word. close: another ride is
   near enough to meet, so they want to know better */
function due(e, now, s, last, close){ if (!e) return true; var gone = now - last, m = e.m, rests = still(s); if ((m.with || null) !== (s.with || null)) return true; if (rests && (m.v || m.u || m.w || m.h != null)) return gone > 120; if (rests) return off(e, now, s).far > .12 && gone > 200; if ((m.h != null) !== s.air) return true; if (gone < (close ? 260 : 480)) return false; var o = off(e, now, s), v = Math.abs(s.v), k = close ? .45 : 1; return o.far > (.40 + v * .085) * k || o.turn > (s.air ? .30 : .34) * k + (v < 1.5 ? .15 : 0) || o.h > 1.4 || now - m.t > COAST - 500; }
root.TPRide = { KINDS: KINDS, AIR: AIR, WING: WING, FLIES: FLIES, GROUND: GROUND, LETTER: LETTER, start: start, step: step, still: still, told: told, climbed: climbed, deep: deep, can: can, write: write, read: read, seen: seen, off: off, due: due, boing: boing, hits: hits, space: space, shape: shape, sit: sit, sits: sits, gap: gapOf, turnTo: turnTo, COAST: COAST };
})(typeof window !== "undefined" ? window : globalThis);
