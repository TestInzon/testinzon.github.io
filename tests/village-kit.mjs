// tests/village-kit.mjs: opens the real village page alone, against a pretend Firebase, for checks and tools (move.mjs, tools/tops.mjs).
//   const K = await village({ gfx })      null: no browser here
//   const p = await K.open([w, h, mouse], "en", { who, look, gfx, first, blind, q })      the page once the village stands; blind: nothing is drawn, many times quicker. In it: V, n2(list)
//   await K.hand(p)      time goes on only when it is told to: ff(seconds, steps a second, see) in the page         p.errs      what went wrong in it         K.end()
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
export async function village(k = {}){
  const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."); let puppeteer, chromium;
  for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)) try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
  if (!puppeteer || !chromium) return null;
  const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }); await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
  const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 900000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--autoplay-policy=no-user-gesture-required", "--disable-background-timer-throttling", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
  return { base, b, end: async () => { await b.close(); srv.close(); },
    async open(size = [1280, 720, 1], lang = "en", o = {}){
      const p = await (await b.createBrowserContext()).newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message.slice(0, 300))); await p.setViewport({ width: size[0], height: size[1], deviceScaleFactor: 1, isMobile: !size[2], hasTouch: !size[2] }); await p.evaluateOnNewDocument(pretendFirebase);
      await p.evaluateOnNewDocument((lang, o) => {
        const UID = "pretend00000000000000mine1", now = Date.now(), u = { uid: UID, isAnonymous: false, displayName: "Grace", email: "g@example.com", emailVerified: true, providerData: [{ providerId: "google.com" }], metadata: {}, getIdToken: () => Promise.resolve("x"), getIdTokenResult: () => Promise.resolve({ claims: {} }), reload: () => Promise.resolve() };
        firebase.auth().currentUser = u; __tree.usernames = { grace: UID }; __tree.users = { [UID]: { profile: { username: "Grace", displayName: "Grace", avatarId: o.who || "koala", look: o.look || {}, createdAt: 1 }, house: { told: 1, gift: { n: 1, k: Math.floor((now - new Date().getTimezoneOffset() * 6e4) / 864e5), at: now, a: 5 }, purse: { earned: 90, spent: 0, today: 0, dayAt: 1 } }, prefs: { tips: false } } };
        try { localStorage.setItem("tp_lang", lang); localStorage.setItem("tp_gfx", o.gfx || "low"); if (!o.first){ localStorage.setItem("tp_sq_how", "3"); localStorage.setItem("tp_sq_sprint", "1"); } } catch (e){} window.TPHome3D = 1;
        if (o.blind) for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C) ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"].forEach(f => { C.prototype[f] = function(){}; });
      }, lang, o);
      await p.goto(base + "/square.html?day=1" + (o.q || ""), { waitUntil: "load" }); await p.waitForFunction(() => window.TPSquare && TPSquare.X && !!document.querySelector(".sq.open"), { timeout: 120000 }); await p.evaluate(() => { window.V = TPSquare.state().V; window.n2 = L => L.map(v => +v.toFixed(2)); }); return p;
    },
    hand: p => p.evaluate(async () => { V.stop(); if (V.more) await V.more().catch(() => {}); let now = RRG.serverNow(); RRG.serverNow = () => now; window.ff = (s, n = 60, see = false) => { for (let i = 0; i < s * n - 1e-6; i++){ now += 1000 / n; V.step(1 / n, !see); } }; window.shoot = (q = .9) => { V.step(0, false); return V.canvas.toDataURL("image/jpeg", q); }; }) };
}
