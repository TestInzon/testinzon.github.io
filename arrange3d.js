/* arrange3d.js : a piece of the garage in the hand (the owner, 26 Dec 2026: "allowing the users a way to adjust where the furnishings go").
   house3d.js hands it the fingers while My house is being arranged; arrange.js has the buttons, the list, undo and the account.
     const A = arranger(F, view)      F: furnish3d.js. view.told(what, name): 'pick', 'move', 'stay' (it stands somewhere new), 'back' (no room there), 'end'
     A.pick(name)   A.nudge(dx, dz)   A.turn(by)   A.away()   A.list()   what stands there, as an account keeps it (shells.js, sayRoom)
     A.where()      where the held piece is on the canvas, for the two buttons beside it
   A finger on a piece moves the piece, along the floor or the wall it belongs to; anywhere else it turns the view as always. Where there is no room
   the piece glows red, and let go there it goes back. room-map.js knows where there is room, and draws the piece in to the nearest place close by. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
import { WALLS } from './room-map.js';
const GOOD = new THREE.Color('#ffffff'), BAD = new THREE.Color('#ff5a4a'), WAS = new THREE.Color(1, 1, 1);
let halo = null; const haloTex = () => { if (halo) return halo; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 20, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.62, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return halo = new THREE.CanvasTexture(c); };
/* a line round the piece: its own shape, a little larger, drawn wherever the piece itself was not (the stencil knows) */
function rim(t, mat) {
  const g = new THREE.Group(); for (const p of t.m.parts) { const G = p.g; if (!G.userData.out) { const P = G.attributes.position, I = G.index, at = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), mm = v => Math.round(v * 1000) + 32768, key = i => (mm(P.getX(i)) * 65536 + mm(P.getY(i))) * 65536 + mm(P.getZ(i));      // its place in millimetres, as one number
      for (let i = 0; i < I.count; i += 3) { const q = [0, 1, 2].map(k => I.getX(i + k)); a.fromBufferAttribute(P, q[0]); b.fromBufferAttribute(P, q[1]).sub(a); c.fromBufferAttribute(P, q[2]).sub(a); b.cross(c); for (const v of q) { const k = key(v), n = at.get(k) || at.set(k, new THREE.Vector3()).get(k); n.add(b); } }
      const N = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) at.get(key(i)) && a.copy(at.get(key(i))).normalize().toArray(N, i * 3); const o = new THREE.BufferGeometry(); o.setAttribute('position', P); o.setIndex(I); o.setAttribute('beside', new THREE.BufferAttribute(N, 3)); G.userData.out = o; }
    const e = new THREE.Mesh(G.userData.out, mat), h = t.parts[p.name]; e.renderOrder = 8; if (h) { e.position.copy(h.home).negate(); h.add(e); g.userData.more = (g.userData.more || []).concat(e); } else g.add(e); }
  t.inner.add(g); return g;
}
export function arranger(F, view) {
  const line = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, uniforms: { c: { value: GOOD.clone() }, w: { value: .02 } }, vertexShader: 'attribute vec3 beside; uniform float w; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position + beside * w, 1.); }', fragmentShader: 'uniform vec3 c; void main() { gl_FragColor = vec4(c, 1.); }' });
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: haloTex(), transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4 })); spot.renderOrder = 2; view.S.add(spot);
  let over = null, wait_ = 0, t = null, B = null, others = [], edge = null, held = null, ok = true, shake = 0, back = null, lift = 0, tint = 0; const P = new THREE.Plane(), hit = new THREE.Vector3(), v = new THREE.Vector3(), eye = new THREE.Vector3(), flat = () => t.kind === 'wall' || t.kind === 'garland';
  const nowAt = x => x.at ? F.from(x.name, x.at) : x.kind === 'wall' || x.kind === 'garland' ? { w: x.pos.q > .1 ? 0 : x.pos.q < -.1 ? 2 : 1, a: Math.abs(x.pos.q) > .1 ? x.pos.z : x.pos.x, y: x.pos.y } : { x: x.pos.x, z: x.pos.z, q: x.pos.q, y: x.kind === 'lamp' || x.kind === 'rug' ? x.pos.y : 0 };
  function off() { if (!t) return; if (edge) { for (const e of edge.userData.more || []) e.removeFromParent(); edge.removeFromParent(); edge = null; } t.mat.color.copy(WAS); t.mat.stencilWrite = false; t = null; B = null; }
  function pick(name) {
    if (t && t.name === name) return true; settle(); off(); t = F.here[name] || null; if (!t) { view.told('pick', ''); return false; }
    others = Object.values(F.here).filter(x => x !== t); B = F.one(others); ok = true; edge = rim(t, line); Object.assign(t.mat, { stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }); view.told('pick', t.name); return true;
  }
  /* where the piece would be: there if it fits, else close by, else there and red */
  function go(a, far = .33) { const p = F.put(t.name, t.m, a, others, B, far); ok = !!p; if (p) { F.stand(t, p); if (t.kind === 'rug') F.rest(); } else { const w = flat() && WALLS[a.w], r = w ? wallPoint(a) : { x: a.x, y: a.y || 0, z: a.z, q: a.q }; F.stand(t, { ...r, at: t.at }); } return ok; }
  const wallPoint = a => a.w === 1 ? { x: a.a, y: a.y, z: -2.55, q: 0 } : { x: a.w ? 3.35 : -3.35, y: a.y, z: a.a, q: WALLS[a.w].q };
  /* the finger on the floor, on a wall, or at the height a lamp hangs */
  function at(ray) {
    if (!flat()) { P.set(v.set(0, 1, 0), -(t.kind === 'lamp' ? held.h : held.h)); if (!ray.ray.intersectPlane(P, hit)) return null; return { ...held.from, x: Math.max(-4, Math.min(4, hit.x - held.dx)), z: Math.max(-3, Math.min(3.4, hit.z - held.dz)) }; }
    let best = null; for (const w of [1, 0, 2]) { P.set(w === 1 ? v.set(0, 0, 1) : v.set(w ? -1 : 1, 0, 0), w === 1 ? 2.62 : 3.42); if (P.normal.dot(ray.ray.direction) >= 0 || !ray.ray.intersectPlane(P, hit)) continue; const a = w === 1 ? hit.x : hit.z, out = w === 1 ? Math.max(0, Math.abs(a) - 3.42) : Math.max(0, -2.62 - a, a - 2.2); if (!best || out < best.out - .01) best = { w, a: a - (w === held.from.w ? held.dx : 0), y: hit.y - held.dz, out }; }
    return best && { w: best.w, a: best.a, y: Math.max(.3, Math.min(3.5, best.y)) };
  }
  /* what a finger means: the piece right under it, or the nearest one a little way round it */
  function under(e, rayAt) { const L = Object.values(F.here).map(x => x.inner), wide = e.pointerType === 'mouse' ? 0 : 16, W = wide ? [[0, 0], ...[...Array(8)].map((x, i) => [Math.cos(i * Math.PI / 4) * wide, Math.sin(i * Math.PI / 4) * wide])] : [[0, 0]]; for (const [x, y] of W) { const h = rayAt(e.clientX + x, e.clientY + y).intersectObjects(L, true).find(q => q.object.userData.thing); if (h) return [h.object.userData.thing, h.point]; } return null; }
  function down(e, rayAt) {
    if (held || e.button) return !!held; const u = under(e, rayAt); if (!u) return false; const fresh = !t || t.name !== u[0]; if (fresh) pick(u[0]); settle(); const from = nowAt(t), p = u[1], ray = rayAt(e.clientX, e.clientY);
    held = { id: e.pointerId, x: e.clientX, y: e.clientY, from, was: { ...t.pos, at: t.at }, on: false, h: t.kind === 'rug' ? .03 : t.kind === 'lamp' ? p.y : Math.min(p.y, .9), dx: 0, dz: 0 }; const a = at(ray); if (!a) { held = null; return true; }
    if (flat()) { held.dx = (a.w === from.w ? a.a : from.a) - from.a; held.dz = a.y - from.y; } else { held.dx = a.x - from.x; held.dz = a.z - from.z; } view.canvas.style.cursor = 'grabbing'; return true;
  }
  function move(e, rayAt) { if (!held) { if (e.pointerType === 'mouse' && !e.buttons) over = { clientX: e.clientX, clientY: e.clientY, pointerType: 'mouse', rayAt }; return false; } if (e.pointerId !== held.id) return true; if (!held.on && Math.hypot(e.clientX - held.x, e.clientY - held.y) < (e.pointerType === 'mouse' ? 3 : 8)) return true; held.on = true; held.due = { x: e.clientX, y: e.clientY, rayAt }; return true; }
  /* a mouse says a thousand times a second where it is, a picture comes sixty times: the place is looked for once for each picture, and once more as the piece is let go */
  function follow() { const d = held && held.due; if (!d) return; held.due = null; const a = at(d.rayAt(d.x, d.y)); if (a) { go(a); view.told('move', t.name); } }
  function up(e) {
    if (!held || e.pointerId !== held.id) return !!held && e.pointerId !== held.id; follow(); const h = held; held = null; view.canvas.style.cursor = ''; if (!h.on) { t.act = 1.2; return true; }
    if (!ok || e.type === 'pointercancel') { home(h.was); view.told('back', t.name); view.react('surprised'); } else if (h.was.x !== t.pos.x || h.was.z !== t.pos.z || h.was.y !== t.pos.y || h.was.q !== t.pos.q) { lift = Math.max(lift, .3); F.after(); view.told('stay', t.name); view.react('happy'); } return true;
  }
  /* back to where it was, softly */
  function home(p) { ok = true; if (view.calm) { F.stand(t, p); return; } back = { t, a: { ...t.pos }, b: p, u: 0 }; }
  function settle() { if (back) { F.stand(back.t, back.b); back = null; } }
  const did = () => { F.after(); view.told('stay', t.name); return true; }, no = () => { shake = 1; view.told('back', t.name); return false; };
  /* one step with a key; on a wall dz goes up and down */
  function nudge(dx, dz) { if (!t || held) return false; settle(); const a = nowAt(t), was = { ...t.pos, at: t.at }; for (const k of [1, 2, 3, 4, 6, 8]) { const b = flat() ? { ...a, a: a.a + (a.w === 0 ? -dx : dx) * k, y: a.y - dz * k } : { ...a, x: a.x + dx * k, z: a.z + dz * k }, p = F.put(t.name, t.m, b, others, B, 0); if (p) { F.stand(t, p); return did(); } } F.stand(t, was); return no(); }
  /* on from wall to wall with a hanging thing, round with a standing one: the next turn that has room */
  function turn(by = Math.PI / 4) {
    if (!t || held) return false; settle(); const a = nowAt(t); if (flat()) { for (const w of [1, 2]) { const b = { w: (a.w + w) % 3, a: a.w === 1 ? -.7 : 0, y: a.y }, p = F.put(t.name, t.m, b, others, B, 3.2); if (p) { F.stand(t, p); return did(); } } return no(); }
    for (let k = 1; k < 8; k++) { const p = F.put(t.name, t.m, { ...a, q: a.q + by * k }, others, B, .3); if (p) { F.stand(t, p); return did(); } } return no();
  }
  function step(dt) { follow(); if (over && !held && (wait_ -= dt) <= 0) { wait_ = .08; view.canvas.style.cursor = under(over, over.rayAt) ? 'grab' : ''; over = null; }
    if (back) { back.u = Math.min(1, back.u + dt * 4.5); const k = 1 - Math.pow(1 - back.u, 3), { a, b, t: q } = back, mix = n => a[n] + (b[n] - a[n]) * k; F.stand(q, back.u === 1 ? b : { x: mix('x'), y: mix('y') + Math.sin(k * Math.PI) * (q.kind === 'floor' ? .18 : 0), z: mix('z'), q: mix('q'), at: b.at }); if (back.u === 1) back = null; }
    if (!t) { spot.material.opacity = Math.max(0, spot.material.opacity - dt * 5); return; } const up_ = held && held.on ? 1 : 0; lift += (up_ - lift) * Math.min(1, dt * (up_ ? 14 : 9)); tint += ((ok ? 0 : 1) - tint) * Math.min(1, dt * 16);
    line.uniforms.c.value.copy(GOOD).lerp(BAD, tint); t.mat.color.setRGB(1 + .06 * lift, 1 - .42 * tint, 1 - .5 * tint); view.C.getWorldPosition(eye); line.uniforms.w.value = Math.max(.008, eye.distanceTo(t.g.position) * .0026) / t.g.scale.y;
    const b = t.box, w = flat(), s = b.getSize(v), mid = b.getCenter(hit); spot.rotation.set(w ? 0 : -Math.PI / 2, w ? t.pos.q : 0, 0); if (w) { const o = .02 - .03; spot.position.set(mid.x, mid.y, mid.z); spot.position.x += Math.sin(t.pos.q) * (-s.x / 2 + o + .02); spot.position.z += Math.cos(t.pos.q) * (-s.z / 2 + o + .02); spot.scale.set((Math.abs(t.pos.q) > .1 ? s.z : s.x) * 1.35, s.y * 1.35, 1); } else { spot.position.set(mid.x, t.kind === 'lamp' ? .045 : t.pos.y + .045, mid.z); spot.scale.set(s.x * 1.5, s.z * 1.5, 1); }
    spot.material.color.copy(GOOD).lerp(BAD, tint); spot.material.opacity += ((held && held.on ? .85 : .5) + tint * .15 - spot.material.opacity) * Math.min(1, dt * 12);
    if (shake > 0) { shake = Math.max(0, shake - dt * 2.4); t.g.position.x = t.pos.x + Math.sin(shake * 26) * .035 * shake; } if (!view.calm && t.kind === 'floor') t.g.position.y = t.pos.y + lift * .06;
  }
  const where = () => { if (!t) return null; const b = t.box, W = view.W(), H = view.H(), L = [], C = view.C; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { v.set(x, y, z).project(C); L.push([(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]); } const X = L.map(p => p[0]), Y = L.map(p => p[1]); return { l: Math.min(...X), r: Math.max(...X), t: Math.min(...Y), b: Math.max(...Y), ok, busy: !!(held && held.on) }; };
  const list = () => Object.values(F.here).map(x => x.at ? [x.name, ...x.at] : [x.name]);
  return { pick, down, move, up, nudge, turn, step, where, list, held: () => !!held, name: () => t ? t.name : '', left: () => F.left, eye: () => t && (held || back) ? t.box.getCenter(new THREE.Vector3()) : null,
    /* the list was changed from outside (undo): what is held stays held */
    again() { const n = t && t.name; off(); if (n && F.here[n]) pick(n); else view.told('pick', ''); }, end() { settle(); off(); spot.removeFromParent(); spot.geometry.dispose(); spot.material.dispose(); line.dispose(); view.canvas.style.cursor = ''; view.told('end', ''); } };
}
