// check-v2-tail: the tail of every speech bubble points at whoever speaks (say-tail.js; the owner, 30 Dec 2026: "when speaking to people, speech bubbles should properly point to that
// character"). Fails if:
//   · from any side of a bubble the tail grows out of another side than the nearest, points away from the mouth, lies along or in its own bubble, or is longer than it may be
//   · a tail is drawn although the mouth is in the bubble; or with the speaker out of the picture it doesn't bend to that edge
//   · somebody draws a tail of their own: one part for all                                                                                  node tests/check-v2-tail.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0; const bad = [], check = (n, ok, x) => { if (ok) pass++; else if (bad.push(n + (x === undefined ? "" : "  " + JSON.stringify(x))) > 40) done(); };
function done(){ bad.slice(0, 20).forEach(x => console.log("FAIL  " + x)); console.log(bad.length ? bad.length + " FAILED, " + pass + " passed" : "ALL PASS (" + pass + ")"); process.exit(bad.length ? 1 : 0); }
const w = {}; new Function("window", "globalThis", "document", read("say-tail.js"))(w, w, undefined); const P = w.TPTail.path;
for (const [W, H, r, most, wide, out] of [[362, 190, 28, 34, 15, 4], [340, 260, 28, 34, 15, 4], [362, 408, 28, 34, 15, 7], [210, 48, 20, 26, 10, 0], [70, 40, 20, 26, 10, 0]]) for (let i = 0; i < 360; i += 3) for (const far of [30, 60, 200, 900]) for (const slip of [-16, 0, 16]){
  const a = i * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), k = Math.min(W / 2 / Math.max(.001, Math.abs(c)), H / 2 / Math.max(.001, Math.abs(s))) + far, m = [W / 2 + c * k, H / 2 + s * k, 2, slip], p = P(W, H, r, m, most, wide, out), at = `${W}x${H} from ${i}°, ${far} px off, slip ${slip}`;
  const ox = Math.max(-m[0], m[0] - W, 0), oy = Math.max(-m[1], m[1] - H, 0); if (!p){ check(at + ": a tail", Math.max(ox, oy) < 22, [ox, oy]); continue; }
  check(at + ": the nearest side", p.side === (oy >= ox ? (m[1] < 0 ? "up" : "down") : m[0] < 0 ? "left" : "right"), p.side);
  const l = Math.hypot(p.tip[0] - p.root[0], p.tip[1] - p.root[1]), d0 = Math.hypot(m[0] - p.root[0], m[1] - p.root[1]), d1 = Math.hypot(m[0] - p.tip[0], m[1] - p.tip[1]); check(at + ": short", l <= most + .5 && l >= 6.9, l); check(at + ": nearer to the mouth at its tip", d1 < d0 - l * .3, [d0, d1, l]);
  const x = Math.max(-p.tip[0], p.tip[0] - W, -p.tip[1], p.tip[1] - H); check(at + ": its tip stands clear of the bubble", x >= out + l * .4, [x, l]); check(at + ": it grows out of the edge, not of a corner", p.side === "up" || p.side === "down" ? p.root[0] >= Math.min(W / 2, r * .72) - 1 && p.root[0] <= Math.max(W / 2, W - r * .72) + 1 : p.root[1] >= Math.min(H / 2, r * .72) - 1 && p.root[1] <= Math.max(H / 2, H - r * .72) + 1, p.root); check(at + ": a clean line", !/NaN|Infinity/.test(p.d + p.rim));
}
check("no tail to a mouth in the bubble", !P(300, 100, 20, [150, 50, 0], 34, 15) && !P(300, 100, 20, [150, -4, 2], 34, 15));
/* out of the picture: out of the edge nearest the way, and bent to it */
const fake = () => ({ setAttribute(){}, insertBefore(){}, firstChild: null, appendChild(){}, innerHTML: "" }); const w2 = {}; new Function("window", "globalThis", "document", read("say-tail.js"))(w2, w2, { createElementNS: fake }); const t = w2.TPTail(fake(), { most: 34, wide: 15 });
for (const side of [-1, 1]) for (const up of [true, false]){ const [p] = t.away(362, 190, side, up, { r: 28, out: 4 }); check(`out of the picture, ${side < 0 ? "left" : "right"}: bent to that edge`, p && p.side === (up ? "up" : "down") && (side < 0 ? p.tip[0] < p.root[0] - 10 && p.root[0] < 120 : p.tip[0] > p.root[0] + 10 && p.root[0] > 240), p); }
t.none(); check("nobody to point at: no tail", !t.shown);
/* one part for all */
const files = fs.readdirSync(root).filter(f => /\.(js|css)$/.test(f)), own = files.filter(f => f !== "say-tail.js" && (/\.vl-says::(before|after)\{|fl-tip/.test(read(f)) || /--tip"/.test(read(f)))); check("nobody draws a tail of their own", !own.length, own);
for (const [f, x] of [["float.js", /TPTail\(inn/], ["square.js", /TPTail\.head\(/], ["visit-live.js", /TPTail\.head\(/]]) check(f + " uses it", x.test(read(f))); for (const f of ["square.html", "house.html"]) check(f + " loads it", /say-tail\.js/.test(read(f)));
done();
