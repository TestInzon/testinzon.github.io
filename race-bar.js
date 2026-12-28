/* race-bar.js — the flat race bar shared by Fast & Victorious and Stamp the
   Word (v2.62.1). Load after app-common.js (uses RRG, escapeHTML, avatarById,
   DEFAULT_AVATAR_ID by name). rrgRaceBarPaint(shell, rows) paints one bar;
   rows are { id, name, avatarId, p (0..1), finished, me, lane (0|1) }.
   Fast & Victorious tries its 3D race first and falls back to this. */
/* v2.62.1 (the owner, 23 Dec 2026): "instead of these wheels can they be put in
   thematically accurate 2d vehicles (based on their avatars) that also
   dynamically move based on wiggle physics and gravity". Each character
   rides a small side-view vehicle themed like its 3D race car and the
   kart art (koala's leafy green kart, wombat's log kart, platypus's blue
   kart with a paddle wheel, kangaroo's orange kart). Facing right, 52x36:
   the back layer sits behind the avatar, the cowl in front of its lower
   half (so it looks seated), and the wheels roll on their own (sdRaceAnim). */
const SD_VEHICLE_OF = { dolphin: "surf", wombat: "log", turtle: "canoe", cockatoo: "coast", koala: "leafy",
  platypus: "paddle", kookaburra: "wing", magpie: "swoop", kangaroo: "roo", wallaby: "hopper" };
const SD_VEHICLES = {
  // back: behind the avatar; cowl: in front of it; w: [back x, front x, radius, tyre, hub]; extra wheels
  surf:   { back: '<path d="M1 12 L15 7 L16 9 L2 14Z" fill="#FFFFFF" stroke="#1874B4" stroke-width="1"/><path d="M9 10 L10 19" stroke="#3A4250" stroke-width="2"/>',
            cowl: '<path d="M4 18 H40 Q51 19 51 25 Q50 30 44 30 H6 Q2 30 2 25Z" fill="#2FA8EC"/><path d="M6 24 Q14 20 22 24 T38 24 T50 24" fill="none" stroke="#FFFFFF" stroke-width="1.6"/><path d="M4 28 H46" stroke="#1874B4" stroke-width="2"/><circle cx="49" cy="22" r="1.4" fill="#FFF6C8"/>',
            w: [11, 41, 6.5, "#1F242B", "#F4F7FB"] },
  log:    { back: '<path d="M3 15 Q1 12 4 11 L9 12 L8 18Z" fill="#69C04A"/>',
            cowl: '<rect x="2" y="18" width="46" height="12" rx="6" fill="#8A5530"/><path d="M6 21 H40 M8 24.5 H44 M6 27.5 H38" stroke="#B07A4C" stroke-width="1.1"/><ellipse cx="47" cy="24" rx="4" ry="6" fill="#D9AE7C"/><ellipse cx="47" cy="24" rx="2.3" ry="3.6" fill="none" stroke="#A5733F" stroke-width="1"/><circle cx="47" cy="24" r="0.9" fill="#A5733F"/>',
            w: [11, 40, 7, "#2A2420", "#C9A46E"] },
  canoe:  { back: '<path d="M2 26 Q4 31 14 31 H40 Q48 31 51 26Z" fill="#C48A4C"/><path d="M12 25 V31 M38 25 V31" stroke="#8A5A3A" stroke-width="1.4"/>',
            cowl: '<path d="M2 19 Q26 17 51 19 Q49 27 40 28 H12 Q4 27 2 19Z" fill="#27B3A6"/><path d="M4 22 Q26 24 49 22" stroke="#FF6F91" stroke-width="1.6" fill="none"/><g transform="translate(47 17)"><circle r="3" fill="#FF7AA2"/><circle r="1.1" fill="#D81B60"/></g>',
            w: [12, 40, 6, "#1F242B", "#FFF3D6"] },
  coast:  { back: '<path d="M3 17 Q2 7 9 4 Q6 11 9 17Z" fill="#FEE23D"/><path d="M8 17 Q8 9 14 7 Q11 12 13 17Z" fill="#FEE23D"/>',
            cowl: '<path d="M3 19 H38 Q50 19 51 25 Q50 29 46 29 H5 Q2 29 2 25Z" fill="#2D92CE"/><path d="M5 27 H47" stroke="#FEE23D" stroke-width="1.8"/><path d="M30 20 Q34 23 38 20" stroke="#FFFFFF" stroke-width="1.2" fill="none"/><circle cx="49" cy="22" r="1.4" fill="#FFF6C8"/>',
            w: [11, 41, 6.5, "#1F242B", "#F8EDE2"] },
  leafy:  { back: '<path d="M2 16 Q3 6 12 6 Q10 12 6 17Z" fill="#3F9A3A"/><path d="M5 16 Q9 9 15 10 Q11 14 9 17Z" fill="#7CC35A"/>',
            cowl: '<path d="M3 19 H40 Q50 20 50 25 Q49 30 44 30 H6 Q2 30 2 25Z" fill="#4CAF50"/><path d="M28 19 Q36 13 46 18 Q38 22 28 19Z" fill="#7CC35A"/><path d="M28 19 Q37 17 46 18" stroke="#2E7D32" stroke-width="0.8" fill="none"/><path d="M6 25 Q12 21 18 25 Q12 28 6 25Z" fill="#2E7D32"/>',
            w: [11, 41, 6.5, "#1F242B", "#E8E8E8"] },
  paddle: { back: '<path d="M8 18 L10 11 H14 L13 18Z" fill="#C0392B"/>',
            cowl: '<path d="M8 19 H40 Q51 19 51 25 Q50 30 44 30 H10 Q7 30 7 25Z" fill="#FFFFFF"/><path d="M12 20 Q30 26 50 22 Q49 29 44 29 H12Z" fill="#3B7FA6"/><path d="M44 27 Q48 30 52 27" stroke="#F2C230" stroke-width="2" fill="none"/>',
            w: [16, 42, 6, "#1F242B", "#F2C230"], paddle: true },
  wing:   { back: '<path d="M2 15 Q12 11 22 15 Q12 19 2 15Z" fill="#4A90E2"/><path d="M8 15 Q15 12 22 15 Q15 18 8 15Z" fill="#A0522D"/>',
            cowl: '<path d="M3 19 H36 Q44 19 46 22 L52 24 L46 27 Q44 29 38 29 H5 Q2 29 2 25Z" fill="#A0522D"/><path d="M46 22 L52 24 L46 27Z" fill="#333333"/><path d="M5 23 Q18 20 30 23 Q18 27 5 23Z" fill="#4A90E2"/><path d="M12 23 Q22 21 30 23 Q22 26 12 23Z" fill="#7a3f20"/>',
            w: [11, 38, 6.5, "#1F242B", "#F8EDE2"] },
  swoop:  { back: '<path d="M1 14 Q8 10 14 13 L12 18Z" fill="#1F2226"/><path d="M3 14 Q8 12 12 14" stroke="#F7F7F0" stroke-width="1.2" fill="none"/>',
            cowl: '<path d="M3 20 H38 Q44 20 46 22 L50 24 L46 27 Q44 29 38 29 H5 Q2 29 2 25Z" fill="#1F2226"/><path d="M45 22 L51 24.5 L45 27Z" fill="#E9B83B"/><path d="M50 23.6 L52 24.5 L50 25.4Z" fill="#1F2226"/><path d="M6 25 H40" stroke="#F7F7F0" stroke-width="2.4"/>',
            w: [11, 39, 6.5, "#101318", "#F7F7F0"] },
  roo:    { back: '<path d="M3 11 H14 V13 H3Z" fill="#F3E3C4"/><path d="M6 13 V19 M11 13 V19" stroke="#3A4250" stroke-width="1.6"/>',
            cowl: '<path d="M3 19 H38 L50 21 Q51 27 46 29 H5 Q2 29 2 25Z" fill="#E8772E"/><path d="M26 20 L49 22 L46 25 H28Z" fill="#F3E3C4"/><path d="M4 27 H46" stroke="#B5501A" stroke-width="1.6"/><rect x="47" y="21" width="3" height="3" fill="#FFE066"/>',
            w: [11, 41, 7, "#1F242B", "#E8772E"] },
  hopper: { back: '<path d="M8 20 l2 -2 l2 2 l2 -2 l2 2 M36 20 l2 -2 l2 2 l2 -2 l2 2" stroke="#C9CED6" stroke-width="1.2" fill="none"/><g fill="#F6D32D"><circle cx="5" cy="12" r="2"/><circle cx="8" cy="10" r="2"/><circle cx="4" cy="15" r="1.8"/></g><path d="M6 17 L9 12" stroke="#8A5A1E" stroke-width="1.4"/>',
            cowl: '<rect x="3" y="17" width="46" height="11" rx="5.5" fill="#E2A33B"/><path d="M6 25 H46" stroke="#8A5A1E" stroke-width="1.6"/><circle cx="48" cy="21" r="1.4" fill="#FFF6C8"/>',
            w: [11, 40, 6, "#1F242B", "#F8EDE2"] },
  // v2.279.0: what can be bought in My house instead of the car. A and B: the character's own two colours
  skateboard: { back: '', cowl: '<path d="M1 21 Q4 26.500 10 26.500 H42 Q48 26.500 51 21" fill="none" stroke="#2B2F36" stroke-width="4.6" stroke-linecap="round"/><path d="M1 22 Q4 27.500 10 27.500 H42 Q48 27.500 51 22" fill="none" stroke="A" stroke-width="2.6" stroke-linecap="round"/><path d="M12 29 h4 M36 29 h4" stroke="#C9CED6" stroke-width="2"/>',
            w: [14, 38, 3.4, "#F4F7FB", "A"] },
  hoverboard: { back: '<ellipse cx="13" cy="33" rx="10" ry="2.6" fill="#8FE6FF" opacity=".75"/><ellipse cx="39" cy="33" rx="10" ry="2.6" fill="#8FE6FF" opacity=".75"/>', cowl: '<path d="M2 21 Q6 28 14 28 H38 Q46 28 50 21 Q44 23.500 38 23.500 H14 Q8 23.500 2 21Z" fill="A" stroke="B" stroke-width="1.2"/><path d="M9 28 h8 l-1.500 2.500 h-5Z M35 28 h8 l-1.500 2.500 h-5Z" fill="#C9CED6"/>',
            w: null },
  motorbike: { back: '<path d="M2 20 Q8 14 14 18 L10 24Z" fill="A"/>', cowl: '<path d="M10 28 L18 21 H36 L43 28" fill="none" stroke="#8B94A1" stroke-width="3"/><path d="M20 27 h13 v-5 h-13Z" fill="#5B636F"/><path d="M25 21 Q28 15 37 17 L39 21 Q33 24 25 21Z" fill="A"/><path d="M8 21 Q15 18 25 21 L24 24 H12Z" fill="#2B2F36"/><path d="M37 14 L42 28" stroke="#C9CED6" stroke-width="2.2"/><path d="M34 13 h5" stroke="#2B2F36" stroke-width="2.4" stroke-linecap="round"/><circle cx="41" cy="18" r="2.4" fill="#FFF6C8" stroke="B" stroke-width="1"/>',
            w: [9, 43, 7, "#1F242B", "#F4F7FB"] },
  glider: { back: '<path d="M14 11 L18 27 M40 11 L36 27" stroke="#8B94A1" stroke-width="1.4"/><path d="M-9 16 L24 -4 L62 13 L45 13 L36 17 L26 11 L14 17Z" fill="A"/><path d="M24 -4 L62 13 L45 13 L36 17Z" fill="B"/><path d="M-9 16 L-1 11 L6 15.500Z M62 13 L53 9 L48 13Z" fill="#FFFFFF"/>', cowl: '<path d="M17 27 H37" stroke="#2B2F36" stroke-width="2.6" stroke-linecap="round"/><path d="M-3 20 H8 M-8 26 H6 M-2 32 H12" stroke="#FFFFFF" stroke-width="1.600" stroke-linecap="round" opacity=".9"/>',
            w: null },
  kart:   { back: '<path d="M3 12 H13 V14 H3Z" fill="#3A4250"/>',
            cowl: '<path d="M3 19 H40 Q50 20 50 25 Q49 30 44 30 H6 Q2 30 2 25Z" fill="#E8414F"/>',
            w: [11, 41, 6.5, "#1F242B", "#F4F7FB"] }
};
function sdWheel(cls, x, r, tyre, hub){
  // a wheel span centred on (x, 36 - r): tyre ring, hub, two spokes (rotation shows)
  const d = r * 2;
  return '<i class="rb-w ' + cls + '" style="left:' + (x - r) + 'px;width:' + d + 'px;height:' + d + 'px;' +
    '--tyre:' + tyre + ';--hub:' + hub + ';--k:' + (57.3 / r).toFixed(2) + '"></i>';
}
const SD_TINT = { dolphin: ["#2FA8EC", "#1874B4"], wombat: ["#3F7D3A", "#8A5530"], turtle: ["#27B3A6", "#16756D"], cockatoo: ["#2D92CE", "#1B5F8C"], koala: ["#4CAF50", "#2E7D32"],
  platypus: ["#3B7FA6", "#6B4A2F"], kookaburra: ["#A0522D", "#5E2F17"], magpie: ["#C22F2A", "#1F2226"], kangaroo: ["#E8772E", "#B5501A"], wallaby: ["#E2A33B", "#8A5A1E"] };
