// The five game icons, drawn by ourselves, one set (the owner, 2 January 2027: "The icons of Stamp the Word and
// What's that verse again should match the same theme. ... Make it clean and understandable").
//   node tools/game-icons.js           writes assets/icons/icon-*.svg
//   node tools/game-icons.js --check   exit 1 if a file isn't what stands here
// One family: each drawn within 64 by 64, in a frame with so much air that it stands whole in a circle too (the pins of the map,
// the rows of jobs: a book's corners and a sword's tip would be cut off there), the same dark blue line, the same six colours, light from the upper left, one idea each, and a
// pale edge all round that keeps the shape clear on blue, on dark and over the world. Look at each at 16, 20, 24 and 48
// pixels before changing it: what can't be told at 20 pixels doesn't belong in here. tests/check-v2-game-icons.js
//   stamp     a stamp on its paper, the red print under it
//   where     a verse found under a magnifying glass, in an open book
//   showdown  the sword and the trumpet, crossed
//   origin    an open book with light rising out of it
//   impostor  somebody in a sheep's wool, two eyes in the dark. Not one of our characters
const fs = require("fs"), path = require("path");
const LINE = "#1B2A4E", C = { blue: "#2F7DEB", blueDark: "#1B5CC4", blueLight: "#8CC2FF", gold: "#FFC233", goldDark: "#EE9A12", goldLight: "#FFE79A",
  cream: "#FFF7E3", creamDark: "#E7D3AC", red: "#E5482F", night: "#24345F", glass: "#D9EEFF" };
const FRAME = "-7 -5.5 78 78", WIDTH = 4, EDGE = 3, n = v => String(+(+v).toFixed(1));

/* shapes */
const round = (x, y, w, h, r) => `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - 2 * r)}a${r} ${r} 0 0 1-${r} ${r}h${n(2 * r - w)}a${r} ${r} 0 0 1-${r}-${r}v${n(2 * r - h)}a${r} ${r} 0 0 1 ${r}-${r}z`;
const oval = (x, y, a, b = a, turn = 0) => { const t = turn * Math.PI / 180, u = a * Math.cos(t), v = a * Math.sin(t); return `M${n(x - u)} ${n(y - v)}A${a} ${b} ${turn} 1 1 ${n(x + u)} ${n(y + v)}A${a} ${b} ${turn} 1 1 ${n(x - u)} ${n(y - v)}z`; };
const turned = (deg, mid) => (...p) => { const t = deg * Math.PI / 180; return p.map(([k, ...v]) => { const o = []; for (let i = 0; i < v.length; i += 2) o.push(n(mid + v[i] * Math.cos(t) - v[i + 1] * Math.sin(t)), n(mid + v[i] * Math.sin(t) + v[i + 1] * Math.cos(t))); return k + o.join(" "); }).join(""); };
const box = (x, y, u, v) => [["M", x, y], ["L", u, y], ["L", u, v], ["L", x, v], ["Z"]];
const cover = (y, h) => `M5.5 ${y}c9.5-3 18.5-2 26.5 3 8-5 17-6 26.5-3v${h}c-9.5-3-18.5-2-26.5 3-8-5-17-6-26.5-3z`;
const pages = (y, h) => `M12 ${y}c8-2 14.5-1 20 4 5.5-5 12-6 20-4v${h}c-8-2-14.5-1-20 4-5.5-5-12-6-20-4z`;
const fold = (y, h) => ({ d: `M32 ${y + 4}c-2.5-2.5-5-3.5-7-4v${h}c2.5 .5 5 2 7 4z`, fill: C.creamDark });
const wool = L => { const P = L.concat(L.slice().reverse().map(([x, y]) => [64 - x, y])); return P.reduce((d, [x, y], i) => { if (!i) return `M${x} ${y}`; const r = n(Math.hypot(x - P[i - 1][0], y - P[i - 1][1]) * .56); return d + `A${r} ${r} 0 0 1 ${x} ${y}`; }, "") + "z"; };

