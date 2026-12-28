/* stickers3d.js : what friends left in a garage, on its walls (My house, the owner, 28 Dec 2026: "Stickers when looked into show who they received
   it from and when"). A sticker lies on whatever is there, a plank wall, a cave, the trunk of a gum tree: every point of it is laid on the
   room's own faces, so nothing has to be typed in for a home but where they go first (PLACES, measured by tools/sticker-places.mjs).
     const K = stickers(S, room, { id, things, calm })
     await K.set([{ key, kind, at }], art, fresh)   what is up, oldest first; at: '' or the numbers of an account; art(kind) -> canvas; fresh: this key comes flying in
     K.tap(ray)  K.lit(key)  K.update(dt)  K.left   the key of what was touched, or ''; the one that is looked at; what found no place here
     K.move(key, ray)                               where it would lie under the finger: the numbers to keep, or null
   Furniture always wins: whoever stands or hangs there already keeps the place, and a sticker goes to the next free one.
   Knows nothing about friends, accounts or words. */
import * as THREE from './vendor/three-0.160.0.module.min.js';
export const SIZE = .58;      // metres, across
const N = 6, EYES = [[-.5, 2.9, 8.7], [1.6, 2.3, 4.6]].map(e => new THREE.Vector3(...e)), CELLS = .3, HP = Math.PI / 2, V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
/* in centimetres x, y, z and which way it looks, in degrees; the first ones are seen from the usual place */
export const PLACES = {
  dolphin: '-219.195.-291.0 -284.197.-291.0 -349.196.20.90 -345.195.-147.90 -322.124.-291.0 -349.257.-126.90 -349.198.-213.90 -346.104.-88.90 -349.131.14.90 -349.263.14.90 227.251.-291.0 -348.130.-151.90 303.257.-291.0 -346.253.-53.90 -349.261.-191.90 -349.133.-218.90 -349.248.-257.90 -190.113.-281.0 -258.98.-288.0 346.195.-146.270 349.215.-210.270 349.138.-180.270',
  wombat: '-353.190.-119.67 -334.189.-184.90 -359.188.-46.90 -337.253.-136.90 -349.116.-98.90 -365.125.-28.67 141.254.-285.0 -346.182.-253.90 226.281.-304.0 68.306.-288.0 -249.115.-303.0 -363.81.-260.90 339.193.-111.270 340.194.-192.270 312.263.-53.270 339.255.-164.270 351.120.-224.270',
  turtle: '-215.195.-289.0 -287.194.-289.0 -349.209.-123.90 -348.209.0.90 -349.209.-190.90 -348.120.-104.90 -348.120.13.90 -349.277.14.90 -347.277.-143.90 -349.209.-255.90 -348.126.-171.90 -348.256.-63.90 289.278.-289.0 -348.269.-218.90 -348.126.-248.90 -212.119.-289.0 -282.114.-289.0 349.209.-162.270 349.224.-227.270 348.130.-127.270 349.130.-201.270 349.277.-173.270',
  cockatoo: '-207.199.-287.0 -275.199.-291.0 -346.192.14.90 -343.193.-144.90 -346.192.-210.90 -316.81.-291.0 -343.232.-51.90 -343.92.-75.90 -346.127.14.90 -342.127.-141.90 178.260.-288.0 -346.254.-179.90 249.266.-291.0 -346.239.-256.90 -346.127.-211.90 -233.137.-291.0 343.193.-144.270 346.231.-200.270 346.148.-192.270 344.113.-133.270',
  koala: '-193.199.-268.0 -247.199.-273.0 -329.196.-208.27 -313.260.-215.57 -312.142.-219.53 280.197.-216.0 -310.86.-213.42 283.144.-213.0 -359.238.-206.334 294.253.-213.27 -363.151.-212.325 320.108.-225.44 -366.92.-217.309',
  platypus: '-263.195.-283.0 -349.189.-112.90 -349.197.-9.90 -349.195.-184.90 -348.249.-138.90 -348.120.-104.90 -347.266.12.90 -349.189.-249.90 -348.119.6.90 -350.251.-52.90 -348.123.-180.90 -347.257.-208.90 -349.84.-234.90 -252.95.-281.0 348.191.-135.270 348.199.-202.270 349.152.-254.270 348.252.-162.270 349.135.-184.270 349.251.-244.270 347.113.-119.270',
  kookaburra: '-240.201.-291.0 -314.200.-291.0 -346.193.-106.90 -346.192.14.90 -346.193.-174.90 -346.124.-91.90 -346.254.-129.90 -346.228.-42.90 -346.127.14.90 -346.176.-238.90 -346.242.-218.90 -343.75.-27.90 -346.124.-157.90 -267.138.-291.0 -345.104.-221.90 -310.89.-288.0 346.193.-130.270 346.127.-124.270',
  kangaroo: '-212.166.-293.0 -252.227.-293.0 -290.172.-293.0 -352.200.-135.90 -352.200.9.90 -352.200.-200.90 -352.200.-68.90 -352.294.-4.90 -352.148.-242.90 -352.258.-243.90 -352.294.-75.90 352.184.-152.270 352.184.-217.270',
  wallaby: '-239.189.-291.0 -308.200.-291.0 -346.197.-130.90 -346.197.-196.90 -346.130.-146.90 192.265.-288.0 263.265.-288.0 200.125.-291.0 -346.157.-249.90 -346.103.-211.90 -240.117.-291.0 -305.117.-291.0 346.195.-134.270 346.130.-146.270 346.249.-260.270',
  magpie: '-207.199.-287.0 -275.199.-291.0 -343.193.-144.90 -342.223.-17.90 -346.192.-210.90 -346.254.-179.90 -343.98.-111.90 -343.236.-82.90 166.267.-289.0 -346.102.13.90 -346.239.-256.90 -233.137.-291.0 -346.127.-178.90 -301.139.-291.0 -346.120.-245.90 -276.79.-291.0 346.193.-174.270 346.127.-167.270 346.242.-131.270' };

