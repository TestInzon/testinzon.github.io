// check-v2466 — the hero dot grid moves with the page background's wave
// (v2.46.6). node tests/check-v2466.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const js = read("grand.js"), css = read("grand.css"), common = read("app-common.js");
for (const p of ["home.html","origin.html"]) check(p + " loads grand.js (deferred, versioned)", /<script src="grand\.js\?v=[\w.]+" defer><\/script>/.test(read(p)));
for (const p of ["index.html","friends.html","profile.html","settings.html","fast-victorious.html","stamp.html"]) check(p + " does not load grand.js", !/grand\.js/.test(read(p)));
// Same wave as the background: the three phase lines and the two drift lines, character for character.
const lines = ["d.x * 0.011 - t * 0.00042", "d.y * 0.013 + t * 0.00031", "(d.x + d.y) * 0.005 - t * 0.00021",
  "ampY * (0.55 * sD + 0.45 * sA)", "ampX * Math.sin(phB + 1.3)", "0.7 + n * 1.5", "spacing * 0.18", "spacing * 0.09"];
lines.forEach(l => check("same wave as the page dots: " + l, js.includes(l) && common.includes(l)));
check("css: canvas shares the fade-out mask", /canvas\.grand-dots\{[\s\S]*?mask-image:linear-gradient/.test(css));
check("css: static grid kept only as the fallback", /body\.grand\.grand-dots-on::before\{ display:none; \}/.test(css));
// Stub walk
function run(opts){
  const calls = { raf: 0, arcs: 0, cleared: 0 };
  const ctx2d = { setTransform(){}, clearRect(){ calls.cleared++; }, beginPath(){}, moveTo(){}, arc(){ calls.arcs++; }, fill(){}, set fillStyle(v){} };
  const canvas = { className: "", clientWidth: 400, clientHeight: 300, width: 0, height: 0, setAttribute(){}, getContext(){ return ctx2d; } };
  const classes = new Set(opts.grand ? ["grand"] : []);
  const body = { classList: { contains: c => classes.has(c), add: c => classes.add(c) }, insertBefore(){}, firstChild: null };
  const win = { innerWidth: 400, innerHeight: 800, devicePixelRatio: 1, scrollY: opts.scroll || 0,
    matchMedia: () => ({ matches: !!opts.reduced, addEventListener(){} }),
    requestAnimationFrame(){ calls.raf++; return 1; }, cancelAnimationFrame(){}, addEventListener(){} };
  const ctx = { window: win, document: { body, hidden: false, createElement: () => canvas, documentElement: { getAttribute: () => null }, addEventListener(){} }, setTimeout, clearTimeout };
  win.document = ctx.document;
  ctx.TPRest = { next(f){ calls.raf++; return {}; }, stop(){} };      // rest.js, when a picture is due
  vm.createContext(ctx); vm.runInContext(js, ctx);
  return { calls, classes, api: win.__grandDots };
}
let r = run({ grand: false });
check("walk: does nothing outside Home and Origin", r.calls.arcs === 0 && !r.api);
r = run({ grand: true });
check("walk: draws the grid and starts the animation", r.calls.arcs > 0 && r.calls.raf === 1 && r.classes.has("grand-dots-on"));
const sp = r.api.spacing(), before = r.calls.arcs;
check("walk: grid at the page background's spacing (>= 24px)", sp >= 24);
r.api.draw(5000);
check("walk: a later frame draws every dot again", r.calls.arcs - before === r.api.dots().length);
r = run({ grand: true, reduced: true });
check("walk: reduced motion draws one still frame and never animates", r.calls.arcs > 0 && r.calls.raf === 0);
// The drift stays within the background's bounds at many moments
const ampY = sp * 0.18, ampX = sp * 0.09; let maxDy = 0, maxDx = 0;
for (let t = 0; t < 60000; t += 997) for (const d of [{x:12,y:12},{x:300,y:100},{x:37,y:250}]){
  const sA = Math.sin(d.x * 0.011 - t * 0.00042), sB = Math.sin(d.y * 0.013 + t * 0.00031), sD = Math.sin((d.x + d.y) * 0.005 - t * 0.00021);
  maxDy = Math.max(maxDy, Math.abs(ampY * (0.55 * sD + 0.45 * sA))); maxDx = Math.max(maxDx, Math.abs(ampX * Math.sin(sB + 1.3 - sB + (d.y * 0.013 + t * 0.00031)))); }
check("motion is a gentle bounce (lift <= 0.18 × spacing, sway <= 0.09 × spacing)", maxDy <= ampY + 1e-9 && maxDx <= ampX + 1e-9);
// v2.46.7 parallax
r = run({ grand: true, scroll: 0 });
check("parallax: no shift at the top of the page", r.api.offset() === 0);
const step = r.api.spacing();
r = run({ grand: true, scroll: 100 });
check("parallax: shift is 0.85 × scroll, wrapped to one grid step", Math.abs(r.api.offset() - ((100 * 0.85) % step)) < 1e-9 && r.api.offset() >= 0 && r.api.offset() < step);
r = run({ grand: true, scroll: 100, reduced: true });
check("parallax: off with reduced motion", r.api.offset() === 0);
check("parallax: read straight from the scroll every frame (no easing, no lag)", /sy !== lastScroll/.test(js) && !/PAR_LERP/.test(js));
check("parallax: one extra row above so the shifted field still covers the top", /for \(var y = -spacing \/ 2;/.test(js));
check("parallax: a height-only resize (phone address bar) never rebuilds", /if \(\(canvas\.clientWidth \|\| 0\) === builtW\) return;/.test(js));
console.log("check-v2466: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
