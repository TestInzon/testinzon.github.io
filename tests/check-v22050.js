// check-v22050.js — v2.205.0 · 13 Pages on the phone's home screen.
// Fails if: a page can't be installed, or isn't dressed for it; what gets
// installed names an address, so that one from Test could open Live or the
// other way round; Live could be called "Test"; an icon is missing, has the
// wrong size or is see-through (phones paint that black); a service worker
// appears; a page shows the browser's own install pop-up; the button in
// Settings offers what a device can't do, or lacks its words in a language;
// music plays on after the person has left the app; the phone closes
// the app and the seat in the room is lost with it; "Return to Session"
// opens a game's card instead of the session. node tests/check-v22050.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const files = fs.readdirSync(root), pages = files.filter(f => /\.html$/.test(f) && f !== "showdown.html" && f !== "busy.html"); // showdown only sends old links on

// ── what gets installed ──
const png = f => { const b = fs.readFileSync(path.join(root, f.split("?")[0])); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), kind: b[25], clear: b.includes("tRNS") }; };
const solid = (f, n) => { const p = png(f); check(f + ": " + n + " px, nothing see-through", p.w === n && p.h === n && (p.kind === 2 || p.kind === 3) && !p.clear); };
const man = {};
// v2.295.0: four icons to pick from, so four manifests for each site; v2.597.0: each once more for browsers that make a shortcut
const LOOKS = ["", "-line-blue", "-solid-black", "-solid-blue"], CUTS = ["", "-shortcut"], ALL = LOOKS.flatMap(k => CUTS.flatMap(c => [["manifest" + k + c + ".webmanifest", "13 Pages", k, ""], ["manifest" + k + c + "-test.webmanifest", "13 Pages Test", k, "-test"]]));
check("no manifest that nobody checks", files.filter(f => /webmanifest$/.test(f)).length === ALL.length);
for (const [f, name, look, tag] of ALL){
  const s = read(f), m = man[f] = JSON.parse(s);
  check(f + " names no address, so it opens the site it was installed from", !/https?:|\/\/|github|13pages\.|testinzon/i.test(s));
  for (const host of ["testinzon.github.io", "13pages.github.io"]){
    const at = "https://" + host + "/" + f, start = new URL(m.start_url, at), id = new URL(m.id, start);
    check(f + " at " + host + " starts on that site's Home, all of it inside", start.href === "https://" + host + "/home.html" && start.href.startsWith(new URL(m.scope, at).href) && id.host === host);
  }
  check(f + ": its name", m.name === name && m.short_name === name);
  check(f + ": opens without the browser's bars", m.display === "standalone");
  check(f + ": its colours", /^#[0-9A-F]{6}$/i.test(m.background_color) && /^#[0-9A-F]{6}$/i.test(m.theme_color));
  check(f + ": lets Chrome say it is there already, never sends to a shop", m.related_applications.map(r => r.platform + r.url).sort().join() === LOOKS.flatMap(k => CUTS.map(c => "webappmanifest" + k + c + tag + ".webmanifest")).sort().join() && !m.prefer_related_applications);
  for (const p of ["any", "maskable"]) for (const n of [192, 512]) check(f + ": a " + p + " icon of " + n, m.icons.some(i => i.purpose === p && i.sizes === n + "x" + n));
  check(f + ": every icon is the picked one, the same on Test and Live (v2.306.0)", m.icons.length === 4 && m.icons.every(i => i.src.startsWith("assets/homescreen/" + (look.slice(1) || "line-black") + "-") && !/-test\.png$/.test(i.src)));
  m.icons.forEach(i => solid(i.src, +i.sizes.split("x")[0]));
  solid("assets/homescreen/" + (look.slice(1) || "line-black") + "-apple.png", 180);
}
const same = (f, k) => JSON.stringify(man[f]).replace(/"icons":\[.*?\]/, x => x.split((k.slice(1) || "line-black") + "-").join("").split("shortcut-").join("android-")).replace(/ Test"/g, '"').replace(/-test\./g, ".");
check("all of them differ in name and icon only", new Set(ALL.map(a => same(a[0], a[2]))).size === 1);

// ── every page ──
pages.forEach(f => {
  const s = read(f), one = r => (s.match(r) || []).length === 1;
  check(f + ": the manifest, the iPhone's name and icon, once each, plain", one(/<link rel="manifest" href="manifest\.webmanifest">/g) && one(/<meta name="apple-mobile-web-app-title" content="13 Pages">/g) && one(/<link rel="apple-touch-icon" href="assets\/homescreen\/line-black-apple\.png">/g));
  check(f + ": two colours for the status bar", /<meta name="theme-color" content="(#\w{6})" data-light="\1" data-dark="#\w{6}"(?: data-foot="#\w{6}" data-foot-dark="#\w{6}")?>/.test(s));
  const h = s.indexOf('<script src="homescreen.js?v=');
  check(f + ": homescreen.js in the head, after those", h > s.indexOf('name="theme-color"') && h < s.indexOf("</head>") && !/<script src="homescreen\.js[^>]*(defer|async)/.test(s));
  check(f + ": a way on without the browser's bars", /id="topbar"|id="sbToggleBtn"|href="home\.html"/.test(s));
});
// ── nothing keeps old pages on a phone ──
files.filter(f => /\.(js|html)$/.test(f)).forEach(f => {
  const s = read(f).replace(/^\s*\/\/.*$/gm, "");
  if (/^(sw|device)\.js$/.test(f)) return;   // these two alone, and how nobody is left with an old page: tests/check-v2-files.js, tests/files.mjs
  check(f + ": no service worker, no page store", !/serviceWorker\s*\.\s*register|\bcaches\s*\.\s*open|["']serviceWorker["']/.test(s));
});

// ── homescreen.js on each device ──
const UA = {
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1",
  chromeIos: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/159.0 Mobile/15E148 Safari/604.1",
  oldChromeIos: "Mozilla/5.0 (iPhone; CPU iPhone OS 16_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/110.0 Mobile/15E148 Safari/604.1",
  oldSafari: "Mozilla/5.0 (iPhone; CPU iPhone OS 15_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1",
  ipad: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15",
  kakaoIos: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 26.1.0",
  someAppIos: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
  android: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36",
  tablet: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36",
  kakaoAndroid: "Mozilla/5.0 (Linux; Android 15; SM-S921N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/159.0.0.0 Mobile Safari/537.36 KAKAOTALK 26.1.0",
  firefox: "Mozilla/5.0 (Android 15; Mobile; rv:152.0) Gecko/152.0 Firefox/152.0",
  edge: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36 EdgA/159.0.0.0",
  opera: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36 OPR/95.0.0.0",
  samsung: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/30.0 Chrome/146.0.0.0 Mobile Safari/537.36",
  windows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36"
};
const code = read("homescreen.js");
function open(ua, o = {}){
  const on = {}, don = {}, el = a => ({ a, getAttribute(k){ return k in a ? a[k] : null; }, setAttribute(k, v){ a[k] = v; } });
  const tags = { 'link[rel="manifest"]': el({ href: "manifest.webmanifest" }), 'link[rel="apple-touch-icon"]': el({ href: "assets/homescreen/line-black-apple.png" }), 'meta[name="apple-mobile-web-app-title"]': el({ content: "13 Pages" }), 'meta[name="theme-color"]': el({ content: "#F7FAFC", "data-light": "#F7FAFC", "data-dark": "#0D141B" }) };
  const html = el(o.dark ? { "data-theme": "dark" } : {}); let seen; const plays = [];
  function Media(){} Media.prototype = { paused: true, play(){ this.paused = false; plays.push(this); return Promise.resolve(); }, pause(){ this.paused = true; } };
  const document = { documentElement: html, hidden: false, querySelector: q => tags[q] || null, addEventListener: (t, f) => { (don[t] = don[t] || []).push(f); } };
  const w = { document, location: { hostname: o.host || "testinzon.github.io" }, HTMLMediaElement: Media, sessionStorage: o.ses, localStorage: o.loc, addEventListener: (t, f) => { on[t] = f; },
    MutationObserver: function(f){ seen = f; this.observe = () => {}; }, matchMedia: q => ({ matches: (q === "(display-mode: standalone)" && !!o.app) || (q === "(pointer: coarse)" && !!o.touch) }),
    navigator: { userAgent: ua, maxTouchPoints: o.touch || 0, standalone: o.iosApp, userAgentData: o.brands && { brands: o.brands.map(b => ({ brand: b })) }, brave: o.brave && { isBrave: o.brave }, getInstalledRelatedApps: o.there ? () => Promise.resolve([{ platform: "webapp" }]) : undefined } };
  vm.runInNewContext(code, { window: w, document, Promise, String, Number, JSON, Date, setTimeout: () => 1, clearTimeout(){} });
  return { T: w.TPHomeScreen, tags, html, on, don, document, Media, plays, theme: t => { t ? html.a["data-theme"] = t : delete html.a["data-theme"]; seen(); } };
}
const is = (n, want, ua, o) => check(n + " -> " + want, open(UA[ua], Object.assign({ touch: 5 }, o)).T.state() === want);
is("Safari on an iPhone", "ios", "iphone"); is("Chrome on an iPhone", "ios", "chromeIos"); is("an iPad that calls itself a Mac", "ios", "ipad"); is("an old iPhone in Safari", "ios", "oldSafari");
is("an old iPhone in Chrome", "safari", "oldChromeIos"); is("KakaoTalk on an iPhone", "inApp", "kakaoIos"); is("any app's own browser on an iPhone", "inApp", "someAppIos"); is("KakaoTalk on Android", "inApp", "kakaoAndroid");
is("Chrome on Android before its offer", "android", "android"); is("an Android tablet that calls itself Linux", "android", "tablet");
is("a computer", "computer", "windows", { touch: 0 }); is("a computer with a touch screen", "computer", "windows", { touch: 10 }); is("a Mac", "computer", "ipad", { touch: 0 });
is("opened from an iPhone's home screen", "inside", "someAppIos", { iosApp: true }); is("opened from an Android home screen", "inside", "android", { app: true });

(async () => {
  const offer = outcome => { const e = { stopped: 0, asked: 0, preventDefault(){ this.stopped++; }, prompt(){ this.asked++; return Promise.resolve({ outcome }); } }; return e; };
  { const w = open(UA.android, { touch: 5 }), e = offer("accepted"); let told = 0; w.T.onChange(() => told++); w.on.beforeinstallprompt(e);
    check("Chrome's offer is kept, never shown by itself", e.stopped === 1 && e.asked === 0 && w.T.state() === "ready" && told === 1);
    check("one tap asks once", (await w.T.add()) === "accepted" && e.asked === 1 && (await w.T.add()) === "none" && e.asked === 1);
    w.on.appinstalled(); check("then it says it is there", w.T.state() === "added" && told === 2); }
  { const w = open(UA.android, { touch: 5 }); w.on.beforeinstallprompt(offer("dismissed")); check("Not now leaves the steps", (await w.T.add()) === "dismissed" && w.T.state() === "android"); }
  { const w = open(UA.android, { touch: 5 }); w.on.beforeinstallprompt({ preventDefault(){}, prompt(){ throw new Error("used"); } }); check("an offer that fails leaves the steps", (await w.T.add()) === "none" && w.T.state() === "android"); }
  { const w = open(UA.windows), e = offer("accepted"); w.on.beforeinstallprompt(e); check("a computer stays greyed out", w.T.state() === "computer" && e.stopped === 1); }
  { const w = open(UA.android, { touch: 5, there: true }); w.T.look(); await null; await null; check("found on the phone already", w.T.state() === "added"); }
  // ── the browser's logo on the icon: told where it happens, nowhere else ──
  { const yes = () => Promise.resolve(true), tip = async (ua, o) => { const w = open(UA[ua], Object.assign({ touch: 5 }, o)); let told = 0; w.T.onChange(() => told++); await null; await null; return { on: w.T.logo(), told, w }; };
    const chrome = ["Not)A;Brand", "Chromium", "Google Chrome"], brave = ["Not)A;Brand", "Chromium", "Brave"];
    for (const [n, ua, o] of [["Firefox", "firefox"], ["Edge", "edge", { brands: ["Chromium", "Microsoft Edge"] }], ["Opera", "opera"], ["Brave", "android", { brands: brave, brave: yes }], ["Brave that gives Chrome's names", "android", { brands: chrome, brave: yes }], ["another browser made from Chromium", "android", { brands: ["Chromium", "DuckDuckGo"] }], ["Brave as a big tablet", "tablet", { brave: yes }]])
      check("the tip shows in " + n, (await tip(ua, o)).on === true);
    check("Brave that answers late has the page drawn again", (await tip("android", { brave: yes })).told === 1);
    for (const [n, ua, o] of [["Chrome", "android", { brands: chrome }], ["Chrome that gives no names", "android"], ["a page only pretending to have Brave", "android", { brands: chrome, brave: () => Promise.resolve(false) }], ["Samsung Internet", "samsung", { brands: ["Chromium", "Samsung Internet"] }], ["Safari on an iPhone", "iphone"], ["Brave on an iPhone", "iphone", { brave: yes }], ["Firefox on a computer", "windows", { touch: 0, brave: yes }], ["KakaoTalk", "kakaoAndroid", { brands: ["Chromium", "Android WebView"] }], ["Brave, opened from the home screen", "android", { brave: yes, app: true }]])
      check("no tip in " + n, (await tip(ua, o)).on === false);
    { const w = (await tip("android", { brave: yes })).w; w.on.beforeinstallprompt(offer("accepted")); check("the tip stays beside the one tap", w.T.state() === "ready" && w.T.logo()); w.on.appinstalled(); check("and goes once it's added", !w.T.logo()); }
    const s = read("settings.html"), m = /"set\.hs\.logo": \{ en: "([^"]+)", ko: "([^"]+)" \}/.exec(read("app-common.js"));
    check("the tip names Chrome in both languages, and nobody else", !!m && [m[1], m[2]].every(t => /Chrome/.test(t) && !/Samsung|삼성/.test(t)) && /[가-힣]/.test(m[2]));
    check("adding from this browser stays open beside the tip", !/disabled[^;]*logo/i.test(s) && /TPHomeScreen\.logo\(\) \? '<p class="note">'/.test(s)); }
  // Test and Live
  { const t = open(UA.iphone, { touch: 5 }).tags, l = open(UA.iphone, { touch: 5, host: "13pages.github.io" }).tags, x = open(UA.iphone, { touch: 5, host: "example.org" }).tags;
    const all = q => Object.values(q).slice(0, 3).map(e => e.a.href || e.a.content).join();
    check("on Test it wears Test's name, under the same icon", all(t) === "manifest-test.webmanifest,assets/homescreen/line-black-apple.png?i=4,13 Pages Test");
    check("on Live, and anywhere else, it is plainly 13 Pages", all(l) === "manifest.webmanifest,assets/homescreen/line-black-apple.png?i=4,13 Pages" && all(x) === all(l)); }
  // the status bar
  { const w = open(UA.android, { dark: true }), c = () => w.tags['meta[name="theme-color"]'].a.content; check("the status bar follows light and dark", c() === "#0D141B" && (w.theme(""), c() === "#F7FAFC") && (w.theme("dark"), c() === "#0D141B")); }
  // music
  { const w = open(UA.someAppIos, { iosApp: true, touch: 5 }), a = new w.Media(), b = new w.Media(), hide = h => { w.document.hidden = h; w.don.visibilitychange.forEach(f => f()); };
    a.play(); hide(true); check("leaving the app stops the music", a.paused); b.play(); check("nothing starts while away", b.paused); hide(false); check("coming back goes on", !a.paused && !b.paused);
    a.pause(); hide(true); hide(false); check("what was stopped stays stopped", a.paused && !b.paused); }
  // v2.219.0: in a browser tab too (a locked phone and a second tab used to play on)
  { const w = open(UA.iphone, { touch: 5 }), a = new w.Media(), hide = h => { w.document.hidden = h; w.don.visibilitychange.forEach(f => f()); }; a.play(); hide(true); check("in a browser tab the music stops as well", a.paused); hide(false); check("and goes on", !a.paused); }

  // a phone ends the app when it likes; a seat in a room must be there when it opens again
  { const store = m => ({ m, get length(){ return m.size; }, key: i => [...m.keys()][i], getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }), loc = store(new Map());
    const run = (ses, o) => open(UA.someAppIos, Object.assign({ iosApp: true, touch: 5, ses, loc }, o)), hide = w => { w.document.hidden = true; w.don.visibilitychange.forEach(f => f()); };
    const s1 = store(new Map()); let w = run(s1); s1.setItem("rrgSeatToken", "seat"); s1.setItem("impKey:abc", "k"); s1.setItem("rrgJoinInvite", "once"); hide(w);
    const s2 = store(new Map()); w = run(s2); check("closed by the phone, opened again: the seat is still theirs", s2.getItem("rrgSeatToken") === "seat" && s2.getItem("impKey:abc") === "k" && s2.getItem("rrgJoinInvite") === null);
    s2.removeItem("rrgSeatToken"); hide(w); const s3 = store(new Map()); run(s3); check("a room that was left stays left", s3.getItem("rrgSeatToken") === null && !loc.m.has("tp_app_seat"));
    loc.setItem("tp_app_seat", JSON.stringify({ at: Date.now() - 9e7, v: { rrgSeatToken: "old" } })); const s4 = store(new Map()); run(s4); check("a seat of days ago is not picked up", s4.getItem("rrgSeatToken") === null);
    loc.setItem("tp_app_seat", JSON.stringify({ at: Date.now(), v: { rrgSeatToken: "app" } })); const s5 = store(new Map()); open(UA.android, { touch: 5, ses: s5, loc }); check("a browser tab never takes the app's seat", s5.m.size === 0);
    loc.setItem("tp_app_seat", "{broken"); const s6 = store(new Map()); check("a broken note does no harm", !!run(s6).T);
    const room = /room: \[([^\]]+)\]/.exec(read("leave-seat.js"))[1].match(/"[^"]+"/g).map(x => x.slice(1, -1).replace("*", "x")), keep = new RegExp(/KEEP = \/(.+)\/;/.exec(code)[1]);
    check("it keeps just what leave-seat.js calls the room's, and that lets go of it at a sign-out", room.every(k => keep.test(k)) && /device: \["tp_app_seat"/.test(read("leave-seat.js"))); }

  // ── Settings: words for every answer, in both languages ──
  const common = read("app-common.js"), set = read("settings.html");
  const word = k => new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]*[가-힣][^"]*)" \\}').exec(common);
  ["set.hsH", "set.hsT", ...["add", "show", "hide", "done", "readyWhy", "androidWhy", "iosWhy", "addedWhy", "insideWhy", "insideIosWhy", "computerWhy", "inAppWhy", "inAppAndroidWhy", "safariWhy", "ios1", "ios2", "ios3", "iosNote", "android1", "android2", "android3", "adding", "added", "notNow", "copy", "copied"].map(k => "set.hs." + k), "set.notifyPhone", "google.homeApp"].forEach(k => check(k + " in English and Korean", !!word(k)));
  const i1 = word("set.hs.ios1"); check("the first iPhone step shows the Share sign in both", !!i1 && i1[1].includes("{share}") && i1[2].includes("{share}") && /tp-ic-share\{/.test(read("icons.css")));
  check("greyed out unless it can do something", /btn\.disabled = !\(steps \|\| st === "ready"\)/.test(set));
  check("the row starts greyed out until the device is known", /id="hsBtn" disabled/.test(set));
  const nn = word("set.notifyNote"); check("Notifications doesn't promise pop-ups on a phone", !!nn && !/iPhone/.test(nn[1] + nn[2]) && /if \(TPHomeScreen\.phone\)\{ \$\("setDeviceNotify"\)\.disabled = true/.test(set));

  // ── things a home screen page has no browser button for ──
  check("no words send people to a Reload button they don't have", !/en: "[^"]*\b(reload|refresh) the page/i.test(common));
  check("Google that never answers doesn't hold the page", /TPHomeScreen\.inside && TPHomeScreen\.ios\)\{[\s\S]{0,200}Promise\.race\(\[popup/.test(common) && /result\.status === "waiting"/.test(read("index.html")));
  check("Return to Session goes straight back", /if \(!a \|\| a\.classList\.contains\("tb-session"\)\) return;\s*const key = rrgGameKeyForLink/.test(common));
  console.log((fail ? "" : "PASS  ") + "check-v22050: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
