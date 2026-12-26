// tests/files.mjs: the files that stay on the device (sw.js, device.js), rehearsed with releases of its own on a little server that
// behaves like GitHub Pages. Nobody may be left with an old version, no page may get a mix of two releases, and the switch must take
// the worker off again. (The owner, 26 December 2026: "preload as much of everything so that the game runs like a seamless app")
//   node tests/files.mjs [part ...]    parts: update lobby tabs slow wrong off alone before idle full cleared none down half panel range
// Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import os from "os"; import path from "path"; import cp from "child_process"; import crypto from "crypto"; import zlib from "zlib"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), only = process.argv.slice(2);
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("files: NOT RUN, no browser here. After a change to sw.js or device.js run it where there is one."); process.exit(0); }
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x = "") => { if (ok) pass++; else { bad.push(n); console.log("FAIL  " + n + (x ? ": " + x : "")); } };

/* ---------- releases: the site as it stands, under other numbers, with a mark in some files. Music and pictures of the test folder aren't needed. */
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "tp-files-"));
process.on("exit", () => fs.rmSync(TMP, { recursive: true, force: true }));
const p2 = path.join, put = (p, s) => { fs.rmSync(p, { force: true }); fs.writeFileSync(p, s); };   // never through a link into the site itself
function release(name, v, change = {}){
  const to = path.join(TMP, name); fs.mkdirSync(to);
  cp.execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], { cwd: root, maxBuffer: 1 << 26 }).toString().split("\0").filter(f => f && !/^(tests|docs|music|tools\/blender)\//.test(f) && fs.existsSync(path.join(root, f))).forEach(f => { const p = path.join(to, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.symlinkSync(path.join(root, f), p); });
  fs.mkdirSync(path.join(to, "music")); fs.writeFileSync(path.join(to, "music/inspired.mp3"), crypto.createHash("sha512").update(name).digest().toString("hex").repeat(4000));
  put(p2(to, ".gitignore"), fs.readFileSync(p2(root, ".gitignore"))); cp.execSync("git init -q", { cwd: to });
  fs.readdirSync(to, { recursive: true }).filter(f => /\.(js|html|css)$/.test(f) && !/^(tools|\.git)/.test(f)).forEach(f => put(p2(to, f), fs.readFileSync(p2(to, f), "utf8").replace(/\?v=2\.\d+\.\d+/g, "?v=" + v)));
  ["tools/files.js", "sw.js", "release.js", "files.json", "device.js"].forEach(f => { if (fs.existsSync(p2(to, f))) put(p2(to, f), fs.readFileSync(p2(to, f))); });
  if (fs.readFileSync(path.join(to, "release.js"), "utf8").match(/TPRelease = .*files: "(\w+)"/)[1] !== "on") cp.execSync("node tools/files.js on", { cwd: to });
  Object.entries(change).forEach(([f, x]) => put(p2(to, f), x(fs.readFileSync(p2(to, f), "utf8"))));
  cp.execSync("node tools/files.js", { cwd: to }); return to;
}
const mark = m => ({ "home.html": s => s.replace("</body>", `<i id="mark" hidden>${m}</i></body>`), "app.css": s => s + `\n:root{--mark:"${m}"}\n`, "visits.js": s => s + `\n;window.__mark="${m}";\n`, "podium3d-kit.js": s => s + `\nexport const MARK="${m}";\n` });
const A = release("a", "2.900.0", mark("A")), B = release("b", "2.901.0", mark("B")), C = release("c", "2.902.0", { ...mark("C"), "review.html": s => s + "<!-- c -->" });

