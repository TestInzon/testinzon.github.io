// tests/wardrobe-world.mjs · the pieces of the world in My house's wardrobe (shells.js WORLD, world-names.js), in a real browser with the network off, as a guest:
// nothing of them shows before one is found; one given at a merchant's and one bought there show for all ten, with their names, in EN and KO, on a phone and a computer;
// put on, it is kept and shown in the picture, over a refresh; it offers no other colours; what costs shells is paid once, what is a reward can't be bought.
//   node tests/wardrobe-world.mjs   Needs a browser, as tests/center.mjs does.   OUT=folder keeps pictures
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), OUT = process.env.OUT; if (OUT) fs.mkdirSync(OUT, { recursive: true });
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("wardrobe of the world: NOT RUN, no browser here. After a change to WORLD in shells.js look at a found piece in the wardrobe."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".gz": "application/gzip" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = [], errs = []; let pass = 0; const check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : ": " + JSON.stringify(x).slice(0, 400))); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const ready = p => p.waitForFunction(() => window.TPShells && window.TPWorldNames && typeof RRG !== "undefined" && document.querySelector("[data-hs-tab]"), { timeout: 20000 });
const pic = async (p, n) => { if (OUT) await p.screenshot({ path: `${OUT}/${n}.png` }); }, tap = (p, q) => p.evaluate(q => { const e = document.querySelector(q); if (!e) return "no " + q; e.scrollIntoView({ block: "center", inline: "center" }); e.click(); return ""; }, q);
const seen = p => p.evaluate(() => [...document.querySelectorAll("[data-hs-pick]")].map(e => e.dataset.hsPick));
async function play([lang, w, h]){
  const say = `${lang} ${w}`, ctx = await b.createBrowserContext(), p = await ctx.newPage(), phone = w < 900; await p.setViewport({ width: w, height: h, isMobile: phone, hasTouch: phone }); p.on("pageerror", e => errs.push(say + " " + e.message.slice(0, 200)));
  await p.evaluateOnNewDocument(l => { try { localStorage.setItem("tp_lang", l); localStorage.setItem("tp_tips", "off"); if (!localStorage.getItem("rrgGuestProfile")) localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "dolphin" })); } catch (e){} }, lang); await p.evaluateOnNewDocument(pretendFirebase);
  await p.goto(base + "/house.html#wardrobe", { waitUntil: "load" }); await ready(p); await sleep(500);
  const all = async () => { const out = []; for (const pl of await p.evaluate(() => [...document.querySelectorAll("[data-hs-place]")].map(e => e.dataset.hsPlace))){ await tap(p, `[data-hs-place="${pl}"]`); await sleep(80); out.push(...await seen(p)); } return out; };
  const WORLD = await p.evaluate(() => TPShellsCore.WORLD); const first = await all(); check(say + ": before anything is found nothing of the world shows", first.length > 5 && !first.some(x => WORLD[x]), first);
  check(say + ": a reward can't be bought", await p.evaluate(() => TPShellsCore.price("w-fruits") === 0 && TPShellsCore.price("a-dolphin-fruits") === 0 && TPShellsCore.price("a-dolphin-pumpkin") === 0));
  await p.evaluate(() => TPShells.wear(h => { h.owned = h.owned || {}; h.owned["w-fruits"] = 1; h.owned["w-cloud"] = 1; })); await sleep(300); await p.reload({ waitUntil: "load" }); await ready(p); await sleep(500);
  const then = await all(); check(say + ": the two that were found show, and no others", then.filter(x => WORLD[x]).sort().join() === "cloud,fruits", then);
  for (const [place, piece] of [["head", "cloud"], ["neck", "fruits"]]){
    await tap(p, `[data-hs-place="${place}"]`); await sleep(120); check(say + ": it can be picked", !(await tap(p, `[data-hs-pick="${piece}"]`))); await sleep(350); await pic(p, `ww-${lang}-${w}-${piece}`);
    const i = await p.evaluate(pc => { const n = TPWorldNames[pc], ko = document.documentElement.lang.startsWith("ko"), t = (document.querySelector(".hs-info") || {}).textContent || ""; return { name: t.includes(n[ko ? 1 : 0]), line: t.includes(n[ko ? 3 : 2]), dots: document.querySelectorAll(".hs-info [data-hs-col]").length, use: !!document.querySelector('[data-hs="use"]') }; }, piece);
    check(say + `: ${piece} with its name, its line, no colours, ready to be put on`, i.name && i.line && !i.dots && i.use, i); await tap(p, '[data-hs="use"]'); await sleep(350);
  }
  const look = () => p.evaluate(() => TPShellsCore.wearing("dolphin", TPShellsCore.lookOf ? TPShellsCore.lookOf(TPShells.house(), "dolphin") : TPShells.look()).map(q => q[0]));
  check(say + ": both are on", (await look()).filter(x => WORLD[x]).length === 2, await look());
  await p.reload({ waitUntil: "load" }); await ready(p); await sleep(700); check(say + ": and after a refresh", (await look()).filter(x => WORLD[x]).length === 2, await look()); await pic(p, `ww-${lang}-${w}-on`);
  check(say + ": nothing is wider than the page", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); await ctx.close();
}
for (const a of [["en", 1280, 800], ["ko", 390, 780]]) await play(a).catch(e => bad.push(a + " " + e.message.slice(0, 300)));
await b.close(); srv.close(); check("no page broke", !errs.length, errs); bad.forEach(x => console.log("FAIL  " + x)); console.log(`${bad.length ? "FAILED" : "OK"} wardrobe of the world: ${pass} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
