/* A tied vote, for players and for places: n bands come together, each has its turn to grow, all come to rest, and one breaks through.
   The owner, 26 December 2026: "the tie shuffle can be very jarring maybe bc it too fast". Every push used to share 2.6 seconds, so
   the more were tied the wilder it got: 0.65 s a push with two, 0.26 s with five. Now a turn lasts as long as an eye needs
   (tiePlan in impostor-cine.js: nobody's under 0.9 s, everybody's the same), one hands over to the next without a jump, and the
   scene gets as long as that needs. p = { turns: [{ at, len, who: [k, …] }], hit, end } in seconds; the winner is only the draw's,
   and nothing before p.hit depends on it. (tests/calm.mjs, 13pages/motion-check.md) */
import { clamp, lerp, ease, easeOut, back } from './ease.js';
export function tieBands(t, n, win, p) {
  const g = Array(n).fill(0), x = Array(n).fill(0); let hit = 0;
  for (let k = 0; k < n; k++) { const u = easeOut((t - 0.09 * k) / 0.6); x[k] = (1 - u) * (k % 2 ? 1 : -1) * 1.02; hit = Math.max(hit, 0.6 * Math.exp(-Math.abs(t - 0.09 * k - 0.5) * 9)); }
  // a turn: up while the one before goes down, over the same six tenths of a second, so the picture only ever slides
  const soft = 0.6; for (const q of p.turns) { const u = ease((t - q.at + soft / 2) / soft) * (1 - ease((t - q.at - q.len + soft / 2) / soft)); for (const k of q.who) g[k] = Math.max(g[k], u); }
  const most = 1.3, sum = g.reduce((s, u) => s + 1 + most * u, 0), h = g.map(u => (1 + most * u) / sum);
  if (t > p.hit) { const z = clamp(back((t - p.hit) / 0.6), 0, 1); for (let k = 0; k < n; k++) h[k] = lerp(h[k], k === win ? 1 : 0, z); hit = Math.max(hit, Math.exp(-(t - p.hit) * 5)); }
  const s = h.reduce((a, b) => a + b, 0); return { h: h.map(v => Math.max(0, v / s)), x, hit, turn: g, done: t > p.hit + 0.6 };
}
