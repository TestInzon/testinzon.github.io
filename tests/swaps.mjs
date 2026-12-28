// tests/swaps.mjs — nothing within a page changes at once (v2.230.0, the owner, 25 Dec 2026:
// "let's implement this smooth switch where we can and is appropriate"). In a real browser with
// the network off: opens every page a guest can see, with a study plan and the games' set-up
// too, presses each button, switch and list on it, once and once more, and compares the moment
// before with the very first picture after (tests/swap-kit.mjs; time plays no part). A part that
// opens, closes or swaps must start from where things stood.
// v2.289.0, the owner, the same day, on "Preview passage" and on "Timed rounds" to "Whole passage": what opens on top
// of the page, and which side of a selector is chosen, are looked at too. They weren't: the check knew only where
// things stand, took a layer for something that opens "in its own way", and a changed colour for no change.
// Fails if: a sheet, card or menu is there or gone in the very first picture (motion.css has the one movement);
// the filled side of a selector sits elsewhere at once (soft.js slides it in every .tp-seg); a press moves something at once, or puts something there or takes it away at once,
// unless ALLOWED below says why; pressing again halfway makes a jump; something stays behind;
// typing waits for the movement; less motion asked for still moves.
// A NEW PAGE is found by itself (every *.html). A new sudden swap: put data-glide on its page or
// panel (glide.js), or TPGlide.say / TPGlide.around where the change comes later. Only if a
// movement would be wrong there, add a line to ALLOWED with the reason.
// Not reached here: signed-in views and lobbies (they need the server); check-v22280 holds their
// marks. "node tests/swaps.mjs review" looks at one page, "all" at every size. tests/run-all.sh runs it; without a browser it says NOT RUN (see center.mjs).
// (v2.399.0) Its guest has met shells and has today's: the first ones ever bring a pop-up over the page (tests/bell.mjs looks at how they come).
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { kit } from "./swap-kit.mjs";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ALLOWED = [
  // [page, the button, what changes at once, why that is right]
  [/^(index|stamp|fast-victorious)/, /^(Create account|Sign in|Continue as guest|← |New here|Already|Forgot|Play |Single|Multi|혼자|멀티|계정|로그인|게스트|비밀번호)|Btn$/, /^went|^came/, "a whole step gives way to the next, which slides in by itself"],
  [/^where/, /^(← |혼자|멀티|Single|Multi|\d+$)/, /^went/, "the games' way in, as above, a chapter on the map too: the step that comes has to come in softly, only the old one may be gone"],
  [/^(stamp|fast-victorious)/, /^\d+$|^(All verses|모든 절)$/, /vp-(ref|count|words|box|now)/, "the passage picker's boxes and its line: they say the pick anew in their own place, pressed twice in a row"],
  [/^origin/, /./, /^(halfway: )?(moved|came|went)/, "the text itself: a word or verse is shown or hidden there on purpose, at once; only its sheets and selectors are looked at"],
  [/^(stamp|fast-victorious)/, /./, /^(halfway: )?moved span\.vp-(count|words) .* \d\d$/, "the same line, when something else is pressed with one verse tapped: it reads shorter, and its words move up to each other"],
  [/^settings/, /^(Preview|Use|Stop|미리|사용|멈)/, /button\.small/, "the music rows: a button changes its word in its own place"]
];
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("swaps: NOT RUN, no browser here. After a change that opens or swaps something within a page, press it slowed down."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
let pass = 0; const bad = []; const check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : " " + JSON.stringify(x))); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// a guest with two verses learned and a plan of twenty verses until nine days from now
const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const PLAN = { rrgGuestReview: JSON.stringify({ v: 1, r: { "1:1": { b: 1, d: day + 1, n: false, l: 0, t: 0, tr: "niv2011" }, "1:2": { b: 1, d: day + 1, n: true, l: 1, t: 0, tr: "korean" } } }),
  rrgGuestGoals: JSON.stringify({ v: 1, g: { gtest: { v: 1, id: "gtest", c1: 1, v1: 1, c2: 1, v2: 20, vc: "20", tr: "niv2011", end: day + 9, mock: 7, wd: "0123456", min: 15, made: day, at: Date.now(), tests: "", done: 0, today: { d: day, k: "1:3,1:4,1:5" } } } }) };