/* which colours of a character's own car a paint changes: 0 the body, 1 the darker parts, 2 the thin lines (My house, shells.js) */
const SD_COAT = { surf: { "#2FA8EC": 0, "#1874B4": 1 },
  log: { "#8A5530": 0, "#B07A4C": 1 },
  canoe: { "#27B3A6": 0, "#C48A4C": 1, "#FF6F91": 2 },
  coast: { "#2D92CE": 0, "#FEE23D": 2 },
  leafy: { "#4CAF50": 0, "#2E7D32": 1, "#3F9A3A": 1, "#7CC35A": 2 },
  paddle: { "#3B7FA6": 0, "#C0392B": 1, "#F2C230": 2 },
  wing: { "#A0522D": 0, "#7a3f20": 1, "#4A90E2": 2 },
  swoop: { "#1F2226": 0, "#F7F7F0": 2 },
  roo: { "#E8772E": 0, "#B5501A": 1, "#F3E3C4": 2 },
  hopper: { "#E2A33B": 0, "#8A5A1E": 1 },
  kart: { "#E8414F": 0, "#3A4250": 1 } };
/* what this racer rides: their own car, or what they bought (app-common.js, avatarRide) */
function sdVehicleKey(r){
  const k = typeof avatarRide === "function" ? avatarRide(r) : "", p = typeof avatarPaint === "function" ? avatarPaint(r) : "";
  return (k && SD_VEHICLES[k] ? k + "|" + (SD_TINT[r.avatarId] ? r.avatarId : "dolphin") : (SD_VEHICLE_OF[r.avatarId] || "kart") + (p ? "|" : "")) + (p ? "|" + p.join() : "");
}
function sdVehicleHTML(key){
  const k = String(key).split("|"), paint = k[2] ? k[2].split(",") : null, t = paint || SD_TINT[k[1]] || [], v = SD_VEHICLES[k[0]] || SD_VEHICLES.kart, coat = SD_COAT[k[0]] || {},
    dye = function(s){ return paint ? s.replace(/"(#\w{6})"/g, function(m, c){ return coat[c] === undefined ? m : '"' + paint[coat[c]] + '"'; }) : s; }, tint = function(s){ return s.replace(/"A"/g, '"' + t[0] + '"').replace(/"B"/g, '"' + t[1] + '"'); };
  const w = v.w ? v.w.map(function(x){ return x === "A" ? t[0] : x; }) : null;
  const svg = function(inner, cls){ return '<svg class="' + cls + '" viewBox="0 0 52 36" width="52" height="36" aria-hidden="true">' + inner + '</svg>'; };
  if (k[1]) return (w ? sdWheel("far back", w[0] + 2, w[2] * 0.82, w[3], w[4]) + sdWheel("far front", w[1] - 2, w[2] * 0.82, w[3], w[4]) : "") + '<span class="rb-body">' + svg(tint(v.back), "rb-vback") +
    '<img class="rb-av" alt=""><span class="rb-crown tp-ic tp-ic-crown tp-c-gold" aria-hidden="true" hidden></span>' + svg(tint(v.cowl), "rb-vcowl") + "</span>" + (w ? sdWheel("near back", w[0], w[2], w[3], w[4]) + sdWheel("near front", w[1], w[2], w[3], w[4]) : "");
  return sdWheel("far back", w[0] + 3, w[2] * 0.82, w[3], w[4]) + sdWheel("far front", w[1] - 3, w[2] * 0.82, w[3], w[4]) +
    '<span class="rb-body">' + svg(dye(v.back), "rb-vback") +
    '<img class="rb-av" alt=""><span class="rb-crown tp-ic tp-ic-crown tp-c-gold" aria-hidden="true" hidden></span>' + svg(dye(v.cowl), "rb-vcowl") + '</span>' +
    (v.paddle ? sdWheel("near paddle", 6, 6.5, paint ? paint[1] : "#C0392B", "#8A5A3A") : "") +
    sdWheel("near back", w[0], w[2], w[3], w[4]) + sdWheel("near front", w[1], w[2], w[3], w[4]);
}
/* v2.62.1 (the owner, 23 Dec 2026): "remove the racecar graphic, and just put
   4 animated wheels on the avatar (two behind, two in front). Dynamically
   wiggly animations and gravitationally bound still depending on how well
   they are progressing/regressing." One small spring simulation per racer:
   - the racer glides to its new progress on a spring (no CSS slide);
   - the wheels stay on the road and turn exactly with the distance
     travelled, forward on a gain and backward on a slip (the owner, 23 Dec);
   - the body does the cartoon inertia on soft suspension: speeding up,
     the nose lifts and it stretches; braking or slipping back, the nose
     dips and it squashes; then it rocks and bounces to rest.
   prefers-reduced-motion: no wobble, lean or hops; racers jump straight to
   their progress. One rAF loop for every visible race bar, stopped when none
   is showing. */
