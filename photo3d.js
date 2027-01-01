/* photo3d.js — v2.707.0 · Photos in 3D: how a moment is caught, and how one steps back into it
   What a photo is, and why: photo-core.js. This file only knows characters and places, no buttons and no store.
     const R = recorder(() => [{ w, a, look, name, me, own }])     whoever is in the picture: the character (characters3d.js), which avatar, what it wears
       R.start()  R.stop()  R.take(secs)     ten times a second it notes how everybody stands; take() gives { n, who, names } of the last three seconds
     photo(H, part, wide, roots)      the flat picture, softer the farther away; softer(R, roots) the same for what moves
     garage(H, x)                 what a garage says of itself for a recipe, x: { of, room, ride, paint, badges }, H: house3d.js
     await aim(H)                 the eyes are open, the camera's place as a recipe has it
     const M = await moment(canvas, recipe, { calm, lite, size })      the moment again, still, from where it was taken
       M.play(then)  M.hold()  M.playing     the three seconds before it, up to the very moment        M.first()   back to the angle it was taken from
       M.old         the place has been redrawn since the photo was taken
       M.shot(wide)  the flat picture, made anew (a canvas)
       M.light(k)    0 to 1: the soft gold round the people of the memory          M.size(w, h)   M.heads()   M.end()
   Another kind of place (the village, the mountain) gives moment() a function of its own: STAND[kind] = async (canvas, recipe, o) => what garagePlace() gives. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { loadCharacter } from './characters3d.js';
import './house-show3d.js?v=2.1100.0';
import { lens } from './lens.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), P = () => window.TPPhoto, r4 = x => Math.round(x * 1e4) / 1e4;
export const FORM = 7;      // which files the garages stand in now: homes3d.js, version. A photo remembers its own

/* ---------- one frame of somebody ---------- */
const p0 = V(), q0 = new THREE.Quaternion(), s0 = V(), ONE = V(1, 1, 1);
export function frame(w) {
  w.root.updateWorldMatrix(true, false); w.root.matrixWorld.decompose(p0, q0, s0); const u = w.material.userData.u, m = w.info.face.mouth, f = { ...w.face, talk: 0, keen: w.keen ? 1 : 0, lid: u.uLidL.value.x }, b = {}, t = {}, k = {}; if (m) f.open = u.uMouthB.value.y / (m.open || .13);      // eyes and mouth as they are seen, a blink or a word too
  for (const o of w.skeleton.bones) { b[o.name] = o.quaternion.toArray(); if (o.position.distanceTo(o.userData.rest) > .0012) t[o.name] = o.position.toArray(); if (o.scale.distanceTo(ONE) > .004) k[o.name] = o.scale.toArray(); }
  return { p: p0.toArray(), r: q0.toArray(), s: s0.x, b, t, k, f, g: [w.look.x, w.look.y] };
}
/* and somebody standing exactly so, or on the way from one frame to the next */
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = V(), vb = V(), NONE = {}; let OPEN = null;
const lerp3 = (out, a, b, k, rest) => { out.copy(a ? va.fromArray(a) : rest); if (k > 0) out.lerp(b ? vb.fromArray(b) : rest, k); };
export function stand(w, A, B = A, k = 0) {
  const r = w.root; va.fromArray(A.p); vb.fromArray(B.p); r.position.copy(va).lerp(vb, k); r.quaternion.copy(qa.fromArray(A.r)).slerp(qb.fromArray(B.r), k); r.scale.setScalar(A.s + (B.s - A.s) * k);
  const F = P().FACE0, val = n => { const a = A.f[n] === undefined ? F[n] || 0 : A.f[n], b = B.f[n] === undefined ? F[n] || 0 : B.f[n]; return a + (b - a) * k; }; for (const n in w.face) w.face[n] = val(n); w.look.x = A.g[0] + (B.g[0] - A.g[0]) * k; w.look.y = A.g[1] + (B.g[1] - A.g[1]) * k; w.keen = A.f.keen > .5; w.look.k = w.keen ? 1 : 0; w.talking = w.talkTo = 0; w.face_(quiet(w));
  for (const o of w.skeleton.bones) { const n = o.name; if (A.b[n]) o.quaternion.copy(qa.fromArray(A.b[n])).slerp(B.b[n] ? qb.fromArray(B.b[n]) : qa, k); lerp3(o.position, A.t[n], B.t[n], k, o.userData.rest); lerp3(o.scale, A.k[n], B.k[n], k, ONE); }
  r.updateMatrixWorld(true);
}
/* a moment of the clock at which this one doesn't blink: blinks come from the recipe */
const calm_ = new Map(), quiet = w => { let t = calm_.get(w.seed); if (t !== undefined) return t; const u = w.material.userData.u.uLidL.value, was = w.face.lid; w.face.lid = 0; for (t = .05; t < 40; t += .31) { w.face_(t); if (u.x < .001) break; } w.face.lid = was; calm_.set(w.seed, t); return t; };

