// tests/guess.mjs — whoever is out guesses in secret who the impostors are (the owner, 27 Dec 2026: "Yes", "Make look good").
// With the network off, on eight sizes, light and dark, English and Korean, one and two impostors hidden: the paper opens, one tap picks,
// a third tap lets the first go, the seal comes only when it is complete, nothing on the page moves for it, every name can be read, and
// until the results nothing is written to the room and nobody else's page says that somebody guessed. At the results everybody sees it.
//   node tests/guess.mjs [--save dir]
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), SAVE = process.argv.includes("--save") ? process.argv[process.argv.indexOf("--save") + 1] : "";
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch(e){}
}
if (!puppeteer || !chromium){ console.log("guess: NOT RUN, no browser here. After a change, get voted out as a civilian and guess."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
async function open(o, card){
  const p = await (await b.createBrowserContext()).newPage(); await p.setViewport({ width: o.w, height: o.h, isMobile: o.w < 900, hasTouch: o.w < 900 });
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
    const cat = o.all ? impCategoryById(window.IMPOSTOR_BANK, "all") : window.IMPOSTOR_BANK.categories.slice().sort((a, b) => b.words.length - a.words.length)[0], grid = cat.words.map(w => w.w || w.word || w), word = o.long ? grid.slice().sort((a, b) => b.length - a.length)[0] : grid[1];
    Object.assign(impState, { code: "ABCD", playerId: "p0", playerName: "Mia", roomRef: ref, serverOffsetMs: 0 });
    window.HID = { word, clue: grid[1], card: Object.assign({ round: 1 }, card, card.role === "faithful" ? { word } : {}),
      draw(phase, more, lobby){
        const now = Date.now(), room = { status: lobby ? "lobby" : "playing", round: lobby ? 0 : 1, hostId: "p1", host: "p1", players, createdAt: now - 9e5, chat: {}, imp: lobby ? { cinematic: !o.fast } : Object.assign({ phase, categoryId: cat.id, grid, turnOrder: Object.keys(players), count: o.two ? 2 : 1, days: o.two ? 5 : 2, size: o.two ? 7 : 5, day: 1, cinematic: !o.fast, turnEndsAt: now + 40000, debateEndsAt: now + 60000, voteEndsAt: now + 30000 }, more) };
        impState.myReveal = lobby ? null : HID.card; impOnRoomValue({ val: () => room });
      } };
    HID.draw("", {}, true);
  }, o, card, "canvas,video,.imp-narrator{ visibility:hidden !important; }");
  await sleep(200); return p;
}

const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0;
const tap = (p, sel) => p.evaluate(s => document.querySelector(s).click(), sel), over = async p => { for (let i = 0; i < 60 && await p.evaluate(() => { const c = document.querySelector(".cine"); return !!c && !c.hidden; }); i++) await sleep(150); await sleep(300); };
const SEE = () => { const box = document.getElementById("impGhostBox"), r = e => e.getBoundingClientRect(), b = r(box), out = [];
  for (const e of box.querySelectorAll("button, b, .imp-guess-slip, .imp-guess span, .tp-nm > *")) if (e.checkVisibility({ visibilityProperty: true }) && !e.closest(".imp-sr")){ const q = r(e); if (q.left < b.left - 1 || q.right > b.right + 1) out.push("out of the box: " + e.textContent); if ((e.tagName === "B" || e.parentElement.matches(".tp-nm")) && e.scrollWidth > e.clientWidth + 1 && e.clientWidth) out.push("cut: " + e.textContent); }
  for (const e of box.querySelectorAll("button")) if (e.checkVisibility({ visibilityProperty: true }) && Math.min(r(e).width, r(e).height) < 40) out.push("small to press: " + e.textContent + " " + Math.round(r(e).height));
  return { out, tall: Math.round(b.height), text: box.innerText, picked: [...box.querySelectorAll(".picked")].map(e => e.dataset.impGuess), seal: !!document.getElementById("impGuessSeal") && document.getElementById("impGuessSeal").checkVisibility({ visibilityProperty: true }), side: document.documentElement.scrollWidth - innerWidth, wrote: JSON.stringify(window.WROTE || []) }; };
