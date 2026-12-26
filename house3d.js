/* house3d.js — v2.279.0 · My house in 3D: the garage of this character, the character, and what they ride.
   house.js decides what is shown; this only draws it.
     const H = await open(canvas, { id: 'koala', calm, lite })
     H.show({ ride: 'glider' or 'car', look, close })   something else to ride, another colour, closer to the character
     H.show({ ..., home: { rug: 'cloud', seat: 'bath' }, fresh: 'bath', at: 'seat' })   what stands in the garage (furnish3d.js), what of it is new, and which place to look at:
                                                      '' the whole room. With at, a finger looks round the room instead of turning the plate
     H.size(w, h, free)   the canvas, and the part of it nothing lies over: { l, t, r, b } from its edges. The room fills all of it, whoever stands in it keeps to the free part
     H.react('happy')   H.end()
     H.take()   the picture as it is now and how all of it stands, for the next page: open(canvas, { ..., from: () => that }) or H.begin(that) goes on from there (garage-room.js)
     H.stage()   H.act(f)   all that stands here, and somebody else moving it: the show for something new and the silly poses (house-show3d.js)
   Nothing here knows about shells or accounts. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { home } from './homes3d.js';
import { VEHICLES, mount } from './vehicles3d.js';
import { model } from './models3d.js?v=2.551.0';
import { spotOf, furnish } from './furnish3d.js';
import { loadCharacter, AVATAR_TO_CHARACTER } from './characters3d.js';

const V = (() => { try { return new URL(import.meta.url).search; } catch (e) { return ''; } })();
/* the colours of each character's own car, for everything else they ride */
const TINT = { finn: ['#2FA8EC', '#1874B4', '#ffffff'], wommy: ['#3f7d3a', '#8A5530', '#f1e3c8'], lumi: ['#27b3a6', '#16756d', '#ff8fa9'], koki: ['#2D92CE', '#1b5f8c', '#FEE23D'], koda: ['#7aa37a', '#4d6e4b', '#E8E8E8'], roo: ['#c8552b', '#7a3218', '#f2c230'], wally: ['#e2a33b', '#8a5a1e', '#F8EDE2'], maggie: ['#c22f2a', '#1F2226', '#F7F7F0'], paddy: ['#3b7fa6', '#6b4a2f', '#f2c230'], kiki: ['#A0522D', '#5e2f17', '#7db4ea'] };
const AVATAR = Object.fromEntries(Object.entries(AVATAR_TO_CHARACTER).map(([a, c]) => [c, a]));
/* where the camera stands: how wide and tall it must see, and what it looks at */
const SHOT = { ride: { cx: .15, cy: 1.62, wide: 5.0, tall: 5.1 }, car: { cx: -.05, cy: 1.34, wide: 5.9, tall: 4.4 }, close: { cx: -1.35, cy: 1.36, wide: 3.1, tall: 3.4 }, low: { cx: -1.35, cy: .93, wide: 3.1, tall: 3.5 } }; // low: what is worn on the body, clear of the buttons in the picture
/* the painted floor's colour at its front edge (measured): the floor that goes on from there has the same, so no line shows across a tall window */
const EDGE = { dolphin: [226, 202, 157], wombat: [224, 167, 116], turtle: [254, 216, 140], cockatoo: [235, 210, 161], koala: [214, 160, 107], platypus: [188, 146, 104], kookaburra: [208, 151, 98], magpie: [214, 135, 80], kangaroo: [209, 136, 95], wallaby: [209, 181, 134] };
/* and for each place of the garage: yaw turns the eye round the room, to the left wall */
const LOOK = { '': { cx: -.55, cy: 1.62, wide: 6.6, tall: 4.7, yaw: .16 }, rug: { cx: -1.35, cy: .55, wide: 4.5, tall: 4.1, yaw: .12 }, seat: { cx: -2.15, cy: 1.22, wide: 4.2, tall: 3.8, yaw: .34 }, corner: { cx: -2.0, cy: 1.3, wide: 4.0, tall: 3.4, yaw: .10 }, wall: { cx: -2.7, cy: 2.0, wide: 3.7, tall: 3.1, yaw: .42 },
  shelf: { cx: -2.3, cy: 1.8, wide: 3.7, tall: 3.1, yaw: .02 }, table: { cx: -2.6, cy: .95, wide: 3.0, tall: 2.5, yaw: .30 }, lamp: { cx: -2.4, cy: 2.35, wide: 4.2, tall: 3.4, yaw: .16 }, door: { cx: -.1, cy: 2.2, wide: 5.6, tall: 3.8, yaw: .04 } }, ROUND = .44;