/* Where a racer is, for both roads: race-motion.js. */
/* v2.151.0 (the owner, 25 Dec 2026: "when I'm typing the words, I don't see the
   character models moving forward … it didn't move at all"; and of a bot 200
   words ahead, "his car's not moving"). Two causes, both roads:
   · A narrow screen shows a part of the road, and that part travelled along
     with the cars: they stood still on the screen while the road slid by. Now
     the picture stands still and the cars move through it; it moves on when
     the player's own car nears the edge.
   · One road of a fixed length stood for the whole passage, so in whole
     chapters a word was less than a dot. A long passage has a longer road now
     (rrgRoadLen), and whoever is out of the picture has a tag at its edge. */
function rrgRaceFrame(f, me, lo, hi, o){
  // its width never changes: a picture that zooms out draws a car backwards while its player types
  const need = hi - lo + o.tail + o.nose, span = o.span;
  let a = f ? f.a : lo - o.tail;
  if (me + o.nose > a + span || me - o.tail < a || (need <= span * 0.7 && (hi + o.nose > a + span || lo - o.tail < a))){
    a = lo - o.tail;
    if (me + o.nose > a + span * 0.7) a = me - o.tail;   // room for a few dozen words before it moves again
  }
  return { a: Math.max(o.min, Math.min(a, o.top - span)), span: span };
}
/* How long the flat road is, in pixels, beside the width there is to show it. */
function rrgRoadLen(view, total, slim){
  const least = slim ? view / 0.3 : view, all = (total || 0) * 8;
  return slim ? Math.max(least, all) : (total || 0) * 5 <= view ? view : Math.max(all, view * 1.3);
}
/* Whoever is out of the picture: their face at the edge, and by how many words.
   a, b: the part of the road that shows, 0 to 1. */
