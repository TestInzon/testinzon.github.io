// tests/swap-kit.mjs — looks at one press the way an eye does: what was on the page the moment
// before, against the very first picture after it, with every movement held at its start. If the
// two differ, something changed AT ONCE: it stands elsewhere, is simply there, or simply gone.
// Runs in the page; used by tests/swaps.mjs. SW.press(element) -> { moved, came, went, seen }.
// Time plays no part, so a busy computer can't change the answer. Left out: what stands on a
// layer (position fixed or absolute), which opens in its own way, and words that only read
// differently in the same place.
export const kit = () => { if (window.SW) return; window.SW = (() => {
  const JUMP = 16, AREA = 1200;
  const own = e => { for (const n of e.childNodes) if (n.nodeType === 3 && n.data.trim()) return true; return false; };
  const layer = e => { for (let k = e; k && k !== document.body; k = k.parentElement){ if (k.hasAttribute("data-glide-copy")) return false; if (/fixed|absolute/.test(getComputedStyle(k).position)) return true; } return false; };
  const seen = e => { if (!e.checkVisibility({ visibilityProperty: true })) return 0; let o = 1; for (let k = e; k && k !== document.documentElement; k = k.parentElement) o *= +getComputedStyle(k).opacity; return o; };
  // cut off by a closed drawer, a folded card or a scrolled box?
  const cut = (e, r) => { for (let k = e; k && k !== document.body; k = k.parentElement){ const c = getComputedStyle(k), q = k.getBoundingClientRect(); if (k !== e && /hidden|clip|auto|scroll/.test(c.overflowY) && (r.y >= q.bottom - 3 || r.y + r.h <= q.top + 3)) return true;
      const m = /inset\(([^)]*)\)/.exec(c.clipPath); if (m){ const v = m[1].split(" "), b = v[2] ?? v[0], cutB = /%/.test(b) ? q.height * parseFloat(b) / 100 : parseFloat(b); if (r.y >= q.bottom - cutB - 3) return true; } } return false; };
  const things = () => { const out = new Map(); for (const e of document.body.querySelectorAll("*")){
    if (e.closest("svg,script,style,canvas") || !(own(e) || e.matches("img,button,input:not([type=range]):not([type=checkbox]),select,textarea"))) continue;
    const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth || layer(e)) continue;
    const v = { x: r.left, y: r.top, w: r.width, h: r.height }; v.o = seen(e); if (v.o < .05 || cut(e, v)) continue; out.set(e, v); } return out; };
  const near = (a, b) => Math.abs(a.x + a.w / 2 - b.x - b.w / 2) < JUMP && Math.abs(a.y - b.y) < JUMP || (Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))) > .6 * Math.max(a.w * a.h, b.w * b.h);
  const name = e => (e.id ? "#" + e.id : e.tagName.toLowerCase() + "." + (e.classList[0] || "")) + ' "' + (e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 24) + '"';
  async function press(b, how){
    const was = things(), stood = new Set([...document.body.querySelectorAll("*")].filter(e => e.getBoundingClientRect().height > 8)), old = new Set(document.getAnimations()), y0 = scrollY, real = Element.prototype.animate, held = [];
    Element.prototype.animate = function(){ const a = real.apply(this, arguments); a.pause(); a.currentTime = 0; held.push(a); return a; };
    (how || (e => e.click()))(b); await new Promise(requestAnimationFrame); Element.prototype.animate = real;
    const css = document.getAnimations().filter(a => !old.has(a) && !held.includes(a)); css.forEach(a => { try { a.pause(); a.currentTime = 0; } catch (e){} });
    const dy = scrollY - y0, now = things(), moved = [], came = [], went = [];
    now.forEach((q, e) => { const p = was.get(e); if (p){ const far = Math.max(Math.min(Math.abs(q.x - p.x), Math.abs(q.x + q.w / 2 - p.x - p.w / 2), Math.abs(q.x + q.w - p.x - p.w)), Math.abs(q.y - p.y + dy)); if (far > JUMP) moved.push(name(e) + " " + Math.round(far)); }
      else if (q.o > .5 && q.w * q.h > AREA && !stood.has(e) && q.y + dy < innerHeight - 4 && q.y + q.h + dy > 4) came.push([e, q]); });
    was.forEach((p, e) => { if (!now.has(e) && !(e.isConnected && e.getBoundingClientRect().height > 8 && seen(e) > .5) && p.o > .5 && p.w * p.h > AREA && p.y - dy > 4 && p.y + p.h - dy < innerHeight - 4) went.push([e, p]); });
    const lost = went.filter(([, p]) => ![...now].some(([, q]) => near(q, { ...p, y: p.y - dy }))), fresh = came.filter(([, q]) => ![...was].some(([, p]) => near({ ...p, y: p.y - dy }, q)));
    held.concat(css).forEach(a => { try { a.play(); } catch (e){} });
    return { moved, came: fresh.map(x => name(x[0])), went: lost.map(x => name(x[0])), seen: was.size, lit: held.length, scrolled: dy };
  }
  return { press, things }; })(); };
