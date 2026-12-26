// tests/whole-screen.mjs — every page uses the whole window, and in My house the garage is in sight the whole time.
// (The owner, 26 Dec 2026: "make the UI use the whole screen from home page to the my house, just everything, like the
// games", "I want to see the garage the whole time". Before, a computer showed My house as a picture 400 wide in a white
// card, and every page as a column that left up to two thirds of the window empty.)
//   My house: at twelve window shapes, in every tab: the room fills the window edge to edge and never scrolls, what lies
//   over it leaves enough of it free, the button at the foot stays in reach, only the list scrolls, nothing is cut off.
//   And in 3D: all ten characters and their cars stand inside the part that is left free.
//   node tests/whole-screen.mjs [house|3d]   Needs a browser, as tests/center.mjs does; tests/run-all.sh runs it.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), only = process.argv[2];
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("whole-screen: NOT RUN, no browser here. After a change to a page's frame, look at it 1440, 884 and 390 wide."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port, sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0; const bad = [], check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : " " + JSON.stringify(x))); };
const start = async (gl, bars) => puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 120000, ignoreDefaultArgs: bars ? ["--hide-scrollbars"] : [], args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"].concat(gl ? ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : ["--disable-gpu", "--disable-3d-apis"]) });
const guest = (l, t, a) => { try { localStorage.setItem("tp_lang", l); localStorage.setItem("tp_theme", t); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Annabelle", avatarId: a, description: "" })); localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 900, spent: 0, today: 0, dayAt: 1 }, gift: { n: 3, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5), at: 1, a: 8 } })); } catch(e){} };
const SIZES = [[1440, 813], [1920, 1080], [2560, 1080], [1280, 577], [1024, 768], [884, 790], [820, 1180], [390, 664], [360, 560], [320, 454], [844, 390], [640, 360]];

/* ── My house, without 3D: where everything stands ── */
if (!only || only === "house"){
  const b = await start(false, true); let turn = Promise.resolve();
  await Promise.all([["en", "light", "koala"], ["ko", "dark", "kangaroo"]].map(async ([lang, theme, who]) => {
    const p = await (await b.createBrowserContext()).newPage(); await p.setViewport({ width: 1440, height: 813 }); await p.evaluateOnNewDocument(guest, lang, theme, who); await p.goto(base + "/house.html", { waitUntil: "domcontentloaded" });
    await p.waitForFunction(() => document.querySelector("#hsView.no-3d, #hsView.is-3d") && document.querySelector("#hsBody .hs-card"), { timeout: 30000 }).catch(() => 0);
    await p.addStyleTag({ content: "*,*::before,*::after{ transition:none !important; animation:none !important; }" });
    for (const [w, h] of SIZES){ await p.setViewport({ width: w, height: h }); await sleep(140);
      for (const pane of await p.evaluate(() => TPHouseFrame.sizes().map(q => q[0]))) for (const [tab, press] of [["vehicles", ["[data-hs-tab=garage]", "[data-hs-part=rides]", "[data-hs-pick=glider]"]], ["furnishings", ["[data-hs-part=things]", "[data-hs-pick=alarm]"]], ["wardrobe", ["[data-hs-tab=wardrobe]"]], ["badges", ["[data-hs-tab=badges]"]], ["shells", ["[data-hs-tab=shells]"]]]){
        const at = `My house, ${lang}, ${w}x${h}, panel ${pane}, ${tab}`; if (tab === "vehicles") await p.evaluate(k => TPHouseFrame.choose(k), pane); for (const s of press) await p.evaluate(s => { const e = document.querySelector(s); if (e && e.getAttribute("aria-selected") !== "true") e.click(); }, s); await sleep(60);
        const r = await p.evaluate(() => { const q = s => { const e = document.querySelector(s); if (!e || !e.checkVisibility()) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
          document.querySelectorAll("#hsBody, .hs-roll").forEach(e => { e.scrollTop = 1e6; }); window.scrollTo(0, 1e6); const room = q("#hsView"); document.querySelectorAll("#hsBody, .hs-roll").forEach(e => { e.scrollTop = 0; });
          const inside = (a, b) => a && b && a.l >= b.l - 1 && a.r <= b.r + 1 && a.t >= b.t - 1 && a.b <= b.b + 1, side = q(".hs-side"), W = { l: 0, t: 0, r: innerWidth, b: innerHeight }, over = q("#hsOver"), wide = [...document.querySelectorAll(".hs-side *")].filter(e => e.checkVisibility() && !e.closest(".hs-shelf") && !e.closest("svg") && e.getBoundingClientRect().width > 1 && e.getBoundingClientRect().right > side.r + 1).map(e => e.className);
          const bar = [...document.querySelectorAll(".topbar .tb-pill-left, .topbar .tb-chip, .topbar .tb-bell, .topbar .tb-music:not([hidden])")].filter(e => e.checkVisibility()).map(e => e.getBoundingClientRect()), marks = ["#hsName", "#hsHave", "#hsPose", "#hsChange", ".hs-side"].map(q);
          const hit = marks.flatMap((m, i) => bar.filter(b => m && b.left < m.r - 1 && b.right > m.l + 1 && b.top < m.b - 1 && b.bottom > m.t + 1).map(() => i)), cross = marks.flatMap((m, i) => marks.slice(i + 1).filter(n => n && m && n.l < m.r - 1 && n.r > m.l + 1 && n.t < m.b - 1 && n.b > m.t + 1).map(() => i)), pic = q("#hsStill"), go = q(".hs-go"), fold = q("#hsFold");
          return { room, page: [document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth, scrollY], free: over && over.w * over.h / innerWidth / innerHeight, over, side: inside(side, W), go: go ? inside(go, side) : null, foldIn: inside(fold, W), marks: marks.slice(0, 4).map(m => m && inside(m, over)), hit, cross, wide, W: innerWidth, H: innerHeight }; });
        check(at + ": the room fills the window, scrolled or not", r.room && r.room.t === 0 && r.room.l === 0 && r.room.r >= r.W && r.room.b >= r.H, r.room);
        check(at + ": the page itself doesn't scroll", r.page.every(v => v <= 0), r.page);
        check(at + ": enough of the garage is free to see", r.free >= (pane === "l" ? .24 : .3) && r.over.w >= 280 && r.over.h >= 145, [r.free, r.over]);
        check(at + ": the panel is whole on the screen, and its handle", r.side && r.foldIn, r); check(at + ": the button is in reach", r.go !== false, r);
        check(at + ": name, shells and the two buttons stand on the garage, clear of each other and of the pills above", r.marks.every(v => v !== false) && !r.hit.length && !r.cross.length, [r.marks, r.hit, r.cross]);
        check(at + ": nothing sticks out of the panel", !r.wide.length, r.wide); }
      await p.evaluate(() => TPHouseFrame.choose("m")); await sleep(180);
      // folded away and back
      const at = `My house, ${lang}, ${w}x${h}`, f = await p.evaluate(async () => { const B = document.getElementById("hsFold"), Z = () => { const o = document.getElementById("hsOver").getBoundingClientRect(); return o.width * o.height; }, a = Z(); B.click(); await new Promise(r => setTimeout(r, 80)); const b = Z(), q = B.getBoundingClientRect(), x = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2), dead = document.getElementById("hsBody").inert; const ok = B.contains(x); B.click(); await new Promise(r => setTimeout(r, 80)); return { more: b / a, ok, dead, back: Math.abs(Z() - a) < 4, label: B.getAttribute("aria-label") }; });
      check(at + ": folded away the garage gets the room, and the handle brings the panel back", f.more > 1.2 && f.ok && f.dead && f.back && f.label, f); }
    // the edge goes with the mouse, settles at one of its sizes, and past the smallest the panel is away; the keys do the same; the size is there again next time
    const P = () => p.evaluate(() => { const r = document.querySelector(".hs-side").getBoundingClientRect(), g = document.querySelector("#hsGrip").checkVisibility() ? document.querySelector("#hsGrip i") : document.querySelector("#hsFold i"), q = g.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), x: q.left + q.width / 2, y: q.top + q.height / 2, away: document.body.classList.contains("hs-folded"), sizes: TPHouseFrame.sizes().map(q => q[1]) }; });
    const drag = async (dx, dy) => { const a = await P(); await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x + dx / 2, a.y + dy / 2, { steps: 3 }); const mid = await P(); await p.mouse.move(a.x + dx, a.y + dy, { steps: 3 }); await p.mouse.up(); await sleep(170); return [a, mid, await P()]; };
    let free; const before = turn; turn = new Promise(f => { free = f; }); await before; await p.bringToFront();      // a mouse is only heard in the page that is in front: one language after the other
    for (const [w, h, side] of [[1440, 813, true], [390, 664, false]]){ const at = `My house, ${lang}, ${w}x${h}, its edge pulled`, d = async n => side ? drag(-n, 0) : drag(0, -n), of = q => side ? q.w : q.h; await p.setViewport({ width: w, height: h }); await sleep(160);
      const [a, mid, big] = await d(190); check(at + ": it goes along with the finger", Math.abs(of(mid) - of(a) - 95) < 12 || of(mid) === a.sizes[a.sizes.length - 1], [a, mid]); check(at + ": and settles at the largest", of(big) === a.sizes[a.sizes.length - 1] && of(big) > of(a), [a, big]);
      const small = (await d(side ? -330 : -180))[2]; check(at + ": and at the smallest", of(small) === a.sizes[0] && of(small) < of(a) && !small.away, [a.sizes, small]);
      await p.reload({ waitUntil: "domcontentloaded" }); await p.waitForFunction(() => document.querySelector("#hsBody .hs-card"), { timeout: 30000 }).catch(() => 0); await p.addStyleTag({ content: "*,*::before,*::after{ transition:none !important; animation:none !important; }" }); await sleep(150); const again = await P(); check(at + ": the size is there again next time", of(again) === of(small), [small, again]);
      const gone = (await d(side ? -240 : -170))[2]; check(at + ": pulled in further, it is away", gone.away, gone); await p.click("#hsFold"); await sleep(420); const back = await P(); check(at + ": one press brings it back", !back.away && of(back) === of(small), back);
      const keys = await p.evaluate(async side => { const g = document.querySelector(side ? "#hsGrip" : "#hsFold"), s = document.querySelector(".hs-side"), k = n => { g.dispatchEvent(new KeyboardEvent("keydown", { key: n, bubbles: true, cancelable: true })); return side ? s.offsetWidth : s.offsetHeight; }; const up = side ? "ArrowLeft" : "ArrowUp"; return [k(up), k(up), k(side ? "ArrowRight" : "ArrowDown")]; }, side); check(at + ": the arrow keys do it too", keys[0] === a.sizes[1] && keys[1] === a.sizes[2] && keys[2] === a.sizes[1], [keys, a.sizes]);
      check(at + ": and it says what it is", await p.evaluate(side => { const g = document.querySelector(side ? "#hsGrip" : "#hsFold"); return !!g.getAttribute("aria-label") && g.tabIndex === 0 && (!side || +g.getAttribute("aria-valuenow") > 0); }, side)); }
    free(); await p.close();
  })); await b.close();
}

