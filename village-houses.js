/* village-houses.js · the village's houses: Queenslanders, Federation houses, terraces, beach boxes, homesteads
   ─────────────────────────────────────────────────────────────────
   The owner, 29 and 30 Dec 2026: "Stylised houses like this. Details like this in the models and texturing", "Is there any Australian themes that we can use for the houses", and yes to all five.
   Our own designs: tools/painted/homes.py draws them, homeplan.py says in numbers where one walks, where the door is, what smokes; pack.py OUT homes writes places3d/homes.gz (everybody) and
   home-KIND.gz (their finest, strong devices, fetched when one comes near). square.py says what stands where, trees.py writes it into the head of square.w3d: `homes`, [[kind, x, y, z, turned, size, looks, mirrored], …]
     const H = await homes({ S, P, id, list, light, eye, sees, lamps, still, files, gone })      S: painted3d.js, whose brush and light they share
     H.group   H.ghosts   shapes nobody sees, for whoever asks what one lands on and what throws shade     H.step(turned)   once a picture     H.finer()   the finest ones may come now
     H.all     [{ kind, x, y, z, q, s, at(p): a place of its plan in the village's metres, plan }]: door, bell, chim, floors (homeplan.py)      H.night(i, k)   how lit house i's windows are, 0 to 1
   How it stays light: however many houses, it is ONE drawing. All their points lie in one long list; each house has its far shape there for good and its nearer one while one is near; when one comes closer
   the nearer shape is written a few thousand points a picture, and only then takes the other's place. What isn't ahead isn't drawn. A house wears its own colours, so a few designs make a village. */
