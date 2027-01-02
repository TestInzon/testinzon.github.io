/* way-lead.js · the way there: one thing in the world that somebody is on the way to, a friend, a job or a place, and its marker in the picture
   ─────────────────────────────────────────────────────────────────
   The owner, 29 Dec 2026: "a persistent circle map … showing also their way points per tasks"; "Minimap should show where friends are and can waypoint to them".
     const lead = TPLead({ V, host, lang, say, play, folk, blocked, box, arrived })        in the village: TPSquare.lead
     lead.jobs(f)       whoever has jobs (the noticeboard) says so once. f() → [{ id, at: [x, z], name: [EN, KO], what: [EN, KO], face: "a picture's address", color: "#c4622d", around: 40 }]
                        asked four times a second: a job that is done simply isn't in the list any more. around: metres, only for something hidden: "Somewhere around here", and inside it the marker rests
     led: { on, now: id, go(id), path: [[x, z] …] }   whoever leads to jobs already, with a marker and a light of their own (jobs.js): the way to a job is theirs then, and one of the two is always off
     lead.follow(t)     the way there. t: { kind: "friend", id } · { kind: "job", id } · { kind: "ride", id } a boat (rides(): what there is just now, free or not) · { kind: "place", id, at: [x, z], name, face, icon, near: 10 }        one at a time, the newer one counts
     lead.stop()        no more            lead.now     { kind, id, at, name, face, icon, color, around, far } or null      lead.list()   the jobs just now
     lead.next(m)       [x, z] on the way there, about m metres ahead of me (a light on the road, say)       lead.path(m)   the way itself, a point every four metres
     lead.on(f)         f(now) when another one is followed, or none      lead.step(dt)   once a picture      lead.end()
   The way keeps to roads and bridges and round the houses: a field of steps over the whole world (4 m a cell), worked out once for where one is going, in small pieces. In the air it is straight.
   It ends softly when one is there. Somebody who goes, hides or loses the line: one kind line, and it ends too. Nothing here goes over the wire: friends stand where the village already knows them. */
