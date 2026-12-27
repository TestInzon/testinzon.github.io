// tests/where.mjs · plays "Where is it written?" (where.html; the owner, 27 December 2026), alone and with a friend, in a real
// browser with the network off. Fails when Start isn't in sight, when something moves under the finger after a wrong tap or a hint,
// when the page around a found verse is cut short, stops at the edge of a chapter or jumps while one reads on, when a refresh loses
// the round, when what was found isn't kept, or, together, when an answer opens too early, differs between two people or names somebody.
// node tests/where.mjs   Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("where: NOT RUN, no browser here. After a change to where.js play a round on a phone and on a computer."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : ": " + JSON.stringify(x))); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-gpu", "--disable-webgl", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const errs = [];
async function page(ctx, lang, w, h, name, extra = ""){
  const p = await ctx.newPage(), phone = w < 900; await p.setViewport({ width: w, height: h, isMobile: phone, hasTouch: phone }); p.on("pageerror", e => errs.push(`${lang} ${w}: ${e.message.slice(0, 200)}`));
  await p.evaluateOnNewDocument((l, n, x) => { try { window.__tpShared = !!x; if (x) window.__tpUid = x; localStorage.setItem("tp_lang", l); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: n, avatarId: "turtle", description: "" })); if (!localStorage.getItem("tp_house_guest")) localStorage.setItem("tp_house_guest", JSON.stringify({ v: 1, n: 40, told: 1 })); } catch(e){} }, lang, name, extra);
  await p.evaluateOnNewDocument(pretendFirebase); await p.goto(base + "/where.html", { waitUntil: "load" }); await p.waitForSelector("#whGo", { timeout: 20000 }); await sleep(300); return p;
}
const press = (p, q) => p.evaluate(q => { const e = document.querySelector(q); if (!e || e.disabled) return false; e.click(); return true; }, q);
const now = p => p.evaluate(() => { const r = TPWhere.state.r, a = r && r.q[r.at]; return a ? { k: a.k, step: a.step, open: a.open, at: r.at, n: r.q.length } : null; });
const top = (p, q) => p.evaluate(q => Math.round(document.querySelector(q).getBoundingClientRect().top + scrollY), q);
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);

