// tests/study.mjs — friends studying Origin together, as they see it (study-room.js, study-origin.js; v2.601.0).
// The owner, 23 and 27 Dec 2026: friends study Origin together, "seeing each other's cursors and where they hide/reveal
// words", and "allow to toggle seeing friend cursors (it also hides them from friends if disabled)".
// Opens Origin as two people with the network off, one in English on a computer, one in Korean on a phone. Fails when
// somebody alone loads any of it; when a cursor stands on another word for the other person; when a friend's tap changes
// my page or my progress; when the switch hides only one way, or doesn't bring both back; when the host's going leaves the
// room without one; when something sticks out of the window, is too small to press or is cut, from 320 px on.
//   node tests/study.mjs [folder for pictures]   Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), out = process.argv[2];
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("study: NOT RUN, no browser here. After a change to studying together, open Origin on two devices, share a room and turn the cursors off and on."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0;
const check = (n, ok, x = "") => { if (ok) pass++; else bad.push(n + (x ? ": " + (typeof x === "string" ? x : JSON.stringify(x)) : "")); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const pages = [], until = (p, f, ms, ...a) => p.waitForFunction(f, { timeout: ms || 9000, polling: 60 }, ...a).then(() => true, () => false);
/* two people have two browsers: the pretend database's line between pages goes through here */
async function person(o, at){
  const ctx = await b.createBrowserContext(), p = await ctx.newPage(); p.errs = []; p.asked = []; await p.setViewport(o.view); p.on("pageerror", e => p.errs.push(e.message.slice(0, 200)));
  await p.setRequestInterception(true); p.on("request", q => { p.asked.push(q.url()); /gstatic\.com\/firebasejs/.test(q.url()) ? q.respond({ status: 200, contentType: "text/javascript", body: "" }) : q.continue(); });
  await p.exposeFunction("__line", d => { pages.forEach(x => { if (x !== p && !x.isClosed()) x.evaluate(d => window.__hear && __hear(d), d).catch(() => {}); }); });
  await p.evaluateOnNewDocument(o => { window.__tpShared = true; window.__tpUid = o.uid; const BC = window.BroadcastChannel;
    window.BroadcastChannel = function(n){ if (n !== "pretend") return new BC(n); const me = this; window.__hear = d => { if (me.onmessage) me.onmessage({ data: d }); }; this.postMessage = d => { __line(d); }; };
    try { localStorage.setItem("tp_lang", o.lang); localStorage.setItem("tp_theme", o.theme || "light"); localStorage.setItem("tp_house_guest", JSON.stringify({ shells: 40, log: [] })); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: o.name, avatarId: o.face, description: "" })); } catch(e){} }, { ...o, view: 0 });
  await p.evaluateOnNewDocument(pretendFirebase); pages.push(p); await p.goto(base + (at || "/origin.html"), { waitUntil: "load" });
  await p.evaluate(() => { const go = () => { if (!window.TPSeat || TPSeat.__t) return; TPSeat.__t = 1; TPSeat.look = (at, m, v) => { const ref = firebase.database().ref(at); return m === "DELETE" ? ref.remove().then(() => null) : m === "PATCH" ? ref.update(v).then(() => v) : m === "PUT" ? ref.set(v).then(() => v) : ref.once("value").then(s => s.val()); }; }; go(); setInterval(go, 30); });
  return p;
}
const tap = (p, q) => p.evaluate(q => { const e = [...document.querySelectorAll(q)].find(e => e.getClientRects().length && !e.disabled); if (e) e.click(); return !!e; }, q);
const inside = p => until(p, () => window.TPStudy && !!TPStudy.room(), 15000), who = p => p.evaluate(() => TPStudy.people().map(x => x.name + (x.isHost ? "*" : "")).join(" "));
const point = (p, k) => p.evaluate(k => { const m = k.split("-"), e = [...document.querySelectorAll('#panel-0 .blank[data-v="' + m[0] + '"]')].find(e => e.dataset.words ? e.dataset.words.split(",").includes(k) : e.dataset.w === m[1]); e.scrollIntoView({ block: "center" }); const i = e.dataset.words ? e.dataset.words.split(",").indexOf(k) : 0, n = e.dataset.words ? e.dataset.words.split(",").length : 1, r = e.getClientRects()[0]; e.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", clientX: r.left + r.width * (i + .5) / n, clientY: r.top + r.height / 2 })); }, k);
/* the word under the tip of the friend's cursor */
const under = p => p.evaluate(() => { const c = document.querySelector(".lv-cur:not(.lv-new)"); if (!c) return ""; const r = c.getBoundingClientRect(), e = document.elementsFromPoint(r.left + 2, r.top + 2).map(e => e.closest && e.closest(".blank")).find(Boolean); return e ? e.dataset.v : "none " + Math.round(r.left) + " " + Math.round(r.top); });
const mine = p => p.evaluate(() => [...document.querySelectorAll("#panel-0 .blank")].map(e => e.className.replace(/\s+/g, " ")).join("|") + JSON.stringify(Object.keys(localStorage).filter(k => /thirteen/i.test(k)).map(k => localStorage[k])));

const A = await person({ uid: "pretend00000000000000guestA", name: "Bartholomew Lee", face: "turtle", lang: "en", view: { width: 1366, height: 768 } });
check("alone: the way in is there", await until(A, () => { const e = document.getElementById("studyOpen"); return e && !e.hidden && e.getClientRects().length > 0; }));
await sleep(500); check("alone: nothing of the room is fetched", !A.asked.some(u => /study-|live\.|host-menu|still-here/.test(u)), A.asked.filter(u => /study-/.test(u)));
await tap(A, "#studyOpen"); check("the window opens", await until(A, () => window.TPStudy && TPStudy.isOpen())); await tap(A, '[data-st="make"]'); check("a room", await inside(A));
const code = await A.evaluate(() => TPStudy.code()); await A.evaluate(() => TPStudy.close());
const B = await person({ uid: "pretend00000000000000guestB", name: "하늘소리", face: "koala", lang: "ko", view: { width: 390, height: 844, isMobile: true, hasTouch: true } }, "/origin.html?code=" + code);
check("a friend comes in by the link", await inside(B)); check("both know both", await until(A, () => TPStudy.people().length === 2) && await who(A) === "Bartholomew Lee* 하늘소리", await who(A));

/* cursors stand on the same words, in two languages and two sizes */
await point(A, "2-1"); check("my cursor is on my friend's page", await until(B, () => document.querySelector(".lv-cur:not(.lv-new)"))); await point(B, "2-1"); await sleep(700); check("on the same verse there", await under(B) === "2", await under(B)); check("and theirs on mine", await under(A) === "2", await under(A));
if (out){ await A.screenshot({ path: path.join(out, "study-a.png") }); await B.screenshot({ path: path.join(out, "study-b.png") }); }

/* a friend's tap is theirs */
const was = await mine(B); await A.evaluate(() => { const e = document.querySelectorAll("#panel-0 .blank"); e[1].click(); e[4].click(); }); await sleep(900); check("a friend's tap leaves my page and my progress as they were", await mine(B) === was);

/* the switch: off for both, on for both */
await tap(B, ".st-cur"); check("off: theirs goes from my page", await until(B, () => !document.querySelector(".lv-cur:not(.lv-out)"), 3000)); check("off: mine goes from theirs", await until(A, () => !document.querySelector(".lv-cur:not(.lv-out)"), 3000));
await point(B, "2-3"); await point(A, "2-3"); await sleep(900); check("off stays off, whoever moves", !(await A.evaluate(() => !!document.querySelector(".lv-cur"))) && !(await B.evaluate(() => !!document.querySelector(".lv-cur"))));
await tap(A, ".st-who"); check("the others read that it is off", await until(A, () => /cursor off/.test(document.getElementById("studySheet").textContent), 2000)); await A.evaluate(() => TPStudy.close());
check("kept on the device", await B.evaluate(() => localStorage.getItem("tp_study_cursors")) === "off"); await tap(B, ".st-cur"); check("on again: theirs is back", await until(B, () => !!document.querySelector(".lv-cur"), 4000));
await point(B, "2-2"); check("and mine for them", await until(A, () => !!document.querySelector(".lv-cur"), 4000));

/* everything whole, from the smallest window on */
for (const [w, h] of [[320, 454], [344, 882], [390, 844], [844, 390], [1366, 768]]) for (const p of [A, B]){
  await p.setViewport({ width: w, height: h }); await p.bringToFront(); await p.evaluate(() => TPStudy.open()); await sleep(260);
  for (const v of ["room", "leave"]){
    if (v === "leave"){ await tap(p, '#studySheet [data-st="leave"]'); await sleep(80); }
    const no = await p.evaluate(() => { const low = innerHeight <= 480, sheet = document.getElementById("studySheet"); if (low) sheet.scrollTop = 1e5;   /* in a low window the whole of it scrolls (host-menu.css) */
      const c = sheet.querySelector(".hm-card"), r = c.getBoundingClientRect(), o = []; if (r.left < 0 || r.right > innerWidth + .5 || !low && r.top < 0 || r.bottom > innerHeight + .5) o.push("the window sticks out"); c.querySelectorAll("button, b, small, span, p, h2, h3").forEach(e => { const q = e.getBoundingClientRect(); if (!q.width) return; const s = e.textContent.trim().slice(0, 24); if (q.left < r.left - .5 || q.right > r.right + .5) o.push("sticks out: " + s); if (e.matches("button") && (q.height < 35.5 || q.width < 35.5)) o.push("small: " + s); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== "inline") o.push("cut: " + s); }); const g = c.querySelector(".hm-foot").getBoundingClientRect(); if (g.bottom > innerHeight + .5) o.push("the buttons below are out of reach"); return [...new Set(o)]; });
    check("whole at " + w + " x " + h + ", " + v + " " + (p === A ? "English" : "Korean"), !no.length, no);
  }
  await p.evaluate(() => TPStudy.close());
  const no = await p.evaluate(() => { const d = document.getElementById("studyDock").getBoundingClientRect(), o = [], hit = (e, n) => { if (!e || e.hidden || !e.getClientRects().length) return; const q = e.getBoundingClientRect(); if (d.left < q.right && q.left < d.right && d.top < q.bottom && q.top < d.bottom) o.push("over " + n); }; if (d.left < 0 || d.bottom > innerHeight) o.push("out of the window"); hit(document.getElementById("floatCluster"), "the text size"); hit(document.getElementById("revealPad"), "the arrows"); return o; });
  check("the dock is clear at " + w + " x " + h, !no.length, no);
}

/* the host goes: the friend who stays is host; the last one out closes the door */
await A.evaluate(() => TPStudy.leave()); check("the host leaves: the friend is host", await until(B, () => TPStudy.isHost() && TPStudy.people().length === 1), await who(B)); check("and whoever left studies on", await A.evaluate(() => !TPStudy.room() && document.getElementById("studyDock").hidden && !!document.querySelector("#panel-0 .blank")));
await B.evaluate(() => TPStudy.leave()); await sleep(200); check("the last one out: the room is gone", await B.evaluate(c => !((__tree.rooms || {})[c]), code));
check("nothing broke", !A.errs.length && !B.errs.length, [...new Set([...A.errs, ...B.errs])].join(" | "));
await b.close(); srv.close();
bad.forEach(x => console.log("FAIL  " + x)); console.log((bad.length ? "FAIL" : "PASS") + "  study: " + pass + " passed, " + bad.length + " failed"); process.exit(bad.length ? 1 : 0);
