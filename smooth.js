/* smooth.js: the smoothness check, one minute of using the site as usual and one screen that says how it went.
   The owner, 28 Dec 2026: "finding bit of lag here and there on my fold8 … any way we can optimise?" Our own computer has no graphics
   chip and never gets warm, so only the phone itself can say what it feels like there.
   ─────────────────────────────────────────────────────────────────
   Settings, "Smoothness check", Start; or ?smooth at the end of any address. A small pill counts down a minute in front of the player, over all
   pages; then a tap on it opens the result, to be photographed. It never opens by itself, a round may be on. It sends nothing anywhere, and
   nothing about the player is in it: how many pictures a second each page made, the longest stops and what was going on then,
   how long each change of page took, the slowest answer to a tap, and what the 3D had to draw.
   Loaded on Settings, and by keyboard.js on every page while a check is on. What it finds stands in this tab's sessionStorage
   ("tp_smooth"), so that it goes on from page to page; the last result in localStorage ("tp_smooth_last"). Check: tests/smooth-check.mjs */
(function(root){
  "use strict";
  var W = {
    h: { en: "Smoothness check", ko: "부드러움 점검" },
    note: { en: "Does something stutter on this device? Use 13 Pages as usual for a minute, then see how it went. Nothing is sent anywhere.", ko: "이 기기에서 끊기는 느낌이 있나요? 1분 동안 13 Pages를 평소처럼 써 보고 결과를 확인하세요. 아무것도 전송되지 않아요." },
    start: { en: "Start the check", ko: "점검 시작" }, stop: { en: "Stop the check", ko: "점검 그만하기" }, last: { en: "See the last result", ko: "지난 결과 보기" },
    runs: { en: "The check is on. Go to other pages, play, open My house.", ko: "점검 중이에요. 다른 페이지로 가고, 게임도 하고, 내 집도 열어 보세요." },
    left: { en: "Checking: {n} s", ko: "점검 중: {n}초" }, done: { en: "Done. See the result", ko: "다 됐어요. 결과 보기" },
    fps: { en: "{n} pictures a second", ko: "1초에 화면 {n}장" }, of: { en: "This screen can show {n}. {p}% came on time.", ko: "이 화면은 {n}장까지 보여줄 수 있어요. {p}%가 제때 나왔어요." },
    heat: { en: "Every quarter of the time", ko: "시간을 넷으로 나누면" }, moves: { en: "Slowest page changes", ko: "가장 느린 페이지 이동" }, stops: { en: "Longest stops", ko: "가장 길게 멈춘 순간" }, none: { en: "None", ko: "없음" },
    pages: { en: "Page by page", ko: "페이지별" }, d3: { en: "3D", ko: "3D" }, tap: { en: "Slowest answer to a tap", ko: "가장 느린 탭 반응" }, dev: { en: "This device", ko: "이 기기" },
    per: { en: "{n}/s", ko: "{n}장/초" }, drew: { en: "{n}/s, {c} parts, {t} triangles, {s}", ko: "{n}장/초, 조각 {c}개, 삼각형 {t}개, {s}" },
    chip: { en: "{n} ms on the chip", ko: "칩에서 {n} ms" }, gfx: { en: "graphics {a}", ko: "그래픽 {a}" }, gfxAuto: { en: "graphics Auto ({a} now)", ko: "그래픽 자동 (지금 {a})" }, high: { en: "High", ko: "높음" }, medium: { en: "Medium", ko: "보통" }, low: { en: "Low", ko: "낮음" }, ultra: { en: "Ultra low", ko: "매우 낮음" },
    soft: { en: "This browser draws without the graphics chip, so 3D is slow here. Look for \"graphics acceleration\" or \"hardware acceleration\" in its settings and turn it on.", ko: "이 브라우저는 그래픽 칩 없이 그리고 있어서 3D가 느려요. 브라우저 설정에서 ‘그래픽 가속’이나 ‘하드웨어 가속’을 찾아 켜 보세요." },
    change: { en: "as the page changed", ko: "페이지가 바뀔 때" }, open: { en: "as the page opened", ko: "페이지가 열릴 때" }, scroll: { en: "while scrolling", ko: "스크롤할 때" }, touch: { en: "after a tap", ko: "탭한 뒤" }, still: { en: "while nothing was pressed", ko: "아무것도 안 누를 때" },
    draw: { en: "drawing", ko: "그리는 중" }, foot: { en: "Take a screenshot to show somebody how it runs here. Nothing about you is in it.", ko: "여기서 어떻게 돌아가는지 보여주려면 스크린샷을 찍으세요. 개인 정보는 들어 있지 않아요." },
    close: { en: "Close", ko: "닫기" }, again: { en: "Check again", ko: "다시 점검" },
    p: { profile: ["My profile", "내 프로필"], account: ["Account", "계정"], review: ["Your verses", "내 구절"], index: ["Sign-in", "로그인"], add: ["Friend link", "친구 링크"] }
  };
  var KEY = "tp_smooth", LAST = "tp_smooth_last", FULL = 60000, STOP = 50;      // from 50 ms on a stop can be seen

  // ── the reckoning, without a page (tests/smooth-check.mjs reads it) ──
  function fresh(){ return { left: FULL, ran: 0, end: 0, pages: {}, stops: [], moves: [], taps: [], d3: {}, q: [[0, 0], [0, 0], [0, 0], [0, 0]], seen: 0 }; }
  function add(s, page, d, more){      // one picture after another, d ms apart
    var p = s.pages[page] = s.pages[page] || { ms: 0, n: 0, h: {}, worst: 0 }, k = Math.min(60, Math.round(d)); p.ms += d; p.n++; p.h[k] = (p.h[k] || 0) + 1; if (d > p.worst) p.worst = Math.round(d);
    var q = s.q[Math.min(3, Math.floor(s.ran / (FULL / 4)))]; q[0] += d; q[1]++; s.ran += d; s.left = Math.max(0, FULL - s.ran);
    if (d >= STOP) s.stops = s.stops.concat([Object.assign({ ms: Math.round(d), p: page }, more ? more() : {})]).sort(function(a, b){ return b.ms - a.ms; }).slice(0, 5);
  }
  function sum(s){
    var h = {}, n = 0, ms = 0, k; Object.keys(s.pages).forEach(function(p){ var x = s.pages[p]; n += x.n; ms += x.ms; for (var i in x.h) h[i] = (h[i] || 0) + x.h[i]; });
    var got = 0, base = 60; for (k = 0; k <= 60; k++){ got += h[k] || 0; if (got >= n * .1 && got){ base = k; break; } }
    var hz = [144, 120, 90, 60, 48, 30].reduce(function(a, b){ return Math.abs(1000 / b - base) < Math.abs(1000 / a - base) ? b : a; }), late = 1500 / hz;
    function ok(x){ var a = 0, b = 0; for (var i in x){ b += x[i]; if (+i <= late) a += x[i]; } return b ? Math.floor(100 * a / b) : 100; }
    return { hz: hz, fps: ms ? Math.round(1000 * n / ms) : 0, ok: ok(h), q: s.q.map(function(x){ return x[0] ? Math.round(1000 * x[1] / x[0]) : 0; }), pages: Object.keys(s.pages).map(function(p){ var x = s.pages[p]; return { p: p, ms: x.ms, fps: Math.round(1000 * x.n / x.ms), ok: ok(x.h), worst: x.worst }; }).sort(function(a, b){ return b.ms - a.ms; }) };
  }
  /* the browser and the computer, in words somebody knows, and the graphics chip as the browser calls it: two laptops that look alike may draw very differently (v2.639.0) */
  function browser(ua){
    var b = [["Edge", /Edg\w*\/(\d+)/], ["Opera", /OPR\/(\d+)/], ["Samsung Internet", /SamsungBrowser\/(\d+)/], ["Firefox", /(?:Firefox|FxiOS)\/(\d+)/], ["Chrome", /(?:Chrome|CriOS)\/(\d+)/], ["Safari", /Version\/(\d+)[^]*Safari/]].reduce(function(a, x){ var m = !a && x[1].exec(ua); return m ? x[0] + " " + m[1] : a; }, "");
    var o = /Android/.test(ua) ? "Android" : /iPhone|iPad|iPod/.test(ua) ? "iPhone or iPad" : /Windows/.test(ua) ? "Windows" : /CrOS/.test(ua) ? "ChromeOS" : /Mac OS/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : ""; return [b, o].filter(Boolean).join(", ");
  }
  function soft(n){ return /swiftshader|llvmpipe|softpipe|basic render|software/i.test(n || ""); }
  root.TPSmoothWords = W; root.TPSmooth = { fresh: fresh, add: add, sum: sum, browser: browser, soft: soft, FULL: FULL };
  if (typeof document === "undefined" || root.__tpSmooth) return; root.__tpSmooth = 1;

  var d = document, perf = root.performance, raf = root.requestAnimationFrame.bind(root), page = (/([a-z-]+)(?:\.html)?$/.exec(root.location.pathname) || [0, "index"])[1];
  function ko(){ return /^ko/.test(d.documentElement.lang || ""); }
  function t(k, p){ return W[k][ko() ? "ko" : "en"].replace(/\{(\w+)\}/g, function(m, x){ return p[x]; }); }
  var NAV = { home: 1, house: 1, friends: 1, settings: 1, origin: 1, stamp: 1, impostor: 1, "fast-victorious": 1 };      // the site's own words for them (app-common.js, and Origin's own list)
  function named(p){
    if (NAV[p]){ var say = typeof rrgT === "function" ? rrgT : root.TPOrigin ? root.TPOrigin.t : null; if (say) return say("nav." + (p === "fast-victorious" ? "showdown" : p)); }
    return (W.p[p] || [p, p])[ko() ? 1 : 0];
  }
  function read(k, S){ try { return JSON.parse(S.getItem(k) || "null"); } catch(e){ return null; } }
  function write(k, S, v){ try { if (v) S.setItem(k, JSON.stringify(v)); else S.removeItem(k); } catch(e){} }
  function over(){ var x = read(KEY, sessionStorage); return !x || !x.left; }      // no check yet, or one that is through: ?smooth begins a new one
  function abs(){ return perf.timeOrigin + perf.now(); }
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return "&#" + c.charCodeAt(0) + ";"; }); }

  /* Who counts. 13 Pages runs as one app (one-app.js): one window that stays, the pages inside it coming and going. The window that stays counts,
     so that a page on its way out can't write over the next one's numbers and nothing is missed between two pages; a page only shows the pill
     and tells of its taps, its scrolling and its 3D. A page that stands alone does both. */
  var one = null; try { one = root.top.TPOne ? root.top : null; } catch(e){}
  var outer = one === root, alone = !one, R = null, said = "", pill = null, three = null, src = (d.currentScript || {}).src;

  function counter(){
    var s = null, prev = 0, long = [], at = { scroll: 0, touch: 0 }, shown = 0, saved = 0, first = true, name = "", heard = false;
    if (/[?&]smooth\b/.test(root.location.search) && over()) write(KEY, sessionStorage, fresh());
    function where(){ if (alone) return page; try { return (/([a-z-]+)(?:\.html)?$/.exec(root.TPOne.now().f.contentWindow.location.pathname) || [0, "index"])[1]; } catch(e){ return name || "home"; } }
    /* what the browser itself says about a stop: whose script, or the drawing */
    function why(from, to){
      var e = long.filter(function(x){ return x.startTime < to && x.startTime + x.duration > from; }).sort(function(a, b){ return b.duration - a.duration; })[0]; if (!e) return "";
      var l = (e.scripts || []).slice().sort(function(a, b){ return b.duration - a.duration; }), x = l[0], all = l.reduce(function(a, b){ return a + b.duration; }, 0);
      if (!x || all < e.duration * .4) return "~";
      var file = (x.sourceURL || "").split("/").pop().split(/[?#]/)[0].replace(/\.(html|js)$/, "") || "page", part = x.sourceFunctionName || String(x.invoker || "").replace(/^https?:.*\//, "").split(/[?#]/)[0].replace(/\.(html|js)$/, "");
      return file + (part && part !== file ? " " + part : "") + " " + Math.round(x.duration) + "\u00a0ms";
    }
    function tell(){ if (s) s.stops.forEach(function(x){ if (!x.by && x.o === perf.timeOrigin) x.by = why(x.a, x.b); }); }      // the browser says so only after the picture is made
    function doing(now){ return (one && one.TPOne.moving()) || now - shown < 1300 ? "change" : now - at.scroll < 250 ? "scroll" : now - at.touch < 600 ? "touch" : "still"; }
    function moved(){      // how long the changes of page took: one-app.js notes each
      try { (one.TPOne.log || []).forEach(function(x){ if (x.at <= Math.max(s.moved || 0, s.from)) return; s.moved = x.at; s.moves = s.moves.concat([{ f: s.on || "", t: (/([a-z-]+)(?:\.html)?(?:[?#]|$)/.exec(x.to.split("/").pop()) || [0, "?"])[1], ms: x.ms }]).slice(-30); }); } catch(e){}
    }
    function keep(){ if (s) write(KEY, sessionStorage, s); }
    function tick(now){
      if (!s) return;
      if (d.hidden || d.prerendering){ prev = 0; s.seen = 0; raf(tick); return; }
      var w = where(), was = s.on; if (w !== name){ if (one && s.left) moved(); name = s.on = w; shown = now; }
      if (first && alone && s.seen && abs() - s.seen < 15000 && s.left){ var way = Math.max(1, abs() - s.seen); add(s, w, way, function(){ return { w: "change", a: 0, b: now, o: perf.timeOrigin }; }); s.moves = s.moves.concat([{ f: was || "", t: w, ms: Math.round(way) }]).slice(-30); }      // pages of their own: the stop between the last picture of one and the first of the next
      else if (prev && s.left){ var gap = now - prev, from = prev; if (gap > 0) add(s, w, gap, function(){ return { w: doing(now), a: from, b: now, o: perf.timeOrigin }; }); }
      first = false; prev = now; s.seen = abs(); if (now - saved > 2000){ saved = now; keep(); }
      if (!s.left && !s.end){ s.end = abs(); if (one) moved(); finish(); } raf(tick);
    }
    function finish(){
      tell(); s.stops.forEach(function(x){ delete x.a; delete x.b; delete x.o; });
      var m = perf.memory; s.v = (String(src || "").split("v=")[1] || "");
      s.dev = [root.innerWidth + "x" + root.innerHeight + " @" + Math.round(root.devicePixelRatio * 100) / 100, browser(navigator.userAgent), navigator.brave ? "Brave" : "", root.matchMedia("(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)").matches ? "app" : "tab", (perf.getEntriesByType("navigation")[0] || {}).workerStart ? "kept" : "", alone ? "separate pages" : "one app", m ? Math.round(m.usedJSHeapSize / 1e6) + " MB" : ""].filter(Boolean).join(", ");
      keep(); write(LAST, localStorage, s);
    }
    function run(){
      var x = read(KEY, sessionStorage); if (!x || s) return; s = x; prev = 0; if (!s.from) s.from = abs();
      if (!heard){ heard = true; try { new PerformanceObserver(function(l){ long = long.concat(l.getEntries()).slice(-30); tell(); }).observe({ type: "long-animation-frame", buffered: true }); } catch(e){} }
      raf(tick);
    }
    root.addEventListener("pagehide", keep); d.addEventListener("visibilitychange", function(){ if (d.hidden) keep(); else prev = 0; });
    return { at: at, now: function(){ return perf.now(); }, state: function(){ return s; }, run: run,
      begin: function(){ var x = fresh(); x.from = abs(); s = null; first = false; prev = 0; write(KEY, sessionStorage, x); run(); },
      end: function(){ write(KEY, sessionStorage, null); s = null; },
      tap: function(e){ s.taps = s.taps.filter(function(q){ return q.i !== e.i || q.p !== e.p || q.ms > e.ms; }).concat(s.taps.some(function(q){ return q.i === e.i && q.p === e.p && q.ms > e.ms; }) ? [] : [e]).sort(function(a, b){ return b.ms - a.ms; }).slice(0, 3); } };
  }
  if (outer){ root.TPSmoothCount = counter(); root.TPSmoothCount.run(); return; }

  function got(){ return R && R.state(); }
  /* the pictures the 3D makes: every running scene asks TPGL.awake before each one (app-common.js) */
  function hook(){
    if (three || !root.TPGL || !root.TPGL.awake) return; var was = root.TPGL.awake; three = { c: 0, t: 0 };
    root.TPGL.awake = function(r, aim){
      var yes = was.call(this, r, aim), s = got(); if (!s || !s.left || !yes) return yes;
      try {
        if (!r.__smooth){ r.__smooth = 1; var draw = r.render; r.render = function(){ var x = draw.apply(r, arguments); three.c += r.info.render.calls; three.t += r.info.render.triangles; return x; }; }
        var o = s.d3[page] = s.d3[page] || { n: 0, ms: 0, c: 0, t: 0, s: "" }, now = perf.now(), gap = now - (three.at || 0);
        if (gap < 1000){ o.n++; o.ms += gap; } three.at = now; if (three.c){ o.c = Math.max(o.c, three.c); o.t = Math.max(o.t, three.t); } three.c = three.t = 0; o.m = root.TPGL.took ? Math.round(root.TPGL.took(r)) || o.m || 0 : 0; o.e = root.TPGL.gfx ? root.TPGL.gfx().now : ""; o.s = r.domElement.width + "x" + r.domElement.height;
      } catch(e){}
      return yes;
    };
  }
  var lit = false, was = false;
  function look(){      // as often as the page makes a picture, while a check is on. Nobody opened the result for ten minutes: the pill goes, Settings keeps the result
    var s = got(); if (s && s.end > 1 && abs() - s.end > 600000){ R.end(); s = null; } if (!s){ lit = false; if (pill) pill.remove(); return; } hook(); show(s);
    if (s.end > 1 && s.dev && s.gpu === undefined && root.TPGL && root.TPGL.chip){ s.gpu = root.TPGL.chip(); s.soft = soft(s.gpu); if (s.gpu) s.dev += ", " + root.TPGL.chipName(s.gpu); s.gfx = root.TPGL.gfx ? root.TPGL.gfx() : null; write(LAST, localStorage, s); }      // which graphics chip: asked once the minute is over, it takes a moment
    if (was !== !!s.left){ was = !!s.left; panel(); } raf(look);
  }
  function watch(){ if (!lit){ lit = true; said = ""; raf(look); } }
  function mind(){
    if (mind.on) return; mind.on = 1;
    root.addEventListener("scroll", function(){ R.at.scroll = R.now(); }, { capture: true, passive: true }); root.addEventListener("pointerdown", function(){ R.at.touch = R.now(); }, { capture: true, passive: true });
    try { new PerformanceObserver(function(l){ var s = got(); if (s && s.left) l.getEntries().forEach(function(e){ if (e.interactionId) R.tap({ ms: Math.round(e.duration), p: page, by: e.name, i: e.interactionId }); }); }).observe({ type: "event", durationThreshold: 40 }); } catch(e){}
  }
  function ready(then){      // the one who counts: this page, or the window that stays, which gets this same file
    function go(){ R = alone ? (R || counter()) : one.TPSmoothCount; if (!R) return; mind(); then(); }
    if (alone || one.TPSmoothCount) return go();
    var x = one.document.createElement("script"); x.src = src; x.onload = go; one.document.head.appendChild(x);
  }
  if (/[?&]smooth\b/.test(root.location.search) && over()) write(KEY, sessionStorage, fresh());
  if (read(KEY, sessionStorage)) ready(function(){ R.run(); watch(); });
  /* the pill: at the top, between the page's own two, over everything: a small clock and the seconds left. With its words it lay over half a line of every page (Jan 2, 2027) */
  function show(s){
    if (!d.body) return; if (!pill){ pill = d.createElement("button"); pill.type = "button"; pill.id = "tpSmoothPill"; pill.addEventListener("click", function(){ var s = got(); if (s && !s.left) result(s); }); }
    if (!pill.isConnected) css(function(){ if (got() && !pill.isConnected) d.body.appendChild(pill); });
    var x = s.left ? t("left", { n: Math.ceil(s.left / 1000) }) : t("done"); if (x !== said){ said = x; if (s.left){ pill.innerHTML = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="9" r="5.6"/><path d="M8 6v3l2 1.4M6.4 1.4h3.2"/></svg>' + Math.ceil(s.left / 1000); pill.setAttribute("aria-label", x); } else { pill.textContent = x; pill.removeAttribute("aria-label"); } pill.classList.toggle("done", !s.left); }
  }
  function css(then){      // its looks come with it, never before (smooth.css)
    var c = d.getElementById("tpSmoothCss"); if (c && c.ready) return then();
    if (!c){ c = d.createElement("link"); c.id = "tpSmoothCss"; c.rel = "stylesheet"; c.href = String(src || "smooth.js").replace("smooth.js", "smooth.css"); d.head.appendChild(c); }
    c.addEventListener("load", function(){ c.ready = true; then(); }, { once: true });
  }
  function sec(ms){ return (ms / 1000).toFixed(2) + " s"; }
  function row(a, b, c){ return '<div class="ts-row"><span>' + esc(a) + (c ? " <i>" + esc(c) + "</i>" : "") + "</span><b>" + esc(b) + "</b></div>"; }
  function result(x){ css(function(){ sheet(x); }); }
  function sheet(x){
    var r = sum(x), old = d.getElementById("tpSmoothSheet"), e = d.createElement("div"), back = d.activeElement; if (old) old.remove(); e.id = "tpSmoothSheet"; e.tabIndex = -1; e.setAttribute("role", "dialog"); e.setAttribute("aria-modal", "true"); e.setAttribute("aria-label", t("h"));
    var none = "<p>" + esc(t("none")) + "</p>", big = function(n){ return n > 1e6 ? (n / 1e6).toFixed(1) + "M" : n > 1e3 ? Math.round(n / 1e3) + "k" : String(n); };
    e.innerHTML = "<div><h2>" + esc(t("h")) + (x.v ? " <small>v" + esc(x.v) + "</small>" : "") + '</h2><p class="ts-big">' + esc(t("fps", { n: r.fps })) + "</p><p>" + esc(t("of", { n: r.hz, p: r.ok })) + '</p><div class="ts-two"><div>' +
      "<h3>" + esc(t("moves")) + "</h3>" + (x.moves.slice().sort(function(a, b){ return b.ms - a.ms; }).slice(0, 5).map(function(m){ return row((m.f && m.f !== m.t ? named(m.f) + " → " : "") + named(m.t), sec(m.ms)); }).join("") || none) +
      "<h3>" + esc(t("pages")) + "</h3>" + r.pages.slice(0, 5).map(function(p){ return row(named(p.p), t("per", { n: p.fps }) + ", " + p.ok + "%", Math.round(p.ms / 1000) + " s"); }).join("") +
      row(t("heat"), r.q.filter(Boolean).join(" · ")) + "</div><div>" +
      "<h3>" + esc(t("stops")) + "</h3>" + (x.stops.map(function(p){ return row(named(p.p) + ", " + t(p.w || "still"), p.ms + " ms", p.by === "~" ? t("draw") : p.by); }).join("") || none) +
      "<h3>" + esc(t("tap")) + "</h3>" + (x.taps.map(function(p){ return row(named(p.p), p.ms + " ms", p.by); }).join("") || none) +
      (Object.keys(x.d3).length ? "<h3>" + esc(t("d3")) + "</h3>" + Object.keys(x.d3).map(function(p){ var o = x.d3[p]; return row(named(p), "", t("drew", { n: o.ms ? Math.round(1000 * o.n / o.ms) : 0, c: o.c, t: big(o.t), s: o.s }) + (o.m ? ", " + t("chip", { n: o.m }) : "") + (o.e ? ", " + t("gfx", { a: t(o.e) }) : "")); }).join("") : "") +
      "<h3>" + esc(t("dev")) + "</h3><p>" + esc((x.dev || "") + (x.gfx ? ", " + t(x.gfx.pick === "auto" ? "gfxAuto" : "gfx", { a: t(x.gfx.now) }) : "")) + "</p>" + (x.soft ? "<p>" + esc(t("soft")) + "</p>" : "") + '</div></div><p class="ts-foot">' + esc(t("foot")) + '</p><div class="ts-btns"><button type="button" data-sm="close">' + esc(t("close")) + '</button><button type="button" data-sm="again">' + esc(t("again")) + "</button></div></div>";
    function shut(){ e.remove(); d.removeEventListener("keydown", esc2, true); var s = got(); if (s && !s.left){ R.end(); if (pill) pill.remove(); } panel(); try { if (back && back.isConnected) back.focus(); } catch(x){} }
    function esc2(k){ if (k.key === "Escape"){ k.stopPropagation(); shut(); } }
    e.addEventListener("click", function(k){ var b = k.target.closest && k.target.closest("[data-sm]"); if (!b) return; shut(); if (b.getAttribute("data-sm") === "again") begin(); }); d.addEventListener("keydown", esc2, true);
    d.body.appendChild(e); e.focus({ preventScroll: true });
  }

  function begin(){ ready(function(){ R.begin(); was = true; watch(); panel(); }); }
  function end(){ if (R) R.end(); if (pill) pill.remove(); panel(); }

  // ── its place in Settings ──
  function panel(){
    var p = d.getElementById("smoothPanel"); if (!p) return; var s = got(), on = s && s.left, last = read(LAST, localStorage);
    p.innerHTML = "<h2>" + (root.TPIcons ? TPIcons.html("clock") : "") + "<span>" + esc(t("h")) + '</span></h2><p class="note u-flat">' + esc(t(on ? "runs" : "note")) + '</p><div class="btn-row"><button type="button" data-sm="' + (on ? "stop" : "start") + '"' + (on ? "" : ' class="primary"') + ">" + esc(t(on ? "stop" : "start")) + "</button>" + (last && !on ? '<button type="button" data-sm="last">' + esc(t("last")) + "</button>" : "") + "</div>";
  }
  var P = d.getElementById("smoothPanel");
  if (P){ P.addEventListener("click", function(e){ var b = e.target.closest("[data-sm]"); if (!b) return; var k = b.getAttribute("data-sm"); if (k === "start") begin(); else if (k === "stop") end(); else result(read(LAST, localStorage)); }); d.addEventListener("tp-lang-change", panel); panel(); }
  Object.assign(root.TPSmooth, { begin: begin, end: end, result: result, state: got });
})(typeof window !== "undefined" ? window : globalThis);
