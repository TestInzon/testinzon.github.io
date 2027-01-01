/* helper3d.js — v2.713.0 · the helper as one sees it: beside its player, with its little lantern, coming and going in a puff of sparkles
   ─────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: a helper who "follows them around"; "you can summon them and make them disappear at once"; "it must be clear that they're a bot so
   that people don't think people are just disappearing". So the robot stands beside its name, on the panes of its lantern, and in the middle of the sparkles.
   A helper is one more person in company() (together3d.js), called "~helper" (mine) or "~helper:ID" (somebody else's). helper-core.js walks it, on each page
   for itself; nothing is sent while it walks. It is no player: it holds no place, earns nothing and answers nothing.
     const H = helpers({ G, S, C, map: { free, height, way }, near, passes, doors: [[x, z], …], put(object, x, y, z, q), show(x, y, z, v), day(), clock(), calm, lite,
                         tall(x, z), words(id, text, ms), sound(name), place: "village", been(place) })
     H.call(owner, avatarId, { quiet })   owner: "me" or an id of G      H.send(owner)      H.with(owner)   its id, or ""      H.avatar(owner)
     H.step(dt)     before G.step          H.draw(dt)    right after it, while all still stand in flat metres      H.hush(on)      H.talk(on)     H.end()
     H.place(bench)  where before it its player stands to sit down, so that there is room for two; benches: [{ at, q, h }] from the start (o.benches)
     H.greets(f)    f() → [{ id, x, z, tall }]: the merchants who stand here now; it waves at those it passes (o.merchants the same from the start)
     H.rides({ room(owner), along(owner, person) })     vehicles and boats that have a second place (friends-together/HELPER.md) */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { POSES, KIND_POSES } from './characters3d.js';
import { span, aside, BACK } from './together-moves.js?v=2.1096.0';
import './helper-core.js?v=2.1096.0';
import './helper-words.js?v=2.1096.0';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), TAU = Math.PI * 2, turn = (a, b) => { const d = b - a; return d - Math.round(d / TAU) * TAU; };
/* the arm that carries the lantern: a little out and ahead, so that it swings clear of the knees; and waving with the other one meanwhile */
const LAMP = { a: [.67, -.72, .30], f: [.34, -.30, .89], curl: .9 }, WING = { a: [.66, -.50, .56], f: [.42, -.06, .90], curl: 0 };
POSES.lamp = { L: LAMP }; POSES.lampWave = { L: LAMP, R: POSES.wave.R, fan: .6, anim: 'wave' }; POSES.lampTalk = { L: LAMP, R: POSES.talk.R, fan: .2, anim: 'talk' };
KIND_POSES.wings.lamp = { L: WING }; KIND_POSES.wings.lampWave = { L: WING, R: KIND_POSES.wings.wave.R }; KIND_POSES.wings.lampTalk = { L: WING };
export const HELD = { lamp: 1, lampWave: 1, lampTalk: 1 };

