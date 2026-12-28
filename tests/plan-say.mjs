// tests/plan-say.mjs (v2.651.0): the study plan's box for plain words, played in a real browser with the network off, as a guest. What is
// typed fills the fields below while somebody types, and the typing isn't disturbed; a question has its choices; what was set by hand
// stays, and one press gives it back; an emptied box brings everything back; nothing is saved before Save, and what was typed is kept
// nowhere. The sentences themselves: tests/check-v2-plan-words.js. tests/run-all.sh runs this.
//   node tests/plan-say.mjs     OUT=dir keeps pictures.   Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), only = process.argv[2], OUT = process.env.OUT;
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("plan-say: NOT RUN, no browser here. After a change to the study plan's window, type a plan into its box."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let good = 0;
const check = (n, ok, x) => { if (ok) good++; else bad.push(n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 400))); };
const srv = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split("?")[0]));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
await new Promise(f => srv.listen(0, "127.0.0.1", f));
const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });

const NOW = Date.parse("2027-01-12T10:00:00+11:00");   // a Tuesday morning, the same on every run
// the window as it stands: every field, the lines under the box, where the typing is
const seen = p => p.evaluate(() => { const q = s => document.querySelector(s), on = a => [...document.querySelectorAll("[data-" + a + "].on")].map(x => x.getAttribute("data-" + a)).sort().join("");
  return { pass: q("#edVp").innerText.replace(/\s+/g, " "), end: q("#edEnd").value, min: +q("#edMin").value, wd: on("wd"), mock: on("mock"), n: +q("#edMockN").value, nShown: !q("#edMockW").classList.contains("hidden"), tr: on("tr"),
    now: q("#edSayNow").innerText.replace(/\s+/g, " ").trim(), asks: document.querySelectorAll(".rs-say-q").length, save: !q("#edSave").disabled, focus: document.activeElement.id, text: q("#edSay").value, plan: q("#edPlan").innerText.replace(/\s+/g, " "),
    tough: q("#edTough").innerText.replace(/\s+/g, " ").trim(), wide: Math.max(document.documentElement.scrollWidth - innerWidth, q("#rsSheet").scrollWidth - q("#rsSheet").clientWidth) }; });
const write = async (p, text, wait = 1700) => { await p.focus("#edSay"); await p.keyboard.type(text, { delay: 8 }); await sleep(wait); };
const clear = p => p.evaluate(() => { const t = document.querySelector("#edSay"); t.focus(); t.select(); }).then(() => p.keyboard.press("Backspace"));
const press = async (p, s, text) => { const r = await p.evaluate((s, t) => { const e = [...document.querySelectorAll(s)].filter(x => !t || x.innerText.trim() === t)[0]; if (!e) return false; e.scrollIntoView({ block: "center" }); e.click(); return true; }, s, text); if (!r) throw new Error("nothing to press: " + s + " " + (text || "")); await sleep(250); };
const shot = async (p, n) => { if (OUT){ await p.evaluate(() => document.querySelector("#rsSheet").scrollTo(0, 0)); await sleep(150); await p.screenshot({ path: path.join(OUT, n + ".png") }); } };
const scene = async (name, w, h, lang, theme, play, plan, none) => {
  if (only && !name.includes(only)) return;
  const c = await b.createBrowserContext(), t = `${name} (${w} ${lang} ${theme}): `;
  try {
    const p = await c.newPage(), out = [], errs = [];
    p.on("request", r => { if (/^(data|blob):|^https:\/\/fonts\./.test(r.url())) return; if (!r.url().startsWith(base)) out.push(r.url()); else if (r.method() !== "GET") out.push(r.method() + r.url()); }); p.on("pageerror", e => errs.push(String(e.stack || e).slice(0, 300)));
    await p.setViewport({ width: w, height: h, deviceScaleFactor: OUT ? 2 : 1, isMobile: w < 900, hasTouch: w < 900 });
    const s = await p.createCDPSession(); if (none){ await s.send("Network.enable"); await s.send("Network.setBlockedURLs", { urls: ["*plan-words.js*"] }); } await s.send("Emulation.setTimezoneOverride", { timezoneId: "Australia/Sydney" });
    await p.evaluateOnNewDocument((lang, theme, plan, NOW) => {
      const D0 = Date, by = NOW - D0.now(); window.Date = class extends D0 { constructor(...a){ a.length ? super(...a) : super(D0.now() + by); } static now(){ return D0.now() + by; } };
      localStorage.setItem("tp_theme", theme); if (!localStorage.getItem("tp_lang")) localStorage.setItem("tp_lang", lang); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "dolphin", description: "" }));
      if (plan && !localStorage.getItem("__p")){ localStorage.setItem("__p", "1"); localStorage.setItem("rrgGuestGoals", JSON.stringify({ v: 1, g: { [plan.id]: plan } })); } }, lang, theme, plan || null, NOW);
    await p.goto(base + "/review.html" + (plan ? "#edit" : "#new"), { waitUntil: "load" }); await p.waitForSelector(none ? "#edSave" : "#edSay", { timeout: 15000 }); await sleep(400);
    out.length = 0;
    await play(p, t);
    const a = await p.evaluate(() => document.querySelector("#edSay") ? 1 : 0); if (a) check(t + "nothing runs out at the side", (await seen(p)).wide <= 0, (await seen(p)).wide);
    check(t + "nothing is asked for from anywhere", !out.length, out); check(t + "no error", !errs.length, errs);
  } catch (e){ check(t + "went through", false, String(e.stack || e)); } finally { await c.close(); }
};
const goal = p => p.evaluate(() => Object.values((JSON.parse(localStorage.getItem("rrgGuestGoals") || "{}")).g || {})[0] || null);
const kept = (p, w) => p.evaluate(w => Object.keys(localStorage).concat(Object.keys(sessionStorage)).filter(k => ((localStorage.getItem(k) || "") + (sessionStorage.getItem(k) || "")).includes(w)), w);

