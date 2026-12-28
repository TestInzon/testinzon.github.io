// check-v22950.js — v2.295.0 · the dove 13 in the tab, and four app icons to pick from.
// The owner, 26 Dec 2026: "they can choose which icon to install to their phone with
// and which colour. for default favicon let's use the blue one". Fails if:
//   · a page lacks the blue dove on its white circle in the tab, still names the old icon, or the tab's icon follows the pick
//   · the first icon isn't the black line dove, or a pick isn't what gets installed (Android, iPhone, Test, Live)
//   · Chrome's offer for the icon before is still used after another is picked, or the button goes grey meanwhile
//   · an iPhone shows the steps on a page that came with another icon
//   · a dove is cut off by a phone's icon shape, or its 13 doesn't stand in the middle
//   · a dove looks smaller or larger than other apps' marks, once the phone has cut its picture (v2.597.0)
//   · a browser that adds a shortcut gets the picture made for an app from Chrome, or the other way round
//   · the pick doesn't follow the account, or stays for the next person
//   · a drawing leaves its picture, a thing's name or a line is missing in either language
// node tests/check-v22950.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : " " + JSON.stringify(x))); } };
// v2.597.0, the owner, 28 Dec 2026: the "logo looks small on the homescreen of my fold8 compared to other apps".
// His other apps, measured on his picture, width by height of the mark in parts of its circle: .63 x .62, .69 x .65,
// .75 x .74, .75 x .75, .75 x .58, .75 x .51, .85 x .67. Taken together (the root of width times height) .62 to .75,
// the old dove .49. The dove is tall and narrow, so it is held to that and not to its height alone.
const OTHERS = [[.63, .62], [.69, .65], [.75, .74], [.75, .75], [.75, .58], [.75, .51], [.85, .67]].map(m => Math.sqrt(m[0] * m[1]));
const level = (w, h) => Math.sqrt(w * h) >= Math.min(...OTHERS) && Math.sqrt(w * h) <= Math.max(...OTHERS);
const src = read("homescreen.js"), app = read("app-common.js"), set = read("settings.html"), css = read("app.css");

// ── the tab ──
for (const f of fs.readdirSync(root).filter(f => /\.html$/.test(f) && f !== "showdown.html" && f !== "busy.html")){
  const s = read(f), icons = s.match(/<link rel="(?:shortcut )?icon"[^>]*>/g) || [];
  check(f + ": the dove in its tab, drawn, and a picture for browsers that take none", icons.length === 2 && /href="assets\/favicon\.ico\?i=6" sizes="32x32"/.test(icons[0]) && /type="image\/svg\+xml" href="assets\/favicon\.svg\?i=6"/.test(icons[1]), icons);
}
for (const f of fs.readdirSync(root).filter(f => /\.(html|js|css|webmanifest)$/.test(f))) check(f + ": no icon that is gone", !/favicon-(16|32|48|512)|apple-touch-icon(-test)?\.png|homescreen\/(icon|maskable)-/.test(read(f)));
// v2.306.0, the owner, 26 Dec 2026: "maybe the favicon can be white circle with the logos on top"
const tab = read("assets/favicon.svg"), num = re => (re.exec(tab) || []).slice(1).map(Number), [vx, vy, vw, vh] = num(/viewBox="([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+)"/), [cx, cy, cr] = num(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="#FFFFFF"\/>/);
check("a white circle that fills the tab's square, first, the blue dove on it, the same on every tab", vw === vh && Math.abs(2 * cr - vw) < .2 && Math.abs(cx - cr - vx) < .2 && Math.abs(cy - cr - vy) < .2 && tab.indexOf("<circle") < tab.indexOf('<g fill="#0064D1">') && !/prefers-color-scheme|<rect/.test(tab));
{ const ends = [...tab.matchAll(/ d="([^"]+)"/g)].flatMap(m => { let x = 0, y = 0; return [...m[1].matchAll(/([MLHVC])([^MLHVCZ]*)/g)].flatMap(([, c, r]) => { const n = r.match(/\d+(\.\d+)?/g).map(Number); if (c === "H") x = n[0]; else if (c === "V") y = n[0]; else return Array.from({ length: n.length / (c === "C" ? 6 : 2) }, (_, k) => { const at = c === "C" ? 6 * k + 4 : 2 * k; x = n[at]; y = n[at + 1]; return [x, y]; }); return [[x, y]]; }); });
  const far = Math.max(...ends.map(p => Math.hypot(p[0] - cx, p[1] - cy))) / cr; check("the dove fills the circle well, and no feather touches the edge", ends.length > 30 && far > .78 && far < .96, far);
  const xs = ends.map(p => p[0]), ys = ends.map(p => p[1]), foot = Math.max(...ys);
  const w = (Math.max(...xs) - Math.min(...xs)) / vw, h = (foot - Math.min(...ys)) / vw; check("in the tab the dove is as large as in the app icons", level(w, h), [w, h]);
  // the 3 without its feather tips: outside the hole of its lower bowl (1088.4) as thick as at its foot (from 1156.4 down)
  check("in the tab the 13 stands in the middle, as in the app icons", Math.abs((Math.min(...xs) + 1088.4 + foot - 1156.4) / 2 - cx) < 1 && Math.abs((Math.min(...ys) + foot) / 2 - cy) < 1, [cx, cy]);
  for (const n of [32]){ const at = (460.5 - vx) / vw * n; check("the 1 stands on a whole pixel at " + n, Math.abs(at - Math.round(at)) < .02, at); } }
