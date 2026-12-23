// check-v2730 — the page names under the hero logo sit on the logo's figure (v2.73.0).
// The owner, 23 Dec 2026: "“Home” and “Origin” wordings under the Hero logo
// should align to the middle of the human in the logo".
// Cause: letter-spacing adds space after every letter, the last one
// too, so a centred word's letters sit half a space left; a text-indent
// of the same size puts them back. grand.css set .14em spacing but kept
// app.css's .42em indent, so "HOME" and "ORIGIN" sat .14em (about 3px)
// right of the figure. The same mismatch, smaller, was on the game names.
// Fails if: any rule that sets letter-spacing on .logo-band-word does
// not set an equal text-indent; the figure in the logo picture is not
// at the middle of the picture (measured from its pixels, so a new logo
// with an off-centre figure is caught); or the pages stop centring the
// word under the picture in one column.
// node tests/check-v2730.js
const fs = require("fs"), path = require("path"), zlib = require("zlib");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }

// 1 · every .logo-band-word rule: indent = spacing
const sources = ["app.css", "grand.css", "comic.css", "game-frame.css", "origin.html", "home.html", "index.html", "impostor.html", "fast-victorious.html", "stamp.html"];
let rules = 0;
sources.forEach(f => {
  const s = read(f).replace(/\/\*[\s\S]*?\*\//g, "");
  const re = /([^{}]*)\{([^{}]*)\}/g; let m;
  while ((m = re.exec(s))){
    const sel = m[1], body = m[2];
    if (!/\.logo-band-word\s*$/.test(sel.split(",").pop()) && !sel.split(",").some(x => /\.logo-band-word\s*$/.test(x))) continue;
    const ls = (body.match(/letter-spacing:\s*([-.\d]+(?:em|px)?)/) || [])[1];
    if (!ls) continue;
    rules++;
    let ti = (body.match(/text-indent:\s*([-.\d]+(?:em|px)?)/) || [])[1];
    if (sel.split(",").length > 1){ // a shared heading rule: a later .logo-band-word rule of its own must set the indent
      const later = s.slice(m.index + m[0].length).match(/(^|\})\s*\.logo-band-word\{([^}]*)\}/);
      ti = later ? (later[2].match(/text-indent:\s*([-.\d]+(?:em|px)?)/) || [])[1] : undefined;
    }
    const num = v => v === undefined ? NaN : parseFloat(v);
    check(f + ": '" + sel.trim().replace(/\s+/g, " ").slice(-60) + "' indent (" + ti + ") = spacing (" + ls + ")", ti !== undefined && num(ti) === num(ls) && ti.replace(/^-?[.\d]+/, "") === ls.replace(/^-?[.\d]+/, ""));
  }
});
check("found the page-name rules (app, grand, comic, game frame, Origin)", rules >= 5);
check("Home and Origin's word rule (grand.css) is .14em / .14em", /body\.grand \.logo-band-word\{[^}]*letter-spacing:\.14em; text-indent:\.14em/.test(read("grand.css")));

// 2 · the figure is at the middle of the logo picture
function png(file){
  const b = fs.readFileSync(path.join(root, file));
  let p = 8, w, h, ct, bd, idat = [];
  while (p < b.length){ const len = b.readUInt32BE(p), type = b.toString("ascii", p + 4, p + 8), d = b.slice(p + 8, p + 8 + len);
    if (type === "IHDR"){ w = d.readUInt32BE(0); h = d.readUInt32BE(4); bd = d[8]; ct = d[9]; }
    if (type === "IDAT") idat.push(d); p += 12 + len; }
  const raw = zlib.inflateSync(Buffer.concat(idat)), bpp = ct === 6 ? 4 : ct === 2 ? 3 : 0, stride = w * bpp, out = Buffer.alloc(h * stride);
  if (bd !== 8 || !bpp) return null;
  for (let y = 0; y < h; y++){ const f = raw[y * (stride + 1)], line = raw.slice(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++){ const a = x >= bpp ? out[y * stride + x - bpp] : 0, up = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0;
      let v = line[x];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4){ const pp = a + up - c, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      out[y * stride + x] = v & 255; } }
  return { w, h, bpp, px: out };
}
const img = png("assets/logo-full.png");
check("the logo picture is an 8-bit RGBA PNG", img && img.bpp === 4);
if (img){
  // the head: the opaque rows from the top until the arms appear (the run first widens past twice the head)
  const run = y => { let a = -1, z = -1; for (let x = 0; x < img.w; x++) if (img.px[(y * img.w + x) * 4 + 3] > 128){ if (a < 0) a = x; z = x; } return [a, z]; };
  let top = 0; while (run(top)[0] < 0) top++;
  const centres = []; let maxW = 0;
  for (let y = top; y < top + 200; y++){ const [a, z] = run(y); const wdt = z - a; if (maxW && wdt > 2.2 * maxW) break; maxW = Math.max(maxW, wdt); centres.push((a + z) / 2); }
  const fig = centres.reduce((s, v) => s + v, 0) / centres.length, mid = (img.w - 1) / 2;
  check("found the figure's head (" + centres.length + " rows)", centres.length > 20);
  check("the figure is within 1px of the picture's middle (figure " + fig.toFixed(2) + ", middle " + mid + ")", Math.abs(fig - mid) <= 1);
}

// 3 · picture and word share one centred column
check("the band centres the picture and the word in one column", /\.logo-band\.with-word\{[^}]*flex-direction:column; align-items:center/.test(read("app.css")) && /\.logo-band-word\{[^}]*width:100%; text-align:center/.test(read("app.css")));
check("Origin's band is a centred column too", /\.logo-band\{[^}]*flex-direction:column; align-items:center/.test(read("origin.html")));

console.log(fail ? `check-v2730: ${pass} passed, ${fail} FAILED` : `check-v2730: all ${pass} passed`);
process.exit(fail ? 1 : 0);
