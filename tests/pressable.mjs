// tests/pressable.mjs — (the owner, 25 December 2026: "Leave button doesn't need to be
// greyed out if it can still be pressed. greyed out typically means it can't be selected").
// Opens every page in a real browser with the network off, shows every button, link and
// menu row for a moment, and looks at how it is painted, both ways round:
//  1. what can be pressed never has the switched-off look: no see-through button, no grey
//     words or sign on a colourless ground (at least 7 to 1 against what is behind);
//  2. switched off, every one of them looks the same: the one opacity in app.css, --off.
//  3. (v2.308.0) no ordinary word or name is cut in two by the end of a line: beside the
//     friends count, "Bartholomew" read "Barth / olo…" in the top bar of a phone.
//  4. (v2.317.0) the see-through pills of the top bar can be read over whatever lies behind:
//     a game's dark stage in light, plain white in dark. At least 4.5 to 1, resting and with
//     the bent glass; "Return to Session" (there only during a match) had 3.4.
//  5. (v2.360.0) on a phone no sentence stands in a narrow column because something beside it takes
//     the room: Home's invite card kept its two buttons beside the words and left them 60px,
//     fifteen lines of six letters. Home gets two pretend invites, the lobbies their longest notes.
//     The two answers to a question stay side by side: "Cancel" dropped down alone.
//  6. (26 Dec 2026) a round button is as wide as it is high, and what is "hidden" doesn't show (tests/round-kit.mjs).
//  7. (26 Dec 2026) no words and no number are wider than the badge, box or button that holds them (tests/fits-kit.mjs).
//  8. (26 Dec 2026) what goes on to the side says so: a round button, and the next tile looking in (tests/rows-kit.mjs).
// tests/run-all.sh runs it. Needs a browser like tests/center.mjs; says NOT RUN without one.
// (v2.399.0) Its guest has met shells and has today's: the first ones ever bring a pop-up over the page (tests/bell.mjs looks at how they come).
import { ROUND } from "./round-kit.mjs"; import { FITS } from "./fits-kit.mjs"; import { ROWS } from "./rows-kit.mjs"; import { CORNERS } from "./corners-kit.mjs"; import { shapes } from "./shape-kit.mjs"; import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
// Quiet for a reason, each with it:
export const NOT = {
  ".blank, .blank *, .fw, .fw *": "Origin's hidden words and the verse itself",
  "[tabindex='-1']": "not there to be pressed",
  ".sr-only, .skip-link": "for screen readers"
};
export const MIN = 7, OFF = .55;
export const measure = (not, MIN, OFF, reveal, live) => {
  const s = document.createElement("style"); s.textContent = "html *,html *::before,html *::after{ animation:none !important; transition:none !important; }"; if (!live) document.head.append(s);
  const cv = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true }), seen = {};
  const rgb = c => seen[c] || (seen[c] = (() => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#000"; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; })());
  const over = (a, b, k) => { const o = a[3] * (k === undefined ? 1 : k); return [0, 1, 2].map(i => a[i] * o + b[i] * (1 - o)).concat(1); };
  const lum = c => { const f = c.slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }, chroma = c => (Math.max(...c.slice(0, 3)) - Math.min(...c.slice(0, 3))) / 255;
  const paper = rgb(getComputedStyle(document.documentElement).getPropertyValue("--panel").trim() || getComputedStyle(document.body).backgroundColor);
  const ground = e => { const st = []; for (let k = e; k; k = k.parentElement){ const q = getComputedStyle(k); if (q.backgroundImage.includes("gradient")){ const m = q.backgroundImage.match(/rgba?\([^)]+\)/g); if (m){ const cs = m.map(rgb), w = cs.reduce((a, c) => a + c[3], 0) || 1; st.push([0, 1, 2].map(i => cs.reduce((a, c) => a + c[i] * c[3], 0) / w).concat(w / cs.length)); } } else if (q.backgroundImage.includes("url(") && k !== e && !e.closest(".panel,.card,[class*=card]")) return { photo: true, st };
      const c = rgb(q.backgroundColor); st.push(c); if (c[3] > .97) break; } let b = paper; for (const c of st.reverse()) b = over(c, b); return { c: b, st }; };
  const name = e => e.id ? "#" + e.id : e.tagName.toLowerCase() + (e.className && e.className.baseVal === undefined ? "." + String(e.className).trim().split(/\s+/).join(".") : "") + (e.parentElement && e.parentElement.id ? " in #" + e.parentElement.id : "");
  const out = [], off = []; let n = 0;
  const all = [...document.querySelectorAll("button,a[href],summary,select,[role=button],[role=menuitem],[role=menuitemradio],[role=tab],[role=radio],[role=switch],label.check,label.lv3-set")].filter(e => !e.matches(not) && !e.closest("svg"));
  for (const e of all){
    const undo = []; if (reveal) for (let k = e; k && k !== document.body; k = k.parentElement) if (getComputedStyle(k).display === "none" || k.hidden){ undo.push([k, k.getAttribute("style"), k.className, k.hidden]); k.hidden = false; k.classList.remove("hidden", "is-hidden"); if (getComputedStyle(k).display === "none") k.style.setProperty("display", k === e ? "inline-flex" : "block", "important"); }
    const r = e.getBoundingClientRect(), dis = e.disabled || e.getAttribute("aria-disabled") === "true";
    if (r.width > 3 && r.height > 3 && getComputedStyle(e).visibility !== "hidden"){
      if (!dis){ let op = parseFloat(getComputedStyle(e).opacity);
        const parts = []; const walk = k => { for (const c of k.childNodes){ if (c.nodeType === 3 && c.data.trim()) parts.push(k); else if (c.nodeType === 1 && !c.matches("script,style")){ if (c.matches("svg,.tp-ic")) parts.push(c); else if (getComputedStyle(c).display !== "none") walk(c); } } }; walk(e); if (e.matches("select")) parts.push(e);
        if (parts.length){ n++; let best = null; for (const k of parts){ const q = getComputedStyle(k), sign = k.matches("svg,.tp-ic"), g = ground(sign && k !== e ? k.parentElement : k); let o = 1; for (let m = k; m; m = m.parentElement){ o *= parseFloat(getComputedStyle(m).opacity); if (m === e) break; }
            let c = rgb(k.matches("svg") && /^rgb/.test(q.stroke) && q.stroke !== "none" ? q.stroke : q.color); if (k.matches("svg") && q.stroke === "none" && /^rgb/.test(q.fill)) c = rgb(q.fill);
            const v = g.photo ? { faint: chroma(c) < .2 && lum(c) > .06 && lum(c) < .5, C: 0, c } : (x => ({ C: con(x, g.c), faint: con(x, g.c) < MIN && !(lum(x) < .015 || lum(x) > .85) && chroma(c) < .2 && chroma(g.c) < .25, c, g: g.c }))(over(c, g.c, o)); if (!best || (best.faint && !v.faint) || (best.faint === v.faint && v.C > best.C)) best = v; }
          const h = a => "#" + a.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
          if (op < .05){ /* not there yet: shown by its own class */ } else if (op < .85) out.push([name(e), `see-through, opacity ${op}`]); else if (best.faint) out.push([name(e), `grey words or sign ${h(best.c)}${best.g ? " on " + h(best.g) + ", " + best.C.toFixed(1) + " to 1" : " over a picture"}`]); } }
      if (!live && e.matches("button,select") && !e.matches(".wh-bk") /* a book of a chapter that isn't asked for stands in the dark, its shelf doesn't fade */){ const was = e.disabled; e.disabled = true; const o = parseFloat(getComputedStyle(e).opacity); if (o > .05 && Math.abs(o - OFF) > .001) off.push([name(e), `switched off at opacity ${o}, the others at ${OFF}`]); e.disabled = was; } }
    for (const [x, st, c, h] of undo.reverse()){ st === null ? x.removeAttribute("style") : x.setAttribute("style", st); x.className = c; x.hidden = h; } }
  s.remove(); return { n, out, off }; };
