/* walk3d.js — v2.560.0, v2.596.0 · through your own garage in the eyes of your character (house3d.js, look-around.js).
   The owner, 26 Dec 2026: "Look around : looks good, and can even go in the POV of the avatar and move around. For people viewing
   another person profile just the regular look around."
     const F = walker({ S, C, who: () => character, out: () => [what is no obstacle], calm })
     F.on(true|false)    into the character's head, and back to where the camera stood, at once: look-around.js closes the eyes for that moment
     F.push(side, ahead, turn) the thumb pad or the keys, each -1 to 1      F.look(dx, dy) in radians      F.to(ray) walk to where the floor was tapped
     F.step(dt)          F.apply(fov)   after the room's own camera is set     F.mix   0 outside, 1 inside
   Eyes at that character's own height, slow, never bobbing: a view that nods makes people feel sick. What stands there is measured from
   the room itself as the walk begins (furnishings, vehicle, walls, plants), so whatever somebody arranged is in the way where it stands. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
const CELL = .06, X0 = -6, Z0 = -3.4, NX = 200, NZ = 196, WIDE = .27, STEP = .30, SPEED = 1.25, PACE = .62, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const cell = (x, z) => { const i = Math.floor((x - X0) / CELL), k = Math.floor((z - Z0) / CELL); return i < 0 || k < 0 || i >= NX || k >= NZ ? -1 : k * NX + i; };
/* where the home was painted for eyes: the room and what lies before it, narrower to the sides of the house */
export const within = (x, z) => z > -2.25 && z < 7.2 && Math.abs(x) < (z < 3.4 ? 3.25 : 3.25 + (z - 3.4) * .5);
/* what of these meshes stands between the knees and the eyes, and how high the floor is */
export function survey(S, skip, tall) {
  const full = new Uint8Array(NX * NZ), shut = new Uint8Array(NX * NZ), floor = new Float32Array(NX * NZ).fill(-99), a = new THREE.Vector3(), b = a.clone(), c = a.clone(), n = a.clone(), u = a.clone();
  S.updateMatrixWorld(true);
  const go = o => { if (!o.visible || skip.includes(o)) return; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.name !== 'land' && !(o.material.transparent && o.name !== 'ground') && o.geometry.attributes.position) mesh(o); o.children.forEach(go); };
  const mesh = m => { const P = m.geometry.attributes.position, I = m.geometry.index, N = I ? I.count : P.count, at = i => I ? I.getX(i) : i;
    for (let t = 0; t < N; t += 3) { a.fromBufferAttribute(P, at(t)).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(P, at(t + 1)).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(P, at(t + 2)).applyMatrix4(m.matrixWorld);
      const lo = Math.min(a.y, b.y, c.y), hi = Math.max(a.y, b.y, c.y); if (hi < -2 || lo > tall || Math.max(a.x, b.x, c.x) < X0 || Math.min(a.x, b.x, c.x) > -X0 || Math.min(a.z, b.z, c.z) > 8 || Math.max(a.z, b.z, c.z) < Z0) continue;
      n.crossVectors(b.clone().sub(a), u.copy(c).sub(a)); const len = n.length() || 1, flat = Math.abs(n.y) / len > .55, k = Math.min(400, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / (CELL * .7)));
      for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) { const p = i / k, q = j / k, r = 1 - p - q, x = a.x * p + b.x * q + c.x * r, z = a.z * p + b.z * q + c.z * r, y = a.y * p + b.y * q + c.y * r, g = cell(x, z); if (g < 0) continue;
        if (flat && y < .30 && y > floor[g]) floor[g] = y; if (y > .30 && y < tall) full[g] = 1; } } };
  go(S);
  // outside, below the floor of the house, things begin lower: what reaches 30 cm over its own ground stands in the way, and was counted above only from .30 up
  const R = Math.ceil(WIDE / CELL), ring = []; for (let k = -R; k <= R; k++) for (let i = -R; i <= R; i++) if (Math.hypot(i, k) * CELL <= WIDE) ring.push([i, k]);
  for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) { const g = k * NX + i; if (!within(X0 + (i + .5) * CELL, Z0 + (k + .5) * CELL)) shut[g] = 1; else if (floor[g] < -50) { if (Math.abs(X0 + (i + .5) * CELL) < 3.3 && Z0 + (k + .5) * CELL < 3.8) floor[g] = 0; else shut[g] = 1; } if (full[g]) for (const [p, q] of ring) { const x = i + p, z = k + q; if (x >= 0 && z >= 0 && x < NX && z < NZ) shut[z * NX + x] = 1; } }
  // only the one large piece that hangs together: nobody begins in a pocket between two things, or on a ledge below the deck
  const part = new Int32Array(NX * NZ); let best = 0, most = 0, n_ = 0; for (let s = 0; s < NX * NZ; s++) { if (shut[s] || part[s]) continue; part[s] = ++n_; const L = [s];
    for (let h = 0; h < L.length; h++) for (const d of [1, -1, NX, -NX]) { const g = L[h] + d; if (g >= 0 && g < NX * NZ && !part[g] && !shut[g] && Math.abs(floor[g] - floor[L[h]]) <= STEP) { part[g] = n_; L.push(g); } } if (L.length > most) { most = L.length; best = n_; } }
  for (let g = 0; g < NX * NZ; g++) if (part[g] !== best) shut[g] = 1;
  return { full, shut, floor, clear: (x, z) => { const g = cell(x, z); return g >= 0 && !shut[g]; }, y: (x, z) => { const g = cell(x, z); return g < 0 || floor[g] < -50 ? 0 : floor[g]; } };
}
/* the middle of the face as each of them stands (measured), Lumi a little lower and Roo a little higher: a small one and a tall one see another room */
const EYES = { finn: 1.43, wommy: 1.41, lumi: 1.12, sunny: 1.10, koda: 1.41, paddy: 1.50, kiki: 1.40, maggie: 1.60, roo: 1.70, wally: 1.35 };
const GHOST = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
export function walker(H) {
  let M = null, on = false, mix = 0, yaw = 0, pitch = 0, yawTo = 0, pitchTo = 0, x = 0, z = 0, y = 0, tall = 1.3, vx = 0, vz = 0, side = 0, ahead = 0, veer = 0, way = null, gone = 0, hid = [], stood = null; const e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3();
  const near = (tx, tz) => { if (M.clear(tx, tz)) return [tx, tz]; for (let r = CELL; r < 4; r += CELL) for (let i = 0, n = Math.ceil(r * 40); i < n; i++) { const a = i / n * Math.PI * 2, p = tx + Math.cos(a) * r, s = tz + Math.sin(a) * r; if (M.clear(p, s)) return [p, s]; } return null; };
  const passes = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (CELL * .5)); let h = M.y(x0, z0); for (let i = 1; i <= n; i++) { const p = x0 + (x1 - x0) * i / n, s = z0 + (z1 - z0) * i / n; if (!M.clear(p, s)) return false; const g = M.y(p, s); if (Math.abs(g - h) > STEP) return false; h = g; } return true; };
  /* the shortest way round what stands there, as straight as it can be */
  const route = (tx, tz) => { const from = cell(x, z), dist = new Float32Array(NX * NZ).fill(1e9), back = new Int32Array(NX * NZ).fill(-1), L = [from]; dist[from] = 0; let best = from, far = 1e9;
    for (let h = 0; h < L.length; h++) { const g = L[h], i = g % NX, k = (g - i) / NX, d = Math.hypot(X0 + (i + .5) * CELL - tx, Z0 + (k + .5) * CELL - tz); if (d < far) { far = d; best = g; }
      for (const [p, s] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = i + p, b = k + s, n = b * NX + a; if (a < 0 || b < 0 || a >= NX || b >= NZ || M.shut[n] || Math.abs(M.floor[n] - M.floor[g]) > STEP || p && s && (M.shut[k * NX + a] || M.shut[b * NX + i])) continue; const w = dist[g] + (p && s ? 1.414 : 1); if (w < dist[n] - 1e-4) { dist[n] = w; back[n] = g; L.push(n); } } }
    const P = []; for (let g = best; g >= 0 && g !== from; g = back[g]) P.push([X0 + (g % NX + .5) * CELL, Z0 + (Math.floor(g / NX) + .5) * CELL]); P.reverse(); const out = []; let at = [x, z], i = 0; while (i < P.length) { let j = P.length - 1; while (j > i && !passes(...at, ...P[j])) j -= Math.max(1, (j - i) >> 3); at = P[j]; out.push(at); i = j + 1; } return out; };
  const F = {
    get mix() { return mix; }, get inside() { return on; }, get at() { return { x, z, y, yaw, pitch, tall, walking: !!way || Math.hypot(vx, vz) > .02, gone }; }, get map() { return M; },
    on(yes) { if (on === !!yes) return; on = !!yes; side = ahead = veer = vx = vz = 0; way = null; if (!on) { back(); mix = 0; seen(); return; }
      const w = H.who(), root = w.root; stood = root.parent && root.parent.isScene ? { p: root.position.clone(), q: root.rotation.y } : null; w.root.updateMatrixWorld(true); v.setFromMatrixPosition(root.matrixWorld);
      tall = EYES[w.id] || 1.4; M = survey(H.S, H.out(), Math.max(1.05, tall + .12)); const s = near(stood ? v.x : -1.5, stood ? v.z : 1.2) || [0, 3]; [x, z] = s; y = M.y(x, z);
      // first of all they look into their own room
      yaw = yawTo = Math.atan2(x - .2, z + 1.6); pitch = pitchTo = -.05; mix = 1; hide(); },
    /* something new came into the room, or they changed clothes: measured again, and on they go from the same spot */
    again() { if (!on) return; const w = H.who(), root = w.root; stood = root.parent && root.parent.isScene ? { p: root.position.clone(), q: root.rotation.y } : null; hide(); M = survey(H.S, H.out(), Math.max(1.05, tall + .12)); const s = near(x, z); if (s) [x, z] = s; way = null; follow(); },
    push(a, b, c = 0) { side = clamp(a, -1, 1); ahead = clamp(b, -1, 1); veer = c; if (side || ahead) way = null; },
    look(dx, dy) { yawTo += dx; pitchTo = clamp(pitchTo + dy, -1.0, .8); if (way) way.free = true; },
    to(ray) { if (!on) return false; const o = ray.ray.origin, d = ray.ray.direction; let p = null; for (let t = .2; t < 14; t += .04) { const a = o.x + d.x * t, b = o.z + d.z * t, h = o.y + d.y * t; if (cell(a, b) < 0) break; if (h <= M.y(a, b) + .02) { p = [a, b]; break; } if (h > .3 && h < tall && M.full[cell(a, b)]) { p = [a, b]; break; } } if (!p) return false; const s = near(...p); if (!s) return false; way = route(...s); if (!way.length) { way = null; return false; } if (H.calm) { [x, z] = way[way.length - 1]; y = M.y(x, z); way = null; } return true; },
    step(dt) { if (!on) return; const g = 1 - Math.exp(-dt * 16);
      let tx = 0, tz = 0; const l = Math.max(1, Math.hypot(side, ahead)), a = side / l, f = ahead / l;
      if (way) { const [px, pz] = way[0], d = Math.hypot(px - x, pz - z), last = way.length === 1; if (d < (last ? .04 : .12)) { way.shift(); if (!way.length) way = null; } else { const s = SPEED * (last ? clamp(d / .5, .22, 1) : 1); tx = (px - x) / d * s; tz = (pz - z) / d * s; if (!way.free && d > .25) { let t = Math.atan2(-(px - x), -(pz - z)) - yawTo; t -= Math.round(t / (2 * Math.PI)) * 2 * Math.PI; yawTo += t * (1 - Math.exp(-dt * 2.2)); pitchTo += (-.05 - pitchTo) * (1 - Math.exp(-dt * 1.5)); } } }
      else { tx = (Math.cos(yaw) * a - Math.sin(yaw) * f) * SPEED; tz = (-Math.sin(yaw) * a - Math.cos(yaw) * f) * SPEED; }
      yawTo -= veer * dt * 1.7; const k = 1 - Math.exp(-dt * 9); vx += (tx - vx) * k; vz += (tz - vz) * k; yaw += (yawTo - yaw) * g; pitch += (pitchTo - pitch) * g;
      const h = M.y(x, z), free = (p, s) => M.clear(p, s) && Math.abs(M.y(p, s) - h) <= STEP, nx = x + vx * dt, nz = z + vz * dt; let ox = x, oz = z;
      if (free(nx, nz)) { x = nx; z = nz; } else if (free(nx, z)) { x = nx; vz = 0; } else if (free(x, nz)) { z = nz; vx = 0; } else { vx = vz = 0; if (way) { const g = cell(x, z), i = g % NX, q = 1 - Math.exp(-dt * 10); x += (X0 + (i + .5) * CELL - x) * q; z += (Z0 + ((g - i) / NX + .5) * CELL - z) * q; } if (way && (way.held = (way.held || 0) + 1) > 24 && way.length === 1) way = null; }      // along a wall, never through it
      const was = Math.floor(gone / PACE); gone += Math.hypot(x - ox, z - oz); if (Math.floor(gone / PACE) > was && H.stepped) H.stepped(z > 3.2 || M.y(x, z) < -.12); if (way) { way.t = (way.t || 0) + dt; if (way.t > 14) way = null; } y += (M.y(x, z) - y) * (1 - Math.exp(-dt * 9)); follow(); },
    /* the room's own camera has been set: now it goes into the head. An upright phone sees less to the sides, a wide window no more than is calm */
    apply() { if (!on) return; const C = H.C; C.position.set(x, y + tall, z); C.quaternion.setFromEuler(e.set(pitch, yaw, 0)); C.fov = C.aspect > 1 ? clamp(2 * Math.atan(Math.tan(.66) / C.aspect) * 57.3, 46, 62) : 58; C.near = .06; C.updateProjectionMatrix(); }
  };
  /* one's own body isn't drawn, but its shadow walks along. Each mesh of the body gets another material for that time; the materials themselves
     stay as they are, because others wear them too: the whole glider vanished with its pilot's jacket (the owner, 27 Dec 2026: "intermittent hang glider missing") */
  const hide = () => { seen(); H.who().root.traverse(o => { if (o.isMesh) { hid.push([o, o.material]); o.material = GHOST; } }); };
  const seen = () => { for (const [o, m] of hid) if (o.material === GHOST) o.material = m; hid = []; };
  const follow = () => { if (!stood) return; const r = H.who().root; r.position.x = x; r.position.z = z; r.rotation.y = yaw + Math.PI; };
  const back = () => { if (stood) { const r = H.who().root; r.position.copy(stood.p); r.rotation.y = stood.q; } };
  return F;
}
