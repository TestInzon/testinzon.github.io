// tests/way-back.mjs · the way back to the page somebody came from (way-back.js), played in a real browser with the network off and a pretend Firebase.
// Every way from Reviews into a game: Home's card, Your verses, the study plan, the verse list; words missed in Stamp, places to find again. Fails when the
// game doesn't name the page, on its set-up, in its results or in the question before leaving; when it leads somewhere else, or the verse isn't in view and up
// to date; when a refresh or another round loses it; when the phone's back button then leads into the finished game; or when it is still there the next time
// somebody opens the game from Home.   node tests/way-back.mjs [part]   Needs a browser, as tests/center.mjs does. OUT=dir keeps pictures.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), OUT = process.env.OUT;
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("way-back: NOT RUN, no browser here. After a change to way-back.js go from the verse list into each game, play, and come back."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : ": " + JSON.stringify(x).slice(0, 300))); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 120000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });

// a guest with six verses learned, a plan for chapter 1 and 2, and two places to find again today
const seed = (lang, one) => { try {
  if (localStorage.t_seed) return; localStorage.t_seed = 1; const d = new Date(), t = Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5), tr = lang === "ko" ? "korean" : "niv2011", r = {};
  for (let v = 1; v <= 6; v++) r["1:" + v] = { b: 1, d: t + 2, n: false, l: 0, t: 0, tr, h: "" };
  const put = (k, v) => localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); put("tp_lang", lang); put("tp_tips", "off"); if (one) put("tp_one", "1");
  put("rrgGuestProfile", { name: "Grace", avatarId: "turtle", description: "" }); put("tp_house_guest", { shells: 5, born: Date.now(), told: 1 }); put("rrgGuestReview", { v: 1, r }); put("rrgGuestWhere", { v: 1, r: { "3:20": "1." + (t - 1) + ".0.3", "5:9": "1." + (t - 1) + ".0.3" } });
  put("rrgGuestGoals", { v: 1, g: { a: { v: 1, id: "a", c1: 1, v1: 1, c2: 2, v2: 29, vc: "20,29", tr, end: t + 30, mock: 7, wd: "0123456", min: 15, made: t, at: Date.now(), tests: "", done: 0 } } });
} catch (e){} };
const play = upto => { clearInterval(window.__go); if (typeof stPlay !== "undefined"){ window.__go = setInterval(() => { if (!stPlay || stPlay.finished || stPlay.over || (upto && stPlay.words >= upto)) return clearInterval(window.__go); const x = stExpected(), c = x && [...document.querySelectorAll("#stBank [data-chip]")].find(c => !c.disabled && c.dataset.norm === x.norm); if (c) c.click(); }, 50); return; }
  const i = document.getElementById("typeInput"), w = getPassage().tokens.map(t => t.raw); let n = 0; window.__go = setInterval(() => { if (!sdReciting() || n >= (upto || w.length)) return clearInterval(window.__go); n++; i.value = w.slice(0, n).join(" ") + (n < w.length ? " " : ""); i.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: "x" })); }, 25); };

