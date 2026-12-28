// check-v2-wide-logo.js: the wide "13 Pages" is the big logo everywhere it stands (v2.571.0).
// The owner, 27 Dec 2026, of three versions: "I like the #2 calm letters one"; the day before: "Better if '13 Pages' in the same
// style without changing the style of the 13", "the black needs to be alpha".
// Fails if: the 13 in it differs from the owner's dove (tools/dove-solid.svg) by as much as one number; the white and the blue one
// have another outline; something lies behind the letters; the ink isn't in the middle of the picture (the page's name stands
// under its middle); a page would pull it out of shape; a page still shows the old big logo; a light page would show the
// white one, where nobody can see it, or a blue ground the blue one; or the band of light is white on the white logo.
//   node tests/check-v2-wide-logo.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : (fail++, console.log("FAIL  " + n + (x === undefined ? "" : ": " + x))); };
const W = read("assets/logo-wide-white.svg"), B = read("assets/logo-wide-blue.svg"), paths = s => [...s.matchAll(/<path d="([^"]+)"/g)].map(m => m[1]);

const bare = s => s.replace(/<defs>[\s\S]*?<\/defs>/, ""), stops = s => [...s.matchAll(/<stop offset="([\d.]+)" stop-color="#(\w{6})"/g)].map(m => [+m[1], parseInt(m[2].slice(0, 2), 16) * .2126 + parseInt(m[2].slice(2, 4), 16) * .7152 + parseInt(m[2].slice(4), 16) * .0722]);
const dove = paths(read("tools/dove-solid.svg"));
check("the 13 is the owner's dove, number for number", dove.length === 2 && paths(W)[0] === dove[0] && paths(W)[1] === dove[1]);
check("five letters follow it", paths(W).length === 7, paths(W).length);
check("the blue one has the same outline", bare(W) === bare(B) && W !== B);
// the owner, 28 Dec 2026: "should we add a slight overhead lighting?": one soft lamp above
[["white", W], ["blue", B]].forEach(([n, s]) => { const l = stops(s); check("the " + n + " one is lightest at the top and only gets deeper on the way down", l.length > 3 && l[0][0] === 0 && l[l.length - 1][0] === 1 && l.every((x, i) => !i || (x[0] > l[i - 1][0] && x[1] < l[i - 1][1])), JSON.stringify(l)); });
check("the light is slight: the foot of the white one is still a light colour", stops(W).pop()[1] > 195, stops(W).pop()[1]);
check("one fill for all letters, nothing behind it", [W, B].every(s => (s.match(/fill="/g) || []).length === 1 && !/<rect|<image|<style|background/.test(s)));

// how far the ink reaches, walked along every curve
let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
paths(W).forEach(d => { let p = [0, 0], at = q => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); };
  for (const [, c, a] of d.matchAll(/([MLHVCZ])([^MLHVCZ]*)/g)){ const v = (a.match(/-?[\d.]+/g) || []).map(Number);
    if (c === "H"){ p = [v[0], p[1]]; at(p); } else if (c === "V"){ p = [p[0], v[0]]; at(p); }
    else if (c === "C") for (let i = 0; i < v.length; i += 6){ for (let k = 1; k <= 50; k++){ const t = k / 50, u = 1 - t; at([0, 1].map(j => u*u*u*p[j] + 3*u*u*t*v[i+j] + 3*u*t*t*v[i+2+j] + t*t*t*v[i+4+j])); } p = [v[i+4], v[i+5]]; }
    else for (let i = 0; i < v.length; i += 2){ p = [v[i], v[i+1]]; at(p); } } });
const [vx, vy, vw, vh] = W.match(/viewBox="([^"]+)"/)[1].split(" ").map(Number), left = x0 - vx, right = vx + vw - x1;
check("the ink stands in the middle of the picture, from side to side", Math.abs(left - right) < vw * .002 && left > 0, [left, right].map(n => n.toFixed(1)));
check("and nothing is cut off above or below", y0 > vy && y1 < vy + vh);
const own = W.match(/ width="(\d+)" height="(\d+)"/).slice(1).map(Number);
check("the size written in it has its shape", Math.abs(own[0] / own[1] - vw / vh) < .002);

const pages = fs.readdirSync(root).filter(f => f.endsWith(".html")), shows = pages.filter(f => /<div class="logo-band/.test(read(f)));
check("found the pages with the big logo", shows.length >= 7, shows.join(" "));
["app.css", "origin.html"].forEach(f => check(f + ": the logo keeps its shape", /\.logo-band img\{[^}]*width:auto; aspect-ratio:1200 \/ 385;/.test(read(f))));
const bands = shows.map(f => [f, read(f).match(/<div class="logo-band[^"]*">(.*?)<\/div>/)[1], (read(f).match(/<body class="([^"]*)"/) || [])[1] || ""]);
bands.forEach(([f, h, body]) => { const imgs = h.match(/<img [^>]*>/g) || [];
  check(f + ": every picture gives its size and says what it is", imgs.length && imgs.every(i => /width="1200" height="385"/.test(i) && /alt="13 Pages/.test(i)));
  if (/\b(grand|game-page)\b/.test(body)) check(f + ": white on its blue ground, in both looks", imgs.length === 1 && /logo-wide-white/.test(imgs[0]));
  else check(f + ": blue on the light page, white on the dark one", imgs.length === 2 && /class="on-light" src="assets\/logo-wide-blue/.test(imgs[0]) && /class="on-dark" src="assets\/logo-wide-white/.test(imgs[1])); });
const all = pages.concat(fs.readdirSync(root).filter(f => /\.(js|css)$/.test(f)));
check("nothing asks for the old big logo any more", all.every(f => !/assets\/logo-full/.test(read(f))), all.filter(f => /assets\/logo-full/.test(read(f))).join(" "));
check("its files are kept, the owner may want it back", ["assets/logo-full.png", "assets/logo-full.webp"].every(f => fs.existsSync(path.join(root, f))));

const css = read("logo-shine.css");
check("one of the two shows, by the look", /html:not\(\[data-theme="dark"\]\) \.logo-shine > img\.on-dark, html\[data-theme="dark"\] \.logo-shine > img\.on-light\{ display:none; \}/.test(css) && css.indexOf("img.on-dark") < css.indexOf("prefers-reduced-motion"));
check("the light that crosses a white logo is blue", /html\[data-theme="dark"\] \.logo-shine, body:is\(\.grand, \.game-page\) \.logo-shine\{ --ray:rgba\(72,156,255/.test(css) && /var\(--ray\) 48%/.test(css));
check("a small shade beneath, on every ground; a pool of light only where it can be seen", /\.logo-shine > img\{ filter:drop-shadow\(/.test(css) && !/(^|\n)\.logo-shine::before/.test(css) && /body:is\(\.grand, \.game-page\) \.logo-shine::before\{/.test(css));
check("the pool stays inside a small phone (271 px of logo in 320)", /@media \(max-width:400px\)\{ [^}]*\.logo-shine::before\{ left:-6%; right:-6%; \}/.test(css));
console.log(fail ? `check-v2-wide-logo: ${pass} passed, ${fail} FAILED` : `check-v2-wide-logo: all ${pass} passed`); process.exit(fail ? 1 : 0);