async function open(url, o, steps, ls){
  const c = await b.createBrowserContext(), p = await c.newPage(); p.shut = () => c.close().catch(() => 0); await p.setViewport({ width: o.w, height: o.h, isMobile: o.w < 800, hasTouch: o.w < 800 });
  if (o.calm) await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await p.evaluateOnNewDocument((l, t, ls, guest) => { try { localStorage.setItem("tp_lang", l); localStorage.setItem("tp_theme", t); if (guest) localStorage.getItem("tp_house_guest") || localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })), localStorage.setItem("rrgGuestProfile", '{"name":"Guest","avatarId":"turtle","description":""}'); for (const k in ls) localStorage.setItem(k, ls[k]); } catch (e){}
    addEventListener("click", e => { const a = e.target.closest && e.target.closest("a[href]"); if (a && !/^#/.test(a.getAttribute("href"))) e.preventDefault(); }, true); }, o.ko ? "ko" : "en", o.dark ? "dark" : "light", ls || {}, !/index/.test(url));
  await p.goto(base + url, { waitUntil: "load" }); await sleep(500); for (const s of steps || []){ await p.evaluate(q => /^js:/.test(q) ? (0, eval)(q.slice(3)) : document.querySelector(q).click(), s); await sleep(650); } await p.evaluate(kit); return p;
}
const FIND = () => { window.SWL = () => [...document.querySelectorAll("button,[role=button],[role=switch],[role=tab],summary,input[type=checkbox],input[type=radio],select")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 3 && r.height > 3 && !e.disabled && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }); });
  const seen = {}; return SWL().map((e, i) => { const f = e.className + "|" + (e.parentElement.className || ""), layer = (() => { for (let k = e; k && k !== document.body; k = k.parentElement) if (getComputedStyle(k).position === "fixed") return true; })(); seen[f] = (seen[f] || 0) + 1; const sheet = document.querySelector(".rv-sheet:not(.hidden),#profilePanelPop"); return { i, layer: sheet ? !sheet.contains(e) : layer, n: seen[f], t: (e.innerText || "").trim().replace(/\s+/g, " ").slice(0, 34) || e.getAttribute("aria-label") || e.id }; }).filter(x => x.n <= 2 && !x.layer); };
const PRESS = async i => { const e = SWL()[i], W = ms => new Promise(r => setTimeout(r, ms)); if (!e) return null; const sign = () => location.href + SWL().map(e => e.id || e.className).join(), was = sign();
  const over = f => { document.getAnimations().forEach(a => { try { if (a.effect.getTiming().iterations !== Infinity) a.finish(); } catch (e){} }); return W(f || 0); }, rest = async () => { let y; for (let k = 0; k < 60; k++){ y = scrollY; await over(50); if (!(window.TPGlide && TPGlide.busy()) && !document.querySelector(".tp-seg-pill") && scrollY === y) break; } };
  await rest(); const r = e.getBoundingClientRect(); if (r.top < 80 || r.bottom > innerHeight - 90) e.scrollIntoView({ block: "center", behavior: "instant" }); await W(60);
  const how = e.tagName === "SELECT" ? e => { e.selectedIndex = (e.selectedIndex + 1) % e.options.length; e.dispatchEvent(new Event("change", { bubbles: true })); } : undefined, there = () => e.isConnected && e.getClientRects().length;
  const left = () => { const o = []; if (document.querySelector("[data-glide-copy]")) o.push("a copy stays behind"); if (document.body.style.minHeight) o.push("the page's height stays held"); return o; };
  const say = x => ["moved", "came", "went", "opened", "closed", "jumped"].flatMap(k => x[k].map(v => k + " " + v)), up = [...SW.over().keys()], a = await SW.press(e, how), out = [say(a)]; await rest(); const l1 = left();
  const top = [...SW.over().keys()].filter(k => !up.includes(k)), on = () => top.filter(k => SW.over().has(k)); // what it opened goes the same way: Escape, or its own close button
  if (top.length){ let z = await SW.layer(() => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))); out.push(z.popOut.map(v => "closed " + v)); await over(60); await over(300);
    const x = on()[0] && on()[0].querySelector("[class*=close]"); if (x){ z = await SW.layer(() => x.click()); out.push(z.popOut.map(v => "closed " + v)); await over(60); await over(300); } }
  if (there()){ out.push(say(await SW.press(e, how))); await W(20); // halfway: press once more
    document.getAnimations().forEach(x => { try { const t = x.effect.getTiming(); if (t.iterations !== Infinity && x.playState === "running"){ x.pause(); x.currentTime = t.duration / 2; } } catch (e){} }); if (there()) out.push(say(await SW.press(e, how)).map(x => "halfway: " + x)); }
  await rest(); return { out, left: l1.concat(left()), same: sign() === was }; };
