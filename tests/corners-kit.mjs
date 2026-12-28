// tests/corners-kit.mjs — two layers that lie on each other have the same corner (the owner, 26 Dec 2026, of the close look at a
// face: "you can see the top left and top right of each portrait has colour where it's not meant to be"). The picture on top was
// rounder than the ring below it, so the room behind the ring showed as a dark sliver. Runs inside a page: p.evaluate(CORNERS)
// gives every place where a layer's corner lies on another's and the two are not round alike, unless both have one colour.
// A layer that lies a little further in is allowed to be less round by just that much: inner radius = outer radius minus the gap.
// Used on every page by tests/pressable.mjs, in every shared window by tests/alike.mjs, in every state of a round by tests/inside.mjs.
// What is in an open window and what is on the page behind it are never one thing, even where the one happens to stand right over the
// other (28 Dec 2026: a sentence on Home took a line less, and "Open Origin" came to lie under a badge of a friend's window).
// For a new overlay: take the corner of what lies below (one variable for both, as --car-r in character.css), or clip it there.
export const CORNERS = () => {
  const SIDES = [["left", "top", "TopLeft"], ["right", "top", "TopRight"], ["right", "bottom", "BottomRight"], ["left", "bottom", "BottomLeft"]], out = [], L = [];
  const say = e => e.id ? "#" + e.id : typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : e.tagName.toLowerCase(), clear = c => /^transparent$|, 0\)$|\/ 0\)$/.test(c), faint = c => { const m = /(?:, |\/ )([\d.]+)\)$/.exec(c); return clear(c) || /^rgba|\//.test(c) && m && +m[1] < .1; };
  const paint = (e, c) => /^(IMG|CANVAS|VIDEO)$/.test(e.tagName) ? "picture " + (e.currentSrc || "") : c.backgroundImage !== "none" && !/^(linear|radial)-gradient\([^#]*(?:, 0\)|transparent)/.test(c.backgroundImage) ? "picture " + c.backgroundImage : faint(c.backgroundColor) ? "" : c.backgroundColor;
  const round = (c, corner, w, h) => { const v = c["border" + corner + "Radius"].split(" ")[0], r = /%/.test(v) ? parseFloat(v) / 100 * Math.min(w, h) : parseFloat(v) || 0; return Math.min(r, w / 2, h / 2); };
  for (const e of document.body.querySelectorAll("*")){
    if (e.closest("svg, script, style") || !e.checkVisibility({ checkOpacity: true, visibilityProperty: true })) continue; const c = getComputedStyle(e); if (c.display === "inline") continue;
    const r = e.getBoundingClientRect(); if (r.width < 40 || r.height < 24) continue; const p = paint(e, c); if (!p) continue; let turned = false; for (let b = e; b && !turned; b = b.parentElement){ const t = getComputedStyle(b).transform; turned = t !== "none" && !/^matrix\([\d.]+, 0, 0, [\d.]+,/.test(t); } if (turned) continue;
    L.push({ e, c, r, p, win: e.closest('[role="dialog"], [aria-modal="true"]'), clip: c.overflowX !== "visible" });
  }
  // how round it is seen at this corner: its own corner, or that of whatever around it cuts it there
  const seen = (l, [x, y, name]) => { const k = l.r.width / (l.e.offsetWidth || l.r.width); let r = round(l.c, name, l.r.width / k, l.r.height / k) * k;
    for (let b = l.e.parentElement; b && b !== document.body; b = b.parentElement){ const c = getComputedStyle(b); if (c.overflowX === "visible") continue; const q = b.getBoundingClientRect(), w = parseFloat(c["border" + (x === "left" ? "Left" : "Right") + "Width"]) || 0, dx = Math.abs(l.r[x] - q[x]), dy = Math.abs(l.r[y] - q[y]);
      if (dx <= w + 1.5 && dy <= w + 1.5) r = Math.max(r, round(c, name, q.width, q.height) - Math.min(dx, dy, w)); } return r; };
  for (const s of SIDES){ const at = new Map(); for (const l of L){ const k = Math.round(l.r[s[0]] / 8) + "," + Math.round(l.r[s[1]] / 8); (at.get(k) || at.set(k, []).get(k)).push(l); }
    for (const g of at.values()) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++){ const a = g[i], b = g[j]; if (a.p === b.p || a.win !== b.win && !a.e.contains(b.e) && !b.e.contains(a.e)) continue;
      const dx = (b.r[s[0]] - a.r[s[0]]) * (s[0] === "left" ? 1 : -1), dy = (b.r[s[1]] - a.r[s[1]]) * (s[1] === "top" ? 1 : -1); if (Math.abs(dx - dy) > 1 || Math.abs(dx) > 4) continue;
      const [o, n, d] = dx >= 0 ? [a, b, dx] : [b, a, -dx], ro = seen(o, s), rn = seen(n, s), want = Math.max(0, ro - d); if (Math.abs(want - rn) <= 1.2) continue;
      const near = (u, v) => Math.abs(u - v) <= 4, wide = near(o.r.left, n.r.left) && near(o.r.right, n.r.right), high = near(o.r.top, n.r.top) && near(o.r.bottom, n.r.bottom); if (!wide && !high && !o.e.contains(n.e)) continue;   // two that only happen to meet at one point, such as a window over the page
      out.push(`${say(n.e)} on ${say(o.e)}, ${s[1]} ${s[0]}: ${rn.toFixed(1)} instead of ${want.toFixed(1)}`); } }
  return [...new Set(out)];
};
