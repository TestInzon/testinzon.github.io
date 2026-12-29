/* tests/stands.mjs · in the land beyond the village nothing hangs in the air and nothing is half buried: both ends of every bridge meet the road, benches and lamps stand on the ground, the doves keep off the long slide.
   Written after both bridges on the Mountain lay level across a climbing road: their lower ends hung a metre and nearly three metres above the bank (29 Dec 2026).
     node tests/stands.mjs        Needs puppeteer-core and chromium (tests/village-kit.mjs) */
import { village } from './village-kit.mjs';
const K = await village({}); if (!K) { console.log('stands: no browser here, left out'); process.exit(0); } let bad = 0; const ok = (n, y, x) => { console.log((y ? 'ok   ' : 'FAIL ') + n + (y ? '' : ': ' + JSON.stringify(x))); if (!y) bad = 1; };
const p = await K.open([240, 150, 1], 'en', { gfx: 'low' }); await K.hand(p);
const r = await p.evaluate(async () => {
  await V.outside(); await V.more(); const F = V.map.land, w = F.w, o = { ends: [], feet: [], doves: [], bridges: 0 };
  for (const d of F.decks.filter(d => d.up !== undefined)) { o.bridges++; for (const e of [-1, 1]) { const l = d.half * e, y = d.y + d.up * l, x = d.x + Math.sin(d.q) * l, z = d.z + Math.cos(d.q) * l, on = [-1, 0, 1].map(k => +(y - F.ground(x + Math.cos(d.q) * k, z - Math.sin(d.q) * k)).toFixed(2)); if (on.some(h => h > .42 || h < -.42)) o.ends.push([d.x | 0, d.z | 0, e, ...on]); } }
  /* each thing's own foot against the ground below it; the things of the land are laid in flat metres (planet3d.js rounds them) */
  const B = V.beyond, me = V.G.me, seen = new Set(), look = () => B.group.traverse(m => { if (!m.isInstancedMesh || !/^(bench|lamp|stone)/.test(m.name)) return; m.geometry.computeBoundingBox(); const foot = m.geometry.boundingBox.min.y, a = m.instanceMatrix.array; for (let i = 0; i < m.count; i++) { const x = a[i * 16 + 12], z = a[i * 16 + 14], k = m.name + ' ' + x.toFixed(1) + ' ' + z.toFixed(1), h = a[i * 16 + 13] + foot - F.ground(x, z); if (seen.has(k)) continue; seen.add(k); if (h > .12 || h < -1.2) o.feet.push([k, +h.toFixed(2)]); } });
  /* only what is near is laid out: so one goes past all of them */
  for (const [x, z] of [...w.benches, ...w.lamps]) { me.way = TPWay.stands(x + 2, z + 2, 0, RRG.serverNow()); me.x = x + 2; me.z = z + 2; V.step(.02, true); V.step(.4, true); look(); } o.n = seen.size; o.want = w.benches.length + w.lamps.length;
  for (const f of TPSquare.finds.doves) { const c = window.TPSlide && window.TPSlide.near(f.x, f.z, 3); if (c) o.doves.push([f.x | 0, f.z | 0]); } o.flocks = TPSquare.finds.doves.length; o.slide = !!window.TPSlide; return o; });
ok('both ends of ' + r.bridges + ' bridges meet the road', r.bridges === 2 && !r.ends.length, r.ends); ok(r.n + ' benches, lamps and the like stand on the ground', r.n >= r.want && !r.feet.length, [r.n, r.want, r.feet.slice(0, 8)]); ok(r.flocks + ' flocks of doves keep off the slide', r.slide && r.flocks > 14 && !r.doves.length, r); if (p.errs.length) ok('no errors', false, p.errs.slice(0, 3));
await K.end(); process.exit(bad);
