/* tops.js — v2.802.0 · what one stands on here: how high whatever is highest reaches, everywhere in a place, a hand's breadth exact
   ─────────────────────────────────────────────────────────────────
   The owner, 29 Dec 2026: "Should be allowed to glide down to anything while hand gliding or flying down." So roofs, trees, walls, stalls, the mill and the water are all ground to
   somebody. One answer for everybody who asks (flying ride-core.js, walking, jumping): 13pages/friends-together/STAND.md
     const T = tops(parts, { box: [x0, z0, x1, z1], gone(), water, wait })        parts: meshes in the place's own flat metres, more may be added later
     T.y(x, z)        the highest thing there, or -99       T.leaf(x, z)   it sways (a crown, a bush), so one sinks in a little
     T.ready          true once everything that has come so far is in it        T.at   goes up with each part that comes in */
const C = .25;
export function tops(parts, o) {
  const [x0, z0, x1, z1] = o.box, nx = Math.ceil((x1 - x0) / C), nz = Math.ceil((z1 - z0) / C), H = new Float32Array(nx * nz).fill(-99), K = new Uint8Array(nx * nz), done = new WeakSet(), gone = o.gone || (() => false);
  const breath = () => new Promise(r => setTimeout(r, 0)), clock = () => performance.now();
  /* one mesh laid onto the grid from above, triangle by triangle; every few milliseconds the page gets its breath */
  async function lay(m, slice) {
    const g = m.geometry, Q = g.attributes.position, I = g.index, n = I ? I.count : Q.count, M = m.matrixWorld.elements, P = new Float32Array(Q.count * 3), N = g.attributes.night, most = m.userData.core ? Math.min(n, m.userData.core[1] * 3) : n; let t0 = clock();
    for (let i = 0; i < Q.count; i++) { const x = Q.getX(i), y = Q.getY(i), z = Q.getZ(i); for (let k = 0; k < 3; k++) P[i * 3 + k] = M[k] * x + M[4 + k] * y + M[8 + k] * z + M[12 + k]; if (!(i & 4095) && clock() - t0 > slice) { await breath(); if (gone()) return; t0 = clock(); } }
    for (let t = 0; t < most; t += 3) {
      const ia = I ? I.getX(t) : t, ib = I ? I.getX(t + 1) : t + 1, ic = I ? I.getX(t + 2) : t + 2, a = ia * 3, b = ib * 3, c = ic * 3, ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], cx = P[c], cz = P[c + 2], D = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (!(t % 600) && clock() - t0 > slice) { await breath(); if (gone()) return; t0 = clock(); }
      const ay = P[a + 1], by = P[b + 1], cy = P[c + 1], leaf = N && N.itemSize > 3 && N.getW(ia) > 0 ? 1 : 0, u0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / C - .5)), u1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx, cx) - x0) / C - .5)), v0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - z0) / C - .5)), v1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz, cz) - z0) / C - .5)); if (u1 < u0 || v1 < v0) continue;
      const e = -.02, put = (k, y) => { if (y > H[k]) { H[k] = y; K[k] = leaf; } };
      if (Math.abs(D) > 1e-7) for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) { const x = x0 + (u + .5) * C, z = z0 + (v + .5) * C, p = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / D, q = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / D, r = 1 - p - q; if (p < e || q < e || r < e) continue; put(v * nx + u, p * ay + q * by + r * cy); }
      /* what is thinner than a cell (a rail, a post) still counts, where its corners are */
      for (const [x, y, z] of [[ax, ay, az], [bx, by, bz], [cx, cy, cz]]) { const u = Math.floor((x - x0) / C), v = Math.floor((z - z0) / C); if (u >= 0 && v >= 0 && u < nx && v < nz) put(v * nx + u, y); }
    }
  }
  const T = { ready: false, at: 0, cell: C, box: o.box, H, K, nx, nz,
    y(x, z) { const u = Math.floor((x - x0) / C), v = Math.floor((z - z0) / C); return u < 0 || v < 0 || u >= nx || v >= nz ? -99 : H[v * nx + u]; },
    leaf(x, z) { const u = Math.floor((x - x0) / C), v = Math.floor((z - z0) / C); return u >= 0 && v >= 0 && u < nx && v < nz && K[v * nx + u] === 1; },
    async all(skip, slice = 4) { for (let m; m = parts.find(q => q.isMesh && !done.has(q) && !skip.test(q.name)); ) { done.add(m); await lay(m, slice); if (gone()) return T; T.at++; } T.ready = true; return T; } };
  return T;
}
