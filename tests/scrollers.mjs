// tests/scrollers.mjs — the windows that open over a page, as painted (the owner, 26 Dec 2026, with a picture of the panel
// behind the top right pill: the bar at its right edge cut both round corners square, and two rows of one list carried the
// comic's black shadow while their neighbours had none). On every page, light and dark, in a window too low for what it
// holds: a panel, the side menu and the bell's list keep their corners round while they scroll (the corner's pixels are
// compared with the same window without a bar), and rows that share a class share their look, link or button.
//   node tests/scrollers.mjs [page]   Needs a browser, as tests/center.mjs does; tests/run-all.sh runs it.
import http from "http"; import fs from "fs"; import path from "path"; import zlib from "zlib"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("scrollers: NOT RUN, no browser here. After a change to a window that scrolls, look at its right corners."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port, sleep = ms => new Promise(r => setTimeout(r, ms));
// a bar that takes room, as on his phone and on a computer; the browser hides it from robots otherwise
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", ignoreDefaultArgs: ["--hide-scrollbars"], args: ["--no-sandbox", "--disable-3d-apis", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
let pass = 0; const bad = [], check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : " " + JSON.stringify(x))); };
// the pixels of a picture (PNG, eight bits, no interlace: what the browser makes)
function pixels(buf){ let i = 8, w, h, n, d = []; while (i < buf.length){ const l = buf.readUInt32BE(i), k = buf.toString("latin1", i + 4, i + 8), v = buf.subarray(i + 8, i + 8 + l); if (k === "IHDR"){ w = v.readUInt32BE(0); h = v.readUInt32BE(4); n = v[9] === 6 ? 4 : 3; } if (k === "IDAT") d.push(v); i += 12 + l; }
  const raw = zlib.inflateSync(Buffer.concat(d)), s = w * n, o = Buffer.alloc(s * h);
  for (let y = 0; y < h; y++){ const f = raw[y * (s + 1)]; for (let x = 0; x < s; x++){ const a = x >= n ? o[y * s + x - n] : 0, u = y ? o[(y - 1) * s + x] : 0, c = x >= n && y ? o[(y - 1) * s + x - n] : 0, p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c); o[y * s + x] = raw[y * (s + 1) + 1 + x] + (f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? u : c) : 0); } }
  return { w, h, n, o }; }
