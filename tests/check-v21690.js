// check-v21690 — every page is counted, once, and says nothing private (v2.169.0).
// visits.js tells GoatCounter that a page was opened. Fails if: a page lacks
// it, has it twice, or isn't in its list; anything else on the site counts
// too; an address (invite codes, verses), a title, a name or an account could
// go out; Test and Live mix; a page that only passes a visitor on is counted;
// the policy line would block it; or it could stop a page from working.
// See it for real: tools/visits.html. node tests/check-v21690.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8"), bare = s => s.replace(/<!--[\s\S]*?-->/g, "");
let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const code = read("visits.js"), LIVE = "13pages.github.io", TEST = "some-test.github.io";
const all = fs.readdirSync(root), html = all.filter(f => /\.html$/.test(f)), stubs = html.filter(f => /http-equiv="refresh"/.test(read(f))), pages = html.filter(f => !stubs.includes(f));

// ── a browser made of paper ──
function visit(o){
  const sent = [], on = [], doc = { referrer: o.from || "", title: o.title || "", visibilityState: o.hidden ? "hidden" : "visible",
    addEventListener: (t, f) => on.push(f), removeEventListener: (t, f) => on.splice(on.indexOf(f), 1) };
  const u = new URL("https://" + (o.host || TEST) + (o.at || "/home.html"));
  const win = { document: doc, location: { hostname: u.hostname, pathname: u.pathname, search: u.search, hash: u.hash, href: u.href }, screen: { width: 390 }, navigator: { webdriver: !!o.robot }, URL, tpLeaving: o.leaving,
    fetch: (url, how) => { sent.push({ u: new URL(url), how }); if (o.breaks === "throws") throw new Error("blocked"); return o.breaks ? Promise.reject(new Error("down")) : Promise.resolve({}); } };
  Object.defineProperty(win, "localStorage", { get(){ if (o.breaks) throw new Error("SecurityError"); return { getItem: k => (o.store || {})[k] || null }; } });
  win.window = win; win.top = o.framed ? {} : win;
  const ctx = vm.createContext(win), run = () => vm.runInContext(code, ctx);
  run(); if (o.twice) run();
  return { sent, look: () => { doc.visibilityState = "visible"; on.slice().forEach(f => f()); } };
}
const rejected = []; process.on("unhandledRejection", e => rejected.push(e));

