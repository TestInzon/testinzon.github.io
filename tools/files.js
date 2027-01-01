// tools/files.js: the list of the site's files (files.json), which sw.js goes by, and the switch for it.
//   node tools/files.js            writes files.json anew. Goes with every release, after its numbers have been raised.
//                                  Gives the 3D places their number too, see places(), and writes into each page which scripts
//                                  it needs, see early().
//   node tools/files.js check      says whether it is right (exit 1 if not) and writes nothing
//   node tools/files.js on         the files are kept on people's devices
//   node tools/files.js idle       nothing is kept or answered, the worker only sleeps
//   node tools/files.js off        THE WAY OUT: every device throws the kept files and the worker away, at the next page it
//                                  opens. Push it like any release. Then "on" and another push bring it back.
//   node tools/files.js size       how much there is, by folder
// A line is "path": "<sum of the content, 8 letters><size in base 36>". A script's, style's or page's sum is taken with its ?v=
// numbers left out, so raising them changes nothing. A "-" before the size: not part of "Download everything" (nobody but
// the owner opens it, or no page asks for it).
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const root = process.env.TP_ROOT || path.join(__dirname, ".."), at = f => path.join(root, f), read = f => fs.readFileSync(at(f), "utf8");
const KINDS = /\.(html|js|css|json|webmanifest|svg|png|webp|ico|mp3|gz|glb|v3d|w3d|p3d|bin|thing|room)$/, CODE = /\.(html|js|css|json|webmanifest)$/;
const NOT = /^(tests|tools|docs)\/|^(sw|release)\.js$|^(files|testing|database\.rules)\.json$|(^|\/)\./;
const LEFT = /^(avatars\/[a-z]+\.png|assets\/logo-(full|icon)\.png|assets\/logo-(full|icon)\.webp|assets\/icons\/.*\.png|admin\.(html|js)|busy\.html|showdown\.html|translations\.json)$/;
const VN = /\?v=\d+\.\d+\.\d+/g;