import { THREE } from './impostor-3d/stage.js';
import { open, shape } from './painted3d.js?v=2.1176.0';
const BASE = new URL('./places3d/', import.meta.url).href, VER = '?v=1' /* tools/files.js */, rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const fetchHomes = () => { const p = open(BASE + 'homes.gz' + VER); p.catch(() => {}); return p; };
const lin = v => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4), rgb = h => [1, 3, 5].map(i => lin(parseInt(h.substr(i, 2), 16) / 255)), lum = c => c[0] * .3 + c[1] * .55 + c[2] * .15;
export async function homes(o) {
  const { S, light, eye, list } = o, rest = window.TPGL.breather(8), F = await (o.files || fetchHomes()); if (o.gone()) return null; const PLAN = F.head.plan, group = new THREE.Group(), made = []; group.name = 'homes';
  /* ── the shapes ── fineness 0 comes with its own file, 1 to 3 are in the first one */
  const fine = {}, cache = new Map(), shapeOf = (kind, l) => { const k = kind + l; if (!cache.has(k)) { const f = l ? F : fine[kind], m = f.head.models[kind].lods[l ? l - 1 : 0], g = shape(f.B, m), a = n => g.attributes[n].array; cache.set(k, { n: m.n, P: a('position'), N: a('normal'), T: a('tint'), M: a('mark'), A: a('sunA'), B: a('sunB'), U: a('uv'), I: g.index.array, W: f.B.subarray(m.at + m.slot, m.at + m.slot + m.n) }); } return cache.get(k); };
  const H = list.map(([kind, x, y, z, q, s = 1, look = 0, mir = 0], i) => { const plan = PLAN[kind], c = Math.cos(q), n = Math.sin(q), w = plan.looks[look % plan.looks.length], dye = [null, null, null, null, null]; if (w) for (let k = 0; k < 4; k++) if (w[k] && plan.wear[k + 1]) { const t = rgb(w[k]), b = lum(rgb(plan.wear[k + 1])); dye[k + 1] = t.map(v => v / b); }
    const at = ([a, b, d]) => { a *= mir ? -s : s; d *= s; return [x + a * c + d * n, y + b * s, z - a * n + d * c]; }; return { i, kind, x, y, z, q, s, mir, plan, dye, at, l: 3, far: null, near: null, lit: 1, r: Math.max(plan.side, plan.front) * s }; });
  /* ── the one long list ── */
  const most = H.reduce((m, h) => m + shapeOf(h.kind, 3).n, 0), up = (l, n) => Math.max(0, ...Object.keys(PLAN).filter(k => H.some(h => h.kind === k)).map(k => l ? shapeOf(k, l).n : 47000 /* tests/check-v2-houses.js */)) * n, V = most + (light ? up(1, 2) + up(2, 7) : up(0, 2) + up(1, 7) + up(2, 14)), I = Math.ceil(V * 2.2);
  const A = { position: new Float32Array(V * 3), normal: new Int8Array(V * 4), tint: new Uint8Array(V * 4), mark: new Uint8Array(V * 4), sunA: new Uint8Array(V * 4), sunB: new Uint8Array(V * 4), uv: new Int16Array(V * 2) }, g = new THREE.BufferGeometry(), ix = new Uint32Array(I);
  for (const [n, w] of [['position', 3], ['normal', 4], ['tint', 4], ['mark', 4], ['sunA', 4], ['sunB', 4], ['uv', 2]]) { const a = new THREE.BufferAttribute(A[n], w, !/^(pos|uv)/.test(n)); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); } g.setIndex(new THREE.BufferAttribute(ix, 1)); g.index.setUsage(THREE.DynamicDrawUsage); g.setDrawRange(0, 0); made.push(g);
  const mesh = new THREE.Mesh(g, S.home()); mesh.name = 'houses'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.userData.noShadow = 'its ghosts throw it'; group.add(mesh);
  /* room in it: the gaps between what is there, the first one that is wide enough */
  const used = [], room = n => { let a = 0; for (let k = 0; k <= used.length; k++) { const b = k < used.length ? used[k].at : V; if (b - a >= n) { const u = { at: a, n }; used.splice(k, 0, u); return u; } if (k < used.length) a = used[k].at + used[k].n; } return null; }, free = u => { const k = used.indexOf(u); if (k >= 0) used.splice(k, 1); };
  let first = true; const said = (a, b) => { if (first) return; for (const n in A) { const t = g.attributes[n], w = t.itemSize; t.addUpdateRange(a * w, (b - a) * w); t.needsUpdate = true; } };
  /* one shape of one house, in its place and its colours */
  function* write(h, l) {
    const K = shapeOf(h.kind, l), u = room(K.n); if (!u) return null; const c = Math.cos(h.q) * h.s, n = Math.sin(h.q) * h.s, cq = c / h.s, nq = n / h.s, sg = h.mir ? -1 : 1, w8 = h.q / Math.PI * 4, near = (o.lamps || []).filter(p => Math.hypot(p[0] - h.x, p[2] - h.z) < 8 + h.r), sq_ = v => Math.max(0, Math.min(255, Math.round(Math.sqrt(v) * 255)));
    u.l = l; const S8 = i => { const i0 = Math.floor(i), t = i - i0; return [((i0 % 8) + 8) % 8, (((i0 + 1) % 8) + 8) % 8, t]; }, turn = [0, 1, 2, 3, 4, 5, 6, 7].map(i => S8(h.mir ? w8 - i : i - w8));
    for (let j = 0; j < K.n; j++) {
      if (j && j % 5000 === 0) { said(u.at + j - 5000, u.at + j); yield; }
      const p = u.at + j, a = K.P[j * 3] * sg, b = K.P[j * 3 + 1], d = K.P[j * 3 + 2], X = h.x + a * c + d * n, Y = h.y + b * h.s, Z = h.z - a * n + d * c, na = K.N[j * 4] * sg, nb = K.N[j * 4 + 1], nd = K.N[j * 4 + 2], NX = na * cq + nd * nq, NZ = nd * cq - na * nq;
      A.position[p * 3] = X; A.position[p * 3 + 1] = Y; A.position[p * 3 + 2] = Z; A.normal[p * 4] = NX; A.normal[p * 4 + 1] = nb; A.normal[p * 4 + 2] = NZ;
      const D = h.dye[K.W[j]]; let r = K.T[j * 4], e = K.T[j * 4 + 1], f = K.T[j * 4 + 2]; if (D) { const m = r * r * .3 + e * e * .55 + f * f * .15, v = m / 65025; r = sq_(v * D[0]); e = sq_(v * D[1]); f = sq_(v * D[2]); } A.tint[p * 4] = r; A.tint[p * 4 + 1] = e; A.tint[p * 4 + 2] = f;
      let q = 0; for (const [x, y, z, k] of near) { const ux = x - X, uy = y - Y, uz = z - Z, d2 = ux * ux + uy * uy + uz * uz; if (d2 > 64) continue; const s = Math.sqrt(d2) || .01, m = Math.pow(1 - s / 8, 1.6) * k; q += m * (.22 + .78 * Math.max(0, (ux * NX + uy * nb + uz * NZ) / s / 127)); } A.tint[p * 4 + 3] = Math.min(255, q / 1.3 * 255);
      for (let k = 0; k < 3; k++) A.mark[p * 4 + k] = K.M[j * 4 + k]; /* which rooms have a light on */ const pane = Math.abs(K.M[j * 4 + 1] / 255 * 8 - 5) < .4; A.mark[p * 4 + 3] = pane ? 255 * h.lit * (rnd(h.i * 7.3 + Math.round(a / 1.6) * 3.1 + Math.round(b / 2.2) * 5.7 + Math.round(d / 1.6) * 1.9) < .72 ? 1 : .10) : 0;
      for (let k = 0; k < 8; k++) { const [i0, i1, t] = turn[k], s0 = i0 < 4 ? K.A[j * 4 + i0] : K.B[j * 4 + i0 - 4], s1 = i1 < 4 ? K.A[j * 4 + i1] : K.B[j * 4 + i1 - 4], v = s0 * (1 - t) + s1 * t; if (k < 4) A.sunA[p * 4 + k] = v; else A.sunB[p * 4 + k - 4] = v; }
      A.uv[p * 2] = K.U[j * 2]; A.uv[p * 2 + 1] = K.U[j * 2 + 1]; }
    said(u.at + Math.floor((K.n - 1) / 5000) * 5000, u.at + K.n); return u; }
  /* while the place is made the page goes on: written in one go this was a stop of half a second on a slow laptop (2 Jan 2027) */
  const now = async w => { let r; while (!(r = w.next()).done) { const b = rest(); if (b) await b; } return r.value; }; for (const h of H) { h.far = await now(write(h, 3)); const b = rest(); if (b) await b; }
  /* ── what is drawn ── */
  let dirty = true, job = null, drawn = 0; const seen = h => !h.gone && o.holds(h.x, h.z, h.r + 1);
  function gather() { let n = 0; const L = H.filter(seen).sort((a, b) => a.d - b.d); for (const h of L) { const u = h.near || h.far, K = shapeOf(h.kind, u.l), T = K.I, m = T.length; if (n + m > I) break; if (h.mir) for (let k = 0; k < m; k += 3) { ix[n + k] = T[k] + u.at; ix[n + k + 1] = T[k + 2] + u.at; ix[n + k + 2] = T[k + 1] + u.at; } else for (let k = 0; k < m; k++) ix[n + k] = T[k] + u.at; n += m; } drawn = n; g.setDrawRange(0, n); if (!first) g.index.addUpdateRange(0, n); g.index.needsUpdate = true; mesh.visible = n > 0; dirty = false; }
  /* how fine each wants to be: [up to how far, how many at most] */
  const REACH = light ? [[0, 0], [9, 2], [34, 7]] : [[8, 2], [34, 7], [90, 14]], can = (h, l) => l > 0 || !!fine[h.kind], wish = () => { const L = H.filter(h => !h.gone), n = [0, 0, 0]; for (const h of L) { h.d = Math.max(0, Math.hypot(h.x - eye.x, h.z - eye.z, Math.max(0, eye.y - h.y - 5)) - 3 * h.s); } L.sort((a, b) => a.d - b.d); for (const h of L) { let l = 0; for (; l < 3; l++) if (h.d < REACH[l][0] * (h.l <= l ? 1.14 : 1) && n[l] < REACH[l][1] && can(h, l)) { n[l]++; break; } h.want = l; } };
  const swap = (h, u) => { if (h.near) free(h.near); h.near = u; h.l = u ? u.l : 3; dirty = true; };
  /* the nearest first; what is to grow plain goes at once, for that needs no writing */
  function choose() { for (const h of H) if (!h.gone && h.want === 3 && h.near) swap(h, null); let b = null; for (const h of H) if (!h.gone && h.want < 3 && h.want !== h.l && (!b || (h.l > h.want ? 0 : 1e3) + h.d < b[0])) b = [(h.l > h.want ? 0 : 1e3) + h.d, h]; if (!b) return; const h = b[1]; job = { h, l: h.want, w: write(h, h.want) }; }
  const last = new THREE.Vector3(1e9, 0, 0); let asked = new Set(), may = false;
  const load = async kind => { if (light || asked.has(kind)) return; asked.add(kind); try { const f = await open(BASE + 'home-' + kind + '.gz' + VER); if (o.gone()) return; fine[kind] = f; last.set(1e9, 0, 0); } catch (e) { asked.delete(kind); } };
  /* ── what nobody sees ── each house's plain shape where it stands: what one lands on, what stops the eye, what throws the shade. The same numbers for all houses of a kind */
  const ghostOf = (h, i) => { const l = Math.hypot(h.x, h.z) < 32 ? 1 : 2, key = 'g' + h.kind + l + h.mir; if (!cache.has(key)) { const K = shapeOf(h.kind, l), P = h.mir ? K.P.map((v, k) => k % 3 ? v : -v) : K.P, T = Uint16Array.from(K.I); if (h.mir) for (let k = 0; k < T.length; k += 3) { const t = T[k + 1]; T[k + 1] = T[k + 2]; T[k + 2] = t; } cache.set(key, { p: new THREE.BufferAttribute(P, 3), i: new THREE.BufferAttribute(T, 1) }); }
    const c = cache.get(key), b = new THREE.BufferGeometry(); b.setAttribute('position', c.p); b.setIndex(c.i); b.computeBoundingBox(); made.push(b); const m = new THREE.Mesh(b); m.name = 'near-house' + i; m.position.set(h.x, h.y, h.z); m.rotation.y = h.q; m.scale.setScalar(h.s); m.visible = false; m.matrixAutoUpdate = false; m.updateMatrix(); m.updateMatrixWorld(true); m.userData = { ghost: true, home: i, core: [0, c.i.count / 3], end: c.i.count / 3, plain: [], world: b.boundingBox.clone().applyMatrix4(m.matrixWorld) }; group.add(m); if (o.still) o.still.mesh(m); return m; }, ghosts = []; for (const h of H) { ghosts.push(ghostOf(h, h.i)); const b = rest(); if (b) await b; }
  wish(); { let k = 0; while (k++ < 40) { choose(); if (!job) break; const u = await now(job.w); if (!u) { job = null; break; } swap(job.h, u); job = null; } } gather(); first = false;
  const api = { group, mesh, ghosts, all: H, /* (tests) */ seen, plan: PLAN, get tris() { return drawn / 3; },
    step(turned) { if (turned || eye.distanceTo(last) > 1.5) { last.copy(eye); wish(); dirty = true; if (may) for (const h of H) if (h.d < 26) load(h.kind); }
      if (!job) choose(); if (job) { const r = job.w.next(); if (r.done) { const { h } = job; job = null; if (r.value) swap(h, r.value); else h.want = h.l; } } if (dirty) gather(); },
    /* all of it now, for a picture that stands (tests) */ whole() { last.set(1e9, 0, 0); for (let i = 0; i < 4000; i++) { api.step(false); if (!job && !H.some(h => !h.gone && h.want !== h.l)) break; } },
    async finer() { if (light) return; may = true; for (const k of new Set(H.filter(h => Math.hypot(h.x, h.z) < 32).map(h => h.kind))) { await load(k); if (o.gone()) return; await new Promise(r => setTimeout(r, 30)); } },
    night(i, k) { const h = H[i]; h.lit = k; for (const u of [h.far, h.near]) if (u) { const K = shapeOf(h.kind, u.l); for (let j = 0; j < K.n; j++) if (Math.abs(K.M[j * 4 + 1] / 255 * 8 - 5) < .4) A.mark[(u.at + j) * 4 + 3] = 255 * k; const t = g.attributes.mark; t.addUpdateRange(u.at * 4, u.n * 4); t.needsUpdate = true; } },
    /* f(x, y, z): something else was built there */ fell(f) { for (const h of H) if (!h.gone && f(h.x, h.y + 1, h.z)) { h.gone = true; swap(h, null); free(h.far); ghosts[h.i].geometry.setIndex([]); ghosts[h.i].userData.core = [0, 0]; ghosts[h.i].userData.end = 0; ghosts[h.i].removeFromParent(); } },
    stats: () => H.map(h => [h.kind, h.l, Math.round(h.d)]), end() { group.removeFromParent(); for (const x of made) x.dispose(); } };
  return api;
}
