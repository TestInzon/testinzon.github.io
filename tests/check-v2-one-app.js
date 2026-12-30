// check-v2-one-app — the site as one app (one-app.js, docs/ONE-APP.md). The owner, 26 December 2026: "make it so that the game runs like a
// seamless app instead of separate webpages". Reads every page and script and fails at once when a new one would break it inside:
// a page nobody told one-app.js about, a script that reaches for the window outside, a goodbye on unload, a speaker of its own.
// What it does in a browser: tests/one-app.mjs.
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8"), bare = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'\\])\/\/.*$/gm, "$1");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x && x.length ? ": " + [].concat(x).slice(0, 5).join(" | ") : "")); } };
const one = read("one-app.js"), pages = fs.readdirSync(root).filter(f => f.endsWith(".html"));
/* Pages that stay outside, each with its reason */
const OUTSIDE = {
  index: "Google's sign-in page refuses to open in a frame, and the browser brings the person back to this one",
  add: "the friend's link: whoever has no account goes on to the sign-in page, and comes back here from it",
  emailed: "an email opens it in a tab of its own, only to say that this tab can be closed",
  busy: "the owner's own page", admin: "the owner's own page",
  showdown: "an old address: it only leads on to Fast & Victorious"
};
const list = [...one.match(/var PAGES = \[([^\]]+)\]/)[1].matchAll(/"([a-z-]+)"/g)].map(m => m[1]);
check("the switch is one word", /^\s*var ON = "(all|ask|off)";/m.test(one));
check("every page is either inside or outside, with a reason (one-app.js, PAGES)", pages.every(p => { const n = p.slice(0, -5); return list.includes(n) !== !!OUTSIDE[n]; }), pages.filter(p => list.includes(p.slice(0, -5)) === !!OUTSIDE[p.slice(0, -5)]));
check("every page on the list is there", list.every(n => pages.includes(n + ".html")), list.filter(n => !pages.includes(n + ".html")));
check("a reason only for pages there are", Object.keys(OUTSIDE).every(n => pages.includes(n + ".html")));
for (const p of pages.filter(p => p !== "showdown.html" && p !== "busy.html")){ const h = read(p), at = h.indexOf('<script src="one-app.js?v=');
  check(p + ": one-app.js is the first of our files, before anything that is drawn or run", at > 0 && !/<script[^>]*\ssrc=|<link[^>]*rel="stylesheet"/.test(h.slice(0, at)) && /^<script src="one-app\.js\?v=[\d.]+"><\/script>\s*<script src="keyboard\.js/.test(h.slice(at)));
  check(p + ": the phone's keyboard and size line stands before it, for the page that stays", /<meta name="viewport"[^>]*interactive-widget=resizes-content/.test(h.slice(0, at))); }
/* scripts that would mean something else inside */
const scripts = [...fs.readdirSync(root).filter(f => /\.js$/.test(f) && f !== "one-app.js"), ...fs.readdirSync(path.join(root, "impostor-3d")).filter(f => /\.js$/.test(f)).map(f => "impostor-3d/" + f)];
const code = f => bare(/\.html$/.test(f) ? [...read(f).matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).join("\n") : read(f));
const TOP = { "safe.js": 1, "visits.js": 1 };   // both know: safe.js lets our own frame through, visits.js counts the page inside
const all = [...scripts, ...pages].map(f => [f, code(f)]);
check("nothing reaches for the window outside (window.top, window.parent)", all.every(([f, c]) => TOP[f] || !/\bwindow\.(top|parent)\b|\bparent\.(document|location|postMessage)\b|\btop\.(document|location)\b/.test(c)), all.filter(([f, c]) => !TOP[f] && /\bwindow\.(top|parent)\b|\bparent\.(document|location|postMessage)\b|\btop\.(document|location)\b/.test(c)).map(x => x[0]));
check("goodbyes are said on pagehide, never on unload", all.every(([f, c]) => !/addEventListener\(\s*["']unload["']|\bonunload\s*=/.test(c)), all.filter(([f, c]) => /addEventListener\(\s*["']unload["']|\bonunload\s*=/.test(c)).map(x => x[0]));
check("no link opens in the window outside", all.every(([f]) => !/target=["']_(top|parent)["']/.test(read(f))));
const OWN = { "sfx.js": 1, "race3d.js": 1, "music.js": 1 };   // race3d.js: the engines, only while a race is on
check("one speaker: no script makes an AudioContext or a track of its own", all.every(([f, c]) => OWN[f] || !/new \(?(window\.)?(webkit)?AudioContext|new Audio\(/.test(c)), all.filter(([f, c]) => !OWN[f] && /new \(?(window\.)?(webkit)?AudioContext|new Audio\(/.test(c)).map(x => x[0]));
check("and the speaker is the one that stays", /stay \? stay\.AC/.test(read("sfx.js")) && /new stay\.Audio\(\)/.test(read("music.js")) && /stay\.hand\(/.test(read("sfx.js")) && /stay\.hand\(/.test(read("music.js")));
check("Firebase is only ever reached through RRG.init and Origin's own start, which wait while a page is made ready", all.filter(([f, c]) => /firebase\.initializeApp\(/.test(c)).every(([f]) => ["app-common.js", "origin.html", "conn.js", "plain.js", "impostor.html"].includes(f)), all.filter(([f, c]) => /firebase\.initializeApp\(/.test(c)).map(x => x[0]));
for (const [f, fn] of [["stamp.html", "mpInit"], ["fast-victorious.html", "mpInit"], ["impostor.html", "impInit"]]) check(f + ": " + fn + " waits too", new RegExp("function " + fn + "\\(\\)\\{\\s*if \\(document\\.prerendering\\)\\{ document\\.addEventListener\\(\"prerenderingchange\", " + fn).test(read(f)));
check("RRG.init waits", /RRG\.init = function\(\)\{[\s\S]{0,1600}?if \(document\.prerendering\)\{/.test(read("app-common.js")));
check("moving is one function", /TPInside\.go\(url, !step\)/.test(read("app-common.js")) && /if \(window\.TPInside\) return;/.test(read("app-common.js")));
check("visits are counted inside too, and once", /window\.top !== window && !window\.TPInside/.test(read("visits.js")));
check("the browser check runs at every release", /one node tests\/one-app\.mjs/.test(read("tests/run-all.sh")));
/* the switch itself, tried out: who gets the one page? */
const who = (o, on) => { const L = Object.assign({}, o.ls), S = Object.assign({}, o.ss); let wrote = ""; const st = m => ({ getItem: k => k in m ? m[k] : null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, key: i => Object.keys(m)[i], get length(){ return Object.keys(m).length; } });
  const el = () => ({ style: {}, classList: { add(){}, remove(){} }, setAttribute(){}, append(){}, appendChild(){}, insertBefore(){}, addEventListener(){}, remove(){} }), href = "https://testinzon.github.io" + (o.at || "/home.html");
  const w = { location: { href, origin: "https://testinzon.github.io", hostname: o.robot === "here" ? "127.0.0.1" : "testinzon.github.io", replace(){} }, localStorage: st(L), sessionStorage: st(S), history: { state: null, replaceState(s, t, u){ if (u) w.location.href = u; }, pushState(){} }, addEventListener(){}, performance: { now: () => 0, timeOrigin: 0, getEntriesByType: () => [{ type: "navigate" }] } };
  w.top = o.framed ? { get location(){ throw new Error("another site"); } } : w; w.window = w; const d = { write: s => { wrote = s; }, createElement: el, head: el(), documentElement: Object.assign(el(), { inert: false }), addEventListener(){} };
  vm.runInNewContext(one.replace(/var ON = "\w+";/, 'var ON = "' + on + '";'), Object.assign(w, { document: d, navigator: Object.assign({ webdriver: !!o.robot, onLine: true }, o.apple ? { standalone: false, maxTouchPoints: 5 } : {}), URL, setTimeout(){}, clearTimeout(){}, setInterval(){}, clearInterval(){} })); return /plaintext/.test(wrote); };
const me = { ls: { tp_one: "1" } };
check("off: nobody", !who({}, "off") && !who(me, "off")); check("ask: only whoever asked", !who({}, "ask") && who(me, "ask") && who({ at: "/home.html?one=1" }, "ask") && !who({ ls: { tp_one: "1" }, at: "/home.html?one=0" }, "ask"));
check("all: everybody, our own browser on Test too, but not whoever said no, our checks on their own computer, an iPhone, a tab where it failed", who({}, "all") && who({ robot: 1 }, "all") && !who({ ls: { tp_one: "0" } }, "all") && !who({ robot: "here" }, "all") && !who({ apple: 1 }, "all") && who({ apple: 1, ls: { tp_one: "1" } }, "all") && !who({ ss: { tp_one_off: "1:" + Date.now() } }, "all"));
check("a tab where it failed tries again after five minutes, and no more after the third time", who({ ss: { tp_one_off: "1:" + (Date.now() - 4e5) } }, "all") && !who({ ss: { tp_one_off: "3:" + (Date.now() - 4e5) } }, "all"));
check("the pages outside stay outside", !who({ at: "/" }, "all") && !who({ at: "/index.html" }, "all") && !who({ at: "/emailed.html" }, "all")); check("an invite's address too comes inside, and the address without .html", who({ at: "/stamp.html?code=ABCDEF" }, "all") && who({ at: "/impostor?code=ABCDEF" }, "all"));
check("somebody else's site gets nothing", !who({ framed: 1 }, "all"));
console.log("check-v2-one-app: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