export const cut = () => { const out = new Set(), W = document.createTreeWalker(document.body, 4); let n;
  while (n = W.nextNode()){ const e = n.parentElement; if (!e || !n.data.trim() || e.closest("script,style,.sr-only,textarea,code") || !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    let far = false; for (let a = e; a && a !== document.body; a = a.parentElement) if (/inset\(50%\)/.test(getComputedStyle(a).clipPath) || a.clientWidth <= 1 && a.clientHeight <= 1 && getComputedStyle(a).overflow === "hidden") far = true; if (far) continue;      // for a screen reader alone, in a box of one dot
    for (const m of n.data.matchAll(/[A-Za-z0-9'’]+|[가-힣]+/g)){ if (m[0].length < 2 || m[0].length > 14) continue; const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
      if (new Set([...r.getClientRects()].filter(q => q.width > 1).map(q => Math.round(q.top / 6))).size > 1) out.add([e.id ? "#" + e.id : e.tagName.toLowerCase() + " in #" + ((e.closest("[id]") || {}).id || "?"), `"${m[0]}" is cut in two by the end of a line`].join("|")); } }
  return [...out].map(x => x.split("|")); };
// A choice in a frame (.tp-seg): its word stands inside its own pill, with room at both ends, and the frame holds them all
export const tight = () => { const out = []; for (const f of document.querySelectorAll(".tp-seg")){ if (!f.checkVisibility()) continue; const id = f.id ? "#" + f.id : "." + f.className; if (f.scrollWidth > f.clientWidth + 1) out.push([id, `its choices are ${f.scrollWidth - f.clientWidth}px wider than the frame`]);
  for (const e of f.querySelectorAll(":scope > button")){ if (!e.checkVisibility() || !e.textContent.trim()) continue; const g = document.createRange(); g.selectNodeContents(e); const a = g.getBoundingClientRect(), c = e.getBoundingClientRect(), k = Math.min(a.left - c.left, c.right - a.right); if (k < 3) out.push([id, `"${e.textContent.trim()}" has ${k.toFixed(1)}px to the edge of its pill`]); } } return out; };
// Four or more lines in less than half of the row, or three lines of a word or two, while something stands beside them
export const THIN = { ".rd-act *": "the bar after a round shows these one or two at a time; here all are shown at once", ".pp-identity": "a name and the line under it: two texts" };
export const thin = not => { const out = new Map(), blocks = new Set(), W = document.createTreeWalker(document.body, 4), inline = /^(SPAN|B|A|EM|I|STRONG|SMALL|CODE|TIME)$/; let n;
  const show = e => { const u = []; for (let k = e; k && k !== document.body; k = k.parentElement) if (getComputedStyle(k).display === "none" || k.hidden){ u.push([k, k.getAttribute("style"), k.className, k.hidden]); k.hidden = false; k.classList.remove("hidden", "is-hidden"); if (getComputedStyle(k).display === "none") k.style.setProperty("display", inline.test(k.tagName) ? "inline" : k.tagName === "BUTTON" ? "inline-flex" : "block", "important"); } return u; };
  while (n = W.nextNode()){ let e = n.parentElement; if (!n.data.trim() || !e || e.closest("script,style,textarea,svg,.sr-only,noscript,template,select")) continue; while (e.parentElement && inline.test(e.tagName) && !/flex|grid|block/.test(getComputedStyle(e).display)) e = e.parentElement; if (!e.querySelector("button,select,input") && !e.matches(not)) blocks.add(e); }
  for (const e of blocks){ const u = show(e), t = (e.innerText || "").trim().replace(/\s+/g, " "), r = document.createRange(); r.selectNodeContents(e);
    if (t.length > 11 && e.checkVisibility({ checkVisibilityCSS: true })){ const tops = []; for (const x of r.getClientRects()) if (x.width > 2 && x.height > 6 && !tops.some(y => Math.abs(y - x.top) < 9)) tops.push(x.top);
      const lines = tops.length, per = t.length / lines, B = e.getBoundingClientRect(); if (lines >= 3) for (let c = e; c.parentElement && c.parentElement !== document.body; c = c.parentElement){ const p = c.parentElement, R = p.getBoundingClientRect();
        if ([...p.children].some(s => { if (s === c) return false; const S = s.getBoundingClientRect(); return S.width > 8 && S.height > 8 && !/absolute|fixed/.test(getComputedStyle(s).position) && S.top < B.bottom - 4 && S.bottom > B.top + 4 && (S.left >= B.right - 2 || S.right <= B.left + 2); })){
          if ((lines >= 4 && B.width < R.width / 2) || per < (/[가-힣]/.test(t) ? 7 : 11)) out.set(e, [e.id ? "#" + e.id : e.tagName.toLowerCase() + "." + e.className, `"${t.slice(0, 40)}" stands in ${lines} narrow lines, ${Math.round(B.width)} of ${Math.round(R.width)}px`]); break; } if (/panel|card/.test(p.className)) break; } }
    for (const [x, st, c, h] of u.reverse()){ st === null ? x.removeAttribute("style") : x.setAttribute("style", st); x.className = c; x.hidden = h; } }
  for (const e of document.querySelectorAll(".confirm-box")){ const k = [...e.querySelectorAll("button:not([data-host-close])")].slice(-2); if (k.length < 2) continue; const u = show(e); for (const x of e.querySelectorAll("[data-host-close]")){ u.push([x, x.getAttribute("style"), x.className, x.hidden]); x.hidden = false; }   /* the host's other way (host-menu.js) comes after the two, and may take the line below */ for (const s of e.parentElement.children) if (s !== e){ u.push([s, s.getAttribute("style"), s.className, s.hidden]); s.style.setProperty("display", "none", "important"); }   /* the question takes its button's place */
    const top = k.map(b => b.getBoundingClientRect().top); if (Math.abs(top[0] - top[1]) > 9) out.set(e, ["#" + e.id, `the two answers "${k.map(b => b.textContent.trim()).join('" and "')}" don't stand side by side`]); for (const [x, st, c, h] of u.reverse()){ st === null ? x.removeAttribute("style") : x.setAttribute("style", st); x.className = c; x.hidden = h; } }
  return [...out.values()]; };
// what a guest never has, put there with the page's own code: two invites on Home, one from a long name
export const guests = () => { if (typeof renderInvites !== "function" || typeof RRG === "undefined") return 0; const was = [RRG.user, RRG.invites, RRG.sweepDeadInvites]; RRG.user = { uid: "pretend" }; RRG.sweepDeadInvites = null; RRG.invites = { AB2CDE: { from: "Bartholomew the 3rd", game: "fast-victorious" }, FG3HJK: { from: "수아", game: "stamp" } }; renderInvites(); [RRG.user, , RRG.sweepDeadInvites] = was; return document.querySelectorAll(".invite-card").length; };
export const glass = () => { const slot = document.getElementById("tbSessionSlot"), H = document.documentElement, out = []; if (slot) slot.innerHTML = '<a class="tb-session" href="stamp.html">Return to Session</a>';
  const st = document.createElement("style"); st.textContent = "html *{ transition:none !important; animation:none !important; }"; document.head.append(st);
  const rgb = c => { const n = (c.match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number); return /^color\(srgb/.test(c) ? n.map((x, i) => i < 3 ? x * 255 : x) : n; }, lum = c => { const f = c.slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; }, behind = H.dataset.theme === "dark" ? [255, 255, 255] : [27, 38, 56], was = H.classList.contains("lg-on");
  for (const lg of [false, true]){ H.classList.toggle("lg-on", lg); for (const e of document.querySelectorAll(".tb-session, .tb-chip, .tb-friends" /* the friends online: white on pale blue on one page until 2 Jan 2027, because only the two others were asked */)){ if (!e.checkVisibility()) continue; const q = getComputedStyle(e), c = rgb(q.color), g = rgb(q.backgroundColor), k = g[3] === undefined ? 1 : g[3], x = lum(c), y = lum([0, 1, 2].map(i => g[i] * k + behind[i] * (1 - k))), C = (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
    if (C < 4.5) out.push(["a." + e.classList[0], `words hard to read over what may lie behind${lg ? ", bent glass" : ""}, ${C.toFixed(1)} to 1`]); } }
  H.classList.toggle("lg-on", was); st.remove(); if (slot) slot.innerHTML = ""; return out; };
if (path.resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)){
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("pressable: NOT RUN, no browser here. After a change to a button's colour, run this where there is one."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const jobs = [], bad = new Map(); let n = 0, failed = 0, looked = 0;
for (const f of fs.readdirSync(root).filter(f => f.endsWith(".html") && !/^showdown|404/.test(f))) for (const v of [[390, 844, "en", "light"], [390, 844, "ko", "dark"], [1440, 900, "en", "dark"], [1440, 900, "ko", "light"]]) jobs.push([f, ...v]);
await Promise.all([0, 1, 2, 3].map(async () => { let j; while (j = jobs.shift()) try { const [f, w, h, lang, theme] = j, ctx = await b.createBrowserContext(), p = await ctx.newPage(); await p.setViewport({ width: w, height: h, isMobile: w < 800, hasTouch: w < 800 });
  await p.evaluateOnNewDocument((l, t, first) => { localStorage.setItem("tp_lang", l); localStorage.setItem("tp_theme", t); if (!first) localStorage.getItem("tp_house_guest") || localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })), localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Bartholomew", avatarId: "dolphin", description: "" })); }, lang, theme, f === "index.html");
  await p.goto(base + "/" + f, { waitUntil: "load" }); await new Promise(r => setTimeout(r, 1500));
  await p.evaluate(() => { const c = document.getElementById("profileChipBtn"); if (c) c.click(); }); await new Promise(r => setTimeout(r, 500));
  for (const [e, why] of await p.evaluate(() => { const c = document.getElementById("profileChipBtn"); if (c && !document.querySelector(".tb-friends")){ const f = document.createElement("button"); f.className = "tb-friends"; f.innerHTML = '<span style="width:30px;height:30px"></span><span>12</span>'; c.before(f); } }).then(() => p.evaluate(cut))) bad.set(e + why, `${f} ${w}px ${lang} ${theme}: ${e}: ${why}`);
  for (const why of await p.evaluate(ROUND)) bad.set("round " + f + why, `${f} ${w}px ${lang} ${theme}: ${why}`);
  for (const why of await p.evaluate(ROWS)) bad.set("rows " + f + why, `${f} ${w}px ${lang} ${theme}: ${why}`);
  for (const why of await p.evaluate(CORNERS)) bad.set("corner " + f + why, `${f} ${w}px ${lang} ${theme}: two layers on each other aren't round alike: ${why}`);
  for (const why of await shapes(p)) bad.set("shape " + f + why, `${f} ${w}px ${lang} ${theme}: ${why}`);
  for (const why of await p.evaluate(FITS)) bad.set("fits " + f + why, `${f} ${w}px ${lang} ${theme}: too wide: ${why}`);
  for (const [e, why] of await p.evaluate(glass)) bad.set(e + why.replace(/[\d.]+ to 1/, ""), `${f} ${w}px ${lang} ${theme}: ${e}: ${why}`);
  for (const [e, why] of await p.evaluate(tight)) bad.set("tight " + f + e + why.slice(0, 12), `${f} ${w}px ${lang}: ${e}: ${why}`);
  if (w < 800){ const got = await p.evaluate(guests); if (f === "home.html" && got !== 2) bad.set("home invites", "home.html: the two pretend invites aren't there, so nobody looks at the invite card");
    await p.evaluate(() => { const e = document.getElementById("impCountNote"); if (e) e.textContent = RRG.t("imp.countNeed", { min: 7, n: 6 }); });
    for (const W of [w, 360, 344, 320]){ await p.setViewport({ width: W, height: h, isMobile: true, hasTouch: true }); await new Promise(r => setTimeout(r, 250)); for (const [e, why] of await p.evaluate(tight)) bad.set("tight " + f + e + why.slice(0, 12), `${f} ${W}px ${lang}: ${e}: ${why}`); if (W === 360 || W === 320) continue; looked++; for (const [e, why] of await p.evaluate(thin, Object.keys(THIN).join())) bad.set("thin " + f + e + why.slice(0, 20), `${f} ${W}px ${lang}: ${e}: ${why}`); } await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true }); }
  const m = await p.evaluate(measure, Object.keys(NOT).join(), MIN, OFF, true); n += m.n; for (const [e, why] of m.out.concat(m.off)) bad.set(e + why.replace(/[\d.]+ to 1/, ""), `${f} ${w}px ${lang} ${theme}: ${e}: ${why}`); await ctx.close(); } catch (e){ failed++; console.log("  ✗ " + j.join(" ") + ": " + e.message.slice(0, 140)); } }));
await b.close(); srv.close(); for (const l of [...bad.values()].sort()) console.log("  ✗ " + l);
const few = n < 800; if (few) console.log("  ✗ only " + n + " looked at: the check itself isn't looking any more");
console.log(bad.size || failed || few ? `pressable: ${bad.size} look switched off, differ, are cut in two or squeezed, ${failed} pages not opened, FAILED` : `pressable: ${n} buttons and links, none looks switched off, no word cut in two, ${looked} phone views without a narrow column, passed`); process.exit(bad.size || failed || few ? 1 : 0);
}
