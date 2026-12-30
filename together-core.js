/* together-core.js — v2.692.0 · where somebody is, told in as few words as possible
   ─────────────────────────────────────────────────────────────────
   Several people in one place see each other walk (a friend's garage, the village square). Nobody sends their place again and again:
   they send where they are going, once, with the moment they set off by the server's clock. Every page works out the rest for itself, so
   a walk through the whole garage is one line of about forty letters, and everybody sees the same step at the same moment.

     "h|t|x,z|q"          standing at x,z, facing q
     "p|t|v|x,z;x,z;…|q"  walking that way from t on, v metres a second, and facing q at its end (left out: the way they came)
     "s|t|x,z|vx,vz"      pushed by a stick or keys: from there, that fast, until the next line comes (COAST at most)
   t: milliseconds of the server's clock in base 36; x, z: centimetres; q: hundredths of a radian; v, vx, vz: centimetres a second.
   No page trusts such a line: read() gives null for anything else.

     TPWay.write(m) / .read(line)     m = { k, t, v, pts: [[x, z], …], q } or { k: "s", t, x, z, vx, vz }
     TPWay.at(m, now)                 { x, z, q, vx, vz, going }    q is null while the way itself says it
     TPWay.stands(x, z, q, t)  .walks(pts, v, t, q)  .pushed(x, z, vx, vz, t)      .pace(metres)   how fast somebody walks that far
     TPWay.off(m, now, x, z)          how far a page that only knows m would be from there
   No page, no Firebase, no 3D in here: tests/check-v2-together.js runs it as it is. */
(function(root){
  "use strict";
  var RAMP = .3, COAST = 1400, FAR = 900 /* metres from the middle: the world goes on behind the village */, MOST = 24;
  function n(x){ return Math.round(x * 100); }
  function num(s){ return /^-?\d{1,6}$/.test(s) ? +s / 100 : NaN; }
  /* Stamp's hall from inside lies beyond the world, about x 5000 (planet3d.js, ROOM) */ function hall(a, b){ return a > 4950 && a < 5050 && Math.abs(b) < 50; }
  function pair(s){ var p = String(s).split(","), a = num(p[0]), b = num(p[1]); return p.length === 2 && (Math.abs(a) <= FAR && Math.abs(b) <= FAR || hall(a, b)) ? [a, b] : null; }
  function stands(x, z, q, t){ return { k: "h", t: t, x: x, z: z, q: q || 0 }; }
  function pushed(x, z, vx, vz, t){ return { k: "s", t: t, x: x, z: z, vx: vx, vz: vz }; }
  function walks(pts, v, t, q){ return measured({ k: "p", t: t, v: v, pts: pts, q: q == null ? null : q }); }
  function measured(m){ var L = [0]; for (var i = 1; i < m.pts.length; i++) L.push(L[i - 1] + Math.hypot(m.pts[i][0] - m.pts[i - 1][0], m.pts[i][1] - m.pts[i - 1][1])); m.legs = L; m.long = L[L.length - 1]; m.r = Math.min(RAMP, m.long / m.v || 0); m.T = m.long / m.v + m.r; return m; }
  function write(m){
    var h = m.k + "|" + Math.round(m.t).toString(36) + "|";
    if (m.k === "h") return h + n(m.x) + "," + n(m.z) + "|" + n(m.q);
    if (m.k === "s") return h + n(m.x) + "," + n(m.z) + "|" + n(m.vx) + "," + n(m.vz);
    return h + n(m.v) + "|" + m.pts.map(function(p){ return n(p[0]) + "," + n(p[1]); }).join(";") + (m.q == null ? "" : "|" + n(m.q));
  }
  function read(line){
    if (typeof line !== "string" || line.length > 420) return null;
    var p = line.split("|"), t = /^[0-9a-z]{6,9}$/.test(p[1] || "") ? parseInt(p[1], 36) : NaN, a, b, q; if (!isFinite(t)) return null;
    if (p[0] === "h" && p.length === 4){ a = pair(p[2]); q = num(p[3]); return a && isFinite(q) ? stands(a[0], a[1], q, t) : null; }
    if (p[0] === "s" && p.length === 4){ a = pair(p[2]); b = pair(p[3]); return a && b && Math.hypot(b[0], b[1]) <= 6 ? pushed(a[0], a[1], b[0], b[1], t) : null; }
    if (p[0] !== "p" || p.length < 4 || p.length > 5) return null;
    var v = num(p[2]), pts = p[3].split(";").map(pair); q = p.length === 5 ? num(p[4]) : null;
    return v >= .3 && v <= 6 && pts.length > 1 && pts.length <= MOST && pts.every(Boolean) && (q === null || isFinite(q)) ? walks(pts, v, t, q) : null;
  }
  function turn(dx, dz){ return Math.atan2(dx, dz); }
  function at(m, now){
    var s = Math.max(0, now - m.t) / 1000;
    if (m.k === "h") return { x: m.x, z: m.z, q: m.q, vx: 0, vz: 0, going: false };
    if (m.k === "s"){ var c = Math.min(s, COAST / 1000), on = s < COAST / 1000; return { x: m.x + m.vx * c, z: m.z + m.vz * c, q: null, vx: on ? m.vx : 0, vz: on ? m.vz : 0, going: on && Math.hypot(m.vx, m.vz) > .05 }; }
    // off with a soft start, there with a soft stop: the same sum on every device
    var P = m.pts, last = P.length - 1, r = m.r, far, v;
    if (s >= m.T || !m.long){ var e = P[last], f = P[Math.max(0, last - 1)]; return { x: e[0], z: e[1], q: m.q == null ? turn(e[0] - f[0], e[1] - f[1]) : m.q, vx: 0, vz: 0, going: false }; }
    if (s < r){ far = m.v * s * s / (2 * r); v = m.v * s / r; } else if (s > m.T - r){ var u = m.T - s; far = m.long - m.v * u * u / (2 * r); v = m.v * u / r; } else { far = m.v * (s - r / 2); v = m.v; }
    var i = 1; while (i < last && m.legs[i] < far) i++;
    var a = P[i - 1], b = P[i], l = m.legs[i] - m.legs[i - 1] || 1e-6, k = (far - m.legs[i - 1]) / l, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
    return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, q: null, vx: dx * v, vz: dz * v, going: true };
  }
  function off(m, now, x, z){ var p = at(m, now); return Math.hypot(p.x - x, p.z - z); }
  function pace(d){ return Math.min(2.4, 1.25 + d * .16); }
  root.TPWay = { write: write, read: read, at: at, stands: stands, walks: walks, pushed: pushed, off: off, pace: pace, hall: hall, COAST: COAST, MOST: MOST };
})(typeof window !== "undefined" ? window : globalThis);
