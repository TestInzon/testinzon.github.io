/* together-moves.js — v2.692.0 · what people do together in a place (together3d.js): wave, dance, high five, stand for a photo
   Each is worked out from the server's moment `at` alone, so everybody's page shows the same beat. A move:
     { end: ms, still: gone as soon as they walk, face(p) which way they turn, look(p) what they look at, wear(p, w) on top of the pose, off(p, w), high: how much higher the name stands,
       dy: how high above the ground they are, free: the legs are the pose's own } */
import * as THREE from './vendor/three-0.160.0.module.min.js';
export const BACK = .5, BEAT = 60000 / 104;      // the house's own tune
const UP = new THREE.Vector3(0, 1, 0), AHEAD = new THREE.Vector3(0, 0, 1), V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/* where an arm begins and how far its hand comes, standing; span: how far from the middle of somebody their hand meets another */
export const arm = p => { if (p.arm) return p.arm; const b = p.w.bones, a = b.armL, r = new THREE.Vector3(); let n = a; while (n && n !== p.w.root) { r.add(n.userData.rest || n.position); n = n.parent; } const s = p.w.root.scale.x; return p.arm = { x: Math.abs(r.x) * s, y: r.y * s, long: (b.foreL.userData.rest.length() + b.handL.userData.rest.length() + p.w.palm('L').at) * s }; };
export const span = p => { const a = arm(p); return a.x * .955 + a.long * (p.w.id === 'koki' ? .72 : .98) + .05; };      // Sunny's wing hangs a little: it reaches less far than it is long
/* half as wide as each is while it sits, ears and all (measured on the models): two side by side never touch */
const HALF = { finn: .51, wommy: .62, lumi: .62, koki: .62, sunny: .62, koda: .83, paddy: .57, kiki: .63, roo: .48, wally: .58, maggie: .56 };
export const aside = (p, q) => (HALF[p.w.id] || .6) + (HALF[q.w.id] || .6) + .05;
/* A bench is for two (the owner, 30 Dec 2026: "a double bench for someone to join"). Where on it there is room for `me`: by the end I come from, so that somebody else can come, or beside whoever sits there or is
   about to, as near as their arms allow. all: everybody else near it, but for helpers, who give their place away (helper3d.js). -> { at, a: how far from its middle, by: who sits there } or null: two sit there.
   b: bench() in world-ground.js, or a log by a fire (open: without a back; rest-core.js) */
export function room(b, me, all) {
  const c = Math.cos(b.q), n = Math.sin(b.q), on = (x, z) => [(x - b.at[0]) * c - (z - b.at[1]) * n, (x - b.at[0]) * n + (z - b.at[1]) * c], L = [], put = (a, by) => ({ at: [b.at[0] + c * a + n * BACK, b.at[1] - n * a + c * BACK], a, by });
  for (const p of all) { const w = p.way, e = w && w.k === 'p' ? w.pts[w.pts.length - 1] : [p.x, p.z], [a, f] = on(e[0], e[1]); if (Math.abs(a) < b.half + .5 && f > -.4 && f < .95) L.push([a, p]); }
  const mine = on(me.x, me.z)[0]; if (L.length > 1) return null; if (!L.length) return put(mine < 0 ? -FIRST : FIRST, null);
  const [a, p] = L[0], k = Math.abs(a) < .25 ? (mine < a ? -1 : 1) : -Math.sign(a), to = a + k * aside(me, p); return Math.abs(to) > b.half + .12 ? null : put(to, p);
}
const FIRST = .80;
const HOPS = { roo: 1.2, wally: 1.05, kiki: .95, maggie: .95, koki: .9, sunny: .9, finn: .85 }, 
  /* sitting on the ground, a long tail is laid behind on it (radians up from where it hangs on a bench), or it would go into it */
  LAY = { maggie: .56, paddy: .36, roo: .16, wally: .12, kiki: .07 },
  /* sitting: how high the seat of each stands, and the lowest of their feet, both measured on the models with nothing under them */
  SEATS = { koda: [.00, -.07], finn: [.03, .02], wommy: [-.09, -.15], lumi: [-.02, -.08], koki: [.03, -.075], sunny: [.03, -.075], paddy: [-.04, -.10], kiki: [-.03, -.11], maggie: [.01, -.105], roo: [.02, -.035], wally: [.04, -.035] };