const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".webp": "image/webp", ".svg": "image/svg+xml", ".png": "image/png", ".mp3": "audio/mpeg", ".webmanifest": "application/manifest+json" };
async function site(dir){
  const S = { dir, list: [], down: false, hook: null, n: 0 };
  const srv = http.createServer(async (q, r) => {
    if (S.down) return q.socket.destroy();
    let u = decodeURIComponent(q.url.split("?")[0]).slice(1) || "index.html"; const it = { u: q.url.slice(1), p: u, kb: 0, st: 0 }; S.list.push(it);
    if (S.hook){ const x = await S.hook(u, q, r, it); if (x === true) return; if (typeof x === "string") u = x; }
    let f = path.join(S.dir, u); if (!fs.existsSync(f) && fs.existsSync(f + ".html")) f += ".html";
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()){ it.st = 404; r.writeHead(404); return r.end("not here"); }
    let b = fs.readFileSync(f); const tag = '"' + crypto.createHash("md5").update(b).digest("hex") + '"', H = { "content-type": T[path.extname(f)] || "application/octet-stream", "cache-control": "max-age=600", etag: tag };
    if (q.headers["if-none-match"] === tag){ it.st = 304; r.writeHead(304, H); return r.end(); }
    if (/\.(html|js|css|json)$/.test(f)){ b = zlib.gzipSync(b, { level: 1 }); H["content-encoding"] = "gzip"; }
    it.st = 200; it.kb = b.length / 1000; H["content-length"] = b.length; r.writeHead(200, H); r.end(b);
  });
  await new Promise(f => srv.listen(0, "127.0.0.1", f)); S.srv = srv; S.base = "http://127.0.0.1:" + srv.address().port; return S;
}
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-dev-shm-usage", "--disable-gpu", "--autoplay-policy=no-user-gesture-required", "--disable-background-timer-throttling", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
async function person(o = {}){ const ctx = await b.createBrowserContext(); ctx.tab = async () => { const p = await ctx.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message.slice(0, 160))); await p.evaluateOnNewDocument(pretendFirebase);
    await p.evaluateOnNewDocument(o => { window.TP_FILES = true; try { Object.defineProperty(NetworkInformation.prototype, "effectiveType", { get: () => "4g" }); } catch(e){}   // a busy test computer is taken for a slow line, and there nothing is fetched ahead
      if (o.none) Object.defineProperty(Navigator.prototype, "serviceWorker", { get: () => undefined });
      try { if (!localStorage.rrgGuestProfile){ localStorage.setItem("tp_lang", "en"); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "dolphin", description: "" })); } } catch(e){} }, o); return p; }; return ctx; }
