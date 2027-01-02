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
       input  { go: -1..1, turn: -1..1 (right is +), brake: true, up: -1..1 and jump: true for the glider; for car, hoverboard and skateboard (PLAY below) boost: true, jump: true }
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
     wet     crosses water
     push    how soon the engine and the brakes bite (m/s3): a foot goes down, it doesn't jump      drift   how much it slides out of a bend: metres a second outwards for each m/s2 it is pulled with
     ease    how much slower it goes at full lock (share of its speed)
   The speeds since 2 Jan 2027 (the owner: "Skateboard feels slow on grass . Or possibly everywhere ? Maybe vehicles need to be faster to compete with flying", and then "Vehicles dont need to bear flying or hang
   glider in speed just at least same"): each of them, on grass too, is there no later than a hang glider, and a road is still the quickest. tests/check-v2-ride-pace.js measures it */
var KINDS = {
  car:        { top: 13.0, pick: 7.6, most: 16.5, play: true, round: 3.7, grip: 11.5, quick: 6.7, spin: 0,   brake: 10.2, roll: .80, air: .0014, slide: 1.0, back: 4.0, long: 1.45, wide: .84, kind: 2.0, push: 60, drift: .12, ease: .16 },
  motorbike:  { top: 14.5, pick: 9.0, most: 18.0, play: true, round: 2.0, grip: 8.0, quick: 4.5, spin: 0,   brake: 8.5,  roll: .70, air: .0022, slide: .90, back: 1.6, long: 1.25, wide: .42, kind: 2.2, push: 48, drift: .05, ease: .20 },
  hoverboard: { top: 9.2,  pick: 5.6, most: 13.0, play: true, tricks: true, round: 1.3, grip: 8.6, quick: 4.0, spin: 2.4, brake: 7.6,  roll: .32, air: .0075, slide: 1.0, back: 2.2, long: .85, wide: .44, kind: 2.8, wet: true, push: 32, drift: .17, ease: .18 },
  /* electric (the owner, 28 Dec 2026: "go as fast as the hoverboard", "it's still fast when it's on ground. And it's a leisurely ride. And you can really feel the wind on your
     skin"): nobody pushes, one leans to go. Long smooth curves: it takes a bend up slowly and holds it, where the hoverboard flicks round. Only where wheels roll */
  skateboard: { top: 9.2,  pick: 5.0, most: 13.5, play: true, round: 2.0, grip: 8.4, quick: 3.7, spin: 1.3, brake: 7.0,  roll: .16, air: .0058, slide: 1.0, back: 1.6, long: .80, wide: .40, kind: 3.0, motor: true, push: 24, drift: .05, ease: .20 },
  /* on foot under the wing; in the air see fly() */
  glider:     { top: 5.4,  pick: 6.0, most: 6.4,  round: .8,  grip: 9.0, quick: 7.0, spin: 3.2, brake: 9.0,  roll: 3.0, air: 0,     slide: .35, back: 1.4, long: .60, wide: .60, kind: 2.4 },
  /* no vehicle at all: a bird's own two wings (WING below). On the ground it is on foot */
  wings:      { top: 5.4,  pick: 6.0, most: 8.0,  round: .6,  grip: 9.0, quick: 9.0, spin: 3.2, brake: 9.0,  roll: 3.0, air: 0,     slide: .35, back: 1.4, long: .45, wide: .45, kind: 2.4 },
  /* on their own two feet where the walk map ends: on a roof, a tree, a wall, or swimming (feet() below) */
  feet:       { top: 4.6, pick: 6.0, most: 9.0,  round: .4,  grip: 9.0, quick: 9.0, spin: 3.2, brake: 9.0,  roll: 3.0, air: 0,     slide: .35, back: 1.4, long: .35, wide: .35, kind: 2.4 }
};
/* boost, jump and drift, of everything with wheels and the hoverboard (the motorbike too since the owner's yes of 2 Jan 2027; he, 1 Jan 2027: "allow cars and electric skateboards … and hoverboards to have boost (like shift to boost). and allow a jump and drift as well like mario kart"). All of it is
   worked out in steps of 1/120 of a second from what is pressed, so a slow phone and a quick computer get the same out of it, a thumb and a key too: a drift counts its time, not how fast somebody wiggles.
     more, pull   how much faster it goes and how much harder it pulls while it boosts      tank, fill   seconds a full boost lasts, seconds until it is full again      least   so much must be there to start anew      again   and so much to go on by itself
     hop, fall    metres a second off the ground, and back down (m/s2): three quarters of a metre high, two thirds of a second long      from   slower than this nothing slides
     full         seconds of drifting for the small push and for the big one      kick, last   what the push gives at once (m/s), and how long it pulls on      back   how much of the boost it fills
   A race switches off what it doesn't want: s.may = { boost: false, jump: false, drift: false }; nothing set: all of it */
var PLAY = { more: 1.42, pull: 2, most: 1.16, tank: 3.2, fill: 6, least: .25, again: .7, hop: 4.4, fall: 13, from: 3.6, full: [.8, 1.8], kick: [1.8, 3.2], last: [.6, 1.1], back: [.25, .55] };
/* the hoverboard's own (the owner's yes of 2 Jan 2027), with Jump alone. Jump pressed again in the air: once round, and who has come all the way round before the board is down gets the small push of a drift.
   Jump held going straight: at the top of its hop it stays up there, over fences and bushes, until one lets go, turns hard, or the time is up; and it comes down only where there is open ground under it
     spin, up     seconds once round takes, and how fast it goes up again with it (m/s)      high   metres over the ground while it floats      long, more   seconds at most, and seconds more until it has found open ground
     straight     the stick turned less than this is straight on      hard   and turned more than this it comes down
   on: false switches all of it off. A race has none of it (circuit-wheel.js). s.may = { spin: false, float: false } takes one away */
var TRICKS = { on: true, spin: .5, up: 2.7, high: 1.3, long: 2, more: 12, straight: .3, hard: .6 };
/* the glider in the air: v flat, on its best glide; w its turn. The owner, 28 Dec 2026: "it can go up a certain height, as if they have like a rocket booster almost, but
   it's just a really nice high jump", "but it can't go higher than that", "they'll still need to travel up the mountain", "glide down, glide forward". And 29 Dec: "Navigation must feel as
   freeing and even less restrictive than super mario 64 and sky"
     high   how high the wind lifts it over where somebody has walked up to. Below G.sky (metres, over a village) nobody asks where anybody has walked: up again from every roof
     first  how far that one lift carries it up, from the ground or from a roof; what lies above, up to G.sky, is there for whoever starts from high up
     glide  hands off the stick it comes down by itself: metres ahead for each metre down. Pushed on it stays up for as long as one likes, a little slower (slow): the constant wind behind it
     most   as fast as a dive ever gets */
var AIR = { wing: 1.7, v: 8.6, slow: 7.4, most: 15, w: .92, high: 12, first: 24, glide: 8, boost: 6.4, hop: 5.2, off: 3.9, gust: 13 };
/* the birds fly by themselves (the owner, 28 Dec 2026: "maybe we'll let them because anyway they fly", "they have stamina, so it's not as good as having a hang glider", "should I be allowed
   to abandon the hang glider and just start regular flying if Im a bird?"). One button: held it beats its wings and rises, let go it glides down.
     high   as the glider's        puff   seconds of beating in one go; its breath comes back while it glides (easy seconds for each second) and at once on its feet (rest)
     glide  metres ahead for each metre down (the glider: 8)      up   how fast it rises */
var WING = { wing: 1.0, v: 6.5, w: 2.0, high: 7, puff: 12, rest: 4, easy: 1, up: 2.4, glide: 5, gust: 11, boost: 2.9 };      // gust: as fast as a start in mid jump makes it; boost: what Shift or Boost adds to every beat
/* nobody gets a mountain for nothing. What somebody has climbed on their own feet or wheels counts (earned: a height in metres), and never more than where they are now.
   In the air they get no higher than that and one lift, and landing on a ledge earns nothing: from ledge to ledge there is no way up, for a glider and for a bird
     earned: before; y0, y1: the ground under them before and now. While in the air: Math.min(earned, their own height) */
function climbed(earned, y0, y1){ return earned == null ? y1 : Math.min(y1, earned + Math.max(0, y1 - y0)); }
/* [share of the top speed, share of the grip and brakes, how many times the drag] */
var ALL = [1, 1, 1], GROUND = {
  road:  { car: ALL, motorbike: ALL, hoverboard: ALL, skateboard: ALL, glider: ALL },
  wood:  { car: [.92, .95, 1], motorbike: [.92, .90, 1], hoverboard: ALL, skateboard: [1.04, 1, .8], glider: ALL },
  stone: { car: [.92, .95, 1.2], motorbike: [.92, .92, 1.2], hoverboard: ALL, skateboard: [.94, .95, 1.4], glider: ALL },
  grass: { car: [.76, .80, 1.7], motorbike: [.78, .76, 1.7], hoverboard: [.95, .95, 1.1], skateboard: [.95, .88, 1.6], glider: [.96, 1, 1] },
  sand:  { car: [.56, .62, 3.2], motorbike: [.54, .55, 3.6], hoverboard: [.88, .90, 1.3], skateboard: [.68, .80, 3], glider: [.80, .9, 1] },
  snow:  { car: [.62, .42, 1.6], motorbike: [.58, .40, 1.8], hoverboard: [.94, .80, 1.1], skateboard: [.72, .60, 2.4], glider: [.84, .8, 1] },
  /* a ford everybody can wade through, and the small river (G.ford); deep water carries only what floats above it (wet) */
  water: { car: [.42, .70, 4.5], motorbike: [.40, .60, 5], hoverboard: [.96, .72, 1.2], skateboard: [.60, .70, 4], glider: [.60, 1, 1] }
};
var FLIES_ = { glider: 1, wings: 1, feet: 1 };
/* two on one ride: how much further it reaches. A sidecar stands out to the right, so its middle lies further over: off, to the right of the driver */
var SIDE = { car: 2.25, motorbike: 2.7 }, SIZE = {}, TWO = {}; for (var j0 in KINDS){ var v0 = KINDS[j0], w0 = SIDE[j0]; SIZE[j0] = { off: 0, long: v0.long, wide: v0.wide }; TWO[j0] = w0 ? { off: (w0 - v0.wide) / 2, long: Math.max(v0.long, (w0 + v0.wide) / 2), wide: (w0 + v0.wide) / 2 } : { off: 0, long: v0.long + (FLIES_[j0] ? 0 : .55), wide: v0.wide + (FLIES_[j0] ? .45 : 0) }; }
/* its outline on the ground: { x, z, long, wide }, wherever that lies. o: { kind, with or two } */
function shape(o, x, z, q){ var S = (o.with || o.two ? TWO : SIZE)[o.kind] || { off: 0, long: KINDS[o.kind].long, wide: KINDS[o.kind].wide }; /* a kind that came later: boats (boat-core.js) */ return S.off ? { x: x - Math.cos(q) * S.off, z: z + Math.sin(q) * S.off, long: S.long, wide: S.wide } : { x: x, z: z, long: S.long, wide: S.wide }; }
/* with a sidecar a motorcycle no longer leans: it steers like something on three wheels */
var TRIKE = {}; for (var j1 in KINDS.motorbike) TRIKE[j1] = KINDS.motorbike[j1]; TRIKE.round = 3.4; TRIKE.grip = 10; TRIKE.quick = 5; TRIKE.drift = .08; TRIKE.brake = 10;
function how(s){ return s.with && s.kind === "motorbike" ? TRIKE : KINDS[s.kind]; }
var FLIES = { glider: AIR, wings: WING }, LETTER = { car: "c", motorbike: "m", hoverboard: "h", skateboard: "s", glider: "g", wings: "w", feet: "f" }, NAME = {}; for (var k in LETTER) NAME[LETTER[k]] = k;
var H = 1 / 120, G9 = 9.8, TAU = Math.PI * 2, FAR = 900 /* metres from the middle of the village: the whole world */;
function clamp(x, a, b){ return x < a ? a : x > b ? b : x; }
function turnTo(a, b){ var d = b - a; return d - Math.round(d / TAU) * TAU; }
function on(G, x, z){ return GROUND[G.kind ? G.kind(x, z) : "road"] || GROUND.grass; }
/* which ways it points: q as the characters': 0 looks along +z, a quarter turn along +x. Right is where a rider's right hand is: q grows smaller */
function start(kind, x, z, q, y){ return { kind: KINDS[kind] ? kind : "car", x: x, z: z, q: q || 0, y: y || 0, v: 0, w: 0, turn: 0, a: 0, kx: 0, kz: 0, vy: 0, h: 0, to: 0, air: false, want: 0, puff: WING.puff, slope: 0, ground: "road", rest: 0, earn: null, alt: 0, aim: 0, top: 0, calm: {}, press: {}, skip: {}, hold: 0, t: 0, near: 1, said: [], with: null }; }

/* may it be there? Deep water stops wheels and feet, and carries what floats */
function deep(G, x, z){ return G.deep ? G.deep(x, z) : !!G.kind && G.kind(x, z) === "water" && !G.clear(x, z); }
/* the small river stops no wheel either (the owner, 28 and 29 Dec 2026: "people can still diverge through the sand or grass or water", "even less restrictive than super mario 64"): it splashes through wherever a hoverboard gets over */
var WHEELS = { car: 1, motorbike: 1, skateboard: 1 };
/* how high a thing each of them rolls over (the owner, 29 Dec 2026: "Land vehicles also should traverse over most things even small rocks to make the experience smoother"): rocks, logs, steps, kerbs, edges. What
   is higher they slide past (veer below). G.block(x, z): how high something stands there over its ground */
var LOW = { car: .75, motorbike: .65, skateboard: .55, hoverboard: .95 };
/* over the sea: too far out? Looked up for every four metres once, it is asked for each point of a hoverboard */
var OUT = null; function outer(G, x, z){ if (!G.edge) return false; if (!OUT || OUT.G !== G || OUT.n > 3000) OUT = { G: G, n: 0, m: new Map() }; var k = Math.round(x / 4) * 8192 + Math.round(z / 4), e = OUT.m.get(k); if (e === undefined){ e = !!G.edge(x, z); OUT.m.set(k, e); OUT.n++; } return e; }
function can(s, G, x, z){ if (WHEELS[s.kind] && G.ford && G.ford(x, z)) return true; if (G.clear(x, z)) return !!KINDS[s.kind].wet || !(G.deep && G.deep(x, z)); if (deep(G, x, z)) return !!KINDS[s.kind].wet && !outer(G, x, z); return !!LOW[s.kind] && !!G.block && G.block(x, z) <= LOW[s.kind] + (s.hop || 0); }
/* up a step or a bank as steep as a roof, down one as high as they are themselves */
function steep(s, d, l){ return LOW[s.kind] ? d > .50 + .85 * l + (s.hop || 0) || d < -1.3 - 1.1 * l : Math.abs(d) > .42 + .5 * l; }
/* does it stand free there? Its two ends and its middle, each as wide as it is */
var RIM = []; var RIN = []; for (var i = 0; i < 8; i++){ RIM.push([Math.cos(i / 8 * TAU), Math.sin(i / 8 * TAU)]); RIN.push([Math.cos((i + .5) / 8 * TAU) * .62, Math.sin((i + .5) / 8 * TAU) * .62]); }
function hits(s, G, x, z, q){
  var V = shape(s, x, z, q), n = [0, 0], c = 0, sx = Math.sin(q), sz = Math.cos(q), e = Math.max(0, V.long - V.wide), y0 = s.air ? null : s.gy, r = Math.max(.05, V.wide - .27);      // clear() keeps the width of somebody walking free already
  for (var j = -1; j <= 1; j++){ if (!e && j) continue; var px = V.x + sx * e * j, pz = V.z + sz * e * j;
    for (var i = 0; i < (r > .7 ? 17 : 9); i++){ var o = i < 8 ? RIM[i] : i > 8 ? RIN[i - 9] : [0, 0], a = px + o[0] * r, b = pz + o[1] * r; if (!can(s, G, a, b) || y0 != null && steep(s, G.y(a, b) - y0, Math.hypot(a - x, b - z))){ c++; n[0] -= o[0] || 0; n[1] -= o[1] || 0; if (i === 8){ n[0] -= sx * j * 2; n[1] -= sz * j * 2; } } } }
  if (!c) return null; var l = Math.hypot(n[0], n[1]); return l < 1e-6 ? { x: -sx * Math.sign(s.v || 1), z: -sz * Math.sign(s.v || 1), c: c } : { x: n[0] / l, z: n[1] / l, c: c };
}
/* and the picture of it: a board, a bonnet, a tail reach up to half a metre further than what rolls, and stood in the wall one stopped at (tests/through.mjs). So it is drawn a little to the side, off whatever it
   would reach into, at most three quarters of a metre; how it rides stays as it was, so nobody is held by it. Between two walls it stays in the middle. → [x, z] or null */
var DRAWN = { car: [1.68, 1.0], motorbike: [1.60, .58], skateboard: [1.27, .50], hoverboard: [1.32, .52] }, AROUND = [[1, 0], [.97, .7], [.97, -.7], [.6, 1], [.6, -1], [0, 1], [0, -1], [-.6, 1], [-.6, -1], [-.97, .7], [-.97, -.7], [-1, 0]];
function keep(s, G){
  var D = DRAWN[s.kind]; if (!D || s.air || !G.block) return null; var S = shape(s, s.x, s.z, s.q), two = s.with || s.two, L = Math.max(D[0], S.long), W = two ? S.wide : D[1], sx = Math.sin(s.q), sz = Math.cos(s.q), ax = 0, az = 0, best = null, was = 99;
  for (var k = 0; k < 10; k++){ var nx = 0, nz = 0, c = 0; for (var i = 0; i < AROUND.length; i++){ var f = AROUND[i][0] * L, r = AROUND[i][1] * W, a = f * sx + r * sz, b = f * sz - r * sx; if (!can(s, G, S.x + ax + a, S.z + az + b)){ var l = Math.hypot(a, b); nx -= a / l; nz -= b / l; c++; } }
    if (c < was){ was = c; best = [ax, az]; } if (!c) break; var n = Math.hypot(nx, nz); if (n < .35) break; ax += nx / n * .085; az += nz / n * .085; }
  return best && (best[0] || best[1]) ? best : null;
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

/* what is pressed for boost, jump and drift. Answers true while the boost or a push pulls */
function play(s, I, G, dt){
  var M = s.may || PLAY, j = !!I.jump && M.jump !== false, new_ = j && !s.held, t = clamp(I.turn || 0, -1, 1), P = s.pw, D = s.dr; s.held = j; s.tb = Math.max(0, (s.tb || 0) - dt); if (s.fuel == null) s.fuel = 1;
  if (new_ && !s.hop && !D){ s.hv = PLAY.hop; s.hop = .001; s.hopAt = 0; s.hopC = s.tw = s.fo = 0; s.spun = s.soared = s.clean = false; s.skips = 0; s.news = true; s.said.push({ what: "hop", v: Math.abs(s.v) }); }
  else if (s.hop && KINDS[s.kind].tricks && TRICKS.on && tricks(s, I, G, dt, j, new_, t, M)) new_ = false;      // it floats: nothing falls
  if (s.hop && !s.fo){ s.hopAt += dt; s.hv -= PLAY.fall * dt; s.hop = Math.max(.001, s.hop + s.hv * dt);
    if (s.hop <= .001 && s.hv < 0){ s.hop = 0; if (hits(s, G, s.x, s.z, s.q) && s.skips < 5){ /* down on a wall's top or a roof too high to roll over: one more skip on from it */ var at_ = s.skips && Math.hypot(s.x - s.sx, s.z - s.sz) < .8; s.sx = s.x; s.sz = s.z; s.skips++; s.hv = PLAY.hop * .8; s.hop = .001; s.hopAt = 0; if (at_) s.v = s.v < 0 ? 4 : -4; /* a wall ahead: it hopped there on the spot, so back the way it came */ else if (Math.abs(s.v) < 3) s.v = s.v < 0 ? -3 : 3; s.way = true; s.clean = false; s.tw = 0; s.news = true; } else { s.hv = 0; s.hopC = 0; s.news = true; s.said.push({ what: "down", v: Math.abs(s.v), spun: !!s.spun, clean: !!s.clean }); if (s.clean && Math.abs(s.v) > 2){ s.tb = PLAY.last[0]; s.fuel = Math.min(1, s.fuel + PLAY.back[0]); s.said.push({ what: "push", n: 1, spun: true }); } s.tw = 0; s.clean = false; } } }
  /* held on, and into the bend: it slides, until it is let go. The longer, the bigger the push out of it */
  if (!D && j && !s.hop && M.drift !== false && s.v > PLAY.from && Math.abs(t) > .25 && !I.brake && (I.go || 0) > -.2){ D = s.dr = t > 0 ? 1 : -1; s.ch = 0; s.news = true; s.said.push({ what: "slide" }); }
  if (D){ s.ch += dt * (.8 + .3 * clamp(t * D, 0, 1)); var n = s.ch >= PLAY.full[1] ? 2 : s.ch >= PLAY.full[0] ? 1 : 0, stop = I.brake || (I.go || 0) < -.3 || s.v < PLAY.from * .7; if (n > (s.lv || 0)){ s.lv = n; s.said.push({ what: "spark", n: n }); }
    if (!j || stop){ s.dr = 0; s.lv = 0; s.news = true; if (n && !stop){ s.tb = PLAY.last[n - 1]; s.v += PLAY.kick[n - 1]; s.fuel = Math.min(1, s.fuel + PLAY.back[n - 1]); s.said.push({ what: "push", n: n }); } s.ch = 0; } }
  var b = !!I.boost && M.boost !== false && !I.brake && (I.go || 0) > -.2; if (!I.boost) s.dry = s.fuel < PLAY.least; else if (s.dry && s.fuel > PLAY.again) s.dry = false; /* a tap on Shift keeps it on: it pulls again by itself once there is enough */ if (b && !s.dry){ s.fuel -= dt / PLAY.tank; if (s.fuel <= 0){ s.fuel = 0; s.dry = true; b = false; } } else { b = false; s.fuel = Math.min(1, s.fuel + dt / PLAY.fill); }
  s.pw = b || s.tb > 0; if (s.pw !== !!P){ s.news = true; if (b && s.pw) s.said.push({ what: "boost" }); } return b ? 2 : s.pw ? 1 : 0;
}

/* spinning and floating. Answers true while it floats */
function tricks(s, I, G, dt, j, new_, t, M){
  if (s.tw && (s.tw += dt) >= TRICKS.spin){ s.tw = 0; s.clean = true; }
  if (new_ && s.hopAt > .05 && !s.spun && M.spin !== false){ s.spun = true; s.tw = .001; s.td = t < -.2 ? -1 : 1; s.fo = 0; s.hv = Math.max(s.hv, TRICKS.up); since(s); s.news = true; s.said.push({ what: "spin" }); }
  else if (j && !s.fo && !s.soared && !s.spun && !s.skips && s.hv < .8 && Math.abs(t) < TRICKS.straight && !I.brake && M.float !== false){ s.soared = true; s.fo = .001; s.news = true; s.said.push({ what: "float" }); }
  if (!s.fo) return false;
  var was = Math.floor(s.fo * 30); s.fo += dt; s.hv = 0; s.hop += (TRICKS.high - s.hop) * (1 - Math.exp(-6 * dt));
  if ((!j || I.brake || Math.abs(t) > TRICKS.hard || s.fo > TRICKS.long) && Math.floor(s.fo * 30) !== was){ if (s.fo > TRICKS.long + TRICKS.more || lands(s, G)){ s.fo = 0; since(s); s.news = true; return false; } if (Math.abs(s.v) < 3){ s.v = s.v < 0 ? -3 : 3; s.way = true; } /* something is right under it: it drifts on over it */ }
  return true;
}
/* is there open ground where it would come down from up there? */
function lands(s, G){ var h = s.hop, d = s.v * .42, x = Math.sin(s.q) * d, z = Math.cos(s.q) * d, ok; s.hop = 0; ok = !hits(s, G, s.x + x, s.z + z, s.q) && !hits(s, G, s.x + x * .7, s.z + z * .7, s.q) && !hits(s, G, s.x + x * .4, s.z + z * .4, s.q); s.hop = h; return ok; }
/* the same height and speed as a hop that began so long ago and so much higher (hopC): that is all the others need to know */
function since(s){ s.hopAt = (PLAY.hop - s.hv) / PLAY.fall; s.hopC = s.hop - arc(s.hopAt); }
function arc(t){ return PLAY.hop * t - PLAY.fall / 2 * t * t; }

function one(s, I, G, near, dt){
  if (s.kind === "feet") return s.leap ? leap(s, G, dt) : feet(s, I, G, near, dt); if (s.hold) return perched(s, I, G, dt); if (s.air) return fly(s, I, G, near, dt);
  var V = how(s), g = on(G, s.x, s.z)[s.kind] || ALL, go = clamp(I.go || 0, -1, 1), v = s.v, a = 0;
  s.gy = G.y(s.x, s.z); if (s.earn == null) s.earn = s.gy; s.ground = G.kind ? G.kind(s.x, s.z) : "road"; s.slope += (slopeAt(s, G) - s.slope) * Math.min(1, dt * 14);
  if (s.kind === "wings"){ if (I.flap && s.puff > .15 && !s.jumped){ lift(s, G); return; } if (!I.flap) s.jumped = false; }
  /* open and waiting (ready): it goes up when the pilot says so, or when they run over an edge */
  if (s.kind === "glider" && s.ready && !(s.want > 0) && go > .3 && v > 2.4 && G.y(s.x + Math.sin(s.q) * 2, s.z + Math.cos(s.q) * 2) < s.gy - 1){ s.want = .8; s.rim = true; }
  if (s.kind === "glider"){ if (I.jump && !s.jumped){ s.want = 1.6; } s.jumped = !!I.jump; if (s.want > 0){ s.want -= dt; go = 1; if (s.straight ? s.want < 1.5 : (s.rim || v >= AIR.off) && open(s, G)){ s.straight = s.rim = false; if (lift(s, G)) return; } } }
  var pw = V.play ? play(s, I, G, dt) : 0; if (s.way){ v = s.v; s.way = false; } /* a skip has its own way, on or back: it was worked out and then not taken (2 Jan 2027) */ if (pw === 2 && go < 1){ go = 1; I = { go: 1, turn: I.turn, boost: true, jump: I.jump }; } /* whoever holds the boost wants to go, without a second thumb for it */
  if (freed(s, I, G, dt)){ s.hop = s.hv = s.dr = s.fo = s.tw = 0; return; }
  // wedged nose first in a corner and still pushing: it backs out by itself, turns to where there is most room, and rolls that way for a moment, as anybody would
  if (s.hx == null || go < .3 || I.brake || s.near < 5 || Math.hypot(s.x - s.hx, s.z - s.hz) > .7){ s.hx = s.x; s.hz = s.z; s.ht = s.t; if (go < .3) s.backT = -9; } else if (V.kind !== 9 && s.t - s.ht > (V.spin ? 1.1 : 1.5)){ /* not a boat (boat-core.js): that slides along the shore */ s.backN = s.bx != null && Math.hypot(s.x - s.bx, s.z - s.bz) < 2.5 ? Math.min(4, (s.backN || 0) + 1) : 0; s.bx = s.x; s.bz = s.z; if (s.backN > 1){ s.nook = { x: s.x, z: s.z, t: s.t - NOOK - 1 }; s.backN = 0; s.bx = null; } /* a third time within a few metres: back and forth doesn't help here, freed() brings it out */ var gone = 1.25 + s.backN * .55; s.backT = s.t + gone; s.ht = s.t + gone; s.freeQ = room(s, G); } /* stuck again at the same place: further back this time */ var out1 = s.backT > s.t; if (s.freeQ != null && (out1 || s.backT > s.t - 1.1 && go > 0)){ var dq = turnTo(s.q, s.freeQ), tq = s.q + Math.sign(dq) * Math.min(Math.abs(dq), dt * 1.5); if (!hits(s, G, s.x, s.z, tq)) s.q = tq; I = { go: go, turn: out1 ? 0 : clamp(-dq * 2, -1, 1) }; if (out1) go = -1; }
  var top = V.top * g[0] * (pw ? PLAY.more : 1), hill = G9 * s.slope / Math.sqrt(1 + s.slope * s.slope) * V.slide * (s.slope > 0 && (V.pick > 5 || V.motor) ? .45 : 1);      // an engine climbs, feet get tired
  var cap = Math.min(s.kind === "glider" && s.want > 0 ? 99 : s.near = beside(s, near), ahead(s, G, v));
  var bite = V.push ? Math.min(1, .28 + Math.abs(v) / 2.4) : 1;      // the last metre of braking is a gentle one, nobody nods
  if (I.brake){ a = -Math.sign(v) * V.brake * g[1] * bite; if (Math.abs(v) < V.brake * dt * 1.5){ v = 0; a = 0; } }
  else if (go > .04){ var e = V.ease && !s.dr && !s.hop ? V.ease * s.turn * s.turn * clamp((v - 5) / 5, 0, 1) : 0, t = top * go * (1 - e); /* whoever turns hard goes slower through it by itself, so a bend is as easy for a thumb as it was before everything got faster */ if (e && v > t * 1.02) a = -Math.min(4, (v - t) * 1.6); else if (v < 0) a = V.brake * .8 * g[1]; else if (v < t) a = V.pick * (pw ? PLAY.pull : 1) * Math.min(1, .35 + g[0] * .65) * (.35 + .65 * go) * (1 - (v / t) * (v / t)); }
  else if (go < -.04){ if (v > .25) a = -V.brake * .85 * g[1] * bite * Math.min(1, -go * 1.4); else { var r = -V.back * g[0] * -go; if (v > r) a = -V.pick * .5 * (1 - (v / r) * (v / r)) - .2; } }
  if (!I.brake){ var over = go > .04 ? clamp((v / (top * go) - 1) / .05, 0, 1) : go < -.04 && v < 0 ? 0 : 1, drag = (V.roll * g[2] + V.air * v * v * (1 + (g[2] - 1) * .3)) * over; a -= hill; if (Math.abs(v) > .02 || Math.abs(hill) > drag) a -= Math.sign(v || -hill) * drag; else if (go < .04 && go > -.04){ a = 0; v = 0; } if (go > -.04 && go < .04 && Math.abs(v) < .25 && V.slide * Math.abs(s.slope) < .22){ a = 0; v *= Math.max(0, 1 - dt * 8); if (Math.abs(v) < .03) v = 0; } }
  if (V.push){ if (v === 0 && a === 0) s.pull = 0; else { s.pull = (s.pull || 0) + clamp(a - (s.pull || 0), -V.push * dt * 1.4, V.push * dt); a = s.pull; } if (I.brake && Math.abs(v) < .2 && a * v > 0) a = 0; }
  if (Math.abs(v) > cap) { a = 0; s.pull = 0; v = Math.sign(v) * Math.max(cap, Math.abs(v) - V.brake * .95 * dt); }
  if (go > .3 && !I.brake && v < 1.5 && v > -.2 && s.slope > 0 && a < .9) a = .9 + (.9 - Math.min(.9, v * .6));      // however steep, however deep the grass: whoever pushes on gets on, if only at a walk
  var was = s.v; v = clamp(v + a * dt, -V.back * 1.4, V.most * (pw ? PLAY.most : 1)); if (Math.abs(v) > cap && Math.abs(v) > Math.abs(was)) v = Math.sign(v) * Math.max(cap, Math.abs(was)); s.a += ((v - was) / dt - s.a) * Math.min(1, dt * 12);
  // the bend: as tight as it can at a crawl, wider and wider the faster it goes
  if (V.push){ var ks = V.quick * (1.9 - .7 * Math.min(1, Math.abs(v) / V.top)); /* the wheel turns quickly at a crawl and calmly at speed, and never with a jerk */ s.tv = (s.tv || 0) + (ks * ks * (clamp(I.turn || 0, -1, 1) - s.turn) - 2 * ks * (s.tv || 0)) * dt; s.turn += s.tv * dt; } else s.turn += (clamp(I.turn || 0, -1, 1) - s.turn) * (1 - Math.exp(-dt * V.quick)); var hand = s.hand = (s.hand || 0) + ((V.drift && I.brake && v > 4 ? clamp(Math.abs(s.turn), 0, 1) : 0) - (s.hand || 0)) * (1 - Math.exp(-dt * 7)), wide = v * v / (V.grip * g[1]), R = (V.push ? Math.pow(Math.pow(V.round, 4) + Math.pow(wide, 4), .25) : Math.max(V.round, wide)) * (1 - .30 * hand),      /* braking into a bend it comes round tighter and slides */ w = -s.turn * v / R; if (V.spin) w -= s.turn * V.spin * Math.max(0, 1 - Math.abs(v) / 2.2) * (v < -.1 ? -1 : 1); if (s.dr) w = -s.dr * (.78 + .44 * s.turn * s.dr) * v / Math.max(V.round * 1.3, v * v / (V.grip * Math.max(.6, g[1]) * 1.3)); /* sliding it comes round by itself, tighter or wider as one steers */ else if (s.hop) w *= .6;
  s.w = w; s.mean = s.mean == null ? w : s.mean + (w - s.mean) * dt * 2.4; v -= Math.sign(v) * Math.min(Math.abs(v), Math.abs(w * v) * .055 * dt * (s.dr ? 1.2 : 3)); s.v = v; s.q += w * dt; s.want = Math.max(0, s.want);
  if (V.drift) s.sl = (s.sl || 0) + (clamp(v * w * V.drift / Math.max(.4, g[1]) * (1 + hand), -2.6, 2.6) * (Math.abs(v) > 3 ? 1 : 0) - (s.sl || 0)) * (1 - Math.exp(-dt * 4.5));
  veer(s, I, G, dt); move(s, G, near, dt); s.earn = climbed(s.earn, s.gy, G.y(s.x, s.z));
}
/* the glider open on a roof, a wall, a boulder: they stand there with it, turn on the spot, and go when the pilot says so or walks on, over the edge (2 Jan 2027: "give chance to allow someone to join not instantly jump").
   A stick still held from walking there doesn't count, it has to be let go of first */
function perched(s, I, G, dt){ s.gy = G.y(s.x, s.z); s.h = s.alt - s.gy; s.v = s.w = s.vy = 0; s.turn += (clamp(I.turn || 0, -1, 1) - s.turn) * (1 - Math.exp(-dt * 7)); s.q -= s.turn * 1.8 * dt; if (Math.abs(I.go || 0) < .15) s.calm.stick = 1; if ((I.go || 0) > .5 && s.calm.stick || I.jump && !s.jumped || s.goes) leaves(s); s.jumped = !!I.jump; }
function leaves(s){ s.hold = s.ready = s.goes = false; s.calm.stick = 0; s.vy = 4.2; s.fl = 0; s.v = 4; s.sp = s.gam = null; s.jumped = true; s.said.push({ what: "jump" }); return true; }
/* a trunk, a lamp, a bench, a large rock on the way: it leans round it by itself in time, by as little as it takes, and no hand on the wheel is overruled by it (the owner, 29 Dec 2026: "never feel
   inhibited"). Looked ahead sixteen times a second, half a second and a second on; before a house or a shore there is no way round, there it slides along as ever */
var ROUND = [.10, .20, .32, .45, .60, .78];
function veer(s, I, G, dt){
  if (!LOW[s.kind] || s.dr || s.hop || !(s.v > 1.6) || !((I.go || 0) > .2) || I.brake){ s.veer = 0; return; }
  if (!(s.veerT > s.t)){ s.veerT = s.t + .06; var o = { kind: s.kind, with: s.with, v: 1, gy: 0, air: false }, D = Math.min(9, 1.4 + s.v * .75), bad = function(q){ for (var k = 1; k <= 3; k++){ var x = s.x + Math.sin(q) * D * k / 3, z = s.z + Math.cos(q) * D * k / 3; o.gy = G.y(x, z); if (hits(o, G, x, z, q)) return true; } return false; }, q0 = s.q + clamp(s.w || 0, -1, 1) * .35; s.veer = 0;
    if (bad(q0)){ if (!KINDS[s.kind].wet && !(s.calm.shore > s.t)){ var wx = s.x + Math.sin(q0) * D, wz = s.z + Math.cos(q0) * D; if (deep(G, wx, wz) && !(G.ford && G.ford(wx, wz))){ s.said.push({ what: "shore", v: s.v }); s.calm.shore = s.t + 14; } }
      for (var i = 0, d0 = s.veerD || (s.turn > 0 ? -1 : 1); i < ROUND.length && !s.veer; i++) for (var j = 0; j < 2 && !s.veer; j++){ var a = ROUND[i] * (j ? -d0 : d0); if (!bad(q0 + a)) s.veer = a; } } s.veerD = s.veer ? Math.sign(s.veer) : 0; s.veerK = s.v / D; }
  if (s.veer){ var w = clamp(s.veer * s.veerK * 3.2, -1.7, 1.7); s.q += w * dt; s.w += w * .6; }
}
function move(s, G, near, dt){
  var V = KINDS[s.kind], sl = s.sl || 0, x = s.x + (Math.sin(s.q) * s.v - Math.cos(s.q) * sl + s.kx) * dt, z = s.z + (Math.cos(s.q) * s.v + Math.sin(s.q) * sl + s.kz) * dt, k = Math.exp(-dt * 5.5); s.kx *= k; s.kz *= k; if (Math.hypot(s.kx, s.kz) < .03) s.kx = s.kz = 0;
  var n = hits(s, G, x, z, s.q);
  if (n && !V.wet && !FLIES_[s.kind] && Math.abs(s.v) > .3 && !(s.calm.shore > s.t)){ var fr = V.long + .7, d1 = Math.sign(s.v); if (deep(G, s.x + Math.sin(s.q) * fr * d1, s.z + Math.cos(s.q) * fr * d1) && !(G.ford && G.ford(s.x + Math.sin(s.q) * fr * d1, s.z + Math.cos(s.q) * fr * d1))){ s.said.push({ what: "shore", v: Math.abs(s.v) }); s.calm.shore = s.t + 14; } }
  if (n){ s.sl = 0;      // along a wall, never through it: what goes into it is lost or thrown back, the rest carries on
    var was = hits(s, G, s.x, s.z, s.q), sx = Math.sin(s.q), sz = Math.cos(s.q), into = -(sx * n.x + sz * n.z) * s.v;
    if (was && was.c >= n.c){ out(s, G); if (Math.abs(s.v) > 4) s.v *= Math.exp(-dt * 7); } else {
      if (into > .1){ var hard = into > 2.2; if (hard && (s.calm.wall || 0) < s.t){ s.said.push({ what: "wall", v: into }); s.calm.wall = s.t + .7; } var tx = -n.z, tz = n.x; if (tx * sx + tz * sz < 0){ tx = -tx; tz = -tz; } if (s.v < 0){ tx = -tx; tz = -tz; } var along = tx * sx + tz * sz;
        if (Math.abs(along) > .35 && Math.abs(s.v) > .4){ s.q += turnTo(s.q, Math.atan2(tx, tz) + (s.v < 0 ? Math.PI : 0)) * Math.min(1, dt * 5); s.v -= s.v * Math.min(1, dt * (hard ? 7 : 2.5)); } else { var soft_ = LOW[s.kind] && s.v > 0; s.v = soft_ ? s.v * Math.exp(-dt * 9) : hard ? -s.v * .22 : 0;      // nose first and somebody still pushes: it turns to the freer side by itself
          if (!s.aside || s.asideT < s.t){ var l = 0, r = 0; for (var j = 1; j <= 5; j++){ var h = .35 * j; if (!l && !hits(s, G, s.x + Math.sin(s.q + h) * 1.3, s.z + Math.cos(s.q + h) * 1.3, s.q + h)) l = 6 - j; if (!r && !hits(s, G, s.x + Math.sin(s.q - h) * 1.3, s.z + Math.cos(s.q - h) * 1.3, s.q - h)) r = 6 - j; } s.aside = Math.abs(s.turn) > .25 ? -Math.sign(s.turn) : l === r ? s.aside && s.asideT > s.t - 4 ? s.aside /* against the same trunk again: round it the same way, or one turns left and right before it for good */ : (s.kink = -(s.kink || 1)) : l > r ? 1 : -1; } s.asideT = s.t + .5; s.q += s.aside * dt * (soft_ ? 3.2 : 2.1); }
        if (hard){ s.kx += n.x * Math.min(2.4, into * .30); s.kz += n.z * Math.min(2.4, into * .30); } else { s.kx += n.x * .5; s.kz += n.z * .5; } }
      var free = [[s.x + (x - s.x), s.z], [s.x, z], [s.x + n.x * .02, s.z + n.z * .02]]; x = s.x; z = s.z; for (var i = 0; i < 3; i++) if (!hits(s, G, free[i][0], free[i][1], s.q)){ x = free[i][0]; z = free[i][1]; break; }
      if (i === 3 && into <= .1 && Math.abs(s.v) > .3){ s.v *= Math.exp(-dt * 7); if (!s.aside) s.aside = 1; s.asideT = s.t + .5; s.q += s.aside * dt * 1.6; } /* a wing against one trunk, the nose beside the next: nothing to slide along, so it turns out of there */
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
    var i = E.at++, c = E.L[i]; if (i && Math.hypot(c[0] - E.x, c[1] - E.z) > 2.4){ var a = E.q0 + c[2] * TAU / HEAD, ok = true; for (var d = 6.4; d > .2 && ok; d -= .25) ok = fits(E, c[0] + Math.sin(a) * d, c[1] + Math.cos(a) * d, c[2]); if (ok) return i; }      // looked at every quarter metre: at every .7 a thin trunk between two looks was missed, and it drove right back into it
    for (var m = 0; m < (E.loose ? 8 : 6); m++){ var dh = m < 6 ? (m >> 1) === 0 ? 0 : (m >> 1) === 1 ? 1 : -1 : m === 6 ? 1 : -1, w = m > 5 ? 0 : m & 1 ? -.62 : .62, h = (c[2] + dh + HEAD) % HEAD, b = E.q0 + (c[2] + dh * .5) * TAU / HEAD, x = c[0] + Math.sin(b) * w, z = c[1] + Math.cos(b) * w; if (Math.hypot(x - E.x, z - E.z) > 16) continue; var k = key(x - E.x, z - E.z, h); if (E.seen[k]) continue; E.seen[k] = 1; if (!fits(E, x, z, h)) continue; E.L.push([x, z, h, i, w]); } }
  return null;
}
/* no way out at all, walled in on every side (something was put there): straight to the nearest clearing */
function clearing(E){ for (var r = 1.5; r < 30; r += 1) for (var i = 0; i < 20; i++){ var a = i / 20 * TAU, x = E.x + Math.sin(a) * r, z = E.z + Math.cos(a) * r; for (var h = 0; h < HEAD; h += 2){ var q = E.q0 + h * TAU / HEAD, ok = true; for (var d = 0; d < 6.4 && ok; d += .25) ok = fits(E, x + Math.sin(q) * d, z + Math.cos(q) * d, h); if (ok) return [x, z, h, 0, 1, 5]; } } return null; }
function freed(s, I, G, dt){
  var go = I.go || 0, push = Math.abs(go) > .3 && !I.brake && !(s.want > 0) && KINDS[s.kind].kind !== 9 && s.kind !== "wings" && s.near > 1;
  if (!push){ s.nook = s.pen = s.esc = null; return false; } var E = s.esc, round_ = false;
  /* round and round along the inside of a yard it is never at one place, and never out either (2 Jan 2027): whoever only pushes on, steers nowhere and is still within a few metres after seven seconds */
  if (!E){ var R = s.pen; if (!R || Math.abs(I.turn || 0) > .35 || Math.hypot(R.x - s.x, R.z - s.z) > 4.4) s.pen = { x: s.x, z: s.z, t: s.t }; else if (s.t - R.t > 7) round_ = true; }
  if (!E){ var N = s.nook; if (!round_){ if (!N || Math.hypot(N.x - s.x, N.z - s.z) > 1.9){ s.nook = { x: s.x, z: s.z, t: s.t }; return false; } if (s.t - N.t < NOOK) return false; } s.pen = null;
    E = s.esc = { G: G, x: s.x, z: s.z, q0: s.q, o: { kind: s.kind, with: s.with, v: 0, gy: 0, air: false }, L: [[s.x, s.z, 0, -1, 0]], at: 0, seen: {}, way: null, t: s.t }; }
  if (!E.way){ var i = seek(E, 120); if (i === null){ s.v *= Math.exp(-dt * 9); s.kx = s.kz = s.w = 0; return true; } E.way = []; if (i < 0){ var o = clearing(E); if (!o){ s.nook = s.esc = null; return false; } E.way.push(o); } for (; i > 0; i = E.L[i][3]) E.way.unshift(E.L[i]); E.L = E.seen = null; }
  var c = E.way[0], q = E.q0 + c[2] * TAU / HEAD, dx = c[0] - s.x, dz = c[1] - s.z, l = Math.hypot(dx, dz), dq = turnTo(s.q, q), need = Math.max(l / (c[5] || 2.6), Math.abs(dq) / 2.4), k = need <= dt ? 1 : dt / need; s.x += dx * k; s.z += dz * k; s.q += dq * k; s.v += ((c[4] < 0 ? -2.4 : c[4] ? 2.4 : 0) - s.v) * Math.min(1, dt * 8); s.w = s.mean = dq * k / dt; s.kx = s.kz = 0; s.a = 0; s.near = 99; if (k === 1) E.way.shift();
  if (!E.way.length){ s.nook = s.esc = null; s.hx = null; s.backT = -9; s.freeQ = null; s.turn = s.tv = s.sl = 0; /* the wheels straight: turned from before, it drove right back in */ s.v = Math.max(2, s.v); } s.earn = climbed(s.earn, s.gy, G.y(s.x, s.z)); return true;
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
function under(s, G, x, z){ return G.top ? G.top(x, z, s && s.air ? s.alt : undefined) : G.y(x, z); }      // the third: how high whoever flies is, for boughs one flies in under
function open(s, G){ var sx = Math.sin(s.q), sz = Math.cos(s.q), y = G.y(s.x, s.z); for (var r = 1; r < 5; r += 1) if (G.known && !G.known(s.x + sx * r, s.z + sz * r) || under(s, G, s.x + sx * r, s.z + sz * r) > y + 1 + r * .9) return false; return true; }
function lift(s, G){
  var W = s.kind === "wings", y = G.y(s.x, s.z), L = Math.max(s.earn + FLIES[s.kind].high, W ? y + .4 : -1e9, G.sky == null ? -1e9 : Math.min(G.sky, y + (W ? 1e3 : AIR.high))), sx = Math.sin(s.q), sz = Math.cos(s.q);
  if (W ? L - y < 1.5 : L - y < 2.5 && G.y(s.x + sx * 8, s.z + sz * 8) > y - 1.5){ s.want = 0; if (!(s.calm.spent > s.t)){ s.said.push({ what: "spent" }); s.calm.spent = s.t + 5; } if (!W) return false; }      // it has had its lift; from here on foot, or down
  s.from = null; s.air = true; s.ready = false; s.want = 0; s.vy = W ? Math.min(2.4, .8 + Math.max(0, L - y)) : Math.min(AIR.hop, 1.6 + Math.max(0, L - y)); s.h = .02; s.alt = y + .02; s.top = L; s.aim = L; s.base = y; s.down = false; s.fl = 0; s.side = 0; s.jumped = true; s.said.push({ what: "jump" }); return true;
}
/* ── what one comes down on ── (the owner, 29 Dec 2026: "Should be allowed to glide down to anything while hand gliding or flying down. Need to make these kinds of interactions smooth")
   G.top(x, z) is the highest thing there (tops.js in the village). Whoever is under an awning or a crown stands on the ground below it. null: it is higher than they can step */
function floorAt(G, x, z, y, step){ var t = under(null, G, x, z); if (t <= y + step) return t; if (G.clear(x, z)){ t = G.y(x, z); if (t <= y + step) return t; } return null; }
/* a wall to somebody who flies at height y. Under a tree or a roof somebody could walk under they fly too */
var HALF = Math.PI / 2, ROOM = 2.4, STEP = .45, DOWN = 13;      // DOWN: as fast as anybody goes down who has pressed Land, metres a second; twice that from high up
function solid(s, G, x, z, y){ if (G.stop && G.stop(x, z, y)) return true; var t = under(s, G, x, z); return t > y + STEP && !(G.clear(x, z) && y - G.y(x, z) < ROOM && y > G.y(x, z) - STEP); }
/* the wings of a glider reach further than a bird's */
function span(s){ return FLIES[s.kind].wing; }
/* which way out of it: away from all that stands within a wing's length. null: nothing there */
function face(s, G, x, z, py){ var wide = span(s), nx = 0, nz = 0, c = 0; for (var i = 0; i < 12; i++){ var a = i / 12 * TAU, p = Math.sin(a), q = Math.cos(a); if (solid(s, G, x + p * wide, z + q * wide, py)){ nx -= p; nz -= q; c++; } if (solid(s, G, x + p * wide * .5, z + q * wide * .5, py)){ nx -= p * 1.5; nz -= q * 1.5; c++; } } if (!c && !solid(s, G, x, z, py)) return null; var l = Math.hypot(nx, nz); if (l < .05) return { x: -Math.sin(s.q), z: -Math.cos(s.q), c: 25 }; return { x: nx / l, z: nz / l, c: c }; }
/* In the air speed and height are one purse (learnt from how flying is loved in other games, 29 Dec 2026): nose down it gathers speed, pulled up it spends it on height again, and a hand off
   the stick leaves it gliding by itself. sp: how fast it is through the air, gam: how far the nose points up. alt: its height in the place's own metres; h: how high above the ground straight below;
   top: as high as it may be just now */
function fly(s, I, G, near, dt){
  var W = s.kind === "wings", A = FLIES[s.kind], K = W ? s.trick : null, beat = W && !!I.flap && s.puff > 0 && !s.down && !(K && (K.k !== "g" && K.t < LONG[K.k] || K.t < .45)), sx = Math.sin(s.q), sz = Math.cos(s.q), D = !!s.down, up = clamp(I.up == null ? I.go || 0 : I.up, -1, 1), go = W && I.boost && !(I.go < -.3) ? 1 /* Boost alone is forward, no stick needed */ : clamp(I.go || 0, 0, 1), y = G.y(s.x, s.z), py = s.alt, r, t; s.fl += dt; s.gy = y; s.ground = G.kind ? G.kind(s.x, s.z) : "road"; s.base = s.base == null ? y : s.base + (y - s.base) * (1 - Math.exp(-dt * .9));
  if (s.sp == null || s.gam == null){ s.sp = Math.max(s.v, W ? 1 : 5); s.gam = Math.atan2(s.vy, s.sp); }
  if (W){ /* a note lifts her as a beat would, out of the same breath: never higher than wings go */ var lilt = s.lilt > 0 && s.puff > 0 && !D && !beat; if (s.lilt > 0) s.lilt -= dt; if (K && K.k === "g") K.n = (K.n || 0) + dt; s.puff = beat || lilt ? Math.max(0, s.puff - dt) : Math.min(WING.puff, s.puff + dt * WING.easy); s.beat = beat; if (!I.flap) s.jumped = false; else if (D) s.jumped = true; /* whoever still holds Fly while they come down is not off again at once */ }
  else { if ((I.brake || I.jump && !s.jumped) && s.fl > .6) D = s.down = true; s.jumped = !!I.jump; }
  s.earn = Math.min(s.earn, py); var L = Math.max(s.earn + A.high, G.sky == null ? -1e9 : G.sky), first = !W && s.fl < 3 && !D && up > -.1 && s.boost !== false; s.top = L;
  var fl = floorAt(G, s.x, s.z, py, STEP); if (fl == null) fl = py - 1; var f1 = floorAt(G, s.x + sx * s.v * .45, s.z + sz * s.v * .45, py, STEP), under_ = Math.max(fl, f1 == null ? fl : f1), hh = py - under_, wet = s.ground === "water"; s.high = hh;
  // what comes up ahead: it goes over it by itself as long as it has the speed for that. Else it lands on it, or slides along it
  var over = 0, pull = up > .1; if (!D && (W ? go > .1 : up > -.1)) for (r = 1; r < 3 + s.sp * 1.3; r += 1){ t = under(s, G, s.x + sx * r, s.z + sz * r); if (t > py - .7 && t < py + 4 && solid(s, G, s.x + sx * r, s.z + sz * r, py - .9)) over = Math.max(over, Math.min(.62, (t + 1.1 - py) / Math.max(1.5, r - .8))); }
  var gT, a, vh, vy;
  if (D){
    /* Land (the owner, 29 Dec 2026: "Allow forced landing anywhere once pressed"; 2 Jan 2027: "land buttons instead have an inbuilt glide feature (so its landing is smoothly affected by current speed)"): from the
       press on it goes down, on whatever is below. What speed there was carries it on and runs out softly, so whoever comes in fast glides far and runs on, and whoever hangs in the air comes down right there.
       Fast from high up, slower and slower towards the end, so that the feet are set down softly. Stick back: it brakes. It takes no height, no speed and no good place */
    var hi_ = fl, l_ = .5 + s.v * .42; for (r = -1; r < 4; r++){ t = floorAt(G, s.x + (r < 0 ? sx * l_ : Math.sin(r * HALF) * .7), s.z + (r < 0 ? sz * l_ : Math.cos(r * HALF) * .7), py, STEP); if (t != null && (r < 0 || t < fl + 1.2)) hi_ = Math.max(hi_, t); } var h1 = Math.max(0, py - hi_), lead = Math.min(1, Math.abs(I.go || 0) + Math.abs(I.up || 0) + Math.abs(I.turn || 0) * .5) * 1.7;
    s.sp += (Math.max(.5, Math.min(lead, .5 + h1 * .4)) - s.sp) * (1 - Math.exp(-dt * (Math.min(I.go || 0, I.up || 0) < -.3 ? 2.6 : .62))); s.gam = 0; s.gv = 0; vh = s.sp; s.flare = h1 < 3.4;
    vy = -clamp(1.1 + h1 * 1.75, 1.1, DOWN + clamp((h1 - 12) * .45, 0, 7)) /* the higher, the faster: from 45 metres in under five seconds */ - (s.fl0 != null && s.fl0 > fl ? Math.min(4, (s.fl0 - fl) / dt) : 0) /* a slope that falls away under them */; s.fl0 = fl; s.vy += (vy - s.vy) * (1 - Math.exp(-dt * (vy > s.vy ? 14 : 3.6)));
  } else if (K && K.k !== "g" && K.t < LONG[K.k]){
    var B = bend(K.k, K.t, K.v, K.a); vh = B[0]; s.vy = B[1]; s.sp = K.v; s.gam = 0; s.gv = 0;
    if (hh < .7 && s.vy < -.1){ if (K.k === "s") K.t = LONG.s; else s.trick = null; s.vy = Math.max(s.vy, -1); s.news = true; }      // the ground came up: enough
  } else if (W){
    var g_ = K && K.k === "g", m = clamp((go - .05) / .5, 0, 1);      // hand off the stick: it stands in the air and sinks softly; pushed: it flies
    var quick = !!I.boost; /* Boost: the sprint of the air. Flat and quick, a little steeper down than it glides, so nobody gets farther by it than with the hang glider, only sooner */ gT = beat ? quick ? .25 : .34 : lilt ? .16 : quick ? -.155 : g_ ? -.062 + .04 * (s.sp - 8) : -.19 + .05 * (s.sp - A.v); if (over && (beat || s.sp > 4.5)) gT = Math.max(gT, over * (beat ? 1 : .8)); if (!beat && hh < 1.6) gT = Math.max(gT, -.05 - hh * .09);
    a = -G9 * .8 * Math.sin(s.gam) - (g_ ? .0076 : .037) * s.sp * s.sp + (beat ? 3.4 : lilt ? Math.max(0, 6.2 - s.sp) * 1.9 : 0) + (quick ? WING.boost + Math.max(0, 8.5 - s.sp) * 1.5 : 0) /* there at once, not by and by */; var calm = Math.max(.6, 1.2 - hh * .1); s.sp = Math.max(s.sp + (a * m + (calm - s.sp) * 2.4 * (1 - m)) * dt, .5); if (I.go < -.3) s.sp += (.4 - s.sp) * Math.min(1, dt * 3);
    s.gam += clamp(gT - s.gam, -1, 1) * (1 - Math.exp(-dt * 5)); vh = s.sp * Math.cos(s.gam); var hang = beat ? A.up : lilt ? A.up * .5 : g_ ? -.5 : -Math.min(1.5, .55 + hh * .35); vy = s.sp * Math.sin(s.gam) * m + hang * (1 - m); if (beat) vy = Math.max(vy, A.up * .9); else if (lilt) vy = Math.max(vy, A.up * .45); if (py > L - 1 && vy > 0) vy = clamp((L - py) * 1.5, -1.2, vy); s.vy += (vy - s.vy) * (1 - Math.exp(-dt * (beat ? 5 : lilt ? 9 : 4)));
  } else if (first){      // the one high lift, on the wind
    if (s.from == null) s.from = py; var goal = Math.max(py + 1, Math.min(L, s.from + AIR.first)); vy = clamp((goal - py) * 1.5, 0, A.boost); s.vy += (vy - s.vy) * (1 - Math.exp(-dt * 3.2)); s.sp += (A.v - s.sp) * (1 - Math.exp(-dt * 1.1)); vh = s.sp; s.gam = Math.atan2(s.vy, Math.max(4, s.sp)); if (goal - py < 1.2 && s.fl > 1) s.fl = Math.max(s.fl, 3);
  } else {
    var skim = wet ? 1.0 : 1.15; gT = -1 / A.glide + .05 * (s.sp - A.v); if (up < -.05) gT += (-.66 - gT) * Math.min(1, -up * 1.1); else if (pull) gT += (clamp(.17 * (s.sp - A.slow), -.05, .46) - gT) * Math.min(1, up * 1.2);
    if (over && s.sp > 6) gT = Math.max(gT, over); if (py > L - 1.5) gT = Math.min(gT, clamp((L - py) * .25, -.2, .46)); if (s.sp < 5.6) gT = Math.min(gT, -.10 - (5.6 - s.sp) * .16);
    // the last metres: the nose comes up, it slows down and sets its pilot on their feet. Whoever pushes on skims along instead, over grass or water, for as long as they like
    s.flare = !pull && hh < 2.6 && s.fl > .8; if (pull && hh < 2.2) gT = Math.max(gT, clamp((skim - hh) * .22, -.12, .3)); else if (s.flare) gT = Math.max(gT, -.07 - hh * .13);
    a = -G9 * Math.sin(s.gam) - .0166 * s.sp * s.sp * (1 + s.turn * s.turn * .25) + (up > 0 ? .0166 * A.slow * A.slow * Math.min(1, up * 1.2) : 0); if (s.flare) a -= Math.max(0, s.sp - 4.4) * 1.3; s.sp = clamp(s.sp + a * dt, 3.6, A.most);
    { var k2 = over || s.flare ? 9 : 5; s.gv = clamp((s.gv || 0) + (k2 * k2 * (gT - s.gam) - 2 * k2 * (s.gv || 0)) * dt, -1.7, 1.7); s.gam += s.gv * dt; } vh = s.sp * Math.cos(s.gam); s.vy += (s.sp * Math.sin(s.gam) - s.vy) * (1 - Math.exp(-dt * 12));
  }
  if (K){ K.t += dt; if (D || K.k === "g" ? D || beat || K.t > 1.2 && go < .1 && K.n > 1.2 || hh < .5 && K.n > .4 : K.t >= LONG[K.k] + AFTER[K.k]){ s.lilt = 0; s.trick = K.on ? dart(s) : null; s.news = true; if (K.on) s.said.push({ what: "trick", k: "d" }); } else if (K.k === "s" && K.t >= LONG.s && !K.up){ K.up = true; s.news = true; s.said.push({ what: "trick", k: "l" }); } }
  s.v += (Math.min(vh, D ? 99 : Math.max(4.6, ahead(s, G, s.v))) - s.v) * (1 - Math.exp(-dt * (B ? 30 : 10))); py += s.vy * dt; s.aim = s.goal = py + s.vy * 1.1; s.free = true;
  // at the end of the world, or where nothing has been fetched yet, the wind brings it round in a wide bend
  var turn = clamp(I.turn || 0, -1, 1), back = null; if (G.edge) back = G.edge(s.x + sx * 6, s.z + sz * 6); if (!back && G.known && !G.known(s.x + sx * 12, s.z + sz * 12)) back = { x: -sx - sz * .6, z: -sz + sx * .6 };
  if (back){ var d = turnTo(s.q, Math.atan2(back.x, back.z)); if (Math.abs(d) > .5) turn = -Math.sign(d) * 1.25; }
  /* a turn builds up and runs out softly, as with a hand on the bar: a spring, so that not even the pull itself jumps (learnt from how flying is loved in other games, 29 Dec 2026) */ { var k1 = W ? 10 : 6; s.tv = (s.tv || 0) + (k1 * k1 * (turn - s.turn) - 2 * k1 * (s.tv || 0)) * dt; s.turn += s.tv * dt; } s.w = -s.turn * A.w * (W ? 1 : clamp(1.25 - (s.sp - A.v) * .05, .8, 1.35)); s.mean = s.mean == null ? s.w : s.mean + (s.w - s.mean) * dt * 2.4; s.q += s.w * dt;
  var nx = s.x + (Math.sin(s.q) * s.v + s.kx) * dt, nz = s.z + (Math.cos(s.q) * s.v + s.kz) * dt, kk = Math.exp(-dt * 4);
  // an edge just ahead that is hardly higher than its feet: up onto it, not into it
  t = under(s, G, nx + sx * .5, nz + sz * .5); if (!s.edge0 || Math.hypot(s.edge0.x - s.x, s.edge0.z - s.z) > 1.2 || Math.abs(s.edge0.y - py) > .7) s.edge0 = { x: s.x, z: s.z, y: py, t: s.fl }; if (!D && s.fl - s.edge0.t < 2.5 && t > py && t < py + 1 && solid(s, G, nx + sx * .5, nz + sz * .5, py) && !(G.stop && G.stop(nx + sx * .5, nz + sz * .5, py))){ py = Math.min(t, py + 5 * dt); s.vy = Math.max(s.vy, 0); }      // a wing's length of wall beside it can keep it from getting on: after 2.5 s at one place it lets go and sinks, or it hung there for good
  // whoever pushes on and has got nowhere for a while, in a nook between crowns and walls, is lifted out over the top of it
  if (!D && (go > .1 || up > .1 || !W)){ if (!s.spot || Math.hypot(s.spot.x - s.x, s.spot.z - s.z) > 2.4) s.spot = { x: s.x, z: s.z, t: s.fl }; else if (s.fl - s.spot.t > 2.2){ var hi = -1e9; for (r = 0; r < 9; r++) hi = Math.max(hi, under(s, G, s.x + (r % 3 - 1) * 1.6, s.z + ((r / 3 | 0) - 1) * 1.6)); if (py < hi + 1.1){ nx = s.x; nz = s.z; py += 4.4 * dt; s.vy = 1.5; s.sp = Math.max(s.sp, W ? 5 : 7); s.lifts = true; } else s.spot = null; } } else s.spot = null; if (!s.spot || s.fl - s.spot.t < 2) s.lifts = false;
  // it never holds anybody: what goes into a wall is lost, the rest carries on along it, and the nose comes round to the freer side
  // on the way down after Land it only keeps its wings off what stands beside it, at most a good step away from it, or a steep slope would push it all the way down with it, and never slips in under a roof or a crown: it comes down on that instead
  if (!D){ s.off = 0; s.fl0 = null; } else if (s.v < 2.4){ f = s.off < 1.4 ? face(s, G, nx, nz, py) : null; if (f){ s.off += 1.3 * dt; var in_ = Math.max(0, -(Math.sin(s.q) * f.x + Math.cos(s.q) * f.z) * s.v) + 1.3, fx = nx + f.x * in_ * dt, fz = nz + f.z * in_ * dt; if (!solid(s, G, fx, fz, py)){ nx = fx; nz = fz; } }
    if (solid(s, G, nx, nz, py)){ nx = s.x; nz = s.z; if (solid(s, G, nx, nz, py)){ t = under(s, G, nx, nz); py += Math.min(5 * dt, Math.max(0, t - py)) - s.vy * dt; s.vy = 0; } } }
  var f = D && s.v < 2.4 || s.lifts ? null : face(s, G, nx, nz, py);      // still fast after Land: led along the wall like everybody who flies
  s.qw = (s.qw || 0) * Math.exp(-dt * (f ? 1 : 6)); s.q += s.qw * dt;      // it is led round, never jerked
  if (f){ var into = -(Math.sin(s.q) * f.x + Math.cos(s.q) * f.z) * s.v; if (into > 0){ var ta = Math.atan2(f.x, f.z), a1 = turnTo(s.q, ta + 1.35), a2 = turnTo(s.q, ta - 1.35), to = !s.side && Math.abs(Math.abs(a1) - Math.abs(a2)) < .25 ? (s.turn < 0 ? Math.max(a1, a2) : Math.min(a1, a2)) : s.side ? (s.side > 0 ? Math.max(a1, a2) : Math.min(a1, a2)) : Math.abs(a1) < Math.abs(a2) ? a1 : a2; if (!s.side) s.side = to < 0 ? -1 : 1; if (Math.abs(to) > 2.6) to = -Math.sign(to) * (TAU - Math.abs(to)); s.qw = (s.qw || 0) + (clamp(to * 6, -3.4, 3.4) - (s.qw || 0)) * (1 - Math.exp(-dt * 10)); s.sp += (Math.max(W ? 2 : 4.4, s.sp * .8) - s.sp) * Math.min(1, dt * 4); if (into > 2 && !(s.calm.wall > s.t)){ s.said.push({ what: "wall", v: 2 }); s.calm.wall = s.t + 1.5; } nx += f.x * into * dt; nz += f.z * into * dt; }
    var k = Math.min(3.2, .6 + f.c * .22) * dt; nx += f.x * k; nz += f.z * k; s.sideT = s.t + .8;
    if (solid(s, G, nx, nz, py)){ nx = s.x; nz = s.z; if (solid(s, G, nx, nz, py)) for (r = .15; r < 14; r += r < 1 ? .15 : .5){ var hit = null; for (i = 0; i < 16 && !hit; i++){ var b_ = i / 16 * TAU, gx = s.x + Math.sin(b_) * r, gz = s.z + Math.cos(b_) * r; if (!solid(s, G, gx, gz, py)) hit = [gx, gz]; } if (hit){ var m_ = Math.min(1, 6 * dt / r); nx = s.x + (hit[0] - s.x) * m_; nz = s.z + (hit[1] - s.z) * m_; break; } } }
  } else if (!(s.sideT > s.t)) s.side = 0;
  // nobody is landed upon
  if (hh < 2.2 && s.vy < 0 && near) for (var i = 0, N = near.people || []; i < N.length; i++){ var px = nx - N[i].x, pz = nz - N[i].z, pl = Math.hypot(px, pz) || 1e-3; if (pl < 1.2){ if (pl < .02){ px = sz; pz = -sx; pl = 1; } var pk = (1.2 - pl) * 4 * dt; if (!solid(s, G, nx + px / pl * pk, nz + pz / pl * pk, py)){ nx += px / pl * pk; nz += pz / pl * pk; } } }
  s.x = nx; s.z = nz; s.kx *= kk; s.kz *= kk; s.a *= .98; s.near = 99; y = G.y(s.x, s.z);
  if (near) for (i = 0, N = near.rides || []; i < N.length; i++){ var o = N[i]; if (!FLIES[o.kind] || !(o.h > .3) || Math.abs(o.h - (py - y)) > 1.6 || s.calm[o.id] > s.t) continue; var ex = s.x - o.x, ez = s.z - o.z, l = Math.hypot(ex, ez) || 1; if (l > 2.2) continue; boing(s, o.id, ex / l, ez / l, 3); s.said.push({ what: "knock", id: o.id, v: 3, x: ex / l, z: ez / l }); }
  // down: on whatever is there. on: it is the walk map's own ground, else it is a top or water (feet() below)
  fl = floorAt(G, s.x, s.z, py, STEP); if (fl == null) fl = -1e9;
  if (py <= fl + .02 && s.fl > (D ? .06 : W ? .2 : .4) && !(beat && s.vy > 0)) touch(s, G, fl); else { py = Math.max(py, fl + .02); s.alt = py; s.h = Math.max(.04, py - y); }
}
/* ── what each bird can do up there that nobody else can ── (own-moves.js) Two quick taps on Fly. o: a whole loop, up, over and round to where it began; s: a swoop down and up again, and then a laugh;
   g: on and on without a beat, for as long as they hold their course. Races are the same for all: none of it is faster than wings are, and the way up still ends where it does for everybody.
   told in the line as one more field: the letter and how long it has gone on, in ms; everybody else works out the same curve (bend) */
var TRICK = { koki: "o", kiki: "s", maggie: "g" }, LONG = { o: 1.3, s: 1.55, g: 1e9, d: .46 }, AFTER = { o: 0, s: 1.5, g: 0, d: 0 };
/* tapped again while it goes on: out of it into a dive with a roll, flat and quick, never up and no faster than wings are; tapped on: the next one follows on its heels */
function dart(s){ return { k: "d", t: 0, v: clamp((s.sp || 0) + 1.6, 6.4, 9), a: s.high == null || s.high > 2.4 ? 1.7 : 0 }; }
function trick(s, who, G){ var k = TRICK[who], y, f, L; if (!k || s.kind !== "wings" || !s.air || s.down) return null; if (s.trick){ if (s.trick.k === "g"){ if (s.puff > .3) s.lilt = .2; s.trick.n = 0; return "more"; } if (s.trick.k === "d"){ s.trick.on = true; return "more"; } if (s.trick.t < .12) return "more"; s.trick = dart(s); s.news = true; return "d"; } y = s.alt; f = floorAt(G, s.x, s.z, y, STEP); f = y - (f == null ? y - 9 : f); L = s.top == null ? y + 3 : s.top;
  s.trick = { k: k, t: 0, v: k === "o" ? clamp(s.sp || 0, 6.4, 9) : 7.5, a: k === "o" ? clamp((L - y - .1) * Math.PI / LONG.o, 3.2, 8.4) : k === "s" ? f - 1.5 > 2.6 ? Math.min(f - 1.5, 5) : -clamp(L - y - .3, 0, 3.4) /* too low to swoop from: up first, then down */ : 0 }; s.news = true; if (k === "g"){ if (s.puff > .3) s.lilt = .2; s.trick.n = 0; } return k; }
/* how fast ahead and up at that moment: [ahead, up] */
function bend(k, t, v, a){ if (k === "d") return [v, -a]; if (k === "o"){ var th = t / LONG.o * TAU; return [v * (.5 + .5 * Math.cos(th)), a * Math.sin(th)]; } var u = t / LONG.s; return [v * (1 + .4 * Math.sin(u * Math.PI)), -a * Math.PI / LONG.s * Math.sin(u * TAU) + 1.2 * u]; }
/* on second thoughts: pressed again on the way down, it flies on from there */
function onward(s){ if (!s.air || !s.down) return false; s.down = s.flare = false; s.sp = s.kind === "wings" ? 5 : 8.4; s.gam = -.08; s.gv = 0; s.vy = Math.max(s.vy, -1.5); s.fl = Math.max(s.fl, 3); s.spot = null; return true; }
/* feet meet something: the wing's speed goes into a run, and up to a run it is no more */
function touch(s, G, fl){ var y = G.y(s.x, s.z), v = s.vy, wet = deep(G, s.x, s.z) && Math.abs(fl - y) < .3; s.air = false; s.alt = fl; s.on = G.clear(s.x, s.z) && Math.abs(fl - y) < .4 && !wet ? null : wet ? "water" : "top"; s.h = s.on ? fl - y : 0; s.vy = 0; s.v = Math.min(s.v, 9); s.sp = s.gam = null; s.tv = s.gv = s.qw = 0; s.boost = null; s.base = s.from = null; s.turn *= .5; s.want = 0; s.flare = s.down = false; s.earn = Math.min(s.earn, Math.max(y, fl)); var pool = G.pool ? G.pool(s.x, s.z) : null; if (pool != null && fl > pool - .1) pool = null; s.said.push({ what: "land", v: Math.max(1, -v), wet: wet || pool != null, at: pool == null ? fl : pool, top: s.on === "top" }); }

/* ── on foot where the walk map ends ── a roof, a crown, a wall, the sails' house, or in deep water. One walks, jumps, and steps off any edge; whatever is too steep or too narrow to stand on lets
   one slide down it, gently. I.dir: which way (an angle as q), I.amt: how hard, 0 to 1, I.jump. Back on the walk map's own ground s.done says so */
var FEET = { walk: 1.7, run: 4.6, swim: 2.3, jump: 5.4, pull: 13, fall: 9, steep: 1.25 };
function feet(s, I, G, near, dt){
  var y = G.y(s.x, s.z), fl = floorAt(G, s.x, s.z, s.alt, s.vy ? .5 : s.wet || s.wade ? 1.5 : STEP), amt = clamp(I.amt == null ? Math.abs(I.go || 0) : I.amt, 0, 1), dir = I.dir == null ? s.q : I.dir, i; if (s.mx == null){ s.mx = Math.sin(s.q) * s.v; s.mz = Math.cos(s.q) * s.v; } if (s.earn == null) s.earn = y; s.fl = (s.fl || 0) + dt; if (fl == null) fl = s.alt;
  var wet = deep(G, s.x, s.z) && Math.abs(fl - y) < .3, sink = wet ? .42 : G.leaf && G.leaf(s.x, s.z) ? .16 : 0, on = s.vy <= 0 && s.alt <= fl - sink + .04; s.wet = wet && on; s.up = !on; var pool = wet || !G.pool ? null : G.pool(s.x, s.z), wade = s.wade = pool != null && s.alt < pool - .12 && on;      // knee deep in a brook: slower, and up its bank in one step
  var top = wet ? FEET.swim * (.4 + .6 * amt) : amt > .92 && I.run !== false ? FEET.run : FEET.walk * Math.min(1, amt * 1.4) + (FEET.run - FEET.walk) * clamp((amt - .5) / .5, 0, 1), tx = amt > .05 ? Math.sin(dir) * (top = s.wade ? Math.min(top, 2.1) : top) : 0, tz = amt > .05 ? Math.cos(dir) * top : 0, k = on ? wet ? 2.2 : amt > .05 ? 9 : 6 : amt > .05 ? 3 : .6;
  if (on && !wet){      // how it lies under them: too steep, or hardly wider than a foot
    var gx = 0, gz = 0, hold = 0, lx = 0, lz = 0; for (i = 0; i < 8; i++){ var a = i / 8 * TAU, p = Math.sin(a), q = Math.cos(a), h = floorAt(G, s.x + p * .32, s.z + q * .32, s.alt, STEP); if (h == null){ hold++; h = fl + STEP; lx -= p; lz -= q; } else if (h > fl - .5) hold++; else { lx += p; lz += q; } h = clamp(h - fl, -.6, .6); gx -= p * h; gz -= q * h; }
    var g = Math.hypot(gx, gz) / 4 / .32; s.steep = g; if (hold < 3 || g > FEET.steep){ var lw = Math.hypot(hold < 3 ? lx : gx, hold < 3 ? lz : gz), sx = lw < .05 ? Math.sin(s.q) : (hold < 3 ? lx : gx) / lw, sz = lw < .05 ? Math.cos(s.q) : (hold < 3 ? lz : gz) / lw; s.slip = Math.min(1, (s.slip || 0) + dt * 2.5); tx += sx * 2.4 * s.slip; tz += sz * 2.4 * s.slip; } else s.slip = Math.max(0, (s.slip || 0) - dt * 4); }
  // whoever comes in faster than they run runs that off over some metres (the owner, 29 Dec 2026: smooth): no stop, and with a hand on the stick straight into their own run
  var v0 = Math.hypot(s.mx, s.mz), fast = on && !wet && !s.wade && v0 > Math.max(1.2, Math.hypot(tx, tz)) + .3 && s.runs !== 0; if (fast){ var v2 = Math.max(Math.hypot(tx, tz), v0 - (amt > .05 ? 6.5 : 9) * dt), sq = amt > .05 ? turnTo(Math.atan2(s.mx, s.mz), dir) : 0, a0 = Math.atan2(s.mx, s.mz) + clamp(sq, -3 * dt, 3 * dt); s.mx = Math.sin(a0) * v2; s.mz = Math.cos(a0) * v2; } else {
  s.mx += (tx - s.mx) * (1 - Math.exp(-dt * k)); s.mz += (tz - s.mz) * (1 - Math.exp(-dt * k)); }
  if (I.jump && !s.jumped && (on || s.fl - (s.onT || 0) < .12)){ s.vy = wet ? FEET.jump * .92 : FEET.jump; s.jumped = true; s.news = true; s.said.push({ what: "hop", wet: wet }); on = false; s.onT = -9; } if (!I.jump) s.jumped = false; if (on) s.onT = s.fl;
  // on by a step: along a wall, never through it, and over the edge of anything
  var nx = s.x + (s.mx + s.kx) * dt, nz = s.z + (s.mz + s.kz) * dt, st = s.wet || s.wade ? 1.5 : on ? STEP : .55, kk = Math.exp(-dt * 5); s.kx *= kk; s.kz *= kk; var ok = function(x, z){ return !(G.edge && G.edge(x, z)) && !(G.stop && G.stop(x, z, s.alt)) && floorAt(G, x + Math.sign(x - s.x) * .12, z + Math.sign(z - s.z) * .12, s.alt, st) != null && floorAt(G, x, z, s.alt, st) != null; };
  if (ok(nx, nz)){ s.x = nx; s.z = nz; s.nookT = s.fl; } else if (ok(nx, s.z)){ s.x = nx; s.mz *= .5; } else if (ok(s.x, nz)){ s.z = nz; s.mx *= .5; } else { s.mx *= .3; s.mz *= .3; }
  fl = floorAt(G, s.x, s.z, s.alt, st); if (fl == null) fl = Math.max(s.alt, G.y(s.x, s.z)) /* a bank above whoever sinks there: the land itself is always a floor */; fl -= sink;
  if (on && fl > s.alt - .5) { s.alt += (fl - s.alt) * (1 - Math.exp(-dt * 16)); s.vy = 0; if (fl - s.alt > .3) s.alt = fl - .3; }
  else { if (on){ s.news = true; } s.vy = Math.max(-FEET.fall, s.vy - FEET.pull * dt); s.alt += s.vy * dt; if (s.alt <= fl && s.vy <= 0){ var v = -s.vy; s.alt = fl; s.vy = 0; s.news = true; s.said.push({ what: v > 2.5 || deep(G, s.x, s.z) ? "land" : "step", v: v, wet: pool != null && fl < pool - .1 || deep(G, s.x, s.z) && Math.abs(fl + sink - G.y(s.x, s.z)) < .3, at: pool != null && fl < pool - .1 ? pool : fl + sink, foot: true }); } }
  var v1 = Math.hypot(s.mx, s.mz); if (v1 > .15) s.q += turnTo(s.q, Math.atan2(s.mx, s.mz)) * (1 - Math.exp(-dt * (wet ? 5 : 11))); s.a = 0; s.v = v1; s.w = 0; s.mean = 0; y = G.y(s.x, s.z); s.h = Math.max(-1, s.alt - y); s.air = true; s.near = 99; s.goal = s.vy ? Math.max(fl, s.alt + s.vy * .5) : s.alt; s.gy = y; s.ground = wet ? "water" : "stone"; s.earn = Math.min(s.earn, s.alt);
  s.done = s.vy === 0 && !wet && G.clear(s.x, s.z) && Math.abs(s.alt - y) < .4 && v1 < (amt > .05 ? FEET.run + .2 : 1.4);
  // a yard without a way out, between two walls: whoever pushes and gets nowhere hops out of it, in one long leap to the nearest open ground
  if (amt > .3 && s.vy === 0){ if (!s.mark || Math.hypot(s.mark.x - s.x, s.mark.z - s.z) > .9) s.mark = { x: s.x, z: s.z, t: s.fl }; else if (s.fl - s.mark.t > 2.2){ s.mark = null; var to = null; for (var r = 1; r < 40 && !to; r += .5) for (i = 0; i < 24 && !to; i++){ var b = dir + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU / 24, X = s.x + Math.sin(b) * r, Z = s.z + Math.cos(b) * r; if (G.clear(X, Z) && under(s, G, X, Z) - G.y(X, Z) < .4 && !(G.edge && G.edge(X, Z))) to = { x: X, z: Z }; } if (to){ var hi = s.alt; for (r = 0; r <= 1; r += .05) hi = Math.max(hi, under(s, G, s.x + (to.x - s.x) * r, s.z + (to.z - s.z) * r)); s.leap = { x0: s.x, z0: s.z, y0: s.alt, x: to.x, z: to.z, y: G.y(to.x, to.z), top: Math.max(hi, G.y(to.x, to.z)) + .8, t: 0, T: clamp(.7 + Math.hypot(to.x - s.x, to.z - s.z) * .09 + (hi - s.alt) * .12, .8, 3) }; s.news = true; } } } else if (!(amt > .3)) s.mark = null;
}
function leap(s, G, dt){ var l = s.leap; l.t = Math.min(1, l.t + dt / l.T); var u = l.t, x = s.x, z = s.z, y = s.alt, a = l.top - l.y0, b = l.top - l.y, pk = Math.sqrt(a) / (Math.sqrt(a) + Math.sqrt(b)); s.x = l.x0 + (l.x - l.x0) * u; s.z = l.z0 + (l.z - l.z0) * u; s.alt = u < pk ? l.top - a * Math.pow(1 - u / pk, 2) : l.top - b * Math.pow((u - pk) / (1 - pk), 2); s.mx = (s.x - x) / dt; s.mz = (s.z - z) / dt; s.v = Math.hypot(s.mx, s.mz); s.vy = (s.alt - y) / dt; s.goal = s.alt + s.vy * .5; if (s.v > .2) s.q += turnTo(s.q, Math.atan2(s.mx, s.mz)) * Math.min(1, dt * 9); s.h = s.alt - G.y(s.x, s.z); s.up = true; s.wet = false; s.fl += dt; if (u === 1){ s.leap = null; s.vy = 0; s.mx *= .4; s.mz *= .4; s.v *= .4; s.done = true; s.said.push({ what: "land", v: 2, foot: true }); } }

/* on by dt, in steps of a hundred-and-twentieth of a second, whatever the page draws */
function step(s, I, G, dt, near){ s.said = []; s.rest = Math.min(.25, s.rest + dt); while (s.rest >= H){ s.rest -= H; s.t += H; s.o = { x: s.x, z: s.z, q: s.q, alt: s.alt, h: s.h, hop: s.hop, air: s.air }; one(s, I || {}, G, near, H); s.o.X = s.x; s.o.Z = s.z; } if (!s.air && s.h){ s.h = 0; } s.y = G.y(s.x, s.z) + s.h; return s; }
/* what is drawn: the way between the last two small steps, as far as this picture's moment has come (move-core.js, shown). Pictures come a hair sooner or later than the sums: one showed one step, the next
   three, and a car went at 2 metres a second and at 11 in turn. Whoever was put elsewhere since, or has just left the ground or come down, is there at once */
function shown(s){ var o = s.o, k = s.rest / H, d = { x: s.x, z: s.z, q: s.q, alt: s.alt, h: s.h, hop: s.hop || 0 }; if (!o || !(k < 1) || o.X !== s.x || o.Z !== s.z || Math.hypot(s.x - o.x, s.z - o.z) > 1) return d; d.x = o.x + (s.x - o.x) * k; d.z = o.z + (s.z - o.z) * k; d.q = s.q - turnTo(o.q, s.q) * (1 - k); if (o.air === s.air){ if (s.alt != null && o.alt != null) d.alt = o.alt + (s.alt - o.alt) * k; d.h = o.h + (s.h - o.h) * k; } if (s.hop && o.hop) d.hop = o.hop + (s.hop - o.hop) * k; return d; }
/* standing still, nothing to tell */
function still(s){ if (s.kind === "feet") return !s.vy && !s.leap && Math.abs(s.v) < .05; return (!s.air || s.hold) && !s.hop && Math.abs(s.v) < .05 && !s.kx && !s.kz && Math.abs(s.w) < .02 && !(s.want > 0); }

/* ── the line ── */
function n(x, k){ return Math.round(x * (k || 100)); }
function num(x, k){ return /^-?\d{1,6}$/.test(x) ? +x / (k || 100) : NaN; }
function told(s, t){ var V = how(s), u = s.air ? s.v : clamp(s.v + s.a * .85, -V.back * 1.4, Math.max(V.most, s.v)); if (!s.air && (s.v >= 0) !== (u >= 0)) u = 0; return { k: "r", kind: s.kind, with: s.with || null, t: t, x: s.x, z: s.z, q: s.q - Math.round(s.q / TAU) * TAU, v: s.trick && s.trick.k !== "g" && s.trick.t < LONG[s.trick.k] ? s.trick.v : s.v, u: still(s) ? 0 : u, w: still(s) ? 0 : s.mean == null ? s.w : s.w * .5 + s.mean * .5, h: s.air ? s.alt : null, j: V.play && s.hop && !s.fo ? s.hopAt : null, c: V.tricks && s.hop && !s.fo && s.hopC || 0, f: V.tricks && s.hop && s.fo ? s.hop : null, sp: V.tricks && s.hop && s.tw ? s.td * s.tw : 0, d: V.play && s.dr || 0, b: !!(V.play && s.pw) /* said only of what can do it in the world: read() takes nothing else. In a race every vehicle has a Boost (circuit-wheel.js) */, tr: s.trick ? s.trick.k : null, tt: s.trick ? s.trick.t : 0, to: s.trick && s.trick.k !== "g" && s.trick.t < LONG[s.trick.k] ? s.alt + s.trick.a * .6 : s.air ? s.alt + clamp((s.goal == null ? s.alt : s.goal) - s.alt, -6, 6)   : null }; }
function write(s, t){ var m = s.k === "r" ? s : told(s, t); return "r" + LETTER[m.kind] + (m.with ? "." + m.with : "") + "|" + Math.round(m.t).toString(36) + "|" + n(m.x) + "," + n(m.z) + "|" + n(m.q) + (m.v || m.u || m.w || m.h != null || m.j != null || m.f != null ? "|" + n(m.v) + "," + n(m.u) + "|" + n(m.w, 1000) + (m.j != null || m.f != null || m.d || m.b ? "|" + (m.j != null ? "j" + Math.min(1290, Math.round(m.j * 1000)).toString(36) + (m.c ? "H" + clamp(n(m.c) + 100, 0, 400).toString(36) : "") : "") + (m.f != null ? "F" + clamp(n(m.f), 0, 160).toString(36) : "") + (m.sp ? (m.sp > 0 ? "X" : "Y") + Math.min(1290, Math.round(Math.abs(m.sp) * 1000)).toString(36) : "") + (m.d ? m.d > 0 ? "dr" : "dl" : "") + (m.b ? "b" : "") : m.h != null ? "|" + n(m.h, 10) + "," + n(m.to, 10) + (m.tr ? "|" + m.tr + Math.min(46000, Math.round(m.tt * 1000)).toString(36) : "") : "") : ""); }
function read(line){
  if (typeof line !== "string" || line.length > 120) return null; var p = line.split("|"), w2 = /^(r[a-z])\.([A-Za-z0-9_-]{1,32})$/.exec(p[0]); if (w2){ p[0] = w2[1]; w2 = w2[2]; } var kind = p[0].length === 2 && p[0][0] === "r" ? NAME[p[0][1]] : null, t = /^[0-9a-z]{6,9}$/.test(p[1] || "") ? parseInt(p[1], 36) : NaN; if (!kind || !isFinite(t) || (p.length !== 4 && p.length !== 6 && p.length !== 7 && p.length !== 8)) return null;
  var a = p[2].split(","), x = num(a[0]), z = num(a[1]), q = num(p[3]), v = 0, u = 0, w = 0, h = null, to = null, V = KINDS[kind]; if (a.length !== 2 || !(Math.abs(x) <= FAR) || !(Math.abs(z) <= FAR) || !(Math.abs(q) <= 6.4)) return null;
  if (p.length > 4){ var b = p[4].split(","); v = num(b[0]); u = num(b[1]); w = num(p[5], 1000); var lim = Math.max(21.5, V.most * (V.play ? PLAY.most : 1)) + .1 /* what anything goes at most: in a race all have one speed, and one push (circuit-race-core.js) */; if (b.length !== 2 || !(Math.abs(v) <= lim) || !(Math.abs(u) <= lim) || !(Math.abs(w) <= 4)) return null; }
  var tr = null, tt = 0; if (p.length === 8){ tr = /^([osgd])([0-9a-z]{1,3})$/.exec(p[7]); if (!tr || kind !== "wings") return null; tt = parseInt(tr[2], 36) / 1000; tr = tr[1]; }
  var J = null; if (p.length === 7 && !FLIES_[kind]){ J = /^(?:j([0-9a-z]{1,2})(?:H([0-9a-z]{1,2}))?)?(?:F([0-9a-z]{1,2}))?(?:([XY])([0-9a-z]{1,2}))?(d[lr])?(b)?$/.exec(p[6]); if (!J || !p[6] || !V.play || (J[2] || J[3] || J[4]) && !V.tricks || J[1] && J[3] || J[2] && parseInt(J[2], 36) > 400 || J[3] && parseInt(J[3], 36) > 160) return null; p.length = 6; }
  if (p.length > 6){ var c = p[6].split(","); h = num(c[0], 10); to = num(c[1], 10); if (!FLIES_[kind] || c.length !== 2 || !(h >= -60 && h <= 400) || !(to >= -60 && to <= 400)) return null; }
  return { k: "r", kind: kind, with: w2 || null, t: t, x: x, z: z, q: q, v: v, u: u, w: w, h: h, to: to, tr: tr, tt: tt, j: J && J[1] ? parseInt(J[1], 36) / 1000 : null, c: J && J[2] ? parseInt(J[2], 36) / 100 - 1 : 0, f: J && J[3] ? parseInt(J[3], 36) / 100 : null, sp: J && J[4] ? (J[4] === "X" ? 1 : -1) * parseInt(J[5], 36) / 1000 : 0, d: J && J[6] ? J[6] === "dr" ? 1 : -1 : 0, b: !!(J && J[7]) };
}
/* whoever rides along: one line when they get on, one when they'd like to get off, nothing in between; where they are the driver's line says */
function sit(id, t, off){ return "o|" + Math.round(t).toString(36) + "|" + id + (off ? "|1" : ""); }
function sits(line){ var p = /^o\|([0-9a-z]{6,9})\|([A-Za-z0-9_-]{1,32})(\|1)?$/.exec(typeof line === "string" ? line : ""); return p ? { k: "o", t: parseInt(p[1], 36), on: p[2], off: !!p[3] } : null; }
/* what everybody else works out from it: it goes on as it went, gathers or loses speed as it said, and after a while without news it rolls out */
var COAST = 3600, P = 1 / 40;
function seen(m){
  var s = { x: m.x, z: m.z, q: m.q, v: m.v, h: m.h }, n = 0, was = s, W = null;
  function on1(){ was = { x: s.x, z: s.z, q: s.q, v: s.v, h: s.h }; var tt = m.tr && m.tr !== "g" ? m.tt + n * P : 99; if (tt < 90 && tt < LONG[m.tr]){ var B = bend(m.tr, tt, m.v, (m.to - m.h) / .6); s.v = B[0]; s.q += m.w * P; s.x += Math.sin(s.q) * s.v * P; s.z += Math.cos(s.q) * s.v * P; s.h += B[1] * P; n++; return; } var late = n * P * 1000 > COAST, u = late ? 0 : m.u, w = late ? 0 : m.v && Math.abs(m.v) > 1 && m.h == null ? m.w * clamp(Math.abs(s.v / m.v), .2, 1.6) : m.w; if (m.h != null && late) u = m.u; s.v += (u - s.v) * (1 - Math.exp(-P / .85)); s.q += w * P; s.x += Math.sin(s.q) * s.v * P; s.z += Math.cos(s.q) * s.v * P; if (m.h != null && !(m.tr && m.tr !== "g" && m.tt < LONG[m.tr])) s.h += (m.to - s.h) * (1 - Math.exp(-P / 1.1)); n++; }
  return { m: m, at: function(now){ var t = Math.max(0, now - m.t) / 1000; if (!m.v && !m.u && !m.w && m.h == null && m.j == null && m.f == null) return { x: m.x, z: m.z, q: m.q, v: 0, w: 0, h: null }; if (t < (n - 1) * P){ s = { x: m.x, z: m.z, q: m.q, v: m.v, h: m.h }; n = 0; was = s; } t = Math.min(t, 12); while (n * P < t) on1(); var k = clamp(1 - (n * P - t) / P, 0, 1); return { x: was.x + (s.x - was.x) * k, z: was.z + (s.z - was.z) * k, q: was.q + (s.q - was.q) * k, v: was.v + (s.v - was.v) * k, w: n * P * 1000 > COAST ? 0 : m.w, h: m.h == null ? null : was.h + (s.h - was.h) * k, tr: m.tr && m.tt + t < LONG[m.tr] + AFTER[m.tr] ? m.tr : null, tt: m.tt + t, hop: m.f != null ? t < TRICKS.long + TRICKS.more ? TRICKS.high - (TRICKS.high - m.f) * Math.exp(-6 * t) : 0 : m.j == null ? 0 : m.c ? Math.max(0, arc(m.j + t) + m.c) : up(m.j + t), fo: m.f != null && t < TRICKS.long + TRICKS.more, sp: m.sp && Math.abs(m.sp) + t < TRICKS.spin ? m.sp + Math.sign(m.sp) * t : 0, dr: n * P * 1000 > COAST ? 0 : m.d || 0, pw: t < 3.5 && !!m.b }; } };
}
/* how high a hop is so long after it began: the same on every page */
function up(t){ return Math.max(0, PLAY.hop * t - PLAY.fall / 2 * t * t); }
function off(e, now, s){ var a = e.at(now); return { far: Math.hypot(a.x - s.x, a.z - s.z), turn: Math.abs(turnTo(a.q, s.q)), h: a.h == null || !s.air ? 0 : Math.abs(a.h - s.alt) }; }
/* is a new line due? Seldom: only when the others would see it somewhere else, or it has gone on long without a word. close: another ride is
   near enough to meet, so they want to know better */
function due(e, now, s, last, close){ if (!e) return true; var gone = now - last, m = e.m, rests = still(s); if ((m.with || null) !== (s.with || null)) return true; if (s.news){ s.news = false; return true; } if (rests && (m.v || m.u || m.w || m.h != null && s.kind !== "feet" && !s.hold)) return gone > 120; if (rests){ var o_ = off(e, now, s); return (o_.far > .12 || o_.h > .3 || s.hold && o_.turn > .2) && gone > 200; } if ((m.h != null) !== s.air) return true; if (gone < (close ? 260 : 480)) return false; var o = off(e, now, s), v = Math.abs(s.v), k = close ? .45 : 1; return o.far > (.40 + v * .085) * k || o.turn > (s.air ? .30 : .34) * k + (v < 1.5 ? .15 : 0) || o.h > 1.4 || now - m.t > COAST - 500; }
root.TPRide = { PLAY: PLAY, TRICKS: TRICKS, up: up, trick: trick, LONG: LONG, KINDS: KINDS, LOW: LOW, AIR: AIR, WING: WING, FEET: FEET, FLIES: FLIES, HIGH: FLIES_, floorAt: floorAt, GROUND: GROUND, LETTER: LETTER, start: start, step: step, shown: shown, still: still, open: open, told: told, climbed: climbed, deep: deep, can: can, write: write, read: read, seen: seen, off: off, due: due, boing: boing, onward: onward, hits: hits, keep: keep, space: space, shape: shape, sit: sit, sits: sits, gap: gapOf, turnTo: turnTo, COAST: COAST };
})(typeof window !== "undefined" ? window : globalThis);
