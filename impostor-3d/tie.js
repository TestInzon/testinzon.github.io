/* A tied vote, for players and for places: n bands slam together, push each other about in turn, and one breaks through.
   Everyone gets the same push for the same time; the winner is only the draw's. t runs to 3.7 (the break) and is over at 4.2. */
import { clamp, lerp, ease, easeOut, back, rnd } from './ease.js';
export function tieBands(t, n, win, seed) {
  const h = Array(n).fill(1 / n), x = Array(n).fill(0); let hit = 0;
  for (let k = 0; k < n; k++) { const u = easeOut((t - 0.12 * k) / 0.45); x[k] = (1 - u) * (k % 2 ? 1 : -1) * 1.02; hit = Math.max(hit, Math.exp(-Math.abs(t - 0.12 * k - 0.42) * 14)); }
  const beats = n * 2, a = 0.95, step = 2.6 / beats; for (let b = 0; b < beats; b++) { const at = a + b * step, who = (b + Math.floor(rnd(seed) * n)) % n, u = ease((t - at) / (step * 0.45)) * (1 - ease((t - at - step * 0.55) / (step * 0.45))), g = 0.62 * u; for (let k = 0; k < n; k++) h[k] += k === who ? g * (1 - 1 / n) : -g / n; hit = Math.max(hit, Math.exp(-Math.abs(t - at) * 16) * 0.7 * (t >= at ? 1 : 0)); }
  const f = back((t - 3.7) / 0.5), z = clamp(f, 0, 1); if (t > 3.7) { for (let k = 0; k < n; k++) h[k] = lerp(h[k], k === win ? 1 : 0, z); hit = Math.max(hit, Math.exp(-(t - 3.7) * 5)); }
  const s = h.reduce((p, q) => p + q, 0); return { h: h.map(v => Math.max(0, v / s)), x, hit, done: t > 4.2 };
}
