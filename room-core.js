/* room-core.js · the rooms one can walk into, for feet: the Queenslander, the beach box and the homestead (village-rooms.js draws them)
   ─────────────────────────────────────────────────────────────────
   The owner, 30 Dec 2026, on houses one can go into: "Start on all of it".
   Numbers only: no page, no 3D (tests/check-v2-rooms.js runs it as it is). Each house's plan (tools/painted/homeplan.py) says under `room`, in the house's own metres:
     box [x0, x1, z0, z1] the walls from inside    y the floor    top the ceiling    door [x, z, wide, high]    doors [x, …] when there are several    out how far in front its doorway counts
     solid [[x0, x1, z0, z1, high], …] what stands in it    seats [[x, z, high, turned], …]    read / look / play [x, z] where one does that    lamp [x, y, z]    ramp the threshold goes down to the ground
     const R = roomGround(H.all)
        R.at(x, z, y)     null, or { r, u, v, l, in, door, solid }: the room at that spot, the spot in the house's own metres, inside it, in its doorway, else in its wall
        R.floor / R.wall / R.kind / R.base / R.who / R.roof     what move-ground.js answers there; undefined: this is no room, ask the village
        R.dress(map)      map.free, map.height and map.kind know the rooms from then on; map.outer keeps what they said before, for wheels and for whoever looks from outside
   Everybody's page works with the same numbers, so somebody seen from afar walks through the same doorway. */