// 1. every page, once, by its own name
check("pages found", pages.length >= 11 && stubs.length === 1);
const names = new Set();
pages.forEach(f => {
  const tags = bare(read(f)).match(/<script\b[^>]*visits\.js[^>]*>/g) || [];
  check(f + " loads visits.js once, without waiting for it", tags.length === 1 && /^<script src="visits\.js\?v=[\d.]+" async>$/.test(tags[0]));
  const s = visit({ at: "/" + f, twice: true }).sent;
  check(f + " is counted once: add it to the list in visits.js", s.length === 1);
  if (!s.length) return;
  check(f + " goes by its own name", s[0].u.searchParams.get("p") === (f === "index.html" ? "/" : "/" + f) && !names.has(s[0].u.searchParams.get("t"))); names.add(s[0].u.searchParams.get("t"));
  check(f + ": the short address is the same page", visit({ at: "/" + (f === "index.html" ? "" : f.replace(".html", "")) }).sent[0].u.searchParams.get("p") === s[0].u.searchParams.get("p"));
});
stubs.forEach(f => check(f + " only passes people on, so it isn't counted", !read(f).includes("visits.js") && !visit({ at: "/" + f }).sent.length));
html.forEach(f => { // a jump before the page is drawn: the next page counts, this one doesn't
  const s = bare(read(f)), head = s.slice(0, s.includes("visits.js") ? s.indexOf("visits.js") : 0);
  (head.match(/^.*location\.(?:replace|assign)\(.*$/gm) || []).forEach(l => check(f + ": says it is leaving before it passes a visitor on", l.includes("window.tpLeaving =")));
});
check("a page on its way to another isn't counted", !visit({ leaving: true }).sent.length && visit({ leaving: false }).sent.length === 1);

// 2. nothing private leaves
const secret = /GRACEX|grace|QWERTY|verse|uid|you@|niv|code|room|#|joel/i;
["/stamp.html?code=QWERTY&room=QWERTY#uid=GRACEX", "/?code=QWERTY", "/origin.html?verse=3&who=you@example.com", "/friends.html#GRACEX"].forEach(at =>
  ["https://" + TEST + "/impostor.html?code=QWERTY", "https://chat.example.com/room/GRACEX?code=QWERTY#uid", "http://someone:QWERTY@example.org/x", "android-app://com.GRACEX/", "javascript:QWERTY", "not an address", ""].forEach(from => {
    const s = visit({ at, from, title: "● GRACEX is still here", store: { rrgAccountCache: "GRACEX" } }).sent, u = s[0] && s[0].u;
    check(at + " from " + from + ": says only what it may", s.length === 1 && [...u.searchParams.keys()].every(k => /^(p|t|r|s|b|rnd)$/.test(k)) && !secret.test(decodeURIComponent(u.href.replace(/&rnd=\w+$/, ""))));
  }));
const ref = from => visit({ from }).sent[0].u.searchParams.get("r");
check("where a visitor came from: the site's name only, and never our own", ref("https://www.google.com/search?q=x") === "https://www.google.com" && ref("https://" + TEST + "/home.html") === null && ref("") === null);
{ const how = visit({}).sent[0].how; check("no cookies and no address of ours go along, and it outlives the page", how.credentials === "omit" && how.referrerPolicy === "no-referrer" && how.keepalive === true && !how.body && !how.headers && !how.method); }
check("it reads nothing else: no address bar, title, account or storage", !/location\.(search|hash|href)|\.title|sessionStorage|RRG|firebase|cookie\b/.test(code.replace(/\/\/.*$/gm, "")) && (code.match(/localStorage/g) || []).length === 1);

// 3. Test and Live apart, nowhere else
const where = host => (visit({ host }).sent[0] || { u: { hostname: "" } }).u.hostname;
check("Live counts as Live, Test as Test", where(LIVE) === "13pages.goatcounter.com" && where(TEST) === "revelation-reciting-game.goatcounter.com");
["localhost", "127.0.0.1", "example.com", "13pages.github.io.example.com", "a.b.github.io"].forEach(h => check("nothing is sent from " + h, !where(h)));
check("a made-up page, a folder and a frame send nothing", ["/nope.html", "/tools/home.html", "/constructor", "/__proto__"].every(at => !visit({ at }).sent.length) && !visit({ framed: true }).sent.length);
check("a test robot says so; a browser that asked not to be counted isn't", visit({ robot: true }).sent[0].u.searchParams.get("b") === "153" && visit({}).sent[0].u.searchParams.get("b") === null && !visit({ store: { skipgc: "t" } }).sent.length);
{ const v = visit({ hidden: true }); const before = v.sent.length; v.look(); v.look(); check("a tab nobody has looked at counts when they do, once", before === 0 && v.sent.length === 1); }

// 4. the only counter, and the policy line lets it through
all.filter(f => /\.(html|js|css)$/.test(f)).forEach(f => {
  const s = read(f), csp = (/Content-Security-Policy" content="([^"]+)"/.exec(s) || ["", ""])[1], line = csp.replace(/&#42;/g, "*");
  if (csp) check(f + ": may reach the two counters and no other", (line.match(/\S*goatcounter\S*/g) || []).map(x => x.replace(";", "")).join(" ") === "https://revelation-reciting-game.goatcounter.com https://13pages.goatcounter.com" && /connect-src [^;]*goatcounter/.test(line));
  check(f + ": no second counter", f === "visits.js" || !/goatcounter|zgo\.at|umami|google-analytics|googletagmanager|plausible\.io|sendBeacon/i.test(s.replace(csp, "")));
});

// 5. blocked or down: the page never knows
["throws", "down"].forEach(b => { let ok = true; try { visit({ breaks: b }); } catch(e){ ok = false; } check("a page goes on when it " + b, ok); });
setTimeout(() => { check("no error is left behind", !rejected.length);
  console.log((fail ? "FAILED" : "OK") + " check-v21690: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0); }, 20);