/* a part: d its shape, fill, lit: what lies on it (light, shade), cut off at its line. bar: a thick line with a colour inside. plain: without the dark line */
const sword = turned(45, 33.2), horn = turned(-45, 33.2);
const ICONS = {
  stamp: [
    { d: round(5.5, 46, 53, 12.5, 4.5), fill: C.cream, lit: [{ d: "M0 55h64v6H0z", fill: C.creamDark }, { d: "M12.5 40h39v10.5a4 4 0 0 1-4 4h-31a4 4 0 0 1-4-4z", fill: C.red }] },
    { d: "M26 20h12c0 6 3 7 5 11H21c2-4 5-5 5-11z", fill: C.gold, lit: [{ d: "M35 18h10v16H37c1-5-2-8-2-16z", fill: C.goldDark }] },
    { d: oval(32, 14.3, 11, 9), fill: C.blue, lit: [{ d: "M41 3q5 12-10 21h20V3z", fill: C.blueDark }, { d: "M26 12.8q1.5-3.5 5.5-4", line: C.blueLight, w: 3.4 }] },
    { d: round(11, 31, 42, 14.5, 5), fill: C.blue, lit: [{ d: "M8 39.5h50v8H8z", fill: C.blueDark }, { d: "M17.5 36h10", line: C.blueLight, w: 3.2 }] }],
  where: [
    { d: cover(15.5, 36), fill: C.blue },
    { d: pages(10.5, 33), fill: C.cream, lit: [fold(10.5, 34)] },
    { bar: "M45.5 43.5L54 52.5", fill: C.gold, w: 13 },
    { d: oval(37, 32, 14.5), fill: C.gold, lit: [{ d: "M51 19q4 20-16 28h20z", fill: C.goldDark }] },
    { d: oval(37, 32, 9.6), fill: C.glass, w: 3, lit: [{ d: "M31 29h12M31 36h7", line: C.red, w: 4 }] }],
  showdown: [
    { d: sword(["M", 0, -35], ["L", 6.2, -27.5], ["L", 6.2, 11], ["L", -6.2, 11], ["L", -6.2, -27.5], ["Z"]), fill: C.glass, lit: [{ d: sword(...box(0, -40, 8, 14)), fill: C.blueLight }] },
    { d: sword(...box(-4.2, 16, 4.2, 27.5)), fill: C.red },
    { d: sword(...box(-12, 9.5, 12, 17)), fill: C.blue },
    { d: horn(["M", -4, -9], ["C", -4, -18, -8, -23, -13, -26], ["L", 13, -26], ["C", 8, -23, 4, -18, 4, -9], ["L", 4, 21], ["L", 7, 21], ["L", 7, 28], ["L", -7, 28], ["L", -7, 21], ["L", -4, 21], ["Z"]), fill: C.gold, lit: [{ d: horn(...box(1, -34, 14, 30)), fill: C.goldDark }] },
    { d: oval(14.8, 14.8, 13, 4.8, -45), fill: C.goldLight, w: 3.6 }],
  origin: [
    { bar: "M32 7.5v4.5M14.8 14l3.4 4.2M49.2 14L45.8 18.2", fill: C.gold, w: 9 },
    { d: "M16.5 36a15.5 15.5 0 0 1 31 0z", fill: C.gold, lit: [{ d: "M23 38a9 9 0 0 1 18 0z", fill: C.goldLight }] },
    { d: cover(32.5, 23), fill: C.blue },
    { d: pages(27, 22), fill: C.cream, lit: [fold(27, 23)] }],
  impostor: [
    ...[-1, 1].map(s => ({ d: oval(32 + s * 19, 26, 8.8, 5.8, s * 32), fill: C.cream })),
    { d: wool([[9.5, 59], [9.5, 48.5], [16, 40], [14.5, 29], [18, 17.5], [25.5, 9.5]]), fill: C.cream, lit: [{ d: "M48 2q9 34-20 62h36V2z", fill: C.creamDark }] },
    { d: oval(32, 28, 11.2, 11.8), fill: C.night },
    { d: "M23.6 24.7q6.3-1.5 7.1 4.5-5.8 2.7-7.1-4.5zM40.4 24.7q-6.3-1.5-7.1 4.5 5.8 2.7 7.1-4.5z", fill: C.gold, plain: true },
    { d: "M32 50l-10.5-5.2v10.4zM32 50l10.5-5.2v10.4z", fill: C.red, w: 3 }]
};

function svg(parts){
  const edge = `fill="${C.cream}" stroke="${C.cream}"`, whole = parts.filter(p => p.d && !p.plain).map(p => p.d).join("");
  let o = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${FRAME}" width="128" height="128" stroke-linejoin="round" stroke-linecap="round">`;
  o += `<path ${edge} stroke-width="${WIDTH + 2 * EDGE}" d="${whole}"/>`;
  parts.filter(p => p.bar).forEach(p => { o += `<path ${edge} stroke-width="${p.w + 2 * EDGE}" d="${p.bar}"/>`; });
  parts.forEach((p, i) => {
    if (p.bar){ o += [[LINE, p.w], [p.fill, p.w - 4.4]].map(([c, w]) => `<path fill="none" stroke="${c}" stroke-width="${n(w)}" d="${p.bar}"/>`).join(""); return; }
    if (p.plain){ o += `<path fill="${p.fill}" stroke="${p.fill}" stroke-width="1.6" d="${p.d}"/>`; return; }
    o += `<path fill="${p.fill}" d="${p.d}"/>`;
    if (p.lit) o += `<clipPath id="c${i}"><path d="${p.d}"/></clipPath><g clip-path="url(#c${i})">` + p.lit.map(q => q.line ? `<path fill="none" stroke="${q.line}" stroke-width="${q.w}" d="${q.d}"/>` : `<path fill="${q.fill}" d="${q.d}"/>`).join("") + "</g>";
    o += `<path fill="none" stroke="${LINE}" stroke-width="${p.w || WIDTH}" d="${p.d}"/>`;
  });
  return o + "</svg>\n";
}
const at = k => path.join(__dirname, "..", "assets", "icons", "icon-" + k + ".svg");
if (require.main === module){
  const stale = Object.keys(ICONS).filter(k => !fs.existsSync(at(k)) || fs.readFileSync(at(k), "utf8") !== svg(ICONS[k]));
  if (process.argv.includes("--check")){ if (stale.length) console.log("not as in tools/game-icons.js, run it: " + stale.join(", ")); process.exit(stale.length ? 1 : 0); }
  stale.forEach(k => fs.writeFileSync(at(k), svg(ICONS[k]))); console.log("written: " + (stale.join(", ") || "nothing, all as they are"));
}
module.exports = { ICONS, FRAME, COLOURS: Object.values(C).concat(LINE), svg };
