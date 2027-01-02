/* house3d.js — v2.279.0 · My house in 3D: the garage of this character, the character, and what they ride.
   house.js decides what is shown; this only draws it.
     const H = await open(canvas, { id: 'koala', calm, lite })
     H.show({ ride: 'glider' or 'car', look, close })   something else to ride, another colour, closer to the character
     H.show({ ..., home: [['cloud'], ['bath', -268, -25, 45]], fresh: 'bath', at: 'bath' })   what stands in the garage (furnish3d.js), what of it is new, and which piece to look at:
                                                      '' the whole room. With at, a finger looks round the room instead of turning the plate
     H.size(w, h, free)   the canvas, and the part of it nothing lies over: { l, t, r, b } from its edges. The room fills all of it, whoever stands in it keeps to the free part
     H.react('happy')   H.end()
     H.take()   the picture as it is now and how all of it stands, for the next page: open(canvas, { ..., from: () => that }) or H.begin(that) goes on from there (garage-room.js)
     await H.arrange(told)   the pieces can be moved now (arrange3d.js); what comes back moves them; H.arrange(null) ends it
     H.wander.on(true)  .turn(dx, dy)  .zoom(k)  .on(false)   looking round the whole room (look-around.js); o.looked: they did
     H.wander.aimed(x, y)   what can be used at that point of the window (without x: in the middle): { kind: 'thing', 'ride' or 'who', key, far } or null    .press(x, y)   and use it
     .told = f   told of whatever was used    .more(f)   somebody else to point at: f(ray) gives { kind, key, name, far, use, tag } or null (tag: where the name stands on the window, over a head) (a friend who came by)
     .from(eye, to, soft)   .pose(name)   the camera where a photo was taken, and a pose for one (photo3d.js); .stands: they are on their own two feet, so that they can pose    H.snap(part, wide)   the photo itself
     H.stage()   H.act(f)   all that stands here, and somebody else moving it: the show for something new and the silly poses (house-show3d.js)
   Nothing here knows about shells or accounts. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { home, yard } from './homes3d.js';
import { VEHICLES, mount } from './vehicles3d.js';
import { model, COAT } from './models3d.js?v=2.1163.0';
import { shaded } from './ownshade.js';
import { spotOf, furnish } from './furnish3d.js';
import { KEEP } from './room-map.js';
import { loadCharacter, AVATAR_TO_CHARACTER } from './characters3d.js';

const V = (() => { try { return new URL(import.meta.url).search; } catch (e) { return ''; } })();
/* the colours of each character's own car, for everything else they ride */
const TINT = { finn: ['#2FA8EC', '#1874B4', '#ffffff'], wommy: ['#3f7d3a', '#8A5530', '#f1e3c8'], lumi: ['#27b3a6', '#16756d', '#ff8fa9'], koki: ['#2D92CE', '#1b5f8c', '#FEE23D'], koda: ['#7aa37a', '#4d6e4b', '#E8E8E8'], roo: ['#c8552b', '#7a3218', '#f2c230'], wally: ['#e2a33b', '#8a5a1e', '#F8EDE2'], maggie: ['#c22f2a', '#1F2226', '#F7F7F0'], paddy: ['#3b7fa6', '#6b4a2f', '#f2c230'], kiki: ['#A0522D', '#5e2f17', '#7db4ea'] };
const AVATAR = Object.fromEntries(Object.entries(AVATAR_TO_CHARACTER).map(([a, c]) => [c, a]));
/* where the camera stands: how wide and tall it must see, and what it looks at */
const SHOT = { ride: { cx: .15, cy: 1.62, wide: 5.0, tall: 5.1 }, car: { cx: -.05, cy: 1.34, wide: 5.9, tall: 4.4 }, own: { cx: -.42, cy: 1.36, wide: 6.6, tall: 4.6 }, close: { cx: -1.35, cy: 1.36, wide: 3.1, tall: 3.4 }, low: { cx: -1.35, cy: .93, wide: 3.1, tall: 3.5 } }; // low: what is worn on the body, clear of the buttons in the picture
/* and for each place of the garage: yaw turns the eye round the room, to the left wall */
const LOOK = { '': { cx: -.55, cy: 1.62, wide: 6.6, tall: 4.7, yaw: .16 }, rug: { cx: -1.35, cy: .55, wide: 4.5, tall: 4.1, yaw: .12 }, seat: { cx: -2.15, cy: 1.22, wide: 4.2, tall: 3.8, yaw: .34 }, corner: { cx: -2.0, cy: 1.3, wide: 4.0, tall: 3.4, yaw: .10 }, wall: { cx: -2.7, cy: 2.0, wide: 3.7, tall: 3.1, yaw: .42 },
  arrange: { cx: -.95, cy: 1.35, wide: 6.4, tall: 4.6, yaw: .16, high: 1.7 }, shelf: { cx: -2.3, cy: 1.8, wide: 3.7, tall: 3.1, yaw: .02 }, table: { cx: -2.6, cy: .95, wide: 3.0, tall: 2.5, yaw: .30 }, lamp: { cx: -2.4, cy: 2.35, wide: 4.2, tall: 3.4, yaw: .16 }, door: { cx: -.1, cy: 2.2, wide: 5.6, tall: 3.8, yaw: .04 } }, ROUND = .44;
/* a piece that somebody put elsewhere is looked at there */
const lookAt = (F, name) => { const t = F.here[name]; if (!t || !LOOK[t.place]) return LOOK['']; const L = LOOK[t.place]; if (!t.at) return L; const u = F.usual(name), k = t.kind === 'wall' || t.kind === 'garland', w = t.pos.q > .1 ? 0 : t.pos.q < -.1 ? 2 : 1;
  return k ? { ...L, cx: t.pos.x + [.7, 0, -.7][w], cy: Math.max(1.5, L.cy + t.pos.y - u.y), yaw: [.42, 0, -.3][w] } : { ...L, cx: Math.min(1.9, Math.max(-2.6, L.cx + t.pos.x - u.x)), wide: L.wide * (1 + Math.max(0, t.pos.z - u.z) * .06), yaw: Math.min(.4, Math.max(-.25, L.yaw - (t.pos.x - u.x) * .12)) }; };
const cars = async () => { window.__raceCarsOnly = true; await import('./race3d.js' + V); return window.Race3D; };
const SOFT = 12000;      // as long as a chip may take over something new, while all that is there goes on; shown sooner, it holds the whole page until it is done
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), casts = o => o.traverse(m => { if (m.isMesh && !m.isInstancedMesh && !m.material.transparent) m.castShadow = true; });