async function person(say, { lang = "en", w = 390, h = 844, one = false } = {}){
  const ctx = await b.createBrowserContext(), p = await ctx.newPage(), errs = [], phone = w < 900; await p.setViewport({ width: w, height: h, isMobile: phone, hasTouch: phone });
  // the browser itself, on a slow computer: the next page came before its soft change did, or another one was asked for meanwhile, so it is simply shown; no script of ours has that in its hands
  p.setDefaultNavigationTimeout(90000); p.on("pageerror", e => { if (!/^(\w+Error: )?Transition was (aborted because of invalid state\. Page already revealed|skipped\. Navigation aborted)$/.test(e.message)) errs.push(e.message.slice(0, 200)); }); await p.evaluateOnNewDocument(pretendFirebase); await p.evaluateOnNewDocument(seed, lang, one);
  // in the one app the page is in a frame: whatever is asked, is asked there
  const F = async () => { if (!one) return p.mainFrame(); await p.waitForFunction(() => window.TPOne && TPOne.now() && TPOne.now().ready && !TPOne.moving(), { timeout: 15000 }); return (await (await p.evaluateHandle(() => TPOne.now().f)).asElement()).contentFrame(); };
  const me = { p, errs, ev: async (f, ...a) => { for (let i = 0; ; i++) try { return await (await F()).evaluate(f, ...a); } catch (e){ if (i > 20 || !/context|detached|frame/i.test(e.message)) throw e; await sleep(150); } },
    on: async (n, f, ...a) => { const end = Date.now() + 40000; for (;;){ let ok = false; try { ok = await (await F()).evaluate(f, ...a); } catch (e){} if (ok){ if (n) check(say + n, true); return true; } if (Date.now() > end){ check(say + (n || "waits for " + String(f).slice(0, 90)), false, await p.evaluate(() => location.pathname + location.search + location.hash + " " + ((document.getElementById("stageRoot") || {}).dataset || {}).stage).catch(() => "")); return false; } await sleep(60); } },
    click: q => me.ev(q => { const e = document.querySelector(q); if (!e) throw new Error("no " + q); e.click(); }, q), at: () => p.evaluate(() => location.pathname + location.search + location.hash),
    go: async u => { await p.goto(base + u, { waitUntil: "load", timeout: 90000 }); await me.on("", () => document.readyState === "complete" && typeof RRG !== "undefined" && RRG.ready); await sleep(250); },
    pic: async n => { if (OUT) await p.screenshot({ path: `${OUT}/way-back-${n}.png` }); }, end: () => ctx.close() };
  return me;
}
const inView = () => [...document.querySelectorAll(".tp-seen")].map(e => { const r = e.getBoundingClientRect(); return e.dataset.k + (r.top >= 0 && r.bottom <= innerHeight ? "" : " out of view"); });
const pill = () => { const e = document.getElementById("tpBack"); return e && e.offsetParent ? e.textContent.trim() : ""; };
const landed = file => new RegExp("/" + file + "\\.html").test(location.pathname) && !!document.getElementById("tpBack") && !!window.TPBack && (file !== "where" || !!document.querySelector("#stageMain .panel"));
const begun = async m => { await sleep(200); await m.ev(() => { if (typeof stSoloCountdown === "function") stSoloCountdown(true); else soloCountdown(true); }); await m.on("", () => typeof stPlay !== "undefined" ? !!stPlay && !stPlay.finished && !stPlay.over && document.getElementById("stageRoot").dataset.stage === "round" : sdReciting()); };
const short = m => m.ev(() => { const f = (i, v, e = "change") => { const x = document.getElementById(i); if (x){ x.value = String(v); x.dispatchEvent(new Event(e, { bubbles: true })); } }; f("chapterSel", 3); f("endChapterSel", 3); f("fromSel", 11); f("toSel", 11); f("toSel", 11); f("soloRoundsRange", 2, "input"); });