// only what lies outside the round corner counts: the edge itself is smoothed a little differently with a bar and without
const differ = (A, B, low) => { let k = 0; for (let y = 0; y < A.h; y++) for (let x = 0; x < A.h; x++){ const i = (y + A.y) * A.all.w + x + A.x, d = Math.hypot(x + 1, low ? y + 1 : A.h - y); if (d > A.h + 1.5 && [0, 1, 2].some(c => Math.abs(A.all.o[i * A.all.n + c] - B.all.o[i * B.all.n + c]) > 24)) k++; } return k; };
const OPEN = { "the panel": ["#profileChipBtn", "#profilePanelPop"], "the side menu": ["#sbToggleBtn", ".sidebar"], "the bell's list": ["#tbBell", ".bell-pop"] };
const only = process.argv[2], pages = ["fast-victorious", "stamp", "impostor", "home", "origin", "settings", "profile", "friends", "house", "review"].filter(p => !only || p === only);
await Promise.all([0, 1, 2].map(async lane => { for (const pg of pages.filter((_, i) => i % 3 === lane)) for (const theme of ["light", "dark"]){
  const c = await b.createBrowserContext(), p = await c.newPage(), at = pg + ", " + theme; await p.setViewport({ width: 430, height: 420, deviceScaleFactor: 3 });   // as fine as a phone's: only then the bar was a layer of its own, over the corner
  await p.evaluateOnNewDocument(t => { try { localStorage.setItem("tp_theme", t); localStorage.setItem("rrgGuestProfile", '{"name":"Grace","avatarId":"turtle","description":""}'); localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 40, spent: 0, today: 0, dayAt: 1 }, gift: { n: 3, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5), at: 1, a: 8 } })); } catch(e){} }, theme);
  await p.goto(base + "/" + pg + ".html", { waitUntil: "load" }); await p.waitForSelector("#profileChipBtn", { timeout: 9000 }).catch(() => 0); await sleep(900);
  for (const name in OPEN){ const [btn, win] = OPEN[name];
    if (!await p.$(btn)){ check(at + ": " + name + " has its button", false); continue; }
    await p.evaluate(s => document.querySelector(s).click(), btn); await sleep(700);
    const r = await p.evaluate((s, first) => { const e = document.querySelector(s); if (!e || !e.checkVisibility()) return null;
      // an account's rows too: other people on this device, as the panel draws them
      if (first) e.insertAdjacentHTML("beforeend", '<button type="button" class="pp-action pp-acct">Another</button>');
      e.insertAdjacentHTML("beforeend", '<div id="scTall" style="height:900px;flex:none"></div>');
      const st = document.createElement("style"); st.textContent = "#sbHide,*{animation:none!important;transition:none!important;caret-color:transparent!important}#hsCanvas{visibility:hidden}"; /* who lives in the room behind moves by itself */ document.head.appendChild(st);
      const q = e.getBoundingClientRect(), k = {}, odd = [];
      e.querySelectorAll("a[class],button[class]").forEach(x => { if (!x.checkVisibility()) return; const g = getComputedStyle(x), n = x.classList[0] + (x.matches('.on, .active, [aria-pressed="true"], [aria-checked="true"], [aria-current]:not([aria-current="false"])') ? ", chosen" : ""), v = [g.boxShadow.replace(/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/, "none") /* no shadow, said in two ways */, g.borderTopWidth, g.fontWeight, g.borderRadius].join(" / "); if (k[n] === undefined) k[n] = v; else if (k[n] !== v) odd.push(n + " " + x.textContent.trim().slice(0, 20) + ": " + v + ", not " + k[n]); });
      return { r: parseFloat(getComputedStyle(e).borderTopRightRadius), box: [q.left, q.top, q.right, q.bottom], bar: e.offsetWidth - e.clientWidth - 2 * parseFloat(getComputedStyle(e).borderTopWidth), odd }; }, win, name === "the panel");
    check(at + ": " + name + " opens", !!r); if (!r) continue; if (!(r.r >= 8)){ check(at + ": " + name + " has round corners", false, r); continue; }
    check(at + ": " + name + ", rows of one kind look alike", !r.odd.length, r.odd);
    check(at + ": " + name + " has a bar, or this measures nothing", r.bar >= 6, r.bar);
    const shot = async () => { const out = []; r.box = await p.evaluate(s => { const q = document.querySelector(s).getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; }, win); const all = pixels(Buffer.from(await p.screenshot({ captureBeyondViewport: false }))), S = 3, R = Math.round(r.r * S);   // the screen as it is: a clipped picture is painted anew, and the fault is gone from it
      for (const y of [r.box[1], r.box[3] - r.r]) out.push({ all, x: Math.round(r.box[2] * S) - R, y: Math.round(y * S), h: R }); return out; };
    for (const end of ["top", "bottom"]){ await p.evaluate((s, d) => { const e = document.querySelector(s); e.scrollTop = d ? 1e6 : 0; }, win, end === "bottom"); await sleep(60);
      const A = await shot(); await p.evaluate(s => { const e = document.querySelector(s), t = e.scrollTop; e.style.setProperty("overflow", "hidden", "important"); e.scrollTop = t; }, win); await sleep(60);
      const B = await shot(); await p.evaluate(s => document.querySelector(s).style.removeProperty("overflow"), win);
      ["upper", "lower"].forEach((w, i) => { const n = differ(A[i], B[i], i); check(at + ": " + name + " scrolled to the " + end + ", its " + w + " right corner stays round", n <= 2, n + " points painted over"); }); }
    await p.evaluate(() => { const e = document.getElementById("scTall"); if (e) e.remove(); }); await p.keyboard.press("Escape"); await sleep(350);
  }
  await c.close();
} }));
bad.forEach(x => console.log("  ✗ " + x)); console.log("scrollers: " + pass + " passed" + (bad.length ? ", " + bad.length + " failed, FAILED" : ", every window keeps its corners and its rows alike"));
await b.close(); srv.close(); process.exit(bad.length ? 1 : 0);