await Promise.all([
  scene("the example", 390, 780, "en", "light", async (p, t) => {
    const was = await seen(p); check(t + "opens as ever, the box is empty", was.end === "2027-02-11" && was.min === 15 && !was.text && !was.now && was.focus !== "edSay", was);
    const ex = (await p.$eval("#edSayEx", e => e.innerText)).replace(/^For example: /, ""); await write(p, ex); const a = await seen(p); await shot(p, "en-390");
    check(t + "every field says what was typed", /Revelation 1.3 /.test(a.pass) && a.end === "2027-03-28" && a.min === 20 && a.wd === "123456" && a.mock === "7", a);
    check(t + "one line says it back, nothing is asked", a.now === "Revelation 1–3 · by Sun, 28 Mar · every day but Sunday · 20 minutes a day" && !a.asks, a.now);
    check(t + "the typing goes on in the box", a.focus === "edSay" && a.text === ex); check(t + "nothing is saved yet", !(await goal(p)));
    await press(p, "#edSave"); await sleep(500); const g = await goal(p); check(t + "Save saves just that", g && g.c1 === 1 && g.v1 === 1 && g.c2 === 3 && g.v2 === 22 && g.min === 20 && g.wd === "123456" && g.mock === 7, g);
    check(t + "what was typed is kept nowhere", !(await kept(p, "minutes a day")).length, await kept(p, "minutes a day")); }),
  scene("questions", 344, 760, "en", "dark", async (p, t) => {
    await write(p, "chapters 1 and 5 by 3/4, 20 to 30 minutes a day in the ESV"); let a = await seen(p); await shot(p, "en-questions-344");
    check(t + "four things are asked, none is guessed", a.asks === 4 && a.end === "2027-02-11" && a.min === 15 && a.tr === "niv2011" && /Revelation 1 /.test(a.pass) && a.save, a);
    await press(p, "[data-say]", "Revelation 1–5"); await press(p, "[data-say]", "Sat, 3 Apr"); await press(p, "[data-say]", "30 minutes"); await press(p, "[data-say]", "NIV 1984"); await sleep(500); a = await seen(p);
    check(t + "each press fills its field and the question goes", !a.asks && a.end === "2027-04-03" && a.min === 30 && a.tr === "niv1984" && /1.5/.test(a.pass), a);
    await write(p, ", weekends only"); a = await seen(p); check(t + "writing on keeps what was chosen", !a.asks && a.wd === "06" && a.end === "2027-04-03" && a.min === 30 && a.tr === "niv1984", a); }),
  scene("set by hand", 1280, 800, "en", "light", async (p, t) => {
    await write(p, "chapter 4, 20 minutes a day, by 14 March"); await p.select("#edMin", "45"); await press(p, '[data-wd="0"]'); let a = await seen(p); check(t + "the field says 45, and so do the lines", a.min === 45 && /You picked 45 minutes below/.test(a.now) && !/20 minutes a day/.test(a.now), a);
    await write(p, " and mock tests 3 days before"); a = await seen(p); check(t + "writing on doesn't move what was set by hand", a.min === 45 && a.wd === "123456" && a.mock === "3" && a.end === "2027-03-14", a);
    await press(p, '[data-use="min"]'); a = await seen(p); check(t + "one press takes the sentence's again", a.min === 20 && a.wd === "123456" && !/You picked 45/.test(a.now), a);
    await clear(p); await sleep(1600); a = await seen(p); check(t + "an emptied box brings back what stood there, but for the days set by hand", /Revelation 1 /.test(a.pass) && a.end === "2027-02-11" && a.min === 15 && a.mock === "7" && a.wd === "123456" && !a.now, a);
    await write(p, "the weather is lovely today"); a = await seen(p); check(t + "something else is told kindly and changes nothing", /There is no passage/.test(a.now) && a.end === "2027-02-11" && a.save, a);
    await clear(p); await write(p, "by 14 March", 60); await p.keyboard.press("Enter"); await sleep(120); a = await seen(p); check(t + "Enter reads it at once and makes no new line", a.end === "2027-03-14" && a.text === "by 14 March" && /No passage in there yet/.test(a.now), a);
    await p.evaluate(() => { const e = document.querySelector("#edEnd"); e.value = "2027-05-01"; e.dispatchEvent(new Event("change")); }); a = await seen(p); check(t + "a date set by hand wins over the sentence", a.end === "2027-05-01" && /You picked Sat, 1 May below/.test(a.now), a); }),
  scene("Korean", 320, 640, "ko", "light", async (p, t) => {
    await write(p, "2장이랑 3장 3월 말까지, 평일에 하루 25분, 모의시험은 5일 전부터"); let a = await seen(p); await shot(p, "ko-320");
    check(t + "every field, with minutes and days before of its own", /2.3장/.test(a.pass) && a.end === "2027-03-31" && a.min === 25 && a.wd === "12345" && a.mock === "c" && a.n === 5 && a.nShown, a);
    check(t + "said back in Korean", a.now === "계시록 2–3장 · 3월 31일 (수)까지 · 평일 · 하루 25분 · 모의시험은 5일 전부터", a.now); await press(p, "#edSave"); await sleep(500); const g = await goal(p); check(t + "saved as said", g && g.min === 25 && g.mock === 5 && g.c1 === 2 && g.wd === "12345", g); }),
  scene("version", 673, 820, "ko", "dark", async (p, t) => {
    await write(p, "계시록 12장 NIV 2011로 부활절까지"); await sleep(500); let a = await seen(p); await shot(p, "ko-fold"); check(t + "the version is switched under the open window, the typing stays", a.tr === "niv2011" && /12장/.test(a.pass) && a.focus === "edSay" && a.end === "2027-03-28", a);
    await p.evaluate(() => { const s = document.querySelector("#edSay"); s.blur(); RRG.setLang ? RRG.setLang("en") : TPI18n.setLang("en"); }); await sleep(700); a = await seen(p); check(t + "another language keeps what was typed and says it again", /계시록 12장/.test(a.text) && /Revelation 12 /.test(a.now), a); }),
  scene("no reader", 390, 780, "en", "light", async (p, t) => {
    check(t + "the plan's window is there without the box, and saves", await p.evaluate(() => !document.querySelector("#edSay") && !!document.querySelector("#edEnd") && !document.querySelector("#edSave").disabled)); await press(p, "#edSave"); await sleep(500); check(t + "saved", !!(await goal(p))); }, null, true),
  scene("tough", 900, 700, "en", "light", async (p, t) => {
    await write(p, "all of Revelation by 14 February, 10 minutes a day"); let a = await seen(p); await shot(p, "en-tough"); check(t + "a plan that is too much says so, like one set by hand", /very tough/.test(a.tough) && /10 minutes a day/.test(a.tough) && a.save, a);
    await press(p, '[data-ease="End"]'); let c = await seen(p); check(t + "a way out moves the field, the box above says that it was picked below", c.end > a.end && /You picked .* below, so that stays/.test(c.now) && /fits now/.test(c.tough), c);
    await press(p, "#edUndo"); c = await seen(p); check(t + "Undo gives the date back to the sentence", c.end === a.end && !/You picked/.test(c.now), c); }),
  scene("a plan already there", 390, 780, "en", "light", async (p, t) => {
    let a = await seen(p); check(t + "opens with the plan's own fields", a.end === "2027-04-10" && a.min === 30 && a.wd === "135", a); await write(p, "make it 45 minutes a day"); a = await seen(p);
    check(t + "only what was said moves", a.min === 45 && a.end === "2027-04-10" && a.wd === "135" && /Revelation 2/.test(a.pass) && a.mock === "14" && !/yet, so/.test(a.now), a); await press(p, "#edSave"); await sleep(500); const g = await goal(p); check(t + "the same plan, changed", g && g.id === "gAbc12345" && g.min === 45 && g.end === 20918, g); },
    { v: 1, id: "gAbc12345", c1: 2, v1: 1, c2: 2, v2: 29, vc: "29", tr: "niv2011", end: 20918, mock: 14, wd: "135", min: 30, pace: 1, made: 20820, at: NOW - 5e8, tests: "", done: 0 })
]);
bad.forEach(x => console.log("FAIL  " + x));
console.log(`plan-say: ${good} passed, ${bad.length} failed`);
await b.close(); srv.close(); process.exit(bad.length ? 1 : 0);