// ── every way in: from, what is pressed, the game, what the pill says ──
const WAYS = {
  "Home, learn today's verses":            ["/home.html", "#todayPanel [data-act=learn]", "fast-victorious", "home", { en: "Home", ko: "홈" }],
  "Your verses, learn today's verses":     ["/review.html", "#rsToday [data-act=learn]", "fast-victorious", "now", { en: "Your verses", ko: "내 구절" }],
  "Your verses, open Fast & Victorious":   ["/review.html", ".rs-how a", "fast-victorious", "now", { en: "Your verses", ko: "내 구절" }],
  "Study plan, learn today's verses":      ["/review.html#plan", "#rsLearn", "fast-victorious", "plan", { en: "Study plan", ko: "공부 계획" }],
  "Verse list, open Fast & Victorious":    ["/review.html#verses", ".rs-how a", "fast-victorious", "verses", { en: "Verse list", ko: "구절 목록" }],
  "Verse list, places to find again":      ["/review.html#verses", ".rs-where a", "where", "verses", { en: "Verse list", ko: "구절 목록" }],
  "Verse list, words missed in Stamp":     ["/review.html#verses", null, "stamp", "verses", { en: "Verse list", ko: "구절 목록" }],
  "Home, a first verse":                   ["/home.html", "first", "fast-victorious", "home", { en: "Home", ko: "홈" }]
};
async function ways(lang, w, h, one){
  const say0 = `${lang} ${w}${one ? " one app" : ""}, `;
  for (const [name, [from, press, game, id, words]] of Object.entries(WAYS)){
    const say = say0 + name + ": ", m = await person(say, { lang, w, h, one }); try {
      if (press === "first"){ await m.go("/settings.html"); await m.ev(() => { localStorage.removeItem("rrgGuestReview"); localStorage.removeItem("rrgGuestGoals"); }); }
      await m.go(from); const button = press === "first" ? "#todayPanel [data-act=first]" : press;
      if (button){ if (!await m.on("the way in is there", q => !!document.querySelector(q), button)) { await m.end(); continue; } await sleep(200); await m.click(button); if (/ a$/.test(button)){ if (await m.on("its card opens first, as everywhere", () => { const c = document.getElementById("gameCard"); return !!c && !c.hidden; })) await m.click("#tcPlay"); } }
      else { await m.on("", () => !!document.querySelector(".rs-list")); await m.ev(l => TPStampWords.practise(l === "ko" ? "korean" : "niv2011", ["1:2"]), lang); }
      await m.on("one is in the game", landed, game); const where = await m.at(); check(say + "its address says from where", where.endsWith("?back=" + id), where);
      if (game === "stamp"){ await m.on("the round begins", () => sdStage.soloPhase !== "choose"); await begun(m); await m.ev(play, 2); await sleep(500); await m.click("#roundExitBtn"); await sleep(150); check(say + "the question at the cross has it", await m.ev(() => { const b = document.querySelector("#leaveRoundAsk .tp-back-go"); return !!b && !!b.offsetParent && !!document.querySelector("#leaveRoundAsk [data-lr=yes]"); }));
        await m.pic(`ask-${lang}-${w}`); await m.click("#leaveRoundAsk .tp-back-go"); }
      else { await m.on("the page is named over the set-up", (t, f) => eval("(" + f + ")")() === t, words[lang], String(pill)); check(say + "nothing reaches over the side", await m.ev(() => document.documentElement.scrollWidth <= innerWidth + 1)); await m.pic(`${game}-${id}-${lang}-${w}`); await m.click("#tpBack"); }
      await m.on("and one is back on it", f => location.pathname + location.hash === f && !!document.querySelector("#rsMain .panel, #todayPanel .td-a"), from); check(say + "nothing broke", !m.errs.length, m.errs);
    } catch (e){ check(say + "ran to its end", false, e.message); } await m.end();
  }
}
// ── a whole visit: rounds, a refresh, the results, the verse in view, the phone's back, and the next time from Home ──
async function visit(lang, w, h, one){
  const say = `${lang} ${w}${one ? " one app" : ""}, a whole visit: `, m = await person(say, { lang, w, h, one }); try {
    await m.go("/review.html"); await m.click('.rs-ways a[href="#verses"]'); await m.on("", () => !!document.querySelector(".rs-list")); const had = await m.ev(() => document.querySelectorAll('.rs-list [data-k]').length);
    await m.click(".rs-how a"); await m.on("", () => !!document.querySelector("#gameCard:not([hidden])")); await m.click("#tcPlay"); await m.on("", landed, "fast-victorious"); await m.click("#modeSoloBtn"); await sleep(250); await short(m); await m.click("#soloBtn"); await begun(m);
    check(say + "nothing of it in a round", !await m.ev(pill)); await m.ev(play); await m.on("", () => sdStage.soloPhase === "result"); await sleep(400);
    const row = () => { const b = document.querySelector("#resultPanel .after-row > .tp-back-go"), l = [...document.querySelectorAll("#resultPanel .after-row > button")].filter(e => e.offsetParent); return { t: b && b.offsetParent ? b.textContent.trim() : "", n: l.length, side: l.every(e => e.getBoundingClientRect().right <= innerWidth), cut: l.some(e => e.scrollWidth > e.clientWidth + 1) }; };
    let r = await m.ev(row); check(say + "the results have the button, beside Next round and Retry", r.t === (lang === "ko" ? "구절 목록으로 돌아가기" : "Back to Verse list") && r.n >= 3 && r.side && !r.cut, r); await m.pic(`results-${lang}-${w}`);
    await m.click("#soloNextRoundBtn"); await begun(m); await m.ev(play); await m.on("", () => sdStage.soloPhase === "result"); await sleep(300); r = await m.ev(row); check(say + "after another round it is there, too", !!r.t, r);
    await m.p.reload({ waitUntil: "load" }); await m.on("", landed, "fast-victorious"); await m.on("after a refresh the page is still named", (t, f) => eval("(" + f + ")")() === t, lang === "ko" ? "구절 목록" : "Verse list", String(pill));
    await m.click("#modeSoloBtn"); await sleep(250); await short(m); await m.click("#soloBtn"); await begun(m); await m.ev(play); await m.on("", () => sdStage.soloPhase === "result"); await sleep(900); await m.click("#leaveGameBtn"); await sleep(150);
    check(say + "Leave this game? leaves the ways out standing, and the way back is there once", await m.ev(() => ["leaveGameYes", "leaveGameNo"].every(i => document.getElementById(i).offsetParent) && [...document.querySelectorAll("#leaveGameConfirm .tp-back-go, .after-row > .tp-back-go")].filter(e => e.offsetParent).length === (document.querySelector(".after-row .leave-wrap") ? 1 : 2))); await m.click("#leaveGameNo"); await sleep(100); await m.click("#resultPanel .after-row > .tp-back-go");
    await m.on("", () => location.hash === "#verses" && !!document.querySelector(".rs-list")); await sleep(300); const seen = await m.ev(inView); check(say + "the verse is on the list now, and in view", seen.includes("3:11") && await m.ev(() => document.querySelectorAll(".rs-list [data-k]").length) === had + 1, seen); await m.pic(`back-${lang}-${w}`);
    const list = await m.at(); await m.p.goBack({ waitUntil: "load" }).catch(() => {}); await sleep(900); const then = await m.at(); check(say + "the phone's back button doesn't lead into the finished game", list === "/review.html#verses" && /review\.html/.test(then), [list, then]);
    await m.go("/home.html"); await m.click('.game-tile[href="fast-victorious.html"]'); await m.on("", () => !!document.querySelector("#gameCard:not([hidden])")); await m.click("#tcPlay"); await m.on("", () => /fast-victorious/.test(location.pathname) && typeof mpState !== "undefined" && !!document.getElementById("modeSoloBtn")); await sleep(500);
    check(say + "opened from Home the next time, it is gone", !await m.ev(() => document.querySelector(".tp-back, .tp-back-go"))); check(say + "nothing broke", !m.errs.length, m.errs);
  } catch (e){ check(say + "ran to its end", false, e.message); } await m.end();
}
// ── a match with bots, a room, and an address somebody made up ──
async function others(lang, w, h){
  const say = `${lang} ${w}, `, m = await person(say, { lang, w, h }); try {
    for (const g of ["fast-victorious", "stamp"]){
      await m.go("/" + g + ".html?back=plan"); await m.click("#modeSoloBtn"); await sleep(250); await short(m); await m.ev(() => { TPAlone.add("easy"); const r = document.getElementById("stRoundsRange"); if (r){ r.value = "1"; r.dispatchEvent(new Event("input", { bubbles: true })); } const s = document.getElementById("soloRoundsRange"); if (s){ s.value = "1"; s.dispatchEvent(new Event("input", { bubbles: true })); } });
      await m.click("#soloBtn"); await sleep(400); await m.ev(() => { typeof mpSkipFilm === "function" ? mpSkipFilm() : mpSkipFlight(); }); await m.on("", () => document.getElementById("stageRoot").dataset.stage === "round"); await sleep(300); await m.ev(play);
      await m.on(g + " with bots: the bar at the end has it, with the other ways on", () => { const b = document.querySelector("#rdBar .tp-back-go"), a = document.getElementById("mpPlayAgainBtn") || document.getElementById("stPlayAgainBtn"); return !!b && !!b.offsetParent && !!a && !!a.offsetParent && b.getBoundingClientRect().right <= innerWidth && b.scrollWidth <= b.clientWidth + 1; });
      await m.pic("bots-" + g); check(say + g + " with bots: it is there once", await m.ev(() => [...document.querySelectorAll(".tp-back-go")].filter(e => e.offsetParent).length === 1)); await m.click("#rdBar .tp-back-go"); await m.on(g + " with bots: and leads back", () => location.pathname + location.hash === "/review.html#plan");
    }
    await m.go("/fast-victorious.html?back=plan"); await m.click("#modeMultiBtn"); await sleep(250); await m.click("#mpCreateBtn"); if (await m.on("a room opens", () => mpState.active && !!mpState.room)){ await sleep(400); check(say + "in a room no pill leads out past the question", !await m.ev(pill)); await m.click("#mpLeaveBtn"); await sleep(200);
      check(say + "the room's own question has it", await m.ev(() => !!document.querySelector("#pgLeaveConfirm .tp-back-go").offsetParent && !!document.getElementById("pgLeaveYes").offsetParent && !!document.getElementById("pgLeaveNo").offsetParent)); await m.click("#pgLeaveConfirm .tp-back-go"); await m.on("one has left the room and is back", () => location.pathname + location.hash === "/review.html#plan"); }
    await m.go("/where.html?back=verses"); await m.on("", () => !!document.getElementById("modeSoloBtn")); await m.click("#modeSoloBtn"); await m.on("", () => !!document.getElementById("soloAddBotBtn")); await m.click("#soloAddBotBtn"); await sleep(200); await m.click('#soloBotMenu [data-solo-bot="easy"]'); await sleep(200); await m.click("#whGo"); await m.on("What's that verse again? with bots: the round begins", () => document.body.dataset.wh === "round" || document.body.dataset.wh === "withround" || /round/.test(document.getElementById("stageRoot").dataset.stage));
    await m.ev(() => TPBack.leave()); await m.on("What's that verse again? with bots: one can go back out of it", () => location.pathname + location.hash === "/review.html#verses");
    for (const x of ["nowhere", "constructor", "https://example.org", "verses%22"]){ await m.go("/fast-victorious.html?back=" + x); check(say + "a made-up name leads nowhere: " + x, !await m.ev(() => document.querySelector(".tp-back, .tp-back-go"))); }
    await m.go("/where.html?back=verses"); await m.on("", () => !!document.getElementById("whDue")); await m.click("#whDue"); await m.on("", () => document.body.dataset.wh === "round"); check(say + "What's that verse again?: nothing of it in a round", !await m.ev(pill)); await m.click("#whStop"); await sleep(200); check(say + "What's that verse again?: left early, the page is named", !!await m.ev(pill)); check(say + "nothing broke", !m.errs.length, m.errs);
  } catch (e){ check(say + "with others ran to its end", false, e.stack); } await m.end();
}
// ── the whole site: a step from one page to another, what it says there, and back (v2.682.0). [from, what is pressed, page, name EN, KO] ──
const panel = `rrgToggleProfilePanel(); document.querySelector('#profilePanelPop a[href*="music="]').click()`, book = go => `(document.querySelector("[data-handbook]") || {}).click; TPHandbook.open("${go}")`;
const SITE = {
  "Stamp, choose its music":            ["/stamp.html", panel, "settings", "Stamp the Word", "말씀 도장"],
  "Fast & Victorious, choose its music": ["/fast-victorious.html", panel, "settings", "Fast & Victorious", "빠른 승리"],
  "What's that verse again?, choose its music": ["/where.html", panel, "settings", "What's that verse again?", "그 구절이 뭐였더라?"],
  "My house, choose its music":         ["/house.html", panel, "settings", "My house", "내 집"],
  "Settings, the account":              ["/settings.html", `document.getElementById("openAccountBtn").click()`, "account", "Settings", "설정"],
  "Verse list, a link in the text":     ["/review.html#verses", `document.querySelector("main, body").insertAdjacentHTML("beforeend", '<p><a id="tTry" href="settings.html">x</a></p>'); tTry.click()`, "settings", "Verse list", "구절 목록"]
};
async function site(lang, w, h, one){
  for (const [name, [from, press, to, en, ko]] of Object.entries(SITE)){
    const say = `${lang} ${w}${one ? " one app" : ""}, ${name}: `, m = await person(say, { lang, w, h, one }); try {
      await m.go(from); await sleep(400); await m.ev(js => { (0, eval)(js); }, press);
      if (await m.on("the page it leads to names where one came from", (f, t) => new RegExp("/" + f + "\\.html").test(location.pathname) && !!document.getElementById("tpBack") && document.getElementById("tpBack").textContent.trim() === t && !!document.getElementById("tpBack").offsetParent, to, lang === "ko" ? ko : en)){
        await sleep(500); for (let k = 0; k < 40 && await m.ev(() => { const r = document.getElementById("tpBack").getBoundingClientRect(); return document.documentElement.classList.contains("hold") || document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === document.documentElement; }); k++) await sleep(150);      // one page still turning into the next: until then nothing on it can be met
        const r = await m.ev(() => { const r = document.getElementById("tpBack").getBoundingClientRect(), x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { top: Math.round(r.top), low: r.bottom <= innerHeight, side: r.left >= 0 && r.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth + 1, free: !!x && !!x.closest("#tpBack, .sh-pop, #shPop"), over: x && !x.closest("#tpBack") ? x.outerHTML.slice(0, 90) + " in " + (x.parentElement ? x.parentElement.id + "." + x.parentElement.className : "") : "", once: document.querySelectorAll("#tpBack").length === 1 }; });
        check(say + "in view, wherever the page has gone to, nothing over it", r.top >= 56 && r.low && r.side && r.free && r.once, r); await m.pic(`site-${to}-${lang}-${w}`);
        await m.ev(l => { document.documentElement.lang = l === "ko" ? "en" : "ko"; }, lang); for (let i = 0; i < 50 && await m.ev(pill) !== (lang === "ko" ? en : ko); i++){ await m.ev(l => { const e = document.documentElement; if (e.lang !== l) e.lang = l; }, lang === "ko" ? "en" : "ko"); await sleep(60); }   /* the page itself may set its own once more while it is still arriving */ const spoke = await m.ev(() => { const e = document.getElementById("tpBack"); return [e && e.textContent.trim(), !!e && !!e.offsetParent, document.documentElement.lang]; }); check(say + "it speaks the language of the page", spoke[1] && spoke[0] === (lang === "ko" ? en : ko), spoke); await m.ev(l => { document.documentElement.lang = l; }, lang);
        check(say + "the way back itself doesn't ask to be brought back", await m.ev(() => { const e = document.getElementById("tpBack"); e.dispatchEvent(new PointerEvent("pointerover", { bubbles: true })); return !/back=/.test(e.getAttribute("href")); }));
        await m.click("#tpBack"); await m.on("and it leads back", f => location.pathname + location.hash === f, from);
      } check(say + "nothing broke", !m.errs.length, m.errs);
    } catch (e){ check(say + "ran to its end", false, e.stack); } await m.end();
  }
}
// the menu, the bar, Home and the way to Home carry nothing; a new link on a page does, whoever writes it; one opened in a new tab is left alone
async function links(){
  const say = "links: ", m = await person(say, { w: 1440, h: 860 }); try {
    const put = `const at = (box, h, more) => { const b = document.createElement("div"); b.innerHTML = box.replace("*", '<a href="' + h + '" ' + (more || "") + '>x</a>'); document.body.append(b); const a = b.querySelector("a"); a.dispatchEvent(new PointerEvent("pointerover", { bubbles: true })); const r = a.getAttribute("href"); b.remove(); return r; };`;
    const ask = list => m.ev((put, list) => (0, eval)("(() => { " + put + " return " + JSON.stringify(list) + ".map(x => at(...x)); })()"), put, list), is = (n, got, want) => check(say + n, JSON.stringify(got) === JSON.stringify(want), got);
    await m.go("/settings.html");
    is("on a page", await ask([["<p>*</p>", "profile.html#ach-fv"], ['<div id="profilePanel">*</div>', "house.html#x"], ["<p>*</p>", "house.html"], ["<p>*</p>", "home.html"], ["<p>*</p>", "settings.html#x"], ["<p>*</p>", "https://example.org/profile.html"], ["<p>*</p>", "profile.html", 'target="_blank"'], ["<p>*</p>", "fast-victorious.html?back=plan"]]), ["profile.html?back=settings#ach-fv", "house.html?back=settings#x", "house.html?back=settings", "home.html", "settings.html#x", "https://example.org/profile.html", "profile.html", "fast-victorious.html?back=plan"]);
    is("menu and bar", await ask([['<div class="sidebar">*</div>', "house.html"], ['<div class="topbar">*</div>', "friends.html"], ['<div class="pp-panel">*</div>', "profile.html"], ['<div class="pp-panel">*</div>', "review.html", 'class="bell-go"'], ['<div class="pp-panel">*</div>', "settings.html?music=stamp"]]), ["house.html", "friends.html", "profile.html", "review.html?back=settings", "settings.html?music=stamp&back=settings"].map((x, i) => i === 4 ? "settings.html?music=stamp" : x));
    is("a step by a script", await m.ev(() => [TPBack.on("house.html"), TPBack.on("house.html#visit"), TPBack.on("settings.html"), TPBack.on("home.html")]), ["house.html?back=settings", "house.html?back=settings#visit", "settings.html", "home.html"]);
    await m.go("/home.html"); is("Home", await ask([["<p>*</p>", "profile.html"], ["<p>*</p>", "review.html", 'class="bell-go"']]), ["profile.html", "review.html?back=home"]);
    is("Home, a step by a script: only to a friend's garage", await m.ev(() => [TPBack.on("house.html"), TPBack.on("house.html#visit")]), ["house.html", "house.html?back=home#visit"]); check(say + "nothing broke", !m.errs.length, m.errs);
    // Origin and Impostor, which are built in their own way
    await m.p.goto(base + "/origin.html?back=house", { waitUntil: "load", timeout: 90000 }); await sleep(900); check(say + "Origin names the page, and keeps its way Home", await m.ev(() => { const e = document.getElementById("tpBack"), h = document.querySelector('a.home-link[href="home.html"]'); return !!e && !!e.offsetParent && e.textContent.trim() === "← My house" && !!h && !!h.offsetParent; }));
    await m.click("#tpBack"); await m.on("Origin leads back", () => /house\.html/.test(location.pathname));
    await m.go("/impostor.html?back=settings"); check(say + "Impostor names the page over its first page", await m.ev(pill) === "Settings"); await m.click("#tpBack"); await m.on("Impostor leads back", () => /settings\.html/.test(location.pathname));
    await m.go("/review.html?back=fv"); check(say + "Your verses names the page", await m.ev(pill) === "Fast & Victorious"); await m.click('.rs-ways a[href="#verses"]'); await m.on("", () => !!document.querySelector(".rs-list")); check(say + "a part of it has its own way back, and only that", !await m.ev(pill) && !!await m.ev(() => document.querySelector(".rs-back").offsetParent)); await m.click(".rs-back"); await sleep(400); check(say + "and then the page again", await m.ev(pill) === "Fast & Victorious");
  } catch (e){ check(say + "ran to its end", false, e.stack); } await m.end();
}
const only = process.argv[2], run = [["visit", () => visit("en", 1440, 860)], ["ways", () => ways("en", 390, 844)], ["ways", () => ways("ko", 1280, 860)], ["visit", () => visit("ko", 320, 640)], ["visit", () => visit("en", 904, 1040)], ["visit", () => visit("en", 390, 844, true)], ["others", () => others("en", 390, 844)], ["site", () => site("en", 390, 844)], ["site", () => site("ko", 1280, 860)], ["site", () => site("ko", 320, 640, true)], ["links", links]].filter(x => !only || x[0] === only);
await Promise.all(run.map(x => x[1]())); await b.close(); srv.close();
console.log(bad.length ? bad.map(x => "  ✗ " + x).join("\n") + `\nway-back: ${pass} passed, ${bad.length} failed, FAILED` : `way-back: ${pass} checks, every way back to one's study, passed`); process.exit(bad.length ? 1 : 0);
