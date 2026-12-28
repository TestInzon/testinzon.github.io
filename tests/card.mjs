// tests/card.mjs — a card says clearly what somebody is, and tells nothing to whoever sits beside them (the owner, 28 Dec 2026:
// "make it clearer when someone receives their card", "without making it obvious for the person next to them").
// Deals the same round to a civilian, the Guardian, the Watchman and an impostor, on the phones, folding phone and computers people
// have, English and Korean, one and two impostors, the shortest and the longest words, with the longest line under the word and with a word somebody typed:
//   - what I am comes first and is the largest thing on the card, and every line of a card fits it;
//   - every line stands at the same place, in the same size and colour, with as many rows, whatever the card says;
//   - at night the small line above the names is as long for every part, with as many rows (it was a fifth shorter for some);
//   - a press opens the card; held, it closes when it is let go; tapped, it stays; only "I'm ready" goes on.
// node tests/card.mjs [--save dir] [--only width,width]. Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), SAVE = process.argv.includes("--save") ? process.argv[process.argv.indexOf("--save") + 1] : "";
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch(e){}
}
if (!puppeteer || !chromium){ console.log("card: NOT RUN, no browser here. After a change, look at the four cards side by side, close up and from two steps away."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
async function open(o, card){
  const p = await (await b.createBrowserContext()).newPage(); await p.setViewport({ width: o.w, height: o.h, deviceScaleFactor: +process.env.DPR || 1, isMobile: o.w < 900, hasTouch: o.w < 900 });
  await p.evaluateOnNewDocument(o => { const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(k){ return /webgl/.test(k) ? null : gc.apply(this, arguments); };   // the 3D film knows no role (check-v22210)
    const into = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function(x){ into.call(this, Object.assign({}, x, { behavior: "instant" })); };
    const at = 1798200000000; Date.now = () => at; let s = 7; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647;
    localStorage.setItem("tp_lang", o.lang); localStorage.setItem("tp_theme", o.theme); localStorage.getItem("tp_house_guest") || localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })), localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Mia", avatarId: "turtle", description: "" })); }, o);
  await p.goto(base + "/impostor.html", { waitUntil: "load" }); await sleep(700);
  await p.evaluate((o, card, css) => {
    const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
    const no = () => Promise.resolve(), ref = { child: () => ref, set: no, update: u => { (window.WROTE = window.WROTE || []).push(u); return Promise.resolve(); }, remove: no, push: () => ref, on(){}, off(){}, once: () => Promise.resolve({ val: () => null }), onDisconnect: () => ({ set: no, update: no, remove: no, cancel: no }), transaction: no };
    const names = o.many ? ["Mia", "Nathanael", "Joel", "Grace", "Hannah", "하은이", "Ruth", "Bartholomew", "Jo", "Maximilian"] : ["Mia", "Nathan", "Joel", "Grace", "Hannah", "Barnabas", "Ruth"], faces = ["turtle", "dolphin", "koala", "wombat", "magpie", "kangaroo", "wallaby", "echidna", "cockatoo", "platypus"], players = {};
    names.forEach((n, i) => { players["p" + i] = { name: n, avatarId: faces[i], online: true, joinedAt: i + 1 }; }); const real = window.isBotSeat; window.isBotSeat = w => /^p[235-9]$/.test(w) || real(w);   // these are bots: the robot beside a long name needs its room too
    const cat = impCategoryById(window.IMPOSTOR_BANK, o.topic); if (o.name) players.p3.name = o.name;
    // the small line under the word: as long as it may ever be, the bank's own, or none, as for a word somebody typed
    for (const w of cat.words){ if (o.lines === "long"){ w.hint = "A church told to be faithful up to death"; w.hintKo = "죽도록 충성하라는 말을 들은 도시 교회"; } else if (o.lines === "typed"){ delete w.hint; delete w.hintKo; } }
    const grid = cat.words.map(w => w.w), long = grid.slice().sort((a, b) => b.length - a.length)[0], word = o.long ? long : grid[1];
    Object.assign(impState, { code: "ABCD", playerId: "p0", playerName: "Mia", roomRef: ref, serverOffsetMs: 0 });
    window.HID = { word, clue: grid[1], card: Object.assign({ round: 1 }, card, card.role === "faithful" ? { word } : {}),
      draw(phase, more, lobby){
        const now = Date.now(), room = { status: lobby ? "lobby" : "playing", round: lobby ? 0 : 1, hostId: "p1", host: "p1", players, createdAt: now - 9e5, chat: {}, imp: lobby ? { cinematic: !o.fast } : Object.assign({ phase, categoryId: cat.id, grid, turnOrder: Object.keys(players), count: o.two ? 2 : 1, days: o.two ? 5 : 2, size: o.three ? 3 : o.two ? 7 : 5, day: 1, cinematic: !o.fast, turnEndsAt: now + 40000, debateEndsAt: now + 60000, voteEndsAt: now + 30000 }, more) };
        impState.myReveal = lobby ? null : HID.card; impOnRoomValue({ val: () => room });
      } };
    HID.draw("", {}, true);
  }, o, card, "canvas,video,.imp-narrator{ visibility:hidden !important; }");
  await sleep(200); return p;
}


const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0;
const over = async p => { for (let i = 0; i < 60 && await p.evaluate(() => { const c = document.querySelector(".cine"); return !!c && !c.hidden; }); i++) await sleep(150); await sleep(300); };
// the card has turned and lies flat: half way round every line looks taller. By what is seen, not by the clock, which a busy computer runs ahead of
const turned = async p => { await sleep(500); await p.waitForFunction(() => { const c = document.querySelector(".cine-card"), k = [...c.querySelectorAll(".imp-card-text > *")].concat(c).map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(); }).join("|");
  const moving = c.getAnimations({ subtree: true }).some(a => a.playState === "running" && a.effect.getTiming().iterations !== Infinity); window.__flat = !moving && k === window.__was ? (window.__flat || 0) + 1 : 0; window.__was = k; return window.__flat >= 4; }, { polling: 60, timeout: 20000 }); await sleep(100); };