/* ---------- catching it ---------- */
export function recorder(list) {
  const L = [], C = P(), GAP = 1000 / C.HZ; let run = 0; const note = () => { const now = performance.now(); if (document.hidden) return; L.push({ t: now, who: list().map(p => ({ p, f: frame(p.w) })) }); while (L.length > C.FRAMES) L.shift(); };
  return { start() { if (!run) { note(); run = setInterval(note, GAP); } }, stop() { clearInterval(run); run = 0; L.length = 0; },
    take() {
      note(); const last = L[L.length - 1], S = L.filter(s => s.t > last.t - C.SEC * 1000 - GAP), who = last.who.map(({ p, f }) => { const F = S.map(s => (s.who.find(q => q.p.w === p.w) || { f }).f); /* whoever came later stands where they were first seen */ const i = S.findIndex(s => s.who.some(q => q.p.w === p.w)); for (let j = 0; j < i; j++) F[j] = F[i]; const o = { a: p.a, l: p.look || {}, m: C.pack(F) }; if (p.own) o.own = 1; if (p.me) o.me = 1; return o; });
      return { n: S.length, who, names: last.who.map(({ p }) => p.name || '') };
    } };
}
export function garage(H, x) { const s = H.stage(), p = s.plate, o = { in: 'home', pv: FORM, of: x.of, room: x.room || '', ride: x.ride || 'car', paint: x.paint || '', badges: x.badges || 0, plate: [p.position.x, p.position.z, p.rotation.y, s.car.g.position.y].map(r4) }; if (s.rug && s.rug.visible) o.rug = [s.rug.position.x, s.rug.position.z].map(r4); /* what friends left on the wall: which, where and how crooked, never who gave it */ const K = H.stuck, L = K && s.want && s.want.stuck ? s.want.stuck.list : [], up = L.map(e => [e.kind, K.at(e.key), K.tilt(e.key)]).filter(e => e[1]); if (up.length) o.stuck = up; return o; }
/* part: { w, h, H }, the middle part of a window H high that the photo shows */
export async function aim(H, part) {
  for (let i = 0; i < 40 && !H.awake(); i++) await new Promise(r => setTimeout(r, 25)); return camera(H.stage().C, part, H.wander.at ? H.wander.at.d : 6);
}
/* the same for any camera, looking at what stands `far` metres before it */
export function camera(C, part, far) {
  C.updateMatrixWorld(); const e = C.position, d = V(0, 0, -1).applyQuaternion(C.quaternion).multiplyScalar(far).add(e), full = Math.tan(C.fov * Math.PI / 360);
  return [...e.toArray(), ...d.toArray(), part ? 2 * Math.atan(full * part.h / part.H) * 180 / Math.PI : C.fov, part ? part.w / part.h : C.aspect].map(r4);
}

/* ---------- the lens: sharp up to the people, softer and softer behind them ----------
   The owner, 28 Dec 2026 (on a call), about photos: "they should have depth of field. Farther it is, the blurrier it is. Closer it is, the less blurry it
   is … like things do feel far away if they are far away." lens.js does the softening; here is only where it is sharp: up to a step behind whoever stands
   farthest back. The photo itself has it on every device, it is one picture. What moves has it where the Graphics setting allows, and it goes by itself
   when a device can't keep up. roots(): the people as they stand just now */
const APERTURE = .24, ahead = V(), from_ = V(), GLASS = new WeakMap(), glassOf = R => { let g = GLASS.get(R); if (!g) GLASS.set(R, g = lens(R)); return g; };
const behind = (C, roots) => { let to = 0; C.updateMatrixWorld(); ahead.set(0, 0, -1).applyQuaternion(C.quaternion); for (const r of roots) if (r.visible) { const e = r.matrixWorld.elements; to = Math.max(to, from_.set(e[12], e[13] + .7, e[14]).sub(C.position).dot(ahead)); } return Math.max(1, (to || 7) + 1.1); };
/* a photo of that part of the window: a canvas. H: whatever has snap(part, wide, paint) and R */
export function photo(H, part, wide, roots) { const R = H.R || H.stage().R, look = C => ({ from: .1, to: behind(C, roots()), open: APERTURE, still: true }); let c = null; try { c = H.snap(part, wide, (S, C) => glassOf(R).draw(S, C, look(C))); } catch (e) { console.warn('photo', e); } glassOf(R).resize(); return c || H.snap(part, wide); }
/* the same lens on what moves: a painter for draw(S, C). .end() gives back what it holds */
export function softer(R, roots) { const g = glassOf(R); let to = 0, last = 0, slow = 0, n = 0; g.off = false; const f = (S, C) => { const t = performance.now(), dt = (t - last) / 1000; last = t; const want = behind(C, roots()); to = to && dt < 1 ? to + (want - to) * (1 - Math.exp(-dt * 7)) : want; if (dt < .4 && !(window.TPGL.held && window.TPGL.held()) && ++n > 8) { slow = slow * .85 + (dt > .045 ? .15 : 0); if (slow > .6) g.off = true; } g.draw(S, C, { from: .1, to, open: APERTURE }); }; f.end = () => { g.resize(); }; return f; }

