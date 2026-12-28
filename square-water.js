/* square-water.js — v2.720.0 · the water in the village, switched on: fishing, the two rental boats, and the one blue button until the world has its own
   ─────────────────────────────────────────────────────────────────
   square.js calls it once somebody stands in the village; until then nothing of it is fetched.
     const S = await TPSquareWater({ V, el, net, line, busy, play, calm, lang })
        net     square-net.js once I have a seat, else null: then one fishes and rows alone, and nobody hears of it      line(words, ms)  the page's one line
     S.on      I am in a boat or fishing: no walk of mine is told meanwhile      S.heard(id, key, text)  on.line of square-net.js      S.out(id)      S.end()
   What it puts together: waterside.js. Where the boats lie: BERTHS */
(function(root){
"use strict";
var ME = (document.currentScript || {}).src || "", VER = (/[?&]v=[\d.]+/.exec(ME) || [""])[0], got = null;
/* what stands in the river and isn't in the walk map: the stones along both banks (tools/blender/places/square.py, "rushes and stones"): [x, z, how wide] */
var STONES = [[-44.4,-58.1,.45],[-44.4,-78.7,.51],[-42,-58.4,.7],[-42,-78.7,.7],[-36.8,-58.6,.63],[-36.8,-78.7,.45],[-33.3,-58.9,.69],[-33.3,-78.3,.7],[-29.2,-58.1,.61],[-29.2,-78.6,.63],[-25.9,-58.2,.76],[-25.9,-77.6,.69],[-21.2,-56.9,.74],[-21.2,-77.3,.61],[-17.6,-56.5,.7],[-17.6,-75.9,.76],[-14,-55.5,.75],[-14,-74.8,.74],[-9.9,-53.6,.68],[-9.9,-74.1,.7],[-6.5,-52.9,.64],[-6.5,-72.4,.75],[-2.9,-51.2,.48],[-2.9,-71.5,.68],[0,-50.6,.74],[0,-69.9,.64],[5.3,-48.5,.45],[5.3,-68.3,.48],[15.1,-45.5,.43],[15.1,-65.4,.71],[18.7,-44.7,.75],[18.7,-64.7,.47],[24.3,-63.9,.43],[26.6,-63.5,.75],[31.5,-44.2,.45],[31.5,-63.5,.48],[34,-44.2,.55],[34,-63.8,.67],[38.4,-44.4,.71],[38.4,-64.5,.45],[43.1,-45.6,.49],[43.1,-64.8,.55],[45.7,-45.9,.6],[45.7,-65.6,.71],[50.1,-46.5,.62],[50.1,-66.8,.49]];
function solid(G, L){ var at = {}; L.forEach(function(s){ for (var i = Math.floor(s[0] - 1.8); i <= s[0] + 1.8; i++) for (var j = Math.floor(s[1] - 1.8); j <= s[1] + 1.8; j++) (at[i + "," + j] = at[i + "," + j] || []).push(s); }); return function(x, z){ var c = at[Math.floor(x) + "," + Math.floor(z)]; if (c) for (var i = 0; i < c.length; i++) if (Math.hypot(c[i][0] - x, c[i][1] - z) < c[i][2] + .3) return "stone"; return G.kind(x, z); }; }
/* [which boat, x, z, which way]: on both sides of the jetty */
var BERTHS = [["sail", 26.6, -48.4, Math.PI], ["six", 20.9, -48.2, Math.PI]];
function css(f){ if (document.querySelector('link[href^="' + f + '"]')) return; var e = document.createElement("link"); e.rel = "stylesheet"; e.href = f + VER; document.head.appendChild(e); }
function js(f){ return new Promise(function(ok, no){ var e = document.createElement("script"); e.src = f + VER; e.onload = ok; e.onerror = function(){ no(new Error(f)); }; document.head.appendChild(e); }); }
/* one after the other: each stands on the one before it */
function fetched(){ return got || (got = (async function(){ ["world-verse.css", "fishing.css", "near.css"].forEach(css); var L = [["TPFish", "fish-core.js"], ["TPRide", "ride-core.js"], ["TPBoat", "boat-core.js"], ["TPReview", "review.js"], ["TPWorld", "world-verse.js"], ["TPQuest", "verse-quest.js"], ["TPFishing", "fishing.js"], ["TPBoats", "boats.js"], ["TPNear", "near.js"], ["TPWaterside", "waterside.js"]]; for (var i = 0; i < L.length; i++) if (!root[L[i][0]]) await js(L[i][1]); })().catch(function(e){ got = null; throw e; })); }
/* under the arches of the stone bridge: a boat goes through, a mast too, but nobody gets out there */
function under(x, z){ return x > 6 && x < 12 && z < -48 && z > -72; }
root.TPSquareWater = async function(o){
  await fetched(); var V = o.V, G = V.map, kind = solid(G, STONES), net = o.net || null, W = null, num = function(id){ return id ? String(id).replace(/^s/, "") : ""; }, now = function(){ return RRG.serverNow() || Date.now(); };
  var near = o.near || root.TPNear({ host: o.el, me: function(){ return V.G.me; }, yaw: function(){ return V.look.yaw; }, lang: o.lang, busy: function(){ return !!(W && W.fishing.on) || o.busy(); }, night: function(){ return root.TPFish.night(now()); }, play: o.play, clock: now, line: o.line });
  W = await root.TPWaterside({ V: V, v: VER, place: "village", G: { w: G.w, kind: kind, free: G.free, height: G.height, under: function(x, z, high){ return under(x, z) && (high || 0) <= 3; } }, me: function(){ return V.G.me; }, host: o.el, clock: now, lang: o.lang, calm: function(){ return o.calm; }, near: near, busy: o.busy,
    say: function(w, ms){ near.say(w || "", { of: "water", ms: ms || 4600 }); }, sound: function(n, x){ o.play(n, x); }, level: G.w.water == null ? -6.3 : G.w.water, berths: BERTHS,
    at: net ? RRG._db.ref("world") : null, seat: function(){ return net ? num(net.id) : ""; }, person: function(s){ return net && num(net.id) === String(s) ? V.G.me : V.G.people.get("s" + s) || null; },
    others: function(){ var L = []; V.G.people.forEach(function(p){ if (p && p !== V.G.me && String(p.id).charAt(0) !== "~") L.push([p.x, p.z]); }); return L; }, line: function(l){ if (net && l) net.line("w", l); }, act: function(l){ if (net && l) net.line("d", l); } });
  if (o.X){ var B = root.TPFishing.bag; o.X.row({ id: "fish", icon: B.icon, word: B.word, at: 5, gone: function(){ return !B.on(); }, side: B.side, page: function(){ return B.page(o.lang() === "ko"); } }); }
  if (root.TPHelper) TPHelper.rides(W.boats.rides); var own = !o.near, wet = false, hush = false, step = function(dt){ if (own) near.step(dt); if (wet !== !!W.boats.id) o.el.classList.toggle("in-boat", wet = !wet); if (root.TPHelper && hush !== !!W.fishing.on) TPHelper.hush(hush = !hush); }; if (V.also) V.also.push(step);
<<<<<<< mine
  return { W: W, near: near, icon: root.TPBoats.ICON.boat, get on(){ return W.on; }, get aboard(){ return !!W.boats.id; }, get steers(){ return !!W.boats.steers; }, get fishing(){ return W.fishing.on; }, heard: function(id, key, text){ return W.heard(num(id), text); }, out: function(id){ W.out(id); }, end: function(){ W.end(); if (o.X) o.X.drop("fish"); if (root.TPHelper){ TPHelper.rides(null); if (hush) TPHelper.hush(false); } o.el.classList.remove("in-boat"); if (own) near.end(); if (V.also){ var i = V.also.indexOf(step); if (i >= 0) V.also.splice(i, 1); } } };
=======
  return { W: W, near: near, icon: root.TPBoats.ICON.boat, kind: kind, hulls: function(){ var L = []; W.B.all.forEach(function(b, i){ if (b.whole && !b.leaving) L.push({ id: "~boat" + i, kind: b.kind, x: b.x, z: b.z, q: b.q, v: b.v || 0, h: 0 }); }); return L; },   /* what vehicles must know: the stones, and the boats they bounce off (square-ride.js) */ get on(){ return W.on; }, get aboard(){ return !!W.boats.id; }, get steers(){ return !!W.boats.steers; }, get fishing(){ return W.fishing.on; }, heard: function(id, key, text){ return W.heard(num(id), text); }, out: function(id){ W.out(id); }, end: function(){ W.end(); if (root.TPHelper){ TPHelper.rides(null); if (hush) TPHelper.hush(false); } o.el.classList.remove("in-boat"); if (own) near.end(); if (V.also){ var i = V.also.indexOf(step); if (i >= 0) V.also.splice(i, 1); } } };
>>>>>>> main
};
})(window);