/* drinking: how far each leans from the feet, bends in the chest and lowers the head until the mouth is at the water, how far it tips back to swallow (radians), how far they stand back from the spot so that no chest is in the
   stone, and how high they flutter for it: Sunny is too short for the rim (metres). Measured on the models, all ten (tests/fount.mjs) */
export const DRINK = { any: [.45, .20, .30, .38, 0, 0], wommy: [.44, .22, .29, .38, .03, 0], finn: [.41, .33, .41, .38, .16, 0], kiki: [.05, .42, .40, .38, 0, 0], lumi: [.60, .11, .11, .38, .09, 0], roo: [.56, .09, .25, .38, .11, 0], koki: [.68, .28, .37, .45, 0, .36], wally: [.38, .12, .35, .38, -.09, 0], koda: [.26, .42, .25, .38, -.05, 0], maggie: [.50, .20, .13, .38, .32, 0], paddy: [.20, .35, .48, .38, .08, 0] };
/* who sits a little further forward on a bench: a tail or a shell that would stick in its back */
const FORE = { kiki: .14, lumi: .15, maggie: .05, paddy: .07 },
  /* and whose tail hangs a little lower there, so that it comes out between the seat and the back's lowest board, never through that (radians; seen on a photo from behind, 30 Dec 2026) */
  HANG = { paddy: -.30 },
  /* on a log or a stone without a back ("44o", rest-core.js) nobody needs to keep clear of one: they sit on its middle, but for whose claws would go into its front edge, and Sunny a little higher, on the tail feathers: [forward, up] (tests/clip-rest.mjs measures all ten) */
  OPEN = { finn: [-.06, 0], kiki: [.08, 0], koki: [0, .05] };
