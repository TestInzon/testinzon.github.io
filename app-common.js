"use strict";
/* 13 Pages — shared code for the multi-page site (v2.0.0).
   (The game was renamed 13 Pages Showdown and the reading site
   13 Pages Origin in v2.2.0, the owner, 16 Dec 2026.)
   Loaded by index.html (sign-in), home.html (hub), fast-victorious.html (the
   game; showdown.html until v2.31.0) and settings.html. Holds the helpers every page needs: the profanity filter
   and name/description validation, the five character avatars, guest
   profiles, music preferences, the 3D character carousel, and the RRG
   account core (Firebase sign-in, profiles, presence, friends,
   stats) that used to live inside the single game page. */

// ── Tiny helpers ──
const $ = function(id){ return document.getElementById(id); };
// v2.107.0: quotes too. Most uses sit inside an attribute, where a bare quote
// ends the value and whatever follows becomes part of the page. The game pages'
// own copies are gone: this is the only one.
function escapeHTML(s){
  return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function lsGet(key){ try { return window.localStorage ? window.localStorage.getItem(key) : null; } catch(e){ return null; } }
function lsSet(key, value){
  try {
    if (!window.localStorage) return;
    if (value) window.localStorage.setItem(key, value); else window.localStorage.removeItem(key);
  } catch(e){}
}
function ssGet(key){ try { return window.sessionStorage ? window.sessionStorage.getItem(key) : null; } catch(e){ return null; } }
function ssSet(key, value){
  try {
    if (!window.sessionStorage) return;
    if (value) window.sessionStorage.setItem(key, value); else window.sessionStorage.removeItem(key);
  } catch(e){}
}
/* v2.424.0 (the owner, 26 Dec 2026: "nothing on the screen is interactive", Impostor's
   lobby on his phone): every 3D scene used to ask for its own place on the graphics
   chip and threw it away at the end (loseContext, in three.js forceContextLoss). Both
   make the whole page wait until the chip has done all it still had to draw, for any
   scene: seconds, with the lobby laid out and dead under the finger.
   So a page keeps one place for each kind of scene and uses it again. A scene that ends
   clears its own things away (dispose) and hands the renderer back. Nothing on the site
   may throw a place away (tests/check-v2-frozen.js). */
window.TPGL = (function(){
  const kept = {}, marks = new WeakMap();
  let can = null, strict = null, front = null, said = null, helped = false; const HERE = document.currentScript && document.currentScript.src || "";
  /* How much a device's chip can do is found out by the site itself, with no setting (v2.639.0; the owner's friend's laptop, 28 Dec 2026: a chip that is part of the
     processor). While a scene runs, every sixth picture is timed on the chip itself. Pictures that come late AND keep the chip busy for more than half of their time
     make the scenes one step lighter, for all of them and for two weeks. What costs most for what it shows goes first:
       1 thinner fur   2 thinner still, a few dots less   3 a steady 30 pictures a second instead of an uneven 45   4 no fur, everything sharp, fewer dots
       5 the scene's own light version (eased() says so)
     It asks nothing but the clock, so it is the same whoever plays which part. A step is taken where the film cuts (cut()), or else after some seconds; fur and
     softness fade. A device that keeps up is never touched. ?ease=2 in the address: that step, to look at it. tests/check-v2-pace.js */
  /* The first 3D picture of this page, or a scene that gave up because it was too slow ("tp-gave-up"): slow.js watches whether the device is up to it, and offers Ultra low */
  function help(gave){ if (gave) TPGL.gave = true; if (helped || !HERE) return; helped = true; try { const s = document.createElement("script"); s.src = HERE.replace("app-common.js", "slow.js"); document.head.appendChild(s); } catch(e){} }
  try { document.addEventListener("tp-gave-up", function(){ help(true); }); } catch(e){}
  const MOST = 5, DOTS = [1, 1, .88, .88, .74, .74], loads = new WeakMap(), sized = new Map();
  /* The owner, 28 Dec 2026: "should we have a low, medium, high (default) graphics selection", then "make it automatically select and change depending on the
     device they own" (v2.643.0). tp_gfx: what was picked in Settings, for this device and not for the account: high, medium, low, or nothing: Auto, which
     walks the five steps itself. It begins where it stood last time. It goes back up when the chip has had plenty to spare for a while (a laptop that has
     cooled down): only if the richer step, by what it cost here before, would take less than half of a picture's time, ten minutes after the last change at the
     earliest, and twice as long each time that turned out too much, so it never goes to and fro. What was picked is held, whatever the clock says. */
  /* The owner, 28 Dec 2026: "go ultra low and they can get 2D version of the races (allow this in settings too)" (v2.659.0). Ultra low is no 3D anywhere: can()
     says no, so every place shows its 2D version, the one a device without 3D has always had. Never Auto's own choice: slow.js offers it. Whoever draws 3D
     listens for tp-gfx and asks flat(). */
  const PICK = { high: 0, medium: 2, low: 4, ultra: 5 }, name = function(n){ return pick === "ultra" ? "ultra" : n >= 4 ? "low" : n ? "medium" : "high"; };
  let ease = 0, next = 0, nextAt = 0, watching = true, pick = "auto", fixed = false, forced = false, own = { n: 0, at: 0, r: {}, hold: 6e5, up: 0 }, most = 0;
  function remember(){ try { localStorage.setItem("tp_ease", JSON.stringify(own)); } catch(e){} }
  function shown(){ if (ease > most) try { sessionStorage.setItem("tp_ease_most", most = ease); } catch(e){} try { document.documentElement.classList.toggle("gfx-low", ease >= 4); document.dispatchEvent(new Event("tp-gfx")); } catch(e){} }      // app.css: no blur behind the panels
  function learned(){      // what this device settled at, and what was picked
    try { const g = localStorage.getItem("tp_gfx"); pick = g in PICK ? g : "auto"; } catch(e){ pick = "auto"; }
    try { const s = JSON.parse(localStorage.getItem("tp_ease") || "null"); if (s && s.n >= 0) own = { n: Math.min(MOST, s.n | 0), at: s.at || 0, r: s.r || {}, hold: Math.max(6e5, s.hold || 0), up: s.up || 0 }; else own = { n: 0, at: 0, r: {}, hold: 6e5, up: 0 }; } catch(e){}
    if (own.n && Date.now() - own.at > 14 * 864e5){ own.n--; own.at = Date.now(); own.hold = 6e5; }      // two weeks: one step up, to see
  }
  /* The very first time on a device nothing is known yet, and every new visitor began on High until the clock had said no, five seconds and more a step: a laptop whose chip is part of
     the processor spent its first minutes in 13 Universe on four steps down (the owner, 2 Jan 2027: "for slower devices this game MUST be optimised", "avoid freezing at all costs").
     So whoever is new is asked once for the chip's name, and one that is known to be weak begins on Low, a middling one on Medium. It is only where Auto begins: a minute with plenty to
     spare takes it up again, like any other. An unknown name begins on High, as before. tests/check-v2-pace.js has the names */
  function guess(n, cores, memory){
    n = String(n || ""); let m; const a = /Adreno[^0-9]*(\d{3})/i.exec(n), g = /Mali-G(\d+)/i.exec(n), least = (cores && cores <= 2) || (memory && memory <= 2) ? 4 : (cores && cores <= 4) || (memory && memory <= 4) ? 2 : 0; let k = 0;
    if (a) k = +a[1] >= 830 || +a[1] >= 730 && +a[1] < 800 ? 0 : +a[1] >= 800 || +a[1] >= 700 || /^6[4-9]0$/.test(a[1]) ? 2 : 4;
    else if (g) k = +g[1] >= 715 && +g[1] < 1000 || +g[1] >= 70 && +g[1] < 100 ? 2 : 4;
    else if (/Mali|PowerVR|IMG |VideoCore|Tegra|Vivante/i.test(n)) k = 4;
    else if ((m = /Xclipse (\d+)/i.exec(n))) k = +m[1] >= 900 ? 0 : 4;
    else if (/SwiftShader|llvmpipe|softpipe|Basic Render|Software/i.test(n)) k = 4;      // no chip at all: the processor draws
    else if (/Intel/i.test(n)) k = /Arc.{0,6} [AB]\d{3}/i.test(n) ? 0 : /Arc|Iris.{0,6} Xe/i.test(n) ? 2 : 4;
    else if (/Radeon/i.test(n)) k = /\b(RX|Pro|R9|VII)\b/i.test(n) ? 0 : /Vega (?:[1-6]|3)\b|\bR[2-7]\b|HD \d{4}/i.test(n) ? 4 : 2;
    else if (/GeForce/i.test(n)) k = /\b(GT |MX ?\d|[4-9]\d\dM\b)/i.test(n) ? 2 : 0;
    return /Apple/i.test(n) ? 0 : Math.max(k, least);      // Apple's own chips keep up, and say little about themselves
  }
  function first(){
    if (first.done || fixed || pick !== "auto") return; first.done = true;
    try {
      if (localStorage.getItem("tp_ease") || localStorage.getItem("tp_first")) return;
      const c = document.createElement("canvas"); c.width = c.height = 1; const gl = c.getContext("webgl2"); if (!gl) return;      // a single dot, and simply let go of: giving the place back (see the top of TPGL) held a new visitor's first page for up to 1.6 seconds on a slow laptop
      const i = gl.getExtension("WEBGL_debug_renderer_info"), n = guess(gl.getParameter(i ? i.UNMASKED_RENDERER_WEBGL : gl.RENDERER), navigator.hardwareConcurrency, navigator.deviceMemory);
      localStorage.setItem("tp_first", String(n)); if (!n) return; own.n = n; own.at = Date.now() - 54e4; remember(); ease = next = n; shown();      // a minute from now on it may go up
    } catch(e){}
  }
  /* asked while the first page rests, so that it is known before the first 3D place fetches its files (square.html takes the light ones then) */
  try { window.addEventListener("load", function(){ (window.requestIdleCallback || setTimeout)(first, window.requestIdleCallback ? { timeout: 4000 } : 1200); }); } catch(e){}
  function settle(){ if (fixed) return; watching = pick === "auto"; next = watching ? own.n : PICK[pick]; if (next !== ease) apply(); else shown(); }
  try {
    const l = new URLSearchParams(location.search), f = l.get("ease"); learned(); try { most = +sessionStorage.getItem("tp_ease_most") || 0; } catch(e){}
    forced = f !== null; if (f !== null || l.get("film") || l.get("3d")){ fixed = true; watching = false; ease = Math.min(MOST, Math.max(0, +f || 0)); } else { watching = pick === "auto"; ease = watching ? own.n : PICK[pick]; } next = ease; shown();
    window.addEventListener("storage", function(e){ if (e.key === "tp_gfx" || e.key === null){ learned(); settle(); } });      // picked in Settings while another page stands open
  } catch(e){}
  function step(n){ if (next !== ease || n < 0 || n > MOST) return; next = n; nextAt = performance.now() + 5000; own.n = n; own.at = Date.now(); remember(); }
  function worse(L){ if (next !== ease || ease >= MOST) return; if (own.up && Date.now() - own.up < 18e5) own.hold = Math.min(144e5, own.hold * 2); L.was = { e: ease, ms: L.is }; step(ease + 1); }
  function better(L){ own.up = Date.now(); L.good = 0; step(ease - 1); }
  function apply(){ ease = next; nextAt = 0; shown(); sized.forEach(function(s, r){ if (!lost(r) && r.domElement.isConnected) resize(r, s); else sized.delete(r); }); }
  function resize(r, s){
    const c = r.domElement, px = s[2] * DOTS[ease], k = [s[0], s[1], px].join();
    if (c.dataset.size === k && c.width === Math.floor(s[0] * px)) return;
    c.dataset.size = k; r.setDrawingBufferSize(s[0], s[1], px);
  }
  /* aim: how many milliseconds a picture of this scene may take */
  function load(r, gl, aim, now, full){
    let L = loads.get(r); if (!L) loads.set(r, L = { n: 0, ms: [], gaps: [], last: 0, from: now, on: null, ext: gl.getExtension && gl.getExtension("EXT_disjoint_timer_query_webgl2") });
    const gap = now - L.last; L.last = now; if (gap > 400 || L.ease !== ease || L.aim !== aim){ L.from = now; L.ms = []; L.gaps = []; L.good = 0; L.ease = ease; L.aim = aim; } L.full = full;
    if (L.on && L.on.q && L.on.done && gl.getQueryParameter(L.on.q, gl.QUERY_RESULT_AVAILABLE)){ if (!gl.getParameter(L.ext.GPU_DISJOINT_EXT)) told(L, gl.getQueryParameter(L.on.q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(L.on.q); L.on = null; }
    if (now - L.from < 1500) return;      // the first pictures fetch things
    L.gaps.push(gap); if (L.gaps.length > 60) L.gaps.shift();
    if (L.on || ++L.n % 6) return; const on = L.on = { q: null, done: false };
    if (L.ext){ on.q = gl.createQuery(); gl.beginQuery(L.ext.TIME_ELAPSED_EXT, on.q); queueMicrotask(function(){ gl.endQuery(L.ext.TIME_ELAPSED_EXT); on.done = true; }); }      // the picture is drawn before anything else gets its turn
    else queueMicrotask(function(){ const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t = performance.now(); gl.flush(); (function look(){ const d = performance.now() - t; if (gl.isContextLost()) return; if (d < 200 && gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED){ setTimeout(look, 2); return; } gl.deleteSync(s); L.on = null; told(L, d); })(); });
  }
  function told(L, ms){
    L.ms.push(ms); if (L.ms.length > 7) L.ms.shift(); L.is = L.ms.slice().sort(function(a, b){ return a - b; })[L.ms.length >> 1];
    if (L.ms.length < 7 || L.gaps.length < 40) return; const late = L.gaps.filter(function(g){ return g > L.aim * 1.4; }).length / L.gaps.length;
    if (L.was && L.was.e === ease - 1){ own.r[ease] = Math.max(1, Math.round(100 * L.was.ms / L.is) / 100); L.was = null; remember(); }      // how much dearer the step before was, here
    if (late > .25 && L.is > L.aim * .55){ L.ms = []; L.gaps = []; worse(L); return; }
    if (!ease || late > .05 || Date.now() - own.at < own.hold || L.is * (own.r[ease] || 1.6) > (ease - 1 >= 3 ? Math.max(33, L.full) : L.full) * .45){ L.good = 0; return; } if (++L.good > 20) better(L);
  }
  // the pictures on its surfaces, unpacked away from the page: a promise for each
  function unpack(maps){
    return window.createImageBitmap ? Array.from(maps).map(function(t){
      const pic = t.image; if (!(pic instanceof HTMLImageElement) || !pic.complete || !pic.naturalWidth || t.__open === t.version) return null; t.__open = t.version;
      /* from the file itself (the device has it): out of an <img> the browser unpacks it right here after all, 0.14 s for the Mountain's ground on a slow phone (v2.817.0) */
      const how = { imageOrientation: t.flipY ? "flipY" : "none", premultiplyAlpha: t.premultiplyAlpha ? "premultiply" : "none", colorSpaceConversion: "none" }, src = pic.currentSrc || pic.src, own = src.indexOf(location.origin + "/") === 0 && !/\.svg(\?|$)/.test(src);
      return (own ? fetch(src, { cache: "force-cache" }).then(function(q){ if (!q.ok) throw 0; return q.blob(); }).then(function(b){ return createImageBitmap(b, how); }) : Promise.reject()).catch(function(){ return createImageBitmap(pic, how); }).then(function(b){
        const was = t.onUpdate; t.image = b; t.onUpdate = function(x){ t.image = pic; t.onUpdate = was; b.close(); if (was) was(x); };      // handed over: the packed picture is all that is kept
      }).catch(function(){});
    }) : [];
  }
  function mapsOf(o){ const maps = new Set(); o.traverse(function(x){ (Array.isArray(x.material) ? x.material : x.material ? [x.material] : []).forEach(function(m){ for (const k in m) if (m[k] && m[k].isTexture) maps.add(m[k]); for (const k in m.uniforms || {}){ const u = m.uniforms[k]; if (u && u.value && u.value.isTexture) maps.add(u.value); } }); }); return maps; }
  function lost(r){ try { return r.getContext().isContextLost(); } catch(e){ return true; } }
  function probe(o){ try { const c = document.createElement("canvas"); c.width = c.height = 1; return !!(c.getContext("webgl2", o) || c.getContext("webgl", o)); } catch(e){ return false; } }
  return {
    // the renderer of this kind from last time, or a new one: make(canvas)
    renderer: function(kind, make){
      const k = kept[kind];
      if (k && !k.used && !lost(k.r)){ k.used = true; return k.r; }
      const r = make(document.createElement("canvas"));
      r.debug.checkShaderErrors = false;   // four questions to the chip for each material, and the page waits for every answer
      if (!k || lost(k.r)) kept[kind] = { r: r, used: true };   // two of a kind at once: the second is simply let go of
      return r;
    },
    free: function(r){
      sized.delete(r); let mine = false; for (const kind in kept) if (kept[kind].r === r){ kept[kind].used = false; mine = true; }
      try { r.setRenderTarget(null); r.setScissorTest(false); r.renderLists.dispose(); if (mine) r.domElement.remove(); } catch(e){}
    },
    // Has the chip done all it was given? The page goes on meanwhile. false = it hasn't, after ms: then nothing
    // more may be asked of it, or a chip that hangs would take the whole page along, for good.
    quiet: function(ms){
      const marks = []; for (const kind in kept) try { const gl = kept[kind].r.getContext(); if (gl.fenceSync && !gl.isContextLost()){ marks.push([gl, gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)]); gl.flush(); } } catch(e){}
      const end = performance.now() + ms;
      return new Promise(function(go){ (function look(){
        const all = marks.every(function(m){ try { return !m[1] || m[0].isContextLost() || m[0].getSyncParameter(m[1], m[0].SYNC_STATUS) === m[0].SIGNALED; } catch(e){ return true; } });
        if (!all && performance.now() < end){ setTimeout(look, 50); return; }
        marks.forEach(function(m){ try { m[0].deleteSync(m[1]); } catch(e){} }); go(all);
      })(); });
    },
    // Before every picture of a running scene (v2.451.0): has the chip done what it was given a quarter of a second
    // ago? false = leave this picture out. A chip that hangs is then given nothing more: every order it can't take
    // piles up, and once the pile is full, or a picture asks it something, the page would stand still, for good.
    // aim: how long a picture of this scene may take, in ms (17, or 33 where it asks for 30 a second)
    awake: function(r, aim){
      if (!helped) help();
      if (front && r !== front) return false;
      aim = aim || 17; const full = aim; if (next !== ease && performance.now() > nextAt) apply();
      const half = ease >= 3 && aim < 30; if (half){ const L = loads.get(r), t = performance.now(); if (L && t - L.last < 26) return false; aim = 33; }
      try {
        const gl = r.getContext(), m = marks.get(r); if (!gl.fenceSync || gl.isContextLost()) return true;
        if (m && gl.getSyncParameter(m.s, gl.SYNC_STATUS) !== gl.SIGNALED) return performance.now() - m.at < 250;
        if (m) gl.deleteSync(m.s);
        marks.set(r, { s: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), at: performance.now() }); gl.flush();
        if (watching) load(r, gl, aim, performance.now(), full); else if (half) loads.set(r, { last: performance.now() });
      } catch(e){}
      return true;
    },
    eased: function(){ first(); return ease; },
    // picked in Settings: then no scene makes itself lighter on its own. What saves a page from a chip that hangs goes on all the same
    held: function(){ return forced || pick !== "auto" && !fixed; },
    flat: function(){ return pick === "ultra" && !fixed; },      // no 3D: picked in Settings, or taken when slow.js offered it
    // pick: auto, high, medium, low, ultra; now: what that comes to at this moment; least: the lightest of this visit
    guess: guess,
    gfx: function(){ first(); return { pick: pick, now: name(ease), step: ease, least: name(Math.max(most, ease)), fixed: fixed }; },
    setGfx: function(g){ try { if (g in PICK) localStorage.setItem("tp_gfx", g); else localStorage.removeItem("tp_gfx"); } catch(e){} learned(); pick = g in PICK ? g : "auto"; settle(); },
    cut: function(){ if (next !== ease) apply(); },      // the film cuts to another view: the moment for a step nobody sees
    dots: function(){ return DOTS[ease]; },      // for a scene that sets its size itself
    took: function(r){ const L = loads.get(r); return L && L.is || 0; },      // ms the chip needs for a picture of this scene, 0: not known
    // Everything a scene needs is made ready BEFORE its first picture, on the side, so that the page doesn't stand still for it (v2.614.0): the pictures on
    // its surfaces are unpacked away from the page, the shaders put together by the chip while the page goes on, the surfaces handed over one at a
    // time. o: the scene, or something on its way into it (then to: the scene). gone: says that nobody wants it any more. Never rejects, and never waits
    // longer than ms. A chip that hasn't answered by then is handed nothing.
    // only: just these, or null
    built: function(r, ms, only){      // every shader asked for so far is there: asked in a way nobody has to wait for
      /* a browser that can't say so (Firefox, some phones) would answer "yes" at once, and the first question then waits for the chip: a mark behind everything asked so far tells the same (v2.788.0) */
      const asked = only || Array.from(r.info.programs || []); let gl = null, mark = null; try { if (!r.extensions.has("KHR_parallel_shader_compile")){ gl = r.getContext(); mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); } } catch(e){ mark = null; }
      const end = performance.now() + (ms || 6000); return new Promise(function(go){ (function look(){ let yes = true; if (mark && !gl.isContextLost() && performance.now() < end){ if (gl.getSyncParameter(mark, gl.SYNC_STATUS) !== gl.SIGNALED) return setTimeout(look, 8); gl.deleteSync(mark); mark = null; } try { yes = asked.every(function(p){ return !p.isReady || p.isReady(); }); } catch(e){} if (yes || performance.now() > end) go(yes); else setTimeout(look, 12); })(); });
    },
    ready: function(r, o, cam, to, ms, gone){
      if (to && to.userData && to.userData.lit) to.userData.lit(o);      // a scene whose light falls on people in its own way teaches them before their drawing is put together (world-lit.js)
      const maps = mapsOf(o), wait = new Promise(function(go){ setTimeout(go, ms || 6000); }), breathe = function(){ return new Promise(function(go){ setTimeout(go, 0); }); };
      const open = unpack(maps);
      const all = (async function(){
        const used = r.compile(o, cam, to || null);
        /* something on its way into a scene waits for its own shaders alone, not for all that the chip is still putting together for later (a keepsake waited 12 s for the
           show's, v2.1158.0); a whole scene for all asked so far, not for what somebody else asks for meanwhile */
        const own = new Set(); if (to && used && r.properties) used.forEach(function(m){ const L = r.properties.get(m).programs; if (L) L.forEach(function(p){ own.add(p); }); }); const mine = own.size ? Array.from(own) : Array.from(r.info.programs), news = mine.filter(function(p){ return !p.__known; }), there = news.length ? TPGL.built(r, ms, news) : true;      // known: drawn with here before, so there is nothing to wait for
        await Promise.all(open); if (!await there) return;
        let t0 = performance.now(); for (const p of mine){ if (r.info.programs.indexOf(p) < 0) continue; p.getUniforms(); p.getAttributes(); p.__known = true; if (performance.now() - t0 > 5){ await breathe(); if (gone && gone()) return; t0 = performance.now(); } }
        for (const t of maps){ if (gone && gone()) return; if (t.isRenderTargetTexture || t.isVideoTexture) continue; r.initTexture(t); if (performance.now() - t0 > 5){ await breathe(); if (gone && gone()) return; t0 = performance.now(); } }
      })().catch(function(e){ console.warn("3D made ready", e); });
      return Promise.race([all, wait]);
    },
    // The same in small pieces, for a scene that is made while the page is in use (v2.639.0; the owner, 28 Dec 2026: "Animation in the impostor and what not lags
    // on my friend's computer": five stops of a quarter to almost a whole second, each a scene made in one go).
    // breathe(): has this piece of work held the page long enough? Then its turn, else straight on. A page out of sight has all the time.
    breather: function(ms){ let t0 = performance.now(); return function(){ if (performance.now() - t0 < (ms || 6)) return null; return new Promise(function(go){ const c = new MessageChannel(); c.port1.onmessage = function(){ c.port1.close(); t0 = performance.now(); go(); }; if (document.hidden) c.port2.postMessage(0); else setTimeout(function(){ c.port2.postMessage(0); }, 1); }); }; },
    // all that is known about the shaders so far, asked a few at a time: true once every one has been asked
    asked: function(r, ms){ const t0 = performance.now(), l = r.info.programs || []; /* none while another is still being put together: the question waits behind it (v2.1170.0) */ if (!l.every(function(p){ return p.__asked || p.isReady(); })) return false; for (const p of l){ if (p.__asked) continue; p.getUniforms(); p.getAttributes(); p.__asked = true; if (performance.now() - t0 > (ms || 5)) return false; } return true; },
    // Shapes and pictures reach the chip with the first picture they are in: hundreds at once, and the page waits. So each part is drawn once ahead by itself,
    // into a few dots nobody sees (T: a render target with the screen's own colours), also what only shows later. The scene is left as it was.
    handOver: async function(r, scene, cam, T, gone){
      const all = [], breathe = TPGL.breather(5), eye = cam.clone(), ON = 31, sun = r.shadowMap.autoUpdate; eye.layers.set(ON);
      await Promise.race([Promise.all(unpack(mapsOf(scene))), new Promise(function(go){ setTimeout(go, 3000); })]); if (gone && gone()) return;
      scene.updateMatrixWorld(true); scene.traverse(function(o){ if (o.isLight) o.layers.enable(ON); else if (o.isMesh || o.isPoints || o.isLine || o.isSprite) all.push(o); });
      r.shadowMap.needsUpdate = true;      // the shadows once, with the first part: with every part, the chip drew everybody's shadow some hundred times (v2.1170.0)
      for (const o of all){
        if (gone && gone()) break; r.shadowMap.autoUpdate = false; const up = []; for (let p = o; p; p = p.parent) if (!p.visible){ up.push(p); p.visible = true; }
        const cut = o.frustumCulled, was = r.getRenderTarget(), auto = scene.matrixWorldAutoUpdate; o.frustumCulled = false; o.layers.enable(ON); scene.matrixWorldAutoUpdate = false;
        try { r.setRenderTarget(T); r.render(scene, eye); } finally { r.setRenderTarget(was); scene.matrixWorldAutoUpdate = auto; o.layers.disable(ON); o.frustumCulled = cut; up.forEach(function(p){ p.visible = false; }); }
        const w = breathe(); if (w) await w;
      }
      r.shadowMap.autoUpdate = sun; scene.traverse(function(o){ if (o.isLight) o.layers.disable(ON); });
    },
    // A scene that runs gives up its shadows (v2.1170.0): the sun's shadow camera looks elsewhere from now on, in the same direction, so nothing casts one and nothing has to
    // look one up. Switching shadows off instead has every surface's shader put together anew, in the middle of a picture: a second of nothing on a slow laptop.
    unshade: function(sun){ if (sun.__away) return; sun.__away = true; sun.position.y -= 9e3; sun.target.position.y -= 9e3; sun.shadow.needsUpdate = true; },
    // A window over the page draws a scene of its own (the ring of characters, avatar3d.js): whatever stands behind it
    // waits, so that the one looked at has the chip to itself. only(null): everybody again.
    only: function(r){ front = r || null; },
    // another size, only when it is another one: that waits for the chip too
    size: function(r, w, h, px){
      sized.set(r, [w, h, px]); resize(r, sized.get(r));
    },
    // the graphics chip, as the browser calls it; "" where it doesn't say
    chip: function(){ if (said === null) said = asked(); return said;
      function asked(){ try { let gl = null; for (const k in kept) if (!lost(kept[k].r)) gl = kept[k].r.getContext(); if (!gl) gl = document.createElement("canvas").getContext("webgl2"); if (!gl) return ""; const i = gl.getExtension("WEBGL_debug_renderer_info"); return String(gl.getParameter(i ? i.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ""); } catch(e){ return ""; } }
    },
    // the same in the words of whoever sells it: "Intel Iris Plus Graphics"
    chipName: function(n){ const m = /^ANGLE \([^,]*, (.*?)(?:, [^,]*)?\)$/.exec(n = String(n || "")); return (m ? m[1] : n).replace(/\((?:R|TM)\)/gi, "").replace(/\(0x[0-9a-f]+\)/gi, "").replace(/ANGLE Metal Renderer: |\b(?:Direct3D|OpenGL|Vulkan).*$|\b[vp]s_\d.*$/g, "").replace(/\s+/g, " ").trim().slice(0, 60); },
    // can this device draw 3D? asked once a page; strict: with a chip of its own, not by the processor
    can: function(own){
      if (pick === "ultra" && !fixed) return false;
      if (own){ if (strict === null && (strict = probe({ failIfMajorPerformanceCaveat: true }))) can = true; return strict; }
      if (can === null) can = probe(); return can;
    },
    // the same asked afresh, for a page whose 3D has just failed (square.js): did the browser really give none? never to be asked on and on
    gives: function(){ return probe(); }
  };
})();
// step: somebody pressed for it, so the page they were on stays one step back. Without it (a way in, a room left) the page is replaced.
function rrgGo(url, step){
  // Page navigation in one place (the test harness hooks window.__rrgTestGo).
  if (step && window.TPBack) url = TPBack.on(url);      // v2.682.0: a pressed step keeps the way back to this page (way-back.js)
  if (typeof window.__rrgTestGo === "function"){ window.__rrgTestGo(url); return; }
  // v2.173.0: someone's seat is being given up from this page: that first.
  // The site as one app (one-app.js): only the page inside changes.
  const way = window.TPSeat && TPSeat.leaving(), go = function(){ if (window.TPInside) TPInside.go(url, !step); else if (step) window.location.href = url; else window.location.replace(url); };
  if (way){ way.then(go); return; }
  go();
}
function rrgReload(){
  // A forced reload of THIS page (account switch, active-slot
  // removal). Navigating to the current URL with rrgGo is NOT a
  // reload: when the URL carries a fragment — settings.html#account,
  // profile.html#edit, the normal places to switch from —
  // location.replace to the identical URL is a same-document
  // navigation and the page never re-runs (v2.13.1 — the owner's live
  // report: Switch appeared to do nothing until a manual refresh).
  // The test harness hooks window.__rrgTestGo with the
  // distinguishable marker "reload".
  if (typeof window.__rrgTestGo === "function"){ window.__rrgTestGo("reload"); return; }
  window.location.reload();
}
function copyText(text){
  function fallback(){
    // v2.154.0: a box of several lines first (browsers inside chat apps); a prompt has one line and loses the breaks
    try {
      const box = document.createElement("textarea");
      box.value = text; box.setAttribute("readonly", ""); box.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      document.body.appendChild(box); box.select(); box.setSelectionRange(0, text.length);
      const done = document.execCommand("copy"); box.remove();
      if (done) return true;
    } catch(e){}
    if (typeof window.prompt === "function"){ window.prompt(rrgT("common.copyThis"), text); return true; }
    return false;
  }
  if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText){
    return navigator.clipboard.writeText(text).then(function(){ return true; }).catch(fallback);
  }
  return Promise.resolve(fallback());
}

// ── Profanity filter & validation ──
// A player's username is checked before it is saved anywhere: length and
// character rules, plus the profanity filter below. The same filter guards
// descriptions, guest names and lobby chat (the owner's rule, 15 Dec 2026).
//
// HONEST LIMITATION: the filter runs in the browser only. It is a basic
// guard against casual misuse, not bulletproof — a determined person can
// bypass client-side checks, and substring matching can occasionally catch
// an innocent name (see the note under the blocklist). The owner can extend the
// list by adding words to PROFANITY_BLOCKLIST.
//
// HOW MATCHING WORKS (false-positive fix approved by the owner, 16 Dec 2026):
// the plain check flags a name when its leet-normalised form contains a
// blocked term, exactly as before. The collapsed check — repeated letters
// squeezed out, there to catch stretched spellings like "fuuuck" — is now
// GUARDED: a collapsed match only counts when the span of the original
// name it covers actually contains a repeated letter, i.e. the writer
// really stretched the word. Innocent names whose letters merely collapse
// onto a blocked term — "Second", "Conrad", "Deacon" (→ "con"), "Niger",
// "Nigeria" (→ "niger"), "Bobs" (→ "bobs") — have no repeated letter in
// the covered span, so they pass.
const PROFANITY_BLOCKLIST = [
  "fuck", "shit", "bitch", "bastard", "whore", "slut", "dick", "cock",
  "pussy", "cunt", "asshole", "arsehole", "wanker", "bollocks", "twat",
  "prick", "tits", "boobs", "penis", "vagina", "jizz", "dildo", "boner",
  "blowjob", "handjob", "masturbate", "porn",
  "nigger", "nigga", "faggot", "chink", "spic", "kike", "coon", "wetback",
  "tranny", "retard",
  "nazi", "hitler", "pedo", "paedo", "rapist",
  // ── v2.2.0 (the owner, 16 Dec 2026): "there can be no slander allowed in the
  // description or names (unless it's against satan)". The list grows
  // with more slurs, insults and defamatory labels, plus a few targeted-
  // insult PHRASES (entries with spaces are normalised the same way as
  // the checked text, so "son of a bitch" matches as one run). This is
  // still a keyword filter, not understanding: it cannot judge whether
  // a statement is really slander — it blocks the vocabulary of it.
  "cocksucker", "motherfucker", "dickhead", "shithead", "fuckface",
  "fuckwit", "dumbass", "jackass", "skank", "scumbag", "tosser",
  "gook", "beaner", "raghead", "spastic",
  "molester", "pervert", "nonce",
  "son of a bitch", "piece of shit", "full of shit", "go to hell",
  "is a liar", "is a thief", "is a cheat", "is a criminal"
  // Deliberately NOT listed: very short or ambiguous words whose innocent
  // uses are common in real names — "ass" (Cassandra), "hell" (Michelle),
  // "cum" (Cummings), "sex" (Essex), "tit" (Titus), "fag" (Fagin), "abo"
  // (a genuine Finnish/Nigerian given name, and the Arabic name element
  // "Abou"). Substring matching still has known false positives — e.g.
  // "Dickson" contains "dick" — the accepted trade-off of a simple filter.
  // Also deliberately NOT listed, by the owner's exception: "satan", "devil",
  // "demon" and friends — speaking against Satan is allowed here, so
  // none of them may ever be blocked. ("groomer" was considered and left
  // off: it is also an ordinary job — a dog groomer is not slandering
  // anyone. "dyke" was left off too: it is a genuine surname, e.g. Van
  // Dyke. "paki" was left off: it sits inside "Pakistani", a nationality.)
];
// v2.97.0 (the owner, 24 Dec 2026: Korean player names): the same rule for
// Korean words. The Latin form above drops Hangul, so a Korean word went
// straight past it. Korean is matched inside its own words, never across a
// space: joined up, "아저씨 발" and "질병 신고" would read as swearing.
// KO_ANYWHERE: blocked wherever it stands in a word.
// KO_ALONE: blocked only as a word of its own ("시발점", "다시 발" are fine).
// KO_WHOLE: ordinary verb endings in a sentence ("보지 마"), rude only when
// they are the whole name.
// Left out on purpose, as in the English list: 섹스 (에섹스), 새끼 and 놈 in a
// sentence, 음녀 (Revelation 17), 사탄, 마귀, 거짓말쟁이.
const KO_ANYWHERE = [
  "씨발", "씨팔", "시발놈", "시발년", "시발새끼", "썅", "쌍년", "쌍놈",
  "병신", "븅신", "지랄", "개새끼", "개새키", "개색기", "좆", "씹새", "씹년", "씹할",
  "창녀", "창년", "미친년", "느금마", "니애미", "엠창", "포르노", "강간범",
  "히틀러", "짱깨", "쪽바리", "깜둥이", "호로새끼", "후레자식",
  "ㅅㅂ", "ㅆㅂ", "ㅂㅅ", "ㅄ", "ㅈㄹ"
];
const KO_ALONE = ["시발", "시팔"];
const KO_WHOLE = ["보지", "자지", "새끼", "섹스"];
const KO_SPACED = new RegExp("(^| )(" + KO_ANYWHERE.concat(KO_ALONE).map(function(w){ return w.split("").join(" ?"); }).join("|") + ")(?= |$)");
function containsKoreanProfanity(text){
  const ko = String(text || "").normalize("NFC").replace(/[^\uAC00-\uD7A3\u3131-\u3163\s]/g, "").replace(/\s+/g, " ").trim();
  if (!ko) return false;
  return KO_WHOLE.indexOf(ko.replace(/ /g, "")) !== -1 || KO_SPACED.test(ko) ||
    KO_ANYWHERE.some(function(w){ return ko.indexOf(w) !== -1; });
}
function normaliseNameForFilter(name){
  const leet = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s" };
  let out = "";
  const lower = String(name || "").toLowerCase();
  for (let i = 0; i < lower.length; i++){
    const mapped = leet[lower[i]] || lower[i];
    if (/[a-z0-9]/.test(mapped)) out += mapped;
  }
  return out;
}
function collapseRepeatedLetters(s){ return s.replace(/(.)\1+/g, "$1"); }
// Collapses s the same way, but also builds an index map: for each collapsed
// character, the index in s where its run starts and how long that run is.
// containsProfanity uses the map to tell a genuinely stretched spelling
// ("cooon") from an innocent word that merely collapses onto a blocked term.
function collapseWithMap(s){
  const chars = [], starts = [], runs = [];
  for (let i = 0; i < s.length; i++){
    if (i > 0 && s[i] === s[i - 1]) runs[runs.length - 1]++;
    else { chars.push(s[i]); starts.push(i); runs.push(1); }
  }
  return { text: chars.join(""), starts: starts, runs: runs };
}
const PROFANITY_TERMS = PROFANITY_BLOCKLIST.map(function(term){
  // Terms are normalised exactly like the text being checked, so phrase
  // entries ("son of a bitch") match as one unspaced run ("sonofabitch").
  const flat = normaliseNameForFilter(term);
  return { flat: flat, collapsed: collapseRepeatedLetters(flat), phrase: term.indexOf(" ") !== -1 };
});
// The owner's exception (v2.2.0): speech against Satan is allowed. The
// targeted-insult PHRASES ("is a liar", "is a thief"…) are therefore
// skipped when the text is about Satan / the devil — "the devil is a
// liar" is a Bible-community sentence, not slander. Profanity and
// slurs themselves stay blocked either way: the exception covers
// what's said ABOUT Satan, not a licence for foul language.
const SATAN_CONTEXT = /satan|devil|demon|lucifer/;
function containsProfanity(name){
  if (containsKoreanProfanity(name)) return true;
  const flat = normaliseNameForFilter(name);
  if (!flat) return false;
  const satanContext = SATAN_CONTEXT.test(flat);
  // Plain check: the normalised name contains the term itself.
  // (Targeted-insult phrases are skipped in a Satan context — see
  // SATAN_CONTEXT above.)
  for (let t = 0; t < PROFANITY_TERMS.length; t++){
    if (PROFANITY_TERMS[t].phrase && satanContext) continue;
    if (flat.indexOf(PROFANITY_TERMS[t].flat) !== -1) return true;
  }
  // Collapsed check (guarded): a match counts only when the flat span it
  // covers contains a genuinely repeated letter — equivalently, when the
  // flat span is longer than the collapsed term. All-runs-of-1 spans are
  // innocent words ("Second", "Nigeria", "Bobs") and pass.
  const col = collapseWithMap(flat);
  return PROFANITY_TERMS.some(function(term){
    if (term.phrase && satanContext) return false;
    let from = 0, idx = -1;
    while ((idx = col.text.indexOf(term.collapsed, from)) !== -1){
      for (let k = idx; k < idx + term.collapsed.length; k++){
        if (col.runs[k] >= 2) return true;
      }
      from = idx + 1;
    }
    return false;
  });
}
// ── The one rule for a player's name ──
// v2.97.0: English letters, numbers, spaces, _ and -, and Korean: whole
// syllables (가–힣) and single letters (ㄱ–ㅣ). The invisible Hangul filler
// (U+3164) sits just past that range and stays out: a blank name. Every page
// asks here; index.html once kept its own copy of the pattern.
// NFC: a Mac can hand over Korean as loose pieces that look the same but
// count, compare and store differently.
const USERNAME_CHARS = /^[A-Za-z0-9 _\-\uAC00-\uD7A3\u3131-\u3163]+$/;
function tidyUsername(raw){ return String(raw || "").normalize("NFC").trim().replace(/\s+/g, " "); }
function usernameCharsOk(name){ return USERNAME_CHARS.test(name); }
// Enter while the keyboard is still putting a Korean syllable together only
// finishes that syllable; it is not "send" or "save" yet.
function rrgComposing(ev){ return !!(ev && (ev.isComposing || ev.keyCode === 229)); }
function validateUsername(raw){
  const name = tidyUsername(raw);
  if (!name) return { ok: false, error: rrgT("val.choose") };
  if (name.length < 2) return { ok: false, error: rrgT("val.min") };
  if (name.length > 20) return { ok: false, error: rrgT("val.max") };
  if (!usernameCharsOk(name)) return { ok: false, error: rrgT("val.chars") };
  if (containsProfanity(name)) return { ok: false, error: rrgT("val.notAllowed") };
  return { ok: true, name: name };
}
// Descriptions: the short line under a player's name (friends lists, lobby,
// leaderboard). Capped at 100 characters per the friends-list research —
// Discord's status line allows 128 but lists truncate around 40, so 100 is
// generous while still forcing a one-liner. Empty is fine.
const DESCRIPTION_MAX = 100;
function validateDescription(raw){
  const description = String(raw || "").trim().replace(/\s+/g, " ");
  if (description.length > DESCRIPTION_MAX){
    return { ok: false, error: rrgT("val.descMax", { n: DESCRIPTION_MAX }), description: description };
  }
  if (description && containsProfanity(description)){
    return { ok: false, error: rrgT("val.descNotAllowed"), description: description };
  }
  return { ok: true, description: description };
}

// ── Character avatars ──
// v2.27.0 (the owner, 21 Dec 2026): the cast is REPLACED. The five
// original characters (Eagle, Pink Tiger, Blue Lion, Chick,
// Sheep) left the registry, and in v2.95.0 (the owner, 24 Dec 2026:
// no approval to use them) their image files left the site too;
// tests/check-v2950.js keeps them out. The picker offers
// The owner's Aussie cast of seven, from
// the character sheets he supplied the same morning: Finn the
// Dolphin (Sydney), Wommy the Wombat (Tasmania), Lumi the Sea
// Turtle (Samoa), Sunny the Cockatoo (Wollongong), Koda the
// Koala, Paddy the Platypus and Kiki the Kookaburra.
// v2.30.0 (the owner, 22 Dec 2026 — "let's do all 10 avatars"):
// the cast grows to TEN — Maggie the Magpie, Roo the Kangaroo
// and Wally the Wallaby join (crops by Sir Art, gate-passed
// under AVATAR-CROP-SPEC; Maggie's head height 0.44 is the
// recorded margin-wins deviation), and Sunny's crop is Sir
// Art's re-cut (face +15%). Blue the Emu is NOT in the cast —
// The owner's decision (22 Dec 2026): concept art only.
// There are no emoji avatars: a player who hasn't chosen one
// yet — and every new guest — starts on the default character,
// Finn the Dolphin (DEFAULT_AVATAR_ID). A stored avatarId that
// is not in this registry (an old-cast pick, or anything
// unknown) RENDERS as the Dolphin everywhere via the fallback
// in avatarHTML below. Since v2.1146.0 the account itself is set right
// too, once, as its own page loads (rrgAvatarTidy): only the picture
// used to be mapped, so an account of the first days saw Finn on its
// own screen and sent out a character Firebase's list doesn't know.
// Paths are relative so they work under
// the GitHub Pages subpath.
const DEFAULT_AVATAR_ID = "dolphin";
const AVATARS = [
  /* v2.208.0: raise ?v= here, in index.html, origin.html, stamp.html and fast-victorious.html
     whenever a picture in avatars/ changes, so nobody keeps the old one (check-v22080). */
  { id: "dolphin", name: "Finn", src: "avatars/dolphin.webp?v=10" },
  { id: "wombat", name: "Wommy", src: "avatars/wombat.webp?v=10" },
  { id: "turtle", name: "Lumi", src: "avatars/turtle.webp?v=10" },
  { id: "cockatoo", name: "Sunny", src: "avatars/cockatoo.webp?v=10" },
  { id: "koala", name: "Koda", src: "avatars/koala.webp?v=10" },
  { id: "platypus", name: "Paddy", src: "avatars/platypus.webp?v=10" },
  { id: "kookaburra", name: "Kiki", src: "avatars/kookaburra.webp?v=10" },
  { id: "magpie", name: "Maggie", src: "avatars/magpie.webp?v=10" },
  { id: "kangaroo", name: "Roo", src: "avatars/kangaroo.webp?v=10" },
  { id: "wallaby", name: "Wally", src: "avatars/wallaby.webp?v=10" }
];
// v2.279.0 (the owner, 25 Dec 2026: "different colours purchaseable for an
// avatar's accessory"): what somebody wears travels beside their avatarId as
// look: { col: "c-koala-sky", ride: "v-glider", eye: "hazel", acc: {...} } (shells.js). A look that
// belongs to another character, or that this page doesn't know, is not shown.
// A record without one of its own (a row, a chat line, a result) is looked up
// among the people in this page's room, and "me" is this player.
function avatarLook(record){
  if (!record || record.look) return record ? record.look : null;
  try {
    const room = typeof mpState !== "undefined" ? mpState.room : typeof impState !== "undefined" ? impState.room : null, ps = (room && room.players) || {};
    let p = ps[record.playerId || record.id];
    if (!p && record.name) p = Object.keys(ps).map(function(id){ return ps[id]; }).filter(function(q){ return q.name === record.name && q.avatarId === record.avatarId; })[0];
    if (p) return p.look || null;
    if (record.me === true || record.id === "solo") return (RRG.identity() || rrgCachedIdentity() || {}).look || null;
  } catch(e){}
  return null;
}
function avatarDress(record){ return record && window.TPShellsCore ? TPShellsCore.lookKey(avatarLook(record)) : ""; }   // all of it, to see whether anything changed
function avatarRide(record){
  const m = /^v-([a-z]+)$/.exec((avatarLook(record) || {}).ride || "");
  return m && window.TPShellsCore && TPShellsCore.RIDES[m[1]] ? m[1] : "";
}
// the paint on it: "" for the usual colours, or [body, darker parts, thin lines]
function avatarPaint(record){ const p = window.TPShellsCore ? TPShellsCore.paintOf(avatarLook(record)) : ""; return p ? TPShellsCore.PAINTS[p] : ""; }
function avatarSrc(record){
  const av = avatarById(record && record.avatarId) || avatarById(DEFAULT_AVATAR_ID);
  return (record && record.avatarId === av.id && window.TPShellsCore && TPShellsCore.face(av.id, avatarLook(record))) || av.src;
}
// Everybody else's pages: a friend reads profile/look, a room its own copy
// beside the seat (written after the seat is there, never as part of it).
window.TPLook = {
  // v2.296.0: the eyes are free and belong to the person, not to a character
  // or the house: an account keeps them in profile/look, a guest beside the name.
  eye: function(){ return window.TPShellsCore ? TPShellsCore.eyeOf(RRG.user ? (RRG.profile || {}).look : (guestGet() || {}).look) : ""; },
  of: function(id, eye){ return window.TPShells ? TPShells.look(id, eye || "") : eye ? { eye: eye } : {}; },      // a guest too, since None is free
  now: function(){ return TPLook.of((RRG.profile || {}).avatarId || "", TPLook.eye()); },
  same: function(a, b){ return TPShellsCore.lookKey(a) === TPShellsCore.lookKey(b); },
  some: function(l){ return l && TPShellsCore.lookKey(l) ? l : null; },
  sync: function(){
    if (!RRG.user && RRG._authResolved && window.TPShells){      // a guest's look stands beside the name, on this device
      const g = guestGet(), to = g && g.avatarId ? TPLook.of(g.avatarId, TPLook.eye()) : null;
      if (to && !TPLook.same(g.look, to)){ g.look = to; guestSet(g); rrgEmit(); }
      return;
    }
    if (!RRG.user || !RRG.profile || !RRG.profile.avatarId || !window.TPShells || !TPShells.known()) return;
    TPLook.home(); const want = TPLook.now();
    if (TPLook.same(RRG.profile.look, want)) return;
    RRG.profile.look = want;
    RRG._db.ref("users/" + RRG.user.uid + "/profile/look").set(TPLook.some(want)).catch(function(){});
    rrgEmit();
  },
  // what stands in the garage, for friends who come by: beside the look, on the profile (v2.415.0)
  home: function(){
    const C = TPShellsCore, now = C.sayRoom(TPShells.room(RRG.profile.avatarId)), had = C.sayRoom(C.roomOf(RRG.profile.home, "", true));      // v2.558.0: and where each thing stands
    if (now === had) return;
    RRG.profile.home = now ? { r: now } : null; RRG._db.ref("users/" + RRG.user.uid + "/profile/home").set(RRG.profile.home).catch(function(){});
  },
  told: {},
  // each game hands in its own seat whenever the room changes
  seat: function(ref, rec){
    if (!ref || !rec || rec.isBot || !window.TPShells || !(RRG.user ? TPShells.known() && RRG.profile : guestGet())) return;
    const want = TPLook.of(rec.avatarId, TPLook.eye()), key = String(ref) + "|" + JSON.stringify(want);
    if (TPLook.same(rec.look, want) || TPLook.told[key]) return;
    TPLook.told[key] = 1; setTimeout(function(){ delete TPLook.told[key]; }, 5000);
    ref.child("look").set(TPLook.some(want)).catch(function(){});
  }
};
// the character somebody is, whatever is saved: one of the ten, and whoever holds anything else is who their own screen shows
function rrgAvatarOf(id){ return avatarById(id) ? id : DEFAULT_AVATAR_ID; }
// the same for a whole profile that comes in; true when something had to be set right. Without a name yet somebody is still signing up and hasn't chosen
function rrgAvatarTidy(p){ if (!p || !(p.username || p.displayName) || avatarById(p.avatarId)) return false; p.avatarId = DEFAULT_AVATAR_ID; return true; }
function avatarById(id){
  for (let i = 0; i < AVATARS.length; i++) if (AVATARS[i].id === id) return AVATARS[i];
  return null;
}
function avatarHTML(record){
  const av = avatarById(record && record.avatarId) || avatarById(DEFAULT_AVATAR_ID);
  return '<img class="avatar-img" decoding="sync" src="' + avatarSrc(record) + '" alt="' + escapeHTML(avatarName(av)) + '">';
}
// v2.361.0 (the owner, 25 Dec 2026: "do bots have indicators when theyre in the
// game?"): a small robot beside a bot's name, wherever a name stands in the three
// games. It says bot, never the level (the card keeps that), and in Impostor it is
// the same whatever the bot's part is. One place decides, from the seat's id
// (a bot's begins with "bot") or its record, so a bot that has left still reads as one.
//   nameHTML(p)      a player's name, safe, with the robot when it is a bot's
//   botSign(who)     the robot alone: who = a record, a row with an id, or an id
//   botWords(text)   a sentence that may name bots of this room, safe, each with its robot
//   botSignDraw(...) the same robot on a canvas (the 3D race, the desks in Stamp's hall)
// tests/check-v23610.js fails if a name is drawn past these.
const rrgBotNames = {};
function rrgBotRoom(){
  if (typeof mpState !== "undefined" && mpState) return { code: mpState.roomCode || "", players: (mpState.room || {}).players || {} };
  if (typeof impState !== "undefined" && impState) return { code: impState.code || "", players: (impState.room || {}).players || {} };
  return { code: "", players: {} };
}
function isBotSeat(who){
  if (!who) return false;
  if (typeof who === "object"){ if (who.isBot) return true; who = who.playerId || who.id || ""; }
  return /^bot_?[a-z0-9]+(_[a-z0-9]+)?$/.test(who) && who.length < 28;   // an account's id is 28 signs
}
function botSign(who){
  return isBotSeat(who) ? '<span class="tp-bot" role="img" aria-label="' + escapeHTML(rrgT("sd.botSign")) + '"></span>' : "";
}
// Where there is little room the name gives way (…), never the robot.
function nameSigned(safe, who){ return isBotSeat(who) ? '<span class="tp-nm"><span>' + safe + "</span>" + botSign(who) + "</span>" : safe; }
// Who says it, in a chat: name, robot and ":" are one piece, and the words run on right after it (.chat-who, app.css).
function sayerHTML(name, who){ return '<b class="chat-who"><span>' + escapeHTML(name || rrgT("shell.player")) + "</span>" + botSign(who) + "<i>:</i></b> "; }
function nameHTML(p){ return nameSigned(escapeHTML((p && p.name) || rrgT("shell.player")), p); }
function botWords(text){
  const at = rrgBotRoom(), people = {}, list = [];
  Object.keys(at.players).forEach(function(id){
    const p = at.players[id] || {}, name = String(p.name || "");
    if (!name) return;
    if (isBotSeat(p) || isBotSeat(id)) rrgBotNames[name] = at.code; else people[name.toLowerCase()] = true;
  });
  Object.keys(rrgBotNames).forEach(function(name){ if (rrgBotNames[name] === at.code && !people[name.toLowerCase()]) list.push(escapeHTML(name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")); });
  const safe = escapeHTML(text == null ? "" : text);
  if (!list.length) return safe;
  const signed = safe.replace(new RegExp("(^|[^\\p{L}\\p{N}])(" + list.join("|") + ")(?![A-Za-z0-9])", "gu"), function(all, before, name){ return before + nameSigned(name, { isBot: true }); });
  // what belongs to the name ("'s", a comma, 님이) goes down to the next line with it, never alone
  const out = signed.replace(/(<span class="tp-nm"><span>[^<]*<\/span><span class="tp-bot"[^>]*><\/span><\/span>)((?:[^\s<&]|&[#a-z0-9]+;){1,8})/g, '<span class="tp-keep">$1$2</span>');
  return out === safe ? safe : "<span>" + out + "</span>";   // one piece: a box that lays its children side by side would pull the sentence apart
}
function botSignDraw(c, x, y, size, ink, rim){
  const k = size / 24;
  c.save(); c.translate(x, y); c.scale(k, k); c.lineCap = c.lineJoin = "round";
  [[rim && rim.ink, rim ? rim.width / k : 0], [ink, 0]].forEach(function(lay){
    if (!lay[0]) return;
    c.strokeStyle = c.fillStyle = lay[0]; c.lineWidth = 2.2 + lay[1];
    c.beginPath(); c.roundRect(3, 9, 18, 12, 3); c.moveTo(12, 9); c.lineTo(12, 5); c.moveTo(13, 4); c.arc(12, 4, 1, 0, Math.PI * 2); c.stroke();
    if (lay[1]) c.fill();
    c.lineWidth = 3.2 + lay[1]; c.beginPath(); c.moveTo(8.5, 15); c.lineTo(8.51, 15); c.moveTo(15.5, 15); c.lineTo(15.51, 15); c.stroke();
  });
  c.restore();
}
// key (v2.174.0): whose light it is, "me" or a uid, so a change fades (TPStatus.dotLook).
// doing (v2.204.0): what they are doing while Available, for the light's words.
function avatarPresenceHTML(record, online, key, doing){
  // v2.21.1: online === null renders the wrap with NO dot at all —
  // "no presence information to show" (the person hides their
  // status, or this client doesn't track their presence). A
  // boolean keeps the long-standing meaning: true = green dot,
  // false = grey dot. Callers pick ONE carrier of status per
  // surface (the owner: no doubling up) — dot here, or text there.
  if (online === null) return '<span class="avatar-wrap">' + avatarHTML(record) + "</span>";
  // v2.75.0: a STATUS string (RRG.statusOf) paints the four
  // colours: available green, away orange, busy red, offline grey.
  if (typeof online === "string"){
    const st = (window.TPStatus && (TPStatus.valid(online) || online === TPStatus.GHOST)) ? online : "offline";
    const label = window.TPStatus ? TPStatus.seenLabel(st, langPref(), doing) : st;
    const look = window.TPStatus ? TPStatus.dotLook(st, key) : { cls: "", style: "" };
    return '<span class="avatar-wrap">' + avatarHTML(record) +
      '<span class="pdot' + look.cls + '"' + (look.style ? ' style="' + look.style + '"' : "") + ' role="img" aria-label="' + escapeHTML(label) + '" title="' + escapeHTML(label) + '"></span></span>';
  }
  return '<span class="avatar-wrap">' + avatarHTML(record) +
    '<span class="pdot' + (online ? " on" : "") + '"></span></span>';
}

// ── Firebase config check ──
function isFirebaseConfigured(cfg){
  if (!cfg) return false;
  const required = ["apiKey", "authDomain", "databaseURL", "projectId", "appId"];
  return required.every(function(key){
    const value = cfg[key];
    return typeof value === "string" && value.trim().length > 0 &&
      value.indexOf("YOUR_") === -1 && value.indexOf("example") === -1;
  }) && /^https:\/\//.test(cfg.databaseURL);
}
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function makeCode(){
  let code = "";
  const values = new Uint32Array(6);
  if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(values);
  for (let i = 0; i < 6; i++){
    const n = window.crypto && window.crypto.getRandomValues ? values[i] : Math.floor(Math.random() * 4294967296);
    code += CODE_CHARS[n % CODE_CHARS.length];
  }
  return code;
}
function validCodeFormat(code){
  return /^[A-Z2-9]{6}$/.test(code) && code.split("").every(function(ch){ return CODE_CHARS.indexOf(ch) !== -1; });
}

// ── Guest profiles ──
// Guests never touch the database: their name, character, description and
// counter-privacy choice live in localStorage on this device only.
const GUEST_KEY = "rrgGuestProfile";
function guestGet(){
  try {
    const raw = lsGet(GUEST_KEY);
    const g = raw ? JSON.parse(raw) : null;
    return g && typeof g === "object" ? g : null;
  } catch(e){ return null; }
}
function guestSet(g){
  try { lsSet(GUEST_KEY, JSON.stringify(g || {})); } catch(e){}
}
function guestClear(){ lsSet(GUEST_KEY, ""); }
function guestComplete(){
  const g = guestGet();
  if (!g) return false;
  if (!g.avatarId || !avatarById(g.avatarId)) return false;
  return validateUsername(g.name || "").ok;
}
// Guest "verses memorised" is a session-only count (the owner addendum, 16 Dec
// 2026): kept in sessionStorage, gone when the tab closes, and labelled as
// session-only wherever it is shown. Same rule as signed-in players:
// 100% only (the owner's ruling, 19 Dec 2026 — was ≥90% before v2.16.0).
const GUEST_VERSES_KEY = "rrgGuestVerses";
function guestVersesGet(){
  try {
    const raw = ssGet(GUEST_VERSES_KEY);
    const o = raw ? JSON.parse(raw) : {};
    return o && typeof o === "object" ? o : {};
  } catch(e){ return {}; }
}
// v2.206.0 (the owner, 25 Dec 2026): a study plan (goals.js) can take verses
// the player has already learned and learn them again from the start. Such a
// plan (again: 1) counts a verse once it is recited here with every word
// hidden and right, in the plan's version, after the plan was made: its key
// joins the plan's own list (re). Nothing else about the verse changes.
// Returns whether any plan changed.
function rrgGoalRelearn(goals, verseKeys, translation){
  let changed = false;
  Object.keys(goals || {}).forEach(function(id){
    const g = goals[id];
    if (!g || !g.again || g.done || g.tr !== translation) return;
    const have = String(g.re || "").split(",").filter(Boolean), at = function(c, v){ return c * 1000 + v; };
    (verseKeys || []).forEach(function(k){
      const p = String(k).split(":"), n = at(+p[0], +p[1]);
      if (n >= at(g.c1, g.v1) && n <= at(g.c2, g.v2) && have.indexOf(k) < 0){ have.push(k); changed = true; }
    });
    if (changed) g.re = have.join(",");
  });
  return changed;
}
function guestVerseAdd(verseKeys, pct, opts){
  if (typeof TPBack !== "undefined") TPBack.did(verseKeys);
  // verseKeys are "chapter:verse" strings (v2.2.0: a passage can span
  // chapters, so callers pass the full key of every verse, not one
  // chapter + verse numbers).
  // v2.63.0 (the owner, 23 Dec 2026: "Yes all must be hidden"): a round
  // counts only when every word was hidden (opts.allHidden false =
  // the hide setting left words showing).
  opts = opts || {};
  if (!verseKeys || !verseKeys.length || !reviewJoins(pct, opts.allHidden)) return;
  const o = guestVersesGet();
  verseKeys.forEach(function(k){ o[k] = true; });
  try { ssSet(GUEST_VERSES_KEY, JSON.stringify(o)); } catch(e){}
  try { if (window.TPShells) TPShells.verses(verseKeys); } catch(e){}
  try {
    const st = JSON.parse(lsGet("rrgGuestGoals") || "null");
    if (st && rrgGoalRelearn(st.g, verseKeys, opts.translation)) lsSet("rrgGuestGoals", JSON.stringify(st));
  } catch(e){}
  guestReviewEnrol(verseKeys, opts.translation);
}
// v2.63.0 (consistency audit): a guest's memorised verse joins the
// device's review store at once. Before, it reached review only if
// Home was opened in the same tab (the session list is per tab), so a
// new tab or a closed tab lost it. Same record shape and schedule as
// review.js's enrol: box 1, due tomorrow, in the version it was
// learned in.
const GUEST_REVIEW_KEY = "rrgGuestReview";
function guestReviewGet(){
  try {
    const st = JSON.parse(lsGet(GUEST_REVIEW_KEY) || "null");
    return st && typeof st === "object" && st.r && typeof st.r === "object" ? st : { v: 1, r: {} };
  } catch(e){ return { v: 1, r: {} }; }
}
// v2.616.0: the same for guests and accounts, and counted from the day the verse was learned. An account's verses used to
// join only when Home or Reviews was opened next: learned on Monday, back on Thursday, first review on Friday. And ten new
// ones a day at most: a guest's long passage came back whole on one day. review.js (rvEnrol) counts the same way.
const REVIEW_NEW_A_DAY = 10;
// v2.644.0: the one rule for what gets a verse into Your verses: a round of Fast & Victorious typed from memory (every word hidden)
// with every word right. A guest's round and an account's both ask here. rv.how, rv.planHow and rv.added (EN and KO) and the
// handbook tell players this rule: tests/check-v2-how-added.js fails when it changes, or when another game begins to add verses.
function reviewJoins(pct, allHidden){ return pct >= 100 && allHidden !== false; }
// Told to the page once they are really in: n new ones, from the round handed in at `at` (fast-victorious.html says it on the result).
// v2.650.0 (the owner, 28 Dec 2026: "Add ability to toggle the dynamic planner (the verses that are kept after fast & victorious
// rounds) or if they want to have just the planned studies"): a choice of the account, a guest's of the device. Off, nothing comes back and
// nothing is announced; what was learned goes on being kept, so it is all there when it's switched on again.
function reviewsOn(){ return rrgPrefGet("reviews", true) !== false; }
function reviewTell(n, at){
  if (n > 0 && reviewsOn()) try { document.dispatchEvent(new CustomEvent("tp-verses-added", { detail: { n: n, at: at } })); } catch(e){}
}
function reviewJoin(recs, verseKeys, translation, at){
  const d = new Date(at), first = Math.floor((at - d.getTimezoneOffset() * 60000) / 86400000) + 1, on = {};
  let added = 0, day = first;
  Object.keys(recs).forEach(function(k){ const r = recs[k]; if (r && !r.t && r.d >= first) on[r.d] = (on[r.d] || 0) + 1; });
  (verseKeys || []).forEach(function(k){
    if (!/^\d{1,2}:\d{1,2}$/.test(String(k)) || recs[k]) return;
    while ((on[day] || 0) >= REVIEW_NEW_A_DAY) day++;
    on[day] = (on[day] || 0) + 1;
    recs[k] = { b: 1, d: day, n: false, l: 0, t: 0 };
    if (["niv2011", "niv1984", "korean"].indexOf(translation) >= 0) recs[k].tr = translation;
    added++;
  });
  return added;
}
function guestReviewEnrol(verseKeys, translation){
  const st = guestReviewGet(), at = Date.now(), n = reviewJoin(st.r, verseKeys, translation, at);
  if (n) try { lsSet(GUEST_REVIEW_KEY, JSON.stringify(st)); } catch(e){}
  reviewTell(n, at);
}
// Holding strong (the owner, 23 Dec 2026): memorised verses that are not
// marked "needs review" — the same count Home's Today card shows.
function guestHoldingCount(){
  const st = guestReviewGet();
  return Object.keys(st.r).filter(function(k){ return !(st.r[k] && st.r[k].n); }).length;
}
function guestVersesCount(){ return Object.keys(guestVersesGet()).length; }

// ── Counters (verses memorised · words revealed) ──
// versesMemorised lives in the signed-in user's stats as an object keyed
// "chapter:verse" (written by RRG.recordGame at 100% only — the owner's ruling,
// 19 Dec 2026; ≥90% before v2.16.0). wordsRevealed is a
// plain number in the same stats node, written by the 13 Pages site build
// (blackout-mode words uncovered there) — this side only reads it.
function versesMemorisedCount(stats){
  if (!stats || !stats.versesMemorised || typeof stats.versesMemorised !== "object") return 0;
  return Object.keys(stats.versesMemorised).length;
}
function wordsRevealedCount(stats){ return (stats && stats.wordsRevealed) || 0; }
// v2.63.0 (the owner, 23 Dec 2026: a second Profile count, "Holding
// strong", friends see it): memorised verses whose review record
// (stats.review, review.js) is not marked "needs review". So Home's
// Today card and Profile now count the same thing under one name,
// beside the ever-memorised number.
function holdingStrongCount(stats){
  if (!stats || !stats.versesMemorised || typeof stats.versesMemorised !== "object") return 0;
  const rv = stats.review && typeof stats.review === "object" ? stats.review : {};
  return Object.keys(stats.versesMemorised).filter(function(k){ return !(rv[k] && rv[k].n); }).length;
}
function trackersFromStats(st){
  return { verses: versesMemorisedCount(st), holding: holdingStrongCount(st), words: wordsRevealedCount(st) };
}
// v2.454.0 (the owner, 26 Dec 2026): each number stays with its sign and its words. Side by side with a dot between
// them where all of them fit, else one to a line and no dots (.cts in app.css).
function countersRow(parts){ return '<span class="cts">' + parts.map(function(p){ return '<span class="ct">' + p + "</span>"; }).join("") + "</span>"; }
function countersText(stats){
  return countersRow([rrgLabel("trackers.verses", { n: RRG.fmtNum(versesMemorisedCount(stats)) }), rrgLabel("trackers.holding", { n: RRG.fmtNum(holdingStrongCount(stats)) }), rrgLabel("trackers.words", { n: RRG.fmtNum(wordsRevealedCount(stats)) })]);
}
// ── Per-tracker privacy (v2.2.0 — the owner: "allow hiding specific account
// trackers, not just all or nothing", and "game stats… I think better
// no") ──
// Each personal tracker (verses memorised / words revealed) has its own
// profile switch (showVerses / showWords, default ON). The older
// showCounters switch survives as a legacy MASTER: an explicit false
// there still hides both, so profiles saved by earlier builds keep
// behaving the way their owner chose. A tracker shows to friends only
// when the master and its own switch both allow it. Match stats and
// history are NOT trackers: they are owner-only and never rendered on a
// friend-facing surface at all (the friend data feed no longer even
// carries them — see rrgSyncFriendListeners and the database rules).
function trackerVisibleFor(profileLike, which){
  if (!profileLike) return true;
  if (profileLike.showCounters === false) return false;
  if (which === "verses") return profileLike.showVerses !== false;
  if (which === "words") return profileLike.showWords !== false;
  return true;
}
// Friend-facing tracker line built from bare NUMBERS (the public
// trackers node) — never from another player's stats object.
function trackersText(trackers, profileLike){
  if (!trackers) return "";
  const parts = [];
  if (trackerVisibleFor(profileLike, "verses")) parts.push(rrgLabel("trackers.verses", { n: RRG.fmtNum(trackers.verses || 0) }));
  // v2.63.0: holding strong rides the verses switch; an account that
  // hasn't synced since v2.63.0 has no number yet, so none is shown.
  if (trackerVisibleFor(profileLike, "verses") && typeof trackers.holding === "number") parts.push(rrgLabel("trackers.holding", { n: RRG.fmtNum(trackers.holding) }));
  if (trackerVisibleFor(profileLike, "words")) parts.push(rrgLabel("trackers.words", { n: RRG.fmtNum(trackers.words || 0) }));
  return parts.length ? countersRow(parts) : "";
}
function profilePreviewHTML(identity, opts){
  // The friend-facing profile card: avatar + presence, name, description,
  // and the tracker numbers ONLY where the owner lets others see each
  // one (opts.trackers supplies the public numbers). Used for the live
  // preview in profile creation and for viewing a friend's profile on
  // the homepage. Game stats and match history never appear here.
  opts = opts || {};
  // opts.online: true/false = the presence dot on/off-state;
  // null (v2.21.1) = no dot at all — the person hides their
  // status, so the card shows no presence information.
  let html = '<div class="preview-card">' + avatarPresenceHTML(identity, opts.online === null ? null : (typeof opts.online === "string" ? opts.online : opts.online !== false), undefined, opts.doing) +
    '<div class="preview-main"><b>' + escapeHTML(identity.name || rrgT("common.yourName")) + "</b>" +
    // v2.33.0 (the owner, 22 Dec 2026): a caller-supplied badge line —
    // the game pages pass it for a BOT's profile only ("🟢 Easy
    // Bot"), so a bot introduces itself honestly when its
    // profile is opened, while the lobby list keeps no bot
    // label (the standing rule). Human callers never pass it.
    (identity.badge ? '<span class="bot-badge">' + (identity.badgeIc ? rrgIc(identity.badgeIc) : "") + escapeHTML(identity.badge) + "</span>" : "") +
    // v2.204.0: what an Available friend is doing; the light alone can't say it.
    (opts.doing ? '<span class="st-doing">' + escapeHTML(TPStatus.seenLabel("available", langPref(), opts.doing)) + "</span>" : "") +
    '<span class="desc-line">' + escapeHTML(identity.description || rrgT("common.noDesc")) + "</span>";
  if (opts.trackers){
    const line = trackersText(opts.trackers, identity);
    if (line) html += '<div class="counters-line' + (opts.trackers.coming ? ' fp-coming" aria-hidden="true' : "") + '">' + line + "</div>";
  }
  html += "</div></div>";
  return html;
}

// ── Background music: per-player preferences ──
// The tracks, which one plays in which activity, and the player itself are in
// music.js (v2.238.0), which the game pages and Settings load. Here is only what
// every page needs: on or off, how loud, and the account's copy. Kept in
// localStorage and shared by every page.
// v2.13.2 (the owner): music defaulted to OFF — only an explicit "1"
// enabled it. v2.37.0 (the owner's testing notes, 22 Dec 2026)
// SUPERSEDES that: music is ON by default — only an explicit "0"
// (the player turned it off in Settings or in the profile
// panel's Game music switch) disables it. A stored choice
// always wins over the default, exactly as before.
function musicPrefEnabled(){ return lsGet("rrgMusicEnabled") !== "0"; }
// The one pick for everything, from before v2.238.0. It is only carried along
// (Live still saves it); what plays where is TPMusic's (music.js).
function musicPrefTrack(){ return lsGet("rrgMusicTrack") || ""; }
function musicPrefVolume(){
  const v = parseFloat(lsGet("rrgMusicVol"));
  // v2.13.2 (the owner): the unset fallback was 5%. v2.37.0 (the owner's
  // testing notes, 22 Dec 2026): the unset fallback is 50%.
  // A stored volume always wins, exactly as the player set it.
  return isNaN(v) ? 0.5 : Math.min(1, Math.max(0, v));
}
function musicPrefSet(patch){
  if (patch.enabled !== undefined) lsSet("rrgMusicEnabled", patch.enabled ? "1" : "0");
  if (patch.track !== undefined) lsSet("rrgMusicTrack", patch.track || "");
  if (patch.volume !== undefined) lsSet("rrgMusicVol", String(Math.min(1, Math.max(0, patch.volume))));
  // v2.65.0 (the owner, 23 Dec 2026: "the user's settings and account
  // preferences… should carry on across all devices"): a signed-in
  // player's music choice is saved to prefs/music too, and adopted on
  // their other devices (rrgSoundAdoptAccount). v2.428.0: the speaker has no
  // mute of its own any more: it opens the same switches (sound.js).
  if (patch.enabled !== undefined || patch.track !== undefined || patch.volume !== undefined) rrgSavePref("music", { enabled: musicPrefEnabled(), track: musicPrefTrack(), volume: musicPrefVolume() });
}
// v2.65.0: write one account preference (users/<uid>/prefs/<key>);
// a guest's choices stay on the device. Called at run time only, so
// it may name RRG although it sits above the declaration.
// v2.358.0: noted on the device until the account has confirmed it, also while
// the account is still loading (leave-seat.js, "Chosen here").
function rrgSavePref(key, value){
  if (/(^|\/)(undefined|null|NaN|)(\/|$)/.test(String(key))) return;      // a name that was never made is no place to keep anything
  try { if (typeof TPSeat !== "undefined") TPSeat.owe(key, value); } catch(e){}
  try {
    if (typeof RRG === "undefined" || !RRG.user || !RRG._db) return;
    const onWay = rrgSavePref.onWay = rrgSavePref.onWay || {}, mark = onWay[key] = {};
    const done = function(ok){ if (onWay[key] === mark) delete onWay[key]; if (ok && typeof TPSeat !== "undefined") TPSeat.paid(key, value); };
    RRG._db.ref("users/" + RRG.user.uid + "/prefs/" + key).set(value).then(function(){ done(true); }, function(){ done(false); });
  } catch(e){}
}
// The account has just said what it holds for key. True = a newer choice made
// on this device hadn't reached it: that one stands, and is sent now.
function rrgPrefOwed(key, value){
  const o = typeof TPSeat !== "undefined" ? TPSeat.owed(key) : null, onWay = rrgSavePref.onWay || {};
  if (!o) return false;
  if (TPSeat.same(o.v, value)){ if (!onWay[key]) TPSeat.paid(key); return false; }
  if (!onWay[key]) rrgSavePref(key, o.v);
  return true;
}
// ── Choices that follow a signed-in player (v2.68.0) ──
// The owner, 23 Dec 2026: "the user's settings and account preferences
// and stats and all that should carry on across all devices… whether
// they're on the test client or on Live client". Each choice keeps a
// copy on the device (tp_acct_<key>, which is all a guest has) and,
// signed in, at users/<uid>/prefs/<key>, the node only the owner can
// read. On sign-in the account's copy wins; an account with no copy
// yet takes this device's. Called at run time only, so these may name
// RRG although they sit above its declaration.
const RRG_PREF_WATCH = {};
let rrgPrefWatchUid = null;
function rrgPrefLocalKey(key){ return "tp_acct_" + key; }
function rrgPrefGet(key, fallback){
  if (typeof TPSeat !== "undefined" && TPSeat.ofOther(key)) return fallback;   // v2.173.0: the last person's (leave-seat.js)
  const raw = lsGet(rrgPrefLocalKey(key));
  if (raw == null) return fallback;
  try { return JSON.parse(raw); } catch(e){ return fallback; }
}
function rrgPrefSetLocal(key, value){ if (typeof TPSeat !== "undefined") TPSeat.claim(key); lsSet(rrgPrefLocalKey(key), JSON.stringify(value)); }
function rrgPrefSet(key, value){ rrgPrefSetLocal(key, value); rrgSavePref(key, value); }
// A page asks to hear its key's account value: cb(value) on every
// change, signed in only. Registered before or after sign-in.
function rrgWatchPref(key, cb){
  RRG_PREF_WATCH[key] = cb;
  if (rrgPrefWatchUid && typeof RRG !== "undefined" && RRG._db) rrgPrefAttach(RRG._db, rrgPrefWatchUid, key);
}
function rrgPrefAttach(db, uid, key){
  rrgListen(db.ref("users/" + uid + "/prefs/" + key), function(snapshot){
    const cb = RRG_PREF_WATCH[key];
    if (cb) { try { cb(snapshot.val()); } catch(e){} }
  });
}
function rrgPrefAttachAll(db, uid){
  rrgPrefWatchUid = uid;
  Object.keys(RRG_PREF_WATCH).forEach(function(key){ rrgPrefAttach(db, uid, key); });
}
// The usual adoption: the account's copy replaces the device's and
// returns true when that changed anything; an empty account takes
// the device's copy (a player's first sign-in keeps their setup).
function rrgPrefAdopt(key, value){
  if (typeof TPSeat !== "undefined") TPSeat.claim(key);   // v2.173.0: never another account's copy
  if (rrgPrefOwed(key, value)) return false;
  // Whom one has met ("worldGuideMet") is something that happened, not a choice. The account had it a moment ago and has it no more: it was
  // taken away, by the new start before Live. This page forgets it too, else it would write it back from the device's copy (30 Dec 2026).
  const had = rrgPrefAdopt.had = rrgPrefAdopt.had || {}, mine = rrgPrefWatchUid + "|" + key;
  if (value != null) had[mine] = true;
  else if (/Met$/.test(key) && had[mine]){ delete had[mine]; try { localStorage.removeItem(rrgPrefLocalKey(key)); } catch(e){} return true; }
  if (value == null){
    const local = rrgPrefGet(key, null);
    if (local != null) rrgSavePref(key, local);
    return false;
  }
  const next = JSON.stringify(value);
  if (lsGet(rrgPrefLocalKey(key)) === next) return false;
  lsSet(rrgPrefLocalKey(key), next);
  return true;
}
// Which track plays in which activity (music.js) follows a signed-in player too.
rrgWatchPref("musicFor", function(v){
  if (rrgPrefAdopt("musicFor", v)) try { document.dispatchEvent(new CustomEvent("tp-sound-change", { detail: { kind: "music" } })); } catch(e){}
});
// Whether learned verses come back (review.js, bell.js, settings.html): chosen here or on another device.
function reviewsSet(on){ rrgPrefSet("reviews", !!on); document.dispatchEvent(new CustomEvent("tp-reviews-change")); }
rrgWatchPref("reviews", function(v){ if (rrgPrefAdopt("reviews", v)) document.dispatchEvent(new CustomEvent("tp-reviews-change")); });
// Which icon 13 Pages has on a phone (homescreen.js, v2.295.0).
rrgWatchPref("appIcon", function(v){ rrgPrefAdopt("appIcon", v); if (window.TPHomeScreen) TPHomeScreen.wear(); });
// Where they stood in the world (TPSpot in leave-seat.js has the rule): the newest counts, this device's or the account's.
if (typeof window !== "undefined" && window.TPSpot) rrgWatchPref(TPSpot.NAME, function(v){ TPSpot.hear(v); });
// Which picture stands behind each game (backdrop.js, v2.250.0).
rrgWatchPref("backdrop", function(v){
  // Nothing on the account means nothing here either: a guest earns no picture,
  // so a copy left on the device is from before the badges were cleared.
  if (v == null && !rrgPrefOwed("backdrop", v)){ rrgPrefSetLocal("backdrop", {}); } else if (v != null) rrgPrefAdopt("backdrop", v);
  if (window.TPBackdrop) TPBackdrop.hear(rrgPrefWatchUid);
});
// The last game setup on a game's Choose stage (v2.68.0). opts:
//   read()     → the setup as shown now (a plain object)
//   apply(v)   → put a saved setup back on the controls
//   canApply() → false while a room or a join owns the controls
//   watch      → [[element, eventName], …] a person's changes
// The setup comes back on load, and when the account's copy
// arrives unless the player has already changed something on this
// visit.
function rrgSetupMemory(key, opts){
  let applying = false, touched = false, timer = null, waiting = null;
  function save(){
    const v = opts.read(); if (!v) return;
    rrgPrefSetLocal(key, v);
    if (typeof TPSeat !== "undefined") TPSeat.owe(key, v);
    waiting = v;
    if (timer) clearTimeout(timer);
    // v2.94.4: what the player set, not what the controls hold when the timer
    // fires: a random draw in between saved the drawn verses as their pick.
    timer = setTimeout(send, 600);
  }
  function send(){ if (waiting === null) return; const v = waiting; waiting = null; clearTimeout(timer); rrgSavePref(key, v); }
  if (typeof window !== "undefined") window.addEventListener("pagehide", send);   // left within that moment: it goes now
  function restore(){
    const v = rrgPrefGet(key, null);
    if (!v || typeof v !== "object" || !opts.canApply()) return;
    applying = true;
    try { opts.apply(v); } catch(e){} finally { applying = false; }
  }
  (opts.watch || []).forEach(function(pair){
    if (pair[0]) pair[0].addEventListener(pair[1], function(){ if (applying) return; touched = true; save(); });
  });
  restore();
  rrgWatchPref(key, function(v){
    if (!rrgPrefAdopt(key, v)) return;
    // Changed here on this visit: what the player set now stands.
    if (touched) save(); else restore();
  });
  return { save: save, restore: restore };
}
// Set a select / range only to a value it offers, then announce it
// the way a person's change would (so the page's own listeners run).
function rrgSetControl(el, value, eventName){
  if (!el || value == null) return false;
  const v = String(value);
  if (el.tagName === "SELECT" && !Array.prototype.some.call(el.options, function(o){ return o.value === v; })) return false;
  if (el.type === "checkbox") el.checked = !!value; else el.value = v;
  try { el.dispatchEvent(new Event(eventName || "change", { bubbles: true })); } catch(e){}
  return true;
}
// The account's stored music / sound-effect choices win on sign-in,
// like theme and language: mirrored into this device's storage, then
// pages redraw their switches (event tp-sound-change).
function rrgSoundAdoptAccount(kind, v){
  if (!v || typeof v !== "object") return;
  if (kind === "music"){
    if (typeof v.enabled === "boolean") lsSet("rrgMusicEnabled", v.enabled ? "1" : "0");
    if (typeof v.track === "string") lsSet("rrgMusicTrack", v.track);
    if (typeof v.volume === "number" && isFinite(v.volume)) lsSet("rrgMusicVol", String(Math.min(1, Math.max(0, v.volume))));
  } else if (kind === "sfx"){
    const patch = {};
    if (typeof v.enabled === "boolean") patch.enabled = v.enabled;
    if (typeof v.volume === "number" && isFinite(v.volume)) patch.volume = v.volume;
    if (typeof v.voice === "boolean") patch.voice = v.voice;
    if (typeof window !== "undefined" && window.TPSfx && window.TPSfx.set) window.TPSfx.set(patch, true);
    else {
      if (patch.enabled !== undefined) lsSet("tpSfxEnabled", patch.enabled ? "1" : "0");
      if (patch.volume !== undefined) lsSet("tpSfxVol", String(Math.min(1, Math.max(0, patch.volume))));
      if (patch.voice !== undefined) lsSet("tpVoiceOn", patch.voice ? "1" : "0");
    }
  }
  try { document.dispatchEvent(new CustomEvent("tp-sound-change", { detail: { kind: kind } })); } catch(e){}
}

// ── RRG account core ──
// Sign-in, saved stats and friends (Firebase Auth + RTDB).
// Guests can do everything without an account; sign-in only adds saved
// stats, a friends list and the counters. Emails are NEVER written to the
// database or shown to other players. If Firebase is unconfigured or fails
// to load, RRG.available stays false and every page degrades gracefully.
const RRG = {
  available: false, ready: false, user: null, profile: null, stats: null,
  achievements: null, _achPending: {}, _achOnWay: 0, _achWait: [], _toastTimer: null,
  saveError: "",
  friends: {}, friendInfo: {}, invites: {},
  // v2.14.0: friend requests (see the friend-request block below).
  // { in: {uid: {name, code, ts}}, out: {uid: {name, code, ts}} } —
  // a request exists = pending; there is no status field.
  friendRequests: { in: {}, out: {} }, friendReqInfo: {},
  // v2.400.0: { uid: { name, code, at } }, whoever this account blocked (RRG.block)
  blocked: {},
  _auth: null, _db: null, _started: false,
  _cbs: [], _listeners: [], _friendRefs: {}, _reqRefs: {}, _presenceRef: null,
  // v2.24.1: per-connection presence state (see rrgSetPresence).
  _presenceConnRef: null, _presenceConnId: null, _presenceWatch: false, _presenceOff: false
};
// v2.64.2: these three were assigned up with the counters (v2.63.0),
// above this declaration — a top-level use of RRG before `const RRG`
// throws, which stopped app-common.js and with it every page.
RRG.holdingStrongCount = holdingStrongCount;
// Re-sync the public trackers from the private stats (review.js calls
// this after a review changes a verse's state).
RRG.syncTrackers = function(){
  if (!RRG.user || !RRG._db) return;
  const uid = RRG.user.uid;
  RRG._db.ref("users/" + uid + "/stats").once("value").then(function(snap){
    if (!RRG.user || RRG.user.uid !== uid) return;
    return RRG._db.ref("users/" + uid + "/trackers").update(trackersFromStats(snap.val() || {}));
  }).catch(function(){});
};
RRG.trackersFromStats = trackersFromStats;      // written with update(), never set(): the wall of the garage stands beside the counts (stickers.js)
function rrgEmit(){
  rrgCacheAccount();
  RRG._cbs.slice().forEach(function(cb){ try { cb(RRG); } catch(e){} });
  rrgBell();
}
// v2.358.0: each friend answers four times as a page opens, and every answer
// drew the whole page again: with a hundred friends 15 seconds of work on a slow
// phone. What friends say is drawn together, a moment later.
let rrgEmitTimer = null;
function rrgEmitSoon(){
  if (rrgEmitTimer) return;
  rrgEmitTimer = setTimeout(function(){ rrgEmitTimer = null; rrgEmit(); }, 120);
}
// ── Local account cache (smooth loading, the owner's standing rule, v2.0.4) ──
// The signed-in profile, stats and friends are mirrored into localStorage
// on every state change, so the next page can paint them instantly in
// their final layout and then refresh silently from Firebase — no
// "loading" swap, no layout shift. The cache is cleared on sign-out.
// The <head> bootstraps on index.html / home.html read the same keys
// directly (they run before this file loads).
const ACCOUNT_CACHE_KEY = "rrgAccountCache";
// v2.13.0: the cache is per slot, so switching accounts never
// paints the previous account's profile for a frame. Slot 0 keeps
// the legacy key byte-for-byte; named slots suffix it.
function rrgAccountCacheKey(){
  const slot = (typeof RRG._slot === "number") ? RRG._slot : rrgBootSlot();
  return slot === 0 ? ACCOUNT_CACHE_KEY : ACCOUNT_CACHE_KEY + "_acct" + slot;
}
function rrgCacheAccount(){
  try {
    if (RRG.user && RRG.profile && RRG.username()){
      lsSet(rrgAccountCacheKey(), JSON.stringify({
        uid: RRG.user.uid, profile: RRG.profile, stats: RRG.stats,
        friends: RRG.friendsNow().friends, friendInfo: RRG.friendsNow().info,
        savedAt: Date.now()
      }));
    } else if (!RRG.user && RRG.ready){
      lsSet(rrgAccountCacheKey(), "");
    }
  } catch(e){}
}
function rrgCachedAccount(){
  try {
    const raw = lsGet(rrgAccountCacheKey());
    const c = raw ? JSON.parse(raw) : null;
    return c && c.profile ? c : null;
  } catch(e){ return null; }
}
// Who my friends are, also before the account has said so: until then as this device knew them the last time, for the same account only.
let rrgFriendsOf = "", rrgFriendsWas;
RRG.friendsNow = function(){
  if (rrgFriendsWas === undefined) rrgFriendsWas = rrgCachedAccount();
  const c = rrgFriendsWas, mine = c && c.friends && (RRG.user ? c.uid === RRG.user.uid : !RRG.ready), info = Object.assign({}, mine && c.friendInfo);
  Object.keys(RRG.friendInfo || {}).forEach(function(u){ const i = RRG.friendInfo[u]; info[u] = info[u] && i && !i.avatarId ? Object.assign({}, info[u], i, { name: i.name || info[u].name, avatarId: info[u].avatarId }) : i; });   // the light of a friend can come before the face
  return { friends: (RRG.user ? rrgFriendsOf === RRG.user.uid || Object.keys(RRG.friends || {}).length : RRG.ready) ? RRG.friends || {} : mine ? c.friends : {}, info: info };
};
// Whose page this is before the account has answered: "uid:…", "guest", or "" for nobody known.
RRG.bootOwner = function(){
  if (RRG.ready) return RRG.user ? "uid:" + RRG.user.uid : guestComplete() ? "guest" : "";
  const c = rrgCachedAccount(); return c && c.uid ? "uid:" + c.uid : (window.__rrgBoot || {}).guest ? "guest" : "";
};
function rrgCachedIdentity(){
  const c = rrgCachedAccount();
  if (!c) return null;
  const p = c.profile;
  return {
    name: p.username || p.displayName || "", avatarId: p.avatarId || p.username ? rrgAvatarOf(p.avatarId) : "",
    description: p.description || "", look: p.look || null, showCounters: p.showCounters,
    showVerses: p.showVerses, showWords: p.showWords,
    friendCode: p.friendCode || "", guest: false
  };
}
RRG.onChange = function(cb){
  RRG._cbs.push(cb);
  if (RRG.ready){ try { cb(RRG); } catch(e){} }
};
RRG.db = function(){ return RRG._db; };
RRG.auth = function(){ return RRG._auth; };
// v2.22.2 — SERVER TIME FOR STALENESS (the clock-skew rule): the
// Firebase server clock's offset from this device's clock, fed by
// `.info/serverTimeOffset` from the moment the database exists.
// RRG.serverNow() is this device's best estimate of the server's
// clock, or null while the offset is unknown — any judgement over
// a server-written timestamp must use it (and fail safe on null),
// never the raw local clock. Showdown's mpServerNow is the same
// primitive in the game page's own idiom.
RRG._serverOffsetMs = null;
RRG.serverNow = function(){
  return (typeof RRG._serverOffsetMs === "number" && isFinite(RRG._serverOffsetMs))
    ? Date.now() + RRG._serverOffsetMs
    : null;
};
function rrgIsSigninPage(){
  const p = window.location.pathname || "";
  return /(^|\/)index\.html$/.test(p) || /(^|\/)$/.test(p);
}
async function rrgClaimFriendCode(uid){
  const db = RRG._db;
  for (let i = 0; i < 10; i++){
    const code = makeCode();
    try {
      const result = await db.ref("friendCodes/" + code).transaction(function(current){
        return current === null ? uid : undefined;
      });
      if (result && result.committed) return code;
    } catch(e){}
  }
  return "";
}
// A new friend code, and with it a new link (friend-link.js): for somebody whose
// link was passed around too far. The old one opens nothing any more; friends
// and requests stay. The new code is taken first, because the database only
// lets a profile carry a code that is already its own.
RRG.renewFriendCode = async function(){
  if (!RRG.user || !RRG.profile) return false;
  const db = RRG._db, uid = RRG.user.uid, old = RRG.profile.friendCode, code = await rrgClaimFriendCode(uid);
  if (!code) return false;
  const updates = {};
  updates["users/" + uid + "/profile/friendCode"] = code;
  if (old) updates["friendCodes/" + old] = null;
  try { await db.ref().update(updates); }
  catch(e){ db.ref("friendCodes/" + code).remove().catch(function(){}); return false; }
  if (RRG.profile) RRG.profile.friendCode = code;
  rrgEmit();
  return true;
};
// ── Presence (v2.24.1 — defect-hunt F7 + F8 + PR3: presence
// done properly) ─────────────────────────────────────────────
// The record at presence/<uid> is PER-CONNECTION now:
//   presence/<uid>/conns/<connId> = <server ts the conn registered>
//   presence/<uid>/online         = the legacy mirror (below)
//   presence/<uid>/lastSeen       = server ts of the last register / disconnect
//   presence/<uid>/pv             = 2 — this record is conns-era
// Each page instance mints ONE connId for its life,
//   <browserInstance>-<pageInstance>
// (joined with a hyphen: a Firebase key may not contain
// '.', and the connId IS a key)
// where browserInstance is a random id kept in localStorage —
// shared by every tab of this browser profile, hub pages and
// Origin alike (Origin mints/reads the same key) — and
// pageInstance is random per page load. A conn registers
// itself on sign-in and on every (re)connect (.info/connected
// — PR3: presence follows the CONNECTION, not the page load,
// so a socket blip heals itself with no reload), and its own
// onDisconnect removes exactly its own entry. Closing one of
// two tabs therefore removes one entry and the person stays
// online (F7 — the old single node had one onDisconnect, and
// EITHER tab's close marked the person offline everywhere).
//
// THE READER RULE (rrgPresenceOnline — the one place a raw
// record is interpreted; the friend / request listeners store
// only the normalised { online, lastSeen } it produces):
//   ONLINE iff the record has at least one conns entry; OR —
//   for a record with NO pv marker (written by a pre-v2.24.1
//   client, which knows no conns) — legacy online === true
//   with a lastSeen no more than PRESENCE_LEGACY_FRESH_MS old
//   in SERVER time (RRG.serverNow; while the offset is still
//   unknown the legacy flag is taken at face value — the
//   pre-v2.24.1 behaviour — for that brief boot window). A
//   conns-era record (pv === 2) with no live conns is OFFLINE,
//   full stop: the legacy fields on it are a mirror for old
//   readers, never evidence. The mirror is maintained in the
//   safe direction only: registering writes online:true +
//   lastSeen (a writer holding a live conn knows at least one
//   conn exists); nothing but an explicit sign-out ever writes
//   online:false, and it does so by transaction, only when no
//   conns remain (rrgPresenceLeave) — one connection must
//   never speak for the others.
// Hiding (showStatus, v2.21.1) is untouched by all of this:
// it stays a display gate on the reader's side
// (statusVisibleFor), exactly as before.
const PRESENCE_LEGACY_FRESH_MS = 10 * 60 * 1000;
const BROWSER_INSTANCE_KEY = "tp_browser_instance";
function rrgBrowserInstanceId(){
  let id = null;
  try { id = window.localStorage.getItem(BROWSER_INSTANCE_KEY); } catch(e){}
  if (!id){
    id = "b" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    try { window.localStorage.setItem(BROWSER_INSTANCE_KEY, id); } catch(e){}
  }
  return id;
}
RRG.browserInstanceId = rrgBrowserInstanceId;
function rrgPresenceConnId(){
  if (!RRG._presenceConnId){
    RRG._presenceConnId = rrgBrowserInstanceId() + "-" +
      "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }
  return RRG._presenceConnId;
}
function rrgPresenceRegister(){
  if (!RRG.user || !RRG._db || RRG._presenceOff) return;
  // v2.75.0: no connection entry until this page KNOWS the chosen
  // status (cached on this device or read from the account), and
  // none at all while it is Appear offline — so the record never
  // shows this player online, even for a moment.
  if (!window.TPStatus || !TPStatus.chosen() || TPStatus.chosen() === "offline") return;
  try {
    const base = RRG._db.ref("presence/" + RRG.user.uid);
    RRG._presenceRef = base;
    const connRef = base.child("conns/" + rrgPresenceConnId());
    RRG._presenceConnRef = connRef;
    // Cancel first (a cancel covers this location AND its
    // children): it clears any stale ops an earlier register
    // queued on this connection, so the two ops below are the
    // only ones this page carries.
    try { base.onDisconnect().cancel(); } catch(e){}
    // This connection's departure removes exactly its own
    // entry, and stamps the base's lastSeen as it goes.
    connRef.onDisconnect().remove();
    base.onDisconnect().update({ lastSeen: firebase.database.ServerValue.TIMESTAMP });
    connRef.set(TPStatus.connEntry()); /* { t } = a conn that checks in (v2.82.0), a = what an Available player is doing (v2.204.0) */
    base.update({ online: true, lastSeen: firebase.database.ServerValue.TIMESTAMP, pv: 2 });
    TPStatus.onRegistered(RRG._db, RRG.user.uid, rrgPresenceConnId());
  } catch(e){}
}
function rrgSetPresence(){
  if (!RRG.user || !RRG._db) return;
  RRG._presenceOff = false;
  // v2.75.0: the conn is written only once the ACCOUNT's choice
  // has been read (rrgOnlineStatusAdopt) — not from this device's
  // cache, which may be older than a choice made on another
  // device — so Appear offline never flashes green on a new load.
  rrgPresenceRegister();
  // PR3: registered once per page — presence follows the
  // connection. A blip fires this conn's onDisconnect (the
  // entry goes), the socket reconnects, .info/connected lands
  // true again and the conn re-registers: the person is back
  // online with no page load involved. Before this, nothing
  // re-marked presence after a blip — a blipped user showed
  // offline until their next page load.
  if (RRG._presenceWatch) return;
  RRG._presenceWatch = true;
  try {
    RRG._db.ref(".info/connected").on("value", function(snap){
      if (snap && snap.val() === true && window.TPStatus) TPStatus.sure(RRG._db, RRG.user && RRG.user.uid).then(function(ok){ if (ok) rrgPresenceRegister(); });
    });
  } catch(e){}
}
// Sign-out, from this browser: remove this page's conn, then
// every conn THIS BROWSER minted (its other tabs share the
// sign-out — Firebase Auth is per browser profile, so signing
// out here signs them out too, and their conns must not
// linger), and flip the legacy mirror offline ONLY if no
// conns remain — another device's conns are untouched and
// keep the person online. Runs while this client is still
// authed, so the writes are allowed on its own node.
async function rrgPresenceLeave(){
  RRG._presenceOff = true;
  const base = RRG._presenceRef;
  if (window.TPStatus){ try { await TPStatus.onUnregistered(rrgBrowserInstanceId()); } catch(e){} TPStatus.setChosen(null); }
  if (!base) return;
  try { if (RRG._presenceConnRef) await RRG._presenceConnRef.remove(); } catch(e){}
  try { await base.update({ lastSeen: firebase.database.ServerValue.TIMESTAMP }); } catch(e){}
  try {
    const prefix = rrgBrowserInstanceId();
    await base.transaction(function(cur){
      if (!cur || typeof cur !== "object") return cur;
      if (cur.conns && typeof cur.conns === "object"){
        Object.keys(cur.conns).forEach(function(k){
          if (k.indexOf(prefix) === 0) delete cur.conns[k];
        });
        if (!Object.keys(cur.conns).length) delete cur.conns;
      }
      if (!cur.conns) cur.online = false;
      return cur;
    });
  } catch(e){}
}
function rrgPresenceOnline(raw){
  if (!raw || typeof raw !== "object") return false;
  const conns = raw.conns;
  // v2.82.0: only conns that still check in (TPStatus.connLive)
  // count; a leftover entry no longer keeps anyone online.
  if (conns && typeof conns === "object" && Object.keys(conns).some(function(k){
    return window.TPStatus ? TPStatus.connLive(conns[k], RRG.serverNow()) : true;
  })) return true;
  // A conns-era record with no live conns is offline — its
  // legacy fields are a mirror for old readers, not evidence.
  if (raw.pv === 2) return false;
  // A pre-v2.24.1 record: the legacy flag, trusted only while
  // its lastSeen is fresh in server time (an old client that
  // vanished without its onDisconnect firing ages out instead
  // of haunting the friends list forever).
  if (raw.online !== true) return false;
  const ls = typeof raw.lastSeen === "number" ? raw.lastSeen : null;
  if (ls === null) return false;
  const now = RRG.serverNow();
  if (now === null) return true;
  const age = now - ls;
  return age <= PRESENCE_LEGACY_FRESH_MS && age >= -60000;
}
RRG.presenceOnline = rrgPresenceOnline;
// The shape every surface already reads: { online, lastSeen }.
// info.presence is ALWAYS this normalised object now (never
// the raw record), so the display expressions keep their
// exact v2.21.1 meaning on every surface.
function rrgNormalizePresence(raw){
  if (!raw || typeof raw !== "object") return { online: false, lastSeen: null };
  return {
    online: rrgPresenceOnline(raw),
    lastSeen: typeof raw.lastSeen === "number" ? raw.lastSeen : null,
    // v2.75.0: the record itself rides along for RRG.statusOf
    // (status, idle and parked notes); display code never reads it.
    raw: raw
  };
}
RRG.normalizePresence = rrgNormalizePresence;
// ── Online status (v2.75.0 — the owner, 23 Dec 2026) ──
// The chosen status and its reader rule live in status.js
// (TPStatus, shared with Origin). This block applies a choice to
// THIS page's presence. Appear offline takes this page's
// connection entry away (and its idle/parked notes) and writes no
// new one until another status is chosen; the legacy online flag
// flips off only when no conns remain, as on sign-out.
async function rrgPresenceQuiet(chosenHere){
  RRG._presenceOff = true;
  const base = RRG._presenceRef || (RRG.user && RRG._db ? RRG._db.ref("presence/" + RRG.user.uid) : null);
  const seen = chosenHere && !!RRG._presenceConnRef;   // v2.888.0: "last seen" is the moment they chose it, never the moment another page of theirs opens or wakes and hears of it
  if (!base) return;
  try { base.onDisconnect().cancel(); } catch(e){}
  try { if (RRG._presenceConnRef) await RRG._presenceConnRef.remove(); } catch(e){}
  if (window.TPStatus){ try { await TPStatus.onUnregistered(null); } catch(e){} }
  try {
    await base.transaction(function(cur){
      if (!cur || typeof cur !== "object") return cur;
      if (cur.conns && typeof cur.conns === "object"){
        delete cur.conns[rrgPresenceConnId()];
        if (!Object.keys(cur.conns).length) delete cur.conns;
      }
      if (!cur.conns) cur.online = false;
      if (seen) cur.lastSeen = RRG.serverNow() || Date.now();
      return cur;
    });
  } catch(e){}
}
function rrgOnlineStatusApply(st, chosenHere){
  if (!window.TPStatus || !RRG.user || !RRG._db) return;
  const prev = TPStatus.chosen();
  TPStatus.setChosen(st);
  TPStatus.cacheSet(RRG.user.uid, st);
  if (st === "offline" || st === TPStatus.GHOST){   // an admin's ghost is Appear offline to everybody else
    if (prev !== "offline" || !RRG._presenceOff) rrgPresenceQuiet(chosenHere);
  } else {
    RRG._presenceOff = false;
    if (prev === "offline" || prev === null) rrgPresenceRegister();
  }
  TPStatus.syncPickers(rrgMyStatusNow());
  rrgPaintChipDot();
}
// The two account prefs arrive separately; the choice is decided
// once both have been seen (TPStatus.effective — the more private
// one wins), and the public presence mirror follows it.
const rrgStatusSeen = { uid: null, online: undefined, show: undefined };
function rrgOnlineStatusAdopt(which, value){
  if (!RRG.user || RRG._gone) return;
  if (rrgStatusSeen.uid !== RRG.user.uid){ rrgStatusSeen.uid = RRG.user.uid; rrgStatusSeen.online = undefined; rrgStatusSeen.show = undefined; }
  rrgStatusSeen[which] = value === undefined ? null : value;
  if (rrgStatusSeen.online === undefined || rrgStatusSeen.show === undefined) return;
  const st = TPStatus.effective(rrgStatusSeen.online, rrgStatusSeen.show);
  rrgOnlineStatusApply(st);
  TPStatus.publish(RRG._db, RRG.user.uid, st);
  rrgEmit();
}
RRG.onlineStatus = function(){ return window.TPStatus ? TPStatus.chosen() : null; };
RRG.setOnlineStatus = function(st){
  if (!window.TPStatus || !(TPStatus.valid(st) || st === TPStatus.GHOST && TPStatus.admin()) || !RRG.user || !RRG._db) return false;
  const hidden = st === "offline" || st === TPStatus.GHOST;
  lsSet(STATUS_VIS_KEY, hidden ? "off" : "on");
  TPStatus.save(RRG._db, RRG.user.uid, st);
  rrgStatusSeen.uid = RRG.user.uid; rrgStatusSeen.online = st; rrgStatusSeen.show = !hidden;
  rrgOnlineStatusApply(st, true);
  rrgEmit();
  return true;
};
// What a friend (or request counterpart) shows as: one of the four
// statuses, through the one reader rule. Every surface that shows
// someone's status asks this — never the raw record.
RRG.statusOf = function(info){
  if (!info || !window.TPStatus) return "offline";
  const p = info.presence;
  const raw = p && p.raw;
  if (!raw) return (p && p.online === true && statusVisibleFor(info)) ? "available" : "offline";
  return TPStatus.read(raw, RRG.serverNow(), info.showStatus, rrgPresenceOnline(raw));
};
// v2.204.0: what an Available friend is doing (TPStatus.DOINGS), or null, and
// the words for both: "Stamping the Word", or "Available" when it's nothing.
RRG.doingOf = function(info){
  const raw = info && info.presence && info.presence.raw;
  return raw && window.TPStatus ? TPStatus.doing(raw, RRG.serverNow(), info.showStatus, rrgPresenceOnline(raw)) : null;
};
RRG.statusWords = function(info){
  const st = RRG.statusOf(info);
  return window.TPStatus ? TPStatus.seenLabel(st, langPref(), RRG.doingOf(info)) : "";
};
// A friend's status can change with no new data (a parked tab
// crossing the 10-minute mark, or ageing out): re-read every 30s
// and redraw only when someone's status actually changed.
let rrgStatusSig = "";
setInterval(function(){
  if (!RRG.user || !window.TPStatus) return;
  const sig = RRG.langPref() + "#" + Object.keys(RRG.friendInfo || {}).sort().map(function(k){ return k + ":" + RRG.statusOf(RRG.friendInfo[k]) + ":" + (RRG.doingOf(RRG.friendInfo[k]) || ""); }).join(",");
  if (rrgStatusSig && sig !== rrgStatusSig){ rrgStatusSig = sig; rrgEmit(); }
  else rrgStatusSig = sig;
}, 30000);
function rrgListen(ref, callback, onFail){
  const wrapped = function(snapshot){ callback(snapshot); };
  RRG._listeners.push({ ref: ref, callback: wrapped });
  ref.on("value", wrapped, onFail || function(){});
}
function rrgDetachUserListeners(){
  // v2.20.0: the notification ledger dies with the session, so
  // the next sign-in baselines afresh.
  rrgNotifyReset();
  // v2.22.1: the invite banner dies with the session too.
  rrgInviteBannerReset();
  RRG._listeners.forEach(function(entry){
    try { entry.ref.off("value", entry.callback); } catch(e){}
  });
  RRG._listeners = [];
  rrgPrefWatchUid = null;
  Object.keys(RRG._friendRefs).forEach(function(fuid){
    const refs = RRG._friendRefs[fuid];
    try { refs.profileRef.off("value", refs.profileCb); } catch(e){}
    try { refs.presenceRef.off("value", refs.presenceCb); } catch(e){}
    if (refs.more) refs.more();
  });
  RRG._friendRefs = {};
  // v2.14.0: the request-counterparty hydration listeners go too.
  Object.keys(RRG._reqRefs).forEach(rrgDropRequestListeners);
}
RRG.friendMore = rrgFriendMore;
/* v2.441.0 (the owner, 25 Dec 2026: "see friend's houses by viewing their profiles"): a friend's garage is house.html#visit,
   and whoever comes by can wave, once a day. The wave stands on the visitor's own profile, which friends read; nobody can
   write into anybody else's account, so there is no Firebase rule to change. */
RRG.visit = function(uid){
  if (!RRG.friends[uid]) return;
  try { sessionStorage.setItem("tp_visit", uid); } catch(e){ return; }
  if (/(^|\/)house\.html$/.test(location.pathname)){ location.hash = "visit"; location.reload(); } else rrgGo("house.html#visit", true);
};
RRG.wavedToday = function(uid){ const at = (((RRG.profile || {}).waves) || {})[uid], now = RRG.serverNow(); return typeof at === "number" && at <= now + 60000 && new Date(at).toDateString() === new Date(now).toDateString(); };
RRG.wave = function(uid){
  if (!RRG.user || !RRG.profile || !RRG.friends[uid]) return Promise.resolve(false);
  if (RRG.wavedToday(uid)) return Promise.resolve(true);
  const had = RRG.profile.waves || {}, up = {}, now = RRG.serverNow(); up[uid] = firebase.database.ServerValue.TIMESTAMP;
  Object.keys(had).forEach(function(k){ if (k !== uid && !(now - had[k] < 14 * 86400000)) up[k] = null; });      // old ones go
  return Promise.race([RRG._db.ref("users/" + RRG.user.uid + "/profile/waves").update(up).then(function(){ return true; }), new Promise(function(ok){ setTimeout(ok, 9000, false); })]).then(function(ok){
    if (ok){ const w = Object.assign({}, had); Object.keys(up).forEach(function(k){ if (up[k] === null) delete w[k]; else w[k] = now; }); RRG.profile.waves = w; rrgEmit(); } return ok;
  }).catch(function(){ return false; });
};
// Friends who waved lately, for the bell: { uid: { name, ts, info } }
RRG.waves = function(){ const o = {}, now = RRG.serverNow(); Object.keys(RRG.friends || {}).forEach(function(u){ const i = RRG.friendInfo[u] || {}; if (i.waved > 0 && now - i.waved < 3 * 86400000 && i.waved < now + 600000) o[u] = { name: i.name, ts: i.waved, info: i }; }); return o; };
/* Cheering friends on, several at once (cheer.js, bell.js; what is written and for how long: shells.js, "Cheering friends on"). n: which line, or "t" for a thank you. Resolves true once it went through */
RRG.cheer = function(ids, n){
  const all = Object.keys(RRG.friends || {}), mine = (ids || []).filter(function(u){ return !!RRG.friends[u]; }); if (!RRG.user || !RRG.profile || !mine.length || !window.TPShells) return Promise.resolve(false);
  return TPShells.cheer({ db: RRG._db, uid: RRG.user.uid, had: RRG.profile.cheers, ids: mine, all: mine.length === all.length && all.length > 1, n: n, now: RRG.serverNow() }).then(function(L){ if (L && RRG.profile){ RRG.profile.cheers = L; rrgEmit(); } return !!L; });
};
RRG.cheerRest = function(uid){ return window.TPShellsCore ? TPShellsCore.cheerRest((RRG.profile || {}).cheers, uid, RRG.serverNow()) : 0; };
// Friends who cheer me on, for the bell: { uid: { name, ts, n, info, mine: when I last sent them something } }
RRG.cheers = function(){ const o = {}, now = RRG.serverNow(), me = (RRG.user || {}).uid, C = window.TPShellsCore; if (me && C) Object.keys(RRG.friends || {}).forEach(function(u){ const i = RRG.friendInfo[u] || {}, e = !(RRG.blocked || {})[u] && C.cheerFor(i.cheers, me, now, RRG.friends[u].addedAt); if (e) o[u] = { name: i.name, ts: e.t, n: e.n, info: i, mine: (C.cheerFor((RRG.profile || {}).cheers, u, now) || {}).t || 0 }; }); return o; };
/* The noticeboard's job of the week, with friends (jobs-week.js): what I have done of it, and whom I asked, stands on my own profile, as waves do. up: { "p": 3, "to/<friend>": when, "../w12": null } */
RRG.weekNote = function(week, up){
  const all = {}, keys = Object.keys(up || {}); if (!RRG.user || !RRG.profile || !keys.length) return Promise.resolve(false);
  keys.forEach(function(k){ all[k.indexOf("../") ? "w" + week + "/" + k : k.slice(3)] = up[k]; });
  return Promise.race([RRG._db.ref("users/" + RRG.user.uid + "/profile/jobs").update(all).then(function(){ return true; }), new Promise(function(ok){ setTimeout(ok, 9000, false); })]).catch(function(){ return false; });
};
// Friends who ask for my help with it, for the bell: { uid: { name, ts, info } }. Not once I help, or it is over
RRG.helps = function(){ const o = {}, now = RRG.serverNow(), me = (RRG.user || {}).uid, mine = (RRG.profile || {}).jobs || {}; if (!me) return o; Object.keys(RRG.friends || {}).forEach(function(u){ const i = RRG.friendInfo[u] || {}, L = i.jobs || {}; if ((RRG.blocked || {})[u]) return; Object.keys(L).forEach(function(w){ const n = L[w] || {}, at = (n.to || {})[me]; if (typeof at === "number" && at <= now + 600000 && !n.of && !n.end && n.till > now && !(mine[w] && (mine[w].of || mine[w].end || Object.keys(mine[w].all || {}).length))) o[u] = { name: i.name, ts: at, info: i }; }); }); return o; };
// v2.697.0: the newest sticker or verse of each friend, for the bell (stickers.js has the rest)
RRG.gifts = function(){ const o = {}, now = RRG.serverNow(); Object.keys(RRG.friends || {}).forEach(function(u){ const i = RRG.friendInfo[u] || {}; let top = 0, k = ""; Object.keys(i.gifts || {}).forEach(function(g){ const e = i.gifts[g] || {}; if (e.t > top && e.t < now + 600000){ top = e.t; k = String(e.k || ""); } }); if (top && now - top < 3 * 86400000 && !(RRG.blocked || {})[u]) o[u] = { name: i.name, ts: top, info: i, verse: /^v-/.test(k) }; }); return o; };
document.addEventListener("click", function(ev){ const b = ev.target.closest && ev.target.closest("[data-visit]"); if (b){ ev.preventDefault(); RRG.visit(b.getAttribute("data-visit")); } });
function rrgSyncFriendListeners(){
  const db = RRG._db;
  Object.keys(RRG._friendRefs).forEach(function(fuid){
    if (!RRG.friends[fuid]){
      const refs = RRG._friendRefs[fuid];
      try { refs.profileRef.off("value", refs.profileCb); } catch(e){}
      try { refs.presenceRef.off("value", refs.presenceCb); } catch(e){}
      if (refs.more) refs.more();
      delete RRG._friendRefs[fuid];
      delete RRG.friendInfo[fuid];
    }
  });
  Object.keys(RRG.friends).forEach(function(fuid){
    if (RRG._friendRefs[fuid]) return;
    RRG.friendInfo[fuid] = RRG.friendInfo[fuid] || {};
    const profileRef = db.ref("users/" + fuid + "/profile");
    const presenceRef = db.ref("presence/" + fuid);
    const profileCb = function(snapshot){
      const value = snapshot.val() || {};
      const info = RRG.friendInfo[fuid] || (RRG.friendInfo[fuid] = {});
      info.name = value.username || value.displayName || info.name || "Player";
      if (value.avatarId) info.avatarId = value.avatarId;
      info.look = value.look || null; info.home = value.home || null; info.waved = ((value.waves || {})[(RRG.user || {}).uid]) || 0;      // v2.441.0: what stands in their garage; when they last waved at mine
      info.cheers = value.cheers || null;      // whom they cheer on (shells.js)
      info.jobs = value.jobs || null;      // the job of the week they are on (jobs-week.js)
      info.gifts = ((value.gifts || {})[(RRG.user || {}).uid]) || null; info.got = value.got || 0;      // v2.697.0: what they left in mine; up to when they have collected (stickers.js)
      info.description = value.description || "";
      info.showCounters = value.showCounters;
      info.showVerses = value.showVerses;
      info.showWords = value.showWords;
      info.showAchievements = value.showAchievements;
      info.showStatus = value.showStatus;
      rrgEmitSoon();
    };
    const presenceCb = function(snapshot){
      const info = RRG.friendInfo[fuid] || (RRG.friendInfo[fuid] = {});
      // v2.24.1: store the NORMALISED presence (the reader
      // rule lives in rrgPresenceOnline), never the raw record.
      info.presence = rrgNormalizePresence(snapshot.val());
      rrgEmitSoon();
    };
    RRG._friendRefs[fuid] = { profileRef: profileRef, profileCb: profileCb, presenceRef: presenceRef, presenceCb: presenceCb };
    profileRef.on("value", profileCb, function(){});
    presenceRef.on("value", presenceCb, function(){});
  });
}
// What only a friend's own card shows: the two personal-tracker counts and the
// achievements (each only where its owner allows it: trackerVisibleFor,
// achievementsVisibleFor). Their game stats and match history are never fetched
// (v2.2.0). Fetched when that card is opened (rrgFpRender), and kept up to date
// from then on. Before v2.364.0 every page fetched them for every friend: with fifty
// friends 122 of the 162 KB each page took from the database, and the free plan's
// month holds 10 GB.
function rrgFriendMore(fuid){
  const refs = RRG._friendRefs[fuid], db = RRG._db;
  if (!refs || refs.more || !db) return;
  const got = [["trackers", function(value){
    const t = { verses: value.verses || 0, words: value.words || 0 };
    if (typeof value.holding === "number") t.holding = value.holding;
    if (typeof value.wall === "string") t.wall = value.wall;      // what friends left on the walls of their garage (stickers.js)
    return t;
  }], ["achievements", function(value){ return value; }]].map(function(f){
    const ref = db.ref("users/" + fuid + "/" + f[0]);
    const cb = function(snapshot){
      const info = RRG.friendInfo[fuid] || (RRG.friendInfo[fuid] = {});
      info[f[0]] = f[1](snapshot.val() || {});
      rrgEmitSoon();
    };
    ref.on("value", cb, function(){});
    return { ref: ref, cb: cb };
  });
  refs.more = function(){ got.forEach(function(g){ try { g.ref.off("value", g.cb); } catch(e){} }); };
}
// v2.14.0: the same hydration for friend-request counterparties, so
// request rows render with live names and avatars like friend rows (the
// {name, code, ts} snapshot on the entry is the fallback). v2.108.0: a
// pending request shows the name, the picture and the line under the name;
// whether somebody is online is for their friends.
function rrgSyncRequestListeners(){
  const db = RRG._db;
  if (!db) return;
  const wanted = {};
  Object.keys((RRG.friendRequests && RRG.friendRequests.in) || {}).forEach(function(ruid){ wanted[ruid] = true; });
  Object.keys((RRG.friendRequests && RRG.friendRequests.out) || {}).forEach(function(ruid){ wanted[ruid] = true; });
  Object.keys(RRG._reqRefs).forEach(function(ruid){
    if (!wanted[ruid]){
      rrgDropRequestListeners(ruid);
      delete RRG.friendReqInfo[ruid];
    }
  });
  Object.keys(wanted).forEach(function(ruid){
    if (RRG._reqRefs[ruid]) return;
    RRG.friendReqInfo[ruid] = RRG.friendReqInfo[ruid] || {};
    RRG._reqRefs[ruid] = [["username", "name"], ["avatarId", "avatarId"], ["description", "description"]].map(function(f){
      const ref = db.ref("users/" + ruid + "/profile/" + f[0]);
      const cb = function(snapshot){
        const info = RRG.friendReqInfo[ruid] || (RRG.friendReqInfo[ruid] = {});
        if (snapshot.val()) info[f[1]] = snapshot.val();
        rrgEmitSoon();
      };
      ref.on("value", cb, function(){});
      return { ref: ref, cb: cb };
    });
  });
}
function rrgDropRequestListeners(ruid){
  (RRG._reqRefs[ruid] || []).forEach(function(r){ try { r.ref.off("value", r.cb); } catch(e){} });
  delete RRG._reqRefs[ruid];
}
// What came for this account (v2.400.0). Requests and invites are kept as they came,
// and everything that shows them gets them without those of a blocked person.
let rrgCame = { known: false, invites: null, requests: null };
// A ghost admin (status.js) hears nobody: invites, requests, knocks and waves stay where they were
// left, whoever sent them sees what they see with anybody offline, and all of it stands in the bell afterwards.
function rrgAsGhost(){ return !!(window.TPStatus && TPStatus.ghost()); }
if (window.TPStatus) TPStatus.onGhost(function(){ rrgNotifyReset(); rrgInvitesCame(); rrgRequestsCame(); rrgPaintChipDot(); if (window.TPBell) TPBell.sync(); rrgEmit(); });
function rrgInvitesCame(){
  if (!rrgCame.known || !rrgCame.invites) return;
  const all = rrgCame.invites, shown = {};
  if (rrgAsGhost()){ RRG.invites = {}; if (window.TPDoor) TPDoor.take({}); rrgRenderHomeBadge(); rrgInviteBannerReset(); if (window.TPBell) TPBell.sync(); rrgEmit(); return; }
  Object.keys(all).forEach(function(code){ if (!RRG.blocked[(all[code] || {}).fromUid]) shown[code] = all[code]; });
  if (window.TPDoor) TPDoor.take(shown);   // a friend at the door is no invite to a game (door.js)
  RRG.invites = shown;
  // v2.19.0: pending game invites are a door-badge component,
  // so the badge re-renders from inside this listener too —
  // the same piggyback pattern as the two sidebar badges.
  if (window.TPBell) TPBell.came("i");   // v2.318.0
  // v2.22.1: the Home item's own invite badge rides the same
  // piggyback (the door count's invites component is traceable
  // to exactly one badged menu item — see SHELL-SPEC).
  rrgRenderHomeBadge();
  // v2.20.0: a genuinely new invite may also pop a device
  // notification (the engine baselines the first sync).
  rrgNotifyObserveInvites();
  // v2.22.1: a genuinely new invite also raises the in-page
  // invite banner, and every delivery re-checks the pending
  // records against their rooms (the liveness sweep).
  rrgInviteBannerObserve();
  rrgSweepDeadInvites();
  rrgEmit();
}
// The local state, the counterparties, the self-heal for crossed requests, the
// sidebar's Friends badge, the bell and the device notification.
function rrgRequestsCame(){
  if (!rrgCame.known || !rrgCame.requests) return;
  if (rrgAsGhost()){ RRG.friendRequests = { in: {}, out: rrgCame.requests.out || {} }; rrgRenderFriendBadge(); if (window.TPBell) TPBell.sync(); rrgEmit(); return; }
  const asked = rrgCame.requests.in || {}, shown = {};
  Object.keys(asked).forEach(function(them){ if (!RRG.blocked[them]) shown[them] = asked[them]; });
  RRG.friendRequests = { in: shown, out: rrgCame.requests.out || {} };
  rrgSyncRequestListeners();
  rrgHealFriendRequests();
  rrgRenderFriendBadge();
  if (window.TPBell) TPBell.came("f");   // v2.318.0
  // v2.20.0: a genuinely new incoming request may also pop a
  // device notification (the engine baselines the first sync).
  rrgNotifyObserveFriendRequests();
  rrgEmit();
}
function rrgAttachUserListeners(){
  // v2.20.0: a fresh sign-in starts a fresh notification ledger
  // (baselines land with each listener's first sync below).
  rrgNotifyReset();
  const db = RRG._db, uid = RRG.user.uid;
  rrgListen(db.ref("users/" + uid + "/profile"), function(snapshot){
    const value = snapshot.val();
    if (value){ rrgAvatarTidy(value); RRG.profile = value; rrgNamesTidy(value.username); rrgEmit(); }
    // v2.358.0: all gone? The account may have been deleted on another device. Then
    // this page isn't that person any more; it stayed signed in, and wrote to it.
    else if (RRG.username() && !RRG._gone){
      RRG._gone = RRG._presenceOff = true;   // and nothing of theirs is written again
      try { if (RRG._presenceRef) RRG._presenceRef.onDisconnect().cancel(); if (RRG._presenceConnRef) RRG._presenceConnRef.onDisconnect().cancel(); } catch(e){}
      if (!RRG._leaving && window.TPSeat) [1500, 8000].forEach(function(ms){ setTimeout(function(){ if (RRG.user && RRG.user.uid === uid) TPSeat._ended(true); }, ms); });
    }
  });
  // The fresh start before Live (fresh.js), heard on an open page: badges can be
  // earned again here, and a page that shows progress is drawn again from nothing.
  // A game is left alone: it reads the account's own numbers as it saves.
  if (window.TPFresh) rrgListen(db.ref("users/" + uid + "/freshStart"), function(snapshot){
    if (!TPFresh.hear(uid, snapshot.val())) return;
    RRG._achPending = {};
    if (!/(stamp|fast-victorious|impostor)\.html$/.test(window.location.pathname)) setTimeout(function(){ window.location.reload(); }, 1500);
  });
  rrgListen(db.ref("users/" + uid + "/stats"), function(snapshot){
    RRG._statsOf = uid;   // null is an answer too: nothing yet
    RRG.stats = snapshot.val();
    rrgEmit();
    RRG.kept.due(uid);   // rounds an earlier page could not save: the account answers now
  });
  // v2.279.0: shells, what was bought and what is on (shells.js, users/<uid>/house)
  if (window.TPShells) rrgListen(db.ref("users/" + uid + "/house"), function(snapshot){
    TPShells.hear(uid, snapshot.val());
    if (window.TPLook) TPLook.sync();
  });
  // v2.400.0: whoever this account blocked, asked for before requests and invites,
  // which wait for it: nothing of a blocked person's is shown, not for a moment.
  RRG.blocked = {}; rrgCame = { known: false, invites: null, requests: null };
  const came = rrgCame;
  const blockedAre = function(map){
    if (came !== rrgCame) return;
    Object.keys(RRG.blocked).forEach(function(them){ if (!map[them]) notifySeen.frTs[them] = 1; });   // unblocked: their old request is no news
    RRG.blocked = map; came.known = true;
    rrgRequestsCame(); rrgInvitesCame(); rrgBlockedTidy();
    rrgEmit();
  };
  rrgListen(db.ref("users/" + uid + "/blocked"), function(snapshot){ blockedAre(snapshot.val() || {}); }, function(){ blockedAre({}); });
  rrgListen(db.ref("users/" + uid + "/friends"), function(snapshot){
    RRG.friends = snapshot.val() || {}; rrgFriendsOf = uid;
    rrgBlockedTidy();
    rrgSyncFriendListeners();
    rrgEmit();
  });
  // Showdown invites (v2.2.0, item 7): friends write invitations into
  // users/<uid>/invites/<roomCode>; the homepage shows them as cards.
  rrgListen(db.ref("users/" + uid + "/invites"), function(snapshot){
    came.invites = snapshot.val() || {};
    rrgInvitesCame();
  });
  // Friend requests (v2.14.0): users/<uid>/friendRequests/{in,out},
  // mirrored entries written by both sides (see the friend-request
  // block near RRG.sendFriendRequest). What a delivery sets off: rrgRequestsCame.
  rrgListen(db.ref("users/" + uid + "/friendRequests"), function(snapshot){
    came.requests = snapshot.val() || {};
    rrgRequestsCame();
  });
  // Theme sync (v2.3.0): the account's stored theme wins on sign-in
  // (see rrgThemeAdoptAccount). No rules change was needed for the
  // prefs node — users/<uid> is already owner-write in
  // database.rules.json, and prefs is never read by other players.
  rrgListen(db.ref("users/" + uid + "/prefs/theme"), function(snapshot){
    if (!rrgPrefOwed("theme", snapshot.val())) rrgThemeAdoptAccount(snapshot.val());
  });
  // Language sync (v2.21.0): the theme pattern again — the
  // account's stored language wins on sign-in (see
  // rrgLangAdoptAccount). Same prefs node, no rules change.
  rrgListen(db.ref("users/" + uid + "/prefs/lang"), function(snapshot){
    if (!rrgPrefOwed("lang", snapshot.val())) rrgLangAdoptAccount(snapshot.val());
  });
  // v2.59.0: the Live score counter is a Fast & Victorious game
  // setting now (room field showLiveCounter, or the solo setup
  // switch), so prefs/showLiveCounter is no longer read. Stored
  // values are left where they are.
  // v2.9.0: my achievements (for the profile section + the
  // idempotent unlock check) and the achievements-visibility pref.
  rrgListen(db.ref("users/" + uid + "/achievements"), function(snapshot){
    const firstSeen = !RRG.achievements;
    RRG.achievements = snapshot.val() || {};
    if (firstSeen && window.TPShells) TPShells.badges(RRG.achievements);   // v2.374.0: the shells of one that was never paid
    var late = RRG._achWait; RRG._achWait = [];
    // one that was earned on a page whose line was down waits on this device (RRG.kept): it is earned now, with its message
    if (firstSeen) RRG.kept.of(uid, "ach").forEach(function(x){ if (RRG.achievements[x.data.id]) RRG.kept.done(uid, x.ref); else if (late.indexOf(x.data.id) < 0) late.push(x.data.id); });
    late.forEach(function(id){ RRG.unlockAchievement(id); });
    rrgEmit();
  });
  rrgListen(db.ref("users/" + uid + "/prefs/showAchievements"), function(snapshot){
    if (!rrgPrefOwed("showAchievements", snapshot.val())) rrgAchievementsAdoptAccount(snapshot.val());
  });
  // Online-status visibility preference (v2.21.1): same prefs
  // node, same pattern (see rrgStatusAdoptAccount).
  rrgListen(db.ref("users/" + uid + "/prefs/showStatus"), function(snapshot){
    rrgStatusAdoptAccount(snapshot.val());
    rrgOnlineStatusAdopt("show", snapshot.val());
  });
  // v2.75.0: the chosen online status (status.js).
  rrgListen(db.ref("users/" + uid + "/prefs/onlineStatus"), function(snapshot){
    rrgOnlineStatusAdopt("online", snapshot.val());
  });
  // Device notifications preference (v2.20.0): same prefs node,
  // same pattern — the account's stored value wins on sign-in
  // and is mirrored into localStorage (see rrgNotifyAdoptAccount).
  rrgListen(db.ref("users/" + uid + "/prefs/deviceNotifications"), function(snapshot){
    if (!rrgPrefOwed("deviceNotifications", snapshot.val())) rrgNotifyAdoptAccount(snapshot.val());
  });
  // v2.65.0: music and sound effects follow the player too.
  rrgListen(db.ref("users/" + uid + "/prefs/music"), function(snapshot){ if (!rrgPrefOwed("music", snapshot.val())) rrgSoundAdoptAccount("music", snapshot.val()); });
  rrgListen(db.ref("users/" + uid + "/prefs/sfx"), function(snapshot){ if (!rrgPrefOwed("sfx", snapshot.val())) rrgSoundAdoptAccount("sfx", snapshot.val()); });
  // v2.68.0: the choices pages asked to follow the player
  // (game setups, Fast & Victorious personal bests, Origin).
  rrgPrefAttachAll(db, uid);
}
// ── Achievements (v2.9.0 — the owner, 18 Dec 2026, ~2:55 AM AEDT:
// "add Achievements in the public profile list (with a way to see
// when they achieved it and in which program which for now is
// probably Showdown, and a subtle achievement unlocked feature
// that entices them to collect it). Like those little titles we
// had before if they received it it will show on their public
// profile. Also let this be something they can also hide from
// public view") ──
// The Showdown session titles become collectable, and Origin
// gains a set of its own (the owner's names, 18 Dec 2026 ~3:00 AM:
// "12 blessings!", "Rv 22:18-19!", "Another tongue!", 🍇 Firstfruits!).
// Earning one banks it at users/<uid>/achievements/<id> =
// { ts, program } — publicly readable like the profile and the
// trackers, writable only by the owner (database.rules.json).
// The registry below is the ONE source; Origin carries a mirror
// of its own subset (it is a standalone page) and the test suite
// holds the two identical.
const ACHIEVEMENT_DEFS = [
  // 🎮 Showdown — the session titles, verbatim (v2.8.0).
  // v2.58.0 (the owner, 23 Dec 2026: "Remove watchman achievement"):
  // 🌅 "Watchman on the wall!" (showdown_watchman) is gone — its
  // only earning path, the Continue button, went in v2.36.0. A
  // stored users/<uid>/achievements/showdown_watchman record is
  // simply never shown: the grid draws this registry, not the
  // stored map, and unlockAchievement refuses ids not listed here.
  // tests/check-v2580.js holds every entry to an earning path.
  // v2.17.0: every entry also carries a "howto" — one short,
  // plain sentence for the tile popover, drafted from the real
  // trigger in the awarding code (the owner can reword any of them).
  { id: "showdown_perfect",        art: "perfect", name: "Perfect scroll!",            program: "showdown", howto: "Score 100% in a Fast & Victorious game." },
  { id: "showdown_noAddSubtract",  art: "noAddSubtract", name: "Does not add or subtract!",  program: "showdown", howto: "Finish a multiplayer Fast & Victorious game with the round's best score, 95% or more, when at least two players finish." },
  { id: "showdown_haste",          art: "haste", name: "Eats in haste!",             program: "showdown", howto: "Be the fastest finisher in a multiplayer Fast & Victorious game, scoring 90% or more, when at least two players finish." },
  { id: "showdown_tongue",         art: "tongue", name: "Tongue of fire!",            program: "showdown", howto: "Recite words in a row without a mistake in a Fast & Victorious game: 25 in the NIV, 15 in Korean." },
  { id: "showdown_star",           art: "star", name: "Shining like a star!",       program: "showdown", howto: "Be leading the session board after a multiplayer Fast & Victorious game that at least two players finish." },
  { id: "showdown_growing",        art: "growing", name: "Growing in the Word!",       program: "showdown", howto: "Make the biggest score jump from your previous game in a multiplayer Fast & Victorious session." },
  { id: "showdown_fruit",          art: "fruit", name: "Bearing fruit!",             program: "showdown", howto: "Score 80% or more in two games in one multiplayer Fast & Victorious session." },
  { id: "showdown_race",           art: "race", name: "Finished the race!",         program: "showdown", howto: "Score 70% or more in a Fast & Victorious game on a passage of 100 words or more." },
  { id: "showdown_diligent",       art: "diligent", name: "Diligent as the ant!",       program: "showdown", howto: "Finish three games in one multiplayer Fast & Victorious session." },
  { id: "showdown_rooted",         art: "rooted", name: "Rooted and built up!",       program: "showdown", howto: "Stay for three rounds in one multiplayer Fast & Victorious session." },
  { id: "showdown_sowed",          art: "sowed", name: "Sowed in tears!",            program: "showdown", howto: "Finish a Fast & Victorious game under 70% — every attempt counts." },
  { id: "showdown_seed",           art: "seed", name: "Planted a seed!",            program: "showdown", howto: "Finish your first game of a multiplayer Fast & Victorious session." },
  { id: "showdown_pressed",        art: "pressed", name: "Pressed on!",                program: "showdown", howto: "Finish any Fast & Victorious game." },
  // v2.377.0 (the owner, 26 Dec 2026): the seven race tracks, one after another, alone or in a room.
  { id: "showdown_tracks",         art: "tracks", name: "On sea and on land!",        program: "showdown", howto: "Finish a Fast & Victorious race on all seven tracks." },   // Revelation 10:2
  // 📮 Stamp the Word (v2.145.0, the owner, 25 Dec 2026: "let's do
  // achievements as well for stamp the word"). Judged in stamp.html
  // (stRoundEarns, stMatchEarns) and stamp-words.js (swEarns). None is for
  // coming first, and the two for playing together go to everyone who played.
  { id: "st_first", art: "st_first", name: "Take the scroll!", program: "stamp", howto: "Finish your first round of Stamp the Word." },   // Revelation 10:8
  { id: "st_match", art: "st_match", name: "Let us rejoice!", program: "stamp", howto: "Finish a match with at least one other person." },   // Revelation 19:7
  { id: "st_clean", art: "st_clean", name: "Bright and clean!", program: "stamp", howto: "Finish a round of 3 verses or more with no miss or skip, at least half the words hidden." },   // Revelation 19:8
  { id: "st_run", art: "st_run", name: "Hold on!", program: "stamp", howto: "Stamp 60 words in a row in one round without a miss, or 35 in the Korean Bible." },   // Revelation 3:11
  { id: "st_back", art: "st_back", name: "More than at first!", program: "stamp", howto: "Win back 25 words you once missed." },   // Revelation 2:19
  { id: "st_many", art: "st_many", name: "Like rushing waters!", program: "stamp", howto: "Stamp 300 words together in one round, with 3 or more people. In the Korean Bible, 180." },   // Revelation 19:6
  { id: "st_whole", art: "st_whole", name: "Never grew weary!", program: "stamp", howto: "Finish a Whole passage match of 10 verses or more without skipping a verse." },   // Revelation 2:3
  { id: "st_heart", art: "st_heart", name: "Sweet as honey!", program: "stamp", howto: "Stamp 3 whole verses in one round with every word hidden and no wrong tap in them." },   // Revelation 10:9
  { id: "st_days", art: "st_days", name: "Day and night!", program: "stamp", howto: "Stamp a whole verse on 7 different days." },   // Revelation 4:8
  { id: "st_book", art: "st_book", name: "Trustworthy and true!", program: "stamp", howto: "Stamp a whole verse in each of the 22 chapters." },   // Revelation 22:6
  // v2.356.0: three of the badges after a round (stamp-titles.js), kept here the first time a round fits them
  { id: "st_sealed", art: "str_sealed", name: "Sealed to the end!", program: "stamp", howto: "Finish every verse of a round of 3 verses or more without skipping one." },   // after Ephesians 4:30
  { id: "st_strong", art: "str_strong", name: "From strength to strength!", program: "stamp", howto: "Stamp at least 5 more words than in the round before. In the Korean Bible, 3." },   // Psalm 84:7
  { id: "st_stones", art: "str_stones", name: "Living stones!", program: "stamp", howto: "Stamp 100 words together in one round of a team match. In the Korean Bible, 60." },   // 1 Peter 2:5
  // 🎭 Impostor (v2.132.0, the owner, 25 Dec 2026: "let's make impostor
  // achievements and show them as well"). Judged in impostor.html
  // (impRoundEarns, impStoreEarns), once the results have been shown. None
  // can be had only by spoiling a round: being caught counts after a clue.
  { id: "imp_first",      art: "imp_first",      name: "Come and see!",           program: "impostor", howto: "Finish your first round of Impostor." },   // John 1:46
  { id: "imp_vote",       art: "imp_vote",       name: "Found them false!",       program: "impostor", howto: "Vote for an impostor." },   // Revelation 2:2
  { id: "imp_catch",      art: "imp_catch",      name: "Hurled down!",            program: "impostor", howto: "Catch the impostor(s) together and keep the word." },   // Revelation 12:10
  { id: "imp_blameless",  art: "imp_blameless",  name: "Blameless!",              program: "impostor", howto: "Vote for an impostor and get no votes yourself." },   // Revelation 14:5
  { id: "imp_escape",     art: "imp_escape",     name: "In sheep's clothing!",    program: "impostor", howto: "Get away as an impostor." },   // Matthew 7:15
  { id: "imp_caught",     art: "imp_caught",     name: "Out in the open!",        program: "impostor", howto: "Get caught as an impostor after giving your clue." },   // Mark 4:22
  { id: "imp_steal",      art: "imp_steal",      name: "Searched it out!",        program: "impostor", howto: "Get caught as an impostor, then name the secret word." },   // Proverbs 25:2
  { id: "imp_both",       art: "imp_both",       name: "Shrewd and innocent!",    program: "impostor", howto: "Win one round as an impostor and one against the impostor(s)." },   // Matthew 10:16
  { id: "imp_days",       art: "imp_days",       name: "Met together again!",     program: "impostor", howto: "Finish a round with other people on three different days." },   // Hebrews 10:25
  { id: "imp_rounds",     art: "imp_rounds",     name: "Endured patiently!",      program: "impostor", howto: "Finish 20 rounds of Impostor." },   // Revelation 3:10
  { id: "imp_topics",     art: "imp_topics",     name: "Caught every kind!",      program: "impostor", howto: "Finish a round in every single topic. “All” doesn't count." },   // Matthew 13:47
  // 📖 Origin — the owner's set (18 Dec 2026, ~2:55–3:03 AM AEDT).
  // Every game (v2.166.0, the owner, 25 Dec 2026): one for all of them, since the
  // group picture that ends a game is the same everywhere. RRG.allTogether below.
  { id: "all_one", art: "all_one", name: "We are one!", program: "together", howto: "Finish any game with ten people or more and no bots. Everyone who is there gets it." },   // John 17:22
  // v2.636.0 (the owner, 28 Dec 2026: "can do badge on beating own ghost?"). Judged in ghost.js (real, win): a run that was worth beating,
  // the same first verse once a day, in either race.
  { id: "best_self", art: "best_self", name: "Put on the new self!", program: "together", howto: "Racing alone, beat your best self 5 times, on 20 words or more. In the Korean Bible, 12. The same verse counts once a day." },   // Ephesians 4:24
  // v2.700.0 (the owner, 28 Dec 2026, to a badge for the first visit: "Sounds good."). Judged in visit-live.js (met): two who stood in one garage
  // at the same time. A group of its own, for what friends do together outside the games.
  { id: "vl_met", art: "vl_met", name: "Two or three gathered!", program: "friends", howto: "Meet a friend in a garage. Knock on their door, or let them into yours." },   // Matthew 18:20
  // v2.708.0 (the owner, 29 Dec 2026, to a badge for a sticker of all ten characters: "All of them."). Judged in stickers.js (noted, earn).
  { id: "stk_all", art: "stk_all", name: "Every good gift!", program: "friends", howto: "Get a sticker of all ten characters from your friends." },   // James 1:17
  // 29 Dec 2026: the world's own first one. Judged in fishing.js (netted), from what the account has counted (house/fish/n): fish whose verse was right, over all days.
  { id: "fi_net", art: "fi_net", name: "The net held!", program: "world", howto: "Catch 153 fish in 13 Universe, over as many days as you like." },   // John 21:11
  // The race day circuit (the owner, 30 Dec 2026, a thumbs-up to it). Judged in circuit-race.js (ran): come home in a race with others in it, friends or bots, and its verse then sealed.
  { id: "rc_race", art: "rc_race", name: "Finish the race!", program: "world", howto: "Finish a race with others at the race day circuit, then say its verse and seal it." },   // 2 Timothy 4:7
  { id: "origin_first_light",         art: "first_light", name: "First light!",        program: "origin", howto: "Reveal your first word in Origin." },
  { id: "origin_words_100",           art: "words_100", name: "Every word counts!",  program: "origin", detail: "100 words revealed",   milestone: 100,   howto: "Reveal 100 words in Origin." },
  { id: "origin_words_500",           art: "words_500", name: "Every word counts!",  program: "origin", detail: "500 words revealed",   milestone: 500,   howto: "Reveal 500 words in Origin." },
  { id: "origin_words_1000",          art: "words_1000", name: "Every word counts!",  program: "origin", detail: "1,000 words revealed", milestone: 1000,  howto: "Reveal 1,000 words in Origin." },
  { id: "origin_words_5000",          art: "words_5000", name: "Every word counts!",  program: "origin", detail: "5,000 words revealed", milestone: 5000,  howto: "Reveal 5,000 words in Origin." },
  { id: "origin_first_chapter",       art: "first_chapter", name: "Firstfruits!",        program: "origin", howto: "Finish a whole chapter in Origin — reveal every hidden word in it." },
  { id: "origin_letters",             art: "letters", name: "12 blessings!",       program: "origin", howto: "Finish chapters 2 and 3 in one translation in Origin — the seven letters." },
  { id: "origin_blackout",            art: "blackout", name: "Hidden in my heart!", program: "origin", howto: "Finish a chapter in Origin with every word hidden, and recite a verse of it in Fast & Victorious with every word right." },
  { id: "origin_all_chapters",        art: "all_chapters", name: "Rv 22:18-19!",        program: "origin", howto: "Finish all 22 chapters in one translation in Origin, each with at least half its words hidden." },
  { id: "origin_second_translation",  art: "second_translation", name: "Another tongue!",        program: "origin", howto: "Finish a chapter in a second translation in Origin." },
  // 🗝️ Study goals (v2.70.0, the owner, 23 Dec 2026: "a full-passage test
  // near the date, with an achievement when they pass"). Earned in
  // review-page.js when a goal's mock test passes every verse and the plan
  // holds at least one whole chapter. The
  // name is Revelation 3:8, "yet you have kept my word".
  // 📖 What's that verse again? (28 Dec 2026). Judged in where-places.js (whEarns), alone and in a room, from what the account knows.
  { id: "wh_place", art: "wh_place", name: "Found the place!", program: "where", howto: "On Hard, find 10 different verses in a row at the first tap." },   // Luke 4:17
  { id: "wh_land", art: "wh_land", name: "Through all the land!", program: "where", howto: "Find a verse in each of the 22 chapters at the first tap, each one on 2 different days." },   // Joshua 18:9
  { id: "wh_city", art: "wh_city", name: "End of that chapter!", program: "where", howto: "Find every verse of one chapter at the first tap, each one on 2 different days." },   // the owner's name for it, 28 Dec 2026; the id is older
  { id: "wh_all", art: "wh_all", name: "Not one failed!", program: "where", howto: "With points, find every verse of a round of 7 or more. Not on Easy, and not with one chapter only." },   // Joshua 21:45
  { id: "wh_fast", art: "wh_fast", name: "Read on the run!", program: "where", howto: "Find 20 different verses for 90 points or more each. Not on Easy, and not with one chapter only." },   // Habakkuk 2:2
  { id: "wh_up", art: "wh_up", name: "Ever brighter!", program: "where", howto: "Play alone and beat your best self 5 times, each passage once a day." },   // Proverbs 4:18
  { id: "goal_kept",                  art: "goal_kept", name: "Kept my word!",        program: "goal",   howto: "Pass every verse of a study plan's whole passage in one mock test, with at least one whole chapter in it." },
  // 28 Dec 2026, the owner's: three chapters in a row learned by heart. Judged in review.js (rvGrit), from the reviews' own record.
  { id: "rv_grit",                    art: "rv_grit",   name: "True Grit!",           program: "goal",   howto: "From memory, type every verse of three chapters in a row right on 2 different days." }
];
// The groups on a profile, in order (v2.118.0: one list; a new game or study
// page with achievements is added here and nowhere else).
const ACH_PROGRAMS = [
  { id: "showdown", ic: "gamepad", key: "nav.showdown" },
  { id: "stamp",    ic: "stamp",   key: "nav.stamp" },
  { id: "impostor", ic: "mask",    key: "nav.impostor" },
  { id: "together", ic: "users",   key: "ach.groupTogether" },
  { id: "friends",  ic: "hand",    key: "nav.friends" },
  { id: "world",    ic: "village", key: "ach.groupWorld" },
  { id: "origin",   ic: "book",    key: "nav.origin" },
  { id: "where",    ic: "search",  key: "nav.where" },
  { id: "goal",     ic: "key",     key: "ach.groupGoal" }
];
function achProgramLabel(id){
  const p = ACH_PROGRAMS.filter(function(x){ return x.id === id; })[0];
  return p ? rrgT(p.key) : "";
}
const ACHIEVEMENT_BY_ID = {};
ACHIEVEMENT_DEFS.forEach(function(def){ ACHIEVEMENT_BY_ID[def.id] = def; });
function achievementDef(id){ return ACHIEVEMENT_BY_ID[id] || null; }
RRG.achievementDef = achievementDef;
RRG.ACHIEVEMENT_DEFS = ACHIEVEMENT_DEFS;
// Can this profile's achievements be seen by OTHER players?
// The switch lives on the profile (showAchievements, default ON),
// readable by friends exactly like showVerses / showWords.
function achievementsVisibleFor(profileLike){
  if (!profileLike) return true;
  return profileLike.showAchievements !== false;
}
RRG.achievementsVisibleFor = achievementsVisibleFor;
// Can this profile's ONLINE STATUS be seen by OTHER players?
// (v2.21.1 — the owner: the Messages thread subtitle becomes the
// friend's status, "and maybe we allow to hide status as
// well.") The switch lives on the profile (showStatus, default
// ON), readable by friends exactly like showAchievements.
// Hiding is a DISPLAY rule only: presence itself keeps being
// written (rrgSetPresence — rooms and games rely on the
// record); every surface that would SHOW someone's status
// consults this and renders no status at all for them.
function statusVisibleFor(profileLike){
  if (!profileLike) return true;
  return profileLike.showStatus !== false;
}
RRG.statusVisibleFor = statusVisibleFor;
// The achievements section for a profile: the whole registry,
// grouped by program. Earned entries carry the date and the
// program tag; unearned sit greyed with "Not yet" — the quiet
// pull to collect them all. Callers decide visibility (the owner
// always sees their own; friends see it only when the owner
// allows — achievementsVisibleFor).
// v2.12.0 (the owner, reviewing on his phone, 18 Dec 2026): the
// entries are TILES in a responsive grid now (more than one per
// row, uniform height), and each program group collapses to
// exactly TWO rows behind a "Show more" button — the button is
// revealed by RRG.enhanceAchievements only when the group
// actually overflows two rows at the current width.
// v2.18.1 (the owner, 19 Dec 2026): most recent at the top — within
// each program group, EARNED tiles come first, newest unlock
// first; the ones still to earn keep their registry order
// underneath. Ties (and dateless records) fall back to
// registry order, so the layout is stable.
function achievementsHTML(earned){
  // v2.89.0: null or undefined means the record has not arrived yet
  // (the loaded record is always an object, empty when nothing is
  // earned). Say nothing about any badge until then: badges already
  // earned used to show greyed as "Not yet" for the first seconds.
  if (!earned) return achPendingHTML();
  const got = earned;
  let html = '<div class="ach-section"><div class="ach-title">' + rrgLabel("ach.title") + '</div>';
  ACH_PROGRAMS.forEach(function(group){
    const program = group.id;
    const defs = ACHIEVEMENT_DEFS.filter(function(d){ return d.program === program; });
    const ordered = defs.map(function(def, i){ return { def: def, i: i }; }).sort(function(a, b){
      const ra = got[a.def.id], rb = got[b.def.id];
      if (!!ra !== !!rb) return ra ? -1 : 1;
      if (ra && rb){
        const ta = typeof ra.ts === "number" && ra.ts > 0 ? ra.ts : 0;
        const tb = typeof rb.ts === "number" && rb.ts > 0 ? rb.ts : 0;
        if (ta !== tb) return tb - ta;
      }
      return a.i - b.i;
    }).map(function(x){ return x.def; });
    const programLabel = rrgIc(group.ic) + rrgT(group.key);
    const prize = typeof window !== "undefined" && window.TPBackdrop && earned === RRG.achievements && TPBackdrop.GAMES.indexOf(program) >= 0;   // v2.250.0: only on my own list
    html += '<div class="ach-group"' + (prize ? ' id="ach-' + program + '"' : "") + ">" + programLabel + "</div>";
    if (prize) html += achPrizeHTML(program);
    html += '<div class="ach-collapsible"><div class="ach-clip"><div class="ach-grid">';
    ordered.forEach(function(def){
      const rec = got[def.id];
      const label = escapeHTML(achName(def)) + (def.detail ? ' <span class="ach-detail">' + escapeHTML(achDetail(def)) + "</span>" : "");
      if (rec){
        const when = typeof rec.ts === "number" && rec.ts > 0
          ? RRG.fmtDate(rec.ts) : "";
        // v2.17.0: the data-ach* attributes are the detail
        // popover's whole contract (which achievement, earned?,
        // when?) — the popover reads nothing else off the tile.
        html += '<div class="ach-tile" data-ach="' + def.id + '" data-ach-earned="1"' + (when ? ' data-ach-when="' + when + '"' : "") + '><span class="ach-badge">' + rrgBadge(def.art) + '</span><span class="ach-name">' + label + "</span>" +
          '<span class="ach-meta">' + (when ? when + " · " : "") + programLabel + "</span></div>";
      } else {
        html += '<div class="ach-tile locked" data-ach="' + def.id + '"><span class="ach-badge">' + rrgBadge(def.art) + '</span><span class="ach-name">' + label + "</span>" +
          '<span class="ach-meta">' + rrgT("ach.notYet") + '</span></div>';
      }
    });
    html += "</div></div>" +
      '<button type="button" class="ach-more" aria-expanded="false">' + rrgT("ach.showMore") + '</button></div>';
  });
  return html + "</div>";
}
RRG.achievementsHTML = achievementsHTML;
// v2.250.0: what a game's achievements are for: its 3D background (backdrop.js).
function achPrizeHTML(program){
  const n = TPBackdrop.count(program), need = TPBackdrop.NEED;
  return '<a class="ach-prize" href="settings.html?backdrop=' + program + '">' +
    '<span class="tp-ic tp-ic-' + (n < need ? "lock" : "check") + '" aria-hidden="true"></span><span>' +
    escapeHTML(n < need ? rrgT("bd.prize", { n: n, of: need }) : rrgT(TPBackdrop.choice(program) ? "bd.prizeOn" : "bd.prizeOpen")) + "</span></a>";
}
// The same section, headings and tile size, with the tiles left blank.
function achPendingHTML(){
  let html = '<div class="ach-section ach-pending" aria-busy="true"><div class="ach-title">' + rrgLabel("ach.title") + '</div>';
  ACH_PROGRAMS.forEach(function(p){
    const n = Math.min(4, ACHIEVEMENT_DEFS.filter(function(d){ return d.program === p.id; }).length);
    html += '<div class="ach-group">' + rrgIc(p.ic) + rrgT(p.key) + '</div><div class="ach-grid">' + '<div class="ach-tile" aria-hidden="true"></div>'.repeat(n) + "</div>";
  });
  return html + "</div>";
}
// ── Marked words (v2.89.0) ──
// On a result, every marked word answers a tap, a hover or the
// keyboard with what the player put there. It used to be a title
// attribute, which a phone never shows, under a line that said to tap.
// One maker and one bubble for both results that mark words (Fast &
// Victorious and the review sheet).
function markedWordHTML(raw, mk){
  const st = mk && mk.status;
  const cls = st === "missed" ? "w-missed" : st === "misspelt" ? "w-misspelt" : "w-wrong";
  const said = (mk && mk.said) || "";
  const tip = st === "missed" || !said ? rrgT("sd.youMissed") : rrgT(st === "misspelt" ? "sd.youTyped" : "sd.youPut") + said;
  const escapeAttr = escapeHTML;
  return '<span class="' + cls + ' w-mark" role="button" tabindex="0" data-mark-tip="' + escapeAttr(tip) + '" aria-label="' + escapeAttr(String(raw).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "") + ". " + tip) + '">' + escapeHTML(raw) + "</span>";
}
RRG.markedWordHTML = markedWordHTML;
let markTipEl = null, markTipFor = null;
function markTipClose(){
  if (markTipEl) markTipEl.classList.remove("show");
  markTipFor = null;
}
function markTipOpen(word){
  if (!markTipEl){
    markTipEl = document.createElement("div");
    markTipEl.className = "mark-tip";
    markTipEl.setAttribute("role", "status");
    document.body.appendChild(markTipEl);
  }
  markTipFor = word;
  markTipEl.textContent = word.getAttribute("data-mark-tip") || "";
  const r = (word.getClientRects && word.getClientRects()[0]) || word.getBoundingClientRect();
  const w = markTipEl.offsetWidth, h = markTipEl.offsetHeight, vw = document.documentElement.clientWidth;
  const left = Math.max(8, Math.min(vw - w - 8, r.left + r.width / 2 - w / 2));
  const above = r.top - h - 8;
  markTipEl.style.left = Math.round(left) + "px";
  markTipEl.style.top = Math.round(above >= 8 ? above : r.bottom + 8) + "px";
  markTipEl.classList.add("show");
}
(function(){
  if (typeof document === "undefined" || !document.addEventListener) return;
  const wordOf = function(ev){ return ev.target && ev.target.closest ? ev.target.closest("[data-mark-tip]") : null; };
  document.addEventListener("click", function(ev){
    const word = wordOf(ev);
    if (!word){ markTipClose(); return; }
    // A second tap closes it; a mouse keeps it, since hovering opened it.
    if (markTipFor === word && ev.detail && markTipFor._markTap) { markTipFor._markTap = false; markTipClose(); }
    else { word._markTap = true; markTipOpen(word); }
  });
  document.addEventListener("pointerover", function(ev){
    if (ev.pointerType !== "mouse") return;
    const word = wordOf(ev);
    if (word) { word._markTap = false; markTipOpen(word); } else if (markTipFor) markTipClose();
  });
  document.addEventListener("keydown", function(ev){
    if (ev.key === "Escape"){ markTipClose(); return; }
    if (ev.key !== "Enter" && ev.key !== " ") return;
    const word = wordOf(ev);
    if (word){ ev.preventDefault(); markTipOpen(word); }
  });
  window.addEventListener("scroll", markTipClose, { capture: true, passive: true });
  window.addEventListener("resize", markTipClose);
})();
// v2.12.0: measure each rendered achievements group once it is
// on screen. A group whose grid fits inside two rows loses the
// cap and never shows its button (the .ach-fits / .ach-ready
// classes in app.css carry the visuals); a taller group keeps
// the cap and gains the button. Measurement waits a frame so a
// section rendered during boot is measured once revealed, and a
// group that cannot be measured yet (still hidden) is simply
// left for the next pass — resize re-runs the whole document.
// A group the player has already expanded is left alone.
RRG.enhanceAchievements = function(scope){
  const root = scope || document;
  const run = function(){
    if (!root.querySelectorAll) return;
    root.querySelectorAll(".ach-collapsible").forEach(function(col){
      if (col.classList.contains("ach-open")) return;
      const grid = col.querySelector(".ach-grid");
      const tile = grid ? grid.querySelector(".ach-tile") : null;
      if (!grid || !tile || !grid.offsetHeight || !tile.offsetHeight) return;
      const gap = parseFloat(window.getComputedStyle(grid).rowGap) || 8;
      const twoRows = tile.offsetHeight * 2 + gap;
      const fits = grid.offsetHeight <= twoRows + 1;
      col.classList.toggle("ach-fits", fits);
      col.classList.toggle("ach-ready", !fits);
    });
  };
  if (window.requestAnimationFrame) window.requestAnimationFrame(run);
  else run();
};
// Once web fonts land the tiles are measured again: a name may need its second line
if (document.fonts && document.fonts.ready && document.fonts.ready.then){
  document.fonts.ready.then(function(){ RRG.enhanceAchievements(document); });
}
// The Show more / Show less toggle + a resize re-measure, wired
// once however often sections re-render (delegated, like the
// game-card wiring below).
let rrgAchWired = false;
function rrgWireAchievements(){
  if (rrgAchWired) return;
  rrgAchWired = true;
  document.addEventListener("click", function(ev){
    const t = ev.target;
    const btn = t && t.closest ? t.closest(".ach-more") : null;
    if (!btn) return;
    const col = btn.closest(".ach-collapsible");
    if (!col) return;
    const open = col.classList.toggle("ach-open");
    btn.textContent = open ? rrgT("ach.showLess") : rrgT("ach.showMore");
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  let achResizeTimer = null;
  window.addEventListener("resize", function(){
    if (achResizeTimer) clearTimeout(achResizeTimer);
    achResizeTimer = setTimeout(function(){ achResizeTimer = null; RRG.enhanceAchievements(document); }, 150);
  });
}
rrgWireAchievements();
// ── Achievement detail popover (v2.17.0) ──
// The owner (19 Dec 2026): the grid "would be good to hover over and
// see how to achieve it. And for mobile if I click and hold.
// Then for the modal to go away using the best UX for both."
// So: ONE shared popover element, reused for every tile. Hover
// opens it on a fine pointer (leaving the tile closes it after a
// short grace, so moving tile → popover doesn't flicker it); a
// ~450 ms press-and-hold opens it PINNED on touch — a finger
// that moves is scrolling and cancels, a finger lifted early is
// a tap and cancels. Dismissal is the standard set on both
// platforms: the ✕, a press anywhere outside it, or Esc. It is
// fixed-positioned and measured BEFORE it fades in, so it can
// never shift the page (no snapping), and its placement clamps
// and flips to stay inside the viewport at phone widths.
// Locked tiles open it too — reading how to earn a greyed tile
// is the whole point. Visibility follows the tiles exactly:
// this only ever decorates tiles achievementsHTML rendered.
const ACH_POP_HOLD_MS = 450, ACH_POP_GRACE_MS = 250;
let achPopEl = null, achPopTile = null, achPopPinned = false;
let achPopCloseTimer = null, achPopPress = null, achPopHoldAt = 0;
// The popover's words for one achievement, as data (stub-tested).
function achPopContent(def, earned, when){
  return {
    art: def.art,
    name: achName(def) + (def.detail ? " (" + achDetail(def) + ")" : ""),
    how: achHowto(def),
    meta: earned ? rrgT("ach.earned") + (when ? " " + when : "") + " · " + achProgramLabel(def.program) : rrgT("ach.notYetEarned")
  };
}
// Where the popover goes for a tile rect, as data (stub-tested):
// centred on the tile, above it when there is room, below when
// there isn't, clamped inside the viewport with an 8px margin.
function achPopCoords(r, w, h, vw, vh){
  let left = r.left + r.width / 2 - w / 2;
  left = Math.max(8, Math.min(left, vw - w - 8));
  let top = r.top - h - 8;
  if (top < 8) top = r.bottom + 8;
  if (top + h > vh - 8) top = Math.max(8, vh - h - 8);
  return { left: Math.round(left), top: Math.round(top) };
}
function achPopEnsure(){
  if (achPopEl) return achPopEl;
  const el = document.createElement("div");
  el.className = "ach-pop";
  el.id = "achPop";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", rrgT("ach.details"));
  el.innerHTML =
    '<button type="button" class="ach-pop-x" aria-label="' + rrgT("common.close") + '"><span class="tp-ic tp-ic-x" aria-hidden="true"></span></button>' +
    '<div class="ach-pop-head"><span class="ach-pop-badge"></span><span class="ach-pop-name"></span></div>' +
    '<div class="ach-pop-how"></div>' +
    '<div class="ach-pop-meta"></div>';
  document.body.appendChild(el);
  el.querySelector(".ach-pop-x").addEventListener("click", function(){ achPopClose(); });
  el.addEventListener("mouseenter", achPopCancelClose);
  el.addEventListener("mouseleave", function(){ if (!achPopPinned) achPopScheduleClose(); });
  achPopEl = el;
  return el;
}
function achPopCancelClose(){ if (achPopCloseTimer){ clearTimeout(achPopCloseTimer); achPopCloseTimer = null; } }
function achPopScheduleClose(){
  achPopCancelClose();
  achPopCloseTimer = setTimeout(achPopClose, ACH_POP_GRACE_MS);
}
function achPopOpen(tile, pinned){
  const def = tile ? ACHIEVEMENT_BY_ID[tile.getAttribute("data-ach")] : null;
  if (!def) return;
  const el = achPopEnsure();
  const c = achPopContent(def, tile.hasAttribute("data-ach-earned"), tile.getAttribute("data-ach-when") || "");
  el.querySelector(".ach-pop-badge").innerHTML = rrgBadge(c.art);
  el.querySelector(".ach-pop-name").textContent = c.name;
  el.querySelector(".ach-pop-how").textContent = c.how;
  el.querySelector(".ach-pop-meta").textContent = c.meta;
  achPopTile = tile;
  achPopPinned = !!pinned;
  achPopCancelClose();
  achPopPlace();
  el.classList.add("show");
}
function achPopPlace(){
  if (!achPopEl || !achPopTile) return;
  if (!document.contains(achPopTile)){ achPopClose(); return; }
  const r = achPopTile.getBoundingClientRect();
  const pos = achPopCoords(r, achPopEl.offsetWidth, achPopEl.offsetHeight, window.innerWidth, window.innerHeight);
  achPopEl.style.left = pos.left + "px";
  achPopEl.style.top = pos.top + "px";
}
function achPopClose(){
  achPopCancelClose();
  achPopTile = null;
  achPopPinned = false;
  if (achPopEl) achPopEl.classList.remove("show");
}
function achPopPressCancel(){
  if (achPopPress){ clearTimeout(achPopPress.timer); achPopPress = null; }
}
let rrgAchPopWired = false;
function rrgWireAchPop(){
  if (rrgAchPopWired) return;
  rrgAchPopWired = true;
  const fineHover = function(){
    return !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  };
  // Desktop: hovering a tile opens its popover; leaving the
  // tile starts the grace timer (entering the popover, or
  // another tile, cancels it — the new open replaces the old).
  // v2.56.4: open only on a hover the player actually made.
  // Browsers also fire mouseover when the page moves under a
  // STILL pointer (Profile's Cancel shortens the card, and the
  // tile that slid under the cursor popped open; v2.56.3's
  // 250ms time window was not enough, because the click that
  // shifts the page comes right after the pointer arrives).
  // So the pop-up now opens on pointer MOVEMENT over a tile:
  // a mousemove whose position differs from the last one.
  // A page shift moves the tile, not the pointer, so it never
  // opens anything.
  // Like mouseover, it opens once per entry: moving about inside
  // the same tile (or after closing its pop-up with ✕) does not
  // reopen it until the pointer leaves and comes back.
  let lastX = -1, lastY = -1, moveTile = null;
  document.addEventListener("mousemove", function(ev){
    const moved = ev.clientX !== lastX || ev.clientY !== lastY;
    lastX = ev.clientX; lastY = ev.clientY;
    if (!moved || !fineHover()) return;
    const tile = ev.target && ev.target.closest ? ev.target.closest(".ach-tile") : null;
    const entered = tile !== moveTile;
    moveTile = tile;
    if (!tile) return;
    if (tile === achPopTile && achPopEl && achPopEl.classList.contains("show")){ achPopCancelClose(); return; }
    if (entered) achPopOpen(tile, false);
  }, { passive: true });
  document.addEventListener("mouseout", function(ev){
    if (!achPopTile || achPopPinned) return;
    const from = ev.target && ev.target.closest ? ev.target.closest(".ach-tile") : null;
    if (!from || from !== achPopTile) return;
    const to = ev.relatedTarget;
    if (to && to.closest && (to.closest(".ach-tile") === achPopTile || to.closest(".ach-pop") === achPopEl)) return;
    achPopScheduleClose();
  });
  // Touch: press-and-hold. The press that opens a pinned
  // popover starts ON the tile, so the outside-press dismissal
  // below can never kill the popover it just opened; the click
  // that follows a hold is swallowed once instead of acting.
  document.addEventListener("pointerdown", function(ev){
    if (ev.pointerType !== "touch" && ev.pointerType !== "pen") return;
    const tile = ev.target && ev.target.closest ? ev.target.closest(".ach-tile") : null;
    achPopPressCancel();
    if (!tile) return;
    const press = { tile: tile, x: ev.clientX, y: ev.clientY, timer: null };
    press.timer = setTimeout(function(){
      if (achPopPress !== press) return;
      achPopPress = null;
      achPopHoldAt = Date.now();
      achPopOpen(press.tile, true);
    }, ACH_POP_HOLD_MS);
    achPopPress = press;
  });
  document.addEventListener("pointermove", function(ev){
    if (!achPopPress) return;
    if (Math.abs(ev.clientX - achPopPress.x) > 10 || Math.abs(ev.clientY - achPopPress.y) > 10) achPopPressCancel();
  });
  document.addEventListener("pointerup", achPopPressCancel);
  document.addEventListener("pointercancel", achPopPressCancel);
  // A hold must not summon the long-press context menu or the
  // iOS callout (the callout is also off in CSS).
  document.addEventListener("contextmenu", function(ev){
    if (ev.target && ev.target.closest && ev.target.closest(".ach-tile")) ev.preventDefault();
  });
  // Dismissal: a press anywhere outside the popover and its own
  // tile closes it (capture, so it lands before page handlers).
  document.addEventListener("pointerdown", function(ev){
    if (!achPopTile) return;
    const t = ev.target;
    if (t && t.closest && (t.closest(".ach-pop") || t.closest(".ach-tile") === achPopTile)) return;
    achPopClose();
  }, true);
  document.addEventListener("click", function(ev){
    if (!achPopHoldAt || Date.now() - achPopHoldAt >= 600) return;
    achPopHoldAt = 0;
    if (ev.target && ev.target.closest && ev.target.closest(".ach-tile")){
      ev.preventDefault();
      ev.stopPropagation();
    }
  }, true);
  document.addEventListener("keydown", function(ev){
    if ((ev.key === "Escape" || ev.key === "Esc") && achPopTile) achPopClose();
  });
  // Scrolling keeps the popover glued to its tile (it also
  // self-closes if a re-render took the tile away); a resize
  // closes it rather than leaving it over a reflowed grid.
  let achPopScrollRaf = 0;
  window.addEventListener("scroll", function(){
    if (!achPopTile || achPopScrollRaf) return;
    achPopScrollRaf = requestAnimationFrame(function(){ achPopScrollRaf = 0; achPopPlace(); });
  }, { capture: true, passive: true });
  window.addEventListener("resize", function(){ if (achPopTile) achPopClose(); });
}
rrgWireAchPop();
// Bank an achievement: the first earning writes
// { ts: server time, program } and shows the unlock toast; a
// repeat earning writes nothing and shows nothing. Signed-in
// players only — guests and bots never bank (their callers check
// too; this is the backstop).
RRG.unlockAchievement = function(id){
  const def = achievementDef(id);
  if (!def || !RRG._db) return false;
  if (!RRG.user){   // v2.118.0: a guest hears, once a visit, that an account keeps them
    const who = RRG.identity();
    if (who && who.guest && window.TPAch) TPAch.guest(achName(def), def.art, rrgT);
    return false;
  }
  // v2.132.0: until my saved ones have arrived, wait: a refresh on a results
  // screen used to earn an old one again, with today's date.
  const uid = RRG.user.uid, kept = "ach|" + id;
  if (!(RRG.achievements || {})[id] && !RRG._achPending[id]) RRG.kept.keep(uid, "ach", kept, { id: id });   // until the account has it
  if (!RRG.achievements){ if (RRG._achWait.indexOf(id) < 0) RRG._achWait.push(id); return false; }
  if (RRG.achievements[id]) return false;
  if (RRG._achPending[id]) return false;
  RRG._achPending[id] = true;
  RRG._achOnWay++;   // saved here already, its message still to come (backdrop.js waits for it)
  try {
    RRG._db.ref("users/" + uid + "/achievements/" + id)
      .set({ ts: firebase.database.ServerValue.TIMESTAMP, program: def.program })
      .then(function(){
        RRG._achOnWay--; RRG.kept.done(uid, kept);
        if (window.TPShells) TPShells.badge(id);
        TPAch.push({ name: achName(def) + (def.detail ? " (" + achDetail(def) + ")" : ""), art: def.art, id: id, first: def.program === "together" });   // v2.118.0: queued (ach-toast.js)
      })
      .catch(function(e){ delete RRG._achPending[id]; RRG._achOnWay--; if (/permission/i.test((e && (e.code || e.message)) || "")) RRG.kept.done(uid, kept); });
  } catch(e){ delete RRG._achPending[id]; RRG._achOnWay--; return false; }
  return true;
};
// The end of a game with a group picture of ten (v2.166.0), or of more (v2.652.0, big-room.js). seats: everybody in
// the picture, as the room has them; me: my own seat; hold: how long the picture
// still needs, so the message comes after it. Judged by who is there, never by
// what this device could draw or whether its player skipped it.
RRG.allTogether = function(seats, me, hold){
  const real = (seats || []).filter(function(p){ return p && !p.isBot; });
  if (real.length < 10 || real.length !== seats.length || !me || seats.indexOf(me) < 0) return false;
  if ((RRG.achievements || {}).all_one) return false;
  if (window.TPAch) TPAch.covered(Math.max(0, hold || 0));
  return RRG.unlockAchievement("all_one");
};
// ── Toast (v2.9.0) ──
// One small shared toast: a Muse-blue pill that fades in at the
// bottom centre of the screen and dismisses itself. Fixed
// position, so it can never move the page (no snapping); a second
// call replaces the message and restarts the timer.
// v2.91.0: a drawn badge (an achievement's art name) can lead the toast;
// the message itself is always set as text.
function rrgBadge(art, cls){ return window.TPIcons && typeof TPIcons.badge === "function" ? TPIcons.badge(art, cls) : ""; }
RRG.badge = rrgBadge;
// v2.118.0: unlocks go through the queue in ach-toast.js, which shows them
// here with their badges; every other message tells the queue it is up.
// inRoom (v2.361.0): the message is about somebody in this room, who may be a bot.
RRG.toast = function(msg, badgeArt, inRoom){
  if (window.TPAch) TPAch.covered(3600);
  rrgToastShow(msg, badgeArt ? [badgeArt] : [], 3600, inRoom);
};
if (window.TPAch) TPAch.setup(function(list, ms){
  if (window.TPSfx) window.TPSfx.play("achievement");   // v2.50.0
  rrgToastShow(list[0].line || TPAch.words(list, rrgT), list.map(function(x){ return x.art; }), ms);
});
// In a lobby the bar with Leave and Start stands at the foot: what floats stands above it, never on its buttons
// (tests/on-top.mjs). It follows the bar, which can come while a message is up: back from a match with an
// achievement in the air, or an invite that arrived on the results.
function rrgAboveBar(el){
  const foot = document.getElementById("pgBar");
  const place = function(){ el.style.bottom = foot && !foot.hidden && foot.offsetHeight ? Math.round(innerHeight - foot.getBoundingClientRect().top + 12) + "px" : ""; };
  place();
  if (!foot || el._foot) return;
  el._foot = new MutationObserver(place); el._foot.observe(foot, { attributes: true, attributeFilter: ["hidden", "class", "style"] });
  if (window.ResizeObserver) new ResizeObserver(place).observe(foot);
}
function rrgToastShow(msg, arts, ms, inRoom){
  try {
    let el = document.getElementById("rrgToast");
    if (!el){
      el = document.createElement("div");
      el.id = "rrgToast";
      el.className = "rrg-toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    if (window.TPAch) TPAch.paint(el, msg, arts, inRoom && botWords(msg)); else if (inRoom) el.innerHTML = botWords(msg); else el.textContent = msg;
    rrgAboveBar(el);
    void el.offsetWidth; // restart the fade if it was mid-dismiss
    el.classList.add("show");
    if (RRG._toastTimer) clearTimeout(RRG._toastTimer);
    RRG._toastTimer = setTimeout(function(){ el.classList.remove("show"); }, ms);
  } catch(e){}
}
// ── Slider fill paint (v2.22.0) ──
// The owned slider (app.css, UI clean-up phase 1) draws its
// filled portion from the --p custom property. This paints --p
// from a range input's own value — it READS the value, never
// writes it, so no pref, handler or downstream behaviour
// changes; it exists only so the hub's two range inputs
// (Settings' volume, Showdown's hide-%) show their fill. Live
// drags are covered by the delegated listeners below; a page
// that sets a value in code calls RRG.paintRange afterwards.
RRG.paintRange = function(el){
  if (!el || !el.style) return;
  const min = parseFloat(el.min) || 0, max = parseFloat(el.max) || 100, v = parseFloat(el.value);
  const p = (isNaN(v) || max <= min) ? 0 : Math.min(100, Math.max(0, (v - min) / (max - min) * 100));
  el.style.setProperty("--p", p + "%");
};
document.addEventListener("input", function(e){
  if (e.target && e.target.matches && e.target.matches('input[type="range"]')) RRG.paintRange(e.target);
});
document.addEventListener("change", function(e){
  if (e.target && e.target.matches && e.target.matches('input[type="range"]')) RRG.paintRange(e.target);
});
window.addEventListener("load", function(){
  document.querySelectorAll('input[type="range"]').forEach(function(el){ RRG.paintRange(el); });
});
// ── Achievements visibility preference (v2.9.0) ──
// showAchievements, default ON — one preference, two stores (device
// mirror in localStorage tp_show_achievements; the account value
// at users/<uid>/prefs/showAchievements wins on sign-in), PLUS
// the public mirror on the profile (showAchievements, like
// showVerses/showWords) so friends' clients can honour it: prefs
// are owner-only reading, a profile field is not. The toggle
// lives in the big Settings page, beside the tracker switches.
const ACH_VIS_KEY = "tp_show_achievements";
function achievementsPref(){ return lsGet(ACH_VIS_KEY) !== "off"; }
RRG.achievementsPref = achievementsPref;
RRG.setAchievementsVisible = function(on){
  lsSet(ACH_VIS_KEY, on ? "on" : "off");
  rrgSavePref("showAchievements", !!on);
  if (RRG.user && RRG._db){
    try { RRG._db.ref("users/" + RRG.user.uid + "/profile/showAchievements").set(!!on); } catch(e){}
  }
  rrgEmit();
  return true;
};
function rrgAchievementsAdoptAccount(value){
  if (typeof value !== "boolean") return;
  lsSet(ACH_VIS_KEY, value ? "on" : "off");
  // Keep the public mirror in step with the account value.
  if (RRG.user && RRG._db && (!RRG.profile || RRG.profile.showAchievements !== value)){
    try { RRG._db.ref("users/" + RRG.user.uid + "/profile/showAchievements").set(value); } catch(e){}
  }
  rrgEmit();
}
// ── Online-status visibility preference (v2.21.1) ──
// showStatus, default ON — the showAchievements pattern exactly:
// device mirror in localStorage tp_show_status; the account
// value at users/<uid>/prefs/showStatus wins on sign-in; PLUS
// the public mirror on the profile (profile/showStatus — the
// rules already allow it: profile is public-read and owner-write
// with no field validation, the same door showAchievements
// walks through, so NO rules change) so friends' clients can
// honour it through statusVisibleFor. The toggle lives in the
// big Settings page, in the privacy panel beside the
// achievements switch. Presence WRITES never change (see
// statusVisibleFor) — hiding suppresses display only.
const STATUS_VIS_KEY = "tp_show_status";
function statusPref(){ return lsGet(STATUS_VIS_KEY) !== "off"; }
RRG.statusPref = statusPref;
RRG.setStatusVisible = function(on){
  lsSet(STATUS_VIS_KEY, on ? "on" : "off");
  if (RRG.user && RRG._db){
    try { RRG._db.ref("users/" + RRG.user.uid + "/prefs/showStatus").set(!!on); } catch(e){}
    try { RRG._db.ref("users/" + RRG.user.uid + "/profile/showStatus").set(!!on); } catch(e){}
  }
  rrgEmit();
  return true;
};
function rrgStatusAdoptAccount(value){
  if (typeof value !== "boolean") return;
  lsSet(STATUS_VIS_KEY, value ? "on" : "off");
  // Keep the public mirror in step with the account value.
  if (RRG.user && RRG._db && (!RRG.profile || RRG.profile.showStatus !== value)){
    try { RRG._db.ref("users/" + RRG.user.uid + "/profile/showStatus").set(value); } catch(e){}
  }
  rrgEmit();
}
// v2.14.0: the Friends item's incoming-request badge — a small
// pill updated in place, driven by the friendRequests listener. Incoming count
// only (outgoing requests are not actionable, so they never
// badge); no visibility setting in v1.
function rrgFriendRequestCount(){
  return Object.keys((RRG.friendRequests && RRG.friendRequests.in) || {}).length;
}
function rrgRenderFriendBadge(){
  const badge = $("sbFriendBadge");
  if (!badge) return;
  const total = rrgFriendRequestCount();
  badge.textContent = total > 99 ? "99+" : String(total);
  badge.hidden = total <= 0;
}
RRG.friendRequestCount = rrgFriendRequestCount;
// v2.22.1: the Home item's invite badge — the owner (19 Dec 2026),
// invited to a game, saw the door badge's "1" with "no where to
// trace it to": game invites had NO badged menu item. The Home
// item now carries span.sb-badge#sbHomeBadge with the pending
// invite count — the same RRG.invites state behind the door
// badge's third component and the homepage cards — rendered in
// place from inside the invites listener, exactly like the two
// badges above (SHELL-SPEC's traceability rule: every door
// component maps to exactly one badged menu item). The count is
// live invites only in effect: the v2.22.1 liveness sweep
// removes dead records from the node, so they leave this count
// with everything else. Guests have no invites node: always 0.
function rrgRenderHomeBadge(){
  const badge = $("sbHomeBadge");
  if (!badge) return;
  const total = RRG.user ? Object.keys(RRG.invites || {}).length : 0;
  badge.textContent = total > 99 ? "99+" : String(total);
  badge.hidden = total <= 0;
}
RRG.renderHomeBadge = rrgRenderHomeBadge;
// v2.318.0: the red count that stood on the menu button (v2.18.3) is the bell's
// now (bell.js): one place on every page says what waits, and answers it. The
// counts beside Home and Friends in the menu stay.
function rrgBell(){ if (window.TPBell) TPBell.sync(); }
// ── Device notifications (v2.20.0 — the owner, 19 Dec 2026: "allow
// users to receive notifications on their desktop / phone device
// when receiving message or friend request?"; Muse laid out
// two tiers and the owner chose: "free is best") ──
// The FREE tier only: the standard Notification API, fired from
// this open page. No service worker, no web push, no backend —
// so a pop-up can only appear while the site is open in a tab
// on the device (a background tab counts; a fully closed
// browser hears nothing until the site is next opened). The
// Blaze / true-push tier stays parked by the owner's decision.
// Notifications are opt-in, default OFF: the device
// mirror is localStorage tp_device_notifications ("on" | "off";
// unset = off) and signed-in players sync through Firebase
// users/<uid>/prefs/deviceNotifications (the account value wins
// on sign-in; changing the setting writes both). The toggle
// lives in the big Settings page; turning it on asks the
// browser for permission inside that same tap
// (RRG.enableDeviceNotifications), and a refusal turns the
// pref back off with the switch, plus a note under it.
// The engine is fed by the SAME listeners that feed the badges
// — the friendRequests listener, the invites listener — and keeps a per-session
// "seen" ledger per kind, baselined on each listener's first
// sync after sign-in: pre-existing items NEVER pop, a reconnect
// re-sync cannot re-pop (the ledger only ever advances), and
// the ledger advances whether or not a pop-up fires, so turning
// the pref on mid-session never replays the backlog. One
// pop-up per arrival; repeats from the same conversation /
// person / room share a Notification tag, so the system
// replaces rather than stacks them.
const NOTIFY_KEY = "tp_device_notifications";
const NOTIFY_LEASE_KEY = "tp_notify_lease";
function notifyPref(){ return lsGet(NOTIFY_KEY) === "on"; }
RRG.notifyPref = notifyPref;
RRG.setDeviceNotifications = function(on){
  lsSet(NOTIFY_KEY, on ? "on" : "off");
  rrgSavePref("deviceNotifications", !!on);
  return true;
};
// The account's stored value wins on sign-in (the prefs listener
// in rrgAttachUserListeners feeds values through here). A
// non-boolean (nothing stored yet) leaves the device preference
// untouched — unlike the badges, unset means OFF here.
function rrgNotifyAdoptAccount(value){
  if (typeof value !== "boolean") return;
  lsSet(NOTIFY_KEY, value ? "on" : "off");
}
function notifySupported(){
  try { return typeof window !== "undefined" && "Notification" in window; } catch(e){ return false; }
}
function notifyPermission(){
  if (!notifySupported()) return "unsupported";
  try { return window.Notification.permission || "default"; } catch(e){ return "unsupported"; }
}
RRG.notifyPermission = notifyPermission;
// Turn the preference on, asking the browser first — call this
// from the Settings toggle's change handler, so the permission
// ask rides the player's own tap. Resolves "on" | "denied" |
// "unsupported" | "default" (the browser gave no answer). Any
// outcome other than granted leaves the preference OFF.
RRG.enableDeviceNotifications = function(){
  if (!notifySupported()){ RRG.setDeviceNotifications(false); return Promise.resolve("unsupported"); }
  const ask = function(){
    return new Promise(function(resolve){
      let settled = false;
      const done = function(p){ if (!settled){ settled = true; resolve(p); } };
      try {
        const r = window.Notification.requestPermission(function(p){ done(p); });
        if (r && typeof r.then === "function") r.then(function(p){ done(p); }, function(){ done("default"); });
      } catch(e){ done("default"); }
    });
  };
  const current = notifyPermission();
  const asked = current === "default" ? ask() : Promise.resolve(current);
  return asked.then(function(perm){
    if (perm === "granted"){ RRG.setDeviceNotifications(true); return "on"; }
    RRG.setDeviceNotifications(false);
    return perm === "denied" ? "denied" : "default";
  });
};
// ── The arrival ledger + the one-tab lease ──
// notifySeen is rebuilt on every sign-in (rrgNotifyReset, from
// rrgAttachUserListeners) and dropped on sign-out (from
// rrgDetachUserListeners); an account switch mid-session is
// caught by the uid check in every observe function.
const notifyTabId = "tab-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const notifySeen = {
  uid: null,
  frBase: false, frTs: {},
  invBase: false, invTs: {}
};
let notifyLeaseTimer = null, notifyLeaseHeld = false, notifyInitDone = false;
function rrgNotifyReset(){
  notifySeen.uid = RRG.user ? RRG.user.uid : null;
  notifySeen.frBase = false; notifySeen.frTs = {};
  notifySeen.invBase = false; notifySeen.invTs = {};
}
RRG.notifyReset = rrgNotifyReset;
function rrgNotifyInit(){
  if (notifyInitDone) return;
  notifyInitDone = true;
  try {
    window.addEventListener("beforeunload", function(){
      // A closing leader hands the lease over at once, instead
      // of leaving the other tabs mute until it goes stale.
      try {
        const lease = JSON.parse(lsGet(NOTIFY_LEASE_KEY) || "null");
        if (lease && lease.tab === notifyTabId) lsSet(NOTIFY_LEASE_KEY, "");
      } catch(e){}
    });
  } catch(e){}
}
// The lease: localStorage tp_notify_lease = { tab, ts }, beaten
// every 5 s by its holder. A tab may pop only while it holds
// the lease, so two open tabs never double-pop for one arrival;
// a lease untouched for 12 s is stale and the next tab to look
// takes it over. (If localStorage itself is unavailable the
// lease cannot be shared and every tab believes it leads —
// the one residual double-pop case, accepted and recorded in
// the changelog.)
function rrgNotifyBeat(){
  rrgNotifyInit();
  let held = false;
  try {
    const raw = lsGet(NOTIFY_LEASE_KEY);
    const lease = raw ? JSON.parse(raw) : null;
    if (!lease || lease.tab === notifyTabId || (Date.now() - (lease.ts || 0)) > 12000){
      lsSet(NOTIFY_LEASE_KEY, JSON.stringify({ tab: notifyTabId, ts: Date.now() }));
      held = true;
    } else held = lease.tab === notifyTabId;
  } catch(e){ held = true; }
  notifyLeaseHeld = held;
  if (!notifyLeaseTimer){
    try { notifyLeaseTimer = setInterval(rrgNotifyBeat, 5000); } catch(e){}
  }
}
function rrgNotifyIsLeader(){ rrgNotifyBeat(); return notifyLeaseHeld; }
// ── Already-looking-at-it checks ──
// A pop-up is for what the player is NOT already seeing:
//   Friend request — suppressed when this tab is visible AND
//     the Friends page is the one addressed (friends.html;
//     home.html#friends until v2.32.0, when Friends became a
//     page of its own).
//   Game invite — suppressed when this tab is visible AND the
//     homepage's invites panel is actually in the viewport
//     (v2.22.1: home.html publishes window.__rrgInvitesVisible
//     from an IntersectionObserver on the panel — before that,
//     ANYWHERE on home.html suppressed the pop, even with the
//     panel far off-screen, which is how an invite could arrive
//     in silence at the top of the page).
function rrgNotifyPageIs(re){
  try { return re.test(window.location.pathname || ""); } catch(e){ return false; }
}
function rrgNotifyViewingRequests(){
  try {
    if (typeof document === "undefined" || document.visibilityState !== "visible") return false;
    // v2.32.0: the requests live on friends.html now — being
    // anywhere on that page is "already looking at it" (the
    // requests section renders at the top of the surface and is
    // never folded; §4 of the declutter research).
    return (!!window.TPBell && TPBell.isOpen()) || rrgNotifyPageIs(/(^|\/)friends\.html$/);
  } catch(e){ return false; }
}
function rrgNotifyViewingInvites(){
  try {
    if (typeof document === "undefined" || document.visibilityState !== "visible") return false;
    if (window.TPBell && TPBell.isOpen()) return true;
    if (!rrgNotifyPageIs(/(^|\/)home\.html$/)) return false;
    // v2.22.1: only the panel itself counts as "already looking
    // at it" — home.html keeps window.__rrgInvitesVisible true
    // exactly while the panel intersects the viewport.
    return window.__rrgInvitesVisible === true;
  } catch(e){ return false; }
}
// The one gate every pop-up passes through, in order: signed
// in (guests never), the opt-in pref on, the browser's
// permission granted, this tab holding the lease, and the
// player not already looking at the very thing that arrived.
function rrgNotifyDecide(evt){
  if (!RRG.user) return false;
  // v2.75.0 (the owner, 23 Dec 2026): Busy keeps device pop-ups quiet.
  // Invites and requests still show on Home, in the badges, in the
  // invite banner and as a toast (rrgNotifyFire's Busy path).
  if (window.TPStatus && (TPStatus.chosen() === "busy" || TPStatus.ghost())) return false;
  if (!notifyPref()) return false;
  if (notifyPermission() !== "granted") return false;
  if (!rrgNotifyIsLeader()) return false;
  if (evt && evt.viewing) return false;
  return true;
}
RRG.notifyDecide = rrgNotifyDecide;
function rrgNotifyFire(evt){
  // v2.75.0: Busy — the pop-up stays quiet; a friend request shows
  // as the usual in-page toast instead (game invites already get
  // the invite banner). No sound either way.
  if (RRG.user && window.TPStatus && TPStatus.chosen() === "busy"){
    if (evt && evt.kind === "fr" && !evt.viewing && !document.hidden) RRG.toast(evt.title + " · " + evt.body);
    return false;
  }
  if (!rrgNotifyDecide(evt)) return false;
  try {
    const n = new window.Notification(evt.title, { body: evt.body, tag: evt.tag, icon: "assets/favicon-192.png?i=6" });
    n.onclick = function(){
      try { window.focus(); } catch(e){}
      rrgGo(evt.url, true);
      try { n.close(); } catch(e){}
    };
    return true;
  } catch(e){ return false; }
}
RRG.notifyFire = rrgNotifyFire;
function rrgNotifyMany(){
  const now = Date.now();
  notifySeen.frAt = (notifySeen.frAt || []).filter(function(at){ return now - at < 600000; }).concat(now);
  return notifySeen.frAt.length > 3;
}
function rrgNotifyObserveFriendRequests(){
  if (!RRG.user) return;
  if (notifySeen.uid !== RRG.user.uid) rrgNotifyReset();
  rrgNotifyBeat();
  const inMap = (RRG.friendRequests && RRG.friendRequests.in) || {};
  if (!notifySeen.frBase){
    notifySeen.frBase = true;
    Object.keys(inMap).forEach(function(uid){ notifySeen.frTs[uid] = (inMap[uid] && inMap[uid].ts) || 0; });
    return;
  }
  Object.keys(inMap).forEach(function(uid){
    if (uid in notifySeen.frTs) return;
    notifySeen.frTs[uid] = (inMap[uid] && inMap[uid].ts) || 0;
    const entry = inMap[uid] || {};
    const info = (RRG.friendReqInfo && RRG.friendReqInfo[uid]) || {};
    const name = info.name || entry.name || rrgT("notify.someone");
    // A link that went round a big group (friend-link.js): after three pop-ups in ten
    // minutes there is one for all of them, which the next request only rewrites.
    const many = rrgNotifyMany();
    rrgNotifyFire({
      kind: "fr", tag: many ? "fr:many" : "fr:" + uid,
      title: many ? "13 Pages" : name,
      body: many ? rrgT("notify.manyRequests", { n: Object.keys(inMap).length }) : rrgT("notify.requestBody"),
      url: "friends.html",
      viewing: rrgNotifyViewingRequests()
    });
  });
  // A request that leaves (accepted, declined, withdrawn) is
  // forgotten, so a later re-send counts as a new arrival.
  Object.keys(notifySeen.frTs).forEach(function(uid){
    if (!(uid in inMap)) delete notifySeen.frTs[uid];
  });
}
function rrgNotifyObserveInvites(){
  if (!RRG.user) return;
  if (notifySeen.uid !== RRG.user.uid) rrgNotifyReset();
  rrgNotifyBeat();
  const map = RRG.invites || {};
  if (!notifySeen.invBase){
    notifySeen.invBase = true;
    Object.keys(map).forEach(function(code){ notifySeen.invTs[code] = (map[code] && map[code].ts) || 0; });
    return;
  }
  Object.keys(map).forEach(function(code){
    if (code in notifySeen.invTs) return;
    notifySeen.invTs[code] = (map[code] && map[code].ts) || 0;
    const entry = map[code] || {};
    const name = entry.from || rrgT("notify.aFriend");
    const game = RRG.gameName(entry.game);
    rrgNotifyFire({
      kind: "inv", tag: "inv:" + code,
      title: name,
      body: rrgStudied(entry.game) ? TPRoomsCore.study("invitedYou", { game: game }) : rrgT("notify.inviteBody", { game: game }),
      url: "home.html#invitesPanel",
      viewing: rrgNotifyViewingInvites()
    });
  });
  // An invite that leaves (joined, room closed) is forgotten,
  // so a fresh invite to a new room always counts as new.
  Object.keys(notifySeen.invTs).forEach(function(code){
    if (!(code in map)) delete notifySeen.invTs[code];
  });
}
// ── Game invites (v2.19.0 — the owner, 19 Dec 2026: "Invite friend
// to a game… a lobby is automatically created with that
// friend") ──
// The invite record keeps the v2.2.0 shape — {from, fromUid,
// code, ts} under users/<friendUid>/invites/<roomCode> — plus
// one field, game ("showdown" | "impostor"; a record without
// it is a Showdown invite, as every pre-v2.19.0 record is).
// The database rules place no field validation on the invites
// node, so the extension needs no rules change. Every invite
// written anywhere (the friends-list flow, Showdown's in-lobby
// panel) goes through RRG.writeGameInvite, which also keeps
// the one-live-invite-per-(friend, game) promise: an inviter
// cannot READ a friend's invites node (owner-read), so the
// inviter's own device keeps a small ledger — localStorage
// rrgSentInvites, "<friendUid>|<game>" → roomCode — of the
// invites it has live. Re-inviting removes the previous
// record for that pair before writing the new one; when a
// room the ledger points at closes, RRG.clearGameInvitesForRoom
// removes its records, so an invite lives and dies with its
// lobby. (A room closed by someone else's client, or after
// the inviter's device is gone, can leave a record behind;
// the receiving side covers that — the homepage card's Join
// removes the record first, and the game page says plainly
// when the room is gone or closed.)
const RRG_SENT_INVITES_KEY = "rrgSentInvites";
function rrgSentInvitesRead(){
  try {
    const v = JSON.parse(window.localStorage.getItem(RRG_SENT_INVITES_KEY) || "{}");
    return (v && typeof v === "object") ? v : {};
  } catch(e){ return {}; }
}
function rrgSentInvitesWrite(map){
  try { window.localStorage.setItem(RRG_SENT_INVITES_KEY, JSON.stringify(map)); } catch(e){}
}
RRG.writeGameInvite = async function(friendUid, game, code){
  if (!RRG.user || !RRG._db || !friendUid || !code) return false;
  const me = RRG.identity();
  const myName = (me && me.name) || rrgT("invite.fromFallback");
  const key = friendUid + "|" + game;
  const prev = rrgSentInvitesRead()[key];
  if (prev && prev !== code){
    try { await RRG._db.ref("users/" + friendUid + "/invites/" + prev).remove(); } catch(e){}
  }
  try {
    await RRG._db.ref("users/" + friendUid + "/invites/" + code).set({
      from: myName, fromUid: RRG.user.uid, game: game, code: code, ts: Date.now()
    });
  } catch(e){ return false; }
  // Read it again here: several friends are invited at once, and each used to write back the list as it
  // stood before the others. Only the last one could be cancelled, and the rest outlived the room.
  const ledger = rrgSentInvitesRead();
  ledger[key] = code;
  rrgSentInvitesWrite(ledger);
  return true;
};
RRG.clearGameInvitesForRoom = function(code){
  if (!RRG.user || !RRG._db || !code) return;
  const ledger = rrgSentInvitesRead();
  let changed = false;
  Object.keys(ledger).forEach(function(key){
    if (ledger[key] !== code) return;
    const friendUid = key.split("|")[0];
    try {
      const p = RRG._db.ref("users/" + friendUid + "/invites/" + code).remove();
      if (p && p.catch) p.catch(function(){});
    } catch(e){}
    delete ledger[key];
    changed = true;
  });
  if (changed) rrgSentInvitesWrite(ledger);
};
// ── Sent-invite visibility + cancel (v2.23.0 — audit finding 3) ──
// Until this release the ledger above was write-only bookkeeping:
// a host who had invited a friend could neither SEE the invite
// still standing nor withdraw it. The lobbies now render one
// "Waiting for {friend} — Cancel invite" line per ledger entry
// for their room (filtered there against the room's seats, so a
// friend who has joined stops being "waited for"), and Cancel
// performs exactly the removal RRG.writeGameInvite performs on
// a re-invite: the record goes from the friend's invites node
// and the ledger entry goes with it. The ledger stays the only
// source — an inviter still cannot read a friend's invites
// node (owner-read), so a friend who DISMISSED an invite leaves
// a line standing until the room closes (clearGameInvitesForRoom
// then sweeps the ledger); the line's Cancel stays harmless
// either way, removing a record that is no longer there.
RRG.sentInvitesForRoom = function(code){
  if (!code) return [];
  const ledger = rrgSentInvitesRead();
  return Object.keys(ledger).filter(function(key){ return ledger[key] === code; }).map(function(key){
    const parts = key.split("|");
    return { friendUid: parts[0], game: parts[1] || "showdown" };
  });
};
RRG.cancelGameInvite = async function(friendUid, game, code){
  if (!RRG.user || !RRG._db || !friendUid || !code) return false;
  try { await RRG._db.ref("users/" + friendUid + "/invites/" + code).remove(); }
  catch(e){ return false; }
  const ledger = rrgSentInvitesRead();
  const key = friendUid + "|" + game;
  if (ledger[key] === code){
    delete ledger[key];
    rrgSentInvitesWrite(ledger);
  }
  return true;
};
// ── Start a game invite from a friends surface (v2.19.0; the
// implementation LIFTED here in v2.22.3 so every menu that
// offers 🎮 Invite to a game — Home's friend ⋯ menu, the
// friend profile modal, and now the Messages conversation
// menu — calls THIS one, never a fork) ──
// The intent route: room creation lives on the game pages,
// not on the surface the player is standing on, so the tap
// plants a one-shot intent in sessionStorage (per-tab, like
// the v2.2.0 join hand-off) and navigates; the game page
// consumes it on arrival, creates the room with this player
// as host, writes the invite through RRG.writeGameInvite and
// lands the host in the lobby. The friend's homepage card
// does the rest.
RRG.startGameInvite = async function(fuid, game){
  if (!RRG.user || !RRG.friends[fuid]) return;
  if (!(await TPRooms.first("", game))) return;   // v2.411.0: still in another lobby? (one-lobby.js)
  try {
    window.sessionStorage.setItem("rrgCreateInvite", JSON.stringify({ game: game, friendUid: fuid, ts: Date.now() }));
  } catch(e){}
  rrgGo(RRG.gameUrl(game));
};
// ── Game display names + routes (v2.28.0) ──
// One mapping for the three lobby games, so every surface
// that names or routes to a game — the notification engine,
// the invite banner, the invites panel, the session pill,
// the choosers — agrees. Stamp the Word (game: "stamp") is
// the third entry; a record without a game field is a
// Fast & Victorious invite, as every pre-v2.19.0 record is.
// v2.31.0 (the owner, 22 Dec 2026): the Fast & Victorious page file
// is fast-victorious.html — renamed before Go Live, with a
// redirect stub left at showdown.html. Only the URL changed:
// the game value stays "showdown" everywhere it is stored.
// v2.58.1: names come from the string table, so Korean shows
// 말씀 도장 / 빠른 승리 (they were fixed English before).
// Friends studying together have a room too (study-room.js): what it is called, its page and its icon
// stand in one-lobby.js, with the words of its invites.
function rrgStudied(game){ return typeof TPRoomsCore !== "undefined" && TPRoomsCore.studied ? TPRoomsCore.studied(game) : null; }
RRG.gameName = function(game){
  const together = typeof TPRoomsCore !== "undefined" && TPRoomsCore.studied(game); if (together) return together.name;
  return rrgT(game === "impostor" ? "nav.impostor" : game === "stamp" ? "nav.stamp" : "nav.showdown");
};
// v2.116.0: what Copy invite puts on the clipboard, the same for every game.
// The link opens the room itself; a new visitor makes a guest profile on the way in.
// v2.154.0 (the owner): emojis, an empty line before "Or open", and no friend code
// ("no need to add the line"). The emojis are for the message, never for the page.
RRG.inviteText = function(game, code){
  const name = RRG.gameName(game), lines = [
    rrgStudied(game) ? TPRoomsCore.study("line1", { game: name }) : rrgT(game === "impostor" ? "sd.inviteLine1Imp" : game === "stamp" ? "sd.inviteLine1Stamp" : "sd.inviteLine1", { game: name }),
    new URL(RRG.gameUrl(game) + "?code=" + code, window.location.href).href,   // alone on its line: a chat app takes nothing else into it
    "",
    rrgT("sd.inviteLine2", { game: name, code: code })];
  return lines.join("\n");
};
// v2.116.0: the one way from being a guest to signing in, for every page. Their
// name and character go along to the sign-in page. A plain link to it sent a
// guest straight back to Home, so nothing seemed to happen.
// how: "create" or "signin" opens that form at once. A friend's invite that waits goes along (friend-link.js).
RRG.invitedWords = function(inv, key){   // safe for markup; key: the games' own sentence
  const who = escapeHTML(inv.from || rrgT(key === "banner.invited" ? "notify.aFriend" : "invite.fromFallback")), game = RRG.gameName(inv.game);
  return rrgStudied(inv.game) ? TPRoomsCore.study("invited", { name: "<b>" + who + "</b>", game: game }) : rrgT(key, { name: who, from: who, game: game });
};
RRG.goSignIn = function(how){
  const g = guestComplete() ? guestGet() : null;
  try {
    if (g) window.sessionStorage.setItem("rrgCementGuest", JSON.stringify({ name: g.name || "", avatarId: g.avatarId || "", description: g.description || "" }));
    window.sessionStorage.setItem("rrgNoAutoHome", "1");
  } catch(e){}
  rrgGo(window.TPFriendLink ? TPFriendLink.signIn(how) : "index.html");
};
RRG.gameUrl = function(game){
  const together = typeof TPRoomsCore !== "undefined" && TPRoomsCore.studied(game); if (together) return together.at;
  return game === "impostor" ? "impostor.html" : game === "stamp" ? "stamp.html" : "fast-victorious.html";
};
// v2.28.0: the owner's scoreboard-beat formula, shared by Stamp
// the Word and Fast & Victorious so the two games can never
// drift apart: the scoreboard shows for 4 seconds per seated
// player, capped at 10 seconds (or until the host / a
// co-host starts the next round).
// v2.259.0: this is only the pace of the scoreboard's own movements now.
// How long it stays is ready.js's: until everyone is ready or the host presses on.
RRG.beatMs = function(playerCount){
  const n = Math.max(1, playerCount || 1);
  return Math.min(10, 4 * n) * 1000;
};
// v2.40.0 (Wave 4c — the owner's testing note #20, 22 Dec 2026):
// the Game Recap's window. The podium ceremony (blocks
// rise, 3rd → 2nd → a drumroll hold → 1st with confetti,
// the room gathering round) runs ~9–11 s on the research
// brief's timings (~/workspace/agents/wave4-research/
// REPORT.md §4.1), so the final round of a multiplayer
// match arms its beat at this length instead of beatMs,
// stamped into the room as recapEndsAt — a server-time
// deadline every client derives the sequence from, never
// a host's click (others pace by hand; this site never has).
// v2.152.0: it ends on everybody together (podium3d.js: "We are one"), and since
// v2.508.0 it is a film with cuts: 16 s (it was 13.2). podiumAt says when each place is shown, the same in every game:
// 3rd, 2nd, then 1st, assigned from the end; a place alone comes sooner.
RRG.recapMs = 16000;
RRG.podiumAt = function(places){
  const down = places.slice().sort(function(a, b){ return b - a; }), slots = [1900, 3700, 6100], at = {};
  down.forEach(function(p, i){ at[p] = down.length === 1 ? 3300 : slots[i + 3 - down.length]; });
  return at;
};
// v2.265.0: the ending is seen whole. On a small or low screen the podium
// reached under the Leave and chat buttons, or below the screen, and "We are
// one!" with it. A screen too low for it gets a lower podium.
// v2.526.0: it stands there from its first picture on. It used to slide up to five
// times in its first eight seconds (the owner, 26 Dec 2026: "the site scrolls me
// down somewhere, but I just want to be free and watch the animations"). So: one
// place, taken at once as the podium opens, and again only when the phone is
// turned. After that only its height may give way; the page is the person's.
RRG.showEnding = function(find){
  let moved = false, width = window.innerWidth, placed = null;
  const hands = ["wheel", "touchmove", "keydown"], hand = function(){ moved = true; };
  hands.forEach(function(k){ window.addEventListener(k, hand, { passive: true }); });
  const fit = function(){
    const el = find();
    if (!el || RRG.showEnding.stop !== stop) return;
    const room = RRG.endingRoom(), box = el.closest(".p3-on") || el;
    box.style.setProperty("--ending-room", Math.max(150, room.bottom - room.top) + "px");
    const flat = el.querySelector(".recap-podium");   // the drawn podium keeps its proportions
    if (flat && !el.classList.contains("p3")){ flat.style.zoom = ""; const more = el.getBoundingClientRect().height - (room.bottom - room.top); if (more > 0) flat.style.zoom = Math.max(.35, 1 - more / flat.getBoundingClientRect().height).toFixed(3); }
    const r = el.getBoundingClientRect(); if (!r.height || moved || placed === el) return;
    placed = el;
    const by = r.height > room.bottom - room.top || r.top < room.top ? r.top - room.top : r.bottom > room.bottom ? r.bottom - room.bottom : 0;
    if (Math.abs(by) > 1) window.scrollBy({ top: by, behavior: "instant" });
  };
  const turned = function(){
    if (!find()) return stop();
    if (window.innerWidth === width) return;   // an address bar sliding away is no turn
    width = window.innerWidth; moved = false; placed = null; setTimeout(fit, 300);
  };
  const stop = function(){ hands.forEach(function(k){ window.removeEventListener(k, hand); }); window.removeEventListener("resize", turned); };
  if (RRG.showEnding.stop) RRG.showEnding.stop();
  RRG.showEnding.stop = stop;
  window.addEventListener("resize", turned);
  const from = performance.now(), look = function(){ fit(); if (!placed && performance.now() - from < 8000 && RRG.showEnding.stop === stop) requestAnimationFrame(look); };
  requestAnimationFrame(look);   // the page goes to its top first; in place before the podium's first picture is painted
  [1600, 3000, 5000].forEach(function(ms){ setTimeout(fit, ms); });   // its height only, and a 3D stage that took the drawn one's place
};
// What is free between the bar at the top and whatever floats at the bottom.
RRG.endingRoom = function(){
  const top = document.getElementById("topbar"), bar = top && top.getBoundingClientRect();
  let bottom = window.innerHeight;
  document.querySelectorAll(".leave-wrap, .sd-chat-pill, .pg-bar, .rd-bar").forEach(function(e){
    const r = e.getBoundingClientRect();
    if (r.width && r.height && r.top > window.innerHeight / 2) bottom = Math.min(bottom, r.top);
    else if (!r.height && e.classList.contains("rd-bar")) bottom = Math.min(bottom, window.innerHeight - 72);   // Ready comes later: its room is kept from the start
  });
  return { top: (bar && bar.height ? Math.max(0, bar.bottom) : 0) + 4, bottom: bottom - 8 };
};
// v2.61.1: a passage reference as the page language shows it.
// Labels are made and STORED in English ("Revelation 1:1–3": rooms,
// game history, Fast & Victorious's word-order seed), so the stored
// value never changes; only what is drawn does. Korean: 계시록 1:1–3
// (the site's Korean name for the book, as in the spaced review).
RRG.refText = function(label){
  if (label === null || label === undefined) return "";
  const s = String(label);
  return langPref() === "ko" ? s.replace(/^Revelation(?= )/, "계시록") : s;
};
// v2.76.0: a translation's short name as the page shows it, for
// lines that say which passage is being asked for.
RRG.verName = function(ver){
  const names = { niv2011: "NIV 2011", niv1984: "NIV 1984", korean: "개역한글" };
  return names[ver] || (ver ? String(ver) : "");
};
// v2.67.0: a drawn icon (was an emoji); callers put it in markup.
RRG.gameEmoji = function(game){
  const together = typeof TPRoomsCore !== "undefined" && TPRoomsCore.studied(game); if (together) return rrgIc(together.ic);
  return rrgIc(game === "impostor" ? "mask" : game === "stamp" ? "stamp" : "gamepad");
};
// ── Invite liveness sweep + the invite banner (v2.22.1 — the owner,
// 19 Dec 2026: invited to a game, he saw the red door badge "1"
// with "no where to trace it to"; and "game invites should
// expire when that lobby is closed") ──
// The host-side cleanup above only runs on the HOST's client.
// When a room dies any other way — closed by another client,
// the inviter's device gone — the recipient's record used to
// linger, and the door badge, the panel and (now) the Home
// badge kept counting a dead invite. The sweep below is the
// recipient-side half: whenever the invites listener delivers
// records (and whenever home.html renders the panel), each
// pending record's room is read once (rooms/<code> is
// world-readable); a room that is gone — or already "closed" —
// means the record is removed from the recipient's OWN invites
// node (users/<uid> is owner-write, so the removal is
// permitted; database.rules.json is untouched). The removal
// re-fires the listener, so every surface that counts invites
// — door badge, Home badge, panel, banner — drops the dead
// invite on the same sync. A failed room read keeps the record
// (a network wobble must never delete a live invite).
const rrgSweepInFlight = {};
function rrgSweepDeadInvites(){
  if (!RRG.user || !RRG._db) return;
  const uid = RRG.user.uid, db = RRG._db;
  Object.keys(RRG.invites || {}).forEach(function(code){
    if (rrgSweepInFlight[code]) return;
    rrgSweepInFlight[code] = true;
    let ref;
    try { ref = db.ref("rooms/" + code); }
    catch(e){ delete rrgSweepInFlight[code]; return; }
    ref.once("value").then(function(snap){
      delete rrgSweepInFlight[code];
      const room = snap && snap.exists() ? snap.val() : null;
      if (!TPSeat.over(room)) return; // still live
      if (!RRG.user || RRG.user.uid !== uid) return;
      if (!(RRG.invites && RRG.invites[code])) return;
      try {
        const p = db.ref("users/" + uid + "/invites/" + code).remove();
        if (p && p.catch) p.catch(function(){});
      } catch(e){}
      // The banner hears about it from the sweep — the one
      // path that KNOWS the room ended (a record that simply
      // vanished, via the panel or another tab, is not "ended").
      rrgInviteBannerRoomEnded(code);
    }, function(){ delete rrgSweepInFlight[code]; });
  });
}
RRG.sweepDeadInvites = rrgSweepDeadInvites;
// The banner: when a game invite ARRIVES, a persistent corner
// card says who and which game, with Join and Dismiss — the
// in-page companion to the v2.20.0 device notification, on
// every hub page (Origin mirrors it). It follows the notify
// engine's baseline rule: the first invites sync after sign-in
// is the baseline, so a pre-existing invite never raises it
// (the badges and the panel already carry those); only a
// genuinely new arrival does. One card at a time — the newest
// arrival; if more are waiting, the card says so and links to
// the invites panel. Join walks the panel card's own path
// (clear the record, hand the code over in sessionStorage,
// navigate to the game). Dismiss does exactly what the panel
// card's Dismiss does: remove the record. The card is a fixed
// overlay — it shifts nothing — and it NEVER covers a round in
// progress: while Showdown/Impostor reports an active round
// (window.__rrgRoundActive, published by the game pages), an
// arriving invite queues and the card appears when the round
// ends. If the shown invite's room ends first, the sweep flips
// the card to "That game has ended" and it fades on its own.
// Guests never see it (no account, no invites listener).
const inviteBannerState = {
  uid: null, base: false, known: {},
  queue: [], shown: null, endedCode: null, endedTimer: null
};
function rrgInviteBannerReset(){
  inviteBannerState.uid = RRG.user ? RRG.user.uid : null;
  inviteBannerState.base = false;
  inviteBannerState.known = {};
  inviteBannerState.queue = [];
  inviteBannerState.shown = null;
  inviteBannerState.endedCode = null;
  if (inviteBannerState.endedTimer){ clearTimeout(inviteBannerState.endedTimer); inviteBannerState.endedTimer = null; }
  rrgInviteBannerHide();
}
function rrgInviteBannerEl(){
  let el = document.getElementById("inviteBanner");
  if (el) return el;
  el = document.createElement("div");
  el.id = "inviteBanner";
  el.className = "invite-banner";
  el.setAttribute("role", "status");
  el.hidden = true;
  el.addEventListener("click", function(ev){
    const t = ev.target;
    if (!t || !t.closest) return;
    const join = t.closest("[data-ib-join]");
    if (join){ rrgInviteBannerJoin(join.getAttribute("data-ib-join")); return; }
    const dis = t.closest("[data-ib-dismiss]");
    if (dis){ rrgInviteBannerDismiss(dis.getAttribute("data-ib-dismiss")); }
  });
  document.body.appendChild(el);
  return el;
}
function rrgInviteBannerHide(){
  const el = document.getElementById("inviteBanner");
  if (el){ el.classList.remove("show"); el.hidden = true; }
}
function rrgInviteBannerObserve(){
  const st = inviteBannerState;
  if (!RRG.user){ if (st.uid !== null) rrgInviteBannerReset(); return; }
  if (st.uid !== RRG.user.uid) rrgInviteBannerReset();
  const map = RRG.invites || {};
  if (!st.base){
    // First sync after sign-in: everything already here is the
    // baseline — known, but never bannered.
    st.base = true;
    Object.keys(map).forEach(function(code){ st.known[code] = true; });
    return;
  }
  Object.keys(map).forEach(function(code){
    if (st.known[code]) return;
    st.known[code] = true;
    if (window.TPBell && TPBell.isOpen()) return;   // v2.318.0: it stands in the open list already
    st.queue.push(code);
  });
  // A record that left (joined, dismissed, swept) is forgotten,
  // so a fresh invite always counts as a new arrival — the
  // notify ledger's rule, mirrored.
  Object.keys(st.known).forEach(function(code){
    if (!map[code]) delete st.known[code];
  });
  st.queue = st.queue.filter(function(code){ return !!map[code]; });
  rrgInviteBannerSync();
}
function rrgInviteBannerSync(){
  const st = inviteBannerState;
  if (!RRG.user){ rrgInviteBannerHide(); return; }
  if (st.endedCode) return; // the ended state owns the card until it fades
  st.queue = st.queue.filter(function(code){ return !!(RRG.invites && RRG.invites[code]); });
  if (window.__rrgRoundActive === true || (window.TPBell && TPBell.quiet())){
    // A round is being played, alone too: the invite waits (it lay over the words to tap).
    // The game page or the bell calls RRG.inviteBannerSync again when the round ends.
    st.shown = null;
    rrgInviteBannerHide();
    return;
  }
  const code = st.queue.length ? st.queue[st.queue.length - 1] : null;
  if (!code){ st.shown = null; rrgInviteBannerHide(); return; }
  const inv = RRG.invites[code] || {};
  const others = st.queue.length - 1;
  const el = rrgInviteBannerEl();
  el.innerHTML =
    '<div class="ib-text">' + RRG.gameEmoji(inv.game) +
      RRG.invitedWords(inv, "banner.invited") + "</div>" +
    '<div class="ib-actions">' +
      '<button type="button" class="primary" data-ib-join="' + escapeHTML(code) + '">' + rrgT("banner.join") + "</button>" +
      '<button type="button" data-ib-dismiss="' + escapeHTML(code) + '">' + rrgT("banner.dismiss") + "</button>" +
    "</div>" +
    (others > 0 ? '<a class="ib-more" href="home.html#invitesPanel">' + rrgT("banner.more", { n: others }) + "</a>" : "");
  st.shown = code;
  el.hidden = false;
  rrgAboveBar(el);
  void el.offsetWidth; // restart the fade-in if it was mid-dismiss
  el.classList.add("show");
}
RRG.inviteBannerSync = function(){ rrgInviteBannerSync(); rrgBell(); };   // a round begins or ends: the bell hears it too
RRG.joinInvite = rrgInviteBannerJoin;
RRG.dismissInvite = rrgInviteBannerDismiss;
RRG.inviteBannerSeen = function(){ inviteBannerState.queue = []; rrgInviteBannerSync(); };   // v2.318.0: the bell's list is open and holds them all
// v2.94.3: leaving a room takes its invite code out of the address. A refresh
// afterwards used to walk straight back into the room just left.
RRG.roomLinkDone = function(){
  try {
    const u = new URL(window.location.href);
    if (!u.searchParams.has("code")) return;
    u.searchParams.delete("code");
    window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
  } catch(e){}
};
async function rrgInviteBannerJoin(code){
  const st = inviteBannerState;
  // v2.411.0: still in another lobby? Asked here, before the invite is used up (one-lobby.js).
  if (!(RRG.invites || {})[code] || !(await TPRooms.first(code, RRG.invites[code].game))) return;
  const inv = (RRG.invites || {})[code];
  // v2.358.0: the first press takes the invite away, so a second one no longer
  // knew which game it was for and opened Fast & Victorious with an Impostor code.
  if (!inv) return;
  st.queue = st.queue.filter(function(c){ return c !== code; });
  if (st.shown === code) st.shown = null;
  // The invites panel card's Join path, verbatim in effect:
  // clear the record, hand the code to the game page in
  // sessionStorage, navigate (the game page joins on arrival).
  if (RRG.user && RRG._db){
    try { RRG._db.ref("users/" + RRG.user.uid + "/invites/" + code).remove(); } catch(e){}
  }
  try { window.sessionStorage.setItem("rrgJoinInvite", code); } catch(e){}
  rrgInviteBannerHide();
  rrgGo(RRG.gameUrl(inv.game));
}
function rrgInviteBannerDismiss(code){
  const st = inviteBannerState;
  st.queue = st.queue.filter(function(c){ return c !== code; });
  if (st.shown === code) st.shown = null;
  // Exactly what the panel card's Dismiss does: remove the
  // record from the player's own invites node.
  if (RRG.user && RRG._db){
    try {
      const p = RRG._db.ref("users/" + RRG.user.uid + "/invites/" + code).remove();
      if (p && p.catch) p.catch(function(){});
    } catch(e){}
  }
  rrgInviteBannerSync();
}
function rrgInviteBannerRoomEnded(code){
  const st = inviteBannerState;
  st.queue = st.queue.filter(function(c){ return c !== code; });
  if (st.shown !== code) return; // queued-but-unseen dies silently
  st.shown = null;
  st.endedCode = code;
  const el = rrgInviteBannerEl();
  el.innerHTML = '<div class="ib-text">' + rrgIc("gamepad") + rrgT("banner.ended") + "</div>";
  el.hidden = false;
  el.classList.add("show");
  if (st.endedTimer) clearTimeout(st.endedTimer);
  st.endedTimer = setTimeout(function(){
    st.endedTimer = null;
    st.endedCode = null;
    rrgInviteBannerHide();
    rrgInviteBannerSync();
  }, 4000);
}
// A language switch re-renders the card in the new language,
// like every other surface (pages re-render on tp-lang-change).
document.addEventListener("tp-lang-change", function(){ rrgInviteBannerSync(); });
// ── Language (v2.21.0 — the owner, commissioned 18 Dec 2026: a Korean
// global language selector for the whole Project) ──
// ONE language preference for the whole 13 Pages, following
// the theme contract's shape exactly: localStorage "tp_lang" holds
// "en" | "ko"; signed-in players sync through Firebase
// users/<uid>/prefs/lang (the stored account value wins on sign-in
// and is mirrored into localStorage; changing the setting writes
// both stores). With NO stored choice anywhere, a Korean device
// language (navigator.language starting "ko") PRESELECTS Korean —
// a preselection only, never written as a stored choice until the
// player picks a language themselves. The resolved language is on
// <html lang> before first paint: every page's <head> carries the
// identical pre-paint snippet (it also stashes the resolution on
// window.__tpLang for this engine), and this engine keeps it live
// afterwards. Origin is a standalone page: it mirrors this engine
// and the slice of the table it uses (tpT / TP_STRINGS there), and
// the test suite holds the mirror identical for shared keys.
// UI CHROME ONLY: Bible texts already ship their own Korean
// translation and are untouched, and user-generated content (names,
// descriptions, chat) is NEVER translated — only the strings
// in the table below, looked up through the ONE lookup, RRG.t.
// Dates, times and numbers render through Intl in the selected
// language (RRG.fmtDate / RRG.fmtTime / RRG.fmtNum).
const LANG_KEY = "tp_lang";
const LANG_VALUES = ["en", "ko"];
const RRG_STRINGS = {
  /* ── shared shell ── */
  "nav.home":        { en: "Home", ko: "홈" },
  "nav.world":       { en: "13 Universe", ko: "13 유니버스" },
  "nav.friends":     { en: "Friends", ko: "친구" },
  "nav.house":       { en: "My house", ko: "내 집" },
  "home.roomHide":   { en: "Hide garage", ko: "차고 숨기기" },
  "home.roomGone":   { en: "Garage hidden", ko: "차고를 숨겼어요" },
  "home.roomBack":   { en: "Show it again in My house", ko: "내 집에서 다시 보이게 해요" },
  "home.roomOn":     { en: "Show garage on Home", ko: "홈에 차고 보이기" },
  "home.roomOnSub":  { en: "Your character in its garage, behind the Home page.", ko: "홈 화면 뒤에 차고에 있는 내 캐릭터가 보여요." },
  "home.roomUndo":   { en: "Undo", ko: "되돌리기" },
  "look.go":         { en: "Look around", ko: "둘러보기" },
  "look.done":       { en: "Done", ko: "완료" },
  "photos.title":   { en: "Photos", ko: "사진" },
  "photos.loading": { en: "Opening your photos…", ko: "사진을 여는 중…" },
  "nav.photos":     { en: "Photos", ko: "사진" },
  "look.photo":     { en: "Photo", ko: "사진 찍기" },
  "look.walk":      { en: "Walk around", ko: "걸어 다니기" },
  "look.view":      { en: "Change view", ko: "시점 바꾸기" },      // out of the character's eyes and into them, wherever one walks (the owner, 28 Dec 2026)
  "look.walkTouch": { en: "Left stick to walk, right stick to look. Push further to go faster.", ko: "왼쪽 스틱으로 걷고, 오른쪽 스틱으로 둘러봐요. 더 밀면 빨라져요." },
  "look.walkMouse": { en: "Move the mouse to look, walk with W A S D or the arrow keys, tap or hold Shift to run.", ko: "마우스로 둘러보고, W A S D나 화살표 키로 걸어요. Shift를 톡 치거나 누르고 있으면 달려요." },
  "look.free":      { en: "Show the pointer", ko: "포인터 보이기" },
  "look.again":     { en: "Press the room to go on looking around.", ko: "방을 누르면 다시 둘러볼 수 있어요." },
  "look.use":       { en: "Turns gold? You can use it, with a press or the E key.", ko: "금색으로 바뀌면 만져 볼 수 있어요. 눌러 보거나 E 키를 쓰세요." },
  "look.pad":       { en: "Stick to walk with", ko: "걷는 스틱" },
  "look.padEyes":   { en: "Stick to look with", ko: "둘러보는 스틱" },
  "look.touch":      { en: "Drag to look around, pinch to come closer.", ko: "끌어서 둘러보고, 두 손가락으로 가까이 보세요." },
  "look.mouse":      { en: "Drag to look around, scroll to come closer.", ko: "끌어서 둘러보고, 스크롤로 가까이 보세요." },
  "nav.where":       { en: "What's that verse again?", ko: "그 구절이 뭐였더라?" },
  "where.title":     { en: "What's that verse again?", ko: "그 구절이 뭐였더라?" },
  "where.tag":       { en: "See a verse, find its chapter and number", ko: "말씀을 보고 몇 장 몇 절인지 찾아요" },
  "where.start":     { en: "Start round", ko: "라운드 시작" },
  "where.next":      { en: "Next verse", ko: "다음 구절" },
  "where.again":     { en: "Another round", ko: "한 판 더" },
  "nav.origin":      { en: "Origin", ko: "Origin" },
  "nav.showdown":    { en: "Fast & Victorious", ko: "빠른 승리" },
  /* v2.30.2: Stamp the Word joins the sidebar (the owner, 22 Dec
     2026 — it was never added when the game shipped). The ko
     keeps the game's name in Latin script, the table's own
     precedent for this name (home.pickStamp,
     shell.sessionTitleStamp) and for nav.origin. */
  "nav.impostor":    { en: "Impostor", ko: "임포스터" },   // v2.94.0: was English on Korean screens
  "nav.stamp":       { en: "Stamp the Word", ko: "말씀 도장" },   // v2.58.1: the owner chose 말씀 도장 (23 Dec 2026)
  "nav.settings":    { en: "Settings", ko: "설정" },
  "nav.handbook":    { en: "Handbook", ko: "안내서" },
  "hb.how":          { en: "How to play", ko: "게임 방법" },
  "set.hbH":         { en: "Handbook and tips", ko: "안내서와 도움말" },
  "set.hbNote":      { en: "The rules of every game, how points are counted and what everything is for.", ko: "모든 게임의 규칙, 점수 세는 법, 그리고 무엇이 어디에 쓰이는지 있어요." },
  "set.hbOpen":      { en: "Open the handbook", ko: "안내서 열기" },
  "set.tipsT":       { en: "Tips before a game", ko: "게임 시작 전 도움말" },
  "set.tipsSub":     { en: "A short line about the points or the rules while a game opens.", ko: "게임이 시작되는 장면에서 점수나 규칙을 한 줄로 알려 줘요." },
  "nav.study":       { en: "Study", ko: "공부" },
  "nav.games":       { en: "Games", ko: "게임" },
  "shell.signin":    { en: "Sign in", ko: "로그인" },
  "shell.guest":     { en: "Guest", ko: "게스트" },
  "shell.player":    { en: "Player", ko: "플레이어" },
  "shell.account":   { en: "Account", ko: "계정" },
  "shell.menu":      { en: "Show or hide the sidebar", ko: "사이드바 열기/닫기" },
  "shell.session":   { en: "Return to Session", ko: "세션으로 돌아가기" },
  "shell.universe":  { en: "Universe", ko: "유니버스" },      // the pill at the top left of 13 Universe's own page (the owner, 2 Jan 2027: "just name as “Universe”")
  "shell.village":   { en: "Back to 13 Universe", ko: "13 유니버스로 돌아가기" },
  "shell.spot":      { en: "Back to your spot", ko: "있던 자리로" },
  "shell.spotShort": { en: "Your spot", ko: "있던 자리로" },
  "shell.toVillage": { en: "To Village Square", ko: "마을 광장으로" },
  "shell.villageTitle": { en: "13 Universe, right where you stood", ko: "13 유니버스, 서 있던 자리 그대로예요" },
  "shell.sessionTitle": { en: "You have a Fast & Victorious session waiting", ko: "빠른 승리 세션이 기다리고 있어요" },
  /* v2.23.0: the session record names its game; an Impostor
     session's pill carries its own title (see rrgRenderSessionPill). */
  "shell.sessionTitleImp": { en: "You have an Impostor session waiting", ko: "임포스터 세션이 기다리고 있어요" },
  /* v2.28.0: a Stamp the Word session's pill carries its own title. */
  /* v2.58.1: the two game pages' browser-tab titles. */
  "page.stamp":      { en: "Stamp the Word — 13 Pages", ko: "말씀 도장 — 13 Pages" },
  "page.impostor":   { en: "Impostor — 13 Pages", ko: "임포스터 — 13 Pages" },
  "page.showdown":   { en: "Fast & Victorious — 13 Pages", ko: "빠른 승리 — 13 Pages" },
  "shell.sessionTitleStamp": { en: "You have a Stamp the Word session waiting", ko: "말씀 도장 세션이 기다리고 있어요" },
  /* ── theme + language controls ── */
  "theme.label":     { en: "Theme", ko: "테마" },
  "theme.light":     { en: "Light", ko: "라이트" },
  "theme.dark":      { en: "Dark", ko: "다크" },
  "theme.auto":      { en: "Auto", ko: "자동" },
  "gfx.label":       { en: "Graphics", ko: "그래픽" },
  "gfx.note":        { en: "Graphics: how much detail the 3D shows. Kept on this device, not with your account.", ko: "그래픽: 3D를 얼마나 자세히 보여줄지 정해요. 계정이 아니라 이 기기에만 저장돼요." },
  "gfx.auto":        { en: "Auto", ko: "자동" },
  "gfx.high":        { en: "High", ko: "높음" },
  "gfx.medium":      { en: "Medium", ko: "보통" },
  "gfx.low":         { en: "Low", ko: "낮음" },
  "gfx.ultra":       { en: "Ultra low", ko: "매우 낮음" },
  "gfx.autoIs":      { en: "Auto picks what this device can keep smooth. Right now: {name}.", ko: "자동은 이 기기가 부드럽게 보여줄 수 있는 만큼 골라요. 지금은 {name}이에요." },
  "gfx.highIs":      { en: "Everything: thick fur, soft backgrounds, every detail.", ko: "모두 보여줘요. 폭신한 털, 부드러운 배경, 세밀한 표현까지요." },
  "gfx.mediumIs":    { en: "Shorter fur and a little less sharp. Backgrounds stay soft.", ko: "털이 조금 짧아지고 살짝 덜 선명해요. 부드러운 배경은 그대로예요." },
  "gfx.lowIs":       { en: "No fur, no soft backgrounds, 30 pictures a second. Easiest on this device.", ko: "털과 부드러운 배경 없이 1초에 30장으로 보여줘요. 기기가 가장 편해요." },
  // the notice that offers it (slow.js)
  "slow.ask":        { en: "This device is struggling. Switch to Ultra low?", ko: "기기가 힘들어해요. 매우 낮음으로 바꿀까요?" },
  "slow.askIs":      { en: "Games and races in 2D. 13 Universe stays 3D.", ko: "게임과 경주는 2D로, 13 유니버스는 그대로 3D로 보여줘요." },
  "slow.yes":        { en: "Switch", ko: "전환" },
  "slow.no":         { en: "Not now", ko: "나중에" },
  "slow.done":       { en: "Now on Ultra low.", ko: "이제 매우 낮음이에요." },
  "slow.doneIs":     { en: "You can change this in Settings.", ko: "설정에서 언제든 바꿀 수 있어요." },
  "slow.undo":       { en: "Undo", ko: "되돌리기" },
  "gfx.ultraIs":     { en: "Games and races in 2D, 13 Universe lighter. For slow devices.", ko: "게임과 경주는 2D로, 13 유니버스는 더 가볍게 보여줘요. 느린 기기에 좋아요." },
  "gfx.none":        { en: "This device doesn't draw the 3D itself, so still pictures stand in for it.", ko: "이 기기에서는 3D가 돌아가지 않아서 그림으로 보여줘요." },
  "theme.section":   { en: "Theme", ko: "테마" },
  "lang.heldNote":    { en: "You can change language after this round.", ko: "이번 라운드가 끝나면 언어를 바꿀 수 있어요." },
  "lang.label":      { en: "Language", ko: "언어" },
  "lang.section":    { en: "Language", ko: "언어" },
  /* ── profile panel (mini settings) ── */
  "panel.photo":    { en: "Your picture, {name}. Change character", ko: "내 사진, {name}. 캐릭터 바꾸기" },
  "panel.title":     { en: "Profile and mini settings", ko: "프로필과 빠른 설정" },
  /* v2.37.0 (the owner's testing notes, 22 Dec 2026): panel.edit,
     panel.profileStats and panel.allSettings LEAVE the table
     with the rows they labelled — the panel's identity head is
     now the ONE button through to the My Profile page, and a
     plain ⚙️ Settings row (panel.settings) replaces the
     Account section's All settings row (same destination, the
     plainer label the owner asked for). panel.trackers / verses /
     words stay: their home moved to the My Profile page, which
     renders them from these same keys. */
  "panel.house":     { en: "My house", ko: "내 집" },
  "panel.settings":  { en: "Settings", ko: "설정" },
  "panel.admin":     { en: "Admin area", ko: "관리자 공간" },
  "panel.gameMusic": { en: "Game music", ko: "게임 음악" },
  "panel.account":   { en: "Account", ko: "계정" },
  "panel.guestNote": { en: "You're playing as a guest — this profile lives on this device only.", ko: "게스트로 플레이 중이에요 — 이 프로필은 이 기기에만 저장돼요." },
  "panel.signin":    { en: "Sign in / create account", ko: "로그인 / 계정 만들기" },
  "panel.leaveGuest": { en: "Leave guest mode", ko: "게스트 모드 나가기" },
  "panel.signout":   { en: "Sign out", ko: "로그아웃" },
  "panel.addSwitch": { en: "Add / switch account", ko: "계정 추가 / 전환" },
  "panel.accountPage": { en: "Account page", ko: "계정 페이지" },
  /* ── common bits ── */
  "common.close":    { en: "Close", ko: "닫기" },
  "common.cancel":   { en: "Cancel", ko: "취소" },
  "common.back":       { en: "← Back", ko: "← 뒤로" },
  "common.yourName": { en: "Your name", ko: "내 이름" },
  "common.noDesc":   { en: "No description yet", ko: "아직 소개가 없어요" },
  "common.copyThis": { en: "Copy this:", ko: "복사하세요:" },
  "common.online":   { en: "Online", ko: "온라인" },
  "common.offline":  { en: "Offline", ko: "오프라인" },
  "common.accountsUnavailable": { en: "Accounts are unavailable right now.", ko: "지금은 계정을 쓸 수 없어요." },
  /* ── trackers ── */
  "trackers.verses": { en: "{n} verses memorised", ko: "외운 구절 {n}개", one: "{n} verse memorised" },
  "trackers.words":  { en: "{n} words revealed", ko: "드러낸 단어 {n}개", one: "{n} word revealed" },
  "trackers.holding": { en: "{n} holding strong", ko: "굳건한 구절 {n}개" },
  /* ── validation ── */
  "val.choose":      { en: "Please choose a username.", ko: "사용자 이름을 정해 주세요." },
  "val.min":         { en: "Your username needs at least 2 characters.", ko: "사용자 이름은 2자 이상이어야 해요." },
  "val.max":         { en: "Your username can be at most 20 characters.", ko: "사용자 이름은 20자까지 가능해요." },
  "val.chars":       { en: "Usernames can use English or Korean letters, numbers, spaces, _ and - only.", ko: "사용자 이름에는 한글, 영문, 숫자, 공백, _와 -만 쓸 수 있어요." },
  "val.notAllowed":  { en: "That name isn’t allowed — please choose another.", ko: "사용할 수 없는 이름이에요 — 다른 이름을 정해 주세요." },
  "val.descMax":     { en: "Your description can be at most {n} characters.", ko: "소개는 {n}자까지 가능해요." },
  "val.descNotAllowed": { en: "That description isn’t allowed — please reword it.", ko: "사용할 수 없는 소개예요 — 다르게 적어 주세요." },
  "val.taken":       { en: "That username is taken — please choose another.", ko: "이미 쓰이고 있는 이름이에요 — 다른 이름을 정해 주세요." },
  /* ── avatars + carousel ── */
  /* v2.27.0: the Aussie cast — character names (proper nouns,
     ko transliterations are drafts, like all v2.21.0 ko) plus a
     species line the picker shows under the name. The old
     cast's keys (avatar.eagle/tiger/lion/chick/sheep) leave
     the table with the cast itself. */
  "avatar.dolphin":    { en: "Finn", ko: "핀" },
  "avatar.dolphin.species": { en: "Dolphin", ko: "돌고래" },
  "avatar.wombat":     { en: "Wommy", ko: "워미" },
  "avatar.wombat.species": { en: "Wombat", ko: "웜뱃" },
  "avatar.turtle":     { en: "Lumi", ko: "루미" },
  "avatar.turtle.species": { en: "Sea turtle", ko: "바다거북" },
  "avatar.cockatoo":   { en: "Sunny", ko: "써니" },
  "avatar.cockatoo.species": { en: "Cockatoo", ko: "유황앵무" },
  "avatar.koala":      { en: "Koda", ko: "코다" },
  "avatar.koala.species": { en: "Koala", ko: "코알라" },
  "avatar.platypus":   { en: "Paddy", ko: "패디" },
  "avatar.platypus.species": { en: "Platypus", ko: "오리너구리" },
  "avatar.kookaburra": { en: "Kiki", ko: "키키" },
  "avatar.kookaburra.species": { en: "Kookaburra", ko: "쿠카부라" },
  /* v2.30.0: the three newcomers (ko names + species are
     drafts, same status as the seven's). */
  "avatar.magpie":     { en: "Maggie", ko: "매기" },
  "avatar.magpie.species": { en: "Magpie", ko: "까치" },
  "avatar.kangaroo":   { en: "Roo", ko: "루" },
  "avatar.kangaroo.species": { en: "Kangaroo", ko: "캥거루" },
  "avatar.wallaby":    { en: "Wally", ko: "월리" },
  "avatar.wallaby.species": { en: "Wallaby", ko: "왈라비" },
  "eyes.title": { en: "Eye colour", ko: "눈 색깔" },
  "eyes.own":   { en: "Default", ko: "기본" },
  "eyes.brown": { en: "Brown", ko: "갈색" },
  "eyes.light": { en: "Light brown", ko: "밝은 갈색" },
  "eyes.hazel": { en: "Hazel", ko: "헤이즐" },
  "eyes.green": { en: "Green", ko: "초록" },
  "eyes.blue":  { en: "Blue", ko: "파랑" },
  "eyes.grey":  { en: "Grey", ko: "회색" },
  /* ── music track taglines (titles + artist are proper names) ── */
  /* ── achievements: section chrome ── */
  "ach.title":       { en: "Achievements", ko: "업적" },
  "ach.notYet":      { en: "Not yet", ko: "아직" },
  "ach.showMore":    { en: "Show more", ko: "더 보기" },
  "ach.showLess":    { en: "Show less", ko: "접기" },
  "ach.earned":      { en: "Earned", ko: "획득함" },
  "ach.notYetEarned": { en: "Not yet earned", ko: "아직 획득 전" },
  "ach.details":     { en: "Achievement details", ko: "업적 상세" },
  "ach.groupTogether": { en: "Every game", ko: "모든 게임" },
  "ach.groupGoal":   { en: "Your verses", ko: "내 구절" },
  // v2.644.0: how a verse gets into Your verses. The rule is reviewJoins (above); tests/check-v2-how-added.js holds the two together.
  "rv.how":          { en: "Type a round from memory in Fast & Victorious. With every word right, its verses are added here. In 13 Universe, a verse counts too once you type all of it from memory.", ko: "빠른 승리에서 한 라운드를 기억해서 써 보세요. 한 단어도 틀리지 않으면 그 구절이 여기에 더해져요. 13 유니버스에서도 말씀을 모두 기억해서 쓰면 더해져요." },
  "rv.howGo":        { en: "Open Fast & Victorious", ko: "빠른 승리 열기" },
  "rv.planHow":      { en: "The plan picks the verses for each day. They're added to Your verses once you type them from memory in Fast & Victorious, every word right, or in 13 Universe.", ko: "공부 계획은 날마다 외울 구절을 정해 줘요. 그 구절을 빠른 승리에서 기억해서 한 단어도 틀리지 않고 쓰면 ‘내 구절’에 더해져요. 13 유니버스에서 써도 돼요." },
  "rv.back":         { en: "Bring verses back for review", ko: "외운 구절 복습하기" },
  "rv.backSub":      { en: "Verses you've learned come back just before you'd forget them. Off, you only see your study plan.", ko: "외운 구절이 잊을 때쯤 다시 나와요. 끄면 공부 계획만 보여요." },
  "rv.backOff":      { en: "Turn off reviews", ko: "복습 끄기" },
  "rv.backHint":     { en: "Turn off reviews: learned verses stop coming back, and your study plan stays.", ko: "복습 끄기: 외운 구절이 다시 나오지 않고, 공부 계획은 그대로예요." },
  "rv.backGone":     { en: "Reviews are off", ko: "복습을 껐어요" },
  "rv.backWhere":    { en: "Turn them on in Your verses", ko: "‘내 구절’에서 다시 켜요" },
  "rv.planMake":     { en: "Make a study plan", ko: "공부 계획 만들기" },
  "rv.added":        { en: "{n} new verses added to Your verses", ko: "새 구절 {n}개가 ‘내 구절’에 더해졌어요", one: "{n} new verse added to Your verses" },
  "rv.addedWhy":     { en: "They come back, so you don’t forget them.", ko: "잊지 않도록 다시 나와요.", one: "It comes back, so you don’t forget it." },
  "ach.unlocked":    { en: "Achievement unlocked — {label}", ko: "업적을 달성했어요 — {label}" },
  "ach.unlockedMany": { en: "{n} achievements unlocked — {label}", ko: "업적 {n}개를 달성했어요 — {label}", one: "{n} achievement unlocked — {label}" },
  "ach.andMore":     { en: " and {n} more", ko: " 외 {n}개" },
  "ach.guest":       { en: "{label} Sign in to earn achievements.", ko: "{label} 로그인하면 업적을 얻을 수 있어요." },
  /* ── achievements: the 24 names + how-tos (en = ACHIEVEMENT_DEFS) ── */
  "ach.showdown_perfect.name": { en: "Perfect scroll!", ko: "완벽한 두루마리!" },
  "ach.showdown_perfect.howto": { en: "Score 100% in a Fast & Victorious game.", ko: "빠른 승리 게임에서 100%를 기록하세요." },
  "ach.showdown_noAddSubtract.name": { en: "Does not add or subtract!", ko: "더하지도 빼지도 않는다!" },
  "ach.showdown_noAddSubtract.howto": { en: "Finish a multiplayer Fast & Victorious game with the round's best score, 95% or more, when at least two players finish.", ko: "두 명 이상이 끝낸 빠른 승리 멀티플레이어 게임에서 95% 이상으로 라운드 최고 점수를 받으세요." },
  "ach.showdown_haste.name": { en: "Eats in haste!", ko: "급히 먹는다!" },
  "ach.showdown_haste.howto": { en: "Be the fastest finisher in a multiplayer Fast & Victorious game, scoring 90% or more, when at least two players finish.", ko: "두 명 이상이 끝낸 빠른 승리 멀티플레이어 게임에서 90% 이상으로 가장 빨리 끝내세요." },
  "ach.showdown_tongue.name": { en: "Tongue of fire!", ko: "불의 혀!" },
  "ach.showdown_tongue.howto": { en: "Recite words in a row without a mistake in a Fast & Victorious game: 25 in the NIV, 15 in Korean.", ko: "빠른 승리 게임에서 실수 없이 연속으로 맞히세요. 개역한글은 15단어, NIV는 25단어." },
  "ach.showdown_star.name": { en: "Shining like a star!", ko: "별처럼 빛난다!" },
  "ach.showdown_star.howto": { en: "Be leading the session board after a multiplayer Fast & Victorious game that at least two players finish.", ko: "두 명 이상이 끝낸 빠른 승리 멀티플레이어 게임 뒤 세션 순위 맨 위에 오르세요." },
  "ach.showdown_growing.name": { en: "Growing in the Word!", ko: "말씀 안에서 자란다!" },
  "ach.showdown_growing.howto": { en: "Make the biggest score jump from your previous game in a multiplayer Fast & Victorious session.", ko: "빠른 승리 멀티플레이어 세션에서 지난 게임보다 점수가 가장 크게 오르세요." },
  "ach.showdown_fruit.name": { en: "Bearing fruit!", ko: "열매를 맺는다!" },
  "ach.showdown_fruit.howto": { en: "Score 80% or more in two games in one multiplayer Fast & Victorious session.", ko: "한 빠른 승리 멀티플레이어 세션에서 80% 이상을 두 번 기록하세요." },
  "ach.showdown_race.name": { en: "Finished the race!", ko: "경주를 마쳤다!" },
  "ach.showdown_race.howto": { en: "Score 70% or more in a Fast & Victorious game on a passage of 100 words or more.", ko: "100단어 이상의 본문으로 빠른 승리 게임을 해서 70% 이상을 받으세요." },
  "ach.showdown_diligent.name": { en: "Diligent as the ant!", ko: "개미처럼 부지런하다!" },
  "ach.showdown_diligent.howto": { en: "Finish three games in one multiplayer Fast & Victorious session.", ko: "한 빠른 승리 멀티플레이어 세션에서 게임 세 번을 끝내세요." },
  "ach.showdown_rooted.name": { en: "Rooted and built up!", ko: "뿌리가 박히고 세워진다!" },
  "ach.showdown_rooted.howto": { en: "Stay for three rounds in one multiplayer Fast & Victorious session.", ko: "한 빠른 승리 멀티플레이어 세션에서 세 라운드 동안 함께하세요." },
  "ach.showdown_sowed.name": { en: "Sowed in tears!", ko: "눈물로 씨를 뿌린다!" },
  "ach.showdown_sowed.howto": { en: "Finish a Fast & Victorious game under 70% — every attempt counts.", ko: "빠른 승리 게임을 70% 미만으로 끝내세요 — 모든 시도가 소중해요." },
  "ach.showdown_seed.name": { en: "Planted a seed!", ko: "씨를 심었다!" },
  "ach.showdown_seed.howto": { en: "Finish your first game of a multiplayer Fast & Victorious session.", ko: "빠른 승리 멀티플레이어 세션의 첫 게임을 끝내세요." },
  "ach.showdown_pressed.name": { en: "Pressed on!", ko: "끝까지 달렸다!" },
  "ach.showdown_pressed.howto": { en: "Finish any Fast & Victorious game.", ko: "빠른 승리 게임을 끝내세요." },
  "ach.showdown_tracks.name": { en: "On sea and on land!", ko: "바다와 땅 위에!" },
  "ach.showdown_tracks.howto": { en: "Finish a Fast & Victorious race on all seven tracks.", ko: "빠른 승리의 일곱 트랙 모두에서 경주를 끝내세요." },
  "ach.st_first.name": { en: "Take the scroll!", ko: "책을 가지라!" },
  "ach.st_first.howto": { en: "Finish your first round of Stamp the Word.", ko: "말씀 도장 한 라운드를 끝내세요." },
  "ach.st_match.name": { en: "Let us rejoice!", ko: "크게 기뻐하자!" },
  "ach.st_match.howto": { en: "Finish a match with at least one other person.", ko: "다른 사람과 함께 경기를 끝까지 하세요." },
  "ach.st_clean.name": { en: "Bright and clean!", ko: "빛나고 깨끗하다!" },
  "ach.st_clean.howto": { en: "Finish a round of 3 verses or more with no miss or skip, at least half the words hidden.", ko: "3절 이상, 단어를 절반 이상 숨긴 라운드를 틀리거나 건너뛰지 않고 끝내세요." },
  "ach.st_run.name": { en: "Hold on!", ko: "굳게 잡았다!" },
  "ach.st_run.howto": { en: "Stamp 60 words in a row in one round without a miss, or 35 in the Korean Bible.", ko: "한 라운드에서 틀리지 않고 60단어를 연속으로 찍으세요. 개역한글은 35단어예요." },
  "ach.st_back.name": { en: "More than at first!", ko: "처음 것보다 많도다!" },
  "ach.st_back.howto": { en: "Win back 25 words you once missed.", ko: "전에 놓쳤던 단어 25개를 되찾으세요." },
  "ach.st_many.name": { en: "Like rushing waters!", ko: "많은 물소리 같다!" },
  "ach.st_many.howto": { en: "Stamp 300 words together in one round, with 3 or more people. In the Korean Bible, 180.", ko: "3명 이상이 한 라운드에서 모두 합해 300단어를 찍으세요. 개역한글은 180단어예요." },
  "ach.st_whole.name": { en: "Never grew weary!", ko: "게으르지 않았다!" },
  "ach.st_whole.howto": { en: "Finish a Whole passage match of 10 verses or more without skipping a verse.", ko: "10절 이상을 본문 전체 방식으로, 한 절도 건너뛰지 않고 끝내세요." },
  "ach.st_heart.name": { en: "Sweet as honey!", ko: "꿀같이 달다!" },
  "ach.st_heart.howto": { en: "Stamp 3 whole verses in one round with every word hidden and no wrong tap in them.", ko: "단어를 모두 숨긴 채, 한 라운드에서 3절을 한 번도 잘못 누르지 않고 찍으세요." },
  "ach.st_days.name": { en: "Day and night!", ko: "밤낮 쉬지 않고!" },
  "ach.st_days.howto": { en: "Stamp a whole verse on 7 different days.", ko: "서로 다른 7일에 한 절 이상씩 찍으세요." },
  "ach.st_book.name": { en: "Trustworthy and true!", ko: "신실하고 참되다!" },
  "ach.st_book.howto": { en: "Stamp a whole verse in each of the 22 chapters.", ko: "22장 모두에서 한 절 이상씩 찍으세요." },
  "ach.st_sealed.name": { en: "Sealed to the end!", ko: "끝까지 인을 쳤다!" },
  "ach.st_sealed.howto": { en: "Finish every verse of a round of 3 verses or more without skipping one.", ko: "3절 이상인 라운드를 한 절도 건너뛰지 않고 끝까지 하세요." },
  "ach.st_strong.name": { en: "From strength to strength!", ko: "힘을 얻고 더 얻는다!" },
  "ach.st_strong.howto": { en: "Stamp at least 5 more words than in the round before. In the Korean Bible, 3.", ko: "지난 라운드보다 5단어 이상 더 찍으세요. 개역한글은 3단어예요." },
  "ach.st_stones.name": { en: "Living stones!", ko: "산 돌처럼 세워진다!" },
  "ach.st_stones.howto": { en: "Stamp 100 words together in one round of a team match. In the Korean Bible, 60.", ko: "팀 경기의 한 라운드에서 다 함께 100단어를 찍으세요. 개역한글은 60단어예요." },
  "ach.all_one.name": { en: "We are one!", ko: "우리는 하나!" },
  "ach.best_self.name": { en: "Put on the new self!", ko: "새 사람을 입었다!" },
  "ach.best_self.howto": { en: "Racing alone, beat your best self 5 times, on 20 words or more. In the Korean Bible, 12. The same verse counts once a day.", ko: "혼자 달리며 최고의 나를 5번 넘어서세요. 20단어 이상이어야 하고, 개역한글은 12단어부터예요. 같은 구절은 하루에 한 번만 세요." },
  "ach.vl_met.name": { en: "Two or three gathered!", ko: "두세 사람이 모였다!" },
  "ach.vl_met.howto": { en: "Meet a friend in a garage. Knock on their door, or let them into yours.", ko: "차고에서 친구를 만나세요. 친구 차고의 문을 두드리거나, 내 차고에 친구를 들여보내 주세요." },
  "ach.groupWorld": { en: "13 Universe", ko: "13 유니버스" },
  "ach.fi_net.name": { en: "The net held!", ko: "그물이 찢어지지 않았다!" },
  "ach.fi_net.howto": { en: "Catch 153 fish in 13 Universe, over as many days as you like.", ko: "13 유니버스에서 물고기 153마리를 잡으세요. 며칠이 걸려도 괜찮아요." },
  "ach.rc_race.name": { en: "Finish the race!", ko: "달려갈 길을 마쳤다!" },   // 디모데후서 4:7, the Korean Bible's own words
  "ach.rc_race.howto": { en: "Finish a race with others at the race day circuit, then say its verse and seal it.", ko: "경주장에서 다른 사람들과 경주를 마친 뒤, 그 말씀을 외워서 인치세요." },
  "ach.stk_all.name": { en: "Every good gift!", ko: "각양 좋은 선물!" },
  "ach.stk_all.howto": { en: "Get a sticker of all ten characters from your friends.", ko: "친구들에게서 캐릭터 열 명의 스티커를 모두 받으세요." },
  "ach.all_one.howto": { en: "Finish any game with ten people or more and no bots. Everyone who is there gets it.", ko: "어떤 게임이든 봇 없이 열 명 이상이 끝까지 함께하세요. 함께한 모두가 받아요." },
  "ach.imp_first.name": { en: "Come and see!", ko: "와 보라!" },
  "ach.imp_first.howto": { en: "Finish your first round of Impostor.", ko: "임포스터 한 라운드를 끝까지 함께하세요." },
  "ach.imp_vote.name": { en: "Found them false!", ko: "거짓을 드러냈다!" },
  "ach.imp_vote.howto": { en: "Vote for an impostor.", ko: "임포스터에게 투표하세요." },
  "ach.imp_catch.name": { en: "Hurled down!", ko: "쫓겨났다!" },
  "ach.imp_catch.howto": { en: "Catch the impostor(s) together and keep the word.", ko: "함께 임포스터(들)를 잡고 단어를 지키세요." },
  "ach.imp_blameless.name": { en: "Blameless!", ko: "흠이 없다!" },
  "ach.imp_blameless.howto": { en: "Vote for an impostor and get no votes yourself.", ko: "임포스터에게 투표하고, 나는 한 표도 받지 마세요." },
  "ach.imp_escape.name": { en: "In sheep's clothing!", ko: "양의 옷을 입었다!" },
  "ach.imp_escape.howto": { en: "Get away as an impostor.", ko: "임포스터가 되어 잡히지 않고 빠져나가세요." },
  "ach.imp_caught.name": { en: "Out in the open!", ko: "다 드러났다!" },
  "ach.imp_caught.howto": { en: "Get caught as an impostor after giving your clue.", ko: "임포스터가 되어 단서를 준 뒤 잡혀 보세요." },
  "ach.imp_steal.name": { en: "Searched it out!", ko: "살펴서 찾아냈다!" },
  "ach.imp_steal.howto": { en: "Get caught as an impostor, then name the secret word.", ko: "임포스터로 잡힌 뒤 비밀 단어를 맞히세요." },
  "ach.imp_both.name": { en: "Shrewd and innocent!", ko: "지혜롭고 순결하다!" },
  "ach.imp_both.howto": { en: "Win one round as an impostor and one against the impostor(s).", ko: "임포스터로 한 번, 임포스터를 잡는 편으로 한 번 이기세요." },
  "ach.imp_days.name": { en: "Met together again!", ko: "다시 모였다!" },
  "ach.imp_days.howto": { en: "Finish a round with other people on three different days.", ko: "서로 다른 사흘 동안 다른 사람들과 라운드를 끝내세요." },
  "ach.imp_rounds.name": { en: "Endured patiently!", ko: "인내로 지켰다!" },
  "ach.imp_rounds.howto": { en: "Finish 20 rounds of Impostor.", ko: "임포스터 20라운드를 끝내세요." },
  "ach.imp_topics.name": { en: "Caught every kind!", ko: "각종을 모았다!" },
  "ach.imp_topics.howto": { en: "Finish a round in every single topic. “All” doesn't count.", ko: "모든 주제에서 한 라운드씩 끝내세요. “전체”는 세지 않아요." },
  "ach.origin_first_light.name": { en: "First light!", ko: "첫 빛!" },
  "ach.origin_first_light.howto": { en: "Reveal your first word in Origin.", ko: "Origin에서 첫 단어를 드러내세요." },
  "ach.origin_words_100.name": { en: "Every word counts!", ko: "모든 단어가 소중하다!" },
  "ach.origin_words_100.detail": { en: "100 words revealed", ko: "단어 100개 드러냄" },
  "ach.origin_words_100.howto": { en: "Reveal 100 words in Origin.", ko: "Origin에서 단어 100개를 드러내세요." },
  "ach.origin_words_500.name": { en: "Every word counts!", ko: "모든 단어가 소중하다!" },
  "ach.origin_words_500.detail": { en: "500 words revealed", ko: "단어 500개 드러냄" },
  "ach.origin_words_500.howto": { en: "Reveal 500 words in Origin.", ko: "Origin에서 단어 500개를 드러내세요." },
  "ach.origin_words_1000.name": { en: "Every word counts!", ko: "모든 단어가 소중하다!" },
  "ach.origin_words_1000.detail": { en: "1,000 words revealed", ko: "단어 1,000개 드러냄" },
  "ach.origin_words_1000.howto": { en: "Reveal 1,000 words in Origin.", ko: "Origin에서 단어 1,000개를 드러내세요." },
  "ach.origin_words_5000.name": { en: "Every word counts!", ko: "모든 단어가 소중하다!" },
  "ach.origin_words_5000.detail": { en: "5,000 words revealed", ko: "단어 5,000개 드러냄" },
  "ach.origin_words_5000.howto": { en: "Reveal 5,000 words in Origin.", ko: "Origin에서 단어 5,000개를 드러내세요." },
  "ach.origin_first_chapter.name": { en: "Firstfruits!", ko: "첫 열매!" },
  "ach.origin_first_chapter.howto": { en: "Finish a whole chapter in Origin — reveal every hidden word in it.", ko: "Origin에서 한 장을 끝까지 드러내세요." },
  "ach.origin_letters.name": { en: "12 blessings!", ko: "12가지 복!" },
  "ach.origin_letters.howto": { en: "Finish chapters 2 and 3 in one translation in Origin — the seven letters.", ko: "Origin에서 한 번역본으로 2장과 3장을 끝내세요 — 일곱 편지예요." },
  "ach.origin_blackout.name": { en: "Hidden in my heart!", ko: "마음에 숨겼다!" },
  "ach.origin_blackout.howto": { en: "Finish a chapter in Origin with every word hidden, and recite a verse of it in Fast & Victorious with every word right.", ko: "Origin에서 모든 단어를 숨긴 채 한 장을 끝내고, 그 장의 한 구절을 빠른 승리에서 한 단어도 틀리지 않고 암송하세요." },
  "ach.origin_all_chapters.name": { en: "Rv 22:18-19!", ko: "계 22:18-19!" },
  "ach.origin_all_chapters.howto": { en: "Finish all 22 chapters in one translation in Origin, each with at least half its words hidden.", ko: "Origin에서 한 번역본으로 22장을 모두, 장마다 단어를 절반 이상 숨긴 채 끝내세요." },
  "ach.origin_second_translation.name": { en: "Another tongue!", ko: "또 다른 방언!" },
  "ach.origin_second_translation.howto": { en: "Finish a chapter in a second translation in Origin.", ko: "Origin에서 두 번째 번역본으로 한 장을 끝내세요." },
  "ach.wh_place.name": { en: "Found the place!", ko: "기록한 데를 찾았다!" },
  "ach.wh_place.howto": { en: "On Hard, find 10 different verses in a row at the first tap.", ko: "어려움에서 서로 다른 10절을 연달아 한 번에 찾으세요." },
  "ach.wh_land.name": { en: "Through all the land!", ko: "온 땅을 두루 다녔다!" },
  "ach.wh_land.howto": { en: "Find a verse in each of the 22 chapters at the first tap, each one on 2 different days.", ko: "22장 모두에서 한 절 이상을 한 번에 찾으세요. 같은 절을 서로 다른 이틀에 찾아야 해요." },
  "ach.wh_city.name": { en: "End of that chapter!", ko: "그 장 끝!" },
  "ach.wh_city.howto": { en: "Find every verse of one chapter at the first tap, each one on 2 different days.", ko: "한 장의 모든 절을 한 번에 찾으세요. 같은 절을 서로 다른 이틀에 찾아야 해요." },
  "ach.wh_all.name": { en: "Not one failed!", ko: "하나도 남음이 없다!" },
  "ach.wh_all.howto": { en: "With points, find every verse of a round of 7 or more. Not on Easy, and not with one chapter only.", ko: "점수 모으기로 7절 이상인 라운드의 모든 절을 찾으세요. 쉬움이나 한 장만 고른 라운드는 세지 않아요." },
  "ach.wh_fast.name": { en: "Read on the run!", ko: "달려가면서도 읽는다!" },
  "ach.wh_fast.howto": { en: "Find 20 different verses for 90 points or more each. Not on Easy, and not with one chapter only.", ko: "서로 다른 20절을 각각 90점 이상으로 찾으세요. 쉬움이나 한 장만 고른 라운드는 세지 않아요." },
  "ach.wh_up.name": { en: "Ever brighter!", ko: "점점 빛난다!" },
  "ach.wh_up.howto": { en: "Play alone and beat your best self 5 times, each passage once a day.", ko: "혼자 하면서 최고의 나를 5번 넘으세요. 한 본문은 하루에 한 번만 세어요." },
  "ach.rv_grit.name": { en: "True Grit!", ko: "진짜 끈기!" },
  "ach.rv_grit.howto": { en: "From memory, type every verse of three chapters in a row right on 2 different days.", ko: "이어지는 세 장의 모든 절을 기억해서 쓰세요. 절마다 서로 다른 이틀에 맞혀야 해요." },
  "ach.goal_kept.name": { en: "Kept my word!", ko: "내 말을 지켰도다!" },
  "ach.goal_kept.howto": { en: "Pass every verse of a study plan's whole passage in one mock test, with at least one whole chapter in it.", ko: "한 장 전체 이상이 든 공부 계획의 본문 전체를 한 번의 모의시험에서 모두 통과하세요." },
  /* ── relative time ── */
  "time.justNow":    { en: "just now", ko: "방금" },
  "time.minutes":    { en: "{n}m ago", ko: "{n}분 전" },
  "time.hours":      { en: "{n}h ago", ko: "{n}시간 전" },
  "time.days":       { en: "{n}d ago", ko: "{n}일 전" },
  "time.weeks":      { en: "{n}w ago", ko: "{n}주 전" },
  "time.months":     { en: "{n}mo ago", ko: "{n}개월 전" },
  /* ── friend requests ── */
  // Sharing yourself with a friend, and the page their link opens (friend-link.js, add.html)
  "fl.share":        { en: "Share", ko: "공유" },
  "fl.title":        { en: "Share with a friend", ko: "친구에게 공유" },
  "fl.shareLink":    { en: "Share link", ko: "링크 공유" },
  "fl.copyLink":     { en: "Copy link", ko: "링크 복사" },
  "fl.copyCode":     { en: "Copy code", ko: "코드 복사" },
  "fl.copied":       { en: "Copied", ko: "복사했어요" },
  "fl.linkCopied":   { en: "Paste it into a message to your friend.", ko: "친구에게 보낼 메시지에 붙여 넣으세요." },
  "fl.codeCopied":   { en: "Your friend types it in on their Friends page.", ko: "친구가 친구 페이지에서 이 코드를 입력하면 돼요." },
  "fl.or":           { en: "or give them your code", ko: "또는 코드 알려 주기" },
  "fl.youDecide":    { en: "You accept each request yourself.", ko: "요청은 하나하나 직접 수락해요." },
  "fl.message":      { en: "Add me as a friend on 13 Pages!", ko: "13 Pages에서 나를 친구로 추가해 주세요!" },
  "fl.new":          { en: "Get a new link and code", ko: "새 링크와 코드 받기" },
  "fl.newAsk":       { en: "Get a new link and code?", ko: "새 링크와 코드를 받을까요?" },
  "fl.newWhy":       { en: "The old ones stop working. The friends you have stay.", ko: "예전 링크와 코드는 더 이상 쓸 수 없어요. 지금 친구는 그대로예요." },
  "fl.newYes":       { en: "Get new ones", ko: "새로 받기" },
  "fl.newBusy":      { en: "One moment…", ko: "잠시만요…" },
  "fl.newDone":      { en: "This is your new link and code.", ko: "새 링크와 코드예요." },
  "fl.newFailed":    { en: "That didn't work just then. The old link still works.", ko: "지금은 바꾸지 못했어요. 예전 링크를 그대로 쓸 수 있어요." },
  "add.title":       { en: "Add a friend", ko: "친구 추가" },
  "add.invitedH":    { en: "A friend invited you", ko: "친구가 초대했어요" },
  "add.invitedSub":  { en: "Make a free account, and you can add them right after.", ko: "무료 계정을 만들면 바로 친구로 추가할 수 있어요." },
  "add.guestNote":   { en: "Your name and character come along.", ko: "지금 쓰는 이름과 캐릭터는 그대로 가져가요." },
  "add.look":        { en: "Look around first", ko: "먼저 둘러보기" },
  "add.askH":        { en: "Add {name} as a friend?", ko: "{name}님을 친구로 추가할까요?" },
  "add.askSub":      { en: "{name} will see your request and can accept it.", ko: "요청을 보내면 {name}님이 수락해요." },
  "add.btn":         { en: "Add friend", ko: "친구 추가" },
  "add.inH":         { en: "{name} asked you too", ko: "{name}님도 친구 요청을 보냈어요" },
  "add.inSub":       { en: "One tap, and you're friends.", ko: "한 번만 누르면 친구가 돼요." },
  "add.outH":        { en: "Request sent to {name}", ko: "{name}님에게 요청을 보냈어요" },
  "add.outSub":      { en: "{name} can accept it any time. Then you're friends.", ko: "{name}님이 수락하면 친구가 돼요." },
  "add.friendsH":    { en: "You and {name} are friends", ko: "{name}님과 친구예요" },
  "add.friendsSub":  { en: "Study and play together any time.", ko: "언제든 함께 공부하고 플레이하세요." },
  "add.toFriends":   { en: "See your friends", ko: "내 친구 보기" },
  "add.selfH":       { en: "This is your own link", ko: "내 링크예요" },
  "add.selfSub":     { en: "Send it to a friend, and they can add you here.", ko: "친구에게 보내면 여기서 나를 추가할 수 있어요." },
  "add.goneH":       { en: "This link doesn't work any more", ko: "더 이상 쓸 수 없는 링크예요" },
  "add.goneSub":     { en: "Ask your friend for a new one.", ko: "친구에게 새 링크를 받아 주세요." },
  "add.awayH":       { en: "We can't look up your friend right now", ko: "지금은 친구를 찾을 수 없어요" },
  "add.awaySub":     { en: "The invite is still good. Check your connection and look again.", ko: "초대는 그대로 있어요. 연결을 확인하고 다시 찾아 주세요." },
  "add.again":       { en: "Look again", ko: "다시 찾기" },
  "add.slow":        { en: "Still sending. Keep this page open.", ko: "아직 보내는 중이에요. 이 페이지를 열어 두세요." },
  "add.bar":         { en: "A friend invited you. You can add them as soon as you're in.", ko: "친구가 초대했어요. 로그인하면 바로 추가할 수 있어요." },
  "add.meet":        { en: "Add the friend who invited you", ko: "나를 초대한 친구 추가하기" },
  "fr.showAll":      { en: "Show all {n}", ko: "{n}개 모두 보기" },
  "fr.declineAll":   { en: "Decline all", ko: "모두 거절" },
  "fr.declineAllQ":  { en: "Decline all {n} requests? Nobody is told.", ko: "요청 {n}개를 모두 거절할까요? 상대에게는 알리지 않아요.", one: "Decline {n} request? Nobody is told." },
  "fr.manyNote":     { en: "Too many? Get a new link under Share, and the old one stops working.", ko: "너무 많나요? 공유에서 새 링크를 받으면 예전 링크는 더 이상 쓸 수 없어요." },
  "fp.options":      { en: "Options for {name}", ko: "{name}님 옵션" },
  "block.do":        { en: "Block", ko: "차단" },
  "block.undo":      { en: "Unblock", ko: "차단 해제" },
  "block.note":      { en: "· blocked", ko: "· 차단함" },
  "block.ask":       { en: "Block {name}?", ko: "{name}님을 차단할까요?" },
  "block.why":       { en: "You won't see friend requests or invites from them. They aren't told. You can undo this in Settings.", ko: "이 사람의 친구 요청과 초대가 보이지 않아요. 상대에게는 알리지 않아요. 설정에서 언제든 해제할 수 있어요." },
  "block.whyFriend": { en: "You'll stop being friends, and you won't see friend requests or invites from them. They aren't told. You can undo the block in Settings.", ko: "친구가 끊기고, 이 사람의 친구 요청과 초대가 보이지 않아요. 상대에게는 알리지 않아요. 차단은 설정에서 언제든 해제할 수 있어요." },
  "block.is":        { en: "You blocked {name}.", ko: "{name}님을 차단했어요." },
  "block.done":      { en: "{name} is blocked. You can undo it in Settings.", ko: "{name}님을 차단했어요. 설정에서 해제할 수 있어요." },
  "block.undone":    { en: "{name} is no longer blocked.", ko: "{name}님의 차단을 해제했어요." },
  "block.first":     { en: "You blocked {name}. Unblock them in Settings first.", ko: "차단한 사람이에요. 설정에서 {name}님의 차단을 먼저 해제하세요." },
  "block.failed":    { en: "That didn't work just then. Please check your connection and try again.", ko: "지금은 하지 못했어요. 연결을 확인하고 다시 시도해 주세요." },
  "set.blockedT":    { en: "Blocked people", ko: "차단한 사람" },
  "set.blockedSub":  { en: "You don't see friend requests or invites from them.", ko: "이 사람들의 친구 요청과 초대는 보이지 않아요." },
  "add.blockedH":    { en: "You blocked {name}", ko: "{name}님을 차단했어요" },
  "add.blockedSub":  { en: "Unblock them to add them as a friend.", ko: "친구로 추가하려면 차단을 해제하세요." },
  "fr.friendsNote":  { en: "· friends ✓", ko: "· 친구 ✓" },
  "fr.requestedYou": { en: "Requested you — ", ko: "나에게 요청함 — " },
  "fr.accept":       { en: "Accept", ko: "수락" },
  "fr.decline":      { en: "Decline", ko: "거절" },
  "fr.requestSent":  { en: "Request sent", ko: "요청 보냄" },
  "fr.sending":      { en: "Sending…", ko: "보내는 중…" },
  "fr.sendRequest":  { en: "Send request", ko: "요청 보내기" },
  "fr.requestGone":  { en: "That request isn't there any more.", ko: "그 요청은 더 이상 없어요." },
  "fr.nowFriends":   { en: "You and {name} are now friends.", ko: "{name}님과 친구가 됐어요." },
  "fr.acceptFailed": { en: "That request couldn't be accepted just then. Please try again.", ko: "요청을 수락하지 못했어요. 다시 시도해 주세요." },
  "fr.cancelSent":   { en: "Cancel request", ko: "요청 취소" },   // v2.54.1: was missing, so the button showed its key
  "fr.cancelled":    { en: "Friend request to {name} cancelled.", ko: "{name}님에게 보낸 친구 요청을 취소했어요." },
  "fr.cancelFailed": { en: "That request couldn't be cancelled just then. Please try again.", ko: "요청을 취소하지 못했어요. 다시 시도해 주세요." },
  "fr.signInFirst":  { en: "Sign in first, then you can send friend requests.", ko: "먼저 로그인하면 친구 요청을 보낼 수 있어요." },
  "fr.enterCode":    { en: "Please enter a six-character friend code.", ko: "여섯 글자 친구 코드를 입력해 주세요." },
  "fr.ownCode":      { en: "That's your own friend code — give it to a friend so they can add you.", ko: "내 친구 코드예요 — 친구에게 주면 나를 추가할 수 있어요." },
  "fr.codeNotFound": { en: "That friend code wasn't found. Check the code and try again.", ko: "그 친구 코드를 찾을 수 없어요. 코드를 확인하고 다시 시도해 주세요." },
  "fr.alreadyFriends": { en: "You're already friends with them. ✓", ko: "이미 친구예요. ✓" },
  "fr.stillWaiting": { en: "Your request to {name} is still waiting — you can cancel it below.", ko: "{name}님에게 보낸 요청이 아직 대기 중이에요 — 아래에서 취소할 수 있어요." },
  "fr.sent":         { en: "Friend request sent to {name} — they'll show up here once they accept.", ko: "{name}님에게 친구 요청을 보냈어요 — 수락하면 여기에 나타나요." },
  "fr.sendFailed":   { en: "That request couldn't be sent just then. Please check your connection and try again.", ko: "요청을 보내지 못했어요. 연결을 확인하고 다시 시도해 주세요." },
  "fr.removeFailedShort": { en: "That friend couldn't be removed just then.", ko: "그 친구를 삭제하지 못했어요." },
  "fr.removed":      { en: "{name} removed from your friends.", ko: "{name}님을 친구에서 삭제했어요." },
  "fr.removeFailed": { en: "That friend couldn't be removed just then. Please check your connection and try again.", ko: "그 친구를 삭제하지 못했어요. 연결을 확인하고 다시 시도해 주세요." },
  /* ── device notifications ── */
  "notify.aFriend":  { en: "A friend", ko: "친구" },
  "notify.someone":  { en: "Someone", ko: "누군가" },
  "notify.requestBody": { en: "Sent you a friend request", ko: "친구 요청을 보냈어요" },
  "notify.manyRequests": { en: "{n} friend requests are waiting", ko: "친구 요청 {n}개가 기다리고 있어요" },
  "notify.inviteBody": { en: "Invited you to a game of {game}", ko: "{game} 게임에 초대했어요" },
  "banner.invited":    { en: "{name} invited you to a game of {game}", ko: "{name}님이 {game} 게임에 초대했어요" },
  "banner.join":       { en: "Join", ko: "참가" },
  "banner.dismiss":    { en: "Dismiss", ko: "닫기" },
  "banner.more":       { en: "{n} more waiting — see all invites", ko: "{n}개 더 대기 중 — 모든 초대 보기" },
  "banner.ended":      { en: "That game has ended", ko: "그 게임은 종료됐어요" },
  /* ── game invites ── */
  "invite.fromFallback": { en: "A friend", ko: "친구" },
  /* v2.23.0: the lobby's sent-invite lines (audit finding 3) */
  "invite.waitingFor":   { en: "Waiting for {name}", ko: "{name}님을 기다리고 있어요" },
  "invite.cancelInvite": { en: "Cancel invite", ko: "초대 취소" },
  /* ── accounts ── */
  "acct.addNotReady": { en: "Couldn't get a free spot ready for another account on this device. Check your connection and try again.", ko: "이 기기에서 새 계정을 위한 빈 자리를 준비하지 못했어요. 연결을 확인하고 다시 시도해 주세요." },
  "acct.maxReached": { en: "This device already has {n} accounts — remove one before adding another.", ko: "이 기기에는 이미 계정이 {n}개 있어요 — 추가하려면 하나를 먼저 제거해 주세요." },
  "del.signInFirst": { en: "You need to be signed in to delete an account.", ko: "계정을 삭제하려면 로그인해야 해요." },
  "del.typeDelete":  { en: "Type DELETE to confirm first.", ko: "먼저 확인을 위해 DELETE라고 입력해 주세요." },
  "common.offlineNow": { en: "You're offline, so nothing was changed. Try again when you're back online.", ko: "오프라인이라 아무것도 바뀌지 않았어요. 다시 연결되면 해 주세요." },
  "del.notNow":      { en: "That didn't work just now, and nothing was deleted. Please try again.", ko: "지금은 할 수 없었고, 아무것도 삭제되지 않았어요. 다시 시도해 주세요." },
  "del.reauth":      { en: "For safety, Firebase needs a fresh sign-in before deleting. Sign out, sign in again, then delete straight away.", ko: "안전을 위해 삭제 전에 새 로그인이 필요해요. 로그아웃했다가 다시 로그인한 뒤 바로 삭제해 주세요." },
  "del.failed":      { en: "The account couldn't be fully deleted just then ({err}). Some data may already have been removed.", ko: "계정을 완전히 삭제하지 못했어요 ({err}). 일부 데이터는 이미 지워졌을 수 있어요." },
  "del.done":        { en: "Account deleted.", ko: "계정을 삭제했어요." },
  "google.limit":    { en: "Many people on this network have just signed in, so Google sign-in is paused for a while. Switch between Wi-Fi and mobile data and try again, or use your email and a password.", ko: "이 네트워크에서 방금 많은 분이 로그인해서 Google 로그인이 잠시 멈췄어요. 와이파이와 모바일 데이터를 바꿔서 다시 시도하거나, 이메일과 비밀번호로 들어와 주세요." },
  "google.inApp":   { en: "Google doesn't allow signing in from inside another app, like KakaoTalk or Instagram. Open this page in Safari or Chrome, or use your email and a password.", ko: "Google은 카카오톡이나 인스타그램 같은 앱 안에서는 로그인을 허용하지 않아요. Safari나 Chrome에서 이 페이지를 열거나, 이메일과 비밀번호를 써 주세요." },
  "google.failed":   { en: "Google sign-in didn't work just then. Please try again, or use your email and a password.", ko: "Google 로그인이 방금 실패했어요. 다시 시도하거나 이메일과 비밀번호로 들어와 주세요." },
  /* ── game title cards ── */
  "game.where.desc": { en: "You see a verse. Find its chapter, then its verse number.", ko: "말씀이 나오면 몇 장 몇 절인지 찾아보세요." },
  "game.origin.desc": { en: "Read the words of Revelation, hide them, and let them rise back to you.", ko: "계시록의 말씀을 읽고, 숨기고, 다시 떠오르게 하세요." },
  "game.showdown.desc": { en: "Recite the passage from memory — fastest and most faithful wins.", ko: "본문을 외워서 암송하세요 — 가장 빠르고 정확하게 외우는 사람이 이겨요." },
  /* v2.28.0: Stamp the Word joins the cards (the owner, 21 Dec 2026). */
  "game.stamp.desc": { en: "The verse is there — with words missing. Stamp them in and race the clock.", ko: "구절은 있지만 단어가 빠져 있어요. 단어를 찍어 넣고 시계와 겨루세요." },
  "game.impostor.desc": { en: "Everyone knows the word but the impostor(s). Give a clue, debate, and find them.", ko: "임포스터(들)만 빼고 모두 단어를 알아요. 단서를 주고, 토론하고, 찾아내세요." },
  "game.playNow":    { en: "Play now", ko: "지금 플레이" },
  "game.soon":       { en: "In development", ko: "개발 중" },
  /* ── sign-in page (index.html) ── */
  "signin.logoAlt":    { en: "13 Pages, the 1 is a dove", ko: "13 Pages, 숫자 1은 비둘기 모양" },
  "signin.addMode":    { en: "<b>Adding another account</b> — sign in with the new account below. Your current account stays signed in on this device.", ko: "<b>다른 계정 추가 중</b> — 아래에서 새 계정으로 로그인하세요. 현재 계정은 이 기기에 그대로 로그인되어 있어요." },
  "signin.addCancel":  { en: "← Cancel adding an account", ko: "← 계정 추가 취소" },
  "signin.loading":    { en: "Loading…", ko: "불러오는 중…" },
  "signin.welcomeH":   { en: "Play together — and keep your progress", ko: "함께 플레이하고, 기록은 그대로" },
  "signin.line":       { en: "A community page for sealing the Word.", ko: "말씀을 인치는 공동체" }, // the owner's words, 25 Dec 2026
  "signin.welcomeSub": { en: "Reading and reciting are free for everyone. An account simply remembers you between visits.", ko: "읽기와 암송은 누구나 무료예요. 계정은 다음에 왔을 때 나를 기억해 줄 뿐이에요." },
  "signin.benefit1":   { en: "<b>Save your stats</b> — every score, your best %, and your history", ko: "<b>내 기록 저장</b> — 모든 점수, 최고 기록 %와 플레이 내역" },
  "signin.benefit2":   { en: "<b>Your personal trackers</b> — verses memorised and words revealed, growing with you", ko: "<b>나만의 진도표</b> — 외운 구절과 드러낸 단어가 나와 함께 자라요" },
  "signin.benefit3":   { en: "<b>Keep your friends</b> — add them once, play together any time", ko: "<b>친구 유지</b> — 한 번 추가하면 언제든 함께 플레이" },
  "signin.benefit4":   { en: "<b>Your name & character</b> — recognised everywhere on 13 Pages", ko: "<b>내 이름과 캐릭터</b> — 13 Pages 어디서든 알아볼 수 있어요" },
  "signin.guest":      { en: "Continue as guest", ko: "게스트로 계속하기" },
  "signin.guestNote":  { en: "Guests play in full — just no saved stats, friends or personal trackers. You can sign in any time.", ko: "게스트도 온전히 플레이할 수 있어요 — 다만 기록, 친구, 진도표는 저장되지 않아요. 언제든 로그인할 수 있어요." },
  "signin.cementNote": { en: "Making your guest profile into an account: sign in or create your account below, and your name, character and description carry across. Your stats start fresh.", ko: "게스트 프로필을 계정으로 만드는 중이에요: 아래에서 로그인하거나 계정을 만들면 이름, 캐릭터, 설명이 그대로 이어져요. 기록은 새로 시작해요." },
  "signin.acctOff":    { en: "Accounts are unavailable right now — you can still continue as a guest.", ko: "지금은 계정을 쓸 수 없어요 — 게스트로 계속할 수 있어요." },
  "signin.acctAgain":  { en: "Load the page again", ko: "페이지 다시 불러오기" },
  "signin.signInH":    { en: "Sign in", ko: "로그인" },
  "signin.quickWay":   { en: "One tap with the Google account you already have.", ko: "이미 있는 Google 계정으로 한 번에 들어와요." },
  "signin.google":     { en: "Continue with Google", ko: "Google로 계속하기" },
  "signin.orEmail":    { en: "or use your email", ko: "또는 이메일로" },
  "signin.email":      { en: "Email", ko: "이메일" },
  "signin.continue":   { en: "Continue", ko: "계속" },
  "signin.chooseName": { en: "Choose your name", ko: "이름 정하기" },
  "signin.nameSub":    { en: "This is the name other players will see in matches, scoreboards and friends lists.", ko: "다른 플레이어가 경기, 점수판, 친구 목록에서 보게 될 이름이에요." },
  "signin.yourName":   { en: "Your name", ko: "내 이름" },
  "signin.namePh":     { en: "e.g. Grace", ko: "예: 은혜" },
  "signin.checkLen":   { en: "2–20 characters", ko: "2–20자" },
  "signin.checkChars": { en: "English or Korean letters, numbers, spaces, _ and - only", ko: "한글, 영문, 숫자, 공백, _ 와 - 만 가능" },
  "signin.checkClean": { en: "Friendly — nothing rude", ko: "친근하게 — 무례한 표현은 안 돼요" },
  "signin.checkUnique": { en: "Not taken by another player", ko: "다른 플레이어가 쓰지 않는 이름" },
  "signin.chooseChar": { en: "Choose your character", ko: "캐릭터 고르기" },
  "signin.charSub":    { en: "Swipe to see them all. Yours goes with your name everywhere.", ko: "옆으로 밀면 모두 볼 수 있어요. 고른 캐릭터는 어디서나 이름과 함께해요." },
  "signin.addDesc":    { en: "Add a description", ko: "소개 추가하기" },
  "signin.descSub":    { en: "One short line under your name, so friends know it's you. You can skip this and add it later.", ko: "이름 아래 한 줄 소개로 친구들이 나를 알아볼 수 있게 하세요. 건너뛰고 나중에 추가해도 돼요." },
  "signin.descLabel":  { en: "Description", ko: "소개" },
  "signin.descPh":     { en: "e.g. Learning Revelation one verse at a time", ko: "예: 한 구절씩 계시록을 배우는 중" },
  "signin.seeYou":     { en: "This is how friends will see you", ko: "친구들에게 이렇게 보여요" },
  "signin.skip":       { en: "Skip for now", ko: "나중에 하기" },
  "signin.allSet":     { en: "You're all set!", ko: "준비 완료!" },
  "signin.allSetName": { en: "You're all set, {name}!", ko: "{name}님, 준비 완료!" },
  "signin.doneSubAcct": { en: "Your stats, personal trackers and friends will now be saved every time you play.", ko: "이제 플레이할 때마다 기록, 진도표, 친구가 저장돼요." },
  "signin.doneSubGuest": { en: "Your character and name are ready — jump in and play.", ko: "캐릭터와 이름이 준비됐어요 — 바로 플레이하세요." },
  "signin.friendCodeLine": { en: "Your friend code: ", ko: "내 친구 코드: " },
  "signin.doneCodeNote": { en: "Share your link or code so friends can add you.", ko: "링크나 코드를 공유하면 친구가 나를 추가할 수 있어요." },
  "signin.doneGuestNote": { en: "You're playing as a guest — this profile lives on this device only. Sign in any time to save it forever.", ko: "게스트로 플레이 중이에요 — 이 프로필은 이 기기에만 있어요. 언제든 로그인하면 영원히 저장돼요." },
  "signin.goHome":     { en: "Go to your homepage", ko: "홈으로 가기" },
  "signin.enterEmail": { en: "Please enter your email address.", ko: "이메일 주소를 입력해 주세요." },
  "signin.profileSaveFailed": { en: "Your profile couldn't be saved just then. Please check your connection and try again.", ko: "프로필을 저장하지 못했어요. 연결을 확인하고 다시 시도해 주세요." },
  "signin.googleLinked": { en: "✓ Google is now connected to your account — from here on, either way in works.", ko: "✓ Google이 계정에 연결됐어요 — 이제 어느 쪽으로 들어와도 돼요." },
  "signin.googleLinkFailed": { en: "You're signed in ✓ — Google couldn't be connected this time, but nothing is lost: you can try connecting it again from this page whenever you like.", ko: "로그인됐어요 ✓ — 이번에는 Google을 연결하지 못했지만, 잃은 것은 없어요. 이 페이지에서 언제든 다시 연결할 수 있어요." },
  "signin.googleDidntFinish": { en: "Google sign-in didn't finish. Please try again, or use your email and a password.", ko: "Google 로그인이 끝나지 않았어요. 다시 시도하거나 이메일과 비밀번호로 들어와 주세요." },
  /* ── email and password (v2.119.0) ── */
  "pw.createH":     { en: "Create your account", ko: "계정 만들기" },
  "pw.password":    { en: "Password", ko: "비밀번호" },
  "pw.hint":        { en: "At least 8 characters. A few words together are easy to remember.", ko: "8자 이상이에요. 단어 몇 개를 이어 쓰면 외우기 쉬워요." },
  "pw.show":        { en: "Show", ko: "보기" },
  "pw.hide":        { en: "Hide", ko: "숨기기" },
  "pw.create":      { en: "Create account", ko: "계정 만들기" },
  "pw.signIn":      { en: "Sign in", ko: "로그인" },
  "pw.toSignIn":    { en: "Already have an account? Sign in", ko: "이미 계정이 있나요? 로그인" },
  "pw.toCreate":    { en: "New here? Create an account", ko: "처음인가요? 계정 만들기" },
  "pw.forgot":      { en: "Forgot or never set a password?", ko: "비밀번호를 잊었거나 만든 적이 없나요?" },
  "pw.errEmpty":    { en: "Please enter your password.", ko: "비밀번호를 입력해 주세요." },
  "pw.errShort":    { en: "That password is too short. Use at least 8 characters.", ko: "비밀번호가 너무 짧아요. 8자 이상으로 정해 주세요." },
  "pw.errCommon":   { en: "That password is one of the first anybody would guess. Please choose another.", ko: "누구나 먼저 떠올릴 비밀번호예요. 다른 것으로 정해 주세요." },
  "pw.errIsEmail":  { en: "That password is too close to your email. Please choose another.", ko: "이메일과 너무 비슷한 비밀번호예요. 다른 것으로 정해 주세요." },
  "pw.errMismatch": { en: "That email and password don't go together. Check both. If you've ever used the Google button here, use it again: it may have switched off an older password. Or set a new password with the link below.", ko: "이메일과 비밀번호가 맞지 않아요. 둘 다 확인해 주세요. 여기서 Google 버튼을 쓴 적이 있다면 예전 비밀번호가 꺼졌을 수 있으니 Google 버튼으로 로그인하세요. 아래 링크로 새 비밀번호를 정해도 돼요." },
  "pw.errExists":   { en: "That email already has an account, and this isn't its password. Sign in with the right one, use the Google button, or set a new password below.", ko: "이미 계정이 있는 이메일인데, 비밀번호가 달라요. 맞는 비밀번호로 로그인하거나, Google 버튼을 쓰거나, 아래에서 새 비밀번호를 정해 주세요." },
  "pw.errManyTries": { en: "Too many tries. Wait a few minutes, or set a new password.", ko: "시도가 너무 많았어요. 몇 분 기다리거나 새 비밀번호를 정해 주세요." },
  "pw.errManyNew":  { en: "Many people on this network have just joined, so new accounts are paused for up to an hour. Switch between Wi-Fi and mobile data and try again, or go back and continue as a guest. You can make it an account later.", ko: "이 네트워크에서 방금 많은 분이 가입해서 새 계정이 길게는 한 시간쯤 멈췄어요. 와이파이와 모바일 데이터를 바꿔서 다시 시도하거나, 뒤로 가서 게스트로 계속하세요. 계정은 나중에 만들 수 있어요." },
  "pw.errManyMail": { en: "No more of these emails can go out for now. Try again tomorrow, or use the Google button if your address is a Google one.", ko: "지금은 이 이메일을 더 보낼 수 없어요. 내일 다시 시도하거나, Google 주소라면 Google 버튼을 써 주세요." },
  "pw.errManyConfirm": { en: "No more of these emails can go out for now. Nothing waits for it, so try again tomorrow.", ko: "지금은 이 이메일을 더 보낼 수 없어요. 급한 일이 아니니 내일 다시 시도해 주세요." },
  "pw.errDisabled": { en: "This account has been disabled. Please get in touch if you think that's a mistake.", ko: "비활성화된 계정이에요. 잘못된 것 같으면 문의해 주세요." },
  "pw.oldLink":     { en: "Sign-in links by email have ended. Your account is still here: use the Google button, or set a password with the link below.", ko: "이메일 로그인 링크는 이제 쓰지 않아요. 계정은 그대로 있어요. Google 버튼을 쓰거나 아래 링크로 비밀번호를 정해 주세요." },
  "pw.errNetwork":  { en: "The connection dropped. Check you're online and try again.", ko: "연결이 끊겼어요. 온라인인지 확인하고 다시 시도해 주세요." },
  "pw.errOther":    { en: "That didn't work just then. Please try again.", ko: "방금은 안 됐어요. 다시 시도해 주세요." },
  "pw.errCurrent":  { en: "That isn't your current password.", ko: "현재 비밀번호가 아니에요." },
  "pw.errPopup":    { en: "Your browser stopped the Google window. Allow pop-ups for this site and try again.", ko: "브라우저가 Google 창을 막았어요. 이 사이트의 팝업을 허용하고 다시 시도해 주세요." },
  "pw.errOtherGoogle": { en: "That's a different Google account. Choose the one you're signed in with here.", ko: "다른 Google 계정이에요. 여기에 로그인한 계정을 골라 주세요." },
  "pw.resetH":      { en: "Set a new password", ko: "새 비밀번호 정하기" },
  "pw.resetSub":    { en: "We'll email you a link to choose one. Your name, friends and progress stay as they are.", ko: "비밀번호를 정하는 링크를 이메일로 보내 드려요. 이름, 친구, 진도는 그대로예요." },
  "pw.resetBtn":    { en: "Email me the link", ko: "링크 받기" },
  "pw.resetSent":   { en: "If {email} has an account, the link is on its way. Choose your password there, then sign in here.", ko: "{email}에 계정이 있다면 링크가 곧 도착해요. 거기서 비밀번호를 정한 뒤 여기서 로그인하세요." },
  "pw.spam":        { en: "It comes from noreply@thirteen-pages-project.firebaseapp.com. Look in your spam folder too.", ko: "noreply@thirteen-pages-project.firebaseapp.com에서 보내요. 스팸함도 확인해 주세요." },
  "pw.backSignIn":  { en: "← Back to sign in", ko: "← 로그인으로 돌아가기" },
  "pw.useNew":      { en: "Sign in with your new password.", ko: "새 비밀번호로 로그인하세요." },
  "pw.linkGoogle":  { en: "{email} already has an account here. Sign in with its password once, and Google is connected to it: same name, same progress.", ko: "{email}은 이미 여기에 계정이 있어요. 그 비밀번호로 한 번 로그인하면 Google이 연결돼요. 이름도 진도도 그대로예요." },
  "pw.askH":        { en: "Is this your email?", ko: "이 이메일이 맞나요?" },
  "pw.askWhy":      { en: "You'll sign in with it. If you forget your password, the link for a new one goes there.", ko: "로그인할 때 쓰는 주소예요. 비밀번호를 잊으면 새로 정하는 링크도 이리로 가요." },
  "pw.askYes":      { en: "Yes, create my account", ko: "맞아요, 계정 만들기" },
  "pw.askNo":       { en: "No, change it", ko: "아니요, 고칠게요" },
  "pw.askMean":     { en: "Did you mean {email}?", ko: "혹시 {email}인가요?" },
  "pw.doneMail":    { en: "Next time, sign in with {email}.", ko: "다음에는 {email}로 로그인하세요." },
  "pw.confirmed":   { en: "Your email is confirmed.", ko: "이메일이 확인됐어요." },
  "pw.panelH":      { en: "Password", ko: "비밀번호" },
  "pw.panelSet":    { en: "Set a password to sign in with your email too. Google checks it's you first.", ko: "비밀번호를 정하면 이메일로도 로그인할 수 있어요. 먼저 Google이 본인인지 확인해요." },
  "pw.panelChange": { en: "Changing it signs you out on your other devices.", ko: "바꾸면 다른 기기에서는 로그아웃돼요." },
  "pw.current":     { en: "Current password", ko: "현재 비밀번호" },
  "pw.new":         { en: "New password", ko: "새 비밀번호" },
  "pw.setBtn":      { en: "Set password", ko: "비밀번호 정하기" },
  "pw.changeBtn":   { en: "Change password", ko: "비밀번호 바꾸기" },
  "pw.saved":       { en: "Saved. Use it with your email from now on.", ko: "저장했어요. 이제 이메일과 함께 쓰세요." },
  "pw.linkSent":    { en: "The link is on its way to {email}. After you've chosen a password, sign in again with it.", ko: "{email}로 링크를 보냈어요. 비밀번호를 정한 뒤 그걸로 다시 로그인하세요." },
  "pw.unconfirmed": { en: "Confirming this email keeps your password working if you ever use the Google button too.", ko: "이 이메일을 확인해 두면 나중에 Google 버튼을 써도 비밀번호를 계속 쓸 수 있어요." },
  "pw.sendConfirm": { en: "Email me a link to confirm", ko: "확인 링크 받기" },
  "pw.sendAgain":   { en: "Send it again", ko: "다시 보내기" },
  "pw.sentConfirm": { en: "Sent. Open the link in that email, then come back here.", ko: "보냈어요. 이메일의 링크를 연 뒤 여기로 돌아오세요." },
  /* ── home page (home.html) ── */
  // v2.32.0: "home.tagline" is REMOVED with the line itself —
  // The owner's call, 22 Dec 2026: with Profile and Friends on pages
  // of their own the line was no longer true, and Home doesn't
  // need it. Dead key removed with its element (the codebase's
  // dead-key discipline); the other pages' taglines (signin /
  // sd / st / imp) are separate keys and stay.
  "home.logoWord":     { en: "Home", ko: "홈" },
  "home.loading":      { en: "Loading your homepage…", ko: "홈페이지를 불러오는 중…" },
  /* v2.27.0: the shelf splits (the owner, 21 Dec 2026) — Origin
     sits alone under Study; the games sit under Games. The
     v2.22.2 umbrella key home.activitiesH retires with the
     "Activities" label it carried. */
  "home.studyH":       { en: "Study", ko: "공부" },
  "home.gamesH":       { en: "Games", ko: "게임" },
  "home.tileWhereSub": { en: "See a verse and find its place: first the chapter, then the verse number.", ko: "말씀을 보고 어디에 있는지 찾아요. 먼저 몇 장인지, 그다음 몇 절인지요." },
  "home.whereGo":      { en: "Start looking", ko: "찾아보기" },
  "home.tileOriginSub": { en: "The main part of 13 Pages: read Revelation and hide the words as you learn them.", ko: "13 Pages의 중심: 계시록을 읽고, 배우면서 단어를 숨겨 보세요." },
  "home.tileShowdownSub": { en: "Recite verses from memory — solo or in multiplayer matches with friends.", ko: "기억한 구절을 암송하세요 — 혼자서도, 친구들과 함께도." },
  "home.openOrigin":   { en: "Open Origin", ko: "Origin 열기" },
  "home.worldSub":     { en: "Walk, fly and explore with friends, and seal the Word along the way.", ko: "친구들과 걷고 날며 탐험하고, 가는 곳마다 말씀을 인쳐요." },
  "home.worldAll":     { en: "See everything", ko: "모두 보기" },
  "home.worldOne":     { en: "{name} is there now", ko: "{name}님이 지금 있어요" },
  "home.worldMany":    { en: "{n} friends are there now", ko: "친구 {n}명이 지금 있어요", one: "{n} friend is there now" },
  "home.tileImpostorSub": { en: "Everyone knows the word but the impostor(s). Give a clue, debate and find them, with bots or friends.", ko: "임포스터(들)만 단어를 몰라요. 단서를 주고 토론하며 찾아내세요. 봇이나 친구들과 함께해요." },
  "home.play":         { en: "Play", ko: "플레이" },
  "home.profileH":     { en: "Your profile", ko: "내 프로필" },
  "home.guestNote":    { en: "You're playing as a guest — this profile lives on this device only.", ko: "게스트로 플레이 중이에요 — 이 프로필은 이 기기에만 저장돼요." },
  "home.signOut":      { en: "Sign out", ko: "로그아웃" },
  "home.leaveGuest":   { en: "Leave guest mode", ko: "게스트 모드 나가기" },
  "home.settings":     { en: "Settings", ko: "설정" },
  "home.username":     { en: "Username", ko: "사용자 이름" },
  "home.yourChar":     { en: "Your character", ko: "내 캐릭터" },
  "home.descPh":       { en: "One short line under your name", ko: "이름 아래 한 줄 소개" },
  "home.saveProfile":  { en: "Save profile", ko: "프로필 저장" },
  "home.statsH":       { en: "My stats", ko: "내 기록" },
  "home.noGames":      { en: "No games recorded yet.", ko: "아직 기록된 게임이 없어요." },
  "home.noRaces":      { en: "No Fast & Victorious races yet.", ko: "아직 빠른 승리 기록이 없어요." },
  "home.statsGuestNote": { en: "Sign in to save your stats and personal trackers between visits. As a guest, this session's memorised verses are counted below your profile — just for this session.", ko: "로그인하면 기록과 진도표가 방문할 때마다 저장돼요. 게스트인 동안은 이번 세션에 외운 구절만 프로필 아래에 표시돼요." },
  "home.invitesH":     { en: "Game invites", ko: "게임 초대" },
  "home.friendsH":     { en: "Friends", ko: "친구" },
  "home.friendCode":   { en: "Add a friend by their code", ko: "친구의 코드로 추가" },
  "home.sendRequest":  { en: "Send friend request", ko: "친구 요청 보내기" },
  "home.requestsLabel": { en: "Friend requests", ko: "친구 요청" },
  "home.sentLabel":    { en: "Sent", ko: "보낸 요청" },
  // v2.32.0: the empty state's wording shortens — the code it
  // used to introduce now sits in the Friends page's own-code
  // card directly above, so the line no longer points at a code
  // that isn't under it.
  "home.noFriendsYet": { en: "No friends yet.", ko: "아직 친구가 없어요." },
  "home.shareCode":    { en: "Share your link, or add someone after a match.", ko: "링크를 공유하거나, 경기가 끝난 뒤 상대를 추가하세요." },
  "home.guestCounters": { en: "{n} verses memorised <span class=\"note\">(this session only)</span>", ko: "외운 구절 {n}개 <span class=\"note\">(이번 세션만)</span>", one: "{n} verse memorised <span class=\"note\">(this session only)</span>" },
  /* v2.54.0: there is no Edit profile button any more — the
     hint names the Edit mode switch that is on the page. */
  "home.noDescEdit":   { en: "No description yet. Tap to add one.", ko: "아직 소개가 없어요. 눌러서 추가해 보세요." },
  "home.noDesc":       { en: "No description yet", ko: "아직 소개가 없어요" },
  "home.statGames":    { en: "Games: ", ko: "게임: " },
  "home.statWins":     { en: "Wins: ", ko: "승리: " },
  "home.statBest":     { en: "Best: ", ko: "최고: " },
  "home.statAvg":      { en: "Average: ", ko: "평균: " },
  "home.statWords":    { en: "Words correct: ", ko: "맞힌 단어: " },
  "home.historyWords": { en: " words", ko: " 단어" },
  "home.removeQ":      { en: "Remove {name}? You'll both disappear from each other's lists.", ko: "{name}님을 삭제할까요? 서로의 목록에서 사라져요." },
  "home.remove":       { en: "Remove", ko: "삭제" },
  "home.friendOptions": { en: "Friend options", ko: "친구 옵션" },
  "fr.cheer": { en: "Encourage", ko: "응원하기" },
  "fp.visit": { en: "Visit their garage", ko: "차고에 놀러 가기" },
  "home.inviteToGame": { en: "Invite to a game", ko: "게임에 초대" },
  "home.viewProfile":  { en: "View profile", ko: "프로필 보기" },
  "home.removeFriend": { en: "Remove friend", ko: "친구 삭제" },
  "home.pickShowdown": { en: "Fast & Victorious", ko: "빠른 승리" },
  "home.pickImpostor": { en: "Impostor", ko: "임포스터" },
  /* v2.28.0: the chooser offers Stamp the Word beside Fast & Victorious. */
  "home.pickStamp":    { en: "Stamp the Word", ko: "말씀 도장" },
  "home.tileStampSub": { en: "Verses with words missing — stamp them in against the clock, solo or with friends.", ko: "단어가 빠진 구절 — 시계와 겨루며 단어를 찍어 넣으세요. 혼자서도, 친구들과 함께도." },
  "home.requestsCount": { en: "Friend requests · {n}", ko: "친구 요청 · {n}" },
  "home.sentCount":    { en: "Sent · {n}", ko: "보낸 요청 · {n}" },
  "home.onlineCount":  { en: "Online · {n}", ko: "온라인 · {n}" },
  "home.offlineCount": { en: "Offline · {n}", ko: "오프라인 · {n}" },
  "home.noneOnline":   { en: "No friends online right now.", ko: "지금 온라인인 친구가 없어요." },
  "home.allOnline":    { en: "Everyone is online", ko: "모두 온라인이에요" },
  "home.inviteNote":   { en: "Invite {name} to a game — a lobby opens with you as host, and they see the invite on any page.", ko: "{name}님을 게임에 초대하세요 — 내가 호스트인 로비가 열리고, 친구는 어느 페이지에서든 초대를 볼 수 있어요." },
  "home.invitedYou":   { en: "<b>{from}</b> invited you to a 13 Pages {game} room", ko: "<b>{from}</b>님이 13 Pages {game} 방에 초대했어요" },
  "home.roomCodeLine": { en: "Room code: ", ko: "방 코드: " },
  "home.join":         { en: "Join", ko: "참가" },
  "home.dismiss":      { en: "Dismiss", ko: "닫기" },
  "home.inviteDismissed": { en: "Invite dismissed.", ko: "초대를 닫았어요." },
  "home.availTaken":   { en: "✗ That username is taken — please choose another.", ko: "✗ 이미 쓰이고 있는 이름이에요 — 다른 이름을 정해 주세요." },
  "home.availOk":      { en: "✓ That name is available.", ko: "✓ 쓸 수 있는 이름이에요." },
  "home.availOwn":     { en: "✓ That's your current name.", ko: "✓ 지금 내 이름이에요." },
  "home.profileSaved": { en: "Profile saved.", ko: "프로필을 저장했어요." },
  "home.fpAria":       { en: "Friend profile", ko: "친구 프로필" },
  "home.friendsGuestNote": { en: "Sign in to add friends, see who's online and invite them to a game.", ko: "로그인하면 친구를 추가하고, 누가 온라인인지 보고, 게임에 초대할 수 있어요." },
  /* ── friends + profile pages (v2.32.0) ──
     The Friends surface and the profile/stats blocks moved off
     Home onto pages of their own; most of their strings keep
     their home.* keys above (the table's names are not UI), and
     only the genuinely new furniture gets keys here. */
  /* v2.59.1 (the owner, 23 Dec 2026): friends.tagline removed with the page subtitle, as Profile's was in v2.56.8. */
  "friends.loading":   { en: "Loading your friends…", ko: "친구를 불러오는 중…" },
  "friends.searchPh":  { en: "Search friends", ko: "친구 검색" },
  "friends.noMatch":   { en: "No friends match your search.", ko: "검색과 일치하는 친구가 없어요." },
  "square.title":      { en: "13 Universe", ko: "13 유니버스" },
  "house.title":       { en: "My house", ko: "내 집" },
  "house.guests":      { en: "Invite friends over", ko: "친구 초대하기" },
  "house.loading":     { en: "Opening the door…", ko: "문을 여는 중…" },
  "profile.title":     { en: "My profile", ko: "내 프로필" },
  "profile.editMode":  { en: "Edit mode", ko: "편집 모드" },
  /* v2.56.8 (the owner, 23 Dec 2026): profile.tagline removed — "I don't think we need this line". */
  "profile.loading":   { en: "Loading your profile…", ko: "프로필을 불러오는 중…" },
  /* v2.54.0 (the owner, 23 Dec 2026): Edit mode edits the card in
     place; the tracker switches live in Settings only. */
  "profile.editHint":  { en: "Change any part of your card, then save.", ko: "카드에서 바꾸고 싶은 부분을 고친 뒤 저장하세요." },
  "profile.tapName":  { en: "{name}. Edit your name", ko: "{name}. 이름 바꾸기" },
  "profile.tapDesc":  { en: "{text}. Edit your description", ko: "{text}. 소개 바꾸기" },
  "profile.changeChar": { en: "Change character or eyes", ko: "캐릭터나 눈 바꾸기" },
  "profile.closeChar": { en: "Hide characters", ko: "캐릭터 숨기기" },
  "profile.trackerLink": { en: "Choose who can see these in Settings", ko: "이 기록의 공개 범위는 설정에서 고르세요" },
  /* v2.41.0 (Wave 4d — the owner's testing note #22 sidenote):
     a guest cements their identity into a proper account.
     Only the identity carries — the account starts fresh.
     Korean is Muse's draft, as everywhere. */
  "profile.cementH":   { en: "Make this a proper account", ko: "정식 계정으로 만들기" },
  "profile.cementNote": { en: "Keep this name, character and description as a real account, so your future stats, personal trackers and friends are saved. Your guest session's numbers stay behind — a proper account starts fresh.", ko: "이 이름, 캐릭터, 설명을 정식 계정으로 지켜서 앞으로의 기록, 개인 진도표, 친구를 저장하세요. 게스트 세션의 숫자는 따라가지 않아요 — 정식 계정은 새로 시작해요." },
  "profile.cementBtn": { en: "Continue to sign in", ko: "로그인하러 가기" },
  /* the Send button of the games' lobby chats */
  "msg.send":          { en: "Send", ko: "보내기" },
  "status.section":    { en: "Status", ko: "상태" },
  /* v2.79.0: friends online (Home row + top-bar count) */
  "fo.title":          { en: "Friends online", ko: "온라인 친구" },
  "fo.none":           { en: "None of your friends are online right now. Invite one to study or play together.", ko: "지금 온라인인 친구가 없어요. 친구를 초대해 함께 공부하거나 게임해 보세요." },
  "fo.noFriends":      { en: "Add a friend to see when they're online and study together.", ko: "친구를 추가하면 언제 온라인인지 보이고 함께 공부할 수 있어요." },
  "fo.invite":         { en: "Invite a friend", ko: "친구 초대하기" },
  "fo.addFriend":      { en: "Add a friend", ko: "친구 추가" },
  "fo.all":            { en: "All friends", ko: "모든 친구" },
  "fo.btnLabel":       { en: "Friends online: {n}", ko: "온라인 친구: {n}명" },
  /* ── settings page (settings.html) ── */
  "set.title":         { en: "Settings", ko: "설정" },
  "set.savedNote":     { en: "Every change saves by itself: to your account when you're signed in, so it follows you to any device. As a guest it stays on this device.", ko: "바꾸면 바로 저장돼요. 로그인하면 계정에 저장되어 어느 기기에서나 따라다니고, 게스트면 이 기기에만 있어요." },
  /* v2.59.1 (the owner, 23 Dec 2026): set.tagline removed with the page subtitle, as Profile's was in v2.56.8. */
  "set.appearanceH":   { en: "Appearance", ko: "화면" },
  "set.themeNote": { en: "The look of every page. Auto follows your device.", ko: "모든 페이지의 모습이에요. 자동은 기기 설정을 따라요." },
  "set.langNote": { en: "Buttons, menus and messages. The Bible version is picked in Origin and in each game.", ko: "버튼, 메뉴, 메시지의 언어예요. 성경 역본은 Origin과 각 게임에서 골라요." },
  "set.themeSaved":    { en: "Theme saved — {name} it is, on every page.", ko: "테마를 저장했어요 — 모든 페이지가 {name} 모드예요." },
  "set.langSaved":     { en: "Language saved — {name} it is, on every page.", ko: "언어를 저장했어요 — 모든 페이지가 {name}로 표시돼요." },
  "set.musicH":        { en: "Music", ko: "음악" },
  "set.musicNote": { en: "Each game and My house have their own music, and Origin has none. Tap one to choose something else for it.", ko: "게임마다, 그리고 내 집에도 고유의 음악이 있고, Origin에는 없어요. 하나를 눌러 다른 곡으로 바꿔 보세요." },
  "set.volume":        { en: "Volume", ko: "음량" },
  "set.musicOnOff":    { en: "Music on/off", ko: "음악 켜기/끄기" },
  "set.musicOnOffSub": { en: "Turn all background music off, in the games, in Origin and in My house.", ko: "게임과 Origin, 내 집의 배경 음악을 모두 꺼요." },
  // The voices: asked for by the plan they were made on, at the foot of every page that
  // plays one. The rest are at the foot of Settings. The music: CC BY 4.0. The Bibles: whose text it is (no "used by permission": none was given).
  "credit.title":      { en: "Credits", ko: "출처" },
  "credit.voiced":     { en: "Voiced by elevenlabs.io", ko: "음성: elevenlabs.io" },
  "credit.music": {
    en: "Music: “Pixelland”, “Bit Quest”, “Fluffing a Duck”, “Bit Shift”, “Kawai Kitsune” and “Blip Stream” by Kevin MacLeod (<a href=\"https://incompetech.com\" target=\"_blank\" rel=\"noopener\">incompetech.com</a>), licensed under <a href=\"https://creativecommons.org/licenses/by/4.0/\" target=\"_blank\" rel=\"noopener\">Creative Commons: By Attribution 4.0</a>",
    ko: "음악: “Pixelland”, “Bit Quest”, “Fluffing a Duck”, “Bit Shift”, “Kawai Kitsune”, “Blip Stream”, Kevin MacLeod (<a href=\"https://incompetech.com\" target=\"_blank\" rel=\"noopener\">incompetech.com</a>), 이용 허락: <a href=\"https://creativecommons.org/licenses/by/4.0/\" target=\"_blank\" rel=\"noopener\">크리에이티브 커먼즈 저작자표시 4.0</a>" },
  "credit.bible":      { en: "Bible text: Holy Bible, New International Version®, NIV® © 1973, 1978, 1984, 2011 Biblica, Inc.® · 성경전서 개역한글판, Korean Bible Society", ko: "성경 본문: 성경전서 개역한글판, 대한성서공회 · Holy Bible, New International Version®, NIV® © 1973, 1978, 1984, 2011 Biblica, Inc.®" },
  "credit.art":        { en: "Partial artwork created with Grok", ko: "일부 그림은 Grok으로 제작" },
  "set.sfxH":          { en: "Sound effects", ko: "효과음" },
  "set.sfxNote": { en: "Taps, the countdown, right and wrong words, results. Separate from the music.", ko: "탭, 카운트다운, 맞고 틀린 단어, 결과 소리예요. 음악과는 따로예요." },
  "set.sfxVolume":     { en: "Effects volume", ko: "효과음 볼륨" },
  "set.sfxOnOff":      { en: "Sound effects on/off", ko: "효과음 켜기/끄기" },
  "set.voiceOnOff":    { en: "Voices on/off", ko: "목소리 켜기/끄기" },
  "set.voiceOnOffSub": { en: "Everyone who speaks: people in 13 Universe, the race’s “3, 2, 1, Go!” and Impostor’s narrator. Their words are on the screen too.", ko: "말하는 목소리예요. 13 유니버스 사람들, 경주의 “3, 2, 1, 시작!”, 임포스터의 해설이에요. 하는 말은 화면에도 나와요." },
  "set.sfxOnOffSub":   { en: "Turn every sound effect off, everywhere in the game.", ko: "게임 전체의 효과음을 꺼요." },
  "set.stop":          { en: "Stop", ko: "정지" },
  "set.preview":       { en: "Preview", ko: "미리 듣기" },
  "set.yours": { en: "♪ Selected", ko: "♪ 선택됨" },
  "set.use":           { en: "Use", ko: "사용" },
  "set.musicFor":      { en: "Which activity", ko: "어디에서 들을까요" },
  "set.ownMusic":      { en: "The game's own music", ko: "이 게임의 고유 음악" },
  "set.ownMusicHouse": { en: "My house's own music", ko: "내 집만의 음악" },
  "set.ownMusicWorld": { en: "13 Universe's own music", ko: "13 유니버스만의 음악" },
  "set.noMusic":       { en: "No music", ko: "음악 없음" },
  "set.noMusicSub":    { en: "Origin stays quiet", ko: "Origin은 조용해요" },
  "set.showLess":      { en: "Show less", ko: "접기" },
  "set.showAllMusic":  { en: "Show all music", ko: "모든 음악 보기" },
  "set.trackSaved": { en: "Saved. {place}: {title}.", ko: "저장했어요. {place}: {title}." },
  "set.musicOn":       { en: "Music on.", ko: "음악을 켰어요." },
  "set.musicOff": { en: "Music off. Games and Origin stay silent for you.", ko: "음악을 껐어요. 게임과 Origin이 조용해요." },
  /* v2.250.0: the picture behind each game, 3D as the prize (backdrop.js) */
  "bd.h": { en: "Backgrounds", ko: "배경" },
  "bd.note": { en: "The picture behind each game, on your screen only. Earn 5 of a game's achievements to unlock its 3D one. Tap a picture to see it bigger.", ko: "게임마다 뒤에 보이는 그림이에요. 내 화면에만 보여요. 한 게임의 업적을 5개 얻으면 그 게임의 3D 배경이 열려요. 그림을 누르면 크게 볼 수 있어요." },
  "bd.see": { en: "See {game}, {look} bigger", ko: "{game}, {look} 크게 보기" },
  "bd.viewPic": { en: "Picture", ko: "그림" },
  "bd.viewGame": { en: "In the game", ko: "게임 화면" },
  "bd.useThis": { en: "Use this one", ko: "이걸로 사용하기" },
  "row.left": { en: "Show more on the left", ko: "왼쪽 더 보기" },   // a row of tiles that goes on (row.js)
  "row.right": { en: "Show more on the right", ko: "오른쪽 더 보기" },
  "bd.prev": { en: "Previous picture", ko: "이전 그림" },
  "bd.next": { en: "Next picture", ko: "다음 그림" },
  "bd.left": { en: "{n} more achievements to go", ko: "업적 {n}개를 더 얻으면 열려요" },
  "bd.leftOne": { en: "One more achievement to go", ko: "업적 하나만 더 얻으면 열려요" },
  "bd.seeLeft": { en: "See what's left to earn", ko: "남은 업적 보기" },
  "bd.on": { en: "Selected", ko: "선택됨" },
  "bd.progress": { en: "{n} of {of} achievements", ko: "업적 {of}개 중 {n}개" },
  "bd.progressIn": { en: "{n} of {of} achievements in {game}.", ko: "{game} 업적 {of}개 중 {n}개." },
  "bd.how": { en: "See what's left to earn.", ko: "남은 업적 보기." },
  "bd.guest": { en: "Sign in to earn achievements", ko: "로그인하면 업적을 얻을 수 있어요" },
  "bd.saved": { en: "Saved. {game}: {look} background.", ko: "저장했어요. {game}: {look} 배경." },
  "bd.oneT": { en: "3D background unlocked!", ko: "3D 배경이 열렸어요!" },
  "bd.manyT": { en: "3D backgrounds unlocked!", ko: "3D 배경이 열렸어요!" },
  "bd.oneD": { en: "You have {n} achievements in {game}.", ko: "{game} 업적을 {n}개 얻었어요." },
  "bd.manyD": { en: "Earned with your achievements in {games}.", ko: "{games} 업적으로 얻었어요." },
  "bd.and": { en: "and", ko: "그리고" },
  "bd.useNow": { en: "Use it now", ko: "지금 사용하기" },
  "bd.useAll": { en: "Use them now", ko: "모두 사용하기" },
  "bd.later": { en: "Keep 2D", ko: "2D로 둘게요" },
  "bd.where": { en: "You can switch any time in Settings.", ko: "설정에서 언제든 바꿀 수 있어요." },
  "bd.prize": { en: "{n} of {of} for the 3D background", ko: "3D 배경까지 {of}개 중 {n}개" },
  "bd.prizeOpen": { en: "3D background unlocked. Use it", ko: "3D 배경이 열렸어요. 사용하기" },
  "bd.prizeOn": { en: "3D background in use", ko: "3D 배경 사용 중" },
  "set.privacyH":      { en: "Personal trackers", ko: "개인 진도표" },
  "set.privacyNote":   { en: "Choose which of your personal trackers friends can see on your profile — each one separately. Your game stats and match history are never shown to friends. Off means only you can see that tracker.", ko: "내 프로필에서 친구가 볼 수 있는 개인 진도표를 각각 고르세요. 게임 기록과 경기 내역은 친구에게 절대 보이지 않아요. 끄면 그 진도표는 나만 볼 수 있어요." },
  "set.versesT":       { en: "Verses memorised", ko: "외운 구절" },
  "set.versesSub":     { en: "Friends can see how many verses you've memorised.", ko: "친구가 내가 외운 구절 수를 볼 수 있어요." },
  "set.wordsT":        { en: "Words revealed", ko: "드러낸 단어" },
  "set.wordsSub":      { en: "Friends can see how many words you've revealed in 13 Pages Origin.", ko: "친구가 13 Pages Origin에서 내가 드러낸 단어 수를 볼 수 있어요." },
  "set.achT":          { en: "Achievements", ko: "업적" },
  "set.achSub":        { en: "Friends can see your achievements on your profile.", ko: "친구가 내 프로필에서 업적을 볼 수 있어요." },
  "set.shown":         { en: "shown", ko: "보임" },
  "set.hiddenW":       { en: "hidden", ko: "숨김" },
  "set.trackersSaved": { en: "Saved — verses {verses}, words {words}.", ko: "저장했어요 — 구절 {verses}, 단어 {words}." },
  "set.saveFailed":    { en: "That couldn't be saved just then. Please check your connection and try again.", ko: "방금 저장하지 못했어요. 연결을 확인하고 다시 시도해 주세요." },
  "set.achShown":      { en: "Saved — friends can see your achievements.", ko: "저장했어요 — 친구가 내 업적을 볼 수 있어요." },
  "set.achHidden":     { en: "Saved — your achievements are hidden from friends. You always see your own.", ko: "저장했어요 — 업적이 친구에게 숨겨져요. 내 업적은 항상 내가 볼 수 있어요." },
  "set.statusT":       { en: "Online status", ko: "온라인 상태" },
  "set.statusSub":     { en: "Choose how friends see you.", ko: "친구에게 어떻게 보일지 골라요." },
  /* v2.205.0: 13 Pages on the home screen (homescreen.js) */
  "set.hsH": { en: "On your phone", ko: "휴대폰에서" },
  "set.hsT": { en: "Add to Home Screen", ko: "홈 화면에 추가" },
  "set.hsi.note": { en: "Choose your icon before you add it. One that's already on your home screen may stay as it is.", ko: "추가하기 전에 아이콘을 고르세요. 이미 홈 화면에 있는 아이콘은 그대로일 수 있어요." },
  "set.hsi.noteAdded": { en: "The icon on your home screen may stay as it is. Your choice counts the next time you add 13 Pages.", ko: "홈 화면에 있는 아이콘은 그대로일 수 있어요. 고른 아이콘은 다음에 13 Pages를 추가할 때 쓰여요." },
  "set.hsi.which": { en: "App icon", ko: "앱 아이콘" },
  "set.hsi.line-black": { en: "Line dove, black", ko: "선으로 그린 비둘기, 검은색" },
  "set.hsi.line-blue": { en: "Line dove, blue", ko: "선으로 그린 비둘기, 파란색" },
  "set.hsi.solid-black": { en: "Solid dove, black", ko: "꽉 찬 비둘기, 검은색" },
  "set.hsi.solid-blue": { en: "Solid dove, blue", ko: "꽉 찬 비둘기, 파란색" },
  "set.hs.add": { en: "Add", ko: "추가" },
  "set.hs.show": { en: "Show me how", ko: "방법 보기" },
  "set.hs.hide": { en: "Hide steps", ko: "방법 닫기" },
  "set.hs.done": { en: "Added", ko: "추가됨" },
  "set.hs.readyWhy": { en: "Opens from its own icon, like an app, without the browser's bars.", ko: "아이콘을 누르면 브라우저 주소창 없이 앱처럼 열려요." },
  "set.hs.androidWhy": { en: "Opens from its own icon, like an app, without the browser's bars.", ko: "아이콘을 누르면 브라우저 주소창 없이 앱처럼 열려요." },
  "set.hs.iosWhy": { en: "Opens from its own icon, like an app, without the browser's bars.", ko: "아이콘을 누르면 브라우저 주소창 없이 앱처럼 열려요." },
  "set.hs.addedWhy": { en: "It's on your home screen already. Open it from there.", ko: "이미 홈 화면에 있어요. 거기에서 여세요." },
  "set.hs.insideWhy": { en: "You opened 13 Pages from your home screen.", ko: "홈 화면에서 13 Pages를 열었어요." },
  "set.hs.insideIosWhy": { en: "You opened 13 Pages from your home screen. Invite links open in your browser, so join a room here with its code.", ko: "홈 화면에서 13 Pages를 열었어요. 초대 링크는 브라우저에서 열리니, 여기서는 방 코드로 들어가세요." },
  "set.hs.computerWhy": { en: "For phones and tablets. Open Settings on yours to add it.", ko: "휴대폰과 태블릿용이에요. 휴대폰에서 설정을 열어 추가하세요." },
  "set.hs.inAppWhy": { en: "This page is open inside another app, which can't add it. Open it in Safari first.", ko: "지금은 다른 앱 안에서 열려 있어 추가할 수 없어요. 먼저 Safari에서 여세요." },
  "set.hs.inAppAndroidWhy": { en: "This page is open inside another app, which can't add it. Open it in Chrome first.", ko: "지금은 다른 앱 안에서 열려 있어 추가할 수 없어요. 먼저 Chrome에서 여세요." },
  "set.hs.safariWhy": { en: "On this iPhone only Safari can add it. Open this page in Safari first.", ko: "이 iPhone에서는 Safari에서만 추가할 수 있어요. 먼저 Safari에서 이 페이지를 여세요." },
  "set.hs.ios1": { en: "Tap {share} <b>Share</b>. If you can't see it, open the browser's menu beside the address first.", ko: "{share} <b>공유</b>를 누르세요. 안 보이면 먼저 주소 옆의 브라우저 메뉴를 여세요." },
  "set.hs.ios2": { en: "Choose <b>Add to Home Screen</b>. If it isn't there, scroll down or show more of the list.", ko: "<b>홈 화면에 추가</b>를 고르세요. 안 보이면 목록을 내리거나 더 펼치세요." },
  "set.hs.ios3": { en: "Tap <b>Add</b>, then open 13 Pages from your home screen.", ko: "<b>추가</b>를 누른 뒤, 홈 화면에서 13 Pages를 여세요." },
  "set.hs.iosNote": { en: "The one on your home screen starts fresh, so sign in there once more. What you did as a guest stays in this browser.", ko: "홈 화면에서 연 13 Pages는 새로 시작하니 거기서 한 번 더 로그인하세요. 게스트로 한 것은 이 브라우저에 남아요." },
  "set.hs.android1": { en: "Open the browser's menu, the three dots or lines.", ko: "점 세 개나 줄 세 개로 된 브라우저 메뉴를 여세요." },
  "set.hs.android2": { en: "Find <b>Install</b> or <b>Add to Home screen</b> and tap it. If it isn't there, look under More.", ko: "<b>설치</b> 또는 <b>홈 화면에 추가</b>를 고르세요. 안 보이면 더보기를 여세요." },
  "set.hs.android3": { en: "Confirm, then open 13 Pages from your home screen.", ko: "확인을 누른 뒤, 홈 화면에서 13 Pages를 여세요." },
  "set.hs.adding": { en: "Your phone is adding it. This can take a moment.", ko: "휴대폰이 추가하고 있어요. 잠시 걸릴 수 있어요." },
  "set.hs.added": { en: "Added. Look for 13 Pages on your home screen.", ko: "추가했어요. 홈 화면에서 13 Pages를 찾아보세요." },
  "set.hs.notNow": { en: "Not added. You can add it here whenever you like.", ko: "추가하지 않았어요. 원할 때 여기서 추가할 수 있어요." },
  "set.hs.logo": { en: "This browser puts its own logo on the icon. For one without it, open this page in Chrome and add it there.", ko: "이 브라우저는 아이콘에 자기 로고를 붙여요. 로고 없는 아이콘을 원하면 Chrome에서 이 페이지를 열어 추가하세요." },
  "set.hs.copy": { en: "Copy link", ko: "링크 복사" },
  "set.hs.copied": { en: "Copied. Paste it into the address bar there.", ko: "복사했어요. 거기 주소창에 붙여 넣으세요." },
  "set.notifyPhone": { en: "Phones and tablets can't show these pop-ups. Requests and invites still show inside 13 Pages.", ko: "휴대폰과 태블릿에서는 이 팝업을 띄울 수 없어요. 요청과 초대는 13 Pages 안에서 그대로 보여요." },
  "google.homeApp": { en: "Still here after Google closes? Use your email instead. No password yet? In Sign in, “Forgot or never set a password?” makes one for the same account.", ko: "Google 창이 닫혔는데 아직 이 화면인가요? 이메일로 들어오세요. 비밀번호가 없다면 로그인 화면의 “비밀번호를 잊었거나 만든 적이 없나요?”에서 같은 계정에 비밀번호를 만들 수 있어요." },
  "set.notifyH":       { en: "Notifications", ko: "알림" },
  "set.notifyNote": { en: "A pop-up on this device when a friend sends you a request or an invite, while the site is open in a tab.", ko: "사이트가 탭에 열려 있는 동안, 친구가 요청이나 초대를 보내면 이 기기에 팝업으로 알려요." },
  "set.notifyT":       { en: "Device notifications", ko: "기기 알림" },
  "set.notifySub":     { en: "Pop up on this device for friend requests and game invites.", ko: "친구 요청이나 게임 초대가 오면 이 기기에 팝업으로 알려요." },
  "set.notifyOffStatus": { en: "Saved — device notifications are off. The badges still count as always.", ko: "저장했어요 — 기기 알림이 꺼져 있어요. 배지는 평소처럼 계속 세요." },
  "set.notifyOnStatus": { en: "Saved — this device will pop up for friend requests and game invites while the site is open.", ko: "저장했어요 — 사이트가 열려 있는 동안 친구 요청과 게임 초대를 이 기기에 팝업으로 알려요." },
  "set.notifyDenied":  { en: "Your browser blocked notifications for this site, so the switch stays off. To allow them, open the site settings from your browser's address bar, set Notifications to Allow, then turn this switch on again.", ko: "브라우저가 이 사이트의 알림을 막아서 스위치가 꺼진 채로 있어요. 허용하려면 브라우저 주소창에서 사이트 설정을 열고 알림을 허용으로 바꾼 뒤, 이 스위치를 다시 켜세요." },
  "set.notifyUnsupported": { en: "This browser doesn't support notifications, so there is nothing to turn on here.", ko: "이 브라우저는 알림을 지원하지 않아 여기서 켤 수 없어요." },
  "set.notifyNoAnswer": { en: "The browser didn't answer the permission ask just then — please try the switch again.", ko: "브라우저가 방금 권한 요청에 답하지 않았어요 — 스위치를 다시 켜 보세요." },
  "set.hereH":       { en: "Visitor counter", ko: "접속자 카운터" },
  "set.hereNote":    { en: "While 13 Pages is open, your browser tells our counter that someone is here. It sends no name or account, and nothing is kept once you leave. Cloudflare, which runs the counter, sees your internet address, as every website does.", ko: "13 Pages가 열려 있는 동안, 브라우저가 지금 누군가 있다는 것만 카운터에 알려요. 이름이나 계정은 보내지 않고, 나가면 아무것도 남지 않아요. 카운터를 운영하는 Cloudflare에는 다른 모든 웹사이트처럼 인터넷 주소가 보여요." },
  "set.reportH":     { en: "Found a bug?", ko: "문제를 발견했나요?" },
  "set.reportNote":  { en: "Tell us what went wrong, and we'll look into it.", ko: "무엇이 잘못됐는지 알려 주시면 살펴볼게요." },
  "set.accountH":      { en: "Account", ko: "계정" },
  "set.followNote":    { en: "Your settings, stats, friends, review progress, last game setups, personal bests and 13 Pages Origin progress are saved to your account, so they follow you to any device you sign in on.", ko: "설정, 기록, 친구, 복습 진도, 마지막 게임 설정, 개인 최고 기록, 13 Pages Origin 진도가 계정에 저장되어, 로그인하는 어느 기기에서나 그대로 이어져요." },
  "set.accountMoved":  { en: "Adding and switching accounts, signing out and deleting your account are on the Account page.", ko: "계정 추가와 전환, 로그아웃, 계정 삭제는 계정 페이지에 있어요." },
  "set.openAccount":   { en: "Open Account", ko: "계정 열기" },
  /* ── account page (account.html, v2.73.1) ── */
  "acct.pageTitle":    { en: "Account", ko: "계정" },
  "acct.youH":         { en: "Signed in", ko: "로그인 정보" },
  "acct.statusH":      { en: "Online status", ko: "온라인 상태" },
  "acct.signOutH":     { en: "Sign out", ko: "로그아웃" },
  "acct.signOutNote":  { en: "Signs this account out of this device. Your progress stays saved to the account for next time.", ko: "이 기기에서 이 계정을 로그아웃해요. 진도는 계정에 저장되어 다음에도 그대로예요." },
  "acct.off":          { en: "Accounts are unavailable right now. Your settings still work on this device.", ko: "지금은 계정을 쓸 수 없어요. 설정은 이 기기에서 그대로 작동해요." },
  "set.acctGuest": { en: "Sign in to see your account here: online status, other accounts on this device, sign out and delete.", ko: "로그인하면 여기에서 온라인 상태, 이 기기의 다른 계정, 로그아웃, 계정 삭제를 관리할 수 있어요." },
  "set.signedInAs":    { en: "Signed in as ", ko: "로그인 계정: " },
  "set.devicesH":      { en: "Accounts on this device", ko: "이 기기의 계정" },
  "set.devicesNote":   { en: "Accounts you add stay signed in on this device, side by side — Switch moves between them without signing in again. Removing an account signs it out of this device only; the account itself is untouched.", ko: "추가한 계정은 이 기기에 나란히 로그인된 채로 있어요 — 전환하면 다시 로그인할 필요 없이 오갈 수 있어요. 계정을 제거하면 이 기기에서만 로그아웃되고, 계정 자체는 그대로예요." },
  "set.addAccount":    { en: "Add account", ko: "계정 추가" },
  "set.account":       { en: "Account", ko: "계정" },
  "set.active":        { en: "● Active", ko: "● 사용 중" },
  "set.switch":        { en: "Switch", ko: "전환" },
  "set.remove":        { en: "Remove", ko: "제거" },
  "set.removeArm":     { en: "Remove? Tap again", ko: "제거할까요? 다시 누르세요" },
  "set.removedOk":     { en: "Account removed from this device.", ko: "이 기기에서 계정을 제거했어요." },
  "set.removedFail":   { en: "That account is still signed in on this device, so it hasn't been removed — please try again.", ko: "그 계정이 아직 이 기기에 로그인되어 있어 제거되지 않았어요 — 다시 시도해 주세요." },
  "set.dangerH":       { en: "Danger zone — delete account", ko: "위험 구역 — 계정 삭제" },
  "set.dangerNote":    { en: "Deleting your account removes your profile, stats, personal trackers and friend code, and takes you out of every friend's list. This cannot be undone. To confirm, type <b>DELETE</b> below.", ko: "계정을 삭제하면 프로필, 기록, 개인 진도표, 친구 코드가 사라지고 모든 친구의 목록에서도 빠져요. 되돌릴 수 없어요. 확인하려면 아래에 <b>DELETE</b>를 입력하세요." },
  "set.typeDelete":    { en: "Type DELETE to confirm", ko: "확인하려면 DELETE를 입력하세요" },
  "set.deleteBtn":     { en: "Delete my account", ko: "내 계정 삭제" },
  "set.deleted":       { en: "Your account has been deleted. Taking you to the sign-in page…", ko: "계정이 삭제됐어요. 로그인 페이지로 이동합니다…" },
  /* ── showdown page (fast-victorious.html) ── */
  "sd.roundInProgress": { en: "Round in progress", ko: "라운드 진행 중" },
  "sound.btn":         { en: "Sound", ko: "소리" },
  "sound.btnOff":      { en: "Sound, all off", ko: "소리, 모두 꺼짐" },
  "sd.exitAria":       { en: "Exit round", ko: "라운드 나가기" },
  "sd.tagline":        { en: "Pick your verses — they can span chapters now — hide the text, and recite from memory by typing.", ko: "구절을 고르세요 — 이제 여러 장에 걸쳐 고를 수 있어요 — 본문을 숨기고, 타이핑으로 기억해서 암송하세요." },
  "sd.backHome":       { en: "← Home", ko: "← 홈" },
  "sd.setupH":         { en: "2 · Choose your verses", ko: "2 · 구절 고르기" },
  "sd.modeH":          { en: "1 · How do you want to play?", ko: "1 · 어떻게 플레이할까요?" },
  "sd.modeSolo":       { en: "Single player", ko: "혼자 플레이" },   // v2.53.1: no emoji (the card draws an icon)
  "sd.modeMulti":      { en: "Multiplayer", ko: "멀티플레이" },
  "sd.joinH":          { en: "Got a room code?", ko: "방 코드가 있나요?" },
  "sd.orMake":         { en: "Or make a match of your own", ko: "아니면 내 경기를 만들어요" },
  "sd.version":        { en: "Version", ko: "번역본" },
  "sd.fromTitle":      { en: "From — start of passage", ko: "시작 — 본문의 처음" },
  "sd.fromChapter":    { en: "From chapter", ko: "시작 장" },
  "sd.fromVerse":      { en: "From verse", ko: "시작 절" },
  "sd.toTitle":        { en: "To — end of passage", ko: "끝 — 본문의 마지막" },
  "sd.toChapter":      { en: "To chapter", ko: "끝 장" },
  "sd.toVerse":        { en: "To verse", ko: "끝 절" },
  "sd.passageSource":  { en: "Passage source", ko: "본문 정하기" },
  "sd.chosenPassage":  { en: "Chosen passage", ko: "고른 본문" },
  "sd.randomDraw":     { en: "Random draw", ko: "랜덤 뽑기" },
  "sd.randomNote":     { en: "Each round draws 1 or 2 verses from the range above, the same for everyone.", ko: "라운드마다 위 범위에서 1–2절이 뽑혀요. 모두에게 같은 구절이에요." },
  "sd.playSolo":       { en: "Play by yourself", ko: "혼자 플레이" },
  // v2.44.0: the tap verse picker (the owner's review answers, 23 Dec 2026).
  // Whole chapters first (v2.113.0). The Korean "장" / "절" follow the number.
  "vp.chapters":      { en: "Chapters", ko: "장" },
  "vp.verses":        { en: "Verses", ko: "절" },
  "vp.chOne":         { en: "{a}", ko: "{a}장" },
  "vp.chMany":        { en: "{a} to {b}", ko: "{a}–{b}장" },
  "vp.allVerses":     { en: "All verses", ko: "모든 절" },
  "vp.vOne":          { en: "{a}", ko: "{a}절" },
  "vp.vMany":         { en: "{a} to {b}", ko: "{a}–{b}절" },
  "vp.vAcross":       { en: "{a}–{b}", ko: "{a}–{b}" },
  "vp.chFirst":       { en: "Tap the first and last chapter.", ko: "첫 장과 마지막 장을 누르세요." },
  "vp.chLast":        { en: "Now tap the last chapter.", ko: "이제 마지막 장을 누르세요." },
  "vp.onlyCh":        { en: "Only chapter {n}", ko: "{n}장만" },
  "vp.vFirst":        { en: "Tap the first and last verse.", ko: "첫 절과 마지막 절을 누르세요." },
  "vp.vLast":         { en: "Now tap the last verse.", ko: "이제 마지막 절을 누르세요." },
  "vp.onlyV":         { en: "Only verse {n}", ko: "{n}절만" },
  "vp.start":         { en: "Start {ref}", ko: "시작 {ref}" },
  "vp.stop":          { en: "Stop {ref}", ko: "끝 {ref}" },
  "vp.vStart":        { en: "Chapter {n}: where to start?", ko: "{n}장: 어디서 시작할까요?" },
  "vp.vStop":         { en: "Chapter {n}: where to stop?", ko: "{n}장: 어디서 끝낼까요?" },
  "vp.done":          { en: "Done", ko: "완료" },
  "vp.refOne":        { en: "Revelation {a}", ko: "계시록 {a}장" },
  "vp.refMany":       { en: "Revelation {a}–{b}", ko: "계시록 {a}–{b}장" },
  "vp.refVerses":     { en: "Revelation {ref}", ko: "계시록 {ref}" },
  "vp.nVerses":       { en: "{n} verses", ko: "{n}절", one: "{n} verse" },
  "vp.nWords":        { en: "{n} words", ko: "{n}단어", one: "{n} word" },
  "vp.chapterAria":   { en: "Chapter {n}", ko: "{n}장" },
  "vp.verseAria":     { en: "Chapter {c}, verse {v}", ko: "{c}장 {v}절" },
  "sd.mpH":            { en: "Multiplayer", ko: "멀티플레이" },
  "sd.displayName":    { en: "Your display name", ko: "표시 이름" },
  "sd.namePh":         { en: "e.g. Grace", ko: "예: 은혜" },
  "sd.createMatch":    { en: "Create a match", ko: "경기 만들기" },
  "sd.roomCode":       { en: "Room code", ko: "방 코드" },
  "sd.joinWithCode":   { en: "Join with code", ko: "코드로 참가" },
  "sd.checkingMp":     { en: "Checking multiplayer…", ko: "멀티플레이 확인 중…" },
  "sd.lobbyH":         { en: "Match lobby", ko: "경기 로비" },
  "sd.sessionBoard":   { en: "Session scoreboard", ko: "세션 점수판" },
  "sd.addBot":         { en: "Add a bot", ko: "봇 추가" },
  "sd.botEasy":        { en: "Easy", ko: "쉬움" },
  "sd.botMedium":      { en: "Medium", ko: "보통" },
  "sd.botHard":        { en: "Hard", ko: "어려움" },
  "sd.lobbyChat":      { en: "Lobby chat", ko: "로비 채팅" },
  "sd.chatPh":         { en: "Message the lobby…", ko: "로비에 메시지…" },
  "sd.startMatch":     { en: "Start match", ko: "경기 시작" },
  "sd.cancelStart":    { en: "Cancel start", ko: "시작 취소" },
  "sd.copyInvite":     { en: "Copy invite", ko: "초대 복사" },
  "sd.inviteFriends":  { en: "Invite friends", ko: "친구 초대" },
  "sd.backToRound":    { en: "Back to the round", ko: "라운드로 돌아가기" },
  "sd.leaveRoom":      { en: "Leave room", ko: "방 나가기" },
  "sd.sendInvites":    { en: "Send invites", ko: "초대 보내기" },
  "sd.leaderboardH":   { en: "Scoreboard", ko: "점수판" },
  "sd.thPlayer":       { en: "Player", ko: "플레이어" },
  "sd.thScore":        { en: "Score", ko: "점수" },
  "sd.thCorrect":      { en: "Correct", ko: "맞힘" },
  "sd.thDetails":      { en: "Details", ko: "상세" },
  "sd.thTime":         { en: "Time", ko: "시간" },
  "sd.hidePre":        { en: "Hide while reciting: ", ko: "암송할 때 숨기기: " },
  "sd.hidePost":       { en: " of the words", ko: "의 단어" },
  "sd.hideNoteRoom":   { en: "The host or a co-host sets this for everyone.", ko: "호스트나 공동 호스트가 모두를 위해 정해요." },
  "sd.testH":          { en: "3 · Recite from memory", ko: "3 · 기억해서 암송하기" },
  "sd.targetTime":     { en: "Target time {t}", ko: "목표 시간 {t}" },
  "sd.targetTimeOver": { en: "Target time {t} · {o} over", ko: "목표 시간 {t} · {o} 초과" },
  "sd.reciteRef":      { en: "{ref} · {ver}", ko: "{ref} · {ver}" },
  "sd.freePick":       { en: "Chosen for you: {ref} · {ver}", ko: "미리 골라 둔 구절: {ref} · {ver}" },
  "sd.planPick":       { en: "Today's verses from your study plan: {ref} · {ver}", ko: "공부 계획의 오늘 구절: {ref} · {ver}" },
  "sd.typePh":         { en: "Type the passage from memory, word for word…", ko: "기억한 본문을 한 단어씩 입력하세요…" },
  "sd.gradeMe":        { en: "Finish", ko: "완료" },
  "sd.peek":           { en: "Peek at the text", ko: "본문 엿보기" },
  "sd.previewPassage": { en: "Preview passage", ko: "본문 미리보기" },
  "sd.typeNote":       { en: "Punctuation doesn't count — only the words matter. Capital letters don't matter either.", ko: "구두점은 세지 않아요 — 단어만 중요해요. 대소문자도 상관없어요." },
  "sd.resultH":        { en: "Your result", ko: "내 결과" },
  "sd.legend":         { en: "<span><span class=\"tp-ic tp-ic-dot tp-c-red\" aria-hidden=\"true\"></span><b>red</b> = word missed</span><span><span class=\"tp-ic tp-ic-dot tp-c-orange\" aria-hidden=\"true\"></span><b>orange</b> = word misspelt (typing)</span><span><span class=\"tp-ic tp-ic-dot tp-c-red\" aria-hidden=\"true\"></span><b>red wavy underline</b> = wrong word in that spot</span><span>Tap a marked word to see what you put.</span>", ko: "<span><span class=\"tp-ic tp-ic-dot tp-c-red\" aria-hidden=\"true\"></span><b>빨강</b> = 놓친 단어</span><span><span class=\"tp-ic tp-ic-dot tp-c-orange\" aria-hidden=\"true\"></span><b>주황</b> = 오타 (타이핑)</span><span><span class=\"tp-ic tp-ic-dot tp-c-red\" aria-hidden=\"true\"></span><b>빨간 물결 밑줄</b> = 그 자리의 틀린 단어</span><span>표시된 단어를 누르면 내가 넣은 단어가 보여요.</span>" },
  "sd.tryAgain":       { en: "Try again", ko: "다시 하기" },
  "sd.retryRound":    { en: "Retry this round", ko: "이 라운드 다시 하기" },
  "sd.retryAll":      { en: "Retry from beginning", ko: "처음부터 다시 하기" },
  "sd.playAgain":     { en: "Play again from the beginning", ko: "처음부터 다시 하기" },
  "sd.changeVerses":   { en: "Choose different verses", ko: "다른 구절 고르기" },
  "sd.winnerPre":      { en: "Winner: ", ko: "우승: " },
  "sd.tiePre":         { en: "It's a tie! ", ko: "동점이에요! " },
  "sd.tieJoin":        { en: " and ", ko: ", " },
  "sd.detMisspelt":    { en: "{n} misspelt", ko: "{n}개 오타" },
  "sd.detWrong":       { en: "{n} wrong", ko: "{n}개 틀림" },
  "sd.detMissed":      { en: "{n} missed", ko: "{n}개 놓침" },
  "sd.noMistakes":     { en: "No mistakes", ko: "실수 없음" },
  "sd.underTarget":    { en: "Under target time", ko: "목표 시간 안에" },
  "sd.pts":            { en: "+{n} pts", ko: "+{n}점", one: "+{n} pt" },
  "sd.removedByHost":  { en: "You were removed from the room by the host.", ko: "호스트가 나를 방에서 내보냈어요." },
  "sd.hostGone":       { en: "The host has gone, so you are now the host.", ko: "호스트가 나갔어요 — 이제 내가 호스트예요." },
  "sd.heldOutNote":    { en: "You're sitting this round out — you were offline when it began. You'll be back in from the next round.", ko: "이번 라운드는 관전해요 — 라운드가 시작될 때 오프라인이었어요. 다음 라운드부터 다시 플레이해요." },
  "sd.roomPassage":    { en: "Passage: {label} · Round {round} · {n} / {max} players", ko: "본문: {label} · 라운드 {round} · {n} / {max}명" },
  "sd.matchInProgress": { en: "Match in progress", ko: "경기 진행 중" },
  "sd.matchFinished":  { en: "Match finished", ko: "경기 종료" },
  "sd.matchStarting":  { en: "Match starting…", ko: "경기 시작 중…" },
  "sd.matchLobby":     { en: "Match lobby", ko: "경기 로비" },
  "sd.finishedState":  { en: "Finished", ko: "완료" },
  "sd.reciting":       { en: "Reciting", ko: "암송 중" },
  "sd.nWords":         { en: "{n} words", ko: "{n}단어", one: "{n} word" },
  "sd.satOut":         { en: "Watching", ko: "관전 중" },
  /* v2.275.0: whoever comes while a match is on (late.js) */
  "late.title":        { en: "You're in next.", ko: "다음 경기부터 함께해요." },
  "late.now":          { en: "Round {x} of {n} is on now, and you join when this match ends.", ko: "지금은 {n}라운드 중 {x}라운드예요. 이 경기가 끝나면 바로 들어가요." },
  "late.soon":         { en: "Round {x} of {n} is about to start, and you join when this match ends.", ko: "곧 {n}라운드 중 {x}라운드가 시작돼요. 이 경기가 끝나면 바로 들어가요." },
  "late.one":          { en: "A match is on now, and you join when it ends.", ko: "지금 경기가 진행 중이에요. 끝나면 바로 들어가요." },
  "late.between":      { en: "Round {x} of {n} is over, and you join when this match ends.", ko: "{n}라운드 중 {x}라운드가 끝났어요. 이 경기가 끝나면 바로 들어가요." },
  "late.over":         { en: "This match is over, and you join in a moment.", ko: "이번 경기가 끝났어요. 잠시 뒤에 들어가요." },
  "late.pill":         { en: "In next", ko: "다음 경기부터" },
  "lo.opened":         { en: "The lobby is open to everyone now. The chat has ready-made lines only.", ko: "이제 모두에게 열린 로비예요. 채팅은 준비된 말로만 해요." },
  "lo.closed":         { en: "Only friends can come in now, by code or invite.", ko: "이제 친구만 코드나 초대로 들어올 수 있어요." },
  "late.joined":       { en: "{name} joined the room and plays from the next match", ko: "{name}님이 방에 들어왔어요. 다음 경기부터 함께해요" },
  "late.in":           { en: "You're in!", ko: "이제 함께해요!" },
  "late.alone":        { en: "The others have left, so you're back in the lobby.", ko: "다른 사람들이 모두 나가서 로비로 돌아왔어요." },
  "sd.offlineSuffix":  { en: " · offline", ko: " · 오프라인" },
  "sd.removePlayerTitle": { en: "Remove {name}", ko: "{name} 내보내기" },
  "sd.thisPlayer":     { en: "this player", ko: "이 플레이어" },
  "sd.hostTag":        { en: " · Host", ko: " · 호스트" },
  "sd.coHostTag":      { en: " · Co-host", ko: " · 공동 호스트" },
  "sd.startingSoon":   { en: "Starting in a moment — get ready…", ko: "곧 시작해요 — 준비하세요…" },
  "sd.shareCode":      { en: "Share the code — the host can start when everyone's in.", ko: "코드를 공유하세요 — 모두 들어오면 호스트가 시작할 수 있어요." },
  "sd.startNowOrWait": { en: "You can start now, or wait for friends to join.", ko: "지금 시작해도 되고, 친구가 들어오길 기다려도 돼요." },
  "sd.shareCaption":   { en: "Tap the code to copy it — friends join with this code.", ko: "코드를 누르면 복사돼요 — 친구는 이 코드로 들어와요." },
  "sd.copiedCode":     { en: "✓ Copied — send the invite to your friends.", ko: "✓ 복사했어요 — 친구에게 초대를 보내세요." },
  "sd.shareCodeHost":  { en: "Share the code, then press Start match when everyone's in.", ko: "코드를 공유하고, 모두 들어오면 경기 시작을 누르세요." },
  "sd.inLobbyHost":    { en: "Share the code {code}, then press Start match when everyone's in.", ko: "코드 {code}를 공유하고, 모두 들어오면 경기 시작을 누르세요." },
  "sd.inLobby":        { en: "Share the code {code} — the host can start when everyone's in.", ko: "코드 {code}를 공유하세요 — 모두 들어오면 호스트가 시작할 수 있어요." },
  "sd.inRoomState":    { en: "In the room", ko: "방에 있어요" },
  "sd.removeBot":      { en: "Remove bot", ko: "봇 제거" },
  "sd.playerOptions":  { en: "Player options", ko: "플레이어 옵션" },
  "sd.backToLobby":    { en: "Back to the lobby.", ko: "로비로 돌아왔어요." },
  "sd.reciteInMode":   { en: "Recite the passage from memory. Once every word is right, your round finishes by itself.", ko: "본문을 기억해서 암송하세요. 모든 단어가 맞으면 라운드가 저절로 끝나요." },
  "sd.everyoneFinished": { en: "Everyone has finished — here are the results.", ko: "모두 끝났어요 — 결과예요." },
  "sd.resultIn":       { en: "Your result is in. Waiting for the other players to finish…", ko: "내 결과가 들어갔어요. 다른 플레이어가 끝나길 기다리는 중…" },
  "sd.matchFinishedNote": { en: "Match finished — the room heads back to the lobby on its own for the next game.", ko: "경기가 끝났어요. 다음 경기를 위해 방이 알아서 로비로 돌아갑니다." },
  "sd.hostClosed":     { en: "The host closed the game. Thanks for playing!", ko: "호스트가 게임을 닫았어요. 함께해 줘서 고마워요!" },
  /* ── v2.467.0 (the owner, 26 Dec 2026: "allow to give hosts / cohost while in the
     lobby between rounds. and also to close the whole game itself"): host-menu.js ── */
  // the menu on Return to Session (session-menu.js)
  "sess.menu":         { en: "Room menu", ko: "방 메뉴" },
  "sess.room":         { en: "Room {code}", ko: "{code} 방" },
  "sess.open":         { en: "Open the room", ko: "방 열기" },
  "sess.co":           { en: "Make a co-host", ko: "공동 호스트 정하기" },
  "sess.give":         { en: "Hand over the host", ko: "호스트 넘겨주기" },
  "sess.stays":        { en: "Everyone else stays.", ko: "다른 사람들은 그대로 남아요." },
  "sess.back":         { en: "Back", ko: "뒤로" },
  "sess.wait":         { en: "Checking on the room…", ko: "방을 확인하고 있어요…" },
  "sess.noAnswer":     { en: "The room isn't answering. Check your connection.", ko: "방에서 응답이 없어요. 연결을 확인해 주세요." },
  "sess.again":        { en: "Check again", ko: "다시 확인" },
  "sess.gone":         { en: "This room has closed.", ko: "이 방은 닫혔어요." },
  "sess.out":          { en: "You're no longer in room {code}.", ko: "이제 {code} 방에 있지 않아요." },
  "sess.changed":      { en: "The room has just changed, so that can't be done now.", ko: "방금 방 상황이 바뀌어서 지금은 할 수 없어요." },
  "host.menu":         { en: "Host menu", ko: "호스트 메뉴" },
  "host.roles":        { en: "Host and co-hosts", ko: "호스트와 공동 호스트" },
  "host.rolesNote":    { en: "A co-host can start rounds and change the settings too.", ko: "공동 호스트도 라운드를 시작하고 설정을 바꿀 수 있어요." },
  "host.onlyHost":     { en: "Only the host can change who hosts.", ko: "호스트와 공동 호스트는 호스트만 바꿀 수 있어요." },
  "host.nobody":       { en: "Nobody else is here yet. Once a friend joins, you can share the hosting.", ko: "아직 다른 사람이 없어요. 친구가 들어오면 호스트를 함께 맡을 수 있어요." },
  "host.giveQ":        { en: "Make {name} the host?", ko: "{name}님을 호스트로 할까요?" },
  "host.giveP":        { en: "You stay on as a co-host. After that, only {name} can change who hosts.", ko: "나는 공동 호스트로 남아요. 그다음부터 호스트는 {name}님만 바꿀 수 있어요." },
  "host.giveYes":      { en: "Hand it over", ko: "넘겨주기" },
  "host.given":        { en: "{name} is the host now, and you're a co-host.", ko: "이제 {name}님이 호스트이고, 나는 공동 호스트예요." },
  "host.close":        { en: "Close the whole game", ko: "게임 전체 닫기" },
  "host.closeNote":    { en: "Everyone goes, and the room ends. To go on your own, press Leave.", ko: "모두 나가고 방이 끝나요. 나만 나가려면 나가기를 누르세요." },
  "host.closeQ":       { en: "Close the game for everyone?", ko: "모두의 게임을 닫을까요?" },
  "host.closeP":       { en: "Everyone goes back to the first page, and room {code} is gone. The shells and achievements you've all earned stay.", ko: "모두 첫 화면으로 돌아가고 {code} 방은 사라져요. 지금까지 모두가 얻은 조가비와 업적은 그대로 남아요." },
  "host.closeRound":   { en: "This round won't count.", ko: "이번 라운드는 기록되지 않아요." },
  "host.closeYes":     { en: "Close the game", ko: "게임 닫기" },
  "host.closed":       { en: "{name} closed the game. Thanks for playing!", ko: "{name}님이 게임을 닫았어요. 함께해 줘서 고마워요!" },
  "host.closedMe":     { en: "You closed the game. Thanks for hosting!", ko: "게임을 닫았어요. 진행해 줘서 고마워요!" },
  "host.failed":       { en: "That didn't go through. Check your connection and try again.", ko: "처리하지 못했어요. 연결을 확인하고 다시 시도해 주세요." },
  "host.leaveJust":    { en: "Leave this room? The game goes on without you.", ko: "이 방에서 나갈까요? 게임은 나 없이 계속돼요." },
  "host.leaveCo":      { en: "Leave on your own? The game goes on without you.", ko: "나만 나갈까요? 게임은 나 없이 계속돼요." },
  "host.leaveHost":    { en: "Leave on your own? {name} becomes the host.", ko: "나만 나갈까요? {name}님이 호스트가 돼요." },
  "host.leaveRound":   { en: "Leave on your own? This round ends for everyone, and {name} becomes the host.", ko: "나만 나갈까요? 이번 라운드는 모두 끝나고, {name}님이 호스트가 돼요." },
  "host.leaveLast":    { en: "Leave this room? Nobody else is here, so it closes.", ko: "이 방에서 나갈까요? 다른 사람이 없어서 방이 닫혀요." },
  "still.title":       { en: "Still here?", ko: "아직 계세요?" },
  "still.body":        { en: "13 Pages is full and someone is waiting to play. Your place goes to them in {n}s.", ko: "13 Pages가 꽉 차서 기다리는 분이 있어요. {n}초 뒤에 자리를 내어 드려요." },
  "still.yes":         { en: "I'm here", ko: "네, 있어요" },
  "still.freedTitle":  { en: "Your place was freed", ko: "자리를 내어 드렸어요" },
  "still.freed":       { en: "13 Pages was full while you were away, so someone waiting got your place in room {code}. You can go back with the same code.", ko: "자리를 비우신 사이 13 Pages가 꽉 차서 기다리던 분께 {code} 방의 자리를 내어 드렸어요. 같은 코드로 다시 들어갈 수 있어요." },
  "still.closed":      { en: "13 Pages was full while you were away, so someone waiting got your place. Nobody else was in room {code}, so it closed.", ko: "자리를 비우신 사이 13 Pages가 꽉 차서 기다리던 분께 자리를 내어 드렸어요. {code} 방에는 아무도 없어서 방을 닫았어요." },
  "still.rejoin":      { en: "Go back to {code}", ko: "{code} 방으로 돌아가기" },
  "still.later":       { en: "Not now", ko: "나중에" },
  "still.ok":          { en: "OK", ko: "확인" },
  "quiet.title":       { en: "Is anybody here?", ko: "아무도 안 계세요?" },
  "quiet.body":        { en: "Nobody has done anything here for a while, so this lobby closes in {n}s. Tap or move and it stays open for everyone.", ko: "한동안 아무 움직임이 없어서 {n}초 뒤에 로비가 닫혀요. 누르거나 움직이면 모두에게 계속 열려 있어요." },
  "quiet.stay":        { en: "Keep it open", ko: "계속 열어 두기" },
  "quiet.endedTitle":  { en: "The lobby closed", ko: "로비가 닫혔어요" },
  "quiet.ended":       { en: "Nobody was active in room {code} for {min} minutes, so it closed for everyone.", ko: "{code} 방에서 {min}분 동안 아무 움직임이 없어서 로비가 닫혔어요." },
  "quiet.again":       { en: "Make a new lobby", ko: "새 로비 만들기" },
  "sd.lobbyTimeout":   { en: "That lobby has closed.", ko: "그 로비는 닫혔어요." },
  "sd.connProblem":    { en: "Multiplayer connection problem: {msg}", ko: "멀티플레이 연결 문제: {msg}" },
  "sd.connFallback":   { en: "please check your connection.", ko: "연결을 확인해 주세요." },
  "sd.joinedRoom":     { en: "{name} joined the room", ko: "{name}님이 방에 들어왔어요" },
  "sd.leftRoom":       { en: "{name} left the room", ko: "{name}님이 방을 나갔어요" },
  "sd.nowHost":        { en: "{name} is now the host", ko: "{name}님이 이제 호스트예요" },
  "sd.nowCoHost":      { en: "{name} is now a co-host", ko: "{name}님이 이제 공동 호스트예요" },
  "sd.noLongerCoHost": { en: "{name} is no longer a co-host", ko: "{name}님은 이제 공동 호스트가 아니에요" },
  "sd.removedFromRoom": { en: "{name} was removed from the room.", ko: "{name}님이 방에서 내보내졌어요." },
  "sd.mpNotOn":        { en: "Multiplayer isn’t switched on yet — solo play works as normal.", ko: "멀티플레이가 아직 켜지지 않았어요 — 혼자 플레이는 평소처럼 돼요." },
  "sd.enterName":      { en: "Please enter your display name first.", ko: "먼저 표시 이름을 입력해 주세요." },
  "sd.nameNotAllowed": { en: "That name isn’t allowed — please choose another.", ko: "사용할 수 없는 이름이에요 — 다른 이름을 정해 주세요." },
  "sd.connecting":     { en: "Connecting…", ko: "연결하는 중…" },
  "sd.roomNow":        { en: "There's a place for you now. Press the button again.", ko: "이제 자리가 났어요. 버튼을 다시 눌러 주세요." },
  "sd.createFailed":   { en: "A room could not be created just then. Please check your connection and try again.", ko: "방금 방을 만들지 못했어요. 연결을 확인하고 다시 시도해 주세요." },
  "sd.leaveRoundAsk": { en: "Leave this round? What you've done in it won't be kept.", ko: "이 라운드에서 나갈까요? 지금까지 한 것은 저장되지 않아요." },
  "sd.leaveRoundYes": { en: "Leave", ko: "나가기" },
  "sd.leaveRoundNo":  { en: "Keep going", ko: "계속하기" },
  "sd.guestLimit":     { en: "Too many new players joined from this network in the last hour. Switch from Wi-Fi to mobile data, or the other way round, and try again. If you have an account, sign in.", ko: "지난 한 시간 동안 이 네트워크에서 새로 들어온 사람이 너무 많아요. 와이파이는 모바일 데이터로, 모바일 데이터는 와이파이로 바꿔서 다시 시도해 주세요. 계정이 있으면 로그인해 주세요." },
  "sd.enterCode":      { en: "Please enter the six-character room code exactly as the host gave it to you.", ko: "호스트가 알려 준 여섯 자리 방 코드를 정확히 입력해 주세요." },
  "sd.codeNotFound":   { en: "That room code was not found. Check the code and try again.", ko: "그 방 코드를 찾을 수 없어요. 코드를 확인하고 다시 시도해 주세요." },
  "sd.codeOtherGame":  { en: "That code is for a different game.", ko: "다른 게임의 방 코드예요." },
  "sd.roomFull":       { en: "That room is full — it already has {max} players. Ask the host to create a new match.", ko: "그 방은 가득 찼어요 — 이미 {max}명이에요. 호스트에게 새 경기를 만들어 달라고 하세요." },
  "sd.joinFailed":     { en: "That room could not be joined just then. Please check the code and your connection, then try again.", ko: "방금 그 방에 들어가지 못했어요. 코드와 연결을 확인하고 다시 시도해 주세요." },
  "sd.noPlayers":      { en: "The match can't start without any players in the room.", ko: "방에 아무도 없으면 경기를 시작할 수 없어요." },
  "sd.startFailed":    { en: "The match could not be started. Please check your connection and try again.", ko: "경기를 시작하지 못했어요. 연결을 확인하고 다시 시도해 주세요." },
  "sd.matchStarted":   { en: "The match has started!", ko: "경기가 시작됐어요!" },
  "sd.startCancelled": { en: "Start cancelled", ko: "시작이 취소됐어요" },
  "sd.cancelFailed":   { en: "The start could not be cancelled just then. Please check your connection.", ko: "방금 시작을 취소하지 못했어요. 연결을 확인해 주세요." },
  "sd.rematchFailed":  { en: "The rematch could not be set up. Please check your connection and try again.", ko: "다음 경기를 준비하지 못했어요. 연결을 확인하고 다시 시도해 주세요." },
  "seat.signedOut":    { en: "You're signed out, so you left the room.", ko: "로그아웃되어 방에서 나왔어요." },
  "seat.moved":        { en: "You went on to another lobby, so you left room {code}.", ko: "다른 로비로 가서 {code} 방에서 나왔어요." },
  "seat.left":         { en: "You left room {code}.", ko: "{code} 방에서 나왔어요." },
  "seat.elsewhere":    { en: "You opened room {code} in another tab or on another device, so it closed here.", ko: "{code} 방을 다른 탭이나 다른 기기에서 열어서, 여기서는 닫혔어요." },
  "seat.busy":         { en: "You have room {code} open in another tab or on another device. To play here instead, press Join with code.", ko: "{code} 방이 다른 탭이나 다른 기기에서 열려 있어요. 여기서 하려면 ‘코드로 참가’를 누르세요." },
  "seat.switched":     { en: "You switched accounts, so you left the room.", ko: "계정을 바꿔서 방에서 나왔어요." },
  "seat.signedIn":     { en: "You signed in, so you left the room as a guest. To go back in, join with the code {code}.", ko: "로그인해서 게스트로는 방에서 나왔어요. 다시 들어가려면 코드 {code}로 참가하세요." },
  "sd.leftMatch":      { en: "You left the match. Solo play is available as normal.", ko: "경기에서 나왔어요. 혼자 플레이는 평소처럼 할 수 있어요." },
  "sd.sendingResult":  { en: "Sending your result…", ko: "결과를 보내는 중…" },
  "sd.resultSendFailed": { en: "Your result could not be sent. Check your connection, then tap Finish again to retry.", ko: "결과를 보내지 못했어요. 연결을 확인하고 완료를 다시 눌러 재시도하세요." },
  "sd.roundPoints":    { en: "Round {round} points: {parts}", ko: "라운드 {round} 점수: {parts}" },
  "sd.noGamesYet":     { en: "No games finished yet — session points and titles appear here after the first match.", ko: "아직 끝난 경기가 없어요 — 첫 경기가 끝나면 세션 점수와 칭호가 여기에 나타나요." },
  "sd.sessionPts":     { en: "{n} pts", ko: "{n}점", one: "{n} pt" },
  "sd.menuMakeCoHost": { en: "Make co-host", ko: "공동 호스트로" },
  "sd.menuRemoveCoHost": { en: "Remove co-host", ko: "공동 호스트 해제" },
  "sd.menuPromoteHost": { en: "Promote to Host", ko: "호스트로 승격" },
  "sd.menuRemovePlayer": { en: "Remove from room", ko: "방에서 내보내기" },
  "sd.noActions":      { en: "No actions available.", ko: "할 수 있는 일이 없어요." },
  "sd.changeSaveFailed": { en: "That change could not be saved just then. Please check your connection.", ko: "그 변경을 저장하지 못했어요. 연결을 확인해 주세요." },
  "sd.hostChangeFailed": { en: "The host change could not be saved just then. Please check your connection.", ko: "호스트 변경을 저장하지 못했어요. 연결을 확인해 주세요." },
  "sd.removePlayerFailed": { en: "That player could not be removed just then. Please check your connection.", ko: "그 플레이어를 내보내지 못했어요. 연결을 확인해 주세요." },
  "sd.botsTen":        { en: "Bots only fill a room up to {n}. The other seats are for people.", ko: "봇은 {n}명까지만 채워요. 나머지 자리는 사람들을 위한 자리예요." },
  "sd.roomFullNote":   { en: "The room is full — {max} players is the limit.", ko: "방이 가득 찼어요 — {max}명이 한계예요." },
  "sd.botNote":        { en: "Bots join as players with a Bible name, a character picture and a small robot beside the name. Pick a difficulty for each one.", ko: "봇은 성경 이름과 캐릭터 사진으로 들어오고, 이름 옆에 작은 로봇이 있어요. 봇마다 난이도를 고르세요." },
  "sd.botInRoom":      { en: "{name} ({label}) is in the room.", ko: "{name}님({label})이 방에 들어왔어요." },
  "sd.diff.easy":      { en: "Easy", ko: "쉬움" },
  "sd.diff.medium":    { en: "Medium", ko: "보통" },
  "sd.diff.hard":      { en: "Hard", ko: "어려움" },
  "sd.botAddFailed":   { en: "The bot could not be added just then. Please check your connection and try again.", ko: "봇을 추가하지 못했어요. 연결을 확인하고 다시 시도해 주세요." },
  "sd.noBotNames":     { en: "No bot names left for this room — every name in the pool is taken.", ko: "이 방에 쓸 봇 이름이 남지 않았어요 — 풀의 모든 이름이 쓰이고 있어요." },
  "sd.botRemoveFailed": { en: "That bot could not be removed just then. Please check your connection.", ko: "그 봇을 내보내지 못했어요. 연결을 확인해 주세요." },
  "sd.aPlayer":        { en: "A player", ko: "어떤 플레이어" },
  "sd.mpLoadFailed":   { en: "Multiplayer couldn’t load its free Firebase service in this browser. Solo play works exactly as normal.", ko: "이 브라우저에서 멀티플레이용 무료 Firebase 서비스를 불러오지 못했어요. 혼자 플레이는 평소처럼 정확히 돼요." },
  "sd.mpNotConfigured": { en: "Multiplayer isn’t switched on yet — this test copy still needs its free Firebase settings. Solo play works exactly as normal.", ko: "멀티플레이가 아직 켜지지 않았어요 — 이 테스트 사본에는 아직 무료 Firebase 설정이 필요해요. 혼자 플레이는 평소처럼 돼요." },
  "sd.mpReady":        { en: "Multiplayer is ready: create a match, or join one with a room code.", ko: "멀티플레이 준비 완료: 경기를 만들거나 방 코드로 참가하세요." },
  "sd.roomCreatedInvited": { en: "Room created — your friend has been invited. They'll see it on any page.", ko: "방을 만들었어요 — 친구를 초대했어요. 어느 페이지에서든 보일 거예요." },
  "sd.roomCreatedShare": { en: "Room created. The invite couldn't be sent just then — share the room code instead: {code}", ko: "방을 만들었어요. 방금 초대를 보내지 못했어요 — 대신 방 코드를 공유하세요: {code}" },
  "sd.sessionOtherTab": { en: "That session belongs to another tab — this tab can't pick it up. If the room is still open, join again with its code: {code}", ko: "그 세션은 다른 탭의 것이에요 — 이 탭에서는 이어받을 수 없어요. 방이 아직 열려 있으면 코드로 다시 참가하세요: {code}" },
  /* v2.23.0 (defect-hunt AC3): the account-switch refusal — the
     seat is a signed-in seat and this tab now holds a DIFFERENT
     account, so the token alone must not hand the seat over. */
  "sd.sessionOtherAccount": { en: "That session belongs to a different account — this account can't pick it up. If the room is still open, join again with its code: {code}", ko: "그 세션은 다른 계정의 것이에요 — 이 계정에서는 이어받을 수 없어요. 방이 아직 열려 있으면 코드로 다시 참가하세요: {code}" },
  "sd.welcomeBack":    { en: "Welcome back — you're in room {code} again.", ko: "다시 오신 것을 환영해요 — {code} 방에 다시 들어왔어요." },
  "sd.alreadyInRoom":  { en: "· already in this room", ko: "· 이미 이 방에 있어요" },
  // v2.34.0: the zero-friends line of the embedded lobby
  // picker — one quiet link to the Friends page (the old
  // sd.noFriendsInvite wording pointed at the homepage,
  // which has not held the friends list since v2.32.0).
  // ko is Muse's draft, awaiting a native proofread.
  "sd.addFriendsToInvite": { en: "Add friends to invite them here", ko: "친구를 추가하면 여기서 초대할 수 있어요" },
  "sd.tickFriend":     { en: "Tick at least one friend to invite.", ko: "초대할 친구를 한 명 이상 체크하세요." },
  "sd.invitesSentTo":  { en: "Invites sent to {n} {noun} — they'll see it on any page.", ko: "{n}명에게 초대를 보냈어요 — 어느 페이지에서든 보일 거예요." },
  "sd.friendNoun1":    { en: "friend", ko: "친구" },
  "sd.friendNounN":    { en: "friends", ko: "친구" },
  "sd.invitesSent":    { en: "Invites sent", ko: "초대를 보냈어요" },
  // v2.32.0: the "sd.playingAs" and "sd.playingAsGuest" keys are
  // REMOVED (the owner, 22 Dec 2026: "Dont need this area") — the
  // "Playing as …" line at the top of the games' multiplayer
  // panel is gone in both variants. No replacement was needed
  // for the guest half: the sign-in page's guest choice already
  // tells a visitor, at the moment of choosing, that guests get
  // "no saved stats, friends or personal trackers"
  // (signin.guestNote, under the Continue as guest button).
  /* v2.116.0: one invite for all three games, with a link that opens the room.
     Stamp's used to say "Join my Fast & Victorious match!", and none had a link. */
  "sd.inviteLine1":    { en: "🏎️ Race me in {game}!", ko: "🏎️ {game}, 나랑 같이 달려요!" },
  "sd.inviteLine1Stamp": { en: "📖 Play {game} with me!", ko: "📖 {game}, 나랑 같이 찍어요!" },
  "sd.inviteLine1Imp": { en: "🕵️ Play {game} with me!", ko: "🕵️ {game}, 나랑 같이 해요!" },
  "sd.inviteLine2":    { en: "🔑 Or open {game} and enter the room code {code}.", ko: "🔑 {game}에서 방 코드 {code}를 입력해도 돼요." },
  "sd.inviteCopied":   { en: "Invite copied — paste it anywhere to share.", ko: "초대를 복사했어요 — 어디에든 붙여넣어 공유하세요." },
  "sd.copyFailed":     { en: "Couldn't copy automatically — the room code is {code}.", ko: "자동으로 복사하지 못했어요 — 방 코드는 {code}예요." },
  "sd.roundLabel":     { en: "{label} — reciting from memory", ko: "{label} — 기억해서 암송 중" },
  "sd.firstHome":      { en: "First one home!", ko: "첫 도착!" },
  "sd.timeHandedIn":   { en: "Time — your recitation was handed in as it stood.", ko: "시간 종료 — 지금까지의 암송이 그대로 제출됐어요." },
  "sd.chatNotAllowed": { en: "That message isn't allowed — please reword it.", ko: "쓸 수 없는 메시지예요 — 다르게 써 주세요." },
  "sd.chatPauses":     { en: "Chat pauses while the round is on — it re-opens when the round ends.", ko: "라운드 중에는 채팅이 멈춰요 — 라운드가 끝나면 다시 열려요." },
  "sd.offInSettings":  { en: "Music off", ko: "음악 꺼짐" },
  "sd.chooseMusic":    { en: "Choose music in Settings", ko: "설정에서 음악 고르기" },
  "sd.chapterOpt":     { en: "Rev {n}", ko: "계시록 {n}장" },
  "sd.changePassage":  { en: "Change passage", ko: "본문 변경" },
  "sd.setPassage":     { en: "Set passage", ko: "본문 설정" },
  "sd.scopeNote":      { en: "Takes effect from the next round started.", ko: "다음에 시작하는 라운드부터 적용됩니다." },
  "sd.passageChanged": { en: "{name} changed the passage to {label}.", ko: "{name}님이 본문을 바꿨어요: {label}" },
  "sd.passageChangeFailed": { en: "Couldn't save the new passage — please try again.", ko: "새 본문을 저장하지 못했습니다 — 다시 시도해 주세요." },
  "sd.botSign":        { en: "bot", ko: "봇" },
  "sd.botBadge.easy":   { en: "Easy Bot", ko: "쉬운 봇" },
  "sd.botBadge.medium": { en: "Medium Bot", ko: "보통 봇" },
  "sd.botBadge.hard":   { en: "Hard Bot", ko: "어려운 봇" },
  "sd.verseOpt":       { en: "Verse {n}", ko: "{n}절" },
  "sd.metaWords":      { en: "{label} · {n} words", ko: "{label} · {n}단어", one: "{label} · {n} word" },
  /* ── v2.29.4: the Bible-data recovery (the NaN pickers bug) ── */
  "sd.transLoading":   { en: "Loading the Word…", ko: "말씀을 불러오는 중…" },
  "sd.transLoadFailed": { en: "The Bible text couldn't load. Check your connection, then open this page again from Home.", ko: "성경 본문을 불러오지 못했어요. 연결을 확인한 뒤 홈에서 이 페이지를 다시 여세요." },
  "sd.countCorrect":   { en: "Correct", ko: "맞힘" },
  "sd.countMissed":    { en: "Missed", ko: "놓침" },
  "sd.countMisspelt":  { en: "Misspelt", ko: "오타" },
  "sd.countWrong":     { en: "Wrong word", ko: "틀린 단어" },
  "sd.countTotal":     { en: "Total words", ko: "전체 단어" },
  "sd.yourTime":       { en: "Your time {t} · Target time {target}{suffix}", ko: "내 시간 {t} · 목표 시간 {target}{suffix}" },
  "sd.underTargetBang": { en: " — Under target time!", ko: " — 목표 시간 안에!" },
  "sd.youTyped":       { en: "You typed: ", ko: "입력한 것: " },
  "sd.youPut":         { en: "You put: ", ko: "넣은 것: " },
  "sd.youMissed":      { en: "You left this word out.", ko: "빠뜨린 단어예요." },
  "sd.extrasLabel":    { en: "Extra words you added: ", ko: "내가 더한 단어: " },
  "sd.typedOnly":      { en: "Only typed words count. Keep going!", ko: "직접 입력한 말만 인정돼요. 파이팅!" },
  "sd.nothingToGrade": { en: "Nothing to grade yet — recite the passage first.", ko: "아직 채점할 게 없어요 — 먼저 본문을 암송하세요." },
  "sd.couldntSend":    { en: "Couldn't send", ko: "보내지 못했어요" },
  /* ── v2.25.0: the staged flow (Showdown's stages, the chat
     rail / phone sheet, the countdown stage, announcements) ── */
  "sd.getReady":       { en: "Get ready…", ko: "준비하세요…" },
  "sd.go":             { en: "GO!", ko: "시작!" },
  /* v2.102.0: the film moments (fv-cine.js) */
  "sd.cnFinish":       { en: "FINISH!", ko: "완주!" },
  "sd.cnPlace":        { en: "{nth} over the line", ko: "{nth} 번째로 결승선 통과" },
  "sd.cnTime":         { en: "TIME'S UP!", ko: "시간 종료!" },
  "sd.cnLast":         { en: "LAST STRETCH!", ko: "마지막 구간!" },
  "sd.cnWinner":       { en: "ROUND WINNER", ko: "라운드 우승" },
  "sd.cheer100":       { en: "Perfect run!", ko: "완벽한 완주예요!" },
  "sd.cheer80":        { en: "Fast and victorious!", ko: "빠르게 승리했어요!" },
  "sd.cheer50":        { en: "Strong run!", ko: "힘찬 질주였어요!" },
  "sd.cheer1":         { en: "Good start. Go again!", ko: "좋은 출발이에요. 한 번 더!" },
  "sd.startingChatLine": { en: "Match starting…", ko: "경기가 곧 시작해요…" },
  "sd.gettingMatchBack": { en: "Getting your match back…", ko: "경기를 되찾는 중이에요…" },
  "sd.openingRoom": { en: "Opening the room…", ko: "방을 여는 중이에요…" },
  /* v2.41.0 (Wave 4d — the owner's testing note #22): the quick
     guest setup a first-visit joiner meets on the game page
     itself. Korean is Muse's draft, as everywhere. */
  "sd.guestSetupH":    { en: "New here? Join as a guest", ko: "처음이세요? 게스트로 참가하세요" },
  "sd.guestSetupSub":  { en: "Pick a name and a character and you're straight in — no account needed. This guest profile lives on this device only; you can turn it into a proper account any time from My Profile.", ko: "이름과 캐릭터를 고르면 바로 참가할 수 있어요 — 계정은 필요 없어요. 이 게스트 프로필은 이 기기에만 저장돼요. 언제든 내 프로필에서 정식 계정으로 바꿀 수 있어요." },
  "sd.guestSetupJoin": { en: "Join as guest", ko: "게스트로 참가하기" },
  "sd.descOptional":  { en: "Description (you can skip this)", ko: "소개 (건너뛰어도 돼요)" },
  "sd.guestSetupSignIn": { en: "Sign in / create an account instead", ko: "대신 로그인 / 계정 만들기" },
  "sd.waitingTitle":   { en: "Waiting for the others…", ko: "다른 사람들을 기다리는 중…" },
  "sd.stillMany":     { en: "{n} are still reciting", ko: "아직 {n}명이 암송 중이에요" },
  "sd.joinedMany":    { en: "{name} and {n} more joined the room", ko: "{name}님 외 {n}명이 방에 들어왔어요" },
  "sd.stillReciting":  { en: "Still reciting: {names}", ko: "아직 암송 중: {names}" },
  /* v2.39.0 (Wave 4b — the owner's testing notes #18/#19): the
     live race bar's heading and the waiting screen's big
     clock label. The Korean lines are Muse's drafts, as
     everywhere in this table. */
  "sd.raceH":          { en: "The race", ko: "경주" },
  // v2.131.0: who is next to you on the road, and what everyone is up to
  "race.lead":         { en: "You're in front! {name} is {n} words behind", ko: "선두예요! {n}단어 뒤에 {name}", one: "You're in front! {name} is {n} word behind" },
  "race.chase":        { en: "{name} is {n} words ahead of you", ko: "{n}단어 앞에 {name}", one: "{name} is {n} word ahead of you" },
  "race.level":        { en: "Neck and neck with {name}", ko: "막상막하! 바로 옆에 {name}" },
  "race.passed":       { en: "You passed {name}!", ko: "추월! 이제 {name} 앞이에요" },
  "race.passedBy":     { en: "{name} passed you!", ko: "{name}에게 추월당했어요!" },
  // v2.636.0: racing your own best run (ghost.js). One name everywhere: your best self, 최고의 나.
  "gh.name":           { en: "Your best self", ko: "최고의\u00a0나" },
  "gh.switch":         { en: "Race your best self", ko: "최고의\u00a0나와 달리기" },
  "gh.hint":           { en: "A see-through you repeats your best run on the same verses.", ko: "같은 구절에서 가장 잘했던 내가 투명한 모습으로 함께 달려요." },
  "gh.chase":          { en: "Your best self is {n} words ahead", ko: "최고의\u00a0내가 {n}단어 앞에 있어요", one: "Your best self is {n} word ahead" },
  "gh.lead":           { en: "{n} words ahead of your best self!", ko: "최고의\u00a0나보다 {n}단어 앞이에요!", one: "{n} word ahead of your best self!" },
  "gh.level":          { en: "Side by side with your best self", ko: "최고의\u00a0나와 나란히!" },
  "gh.passed":         { en: "You passed your best self!", ko: "최고의\u00a0나를 앞질렀어요!" },
  "gh.passedBy":       { en: "Your best self goes by. Stay with it!", ko: "최고의\u00a0내가 지나가요. 따라가 봐요!" },
  "gh.home":           { en: "Your best self is in. {n} words to go!", ko: "최고의\u00a0나는 도착했어요. {n}단어만 더!", one: "Your best self is in. {n} word to go!" },
  "gh.first":          { en: "Next time, your best self races beside you", ko: "다음에는 최고의\u00a0나와 나란히 달려요" },
  "gh.won":            { en: "You beat your best self!", ko: "최고의\u00a0나를 넘어섰어요!" },
  "gh.behind":         { en: "Your best self was ahead this time", ko: "이번에는 최고의\u00a0내가 앞섰어요" },
  "gh.even":           { en: "Level with your best self!", ko: "최고의\u00a0나와 똑같아요!" },
  "gh.faster":         { en: "{t} faster than before", ko: "전보다 {t} 더 빨랐어요" },
  "gh.more":           { en: "{n} more words right than before", ko: "전보다 {n}단어 더 맞혔어요", one: "{n} more word right than before" },
  "gh.slower":         { en: "You came in {t} later. Every run seals the Word deeper!", ko: "{t} 늦게 들어왔어요. 달릴수록 말씀이 더 깊이 새겨져요!" },
  "gh.fewer":          { en: "{n} more words right and you're level.", ko: "{n}단어만 더 맞히면 나란해져요.", one: "{n} more word right and you're level." },
  "gh.quick":          { en: "You were {t} faster, though!", ko: "그래도 {t} 더 빨랐어요!" },
  "gh.aim":            { en: "{n} of {t}", ko: "{t}번 중 {n}번" },
  "gh.sec":            { en: "{n} s", ko: "{n}초" },
  "gh.min":            { en: "{m}:{s} min", ko: "{m}분 {s}초" },
  "race.over":         { en: "You're over the line!", ko: "결승선을 넘었어요!" },
  "race.off":          { en: "And they're off!", ko: "출발했어요!" },
  "race.offYou":       { en: "And you're off!", ko: "출발했어요!" },
  "race.toGo":         { en: "{n} words to the finish", ko: "결승선까지 {n}단어", one: "{n} word to the finish" },
  "race.atLine":       { en: "You're at the line!", ko: "결승선 앞이에요!" },
  // v2.320.0: looking along the race once you're home (race-watch.js)
  "rw.hint":           { en: "Drag to see who's still racing", ko: "끌면 아직 달리는 사람이 보여요" },
  "rw.end":            { en: "Finish line", ko: "결승선" },
  "rw.atEnd":          { en: "At the finish line", ko: "결승선에 있어요" },
  "rw.bar":            { en: "Look along the race", ko: "경주 둘러보기" },
  "rw.face":           { en: "Go along with {name}", ko: "{name}님과 함께 달리기" },
  "rw.home":           { en: "{name} has finished", ko: "{name}님은 도착했어요" },
  "rw.go":             { en: "{name} has {n} words to go", ko: "{name}님, 결승선까지 {n}단어", one: "{name} has {n} word to go" },
  "rw.with":           { en: "Going along with {name}", ko: "{name}님과 함께 가는 중" },
  "race.you":          { en: "You", ko: "나" },
  "lv.type":           { en: "typing…", ko: "입력 중…" },
  "lv.stamp":          { en: "stamping…", ko: "찍는 중…" },
  "lv.think":          { en: "thinking…", ko: "생각 중…" },
  "lv.hot":            { en: "{n} in a row", ko: "{n}연속" },
  "lv.slip":           { en: "oops!", ko: "앗!" },
  "lv.away":           { en: "away", ko: "자리 비움" },
  "lv.done":           { en: "finished!", ko: "완주!" },
  "lv.chat":           { en: "typing in chat…", ko: "채팅 쓰는 중…" },
  "lv.set":            { en: "in the settings", ko: "설정 보는 중" },
  "sd.lv.see":         { en: "See each other live", ko: "서로 실시간으로 보기" },
  "sd.lv.seeSub":      { en: "Everyone's avatar shows where they are and what they're doing", ko: "모두의 아바타가 어디서 무엇을 하는지 보여 줘요" },
  "sd.firstFinished":  { en: "{name} finished first!", ko: "{name}님이 가장 먼저 끝냈어요!" },
  "sd.newBest":        { en: "New personal best!", ko: "개인 최고 기록이에요!" },
  "sd.playersTab":     { en: "Players", ko: "참가자" },
  "sd.chatTab":        { en: "Chat", ko: "채팅" },
  "sd.railCollapse":   { en: "Collapse the side panel", ko: "옆 패널 접기" },   // v2.54.1: aria-labels had no Korean
  "sd.closeChat":      { en: "Close chat", ko: "채팅 닫기" },
  "sd.openChat":       { en: "Open chat", ko: "채팅 열기" },
  "sd.collapseRail":   { en: "Collapse the side panel", ko: "옆 패널 접기" },
  "sd.expandRail":     { en: "Expand the side panel", ko: "옆 패널 펼치기" },
  "sd.liveCorrect":    { en: "✓ {n} correct", ko: "✓ {n}개 맞음" },
  "sd.liveWrong":      { en: "{n} off", ko: "{n}개 틀림" },
  "sd.liveStreak":     { en: "{n} in a row!", ko: "{n}연속 정답!" },
  "sd.endRound":       { en: "End round", ko: "라운드 종료" },
  "sd.endRoundAsk":    { en: "End the round for everyone?", ko: "모두의 라운드를 종료할까요?" },
  "sd.hostEndedRound": { en: "The host ended the round.", ko: "호스트가 라운드를 종료했어요." },
  /* v2.467.0: it was called "Close game", but it never closed the game, only this round.
     Closing the game for everybody is host.close (host-menu.js). */
  "sd.closeGame":      { en: "Cancel round", ko: "라운드 취소" },
  "sd.closeGameAsk":   { en: "Cancel this round? It won't count, and everyone goes back to the lobby.", ko: "이번 라운드를 취소할까요? 기록되지 않고, 모두 로비로 돌아가요." },
  "sd.hostClosedGame": { en: "The host cancelled the round. It won't count.", ko: "호스트가 라운드를 취소했어요. 이번 라운드는 기록되지 않아요." },
  /* ── v2.38.0 (Wave 4a — the owner's testing notes #17, 22 Dec
     2026): Leave lives on every game screen and always asks
     twice. The ko lines are Muse's drafts, as elsewhere in
     this table. ── */
  "sd.leaveRoomAsk":   { en: "Leave this room?", ko: "이 방을 나갈까요?" },
  "sd.leaveGame":      { en: "Leave game", ko: "게임 나가기" },
  "sd.leaveGameAsk":   { en: "Leave this game?", ko: "이 게임을 나갈까요?" },
  /* ── v2.28.0: the multi-round match (the owner, 21 Dec 2026 — the
     round system he designed for Stamp the Word, ported here):
     a match is N rounds with the scoreboard beat between them. ── */
  "sd.roundsSetting":  { en: "Rounds in this match", ko: "이 경기의 라운드 수" },
  "sd.liveCounterT":  { en: "Live score counter", ko: "실시간 점수 카운터" },
  "sd.liveCounterSub": { en: "Show the running ✓ correct and ✗ wrong counts above the passage while you recite. In a room, the host or a co-host sets this for everyone.", ko: "암송하는 동안 본문 위에 ✓ 맞은 수와 ✗ 틀린 수를 실시간으로 표시해요. 방에서는 호스트나 공동 호스트가 모두를 위해 정해요." },
  // v2.62.0 — the rebuilt lobby (shared by both games): plain
  // labels, no emoji (drawn icons ride lobby.css).
  "sd.lv.title":       { en: "Match lobby", ko: "경기 로비" },
  "sd.lv.players":     { en: "Players", ko: "참가자" },
  "sd.lv.settings":    { en: "Match settings", ko: "경기 설정" },
  "sd.lv.setByHost":   { en: "The host sets these", ko: "호스트가 정해요" },
  "sd.lv.passage":     { en: "Passage", ko: "본문" },
  "sd.lv.preview":     { en: "Preview", ko: "미리보기" },
  "sd.lv.change":      { en: "Change", ko: "변경" },
  "sd.lv.rounds":      { en: "Rounds", ko: "라운드 수" },
  "sd.lv.live":        { en: "Live score counter", ko: "실시간 점수 카운터" },
  // v2.138.0: two teams, in Fast & Victorious and Stamp the Word. A number brings its own unit.
  "tm.set":            { en: "Two teams", ko: "두 팀으로 겨루기" },
  "tm.setSub":         { en: "Win as one: the better average accuracy wins", ko: "하나 되어 겨뤄요: 평균 정확도가 높은 팀이 이겨요" },
  "tm.setSubPts":     { en: "Win as one: the better average score wins", ko: "하나 되어 겨뤄요: 평균 점수가 높은 팀이 이겨요" },
  "tm.blue":           { en: "Blue team", ko: "파랑 팀" },
  "tm.gold":           { en: "Gold team", ko: "노랑 팀" },
  "tm.green":          { en: "Green team", ko: "초록 팀" },
  "tm.red":            { en: "Red team", ko: "빨강 팀" },
  "tm.purple":         { en: "Purple team", ko: "보라 팀" },
  "tm.pink":           { en: "Pink team", ko: "분홍 팀" },
  // v2.652.0: three to six teams, in rooms of up to thirty
  "tm.setMany":        { en: "Teams", ko: "팀으로 겨루기" },
  "tm.offer":          { en: "{n} of you now. In teams, everyone counts!", ko: "지금 {n}명이에요. 팀으로 겨루면 모두의 점수가 힘이 돼요!" },
  "tm.offerBtn":       { en: "Make {n} teams", ko: "{n}팀으로 나누기" },
  "tm.howMany":        { en: "How many teams", ko: "팀 수" },
  "tm.join":           { en: "Join", ko: "참가" },
  "tm.joinThe":        { en: "Join the {team}", ko: "{team}에 참가" },
  "tm.and":            { en: "{a} and {b}", ko: "{a}과 {b}" },
  "tm.teamsN":        { en: "{n} teams", ko: "{n}개 팀" },
  "tm.chatOnMany":     { en: "The match is now {n} teams.", ko: "이제 {n}팀으로 겨뤄요." },
  "tm.soFarMany":      { en: "· match so far {a}, place {x} of {k}", ko: "· 지금까지 {a}, {k}팀 중 {x}위" },
  "tm.matchSoFarMany": { en: "Match so far", ko: "지금까지" },
  "tm.roundWinMany":   { en: "{team} wins the round with {a}", ko: "{team} 라운드 승리, {a}" },
  "tm.roundShare":     { en: "{team} share the round, {a} each", ko: "{team} 공동 승리, 똑같이 {a}" },
  "tm.matchShare":     { en: "{team} share the win!", ko: "{team} 공동 우승!" },
  "tm.chatMany1":      { en: "Round {round}: Blue team, {a}", ko: "라운드 {round}: 파랑 팀 승리, {a}" },
  "tm.chatMany2":      { en: "Round {round}: Gold team, {a}", ko: "라운드 {round}: 노랑 팀 승리, {a}" },
  "tm.chatMany3":      { en: "Round {round}: Green team, {a}", ko: "라운드 {round}: 초록 팀 승리, {a}" },
  "tm.chatMany4":      { en: "Round {round}: Red team, {a}", ko: "라운드 {round}: 빨강 팀 승리, {a}" },
  "tm.chatMany5":      { en: "Round {round}: Purple team, {a}", ko: "라운드 {round}: 보라 팀 승리, {a}" },
  "tm.chatMany6":      { en: "Round {round}: Pink team, {a}", ko: "라운드 {round}: 분홍 팀 승리, {a}" },
  "tm.chatManyDraw":   { en: "Round {round}: a shared win, {a} each", ko: "라운드 {round}: 공동 승리, 똑같이 {a}" },
  "tm.youAre":         { en: "We are the {team}", ko: "우리는 {team}" },
  "tm.yours":          { en: "our team", ko: "우리 팀" },
  "tm.switch":         { en: "Switch team", ko: "팀 바꾸기" },
  "tm.deal":           { en: "Even up the teams", ko: "팀 고르게 나누기" },
  "tm.dealt":          { en: "New teams, as even as can be.", ko: "실력이 비슷하게 팀을 새로 나눴어요." },
  "tm.few":            { en: "Teams start once there are two players.", ko: "두 명부터 팀으로 겨룰 수 있어요." },
  "tm.last":           { en: "The {team} needs at least one player. Someone else has to join it first.", ko: "{team}에는 적어도 한 명이 있어야 해요. 다른 사람이 먼저 들어와야 해요." },
  "tm.move":           { en: "Move to the {team}", ko: "{team}으로 옮기기" },
  "tm.chatOn":         { en: "The match is now two teams.", ko: "이제 두 팀으로 겨뤄요." },
  "tm.chatOff":        { en: "Teams are off: everyone plays for themselves.", ko: "팀을 풀었어요. 이제 각자 겨뤄요." },
  "tm.soFar":          { en: "· match so far {a} to {b}", ko: "· 지금까지 {a} 대 {b}" },
  "tm.matchSoFar":     { en: "Match so far: Blue {blue}, Gold {gold}", ko: "지금까지: 파랑 {blue}, 노랑 {gold}" },
  "tm.roundWin":       { en: "{team} wins the round, {a} to {b}", ko: "{team} 라운드 승리, {a} 대 {b}" },
  "tm.roundDraw":      { en: "A draw: {a} each", ko: "비겼어요: 똑같이 {a}" },
  "tm.matchWin":       { en: "{team} wins the match!", ko: "{team}이 경기에서 이겼어요!" },
  "tm.matchDraw":      { en: "The match is a draw!", ko: "경기가 비겼어요!" },
  "tm.alone":          { en: "Only the {team} finished this round, so nobody wins it.", ko: "이번 라운드는 {team}만 끝까지 달려서 승부가 없어요." },
  "tm.together":       { en: "All together!", ko: "모두 함께!" },
  "tm.now":            { en: "You're in the {team} now.", ko: "이제 {team}이에요." },
  "tm.draw":           { en: "It's a draw!", ko: "비겼어요!" },
  "tm.you":            { en: "You got {pct}% this round, and it counts for all of us.", ko: "이번 라운드에서 {pct}%를 맞혔어요. 우리 모두의 점수가 돼요." },
  "tm.youPts":        { en: "You got {n} points this round, and they count for all of us.", ko: "이번 라운드에서 {n}점을 얻었어요. 우리 모두의 점수가 돼요.", one: "You got {n} point this round, and it counts for all of us." },
  "tm.first":         { en: "The {team} stamped that verse first!", ko: "{team}이 이 구절을 가장 먼저 완성했어요!" },
  "tm.forTeam":        { en: "For our team!", ko: "우리 팀을 위해!" },
  "tm.oneWin":         { en: "We won it together. We are one!", ko: "함께 이겼어요. 우리는 하나!" },
  "tm.oneLose":        { en: "We ran it together. We are one!", ko: "함께 달렸어요. 우리는 하나!" },
  "tm.oneDraw":        { en: "Side by side to the end. We are one!", ko: "끝까지 나란히! 우리는 하나!" },
  "tm.chatBlue":       { en: "Round {round}: Blue team, {a} to {b}", ko: "라운드 {round}: 파랑 팀 승리, {a} 대 {b}" },
  "tm.chatGold":       { en: "Round {round}: Gold team, {a} to {b}", ko: "라운드 {round}: 노랑 팀 승리, {a} 대 {b}" },
  "tm.chatDraw":       { en: "Round {round}: a draw, {a} each", ko: "라운드 {round}: 무승부, 똑같이 {a}" },
  "race.teamPlace":    { en: "Place {x} of {k}, {n} words behind", ko: "{k}팀 중 {x}위, {n}단어 뒤", one: "Place {x} of {k}, {n} word behind" },
  "race.teamFirst":    { en: "Our team is in front, by {n} words!", ko: "우리 팀이 {n}단어 앞서요!", one: "Our team is in front, by {n} word!" },
  "race.teamLevelMany": { en: "Our team is level with the front!", ko: "우리 팀이 선두와 나란히 달려요!" },
  "race.packAll":      { en: "Everybody on the road: {n} racers", ko: "함께 달리는 {n}명" },
  "race.teamLead":     { en: "We're {n} words ahead, together", ko: "우리 팀이 {n}단어 앞서 있어요", one: "We're {n} word ahead, together" },
  "race.teamChase":    { en: "We're {n} words behind. We can do this!", ko: "우리 팀이 {n}단어 뒤예요. 할 수 있어요!", one: "We're {n} word behind. We can do this!" },
  "race.teamLevel":    { en: "Both teams are level", ko: "두 팀이 나란히 달려요" },
  "tm.avg":            { en: "{n} on average", ko: "평균 {n}" },
  "tm.avgPts":        { en: "{n} points on average", ko: "평균 {n}점", one: "{n} point on average" },
  "tm.to":             { en: "{a} to {b}", ko: "{a} 대 {b}" },
  "sd.lv.liveSub":     { en: "Shows ✓ and ✗ counts while you recite", ko: "암송하는 동안 ✓·✗ 개수를 보여 줘요" },
  "sd.lv.codeCaption": { en: "Friends join with this code.", ko: "친구는 이 코드로 들어와요." },
  "sd.lv.copyInvite":  { en: "Copy invite", ko: "초대 복사" },
  "sd.lv.inviteFriends": { en: "Invite friends", ko: "친구 초대" },
  "sd.lv.inviteNote":  { en: "Tick friends, then send. They see it on any page of 13 Pages.", ko: "친구를 체크하고 보내세요. 친구는 13 Pages 어느 페이지에서든 초대를 볼 수 있어요." },
  "sd.lv.sendInvites": { en: "Send invites", ko: "초대 보내기" },
  "sd.lv.addBot":      { en: "Add bot", ko: "봇 추가" },
  "sd.lv.easy":        { en: "Easy", ko: "쉬움" },
  "sd.lv.medium":      { en: "Medium", ko: "보통" },
  "sd.lv.hard":        { en: "Hard", ko: "어려움" },
  "sd.lv.host":        { en: "Host", ko: "호스트" },
  "sd.lv.cohost":      { en: "Co-host", ko: "공동 호스트" },
  "sd.lv.offline":     { en: "Offline", ko: "오프라인" },
  "sd.lv.invite":      { en: "Invite", ko: "초대" },
  "sd.lv.openSeat":    { en: "Open seat", ko: "빈자리" },
  "sd.lv.sessionBoard": { en: "Session scoreboard", ko: "세션 점수판" },
  "sd.lv.waitHost":    { en: "Waiting for the host to start", ko: "호스트가 시작하기를 기다리는 중" },
  "sd.lv.start":       { en: "Start match", ko: "경기 시작" },
  "sd.lv.leave":       { en: "Leave", ko: "나가기" },
  "st.lv.hide":        { en: "Hide words", ko: "단어 숨기기" },
  "st.lv.length":      { en: "Round length", ko: "라운드 길이" },
  "st.lv.matchBoard":  { en: "Match points", ko: "경기 점수" },
  "sd.roundsNote":     { en: "The results show between rounds. The next one starts when everyone's ready.", ko: "라운드 사이에 결과가 나와요. 모두 준비되면 다음 라운드가 시작돼요." },
  "sd.roundShort":     { en: "Round {x}/{n}", ko: "{x}/{n}라운드" },   // on phones too narrow for "Round 1 of 3": it stood there as "Round 1 ..."
  "sd.roundOfMatch":   { en: "Round {x} of {n}", ko: "{n}라운드 중 {x}라운드" },
  "sd.nextRound":      { en: "Next round", ko: "다음 라운드" },
  // v2.259.0: the results stay until everyone is ready (ready.js).
  "rd.btn":            { en: "Ready", ko: "준비 완료" },
  "rd.countNext":      { en: "{n} of {total} ready for the next round.", ko: "다음 라운드 준비 완료: {total}명 중 {n}명" },
  "rd.countLobby":     { en: "{n} of {total} ready to go back to the lobby.", ko: "로비로 갈 준비 완료: {total}명 중 {n}명" },
  "rd.wait":           { en: "You're ready. Waiting for {name}.", ko: "나는 준비됐어요. {name}님을 기다리고 있어요." },
  "rd.waitMore":       { en: "You're ready. Waiting for {name} and {n} more.", ko: "나는 준비됐어요. {name}님 외 {n}명을 기다리고 있어요." },
  "rd.hostAway":       { en: "The host seems to be away. Anyone who's ready can move on.", ko: "호스트가 자리를 비운 것 같아요. 준비된 사람이 넘어갈 수 있어요." },
  "rd.all":            { en: "Everyone's ready!", ko: "모두 준비됐어요!" },
  "rd.goNext":         { en: "Here comes the next round!", ko: "다음 라운드로 갑니다!" },
  "rd.goLobby":        { en: "Back to the lobby!", ko: "로비로 갑니다!" },
  "rd.aloneNext":      { en: "The next round starts when you're ready.", ko: "준비되면 바로 다음 라운드를 시작해요." },
  "rd.aloneLobby":     { en: "Back to the lobby when you're ready.", ko: "준비되면 바로 로비로 돌아가요." },
  "rd.toLobby":        { en: "Back to the lobby", ko: "로비로 돌아가기" },
  "sd.matchWinner":    { en: "Match winner: {name} — {n} session pts", ko: "경기 우승: {name} — 세션 {n}점", one: "Match winner: {name} — {n} session pt" },
  /* ── v2.40.0 (Wave 4c — the owner's testing note #20): the
     recaps. The Korean lines are Muse's drafts, as
     everywhere in this table. ── */
  "sd.recapH":         { en: "Round recap", ko: "라운드 요약" },
  "sd.gameRecapH":     { en: "Game recap", ko: "게임 요약" },
  "sd.recapYou":       { en: "You got {pct}% this round and earned {pts}", ko: "이번 라운드에서 {pct}%로 {pts}을 얻었어요" },
  "sd.recapRunners":   { en: "Runners-up", ko: "다음 순위" },
  "sd.soloNextRound":  { en: "Next round", ko: "다음 라운드" },
  /* ── Stamp the Word (v2.28.0 — the owner, 21 Dec 2026). Stamp's
     page reuses the shared sd.* lobby strings for everything
     the two games say identically (joins, leaves, menus, chat);
     the keys below are Stamp's own. Korean is a draft, like
     v2.21.0's, native proofread still owed. ── */
  "st.tagline":        { en: "The verse is on the page — with some words missing. Stamp in the missing words, race the clock, and pile up the points.", ko: "구절은 페이지에 있지만 단어가 빠져 있어요. 빠진 단어를 찍어 넣고, 시계와 겨루며, 점수를 쌓으세요." },
  "st.roundInProgress": { en: "Round in progress", ko: "라운드 진행 중" },
  "st.roundLabel":     { en: "{label} — stamp the missing words", ko: "{label} — 빠진 단어를 찍어요" },   // v2.56.6: Stamp said "reciting from memory"
  "st.mpH":            { en: "Multiplayer", ko: "멀티플레이" },
  /* v2.61.1: round-length buttons (were "60s" in Korean too). */
  "st.lenAuto":      { en: "Auto", ko: "자동" },
  "st.len60":        { en: "60s", ko: "60초" },
  "st.len90":        { en: "90s", ko: "90초" },
  "st.len120":       { en: "120s", ko: "120초" },
  "st.len180":       { en: "180s", ko: "180초" },
  "st.settingsH":      { en: "Stamp settings", ko: "말씀 도장 설정" },
  "st.hidePre":        { en: "Hide: ", ko: "숨기기: " },
  "st.hidePost":       { en: " of the words", ko: "의 단어" },
  "st.hideNoteRoom":   { en: "Everyone in the room sees the same blanks, set by the host or a co-host.", ko: "방 안의 모두가 같은 빈칸을 봐요. 호스트나 공동 호스트가 정해요." },
  "st.lenLabel":       { en: "Round length", ko: "라운드 길이" },
  "st.roundsLabel":    { en: "Rounds", ko: "라운드 수" },
  "st.roundsNote":     { en: "Each round carries on where the last one stopped, and points add up.", ko: "라운드마다 지난 라운드가 멈춘 곳에서 이어지고, 점수는 쌓여요." },
  // v2.138.0: win back your words, the last round of a match
  "st.backNote":       { en: "The last round starts with the words you missed.", ko: "마지막 라운드는 놓친 단어부터 시작해요." },
  "st.oneRoundNote":   { en: "One round, and points add up as you go.", ko: "한 라운드 동안 점수를 쌓아요." },
  "st.backTitle":      { en: "Last round: win back your words", ko: "마지막 라운드: 놓친 단어 되찾기" },
  "st.backFirst":      { en: "First, the {n} words you missed. Then on with the passage.", ko: "먼저 놓친 단어 {n}개부터 해요. 그다음은 본문을 이어서 해요.", one: "First, the {n} word you missed. Then on with the passage." },
  "st.backNone":       { en: "You missed nothing, so it's straight on with the passage.", ko: "놓친 단어가 없어요! 바로 본문을 이어서 해요." },
  "st.backMark":       { en: "Win it back", ko: "되찾기" },
  "st.wonBack":        { en: "Won back!", ko: "되찾았어요!" },
  "st.backDone":       { en: "That's all of them. On with the passage!", ko: "모두 했어요. 이제 본문을 이어서 해요!" },
  "st.wordsAllWon":    { en: "You won back all {n} words you missed!", ko: "놓친 단어 {n}개를 모두 되찾았어요!", one: "You won back the {n} word you missed!" },
  "st.wordsKeyWon":    { en: "Green ones you won back.", ko: "초록 단어는 되찾은 단어예요." },
  "st.kindLabel":      { en: "Match", ko: "경기 방식" },
  "st.kindTimed":      { en: "Timed rounds", ko: "시간 제한" },
  "st.kindWhole":      { en: "Whole passage", ko: "본문 전체" },
  "st.autoNote":       { en: "Auto is {t} a round, enough for an average player to get through these verses.", ko: "자동은 라운드당 {t}, 보통 속도로 이 본문을 다 할 수 있는 시간이에요." },
  "st.wholeNote":      { en: "No time limit. Every verse once, first to last. It ends when you finish the last one.", ko: "시간 제한이 없어요. 첫 절부터 마지막 절까지 한 번씩 하고, 마지막 절을 마치면 끝나요." },
  "st.wholeNoteRoom":  { en: "No time limit. Every verse once, first to last. It ends when everyone has finished.", ko: "시간 제한이 없어요. 첫 절부터 마지막 절까지 한 번씩 하고, 모두 마치면 끝나요." },
  "st.lobbyWhole":     { en: "{pct}% hidden · whole passage, no time limit", ko: "{pct}% 숨김 · 본문 전체, 시간 제한 없음" },
  "st.kindChangedWhole": { en: "{name} set the match to the whole passage.", ko: "{name}님이 경기를 본문 전체로 바꿨어요." },
  "st.kindChangedTimed": { en: "{name} set the match to timed rounds.", ko: "{name}님이 경기를 시간 제한으로 바꿨어요." },
  "st.timeSoFar":      { en: "Time so far", ko: "지금까지" },
  "st.waitWhole":      { en: "You finished! {n} players are still going.", ko: "다 마쳤어요! 아직 {n}명이 하고 있어요.", one: "You finished! {n} player is still going." },
  "st.spectateWhole":  { en: "You're watching this match. You'll have a seat in the next one.", ko: "이번 경기는 관전 중이에요. 다음 경기부터 자리에 앉아요." },
  "st.idleWarn":       { en: "The others are done. Stamp a word within {s} seconds to keep going.", ko: "다른 사람들은 끝났어요. 계속하려면 {s}초 안에 도장을 찍어 주세요.", one: "The others are done. Stamp a word within {s} second to keep going.", count: "s" },
  "st.wholeStop":      { en: "That's it!", ko: "여기까지!" },
  "st.wholeDone":      { en: "All {n} verses done in {t}.", ko: "{n}절을 모두 {t} 만에 마쳤어요.", one: "{n} verse done in {t}." },
  "st.wholePart":      { en: "You got through {x} of {n} verses in {t}.", ko: "{n}절 중 {x}절을 {t} 동안 했어요.", one: "You got through {x} of {n} verse in {t}." },
  "st.endWhole":       { en: "Finish here", ko: "여기서 마치기" },
  "st.endWholeAsk":    { en: "Finish here and see your score?", ko: "여기서 마치고 점수를 볼까요?" },
  "st.keepLine":       { en: "You're part way through {ref}: verse {x} of {n}.", ko: "{ref} 하던 중이에요: {n}절 중 {x}번째 절." },
  "st.keepGo":         { en: "Carry on", ko: "이어서 하기" },
  "st.keepDrop":       { en: "Forget it", ko: "지우기" },
  "st.lobbySettings":  { en: "{pct}% hidden · {t} a round · {rounds} rounds", ko: "{pct}% 숨김 · 라운드당 {t} · {rounds}라운드", one: "{pct}% hidden · {t} a round · {rounds} round", count: "rounds" },
  /* v2.41.0 (Wave 4d — the owner's testing note #23): the word
     bank, a room setting ON by default. Korean is Muse's
     draft, as everywhere. */
  "st.bankLabel":      { en: "Missing words", ko: "빠진 단어" },
  "st.bankNote":       { en: "Tap the missing words in order. Each wrong tap in a row brings a longer pause, 4 seconds at most.", ko: "빠진 단어를 순서대로 누르세요. 틀린 단어를 잇달아 누를수록 쉬는 시간이 길어져요. 길어도 4초예요." },
  "st.roundOf":        { en: "Round {x} of {n}", ko: "{n}라운드 중 {x}라운드" },
  "st.matchBoard":     { en: "Match points", ko: "경기 점수" },
  "st.noPointsYet":    { en: "No points yet — the board fills as the rounds land.", ko: "아직 점수가 없어요 — 라운드가 끝나면 게시판이 채워져요." },
  "st.roundH":         { en: "Stamp the words", ko: "단어를 찍으세요" },
  "st.skipBtn":        { en: "Skip verse", ko: "구절 건너뛰기" },
  "st.firstStamp":     { en: "{name} stamped that verse first!", ko: "{name}님이 그 구절을 가장 먼저 완성했어요!" },
  "st.sequenceDone":   { en: "You finished every verse!", ko: "모든 구절을 마쳤어요!" },
  "st.spectating":     { en: "You're watching this round — you'll be seated from the next round.", ko: "이번 라운드는 관전 중이에요 — 다음 라운드부터 자리에 앉아요." },
  /* v2.39.0 (Wave 4b — note #19): the finished-sequence
     waiting line in Stamp's round panel. Korean is Muse's
     draft, as everywhere. */
  "st.waitLine":       { en: "Waiting for the others.", ko: "다른 사람들을 기다리는 중이에요." },
  "st.watchingPill":   { en: "Watching", ko: "관전 중" },
  "st.gap":           { en: "missing word", ko: "빠진 단어" },
  "st.standingsH":     { en: "Scoreboard", ko: "점수판" },
  "st.thRound":        { en: "Round", ko: "라운드" },
  "st.thTotal":        { en: "Total", ko: "합계" },
  "st.nextRound":      { en: "Next round", ko: "다음 라운드" },
  "st.finalLine":      { en: "That was the final round.", ko: "마지막 라운드였어요." },
  "st.matchWinner":    { en: "{name} wins the match with {n} pts!", ko: "{name}님이 {n}점으로 경기에서 이겼어요!", one: "{name} wins the match with {n} pt!" },
  /* ── v2.40.0 (Wave 4c — the owner's testing note #20): the
     recaps, Stamp's own keys (its F&V twin reuses the
     sd.* set). Korean is a draft, as everywhere. ── */
  // v2.304.0: the badge after a round (stamp-titles.js), each name from the Bible
  "st.b.clean":       { en: "Without spot!", ko: "점도 없고 흠도 없다!" },
  "st.b.sealed":      { en: "Sealed to the end!", ko: "끝까지 인을 쳤다!" },
  "st.b.swift":       { en: "Quick to hear!", ko: "듣기를 속히 한다!" },
  "st.b.steps":       { en: "Steady steps!", ko: "걸음마다 굳건하다!" },
  "st.b.found":       { en: "Lost and found!", ko: "잃은 것을 찾았다!" },
  "st.b.strong":      { en: "From strength to strength!", ko: "힘을 얻고 더 얻는다!" },
  "st.b.whole":       { en: "Not one is missing!", ko: "하나도 빠진 것이 없다!" },
  "st.b.again":       { en: "Up again!", ko: "일곱 번 넘어져도 다시!" },
  "st.b.lamp":        { en: "Faithful in little!", ko: "작은 일에 충성한다!" },
  "st.b.deep":        { en: "Into the deep!", ko: "깊은 데로 가라!" },
  "st.b.kept":        { en: "Treasured in the heart!", ko: "마음에 지켰다!" },
  "st.b.listen":      { en: "Sat and listened!", ko: "발 아래 앉아 들었다!" },
  "st.b.voice":       { en: "With one voice!", ko: "한 마음 한 입으로!" },
  "st.b.stones":      { en: "Living stones!", ko: "산 돌처럼 세워진다!" },
  "st.b.cord":        { en: "A threefold cord!", ko: "끊어지지 않는 삼겹줄!" },
  "st.recapH":         { en: "Round recap", ko: "라운드 요약" },
  "st.gameRecapH":     { en: "Game recap", ko: "게임 요약" },
  "st.recapYou":       { en: "You earned {pts} this round", ko: "이번 라운드에서 {pts}을 얻었어요" },
  "st.recapRunners":   { en: "Runners-up", ko: "다음 순위" },
  "st.matchTie":       { en: "It's a tie at the top — {n} pts each!", ko: "공동 1위예요! 각 {n}점!", one: "It's a tie at the top — {n} pt each!" },
  "st.yourScore":      { en: "Your score", ko: "내 점수" },
  /* v2.89.0: the solo result waits for you; the running score and the
     line for a wrong word. */
  "st.soloNextLine":   { en: "Tap Next round when you're ready.", ko: "준비되면 다음 라운드를 누르세요." },
  "st.liveScore":      { en: "{n} pts", ko: "{n}점", one: "{n} pt" },
  "st.notNext":        { en: "Not this word. Look again!", ko: "이 단어가 아니에요. 다시 보세요!" },
  "st.notNextRest":    { en: "Take a breath, then look again.", ko: "숨을 고르고 다시 보세요." },
  "st.soloFinal":      { en: "Final score: {n} pts", ko: "최종 점수: {n}점", one: "Final score: {n} pt" },
  "st.soloRoundScore": { en: "Round {x} of {n} — {pts} pts", ko: "{n}라운드 중 {x}라운드 — {pts}점", one: "Round {x} of {n} — {pts} pt", count: "pts" },
  /* v2.98.0 (the owner, 24 Dec 2026: build the ideas): rounds carry on, runs
     earn extra, the first-letter hint, missed words, saved results. */
  "st.liveStreakBonus": { en: "{n} in a row! +{x} a word", ko: "{n}연속 정답! 단어마다 +{x}점" },
  "st.carryOn":        { en: "Carrying on from {ref}.", ko: "{ref}부터 이어서 해요." },
  "st.wordsH":         { en: "{n} words to look at again", ko: "다시 볼 단어 {n}개", one: "{n} word to look at again" },
  "st.wordsNone":      { en: "No words missed. Well stamped!", ko: "놓친 단어가 없어요. 잘했어요!" },
  "st.wordsKey":       { en: "Red words are the ones you missed.", ko: "빨간 단어가 놓친 단어예요." },
  "st.wordsClear":     { en: "{n} more verses with nothing missed.", ko: "놓친 단어가 없는 구절이 {n}개 더 있어요.", one: "{n} more verse with nothing missed." },
  "st.yourVerses":     { en: "Your last match", ko: "지난 경기" },
  "st.seeWords":       { en: "Words you missed: {n}", ko: "놓친 단어 {n}개 보기" },
  "st.seeWordsNone":   { en: "See your verses", ko: "내 구절 보기" },
  "st.lastMatch":      { en: "Last match: {n} pts.", ko: "지난 경기: {n}점.", one: "Last match: {n} pt." },
  "st.bestFirst":      { en: "{n} is your score to beat with these settings.", ko: "이 설정에서 넘어야 할 점수는 {n}점이에요." },
  "st.bestNew":        { en: "New best with these settings! It was {n}.", ko: "이 설정에서 최고 기록이에요! 이전 기록은 {n}점이었어요." },
  "st.bestIs":         { en: "Your best with these settings is {n}.", ko: "이 설정의 최고 기록은 {n}점이에요." },
  "st.fixed":          { en: "{n} words you once missed are now right.", ko: "전에 놓쳤던 단어 {n}개를 맞혔어요.", one: "{n} word you once missed is now right." },
  "st.sooner":         { en: "Back in Your verses tomorrow: {refs}.", ko: "내일 ‘내 구절’에 다시 나와요: {refs}." },
  "st.saveGuest":      { en: "Sign in to keep your best scores and the words you missed.", ko: "로그인하면 최고 점수와 놓친 단어가 저장돼요." },
  /* v2.101.0: the words slammed on the screen */
  "st.sealed":         { en: "Sealed!", ko: "도장 쾅!" },
  "st.allSealed":      { en: "All sealed!", ko: "모두 도장 쾅!" },
  "st.time":           { en: "Time!", ko: "시간 끝!" },
  "st.newBest":        { en: "New best!", ko: "최고 기록!" },
  "st.practiseLabel":  { en: "Your missed words", ko: "놓친 단어 연습" },
  "st.statsH":         { en: "Stamp the Word", ko: "말씀 도장" },
  "st.statMatches":    { en: "Matches: ", ko: "경기: " },
  "st.statWords":      { en: "Words stamped: ", ko: "찍은 단어: " },
  "st.statRun":        { en: "Most in a row: ", ko: "최다 연속 정답: " },
  "st.practiseH":      { en: "Missed in Stamp the Word", ko: "말씀 도장에서 놓친 단어" },
  "st.practiseP":      { en: "Stamp a word right and it leaves this list.", ko: "맞히면 이 목록에서 빠져요." },
  "st.practiseBtn":    { en: "Practise these words", ko: "이 단어들 연습하기" },
  "st.practiseMore":   { en: "And {n} more verses.", ko: "그리고 구절 {n}개 더 있어요.", one: "And {n} more verse." },
  "st.timeUp":         { en: "The round is over.", ko: "라운드가 끝났어요." },
  "st.firstYou":       { en: "You stamped that verse first!", ko: "이 구절을 가장 먼저 완성했어요!" },
  "st.recapWhole":     { en: "You earned {pts}", ko: "{pts}을 얻었어요" },
  /* ── impostor page (impostor.html) ── */
  "imp.tagline":       { en: "Everyone knows the word but the impostor(s). Find who's pretending.", ko: "임포스터(들)만 단어를 몰라요. 가짜를 찾아내세요." },
  "imp.setupH":        { en: "Play Impostor", ko: "임포스터 플레이" },
  "imp.createRoom":    { en: "Create a match", ko: "경기 만들기" },
  "imp.how1": { en: "Everyone gets the secret word except the impostor(s). From 7 players there are two.", ko: "임포스터(들)만 빼고 모두 비밀 단어를 받아요. 7명부터는 임포스터가 두\u00a0명이에요." },
  "imp.how2": { en: "Everyone writes a clue at once. Read them one by one, then debate.", ko: "모두 동시에 단서를 써요. 하나씩 읽어 본 뒤 토론하세요." },
  "imp.how3": { en: "Vote, hear them out, then decide together: send them away or not?", ko: "투표하고, 뽑힌 사람의 말을 들은 뒤 내보낼지 함께 결정하세요." },
  "imp.how4": { en: "At night, the impostor(s) can take somebody out (from 4 players). The first night is safe.", ko: "밤에는 임포스터(들)가 한\u00a0명을 탈락시킬 수 있어요(4명부터). 첫날 밤은 안전해요." },
  "imp.cineRound":     { en: "Round {round} · {name}", ko: "라운드 {round} · {name}" },
  "imp.cineRoundOnly": { en: "Round {round}", ko: "라운드 {round}" },
  "imp.cineOne":       { en: "One of you is the impostor.", ko: "우리 중 한 명은 임포스터예요." },
  "imp.cineTap":       { en: "Tap your card, or hold it for a quick look", ko: "카드를 누르세요. 누르고 있으면 그동안만 보여요" },
  "imp.cineReady":     { en: "I'm ready", ko: "준비됐어요" },
  "imp.cineDebate":    { en: "Debate", ko: "토론" },
  "imp.cineDebateSub": { en: "Whose clue didn't fit?", ko: "누구의 단서가 어색했나요?" },
  "imp.allVoted": { en: "All votes are in!", ko: "모두 투표했어요!" },
  "imp.allClues": { en: "All clues are in!", ko: "단서가 다 모였어요!" },
  "imp.timeToVote": { en: "Time to vote!", ko: "이제 투표해요!" },
  "imp.guessIn": { en: "The guess is in!", ko: "답을 골랐어요!" },
  "imp.nightOver": { en: "The night is over", ko: "밤이 지났어요" },
  "tm.left": { en: "{n} seconds left", ko: "{n}초 남았어요", one: "{n} second left" },
  "tm.in": { en: "All in!", ko: "모두 끝!" },
  "imp.voteLast": { en: "Last chance to vote!", ko: "마지막 투표 기회예요!" },
  "imp.cineVoteSub": { en: "Secret until everyone has voted.", ko: "모두 투표할 때까지 비밀이에요." },
  /* ── Classic or Overworld (fv-overworld.js) ── */
  "ow.ask":       { en: "Which race shall we drive?", ko: "어떤 경주로 달릴까요?" },
  "ow.asked":     { en: "The race the host picked", ko: "호스트가 고른 경주" },
  "ow.classic":   { en: "Classic", ko: "클래식" },
  "ow.classicP":  { en: "Type the verse to move your car.", ko: "말씀을 입력하면 차가 달려요." },
  "ow.over":      { en: "Universe", ko: "유니버스" },
  "ow.overP":     { en: "Drive it yourself and pick the next words.", ko: "직접 운전하며 다음 말씀을 골라요." },
  "ow.most":      { en: "Up to {n} players.", ko: "최대 {n}명." },
  "ow.host":      { en: "The host picks the race.", ko: "경주는 호스트가 골라요." },
  "ow.verse":     { en: "You race through {v}.", ko: "{v} 말씀으로 달려요." },
  "ow.near":      { en: "The verses you picked don't fit a race, so you drive through {v}.", ko: "고른 구절은 경주에 맞지 않아서 {v} 말씀으로 달려요." },
  "ow.chance":    { en: "The verse is drawn at the start.", ko: "구절은 시작할 때 뽑아요." },
  "ow.laps":      { en: "Laps", ko: "바퀴 수" },
  "ow.other":     { en: "Another verse", ko: "다른 구절" },
  "ow.many":      { en: "There are {n} of you and the Universe race has room for 8, so you race Classic for now.", ko: "지금 {n}명이에요. 유니버스 경주는 8명까지라서 지금은 클래식으로 달려요." },
  "ow.flat":      { en: "{name}'s device can't show 3D, so you race Classic together.", ko: "{name}님의 기기는 3D를 보여 줄 수 없어서 클래식으로 함께 달려요." },
  "ow.flatMe":    { en: "This device can't show 3D, so you race Classic.", ko: "이 기기는 3D를 보여 줄 수 없어서 클래식으로 달려요." },
  "ow.bots":      { en: "The road has room for 8, so {n} bots sit this one out.", ko: "길에는 8명까지 설 수 있어서 봇 {n}명은 쉬어요.", one: "The road has room for 8, so {n} bot sits this one out." },
  "ow.on":        { en: "At the circuit now, with {v}. The next race starts from here.", ko: "지금 {v} 말씀으로 경주장에서 달리고 있어요. 다음 경주는 여기서 시작해요." },
  "ow.wait":      { en: "Still at the circuit: {names}. Start when they're back.", ko: "아직 경주장에 있어요: {names}. 돌아오면 시작하세요." },
  "ow.chat":      { en: "Off to the race day circuit!", ko: "경주장으로 출발해요!" },
  "ow.go":        { en: "Off to the race day circuit!", ko: "경주장으로 출발해요!" },
  "ow.stay":      { en: "Stay in the lobby", ko: "로비에 남기" },
  "ow.stop":      { en: "Cancel", ko: "취소" },
  "ow.slow":      { en: "This is taking longer than usual. The race waits for you a little.", ko: "평소보다 오래 걸리고 있어요. 경주가 조금 기다려 줘요." },
  "ow.noGo":      { en: "The circuit didn't open on this device, so the next race here is Classic.", ko: "이 기기에서 경주장이 열리지 않았어요. 다음 경주는 클래식으로 달려요." },
  "ow.late":      { en: "The circuit took too long to open here, so you're back in the lobby.", ko: "경주장을 여는 데 너무 오래 걸려서 로비로 돌아왔어요." },
  "ow.one":       { en: "Everybody sealed {v}. We are one!", ko: "모두 함께 {v} 말씀을 인쳤어요. 우리는 하나!" },
  "ow.sealed":    { en: "{n} of {m} sealed {v} in the last race.", ko: "지난 경주에서 {m}명 중 {n}명이 {v} 말씀을 인쳤어요." },
  "ow.raced":     { en: "The last race went through {v}.", ko: "지난 경주는 {v} 말씀으로 달렸어요." },
  "trk.surprise":      { en: "A surprise", ko: "깜짝 트랙" },
  "trk.none":          { en: "No votes yet. Without one, a track is drawn at the start.", ko: "아직 투표가 없어요. 투표가 없으면 시작할 때 뽑아요." },
  "trk.level":         { en: "Level: {names}. One is drawn at the start.", ko: "동점이에요: {names}. 시작할 때 하나를 뽑아요." },
  "trk.leads":         { en: "Your vote. In front: {name}.", ko: "내가 투표한 트랙이에요. 지금 1위: {name}" },
  "trk.goesOn":        { en: "Goes on from where you got to.", ko: "지난번에 도착한 곳부터 이어져요." },
  "trk.ask":           { en: "Where shall we race? The track with the most votes wins.", ko: "어디에서 달릴까요? 표가 가장 많은 트랙으로 정해져요." },
  "trk.voted":         { en: "Your vote is in. Tap another track to change it.", ko: "투표했어요. 다른 트랙을 누르면 바꿀 수 있어요." },
  "trk.askSolo":       { en: "Where do you want to race?", ko: "어디에서 달릴까요?" },
  "trk.votes":         { en: "Votes: {n}", ko: "투표 {n}표" },
  "trk.here":          { en: "Today we race here", ko: "오늘 달릴 곳" },
  "trk.skip":          { en: "Skip", ko: "건너뛰기" },
  "trk.circuit":       { en: "Race day circuit", ko: "경주장" },
  "trk.mountain":      { en: "Mountain", ko: "산" },
  "trk.outback":  { en: "Outback", ko: "아웃백" },
  "trk.beach":    { en: "Beach road", ko: "해변 도로" },
  "trk.harvest":  { en: "Harvest Field", ko: "추수 들판" },
  "trk.city":     { en: "Night city", ko: "밤의 도시" },
  "trk.blossom":  { en: "Blossom valley", ko: "꽃 피는 골짜기" },
  "imp3d.ask":         { en: "Where shall we play? Tap a place to see it and vote.", ko: "어디에서 할까요? 장소를 누르면 미리 보고 투표해요." },
  "imp3d.voted":       { en: "Your vote is in. Tap another place to change it.", ko: "투표했어요. 다른 장소를 누르면 바꿀 수 있어요." },
  "imp3d.votes":       { en: "Votes: {n}", ko: "투표 {n}표" },
  "imp3d.study":       { en: "The detective's room", ko: "탐정의 방" },
  "imp3d.village":     { en: "Village Square", ko: "마을 광장" },
  "imp3d.library":     { en: "The old library", ko: "오래된 도서관" },
  "imp3d.train":       { en: "The night train", ko: "야간열차" },
  "imp3d.lodge":       { en: "The snowy lodge", ko: "눈 내리는 산장" },
  "imp3d.bridge":      { en: "Sydney Harbour Bridge", ko: "시드니 하버 브리지" },
  "imp3d.camp":        { en: "The forest camp", ko: "숲속 캠프" },
  "imp.cineTie":       { en: "It's a tie.", ko: "동점이에요." },
  "imp.cineVoteIn":    { en: "The votes are in.", ko: "투표가 끝났어요." },
  "imp.cineChose":     { en: "The room chose {name}.", ko: "모두의 선택은 {name}님." },
  "imp.cineInnocent":  { en: "{name} is innocent.", ko: "{name}님은 임포스터가 아니에요." },
  "imp.cineImpWas":    { en: "The impostor is…", ko: "임포스터는…" },
  "imp.cineWas":       { en: "{name} was the impostor!", ko: "{name}님이 임포스터였어요!" },
  "imp.cineStake":     { en: "If it's right, the impostor wins.", ko: "맞히면 임포스터가 이겨요." },
  "imp.cineStake2":    { en: "If it's right, the impostors win.", ko: "맞히면 임포스터가 이겨요." },
  "imp.cineLast":      { en: "One last guess decides the round.", ko: "마지막 추측 한 번에 승부가 달렸어요." },
  "imp.cineGuess":     { en: "{name}'s guess", ko: "{name}님의 추측" },
  "imp.cineNoGuess":   { en: "No guess", ko: "추측하지 못했어요" },
  "imp.cineRight":     { en: "That's the word!", ko: "정답이에요!" },
  "imp.cineWrong":     { en: "That's not the word!", ko: "정답이 아니에요!" },
  "imp.cineWordWas":   { en: "The word was", ko: "정답은" },
  "imp.sessionTally": { en: "Rounds won", ko: "이긴 라운드" },
  "imp.botsCanImp":    { en: "Bots can be impostors", ko: "봇도 임포스터가 될 수 있어요" },
  "imp.startRound":    { en: "Start round", ko: "라운드 시작" },
  "imp.showCard":      { en: "Show my card", ko: "내 카드 보기" },
  "imp.hideCard":      { en: "Hide my card", ko: "내 카드 숨기기" },
  "imp.cluesH":        { en: "Clues", ko: "단서" },
  "imp.cluePh":        { en: "Your clue — up to five words…", ko: "내 단서 — 다섯 단어까지…" },
  "imp.giveClue":      { en: "Give clue", ko: "단서 주기" },
  "imp.endDebate": { en: "End debate, vote now", ko: "토론 끝, 바로 투표" },
  "imp.readyBtn": { en: "Ready to vote", ko: "투표 준비됐어요" },
  "imp.readyUndo": { en: "Wait, not yet", ko: "잠깐, 아직이에요" },
  "imp.readyCount": { en: "{n} of {total} ready. The vote starts when everyone is.", ko: "{total}명 중 {n}명 준비됐어요. 모두 준비되면 투표를 시작해요." },
  "imp.readyWait": { en: "You're ready. {n} of {total} so far.", ko: "나는 준비됐어요. 지금까지 {total}명 중 {n}명이에요." },
  "imp.readyAlone": { en: "The vote starts when you're ready.", ko: "준비되면 바로 투표를 시작해요." },
  "imp.readyNobody": { en: "No one left to wait for. The vote starts soon.", ko: "기다릴 사람이 없어요. 곧 투표를 시작해요." },
  "imp.readyMark": { en: "ready", ko: "준비됨" },
  "imp.votedMark": { en: "voted", ko: "투표함" },
  "imp.voteAgain": { en: "Tap again to vote", ko: "한 번 더 누르면 투표" },
  "imp.noClue": { en: "no clue", ko: "단서 없음" },
  "imp.votedFor": { en: "Voted for {name}", ko: "{name}님에게 투표" },
  "imp.votedNone": { en: "Didn't vote", ko: "투표 안 함" },
  "imp.again": { en: "Play again", ko: "한 판 더" },
  "imp.waitNext": { en: "Waiting for {name} to start the next round.", ko: "{name}님이 다음 라운드를 시작하길 기다려요." },
  "imp.cineTallyNone": { en: "{n} didn't vote", ko: "{n}명은 투표하지 않았어요" },
  "imp.qSuspect": { en: "I suspect {name}.", ko: "{name}님이 의심스러워요." },
  "imp.qSuspectBtn": { en: "I suspect…", ko: "의심스러운 사람…" },
  "imp.qWhy": { en: "{name}, why that clue?", ko: "{name}님, 왜 그 단서예요?" },
  "imp.qWhyBtn": { en: "Why that clue?", ko: "왜 그 단서예요?" },
  "imp.qTrust": { en: "I trust {name}.", ko: "{name}님을 믿어요." },
  "imp.qTrustBtn": { en: "I trust…", ko: "믿는 사람…" },
  "imp.qNotMe": { en: "It isn't me!", ko: "저 아니에요!" },
  "imp.qAgree": { en: "I agree.", ko: "저도 그렇게 생각해요." },
  "imp.qVote": { en: "Let's vote.", ko: "이제 투표해요." },
  "imp.qPlayed": { en: "Well played!", ko: "잘했어요!" },
  "imp.qFooled": { en: "You fooled me!", ko: "감쪽같이 속았어요!" },
  "imp.qMore": { en: "One more round?", ko: "한 판 더 할까요?" },
  "imp.cineMode": { en: "Cinematic mode", ko: "시네마틱 모드" },
  "imp.cineModeNote": { en: "Every day starts with a night: from 4 players somebody can be taken out, or saved. Turn it off for fast mode.", ko: "하루가 밤으로 시작해요. 4명부터는 밤에 누군가 탈락하거나 구해져요. 끄면 빠른 모드예요." },
  "imp.moreSettings": { en: "More settings", ko: "설정 더 보기" },
  "imp.fastMode": { en: "Fast mode", ko: "빠른 모드" },
  "imp.impsOne": { en: "1 impostor", ko: "임포스터 1명" },
  "imp.impsForNow": { en: "1 impostor for now, 2 from {min} players", ko: "지금은 임포스터 1명, {min}명부터 2명" },
  "imp.rolesGuard": { en: "Guardian", ko: "수호자" },
  "imp.rolesBoth": { en: "Guardian and Watchman", ko: "수호자와 파수꾼" },
  "imp.impsTwo": { en: "2 impostors", ko: "임포스터 2명" },
  "imp.countLabel": { en: "Impostors", ko: "임포스터 수" },
  "imp.countNeed": { en: "One for now. With {n} more players there are two.", ko: "지금은 한 명이에요. {n}명 더 있으면 두\u00a0명이 돼요.", one: "One for now. With {n} more player there are two." },
  "imp.countPeople": { en: "One for now, because bots can't be impostors. Two need at least {min} people.", ko: "봇이 임포스터가 될 수 없어서 지금은 한 명이에요. 두 명은 사람이 {min}명 이상일 때 돼요." },
  "imp.countMay": { en: "Always one. Pick 2 for two from {min} players, in a longer round.", ko: "항상 한 명이에요. 2를 고르면 {min}명부터 두 명이 되고, 라운드가 길어져요." },
  "imp.countTwo": { en: "The two know each other. A longer round, up to {votes} votes.", ko: "두 사람은 서로를 알아요. 투표를 최대 {votes}번 하는 긴 라운드예요." },
  "imp.eventBackToOne": { en: "Fewer than {min} players now, so it's back to one impostor.", ko: "이제 {min}명보다 적어서 임포스터는 다시 한 명이에요." },
  "imp.cineTwo": { en: "Two of you are impostors.", ko: "우리 중 두 명은 임포스터예요." },
  "imp.goalBoth": { en: "The civilians win by finding both. The impostors win if they match the others in number, if one stays hidden to the end, or if the last one found guesses the word.", ko: "시민은 두 명을 모두 찾으면 이겨요. 임포스터는 나머지와 수가 같아지거나, 한 명이라도 끝까지 숨거나, 마지막에 잡힌 임포스터가 단어를 맞히면 이겨요." },
  "imp.voteOf": { en: " · Vote {n} of {total}", ko: " · 투표 {n}/{total}" },
  "imp.hRound": { en: "Round {round}", ko: "라운드 {round}" },
  "imp.hClues": { en: "Write your clue", ko: "단서를 쓰세요" },
  "imp.hWait": { en: "The others are writing", ko: "다른 사람들이 쓰는 중이에요" },
  "imp.hReveal": { en: "The clues", ko: "단서 공개" },
  "imp.hDebate": { en: "Talk it over", ko: "토론하세요" },
  "imp.hSteal": { en: "Caught!", ko: "잡혔어요!" },
  "imp.hResults": { en: "The reveal", ko: "정체 공개" },
  "imp.nightFalls": { en: "Night falls…", ko: "밤이 됐어요…" },
  "imp.nightQuiet": { en: "A quiet night. Nobody is taken out with fewer than {min} players.", ko: "조용한 밤이에요. {min}명보다 적으면 아무도 탈락하지 않아요." },
  "imp.nightAsk": { en: "Tap one player", ko: "한 명을 누르세요" },
  "imp.marksRight": { en: "Marks right: {n} of {total}", ko: "맞은 표시: {total}개 중 {n}개" },
  "imp.nightsRight": { en: "Night guesses right: {n} of {total}", ko: "맞은 밤 짐작: {total}번 중 {n}번" },
  // Private marks (v2.505.0): one sign, two words, by the player's own part. About the same length in both.
  "imp.markSuspicious": { en: "Suspicious", ko: "의심" },
  "imp.markInnocent": { en: "Innocent", ko: "결백" },
  "imp.markTarget": { en: "Target", ko: "표적" },
  "imp.markOnto": { en: "Onto me", ko: "눈치챔" },
  "imp.markOnly": { en: "Only you see your marks.", ko: "표시는 나만 볼 수 있어요." },
  "imp.markTip": { en: "Tap a player to mark them. Only you see it.", ko: "플레이어를 누르면 표시할 수 있어요. 나만 보여요." },
  "imp.markWho": { en: "Mark {name}", ko: "{name}님에게 표시하기" },
  "imp.signEye": { en: "your eye mark", ko: "내 눈 표시" },
  "imp.signShield": { en: "your shield mark", ko: "내 방패 표시" },
  "imp.nightWatch": { en: "Everyone is choosing.", ko: "모두 고르고 있어요." },
  "imp.nightSees": { en: "{a} picked {b}.", ko: "{a}님은 {b}님을 골랐어요." },
  "imp.nightNeed": { en: "Nights get dangerous from {min} players, with a Guardian. {n} more to go.", ko: "{min}명부터는 밤이 위험해지고 수호자가 생겨요. {n}명 더 있으면 돼요." },
  "imp.nightFirst": { en: "Everyone is safe on the first night.", ko: "첫날 밤에는 모두 안전해요." },
  "imp.nightThink": { en: "Civilian, note down who you suspect. Tap yourself for nobody.", ko: "시민님, 의심스러운 사람을 적으세요. 없으면 나를 누르세요." },
  "imp.nightTake": { en: "Impostor, who is taken out tonight? Tap yourself for nobody.", ko: "임포스터님, 탈락시킬 사람을 고르세요. 없으면 나를 누르세요." },
  "imp.nightTakeTwo": { en: "Impostor, who is out tonight? If you two differ, one is drawn.", ko: "임포스터님, 탈락시킬 사람을 고르세요. 둘이 다르면 추첨해요." },
  "imp.nightKeep": { en: "Guardian, who do you protect tonight? Yourself is fine too.", ko: "수호자님, 오늘 밤 누구를 지킬까요? 나를 지켜도 괜찮아요." },
  "imp.nightSee": { en: "Watchman, who do you watch? Your card tells you by morning.", ko: "파수꾼님, 누구를 지켜볼까요? 아침에 내 카드를 확인하세요." },
  "imp.nightSafe": { en: "Impostor, everyone is safe on the first night, so tap anyone.", ko: "임포스터님, 첫날 밤에는 모두가 안전해요. 아무나 누르세요." },
  "imp.nightSafeKeep": { en: "Guardian, everyone is safe on the first night, so tap anyone.", ko: "수호자님, 첫날 밤에는 모두가 안전해요. 아무나 누르세요." },
  // what a card says, line by line (28 Dec 2026): a line of every part, about as long as the others
  "imp.cardYou": { en: "You are", ko: "나는" },
  "imp.cardIsCiv": { en: "a civilian", ko: "시민이에요" },
  "imp.cardIsGuard": { en: "the Guardian", ko: "수호자예요" },
  "imp.cardIsWatch": { en: "the Watchman", ko: "파수꾼이에요" },
  "imp.cardIsImp": { en: "the impostor", ko: "임포스터예요" },
  "imp.cardIsImp2": { en: "an impostor", ko: "임포스터예요" },
  "imp.cardAt": { en: "At night", ko: "밤에는" },
  "imp.cardAtCiv": { en: "note who you suspect", ko: "의심스러운 사람을 적으세요" },
  "imp.cardAtGuard": { en: "protect one player", ko: "지킬 사람 한 명을 고르세요" },
  "imp.cardAtWatch": { en: "see what one player is", ko: "정체를 볼 한 명을 고르세요" },
  "imp.cardAtImp": { en: "take one player out", ko: "탈락시킬 한 명을 고르세요" },
  "imp.cardWord": { en: "Word: {word}", ko: "단어: {word}" },
  "imp.cardNo1": { en: "Word: unknown", ko: "단어: 몰라요" },
  "imp.cardNo2": { en: "Word: unknown to you", ko: "단어: 나는 몰라요" },
  "imp.cardNo3": { en: "Word: only the others know it", ko: "단어: 다른 사람들만 알아요" },
  "imp.cardTip1": { en: "A clue that fits many words is safest", ko: "여러 단어에 맞는 단서가 안전해요" },
  "imp.cardTip2": { en: "Pick a word on the board and hint at it", ko: "판에서 한 단어를 골라 단서를 쓰세요" },
  "imp.cardOwn": { en: "A word somebody added to this list", ko: "누군가 직접 넣은 단어라 설명이 없어요" },
  "imp.cardClue": { en: "Give a clue, but not too obvious", ko: "단서를 쓰되, 너무 티 나지 않게 하세요" },
  "imp.cardBlend": { en: "Blend in, and work out the word", ko: "티 내지 말고, 단서로 단어를 알아내세요" },
  "imp.cardWith1": { en: "{name} is an impostor too. Blend in", ko: "{name}님도 임포스터예요. 티 내지 마세요" },
  "imp.cardWith2": { en: "{name} is an impostor too", ko: "{name}님도 임포스터예요" },
  "imp.cardTurn": { en: "Tap the card to turn it, or hold it for a quick look.", ko: "카드를 누르면 뒤집혀요. 누르고 있으면 그동안만 보여요." },
  "imp.cardNightNone": { en: "Last night: nobody", ko: "지난밤: 아무도 안 고름" },
  "imp.cardNightThought": { en: "Last night you suspected {name}", ko: "지난밤 의심한 사람: {name}" },
  "imp.cardNightTook": { en: "Last night you picked {name}", ko: "지난밤 고른 사람: {name}" },
  "imp.cardNightKept": { en: "Last night you protected {name}", ko: "지난밤 지킨 사람: {name}" },
  "imp.cardNightSaw": { en: "Last night you watched {name}", ko: "지난밤 지켜본 사람: {name}" },
  "imp.cardSeenBad": { en: "{name} is an impostor", ko: "{name}님은 임포스터예요" },
  "imp.cardSeenGood": { en: "{name} is not an impostor", ko: "{name}님은 임포스터가 아니에요" },
  "imp.ghostGuard": { en: "The Guardian is <b>{g}</b>.", ko: "수호자는 <b>{g}</b>님이에요." },
  "imp.ghostParts": { en: "The Guardian is <b>{g}</b>, the Watchman <b>{w}</b>.", ko: "수호자는 <b>{g}</b>님, 파수꾼은 <b>{w}</b>님이에요." },
  "imp.partGuardian": { en: "Guardian", ko: "수호자" },
  "imp.partWatchman": { en: "Watchman", ko: "파수꾼" },
  "imp.cineOutYou": { en: "That's you. Now you see everything.", ko: "바로 나예요. 이제 모든 게 보여요." },
  "imp.cineDawnFirstSub": { en: "The first night is always safe.", ko: "첫날 밤은 언제나 안전해요." },
  "imp.eventTaken": { en: "The impostors took {name} out in the night.", ko: "간밤에 임포스터가 {name}님을 탈락시켰어요." },
  "imp.eventTakenOne": { en: "The impostor took {name} out in the night.", ko: "간밤에 임포스터가 {name}님을 탈락시켰어요." },
  "imp.eventSaved": { en: "The Guardian saved {name} in the night.", ko: "간밤에 수호자가 {name}님을 구했어요." },
  "imp.resTaken": { en: "Taken out in night {day}", ko: "{day}일째 밤에 탈락" },
  "imp.resSaved": { en: "Saved in night {day}", ko: "{day}일째 밤에 구조됨" },
  "imp.whyEqualOne": { en: "Still hidden when only two were left.", ko: "둘만 남을 때까지 들키지 않았어요." },
  "imp.cineNight": { en: "Night falls.", ko: "밤이 됐어요." },
  "imp.cineNightSub": { en: "Somebody is still awake.", ko: "누군가는 아직 깨어 있어요." },
  "imp.cineDawnComes": { en: "Morning comes.", ko: "아침이 밝았어요." },
  "imp.cineDawnQuiet": { en: "A peaceful night.", ko: "평화로운 밤이었어요." },
  "imp.cineDawnQuietSub": { en: "Everyone is still here.", ko: "모두 그대로 있어요." },
  "imp.outTag": { en: " · Out", ko: " · 탈락" },
  "imp.outYou": { en: "Well played! From here you see everything: the impostors, the word and every night. Don't give it away.", ko: "수고했어요! 이제 임포스터도, 단어도, 매일 밤도 다 볼 수 있어요. 비밀은 지켜 주세요." },
  "imp.outGuess": { en: "Well played! Before you look: who do you think the impostor is?", ko: "수고했어요! 보기 전에, 임포스터는 누구라고 생각하나요?" },
  "imp.outGuess2": { en: "Well played! Before you look: who do you think the two impostors are?", ko: "수고했어요! 보기 전에, 임포스터 두 명은 누구라고 생각하나요?" },
  "imp.guessBtn": { en: "Guess in secret", ko: "몰래 맞혀 보기" },
  "imp.guessTap": { en: "Tap one player", ko: "한 명을 누르세요" },
  "imp.guessTap2": { en: "Tap two players", ko: "두 명을 누르세요" },
  "imp.guessSeal": { en: "Seal it", ko: "봉인하기" },
  "imp.guessSealed": { en: "Your guess is sealed. It opens at the results.", ko: "추측을 봉인했어요. 결과에서 열려요." },
  "imp.guessWas": { en: "Secret guess:", ko: "비밀 추측:" },
  "imp.guessRight": { en: "right", ko: "맞음" },
  "imp.guessWrong": { en: "wrong", ko: "틀림" },
  "imp.ghostShow": { en: "Show who it is", ko: "누구인지 보기" },
  "imp.ghostHide": { en: "Hide who it is", ko: "다시 가리기" },
  "imp.ghostSees": { en: "The impostors are <b>{names}</b>. The word is <b>{word}</b>.", ko: "임포스터는 <b>{names}</b>님이고, 단어는 <b>{word}</b>예요." },
  "imp.ghostSeesOne": { en: "The impostor is <b>{names}</b>. The word is <b>{word}</b>.", ko: "임포스터는 <b>{names}</b>님이고, 단어는 <b>{word}</b>예요." },
  "imp.chatGhost": { en: "Only players who are out can read this chat.", ko: "이 채팅은 탈락한 사람만 볼 수 있어요." },
  "imp.wroteMine": { en: "You wrote “{clue}”.", ko: "내가 쓴 단서: “{clue}”" },
  "imp.wroteMark": { en: "done", ko: "완료" },
  "imp.clueRetry": { en: "That didn't go through. Try again.", ko: "전달되지 않았어요. 다시 해 보세요." },
  "imp.clueOf": { en: "Clue {n} of {total}", ko: "단서 {n}/{total}" },
  "imp.clueBefore": { en: "before: {clues}", ko: "전에는 {clues}" },
  "imp.revealSoon": { en: "Everyone has written. Here they come…", ko: "다 모였어요. 이제 공개할게요…" },
  "imp.cineOutImp": { en: "{name} was an impostor!", ko: "{name}님은 임포스터였어요!" },
  "imp.cineOutImpSub": { en: "One is still hiding.", ko: "한 명이 아직 숨어 있어요." },
  "imp.cineOutInnocentSub": { en: "The impostors are still here.", ko: "임포스터들은 아직 여기 있어요." },
  "imp.cineOutInnocentSub1": { en: "The impostor is still here.", ko: "임포스터는 아직 여기 있어요." },
  // The stand (the owner, 26 Dec 2026: "Let's do first two but make it epic!").
  "imp.scAsk":   { en: "Does {name} stay?", ko: "{name}님, 함께 남을까요?" },
  "imp.scSend":  { en: "Send away", ko: "내보내기" },
  "imp.scStay":  { en: "Stay", ko: "남기기" },
  "imp.scAway":  { en: "{name} is sent away.", ko: "{name}님을 내보내기로 했어요." },
  "imp.scStays": { en: "{name} stays!", ko: "{name}님은 남아요!" },
  "imp.scBack":  { en: "Back among friends.", ko: "다시 친구들 곁으로." },
  "imp.scGoes":  { en: "{name} leaves the table.", ko: "{name}님이 자리를 떠나요." },
  "imp.scNote":  { en: "{name} left a last note.", ko: "{name}님이 남긴 마지막 쪽지." },
  "imp.scNoNote": { en: "{name} left no note. Just a wave.", ko: "{name}님은 쪽지 없이 손만 흔들었어요." },
  "imp.scCard":  { en: "And {name}'s card says…", ko: "그리고 {name}님의 카드는…" },
  "imp.scNight":    { en: "But somebody walked around in the night…", ko: "그런데 간밤에 누군가 다녀갔어요…" },
  "imp.scTaken":    { en: "{name} is gone.", ko: "{name}님이 사라졌어요." },
  "imp.scTakenSub": { en: "Taken in the night.", ko: "밤사이 누군가 데려갔어요." },
  "imp.scSaved":    { en: "{name} is safe!", ko: "{name}님은 무사해요!" },
  "imp.scSavedSub": { en: "The Guardian got there in time.", ko: "수호자가 제때 지켜 냈어요." },
  "imp.cineNobodyOut": { en: "Nobody was voted out.", ko: "아무도 탈락하지 않았어요." },
  // Won together (the owner, 26 Dec 2026: "either the impostors win or the civilians win").
  // Nothing here may carry a number or a name for one player.
  "imp.civilians": { en: "The civilians", ko: "시민" },
  "imp.impostors": { en: "The impostors", ko: "임포스터" },
  "imp.impostorOne": { en: "The impostor", ko: "임포스터" },
  "imp.civiliansWin": { en: "The civilians win!", ko: "시민의 승리!" },
  "imp.impostorsWin": { en: "The impostors win!", ko: "임포스터의 승리!" },
  "imp.impostorWins": { en: "The impostor wins!", ko: "임포스터의 승리!" },
  "imp.whyFound": { en: "They found the impostor and kept the word safe.", ko: "임포스터를 찾아내고 단어를 지켰어요." },
  "imp.whyFound2": { en: "They found both impostors in {n} days and kept the word safe.", ko: "{n}일 만에 임포스터 두 명을 모두 찾아내고 단어를 지켰어요.", one: "They found both impostors in {n} day and kept the word safe." },
  "imp.whyGuess": { en: "Found in the end, but the last guess was right.", ko: "결국 잡혔지만, 마지막에 단어를 맞혔어요." },
  "imp.whyGuess2": { en: "Both were found, but the last guess was right.", ko: "두 명 모두 잡혔지만, 마지막에 단어를 맞혔어요." },
  "imp.whyHidden": { en: "Hidden to the very end.", ko: "끝까지 들키지 않았어요." },
  "imp.whyEqual": { en: "They matched the civilians in number.", ko: "시민과 수가 같아졌어요." },
  "imp.whyVotes": { en: "The votes ran out before both were found.", ko: "두 명을 다 찾기 전에 투표가 끝났어요." },
  "imp.stealSelf": { en: "Tap the word. One guess, and it decides the round.", ko: "단어를 누르세요. 추측은 한 번이고, 그걸로 승부가 나요." },
  "imp.eventCiviliansWin": { en: "The word was \"{word}\". The civilians win!", ko: "정답은 \"{word}\"! 시민의 승리예요!" },
  "imp.eventImpostorsWin": { en: "The word was \"{word}\". The impostors win!", ko: "정답은 \"{word}\"! 임포스터의 승리예요!" },
  "imp.eventImpostorWins": { en: "The word was \"{word}\". The impostor wins!", ko: "정답은 \"{word}\"! 임포스터의 승리예요!" },
  "imp.cineTheyWere": { en: "The impostors were…", ko: "임포스터는…" },
  "imp.nameAnd": { en: " and ", ko: " · " },
  "imp.eventOutImp": { en: "{name} was voted out and was an impostor. One is still hiding.", ko: "{name}님이 탈락했고, 임포스터였어요. 한 명이 아직 숨어 있어요." },
  "imp.eventOutInnocent": { en: "{name} was voted out and was innocent.", ko: "{name}님이 탈락했지만 임포스터가 아니었어요." },
  "imp.eventImpGone": { en: "{name} left, and was an impostor.", ko: "{name}님이 나갔는데, 임포스터였어요." },
  // the lines of before, for a chat that is still open from an older page
  "imp.eventResultCaught2": { en: "The word was \"{word}\". Both impostors were found!", ko: "정답은 \"{word}\"! 임포스터 두 명을 모두 찾았어요!" },
  "imp.eventResultSteal2": { en: "The word was \"{word}\". Both impostors were found, but the last guess was right!", ko: "정답은 \"{word}\"! 임포스터 두 명을 모두 찾았지만, 마지막에 단어를 맞혔어요!" },
  "imp.eventResultAway2": { en: "The word was \"{word}\". The impostors win!", ko: "정답은 \"{word}\"! 임포스터의 승리예요!" },
  "imp.resultVoidLeft2": { en: "Both impostors left, so this round doesn't count.", ko: "임포스터가 모두 나가서 이번 라운드는 무효예요." },
  "imp.resOut": { en: "Voted out on day {day}", ko: "{day}일째에 탈락" },
  "imp.resLeft": { en: "Left on day {day}", ko: "{day}일째에 나감" },
  "imp.resIn": { en: "In to the end", ko: "끝까지 남음" },
  "imp.voteH":         { en: "Who is the impostor?", ko: "누가 임포스터일까요?" },
  "imp.noteBtn": { en: "My note", ko: "내 쪽지" },
  "imp.noteHide": { en: "Fold it", ko: "접기" },
  "imp.noteSay": { en: "Your last note. Only you can see it. If you're out, everyone reads it.", ko: "내 마지막 쪽지예요. 나만 볼 수 있어요. 탈락하면 모두가 읽어요." },
  "imp.notePh": { en: "What should they know?", ko: "모두가 무엇을 알아야 할까요?" },
  "imp.noteWord": { en: "Leave out the words on the board, or nobody will see it.", ko: "단어 판에 있는 단어는 빼 주세요. 그대로 두면 보이지 않아요." },
  "imp.notesHead": { en: "Last notes", ko: "마지막 쪽지" },
  "imp.botNote1": { en: "My clue was real. Look again!", ko: "제 단서는 진짜였어요. 다시 보세요!" },
  "imp.botNote2": { en: "Watch whoever talks the least.", ko: "가장 말이 없는 사람을 눈여겨보세요." },
  "imp.botNote3": { en: "Good game, everyone. Finish it for me!", ko: "즐거웠어요, 여러분. 제 몫까지 부탁해요!" },
  "imp.botNote4": { en: "One of those clues never fit. You know which.", ko: "그 단서들 중 하나는 끝까지 안 맞았어요. 뭔지 아시죠?" },
  "imp.hStand": { en: "{name} takes the stand", ko: "{name}님이 말할 차례예요" },
  "imp.hStandMe": { en: "You're on the stand!", ko: "내가 말할 차례예요!" },
  "imp.hDecide": { en: "Does {name} stay?", ko: "{name}님, 함께 남을까요?" },
  "imp.hDecideMe": { en: "They're choosing…", ko: "모두가 고르고 있어요…" },
  "imp.standMine": { en: "Everyone is listening. Tell them why you should stay.", ko: "모두 듣고 있어요. 왜 남아야 하는지 말해 주세요." },
  "imp.standHear": { en: "Listen to {name}. Then you choose.", ko: "{name}님의 말을 들어 보세요. 그다음 골라요." },
  "imp.standPh": { en: "Say it here…", ko: "여기에 쓰세요…" },
  "imp.standAria": { en: "Your words, large on every screen", ko: "모든 화면에 크게 보이는 내 말" },
  "imp.standSay": { en: "Say it", ko: "말하기" },
  "imp.standDone": { en: "That's all", ko: "여기까지예요" },
  "imp.decideAsk": { en: "Send {name} away? It takes more than half.", ko: "{name}님을 내보낼까요? 절반이 넘어야 해요." },
  "imp.decideSet": { en: "Chosen. You can change it until everyone has.", ko: "골랐어요. 모두 고를 때까지 바꿀 수 있어요." },
  "imp.decideMine": { en: "More than half would have to send you away.", ko: "절반이 넘어야 나를 내보낼 수 있어요." },
  "imp.decideWatch": { en: "They're choosing: does {name} stay?", ko: "모두가 고르고 있어요. {name}님은 남을까요?" },
  "imp.chosenMark": { en: "chosen", ko: "골랐어요" },
  "imp.spoken": { en: "That's all!", ko: "여기까지!" },
  "imp.allDecided": { en: "All chosen!", ko: "모두 골랐어요!" },
  "imp.standClue": { en: "Read my clue again. It fits!", ko: "제 단서를 다시 보세요. 맞는 말이에요!" },
  "imp.standWhy": { en: "Think about who voted for me.", ko: "누가 저에게 투표했는지 생각해 보세요." },
  "imp.standKeep": { en: "You'll need me tomorrow!", ko: "내일도 제가 필요할 거예요!" },
  "imp.qBelieve": { en: "I believe you.", ko: "믿어요." },
  "imp.qUnsure": { en: "I'm not so sure.", ko: "글쎄요, 잘 모르겠어요." },
  "imp.qMoreSay": { en: "Tell us more!", ko: "더 말해 주세요!" },
  "imp.eventStand": { en: "{name} takes the stand.", ko: "{name}님이 말할 차례예요." },
  "imp.eventStays": { en: "{name} stays.", ko: "{name}님은 남아요." },
  "imp.voteH2": { en: "Who are the two impostors?", ko: "임포스터 두\u00a0명은 누구일까요?" },
  "imp.removed":       { en: "You were removed from the room by the host.", ko: "호스트가 나를 방에서 내보냈어요." },
  "imp.hostAway":      { en: "{name}, the host, lost connection. If they aren't back within a minute, someone else becomes host.", ko: "호스트 {name}님의 연결이 끊겼어요. 1분 안에 돌아오지 않으면 다른 사람이 호스트가 돼요." },
  "imp.eventHostGoneRound": { en: "The host left, so that round doesn't count. You're back in the lobby.", ko: "호스트가 나가서 그 라운드는 무효예요. 다시 로비로 돌아왔어요." },
  "imp.eventBackLobby": { en: "Back in the lobby. The host can start the next round.", ko: "로비로 돌아왔어요. 호스트가 다음 라운드를 시작할 수 있어요." },
  "imp.cardLocked":    { en: "This card couldn't be opened here. You can still debate and vote this round.", ko: "여기서는 카드를 열 수 없어요. 이번 라운드의 토론과 투표는 할 수 있어요." },
  "imp.resultVoidLeft": { en: "{name} was the impostor and left, so this round doesn't count.", ko: "임포스터였던 {name}님이 나가서 이번 라운드는 무효예요." },
  "imp.resultVoidFew": { en: "Too few players are left, so this round doesn't count.", ko: "남은 플레이어가 부족해서 이번 라운드는 무효예요." },
  "imp.botReact1":     { en: "I knew it!", ko: "그럴 줄 알았어요!" },
  "imp.botReact2":     { en: "well played!", ko: "잘했어요!" },
  "imp.botReact3":     { en: "so close!", ko: "아까워요!" },
  "imp.botReact4":     { en: "good round everyone", ko: "모두 잘했어요" },
  "imp.botReact5":     { en: "I had no idea!", ko: "전혀 몰랐어요!" },
  "imp.nextRound": { en: "Back to the lobby", ko: "로비로 돌아가기" },
  "imp.roomChat":      { en: "Lobby chat", ko: "로비 채팅" },
  "imp.chatPh":        { en: "Message the lobby…", ko: "로비에 메시지…" },
  "imp.unavailable":   { en: "Multiplayer is unavailable in this browser right now.", ko: "지금 이 브라우저에서는 멀티플레이를 쓸 수 없어요." },
  "imp.pickName":      { en: "Pick a name and play. To keep one for next time, set up your profile on the Home page.", ko: "이름만 정하면 바로 플레이할 수 있어요. 다음에도 쓰려면 홈 페이지에서 프로필을 만드세요." },
  "imp.giveName":      { en: "Give yourself a display name first — that's how the room will know you.", ko: "먼저 표시 이름을 정하세요 — 방에서는 그 이름으로 알아요." },
  "imp.nameKinder":    { en: "That name can't be used — please choose a kinder one.", ko: "쓸 수 없는 이름이에요 — 더 다정한 이름을 골라 주세요." },
  "imp.creating":      { en: "Creating your room…", ko: "방을 만드는 중…" },
  "imp.codeTaken":     { en: "That room code just got taken — tap Create a match again for a new one.", ko: "그 방 코드를 방금 누가 썼어요 — 만들기를 다시 눌러 새 코드를 받으세요." },
  "imp.codeFormat":    { en: "Room codes are six letters and numbers — check the code and try again.", ko: "방 코드는 여섯 자리 영문과 숫자예요 — 코드를 확인하고 다시 시도하세요." },
  "imp.looking":       { en: "Looking for room {code}…", ko: "{code} 방을 찾는 중…" },
  "imp.linkName":      { en: "You're invited to room {code}. Type your name, then press Join with code.", ko: "{code} 방에 초대받았어요. 이름을 쓰고 '코드로 참가'를 누르세요." },
  "imp.noRoom":        { en: "No room with that code — check it and try again.", ko: "그 코드의 방이 없어요 — 확인하고 다시 시도하세요." },
  "imp.wrongGame":     { en: "That code belongs to a different game room — this is the Impostor page.", ko: "그 코드는 다른 게임 방의 것이에요 — 여기는 임포스터 페이지예요." },
  "imp.roomClosed":    { en: "That room has closed.", ko: "그 방은 닫혔어요." },
  "imp.roomFull":      { en: "That room is full ({max} players).", ko: "그 방은 가득 찼어요 ({max}명)." },
  "imp.joinFailed":    { en: "Couldn't join that room — try again.", ko: "그 방에 들어가지 못했어요 — 다시 시도하세요." },
  "imp.lookupFailed":  { en: "Couldn't look that room up — try again.", ko: "그 방을 찾지 못했어요 — 다시 시도하세요." },
  "imp.lobbyExpired":  { en: "That lobby has closed.", ko: "그 로비는 닫혔어요." },
  "imp.youClosed":     { en: "You closed the room.", ko: "내가 방을 닫았어요." },
  "imp.youLeft":       { en: "You left the room.", ko: "방을 나갔어요." },
  "imp.eventJoined":   { en: "{name} joined the room", ko: "{name}님이 방에 들어왔어요" },
  "imp.eventJoinedSpectator": { en: "{name} joined as a spectator — they'll play from the next round.", ko: "{name}님이 관중으로 들어왔어요 — 다음 라운드부터 플레이해요." },
  "imp.eventLeft":     { en: "{name} left the room", ko: "{name}님이 방을 나갔어요" },
  "imp.eventRemoved":  { en: "{name} was removed from the room.", ko: "{name}님이 방에서 내보내졌어요." },
  "imp.lv.category":   { en: "Category", ko: "카테고리" },
  "imp.lobbyNeed":     { en: "Share the code {code}. A round needs at least {min} players.", ko: "코드 {code}를 친구에게 알려 주세요. {min}명부터 할 수 있어요." },
  "imp.lobbyReadyHost":{ en: "Everyone here? Pick a category, then press Start round.", ko: "다 모였나요? 카테고리를 고르고 라운드 시작을 누르세요." },
  "imp.lobbyReady":    { en: "Ready to play. The host can start when everyone's here.", ko: "준비됐어요. 모두 모이면 호스트가 시작해요." },
  "imp.startNeed":     { en: "You need at least {min} players to start a round — {seated} seated. Add a bot or wait for friends.", ko: "라운드를 시작하려면 최소 {min}명이 필요해요 — 지금 {seated}명 앉아 있어요. 봇을 추가하거나 친구를 기다리세요." },
  "imp.roomFullShort": { en: "The room is full.", ko: "방이 가득 찼어요." },
  "imp.youTag":        { en: " · You", ko: " · 나" },
  "imp.noBotNames":    { en: "No bot names left for this room.", ko: "이 방에 쓸 봇 이름이 남지 않았어요." },
  "imp.ownBtn":       { en: "Your lists", ko: "내 단어 목록" },
  "imp.ownMine":      { en: "Your list, {n} words", ko: "내 목록, 단어 {n}개", one: "Your list, {n} word" },
  "imp.ownBy":        { en: "{name}'s list, {n} words", ko: "{name}님의 목록, 단어 {n}개", one: "{name}'s list, {n} word" },
  "imp.ownSome":      { en: "A player's list, {n} words", ko: "플레이어의 목록, 단어 {n}개", one: "A player's list, {n} word" },
  "imp.ownSee":       { en: "See the words", ko: "단어 보기" },
  "imp.ownBots":      { en: "This list is for people: bots only know our words.", ko: "이 목록은 사람끼리 해요. 봇은 13 Pages 단어만 알아요." },
  "imp.ownBotsOut":   { en: "Bots don't know these words. Take them out, or pick a topic.", ko: "봇은 이 단어들을 몰라요. 봇을 내보내거나 다른 주제를 골라 주세요." },
  "imp.ownNoLoad":    { en: "Your lists didn't load. Please try again.", ko: "단어 목록을 불러오지 못했어요. 다시 해 주세요." },
  "imp.categoryLine":  { en: "The secret word is one of those below.", ko: "비밀 단어는 아래 단어 중 하나예요." },
  "imp.cardOnWay":     { en: "Your card is on its way…", ko: "카드가 오는 중이에요…" },
  // v2.255.0 (the owner, 25 Dec 2026: "prioritise the impostors being able to keep their identity hidden"): a card is one block of
  // text in one size. Its first sentence is the card; impCardText picks the second so that every card is about as long.
  // With nights (v2.505.0): the same lengths again, and what a pick at night does.
  "imp.turnMine": { en: "Up to five words, and not the word itself or any part of it.", ko: "다섯 단어까지 쓸 수 있어요. 단어 자체나 일부는 안 돼요." },
  "imp.clueWriteFirst": { en: "Write a clue first.", ko: "먼저 단서를 쓰세요." },
  "imp.clueTooLong":   { en: "Clues are at most {n} words — keep it short.", ko: "단서는 최대 {n}단어까지 — 짧게 쓰세요." },
  "imp.clueTooClose": { en: "That's too close to a word on the board. Try another clue.", ko: "판에 있는 단어와 너무 비슷해요. 다른 단서를 써 보세요." },
  "imp.clueDup":       { en: "That clue's already been given — try another.", ko: "이미 나온 단서예요 — 다른 단서를 써 보세요." },
  "imp.voteSpectators": { en: "{cast} of {total} have voted.", ko: "{total}명 중 {cast}명 투표했어요." },
  "imp.voteLocked": { en: "You voted for {name}.", ko: "{name}님에게 투표했어요." },
  "imp.voteTap": { en: "Tap a player, then tap again to vote.", ko: "플레이어를 누르고, 한 번 더 누르면 투표돼요." },
  "imp.stealLockedIn": { en: "Locked in: {picks}", ko: "확정: {picks}" },
  "imp.stealOther":    { en: "{name} is guessing the word now. If it's right, they win the round.", ko: "{name}님이 지금 단어를 맞히고 있어요. 맞히면 임포스터가 이겨요." },
  "imp.cardFrontAlt":  { en: "Card front: Koda, Sunny, Wally and Lumi eye each other, wondering who the impostor is", ko: "카드 앞면: 누가 임포스터인지 서로 의심스럽게 바라보는 코다, 써니, 월리, 루미" },
  "imp.cardBackAlt":   { en: "Card back: the impostor, a wolf dressed in a sheep's wool", ko: "카드 뒷면: 양털을 뒤집어쓴 늑대, 임포스터" },
  "imp.resultWordLine": { en: "<p class=\"note imp-res-topic\">{category}</p><p>The word was <b>{word}</b>.</p>", ko: "<p class=\"note imp-res-topic\">{category}</p><p>정답은 <b>{word}</b>!</p>" },
  // "Your turn" (turn.js): the same words for everybody
  "turn.night":       { en: "Your turn: pick a name", ko: "내 차례: 이름을 고르세요" },
  "turn.clue":        { en: "Your turn: write a clue", ko: "내 차례: 단서를 쓰세요" },
  "turn.debate":      { en: "Your turn: chat, or tap Ready", ko: "내 차례: 채팅하거나 준비를 누르세요" },
  "turn.vote":        { en: "Your turn: vote", ko: "내 차례: 투표하세요" },
  "turn.voteAgain":   { en: "Tap the name again to vote", ko: "이름을 한 번 더 누르면 투표돼요" },
  "turn.stand":       { en: "Your turn: say your words", ko: "내 차례: 하고 싶은 말을 하세요" },
  "turn.decide":      { en: "Your turn: send away or stay?", ko: "내 차례: 내보낼까요, 남길까요?" },
  "turn.guess":       { en: "Your turn: guess the word", ko: "내 차례: 단어를 맞혀 보세요" },
  // the chat is open all round (v2.509.0); the box rests only for whoever is just out
  "imp.chatWord":     { en: "That's a word on the board, so it stays out of the chat until the results. Hint at it instead!", ko: "단어 판에 있는 단어예요. 결과가 나올 때까지 채팅에 쓸 수 없어요. 돌려서 말해 보세요!" },
  "imp.restOut":      { en: "Your chat opens in a moment", ko: "곧 채팅이 열려요" },
  "imp.restOutWhy":   { en: "You're out of this round. In a moment you can write to the others who are out.", ko: "이번 라운드에서 탈락했어요. 곧 다른 탈락자들에게 쓸 수 있어요." },
  "imp.chatOpens":    { en: "You can talk now!", ko: "이제 말할 수 있어요!" },
  "imp.chatKind":      { en: "That message can't be sent — please keep it kind.", ko: "그 메시지는 보낼 수 없어요 — 다정하게 써 주세요." },
  "imp.eventAllClues": { en: "That's every clue. Talk it over for up to 90 seconds.", ko: "단서가 모두 공개됐어요. 최대 90초 동안 토론하세요." },
  "imp.eventVoteNow": { en: "The debate is over. Time to vote.", ko: "토론이 끝났어요. 이제 투표하세요." },
  "imp.eventCaught": { en: "Caught! {name} was the impostor. One last guess decides the round.", ko: "잡혔어요! {name}님이 임포스터였어요. 마지막 추측 한 번에 승부가 달렸어요." },
  "imp.eventResultCaught": { en: "The word was \"{word}\" — the impostor was caught!", ko: "정답은 \"{word}\"! 임포스터가 잡혔어요!" },
  "imp.eventResultSteal": { en: "The word was \"{word}\". The impostor was found, but the last guess was right.", ko: "정답은 \"{word}\"! 임포스터가 잡혔지만, 마지막에 단어를 맞혔어요." },
  "imp.eventResultAway": { en: "The word was \"{word}\" — the impostor got away with it!", ko: "정답은 \"{word}\"! 임포스터가 빠져나갔어요!" },
  "imp.eventBotsOnly": { en: "That's every clue. The vote starts soon.", ko: "단서가 모두 나왔어요. 곧 투표를 시작해요." },
  "imp.eventTie": { en: "It was a tie between {names}. The draw picked {name}.", ko: "{names} 동점이었어요. 무작위로 {name}님이 뽑혔어요." },
  "imp.cineDrawn": { en: "The draw picks {name}.", ko: "무작위로 {name}님이 뽑혔어요." },
  "imp.eventCluePassed": { en: "{name} didn't write a clue in time.", ko: "{name}님은 시간 안에 단서를 쓰지 못했어요." },
  "imp.eventStealForfeited": { en: "{name} never came back, so no guess was made.", ko: "{name}님이 돌아오지 않아서 추측은 없었어요." },
  "imp.cluePassedTag": { en: "no clue", ko: "단서 없음" },
  "imp.eventCreated":  { en: "{name} created the room", ko: "{name}님이 방을 만들었어요" },
  "imp.eventRoundStart": { en: "Round {round}. Check your card. Category: {category}", ko: "라운드 {round}. 카드를 확인하세요. 카테고리: {category}" },
  /* ── origin page (origin.html; mirrored in its TP_STRINGS) ── */
  "org.level":         { en: "Level", ko: "레벨" },
  "org.chapter":       { en: "Chapter", ko: "장" },
  "org.wordCount":     { en: "Word Count", ko: "단어 수" },
  "org.closeTooltip":  { en: "Close tooltip", ko: "툴팁 닫기" },
  "org.zoomOut":       { en: "Decrease text size", ko: "글자 줄이기" },
  "org.zoomIn":        { en: "Increase text size", ko: "글자 키우기" },
  "org.prevChapter":   { en: "Previous chapter", ko: "이전 장" },
  "org.nextChapter":   { en: "Next chapter", ko: "다음 장" },
  "org.randomiseChapter": { en: "Randomise chapter", ko: "무작위 장" },
  "org.kbShortcuts":   { en: "Keyboard shortcuts", ko: "키보드 단축키" },
  "org.undoReveal":    { en: "Undo last reveal", ko: "마지막 드러내기 되돌리기" },
  "org.revealNext":    { en: "Reveal next word", ko: "다음 단어 드러내기" },
  "org.hintClick":     { en: "Tap a blacked-out word to reveal it", ko: "검게 가린 단어를 눌러 드러내세요" },
  "org.hintNext":      { en: "next", ko: "다음" },
  "org.hintUndo":      { en: "undo", ko: "되돌리기" },
  "org.hintRandomise": { en: "randomise", ko: "무작위" },
  "org.kbRevealNext":  { en: "Reveal next word/phrase", ko: "다음 단어/구 드러내기" },
  "org.kbRandomise":   { en: "Randomise the chapter", ko: "장을 무작위로" },
  "org.kbPrevNext":    { en: "Previous/Next chapter", ko: "이전/다음 장" },
  "org.kbBegin":       { en: "Let’s begin!", ko: "시작해요!" },
  "org.howH": { en: "How it works", ko: "사용 방법" },
  "org.howTap": { en: "Tap a covered word to see it", ko: "가려진 단어를 누르면 보여요" },
  "org.howNext": { en: "See the next word, or hide it again", ko: "다음 단어 보기, 다시 가리기" },
  "org.howCount": { en: "Show how many words are under each cover", ko: "가려진 곳마다 단어 수 보기" },
  "org.howSealed": { en: "Hide every word", ko: "모든 단어 가리기" },
  "org.howRandom": { en: "Hide other words", ko: "다른 단어 가리기" },
  "org.howZoom": { en: "Bigger or smaller letters", ko: "글자 크게, 작게" },
  "org.howFoot": { en: "Tap ? to see this again", ko: "다시 보려면 ?를 누르세요" },
  "org.kbFootPre":     { en: "Press ", ko: "다시 보려면 " },
  "org.kbFootPost":    { en: " to see this again", ko: "를 누르세요" },
  "org.saved":         { en: "✓ Saved", ko: "✓ 저장됨" },
  "org.sealedBtn":     { en: "Sealed", ko: "Sealed" },
  "org.randomiseBtn":  { en: "Randomise", ko: "무작위" },
  "org.wcOn":          { en: "Currently <b>showing</b> number of words behind the black bars if more than 1 word", ko: "현재 검은 막대 뒤 단어 수를 보여줘요 (1단어보다 많을 때)" },
  "org.wcOff":         { en: "Currently <b>not showing</b> number of words behind the black bars", ko: "현재 검은 막대 뒤 단어 수를 보여주지 않아요" },
  "org.sealedExam":    { en: "Sealed Mode is <b>Activated</b> for this exam level.<br><br>Word Count is hidden and settings are locked until you leave the level.", ko: "이 시험 레벨에서는 Sealed 모드가 <b>활성화</b>돼 있어요.<br><br>단어 수가 숨겨지고 레벨을 나가기 전까지 설정이 잠겨요." },
  "org.sealedOn":      { en: "Sealed Mode sets hidden setting to 100%<br><br>Currently <b>Activated</b>, you got this!", ko: "Sealed 모드는 숨김 설정을 100%로 맞춰요<br><br>현재 <b>활성화</b>됨, 할 수 있어요!" },
  "org.sealedOff":     { en: "Sealed Mode sets hidden setting to 100%<br><br>Currently <b>Deactivated</b>, keep at it!", ko: "Sealed 모드는 숨김 설정을 100%로 맞춰요<br><br>현재 <b>비활성화</b>됨, 계속 힘내세요!" },
  "org.syncRetry":     { en: "Words not saved yet — retrying…", ko: "단어가 아직 저장되지 않았어요 — 다시 시도 중…" },
  "org.syncSaving":    { en: "Saving words…", ko: "단어 저장 중…" },
  "org.syncSaved":     { en: "✓ Words saved", ko: "✓ 단어 저장됨" },
  "org.returnToSession": { en: "Return to Session", ko: "세션으로 돌아가기" },
  "org.sessionWaiting": { en: "You have a Fast & Victorious session waiting", ko: "빠른 승리 세션이 기다리고 있어요" },
  "org.sessionWaitingImp": { en: "You have an Impostor session waiting", ko: "임포스터 세션이 기다리고 있어요" }
};

// v2.72.0 (the owner, 23 Dec 2026: "perhaps switching language mid round
// is not allowed"): while a game's countdown or round is on, the
// page's language is held at what it shows. The switch is disabled
// with a note, and a change made in another tab, on another device
// or from the account waits on the device until the round is over.
// (var, so a call during the script's first run finds it.)
var rrgLangHeldAs = null;
function langPref(){
  if (rrgLangHeldAs) return rrgLangHeldAs;
  let v = null;
  try { v = lsGet(LANG_KEY); } catch(e){}

  if (LANG_VALUES.indexOf(v) >= 0) return v;
  // No stored choice: the pre-paint snippet's resolution (which
  // itself preselects Korean on a Korean device) is the fallback.
  if (typeof window !== "undefined" && window.__tpLang) return window.__tpLang === "ko" ? "ko" : "en";
  try { return /^ko/i.test((window.navigator && navigator.language) || "") ? "ko" : "en"; } catch(e){ return "en"; }
}
// The ONE lookup. {name}-style placeholders interpolate from the
// params object; a missing key or language falls back to English,
// then to the key itself, so a gap can never blank a label.
function rrgIsOne(params, countKey){
  if (!params) return false;
  const v = params[countKey || "n"];
  return v !== undefined && v !== null && Number(String(v).replace(/,/g, "")) === 1;
}
// The same text in both languages, [English, Korean]: for whatever must take the same time on every device in a room.
function rrgBoth(key, params){
  const e = RRG_STRINGS[key] || {}, fill = function(s){ Object.keys(params || {}).forEach(function(k){ s = s.split("{" + k + "}").join(String(params[k])); }); return s; };
  return [fill(e.en || key), fill(e.ko || e.en || key)];
}
function rrgT(key, params){
  const entry = RRG_STRINGS[key];
  let s = entry ? (entry[langPref()] || entry.en || "") : key;
  // v2.56.7: English singular. An entry may carry `one`, the
  // English wording for a count of exactly 1 ("1 verse", "1 pt"),
  // read from params[entry.count || "n"]. Korean has no plural
  // form, so its own text serves every count.
  if (entry && entry.one && langPref() !== "ko" && rrgIsOne(params, entry.count)) s = entry.one;
  if (params){
    Object.keys(params).forEach(function(k){
      s = s.split("{" + k + "}").join(String(params[k]));
    });
  }
  // Korean: what follows a closing mark belongs to its word (‘내 구절’에, “은혜”는). Browsers break the line there, and 에 stood
  // alone at the start of the next one (28 Dec 2026). U+2060 has no width and only holds the two together.
  return langPref() === "ko" ? s.replace(/([’”)」])(?=[가-힣])/g, "$1\u2060") : s;
}
RRG.t = rrgT; RRG.both = rrgBoth;
// v2.65.4: a drawn label icon from the site's icon kit (tp-icons in
// app.css, built by tools/build-icons.js). Labels never carry emoji:
// they draw differently on every device.
function rrgIc(name){
  if (typeof TPIcons !== "undefined" && TPIcons) return TPIcons.html(name);
  return '<span class="tp-ic tp-ic-' + String(name).replace(/[^a-z0-9-]/g, "") + '" aria-hidden="true"></span>';
}
RRG.ic = rrgIc;
RRG.isBot = isBotSeat; RRG.botSign = botSign; RRG.nameHTML = nameHTML; RRG.nameSigned = nameSigned; RRG.sayerHTML = sayerHTML; RRG.botWords = botWords; RRG.botSignDraw = botSignDraw;
// v2.67.0: a string with its key's drawn icon in front (icons.js lists
// which keys carry one), for markup a script builds. Same text as rrgT.
function rrgLabel(key, params){
  const n = typeof TPIcons !== "undefined" && TPIcons ? TPIcons.forKey(key) : null;
  return (n ? rrgIc(n) : "") + rrgT(key, params);
}
RRG.label = rrgLabel;
function rrgDecorate(el, key){ if (typeof TPIcons !== "undefined" && TPIcons) TPIcons.decorate(el, key); }

//__PACE_START__
// ── How long an average player needs (v2.114.0) ──
// The owner, 25 Dec 2026: "ensure default time limits are tested to the
// average typing speeds". Every default clock is set from here, and
// tests/check-v21140.js works the sums over short and long passages.
// Measured averages:
//   typing, English: phone 36.2 words a minute (37,000 people, Palin et
//     al. 2019), keyboard 51.56 (168,000 people, Dhakal et al. 2018); a
//     typing-test word is five key presses.
//   typing, Korean: phone 249 key presses a minute (Choi 2017), keyboard
//     361 (30 students, 2011).
//   silent reading: 238 English words a minute (Brysbaert 2019), 202
//     Korean (Rhiu et al. 2017).
//   bringing one thing to mind 1.35 s, moving to it and tapping 1.0 s
//     (Card, Moran and Newell's keystroke-level model; Holleis et al. for
//     phones).
// Assumed: each blank is brought to mind on its own; in a whole recital
// one pause covers five words. SPARE is what a default adds on top.
const PACE = {
  keys: { en: { phone: 181, keyboard: 258 }, ko: { phone: 249, keyboard: 361 } },
  read: { en: 238, ko: 202 },
  thinkMs: 1350, tapMs: 1000, wordsAThought: 5, spare: 1.2
};
// The key presses a word takes: a Korean syllable is typed letter by
// letter (한 = ㅎㅏㄴ), and a few of its letters take two.
function paceKeys(word){
  return Array.from(String(word || "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")).reduce(function(n, ch){
    const at = ch.codePointAt(0) - 0xAC00;
    if (at < 0 || at >= 11172) return n + 1;
    const mid = Math.floor(at % 588 / 28), end = at % 28;
    return n + 1 + ([9, 10, 11, 14, 15, 16, 19].indexOf(mid) >= 0 ? 2 : 1) + (!end ? 0 : [3, 5, 6, 9, 10, 11, 12, 13, 14, 15, 18].indexOf(end) >= 0 ? 2 : 1);
  }, 0);
}
function paceLang(ver){ return ver === "korean" ? "ko" : "en"; }
// Typing one word and the space after it.
function paceTypeMs(word, lang, device){ return (paceKeys(word) + 1) / PACE.keys[lang][device] * 60000; }
// Filling in blanks: every word is read or recalled, the hidden ones are
// tapped or typed. words: [{ w, hidden }], hidden being the share of times
// it is (1, 0 or between); how: "tap", "phone", "keyboard".
function paceBlanksMs(words, lang, how){
  return words.reduce(function(ms, x){
    const h = Number(x.hidden);
    return ms + (1 - h) * 60000 / PACE.read[lang] + h * (PACE.thinkMs + (how === "tap" ? PACE.tapMs : paceTypeMs(x.w, lang, how)));
  }, 0);
}
// Typing a whole passage out by heart.
function paceReciteMs(words, lang, device){
  return words.reduce(function(ms, w){ return ms + paceTypeMs(w, lang, device); }, 0) + Math.ceil(words.length / PACE.wordsAThought) * PACE.thinkMs;
}
// Stamp the Word: everyone taps, on every device (v2.310.0).
function paceStampMs(words, lang){ return paceBlanksMs(words, lang, "tap"); }
// Stamp's Auto round length, in seconds. A round holds the whole passage
// up to three minutes; a longer passage is spread over the match, since
// each round carries on where the last one stopped. Never under the 90
// seconds that used to be the default.
function paceRoundSec(needMs, rounds){
  const need = needMs * PACE.spare / 1000;
  return Math.max(90, Math.ceil(Math.min(need, Math.max(180, need / Math.max(1, rounds))) / 15) * 15);
}
//__PACE_END__
RRG.pace = { P: PACE, keys: paceKeys, lang: paceLang, typeMs: paceTypeMs, blanksMs: paceBlanksMs, reciteMs: paceReciteMs, stampMs: paceStampMs, roundSec: paceRoundSec };

// ── The passage picker: two boxes (v2.243.0; a tap picker since v2.44.0) ──
// The owner, 24 Dec 2026: "make chapter and verse selection easier as my
// friend couldn't figure out how to select Rv 20 - Rv 22"; 25 Dec: "easier
// still", "like a drop down box each", "simple and non-populated". So at
// rest there are two boxes that look like the Version box: Chapters and
// Verses. A tap opens the numbers under them, in the page; the first and
// the last are tapped and it closes by itself. One chapter: tap it, then
// "Only chapter 5" (or the same number again). No scrolling lists: the
// first version had four side by side, and from and to got mixed up.
// It is a FRONT for four selects, which stay the single source of
// truth: every pick is written into them through opts.set, so
// getPassage, rooms, random draw and saved picks are untouched. opts:
//   host (element), chapters() -> [n…], verses(ch) -> [n…],
//   get() -> {c1,v1,c2,v2}, set({c1,v1,c2,v2}), words() -> n (optional)
// Returns { refresh(anew), close() }: the page calls refresh after the
// selects change from elsewhere (version, room passage, restore). One that
// finds the same pick keeps a half-made one; refresh(true) starts afresh.
const VP_REST = 380;   // the finished pick is seen for this long before its box closes
let vpCount = 0;
function rrgVersePicker(opts){
  const host = opts.host;
  if (!host) return { refresh: function(){}, close: function(){} };
  const uid = "vp" + (++vpCount);
  // open: "ch" or "v", the box that is open. from: the first number tapped,
  // waiting for the last. side: over several chapters, 0 = where it starts,
  // 1 = where it stops. full: the pick is complete and its box about to
  // close, when the timer says so.
  const st = { open: null, from: null, side: 0, full: false, look: 0, key: null, setting: false, built: false, timer: null };
  const T = function(k, n){ return RRG.t(k, n); };
  const part = function(name){ return host.querySelector("." + name); };
  const keyOf = function(r){ return [r.c1, r.v1, r.c2, r.v2].join("|"); };
  const ends = function(c){ const v = opts.verses(c); return [v[0], v[v.length - 1]]; };
  const isWhole = function(r){ return r.v1 === ends(r.c1)[0] && r.v2 === ends(r.c2)[1]; };
  function put(r, full){ st.full = !!full; st.setting = true; try { opts.set(r); } finally { st.setting = false; } render(true); if (full) finish(); }
  // The buttons stay in place and only change their marks, so the
  // keyboard's place, the reader's place and the animation survive a tap.
  // One of them takes the Tab key (the arrows move between them).
  function buttons(box, attr, items, moved){
    const sig = langPref() + attr + items.map(function(i){ return i.at || i.n; }).join(",");
    const anew = box.__sig !== sig;
    if (anew){
      box.__sig = sig;
      box.innerHTML = items.map(function(i){
        return '<button type="button" ' + attr + '="' + escapeHTML(i.at || i.n) + '" aria-label="' + escapeHTML(i.aria) + '">' + escapeHTML(i.n) + '</button>';
      }).join("");
    }
    let wave = 0, stop = 0;
    items.forEach(function(i, x){
      const b = box.children[x], fresh = moved && !anew && i.on && b.getAttribute("aria-pressed") !== i.on;
      b.className = i.cls + (fresh ? " vp-pop" : "");
      b.style.animationDelay = fresh ? Math.min(wave++, 14) * 14 + "ms" : "";
      b.setAttribute("aria-pressed", i.on || "false");
      if (b === document.activeElement || (!stop && i.on)) stop = x + 1;
    });
    items.forEach(function(i, x){ box.children[x].tabIndex = x === Math.max(0, stop - 1) ? 0 : -1; });
  }
  function build(){
    st.built = true;
    const field = function(k){ return '<div class="vp-field"><label class="vp-cap vp-cap-' + k + '" for="' + uid + k + '"></label>' +
      '<button type="button" class="vp-box vp-box-' + k + '" id="' + uid + k + '" data-vp-box="' + k + '" aria-expanded="false" aria-controls="' + uid + k + 'f"></button></div>'; };
    const fold = function(k, inner){ return '<div class="vp-fold vp-fold-' + k + '" id="' + uid + k + 'f" role="group" hidden>' + inner +
      '<div class="vp-acts"><button type="button" class="vp-done" data-vp-done></button>' + (k === "v" ? '<button type="button" class="vp-all" data-vp-all></button>' : '') + '</div></div>'; };
    host.innerHTML = '<div class="vp-boxes">' + field("ch") + field("v") + '</div>' +
      fold("ch", '<p class="vp-hint vp-hint-ch" aria-live="polite"></p><div class="vp-chapters"></div>') +
      fold("v", '<div class="vp-sides tp-seg wide"><button type="button" data-vp-side="0"></button><button type="button" data-vp-side="1"></button></div>' +
        '<p class="vp-hint vp-hint-v" aria-live="polite"></p><div class="vp-verses"></div>') +
      '<p class="vp-now" role="status"><strong class="vp-ref"></strong> <span class="vp-count"></span><span class="vp-words"></span></p>';
  }
  function render(moved){
    const r = opts.get(), chs = opts.chapters();
    host.hidden = !(r && r.c1 > 0 && r.v1 > 0 && chs.length);
    if (host.hidden) return;
    if (!st.built) build();
    st.key = keyOf(r);
    const one = r.c1 === r.c2, whole = isWhole(r);
    let n = 0;
    chs.forEach(function(c){ opts.verses(c).forEach(function(v){
      if ((c > r.c1 || (c === r.c1 && v >= r.v1)) && (c < r.c2 || (c === r.c2 && v <= r.v2))) n++;
    }); });
    // The one line that says what is picked.
    part("vp-ref").textContent = whole ? T(one ? "vp.refOne" : "vp.refMany", { a: r.c1, b: r.c2 })
      : T("vp.refVerses", { ref: r.c1 + ":" + r.v1 + (one && r.v1 === r.v2 ? "" : "–" + (one ? "" : r.c2 + ":") + r.v2) });
    part("vp-count").textContent = "· " + T("vp.nVerses", { n: n });
    part("vp-words").textContent = opts.words ? " · " + T("vp.nWords", { n: opts.words().toLocaleString("en-US") }) : "";
    // The two boxes.
    const says = { ch: T(one ? "vp.chOne" : "vp.chMany", { a: r.c1, b: r.c2 }),
      v: whole ? T("vp.allVerses") : !one ? T("vp.vAcross", { a: r.c1 + ":" + r.v1, b: r.c2 + ":" + r.v2 }) : T(r.v1 === r.v2 ? "vp.vOne" : "vp.vMany", { a: r.v1, b: r.v2 }) };
    ["ch", "v"].forEach(function(k){
      const cap = T(k === "ch" ? "vp.chapters" : "vp.verses"), box = part("vp-box-" + k), fold = part("vp-fold-" + k), on = st.open === k;
      part("vp-cap-" + k).textContent = cap;
      box.textContent = says[k];
      box.setAttribute("aria-label", cap + ": " + says[k]);
      box.setAttribute("aria-expanded", String(on));
      fold.setAttribute("aria-label", cap);
      fold.hidden = !on;
    });
    if (!st.open) return;
    const fold = part("vp-fold-" + st.open), done = fold.querySelector(".vp-done"), wait = st.from !== null;
    // (complete and closing: the words stay as they were, nothing asks again)
    if (!st.full) done.textContent = wait ? T(st.open === "ch" ? "vp.onlyCh" : "vp.onlyV", { n: st.from }) : T("vp.done");
    if (!st.full) done.classList.toggle("is-ask", wait);
    if (st.open === "ch"){
      if (!st.full) part("vp-hint-ch").textContent = T(wait ? "vp.chLast" : "vp.chFirst");
      buttons(part("vp-chapters"), "data-vp-ch", chs.map(function(c){
        const inside = c >= r.c1 && c <= r.c2;
        const full = inside && (c > r.c1 || r.v1 === ends(c)[0]) && (c < r.c2 || r.v2 === ends(c)[1]);
        return { n: c, aria: T("vp.chapterAria", { n: c }), on: full ? "true" : inside ? "mixed" : "",
          cls: "vp-ch" + (full ? " is-full" : inside ? " in-sel" : "") + (c === st.from ? " is-from" : "") };
      }), moved);
      return;
    }
    // One chapter: its first and its last verse. Several: one end at a
    // time, the start in the first chapter and the stop in the last one.
    const c = one ? r.c1 : st.side ? r.c2 : r.c1, sides = part("vp-sides"), all = part("vp-all");
    sides.hidden = one;
    [r.c1 + ":" + r.v1, r.c2 + ":" + r.v2].forEach(function(ref, x){
      const b = sides.children[x];
      b.textContent = T(x ? "vp.stop" : "vp.start", { ref: ref });
      b.setAttribute("aria-pressed", String(st.side === x));
      b.classList.toggle("active", st.side === x);
    });
    if (!st.full) part("vp-hint-v").textContent = one ? T(wait ? "vp.vLast" : "vp.vFirst") : T(st.side ? "vp.vStop" : "vp.vStart", { n: c });
    if (!st.full) all.hidden = whole;
    all.textContent = T("vp.allVerses");
    buttons(part("vp-verses"), "data-vp-v", opts.verses(c).map(function(v){
      const on = (c > r.c1 || v >= r.v1) && (c < r.c2 || v <= r.v2);
      const edge = (c === r.c1 && v === r.v1) || (c === r.c2 && v === r.v2);
      return { n: v, at: c + ":" + v, aria: T("vp.verseAria", { c: c, v: v }), on: on ? "true" : "",
        cls: "vp-v" + (edge ? " is-edge" : on ? " in-sel" : "") + (one && v === st.from ? " is-from" : "") };
    }), moved);
  }

  // ── opening and closing ──
  // Within the page: what is below makes room, nothing lies on top. A
  // press is moved by glide.js; a close that comes by itself asks it to; in
  // the study plan's sheet, which glide.js leaves alone, it moves here.
  function shift(change, by){
    if (!by && window.TPGlide && host.closest("[data-glide]")) return window.TPGlide.around(host, change);
    change();
  }
  function drawer(k, open, change){
    const el = part("vp-fold-" + k);
    let calm = true;
    try { calm = !el.animate || !!host.closest("[data-glide]") || window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch(e){}
    if (calm) return change();
    const all = { height: "0px", paddingTop: "0px", paddingBottom: "0px", marginTop: "0px", opacity: 0 }, soft = "cubic-bezier(.22,.61,.21,1)";
    const now = function(){ const c = getComputedStyle(el); return { height: el.offsetHeight + "px", paddingTop: c.paddingTop, paddingBottom: c.paddingBottom, marginTop: c.marginTop, opacity: 1 }; };
    if (open){ change(); el.style.overflow = "hidden"; el.animate([all, now()], { duration: 280, easing: soft }).onfinish = function(){ el.style.overflow = ""; }; return; }
    const was = now();
    change();   // closed at once for everything but the eye
    el.hidden = false; el.inert = true; el.style.overflow = "hidden";
    el.animate([was, all], { duration: 200, easing: soft }).onfinish = function(){ el.inert = false; el.style.overflow = ""; el.hidden = st.open !== k; };
  }
  function openBox(k){
    if (st.open === k) return;
    clearTimeout(st.timer); st.timer = null; st.full = false;
    st.open = k; st.from = null; st.side = 0;
    drawer(k, true, render);
    document.addEventListener("click", outside, true);
    document.addEventListener("keydown", keys, true);
    soon(part("vp-fold-" + k));
  }
  // own: not from a press that glide.js already watches. back: the person is
  // done with it, so the boxes come back into sight and take the focus.
  function close(own, back){
    clearTimeout(st.timer); st.timer = null;
    document.removeEventListener("click", outside, true);
    document.removeEventListener("keydown", keys, true);
    const k = st.open;
    st.look++;   // nothing scrolls after a box that is gone
    if (!k) return;
    st.open = st.from = null; st.full = false;
    if (!host.isConnected) return render();
    shift(function(){ drawer(k, false, render); }, !own);
    if (!back) return;
    part("vp-box-" + k).focus({ preventScroll: true });
    soon(part("vp-boxes"));
  }
  // A pick that is complete: it is seen, then its box closes by itself.
  function finish(){
    range();
    clearTimeout(st.timer);
    st.timer = setTimeout(function(){ close(true, true); }, VP_REST);
  }
  // Brings the open box into the part of the screen that nothing covers
  // (the top bar, the Play button at the bottom), the two boxes first.
  function soon(el){
    const mine = ++st.look;
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ if (mine === st.look) show(el); }); });
  }
  function show(el){
    const top = part("vp-boxes").getBoundingClientRect().top, end = el.getBoundingClientRect().bottom;
    let view = host.parentElement, hi = 84, lo = window.innerHeight;
    while (view && !(/auto|scroll/.test(getComputedStyle(view).overflowY) && getComputedStyle(view).position === "fixed")) view = view.parentElement;
    if (view) hi = 12;
    for (let e = document.elementFromPoint(host.getBoundingClientRect().left + 20, lo - 6); e && !e.contains(host); e = e.parentElement)
      if (/fixed|sticky/.test(getComputedStyle(e).position)) lo = Math.min(lo, e.getBoundingClientRect().top);
    const by = top < hi ? top - hi : Math.min(Math.max(0, end + 14 - lo), top - hi);
    let calm = false;
    try { calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch(e){}
    if (Math.abs(by) > 2 && window.TPGlide) window.TPGlide.rolls();
    if (Math.abs(by) > 2) (view || window).scrollBy({ top: by, behavior: calm ? "auto" : "smooth" });
  }
  function outside(e){ if (!host.contains(e.target)) close(true); }
  function keys(e){
    if (e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); close(true, true); return; }
    const b = e.target, box = b && b.parentElement;
    if (!box || !host.contains(b) || !/^vp-(chapters|verses)$/.test(box.className)) return;
    const l = Array.prototype.slice.call(box.children), at = l.indexOf(b), row = l.filter(function(x){ return x.offsetTop === l[0].offsetTop; }).length;
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, ArrowDown: at + row, ArrowUp: at - row, Home: 0, End: l.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    if (!l[to]) return;
    b.tabIndex = -1; l[to].tabIndex = 0; l[to].focus();
  }
  function range(){ try { if (window.TPSfx) window.TPSfx.play("confirm"); } catch(e){} }

  host.addEventListener("click", function(e){
    const b = e.target && e.target.closest ? e.target.closest("button") : null;
    if (!b || !host.contains(b) || b.disabled) return;
    const r = opts.get(), k = b.getAttribute("data-vp-box");
    if (k){
      if (st.open === k) return close(false, true);
      openBox(k);
      // Opened from the keyboard or by a screen reader: on to the numbers.
      if (e.detail === 0){ const f = part("vp-fold-" + k).querySelector('[tabindex="0"]'); if (f) f.focus({ preventScroll: true }); }
      return;
    }
    if (st.full) return;   // complete and closing: a finger that taps twice changes nothing
    if (b.hasAttribute("data-vp-ch")){
      const c = parseInt(b.getAttribute("data-vp-ch"), 10), first = st.from === null;
      const from = first ? c : Math.min(c, st.from), to = first ? c : Math.max(c, st.from);
      st.from = first ? c : null;
      put({ c1: from, v1: ends(from)[0], c2: to, v2: ends(to)[1] }, !first);
    } else if (b.hasAttribute("data-vp-v")){
      const p = b.getAttribute("data-vp-v").split(":"), c = +p[0], v = +p[1];
      if (r.c1 !== r.c2){
        // The numbers of the other chapter come up under the finger: the
        // second tap of a double one must not count there.
        if (st.side && Date.now() - st.turned < 350) return;
        if (!st.side){ st.side = 1; st.turned = Date.now(); put({ c1: c, v1: v, c2: r.c2, v2: r.v2 }); }
        else put({ c1: r.c1, v1: r.v1, c2: c, v2: v }, true);
      } else {
        const first = st.from === null, a = first ? v : Math.min(v, st.from), z = first ? v : Math.max(v, st.from);
        st.from = first ? v : null;
        put({ c1: c, v1: a, c2: c, v2: z }, !first);
      }
    } else if (b.hasAttribute("data-vp-side")){
      st.side = +b.getAttribute("data-vp-side");
      render();
    } else if (b.hasAttribute("data-vp-all")){
      st.from = null;
      put({ c1: r.c1, v1: ends(r.c1)[0], c2: r.c2, v2: ends(r.c2)[1] }, true);
    } else if (b.hasAttribute("data-vp-done")){
      close(false, true);
    }
  });
  function refresh(anew){
    if (st.setting) return;
    const r = opts.get(), chs = opts.chapters();
    if (st.open && (anew === true || !(r && r.c1 > 0 && chs.length) || keyOf(r) !== st.key)) close(true);
    render();
  }
  refresh();
  return { refresh: refresh, close: function(){ close(true); } };
}
// The same picker over a page's four range selects (ids: from chapter,
// from verse, to chapter, to verse). Each pick is announced with the
// change events a person would fire, so every listener runs as before.
// `box` gets vp-on, which puts the selects themselves out of sight.
function rrgVersePickerOn(o){
  const el = function(id){ return document.getElementById(id); };
  const num = function(i){ return parseInt(el(o.ids[i]).value, 10); };
  if (!o.host || !el(o.ids[0])) return null;
  function fire(i, val){ const s = el(o.ids[i]); s.value = String(val); s.dispatchEvent(new Event("change", { bubbles: true })); }
  const vp = rrgVersePicker({
    host: o.host,
    chapters: function(){ return o.chapters(o.ver()).map(function(c){ return c.chapter; }); },
    verses: function(ch){ return o.verses(o.ver(), ch).map(function(v){ return v[0]; }); },
    get: function(){ return { c1: num(0), v1: num(1), c2: num(2), v2: num(3) }; },
    set: function(r){
      el(o.ids[0]).value = String(r.c1);
      fire(2, r.c2); fire(1, r.v1); fire(3, r.v2);
    },
    words: o.words
  });
  o.box.classList.add("vp-on");
  return vp;
}
RRG.versePickerOn = rrgVersePickerOn;
RRG.versePicker = rrgVersePicker;
RRG.strings = RRG_STRINGS;
RRG.langPref = langPref;
// v2.61.1: is this text one of the string's wordings, in EITHER
// language? Code that keeps or clears a line by comparing it with
// RRG.t(key) only knew the current language, so after a live
// switch the old-language line no longer matched and stayed on
// screen in English (the lobby's "You can start now…" line).
RRG.isText = function(text, key){
  const e = RRG_STRINGS[key];
  if (!e) return false;
  return text === e.en || text === e.ko || text === rrgT(key);
};
function rrgLocale(){ return langPref() === "ko" ? "ko-KR" : "en-AU"; }
RRG.locale = rrgLocale;
RRG.fmtNum = function(n){
  try { return new Intl.NumberFormat(rrgLocale()).format(n); } catch(e){ return String(n); }
};
RRG.fmtDate = function(ts, opts){
  try { return new Date(ts).toLocaleDateString(rrgLocale(), opts || { day: "numeric", month: "short", year: "numeric" }); } catch(e){ return ""; }
};
RRG.fmtTime = function(ts, opts){
  try { return new Date(ts).toLocaleTimeString(rrgLocale(), opts || { hour: "numeric", minute: "2-digit" }); } catch(e){ return ""; }
};
// Achievement display text from the table (the defs keep the
// English as their source of truth; the suite holds table-en and
// def in step, so the two can never drift).
function achName(def){ return rrgT("ach." + def.id + ".name"); }
RRG.achName = function(def){ return achName(def) + (def.detail ? " (" + achDetail(def) + ")" : ""); };
function achDetail(def){ return def.detail ? rrgT("ach." + def.id + ".detail") : ""; }
function achHowto(def){ return rrgT("ach." + def.id + ".howto"); }
function avatarName(av){ return av ? rrgT("avatar." + av.id) : ""; }
function avatarSpecies(av){ return av ? rrgT("avatar." + av.id + ".species") : ""; }
// Static-markup translation: elements carry data-i18n (text),
// data-i18n-html (markup), data-i18n-ph (placeholder) or
// data-i18n-aria (aria-label); the English stays in the markup as
// the no-JS / first-paint text and this pass swaps it when the
// language is Korean. Re-run on every language change.
function rrgApplyI18n(root){
  const r = root || document;
  if (!r || !r.querySelectorAll) return;
  r.querySelectorAll("[data-i18n]").forEach(function(el){
    const k = el.getAttribute("data-i18n");
    if (k){ el.textContent = rrgT(k); rrgDecorate(el, k); }
  });
  r.querySelectorAll("[data-i18n-html]").forEach(function(el){
    const k = el.getAttribute("data-i18n-html");
    if (k){ el.innerHTML = rrgT(k); rrgDecorate(el, k); }
  });
  r.querySelectorAll("[data-i18n-ph]").forEach(function(el){
    const k = el.getAttribute("data-i18n-ph");
    if (k) el.setAttribute("placeholder", rrgT(k));
  });
  r.querySelectorAll("[data-i18n-aria]").forEach(function(el){
    const k = el.getAttribute("data-i18n-aria");
    if (k) el.setAttribute("aria-label", rrgT(k));
  });
  r.querySelectorAll("[data-i18n-alt]").forEach(function(el){
    const k = el.getAttribute("data-i18n-alt");
    if (k) el.setAttribute("alt", rrgT(k));
  });
  if (window.TPSeat && TPSeat.manyIn) TPSeat.manyIn(r);   // how many can play, from the one table (leave-seat.js)
}
RRG.applyI18n = rrgApplyI18n;
// The language segmented control — the theme control's sibling:
// same .theme-seg shell, two buttons whose labels are each
// language's own name (English / 한국어 — never translated).
// Built here once for the profile panel; settings.html carries
// the identical static markup. One delegated click handler
// (langInit, below) serves both, exactly like the theme control.
function langSegHTML(){
  return '<div class="tp-seg theme-seg lang-seg" role="group" aria-label="' + rrgT("lang.label") + '">' +
    '<button type="button" class="theme-seg-btn" data-lang-value="en">English</button>' +
    '<button type="button" class="theme-seg-btn" data-lang-value="ko">한국어</button>' +
    "</div>";
}
RRG.langSegHTML = langSegHTML;
function langSyncControls(){
  const pref = langPref();
  const btns = document.querySelectorAll("[data-lang-value]");
  for (let i = 0; i < btns.length; i++){
    const on = btns[i].getAttribute("data-lang-value") === pref;
    btns[i].classList.toggle("on", on);
    btns[i].setAttribute("aria-pressed", on ? "true" : "false");
    btns[i].disabled = !!rrgLangHeldAs;
  }
  // v2.72.0: the held-round note under each language control.
  const segs = document.querySelectorAll(".lang-seg");
  for (let i = 0; i < segs.length; i++){
    let note = segs[i].nextElementSibling;
    if (!(note && note.classList.contains("lang-held-note"))) note = null;
    if (rrgLangHeldAs){
      if (!note){
        note = document.createElement("p");
        note.className = "note lang-held-note";
        segs[i].parentNode.insertBefore(note, segs[i].nextSibling);
      }
      note.textContent = rrgT("lang.heldNote");
    } else if (note) note.remove();
  }
}
// v2.61.2: the language this page last DREW. A change is judged
// against this, never against localStorage: another tab (or window)
// writes localStorage first, so comparing with it made this page
// decide "nothing changed" and skip its redraw. Pressing 한국어 here
// then swapped the static text but not the script-drawn lines, and
// the lobby's bot note stayed English beside Korean buttons.
let rrgLangShown = null;
function rrgLangDrawn(){ return rrgLangShown || langPref(); }
function rrgLangChanged(value){
  try { document.dispatchEvent(new CustomEvent("tp-lang-change", { detail: { lang: value } })); } catch(e){}
  rrgEmit();
}
function langApply(){
  rrgLangShown = langPref();
  try { document.documentElement.setAttribute("lang", langPref()); } catch(e){}
  langSyncControls();
  rrgApplyI18n(document);
}
let langWired = false;
function langInit(){
  langApply();
  if (langWired) return;
  langWired = true;
  document.addEventListener("click", function(ev){
    const t = ev.target;
    if (!t || !t.closest) return;
    const btn = t.closest("[data-lang-value]");
    if (btn) RRG.setLang(btn.getAttribute("data-lang-value"));
  });
}
RRG.setLang = function(value){
  if (LANG_VALUES.indexOf(value) < 0) return false;
  if (rrgLangHeldAs){
    if (value !== rrgLangHeldAs) RRG.toast(rrgT("lang.heldNote"));
    return false;
  }
  lsSet(LANG_KEY, value);
  // v2.300.0: the selector first, then all the words of the page (soft.js, after)
  const draw = function(){
    RRG.langTurning = "";
    const changed = value !== rrgLangDrawn();
    langApply();
    // Pages re-render their dynamic content off this event (and
    // off RRG's own change emit, which renderShell rides on).
    if (changed) rrgLangChanged(value);
  };
  RRG.langTurning = value;   // chosen here a moment ago, its words are on their way
  langSyncControls();
  rrgSavePref("lang", value);
  if (window.TPSoft) TPSoft.after(".lang-seg", draw); else draw();
  return true;
};
// v2.72.0: a game holds the language for its countdown and round
// (on = true) and lets go after (on = false); a change that came in
// meanwhile (another tab, the account) is applied then.
RRG.langHold = function(on){
  if (on){
    if (!rrgLangHeldAs) { rrgLangHeldAs = rrgLangDrawn(); langSyncControls(); }
    return;
  }
  if (!rrgLangHeldAs) return;
  rrgLangHeldAs = null;
  if (langPref() !== rrgLangDrawn()){ langApply(); rrgLangChanged(langPref()); }
  else langSyncControls();
};
RRG.langHeld = function(){ return !!rrgLangHeldAs; };
// The account's stored language wins on sign-in: the prefs
// listener in rrgAttachUserListeners feeds every value through
// here. A stored value is mirrored into localStorage, so the
// pre-paint snippet agrees on the next load — on this site and
// on Origin. No stored value leaves the device choice untouched.
function rrgLangAdoptAccount(value){
  if (LANG_VALUES.indexOf(value) < 0) return;
  // v2.72.0: mid-round it waits on the device (RRG.langHold).
  if (rrgLangHeldAs){ lsSet(LANG_KEY, value); return; }
  if (value === RRG.langTurning) return;   // our own choice, back from the account
  if (value !== langPref()) lsSet(LANG_KEY, value);
  if (value !== rrgLangDrawn()){
    langApply();
    rrgLangChanged(value);
  }
}
// v2.61.2: another tab or window changed the language: follow it now.
try {
  window.addEventListener("storage", function(ev){
    if (ev.key !== LANG_KEY) return;
    if (rrgLangHeldAs) return;   // v2.72.0: applied when the round ends
    if (langPref() === rrgLangDrawn()) return;
    langApply();
    rrgLangChanged(langPref());
  });
} catch(e){}

// ── Project theme (v2.3.0 — the owner: "make the dark mode part of the
// settings and mini settings", "and take it away from the 13 pages
// origin toolbar") ──
// ONE theme preference for the whole 13 Pages, shared with
// Origin by contract: localStorage "tp_theme" holds
// "light" | "dark" | "auto" (auto = follow the device's
// prefers-color-scheme; unset reads as auto). Both sites live on the
// same origin (testinzon.github.io), so the key is shared. The
// resolved theme is applied as data-theme="dark" on <html> (light =
// attribute absent); every page's <head> carries the identical
// pre-paint snippet that applies the cached value before first
// paint, and this engine keeps it live afterwards: device changes
// while on auto, the Settings page control, the profile panel's
// mini-settings control, and — for signed-in players — sync with
// users/<uid>/prefs/theme (the stored account value wins on sign-in
// and is mirrored into localStorage; changing the setting writes
// both stores).
const THEME_KEY = "tp_theme";
const THEME_VALUES = ["light", "dark", "auto"];
function themePref(){
  const v = lsGet(THEME_KEY);
  return THEME_VALUES.indexOf(v) >= 0 ? v : "auto";
}
function themeResolved(pref){
  pref = pref || themePref();
  if (pref === "dark") return "dark";
  if (pref === "light") return "light";
  return (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
}
function themeApply(){
  const resolved = themeResolved();
  const page = document.documentElement, night = !!(page.getAttribute && page.getAttribute("data-night")); // a game that plays by night is always dark: the choice picks its hour
  // The whole page changes in one go: whatever glides from colour to colour by itself (a pill, a tab, its words) stood white and
  // empty on the dark page for a moment (the owner's recording, 30 Dec 2026). Movements go on, only colours don't glide now.
  const was = page.getAttribute && page.getAttribute("data-theme") === "dark", dark = resolved === "dark" || night, turn = was !== dark && page.classList && document.body;
  if (turn) page.classList.add("theme-turn");
  if (night) page.setAttribute("data-night", resolved === "dark" ? "midnight" : "evening");
  if (dark) page.setAttribute("data-theme", "dark");
  else page.removeAttribute("data-theme");
  if (turn && window.requestAnimationFrame) requestAnimationFrame(function(){ requestAnimationFrame(function(){ page.classList.remove("theme-turn"); }); });
  themeSyncControls();
  return resolved;
}
function themeSyncControls(){
  const pref = themePref();
  const btns = document.querySelectorAll("[data-theme-value]");
  for (let i = 0; i < btns.length; i++){
    const on = btns[i].getAttribute("data-theme-value") === pref;
    btns[i].classList.toggle("on", on);
    btns[i].setAttribute("aria-pressed", on ? "true" : "false");
  }
}
// The one segmented control's markup — built here once and used by
// the profile panel; settings.html carries the identical static
// markup. One click handler (delegated, below) serves both.
function themeSegHTML(){
  return '<div class="tp-seg theme-seg" role="group" aria-label="' + rrgT("theme.label") + '">' +
    '<button type="button" class="theme-seg-btn" data-theme-value="light">' + rrgLabel("theme.light") + '</button>' +
    '<button type="button" class="theme-seg-btn" data-theme-value="dark">' + rrgLabel("theme.dark") + '</button>' +
    '<button type="button" class="theme-seg-btn" data-theme-value="auto">' + rrgLabel("theme.auto") + '</button>' +
    "</div>";
}
let themeWired = false;
function themeInit(){
  themeApply();
  if (themeWired) return;
  themeWired = true;
  if (window.matchMedia){
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = function(){ if (themePref() === "auto") themeApply(); };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }
  document.addEventListener("click", function(ev){
    const t = ev.target;
    if (!t || !t.closest) return;
    const btn = t.closest("[data-theme-value]");
    if (btn) RRG.setTheme(btn.getAttribute("data-theme-value"));
  });
}
RRG.themePref = themePref;
RRG.themeResolved = function(){ return themeResolved(); };
RRG.setTheme = function(value){
  if (THEME_VALUES.indexOf(value) < 0) return false;
  lsSet(THEME_KEY, value);
  themeApply();
  rrgSavePref("theme", value);
  return true;
};
// The account's stored theme wins on sign-in: the prefs listener in
// rrgAttachUserListeners feeds every value through here. A stored
// value is mirrored into localStorage, so the pre-paint snippet
// agrees on the next load — on this site and on Origin. No stored
// value (or an invalid one) leaves the device preference untouched.
function rrgThemeAdoptAccount(value){
  if (THEME_VALUES.indexOf(value) < 0) return;
  if (value !== themePref()) lsSet(THEME_KEY, value);
  themeApply();
}
async function rrgLoadAccount(user){
  RRG.user = user;
  const db = RRG._db, uid = user.uid;
  const fresh = window.TPFresh ? TPFresh.check(db, uid) : null;   // fresh.js
  try {
    const profileRef = db.ref("users/" + uid + "/profile");
    const snapshot = await profileRef.once("value");
    const profile = snapshot.val() || {};
    // Migration: the earlier build stored the player's name as displayName.
    if (!profile.username && profile.displayName){
      profile.username = profile.displayName;
      try { await profileRef.child("username").set(profile.username); } catch(e){}
    }
    if (rrgAvatarTidy(profile)) profileRef.child("avatarId").set(profile.avatarId).catch(function(){});      // one of the first five animals, or none: what the own screen shows is saved
    if (!profile.friendCode){
      profile.friendCode = await rrgClaimFriendCode(uid);
      if (profile.friendCode) await profileRef.child("friendCode").set(profile.friendCode);
    }
    RRG.profile = profile;
    // Username index backfill: a profile created before the index
    // existed claims its current name on load (fire and forget — if
    // another account somehow holds it, nothing changes here; the
    // player is only asked to pick a new name when they next save).
    if (profile.username) RRG.claimUsername(profile.username);
    // Public trackers backfill (v2.2.0): the small numbers node friends
    // are allowed to see is synced from the private stats on load, so
    // pre-v2.2.0 accounts show correct counts to friends straight away.
    try {
      const statsSnap = await db.ref("users/" + uid + "/stats").once("value");
      const st = statsSnap.val() || {};
      await db.ref("users/" + uid + "/trackers").update(trackersFromStats(st));
    } catch(e){}
  } catch(e){
    if (!RRG.profile) RRG.profile = {};
  }
  await fresh;   // before any copy on this device is offered to the account
  rrgSetPresence();
  rrgAttachUserListeners();
}
// ── Account slots & the device registry (v2.13.0 — the owner, 19 Dec 2026:
// "make it into a proper add account feature rather than just
// switching… it seems to only allow 1 account at once") ──
// Firebase Auth holds ONE current user per app instance, so each
// account on this device gets its own app instance — a "slot".
// Slot 0 is the default app, exactly as before this version; slots
// 1–4 are named instances ("acct1"…"acct4"), each with its own Auth
// persistence namespace, so their sessions survive side by side and
// switching is a reload, never a fresh sign-in. The registry below
// is a UI mirror only (which accounts exist here, for the switcher
// lists); each slot's Auth state is the truth, and RRG.init
// reconciles the mirror at every boot. The full design note is
// ACCOUNT-SLOTS-DESIGN.md in this repo.
const ACCOUNTS_KEY = "tp_accounts";
const ACTIVE_SLOT_KEY = "tp_active_slot";
const ADD_SLOT_KEY = "tp_add_slot";
const MAX_ACCOUNTS = 5;
function rrgNormalizeSlot(value){
  const n = parseInt(value, 10);
  return (isFinite(n) && n >= 0 && n < MAX_ACCOUNTS) ? n : 0;
}
function rrgActiveSlot(){ return rrgNormalizeSlot(lsGet(ACTIVE_SLOT_KEY)); }
function rrgBootSlot(){
  // The boot slot is the active slot everywhere — EXCEPT on the
  // sign-in page while an Add account is in flight: there the page
  // must talk to the ADD slot's Auth, so the new account signs in
  // alongside the active one instead of replacing it.
  if (rrgIsSigninPage()){
    const add = lsGet(ADD_SLOT_KEY);
    if (add !== null && add !== "") return rrgNormalizeSlot(add);
  }
  return rrgActiveSlot();
}
function rrgSetActiveSlot(slot){
  slot = rrgNormalizeSlot(slot);
  lsSet(ACTIVE_SLOT_KEY, slot === 0 ? "" : String(slot));
}
function rrgSlotApp(slot){
  // The app instance for a slot, initialised on first use. Slot 0
  // resolves to the default app — the very object the pre-v2.13.0
  // init initialised — so slot 0's behaviour is unchanged.
  const cfg = window.FIREBASE_CONFIG;
  const apps = firebase.apps || [];
  slot = rrgNormalizeSlot(slot);
  if (slot === 0){
    for (let i = 0; i < apps.length; i++) if (apps[i] && apps[i].name === "[DEFAULT]") return apps[i];
    return firebase.initializeApp(cfg);
  }
  const name = "acct" + slot;
  for (let i = 0; i < apps.length; i++) if (apps[i] && apps[i].name === name) return apps[i];
  return firebase.initializeApp(cfg, name);
}
// v2.71.1 (the owner, 23 Dec 2026: "Add / switch account" then "Add
// account" sometimes landed on Home). Signing a slot out is only
// real once that slot's Auth has finished restoring its saved
// session: a freshly initialised named instance loads it
// asynchronously, so an immediate signOut() can resolve first and
// leave the account signed in (the v2.13.1 Remove bug). Every
// sign-out of a slot that is NOT this page's boot slot goes through
// here: wait for the slot's first auth-state fire, sign out, and
// report whether the slot is really empty afterwards.
async function rrgSlotAuthSettled(auth){
  await new Promise(function(resolve){
    let unsub = null, done = false;
    const finish = function(){ if (done) return; done = true; try { if (unsub) unsub(); } catch(e){} resolve(); };
    unsub = auth.onAuthStateChanged(finish, finish);
  });
}
async function rrgSlotSignOutVerified(slot){
  if (typeof firebase === "undefined" || !firebase.auth || !isFirebaseConfigured(window.FIREBASE_CONFIG)) return true;
  try {
    const auth = firebase.auth(rrgSlotApp(slot));
    await rrgSlotAuthSettled(auth);
    if (!auth.currentUser || auth.currentUser.isAnonymous) return true;
    if (window.TPSeat) await TPSeat.leave(auth.currentUser, "signedOut", slot);   // v2.173.0: out of the room first
    await auth.signOut();
    return !auth.currentUser;
  } catch(e){ return false; }
}
// v2.173.0: the person using this device steps aside for another account:
// their seat in a room goes with them, while they are still signed in.
async function rrgActiveLeaves(why){
  if (!window.TPSeat || !RRG.available) return;
  try {
    const slot = rrgActiveSlot(), auth = slot === RRG._slot ? RRG._auth : firebase.auth(rrgSlotApp(slot));
    await rrgSlotAuthSettled(auth);
    await TPSeat.leave(auth.currentUser, why, slot);
  } catch(e){}
}
function rrgAccountsRead(){
  try {
    const raw = lsGet(ACCOUNTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    const seen = {};
    return list.filter(function(e){ return e && typeof e === "object"; })
      .map(function(e){
        return { slot: rrgNormalizeSlot(e.slot), email: String(e.email || ""), uid: String(e.uid || ""),
          username: String(e.username || ""), avatarId: String(e.avatarId || ""), look: e.look && typeof e.look === "object" ? e.look : null };
      })
      .filter(function(e){ if (seen[e.slot]) return false; seen[e.slot] = true; return true; })
      .sort(function(a, b){ return a.slot - b.slot; });
  } catch(e){ return []; }
}
function rrgAccountsWrite(list){
  try { lsSet(ACCOUNTS_KEY, list.length ? JSON.stringify(list) : ""); } catch(e){}
}
RRG.accountsList = function(){ return rrgAccountsRead(); };
function rrgAccountsUpsert(entry){
  // An account lives in exactly one slot: an entry holding the same
  // uid in another slot is displaced, and that slot is signed out so
  // the mirror never promises a session that has moved.
  const displaced = rrgAccountsRead().filter(function(e){
    return e.slot !== entry.slot && entry.uid && e.uid === entry.uid;
  });
  const list = rrgAccountsRead().filter(function(e){
    return e.slot !== entry.slot && (!entry.uid || e.uid !== entry.uid);
  });
  list.push(entry);
  list.sort(function(a, b){ return a.slot - b.slot; });
  rrgAccountsWrite(list);
  // v2.71.1: the displaced slot's sign-out is VERIFIED (it used to
  // be a bare signOut() on a just-initialised instance, which could
  // run before the saved session loaded and leave the account signed
  // in with no registry entry: an invisible "orphan" session that the
  // next Add account then picked as its "free" slot).
  displaced.forEach(function(e){ rrgSlotSignOutVerified(e.slot); });
}
function rrgAccountsDrop(slot){
  // v2.173.0: with its name, picture and friends, or the next account in this
  // slot was painted as the last one for a moment.
  lsSet(slot === 0 ? ACCOUNT_CACHE_KEY : ACCOUNT_CACHE_KEY + "_acct" + slot, "");
  rrgAccountsWrite(rrgAccountsRead().filter(function(e){ return e.slot !== slot; }));
}
// Refresh the boot slot's registry entry from the live user +
// profile (called once the account has loaded, and by Settings
// before it renders the switcher list).
RRG.refreshActiveAccountEntry = function(){
  if (!RRG.user) return;
  rrgAccountsUpsert({
    slot: (typeof RRG._slot === "number" ? RRG._slot : rrgBootSlot()),
    email: RRG.user.email || "", uid: RRG.user.uid,
    username: RRG.username() || "", avatarId: (RRG.profile && RRG.profile.avatarId) || "", look: (RRG.profile && RRG.profile.look) || null   // v2.519.0: as they are dressed, eyes too
  });
};
// The slot an in-flight Add account is signing into, or null.
RRG.addSlot = function(){
  const add = lsGet(ADD_SLOT_KEY);
  return (add === null || add === "") ? null : rrgNormalizeSlot(add);
};
// Add account: claim the next free slot and hand over to the
// sign-in page, which boots that slot (see rrgBootSlot).
// v2.71.1 root fix: "free" used to mean only "not in the registry".
// A slot that still held a saved session (an orphan, see
// rrgAccountsUpsert) looked free, so the sign-in page booted an
// account that was ALREADY signed in, judged the add complete and
// went straight to Home, quietly switching to that account. Now a
// slot is used only once its own Auth proves it empty: a leftover
// session is signed out (verified) first, and a slot that cannot be
// emptied is skipped. Async: callers await it.
RRG.beginAddAccount = async function(){
  const list = rrgAccountsRead();
  const used = {};
  list.forEach(function(e){ used[e.slot] = true; });
  used[rrgActiveSlot()] = true;
  if (list.length >= MAX_ACCOUNTS){
    return { ok: false, msg: rrgT("acct.maxReached", { n: MAX_ACCOUNTS }) };
  }
  let slot = -1, sawFree = false;
  for (let i = 1; i < MAX_ACCOUNTS; i++){
    if (used[i]) continue;
    sawFree = true;
    if (await rrgSlotSignOutVerified(i)){ slot = i; break; }
  }
  if (slot === -1){
    return { ok: false, msg: sawFree ? rrgT("acct.addNotReady") : rrgT("acct.maxReached", { n: MAX_ACCOUNTS }) };
  }
  lsSet(ADD_SLOT_KEY, String(slot));
  rrgGo("index.html");
  return { ok: true, slot: slot };
};
// Add-mode completion (called by the sign-in page): the add slot
// becomes the active slot and the flag clears.
let rrgAdding = null;   // asked twice, both wait: the page moves on only once the last person has left their room
RRG.finishAdd = function(){
  const add = RRG.addSlot();
  if (add === null) return Promise.resolve(false);
  if (!rrgAdding) rrgAdding = rrgActiveLeaves("switched").then(function(){
    rrgAdding = null;
    lsSet(ADD_SLOT_KEY, "");
    rrgSetActiveSlot(add);
    return true;
  });
  return rrgAdding;
};
RRG.cancelAdd = function(){ lsSet(ADD_SLOT_KEY, ""); };
// Switch the active account. Nothing is signed out: the chosen
// slot's persisted session signs in on its own after the reload —
// no fresh link, no Google prompt. The old account's presence
// conn carries its own onDisconnect (rrgSetPresence), so its
// entry is removed as this page's connection closes.
RRG.switchAccount = async function(slot){
  slot = rrgNormalizeSlot(slot);
  const hadAdd = RRG.addSlot() !== null;
  lsSet(ADD_SLOT_KEY, ""); // switching abandons any in-flight add
  if (!hadAdd && slot === rrgActiveSlot()) return;
  if (slot !== rrgActiveSlot()) await rrgActiveLeaves("switched");
  rrgSetActiveSlot(slot);
  // v2.13.1: a genuine reload, on the spot — rrgGo(current URL) was a
  // same-document no-op whenever the URL carried a fragment.
  rrgReload();
};
// Remove an account from this device: sign that slot's Auth out
// and drop its registry entry. Slot 0 is never removed here — it
// leaves through the ordinary Sign out, exactly as before.
// v2.13.1 (the owner's live report: Remove "didn't work" — the account
// stayed listed and switchable): the sign-out is now VERIFIED. A
// freshly initialised named instance restores its persisted user
// asynchronously, so an immediate signOut() can resolve before the
// session has even loaded — a no-op that leaves the account signed
// in. This waits for the slot Auth's first auth-state fire, signs
// out, then checks currentUser really is null; the registry entry
// is dropped only on that proof. Any failure keeps the entry and
// returns false, so the caller can say so instead of claiming a
// removal that never happened.
RRG.removeAccount = async function(slot){
  slot = rrgNormalizeSlot(slot);
  if (slot === 0) return false;
  // Wait for the slot's saved session, sign out, prove it (shared
  // with Add account and the uid dedupe since v2.71.1).
  if (!(await rrgSlotSignOutVerified(slot))) return false; // still signed in — not removed
  rrgAccountsDrop(slot);
  if (slot === rrgActiveSlot()){
    rrgSetActiveSlot(0);
    rrgReload(); // v2.13.1: same forced reload as switch (was a same-URL no-op)
  }
  return true;
};
// One switcher row, shared by the profile panel here and (mirrored)
// by Origin's panel, so the two can never drift in shape.
function rrgAccountRowHTML(entry){
  return '<button type="button" class="pp-action pp-acct" data-switch-slot="' + entry.slot + '">' +
    avatarHTML({ avatarId: entry.avatarId || "", look: entry.look }) +
    '<span class="pp-acct-name">' + escapeHTML(entry.username || entry.email || rrgT("shell.account")) + '</span></button>';
}
RRG.init = function(){
  if (RRG._started) return;
  // v2.5.4 (preloading): a page the browser is PRERENDERING in the
  // background must not boot Firebase yet. Everything the boot sets
  // in motion on sign-in is a side effect — the presence set + its
  // onDisconnect registration, the trackers backfill write, the
  // username-claim transaction, the user listeners — and a prerender
  // that is never activated is discarded, which fires its
  // onDisconnect: the player would be marked offline while they are
  // active on the page they are actually looking at, and the
  // backfill writes would land twice. The pages paint instantly
  // from the local cache either way (no-snapping rule), so deferring
  // the boot until activation costs nothing visible — on
  // prerenderingchange the real boot runs exactly as before.
  if (document.prerendering){
    if (!RRG._prerenderWait){
      RRG._prerenderWait = true;
      document.addEventListener("prerenderingchange", function(){ RRG.init(); }, { once: true });
    }
    return;
  }
  RRG._started = true;
  RRG._slot = rrgBootSlot();
  const cfg = window.FIREBASE_CONFIG;
  if (!isFirebaseConfigured(cfg) || typeof firebase === "undefined" || !firebase.auth || !firebase.database){
    RRG.available = false;
    RRG.ready = true;
    rrgEmit();
    return;
  }
  try {
    // v2.13.0: bind the BOOT slot's app instance. For slot 0 that is
    // the default app — the identical database/auth objects the
    // pre-slot init produced.
    RRG._app = rrgSlotApp(RRG._slot);
    RRG._db = firebase.database(RRG._app);
    RRG._auth = firebase.auth(RRG._app);
    // v2.52.0 (conn.js): this tab keeps a live connection only while
    // an account is signed in; a guest holds none unless a game page
    // says it needs one. v2.153.0: the sign-in page never holds one.
    if (window.TPConn) window.TPConn.attach(RRG._db, { wanted: function(){ return !!RRG.user; }, plain: rrgIsSigninPage, who: function(){ return RRG.user && RRG.user.uid; }, token: function(){ const u = RRG._auth && RRG._auth.currentUser; return u ? u.getIdToken() : ""; } });
    RRG.available = true;
    if (window.TPSeat) TPSeat.watch(RRG._auth, RRG._db, RRG._slot);   // v2.173.0
    // v2.22.2: keep the server-clock offset fresh (RRG.serverNow).
    try {
      RRG._db.ref(".info/serverTimeOffset").on("value", function(snap){
        const v = snap && typeof snap.val === "function" ? snap.val() : null;
        RRG._serverOffsetMs = (typeof v === "number" && isFinite(v)) ? v : null;
      });
    } catch(e){}
  } catch(e){
    RRG.available = false;
    RRG.ready = true;
    rrgEmit();
    return;
  }
  // v2.71.1: an Add account must never boot an account that is
  // already on this device in another slot. Known at boot, before
  // the sign-in page's Google-redirect check clears its flag: did a
  // sign-in start on THIS visit (a Google redirect coming back)?
  const addBoot = rrgIsSigninPage() && RRG.addSlot() === RRG._slot && RRG._slot !== rrgActiveSlot();
  let signInArriving = false;
  try { signInArriving = !!lsGet(GOOGLE_REDIRECT_KEY); } catch(e){}
  let firstAuthFire = true;
  RRG._auth.onAuthStateChanged(function(user){
    const wasFirst = firstAuthFire;
    firstAuthFire = false;
    // v2.108.0: a guest's game seat (RRG.seatId) is not an account. It
    // reads as "nobody signed in", and taking one changes nothing here.
    if (user && user.isAnonymous){
      if (RRG._authResolved && !RRG.user) return;
      user = null;
    }
    // The add slot already held a session when this page opened, and
    // that account is listed in ANOTHER slot: loading it would move
    // the account here and sign the other slot out (possibly the
    // account the player is using) and then route Home. It is a
    // leftover, not the new account: sign this slot out instead and
    // let the page show the add-account choices.
    if (user && wasFirst && addBoot && !signInArriving &&
        rrgAccountsRead().some(function(e){ return e.slot !== RRG._slot && e.uid === user.uid; })){
      RRG._auth.signOut().catch(function(){});
      return; // the next fire (signed out) renders the page
    }
    RRG._authResolved = true;   // v2.52.0 (conn.js)
    if (!RRG._hostedLooked && !window.TPLobbyRace){ RRG._hostedLooked = true; setTimeout(RRG.clearHostedRooms, 4000); }
    if (window.TPConn && window.TPConn._tick) setTimeout(window.TPConn._tick, 0);
    if (user){
      rrgLoadAccount(user).then(function(){
        // v2.13.0: reconcile the device registry with this slot's
        // live account (the mirror the switcher lists render from).
        RRG.refreshActiveAccountEntry();
        RRG.ready = true;
        rrgEmit();
      });
    } else {
      // v2.13.0: this slot's Auth says nobody is signed in, so any
      // registry entry for it is stale — drop it.
      rrgAccountsDrop(RRG._slot);
      rrgDetachUserListeners();
      RRG.user = null; RRG.profile = null; RRG.stats = null;
      RRG.friends = {}; RRG.friendInfo = {}; RRG.invites = {}; RRG._presenceRef = null;
      RRG._presenceConnRef = null;
      if (window.TPStatus) TPStatus.setChosen(null);
      RRG._gone = RRG._leaving = false;
      RRG.achievements = null; RRG._achPending = {}; RRG._achWait = [];   // v2.358.0: the next person here earns their own
      RRG.friendRequests = { in: {}, out: {} }; RRG.friendReqInfo = {}; RRG.blocked = {};
      RRG.ready = true;
      rrgEmit();
    }
  });
};
// ── Who sits in a game seat (v2.108.0) ──
// A seat in a room is named after the person in it, so the database can
// tell whose it is: an account's own id, or for a guest an id this browser
// gets from Firebase without signing anybody up (anonymous sign-in, kept on
// the device, one for all its tabs). Resolves to "" when that isn't
// available (offline, or guests' ids not switched on in Firebase); the game
// then makes up an id of its own, as it always did.
let rrgSeatAsk = null;
// v2.110.0: when the last people in a room simply close the page, it stays
// behind with their names and chat. So a device remembers the rooms it hosted,
// and a day later its next visit clears the ones nobody has been in since.
// Plain web requests, so it takes no place on the free plan; the time is the
// site's own server's, never the device's. Only a room this device's own seat
// still hosts is ever removed.
const RRG_HOSTED_KEY = "tp_rooms_hosted", RRG_ROOM_IDLE_MS = 24 * 3600 * 1000;
function rrgHostedRead(){ try { return JSON.parse(localStorage.getItem(RRG_HOSTED_KEY)) || {}; } catch(e){ return {}; } }
function rrgHostedWrite(m){ try { if (Object.keys(m).length) localStorage.setItem(RRG_HOSTED_KEY, JSON.stringify(m)); else localStorage.removeItem(RRG_HOSTED_KEY); } catch(e){} }
RRG.hostedRoom = function(code, seat){
  const m = rrgHostedRead(), old = m[code];
  if (!code || !seat || (old && old.id === seat && Date.now() - old.at < 3600000)) return;
  m[code] = { id: seat, at: Date.now() };
  rrgHostedWrite(m);
};
function rrgRoomLeftBehind(room, seat, now){
  if (!room || room.hostId !== seat) return false;
  if (room.closing) return true;   // closed for everybody by a co-host while this one was away (host-menu.js)
  const seats = Object.keys(room.players || {}).map(function(k){ return room.players[k]; }).filter(function(p){ return p && !p.isBot; });
  return seats.every(function(p){ return p.online === false && typeof p.offlineSince === "number" && now - p.offlineSince > RRG_ROOM_IDLE_MS; });
}
RRG.clearHostedRooms = async function(){
  const m = rrgHostedRead(), codes = Object.keys(m);
  if (!codes.length || !RRG._db) return;
  try {
    const now = Date.parse((await fetch("safe.js", { method: "HEAD", cache: "no-store" })).headers.get("date"));
    if (!now) return;
    const u = RRG._auth && RRG._auth.currentUser, tok = u ? await u.getIdToken() : "";
    for (const code of codes){
      if (now - m[code].at < RRG_ROOM_IDLE_MS) continue;
      const url = new URL(RRG._db.ref("rooms/" + code).toString());
      url.pathname += ".json"; if (tok) url.searchParams.set("auth", tok);
      const res = await fetch(url.href);
      if (!res.ok){ if (now - m[code].at > 30 * RRG_ROOM_IDLE_MS) delete m[code]; continue; }
      const room = await res.json();
      if (rrgRoomLeftBehind(room, m[code].id, now)){ if ((await fetch(url.href, { method: "DELETE" })).ok) delete m[code]; }
      else if (!room || room.hostId !== m[code].id) delete m[code];   // gone, or somebody else's now
    }
    // A room hosted while this ran is kept on the list.
    const latest = rrgHostedRead();
    codes.forEach(function(c){ if (!m[c] && latest[c] && Date.now() - latest[c].at > 60000) delete latest[c]; });
    rrgHostedWrite(latest);
  } catch(e){}
};
// Back online in your own seat, only if it is still there. The page itself marks
// the seat offline as the line drops, so this is asked for while still cut off;
// writing blind (before v2.111.0) then put back half a seat, with no name, in a
// lobby that had already cleared it.
RRG.healSeat = function(ref){
  try {
    // v2.138.0: only the mark itself. Asking for the whole seat was called off
    // by the next stamped word, and the player read as offline until the end.
    ref.child("online").transaction(function(cur){ return cur === false ? true : undefined; }).then(function(res){
      if (res && res.committed) return ref.child("offlineSince").remove();
    }).catch(function(){});
  } catch(e){}
};
RRG.seatId = function(){
  if (RRG.user) return Promise.resolve(RRG.user.uid);
  if (!RRG._auth) return Promise.resolve("");
  if (rrgSeatAsk) return rrgSeatAsk;
  const timed = function(p, ms){ return Promise.race([p, new Promise(function(r){ setTimeout(function(){ r(null); }, ms); })]); };
  rrgSeatAsk = (async function(){
    try {
      if (!RRG._authResolved) await timed(rrgSlotAuthSettled(RRG._auth), 6000);
      const cur = RRG._auth.currentUser;
      if (cur) return cur.uid;
      RRG.guestLimit = false;
      const res = await timed(RRG._auth.signInAnonymously(), 8000);
      return res && res.user ? res.user.uid : "";
    } catch(e){
      // Firebase gives one network 100 new ids an hour (v2.115.0).
      RRG.guestLimit = /too-many|quota/.test(String(e && e.code));
      return "";
    }
  })();
  const done = function(){ rrgSeatAsk = null; };
  rrgSeatAsk.then(done, done);
  return rrgSeatAsk;
};
// v2.126.0: ✕ sits beside the sound button, and in a round alone one slip threw
// everything typed away. It asks once when there is something to lose; the same
// in every game. In a room nothing is lost: Back to the round is there.
RRG.askLeaveRound = function(onLeave){
  const bar = $("roundbar"), was = $("leaveRoundAsk");
  if (was){ if (window.TPSoft) TPSoft.gone(was); was.remove(); return; }
  const box = document.createElement("div");
  box.id = "leaveRoundAsk"; box.className = "leave-round-ask"; box.setAttribute("role", "alertdialog"); box.setAttribute("aria-labelledby", "leaveRoundQ");
  box.innerHTML = '<p id="leaveRoundQ" data-i18n="sd.leaveRoundAsk">' + escapeHTML(rrgT("sd.leaveRoundAsk")) + '</p><div class="btn-row"><button type="button" class="primary" data-lr="no" data-i18n="sd.leaveRoundNo">' +
    escapeHTML(rrgT("sd.leaveRoundNo")) + '</button><button type="button" class="danger" data-lr="yes" data-i18n="sd.leaveRoundYes">' + escapeHTML(rrgT("sd.leaveRoundYes")) + "</button></div>";
  if (window.TPBack) TPBack.ask(box);
  const back = document.activeElement;
  const close = function(){ if (window.TPSoft) TPSoft.gone(box); box.remove(); document.removeEventListener("keydown", onKey, true); };
  const onKey = function(e){ if (e.key === "Escape"){ e.stopPropagation(); close(); } };
  box.addEventListener("click", function(e){
    const b = e.target.closest && e.target.closest("[data-lr]"); if (!b) return;
    close();
    if (b.getAttribute("data-lr") === "yes") onLeave();
    else if (back && back.isConnected && back.id !== "roundExitBtn") try { back.focus({ preventScroll: true }); } catch(err){}
  });
  document.addEventListener("keydown", onKey, true);
  bar.parentNode.insertBefore(box, bar.nextSibling);
  box.querySelector("[data-lr]").focus({ preventScroll: true });
};
// Why a room could not be opened or joined: the page's own words, unless this
// guest got no id because the network has used up its new ones for the hour.
// v2.134.0: asked before a room is made or joined. No connection within 12
// seconds: the page says why beside the button (conn.js), and nothing is left
// waiting that would make the room minutes later.
// v2.383.0: and when a place opens after all, the press goes on by itself, as the
// note beside it promises ("We keep trying for you"). It used to end there: the
// note went, the line still said "Still connecting you…", and somebody who had
// come by a friend's link stood before it for good.
let rrgPress = null;
function rrgPressAgain(say, btn){
  if (rrgPress) rrgPress.end();
  if (!btn) return;
  const since = Date.now(), beat = function(){ if (window.TPConn) TPConn.need(60000); };
  let asked = since, moved = false;
  const other = function(e){ const b = e.target && e.target.closest && e.target.closest("button,a,input,select,textarea"); if (b && !b.closest(".tpc-note")) moved = true; };
  const me = rrgPress = { end: function(){ clearInterval(t); document.removeEventListener("click", other, true); if (rrgPress === me) rrgPress = null; } };
  document.addEventListener("click", other, true);
  const t = setInterval(function(){
    if (Date.now() - since > 15 * 60000){ me.end(); return; }
    if (document.hidden) return;   // nobody is looking: no room is made behind their back
    if (!TPConn.state().connected){ if (!moved && Date.now() - asked > 20000){ asked = Date.now(); beat(); } return; }
    me.end();
    if (moved) say(rrgT("sd.roomNow")); else { say(""); btn.click(); }
  }, 400);
}
RRG.pressOver = function(){ if (rrgPress) rrgPress.end(); };      // the press went on another way (impostor.html, a lobby of one's own)
RRG.roomsOpen = async function(say, btn){
  if (rrgPress) rrgPress.end();
  if (!window.TPConn || !TPConn.open || TPConn.state().connected){ if (window.TPConn) TPConn.need(60000); return true; }
  const slow = setTimeout(function(){ say(rrgT("sd.connecting")); }, 700);
  if (btn) btn.disabled = true;
  /* A guest needs an id for the room anyway, and only somebody with one may ask
     how many places are taken (v2.249.0): so a full site can say that it is full. */
  const early = setTimeout(function(){ if (!TPConn.state().connected) RRG.seatId(); }, 3000);
  const ok = await TPConn.open();
  clearTimeout(slow); clearTimeout(early);
  if (btn) btn.disabled = false;
  say(ok ? "" : TPConn.says());
  if (!ok) rrgPressAgain(say, btn);
  return ok;
};
RRG.seatFail = function(key){ return RRG.t(RRG.guestLimit && !RRG.user ? "sd.guestLimit" : key); };
// A seat named after an id can only be played by whoever holds that id: a
// guest who signed in since then has a new one. Seats with an id the game
// made up ("player_…", "p…") are left to the tab's own seat token.
RRG.seatStillMine = async function(playerId){
  if (!/^[A-Za-z0-9]{28}$/.test(playerId)) return true;
  const mine = await RRG.seatId();
  return !mine || mine === playerId;
};
// Eleven people can press Join in the same instant. The seats beyond the
// limit are the ones that came last, and every device works out the same ones.
RRG.seatOverLimit = function(players, id, max){
  const ids = Object.keys(players || {});
  if (ids.length <= max) return false;
  const at = function(k){ return Number((players[k] || {}).joinedAt) || 0; };
  ids.sort(function(a, b){ return at(a) - at(b) || (a < b ? -1 : 1); });
  return ids.indexOf(id) >= max;
};
RRG.username = function(){
  if (!RRG.profile) return "";
  return RRG.profile.username || RRG.profile.displayName || "";
};
RRG.profileComplete = function(){
  if (!RRG.user) return false;
  const name = RRG.username();
  return !!name && validateUsername(name).ok;
};
// v2.130.0 (the owner, 25 Dec 2026): someone who already has a name isn't
// asked for one again, in any of the three games. Their name goes into
// the box the game reads, and the box is put away. It comes back for a
// guest without a name, and when the name can't be used in a room.
RRG.nameField = function(input, row){
  if (!input || !row) return;
  const idn = RRG.identity() || rrgCachedIdentity(), name = (idn && idn.name) || "";
  const known = !!tidyUsername(name) && !containsProfanity(name);
  if (known){ input.value = name; input.dataset.autofilled = "1"; }
  else if (input.dataset.autofilled === "1" || (name && !input.value.trim())){ input.value = name; delete input.dataset.autofilled; }
  row.classList.toggle("hidden", known);
};
RRG.identity = function(){
  if (RRG.user && RRG.profile){
    return {
      name: RRG.username(), avatarId: RRG.profile.avatarId || "",
      description: RRG.profile.description || "", look: RRG.profile.look || null,
      showCounters: RRG.profile.showCounters,
      showVerses: RRG.profile.showVerses, showWords: RRG.profile.showWords,
      friendCode: RRG.profile.friendCode || "", guest: false
    };
  }
  const g = guestGet();
  if (g){
    return {
      name: g.name || "", avatarId: g.avatarId || "",
      description: g.description || "", look: g.look || null, showCounters: g.showCounters,
      showVerses: g.showVerses, showWords: g.showWords,
      friendCode: "", guest: true
    };
  }
  return null;
};
// ── Unique usernames (v2.0.4 — the owner: "it goes without saying") ──
// A signed-in player's username is claimed in a database index at
// usernames/<key> (key = the name trimmed, spaces collapsed, lowercased;
// value = the owner's uid), so no two accounts can hold the same name.
// The claim is a transaction: it lands only when the slot is empty or
// already mine. Guests never claim — but a guest name is still checked
// against the index, and an account-owned name is refused. The live
// "is it taken?" check is advisory only (it stays silent when offline);
// the save-time claim is what enforces the rule.
function usernameKey(name){
  return tidyUsername(name).toLowerCase();
}
// The pure claim decision, shared by the live transactions below (and the
// test harness): given the slot's current value and my uid, what should
// the slot become? Returns the uid to claim, or undefined to abort.
function usernameClaimDecision(current, uid){
  return (current === null || current === undefined || current === uid) ? uid : undefined;
}
function usernameReleaseDecision(current, uid){
  return current === uid ? null : undefined;
}
RRG.claimUsername = async function(name){
  if (!RRG.user || !RRG._db) return { ok: true, taken: false };
  const uid = RRG.user.uid;
  try {
    const result = await RRG._db.ref("usernames/" + usernameKey(name)).transaction(function(current){
      return usernameClaimDecision(current, uid);
    });
    const ok = !!(result && result.committed);
    return { ok: ok, taken: !ok };
  } catch(e){
    // A failed claim (e.g. offline) must not lock the player out of
    // saving; the rules still guard the index itself.
    return { ok: true, taken: false };
  }
};
// v2.358.0: names taken by this page that the account doesn't carry (two devices
// renamed at once, or the profile couldn't be saved) are given back, or nobody
// could ever use them.
const RRG_NAMES_TAKEN = {};
let rrgNaming = 0;
function rrgNamesTidy(current){
  if (rrgNaming || !current) return;
  Object.keys(RRG_NAMES_TAKEN).forEach(function(k){
    if (k === usernameKey(current)) return;
    delete RRG_NAMES_TAKEN[k];
    RRG.releaseUsername(k);
  });
}
RRG.releaseUsername = async function(name){
  if (!RRG.user || !RRG._db || !name) return;
  const uid = RRG.user.uid;
  try {
    // v2.97.0: read first, then remove. As a transaction this never freed
    // anything: its first pass sees no value yet, which reads as "not mine",
    // so it stopped there and every renamed player's old name stayed taken.
    const ref = RRG._db.ref("usernames/" + usernameKey(name));
    const snapshot = await ref.once("value");
    if (usernameReleaseDecision(snapshot.val(), uid) === null) await ref.remove();
  } catch(e){}
};
// Advisory live check: true = another account owns the name, false =
// free (or my own), null = couldn't check (offline / accounts off).
RRG.usernameTakenByOther = async function(name){
  if (!RRG._db || rrgOffline()) return null;
  try {
    const snapshot = await RRG._db.ref("usernames/" + usernameKey(name)).once("value");
    const value = snapshot.val();
    if (value === null || value === undefined) return false;
    if (RRG.user && value === RRG.user.uid) return false;
    return true;
  } catch(e){ return null; }
};
// Debounced availability checker for the name fields (onboarding +
// Edit profile). onResult receives { state: "invalid" | "own" |
// "available" | "taken" | "unknown", name }. currentName is the name the
// player already owns ("" for a brand-new or guest name) — their own
// name always reads as fine.
function createUsernameAvailabilityChecker(onResult){
  let timer = null, seq = 0;
  return {
    check: function(rawName, currentName){
      if (timer) clearTimeout(timer);
      const mySeq = ++seq;
      timer = setTimeout(async function(){
        const check = validateUsername(rawName);
        if (!check.ok){ onResult({ state: "invalid" }); return; }
        if (currentName && usernameKey(check.name) === usernameKey(currentName)){
          onResult({ state: "own", name: check.name });
          return;
        }
        const taken = await RRG.usernameTakenByOther(check.name);
        if (mySeq !== seq) return;
        if (taken === null) onResult({ state: "unknown", name: check.name });
        else onResult({ state: taken ? "taken" : "available", name: check.name });
      }, 400);
    },
    cancel: function(){ if (timer) clearTimeout(timer); seq++; }
  };
}
// v2.358.0: a new account begins with how this device is set (theme, language,
// sound), so the next device it opens on looks the same.
function rrgFirstPrefs(uid){
  RRG._db.ref("users/" + uid + "/prefs").once("value").then(function(s){
    const has = s.val() || {};
    if (!RRG.user || RRG.user.uid !== uid) return;
    if (!has.theme && THEME_VALUES.indexOf(lsGet(THEME_KEY)) >= 0) rrgSavePref("theme", lsGet(THEME_KEY));
    if (!has.lang && LANG_VALUES.indexOf(lsGet(LANG_KEY)) >= 0) rrgSavePref("lang", lsGet(LANG_KEY));
    if (!has.sfx && (lsGet("tpSfxEnabled") !== null || lsGet("tpSfxVol") !== null || lsGet("tpVoiceOn") !== null) && window.TPSfx) rrgSavePref("sfx", Object.assign({ enabled: TPSfx.enabled(), volume: TPSfx.volume() }, lsGet("tpVoiceOn") !== null ? { voice: TPSfx.voices() } : {}));
    if (!has.music && (lsGet("rrgMusicEnabled") !== null || lsGet("rrgMusicVol") !== null)) rrgSavePref("music", { enabled: musicPrefEnabled(), track: musicPrefTrack(), volume: musicPrefVolume() });
  }).catch(function(){});
}
// v2.358.0: without a line Firebase keeps a change and gives no answer, so the
// button that asked for it stood still for ever. Say it instead, change nothing.
function rrgOffline(){ return typeof navigator !== "undefined" && navigator.onLine === false; }
RRG.saveProfile = async function(data){
  RRG.saveError = "";
  if (rrgOffline()){ RRG.saveError = rrgT("common.offlineNow"); return false; }
  const updates = {};
  if (data.username !== undefined){
    const check = validateUsername(data.username);
    if (!check.ok) return false;
    updates.username = check.name;
    updates.displayName = check.name;
  }
  if (data.avatarId !== undefined && data.avatarId) updates.avatarId = data.avatarId;
  if (data.eye !== undefined || updates.avatarId) updates.look = TPLook.of(updates.avatarId || (RRG.identity() || {}).avatarId, data.eye !== undefined ? data.eye : TPLook.eye());   // each character keeps its own colours, the eyes go along
  if (data.description !== undefined){
    const d = validateDescription(data.description);
    if (!d.ok) return false;
    updates.description = d.description;
  }
  if (data.showCounters !== undefined) updates.showCounters = !!data.showCounters;
  if (data.showVerses !== undefined) updates.showVerses = !!data.showVerses;
  if (data.showWords !== undefined) updates.showWords = !!data.showWords;
  if (RRG.user){
    // Username uniqueness: claim the name BEFORE writing the profile.
    // Claiming my current name again is a no-op (and backfills the
    // index for profiles created before the index existed); claiming a
    // new name that another account holds blocks the whole save.
    const oldName = RRG.username();
    const uid = RRG.user.uid;
    rrgNaming++;
    try {
      if (updates.username){
        const claim = await RRG.claimUsername(updates.username);
        if (!claim.ok){
          RRG.saveError = rrgT("val.taken");
          return false;
        }
        RRG_NAMES_TAKEN[usernameKey(updates.username)] = true;
      }
      await RRG._db.ref("users/" + uid + "/profile").update(updates);
    } catch(e){ return false; }
    finally { rrgNaming--; }
    if (updates.username && !oldName) rrgFirstPrefs(uid);
    RRG.profile = Object.assign({}, RRG.profile || {}, updates);
    // A successful rename frees the old name for someone else.
    if (updates.username && oldName && usernameKey(oldName) !== usernameKey(updates.username)){
      RRG.releaseUsername(oldName);
    }
    // Another device may have renamed at the same moment: only the name that stands is kept.
    if (updates.username) RRG._db.ref("users/" + uid + "/profile/username").once("value").then(function(s){ rrgNamesTidy(s.val()); }).catch(function(){});
    rrgEmit();
    return true;
  }
  // Guests never claim a name, but an account-owned name is refused.
  if (updates.username){
    const taken = await RRG.usernameTakenByOther(updates.username);
    if (taken === true){
      RRG.saveError = rrgT("val.taken");
      return false;
    }
  }
  const g = guestGet() || {};
  if (updates.username) g.name = updates.username;
  if (updates.avatarId) g.avatarId = updates.avatarId;
  if (updates.look) g.look = updates.look;
  if (updates.description !== undefined) g.description = updates.description;
  if (updates.showCounters !== undefined) g.showCounters = updates.showCounters;
  if (updates.showVerses !== undefined) g.showVerses = updates.showVerses;
  if (updates.showWords !== undefined) g.showWords = updates.showWords;
  guestSet(g);
  rrgEmit();
  return true;
};
RRG.validEmail = function(email){ return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email); };
// v2.198.0: one slip away from a mail service many people use (gmial.com,
// naver.con)? Then the address it was probably meant to be, otherwise "".
const RRG_MAIL_HOSTS = "gmail.com naver.com hanmail.net daum.net kakao.com nate.com outlook.com hotmail.com icloud.com yahoo.com".split(" ");
const RRG_MAIL_REAL = "mail.com ymail.com email.com gmx.com live.com";
RRG.emailMeant = function(email){
  const at = String(email).lastIndexOf("@"), who = email.slice(0, at + 1), host = email.slice(at + 1).toLowerCase();
  if (at < 1 || RRG_MAIL_HOSTS.indexOf(host) !== -1 || RRG_MAIL_REAL.split(" ").indexOf(host) !== -1) return "";
  const known = { "hanmail.com": "hanmail.net", "daum.com": "daum.net", "naver.net": "naver.com" }[host];
  if (known) return who + known;
  // one letter missing, added, wrong, or two swapped
  const slip = function(a, b){
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) ||
      (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  };
  const hit = RRG_MAIL_HOSTS.filter(function(h){ return slip(host, h); })[0];
  return hit ? who + hit : "";
};
// ── Email and password (v2.119.0) ──
// The owner, 25 Dec 2026: "set up a password way to get in" without Google.
// Firebase's free plan sends five sign-in links a day for the whole site, so
// the sixth person waited for an email that never came. A password account
// needs no email. The forgotten-password link (150 a day) goes out when it is
// asked for, and so does the confirmation (1,000 a day), from Account. Signing
// up sends nothing since v2.198.0: the owner's landed in spam, and nobody needs
// it to play. The address is shown back before the account is made instead.
// One address is one account. Firebase itself refuses a second one, and the
// site then offers the ways into the first. What the page says never tells
// whether an address has an account, but for "already has an account" when
// creating one: Firebase answers that itself, to anybody who asks.
RRG.PW_MIN = 8;
const RRG_PW_COMMON = ("password passw0rd 12345678 123456789 1234567890 87654321 11223344 qwertyui qwerty123 qwertyuiop asdfghjk asdf1234 1q2w3e4r 1qaz2wsx abcd1234 abc12345 abcdefgh iloveyou iloveyou1 " +
  "sunshine football baseball princess superman trustno1 letmein1 welcome1 admin123 jesus123 jesuschrist revelation revelation1 13pages 13pagesproject qlalfqjsgh dkssudgktpdy tkfkdgody").split(" ");
// "" = fine, otherwise the string that says what is wrong.
RRG.passwordProblem = function(password, email){
  const p = String(password || ""), low = p.toLowerCase(), who = String(email || "").toLowerCase().split("@")[0];
  if (!p) return "pw.errEmpty";
  if (p.length < RRG.PW_MIN) return "pw.errShort";
  if (/^(.)\1*$/.test(p) || RRG_PW_COMMON.indexOf(low) !== -1 || /^(password|qwerty)\d*[!.]?$/.test(low)) return "pw.errCommon";
  if (who.length > 2 && (low === who || low === String(email).toLowerCase() || low.replace(/[\d!.]+$/, "") === who)) return "pw.errIsEmail";
  return "";
};
// What went wrong, in words that say what to do. doing: create, signin, reset, confirm, change.
RRG.passwordErrorKey = function(err, doing){
  const code = String((err && err.code) || ""), text = code + " " + String((err && err.message) || "");
  if (/network-request-failed/.test(code)) return "pw.errNetwork";
  if (/invalid-email|missing-email/.test(code)) return "signin.enterEmail";
  if (/weak-password|password-does-not-meet/.test(code)) return "pw.errShort";
  if (/user-disabled/.test(code)) return "pw.errDisabled";
  if (/too-many|quota|exceed/i.test(text)) return doing === "create" ? "pw.errManyNew" : doing === "reset" ? "pw.errManyMail" : doing === "confirm" ? "pw.errManyConfirm" : "pw.errManyTries";
  if (/invalid-credential|invalid-login|wrong-password|user-not-found|user-mismatch/i.test(text)) return doing === "change" ? "pw.errCurrent" : "pw.errMismatch";
  return "pw.errOther";
};
// Firebase writes its emails in the language the page is in.
// Continue, after the link, opens emailed.html: it says what happened and to go
// back, so nobody ends up with 13 Pages open twice (v2.177.0, the owner).
function rrgMailUrl(did){
  RRG._auth.languageCode = langPref();
  // a friend's invite that waits comes along: this email may be opened in another browser
  const f = did === "password" && window.TPFriendLink ? TPFriendLink.waiting() : "";
  return new URL("emailed.html?did=" + did + "&l=" + langPref() + (f ? "&f=" + f : ""), window.location.href).href;
}
// The page they left open notices the confirmation when they come back to it,
// or within a quarter of a minute if it was in view all along (confirmed on
// another device). Plain requests, so no place is taken; it stops after ten
// minutes, or once the address is confirmed.
RRG.watchConfirmed = function(waiting, done){
  let asked = 0, over = false;
  const until = Date.now() + 10 * 60000;
  const look = function(gap){
    const user = RRG._auth && RRG._auth.currentUser;
    if (over || document.visibilityState === "hidden" || !user || user.isAnonymous || !waiting() || Date.now() - asked < gap) return;
    asked = Date.now();
    if (user.emailVerified){ over = true; done(); return; }
    user.reload().then(function(){ if (!over && user.emailVerified){ over = true; done(); } }).catch(function(){});
  };
  const back = function(){ look(2000); };
  document.addEventListener("visibilitychange", back);
  window.addEventListener("focus", back);
  window.addEventListener("pageshow", back);
  const timer = setInterval(function(){ if (over || Date.now() > until) clearInterval(timer); else look(15000); }, 5000);
};
// Confirming is offered on Account, never asked for. What it is good for:
// Firebase drops the password of an address nobody confirmed when Google signs
// in with that address (it can't tell the owner from somebody who typed it).
RRG.sendConfirmEmail = async function(){
  const user = RRG._auth && RRG._auth.currentUser;
  if (!user || user.isAnonymous || !user.email) return false;
  await user.sendEmailVerification({ url: rrgMailUrl("confirmed") });
  return true;
};
// { status: "created" | "signed-in" | "exists" | "error", key }
RRG.signUpWithPassword = async function(email, password){
  if (!RRG._auth) return { status: "error", key: "common.accountsUnavailable" };
  try {
    await RRG._auth.createUserWithEmailAndPassword(email, password);
  } catch(e){
    if (!e || e.code !== "auth/email-already-in-use") return { status: "error", key: RRG.passwordErrorKey(e, "create") };
    // Somebody who forgot they had joined, with the right password: let them in.
    const again = await RRG.signInWithPassword(email, password);
    return again.status === "signed-in" ? again : { status: "exists", key: again.key === "pw.errMismatch" ? "pw.errExists" : again.key };
  }
  return { status: "created" };
};
RRG.signInWithPassword = async function(email, password){
  if (!RRG._auth) return { status: "error", key: "common.accountsUnavailable" };
  try {
    await RRG._auth.signInWithEmailAndPassword(email, password);
    return { status: "signed-in" };
  } catch(e){ return { status: "error", key: RRG.passwordErrorKey(e, "signin") }; }
};
// The same answer whether or not the address has an account. Choosing a
// password this way also proves whose address it is: Firebase then signs out
// everybody else and drops whatever sign-ins were on the account before.
RRG.sendPasswordReset = async function(email){
  if (!RRG._auth) return { status: "error", key: "common.accountsUnavailable" };
  try {
    await RRG._auth.sendPasswordResetEmail(email, { url: rrgMailUrl("password") });
  } catch(e){
    if (!e || e.code !== "auth/user-not-found") return { status: "error", key: RRG.passwordErrorKey(e, "reset") };
  }
  return { status: "sent" };
};
RRG.hasPassword = function(){
  const user = RRG._auth && RRG._auth.currentUser;
  return !!user && (user.providerData || []).some(function(p){ return p && p.providerId === "password"; });
};
// Set a first password (a Google account) or change one. Whoever holds an
// unlocked phone can't do either: Google, or the present password, is asked first.
RRG.setPassword = async function(current, next){
  const user = RRG._auth && RRG._auth.currentUser;
  if (!user || user.isAnonymous || !user.email) return { status: "error", key: "common.accountsUnavailable" };
  const make = firebase.auth.EmailAuthProvider.credential;
  try {
    if (RRG.hasPassword()){
      await user.reauthenticateWithCredential(make(user.email, current));
      await user.updatePassword(next);
    } else {
      const provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ login_hint: user.email });
      await user.reauthenticateWithPopup(provider);
      try { await user.linkWithCredential(make(user.email, next)); }
      catch(e){ if (!e || e.code !== "auth/email-already-in-use") throw e; await user.updatePassword(next); await user.reload(); }
    }
    return { status: "saved" };
  } catch(e){
    const code = (e && e.code) || "";
    if (/popup-closed|cancelled-popup/.test(code)) return { status: "cancelled" };
    if (/popup-blocked/.test(code)) return { status: "error", key: "pw.errPopup" };
    if (!RRG.hasPassword() && /user-mismatch/.test(code)) return { status: "error", key: "pw.errOtherGoogle" };
    return { status: "error", key: RRG.passwordErrorKey(e, "change") };
  }
};
// A password field's Show button, the same on every page.
RRG.wirePasswordShow = function(btn, input){
  const paint = function(){ const on = input.type === "text"; const key = on ? "pw.hide" : "pw.show"; btn.setAttribute("data-i18n", key); btn.textContent = rrgT(key); btn.setAttribute("aria-pressed", on ? "true" : "false"); };
  btn.addEventListener("click", function(){ input.type = input.type === "text" ? "password" : "text"; paint(); input.focus(); });
  document.addEventListener("tp-lang-change", paint);
  paint();
  return { hide: function(){ input.type = "password"; paint(); } };
};
// ── Google sign-in (v2.5.16 — the owner, 17 Dec 2026) ──
// It hands off to the same post-sign-in path as a password:
// onAuthStateChanged → rrgLoadAccount → the page's route(). A Google
// user without a profile gets the same name + character flow.
//
// "One account per email" is on in Firebase. When an address already has an
// account that Google can't be added to by itself, the attempt answers
// auth/account-exists-with-different-credential. The Google credential from
// that error is put aside (below), the sign-in page asks for the account's
// password once, and then links it onto the SAME account: same uid, so the
// same profile, stats, friends and name. Linking is a courtesy, never a gate.
const GOOGLE_LINK_KEY = "rrgPendingGoogleLink";
const GOOGLE_REDIRECT_KEY = "rrgGoogleRedirect";
// Set by RRG.consumePendingGoogleLink: "" | "linked" | "failed".
RRG.googleLinkNote = "";
RRG.stashPendingGoogleLink = function(error){
  // The pending credential rides on the error: credentialFromError
  // is the canonical extraction, error.credential the legacy shape.
  // Only the rebuildable parts are stashed (the two OAuth tokens);
  // the credential itself is rebuilt at link time.
  let credential = null;
  try {
    if (firebase.auth && firebase.auth.GoogleAuthProvider && firebase.auth.GoogleAuthProvider.credentialFromError){
      credential = firebase.auth.GoogleAuthProvider.credentialFromError(error);
    }
  } catch(e){}
  if (!credential && error && error.credential) credential = error.credential;
  const email = (error && error.email) ||
    (error && error.customData && error.customData.email) || "";
  const data = {
    email: email,
    idToken: credential && credential.idToken ? String(credential.idToken) : "",
    accessToken: credential && credential.accessToken ? String(credential.accessToken) : ""
  };
  try { lsSet(GOOGLE_LINK_KEY, JSON.stringify(data)); } catch(e){}
  return email;
};
RRG.pendingGoogleLink = function(){
  try {
    const raw = lsGet(GOOGLE_LINK_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data && (data.idToken || data.accessToken) ? data : null;
  } catch(e){ return null; }
};
RRG.clearPendingGoogleLink = function(){
  try { lsSet(GOOGLE_LINK_KEY, ""); } catch(e){}
};
RRG.pendingGoogleCredential = function(stash){
  if (!stash || (!stash.idToken && !stash.accessToken)) return null;
  try {
    return firebase.auth.GoogleAuthProvider.credential(
      stash.idToken || null, stash.accessToken || null);
  } catch(e){ return null; }
};
// A service has a limit and it is used up: say that, never just "try again"
// (every limit is listed in tests/limits.js).
RRG.overLimit = function(err){ return /too-many|quota|exceed/i.test(String((err && err.code) || "") + " " + String((err && err.message) || "")); };
// v2.153.0: a link opened inside a chat app shows in that app's own browser,
// where Google answers "403: disallowed_useragent" on a page with no way back.
// A church's announcement travels by KakaoTalk, so say it here instead.
RRG.inAppBrowser = function(ua){
  return /KAKAOTALK|FBAN|FBAV|FB_IAB|Instagram|\bLine\/|NAVER\(inapp|MicroMessenger|DaumApps|; wv\)/i.test(ua === undefined ? navigator.userAgent : ua);
};
RRG.signInWithGoogle = async function(){
  if (!RRG._auth) return { status: "error", message: rrgT("common.accountsUnavailable") };
  if (RRG.inAppBrowser()) return { status: "error", message: rrgT("google.inApp") };
  const provider = new firebase.auth.GoogleAuthProvider();
  // The owner has more than one Google account; always offer the chooser.
  provider.setCustomParameters({ prompt: "select_account" });
  try {
    const popup = RRG._auth.signInWithPopup(provider);
    // v2.205.0: opened from an iPhone's home screen, Google shows in a window
    // of its own that may never send word back, not even that it was closed.
    // So don't wait for it: say the other way in. If word does come, the page
    // goes on by itself.
    if (window.TPHomeScreen && TPHomeScreen.inside && TPHomeScreen.ios){
      const first = await Promise.race([popup, new Promise(function(r){ setTimeout(r, 1500, "waiting"); })]);
      if (first === "waiting"){
        popup.catch(function(e){ if (e && e.code === "auth/account-exists-with-different-credential") RRG.stashPendingGoogleLink(e); });
        return { status: "waiting", message: rrgT("google.homeApp") };
      }
    }
    await popup;
    // Success needs nothing here: onAuthStateChanged loads the
    // account and the page routes — the same path as a password.
    return { status: "signed-in" };
  } catch(e){
    const code = e && e.code ? e.code : "";
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request"){
      // The player changed their mind — stay quiet, no error banner.
      return { status: "cancelled" };
    }
    if (code === "auth/account-exists-with-different-credential"){
      const email = RRG.stashPendingGoogleLink(e);
      return { status: "account-exists", email: email };
    }
    if (code === "auth/popup-blocked"){
      // Fall back to the full-page redirect; the result (or the
      // account-exists error) is picked up by resolveGoogleRedirect
      // when the browser comes back to the sign-in page.
      try { lsSet(GOOGLE_REDIRECT_KEY, "1"); } catch(e2){}
      try {
        // v2.173.0: a guest's seat can't be given up from the page they come back on
        if (window.TPSeat && RRG._auth.currentUser && RRG._auth.currentUser.isAnonymous) await TPSeat.leave(RRG._auth.currentUser, "signedIn");
        await RRG._auth.signInWithRedirect(provider);
        return { status: "redirect" };
      } catch(e3){
        try { lsSet(GOOGLE_REDIRECT_KEY, ""); } catch(e4){}
        return { status: "error", message: rrgT("google.failed") };
      }
    }
    return { status: "error", message: rrgT(RRG.overLimit(e) ? "google.limit" : "google.failed") };
  }
};
RRG.resolveGoogleRedirect = async function(){
  // Called by the sign-in page on load. Only runs when a redirect
  // fallback is actually outstanding (the flag set in
  // signInWithGoogle), so ordinary loads pay nothing. A successful
  // redirect sign-in needs no handling — onAuthStateChanged routes
  // it — but an account-exists refusal ONLY surfaces here.
  if (!RRG._auth || !RRG._auth.getRedirectResult) return null;
  let flagged = "";
  try { flagged = lsGet(GOOGLE_REDIRECT_KEY) || ""; } catch(e){}
  if (!flagged) return null;
  try { lsSet(GOOGLE_REDIRECT_KEY, ""); } catch(e){}
  try {
    const result = await RRG._auth.getRedirectResult();
    return result && result.user ? "signed-in" : null;
  } catch(e){
    if (e && e.code === "auth/account-exists-with-different-credential"){
      RRG.stashPendingGoogleLink(e);
      return "account-exists";
    }
    return "error";
  }
};
RRG.consumePendingGoogleLink = async function(){
  // After a password sign-in completes: if a Google credential is
  // stashed, link it onto this (same) account. The stash is cleared
  // in every terminal case — linked, failed, or unusable — so a
  // stale stash can never retry-loop; it is KEPT only when nobody is
  // signed in yet, for the sign-in that is still to come.
  const stash = RRG.pendingGoogleLink();
  if (!stash) return "none";
  const user = RRG._auth && RRG._auth.currentUser;
  if (!user || user.isAnonymous) return "none";
  // v2.119.0: only onto the account that address belongs to.
  if (stash.email && String(user.email || "").toLowerCase() !== stash.email.toLowerCase()){ RRG.clearPendingGoogleLink(); return "none"; }
  RRG.clearPendingGoogleLink();
  const credential = RRG.pendingGoogleCredential(stash);
  if (!credential){
    RRG.googleLinkNote = "failed";
    return "failed";
  }
  try {
    await user.linkWithCredential(credential);
    RRG.googleLinkNote = "linked";
    return "linked";
  } catch(e){
    // credential-already-in-use, provider-already-linked,
    // requires-recent-login… all land here: the player is signed in
    // regardless, and the page tells them Google wasn't connected.
    RRG.googleLinkNote = "failed";
    return "failed";
  }
};
RRG.signOut = async function(){
  RRG.clearPendingGoogleLink();
  if (!RRG._auth) return;
  // v2.173.0: out of the room they are in, and what is theirs off this device.
  if (window.TPSeat) await TPSeat.leave(RRG._auth.currentUser, "signedOut");
  // v2.24.1: presence leaves properly first (per-connection —
  // rrgPresenceLeave removes this browser's conns and flips
  // the legacy mirror only if none remain), while this client
  // is still authed and allowed to write its own node. The
  // old line wrote { online: false } from whichever tab
  // signed out — F7's bug in its purest form.
  // v2.358.0: 3 seconds at most: without a line these writes never answer, and
  // nobody could sign out while offline.
  try { await Promise.race([rrgPresenceLeave(), new Promise(function(r){ setTimeout(r, rrgOffline() ? 300 : 3000); })]); } catch(e){}
  try { await RRG._auth.signOut(); } catch(e){}
};
// v2.173.0: the one way out of guest mode, for every page. A guest in a room
// leaves it; the next person here starts with a clean page.
RRG.leaveGuest = async function(){
  if (window.TPSeat){ await TPSeat.settled(); await TPSeat.leave(RRG._auth && RRG._auth.currentUser, "signedOut"); }
  guestClear();
};
// ── Friend requests (v2.14.0 — the owner, 19 Dec 2026) ──────────────
// Adding a friend is a REQUEST now, not an instant mutual add
// (design: ~/workspace/friend-requests/DESIGN.md — Discord's one
// Pending home, Facebook's silent decline, Steam's checkable
// pending state). Requests live under each user, mirroring the
// friends/invites shapes:
//   users/<me>/friendRequests/out/<them> = { name, code, ts }
//   users/<them>/friendRequests/in/<me>  = { name, code, ts }
// A request exists = pending — there is no status field and no
// terminal state; accept, decline and cancel are deletions (plus,
// for accept, the old mutual friends write, verbatim). Decline is
// SILENT: the sender is never told; their Sent row simply
// disappears, indistinguishable from never-seen. Re-requesting
// after a decline or cancel is allowed immediately. Sending to
// someone who already asked YOU completes the friendship (the
// cross-request rule), and the listener self-heals the
// simultaneous-send race the same way. A pending request unlocks
// nothing.
function rrgTimeAgo(ts){
  const s = Math.max(0, Math.floor((Date.now() - (ts || 0)) / 1000));
  if (s < 60) return rrgT("time.justNow");
  const m = Math.floor(s / 60); if (m < 60) return rrgT("time.minutes", { n: m });
  const h = Math.floor(m / 60); if (h < 24) return rrgT("time.hours", { n: h });
  const d = Math.floor(h / 24); if (d < 7) return rrgT("time.days", { n: d });
  const w = Math.floor(d / 7); if (w < 5) return rrgT("time.weeks", { n: w });
  return rrgT("time.months", { n: Math.floor(d / 30) });
}
RRG.timeAgo = rrgTimeAgo;
// The one source of truth for "where do I stand with this player" —
// every surface (lobby button, code form, Friends panel) renders
// from it, so they can never disagree.
RRG.friendState = function(uid){
  if (!uid) return "stranger";
  if (RRG.user && uid === RRG.user.uid) return "self";
  if (RRG.blocked[uid]) return "blocked";
  if (RRG.friends && RRG.friends[uid]) return "friends";
  const req = RRG.friendRequests || { in: {}, out: {} };
  if (req.in && req.in[uid]) return "in";
  if (req.out && req.out[uid]) return "out";
  return "stranger";
};
RRG.friendStateForCode = function(code){
  // Room records always carry a uid; this is the fallback for any
  // surface that only has a friend code (the pre-v2.14.0 lobby
  // button checked friendship by code the same way).
  if (!code) return "stranger";
  if (RRG.profile && code === RRG.profile.friendCode) return "self";
  const lists = [RRG.blocked, RRG.friends || {}, (RRG.friendRequests || {}).in || {}, (RRG.friendRequests || {}).out || {}];
  const states = ["blocked", "friends", "in", "out"];
  for (let i = 0; i < lists.length; i++){
    const hit = Object.keys(lists[i]).some(function(uid){ return lists[i][uid] && lists[i][uid].code === code; });
    if (hit) return states[i];
  }
  return "stranger";
};
// The accept transition as one multi-path update: the old mutual
// add, verbatim, plus every request entry between the pair deleted
// (all four keys, so no race leaves a dangling half). theirEntry
// is the snapshot from my in/out list — it carries THEIR name and
// code; my side of their friends list carries my live profile.
function rrgFriendshipUpdates(theirUid, theirEntry){
  const me = RRG.user.uid;
  const now = Date.now();
  const entry = theirEntry || {};
  const updates = {};
  updates["users/" + me + "/friends/" + theirUid] = { name: entry.name || "Player", code: entry.code || "", addedAt: now };
  updates["users/" + theirUid + "/friends/" + me] = { name: RRG.username() || "Player", code: (RRG.profile && RRG.profile.friendCode) || "", addedAt: now };
  updates["users/" + me + "/friendRequests/in/" + theirUid] = null;
  updates["users/" + me + "/friendRequests/out/" + theirUid] = null;
  updates["users/" + theirUid + "/friendRequests/in/" + me] = null;
  updates["users/" + theirUid + "/friendRequests/out/" + me] = null;
  return updates;
}
function rrgRequestCleanupUpdates(theirUid){
  // Deletions only — used when the friendship already exists and a
  // request pair is somehow still lying around (self-heal).
  const me = RRG.user.uid;
  const updates = {};
  updates["users/" + me + "/friendRequests/in/" + theirUid] = null;
  updates["users/" + me + "/friendRequests/out/" + theirUid] = null;
  updates["users/" + theirUid + "/friendRequests/in/" + me] = null;
  updates["users/" + theirUid + "/friendRequests/out/" + me] = null;
  return updates;
}
RRG.acceptFriendRequest = async function(theirUid){
  if (!RRG.user || !theirUid) return { ok: false, msg: rrgT("fr.requestGone") };
  const req = RRG.friendRequests || { in: {}, out: {} };
  const entry = (req.in || {})[theirUid] || (req.out || {})[theirUid];
  if (!entry) return { ok: false, msg: rrgT("fr.requestGone") };
  if (rrgOffline()) return { ok: false, msg: rrgT("common.offlineNow") };
  const info = RRG.friendReqInfo[theirUid] || {};
  const name = info.name || entry.name || "Player";
  try {
    const updates = (RRG.friends && RRG.friends[theirUid])
      ? rrgRequestCleanupUpdates(theirUid)
      : rrgFriendshipUpdates(theirUid, entry);
    await RRG._db.ref().update(updates);
    return { ok: true, msg: rrgT("fr.nowFriends", { name: name }), name: name };
  } catch(e){
    // They took it back in the same moment, or it was accepted in another tab.
    try {
      if ((await RRG._db.ref("users/" + RRG.user.uid + "/friends/" + theirUid).once("value")).exists()) return { ok: true, msg: rrgT("fr.nowFriends", { name: name }), name: name };
      if (!(await RRG._db.ref("users/" + RRG.user.uid + "/friendRequests/in/" + theirUid).once("value")).exists()) return { ok: false, msg: rrgT("fr.requestGone"), name: name };
    } catch(e2){}
    return { ok: false, msg: rrgT("fr.acceptFailed"), name: name };
  }
};
RRG.declineFriendRequest = async function(theirUid){
  // Silent by design (Facebook/Discord semantics): deletions only,
  // no message to the sender — their Sent row simply disappears.
  if (!RRG.user || !theirUid) return { ok: false };
  if (rrgOffline()) return { ok: false, msg: rrgT("common.offlineNow") };
  try {
    const updates = {};
    updates["users/" + RRG.user.uid + "/friendRequests/in/" + theirUid] = null;
    updates["users/" + theirUid + "/friendRequests/out/" + RRG.user.uid] = null;
    await RRG._db.ref().update(updates);
    return { ok: true };
  } catch(e){
    return { ok: false };
  }
};
// For somebody whose link went round a big group: all that wait, in one go, as silently as one.
RRG.declineAllFriendRequests = async function(){
  const ids = Object.keys((RRG.friendRequests && RRG.friendRequests.in) || {});
  if (!RRG.user) return { ok: false };
  try {
    for (let i = 0; i < ids.length; i += 50){
      const updates = {};
      ids.slice(i, i + 50).forEach(function(id){
        updates["users/" + RRG.user.uid + "/friendRequests/in/" + id] = null;
        updates["users/" + id + "/friendRequests/out/" + RRG.user.uid] = null;
      });
      await RRG._db.ref().update(updates);
    }
    return { ok: true };
  } catch(e){ return { ok: false }; }
};
RRG.cancelFriendRequest = async function(theirUid){
  // The sender's mirror-image cleanup — also silent on the other
  // side: their Incoming row simply isn't there next time.
  if (!RRG.user || !theirUid) return { ok: false };
  const entry = ((RRG.friendRequests || {}).out || {})[theirUid] || {};
  const info = RRG.friendReqInfo[theirUid] || {};
  const name = info.name || entry.name || "Player";
  if (rrgOffline()) return { ok: false, msg: rrgT("common.offlineNow"), name: name };
  try {
    const updates = {};
    updates["users/" + RRG.user.uid + "/friendRequests/out/" + theirUid] = null;
    updates["users/" + theirUid + "/friendRequests/in/" + RRG.user.uid] = null;
    await RRG._db.ref().update(updates);
    // They had said yes a moment before: then it isn't cancelled, you are friends.
    if ((await RRG._db.ref("users/" + RRG.user.uid + "/friends/" + theirUid).once("value")).exists()) return { ok: true, msg: rrgT("fr.nowFriends", { name: name }), name: name };
    return { ok: true, msg: rrgT("fr.cancelled", { name: name }), name: name };
  } catch(e){
    return { ok: false, msg: rrgT("fr.cancelFailed"), name: name };
  }
};
// Self-heal (design §2.6): whenever the same uid sits in BOTH my
// in and out lists — we asked each other, possibly in the same
// instant — the pair completes into a friendship; and any request
// pair left dangling next to an existing friendship is cleaned.
// Runs from the friendRequests listener; idempotent, and the
// re-entry guard keeps a slow write from stacking a second pass.
function rrgHealFriendRequests(){
  if (!RRG.user || !RRG._db || RRG._healingRequests) return;
  const req = RRG.friendRequests || { in: {}, out: {} };
  const inR = req.in || {}, outR = req.out || {};
  const targets = [];
  Object.keys(inR).forEach(function(uid){
    if (outR[uid] || (RRG.friends && RRG.friends[uid])) targets.push(uid);
  });
  Object.keys(outR).forEach(function(uid){
    if (!inR[uid] && RRG.friends && RRG.friends[uid]) targets.push(uid);
  });
  if (!targets.length) return;
  RRG._healingRequests = true;
  (async function(){
    try {
      for (let i = 0; i < targets.length; i++){
        const uid = targets[i];
        const updates = (RRG.friends && RRG.friends[uid])
          ? rrgRequestCleanupUpdates(uid)
          : rrgFriendshipUpdates(uid, inR[uid] || outR[uid]);
        await RRG._db.ref().update(updates);
      }
    } catch(e){}
    RRG._healingRequests = false;
  })();
}
RRG.sendFriendRequest = async function(codeRaw){
  if (!RRG.user) return { ok: false, msg: rrgT("fr.signInFirst") };
  const code = String(codeRaw || "").trim().toUpperCase();
  if (!validCodeFormat(code)) return { ok: false, msg: rrgT("fr.enterCode") };
  if (RRG.profile && code === RRG.profile.friendCode){
    return { ok: false, msg: rrgT("fr.ownCode") };
  }
  if (rrgOffline()) return { ok: false, msg: rrgT("common.offlineNow") };
  try {
    const db = RRG._db;
    const snapshot = await db.ref("friendCodes/" + code).once("value");
    const friendUid = snapshot.val();
    if (!friendUid || typeof friendUid !== "string"){
      return { ok: false, msg: rrgT("fr.codeNotFound") };
    }
    return await rrgAskFriend(friendUid, code);
  } catch(e){
    return { ok: false, msg: rrgT("fr.sendFailed") };
  }
};
// Somebody met in the village (square.js), where names are all there is: whose name it is stands in usernames, as at sign-up
RRG.sendFriendRequestByName = async function(name){
  if (!RRG.user) return { ok: false, msg: rrgT("fr.signInFirst") };
  if (rrgOffline()) return { ok: false, msg: rrgT("common.offlineNow") };
  try { const uid = (await RRG._db.ref("usernames/" + String(name).toLowerCase()).once("value")).val(); return uid && typeof uid === "string" ? await rrgAskFriend(uid, "") : { ok: false, msg: rrgT("fr.sendFailed") }; } catch(e){ return { ok: false, msg: rrgT("fr.sendFailed") }; }
};
async function rrgAskFriend(friendUid, code){
  const db = RRG._db;
  try {
    if (friendUid === RRG.user.uid){
      return { ok: false, msg: rrgT("fr.ownCode") };
    }
    if (RRG.friends && RRG.friends[friendUid]){
      return { ok: false, msg: rrgT("fr.alreadyFriends") };
    }
    // v2.108.0: the name alone; the rest of a profile is for friends.
    const theirName = (await db.ref("users/" + friendUid + "/profile/username").once("value")).val() || "Player";
    if (RRG.blocked[friendUid]) return { ok: false, msg: rrgT("block.first", { name: theirName }) };
    // Cross-request rule: they already asked me — sending back IS
    // accepting, and we land straight in the friendship.
    if (((RRG.friendRequests || {}).in || {})[friendUid]){
      const accepted = await RRG.acceptFriendRequest(friendUid);
      if (accepted.ok) return { ok: true, msg: rrgT("fr.nowFriends", { name: theirName }), name: theirName };
      return accepted;
    }
    // Duplicate send refused (Steam's pattern): the pending state
    // is a first-class, checkable thing, not a fire-and-forget.
    if (((RRG.friendRequests || {}).out || {})[friendUid]){
      return { ok: false, msg: rrgT("fr.stillWaiting", { name: theirName }) };
    }
    const myName = RRG.username() || "Player";
    const now = Date.now();
    const updates = {};
    // Mirrored entries, one multi-path update: mine says who I
    // asked, theirs says who asked them. The rules let each side
    // write the entry keyed by their own uid in the other's list.
    updates["users/" + RRG.user.uid + "/friendRequests/out/" + friendUid] = { name: theirName, code: code, ts: now };
    updates["users/" + friendUid + "/friendRequests/in/" + RRG.user.uid] = { name: myName, code: (RRG.profile && RRG.profile.friendCode) || "", ts: now };
    await db.ref().update(updates);
    return { ok: true, msg: rrgT("fr.sent", { name: theirName }), name: theirName };
  } catch(e){
    return { ok: false, msg: rrgT("fr.sendFailed") };
  }
}
RRG.removeFriend = async function(friendUid){
  if (!RRG.user || !friendUid) return { ok: false, msg: rrgT("fr.removeFailedShort") };
  const info = RRG.friendInfo[friendUid] || {};
  const entry = (RRG.friends || {})[friendUid] || {};
  const name = info.name || entry.name || "Player";
  if (rrgOffline()) return { ok: false, msg: rrgT("common.offlineNow"), name: name };
  try {
    const updates = {};
    // Mutual removal: clear my entry in their list and their entry in mine.
    updates["users/" + RRG.user.uid + "/friends/" + friendUid] = null;
    updates["users/" + friendUid + "/friends/" + RRG.user.uid] = null;
    // v2.14.0: no dangling request entries between the pair either
    // (there shouldn't be any — you can't request a friend — but a
    // race shouldn't get to leave one behind).
    updates["users/" + RRG.user.uid + "/friendRequests/in/" + friendUid] = null;
    updates["users/" + RRG.user.uid + "/friendRequests/out/" + friendUid] = null;
    updates["users/" + friendUid + "/friendRequests/in/" + RRG.user.uid] = null;
    updates["users/" + friendUid + "/friendRequests/out/" + RRG.user.uid] = null;
    // v2.358.0: and no invite from them stays standing here
    Object.keys(RRG.invites || {}).forEach(function(code){ if ((RRG.invites[code] || {}).fromUid === friendUid) updates["users/" + RRG.user.uid + "/invites/" + code] = null; });
    await RRG._db.ref().update(updates);
    return { ok: true, msg: rrgT("fr.removed", { name: name }), name: name };
  } catch(e){
    return { ok: false, msg: rrgT("fr.removeFailed"), name: name };
  }
};
// ── Blocking somebody (v2.400.0, for the owner's question of 26 Dec 2026) ──
// users/<me>/blocked/<them> = { name, code, at }: like the rest of an account only its
// owner can read or write it. The blocked person must never find out, so nothing
// they do is refused: an error would tell them. For them it is what removing a
// friend, or not answering a request, has always been. Their request stays where
// it is and only my own pages leave it out (rrgRequestsCame, rrgInvitesCame, and
// Origin's own two). Invites are for friends alone by the database's rules.
function rrgBlockUpdates(them){
  const me = RRG.user.uid, updates = {};
  updates["users/" + me + "/friends/" + them] = null;
  updates["users/" + them + "/friends/" + me] = null;
  updates["users/" + me + "/friendRequests/out/" + them] = null;
  updates["users/" + them + "/friendRequests/in/" + me] = null;
  return updates;
}
// Asked or accepted on another device in the same moment: the block holds.
let rrgBlockedTidying = false;
function rrgBlockedTidy(){
  const asked = (rrgCame.requests || {}).out || {};
  const them = Object.keys(RRG.blocked).filter(function(u){ return RRG.friends[u] || asked[u]; });
  if (!them.length || rrgBlockedTidying || !RRG.user) return;
  rrgBlockedTidying = true;
  RRG._db.ref().update(Object.assign.apply(null, them.map(rrgBlockUpdates))).catch(function(){}).then(function(){ rrgBlockedTidying = false; });
}
RRG.block = async function(them, who){
  if (!RRG.user || !them || them === RRG.user.uid) return { ok: false, msg: rrgT("block.failed") };
  const known = (RRG.friends || {})[them] || ((rrgCame.requests || {}).in || {})[them] || ((RRG.friendRequests || {}).out || {})[them] || {};
  const name = (RRG.friendInfo[them] || {}).name || (RRG.friendReqInfo[them] || {}).name || (who && who.name) || known.name || "Player";
  if (rrgOffline()) return { ok: false, msg: rrgT("common.offlineNow") };
  try {
    const updates = rrgBlockUpdates(them), mine = RRG.user.uid;
    updates["users/" + mine + "/blocked/" + them] = { name: name, code: (who && who.code) || known.code || "", at: Date.now() };
    Object.keys(rrgCame.invites || {}).forEach(function(code){ if ((rrgCame.invites[code] || {}).fromUid === them) updates["users/" + mine + "/invites/" + code] = null; });
    // an invite of mine that still stands there would let them in
    const ledger = rrgSentInvitesRead();
    Object.keys(ledger).forEach(function(key){ if (key.split("|")[0] === them){ updates["users/" + them + "/invites/" + ledger[key]] = null; delete ledger[key]; } });
    await RRG._db.ref().update(updates);
    rrgSentInvitesWrite(ledger);
    return { ok: true, msg: rrgT("block.done", { name: name }), name: name };
  } catch(e){ return { ok: false, msg: rrgT("block.failed") }; }
};
RRG.unblock = async function(them){
  if (!RRG.user || !them) return { ok: false, msg: rrgT("block.failed") };
  const name = (RRG.blocked[them] || {}).name || "Player";
  if (rrgOffline()) return { ok: false, msg: rrgT("common.offlineNow") };
  try {
    await RRG._db.ref("users/" + RRG.user.uid + "/blocked/" + them).remove();
    return { ok: true, msg: rrgT("block.undone", { name: name }), name: name };
  } catch(e){ return { ok: false, msg: rrgT("block.failed") }; }
};
// v2.190.0 (the owner, 25 Dec 2026): "Hidden in my heart!" asks for both
// halves, in either order: a chapter finished in Origin with every word hidden
// (chapters["full-" + translation] in users/<uid>/originProgress) and a verse of that chapter recited
// here with every word right (stats.versesMemorised). Origin judges the same
// two facts with its own copy (tests/check-v21180.js keeps the two alike).
function hiddenInHeart(chapters, verses){
  var chs = {};
  Object.keys(verses || {}).forEach(function(k){ if (verses[k]) chs[String(k).split(":")[0]] = true; });
  return ["niv2011", "niv1984", "korean"].some(function(tk){
    var done = (chapters || {})["full-" + tk] || {};
    return Object.keys(done).some(function(c){ return !!done[c] && !!chs[c]; });
  });
}
function heartAfterRecital(uid, verseKeys){
  if (!RRG.user || RRG.user.uid !== uid || (RRG.achievements || {}).origin_blackout) return;
  RRG._db.ref("users/" + uid + "/originProgress/chapters").once("value").then(function(snap){
    const said = {}; verseKeys.forEach(function(k){ said[k] = true; });
    if (RRG.user && RRG.user.uid === uid && hiddenInHeart(snap.val(), said)) RRG.unlockAchievement("origin_blackout");
  }).catch(function(){});
}
// ── What a round was worth waits on this device until the account has it (v2.407.0) ──
// Found by stress testing: a phone that woke with its line still down, or a tunnel, and then
// the page closed or refreshed, and the round was in nobody's record (its shells were,
// shells.js did this already). RRG.kept holds such things for a week; the next page that hears from
// the account sends them again, the oldest first. Each kind must know what it has
// already counted: sent twice is counted once.
RRG.kept = (function(){
  const DAYS = 7, send = {}, going = {};
  function read(uid){ try { const l = JSON.parse(localStorage.getItem("tp_kept|" + uid) || "[]"); return Array.isArray(l) ? l.filter(function(x){ return x && x.kind && Date.now() - x.at < DAYS * 86400000; }) : []; } catch(e){ return []; } }
  function write(uid, l){ try { if (l.length) localStorage.setItem("tp_kept|" + uid, JSON.stringify(l.slice(-30))); else localStorage.removeItem("tp_kept|" + uid); } catch(e){} }
  return {
    // kept before it is sent; done once the database has answered, yes or no
    keep: function(uid, kind, ref, data){ going[ref] = true; write(uid, read(uid).filter(function(x){ return x.ref !== ref; }).concat({ kind: kind, ref: ref, at: Date.now(), data: data })); },
    done: function(uid, ref){ delete going[ref]; write(uid, read(uid).filter(function(x){ return x.ref !== ref; })); },
    // no answer: the next word from the account sends it again
    later: function(ref){ delete going[ref]; },
    // what waits of one kind, for a page that sends it its own way (achievements)
    of: function(uid, kind){ return read(uid).filter(function(x){ return x.kind === kind; }); },
    // how a kind is sent: f(uid, data, ref) answers with a promise and calls done itself
    kind: function(kind, f){ send[kind] = f; },
    due: function(uid){
      return read(uid).reduce(function(p, x){
        return p.then(function(){ if (going[x.ref] || !send[x.kind] || !RRG.user || RRG.user.uid !== uid) return; going[x.ref] = true; return send[x.kind](uid, x.data, x.ref); }).catch(function(){});
      }, Promise.resolve());
    }
  };
})();
RRG.kept.kind("game", function(uid, d, ref){ return rrgSaveGame(uid, d.grade, d.mode, d.info, d.at, ref); });
// Verses typed from memory, every word, at a merchant of the world (world-verse.js): the same rule as a round (reviewJoins), but no game was
// played, so nothing goes into the record of games. Kept on the device until the account has them, like a round.
RRG.kept.kind("verses", function(uid, d, ref){ return rrgSaveVerses(uid, d.keys, d.tr, d.at, ref); });
RRG.versesLearned = function(verseKeys, translation){
  if (!verseKeys || !verseKeys.length) return Promise.resolve(false);
  if (!RRG.user){ guestVerseAdd(verseKeys, 100, { allHidden: true, translation: translation }); return Promise.resolve(true); }
  if (typeof TPBack !== "undefined") TPBack.did(verseKeys);
  const uid = RRG.user.uid, at = Date.now(), ref = "verses|" + at;
  RRG.kept.keep(uid, "verses", ref, { keys: verseKeys, tr: translation, at: at });
  return RRG.available ? rrgSaveVerses(uid, verseKeys, translation, at, ref) : Promise.resolve(false);
};
function rrgSaveVerses(uid, verseKeys, translation, at, keptAs){
  try {
    let added = 0;
    return RRG._db.ref("users/" + uid + "/stats").transaction(function(current){
      const stats = current || { gamesPlayed: 0, wins: 0, bestPct: 0, totalPctSum: 0, totalWordsCorrect: 0, totalWords: 0, lastPlayed: 0, history: [] };
      stats.versesMemorised = stats.versesMemorised || {}; verseKeys.forEach(function(k){ stats.versesMemorised[k] = true; });
      rrgGoalRelearn(stats.goals, verseKeys, translation); added = reviewJoin(stats.review = stats.review || {}, verseKeys, translation, at); return stats;
    }).then(function(result){
      RRG.kept.done(uid, keptAs); if (!result || !result.committed) return false; reviewTell(added, at);
      try { RRG._db.ref("users/" + uid + "/trackers").update(trackersFromStats(result.snapshot.val() || {})).catch(function(){}); } catch(e){}
      try { heartAfterRecital(uid, verseKeys); } catch(e){}
      try { if (window.TPShells) TPShells.verses(verseKeys); } catch(e){}
      return true;
    }).catch(function(e){ if (/permission/i.test((e && (e.code || e.message)) || "")) RRG.kept.done(uid, keptAs); else RRG.kept.later(keptAs); return false; });
  } catch(e){ return Promise.resolve(false); }
}
RRG.recordGame = function(grade, modePlayed, passageInfo){
  if (typeof TPBack !== "undefined") TPBack.did(passageInfo.verseKeys);
  // Never rejects: a failed stats write must not disturb results or the
  // leaderboard, so callers can simply fire and forget.
  if (!RRG.user || !RRG.available) return Promise.resolve(false);
  const uid = RRG.user.uid, at = Date.now(), ref = "game|" + at, g = { pct: grade.pct, correct: grade.correct, total: grade.total };
  RRG.kept.keep(uid, "game", ref, { grade: g, mode: modePlayed, info: passageInfo, at: at });
  return rrgSaveGame(uid, g, modePlayed, passageInfo, at, ref);
};
function rrgSaveGame(uid, grade, modePlayed, passageInfo, at, keptAs){
  // The transaction mutates the existing stats node, so fields written by other parts of
  // the project (e.g. wordsRevealed from the 13 Pages site) are preserved.
  try {
    const passageRecord = { translation: passageInfo.translation, chapter: passageInfo.chapter, verses: passageInfo.from + "-" + passageInfo.to, label: passageInfo.label };
    if (passageInfo.endChapter && passageInfo.endChapter !== passageInfo.chapter) passageRecord.endChapter = passageInfo.endChapter;
    const entry = {
      pct: grade.pct, correct: grade.correct, total: grade.total, mode: modePlayed,
      passage: passageRecord,
      at: at
    };
    // v2.2.0: passages can span chapters, so callers pass the full
    // "chapter:verse" key of every verse (verseKeys). The legacy
    // single-chapter shape (chapter + verse numbers) still works.
    const verseKeys = passageInfo.verseKeys && passageInfo.verseKeys.length
      ? passageInfo.verseKeys
      : (passageInfo.verses || []).map(function(v){ return passageInfo.chapter + ":" + v; });
    const ref = RRG._db.ref("users/" + uid + "/stats");
    let added = 0;   // the last run of the transaction is the one that counts
    return ref.transaction(function(current){
      added = 0;
      const kept = current && current.history, list = Array.isArray(kept) ? kept : Object.keys(kept || {}).map(function(k){ return kept[k]; });
      if (list.some(function(h){ return h && h.at === at && h.total === entry.total; })) return undefined;   // it is in the record already
      const stats = current || { gamesPlayed: 0, wins: 0, bestPct: 0, totalPctSum: 0, totalWordsCorrect: 0, totalWords: 0, lastPlayed: 0, history: [] };
      stats.gamesPlayed = (stats.gamesPlayed || 0) + 1;
      stats.bestPct = Math.max(stats.bestPct || 0, grade.pct);
      stats.totalPctSum = (stats.totalPctSum || 0) + grade.pct;
      stats.totalWordsCorrect = (stats.totalWordsCorrect || 0) + grade.correct;
      stats.totalWords = (stats.totalWords || 0) + grade.total;
      stats.lastPlayed = Math.max(stats.lastPlayed || 0, at);
      if (passageInfo.track && grade.correct > 0) (stats.tracks = stats.tracks || {})[passageInfo.track] = true;   // v2.377.0: the race tracks this account has raced on
      // v2.63.0 (the owner: "Yes all must be hidden"): only a round with
      // every word hidden memorises its verses (allHidden false = the
      // hide setting left words on screen).
      if (verseKeys.length && reviewJoins(grade.pct, passageInfo.allHidden)){
        stats.versesMemorised = stats.versesMemorised || {};
        verseKeys.forEach(function(k){ stats.versesMemorised[k] = true; });
        rrgGoalRelearn(stats.goals, verseKeys, passageInfo.translation);
        added = reviewJoin(stats.review = stats.review || {}, verseKeys, passageInfo.translation, at);
      }
      let history = [];
      if (Array.isArray(stats.history)) history = stats.history.slice();
      else if (stats.history && typeof stats.history === "object") history = Object.keys(stats.history).sort().map(function(k){ return stats.history[k]; });
      history.unshift(entry);
      stats.history = history.slice(0, 10);
      return stats;
    }).then(function(result){
      RRG.kept.done(uid, keptAs);
      if (!result || !result.committed) return false;
      reviewTell(added, at);
      // Keep the small public trackers node in step with the private
      // stats (v2.2.0): friends may see these two numbers — each only
      // if its owner allows it — and nothing else.
      try {
        const st = (result && result.snapshot && result.snapshot.val()) || {};
        RRG._db.ref("users/" + uid + "/trackers").update(trackersFromStats(st)).catch(function(){});
      } catch(e){}
      try { if (grade.pct >= 100 && verseKeys.length && passageInfo.allHidden !== false) heartAfterRecital(uid, verseKeys); } catch(e){}
      try { if (window.TPShells && grade.pct >= 100 && passageInfo.allHidden !== false) TPShells.verses(verseKeys); } catch(e){}
      return true;
    }).catch(function(e){ if (/permission/i.test((e && (e.code || e.message)) || "")) RRG.kept.done(uid, keptAs); else RRG.kept.later(keptAs); return false; });
  } catch(e){
    return Promise.resolve(false);
  }
}
RRG.deleteAccount = async function(typed){
  // Danger zone (Settings). Gated twice: the Settings page only enables
  // its button when "DELETE" has been typed, and this function re-checks.
  if (!RRG.user) return { ok: false, msg: rrgT("del.signInFirst") };
  if (typed !== "DELETE") return { ok: false, msg: rrgT("del.typeDelete") };
  const user = RRG.user, uid = user.uid, db = RRG._db;
  const myCode = RRG.profile && RRG.profile.friendCode;
  if (rrgOffline()) return { ok: false, msg: rrgT("common.offlineNow") };
  // v2.358.0: Firebase deletes a sign-in only within five minutes of signing in.
  // That was asked last, after everything had been cleared: whoever was told
  // "sign in again first" had already lost all of it, and the account stood empty.
  // So it is asked first. Both times are the server's own.
  try {
    const t = await user.getIdTokenResult(true);
    if (!(Date.parse(t.issuedAtTime) - Date.parse(t.authTime) < 4 * 60000)) return { ok: false, msg: rrgT("del.reauth") };
  } catch(e){ return { ok: false, msg: rrgT(e && e.code === "auth/requires-recent-login" ? "del.reauth" : "del.notNow") }; }
  RRG._leaving = true;   // the emptied profile is this page's own doing
  if (window.TPSeat) await TPSeat.leave(RRG._auth.currentUser, "signedOut");   // v2.173.0
  try {
    // Remove me from every friend's list first — the rules allow writing
    // the entry keyed by my own uid in someone else's friends list.
    const friendUids = Object.keys(RRG.friends || {});
    for (let i = 0; i < friendUids.length; i++){
      try { await db.ref("users/" + friendUids[i] + "/friends/" + uid).remove(); } catch(e){}
    }
    // v2.14.0: the same sweep for friend requests, both directions —
    // every counterparty in my in + out lists loses the entry keyed
    // by my uid (the rules permit it), so no request is left
    // pointing at a deleted account.
    const reqUids = {};
    Object.keys((rrgCame.requests || {}).in || {}).forEach(function(u){ reqUids[u] = true; });   // a blocked person's too
    Object.keys((RRG.friendRequests || {}).out || {}).forEach(function(u){ reqUids[u] = true; });
    const reqUidList = Object.keys(reqUids);
    for (let i = 0; i < reqUidList.length; i++){
      try { await db.ref("users/" + reqUidList[i] + "/friendRequests/in/" + uid).remove(); } catch(e){}
      try { await db.ref("users/" + reqUidList[i] + "/friendRequests/out/" + uid).remove(); } catch(e){}
    }
    if (myCode){ try { await db.ref("friendCodes/" + myCode).remove(); } catch(e){} }
    // v2.431.0: the bug reports they sent go too, picture and all (report.js).
    try {
      const sent = Object.keys((await db.ref("reports/mine/" + uid).once("value")).val() || {});
      if (sent.length && !window.TPReport) await new Promise(function(ok){ const s = document.createElement("script"); s.src = "report.js?v=" + TPDesk.ver; s.onload = s.onerror = ok; document.head.appendChild(s); });
      for (let i = 0; i < sent.length; i++) await TPReport.erase(sent[i], uid);
      if (window.TPDesk && TPDesk.role() === "helper") await db.ref("admins/" + uid).remove();
    } catch(e){}
    // Free the username so someone else can take it later.
    await RRG.releaseUsername(RRG.username());
    try { await db.ref("users/" + uid).remove(); await db.ref("field/by/" + uid).remove(); } catch(e){}
    // Last, and after a breath: their other pages have heard by then and let go.
    await new Promise(function(r){ setTimeout(r, 700); });
    try { await db.ref("presence/" + uid).remove(); } catch(e){}
    await user.delete();
  } catch(e){
    RRG._leaving = false;
    if (e && e.code === "auth/requires-recent-login"){
      return { ok: false, msg: rrgT("del.reauth") };
    }
    return { ok: false, msg: rrgT("del.failed", { err: (e && e.message ? e.message : "unknown error") }) };
  }
  try { await RRG._auth.signOut(); } catch(e){}
  return { ok: true, msg: rrgT("del.done") };
};
function rrgAddButtonHTML(record){
  // The lobby / leaderboard friend button (in the lobby since
  // v2.0.0; verified and hardened in v2.2.0, item 6). It renders only
  // when the VIEWER is signed in (guests never see it) and the other
  // player is signed in too (only they publish a uid + friend code).
  // v2.14.0: the button renders the RRG.friendState for the other
  // player — friends ✓ / request received (Accept + Decline inline)
  // / request sent / stranger (📨 Send request) — so the lobby can
  // never disagree with the Friends panel. State is checked by uid
  // first — room records carry it — and by friend code as a
  // fallback (RRG.friendStateForCode), as the friendship check was
  // before. Sending uses RRG.sendFriendRequest; the Accept/Decline
  // buttons carry the uid for the page's click handler.
  if (!RRG.user || !RRG.profile || !record || !record.friendCode) return "";
  if (record.uid && record.uid === RRG.user.uid) return "";
  if (record.friendCode === RRG.profile.friendCode) return "";
  const state = record.uid ? RRG.friendState(record.uid) : RRG.friendStateForCode(record.friendCode);
  if (state === "blocked") return ' <span class="note">' + rrgT("block.note") + '</span>';
  if (state === "friends") return ' <span class="note">' + rrgT("fr.friendsNote") + '</span>';
  if (state === "in" && record.uid){
    return ' <span class="note">' + rrgT("fr.requestedYou") + '</span>' +
      '<button type="button" class="small" title="' + rrgT("fr.accept") + '" data-reqaccept="' + escapeHTML(record.uid) + '">' + rrgLabel("fr.accept") + '</button> ' +
      '<button type="button" class="small" title="' + rrgT("fr.decline") + '" data-reqdecline="' + escapeHTML(record.uid) + '">' + rrgLabel("fr.decline") + '</button>';
  }
  if (state === "out") return ' <span class="note">' + rrgT("fr.requestSent") + '</span>';
  return ' <button type="button" class="small" title="' + rrgT("fr.sendRequest") + '" data-addfriend="' + escapeHTML(record.friendCode) + '">' + rrgT("fr.sendRequest") + '</button>';
}

// ── Shared shell (v2.1.0): minimal top bar + collapsible left sidebar ──
// The owner's bible.com-inspired rework (voice call, 16 Dec 2026): the top bar
// is "abandoned almost completely" — just the logo at top left and the
// account at top right — and navigation moves into a left sidebar that
// "can be hidden and shown or like expanded and shown". The sidebar has
// three remembered states (expanded / icons-only / hidden); the state is
// applied to <html> by each page's pre-paint bootstrap, so the layout is
// final from the first frame (no-snapping rule) and the content margin
// glides when the state changes. On narrow screens the sidebar becomes
// an overlay drawer opened from the top bar's menu button. The mobile
// bottom tab bar (Home / Read / Play) is kept from the v2.0.0 shell.
// The Read link points at the 13 Pages TEST copy while the Project is in
// test (the owner's v2.0.1 ruling) and opens in the SAME tab: it is a different
// origin, so sign-in cannot carry across — continuity there is visual
// only, and nothing here fakes it.
const READ_URL = "origin.html";
const SIDEBAR_KEY = "rrgSidebar";
// ── Active Showdown session (v2.2.0, item 4) ──
// While a player is in a Showdown room (lobby or mid-match), the game
// page records the session here; every OTHER page's top bar then shows
// a "↩ Return to Session" pill (orange outline, the owner's exact ask) that
// takes them back to game.html, which restores the room. The flag is
// cleared when they leave the room or the room closes.
const SESSION_KEY = "rrgActiveSession";
function rrgSessionGet(){
  try {
    const raw = lsGet(SESSION_KEY);
    const s = raw ? JSON.parse(raw) : null;
    return s && s.code ? s : null;
  } catch(e){ return null; }
}
function rrgSessionSet(s){
  if (s && s.who === undefined) s.who = RRG.user ? RRG.user.uid : "";   // v2.173.0: whose room it is (leave-seat.js)
  try { lsSet(SESSION_KEY, s ? JSON.stringify(s) : ""); } catch(e){}
  // v2.411.0: the pill hears it at once. It was drawn as the page opened, so whoever then made a
  // lobby in another game still read "Return to Session", back to a room they had moved on from.
  if (typeof document !== "undefined" && document.getElementById("tbSessionSlot")) rrgRenderSessionPill();
  if (s && window.TPRooms) TPRooms.sat(s.code, s.game);   // v2.411.0: the account knows it too, for the person's other devices
}
// With a code: only if it is that room. The person may have gone on to another one, which is noted already.
function rrgSessionClear(code){
  const s = code && rrgSessionGet();
  if (s && s.code !== code) return;
  rrgSessionSet(null);
}
function rrgPageName(){
  const p = window.location.pathname || "";
  // v2.31.0: the game page is fast-victorious.html now (the
  // showdown.html path is only a redirect stub, which never
  // boots the shell, so it needs no page name).
  if (/fast-victorious\.html$/.test(p)) return "game";
  // v2.30.2: stamp.html gets its own page name so its new
  // sidebar item lights there, exactly as "game" lights the
  // Fast & Victorious item on fast-victorious.html. (Before this,
  // stamp.html fell through to "signin", which also kept
  // the top bar's sign-in link suppressed there; the game
  // pages now behave alike.)
  if (/stamp\.html$/.test(p)) return "stamp";
  // Impostor is back in the menu (the owner, 24 Dec 2026), so it lights
  // its own item the same way.
  if (/impostor\.html$/.test(p)) return "impostor";
  // v2.32.0: Friends and Profile are pages of their own (the owner's
  // declutter P1 + his extension, 22 Dec 2026) — each gets its
  // own page name so its sidebar state and top-bar treatment are
  // first-class, exactly as "stamp" got one in v2.30.2. Before
  // this, friends.html fell through to "signin" (which would
  // have shown the top bar's sign-in link there) and the
  // Friends item lit only through Home's #friends hash state.
  if (/friends\.html$/.test(p)) return "friends";
  if (/add\.html$/.test(p)) return "add";   // what a friend's link opens (friend-link.js)
  if (/profile\.html$/.test(p)) return "profile";
  if (/settings\.html$/.test(p)) return "settings";
  if (/account\.html$/.test(p)) return "account";   // v2.73.1: the Account page
  if (/home\.html$/.test(p)) return "home";
  if (/house\.html$/.test(p)) return "house";   // My house has its row in the menu
  if (/photos\.html$/.test(p)) return "photos";
  if (/square\.html$/.test(p)) return "square";   // 13 Overworld
  if (/universe\.html$/.test(p)) return "universe";   // its own page, with everything there is out there
  if (/where\.html$/.test(p)) return "where";   // its row never lit up (tests/check-v2-menu-places.js)
  if (/review\.html$/.test(p)) return "review";   // v2.70.0: the review summary page
  return "signin";
}
function rrgSidebarState(){
  try {
    const v = window.localStorage.getItem(SIDEBAR_KEY);
    if (v === "hidden" || v === "expanded") return v;
    // v2.5.6: the mini state is abolished — a stored "mini" from
    // before loads as SHOWN and is re-persisted as "expanded", so
    // the old value never strands anyone on a state that no longer
    // exists. Anything else unrecognised also reads as shown.
    if (v === "mini"){
      try { window.localStorage.setItem(SIDEBAR_KEY, "expanded"); } catch(e){}
    }
  } catch(e){}
  return "expanded";
}
function rrgSetSidebar(state){
  // Two states only since v2.5.6: shown ("expanded") or "hidden" —
  // anything else (including a legacy "mini") normalises to shown.
  const s = state === "hidden" ? "hidden" : "expanded";
  const el = document.documentElement;
  el.classList.remove("sb-expanded", "sb-hidden");
  el.classList.add("sb-" + s);
  // v2.5.14: "hidden" also closes the ≤899px drawer. The drawer is
  // body-class driven (sb-drawer-open) while the desktop panel is
  // html-class driven; since v2.5.14 ONE outside-press handler closes
  // the menu at every width through this path, so this path must
  // clear both representations of "open" or a narrow-screen close
  // would write the key and leave the drawer standing.
  if (s === "hidden" && document.body) document.body.classList.remove("sb-drawer-open");
  try { window.localStorage.setItem(SIDEBAR_KEY, s); } catch(e){}
  rrgSyncMenuAria();
}
// v2.42.0 (the owner, 23 Dec 2026 — "only the corner pills stay"
// inside a game): on the game pages the menu is a closed-by-
// default drawer at EVERY width, so the game owns the screen;
// the ☰ pill opens it on demand. Everywhere else the menu
// keeps its two modes (desktop panel / ≤899px drawer).
function rrgDrawerMode(){
  // v2.94.0: Impostor too (menu-drawer): its open panel covered the game.
  if (document.body && (document.body.classList.contains("game-page") || document.body.classList.contains("menu-drawer"))) return true;
  return !!(window.matchMedia && window.matchMedia("(max-width: 899px)").matches);
}
function rrgMenuOpenNow(){
  // The one answer to "is the left popup open right now": on narrow
  // screens, the drawer's open class; on desktop, the remembered
  // sidebar state. Used for the button's initial aria-expanded
  // (v2.5.7, audit D3) and by every sync after it.
  if (rrgDrawerMode()){
    return document.body.classList.contains("sb-drawer-open");
  }
  return rrgSidebarState() !== "hidden";
}
function rrgSyncMenuAria(){
  // The menu button's aria-expanded mirrors what a press would
  // undo: on desktop, the panel's shown/hidden state; on narrow
  // screens, the drawer's open/closed state.
  const btn = document.getElementById("sbToggleBtn");
  if (!btn) return;
  btn.setAttribute("aria-expanded", rrgMenuOpenNow() ? "true" : "false");
}
function rrgToggleSidebar(){
  // Narrow screens: the sidebar is a drawer — the top-bar button just
  // opens/closes it; the remembered desktop state is left untouched.
  if (rrgDrawerMode()){
    document.body.classList.toggle("sb-drawer-open");
    rrgSyncMenuAria();
    return;
  }
  // Desktop: the top-bar button is the ONLY sidebar control (v2.2.2 —
  // the sidebar's own « and Hide buttons are gone, at the owner's word).
  // Since v2.5.6 it is a plain show/hide toggle — the mini state it
  // used to cycle through (expanded → mini → hidden) is abolished.
  rrgSetSidebar(rrgSidebarState() === "hidden" ? "expanded" : "hidden");
}
let rrgSbOutsideWired = false;
function rrgSidebarOutsideDown(ev){
  // v2.5.12 (the owner, 17 Dec 2026, voice call): he likes that Origin's
  // menu card — and the profile pill's card — disappear when he
  // clicks away from them, and asked for the same on every hub page
  // (Home, Friends, Messages, Showdown, Settings — one shell, so one
  // handler covers all five). On desktop the sidebar used to stay
  // open until the hamburger toggled it; now an outside press closes
  // it. The mechanism mirrors the profile panel's exactly: a
  // once-wired document pointerdown that never touches the event —
  // no preventDefault, no stopPropagation — so the press still
  // lands on whatever he clicked (a link, a button, a verse
  // control) exactly as before.
  // v2.5.14 (the owner, 17 Dec 2026, 2:41 PM AEDT, clarifying his "blank
  // tint on pill selection"): "the grey tint that encompasses the
  // page once that top left pill is selected" — the backdrop dim.
  // Origin deleted its backdrop at every width in its v2.8.20; the
  // hub still dimmed behind its drawer at ≤899px, and the backdrop
  // element was the ≤899px tap-to-close. With the owner's standing rule
  // (change comments apply to mobile AND desktop unless specified)
  // the hub now matches Origin exactly: there is NO backdrop at any
  // width, and this handler is the tap-to-close at ≤899px too — it
  // no longer returns on narrow screens. One coherent behaviour at
  // every width: a press outside the menu card (and outside the
  // top bar / profile panel, which sit above where the backdrop
  // used to be) closes the menu, and the press is never swallowed,
  // so the thing he tapped still activates. "Is it open" is asked
  // of rrgMenuOpenNow() — the one answer for both widths (the
  // drawer's body class at ≤899px, the remembered state on
  // desktop) — and the close goes through the hamburger's own
  // state path (rrgSetSidebar), which since this version also
  // clears the drawer's body class, so the stored state follows
  // the visible state and the card does not reappear on the next
  // page load.
  if (!rrgMenuOpenNow()) return;
  const t = ev && ev.target;
  if (!t || !t.closest) return;
  if (t.closest("#projSidebar")) return; // inside the card — not an outside press
  if (t.closest(".topbar")) return; // the bar's own controls (hamburger, chip) run their own handlers
  if (t.closest("#sbToggleBtn")) return; // the hamburger toggles it itself (inside .topbar, named for clarity)
  if (t.closest(".pp-panel")) return; // the profile panel sits above the menu; interacting with it is not an outside press
  if (t.closest("#profilePanelPop")) return;
  rrgSetSidebar("hidden");
}
let rrgPageshowWired = false;
function rrgResyncSidebarOnShow(){
  // v2.5.15: re-sync the painted sidebar state from the LIVE key
  // every time a hub page is SHOWN. Live checks on 17 Dec 2026
  // repeatedly showed the hub arriving with its menu CLOSED after
  // The owner left Origin with the menu open — while a probe page read
  // the saved key ("rrgSidebar") as "expanded" throughout in a run
  // where the same hop worked. The failure is intermittent, and
  // the consistent explanation is a stale PRELOADED copy of the
  // page: hub pages prerender each other (v2.5.4/v2.5.8), a
  // prerendered copy paints its sidebar state from the key as it
  // stood when the copy was CREATED (the pre-paint snippet runs
  // then, and renderShell syncs its aria then), and if the key
  // changed in between — the owner opening the menu on the page he was
  // actually looking at — the activated copy arrived wearing the
  // old state, with nothing anywhere that re-read the key. This
  // handler is that re-read, on the one event that fires for
  // every kind of showing: a normal load, a prerender activation
  // and a back/forward-cache restore all fire pageshow. (The
  // codebase also listens for prerenderingchange — RRG.init's
  // boot gate — so the same handler is registered there too;
  // whichever fires second finds the state already matching and
  // does nothing.)
  // It is a pure re-sync: the painted state is compared with
  // rrgSidebarState() and, if they already match, the handler
  // does NOTHING at all — no write, no aria churn, no animation.
  // If they differ, the correction goes through the existing
  // apply path (rrgSetSidebar — the only writes are the ones that
  // path already makes) with the panel's transition suppressed
  // for the duration: the panel was never "opened" on this page,
  // it is being set right, so it must not re-fade into place.
  const s = rrgSidebarState();
  const el = document.documentElement;
  const expanded = el.classList.contains("sb-expanded");
  const hidden = el.classList.contains("sb-hidden");
  const current = expanded && !hidden ? "expanded" : (hidden && !expanded ? "hidden" : null);
  if (current === s) return;
  el.classList.add("sb-resync");
  rrgSetSidebar(s);
  void el.offsetWidth; // settle the suppressed application before the class lifts
  el.classList.remove("sb-resync");
}
let rrgEscWired = false;
// ── A part drawn again keeps what stands (the owner, 30 Dec 2026, with a recording: "Ui flickering in 13 pages home") ──
// The bar and the menu were built anew at every word from the account, five or six times while a page opens: whatever fades in as it comes
// went out and faded in again. rrgDraw(el, html) compares the new words with the ones it drew before and changes only what differs: the same
// button stays the same button, under a finger too. What others put in beside or into it (the bell, the pills' menu, a class, aria-expanded)
// is left alone. made(node) is called for every element that is really new: that is where its presses are wired.
// Use it for whatever is drawn while a page opens; tests/loading.mjs watches every page open.
function rrgDraw(el, html, made){
  if (el.__html === html && (!html || el.__src && el.__src.live.some(function(n){ return n.parentNode === el; }))) return;
  const next = document.createElement("template"); next.innerHTML = html;
  if (!next.content){ el.innerHTML = html; return; }
  const news = [], key = function(n){ return n.nodeType !== 1 ? "#" + n.nodeType : n.id ? "#" + n.id : n.tagName + "." + (n.getAttribute("class") || "").split(" ")[0]; };
  const grow = function(n){ const live = n.cloneNode(false); n._live = live; if (live.nodeType === 1) news.push(live); n.childNodes.forEach(function(k){ live.appendChild(grow(k)); }); return live; };
  const kids = function(live, was, now){
    const old = Array.from(was.childNodes).filter(function(o){ return o._live.parentNode === live; }), used = new Set(); let last = null;
    now.childNodes.forEach(function(n){
      const o = old.find(function(x){ return !used.has(x) && key(x) === key(n); });
      if (o){ used.add(o); n._live = o._live; same(o, n); if (last && last.compareDocumentPosition(n._live) & 2) last.after(n._live); }
      else { grow(n); if (last) last.after(n._live); else live.insertBefore(n._live, old.length ? old[0]._live : live.firstChild); }
      last = n._live;
    });
    old.forEach(function(o){ if (!used.has(o)) o._live.remove(); });
  };
  const same = function(o, n){
    const live = n._live;
    if (n.nodeType !== 1){ if (o.nodeValue !== n.nodeValue) live.nodeValue = n.nodeValue; return; }
    new Set(o.getAttributeNames().concat(n.getAttributeNames())).forEach(function(a){ const v = n.getAttribute(a); if (o.getAttribute(a) === v) return; if (v === null) live.removeAttribute(a); else live.setAttribute(a, v); });
    if (o.innerHTML === n.innerHTML && o.childNodes.length === n.childNodes.length){ n.childNodes.forEach(function(k, i){ k._live = o.childNodes[i]._live; same(o.childNodes[i], k); }); return; }
    // A count or a word that somebody else wrote anew (badge.textContent = "1") is a new piece of text: writing over it, never beside it ("11" for one request).
    const words = function(x){ return Array.from(x.childNodes).every(function(k){ return k.nodeType === 3; }); };
    if (words(n) && words(live)){ live.textContent = n.textContent; if (n.firstChild) n.firstChild._live = live.firstChild; return; }
    kids(live, o, n);
  };
  if (!el.__src || !el.__src.live.some(function(n){ return n.parentNode === el; })){ el.textContent = ""; next.content.childNodes.forEach(function(n){ el.appendChild(grow(n)); }); }
  else kids(el, el.__src.tree, next.content);
  el.__html = html; el.__src = { tree: next.content, live: Array.from(next.content.childNodes).map(function(n){ return n._live; }) };
  if (made) news.forEach(function(n){ if (el.contains(n)) made(n); });
}
RRG.draw = rrgDraw;
function renderShell(){
  const page = rrgPageName();
  // Before Firebase answers, paint the chip from the local cache so it
  // appears at its final size with the player's real name and character
  // — no placeholder swelling into place (smooth-loading rule).
  const idn = RRG.identity() || rrgCachedIdentity();
  const hasId = !!(idn && (idn.name || idn.avatarId));
  const chipName = idn ? (idn.name || (idn.guest ? rrgT("shell.guest") : rrgT("shell.player"))) : "";
  const chipAv = idn ? idn.avatarId : "";
  const bar = $("topbar");
  if (bar){
    if (!bar.classList.contains("topbar")) bar.classList.add("topbar");
    rrgDraw(bar,
      // v2.5.0: the menu button + mark travel inside ONE floating pill
      // (.tb-pill-left) — the bar itself is transparent now and the
      // pill carries the surface (see app.css + SHELL-SPEC.md).
      '<span class="tb-pill-left">' +
      // v2.5.7 (audit D3): one ARIA contract with Origin — the button
      // names the sidebar it controls (aria-controls="projSidebar",
      // the aside's id below) and its aria-expanded is INITIALISED
      // to the true state (the drawer's open class at ≤899px, the
      // remembered sidebar state on desktop), not a hard-coded
      // placeholder that a later sync has to correct.
      '<button type="button" class="tb-menu" id="sbToggleBtn" aria-label="' + rrgT("shell.menu") + '" aria-controls="projSidebar"><span class="tp-ic tp-ic-menu" aria-hidden="true"></span></button>' +
      // The owner's dove is the 13, and the words go on from it: "13 Pages". It is drawn right here, so it stands there with
      // the bar's first picture and takes its colour from the look (.tb-logo). Origin has a bar of its own: change both.
      '<a class="tb-mark" href="home.html" aria-label="' + (page === "universe" ? rrgT("nav.world") + ". " + rrgT("nav.home") : "13 Pages") + '"><svg class="tb-logo" viewBox="460.5 296.6 851.6 1021.9" width="30" height="36" aria-hidden="true" focusable="false"><path d="M460.5 1312.5V425C460.5 346.5 516.2 296.6 581.9 296.6C645 296.6 673.8 334.3 697 378.0C723.2 383 744.5 405.8 746.5 413.5C734.6 413.7 722.9 411.8 711.7 411.8C661.4 411.8 638.5 443.9 638.5 492.0V1312.5Z"/><path d="M683 769C673.2 619.2 752.2 442 985 442.0C1032.3 442 1072.7 448.5 1120 448.5C1204.6 448.5 1256.5 421.4 1299.5 361.0C1296.4 462 1287.4 580.8 1200 680.0C1137.3 751.3 1056.6 772.7 972 782.5C1038.1 778.5 1081.8 785.7 1145 769.0C1195.6 755.5 1235.9 728 1270.5 691.0C1270.5 754.1 1262.6 807.6 1213 863C1161.7 920.4 1108 932.9 1048 942C1080.2 945.9 1107.9 951.5 1140 951.5C1209.9 951.5 1265.3 921.8 1307 881.0C1310.7 900.1 1312 916.7 1312 936.0C1312 1025.5 1282 1097.9 1200.2 1146.3C1128.4 1188.8 1079.4 1186.3 1003 1189.0C1046 1205.1 1083.3 1214.4 1130 1214.4C1163.9 1214.4 1190.7 1210.8 1220.5 1204.5C1186.9 1242.9 1151.6 1271.5 1105 1291.9C1060.5 1311.3 1015 1318.5 965 1318.5C912.5 1318.5 869.4 1310.8 820 1295.0C770.8 1279.3 731.9 1261.4 686 1236.0C710.7 1184.2 755.3 1130 830 1130.0C887.1 1130 923.9 1156.4 974 1156.4C1034.1 1156.4 1088.4 1107.3 1088.4 1042.0C1088.4 980.5 1046.9 937.4 990 921.9C932.9 906.4 871.8 901 805.5 902.5C831.1 836.8 880.1 798 941.9 767.9C990.8 744.1 1051.5 702.7 1051.5 643.0C1051.5 601.6 1013.9 576.1 973 576.1C860.8 576.1 734.1 690 683 769.0Z"/></svg>' +
      '<span class="tb-word">' + (page === "universe" ? rrgT("shell.universe") : "Pages") + "</span></a>" +
      '</span>' +
      '<span class="tb-session-slot" id="tbSessionSlot"></span>' +
      rrgMusicTopHTML() +
      // v2.79.0: friends online, beside the player's picture.
      rrgFriendsOnlineBtnHTML() +
      (hasId
        ? '<button type="button" class="tb-chip" id="profileChipBtn" aria-haspopup="dialog" aria-expanded="false">' + rrgChipAvatarHTML(chipAv) + "<span>" + escapeHTML(chipName) + "</span></button>"
        : (page === "signin" || page === "square" ? "" : '<a class="tb-signin" href="index.html">' + rrgT("shell.signin") + '</a>')),
      function(n){
        if (n.id === "sbToggleBtn") n.addEventListener("click", rrgToggleSidebar);
        if (n.id === "profileChipBtn") n.addEventListener("click", rrgToggleProfilePanel);
        if (n.id === "tbFriendsBtn") n.addEventListener("click", rrgToggleFriendsOnline);
      });
    rrgSyncMenuAria();
    if (window.TPBell) TPBell.place();   // v2.318.0: the bell, right before the pill
    const foBtn = $("tbFriendsBtn");
    if (foBtn) foBtn.setAttribute("aria-expanded", rrgFoOpen ? "true" : "false");
    rrgRenderSessionPill();
    if (profilePanelOpen) renderProfilePanel();
    if (rrgFoOpen) rrgRenderFriendsOnline();
  }
  const sb = $("sidebar");
  if (sb){
    // v2.22.1: the Home item's first-paint invite count, from
    // the same state rrgRenderHomeBadge keeps live in place.
    const homeInviteTotal = RRG.user ? Object.keys(RRG.invites || {}).length : 0;
    const item = function(href, icon, label, key){
      const badge = key === "friends"
        // v2.14.0: the Friends item carries the incoming friend-
        // request count (rrgRenderFriendBadge keeps it live in
        // place, exactly like the Friends badge; Origin's
        // drawer carries the identical span — shell rule).
        ? '<span class="sb-badge" id="sbFriendBadge"' + (rrgFriendRequestCount() > 0 ? "" : " hidden") + ">" +
          (rrgFriendRequestCount() > 99 ? "99+" : String(rrgFriendRequestCount())) + "</span>"
        : key === "home"
        // v2.22.1: the Home item carries the pending game-invite
        // count (rrgRenderHomeBadge keeps it live in place;
        // Origin's drawer carries the identical span — shell
        // rule). Invites live on Home, so Home is where their
        // badge belongs (SHELL-SPEC traceability rule).
        ? '<span class="sb-badge" id="sbHomeBadge"' + (homeInviteTotal > 0 ? "" : " hidden") + ">" +
          (homeInviteTotal > 99 ? "99+" : String(homeInviteTotal)) + "</span>"
        : "";
      // v2.5.7 (audit D9): one active-state rule with Origin — the
      // active item carries aria-current="page", and the Friends
      // item CAN be active: it is the Home page in its #friends
      // state (its old key matched no page name, so it never lit).
      // Home is active on the Home page in every other state.
      // v2.32.0: Friends is a page now, so the rule is the plain
      // one — the Friends item is active on friends.html, Home on
      // home.html; the #friends hash state is retired (Home keeps
      // a redirect shim for old bookmarks). Profile has no sidebar
      // item (it is reached through the profile chip), so on
      // profile.html no item is active — the same as any page the
      // nav does not name.
      const active = page === key || (key === "universe" && page === "square");
      return '<a class="sb-item' + (active ? " active" : "") + '" href="' + href + '"' + (active ? ' aria-current="page"' : "") + ">" +
        '<span class="sb-icon">' + icon + '</span><span class="sb-label">' + label + "</span>" + badge + "</a>";
    };
    const group = function(key, icon, title, itemsHTML){
      const id = "sbGrp-" + key;
      return '<div class="sb-group" data-group="' + key + '">' +
        '<button type="button" class="sb-group-head" aria-expanded="false" aria-controls="' + id + '">' +
          '<span class="sb-icon">' + icon + '</span><span class="sb-label sb-group-title">' + title + '</span><span class="sb-chev" aria-hidden="true"></span></button>' +
        '<div class="sb-group-items" id="' + id + '" inert><div class="sb-group-inner">' + itemsHTML + '</div></div></div>';
    };
    rrgDraw(sb,
      // v2.5.14: there is no sb-backdrop element any more — the dim
      // is deleted at every width (the owner, 17 Dec 2026, 2:41 PM AEDT;
      // Origin's v2.8.20 pattern). The ≤899px tap-to-close it used
      // to provide is rrgSidebarOutsideDown's job now.
      // v2.5.7 (audit D8/D3): the aside carries Origin's id,
      // projSidebar — the menu button's aria-controls names it, and
      // both sides now expose the same DOM hook to the contract test.
      '<aside class="sidebar" id="projSidebar" aria-label="13 Pages">' +
        '<nav class="sb-nav">' +
          item("home.html", rrgIc("home"), rrgT("nav.home"), "home") +
          // the owner, 30 Dec 2026: "I dont know how to get back to this page", "we should have a 13 Pages Overworld tab somewhere". Since 2 Jan 2027
          // it leads to the world's own page (universe.html), whose first button goes in. Out in the world itself this row is lit too
          (window.TP_SQUARE === false ? "" : item("universe.html", rrgIc("signpost"), rrgT("nav.world"), "universe")) +
          // v2.32.0: the Friends item points at the Friends page
          // itself (it was home.html#friends until this release —
          // a scroll position wearing a nav item's clothes).
          item("friends.html", rrgIc("users"), rrgT("nav.friends"), "friends") +
          // v2.307.0 (the owner): My house left Home's top, so it has a row
          // here, with a shell while the daily gift waits (shells.css)
          item("house.html", rrgIc("garage"), rrgT("nav.house"), "house") +
          item("photos.html", rrgIc("picture"), rrgT("nav.photos"), "photos") +      // the owner, 28 Dec 2026: "from the menu, from like the hamburger menu"
          // v2.37.0 (the owner's testing notes, 22 Dec 2026): the
          // activities are GROUPED under the Home shelves'
          // headings — Origin under 📖 Study, the two games
          // under 🎮 Games — instead of one flat list of
          // activity names. Home / Friends / Settings keep
          // their places outside the groups; the six
          // destinations are unchanged. The labels reuse the
          // shelves' own strings (home.studyH / home.gamesH).
          // (SHELL-SPEC's sidebar list changed in the same
          // commit; Origin's drawer mirrors it.)
          // v2.45.0 (the owner, 23 Dec 2026): Study and Games are
          // disclosure groups — their activities open on hover
          // (desktop) or tap (phone) with a reveal animation
          // (engine: nav-groups.js, styles: nav-groups.css; the
          // group holding the current page starts open), and
          // Settings is a plain row at the same level as Home and
          // Friends. Origin's drawer carries the same markup.
          group("study", rrgIc("book"), rrgT("nav.study"),
            item(READ_URL, rrgIc("book"), rrgT("nav.origin"), "read") +
            item("where.html", rrgIc("search"), rrgT("nav.where"), "where")) +
          group("games", rrgIc("gamepad"), rrgT("nav.games"),
            item("fast-victorious.html", rrgIc("gamepad"), rrgT("nav.showdown"), "game") +
            item("stamp.html", rrgIc("stamp"), rrgT("nav.stamp"), "stamp") +
            item("impostor.html", rrgIc("mask"), rrgT("nav.impostor"), "impostor")) +
          '<div class="sb-divider" role="separator"></div>' +
          item("settings.html", rrgIc("gear"), rrgT("nav.settings"), "settings") +
          // the rules of everything, over the page (handbook.js)
          '<button type="button" class="sb-item" data-handbook=""><span class="sb-icon">' + rrgIc("help") + '</span><span class="sb-label">' + rrgT("nav.handbook") + "</span></button>" +
        "</nav>" +
      "</aside>");
    // v2.2.2: the sidebar carries no buttons of its own (the owner: "i dont
    // think we need the attached button for closing the expanded
    // sidebar") — the top-bar menu button does everything (show/hide
    // on desktop, drawer toggle on mobile). Esc closes the drawer too;
    // wired once, however often renderShell fires.
    // v2.2.6: the sidebar head (logo + "13 Pages" wordmark) is
    // gone too — with the sidebar open it duplicated the top bar's mark
    // right beside it (the owner's screenshot: the logo four times on one
    // screen; the owner: "Yes, declutter the sidebar head"). The head was
    // purely presentational — no buttons or controls lived in it — and
    // the top bar is always visible, so the nav now starts at Home.
    if (!rrgEscWired){
      rrgEscWired = true;
      document.addEventListener("keydown", function(ev){
        if (ev.key === "Escape"){ document.body.classList.remove("sb-drawer-open"); rrgSyncMenuAria(); }
      });
      // v2.5.7 (audit D9): the Friends item's active state lives in
      // the URL hash (home.html#friends), and following that link
      // from the Home page itself changes only the hash — re-render
      // the shell so the highlight (and aria-current) follows.
      // v2.32.0: the Friends item is page-driven now (friends.html),
      // so no hash drives an active state any more; the listener
      // stays as the shell's general hash re-sync — harmless, and
      // it keeps any future hash state honest the same way.
      window.addEventListener("hashchange", function(){ renderShell(); });
    }
    // v2.5.12: the outside-press close (rrgSidebarOutsideDown) —
    // wired once, however often renderShell fires, so re-renders
    // never stack a second listener. A prerendered copy of the page
    // cannot be pressed before activation, and if the prerender is
    // discarded its document (and this listener) dies with it.
    // v2.5.14: this is now the close path at EVERY width — the
    // backdrop element and its click handler that used to stand
    // below are deleted with the dim itself.
    if (!rrgSbOutsideWired){
      rrgSbOutsideWired = true;
      document.addEventListener("pointerdown", rrgSidebarOutsideDown);
    }
    // v2.5.15: the pageshow re-sync (rrgResyncSidebarOnShow) —
    // wired once, however often renderShell fires. Registered
    // here, during the page's own boot, it is always in place
    // before the page can be shown: on a normal load pageshow
    // follows the load event, and on a prerendered copy this boot
    // ran in the background, so the listener is waiting when the
    // activation fires pageshow (and prerenderingchange).
    if (!rrgPageshowWired){
      rrgPageshowWired = true;
      window.addEventListener("pageshow", rrgResyncSidebarOnShow);
      document.addEventListener("prerenderingchange", rrgResyncSidebarOnShow);
    }
    const navLinks = sb.querySelectorAll(".sb-item");
    for (let i = 0; i < navLinks.length; i++){
      navLinks[i].addEventListener("click", function(){ document.body.classList.remove("sb-drawer-open"); rrgSyncMenuAria(); });
    }
  }
  // v2.5.13 (the owner, 17 Dec 2026, 2:31 PM AEDT): "remove the Home Read
  // Play bar at the bottom globally" — the shell-rendered bottom tab
  // bar that used to be filled in here is removed entirely, at every
  // width (the owner's standing rule the same minute: his change comments
  // apply to mobile AND desktop unless specified). The sidebar is
  // the way around now; the pages' #tabbar placeholders went with it.
  themeInit();
  langInit();
  rrgInstallPreloads();
  initProjectBackground();
}

// ── Preloading (v2.5.4 — the owner: "any way to make things preload so
// there's no need to change page files? Currently feels clunky
// doing so") ──
// Page-to-page navigation used to be a full cold load every time.
// The shell now teaches the browser to PRERENDER the other hub
// pages before they are needed, so following a sidebar link swaps
// in a page that has already loaded — the multi-page site feels
// instant without becoming a single-page app (the page files stay
// exactly as they are; this installer is the whole feature).
//   • Browsers with Speculation Rules: a <script
//     type="speculationrules"> (inserted here, once, from
//     renderShell) prerenders the other four hub pages at
//     "moderate" eagerness — the browser starts only when the
//     player hovers / presses toward a link, never on page load.
//     Since v2.5.8 it ALSO prerenders Origin (a different app on
//     the same origin): the owner felt the asymmetry — hub pages swapped
//     in instantly while Origin, merely prefetched, still loaded
//     cold. Prerendering Origin is safe only because Origin
//     v2.8.16 carries the same gate this app has (its boot defers
//     while document.prerendering, mirroring RRG.init below), so a
//     prerendered-but-never-opened Origin can never write presence
//     or counters either. The two versions deploy together, Origin
//     first — do not ship this prerender rule without Origin's
//     gate already live.
//   • Fallback (no Speculation Rules support): <link rel="prefetch">
//     for the same destinations (Origin included, as a prefetch —
//     the fallback has no prerender), added on the FIRST pointer
//     interaction with a hub link — the trigger this build picked;
//     it mirrors the moderate-intent signal instead of spending
//     bandwidth on idle speculation.
// Guardrails: nothing is preloaded at all on a Save-Data
// connection or a 2g-class link (effectiveType slow-2g / 2g).
// Account state needs no guard: every hub page resolves auth
// client-side from the local cache and refreshes silently, so a
// prerendered page presents exactly what a cold load would — and
// RRG.init refuses to boot Firebase while a page is still
// prerendering (see RRG.init), so a prerender can never write
// presence, backfill trackers or claim a username before it is
// activated.
// v2.32.0: friends.html and profile.html JOIN the list — they
// are hub pages now, reached from the sidebar and the profile
// chip on every page, so they prerender like the rest. (Their
// boots carry the same prerendering gate as every hub page:
// RRG.init defers while document.prerendering.)
const PRELOAD_PAGES = ["index.html", "home.html", "fast-victorious.html", "settings.html", "account.html", "friends.html", "profile.html"];
let rrgPreloadsInstalled = false;
function rrgPreloadTargets(){
  const self = { signin: "index.html", home: "home.html", game: "fast-victorious.html",
    settings: "settings.html", account: "account.html", friends: "friends.html", profile: "profile.html" }[rrgPageName()] || "index.html";
  return PRELOAD_PAGES.filter(function(p){ return p !== self; });
}
function rrgPreloadAllowed(){
  try {
    const c = navigator.connection;
    if (c){
      if (c.saveData) return false;
      const et = c.effectiveType || "";
      if (et === "slow-2g" || et === "2g") return false;
    }
  } catch(e){}
  return true;
}
function rrgInstallPreloads(){
  if (rrgPreloadsInstalled) return;
  rrgPreloadsInstalled = true;
  if (window.TPInside) return;   // the page that stays makes the next one ready itself (one-app.js)
  if (!rrgPreloadAllowed()) return;
  const targets = rrgPreloadTargets();
  if (typeof HTMLScriptElement !== "undefined" && typeof HTMLScriptElement.supports === "function" &&
      HTMLScriptElement.supports("speculationrules")){
    try {
      const s = document.createElement("script");
      s.type = "speculationrules";
      s.textContent = JSON.stringify({
        // v2.5.8: Origin joins the hub pages in the prerender list
        // (was prefetch-only until Origin v2.8.16 added its
        // prerender safety gate — see the block comment above).
        prerender: [{ urls: targets.concat([READ_URL]), eagerness: "moderate" }]
      });
      document.head.appendChild(s);
      return;
    } catch(e){}
  }
  // Fallback: prefetch on the first pointer interaction with a hub
  // link (hover or press), then disarm — once is enough.
  const arm = function(ev){
    const t = ev.target;
    const a = t && t.closest ? t.closest("a[href]") : null;
    if (!a) return;
    let hit = false;
    try {
      const href = a.getAttribute("href") || "";
      if (href === READ_URL) hit = true;
      else {
        const u = new URL(href, window.location.href);
        if (u.origin === window.location.origin &&
            PRELOAD_PAGES.indexOf(u.pathname.split("/").pop() || "") >= 0) hit = true;
      }
    } catch(e){}
    if (!hit) return;
    document.removeEventListener("pointerover", arm, true);
    document.removeEventListener("pointerdown", arm, true);
    targets.concat([READ_URL]).forEach(function(href){
      try {
        const l = document.createElement("link");
        l.rel = "prefetch";
        l.href = href;
        document.head.appendChild(l);
      } catch(e){}
    });
  };
  document.addEventListener("pointerover", arm, true);
  document.addEventListener("pointerdown", arm, true);
}

// ── Return to Session pill (v2.2.0, item 4; per-game v2.23.0) ──
// Lives in a reserved slot in the top bar (the slot is always in the
// DOM, so the pill fading in can never move the mark or the chip —
// the bar's height is fixed and the chip is right-anchored). It shows
// on every page EXCEPT the session's own game page, and only while a
// session flag exists. The record names its game since v2.23.0
// (game: "showdown" | "impostor"; a record without the field is a
// Showdown one — every record written before this release was
// Showdown's), and the pill routes to that game's page.
// One that comes after the bar's first picture fades in; one that was there from the start just stands there.
let rrgBarStood = false; if (window.requestAnimationFrame) window.requestAnimationFrame(function(){ requestAnimationFrame(function(){ rrgBarStood = true; }); });
function rrgPillComes(n){ if (rrgBarStood && n.classList.contains("tb-session")) n.classList.add("comes"); }
function rrgRenderSessionPill(){
  // Never in a room on this very page: there is nowhere to go back to.
  const slot = $("tbSessionSlot");
  if (!slot) return;
  const s = window.TPSeat ? TPSeat.mine() : rrgSessionGet();   // v2.173.0: only for the person whose seat it is
  const together = s && typeof TPRoomsCore !== "undefined" && TPRoomsCore.studied(s.game);   // friends studying together
  const game = s && s.code ? (s.game === "impostor" ? "impostor" : s.game === "stamp" ? "stamp" : together ? s.game : "showdown") : "";
  const here = window.location.pathname.split("/").pop().toLowerCase().replace(/\.html$/, "");   // the site opens without .html too
  const onOwnPage = (game === "impostor" && here === "impostor") || (game === "showdown" && here === "fast-victorious") || (game === "stamp" && here === "stamp");   // where friends study, a page isn't always in the room: the pill stays until it is (TPSeat.here)
  if (!s || !game || onOwnPage || (window.TPSeat && TPSeat.here && TPSeat.here())){
    // On Home, for whoever was in the world before: the same place in the bar leads back to where they stood (TPSpot in leave-seat.js), and whoever stood outside the
    // village may go there instead: the same two choices as at the garage's door (way-out.js). A game that waits comes first
    const spot = here === "home" && window.TPSpot && TPSpot.get(), far = spot && TPSpot.far();
    const v = spot ? '<a class="tb-session tb-village" href="square.html" title="' + rrgT("shell.villageTitle") + '">' + RRG.ic("outside") + "<span>" + (far ? '<span class="tb-long">' + rrgT("shell.spot") + '</span><span class="tb-short" aria-hidden="true">' + rrgT("shell.spotShort") + "</span>" : rrgT("shell.village").replace("13 ", "13\u00a0")) + "</span></a>"
      + (far ? '<a class="tb-session tb-village tb-home" href="square.html?village=' + far.t.toString(36) + '" aria-label="' + rrgT("shell.toVillage") + '" title="' + rrgT("shell.toVillage") + '">' + RRG.ic("village") + "<span>" + rrgT("shell.toVillage") + "</span></a>" : "") : "";
    if (slot._pill){ slot._pill = ""; slot.textContent = ""; } rrgDraw(slot, v, rrgPillComes);
    return;
  }
  rrgVerifySessionPill(s);
  const at = /^[A-Z2-9]{6}$/.test(s.code) ? "?code=" + s.code : "";   // v2.494.0: with its code, or a room open on another page of mine said "not from this tab"
  const html = together
    ? '<a class="tb-session" href="' + together.at + at + '" title="' + TPRoomsCore.study("session") + '">' + rrgT("shell.session") + '</a>'
    : game === "impostor"
    ? '<a class="tb-session" href="impostor.html' + at + '" title="' + rrgT("shell.sessionTitleImp") + '">' + rrgT("shell.session") + '</a>'
    : game === "stamp"
    ? '<a class="tb-session" href="stamp.html' + at + '" title="' + rrgT("shell.sessionTitleStamp") + '">' + rrgT("shell.session") + '</a>'
    : '<a class="tb-session" href="fast-victorious.html' + at + '" title="' + rrgT("shell.sessionTitle") + '">' + rrgT("shell.session") + '</a>';
  // the same button stays the same button: one drawn anew under a held finger, or under its open menu, is another one
  if (slot._pill !== html || !slot.firstElementChild){ slot._pill = html; slot.innerHTML = html; slot.__html = slot.__src = null; if (slot.firstElementChild) rrgPillComes(slot.firstElementChild); }
  if (window.TPSession) TPSession.dress(slot);
}

// v2.62.0 (consistency audit): the pill used to outlive its match —
// the record is only cleared when the game page finds the room gone,
// so after a match ended elsewhere every page kept offering "Return
// to Session", and tapping it waited on "Recovering the match…" then
// landed on step 1 with no word. Now each page checks the room once
// (rooms are publicly readable) and drops the pill and the record when
// the room no longer exists or has closed. A failed read leaves both.
let rrgSessionChecked = "";
function rrgVerifySessionPill(s){
  if (!s || !s.code || rrgSessionChecked === s.code || !RRG._db) return;
  rrgSessionChecked = s.code;
  try { if (window.TPConn) window.TPConn.need(15000); } catch(e){}
  RRG._db.ref("rooms/" + s.code).once("value").then(function(snap){
    const room = snap.val();
    if (!TPSeat.over(room)) return;
    const now = rrgSessionGet();
    if (now && now.code === s.code){ rrgSessionClear(); rrgRenderSessionPill(); }
  }).catch(function(){});
}
RRG.verifySessionPill = rrgVerifySessionPill;
// v2.173.0: a game page whose player signed out somewhere else says why it let go.
RRG.leftWords = function(why, code){ return rrgT(why === "signedIn" ? "seat.signedIn" : why === "switched" ? "seat.switched" : why === "moved" ? "seat.moved" : why === "left" ? "seat.left" : why === "elsewhere" ? "seat.elsewhere" : "seat.signedOut", { code: code }); };
if (window.TPSeat) TPSeat.onChange(rrgRenderSessionPill);
if (window.TPSpot){ TPSpot.on(rrgRenderSessionPill); window.addEventListener("storage", function(e){ if (e.key === TPSpot.KEY) TPSpot.told(); }); }

// ── Profile panel (v2.2.0, items 11+12) ──
// The owner: clicking the profile at top right should open "a smooth but
// quick expanding pill containing a tighter version of the settings
// page". v2.37.0 (the owner's testing notes, 22 Dec 2026) reshapes the
// contents: the profile head IS the button — avatar + username +
// description as ONE link to the My Profile page (profile.html),
// replacing the separate Edit profile and Profile & stats rows;
// a ⚙️ Settings row sits under it (for guests too — they had no
// Settings route in the panel before); the per-tracker switches
// have moved to the My Profile page; and a 🎵 Game music section
// stands on EVERY page (the master music switch, labelled so
// nobody expects music on the homepage) — on the two game pages
// the page's own hook adds the current track and the way to
// Settings beneath the switch. Then Theme, Language (their own
// sections, unchanged) and the account actions. The panel is an
// overlay anchored under the chip — it never touches the page
// layout (no-snapping rule) — and closes on outside click, Esc,
// or a second click on the chip. As its content grows the panel
// caps and scrolls internally (app.css, v2.37.0).
let profilePanelOpen = false;
let profilePanelWired = false;
function rrgEnsureProfilePanel(){
  let panel = $("profilePanelPop");
  if (panel) return panel;
  panel = document.createElement("div");
  panel.id = "profilePanelPop";
  panel.className = "pp-panel";
  panel.setAttribute("role", "dialog");
  // v2.5.7 (audit D17): Origin's label, adopted — the panel is the
  // profile AND the mini settings on both sides now.
  panel.setAttribute("aria-label", rrgT("panel.title"));
  document.body.appendChild(panel);
  if (!profilePanelWired){
    profilePanelWired = true;
    panel.addEventListener("click", function(ev){
      const t = ev.target;
      if (!t || !t.closest) return;
      if (t.closest("#ppPhotoBtn")){ rrgCloseProfilePanel(); TPCharacter.open({ from: $("profileChipBtn") }); return; }
      const switchRow = t.closest("[data-switch-slot]");
      if (switchRow){
        rrgCloseProfilePanel();
        RRG.switchAccount(parseInt(switchRow.getAttribute("data-switch-slot"), 10));
        return;
      }
      if (t.closest("#ppSignOutBtn")){
        rrgCloseProfilePanel();
        RRG.signOut().then(function(){ rrgGo("index.html"); });
        return;
      }
      if (t.closest("#ppGuestLeaveBtn") || t.closest("#ppGuestSigninBtn")){
        // v2.37.0 (the owner's testing notes, 22 Dec 2026): the
        // guest's Sign in / create account button has the SAME
        // effect as Leave guest mode — the guest state exits
        // and the sign-in screen is what answers. (As a plain
        // link it used to land on index.html with the guest
        // profile still stored, and the induction page simply
        // forwarded the guest straight back in.)
        rrgCloseProfilePanel();
        RRG.leaveGuest().then(function(){ rrgGo("index.html"); });
        return;
      }
    });
    panel.addEventListener("change", function(ev){
      const t = ev.target;
      if (!t) return;
      // v2.37.0: the tracker switches live on the My Profile
      // page now (their change wiring moved with them); the
      // panel's one switch is the Game music master. It writes
      // the real pref, and on a game page the page's hook
      // applies it to the live engine at once.
      if (t.id === "ppSfxEnabled" && window.TPSfx){
        TPSound.set({ sfx: t.checked });
        if (t.checked) TPSfx.play("toggleOn");
      }
      if (t.id === "ppMusicEnabled" && window.TPSound) TPSound.set({ music: t.checked });
      if (t.id === "ppVoiceEnabled" && window.TPSound) TPSound.set({ voice: t.checked });
    });
    document.addEventListener("pointerdown", function(ev){
      if (!profilePanelOpen) return;
      const panelEl = $("profilePanelPop");
      const chip = $("profileChipBtn");
      if (panelEl && panelEl.contains(ev.target)) return;
      if (chip && chip.contains(ev.target)) return;
      rrgCloseProfilePanel();
    });
    document.addEventListener("keydown", function(ev){
      if (ev.key === "Escape" && profilePanelOpen) rrgCloseProfilePanel();
    });
  }
  return panel;
}
function renderProfilePanel(){
  const panel = rrgEnsureProfilePanel();
  const idn = RRG.identity() || rrgCachedIdentity();
  if (!idn){ panel.innerHTML = ""; return; }
  let html =
    // v2.37.0 (the owner's testing notes, 22 Dec 2026): the head IS
    // the button — avatar + username + description as ONE link
    // to the My Profile page, replacing the separate Edit
    // profile and Profile & stats rows. The head's own classes
    // ride along, so the avatar and name paint exactly where
    // they always have; .pp-identity adds the link's manners.
    // v2.330.0 (the owner, 25 Dec 2026): the picture is a button of its own, for a quick change of character
    '<div class="pp-head"><button type="button" class="pp-photo" id="ppPhotoBtn" aria-haspopup="dialog" aria-label="' + escapeHTML(rrgT("panel.photo", { name: avatarName(avatarById(idn.avatarId) || avatarById(DEFAULT_AVATAR_ID)) })) + '">' + avatarHTML(idn) + '<span class="pen" aria-hidden="true">' + RRG.ic("pencil") + '</span></button>' +
    '<a class="pp-identity" href="profile.html">' +
      '<span class="pp-head-main"><b>' + escapeHTML(idn.name || (idn.guest ? rrgT("shell.guest") : rrgT("shell.player"))) + "</b>" +
      '<span class="desc-line">' + escapeHTML(idn.description || rrgT("common.noDesc")) + "</span></span>" +
      '<span class="pp-identity-arrow" aria-hidden="true"><span class="tp-ic tp-ic-right" aria-hidden="true"></span></span></a></div>' +
    // v2.37.0: a Settings row of its own, for guests too (the
    // Account section's All settings row is retired — same
    // destination, and this is the button the owner asked for).
    // v2.279.0 (the owner): My house "accessible in various parts of the UI", with what is in the purse
    '<a class="pp-action pp-house" href="house.html">' + rrgLabel("panel.house") + (window.TPShells ? '<span class="sh-count">' + TPShells.icon() + '<b data-shells-count>' + TPShells.fmt(TPShells.have()) + '</b></span>' : "") + '</a>' +
    '<a class="pp-action" href="settings.html">' + rrgLabel("panel.settings") + '</a>' +
    // v2.431.0: the door to the admin area, for admins only (desk.js; what they may do there, the database's rules decide)
    (window.TPDesk && TPDesk.role() ? '<a class="pp-action pp-admin" href="admin.html">' + rrgLabel("panel.admin") + '</a>' : "");
  // v2.75.0: the online status picker (status.js), signed-in only —
  // a guest has no friends to be seen by.
  if (!idn.guest && RRG.user && window.TPStatus){
    html += '<div class="pp-section"><div class="pp-section-title">' + rrgLabel("status.section") + '</div>' +
      TPStatus.pickerHTML(rrgMyStatusNow(), { at: "panel", lang: langPref() }) + "</div>";
  }
  html += '<div class="pp-section"><div class="pp-section-title">' + rrgLabel("theme.section") + '</div>' +
    '<div class="pp-theme">' + themeSegHTML() + "</div></div>";
  html += '<div class="pp-section"><div class="pp-section-title">' + rrgLabel("lang.section") + '</div>' +
    '<div class="pp-lang">' + langSegHTML() + "</div></div>";
  // v2.37.0 (the owner's testing notes): the Game music switch is
  // in the panel AT ALL TIMES, on every page — it is the
  // master music pref wearing its game-only label, so nobody
  // expects music on the hub pages themselves. On the two
  // game pages the page's hook adds the current track and the
  // way to Settings beneath the switch. (Until this release
  // the block stood on the Fast & Victorious page only — its
  // gate read page === "game", so Stamp's copy of the hook
  // never rendered at all; the hook's presence is the gate
  // now, and both game pages qualify.)
  html += '<div class="pp-section"><div class="pp-section-title">' + rrgLabel("panel.gameMusic") + '</div>' +
    '<label class="switch-row pp-switch"><input type="checkbox" id="ppMusicEnabled"' + (musicPrefEnabled() ? " checked" : "") + '> ' + rrgT("set.musicOnOff") + '</label>' +
    (typeof window.__rrgPanelMusicHTML === "function" ? window.__rrgPanelMusicHTML() : "") +
    // v2.50.0: sound effects, separate from music (sfx.js).
    (window.TPSfx ? '<label class="switch-row pp-switch"><input type="checkbox" id="ppSfxEnabled" data-sfx-quiet' + (TPSfx.enabled() ? " checked" : "") + '> ' + rrgT("set.sfxOnOff") + '</label>' +
      // Dec 30, 2026: the people's voices, a switch of their own
      '<label class="switch-row pp-switch"><input type="checkbox" id="ppVoiceEnabled"' + (TPSfx.voices() ? " checked" : "") + '> ' + rrgT("set.voiceOnOff") + '</label>' : "") +
  "</div>";
  html += '<div class="pp-section"><div class="pp-section-title">' + rrgLabel("panel.account") + '</div>';
  if (idn.guest){
    html += '<p class="note" style="margin:0 0 8px;">' + rrgT("panel.guestNote") + '</p>' +
      '<button type="button" class="pp-action" id="ppGuestSigninBtn">' + rrgLabel("panel.signin") + '</button>' +
      '<button type="button" class="pp-action" id="ppGuestLeaveBtn">' + rrgT("panel.leaveGuest") + '</button>';
  } else {
    // v2.73.1: the account controls have their own page
    // (account.html); its rows land on the matching section.
    html += '<a class="pp-action" href="account.html">' + rrgLabel("panel.accountPage") + '</a>' +
      '<a class="pp-action" href="account.html#accounts">' + rrgLabel("panel.addSwitch") + '</a>' +
      '<button type="button" class="pp-action" id="ppSignOutBtn">' + rrgLabel("panel.signout") + '</button>';
    // v2.13.0: the other accounts on this device, one tap to
    // switch — shown only when there ARE others (minimalism rule).
    RRG.accountsList().filter(function(e){ return e.slot !== (RRG._slot || 0); })
      .forEach(function(e){ html += rrgAccountRowHTML(e); });
  }
  html += "</div>";
  panel.innerHTML = html;
  if (window.TPShells) TPShells.repaint();   // today's gift, while it waits
  themeSyncControls();
  langSyncControls();
}
// v2.75.0: the player's own status for display — the account's
// choice once read, this device's cached copy until then; the
// chip shows Away while this page is idle on Available.
function rrgMyStatusNow(){
  if (!window.TPStatus || !RRG.user) return null;
  return TPStatus.mine() || TPStatus.cacheGet(RRG.user.uid) || "available";
}
function rrgMyStatusShown(){
  const st = rrgMyStatusNow();
  if (!st) return null;
  return (st === "available" && TPStatus.idle()) ? "away" : st;
}
function rrgChipAvatarHTML(avatarId){
  const st = rrgMyStatusShown();
  const rec = { avatarId: avatarId, look: (RRG.identity() || rrgCachedIdentity() || {}).look };
  return avatarPresenceHTML(rec, st || null, "me", st ? TPStatus.selfDoing() : "");   // without a word on it yet: the same picture, and the dot comes to it
}
function rrgPaintChipDot(){
  const st = rrgMyStatusShown();
  if (!st) return;
  const label = TPStatus.seenLabel(st, langPref(), TPStatus.selfDoing());
  document.querySelectorAll("#profileChipBtn .pdot, #profileAvatar .pdot").forEach(function(dot){
    TPStatus.paintDot(dot, st, "me");
    dot.setAttribute("aria-label", label); dot.setAttribute("title", label);
  });
}
if (window.TPStatus) TPStatus.onChange(rrgPaintChipDot);
// One place saves a choice, whichever line opened the menu.
if (window.TPStatus && TPStatus.onPick) TPStatus.onPick(function(st){
  if (RRG.setOnlineStatus(st) && typeof window.__rrgStatusSaved === "function") window.__rrgStatusSaved(st);
});
// v2.75.0: the status line for any page that wants one (Settings, Account
// and Profile: window.TPStatusPicker.mount(el, "account")). Drawn again only
// for another language or person; a new choice is painted into it
// (TPStatus.syncPickers). Switched off until someone is signed in.
window.TPStatusPicker = {
  mount: function(el, at){
    if (!el || !window.TPStatus) return;
    let sig = "";
    const draw = function(){
      const signedIn = !!RRG.user;
      const cur = rrgMyStatusNow() || "available";
      const next = (signedIn ? 1 : 0) + "|" + langPref();
      if (next === sig) return TPStatus.syncPickers(cur, el);
      sig = next;
      el.innerHTML = TPStatus.pickerHTML(cur, { at: at, lang: langPref(), disabled: !signedIn });
    };
    draw();
    RRG.onChange(draw);
    TPStatus.onChange(draw);
  }
};
// ── Friends online (v2.79.0 — the owner, 23 Dec 2026: a "Friends
// Online" section "to encourage users to get started on studying
// together with mates through ease of visibility") ──
// One place since v2.307.0 (the owner: "we don't show this too"): the small
// count beside the player's picture in the top bar, which opens the list
// from any hub page, Home too. Only friends whose status reads
// as not offline (RRG.statusOf, status.js) are listed, so a friend on
// Appear offline never shows; Away and Busy show in their colours.
// Tapping a friend opens their profile card, which carries Invite
// to a game. Reads only what the friend listeners already hold, so
// no database rule changes.
const FO_ORDER = { available: 0, busy: 1, away: 2 };
RRG.onlineFriends = function(){
  if (!RRG.user) return [];
  return Object.keys(RRG.friends || {}).map(function(fuid){
    const info = RRG.friendInfo[fuid] || {};
    const entry = RRG.friends[fuid] || {};
    return { fuid: fuid, info: info, name: info.name || entry.name || rrgT("shell.player"), st: RRG.statusOf(info), doing: RRG.doingOf(info) };
  }).filter(function(f){ return f.st !== "offline"; }).sort(function(a, b){
    if (FO_ORDER[a.st] !== FO_ORDER[b.st]) return FO_ORDER[a.st] - FO_ORDER[b.st];
    return a.name.localeCompare(b.name);
  });
};
// One friend, as a button: picture with its dot, name, status.
function rrgFoItemHTML(f){
  return '<button type="button" class="fo-item" data-fo-uid="' + escapeHTML(f.fuid) + '">' +
    avatarPresenceHTML(f.info, f.st, f.fuid, f.doing) +
    '<span class="fo-text"><b class="fo-name" title="' + escapeHTML(f.name) + '">' + escapeHTML(f.name) + '</b>' +
    '<span class="fo-st fo-st-' + f.st + '">' + escapeHTML(TPStatus.seenLabel(f.st, langPref(), f.doing)) + "</span></span></button>";
}
// The list's body. Empty states point to the Friends page.
RRG.friendsOnlineHTML = function(){
  if (!RRG.user || !window.TPStatus) return "";
  const list = RRG.onlineFriends();
  if (list.length) return '<div class="fo-list">' + list.map(rrgFoItemHTML).join("") + "</div>";
  const hasFriends = Object.keys(RRG.friends || {}).length > 0;
  return '<p class="note fo-empty">' + rrgT(hasFriends ? "fo.none" : "fo.noFriends") + "</p>" +
    '<a class="fo-cta" href="friends.html">' + rrgLabel(hasFriends ? "fo.invite" : "fo.addFriend") + "</a>";
};
// The top-bar count: hidden when nobody is online (a control that
// doesn't apply is hidden), up to three small pictures and the count.
// v2.219.0: wherever a game's music plays there is a way to stop it in one tap.
// The lobby's bar and the round have their own button; on every other screen
// (a game's first page, choosing verses, the results) this one stands in the
// top bar. Each game tells it: RRG.musicTop(does music belong to this screen).
// v2.428.0: every speaker is all sound, and a press opens the panel's switches
// beside it (sound.js): one state (TPSound, sfx.js), drawn by RRG.soundPaint.
const rrgMusicTop = { on: false, wait: null };
function rrgMusicTopShown(){
  return rrgMusicTop.on && !["mpMuteBtn", "roundMuteBtn", "impMuteBtn"].some(function(id){
    const b = $(id); return !!b && b.getClientRects().length > 0;
  });
}
function rrgMusicTopHTML(){
  if (!window.TPSfx && !rrgMusicTop.on) return "";
  const off = !!window.TPSound && !TPSound.on(), says = "sound." + (off ? "btnOff" : "btn");
  return '<button type="button" class="tb-music lv3-ic ' + (off ? "lv3-ic-mute" : "lv3-ic-sound") + '" id="tbMusicBtn" data-sound-open aria-haspopup="dialog" aria-expanded="false" aria-label="' + escapeHTML(rrgT(says)) +
    '" title="' + escapeHTML(rrgT(says)) + '"' + (rrgMusicTopShown() ? "" : " hidden") + '></button>';
}
// once a picture, right before it is drawn: asked in the middle of a room's news it had the browser lay out the whole page each time, a quarter of a second on a slow laptop (2 Jan 2027)
function rrgMusicTopPaint(){
  if (!rrgMusicTop.due) rrgMusicTop.due = requestAnimationFrame(function(){
    rrgMusicTop.due = 0; const b = $("tbMusicBtn"); if (!b) return;
    const hide = !rrgMusicTopShown();
    if (b.hidden !== hide) b.hidden = hide;
  });
}
// Every speaker on the page and the panel's switches, as the sound stands now.
RRG.soundPaint = function(){
  if (!window.TPSound) return;
  const off = !TPSound.on(), key = "sound." + (off ? "btnOff" : "btn"), says = rrgT(key);
  ["tbMusicBtn", "mpMuteBtn", "roundMuteBtn", "impMuteBtn"].forEach(function(id){
    const b = $(id); if (!b) return;
    b.classList.toggle("lv3-ic-mute", off); b.classList.toggle("lv3-ic-sound", !off);
    // it names the window that a press opens, and says when all is off
    if (b.getAttribute("aria-label") !== says) b.setAttribute("aria-label", says);
    if (b.title && b.title !== says) b.title = says;
    if (b.hasAttribute("data-i18n-aria")) b.setAttribute("data-i18n-aria", key);
  });
  rrgMusicTopPaint();
  const m = $("ppMusicEnabled"), s = $("ppSfxEnabled"), o = $("ppVoiceEnabled"), row = document.querySelector("#profilePanelPop .pp-music-row");
  if (m && m.checked !== TPSound.music()) m.checked = TPSound.music();
  if (s && s.checked !== TPSound.sfx()) s.checked = TPSound.sfx();
  if (o && o.checked !== TPSound.voice()) o.checked = TPSound.voice();
  if (row && window.__rrgPanelMusicName) row.firstElementChild.textContent = window.__rrgPanelMusicName();
};
document.addEventListener("tp-sound-change", RRG.soundPaint);
RRG.musicTop = function(on){
  rrgMusicTop.on = !!on;
  rrgMusicTopPaint();
  // the screen may still be changing hands: look once more when it has
  if (!rrgMusicTop.wait) rrgMusicTop.wait = setTimeout(function(){ rrgMusicTop.wait = null; rrgMusicTopPaint(); }, 220);
};
function rrgFriendsOnlineBtnHTML(){
  if (!RRG.user || !window.TPStatus) return "";
  const list = RRG.onlineFriends();
  if (!list.length) return "";
  const faces = list.slice(0, 3).map(function(f){ return '<span class="tbf-face">' + avatarHTML(f.info) + "</span>"; }).join("");
  return '<button type="button" class="tb-friends" id="tbFriendsBtn" aria-haspopup="dialog" aria-expanded="false" aria-label="' +
    escapeHTML(rrgT("fo.btnLabel", { n: list.length })) + '" title="' + escapeHTML(rrgT("fo.btnLabel", { n: list.length })) + '">' +
    '<span class="tbf-faces" aria-hidden="true">' + faces + '</span><span class="tbf-dot" aria-hidden="true"></span>' +
    '<span class="tbf-count" aria-hidden="true">' + list.length + "</span></button>";
}
let rrgFoOpen = false;
function rrgFriendsOnlinePop(){
  let pop = $("friendsOnlinePop");
  if (pop) return pop;
  pop = document.createElement("div");
  pop.id = "friendsOnlinePop";
  pop.className = "pp-panel fo-pop";
  pop.setAttribute("role", "dialog");
  pop.setAttribute("aria-label", rrgT("fo.title"));
  document.body.appendChild(pop);
  return pop;
}
function rrgRenderFriendsOnline(){
  const pop = rrgFriendsOnlinePop();
  const n = RRG.onlineFriends().length;
  pop.setAttribute("aria-label", rrgT("fo.title"));
  pop.innerHTML = '<div class="pp-section-title fo-pop-title">' + rrgLabel("fo.title") + (n ? " · " + n : "") + "</div>" +
    RRG.friendsOnlineHTML() +
    (n ? '<a class="pp-action fo-all" href="friends.html">' + rrgLabel("fo.all") + "</a>" : "");
}
function rrgOpenFriendsOnline(){
  if (profilePanelOpen) rrgCloseProfilePanel();
  const pop = rrgFriendsOnlinePop();
  rrgRenderFriendsOnline();
  rrgFoOpen = true;
  pop.classList.remove("pp-open"); void pop.offsetWidth; pop.classList.add("pp-open");
  const b = $("tbFriendsBtn"); if (b) b.setAttribute("aria-expanded", "true");
}
function rrgCloseFriendsOnline(){
  rrgFoOpen = false;
  const pop = $("friendsOnlinePop"); if (pop) pop.classList.remove("pp-open");
  const b = $("tbFriendsBtn"); if (b) b.setAttribute("aria-expanded", "false");
}
function rrgToggleFriendsOnline(){ if (rrgFoOpen) rrgCloseFriendsOnline(); else rrgOpenFriendsOnline(); }
RRG.closeFriendsOnline = rrgCloseFriendsOnline;
RRG.closeProfilePanel = function(){ if (profilePanelOpen) rrgCloseProfilePanel(); };
document.addEventListener("click", function(ev){
  const t = ev.target;
  if (!t || !t.closest) return;
  const item = t.closest("[data-fo-uid]");
  if (item){
    rrgCloseFriendsOnline();
    RRG.openFriendProfile(item.getAttribute("data-fo-uid"));
  }
});
document.addEventListener("pointerdown", function(ev){
  if (!rrgFoOpen) return;
  const pop = $("friendsOnlinePop"), b = $("tbFriendsBtn");
  if ((pop && pop.contains(ev.target)) || (b && b.contains(ev.target))) return;
  rrgCloseFriendsOnline();
});
document.addEventListener("keydown", function(ev){ if (ev.key === "Escape" && rrgFoOpen) rrgCloseFriendsOnline(); });
function rrgOpenProfilePanel(){
  if (rrgFoOpen) rrgCloseFriendsOnline();
  const panel = rrgEnsureProfilePanel();
  renderProfilePanel();
  if (window.TPCharacter) TPCharacter.warm();
  profilePanelOpen = true;
  // Force a reflow so the opening transition always runs from the
  // closed state (fade + slight rise — never a snap).
  panel.classList.remove("pp-open");
  void panel.offsetWidth;
  panel.classList.add("pp-open");
  const chip = $("profileChipBtn");
  if (chip) chip.setAttribute("aria-expanded", "true");
}
function rrgCloseProfilePanel(){
  const panel = $("profilePanelPop");
  profilePanelOpen = false;
  if (panel) panel.classList.remove("pp-open");
  const chip = $("profileChipBtn");
  if (chip) chip.setAttribute("aria-expanded", "false");
}
function rrgToggleProfilePanel(){
  if (profilePanelOpen) rrgCloseProfilePanel();
  else rrgOpenProfilePanel();
}

// ── 13 Pages background: animated halftone dot wave ──
// The shared Project background pattern, first built for the reading
// page (13pages-test v2.7.6) and adopted here for the hub pages in
// v2.1.0: a fixed canvas behind everything paints a grid of pale
// Muse-blue dots that RIDE a slow travelling wave — each dot drifts
// from its grid point (up to 0.18× the grid spacing vertically, half
// that sideways) while its size and opacity follow the same wave
// phase, so crests swell, brighten and move diagonally across the
// field — the web equivalent of the After Effects CC Ball Action /
// Trapcode Form look the owner likes — a whisper behind the page, never a
// screensaver. (Wave motion added in v2.1.1, matching 13pages-test
// v2.7.7.) True parallax added in v2.2.2 (the owner: "Make dot matrix true
// parallax and not move regardless of scroll state"): the canvas
// itself stays exactly as stabilised — fixed, large-viewport sized,
// resize-guarded — while the drawn field drifts at 0.15× the scroll
// distance, lerped toward the target each frame so it glides and
// never jumps; the offset wraps modulo the grid spacing, so no gap
// can open at the edges and the density is identical at any scroll
// position. prefers-reduced-motion gets one static frame with no
// parallax at all. Manners: density is capped, the loop pauses when
// the tab is hidden, and the canvas is fixed with
// pointer-events:none, so it can never move or block
// content. Scroll stability (v2.1.1, the owner's Fold8 twitch): the canvas
// CSS height is 100lvh and the resize handler ignores height-only
// changes of ≤120 px (mobile URL-bar jitter) — the grid rebuilds only
// on a width change or a genuine large height change, so scrolling
// never repaints the field at a new size. Runs once per page, however
// often renderShell fires.
let rrgBgStarted = false;
function initProjectBackground(){
  if (rrgBgStarted) return;
  const canvas = document.getElementById("projBg");
  if (!canvas || typeof canvas.getContext !== "function") return;
  let ctx;
  try { ctx = canvas.getContext("2d"); } catch (e) { return; }
  if (!ctx) return;
  rrgBgStarted = true;

  const mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  let W = 0, H = 0, dots = [];
  let builtW = 0, builtH = 0, spacing = 24, ampY = 0, ampX = 0;
  let raf = null, running = false, startT = 0, lastDraw = -100, lastFrame = 0, tired = 0;

  /* True parallax (v2.2.2): the field drifts at PARALLAX × the scroll
     distance. parCur lerps toward that target every animation frame,
     so the field glides — it never jumps, and when scrolling stops it
     settles the last few pixels gently. The drawn offset wraps modulo
     the grid spacing (see draw()), so the drift is seamless. */
  const PARALLAX = 0.15, PAR_LERP = 0.12;
  let parCur = 0;
  /* v2.207.0: asked for only when the page was scrolled. Sixty times a second
     it made the browser lay out the whole page, in a race too. */
  let scrolled = true, scrollY = 0;
  window.addEventListener("scroll", function(){ scrolled = true; }, { passive: true });
  function scrollPos(){ if (scrolled){ scrolled = false; scrollY = scrollNow(); } return scrollY; }
  function scrollNow(){
    const y = window.scrollY || window.pageYOffset || 0;
    if (y) return y;
    const de = document.documentElement;
    return de ? (de.scrollTop || 0) : 0;
  }

  function reduced(){ return !!(mq && mq.matches); }
  function isDark(){ return document.documentElement.getAttribute("data-theme") === "dark"; }

  function build(){
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth || 0;
    H = window.innerHeight || 0;
    builtW = W; builtH = H;
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    /* Spacing grows with viewport area so the dot count stays under ~4,200. */
    spacing = Math.max(24, Math.ceil(Math.sqrt((W * H) / 4200)));
    /* Wave amplitudes scale with the grid: a dot never drifts more than
       0.18× the spacing vertically, 0.09× sideways — motion, not migration. */
    ampY = spacing * 0.18;
    ampX = spacing * 0.09;
    dots = [];
    const cx = W / 2;
    /* Rows start one spacing ABOVE the viewport: the parallax offset
       (always < one spacing, wrapped) shifts the whole field up, and
       the extra row keeps the top edge covered at any offset. */
    for (let y = -spacing / 2; y < H + spacing; y += spacing) {
      for (let x = spacing / 2; x < W + spacing; x += spacing) {
        /* Faintest behind the central content column, stronger to the edges. */
        const edge = Math.min(1, Math.abs(x - cx) / (W * 0.40));
        const s = 0.35 + 0.65 * Math.pow(edge, 1.5);
        dots.push({ x: x, y: y, s: s });
      }
    }
  }

  function draw(t){
    ctx.clearRect(0, 0, W, H);
    /* Parallax shift for this frame: parCur wrapped into [0, spacing).
       Reduced motion never parallaxes — its single frame is the plain
       settled wave. */
    const parOff = reduced() ? 0 : (((parCur % spacing) + spacing) % spacing);
    const rgb = isDark() ? "76,154,255" : "0,100,209"; /* #4C9AFF dark / #0064D1 light */
    const shades = [];   /* v2.453.0: dots of one shade in one go, a quarter of the work */
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      /* One travelling wave, sampled at three phases. Size and opacity
         follow the combined phase (as they always have — crests are the
         big, bright dots), and now the dot's POSITION rides the wave
         too: vertical drift from the diagonal + x phases (in phase with
         the brightening, so a crest visibly lifts as it passes), plus a
         gentler sideways sway phase-shifted off the y phase. */
      const phA = d.x * 0.011 - t * 0.00042;
      const phB = d.y * 0.013 + t * 0.00031;
      const phD = (d.x + d.y) * 0.005 - t * 0.00021;
      const sA = Math.sin(phA), sB = Math.sin(phB), sD = Math.sin(phD);
      const n = (sA + sB + sD + 3) / 6;         /* 0..1 */
      const a = (0.04 + n * 0.09) * d.s;        /* alpha ~0.04–0.13 before the column fade */
      if (a <= 0.004) continue;
      const dy = ampY * (0.55 * sD + 0.45 * sA);   /* |dy| ≤ ampY = 0.18 × spacing */
      const dx = ampX * Math.sin(phB + 1.3);       /* |dx| ≤ ampX = 0.09 × spacing */
      const k = Math.round(a * 250);
      (shades[k] || (shades[k] = [])).push(d.x + dx, d.y + dy - parOff, 0.7 + n * 1.5);
    }
    shades.forEach(function(p, k){
      ctx.fillStyle = "rgba(" + rgb + "," + k / 250 + ")";
      for (let i = 0; i < p.length; i += 3){ ctx.beginPath(); ctx.arc(p[i], p[i + 1], p[i + 2], 0, 6.2831853); ctx.fill(); }   /* one by one: hundreds in one path stopped the whole page wherever the graphics chip draws them */
    });
  }

  function frame(now){
    if (!running) return;
    if (!startT) startT = now;
    /* v2.453.0: with a window open over the page (soft.js marks it) the dots rest where they are. Nobody sees
       them through the blur, but every move made the browser blur the whole screen again, and the colour under
       the mouse stuttered (the owner, on Reviews). They go on from the same place. */
    if (document.documentElement.classList.contains("is-veiled")){ startT += now - (lastFrame || now); lastFrame = now; raf = TPRest.next(frame); return; }
    /* Glide the parallax offset toward its target every frame (the
       draw itself stays throttled to ~30 fps below). */
    const to = scrollPos() * PARALLAX; parCur += (to - parCur) * PAR_LERP;
    const glides = Math.abs(to - parCur) > 0.05; if (!glides) parCur = to;
    /* v2.207.0: when frames come slowly the page has better things to draw */
    if (TPRest.late(raf)) tired = Math.min(20, tired + 1); else if (tired) tired -= 0.25;
    lastFrame = now;
    if (now - lastDraw >= (tired >= 5 ? 250 : 33)) { draw(now - startT); lastDraw = now; } /* ~30 fps is plenty while it glides */
    raf = TPRest.next(frame, glides);      // and twelve while only the wave moves, a pixel a second (rest.js)
  }
  function start(){
    if (running || reduced()) return;
    running = true;
    raf = TPRest.next(frame, true);
  }
  function stop(){
    running = false;
    TPRest.stop(raf);
    raf = null;
  }
  function fadeIn(){
    window.requestAnimationFrame(function(){ canvas.classList.add("proj-bg-on"); });
  }
  function still(){
    stop();
    draw(1400); /* one settled frame of the wave */
    fadeIn();
  }

  let resizeTimer = null;
  window.addEventListener("resize", function(){
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function(){
      /* Scroll-twitch guard (v2.1.1): on mobile the URL bar showing and
         hiding changes innerHeight by well under 120 px on every scroll
         direction change — rebuilding then repaints the whole field at a
         new size mid-scroll, which reads as a twitch. Ignore height-only
         jitter; rebuild only on a width change or a genuine large height
         change (rotation, fold/unfold, window resize). */
      const nw = window.innerWidth || 0, nh = window.innerHeight || 0;
      if (document.documentElement.classList.contains("kb-open")) return;   // the keyboard, not the screen (keyboard.js)
      if (nw === builtW && Math.abs(nh - builtH) <= 120) return;
      build();
      if (reduced()) draw(1400);
    }, 250);
  }, { passive: true });

  document.addEventListener("visibilitychange", function(){
    if (document.hidden) stop();
    else if (!reduced()) start();
  });

  if (mq) {
    const onMqChange = function(){ if (reduced()) still(); else start(); };
    if (typeof mq.addEventListener === "function") mq.addEventListener("change", onMqChange);
    else if (typeof mq.addListener === "function") mq.addListener(onMqChange);
  }

  /* Follow light/dark theme switches (a still frame must be repainted). */
  if (window.MutationObserver) {
    new MutationObserver(function(){
      if (reduced()) draw(1400);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }

  build();
  if (reduced()) {
    still();
  } else {
    draw(0);
    fadeIn();
    start();
  }
}

// ── Press-and-hold (v2.22.3) ──
// A small shared helper carrying the v2.17.0 achievement
// popover's hold mechanics EXACTLY, generalised to any
// element a page registers: a press held for 450 ms fires;
// a press that moves more than 10 px is a scroll and
// cancels; a press lifted early is a tap and cancels; the
// click that follows a fired hold is swallowed ONCE (capture
// phase, so the element's own click handler never sees it);
// and the context menu is suppressed on registered elements,
// so a touch hold never summons the native menu or — with
// the page's -webkit-touch-callout CSS — the iOS callout.
// One difference from the popover, deliberate: the popover
// arms only for touch/pen because the mouse has hover there;
// a hold-opened MENU has no hover equivalent, so this helper
// arms for every pointer type (a mouse hold is the owner's
// "click-and-hold" on desktop; right-click and the ⋯ button
// remain the other two ways in).
const RRG_HOLD_MS = 450;
const rrgHoldSubs = [];
let rrgHoldPress = null, rrgHoldFiredAt = 0, rrgHoldFiredEl = null, rrgHoldWired = false;
RRG.onPressHold = function(selector, fn){
  rrgHoldSubs.push({ selector: selector, fn: fn });
  rrgWirePressHold();
};
function rrgHoldMatch(target){
  if (!target || !target.closest) return null;
  for (let i = 0; i < rrgHoldSubs.length; i++){
    const el = target.closest(rrgHoldSubs[i].selector);
    if (el) return { sub: rrgHoldSubs[i], el: el };
  }
  return null;
}
function rrgHoldCancel(){
  if (rrgHoldPress){ clearTimeout(rrgHoldPress.timer); rrgHoldPress = null; }
}
function rrgWirePressHold(){
  if (rrgHoldWired) return;
  rrgHoldWired = true;
  document.addEventListener("pointerdown", function(ev){
    const m = rrgHoldMatch(ev.target);
    rrgHoldCancel();
    if (!m) return;
    const press = { sub: m.sub, el: m.el, x: ev.clientX, y: ev.clientY, timer: null };
    press.timer = setTimeout(function(){
      if (rrgHoldPress !== press) return;
      rrgHoldPress = null;
      rrgHoldFiredAt = Date.now();
      rrgHoldFiredEl = press.el;
      try { press.sub.fn(press.el); } catch(e){}
    }, RRG_HOLD_MS);
    rrgHoldPress = press;
  });
  document.addEventListener("pointermove", function(ev){
    if (!rrgHoldPress) return;
    if (Math.abs(ev.clientX - rrgHoldPress.x) > 10 || Math.abs(ev.clientY - rrgHoldPress.y) > 10) rrgHoldCancel();
  });
  document.addEventListener("pointerup", rrgHoldCancel);
  document.addEventListener("pointercancel", rrgHoldCancel);
  // A hold must not summon the long-press context menu (the
  // iOS callout is off in the registering page's CSS).
  document.addEventListener("contextmenu", function(ev){
    if (rrgHoldMatch(ev.target)) ev.preventDefault();
  });
  // The click that follows a fired hold is swallowed once,
  // in the capture phase, before the element's own handlers.
  document.addEventListener("click", function(ev){
    if (!rrgHoldFiredAt || Date.now() - rrgHoldFiredAt >= 600) return;
    const el = rrgHoldFiredEl;
    rrgHoldFiredAt = 0;
    rrgHoldFiredEl = null;
    if (el && ev.target && ev.target.closest && (ev.target === el || el.contains(ev.target))){
      ev.preventDefault();
      ev.stopPropagation();
    }
  }, true);
}

// ── Friend profile modal (v2.18.4; LIFTED into shared code
// in v2.22.3 — the owner approved the Messages conversation menu
// on 19 Dec 2026, whose 👤 View profile must open the SAME
// modal Home's friends list opens; one implementation in
// app-common.js, so a fix lands for both pages at once,
// forever — the shared-UI consistency rule) ──
// The owner (19 Dec 2026, v2.18.4): the old inline card blended
// into the page — "would be good for the view profile
// button to have clearer distinction between the new
// information being shown to me regarding their profile and
// what was on the page before I clicked that button. should
// we do a popup modal?" Muse recommended the game title
// cards' overlay language; the owner approved ("do as
// recommended"). So the friend profile is a MODAL: a
// separate overlay element that SHARES the v2.10.0 title
// cards' classes — .tc-backdrop over the page, a .tc-card,
// the .tc-close ✕, the .tc-play pill for its actions — while
// the game-card element itself (#gameCard, above) is
// untouched. Only two new classes exist, both in app.css:
// .fp-body (the card's scrolling region — the title card
// never scrolls by design, a profile must) and .fp-send
// (the Send button's top margin). The owner's own Home profile
// is unchanged; this is only the FRIEND view.
// The element is created on first use (the game cards'
// rrgGameCardEl pattern), so pages that never open a
// profile never carry it. Dismissal is the title cards'
// set: ✕, a press on the backdrop outside the card, Esc.
// The v2.17.0 achievement popover rides ABOVE the card
// (.ach-pop z-index 1450 over the backdrop's 1400), so a
// friend's tiles keep their hover / press-and-hold popovers
// inside the modal — and the popover outranks the modal:
// while one is open, Esc and a backdrop press close the
// POPOVER only. The two guards in rrgFpWire listen on
// window in the capture phase for exactly that reason:
// app-common's popover handlers sit on document (bubble for
// Esc, capture for the outside press), so a window-capture
// listener always reads the popover's state as the gesture
// begins, before the popover's own handler can change it.
// Opening state (all caller-set, via RRG.openFriendProfile):
//   uid      — whose profile is open ("" = closed).
//   fallback — { name, avatarId, online } for a person whose
//              friendInfo hydration doesn't exist (a Messages
//              conversation partner who is no longer a
//              friend); friendInfo always wins where present.
//   actions  — true (default), false, or a function(uid) —
//              whether the 💬/🎮 action pills render. Home
//              never restricts them (its modal only opens
//              for friends); Messages suppresses them for an
//              ex-friend, whose card is a look, not a door.
//   valid    — function(uid): may this profile stay open?
//              Default (Home's v2.18.4 semantics): the
//              person is still in my friends list — a friend
//              who leaves the list closes the modal.
//              Messages widens it to an existing conversation.
const rrgFp = {
  uid: "", inviteUid: "", fallback: null, actions: true,
  valid: null, html: "", timer: null, returnEl: null,
  code: "", blockAsk: 0, blockErr: "", blockBusy: false   // v2.400.0
};
function rrgFpDefaultValid(uid){ return !!RRG.friends[uid]; }
function rrgFpPopoverOpen(){
  const p = document.getElementById("achPop");
  return !!(p && p.classList.contains("show"));
}
function rrgFpEl(){
  let el = document.getElementById("friendProfileModal");
  if (!el){
    el = document.createElement("div");
    el.id = "friendProfileModal";
    el.className = "tc-backdrop";
    el.hidden = true;
    el.innerHTML =
      '<div class="tc-card" role="dialog" aria-modal="true" aria-label="' + rrgT("home.fpAria") + '" data-i18n-aria="home.fpAria">' +
        '<button type="button" class="tc-close" id="fpClose" aria-label="' + rrgT("common.close") + '" data-i18n-aria="common.close"><span class="tp-ic tp-ic-x" aria-hidden="true"></span></button>' +
        '<div class="fp-body" id="fpBody"></div>' +
      '</div>';
    document.body.appendChild(el);
  }
  // v2.423.0: their badges come after the card has opened. Only Friends painted them; on every other page the card stayed empty.
  if (!el._rrgFpWired){ el._rrgFpWired = true; rrgFpWire(el); RRG.onChange(function(){ if (rrgFp.uid) rrgFpRender(); }); }
  return el;
}
// v2.400.0: Block, under the person and above their badges (a wall of them would hide it), for anybody with an account who isn't me:
// a friend, somebody who asked or was asked, or a person in this room (opts.code).
function rrgFpBlockHTML(fuid, name){
  const state = RRG.user ? RRG.friendState(fuid) : "self", id = escapeHTML(fuid);
  if (state === "self" || (state === "stranger" && !rrgFp.code)) return "";
  const line = function(words){ return '<p class="note fp-block-note" role="status">' + words + '</p>'; };
  const err = rrgFp.blockErr ? line(escapeHTML(rrgFp.blockErr)) : "", off = rrgFp.blockBusy ? " disabled" : "";
  if (state === "blocked") return '<div class="fp-block">' + line(rrgT("block.is", { name: escapeHTML(name) })) + '<button type="button" class="small" data-fp-unblock="' + id + '"' + off + ">" + rrgT("block.undo") + "</button>" + err + "</div>";
  if (!rrgFp.blockAsk) return "";   // it waits behind the three dots: rrgFpMenuHTML
  return '<div class="fp-block fp-block-ask"><p id="fpBlockQ" tabindex="-1"><b>' + rrgT("block.ask", { name: escapeHTML(name) }) + "</b></p>" +
    '<p class="note">' + rrgT(state === "friends" ? "block.whyFriend" : "block.why") + "</p>" +
    '<div class="fp-block-acts"><button type="button" class="small" data-fp-block="no"' + off + ">" + rrgT("common.cancel") + "</button>" +
    '<button type="button" class="small danger" data-fp-block="yes"' + off + ">" + rrgT("block.do") + "</button></div>" + err + "</div>";
}
// v2.454.0 (the owner, 26 Dec 2026: "block button maybe hide it, not so close to Visit their garage"): behind three dots in the person's
// own card, in the menu a friend's row has on Friends. A step that ends a friendship never stands open beside a friendly button.
function rrgFpMenuHTML(fuid, name){
  const state = RRG.user ? RRG.friendState(fuid) : "self";
  if (state === "self" || state === "blocked" || (state === "stranger" && !rrgFp.code) || rrgFp.blockAsk) return "";
  const open = !!rrgFp.menu, was = open && rrgFp.menuShown; rrgFp.menuShown = open;
  return '<button type="button" class="kebab fp-dots" data-fp-menu aria-haspopup="true" aria-expanded="' + open + '" aria-label="' + rrgT("fp.options", { name: escapeHTML(name) }) + '"><span class="tp-ic tp-ic-dots" aria-hidden="true"></span></button>' +
    (open ? '<div class="row-menu fp-menu' + (was ? "" : " is-new") + '"><button type="button" data-fp-block="ask">' + rrgT("block.do") + "</button></div>" : "");
}
function rrgFpMenu(open){
  if (!!rrgFp.menu === open) return;
  rrgFp.menu = open; rrgFpRender();
  const to = document.querySelector(open ? '.fp-menu [data-fp-block="ask"]' : "[data-fp-menu]"); if (to) to.focus({ preventScroll: true });
}
function rrgFpHTML(fuid){
  const info = RRG.friendInfo[fuid] || {};
  // Hydrated = the friend listeners have a record for this
  // uid (they create the entry the moment the friendship is
  // seen, so every friend Home can open is hydrated; only a
  // non-friend is not).
  const hydrated = Object.prototype.hasOwnProperty.call(RRG.friendInfo, fuid);
  const fb = (rrgFp.fallback && rrgFp.uid === fuid) ? rrgFp.fallback : null;
  // v2.21.1: hidden status → online: null → the preview card
  // renders no presence dot at all (see profilePreviewHTML).
  // Unhydrated (an ex-friend): the caller's fallback carries
  // the surface's own tri-state.
  const online = hydrated
    ? (RRG.statusOf(info))
    : (fb && "online" in fb ? fb.online : false);
  // The friend-facing render (v2.2.0): only the two personal-
  // tracker numbers can appear here, each only if that friend
  // allows it. Game stats and match history are owner-only
  // and are not even fetched. v2.9.0: the friend's
  // achievements — only when the friend allows them to be
  // seen (showAchievements, default on); when the switch is
  // off the section is absent entirely. An unhydrated person
  // has no achievements record to show, so the section is
  // absent for them too (never a wall of locked tiles built
  // on no data).
  // v2.364.0: the badges and the counts are fetched as the card opens. Until they
  // are here their room is kept, empty, so nothing in the card jumps.
  const achOK = hydrated && RRG.achievementsVisibleFor(info);
  const achHTML = !achOK ? "" : info.achievements ? RRG.achievementsHTML(info.achievements) : '<div class="fp-coming" aria-hidden="true">' + RRG.achievementsHTML({}) + "</div>";
  // v2.19.0: the modal carries 🎮 Invite to a game beside
  // 💬 Send message; tapping it swaps the two actions for
  // the game chooser (the same two lobby games as the ⋯
  // menu's chooser — Origin is solo, never offered). The
  // mode rides rrgFp.inviteUid, the modal's own chooser
  // state; the surfaces that offer a chooser are never open
  // at once. v2.22.3: the actions render only where the
  // opening surface allows them (see the state note above).
  const showActions = (typeof rrgFp.actions === "function") ? !!rrgFp.actions(fuid) : rrgFp.actions !== false;
  const choosing = (rrgFp.inviteUid === fuid);
  // The Invite pill and its chooser: all three games.
  const actions = !showActions || rrgFp.blockAsk ? "" : choosing
    ? '<p class="note fp-choose-note">' + RRG.t("home.inviteNote", { name: escapeHTML(info.name || (fb && fb.name) || RRG.t("shell.player")) }) + '</p>' +
      '<button type="button" class="tc-play fp-send" data-fp-invite-pick="showdown" data-fp-invite-friend="' + escapeHTML(fuid) + '">' + RRG.label("home.pickShowdown") + '</button>' +
      '<button type="button" class="tc-play fp-send" data-fp-invite-pick="stamp" data-fp-invite-friend="' + escapeHTML(fuid) + '">' + RRG.label("home.pickStamp") + '</button>' +
      '<button type="button" class="tc-play fp-send" data-fp-invite-pick="impostor" data-fp-invite-friend="' + escapeHTML(fuid) + '">' + RRG.label("home.pickImpostor") + '</button>' +
      '<button type="button" class="small fp-back" data-fp-invite-back="1">' + RRG.t("common.back") + '</button>'
    : '<button type="button" class="tc-play fp-invite" data-fp-invite="' + escapeHTML(fuid) + '">' + RRG.label("home.inviteToGame") + '</button>';
  const menu = choosing ? "" : rrgFpMenuHTML(fuid, info.name || (fb && fb.name) || RRG.t("shell.player"));
  return '<div class="fp-who' + (menu ? " has-dots" : "") + '">' + profilePreviewHTML(
    { name: info.name || (fb && fb.name) || RRG.t("shell.player"), avatarId: info.avatarId || (fb && fb.avatarId) || "", look: info.look || (fb && fb.look) || null, description: info.description || ((RRG.friendReqInfo || {})[fuid] || {}).description || (fb && fb.description) || "", badge: (fb && fb.badge) || "", badgeIc: (fb && fb.badgeIc) || "", showCounters: info.showCounters, showVerses: info.showVerses, showWords: info.showWords },
    { trackers: info.trackers || (hydrated ? { verses: 0, words: 0, holding: 0, coming: true } : null), online: online, doing: hydrated ? RRG.doingOf(info) : null }
  ) + menu + "</div>" + (RRG.friends[fuid] && info.avatarId && !rrgFp.blockAsk ? '<button type="button" class="fp-visit" data-visit="' + escapeHTML(fuid) + '">' + RRG.ic("garage") + "<span>" + rrgT("fp.visit") + "</span></button>" : "") + (choosing ? "" : rrgFpBlockHTML(fuid, info.name || (fb && fb.name) || RRG.t("shell.player"))) + achHTML + actions;
}
function rrgFpRender(){
  const fuid = rrgFp.uid;
  const valid = rrgFp.valid || rrgFpDefaultValid;
  if (!fuid || !valid(fuid)){ rrgFpClose(); return; }
  rrgFriendMore(fuid);
  const modal = rrgFpEl();
  if (modal.hidden){
    if (rrgFp.timer){ clearTimeout(rrgFp.timer); rrgFp.timer = null; }
    // Scroll lock, exactly the title cards' (v2.12.0): html
    // reserves its gutter (scrollbar-gutter: stable), so
    // hiding the page scrollbar shifts nothing — no snapping.
    document.documentElement.classList.add("tc-open");
    if (document.body) document.body.classList.add("tc-open");
    modal.hidden = false;
    void modal.offsetWidth; // let the fade start from the hidden state
    modal.classList.add("show");
    try { $("fpClose").focus({ preventScroll: true }); } catch(e){}
  }
  // Refresh in place while open (friend info and achievements
  // hydrate after the first paint), but only when the words
  // actually changed — a no-op rewrite would reset the card's
  // scroll and churn an open popover for nothing.
  const html = rrgFpHTML(fuid);
  if (html !== rrgFp.html){
    rrgFp.html = html;
    const body = $("fpBody");
    body.innerHTML = html;
    // v2.12.0: same two-row achievements collapse as the profile.
    if (RRG.enhanceAchievements) RRG.enhanceAchievements(body);
  }
}
function rrgFpClose(){
  const uid = rrgFp.uid;
  rrgFp.uid = "";
  rrgFp.inviteUid = "";
  rrgFp.fallback = null;
  rrgFp.html = "";
  rrgFp.blockAsk = 0; rrgFp.menu = false; rrgFp.blockErr = "";
  const modal = document.getElementById("friendProfileModal");
  if (!modal || modal.hidden) return;
  modal.classList.remove("show");
  if (rrgFp.timer) clearTimeout(rrgFp.timer);
  rrgFp.timer = setTimeout(function(){
    rrgFp.timer = null;
    modal.hidden = true;
    // v2.12.0: release the scroll lock with the card.
    document.documentElement.classList.remove("tc-open");
    if (document.body) document.body.classList.remove("tc-open");
    const body = $("fpBody");
    if (body) body.innerHTML = "";
    // Focus returns to the control that led here. The View
    // profile item itself is gone with its menu by now, so
    // the stable control that opened the flow takes it: the
    // friend's ⋯ button on Home, the conversation's ⋯
    // button on Messages, else whatever held focus when the
    // profile was opened. (If none of them is on the page
    // any more, focus simply stays put.)
    if (uid){
      const k = document.querySelector('[data-menu="' + uid + '"]') ||
                (rrgFp.returnEl && document.contains(rrgFp.returnEl) ? rrgFp.returnEl : null);
      if (k){ try { k.focus({ preventScroll: true }); } catch(e){} }
    }
    rrgFp.returnEl = null;
  }, 200);
}
// ask, no, yes, undo. What the card says stays the card's; a finished block closes it.
function rrgFpBlock(what){
  if (rrgFp.blockBusy) return;
  const uid = rrgFp.uid, name = (RRG.friendInfo[uid] || {}).name || (rrgFp.fallback || {}).name || "";
  rrgFp.blockErr = "";
  if (what === "ask" || what === "no"){
    rrgFp.blockAsk = what === "ask" ? Date.now() : 0; rrgFp.menu = false;
    rrgFpRender();
    const to = what === "ask" ? $("fpBlockQ") : document.querySelector("[data-fp-menu]");
    if (to) to.focus({ preventScroll: true });
    if (what === "ask"){ const box = document.querySelector(".fp-block-ask"); if (box) box.scrollIntoView({ block: "nearest" }); }
    return;
  }
  if (what === "yes" && Date.now() - rrgFp.blockAsk < 500) return;   // the second half of a double tap
  rrgFp.blockBusy = true; rrgFpRender();
  (what === "yes" ? RRG.block(uid, { name: name, code: rrgFp.code }) : RRG.unblock(uid)).then(function(result){
    rrgFp.blockBusy = false;
    if (result.ok) RRG.toast(result.msg);
    if (rrgFp.uid !== uid) return;
    if (result.ok && what === "yes") return rrgFpClose();
    if (!result.ok) rrgFp.blockErr = result.msg;
    rrgFpRender();
  });
}
function rrgFpWire(el){
  $("fpClose").addEventListener("click", function(){ rrgFpClose(); });
  // The card's action clicks (the 🎮 chooser below).
  el.addEventListener("click", function(ev){
    if (!ev.target || !ev.target.closest) return;
    // v2.19.0: the invite chooser — 🎮 Invite swaps the
    // actions, ← Back restores them, a game pick starts the
    // invite (the modal closes behind the navigation).
    const pick = ev.target.closest("[data-fp-invite-pick]");
    if (pick){
      const pickUid = pick.getAttribute("data-fp-invite-friend");
      const pickGame = pick.getAttribute("data-fp-invite-pick");
      rrgFp.uid = "";
      rrgFp.inviteUid = "";
      RRG.startGameInvite(pickUid, pickGame);
      return;
    }
    if (ev.target.closest("[data-fp-invite-back]")){
      rrgFp.inviteUid = "";
      rrgFpRender();
      return;
    }
    const inv = ev.target.closest("[data-fp-invite]");
    if (inv){
      rrgFp.inviteUid = inv.getAttribute("data-fp-invite");
      rrgFpRender();
      return;
    }
    if (ev.target.closest("[data-fp-menu]")) return rrgFpMenu(!rrgFp.menu);
    if (rrgFp.menu && !ev.target.closest(".fp-menu")) rrgFpMenu(false);
    const block = ev.target.closest("[data-fp-block], [data-fp-unblock]");
    if (block) rrgFpBlock(block.getAttribute("data-fp-block") || "undo");
  });
  // Backdrop press: only a press whose target IS the backdrop
  // (never the card or anything inside it), and never while an
  // achievement popover is open — that press is the popover's
  // own dismissal, handled by the popover's handlers.
  window.addEventListener("pointerdown", function(ev){
    const modal = document.getElementById("friendProfileModal");
    if (!modal || modal.hidden || ev.target !== modal) return;
    if (rrgFpPopoverOpen()) return;
    rrgFpClose();
  }, true);
  // Esc: same precedence — an open popover takes the first
  // Esc (its own handler closes it); the modal takes the next.
  window.addEventListener("keydown", function(ev){
    if (ev.key !== "Escape" && ev.key !== "Esc") return;
    const modal = document.getElementById("friendProfileModal");
    if (!modal || modal.hidden) return;
    if (rrgFpPopoverOpen()) return;
    if (rrgFp.menu){ ev.preventDefault(); return rrgFpMenu(false); }   // the three dots' menu takes the first Esc (kept from soft.js's CloseWatcher too)
    rrgFpClose();
  }, true);
}
RRG.openFriendProfile = function(uid, opts){
  if (!uid) return;
  opts = opts || {};
  rrgFp.uid = uid;
  rrgFp.inviteUid = "";
  rrgFp.blockAsk = 0; rrgFp.menu = false; rrgFp.blockErr = ""; rrgFp.code = opts.code || "";
  rrgFp.fallback = opts.fallback || null;
  rrgFp.actions = (opts.actions === undefined) ? true : opts.actions;
  rrgFp.valid = (typeof opts.valid === "function") ? opts.valid : null;
  const ae = (typeof document !== "undefined") ? document.activeElement : null;
  rrgFp.returnEl = (ae && ae !== document.body) ? ae : null;
  rrgFpRender();
};
RRG.renderFriendProfile = rrgFpRender;
RRG.closeFriendProfile = rrgFpClose;
RRG.friendProfileUid = function(){ return rrgFp.uid || ""; };

// ── Game title cards (v2.10.0 — the owner, 18 Dec 2026) ──
// The games-launcher pattern the owner asked for: selecting a game
// (sidebar, menu or a Home tile) opens a big title card FIRST —
// cover art, the game's icon and title, one short description
// and a ▶ Play now button — and Play is what navigates. The card
// is an overlay, so nothing about the shell moves (no snapping):
// it is fixed-position, its cover box reserves the art's aspect
// ratio before the image lands, and the covers are
// preloaded (home.html carries <link rel="preload"> tags; every
// other page warms the same files through Image() below, behind
// the same Save-Data / 2g guard as the page preloads), so the
// card opens instantly with its art already in hand. ✕, a
// backdrop press and Esc all dismiss it. The owner's minimalism rule:
// a control that doesn't apply is HIDDEN, never disabled — while
// the new game (working title "Impostor"; the owner hasn't settled
// the name) had no page, its card showed an "In development"
// note INSTEAD of a Play button; since the v2.11.0 MVP gave it
// impostor.html, its url below is live and Play shows. No dead
// links anywhere.
// v2.27.0 (the owner, 21 Dec 2026): two display changes — the game
// The owner knew as Showdown is renamed Fast & Victorious (title
// only; the key, the url and every internal identifier stay),
// and Impostor is HIDDEN for now: its registration leaves this
// table, so no card, tile or link routes to impostor.html.
// The page itself stays in the repo, dormant, like its data.
// v2.30.1 (the owner, 22 Dec 2026): all three covers are the owner's
// crowned REBUILT set — 2D JoJo-anime covers with Hangul
// wording, generated by Muse and approved by the owner ("looks
// good!") — Origin v7, Fast & Victorious v1, Stamp v1 from
// ~/workspace/characters/covers-rebuilt/, converted to
// 1280×720 WebP for the card slot. They are LANDSCAPE 16:9
// where the v2.10.0 JoJo drafts were portrait 1152×1624, so
// .tc-cover's reserved aspect ratio follows the art to
// 2048 / 1152 in app.css (the box always reserves the art's
// own ratio — the geometry is final before the art lands).
// The old three files leave the repo in this change;
// Impostor's old cover left in v2.95.0 (it showed two of the
// original characters).
// v2.34.0 (the owner, 22 Dec 2026): every cover now has an
// ENGLISH-worded twin (coverEn below) — the same crowned art
// with English popup wording (Origin en v1; Fast & Victorious
// en v2, whose Roo bubble reads "IF WE DO IT!"; Stamp en v1 —
// masters in ~/workspace/characters/covers-rebuilt/, converted
// with the v2.30.1 recipe: 1280×720 WebP). The `cover` field
// stays the Hangul-worded original. The card shows the cover
// matching the CURRENT UI language (rrgGameCover, riding the
// v2.21.0 language contract — tp_lang / langPref): English UI
// → the English-worded covers, Korean UI → the Hangul covers,
// and a language switch swaps an open card's cover live off
// the tp-lang-change event. Only the ACTIVE language's set is
// ever loaded or preloaded — the warm-up resolves through the
// same function, and Home's preload links are injected for
// the resolved language only (home.html). Both sets are the
// same 16:9 art, so the reserved .tc-cover box never changes
// size on a swap.
const GAME_CARDS = {
  origin: {
    title: "Origin",
    url: "origin.html",
    cover: "assets/covers/cover-origin-accessories.webp",
    coverEn: "assets/covers/cover-origin-accessories-en.webp",
    icon: "assets/icons/icon-origin.svg",
    music: false,   // reading has no music
    desc: "Read the words of Revelation, hide them, and let them rise back to you."
  },
  // the owner, 27 Dec 2026: "one more item on the study section other than Origin" (where.js); the cover is his
  where: {
    title: "What's that verse again?",
    url: "where.html",
    cover: "assets/covers/cover-where-accessories.webp",
    coverEn: "assets/covers/cover-where-accessories-en.webp",
    icon: "assets/icons/icon-where.svg",
    music: true,
    desc: "You see a verse. Find its chapter, then its verse number."
  },
  showdown: {
    title: "Fast & Victorious",
    url: "fast-victorious.html",
    cover: "assets/covers/cover-showdown-accessories.webp",
    coverEn: "assets/covers/cover-showdown-accessories-en.webp",
    icon: "assets/icons/icon-showdown.svg",
    music: true,
    desc: "Recite the passage from memory — fastest and most faithful wins."
  },
  /* v2.28.0 (the owner, 21 Dec 2026): Stamp the Word ships; its
     cover is the hand-drawn SVG stamp (blue/silver, the
     Project family). The icon is one of our own set of five
     (tools/game-icons.js). v2.30.1 (the owner,
     22 Dec 2026): the COVER is now the crowned rebuilt
     Stamp cover (the gold seal slam, Kiki + Maggie +
     Wally); the v2.28.0 SVG cover leaves the repo. */
  stamp: {
    title: "Stamp the Word",
    url: "stamp.html",
    cover: "assets/covers/cover-stamp-accessories.webp",
    coverEn: "assets/covers/cover-stamp-accessories-en.webp",
    icon: "assets/icons/icon-stamp.svg",
    music: true,
    desc: "The verse is there — with words missing. Stamp them in and race the clock."
  },
  /* The owner, 24 Dec 2026: Impostor is back. Its old cover showed two of
     the original five characters, which must not appear. The new one
     has Finn, Wommy and Maggie, and the wolf in a plain fleece: the
     same wolf as on the unmasking card (impostor.html). */
  impostor: {
    title: "Impostor",
    url: "impostor.html",
    cover: "assets/covers/cover-impostor-accessories.webp",
    coverEn: "assets/covers/cover-impostor-accessories-en.webp",
    icon: "assets/icons/icon-impostor.svg",
    music: true,
    desc: "Everyone knows the word but the impostor(s). Give a clue, debate, and find them."
  }
};
RRG.GAME_CARDS = GAME_CARDS;
// v2.34.0: the ONE cover resolver — the cover matching the
// current UI language (see the GAME_CARDS note above). Every
// cover read (card open, warm-up, the language-change swap)
// goes through here, so the inactive language's set is never
// requested.
function rrgGameCover(def){
  if (!def) return "";
  return langPref() === "ko" ? def.cover : (def.coverEn || def.cover);
}
RRG.gameCover = rrgGameCover;
let rrgGameCardTimer = null;
function rrgGameCardEl(){
  let el = document.getElementById("gameCard");
  if (el) return el;
  el = document.createElement("div");
  el.id = "gameCard";
  el.className = "tc-backdrop";
  el.hidden = true;
  el.innerHTML =
    '<div class="tc-card" role="dialog" aria-modal="true" aria-labelledby="tcTitle">' +
      '<button type="button" class="tc-close" id="tcClose" aria-label="' + rrgT("common.close") + '"><span class="tp-ic tp-ic-x" aria-hidden="true"></span></button>' +
      '<div class="tc-cover"><img id="tcCover" alt=""></div>' +
      '<div class="tc-body">' +
        '<div class="tc-head"><img class="tc-icon" id="tcIcon" alt=""><h2 class="tc-title" id="tcTitle"></h2></div>' +
        '<p class="tc-desc" id="tcDesc"></p><p class="how-many" id="tcMany"></p>' +
        '<button type="button" class="tc-play" id="tcPlay">' + rrgLabel("game.playNow") + '</button>' +
        '<p class="tc-soon" id="tcSoon" hidden>' + rrgT("game.soon") + '</p>' +
      '</div>' +
    '</div>';
  document.body.appendChild(el);
  el.addEventListener("pointerdown", function(ev){ if (ev.target === el) RRG.closeGameCard(); });
  el.querySelector("#tcClose").addEventListener("click", function(){ RRG.closeGameCard(); });
  el.querySelector("#tcPlay").addEventListener("click", function(){
    const def = GAME_CARDS[el._gameKey];
    if (!def || !def.url) return;
    // v2.37.0 (the owner's testing notes, 22 Dec 2026): the music
    // starts from pressing ▶ Play now. This tap is the gesture
    // that unlocks audio, and for every card with music: true it is
    // recorded in sessionStorage, so the game page's music
    // engine wakes already unlocked and the music plays from
    // the moment the page lands — no second tap, and the hub
    // and Origin pages themselves stay silent (the engine
    // lives only in the game pages). Every card says for itself
    // whether its page has music: naming the games here once left
    // Impostor out (check-v22190).
    try {
      if (def.music)
        window.sessionStorage.setItem("rrgMusicPlayNow", "1");
    } catch(e){}
    // v2.676.0: opened from a link that keeps the way back (way-back.js), the game gets it, too
    if (el._back && window.TPBack) TPBack.to(def.url); else window.location.href = def.url;
  });
  return el;
}
RRG.openGameCard = function(key, back){
  const def = GAME_CARDS[key];
  if (!def) return false;
  const el = rrgGameCardEl(); el._back = !!back;
  if (window.TPAhead && def.url) TPAhead.game(key, true);   // v2.316.0: its files start coming while the card is read
  if (window.TPInside && def.url) setTimeout(function(){ if (!el.hidden && el._gameKey === key) TPInside.ahead(def.url); }, 450);   // and the page itself stands ready for Play (one-app.js), once the card has opened
  el._gameKey = key;
  if (rrgGameCardTimer){ clearTimeout(rrgGameCardTimer); rrgGameCardTimer = null; }
  el.querySelector("#tcCover").src = rrgGameCover(def);
  el.querySelector(".tc-cover").classList.toggle("cover-icon", !!def.coverIsIcon);
  el.querySelector("#tcIcon").src = def.icon;
  el.querySelector("#tcTitle").textContent = rrgT("nav." + key);   // v2.58.1: was def.title, English in Korean too
  el.querySelector("#tcDesc").textContent = rrgT("game." + key + ".desc");
  el.querySelector("#tcMany").setAttribute("data-players", key); TPSeat.manyIn(el);
  // Minimalism: Play exists only where a game page exists; the
  // in-development note takes its place, never a dead button.
  el.querySelector("#tcPlay").hidden = !def.url;
  el.querySelector("#tcSoon").hidden = !!def.url;
  // v2.12.0 (the owner, 18 Dec 2026): lock the page scroll while the
  // card is open, so the page's own scrollbar never shows beside
  // the popup. html already reserves its gutter
  // (scrollbar-gutter: stable in app.css), so hiding the
  // scrollbar cannot shift anything — no snapping.
  document.documentElement.classList.add("tc-open");
  if (document.body) document.body.classList.add("tc-open");
  el.hidden = false;
  void el.offsetWidth; // let the fade start from the hidden state
  el.classList.add("show");
  const play = el.querySelector("#tcPlay");
  try { (def.url ? play : el.querySelector("#tcClose")).focus({ preventScroll: true }); } catch(e){}
  return true;
};
RRG.closeGameCard = function(){
  const el = document.getElementById("gameCard");
  if (!el || el.hidden) return;
  el.classList.remove("show");
  if (rrgGameCardTimer) clearTimeout(rrgGameCardTimer);
  rrgGameCardTimer = setTimeout(function(){
    el.hidden = true; rrgGameCardTimer = null;
    // v2.12.0: release the scroll lock with the card.
    document.documentElement.classList.remove("tc-open");
    if (document.body) document.body.classList.remove("tc-open");
  }, 200);
};
// Which game a link points at: an explicit data-game wins;
// otherwise the two game pages by their exact relative href (the
// sidebar's Origin item is READ_URL, "origin.html"; the Home
// tiles carry the same hrefs).
function rrgGameKeyForLink(a){
  const marked = a.getAttribute("data-game");
  if (marked && GAME_CARDS[marked]) return marked;
  if (a.tagName !== "A") return null;
  const href = (a.getAttribute("href") || "").replace(/\?back=[a-z]+$/, "");
  if (href === "where.html") return "where";
  if (href === "origin.html") return "origin";
  if (href === "fast-victorious.html") return "showdown";
  if (href === "stamp.html") return "stamp";
  if (href === "impostor.html") return "impostor";
  return null;
}
let rrgGameCardsWired = false;
function rrgWireGameCards(){
  if (rrgGameCardsWired) return;
  rrgGameCardsWired = true;
  // Warm the art so the card opens instantly on every page, not
  // just Home (which preloads through <link> tags) — behind the
  // same data-saver guard as the page preloads. v2.34.0: the
  // warm-up resolves covers through rrgGameCover, so only the
  // ACTIVE language's set is ever fetched.
  function rrgWarmGameCovers(){
    if (!rrgPreloadAllowed()) return;
    Object.keys(GAME_CARDS).forEach(function(k){
      const cover = new Image(); cover.src = rrgGameCover(GAME_CARDS[k]);
    });
  }
  // 13 Overworld opens first: its signs ask for the icons themselves (square.js)
  if (rrgPreloadAllowed() && !document.getElementById("sqOpen")){
    Object.keys(GAME_CARDS).forEach(function(k){
      const icon = new Image(); icon.src = GAME_CARDS[k].icon;
    });
  }
  // v2.316.0: once the page is quiet, one after the other: all four at once
  // stood in the way of somebody signing in. A game's own page leaves them
  // out: whoever came by an invite link needs the game first (ahead.js).
  const coversLater = function(){
    if (!window.TPAhead) return rrgWarmGameCovers();
    if (TPAhead.inGame()) return;
    TPAhead.add(function(){ return Object.keys(GAME_CARDS).map(function(k){ return rrgGameCover(GAME_CARDS[k]); }); });
  };
  if (document.readyState === "complete") coversLater(); else window.addEventListener("load", coversLater, { once: true });
  // v2.34.0: a language switch (RRG.setLang, or the account's
  // stored language landing at sign-in — both dispatch
  // tp-lang-change) swaps an OPEN card's cover live, no reload,
  // and warms the newly active set so the next card opens
  // instantly too. The cover box is aspect-reserved and both
  // sets are the same 16:9 art, so the swap moves nothing.
  document.addEventListener("tp-lang-change", function(){
    const el = document.getElementById("gameCard");
    if (el && !el.hidden && el._gameKey){
      const def = GAME_CARDS[el._gameKey];
      if (def) el.querySelector("#tcCover").src = rrgGameCover(def);
    }
    rrgWarmGameCovers();
  });
  document.addEventListener("click", function(ev){
    if (ev.defaultPrevented) return;
    // Modified clicks keep their native meaning (new tab, etc.).
    if (ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    const t = ev.target;
    const a = t && t.closest ? t.closest("a, [data-game]") : null;
    // "Return to Session" goes straight back in: from the home screen it is the only way back
    if (!a || a.classList.contains("tb-session")) return;
    const key = rrgGameKeyForLink(a);
    if (!key) return;
    ev.preventDefault();
    RRG.openGameCard(key, /\?back=[a-z]+$/.test(a.getAttribute("href") || ""));
  });
  // A data-game tile that is not a link
  // still answers the keyboard like a button.
  document.addEventListener("keydown", function(ev){
    if (ev.key === "Escape"){ RRG.closeGameCard(); return; }
    if (ev.key !== "Enter" && ev.key !== " ") return;
    const t = ev.target;
    if (!t || !t.getAttribute || t.tagName === "A" || t.tagName === "BUTTON") return;
    const key = t.getAttribute("data-game");
    if (key && GAME_CARDS[key]){ ev.preventDefault(); RRG.openGameCard(key); }
  });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", rrgWireGameCards);
else rrgWireGameCards();
if (window.TPBackdrop) RRG.onChange(function(){ TPBackdrop.sync(); });   // v2.250.0
if (window.TPHomeScreen && TPHomeScreen.wear) RRG.onChange(function(){ TPHomeScreen.wear(); });   // v2.295.0: signed out, the next person starts with the first icon