function rrgEdges(box, rows, total, a, b, see){   // see(id): it can be seen all the same (3D sees further than a to b)
  let el = box._edges;
  if (!el){ el = box._edges = document.createElement("div"); el.className = "rb-edges"; el.setAttribute("aria-hidden", "true"); el.innerHTML = '<div data-side="l"></div><div data-side="r"></div>'; box.appendChild(el); }
  const me = (rows || []).filter(function(r){ return r.me; })[0], w = function(r){ return Math.round((r.finished ? 1 : r.p) * total); };
  [["l", function(r){ return r.p < a; }, -1], ["r", function(r){ return r.p > b; }, 1]].forEach(function(side, n){
    const out = (rows || []).filter(function(r){ return !r.me && side[1](r) && !(see && see(r.id)); }).sort(function(x, y){ return (x.p - y.p) * side[2]; });
    const html = out.slice(0, 3).map(function(r){
      const av = avatarById(r.avatarId) || avatarById(DEFAULT_AVATAR_ID), d = me && !r.team ? Math.abs(w(r) - w(me)) : 0;
      return '<span class="rb-edge' + (r.team ? " tm-" + r.team : "") + (r.ghost ? " is-ghost" : "") + '" data-id="' + r.id + '">' + (av ? '<img alt="" src="' + avatarSrc(r) + '">' : "") + (d ? "<b>" + (side[2] > 0 ? "+" : "−") + d + "</b>" : "") + "</span>"; }).join("") +
      (out.length > 3 ? '<span class="rb-edge rb-more"><b>' + (out.length - 3) + "</b></span>" : "");
    const col = el.children[n];
    if (col._html !== html){ col._html = html; col.innerHTML = html; }
  });
}
const sdRaceAnim = (function(){
  const reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const shells = new Set();
  let running = false, last = 0;
  function st(m){
    if (!m._ph) m._ph = { x: null, v: 0, tgt: 0, rot: 0, lean: 0, leanV: 0, by: 0, byV: 0, sq: 0, sqV: 0, t: Math.random() * 10 };
    return m._ph;
  }
  function set(m, p){
    const s = st(m);
    s.tgt = Math.max(0, Math.min(1, p));
    if (s.x === null || reduce){ s.x = reduce ? s.tgt : RaceMotion.at(m._id, performance.now()).x; m.style.setProperty("--p", String(Math.round(s.x * 1000) / 1000)); }
    if (!reduce) m.classList.add("rb-phys");
  }
  function watch(shell){
    if (reduce) return;
    shells.add(shell);
    if (!running){ running = true; last = 0; requestAnimationFrame(tick); }
  }
  function step(m, dt, road, now){
    const s = st(m), at = RaceMotion.at(m._id, now), was = s.x;
    s.x = at.x; s.v = at.v;
    const apx = at.a * road;
    // Wheels never leave the road: they only turn, exactly with the distance
    // travelled (forward on a gain, backward on a slip). --d is px travelled;
    // each wheel turns d / r radians (its own --k = 57.3 / r).
    s.rot += Math.abs(s.x - was) < 0.5 ? (s.x - was) * road : 0;   // a jump back to the line isn't driven
    // The body does the cartoon inertia on soft suspension:
    // speeding up, the nose lifts and the body stretches; braking or
    // slipping back, the nose dips and the body squashes; then it rocks
    // and bounces to rest.
    const pitchT = Math.max(-12, Math.min(12, -apx * 0.011));   // deg; negative = nose up
    const pa = 140 * (pitchT - s.lean) - 7 * s.leanV; s.leanV += pa * dt; s.lean += s.leanV * dt;
    const sqT = Math.max(-0.14, Math.min(0.14, -apx * 0.00012));  // + squash, - stretch
    const qa = 220 * (sqT - s.sq) - 9 * s.sqV; s.sqV += qa * dt; s.sq += s.sqV * dt;
    const byT = Math.min(1.5, Math.abs(apx) * 0.0016);           // suspension sinks under load
    const ba = 260 * (byT - s.by) - 10 * s.byV; s.byV += ba * dt; s.by += s.byV * dt;
    if (s.by < -1.2){ s.by = -1.2; s.byV = 0; }                  // the body stays on its wheels
    s.rush = at.rush || 0; s.t += dt;
    draw(m, s);
  }
  // v2.93.1: straight onto the pieces that move, and only when they moved.
  // Six custom properties on every racer, sixty times a second, restyled each
  // vehicle's whole tree every frame: with ten racing, a page took 15 MB more
  // memory a second and the browser closed it in the fourth round.
  function put(el, v){ if (el && el._tf !== v){ el._tf = v; el.style.transform = v; } }
  function draw(m, s){
    const rig = m.querySelector(".rb-rig");
    if (!m._pc || m._pcOf !== m.dataset.veh){
      m._pcOf = m.dataset.veh;
      m._pc = { body: rig && rig.querySelector(".rb-body"), wheels: rig ? Array.prototype.slice.call(rig.querySelectorAll(".rb-w")) : [] };
      m._pc.ks = m._pc.wheels.map(function(w){ return parseFloat(w.style.getPropertyValue("--k")) || 9; });
    }
    const cam = m._cam;
    const at = cam ? (s.x - cam.a) / (cam.b - cam.a) : s.x, off = !!cam && (at < -0.03 || at > 1.04);
    if (m._off !== off){ m._off = off; m.style.visibility = off ? "hidden" : ""; }
    put(m, "translateX(" + ((off ? 0 : at) * 100).toFixed(2) + "%)");
    // v2.270.0: who has a lot to catch up streaks past, with a small wobble
    const rush = s.rush || 0, shake = rush > 0.05 ? Math.sin(s.t * 38) * rush : 0;
    if (rush > 0.05 || m._lines){
      if (!m._lines && rig){ m._lines = document.createElement("i"); m._lines.className = "rb-lines"; rig.insertBefore(m._lines, rig.firstChild); }
      const o = rush < 0.05 ? "0" : rush.toFixed(2);
      if (m._lines && m._lines._o !== o){ m._lines._o = o; m._lines.style.opacity = o; put(m._lines, "scaleX(" + (0.3 + rush * 0.7).toFixed(2) + ")"); }
    }
    put(m._pc.body, "translate(0," + (s.by - Math.abs(shake) * 0.8).toFixed(1) + "px) rotate(" + (s.lean - rush * 5 + shake * 2.5).toFixed(1) + "deg) scale(" +
      (1 + s.sq * 0.45).toFixed(2) + "," + (1 - s.sq * 0.6).toFixed(2) + ")");
    m._pc.wheels.forEach(function(w, i){ put(w, "rotate(" + (s.rot * m._pc.ks[i]).toFixed(0) + "deg)"); });
  }
  // v2.131.0: the slim road shows a part of the road, as the 3D race does on a
  // phone; the whole of it there put ten cars on one spot.
  function camera(shell, track, slim, dt, now){
    const ms = shell._markers || {}, ids = Object.keys(ms);
    const view = Math.max(1, rbWidth(track) - 62), total = shell._total || 0, plain = rrgRoadLen(view, total, slim);
    // v2.320.0: whoever looks along the race (race-watch.js) sees it from closer by, and the picture opens again on the way back
    const watch = window.RaceWatch ? RaceWatch.view(shell) : null, back = !!(!watch && shell._cam && shell._near && plain <= view + 1 && shell._cam.b - shell._cam.a < 0.985);   // yes or no, never "undefined": classList.toggle(name, undefined) turns it over with every frame
    shell._near = !!watch || back;
    const len = watch ? Math.max(plain, view * 2.2) : plain, far = len > view + 1 || back;
    if (shell.classList.contains("rb-far") !== far) shell.classList.toggle("rb-far", far);
    if (!far){ if (shell._cam){ shell._cam = shell._frame = null; ids.forEach(function(id){ ms[id]._cam = null; }); const f = track.querySelector(".rb-finish"); if (f) f.style.transform = ""; rrgEdges(track, [], 1, 0, 1); ids.forEach(function(id){ ms[id].style.visibility = ""; ms[id]._off = false; }); } return; }
    let lo = 1, hi = 0;
    ids.forEach(function(id){ const x = RaceMotion.at(id, now).x; lo = Math.min(lo, x); hi = Math.max(hi, x); });
    if (!ids.length) lo = 0;
    const mine = ids.filter(function(id){ return ms[id].classList.contains("is-me"); })[0];
    const was = shell._frame, f = shell._frame = watch ? { a: Math.max(0, Math.min(len - view, watch.x * len - view / 2)), span: view } : back ? { a: 0, span: view } : rrgRaceFrame(was && was.span === view ? was : null, (mine ? RaceMotion.at(mine, now).x : hi) * len, lo * len, hi * len,
      { span: view, tail: 12, nose: 10, min: 0, top: len });
    const a = f.a / len, b = (f.a + f.span) / len, moved = !was || was.a !== f.a || was.span !== f.span;
    const c = shell._cam || (shell._cam = watch ? { a: 0, b: 1 } : { a: a, b: b }), k = Math.min(1, dt * (watch ? watch.fast ? 16 : 5 : 2.5));
    c.a += (a - c.a) * k; c.b += (b - c.b) * k;
    if (moved) c.now = false;
    if (!c.now && Math.abs(c.a - a) + Math.abs(c.b - b) < 0.02 * (b - a)){ c.now = true; if (!slim && shell._rows) sdRaceLabels(track, shell._rows, ms); }
    if (now - (shell._edgeAt || 0) > 200){ shell._edgeAt = now; rrgEdges(track, shell._rows, total, c.a - 0.03 * (c.b - c.a), c.b + 0.04 * (c.b - c.a)); }
    ids.forEach(function(id){ ms[id]._cam = c; });
    const px = (rbWidth(track) - 62) / (c.b - c.a);
    if (!shell._dash){ shell._dash = document.createElement("i"); shell._dash.className = "rb-dash"; track.insertBefore(shell._dash, track.firstChild); }
    put(shell._dash, "translateX(" + (-((c.a * px) % 30)).toFixed(1) + "px)");
    put(track.querySelector(".rb-finish"), "translateX(" + ((1 - c.a) * px + 48).toFixed(1) + "px)");
  }
  function tick(now){
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    let any = false;
    shells.forEach(function(shell){
      if (shell.hidden || !shell.isConnected){ shells.delete(shell); return; }
      if (!rbSeen(shell)){ shells.delete(shell); return; }
      const track = shell.querySelector(".rb-track"); if (!track) return;
      const slim = shell.classList.contains("rb-slim");
      const road = Math.max(1, rbWidth(track) - 62) / (shell._cam ? shell._cam.b - shell._cam.a : 1);
      camera(shell, track, slim, dt, now);
      Object.keys(shell._markers || {}).forEach(function(id){ step(shell._markers[id], dt, road, now); });
      if (!slim && shell._rows && now - (shell._namesAt || 0) > 140){ const at = Object.keys(shell._markers || {}).map(function(id){ const s = shell._markers[id]._ph; return s && s.x ? Math.round(s.x * road) : 0; }).join() + (shell._cam ? "|" + Math.round(shell._cam.a * road) : ""); if (at !== shell._names){ shell._names = at; shell._namesAt = now; sdRaceLabels(track, shell._rows, shell._markers); } }
      any = true;
    });
    if (any) requestAnimationFrame(tick); else running = false;
  }
  return { set: set, watch: watch };
})();
/* v2.59.2 (the owner, 23 Dec 2026: "fix overlapping names"): name labels are
   placed by their real width in pixels, not by a progress gap. The old
   rule (racers within 11% fan out) missed labels that are ~100px wide on
   a ~330px phone road, so two names at 62% and 83% ran together.
   Per lane, leader first, each label takes the first free spot: its own
   row first (sliding a label-width along the road, toward the emptier
   end, then the other way), then one row further out from the road (the
   track's margin is wide enough for two rows), and only then one row in
   over the road. A spot is free when the label clears every label
   already placed in that row by 4px and stays on the road. Never fully
   free (a ten-seat pile-up): the least-overlapping spot. Same in every
   language; tests/check-v2592.js holds it. */
function rrgSeenAt(m, p){ const c = m && m._cam; return c ? (p - c.a) / (c.b - c.a) : p; }   // 0 to 1 across the picture
/* v2.207.0: measuring makes the browser lay the page out again, and with ten
   racing this file did it some twenty times for every word anybody wrote. The
   road's width is measured when it changes, a name's once (a digit counts as
   any other digit). */
const RB_WIDE = new Map();
if (typeof window !== "undefined" && window.addEventListener) window.addEventListener("resize", function(){ RB_WIDE.clear(); });
if (typeof document !== "undefined" && document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function(){ RB_WIDE.clear(); });
function rbWidth(track){
  if (track._w) return track._w;
  if (typeof ResizeObserver === "undefined") return track.clientWidth;
  if (!track._ro){ track._ro = new ResizeObserver(function(){ track._w = track.clientWidth; }); track._ro.observe(track); }
  return (track._w = track.clientWidth);
}
/* A road nobody sees isn't drawn; the moment it comes on the page it is, with
   the newest numbers (the observer speaks before that picture is shown). */
function rbSeen(shell){
  if (typeof ResizeObserver === "undefined") return !!shell.offsetParent;
  if (!shell._ro){
    shell._ro = new ResizeObserver(function(){
      const on = !!shell.offsetParent, came = on && !shell._seen;
      shell._seen = on;
      if (came && shell._args) rrgRacePaint.apply(null, shell._args);
    });
    shell._ro.observe(shell);
    shell._seen = !!shell.offsetParent;
  }
  return shell._seen;
}
function rbNameWidth(nm, slim){
  if (!nm.textContent) return nm.offsetWidth || 80;
  const key = (slim ? "s" : "") + nm.textContent.replace(/\d/g, "0") + (nm.parentNode && nm.parentNode.parentNode && nm.parentNode.parentNode.classList.contains("is-me") ? "*" : "");
  let w = RB_WIDE.get(key);
  if (!w){ w = nm.offsetWidth || 0; if (w) RB_WIDE.set(key, w); }
  return w || 80;
}
/* v2.684.0 (28 Dec 2026, seen on Test: two names on one another while their cars drew level): a name is placed where its car is seen now, not where it
   is on its way to. The car glides there for a second or two, and until then the names stood ready for a picture that hadn't come yet.
   While anything moves they are placed anew seven times a second (tick). */
