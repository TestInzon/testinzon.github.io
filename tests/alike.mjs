// tests/alike.mjs — v2.423.0 (the owner, 26 December 2026: "fix any ui inconsistencies"). Two of one kind look the same.
// In a real browser with the network off, as a guest:
//  1. SHARED WINDOWS. Opens every window the whole site shares (the bar at the top, your photo's window, the online
//     status, the bell, the menu on the left, the change of character, a game's card, a person's window) on every page, and holds each piece of it against
//     the same piece on all the other pages: colour, edge, corner, shadow, letters, gaps, height, hand. Whatever a page
//     paints differently fails. The first find: comic.css said "button{ black shadow }", so on the three game pages
//     "Sign out" had one in the photo's window, and nowhere else.
//  2. BUTTONS. No button to press with words on it is lower than 36px, none but the small ones lower than 44px.
//  3. CLOSING. Every round button that closes a window is as big as the others, with a sign of one size.
//  4. A GAME'S OWN WINDOWS (chat, preview, a player's menu, invite, the bots' levels) all wear the ink frame.
// A new shared window: add how it opens to SHARED, and its class to the list in comic.css. A new kind of part: one size in
// selector.css (--btn, --btn-small, --close, --window), never a number of its own.
// tests/run-all.sh runs it.   node tests/alike.mjs   Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendSession } from "./pretend-room.mjs"; import { CORNERS } from "./corners-kit.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
// Lower than the others for a reason, each with it:
const LOW = {
  "origin.html *": "Origin's bar and its verses have small quiet controls of their own; its shared windows are held in part 1",
  ".seat-card *, .lv3-seat *, .bot-remove, .row-menu-btn": "signs on a player's card, with room to press around them",
  ".sd-rail-toggle, .sd-strip-chat, .round-exit": "round signs in the side panel of a wide screen and in the bar during a round",
  ".kebab": "a round sign at the end of a row",
  ".ach-pop-x": "in a small note that also goes by itself",
  ".status-line, .pp-panel *, .status-menu *": "rows of a shared window: part 1 holds them",
  ".mute-btn": "a sign in the bar at the foot of a lobby",
  ".sb-group-head, .sb-item": "a row of the menu on the left, as high as the rows around it",
  ".pw-wrap button": "Show, inside the password's own field, which is 44 high"
};
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("alike: NOT RUN, no browser here. After a change to a button or a window, open it on Home, in a game and in Origin and look at them side by side."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = new Map(), fault = (k, v) => bad.has(k) ? bad.get(k).push(v) : bad.set(k, [v]);
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });

// ── in the page ──
const SHARED = [
  ["the bar at the top", ".topbar", null],
  ["your photo's window", "#profilePanelPop", () => document.getElementById("profileChipBtn").click()],
  ["the online status", "#tpStatusMenu", () => { const p = document.querySelector("#profilePanelPop"), d = document.createElement("div"); d.innerHTML = TPStatus.pickerHTML("available", { at: "alike" }); p.prepend(d); d.firstChild.click(); }   /* a guest has none of their own */],
  ["the bell's list", ".bell-pop", () => document.querySelector(".tb-bell").click()],
  ["the menu on the left", "#projSidebar, .sidebar", () => { if (!document.querySelector(".sidebar").checkVisibility({ visibilityProperty: true })) document.querySelector(".tb-menu").click(); }],
  ["the change of character", ".cp-card", () => TPCharacter.open({ from: document.getElementById("profileChipBtn") })],
  ["a game's card", "#gameCard .tc-card", () => RRG.openGameCard("stamp"), /^origin/],   // Origin opens no such card
  ["a person's window", "#friendProfileModal .tc-card", () => { RRG.friendInfo.ruth = { name: "Ruth", avatarId: "koala", description: "", trackers: { verses: 3, words: 4 }, achievements: {}, presence: null }; RRG.openFriendProfile("ruth", { valid: () => true }); }, /^origin/],
  ["the menu on Return to Session", ".sess-pop", "(" + pretendSession + ")({ n: 3 })"], ["its people", ".sess-pop", "(" + pretendSession + ")({ n: 3, view: 'co' })"], ["its question", ".sess-pop", "(" + pretendSession + ")({ n: 3, view: 'close' })"]
];
const pieces = sel => { const R = [...document.querySelectorAll(sel)].find(e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true })); if (!R) return null;
  const BOX = ["backgroundColor", "borderTopWidth", "borderTopLeftRadius", "borderBottomRightRadius", "boxShadow", "opacity", "cursor", "paddingTop", "paddingLeft"], TXT = ["color", "fontFamily", "fontSize", "fontWeight", "letterSpacing", "textTransform", "textShadow"], out = {};
  const key = e => (e.id && !/\d{3}/.test(e.id) ? "#" + e.id : e.tagName.toLowerCase() + [...e.classList].filter(x => !/^(on|active|sel|open|show)$/.test(x)).map(x => "." + x).join(""));
  for (const e of [R, ...R.querySelectorAll("*")]){ if (e.closest("svg") || e.matches("img,.car-card,.car-card *,.sb-group *,a.sb-item,a.sb-item *,.tb-chip > span:last-child") || !e.checkVisibility({ visibilityProperty: true })) continue; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    const words = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data.trim()).join("").slice(0, 24), c = getComputedStyle(e), v = {}; let k = key(e) + (words ? ` "${words}"` : ""), i = 2; if (e.matches(".tp-ic")) continue; while (out[k]) k = k.replace(/ \(\d+\)$/, "") + " (" + i++ + ")";
    for (const p of BOX) v[p] = c[p]; if (parseFloat(c.borderTopWidth)) v.borderTopColor = c.borderTopColor; if (words) for (const p of TXT) v[p] = c[p]; if (e.matches("button,a,input,select")) v.height = Math.round(r.height) + "px"; out[k] = v; }
  return out; };
