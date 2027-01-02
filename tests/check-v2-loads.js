// check-v2-loads — every page can load all of its scripts together. Takes some seconds, needs no browser, and is asked before EVERY push (tools/hooks/pre-push).
// Root cause: on 28 December 2026 three uploads within an hour carried a half joined file (v2.732.0, v2.736.0 square.js and square-water.js, v2.741.0
// CHANGELOG.md). Several people's changes were joined by a script that wrote "conflicts" and went on; the checks said FAIL and the upload went on as well.
// The village didn't open for eight minutes.
// Fails if:  1. a file still has the marks of an unfinished merge
//            2. a page, a script or a style asks for a script or a style that isn't there
//            3. a script can't be read, or a module asks another for a name that it doesn't give
//            4. a name is used that no file of ours and no browser defines (what a merge drops), or that nothing this page loads defines
//            5. the scripts of a page break when they are run one after the other in the page's own order, or two of them declare the same name
//               or a script has two functions of one name beside each other
//            6. the ?v= numbers, release.js, the changelog and files.json don't fit each other
//   node tests/check-v2-loads.js          TP_ROOT=… another copy          MOST=200 all it finds          A name of the browser it doesn't know yet: into KNOWN, below
"use strict";
const cp = require("child_process"), fs = require("fs"), path = require("path"), vm = require("vm");
if (!vm.SourceTextModule){ const r = cp.spawnSync(process.execPath, ["--experimental-vm-modules", "--expose-internals", "--no-warnings", __filename], { stdio: "inherit" }); process.exit(r.status === null ? 1 : r.status); }
let acorn = null; try { acorn = require("internal/deps/acorn/acorn/dist/acorn"); } catch(e){}
const root = process.env.TP_ROOT || path.join(__dirname, ".."), at = f => path.join(root, f), text = new Map(), read = f => { if (!text.has(f)) text.set(f, fs.readFileSync(at(f), "utf8")); return text.get(f); }, LIST = new Set(process.env.TP_LIST ? fs.readFileSync(process.env.TP_LIST, "utf8").split("\n") : []) /* the push looks at a copy without the pictures: their names */, there = f => fs.existsSync(at(f)) || !/\.(js|css)$/.test(f) && LIST.has(f), T0 = Date.now();
let pass = 0, fail = 0; const told = new Set(), check = (n, ok) => { if (ok) pass++; else if (!told.has(n)){ told.add(n); fail++; if (fail < +(process.env.MOST || 40)) console.log("FAIL  " + n); } };
const all = []; (function walk(d){ for (const e of fs.readdirSync(at(d || "."), { withFileTypes: true })){ const p = d ? d + "/" + e.name : e.name; if (e.isDirectory()){ if (!/^(\.git|node_modules|assets|\.claude)$/.test(e.name)) walk(p); } else all.push(p); } })("");

