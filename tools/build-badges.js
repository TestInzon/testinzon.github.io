// Badge art for 13 Pages: achievements and Fast & Victorious titles, drawn as original SVG in the site's
// comic, glossy style (white sticker edge, ink outline, glossy rim,
// starburst + halftone face, coloured glyph with ink outline, gloss).
// Writes one SVG per badge plus preview sheets (light and dark).
"use strict";
const fs = require("fs");
const path = require("path");

const REPO = path.join(__dirname, "..");
const OUT = path.join(REPO, "badges");
const SHEET_DIR = process.argv.indexOf("--sheet") > -1 ? process.argv[process.argv.indexOf("--sheet") + 1] : null;
const INK = "#0F1729";

// ---------- colour helpers ----------
function hex(c){ c = c.replace("#", ""); return [0, 2, 4].map(function(i){ return parseInt(c.substr(i, 2), 16); }); }
function toHex(a){ return "#" + a.map(function(v){ v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? "0" : "") + v.toString(16); }).join(""); }
function mix(a, b, t){ const A = hex(a), B = hex(b); return toHex(A.map(function(v, i){ return v + (B[i] - v) * t; })); }
const light = function(c, t){ return mix(c, "#ffffff", t); };
const dark = function(c, t){ return mix(c, "#000000", t); };

// ---------- shape helpers ----------
function starPts(cx, cy, R, r, n){
  const pts = [];
  for (let i = 0; i < n * 2; i++){
    const rad = i % 2 ? r : R, a = -Math.PI / 2 + i * Math.PI / n;
    pts.push((cx + rad * Math.cos(a)).toFixed(1) + "," + (cy + rad * Math.sin(a)).toFixed(1));
  }
  return pts.join(" ");
}
function sparkle(cx, cy, R, fill){
  return '<path d="M' + cx + ' ' + (cy - R) + ' Q' + cx + ' ' + cy + ' ' + (cx + R) + ' ' + cy + ' Q' + cx + ' ' + cy + ' ' + cx + ' ' + (cy + R) +
    ' Q' + cx + ' ' + cy + ' ' + (cx - R) + ' ' + cy + ' Q' + cx + ' ' + cy + ' ' + cx + ' ' + (cy - R) + 'Z" fill="' + (fill || "#fff") + '" stroke="' + INK + '" stroke-width="1.6"/>';
}
// Tiny stroked digit font (box 6 x 10) so the tier numbers need no web font.
const DIGITS = {
  "0": "M3 0 C7 0 7 10 3 10 C-1 10 -1 0 3 0 Z",
  "1": "M1.2 2 L3.4 0 L3.4 10",
  "5": "M5.8 0 L1 0 L0.6 4.6 C2 3.6 6 3.4 6 7 C6 10.6 1.6 10.6 0 9.2",
  "K": "M0.4 0 L0.4 10 M5.8 0 L0.8 5.6 M2.4 4 L6 10"
};
function digits(label, cx, cy, h){
  const s = h / 10, adv = 9;
  const w = (label.length * adv - 3) * s;
  let x0 = cx - w / 2, d = "";
  label.split("").forEach(function(ch, i){
    d += '<path transform="translate(' + (x0 + i * adv * s).toFixed(2) + ' ' + (cy - h / 2).toFixed(2) + ') scale(' + s.toFixed(3) + ')" d="' + DIGITS[ch] + '"/>';
  });
  return '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
    '<g stroke="' + INK + '" stroke-width="' + (5.2 / s).toFixed(2) + '">' + d + '</g>' +
    '<g stroke="#fff" stroke-width="' + (2.6 / s).toFixed(2) + '">' + d + '</g></g>';
}
// Open book used by the word-count tiers and the heart badge.
function book(cx, cy, s, page){
  const p = page || "#FFFFFF";
  return '<g transform="translate(' + cx + ' ' + cy + ') scale(' + s + ')">' +
    '<path d="M0 -6 C-10 -12 -24 -12 -32 -8 L-32 26 C-24 22 -10 22 0 28 Z" fill="' + p + '"/>' +
    '<path d="M0 -6 C10 -12 24 -12 32 -8 L32 26 C24 22 10 22 0 28 Z" fill="' + light(p === "#FFFFFF" ? "#E8EEF9" : p, 0) + '"/>' +
    '<path d="M-26 0 C-18 -3 -10 -3 -5 0 M-26 8 C-18 5 -10 5 -5 8 M-26 16 C-18 13 -10 13 -5 16 M5 0 C10 -3 18 -3 26 0 M5 8 C10 5 18 5 26 8 M5 16 C10 13 18 13 26 16" fill="none" stroke-width="2"/>' +
    '</g>';
}

