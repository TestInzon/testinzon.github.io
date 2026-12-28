// tests/typed.mjs — (the owner, 26 December 2026, on pasting and voice typing in Fast & Victorious: "Block both")
// Plays a round alone with a real browser's own typing events: paste, drop, cut, undo, a keyboard's
// clipboard, a voice that puts a sentence together, a voice word by word; and beside them everything an
// honest hand does: fast keys, swipes, suggestions, corrections, Korean syllables. Fails when a pasted or
// spoken word stays in the box, or when a typed one is stopped or remarked on. The rules themselves are
// tried with invented hands in tests/check-v23690.js; what a real phone's voice sends, only a phone shows.
//   node tests/typed.mjs [ko]   Needs a browser, as tests/center.mjs does.
// (v2.399.0) Its guest has met shells and has today's: the first ones ever bring a pop-up over the page (tests/bell.mjs looks at how they come).
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("typed: NOT RUN, no browser here. After a change to the typing box, paste into it, speak into it and swipe on a phone."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x = "") => { if (ok) pass++; else bad.push(n + (x ? ": " + x : "")); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });

// The pages here share one clipboard: whoever copies or cuts keeps it until the words are pasted.
let queue = Promise.resolve(); const alone = f => { const turn = queue.then(f); queue = turn.catch(() => {}); return turn; };
async function round(lang, view, name){
  const ctx = await b.createBrowserContext(); await ctx.overridePermissions(base, ["clipboard-read", "clipboard-write", "clipboard-sanitized-write"]).catch(() => {});
  const p = await ctx.newPage(), errs = []; await p.setViewport(view); p.on("pageerror", e => errs.push(e.message.slice(0, 160))); await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument(l => { try { localStorage.setItem("tp_lang", l); localStorage.getItem("tp_house_guest") || localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })), localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "turtle", description: "" })); } catch(e){} }, lang);
  await p.goto(base + "/fast-victorious.html", { waitUntil: "load" }); const say = lang + " " + name + ": ";
  await p.waitForFunction(() => typeof sdSoloStart === "function" && typeof mpState !== "undefined", { timeout: 20000 }); await sleep(800);
  await p.evaluate(() => { const s = document.createElement("style"); s.textContent = "html{scroll-behavior:auto!important}"; document.head.append(s); RRG.toast = (f => function(m){ (window.__said = window.__said || []).push(m); return f.apply(this, arguments); })(RRG.toast); });
  await p.evaluate(() => document.getElementById("modeSoloBtn").click()); await sleep(600); await p.evaluate(() => document.getElementById("soloBtn").click());
  await p.waitForFunction(() => sdStage.soloPhase === "recite" && document.getElementById("typeInput").offsetWidth > 0 && !document.getElementById("typeInput").disabled, { timeout: 25000 }); await sleep(400);
  const c = await p.createCDPSession(), W = await p.evaluate(() => getPassage().tokens.map(t => t.raw));
  // Input.insertText is what a keyboard commits at one stroke, Input.imeSetComposition a word (or a sentence) still being put together
  const at = { p, c, W, say, val: () => p.evaluate(() => document.getElementById("typeInput").value), put: text => c.send("Input.insertText", { text }), ime: text => c.send("Input.imeSetComposition", { text, selectionStart: text.length, selectionEnd: text.length }),
    said: () => p.evaluate(() => { const s = window.__said || []; window.__said = []; return s; }), key: (k, commands, modifiers = 2) => c.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: "Key" + k.toUpperCase(), windowsVirtualKeyCode: k.toUpperCase().charCodeAt(0), modifiers, commands }).then(() => c.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: "Key" + k.toUpperCase(), modifiers })),
    // an empty box, as a new round gives it
    empty: () => p.evaluate(() => { const i = document.getElementById("typeInput"); i.blur(); for (const v of ["the round before", ""]){ i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); } i.focus(); window.__said = []; }), clip: t => alone(() => p.evaluate(t => navigator.clipboard.writeText(t), t)),
    done: async () => { check(say + "nothing broke on the page", !errs.length, errs.join(" | ")); await ctx.close(); } };
  await p.bringToFront(); await at.empty(); return at;
}
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, DESK = { width: 1280, height: 800 };