function rrgCarAt(m, r){ const s = m && m._ph; return s && typeof s.x === "number" ? s.x : r.p; }
function sdRaceLabels(track, rows, markers){
  const W = rbWidth(track), slim = !!(track.parentNode && track.parentNode.classList && track.parentNode.classList.contains("rb-slim"));
  if (!W) return;
  const GAP = 4, ROW = 13, road = W - 62;
  [0, 1].forEach(function(lane){
    const inLane = rows.filter(function(r){ return (r.lane ? 1 : 0) === lane; })
      .slice().sort(function(a, b){ return (b.me ? 1 : 0) - (a.me ? 1 : 0) || b.p - a.p; });   // v2.92.0: my own name first
    const placed = [], x_ = {}; inLane.forEach(function(r){ x_[r.id] = rrgCarAt(markers[r.id], r); });
    inLane.forEach(function(r){
      const m = markers[r.id]; if (!m) return;
      const nm = m.querySelector(".rb-name"); if (!nm) return;
      const w = rbNameWidth(nm, slim);
      const at = rrgSeenAt(m, x_[r.id]);
      if (at < -0.03 || at > 1.04) return;   // out of the picture: a tag at the edge says so
      const mx = 2 + Math.max(0, Math.min(1, at)) * road;
      const flip = at > 0.8;
      if (nm._flip !== flip){ nm._flip = flip; nm.style.left = flip ? "auto" : "0"; nm.style.right = flip ? "0" : "auto"; }
      const x0 = flip ? mx + 48 - w : mx;
      // v2.197.0: a name steps just clear of the one in its way, or takes the row beside it, whichever keeps it
      // nearer its car. It used to step by its own width, so a short name next to a long one vanished as they passed.
      let best = null;
      const far = Math.max(w * 1.6, 72), was = +nm.dataset.row;
      for (let row = 0; row < 3; row++){
        const steps = [Math.min(0, W - w - x0)];
        placed.forEach(function(q){ if (q.row === row) steps.push(q.right + GAP - x0, q.left - GAP - w - x0); });
        steps.forEach(function(dx){
          const left = x0 + dx, right = left + w;
          if (left < 0 || right > W || Math.abs(dx) > far) return;
          let over = 0;
          placed.forEach(function(q){ if (q.row === row) over += Math.max(0, Math.min(right, q.right) - Math.max(left, q.left) + GAP); });
          over = over < 0.5 ? 0 : over;
          const cost = over * 1000 + Math.abs(dx) + [0, 26, 400][row] - (row === was ? 10 : 0);
          if (!best || cost < best.cost) best = { row: row, dx: dx, left: left, right: right, over: over, cost: cost };
        });
      }
      if (!best) best = { row: 0, dx: 0, left: x0, right: x0 + w, over: 1 };
      placed.push(best);
      // row 1 steps away from the road (lane A up, lane B down) into the
      // track's wider margin; row 2, the last resort, steps in over the road.
      const out = lane === 0 ? -1 : 1, step = best.row === 1 ? out : best.row === 2 ? -out : 0;
      const to = Math.round(best.dx) + "," + step * ROW;
      if (nm._to !== to){ nm._to = to; nm.style.setProperty("--ldy", step * ROW + "px"); nm.style.setProperty("--ldx", Math.round(best.dx) + "px"); nm.dataset.row = best.row; }
      // v2.92.0: ten near the line on a phone: a name that would only fit
      // over the vehicles (or on top of another name) steps out until there
      // is room. The faces still show who is who.
      const cars = best.row === 2 && inLane.some(function(o){
        const ox = 2 + Math.max(0, Math.min(1, rrgSeenAt(markers[o.id], x_[o.id]))) * road;
        return best.left < ox + 50 && best.right > ox + 2; });
      // Two label-widths off, a slow starter's name stood by the finish line.
      const hide = !r.me && (cars || best.over > 0);
      if (hide) placed.pop();
      if (nm._hid !== hide){ nm._hid = hide; nm.style.visibility = hide ? "hidden" : ""; }
    });
  });
}
/* The place behind the 2D road (v2.659.0; the owner, 28 Dec 2026: "2D version of the races"): the track's own landmark, seen from the road, drawn from the 3D map
   once and kept as a picture. It slides by as your car goes, a good deal slower than the road. It has as much room as the 3D race had, if this round began in
   3D, so that whatever is typed or tapped under it stays where it is. */
const RB_VIEW = { low: 58, high: 190, usual: 78, wide: 112 };
function rrgRaceView(shell, track, rows){
  const v = track.querySelector(".rb-view"); if (!v) return; const id = shell.dataset.track || "circuit", h = shell._tall ? Math.max(RB_VIEW.low, Math.min(RB_VIEW.high, shell._tall - 138)) : track.offsetWidth > 640 && !shell._pack ? RB_VIEW.wide : RB_VIEW.usual;      // with more than ten the teams' lines stand below it: the box to type in stays in the window
  if (v._h !== h){ v._h = h; shell.style.setProperty("--rb-view", h + "px"); }
  if (v._id !== id){ v._id = id; v.firstChild.style.backgroundImage = 'url("assets/tracks/' + id + "-wide.webp" + RB_VER + '")'; }
  const me = rows.filter(function(r){ return r.me; })[0] || rows[0], x = Math.round((me ? me.finished ? 1 : me.p : 0) * 200) / 200; if (v._x !== x){ v._x = x; v.firstChild.style.transform = "translateX(" + -x * 22 + "%)"; }
}
function rrgRaceBarPaint(shell, rows){
  if (!shell) return;
  if (!rows){ shell.hidden = true; return; }
  shell.hidden = false;
  if (!shell.firstChild){
    shell.innerHTML = '<div class="rb-title">' + RRG.ic("flag") + escapeHTML(RRG.t("sd.raceH")) + '</div>' +
      '<div class="rb-track"><div class="rb-view" aria-hidden="true"><i></i></div><div class="rb-finish"></div></div>';
  }
  const track = shell.querySelector(".rb-track");
  if (!track) return;
  rrgRaceView(shell, track, rows);
  if (!shell._markers) shell._markers = {};
  const seen = {};
  // The leader: the highest progress; a finished seat
  // leads until someone else also finishes ahead of it
  // (rows arrive in seat order, so ties keep the crown
  // with the earlier seat — stable, no flicker).
  let leader = null;
  rows.forEach(function(r){ if (r.ghost) return; if (!leader || r.p > leader.p || (r.p === leader.p && r.done && r.done < (leader.done || Infinity))) leader = r; });
  if (rows.length === 2 && rows[0].ghost && rows[0].p > leader.p) leader = null;   // alone behind your best run: no crown until you are past it
  // v2.270.0: of those who are home, the first
  rows.forEach(function(r){
    seen[r.id] = true;
    let m = shell._markers[r.id];
    if (!m){
      m = document.createElement("div");
      m._id = r.id;
      m.className = "rb-marker";
      m.innerHTML = '<span class="rb-cluster"><span class="rb-rig" aria-hidden="true"></span><span class="rb-name"></span><span class="rb-say" aria-hidden="true"></span></span>';
      track.appendChild(m);
      shell._markers[r.id] = m;
    }
    m.className = "rb-marker lane-" + (r.lane ? "b" : "a") + (r.me ? " is-me" : "") + (r.ghost ? " is-ghost" : "") + (r.team ? " tm-" + r.team : "");
    // v2.62.1: each character drives its own little vehicle (built once per avatar)
    const vk = sdVehicleKey(r);
    if (m.dataset.veh !== vk){ m.querySelector(".rb-rig").innerHTML = sdVehicleHTML(vk); m.dataset.veh = vk; }
    sdRaceAnim.set(m, r.p);
    const av = m.querySelector(".rb-av");
    const avRec = avatarById(r.avatarId) || avatarById(DEFAULT_AVATAR_ID);
    if (avRec && av.getAttribute("src") !== avatarSrc(r)) av.setAttribute("src", avatarSrc(r));
    const say = m.querySelector(".rb-say"), what = window.TPLive ? TPLive.over(r.id) : "";
    if (say.dataset.k !== what) say.dataset.k = what;
    const crown = m.querySelector(".rb-crown");
    if (crown) crown.hidden = !(leader && leader.id === r.id) || !!r.team;
    const avImg = m.querySelector(".rb-av");
    const nm = m.querySelector(".rb-name");
    // v2.103.3: once in, the tag is the score, the same as the list under the road
    const pc = " · " + (r.finished ? "✓ " : "") + (r.finished && r.sub && typeof r.sub.pct === "number" ? r.sub.pct : Math.round(r.p * 100)) + "%";
    const tag = r.team ? "" : pc;   // v2.138.0: a team is one, so no number of its own per player
    if (nm.textContent !== r.name + tag) nm.innerHTML = '<span class="rb-nm">' + nameHTML(r) + '</span><span class="rb-pc">' + tag + "</span>";
    /* Near the finish the label right-aligns to the
       cluster instead of running off the road's edge. */
  });
  Object.keys(shell._markers).forEach(function(id){
    if (!seen[id]){ shell._markers[id].remove(); delete shell._markers[id]; }
  });
  sdRaceLabels(track, rows, shell._markers);
  sdRaceAnim.watch(shell);
}

