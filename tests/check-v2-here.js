// check-v2-here — the owner's counter is told that somebody is here, and nothing else (here.js, started by visits.js).
// Fails if: the address is missing, or not the same in here.js and in every page's policy line; Settings says nothing about it, or not in both
// languages; anything but "1" could go out; Test and Live mix; a robot or a computer of our own counts; it hurries, hangs on when nobody looks,
// comes back all at once, or could be noticed by a page. Runs here.js in a browser made of paper, with a clock of its own.
// The address: node tools/here.js wss://its.address. node tests/check-v2-here.js
process.env.TP_ROOT = process.env.TP_ROOT || require("path").join(__dirname, "..");
const fs = require("fs"), path = require("path"), vm = require("vm"), root = process.env.TP_ROOT, H = require("../tools/here.js"), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : (fail++, console.log("FAIL  " + n + (x === undefined ? "" : ": " + JSON.stringify(x)))); };

// 1. one address, everywhere the same
const code = read("here.js"), address = H.now(), pages = H.pages(), lines = f => read(f).replace(/<!--[\s\S]*?-->/g, "").match(/wss:\/\/[^\s;"]+/g) || [];
check("the counter's address is in: node tools/here.js wss://its.address (without it this may not go on the site: Settings would speak of a counter that doesn't run)", H.GOOD.test(address), address);
pages.forEach(f => check(f + ": its policy line lets the counter through, and no other line but Firebase's", lines(f).filter(x => x !== "wss://&#42").join() === address, lines(f)));
check("the address stands nowhere else", !address || fs.readdirSync(root).filter(f => /\.(js|css)$/.test(f) && f !== "here.js").every(f => !read(f).includes(address.slice(6))));
const visits = read("visits.js");
check("only visits.js starts it", fs.readdirSync(root).filter(f => /\.(js|html)$/.test(f) && f !== "here.js" && f !== "visits.js").every(f => !/["'\/]here\.js/.test(read(f))) && visits.split('"here.js"').length === 2);

// 2. what Settings says
const set = read("settings.html"), app = read("app-common.js"), word = k => { const m = new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"').exec(app); return m ? [m[1], m[2]] : ["", ""]; };
["set.hereH", "set.hereNote"].forEach(k => check(k + ": on Settings, the same words as in the table, and in Korean", !!word(k)[0] && set.includes('data-i18n="' + k + '">' + word(k)[0] + "<") && /[가-힣]/.test(word(k)[1])));
check("it names who runs the counter and what they see", word("set.hereNote").every(s => /Cloudflare/.test(s)) && /internet address/.test(word("set.hereNote")[0]) && /인터넷 주소/.test(word("set.hereNote")[1]));

// ── a browser made of paper ──
const TEST = "some-test.github.io", LIVE = "13pages.github.io", MIN = 60000;
const wait = () => new Promise(r => setImmediate(r));
function browser(o = {}){      // one browser: its tabs share the clock and the turns
  const B = { t: 1e6, jobs: [], n: 0, tabs: [], sockets: [], queue: [], held: null, up: true, answers: true, drops: false };
  B.go = async ms => { const end = B.t + ms; for (;;){ await wait(); const j = B.jobs.filter(x => x.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0]; if (!j) break; B.t = Math.max(B.t, j.at); if (j.every) j.at += j.every; else B.jobs.splice(B.jobs.indexOf(j), 1); if (!j.of.asleep) j.f(); } B.t = end; await wait(); };
  const turnOver = () => { if (B.held || !B.queue.length) return; const q = B.held = B.queue.shift(); q.f().then(() => { B.held = null; q.done(); turnOver(); }); };
  B.locks = { request: (name, how, f) => { B.lock = name; return new Promise((done, no) => { const q = { f, done }; B.queue.push(q); how.signal.addEventListener("abort", () => { const i = B.queue.indexOf(q); if (i >= 0){ B.queue.splice(i, 1); no(new Error("AbortError")); } }); turnOver(); }); } };
  B.open = () => B.sockets.filter(s => s.is === 1);
  B.tab = (p = {}) => {
    const T = { asleep: false }, on = {}, add = (t, f) => (on[t] = on[t] || []).push(f), doc = { visibilityState: p.hidden ? "hidden" : "visible", addEventListener: add };
    const job = (f, ms, every) => { B.jobs.push({ f, at: B.t + (ms || 0), every: every ? ms : 0, id: ++B.n, of: T }); return B.n; }, off = id => { const i = B.jobs.findIndex(j => j.id === id); if (i >= 0) B.jobs.splice(i, 1); };
    function WS(url){ if (o.noSocket) throw new Error("SecurityError"); const s = this; s.url = url; s.said = []; s.at = B.t; s.is = 0; B.sockets.push(s); if (arguments.length > 1) s.more = arguments[1];
      job(() => { if (s.is) return; if (!B.up){ s.is = 3; return s.onclose && s.onclose({}); } s.is = 1; s.onopen && s.onopen({}); if (B.drops) job(() => { s.is = 3; s.onclose && s.onclose({}); }, 50); }, 20);
      s.send = x => { s.said.push(x); if (B.answers) job(() => s.is === 1 && s.onmessage && s.onmessage({ data: "1" }), 30); }; s.close = c => { if (s.is === 3) return; s.is = 3; s.code = c; job(() => s.onclose && s.onclose({}), 1); }; }
    const math = Object.create(Math); math.random = () => B.chance === undefined ? 0.5 : B.chance;
    class D extends Date { static now(){ return B.t; } }
    const win = { document: doc, location: { hostname: p.host || TEST, get search(){ throw new Error("the address bar is nobody's business"); }, get href(){ throw new Error("the address bar is nobody's business"); } }, navigator: { webdriver: !!p.robot, locks: o.noTurns ? undefined : B.locks, onLine: true },
      WebSocket: o.none ? undefined : WS, AbortController, addEventListener: add, setTimeout: (f, ms) => job(f, ms), clearTimeout: off, setInterval: (f, ms) => job(f, ms, true), clearInterval: off, Math: math, Date: D, Promise };
    win.window = win; const fire = (t, e) => (on[t] || []).slice().forEach(f => f(e || {}));
    T.see = yes => { doc.visibilityState = yes ? "visible" : "hidden"; fire("visibilitychange"); };
    T.leave = () => { fire("pagehide", { persisted: true }); doc.visibilityState = "hidden"; fire("visibilitychange"); };
    T.back = () => { doc.visibilityState = "visible"; fire("visibilitychange"); fire("pageshow", { persisted: true }); }; T.online = () => fire("online");
    vm.runInNewContext(p.code || armed, win); B.tabs.push(T); return T;
  };
  return B;
}
const fake = "wss://counter.example.dev", armed = code.replace(/var COUNTER = "[^"]*"/, 'var COUNTER = "' + fake + '"');
const lost = []; process.on("unhandledRejection", e => lost.push(String(e)));

(async () => {
  let B = browser(), a;
  // 3. an ordinary visit
  B.tab(); await B.go(4900); check("nothing in the first five seconds", !B.sockets.length); await B.go(300); check("then one line, to Test's side of the counter, with nothing more in the address", B.sockets.length === 1 && B.sockets[0].url === fake + "/test" && !("more" in B.sockets[0]) && B.open().length === 1, B.sockets.map(s => s.url));
  await B.go(30 * MIN); check('"1" once a minute and nothing else, on the same line', B.sockets.length === 1 && B.sockets[0].said.length === 30 && B.sockets[0].said.every(x => x === "1"), [B.sockets.length, B.sockets[0].said.length]);
  a = B.tabs[0]; a.leave(); check("leaving says bye at once", !B.open().length && B.sockets[0].code === 1000); await B.go(10 * MIN); check("and nothing goes on behind it", B.sockets.length === 1); a.back(); await B.go(100); check("the back button: here again at once", B.open().length === 1 && B.sockets.length === 2);
  // 4. where it runs
  for (const [n, p, url] of [["Live has its own side", { host: LIVE }, fake + "/live"], ["a computer of our own sends nothing", { host: "127.0.0.1" }], ["nor somebody else's site", { host: "13pages.github.io.example.com" }], ["nor a robot", { robot: true }], ["nor anything without an address: the way out", { code: code.replace(/var COUNTER = "[^"]*"/, 'var COUNTER = ""') }]]){ B = browser(); B.tab(p); await B.go(3 * MIN); check(n, url ? B.sockets.length === 1 && B.sockets[0].url === url : !B.sockets.length, B.sockets.map(s => s.url)); }
  // 5. tabs, and out of sight
  B = browser(); B.tab(); B.tab(); B.tab(); await B.go(5 * MIN); check("three tabs are one person", B.open().length === 1 && B.sockets.length === 1); check("the turns carry our own name", B.lock === "tp_here"); B.tabs[0].leave(); await B.go(1000); check("the counted one goes, another takes over", B.open().length === 1 && B.sockets.length === 2);
  B = browser(); a = B.tab(); await B.go(MIN); a.see(false); await B.go(MIN - 1000); check("a look at another app: still here", B.open().length === 1); a.see(true); await B.go(5 * MIN); check("and nothing was dropped for it", B.sockets.length === 1); a.see(false); await B.go(MIN + 1000); check("out of sight for a minute: gone", !B.open().length); await B.go(60 * MIN); check("and quiet", B.sockets.length === 1); a.see(true); await B.go(100); check("in sight again: here at once", B.open().length === 1);
  B = browser(); a = B.tab({ hidden: true }); await B.go(30 * MIN); check("a tab nobody has looked at yet isn't somebody", !B.sockets.length); a.see(true); await B.go(100); check("until they do", B.open().length === 1);
  B = browser(); a = B.tab(); await B.go(2 * MIN); a.see(false); a.asleep = true; await B.go(20 * MIN); a.asleep = false; a.see(true); await B.go(200); check("a phone that slept gets a new line, not the dead one", B.sockets.length === 2 && B.open().length === 1);
  B = browser({ noTurns: true }); B.tab(); await B.go(MIN); check("an old browser without turns still counts", B.open().length === 1);
  // 6. when it goes wrong
  B = browser(); B.up = false; B.tab(); await B.go(24 * 60 * MIN); const n = B.sockets.length, gap = B.sockets.slice(1).map((s, i) => s.at - B.sockets[i].at); check("a counter that is down is asked less and less: about half a minute, then up to a quarter of an hour", n > 90 && n < 110 && gap[0] < 31000 && gap[1] > gap[0] * 1.9 && Math.max(...gap) < 15.1 * MIN, [n, gap.slice(0, 7)]);
  B.up = true; await B.go(16 * MIN); check("and found again when it is back", B.open().length === 1);
  B = browser(); B.drops = true; B.tab(); await B.go(24 * 60 * MIN); check("one that takes the line and drops it isn't asked over and over", B.sockets.length < 110, B.sockets.length);
  B = browser(); a = B.tab(); await B.go(MIN); B.answers = false; await B.go(3 * MIN); check("no answer for a minute: the line is dead, a new one is made", B.sockets[0].is === 3 && B.sockets.length > 1 && B.open().length <= 1, B.sockets.length);
  { const first = async c => { const x = browser(); x.chance = c; x.up = false; x.tab(); await x.go(2 * MIN); return x.sockets[1].at; }; check("chance keeps them from coming back in the same second", await first(0.99) - await first(0) > 25000); }
  B = browser(); a = B.tab(); B.up = false; await B.go(60 * MIN); B.up = true; a.online(); await B.go(6000); check("the network is back: here again within seconds", B.open().length === 1);
  for (const o of [{ noSocket: true }, { none: true }]){ let ok = true; try { B = browser(o); a = B.tab(); await B.go(5 * MIN); a.see(false); a.leave(); a.back(); await B.go(5 * MIN); } catch(e){ ok = e; } check("a browser that forbids it: the page never knows", ok === true, String(ok)); }
  // 7. nothing private can go out, and nothing comes in
  const bare = code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s\/\/.*$/gm, "");
  check('all it can say is "1"', (bare.match(/\.send\(/g) || []).length === 1 && /\.send\("1"\)/.test(bare) && !/fetch|XMLHttp|sendBeacon|Storage|cookie|firebase|RRG|\.(search|hash|href|pathname|referrer|title|userAgent|language)\b/.test(bare));
  check("what comes back is never read, and nothing is shown", !/\.data\b|innerHTML|textContent|createElement|console/.test(bare));
  // 8. visits.js puts it into the page that stays, once, and leaves nothing of its own there
  const start = (at, inside) => { const made = [], outside = { document: { createElement: () => ({}), head: { appendChild: e => made.push(e) } }, Boolean: function outBool(){} }, sent = [];
    const run = () => { const w = { document: { referrer: "", visibilityState: "visible", addEventListener(){}, removeEventListener(){}, currentScript: { src: "https://" + TEST + "/visits.js?v=1.2.3" }, createElement: outside.document.createElement, head: outside.document.head }, location: { hostname: TEST, pathname: at }, screen: { width: 1 }, navigator: {}, localStorage: { getItem: () => null }, URL, fetch: u => { sent.push(u); return Promise.resolve(); }, Boolean: outside.Boolean };
      w.window = w; w.top = inside ? outside : w; if (inside) w.TPInside = { from: "" }; vm.runInNewContext(visits, w); }; run(); if (inside) run(); return { made, sent, outside }; };
  let s = start("/home.html", true); check("page after page inside: it is started once, outside, with this release's number", s.made.length === 1 && s.made[0].src === "here.js?v=1.2.3" && s.sent.length === 2 && s.outside.tpHere === true);
  check("a file that doesn't come opens no page anew, and keeps no page in memory", s.made[0].onerror === s.outside.Boolean); s = start("/home.html"); check("a page by itself starts its own", s.made.length === 1); check("the page an email opens has no live line", !start("/emailed.html").made.length);
  check("no error is left behind", !lost.length, lost);
  console.log((fail ? "FAILED" : "OK") + " check-v2-here: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
