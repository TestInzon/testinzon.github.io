/* boat3d.js — v2.720.0 · how the rental boats look, and the people in them (what they do: boat-core.js, drawn in tools/blender/boats)
   ─────────────────────────────────────────────────────────────────
     const B = boats({ S, company, put, show, level, lite, calm, clock, rings, drops, wind })      put, show, level: as in fish3d.js; rings, drops: fishes()' own, so there is one of each
       B.lay(id, kind, x, z, q)   a boat lies there       B.move(id, { x, z, q, v, w }, dt)   where it is just now       B.gone(id)       B.of(id)
       B.sit(person, id, seat)    somebody comes aboard, with a small hop: from now on they are where the boat is       B.off(person, [x, z, y])   and back on land
       B.draw(dt)                 once a picture, before the company's own step
   People aboard keep their own place in the world (x, z, y, q), so everything they do elsewhere works here too: waving, fishing, looking at each other. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { fetched, mod } from './fish3d.js?v=2.807.0';
const T = window.TPBoat, FILES = new URL('./boats/', import.meta.url).href, TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), near = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-dt * k)), turnTo = (a, b) => { const d = b - a; return d - Math.round(d / TAU) * TAU; }, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const q_ = new THREE.Quaternion(), u_ = new THREE.Quaternion(), UP = V(0, 1, 0), e_ = new THREE.Euler(), a_ = V(), b_ = V(), c_ = V(), M4 = new THREE.Matrix4();
let paint = null; const look = lite => paint || (paint = mod(lite));
async function piece(name, lite, shade) { const { g } = await fetched(name + (lite ? '-lite' : ''), FILES), m = new THREE.Mesh(g, look(lite)); m.castShadow = m.receiveShadow = !!shade; return m; }
/* what turns: the sail round its mast, the tiller at the stern, the wheel */
const TURNS = { sail: { cloth: ['sail-cloth', 0, 0, 1.02], helm: ['sail-tiller', 0, 0, -2.60] }, six: { helm: ['six-wheel', 0, 1.06, -2.44] } };
class Boat {
  constructor(id, kind, o) { this.id = id; this.kind = kind; this.o = o; this.K = T.KINDS[kind]; this.root = new THREE.Group(); this.tilt = new THREE.Group(); this.root.add(this.tilt); this.root.name = 'boat-' + kind; this.x = this.z = this.q = this.v = this.w = 0; this.roll = this.pitch = this.up = 0; this.turn = 0; this.belly = 1; this.boom = .4; this.t = (parseInt(id.replace(/\D/g, ""), 10) || 0) * 1.7; this.who = new Map(); this.mark = 0; this.far = 0; o.S.add(this.root); this.root.userData.moves = 1; if (o.shadow) o.shadow(this.root, { foot: [this.K.wide * 1.9, this.K.long * 1.9], high: 1.1, ground: o.level }); this.ready = this.build(); }
  async build() { const { lite } = this.o, P = TURNS[this.kind], add = async ([n, x, y, z]) => { const g = new THREE.Group(); g.add(await piece(n, lite, !lite)); g.position.set(x, y, z); this.tilt.add(g); return g; }; this.tilt.add(await piece(this.kind, lite, !lite)); this.helm = await add(P.helm); if (P.cloth) { this.cloth = await add(P.cloth); const m = this.cloth.children[0]; m.material = mod(lite); m.material.transparent = true; } if (this.kind === 'six') this.helm.rotation.x = .18; this.grips(); this.whole = true; return this; }
  /* where the hands of whoever steers are: the bar of the tiller, or the wheel at twenty to two */
  grips() { const bar = (x, y, z, along, back, r) => { const g = new THREE.Object3D(); a_.copy(along).normalize(); b_.copy(back); b_.addScaledVector(a_, -b_.dot(a_)).normalize(); c_.crossVectors(a_, b_); g.quaternion.setFromRotationMatrix(M4.makeBasis(a_, b_, c_)); g.position.set(x, y, z); g.userData = { r, curl: .9 }; this.helm.add(g); return g; }; this.holds = this.kind === 'sail' ? { L: bar(0, .835, .70, V(0, 0, 1), V(.2, 1, 0), .032) } : { L: bar(.235, .13, -.0, V(-.5, .87, 0), V(.5, .3, -.8), .030), R: bar(-.235, .13, -.0, V(.5, .87, 0), V(-.5, .3, -.8), .030) }; }
  move(m, dt) { this.x = m.x; this.z = m.z; this.q = m.q; this.v = m.v || 0; this.w = m.w || 0; this.known = true; }
  /* the water under it: a slow rise and fall, a lean out of the bend, the bow up as it gets going, and foam behind */
  draw(dt) {
    const { o } = this, calm = o.calm ? .35 : 1, y = o.level(this.x, this.z), t = this.t += dt, v = Math.abs(this.v), go = clamp(v / 5, 0, 1); this.acc = near(this.acc || 0, (this.v - (this.was ?? this.v)) / Math.max(dt, .008), 4, dt); this.was = this.v;
    this.up = Math.sin(t * 1.1) * .035 * calm + Math.sin(t * 1.9 + 1) * .012 * calm; const heel = this.kind === 'sail' ? this.belly * -.05 * go : 0; this.roll = near(this.roll, clamp(this.v * this.w * .035, -.07, .07) + heel, 2.5, dt); this.pitch = near(this.pitch, clamp(this.acc * -.02, -.03, .03) - go * .018, 3, dt);
    this.rx = this.pitch * calm + Math.sin(t * .9) * .008 * calm; this.rz = this.roll * calm + Math.sin(t * 1.3 + 2) * .012 * calm; o.put(this.root, this.x, y - this.K.draft + this.up, this.z, this.q); this.tilt.rotation.set(this.rx, 0, this.rz);
    this.turn = near(this.turn, clamp(this.w * 1.2, -.55, .55), 6, dt); if (this.helm) { if (this.kind === 'sail') this.helm.rotation.y = this.turn; else this.helm.rotation.z = -this.turn * 1.5; }
    if (this.cloth) { const wind = turnTo(this.q, o.wind ? o.wind() : .8), side = Math.sin(wind) >= 0 ? 1 : -1; this.belly = near(this.belly, side, 2.2, dt); this.boom = near(this.boom, side * (.16 + .62 * Math.abs(Math.cos(wind / 2 + (Math.cos(wind) > 0 ? 0 : .2)))) * (.55 + .45 * go), 1.8, dt); this.cloth.rotation.y = -this.boom + Math.sin(t * 2.3) * .015 * calm; this.cloth.children[0].scale.x = (Math.abs(this.belly) < .15 ? .15 * side : this.belly) * (.62 + .38 * go + Math.sin(t * 5.1) * .03 * calm); }
    /* a sail between the eye and whoever one looks at grows thin, so that nobody is lost behind it */
    if (this.cloth && o.eye) { const E = o.eye(), A = o.aim(), n = Math.sin(this.q), c = Math.cos(this.q), m = this.cloth.children[0].material; let hid = false; for (let i = 1; i < 14 && !hid; i++) { const k = i / 14, dx = E[0] + (A[0] - E[0]) * k - this.x, dz = E[2] + (A[2] - E[2]) * k - this.z, h = E[1] + (A[1] - E[1]) * k - y, l = dx * c - dz * n, f = dx * n + dz * c; hid = h > .9 && h < 6 && Math.abs(f) < 3 && Math.abs(l) < 1.7; } m.opacity = near(m.opacity, hid ? .16 : 1, 7, dt); }
    if (o.rings && v > .35) { this.far += v * dt; const n = Math.sin(this.q), c = Math.cos(this.q), L = this.K.long, W = this.K.wide, s = Math.sign(this.v); if (this.far > .62) { this.far = 0; this.mark++; const k = this.mark % 2 ? 1 : -1; o.rings.ring(this.x - n * L * .95 * s + c * W * .5 * k, y, this.z - c * L * .95 * s - n * W * .5 * k, .9 + go * .9, 1.9, .30 + go * .35); if (go > .25) o.rings.ring(this.x + n * L * .62 * s + c * W * .8 * k, y, this.z + c * L * .62 * s - n * W * .8 * k, .7 + go * .5, 1.2, .25 + go * .30); if (o.drops && !o.calm && go > .55) for (const h of [1, -1]) o.drops.puff(this.x + n * L * .86 * s + c * W * .42 * h, y + .12, this.z + c * L * .86 * s - n * W * .42 * h, c * h * .8 + n * v * .35, .8 + go * .6, -n * h * .8 + c * v * .35, .06 + .05 * go, .55, .85, '#f4fbff'); } }
  }
  /* how high the deck is just now at a place in the boat, with the boat's own rocking */
  high(x, y, z) { return this.o.level(this.x, this.z) - this.K.draft + this.up + y - z * Math.sin(this.rx || 0) + x * Math.sin(this.rz || 0); }
  end() { this.root.removeFromParent(); }
}
/* how far below their own zero each one's trousers are when they sit (metres, measured at 1.02), so that nobody floats over a cushion or sinks into it */
const UNDER = { koda: .07, roo: .025, wommy: .148, lumi: .079, koki: .073, paddy: .103, kiki: .113, maggie: .012, wally: .032, finn: -.022 }, SOFT = .02;
export function boats(o) {
  const L = new Map(), Co = o.company, on = new Map();
  const seat = (b, i, stand) => { const a = T.at(b, i, stand), s = (stand ? b.K.stand : b.K.seats)[i]; return { x: a.x, z: a.z, q: a.q, y: b.high(s[0], a.y, s[1]) }; };
  /* somebody in a boat: sitting, or on their feet while they fish or wave; the hop on and off is one arc */
  function aboard(p, dt, t) {
    const a = on.get(p.id); if (!a) return; const b = a.b, act = p.act, up = !!(act && (act.rod || !act.sits)); a.up = near(a.up, up ? 1 : 0, 7, dt); a.t = Math.min(1, a.t + dt / .55);
    const s = seat(b, a.seat, false), f = seat(b, a.seat, true), k = a.up, low = SOFT - (UNDER[p.w.id] ?? .07), h = a.t < 1 ? 1 - a.t : 0, u = a.t * a.t * (3 - 2 * a.t), X = s.x + (f.x - s.x) * k, Z = s.z + (f.z - s.z) * k, Y = (s.y - low) * (1 - k) + f.y * k + Math.sin(k * Math.PI) * .30; p.x = a.from ? a.from.x + (X - a.from.x) * u : X; p.z = a.from ? a.from.z + (Z - a.from.z) * u : Z; p.y = (a.from ? a.from.y + (Y - a.from.y) * u : Y) + Math.sin(a.t * Math.PI) * .55; p.ax = p.az = 0; p.vx = p.vz = 0; p.going = false;
    const want = act && act.face ? act.face(p) : s.q; if (want != null) p.q += turnTo(p.q, want) * (1 - Math.exp(-dt * (a.t < 1 ? 9 : 11))); const pose = up ? null : a.seat === 0 ? 'drive' : 'sit'; if (!act && a.pose !== pose) { a.pose = pose; p.w.pose(pose); p.w.hold(a.seat === 0 && b.holds ? b.holds : null); } if (act) a.pose = 'act';
    p.in = 1; if (act && t > act.end) p.stop(); p.set(); p.spot.visible = false; p.eyes(); p.w.update(dt, t / 1000);
  }
  return {
    all: L, on, of: id => L.get(id), seat,
    lay(id, kind, x, z, q) { let b = L.get(id); if (!b) L.set(id, b = new Boat(id, kind, o)); b.move({ x, z, q, v: 0, w: 0 }); return b; },
    move(id, m, dt) { const b = L.get(id); if (b) b.move(m, dt); }, gone(id) { const b = L.get(id); if (b) { b.end(); L.delete(id); } },
    sit(p, id, i, still) { const b = L.get(id); if (!b) return; const was = on.get(p.id); if (was && was.b === b && was.seat === i) return; p.stop(); p.body.off(); p.w.hold(null); on.set(p.id, { b, seat: i, t: still ? 1 : 0, up: 0, from: still ? null : { x: p.x, z: p.z, y: p.y }, pose: '' }); p.aboard = [b.K.stand[i][3] || .34, b.K.low || 1.95]; p.riding = id; if (was) return; p.step_ = p.step; p.step = (dt, t) => aboard(p, dt, t); p.w.step0 = p.w.step; p.w.step = () => { if (p.act && p.act.wear) p.act.wear(p, p.w); }; },
    /* somebody fishes over the far side because the seats there are taken: the rod goes up over the others' heads */
    across(p, k) { const a = on.get(p.id); if (a) p.aboard = [k ? .88 : a.b.K.stand[a.seat][3] || .34, a.b.K.low || 1.95]; },
    off(p, to) { const a = on.get(p.id); if (!a) return; on.delete(p.id); p.aboard = p.riding = 0; p.stop(); p.w.hold(null); p.w.pose('stand'); delete p.step; p.w.step = p.w.step0; p.spot.visible = true; if (to) { p.x = to[0]; p.z = to[1]; } },
    /* after the people have been placed: the boats, and whoever sits in one leans with it */
    draw(dt) { for (const b of L.values()) b.draw(dt); for (const [id, a] of on) { const p = Co.people.get(id); if (!p) { on.delete(id); continue; } const b = a.b, d = p.q - b.q, k = a.t * a.t; q_.setFromEuler(e_.set(b.rx * k, 0, b.rz * k)); u_.setFromAxisAngle(UP, d); q_.multiply(u_).premultiply(u_.invert()); o.put(p.w.root, p.x + p.ax, p.y, p.z + p.az, p.q, q_); } }, end() { for (const id of [...on.keys()]) { const p = Co.people.get(id); if (p) this.off(p); } for (const b of L.values()) b.end(); L.clear(); }
  };
}
