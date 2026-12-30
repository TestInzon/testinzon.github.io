// check-v2-cosy: the warm look of the world and of My house (cosy.css, cosy.js; the owner, 30 Dec 2026). Fails if:
//   · a word's colour reads at less than 4.5 on a ground it stands on, in the light or in the dark theme
//   · a line of cosy.css counts without the switch in cosy.js, so that the way back in one step wouldn't take it all
//   · something in it blurs (the heaviest thing there is for a slow phone), or moves by itself without an end
//   · the wax edge isn't one closed line, cuts into the window, or stands out further than a phone has room for
//   · a page of the two loads one of the two files without the other, or before the sheets it lies over        node tests/check-v2-cosy.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0; const bad = [], check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : "  " + JSON.stringify(x))); };
const css = read("cosy.css").replace(/\/\*[\s\S]*?\*\//g, ""), ON = "html:is(#k#k#k#k, .cosy)";
const vars = sel => { const i = css.indexOf(sel + "{"); if (i < 0) return {}; const o = {}; css.slice(i + sel.length + 1, css.indexOf("}", i)).replace(/(--[\w-]+):\s*([^;]+);/g, (m, k, v) => { o[k] = v.trim(); }); return o; };
const light = vars(ON), dark = Object.assign({}, light, vars(ON + '[data-theme="dark"]'));
const value = (V, x) => { for (let i = 0; i < 6; i++){ const m = /^var\((--[\w-]+)\)$/.exec(x); if (!m) break; x = V[m[1]]; } return x.length === 4 ? "#" + x.slice(1).replace(/./g, "$&$&") : x; };
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }, reads = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const TILE = "#46260E", PAIRS = [["--ink", ["--surface", "--inset", "--inset-2", "--field-bg", "--paper", "--accent-tint", "--rim"]], ["--ink-mid", ["--surface", "--inset", "--field-bg", "--rim"]], ["--ink-light", ["--surface", "--field-bg"]], ["--teal", ["--surface", "--rim"]], ["--berry", ["--surface", "--inset"]], ["--accent", ["--surface", "--field-bg"]], ["--on-accent", ["--accent"]], ["--honey-ink", ["--honey"]], ["--green-text", ["--green-tint"]]];
for (const [name, V] of [["light", light], ["dark", dark]]){
  for (const [ink, grounds] of PAIRS) for (const g of grounds){ const a = value(V, "var(" + ink + ")"), b = value(V, "var(" + g + ")"), r = reads(a, b); check(`${name}: ${ink} on ${g} reads`, r >= 4.5, [a, b, +r.toFixed(2)]); }
  for (const t of ["coral", "mint", "sky", "honey", "pink", "lilac", "teal"]){ const r = reads(TILE, V["--t-" + t]); check(`${name}: the word on the ${t} tile reads`, r >= 4.5, +r.toFixed(2)); }
}
for (const g of ["#845231", "#8A5733"]) check("the place's name reads on the wood", reads("#FFF6DF", g) >= 4.5, [g, +reads("#FFF6DF", g).toFixed(2)]);
/* every line behind the switch. The parts that only exist once cosy.js has drawn them may stand alone */
const rules = []; { let depth = 0, from = 0; const flat = css.replace(/@media[^{]*\{|@container[^{]*\{/g, m => "\u0001".repeat(m.length)); let s = ""; for (const c of flat){ if (c === "{"){ depth++; if (depth === 1){ rules.push(s.replace(/[\u0001}]/g, "").trim()); s = ""; continue; } } else if (c === "}"){ if (depth > 0) depth--; s = ""; continue; } if (!depth) s += c; } }
const split = s => { const o = []; let d = 0, t = ""; for (const c of s){ if (c === "(") d++; if (c === ")") d--; if (c === "," && !d){ o.push(t); t = ""; } else t += c; } o.push(t); return o.map(x => x.trim()).filter(Boolean); };
const loose = rules.flatMap(split).filter(s => !s.startsWith(ON) && !/^\.cosy-seal\b|^@keyframes cosy[A-Z]/.test(s)); check("every line counts only while cosy.js has switched it on", !loose.length, loose.slice(0, 6));
check("there are lines to look at", rules.length > 90, rules.length);
check("nothing blurs", !/blur\(/.test(css) && !/backdrop-filter:(?!none)/.test(css)); check("nothing moves on and on", !/infinite/.test(css));
/* the edge */
const js = read("cosy.js"), w = {}; new Function("window", "globalThis", js)(w, w); const T = w.TPCosy; check("the switch is there", T && typeof T.ON === "boolean" && /var ON = /.test(js));
for (const [W, H, r, lobe, up] of [[362, 408, 30], [362, 200, 26, 34, 4.6], [292, 180, 26, 34, 4.6], [440, 620, 30], [340, 150, 26, 34, 4.6], [760, 700, 30], [390, 520, 30]]){
  const pad = 18, d = T.edge(W, H, r, pad, lobe, up), n = d.match(/-?[\d.]+/g).map(Number), out = []; check(`edge ${W}x${H}: one closed line`, /^M/.test(d) && /z$/.test(d) && (d.match(/M/g) || []).length === 1 && n.every(isFinite));
  for (let i = 0; i < n.length; i += 2){ const x = n[i] - pad, y = n[i + 1] - pad; out.push(Math.max(-x, x - W, -y, y - H)); }
  check(`edge ${W}x${H}: it stands out by no more than there is room (16 px; the drawn wave is three quarters of that)`, Math.max(...out) <= 16, Math.max(...out)); const q = out.filter(v => v < -r * .3 - 1); check(`edge ${W}x${H}: it never cuts into the window`, !q.length, q.slice(0, 3));
  check(`edge ${W}x${H}: the same size gives the same edge`, d === T.edge(W, H, r, pad, lobe, up)); check(`edge ${W}x${H}: waves of about one length`, Math.abs(2 * (W + H) / (d.match(/C/g) || []).length - (lobe || 54)) < 9, 2 * (W + H) / (d.match(/C/g) || []).length);
}
/* the pages */
for (const f of ["square.html", "house.html"]){ const h = read(f), a = h.indexOf('href="cosy.css'), b = h.indexOf('src="cosy.js'), last = [...h.matchAll(/rel="stylesheet" href="([\w-]+\.css)/g)].pop(); check(f + ": both files", a > 0 && b > 0); check(f + ": cosy.css is the last sheet in the head", last && last[1] === "cosy.css", last && last[1]); check(f + ": switched on before the page is drawn", b < h.indexOf("<body")); }
bad.forEach(x => console.log("FAIL  " + x)); console.log(bad.length ? bad.length + " FAILED, " + pass + " passed" : "ALL PASS (" + pass + ")"); process.exit(bad.length ? 1 : 0);