// ---------- the glyphs (drawn in a 128 x 128 badge, centre 64,64) ----------
// Every glyph sits inside <g stroke=INK stroke-width=3 stroke-linejoin=round>.
const G = {};
G.perfect = function(id){ // Perfect scroll!: open scroll crowned with a gem
  return '<rect x="38" y="62" width="52" height="28" rx="3" fill="#FFF1C9"/>' +
    '<path d="M46 70 H82 M46 77 H82 M46 84 H72" stroke-width="2"/>' +
    '<rect x="30" y="58" width="12" height="36" rx="6" fill="#F2C97D"/>' +
    '<rect x="86" y="58" width="12" height="36" rx="6" fill="#F2C97D"/>' +
    '<polygon points="50,40 57,30 71,30 78,40 64,58" fill="#5FD4FF"/>' +
    '<polygon points="57,30 64,40 71,30" fill="#B9F0FF" stroke-width="1.8"/>' +
    '<path d="M50 40 H78 M64 40 L64 58" stroke-width="1.8"/>' +
    sparkle(90, 34, 7) + sparkle(36, 42, 5);
};
G.noAddSubtract = function(){ // Does not add or subtract!: bullseye, arrow dead centre
  return '<circle cx="60" cy="68" r="30" fill="#FF4D5E"/><circle cx="60" cy="68" r="21" fill="#fff"/>' +
    '<circle cx="60" cy="68" r="12" fill="#FF4D5E"/><circle cx="60" cy="68" r="4.5" fill="#fff"/>' +
    '<path d="M61 67 L92 36" stroke-width="7"/><path d="M61 67 L92 36" stroke="#C98A3A" stroke-width="3"/>' +
    '<polygon points="86,32 98,26 94,40" fill="#FFD23F"/><polygon points="90,30 96,22 102,30 96,36" fill="#FF8A1F" stroke-width="2"/>' +
    '<polygon points="58,70 66,58 70,66" fill="#9AA5B8"/>';
};
G.haste = function(){ // Eats in haste!: lightning bolt with speed lines
  return '<path d="M24 52 H38 M20 64 H36 M24 76 H38" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>' +
    '<path d="M72 22 L42 68 L60 68 L50 106 L90 54 L70 54 L82 22 Z" fill="#FFD23F"/>' +
    '<path d="M72 30 L52 62 L62 62" fill="none" stroke="#FFF6B8" stroke-width="3" stroke-linecap="round"/>';
};
G.tongue = function(){ // Tongue of fire!: a flame
  return '<path d="M64 106 C40 106 31 86 37 70 C41 60 50 56 50 42 C58 48 61 56 61 62 C65 50 71 38 68 22 C83 36 97 56 91 80 C87 96 77 106 64 106 Z" fill="#FF7A1A"/>' +
    '<path d="M64 102 C52 102 47 92 51 83 C54 77 60 75 60 66 C67 72 74 79 74 88 C74 96 71 102 64 102 Z" fill="#FFD23F"/>' +
    '<path d="M64 99 C59 99 57 94 59 90 C61 87 63 86 63 82 C67 86 69 89 69 93 C69 96 67 99 64 99 Z" fill="#FFF6C2" stroke-width="1.6"/>' +
    sparkle(92, 32, 6) + sparkle(32, 40, 4.5, "#FFE08A");
};
G.star = function(){ // Shining like a star!
  return '<polygon points="' + starPts(64, 66, 36, 15, 5) + '" fill="#FFD23F"/>' +
    '<polygon points="' + starPts(64, 66, 22, 9.5, 5) + '" fill="#FFF3A6" stroke="none"/>' +
    sparkle(96, 34, 8) + sparkle(30, 96, 6) + sparkle(98, 92, 4.5);
};
G.growing = function(id){ // Growing in the Word!: a sprout
  return '<g clip-path="url(#' + id + '-disc)"><path d="M6 104 Q64 80 122 104 L122 124 L6 124 Z" fill="#9C6234"/></g>' +
    '<path d="M64 92 C64 80 63 70 64 58" fill="none" stroke-width="9" stroke-linecap="round"/>' +
    '<path d="M64 92 C64 80 63 70 64 58" fill="none" stroke="#3CCB5A" stroke-width="4.5" stroke-linecap="round"/>' +
    '<path d="M63 70 C50 70 38 62 36 48 C50 46 61 54 63 70 Z" fill="#4CD964"/>' +
    '<path d="M65 62 C68 46 80 36 96 38 C94 54 82 63 65 62 Z" fill="#62E47A"/>' +
    '<path d="M44 52 C50 56 56 62 61 68 M90 42 C82 48 74 54 67 60" fill="none" stroke-width="1.8"/>' +
    sparkle(42, 38, 5);
};
function grapes(cx, cy, s){
  const rows = [[-18, -6, 6, 18], [-12, 0, 12], [-6, 6], [0]];
  let out = '<g transform="translate(' + cx + ' ' + cy + ') scale(' + s + ')">' +
    '<path d="M0 -12 L0 -26" fill="none" stroke-width="3.5"/>' +
    '<path d="M2 -20 C10 -32 26 -32 30 -22 C22 -14 10 -14 2 -20 Z" fill="#4CD964"/>';
  rows.forEach(function(r, ri){ r.forEach(function(x){
    out += '<circle cx="' + x + '" cy="' + (ri * 12 - 4) + '" r="7.5" fill="#8E4DFF"/>' +
      '<circle cx="' + (x - 2.5) + '" cy="' + (ri * 12 - 6.5) + '" r="2" fill="#E3D1FF" stroke="none"/>';
  }); });
  return out + "</g>";
}
G.fruit = function(){ // Bearing fruit!: a grape bunch
  return grapes(64, 56, 1.25) + sparkle(32, 84, 4.5);
};
G.race = function(id){ // Finished the race!: chequered flag; the checks bend with the wave
  // One function shapes the flag, its outline and every check, so the
  // pattern fills the flag edge to edge; the clip is a safety net and sits
  // on a group with no transform (a transform there moves the clip too).
  const X0 = 44, W = 54, Y0 = 28, H = 36, COLS = 6, ROWS = 4;
  function pt(u, v){ return [X0 + W * u, Y0 + H * v - 5 * Math.sin(2 * Math.PI * u) * (1 - 0.25 * v)]; }
  function edge(u0, v0, u1, v1, n){ const o = []; for (let k = 0; k <= n; k++){ const t = k / n; o.push(pt(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t)); } return o; }
  function poly(ptsArr){ return "M" + ptsArr.map(function(p){ return p[0].toFixed(2) + " " + p[1].toFixed(2); }).join(" L") + " Z"; }
  const outline = poly([].concat(edge(0, 0, 1, 0, 24), edge(1, 0, 1, 1, 8).slice(1), edge(1, 1, 0, 1, 24).slice(1), edge(0, 1, 0, 0, 8).slice(1, -1)));
  let cells = "";
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++){
    if ((i + j) % 2) continue;
    const u0 = i / COLS, u1 = (i + 1) / COLS, v0 = j / ROWS, v1 = (j + 1) / ROWS;
    cells += '<path d="' + poly([].concat(edge(u0, v0, u1, v0, 4), edge(u1, v0, u1, v1, 2).slice(1), edge(u1, v1, u0, v1, 4).slice(1), edge(u0, v1, u0, v0, 2).slice(1, -1))) + '"/>';
  }
  return '<clipPath id="' + id + '-flag"><path d="' + outline + '"/></clipPath>' +
    '<path d="' + outline + '" fill="#fff"/>' +
    '<g data-k="1" data-pattern="1" clip-path="url(#' + id + '-flag)" fill="' + INK + '" stroke="none">' + cells + "</g>" +
    '<path data-under="1" d="' + outline + '" fill="none"/>' +
    '<rect data-k="1" x="37" y="24" width="7" height="80" rx="3.5" fill="#B9C3D3"/>' +
    '<circle cx="40.5" cy="23" r="5" fill="#FFD23F"/>' +
    '<path d="M24 92 H32 M22 82 H32" stroke="#fff" stroke-width="3" stroke-linecap="round"/>';
};
G.diligent = function(){ // Diligent as the ant!: an ant carrying a crumb
  return '<path d="M80 58 C78 50 74 44 70 42 M86 58 C88 50 92 46 96 44" fill="none" stroke-width="2.4"/>' +
    '<path d="M58 76 L50 92 M66 76 L66 94 M72 74 L82 90 M58 76 L46 66 M66 74 L62 62" fill="none" stroke-width="3" stroke-linecap="round"/>' +
    '<ellipse cx="42" cy="74" rx="15" ry="11" fill="#8A3324"/>' +
    '<ellipse cx="63" cy="73" rx="8" ry="6.5" fill="#9E3D2A"/>' +
    '<circle cx="82" cy="66" r="10" fill="#A8432E"/>' +
    '<circle cx="85" cy="64" r="3.4" fill="#fff" stroke-width="1.6"/><circle cx="86" cy="64" r="1.5" fill="' + INK + '" stroke="none"/>' +
    '<path d="M84 71 Q87 73 90 70" fill="none" stroke-width="1.8" stroke-linecap="round"/>' +
    '<ellipse cx="38" cy="70" rx="5" ry="3" fill="#C8604A" stroke="none"/>' +
    '<path data-k="1" d="M30 60 C30 52 40 46 50 48 C60 50 64 56 62 62 C56 66 36 68 30 60 Z" fill="#FFCB6B"/>' +
    '<path d="M38 55 L42 54 M48 52 L51 53 M44 60 L48 59" stroke-width="1.8" stroke-linecap="round"/>';
};
G.rooted = function(){ // Rooted and built up!: a sunflower, both leaves in full view
  // Head high (centre 64,47), petals reach 25.5, so the lowest petal tip
  // sits near y 72; the leaves start below that and stay inside the face.
  const cx = 64, cy = 49;
  let petals = "";
  for (let i = 0; i < 12; i++) petals += '<ellipse cx="' + cx + '" cy="' + (cy - 16) + '" rx="5.6" ry="9.2" fill="#FFC61A" transform="rotate(' + (i * 30) + ' ' + cx + ' ' + cy + ')"/>';
  let seeds = "";
  [[-4, -3], [3, -5], [5, 2], [-2, 4], [-6, 2], [1, -1]].forEach(function(p){ seeds += '<circle cx="' + (cx + p[0]) + '" cy="' + (cy + p[1]) + '" r="1.5" fill="#E8A657" stroke="none"/>'; });
  return '<path data-under="1" d="M64 60 C64 72 63 88 64 102" fill="none" stroke-width="8" stroke-linecap="round"/>' +
    '<path d="M64 60 C64 72 63 88 64 102" fill="none" stroke="#3CCB5A" stroke-width="4" stroke-linecap="round"/>' +
    '<path data-k="1" d="M63 96 C52 98 40 92 36 82 C48 78 58 84 63 96 Z" fill="#4CD964"/>' +
    '<path data-k="1" d="M65 90 C74 90 86 86 92 78 C82 74 70 78 65 90 Z" fill="#62E47A"/>' +
    '<path d="M42 84 C50 86 57 90 61 94 M86 80 C78 82 71 85 67 88" fill="none" stroke-width="1.8"/>' +
    petals + '<circle data-k="1" cx="' + cx + '" cy="' + cy + '" r="11" fill="#7A4420"/>' + seeds;
};
G.sowed = function(){ // Sowed in tears!: wheat ears with a tear
  function ear(x1, y1, x2, y2){
    let o = '<path d="M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2 + '" fill="none" stroke-width="3" stroke-linecap="round"/>';
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) * 180 / Math.PI;
    const nx = -dy / len, ny = dx / len;
    for (let i = 0; i < 3; i++){
      const t = 0.56 + i * 0.13, px = x1 + dx * t, py = y1 + dy * t;
      [-1, 1].forEach(function(side){
        const gx = px + nx * 4.2 * side, gy = py + ny * 4.2 * side;
        o += '<ellipse cx="' + gx.toFixed(1) + '" cy="' + gy.toFixed(1) + '" rx="3.2" ry="5.6" fill="#F7C64B" transform="rotate(' + (ang + 90 + 28 * side).toFixed(1) + ' ' + gx.toFixed(1) + ' ' + gy.toFixed(1) + ')"/>';
      });
    }
    const tx = x1 + dx * 0.99, ty = y1 + dy * 0.99;
    return o + '<ellipse cx="' + tx.toFixed(1) + '" cy="' + ty.toFixed(1) + '" rx="3" ry="5.4" fill="#F7C64B" transform="rotate(' + (ang + 90).toFixed(1) + ' ' + tx.toFixed(1) + ' ' + ty.toFixed(1) + ')"/>';
  }
  return ear(56, 100, 32, 48) + ear(70, 100, 92, 48) + ear(62, 100, 62, 32) +
    '<path d="M50.4 88 C56 84.5 69 84.5 75.2 88" fill="none" stroke-width="3"/>' +
    '<path data-k="1" d="M79 29 C83 36 86 40 86 44 A7 7 0 0 1 72 44 C72 40 75 36 79 29 Z" fill="#6FD3FF"/>' +
    '<ellipse cx="76.5" cy="42" rx="1.6" ry="2.8" fill="#E4F7FF" stroke="none"/>';
};
G.seed = function(id){ // Planted a seed!: a seed dropping into soil
  return '<g clip-path="url(#' + id + '-disc)"><path d="M6 102 Q64 78 122 102 L122 124 L6 124 Z" fill="#9C6234"/></g>' +
    '<ellipse cx="64" cy="90" rx="14" ry="5" fill="#5B3418"/>' +
    '<path d="M64 36 C75 47 77 58 73 66 C70 72 58 72 55 66 C51 58 53 47 64 36 Z" fill="#C98545"/>' +
    '<path d="M64 44 C66 52 66 60 63 66" fill="none" stroke-width="2"/>' +
    '<path d="M44 40 V52 M84 40 V52 M48 26 V34 M80 26 V34" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
    sparkle(92, 74, 5) + sparkle(36, 74, 4);
};
G.pressed = function(){ // Pressed on!: forward chevrons, pressing toward the goal
  return '<path d="M20 52 H30 M16 64 H28 M20 76 H30" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>' +
    '<path d="M34 38 L60 64 L34 90 L48 90 L74 64 L48 38 Z" fill="#FF8A1F"/>' +
    '<path d="M58 38 L84 64 L58 90 L72 90 L98 64 L72 38 Z" fill="#FFD23F"/>' +
    sparkle(98, 34, 5.5);
};
G.firstLight = function(id){ // First light!: sunrise over the hills
  let rays = "";
  for (let i = 1; i < 8; i++){ const a = 180 + i * 22.5; rays += '<rect x="61" y="36" width="6" height="14" rx="3" fill="#FFE27A" transform="rotate(' + (a - 90 - 180 + 0) + ' 64 80)"/>'; }
  return '<g clip-path="url(#' + id + '-disc)">' + rays +
    '<circle cx="64" cy="80" r="20" fill="#FFC93C"/>' +
    '<path d="M18 84 Q42 72 64 82 Q86 92 110 78 L110 112 L18 112 Z" fill="#3E5BD8"/>' +
    '<path d="M18 96 Q46 86 70 96 Q90 104 110 94 L110 112 L18 112 Z" fill="#2A3FA8"/></g>' +
    sparkle(92, 36, 7) + sparkle(36, 42, 4.5);
};
function wordsGlyph(label){
  return function(){
    return book(64, 52, 1.05) +
      '<path d="M22 82 H106 L100 94 L106 106 H22 L28 94 Z" fill="#E8384F"/>' + digits(label, 64, 94, 13);
  };
}
G.firstChapter = function(){ // Firstfruits!: a basket of firstfruits
  return grapes(46, 54, 0.72) +
    '<circle cx="88" cy="62" r="8.5" fill="#7DD957"/>' +
    '<circle cx="70" cy="57" r="11" fill="#E8384F"/><path d="M66 46 L68 42 L70 46 L72 42 L74 46" fill="none" stroke-width="2"/>' +
    '<ellipse cx="66.5" cy="53" rx="2.6" ry="3.6" fill="#FF8C9B" stroke="none"/>' +
    '<path d="M38 76 H90 L82 102 H46 Z" fill="#C77D3A"/>' +
    '<path d="M42 86 H86 M44 94 H84 M56 76 L54 102 M72 76 L74 102" fill="none" stroke-width="2"/>' +
    '<rect x="34" y="70" width="60" height="9" rx="4.5" fill="#E09A55"/>';
};
G.letters = function(){ // 12 blessings!: a gift box
  return '<rect x="38" y="62" width="52" height="40" rx="3" fill="#FF4D6D"/>' +
    '<rect x="34" y="52" width="60" height="13" rx="3" fill="#FF7A90"/>' +
    '<rect x="60" y="52" width="8" height="50" fill="#FFD23F"/>' +
    '<path d="M64 52 C54 38 40 40 44 48 C46 54 58 54 64 52 Z" fill="#FFD23F"/>' +
    '<path d="M64 52 C74 38 88 40 84 48 C82 54 70 54 64 52 Z" fill="#FFD23F"/>' +
    '<circle cx="64" cy="52" r="4" fill="#FFB800"/>' +
    sparkle(96, 32, 7) + sparkle(30, 36, 5) + sparkle(100, 92, 4);
};
G.blackout = function(){ // Hidden in my heart!: the Word inside a heart
  return '<path d="M64 104 C40 88 28 72 28 57 C28 44 38 36 49 36 C56 36 61 40 64 46 C67 40 72 36 79 36 C90 36 100 44 100 57 C100 72 88 88 64 104 Z" fill="#FF4D6D"/>' +
    '<path d="M38 52 C38 46 42 42 48 42" fill="none" stroke="#FFC2CD" stroke-width="3.5" stroke-linecap="round"/>' +
    book(64, 64, 0.62) + sparkle(92, 36, 5.5);
};
G.allChapters = function(){ // Rv 22:18-19!: the whole book, sealed
  return '<rect x="34" y="48" width="60" height="34" rx="4" fill="#FFF1C9"/>' +
    '<path d="M42 58 H86 M42 66 H86 M42 74 H70" stroke-width="2"/>' +
    '<ellipse cx="34" cy="65" rx="7" ry="19" fill="#F2C97D"/><ellipse cx="94" cy="65" rx="7" ry="19" fill="#F2C97D"/>' +
    '<ellipse cx="94" cy="65" rx="3" ry="9" fill="#D9A55A" stroke-width="2"/>' +
    '<path d="M58 46 H70 V96 L64 90 L58 96 Z" fill="#E8384F"/>' +
    '<circle cx="64" cy="78" r="12" fill="#C81E3A"/>' +
    '<polygon points="' + starPts(64, 78, 7, 3, 5) + '" fill="#FF8A9A" stroke-width="1.6"/>' +
    sparkle(98, 32, 6) + sparkle(30, 96, 4.5);
};
G.secondTranslation = function(id){ // 또 다른 방언!: the globe with two speech bubbles
  return '<clipPath id="' + id + '-globe"><circle cx="62" cy="76" r="24"/></clipPath>' +
    '<circle cx="62" cy="76" r="24" fill="#3BA7FF"/>' +
    '<g data-under="1" clip-path="url(#' + id + '-globe)" fill="#4CD964" stroke-width="2"><path d="M40 62 C48 56 56 60 58 68 C60 76 52 80 50 88 C44 90 36 82 40 62 Z"/><path d="M66 54 C76 54 86 62 84 70 C78 72 72 68 68 74 C62 70 62 60 66 54 Z"/><path d="M68 88 C74 84 84 86 86 92 C80 100 70 100 66 96 Z"/></g>' +
    '<path data-under="1" d="M38 76 H86 M62 52 C49 64 49 88 62 100 M62 52 C75 64 75 88 62 100" fill="none" stroke-width="1.8"/>' +
    '<circle data-under="1" cx="62" cy="76" r="24" fill="none"/>' +
    '<path data-k="1" d="M74 34 H92 A5 5 0 0 1 97 39 V48 A5 5 0 0 1 92 53 H84 L78 59 L79 53 H74 A5 5 0 0 1 69 48 V39 A5 5 0 0 1 74 34 Z" fill="#fff"/>' +
    '<circle cx="77" cy="43.5" r="2.3" fill="' + INK + '" stroke="none"/><circle cx="83" cy="43.5" r="2.3" fill="' + INK + '" stroke="none"/><circle cx="89" cy="43.5" r="2.3" fill="' + INK + '" stroke="none"/>' +
    '<path data-k="1" d="M35 38 H53 A5 5 0 0 1 58 43 V50 A5 5 0 0 1 53 55 H46 L41 60 L42 55 H35 A5 5 0 0 1 30 50 V43 A5 5 0 0 1 35 38 Z" fill="#FFF2B3"/>' +
    '<path d="M36 46.5 H52" stroke-width="2.4" stroke-linecap="round"/>';
};
G.key = function(){ // Kept my word!: a golden key
  return '<g transform="rotate(-38 64 64)">' +
    '<path fill-rule="evenodd" d="M36 50 A14 14 0 1 1 36 78 A14 14 0 1 1 36 50 Z M36 58 A6 6 0 1 0 36 70 A6 6 0 1 0 36 58 Z" fill="#FFC83D"/>' +
    '<rect x="49" y="60" width="50" height="8" rx="3" fill="#FFC83D"/>' +
    '<path d="M84 68 V78 H90 V68 M93 68 V82 H99 V68" fill="#FFC83D"/>' +
    '<path d="M52 62 H94" stroke="#FFF0B3" stroke-width="2" stroke-linecap="round"/></g>' +
    sparkle(96, 32, 7) + sparkle(32, 96, 5) + sparkle(30, 34, 4);
};

