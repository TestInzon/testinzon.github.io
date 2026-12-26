// tests/fits-kit.mjs — no words and no number wider than the badge, box or button that holds them (the owner, 26 Dec 2026, of the
// big clock: "you can see the time numbers cant all be seen": ten minutes and more ran out of it on both sides). Runs inside a
// page: p.evaluate(FITS) gives what doesn't fit now. Measured is the ink, not the letter's own room: slanted comic letters lean
// out of theirs. A name that ends in … on purpose is fine, and so is a list that scrolls. Above and below too: on a phone
// "52" filled the clock's white face to its top edge, because the drawn frame took more of a small clock than of a large one.
// Used on every page by tests/pressable.mjs, in every state of a round by tests/inside.mjs, for every length of time by tests/timer.mjs.
export const FITS = (only, room, tall = 0) => {
  const cv = document.createElement("canvas").getContext("2d"), out = [], say = e => e.id ? "#" + e.id : typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : e.tagName.toLowerCase();
  const seen = e => e.checkVisibility({ checkOpacity: true, visibilityProperty: true }), drawn = c => parseFloat(c.borderLeftWidth) && c.borderLeftStyle !== "none" && !/, 0\)$/.test(c.borderLeftColor) || c.backgroundColor !== "rgba(0, 0, 0, 0)" || c.backgroundImage !== "none";
  for (const e of only ? document.querySelectorAll(only) : document.body.querySelectorAll("*")){
    if (e.closest("svg, canvas, select, script, style, .sr-only") || !seen(e)) continue; const c = getComputedStyle(e), R = e.getBoundingClientRect();
    if (!only && (c.display === "inline" || R.width < 8 || R.height < 8 || R.width > 460 || R.height > 160 || !drawn(c)) || c.transform !== "none" && /matrix\([^,]+, (?!0,)/.test(c.transform)) continue;
    const k = R.width / (e.offsetWidth || R.width), L = R.left + parseFloat(c.borderLeftWidth) * k, Z = R.right - parseFloat(c.borderRightWidth) * k, walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let l = 1e9, r = -1e9, n, what = "", up = 1e9, low = -1e9;
    while ((n = walk.nextNode())){ const t = n.data, p = n.parentElement; if (!t.trim() || !seen(p) || p.closest("svg, option, .sr-only, .tt-say")) continue;
      let q = p, free = false; for (; q && q !== e.parentElement; q = q.parentElement){ const s = getComputedStyle(q); if (/auto|scroll/.test(s.overflowX) || s.textOverflow === "ellipsis" && s.overflowX !== "visible" || s.webkitLineClamp !== "none" || /absolute|fixed/.test(s.position) && q !== e || s.clipPath !== "none"){ free = true; break; } } if (free) continue;
      const g = document.createRange(); g.selectNodeContents(n); const s = getComputedStyle(p); cv.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; const a = t.trim(), m = cv.measureText(a[0]), z = cv.measureText(a[a.length - 1]), f = s.textTransform === "uppercase" ? 0 : k;
      for (const b of g.getClientRects()) if (b.width){ const x = b.left - Math.max(-9, m.actualBoundingBoxLeft) * f, y = b.right + Math.max(-9, z.actualBoundingBoxRight - z.width) * f; if (x < l) l = x; if (y > r){ r = y; what = a; } const w = cv.measureText(a), base = b.top + w.fontBoundingBoxAscent * k; if (Math.abs(b.height - (w.fontBoundingBoxAscent + w.fontBoundingBoxDescent) * k) < 2 * k){ up = Math.min(up, base - w.actualBoundingBoxAscent * k); low = Math.max(low, base + w.actualBoundingBoxDescent * k); } } }
    const T = R.top + parseFloat(c.borderTopWidth) * k, D = R.bottom - parseFloat(c.borderBottomWidth) * k; if (tall && low > 0 && (up < T + tall * R.height || low > D - tall * R.height)) out.push(`"${what.slice(0, 40)}" in ${say(e)} (${Math.round(R.height)} high): ${(up - T).toFixed(1)} px free above, ${(D - low).toFixed(1)} below`);
    if (r < 0) continue; const gap = room || 0; if (l < L + gap - 1 || r > Z - gap + 1) out.push(`"${what.slice(0, 40)}" in ${say(e)} (${Math.round(R.width)} wide) ${l < L + gap - 1 ? Math.round(L + gap - l) + " px out on the left " : ""}${r > Z - gap + 1 ? Math.round(r - Z + gap) + " px out on the right" : ""}`);
  }
  return [...new Set(out)];
};