/* v2.131.0 — the one race both games show: the 3D race where the browser can
   draw it, else the flat road, and under either the line that says who you
   are chasing. A phone in the middle of a Stamp the Word round has no room
   for the big race, so there it is a slim road above the verse (.rb-slim).
   total = how many words the road is long. */
const RB_SLOTS = { key: "", n: 0, of: {}, home: {}, zoom: {} };
/* v2.270.0: tells the cars where their players are, also while no road shows.
   Who finished when: the room's own time where it is kept (Fast & Victorious),
   else the moment it was seen here. */
function rrgRaceMove(rows, total){
  const key = rrgRaceKey(), now = performance.now();
  if (RB_SLOTS.key !== key){ RB_SLOTS.key = key; RB_SLOTS.n = 0; RB_SLOTS.of = {}; RB_SLOTS.home = {}; RB_SLOTS.zoom = {}; RaceMotion.clear(); }
  rows.forEach(function(r){
    const o = { word: 1 / (r.road || total || 50) };
    if (r.finished){
      o.done = (r.sub && r.sub.submittedAt) || r.homeAt || RB_SLOTS.home[r.id] || (RB_SLOTS.home[r.id] = (typeof mpServerNow === "function" && mpServerNow()) || Date.now());
      if (!RB_SLOTS.zoom[r.id]){
        RB_SLOTS.zoom[r.id] = 1;
        if (!r.ghost && RB_SLOTS.of[r.id] !== undefined && 1 - RaceMotion.at(r.id, now).x > 0.08) try { if (window.TPSfx) window.TPSfx.play("raceZoom"); } catch(e){}
      }
    }
    r.done = o.done || 0;
    RaceMotion.set(r.id, r.finished ? 1 : r.p, now, o);
  });
}
/* Which round is on: the room's, or the one you play by yourself. */
function rrgSoloRound(){ return typeof stSolo !== "undefined" ? stSolo : typeof soloMatch !== "undefined" ? soloMatch : null; }
function rrgRaceKey(){
  const room = typeof mpState === "undefined" ? null : mpState.room, solo = room ? null : rrgSoloRound();
  return room ? String(room.startedAt) : solo && solo.startAt ? "solo" + solo.startAt : "";
}
/* v2.270.0 (the owner, 25 Dec 2026: "I still want to see my character", then
   "yes please single player too"): alone, your own character has the road. */
function rrgSoloRacer(){
  let me = null;
  try { me = RRG.identity() || (typeof rrgCachedIdentity === "function" ? rrgCachedIdentity() : null); } catch(e){}
  return { id: "solo", name: (me && (me.name || me.username)) || RRG.t("race.you"), avatarId: (me && me.avatarId) || "", look: (me && me.look) || null, me: true, team: 0 };
}
const RB_PHONE = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(max-width:600px)") : null;
function rbPhone(){ return RB_PHONE ? RB_PHONE.matches : window.innerWidth <= 600; }
function rrgRacePaint(shell, rows, total){
  if (!shell) return;
  shell._args = [shell, rows, total];
  if (window.RaceTrack){ const k = RaceTrack.now().id; if (shell.dataset.track !== k) shell.dataset.track = k; }
  if (!rows){ shell.hidden = true; if (window.RaceWatch) RaceWatch.paint(shell, null); return; }
  if (shell.hidden){ shell.hidden = false; shell._seen = shell._ro ? !!shell.offsetParent : shell._seen; }
  const racers = rows; if (window.TPGhost) rows = TPGhost.along(rows);   // v2.636.0: alone, your best run beside you (ghost.js)
  rrgRaceMove(rows, total);
  if (!rbSeen(shell)){ shell._round = ""; return; }
  const crowd = !!window.TPBig && racers.length > TPBig.SMALL;   // v2.652.0: more than ten: the nearest on the road, everybody on the line under it
  if (crowd) rows = rrgCast(racers);
  if (!shell.firstChild){
    shell.innerHTML = '<div class="rb-title">' + RRG.ic("flag") + escapeHTML(RRG.t("sd.raceH")) + '</div>' +
      '<div class="rb-track"><div class="rb-view" aria-hidden="true"><i></i></div><div class="rb-finish"></div></div>';
  }
  if (!shell.querySelector(".rb-chase")){
    const line = document.createElement("p");
    line.className = "rb-chase";
    line.innerHTML = '<span></span>';
    shell.insertBefore(line, shell.children[1] || null);
  }
  rrgChase(shell, crowd ? racers : rows, total);
  shell.classList.toggle("rb-big", crowd);
  const slim = shell.hasAttribute("data-slim") && rbPhone();
  shell.classList.toggle("rb-slim", slim);
  /* v2.270.0: a lane is yours for the whole round. It went by the order of the
     seats, so a player who left moved the cars behind them across the road. */
  const key = RB_SLOTS.key;
  if (window.TPGhost && !RB_SLOTS.n && (racers !== rows || rrgGhostLane(rows))) RB_SLOTS.n = 1;   // the far lane is your best run's
  if (!crowd) racers.forEach(function(r){ if (RB_SLOTS.of[r.id] === undefined) RB_SLOTS.of[r.id] = RB_SLOTS.n++; });
  if (racers !== rows) RB_SLOTS.of[rows[0].id] = 0;
  if (!crowd) rows.forEach(function(r){ r.slot = RB_SLOTS.of[r.id]; r.lane = r.slot % 2; r.lanes = RB_SLOTS.n; });
  if (crowd || shell._pack) rrgPack(shell, crowd ? racers : null);
  // v2.143.0: 3D or flat is settled once, when a round's road first shows, and
  // 3D only when all of it is ready. Nobody waits for a car.
  if (shell._round !== key){ shell._round = key; shell._tall = shell._whole = 0; shell.style.minHeight = ""; shell._deep = !!(window.Race3D && window.Race3D.ok && window.Race3D.ready(rows)); }
  if (!slim && shell._round && shell._deep && window.Race3D.ok && window.Race3D.paint(shell, rows, total)){ const box = shell.querySelector(".r3d-host"); if (box && box.offsetHeight){ shell._tall = box.offsetHeight; shell._whole = shell.offsetHeight + 14; } if (window.RaceWatch) RaceWatch.paint(shell, racers, total); return; }
  shell.classList.remove("r3d");
  if (shell._whole) shell.style.minHeight = shell._whole + "px";   // 3D given up in the middle: the flat road takes the same room (14: the space below the picture), so the box to type in stays where it is
  rrgRaceBarPaint(shell, rows);
  if (window.RaceWatch) RaceWatch.paint(shell, racers, total);   // v2.320.0: who is home can look along the race
}
/* v2.652.0: a room of more than ten (big-room.js). The road, 3D or flat, has eight
   places: yours and those of the seven nearest to you, or to whoever you look at once
   you are home. At first it is you and a few of every team. As the race goes on one
   racer at a time gives their place to somebody who has come nearer, never two at once,
   so the picture stays calm and no device has to build several cars in one moment. */
