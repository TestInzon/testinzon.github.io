/* together3d.js — v2.692.0 · several people in one 3D place, each walking for themselves
   The owner, 28 Dec 2026: "a way for users to see each other and interact with each other like a visit a friend". Whose place it is doesn't matter here:
   a friend's garage (visit-live.js) or the village square use the same.
     const G = company({ S, C, floor, lite, calm, clock, said, stepped })
       S, C      the scene and its camera         floor   what survey() in walk3d.js measured (or anything with clear(x, z), y(x, z), shut, floor)
       clock()   the server's time in ms          said(m) I walk somewhere else now: send TPWay.write(m) (together-core.js)
     await G.add(id, { avatarId, look, me, at: [x, z, q] })    G.leave(id)    G.has(id)    G.people
     G.told(id, m)         somebody's line, read: they go there, on every page at the same moment
     G.to(x, z, q)         I walk there, round whatever stands in the way; false: no way        G.push(side, ahead, run)   my stick, as the camera sees it
     G.near(id, metres)    I walk up to somebody and face them                   G.place(id)    where somebody is
     G.beside(id)          I walk to where our hands can meet
     G.do(id, what, at, o) wave, dance, five, cheer …: at is the server's moment, so that all see it together (MOVES below)
     G.look = { yaw, pitch, far }       the camera: it stands before whoever is me and goes along; G.turn(dx, dy), G.zoom(k)
     G.shot(list, k)       the camera frames these people instead (the photo)
     G.tap(ray)            { id } somebody, { x, z } the floor, or null
     G.heads(w, h, free)   where the names stand, in pixels                     G.step(dt)     once a frame, then draw
     G.line(ids, [x, z], at), G.snap(ids)     everybody in a row for a photo at that moment, and the photo
     o.ways: near, passes and route of another place   o.soft: people never stop anybody (a crowd)   o.camera(C, me, dt, G) in place of the camera here
     o.also: others who stand there and belong into the picture, [{ x, z }] (the people of a photo, photo-in.js)
     o.speed: a wide place, everybody walks that much faster (1.6 at most)      o.fast: how fast a sprint is there, in metres a second, the same for all (sprint.js), and o.hurry(): do they sprint just now, for a way that was tapped
     o.gl: the renderer; then whoever comes is ready on the chip before the first picture they are in, and several who come at once come one after the other (v2.771.0)
     o.mover: running, jumping and climbing in a wide place (square-move.js); then my stick goes there, and a line it can read (k "m") too
     o.rest(p): true for whoever needn't move their limbs just now       add/dress(id, { detail: 'full' | 'light' })
     G.doing(id)           what they are at: "dance", …           G.tapAt(x, y)   the same as tap, from -1 to 1 across the picture
     G.end()
   A foot never slides: the steps are walk3d.js's. Nobody walks through anybody. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { loadCharacter, prefetch, AVATAR_TO_CHARACTER } from './characters3d.js';
import { stride, ways, pace, EYES } from './walk3d.js?v=2.828.0';
import './house-show3d.js?v=2.828.0';
import { MOVES, span } from './together-moves.js?v=2.828.0';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), turnTo = (a, b) => { const d = b - a; return d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI; };
export const SIZE = 1.02, ROOMY = 1.22;      // how large they are, and how much room each keeps round itself
const OPEN = 1.12;      // who stands is never turned further from the front than this, as on a stage: two friends face each other and still show their faces (o.round: a place seen from all sides, no front)
export const CROWN = { lumi: .92, wally: .74, roo: .38, sunny: .64, koki: .64 };      // from the eyes to where the name may stand: ears, a crest, a high forehead (.62 for everybody else)
const LATE = 160;      // others are shown this much later than they say, so that a line is mostly there before its first step (ms)
const SPOT = (() => { let t = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(40,34,40,.42)'); g.addColorStop(.5, 'rgba(40,34,40,.24)'); g.addColorStop(1, 'rgba(40,34,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return t = new THREE.CanvasTexture(c); }; })();

/* how high somebody reaches above their feet, with whatever stands on the head: a hat, a flower, a crown (measured once, in the first picture they stand in) */
const TOPS = new WeakMap(); export function topOf(w) {
  if (TOPS.has(w)) return TOPS.get(w); let top = ((EYES[w.id] || 1.4) + (CROWN[w.id] || .62)) * SIZE; const m = new THREE.Matrix4(), q = new THREE.Vector3(); w.root.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(w.root.matrixWorld).invert(), k = w.root.scale.x || 1;
  w.root.traverse(n => { if (!n.isMesh || n.isSkinnedMesh || !n.visible || !n.geometry.attributes.position) return; const P = n.geometry.attributes.position, step = Math.max(1, Math.floor(P.count / 400)); m.multiplyMatrices(inv, n.matrixWorld); for (let i = 0; i < P.count; i += step) { q.fromBufferAttribute(P, i).applyMatrix4(m); if (q.y * k > top) top = q.y * k; } });
  top = Math.min(top, 3); TOPS.set(w, top); return top;
}
export function company(o) {
  const W = window.TPWay, { S, C } = o, P = new Map(), W3 = o.ways || ways(o.floor), M = o.floor; let me = null, seen = 0, real = 0, wasT = 0, dead = false, shot = null, stick = null, sentAt = 0;
  const now = () => o.clock(), open = q => o.round || q == null ? q : clamp(turnTo(0, q), -OPEN, OPEN);
  /* a high five throws a handful of small stars, at the very moment and spot where the two hands meet (MOVES.five); o.put(object, x, y, z) lays them where the place is round */
  let STAR = null; const sparks = [], star = () => STAR || (STAR = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.translate(32, 32); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 7 : 30, a = i * Math.PI / 4; x.lineTo(Math.sin(a) * r, Math.cos(a) * r); } x.closePath(); x.fill(); return new THREE.CanvasTexture(c); })());
  const spark = p => { if (sparks.length > 3) return; const g = new THREE.Group(), n = o.lite ? 7 : 11, L = [], at = [p.x, p.y, p.z]; g.name = 'stars'; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: star(), color: ['#ffd23f', '#ffffff', '#ffb03a', '#8fd0ff'][i % 4], transparent: true, depthWrite: false, depthTest: false })), a = (i + .5) / n * Math.PI * 2 + (i % 2) * .2, v = 1.5 + (i % 3) * .55; s.raycast = () => {}; g.add(s); L.push({ s, a, vx: Math.sin(a) * v, vy: Math.cos(a) * v * .8 + .7, vz: (i % 3 - 1) * .5, k: .24 + (i % 3) * .07 }); } { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: star(), color: '#fff6d2', transparent: true, depthWrite: false, depthTest: false })); s.raycast = () => {}; g.add(s); L.push({ s, a: .3, vx: 0, vy: 0, vz: 0, k: .62, d: 2.6 }); } S.add(g); sparks.push({ g, L, at, t: 0 }); };
  const glitter = dt => { for (let i = sparks.length - 1; i >= 0; i--) { const e = sparks[i], T = .62; e.t += dt; for (const p of e.L) { const u = Math.min(1, e.t / T * (p.d || 1)); const f = Math.exp(-dt * 4.5); if (o.calm) p.s.position.set(p.vx * .16, p.vy * .16, 0); else { p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt; p.vx *= f; p.vz *= f; p.vy = p.vy * f - .9 * dt; } p.s.scale.setScalar(p.k * (u < .12 ? .5 + u / .24 : 1 - Math.pow((u - .12) / .88, 2) * .8)); p.s.material.opacity = u < .6 ? 1 : 1 - (u - .6) / .4; p.s.material.rotation = p.a + e.t * 4; } if (o.put) o.put(e.g, ...e.at); else e.g.position.set(...e.at); if (e.t >= T) { for (const p of e.L) p.s.material.dispose(); e.g.removeFromParent(); sparks.splice(i, 1); } } };

  class One {
    constructor(id, w, i) {
      this.id = id; this.w = w; this.info = i; const at = i.at || [0, 2, 0]; this.x = at[0]; this.z = at[1]; this.q = at[2] || 0; this.y = M.y(this.x, this.z); this.vx = this.vz = this.ax = this.az = 0; this.way = W.stands(this.x, this.z, this.q, now()); this.act = null; this.in = o.calm ? 1 : 0; this.tall = (EYES[w.id] || 1.4) * SIZE;
      w.root.scale.setScalar(SIZE); this.spot = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.05).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: SPOT(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); this.spot.renderOrder = 1;
      this.body = stride(w, o.calm, v => { if (o.foot) o.foot(this, v); if (o.stepped && Math.hypot(this.x - (me || this).x, this.z - (me || this).z) < 7) o.stepped(this.id === (me && me.id), v, this.z > 3.2); });
      w.step = this.afoot = () => { if (o.mover && w.bones.root) w.bones.root.position.x = w.bones.root.position.z = 0; if (!(this.act && this.act.free) && !(this.mv && o.mover && o.mover.wear(this, w, this.dt || 0))) this.body.wear(this.x + this.ax, this.z + this.az, this.q); if (this.act && this.act.wear) this.act.wear(this, w); }; S.add(w.root, this.spot); this.set();
    }
    set() { const r = this.w.root, L = this.left /* off a bench: forward and down again */, u = L ? clamp((now() - L.t) / 320, 0, 1) : 1, up = L ? L.y * (1 - u * u * u) : 0, b = (this.act && this.act.back || 0) /* onto a bench */ + (L ? L.b * (1 - u * u * (3 - 2 * u)) : 0); if (u >= 1) this.left = null; const x = this.x + this.ax - Math.sin(this.q) * b, z = this.z + this.az - Math.cos(this.q) * b; r.position.set(x, this.y + (this.act && this.act.dy || 0) + up, z); r.rotation.y = this.q; this.spot.position.set(x, this.y + .035, z); }
    /* o.soft: nobody ever stops anybody; two on one spot are only drawn a little apart, on each page for itself */
    apart(dt) { let a = 0, b = 0; for (const p of P.values()) if (p && p !== this) { let dx = this.x - p.x, dz = this.z - p.z; const d = Math.hypot(dx, dz), n = .8 - d; if (n <= 0) continue; if (d < .02) { dx = this.id < p.id ? 1 : -1; dz = 0; } const l = Math.hypot(dx, dz); a += dx / l * n * .5; b += dz / l * n * .5; } const l = Math.hypot(a, b), k = 1 - Math.exp(-dt * 6), m = l > .55 ? .55 / l : 1; this.ax += (a * m - this.ax) * k; this.az += (b * m - this.az) * k; }
    /* where they should be just now, from their own last line; mine is my own page's */
    aim(t) { return this.way.k === 'm' ? { x: this.x, z: this.z, q: this.q, vx: 0, vz: 0, going: false } : W.at(this.way, this === me ? t : t - LATE); }
    step(dt, t) {
      const mv = o.mover ? o.mover.step(this, dt, t, this === me ? stick : null, look.yaw, me) : null; if (mv && mv.rest && this === me) { stick = null; mx = mz = 0; } this.dt = dt; const a = mv || (this === me && stick && !o.mover ? pushed(dt, t) : this.aim(t)), far = Math.hypot(a.x - this.x, a.z - this.z), x0 = this.x, z0 = this.z, k = this === me || mv ? 1 : far > 2.6 ? 1 : 1 - Math.exp(-real * 13);
      this.x += (a.x - this.x) * k; this.z += (a.z - this.z) * k; const y = mv ? mv.y : M.y(this.x, this.z) + (this.lift || 0) /* on a crate, two3d.js */; this.y += (y - this.y) * (mv ? k : 1 - Math.exp(-dt * 12));
      const jump = far > 2.6 && this !== me, vx = jump ? 0 : mv ? mv.mv.vx : (this.x - x0) / Math.max(dt, .004), vz = jump ? 0 : mv ? mv.mv.vz : (this.z - z0) / Math.max(dt, .004), g = 1 - Math.exp(-dt * 16); this.vx += (vx - this.vx) * g; this.vz += (vz - this.vz) * g; const v = Math.hypot(this.vx, this.vz); this.going = v > .22;
      const to = this.act && this.act.face ? open(this.act.face(this)) : this.felt && this.felt.q != null && !this.act && !mv ? this.felt.q : null, q = to != null ? to : mv ? mv.q : this.going ? Math.atan2(this.vx, this.vz) : open(a.q); if (q != null) this.q += turnTo(this.q, q) * (1 - Math.exp(-real * (mv ? 22 : this.going ? 9 : 7)));
      if (o.soft) this.apart(dt); if (mv) o.mover.shape(this, mv.mv); if (!(mv && mv.air)) this.body.step(dt, this.x + this.ax, this.z + this.az, this.q, this.vx, this.vz, 0); this.in = Math.min(1, this.in + dt / .45); const s = SIZE * (this.in < 1 ? 1 - Math.pow(1 - this.in, 3) * .35 : 1); this.w.root.scale.setScalar(s); this.set();
      if (this.photo && t > this.photo.at - 1300 && !this.going) { const f = this.photo; this.photo = null; this.do('pose', f.at, { k: f.k, n: f.n }); } if (this.later && !this.going) this.do(...this.later); if (this.act && (t > this.act.end || this.going && this.act.still)) this.stop(); if (o.rest && this !== me && o.rest(this)) return; this.eyes(); this.w.update(dt, t / 1000);
    }
    /* whoever stands looks at who is near and moves, else at whoever looks in */
    eyes() { const w = this.w; let by = 9; for (const p of P.values()) if (p && p !== this) by = Math.min(by, Math.hypot(p.x - this.x, p.z - this.z)); w.narrow = clamp((2.1 - by) / .5, 0, 1);      // wings go up instead of out beside somebody
      if (this.felt && this.felt.look === null && !this.going) { w.lookAt(null); return; } if (this.act && this.act.look !== undefined) { w.lookAt(this.act.look && this.act.look(this), true); return; } let best = null, d = 3.6; for (const p of P.values()) if (p && p !== this) { const r = Math.hypot(p.x - this.x, p.z - this.z) - (p.going || p.act ? 1 : 0); if (r < d && Math.abs(turnTo(this.q, Math.atan2(p.x - this.x, p.z - this.z))) < 1.5) { d = r; best = p; } } w.lookAt(this.going || this.act && this.act.still && !best && (C.position.x - this.x) * Math.sin(this.q) + (C.position.z - this.z) * Math.cos(this.q) < 0 /* whoever sits with the picture behind them looks at the view, not back over the shoulder */ ? null : best ? V(best.x, best.y + best.tall, best.z) : C.position, !best); }
    do(what, at, x) { this.stop(); /* here somebody else arrives a moment later than on their own page: they sit down once they stand there too */ if (what === 'sit' && this !== me && !this.helper && this.going) { this.later = [what, at, x]; return null; } this.what = what; const f = MOVES[what]; if (f) this.act = f(this, at, { calm: !!o.calm, clock: now, spark, of: id => P.get(id), eye: C.position, round: !!o.round, front: o.round ? look.yaw : 0, land: q => { if (o.stepped && Math.hypot(q.x - (me || q).x, q.z - (me || q).z) < 7) o.stepped(q === me, 1.6, false); }, ...x }); return this.act; }
    stop() { this.later = null; const a = this.act; this.left = a && a.back > .02 && !o.calm ? { b: a.back, y: a.dy, t: now() } : null; this.act = null; if (a) { if (a.off) a.off(this, this.w); this.w.pose('stand'); this.w.express('smile'); } }
    out() { this.stop(); this.body.off(); this.w.step = null; S.remove(this.w.root, this.spot); if (this.spot.userData.long) { this.spot.userData.long.removeFromParent(); this.spot.userData.long.material.dispose(); } this.spot.geometry.dispose(); this.spot.material.dispose(); this.w.dispose(); }
  }
  /* my own stick or keys: along walls and round people, never through them; a new line only when the others would see me elsewhere */
  const free = (x, z, y) => M.clear(x, z) && Math.abs(M.y(x, z) - y) <= (M.open && M.open(x, z) ? .7 /* a mountain is there to be climbed */ : .30), crowd = (x, z) => { if (o.soft) return false; for (const p of P.values()) if (p && p !== me && Math.hypot(p.x - x, p.z - z) < ROOMY * .8 && Math.hypot(p.x - x, p.z - z) < Math.hypot(p.x - me.x, p.z - me.z)) return true; return false; };
  let mx = 0, mz = 0;
  /* out in the open land a trunk or a boulder never stops anybody dead: one slips round it, on the side one began with */
  let side = 1, glanced = null; const glance = (x, z, dx, dz, y) => { for (const a of [.4, .8, 1.2, 1.5, 1.75]) for (const k of [side, -side]) { const c = Math.cos(a * k), n = Math.sin(a * k), p = x + dx * c + dz * n, q = z - dx * n + dz * c; if (free(p, q, y) && !crowd(p, q)) { side = k; glanced = [p, q]; return true; } } return false; };
  const pushed = (dt, t) => { const s = stick, l = Math.hypot(s.a, s.b), v = l > 0 ? s.run && o.fast ? o.fast : (s.run === null ? pace(Math.min(1, l)) * (o.fast ? .66 : 1) : s.run ? 2.4 : 1.6) * (o.speed || 1) : 0, c = Math.cos(look.yaw), n = Math.sin(look.yaw), a = l ? s.a / l * v : 0, f = l ? s.b / l * v : 0, tx = c * a - n * f, tz = -n * a - c * f, k = 1 - Math.exp(-dt * (l ? 7 : 11)); mx += (tx - mx) * k; mz += (tz - mz) * k;
    let x = me.x, z = me.z; const N = Math.max(1, Math.ceil(Math.hypot(mx, mz) * dt / .05)); for (let i = 0; i < N; i++) { const y = M.y(x, z), p = x + mx * dt / N, q = z + mz * dt / N; if (free(p, q, y) && !crowd(p, q)) { x = p; z = q; } else if (M.open && M.open(x, z) && glance(x, z, p - x, q - z, y)) { x = glanced[0]; z = glanced[1]; } else if (free(p, z, y) && !crowd(p, z)) { x = p; mz *= .6; } else if (free(x, q, y) && !crowd(x, q)) { z = q; mx *= .6; } else { mx = mz = 0; break; } }
    const rx = (x - me.x) / Math.max(dt, .004), rz = (z - me.z) / Math.max(dt, .004), rest = !l && Math.hypot(mx, mz) < .06, was = me.way;
    if (rest) { stick = null; mx = mz = 0; tell(W.stands(x, z, me.q, t)); }
    else if (t - sentAt > 240 && (was.k !== 's' || W.off(was, t, x, z) > .16 || Math.hypot(was.vx - rx, was.vz - rz) > .5 && t - sentAt > 420 || t - was.t > W.COAST - 300)) tell(W.pushed(x, z, rx, rz, t));
    return { x, z, q: null }; };
  const tell = m => { me.way = m; sentAt = now(); if (o.said) o.said(m); };
  /* a free spot there where nobody else stands or is going to */
  const spotFor = (x, z, who) => { const ends = o.soft ? [] : [...P.values()].filter(p => p && p !== who).map(p => { const e = p.way.k === 'p' ? p.way.pts[p.way.pts.length - 1] : [p.x, p.z]; return e; }), ok = (a, b) => M.clear(a, b) && ends.every(e => Math.hypot(e[0] - a, e[1] - b) >= ROOMY); if (ok(x, z)) return [x, z];
    for (let r = .12; r < 3; r += .12) for (let i = 0, n = Math.ceil(r * 24); i < n; i++) { const a = i / n * Math.PI * 2, p = x + Math.cos(a) * r, q = z + Math.sin(a) * r; if (ok(p, q)) return [p, q]; } return W3.near(x, z); };
  const to = (x, z, q = null) => { if (!me) return false; const e = spotFor(x, z, me); if (!e) return false; if (Math.hypot(e[0] - me.x, e[1] - me.z) < .06) { tell(W.stands(me.x, me.z, q == null ? me.q : q, now())); return 0; } G.rise();
    const L0 = o.soft ? [] : [...P.values()].filter(p => p && p !== me && !p.going).map(p => [p.x, p.z, Math.min(.98, Math.hypot(p.x - me.x, p.z - me.z) - .06, Math.hypot(p.x - e[0], p.z - e[1]) - .06)]), there = w => w.length && Math.hypot(w[w.length - 1][0] - e[0], w[w.length - 1][1] - e[1]) < .4; let round = L0, way = W3.passes(me.x, me.z, ...e, L0) ? [e] : W3.route(me.x, me.z, ...e, L0); if (!there(way)) { round = null; way = W3.route(me.x, me.z, ...e); }      // round whoever stands in the way; where a friend fills the only path, past them
    if (!way.length) return false; { const a = way.length > 1 ? way[way.length - 2] : [me.x, me.z]; if (W3.passes(...a, ...e, round)) way[way.length - 1] = e; } const pts = [[me.x, me.z], ...way].slice(0, W.MOST); let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (me.act && me.act.still) me.stop(); stick = null; mx = mz = 0; const m = W.walks(pts, o.fast && o.hurry && o.hurry() ? o.fast : Math.min(4, W.pace(L) * (o.speed || 1)), now(), q); tell(m); return m.T; };

  /* ── the camera ── before whoever is me, a little above, and with whoever stands near in the picture too. It never goes behind the house,
     and inside it turns only as far as the walls allow (o.wide: this room was painted for more) */
  const look = { yaw: 0, pitch: .22, far: 0, k: 1, to: { yaw: 0, pitch: .22, k: 1 } }, at = V(0, 1.2, 1), eye = V(), mid = V(); let first = true;
  const limit = z => o.turn ? o.turn(z) : Math.PI;
  function camera(dt) {
    if (o.camera) { if (me) o.camera(C, me, dt, G); return; }
    const g = first || o.calm ? 1 : 1 - Math.exp(-dt * 4.2), h = first || o.calm ? 1 : 1 - Math.exp(-dt * 9), T = look.to; if (!me && !shot) return; const vf = Math.tan(C.fov * Math.PI / 360), a = C.aspect;
    let tx, ty, tz, need, yaw = T.yaw, pitch = T.pitch;
    if (shot) { const L = shot.map(id => P.get(id)).filter(Boolean); if (!L.length) return; let x0 = 9e9, x1 = -9e9, z0 = 9e9, top = 0; for (const p of L) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); top = Math.max(top, p.y + p.tall + .55); } tx = (x0 + x1) / 2; tz = z0; ty = top * .5; need = Math.max((top + .5) / 2 / vf, (x1 - x0 + 3.1) / 2 / (vf * a)); yaw = 0; pitch = .06; }
    else { let x0 = me.x, x1 = me.x, z0 = me.z, z1 = me.z; for (const p of P.values()) if (p && p !== me) { const w = clamp(((a < 1 ? 4.6 : 6.6) - Math.hypot(p.x - me.x, p.z - me.z)) / 1.6, 0, 1), x = me.x + (p.x - me.x) * w, z = me.z + (p.z - me.z) * w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } if (o.also) for (const q of o.also) { const w = clamp(((a < 1 ? 4.6 : 6.6) - Math.hypot(q.x - me.x, q.z - me.z)) / 1.6, 0, 1), x = me.x + (q.x - me.x) * w, z = me.z + (q.z - me.z) * w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } tx = (x0 + x1) / 2; tz = z1 * .7 + z0 * .3; const wide = Math.hypot(x1 - x0, (z1 - z0) * .5); const up = clamp(1 - a, 0, .55); ty = me.y + 1.12 + up * 1.15; const tall = 3.9 + up * 3.6; need = Math.max(tall / 2 / vf, (wide + 2) / 2 / (vf * a)) * T.k; }
    const lim = limit(tz); T.yaw = clamp(T.yaw, -lim, lim); if (!shot) yaw = T.yaw; look.yaw += turnTo(look.yaw, yaw) * h; look.pitch += (pitch - look.pitch) * h; look.far += (need - look.far) * g; mid.set(tx, ty, tz); at.lerp(mid, first ? 1 : 1 - Math.exp(-dt * 4.6));
    const d = look.far; eye.set(at.x + Math.sin(look.yaw) * Math.cos(look.pitch) * d, Math.max(at.y + Math.sin(look.pitch) * d, .5), at.z + Math.cos(look.yaw) * Math.cos(look.pitch) * d); C.position.copy(eye); C.lookAt(at); C.updateMatrixWorld(); first = false;
  }
  /* on a slow device somebody may still be on the way, turning or half in a pose when the photo is due: they are finished first, behind the flash */
  function settle(ids) {
    const t = now(); ids.forEach((id, k) => { const p = P.get(id); if (!p) return; const a = p.way.k === 'm' ? p : W.at(p.way, t + 9000); p.x = a.x; p.z = a.z; if (p.way.k !== 'm') p.y = M.y(p.x, p.z); p.vx = p.vz = 0; p.going = false; if (p.photo || p.what !== 'pose' || !p.act) { p.photo = null; p.do('pose', t, { k, n: ids.length }); }
      const q = p.act && p.act.face ? open(p.act.face(p)) : null; if (q != null) p.q = q; for (let i = 0; i < 9; i++) { p.body.step(.06, p.x, p.z, p.q, 0, 0, 0); p.set(); p.eyes(); p.w.update(.06, (t + i * 60) / 1000); } });
    for (let i = 0; i < 6; i++) camera(.2);
  }
  let queue = Promise.resolve(); const v = V(), G = {
    people: P, look, get me() { return me; }, has: id => P.has(id),
    async add(id, i) { if (P.has(id)) return P.get(id); P.set(id, null); const many = P.size > 3, turn = i.me || !o.gl ? null : queue, light = (i.detail || (o.lite || many ? 'light' : 'full')) === 'light'; let w, done; if (turn) { queue = new Promise(r => { done = r; }); prefetch(i.avatarId, light); await turn; if (dead || !P.has(id)) { done(); return null; } } try { w = await loadCharacter(i.avatarId, { detail: i.detail || (o.lite || many ? 'light' : 'full'), shadows: !o.lite, seed: id, calm: o.calm, look: i.look }); if (window.TPGL && TPGL.ready && (o.R || o.gl)) await TPGL.ready(o.R || o.gl, w.root, C, S, 2500, () => dead); } catch (e) { P.delete(id); throw e; } finally { if (done) done(); }
      if (dead || !P.has(id)) { w.dispose(); return null; } if (w.coat && o.gl && !i.me) w.coat.easy = true; const p = new One(id, w, i); P.set(id, p); if (i.me) me = p; if (i.way) p.way = i.way; if (i.way && i.way.k === 'm' && !i.me) { p.x = i.way.x; p.z = i.way.z; p.q = i.way.q; if (o.mover) o.mover.told(p, i.way); } else if (i.way && !i.me) { const a = W.at(i.way, now()); p.x = a.x; p.z = a.z; if (a.q != null) p.q = a.q; } return p; },
    leave(id) { const p = P.get(id); P.delete(id); if (p) { p.out(); if (p === me) me = null; } },
    async dress(id, i) { const p = P.get(id); if (!p) return; const n = JSON.stringify([i.avatarId, i.look || 0, i.detail || '']); if (n === p.worn) return; p.worn = n; const w = await loadCharacter(i.avatarId, { detail: i.detail || (o.lite ? 'light' : 'full'), shadows: !o.lite, seed: id, calm: o.calm, look: i.look }); if (o.gl) { if (w.coat && p !== me) w.coat.easy = true; await TPGL.ready(o.gl, w.root, C, S, 2500, () => dead || P.get(id) !== p); } if (dead || P.get(id) !== p) { w.dispose(); return; } const q = new One(id, w, { ...p.info, ...i, at: [p.x, p.z, p.q] }); q.way = p.way; q.in = 1; q.worn = n; P.set(id, q); if (me === p) me = q; p.out(); },
    told(id, m) { const p = P.get(id); if (p && p !== me && m) { if (m.k === 'm') { if (o.mover) o.mover.told(p, m); p.way = m; return; } if (o.mover) o.mover.quit(p); if (p.act && p.act.still && m.k !== 'h') p.stop(); p.way = m; } },
    place(id) { const p = P.get(id); return p ? { x: p.x, z: p.z, q: p.q, going: p.going } : null; },
    to, near(id, d = 1.62) { const p = P.get(id); if (!p || !me) return false; const e = p.way.k === 'p' ? p.way.pts[p.way.pts.length - 1] : [p.x, p.z], a = Math.atan2(me.x - e[0], me.z - e[1]); for (const k of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.1]) { const x = e[0] + Math.sin(a + k) * d, z = e[1] + Math.cos(a + k) * d; if (M.clear(x, z)) return to(x, z, Math.atan2(e[0] - x, e[1] - z)); } return false; },
    /* beside somebody, as far as both arms reach: the spot where two hands meet; false: no room on either side */
    beside(id) { const p = P.get(id); if (!p || !me) return false; const d = span(p) + span(me), L = [me.x < p.x ? -1 : 1, me.x < p.x ? 1 : -1].map(k => [p.x + k * d, p.z]).filter(s => M.clear(...s) && Math.abs(M.y(...s) - p.y) < .12 && [...P.values()].every(q => !q || q === p || q === me || Math.hypot(q.x - s[0], q.z - s[1]) > ROOMY * .8)); return L.length ? to(...L[0], L[0][0] < p.x ? .3 : -.3) : false; },
    /* before a seat (a bench): the last steps may be where nobody walks, and the way out of it again as soon as one wants to go; `via`: the way round to its front */
    seat(x, z, q, via = []) { if (!me) return 0; if (M.clear(me.x, me.z)) me.front = [me.x, me.z]; stick = null; mx = mz = 0; const m = W.walks([[me.x, me.z], ...via, [x, z]], 1.7, now(), q); tell(m); return m.T; },
    rise() { if (!me || me.mv || o.mover && !(me.act && me.act.still) /* on the run nobody is ever set down elsewhere */ || M.clear(me.x, me.z)) return; const f = me.front, n = f && Math.hypot(f[0] - me.x, f[1] - me.z) < 2 ? f : W3.near(me.x, me.z); if (n) { me.ax += me.x - n[0]; me.az += me.z - n[1]; me.x = n[0]; me.z = n[1]; } },
    /* is a stick or a key pushed just now; null for whoever goes nowhere, or a way they tapped */ get pushed() { return stick ? !!(stick.a || stick.b) : null; },
    push(a, b, run = null) { if (!me) return; if (a || b) G.rise(); if (a || b) { if (me.act && me.act.still) me.stop(); if (!stick) { mx = me.vx; mz = me.vz; } stick = { a, b, run }; } else if (stick) stick = { a: 0, b: 0, run }; },
    do(id, what, t, x) { const p = P.get(id); return p ? p.do(what, t, x) : null; }, stop(id) { const p = P.get(id); if (p) p.stop(); },
    turn(dx, dy) { look.to.yaw += dx; look.to.pitch = clamp(look.to.pitch + dy, .04, .75); }, zoom(k) { look.to.k = clamp(look.to.k * k, .62, 1.5); }, shot(L) { shot = L; },
    tap(ray) { const O = ray.ray.origin, D = ray.ray.direction; let best = null, d = 1e9; for (const p of P.values()) if (p) { v.set(p.x, p.y + p.tall * .58, p.z).sub(O); const t = v.dot(D), r = Math.hypot(v.x - D.x * t, (v.y - D.y * t) / 1.9, v.z - D.z * t); if (t > 0 && r < .46 && t < d) { d = t; best = p; } } if (best) return { id: best.id };
      for (let t = .5; t < 60; t += .06) { const x = O.x + D.x * t, z = O.z + D.z * t, h = O.y + D.y * t; if (h <= (M.floor ? M.y(x, z) : 0) + .02) return { x, z }; if (h < -4) break; } return null; },
    tapAt(x, y) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x, y), C); return G.tap(r); }, doing(id) { const p = P.get(id); return p && p.act ? p.what : ''; },
    /* everybody in one row for a photo, round about there; each page moves its own person, and all turn to the camera at the moment `at` */
    line(ids, c, at) { const n = ids.length, gap = 1.34; let x0 = c[0], z0 = c[1]; const row = (x, z) => ids.map((id, i) => [x + (i - (n - 1) / 2) * gap, z]), good = L => L.every(q => M.clear(...q) && Math.abs(M.y(...q) - M.y(...L[0])) < .12);
      if (!good(row(x0, z0))) { let best = null, d = 9e9; for (let z = 1; z <= 3.7; z += .15) for (let x = -2.4; x <= 2.4; x += .15) { const r = Math.hypot(x - c[0], z - c[1]); if (r < d && good(row(x, z))) { d = r; best = [x, z]; } } if (best) [x0, z0] = best; }
      const L = row(x0, z0), i = ids.indexOf(me && me.id); if (i >= 0) to(L[i][0], L[i][1], (n > 1 ? .5 - i / (n - 1) : 0) * .5); shot = ids; ids.forEach((id, k) => { const p = P.get(id); if (p) p.photo = { at, k, n }; }); },
    /* the picture itself: what the camera sees now, as large as it is drawn */
    awake() { if (real > .12) return true; for (const p of P.values()) if (p && p.what === 'pose' && p.act && !p.act.shut) { const u = p.w.material.userData.u; if (u && u.uLidL.value.x > .05) return false; } return true; },
    snap(ids) { if (!o.R) return null; settle(ids || shot || []); if (o.draw) o.draw(); else o.R.render(S, C); const s = o.R.domElement, c = document.createElement('canvas'); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); return c; },
    heads(w, h, f = { l: 0, t: 0 }) { const L = []; for (const p of P.values()) if (p) { v.set(p.x, p.y + topOf(p.w) + (p.act && p.act.high ? p.act.high : 0), p.z).project(C); L.push({ id: p.id, x: f.l + (v.x + 1) / 2 * w, y: f.t + (1 - v.y) / 2 * h, away: v.z > 1, far: C.position.distanceTo(p.w.root.position) }); } return L.sort((a, b) => b.far - a.far); },
    step(dt) { if (dead) return; const t = now(); real = clamp((t - wasT) / 1000, dt, .6); wasT = t; seen++; for (const p of P.values()) if (p) p.step(dt, t); if (sparks.length) glitter(dt); camera(real); },
    end() { dead = true; for (const p of P.values()) if (p) p.out(); P.clear(); me = null; }
  };
  return G;
}
export { AVATAR_TO_CHARACTER };