async function alone([lang, w, h]){
  const ctx = await b.createBrowserContext(), p = await page(ctx, lang, w, h, "Grace"), say = `${lang} ${w}: `;
  check(say + "Start is in sight, and so are the settings' first ones", await p.evaluate(() => document.getElementById("whGo").getBoundingClientRect().bottom < innerHeight && document.querySelector(".vp-box").getBoundingClientRect().top < innerHeight));
  check(say + "medium, seven verses, as it begins", await p.evaluate(() => document.querySelector("#whLv .active").dataset.v === "medium" && document.querySelector("#whN .active").dataset.v === "7"));
  check(say + "one chapter chosen: nobody is told to find the chapter", await p.evaluate(() => { const w = TPWhere.state, was = w.set, t = () => document.getElementById("whLead").textContent + document.getElementById("whLvD").textContent, many = t(); w.set = { c1: 5, v1: 1, c2: 5, v2: 14 }; TPWhere.kit.start(); const one = t(); w.set = was; TPWhere.kit.start(); return one !== many && !/몇 장|tap its chapter|the chapter and/i.test(one); }));
  await p.evaluate(() => { TPWhere.state.set = { c1: 4, v1: 1, c2: 6, v2: 17 }; }); await press(p, "#whGo"); await sleep(450);
  let a = await now(p), [c, v] = a.k.split(":").map(Number), t0 = await top(p, "#whBoard");
  const other = a.open.find(x => x !== c); await press(p, `#whBoard [data-n="${other}"]`); await sleep(80);
  check(say + "a wrong chapter: earlier or later, and what stands there", await p.evaluate(() => document.getElementById("whSay").textContent.length > 16)); check(say + "the numbers stay where they are", await top(p, "#whBoard") === t0, [t0, await top(p, "#whBoard")]);
  await press(p, "#whBtn"); await sleep(80); check(say + "and after a hint", await top(p, "#whBoard") === t0);
  if ((await now(p)).step === "c") await press(p, `#whBoard [data-n="${c}"]`); await sleep(80); check(say + "and at the verse's number", await top(p, "#whBoard") === t0, [t0, await top(p, "#whBoard")]);
  check(say + "every number can be pressed with a finger", await p.evaluate(() => [...document.querySelectorAll("#whBoard button")].every(b => { const r = b.getBoundingClientRect(); return r.width >= 40 && r.height >= 44; }))); check(say + "nothing reaches over the side", await wide(p) <= 0, await wide(p));
  const put = await now(p); await p.reload({ waitUntil: "load" }); await p.waitForSelector("#whBoard", { timeout: 20000 }); await sleep(250); check(say + "a refresh goes on where it was", (await now(p)).k === put.k && (await now(p)).step === put.step);
  await press(p, `#whBoard [data-n="${v}"]`); await sleep(650);
  const open = () => p.evaluate(() => ({ n: document.querySelectorAll("#whRead p").length, me: document.querySelector("#whRead .me span").textContent, cut: [...document.querySelectorAll("#whRead p")].some(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1 || /…$/.test(e.textContent)), y: Math.round(document.querySelector("#whRead .me").getBoundingClientRect().top), next: (r => r.top >= 0 && r.bottom <= innerHeight)(document.getElementById("whBtn").getBoundingClientRect()) }));
  let o = await open(); check(say + "found: the verse whole, among its neighbours", o.n >= 3 && o.n <= 5 && !o.cut && o.me.length > 15, o); check(say + "Next is in sight", o.next);
  const y = o.y; if (await p.evaluate(() => !document.getElementById("whBefore").hidden)){ await press(p, "#whBefore"); await sleep(60); o = await open(); check(say + "reading on before keeps the verse where it was", Math.abs(o.y - y) <= 2 && o.next, [y, o.y]); }
  // two verses on both sides of a chapter's edge, the easy way and the hard way
  await p.evaluate(() => { const w = TPWhere.state; TPWhere.kit.forget(); w.set = { c1: 2, v1: 29, c2: 3, v2: 1 }; w.lv = "tough"; TPWhere.kit.start(); }); await press(p, "#whGo"); await sleep(300);
  for (let i = 0; i < 2; i++){ const x = await now(p), [cc, vv] = x.k.split(":").map(Number); if (x.k === "3:1") check(say + "hard: only a few words", await p.evaluate(() => /…/.test(document.getElementById("whVerse").textContent) && document.getElementById("whVerse").textContent.length < 70)); if (x.step === "c") await press(p, `#whBoard [data-n="${cc}"]`); await sleep(40); await press(p, `#whBoard [data-n="${vv}"]`); await sleep(500);
    const e = await p.evaluate(() => [...document.querySelectorAll("#whRead h3")].map(h => h.textContent.replace(/\D/g, ""))); check(say + x.k + ": the page goes over the edge of the chapter", e.join() === "2,3", e); await press(p, "#whBtn"); await sleep(250); }
  check(say + "the end, and what comes next", await p.evaluate(() => document.body.dataset.wh === "done" && !!document.getElementById("whMore") && !!document.getElementById("whChoose"))); check(say + "nothing over the side at the end", await wide(p) <= 0);
  const kept = await p.evaluate(() => JSON.parse(localStorage.getItem("rrgGuestWhere")).r); check(say + "the first verse comes back tomorrow, the two are known", /^0\..*\.1\./.test(kept[`${c}:${v}`] || "") && /^1\./.test(kept["3:1"] || "") && Object.keys(kept).filter(x => x !== "hard").length === 3, kept); if (kept.hard !== undefined) check(say + "the hard way: two in a row after the miss", kept.hard.split(",").length === 2 && !kept.hard.includes(`${c}:${v}`), kept.hard);
  // the achievements, before a round and after it: how far along, and gold only for what was found on two days
  const aims = await p.evaluate(() => [...document.querySelectorAll(".wh-aim")].map(e => ({ t: e.querySelector("em").textContent, sure: e.querySelector("i").style.getPropertyValue("--sure"), pic: !!e.querySelector(".tp-badge").naturalWidth, low: e.scrollWidth <= e.clientWidth + 1 })));
  check(say + "three achievements, each with its badge and how far along it is", aims.length === 3 && aims.every(x => x.pic && x.low && /\d/.test(x.t)) && aims[1].sure === "0%" && aims[2].sure === "0%" && aims[0].sure === (kept.hard ? "20%" : "0%"), aims); check(say + "found once is told, and that it isn't enough", /22/.test((aims[1] || {}).t) && /once|한 번/.test((aims[1] || {}).t), aims);
  await ctx.close();
}
async function together(){      // two pages of one browser share the language too, so both are Korean here
  const ctx = await b.createBrowserContext(), A = await page(ctx, "en", 1280, 800, "Grace", "pretend00000000000000guest1"), B = await page(ctx, "ko", 390, 760, "Daniel", "pretend00000000000000guest2"), both = [A, B];
  const until = async (p, f, x) => { for (let i = 0; i < 60; i++){ await p.bringToFront(); if (await p.evaluate(f, x)) return true; await sleep(100); } return false; };
  await A.bringToFront(); await press(A, "#whWith"); await sleep(300); await press(A, "[data-st=make]"); check("together: a room", await until(A, () => !!TPStudy.room())); const code = await A.evaluate(() => { TPStudy.close(); return TPStudy.code(); });
  await B.bringToFront(); await B.evaluate(c => TPStudy.join(c), code); check("together: the friend is in", await until(B, () => !!TPStudy.room() && document.body.dataset.wh === "with"));
  check("only whoever runs the room has its settings", await A.evaluate(() => !!document.getElementById("whGoAll") && !!document.getElementById("whLv")) && await B.evaluate(() => !document.getElementById("whGoAll") && !document.getElementById("whLv") && !!document.getElementById("whMyVer")));
  await until(A, () => Object.keys(TPStudy.room().players).length === 2); await A.evaluate(() => TPStudy.open(document.getElementById("whRoom"))); await sleep(500); const off = await A.evaluate(() => { const x = document.querySelector("#studySheet .st-x"), m = e => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; }; return x ? m(x) - m(x.querySelector(".tp-ic")) : null; }); check("the cross beside a name stands in the middle of its button", off !== null && Math.abs(off) <= 1, off); await A.evaluate(() => TPStudy.close()); await sleep(400);
  await until(A, () => Object.keys(TPStudy.room().players).length === 2); await press(A, "#whVer [data-v=niv2011]"); await sleep(400); await press(A, "#whN [data-v='5']"); await sleep(200); await press(A, "#whGoAll"); for (const p of both) check("both are at the first verse", await until(p, () => document.body.dataset.wh === "round" && !!TPWhereTogether.state().item));
  const st = p => p.evaluate(() => { const s = TPWhereTogether.state(); return { k: s.item && s.item.k, i: s.run && s.run.i, open: !!(s.run && s.run.open) }; }); const one = await st(A); check("the same verse, each in their own version", one.k === (await st(B)).k && await B.evaluate(() => /[가-힣]/.test(document.getElementById("whVerse").textContent)) && await A.evaluate(() => /[a-z]/.test(document.getElementById("whVerse").textContent)));
  const [c, v] = one.k.split(":").map(Number), give = async (p, n) => { await p.bringToFront(); await press(p, `#whBoard [data-n="${c}"]`); await sleep(60); await press(p, `#whBoard [data-n="${n}"]`); };
  await A.evaluate(() => { document.querySelector("#whSlots i").id = "whStill"; document.querySelector("#whSay b").id = "whSame"; });
  await give(B, v > 1 ? v - 1 : 2); await sleep(1200); check("a friend's answer ticks their face and moves nothing else", await A.evaluate(() => document.querySelectorAll("#whFaces .done").length === 1 && !!document.getElementById("whStill") && !!document.getElementById("whSame"))); check("one answer: it stays closed, and doesn't say whether it is right", !(await st(A)).open && !(await st(B)).open && !(await B.evaluate(() => document.querySelector("#whRead, .wh-found"))));
  await give(A, v); for (const p of both) check("both have answered: it opens for both", await until(p, () => !!TPWhereTogether.state().run.open && !!document.getElementById("whRead")));
  const seen = await Promise.all(both.map(p => p.evaluate(() => ({ big: document.querySelector("#whSay b").textContent, all: document.getElementById("whMain").textContent })))); check("nobody is named with an answer", !/(Grace|Daniel)[^.]{0,12}\d+:\d+/.test(seen[0].all + seen[1].all), seen.map(s => s.big)); check("both read the same count", /1명/.test(seen[0].big) && seen[0].big === seen[1].big, seen.map(s => s.big));
  for (const p of both){ await p.bringToFront(); await sleep(400); await press(p, "[data-w=rdy]"); } for (const p of both) check("both ready: the next verse", await until(p, () => TPWhereTogether.state().run.i === 1 && !TPWhereTogether.state().run.open));
  await B.bringToFront(); await B.evaluate(() => TPStudy.leave()); check("who leaves is back alone, with their own settings", await until(B, () => document.body.dataset.wh === "start" && document.querySelector("#whN .active").dataset.v === "7")); await A.bringToFront(); await sleep(700); await press(A, "[data-w=pass]"); check("the other goes on", await until(A, () => !!TPWhereTogether.state().run.open));
  for (let i = 0; i < 40 && await A.evaluate(() => document.body.dataset.wh !== "withdone"); i++){ await A.evaluate(() => { const e = document.querySelector("[data-w=rdy].primary, [data-w=pass]"); if (e) e.click(); }); await sleep(450); }
  check("at the end the room is still there to invite into, or to leave", await A.evaluate(() => document.body.dataset.wh === "withdone" && !!document.getElementById("whRoom") && document.querySelectorAll("#whHere .rd-seat").length === 1));
  await ctx.close();
}
await Promise.all([alone(["en", 360, 640]).then(() => alone(["ko", 1280, 800])), alone(["ko", 390, 760]).then(() => alone(["en", 704, 780])), together()].map((x, i) => x.catch(e => bad.push("part " + (i + 1) + " stopped: " + e.message.slice(0, 200)))));
check("no error on any page", !errs.length, errs.slice(0, 3));
await b.close(); srv.close(); bad.forEach(x => console.log("FAIL  " + x)); console.log(`where: ${pass}/${pass + bad.length}`); process.exit(bad.length ? 1 : 0);
