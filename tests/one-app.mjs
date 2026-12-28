// tests/one-app.mjs — the site as one app (one-app.js, docs/ONE-APP.md). The owner, 26 December 2026: "make it so that the game runs like a
// seamless app instead of separate webpages". In a real browser with the network off and a pretend Firebase:
//   pages   every page of the list runs inside, in both languages, without an error; address, title and colour follow; one page at a time
//   ways    links, a link into a page, back, forward, a refresh, an invite's address, a big picture closed by the phone's back
//   ready   a page made ready out of sight starts nothing: no Firebase, no sound, no count; and it isn't used if something changed meanwhile
//   music   the tune of My house runs on from page to page without a gap, and fades out where there is none
//   alone   a match alone goes on after a refresh, and is over after a move
//   out     switched off, or when the frame can't open: the separate pages, as before
//   long    dozens of moves: nothing is left behind
//   node tests/one-app.mjs [pages|ways|ready|music|alone|out|long]   Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), only = process.argv.slice(2), sleep = ms => new Promise(r => setTimeout(r, ms));
const bad = []; let pass = 0; const check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : ": " + (typeof x === "string" ? x : JSON.stringify(x)).slice(0, 400))); if (process.env.TP_SAY) console.log(ok ? "ok  " : "BAD ", n, ok ? "" : JSON.stringify(x)); };
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("one-app: NOT RUN in a browser, none here."); process.exit(0); }
const PAGES = [...fs.readFileSync(path.join(root, "one-app.js"), "utf8").match(/var PAGES = \[([^\]]+)\]/)[1].matchAll(/"([a-z-]+)"/g)].map(m => m[1]);
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".webmanifest": "application/json" };
let refuse = "";
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]), f = path.join(root, u === "/" ? "index.html" : u); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  const h = { "content-type": T[path.extname(f)] || "application/octet-stream", "cache-control": "max-age=600" }; if (refuse && u.includes(refuse)) h["x-frame-options"] = "DENY"; r.writeHead(200, h); r.end(fs.readFileSync(f)); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 120000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-3d-apis", "--autoplay-policy=no-user-gesture-required", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const errs = [];
async function open(url, o = {}){
  const p = await (await b.createBrowserContext()).newPage(); await p.setViewport({ width: o.w || 1200, height: o.h || 850 });
  p.on("pageerror", e => errs.push(url + " " + String(e.stack || e.message).slice(0, 300)));
  await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument((lang, one, more) => { try { if (!localStorage.t_seed){ localStorage.t_seed = 1; localStorage.setItem("tp_lang", lang); localStorage.setItem("tp_theme", "light"); if (one) localStorage.setItem("tp_one", one); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "koala", description: "" })); localStorage.setItem("tp_house_guest", JSON.stringify({ told: 1, purse: { earned: 0, spent: 0 } })); localStorage.setItem("tp_acct_tips", "false"); for (const k in more) localStorage.setItem(k, more[k]); } } catch (e){}
    const f = window.fetch; window.__asked = []; window.fetch = function(u){ if (/goatcounter/.test(String(u && u.url || u))) window.__asked.push(String(u)); return f.apply(this, arguments); }; }, o.lang || "en", o.one === undefined ? "1" : o.one, o.ls || {});
  await p.goto(base + url, { waitUntil: "load" }); await whole(p); return p;
}
const whole = (p, name) => p.waitForFunction(n => { const x = window.TPOne && TPOne.now(); return window.TPOne ? !!x && x.ready && !TPOne.moving() && document.querySelectorAll("iframe.tp-page:not(.wait)").length === 1 && (!n || x.f.contentWindow.location.pathname.includes(n)) : document.readyState === "complete"; }, { timeout: 20000, polling: 50 }, name || "").then(() => true, () => false);
const within = async p => { const h = await p.evaluateHandle(() => window.TPOne ? TPOne.now().f : null), e = h.asElement(); return e ? e.contentFrame() : p.mainFrame(); };
const press = async (p, href) => (await within(p)).evaluate(h => { const a = document.createElement("a"); a.href = h; a.textContent = "x"; a.setAttribute("data-no-back", "");      /* the way back is tests/way-back.mjs */ document.body.append(a); a.click(); a.remove(); }, href);
const at = p => p.evaluate(() => { const n = window.TPOne && TPOne.now(), W = n ? n.f.contentWindow : window; return { top: location.pathname + location.search + location.hash, in: W.location.pathname + W.location.search + W.location.hash, title: document.title === W.document.title, frames: document.querySelectorAll("iframe.tp-page:not(.wait)").length, one: !!n, steps: history.length, fits: !n || (document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth && n.f.offsetHeight === innerHeight && document.body.contains(n.f)), bar: (document.querySelector("meta[name=theme-color]") || {}).content === (W.document.querySelector("meta[name=theme-color]") || {}).content }; });
const part = async (n, f) => { if (only.length && !only.includes(n)) return; const t = Date.now(); try { await f(); } catch (e){ check(n + ": ran to its end", false, String(e.stack || e).slice(0, 400)); } if (process.env.TP_SAY) console.log("--", n, Date.now() - t, "ms"); };

