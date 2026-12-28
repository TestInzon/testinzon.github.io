// check-v22220 — a full-screen layer keeps covering the screen while a phone's address bar slides away
// (the owner, 25 December 2026: "the vignette in voting phase seems to lag when Im scrolling down the page").
// inset:0 is as high as the page last heard of; the page hears late (Android when the finger lifts, iPhone in
// steps), so the strip under the bar stays bare and the layer is painted anew. Every fixed full-screen layer
// must be 100lvh high, or carry on below itself (box-shadow:0 160px 0 <its colour>), or be listed here with a reason.
// And what never stops moving on such a layer may only be opacity or transform. node tests/check-v22220.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL " + n); } };
const FINE = {
  ".sd-announce": "words in the middle, nothing painted at the edge",
  "#fvCine": "a film scene of a few seconds that ends by itself, with its own black bar at the bottom",
  ".sf-layer": "a film scene of a few seconds; the red edge that stays (.sf-edge) stands beside it",
  ".vl": "see-through, over the garage's own page, which never scrolls: the address bar has nothing to slide away for",
  ".wo": "only holds the question at the door: what is painted behind it is .wo-veil, 100lvh high",
  ".ph-over": "only holds a sheet in the middle: what is painted behind it is .ph-veil, 100lvh high",
  "#fvConfetti": "loose paper, no edge to see",
  "body.game-page .stage-decor": "not shown any more (game-frame.css)"
};
const files = fs.readdirSync(root).filter(f => /\.(css|html)$/.test(f)), css = {};
for (const f of files){ const s = fs.readFileSync(path.join(root, f), "utf8"); css[f] = (f.endsWith(".html") ? [...s.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join("\n") : s).replace(/\/\*[\s\S]*?\*\//g, ""); }
const all = Object.values(css).join("\n"), frames = {}; for (const m of all.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) frames[m[1]] = m[2];
let seen = 0; const used = new Set();
for (const f of files) for (const m of css[f].matchAll(/([^{}]+)\{([^{}]*)\}/g)){
  const sel = m[1].trim().split("\n").pop().trim(), d = m[2].replace(/\s+/g, " "); if (!/position: ?fixed/.test(d)) continue;
  const full = /(^|[; ])inset: ?0( |;|$)/.test(d) || (/[; ]?top: ?0/.test(d) && /bottom: ?0/.test(d) && /left: ?0/.test(d)) || /(?<!-)height: ?(100(vh|dvh|svh|lvh|%)|calc\(100l?vh \+)/.test(d); if (!full) continue; seen++;
  const tall = /height: ?(calc\()?100lvh/.test(d), skirt = /box-shadow: ?0 1\d\dpx 0 /.test(d); if (FINE[sel]) used.add(sel);
  check(f + " " + sel + " still covers the screen when the address bar slides away (height:100lvh, or a skirt)", tall || skirt || FINE[sel]);
  for (const a of d.matchAll(/animation:([^;]*infinite[^;]*)/g)){ const k = (a[1].match(/[\w-]+/g) || []).find(x => frames[x]); check(f + " " + sel + ": what never stops moves only opacity or transform", k && !frames[k].replace(/(opacity|transform):[^;}]*/g, "").match(/[a-z-]+:/)); }
}
check("it found the layers (" + seen + ")", seen >= 14); check("no reason for a layer that is gone", Object.keys(FINE).every(k => used.has(k)));
check("the vote's dark edge has a layer of its own", /\.cine-mood\{[^}]*will-change:opacity/.test(css["impostor-cine.css"]));
check("no full-screen layer is laid down by script", !fs.readdirSync(root).filter(f => /\.js$/.test(f)).some(f => /position:fixed;[^"']*inset:0/.test(fs.readFileSync(path.join(root, f), "utf8"))));
console.log((fail ? "FAILED" : "OK") + " check-v22220: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