const cars = async () => { window.__raceCarsOnly = true; await import('./race3d.js' + V); return window.Race3D; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), casts = o => o.traverse(m => { if (m.isMesh && !m.isInstancedMesh && !m.material.transparent) m.castShadow = true; });

/* a vehicle standing on the plate, and how high it floats */
async function vehicle(ride, id, paint) {
  const g = new THREE.Group(); let v = null;
  if (ride === 'car' || !VEHICLES[ride]) { const R3 = await cars(); await R3.built(AVATAR[id]); const c = R3.parked(AVATAR[id], '', true, paint); g.add(c); g.scale.setScalar(.84); }
  else { await model(ride).catch(() => {}); const t = paint || TINT[id]; v = VEHICLES[ride].make({ main: t[0], dark: t[1], trim: t[2] }); g.add(v.root); g.scale.setScalar(.94); }
  g.position.y = .1 + (v && v.fly || 0) * .94; casts(g); return { g, v, ride };
}
/* one home is still from the first set: Wally's new one waits for his new character sheet */
async function old(id, o) { const { garage } = await import('./garages3d.js'), r = garage(id, { badges: o.badges }); return { ...r, floor: r.home.f, first: true, pieces: {}, live() {} }; }
export async function open(canvas, o) {
  const id = AVATAR_TO_CHARACTER[o.id] || o.id, R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!o.still, powerPreference: 'low-power' });
  let room; try { room = id === 'wally' ? await old(id, o) : await home(AVATAR[id], o); } catch (e) { R.dispose(); window.TPGL.free(R); throw e; }
  R.shadowMap.enabled = !o.lite; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(30, 1, .1, 60); S.background = new THREE.Color('#dfeaf3'); S.add(room.group);
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(30, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: `rgb(${EDGE[AVATAR[id]].join()})` })); apron.position.set(0, room.first ? -.012 : -.06, 9.6); S.add(apron);   // the floor goes on towards whoever looks in
  const amb = new THREE.HemisphereLight('#fff8ee', '#c9b8a4', 1.55); S.add(amb); const d = new THREE.DirectionalLight('#fff3dc', 2.1); d.position.set(-3.5, 7.5, 6.5); d.target.position.set(0, 0, -1); S.add(d, d.target);
  if (!o.lite) { d.castShadow = true; d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -5, right: 5, top: 5, bottom: -4, near: 1, far: 20 }); d.shadow.bias = -.0012; d.shadow.normalBias = .03; d.shadow.radius = 5; }
  const plate = room.plate, rug = room.rug, had = new Map(), things = furnish(S, room, { id: o.id, calm: o.calm }); let round = 0, roundTo = 0, near = 0, sat = false;   // where a finger has turned the eye, and how close
  const aside = id === 'maggie' ? .3 : id === 'kiki' ? .15 : 0; rug.position.x -= aside;   // a wing held out stays clear of the car as it turns
  /* depth: a soft spot under the feet and under what stands on the plate; the lamp's own shadow alone leaves them floating */
  const feet = o.lite ? null : spotOf(1.15, .8, .8), under = o.lite ? null : spotOf(1, 1, .85), WIDE = { car: [3.5, 2.5], skateboard: [2.0, .8], hoverboard: [2.0, 1.0], motorbike: [2.7, .95] }; if (feet) { feet.position.y = .034; under.position.y = .116; S.add(feet); plate.add(under); }
  const ground = () => { if (!feet) return; feet.visible = !act && !!who && !spin && !sat; if (feet.visible) feet.position.set(who.root.position.x - .02, .034, who.root.position.z + .04); const w = car && (WIDE[car.ride] || (car.v ? null : WIDE.car)); under.visible = !!w && !act; if (w) under.scale.set(w[0], 1, w[1]); };
  let who = null, dressed = '', car = null, spin = null, want = null, turn = 0, turnTo = 0, spun = 0, cam = null, camTo = SHOT.car, W = 0, H = 0, dead = false, at = 0, last = 0, raf = 0, busy = Promise.resolve(), seq = 0, drag = null, moved = 0, act = null;

  /* Every foot stands ON what lies there (the owner, 26 Dec 2026: "1 foot is clipping through the cloud rug. How can we prevent this from
     happening moving forward?"). The whole body goes up by the highest ground under it, and a foot beside the rug's edge reaches down to
     its own. Once a frame, after the character has moved, whatever moved it: rest, poses, jumps, the show (house-show3d.js calls it too) */
  const BARE = .02, p = new THREE.Vector3(), qi = new THREE.Quaternion(); let risen = 0;
  const soles = w => { if (w.soles) return w.soles; const G = w.mesh.geometry, P = G.attributes.position, I = G.attributes.skinIndex, K = G.attributes.skinWeight, N = w.skeleton.bones.map(b => (/^(?:leg|foot)([LR])$/.exec(b.name) || [])[1] || 'M'), by = { L: [], R: [], M: [] }; let low = 9; for (let i = 0; i < P.count; i++) low = Math.min(low, P.getY(i));
    for (let i = 0; i < P.count; i++) if (P.getY(i) < low + .09) { let k = 0; for (let j = 1; j < 4; j++) if (K.getComponent(i, j) > K.getComponent(i, k)) k = j; by[N[I.getComponent(i, k)]].push(i); }
    const low1 = (L, c, z, k) => L.reduce((a, b) => P.getX(b) * c + P.getZ(b) * z - P.getY(b) * k > P.getX(a) * c + P.getZ(a) * z - P.getY(a) * k ? b : a);      // what comes down first when the body leans that way, a little, more, a lot
    const far = L => [...new Set([.4, 1.6, 5].flatMap(k => [...Array(10)].map((x, n) => low1(L, Math.cos(n * Math.PI / 5), Math.sin(n * Math.PI / 5), k))).concat(L.filter((x, n) => n % Math.max(1, L.length / 6 | 0) === 0)))];
    return w.soles = Object.entries(by).filter(e => e[1].length > 3).map(([k, L]) => [k, far(L)]); };
  const settle = digs => {
    risen = 0; if (!who) return; const B = who.bones, at0 = who.stood = who.stood || { x: B.root.position.x, z: B.root.position.z, L: B.footL && B.footL.position.y, R: B.footR && B.footR.position.y }; B.root.position.x = at0.x; B.root.position.z = at0.z; for (const k of ['L', 'R']) if (B['foot' + k]) B['foot' + k].position.y = at0[k];
    if (sat && !digs) { const s = things.here.seat; if (!s || who.root.parent !== S) return; who.root.updateMatrixWorld(true); let up = 0;      // its feet lie on the cushion, whoever's legs are too short to hang down
      for (const [k, I] of soles(who)) if (k !== 'M') { let d = 0; for (const i of I) { who.mesh.getVertexPosition(i, p); p.applyMatrix4(who.mesh.matrixWorld); d += things.floor(p.x, p.z, 'seat') - p.y; } up = Math.max(up, d / I.length - .02); }
      if (up > 0) { p.set(0, Math.min(.17, up) / who.root.scale.y, 0).applyQuaternion(qi.copy(who.root.quaternion).invert()); B.root.position.add(p); } return; }
    if (digs || spin || sat || !things.root.visible || who.root.parent !== S) return; who.root.updateMatrixWorld(true); let top = 0, deep = 0; const L = soles(who).map(([k, I]) => { let h = 0; for (const i of I) { who.mesh.getVertexPosition(i, p); p.applyMatrix4(who.mesh.matrixWorld); const y = things.floor(p.x, p.z); h = Math.max(h, y); deep = Math.max(deep, y + .004 - p.y); } top = Math.max(top, h); return [k, h]; });
    risen = Math.max(0, top - BARE + .004, deep); /* deep: somebody who leans, turns or bows would press a toe into the ground */ const s = who.root.scale.y; if (risen) { p.set(0, risen / s, 0).applyQuaternion(qi.copy(who.root.quaternion).invert()); B.root.position.add(p); }
    for (const [k, h] of L) if (B['foot' + k] && top - h > .003) B['foot' + k].position.y -= Math.min(.07, top - Math.max(h, BARE - .004)) / s;
    if (feet) feet.position.y = .034 + Math.max(0, top - BARE + .004);
  };
  const place = afoot => { // the character on what they try, or beside their own car (afoot: beside this one too)
    if (!who || !car) return;
    if (spin) { spin.parent.removeFromParent(); spin = null; }
    who.root.removeFromParent();
    const riding = !!(car.v && !want.close && want.at === undefined && !afoot), sits = want.at !== undefined && !afoot && things.sits;
    if (riding) { const m = mount(car.v, who); spin = m.spin; car.v.root.add(m.g); spin.rotation.set(0, car.v.seat.stand ? 0 : -(car.v.seat.turn || 0) * .75, car.v.seat.lean || 0); who.express('happy', { instant: true }); }
    else if (sits) { const s = sits, k = 1.02 * s.k / 1.5; who.hold(null); S.add(who.root); who.root.scale.setScalar(k); who.root.position.copy(s.at).y -= (who.info.sitDrop ?? .16) * k * .55; who.root.rotation.set(0, s.q, 0); who.pose('sit', { instant: true }); who.express('happy', { instant: true }); }
    else { who.hold(null); S.add(who.root); who.root.scale.setScalar(1.02); if (things.here.corner || id === 'paddy' && things.here.seat) who.root.position.set(-1.12 - aside, .02, 1.12); else who.root.position.set(-1.5 - aside, .02, .95); /* a step aside for what stands in the corner; a wide tail needs the room beside a beanbag too */ who.root.rotation.set(0, turned, 0); who.pose(want.close ? 'stand' : 'present', { instant: true }); who.express('smile', { instant: true }); }
    plate.position.set(riding ? .2 : 1.12, 0, riding ? .35 : -.35); if (rug) rug.visible = !riding && !things.rug; things.root.visible = true; sat = !!sits; camTo = { yaw: 0, ...(want.at !== undefined ? (want.at === 'wall' && id === 'koda' ? LOOK.shelf : LOOK[want.at]) || LOOK[''] : want.close ? want.low ? SHOT.low : SHOT.close : riding ? SHOT.ride : SHOT.car) }; turnTo = riding ? -.5 : -.62;
    car.g.position.y = car.v && !riding ? (car.ride === 'hoverboard' ? .34 : .1) : .1 + (car.v && car.v.fly || 0) * .94; stale = true; if (!cam) { cam = { ...camTo }; turn = turnTo; }
  };
  const shed = () => { for (const [k, c] of had) if (c !== car) { had.delete(k); if (c.v && c.v.dispose) c.v.dispose(); break; } };   // tried on many colours: the oldest goes
  const show = w => busy = busy.then(async () => {
    if (dead) return; const n = ++seq, look = w.look || {}, dress = JSON.stringify([look.col || '', look.eye || '', look.acc || 0, look.off || '']);
    const is = w.ride + '|' + (w.paint || ''); if (!had.has(is)) { if (had.size > 11) shed(); had.set(is, await vehicle(w.ride, id, w.paint)); } if (dead) return;
    let c = who; if (!who || dressed !== dress) { c = await loadCharacter(id, { detail: o.lite ? 'light' : 'full', shadows: !o.lite, seed: 'me', calm: o.calm, look }); if (dead) { c.dispose(); return; } }
    if (JSON.stringify(w.home || 0) !== things.was) { things.was = JSON.stringify(w.home || 0); await things.set(w.home || {}, things.shown && w.fresh); things.shown = true; if (dead) return; }
    if (want && want.at !== w.at) roundTo = near = 0; want = w; const now = had.get(is); if (car !== now) { const other = !car || car.ride !== w.ride; if (car) car.g.removeFromParent(); car = now; plate.add(car.g); if (other) spun = o.calm ? 0 : -1.1; }
    if (c !== who) { const old = who; if (spin) { spin.parent.removeFromParent(); spin = null; } who = c; dressed = dress; place(); if (old) old.dispose(); } else place();
    const f = o.from && o.from(); o.from = null; if (f) begin(f);
  }).catch(e => { if (!who) throw e; console.warn('house3d', e); });

  /* The page before this one showed the same room (garage-room.js): camera, plate, clock and character begin where they stood there, and go
     to their own places from there */
  const begin = f => { cam = { ...cam, ...f.cam }; turn = f.plate; spun = moved = 0; round = f.round; near = f.near; fit = { ...f.fit }; goal = fit; first = false; at = f.at; if (f.dots > dots) { dots = f.dots; R.setPixelRatio(sharp()); R.setSize(W, H, false); } who.goOn(f.who); free = { ...freeTo }; frame(); };
  const take = (seen = true) => { if (!W || !who || !car || !cam || act || party > 0) return null; return { pic: seen ? shot(1600, .9) : '', id: o.id, free: { ...free }, cam: { ...cam }, plate: plate.rotation.y, round, near, fit: { ...fit }, at, dots, who: who.goesOn() }; };
  let turned = .22, party = 0;   // something new: the camera comes round it once, low and close
  const aim = () => {
    // a wide window sees no further than the walls: it comes closer, and looks a little lower
    const flat = clamp(C.aspect - 2, 0, 1) * clamp(1 - 6 * cam.yaw, 0, 1), cx = cam.cx * (1 - .5 * flat), cy = cam.cy - .24 * flat, vf = Math.tan(C.fov * Math.PI / 360), all = Math.max(cam.wide * (C.aspect < .9 ? .92 : 1) / 2 / (vf * C.aspect), cam.tall / 2 / vf), dist = Math.min(all, (6.5 + 1.9 * flat) / 2 / (vf * C.aspect)), low = (1 - dist / all) * 1.1;
    const u = 1 - party, w = party > 0 ? Math.sin(Math.PI * Math.min(1, u * 1.02)) : 0, a = clamp(cam.yaw + round, -.3, ROUND);
    const stand = (f, a, w, n) => { const r = dist * f.k * (1 - .2 * w) * (1 - .42 * n), x = cx + f.x * Math.cos(a), z = -.4 - f.x * Math.sin(a), y = f.y; C.position.set(x + Math.sin(a) * r, 1.55 + y - low * .6 + dist * .16 - .75 * w, z + .4 + Math.cos(a) * r); C.lookAt(x, cy + y - low - .12 * w, z); };
    if (marks.length) fitTo(f => stand(f, a, 0, 0), vf);
    stand(fit, a + .42 * Math.sin(Math.PI * 2 * u) * w, w, near);
  };
  /* Whoever stands there is measured, and the eye steps back or aside until all of them is in the free part, from the wheels to the
     tip of a crest, at any shape of window (the owner, 26 Dec 2026: "I can't see all of wommys face in the garage"). near: a pinch may come closer */
  let marks = [], stale = false, fit = { k: 1, x: 0, y: 0 }, goal = fit, first = true; const SIDE = .95, CREST = .93, FOOT = .95, eye = new THREE.Vector3(), face = new THREE.Vector3(0, 1.3, 0);
  const fitTo = (stand, vf) => { const f = { k: 1, x: 0, y: 0 }, wide = W - free.l - free.r, high = H - free.t - free.b, seen = m => { eye.copy(m).applyMatrix4(C.matrixWorldInverse); return [eye.x / -eye.z / (vf * C.aspect), eye.y / -eye.z / vf]; }; let top = CREST;
    for (let n = 0; n < 6; n++) { stand(f); C.updateMatrixWorld(); const far = C.position.distanceTo(face), L = marks.map(seen), X = L.map(p => p[0]), Y = L.map(p => p[1]), fx = seen(face)[0];
      if (fx < 2 * free.nl / wide - 1 || fx > 1 - 2 * free.nr / wide) top = CREST - Math.min(.8, 104 / high);      // under the name or the shells in a corner a head stays lower
      const k = Math.max(1, (Math.max(...X) - Math.min(...X)) / 2 / SIDE, (Math.max(...Y) - Math.min(...Y)) / (top + FOOT)), x0 = Math.min(...X) / k, x1 = Math.max(...X) / k, y0 = Math.min(...Y) / k, y1 = Math.max(...Y) / k;
      const sx = x0 < -SIDE ? x0 + SIDE : x1 > SIDE ? x1 - SIDE : 0, sy = y1 > top ? y1 - top : y0 < -FOOT ? y0 + FOOT : 0; f.k *= k; f.x += sx * far * k * vf * C.aspect; f.y += sy * far * k * vf; if (k < 1.004 && !sx && !sy) break; }
    goal = f; if (first || o.calm) { fit = { ...f }; first = false; } return f; };
  const WAYS = [0, .6, -.4].flatMap(z => [...Array(16)].map((x, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8), z]));      // what is nearer the eye reaches lower
  const measure = () => { stale = false; const t = plate.rotation.y, best = WAYS.map(() => [-1e9, null]), v = new THREE.Vector3(); plate.rotation.y = turnTo; S.updateMatrixWorld(true);
    const take = g => g.traverseVisible(m => { if (!m.isMesh || m.isInstancedMesh || m.material.transparent || !m.geometry.attributes.position) return; const P = m.geometry.attributes.position, st = Math.max(1, P.count / 700 | 0);
      for (let i = 0; i < P.count; i += st) { if (m.isSkinnedMesh) m.getVertexPosition(i, v); else v.fromBufferAttribute(P, i); v.applyMatrix4(m.matrixWorld); WAYS.forEach((w, n) => { const d = v.x * w[0] + v.y * w[1] + v.z * w[2]; if (d > best[n][0]) best[n] = [d, v.clone()]; }); } });
    take(who.root); if (!want.close && !want.at) take(car.g); marks = best.map(b => b[1]).filter(Boolean); face.set(0, .3, .1).applyMatrix4(who.bones.head.matrixWorld); plate.rotation.y = t; S.updateMatrixWorld(true); };
  /* the whole window is the room; the shop lies over a part of it. The camera is set for the part left free, and sees on past its edges (v2.463.0) */
  const FULL = { l: 0, t: 0, r: 0, b: 0, nl: 0, nr: 0 }; let free = { ...FULL }, freeTo = FULL, framed = false, dots = 0, slow = 0, seen = 0, tired = 0, resting = false;
  const frame = () => { const w = Math.max(60, W - free.l - free.r), h = Math.max(60, H - free.t - free.b); C.aspect = w / h; if (free.l || free.t || free.r || free.b) C.setViewOffset(w, h, -free.l, -free.t, W, H); else C.clearViewOffset(); C.updateProjectionMatrix(); if (cam) aim(); };
  /* no more dots than a slow phone can paint: a full window has about three times those of the small picture it was */
  const sharp = () => Math.min(window.devicePixelRatio || 1, o.lite ? 1.5 : 2, Math.sqrt((o.lite ? 1.1e6 : 4.2e6) / (W * H))) * (1 - .18 * dots);
  const size = (w, h, f) => { if (!w || !h) return; const same = w === W && h === H; W = w; H = h; if (!same) { R.setPixelRatio(sharp()); R.setSize(w, h, false); } freeTo = { ...FULL, ...f }; if (!framed || !f || !same || o.calm) free = { ...freeTo }; framed = !!f; frame(); };
  const glideOver = dt => { let far = 0; const k = 1 - Math.exp(-dt * 9); for (const q in free) { free[q] += (freeTo[q] - free[q]) * k; far = Math.max(far, Math.abs(freeTo[q] - free[q])); } if (far < .5) free = { ...freeTo }; return far > 0; };      // the shop folds away or comes back: the eye follows
  function step(dt, now) {
    ground(); if (!who || !car || !cam || act && act(dt, now)) return; if (party > 0) party = Math.max(0, party - dt / 2.6);
    const k = o.calm ? 1 : Math.min(1, dt * 6); for (const q in cam) cam[q] += (camTo[q] - cam[q]) * k; round += (roundTo - round) * (o.calm ? 1 : Math.min(1, dt * 9)); glideOver(dt) ? frame() : aim(); things.update(dt, now);
    if (!drag) moved *= Math.pow(.02, dt * .5); if (want.at === undefined) near -= near * k; spun *= Math.pow(.01, dt); turn += (turnTo - turn) * k; plate.rotation.y = turn + spun + (want.close || want.at !== undefined ? 0 : moved);
    turned += ((want.side ? -.95 : .22) - turned) * k; if (!spin && !sat) who.root.rotation.y = turned + (want.close ? moved : 0); // side: what sits beside the head comes into sight
    if (!o.calm) room.live(now); who.lookAt(C.position); who.update(dt, now); settle(); if (car.v) car.v.update({ dt, t: now, v: spin ? 4 : 0, calm: !!o.calm });
    if (stale) { measure(); aim(); } const g = o.calm ? 1 : Math.min(1, dt * 7); for (const q in fit) fit[q] += (goal[q] - fit[q]) * g;
  }
  let glass = null; const draw = () => { if (!W || !who) return; if (glass) glass(S, C); else R.render(S, C); };
  const loop = t => { if (dead) return; raf = requestAnimationFrame(loop); if (document.hidden || t - last < (o.lite || o.slow ? 30 : 14) || resting || window.TPGL.awake && !window.TPGL.awake(R)) return; const gone = t - last, dt = Math.min(.05, gone / 1000 || .016); last = t; at += dt; step(dt, at); draw(); pace(gone); };
  /* measured while it runs: under 24 pictures a second for a second and a half, and it is drawn a little coarser, twice at most */
  /* Home only (o.tired): two dozen pictures that took over a tenth of a second each, on a device that has other things to do: it stands still from then on */
  const pace = ms => { if (o.tired && !act && (tired = ms > 110 ? tired + 1 : Math.max(0, tired - 2)) > 24) { tired = 0; resting = true; o.tired(); return; } if (act || dots > 1 || ms > 400) return; seen++; if (seen < 20) return; slow = slow * .95 + ms * .05; if (seen > 60 && slow > 42) { dots++; seen = slow = 0; R.setPixelRatio(sharp()); R.setSize(W, H, false); } };
  /* a finger turns the plate; a tap on the character gets a wave */
  const fingers = new Map(), gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const down = e => { fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) { drag = null; fingers.was = gap(); fingers.near = near; return; } drag = { r: roundTo, x: e.clientX, y: e.clientY, m: moved, t: performance.now() }; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} };
  const move = e => { if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2 && want && want.at !== undefined) { near = clamp(fingers.near + (gap() / fingers.was - 1) * .9, 0, 1); return; } if (!drag) return;
    if (want && want.at !== undefined) roundTo = clamp(drag.r - (e.clientX - drag.x) / Math.max(200, canvas.clientWidth) * 1.1, -.3 - camTo.yaw, ROUND - camTo.yaw); else moved = drag.m + (e.clientX - drag.x) * .011; };
  const touch = e => { const b = canvas.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), C); return things.tap(ray); };
  const up = e => { fingers.delete(e.pointerId); if (drag && Math.abs(e.clientX - drag.x) < 6 && Math.abs(e.clientY - drag.y) < 6 && performance.now() - drag.t < 500 && e.type === 'pointerup') { const n = touch(e); if (n) { if (o.touched) o.touched(n); } else react('hello'); } drag = null; };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  function react(kind) { if (!who || act) return; if (kind === 'got' && !o.calm) party = 1; who.express(kind === 'got' ? 'cheering' : 'laughing', { hold: 1.8 }); if (!spin && !sat) who.pose(kind === 'got' ? 'cheer' : 'wave', { hold: 1.8 }); }
  /* the room as it stands now, twice as wide as high: Home's door shows it */
  function picture() {
    if (!W || !who || act || party > 0) return ''; draw(); const c = document.createElement('canvas'), s = canvas, k = s.width / W, x = free.l * k, y = free.t * k, sw = s.width - x - free.r * k, sh = s.height - y - free.b * k, w = Math.min(sw, sh * 2), h = w / 2; c.width = 640; c.height = 320;
    c.getContext('2d').drawImage(s, x + (sw - w) / 2, y + (sh - h) * .52, w, h, 0, 0, 640, 320); return c.toDataURL('image/jpeg', .84);
  }
  /* the whole of it as it is just now, smaller: Home shows it until the 3D is there again */
  function shot(wide, q = .82) { if (!W || !who || act) return ''; draw(); const c = document.createElement('canvas'), k = Math.min(1, wide / canvas.width); c.width = Math.round(canvas.width * k); c.height = Math.round(canvas.height * k); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); }
  return { shot, take, begin, show, size, react, step, draw, picture, start() { if (!raf) raf = requestAnimationFrame(loop); }, rest(on) { resting = on; },
    awake: () => !!who && who.material.userData.u.uLidL.value.x < .02 && who.material.userData.u.uLidR.value.x < .02,
    act(f) { act = f; }, glass(f) { glass = f; }, stage: () => ({ S, C, R, plate, rug, room, apron, amb, sun: d, id, calm: !!o.calm, lite: !!o.lite, who, car, spin, want, things, place, settle, aim, draw, ready: busy }),
    info: () => ({ calls: R.info.render.calls, tris: R.info.render.triangles }),
    things, end() { dead = true; things.end(); cancelAnimationFrame(raf); if (who) who.dispose(); S.traverse(m => { if (m.geometry) m.geometry.dispose(); }); R.dispose(); window.TPGL.free(R); } };
}
export const RIDES = VEHICLES;
/* small pictures of the vehicles (tools only: assets/house/) */
export async function thumb(canvas, R, avatar, ride, w = 520, h = 380, paint) {
  const id = AVATAR_TO_CHARACTER[avatar], S = new THREE.Scene(), d = new THREE.DirectionalLight('#fff6e8', 1.9), g = new THREE.Group(), v = await vehicle(ride, id, paint); S.add(new THREE.HemisphereLight('#ffffff', '#c3cfd8', 1.7)); d.position.set(-3, 8, 9); S.add(d);
  const air = ride === 'glider'; if (v.v) v.v.update({ dt: 0, t: 0, v: 0, calm: true }); if (air) v.g.rotation.set(0, 0, -.35); g.add(v.g); g.rotation.y = air ? -1.2 : -.55; S.add(g);
  const B = new THREE.Box3().setFromObject(g), c = B.getCenter(new THREE.Vector3()), C = new THREE.PerspectiveCamera(22, w / h, .1, 60); C.position.set(c.x, c.y + (air ? 4.4 : 3), c.z + (/board/.test(ride) ? 5.6 : ride === 'car' ? 8.6 : air ? 9.6 : 6.6)); C.lookAt(c); R.setSize(w, h, false); R.setClearColor(0xffffff, 0); R.render(S, C);
}
