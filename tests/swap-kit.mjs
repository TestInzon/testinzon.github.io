// tests/swap-kit.mjs — looks at one press the way an eye does: what was on the page the moment
// before, against the very first picture after it, with every movement held at its start. If the
// two differ, something changed AT ONCE: it stands elsewhere, is simply there, or simply gone.
// Runs in the page; used by tests/swaps.mjs. SW.press(element) -> { moved, came, went, opened, closed,
// jumped }, SW.layer(how) -> { popIn, popOut }.
// Time plays no part, so a busy computer can't change the answer. Left out: what stands on a
// layer (position fixed or absolute): the layer itself has to come and go gently. And words that only read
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
    await new Promise(requestAnimationFrame); // what a press before this one changed has been drawn: on a busy computer that can take a second
    if (!b.isConnected || !b.getClientRects().length) return { opened: [], closed: [], jumped: [], moved: [], came: [], went: [], seen: 0, lit: 0, scrolled: 0 }; // gone meanwhile (a picker that closes by itself): nobody can press it
    const was = things(), stood = new Set([...document.body.querySelectorAll("*")].filter(e => e.getBoundingClientRect().height > 8)), old = new Set(document.getAnimations()), y0 = scrollY, up = over(), set = choice(b), real = Element.prototype.animate, held = [];
    Element.prototype.animate = function(){ const a = real.apply(this, arguments); a.pause(); a.currentTime = 0; held.push(a); return a; };
    // glide.js and soft.js end a movement by the clock too, in case its end is never told. Here it is held, and on a busy
    // computer the first picture can come later than that clock: it would find everything already in its new place.
    const clock = window.setTimeout, ends = [640, 660, 700, window.TPGlide ? TPGlide.OPEN + 400 : 0, window.TPGlide ? TPGlide.MS + 400 : 0, window.TPSoft ? TPSoft.MS + 400 : 0];
    window.setTimeout = (f, ms, ...a) => clock(f, ends.includes(ms) ? ms + 5000 : ms, ...a);
    (how || (e => e.click()))(b); await new Promise(requestAnimationFrame); Element.prototype.animate = real; window.setTimeout = clock;
    const css = document.getAnimations().filter(a => !old.has(a) && !held.includes(a)); css.forEach(a => { try { a.pause(); a.currentTime = 0; } catch (e){} });
    // soft.js scrolls along so that the pressed button stays under the finger: then the screen is what counts, not the page
    const top0 = was.get(b), here = b.isConnected && b.getBoundingClientRect(), dy = top0 && here && Math.abs(here.top - top0.y) < 3 ? 0 : scrollY - y0, now = things(), moved = [], came = [], went = [];
    now.forEach((q, e) => { const p = was.get(e); if (p){ const far = Math.max(Math.min(Math.abs(q.x - p.x), Math.abs(q.x + q.w / 2 - p.x - p.w / 2), Math.abs(q.x + q.w - p.x - p.w)), Math.min(Math.abs(q.y - p.y + dy), Math.abs(q.y - p.y))); if (far > JUMP) /* with the page's scroll, or still on the screen (a button stuck to its edge) */ moved.push(name(e) + " " + Math.round(far)); }
      else if (q.o > .5 && q.w * q.h > AREA && !stood.has(e) && q.y + dy < innerHeight - 4 && q.y + q.h + dy > 4) came.push([e, q]); });
    was.forEach((p, e) => { if (!now.has(e) && !(e.isConnected && e.getBoundingClientRect().height > 8 && seen(e) > .5) && p.o > .5 && p.w * p.h > AREA && p.y - dy > 4 && p.y + p.h - dy < innerHeight - 4) went.push([e, p]); });
    const lost = went.filter(([, p]) => ![...now].some(([, q]) => near(q, { ...p, y: p.y - dy }))), fresh = came.filter(([, q]) => ![...was].some(([, p]) => near({ ...p, y: p.y - dy }, q)));
    const top = over(), opened = [...top].filter(([e, v]) => !up.has(e) && v.o > .35 && !again(e, v, up)).map(([e]) => name(e)), closed = [...up].filter(([e, v]) => v.o > .6 && !top.has(e) && !again(e, v, top) && ![...old].some(a => a.effect && a.effect.target === e)).map(([e]) => name(e)), jumped = set && set() ? [set()] : [];
    held.concat(css).forEach(a => { try { a.play(); } catch (e){} });
    return { opened, closed, jumped, moved, came: fresh.map(x => name(x[0])), went: lost.map(x => name(x[0])), seen: was.size, lit: held.length, scrolled: dy };
  }
  // The other half: what opens ON the page (a sheet, card, menu). Whatever how() opens must start
  // unseen or away from its place, whatever it closes must still be there in the first picture.
  const over = () => { const out = new Map(); for (const e of document.body.querySelectorAll("*")){ if (e.closest("svg,canvas,[data-glide-copy],.car-stage" /* the ring of characters is a piece of the page: it comes and goes with its part (tests/glide.mjs) */) || !/fixed|absolute/.test(getComputedStyle(e).position)) continue;
    const c = getComputedStyle(e), r = e.getBoundingClientRect(); if (r.width * r.height < 6000 || r.bottom < 2 || r.top > innerHeight - 2 || r.right < 2 || r.left > innerWidth - 2 || !(+c.zIndex > 0)) continue;
    if (c.backgroundColor === "rgba(0, 0, 0, 0)" && c.backgroundImage === "none" && !(parseFloat(c.borderTopWidth) > 0)) continue; const o = seen(e); if (o < .06 || [...out.keys()].some(k => k.contains(e))) continue; out.set(e, { o, x: r.left, y: r.top, w: r.width, h: r.height, tap: c.pointerEvents !== "none" }); } return out; };
  // a menu that is drawn anew where it stood is still there
  const again = (e, v, there) => [...there].some(([k, w]) => k.tagName === e.tagName && k.className === e.className && Math.abs(w.x - v.x) < 3 && Math.abs(w.y - v.y) < 3);
  // One choice out of a few that stand edge to edge: the filled side has to travel. Gives a function that says, in
  // the first picture, whether the fill already sits on the pressed side and has left the other one.
  const filled = e => !/^(transparent|rgba\(\d+, \d+, \d+, 0(\.\d+)?\))$/.test(getComputedStyle(e).backgroundColor);
  const choice = b => { const row = e => e && e.parentElement ? [...e.parentElement.children].filter(k => k.tagName === "BUTTON") : [], l = row(b), r = b.getBoundingClientRect(); if (l.length < 2 || filled(b)) return null;
    const q = l.map(e => e.getBoundingClientRect()); if (q.some((x, i) => i && !(Math.abs(x.top - q[i - 1].top) < 3 && x.left - q[i - 1].right < 6))) return null; const was = l.map(filled), at = was.indexOf(true), me = l.indexOf(b); if (at < 0 || was.filter(Boolean).length !== 1) return null;
    return () => { let n = row(b); if (!b.isConnected) n = row([...document.querySelectorAll("button")].find(e => { const x = e.getBoundingClientRect(); return Math.abs(x.left - r.left) < 3 && Math.abs(x.width - r.width) < 3 && Math.abs(x.top - r.top) < 160; })); return n.length === l.length && filled(n[me]) && !filled(n[at]) ? name(b) : ""; }; };
  async function layer1(how){ await new Promise(requestAnimationFrame); const was = over(), old = new Set(document.getAnimations()), onItsWay = new Set([...old].map(a => a.effect && a.effect.target)); how(); // (Origin's bar at the foot, sliding away by itself as the page scrolls) await new Promise(requestAnimationFrame);
    const fresh = document.getAnimations().filter(a => !old.has(a)); fresh.forEach(a => { try { a.pause(); a.currentTime = 0; } catch (e){} }); const now = over();
    const popIn = [...now].filter(([e, v]) => !was.has(e) && v.o > .35 && !again(e, v, was)).map(([e]) => name(e)), popOut = [...was].filter(([e, v]) => v.o > .6 && !now.has(e) && !again(e, v, now) && !onItsWay.has(e)).map(([e]) => name(e)); fresh.forEach(a => { try { a.play(); } catch (e){} });
    return { popIn, popOut, was: was.size, now: now.size, list: [...now.keys()].map(name) }; }
  return { press, things, over, layer: layer1, name }; })(); };
