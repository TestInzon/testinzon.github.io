// tests/slow-chip.mjs — a pretend graphics chip, as slow as one likes, for checks of what the page does when pictures come late (tests/ending-goes.mjs).
// Our computer has no chip, and the browser's stand-in is far slower than any laptop, so nothing real can be tried with it. Here nothing is drawn: every order adds
// to what the chip still has to do, by how many triangles and dots it asks for, and a mark (fenceSync) answers once that is done. As in a real browser the next
// picture waits when the chip is more than one behind, and a question about a drawing instruction that isn't put together yet holds the page.
// Use: await page.evaluateOnNewDocument(slowChip, { tri: ms for 100,000 triangles, dot: ms for a million dots, link: ms to put one instruction together }).
//   window.__chip: { k: how much slower than that from now on, hang: true (never answers any more), seen: pictures shown, linked, held: ms the page waited for instructions }
export function slowChip(o){
  const C = window.__chip = { k: 1, hang: false, free: 0, links: 0, linked: 0, held: 0, tris: 0, calls: 0 }, P = WebGL2RenderingContext.prototype, now = () => performance.now(), marks = new WeakMap(), ready = new WeakMap(), dots = new WeakMap();
  const work = ms => { C.free = Math.max(C.free, now()) + ms * C.k; };
  const tri = (gl, mode, n, m) => { const t = mode === gl.TRIANGLES ? n / 3 * (isFinite(m) ? m : 0) : 0; C.tris += t; C.calls++; work(.01 + t / 1e5 * o.tri); };
  P.drawElements = function(a, n){ tri(this, a, n, 1); }; P.drawArrays = function(a, f, n){ tri(this, a, n, 1); }; P.drawElementsInstanced = function(a, n, t, s, m){ tri(this, a, n, m); }; P.drawArraysInstanced = function(a, f, n, m){ tri(this, a, n, m); };
  const clear = P.clear; P.clear = function(b){ clear.call(this, b); const v = dots.get(this) || [300, 150]; if (b & this.COLOR_BUFFER_BIT) work(v[0] * v[1] / 1e6 * o.dot); };      // once for a target: what fills it costs by its size
  const view = P.viewport; P.viewport = function(x, y, w, h){ dots.set(this, [w, h]); view.call(this, x, y, w, h); };
  P.fenceSync = function(){ const s = { }; marks.set(s, C.free); return s; }; P.deleteSync = function(){}; P.getSyncParameter = function(s){ return !C.hang && now() >= (marks.get(s) || 0) ? this.SIGNALED : this.UNSIGNALED; };
  P.createQuery = () => ({}); P.beginQuery = function(t, q){ q.at = C.free; }; P.endQuery = P.deleteQuery = function(){}; P.getQueryParameter = function(){ return false; };
  const link = P.linkProgram, ask = P.getProgramParameter; P.linkProgram = function(p){ link.call(this, p); C.links = Math.max(C.links, now()) + o.link; C.linked++; ready.set(p, C.links); };
  P.getProgramParameter = function(p, k){ const at = ready.get(p) || 0; if (k === 0x91B1) return now() >= at; if (now() < at){ const t = now(); while (now() < at); C.held += now() - t; } return ask.call(this, p, k); };
  /* sixty pictures a second by the clock: this browser puts its page together without a chip, and its own pictures come far later than that */
  let n = 0, due = 0, list = new Map(); const turn = () => { if (!list.size){ due = 0; return; } due = Math.max(due + 1000 / 60, now()); if (document.hidden || C.free - now() > 34 || C.hang && window.__chipStops){ setTimeout(turn, 8); return; } const l = [...list.values()]; list.clear(); const t = now(); for (const f of l) try { f(t); } catch (e){ setTimeout(() => { throw e; }); } setTimeout(turn, Math.max(0, due + 1000 / 60 - now())); };
  window.requestAnimationFrame = f => { list.set(++n, f); if (!due){ due = now(); setTimeout(turn, 1000 / 60); } return n; }; window.cancelAnimationFrame = k => { list.delete(k); };
}