function names(){ return cp.execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], { cwd: root, maxBuffer: 1 << 26 }).toString().split("\0").filter(f => f && KINDS.test(f) && !NOT.test(f) && fs.existsSync(at(f))).filter((f, i, a) => a.indexOf(f) === i).sort(); }
function line(f){
  let b = fs.readFileSync(at(f)); const n = b.length; if (CODE.test(f)) b = Buffer.from(b.toString("utf8").replace(VN, "?v="));
  return crypto.createHash("sha256").update(b).digest().subarray(0, 6).toString("base64").replace(/\+/g, "-").replace(/\//g, "_") + (LEFT.test(f) ? "-" : "") + n.toString(36);
}
// The 3D places (places3d/*.w3d) are asked for with a number that follows from what is in them, so a changed place gets a new one with
// every release and nobody keeps an old place. It was raised by hand, and forgotten three times on 28 December 2026.
const PLACES = "impostor-3d/world.js", ASKS = /(VER = '\?v=)(\d+)(')/;
function places(){ const h = crypto.createHash("sha1"); fs.readdirSync(at("places3d")).filter(f => /\.w3d$/.test(f)).sort().forEach(f => h.update(f).update(fs.readFileSync(at("places3d/" + f)))); return String(1000 + parseInt(h.digest("hex").slice(0, 7), 16)); }
function asked(){ return (ASKS.exec(read(PLACES)) || [])[2]; }
function release(){ const m = /\?v=(\d+\.\d+\.\d+)/.exec(read("release.js")); return m ? m[1] : ""; }
function make(){ const l = names(); return '{"v":"' + release() + '","f":{\n' + l.map(f => JSON.stringify(f) + ":" + JSON.stringify(line(f))).join(",\n") + "\n}}\n"; }
// ── all scripts of a page at once ── (v2.771.0)
// A browser looks ahead in a page and asks for all of its scripts together. It stops doing that at the line that says what may run here (Content-Security-Policy):
// from there on each script was asked for only once the one before it had come and run, fifty to sixty in a row, every time a page came over the line. On a
// phone's line that alone took three seconds. So each page now names them itself, in one line right after the snippet about a file that didn't come. This tool
// writes it with every release; nobody has to think of it when a page gets a script. LATER: what a page asks for by itself a moment later, with all it imports.
const LATER = { "square.html": { mods: ["square-walk.js"], files: () => ["places3d/square.w3d.gz?v=" + places(), "places3d/square-light.w3d.gz?v=" + places()] } };
// Two files: the place as it is, and the smaller one for a weak device. Which one: as square.js decides it in enter(), before any script is there (tests/at-once.mjs: never both).
// This line runs before the page's viewport line, and until then a phone calls its window 980 wide: so it asks the screen as well
const WEAK = 'var weak = false; try { var g = localStorage.tp_gfx, n = (JSON.parse(localStorage.tp_ease || "null") || {}).n; weak = /^(medium|low|ultra)$/.test(g) || g !== "high" && n >= 2; } catch(e){} weak = weak || g !== "high" && Math.min(innerWidth, innerHeight, screen.width, screen.height) < 700 && (navigator.hardwareConcurrency || 4) <= 4;';
const EARLY = /<script>\/\* all at once[^]*?<\/script>\n/;
function graph(mods, html){      // modules and what they import from the start, as the page itself will ask for them
  const v = "?v=" + release(), map = {}; try { const m = JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(html)[1]).imports; Object.keys(m).forEach(k => { map[path.normalize(k)] = path.normalize(m[k]); }); } catch(e){}
  const all = []; (function go(u){ if (all.includes(u)) return; all.push(u); const src = read(u.split("?")[0]), re = /(?:^|[;\n])\s*(?:import|export)\s[^;'"]*?from\s*['"](\.{1,2}\/[^'"]+)['"]|(?:^|[;\n])\s*import\s*['"](\.{1,2}\/[^'"]+)['"]/g; let m; while ((m = re.exec(src))){ const x = path.join(path.dirname(u), m[1] || m[2]).replace(VN, v); go(map[x] || x); } }).call(null, mods[0] + v); return all;
}
function early(f, html){
  const l = [...html.matchAll(/<script src="([^"]+)"([^>]*)>/g)].filter(m => !/\basync\b/.test(m[2])).map(m => m[1]); if (l.length < 8) return html.replace(EARLY, "");
  const s = u => { const m = /^(.*)\.js\?v=\d+\.\d+\.\d+$/.exec(u); return m ? m[1] : u; }, L = LATER[f] || {}, mods = L.mods ? graph(L.mods, html).map(s) : [], files = L.files ? L.files() : [];
  const line = '<script>/* all at once: every script this page needs, or the browser fetches them one by one (tools/files.js writes this line) */(function(v, l, m, f){ function ask(u, as, x){ var e = document.createElement("link"); e.rel = "preload"; e.as = as; if (x) e.crossOrigin = "anonymous"; e.href = /\\.js$|\\?/.test(u) ? u : u + v; document.head.appendChild(e); } l.split(" ").forEach(function(u){ ask(u, "script"); });' +
    (mods.length ? ' m.split(" ").forEach(function(u){ ask(u, "script", 1); });' : "") + (files.length ? ' if (window.DecompressionStream) { ' + WEAK + ' ask(f.split(" ")[weak ? 1 : 0], "fetch", 1); }' : "") +
    ' })(".js?v=' + release() + '", "' + l.map(s).join(" ") + '"' + (mods.length || files.length ? ', "' + mods.join(" ") + '", "' + files.join(" ") + '"' : "") + ');</script>\n';
  const at = html.indexOf("</script>", html.indexOf("A file that didn't come")) + 10; if (at < 100) throw new Error(f + ": no place for the list of scripts"); const bare = html.replace(EARLY, ""); return bare.slice(0, at) + line + bare.slice(at);
}
function pages(){ return fs.readdirSync(root).filter(f => /\.html$/.test(f)); }
const SAYS = /(TPRelease = \{[^}]*files:\s*")(\w+)"/;
function mode(){ return (SAYS.exec(read("release.js")) || [])[2]; }

// ── the switch ──
const GONE = `/* sw.js, switched off (node tools/files.js off): whoever still has the worker gets this one in its place. It throws the
   kept files away and removes itself. Leave it here: a missing sw.js would leave the old worker on people's devices. */
self.addEventListener("install", function(e){ e.waitUntil(self.skipWaiting()); });
self.addEventListener("activate", function(e){
  e.waitUntil(Promise.all(["tp-files", "tp-files-meta"].map(function(k){ return caches.delete(k); })).catch(function(){}).then(function(){
    var here = new URL("./", self.location.href).href;   // the browser keeps a page for ten minutes: these are asked for anew
    return Promise.all(["", "index.html", "home.html"].map(function(p){ return fetch(here + p, { cache: "reload" }).catch(function(){}); }));
  }).then(function(){ return self.registration.unregister(); }));
});
`;
function turn(to){
  fs.writeFileSync(at("release.js"), read("release.js").replace(SAYS, "$1" + to + '"'));
  const on = to !== "off", sw = read("sw.js"), off = !/skipWaiting[\s\S]*addEventListener\("fetch"/.test(sw);
  if (!on && !off){ fs.writeFileSync(at("tools/sw-kept.js"), sw); fs.writeFileSync(at("sw.js"), GONE); }
  if (on && off){ fs.writeFileSync(at("sw.js"), read("tools/sw-kept.js")); fs.unlinkSync(at("tools/sw-kept.js")); }
  fs.writeFileSync(at("device.js"), read("device.js").replace(/, ON = (true|false);/, ", ON = " + on + ";"));
}
// Every release goes through here, so here git learns to ask tests/check-v2-loads.js before each push of this clone (tools/hooks/pre-push), whatever script sends it
function hooks(){
  if (!fs.existsSync(at("tools/hooks/pre-push"))) return; fs.chmodSync(at("tools/hooks/pre-push"), 0o755);
  try { cp.execFileSync("git", ["config", "core.hooksPath", "tools/hooks"], { cwd: root, stdio: "ignore" }); } catch(e){ console.log("tools/hooks isn't switched on: git config core.hooksPath tools/hooks"); }
}
module.exports = { places, asked, early, pages, make, names, line, release, mode, GONE, root };
if (require.main === module){
  const what = process.argv[2] || "";
  if (/^(on|idle|off)$/.test(what)) turn(what);
  if (what === "size"){ const by = {}; let all = 0, n = 0; const l = names(), has = new Set(l); l.forEach(f => { const s = line(f), k = f.includes("/") ? f.split("/")[0] : "pages and scripts", b = parseInt(s.replace(/^.{8}-?/, ""), 36); if (s[8] === "-" || has.has(f + ".gz")) return; by[k] = (by[k] || 0) + b; all += b; n++; }); Object.keys(by).sort((a, b) => by[b] - by[a]).forEach(k => console.log((by[k] / 1e6).toFixed(1).padStart(7) + " MB  " + k)); console.log((all / 1e6).toFixed(1).padStart(7) + " MB  in " + n + " files"); process.exit(0); }
  hooks();
  const right = asked() === places();
  if (!right && what !== "check") fs.writeFileSync(at(PLACES), read(PLACES).replace(ASKS, "$1" + places() + "$3"));
  const late = pages().filter(f => { const h = read(f), n = early(f, h); if (n === h) return false; if (what !== "check") fs.writeFileSync(at(f), n); return true; });
  const now = make(), was = fs.existsSync(at("files.json")) ? read("files.json") : "";
  if (what === "check"){ const ok = now === was && right && !late.length; console.log(ok ? "files.json is right" : "files.json is OLD" + (late.length ? ", and the list of scripts in " + late.join(", ") : "") + ": node tools/files.js"); process.exit(ok ? 0 : 1); }
  if (now !== was) fs.writeFileSync(at("files.json"), now);
  console.log((now === was ? "files.json was right" : "files.json written") + ", " + (now.match(/\n/g).length - 2) + " files, release " + release() + ", files are " + mode());
}