/* ── the lantern ── a small one of dark iron with four warm panes; the robot looks out of each */
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
/* the same robot as beside a bot's name (botSignDraw in app-common.js); without that page's script, drawn here for the tests */
const robot = (x, cx, cy, s, ink, rim) => { const f = typeof botSignDraw === 'function' ? botSignDraw : null; if (f) f(x, cx - s / 2, cy - s / 2, s, ink, rim); };
const shadeOf = () => SHADE || (SHADE = canvas(64, 64, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 4, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(20,16,34,.85)'); g.addColorStop(.42, 'rgba(20,16,34,.55)'); g.addColorStop(1, 'rgba(20,16,34,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }));
let SHADE = null, PANE = null, GLOW = null, STAR = null, SIGN = null;
const pane = () => PANE || (PANE = canvas(128, 160, (x, w, h) => { const g = x.createRadialGradient(w / 2, h * .56, 6, w / 2, h * .56, h * .66); g.addColorStop(0, '#fffbe6'); g.addColorStop(.55, '#ffe08a'); g.addColorStop(1, '#ffb43d'); x.fillStyle = g; x.fillRect(0, 0, w, h); robot(x, w / 2, h * .52, 84, '#7a3f08'); }));
const glow = () => GLOW || (GLOW = canvas(128, 128, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,226,150,.95)'); g.addColorStop(.28, 'rgba(255,205,110,.42)'); g.addColorStop(1, 'rgba(255,190,90,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }));
const star = () => STAR || (STAR = canvas(64, 64, x => { x.translate(32, 32); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 6 : 30, a = i * Math.PI / 4; x.lineTo(Math.sin(a) * r, Math.cos(a) * r); } x.closePath(); x.fill(); }));
const sign = () => SIGN || (SIGN = canvas(128, 128, x => { x.fillStyle = 'rgba(255,255,255,.96)'; x.beginPath(); x.arc(64, 64, 58, 0, TAU); x.fill(); robot(x, 64, 62, 84, '#0A5BD3'); }));
let BODY = null, GLASS = null;
function shell() {
  if (BODY) return BODY; const P = [], N = [], K = [], I = [], c = new THREE.Color(); const add = (g, col, m) => { if (m) g.applyMatrix4(m); g = g.index ? g : g.toNonIndexed(); const n0 = P.length / 3, p = g.attributes.position, q = g.attributes.normal; c.set(col); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(q.getX(i), q.getY(i), q.getZ(i)); K.push(c.r, c.g, c.b); } if (g.index) for (let i = 0; i < g.index.count; i++) I.push(n0 + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(n0 + i); g.dispose(); };
  const at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), lathe = (pts, n = 4) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n, Math.PI / 4), iron = '#3b3340', brass = '#d9a441';
  /* y = 0 is where the hand holds the ring; the lantern hangs below it */
  add(new THREE.TorusGeometry(.036, .0065, 6, 16), brass, at(0, -.028, 0));
  add(lathe([[0, -.062], [.016, -.066], [.022, -.078], [.05, -.094], [.088, -.112], [.092, -.122], [.0, -.122]]), iron); add(new THREE.SphereGeometry(.015, 8, 6), brass, at(0, -.066, 0));
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) add(new THREE.BoxGeometry(.012, .15, .012), iron, at(x * .054, -.195, z * .054));
  add(lathe([[0, -.268], [.084, -.268], [.092, -.277], [.092, -.288], [.07, -.296], [0, -.296]]), iron); add(lathe([[.0, -.262], [.076, -.262], [.076, -.27], [0, -.27]]), brass);
  const g = BODY = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
  /* four panes, the robot the right way round on each */
  const GP = [], GU = []; for (let i = 0; i < 4; i++) { const r = i * Math.PI / 2, c = Math.cos(r), n = Math.sin(r), q = (x, y, u, w) => { GP.push(x * c + .05 * n, y, .05 * c - x * n); GU.push(u, w); }, a = -.049, b = .049, lo = -.264, hi = -.122; q(a, lo, 0, 0); q(b, lo, 1, 0); q(b, hi, 1, 1); q(a, lo, 0, 0); q(b, hi, 1, 1); q(a, hi, 0, 1); }
  GLASS = new THREE.BufferGeometry(); GLASS.setAttribute('position', new THREE.Float32BufferAttribute(GP, 3)); GLASS.setAttribute('uv', new THREE.Float32BufferAttribute(GU, 2));
  return BODY;
}
export function lantern(o = {}) {
  shell(); const g = new THREE.Group(), body = new THREE.Mesh(BODY, new THREE.MeshLambertMaterial({ vertexColors: true })), glass = new THREE.Mesh(GLASS, new THREE.MeshBasicMaterial({ map: pane() })), halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: .35 })), pool = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glow(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -3 })), shade = new THREE.Mesh(new THREE.PlaneGeometry(.52, .52).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadeOf(), transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4 }));
  body.name = 'lantern'; glass.name = 'lantern glass'; halo.position.y = -.194; halo.scale.setScalar(.62); halo.raycast = pool.raycast = shade.raycast = () => {}; shade.visible = false; shade.renderOrder = 2; body.castShadow = !o.lite; pool.renderOrder = 1; g.add(body, glass, halo);
  return { g, pool, shade, body, glass, night(k, t, calm) { const f = calm ? 1 : 1 + Math.sin(t * 7.3) * .03 + Math.sin(t * 3.1 + 1) * .04; halo.material.opacity = (.22 + .62 * k) * f; halo.scale.setScalar(.5 + .75 * k); pool.material.opacity = .34 * k * f; pool.visible = k > .03; }, end() { for (const m of [body, glass, halo, pool, shade]) m.material.dispose(); pool.geometry.dispose(); shade.geometry.dispose(); for (const m of [g, pool, shade]) m.removeFromParent(); } };
}

/* ── the puff ── two dozen small stars that fly out, slow down and rise, a soft ring on the ground, and the robot in the middle, which stays a moment longer */
const TINT = ['#ffffff', '#ffe9a3', '#bfe3ff', '#ffd166', '#ffffff', '#a9d4ff'];
export function puff(o = {}) {
  const n = o.lite ? 14 : 26, g = new THREE.Group(), L = [], life = o.calm ? .7 : 1.15; let t = 0; const bot = new THREE.Sprite(new THREE.SpriteMaterial({ map: sign(), transparent: true, depthWrite: false, depthTest: false })); bot.renderOrder = 6; bot.position.y = .95; g.add(bot);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.42, .5, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); ring.position.y = .03; g.add(ring);
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: star(), color: TINT[i % TINT.length], transparent: true, depthWrite: false })), a = i * 2.39996, h = (i + .5) / n; s.position.set(Math.sin(a) * .22, .2 + h * 1.35, Math.cos(a) * .22); L.push({ s, vx: Math.sin(a) * (1.1 + (i % 5) * .32), vy: .25 + (i % 4) * .28, vz: Math.cos(a) * (1.1 + (i % 5) * .32), k: .10 + (i % 3) * .05, d: (i % 7) * .018, r: i }); g.add(s); }
  return { g, get done() { return t > life; }, step(dt) { t += dt; const u = t / life;
    for (const p of L) { const q = clamp((t - p.d) / (life - p.d), 0, 1), f = Math.exp(-dt * 3.6); if (!o.calm) { p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt; p.vx *= f; p.vz *= f; p.vy = p.vy * f + .16 * dt; } p.s.material.opacity = q <= 0 ? 0 : q < .55 ? 1 : 1 - (q - .55) / .45; p.s.scale.setScalar(p.k * (q < .12 ? q / .12 : 1 - q * .55) * (1 + .22 * Math.sin(t * 16 + p.r))); p.s.material.rotation = p.r + t * 1.6; }
    ring.scale.setScalar(o.calm ? 1.4 : 1 + 1.6 * (1 - Math.pow(1 - Math.min(1, u * 1.4), 3))); ring.material.opacity = Math.max(0, .75 * (1 - u * 1.5)); const b = u < .14 ? u / .14 : 1, e = u > .68 ? 1 - (u - .68) / .32 : 1; bot.scale.setScalar(.52 * (.6 + .4 * b)); bot.material.opacity = b * e; bot.position.y = 1.0 + (o.calm ? 0 : u * .42); },
    end() { for (const m of g.children) { m.material.dispose(); } ring.geometry.dispose(); g.removeFromParent(); } };
}

/* where the ring hangs: in the palm, so far from the wrist; for a bird on one feather at the tip of its wing (`tip`, a point of the skin that is followed as the
   wing opens and folds), or the lantern would hang in the air beside it */