/* ---------- stepping back into it ---------- */
const GOLD = new THREE.Color(5.2, 3.9, 1.7), soft = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const blot = (() => { const made = {}; return kind => { if (made[kind]) return made[kind]; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 3, 64, 64, 63); if (kind === 'gold') { g.addColorStop(0, 'rgba(255,226,150,0)'); g.addColorStop(.5, 'rgba(255,222,140,.7)'); g.addColorStop(.7, 'rgba(255,214,120,.36)'); g.addColorStop(1, 'rgba(255,214,120,0)'); } else { g.addColorStop(0, 'rgba(40,34,40,.42)'); g.addColorStop(.5, 'rgba(40,34,40,.24)'); g.addColorStop(1, 'rgba(40,34,40,0)'); } x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return made[kind] = t; }; })();
const flat = (kind, w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blot(kind), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.renderOrder = kind === 'gold' ? 1 : 2; return m; };

/* a garage as it was: house3d.js makes it, then everything that can stand elsewhere is put where the photo has it, after each of its own steps */
async function garagePlace(canvas, r, o) {
  const T = window.TPShellsCore, m = await import('./house3d.js?v=2.1100.0'), H = await m.open(canvas, { id: r.of, calm: true, lite: o.lite, badges: r.badges, slow: true }), own = r.who.find(p => p.own), [W, h] = o.size(), K = r.stuck && window.TPStickers;
  H.size(W, h, { l: 0, t: 0, r: 0, b: 0 }); await H.show({ ride: r.ride, paint: T.PAINTS[r.paint] || '', home: T.parseRoom(r.room), look: own ? own.l : {}, at: '', stuck: K ? { list: r.stuck.filter(e => K.knows(e[0])).map((e, i) => ({ key: '@' + e[2] + '-' + i, kind: e[0], at: e[1] })), art: K.pic, fresh: '', ver: 'photo' } : undefined }); const s = H.stage(), w = s.who; w.hold(null); s.S.attach(w.root); H.wander.on(true);
  H.wander.press = () => null;      // nothing is used or sat on in a memory
  const put = () => { s.plate.position.x = r.plate[0]; s.plate.position.z = r.plate[1]; s.plate.rotation.y = r.plate[2]; s.car.g.position.y = r.plate[3]; if (s.rug) { s.rug.visible = !!r.rug; if (r.rug) { s.rug.position.x = r.rug[0]; s.rug.position.z = r.rug[1]; } } if (!own) { w.root.visible = false; w.root.position.set(0, -60, 0); } };
  return { S: s.S, C: s.C, R: s.R, own: own ? w : null, floor: (x, z) => H.things.floor(x, z), step(dt, t) { H.step(dt, t); put(); }, draw: () => H.draw(), size: (a, b) => H.size(a, b, { l: 0, t: 0, r: 0, b: 0 }), look: (eye, to, slow) => H.wander.from(eye, to, slow), turn: (x, y) => H.wander.turn(x, y), zoom: k => H.wander.zoom(k), snap: (part, wide, paint) => H.snap(part, wide, paint), glass: f => H.glass(f), land: s.room.out, swing: s.room.wide ? 1.2 : .52, H, end: () => H.end() };
}
export const STAND = { home: garagePlace };