await Promise.all([
part("pages", async () => {
  await Promise.all(["en", "ko"].map(async lang => { const p = await open("/home.html", { lang });
    for (const n of PAGES){ await (await within(p)).evaluate(u => rrgGo(u), n + ".html").catch(async () => { await press(p, n + ".html"); }); const ok = await whole(p, n); const a = await at(p); check(lang + " " + n + " runs inside, alone, its address and title outside", ok && a.one && a.frames === 1 && a.top === a.in && a.top.includes(n) && a.title && a.bar && a.fits, a);
      check(lang + " " + n + ": the page's own window knows the site's way out", await (await within(p)).evaluate(() => !!window.TPInside && !document.prerendering && !document.hidden)); if (n === "origin") await press(p, "home.html"), await whole(p, "home"); }
    await p.close(); }));
}),
part("ways", async () => {
  const p = await open("/friends.html"); let a = await at(p); const first = a.steps;
  await press(p, "settings.html"); await whole(p, "settings"); a = await at(p); check("a link is one step forward", a.steps === first + 1 && a.top === "/settings.html", a);
  await press(p, "house.html#wardrobe"); await whole(p, "house"); a = await at(p); check("a link into a page keeps where it leads", /^\/house\.html/.test(a.top) && a.top === a.in, a);
  await p.evaluate(() => history.back()); await sleep(200); await whole(p, "settings"); a = await at(p); check("back is the page before", a.in === "/settings.html" && a.top === a.in && a.title, a);
  await p.evaluate(() => history.forward()); await sleep(200); await whole(p, "house"); a = await at(p); check("forward again", /^\/house/.test(a.in) && a.top === a.in, a);
  await p.reload({ waitUntil: "load" }); await whole(p); a = await at(p); check("a refresh stays on the page, inside", /^\/house/.test(a.in) && a.one && a.frames === 1, a);
  await p.evaluate(() => history.back()); await sleep(200); await whole(p, "settings"); a = await at(p); check("and back still works after it", a.in === "/settings.html", a);
  const f = await within(p); await f.evaluate(() => document.querySelector("#backdropPanel").scrollIntoView()); await sleep(300); const steps = (await at(p)).steps;
  const big = await f.evaluate(() => { const x = document.querySelector("#backdropPanel button[data-bd-look], #backdropPanel .bd-pic, #backdropPanel [data-look]") || [...document.querySelectorAll("#backdropPanel button")].find(e => e.querySelector("img")); if (x) x.click(); return !!x; }); await sleep(600);
  const seen = await f.evaluate(() => !!document.querySelector(".bdv")), more = (await at(p)).steps; await p.evaluate(() => history.back()); await sleep(700); a = await at(p);
  check("a big picture opens and the phone's back closes it, on the same page", big && seen && more >= steps && a.in === "/settings.html" && !(await f.evaluate(() => { const v = document.querySelector(".bdv"); return !!v && v.getClientRects().length > 0 && getComputedStyle(v).opacity !== "0"; })), { big, seen, a });
  await press(p, "settings.html"); await whole(p, "settings"); await (await within(p)).evaluate(() => scrollTo(0, 500)); await sleep(150); await p.reload({ waitUntil: "load" }); await whole(p); await sleep(300); const deep = await (await within(p)).evaluate(() => scrollY); check("and where one had scrolled to", Math.abs(deep - 500) < 60, deep);
  await p.goto(base + "/stamp.html?code=ABCDEF", { waitUntil: "load" }); const start = await p.evaluate(() => TPOne.now().url); await whole(p); check("an invite's address reaches the game whole", /stamp\.html\?code=ABCDEF$/.test(start), start);
  await p.goto(base + "/", { waitUntil: "load" }); a = await at(p); await sleep(300); check("the sign-in page stays outside, and brings in whoever is known", (await p.evaluate(() => /home/.test(location.pathname) ? !!window.TPOne : !window.TPOne)), a);
  await p.close();
}),
part("ready", async () => {
  const p = await open("/friends.html"), f = await within(p); await f.waitForFunction(() => !sessionStorage.getItem("tp_shells_unseen"), { timeout: 8000 }).catch(() => {}); await sleep(600);      // the day's shells have been shown: they are news a page made ready would show again
  await f.evaluate(() => TPInside.ahead("stamp.html")); await p.waitForFunction(() => { const l = document.querySelectorAll("iframe.tp-page"); return l.length === 2 && l[1].tpPage.ready; }, { timeout: 20000 }); await sleep(1500);
  const w = await p.evaluate(() => { const x = document.querySelectorAll("iframe.tp-page")[1], W = x.contentWindow; return { key: x.tpPage.key, hid: W.document.hidden, pre: W.document.prerendering, apps: W.firebase ? W.firebase.apps.length : 0, asked: W.__asked.length, seen: getComputedStyle(x).visibility, inert: x.inert, top: location.pathname, bed: W.TPSfx.bedName() }; });
  check("a page made ready starts nothing: no Firebase, no count, no sound, nobody can reach it", w.hid && w.pre && !w.apps && !w.asked && w.seen === "hidden" && w.inert && w.top === "/friends.html" && !w.bed, w);
  // a fade the browser never begins (seen on Test, 27 December: the covers on Home stayed empty): it is begun by us, one that was already on its way is over
  await p.evaluate(() => { const D = document.querySelectorAll("iframe.tp-page")[1].contentWindow.document, W = D.defaultView, own = D.getAnimations; let at = null; window.__waits = { pending: true, playState: "running", get startTime(){ return at; }, set startTime(t){ at = t; this.pending = false; } }; window.__was = Object.assign(Object.create(W.CSSTransition.prototype), { finish(){ this.over = true; } }); for (const [k, v] of [["pending", true], ["playState", "running"]]) Object.defineProperty(__was, k, { value: v }); let once = 0; D.getAnimations = () => own.call(D).concat(__waits, once++ ? [] : [__was]); });
  await f.evaluate(() => rrgGo("stamp.html")); const t = Date.now(); await whole(p, "stamp"); const took = await p.evaluate(() => TPOne.log.at(-1).ms); await sleep(600);
  const s = await (await within(p)).evaluate(() => ({ pre: document.prerendering, hid: document.hidden, apps: firebase.apps.length, started: RRG._started })); const w2 = await p.evaluate(() => ({ was: __was.over, waits: __waits.startTime })); check("a fade begun out of sight is over, one that waits for ever is begun", w2.was && typeof w2.waits === "number", w2); check("shown, it begins at once", !s.pre && !s.hid && s.apps === 1 && s.started, s); check("and it was there within a blink: the very page made ready", took < 400, { took, was: w.key, is: await p.evaluate(() => TPOne.now().key) });
  const g = await within(p); await g.evaluate(() => TPInside.ahead("friends.html")); await sleep(1500); await g.evaluate(() => { localStorage.setItem("tp_lang", "ko"); rrgGo("friends.html"); }); await whole(p, "friends"); check("something changed meanwhile: the page is made anew", await (await within(p)).evaluate(() => document.documentElement.lang === "ko"));
  await p.close();
}),
part("music", async () => {
  const p = await open("/friends.html");
  await p.evaluate(() => { const S = TPOne.stay, A = S.AC; S.AC = function(){ const c = new A(), g = c.createGain(), an = c.createAnalyser(); an.fftSize = 1024; g.connect(an); an.connect(c.destination); const far = c.createAnalyser(); far.fftSize = 32768; g.connect(far); window.__far = far; Object.defineProperty(c, "destination", { value: g }); window.__an = an; window.__cuts = 0; const make = c.createBufferSource.bind(c); c.createBufferSource = () => { const x = make(); for (const k of ["start", "stop"]){ const f = x[k].bind(x); x[k] = (...a) => { if (x.loop) __cuts++; return f(...a); }; } return x; }; return c; };
    window.__lv = []; const d = new Float32Array(1024); setInterval(() => { let v = 0; if (window.__an){ __an.getFloatTimeDomainData(d); for (const x of d) v += x * x; v = Math.sqrt(v / 1024); } __lv.push([performance.now(), v]); }, 20);
    // the longest silence, read from the sound itself, two thirds of a second back each time: a page that is busy for a moment looks away, the sound goes on
    window.__quiet = []; const D = new Float32Array(32768); setInterval(() => { if (!window.__far) return; __far.getFloatTimeDomainData(D); let run = 0, most = 0; for (let i = 0; i < D.length; i += 512){ let v = 0; for (let k = i; k < i + 512; k++) v += D[k] * D[k]; run = Math.sqrt(v / 512) < .0015 ? run + 1 : 0; most = Math.max(most, run); } __quiet.push([performance.now(), most * 512 / __far.context.sampleRate * 1000]); }, 150); });
  const gap = t => p.evaluate(t => Math.round(Math.max(...__quiet.filter(x => x[0] >= t).map(x => x[1]))), t), now = () => p.evaluate(() => performance.now()), level = () => p.evaluate(() => Math.max(...__lv.slice(-20).map(x => x[1])));
  await p.mouse.click(600, 20); await press(p, "house.html"); await whole(p, "house"); await p.waitForFunction(() => __lv.at(-1)[1] > .004, { timeout: 15000 }).catch(() => {}); await sleep(1500); check("My house's tune starts without another touch", await level() > .004, await level());
  let t = await now(); const cuts = await p.evaluate(() => __cuts); await press(p, "house.html?again=1"); await whole(p, "house"); await sleep(3500);
  const runs = { cuts: await p.evaluate(() => __cuts) - cuts, silence: await gap(t) }; check("the tune runs on while the page inside changes: nothing stops or starts, and no silence longer than its own longest rest (half a second)", !runs.cuts && runs.silence < 600, runs);
  await press(p, "friends.html"); await whole(p, "friends"); await sleep(3500); check("where there is no music it fades out", await level() < .002, await level());
  const one = await p.evaluate(() => TPOne.stay.ctx.state); check("one speaker for the whole site", one === "running", one); await p.close();
}),
part("alone", async () => {
  const p = await open("/stamp.html"); let f = await within(p);
  const start = async () => { f = await within(p); await f.evaluate(() => { TPAlone.add("easy"); TPAlone.start ? 0 : 0; }); await f.evaluate(() => { const g = document.getElementById("startSoloBtn") || document.getElementById("stStartBtn") || [...document.querySelectorAll("button")].find(x => /^(Start|Play)\b/.test(x.textContent.trim()) && x.getClientRects().length); g.click(); }); return f.waitForFunction(() => mpState.alone && mpState.active, { timeout: 15000 }).then(() => true, () => false); };
  await f.evaluate(() => { const m = document.getElementById("modeSoloBtn"); if (m) m.click(); }); await sleep(500);
  const on = await start(); check("a match alone starts inside", on, await f.evaluate(() => document.getElementById("stageRoot").dataset.stage)); if (!on) return p.close(); await sleep(1500);
  await p.reload({ waitUntil: "load" }); await whole(p); f = await within(p); check("a refresh in the middle of it: the match goes on", await f.waitForFunction(() => mpState.alone && mpState.active, { timeout: 10000 }).then(() => true, () => false));
  await f.evaluate(() => rrgGo("friends.html")); await whole(p, "friends"); await (await within(p)).evaluate(() => rrgGo("stamp.html")); await whole(p, "stamp"); await sleep(800); check("left for another page, it is over", await (await within(p)).evaluate(() => !mpState.active)); await p.close();
})
]);
await part("out", async () => {
  let p = await open("/friends.html"); await (await within(p)).evaluate(() => { localStorage.setItem("tp_one", "0"); rrgGo("settings.html"); }); await sleep(1500); await p.waitForFunction(() => /settings/.test(location.pathname) && document.readyState === "complete", { timeout: 15000 }).catch(() => {}); check("switched off: the next page is a page of its own", await p.evaluate(() => !window.TPOne && !window.TPInside && !!document.getElementById("topbar") && /settings/.test(location.pathname))); await p.close();
  refuse = "friends"; p = await open("/friends.html").catch(() => null); if (!p) p = (await b.pages()).at(-1); await sleep(1500); check("a frame that can't open: the page by itself", await p.evaluate(() => !window.TPOne && !!document.getElementById("topbar") && /friends/.test(location.pathname)), await p.evaluate(() => [!!window.TPOne, location.href])); refuse = ""; await p.close();
  p = await open("/friends.html", { one: "" }); check("a check of ours sees the pages by themselves", await p.evaluate(() => !window.TPOne)); await p.close();
});      // by itself: it makes the server refuse a page

await part("long", async () => {
  const p = await open("/friends.html"), c = await p.createCDPSession(), size = async () => { await c.send("HeapProfiler.collectGarbage"); await sleep(200); await c.send("HeapProfiler.collectGarbage"); const m = await p.metrics(); return { docs: m.Documents, nodes: m.Nodes, mb: Math.round(m.JSHeapUsedSize / 1e5) / 10 }; };
  const round = async n => { for (let i = 0; i < n; i++) for (const u of ["settings.html", "home.html", "friends.html"]){ await (await within(p)).evaluate(u => rrgGo(u), u); if (!await whole(p, u.split(".")[0])) return; } };
  await round(2); const a = await size(); await round(6); const z = await size(); check("dozens of moves leave nothing behind", z.docs <= a.docs + 4 && z.nodes < a.nodes * 1.3 + 500 && z.mb < a.mb * 1.3 + 3, { before: a, after: z }); if (process.env.TP_SAY) console.log(a, z); await p.close();
});
check("no page error anywhere", !errs.length, errs.slice(0, 3)); await b.close(); srv.close();
bad.forEach(x => console.log("FAIL  one-app: " + x)); console.log("one-app: " + pass + " passed, " + bad.length + " failed"); process.exit(bad.length ? 1 : 0);