function reach(w) { const p = w.palm('L'); if (w.info.kind !== 'wings') return { at: p.at }; const P = w.mesh.geometry.attributes.position, f = w.armRest.L.f, H = w.handAt.L, L = p.i.map(i => [(P.getX(i) * 2.2 - H.x) * f.x + (P.getY(i) * 2.2 - H.y) * f.y + (P.getZ(i) * 2.2 - H.z) * f.z, i]).sort((a, b) => a[0] - b[0]), e = L[Math.floor(L.length * .985)]; return e ? { tip: e[1] } : { at: p.at }; }

export function helpers(o) {
  const { G, S } = o, Core = window.TPHelperCore, W = window.TPHelperWords, M = o.map, all = new Map(), puffs = [], most = o.lite ? 3 : 6, shy = (o.doors || []).map(d => [d[0], d[1], 2]); let dead = false, quiet = 0, talk = true, R = null, greet = o.merchants || null, t = 0; const said = new Set(); let nextSay = 0, sayAt = '';
  const idOf = w => w === 'me' ? '~helper' : '~helper:' + w, owner = w => w === 'me' ? G.me : G.people.get(w), v = V(), v2 = V();
  const way = (a, b, c, d) => { const L = M.way(a, b, c, d); return L ? L.slice(1) : []; }, cam = m => Math.atan2(o.C.position.x - m.x, o.C.position.z - m.z), folk = (...not) => { const L = []; for (const p of G.people.values()) if (p && !not.includes(p)) L.push([p.x, p.z]); return L; };
  const burst = (x, z, y) => { const p = puff({ lite: o.lite, calm: o.calm }); p.at = [x, y ?? M.height(x, z), z]; puffs.push(p); S.add(p.g); o.put(p.g, x, p.at[1], z, 0); p.step(0); };

  class Helper {
    constructor(who, a) { this.who = who; this.a = a; this.id = idOf(who); this.B = Core.brain({ free: M.free, y: M.height, passes: o.passes, near: o.near, deep: o.deep, route: way, shy, side: who === 'me' ? 1 : -1 }); this.lamp = lantern(o); this.sw = [0, 0, 0, 0]; this.p = null; this.state = 'come'; this.seen = ''; this.look = 0; this.lookAt = 0; this.seat = false; this.down = null; this.meeting = null; this.met = new Map(); this.sat = false; this.idle = 0; }
    async come(q) {
      const m = owner(this.who); if (!m) return false; const s = this.B.spot(m, { cam: cam(m), folk: folk(m) }); this.B.put(s[0], s[1], Math.atan2(m.x - s[0], m.z - s[1]));
      const p = await G.add(this.id, { avatarId: this.a, at: [this.B.x, this.B.z, this.B.q], helper: true }).catch(() => null); if (!p || dead || this.state === 'gone') { if (p) G.leave(this.id); return false; }
      const again = owner(this.who); if (!again) { G.leave(this.id); return false; } if (Math.hypot(again.x - this.B.x, again.z - this.B.z) > 4) { const e = this.B.spot(again, { cam: cam(again), folk: folk(again, p) }); this.B.put(e[0], e[1]); }
      this.wrap(p); this.state = 'here'; p.x = this.B.x; p.z = this.B.z; p.y = M.height(p.x, p.z); p.q = this.B.q; burst(p.x, p.z, p.y); if (!q) { this.act('wave', 1700); if (this.who === 'me' && o.sound) o.sound('come'); } return true;
    }
    /* one of the company, but led by the brain: where it goes, what it looks at, and one arm for the lantern */
    wrap(p) {
      this.p = p; p.helper = this; p.aim = () => ({ x: this.B.x, z: this.B.z, q: this.B.q, vx: this.B.vx, vz: this.B.vz, going: this.B.going });
      const eyes = p.eyes, w = p.w, step = w.step, qa = new THREE.Quaternion(), qf = new THREE.Quaternion(), A = w.bones.armL, F = w.bones.foreL; w.pose('lamp', { instant: true });
      p.eyes = () => { if (p.act && p.act.look !== undefined || this.seat) { eyes.call(p); return; } const m = owner(this.who); eyes.call(p); if (this.lookAt > 0 && this.spot) w.lookAt(this.spot, false); else if (!p.going && m) w.lookAt(v2.set(m.x, m.y + m.tall, m.z), this.look > 0); };
      const stop = p.stop; p.stop = () => { stop.call(p); if (!this.seat && !this.down) w.pose('lamp'); };
      /* the lantern's arm goes along with the steps only a little, or it would bang against the knees */
      w.step = () => { const held = HELD[w.poseName] && !this.down; if (held) { qa.copy(A.quaternion); qf.copy(F.quaternion); } step(); if (held) { A.quaternion.slerp(qa, .8); F.quaternion.slerp(qf, .85); } };
      if (!this.lamp.g.parent) { S.add(this.lamp.g, this.lamp.pool, this.lamp.shade); } this.f = w.armRest.L.f; this.hand = reach(w); this.B.wide = w.info.kind === 'wings' ? .3 : 0;
    }
    /* how it moves where there is no plain ground (helper-core.js): square-move.js shows it as it shows everybody */
    get as() { return this.state === 'here' && !this.seat && !this.job && !this.meeting && !(this.p && this.p.act) ? this.B.as : null; }
    act(what, ms) { const p = this.p, w = p.w; p.stop(); p.what = what; const m = owner(this.who); if (what === 'wave') { w.pose('lampWave'); w.express('happy'); } else if (what === 'talk') { w.pose('lampTalk'); w.express('happy'); w.talk(true); } p.act = { end: o.clock() + ms, look: () => m ? V(m.x, m.y + m.tall, m.z) : null, off: q => q.w.talk(false) }; }
    /* its player shares a feeling: a wave back for a hello, else its face says the same for a moment. The lantern stays where it is */
    feel(k, face) { const p = this.p; if (dead || !p || p.gone || this.state !== 'here') return; if (k === 'hello' && !this.seat && !this.job && !p.act) setTimeout(() => { if (!dead && this.p === p && this.state === 'here' && !this.seat && !p.act) this.act('wave', 1900); }, 420); else p.w.express(face, { hold: 2.6 }); }
    /* what its player does, it does too: it waves back, dances the same step, cheers, stands for the photo, sits down */
    mimic() {
      const m = owner(this.who), d = G.doing(this.who === 'me' ? m.id : this.who), p = this.p; if (d === this.seen) return; const was = this.seen; this.seen = d; if (this.job && this.job.sit) { if (d === 'sit') return; this.rise(); if (this.job) return; } if (this.job || d === 'sit') return; const both = /^(dance|cheer|pose|sit|clap)$/;
      if (both.test(was) && !both.test(d)) { p.stop(); this.pick(); } if (Math.hypot(m.x - p.x, m.z - p.z) > 6) return;
      if (d === 'wave') { const a = m.act; setTimeout(() => { if (!dead && this.p === p && this.state === 'here' && !this.seat && !p.act) this.act('wave', 1900); }, 420); if (!a) return; } else if (d === 'dance' && Math.hypot(m.x - p.x, m.z - p.z) < 1.9 && !this.meeting) { /* arms fly out in a dance: a step apart first */ const a = Math.atan2(p.x - m.x, p.z - m.z), at = [0, .6, -.6, 1.2, -1.2].map(k => [m.x + Math.sin(a + k) * 2.05, m.z + Math.cos(a + k) * 2.05]).find(q => M.free(...q) && o.passes(p.x, p.z, ...q)); if (at) this.meeting = { at, d: 9, t: 0, m: [m.x, m.z], then: () => { if (G.doing(m.id) === 'dance') { this.set(1.2); p.do('dance', o.clock()); } } }; else { this.set(1.2); p.do('dance', o.clock()); } } else if (both.test(d)) { this.set(d === 'dance' ? 1.2 : .92); p.do(d === 'clap' ? 'cheer' : d, o.clock() + (d === 'pose' ? 1900 : 0), d === 'pose' ? { k: 1, n: 2, front: G.look.yaw } : {}); }
    }
    /* its player sits: where it sits beside them. On a bench at its other end, where they left room for it; else on the ground at their side, turned to them a little */
    place(m) {
      const p = this.p, d = aside(m, p), others = folk(m, p), room = (x, z) => others.every(f => Math.hypot(f[0] - x, f[1] - z) > .8), b = this.bench(m);
      if (b && this.gave !== m.act) { const c = Math.cos(b.q), n = Math.sin(b.q), off = (m.x - b.at[0]) * c - (m.z - b.at[1]) * n; if (Math.abs(off) > .3) { const k = -Math.sign(off), e = k * (d - Math.abs(off)), at = [b.at[0] + c * e + n * BACK, b.at[1] - n * e + c * BACK], front = [[.55, 0], [.8, 0], [1.1, 0], [.55, .35], [.8, .35], [1.1, .7]].map(([f, i]) => [at[0] + n * f - c * k * i, at[1] + c * f + n * k * i]).find(q => M.free(...q)), l = k * Math.max(1.22, Math.abs(e) + .62); if (front && room(...at)) return { at, front, q: b.q - k * .1, h: b.over ? b.over(M.height(...at)) : b.h, lamp: [b.at[0] + c * l + n * .16, b.at[1] - n * l + c * .16] }; } }
      const c = Math.cos(m.q), n = Math.sin(m.q), k0 = (p.x - m.x) * c - (p.z - m.z) * n < 0 ? -1 : 1, far = b ? 1.75 : d + (/^(paddy,wommy|wommy,paddy)$/.test(p.w.id + ',' + m.w.id) ? .13 : 0);      // these two put their heads together as they sit down on the grass
      /* f: how far ahead; the last two: across from them, on a pier too narrow for two */ for (const [f, e, face] of [[0, far], [.3, far], [-.3, far], [1.3, .62, 1], [1.62, 0, 1]]) for (const k of [k0, -k0]) { const at = [m.x + c * k * e + n * f, m.z - n * k * e + c * f], y = M.height(...at); if (!M.free(...at) || !room(...at) || Math.abs(y - m.y) > .3 || !b && !o.passes(m.x, m.z, ...at) || M.kind && M.kind(...at) === 'water') continue; if ([0, 1, 2, 3].some(i => Math.abs(M.height(at[0] + Math.sin(i * TAU / 4) * .45, at[1] + Math.cos(i * TAU / 4) * .45) - y) > .09)) continue; const L = [[.72, .3], [.72, -.2], [.4, .75], [.72, .75]].map(([a, u]) => [at[0] + c * k * a + n * u, at[1] - n * k * a + c * u]).find(q => M.free(...q) && Math.abs(M.height(...q) - y) < .12); if (!L) continue; return { at, q: face ? Math.atan2(m.x - at[0], m.z - at[1]) + k * .25 : m.q - k * .14, h: 0, lamp: L }; }
      return null;
    }
    /* the bench its player sits on. It is for two, and somebody real comes first: once they come to sit there the helper gives its place away and sits down on the ground */
    bench(m) { return (o.benches || []).find(b => { const x = m.x - b.at[0], z = m.z - b.at[1], c = Math.cos(b.q), n = Math.sin(b.q); return Math.abs(x * c - z * n) < (b.half || .8) + .1 && Math.abs(x * n + z * c - BACK) < .35 && Math.abs((b.y === undefined ? M.height(...b.at) : b.y) - m.y) < 1.1; }); }
    yields(m) { const s = this.job.sit; if (s.h < 13 || this.job.up || this.gave === m.act) return; for (const p of G.people.values()) { if (!p || p === m || p === this.p || String(p.id).charAt(0) === '~') continue; const w = p.way, e = w && w.k === 'p' ? w.pts[w.pts.length - 1] : [p.x, p.z]; if (Math.hypot(e[0] - s.at[0], e[1] - s.at[1]) < .7) { this.gave = m.act; this.tried = null; this.rise(); return; } } }
    beside(s) { const p = this.p; if (this.sat || p.act) p.stop(); this.sat = false; this.pick(); this.meeting = null; this.job = { sit: s, at: s.front || s.at, then: s.front ? s.at : null, q: s.q, lamp: s.lamp, t: 0, on: () => { p.do('sit', o.clock(), { to: String(s.h) }); } }; }
    /* up again, as soon as its player is: from a bench the way it came */
    rise() { const s = this.job.sit, p = this.p; if (this.job.on_) p.stop(); this.pick(); this.job = null; this.B.put(p.x, p.z, p.q); if (s.front && !M.free(p.x, p.z)) this.job = { sit: s, up: true, at: s.front, q: p.q, slide: true, t: 0, on: () => { this.job = null; this.seen = ''; this.B.put(p.x, p.z, p.q); } }; }
    /* both hands needed: the lantern stands on the ground at its other side, clear of a dancer's tail, and is taken up again afterwards */
    set(far = .92) { if (this.down) return; const p = this.p, m = owner(this.who), a = m ? Math.atan2(p.x - m.x, p.z - m.z) : p.q + 1.6, s = [0, .5, -.5, 1, -1].map(k => [p.x + Math.sin(a + k) * far, p.z + Math.cos(a + k) * far]).find(q => M.free(...q)) || [p.x + Math.sin(a) * .7, p.z + Math.cos(a) * .7]; this.down = [s[0], M.height(...s) + .296, s[1]]; }
    pick() { if (!this.down) return; this.down = null; this.p.w.pose('lamp'); }
    swing(dt) {
      const p = this.p, w = p.w, g = this.lamp.g, n = 1 - clamp(o.day(), 0, 1); this.lamp.night(n, t + (this.who === 'me' ? 0 : 3), o.calm); g.visible = p.w.root.visible && !this.seat; this.lamp.pool.visible = this.lamp.pool.visible && g.visible; if (!g.visible) { this.lamp.shade.visible = false; return; }
      const H = w.bones.handL; if (this.hand.tip === undefined) { H.updateWorldMatrix(true, false); v.copy(this.f).multiplyScalar(this.hand.at).applyMatrix4(H.matrixWorld); } else { w.bones.armL.updateWorldMatrix(true, true); w.mesh.updateWorldMatrix(true, false); w.mesh.bindMatrixInverse.copy(w.mesh.matrixWorld).invert(); v.fromBufferAttribute(w.mesh.geometry.attributes.position, this.hand.tip); w.mesh.applyBoneTransform(this.hand.tip, v); v.applyMatrix4(w.mesh.matrixWorld); }
      /* put down and taken up again in one short move; standing, it has its own small shade, or it would seem to float */
      if (this.down) { this.stood = this.down; this.sw[2] = this.sw[3] = this.sw[0] = this.sw[1] = 0; } this.lay = clamp((this.lay || 0) + (this.down ? dt : -dt) / (o.calm ? .001 : .28), 0, 1);
      if (this.lay && this.stood) { const e = this.lay * this.lay * (3 - 2 * this.lay), P = w.root.position, side = (x, z) => turn(p.q, Math.atan2(x - P.x, z - P.z)), a0 = side(v.x, v.z), a1 = side(this.stood[0], this.stood[2]), r0 = Math.hypot(v.x - P.x, v.z - P.z), r1 = Math.hypot(this.stood[0] - P.x, this.stood[2] - P.z), a = p.q + a0 + (a1 - a0) * e, far = r0 + (r1 - r0) * e + Math.max(0, .82 - Math.min(r0, r1)) * Math.sin(Math.PI * this.lay) * Math.min(1, Math.abs(a1 - a0));
        v.set(P.x + Math.sin(a) * far, v.y + (this.stood[1] - v.y) * e, P.z + Math.cos(a) * far); }      // round in front of its own body, never through it
      const sh = this.lamp.shade; sh.visible = this.lay > .5; if (sh.visible) { sh.material.opacity = (this.lay - .5) * 1.5; o.put(sh, this.stood[0], M.height(this.stood[0], this.stood[2]) + .025, this.stood[2], 0); }
      /* it hangs and swings: pulled back as one sets off, on a little as one stops */
      const s = this.sw; if (!this.down) { const ax = this.B.vx - (this.px || 0), az = this.B.vz - (this.pz || 0); this.px = this.B.vx; this.pz = this.B.vz; const h = Math.min(dt, .04); s[2] += (-s[0] * 46 - s[2] * 5) * h - ax * .8; s[3] += (-s[1] * 46 - s[3] * 5) * h - az * .8; s[0] = clamp(s[0] + s[2] * h, -.38, .38); s[1] = clamp(s[1] + s[3] * h, -.38, .38); }
      this.at = [v.x, v.y, v.z]; o.put(g, v.x, v.y, v.z, p.q, qs.setFromEuler(eu.set(o.calm ? 0 : s[1] * Math.cos(p.q) + s[0] * Math.sin(p.q), 0, o.calm ? 0 : -(s[0] * Math.cos(p.q) - s[1] * Math.sin(p.q))))); o.put(this.lamp.pool, v.x, M.height(v.x, v.z) + .03, v.z, 0);
    }
    /* comes to its player's side, as near as two hands need (metres), and tells `then` once it stands there: for a high five. The player needn't take a step */
    meet(d, then) {
      const m = owner(this.who), p = this.p; if (this.state !== 'here' || this.seat || !m) return false; const at = [m.x < p.x ? 1 : -1, m.x < p.x ? -1 : 1].map(k => [m.x + k * d, m.z]).find(s => M.free(...s) && o.passes(m.x, m.z, ...s) && Math.abs(M.height(...s) - m.y) < .12);
      if (!at) return false; p.stop(); this.pick(); this.meeting = { at, d, then, t: 0, m: [m.x, m.z] }; return true;
    }
    /* a high five with its player; false: no room for two just here */
    high(clap) { const m = owner(this.who), p = this.p; return !!m && this.meet(span(m) + span(p), () => { const at = o.clock() + 800; this.set(); G.do(m.id, 'five', at, { to: this.id }); p.do('five', at, { to: m.id }); if (clap) setTimeout(clap, 800); }); }
    get rides() { return !!this.seat; }
    /* a job for two (two3d.js): it walks to j.at, turns to j.q, puts the lantern down beside j.lamp and calls j.on once it stands there; null: done, it comes along again */
    work(j, aside) { const was = this.job; if (was === j || !j && was && was.sit) return; if (was && was.on_ && was.off) was.off(this.p); if (!j && aside && this.p && M.free(...aside)) j = { at: aside, q: this.p.q, on: () => { this.job = null; this.pick(); this.B.put(this.p.x, this.p.z, this.p.q); } }; this.job = j || null; if (!j) { if (this.p) { this.pick(); this.B.put(this.p.x, this.p.z, this.p.q); } return; } this.meeting = null; if (this.p) this.p.stop(); j.on_ = false; j.t = 0; }
    toil(dt, m) {
      const j = this.job, p = this.p, B = this.B, d = Math.hypot(j.at[0] - B.x, j.at[1] - B.z); j.t += dt; if (j.on_) return; if (j.sit && !j.up && d > .5 && j.t > 8) { /* no way there: it sits where it is */ this.job = null; if (level(p.x, p.z)) { this.set(); p.do('sit', o.clock()); p.act.what = 'sit'; this.sat = true; } return; } if (d > .09 && j.t < 9) { const far = d > .5 && !j.slide; if (far) { if (B.step(dt, m, { go: j.at, room: .4 }) === 'lost') this.hop(); } else { const k = Math.min(1, dt * 1.5 / d); B.vx = (j.at[0] - B.x) * k / dt; B.vz = (j.at[1] - B.z) * k / dt; B.x += (j.at[0] - B.x) * k; B.z += (j.at[1] - B.z) * k; } return; }
      B.x = j.at[0]; B.z = j.at[1]; B.vx = B.vz = 0; B.going = false; B.q += turn(B.q, j.q) * (1 - Math.exp(-dt * 9)); if (Math.abs(turn(B.q, j.q)) < .25 || o.calm) { if (j.sit && p.going) return; B.q = j.q; if (j.lamp) this.down = [j.lamp[0], M.height(...j.lamp) + .296, j.lamp[1]]; if (j.then) { j.at = j.then; j.then = null; j.slide = true; j.t = 0; return; } j.on_ = true; j.on(p); }
    }
    /* stays where it is for a while */
    stay(ms) { this.held = o.clock() + ms; }
    heed(on) { this.heeds = !!on; this.stay(on ? 36e5 : 0); }
    go() { if (this.state === 'gone') return; const p = this.p; this.state = 'gone'; if (p) { burst(p.x + p.ax, p.z + p.az, p.y); if (this.seat && R) R.along(this.who === 'me' ? G.me && G.me.id : this.who, null); G.leave(this.id); } this.lamp.end(); all.delete(this.who); }
    /* left behind, or somewhere without a way: away here and back there, with the same sparkles */
    hop() { const m = owner(this.who), p = this.p; burst(p.x, p.z, p.y); const s = this.B.spot(m, { cam: cam(m), folk: folk(m, p) }); this.B.put(s[0], s[1], Math.atan2(m.x - s[0], m.z - s[1])); p.x = s[0]; p.z = s[1]; p.y = M.height(p.x, p.z); p.vx = p.vz = 0; p.in = o.calm ? 1 : 0; p.set(); if (p.body.feet) for (const k in p.body.feet) { const f = p.body.feet[k]; f.x = p.x; f.z = p.z; f.t = 1; } burst(p.x, p.z, p.y); }
    step(dt) {
      const m = owner(this.who), p = this.p; if (!p || this.state !== 'here') return; if (!m) { this.go(); return; } this.mimic(); const oid = m.id;
      if (m.riding) { this.along(dt, m, oid); return; } if (this.seat) { this.seat = false; if (R) R.along(oid, null); this.B.put(p.x, p.z, p.q); this.wait = 0; }
      if (this.job && this.job.sit) this.yields(m); if (this.job) { this.toil(dt, m); return; }
      if (this.seen === 'sit' && !m.going && this.tried !== m.act && Math.hypot(m.x - p.x, m.z - p.z) < 6) { this.tried = m.act; const s = this.place(m); if (s) { this.beside(s); return; } if (!this.sat && level(p.x, p.z)) { p.stop(); this.set(); p.do('sit', o.clock()); this.sat = true; } }
      const q = { cam: cam(m), folk: folk(m, p), still: !!(p.act && p.act.still) || o.clock() < (this.held || 0) }; if (this.heeds && !p.act) { /* spoken to, it comes within a step and a half */ const d = Math.hypot(p.x - m.x, p.z - m.z), g = [m.x + (p.x - m.x) / d * 1.65, m.z + (p.z - m.z) / d * 1.65]; if (d > 2.1 && M.free(...g)) { q.go = g; q.still = false; } } if (this.down && !p.act && !/^(dance|cheer|pose|clap)$/.test(this.seen) && !this.sat) this.pick(); if (G.look && o.shot && o.shot()) { const y = o.shot().yaw, k = 1.6 + this.B.wide; q.go = [m.x + Math.cos(y) * k, m.z - Math.sin(y) * k]; q.still = false; if (!M.free(...q.go)) q.go = [m.x - Math.cos(y) * k, m.z + Math.sin(y) * k]; if (this.B.step(dt, m, q) === 'there') this.B.q += turn(this.B.q, y) * (1 - Math.exp(-dt * 8)); return; }
      const e = this.meeting; if (e) { e.t += dt; if (Math.hypot(m.x - e.m[0], m.z - e.m[1]) > .5 || e.t > 5) this.meeting = null; else { const r = this.B.step(dt, m, { go: e.at, room: e.d - .06, folk: q.folk }); e.near = e.near || r === 'there'; if (e.near && !p.going && !this.B.going && (e.still = (e.still || 0) + dt) > .12) { this.meeting = null; this.stay(3400); e.then(this); } return; } }
      if (p.act && p.what === 'dance') this.B.q += turn(this.B.q, m.q) * (1 - Math.exp(-dt * 7)); /* the same way round as its player */ if (this.heeds && !p.act && !this.B.going) this.B.q += turn(this.B.q, Math.atan2(m.x - p.x, m.z - p.z)) * (1 - Math.exp(-dt * 6)); /* its small window is open: it stands and looks at its player */
      if (this.rests(dt, m, p)) return; const s = this.B.step(dt, m, q); if (s === 'lost') this.hop(); this.greets(dt, p);
      /* now and then it looks where its player looks */
      this.look -= dt; this.lookAt -= dt; if (this.look < -7 && !this.B.going) { this.look = 1.6; this.lookAt = 0; } else if (this.look < -3.4 && this.look > -3.5 && !this.B.going) { this.lookAt = 2.4; const y = this.who === 'me' ? G.look.yaw + Math.PI : m.q; this.spot = V(p.x + Math.sin(y) * 14, p.y + 2.2, p.z + Math.cos(y) * 14); }
    }
    /* its player has stood still for a while: it sits down on the ground, its lantern beside it, and gets up as soon as they walk on or do something. Only where the ground is level.
       For charm alone (the owner, 28 Dec 2026: a helper never finds or hints at anything, or people would keep bots around "rather than real people") */
    rests(dt, m, p) {
      const busy = m.going || m.act && this.seen !== 'sit' || this.meeting || this.B.going || Math.hypot(m.x - p.x, m.z - p.z) > 4.5; this.idle = busy ? 0 : (this.idle || 0) + dt;
      if (this.sat) { if (!busy && p.act && p.act.what === 'sit') return true; this.sat = false; if (p.act && p.act.what === 'sit') p.stop(); this.pick(); this.stay(o.calm ? 0 : 260); return false; }
      if (this.idle < REST || p.act || p.going || !level(p.x, p.z)) return false; this.set(); p.do('sit', o.clock()); if (!p.act) { this.pick(); this.idle = 0; return false; } p.act.what = 'sit'; this.sat = true; return true;
    }
    /* a merchant it passes gets a wave, each at most once a minute */
    greets(dt, p) {
      if (!greet || p.act || !this.B.going) return; const n = o.clock(); for (const e of greet() || []) { const d = Math.hypot(e.x - p.x, e.z - p.z); if (d > 4.2 || d < .8 || n - (this.met.get(e.id) || -1e9) < 60000 || Math.abs(turn(p.q, Math.atan2(e.x - p.x, e.z - p.z))) > 1.9) continue; this.met.set(e.id, n); this.act('wave', 1700); p.act.look = () => V(e.x, M.height(e.x, e.z) + (e.tall || 1.1), e.z); return; }
    }
    /* its player rides: it walks up and takes the second place, or, when they are off already, sits in it a moment later */
    along(dt, m, oid) {
      const p = this.p; if (this.seat || !R) { if (!R) { const s = this.B.step(dt, m, { cam: cam(m), folk: [] }); if (s === 'lost') this.hop(); } return; } const r = R.room(oid); this.wait = (this.wait || 0) + dt; if (!r) { /* too fast, or no room for two just here: it runs after, and once it falls behind it is in its place with a puff, never left behind */ const x = p.x, z = p.z, y = p.y, lost = this.B.step(dt, m, { cam: cam(m) }) === 'lost'; if (lost || Math.hypot(x - m.x, z - m.z) > 7 || this.wait > 1.1 /* it is as fast as they are now, so how far behind it falls no longer says that they are off */) { this.wait = .4; if (this.sit(oid)) { burst(x, z, y); burst(m.x, m.z, m.y); } else if (lost) this.hop(); } return; }
      const s = this.B.step(dt, m, { go: [r.x, r.z] }), far = Math.hypot(p.x - m.x, p.z - m.z); if (s === 'there') { this.sit(oid); return; } if (s === 'lost' || far > 7 || this.wait > 5) { burst(p.x, p.z, p.y); this.sit(oid); burst(m.x, m.z, m.y); }
    }
    sit(oid) { if (this.down) this.pick(); this.p.stop(); if (R.along(oid, this.id) === false) return false; return this.seat = true, this.wait = 0, true; }
  }
  const qs = new THREE.Quaternion(), eu = new THREE.Euler(), REST = 11 /* seconds */, level = (x, z) => { if (M.kind && M.kind(x, z) === 'water') return false; const h = M.height(x, z); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, u = x + Math.sin(a) * .62, w = z + Math.cos(a) * .62; if (!M.free(u, w) || Math.abs(M.height(u, w) - h) > .075) return false; } return true; };

  /* ── what it says ── seldom, and only of what is really in the picture and beautiful: the thing before the camera, nothing in between, the right hour, a place
     the two have not been to. Never twice in a visit. Never while somebody is near who may be talking, while its player is busy, or in a hush */
  const DAYS = { day: k => k > .8, night: k => k < .2, dusk: k => k >= .2 && k <= .8 };
  function inView(T) {
    if (T.sky) return camUp(); for (const q of T.at) if (sees(T, q)) { seen = q; return true; } return false;
  }
  let seen = null; function sees(T, [x, y, z]) {
    const m = G.me, d = Math.hypot(x - m.x, z - m.z); if (d < T.from || d > T.to) return false; o.show(x, y, z, v); v.project(o.view); if (v.z > 1 || Math.abs(v.x) > .72 || v.y > .82 || v.y < -.6) return false;
    /* nothing in between: along the line from the eye to it */ const e = o.eye(), n = Math.min(120, Math.ceil(d / .7)); for (let i = 2; i < n - 3; i++) { const u = i / n, px = e[0] + (x - e[0]) * u, pz = e[2] + (z - e[2]) * u, py = e[1] + (y - e[1]) * u; if (Math.hypot(px - x, pz - z) < 3.4) break; if (o.tall(px, pz) > py) return false; } return true;
  }
  const camUp = () => { const e = o.eye(), a = o.aim(); return (e[1] - a[1]) / Math.max(.1, Math.hypot(e[0] - a[0], e[2] - a[2])) < .42; };
  function remark(h) {
    if (!talk || quiet || !h || h.state !== 'here' || h.seat || !W || t < nextSay || o.busy && o.busy()) return; nextSay = t + 2.5; const m = G.me, c = h.p.w.id, P = W.THINGS[o.place] || {}; if (!m || G.doing(m.id) || h.p.act) return;
    for (const p of G.people.values()) if (p && p !== m && !p.helper && Math.hypot(p.x - m.x, p.z - m.z) < 7) return;
    const L = (W.LINES[c] || []).map((l, i) => [l, c + i]).filter(([l, k]) => { const T = P[l[0]]; return T && !said.has(k) && !(T.when && !DAYS[T.when](o.day())) && !(l[3] === '!go' && o.been && o.been(T.go)) && inView(T); }); if (!L.length) return;
    const [l, k] = L[Math.floor(Math.random() * L.length)], T = P[l[0]]; said.add(k); sayAt = l[0]; nextSay = t + 55 + Math.random() * 50; const words = l[o.lang() === 'ko' ? 2 : 1], ms = 2200 + words.length * (o.lang() === 'ko' ? 105 : 62);
    h.act('talk', Math.min(2600, ms)); if (T.at) { inView(T); h.spot = V(...seen); } else h.spot = V(h.p.x - (o.C.position.x - h.p.x) * 3, h.p.y + 9, h.p.z - (o.C.position.z - h.p.z) * 3); const a = h.p.act; a.look = () => h.spot; h.lookAt = ms / 1000; o.words(h.id, words, ms);
  }

  const H = {
    all, puffs, get said() { return [...said]; }, get last() { return sayAt; },
    async call(who, a, q = {}) { const had = all.get(who); if (had) { if (had.a === a) return true; had.go(); } if (who !== 'me' && [...all.keys()].filter(k => k !== 'me').length >= most) return false; const h = new Helper(who, a); all.set(who, h); const ok = await h.come(q.quiet); if (!ok) { if (all.get(who) === h) all.delete(who); h.lamp.end(); } else if (who === 'me' && !q.quiet && W) { const l = W.HELLO[h.p.w.id]; nextSay = t + 16; if (l) setTimeout(() => { if (all.get(who) === h && h.state === 'here') o.words(h.id, l[o.lang() === 'ko' ? 1 : 0], 2600); }, 700); } return ok; },
    send(who) { const h = all.get(who); if (!h) return false; if (who === 'me' && o.sound) o.sound('go'); if (!h.p) { h.state = 'gone'; all.delete(who); return true; } h.go(); return true; },
    with(who) { const h = all.get(who); return h && h.p ? h.id : ''; }, avatar(who) { const h = all.get(who); return h ? h.a : ''; }, ownerOf(id) { for (const h of all.values()) if (h.id === id) return h.who; return ''; },
    /* the end of the bench for its player, away from it, so that both fit; without a helper: the middle */
    place(b) { const h = all.get('me'), m = G.me; if (!h || !h.p || h.state !== 'here' || !m || Math.hypot(h.p.x - m.x, h.p.z - m.z) > 6) return [b.at[0] + Math.sin(b.q) * BACK, b.at[1] + Math.cos(b.q) * BACK]; const c = Math.cos(b.q), n = Math.sin(b.q), k = (h.p.x - m.x) * c - (h.p.z - m.z) * n > 0 ? -1 : 1, e = k * aside(m, h.p) / 2; return [b.at[0] + c * e + n * BACK, b.at[1] - n * e + c * BACK]; },
    step(dt) { if (dead) return; t += dt; for (const h of [...all.values()]) h.step(dt); remark(all.get('me')); }, hush(on) { quiet = Math.max(0, quiet + (on ? 1 : -1)); }, talk(on) { talk = !!on; },
    draw(dt) { if (dead) return; for (const h of all.values()) if (h.p && h.state === 'here') h.swing(dt); for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.step(dt); if (p.done) { p.end(); puffs.splice(i, 1); } } },
    rides(r) { R = r; }, /* f() → [{ id, x, z, tall }]: the merchants who stand here now */ greets(f) { greet = f; }, busy: () => puffs.length > 0, say(words, ms) { const h = all.get('me'); if (h && h.p) o.words(h.id, words, ms || 3000); },
    end() { dead = true; for (const h of [...all.values()]) { h.state = 'gone'; h.lamp.end(); G.leave(h.id); } all.clear(); for (const p of puffs) p.end(); puffs.length = 0; }
  };
  return H;
}