/* The room's upright faces in boxes of 30 cm, so that a look at one spot asks only what is near */
export function surface(room) {
  const g = room.group, box = new Map(), tri = [], loose = Object.values(room.pieces || {}), inside = (o, p) => { for (let q = o; q; q = q.parent) if (q === p) return true; return false; }, a = V(), b = V(), c = V(), n = V(), u = V(), lo = V(), hi = V();
  g.updateMatrixWorld(true);
  g.traverse(m => { if (!m.isMesh || !m.visible || !m.material || m.material.transparent || m.geometry.parameters || !m.geometry.attributes.position || m.name && m.name !== 'room' && !/^m-/.test(m.name) || inside(m, room.plate) || inside(m, room.rug) || loose.some(p => inside(m, p))) return;
    const P = m.geometry.attributes.position, I = m.geometry.index, k = I ? I.count : P.count;
    for (let t = 0; t < k; t += 3) { a.fromBufferAttribute(P, I ? I.getX(t) : t).applyMatrix4(m.matrixWorld); if (a.y > 4 || a.y < -.2 || Math.abs(a.x) > 5.2 || a.z > 4 || a.z < -4.4) continue;
      b.fromBufferAttribute(P, I ? I.getX(t + 1) : t + 1).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(P, I ? I.getX(t + 2) : t + 2).applyMatrix4(m.matrixWorld); n.subVectors(b, a).cross(u.subVectors(c, a)); const l = n.length(); if (l < 1e-9) continue; n.divideScalar(l);
      const i = tri.length; tri.push([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, n.x, n.y, n.z]); lo.copy(a).min(b).min(c).divideScalar(CELLS).floor(); hi.copy(a).max(b).max(c).divideScalar(CELLS).floor();
      for (let x = lo.x; x <= hi.x; x++) for (let y = lo.y; y <= hi.y; y++) for (let z = lo.z; z <= hi.z; z++) { const h = x * 4096 + y * 64 + z, L = box.get(h); if (L) L.push(i); else box.set(h, [i]); } } });
  /* the nearest face in front of p, looking along d (length 1), not further than far: [how far, its normal] */
  const near = (p, r) => { const L = new Set(), q = (v, s) => Math.floor((v + s * r) / CELLS); for (let x = q(p.x, -1); x <= q(p.x, 1); x++) for (let y = q(p.y, -1); y <= q(p.y, 1); y++) for (let z = q(p.z, -1); z <= q(p.z, 1); z++) for (const i of box.get(x * 4096 + y * 64 + z) || []) L.add(i); return [...L]; };
  const hit = (L, p, d, far) => { let best = far, at = -1; for (const i of L) { const T = tri[i], ax = T[3] - T[0], ay = T[4] - T[1], az = T[5] - T[2], bx = T[6] - T[0], by = T[7] - T[1], bz = T[8] - T[2], hx = d.y * bz - d.z * by, hy = d.z * bx - d.x * bz, hz = d.x * by - d.y * bx, D = ax * hx + ay * hy + az * hz; if (Math.abs(D) < 1e-12) continue; const f = 1 / D, sx = p.x - T[0], sy = p.y - T[1], sz = p.z - T[2], e = f * (sx * hx + sy * hy + sz * hz); if (e < 0 || e > 1) continue; const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, w = f * (d.x * qx + d.y * qy + d.z * qz); if (w < 0 || e + w > 1) continue; const t = f * (bx * qx + by * qy + bz * qz); if (t > 0 && t < best) { best = t; at = i; } } return at < 0 ? null : [best, tri[at][9], tri[at][10], tri[at][11]]; };
  return { near, hit, all: tri.length, tri };
}
/* A sticker laid on the wall. It is a thing of its own, a little stiff: it lies on the highest of what is under it, bent the way a cave or a trunk bends,
   and bridges the gaps between planks, bamboo and stones. Null where there is an edge, a hole or a corner. at: { p, q }: a point near the wall, the way it looks */