export const WALL = .24, REACH = .5;
export function roomGround(homes) {
  const list = [], cells = new Map(), C = 4;
  homes.forEach((h, i) => { const r = h.plan && h.plan.room; if (!r || h.gone) return; const c = Math.cos(h.q), n = Math.sin(h.q), D = (r.doors || [r.door[0]]).map(x => [x - r.door[2] / 2, x + r.door[2] / 2, x]), e = { h, i, r, D, c, n, out: r.out, floor: h.y + r.y * h.s, top: h.y + r.top * h.s };
    e.in = (x, z) => { const a = x - h.x, b = z - h.z, u = (a * c - b * n) / h.s; return [h.mir ? -u : u, (a * n + b * c) / h.s]; }; e.to = (u, v, y = r.y) => { const a = (h.mir ? -u : u) * h.s, d = v * h.s; return [h.x + a * c + d * n, h.y + y * h.s, h.z - a * n + d * c]; }; e.turn = q => h.q + (h.mir ? -q : q);
    list.push(e); const [x0, x1, z0, z1] = r.box, P = [[x0 - WALL, z0 - WALL], [x1 + WALL, z0 - WALL], [x0 - WALL, r.out], [x1 + WALL, r.out]].map(([u, v]) => e.to(u, v)), X = P.map(p => p[0]), Z = P.map(p => p[2]);
    for (let a = Math.floor(Math.min(...X) / C); a <= Math.floor(Math.max(...X) / C); a++) for (let b = Math.floor(Math.min(...Z) / C); b <= Math.floor(Math.max(...Z) / C); b++) { const k = a * 1000 + b; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(e); } });
  const shut = new Set() /* houses whose room isn't drawn yet, right before me: a wall as before */;
  /* y left out: as if one stood on its floor */
  function at(x, z, y) {
    const L = cells.get(Math.floor(x / C) * 1000 + Math.floor(z / C)); if (!L) return null;
    for (const e of L) { if (e.h.gone || shut.has(e.i)) continue; const r = e.r, s = e.h.s, b = r.box, l = y === undefined || y < -50 ? r.y : (y - e.h.y) / s; if (l > r.top || l < r.y - (r.ramp ? 1.1 : 1.2)) continue; const [u, v] = e.in(x, z); if (u < b[0] - WALL || u > b[1] + WALL || v < b[2] - WALL || v > r.out) continue;
      const door = v >= b[3] && e.D.some(d => u > d[0] && u < d[1]); if (door) return { e, u, v, l, in: false, door: true, up: 0 }; if (v > b[3] + WALL) continue; const inside = u > b[0] && u < b[1] && v > b[2] && v < b[3]; if (!inside) return { e, u, v, l, in: false, door: false, up: 0 };
      let up = 0; for (const q of r.solid) if (u > q[0] && u < q[1] && v > q[2] && v < q[3] && q[4] > up) up = q[4]; return { e, u, v, l, in: true, door: false, up }; }
    return null; }
  const low = p => { const r = p.e.r, d = r.ramp && p.door ? Math.min(1, Math.max(0, (p.v - r.ramp[0]) / (r.ramp[1] - r.ramp[0]))) : 0; return p.e.h.y + r.y * (1 - d) * p.e.h.s; };
  /* who asks: a room is there for whoever stands in it or in its doorway. From outside, the house is as shut as any other: one climbed up its wall and found the floor inside like a ledge */
  let side; const seen = (x, z, y) => { const p = at(x, z, y); return p && side !== undefined && side !== p.e && !p.door ? null : p; };
  /* where somebody's feet are: with 1.25 m of body under its ceiling. Whoever is higher stands on the roof, whose eaves hang lower than the ceiling */ const feet = (x, z, y) => { const p = at(x, z, y); return p && y !== undefined && y > p.e.top - 1.1 ? null : p; };
  const inn = (x, z) => { const p = at(x, z); return p && p.in ? p.e : null; };
  const G = { list, at, feet, shut, side(s) { if (!s) { side = undefined; return; } const p = feet(s.x, s.z, s.y); side = p && (p.in || p.door) ? p.e : 0; },
    floor(x, z, y) { const p = seen(x, z, y); if (!p) return undefined; const f = low(p), t = f + p.up * p.e.h.s; return p.up && y >= t - REACH ? t : f; },
    wall(x, z, y, was) { const p = seen(x, z, y); if (!p) { const q = side === undefined ? null : at(x, z); /* from outside the house is one block up to its roof: its floor showed under the eaves like a shelf, and one climbed in */ return q && !q.door && q.e !== side ? Math.max(was(x, z, y), was(x, z, q.e.top + 6)) : undefined; } if (p.in || p.door) return low(p) + p.up * p.e.h.s; return Math.max(was(x, z, y), y + 9) /* no edge up there that hands could find: one was out through the wall */; },
    kind(x, z, y) { return seen(x, z, y) ? 'wood' : undefined; },
    base(x, z, y) { const p = seen(x, z, y); return p ? (p.in || p.door) && !p.up && Math.abs(y - low(p)) < .3 : undefined; },
    /* nobody climbs up a room's wall from inside */ who(x, z, s) { if (!s) return false; const p = feet(s.x, s.z, s.y); if (!p || !p.in) return false; const q = at(x, z, s.y); return !q || !q.in; },
    /* what one's head meets */ roof(x, z, y) { const p = at(x, z, y); return p && p.in ? p.e.top : Infinity; },
    dress(map) { const o = map.outer = { free: map.free, height: map.height, kind: map.kind, way: map.way }; map.rooms = G; map.free = (x, z) => { const p = at(x, z); return p ? (p.in || p.door) && !p.up : o.free(x, z); }; map.height = (x, z) => { const p = at(x, z); return p && (p.in || p.door) ? low(p) : o.height(x, z); }; map.kind = (x, z) => { const p = at(x, z); return p && (p.in || p.door) ? 'wood' : o.kind(x, z); };
      /* a tapped way into a room, out of it or through it goes by its door: the village's own table of ways knows the houses only as blocks, and led whoever turned round for a photo out through the wall (2 Jan 2027) */
      if (o.way) map.way = (x0, z0, x1, z1) => { const a = inn(x0, z0), b = inn(x1, z1); if (!a && !b) return o.way.call(map, x0, z0, x1, z1); if (a === b) return [[x0, z0], [x1, z1]];
        const gate = (e, x, z) => { const u = e.in(x, z)[0], d = e.D.reduce((p, q) => Math.abs(q[2] - u) < Math.abs(p[2] - u) ? q : p), q = [e.to(d[2], e.r.box[3] - .45), e.to(d[2], e.out + .5)].map(q => [q[0], q[2]]); return q; }, A = a ? gate(a, x0, z0) : [], B = b ? gate(b, x1, z1).reverse() : [], from = A[1] || [x0, z0], to = B[0] || [x1, z1], mid = Math.hypot(from[0] - to[0], from[1] - to[1]) < .3 ? [] : o.way.call(map, ...from, ...to); if (!mid) return null; const L = [[x0, z0], ...A, ...mid, ...B, [x1, z1]]; return L.filter((q, i) => !i || Math.hypot(q[0] - L[i - 1][0], q[1] - L[i - 1][1]) > .05); };
      return map; },
    /* the room a spot lies in, its doorway not counted; null out of doors */ in: inn };
  return G;
}
