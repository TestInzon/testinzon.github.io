// tests/check-v2-at-once.js: every page asks for all of its scripts at once (v2.771.0).
// The line that says what may run here (Content-Security-Policy) stops the browser from looking ahead: from there on each script was asked for only when the
// one before it had come, fifty to sixty in a row. So tools/files.js writes one line into every page that names them all; every release goes through it.
const fs = require("fs"), path = require("path"), F = require("../tools/files.js"), root = F.root, bad = []; let ok = 0;
const check = (n, y, x) => { if (y) ok++; else bad.push(n + (x ? ": " + x : "")); }, read = f => fs.readFileSync(path.join(root, f), "utf8");
for (const f of F.pages()){
  const h = read(f), own = [...h.matchAll(/<script src="([^"]+)"([^>]*)>/g)].filter(m => !/\basync\b/.test(m[2])).map(m => m[1]), m = /<script>\/\* all at once[^\n]*<\/script>\n/.exec(h); check(f + ": the list is there once (twice, with two numbers, every large file comes twice: 30 Dec 2026, 13 Overworld fetched 600 KB too much)", h.split("all at once: every script").length < 3);
  if (own.length < 8){ check(f + " is small and has no list", !m); continue; }
  check(f + ": has its list", !!m); if (!m) continue; check(f + ": the list is as tools/files.js writes it (node tools/files.js)", F.early(f, h) === h);
  check(f + ": it stands after what may run here and after the snippet for a lost file, and before the first script", h.indexOf("Content-Security-Policy") < m.index && h.indexOf("A file that didn't come") < m.index && m.index < h.indexOf("<script src="));
  /* run it as the page does: which addresses does it ask for? */
  const asked = []; new Function("document", "window", "localStorage", "innerWidth", "innerHeight", "navigator", m[0].replace(/^<script>|<\/script>\n$/g, ""))({ createElement: () => ({}), head: { appendChild: e => asked.push(e) } }, { DecompressionStream: 1 }, { tp_gfx: "high" }, 1280, 720, { hardwareConcurrency: 8 });
  const js = asked.filter(e => e.as === "script" && !e.crossOrigin).map(e => e.href); check(f + ": exactly its own scripts, each once", js.join() === own.join(), own.filter(u => !js.includes(u)).concat(js.filter(u => !own.includes(u))).join(" "));
  for (const e of asked) if (!/^https:/.test(e.href)) check(f + ": " + e.href + " is there", fs.existsSync(path.join(root, e.href.split("?")[0])));
  /* before the viewport line a phone calls its window 980 wide: whoever asks for a size there asks the screen too, or only for tall or wide (Jan 2 2027: small phones fetched 873 KB of the village for nothing) */
  const early = h.slice(0, h.indexOf('<meta name="viewport"')).replace(/Math\.min\(innerWidth, innerHeight, screen\.width, screen\.height\)/g, "").replace(/innerWidth \/ innerHeight/g, ""); check(f + ": no size of the window before the viewport line", !/innerWidth|innerHeight|clientWidth|matchMedia/.test(early.replace(/\/\*[^]*?\*\//g, "")));
  if (f === "square.html") for (const [who, w, hh, scr, cores, want] of [["a small phone", 980, 2121, { width: 390, height: 844 }, 4, "square-light"], ["a strong phone", 980, 2121, { width: 390, height: 844 }, 8, "square"], ["a computer", 1280, 720, { width: 1280, height: 800 }, 4, "square"]]){
    const got = []; new Function("document", "window", "localStorage", "innerWidth", "innerHeight", "screen", "navigator", m[0].replace(/^<script>|<\/script>\n$/g, ""))({ createElement: () => ({}), head: { appendChild: e => got.push(e.href) } }, { DecompressionStream: 1 }, {}, w, hh, scr, { hardwareConcurrency: cores });
    check("the village on " + who + ": one file, the right one", got.filter(u => /places3d/.test(u)).join() === "places3d/" + want + ".w3d.gz?v=" + F.places(), got.filter(u => /places3d/.test(u)).join());
  }
  check(f + ": nothing twice", new Set(asked.map(e => e.href)).size === asked.length);
  if (f === "square.html"){ const l = asked.map(e => e.href); check("the village: its drawing and the place itself are on the list", l.some(u => /^square-walk\.js/.test(u)) && l.some(u => /^characters3d\.js/.test(u)) && l.includes("places3d/square.w3d.gz?v=" + F.places()), l.slice(-4).join(" ")); }
}
/* what may come next waits until the village is here */
check("ahead.js waits for a page that is still bringing its place", /TPComing/.test(read("ahead.js")) && /TPComing = function/.test(read("square.js")));
/* a name over a head: its size is asked only when it changes, or the page is laid out again for each person in every picture */
{ const s = read("square.js"), a = s.indexOf("function tagsDraw"), t = s.slice(a, s.indexOf("\n}", a)); check("names over heads: sizes are kept", (t.match(/measured\(t\)/g) || []).length === 2 && !/t\.offsetWidth/.test(t.split("t._w = t._w || t.offsetWidth").join("")) /* asked once and kept: fine */ && /t\._k !== key[^\n]*measured\(t\)/.test(t) && /_h !== h\)\{[^\n]*measured\(t\)/.test(t)); }
console.log(bad.length ? "FAIL\n  " + bad.join("\n  ") : "ok: " + ok + " checks"); process.exit(bad.length ? 1 : 0);
