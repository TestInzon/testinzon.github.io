/* where-points.js · points in "What's that verse again?", worked out the same way on every device.
   ─────────────────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: it "can be rewarded for speed", "maybe do points system", "achievements for it, and beating our own
   record". And from before: "fair and square no matter what device you're coming from, whether fast or slow".

   · A verse found is worth TOP points. Nothing falls while there is still something to read: the first START ms, and the time its words
     take a calm reader in the Bible that person reads (WPS: well under the average of studies, 238 words a minute in English and
     202 in Korean, read silently). Only then it goes down, evenly, to HALF when the candle is out. So whoever is quicker than reading
     wins nothing by it, and a long verse or another language costs nobody.
   · The right chapter with a wrong number: PART. A miss or no answer costs nothing.
   · Right again and again: RUN more for each one after the first, RUN_MAX at most.
   · The time is that person's own: from the moment the verse stands on their screen. The room knows when it was sent out and, by the
     server's clock, when the answer came, and forgives LATE ms between the two and no more: a slow line or phone costs nothing, and
     a page that says "I only just saw it" gains nothing after that. An answer that came, or was changed, after the book was open
     counts for nothing. Everybody works the points out from the answers; nobody's page tells the others its points.

     An answer: { v: "5:9+", ms: 8123, t: "k", at: the server's time }. v as in where-together.js; "!" the candle went out.
     run.t[i]: when verse i was sent out, run.o[i]: when its book was opened (the server's time).
   TPPoints.read(k, t, lv) .worth(ms, read, win) .limit(k, lv) .one(k, a, t0, open, lv, given) .board(run, answers, ids) .places(sums) */