const pages = fs.readdirSync(root).filter(f => f.endsWith(".html") && !/^(emailed|showdown|busy)\.html$/.test(f)).map(f => [f]);   // in those there is nothing to press
const G = ["stamp.html", "fast-victorious.html"];
const VIEWS = pages.concat([["index.html", ["js:openEmailStep('signin')"]], ["index.html", ["js:openEmailStep('create')"]], ["review.html", [], PLAN], ["review.html", ["js:location.hash='#plan'"], PLAN], ["review.html", ["js:location.hash='#calendar'"], PLAN], ["review.html", ["js:location.hash='#plan'", "#rsGoalEdit"], PLAN], ["origin.html", ["#profileChipBtn"]], ["friends.html", ["#profileChipBtn"]]], G.map(f => [f, ["#modeSoloBtn"]]), G.map(f => [f, ["#modeMultiBtn"]]), G.map(f => [f, ["#modeSoloBtn", ".vp-box-ch"]]), G.map(f => [f, ["#modeSoloBtn", ".vp-box-v"]]));
const SIZES = [{ w: 390, h: 844 }, { w: 1280, h: 800, ko: 1, dark: 1 }, { w: 320, h: 640, ko: 1 }, { w: 1280, h: 800 }], all = process.argv.includes("all"); // "all": every view at every size, some minutes
const jobs = VIEWS.flatMap((v, i) => (all ? SIZES : [SIZES[i % 4]]).map(o => [v, o]));
const only = process.argv.slice(2).find(x => x !== "all"); let presses = 0;
await Promise.all([...Array(+process.env.SW_N || 9)].map(async () => { let j; while ((j = jobs.shift())){ const [[f, steps, ls], o] = j; if (only && !f.startsWith(only)) continue; let p = await open("/" + f, o, steps, ls), l = await p.evaluate(FIND);
  for (const x of l) for (let turn = 1; turn < 4; turn++){ try { if (!p){ p = await open("/" + f, o, steps, ls); await p.evaluate(FIND); } const r = await Promise.race([p.evaluate(PRESS, x.i), sleep(12000)]); if (!r || !r.same){ await p.shut(); p = null; } if (!r) break;
    const n = f + (steps && steps.length ? " " + steps.join(" ") : "") + (ls ? " with a plan" : "") + " " + o.w + (o.ko ? " KO" : " EN") + ' "' + x.t + '"', wrong = [...new Set(r.out.flat())].filter(w => !ALLOWED.some(a => a[0].test(f) && a[1].test(x.t) && a[2].test(w)));
    if ((wrong.length || r.left.length) && turn < 3){ if (p) await p.shut(); p = null; continue; }   // v2.308.0: a sudden swap is there every time; a picture taken late by a busy computer isn't
    presses++; check(n + ": nothing changes at once", !wrong.length, wrong.slice(0, 6)); check(n + ": nothing stays behind", !r.left.length, r.left); break;
  } catch (e){ if (p) await p.shut(); p = null; if (!/destroyed|detached|navigat|closed/i.test(e.message)) check(f + " " + x.t, false, e.message.slice(0, 120)); break; } }
  if (p) await p.shut(); } }));