// ---------- the badge frame ----------
const RIMS = {
  showdown: ["#FFE27A", "#D99000"], origin: ["#7CC0FF", "#0A5BD3"], goal: ["#6BF0C8", "#0E8F6E"],
  bronze: ["#F2B989", "#9C5524"], silver: ["#F4F7FB", "#8794A8"], gold: ["#FFE27A", "#C98A00"], diamond: ["#C8F6FF", "#1E9BD7"]
};
function badgeSVG(id, glyphFn, disc, rim, size, fit){
  fit = fit || {};
  const fs_ = fit.s || 1, fdx = fit.dx || 0, fdy = fit.dy || 0;
  const fitT = (fs_ !== 1 || fdx || fdy) ? ' transform="translate(' + (64 + fdx) + ' ' + (64 + fdy) + ') scale(' + fs_ + ') translate(-64 -64)"' : '';
  const r = RIMS[rim];
  let rays = "";
  for (let i = 0; i < 16; i++) rays += '<polygon points="64,64 ' + (64 + 60 * Math.cos((i * 22.5 - 4) * Math.PI / 180)).toFixed(1) + ',' + (64 + 60 * Math.sin((i * 22.5 - 4) * Math.PI / 180)).toFixed(1) + ' ' + (64 + 60 * Math.cos((i * 22.5 + 4) * Math.PI / 180)).toFixed(1) + ',' + (64 + 60 * Math.sin((i * 22.5 + 4) * Math.PI / 180)).toFixed(1) + '"/>';
  const s = size || 128;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="' + s + '" height="' + s + '">' +
    '<defs>' +
    '<linearGradient id="' + id + '-rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + r[0] + '"/><stop offset="1" stop-color="' + r[1] + '"/></linearGradient>' +
    '<radialGradient id="' + id + '-face" cx="0.42" cy="0.36" r="0.75"><stop offset="0" stop-color="' + light(disc, 0.35) + '"/><stop offset="0.6" stop-color="' + disc + '"/><stop offset="1" stop-color="' + dark(disc, 0.25) + '"/></radialGradient>' +
    '<pattern id="' + id + '-dots" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.2" fill="#000"/></pattern>' +
    '<clipPath id="' + id + '-disc"><circle cx="64" cy="64" r="44"/></clipPath>' +
    '</defs>' +
    '<circle cx="66" cy="67" r="61" fill="#0F1729" opacity=".28"/>' +       // hard comic shadow
    '<circle cx="64" cy="64" r="61" fill="#fff"/>' +                        // sticker edge
    '<circle cx="64" cy="64" r="56" fill="' + INK + '"/>' +                  // ink ring
    '<circle cx="64" cy="64" r="52.5" fill="url(#' + id + '-rim)"/>' +       // glossy rim
    '<path d="M22 50 A44 44 0 0 1 106 50" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.5" stroke-linecap="round"/>' +
    '<circle cx="64" cy="64" r="46.5" fill="' + INK + '"/>' +
    '<circle cx="64" cy="64" r="44" fill="url(#' + id + '-face)"/>' +
    '<g clip-path="url(#' + id + '-disc)">' +
      '<g fill="#fff" opacity=".13">' + rays + '</g>' +
      '<rect x="0" y="70" width="128" height="60" fill="url(#' + id + '-dots)" opacity=".16"/>' +
    '</g>' +
    // The shine lies on the face only, under the drawing, so no outline turns grey.
    '<g clip-path="url(#' + id + '-disc)"><ellipse cx="50" cy="34" rx="30" ry="14" fill="#fff" opacity=".22" transform="rotate(-18 50 34)"/></g>' +
    '<g stroke="' + INK + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"' + fitT + '>' + glyphFn(id) + '</g>' +
    '</svg>';
}