const CARD = sel => { const card = document.querySelector(sel), q = card.getBoundingClientRect(), box = document.querySelector(sel + " .imp-card-text"), f = document.createRange();
  return { out: [...box.children].filter(e => e.checkVisibility()).map(e => { const t = e.querySelector(".imp-same > :not([aria-hidden])"), r = e.getBoundingClientRect(), c = getComputedStyle(t); f.selectNodeContents(t); const l = [...f.getClientRects()], tops = new Set(l.map(x => Math.round(x.top / 5)));
    return { k: e.className, at: [r.top - q.top, r.height].map(Math.round).join("+"), look: [c.fontSize, c.fontWeight, c.color].join(" "), size: parseFloat(c.fontSize), rows: tops.size, text: t.textContent, fits: l.every(x => x.left > q.left + 2 && x.right < q.right - 2 && x.top > q.top + 2 && x.bottom < q.bottom - 2) }; }), side: document.documentElement.scrollWidth - innerWidth }; };
const WHO = [["civilian", { role: "faithful" }, /a civilian|시민이에요/], ["guardian", { role: "faithful", job: "guardian" }, /the Guardian|수호자예요/], ["watchman", { role: "faithful", job: "watchman" }, /the Watchman|파수꾼이에요/], ["impostor", null, /(the|an) impostor|임포스터예요/]];
async function run(o){
  const name = `${o.w}x${o.h} ${o.lang} ${o.topic}${o.long ? ", longest word" : ""}, ${o.two ? "two" : "one"}${o.name ? ", long name" : ""}, ${o.lines} lines${o.three ? ", three players" : ""}`, check = (n, ok, x) => { if (ok) pass++; else bad.push(name + ": " + n + (x === undefined ? "" : " " + JSON.stringify(x))); };
  const who = WHO.filter(w => o.two || w[0] !== "watchman").filter(w => !o.three || !w[1] || !w[1].job), ps = [], errs = [];
  for (const w of who){ const p = await open(o, w[1] || { role: "impostor", partners: o.two ? ["p3"] : [] }); p.on("pageerror", e => errs.push(e.message)); ps.push(p); }
  const all = f => Promise.all(ps.map(f)), film = await all(async (p, i) => { await p.evaluate(() => HID.draw("clues", {})); await p.waitForSelector(".cine-deal.ready"); await sleep(400); await p.evaluate(() => document.querySelector(".cine-deal").click()); await turned(p);
    if (SAVE && !o.quiet) await p.screenshot({ path: path.join(SAVE, `${o.w}-${o.lang}-${o.topic}-${o.lines}-${who[i][0]}.png`) });
    const r = await p.evaluate(CARD, ".cine-card"); r.go = await p.evaluate(() => { const g = document.querySelector(".cine-go").getBoundingClientRect(), c = document.querySelector(".cine-card").getBoundingClientRect(), u = document.querySelector(".cine-under").getBoundingClientRect(), bar = document.querySelector(".cine-bar.bottom").getBoundingClientRect(); return g.bottom <= bar.top + 1 && g.bottom <= innerHeight && (u.top >= c.bottom - 1 || u.left >= c.right - 1); }); return r; });
  await all(async p => { await p.evaluate(() => document.querySelector(".cine-kicker").click()); await sleep(200); }); check("a tap beside the card doesn't take it away", (await all(p => p.evaluate(() => !document.querySelector(".cine").hidden && document.querySelector(".cine-card").classList.contains("is-open")))).every(Boolean));
  await all(p => p.evaluate(() => document.querySelector(".cine-go").click())); await Promise.all(ps.map(over));
  await all(p => p.evaluate(() => document.getElementById("impRevealBtn").click())); await sleep(300); const board = await all(p => p.evaluate(CARD, "#impRevealBody"));
  if (SAVE && !o.quiet) await all(async (p, i) => (await p.$("#impRevealBody")).screenshot({ path: path.join(SAVE, `board-${o.w}-${o.lang}-${o.topic}-${o.lines}-${who[i][0]}.png`) }));
  for (const [where, set] of [["film", film], ["board", board]]){
    set.forEach((r, i) => { const part = r.out.find(l => /part/.test(l.k)), first = r.out.indexOf(part) === (r.out[0].k === "ic-you" ? 1 : 0);
      check(`${where}, ${who[i][0]}: what I am comes first, and largest`, first && who[i][2].test(part.text) && r.out.every(l => l === part || l.size < part.size * .85), r.out.map(l => l.text)); check(`${where}, ${who[i][0]}: every line fits the card`, r.out.every(l => l.fits) && r.side <= 0, r.out.filter(l => !l.fits).map(l => l.text));
      check(`${where}, ${who[i][0]}: it can be read (12 px)`, r.out.every(l => l.size >= 12), r.out.map(l => l.size));
      const c = set[0], off = r.out.filter((l, k) => !c.out[k] || l.k !== c.out[k].k || l.at !== c.out[k].at || l.look !== c.out[k].look || Math.abs(l.rows - c.out[k].rows) > (/word/.test(l.k) && (o.long || o.topic === "signs") ? 9 : /word/.test(l.k) || /clue/.test(l.k) && o.name ? 1 : 0));
      if (i) check(`${where}, ${who[i][0]}: line by line like a civilian's`, r.out.length === c.out.length && !off.length, off.map(l => [l, c.out.find(x => x.k === l.k)]));
    });
    check(where + ": the small line is there for all", set.every(r => r.out.some(l => l.k === "ic-is" && l.text) || where === "film" && o.topic === "signs" && o.h <= 640));
    check(where + ": the night is on it only where somebody can go", set.every(r => r.out.some(l => l.k === "ic-night") === !o.three));
  }
  check("the button stands clear of the card, on the screen", film.every(r => r.go)); check("no error", !errs.length, errs);
  if (o.peek){   // a real finger or mouse
    const p = ps[ps.length - 1], open_ = () => p.evaluate(() => impState.revealShown), at = await p.evaluate(() => { const b = document.getElementById("impRevealBtn"); b.scrollIntoView({ block: "center" }); const q = b.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
    const down = () => o.w < 900 ? p.touchscreen.touchStart(...at) : p.mouse.move(...at).then(() => p.mouse.down()), up = () => o.w < 900 ? p.touchscreen.touchEnd() : p.mouse.up();
    await down(); await up(); await sleep(150); check("a tap closes an open card", !(await open_()));
    await down(); await sleep(150); check("a press opens it at once", await open_()); await sleep(700); check("it stays as long as it is held", await open_()); await up(); await sleep(150); check("let go, it is closed", !(await open_()));
    // a tap is short: on a busy computer the finger can come up late, and then it was a hold, so by the page's own clock it has to have been one
    await p.evaluate(() => { let t = 0; addEventListener("pointerdown", e => { t = e.timeStamp; }, true); for (const k of ["pointerup", "pointercancel"]) addEventListener(k, e => { window.LONG = e.timeStamp - t; }, true); });
    for (let i = 0; i < 8; i++){ await down(); await sleep(60); await up(); await sleep(250); if (await open_() || await p.evaluate(() => LONG < 250)) break; } check("a tap opens it, and it stays", await open_());
  }
  if (o.lines === "own"){   // the line above the names at night
    const asks = await ps[0].evaluate(() => { const area = document.getElementById("impNightArea"), note = document.getElementById("impNightNote"), was = [area.className, note.innerHTML], f = document.createRange(); area.classList.remove("hidden"); area.style.setProperty("display", "block", "important");
      const r = [1, 2].map(day => ["civilian", "guardian", "watchman", "impostor", "both"].map(who => { const text = impNightAsk({ imp: { day } }, who === "both" ? "impostor" : who, who === "both"); note.innerHTML = impSameSize(escapeHTML(text), []); f.selectNodeContents(note.querySelector(".imp-same > :not([aria-hidden])"));
        const rows = {}; for (const x of f.getClientRects()){ const k = Math.round(x.top / 5); rows[k] = (rows[k] || 0) + x.width; } const w = Object.values(rows).map(Math.round); return { who, day, text, rows: w.length, long: w.reduce((a, b) => a + b, 0), wide: Math.max(...w) }; }));
      area.className = was[0]; area.style.removeProperty("display"); note.innerHTML = was[1]; return r; });
    if (process.env.SAY) console.log(name, JSON.stringify(asks.flat().map(a => [a.who, a.day, a.rows, a.long, a.wide])));
    for (const night of asks){ const L = night.map(a => a.long), W = night.map(a => a.wide); check("night " + night[0].day + ": the line above the names is as long for every part", Math.min(...L) > 100 && Math.max(...L) <= Math.min(...L) * 1.09 && Math.max(...W) <= Math.min(...W) * 1.2, night.map(a => [a.text, a.long, a.wide])); check("night " + night[0].day + ": in as many rows", new Set(night.map(a => a.rows)).size === 1, night.map(a => a.rows)); }
  }
  for (const p of ps) await p.browserContext().close();
}
const ONLY = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1].split(",") : null, jobs = [];
for (const [w, h] of [[390, 844], [320, 454], [360, 640], [344, 882], [475, 751], [844, 390], [667, 375], [820, 1180], [1440, 900]]) for (const lang of ["en", "ko"]) jobs.push({ w, h, lang, theme: "light", topic: "places", two: true, lines: "own", peek: w === 390 || w === 1440 }, { w, h, lang, theme: "dark", topic: "signs", long: true, two: true, name: "Bartholomew the Younger", lines: "typed", quiet: true });
for (const lang of ["en", "ko"]) jobs.push({ w: 390, h: 844, lang, theme: "light", topic: "people", lines: "typed", quiet: true }, { w: 390, h: 844, lang, theme: "dark", topic: "people", three: true, lines: "long", quiet: true }, { w: 320, h: 454, lang, theme: "light", topic: "signs", long: true, two: true, lines: "long", quiet: true });
if (ONLY) jobs.splice(0, jobs.length, ...jobs.filter(j => ONLY.includes(String(j.w)))); if (SAVE) fs.mkdirSync(SAVE, { recursive: true });
await Promise.all([0, 1].map(async () => { for (let j; (j = jobs.shift());) await run(j).catch(e => bad.push(JSON.stringify(j) + " broke: " + e.message)); }));
await b.close(); srv.close(); console.log(bad.length ? "card: FAIL" : "card: " + pass + " passed"); bad.forEach(x => console.log("  " + x)); process.exit(bad.length ? 1 : 0);