export const MOVES = {
  wave(p, at, o) { p.w.pose('wave'); p.w.express('happy'); const to = o.to && o.of(o.to); return { end: at + 2200, face: to ? () => { const a = Math.atan2(to.x - p.x, to.z - p.z); return o.round ? a : clamp(a, -.42, .42); } : null, look: () => to ? V(to.x, to.y + to.tall, to.z) : o.eye }; },
  /* side by side, the two hands between them meet: heads are large and arms short, so face to face no hand would get past the noses. Out and
     down first, then up and together at the moment `at`. Every page moves both, at whatever distance they stand (G.beside brings them to it) */
  five(p, at, o) {
    const w = p.w, g = new THREE.Object3D(), from = V(0, 0, 0), mid = V(0, 0, 0), meet = V(0, 0, 0), q0 = o.of(o.to), k = q0 && q0.x < p.x ? -1 : 1, s = k > 0 ? 'L' : 'R', sh = q => q.y + arm(q).y; let on = 0; const GLAD = ['cheer', 'clap', 'cheer', 'hsMuscles'], n = Math.floor(at / 1000) % (w.info.kind === 'wings' ? 3 : 4) /* no spread wing beside a face */; g.userData = { r: .006, curl: 0 };
    w.pose('stand'); w.express('happy');
    return { end: at + 1900, still: true, face: () => k * .3, look: () => { const q = o.of(o.to); return q ? V(q.x, q.y + q.tall, q.z + 1.1) : null; },
      wear() { const q = o.of(o.to), t = o.clock() - at; if (!q || t < -620 || on === 3) return;
        if (!on) { on = 1; const b = w.bones['hand' + s]; b.updateWorldMatrix(true, false); w.root.updateWorldMatrix(true, false); w.root.worldToLocal(from.setFromMatrixPosition(b.matrixWorld)); /* from the body's own side: they still turn to each other meanwhile, and a hand that set out from a spot on the map went through the back and past the shoulder */ w.root.add(g); w.hold({ [s]: g }); }
        const u = clamp(1 + t / 620, 0, 1), y = Math.min(sh(p), sh(q)) * .7 + Math.max(sh(p), sh(q)) * .3 + .16, e = u < .55 ? 0 : Math.pow((u - .55) / .45, 1.7), dip = Math.sin(Math.min(1, u / .75) * Math.PI) * .16, a = t > 150 ? Math.min(1, (t - 150) / 300) : 0, hit = t > 0 ? Math.exp(-t / 60) * Math.sin(t / 14) * .012 : 0;
        meet.set((p.x + q.x) / 2 - k * (a * .16 + hit), y - a * a * .3, (p.z + q.z) / 2 + .10); w.root.updateWorldMatrix(true, false); g.position.lerpVectors(from, w.root.worldToLocal(mid.copy(meet)), e); { const near = Math.max(.2, Math.abs(q.x - p.x) / 2 - .10) /* not into the one beside me on the way */, c = clamp(u / .5, 0, 1) * (1 - e); if (Math.abs(g.position.x) > near) g.position.x += (Math.sign(g.position.x) * near - g.position.x) * c * c * (3 - 2 * c); if (g.position.z < .2) g.position.z += (.2 - g.position.z) * c * c * (3 - 2 * c); /* a wing hangs behind: round the front, not through the shoulder */ } g.position.y += dip * .2; g.position.z += dip * .6; /* a small swing ahead first. It went down, farther than an arm is long: the elbow gave way again and again */ g.quaternion.setFromUnitVectors(UP, mid.set(-k, .25 * (1 - e), -.05).applyAxisAngle(UP, -w.root.rotation.y * e /* the other's hand lies there, not in front of oneself */).normalize());
        if (t > 0 && on === 1) { on = 2; w.express('laughing'); if (k > 0 && o.spark && t < 400) o.spark(meet); } if (t > 450 && on === 2) { on = 3; w.hold(null); g.removeFromParent(); w.pose(GLAD[n], { speed: 11 }); w.express('cheering'); } },
      /* glad about it: a small hop, both together, and not the same end every time */ get high() { const u = (o.clock() - at - 470) / 420; return !o.calm && u > 0 && u < 1 ? .5 * u * (1 - u) : 0; }, get dy() { return this.high; },
      off() { w.hold(null); g.removeFromParent(); } };
  },
  /* everybody who dances does the same step on the same beat, by the server's clock, whoever began: sixteen beats and over again */
  dance(p, at, o) {
    const w = p.w, D = o.calm ? [['clap', 16]] : [['hsDisco', 2], ['hsCrawlL', 1], ['hsCrawlR', 1], ['hsDisco', 2], ['hsWide', 2], ['clap', 2], ['hsCrawlR', 1], ['hsCrawlL', 1], ['hsMuscles', 2], ['cheer', 2]], turns = o.calm ? [] : [6, 14]; let on = '', q0 = null; w.express('happy');
    return { end: at + 180000, still: true, face: o.round ? null : () => 0, look: () => o.eye, high: .12,
      wear() { const t = o.clock() / BEAT, b = ((t % 16) + 16) % 16, u = b % 1; let k = 0, n = 0; while (k < D.length - 1 && b >= n + D[k][1]) n += D[k++][1]; const key = k + D[k][0]; if (key !== on) { on = key; w.pose(D[k][0], { speed: 13 }); w.express(k % 3 === 1 ? 'laughing' : 'happy'); }
        const r = w.root, B = w.bones.root, hop = o.calm ? 0 : Math.abs(Math.sin(u * Math.PI)); B.position.y += hop * .055; B.rotation.z += Math.sin(t * Math.PI) * .07 * (o.calm ? .3 : 1); for (const s of turns) if (b >= s && b < s + 1) { const e = 1 - Math.pow(1 - u, 3); B.rotation.y += e * Math.PI * 2; } } };
  },
  /* the photo: a pose each, another one next time, and still while it is taken */
  pose(p, at, o) { const L = ['hsHero', 'hsStar', 'wave', 'hsDisco', 'cheer', 'hsMuscles', 'hsWide', 'hsModel'], narrow = o.n > 1 && o.k > 0 && o.k < o.n - 1, N = narrow ? ['wave', 'cheer', 'hsMuscles', 'clap'] : L.filter(q => !(o.n > 1 && /Wide|Star/.test(q))), k = N[(Math.floor(at / 1000) + o.k * 3) % N.length]; p.w.pose(k, { speed: 10 }); p.w.express(o.k % 2 ? 'laughing' : 'happy'); return { end: at + 1300, shut: o.k % 2 === 1, look: () => V(o.eye.x, o.eye.y, o.eye.z), face: () => (o.n > 1 ? .5 - o.k / (o.n - 1) : 0) * .5 + (o.front || 0) }; },
  talk(p, at) { p.w.pose('talk'); p.w.express('happy'); p.w.talk(true); return { end: at + 2400, off: q => q.w.talk(false) }; },
  cheer(p, at) { p.w.pose('cheer'); p.w.express('cheering'); return { end: at + 2200 }; },
  /* a hop on the spot or in full walk, each as high as its legs: Roo highest of all. The ground's shadow stays below. A line that comes late is still a whole hop */
  /* both hands up to the rope, and down with it (chapel-bell.js). o.rope: [x, z] */
  pull(p, at, o) { p.w.pose('cheer'); p.w.express('happy'); return { end: at + 1250, still: true, face: o.rope ? () => Math.atan2(o.rope[0] - p.x, o.rope[1] - p.z) : null }; },
  /* a drink at the well on the Mountain's top (fount-core.js, fount3d.js): down to the water with both paws on the rim, three sips, up again, the head back, and glad. Whoever has a beak dips it in and tips the head
     back to swallow, twice, as birds do; Finn bows with his flippers wide. o.d: how far the middle of the bowl is, in real metres; o.sip(p): the lips touch the water. Whoever walks on is free at once */
  drink(p, at, o) {
    const w = p.w, K = w.info.kind, beak = K === 'wings', fin = K === 'fins', D = DRINK[w.id] || DRINK.any, [, , , back, away, fly] = D, k_ = p.w.root.scale.x || 1, d = (o.d || 1.72) + away, g = { L: new THREE.Object3D(), R: new THREE.Object3D() }, calm = !!o.calm;
    const T = beak ? [[0, 420, 820, 1180], [1560, 1900, 2260, 2620]] : [[0, 520, 2050, 2500]], END = beak ? 4300 : 4200, glad = END - 1150, ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, stays = () => { const t = o.clock() - at; return ease(t / 380) * (1 - ease((t - glad) / 380)); }, turn_ = new THREE.Quaternion(); let on = 0, sips = 0, now_ = '';
    const face = n => { if (now_ !== n) { now_ = n; w.express(n); } }, rim = 1.01; if (!beak && !fin) for (const s in g) { const a = (s === 'L' ? 1 : -1) * .30, r = Math.hypot(a, 0); g[s].position.set(a / k_, (o.rim || .75) / k_, (d - Math.sqrt(rim * rim - r * r)) / k_); g[s].rotation.y = a * 1.05; g[s].userData = { r: .012, curl: .35 }; w.root.add(g[s]); }
    w.pose(fly ? 'soar' : beak ? 'drinkBeak' : fin ? 'drinkFin' : 'stand', { speed: 9 }); face('smile');
    return { end: at + END, still: true, close: true, face: o.to_ ? () => Math.atan2(o.to_[0] - p.x, o.to_[1] - p.z) : null, look: null, get back() { return D[4] * stays(); }, get dy() { return fly ? fly * stays() + (calm ? 0 : .02 * Math.sin((o.clock() - at) / 90)) * stays() : 0; },
      wear() { const t = o.clock() - at; let bow = 0, up = 0, lap = 0; for (const [a, b, c, e] of T) { bow = Math.max(bow, ease((t - a) / (b - a)) * (1 - ease((t - c) / (e - c)))); up = Math.max(up, ease((t - c - 60) / 420) * (1 - ease((t - e - (beak ? 200 : 420)) / 300))); if (t > b - 60 && t < c) lap = beak ? 1 : .5 - .5 * Math.cos((t - b) / (c - b) * 3 * Math.PI * 2); const n = Math.floor((t - b + 60) / ((c - b) / (beak ? 1 : 3))) ; if (t > b - 60 && t < c && on * 10 + n + 1 > sips) { sips = on * 10 + n + 1; if (o.sip) o.sip(p); } if (t > e) on = Math.max(on, T.findIndex(q => q[0] === a) + 1); }
        if (!beak && !fin) { const hold = t < T[0][3] - 260 && t > 90; if (hold && !w.grips) w.hold(g); else if (!hold && w.grips) w.hold(null); }
        const q = w.bodyTo, j = t > glad ? Math.sin(clamp((t - glad) / 420, 0, 1) * Math.PI) : 0; q.lean = D[0] * bow - back * up * .35; q.chest = D[1] * bow - back * up * .3; w.faceTo.hx = t > glad ? -.05 : D[2] * bow + lap * .07 * bow - back * up; if (fly && t < glad + 200) for (const [s, k] of [['L', 1], ['R', -1]]) w.bones['arm' + s].quaternion.premultiply(turn_.setFromAxisAngle(AHEAD, k * (-.25 + .55 * Math.sin(t / (calm ? 90 : 34))) * stays())); if (!calm && j) w.bones.root.position.y += j * .07;
        if (t > glad) { if (on !== 9) { on = 9; w.pose('cheer', { speed: 11 }); face('cheering'); } } else if (bow > .5) { face(beak ? 'smile' : 'drinking'); w.faceTo.jaw = beak ? .25 + .3 * lap : .25 * lap; } else if (up > .3) { face('swallow'); w.faceTo.jaw = 0; } },
      off() { w.hold(null); for (const s in g) g[s].removeFromParent(); } };
  },
  hop(p, at, o) {
    const w = p.w, H = o.calm ? .2 : HOPS[w.id] || .62, T = 2000 * Math.sqrt(2 * H / 13), t0 = Math.max(at, o.clock()), u = () => (o.clock() - t0) / T; let down = false; w.pose('jump', { speed: 16 }); w.express('happy');
    return { end: t0 + T + 150, get free() { return !down; }, get high() { const k = u(); return k > 0 && k < 1 ? 4 * H * k * (1 - k) : 0; }, get dy() { const k = u(); return k < 1 ? this.high : -Math.max(0, 1 - (k - 1) * T / 150) * .07; },
      wear() { if (u() >= 1 && !down) { down = true; w.pose('stand', { speed: 14 }); if (o.land) o.land(p); } } };
  },
  /* sitting down, on the ground or on a bench: o.to is how high the seat is, in centimetres, with an o behind it where it has no back; whoever comes later finds them seated.
     Onto a bench one goes backwards: they stand in front of it (BACK metres before the seat) and settle onto it, so nobody walks through the wood */
  sit(p, at, o) { const w = p.w, h = parseInt(o.to, 10) || 0, open = /o$/.test(o.to || '') && (OPEN[w.id] || [0, 0]), y = h / 100 - (SEATS[w.id] || [0, -.1])[h > 12 ? 0 : 1] + (open ? open[1] : 0), t0 = o.clock(), late = t0 - at > 1500, lay = (h > 12 ? open ? {} : HANG : LAY)[w.id] || 0, down = () => { const u = late || o.calm ? 1 : clamp((o.clock() - t0) / (h > 12 ? 420 : 260), 0, 1); return u * u * (3 - 2 * u); }; w.pose('sit', { speed: 9 }); w.express('happy');
    return { end: at + 36e5, still: true, free: true, get dy() { return y * Math.min(1, down() * 2.6); }, get back() { return h > 12 ? (BACK - (open ? open[0] : FORE[w.id] || 0)) * down() : 0; }, wear() { if (lay) w.aside = lay * (h > 12 ? clamp(down() * 2.4 - 1.2, 0, 1) /* once it is over the seat */ : down()); }, off() { if (lay) w.aside = null; } }; }
};
