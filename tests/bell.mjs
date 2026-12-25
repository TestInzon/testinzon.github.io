// tests/bell.mjs — the bell beside the pill, in a real browser with the network off (the owner, 25 Dec 2026: "a
// notification area that can be expanded"). Fails if: a page with the pill has no bell; the top bar runs off the screen,
// touches or squeezes anything at any width, with music, friends online, Return to Session and long names, English and
// Korean; the list doesn't open, sticks out, or doesn't close by Esc, a press beside it, the bell itself or the start of
// a round; the bell shows itself in a round; a corner inside doesn't follow the list's own.
// (v2.392.0) And it listens: the two recorded sounds of opening and closing hold no two strong notes that rub against each
// other, are gone in half a second, start at once, and closing is the softer one. The first pair was a church bell rung
// fast, a minor third and a semitone in one sound with an echo behind it: "really eerie" (the owner, 26 Dec 2026).
// "node tests/bell.mjs home" looks at one page. tests/run-all.sh runs it; without a browser it says NOT RUN.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("bell: NOT RUN, no browser here. After a change to the top bar, look at it on a phone."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
let pass = 0; const bad = [], check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : " " + JSON.stringify(x))); }, sleep = ms => new Promise(r => setTimeout(r, ms));
async function open(url, o){
  const c = await b.createBrowserContext(), p = await c.newPage(); p.shut = () => c.close().catch(() => 0); await p.setViewport({ width: o.w, height: o.h, hasTouch: true });
  await p.evaluateOnNewDocument((l, t) => { try { localStorage.setItem("tp_lang", l); localStorage.setItem("tp_theme", t); localStorage.setItem("rrgGuestProfile", '{"name":"Annabelle","avatarId":"turtle","description":""}'); } catch (e){} }, o.ko ? "ko" : "en", o.dark ? "dark" : "light");
  await p.goto(base + "/" + url, { waitUntil: "load" }); await p.waitForSelector("#tbBell", { timeout: 9000 }).catch(() => 0); await sleep(300); return p;
}
// Everything that can stand in the bar, together and apart, at every width: measured, as the player would see it.
async function room(p, f, o){
  for (const w of [320, 344, 360, 390, 412, 480, 560, 600, 720, 800, 1024]){ await p.setViewport({ width: w, height: 700, hasTouch: true });
    const wrong = await p.evaluate(async () => { const out = [], bar = document.querySelector(".topbar"), bell = document.getElementById("tbBell"), chip = document.getElementById("profileChipBtn"), ko = document.documentElement.lang === "ko";
      let mu = document.getElementById("tbMusicBtn"); if (!mu){ mu = document.createElement("button"); mu.id = "tbMusicBtn"; mu.className = "tb-music"; bar.insertBefore(mu, bell); }
      for (let n = 0; n < 8; n++) for (const name of ["Ben", "Annabelle Lee", "가나다라마바사아자차카타파하"]){
        mu.hidden = !(n & 1); const old = document.getElementById("tbFriendsBtn"); if (old) old.remove();
        if (n & 2){ const e = document.createElement("button"); e.id = "tbFriendsBtn"; e.className = "tb-friends"; e.innerHTML = '<span class="tbf-faces">' + '<span class="tbf-face"><img class="avatar-img" src="avatars/koala.png"></span>'.repeat(3) + '</span><span class="tbf-dot"></span><span class="tbf-count">12</span>'; bar.insertBefore(e, bell); }
        const s = document.getElementById("beSession") || document.createElement("span"); s.id = "beSession"; s.className = "tb-session-slot"; if (!s.parentNode) bar.insertBefore(s, mu); s.innerHTML = n & 4 ? '<a class="tb-session">' + (ko ? "세션으로 돌아가기" : "Return to Session") + "</a>" : "";
        chip.lastElementChild.textContent = name; await new Promise(r => setTimeout(r, 0));
        const k = [...bar.children].filter(e => e.offsetWidth && getComputedStyle(e).display !== "none").map(e => [e.id || e.className, e.getBoundingClientRect()]).filter(x => x[1].width);
        k.forEach(([id, r], i) => { const at = innerWidth + " px, " + (n & 1 ? "music " : "") + (n & 2 ? "friends " : "") + (n & 4 ? "session " : "") + name + ": " + id; if (r.right > innerWidth - 7) out.push(at + " runs off by " + Math.round(r.right - innerWidth + 7)); if (i && r.left < k[i - 1][1].right + 3) out.push(at + " touches " + k[i - 1][0]); if (r.width < r.height - 1) out.push(at + " is squeezed"); });
        const sp = chip.lastElementChild; if (sp.getClientRects().length && name !== "Ben" && sp.offsetWidth < 34) out.push(innerWidth + " px: only a sliver of the name"); }
      return out; });
    check(f + (o.ko ? " (Korean)" : "") + ": the top bar has room", !wrong.length, wrong.slice(0, 3)); }
}
const only = process.argv[2], pages = fs.readdirSync(root).filter(f => /\.html$/.test(f) && f !== "showdown.html" && /class="topbar"|id="topbar"|app-common\.js/.test(fs.readFileSync(path.join(root, f), "utf8")) && (!only || f.startsWith(only)));
const jobs = []; pages.forEach((f, i) => { const o = i % 2 ? { w: 390, h: 844, ko: 1, dark: 1 } : { w: 390, h: 844 }; jobs.push(["list", f, o]); });
["home.html", "origin.html"].filter(f => !only || f.startsWith(only)).forEach(f => jobs.push(["room", f, { w: 1024, h: 700 }], ["room", f, { w: 1024, h: 700, ko: 1 }])); let bells = 0;
const S = p => p.evaluate(() => { const l = document.getElementById("bellPop"), bell = document.getElementById("tbBell"), r = l && l.getBoundingClientRect(); return { open: !!l && getComputedStyle(l).visibility !== "hidden" && +getComputedStyle(l).opacity > .5 && l.classList.contains("pp-open"), said: bell.getAttribute("aria-expanded"), away: getComputedStyle(bell).visibility === "hidden", at: r && [r.left, r.top, innerWidth - r.right, innerHeight - r.bottom].map(Math.round), wide: document.documentElement.scrollWidth - innerWidth, focus: document.activeElement.id }; });
await Promise.all([...Array(+process.env.BE_N || 4)].map(async () => { let j; while ((j = jobs.shift())){ const [what, f, o] = j; let p; try { p = await open(f, o);
  if (!await p.$("#profileChipBtn")){ check(f + ": no pill, so no bell", !await p.$("#tbBell")); continue; } check(f + " has the bell right before the pill", await p.evaluate(() => { const c = document.getElementById("profileChipBtn").previousElementSibling; return !!c && c.id === "tbBell"; })); bells++;
  if (what === "room"){ await room(p, f, o); continue; }
  await p.click("#tbBell"); await sleep(500); let s = await S(p); check(f + ": the list opens inside the screen and says so", s.open && s.said === "true" && s.at.every(x => x >= 0) && s.wide <= 0, s);
  const t = await p.evaluate(() => { const l = document.getElementById("bellPop"), px = v => parseFloat(v) || 0, L = getComputedStyle(l), go = l.querySelector(".bell-go, .bell-row"), G = go && getComputedStyle(l.querySelector(".bell-item")), words = l.innerText.trim(); return { words, name: document.getElementById(l.getAttribute("aria-labelledby")).textContent.trim(), corner: !G || Math.abs(px(L.borderTopLeftRadius) - px(L.paddingLeft) - px(G.borderTopLeftRadius)) < 1.1, undef: /undefined|null|\{|\[object/.test(words) }; });
  check(f + ": it has a title, says something and holds no gap in its words", t.name && t.words.length > t.name.length + 5 && !t.undef, t.words); check(f + ": the corners inside follow the list's", t.corner);
  await p.keyboard.press("Escape"); await sleep(350); s = await S(p); check(f + ": Esc closes it, the bell has the focus again", !s.open && s.said === "false" && s.focus === "tbBell", s);
  await p.click("#tbBell"); await sleep(250); await p.evaluate(() => document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))); await sleep(350); s = await S(p); check(f + ": a press beside it closes it", !s.open, s);
  await p.goto(base + "/" + f, { waitUntil: "load" }); await p.waitForSelector("#tbBell"); await p.click("#tbBell"); await sleep(250); await p.evaluate(() => document.body.classList.add("in-round")); await sleep(500); s = await S(p); check(f + ": a round starts, list and bell are gone", !s.open && s.away, s);
} catch (e){ bad.push(f + " " + what + " " + (p && p.url()) + " " + e.message.split("\n")[0]); } finally { if (p) await p.shut(); } } }));
if (!only){ const p = await b.newPage(); await p.goto(base + "/busy.html", { waitUntil: "load" }); const src = fs.readFileSync(path.join(root, "sfx.js"), "utf8"), take = n => (src.match(new RegExp("\\n    " + n + ": +\\[\\[\"([\\w-]+)\"")) || [])[1];
  const hear = f => p.evaluate(async f => { const c = new OfflineAudioContext(1, 44100, 44100), a = await c.decodeAudioData(await (await fetch(f)).arrayBuffer()), x = a.getChannelData(0), R = a.sampleRate, W = Math.round(R * .01), e = []; for (let i = 0; i + W <= x.length; i += W){ let s = 0; for (let k = 0; k < W; k++) s += x[i + k] ** 2; e.push(Math.sqrt(s / W)); }
    const top = Math.max(...e), first = e.findIndex(v => v > top * .3) * 10, last = (e.length - [...e].reverse().findIndex(v => v > top * .06)) * 10, rub = [], N = Math.round(R * .12);
    for (let s = 0; s + N < x.length; s += N >> 1){ if (e[Math.floor((s + N / 2) / W)] < top * .1) continue; const P = []; for (let q = 200; q < 3200; q *= 2 ** (1 / 60)){ let re = 0, im = 0; for (let k = 0; k < N; k++){ const v = x[s + k] * (.5 - .5 * Math.cos(2 * Math.PI * k / N)), w = 2 * Math.PI * q * k / R; re += v * Math.cos(w); im += v * Math.sin(w); } P.push([q, Math.hypot(re, im)]); }
      const m = Math.max(...P.map(v => v[1])), pk = P.filter((v, i) => i > 1 && i < P.length - 2 && v[1] > m * .3 && v[1] === Math.max(...P.slice(i - 2, i + 3).map(u => u[1]))); pk.forEach((v, i) => { if (i){ const c = 1200 * Math.log2(v[0] / pk[i - 1][0]); if (c < 150) rub.push(Math.round(pk[i - 1][0]) + " against " + Math.round(v[0])); } }); }
    return { top, first, last, rub: [...new Set(rub)] }; }, f);
  const up = await hear("assets/sfx/" + take("bell") + ".mp3"), down = await hear("assets/sfx/" + take("bellOff") + ".mp3");
  for (const [n, s] of [["opening", up], ["closing", down]]){ check("the sound of " + n + " has no notes that rub", !s.rub.length, s.rub); check("the sound of " + n + " starts at once and is gone in half a second", s.first <= 60 && s.last <= 500, s); } check("closing is the softer one", down.top < up.top * .75, [up.top, down.top]);
  const end = await hear("assets/sfx/" + take("stTime") + ".mp3"); check("Stamp's time's up (the same church bell until v2.394.0) has no notes that rub, and is over in a second", !end.rub.length && end.last <= 1000, end); await p.close(); }
if (!only) check("it found the bell on every page that has the pill", bells >= 14, bells);
await b.close(); srv.close(); bad.slice(0, 20).forEach(x => console.log("FAIL  " + x)); console.log("bell: " + pass + "/" + (pass + bad.length)); process.exit(bad.length ? 1 : 0);