/* a vehicle standing on the plate, and how high it floats */
async function vehicle(ride, id, paint) {
  const g = new THREE.Group(); let v = null;
  if (ride === 'car' || !VEHICLES[ride]) { const R3 = await cars(); await R3.built(AVATAR[id]); const c = R3.parked(AVATAR[id], '', true, paint); g.add(c); g.scale.setScalar(.84); }
  else { await model(ride).catch(() => {}); const t = paint || TINT[id]; v = VEHICLES[ride].make({ main: t[0], dark: t[1], trim: t[2] }); g.add(v.root); g.scale.setScalar(.94); }
  g.position.y = .1 + (v && v.fly || 0) * .94; casts(g); return { g, v, ride };
}
shaded(COAT);      // whoever walks past their vehicle darkens it too
export async function open(canvas, o) {
  const id = AVATAR_TO_CHARACTER[o.id] || o.id, R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!o.still, powerPreference: 'low-power' }); R.debug.checkShaderErrors = false;      // four questions to the chip for each material, and the page waits for every answer
  let room; try { room = await home(AVATAR[id], o); } catch (e) { R.dispose(); window.TPGL.free(R); throw e; }
  R.shadowMap.enabled = !o.lite; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(30, 1, .1, 160); S.background = new THREE.Color(room.out.sky[0]); S.add(room.group);
  const apron = room.out.ground;   // the ground goes on towards whoever looks in, and all round
  const amb = new THREE.HemisphereLight('#fff8ee', '#c9b8a4', 1.55); S.add(amb); const d = new THREE.DirectionalLight('#fff3dc', 2.1); d.position.set(-3.5, 7.5, 6.5); d.target.position.set(0, 0, -1); S.add(d, d.target);
  if (!o.lite) { d.castShadow = true; d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -5, right: 5, top: 5, bottom: -4, near: 1, far: 20 }); d.shadow.bias = -.0012; d.shadow.normalBias = .03; d.shadow.radius = 5; }
  const plate = room.plate, rug = room.rug, had = new Map(), aside = room.aside = id === 'maggie' ? .3 : id === 'kiki' ? .15 : 0, things = furnish(S, room, { id: o.id, calm: o.calm, ready: (g, gone) => who && window.TPGL.ready ? window.TPGL.ready(R, g, C, S, SOFT, gone) : null }); let round = 0, roundTo = 0, near = 0, sat = false;   // where a finger has turned the eye, and how close
  rug.position.x -= aside;   // a wing held out stays clear of the car as it turns
  /* depth: a soft spot under the feet and under what stands on the plate; the lamp's own shadow alone leaves them floating */
  const feet = o.lite ? null : spotOf(1.15, .8, .8), under = o.lite ? null : spotOf(1, 1, .85), WIDE = { car: [3.5, 2.5], skateboard: [2.0, .8], hoverboard: [2.0, 1.0], motorbike: [2.7, .95] }; if (feet) { feet.position.y = .034; under.position.y = .116; S.add(feet); plate.add(under); }
  const ground = () => { if (!feet) return; feet.visible = !act && !!who && !spin && !sat && who.root.visible && !(legs && legs.inside); if (feet.visible) feet.position.set(who.root.position.x - .02, .034, who.root.position.z + .04); const w = car && (WIDE[car.ride] || (car.v ? null : WIDE.car)); under.visible = !!w && !act; if (w) under.scale.set(w[0], 1, w[1]); };
  let who = null, dressed = '', car = null, spin = null, want = null, turn = 0, turnTo = 0, spun = 0, cam = null, camTo = SHOT.car, W = 0, H = 0, dead = false, at = 0, last = 0, raf = 0, busy = Promise.resolve(), seq = 0, drag = null, moved = 0, act = null;

  /* Every foot stands ON what lies there (the owner, 26 Dec 2026: "1 foot is clipping through the cloud rug. How can we prevent this from
     happening moving forward?"). The whole body goes up by the highest ground under it, and a foot beside the rug's edge reaches down to
     its own. Once a frame, after the character has moved, whatever moved it: rest, poses, jumps, the show (house-show3d.js calls it too) */
  const BARE = .02, p = new THREE.Vector3(), qi = new THREE.Quaternion(); let risen = 0;
  const soles = w => { if (w.soles) return w.soles; const G = w.mesh.geometry, P = G.attributes.position, I = G.attributes.skinIndex, K = G.attributes.skinWeight, N = w.skeleton.bones.map(b => (/^(?:leg2?|foot)([LR])$/.exec(b.name) || [])[1] || 'M'), by = { L: [], R: [], M: [] }; let low = 9; for (let i = 0; i < P.count; i++) low = Math.min(low, P.getY(i));
    for (let i = 0; i < P.count; i++) if (P.getY(i) < low + .09) { let k = 0; for (let j = 1; j < 4; j++) if (K.getComponent(i, j) > K.getComponent(i, k)) k = j; by[N[I.getComponent(i, k)]].push(i); }
    const low1 = (L, c, z, k) => L.reduce((a, b) => P.getX(b) * c + P.getZ(b) * z - P.getY(b) * k > P.getX(a) * c + P.getZ(a) * z - P.getY(a) * k ? b : a);      // what comes down first when the body leans that way, a little, more, a lot
    const far = L => [...new Set([.4, 1.6, 5].flatMap(k => [...Array(10)].map((x, n) => low1(L, Math.cos(n * Math.PI / 5), Math.sin(n * Math.PI / 5), k))).concat(L.filter((x, n) => n % Math.max(1, L.length / 6 | 0) === 0)))];
    return w.soles = Object.entries(by).filter(e => e[1].length > 3).map(([k, L]) => [k, far(L)]); };
  const settle = digs => {
    risen = 0; if (!who || who.knelt) return;      // down in the knees on a board, the soles are already planted on the deck (characters3d.js, kneel)
    const B = who.bones, at0 = who.stood = who.stood || { x: B.root.position.x, z: B.root.position.z, L: B.footL && B.footL.position.y, R: B.footR && B.footR.position.y }; B.root.position.x = at0.x; B.root.position.z = at0.z; for (const k of ['L', 'R']) if (B['foot' + k]) B['foot' + k].position.y = at0[k];
    if (sat && !digs) { const s = things.sits && things.sits.thing; if (!s || who.root.parent !== S) return; who.root.updateMatrixWorld(true); let up = 0;      // its feet lie on the cushion, whoever's legs are too short to hang down
      for (const [k, I] of soles(who)) if (k !== 'M') { let d = 0; for (const i of I) { who.mesh.getVertexPosition(i, p); p.applyMatrix4(who.mesh.matrixWorld); d += things.floor(p.x, p.z, 'seat') - p.y; } up = Math.max(up, d / I.length - .02); }
      if (up > 0) { p.set(0, Math.min(.17, up) / who.root.scale.y, 0).applyQuaternion(qi.copy(who.root.quaternion).invert()); B.root.position.add(p); } return; }
    if (digs || spin || sat || !things.root.visible || who.root.parent !== S) return; who.root.updateMatrixWorld(true); let top = 0, deep = 0; const L = soles(who).map(([k, I]) => { let h = 0; for (const i of I) { who.mesh.getVertexPosition(i, p); p.applyMatrix4(who.mesh.matrixWorld); const y = things.floor(p.x, p.z); h = Math.max(h, y); deep = Math.max(deep, y + .004 - p.y); } top = Math.max(top, h); return [k, h]; });
    risen = Math.max(0, top - BARE + .004, deep); /* deep: somebody who leans, turns or bows would press a toe into the ground */ const s = who.root.scale.y; if (risen) { p.set(0, risen / s, 0).applyQuaternion(qi.copy(who.root.quaternion).invert()); B.root.position.add(p); }
    for (const [k, h] of L) if (B['foot' + k] && top - h > .003) B['foot' + k].position.y -= Math.min(.07, top - Math.max(h, BARE - .004)) / s;
    if (feet) feet.position.y = .034 + Math.max(0, top - BARE + .004);
  };
  const standing = () => { const B = who.bones, a = who.stood; if (a) for (const k of ['L', 'R']) if (B['foot' + k]) B['foot' + k].position.y = a[k]; if (a) { B.root.position.x = a.x; B.root.position.z = a.z; } };      // who walks sets their own feet down (walk3d.js)
  const usual = kind => { const t = things.of(kind); return !!t && !t.at; }, arranged = () => Object.values(things.here).some(t => t.at);      // usual: that kind stands where it always stood
  /* The owner, 26 Dec 2026: "should the avatar be looking forward at the user instead of in another direction?" Whoever stands turns
     most of the way to the eye that looks in, whoever rides turns the head, and the plate is turned so that this is easy. Now and
     then a short glance aside, then back; with little motion simply at the eye */
  let spots = null; const spot = () => ({ w: [who.root.position.x, who.root.position.z], p: [plate.position.x, plate.position.z] }), stood = a => { if (!spin && !sat) { who.root.position.x = a.w[0]; who.root.position.z = a.w[1]; if (rug && rug.visible) { rug.position.x = a.w[0] - .05; rug.position.z = a.w[1] - .1; } } plate.position.x = a.p[0]; plate.position.z = a.p[1]; }, shift = from => { if (o.calm || !from) return; const to = spot(); if (Math.abs(to.w[0] - from.w[0]) + Math.abs(to.p[0] - from.p[0]) < .01) return; spots = { to, now: from }; stood(from); };
  const narrow = () => W > 0 && (W - freeTo.l - freeTo.r) / (H - freeTo.t - freeTo.b) < .82;
  let posing = false; const aside_ = new THREE.Vector3(), facing = () => who && cam ? clamp(Math.atan2(C.position.x - who.root.position.x, C.position.z - who.root.position.z) * .8, -.5, .7) : .2;
  const glance = now => { aside_.copy(C.position); if (o.calm || posing) return aside_; const n = Math.floor(now / 11), u = now - n * 11 - 5.5 - (n * 37 % 10) * .3; if (u > 0 && u < 1.1) { const s = n % 2 ? 1 : -1, d = aside_.distanceTo(who.root.position) * .42; aside_.x += s * d; aside_.y += (n % 3 - 1) * d * .3; } return aside_; };
  const place = (afoot, same) => { spots = null; /* same: as in a wide window whatever this one is, because friends on other devices stand in the same room (visit-live.js) */ const inside = !!legs && legs.inside; if (inside) afoot = true; // the character on what they try, or beside their own car (afoot: beside this one too)
    if (!who || !car) return;
    if (spin) { spin.parent.removeFromParent(); spin = null; } const close_ = !same && narrow() && want.at === undefined && !want.close && !things.rug && !things.of('corner') && !things.of('seat') && !want.arrange && !arranged();      // in a tall, narrow window they stand closer together, so that both are large (v2.556.0)
    who.root.removeFromParent();
    const riding = !!(car.v && !want.close && want.at === undefined && !afoot), sits = want.at !== undefined && !want.arrange && !afoot && things.sits;
    if (riding) { const m = mount(car.v, who); spin = m.spin; car.v.root.add(m.g); spin.rotation.set(0, car.v.seat.stand ? 0 : -(car.v.seat.turn || 0) * .75, car.v.seat.lean || 0); who.express('happy', { instant: true }); }
    else if (sits) { const s = sits, k = 1.02 * s.k / 1.5; who.hold(null); S.add(who.root); who.root.scale.setScalar(k); who.root.position.copy(s.at).y -= (who.info.sitDrop ?? .16) * k * .55; who.root.rotation.set(0, s.q, 0); who.pose('sit', { instant: true }); who.express('happy', { instant: true }); }
    else { who.hold(null); S.add(who.root); who.root.scale.setScalar(1.02); if (want.arrange) who.root.position.set(.16, .11, 1.14); else if (arranged()) who.root.position.set(KEEP.stand[0] - aside, .02, KEEP.stand[1]); else if (usual('corner') || id === 'paddy' && usual('seat')) who.root.position.set(-1.12 - aside, .02, 1.12); else if (close_) who.root.position.set(-.72 - aside * .5, .02, 1.42); else who.root.position.set(-1.5 - aside, .02, .95); /* before the car while the garage is being arranged, out of the way; a step aside for what stands in the corner; a wide tail needs the room beside a beanbag too */ who.root.rotation.set(0, facing_(), 0); who.pose(want.close || want.arrange ? 'stand' : 'present', { instant: true }); who.express('smile', { instant: true }); }
    plate.position.set(riding ? .2 : close_ ? .62 : 1.12, 0, riding ? .35 : close_ ? -.55 : -.35); if (rug) { rug.visible = !riding && !things.rug; const mine = want.arrange || arranged(); rug.position.set(mine ? KEEP.stand[0] - aside - .05 : close_ ? -.77 - aside * .5 : -1.55 - aside, rug.position.y, mine ? KEEP.stand[1] - .1 : close_ ? 1.32 : .85); } things.root.visible = true; sat = !!sits; camTo = { yaw: 0, high: 0, ...(want.arrange ? LOOK.arrange : want.at !== undefined ? (things.here[want.at] && !things.here[want.at].at && things.here[want.at].place === 'wall' && id === 'koda' ? LOOK.shelf : lookAt(things, want.at)) : want.close ? want.low ? SHOT.low : SHOT.close : riding ? SHOT.ride : Object.keys(things.here).length > 1 ? SHOT.own : SHOT.car) }; turnTo = riding && !car.v.seat.stand ? -.95 : close_ && !riding ? -1.02 : -.62;
    car.g.position.y = car.v && !riding ? (car.ride === 'hoverboard' ? .34 : .1) : .1 + (car.v && car.v.fly || 0) * .94; car.y = car.g.position.y; car.g.rotation.z = 0; jig = 0; stale = true; if (!cam) { cam = { ...camTo }; turn = turnTo; } if (same) plate.rotation.y = turn = turnTo; if (inside) { who.pose('stand', { instant: true }); plate.rotation.y = turn = turnTo; legs.again(); }
  };
  const shed = () => { for (const [k, c] of had) if (c !== car) { had.delete(k); if (c.v && c.v.dispose) c.v.dispose(); break; } };   // tried on many colours: the oldest goes
  /* What friends left on the walls (stickers3d.js, v2.697.0): w.stuck { list, art, fresh, ver }, w.gaze: the eye goes to that wall, '' all of it, a key: close before that one */
  let stuck = null, gz = 0, slide = null; const gazeAt = new THREE.Vector3(), gazeTo = new THREE.Vector3();
  const stick = async q => { if (!stuck) { const { stickers } = await import('./stickers3d.js'); if (dead || stuck) return; stuck = stickers(S, room, { id: o.id, things, calm: o.calm }); } const is = q.ver + JSON.stringify(q.list); if (stuck.was === is) return; const old = stuck.was !== undefined; await stuck.set(q.list, q.art, old && q.fresh, q.ver); stuck.was = is; };
  const gazing = () => !!(stuck && want && want.gaze !== undefined && !act && !tour);
  /* where it stands to look: square before one of them, or as far back as all of them need */
  const seesAll = (p, v, vf) => { const f = v.c.clone().sub(p).normalize(), r = new THREE.Vector3().crossVectors(f, C.up).normalize(), u = new THREE.Vector3().crossVectors(r, f), e = new THREE.Vector3(); return v.all.every(m => { e.copy(m).sub(p); const z = e.dot(f); return z > .5 && (Math.abs(e.dot(r)) + .3) / z < vf * C.aspect && (Math.abs(e.dot(u)) + .3) / z < vf; }); };
  const lookout = (v, vf) => { const p = v.c.clone(), d = clamp(v.r / (vf * Math.min(1, C.aspect)) * (v.one ? 2 : 1.1), 1.5, 10.5), n = new THREE.Vector3(), front = new THREE.Vector3(0, 0, 1);
    const stand_ = far => { p.copy(v.c).addScaledVector(n, far); p.y += v.one ? .05 : .05 * far; if (p.z < 2.1) p.x = clamp(p.x, -3.1, 3.1); };
    /* on two walls that face each other there is no straight before them: then it turns towards the open side, and steps back until all are seen */
    for (const turn of v.all && !v.one ? [0, .35, .7, 1] : [0]) for (let far = d; ; far = Math.min(10.5, far + .5)) { n.copy(v.n).lerp(front, turn).normalize(); stand_(far); if (v.one || !v.all || seesAll(p, v, vf)) return p; if (far >= 10.5) break; } return p; };
  const gazeSet = (now, dt) => { if (!stuck) return; if (gazing() && !slide) { const v = stuck.view(want.gaze), p = lookout(v, Math.tan(C.fov * Math.PI / 360)); if (gz === 0 || now) { gazeAt.copy(p); gazeTo.copy(v.c); } else { const k = 1 - Math.exp(-dt * 6); gazeAt.lerp(p, k); gazeTo.lerp(v.c, k); } }
    const on = gazing(); if (on ? gz < 1 : gz > 0) gz = o.calm ? +on : clamp(gz + (on ? dt : -dt) / .7, 0, 1); stuck.lit(on ? want.gaze : ''); stuck.update(dt); if (who && !act) who.root.visible = gz < .35; };
  const show = w => busy = busy.then(async () => {
    if (dead) return; const n = ++seq, look = w.look || {}, dress = JSON.stringify([look.col || '', look.eye || '', look.acc || 0, look.off || '', look.skin || '']);
    const is = w.ride + '|' + (w.paint || ''); if (!had.has(is)) { if (had.size > 11) shed(); had.set(is, await vehicle(w.ride, id, w.paint)); } if (dead) return;
    let c = who; if (!who || dressed !== dress) { c = await loadCharacter(id, { detail: o.lite ? 'light' : 'full', shadows: !o.lite, seed: 'me', calm: o.calm, look }); if (dead) { c.dispose(); return; }
      if (who && c.coat && c.coat.stale) { c.coat.easy = true; for (let i = 0; i < 600 && c.coat.stale && !dead; i++) { c.coat.fit(); await new Promise(go => setTimeout(go, 0)); } c.coat.easy = false; } /* the fur laid flat under what is new, a little at a time, while the old one still stands there (v2.1163.0) */ }
    if (JSON.stringify(w.home || 0) !== things.was) { things.was = JSON.stringify(w.home || 0); await things.set(w.home || {}, things.shown && w.fresh); things.shown = true; if (dead) return; if (stuck) stuck.was = ''; }
    if (w.stuck && (stuck || w.stuck.list.length || w.gaze !== undefined)) await stick(w.stuck); if (dead) return;
    /* what is new comes in once the chip has it: until then the picture, or whoever stands there, stays, and the page never waits (TPGL.ready) */
    const next = had.get(is), ready = window.TPGL.ready; if (ready) {
      if (!who) { S.add(c.root); plate.add(next.g); lens(); await ready(R, S, C, null, 6000, () => dead); next.g.removeFromParent(); c.root.removeFromParent(); }
      else { if (c !== who) await ready(R, c.root, C, S, SOFT, () => dead); if (next !== car) await ready(R, next.g, C, S, SOFT, () => dead); }
      if (dead) { if (c !== who) c.dispose(); return; }
    }
    things.seat(w.at); if (want && want.at !== w.at) roundTo = near = 0; want = w; const now = had.get(is); if (car !== now) { const other = !car || car.ride !== w.ride; if (car) car.g.removeFromParent(); car = now; plate.add(car.g); if (other) spun = o.calm ? 0 : -1.1; }
    if (c !== who) { const old = who; if (spin) { spin.parent.removeFromParent(); spin = null; } who = c; dressed = dress; place(); if (old) old.dispose(); } else place();
    const f = o.from && o.from(); o.from = null; if (f) begin(f);
  }).catch(e => { if (!who) throw e; console.warn('house3d', e); });

  /* The page before this one showed the same room (garage-room.js): camera, plate, clock and character begin where they stood there, and go
     to their own places from there */
  const begin = f => { cam = { ...cam, ...f.cam, high: 0 }; turn = f.plate; spun = moved = 0; round = f.round; near = f.near; fit = { ...f.fit }; goal = fit; first = false; at = f.at; if (f.dots > dots) { dots = f.dots; R.setPixelRatio(sharp()); R.setSize(W, H, false); } who.goOn(f.who); if (f.spots) shift(f.spots); free = { ...freeTo }; glide = f.way ? { t: 0, free: { ...free }, eye: new THREE.Vector3().fromArray(f.way.eye), to: new THREE.Vector3().fromArray(f.way.to), sent: { ...freeTo } } : null; held = 1.5; frame(); };      // way: it was still on its way there when somebody went on
  const take = (seen = true) => { if (!W || !who || !car || !cam || act || party > 0 || mix > 0 || gz > 0) return null; return { pic: seen ? shot(1600, .9) : '', id: o.id, free: { ...free }, cam: { ...cam }, plate: plate.rotation.y, round, near, fit: { ...fit }, at, dots, spots: spin || sat ? null : spot(), way: glide ? { eye: C.position.toArray(), to: seenAt.toArray() } : null, who: who.goesOn() }; };
  let sided = 0; const facing_ = () => facing() * (1 - sided) - .95 * sided;      // side: what sits beside the head comes into sight
  let party = 0;   // something new: the camera comes round it once, low and close
  /* Looking round (v2.556.0, look-around.js; the owner, 26 Dec 2026: "a way to look at the room more would be nice!"): the eye goes round the middle of
     the room, comes closer to what is under the finger, and stays where the home was painted for it: never behind a wall, never inside anybody */
  const MIDDLE = new THREE.Vector3(0, 1.45, .1), TURN = room.wide ? 1.2 : .52, NEAR = 3.1; let tour = null, mix = 0; const seenAt = new THREE.Vector3(), eyeAt = new THREE.Vector3(), headAt = new THREE.Vector3();
  const farthest = () => { const vf = Math.tan(C.fov * Math.PI / 360); return clamp(Math.max(4.6 / (vf * C.aspect), 3.3 / vf), 9, 19); };
  const tourist = vf => {
    const T = tour || tourist.last; if (!T) return; const m = mix * mix * (3 - 2 * mix), a = T.yaw, b = T.pitch; tourist.last = T;
    eyeAt.set(T.at.x + Math.sin(a) * Math.cos(b) * T.d, T.at.y + Math.sin(b) * T.d, T.at.z + Math.cos(a) * Math.cos(b) * T.d); eyeAt.y = Math.max(.45, eyeAt.y); eyeAt.z = Math.max(1.3, eyeAt.z);
    if (who) { headAt.setFromMatrixPosition(who.bones.head.matrixWorld); const far = eyeAt.distanceTo(headAt); if (far < 1.7) eyeAt.sub(headAt).setLength(1.7).add(headAt); }
    C.position.lerp(eyeAt, m); seenAt.lerp(T.at, m); C.lookAt(seenAt);
  };
  /* What can be used, in the garage of somebody who looks round (aim.js; the owner, 28 Dec 2026: "they'll need like a crosshair ... so that they know what
     they're tapping on"): the furnishings, the vehicle, whoever stands there, and whom other parts add. The nearest counts, from within a few steps
     while they walk, and never through a wall */
  const REACH = 7.5, others = [], q3 = new THREE.Vector3(); let jig = 0;
  const rayTo = (x, y) => { if (x !== undefined) return rayAt(x, y); const b = canvas.getBoundingClientRect(); return rayAt(b.left + b.width / 2, b.top + b.height / 2); };
  /* where a name stands over somebody's head, on the window: never on their face. Crest, ears and hat are measured once */
  const over = w => { if (w.crown === undefined) { const v = new THREE.Vector3(), P = w.mesh.geometry.attributes.position; q3.setFromMatrixPosition(w.bones.head.matrixWorld); let top = 0; for (let i = 0; i < P.count; i += 5) { w.mesh.getVertexPosition(i, v); v.applyMatrix4(w.mesh.matrixWorld); if (Math.hypot(v.x - q3.x, v.z - q3.z) < .4) top = Math.max(top, v.y - q3.y); } w.crown = top / w.root.getWorldScale(v).y; } q3.setFromMatrixPosition(w.bones.head.matrixWorld); q3.y += w.crown * w.root.getWorldScale(new THREE.Vector3()).y + .06; q3.project(C); const b = canvas.getBoundingClientRect(); return [b.left + (q3.x + 1) / 2 * b.width, b.top + (1 - q3.y) / 2 * b.height]; };
  const them = ray => { if (legs && legs.inside) return null; let far = 1e9; for (const b of who.skeleton.bones) { const r = b.name === 'head' ? .36 : .17; q3.setFromMatrixPosition(b.matrixWorld); if (b.name === 'head') q3.y += .2; if (ray.ray.distanceSqToPoint(q3) < r * r) far = Math.min(far, q3.distanceTo(ray.ray.origin) - r); } return far < 1e9 ? { kind: 'who', key: o.id, far, tag: over(who) } : null; };      // a round piece at each joint, larger at the head: near enough, and nothing is asked of the skin
  /* while the vehicle bounces it is aimed at as if it stood: whoever pressed twice on something thin, a tube or a spoke, walked off instead, because it had just moved from under the circle */
  const still = f => { const g = car.g, y = g.position.y, z = g.rotation.z; if (!jig) return f(); g.position.y = car.y; g.rotation.z = 0; g.updateMatrixWorld(true); const got = f(); g.position.y = y; g.rotation.z = z; g.updateMatrixWorld(true); return got; };
  const theirs = ray => { let far = 1e9; car.g.traverseVisible(m => { for (let q = m; q && q !== car.g; q = q.parent) if (q === who.root) return; if (!m.isMesh || m.isSkinnedMesh || m === under || m.name === 'spot') return; const L = ray.intersectObject(m, false)[0]; if (L) far = Math.min(far, L.distance); }); return far < 1e9 ? { kind: 'ride', key: car.ride, far } : null; };
  const target = ray => { const inside = !!legs && legs.inside, h = things.root.visible ? things.hit(ray) : null, L = [h && { kind: 'thing', key: h.name, far: h.far }, still(() => theirs(ray)), them(ray), stuck && stuck.aimed(ray), ...others.map(f => f(ray))].filter(t => t && (!inside || t.far < REACH)).sort((a, b) => a.far - b.far), t = L[0]; if (!t) return null;
    if (inside) { ray.far = t.far - .12; let shut = false; room.group.traverseVisible(m => { if (shut || !m.isMesh || m.material.transparent) return; for (let q = m; q; q = q.parent) if (q === plate || q === things.root || q === rug) return; shut = !!ray.intersectObject(m, false)[0]; }); if (shut) return null; } return t; };
  const use = t => { if (t.use) t.use(); else if (t.kind === 'thing') things.poke(t.key); else if (t.kind === 'ride') jig = 1.1; else if (t.kind === 'stuck') stuck.nudge(t.key); else react('hello'); if (wander.told) wander.told(t); };
  /* the vehicle answers: up on its springs and down again */
  const spring = dt => { if (!jig) return; jig = Math.max(0, jig - dt); const u = 1.1 - jig, k = o.calm ? 0 : Math.exp(-u * 3.6) * (jig ? 1 : 0); car.g.position.y = car.y + Math.abs(Math.sin(u * 13)) * .075 * k; car.g.rotation.z = Math.sin(u * 13) * .028 * k; };
  const wander = { on(yes) { if (!!tour === !!yes) return; if (yes) { const d = farthest(); tour = { yaw: 0, pitch: .20, d, at: MIDDLE.clone(), to: { yaw: 0, pitch: .20, d, at: MIDDLE.clone() } }; } else { tour = null; home_(); } drag = null; fingers.clear(); if (o.calm) { mix = yes ? 1 : 0; frame(); } },
    turn(dx, dy) { if (!tour) return; const t = tour.to; t.yaw = clamp(t.yaw + dx, -TURN, TURN); t.pitch = clamp(t.pitch + dy, -.06, .62); },
    zoom(k, x = 0, y = 0) { if (!tour) return; const t = tour.to, most = farthest(), d = clamp(t.d * k, NEAR, most), vf = Math.tan(C.fov * Math.PI / 360), g = t.d - d, c = Math.cos(t.yaw), s = Math.sin(t.yaw), wide = 1 - (d - NEAR) / (most - NEAR); t.at.x += (x * vf * C.aspect * c) * g; t.at.z -= (x * vf * C.aspect * s) * g; t.at.y += y * vf * g; t.d = d;      // what is under the finger stays there
      t.at.x = clamp(t.at.x, -3.1 * wide, 3.1 * wide); t.at.y = clamp(t.at.y, MIDDLE.y - 1.0 * wide, MIDDLE.y + 1.7 * wide); t.at.z = clamp(t.at.z, -1.1 * wide, 1.0 * wide + .1); },
    /* in the eyes of whoever lives here; the parts for it come when somebody asks */
    aimed(x, y) { return who && car && !act ? target(rayTo(x, y)) : null; }, told: null, more(f) { others.push(f); return () => { const i = others.indexOf(f); if (i >= 0) others.splice(i, 1); }; },
    press(x, y) { if (!who || !car || act) return null; const ray = rayTo(x, y), t = target(ray); if (t) { use(t); return t; } if (legs && legs.inside) legs.to(ray); return null; },      // on whatever the circle lies: use it, or walk there
    /* a photo (photo3d.js): the camera exactly there, or softly back to there; and a pose for it, with the eyes on the camera until the pose is given back */
    from(eye, to, soft) { if (!tour) return; const e = new THREE.Vector3().fromArray(eye), a = new THREE.Vector3().fromArray(to), v = e.clone().sub(a), d = v.length(), g = { yaw: Math.atan2(v.x, v.z), pitch: Math.asin(clamp(v.y / d, -1, 1)), d }; Object.assign(tour.to, g); tour.to.at.copy(a); if (!soft) { Object.assign(tour, g); tour.at.copy(a); mix = 1; } },
    pose(name) { posing = !!name; if (!who || act) return; who.express(name ? 'happy' : 'smile'); if (!spin && !sat && !(legs && legs.inside)) who.pose(name && name !== 'ready' ? name : want.close || want.arrange ? 'stand' : 'present'); },
    get stands() { return !!who && !spin && !sat && !act && !(legs && legs.inside); }, walks: () => true, get legs() { return legs; },
    async walk(yes) { if (!yes) { home_(); frame(); return; } if (!legs) { const m = await import('./walk3d.js?v=2.1163.0'); legs = m.walker({ S, C, who: () => who, out: () => [who.root], land: () => room.out, calm: o.calm, sun: d.position.clone().sub(d.target.position), stepped: (out, v) => { if (v > .12 && window.TPSfx) TPSfx.play(out ? 'walkOut' : 'walk'); } }); } if (!tour || !who) return; if (spots) { stood(spots.to); spots = null; } glide = null; free = { ...freeTo }; spun = moved = 0; /* on their own feet, their vehicle beside them, whatever they rode or sat on */ place(true); who.pose('stand', { instant: true }); plate.rotation.y = turn = turnTo; legs.on(true); step(0, at); frame(); },
    get at() { return tour ? { yaw: tour.yaw, pitch: tour.pitch, d: tour.d, x: tour.at.x, y: tour.at.y, turn: TURN, most: farthest() } : null; } };
  const aim = () => { if (!glide) { aim_(); C.updateMatrixWorld(); return; } const e = glide.t * glide.t * (3 - 2 * glide.t), G = glide, mid = {}; for (const q in freeTo) mid[q] = G.free[q] + (freeTo[q] - G.free[q]) * e; free = { ...freeTo }; lens(); aim_(); if (e < 1) { free = mid; lens(); C.position.lerpVectors(G.eye, C.position, e); seenAt.lerpVectors(G.to, seenAt, e); C.lookAt(seenAt); } else glide = null; C.updateMatrixWorld(); };      // the free part changes: straight from the old view to the one that belongs to the new, no detour by the shapes between
  let legs = null; const FOV = C.fov, home_ = () => { if (!legs || !legs.inside) return; legs.on(false); if (who && car && !act) { place(); cam = { ...camTo }; plate.rotation.y = turn = turnTo; step(0, at); } };      // their own steps through it (walk3d.js)
  const aim_ = () => { if (legs && C.fov !== FOV) { C.fov = FOV; C.near = .1; C.updateProjectionMatrix(); }
    // a wide window sees no further than the walls: it comes closer, and looks a little lower
    const flat = clamp(C.aspect - 2, 0, 1) * clamp(1 - 6 * cam.yaw, 0, 1), cx = cam.cx * (1 - .5 * flat), cy = cam.cy - .24 * flat, vf = Math.tan(C.fov * Math.PI / 360), all = Math.max(cam.wide * (C.aspect < .9 ? .92 : 1) / 2 / (vf * C.aspect), cam.tall / 2 / vf), dist = Math.min(all, (6.5 + 1.9 * flat) / 2 / (vf * C.aspect)), low = (1 - dist / all) * 1.1;
    const u = 1 - party, w = party > 0 ? Math.sin(Math.PI * Math.min(1, u * 1.02)) : 0, a = clamp(cam.yaw + round, -.3, ROUND);
    const stand = (f, a, w, n) => { const r = dist * f.k * (1 - .2 * w) * (1 - .42 * n), x = cx + f.x * Math.cos(a), z = -.4 - f.x * Math.sin(a), y = f.y; C.position.set(x + Math.sin(a) * r, 1.55 + y - low * .6 + dist * .16 - .75 * w + (cam.high || 0), z + .4 + Math.cos(a) * r); seenAt.set(x, cy + y - low - .12 * w, z); C.lookAt(seenAt); };
    if (marks.length && mix < 1) fitTo(f => stand(f, a, 0, 0), vf);
    stand(fit, a + .42 * Math.sin(Math.PI * 2 * u) * w, w, near); if (mix > 0) tourist(vf); if (gz > 0) { const m = gz * gz * (3 - 2 * gz); C.position.lerp(gazeAt, m); seenAt.lerp(gazeTo, m); C.lookAt(seenAt); } if (legs) legs.apply(FOV);
  };
  /* Whoever stands there is measured, and the eye steps back or aside until all of them is in the free part, from the wheels to the
     tip of a crest, at any shape of window. In a tall one it comes closer, and they stand in the middle (v2.556.0) (the owner, 26 Dec 2026: "I can't see all of wommys face in the garage"). near: a pinch may come closer */
  let marks = [], stale = false, fit = { k: 1, x: 0, y: 0 }, goal = fit, first = true; const SIDE = .95, CREST = .93, FOOT = .95, eye = new THREE.Vector3(), face = new THREE.Vector3(0, 1.3, 0);
  const fitTo = (stand, vf) => { const f = { k: 1, x: 0, y: 0 }, tall = want.at === undefined && !want.low ? clamp((1.2 - C.aspect) / .4, 0, 1) : 0, wide = W - free.l - free.r, high = H - free.t - free.b, seen = m => { eye.copy(m).applyMatrix4(C.matrixWorldInverse); return [eye.x / -eye.z / (vf * C.aspect), eye.y / -eye.z / vf]; }; let top = CREST;
    for (let n = 0; n < 8; n++) { stand(f); C.updateMatrixWorld(); const far = C.position.distanceTo(face), L = marks.map(seen), X = L.map(p => p[0]), Y = L.map(p => p[1]), fx = seen(face)[0];
      top = CREST - Math.min(.8, 104 / high) * Math.max(clamp(1 + (2 * free.nl / wide - 1 - fx) / .2, 0, 1), clamp(1 + (fx - 1 + 2 * free.nr / wide) / .2, 0, 1));      // under the name or the shells in a corner a head stays lower
      const k = Math.max((1 - .45 * tall) / f.k, (Math.max(...X) - Math.min(...X)) / 2 / (SIDE - .07 * tall), (Math.max(...Y) - Math.min(...Y)) / (top + FOOT)), x0 = Math.min(...X) / k, x1 = Math.max(...X) / k, y0 = Math.min(...Y) / k, y1 = Math.max(...Y) / k;
      const sx = tall ? (x0 + x1) / 2 * tall : x0 < -SIDE ? x0 + SIDE : x1 > SIDE ? x1 - SIDE : 0, mid = (y0 + y1) / 2 + .10, sy = tall ? Math.max(y1 - top, Math.min(y0 + FOOT, mid * tall)) : y1 > top ? y1 - top : y0 < -FOOT ? y0 + FOOT : 0; f.k *= k; f.x += sx * far * k * vf * C.aspect; f.y += sy * far * k * vf; if (Math.abs(k - 1) < .004 && Math.abs(sx) < .004 && Math.abs(sy) < .004) break; }
    goal = f; if (first || o.calm) { fit = { ...f }; first = false; } return f; };
  const WAYS = [0, .6, -.4].flatMap(z => [...Array(16)].map((x, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8), z]));      // what is nearer the eye reaches lower
  const measure = () => { stale = false; if (spots) stood(spots.to); const t = plate.rotation.y, best = WAYS.map(() => [-1e9, null]), v = new THREE.Vector3(); plate.rotation.y = turnTo; S.updateMatrixWorld(true);
    const take = g => g.traverseVisible(m => { if (!m.isMesh || m.isInstancedMesh || m.material.transparent || !m.geometry.attributes.position) return; const P = m.geometry.attributes.position, st = Math.max(1, P.count / 700 | 0);
      for (let i = 0; i < P.count; i += st) { if (m.isSkinnedMesh) m.getVertexPosition(i, v); else v.fromBufferAttribute(P, i); v.applyMatrix4(m.matrixWorld); WAYS.forEach((w, n) => { const d = v.x * w[0] + v.y * w[1] + v.z * w[2]; if (d > best[n][0]) best[n] = [d, v.clone()]; }); } });
    take(who.root); if (!want.close && !want.at) take(car.g); marks = best.map(b => b[1]).filter(Boolean);
    /* a small table that is looked at is whole too, keepsakes above all: it stood half outside a wide window (v2.767.0) */
    const T = want.at && things.here[want.at]; if (T && T.place === 'table') { const { min: a, max: b } = T.box; for (const x of [a.x, b.x]) for (const y of [a.y, b.y]) for (const z of [a.z, b.z]) marks.push(new THREE.Vector3(x, y, z)); }
    /* a garage somebody arranged shows all that stands in it, and while it is being arranged the whole floor (v2.558.0) */
    if (want.arrange) marks.push(new THREE.Vector3(-3.3, 0, 1.9), new THREE.Vector3(-3.3, 1.1, 1.9), new THREE.Vector3(3.2, 0, 1.2)); else if (!want.close && !want.at) for (const t of Object.values(things.here)) if (t.at && t.kind !== 'lamp' && t.kind !== 'rug') { const { min: a, max: b } = t.box; for (const x of [a.x, b.x]) for (const y of [a.y, b.y]) marks.push(new THREE.Vector3(x, y, (a.z + b.z) / 2)); }
    face.set(0, .3, .1).applyMatrix4(who.bones.head.matrixWorld); plate.rotation.y = t; if (spots) stood(spots.now); S.updateMatrixWorld(true); };
  /* the whole window is the room; the shop lies over a part of it. The camera is set for the part left free, and sees on past its edges (v2.463.0) */
  const FULL = { l: 0, t: 0, r: 0, b: 0, nl: 0, nr: 0 }; let free = { ...FULL }, freeTo = FULL, framed = false, dots = 0, slow = 0, seen = 0, tired = 0, resting = false;
  const lens = () => { const w = Math.max(60, W - free.l - free.r), h = Math.max(60, H - free.t - free.b); C.aspect = w / h; if (free.l || free.t || free.r || free.b) C.setViewOffset(w, h, -free.l, -free.t, W, H); else C.clearViewOffset(); C.updateProjectionMatrix(); }, frame = () => { lens(); if (cam) aim(); };
  /* no more dots than a slow phone can paint: a full window has about three times those of the small picture it was */
  const mid = () => !!window.TPGL.eased && window.TPGL.eased() >= 2;      // Medium: fewer dots, and the shadow follows every second picture, every fourth while a piece is in the hand
  const sharp = () => Math.min(window.devicePixelRatio || 1, o.lite ? 1.5 : 2, Math.sqrt((o.lite ? (Math.min(W, H) < 500 ? 1.1e6 : 1.6e6) : mid() ? 2.4e6 : 4.2e6) / (W * H))) * (1 - .18 * dots) * (window.TPGL.dots ? window.TPGL.dots() : 1);
  const size = (w, h, f) => { if (!w || !h) return; const same = w === W && h === H, was = W ? narrow() : null; W = w; H = h; if (!same) { R.setPixelRatio(sharp()); R.setSize(w, h, false); } freeTo = { ...FULL, ...f }; if (!framed || !f || !same || o.calm) { free = { ...freeTo }; glide = null; } else if (Object.keys(freeTo).some(q => Math.abs(freeTo[q] - free[q]) > .5) && !(glide && Object.keys(freeTo).every(q => glide.sent[q] === freeTo[q]))) held = 0, glide = { t: 0, free: { ...free }, eye: C.position.clone(), to: seenAt.clone(), sent: { ...freeTo } }; framed = !!f; if (who && car && !spin && !sat && !act && !tour && narrow() !== was) { const from = spot(); place(); shift(from); step(0, at); } frame(); };
  let held = 0;      // a view taken over from the page before stays as it is until the page has come in
  let glide = null;      // the shop folds away or comes back: the eye follows
  function step(dt, now) {
    ground(); if (!who || !car || !cam || act && act(dt, now)) return; if (spots) { const g = Math.min(1, dt * 5), n = spots.now; for (const q of ['w', 'p']) for (const i of [0, 1]) n[q][i] += (spots.to[q][i] - n[q][i]) * g; if (Math.abs(n.w[0] - spots.to.w[0]) + Math.abs(n.p[0] - spots.to.p[0]) < .004) { stood(spots.to); spots = null; } else stood(n); } if (party > 0) party = Math.max(0, party - dt / 2.6);
    const k = o.calm ? 1 : Math.min(1, dt * 6); for (const q in cam) cam[q] += (camTo[q] - cam[q]) * k; round += (roundTo - round) * (o.calm ? 1 : Math.min(1, dt * 9)); if (tour ? mix < 1 : mix > 0) mix = o.calm ? +!!tour : clamp(mix + (tour ? dt : -dt) / .55, 0, 1); if (tour) { const g = o.calm ? 1 : 1 - Math.exp(-dt * 11), t = tour.to; for (const q of ['yaw', 'pitch', 'd']) tour[q] += (t[q] - tour[q]) * g; tour.at.lerp(t.at, g); } if (glide && legs && legs.inside) { glide = null; free = { ...freeTo }; } if (glide && held <= 0) glide.t = Math.min(1, glide.t + dt / .7); if (legs) legs.step(dt); spring(dt); gazeSet(o.calm, dt); aim(); things.update(dt, now);
    if (!drag) moved *= Math.pow(.02, dt * .5); if (want.at === undefined) near -= near * k; spun *= Math.pow(.01, dt); if (held <= 0) turn += (turnTo - turn) * k; plate.rotation.y = turn + spun + (want.close || want.at !== undefined ? 0 : moved);
    sided += ((want.side ? 1 : 0) - sided) * k; if (!spin && !sat && !(legs && legs.inside)) who.root.rotation.y = facing_() + (want.close ? moved : 0);
    if (!o.calm) room.live(now); who.lookAt(legs && legs.view() || moving && moving.eye() || glance(now), !want.side); if (moving) moving.step(dt); who.update(dt, now); if (legs && legs.inside) standing(); else if (!throne(dt)) settle(); if (car.v) car.v.update({ dt, t: now, v: spin ? 4 : 0, calm: !!o.calm });
    if (stale) { measure(); aim(); } const g = o.calm ? 1 : held > 0 ? 0 : Math.min(1, dt * 7); held -= dt; for (const q in fit) fit[q] += (goal[q] - fit[q]) * g;
  }
  let shown = false, glass = null, cast = 0; const draw = () => { if (!W || !who) return; if (legs) legs.print(R); if (!o.lite) { const every = mid() ? moving && moving.held() ? 4 : 2 : 1; R.shadowMap.autoUpdate = every < 2 || !!act; if (every > 1 && cast++ % every === 0) R.shadowMap.needsUpdate = true; } if (glass) glass(S, C); else R.render(S, C); };
  const loop = t => { if (dead) return; raf = requestAnimationFrame(loop); if (document.hidden || t - last < (o.lite || o.slow ? 30 : 14) || resting || window.TPGL.awake && !window.TPGL.awake(R, o.lite || o.slow ? 33 : 17)) return; const gone = t - last, dt = Math.min(.05, gone / 1000 || .016); last = t; at += dt; step(dt, at); draw(); pace(gone); };
  /* measured while it runs: under 24 pictures a second for a second and a half, and it is drawn a little coarser, twice at most */
  /* Home only (o.tired): two dozen pictures that took over a tenth of a second each, on a device that has other things to do: it stands still from then on */
  const pace = ms => { if (o.tired && !act && !tour && (tired = ms > 110 ? tired + 1 : Math.max(0, tired - 2)) > 24) { tired = 0; resting = true; o.tired(); return; } if (act || dots > 1 || ms > 400 || window.TPGL.held && window.TPGL.held()) return; seen++; if (seen < 20) return; slow = slow * .95 + ms * .05; if (seen > 60 && slow > 42) { dots++; seen = slow = 0; R.setPixelRatio(sharp()); R.setSize(W, H, false); } };
  /* a finger turns the plate; a tap on the character gets a wave */
  const fingers = new Map(), gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const spot_ = (x, y) => { const b = canvas.getBoundingClientRect(); return [(x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2]; };
  /* whoever wears the throne sits down on it after standing a while (throne3d.js, fetched only then); not beside a chair of their own, on a vehicle or close up */
  let seatOf = null; const throne = dt => { if (!(who.acc || []).some(q => /-throneseat$/.test(q.userData.key || ''))) return false; if (!seatOf) { if (seatOf === null) { seatOf = 0; import('./throne3d.js?v=2.1163.0').then(m => { seatOf = m.throneOf; }, () => {}); } return false; }
    const T = seatOf(who); if (!T) return false; T.update(dt, !spin && !sat && !act && !moving && !want.close && !want.arrange && !arranged() && !(legs && legs.inside)); return T.up; };
  let moving = null; const rayAt = (x, y) => { const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(...spot_(x, y)), C); return ray; };
  const down = e => { if (o.stuckTo && gazing() && !fingers.size) { const k = sticker(e); if (k) { slide = { k, x: e.clientX, y: e.clientY, from: stuck.at(k), at: '' }; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} return; } } if (moving && !tour && !fingers.size && moving.down(e, rayAt)) { try { canvas.setPointerCapture(e.pointerId); } catch (x) {} return; } if (moving && moving.held()) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) { drag = null; fingers.was = fingers.last = gap(); fingers.near = near; return; } drag = { r: roundTo, x: e.clientX, y: e.clientY, m: moved, t: performance.now() }; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} };
  const move = e => { if (slide) { if (!slide.on && Math.hypot(e.clientX - slide.x, e.clientY - slide.y) < 7) return; slide.on = true; const s = stuck.move(slide.k, rayAt(e.clientX, e.clientY)); if (s) slide.at = s; return; } if (moving && !tour && moving.move(e, rayAt)) return; const old = fingers.get(e.pointerId); if (old) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (tour) { if (!old) return; const size = Math.max(320, Math.min(canvas.clientWidth, canvas.clientHeight)); if (legs && legs.inside) { if (e.pointerId === [...fingers.keys()][0]) legs.look((old.x - e.clientX) / size * 2.1, (old.y - e.clientY) / size * 1.7); if (o.looked) o.looked(); return; } if (fingers.size === 2) { const [a, b] = [...fingers.values()], g = gap(); wander.zoom(fingers.last / Math.max(1, g), ...spot_((a.x + b.x) / 2, (a.y + b.y) / 2)); fingers.last = g; } else if (fingers.size === 1) wander.turn((old.x - e.clientX) / size * 1.5, (e.clientY - old.y) / size * 1.1); if (o.looked) o.looked(); return; } if (fingers.size === 2 && want && want.at !== undefined) { near = clamp(fingers.near + (gap() / fingers.was - 1) * .9, 0, 1); return; } if (!drag) return;
    if (want && want.at !== undefined) roundTo = clamp(drag.r - (e.clientX - drag.x) / Math.max(200, canvas.clientWidth) * 1.1, -.3 - camTo.yaw, ROUND - camTo.yaw); else moved = drag.m + (e.clientX - drag.x) * .011; };
  /* a sticker, unless something stands before it */
  const sticker = e => { if (!stuck || !stuck.size) return ''; const ray = rayAt(e.clientX, e.clientY), k = stuck.tap(ray); if (!k) return ''; const h = ray.intersectObjects([things.root, car.g].concat(who.root.visible ? [who.root] : []), true)[0]; return h && h.distance < stuck.dist(ray) ? '' : k; };
  const touch = e => { const k = sticker(e); return k ? 'stuck:' + k : things.tap(rayAt(e.clientX, e.clientY)); };
  const up = e => { if (slide) { const s = slide; slide = null; if (e.type !== 'pointerup') { if (s.on) stuck.back(s.k, s.from); } else if (s.on) { if (s.at && s.at !== s.from) o.stuckTo(s.k, s.at); } else if (o.touched) o.touched('stuck:' + s.k); return; } if (moving && !tour && moving.up(e)) return; const only = fingers.size === 1; fingers.delete(e.pointerId); if (moving && !tour) { if (only && drag && Math.abs(e.clientX - drag.x) < 6 && Math.abs(e.clientY - drag.y) < 6) moving.pick(''); drag = null; return; } if (drag && Math.abs(e.clientX - drag.x) < 6 && Math.abs(e.clientY - drag.y) < 6 && performance.now() - drag.t < 500 && e.type === 'pointerup') { if (tour) { wander.press(e.clientX, e.clientY); if (o.looked) o.looked(); drag = null; return; } const n = touch(e); if (n) { if (o.touched) o.touched(n); } else react('hello'); } drag = null; };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { if (!tour || legs && legs.inside) return; e.preventDefault(); wander.zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) * .0016), ...spot_(e.clientX, e.clientY)); if (o.looked) o.looked(); }, { passive: false });
  function react(kind) { if (!who || act) return; if (kind === 'got' && !o.calm) party = 1; who.express(kind === 'got' ? 'cheering' : 'laughing', { hold: 1.8 }); if (!spin && !sat) who.pose(kind === 'got' ? 'cheer' : 'wave', { hold: 1.8 }); }
  /* the room as it stands now, twice as wide as high: Home's door shows it */
  async function picture() {
    if (!W || !who || act || party > 0) return ''; draw(); const c = document.createElement('canvas'), s = canvas, k = s.width / W, x = free.l * k, y = free.t * k, sw = s.width - x - free.r * k, sh = s.height - y - free.b * k, w = Math.min(sw, sh * 2), h = w / 2; c.width = 640; c.height = 320;
    c.getContext('2d').drawImage(s, x + (sw - w) / 2, y + (sh - h) * .52, w, h, 0, 0, 640, 320);
    /* reading it back waits for all the chip still has to draw, and the page with it: so it is asked first whether it is done, and a chip that is that far behind is spared the picture (v2.1163.0) */
    const gl = R.getContext(), mark = gl.fenceSync && gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (mark) { gl.flush(); let n = 0; while (!gl.isContextLost() && gl.getSyncParameter(mark, gl.SYNC_STATUS) !== gl.SIGNALED) { if (dead || ++n > 60) return ''; await new Promise(go => setTimeout(go, 33)); } gl.deleteSync(mark); }
    return new Promise(ok => c.toBlob(b => { if (!b) return ok(''); const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => ok(''); f.readAsDataURL(b); }, 'image/jpeg', .84));      // packed on the side, the page goes on
  }
  /* the whole of it as it is just now, smaller: Home shows it until the 3D is there again */
  function shot(wide, q = .82) { if (!W || !who || act) return ''; draw(); const c = document.createElement('canvas'), k = Math.min(1, wide / canvas.width); c.width = Math.round(canvas.width * k); c.height = Math.round(canvas.height * k); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); }
  const arrange = async told => { if (moving) moving.end(); moving = null; if (!told) return null; const { arranger } = await import('./arrange3d.js'); if (dead) return null; return moving = arranger(things, { S, C, canvas, calm: !!o.calm, told, W: () => W, H: () => H, react: k => who && !act && who.express(k, { hold: 1.2 }) }); };
  /* a photo: that part of the window alone ({ x, y, w, h }), `wide` points on its longer side however few the window has. paint(S, C): drawn by somebody else (with a lens, photo3d.js) */
  function snap(b, wide, paint) { if (!W || !who) return null; const k = Math.min(4, wide / Math.max(b.w, b.h)); R.setPixelRatio(k); R.setSize(Math.round(b.w), Math.round(b.h), false); C.aspect = W / H; C.setViewOffset(W, H, b.x, b.y, b.w, b.h); C.updateProjectionMatrix(); if (paint) paint(S, C); else R.render(S, C); const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); R.setPixelRatio(sharp()); R.setSize(W, H, false); lens(); draw(); return c; }
  return { wander, arrange, shot, snap, take, begin, show, size, react, step, draw, picture, start() { if (!raf) raf = requestAnimationFrame(loop); }, rest(on) { resting = on; },
    awake: () => !!who && who.material.userData.u.uLidL.value.x < .02 && who.material.userData.u.uLidR.value.x < .02,
    act(f) { act = f; if (room.out.blades) room.out.blades.visible = !f; if (room.out.front && (f || shown)) room.out.front(!f); shown = !!f; /* a show looks in from low down, through the grass */ }, glass(f) { glass = f; }, stage: () => ({ S, C, R, plate, rug, room, apron, amb, sun: d, id, calm: !!o.calm, lite: !!o.lite, who, car, spin, want, things, place, settle, aim, draw, ready: busy }),
    info: () => ({ calls: R.info.render.calls, tris: R.info.render.triangles }),
    things, get stuck() { return stuck; }, end() { dead = true; if (stuck) stuck.end(); things.end(); cancelAnimationFrame(raf); if (who) who.dispose(); S.traverse(m => { if (m.geometry) m.geometry.dispose(); }); R.dispose(); window.TPGL.free(R); } };
}
export const RIDES = VEHICLES;
/* small pictures of the vehicles (tools only: assets/house/) */
export async function thumb(canvas, R, avatar, ride, w = 520, h = 380, paint) {
  const id = AVATAR_TO_CHARACTER[avatar], S = new THREE.Scene(), d = new THREE.DirectionalLight('#fff6e8', 1.9), g = new THREE.Group(), v = await vehicle(ride, id, paint); S.add(new THREE.HemisphereLight('#ffffff', '#c3cfd8', 1.7)); d.position.set(-3, 8, 9); S.add(d);
  const air = ride === 'glider'; if (v.v) v.v.update({ dt: 0, t: 0, v: 0, calm: true }); if (air) v.g.rotation.set(0, 0, -.35); g.add(v.g); g.rotation.y = air ? -1.2 : -.55; S.add(g);
  const B = new THREE.Box3().setFromObject(g), c = B.getCenter(new THREE.Vector3()), C = new THREE.PerspectiveCamera(22, w / h, .1, 60); C.position.set(c.x, c.y + (air ? 4.4 : 3), c.z + (/board/.test(ride) ? 5.6 : ride === 'car' ? 8.6 : air ? 9.6 : 6.6)); C.lookAt(c); R.setSize(w, h, false); R.setClearColor(0xffffff, 0); R.render(S, C);
}
