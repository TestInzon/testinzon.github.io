// check-v2450 — the menu's Study/Games disclosure groups (v2.45.0).
// node tests/check-v2450.js — static pins + a behaviour walk of nav-groups.js on a stub DOM.
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
// v2.46.2: pages link local files with ?v= cache-busters; the pins read them without.
const read = f => { const t = fs.readFileSync(path.join(root, f), "utf8"); return /\.html$/.test(f) ? t.replace(/\?v=[\w.]+"/g, '"') : t; };
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const live = ["index.html","home.html","friends.html","profile.html","settings.html","origin.html","fast-victorious.html","stamp.html"];
for (const p of live){ const h = read(p); check(p + " loads nav-groups.css and nav-groups.js", /href="nav-groups\.css"/.test(h) && /src="nav-groups\.js"/.test(h)); }
for (const p of ["impostor.html","messages.html"]) check("dormant " + p + " untouched", !/nav-groups/.test(read(p)));
const common = read("app-common.js"), origin = read("origin.html");
// Same structure in the hub shell and Origin's mirror (shell parity)
function shape(src){
  return { study: /data-group="study"/.test(src) || /group\("study"/.test(src),
           games: /data-group="games"/.test(src) || /group\("games"/.test(src),
           settingsAfterDivider: /sb-divider[\s\S]{0,200}settings\.html/.test(src),
           noOldLabels: !/class="sb-group-label"|'<div class="sb-group-label">'/.test(src) };
}
for (const [n, src] of [["hub", common], ["origin", origin]]){
  const s = shape(src);
  check(n + ": Study group", s.study); check(n + ": Games group", s.games);
  check(n + ": Settings is a plain row after the groups", s.settingsAfterDivider);
  check(n + ": old flat group labels gone", s.noOldLabels);
}
check("origin: Origin item inside the Study group", /id="sbGrp-study"[\s\S]{0,200}href="origin\.html"/.test(origin));
check("origin: both games inside the Games group", /id="sbGrp-games"[\s\S]{0,400}fast-victorious\.html[\s\S]{0,300}stamp\.html/.test(origin));
const css = read("nav-groups.css");
check("css: reduced motion turns the reveal off", /prefers-reduced-motion[\s\S]*sb-group-items[\s\S]*transition:none/.test(css));
check("css: no animation on first paint (.is-ready gate)", /:not\(\.is-ready\)/.test(css));

// ── behaviour walk on a stub DOM ──
function el(cls, attrs){ const e = { cls: new Set(cls.split(" ").filter(Boolean)), attrs: Object.assign({}, attrs || {}), kids: [], parent: null,
  classList: null, setAttribute(k, v){ this.attrs[k] = String(v); }, getAttribute(k){ return k in this.attrs ? this.attrs[k] : null; },
  removeAttribute(k){ delete this.attrs[k]; }, appendChild(c){ c.parent = this; this.kids.push(c); return c; },
  contains(x){ for (let p = x; p; p = p.parent) if (p === this) return true; return false; },
  closest(sel){ const c = sel.replace(/^\./, ""); for (let p = this; p; p = p.parent) if (p.cls.has(c)) return p; return null; },
  querySelector(sel){ return this.querySelectorAll(sel)[0] || null; },
  querySelectorAll(sel){ const out = []; const parts = sel.split(",").map(s => s.trim());
    const walk = n => { for (const k of n.kids){ if (parts.some(p => match(k, p))) out.push(k); walk(k); } }; walk(this); return out; } };
  e.classList = { add: c => e.cls.add(c), remove: c => e.cls.delete(c), contains: c => e.cls.has(c), toggle: (c, on) => { if (on === undefined) on = !e.cls.has(c); on ? e.cls.add(c) : e.cls.delete(c); return on; } };
  return e; }
function match(n, sel){ const m = sel.match(/^\.([\w-]+)(?:\.([\w-]+))?(?:\[aria-current='page'\])?$/); if (!m) return false;
  if (!n.cls.has(m[1])) return false; if (m[2] && !n.cls.has(m[2])) return false; if (/aria-current/.test(sel) && n.attrs["aria-current"] !== "page") return false; return true; }
function build(activeIn){
  const doc = el(""); const groups = {};
  for (const k of ["study","games"]){
    const g = doc.appendChild(el("sb-group", { "data-group": k })); const head = g.appendChild(el("sb-group-head")); const items = g.appendChild(el("sb-group-items", { inert: "" }));
    const inner = items.appendChild(el("sb-group-inner")); inner.appendChild(el("sb-item" + (activeIn === k ? " active" : ""))); groups[k] = { g, head, items };
  } return { doc, groups }; }
function run(activeIn, store){
  const { doc, groups } = build(activeIn); const listeners = {};
  const document = Object.assign(doc, { readyState: "complete", getElementById: () => null, addEventListener: (t, f) => { listeners[t] = f; } });
  const ctx = { document, window: { matchMedia: () => ({ matches: true }), sessionStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } }, MutationObserver: null },
    setTimeout: (f) => { f(); return 1; }, clearTimeout: () => {} };
  vm.createContext(ctx); vm.runInContext(read("nav-groups.js"), ctx);
  return { groups, listeners };
}
const js = read("nav-groups.js");
check("timing: 300ms hover-intent pause and 500ms close (NN/g)", /HOVER_OPEN_MS = 300, HOVER_CLOSE_MS = 500/.test(js));
check("css: longest item reveal stays within 300ms", /nth-child\(3\)\{ transition-delay:\.09s/.test(css) && /transform \.2s/.test(css));
check("v2.45.1: hub group heads use the same icon slot as the rows", /'<span class="sb-icon">' \+ icon \+ '<\/span><span class="sb-label sb-group-title">'/.test(common) && /group\("study", rrgIc\("book"\), rrgT\("nav\.study"\)/.test(common));
check("v2.45.1: Origin group heads use the same icon slot", (origin.match(/<span class="sb-icon"><span class="tp-ic tp-ic-(book|gamepad)" aria-hidden="true"><\/span><\/span><span class="sb-label sb-group-title" data-i18n="nav\.(study|games)">/g) || []).length === 2);
check("v2.45.1: nav.study / nav.games strings in both tables", (common.match(/"nav\.(study|games)":/g) || []).length === 2 && (origin.match(/"nav\.(study|games)":/g) || []).length === 2);
let store = {};
let w = run("games", store);
check("walk: the group holding the current page starts open", w.groups.games.g.cls.has("is-open") && w.groups.games.head.attrs["aria-expanded"] === "true" && !("inert" in w.groups.games.items.attrs));
check("walk: the other group starts closed and inert", !w.groups.study.g.cls.has("is-open") && "inert" in w.groups.study.items.attrs);
w.listeners.mouseover({ target: w.groups.study.head });
check("walk: hover opens a closed group", w.groups.study.g.cls.has("is-open"));
w.listeners.mouseout({ target: w.groups.study.head, relatedTarget: null });
check("walk: leaving a hover-opened group closes it", !w.groups.study.g.cls.has("is-open"));
w.listeners.click({ target: w.groups.study.head });
check("walk: click opens and pins", w.groups.study.g.cls.has("is-open") && JSON.parse(store.tpNavPinned).study === true);
w.listeners.mouseout({ target: w.groups.study.head, relatedTarget: null });
check("walk: a pinned group stays open when the pointer leaves", w.groups.study.g.cls.has("is-open"));
w.listeners.click({ target: w.groups.study.head });
check("walk: a second click closes it", !w.groups.study.g.cls.has("is-open"));
w.listeners.mouseover({ target: w.groups.study.head }); w.listeners.click({ target: w.groups.study.head });
check("walk: click after a hover-open pins it open (not a close)", w.groups.study.g.cls.has("is-open"));
w.listeners.keydown({ key: "Escape", target: w.groups.study.head });
check("walk: Escape closes an open group", !w.groups.study.g.cls.has("is-open"));
w.listeners.keydown({ key: "Escape", target: w.groups.games.head });
check("walk: Escape leaves the current page's group open", w.groups.games.g.cls.has("is-open"));
w.listeners.click({ target: w.groups.study.head });
w = run("games", store);
check("walk: a pin survives the hub's re-render / next page", w.groups.study.g.cls.has("is-open"));
console.log("check-v2450: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
