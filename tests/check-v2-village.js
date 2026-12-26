// check-v2-village.js — the village at the foot of Impostor's panels (tools/village.js, assets/surface/village*.svg).
// The owner, 26 Dec 2026, on the first one: "the front houses shouldn't be translucent and show the houses behind it. there's also a
// floating grey box towards the left side". Fails if anything is see-through, floats, is half hidden, or could be cut at a panel's side.
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; console.log((ok ? "PASS  " : "FAIL  ") + n + (ok || x === undefined ? "" : " " + JSON.stringify(x))); };
const V = require("../tools/village.js"), css = read("game-surface.css"), files = V.files(), dir = path.join(root, "assets/surface");
for (const [f, s] of Object.entries(files)){ check(f + " is what tools/village.js draws", fs.existsSync(path.join(dir, f)) && read("assets/surface/" + f) === s); check(f + ": solid colours only", !/opacity|rgba|url\(|filter|mask/i.test(s) && (s.match(/fill="#[0-9A-F]{6}"/g) || []).length === 4);
  check(f + ": the back row is drawn first, the front row over it", s.indexOf(V.COLOURS[/night/.test(f) ? "-night" : ""].back) < s.indexOf(V.COLOURS[/night/.test(f) ? "-night" : ""].front)); }
check("no other village lies about", fs.readdirSync(dir).filter(f => /village|roof/.test(f)).every(f => f in files), fs.readdirSync(dir));
const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
for (const [n, c] of Object.entries(V.COLOURS)) check("the back row is the paler one" + n, lum(c.back) > lum(c.front) * 2 && lum(c.backWin) < lum(c.frontWin), c);
for (const [k, t] of Object.entries(V.TILES)){
  const top = (p, x) => x < -V.OVER || x > p.w + V.OVER ? 0 : V.roofAt(p, x);
  for (const r of ["back", "front"]) t[r].forEach((p, i) => { const say = `${k}, ${r} house ${i + 1}: `, q = t[r][i + 1];
    check(say + "whole, with open ground at the tile's ends", p.x - V.OVER >= 6 && p.x + p.w + V.OVER <= t.w - 5, [p.x - V.OVER, p.x + p.w + V.OVER]);
    if (q) check(say + "doesn't grow into the next one", p.x + p.w + V.OVER <= q.x - V.OVER, [p.x + p.w, q.x]);
    check(say + "has a window", (p.win || []).length > 0);
    if (p.ch !== undefined) check(say + "its chimney stands on the roof", p.ch >= 0 && p.ch + V.CW <= p.w && V.roofAt(p, p.ch) > p.wall && V.roofAt(p, p.ch + V.CW) > p.wall);
    (p.win || []).forEach(([x, y]) => check(say + "the window lies in its wall or gable", x >= 3 && x + 7 <= p.w - 3 && y >= 6 && y + 8 < Math.min(V.roofAt(p, x), V.roofAt(p, x + 7)), [x, y]));
    check(say + "fits the drawing", V.GROUND + p.wall + p.roof + (p.ch === undefined ? 0 : 6) <= V.H); });
  // a window of the back row: no front roof and no front chimney reaches into it
  for (const p of t.back) for (const [x, y] of p.win || []) for (let u = p.x + x - 1; u <= p.x + x + 8; u++) for (const f of t.front){ const h = Math.max(top(f, u - f.x), f.ch !== undefined && u >= f.x + f.ch && u <= f.x + f.ch + V.CW ? Math.max(top(f, f.ch), top(f, f.ch + V.CW), f.long ? f.wall + f.roof : 0) + 6 : 0); if (h > y - 1) check(`${k}: the window at ${p.x + x} is half hidden`, false, [u, h, y]); }
}
check("the browser fits whole tiles into a panel: no house is cut at any width", (css.match(/--gs-land:var\(--gs-village\) 0 100% \/ var\(--gs-village-w\) 76px round no-repeat/g) || []).length === 1 && !/repeat-x/.test(css) && Object.values(files).every(s => /preserveAspectRatio="none"/.test(s)));
{ const w = [...css.matchAll(/--gs-village-w:(\d+)px/g)].map(m => +m[1]); check("its widths are the drawing's", w.join() === "180,360" && V.TILES["village-short"].w === 180 && V.TILES.village.w === 360, w);
  const worst = (from, to, t) => { let a = 1, b = 1; for (let W = from; W <= to; W++){ const s = W / t / Math.max(1, Math.round(W / t)); a = Math.min(a, s); b = Math.max(b, s); } return [+a.toFixed(2), +b.toFixed(2)]; };
  check("a house is never drawn more than a quarter wider or narrower: phones and tablets, 290 to 1000", worst(290, 1000, 180)[0] >= .8 && worst(290, 1000, 180)[1] <= 1.25, worst(290, 1000, 180)); check("and big panels, 640 to 1400", worst(640, 1400, 360)[0] >= .8 && worst(640, 1400, 360)[1] <= 1.26, worst(640, 1400, 360)); }
check("the panel keeps the village's height free", /--gs-land-h:(\d+)px/.test(css) && +/--gs-land-h:(\d+)px/.exec(css)[1] >= V.H + 6); check("only Impostor has a village", !/gs-village|gs-land:(?!none|var\(--gs-village\))/.test(css.slice(css.indexOf("THE OTHER TWO"))) && /body\.imp-page\.gs\.game-page #stageMain > :is\(\.panel, #lobbyPanel\)\{ --gs-land-h/.test(css));
console.log(`check-v2-village: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
