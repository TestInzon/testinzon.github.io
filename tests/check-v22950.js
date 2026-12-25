// check-v22950.js — v2.295.0 · the dove 13 in the tab, and four app icons to pick from.
// The owner, 26 Dec 2026: "they can choose which icon to install to their phone with
// and which colour. for default favicon let's use the blue one". Fails if:
//   · a page lacks the blue dove on its white circle in the tab, still names the old icon, or the tab's icon follows the pick
//   · the first icon isn't the black line dove, or a pick isn't what gets installed (Android, iPhone, Test, Live)
//   · Chrome's offer for the icon before is still used after another is picked, or the button goes grey meanwhile
//   · an iPhone shows the steps on a page that came with another icon
//   · the pick doesn't follow the account, or stays for the next person
//   · a drawing leaves its picture, a thing's name or a line is missing in either language
// node tests/check-v22950.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x))); } };
const src = read("homescreen.js"), app = read("app-common.js"), set = read("settings.html"), css = read("app.css");

// ── the tab ──
for (const f of fs.readdirSync(root).filter(f => /\.html$/.test(f) && f !== "showdown.html")){
  const s = read(f), icons = s.match(/<link rel="(?:shortcut )?icon"[^>]*>/g) || [];
  check(f + ": the dove in its tab, drawn, and a picture for browsers that take none", icons.length === 2 && /href="assets\/favicon\.ico\?i=3" sizes="32x32"/.test(icons[0]) && /type="image\/svg\+xml" href="assets\/favicon\.svg\?i=3"/.test(icons[1]), icons);
}
for (const f of fs.readdirSync(root).filter(f => /\.(html|js|css|webmanifest)$/.test(f))) check(f + ": no icon that is gone", !/favicon-(16|32|48|512)|apple-touch-icon(-test)?\.png|homescreen\/(icon|maskable)-/.test(read(f)));
// v2.306.0, the owner, 26 Dec 2026: "maybe the favicon can be white circle with the logos on top"
const tab = read("assets/favicon.svg"), num = re => (re.exec(tab) || []).slice(1).map(Number), [vx, vy, vw, vh] = num(/viewBox="([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+)"/), [cx, cy, cr] = num(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="#FFFFFF"\/>/);
check("a white circle that fills the tab's square, first, the blue dove on it, the same on every tab", vw === vh && Math.abs(2 * cr - vw) < .2 && Math.abs(cx - cr - vx) < .2 && Math.abs(cy - cr - vy) < .2 && tab.indexOf("<circle") < tab.indexOf('<g fill="#0064D1">') && !/prefers-color-scheme|<rect/.test(tab));
{ const ends = [...tab.matchAll(/ d="([^"]+)"/g)].flatMap(m => { let x = 0, y = 0; return [...m[1].matchAll(/([MLHVC])([^MLHVCZ]*)/g)].flatMap(([, c, r]) => { const n = r.match(/\d+(\.\d+)?/g).map(Number); if (c === "H") x = n[0]; else if (c === "V") y = n[0]; else return Array.from({ length: n.length / (c === "C" ? 6 : 2) }, (_, k) => { const at = c === "C" ? 6 * k + 4 : 2 * k; x = n[at]; y = n[at + 1]; return [x, y]; }); return [[x, y]]; }); });
  const far = Math.max(...ends.map(p => Math.hypot(p[0] - cx, p[1] - cy))) / cr; check("the dove is as large as fits, and no feather touches the edge", ends.length > 30 && far > .9 && far < .96, far);
  for (const n of [16, 32, 48]){ const at = (460.5 - vx) / vw * n; check("the 1 stands on a whole pixel at " + n, Math.abs(at - Math.round(at)) < .02, at); } }