// 1. No unfinished merge
all.filter(f => /\.(m?js|css|html|json|py|sh|md|txt|webmanifest)$/.test(f)).forEach(f => check("an unfinished merge in " + f, !/^(<{7}|>{7}|\|{7})( |$)/m.test(read(f))));
// and no work that has slipped behind a "//" (v2.1157.0, 2 January 2027: a comment got longer and took the next line's "await ..." with it. Nothing broke, every 3D place only stood still again until the chip was done)
const SLIPPED = /[;{})\s]\/\/ .*(\bawait [\w.]+\(|\breturn;|\); ?(if|for|const|let) ?).*;\s*$/; all.filter(f => /\.(js|html)$/.test(f) && !/^(tests|tools|docs|vendor|testing)\//.test(f)).forEach(f => read(f).split("\n").forEach((l, i) => check("work behind a // in " + f + ":" + (i + 1), !(l.includes("//") && SLIPPED.test(l)))));

// 2. The pages and what they ask for
const ours = f => !/^(tests|tools|docs|vendor|testing)\//.test(f), scripts = all.filter(f => /\.js$/.test(f) && ours(f)), pages = all.filter(f => /^[\w-]+\.html$/.test(f)), bare = u => u.replace(/[?#].*$/, ""), away = u => /^(https?:)?\/\/|^(data|blob|mailto):/.test(u);
const units = new Map(), made = [];                 // a unit: a script file, or one between the tags of a page
function unit(name, code, module){ const u = { name, code, module: !!module, asks: [], free: new Map(), asked: new Set(), gives: new Set(), top: new Map() }; made.push(u); return u; }
for (const f of scripts) units.set(f, unit(f, read(f), /^\s*(import\s*[\w{*'"]|export\s)/m.test(read(f).replace(/\/\*[\s\S]*?\*\//g, ""))));
const P = pages.map(p => { const h = read(p).replace(/<!--[\s\S]*?-->/g, ""), run = []; let n = 0;
  for (const m of h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)){ const src = /\bsrc="([^"]+)"/.exec(m[1]), type = (/\btype="([^"]+)"/.exec(m[1]) || [])[1] || "";
    if (src){ if (away(src[1])) continue; const f = bare(src[1]); check(p + " asks for " + f + ", which isn't there", there(f)); if (units.has(f)) run.push(units.get(f)); }
    else if (!type || /javascript|^module$/.test(type)){ const u = unit(p + " (script " + ++n + ")", m[2], type === "module"); u.inline = true; run.push(u); } }
  for (const m of h.matchAll(/<link\b[^>]*\bhref="([^"]+)"/g)) if (!away(m[1])) check(p + " asks for " + bare(m[1]) + ", which isn't there", there(bare(m[1])));
  for (const m of h.replace(/<script\b[\s\S]*?<\/script>/g, "").matchAll(/\son[a-z]+="([^"]+)"/g)){ const u = unit(p + " (" + m[1].slice(0, 40) + ")", "(function(event){" + m[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&") + "\n})", false); u.inline = u.press = true; run.push(u); }
  return { name: p, run }; });

// 3. Reading them: what each one names, declares and asks for
let WIN = new Set(); const isWin = n => n && (n.type === "ThisExpression" || n.type === "Identifier" && /^(window|self|globalThis)$/.test(n.name) || n.type === "ConditionalExpression" && (isWin(n.consequent) || isWin(n.alternate)) || n.type === "LogicalExpression" && isWin(n.left));      // … and what else a file calls the window: (function(w){ … })(window)
function aliases(n){ if (n.type === "CallExpression" && /^(Arrow)?FunctionExpression$/.test(n.callee.type)) n.callee.params.forEach((p, i) => { if (p.type === "Identifier" && isWin(n.arguments[i])) WIN.add(p.name); }); if (n.type === "VariableDeclarator" && n.id.type === "Identifier" && n.init && n.init.type !== "ThisExpression" && isWin(n.init)) WIN.add(n.id.name); for (const k in n){ const c = n[k]; if (Array.isArray(c)) c.forEach(x => x && x.type && aliases(x)); else if (c && c.type) aliases(c); } }
function names(p, f){ if (!p) return; if (p.type === "Identifier") f(p.name); else if (p.type === "ObjectPattern") p.properties.forEach(q => names(q.type === "RestElement" ? q.argument : q.value, f)); else if (p.type === "ArrayPattern") p.elements.forEach(q => names(q, f)); else if (p.type === "AssignmentPattern") names(p.left, f); else if (p.type === "RestElement") names(p.argument, f); }
function study(u){
  let tree; try { tree = acorn.parse(u.code, { ecmaVersion: "latest", sourceType: u.module ? "module" : "script", allowHashBang: true }); } catch(e){ return check(u.name + " can't be read: " + e.message, false); } pass++;
  WIN = new Set(["window", "self", "globalThis"]); aliases(tree); const top = { v: new Set(), up: null, fn: true }, use = [];
  const each = (n, s) => { for (const k in n){ if (k === "type" || k === "start" || k === "end") continue; const c = n[k]; if (Array.isArray(c)) c.forEach(x => x && x.type && go(x, s)); else if (c && c.type) go(c, s); } };
  const dec = (s, name) => s.v.add(name), fnOf = s => { while (!s.fn) s = s.up; return s; }, block = s => ({ v: new Set(), up: s, fn: false });
  /* two functions of one name side by side: the later one silently takes the place of the earlier one (30 Dec 2026: a new ashore() in square.js, and whoever got into a boat fell out of it) */ const twice = (k, own, n) => { check(u.name + " has two functions called " + k + " beside each other, the first is never used", !own.has(k)); own.add(k); };
  const hoist = (L, s) => { const own = new Set(); L.forEach(n => { if (n && n.type === "FunctionDeclaration" && n.id) twice(n.id.name, own, n); const d = n && /^Export/.test(n.type) ? n.declaration : n; if (d && (d.type === "FunctionDeclaration" || d.type === "ClassDeclaration") && d.id){ dec(s, d.id.name); if (s === top) u.top.set(d.id.name, d.type === "ClassDeclaration" ? "let" : "var"); } }); };
  const parts = (p, s) => { if (!p) return; if (p.type === "ObjectPattern") p.properties.forEach(q => { if (q.type === "RestElement") return parts(q.argument, s); if (q.computed) go(q.key, s); parts(q.value, s); }); else if (p.type === "ArrayPattern") p.elements.forEach(q => parts(q, s)); else if (p.type === "AssignmentPattern"){ parts(p.left, s); go(p.right, s); } else if (p.type === "RestElement") parts(p.argument, s); else if (p.type === "MemberExpression") go(p, s); };
  const gives = n => { if (n.type === "MemberExpression" && n.object.type === "Identifier" && WIN.has(n.object.name)) u.gives.add(n.computed ? n.property.value : n.property.name); };
  function func(n, s){ const f = { v: new Set(["arguments"]), up: s, fn: true }; if (n.type === "FunctionExpression" && n.id) dec(f, n.id.name); n.params.forEach(p => names(p, x => dec(f, x))); n.params.forEach(p => parts(p, f)); if (n.body.type === "BlockStatement"){ hoist(n.body.body, f); n.body.body.forEach(x => go(x, f)); } else go(n.body, f); }
  function go(n, s){ switch (n.type){
    case "Identifier": use.push([n.name, s, n.start]); return;
    case "FunctionDeclaration": case "FunctionExpression": case "ArrowFunctionExpression": func(n, s); return;
    case "ClassDeclaration": case "ClassExpression": { const c = block(s); if (n.id) dec(c, n.id.name); if (n.superClass) go(n.superClass, s); n.body.body.forEach(m => { if (m.type === "StaticBlock") return go({ type: "BlockStatement", body: m.body }, c); if (m.computed) go(m.key, c); if (m.value) go(m.value, c); }); return; }
    case "VariableDeclaration": { const where = n.kind === "var" ? fnOf(s) : s; n.declarations.forEach(d => { names(d.id, x => { dec(where, x); if (where === top) u.top.set(x, n.kind === "var" ? "var" : "let"); }); parts(d.id, s); if (d.init) go(d.init, s); }); return; }
    case "BlockStatement": { const b = block(s); hoist(n.body, b); n.body.forEach(x => go(x, b)); return; }
    case "ForStatement": case "ForInStatement": case "ForOfStatement": case "SwitchStatement": { const b = block(s); if (n.cases) n.cases.forEach(c => hoist(c.consequent, b)); each(n, b); return; }
    case "CatchClause": { const b = block(s); names(n.param, x => dec(b, x)); go(n.body, b); return; }
    case "MemberExpression": go(n.object, s); if (n.computed) go(n.property, s); else if (n.object.type === "Identifier" && WIN.has(n.object.name)) u.asked.add(n.property.name); return;
    case "Property": if (n.computed) go(n.key, s); go(n.value, s); return;
    case "LabeledStatement": go(n.body, s); return;
    case "BreakStatement": case "ContinueStatement": case "MetaProperty": return;
    case "UnaryExpression": if (n.operator === "typeof" && n.argument.type === "Identifier"){ u.asked.add(n.argument.name); return; } go(n.argument, s); return;
    case "AssignmentExpression": { gives(n.left); if (n.left.type === "Identifier" && n.operator === "=") use.push([n.left.name, s, n.start, true]); else if (/Pattern$/.test(n.left.type)){ parts(n.left, s); names(n.left, x => use.push([x, s, n.start, true])); } else go(n.left, s); go(n.right, s); return; }
    case "CallExpression": { const c = n.callee; if (c.type === "MemberExpression" && c.object.name === "Object" && n.arguments[0] && WIN.has(n.arguments[0].name)){ const a = n.arguments[1]; if (c.property.name === "defineProperty" && a.type === "Literal") u.gives.add(a.value); if (c.property.name === "assign" && a && a.type === "ObjectExpression") a.properties.forEach(q => q.key && u.gives.add(q.key.name || q.key.value)); } each(n, s); return; }
    case "ImportDeclaration": n.specifiers.forEach(x => dec(top, x.local.name)); u.asks.push([n.source.value, true]); return;
    case "ExportNamedDeclaration": case "ExportAllDeclaration": if (n.source){ u.asks.push([n.source.value, true]); return; } if (n.declaration) go(n.declaration, s); else n.specifiers.forEach(x => use.push([x.local.name, s, n.start])); return;
    case "ImportExpression": { let a = n.source; while (a.type === "BinaryExpression") a = a.left; if (a.type === "Literal") u.asks.push([String(a.value), true]); each(n, s); return; }
    case "Literal": if (typeof n.value === "string" && n.value.length < 200) n.value.split(" ").forEach((x, i, L) => { if (/^(\.{0,2}\/)?[\w-]+(\/[\w-]+)*\.(js|css)(\?v=[\d.]*)?$/.test(x) && L.every(y => /\.(js|css)/.test(y))) u.asks.push([x, false]); }); return;
    default: each(n, s); } }
  hoist(tree.body, top); tree.body.forEach(n => go(n, top));
  for (const [name, s, i, write] of use){ let q = s; while (q && !q.v.has(name)) q = q.up; if (q) continue; if (write && !u.module) u.gives.add(name); else if (!u.free.has(name)) u.free.set(name, u.code.slice(0, i).split("\n").length); }
}
check("Node brings its own reader of scripts (node " + process.version + ")", !!acorn);
if (acorn) made.forEach(study);
const find = (from, v, rel) => { const f = bare(v), near = path.posix.normalize(path.posix.join(path.posix.dirname(from), f)), far = path.posix.normalize(f.replace(/^\//, "")); return rel || /^\.\.?\//.test(v) ? (there(near) ? near : !rel && there(far) ? far : null) : there(far) ? far : there(near) ? near : null; };
for (const u of made) u.next = u.asks.map(([v, rel]) => { if (away(v)) return null; const f = find(u.inline ? "x.html" : u.name, v, rel); if (rel || /\?v=$|^[\w-]+\.js$/.test(v) && !u.maybe) check(u.name + " asks for " + bare(v) + ", which isn't there", !!f); return f; }).filter(Boolean);

// 4. Names nobody defines
const KNOWN = new Set(Object.getOwnPropertyNames(globalThis).concat(("window self document location navigator history screen localStorage sessionStorage indexedDB caches alert confirm prompt close open focus blur stop print scroll scrollTo scrollBy getSelection getComputedStyle matchMedia requestAnimationFrame cancelAnimationFrame requestIdleCallback cancelIdleCallback addEventListener removeEventListener dispatchEvent postMessage devicePixelRatio innerWidth innerHeight outerWidth outerHeight scrollX scrollY pageXOffset pageYOffset visualViewport isSecureContext crossOriginIsolated parent top frames opener name event customElements speechSynthesis " +
  "Image Audio Option Node Element HTMLElement HTMLCanvasElement HTMLImageElement HTMLVideoElement HTMLInputElement HTMLIFrameElement HTMLScriptElement HTMLMediaElement SVGElement Document DocumentFragment Text Range Selection NodeFilter DOMParser XMLSerializer XMLHttpRequest MutationObserver ResizeObserver IntersectionObserver PerformanceObserver FileReader File FileList FontFace DataTransfer ClipboardItem Notification Worker SharedWorker ServiceWorkerRegistration OffscreenCanvas OffscreenCanvasRenderingContext2D ImageData ImageBitmap createImageBitmap Path2D CanvasRenderingContext2D WebGLRenderingContext WebGL2RenderingContext AudioContext webkitAudioContext OfflineAudioContext MediaRecorder MediaStream SpeechSynthesisUtterance CSS CSSStyleSheet DOMRect DOMPoint DOMMatrix DOMMatrixReadOnly DOMException CloseWatcher " +
  "Event CustomEvent MouseEvent KeyboardEvent PointerEvent TouchEvent WheelEvent InputEvent FocusEvent PopStateEvent StorageEvent ErrorEvent AnimationEvent TransitionEvent PageTransitionEvent Touch IDBKeyRange clients registration skipWaiting importScripts module exports require global process Buffer firebase XRWebGLLayer XRWebGLBinding ImageDecoder VideoFrame AudioListener arguments undefined NaN Infinity").split(" ")));
const giver = new Set(); made.forEach(u => { u.gives.forEach(x => giver.add(x)); if (!u.module) u.top.forEach((k, x) => giver.add(x)); });
if (acorn) for (const u of made) for (const [x, line] of u.free) check(u.name + (u.inline ? "" : ":" + line) + " uses " + x + ", which nothing defines", KNOWN.has(x) || giver.has(x));
// … and those that some file defines, but none that is ever on one page with whoever uses it: a script that fell out of its page. A file that asks first
// (window.X && …, typeof X) knows that it may be missing
const reached = L => { const seen = new Set(); L = L.slice(); while (L.length){ const u = L.pop(); if (seen.has(u)) continue; seen.add(u); (u.next || []).forEach(f => { if (units.has(f)) L.push(units.get(f)); }); } return seen; }, given = R => { const has = new Set(); R.forEach(u => { u.gives.forEach(x => has.add(x)); if (!u.module) u.top.forEach((k, x) => has.add(x)); }); return has; };
const LATER = { "visit-live.js": "TPCamera TPPhotos TPPhoto" };      // it waits until look-around.js has fetched them
/* a script that stands in the page may count on what stands there too and on what it fetches itself; one that is fetched later, on all of them */
if (acorn){ const S = P.map(p => { const R = reached(p.run); return { p, R, all: given(R), now: given(p.run), run: new Set(p.run) }; });
  for (const u of made){ const on = S.filter(q => q.R.has(u)), own = given(reached([u])); if (on.length) for (const [x, line] of u.free) if (!KNOWN.has(x) && giver.has(x)) check(u.name + (u.inline ? "" : ":" + line) + " uses " + x + ", which no page with it loads in time (" + on.slice(0, 3).map(q => q.p.name).join(", ") + ")", u.asked.has(x) || own.has(x) || (LATER[u.name] || "").split(" ").includes(x) || on.some(q => (q.run.has(u) ? q.now : q.all).has(x))); } }

// 5. Run one after the other, page by page, in a stand-in for a browser. Between the tags of a page only their names are looked at: they need the page itself
function stand(page){ const ids = new Set([...read(page).matchAll(/\bid="([^"]+)"/g)].map(m => m[1])), own = {};
  const el = () => { const e = { style: { setProperty(){}, removeProperty(){} }, dataset: {}, classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } }, children: [], childNodes: [], sheet: { cssRules: [] }, innerHTML: "", textContent: "", getContext(){ return null; }, getBoundingClientRect(){ return { width: 0, height: 0, top: 0, left: 0 }; } }; for (const k of ["setAttribute", "removeAttribute", "insertAdjacentHTML", "insertAdjacentElement", "insertBefore", "append", "prepend", "addEventListener", "removeEventListener", "focus", "remove", "dispatchEvent"]) e[k] = () => {}; for (const k of ["getAttribute", "querySelector", "closest"]) e[k] = () => null; e.querySelectorAll = e.getElementsByTagName = () => []; e.appendChild = c => c; e.hasAttribute = e.matches = e.contains = () => false; return e; };
  const kept = () => { const m = {}; return { getItem: k => k in m ? m[k] : null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, key: () => null, length: 0 }; };
  const doc = Object.assign(el(), { readyState: "loading", documentElement: el(), body: el(), head: el(), fonts: { ready: new Promise(() => {}), load: () => new Promise(() => {}), addEventListener(){} }, currentScript: null, visibilityState: "visible", hidden: false, cookie: "", title: "", getElementById: i => ids.has(i) ? own[i] || (own[i] = el()) : null, createElement: el, createElementNS: el, createTextNode: el, createDocumentFragment: el });
  const w = { document: doc, location: { pathname: "/" + page, search: "", hash: "", href: "https://x/" + page, origin: "https://x", host: "x", hostname: "x", protocol: "https:", replace(){}, assign(){}, reload(){} }, localStorage: kept(), sessionStorage: kept(), navigator: { userAgent: "node", language: "en", languages: ["en"], onLine: true, maxTouchPoints: 0 }, matchMedia: () => ({ matches: false, addEventListener(){}, removeEventListener(){}, addListener(){} }), setTimeout: () => 0, clearTimeout(){}, setInterval: () => 0, clearInterval(){}, requestAnimationFrame: () => 0, cancelAnimationFrame(){}, addEventListener(){}, removeEventListener(){}, dispatchEvent(){}, getComputedStyle: () => ({ getPropertyValue: () => "" }), fetch: () => new Promise(() => {}), Image: function(){ return el(); }, Audio: function(){ return el(); }, CustomEvent: function(){}, Event: function(){}, Element: function(){}, HTMLElement: function(){}, Node: function(){}, MutationObserver: function(){ this.observe = this.disconnect = () => {}; }, ResizeObserver: function(){ this.observe = this.disconnect = () => {}; }, IntersectionObserver: function(){ this.observe = this.disconnect = () => {}; }, console: { log(){}, warn(){}, error(){}, info(){}, debug(){} }, history: { state: null, length: 1, replaceState(){}, pushState(){}, back(){}, go(){} }, screen: { width: 1280, height: 800 }, innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1, scrollX: 0, scrollY: 0, scrollTo(){}, performance: { now: () => 0, mark(){}, getEntriesByType: () => [] }, URL, URLSearchParams, TextEncoder, TextDecoder, Blob, atob, btoa, crypto: globalThis.crypto, structuredClone };
  w.window = w.self = w.globalThis = w.top = w.parent = w; return w; }
const ready = new Map();
for (const p of P){ const w = stand(p.name), ctx = vm.createContext(w), decl = new Map();
  for (const u of p.run){ if (u.module || u.press) continue;
    for (const [x, k] of u.top){ const o = decl.get(x); if (o && o[1] !== u && (k === "let" || o[0] === "let")) check(p.name + ": " + x + " is declared in " + o[1].name + " and again in " + u.name, false); decl.set(x, [k, u]); }
    if (u.inline) continue; let err = null; try { if (!ready.has(u)) ready.set(u, new vm.Script(u.code, { filename: u.name })); w.document.currentScript = { src: "https://x/" + u.name + "?v=1.0.0", getAttribute: () => null, dataset: {} }; ready.get(u).runInContext(ctx, { timeout: 4000 }); } catch(e){ err = e; }
    check(p.name + ": " + u.name + " breaks when it loads: " + (err && err.message), !err || /of null \(/.test(err.message) /* the stand-in has nothing inside its elements */); } }

// 6. The numbers
const REL = (/\?v=(\d+\.\d+\.\d+)/.exec(read("release.js")) || [])[1]; check("release.js names a release", !!REL);
for (const f of scripts.concat(pages)) for (const m of read(f).matchAll(/([\w.\/-]+\.(?:js|css))\?v=(\d+\.\d+\.\d+)/g)) check(f + " asks for " + m[1] + " of " + m[2] + ", and the release is " + REL, m[2] === REL);
if (there("CHANGELOG.md")) check("the changelog's newest entry is " + REL, ((/^## .*?\[(\d+\.\d+\.\d+)\]/m.exec(read("CHANGELOG.md")) || [])[1]) === REL);
if (there("files.json") && there("tools/files.js")){ let j = null; try { j = JSON.parse(read("files.json")); } catch(e){} check("files.json can be read", !!j);
  if (j){ check("files.json is the one of " + REL + " (node tools/files.js)", j.v === REL); process.env.TP_ROOT = root; const F = require(at("tools/files.js")); if (F.line) for (const f of scripts.concat(pages, all.filter(f => /^[\w-]+\.css$/.test(f)))) if (!/^(sw|release)\.js$/.test(f)) check("files.json doesn't know today's " + f + " (node tools/files.js)", !j.f[f] ? /^(tests|tools|docs)\//.test(f) : j.f[f] === F.line(f)); } }

// 6b. The window in the leaves is made out of the other window's own words: when those are changed, the change must arrive in both (v2.940.0: 13 Overworld didn't open for anybody, because one of them was gone)
if (there("land-light.js")){ let L = null; try { L = new Function("COVER", read("land-light.js").replace(/^import .*$/gm, "").replace(/^export /gm, "") + "\nreturn { WINDOW, THROUGH, CROWNS };")(""); } catch(e){ check("land-light.js can be read: " + e.message, false); }
  if (L){ for (const [w] of L.CROWNS) check("land-light.js, CROWNS: WINDOW has these words exactly once: " + w, L.WINDOW.split(w).length === 2); check("land-light.js: the crowns have a window", /discard/.test(L.THROUGH)); } }

// 3b. Modules together: every name one asks another for is really given
(async () => {
  const M = new Map(), ctx = vm.createContext({}), mod = f => { if (!M.has(f)) M.set(f, new vm.SourceTextModule(f === "" ? "" : read(f), { identifier: f, context: ctx, importModuleDynamically: () => { throw 0; } })); return M.get(f); };
  for (const u of units.values()) if (u.module){ let err = null; try { const m = mod(u.name); if (m.status === "unlinked") await m.link((s, from) => { const f = find(from.identifier, s, true); if (!f) throw new Error("asks for " + s + ", which isn't there"); return mod(f); }); } catch(e){ err = e; } check(u.name + " and what it asks for don't fit: " + (err && err.message), !err); }
  if (fail > 39) console.log("… and " + (fail - 39) + " more"); console.log(`check-v2-loads: ${fail ? fail + " failed, " : ""}${pass} passed, ${pages.length} pages, ${scripts.length} scripts, ${((Date.now() - T0) / 1000).toFixed(1)} s`); process.exit(fail ? 1 : 0);
})();
