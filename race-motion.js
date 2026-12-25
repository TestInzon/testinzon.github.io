/* race-motion.js: how a car moves along the road, from 0 (the start line) to 1
   (the finish). Load it before race-bar.js. Where the road goes, and what it
   looks like, is up to the flat road (race-bar.js) and race3d.js.
   v2.270.0 (the owner, 25 Dec 2026: "make the animation smoother on the
   vehicles, if they have to go slower to not look like they're constantly
   stopping waiting for the finished word"): a car was sent to its player's
   newest word and stood there until the next one. Now it drives at the pace of
   its player's last few words and rolls on towards the next one while that is
   being typed; it eases off when the word is late, and only somebody who has
   really stopped comes to a standstill.
     It stays honest: a car is never a whole word further than its player, and
   whoever is ahead by a word is ahead on the road.
     The line (the owner: "animate their car like zooming past (justifying how
   they finished first …)"): who finishes drives to it at once, however far
   back the car was, and cars cross in the order their players finished. Until
   then nobody crosses, also with every word done.
     The sum runs in steps of its own on one clock, never frame by frame: a
   phone at 10 frames a second and a computer at 120 put a car in the same
   place at the same moment (v2.131.0).
     set(id, p, now, o)   p: 0 to 1. o.word: how much of the road one word is;
                          o.done: when this player finished, on the room's clock
     type(id, part, now)  your own car only: the words typed that the room hasn't been
                          told of yet, and how much of the next one, as in 1.4
     at(id, now)          { x, v, a, born, rush }: place, speed, how fast it
                          changes, and 0 to 1 how much it is catching up
     clear()              a new round: everybody is back on the line */
