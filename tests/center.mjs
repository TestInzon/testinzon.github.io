// tests/center.mjs — (the owner, 25 December 2026: "how can we prevent this lack
// of centering that we've seen twice now"). Opens every page in a real browser with the
// network off, takes every button, badge and circle that holds only a sign (hidden ones are
// shown for a moment), and measures the painted pixels against the middle of its shape.
// More than 1 px or 3 % off, whichever is larger, fails; in a shape of 20 px or less, .45 px. tests/run-all.sh runs it.
// Needs puppeteer-core and @sparticuz/chromium beside the repository or in TP_BROWSER
// (npm i puppeteer-core @sparticuz/chromium). Without them it says NOT RUN, loudly.
// (v2.399.0) Its guest has met shells and has today's: the first ones ever bring a pop-up over the page (tests/bell.mjs looks at how they come).
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
// In the middle only by eye, or not meant to be, each with its reason:
export const NOT = {
  ".rs-day": "a calendar day: the number stands in the corner, the reviews under it",
  ".ls-track, .track, [role=switch], [role=switch] *": "a switch: its knob stands at one side",
  ".blank, .blank *": "Origin's hidden words",
  ".wh-bk": "a book on a shelf: the number stands in the middle of its back, which is lower than the room to press",
  ".tp-ic-play, .lv3-ic-play": "a triangle looks centred when its point is a little further out"
};
const lim = side => side <= 20 ? .45 : Math.max(1, side * .03) + .1;
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("center: NOT RUN, no browser here. After a change to a button or an icon, look at it enlarged or run this where there is one."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const pages = fs.readdirSync(root).filter(f => f.endsWith(".html") && !/^showdown|404/.test(f)), jobs = [], off = new Map(), corner = new Map(); let signs = 0, seen = 0, frames = 0;
for (const f of pages) for (const v of (process.argv.includes("--all") ? [[390, 844, "en", "light"], [390, 844, "ko", "dark"], [1440, 900, "en", "dark"], [1440, 900, "ko", "light"]] : [[390, 844, "en", "light"], [1440, 900, "ko", "dark"]])) jobs.push([f, ...v]);
async function one([f, w, h, lang, theme]){
  const ctx = await b.createBrowserContext(); try { const p = await ctx.newPage(), phone = w < 800; await p.setViewport({ width: w, height: h, deviceScaleFactor: 3, isMobile: phone, hasTouch: phone });
  await p.evaluateOnNewDocument((l, t, first) => { localStorage.setItem("tp_lang", l); localStorage.setItem("tp_theme", t); if (!first) localStorage.getItem("tp_house_guest") || localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })), localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "dolphin", description: "" })); }, lang, theme, f === "index.html");
  await p.goto(base + "/" + f, { waitUntil: "load" }); await new Promise(r => setTimeout(r, 1500));
  const n = await p.evaluate(not => {
    const s = document.createElement("style"); s.textContent = "html *,html *::before,html *::after{ animation:none !important; transition:none !important; } canvas,video{ visibility:hidden !important; } .cn-off{ visibility:hidden !important; } .cn-blank{ color:transparent !important; text-shadow:none !important; } .cn-blank *{ visibility:hidden !important; } .cn-blank::before,.cn-blank::after{ opacity:0 !important; }"; document.head.append(s);
    const words = e => [...e.childNodes].map(c => c.nodeType === 3 ? c.data : c.nodeType === 1 && !c.hidden && !c.matches("svg,script,style,.hidden,[class*=count],[class*=badge],[class*=unread]") ? words(c) : "").join("").trim();
    window.cnList = [...document.querySelectorAll("button,summary,[role=button],kbd,[class*=close],[class*=-ic],.tp-ic,[class*=ghost],[class*=check]")].map(e => e.classList.contains("tp-ic") || e.closest("svg") ? e.parentElement : e).filter((e, i, a) => e && a.indexOf(e) === i && !e.closest("svg") && !e.matches("body,h1,h2,h3,p,li,label,input,img,.tp-ic") && !e.matches(not) && !e.querySelector(not)).filter(e => {
      const t = words(e); if (t.length > 2 || /[A-Za-z가-힣]/.test(t)) return false; const q = getComputedStyle(e, "::before"), a = getComputedStyle(e, "::after");
      return !!t || !!e.querySelector("svg,.tp-ic") || [q, a].some(x => x.content !== "none" && x.content !== "normal"); });
    return window.cnList.length; }, Object.keys(NOT).join());
  signs += n; const cdp = await p.createCDPSession(), shot = async clip => (await cdp.send("Page.captureScreenshot", { format: "png", clip: { ...clip, scale: 1 } })).data;
  for (let i = 0; i < n; i++){
    const o = await p.evaluate(i => { const e = cnList[i]; window.cnUndo = []; let k = e; const set = (x, a, v) => { cnUndo.push([x, x.getAttribute("style"), x.className, x.hidden]); };
      for (; k && k !== document.body; k = k.parentElement) if (getComputedStyle(k).display === "none" || k.hidden){ set(k); k.hidden = false; k.classList.remove("hidden", "is-hidden"); if (getComputedStyle(k).display === "none") k.style.setProperty("display", k === e ? "inline-flex" : "block", "important"); }
      e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(), c = getComputedStyle(e);
      if (r.width < 13 || r.height < 13 || r.width > 140 || r.height > 140 || r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight || !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return null;
      for (const d of e.querySelectorAll("*")){ const q = getComputedStyle(d), z = d.getBoundingClientRect(); if (q.position === "absolute" && z.width && (Math.abs(z.left + z.width / 2 - r.left - r.width / 2) > r.width / 4 || Math.abs(z.top + z.height / 2 - r.top - r.height / 2) > r.height / 4)) d.classList.add("cn-off"); }
      const box = !e.matches("button,summary,[role=button],kbd") && c.backgroundColor === "rgba(0, 0, 0, 0)" && c.borderTopWidth === "0px" && c.backgroundImage === "none"; if (box) return null; // no shape to be in the middle of
      // shown by force for a moment, and something else of the page lies over it (the garage's stick on a computer): then its own pixels can't be seen
      if (cnUndo.length && [[.5, .5], [.15, .5], [.85, .5], [.5, .15], [.5, .85]].some(([x, y]) => { const h = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); return h && h !== e && !e.contains(h) && !h.contains(e); })) return null;
      return { x: r.left, y: r.top, w: r.width, h: r.height, name: (e.id ? "#" + e.id : e.tagName.toLowerCase() + "." + String(e.className).trim().split(/\s+/).join(".")) }; }, i);
    if (o){ const clip = { x: o.x + await p.evaluate(() => scrollX), y: o.y + await p.evaluate(() => scrollY), width: o.w, height: o.h };
      const look = async () => { await p.evaluate(i => cnList[i].classList.remove("cn-blank"), i); const A = await shot(clip); await p.evaluate(i => cnList[i].classList.add("cn-blank"), i); const B = await shot(clip);
      const g = await p.evaluate(async (A, B, o) => { const im = async d => { const m = await createImageBitmap(await (await fetch("data:image/png;base64," + d)).blob()), c = new OffscreenCanvas(m.width, m.height), g = c.getContext("2d"); g.drawImage(m, 0, 0); return g.getImageData(0, 0, m.width, m.height); };
        const a = await im(A), b = await im(B), w = a.width, h = a.height, d = new Uint16Array(w * h); let pk = 0, l = 1e9, r = -1, t = 1e9, u = -1; for (let n = 0; n < w * h; n++){ d[n] = Math.abs(a.data[4 * n] - b.data[4 * n]) + Math.abs(a.data[4 * n + 1] - b.data[4 * n + 1]) + Math.abs(a.data[4 * n + 2] - b.data[4 * n + 2]); if (d[n] > pk) pk = d[n]; }
        for (let n = 0; n < w * h; n++) if (pk > 30 && d[n] > pk * .25){ const x = n % w, y = n / w | 0; if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > u) u = y; }
        return r < 0 ? null : { dx: ((l + r + 1) / 2 / w - .5) * o.w, dy: ((t + u + 1) / 2 / h - .5) * o.h, full: (r - l) / w > .9 && (u - t) / h > .9 }; }, A, B, o).catch(e => null); return g; };
      const bad = g => g && !g.full && (Math.abs(g.dx) > lim(o.w) || Math.abs(g.dy) > lim(o.h)); let g = await look();
      for (let k = 0; k < 2 && bad(g); k++){ await new Promise(f => setTimeout(f, 700)); const again = await look(); if (again) g = again; }      // a sign off the middle is off each time; what only came up behind it between the two pictures (the village, still being drawn) is not
      if (g){ seen++; if (bad(g)) off.set(o.name, `${f} ${w}px ${lang}: ${o.name} (${o.w.toFixed(0)}x${o.h.toFixed(0)}) stands ${g.dx.toFixed(1)} px right, ${g.dy.toFixed(1)} px down of the middle`); if (process.argv.includes("--list")) console.log(f, w, o.name, g.dx.toFixed(2), g.dy.toFixed(2), g.full ? "full" : ""); } }
    await p.evaluate(i => { cnList[i].classList.remove("cn-blank"); document.querySelectorAll(".cn-off").forEach(d => d.classList.remove("cn-off")); for (const [x, s, c, h] of cnUndo.reverse()){ s === null ? x.removeAttribute("style") : x.setAttribute("style", s); x.className = c; x.hidden = h; } }, i);
  }
  // Corners (the owner, 25 December 2026: the chosen side of "1 | 2" left slivers in its frame; "the
  // cool mathematical matching like we did for the home page pills"): a chosen part in a frame has the
  // same small gap on every side, and its radius is the frame's less edge and gap. Every selector, each
  // choice in turn, plus a new one put into each kind of place, so nobody has to remember a radius.
  await p.evaluate(() => { const b = document.getElementById("profileChipBtn"); if (b) b.click(); }); await new Promise(r => setTimeout(r, 500));
  await p.evaluate(() => { const b = document.querySelector("#profilePanel [aria-haspopup=menu], #profilePanel [data-status-btn], .pp-status"); if (b) b.click(); }); await new Promise(r => setTimeout(r, 400));
  const c2 = await p.evaluate(f => { const out = [], nm = e => e.id ? "#" + e.id : e.tagName.toLowerCase() + "." + String(e.className).trim().split(/\s+/).join("."), on = ["active", "on", "sel"];
    for (const [i, home] of [document.body, ...document.querySelectorAll("#stageMain .panel, .panel, .rv-card, main")].entries()){ if (i > 14) break; const d = document.createElement("div"); d.className = "tp-seg cn-new"; d.innerHTML = "<button type='button' class='active'>One</button><button type='button'>Two</button><button type='button' disabled>Three</button>"; home.append(d); }
    const show = e => { for (let k = e; k && k !== document.body; k = k.parentElement) if (getComputedStyle(k).display === "none" || k.hidden){ k.hidden = false; k.classList.remove("hidden"); if (getComputedStyle(k).display === "none") k.style.setProperty("display", "block", "important"); } };
    let n = 0; for (const F of document.querySelectorAll("div,ul,span,nav,fieldset")){ const kids = [...F.children].filter(c => c.matches("button,[role=radio],[role=tab],[role=menuitemradio]")); if (kids.length < 2 || kids.length > 8) continue;
      if (!kids.some(c => c.matches(".active,.on,.sel,[aria-pressed=true],[aria-checked=true]"))) continue; if (!F.checkVisibility()) show(F);
      const q = getComputedStyle(F), painted = parseFloat(q.borderTopWidth) > 0 || q.backgroundColor !== "rgba(0, 0, 0, 0)", host = painted ? F : F.parentElement, hq = getComputedStyle(host), H = host.getBoundingClientRect(); if (!H.width || !(parseFloat(hq.borderTopWidth) > 0 || hq.backgroundColor !== "rgba(0, 0, 0, 0)")) continue;
      const cls = on.find(c => kids.some(k => k.classList.contains(c))) || "active", was = kids.map(k => k.className); let counted = false;
      kids.forEach((K, i) => { kids.forEach((k, j) => k.classList.toggle(cls, j === i)); const H = host.getBoundingClientRect() /* measured anew: a chosen word may be bolder, and the frame goes with it */, c = K.getBoundingClientRect(), edge = parseFloat(hq.borderTopWidth), eff = (e, r) => Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0, r.height / 2, r.width / 2);
        const row = kids.length < 2 || Math.abs(kids[0].getBoundingClientRect().top - kids[1].getBoundingClientRect().top) < 2, gaps = row ? [c.top - H.top - edge, H.bottom - c.bottom - edge] : [c.left - H.left - edge, H.right - c.right - edge];
        if (i === 0) gaps.push(row ? c.left - H.left - edge : c.top - H.top - edge); if (i === kids.length - 1) gaps.push(row ? H.right - c.right - edge : H.bottom - c.bottom - edge);
        if (Math.max(...gaps) > 10) return; counted = true; const g = gaps[0], want = Math.max(0, eff(host, H) - edge - g), got = eff(K, c), edgeOnly = !row && i > 0 && i < kids.length - 1; if (Math.max(...gaps) - Math.min(...gaps) > .6) out.push(nm(host) + ": the gap round choice " + (i + 1) + " is uneven, " + gaps.map(x => x.toFixed(1)).join(", ")); else if (!edgeOnly && Math.abs(want - got) > .5) out.push(nm(host) + ": choice " + (i + 1) + " has a corner of " + got.toFixed(1) + " px where the frame's " + eff(host, H).toFixed(1) + " less edge and gap is " + want.toFixed(1)); });
      kids.forEach((k, i) => { k.className = was[i]; }); if (counted) n++; }
    return { n, out: [...new Set(out)] }; }, f);
  frames += c2.n; for (const o of c2.out) corner.set(o, `${f} ${w}px ${lang} ${theme}: ${o}`); if (process.argv.includes("--list")) console.log(f, w, "selectors", c2.n);
  } finally { await ctx.close().catch(() => 0); } }