const ico = fs.readFileSync(path.join(root, "assets/favicon.ico")); check("the picture has 16, 32 and 48", ico.readUInt16LE(4) === 3 && [0, 1, 2].map(i => ico[6 + 16 * i]).sort((a, b) => a - b).join() === "16,32,48");
check("the tab's icon doesn't follow the pick", !/rel="icon"|favicon/.test(src));
check("a notice wears the dove too", [app, read("origin.html")].every(s => /icon: "assets\/favicon-192\.png\?i=6"/.test(s)) && fs.existsSync(path.join(root, "assets/favicon-192.png")));

// ── the drawings: his two doves, whole ──
for (const [f, n] of [["dove-line.svg", 3], ["dove-solid.svg", 2]]){ const d = (read("tools/" + f).match(/<path d="[^"]+"/g) || []), num = d.join(" ").match(/\d+(\.\d+)?/g).map(Number); check(f + ": its parts, inside the sheet", d.length === n && num.every(v => v >= 0 && v <= 1600)); }
check("the tab draws the same dove as the app icon", read("tools/dove-solid.svg").match(/d="[^"]+"/g).every(d => tab.includes(d)));

check("no TEST band: Test and Live share the pictures, the name tells them apart", !fs.readdirSync(path.join(root, "assets/homescreen")).some(f => /test/.test(f)) && !/band/.test(read("tools/build-app-icons.py")));

// ── nothing cut off on a phone ──
// v2.313.0, the owner's phone, 26 Dec 2026: "so they can at least not have the edges cropped out by being
// too zoomed in". Android cuts a home screen shortcut's picture to the middle 72 of 108, a square of .667 of it.
// An app from Chrome gets a border first: it shows .83 (measured on his phone) to .87 (72 of 83, Chromium's
// webapk_adaptive_icon_size). The plain ones and the iPhone's are shown whole. Phones put a circle, a square with
// round corners or a shape in between into what is left; the circle is the smallest of them, so what stays inside
// it, with air, is whole in all. Measured in the pictures themselves, every file.
const inkOf = f => {
  const b = fs.readFileSync(path.join(root, f)), n = b.readUInt32BE(16), bits = b[24], kind = b[25]; let i = 8, pal = null; const idat = [];
  while (i < b.length){ const len = b.readUInt32BE(i), t = b.toString("latin1", i + 4, i + 8), dta = b.subarray(i + 8, i + 8 + len); if (t === "PLTE") pal = dta; if (t === "IDAT") idat.push(dta); i += 12 + len; }
  const raw = require("zlib").inflateSync(Buffer.concat(idat)), many = kind === 2 ? 3 : 1, bpp = Math.max(1, many * bits >> 3), row = Math.ceil(n * many * bits / 8); const dark = []; let up = Buffer.alloc(row), far = 0, sum = 0, all = 0, x0 = n, x1 = 0, y0 = n, y1 = 0;
  for (let y = 0; y < n; y++){ const how = raw[y * (row + 1)], cur = Buffer.from(raw.subarray(y * (row + 1) + 1, (y + 1) * (row + 1)));
    for (let k = 0; k < row; k++){ const l = k < bpp ? 0 : cur[k - bpp], u = up[k], c = k < bpp ? 0 : up[k - bpp], p = l + u - c, pa = Math.abs(p - l), pb = Math.abs(p - u), pc = Math.abs(p - c); cur[k] += [0, l, u, (l + u) >> 1, pa <= pb && pa <= pc ? l : pb <= pc ? u : c][how]; }
    for (let x = 0; x < n; x++){ const red = kind === 2 ? cur[3 * x] : pal[3 * ((cur[x * bits >> 3] >> (8 - bits - (x * bits & 7))) & ((1 << bits) - 1))]; all += 255 - red; sum += (255 - red) * (x + .5); dark.push(red < 140); if (red < 200){ far = Math.max(far, Math.hypot(x + .5 - n / 2, y + .5 - n / 2)); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    up = cur; }
  // the number 13 in the picture, found by its strokes; what is left over of the dove (beak, feather tips, tail) doesn't count
  const at = (x, y) => dark[Math.round(y) * n + Math.round(x)], h = y1 - y0 + 1; let left = x0, right = x1 + 1, top = y0;
  if (/solid/.test(f)){ const y = y0 + .729 * h, foot = x0 + .5 * h; let x = Math.round(x0 + .05 * h), thick = 2; while (at(x, y)) x++; while (!at(x, y) && x < n) x++; while (at(foot, y1 - thick)) thick++; right = x + thick; }
  else { const y = y1 - .013 * h; left = 0; while (!at(left, y) && left < n) left++; const stem = left + .111 * h; top = 0; while (!at(stem, top) && top < n) top++; }
  return { far: far / n, side: (left + right) / 2 / n - .5, up: (top + y1 + 1) / 2 / n - .5, weight: (sum / all - n / 2) / (x1 - x0 + 1), tall: h / n, wide: (x1 - x0 + 1) / n };
};
const SHOWN = { android: [.83, 72 / 83], shortcut: [72 / 108], icon: [1], apple: [1] };
for (const f of fs.readdirSync(path.join(root, "assets/homescreen"))){
  const [, v, w] = /^(\w+-\w+)-(.+)\.png$/.exec(f), shown = SHOWN[w.replace(/-\d+$/, "")], m = inkOf("assets/homescreen/" + f);
  check(f + ": how the phone cuts it is known", !!shown);
  for (const s of shown || []){ const at = " (" + Math.round(s * 100) + "% of it shown)";
    check(f + ": the dove whole inside a circle, with air" + at, m.far / s <= .46, m.far / s);
    check(f + ": as large as other apps' marks" + at, level(m.wide / s, m.tall / s), [m.wide / s, m.tall / s, Math.sqrt(m.wide * m.tall) / s]); }
  if (/^shortcut/.test(w)) check(f + ": inside the 66 of 108 that are sure to stay", m.far <= .3056, m.far);
  if (/^android/.test(w)) check(f + ": inside the 80 % that the web's own rule keeps", m.far <= .4, m.far);
  // The owner, 26 Dec 2026: "it feels misaligned and pushing left", then: "if it can actually prioritise putting 13 in the middle". So the number is centred, not the dove's outline.
  check(v + "-" + w + ": the 13 stands in the middle, sideways and up and down", Math.abs(m.side) < .008 && Math.abs(m.up) < .008, m);
  check(v + "-" + w + ": and neither side weighs more", Math.abs(m.weight) < .02, m);
}
for (const f of fs.readdirSync(root).filter(f => /webmanifest$/.test(f))) check(f + ": the picture that Android cuts is the one made for it", JSON.parse(read(f)).icons.every(i => (i.purpose === "maskable" ? /-shortcut/.test(f) ? "shortcut" : "android" : "icon") === /-(\w+)-\d+\.png\?i=\d+$/.exec(i.src)[1]));

// ── what gets installed ──
const IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1", DROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36";
function page(o = {}){
  const ls = o.ls || {}, tags = {}, on = {}, timers = [], el = a => ({ a, getAttribute: k => (k in a ? a[k] : null), setAttribute: (k, v) => { a[k] = v; } });
  tags['link[rel="manifest"]'] = el({ href: "manifest.webmanifest" }); tags['link[rel="apple-touch-icon"]'] = el({ href: "assets/homescreen/line-black-apple.png" }); tags['meta[name="apple-mobile-web-app-title"]'] = el({ content: "13 Pages" });
  const document = { documentElement: el({}), hidden: false, querySelector: q => tags[q] || null, addEventListener(){} };
  const w = { document, location: { hostname: o.host || "testinzon.github.io" }, localStorage: { getItem: k => (k in ls ? ls[k] : null) }, addEventListener: (t, f) => { on[t] = f; }, matchMedia: () => ({ matches: false }), navigator: { userAgent: o.ua || DROID, maxTouchPoints: 5, userAgentData: o.brands === null ? undefined : { brands: (o.brands || ["Chromium", "Google Chrome"]).map(b => ({ brand: b })) }, brave: o.brave ? { isBrave: () => Promise.resolve(true) } : undefined }, TPSeat: { ofOther: () => !!o.other } };
  w.rrgPrefSet = (k, v) => { ls["tp_acct_" + k] = JSON.stringify(v); };
  vm.runInNewContext(src, { window: w, document, Promise, String, Number, JSON, Date, setTimeout: f => timers.push(f), clearTimeout: i => { timers[i - 1] = null; } });
  return { T: w.TPHomeScreen, on, ls, o, late: () => timers.splice(0).forEach(f => f && f()), gets: () => tags['link[rel="manifest"]'].a.href + " " + tags['link[rel="apple-touch-icon"]'].a.href };
}
// one number for all pictures: a phone that has the old ones asks for the new
const PICS = /PICS = "(\?i=\d+)"/.exec(src)[1];
check("the number of the pictures is the same everywhere", fs.readdirSync(root).filter(f => /webmanifest$/.test(f)).every(f => JSON.parse(read(f)).icons.every(i => i.src.endsWith(".png" + PICS))) && read("tools/build-app-icons.py").includes('PICS = "' + PICS + '"'));
const want = (v, tag) => "manifest" + (v === "line-black" ? "" : "-" + v) + tag + ".webmanifest assets/homescreen/" + v + "-apple.png" + PICS, FOUR = ["line-black", "line-blue", "solid-black", "solid-blue"];
check("four of them, the black line dove first", page().T.ICONS.join() === FOUR.join() && page().T.icon() === "line-black");
for (const [host, tag] of [["testinzon.github.io", "-test"], ["13pages.github.io", ""]]) for (const v of FOUR){
  const p = page({ host }); p.T.choose(v); check(host + ", " + v + ": picked is what gets installed", p.gets() === want(v, tag), p.gets());
  check(host + ", " + v + ": also on the next page", page({ host, ls: p.ls }).gets() === want(v, tag));
  check(host + ", " + v + ": the files are there, and shown as they will look", p.gets().split(" ").concat(p.T.picture(v)).every(f => fs.existsSync(path.join(root, f.split("?")[0]))) && p.T.picture(v) === "assets/homescreen/" + v + "-icon-192.png" + PICS);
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
  // v2.597.0: an app from Chrome shows more of the picture than a shortcut from another browser, so each has its own
  const cutOf = async o => { const p = page(o); await null; await null; return [p.gets().split(" ")[0], (p.T.choose("solid-blue"), p.gets().split(" ")[0])].join(" "); };
  const forApp = "manifest-test.webmanifest manifest-solid-blue-test.webmanifest", forShortcut = "manifest-shortcut-test.webmanifest manifest-solid-blue-shortcut-test.webmanifest";
  for (const [who, o, is] of [["Chrome", {}, forApp], ["an iPhone", { ua: IOS, brands: null }, forApp], ["a computer", { ua: "Mozilla/5.0 (Windows NT 10.0) Chrome/159 Safari/537.36", brands: null }, forApp],
    ["Brave", { brands: ["Chromium", "Brave"], brave: true }, forShortcut], ["a Brave that says it is Chrome", { brave: true }, forShortcut], ["Edge", { ua: DROID + " EdgA/159", brands: ["Chromium", "Microsoft Edge"] }, forShortcut],
    ["Firefox", { ua: "Mozilla/5.0 (Android 16; Mobile; rv:150.0) Gecko/150.0 Firefox/150.0", brands: null }, forShortcut], ["Samsung Internet", { ua: DROID + " SamsungBrowser/30", brands: ["Chromium", "Samsung Internet"] }, forShortcut], ["one that doesn't say", { brands: null }, forShortcut]]){
    const got = await cutOf(o); check(who + " gets the picture made for the way it is cut there", got === is, got); check(who + ": those manifests are there", got.split(" ").every(f => fs.existsSync(path.join(root, f)))); }
  { const p = page({ brave: true }), old = offer("old"); p.on.beforeinstallprompt(old); await null; await null; const r = p.T.add(); p.late(); check("Brave: an offer made for the other picture isn't used", (await r) === "none" && old.asked === 0); }
  { const p = page({ ua: IOS }); const before = p.T.stale(); p.T.choose("line-blue"); check("an iPhone's page is out of date after a pick, not before, not once loaded anew", !before && p.T.stale() && !page({ ua: IOS, ls: p.ls }).T.stale() && !page().T.stale()); }
  check("Settings loads anew before it shows the steps", /if \(!hs\.open && hsAnew\(\)\) return;/.test(set) && /if \(hs\.open\) hsAnew\(\);/.test(set) && /sessionStorage\.removeItem\("tp_hs_steps"\); hs\.open = true/.test(set));

  // ── Settings ──
  const at = s => set.indexOf(s); check("the icons stand before the button that adds", at('id="hsIcons"') > at('id="homeScreenPanel"') && at('id="hsIcons"') < at('id="hsBtn"'));
  const word = k => new RegExp('"' + k.replace(/[.]/g, "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]*[가-힣][^"]*)" \\}').exec(app);
  FOUR.map(v => "set.hsi." + v).concat("set.hsi.note", "set.hsi.noteAdded", "set.hsi.which").forEach(k => check(k + " in English and Korean", !!word(k)));
  const n = word("set.hsi.note"), m = word("set.hsi.noteAdded"); check("nothing is promised for an icon that is there already", !!n && !!m && [n, m].every(x => /may/.test(x[1]) && /수 있어요/.test(x[2])));
  check("a name for each, and which is on, for who can't see them", /aria-label", RRG\.t\("set\.hsi\." \+ v\)/.test(set) && /aria-pressed", String\(v === now\)/.test(set));
  check("the ring's corner is the icon's plus the gap", /\.hs-icon, \.hs-icon:hover\{[^}]*padding:4px; border:3px[^}]*border-radius:calc\(var\(--hr\) \+ 7px\)/.test(css) && /\.hs-icon img\{[^}]*border-radius:var\(--hr\)/.test(css));
  if (process.argv[2] === "show") for (const v of FOUR) console.log(v, JSON.stringify(inkOf("assets/homescreen/" + v + "-icon-512.png")), JSON.stringify(inkOf("assets/homescreen/" + v + "-android-192.png")));
  console.log((fail ? "" : "PASS  ") + "check-v22950: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
