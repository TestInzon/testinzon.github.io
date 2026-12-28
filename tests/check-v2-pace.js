// check-v2-pace — v2.639.0 · how much a device's chip can do is found out by the site itself (TPGL in app-common.js), and every 3D scene grows lighter one step at a time.
// The owner, 28 Dec 2026: "Animation in the impostor and what not lags on my friend's computer". Here with a pretend chip and a pretend clock:
// a device that keeps up is never touched; a page that is busy itself isn't the chip's fault; a slow chip ends at a pace it can hold, and keeps it for next time.
// node tests/check-v2-pace.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
const bare = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1"); let pass = 0, fail = 0; const check = (n, ok, x = "") => { ok ? pass++ : (fail++, console.log("FAIL  " + n + (x !== "" ? ": " + x : ""))); };
const A = read("app-common.js"), from = A.indexOf("window.TPGL = (function(){"), code = A.slice(from, A.indexOf("\n})();", from) + 6), wait = () => new Promise(r => setImmediate(r));
// need(e): ms the chip needs for a picture at step e; page: ms the page itself is busy for each; hz: the screen; ext: can the chip be asked for its time?
async function run({ need, page = 0, hz = 60, gap = 10, aim = 17, secs = 60, ext = true, store = {}, search = "", cuts = 0 }){
  let now = 1000, sizes = [], T, timers = []; const tick = 1000 / hz;
  const gl = { SYNC_STATUS: 1, SIGNALED: 2, isContextLost: () => false, fenceSync: () => ({ at: now + need(T.eased()) }), getSyncParameter: s => now >= s.at ? 2 : 0, deleteSync(){}, flush(){}, getExtension: () => ext ? { TIME_ELAPSED_EXT: 7, GPU_DISJOINT_EXT: 8 } : null, createQuery: () => ({}), beginQuery(k, q){ gl.q = q; q.ms = need(T.eased()); }, endQuery(){ gl.q.end = 1; }, getQueryParameter: (q, k) => k === 9 ? true : q.ms * 1e6, QUERY_RESULT_AVAILABLE: 9, QUERY_RESULT: 10, getParameter: () => false, deleteQuery(){} };
  const box = { window: {}, document: { createElement: () => ({}) }, Math, WeakMap, Map, JSON, Date, URLSearchParams, location: { search }, performance: { now: () => now }, queueMicrotask, setTimeout: f => { timers.push(f); }, localStorage: { getItem: k => store[k] || null, setItem(k, v){ store[k] = v; } } };
  vm.runInNewContext(code, box); T = box.window.TPGL; const r = { getContext: () => gl, setRenderTarget(){}, setScissorTest(){}, renderLists: { dispose(){} }, domElement: { dataset: {}, isConnected: true, width: 0 }, setDrawingBufferSize(w, h, px){ sizes.push(+px.toFixed(2)); } };
  T.size(r, 100, 100, 2); let last = 0, drawn = [], free = 0, steps = []; const end = now + secs * 1000;
  while (now < end){ now += tick; for (const f of timers.splice(0)) f(); await Promise.resolve(); if (now < free || now - last < gap) continue; if (!T.awake(r, aim)) continue; last = now; drawn.push(now); await Promise.resolve(); free = now + Math.max(page, need(T.eased())) - .5; if (cuts && drawn.length % cuts === 0) T.cut(); if (steps[steps.length - 1] !== T.eased()) steps.push(T.eased()); }
  const L = drawn.filter(t => t > end - 5000), g = L.slice(1).map((t, i) => t - L[i]); return { ease: T.eased(), fps: L.length / 5, even: Math.max(...g) - Math.min(...g), steps, store, sizes, took: T.took(r) };
}
(async () => {
  let x = await run({ need: () => 6 }); check("a quick chip: nothing is ever lighter", x.ease === 0 && x.fps > 58 && !x.store.tp_ease, JSON.stringify(x)); check("and what a picture takes is known", Math.abs(x.took - 6) < .1, x.took);
  x = await run({ need: () => 6, page: 40 }); check("a page that is busy itself: the chip isn't blamed", x.ease === 0, x.ease);
  x = await run({ need: () => 20, gap: 26, aim: 33 }); check("30 a second on purpose, and in time: nothing is lighter", x.ease === 0 && Math.abs(x.fps - 30) < 1, JSON.stringify([x.ease, x.fps]));
  for (const hz of [75, 90, 120, 144]){ x = await run({ need: () => 5, hz }); check("a screen of " + hz + ": nothing is lighter, sixty or more", x.ease === 0 && x.fps >= 59, JSON.stringify([x.ease, x.fps])); x = await run({ need: () => 5, hz, gap: 26, aim: 33 }); check("a screen of " + hz + " in the window: at least 29", x.ease === 0 && x.fps >= 29, JSON.stringify([x.ease, x.fps])); }
  x = await run({ need: e => [22, 15, 12, 12, 8, 8][e] }); check("a chip a little too slow: thinner fur is enough", x.ease === 1 && x.fps > 58, JSON.stringify([x.ease, x.fps]));
  x = await run({ need: e => [45, 34, 27, 27, 15, 9][e] }); check("a slow chip: one step after the other, to a steady 30 with the depth still there", x.ease === 3 && x.steps.join() === "0,1,2,3" && Math.abs(x.fps - 30) < 1 && x.even < 1, JSON.stringify([x.ease, x.steps, x.fps, x.even])); check("a few dots less on the way", x.sizes[0] === 2 && x.sizes[x.sizes.length - 1] < 1.8, x.sizes.join());
  const again = await run({ need: e => [45, 34, 27, 27, 15, 9][e], store: x.store, secs: 6 }); check("next time it begins there", again.steps.join() === "3" && Math.abs(again.fps - 30) < 1, again.steps.join());
  x = await run({ need: e => [80, 70, 60, 60, 26, 12][e] }); check("a very slow one: no fur, everything sharp, still a steady 30", x.ease === 4 && Math.abs(x.fps - 30) < 1, JSON.stringify([x.ease, x.fps]));
  x = await run({ need: () => 90 }); check("one that can't: the scene is told", x.ease === 5, x.ease);
  x = await run({ need: e => [45, 34, 27, 27, 15, 9][e], ext: false }); check("a browser that can't time the chip: found out all the same", x.ease >= 1 && x.fps >= 29, JSON.stringify([x.ease, x.fps]));
  x = await run({ need: e => [22, 15][e] || 9, store: { tp_ease: JSON.stringify({ n: 3, at: Date.now() - 15 * 864e5 }) }, secs: 5 }); check("after two weeks it is found out anew", x.steps[0] === 0, x.steps.join());
  x = await run({ need: () => 90, search: "?film=full" }); check("asked for by the address, for the checks: always the same", x.ease === 0 && !x.store.tp_ease, x.ease); x = await run({ need: () => 5, search: "?ease=2", secs: 3 }); check("a step to look at", x.ease === 2 && !x.store.tp_ease, x.ease);
  // the scenes
  const fur = bare(read("characters3d-fur.js")), lens = bare(read("lens.js")), G = bare(read("impostor-3d/game.js"));
  check("the fur goes by it: fewer layers, then shorter until it is gone", /T\.eased\(\)/.test(fur) && /e >= 4 \?/.test(fur) && /\(1 - gone\)/.test(fur)); check("and so does the softness, which fades", /T\.eased\(\) >= 4/.test(lens) && /look\.open \* k/.test(lens));
  check("the film takes a step where it cuts, and says how often it draws", /TPGL\.cut\(\)/.test(G) && /awake\(keep, inFull \? 17 : 33\)/.test(G)); const T = code.slice(code.indexOf("const MOST = 5"), code.indexOf("function lost")); check("it knows no role, no room and no player", !/imp|role|room|player|uid/i.test(bare(T).replace(/important|import/g, "")), (bare(T).match(/.{12}(imp|role|room|player|uid).{12}/i) || [""])[0]);
  console.log((fail ? "FAILED " : "OK ") + "check-v2-pace: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