const RaceMotion = (function(){
  const H = 1 / 60, all = {};
  let G = null;
  const clamp = function(v, a, b){ return Math.max(a, Math.min(b, v)); };
  // how much of the next word is likely done: even at first, then easing off, never all of it
  function lead(u){ return u < 0.4 ? u : 0.4 + 0.55 * (1 - Math.exp(-(u - 0.4) / 0.9)); }
  function slope(u){ return u < 0.4 ? 1 : Math.exp(-(u - 0.4) / 0.9) * 0.61; }
  function edge(s){ return clamp(s.w * 0.4, 0.002, 0.012); }
  function step(s, t){
    let vT, soft = 0.2;
    if (s.done){ vT = Math.max((1 - s.x) * 4.4, s.far * 0.35, 0.02); soft = 0.09; }
    else {
      const u = (t - s.t) / 1000 * s.r, own = s.part !== null, since = own ? (t - s.key) / 1000 : 0;
      const l = s.p > 0 || own ? (own ? s.part - 0.07 * (s.part % 1) : lead(u)) : 0;
      const g = !(s.p > 0 || own) ? 0 : own ? Math.exp(-Math.max(0, since - 0.45) / 0.35) : slope(u);
      const T = Math.min(1 - edge(s), Math.max(0, s.p + s.w * (l - (s.p > 0 ? 0.3 : 0)))), e = (T - s.x) / s.w, far = Math.abs(e);
      const k0 = 1 + Math.min(3, Math.max(0, far - 0.7) * 1.5);   // the further off, the quicker
      vT = s.w * ((own ? s.kr : s.r) * g * (e < 0 ? Math.max(0, 1 + e / 0.8) : 1) + e * k0);
      if (s.behind) vT += s.w * 1.6;        // somebody it has passed is still beside it: go by
      if (s.ahead) vT *= 0.3;
      if (e > -1.2) vT = Math.max(0, vT);   // it never rolls back over a word that comes late
      soft = e < 0 ? Math.max(0.08, 0.28 + e * 0.35) : Math.min(0.28, 0.26 / k0);   // and never so quick that it runs past
      if (T >= 1 - edge(s) && e < 0.02) vT = 0;
    }
    const k = 1 - Math.exp(-H / soft), a = (vT - s.v) * k / H;
    s.v += (vT - s.v) * k; s.a += (a - s.a) * 0.25; s.x += s.v * H;
    const top = s.done ? 1 : 1 - edge(s);
    if (s.x > top){ s.x = top; s.v = 0; }
    if (s.x < 0){ s.x = 0; s.v = 0; }
    const want = s.done ? (1 - s.x > Math.max(0.02, s.w) ? 1 : 0) : clamp((s.p - s.x) / s.w / 3 - 0.8, 0, 0.6);
    s.rush += (want - s.rush) * (want > s.rush ? 0.2 : 0.07);
  }
  function q(s){ return s.p + s.w * Math.floor(s.part || 0); }
  function run(now){
    if (G === null) G = now;
    if (now - G > 4000) G = now - 4000;
    const ids = Object.keys(all);
    while (G + H * 1000 <= now){
      G += H * 1000;
      ids.forEach(function(id){ const s = all[id]; s.was = s.x; s.ahead = s.behind = false; });
      for (let i = 0; i < ids.length; i++) for (let j = 0; j < ids.length; j++){
        const a = all[ids[i]], b = all[ids[j]];
        if (q(a) > q(b) + 1e-7 && a.x < b.x + 0.1 * a.w && !a.done && !b.done){ a.behind = true; if (b.x > a.x) b.ahead = true; }
      }
      ids.forEach(function(id){ step(all[id], G); });
      // the line is crossed in the order the players finished
      const fin = ids.map(function(id){ return all[id]; }).filter(function(s){ return s.done; }).sort(function(a, b){ return a.done - b.done; });
      let open = true;
      fin.forEach(function(s){ const top = 1 - edge(s); if (!open && s.x > top){ s.x = Math.max(s.was, Math.min(s.x, top)); if (s.was <= top) s.v = 0; } if (s.x < 0.9995) open = false; });
    }
  }
  function at(id, now){
    const s = all[id];
    if (!s) return { x: 0, v: 0, a: 0, born: now, rush: 0 };
    run(now);
    const d = Math.max(-0.05, Math.min(H, (now - G) / 1000));
    return { x: clamp(s.x + s.v * d, 0, s.done ? 1 : 1 - edge(s)), v: s.v, a: s.a, born: s.born, rush: s.rush };
  }
  function set(id, p, now, o){
    p = clamp(p || 0, 0, 1); o = o || {};
    let s = all[id]; const w = clamp(o.word || (s && s.w) || 0.02, 1e-5, 1);
    if (!s || (p === 0 && s.p > 0.1)){   // v2.94.2: a new round starts on the line, never by rolling back to it
      run(now);
      s = all[id] = { x: s || !(p < 1 || o.done) ? 0 : p, v: 0, a: 0, p: p, w: w, r: 0.5, t: now, key: 0, part: null, k: [], kr: 0, born: now, done: 0, far: 0, rush: 0, was: 0, h: [[now, p]] };
      if (!o.done) s.x = Math.min(s.x, 1 - edge(s)); else { s.x = p; s.done = o.done; }
      if (o.done) s.x = 1;
      return;
    }
    s.w = w;
    if (o.done && !s.done){ run(now); s.done = o.done; s.far = 1 - s.x; s.p = 1; return; }
    if (s.done && o.done) s.done = o.done;   // the room's own clock has the last word
    if (s.done || Math.abs(s.p - p) < 1e-9) return;
    run(now);
    if (p > s.p){
      const gap = (now - s.t) / 1000;
      if (s.p > 0 && gap > Math.max(3.5, 3.5 / s.r)) s.h = [[now - 1000 * Math.min(3, (p - s.p) / w / Math.max(0.2, s.r * 0.8)), s.p]];   // back after a pause: the old pace, a bit calmer
      s.h.push([now, p]);
      while (s.h.length > 2 && (s.h.length > 8 || now - s.h[0][0] > 14000)) s.h.shift();
      const f = s.h[0];
      s.r = clamp((p - f[1]) / w / Math.max(0.25, (now - f[0]) / 1000), 0.12, 3.5);
      s.t = now; if (s.part !== null) s.part = Math.max(0, s.part - Math.round((p - s.p) / w));
    } else { s.h = [[now, p]]; s.t = now; }
    s.p = p;
  }
  function type(id, part, now){
    const s = all[id]; if (!s || s.done) return;
    part = clamp(part || 0, 0, 4);
    if (s.part === part) return;
    run(now);
    const q = s.p / s.w + part, k = s.k = (s.part === null ? [] : s.k).filter(function(x){ return now - x[0] < 1400; });
    s.part = part; s.key = now; k.push([now, q]);
    s.kr = k.length > 1 ? clamp((q - k[0][1]) / Math.max(0.4, (now - k[0][0]) / 1000), 0, 3.5) : Math.min(s.r, 0.6);
  }
  return { set: set, type: type, at: at, drop: function(id){ delete all[id]; }, clear: function(){ Object.keys(all).forEach(function(id){ delete all[id]; }); } };
})();
