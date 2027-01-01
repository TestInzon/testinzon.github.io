// tests/round-kit.mjs — two faults the owner had to find himself (26 Dec 2026, his picture of the closed panel beside Impostor):
// a round button stood as an egg (34 wide by its own rule, 44 high by the rule for every button), and its red badge said 0
// although it was "hidden" (its own display:flex was stronger). Runs inside a page: p.evaluate(ROUND) gives what is wrong now.
// Used on every page by tests/pressable.mjs and in every state of a round by tests/inside.mjs.
export const ROUND = () => {
  const out = [], say = e => (e.id ? "#" + e.id : e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/)[0] : e.tagName.toLowerCase()), seen = e => e.checkVisibility({ checkOpacity: true, visibilityProperty: true });
  for (const e of document.querySelectorAll("button, [role=button], a, summary, .avatar-img, [class*=badge], [class*=count], [class*=dot]")){ if (!seen(e) || e.closest("svg, canvas")) continue; const w = e.offsetWidth, h = e.offsetHeight, c = getComputedStyle(e); if (w < 6 || h < 6 || c.display === "inline" || c.backgroundColor === "rgba(0, 0, 0, 0)" && c.backgroundImage === "none" && c.boxShadow === "none" && (!parseFloat(c.borderTopWidth) || c.borderTopColor === "rgba(0, 0, 0, 0)") /* only a finger's room, nothing drawn */) continue;
    // 50% all round means a circle; a sign without words in a pill may be wide, never narrower than high
    if (["TopLeft", "TopRight", "BottomLeft", "BottomRight"].every(k => c["border" + k + "Radius"] === "50%") && Math.abs(w - h) > 1) out.push(`${say(e)} is round, but ${w} wide and ${h} high`);
    else if (!/[^\s\u200b]/.test(e.innerText || "") && ["TopLeft", "TopRight", "BottomLeft", "BottomRight"].every(k => parseFloat(c["border" + k + "Radius"]) >= w / 2 - 1) && h > w + 1 && !/%/.test(c.borderTopLeftRadius)) out.push(`${say(e)} is squeezed: ${w} wide and ${h} high`); }
  for (const e of document.querySelectorAll("[hidden]")) if (getComputedStyle(e).display !== "none" /* also in a panel that isn't open yet */ && !e.closest("svg") && !document.getAnimations().some(a => a.effect && a.effect.target === e)) out.push(`${say(e)} is hidden, but it shows`);
  for (const e of document.querySelectorAll("[class*=badge-count], [class*=pill-count], [class*=unread], .tb-bell *")) if (seen(e) && e.getClientRects().length && !e.children.length && e.textContent.trim() === "0") out.push(`${say(e)} says 0`);
  return [...new Set(out)];
};