// everything on the page, shown for a moment
const sizes = LOW => { const name = e => (e.id ? "#" + e.id : e.tagName.toLowerCase() + "." + String(e.className).trim().split(/\s+/).join(".")) + ' "' + (e.getAttribute("aria-label") || e.textContent).trim().replace(/\s+/g, " ").slice(0, 26) + '"', low = [], close = [], ink = []; let n = 0;
  const show = (e, f) => { const undo = []; for (let k = e; k && k !== document.body; k = k.parentElement) if (getComputedStyle(k).display === "none" || k.hidden){ undo.push([k, k.getAttribute("style"), k.className, k.hidden]); k.hidden = false; k.classList.remove("hidden", "is-hidden"); if (getComputedStyle(k).display === "none") k.style.setProperty("display", k === e ? "inline-flex" : "block", "important"); }
    const r = e.getBoundingClientRect(); if (r.width > 3 && r.height > 3) f(r, getComputedStyle(e)); for (const [x, s, c, h] of undo.reverse()){ s === null ? x.removeAttribute("style") : x.setAttribute("style", s); x.className = c; x.hidden = h; } };
  for (const e of document.querySelectorAll("button")){ if (e.closest("svg,.topbar") || !/\S/.test(e.textContent) || e.matches(LOW)) continue; show(e, (r, c) => { n++; const small = e.matches(".small,.rv-ver-btn,.bd-use,.sh-quiet,.tp-seg > *") || e.closest(".tp-seg"); if (r.height < (small ? 36 : 44) - .6) low.push(`${name(e)} is ${r.height.toFixed(0)}px high, ${small ? "a small one 36" : "the others 44"}`); }); }
  for (const e of document.querySelectorAll(".tc-close,.sd-sheet-close,.rv-close,.cp-x,.lv3-pop-x")) show(e, r => { const s = e.querySelector(".tp-ic,svg"), q = s && s.getBoundingClientRect(); close.push([name(e), Math.round(r.width) + "x" + Math.round(r.height), q ? Math.round(q.width) : "typed"]); });
  if (document.body.classList.contains("game-page")) for (const s of [".sd-sheet", ".peek-card", ".player-menu", ".lv3-pop", ".lv3-botmenu"]) for (const e of document.querySelectorAll(s)) show(e, (r, c) => ink.push([name(e).slice(0, 40), c.borderTopWidth, c.borderTopColor]));
  return { n, low, close, ink }; };