// ---------- the set ----------
// key = the art's id; used = which achievements / titles it serves.
const SET = [
  { key: "perfect",       name: "Perfect scroll!",           glyph: G.perfect,       disc: "#2B5BD7", rim: "showdown", used: "showdown_perfect · title" },
  { key: "noAddSubtract", name: "Does not add or subtract!", glyph: G.noAddSubtract, disc: "#2E3A8C", rim: "showdown", fit: { s: 0.86, dy: 2 }, used: "showdown_noAddSubtract · title" },
  { key: "haste",         name: "Eats in haste!",            glyph: G.haste,         disc: "#6A3DE8", rim: "showdown", fit: { s: 0.93 }, used: "showdown_haste · title" },
  { key: "tongue",        name: "Tongue of fire!",           glyph: G.tongue,        disc: "#26306B", rim: "showdown", fit: { s: 0.92, dy: 2 }, used: "showdown_tongue · title" },
  { key: "star",          name: "Shining like a star!",      glyph: G.star,          disc: "#1E66F5", rim: "showdown", fit: { s: 0.88 }, used: "showdown_star · title" },
  { key: "growing",       name: "Growing in the Word!",      glyph: G.growing,       disc: "#5CC4F5", rim: "showdown", used: "showdown_growing · title" },
  { key: "fruit",         name: "Bearing fruit!",            glyph: G.fruit,         disc: "#FFD98A", rim: "showdown", fit: { s: 0.86, dx: -2, dy: 4 }, used: "showdown_fruit · title" },
  { key: "race",          name: "Finished the race!",        glyph: G.race,          disc: "#FF4D4D", rim: "showdown", fit: { s: 0.86, dx: 2 }, used: "showdown_race · title" },
  { key: "diligent",      name: "Diligent as the ant!",      glyph: G.diligent,      disc: "#7ED957", rim: "showdown", used: "showdown_diligent · title" },
  { key: "rooted",        name: "Rooted and built up!",      glyph: G.rooted,        disc: "#2F8BFF", rim: "showdown", used: "showdown_rooted · title" },
  { key: "sowed",         name: "Sowed in tears!",           glyph: G.sowed,         disc: "#1FA89A", rim: "showdown", used: "showdown_sowed · title" },
  { key: "seed",          name: "Planted a seed!",           glyph: G.seed,          disc: "#7FCB5A", rim: "showdown", used: "showdown_seed · title" },
  { key: "pressed",       name: "Pressed on!",               glyph: G.pressed,       disc: "#1D3F9E", rim: "showdown", fit: { s: 0.88, dx: 2 }, used: "showdown_pressed · title" },
  { key: "first_light",   name: "First light!",              glyph: G.firstLight,    disc: "#FF9A6B", rim: "origin",   used: "origin_first_light" },
  { key: "words_100",     name: "Every word counts! (100)",  glyph: wordsGlyph("100"), disc: "#2B5BD7", rim: "bronze", used: "origin_words_100" },
  { key: "words_500",     name: "Every word counts! (500)",  glyph: wordsGlyph("500"), disc: "#2B5BD7", rim: "silver", used: "origin_words_500" },
  { key: "words_1000",    name: "Every word counts! (1,000)", glyph: wordsGlyph("1000"), disc: "#2B5BD7", rim: "gold",   used: "origin_words_1000" },
  { key: "words_5000",    name: "Every word counts! (5,000)", glyph: wordsGlyph("5000"), disc: "#2B5BD7", rim: "diamond", used: "origin_words_5000" },
  { key: "first_chapter", name: "Firstfruits!",              glyph: G.firstChapter,  disc: "#FFE2A3", rim: "origin",   used: "origin_first_chapter" },
  { key: "letters",       name: "12 blessings!",             glyph: G.letters,       disc: "#7B61FF", rim: "origin",   fit: { s: 0.9 }, used: "origin_letters" },
  { key: "blackout",      name: "Hidden in my heart!",       glyph: G.blackout,      disc: "#3A2A7A", rim: "origin",   fit: { s: 0.9 }, used: "origin_blackout" },
  { key: "all_chapters",  name: "Rv 22:18-19!",              glyph: G.allChapters,   disc: "#3B3F9A", rim: "origin",   fit: { s: 0.9 }, used: "origin_all_chapters" },
  { key: "second_translation", name: "또 다른 방언!",          glyph: G.secondTranslation, disc: "#FFD15C", rim: "origin", used: "origin_second_translation" },
  { key: "goal_kept",     name: "Kept my word!",             glyph: G.key,           disc: "#6C3FD9", rim: "goal",     fit: { s: 0.86 }, used: "goal_kept" }
];

