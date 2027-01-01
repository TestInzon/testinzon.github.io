// tests/light.mjs — nothing gets heavier without being meant (the owner, 28 December 2026: "finding bit of lag here and there on my fold8 …
// any way we can optimise?"). What a page or a scene weighs is counted, not timed: a count is the same on every computer, however busy it is.
//   every page of the menu, standing still: pictures asked for a second (a phone that rests stays cool), see-through layers that blur what is behind
//     them and how much of the window they cover, things on the page, and code it reads as it opens (KB)
//   every page twice over in the one app: what the first round left behind must not grow in the second
//   the 3D: My house, Home with the garage, three tracks with ten racers, the podium in the library, Stamp's hall, Impostor's village: parts and triangles a picture,
//     shaders, and the memory its pictures take on the graphics chip
// The budgets stand in tests/light.json. Something may weigh more if it is worth it: "node tests/light.mjs write" puts today's weight
// plus a little room there, and the commit says why. tests/run-all.sh runs it; it says NOT RUN without a browser.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), file = path.join(path.dirname(fileURLToPath(import.meta.url)), "light.json"), put = process.argv[2] === "write", only = process.env.TP_ONLY;
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("light: NOT RUN, no browser here. After a change to something that moves, blurs or is drawn in 3D, run this where there is one."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), was = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {}, now = {}, bad = []; let pass = 0; const check = (n, ok, x = "") => { if (ok) pass++; else bad.push(n + (x ? ": " + (typeof x === "string" ? x : JSON.stringify(x)) : "")); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const launch = async gl => puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 240000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1", ...(gl ? ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] : ["--disable-gpu", "--disable-webgl", "--disable-webgl2"])] });
/* counted in the page. The 3D is asked for but not drawn: nothing here looks at it, and without a chip drawing takes for ever */
const counting = one => {
  try { localStorage.setItem("tp_one", one); localStorage.setItem("tp_lang", "en"); localStorage.setItem("tp_theme", "light"); localStorage.setItem("tp_acct_tips", "false"); localStorage.setItem("thirteenPagesKbHint", "done"); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "wombat", description: "" })); localStorage.getItem("tp_house_guest") || localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })); } catch(e){}
  const L = window.__light = { asked: 0, parts: 0, tris: 0, shaders: 0, mb: 0 }, raf = window.requestAnimationFrame.bind(window), seen = new WeakMap();
  window.requestAnimationFrame = f => { L.asked++; return raf(f); }; /* a busy computer puts several drawings into one picture now and then (My house: 121 parts "a picture" on 2 January 2027, and 30 a minute later): what counts is a quarter of the way down from the heaviest */
  L.all = []; (function look(){ if (L.parts) L.all.push([L.parts, Math.round(L.tris)]); L.parts = L.tris = 0; raf(look); })();
  const P = (window.WebGL2RenderingContext || {}).prototype; if (!P) return; let on = null; const bind = P.bindTexture, link = P.linkProgram;
  const drew = (mode, n) => { L.parts++; if (mode === 4) L.tris += n / 3; };
  P.drawElements = function(m, n){ drew(m, n); L.dots = this.canvas.width * this.canvas.height; }; P.drawArrays = function(m, f, n){ drew(m, n); }; const fur = (n, k) => { if (n > 3000 && k > (L.fur || 0)) L.fur = k; }; P.drawElementsInstanced = function(m, n, t, o, k){ drew(m, n * k); fur(n, k); L.dots = this.canvas.width * this.canvas.height; }; P.drawArraysInstanced = function(m, f, n, k){ drew(m, n * k); fur(n, k); };
  P.linkProgram = function(){ L.shaders++; return link.apply(this, arguments); }; P.bindTexture = function(t, x){ on = x; return bind.apply(this, arguments); };
  const weigh = (level, w, h) => { if (level || !on || !(w > 0)) return; const m = w * h * 4 / 1048576; L.mb += m - (seen.get(on) || 0); seen.set(on, m); };
  const st = P.texStorage2D, im = P.texImage2D; P.texStorage2D = function(t, l, f, w, h){ weigh(0, w, h); return st.apply(this, arguments); }; P.texImage2D = function(t, level, f, a, b){ const s = arguments.length < 9 ? arguments[arguments.length - 1] : null; weigh(level, s ? s.naturalWidth || s.width : a, s ? s.naturalHeight || s.height : b); return im.apply(this, arguments); };
};
async function open(b, u, one, view = { width: 704, height: 829, deviceScaleFactor: 1, isMobile: true, hasTouch: true }){
  const p = await (await b.createBrowserContext()).newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message.slice(0, 160))); await p.setViewport(view); await p.evaluateOnNewDocument(pretendFirebase); await p.evaluateOnNewDocument(counting, one); await p.goto(base + u, { waitUntil: "load" }); return p;
}
const inside = async p => { const h = (await p.evaluateHandle(() => window.TPOne && TPOne.now() ? TPOne.now().f : null)).asElement(); return h ? h.contentFrame() : p.mainFrame(); };
const there = async (p, n) => { for (let i = 0; i < 400; i++){ try { const f = await inside(p); if (await f.evaluate(n => location.pathname.includes(n) && document.readyState === "complete" && !(top.TPOne && top.TPOne.moving()), n)) return f; } catch(e){} await sleep(50); } throw new Error("never got to " + n); };
const go = async (p, n) => { await (await inside(p)).evaluate(u => { location.href = u; }, n + ".html").catch(() => {}); return there(p, n); };
const PAGES = ["home", "house", "profile", "friends", "settings", "review", "origin", "fast-victorious", "stamp", "impostor", "where", "photos", "universe", "square"], REST = ["account", "add", "admin", "busy", "emailed", "index", "showdown"];      // REST: small ones, outside the one app or only passed through
{ const more = fs.readdirSync(root).filter(f => /\.html$/.test(f) && /rest\.js/.test(fs.readFileSync(path.join(root, f), "utf8"))).map(f => f.replace(".html", "")).filter(n => !PAGES.includes(n) && !REST.includes(n)); check("a new page is weighed too: put it into PAGES in tests/light.mjs", !more.length, more); }