const RB_CAST = { key: "", of: {}, at: 0, eye: "" };
function rrgCast(racers){
  const key = typeof mpState !== "undefined" && mpState.room && mpState.room.status !== "playing" ? "next" : rrgRaceKey(), now = performance.now(), n = TPBig.NEAR;
  const by = {}; racers.forEach(function(r){ by[r.id] = r; });
  const eye = window.RaceWatch ? (RaceWatch.state().mode === "follow" && by[RaceWatch.state().id] ? RaceWatch.state().id : "") : "";
  const begin = function(){ RB_CAST.of = {}; TPBig.few(racers, n, function(r){ return r.team || 0; }).forEach(function(r, i){ RB_CAST.of[r.id] = i; }); RB_CAST.at = now; };
  if (RB_CAST.key !== key){ RB_CAST.key = key; RB_CAST.eye = ""; begin(); }
  else if (key === "next") begin();   // the lobby: people come and go
  const free = function(){ const used = {}; Object.keys(RB_CAST.of).forEach(function(id){ used[RB_CAST.of[id]] = 1; }); for (let i = 0; i < n; i++) if (!used[i]) return i; return -1; };
  Object.keys(RB_CAST.of).forEach(function(id){ if (!by[id]) delete RB_CAST.of[id]; });
  if (key !== "next"){
    const list = racers.map(function(r){ return { id: r.id, p: r.finished ? 1 : r.p, me: r.me }; }), want = TPBig.cast(list, n, eye, RB_CAST.of), cut = eye !== RB_CAST.eye;
    const at = list.filter(function(r){ return eye ? r.id === eye : r.me; })[0], off = function(r){ return at ? Math.abs(r.p - at.p) : 0; };
    let come = want.filter(function(r){ return RB_CAST.of[r.id] === undefined; }).sort(function(a, b){ return off(a) - off(b); });
    let go = list.filter(function(r){ return RB_CAST.of[r.id] !== undefined && !want.some(function(w){ return w.id === r.id; }); }).sort(function(a, b){ return off(b) - off(a); });
    RB_CAST.eye = eye;
    while (come.length && free() >= 0) RB_CAST.of[come.shift().id] = free();   // somebody left the room
    if (come.length && (cut || now - RB_CAST.at > 1200)){
      if (!cut){ come = come.slice(0, 1); go = go.slice(0, 1); }
      come.forEach(function(r, i){ if (!go[i]) return; const s = RB_CAST.of[go[i].id]; delete RB_CAST.of[go[i].id]; RB_CAST.of[r.id] = s; });
      RB_CAST.at = now;
    }
  }
  const order = racers.slice().sort(function(a, b){ return b.p - a.p; });
  return racers.filter(function(r){ return RB_CAST.of[r.id] !== undefined; }).map(function(r){ r.slot = RB_CAST.of[r.id]; r.lane = r.slot % 2; r.lanes = n; r.rank = order.indexOf(r); return r; });
}
/* Everybody, as small faces on a line for each team, filled as far as the team is on
   average; without teams on three lines, so that they don't hide each other. */
function rrgPack(shell, racers){
  let box = shell._pack;
  if (!racers){ if (box){ box.remove(); shell._pack = null; } return; }
  if (!box){ box = shell._pack = document.createElement("div"); box.className = "rb-pack"; box.setAttribute("role", "img"); box._faces = {}; box._lanes = ""; shell.appendChild(box); }
  const teams = [], me = racers.filter(function(r){ return r.me; })[0], of = function(r){ return r.team || 0; };
  racers.forEach(function(r){ if (of(r) && teams.indexOf(of(r)) < 0) teams.push(of(r)); });
  teams.sort();
  const lanes = teams.length ? teams : [0, 0, 0], sig = lanes.join() + "|" + (me ? of(me) : "") + "|" + (document.documentElement.lang || "");
  if (box._lanes !== sig){
    box._lanes = sig; box._faces = {};
    box.innerHTML = lanes.map(function(k){ return '<div class="rb-lane' + (k ? " tm-" + k + (me && of(me) === k ? " is-mine" : "") : "") + '">' + (k ? TPTeams.mark(k) : "") + '<span class="rb-way"><i class="rb-fill"></i></span></div>'; }).join("");
  }
  const seen = {}, count = {};
  racers.forEach(function(r, i){
    const lane = teams.length ? Math.max(0, teams.indexOf(of(r))) : i % 3, way = box.children[lane].querySelector(".rb-way"), p = r.finished ? 1 : Math.max(0, Math.min(1, r.p));
    seen[r.id] = 1; const c = count[lane] || (count[lane] = { n: 0, s: 0 }); if (!r.offline){ c.n++; c.s += p; }
    let f = box._faces[r.id];
    if (!f || f.parentNode !== way){ if (f) f.remove(); f = box._faces[r.id] = document.createElement("span"); f.innerHTML = '<img alt="">'; way.appendChild(f); }
    const rec = avatarById(r.avatarId) || avatarById(DEFAULT_AVATAR_ID), img = f.firstChild, src = rec ? avatarSrc(r) : ""; if (src && img.getAttribute("src") !== src) img.setAttribute("src", src);
    const cls = "rb-pf" + (r.me ? " me" : "") + (r.finished ? " home" : "") + (r.offline ? " off" : ""); if (f.className !== cls) f.className = cls;
    const x = (p * 100).toFixed(1) + "%"; if (f._x !== x){ f._x = x; f.style.setProperty("--x", x); }
  });
  Object.keys(box._faces).forEach(function(id){ if (!seen[id]){ box._faces[id].remove(); delete box._faces[id]; } });
  if (teams.length) teams.forEach(function(k, i){ const c = count[i], v = c && c.n ? c.s / c.n : 0, el = box.children[i].querySelector(".rb-fill"); el.style.transform = "scaleX(" + v.toFixed(3) + ")"; });
  const list = teams.length ? teams.map(function(k, i){ return TPTeams.name(k) + " " + Math.round(100 * (count[i] && count[i].n ? count[i].s / count[i].n : 0)) + "%"; }).join(", ") : RRG.t("race.packAll", { n: racers.length });
  if (box.getAttribute("aria-label") !== list) box.setAttribute("aria-label", list);
}
/* Who is next to you on the road, in words: the one ahead, or, in front, the
   one behind. Passing someone, or being passed, is said first for a moment.
   It speaks of the road only: who wins is settled by the score. */
/* Stamp the Word fetches the 3D race only once there is a room to race in. */
const RB_VER = (function(){ try { return (/\?v=[\d.]+/.exec(document.currentScript.src) || [""])[0]; } catch(e){ return ""; } })();
/* Between rounds, and while the count is still far from its end: get the 3D
   race ready for the people in the room (race3d.js, warm). */
function rrgRaceRow(room, p){
  return { id: p.playerId, name: p.name || RRG.t("shell.player"), avatarId: p.avatarId || "", look: p.look || null, me: p.playerId === mpState.playerId, team: typeof TPTeams !== "undefined" && TPTeams.live(room) ? TPTeams.of(room, p.playerId) : 0 };
}
/* v2.636.0: the round to come as it will stand on the road: with your best run in the far lane, or that lane kept free. */
function rrgGhostLane(rows){ return !!window.TPGhost && rows.length < 10 && TPGhost.lane(); }
function rrgNextRows(rows){
  if (!window.TPGhost) return rows;
  const all = TPGhost.next(rows), off = all !== rows || rrgGhostLane(rows) ? 1 : 0;
  if (off) all.forEach(function(r, i){ r.slot = all !== rows ? i : i + 1; r.lanes = rows.length + 1; });
  return all;
}
/* Alone: the same road, with your own car on it (Fast & Victorious' 3, 2, 1 too).
   Stamp the Word on a phone has the slim road, so it fetches nothing for it. */