const ico = fs.readFileSync(path.join(root, "assets/favicon.ico")); check("the picture has 16, 32 and 48", ico.readUInt16LE(4) === 3 && [0, 1, 2].map(i => ico[6 + 16 * i]).sort((a, b) => a - b).join() === "16,32,48");
check("the tab's icon doesn't follow the pick", !/rel="icon"|favicon/.test(src));
check("a notice wears the dove too", [app, read("origin.html")].every(s => /icon: "assets\/favicon-192\.png\?i=3"/.test(s)) && fs.existsSync(path.join(root, "assets/favicon-192.png")));

// ── the drawings: his two doves, whole ──
for (const [f, n] of [["dove-line.svg", 3], ["dove-solid.svg", 2]]){ const d = (read("tools/" + f).match(/<path d="[^"]+"/g) || []), num = d.join(" ").match(/\d+(\.\d+)?/g).map(Number); check(f + ": its parts, inside the sheet", d.length === n && num.every(v => v >= 0 && v <= 1600)); }
check("the tab draws the same dove as the app icon", read("tools/dove-solid.svg").match(/d="[^"]+"/g).every(d => tab.includes(d)));

check("no TEST band: Test and Live share the pictures, the name tells them apart", !fs.readdirSync(path.join(root, "assets/homescreen")).some(f => /test/.test(f)) && !/band/.test(read("tools/build-app-icons.py")));

// ── what gets installed ──
const IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1", DROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36";
function page(o = {}){
  const ls = o.ls || {}, tags = {}, on = {}, timers = [], el = a => ({ a, getAttribute: k => (k in a ? a[k] : null), setAttribute: (k, v) => { a[k] = v; } });
  tags['link[rel="manifest"]'] = el({ href: "manifest.webmanifest" }); tags['link[rel="apple-touch-icon"]'] = el({ href: "assets/homescreen/line-black-apple.png" }); tags['meta[name="apple-mobile-web-app-title"]'] = el({ content: "13 Pages" });
  const document = { documentElement: el({}), hidden: false, querySelector: q => tags[q] || null, addEventListener(){} };
  const w = { document, location: { hostname: o.host || "testinzon.github.io" }, localStorage: { getItem: k => (k in ls ? ls[k] : null) }, addEventListener: (t, f) => { on[t] = f; }, matchMedia: () => ({ matches: false }), navigator: { userAgent: o.ua || DROID, maxTouchPoints: 5 }, TPSeat: { ofOther: () => !!o.other } };
  w.rrgPrefSet = (k, v) => { ls["tp_acct_" + k] = JSON.stringify(v); };
  vm.runInNewContext(src, { window: w, document, Promise, String, Number, JSON, Date, setTimeout: f => timers.push(f), clearTimeout: i => { timers[i - 1] = null; } });
  return { T: w.TPHomeScreen, on, ls, o, late: () => timers.splice(0).forEach(f => f && f()), gets: () => tags['link[rel="manifest"]'].a.href + " " + tags['link[rel="apple-touch-icon"]'].a.href };
}
const want = (v, tag) => "manifest" + (v === "line-black" ? "" : "-" + v) + tag + ".webmanifest assets/homescreen/" + v + "-apple.png", FOUR = ["line-black", "line-blue", "solid-black", "solid-blue"];
check("four of them, the black line dove first", page().T.ICONS.join() === FOUR.join() && page().T.icon() === "line-black");
for (const [host, tag] of [["testinzon.github.io", "-test"], ["13pages.github.io", ""]]) for (const v of FOUR){
  const p = page({ host }); p.T.choose(v); check(host + ", " + v + ": picked is what gets installed", p.gets() === want(v, tag), p.gets());
  check(host + ", " + v + ": also on the next page", page({ host, ls: p.ls }).gets() === want(v, tag));
  check(host + ", " + v + ": the files are there, and shown as they will look", p.gets().split(" ").concat(p.T.picture(v)).every(f => fs.existsSync(path.join(root, f))) && p.T.picture(v) === "assets/homescreen/" + v + "-icon-192.png");
}
for (const bad of ['"lion"', "7", "{broken", "null"]) check("a pick that is none: " + bad, page({ ls: { tp_acct_appIcon: bad } }).gets() === want("line-black", "-test"));
{ const p = page(); p.T.choose("lion"); check("nothing else can be picked", !("tp_acct_appIcon" in p.ls)); }
check("the next person starts with the first", page({ ls: { tp_acct_appIcon: '"solid-blue"' }, other: true }).gets() === want("line-black", "-test"));
{ const p = page(); p.ls.tp_acct_appIcon = '"solid-black"'; let told = 0; p.T.onChange(() => told++); p.T.wear(); p.T.wear(); check("the account's pick arrives while the page is open", p.gets() === want("solid-black", "-test") && told === 1); }
check("the account keeps it", /rrgWatchPref\("appIcon", function\(v\)\{ rrgPrefAdopt\("appIcon", v\); if \(window\.TPHomeScreen\) TPHomeScreen\.wear\(\); \}\)/.test(app) && /RRG\.onChange\(function\(\)\{ TPHomeScreen\.wear\(\); \}\)/.test(app));

(async () => {
  const offer = name => { const e = { name, asked: 0, preventDefault(){}, prompt(){ e.asked++; return Promise.resolve({ outcome: "accepted" }); } }; return e; };
  { const p = page(), old = offer("old"), neu = offer("new"); p.on.beforeinstallprompt(old); p.T.choose("solid-blue"); check("the button stays while Chrome looks at the new icon", p.T.state() === "ready");
    const r = p.T.add(); p.on.beforeinstallprompt(neu); check("a tap meanwhile waits for the new offer, never takes the old", (await r) === "accepted" && old.asked === 0 && neu.asked === 1); }
  { const p = page(), old = offer("old"); p.on.beforeinstallprompt(old); p.T.choose("solid-blue"); const r = p.T.add(); p.late(); check("no new offer: the steps instead", (await r) === "none" && old.asked === 0 && p.T.state() === "android"); }
  { const p = page(), a = offer("a"); p.on.beforeinstallprompt(a); p.T.choose("line-black"); check("the same one again changes nothing", p.T.state() === "ready" && (await p.T.add()) === "accepted" && a.asked === 1); }
  { const p = page({ ua: IOS }); const before = p.T.stale(); p.T.choose("line-blue"); check("an iPhone's page is out of date after a pick, not before, not once loaded anew", !before && p.T.stale() && !page({ ua: IOS, ls: p.ls }).T.stale() && !page().T.stale()); }
  check("Settings loads anew before it shows the steps", /if \(!hs\.open && hsAnew\(\)\) return;/.test(set) && /if \(hs\.open\) hsAnew\(\);/.test(set) && /sessionStorage\.removeItem\("tp_hs_steps"\); hs\.open = true/.test(set));

  // ── Settings ──
  const at = s => set.indexOf(s); check("the icons stand before the button that adds", at('id="hsIcons"') > at('id="homeScreenPanel"') && at('id="hsIcons"') < at('id="hsBtn"'));
  const word = k => new RegExp('"' + k.replace(/[.]/g, "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]*[가-힣][^"]*)" \\}').exec(app);
  FOUR.map(v => "set.hsi." + v).concat("set.hsi.note", "set.hsi.noteAdded", "set.hsi.which").forEach(k => check(k + " in English and Korean", !!word(k)));
  const n = word("set.hsi.note"), m = word("set.hsi.noteAdded"); check("nothing is promised for an icon that is there already", !!n && !!m && [n, m].every(x => /may/.test(x[1]) && /수 있어요/.test(x[2])));
  check("a name for each, and which is on, for who can't see them", /aria-label", RRG\.t\("set\.hsi\." \+ v\)/.test(set) && /aria-pressed", String\(v === now\)/.test(set));
  check("the ring's corner is the icon's plus the gap", /\.hs-icon, \.hs-icon:hover\{[^}]*padding:4px; border:3px[^}]*border-radius:calc\(var\(--hr\) \+ 7px\)/.test(css) && /\.hs-icon img\{[^}]*border-radius:var\(--hr\)/.test(css));
  console.log((fail ? "" : "PASS  ") + "check-v22950: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