(function(){
"use strict";
var TOP = 100, HALF = 50, PART = 20, RUN = 5, RUN_MAX = 20, LATE = 5000, START = 1500, WIN = { easy: 14000, medium: 20000, tough: 20000 }, WPS = { n: 2.5, o: 2.5, k: 1.9 }, FEW = { n: 9, o: 9, k: 6 };
// How many words each verse has: two signs (base 36) a verse, a gap between chapters. tests/check-v2-points.js holds it against the texts.
var LEN = {
  n: "0u0h0x0z120q0x0n100k0p0l0s0k0j0u0x0r0f13 0v100f0f0w0i120t0v1g0s0l18150d0k1f0v0o0y0e0s0w100b0k0p090d 150n130q120d1511140z0i1s0d0q0k0h0t140d0w0w0d 170l0n0r0s130t170n0u0u 0q0m0l0j101d0h14150l0v0t1c0d 0s0v0f0y10140i1b0v0q110t0m0j0v0v0e 13140p0h0k0i0i0i190m0t0o0j0y0u0m0w 0g0h100k0w0d1b0r0i0u0p1c15 0w0s0m0v0w0m0o0d0p0k0p0c0o0m0r0h170l0q170g 0z0r0m0x0k1a0u11150v0f 0p0r0h0j0q190n0n0n0t0t0s110b130j0s170y 0r0f0m180v0o0m0d0u1e0u130o190m0n0v 13100w0v0k0m0r0w06150o0t0m190y0q0q0s 0u0w0y100a0t0z0o0u13130m1211160j0g190l0t 0n170v0w0l0q0r0x 0q0w0t0i0q0o0g0k0s0q0n0s0z0v0q0f0q0w0y0b0v 0v0n0z0z0n0v0y1t0i0t0o0t0e0y0k0w0s0g 0m140x0x0e0q0y0s0s0t0i0y0w0n0p0o0z0k160q1314150m 0q0u0f0o0n0t0p0l0v1g0r0r0h0j110j0v0u0s1g0r 0o0k121z0l120d0w0s0z0u150x0j0j 0s0o150t0q100k110x0s0o0t0k0l0l130e0g0s0p0r0k0s0j0g0c0t 0q180q0d110x0k110w0l110n0h0r0n0s110v100g0b",
  o: "0u0h0w0w0q150z0n100k0p0l0s0j0j0u0x0q0f13 0v100f0c0y0i120t0u1f0s0l17130d0k1d0v0o0y0e0s0w100a0i0h0h0f 150o120q0x0f151114100i1q0f0q0k0i0t140d0v0t0f 170l0l0r0q0g1e170n0u0u 0q0m0l0j101c0h14140l0v0s1c0d 0s0v0f0y10140i1b0v0q120t0n0i0v0v0d 13140p0h0k0i0i0i1b0m0t0o0j051n0l0w 0g0h0y0k0w0d1b0r0i0u0p1c15 0w0s0m0v0z0m0o0d0p0k0l0c0n0m0r0e170l0q170g 0z0r0m0x0k1a0u11150v0f 0r0r0j0i0q1a0n0o0n0t0t0s110b130j0s190y 0t0f0m180v0o0m0d0v1c0t130o190m0n0v 0a1u0u0v0k0m0q0x08150n0t0m190v0p0q0p 0u0w0y110a0u0z0o0u14110k1111160j0g190l0t 0n170z0x0i0q0r0x 0q0x0t0i0v0m0g0l0s0q0n0s0z0w0t0f0q0w0y0b0v 0v0n0z0z0m0m161s0i0s0o0t0e0x0k0w0r0g 0m0y0x0x0e0q0y0s0s0t0j0y0w0n0p0o0b18160l1315150m 0q0u0f0o0n0t0p0k0v1d0r0r0h0j100j0v0u0s1h0u 0o0k121z0l130d0v0s0z0s150x0j0k 0s0o140t0q130j110x0s0o0t0k0l0l130i0g0s0p0q0k0s0j0g0c0t 0q180q0d110z0i110y0l110m0h0r0n0s0y0u0z0g0b",
  k: "0m0c0h0i0s0f0l0g0j0e0h0e0c0d0d0h0j0f0b0k 0f0p0b090m0b0j0a0k0w0f0a0y0r080d0y0g0d0n0a0j0m0l090b0g0608 0m0i0n0k0o080l0q0s0n0e0x080d0e0c0m0p0b0l0h08 0u0e0f0l0f0h0m0v0c0i0k 0d0g0d0c0k0t090m0o0b0h0h0t08 0m0i0b0l0m0m0c0q0i0k0m0i0b0c0e0f09 0p0o0d0f0h0f0f0h0u0d0f0f0e0m0j0c0k 080b0n090e080q0g0c0h0h0q0p 0g0i0f0j0k0b0k0b0g0f0d0a0e0e0g070q0g0i0r08 0o0e0d0k0b0q0j0m0k0i0d 0g0h0f0a0k0u0g0k0g0j0f0g0l080m0d0g0r0j 0l090l0j0h0g0d090o0w0i0q0a0o0f0b0m 0k0n0j0j0f0f0f0g040g0e0n0c0l0n0k0h0i 0p0m0m0r070j0n0o0l0n0k0b0u0m0p090b0r0d0e 0j0p0n0l0b0f0g0i 0j0i0h090f0c0g0b0i0g0b0f0g0i0k090e0i0l060k 0n0d0o0m0d0k0i0w0c0g0e0i090q0d0i0l0a 0g0n0l0l090g0p0k0e0k0d0p0h0k0d0h0f0e0r0e0m110q0e 0l0i080f0g0n0f0d0m0w0j0k0b0b0n0d0l0k0j0s0e 0d0b0i180c0q060g0e0i0h0t0k0907 0g0j0q0l0i0i0d0p0p0e0e0o0c0i0c0i0c0a0g0i0g0g0g0c08070j 0f0n0f080f0n0d0i0n0b0k0f070i0d0j0m0l0k0d07"
}, cut = {};
function words(k, t){ var s = LEN[t] || LEN.n, p = String(k).split(":"), c = (cut[t] = cut[t] || s.split(" "))[p[0] - 1] || "", v = (p[1] - 1) * 2; return parseInt(c.substr(v, 2), 36) || 30; }
function tag(tr){ return tr === "korean" ? "k" : tr === "niv1984" ? "o" : "n"; }
// How long somebody may read before anything falls. The hard way shows a few words: as long as the most it shows.
function read(k, t, lv){ if (!WPS[t]) t = "n"; return Math.round(START + 1000 * (lv === "tough" ? Math.min(FEW[t], words(k, t)) : words(k, t)) / WPS[t]); }
function win(lv){ return WIN[lv] || WIN.medium; }
function worth(ms, rd, w){ return ms <= rd ? TOP : Math.max(HALF, Math.round(TOP - (TOP - HALF) * (ms - rd) / w)); }
// When the room waits no longer, from the moment it was sent out: the slowest reading of the three, the candle, and what is forgiven.
function limit(k, lv){ return Math.max(read(k, "n", lv), read(k, "o", lv), read(k, "k", lv)) + win(lv) + LATE; }
// One answer: { ok, part, pts }, without what a run adds. k: the verse, given: the chapter was told
function one(k, a, t0, open, lv, given){
  var no = { ok: false, part: false, pts: 0 }; if (!a || typeof a !== "object" || typeof a.v !== "string") return no;
  if (open && !(a.at <= open + 1500)) return no;
  var ok = /^\d{1,2}:\d{1,2}\+$/.test(a.v), part = !ok && !given && /^\d{1,2}:\d{1,2}$/.test(a.v);
  if (!ok) return part ? { ok: false, part: true, pts: PART } : no;
  var ms = typeof a.ms === "number" && a.ms >= 0 ? a.ms : 1e9, sure = typeof a.at === "number" && t0 ? a.at - t0 - LATE : 0;
  return { ok: true, part: false, pts: worth(Math.max(ms, sure), read(k, a.t, lv), win(lv)) };
}
/* Where everybody is after the verses that are open. run: { k, i, open, t, o }, ans(i, id): an answer. Gives { id: { sum, was, gain, more, row, right, ok, part } }:
   gain for the last verse, more of it for the run, row: right one after the other up to now */
function board(run, ans, ids, lv, given){
  var ks = run.k.split(","), n = run.over ? Math.min(ks.length, run.i + (run.open ? 1 : 0)) : run.i + (run.open ? 1 : 0), out = {};
  ids.forEach(function(id){
    var s = { sum: 0, was: 0, gain: 0, more: 0, row: 0, right: 0, ok: false, part: false, best: 0 };
    for (var i = 0; i < n; i++){
      var x = one(ks[i], ans(i, id), (run.t || {})[i], (run.o || {})[i], lv, given);
      s.row = x.ok ? s.row + 1 : 0; s.best = Math.max(s.best, s.row); s.more = x.ok ? Math.min(RUN_MAX, RUN * (s.row - 1)) : 0; s.was = s.sum; s.gain = x.pts + s.more; s.sum += s.gain; s.ok = x.ok; s.part = x.part; if (x.ok) s.right++;
    }
    out[id] = s;
  });
  return out;
}
// Places by points; who has the same shares the place. In the order of ids where points are equal.
function places(b, ids, by){ by = by || "sum"; return ids.map(function(id, i){ return { id: id, i: i, sum: b[id][by] }; }).sort(function(x, y){ return y.sum - x.sum || x.i - y.i; }).map(function(x, n, l){ x.place = 1 + l.filter(function(z){ return z.sum > x.sum; }).length; return x; }); }
var pure = { TOP: TOP, HALF: HALF, PART: PART, RUN: RUN, RUN_MAX: RUN_MAX, LATE: LATE, START: START, WIN: WIN, WPS: WPS, LEN: LEN, words: words, tag: tag, read: read, win: win, worth: worth, limit: limit, one: one, board: board, places: places,
  most: function(n){ var s = 0; for (var i = 0; i < n; i++) s += TOP + Math.min(RUN_MAX, RUN * i); return s; } };
if (typeof window === "undefined"){ if (typeof module !== "undefined") module.exports = pure; return; }
window.TPPoints = pure;
})();
