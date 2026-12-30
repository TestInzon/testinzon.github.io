// place-shots.mjs OUT [place ...] : the pictures tools/place-stamps.py makes the stamps of: each place from one eye, as it is (n), before black (k), before white (w), and the sky alone (s), 900 x 900
import fs from 'node:fs'; import { village } from '../tests/village-kit.mjs';
/* the eye > what it looks at; heights are above the ground, over 900: the height itself + 1000 */
const VIEWS = { village: '4.4,3.2,13.5>-3.4,3.6,-2', harvest: '-187,2.2,296>-206,4.4,279', mountain: '-107,1167,-229>-117,1167.4,-252', circuit: '172,2.5,262>150,3.4,262', beach: '300,2.6,40>262,1,-20', lake: '-262,3,-44>-215,9,-130' }, STAND = { beach: [318, 60], village: [0, 20], lake: [-205, -88], mountain: [-117, -250], harvest: [-176, 290], circuit: [180, 250] };
const [,, out, ...only] = process.argv; fs.mkdirSync(out, { recursive: true });
for (const place of only.length ? only : Object.keys(VIEWS)) {
const K = await village({}), p = await K.open([900, 900, 1], 'en', { gfx: 'medium' });
await K.hand(p); const at = STAND[place], [a, b] = VIEWS[place].split('>').map(s => s.split(',').map(Number));
const r = await p.evaluate(async (at, a, b) => { const Z = n => new Promise(r => setTimeout(r, n)); await V.outside(); await V.more(); const m = V.G.me; m.x = at[0]; m.z = at[1]; m.way = TPWay.stands(m.x, m.z, 0, RRG.serverNow()); for (let i = 0; i < 60; i++) { V.step(.05, true); await Z(60); }
  for (const e of document.body.children) if (!e.contains(V.canvas)) e.style.visibility = 'hidden'; m.w.root.traverse(q => { q.layers.mask = 0; }); if (m.spot) m.spot.layers.mask = 0; const g = (x, z) => Math.max(V.map.height(x, z), V.map.level && V.map.level(x, z) || -99), y = q => q[1] > 900 ? q[1] - 1000 : g(q[0], q[2]) + q[1];
  V.look.still = [[a[0], y(a), a[2]], [b[0], y(b), b[2]]]; for (let i = 0; i < 14; i++) { V.step(.05, i < 11); await Z(40); } const O = {}, S = V.S, sky = [], hide = [], C = S.children.find(c => c.isHemisphereLight || c.type === 'HemisphereLight').color.constructor, shot = k => { V.step(0, false); O[k] = V.canvas.toDataURL('image/png'); };
  S.traverse(q => { const u = q.material && q.material.uniforms; if (u && u.dip && u.uBad) sky.push(q); }); S.children.forEach(c => { if (/^(guide|merchant|koda|coach|folk|postie|board-mark|way-light)/.test(c.name) || c.type === 'Points') { c.visible = false; c.traverse(q => { q.layers.mask = 0; }); } }); shot('n'); sky.forEach(s => { s.layers.mask = 0; }); S.background = new C(0, 0, 0); shot('k'); S.background = new C(1, 1, 1); shot('w'); sky.forEach(s => { s.layers.mask = 1; }); S.background = null; S.traverse(q => { if (!sky.includes(q) && !q.isLight) q.layers.mask = 0; }); shot('s'); return [O, sky.length]; }, at, a, b);
for (const k in r[0]) fs.writeFileSync(`${out}/${place}-${k}.png`, Buffer.from(r[0][k].split(',')[1], 'base64')); console.log(place, p.errs.slice(0, 2)); await K.end();
}
process.exit(0);
