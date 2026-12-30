// check-v2-houses: the village's houses (village-houses.js, tools/painted/homes.py). No browser needed.
// The owner, 29 and 30 Dec 2026: "Make the houses look good", Australian ones, all five kinds; no two neighbours alike, stairs and verandahs one can walk on, whole from every side, light enough for slow devices.
//   node tests/check-v2-houses.js      Fails here? "nothing in the way": a lamp, a bench or a trunk stands on a house's steps (square.py). "alike": lookless() there. "walk": settle() there or a plan in homeplan.py.
const fs = require("fs"), path = require("path"), zlib = require("zlib"), root = path.join(__dirname, "..", "places3d");
let n = 0, bad = 0; const check = (t, ok) => { n++; if (!ok) { bad++; console.log("FAIL  " + t); } };
const pack = f => { const z = fs.readFileSync(path.join(root, f)), b = zlib.gunzipSync(z), l = b.readUInt32LE(4); return { kb: z.length / 1024, head: JSON.parse(b.subarray(8, 8 + l)), B: b.subarray(8 + l) }; };
const F = pack("homes.gz"), PLAN = F.head.plan, KINDS = Object.keys(PLAN);
check("the houses' file is " + F.kb.toFixed(0) + " KB, 400 at most: everybody fetches it", F.kb <= 400);
for (const k of KINDS) {
  const own = pack("home-" + k + ".gz"); check(k + "'s finest shape is " + own.kb.toFixed(0) + " KB, 260 at most", own.kb <= 260);
  const L = [own.head.models[k].lods[0], ...F.head.models[k].lods]; check(k + " has four finenesses", L.length === 4);
  L.forEach((m, l) => { if (!l) check(k + " fits into the room its finest shape has (village-houses.js, 47000 points)", m.n <= 47000); check(`${k} ${l} has ${m.t} triangles, ${[36000, 6000, 2200, 950][l]} at most`, m.t <= [36000, 6000, 2200, 950][l]);
    const B = l ? F.B : own.B, slot = B.subarray(m.at + m.slot, m.at + m.slot + m.n), marks = B.subarray(m.at + m.n * 12, m.at + m.n * 15); // place 6, normal 3, colour 3, then the marks: plane by plane, each the step from the one before
    const kinds = new Set(); let v = 0; for (let i = 0; i < m.n; i++) { v = (v + marks[m.n + i]) & 255; kinds.add(Math.round(v / 255 * 8)); }
    if (PLAN[k].floors.length) check(`${k} ${l} has panes that glow at night`, kinds.has(5)); if (PLAN[k].looks.length > 1) check(`${k} ${l} knows its walls and its roof, for other colours`, [1, 2].every(q => slot.includes(q) || !PLAN[k].wear[q])); }); }
const plain = f => { const b = fs.readFileSync(path.join(root, f)); return JSON.parse(b.subarray(8, 8 + b.readUInt32LE(4))); }, h = plain("square.w3d"), HOMES = h.homes || [];
check("the weak devices' village has the same houses", JSON.stringify(plain("square-light.w3d").homes) === JSON.stringify(HOMES));
check(HOMES.length + " houses, 50 to 64", HOMES.length >= 50 && HOMES.length <= 64); for (const k of KINDS) check("a " + k + " stands in the village", HOMES.some(a => a[0] === k));
const at = (o, a, d) => { const [, x, , z, q, s = 1, , mir] = o; a *= mir ? -s : s; d *= s; return [x + a * Math.cos(q) + d * Math.sin(q), z - a * Math.sin(q) + d * Math.cos(q)]; };
/* ── one walks on them ── */
const w = h.walk, D = Buffer.from(w.d, "base64"), G = new Uint8Array(D.length); for (let j = 0; j < w.nz; j++) { let v = 0; for (let i = 0; i < w.nx; i++) { v = (v + D[j * w.nx + i]) & 255; G[j * w.nx + i] = v; } }
const high = (x, z) => { const i = Math.floor((x - w.x) / w.c), j = Math.floor((z - w.z) / w.c), v = G[j * w.nx + i]; return v === 255 || v === undefined ? null : w.lo + v * (w.hi - w.lo) / 254; };
const things = [...(h.glow || []).map(p => ["a lamp", p[0], p[2], .2]), ...(h.benches || []).map(p => ["a bench", p[0], p[1], .9]), ...HOMES.length ? Array.from({ length: h.wood.length / 7 }, (_, i) => ["a tree", h.wood[i * 7 + 1] / 100, h.wood[i * 7 + 3] / 100, .35]) : []];
HOMES.forEach((o, i) => { const [k, x, y, z, , , look] = o, P = PLAN[k], who = `house ${i}, a ${k} at ${x.toFixed(0)}, ${z.toFixed(0)}`;
  for (const [j, p] of HOMES.entries()) if (j > i && p[0] === k && Math.hypot(p[1] - x, p[3] - z) < 13) check(who + " and house " + j + " beside it look alike", PLAN[k].looks.length > 1 && p[6] !== look);
  if (P.floors.length) { const [a, , b] = [P.door[0], 0, P.floors.find(f => P.door[0] >= Math.min(f[0], f[1]) - .7 && P.door[0] <= Math.max(f[0], f[1]) + .7 && f[2] >= 1)]; let went = false; if (b) for (let u = -.5; u <= .5; u += .1) { const q = high(...at(o, Math.max(b[0], Math.min(b[1], a + u)), (b[2] + b[3]) / 2)); if (q !== null && Math.abs(q - (y + (b[4] + b[5]) / 2)) < .4) went = true; } check(who + ": one can't walk up its steps", went); }
  for (let u = -.6; u <= .6; u += .3) for (let d = P.front - .9; d <= P.front + .6; d += .5) { const [px, pz] = at(o, P.floors.length ? (P.floors[0][0] + P.floors[0][1]) / 2 + u : u, d); for (const [name, tx, tz, r] of things) if (Math.hypot(tx - px, tz - pz) < r + .25) check(`${who}: nothing in the way of its steps, but there is ${name} at ${tx.toFixed(1)}, ${tz.toFixed(1)}`, false); }
  for (const [hw, L] of h.ways || []) for (const [px, pz] of L) { const s = Math.sin(o[4]), c = Math.cos(o[4]), u = (px - x) * c - (pz - z) * s, d = (px - x) * s + (pz - z) * c, f = P.foot; check(`${who} stands on a way at ${px}, ${pz}`, !(u > Math.min(f[0], -f[1]) - hw * .5 && u < Math.max(f[1], -f[0]) + hw * .5 && d > f[2] - hw * .5 && d < f[3] + hw * .5)); } });
console.log(bad ? `${bad} of ${n} failed` : `all ${n} good: ${HOMES.length} houses, ${KINDS.length} kinds`); process.exit(bad ? 1 : 0);