(function(root){
"use strict";
var CELL = 4, W = { there: ["You're there: {name}", "{name}에 도착했어요!"], found: ["You've found {name}!", "{name}님을 찾았어요!"], inside: ["{name} is in here: {does}.", "{name}님은 여기 있어요: {does}"], lost: ["{name} isn't around any more, so the way ends here.", "{name}님이 지금은 여기 없어서 길 안내를 마쳤어요."], next: ["Somebody took that one. The next free boat is {n} m away.", "다른 분이 먼저 탔어요. 빈 배가 {n} m 거리에 있어요."], out: ["Every boat is out just now. They come back to the jetty by themselves.", "지금은 배가 모두 나가 있어요. 조금 뒤에 선착장으로 돌아와요."], free: ["Show me a free one", "빈 배로 안내 받기"], around: ["Somewhere around here", "이 근처 어딘가"], m: ["{n} m", "{n} m"], go: ["Show me the way", "길 안내 받기"], stop: ["Stop showing the way", "길 안내 끄기"] };
/* how far, as one says it: every five metres near by, every ten farther off */
function round(d){ return d < 100 ? Math.max(5, Math.round(d / 5) * 5) : Math.round(d / 10) * 10; }
/* a heap of cells by how far they are */
function Heap(){ var K = [], C = []; return { get n(){ return K.length; }, put: function(k, c){ var i = K.length; K.push(k); C.push(c); while (i){ var p = i - 1 >> 1; if (K[p] <= k) break; K[i] = K[p]; C[i] = C[p]; i = p; } K[i] = k; C[i] = c; }, get: function(){ var r = [K[0], C[0]], k = K.pop(), c = C.pop(), n = K.length, i = 0; if (n){ for (;;){ var j = 2 * i + 1; if (j >= n) break; if (j + 1 < n && K[j + 1] < K[j]) j++; if (K[j] >= k) break; K[i] = K[j]; C[i] = C[j]; i = j; } K[i] = k; C[i] = c; } return r; } }; }
/* what a step costs in every cell of the world: least on a road or a bridge, more over grass and uphill, much through deep water; 0: no way through */
function* ground(map, box, out){
  var nx = Math.ceil((box[2] - box[0]) / CELL), nz = Math.ceil((box[3] - box[1]) / CELL), A = new Float32Array(nx * nz), H = new Float32Array(nx * nz), T = [[0, 0], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]];
  for (var j = 0, i = 0; j < nz; j++) for (var k = 0; k < nx; k++, i++){ if (i % 60 === 59) yield; var x = box[0] + (k + .5) * CELL, z = box[1] + (j + .5) * CELL, n = 0, best = 9; for (var q = 0; q < 5; q++){ var a = x + T[q][0], b = z + T[q][1]; if (!map.free(a, b)) continue; n++; var t = map.kind(a, b), c = t === "road" || t === "stone" || t === "wood" ? 1 : t === "water" ? 5 : 1.7; if (c < best) best = c; }
    H[i] = map.height(x, z); if (n < 2){ var y = map.deep ? map.deep(x, z) : 0; if (y > .2 && y < 6.5){ A[i] = 6; H[i] = map.level ? map.level(x, z) : H[i]; } continue; } A[i] = best; }
  for (i = 0; i < A.length; i++){ if (i % 4000 === 3999) yield; if (!A[i]) continue; var s = 0; if (i % nx) s = Math.abs(H[i] - H[i - 1]); if (i >= nx) s = Math.max(s, Math.abs(H[i] - H[i - nx])); A[i] *= 1 + Math.min(4, Math.max(0, s / CELL - .12) * 4); }
  out.g = { nx: nx, nz: nz, A: A, box: box };
}
/* from where one is going, how far every cell is */
function* spread(g, at, out){
  var nx = g.nx, D = new Float32Array(g.A.length).fill(1e9), h = Heap(), c = cellOf(g, at[0], at[1], true), n = 0; if (c < 0){ out.D = null; return; } D[c] = 0; h.put(0, c);
  while (h.n){ if (++n % 700 === 0) yield; var e = h.get(), i = e[1]; if (e[0] > D[i]) continue; var x = i % nx, z = (i - x) / nx; for (var b = -1; b < 2; b++) for (var a = -1; a < 2; a++){ if (!a && !b) continue; var X = x + a, Z = z + b; if (X < 0 || Z < 0 || X >= nx || Z >= g.nz) continue; var j = Z * nx + X; if (!g.A[j] || a && b && (!g.A[i + a] || !g.A[i + b * nx])) continue; var d = Math.fround(e[0] + (a && b ? 1.414 : 1) * (g.A[i] + g.A[j]) / 2) /* as the field keeps it: otherwise a cell waits for a number it can never have again */; if (d < D[j]){ D[j] = d; h.put(d, j); } } }
  out.D = D;
}
function cellOf(g, x, z, near){ var a = Math.floor((x - g.box[0]) / CELL), b = Math.floor((z - g.box[1]) / CELL), best = -1, d = 1e9; for (var r = 0; r <= (near ? 4 : 0); r++){ for (var q = -r; q <= r; q++) for (var p = -r; p <= r; p++){ if (Math.max(Math.abs(p), Math.abs(q)) !== r) continue; var X = a + p, Z = b + q; if (X < 0 || Z < 0 || X >= g.nx || Z >= g.nz || !g.A[Z * g.nx + X]) continue; var e = p * p + q * q; if (e < d){ d = e; best = Z * g.nx + X; } } if (best >= 0) return best; } return best; }
/* down the field from where I stand: a point every cell */
function walk(g, D, x, z, metres){
  var i = cellOf(g, x, z, true), L = [], left = metres; if (i < 0 || D[i] > 1e8) return null; while (left > 0 && D[i] > 0){ var best = -1, d = D[i], X = i % g.nx, Z = (i - X) / g.nx; for (var b = -1; b < 2; b++) for (var a = -1; a < 2; a++){ var p = X + a, q = Z + b; if (!a && !b || p < 0 || q < 0 || p >= g.nx || q >= g.nz) continue; var j = q * g.nx + p; if (!g.A[j] || a && b && (!g.A[i + a] || !g.A[i + b * g.nx])) continue; if (D[j] < d){ d = D[j]; best = j; } } if (best < 0) break; i = best; X = i % g.nx; L.push([g.box[0] + (X + .5) * CELL, g.box[1] + ((i - X) / g.nx + .5) * CELL]); left -= CELL; } return L;
}
function all(gen, breathe){ return (async function(){ for (;;){ var r = gen.next(); if (r.done) return; var w = breathe && breathe(); if (w) await w; } })(); }
root.TPLeadCore = { W: W, round: round, ground: ground, spread: spread, walk: walk, cellOf: cellOf, CELL: CELL };
if (typeof document === "undefined"){ if (typeof module !== "undefined") module.exports = root.TPLeadCore; return; }

root.TPLead = function(o){
  var V = o.V, now = null, getJobs = null, jobs = [], on = [], t = 9, gone = 0, dead = false, G = null, making = null, F = null /* { at, D } */, spreading = false, lands = -1 /* the later lands come one by one */, pos = null, shown = false;
  var E = document.createElement("div"); E.className = "wl"; E.setAttribute("aria-hidden", "true"); E.innerHTML = '<i class="wl-to"></i><span class="wl-face"></span><p><b></b><small></small></p>'; o.host.appendChild(E); var arrow = E.firstChild, face = E.children[1], nm = E.querySelector("b"), far_ = E.querySelector("small");
  function l(p){ return typeof p === "string" ? p : (p || ["", ""])[o.lang() === "ko" ? 1 : 0]; }
  function said(k, name){ return [W[k][0].replace("{name}", name), W[k][1].replace("{name}", name)]; }
  function tell(){ on.forEach(function(f){ f(now); }); }
  function me(){ return V.there ? V.there(V.G.me) : V.G.me; }
  function set(k){ var had = now; now = k; gone = 0; F = null; pos = null; if (k) field(); if (had || k) tell(); }
  function take(p, into){ into.at = p.at; into.name = p.name; into.face = p.face || ""; into.icon = p.icon || ""; into.color = p.color || ""; into.around = p.around || 0; into.busy = p.busy || ""; return into; }
  /* a boat: where it is just now, as long as nobody else has it; free: the nearest one nobody has */
  function ride(id){ var r = o.rides ? o.rides().filter(function(q){ return q.id === id; })[0] : null; return r && (r.free || r.mine) ? { at: [r.x, r.z], name: r.name, icon: r.icon, mine: r.mine } : null; }
  function free(){ var m = me(), best = "", d = 1e9; (o.rides ? o.rides() : []).forEach(function(q){ var e = Math.hypot(q.x - m.x, q.z - m.z); if (q.free && e < d){ d = e; best = q.id; } }); return best; }
  function find(){ if (now.kind === "friend"){ var p = o.folk().filter(function(f){ return f.name === now.id; })[0]; return p ? { at: [p.x, p.z], name: p.name, face: p.face, busy: p.busy } : null; } if (now.kind === "ride") return ride(now.id); if (now.kind === "job") return jobs.filter(function(j){ return j.id === now.id; })[0] || null; return now; }
  function follow(k){
    if (!k){ return set(null); } if (now && now.kind === k.kind && now.id === k.id) return; read(); var p = k; now = { kind: k.kind, id: k.id }; if (k.kind !== "place") p = find(); if (!p){ now = null; return; } var n = take(p, { kind: k.kind, id: k.id, near: k.near || (k.kind === "friend" ? 4.5 : k.kind === "job" ? 0 : k.kind === "ride" ? 7 : 8) }); if (o.play) o.play("tap"); now = null; if (o.led && o.led.on){ if (k.kind === "job") o.led.go(k.id); else if (o.led.now) o.led.go(""); } set(n); measure();
  }
  function read(){ try { jobs = getJobs ? (getJobs() || []).filter(function(j){ return j && j.id && j.at && isFinite(j.at[0]) && isFinite(j.at[1]); }) : []; } catch(e){ jobs = []; console.warn("jobs", e); } }
  function measure(){ var m = me(); if (now && m) now.far = Math.hypot(now.at[0] - m.x, now.at[1] - m.z); }
  /* the field for where one is going; made anew when that has moved more than a few steps (a friend who walks) */
  function theirs(){ return !!o.led && o.led.on && !!now && now.kind === "job"; }
  function field(){
    if (dead || !now || spreading || theirs()) return; var ls = V.beyond ? Object.keys(V.beyond.lands || {}).length : -1; if (ls !== lands){ lands = ls; making = null; G = null; } var k = now, at = k.at.slice(), breathe = root.TPGL && TPGL.breather ? TPGL.breather(V.light ? 2 : 3) : null; spreading = true;
    (making || (making = V.beyond || !V.outside ? (function(){ var out = {}; return all(ground(V.map, o.box, out), breathe).then(function(){ G = out.g; }); })() : null) || Promise.resolve()).then(function(){ if (!G || dead || now !== k) return; var out = {}; return all(spread(G, at, out), breathe).then(function(){ if (now === k) F = out.D ? { at: at, D: out.D } : null; }); }).catch(function(e){ console.warn("way", e); making = null; }).then(function(){ spreading = false; if (now && now !== k) field(); });
  }
  function flies(){ var m = me(); return !!m && (m.riding && m.riding.h > 3 || !!V.high && !!V.moves && V.moves.air); }
  /* the last stretch is a straight one, unless water or a wall lies in between: over the river's bend one walked into it, and on along its bed (tests/do-together.mjs, 2 Jan 2027) */
  function dry(m){ return !V.ground || !V.ground.passes || V.ground.passes(m.x, m.z, now.at[0], now.at[1]); }
  function path(metres){ var m = me(); if (!now || !m) return []; if (theirs()) return dots(o.led.path || [], metres || 1e9); if (!F || !G || flies() || now.far < 14 && dry(m)) return [[now.at[0], now.at[1]]]; var L = walk(G, F.D, m.x, m.z, metres || 1e9); if (!L || !L.length) return [[now.at[0], now.at[1]]]; if (metres && L.length * CELL < metres || !metres) L.push([now.at[0], now.at[1]]); return L; }
  /* their way has a point only where it bends: one every four metres instead */
  function dots(P, metres){ var L = [], left = metres; for (var i = 1; i < P.length && left > 0; i++){ var a = P[i - 1], b = P[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / CELL)); for (var k = 1; k <= n && left > 0; k++, left -= CELL) L.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return L.length ? L : now ? [[now.at[0], now.at[1]]] : []; }
  function next(metres){ var L = path(metres || 45); return L[L.length - 1]; }
  function arrive(){ var k = now, name = l(k.name); if (k.kind === "job") return; set(null); o.say(k.busy ? [W.inside[0].replace("{name}", name).replace("{does}", k.busy), W.inside[1].replace("{name}", name).replace("{does}", k.busy)] : said(k.kind === "friend" ? "found" : "there", name), 4200); if (o.play) o.play("clap"); if (o.arrived) o.arrived(k); }
  function check(){
    read(); if (o.led && o.led.on){ var j = o.led.now, mine = now && now.kind === "job" ? now.id : ""; if (j && j !== mine){ var q = jobs.filter(function(e){ return e.id === j; })[0]; if (q) set(take(q, { kind: "job", id: j, near: 0 })); } else if (!j && mine) set(null); } if (!now) return; var p = find(); if (!p){ if (now.kind === "job") return set(null); if (now.kind === "ride"){ var f = free(); if (!f){ set(null); return o.say(W.out, 5200); } var r = ride(f), k = take(r, { kind: "ride", id: f, near: now.near }); set(k); measure(); return o.say([W.next[0].replace("{n}", round(now.far)), W.next[1].replace("{n}", round(now.far))], 4600); } if (p === undefined) return; if (++gone < 14) return; /* a line that broke for a moment comes back */ var name = l(now.name); set(null); return o.say(said("lost", name), 5200); } gone = 0; if (p.mine) return set(null); /* aboard */ take(p, now); measure();
    if (now.near && now.far < now.near) return arrive(); if (!F || Math.hypot(F.at[0] - now.at[0], F.at[1] - now.at[1]) > (now.far > 80 ? 16 : 8)) field();
  }
  /* ── the marker ── the face in its ring, the name and how far. Over the next bend of the way, or over the thing itself once it can be seen; out of the picture it waits at the edge and points */
  var v = null, tc = 9, lift = null;
  function draw(dt){
    var m = me(), hide = !now || !m || V.inHall || theirs() || o.blocked() || now.around && now.far < now.around, H = o.host.clientHeight, W0 = o.host.clientWidth; if (hide !== !shown){ shown = !hide; E.classList.toggle("on", shown); if (hide) pos = null; } if (hide) return;
    var name = l(now.name), d = l(W.m).replace("{n}", round(now.far)), k = now.face + "|" + now.icon + "|" + now.color; if (E._k !== k){ E._k = k; face.innerHTML = now.face ? '<img alt="" src="' + escapeHTML(now.face) + '">' : o.ic ? o.ic(now.icon || "map") : ""; E.style.setProperty("--wl", now.color || ""); E.dataset.kind = now.kind; } if (nm.textContent !== name) nm.textContent = name; if (far_.textContent !== d) far_.textContent = d;
    var near = now.far < 60, q = near ? now.at : next(55), up = near ? (now.kind === "friend" ? 2.1 : 2.8) : 3.4, y = V.map.height(q[0], q[1]); if (now.kind === "friend" && near && o.up && !now.busy) y = Math.max(y, o.up(now.id) || -99);
    var eye = V.ground.eye(), aim = V.ground.aim(), b = Math.atan2(q[0] - eye[0], q[1] - eye[2]) - Math.atan2(aim[0] - eye[0], aim[2] - eye[2]); b = Math.atan2(Math.sin(b), Math.cos(b)); v = v || new V.cam.position.constructor(); V.ground.show(q[0], y + up, q[1], v); v.project(V.cam);
    var half = E._w || (E._w = E.offsetWidth / 2 || 44), top = 150, x = (v.x + 1) / 2 * W0, Y = (1 - v.y) / 2 * H, inn = Math.abs(b) < 1.2 && v.z < 1 && x > half + 8 && x < W0 - half - 8, to = 0; if (inn) Y = Math.max(top, Math.min(H * .56, Y)); else { to = b < 0 ? 1 : -1; x = to > 0 ? W0 - half - 10 : half + 10; Y = Math.max(top + 20, H * .36); }
    var c_ = o.corner && o.corner(); /* never over the round map */ if (c_ && x - half < c_[0] && Y - 74 < c_[1]){ if (H < 480) x = c_[0] + half + (to < 0 ? 18 : 8); else Y = c_[1] + 80; }
    /* a merchant's own bubble in the picture is not written over: the marker stands above it */ if (o.clear && (tc += dt) > .2){ tc = 0; var cl = o.clear(), r = cl && cl.getBoundingClientRect(), b0 = r && o.host.getBoundingClientRect(); lift = r ? [r.left - b0.left, r.top - b0.top, r.right - b0.left, r.bottom - b0.top] : null; } if (lift && x + half > lift[0] && x - half < lift[2] && Y > lift[1] - 4 && Y - 74 < lift[3]) Y = lift[1] - 8 > 150 ? lift[1] - 8 : lift[3] + 84; if (!pos || pos.to !== to && (pos.to || to) && Math.abs(pos.x - x) > W0 * .5 || o.calm){ pos = { x: x, y: Y, to: to }; } else { var s = 1 - Math.exp(-dt * 9); pos.x += (x - pos.x) * s; pos.y += (Y - pos.y) * s; pos.to = to; }
    if (E._to !== to){ E._to = to; E.classList.toggle("left", to < 0); E.classList.toggle("right", to > 0); E._w = 0; } var at = "translate(" + pos.x.toFixed(1) + "px," + pos.y.toFixed(1) + "px) translate(-50%,-100%)"; if (E._at !== at) E.style.transform = E._at = at;
  }
  function step(dt){ if (dead) return; if ((t += dt) > .25){ t = 0; check(); } draw(dt); }
  return { W: W, follow: follow, free: free, stop: function(){ if (now){ if (o.play) o.play("tap"); if (theirs()) o.led.go(""); set(null); } }, get now(){ return now; }, /* where the marker lies in the picture, so that no name is written under it */ get box(){ return shown && pos ? { l: pos.x - (E._w || 44), r: pos.x + (E._w || 44), t: pos.y - 74, b: pos.y } : null; }, jobs: function(f){ getJobs = f; read(); tell(); }, list: function(){ return jobs; }, path: path, next: next, on: function(f){ on.push(f); }, step: step, round: round, el: E, get ready(){ return !!F || theirs(); }, end: function(){ dead = true; now = null; E.remove(); } };
};
})(typeof window !== "undefined" ? window : globalThis);
