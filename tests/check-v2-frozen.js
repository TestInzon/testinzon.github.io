// tests/check-v2-frozen.js — v2.424.0 (the owner, 26 December 2026: "nothing on the screen is
// interactive", in Impostor's lobby on a phone). Back in the lobby while the 3D podium was still being
// drawn, the page gave that picture's place on the graphics chip back, and stood still until the chip had
// done all it still had to do. This check holds the two halves of the cure:
//   · nobody on the site throws a 3D place away or asks for one of their own: TPGL (app-common.js) lends it
//   · TPGL itself: one place a kind, used again; another size only when it is another one; nothing asked twice
// tests/frozen.mjs plays it in a real browser.
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok){ pass++; console.log("PASS " + n); } else { fail++; console.log("FAIL " + n + (x ? ": " + x : "")); } };
const bare = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'])\/\/.*$/gm, "$1");
const files = fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f)).concat(...["impostor-3d", "race-tracks"].map(d => fs.readdirSync(path.join(root, d)).filter(f => /\.js$/.test(f)).map(f => d + "/" + f)));
const where = re => files.filter(f => re.test(bare(read(f))));
check("nothing throws a 3D place away: the whole page would wait for the chip", !where(/forceContextLoss|loseContext|WEBGL_lose_context/).length, where(/forceContextLoss|loseContext|WEBGL_lose_context/).join());
// race3d.js and house3d.js have one scene for as long as their page stands
const own = where(/new THREE\.WebGLRenderer\(/).filter(f => !["race3d.js", "house3d.js"].includes(f));
check("a scene that comes and goes borrows its renderer from TPGL", own.length === 7 && own.every(f => f === "impostor-3d/film.js" || /GL\.renderer\(/.test(read(f))) && /TPGL\.renderer\('film', mod\.rendererFor\)/.test(read("impostor-3d/game.js")), own.join());
const probes = where(/getContext\(["']webgl/).filter(f => f !== "app-common.js" && !(f === "character.js" && /window\.TPGL \? TPGL\.can\(true\) : /.test(read(f))));      // Origin doesn't load app-common.js: there the ring asks for itself, once
check("whether the device can draw 3D is asked in one place, once a page", !probes.length, probes.join());
const P = read("podium3d.js"), S = read("podium3d-scene.js"), G = read("impostor-3d/game.js");
check("a podium nobody waits for any more isn't built to the end", /gone: function\(\)\{ return S\.dead; \}/.test(P) && (S.match(/if \(gone\(\)\)/g) || []).length === 3);
check("both 3D scenes of Impostor wait for the chip's instructions with the page alive", /scene\.compiled\(\)/.test(P) && /N\.compiled\(\)/.test(G) && /if \(F\.cold\) return/.test(G) && /Podium3D\.building\(\)/.test(G));
check("a picture the device took away is made again twice, not for ever; a fault doesn't take the 3D away for two weeks", /\+\+losses > 2/.test(G) && /function stop\(\) \{ [^\n]*step\(OFF, 'slow'\)/.test(G) && !/step\(OFF/.test(G.slice(G.indexOf('function fault('), G.indexOf('function reseat('))));

// ── TPGL with a pretend three.js ──
const A = read("app-common.js"), from = A.indexOf("window.TPGL = (function(){"), code = A.slice(from, A.indexOf("\n})();", from) + 6);
let asked = 0, webgl = o => ({}); const canvas = () => ({ dataset: {}, width: 0, height: 0, gone: 0, remove(){ this.gone++; }, getContext(k, o){ asked++; return webgl(o); } });
const box = { window: {}, document: { createElement: canvas }, Math, WeakMap }; vm.runInNewContext(code, box); const T = box.window.TPGL;
let made = 0, sizes = 0; const make = c => { made++; const r = { domElement: c, debug: {}, dead: false, renderLists: { dispose(){} }, setRenderTarget(){}, setScissorTest(){}, getContext: () => ({ isContextLost: () => r.dead }), setDrawingBufferSize(w, h, p){ sizes++; c.width = Math.floor(w * p); c.height = Math.floor(h * p); } }; return r; };
const a = T.renderer("podium", make), film = T.renderer("film", make);
check("each kind of scene has its own, and shader errors aren't asked for", made === 2 && a !== film && a.debug.checkShaderErrors === false);
T.free(a); const again = T.renderer("podium", make); check("a scene that ended hands it back, and the next one gets the same", again === a && made === 2 && a.domElement.gone === 1);
const second = T.renderer("podium", make); check("two of a kind at once: the second gets its own, the first stays kept", second !== a && made === 3); T.free(second); check("giving that one back takes nothing from the first", T.renderer("podium", make) !== a);
T.free(a); a.dead = true; check("one the device took away isn't lent again", T.renderer("podium", make) !== a);
sizes = 0; T.size(film, 300, 200, 2); T.size(film, 300, 200, 2); check("the same size isn't set twice", sizes === 1); T.size(film, 300, 220, 2); check("another one is", sizes === 2 && film.domElement.height === 440);
asked = 0; const yes = T.can(true) && T.can() && T.can(true); check("with a chip of its own: asked once", yes && asked === 1, String(asked));
const box2 = { window: {}, document: { createElement: canvas }, Math, WeakMap }; webgl = o => o ? null : {}; vm.runInNewContext(code, box2); check("drawn by the processor: 3D, but not on its own chip", box2.window.TPGL.can(true) === false && box2.window.TPGL.can() === true);
// ── v2.451.0: a chip that hangs is given nothing more ──
{ let now = 0, done = false, laid = 0, cut = 0; const gl = { SYNC_STATUS: 1, SIGNALED: 2, SYNC_GPU_COMMANDS_COMPLETE: 3, isContextLost: () => false, fenceSync: () => { laid++; return {}; }, getSyncParameter: () => done ? 2 : 0, deleteSync(){ cut++; }, flush(){} }, r = { getContext: () => gl };
  const b = { window: {}, document: { createElement: canvas }, Math, WeakMap, performance: { now: () => now } }; vm.runInNewContext(code, b); const W = b.window.TPGL.awake;
  const first = W(r); now = 200; const busy = W(r); now = 300; const hung = W(r); now = 1e6; const still = W(r); done = true; const back = W(r);
  check("a chip a quarter of a second behind gets no more pictures; once it answers, it does", first && busy && !hung && !still && back && laid === 2 && cut === 1, [first, busy, hung, still, back, laid, cut].join());
  // the ring of characters in its window draws alone: everything behind it waits
  { const c = { window: {}, document: { createElement: canvas }, Math, WeakMap, performance: { now: () => 0 } }; vm.runInNewContext(code, c); const G = c.window.TPGL, x = { getContext: () => ({}) }, y = { getContext: () => ({}) }; G.only(x); const alone = G.awake(x) && !G.awake(y); G.only(null); check("a window in front draws alone, and afterwards everybody again", alone && G.awake(y)); }
  check("without such a question (an old browser) every picture is drawn", W({ getContext: () => ({}) }) === true); }
const loops = ["impostor-3d/game.js", "podium3d-scene.js", "podium3d-side.js", "stamp-cine3d.js", "race3d.js", "race-fly.js", "house3d.js", "avatar3d.js"], deaf = loops.filter(f => !/(TPGL|P|GL)\.awake\(/.test(bare(read(f))));
check("every 3D scene that runs asks first whether the chip still answers", !deaf.length, deaf.join());
console.log((fail ? "FAILED " : "OK ") + "check-v2-frozen: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
