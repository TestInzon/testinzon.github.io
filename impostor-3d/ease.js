/* The small sums every part of the film uses. */
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
export const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const easeOut = k => { k = clamp(k, 0, 1); return 1 - Math.pow(1 - k, 3); };
export const back = k => { k = clamp(k, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
export const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