export function lay(F, at, size = SIZE, tilt = 0) {
  const n = V(Math.sin(at.q), 0, Math.cos(at.q)), r = V(Math.cos(at.q), 0, -Math.sin(at.q)), d = n.clone().negate(), o = V(), L = F.near(at.p, size * .75 + .1), H = [], X = [], Y = [], c = Math.cos(tilt), s = Math.sin(tilt); if (!L.length) return null;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = (i / N - .5) * size, y = (.5 - j / N) * size; X.push(x * c - y * s); Y.push(x * s + y * c); const k = X.length - 1; o.copy(at.p).addScaledVector(r, X[k]).addScaledVector(UP, Y[k]).addScaledVector(n, .24); const h = F.hit(L, o, d, .5); if (!h) return null; H.push(.24 - h[0]); }
  /* how the wall lies there, as a gently bent sheet: the six numbers don't disturb each other on an even grid */
  const m = X.reduce((a, x, i) => a + x * x + Y[i] * Y[i], 0) / X.length / 2, B = [() => 1, (x, y) => x, (x, y) => y, (x, y) => x * y, (x, y) => x * x - y * y, (x, y) => x * x + y * y - 2 * m], K = B.map(f => { let a = 0, b = 0; for (let i = 0; i < H.length; i++) { const v = f(X[i], Y[i]); a += v * H[i]; b += v * v; } return a / b; }), on = (x, y) => B.reduce((a, f, i) => a + K[i] * f(x, y), 0);
  let up = 0, off = 0; for (let i = 0; i < H.length; i++) { const e = H[i] - on(X[i], Y[i]); up = Math.max(up, e); off = Math.max(off, Math.abs(e)); } if (off > .058 || Math.hypot(K[4] + K[5], K[3], K[5] - K[4]) > 2.6 || Math.abs(K[2]) > .5) return null;
  const P = []; for (let i = 0; i < H.length; i++) { o.copy(at.p).addScaledVector(r, X[i]).addScaledVector(UP, Y[i]).addScaledVector(n, on(X[i], Y[i]) + up + .008); P.push(o.x, o.y, o.z); }
  return { P, turn: Math.atan(K[1]), mid: V(...P.slice((P.length - 3) / 2, (P.length + 3) / 2)), n, q: at.q };
}
/* the same, looking the way the wall there looks: straight where a wall is straight, else as it is turned */
export function face(F, at, size, tilt) { const near = q => { for (const s of [0, HP, -HP]) if (Math.abs(Math.atan2(Math.sin(q - s), Math.cos(q - s))) < .3) return s; return q; }; let g = null, q = near(at.q); for (let k = 0; k < 4; k++) { g = lay(F, { p: at.p, q }, size, tilt); if (!g) { if (k || q === at.q) return null; q = at.q; continue; } const to = near(q - g.turn); if (Math.abs(Math.atan2(Math.sin(to - q), Math.cos(to - q))) < .05) break; q = to; } return g; }
export const parse = s => { const n = String(s || '').split('.').map(Number); return n.length === 4 && n.every(v => Number.isFinite(v) && Math.abs(v) < 1000) ? { p: V(n[0] / 100, n[1] / 100, n[2] / 100), q: n[3] * Math.PI / 180 } : null; };
export const say = g => [g.mid.x * 100, g.mid.y * 100, g.mid.z * 100, ((g.q * 180 / Math.PI) % 360 + 360) % 360].map(Math.round).join('.');
const tilt = key => { const p = /^@(\d\d?)-/.exec(key); if (p) return +p[1]; let h = 7; for (const c of key) h = (h * 31 + c.charCodeAt(0)) | 0; return (h >>> 3) % 100; }, lean = key => (tilt(key) / 100 - .5) * .26;      // nobody sticks one on quite straight, and it stays the way it is
export function stickers(S, room, o) {
  const root = new THREE.Group(), on = new Map(), pics = new Map(), size = o.id === 'koala' ? .46 : SIZE; let F = null, list = [], art = null, dead = false, seq = 0, held = '', left = [], glow = null, inked; S.add(root);
  const wall = () => F = F || surface(room), over = V(), dir = V(), meet = V(), look = new THREE.Ray(), box = () => Object.values(o.things.here).filter(t => t.kind !== 'rug').map(t => t.box);
  /* free: nothing of the garage's own before it, and no other sticker under it */
  const free = (g, others, deep) => { const B = box(); for (let i = 0; i < g.P.length; i += 9) for (const k of deep ? [.02, .12, .24, .42, .6, .8] : [.02, .12, .24]) { over.set(g.P[i], g.P[i + 1], g.P[i + 2]).addScaledVector(g.n, k); if (B.some(b => b.containsPoint(over))) return false; } return !others.some(x => x.mid.distanceTo(g.mid) < size * .98); };
  const at = (say_, key) => { const a = parse(say_); return a && (lay(wall(), a, size, lean(key)) || lay(wall(), a, size, 0)); };
  /* seen: from where one usually stands, and from nearer by, none of the furniture is before it: a tall clock hides a wall a metre behind it (v2.708.0) */
  const seen = (g, eyes) => { const B = box(); let n = 0; for (let i = 0; i < g.P.length; i += 9) { over.set(g.P[i], g.P[i + 1], g.P[i + 2]).addScaledVector(g.n, .02); if (eyes.some(e => { const d = over.distanceTo(e); look.set(e, dir.subVectors(over, e).divideScalar(d)); return B.some(b => { const h = look.intersectBox(b, meet); return h && h.distanceTo(e) < d; }); })) n++; } return n < 2; };
  const LEVELS = [g => free(g, [], 1) && seen(g, EYES), g => free(g, [], 1) && seen(g, EYES.slice(0, 1)), g => free(g, [], 1), () => true];
  /* first those that somebody gave a place, then the others, oldest first, each at the next free one of PLACES: where nothing hides it, as long as there are such */
  function plan() {
    const done = [], out = new Map(), spots = (PLACES[o.id] || '').split(' '); left = [];
    for (const e of list) if (e.at) { const g = at(e.at, e.key); if (g && free(g, done)) { done.push(g); out.set(e.key, g); } }
    for (const e of list) if (!out.has(e.key)) { const L = spots.map(s => at(s, e.key)).filter(g => g && free(g, done)); let g = null; for (const ok of LEVELS) if (g = L.find(ok)) break; if (g) { done.push(g); out.set(e.key, g); } else left.push(e.key); } return out;
  }
  const I = [], U = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { U.push(i / N, 1 - j / N); if (j < N && i < N) { const k = j * (N + 1) + i; I.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); } }
  function shape(m, g) { m.g = g; const P = new Float32Array(g.P); for (let i = 0; i < P.length; i += 3) { P[i] -= g.mid.x; P[i + 1] -= g.mid.y; P[i + 2] -= g.mid.z; } m.geometry.setAttribute('position', new THREE.BufferAttribute(P, 3)); m.geometry.computeBoundingSphere(); m.position.copy(g.mid); }
  async function pic(kind) { if (!pics.has(kind)) pics.set(kind, Promise.resolve(art(kind)).then(c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })); return pics.get(kind).catch(() => { pics.delete(kind); return null; }); }
  const drop = m => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); };
  async function set(want, draw, fresh, ver) {
    const n = ++seq; if (draw !== art || ver !== undefined && ver !== inked) { for (const p of pics.values()) p.then(t => t && t.dispose(), () => {}); pics.clear(); art = draw; if (ver !== undefined) inked = ver; for (const m of on.values()) m.kind = ''; } list = want.slice(); if (!list.length && !on.size) { left = []; return; }
    const P = plan(), T = await Promise.all(list.map(e => P.has(e.key) ? pic(e.kind) : null)); if (dead || n !== seq) return;
    for (const [k, m] of on) if (!P.has(k)) { drop(m); on.delete(k); }
    list.forEach((e, i) => { const g = P.get(e.key); if (!g || !T[i]) return; let m = on.get(e.key);
      if (!m) { const G = new THREE.BufferGeometry(); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I); m = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ map: T[i], transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.renderOrder = 1; m.userData.stuck = e.key; m.in = e.key === fresh && !o.calm ? 1 : 0; root.add(m); on.set(e.key, m); }
      m.material.map = T[i]; m.kind = e.kind; if (!m.g || say(m.g) !== say(g)) shape(m, g); });
    if (o.changed) o.changed();
  }
  /* furniture came, went or was moved */
  const again = () => { if (list.length) return set(list, art); };
  /* for whoever looks round (aim.js): what lies there and from whom, and it hops when it is used */
  const aimed = ray => { const h = ray.intersectObjects([...on.values()], false)[0], k = h && h.object.userData.stuck, e = k && list.find(e => e.key === k); return e && e.name ? { kind: 'stuck', key: k, name: e.name, far: h.distance } : null; }, nudge = k => { const m = on.get(k); if (m && !m.in) m.scale.setScalar(1.28); };
  const tap = ray => { const h = ray.intersectObjects([...on.values()], false)[0]; return h ? h.object.userData.stuck : ''; };
  const dist = ray => { const h = ray.intersectObjects([...on.values()], false)[0]; return h ? h.distance : 1e9; };
  function lit(key) { held = key; }
  /* under a finger: the wall there, if a sticker can lie on it. Nothing is kept here */
  function where(key, ray) { const f = wall(), r = ray.ray; let best = 30, hit = null; for (const t of f.tri) { const h = tri(r, t, best); if (h) { best = h; hit = t; } } if (!hit || Math.abs(hit[10]) > .75) return null; const p = r.at(best, V()), n = V(hit[9], 0, hit[11]).normalize(); if (n.dot(r.direction) > 0) n.negate(); const g = face(f, { p, q: Math.atan2(n.x, n.z) }, size, lean(key)); return g && g.mid.y > .5 && g.mid.y < 3.3 && free(g, [...on].filter(e => e[0] !== key).map(e => e[1].g)) ? g : null; }
  const a_ = V(), b_ = V(), c_ = V(), h_ = V(), tri = (r, T, far) => { const h = r.intersectTriangle(a_.set(T[0], T[1], T[2]), b_.set(T[3], T[4], T[5]), c_.set(T[6], T[7], T[8]), false, h_); if (!h) return 0; const d = h.distanceTo(r.origin); return d < far ? d : 0; };
  const move = (key, ray) => { const m = on.get(key), g = m && where(key, ray); if (!g) return null; shape(m, g); return say(g); };
  /* the next free place after the one it has: for a button and the keyboard */
  function next(key) { const m = on.get(key); if (!m) return ''; const spots = PLACES[o.id].split(' '), others = [...on].filter(e => e[0] !== key).map(e => e[1].g), was = m.g; let n = spots.findIndex(s => { const p = parse(s); return p.p.distanceTo(was.mid) < .06; }); for (let i = 1; i <= spots.length; i++) { const s = spots[(n + i + spots.length) % spots.length], g = at(s, key); if (g && g.mid.distanceTo(was.mid) > .1 && free(g, others)) { shape(m, g); return say(g); } } return ''; }
  const back = (key, s) => { const m = on.get(key), g = m && at(s, key); if (g) shape(m, g); };
  function update(dt) { for (const [k, m] of on) { if (m.in > 0) { m.in = Math.max(0, m.in - dt / .5); const u = 1 - m.in, s = u < .55 ? 1.9 - .9 * (u / .55) ** 2 : 1 - .07 * Math.sin((u - .55) / .45 * Math.PI) * (1 - u) * 2.2; m.scale.setScalar(s); m.material.opacity = Math.min(1, u * 3); } else { const to = k === held ? 1.1 : 1, s = m.scale.x + (to - m.scale.x) * (o.calm ? 1 : Math.min(1, dt * 12)); m.scale.setScalar(s); m.material.opacity = 1; m.position.copy(m.g.mid).addScaledVector(m.g.n, (s - 1) * .2); m.renderOrder = k === held ? 2 : 1; } } }
  /* where to look from: close before one of them, or all of them at once. all: the wall itself, with nothing on it yet */
  function view(key) { const L = key && on.has(key) ? [on.get(key).g] : [...on.values()].map(m => m.g); const c = V(), n = V(); if (!L.length) { const L2 = PLACES[o.id].split(' ').slice(0, 8).map(parse); for (const p of L2) { c.add(p.p); n.add(V(Math.sin(p.q), 0, Math.cos(p.q))); } c.divideScalar(L2.length); return { c, n: n.normalize(), r: 1.5, one: false }; }
    const lo = V(1e9, 1e9, 1e9), hi = lo.clone().negate(); for (const g of L) { lo.min(g.mid); hi.max(g.mid); n.add(g.n); } c.copy(lo).add(hi).multiplyScalar(.5); let r = 0; for (const g of L) r = Math.max(r, g.mid.distanceTo(c) + size * .62); return { c, n: n.lengthSq() > .01 ? n.normalize() : V(.6, 0, .8), r: L.length > 1 || !key ? Math.max(r, .95) : r, one: !!(key && on.has(key)), all: L.map(g => g.mid) }; }
  return { set, again, tap, aimed, nudge, dist, lit, move, next, back, update, view, has: k => on.has(k), at: k => on.has(k) ? say(on.get(k).g) : '', tilt, get left() { return left; }, get size() { return on.size; }, root, end() { dead = true; for (const m of on.values()) drop(m); for (const p of pics.values()) p.then(t => t && t.dispose(), () => {}); root.removeFromParent(); } };
}