async function honest(lang, view, name){
  const r = await round(lang, view, name), { W, say } = r, clean = async (n, want) => { const v = await r.val(), s = await r.said(); check(say + n, v === want && !s.length, JSON.stringify({ v: v.slice(0, 90), want: want.slice(0, 90), s })); await r.empty(); };
  const w = W.slice(0, 14).map(x => x.trim());
  for (const x of w) await r.p.keyboard.type(x + " ", { delay: 0 }); await clean("the fastest keys there are", w.join(" ") + " ");
  // swiping at the record, 86 words a minute: the word is put together at one stroke, then settles with its space
  for (const x of w.slice(0, 13)){ const t = Date.now(); await r.ime(x); await sleep(20); await r.put(x); await r.put(" "); await sleep(Math.max(0, 690 - (Date.now() - t))); } await clean("swiping at the world record", w.slice(0, 13).join(" ") + " ");
  for (const x of w.slice(0, 8)){ await r.put(x + " "); await sleep(260); } await clean("eight suggestions tapped quickly", w.slice(0, 8).join(" ") + " ");
  await r.put(w.slice(0, 3).join(" ") + " "); await sleep(900); await r.put(w.slice(3, 5).join(" ") + " "); await clean("suggestions of three and of two words", w.slice(0, 5).join(" ") + " ");
  // letters under a keyboard that underlines the word while it grows
  for (const x of w.slice(0, 10)){ for (let i = 1; i <= x.length; i++) await r.ime(x.slice(0, i)); await r.put(x); await r.put(" "); } await clean("letters put together word by word", w.slice(0, 10).join(" ") + " ");
  if (lang === "ko"){ for (const x of ["ㅎ하한", "ㄱ그그ㄹ글"]){ for (const s of x) await r.ime(s); await r.put(x[x.length - 1]); } await clean("Korean syllables from their letters", "한글"); }
  // a correction afterwards, the cursor set back, a deletion undone
  await r.put(w[0] + " "); await sleep(300); await r.put(w[1] + " "); await sleep(300); await r.put("zz "); await r.p.evaluate(n => document.getElementById("typeInput").setSelectionRange(n, n), w[0].length); await r.p.keyboard.type("!"); await clean("the cursor moved back", `${w[0]}! ${w[1]} zz `);
  const whole = w.slice(0, 9).join(" ") + " "; await r.p.keyboard.type(whole, { delay: 0 }); await r.key("a", ["selectAll"]); await r.p.keyboard.press("Backspace"); check(say + "all of it deleted", await r.val() === ""); await r.key("z", ["undo"]); await clean("and brought back with undo", whole);
  await r.p.keyboard.type(whole, { delay: 0 }); await r.key("a", ["selectAll"]); await r.p.keyboard.press("Backspace"); await r.put(whole); await clean("brought back by the keyboard's own button", whole);
  await r.p.keyboard.type(whole, { delay: 0 }); await r.key("a", ["selectAll"]); await alone(async () => { await r.key("x", ["cut"]); check(say + "cut", await r.val() === ""); await r.key("v", ["paste"]); await sleep(40); }); await clean("cut and put back", whole);
  await r.done();
}
async function stopped(lang, view, name){
  const r = await round(lang, view, name), { W, say } = r, w = W.map(x => x.trim()), note = await r.p.evaluate(() => RRG.t("sd.typedOnly"));
  const out = async (n, want) => { await sleep(60); const v = await r.val(), s = await r.said(); check(say + n + " stays out", v === want, JSON.stringify(v.slice(0, 120))); check(say + n + " is explained once", s.length === 1 && s[0] === note, JSON.stringify(s)); };
  await r.clip(w.join(" ")); await r.key("v", ["paste"]); await out("the whole passage pasted", ""); check(say + "the round goes on", await r.p.evaluate(() => sdStage.soloPhase) === "recite");
  await r.key("v", ["paste"]); await sleep(60); check(say + "a second paste stays out quietly", await r.val() === "" && !(await r.said()).length); await r.p.keyboard.type(w[0] + " "); check(say + "and typing goes on", await r.val() === w[0] + " "); await r.empty();
  await r.p.keyboard.type(w[0] + " "); await r.clip(w[1]); await r.key("v", ["paste"]); await out("one word pasted", w[0] + " "); await r.empty();
  await r.p.keyboard.type(w.slice(0, 3).join(" ") + " "); await r.key("a", ["selectAll"]); await alone(async () => { await r.key("c", ["copy"]); await r.p.keyboard.press("End"); await r.key("v", ["paste"]); }); await out("a copy of what still stands", w.slice(0, 3).join(" ") + " "); await r.empty();
  const q = await r.p.evaluate(() => { const b = document.getElementById("typeInput").getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }), data = { items: [{ mimeType: "text/plain", data: w.slice(0, 6).join(" ") }], dragOperationsMask: 1 };
  for (const type of ["dragEnter", "dragOver", "drop"]) await r.c.send("Input.dispatchDragEvent", { type, x: q[0], y: q[1], data }); await out("text dropped from outside", ""); await r.empty();
  await r.p.keyboard.type(w[0] + " "); await r.put(w.slice(1, 12).join(" ")); await out("a keyboard's own clipboard", w[0] + " "); await r.p.keyboard.type(w[1] + " "); check(say + "typing after it goes in", await r.val() === w[0] + " " + w[1] + " "); await r.empty();
  // a voice on Android: one sentence, put together and changed until it settles
  await r.p.keyboard.type(w[0] + " "); for (const n of [1, 2, 3, 4, 6, 9]){ await r.ime(w.slice(1, 1 + n).join(" ")); await sleep(120); } await r.put(w.slice(1, 12).join(" ")).catch(() => {}); await out("a sentence spoken", w[0] + " ");
  await sleep(800); await r.p.keyboard.type(w[1] + " "); check(say + "typing after speaking goes in", await r.val() === w[0] + " " + w[1] + " ", await r.val()); await r.empty();
  // the same in the middle of what stands there: the cursor is back where it was; and over a marked piece: behind it, so the next letter replaces nothing
  await r.p.keyboard.type(w.slice(0, 3).join(" ") + " "); await r.p.evaluate(n => document.getElementById("typeInput").setSelectionRange(n, n), w[0].length + 1); for (const n of [2, 4, 7]){ await r.ime(w.slice(4, 4 + n).join(" ")); await sleep(80); } await sleep(800); await r.p.keyboard.type("x"); check(say + "the cursor is back where it was", await r.val() === w[0] + " x" + w.slice(1, 3).join(" ") + " ", await r.val()); await r.empty();
  await r.p.keyboard.type(w.slice(0, 3).join(" ") + " "); await r.key("a", ["selectAll"]); await r.put(w.slice(3, 12).join(" ")); await sleep(60); await r.p.keyboard.type("x"); check(say + "what was marked still stands, the cursor behind it", await r.val() === w.slice(0, 3).join(" ") + " x", await r.val()); await r.empty();
  // a voice that hands its words over one by one, at an ordinary reading pace
  let t0 = Date.now(); for (let i = 0; i < 16; i++){ await r.put(w[i % w.length] + " "); await sleep(Math.max(0, t0 + (i + 1) * 330 - Date.now())); } await sleep(60); { const v = await r.val(), s = await r.said(); check(say + "a voice word by word stays out", v === "", v); check(say + "and is explained once", s.length === 1, JSON.stringify(s)); }
  check(say + "the race and the counters go by what stands there", await r.p.evaluate(() => sdLocalAttempted()) === 0);
  await r.done();
}
// v2.397.0 (the owner, 26 December 2026): reviews and mock tests refuse what is pasted; speaking the words stays fine there.
async function study(lang, view, name){
  const ctx = await b.createBrowserContext(); await ctx.overridePermissions(base, ["clipboard-read", "clipboard-write", "clipboard-sanitized-write"]).catch(() => {});
  const p = await ctx.newPage(), errs = [], say = lang + " " + name + ", "; await p.setViewport(view); p.on("pageerror", e => errs.push(e.message.slice(0, 160))); await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument(l => { const d = new Date(), day = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), tr = l === "ko" ? "korean" : "niv2011", rec = { b: 1, d: day, n: false, l: 0, t: 0, tr }; try {
    localStorage.setItem("tp_lang", l); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "turtle", description: "" })); localStorage.setItem("rrgGuestReview", JSON.stringify({ v: 1, r: { "1:1": rec, "1:2": rec, "1:3": rec } }));
    localStorage.setItem("rrgGuestGoals", JSON.stringify({ v: 1, g: { g1: { v: 1, id: "g1", c1: 1, v1: 1, c2: 1, v2: 3, vc: "20", tr, end: day + 3, mock: 7, wd: "0123456", min: 15, made: day - 5, at: Date.now() - 4e8 } } })); } catch(e){} }, lang);
  await p.goto(base + "/review.html", { waitUntil: "load" }); await p.waitForFunction(() => document.getElementById("rsStart") && document.querySelector("[data-act=test]"), { timeout: 20000 }); await p.bringToFront(); await sleep(500);
  await p.evaluate(() => { RRG.toast = (f => function(m){ (window.__said = window.__said || []).push(m); return f.apply(this, arguments); })(RRG.toast); });
  const c = await p.createCDPSession(), put = text => c.send("Input.insertText", { text }), ime = text => c.send("Input.imeSetComposition", { text, selectionStart: text.length, selectionEnd: text.length }), press = id => p.evaluate(id => (id === "rsTest" ? document.querySelector("#rsToday [data-act=test]") : document.getElementById(id)).click(), id);
  const key = (k, commands) => c.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: "Key" + k.toUpperCase(), windowsVirtualKeyCode: k.toUpperCase().charCodeAt(0), modifiers: 2, commands }).then(() => c.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: "Key" + k.toUpperCase(), modifiers: 2 }));
  const W = await p.evaluate(l => TPReview.loadText(l === "ko" ? "korean" : "niv2011").then(ch => ["1:1", "1:2", "1:3"].map(k => TPReview.verseText(ch, k).split(/\s+/))), lang), note = await p.evaluate(() => RRG.t("sd.typedOnly"));
  for (const [what, box, next] of [["a review", "rvInput", ["rvCheck", "rvNext"]], ["a mock test", "tsInput", ["tsCheck", "tsNext"]]]){
    const val = () => p.evaluate(id => document.getElementById(id).value, box), said = () => p.evaluate(() => { const s = window.__said || []; window.__said = []; return s; }), here = say + what + ": ";
    await press(box === "rvInput" ? "rsStart" : "rsTest"); if (box === "tsInput"){ await p.waitForSelector("#tsGo"); await sleep(300); await press("tsGo"); } await p.waitForSelector("#" + box); await sleep(400); await p.waitForFunction(() => !document.getAnimations().some(a => a.playState === "running" && a.effect && a.effect.target && a.effect.target.closest(".rv-sheet"))); await said();
    await alone(async () => { await p.evaluate(t => navigator.clipboard.writeText(t), W[0].join(" ")); await key("v", ["paste"]); }); await sleep(350); let s = await said(); check(here + "the verse pasted stays out", await val() === "", await val()); check(here + "and is explained once", s.length === 1 && s[0] === note, JSON.stringify(s));
    const seen = await p.evaluate(id => { const t = document.querySelector(".rrg-toast.show"), sheet = t && [...document.querySelectorAll(".rv-sheet")].find(x => !x.classList.contains("hidden")), r = t && t.getBoundingClientRect(), k = document.getElementById(id).getBoundingClientRect(); return t ? { above: +getComputedStyle(t).zIndex > +getComputedStyle(sheet).zIndex, inside: r.top >= k.top && r.left >= k.left && r.right <= k.right && r.bottom <= k.bottom, at: [r.top, r.bottom, r.left, r.right, k.top, k.bottom, k.left, k.right].map(Math.round).join() } : {}; }, box);
    check(here + "the line stands above the open card, in the box itself, over no other words", seen.above && seen.inside, JSON.stringify(seen)); if (process.env.TP_PIC) await p.screenshot({ path: `${process.env.TP_PIC}/${lang}-${name}-${box}.png` });
    await key("v", ["paste"]); await sleep(60); check(here + "a second paste stays out quietly", await val() === "" && !(await said()).length);
    const q = await p.evaluate(id => { const r = document.getElementById(id).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, box), data = { items: [{ mimeType: "text/plain", data: W[0].join(" ") }], dragOperationsMask: 1 }; for (const type of ["dragEnter", "dragOver", "drop"]) await c.send("Input.dispatchDragEvent", { type, x: q[0], y: q[1], data }); await sleep(60); check(here + "text dropped from outside stays out", await val() === "", await val());
    // half the verse spoken as Android does it, the rest as an iPhone does, then all of it cut and put back
    const half = Math.ceil(W[0].length / 2); await p.focus("#" + box); for (let n = 1; n <= half; n += 3) await ime(W[0].slice(0, n).join(" ")); await put(W[0].slice(0, half).join(" ")); for (const w of W[0].slice(half)) await put(" " + w); await sleep(60); check(here + "the verse spoken goes in", await val() === W[0].join(" "), await val());
    await key("a", ["selectAll"]); await alone(async () => { await key("x", ["cut"]); check(here + "cut", await val() === ""); await key("v", ["paste"]); await sleep(40); }); s = await said(); check(here + "and put back", await val() === W[0].join(" ") && !s.length, JSON.stringify([await val(), s]));
    await press(next[0]); await sleep(200); check(here + "and it passes", await p.evaluate(id => !!document.querySelector("#" + id + " .rv-pass"), box.replace("Input", "Result")));
    await press(next[1]); await sleep(500); await p.waitForSelector("#" + box); await p.focus("#" + box); await p.keyboard.type(W[1].slice(0, 6).join(" ") + " "); check(here + "the next verse typed goes in", await val() === W[1].slice(0, 6).join(" ") + " ", await val()); await said(); await key("v", ["paste"]); await sleep(60); check(here + "and refuses a paste too", await val() === W[1].slice(0, 6).join(" ") + " " && (await said()).length === 1, await val());
    if (box === "rvInput"){ await p.evaluate(() => { const x = [...document.querySelectorAll(".rv-sheet:not(.hidden) .rv-close")].pop(); x.click(); }); await p.waitForFunction(() => !document.documentElement.classList.contains("rv-open") && document.querySelector("#rsToday [data-act=test]"), { timeout: 8000 }); await sleep(600); }
  }
  check(say + "nothing broke on the page", !errs.length, errs.join(" | ")); await ctx.close();
}
const only = process.argv[2];
await Promise.all([honest("en", PHONE, "phone"), stopped("en", PHONE, "phone"), honest("ko", PHONE, "phone"), stopped("ko", DESK, "computer"), study("en", PHONE, "phone"), study("ko", PHONE, "phone"), study("ko", { ...PHONE, width: 320, height: 640 }, "small phone"), study("en", DESK, "computer"), study("ko", DESK, "computer")].map(x => x.catch(e => bad.push("stopped short: " + e.message.slice(0, 300)))));
await b.close(); srv.close(); console.log(bad.length ? bad.map(x => "  ✗ " + x).join("\n") + `\ntyped: ${pass} passed, ${bad.length} failed, FAILED` : `typed: ${pass} checks, typed words go in, pasted ones never do, spoken ones only in reviews and mock tests, passed`); process.exit(bad.length ? 1 : 0);
