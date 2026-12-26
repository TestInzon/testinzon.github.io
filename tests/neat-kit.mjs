// tests/neat-kit.mjs — small things that make a page look careless (the owner, 26 December 2026: "Best to clean up simple ui
// issues like this without me", after the blue ring of a chosen colour ran across the shell on it). NEAT runs in the page, on
// whatever is open, and returns one line per fault:
//   ring    a ring, line or frame drawn by ::before or ::after lies over a sign, badge or number of its own element
//   row     two things to press stand side by side, meant as one row, and one is a little higher than the other
//   centre  the only sign in a round or square button isn't in its middle
//   badge   a badge that sits on a corner is cut off by a box around it
//   edge    words come closer than 3 px to the edge of the coloured box they stand in
//   touch   a line of words stands less than 6 px above the button, box or switch that follows it
//   gaps    three or more of one kind in a row, and the space between them differs
// Meant to be so? Then into ON_PURPOSE, with the reason. neat.mjs (every page and window) and inside.mjs (rounds) use it.
export const ON_PURPOSE = {
};
export const NEAT = (skip = []) => {
  const out = new Set(), seen = e => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true, visibilityProperty: true }), q = e => e.getBoundingClientRect(), cs = (e, p) => getComputedStyle(e, p), n = v => parseFloat(v) || 0;
  const name = e => (e.id ? "#" + e.id : e.tagName.toLowerCase() + (typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/).slice(0, 3).join(".") : "")), text = e => (e.getAttribute("aria-label") || e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 24);
  const say = (kind, e, what) => { if (!skip.some(s => { const [k, sel] = s.split("|"); return k === kind && e.closest(sel); })) out.add(`${kind}: ${name(e)}${text(e) ? ` "${text(e)}"` : ""}: ${what}`); };
  const clear = c => /rgba\([^)]*, 0\)|transparent/.test(c), SIGN = ".tp-ic, .sh-ic, svg, img, .avatar-img, [class*=badge], [class*=-n], .pdot, .bot-ic";
  const all = [...document.body.querySelectorAll("*")].filter(e => !e.closest("svg, script, style, canvas, noscript, template") && seen(e));
  const PRESS = "button, a[href], [role=button], [role=option], [role=tab], [role=radio], select, input:not([type=checkbox]):not([type=radio]):not([type=range])";
  const screen = r => r.width > 1 && r.height > 1 && r.right > 0 && r.left < innerWidth;
  for (const e of all){ const c = cs(e), r = q(e); if (!screen(r)) continue;
    // ring
    for (const pseudo of ["::before", "::after"]){ const p = cs(e, pseudo); if (p.content === "none" || p.display === "none" || !/absolute|fixed/.test(p.position) || n(p.opacity) < .05) continue;
      const line = Math.max(...["Top", "Right", "Bottom", "Left"].map(s => clear(p["border" + s + "Color"]) || p["border" + s + "Style"] === "none" ? 0 : n(p["border" + s + "Width"]))); if (!line || line > 8 || n(p.width) < 16) continue;   // a dot with a rim is no ring
      const w = n(p.width) + (p.boxSizing === "border-box" ? 0 : 2 * line), h = n(p.height) + (p.boxSizing === "border-box" ? 0 : 2 * line), L = r.left + n(c.borderLeftWidth) + n(p.left) + n(p.marginLeft), T = r.top + n(c.borderTopWidth) + n(p.top) + n(p.marginTop), rad = Math.min(n(p.borderTopLeftRadius) * (/%/.test(p.borderTopLeftRadius) ? w / 100 : 1), w / 2, h / 2), pz = p.zIndex === "auto" ? 0 : +p.zIndex;
      for (const k of e.querySelectorAll(SIGN)){ if (!seen(k) || k.closest("svg") !== null && !k.matches("svg")) continue; let z = null; for (let m = k; m !== e; m = m.parentElement){ const s = cs(m); if (s.position !== "static" || /flex|grid/.test(cs(m.parentElement).display) && s.zIndex !== "auto") z = s.zIndex === "auto" ? 0 : +s.zIndex; }
        const over = z === null ? pz >= 0 : pseudo === "::after" ? pz >= z : pz > z; if (!over) continue; const a = q(k); if (!a.width) continue;
        // does the band of the ring go through the sign? asked at points along the ring
        let hit = 0; for (let i = 0; i < 180; i++){ const t = i / 180 * 2 * Math.PI, cx = Math.cos(t), sy = Math.sin(t), x = L + w / 2 + Math.sign(cx) * (w / 2 - rad) * (Math.abs(cx) > .02 ? 1 : 0) + cx * (rad - line / 2), y = T + h / 2 + Math.sign(sy) * (h / 2 - rad) * (Math.abs(sy) > .02 ? 1 : 0) + sy * (rad - line / 2); if (x > a.left + 1.5 && x < a.right - 1.5 && y > a.top + 1.5 && y < a.bottom - 1.5) hit++; }
        if (hit > 2) say("ring", e, `the line of ${pseudo} runs over ${name(k)}`); } }
    // centre
    if (e.matches("button, a[href], [role=button]") && Math.abs(r.width - r.height) < 3 && r.width < 70 && !text({ getAttribute: () => null, textContent: e.textContent })){ const k = [...e.querySelectorAll(".tp-ic, svg, img")].filter(x => seen(x) && !x.parentElement.closest("svg")); const one = k.length === 1 ? q(k[0]) : null;
      if (one && one.width && cs(k[0]).position !== "absolute"){ const dx = (one.left + one.right - r.left - r.right) / 2, dy = (one.top + one.bottom - r.top - r.bottom) / 2; if (Math.abs(dx) > 1 || Math.abs(dy) > 1) say("centre", e, `its sign is ${dx.toFixed(1)} px to the right and ${dy.toFixed(1)} px below the middle`); }
      const b = cs(e, "::before"); if (!k.length && b.content !== "none" && /mask|url/.test(b.webkitMaskImage || "") && b.position === "static" && /flex/.test(c.display)){ const free = r.width - n(c.borderLeftWidth) - n(c.borderRightWidth) - n(c.paddingLeft) - n(c.paddingRight) - n(b.width) - n(b.marginLeft) - n(b.marginRight), dx = c.justifyContent === "center" ? (n(c.paddingLeft) - n(c.paddingRight) + n(b.marginLeft) - n(b.marginRight)) / 2 : n(c.paddingLeft) + n(b.marginLeft) - free / 2; if (Math.abs(dx) > 1) say("centre", e, `its sign is ${dx.toFixed(1)} px off the middle`); } }
    // badge
    if (/absolute/.test(c.position) && r.width < 60 && r.height < 40 && (!clear(c.backgroundColor) || e.matches(".tp-ic, .sh-ic, img, svg")) && !e.matches(":empty:not(.tp-ic):not(.sh-ic)")){ const host = e.offsetParent ? q(e.offsetParent) : null;
      if (host && (r.left < host.left + 1 || r.right > host.right - 1 || r.top < host.top + 1 || r.bottom > host.bottom - 1)) for (let m = e.parentElement; m && m !== document.body; m = m.parentElement){ const s = cs(m), b = q(m); if (s.position === "static" && /absolute/.test(cs(e).position) && m !== e.offsetParent && !m.contains(e.offsetParent)) continue; const X = /hidden|clip|auto|scroll/.test(s.overflowX), Y = /hidden|clip|auto|scroll/.test(s.overflowY); if (!X && !Y) continue; const rolls = m.scrollWidth > m.clientWidth + 2 && X && /auto|scroll/.test(s.overflowX), rollsY = m.scrollHeight > m.clientHeight + 2 && Y && /auto|scroll/.test(s.overflowY);
          const cutX = X && !rolls ? Math.max(b.left - r.left, r.right - b.right) : 0, cutY = Y && !rollsY ? Math.max(b.top - r.top, r.bottom - b.bottom) : 0; if (Math.max(cutX, cutY) > 1.5 && Math.max(cutX, cutY) < Math.max(r.width, r.height)) { say("badge", e, `${Math.max(cutX, cutY).toFixed(1)} px of it are cut off by ${name(m)}`); break; } } }
    // edge
    if (!e.matches("input, select, textarea, .sr-only, .imp-sr") && [...e.childNodes].some(x => x.nodeType === 3 && x.data.trim())){ let box = e; const line = x => n(cs(x).borderLeftWidth) && !clear(cs(x).borderLeftColor); while (box && box !== document.body && clear(cs(box).backgroundColor) && cs(box).backgroundImage === "none" && !line(box)) box = cs(box).position === "absolute" ? null : box.parentElement;
      if (box && box !== document.body && (n(cs(box).borderTopLeftRadius) > 3 || line(box))){ const t = [...e.childNodes].filter(x => x.nodeType === 3 && x.data.trim()).flatMap(x => { const g = document.createRange(); g.selectNodeContents(x); return [...g.getClientRects()]; }).filter(x => x.width > 2), b = q(box); if (t.length && b.width > 24){ const L = Math.min(...t.map(x => x.left)) - b.left, R = b.right - Math.max(...t.map(x => x.right)), k = Math.min(L, R); if (k < 3 && k > -3 && !/auto|scroll|hidden|clip/.test(cs(box).overflowX + cs(e).overflowX)) say("edge", e, `its words are ${k.toFixed(1)} px from the edge of ${name(box)}`); } } }
    // touch
    if (e.matches("p, .note, h1, h2, h3, h4, label, .hint") && text(e) && !/inline/.test(c.display)){ let k = e.nextElementSibling; while (k && (!seen(k) || q(k).height < 2)) k = k.nextElementSibling; const boxed = k && !/absolute|fixed/.test(cs(k).position) && (k.matches("button, input, select, textarea, [role=group], [role=radiogroup], [role=tablist]") && (!clear(cs(k).backgroundColor) || n(cs(k).borderTopWidth)));
      if (boxed){ const g = document.createRange(); g.selectNodeContents(e); const t = [...g.getClientRects()].filter(x => x.width > 2), a = q(k), gap = t.length ? a.top - Math.max(...t.map(x => x.bottom)) : 9; if (gap > -1 && gap < 3.5 && a.left < r.right) say("touch", k, `only ${gap.toFixed(1)} px below the words "${text(e)}"`); } }
    // row and gaps
    if (/flex|grid/.test(c.display)){ const kids = [...e.children].filter(k => seen(k) && screen(q(k)) && !/absolute|fixed/.test(cs(k).position)), rows = []; for (const k of kids){ const a = q(k), mid = (a.top + a.bottom) / 2, row = rows.find(x => Math.abs(x.mid - mid) < 8); row ? row.k.push(k) : rows.push({ mid, k: [k] }); }
      for (const { k } of rows){ const press = k.map(x => x.matches(PRESS) ? x : null).filter(x => x && (!clear(cs(x).backgroundColor) || n(cs(x).borderTopWidth) && !clear(cs(x).borderTopColor))); for (let i = 1; i < press.length; i++){ const a = q(press[i - 1]), b = q(press[i]), d = Math.abs(a.height - b.height); if (d > .6 && d < 13) say("row", press[i], `${Math.round(b.height * 10) / 10} high beside ${name(press[i - 1])} "${text(press[i - 1])}", ${Math.round(a.height * 10) / 10} high`); }
        if (k.length > 2 && !/space|evenly/.test(c.justifyContent) && new Set(k.map(x => x.tagName + (typeof x.className === "string" ? x.className.split(" ")[0] : ""))).size === 1){ const g = k.slice(1).map((x, i) => q(x).left - q(k[i]).right); if (Math.max(...g) - Math.min(...g) > 1.5) say("gaps", e, `the spaces in the row are ${g.map(x => Math.round(x * 10) / 10).join(", ")} px`); } } }
  }
  return [...out]; };
