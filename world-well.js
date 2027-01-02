/* world-well.js · drinking at the well on the Mountain's top: the button, the way to a free place at the rim, the drink as everybody sees it, and two quick and refreshed minutes afterwards
   ─────────────────────────────────────────────────────────────────
   The owner, 2 Jan 2027: "And water drinking animations, and allows user to move faster and energises".
     const W = drinks({ B, V, near, play, free, turn, me, clock, act, lit, host, calm })      B: the land (world-beyond.js)      act(what, at)  tells the others      lit(id)  energised, as at a campfire (energy.js)
     W.told(id, at)     somebody else drinks      W.swift(id)  are they quick just now?      W.left()  how long I still am, ms      W.pool  the middle of the bowl      W.step(dt)      W.end()
   Numbers and places: fount-core.js. The drinking itself: together-moves.js, drink. The speed: move-core.js (I.swift), and on a way one has tapped together3d.js. Quick is quick on one's own feet only: no vehicle,
   no race and no slide knows of it. */
import { drops } from './fount3d.js?v=2.1174.0';
const DROP = '<path d="M12 3c3.6 4.6 5.6 7.6 5.6 10.6a5.6 5.6 0 0 1-11.2 0C6.4 10.6 8.4 7.6 12 3z"/>';
const SAYS = { verse: ['“Whoever is thirsty, let him come” (Rev 22:17)', '“목마른 자도 올 것이요” (계 22:17)'], swift: ['Refreshed! For two minutes you run faster', '기운이 솟아요! 2분 동안 더 빨리 달려요'] };
export function drinks(o) {
  const { B, V, near } = o, G = V.G, M = B.mountain, W = B.kit.W, C = window.TPFount, m_ = W.hall && W.hall.m, at = C.at(M, m_), pool = [at.x, at.z], spots = C.spots(M, m_), book = C.ledger(), ME = o.me; let gone = false, going = null, rain = null, trail = {}, shown = -1;
  const inn = p => { const q = at.in(p.x, p.z); return Math.hypot(q[0], q[1]); }, well = () => B.hall && B.hall.well, wet = () => rain || (rain = (() => { const r = drops(B.kit, B.kit.light ? 96 : 200); B.group.add(r.mesh); return r; })());
  /* the nearest place at the rim where nobody stands; all six taken: the nearest one all the same */
  const place = () => { const m = G.me, L = spots.slice().sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z)), taken = s => [...G.people.values()].some(p => p && p !== m && Math.abs(p.y - m.y) < 1.5 && Math.hypot(p.x - s.x, p.z - s.z) < .62); return L.find(s => !taken(s)) || L[0]; };
  near.add({ id: 'spring', at: pool, r: 4.1, icon: DROP, word: ['Drink', '마시기'], can: () => !going && o.free() && Math.abs(G.me.y - M.top) < 1.4 && G.doing(ME) !== 'drink', go() { const s = place(), m = G.me; going = { s, t: 0, still: 0, x: m.x, z: m.z }; if (Math.hypot(s.x - m.x, s.z - m.z) > .16) V.walk(s.x, s.z, s.q); else o.turn(s.q); } });
  /* at the rim: down one goes */
  const begin = () => { going = null; const t = o.clock(); o.act('drink', t); run(ME, t); near.say(SAYS.verse, { of: 'spring', rank: 2, ms: 4200 }); look(); };
  /* the eye comes round to the side for it, between two pillars, and back behind as soon as one is done or walks on */
  const look = () => { const K = V.look, m = G.me, had = K.view; if (o.calm || K.eyes || K.shot) return; const q = at.in(m.x, m.z), l = Math.hypot(q[0], q[1]) || 1, u = q[0] / l, v = q[1] / l, c = at.in(m.x + Math.sin(K.yaw), m.z + Math.cos(K.yaw)), k = (c[0] - q[0]) * v - (c[1] - q[1]) * u < 0 ? -1 : 1, far = V.canvas && V.canvas.clientWidth < V.canvas.clientHeight ? 5.3 : 3.7, e = at.out(q[0] + u * far * .11 + v * k * far, q[1] + v * far * .11 - u * k * far), a = at.out(q[0] * .78, q[1] * .78), y = M.top;
    K.view = function view(...a_) { const other = had ? had(...a_) : null; if (gone || G.doing(ME) !== 'drink' || window.TPFloat && window.TPFloat.now) { if (K.view === view) K.view = had; return other; } return other || { eye: [e[0], y + 2.05, e[1]], at: [a[0], y + 1.25, a[1]] }; }; };
  /* what comes at its moment of a drink goes by the world's clock, not by a timer: a page that stood still for a moment does it all the same, and whoever has walked on meanwhile gets nothing */
  let due = []; const later = (t, id, f) => due.push({ t, id, f }), fall_ = now => { if (!due.length) return; const L = due; due = []; for (const e of L) if (e.t > now) { if (G.doing(e.id) === 'drink') due.push(e); } else if (G.doing(e.id) === 'drink') e.f(); };
  /* somebody drinks, I or a friend: the same on every page */
  function run(id, t) { const p = G.people.get(id); if (!p || o.clock() - t > 6000) { if (p && o.clock() - t < C.LONG) book.drink(id, t + C.SIP); return; }
    const d = Math.max(C.BOWL + .45, Math.min(2.1, inn(p))), m = G.me, by = () => m ? Math.max(0, 1 - Math.hypot(p.x - m.x, p.z - m.z) / 16) : 0; G.do(id, 'drink', t, { d, to_: pool, sip: q => { const w = well(); if (w) w.sip(q.x, q.z); if (by() > .4) o.play('sip', id === ME ? {} : { soft: true }); } });
    later(t + C.SIP, id, () => { book.drink(id, t + C.SIP); o.lit(id); if (id === ME) { near.did('spring'); paint(); } });
    later(t + 2750, id, () => { const a = p.q, x = p.x + Math.sin(a) * .42, z = p.z + Math.cos(a) * .42; if (by() > 0 && !o.calm) wet().put(x, p.y + (p.tall || 1.3) * .62, z, 0, 9); if (id === ME) near.say(SAYS.swift, { hint: 'swift', rank: 2, ms: 4600 }); }); }
  /* the small sign on the round map's rim: a drop, and the ring round it that runs out */
  let sign = null; const paint = () => { const l = book.left(ME, o.clock()), k = l > 0 ? Math.ceil(l / 1000) : 0; if (k === shown) return; shown = k; const host = o.host && o.host.querySelector('.ws-disc'); if (!sign && k && host) { sign = document.createElement('span'); sign.className = 'ww-swift'; sign.setAttribute('aria-hidden', 'true'); sign.innerHTML = '<svg viewBox="0 0 24 24">' + DROP + '</svg>'; host.appendChild(sign); } if (sign) { sign.classList.toggle('on', k > 0); sign.classList.toggle('low', k > 0 && k <= 10); sign.style.setProperty('--left', (l / C.LONG).toFixed(3)); } };
  const api = { pool, spots, book, told(id, t) { run(id, t); }, swift: id => book.swift(id, o.clock()), left: () => book.left(ME, o.clock()), out(id) { book.out(id); delete trail[id]; }, get going() { return !!going; },
    step(dt) { if (gone) return; const m = G.me; if (rain) rain.step(); fall_(o.clock()); paint(); if (!m) return;
      if (going) { going.t += dt; const g = going, d = Math.hypot(m.x - g.s.x, m.z - g.s.z), v = Math.hypot(m.vx || 0, m.vz || 0); g.still = v < .25 ? g.still + dt : 0; if (m.riding || o.pushed() || g.t > 5) going = null; else if (d < .34 && g.still > .08 || g.t > .8 && g.still > .5 && inn(m) < C.STAND + .8) begin(); else if (g.still > 1.2) going = null; }
      if (o.calm) return; const t = o.clock(); for (const p of G.people.values()) { if (!p || p.riding || !book.swift(p.id, t)) continue; const v = Math.hypot(p.vx || 0, p.vz || 0); if (v < 3.4 || Math.hypot(p.x - m.x, p.z - m.z) > 34) continue; const e = trail[p.id] = (trail[p.id] || 0) + dt * v; if (e < .34) continue; trail[p.id] = 0; const a = Math.random() * 6.28; wet().put(p.x + Math.sin(a) * .18 - p.vx * .03, p.y + .16 + Math.random() * .35, p.z + Math.cos(a) * .18 - p.vz * .03, 1, 1, p.vx * .45, p.vz * .45); } },
    end() { if (gone) return; gone = true; near.drop('spring'); if (rain) rain.end(); if (sign) sign.remove(); } };
  return api;
}