if (!only) check("it pressed enough to mean something", presses > 80, presses);
// typing never waits: the first letters land while the page still moves
{ const p = await open("/stamp.html", { w: 390, h: 844 }, ["#modeSoloBtn"]); await p.evaluate(() => { const i = document.createElement("input"); i.id = "swType"; document.getElementById("setupPanel").append(i); window.busy = 0; i.oninput = () => { busy += TPGlide.busy() ? 1 : 0; }; TPGlide.around(i, () => { document.querySelector(".vp-fold").after(Object.assign(document.createElement("p"), { textContent: "x", style: "height:300px" })); }); i.focus({ preventScroll: true }); }); await p.keyboard.type("abc"); const r = await p.evaluate(() => [document.getElementById("swType").value, busy]); check("typing never waits for the movement", r[0] === "abc" && r[1] > 0, r); await p.shut(); }
// less motion asked for: only the change
{ const p = await open("/stamp.html", { w: 390, h: 844, calm: 1 }, ["#modeSoloBtn"]); const r = await p.evaluate(async () => { const x = await SW.press(document.querySelector(".vp-box")); return [x.lit, !!document.querySelector("[data-glide-copy]"), document.querySelector(".vp-fold").hidden]; }); check("less motion: it just opens", r[0] === 0 && !r[1] && !r[2], r); await p.shut(); }
// Light, Dark, Auto and English, 한국어 (v2.300.0): the page redraws in that very moment, so the pill has to be SEEN on its way:
// with the page held up for a third of a second right after the press, it still stands in many places between the two sides
for (const [url, steps] of [["/settings.html", []], ["/home.html", ["#profileChipBtn"]], ["/origin.html", ["#profileChipBtn"]]]) for (const q of ["[data-theme-value=dark]", "[data-lang-value=ko]"]){ const p = await open(url, { w: 412, h: 860 }, steps);
  const r = await p.evaluate(async q => { const F = () => new Promise(requestAnimationFrame), e = [...document.querySelectorAll(q)].find(e => e.getClientRects().length), at = new Set(); let held = 0, done = -1, box = e.closest(".tp-seg").getBoundingClientRect(); e.click(); const from = performance.now();
    for (let i = 0; i < 90; i++){ await F(); if (i === 1){ const t = performance.now(); while (performance.now() - t < 330); } const o = [...document.querySelectorAll(".tp-seg-pill")].find(x => Math.abs(x.getBoundingClientRect().left - box.left) < 9); if (o) at.add(getComputedStyle(o).clipPath.split(" ")[3]); else if (done < 0) done = performance.now() - from; }
    return { seen: at.size, ms: Math.round(done), on: [...document.querySelectorAll(q)].every(x => x.classList.contains("on") || x.classList.contains("active")), page: /theme/.test(q) ? document.documentElement.getAttribute("data-theme") : document.documentElement.lang, left: document.querySelectorAll(".tp-seg-pill").length }; }, q);
  check(url + " " + q + ": its pill is seen sliding while the page is redrawn", r.seen >= 7 && r.on && !r.left && r.page === (/theme/.test(q) ? "dark" : "ko"), r); await p.shut(); }
bad.slice(0, 25).forEach(x => console.log("FAIL  swaps: " + x)); if (bad.length > 25) console.log("… and " + (bad.length - 25) + " more"); console.log("swaps: " + pass + "/" + (pass + bad.length) + " (" + presses + " presses)");
await b.close(); srv.close(); process.exit(bad.length ? 1 : 0);