const go = async (p, S, u = "home.html") => { const n = S.list.length, t = Date.now(); await p.goto(S.base + "/" + u, { waitUntil: "load", timeout: 30000 }); return { ms: Date.now() - t, asked: S.list.slice(n) }; };
const until = async (p, f, ms = 20000, ...a) => { try { await p.waitForFunction(f, { timeout: ms, polling: 100 }, ...a); return true; } catch(e){ return false; } };
/* which release is this page made of? the page, its styles, its scripts */
const made = p => p.evaluate(() => [TPDevice.release, (document.getElementById("mark") || {}).textContent, getComputedStyle(document.documentElement).getPropertyValue("--mark").replace(/"/g, ""), window.__mark].join(" "));
const IS = { A: "2.900.0 A A A", B: "2.901.0 B B B", C: "2.902.0 C C C" };
const plan = p => p.evaluate(() => TPDevice.all.look().then(x => x && { v: x.v, need: x.need.length, code: x.code.length, news: x.news.map(y => y[0]) }));
const kept = p => p.evaluate(async () => (await (await caches.open("tp-files")).keys()).map(k => k.url.replace(/^.*__kept\/.{8}\//, "")));
/* let the worker in and wait until every script of the release is there */
async function settle(p, S, u){ await go(p, S, u); check("the worker comes in", await until(p, () => navigator.serviceWorker.controller, 45000)); for (let i = 0; i < 200; i++){ const x = await plan(p); if (x && x.v && !x.code) return true; await sleep(300); } check("every script of the release is fetched", false, JSON.stringify(await plan(p))); }
const minute = p => p.evaluate(async () => { const c = await caches.open("tp-files-meta"), k = (await c.keys()).find(x => /__state$/.test(x.url)), s = await (await c.match(k)).json(); return s.at; });
const news = async p => { await p.evaluate(() => TPDevice.check()); return until(p, () => TPDevice.fresh()); };
const left = p => p.evaluate(async () => ({ workers: (await navigator.serviceWorker.getRegistrations()).length, stores: await caches.keys() }));

const PARTS = {
  /* a release: the next page is the new one, only what changed comes, and nothing else is thrown away */
  async update(){ const S = await site(A), p = await (await person()).tab(); await settle(p, S); let x = await go(p, S); check("second visit: nothing is downloaded", x.asked.filter(q => q.st === 200 && !/^(sw|release)\.js/.test(q.u)).length === 0, x.asked.map(q => q.u).join()); check("it is release A", await made(p) === IS.A, await made(p));
    S.dir = B; check("the open page hears of B", await news(p)); check("and stays A", await made(p) === IS.A); x = await go(p, S); check("the next page is B, all of it", await made(p) === IS.B, await made(p));
    const got = x.asked.filter(q => q.st === 200).map(q => q.p).sort(); check("only what changed came", got.every(q => /^(home\.html|app\.css|visits\.js|podium3d-kit\.js|files\.json|release\.js|sw\.js)$/.test(q)), got.join());
    await sleep(2500); await settle(p, S); const n = S.list.length; S.dir = C; await news(p); await go(p, S); check("then C", await made(p) === IS.C); await settle(p, S); await sleep(3500); const k = await kept(p); check("of the old releases nothing is left", k.filter(f => f === "app.css").length === 1 && k.filter(f => f === "visits.js").length === 1, k.filter(f => /^(app\.css|visits)/.test(f)).join());
    S.dir = A; await p.evaluate(() => TPDevice.check()); await sleep(1200); await go(p, S); check("an older release brought back is taken, too", await made(p) === IS.A, await made(p)); check("no error on the way", !p.errs.length, p.errs.join()); S.srv.close(); },
  /* a room stands open while a release goes up: what the page still asks for is of its own release */
  async lobby(){ const S = await site(A), P = await person(), p = await P.tab(); await settle(p, S, "stamp.html"); await go(p, S, "stamp.html"); S.dir = B; await news(p); const q = await P.tab(); await go(q, S); check("another tab is B", await made(q) === IS.B, await made(q)); await sleep(4000);   // tidying up has run
    const n = S.list.length, m = await p.evaluate(async () => (await import("./podium3d-kit.js?v=2.900.0")).MARK).catch(e => String(e)); check("a script the open page asks for late is A's", m === "A", m); check("without the line", !S.list.slice(n).some(x => /podium3d-kit/.test(x.u)));
    const h = await p.evaluate(() => fetch("home.html").then(r => r.text()).then(t => /id="mark" hidden>(\w)</.exec(t)[1])); check("a page it reads is A's", h === "A", h); const m2 = await q.evaluate(async () => (await import("./podium3d-kit.js?v=2.901.0")).MARK).catch(e => String(e)); check("and B's in the other tab", m2 === "B", m2); S.srv.close(); },
  /* three tabs, one after the other onto the new release */
  async tabs(){ const S = await site(A), P = await person(), l = [await P.tab(), await P.tab(), await P.tab()]; await settle(l[0], S); await Promise.all(l.slice(1).map((p, i) => go(p, S, ["friends.html", "home.html"][i]))); S.dir = B; await news(l[0]); await go(l[2], S); check("the third tab is B", await made(l[2]) === IS.B); check("the first still A", await made(l[0]) === IS.A);
    await Promise.all(l.map(p => go(p, S))); for (const p of l) check("then all are B", await made(p) === IS.B, await made(p)); S.srv.close(); },
  /* a line so slow that the question for the newest release isn't answered: the kept page opens, whole, and hears of it later */
  async slow(){ const S = await site(A), p = await (await person()).tab(); await settle(p, S); await sleep(300); S.dir = B; S.hook = async u => { if (u === "release.js") await sleep(5000); }; await p.evaluate(async () => { const c = await caches.open("tp-files-meta"), k = (await c.keys()).find(x => /__state$/.test(x.url)); await c.delete(k); }); await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r && 0));
    const cdp = await p.createCDPSession(); await stopWorker(p); await sleep(300);
    // the state is gone with the worker, so put it back with an old time
    await p.evaluate(async () => { const c = await caches.open("tp-files-meta"); const base = new URL("./", location.href).href; await c.put(base + "__state", new Response(JSON.stringify({ v: "2.900.0", at: 1, mode: "on", who: {}, gone: 0 }))); });
    const x = await go(p, S); check("the kept page opens within three seconds", x.ms < 3000, x.ms + " ms"); check("whole", await made(p) === IS.A, await made(p)); check("it hears of B a little later", await until(p, () => TPDevice.fresh(), 9000)); S.hook = null; await go(p, S); check("and the next one is B", await made(p) === IS.B, await made(p)); S.srv.close(); },
  /* the list was forgotten, is broken, or GitHub is still laying the files out: the site goes on as if there were no worker */
  async wrong(){ const S = await site(A), p = await (await person()).tab(); await settle(p, S);
    const D = release("forgot", "2.903.0", mark("D")); put(path.join(D, "files.json"), fs.readFileSync(path.join(A, "files.json"))); S.dir = D; await p.evaluate(() => TPDevice.check()); await sleep(1000); await go(p, S); check("a forgotten list: the page is the new one all the same", await made(p) === "2.903.0 D D D", await made(p));
    put(path.join(D, "files.json"), '{"v":"2.903.0","f":{\n"a":'); await go(p, S); check("a broken list, too", await made(p) === "2.903.0 D D D", await made(p)); fs.unlinkSync(path.join(D, "files.json")); await go(p, S); check("and none", await made(p) === "2.903.0 D D D", await made(p));
    cp.execSync("node tools/files.js", { cwd: D }); await p.evaluate(() => TPDevice.check()); await sleep(1000); await settle(p, S); check("once it is right the files are kept again", await made(p) === "2.903.0 D D D");
    // half laid out: the new number is there, some files are still the old ones
    const E = release("half", "2.904.0", mark("E")); S.dir = E; S.hook = u => u === "app.css" || u === "visits.js" ? path.relative(E, path.join(D, u)) : undefined; await p.evaluate(() => TPDevice.check()); await sleep(1000); await go(p, S).catch(() => {}); await sleep(1500); S.hook = null; await sleep(2500); await go(p, S); check("files that were late are asked for again, none is kept wrongly", await made(p) === "2.904.0 E E E", await made(p)); S.srv.close(); },
  /* THE WAY OUT */
  async off(){ const S = await site(A), P = await person(), p = await P.tab(), q = await P.tab(); await settle(p, S); await go(q, S); const O = release("off", "2.905.0", mark("O")); cp.execSync("node tools/files.js off && node tools/files.js", { cwd: O }); S.dir = O;
    await p.evaluate(() => TPDevice.check()); await sleep(800); await go(p, S); check("switched off: the page is the newest", await made(p) === "2.905.0 O O O", await made(p)); await sleep(1500); await go(p, S); await sleep(800); let l = await left(p); check("no worker and no store is left", !l.workers && !l.stores.length, JSON.stringify(l)); check("a tab that stood open works on", await q.evaluate(() => fetch("home.html").then(r => r.ok))); await go(q, S); check("and is the newest, too", await made(q) === "2.905.0 O O O"); l = await left(q); check("it stays gone", !l.workers && !l.stores.length, JSON.stringify(l));
    const N = release("on", "2.906.0", mark("N")); S.dir = N; await settle(p, S, "home.html?on"); check("switched on again it works again", await made(p) === "2.906.0 N N N", await made(p)); S.srv.close(); },
  /* and by sw.js alone: a worker that no longer listens to release.js is replaced by the browser itself */
  async alone(){ const S = await site(A), p = await (await person()).tab(); await settle(p, S);
    const R = release("alone", "2.906.0", mark("R")); cp.execSync("node tools/files.js off", { cwd: R }); put(path.join(R, "release.js"), fs.readFileSync(path.join(A, "release.js"))); S.dir = R; let gone = false, l; for (let j = 0; j < 12 && !gone; j++){ await go(p, S, "friends.html"); await sleep(1200); l = await left(p); gone = !l.workers && !l.stores.length; } check("the new sw.js alone takes the old one off", gone, JSON.stringify(l)); S.dir = B; await settle(p, S, "home.html?again"); check("and it can come back", await made(p) === IS.B, await made(p)); S.srv.close(); },
  /* a site from before all this is brought back: no sw.js, no release.js */
  async before(){ const S = await site(A), p = await (await person()).tab(); let l; await settle(p, S);
    const F = release("before", "2.907.0", mark("F")); ["sw.js", "release.js", "files.json", "device.js"].forEach(f => fs.unlinkSync(path.join(F, f))); fs.readdirSync(F).filter(f => /\.html$/.test(f)).forEach(f => put(path.join(F, f), fs.readFileSync(path.join(F, f), "utf8").replace(/<script src="device\.js[^\n]*\n/, ""))); S.dir = F; await sleep(300);
    await p.evaluate(() => TPDevice.check()); await sleep(600); await go(p, S); check("a site from before the worker comes through", await p.evaluate(() => document.getElementById("mark").textContent) === "F"); await sleep(61000); await go(p, S, "home.html?later"); await sleep(1500); l = await left(p); check("and takes the worker off after a minute", !l.workers && !l.stores.length, JSON.stringify(l)); S.srv.close(); },
  async idle(){ const S = await site(A), p = await (await person()).tab(); await settle(p, S); const O = release("idle", "2.905.0", mark("I")); cp.execSync("node tools/files.js idle && node tools/files.js", { cwd: O }); S.dir = O; await p.evaluate(() => TPDevice.check()); await sleep(1000); await go(p, S); check("asleep: the page is the newest", await made(p) === "2.905.0 I I I", await made(p)); check("and nothing is kept", !(await kept(p)).length); S.srv.close(); },
  /* no room on the device */
  async full(){ const S = await site(A), p = await (await person()).tab(), s = await p.createCDPSession(); await settle(p, S); await s.send("Storage.overrideQuotaForOrigin", { origin: S.base, quotaSize: 14e6 }); await p.evaluate(() => TPDevice.all.start()); check("it says that the device is full", await until(p, () => TPDevice.all.state().full, 30000), JSON.stringify(await p.evaluate(() => TPDevice.all.state())));
    S.dir = B; await news(p); await go(p, S); check("the site goes on, in the newest release", await made(p) === IS.B, await made(p)); await go(p, S, "stamp.html"); check("other pages open", await p.evaluate(() => !!window.__tpWhole)); S.srv.close(); },
  /* the phone clears the site's storage */
  async cleared(){ const S = await site(A), P = await person(), p = await P.tab(), s = await p.createCDPSession(); await settle(p, S); await p.evaluate(() => Promise.all(["tp-files", "tp-files-meta"].map(k => caches.delete(k)))); await go(p, S); check("without its store the page opens", await made(p) === IS.A); await sleep(800); await s.send("Storage.clearDataForOrigin", { origin: S.base, storageTypes: "all" }); await go(p, S); check("and after everything was cleared", await made(p) === IS.A); await settle(p, S); check("the files come back", (await kept(p)).length > 100); S.srv.close(); },
  /* a browser without workers */
  async none(){ const S = await site(A), p = await (await person({ none: true })).tab(); await go(p, S); check("the page works", await made(p) === IS.A); await sleep(3000); check("nothing is kept, nothing breaks", !p.errs.length && !(await p.evaluate(() => TPDevice.all.state())).can, p.errs.join()); S.dir = B; await go(p, S, "home.html?x=1"); check("the newest page comes", (await made(p)).startsWith("2.901.0")); S.srv.close(); },
  /* no line at all */
  async down(){ const S = await site(A), p = await (await person()).tab(); await settle(p, S); for (const u of ["home.html", "origin.html", "stamp.html"]) await go(p, S, u); S.down = true; for (const u of ["home.html", "origin.html", "stamp.html", "settings.html"]){ await go(p, S, u).catch(e => p.errs.push(String(e).slice(0, 80))); check(u + " opens without a line", await p.evaluate(() => !!window.__tpWhole).catch(() => false)); } check("no error", !p.errs.length, p.errs.join()); S.srv.close(); },
  /* a download that stops half way, goes on, is paused, stopped, taken away */
  async half(){ const S = await site(A), P = await person(); let p = await P.tab(); await settle(p, S); const st = () => p.evaluate(() => TPDevice.all.state()); await p.evaluate(() => TPDevice.all.look()); const a = await st(); await p.evaluate(() => TPDevice.all.start()); await sleep(2500); await p.close(); p = await P.tab(); await go(p, S, "settings.html"); await sleep(1500); const c = await st(); check("closed half way: some of it is there", c.have > a.have && c.have < c.all, JSON.stringify([a.have, c.have, c.all])); check("and it goes on by itself", c.on && await until(p, h => TPDevice.all.state().have > h, 20000, c.have));
    await p.evaluate(() => TPDevice.all.pause()); await sleep(1200); const h = (await st()).have; await sleep(1500); check("paused, it stands still", (await st()).have === h && (await st()).paused); S.down = true; await p.evaluate(() => TPDevice.all.start()); await sleep(1500); S.down = false; check("after a lost line it goes on, to the end", await until(p, () => TPDevice.all.state().done, 60000), JSON.stringify(await st())); const x = await st(); check("all of it is there", x.have === x.all && x.all > 5e7, JSON.stringify([x.have, x.all]));
    S.dir = B; await news(p); await go(p, S); check("a release afterwards fetches only what is new", await until(p, () => TPDevice.all.state().done && TPDevice.all.state().known, 60000)); await p.evaluate(() => TPDevice.all.drop()); await sleep(600); check("taken away again", (await kept(p)).length < 60 && !(await st()).on, String((await kept(p)).length)); S.srv.close(); },
  /* Settings: every button of "Download everything", pressed */
  async panel(){ const S = await site(A), p = await (await person()).tab(); await settle(p, S); await go(p, S, "settings.html"); const E = "#downloadPanel", says = (r, ms = 15000) => until(p, (e, r) => { const x = document.querySelector(e); return !x.hidden && new RegExp(r).test(x.innerText); }, ms, E, r), words = () => p.evaluate(e => { const x = document.querySelector(e); return x.hidden ? "(hidden)" : x.innerText.replace(/\s+/g, " ").slice(-160); }, E);
    const press = async w => { const ok = await p.evaluate((e, w) => { const q = [...document.querySelectorAll(e + " button")].find(x => !x.hidden && new RegExp(w).test(x.textContent)); if (q) q.click(); return !!q; }, E, w); check('"' + w + '" is there to press', ok, await words()); }, sees = async (n, r, ms) => check(n, await says(r, ms), await words());
    await sees("it shows what is still to come", "Download (the other )?\\d+ MB"); S.hook = async (u, q, r) => { await sleep(40); }; await press("^Download"); await sees("it runs, and says how far", "Downloading: [\\d.]+ MB of \\d+ MB"); await press("Pause"); await sees("paused", "Paused: "); const h = await p.evaluate(() => TPDevice.all.state().have); await go(p, S, "settings.html"); await sees("still paused on the next page", "Paused: "); await press("Continue"); check("it goes on", await until(p, h => TPDevice.all.state().have > h, 20000, h)); await press("Stop"); await sees("stopped: the rest can be fetched", "Download (the other )?\\d+ MB"); check("and it is off", !(await p.evaluate(() => TPDevice.all.state().on)));
    S.hook = null; await press("^Download"); await sees("to the end", "Everything is on this device", 60000); check("the bar is full", await until(p, () => document.querySelector("#downloadPanel .target-fill").style.width === "100%")); await p.evaluate(() => { localStorage.setItem("tp_lang", "ko"); }); await go(p, S, "settings.html"); await sees("in Korean, too", "모두 이 기기에 있어요"); await press("받은 것 지우기"); await sees("it asks first", "지울까요"); await press("그대로 두기"); await sees("kept", "모두 이 기기에 있어요"); await press("받은 것 지우기"); await press("^지우기"); await sees("taken away", "지웠어요"); check("most of it is gone", (await kept(p)).length < 60, String((await kept(p)).length));
    check("no error", !p.errs.length, p.errs.join()); const O = release("shut", "2.908.0", mark("I")); cp.execSync("node tools/files.js idle && node tools/files.js", { cwd: O }); S.dir = O; await p.evaluate(() => TPDevice.check()); await sleep(800); await go(p, S, "settings.html"); check("while the switch isn't on there is no panel", await until(p, e => document.querySelector(e).hidden, 8000, E), await words()); S.srv.close(); },
  /* music comes in pieces */
  async range(){ const S = await site(A), p = await (await person()).tab(); await settle(p, S); await p.evaluate(() => TPDevice.all.start()); await until(p, () => TPDevice.all.state().done, 60000); const n = S.list.length;
    const r = await p.evaluate(async () => { const f = h => fetch("music/inspired.mp3", { headers: { range: h } }), out = []; for (const h of ["bytes=0-", "bytes=10-19", "bytes=-5", "bytes=99999999-"]){ const q = await f(h), t = await q.arrayBuffer(); out.push([q.status, t.byteLength, q.headers.get("content-range")].join(" ")); } return out; }); check("pieces are answered from the device", r.join("|") === "206 512000 bytes 0-511999/512000|206 10 bytes 10-19/512000|206 5 bytes 511995-511999/512000|416 0 bytes */512000", r.join("|")); check("without the line", S.list.length === n); S.srv.close(); }
};
/* the browser puts a quiet worker to sleep after half a minute; here at once */
async function stopWorker(p){ const t = (await b.targets()).filter(x => x.type() === "service_worker"); for (const x of t){ try { const w = await x.worker(); if (w && w.close) await w.close(); } catch(e){} } }

const run = only.length ? only : Object.keys(PARTS); let i = 0;
async function lane(){ while (i < run.length){ const k = run[i++], t = Date.now(), n = bad.length; try { await PARTS[k](); } catch(e){ check(k + " ran to its end", false, String(e && e.stack || e).slice(0, 400)); } console.log("  " + k + ": " + (bad.length === n ? "ok" : "FAILED") + ", " + ((Date.now() - t) / 1000).toFixed(0) + " s"); } }
await Promise.all([1, 2, 3].map(lane)); await b.close();
console.log((bad.length ? "FAILED" : "OK") + " files: " + pass + " passed, " + bad.length + " failed"); process.exit(bad.length ? 1 : 0);