// v2.308.0: a page that didn't open or broke off gets one more turn, alone at the end: four at three times the size can keep the computer too busy for one
const again = []; await Promise.all([0, 1, 2, 3].map(async () => { let j; while (j = jobs.shift()) await one(j).catch(() => again.push(j)); }));
let failed = 0; for (const j of again) await one(j).catch(e => { failed++; console.log("  ✗ " + j.join(" ") + ": " + e.message.slice(0, 140)); });
// The sign-in page: every way in stands on the first screen, with the line under the logo whole
// (the owner, 25 December 2026: "as visible as possible. Regardless of the phone size"). The
// heights are what a phone shows while its browser's bars are there.
const low = [], SIZES = [[320, 454], [360, 560], [375, 548], [280, 560], [390, 664], [430, 739], [667, 325], [844, 340], [568, 232], [820, 1106], [1180, 746], [1280, 577], [1366, 625], [1440, 780]];
await Promise.all([0, 1, 2, 3].map(async () => { let z; while (z = SIZES.shift()) for (const lang of ["en", "ko"]){ const [w, h] = z, ctx = await b.createBrowserContext(), p = await ctx.newPage(); await p.setViewport({ width: w, height: h, isMobile: w < 800, hasTouch: w < 800 });
  await p.evaluateOnNewDocument(l => localStorage.setItem("tp_lang", l), lang); await p.goto(base + "/index.html", { waitUntil: "load" }); await new Promise(r => setTimeout(r, 900));
  const m = await p.evaluate(() => { document.querySelectorAll(".ob-step").forEach(e => e.classList.toggle("hidden", e.id !== "stepChoice")); document.getElementById("acctOffNote").classList.add("hidden"); document.getElementById("acctOffAgain").remove();
    const r = [...document.querySelectorAll("#stepChoice .ob-act button")].map(e => e.getBoundingClientRect()), im = [...document.querySelectorAll(".ob-hero img")].map(e => Math.round(e.getBoundingClientRect().top));
    return { n: r.length, low: Math.round(Math.max(...r.map(x => x.bottom))), tap: Math.min(...r.map(x => x.height)), rows: [...new Set(im)].map(y => im.filter(k => k === y).length).join("+"), wide: document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll(".signin .home-tagline")].some(e => e.checkVisibility() && e.scrollWidth > e.clientWidth) }; });
  if (m.n !== 3 || m.low > h - 2 || m.tap < 44 || m.rows !== "5+5" || m.wide) low.push(`sign-in ${w}x${h} ${lang}: the lowest button ends at ${m.low}, tap ${m.tap}, the ten stand ${m.rows}${m.wide ? ", wider than the screen" : ""}`); await ctx.close(); } })).catch(e => low.push("sign-in page not opened: " + e.message.slice(0, 120)));
console.log(low.length ? "  ✗ " + low.join("\n  ✗ ") : "sign-in: every way in on the first screen at 14 sizes, passed");
await b.close(); srv.close(); for (const l of off.values()) console.log("  ✗ " + l);
const few = seen < 60; if (few) console.log("  ✗ only " + seen + " signs measured: the check itself isn't looking any more");
for (const l of corner.values()) console.log("  ✗ " + l); if (frames < 60) corner.set("few", console.log("  ✗ only " + frames + " selectors measured: the check itself isn't looking any more"));
console.log(corner.size ? "corners: FAILED" : `corners: ${frames} selectors measured, every chosen part follows its frame, passed`); if (corner.size) failed++;
if (low.length) failed++;
console.log(off.size || failed || few ? `center: ${off.size} signs stand off the middle, ${failed} other faults, FAILED` : `center: ${seen} signs measured, all in the middle, passed`); process.exit(off.size || failed || few ? 1 : 0);