async function run(o){
  const name = `${o.w}x${o.h} ${o.lang} ${o.theme} ${o.two ? "two" : "one"}${o.many ? ", ten" : ""}`, p = await open(o, { role: "faithful" }), check = (n, ok, x) => { if (ok) pass++; else bad.push(name + ": " + n + (x === undefined ? "" : " " + JSON.stringify(x))); };
  const errs = []; p.on("pageerror", e => errs.push(e.message)); let shots = 0; const shot = async n => { if (SAVE){ await p.evaluate(() => document.getElementById("impGhostBox").scrollIntoView({ block: "center" })); await p.screenshot({ path: path.join(SAVE, `${o.w}-${o.lang}-${o.theme}-${o.two ? 2 : 1}${o.many ? "-ten" : ""}-${++shots}-${n}.png`) }); } };
  const see = async n => { await sleep(350); const s = await p.evaluate(SEE); check(n + ": everything fits and can be read", !s.out.length && s.side <= 0, s.out); check(n + ": nothing is written to the room", !/guess/.test(s.wrote), s.wrote); await shot(n); return s; };
  const now = 1798200000000, state = { out: { p0: { day: 1, role: "innocent" } }, clues: {}, votes: {}, debateEndsAt: now + 60000 }, ghost = o.two ? ["p3", "p6"] : ["p3"];
  await p.evaluate(g => { impReadGhost = function(){}; impState.ghost = { impostors: g, word: HID.word }; }, ghost); await p.evaluate(s => HID.draw("debate", s), state); await over(p); await p.evaluate(g => { impState.ghost = { impostors: g, word: HID.word }; impRenderRound(); }, ghost);
  let s = await see("asked"); check("they are asked before they look", /Guess in secret|몰래 맞혀/.test(s.text) && !/Grace|Ruth/.test(s.text), s.text);
  await tap(p, "#impGuessBtn"); s = await see("open"); const tall = s.tall; check("no seal before the guess is complete", !s.seal);
  await tap(p, '[data-imp-guess="p4"]'); s = await see("picked"); check("one tap picks", s.picked.join() === "p4", s.picked); check("the seal comes when it is complete", s.seal === !o.two);
  if (o.two){ await tap(p, '[data-imp-guess="p3"]'); s = await see("both"); check("two are picked, the seal is there", s.seal && s.picked.length === 2); await tap(p, '[data-imp-guess="p6"]'); s = await see("third"); check("a third lets the first go", s.picked.sort().join() === "p3,p6", s.picked); await tap(p, '[data-imp-guess="p6"]'); await tap(p, '[data-imp-guess="p4"]'); }
  s = await see("ready"); check("the page keeps its height while they pick", Math.abs(s.tall - tall) <= 1, [tall, s.tall]);
  // somebody they picked goes: that pick goes too
  await p.evaluate(s => { impState.guessKeep = 1; HID.draw("debate", s); }, Object.assign({}, state, { out: Object.assign({ p4: { day: 1, role: "innocent" } }, state.out) })); s = await p.evaluate(SEE); check("whoever goes out can't be guessed any more", !s.picked.includes("p4") && !s.seal, s.picked);
  await p.evaluate(s => HID.draw("debate", s), state); await sleep(100); await tap(p, "#impGuessSeal"); await sleep(120); await shot("sealing"); s = await see("sealed"); check("sealed: it says so, and not who", /sealed|봉인/.test(s.text) && !/Hannah|Grace/.test(s.text), s.text); check("it can't be opened again", !/Guess in secret|몰래 맞혀/.test(s.text));
  await p.evaluate(() => { impState.notes = null; impRenderRound(); }); s = await p.evaluate(SEE); check("a refresh keeps it", /sealed|봉인/.test(s.text));
  await tap(p, "#impGhostBtn"); s = await see("looked"); check("now they may look", /Grace/.test(s.text)); await tap(p, "#impGhostBtn");
  const res = Object.assign({}, state, { result: Object.assign({ caught: true, accusedId: "p3", impostorId: "p3", word: null, winners: "civilians" }, o.two ? { impostorIds: ["p3", "p6"] } : {}), votes: { p1: "p3" } });
  await p.evaluate(r => { r.result.word = HID.word; window.WROTE = []; HID.draw("results", r); }, res); await sleep(300); const wrote = await p.evaluate(() => JSON.stringify(window.WROTE)); check("at the results it goes to the room", wrote.includes('"imp/guess/p0":[' + (o.two ? '"p3","p4"' : '"p4"')), wrote);
  const back = o.two ? ["p3", "p4", "nobody", "p5"] : ["p4", "p5"]; await p.evaluate((r, g) => { r.result.word = HID.word; r.guess = { p0: g, p5: ["p0<img>"], p2: ["p2"] }; HID.draw("results", r); }, res, back); await over(p); await sleep(900);
  const r = await p.evaluate(() => { const all = [...document.querySelectorAll(".imp-res-guess")], e = all[0]; if (e) e.scrollIntoView({ block: "center" }); return { n: all.length, text: e && e.textContent, right: e && e.querySelectorAll(".right").length, wide: !!e && e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= innerWidth, side: document.documentElement.scrollWidth - innerWidth }; });
  check("everybody reads it at the results, only real players, each with its answer", r.n === 1 && /Hannah/.test(r.text) && r.right === (o.two ? 1 : 0) && !/Barnabas/.test(r.text) && r.wide && r.side <= 0, r); if (SAVE) await p.screenshot({ path: path.join(SAVE, `${o.w}-${o.lang}-${o.theme}-${o.two ? 2 : 1}${o.many ? "-ten" : ""}-results.png`) });
  check("no errors", !errs.length, errs); await p.close();
}
// who isn't asked: an impostor who is out, whoever has looked, somebody still in, and nobody in the last guess
async function not(){ const p = await open({ w: 390, h: 844, lang: "en", theme: "light", two: true }, { role: "faithful" }), check = (n, ok, x) => { if (ok) pass++; else bad.push(n + " " + JSON.stringify(x)); }, st = { clues: {}, votes: {}, debateEndsAt: 1798200060000 };
  const asked = (ph, out) => p.evaluate((ph, s) => { impReadGhost = function(){}; HID.draw(ph, s); impState.ghost = { impostors: ["p3", "p6"], word: HID.word }; impRenderRound(); return !!document.getElementById("impGuessBtn") && document.getElementById("impGuessBtn").checkVisibility(); }, ph, Object.assign({ out }, st));
  check("an impostor who is out isn't asked", !await asked("debate", { p0: { day: 1, role: "impostor" } })); check("somebody still in isn't asked", !await asked("debate", { p2: { day: 1, role: "innocent" } })); const me = { p0: { day: 1, role: "innocent" } }; check("in the last guess nobody is asked", !await asked("steal", me)); await over(p);
  check("somebody who is out is", await asked("debate", me)); await tap(p, "#impGhostBtn"); await sleep(100); check("whoever has looked isn't asked any more", !await asked("debate", me)); await p.close(); }
if (SAVE) fs.mkdirSync(SAVE, { recursive: true });
const ONLY = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1].split(",") : null;
const jobs = [{ w: 390, h: 844, lang: "en", theme: "light", two: true }, { w: 390, h: 844, lang: "ko", theme: "dark" }, { w: 320, h: 454, lang: "ko", theme: "light", two: true, many: true }, { w: 344, h: 882, lang: "en", theme: "dark", two: true, many: true }, { w: 475, h: 900, lang: "ko", theme: "light", two: true }, { w: 844, h: 390, lang: "en", theme: "light" }, { w: 820, h: 1180, lang: "ko", theme: "dark", two: true, many: true }, { w: 1440, h: 900, lang: "en", theme: "light", two: true, many: true }].filter(j => !ONLY || ONLY.includes(String(j.w)));
for (const j of jobs) await run(j).catch(e => bad.push(j.w + ": " + e.message)); if (!ONLY) await not().catch(e => bad.push("not: " + e.message));
await b.close(); srv.close(); console.log(bad.length ? "guess: FAIL\n  " + bad.join("\n  ") : `guess: ${pass} passed`); process.exit(bad.length ? 1 : 0);