// ── every page, standing still, and all of them twice ──
async function pages(){
  const b = await launch(false); const p = await open(b, "/home.html", "1"), c = await p.createCDPSession(); await c.send("Performance.enable"); await there(p, "home");
  const left = async () => { await go(p, "settings"); await sleep(1500); for (let i = 0; i < 3; i++) await c.send("HeapProfiler.collectGarbage"); const m = Object.fromEntries((await c.send("Performance.getMetrics")).metrics.map(x => [x.name, x.value])); return { docs: m.Documents, nodes: m.Nodes, listeners: m.JSEventListeners, mb: m.JSHeapUsedSize / 1e6 }; }, round = [];
  for (const n of PAGES){
    await go(p, n); const count = async () => {
      const a = __light.asked, t = performance.now(); await new Promise(r => setTimeout(r, 1500)); const asked = Math.round((__light.asked - a) * 1000 / (performance.now() - t)), all = [...document.querySelectorAll("*")]; let blur = 0, area = 0;
      for (const e of all) for (const q of [null, "::before", "::after"]){ const s = getComputedStyle(e, q); if (s.backdropFilter === "none" || q && (s.content === "none" || s.content === "normal") || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue; const r = e.getBoundingClientRect(), w = Math.min(r.right, innerWidth) - Math.max(r.left, 0), h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0); if (w > 0 && h > 0){ blur++; area += 100 * w * h / innerWidth / innerHeight; } }
      return { asked, blur, area: Math.round(area), things: all.length };
    };
    for (let i = 0; i < 3 && !now[n]; i++){ const f = await there(p, n); await sleep(n === "origin" ? 3000 : 1800); now[n] = await f.evaluate(count).catch(e => { if (i > 1) throw e; }); }
    now[n].code = Math.round([...fs.readFileSync(path.join(root, n + ".html"), "utf8").matchAll(/<script src="([\w./-]+\.js)/g)].reduce((s, m) => s + fs.statSync(path.join(root, m[1])).size, 0) / 1024);      // a page may open itself anew while it is looked at, on a busy computer
  }
  round.push(await left()); for (const n of PAGES){ await go(p, n); await sleep(300); } round.push(await left()); const [x, y] = round;
  check("all pages twice: no page stays behind", y.docs <= x.docs + 1 && y.nodes <= x.nodes * 1.15 + 300 && y.listeners <= x.listeners * 1.15 + 40, round); check("all pages twice: what the code holds doesn't grow", y.mb <= x.mb + 2.5, round); console.log("  after one round and after two: " + round.map(r => `${r.docs} documents, ${r.nodes} things, ${r.mb.toFixed(1)} MB`).join(" | "));
  check("no fault on any page", !p.errs.length, p.errs[0]); await b.close();
}
// ── the 3D ──
const heaviest = async (f, ms = 4000) => { await f.evaluate(() => { __light.all = []; }); await sleep(ms); for (let i = 0; i < 20 && await f.evaluate(() => __light.all.length < 12); i++) await sleep(1000); return f.evaluate(() => { const S = __light.all.sort((a, b) => b[1] - a[1]), m = S[S.length >> 2] || [0, 0]; return { parts: m[0], triangles: m[1], shaders: __light.shaders, chip: Math.round(__light.mb) }; }); };
const until = (p, f, ms, ...a) => p.waitForFunction(f, { timeout: ms, polling: 100 }, ...a).then(() => true, () => false);
async function scene(b, name, u, how){
  let p; try { p = await open(b, u, "0"); await how(p); now[name] = await heaviest(p); check(name + ": is drawn", now[name].parts > 5, [now[name], p.errs[0]]); } catch(e){ bad.push(name + ": " + String(e.message).slice(0, 200) + " " + (p && p.errs[0] || "")); } if (p) await p.close();
}
async function scenes(){
  const b = await launch(true), drawn = p => until(p, () => __light.all.some(x => x[0] > 5), 60000);
  await scene(b, "3D: My house", "/house.html", async p => { await drawn(p); await sleep(5000); });
  await scene(b, "3D: Home with the garage", "/home.html", async p => { await p.evaluate(() => { localStorage.setItem("tp_acct_homeRoom", "true"); location.reload(); }); await sleep(1500); await drawn(p); await sleep(5000); });
  await scene(b, "3D: Impostor's village, three players", "/impostor.html?3d=always", async p => { await until(p, () => typeof impState !== "undefined" && impState.db && RRG.ready, 20000); await p.evaluate(() => document.getElementById("impCreateBtn").click()); await until(p, () => impState.room && window.Imp3D, 20000); await p.evaluate(() => { impAddBot("medium"); impAddBot("easy"); }); await until(p, () => Imp3D.film && !Imp3D.film.cold, 60000); await sleep(4000); });
  await scene(b, "3D: Stamp's hall, ten players", "/stamp.html", async p => { await p.evaluate(async () => { const v = "?" + document.querySelector('script[src*="stamp-cine.js"]').src.split("?")[1], [m, c] = await Promise.all([import("./stamp-cine3d.js" + v), import("./characters3d.js" + v)]); const ids = AVATARS.map(a => a.id).filter(id => TPShellsCore.COLS[id]).slice(0, 10), F = await m.make({ people: ids.map((a, i) => ({ id: "p" + i, name: "P" + i, avatarId: a, me: !i })), character: c.loadCharacter, lite: false, tall: false, font: "sans-serif", rest: () => Promise.resolve() }); F.resize(704, 396); document.body.appendChild(F.canvas); let k = 0; (function tick(){ F.draw([300, 1500, 5600, 6900, m.T.hall + 700, m.T.desk + 500, m.T.count + 500][k++ % 7], true); setTimeout(() => requestAnimationFrame(tick), 45); })(); /* one picture at a time, however busy the computer is */ }); await sleep(2500); });
  await scene(b, "3D: the podium in the library, ten players", "/where.html?3d=always", async p => { await until(p, () => window.TPScore && window.Podium3D && document.getElementById("modePanel"), 20000); await p.evaluate(() => { const h = document.createElement("div"), at = Date.now() + 3000, ids = AVATARS.map(a => a.id).filter(id => TPShellsCore.COLS[id]).slice(0, 10), list = ids.map((a, i) => ({ id: "p" + i, player: { name: "P" + i, avatarId: a }, sum: 700 - i * 37, place: i + 1, me: !i }));
    h.id = "gameRecap"; document.querySelector("#modePanel").replaceChildren(h); TPScore.podium(h, { key: "k", list, seats: ids.map((a, i) => "p" + i), me: "p0", at, now: () => window.__stay ? at + 10500 : at + 100, done: () => {} }); }); await drawn(p); await sleep(3000); await p.evaluate(() => { window.__stay = 1; }); await sleep(2000); });
  for (const id of ["circuit", "mountain", "city"]) await scene(b, "3D: the race, " + id + ", ten racers", "/fast-victorious.html?3d=always", async p => { if (!await until(p, () => window.Race3D, 15000)) await p.evaluate(() => rrgRace3DLoad()); await until(p, () => window.Race3D && Race3D.ok, 60000);
    await p.evaluate(async id => { const s = ms => new Promise(r => setTimeout(r, ms)), ids = AVATARS.map(a => a.id).filter(id => TPShellsCore.COLS[id]), rows = q => ids.slice(0, 10).map((a, i) => ({ id: "r" + i, name: "R" + i, avatarId: a, me: !i, team: 0, look: null, coat: "", p: q - i * .01, finished: false, road: 60 })); const box = document.createElement("div"); box.className = "racebar"; box.style.cssText = "position:absolute;left:0;top:0;width:700px;z-index:9999"; document.body.appendChild(box);
      soloMatch = { startAt: Date.now(), round: 1, total: 1 }; RaceMotion.clear(); RaceTrack.want = () => {}; await Race3D.want(id, 0, 1); for (let i = 0; i < 80 && !Race3D.ready(rows(0)); i++){ await Race3D.warm(rows(0), () => true, 60); await s(100); } rrgRacePaint(box, rows(.12), 60); await s(1500); rrgRacePaint(box, rows(.5), 60); }, id); });
  // what was picked in Settings, Graphics (v2.643.0; the owner, 28 December 2026: "should we have a low, medium, high (default) graphics selection"): each level
  // takes less than the one before it, by layers of fur and by dots. ?ease: 0 High, 2 Medium, 4 Low, as in TPGL. On a sharp screen: on a coarse one a hair is thinner than a dot
  const got = []; for (const e of [0, 2, 4]){ const p = await open(b, "/house.html?3d=always&ease=" + e, "0"); await p.setViewport({ width: 900, height: 700, deviceScaleFactor: 2 }); await drawn(p); await sleep(6000);
    got.push(await p.evaluate(async () => { __light.fur = 0; await new Promise(r => setTimeout(r, 2500)); return [__light.fur, __light.dots]; })); await p.close(); }
  console.log("  My house at High, Medium, Low: layers of fur " + got.map(x => x[0]).join(", ") + "; dots " + got.map(x => x[1]).join(", ")); check("Medium takes less than High, and Low less than Medium: fur", got[0][0] > got[1][0] && got[1][0] > 0 && got[2][0] === 0, got); check("and dots", got[0][1] > got[1][1] * 1.1 && got[1][1] > got[2][1] * 1.1, got);
  await b.close();
}
await Promise.all([!only || only === "pages" ? pages().catch(e => bad.push("pages: " + String(e.stack || e).slice(0, 400))) : 0, !only || only === "3d" ? scenes().catch(e => bad.push("3D: " + String(e.stack || e).slice(0, 400))) : 0]); srv.close();
const ROOM = { asked: [1.25, 6], blur: [1, 1], area: [1.15, 3], things: [1.25, 60], code: [1.08, 40], parts: [1.2, 8], triangles: [1.25, 2000], shaders: [1.15, 3], chip: [1.15, 4] }, SAY = { asked: "pictures asked for a second while nobody touches it", blur: "layers that blur what is behind them", area: "% of the window behind such layers", things: "things on the page", code: "KB of code", parts: "parts a picture", triangles: "triangles a picture", shaders: "shaders", chip: "MB on the graphics chip" };
for (const n of Object.keys(now)){
  console.log("  " + n + ": " + Object.entries(now[n]).map(([k, v]) => k + " " + v + (was[n] ? "/" + was[n][k] : "")).join(", ")); if (put){ was[n] = Object.fromEntries(Object.entries(now[n]).map(([k, v]) => [k, Math.ceil(v * ROOM[k][0] + ROOM[k][1])])); continue; }
  check(n + ": has a budget (node tests/light.mjs write)", !!was[n]); for (const k in now[n]) if (was[n]) check(`${n}: ${SAY[k]}`, now[n][k] <= was[n][k], `${now[n][k]}, no more than ${was[n][k]} (worth it? node tests/light.mjs write, and say why in the commit)`);
}
if (put && !bad.length) fs.writeFileSync(file, "{\n" + Object.keys(was).map(k => "  " + JSON.stringify(k) + ": " + JSON.stringify(was[k]).replace(/([:,])/g, "$1 ")).join(",\n") + "\n}\n");
if (bad.length){ console.log("light: " + bad.length + " wrong\n  " + bad.join("\n  ")); process.exit(1); }
console.log("light: " + pass + " passed" + (put ? ", budgets written" : ""));