// a game that plays by night gives the shared windows its own colours (tests/night.mjs measures those); shape, size and letters stay the same
const HUES = /^(backgroundColor|borderTopColor|color|boxShadow)$/, NIGHT = new Set(fs.readdirSync(root).filter(f => f.endsWith(".html") && fs.readFileSync(path.join(root, f), "utf8").includes('setAttribute("data-night"')));
const pages = fs.readdirSync(root).filter(f => f.endsWith(".html") && !/^(showdown|index|emailed)/.test(f)); let held = 0, buttons = 0, closers = 0;
for (const [w, h, lang, theme] of [[390, 844, "en", "light"], [1280, 800, "ko", "dark"]]){
  const all = new Map(), one = async f => { const ctx = await b.createBrowserContext(); try { const p = await ctx.newPage(), phone = w < 800; await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone });
      await p.evaluateOnNewDocument((l, t) => { localStorage.setItem("tp_lang", l); localStorage.setItem("tp_theme", t); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "dolphin", description: "" })); localStorage.getItem("tp_house_guest") || localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })); }, lang, theme);
      await p.goto(base + "/" + f, { waitUntil: "load" }); await p.waitForFunction(() => document.querySelector("#profileChipBtn") && document.querySelector(".tb-bell") && window.TPCharacter, { timeout: 15000 }).catch(() => fault(`${f}: the top bar, the bell or the change of character isn't there`, "")); await sleep(700);
      await p.addStyleTag({ content: "html *,html *::before,html *::after{ animation:none !important; transition:none !important; }" });
      if (/^(home|origin)/.test(f)) await p.evaluate(() => document.documentElement.setAttribute("data-name", "bar"));      // compared with its name out, as other pages have it; when it is in: tests/name-once.mjs
      for (const [n, sel, open, not] of SHARED){ if (not && not.test(f)) continue; if (open) await p.evaluate(open).catch(() => {}); let got = null; for (let i = 0; i < 12 && !got; i++){ await sleep(120); await p.evaluate(() => document.getAnimations().forEach(a => { try { a.finish(); } catch (e){} })).catch(() => {}); /* as it stands once it is open, not on its way there (a busy computer) */ await sleep(30); got = await p.evaluate(pieces, sel); }
        for (const why of await p.evaluate(CORNERS)) fault("two layers on each other aren't round alike: " + why, `${n}, ${f} at ${w}px`);
        if (n === "the change of character"){ await p.evaluate(() => document.querySelector("#characterSheet .car-card.front").click()); for (let i = 0; i < 3; i++){ await sleep(80); await p.evaluate(() => document.getAnimations().forEach(a => a.finish())).catch(() => {}); } for (const why of await p.evaluate(CORNERS)) fault("two layers on each other aren't round alike: " + why, `the face close by, ${f} at ${w}px`); }
        if (!got || !Object.keys(got).length) fault(`${n} doesn't open`, `${f} at ${w}px`); else { if (!all.has(n)) all.set(n, new Map()); all.get(n).set(f, got); }
        if (n !== "your photo's window"){ await p.keyboard.press("Escape"); await sleep(60); await p.keyboard.press("Escape"); await sleep(120); } }
      const s = await p.evaluate(sizes, Object.keys(LOW).filter(k => !/^\w+\.html/.test(k)).join()); if (f !== "origin.html"){ buttons += s.n; s.low.forEach(x => fault(x, `${f} at ${w}px`)); }
      closers += s.close.length; s.close.forEach(([n, z, i]) => { const want = /^(house|square|universe)\.html/.test(f) ? 20 /* 13 Overworld, its own page and My house have their own family, cosy.css */ : 17; if (z !== "44x44" || i !== want) fault(`${n} closes a window and is ${z} with a sign of ${i}px; the others are 44x44 with ${want}`, `${f} at ${w}px`); }); s.ink.forEach(([n, e, c]) => { if (e !== "3px") fault(`${n} is a game's own window without the ink frame (${e} ${c})`, `${f} at ${w}px`); });
    } finally { await ctx.close(); } };
  for (let i = 0; i < pages.length; i += 4) await Promise.all(pages.slice(i, i + 4).map(one));
  /* the world and My house wear a warm look of their own (cosy.css, the owner, 30 Dec 2026): these two are alike with each other, and all other pages among themselves */
  const COSY = f => /<script src="cosy\.js/.test(fs.readFileSync(path.join(root, f), "utf8"));
  for (const warm of [false, true]) for (const [n, all_] of all){ const by = new Map([...all_].filter(([f]) => COSY(f) === warm)), keys = new Set([...by.values()].flatMap(Object.keys)); for (const k of keys){ const at = [...by].filter(([, g]) => g[k]); if (at.length < (warm ? 2 : 3)) continue;
      for (const p of new Set(at.flatMap(([, g]) => Object.keys(g[k])))){ const c = new Map(); at.forEach(([f, g]) => { if (HUES.test(p) && NIGHT.has(f)) return; const v = g[k][p] ?? "none"; c.set(v, [...(c.get(v) || []), f]); }); held++; if (c.size < 2) continue; const most = [...c].sort((x, y) => y[1].length - x[1].length)[0];
        for (const [v, f] of c) if (v !== most[0]) fault(`${n}: ${k} has ${p.replace(/[A-Z]/g, m => "-" + m.toLowerCase())} ${v}, on the other pages ${most[0]}`, `${f.join(", ")} at ${w}px`); } } }
}
await b.close(); srv.close();
if (held < 2000 || buttons < 200 || closers < 6) fault(`it measured too little (${held} looks, ${buttons} buttons, ${closers} close buttons): something didn't open`, "");
for (const [k, v] of bad) console.log("FAIL " + k + (v[0] ? "\n       " + [...new Set(v)].slice(0, 4).join("; ") : ""));
console.log(`alike: ${bad.size ? bad.size + " that differ" : "all alike"} (${pages.length} pages, ${SHARED.length} shared windows, ${held} looks, ${buttons} buttons, ${closers} close buttons)`); process.exit(bad.size ? 1 : 0);
