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
G.tracks = function(id){ // On sea and on land!: one road from the shore up to the flag on the mountain
  const road = "M52 114 C62 104 92 106 93 94 C94 83 60 86 60 76 C60 67 77 69 77 61";
  return '<g clip-path="url(#' + id + '-disc)">' +
    '<path d="M46 78 L77 41 L108 78 Z" fill="#3FAE5F"/><path d="M65.3 55 L77 41 L88.7 55 L82.5 52 L77 57 L71.5 52 Z" fill="#fff" stroke-width="2.4"/>' +
    '<path d="M8 74 H120 V120 H8 Z" fill="#7FD65C"/>' +
    '<path d="M8 66 C22 60 32 67 42 70 C55 75 52 88 44 95 C38 101 38 110 42 120 H8 Z" fill="#23B5E8"/><path d="M27 77 C31 73.5 35 73.5 39 77 M25 90 C29 86.5 33 86.5 37 90 M30 102 C32.5 100 34 100 36 102" fill="none" stroke="#fff" stroke-width="2.6"/>' +
    '<path d="' + road + '" fill="none" stroke-width="16"/><path d="' + road + '" fill="none" stroke="#566072" stroke-width="10.5"/><path d="' + road + '" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="5 5"/></g>' +
    '<path d="M77 43 V25" stroke-width="3.4"/><path d="M78.5 25.5 H93 L89.5 31 L93 36.5 H78.5 Z" fill="#E8384F" stroke-width="2.8"/>' + sparkle(45, 44, 7) + sparkle(58, 30, 4);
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
G.secondTranslation = function(id){ // Another tongue!: the globe with two speech bubbles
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

// ---------- Impostor (v2.132.0) ----------
// The eye mask every Impostor badge may borrow; w is its width, centre 0,0.
function mask(cx, cy, s, rot, col, extra){
  return '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + (rot || 0) + ') scale(' + s + ')">' +
    '<path data-k="1" d="M0 -9 C8 -16 22 -18 32 -12 C34 2 28 16 16 16 C8 16 4 10 0 8 C-4 10 -8 16 -16 16 C-28 16 -34 2 -32 -12 C-22 -18 -8 -16 0 -9 Z" fill="' + (col || "#E8384F") + '"/>' +
    '<path d="M-24 -9 C-19 -12 -13 -12 -8 -8" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.4"/>' +
    '<path d="M-24 1 C-19 -6 -11 -5 -7 2 C-11 8 -20 8 -24 1 Z" fill="#FFF6C2"/><path d="M24 1 C19 -6 11 -5 7 2 C11 8 20 8 24 1 Z" fill="#FFF6C2"/>' + (extra || "") + "</g>";
}
G.impFirst = function(id){ // Come and see!: a door standing open, light coming out
  return '<g clip-path="url(#' + id + '-disc)"><path d="M42 92 H76 L88 112 H28 Z" fill="#FFE27A" stroke="none"/></g>' +
    '<rect data-under="1" x="37" y="33" width="41" height="60" rx="3" fill="#8A4F27"/>' +
    '<rect data-k="1" x="43" y="39" width="31" height="54" fill="#FFF3B0"/>' +
    '<path d="M58.5 48 L61 59 L71 62.5 L61 66 L58.5 77 L56 66 L46 62.5 L56 59 Z" fill="#FFC21A" stroke-width="2"/>' +
    '<path data-under="1" d="M74 39 L93 45.5 V96 L74 93 Z" fill="#D9803A"/>' +
    '<path d="M79 49 L88.5 52 V66.5 L79 64 Z M79 72 L88.5 74.5 V89 L79 87 Z" fill="#F0A35C" stroke-width="2"/>' +
    '<circle cx="79.5" cy="68" r="2.4" fill="#FFD23F" stroke-width="1.8"/>' +
    sparkle(30, 48, 5) + sparkle(88, 34, 4.5);
};
G.impVote = function(){ // Found them false!: the mask under a magnifying glass
  return '<path data-under="1" d="M80 80 L98 98" stroke-width="13"/><path d="M80 80 L98 98" stroke="#C98A3A" stroke-width="7.5"/>' +
    '<circle data-under="1" cx="58" cy="57" r="33" fill="#C9ECFF"/>' +
    '<path d="M34 46 A28 28 0 0 1 48 32" fill="none" stroke="#fff" stroke-width="4"/>' +
    mask(58, 60, 0.74, 0) +
    '<circle data-under="1" cx="58" cy="57" r="33" fill="none" stroke-width="8"/><circle data-under="1" cx="58" cy="57" r="33" fill="none" stroke="#FFD23F" stroke-width="3.6"/>' +
    sparkle(97, 38, 6);
};
G.impCatch = function(){ // Hurled down!: the mask falls and cracks where it lands
  return '<path d="M46 32 V46 M64 26 V42 M82 32 V46" stroke="#fff" stroke-width="4"/>' +
    '<polygon data-under="1" points="' + starPts(64, 78, 31, 21, 11) + '" fill="#FFD23F"/>' +
    '<polygon points="' + starPts(64, 78, 22, 15, 11) + '" fill="#FF8A1F" stroke="none"/>' +
    mask(64, 69, 0.94, -14, "#E8384F", '<path d="M4 -13 L-2 -5 L5 0 L-1 9" fill="none" stroke-width="3"/>');
};
G.impBlameless = function(){ // Blameless!: "no lie was found in their mouths": clean words
  return '<path data-k="1" d="M42 30 H86 A14 14 0 0 1 100 44 V68 A14 14 0 0 1 86 82 H66 L48 100 L50 82 H42 A14 14 0 0 1 28 68 V44 A14 14 0 0 1 42 30 Z" fill="#fff"/>' +
    '<path d="M36 46 A9 9 0 0 1 45 37" fill="none" stroke="#CFE4FF" stroke-width="4"/>' +
    '<path data-under="1" d="M46 56 L59 69 L84 42" fill="none" stroke-width="14"/><path data-under="1" d="M46 56 L59 69 L84 42" fill="none" stroke="#2FC463" stroke-width="8"/>' +
    sparkle(98, 92, 6) + sparkle(30, 98, 4.5);
};
G.impEscape = function(){ // In sheep's clothing!: a wolf under a fleece hood
  let wool = "";
  [[34, 74, 10], [31, 59, 10], [36, 45, 10], [47, 35, 10], [64, 31, 11], [81, 35, 10], [92, 45, 10], [97, 59, 10], [94, 74, 10]].forEach(function(c){ wool += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="#FFFDF6"/>'; });
  return wool + '<path data-under="1" d="M36 76 C30 50 44 34 64 34 C84 34 98 50 92 76 Z" fill="#FFFDF6" stroke="none"/>' +
    '<path d="M43 37 L46 56 L59 47 Z M85 37 L82 56 L69 47 Z" fill="#5E6B80"/>' +
    '<path d="M64 45 C76 45 85 53 86 64 L93 73 L82 77 C78 88 71 98 64 98 C57 98 50 88 46 77 L35 73 L42 64 C43 53 52 45 64 45 Z" fill="#7C8AA3"/>' +
    '<path d="M64 66 C70 70 76 74 80 78 C76 88 70 95 64 95 C58 95 52 88 48 78 C52 74 58 70 64 66 Z" fill="#E6ECF5" stroke="none"/>' +
    '<path d="M47 62 L59 67 C57 72 50 71 47 62 Z M81 62 L69 67 C71 72 78 71 81 62 Z" fill="#FFD23F" stroke-width="2"/>' +
    '<circle cx="55.5" cy="66.8" r="1.9" fill="' + INK + '" stroke="none"/><circle cx="76.5" cy="66.8" r="1.9" fill="' + INK + '" stroke="none"/>' +
    '<path d="M59 80 H69 L64 86 Z" fill="' + INK + '" stroke-width="2"/>' +
    '<path d="M58.5 89 C61 92 67 92 71.5 87.5" fill="none" stroke-width="2.4"/>';
};
G.impCaught = function(id){ // Out in the open!: the mask in a beam of light
  return '<g clip-path="url(#' + id + '-disc)"><path d="M56 32 H72 L104 108 H24 Z" fill="#FFF3A6" stroke="none"/><ellipse cx="64" cy="98" rx="36" ry="9" fill="#FFD23F" stroke="none"/></g>' +
    '<path data-k="1" d="M50 25 H78 L74 40 H54 Z" fill="#8C97AB"/><rect x="51" y="39" width="26" height="6" rx="3" fill="#FFE27A" stroke-width="2.2"/>' +
    mask(64, 74, 0.84, 0) +
    '<path d="M32 58 L26 54 M96 58 L102 54 M31 72 H24 M97 72 H104" stroke="#fff" stroke-width="3.5"/>';
};
G.impSteal = function(){ // Searched it out!: a king's crown over the word that was hidden
  return '<rect data-k="1" x="34" y="66" width="60" height="34" rx="6" fill="#fff"/>' +
    '<path d="M44 78 H84 M50 88 H78" stroke="#1E66F5" stroke-width="5"/>' +
    '<path d="M36 60 L32 32 L49 45 L64 25 L79 45 L96 32 L92 60 Z" fill="#FFD23F"/>' +
    '<path d="M42 54 L40 42" fill="none" stroke="#FFF3B0" stroke-width="3"/>' +
    '<circle cx="64" cy="25" r="4.4" fill="#FF4D6D" stroke-width="2.2"/><circle cx="32" cy="32" r="4" fill="#5FD4FF" stroke-width="2.2"/><circle cx="96" cy="32" r="4" fill="#5FD4FF" stroke-width="2.2"/>' +
    '<rect data-k="1" x="35" y="55" width="58" height="9" rx="3" fill="#FFB52E"/>' +
    '<circle cx="50" cy="59.5" r="2" fill="#FF4D6D" stroke="none"/><circle cx="64" cy="59.5" r="2" fill="#5FD4FF" stroke="none"/><circle cx="78" cy="59.5" r="2" fill="#FF4D6D" stroke="none"/>';
};
G.impBoth = function(){ // Shrewd and innocent!: the snake and the dove
  const body = "M35 98 C24 88 32 76 46 78 C60 80 62 66 50 62 C36 57 34 44 45 38";
  return '<path data-under="1" d="' + body + '" fill="none" stroke-width="15"/><path d="' + body + '" fill="none" stroke="#3CCB5A" stroke-width="9"/>' +
    '<path d="' + body + '" fill="none" stroke="#A6F0B4" stroke-width="2.4" stroke-dasharray="1 8"/>' +
    '<path d="M60 38 L68 36 M68 36 L73 32 M68 36 L73 39" fill="none" stroke="#E8384F" stroke-width="2.4"/>' +
    '<ellipse data-k="1" cx="49" cy="37" rx="12.5" ry="8.5" fill="#3CCB5A"/><circle cx="52" cy="34.5" r="2.8" fill="#fff" stroke-width="1.6"/><circle cx="53" cy="34.5" r="1.2" fill="' + INK + '" stroke="none"/>' +
    '<path data-k="1" d="M62 88 L50 98 L66 99 C76 106 92 101 96 88 C98 81 98 76 102 72 L95 69 C91 63 82 64 80 72 C78 80 70 84 62 88 Z" fill="#fff"/>' +
    '<path data-k="1" d="M84 84 C74 80 68 68 71 54 C82 58 91 70 90 82 Z" fill="#EAF3FF"/>' +
    '<path d="M76 62 C78 68 81 74 85 78" fill="none" stroke-width="1.8"/>' +
    '<path d="M101 70.5 L108 73.5 L101 76 Z" fill="#FFB52E" stroke-width="2"/><circle cx="93" cy="73" r="1.9" fill="' + INK + '" stroke="none"/>';
};
G.impDays = function(){ // Met together again!: three friends round the table
  function pal(x, y, s, c){ return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path data-k="1" d="M-17 30 C-17 10 -9 4 0 4 C9 4 17 10 17 30 Z" fill="' + c + '"/><circle data-k="1" cx="0" cy="-7" r="12" fill="' + light(c, 0.45) + '"/>' +
    '<path d="M-4.5 -8 V-7 M4.5 -8 V-7" stroke-width="3.2"/><path d="M-4.5 -2 Q0 2.5 4.5 -2" fill="none" stroke-width="2.2"/></g>'; }
  return pal(64, 45, 1, "#FFB52E") + pal(44, 58, 1, "#3BA7FF") + pal(84, 58, 1, "#2FC463") +
    '<ellipse data-under="1" cx="64" cy="91" rx="38.5" ry="13" fill="#D9803A"/><ellipse cx="64" cy="87" rx="38.5" ry="12.5" fill="#F0A35C"/>' +
    '<rect x="54" y="80" width="9" height="12" rx="1.6" fill="#fff" stroke-width="2" transform="rotate(-14 58 86)"/><rect x="67" y="80" width="9" height="12" rx="1.6" fill="#E8384F" stroke-width="2" transform="rotate(12 71 86)"/>';
};
G.impRounds = function(){ // Endured patiently!: an hourglass still running
  return '<path data-under="1" d="M44 34 H84 C84 52 70 56 70 64 C70 72 84 76 84 94 H44 C44 76 58 72 58 64 C58 56 44 52 44 34 Z" fill="#D8F2FF"/>' +
    '<path d="M50 45 H78 C75 52 68 55 65.6 60 H62.4 C60 55 53 52 50 45 Z" fill="#FFC83D" stroke-width="1.8"/>' +
    '<path d="M48 91 C50 82 58 79 64 76 C70 79 78 82 80 91 Z" fill="#FFC83D" stroke-width="1.8"/><path d="M64 61 V76" stroke="#E09A00" stroke-width="2.6"/>' +
    '<path d="M50 40 C51 46 54 50 57 53" fill="none" stroke="#fff" stroke-width="3"/>' +
    '<rect data-k="1" x="37" y="26" width="54" height="10" rx="4" fill="#C77D3A"/><rect data-k="1" x="37" y="92" width="54" height="10" rx="4" fill="#C77D3A"/>' +
    '<path d="M42 30 H70 M42 96 H70" stroke="#F0B77E" stroke-width="2.2"/>' + sparkle(98, 52, 6) + sparkle(28, 74, 5);
};
G.impTopics = function(id){ // Caught every kind!: a net drawn up with four kinds of fish in it
  const bag = "M57 40 C48 48 27 56 27 77 C27 94 43 102 64 102 C85 102 101 94 101 77 C101 56 80 48 71 40 Z";
  function fish(x, y, s, r, c, fin){ return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + s + ' ' + Math.abs(s) + ')"><path data-k="1" d="M10 0 L25 -11 C21 -3 21 3 25 11 Z" fill="' + fin + '"/>' +
    '<path data-k="1" d="M-19 0 C-13 -14 6 -15 15 0 C6 15 -13 14 -19 0 Z" fill="' + c + '"/><circle cx="-8.5" cy="-2.6" r="3.6" fill="#fff" stroke-width="1.6"/><circle cx="-9" cy="-2.6" r="1.7" fill="' + INK + '" stroke="none"/></g>'; }
  return '<clipPath id="' + id + '-net"><path d="' + bag + '"/></clipPath>' +
    '<path data-under="1" d="' + bag + '" fill="#0B4F78"/>' +
    fish(65, 57, 0.74, 0, "#8E5BE8", "#C7A6FF") + fish(47, 75, 0.8, 8, "#FFD23F", "#FF9A2E") + fish(82, 75, -0.8, -8, "#FF7A2F", "#FFC247") + fish(63, 91, 0.74, -4, "#FF5C8A", "#FFB3C6") +
    '<g clip-path="url(#' + id + '-net)" fill="none"><path d="M64 38 C50 58 44 78 48 104 M64 38 C78 58 84 78 80 104 M64 38 C40 56 30 70 30 92 M64 38 C88 56 98 70 98 92 M36 57 C52 66 76 66 92 57 M24 80 C48 92 80 92 104 80" stroke="#fff" stroke-width="1.9"/></g>' +
    '<path d="' + bag + '" fill="none"/>' +
    '<path data-under="1" d="M64 38 C66 31 61 27 64 18" fill="none" stroke-width="9"/><path data-under="1" d="M64 38 C66 31 61 27 64 18" fill="none" stroke="#E8B06A" stroke-width="4.4"/>' +
    '<path data-k="1" d="M53 34 C48 27 57 25 64 35 C71 25 80 27 75 34 C72 38 68 39 64 39 C60 39 56 38 53 34 Z" fill="#E8B06A"/><rect data-k="1" x="55" y="35" width="18" height="8" rx="4" fill="#C98A3A"/>' + sparkle(95, 45, 6) + sparkle(33, 47, 4.5);
};

// ---------- Stamp the Word (v2.145.0) ----------
// The golden hand stamp of the game's cover; its foot stands on 0,0.
function stamper(x, y, s, rot){
  return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ') scale(' + s + ')">' +
    '<path data-under="1" d="M-7 -13 C-5 -22 -8 -28 -10 -34 H10 C8 -28 5 -22 7 -13 Z" fill="#FFC83D"/>' +
    '<path d="M-3 -16 C-2 -22 -4 -28 -5 -31" fill="none" stroke="#FFF0B3" stroke-width="2.6"/>' +
    '<rect data-k="1" x="-13" y="-46" width="26" height="13" rx="5" fill="#FFD85C"/><path d="M-11 -39.5 H11" stroke="#1E66F5" stroke-width="3.6"/>' +
    '<path data-k="1" d="M-18 -13 H18 L20 -4 H-20 Z" fill="#FFD85C"/><rect data-k="1" x="-20" y="-5" width="40" height="7" rx="2" fill="#1E66F5"/></g>';
}
G.stFirst = function(){ // Take the scroll!: the open scroll and its first stamp
  return '<rect data-under="1" x="37" y="48" width="54" height="48" fill="#FFF1C9"/>' +
    '<rect data-under="1" x="31" y="42" width="66" height="10" rx="5" fill="#F2C97D"/>' +
    '<path d="M45 83 H83 M45 89 H70" stroke-width="2.2"/>' +
    '<rect x="44" y="67" width="40" height="9" rx="2" fill="#FFD23F" stroke-width="2"/>' +
    '<rect data-k="1" x="31" y="93" width="66" height="10" rx="5" fill="#F2C97D"/>' +
    stamper(66, 64, 0.9, 9) +
    '<path d="M40 33 L35 27 M29 62 H23 M99 62 H105 M94 33 L100 28" stroke="#fff" stroke-width="3.6"/>';
};
G.stClean = function(){ // Bright and clean!: the fine linen robe, shining
  let rays = "";
  for (let i = 0; i < 12; i++){ if (i === 2 || i === 3) continue; const a = i * Math.PI / 6 + 0.26; rays += '<path d="M' + (64 + 36 * Math.cos(a)).toFixed(1) + ' ' + (64 + 36 * Math.sin(a)).toFixed(1) + ' L' + (64 + 41 * Math.cos(a)).toFixed(1) + ' ' + (64 + 41 * Math.sin(a)).toFixed(1) + '" stroke="#FFF3A6" stroke-width="3.6"/>'; }
  return rays + '<path data-k="1" d="M54 31 C59 35 69 35 74 31 C81 32 84 35 87 41 L101 78 L85 83 L78 62 L88 101 C73 106 55 106 40 101 L50 62 L43 83 L27 78 L41 41 C44 35 47 32 54 31 Z" fill="#fff"/>' +
    '<path d="M54 31 C55 41 73 41 74 31 C69 35 59 35 54 31 Z" fill="#DCEBFF" stroke-width="2.4"/>' +
    '<path d="M30 76.5 L44.5 80.5 M98 76.5 L83.5 80.5" stroke="#FFC83D" stroke-width="3"/><path d="M27 78 L43 83 M101 78 L85 83"/>' +
    '<path d="M55 70 L49 98 M64 70 V100 M73 70 L79 98" fill="none" stroke="#9DBBE8" stroke-width="2.6"/>' +
    '<path data-k="1" d="M50 58 C58 61 70 61 78 58 L79.5 65 C70 68.5 58 68.5 48.5 65 Z" fill="#FFC83D" stroke-width="2.6"/><path data-k="1" d="M66 66 L69 84 L76 82 L71 65 Z" fill="#FFC83D" stroke-width="2.4"/>' +
    sparkle(95, 94, 6) + sparkle(27, 53, 4);
};
G.stRun = function(){ // Hold on!: a hand that won't let the stamp go
  let f = "";
  [0, 1, 2, 3].forEach(function(i){ f += '<rect data-under="1" x="' + (43 + (i === 0 || i === 3 ? 1.5 : 0)) + '" y="' + (50 + i * 10.5) + '" width="' + (i === 3 ? 34 : 38) + '" height="11.5" rx="5.7" fill="#FFC9A0"/>'; });
  return stamper(63, 108, 1.62, 0).replace('data-k="1" x="-20"', 'x="-20"') +
    '<path data-under="1" d="M78 53 C92 50 97 60 96 72 C95 86 88 93 76 92 Z" fill="#FFB88A"/>' + f +
    '<path data-under="1" d="M87 73 C83 64 72 61 61 65" fill="none" stroke-width="15"/><path data-under="1" d="M87 73 C83 64 72 61 61 65" fill="none" stroke="#FFD9B8" stroke-width="9"/><path d="M86 76 C90 76 92 74 93 71" fill="none" stroke-width="2.2"/>' +
    '<path d="M35 52 L28 48 M33 66 H25 M35 80 L28 84" stroke="#fff" stroke-width="3.6"/>';
};
G.stBack = function(){ // More than at first!: a missed word comes round again, right this time
  const arc = "M85 39 A32.5 32.5 0 1 0 93 78";
  return '<path data-under="1" d="' + arc + '" fill="none" stroke-width="15"/><path d="' + arc + '" fill="none" stroke="#2FC463" stroke-width="9"/>' +
    '<polygon data-k="1" points="99,53 74.5,47 92,27" fill="#2FC463"/>' +
    '<rect data-k="1" x="43" y="53" width="39" height="25" rx="5" fill="#fff"/>' +
    '<path data-under="1" d="M53.5 65.5 L60.5 72 L72 60" fill="none" stroke-width="9.6"/><path d="M53.5 65.5 L60.5 72 L72 60" fill="none" stroke="#FFC83D" stroke-width="4.6"/>' +
    sparkle(30, 33, 5) + sparkle(99, 66, 5);
};
G.stWhole = function(id){ // Never grew weary!: the long way up, all of it
  return '<g clip-path="url(#' + id + '-disc)"><path d="M10 112 L36 62 L52 84 L10 112 Z M118 112 L98 60 L78 86 Z" fill="#6FA8E8"/>' +
    '<path data-under="1" d="M14 114 L64 43 L114 114 Z" fill="#3FAE5A"/><path d="M64 43 L76.5 61 L70 58 L64 64 L57 58 L51.5 61 Z" fill="#fff"/>' +
    '<path d="M52 112 C80 104 86 97 66 92 C48 87 52 81 65 79 C75 77 74 72 64 68" fill="none" stroke-width="11"/><path d="M52 112 C80 104 86 97 66 92 C48 87 52 81 65 79 C75 77 74 72 64 68" fill="none" stroke="#FFE2A3" stroke-width="6"/></g>' +
    '<path d="M64 44 V27" stroke-width="4"/><path data-k="1" d="M65 26 L85 32 L65 39 Z" fill="#E8384F"/>' +
    sparkle(37, 42, 5.5) + sparkle(94, 45, 4.5);
};
G.stHeart = function(){ // Sweet as honey!: the honey pot, running over
  return '<g transform="rotate(24 80 40)"><path d="M80 52 V25" stroke-width="8.5"/><path d="M80 52 V25" stroke="#C77D3A" stroke-width="3.4"/></g>' +
    '<path data-under="1" d="M42 50 C28 60 30 98 48 101 H80 C98 98 100 60 86 50 Z" fill="#FF9F1C"/>' +
    '<path d="M39 66 C36 76 38 86 43 92" fill="none" stroke="#FFD98A" stroke-width="4"/>' +
    '<rect x="47" y="75" width="34" height="17" rx="4" fill="#FFF1C9"/><path d="M53 81 H75 M53 86.5 H68" stroke-width="2.2"/>' +
    '<path data-k="1" d="M37 45 C37 39 91 39 91 45 V52 C91 57 86 57 85 61 V65 C85 70 78 70 78 65 V61 C77 57 69 57 68 61 C68 66 60 66 60 61 C59 57 53 57 52 61 V71 C52 76 45 76 45 71 V60 C44 57 37 57 37 52 Z" fill="#FFD23F"/>' +
    '<path d="M44 48 H60" stroke="#FFF6C2" stroke-width="3"/>' + sparkle(40, 31, 5) + sparkle(101, 74, 4);
};
G.stDays = function(id){ // Day and night!: half sun, half moon
  let rays = "";
  for (let i = 0; i < 6; i++){ const a = Math.PI / 2 + (i + 0.5) * Math.PI / 6; rays += '<path d="M' + (64 + 28 * Math.cos(a)).toFixed(1) + ' ' + (64 + 28 * Math.sin(a)).toFixed(1) + ' L' + (64 + 36 * Math.cos(a)).toFixed(1) + ' ' + (64 + 36 * Math.sin(a)).toFixed(1) + '" stroke-width="8.5"/><path d="M' + (64 + 28 * Math.cos(a)).toFixed(1) + ' ' + (64 + 28 * Math.sin(a)).toFixed(1) + ' L' + (64 + 36 * Math.cos(a)).toFixed(1) + ' ' + (64 + 36 * Math.sin(a)).toFixed(1) + '" stroke="#FFD23F" stroke-width="4"/>'; }
  return rays + '<g clip-path="url(#' + id + '-disc)"><path d="M64 16 H112 V112 H64 Z" fill="#4253CC"/></g>' +
    '<path data-k="1" d="M64 42 A22 22 0 0 0 64 86 Z" fill="#FFD23F"/>' +
    '<path d="M50 61 V64" stroke-width="3.4"/><path d="M53 73 C56 77 60 78 64 78" fill="none" stroke-width="2.6"/>' +
    '<path data-k="1" d="M64 42 A22 22 0 0 1 64 86 Z" fill="#E6ECF5"/><circle cx="75" cy="56" r="4" fill="#BFC9DB" stroke-width="1.8"/><circle cx="72" cy="73" r="2.8" fill="#BFC9DB" stroke-width="1.8"/><circle cx="80" cy="67" r="2" fill="#BFC9DB" stroke-width="1.6"/>' +
    '<path data-under="1" d="M64 21 V107" stroke-width="3.6"/>' + sparkle(92, 42, 6) + sparkle(96, 80, 5) + sparkle(77, 30, 4);
};
G.stBook = function(){ // Trustworthy and true!: the whole book, sealed
  return '<g transform="rotate(-6 64 64)"><path data-under="1" d="M38 34 C38 29 41 27 45 27 H90 V95 H45 C41 95 38 97 38 101 Z" fill="#A3173A"/>' +
    '<path d="M38 101 C38 95 41 92 45 92 H90 V101 H45 C41 101 38 101 38 101 Z" fill="#FFF6E0" stroke-width="2.6"/><path d="M46 96.5 H88" stroke-width="1.6"/>' +
    '<path d="M46 29 V91" stroke="#6E0C26" stroke-width="2.6"/><rect x="52" y="33" width="32" height="53" rx="2" fill="none" stroke="#FFC83D" stroke-width="2.4"/></g>' +
    '<path data-under="1" d="M60 74 L55 95 L66 89 L77 95 L74 74 Z" fill="#1E66F5"/>' +
    '<polygon data-under="1" points="' + starPts(67, 62, 20, 16.4, 14) + '" fill="#FFC83D"/><circle cx="67" cy="62" r="12" fill="#FFE27A" stroke-width="2.2"/>' +
    '<path d="M61 62 L65.6 66.6 L73.6 57.6" fill="none" stroke-width="4"/>' + sparkle(97, 38, 6) + sparkle(32, 74, 5);
};

// ---------- v2.304.0: the badge everybody gets after a round of Stamp the Word (stamp-titles.js) ----------
G.tSpot = function(){ // Without spot!: a pearl in its shell
  return '<path data-k="1" d="M64 82 L31 66 C22 50 34 30 64 29 C94 30 106 50 97 66 Z" fill="#FFC2D4"/>' +
    '<path d="M64 80 L39 41 M64 80 L51 32 M64 80 L77 32 M64 80 L89 41" stroke="#F0789C" stroke-width="2.6"/><path d="M64 82 L31 66 C22 50 34 30 64 29 C94 30 106 50 97 66 Z" fill="none" data-under="1"/>' +
    '<path data-k="1" d="M27 74 C34 104 94 104 101 74 C88 84 40 84 27 74 Z" fill="#FF8FB0"/><path d="M36 87 C48 96 66 97 78 93" fill="none" stroke="#FFD3E0" stroke-width="3"/>' +
    '<circle data-k="1" cx="64" cy="68" r="14" fill="#fff"/><path d="M53 73 A12 12 0 0 0 75 72 C70 77 59 78 53 73 Z" fill="#CFE0F5" stroke="none"/><circle cx="59.5" cy="63" r="3.4" fill="#fff" stroke="#BFD3EC" stroke-width="1.4"/>' +
    sparkle(84, 57, 6) + sparkle(98, 34, 4.5);
};
G.tSealed = function(){ // Sealed to the end!: the scroll with its seven seals
  let o = '<rect x="34" y="37" width="60" height="25" fill="#FFF1C9"/><path d="M41 45 H87 M41 52 H78" stroke-width="2.2"/>' +
    '<rect x="25" y="32" width="12" height="35" rx="6" fill="#F2C97D"/><rect x="91" y="32" width="12" height="35" rx="6" fill="#F2C97D"/>';
  [[34, 74], [64, 74], [94, 74], [44, 86], [84, 86], [54, 98], [74, 98]].sort(function(a, b){ return b[1] - a[1]; }).forEach(function(p){ o += '<path data-under="1" d="M' + p[0] + ' ' + (p[1] - 4) + ' L' + p[0] + ' 62" stroke="' + INK + '" stroke-width="6"/><path data-under="1" d="M' + p[0] + ' ' + (p[1] - 4) + ' L' + p[0] + ' 62" stroke="#FFD23F" stroke-width="2.6"/>'; });
  [[34, 74], [64, 74], [94, 74], [44, 86], [84, 86], [54, 98], [74, 98]].forEach(function(p){ o += '<circle data-k="1" cx="' + p[0] + '" cy="' + p[1] + '" r="7.6" fill="#E8384F" stroke-width="2.6"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.2" fill="#FF9AA6" stroke="none"/>'; });
  return o;
};
G.tSwift = function(){ // Quick to hear!: an ear, and the word coming in fast
  return '<path data-k="1" d="M57 88 C50 80 50 70 50 56 C50 39 61 28 76 28 C92 28 102 40 100 57 C98 71 86 74 85 86 C84 101 65 104 57 88 Z" fill="#FFC9A0"/>' +
    '<path d="M61 58 C61 46 67 40 76 40 C86 40 90 48 88 57 C86 66 74 66 74 77 C74 85 69 86 66 82" fill="none" stroke="#C9713B" stroke-width="4"/><path d="M61 58 C66 53 73 54 74 60" fill="none" stroke="#C9713B" stroke-width="3.4"/>' +
    '<path d="M42 46 H26 M42 58 H20 M42 70 H26" stroke="' + INK + '" stroke-width="8.6"/><path d="M42 46 H26 M42 58 H20 M42 70 H26" stroke="#FFD23F" stroke-width="4"/>' + sparkle(38, 92, 5);
};
G.tSteps = function(){ // Steady steps!: footprints on the way
  const print = function(x, y, a, flip){ return '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + (flip ? -1 : 1) + ' 1)">' +
    '<path data-k="1" d="M-9 4 C-13 -8 -10 -17 0 -17 C10 -17 13 -7 9 5 C7 13 8 18 5 23 C2 28 -5 27 -6 21 C-7 15 -7 10 -9 4 Z" fill="#fff"/>' +
    [[-9, -23, 3.6], [-2.4, -26, 3.2], [3.6, -25.6, 2.8], [9, -22.6, 2.5]].map(function(t){ return '<circle cx="' + t[0] + '" cy="' + t[1] + '" r="' + t[2] + '" fill="#fff" stroke-width="2.2"/>'; }).join("") + '</g>'; };
  return '<path data-under="1" d="M34 106 C40 80 50 50 74 24 L104 34 C90 58 88 84 92 106 Z" fill="#F7C56B" stroke-width="2.4"/>' + print(56, 78, 8, false) + print(81, 54, 20, true) + sparkle(32, 46, 5.5) + sparkle(102, 74, 4.5);
};
G.tWhole = function(){ // Not one is missing!: every line of the list ticked
  let o = '<rect x="36" y="28" width="56" height="74" rx="6" fill="#fff"/><rect data-k="1" x="50" y="22" width="28" height="12" rx="5" fill="#FFC83D"/>';
  [47, 62, 77, 92].forEach(function(y){ o += '<path data-k="1" d="M43 ' + (y - 1) + ' L47.5 ' + (y + 4) + ' L55 ' + (y - 6) + '" fill="none" stroke="' + INK + '" stroke-width="7"/><path data-under="1" d="M43 ' + (y - 1) + ' L47.5 ' + (y + 4) + ' L55 ' + (y - 6) + '" fill="none" stroke="#2FC463" stroke-width="3.6"/><path d="M62 ' + y + ' H84" stroke-width="3" stroke="#7C8BA6"/>'; });
  return o + sparkle(27, 44, 5) + sparkle(101, 82, 5.5);
};
G.tStrong = function(){ // From strength to strength!: each step higher than the last
  return '<rect data-k="1" x="29" y="80" width="21" height="21" rx="3" fill="#8FD6FA"/><rect data-k="1" x="50" y="66" width="21" height="35" rx="3" fill="#4CA6FF"/><rect data-k="1" x="71" y="50" width="21" height="51" rx="3" fill="#2B5BD7"/>' +
    '<path data-under="1" d="M29 64 C42 60 54 50 62 38" fill="none" stroke-width="12"/><path data-under="1" d="M29 64 C42 60 54 50 62 38" fill="none" stroke="#FFD23F" stroke-width="6.4"/><polygon data-k="1" points="50,36 74,24 72,50" fill="#FFD23F"/>' +
    sparkle(98, 38, 6) + sparkle(32, 42, 4.5);
};
G.tFound = function(){ // Lost and found!: the lost coin, under the glass
  return '<path data-under="1" d="M80 80 L99 99" stroke-width="16"/><path d="M80 80 L99 99" stroke="#C98A3A" stroke-width="9"/>' +
    '<circle data-under="1" cx="60" cy="59" r="30" fill="#DDF3FF"/><circle data-under="1" cx="60" cy="59" r="30" fill="none" stroke="#7C8BA6" stroke-width="5"/><circle cx="60" cy="59" r="33" fill="none"/><circle cx="60" cy="59" r="27" fill="none" stroke-width="2.4"/>' +
    '<circle data-k="1" cx="60" cy="61" r="17" fill="#FFC83D"/><circle cx="60" cy="61" r="12" fill="#FFE07A" stroke-width="2"/><path data-k="1" d="M60 68.5 C48 60 53 53 60 57.5 C67 53 72 60 60 68.5 Z" fill="#E8384F" stroke-width="2"/>' +
    '<path d="M39 53 C41 45 46 40 53 38" fill="none" stroke="#fff" stroke-width="4"/>' + sparkle(97, 36, 6);
};
G.tLamp = function(){ // Faithful in little!: a small lamp that stays lit
  return '<path data-under="1" d="M36 68 C22 62 20 84 38 84" fill="none" stroke-width="11"/><path data-under="1" d="M36 68 C22 62 20 84 38 84" fill="none" stroke="#C9713B" stroke-width="5"/>' +
    '<path data-k="1" d="M33 72 C36 63 50 62 63 65 C74 67 82 62 90 59 C99 56 104 63 99 69 C92 82 82 95 60 95 C42 95 31 86 33 72 Z" fill="#E08A4B"/><path data-k="1" d="M44 95 H76 L82 104 H38 Z" fill="#C9713B"/>' +
    '<ellipse cx="55" cy="68.5" rx="12" ry="4" fill="#7A3E1D" stroke-width="2.4"/><path d="M41 80 C44 87 52 90 60 90" fill="none" stroke="#F7B27F" stroke-width="3.4"/>' +
    '<path data-k="1" d="M94 58 C80 52 85 39 95 24 C104 37 109 51 94 58 Z" fill="#FF8A1F"/><path data-k="1" d="M94.500 55 C88 51 90 44 95 37 C100 44 101 51 94.500 55 Z" fill="#FFE07A" stroke-width="1.8"/>' +
    '<path d="M78 34 L73 30 M76 45 L69 44" stroke="#FFF3A6" stroke-width="3.4"/>' + sparkle(48, 44, 5.5);
};
G.tAgain = function(){ // Up again!: the toy that never stays down
  return '<path d="M27 60 C22 69 22 79 26 88 M101 60 C106 69 106 79 102 88" fill="none" stroke="#fff" stroke-width="4"/>' +
    '<g transform="rotate(9 64 88)"><path data-k="1" d="M64 58 C84 58 93 71 91 83 C89 98 78 104 64 104 C50 104 39 98 37 83 C35 71 44 58 64 58 Z" fill="#E8384F"/><path d="M39 86 C48 92 80 92 89 86" fill="none" stroke="#FFC83D" stroke-width="5"/><circle data-k="1" cx="64" cy="77" r="4" fill="#FFC83D" stroke-width="2.2"/>' +
    '<circle data-k="1" cx="64" cy="44" r="20" fill="#FFE3C4"/><path data-k="1" d="M44.500 40 C46 20 82 20 83.500 40 C76 33 52 33 44.500 40 Z" fill="#E8384F"/><circle cx="64" cy="23" r="4.4" fill="#FFC83D" stroke-width="2.4"/>' +
    '<circle cx="57" cy="45" r="2.5" fill="' + INK + '" stroke="none"/><circle cx="71" cy="45" r="2.5" fill="' + INK + '" stroke="none"/><path d="M57.500 51.500 C60 56.500 68 56.500 70.500 51.500 Z" fill="#fff" stroke-width="2"/><circle cx="51.500" cy="51" r="2.6" fill="#FF9AA6" stroke="none"/><circle cx="76.500" cy="51" r="2.6" fill="#FF9AA6" stroke="none"/></g>';
};
G.tDeep = function(id){ // Into the deep!: the boat puts out, the net goes down
  return '<path data-under="1" d="M62 66 V26" stroke-width="4"/><path data-k="1" d="M66 28 C84 34 90 46 90 58 H66 Z" fill="#fff"/><path data-k="1" d="M58 34 L40 58 H58 Z" fill="#FFD23F"/>' +
    '<path data-k="1" d="M31 65 H97 C95 77 89 84 80 86 H48 C39 84 33 77 31 65 Z" fill="#C98A3A"/><path d="M34 72 H94" stroke="#F0BC7A" stroke-width="3"/>' +
    '<g clip-path="url(#' + id + '-disc)"><path data-under="1" d="M8 84 C18 76 26 76 36 84 C46 92 54 92 64 84 C74 76 82 76 92 84 C102 92 110 92 120 84 V120 H8 Z" fill="#1874D0"/><path d="M8 97 C18 90 26 90 36 97 C46 104 54 104 64 97 C74 90 82 90 92 97 C102 104 110 104 120 97" fill="none" stroke="#7CC4F5" stroke-width="3"/></g>' + sparkle(33, 38, 5) + sparkle(99, 47, 4.5);
};
G.tKept = function(){ // Treasured in the heart!: a chest with a heart for treasure
  return '<path data-under="1" d="M34 62 L39 34 C41 27 87 27 89 34 L94 62 Z" fill="#8A4B22"/><path d="M41 58 L45 37 C48 33 80 33 83 37 L87 58 Z" fill="#5B2E13" stroke-width="2.2"/>' +
    '<path data-k="1" d="M64 76 C38 58 46 38 64 49 C82 38 90 58 64 76 Z" fill="#FF4D7A"/><path d="M52 53 C52 49 55 47 58 48" fill="none" stroke="#fff" stroke-width="3"/>' +
    '<path data-k="1" d="M30 66 H98 V95 C98 99 96 101 92 101 H36 C32 101 30 99 30 95 Z" fill="#C77D3A"/><path data-under="1" d="M30 66 H98 V74 H30 Z" fill="#FFC83D"/><path d="M42 74 V101 M86 74 V101" stroke-width="2.4"/><rect data-k="1" x="56" y="69" width="16" height="17" rx="4" fill="#FFE07A"/><path d="M64 76 V81" stroke-width="3.6"/>' +
    sparkle(98, 44, 6) + sparkle(29, 48, 5);
};
G.tListen = function(){ // Sat and listened!: at ease, with the open book
  return '<path data-k="1" d="M28 91 C28 80 46 78 64 82 C82 78 100 80 100 91 C100 102 82 103 64 99 C46 103 28 102 28 91 Z" fill="#2B5BD7"/>' +
    '<path data-k="1" d="M47 86 C44 66 50 56 64 56 C78 56 84 66 81 86 Z" fill="#4CA6FF"/><circle data-k="1" cx="64" cy="41" r="16.5" fill="#FFD9B8"/>' +
    '<path d="M54 41 C55.500 38.500 59 38.500 60.500 41 M67.500 41 C69 38.500 72.500 38.500 74 41 M58.500 47.500 C61 51 67 51 69.500 47.500" fill="none" stroke-width="2.4"/><circle cx="52.500" cy="46" r="2.4" fill="#FF9AA6" stroke="none"/><circle cx="75.500" cy="46" r="2.4" fill="#FF9AA6" stroke="none"/>' +
    '<path data-k="1" d="M47.500 40 C46 22 82 22 80.500 40 C74 30 54 30 47.500 40 Z" fill="#7A4A25"/>' + book(64, 78, 0.7) + sparkle(98, 58, 5.5) + sparkle(30, 62, 4.5);
};
G.tVoice = function(){ // With one voice!: three singing as one
  const head = function(x, y, c, h){ return '<path data-under="1" d="M' + (x - 19) + ' ' + (y + 34) + ' C' + (x - 19) + ' ' + (y + 12) + ' ' + (x + 19) + ' ' + (y + 12) + ' ' + (x + 19) + ' ' + (y + 34) + ' Z" fill="' + c + '"/><circle data-k="1" cx="' + x + '" cy="' + y + '" r="15" fill="#FFD9B8"/><path data-k="1" d="M' + (x - 15) + ' ' + (y - 1) + ' C' + (x - 15) + ' ' + (y - 21) + ' ' + (x + 15) + ' ' + (y - 21) + ' ' + (x + 15) + ' ' + (y - 1) + ' C' + (x + 8) + ' ' + (y - 10) + ' ' + (x - 8) + ' ' + (y - 10) + ' ' + (x - 15) + ' ' + (y - 1) + ' Z" fill="' + h + '"/>' +
    '<path d="M' + (x - 9) + ' ' + y + ' C' + (x - 8) + ' ' + (y - 2.6) + ' ' + (x - 5) + ' ' + (y - 2.6) + ' ' + (x - 4) + ' ' + y + ' M' + (x + 4) + ' ' + y + ' C' + (x + 5) + ' ' + (y - 2.6) + ' ' + (x + 8) + ' ' + (y - 2.6) + ' ' + (x + 9) + ' ' + y + '" fill="none" stroke-width="2.2"/><ellipse cx="' + x + '" cy="' + (y + 7) + '" rx="4" ry="4.8" fill="#A5222F" stroke-width="2"/>'; };
  const note = function(x, y, c){ return '<path d="M' + (x + 4) + ' ' + y + ' V' + (y - 15) + ' L' + (x + 13) + ' ' + (y - 18) + '" fill="none" stroke-width="7"/><path data-under="1" d="M' + (x + 4) + ' ' + y + ' V' + (y - 15) + ' L' + (x + 13) + ' ' + (y - 18) + '" fill="none" stroke="' + c + '" stroke-width="3"/><ellipse cx="' + x + '" cy="' + (y + 1) + '" rx="5.500" ry="4.200" fill="' + c + '" stroke-width="2.200"/>'; };
  return note(40, 45, "#FFD23F") + note(78, 41, "#fff") + head(41, 73, "#2B5BD7", "#4A2A14") + head(87, 73, "#FFC21A", "#8A4B22") + head(64, 66, "#2FC463", "#1F2A44");
};
G.tStones = function(){ // Living stones!: built together into one house
  const st = function(x, y, w, h, c){ return '<rect data-k="1" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="5" fill="' + c + '" stroke-width="2.6"/><path d="M' + (x + 5) + ' ' + (y + 4.5) + ' H' + (x + w * .5) + '" stroke="#fff" stroke-width="2.4" opacity=".75"/>'; };
  return '<path data-k="1" d="M64 24 L103 56 H25 Z" fill="#E8384F"/><path data-k="1" d="M64 50 C54 43 57 36 64 40 C71 36 74 43 64 50 Z" fill="#fff" stroke-width="2.2"/>' +
    '<rect data-under="1" x="33" y="57" width="62" height="43" rx="5" fill="' + INK + '"/>' + st(32, 56, 20, 15, "#4CA6FF") + st(52, 56, 24, 15, "#FFD23F") + st(76, 56, 20, 15, "#4CA6FF") + st(32, 71, 27, 15, "#FFD23F") + st(59, 71, 18, 15, "#fff") + st(77, 71, 19, 15, "#FFD23F") + st(32, 86, 18, 15, "#fff") + st(50, 86, 27, 15, "#4CA6FF") + st(77, 86, 19, 15, "#fff");
};
G.tCord = function(){ // A threefold cord!: three strands, one rope
  let o = '<path data-under="1" d="M55 95 L50 107 M64 96 V109 M73 95 L78 107" stroke-width="8"/><path d="M55 95 L50 107" stroke="#4CA6FF" stroke-width="3.6"/><path d="M64 96 V109" stroke="#fff" stroke-width="3.6"/><path d="M73 95 L78 107" stroke="#FFC21A" stroke-width="3.6"/>';
  const col = ["#4CA6FF", "#FFC21A", "#FFFFFF"];
  for (let i = 0; i < 7; i++) o += '<g transform="translate(' + (i % 2 ? 71 : 57) + ' ' + (34 + i * 9.3).toFixed(1) + ') rotate(' + (i % 2 ? -38 : 38) + ')"><ellipse data-under="1" rx="16" ry="8" fill="' + col[i % 3] + '" stroke-width="2.8"/><path d="M-8 -2.500 C-3 -4.500 3 -4.500 8 -2.500" fill="none" stroke="' + (i % 3 === 2 ? "#C9D6EA" : "#fff") + '" stroke-width="2"/></g>';
  return o + '<rect data-k="1" x="45" y="18" width="38" height="13" rx="5" fill="#E8384F"/><rect data-k="1" x="47" y="90" width="34" height="11" rx="5" fill="#E8384F"/>' + sparkle(34, 52, 6) + sparkle(96, 72, 6) + sparkle(94, 40, 4.5);
};
G.stMatch = function(){ // Let us rejoice!: friends jumping for joy
  function pal(x, y, s, c, r){ return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + s + ')"><path data-under="1" d="M-8 12 L-19 -9 M8 12 L19 -9" stroke-width="11.5"/><path d="M-8 12 L-19 -9 M8 12 L19 -9" stroke="' + c + '" stroke-width="5.6"/>' +
    '<path d="M-5 28 L-9 38 M5 28 L10 37" stroke-width="10.5"/><path d="M-5 28 L-9 38 M5 28 L10 37" stroke="' + dark(c, 0.25) + '" stroke-width="4.8"/>' +
    '<path data-k="1" d="M-11 31 C-14 12 -8 6 0 6 C8 6 14 12 11 31 Z" fill="' + c + '"/><circle data-k="1" cx="0" cy="-5" r="11.5" fill="' + light(c, 0.5) + '"/>' +
    '<path d="M-6.4 -5.4 Q-4.2 -8.6 -2 -5.4 M2 -5.4 Q4.2 -8.6 6.4 -5.4" fill="none" stroke-width="2.2"/><path d="M-4.4 -1 H4.4 C4 4.4 -4 4.4 -4.4 -1 Z" fill="#fff" stroke-width="1.8"/></g>'; }
  return pal(43, 62, 0.94, "#2F8BFF", -9) + pal(85, 62, 0.94, "#FFB52E", 9) +
    '<rect x="60" y="27" width="6" height="6" rx="1" fill="#FFD23F" stroke-width="1.8" transform="rotate(20 63 30)"/><rect x="41" y="29" width="5" height="5" rx="1" fill="#2FC463" stroke-width="1.8" transform="rotate(-15 43 31)"/><rect x="82" y="29" width="5" height="5" rx="1" fill="#E8384F" stroke-width="1.8" transform="rotate(30 84 31)"/>' +
    '' + sparkle(64, 45, 5);
};
G.stMany = function(id){ // Like rushing waters!: many voices, one great wave
  return '<g clip-path="url(#' + id + '-disc)"><path data-under="1" d="M12 112 V78 C28 74 33 34 66 30 C90 28 100 48 92 58 C86 48 72 48 70 60 C68 76 88 84 118 76 V112 Z" fill="#23B5E8"/>' +
    '<path d="M28 82 C38 74 42 48 62 40 M44 90 C52 80 50 58 62 48 M60 94 C62 84 58 72 61 62" fill="none" stroke="#BDEFFF" stroke-width="3.4"/>' +
    '<path d="M12 98 C24 90 34 90 44 97 C54 104 64 104 74 97 C84 90 98 90 118 98 V118 H12 Z" fill="#1177D1"/>' +
    '<path d="M26 104 C32 101 36 102 41 105 M80 103 C87 99 94 99 100 102" fill="none" stroke="#BDEFFF" stroke-width="2.6"/></g>' +
    '<path data-k="1" d="M70 30 C74 24 83 25 85 31 C91 30 96 35 95 41 C101 44 101 53 95 55 C94 61 86 62 83 57 C78 58 74 53 77 49 C74 44 77 40 81 40 C76 40 70 36 70 30 Z" fill="#fff"/>' +
    '<path d="M84 41 C87 41 89 44 88 47 M88 51 C90 51 92 50 92 48" fill="none" stroke="#7FD0F0" stroke-width="2.2"/>' +
    '<path d="M83 74 C83 70 87 66 87 66 C87 66 91 70 91 74 A4 4 0 0 1 83 74 Z" fill="#fff" stroke-width="2"/><circle cx="97" cy="66" r="2.6" fill="#fff" stroke-width="1.8"/>' + sparkle(33, 38, 5);
};
G.allOne = function(){ // We are one!: ten friends in one ring, one heart between them
  const c = ["#FFD23F", "#2F8BFF", "#FF6FA8", "#2FC463", "#FF9A3D", "#8E5BF0", "#23C4D8", "#FF5A5A", "#B6E04A", "#F4F7FB"], R = 33.5;
  const at = function(i, r){ const a = -Math.PI / 2 + (i + .5) * Math.PI / 5; return (64 + r * Math.cos(a)).toFixed(1) + " " + (64 + r * Math.sin(a)).toFixed(1); };
  return '<circle data-under="1" cx="64" cy="64" r="' + (R - 4) + '" fill="none" stroke-width="10"/><circle data-under="1" cx="64" cy="64" r="' + (R - 4) + '" fill="none" stroke="#fff" stroke-width="4.6"/>' +
    c.map(function(k, i){ return '<g transform="translate(' + at(i, R) + ')"><circle data-k="1" r="8.4" fill="' + k + '" stroke-width="2.6"/>' +
      '<path d="M-4.4 -1.2 Q-3 -3.4 -1.6 -1.2 M1.6 -1.2 Q3 -3.4 4.4 -1.2" fill="none" stroke-width="1.5"/><path d="M-3 1.8 Q0 5.4 3 1.8" fill="none" stroke-width="1.6"/></g>'; }).join("") +
    '<path data-k="1" d="M64 80 C50 70 47 63 48.5 57 C50.5 49.5 60 49 64 56 C68 49 77.5 49.5 79.5 57 C81 63 78 70 64 80 Z" fill="#E8384F"/><path d="M53.5 59 C54 56 56 54.6 58.4 54.8" fill="none" stroke="#fff" stroke-width="2.6"/>';
};

// ---------- Reviews (review.js) ----------
G.grit = function(){ // True Grit!: a shoot that broke through solid rock, one leaf for each of the three chapters
  return '<path data-k="1" d="M24 98 L30 74 L44 63 L58 70 L64 82 L71 68 L86 61 L99 73 L104 98 Z" fill="#8D99B0"/>' +
    '<path d="M30 74 L44 63 L58 70 L52 79 L37 82 Z" fill="#B9C3D6" stroke-width="2.4"/><path d="M71 68 L86 61 L99 73 L88 80 L76 78 Z" fill="#B9C3D6" stroke-width="2.4"/>' +
    '<path d="M58 70 L64 82 L71 68 L74 84 L67 98 H61 L54 86 Z" fill="#3A2A1C" stroke-width="2.4"/><path d="M37 82 L41 91 M88 80 L85 90 M52 79 L47 88" fill="none" stroke-width="2.4"/>' +
    '<path d="M64 92 C66 78 60 66 64 48" fill="none" stroke="' + INK + '" stroke-width="10"/><path d="M64 92 C66 78 60 66 64 48" fill="none" stroke="#4FB848" stroke-width="5.4"/>' +
    '<path data-k="1" d="M64 50 C50 44 47 30 64 16 C81 30 78 44 64 50 Z" fill="#8BE05F"/><path d="M64 45 V27" fill="none" stroke="#2F9E3A" stroke-width="2.6"/>' +
    '<path data-k="1" d="M62 60 C50 64 36 58 33 41 C50 38 61 46 62 60 Z" fill="#5FCB4D"/><path d="M57 55 C51 50 46 47 41 46" fill="none" stroke="#2F9E3A" stroke-width="2.6"/>' +
    '<path data-k="1" d="M65 60 C77 64 91 58 95 41 C78 38 66 46 65 60 Z" fill="#5FCB4D"/><path d="M70 55 C76 50 81 47 87 46" fill="none" stroke="#2F9E3A" stroke-width="2.6"/>' +
    sparkle(36, 27, 6) + sparkle(94, 27, 5);
};
G.bestSelf = function(){ // Put on the new self!: the old shell stays behind, pale and empty, and what came out of it flies ahead (ghost.js)
  return '<path data-under="1" d="M30 22 C44 27 58 24 74 18" fill="none" stroke-width="11"/><path d="M30 22 C44 27 58 24 74 18" fill="none" stroke="#9A6A3A" stroke-width="5.6"/><path d="M41 25 V32" fill="none" stroke-width="3"/>' +
    '<path data-k="1" d="M41 31 C53 38 57 56 52 74 C50 85 45 93 40 99 C33 92 28 82 27 71 C25 54 29 38 41 31 Z" fill="#CFE6F7"/>' +
    '<path d="M44 40 C50 50 50 68 43 84 C39 72 39 54 44 40 Z" fill="#4C6A8C" stroke-width="2.2"/><path d="M30 55 C33 57 36 58 39 58 M29 68 C32 70 36 71 39 71" fill="none" stroke="#8FB4D0" stroke-width="2.4"/>' +
    '<g transform="rotate(24 76 62)"><path data-k="1" d="M76 58 C66 34 48 30 46 42 C44 54 56 66 74 65 Z" fill="#FF8A2B"/><path data-k="1" d="M76 58 C86 34 104 30 106 42 C108 54 96 66 78 65 Z" fill="#FF8A2B"/>' +
    '<path data-k="1" d="M74 66 C60 66 52 76 57 85 C62 93 73 86 75 71 Z" fill="#FFD23F"/><path data-k="1" d="M78 66 C92 66 100 76 95 85 C90 93 79 86 77 71 Z" fill="#FFD23F"/>' +
    '<circle cx="55" cy="44" r="4.4" fill="#FFF1C9" stroke-width="2"/><circle cx="97" cy="44" r="4.4" fill="#FFF1C9" stroke-width="2"/>' +
    '<rect x="72.6" y="50" width="6.8" height="32" rx="3.4" fill="#5A3416" stroke-width="2.2"/><path d="M75 50 C74 42 72 36 67 32 M77 50 C78 42 80 36 85 32" fill="none" stroke-width="2.6"/></g>' +
    sparkle(98, 88, 6) + sparkle(70, 100, 4.5);
};
G.met = function(id){ // Two or three gathered!: an open garage, warm light from above, and friends in it
  function pal(x, y, s, c, arm){ return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + (arm ? '<path data-under="1" d="M' + 9 * arm + ' 12 L' + 17 * arm + ' -10" stroke-width="11.5"/><path d="M' + 9 * arm + ' 12 L' + 17 * arm + ' -10" stroke="' + c + '" stroke-width="5.6"/>' : "") +
    '<path data-k="1" d="M-14 33 C-15 12 -8 6 0 6 C8 6 15 12 14 33 Z" fill="' + c + '"/><circle data-k="1" cx="0" cy="-5" r="11.5" fill="' + light(c, 0.5) + '"/>' +
    '<path d="M-4.4 -6 V-5 M4.4 -6 V-5" stroke-width="3.2"/><path d="M-4.4 -.6 Q0 4 4.4 -.6" fill="none" stroke-width="2.2"/></g>'; }
  return '<path data-k="1" d="M64 18 L104 45 V98 H24 V45 Z" fill="#E8534F"/><path data-under="1" d="M33 98 V52 H95 V98 Z" fill="#FFE9A3"/>' +
    '<path d="M56 60 H72 L88 98 H40 Z" fill="#FFF8DC" stroke="none"/><rect data-k="1" x="33" y="48" width="62" height="11" rx="3" fill="#F4F7FB"/><path d="M37 53.5 H91" stroke="#A9B6CA" stroke-width="2.2"/>' +
    '<path data-k="1" d="M64 42 C57 37 55.6 33.6 56.6 31 C57.8 27.8 62.2 27.8 64 31 C65.8 27.8 70.2 27.8 71.4 31 C72.4 33.6 71 37 64 42 Z" fill="#fff" stroke-width="2.4"/>' +
    pal(47, 70.6, .8, "#2F8BFF", 1) + pal(81, 70.6, .8, "#FFB52E", -1) + sparkle(98, 27, 6) + sparkle(31, 28, 5);
};
G.stk = function(){ // Every good gift!: a present stands open, and friends' stickers come flying out of it (stickers.js)
  function st(x, y, r, turn, back, inner_){ return '<g transform="translate(' + x + ' ' + y + ') rotate(' + turn + ')"><circle data-k="1" r="' + r + '" fill="#fff"/><circle r="' + (r - 3.6) + '" fill="' + back + '" stroke="none"/>' + inner_ + '</g>'; }
  return st(41, 45, 17, -14, "#8FD0FF", '<circle cx="0" cy="1.6" r="8.6" fill="#2F8BFF" stroke-width="2.4"/><path d="M-3.2 0 V.8 M3.2 0 V.8" stroke-width="2.8"/><path d="M-3.4 4 Q0 7.4 3.4 4" fill="none" stroke-width="1.9"/>') +
    st(87, 45, 17, 14, "#FFE58A", '<circle cx="0" cy="1.6" r="8.6" fill="#FF8A2B" stroke-width="2.4"/><path d="M-3.2 0 V.8 M3.2 0 V.8" stroke-width="2.8"/><path d="M-3.4 4 Q0 7.4 3.4 4" fill="none" stroke-width="1.9"/>') +
    st(64, 33, 18.5, 0, "#FFC4D4", '<path d="M0 10 C-10.5 2.6 -11 -2.4 -9 -5.4 C-6.6 -9 -1.6 -8 0 -4 C1.6 -8 6.6 -9 9 -5.4 C11 -2.4 10.5 2.6 0 10 Z" fill="#F0436A" stroke-width="2.4"/>') +
    '<path data-under="1" d="M31 68 L97 68 L93 104 H35 Z" fill="#7A4BD6"/><path d="M57.5 69 H70.5 L70 103 H58 Z" fill="#FFD23F" stroke-width="2.2"/><rect data-k="1" x="26" y="58" width="76" height="14" rx="4" fill="#9A6BF0"/><path d="M57 58.8 H71 V71.2 H57 Z" fill="#FFE07A" stroke-width="2.2"/>' +
    sparkle(103, 24, 5.4) + sparkle(25, 23, 4.6);
};
G.net = function(){ // The net held!: a great fish leaps, and the count of that morning, 153 (John 21:11)
  const n = 'M43.500 84.500 L49 80.500 V99 M73 80.500 H62.500 L61.500 88.500 C66 86.500 73.500 87.500 73.500 93 C73.500 99.500 64 100.500 60.500 96.500 M80 82.500 C83.500 79 91.500 80 91.500 85 C91.500 88.500 88 89.500 85 89.500 C88.500 89.500 92.500 90.500 92.500 94.500 C92.500 100 83 100.500 79.500 96.500';
  return '<g transform="rotate(-24 62 46)"><path data-k="1" d="M86 46 L108 29 C104 40 104 52 108 63 Z" fill="#FF7A2B"/><path data-k="1" d="M54 24 C62 14 74 15 80 21 L74 32 Z" fill="#FF7A2B"/><path data-k="1" d="M24 47 C33 22 72 20 92 46 C72 71 34 71 24 47 Z" fill="#FFA63C"/><path d="M29 51 C39 66 68 66 84 50 C68 56 44 58 29 51 Z" fill="#FFE8B8" stroke="none"/>' +
    '<path d="M50 30 C56 38 56 54 50 62" fill="none" stroke-width="2.800"/><path data-k="1" d="M60 48 C68 46 73 50 74 56 C67 58 61 55 60 48 Z" fill="#FF7A2B" stroke-width="2.600"/><circle cx="39" cy="42" r="5.200" fill="#fff" stroke-width="2.400"/><circle cx="38" cy="42.500" r="2" fill="' + INK + '" stroke="none"/><path d="M27 51 C31 54 35 54 38 52" fill="none" stroke-width="2.400"/></g>' +
    '<g transform="translate(-4 1)"><rect data-k="1" x="31" y="73" width="74" height="33" rx="8" fill="#FFF6E0"/><path d="' + n + '" fill="none" stroke="#C4501B" stroke-width="5.200"/></g>' + sparkle(106, 60, 5.4) + sparkle(27, 23, 5.4);
};
G.course = function(){ // Finish the race! (2 Timothy 4:7): the wreath of whoever ran to the end, the finishing line, and the verse sealed
  let o = ""; const leaf = function(a, side){ const r = a * Math.PI / 180, x = 64 + side * 33 * Math.sin(r), y = 60 - 33 * Math.cos(r); return '<path data-k="1" d="M0 0 C-7.5 -3.500 -7.5 -12 0 -17 C7.5 -12 7.5 -3.500 0 0 Z" transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (side * (a - 62)).toFixed(0) + ')" fill="' + (a % 2 ? "#FFC21F" : "#FFD65C") + '" stroke-width="2.6"/>'; };
  [-1, 1].forEach(function(s){ [134, 109, 84, 59, 34].forEach(function(a){ o += leaf(a, s); }); });
  let band = ""; for (let j = 0; j < 2; j++) for (let i = 0; i < 12; i++) if ((i + j) % 2) band += '<rect x="' + (22 + i * 7) + '" y="' + (84 + j * 8) + '" width="7" height="8"/>';
  return o + '<rect data-k="1" x="20.500" y="82.500" width="87" height="19" rx="4" fill="#fff"/><g fill="' + INK + '" stroke="none">' + band + '</g>' +
    '<path data-k="1" d="M64 33 C70 32 73 36 78 37 C83 38 85 43 86 48 C87 53 91 56 90 61 C89 66 88 70 84 74 C80 78 77 81 71 82 C66 83 61 85 56 82 C51 80 46 79 43 74 C40 69 37 66 38 60 C39 55 39 50 42 45 C45 40 49 38 54 36 C57 35 60 33 64 33 Z" fill="#E8384F"/>' +
    '<circle cx="64" cy="58.500" r="17.500" fill="#C9243C" stroke-width="2.4"/><path d="M55 58.500 L61.500 65.500 L74 51.500" fill="none" stroke="' + INK + '" stroke-width="10"/><path d="M55 58.500 L61.500 65.500 L74 51.500" fill="none" stroke="#fff" stroke-width="5.200"/>' + sparkle(64, 23, 5.4);
};
// ---------- "What's that verse again?" (where-places.js): the place itself, a whole land, a whole chapter ----------
G.whPlace = function(){ // Found the place!: the open book, and the one line it is written on
  return '<path data-under="1" d="M64 89 C54 81 37 80 24 84 V95 C38 91 54 92 64 100 C74 92 90 91 104 95 V84 C91 80 74 81 64 89 Z" fill="#8A4B22"/>' +
    '<path data-under="1" d="M64 57 C54 49 40 48 27 52 V87 C40 83 54 84 64 92 Z" fill="#FFF6E0"/><path data-under="1" d="M64 57 C74 49 88 48 101 52 V87 C88 83 74 84 64 92 Z" fill="#FFEBC2"/>' +
    '<path d="M34 60 C42 58 50 59 57 62 M34 68 C42 66 50 67 57 70 M34 76 C42 74 50 75 57 78 M71 62 C78 59 86 58 94 60 M71 78 C78 75 86 74 94 76" fill="none" stroke="#B99A66" stroke-width="2.6"/>' +
    '<path d="M71 70.5 C78 67.5 86 66.5 94 68.5" fill="none" stroke="' + INK + '" stroke-width="8.4"/><path d="M71 70.5 C78 67.5 86 66.5 94 68.5" fill="none" stroke="#FFC21F" stroke-width="4.6"/>' +
    '<path data-k="1" d="M82 65 C73 53 67 47 67 38.5 C67 30 74 24 82 24 C90 24 97 30 97 38.5 C97 47 91 53 82 65 Z" fill="#E8384F"/><path d="M72.5 38 C73 33.5 76 30.8 80 30" fill="none" stroke="#FF9AA6" stroke-width="2.8"/><circle cx="82" cy="39" r="6" fill="#fff" stroke-width="2.4"/>' +
    sparkle(43, 37, 7) + sparkle(56, 27, 4);
};
G.whCity = function(){ // End of that chapter!: its last page, every verse found, the ribbon laid in (the id stays wh_city, so nobody loses it)
  let o = '<rect data-under="1" x="38" y="27" width="50" height="76" rx="5" fill="#E2C68E" transform="rotate(6 63 65)"/>' +
    '<rect data-k="1" x="35" y="25" width="52" height="77" rx="5" fill="#FFF6E0"/><path d="M43 36 H62" stroke="#8A4B22" stroke-width="4.6"/>';
  [48, 59, 70, 81].forEach(function(y, n){ o += '<circle cx="44" cy="' + y + '" r="3.3" fill="#FFC21F" stroke-width="2"/><path d="M52 ' + y + ' H' + [78, 78, 62, 56][n] + '" stroke="#B99A66" stroke-width="3"/>'; });
  return o + '<path data-under="1" d="M69 20 H80 V43 L74.5 38 L69 43 Z" fill="#E8384F"/>' +
    '<circle data-k="1" cx="80" cy="83" r="17.5" fill="#2FC463"/><path d="M68.5 75 A14 14 0 0 1 77 69.4" fill="none" stroke="#B6F2C8" stroke-width="2.8"/>' +
    '<path d="M71.5 83.5 L78 90 L89 76.5" fill="none" stroke-width="10"/><path d="M71.5 83.5 L78 90 L89 76.5" fill="none" stroke="#fff" stroke-width="5"/>' + sparkle(102, 45, 6) + sparkle(24, 66, 5);
};
G.whLand = function(){ // Through all the land!: the way through every town, drawn on one map
  const way = 'M35 86 C35 74 48 80 50 70 C52 60 42 58 47 50 C52 43 63 50 65 60 C67 71 77 76 82 68 C85 63 83 58 84 53';
  return '<path data-k="1" d="M25 47 L51 38 V90 L25 98 Z" fill="#BFE89A"/><path data-k="1" d="M51 38 L77 47 V98 L51 90 Z" fill="#8FD06A"/><path data-k="1" d="M77 47 L103 38 V90 L77 98 Z" fill="#BFE89A"/>' +
    '<path d="M78.5 87 C84 82 92 84 101.5 79 V89 L78.5 96.4 Z" fill="#5FC4F5" stroke="none"/><path d="M64 90 V83" stroke-width="3"/><circle cx="64" cy="79.5" r="5" fill="#2FA04B" stroke-width="2.2"/><path d="M35.5 69 V63" stroke-width="3"/><circle cx="35.5" cy="59.5" r="5" fill="#2FA04B" stroke-width="2.2"/>' +
    '<path d="' + way + '" fill="none" stroke="#fff" stroke-width="7"/><path d="' + way + '" fill="none" stroke="#E8384F" stroke-width="3.6" stroke-dasharray="0.1 7"/><path d="' + way + '" fill="none" stroke="#E8384F" stroke-width="3" stroke-dasharray="4 5.5"/>' +
    '<circle cx="35" cy="86" r="4.6" fill="#FFD23F" stroke-width="2.4"/><circle cx="50" cy="70" r="4.6" fill="#FFD23F" stroke-width="2.4"/><circle cx="65" cy="60" r="4.6" fill="#FFD23F" stroke-width="2.4"/>' +
    '<path d="M84 56 V25" stroke-width="4"/><path data-k="1" d="M85 24 L104 30.5 L85 38 Z" fill="#E8384F"/>' + sparkle(39, 32, 6) + sparkle(62, 28, 4);
};

G.whAll = function(){ // Not one failed!: every arrow in the middle
  const arrow = (r, x, y, c) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')"><path d="M0 0 V-37" fill="none" stroke-width="7.4"/><path d="M0 0 V-37" fill="none" stroke="#C98A4B" stroke-width="3.4"/><path data-k="1" d="M0 -27 L-8 -35 V-50 L0 -42 L8 -50 V-35 Z" fill="' + c + '"/></g>';
  return '<path data-under="1" d="M47 90 L36 107 M81 90 L92 107" fill="none" stroke-width="10"/><path d="M47 90 L36 107 M81 90 L92 107" fill="none" stroke="#A9653A" stroke-width="5"/>' +
    '<circle data-k="1" cx="64" cy="69" r="33" fill="#FFFFFF"/><circle cx="64" cy="69" r="24.5" fill="#4DA3EE" stroke-width="2.4"/><circle cx="64" cy="69" r="16" fill="#FFFFFF" stroke-width="2.4"/><circle cx="64" cy="69" r="8.6" fill="#FFC21F" stroke-width="2.4"/>' +
    arrow(-34, 61.5, 70, "#E8384F") + arrow(38, 67, 70.5, "#2FC463") + arrow(2, 64.4, 67, "#FFD23F") + sparkle(26, 36, 6) + sparkle(104, 48, 5);
};
G.whFast = function(){ // Read on the run!: the writing itself is running
  return '<path d="M18 60 H34 M14 72 H30 M20 84 H33" fill="none" stroke-width="8"/><path d="M18 60 H34 M14 72 H30 M20 84 H33" fill="none" stroke="#FFFFFF" stroke-width="3.8"/>' +
    '<path data-under="1" d="M56 80 L45 91 L52 101 M72 80 L85 88 L80 101" fill="none" stroke-width="10.5"/><path d="M56 80 L45 91 L52 101 M72 80 L85 88 L80 101" fill="none" stroke="#E2B26A" stroke-width="5.6"/>' +
    '<path data-k="1" d="M43 104 C43 97 50 95 54 98 L63 102 C66 104 65 108 61 108 H46 C44 108 43 106 43 104 Z" fill="#E8384F"/><path data-k="1" d="M72 104 C72 97 79 95 83 98 L92 102 C95 104 94 108 90 108 H75 C73 108 72 106 72 104 Z" fill="#E8384F"/>' +
    '<g transform="rotate(9 64 54)"><path data-k="1" d="M42 27 H86 V80 H42 Z" fill="#FFF6E0"/><path d="M50 40 H78 M50 49 H78 M50 58 H70" fill="none" stroke="#B99A66" stroke-width="3.6"/><path d="M50 67 H78" fill="none" stroke-width="9"/><path d="M50 67 H78" fill="none" stroke="#FFC21F" stroke-width="5"/>' +
    '<rect data-k="1" x="35" y="20" width="58" height="12" rx="6" fill="#E9C98B"/><rect data-k="1" x="35" y="75" width="58" height="12" rx="6" fill="#E9C98B"/></g>' + sparkle(101, 42, 6.5) + sparkle(29, 38, 5);
};
G.whUp = function(){ // Ever brighter!: the way goes up into the sun
  let o = ''; for (let i = 0; i < 9; i++){ const a = Math.PI * (1 + i / 8), c = Math.cos(a), s = Math.sin(a), l = i % 2 ? 37 : 43; o += '<path d="M' + (64 + c * 29).toFixed(1) + ' ' + (61 + s * 29).toFixed(1) + ' L' + (64 + c * l).toFixed(1) + ' ' + (61 + s * l).toFixed(1) + '" fill="none" stroke-width="9.6"/><path d="M' + (64 + c * 29).toFixed(1) + ' ' + (61 + s * 29).toFixed(1) + ' L' + (64 + c * l).toFixed(1) + ' ' + (61 + s * l).toFixed(1) + '" fill="none" stroke="#FFE27A" stroke-width="5"/>'; }
  return o + '<circle data-k="1" cx="64" cy="60" r="23" fill="#FFC21F"/><path d="M49.5 57 A15 15 0 0 1 60 46" fill="none" stroke="#FFF3C0" stroke-width="3.4"/>' +
    '<path data-k="1" d="M20 78 C32 62 50 60 64 68 C78 60 96 62 108 78 C104 92 88 106 64 108 C40 106 24 92 20 78 Z" fill="#5FCB4D"/><path d="M30 82 C38 74 48 72 56 74 M98 82 C90 74 80 72 72 74" fill="none" stroke="#2F9E3A" stroke-width="2.6"/>' +
    '<path data-k="1" d="M61 68 C70 74 52 80 58 88 C61 93 48 98 44 104 C50 107 72 109 82 105 C84 97 74 94 73 88 C72 81 80 75 67 68 Z" fill="#FFF6E0"/>';
};

// ---------- the badge frame ----------
const RIMS = {
  showdown: ["#FFE27A", "#D99000"], origin: ["#7CC0FF", "#0A5BD3"], goal: ["#6BF0C8", "#0E8F6E"], impostor: ["#FF9DB0", "#B3152B"], stamp: ["#E3C4FF", "#7424C9"], together: ["#FFFFFF", "#8FB4E8"], where: ["#FFFFFF", "#D09A2C"],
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
  { key: "tracks",        name: "On sea and on land!",       glyph: G.tracks,        disc: "#8FD6FA", rim: "showdown", used: "showdown_tracks" },
  { key: "first_light",   name: "First light!",              glyph: G.firstLight,    disc: "#FF9A6B", rim: "origin",   used: "origin_first_light" },
  { key: "words_100",     name: "Every word counts! (100)",  glyph: wordsGlyph("100"), disc: "#2B5BD7", rim: "bronze", used: "origin_words_100" },
  { key: "words_500",     name: "Every word counts! (500)",  glyph: wordsGlyph("500"), disc: "#2B5BD7", rim: "silver", used: "origin_words_500" },
  { key: "words_1000",    name: "Every word counts! (1,000)", glyph: wordsGlyph("1000"), disc: "#2B5BD7", rim: "gold",   used: "origin_words_1000" },
  { key: "words_5000",    name: "Every word counts! (5,000)", glyph: wordsGlyph("5000"), disc: "#2B5BD7", rim: "diamond", used: "origin_words_5000" },
  { key: "first_chapter", name: "Firstfruits!",              glyph: G.firstChapter,  disc: "#FFE2A3", rim: "origin",   used: "origin_first_chapter" },
  { key: "letters",       name: "12 blessings!",             glyph: G.letters,       disc: "#7B61FF", rim: "origin",   fit: { s: 0.9 }, used: "origin_letters" },
  { key: "blackout",      name: "Hidden in my heart!",       glyph: G.blackout,      disc: "#3A2A7A", rim: "origin",   fit: { s: 0.9 }, used: "origin_blackout" },
  { key: "all_chapters",  name: "Rv 22:18-19!",              glyph: G.allChapters,   disc: "#3B3F9A", rim: "origin",   fit: { s: 0.9 }, used: "origin_all_chapters" },
  { key: "second_translation", name: "Another tongue!",          glyph: G.secondTranslation, disc: "#FFD15C", rim: "origin", used: "origin_second_translation" },
  { key: "goal_kept",     name: "Kept my word!",             glyph: G.key,           disc: "#6C3FD9", rim: "goal",     fit: { s: 0.86 }, used: "goal_kept" },
  { key: "rv_grit",       name: "True Grit!",                glyph: G.grit,          disc: "#FF8A4C", rim: "goal",     fit: { s: 0.88, dy: 1 }, used: "rv_grit" },
  { key: "imp_first", name: "Come and see!", glyph: G.impFirst, disc: "#3A2A7A", rim: "impostor", used: "imp_first" },
  { key: "imp_vote", name: "Found them false!", glyph: G.impVote, disc: "#2B5BD7", rim: "impostor", fit: { s: 0.84, dx: -1, dy: -1 }, used: "imp_vote" },
  { key: "imp_catch", name: "Hurled down!", glyph: G.impCatch, disc: "#2E3A8C", rim: "impostor", fit: { s: 0.92 }, used: "imp_catch" },
  { key: "imp_blameless", name: "Blameless!", glyph: G.impBlameless, disc: "#5CC4F5", rim: "impostor", fit: { s: 0.86 }, used: "imp_blameless" },
  { key: "imp_escape", name: "In sheep's clothing!", glyph: G.impEscape, disc: "#7ED957", rim: "impostor", fit: { s: 0.94, dy: 1 }, used: "imp_escape" },
  { key: "imp_caught", name: "Out in the open!", glyph: G.impCaught, disc: "#26306B", rim: "impostor", used: "imp_caught" },
  { key: "imp_steal", name: "Searched it out!", glyph: G.impSteal, disc: "#6A3DE8", rim: "impostor", fit: { s: 0.86, dy: 1 }, used: "imp_steal" },
  { key: "imp_both", name: "Shrewd and innocent!", glyph: G.impBoth, disc: "#FF9A6B", rim: "impostor", fit: { s: 0.84, dx: -2 }, used: "imp_both" },
  { key: "imp_days", name: "Met together again!", glyph: G.impDays, disc: "#7B61FF", rim: "impostor", fit: { s: 0.88, dy: 1 }, used: "imp_days" },
  { key: "imp_rounds", name: "Endured patiently!", glyph: G.impRounds, disc: "#1FA89A", rim: "impostor", fit: { s: 0.94 }, used: "imp_rounds" },
  { key: "imp_topics", name: "Caught every kind!", glyph: G.impTopics, disc: "#23B5E8", rim: "impostor", fit: { s: 0.93, dy: 2 }, used: "imp_topics" },
  { key: "st_first", name: "Take the scroll!", glyph: G.stFirst, disc: "#2B5BD7", rim: "stamp", fit: { s: 0.86, dy: 1 }, used: "st_first" },
  { key: "st_match", name: "Let us rejoice!", glyph: G.stMatch, disc: "#FF6FA8", rim: "stamp", fit: { s: 0.94, dy: 1 }, used: "st_match" },
  { key: "st_clean", name: "Bright and clean!", glyph: G.stClean, disc: "#2F8BFF", rim: "stamp", fit: { s: 0.9, dy: -2 }, used: "st_clean" },
  { key: "st_run", name: "Hold on!", glyph: G.stRun, disc: "#E8384F", rim: "stamp", fit: { s: 0.77, dy: -7 }, used: "st_run" },
  { key: "st_back", name: "More than at first!", glyph: G.stBack, disc: "#3A2A7A", rim: "stamp", fit: { s: 0.9, dy: 1 }, used: "st_back" },
  { key: "st_many", name: "Like rushing waters!", glyph: G.stMany, disc: "#FFD98A", rim: "stamp", used: "st_many" },
  { key: "st_whole", name: "Never grew weary!", glyph: G.stWhole, disc: "#8FD6FA", rim: "stamp", used: "st_whole" },
  { key: "st_heart", name: "Sweet as honey!", glyph: G.stHeart, disc: "#6A3DE8", rim: "stamp", fit: { s: 0.96, dy: 1 }, used: "st_heart" },
  { key: "st_days", name: "Day and night!", glyph: G.stDays, disc: "#FF9A6B", rim: "stamp", used: "st_days" },
  { key: "st_book", name: "Trustworthy and true!", glyph: G.stBook, disc: "#7ED957", rim: "stamp", fit: { s: 0.96 }, used: "st_book" },
  { key: "wh_place", name: "Found the place!", glyph: G.whPlace, disc: "#2C5FB8", rim: "where", fit: { s: 0.87, dy: 1 }, used: "wh_place" },
  { key: "wh_land", name: "Through all the land!", glyph: G.whLand, disc: "#2FA8C9", rim: "where", fit: { s: 0.84, dy: 1 }, used: "wh_land" },
  { key: "wh_city", name: "End of that chapter!", glyph: G.whCity, disc: "#2F7FD6", rim: "where", fit: { s: 0.88 }, used: "wh_city" },
  { key: "wh_all", name: "Not one failed!", glyph: G.whAll, disc: "#1F6FC4", rim: "where", fit: { s: 0.9, dy: 1 }, used: "wh_all" },
  { key: "wh_fast", name: "Read on the run!", glyph: G.whFast, disc: "#38A5DC", rim: "where", fit: { s: 0.88, dy: 0 }, used: "wh_fast" },
  { key: "wh_up", name: "Ever brighter!", glyph: G.whUp, disc: "#3E8FE0", rim: "where", fit: { s: 0.9, dy: 1 }, used: "wh_up" },
  { key: "best_self", name: "Put on the new self!", glyph: G.bestSelf, disc: "#3FAE5A", rim: "together", fit: { s: 0.86, dx: -1, dy: 3 }, used: "best_self" },
  { key: "vl_met", name: "Two or three gathered!", glyph: G.met, disc: "#5CC4F5", rim: "together", fit: { s: 0.8, dy: 2 }, used: "vl_met" },
  { key: "stk_all", name: "Every good gift!", glyph: G.stk, disc: "#F58FB0", rim: "together", fit: { s: 0.82, dy: 1 }, used: "stk_all" },
  { key: "fi_net", name: "The net held!", glyph: G.net, disc: "#1F7FC9", rim: "together", fit: { s: 0.84, dy: 1 }, used: "fi_net" },
  { key: "rc_race", name: "Finish the race!", glyph: G.course, disc: "#14919B", rim: "together", fit: { s: 0.86, dy: 1 }, used: "rc_race" },
  { key: "all_one", name: "We are one!", glyph: G.allOne, disc: "#1D3F9E", rim: "together", used: "all_one" },
  { key: "str_clean", name: "Without spot!", glyph: G.tSpot, disc: "#1F5FC8", rim: "stamp", fit: { s: 0.94 }, title: "clean" },
  { key: "str_sealed", name: "Sealed to the end!", glyph: G.tSealed, disc: "#3B79E0", rim: "stamp", fit: { s: 0.86 }, title: "sealed" },
  { key: "str_swift", name: "Quick to hear!", glyph: G.tSwift, disc: "#0E8F7E", rim: "stamp", fit: { s: 0.88, dx: 1 }, title: "swift" },
  { key: "str_steps", name: "Steady steps!", glyph: G.tSteps, disc: "#3FAE5A", rim: "stamp", fit: { s: 0.84 }, title: "steps" },
  { key: "str_whole", name: "Not one is missing!", glyph: G.tWhole, disc: "#FF9A3C", rim: "stamp", fit: { s: 0.92 }, title: "whole" },
  { key: "str_found", name: "Lost and found!", glyph: G.tFound, disc: "#7A4BE0", rim: "stamp", fit: { s: 0.86, dx: -3, dy: -2 }, title: "found" },
  { key: "str_strong", name: "From strength to strength!", glyph: G.tStrong, disc: "#FFB3C7", rim: "stamp", fit: { s: 0.94 }, title: "strong" },
  { key: "str_again", name: "Up again!", glyph: G.tAgain, disc: "#2FA8C9", rim: "stamp", fit: { s: 0.92 }, title: "again" },
  { key: "str_lamp", name: "Faithful in little!", glyph: G.tLamp, disc: "#24346E", rim: "stamp", fit: { s: 0.88 }, title: "lamp" },
  { key: "str_deep", name: "Into the deep!", glyph: G.tDeep, disc: "#A9DCFB", rim: "stamp", fit: { s: 0.96 }, title: "deep" },
  { key: "str_kept", name: "Treasured in the heart!", glyph: G.tKept, disc: "#FFE2A3", rim: "stamp", fit: { s: 0.9 }, title: "kept" },
  { key: "str_listen", name: "Sat and listened!", glyph: G.tListen, disc: "#C6EBA8", rim: "stamp", fit: { s: 0.94 }, title: "listen" },
  { key: "str_voice", name: "With one voice!", glyph: G.tVoice, disc: "#7A3FD0", rim: "together", fit: { s: 0.8, dy: -5 }, title: "voice" },
  { key: "str_stones", name: "Living stones!", glyph: G.tStones, disc: "#A9DCFB", rim: "together", fit: { s: 0.9 }, title: "stones" },
  { key: "str_cord", name: "A threefold cord!", glyph: G.tCord, disc: "#1D3F9E", rim: "together", fit: { s: 0.88 }, title: "cord" }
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
