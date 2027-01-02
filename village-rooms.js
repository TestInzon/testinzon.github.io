/* village-rooms.js · houses one walks into: the Queenslander, the beach box and the country homestead
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026: "Start on all of it", on doors that open. No loading screen: the door swings, one walks in, and while one is inside the roof and the walls before the eye give way softly.
     const R = rooms({ S, H, map, light, eye, me, people, gone })      S: painted3d.js   H: village-houses.js   me() where I am   people() everybody near, me too
     R.ground   room-core.js: where one walks in there       R.step(dt)   once a picture       R.inside   the house I am in ({ e, k }), or null       R.open(i)  how far its door is open, 0 to 1
     R.soon(i)  its room now, please (tests)        R.heard = (what, x, z) => …   a door opens ("open") or falls shut ("shut")
   How it stays light: a room comes when somebody is near its house (tests/light.json: places3d/room-*.gz) and is drawn only while its door is open or I am in it, one room at a time: two drawings.
   The picture of a room and of its door: tools/painted/rooms.py. Checked by tests/check-v2-rooms.js and tests/rooms.mjs */
import { THREE } from './impostor-3d/stage.js';
import { open, shape } from './painted3d.js?v=2.1181.0';
import { roomGround } from './room-core.js?v=2.1181.0';
const BASE = new URL('./places3d/', import.meta.url).href, VER = '?v=1' /* tools/files.js */, soft = (k, a, b, dt) => k + Math.sign(b - k) * Math.min(Math.abs(b - k), dt / a);
export function rooms(o) {
  const { S, H, map, light, eye } = o, G = roomGround(H.all), made = [], files = new Map(), group = new THREE.Group(), E = new THREE.Vector3(); group.name = 'rooms'; G.dress(map);
  /* ── the shapes ── one file for each kind of house */
  const file = kind => { let f = files.get(kind); if (f && !(f.bad && performance.now() - f.bad > 6000)) return f; f = { kind, room: null }; files.set(kind, f); f.ready = open(BASE + 'room-' + kind + (light ? '-s' : '') + '.gz' + VER).then(F => { if (o.gone()) return; f.data = F; }).catch(e => { console.warn('room', kind, e); f.bad = performance.now(); }); return f; };
  const build = f => { if (f.room || !f.data) return; const M = f.data.head.models, one = n => shape(f.data.B, M[n].lods[0]), g = one(f.kind), d = one(f.kind + '-door'), L = f.data.head.room ? f.data.head.room.lamp : [0, 3, 0];
    for (const q of [g, d]) { const T = q.attributes.tint, K = q.attributes.mark, P = q.attributes.position, N = q.attributes.normal; for (let i = 0; i < P.count; i++) { const a = L[0] - P.getX(i), b = L[1] - P.getY(i), c = L[2] - P.getZ(i), l = Math.hypot(a, b, c) || .01, k = q === g ? 1.05 * Math.pow(Math.max(0, 1 - l / 5.4), 1.2) * (.34 + .66 * Math.max(0, (a * N.getX(i) + b * N.getY(i) + c * N.getZ(i)) / l)) : .3; T.setW(i, Math.min(1, k)); K.setW(i, Math.abs(K.getY(i) * 8 - 5) < .4 ? 1 : 0); } made.push(q); }
    f.room = g; f.door = d; f.data = null; };
  const wear = S.home('room'), U = wear.uniforms, cut = H.mesh.material.uniforms, room = new THREE.Mesh(new THREE.BufferGeometry(), wear), leaf = [0, 1].map(() => new THREE.Mesh(new THREE.BufferGeometry(), S.home('leaf'))); leaf[1].material.dispose(); leaf[1].material = leaf[0].material; made.push(room.geometry, wear, leaf[0].material);
  for (const m of [room, ...leaf]) { m.visible = false; m.frustumCulled = false; m.matrixAutoUpdate = false; m.userData.noShadow = 'inside a house, which throws its own'; group.add(m); } room.name = 'room'; leaf[0].name = leaf[1].name = 'room-door';
  const D = new THREE.Object3D(), mat = e => { D.position.set(e.h.x, e.h.y, e.h.z); D.rotation.set(0, e.h.q, 0); D.scale.set(e.h.mir ? -e.h.s : e.h.s, e.h.s, e.h.s); D.updateMatrix(); return D.matrix.clone(); };
  for (const e of G.list) { e.m = mat(e); e.back = e.m.clone().invert(); e.k = 0; e.o = 0; e.wish = 0; e.dx = e.D[0][2]; e.mid = e.to((e.r.box[0] + e.r.box[1]) / 2, 0); e.wide = Math.max(e.r.box[1], -e.r.box[0]) * e.h.s; }
  let now = null /* the one that is drawn */, mine = null;
  /* the doorway of e that p stands before or in */
  const at = (e, p) => { if (Math.abs(p.y - e.floor) > 1.2 * e.h.s || p.riding) return null; const [u, v] = e.in(p.x + (p.ax || 0), p.z + (p.az || 0)), z = e.r.box[3]; if (v < z - .95 || v > e.r.door[1] + 1.25) return null; for (const d of e.D) if (u > d[0] - .35 && u < d[1] + .35) return d[2]; return null; };
  const show = e => { if (now === e) return; now = e; const f = e && files.get(e.h.kind); if (!e || !f || !f.room) { now = null; room.visible = leaf[0].visible = leaf[1].visible = false; cut.uRh.value.set(0, 0, 0, 0); return; } room.geometry = f.room; for (const l of leaf) l.geometry = f.door; room.matrix.copy(e.m); room.matrixWorld.copy(e.m); U.uRb.value.set(...e.r.box); U.uRh.value.set(e.r.y, e.r.top, e.r.top - e.r.y < 2 ? .12 : .26, 0); cut.uRm.value.copy(e.back); };
  const api = { group, ground: G, list: G.list, heard: null, get inside() { return mine; }, open: i => { const e = G.list.find(e => e.i === i); return e ? e.o : 0; }, get drawn() { return now; },
    soon: i => { const e = G.list.find(e => e.i === i), f = file(e.h.kind); return f.ready.then(() => build(f)); },
    /* what is in the way of the eye there: nothing of the house I am in */ clear(x, z) { if (!mine) return false; const [u, v] = mine.in(x, z), f = mine.h.plan.foot; return u > f[0] - 1 && u < f[1] + 1 && v > f[2] - 1 && v < f[3] + 1; },
    step(dt) {
      const me = o.me(); let near = null, d0 = 1e9; mine = null; G.shut.clear();
      if (me) { const p = G.feet(me.x, me.z, me.y); if (p && p.in) mine = p.e; for (const e of G.list) { const d = Math.hypot(e.mid[0] - me.x, e.mid[2] - me.z) - e.wide; if (d < 22 && (!o.open || o.open()) /* not for a spot one is only set down on before the page is there, on the way to somewhere else */) file(e.h.kind); if (d < 14) { const f = files.get(e.h.kind); if (f && f.data) { build(f); break; /* one a picture */ } } if (d < d0) { d0 = d; near = e; } } }
      const ready = e => { const f = files.get(e.h.kind); return !!f && !!f.room; }; if (near && d0 < 3 && !ready(near) && mine !== near) G.shut.add(near.i);
      const P = o.people(); for (const e of G.list) { let x = null; if (ready(e)) for (const p of P) { if (!p || Math.abs(p.x - e.mid[0]) > e.wide + 4 || Math.abs(p.z - e.mid[2]) > e.wide + 4) continue; const q = at(e, p); if (q !== null && (x === null || p === me)) x = q; } e.hold = x !== null ? .7 : Math.max(0, (e.hold || 0) - dt); if (x !== null && x !== e.dx && e.o > 0 && e.r.doors) e.hold = 0; else if (x !== null) e.dx = x;
        const was = e.wish; e.wish = e.hold > 0 ? 1 : 0; if (e.wish !== was && api.heard && Math.hypot(e.mid[0] - (me ? me.x : 1e9), e.mid[2] - (me ? me.z : 1e9)) < 12) { const q = e.to(e.dx, e.r.door[1]); api.heard(e.wish ? 'open' : 'shut', q[0], q[2]); } e.o = soft(e.o, e.wish ? .38 : .55, e.wish, dt); e.k = soft(e.k, .32, e === mine ? 1 : 0, dt); }
      /* one room at a time: the one I am in, the one I just left, the nearest whose door is open */
      let e = mine || (now && (now.k > 0 || now.o > 0) ? now : null); if (!e) { let b = 1e9; for (const q of G.list) if (q.o > 0) { const d = me ? Math.hypot(q.mid[0] - me.x, q.mid[2] - me.z) : 0; if (d < b) { b = d; e = q; } } } show(e && ready(e) ? e : null); if (!now) return;
      e = now; const r = e.r, h = e.h, k = e.k * e.k * (3 - 2 * e.k), s = e.o * e.o * (3 - 2 * e.o), w = r.doors ? r.door[2] / 2 : r.door[2]; E.copy(eye).applyMatrix4(e.back); U.uRe.value.copy(E); { const b = r.box, t = (r.solid || []).find(q => q[4] > 1 && (E.x < b[0] && q[0] < b[0] + .05 || E.x > b[1] && q[1] > b[1] - .05 || E.z < b[2] && q[2] < b[2] + .05 || E.z > b[3] && q[3] > b[3] - .05)); if (t) U.uRs.value.set(t[0] - .2, t[1] + .2, t[2] - .2, t[3] + .2); else U.uRs.value.set(9, 9, 9, 9); } room.visible = k > 0 || s > 0;
      cut.uRh.value.set(r.y, r.top, k, 1); cut.uRd.value.set(e.dx, r.door[1], r.door[2] / 2, r.door[3]); cut.uRf.value.set(...h.plan.foot);
      leaf.forEach((l, i) => { l.visible = i === 0 || !!r.doors; if (!l.visible) return; D.position.set(e.dx + (i ? 1 : -1) * r.door[2] / 2, r.y, r.door[1]); D.rotation.set(0, (r.doors ? -1.9 * (i ? -1 : 1) : 1.72) * s, 0); D.scale.set(i ? -1 : 1, 1, 1); D.updateMatrix(); l.matrix.multiplyMatrices(e.m, D.matrix); l.matrixWorld.copy(l.matrix); });
      leaf[0].material.uniforms.uRh.value.set(0, 0, 0, eyeOut(e) * k); },
    end() { group.removeFromParent(); for (const x of made) x.dispose(); } };
  /* the leaf itself gives way too when it hangs between the eye and the room */ const eyeOut = e => E.z > e.r.box[3] ? 1 : 0;
  return api;
}
