/* flight-path.js: how a camera flies in our films: one long, smooth line for where it is, where it looks and how wide it sees.
   The owner, 26 Dec 2026: "the 2nd flying up scene felt very jaggy, better to be smoother". That flight had followed every
   bend of a river, so the picture swung left and right. A few places are enough: between them speed and turning never jump.
     glide(keys, o)   keys: [[time in ms, x, y, z, look x, look y, look z, how wide (degrees)], ...]; o.from and o.to: how fast
                      it already goes at the first and still goes at the last place (the same seven numbers, per second; else it
                      stands still there). Gives back at(ms), which answers the seven numbers
   tests/flights.mjs flies Stamp the Word's films and every preview of the race tracks, and fails when a camera swings to and fro or turns with a jerk. */
export function glide(keys, o = {}) {
  const n = keys.length, T = keys.map(k => k[0] / 1000), K = keys[0].length - 1, M = [];   // M: the speed at each place, so that the pull on the camera has no steps
  for (let c = 0; c < K; c++) {
    const y = keys.map(k => k[c + 1]), a = [], b = [], d = [], s0 = o.from ? o.from[c] : 0, s1 = o.to ? o.to[c] : 0; a[0] = 0; b[0] = 1; const cc = [0]; d[0] = s0;
    for (let i = 1; i < n - 1; i++) { const h = T[i] - T[i - 1], g = T[i + 1] - T[i]; a[i] = g; b[i] = 2 * (h + g); cc[i] = h; d[i] = 3 * (g * (y[i] - y[i - 1]) / h + h * (y[i + 1] - y[i]) / g); }
    a[n - 1] = 0; b[n - 1] = 1; cc[n - 1] = 0; d[n - 1] = s1;
    for (let i = 1; i < n; i++) { const w = a[i] / b[i - 1]; b[i] -= w * cc[i - 1]; d[i] -= w * d[i - 1]; }
    const m = []; m[n - 1] = d[n - 1] / b[n - 1]; for (let i = n - 2; i >= 0; i--) m[i] = (d[i] - cc[i] * m[i + 1]) / b[i]; M.push(m);
  }
  const out = new Array(K);
  return ms => {
    const t = Math.min(T[n - 1], Math.max(T[0], ms / 1000)); let i = 0; while (i < n - 2 && t > T[i + 1]) i++;
    const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = (u3 - 2 * u2 + u) * h, c = 3 * u2 - 2 * u3, d = (u3 - u2) * h;
    for (let k = 0; k < K; k++) out[k] = a * keys[i][k + 1] + b * M[k][i] + c * keys[i + 1][k + 1] + d * M[k][i + 1];
    return out;
  };
}