// ---------- write ----------
// node tools/build-badges.js            writes badges/<key>.svg
// node tools/build-badges.js --check    fails if a committed badge is stale
// node tools/build-badges.js --sheet D  also writes preview sheets into D
// BADGE_AUDIT=f.json node tools/build-badges.js  exports for tools/audit-badges.py
function inner(svg){ return svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, ""); }
function sheet(mode){
  const bg = mode === "dark" ? "#0B1220" : "#F4F7FC", fg = mode === "dark" ? "#E8EEF9" : "#0F1729", sub = mode === "dark" ? "#93A3BC" : "#5A6B85";
  const panel = mode === "dark" ? "#111A2E" : "#FFFFFF";
  const cols = 6, cell = 200, top = 96, W = cols * cell + 40;
  const rows = Math.ceil(SET.length / cols);
  const H = top + rows * 196 + 400;
  let o = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" font-family="Inter, WenQuanYi Zen Hei, sans-serif"><rect width="100%" height="100%" fill="' + bg + '"/>' +
    '<text x="24" y="44" font-size="26" font-weight="800" fill="' + fg + '">13 Pages badge art — preview (' + mode + ')</text>';
  SET.forEach(function(b, i){
    const x = 20 + (i % cols) * cell, y = top + Math.floor(i / cols) * 196;
    o += '<rect x="' + (x + 4) + '" y="' + y + '" width="' + (cell - 8) + '" height="186" rx="16" fill="' + panel + '"/>' +
      '<svg x="' + (x + 36) + '" y="' + (y + 10) + '" width="128" height="128" viewBox="0 0 128 128">' + inner(badgeSVG("s" + mode + i, b.glyph, b.disc, b.rim, 128, b.fit)) + '</svg>' +
      '<text x="' + (x + cell / 2) + '" y="' + (y + 158) + '" font-size="13" font-weight="700" fill="' + fg + '" text-anchor="middle"' + (/[가-힣]/.test(b.name) ? ' font-family="WenQuanYi Zen Hei"' : '') + '>' + b.name.replace("&", "&amp;") + '</text>';
  });
  return o + "</svg>";
}
if (require.main === module && !process.env.BADGE_AUDIT){
  const check = process.argv.indexOf("--check") > -1;
  let stale = [];
  if (!check) fs.mkdirSync(OUT, { recursive: true });
  SET.forEach(function(b){
    const want = badgeSVG(b.key, b.glyph, b.disc, b.rim, 128, b.fit) + "\n", file = path.join(OUT, b.key + ".svg");
    if (check){ if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== want) stale.push(b.key); }
    else fs.writeFileSync(file, want);
  });
  if (check){ if (stale.length){ console.log("stale badges (run node tools/build-badges.js): " + stale.join(", ")); process.exit(1); } process.exit(0); }
  if (SHEET_DIR){ ["light", "dark"].forEach(function(m){ fs.writeFileSync(path.join(SHEET_DIR, "preview-" + m + ".svg"), sheet(m)); }); }
  console.log("wrote " + SET.length + " badges to badges/");
}
module.exports = { SET: SET.map(function(b){ return { key: b.key, name: b.name, used: b.used }; }) };

// Audit export: each badge's frame with a placeholder for the glyph, so a
// checker can remove one glyph part at a time and see what it covers.
if (process.env.BADGE_AUDIT){
  const list = SET.map(function(b){
    return { key: b.key, glyph: b.glyph(b.key), frame: badgeSVG(b.key, function(){ return "@@GLYPH@@"; }, b.disc, b.rim, 128, b.fit), fit: b.fit || null };
  });
  fs.writeFileSync(process.env.BADGE_AUDIT, JSON.stringify(list));
}