function rrgSoloWarm(){
  if (typeof sdStage === "undefined" || !(sdStage.chooseStep === "solo" || (sdStage.soloPhase && sdStage.soloPhase !== "choose"))) return;
  if (document.querySelector(".racebar[data-slim]")){ if (rbPhone()) return; if (!document.hidden) rrgRace3DLoad(); }
  if (!window.Race3D || !window.Race3D.ok) return;
  const stage = document.getElementById("stageRoot"), free = function(){ return !document.hidden && !mpState.active && !!stage && (stage.dataset.stage === "countdown" ? !!rrgSoloRound() && rrgSoloRound().startAt - Date.now() > 2500 : !/round|recite/.test(stage.dataset.stage || "")); };
  // the length of a drawn passage is known once it is drawn, at the count
  const known = typeof sdRaceTotal === "function" && (stage.dataset.stage === "countdown" || typeof passageSource === "undefined" || passageSource !== "random");
  const crowd = window.TPAlone ? TPAlone.crowd() : null;   // v2.398.0: the bots in the set-up race too
  if (free()){ if (window.RaceTrack) RaceTrack.want(); window.Race3D.warm(rrgNextRows(crowd ? mpPlayerEntries(crowd).map(function(p){ return rrgRaceRow(crowd, p); }) : [rrgSoloRacer()]), free, known ? sdRaceTotal() : 0); }
}
function rrgRaceWarm(room){
  if (!room || !window.Race3D || !window.Race3D.ok || typeof mpPlayerEntries !== "function") return;
  if (window.innerWidth <= 600 && document.querySelector(".racebar[data-slim]")) return;
  const free = function(){
    const r = mpState.room, stage = document.getElementById("stageRoot");
    if (!r || document.hidden) return false;
    if (r.status === "starting") return typeof r.startAt === "number" && r.startAt - (mpServerNow() || Date.now()) > 2500;
    return r.status !== "playing" || !stage || stage.dataset.stage !== "round";
  };
  if (!free()) return;
  if (window.RaceTrack) RaceTrack.want();   // the track that is voted for, or the next stretch of it
  let rows = mpPlayerEntries(room).filter(function(p){ return !p.heldOut; }).map(function(p){ return rrgRaceRow(room, p); });
  if (mpState.alone) rows = rrgNextRows(rows);
  if (window.TPBig && rows.length > TPBig.SMALL) rows = rrgCast(rows.map(function(r){ r.p = 0; return r; }));   // v2.652.0: only the cars the race begins with
  if (rows.length) window.Race3D.warm(rows, free, typeof stRaceTotal === "function" ? stRaceTotal(room) : typeof sdRaceTotal === "function" ? sdRaceTotal() : 0);
}
if (typeof document !== "undefined" && document.addEventListener) setInterval(function(){
  if (typeof mpState === "undefined") return;
  if (mpState.active) rrgRaceWarm(mpState.room); else rrgSoloWarm(); }, 1500);
// The 3D race gave up on this device (too slow): the flat road takes over at once.
if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("race3d-off", function(){
  if (typeof mpState === "undefined") return;
  if (typeof stRenderRace === "function") stRenderRace(mpState.room); else if (typeof sdRenderRace === "function") sdRenderRace();
});
function rrgRace3DLoad(){
  if (window.TPGL && TPGL.flat && TPGL.flat()) return;      // Ultra low: no 3D is fetched
  if (window.Race3D || document.querySelector('script[src^="race3d.js"]')) return;
  const s = document.createElement("script");
  s.type = "module"; s.src = "race3d.js" + RB_VER;
  document.head.appendChild(s);
}
const RB_PASS_MS = 2200;
function rrgChase(shell, rows, total){
  const el = shell.querySelector(".rb-chase > span"), me = rows.filter(function(r){ return r.me; })[0];
  if (!el) return;
  const c = shell._chase || (shell._chase = { ahead: null, said: 0 }), now = performance.now();
  let txt = "", kind = "";
  if (me && total > 0){
    const w = function(r){ return r.finished ? total : Math.round(r.p * total); };
    const ghost = rows.filter(function(r){ return r.ghost; })[0], own = !!ghost && rows.length === 2;   // v2.636.0: with bots on the road the line is about them
    const mine = w(me), rest = rows.filter(function(r){ return !r.me && (own || !r.ghost); });
    if (me.finished){ txt = RRG.t("race.over"); kind = "lead"; c.ahead = null; }
    else if (!rest.length){   // v2.270.0: nobody to chase: how far the flag is
      txt = !mine ? RRG.t("race.offYou") : mine < total ? RRG.t("race.toGo", { n: total - mine }) : RRG.t("race.atLine");
      c.ahead = null; c.till = 0;
    }
    else if (own && ghost.finished){ txt = RRG.t(mine < total ? "gh.home" : "race.atLine", { n: total - mine }); c.ahead = null; }   // never "you lost": there is still a way to go
    else if (me.team){
      // v2.138.0: two teams: how far mine is on the whole, against theirs
      const of = function(us){ const l = rows.filter(function(r){ return !r.offline && (r.team === me.team) === us; }); return l.length ? l.reduce(function(n, r){ return n + w(r); }, 0) / l.length : 0; };
      const sides = {}; rows.forEach(function(r){ if (!r.offline && r.team){ const s = sides[r.team] || (sides[r.team] = { n: 0, s: 0 }); s.n++; s.s += w(r); } });
      const list = Object.keys(sides).map(function(k){ return { k: +k, v: sides[k].s / sides[k].n }; }).sort(function(a, b){ return b.v - a.v; }), many = list.length > 2, us = list.filter(function(x){ return x.k === me.team; })[0];
      const gap = Math.round(of(true) - of(false)), alone = !rows.some(function(r){ return !r.offline && r.team !== me.team; });   // nobody to be ahead of
      if (many && us){   // v2.652.0: three to six: which place, and how far to the next one
        const ahead = list.filter(function(x){ return x.v > us.v + .05; }), next = ahead[ahead.length - 1], second = list.filter(function(x){ return x !== us; })[0], d = Math.max(1, Math.round(next ? next.v - us.v : us.v - second.v));
        txt = !list[0].v ? RRG.t("race.off") : next ? RRG.t("race.teamPlace", { x: ahead.length + 1, k: list.length, n: d }) : us.v - second.v < .05 ? RRG.t("race.teamLevelMany") : RRG.t("race.teamFirst", { n: d });
        if (!next && list[0].v) kind = "lead";
      }
      else txt = alone ? RRG.t("tm.forTeam") : !of(true) && !of(false) ? RRG.t("race.off") : gap > 0 ? RRG.t("race.teamLead", { n: gap }) : gap < 0 ? RRG.t("race.teamChase", { n: -gap }) : RRG.t("race.teamLevel");
      if (gap > 0 && !many) kind = "lead";
      c.ahead = null;
    }
    else {
      const ahead = rest.filter(function(r){ return w(r) > mine; }).sort(function(a, b){ return w(a) - w(b); });
      const behind = rest.filter(function(r){ return w(r) < mine; }).sort(function(a, b){ return w(b) - w(a); });
      const level = rest.filter(function(r){ return w(r) === mine; });
      const ids = {}; ahead.forEach(function(r){ ids[r.id] = true; });
      if (c.ahead){
        const passed = behind.filter(function(r){ return c.ahead[r.id]; })[0];
        const passedBy = ahead.filter(function(r){ return !c.ahead[r.id] && c.back[r.id]; })[0];
        if (passed || passedBy){
          c.txt = RRG.t(passed ? "race.passed" : "race.passedBy", { name: (passed || passedBy).name });
          if (own) c.txt = RRG.t(passed ? "gh.passed" : "gh.passedBy");
          c.kind = passed ? "up" : "down"; c.till = now + RB_PASS_MS;
          if (!own && now - c.said > (rows.length > 10 ? 9000 : 3000) && shell.offsetParent){ c.said = now; try { if (window.TPSfx) window.TPSfx.play(passed ? "racePass" : "racePassed"); } catch(e){} }
        }
      }
      // level pegging keeps the side each was last on, so a pass is told once
      const back = {}; behind.forEach(function(r){ back[r.id] = true; });
      level.forEach(function(r){ if (c.ahead && c.ahead[r.id]) ids[r.id] = true; else if (c.back && c.back[r.id]) back[r.id] = true; });
      c.ahead = ids; c.back = back;
      if (c.till > now){ txt = c.txt; kind = c.kind; }
      else if (own && (ahead.length || behind.length || (level.length && mine > 0))){ const d = mine - w(ghost); txt = RRG.t(d > 0 ? "gh.lead" : d < 0 ? "gh.chase" : "gh.level", { n: Math.abs(d) }); if (d > 0) kind = "lead"; }
      else if (ahead.length) txt = RRG.t("race.chase", { n: w(ahead[0]) - mine, name: ahead[0].name });
      else if (level.length && mine > 0){ txt = RRG.t("race.level", { name: level[0].name }); }
      else if (behind.length){ txt = RRG.t("race.lead", { n: mine - w(behind[0]), name: behind[0].name }); kind = "lead"; }
      else txt = RRG.t("race.off");
    }
    if (c.till > now && !c.timer) c.timer = setTimeout(function(){ c.timer = 0; if (shell.isConnected && shell._rows) rrgChase(shell, shell._rows, shell._total); }, c.till - now + 20);
  }
  shell._rows = rows; shell._total = total;
  if (el.textContent !== txt) el.innerHTML = botWords(txt);   // v2.361.0: whoever is ahead may be a bot
  if (el.dataset.k !== kind){ el.dataset.k = kind; if (kind === "up" || kind === "down"){ el.classList.remove("rb-flash"); void el.offsetWidth; el.classList.add("rb-flash"); } }
}
