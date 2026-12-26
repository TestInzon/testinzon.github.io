// tools/village.js — draws the village at the foot of Impostor's panels: node tools/village.js
// The owner, 26 Dec 2026: "the front houses shouldn't be translucent and show the houses behind it. there's also a floating grey box".
// So: solid colours only, the back row first and paler, the front row over it. A tile starts and ends with open ground, and the browser
// fits whole tiles into a panel (background-repeat: round), so no house is ever cut. A window of the back row stands above the front
// roofs, so none is half hidden. tests/check-v2-village.js holds the drawing to all of that.
const fs = require("fs"), path = require("path"), OUT = path.join(__dirname, "..", "assets", "surface");
const GROUND = 7;
// x, width, wall height, roof height; "long" = seen from its side; ch = chimney at that x (from the house's left); win = windows [x from its left, height of its foot]
const TILES = {
  village: { w: 360, back: [
    { x: 56, w: 46, wall: 38, roof: 24, ch: 33, win: [[19, 45]] }, { x: 142, w: 60, wall: 43, roof: 13, long: 1, ch: 40, win: [[27, 44]] }, { x: 228, w: 44, wall: 40, roof: 25, win: [[18, 48]] }, { x: 300, w: 46, wall: 36, roof: 21, ch: 8, win: [[20, 43]] } ],
    front: [
    { x: 14, w: 58, wall: 20, roof: 18, win: [[25, 11]] }, { x: 92, w: 72, wall: 17, roof: 15, long: 1, ch: 14, win: [[14, 8], [50, 8]] },
    { x: 186, w: 54, wall: 22, roof: 17, win: [[23, 13]] }, { x: 262, w: 78, wall: 18, roof: 15, long: 1, ch: 52, win: [[16, 9], [35, 9], [54, 9]] } ] },
  "village-short": { w: 180, back: [
    { x: 56, w: 46, wall: 38, roof: 24, ch: 33, win: [[19, 45]] }, { x: 122, w: 48, wall: 43, roof: 13, long: 1, ch: 10, win: [[25, 44]] } ],
    front: [
    { x: 14, w: 56, wall: 21, roof: 18, win: [[24, 12]] }, { x: 92, w: 72, wall: 17, roof: 15, long: 1, ch: 14, win: [[14, 8], [50, 8]] } ] },
};
const COLOURS = { "": { front: "#0B1636", frontWin: "#D8AE5E", back: "#2B4584", backWin: "#B79C63" }, "-night": { front: "#03060E", frontWin: "#C99F54", back: "#1A294F", backWin: "#94804F" } };
const OVER = 5, CW = 7, H = 76;
function outline(p){ const y = H - GROUND - p.wall, t = y - p.roof, a = p.x - OVER, b = p.x + p.w + OVER, s = p.long ? p.w * .2 : p.w / 2; let d = `M${a} ${y}L${p.x + s} ${t}`; if (p.long) d += `H${p.x + p.w - s}`; return d + `L${b} ${y}H${p.x + p.w}V${H - GROUND + 1}H${p.x}V${y}Z`; }
// how high the roof stands over the ground at x (from the house's left)
function roofAt(p, x){ const s = p.long ? p.w * .2 : p.w / 2, f = x < p.w / 2 ? (x + OVER) / (s + OVER) : (p.w + OVER - x) / (s + OVER); return p.wall + p.roof * Math.min(1, f); }
function chimney(p){ if (p.ch === undefined) return ""; const low = Math.min(roofAt(p, p.ch), roofAt(p, p.ch + CW)), top = Math.max(roofAt(p, p.ch), roofAt(p, p.ch + CW), p.long ? p.wall + p.roof : 0) + 6; return `M${p.x + p.ch} ${+(H - GROUND - top).toFixed(1)}h${CW}V${+(H - GROUND - low + 3).toFixed(1)}h-${CW}Z`; }
const windows = p => (p.win || []).map(([x, y]) => `M${p.x + x} ${H - GROUND - y - 8}h7v8h-7z`).join("");
const tile = (t, c) => `<svg xmlns="http://www.w3.org/2000/svg" width="${t.w}" height="${H}" viewBox="0 0 ${t.w} ${H}" preserveAspectRatio="none">` + ["back", "front"].map(r =>
  `<path fill="${c[r]}" d="${t[r].map(p => outline(p) + chimney(p)).join("")}${r === "front" ? `M0 ${H - GROUND}h${t.w}v${GROUND}h-${t.w}z` : ""}"/><path fill="${c[r + "Win"]}" d="${t[r].map(windows).join("")}"/>`).join("") + "</svg>\n";
const files = () => { const o = {}; for (const [n, c] of Object.entries(COLOURS)) for (const k in TILES) o[k + n + ".svg"] = tile(TILES[k], c); return o; };
module.exports = { TILES, COLOURS, GROUND, OVER, CW, H, roofAt, files };
if (require.main === module){ for (const [f, s] of Object.entries(files())) fs.writeFileSync(path.join(OUT, f), s); console.log(Object.keys(files()).length + " files drawn"); }
