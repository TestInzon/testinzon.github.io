// tests/rows-kit.mjs — nothing goes on to the side without saying so (the owner, 26 Dec 2026, on Impostor's places on a phone, where
// three tiles fitted exactly: "should we have an indicator showing there's more maps to the right?"). Runs inside a page:
// p.evaluate(ROWS) gives what is wrong now with whatever can be pushed sideways. Every such row is minded by row.js (.tp-row): a
// button where something follows and nowhere else, and the next tile looking in. Used on every page by tests/pressable.mjs, in a
// round by tests/inside.mjs, and row by row, at many widths, by tests/rows.mjs.
export const ROWS = alone => {      // alone: no window is open over the page, so nothing may lie over a button
  const out = [], seen = e => e.checkVisibility({ checkOpacity: true, visibilityProperty: true }), say = e => e.id ? "#" + e.id : "." + String(e.className).trim().split(/\s+/)[0];
  const OWN = ".bdv-track";      // a background, big: one picture at a time, with its own two round buttons under it (backdrop-view.js)
  for (const e of document.body.querySelectorAll("*")){
    if (e.scrollWidth <= e.clientWidth + 2 || !e.clientWidth || e.matches("input, textarea, select, " + OWN) || !/auto|scroll/.test(getComputedStyle(e).overflowX) || !seen(e)) continue;
    const box = e.parentElement; if (!box.classList.contains("tp-row")){ out.push(`${say(e)} goes on to the side by ${e.scrollWidth - e.clientWidth} px and nothing says so (row.js)`); continue; }
    const E = e.getBoundingClientRect(), x = e.scrollLeft, end = e.scrollWidth - e.clientWidth, tiles = [...e.children].map(t => ({ t, r: t.getBoundingClientRect() })).filter(k => k.r.width);
    for (const [side, more, cut] of [["left", x > 2, r => r.left < E.left - 2 && r.right > E.left ? (r.right - E.left) / r.width : 0], ["right", x < end - 2, r => r.right > E.right + 2 && r.left < E.right ? (E.right - r.left) / r.width : 0]]){
      const b = box.querySelector(".tp-row-go.is-" + side), B = b.getBoundingClientRect(), on = seen(b), peek = Math.max(0, ...tiles.map(k => cut(k.r)));
      if (on !== more) out.push(`${say(e)}: a button on the ${side} ${on ? "though nothing follows" : "is missing"}`);
      if (more && (peek < .15 || peek > .9)) out.push(`${say(e)}: on the ${side} no tile looks in (${Math.round(peek * 100)}%)`);
      if (!on) continue; if (Math.round(B.width) !== 44 || Math.round(B.height) !== 44) out.push(`${say(e)}: the button on the ${side} is ${Math.round(B.width)} by ${Math.round(B.height)}`);
      if (B.left < 0 || B.right > document.documentElement.clientWidth) out.push(`${say(e)}: the button on the ${side} hangs out of the window`);
      const at = document.elementFromPoint(B.left + 22, B.top + 22); if (alone && at && B.top > 60 && B.bottom < innerHeight - 90 && !b.contains(at)) out.push(`${say(e)}: something lies over the button on the ${side}: ${say(at)}`);
      if (!b.getAttribute("aria-label")) out.push(`${say(e)}: the button on the ${side} has no name`);
      // it stands on the tile that is cut off, never on the words or the votes of a whole one
      for (const { t, r } of tiles) if (r.left >= E.left - 2 && r.right <= E.right + 2) for (const w of t.querySelectorAll("b, span, i, .avatar-img")){ const g = document.createRange(); g.selectNodeContents(w); for (const q of w.matches(".avatar-img") ? [w.getBoundingClientRect()] : g.getClientRects()) if (q.width && q.left < B.right - 1 && q.right > B.left + 1 && q.top < B.bottom - 1 && q.bottom > B.top + 1){ out.push(`${say(e)}: the button on the ${side} covers "${t.textContent.trim().slice(0, 24)}"`); break; } }
    }
  }
  return [...new Set(out)];
};