export async function moment(canvas, r, o) {
  const C = P(), F = r.who.map(p => C.unpack(p.m)), N = r.n - 1, W = await STAND[r.in](canvas, r, o); let dead = false, at = N, playing = null, raf = 0, last = 0, clock = 0, gold = 0, goldTo = 0, busy = 0;
  const who = []; for (let i = 0; i < r.who.length; i++) { const p = r.who[i], mine = p.own && W.own, w = mine ? W.own : await loadCharacter(p.a, { detail: o.lite || r.who.length > 4 ? 'light' : 'full', shadows: !o.lite, seed: 'photo' + i, calm: true, look: p.l }); if (dead) { if (!mine) w.dispose(); break; } if (!mine) W.S.add(w.root); const q = { w, F: F[i], mine, rim: w.material.userData.u.uRim.value.clone(), halo: flat('gold', 2.3, 1.9), spot: mine ? null : flat('dark', 1.25, 1.05) }; W.S.add(q.halo); if (q.spot) W.S.add(q.spot); who.push(q); }
  const tan = Math.tan(r.cam[6] * Math.PI / 360), fit = () => { const [a, b] = o.size(); W.C.fov = 2 * Math.atan(Math.max(tan, tan * r.cam[7] / (a / b))) * 180 / Math.PI; W.size(a, b); };      // all of the picture is seen, whatever the window's shape
  const pose = () => { const i = Math.min(N, Math.floor(at)), k = at - i; for (const q of who) { stand(q.w, q.F[i], q.F[Math.min(N, i + 1)], k); const p = q.w.root.position, y = W.floor ? Math.max(0, W.floor(p.x, p.z)) : p.y; q.halo.position.set(p.x, y + .045, p.z); if (q.spot) q.spot.position.set(p.x, y + .038, p.z); } };
  const shine = () => { for (const q of who) { q.w.material.userData.u.uRim.value.copy(q.rim).lerp(GOLD, gold); q.halo.material.opacity = gold; q.halo.visible = gold > .01; } };
  const step = (dt, real = dt) => { clock += dt; if (playing) { at = Math.min(N, at + real * C.HZ); if (at >= N) { const f = playing; playing = null; f(); } } if (gold !== goldTo) gold = o.calm ? goldTo : goldTo > gold ? Math.min(goldTo, gold + real / 1.1) : Math.max(goldTo, gold - real / .5); W.step(dt, clock); pose(); shine(); };
  const draw = () => W.draw(), loop = t => { if (dead) return; raf = requestAnimationFrame(loop); const gap = t - busy < 1600 || playing || gold !== goldTo ? 14 : 60; if (document.hidden || t - last < gap || window.TPGL.awake && !window.TPGL.awake(W.R, gap < 20 ? 17 : 60)) return; const real = Math.min(.4, (t - last) / 1000 || .016); last = t; step(Math.min(.05, real), real); draw(); };      // three seconds are three seconds on a slow device too      // while nothing moves, twelve pictures a second do
  const e = r.cam.slice(0, 3), to = r.cam.slice(3, 6); fit(); W.look(e, to); for (const q of who) if (!q.mine && window.TPGL.ready) await window.TPGL.ready(W.R, q.w.root, W.C, W.S, 2500, () => dead); step(0); W.look(e, to); step(0); draw(); const wake = () => { busy = performance.now(); }; for (const n of ['pointerdown', 'pointermove', 'wheel']) canvas.addEventListener(n, wake, { passive: true });
  const roots = () => who.map(q => q.w.root).concat(o.also ? o.also() : []), eye = o.lite || !W.glass ? null : softer(W.R, roots); if (eye) W.glass(eye); const h = V();
  return { W, who, old: r.in === 'home' && r.pv !== FORM, turn(x, y) { wake(); W.turn(x, y); }, zoom(k) { wake(); W.zoom(k); }, start() { wake(); if (!raf) raf = requestAnimationFrame(loop); }, play(then) { if (!N) { if (then) then(); return; } wake(); at = 0; playing = then || (() => {}); }, hold() { playing = null; at = N; wake(); }, get playing() { return !!playing; }, get at() { return at / Math.max(1, N); },
    /* the flat picture made anew out of the recipe, for a friend who may keep it: a canvas */
    shot(wide = 1600) { const [a, b] = o.size(), q = r.cam[7], w = Math.min(a, b * q), v = w / q, g = gold, was = at; gold = 0; at = N; W.look(e, to); fit(); W.step(0, clock); pose(); shine(); const c = photo(W, { x: (a - w) / 2, y: (b - v) / 2, w, h: v }, wide, roots); gold = g; at = was; pose(); shine(); return c; },
    first() { wake(); W.look(e, to, !o.calm); }, light(k) { goldTo = k; wake(); }, size() { fit(); wake(); step(0); draw(); }, wake, step, draw,
    heads(w, b) { return who.map(q => { h.setFromMatrixPosition(q.w.bones.head.matrixWorld); h.y += .95 * q.w.root.scale.y; h.project(W.C); return { x: (h.x + 1) / 2 * w, y: (1 - h.y) / 2 * b, away: h.z > 1 }; }); },
    end() { dead = true; cancelAnimationFrame(raf); if (eye) { W.glass(null); eye.end(); } for (const q of who) { q.halo.geometry.dispose(); if (!q.mine) q.w.dispose(); } W.end(); } };
}