/* ── My house in 3D: who stands there keeps to the free part ── */
if (!only || only === "3d"){
  const b = await start(true), p = await b.newPage(); p.on("pageerror", e => check("3D without an error", false, String(e.message).slice(0, 200)));
  await p.evaluateOnNewDocument(guest, "en", "light", "koala"); await p.goto(base + "/privacy-none.html").catch(() => 0); await p.goto(base + "/house.html", { waitUntil: "domcontentloaded" }); await p.waitForFunction(() => window.TPGL && window.TPShellsCore, { timeout: 30000 });
  const VER = /house\.js(\?v=[\d.]+)/.exec(fs.readFileSync(path.join(root, "house.html"), "utf8"))[1], TEN = ["dolphin", "wombat", "turtle", "cockatoo", "koala", "platypus", "kookaburra", "magpie", "kangaroo", "wallaby"];
  // width, height and what lies over it, as TPHouseFrame measures them on a computer, an open Fold, a phone, a phone on its side
  const SHAPES = [["computer", 1440, 813, { l: 0, t: 58, r: 472, b: 46 }], ["open Fold", 884, 790, { l: 0, t: 58, r: 312, b: 46 }], ["low and wide", 884, 790, { l: 0, t: 58, r: 0, b: 453 }], ["phone, the sheet pulled up", 390, 664, { l: 0, t: 58, r: 0, b: 446, nl: 0 }], ["computer, the panel wide", 1440, 813, { l: 0, t: 58, r: 672, b: 46 }], ["phone", 390, 664, { l: 0, t: 58, r: 0, b: 385 }], ["phone on its side", 844, 390, { l: 0, t: 58, r: 312, b: 46 }], ["the whole garage", 1440, 813, { l: 0, t: 58, r: 0, b: 46 }]];
  for (const id of TEN){ const L = await p.evaluate(async (id, V, SH) => {
      const m = await import("/house3d.js" + V), X = await import("/vendor/three-0.160.0.module.min.js"), c = document.createElement("canvas"), out = []; const H = await m.open(c, { id, calm: true, lite: false, badges: 0 });
      const VIEWS = [["car", {}], ["wardrobe", { close: true }], ...["skateboard", "hoverboard", "motorbike", "glider"].map(ride => [ride, { ride }]), ["furnishings", { at: "", home: { seat: "beanbag", wall: "australia", rug: "cloud" } }], ...["rug", "seat", "corner", "wall", "shelf", "table", "lamp", "door"].map(at => ["furnishing, " + at, { at, home: { seat: "beanbag" } }])];
      for (const [view, o] of VIEWS){ await H.show({ ride: "car", look: {}, home: {}, ...o });
        for (const [name, w, h, f] of SH){ H.size(w, h, { nl: 200, nr: 122, ...f }); H.step(.03, 1); H.step(.03, 1.03); const s = H.stage(); s.S.updateMatrixWorld(true); s.C.updateMatrixWorld(true);
          const box = o => { const v = new X.Vector3(), q = [1e9, 1e9, -1e9, -1e9]; o.traverseVisible(k => { if (!k.isMesh || k.material.transparent) return; const P = k.geometry.attributes.position, st = Math.max(1, Math.floor(P.count / 300)); for (let i = 0; i < P.count; i += st){ if (k.isSkinnedMesh) k.getVertexPosition(i, v); else v.fromBufferAttribute(P, i); v.applyMatrix4(k.matrixWorld).project(s.C); const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h; q[0] = Math.min(q[0], x); q[1] = Math.min(q[1], y); q[2] = Math.max(q[2], x); q[3] = Math.max(q[3], y); } }); return q.map(Math.round); };
          const e = s.who.bones.head; e.updateWorldMatrix(true, false); const hd = new X.Vector3(0, .3, .1).applyMatrix4(e.matrixWorld).project(s.C);
          out.push([name + ", " + view, box(s.who.root), o.close || o.at ? null : box(s.car.g), [f.l, f.t, w - f.r, h - f.b, f.nl === 0 ? 0 : 200], [(hd.x + 1) / 2 * w, (1 - hd.y) / 2 * h].map(Math.round)]); } }
      H.end(); return out; }, id, VER, SHAPES);
    if (process.env.TP_SAY) console.log(id, JSON.stringify(L));
    for (const [name, who, car, f, face] of L){ const inn = q => q[0] >= f[0] - 3 && q[2] <= f[2] + 3 && q[1] >= f[1] - 3 && q[3] <= f[3] + 6;
      check(`${id}, ${name}: all of the character is in view, ears, crest and feet`, inn(who), [who, f]); check(`${id}, ${name}: and tall enough to look at`, who[3] - who[1] > Math.min(150, (f[3] - f[1]) * .4), [who, f]); if (car) check(`${id}, ${name}: and all of what it rides`, inn(car), [car, f]);
      // the name and the shells stand in the two upper corners, about 190 and 110 wide
      check(`${id}, ${name}: no pill stands over the face`, !(face[1] < f[1] + 52 && (face[0] < f[0] + f[4] || face[0] > f[2] - 122)), [face, f]); } }
  await b.close();
}
bad.forEach(x => console.log("  ✗ " + x)); console.log("whole-screen: " + pass + " passed" + (bad.length ? ", " + bad.length + " failed, FAILED" : ", the window is used and the garage is always in sight"));
srv.close(); process.exit(bad.length ? 1 : 0);
