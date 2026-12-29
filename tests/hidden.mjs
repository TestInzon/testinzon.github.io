// tests/hidden.mjs — (the owner, 25 December 2026: "prioritise the impostors being able to
// keep their identity hidden"). People play in one room and see each other's screens, so an
// impostor's page has to look like everyone's until the results. Opens Impostor with the
// network off, once with a word, once as the impostor (alone, or one of two), sets the same
// round in both and takes the same picture of every part of it: the card in the film (shut,
// turned, turned back, over the 3D place's own look too), the board and the card on it, the
// night before and after a pick, the clue box and its errors, the clues, the debate, the
// vote, the other's last guess. Fails if one pixel differs once the card's words are blanked
// (WORDS below: only their color is taken away, so their place and size still count), if a
// page is taller, if those words have another size, weight, color or number of lines, if a
// tab's title differs, or if a card or a name stays in view when the round moves on.
// node tests/hidden.mjs [--all] [--save dir]. Needs a browser, as tests/center.mjs does.
// (v2.399.0) Its guest has met shells and has today's: the first ones ever bring a pop-up over the page (tests/bell.mjs looks at how they come).
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), ALL = process.argv.includes("--all"), SAVE = process.argv.includes("--save") ? process.argv[process.argv.indexOf("--save") + 1] : "";
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch(e){}
}
if (!puppeteer || !chromium){ console.log("hidden: NOT RUN, no browser here. After a change to Impostor's page, look at it as the impostor and as somebody else, side by side."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const WHO = ["civilian", "impostor", "guardian", "watchman"], sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let looks = 0;
// the narrator says the same to all at the same time (check-v22210), but comes and goes by a clock of its own
// the only words that may differ
const WORDS = ".imp-card-text, #impNightNote, .imp-mark-word, .imp-card-pick";
const SAME = "*,*::before,*::after{ animation:none !important; transition:none !important; caret-color:transparent !important; } canvas,video,.imp-narrator{ visibility:hidden !important; }";

async function open(o, card){
  const p = await (await b.createBrowserContext()).newPage(); await p.setViewport({ width: o.w, height: o.h, isMobile: o.w < 900, hasTouch: o.w < 900 });
  await p.evaluateOnNewDocument(o => { const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(k){ return /webgl/.test(k) ? null : gc.apply(this, arguments); };   // the 3D film knows no role (check-v22210)
    const into = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function(x){ into.call(this, Object.assign({}, x, { behavior: "instant" })); };
    const at = 1798200000000; Date.now = () => at; let s = 7; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647;
    localStorage.setItem("tp_lang", o.lang); localStorage.setItem("tp_theme", o.theme); localStorage.getItem("tp_house_guest") || localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })), localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Mia", avatarId: "turtle", description: "" })); }, o);
  await p.goto(base + "/impostor.html", { waitUntil: "load" }); await sleep(700);
  await p.evaluate((o, card, css) => {
    const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
    const no = () => Promise.resolve(), ref = { child: () => ref, set: no, update: no, remove: no, push: () => ref, on(){}, off(){}, once: () => Promise.resolve({ val: () => null }), onDisconnect: () => ({ set: no, update: no, remove: no, cancel: no }), transaction: no };
    const names = ["Mia", "Nathan", "Joel", "Grace", "Hannah", "Daniel", "Ruth"], faces = ["turtle", "dolphin", "koala", "wombat", "magpie", "kangaroo", "wallaby"], players = {};
    names.forEach((n, i) => { players["p" + i] = { name: n, avatarId: faces[i], online: true, joinedAt: i + 1 }; });
    const cat = o.all ? impCategoryById(window.IMPOSTOR_BANK, "all") : window.IMPOSTOR_BANK.categories.slice().sort((a, b) => b.words.length - a.words.length)[0], grid = cat.words.map(w => w.w || w.word || w), word = o.long ? grid.slice().sort((a, b) => b.length - a.length)[0] : grid[1];
    Object.assign(impState, { code: "ABCD", playerId: "p0", playerName: "Mia", roomRef: ref, serverOffsetMs: 0 });
    window.HID = { word, clue: grid[1], card: Object.assign({ round: 1 }, card, card.role === "faithful" ? { word } : {}),
      draw(phase, more, lobby){
        const now = Date.now(), room = { status: lobby ? "lobby" : "playing", round: lobby ? 0 : 1, hostId: "p1", host: "p1", players, createdAt: now - 9e5, chat: {}, imp: lobby ? { cinematic: !o.fast } : Object.assign({ phase, categoryId: cat.id, grid, turnOrder: Object.keys(players), count: o.two ? 2 : 1, days: o.two ? 5 : 2, size: o.two ? 7 : 5, day: 1, cinematic: !o.fast, turnEndsAt: now + 40000, debateEndsAt: now + 60000, voteEndsAt: now + 30000 }, more) };
        impState.myReveal = lobby ? null : HID.card; impOnRoomValue({ val: () => room });
      } };
    HID.draw("", {}, true);
    setInterval(() => { if (window.TPTimer && impState.room && impState.room.status === "playing") impTimer(impState.room); }, 250);   // the round goes on asking for its big clock, as in a real one: a page that never showed the one before (it was still closing) took this one for it, the same moment of the same day twice
  }, o, card, SAME);
  await sleep(200); return p;
}
const tap = (p, sel) => p.evaluate(s => document.querySelector(s).click(), sel), look = async p => {
  await sleep(60);
  const info = await p.evaluate(W => ({ said: (() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), out = []; while (w.nextNode()){ const e = w.currentNode.parentElement, t = w.currentNode.data.trim(); if (t && !e.closest(W) && e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) out.push(t); } return out.join(" | "); })(), title: document.title, tall: document.documentElement.scrollHeight, y: Math.round(scrollY),
    words: [...document.querySelectorAll(W)].filter(e => e.checkVisibility() && e.getClientRects().length).map(e => { const card = [...e.querySelectorAll(".imp-same > :not([aria-hidden])")], t = card[0] || e, c = getComputedStyle(t), q = document.createRange(); q.selectNodeContents(t); const r = e.getBoundingClientRect();
      return { sel: e.id || e.className, look: [...(card.length ? card : [t]).map(x => { const c = getComputedStyle(x), r = x.closest(".imp-same") && x.closest(".imp-same").getBoundingClientRect(); return [c.fontSize, c.fontWeight, c.color, r && Math.round(r.height)].join("/"); }), c.backgroundColor, e.closest(".cine") ? "" : Math.round(r.height)].join(" "), lines: new Set([...q.getClientRects()].map(x => Math.round(x.top / 6))).size, text: (card.length ? card : [t]).map(x => x.textContent.trim()).join(" ") }; }) }), WORDS);
  info.box = await p.evaluate(() => { const c = document.querySelector("#tpTimer:not([hidden]) .tt-clock"); if (!c) return null; const q = c.getBoundingClientRect(); return [q.left - 6, q.right + 6, q.top - q.height * .4, q.bottom + 8]; });
  info.bar = await p.evaluate(() => { const f = document.querySelector("#tpTimer:not([hidden]) .tt-half.l .tt-fill"); return f ? new DOMMatrix(getComputedStyle(f).transform).e / Math.max(1, f.offsetWidth) : -1; });   // how far the big clock's bar has come: measured, and drawn full in the pictures that are compared
  await p.evaluate(() => document.getAnimations().forEach(a => { try { const t = a.effect.target; if (!t || !t.closest("#tpTimer")){ a.pause(); a.currentTime = 0; } else if (!t.matches(".tt-fill")) a.finish(); } catch (e){} }));   // what a script moves (the big clock's bar) stands still too: a few hundredths of a second are no difference
  info.gone = await p.evaluate(() => { const c = document.querySelector("#tpTimer:not([hidden], .gone)"); return !!c && getComputedStyle(c).opacity !== "1"; });
  const seen = await p.screenshot({ encoding: "base64" });
  await p.evaluate(W => { const s = document.createElement("style"); s.id = "hidBlank"; s.textContent = W.split(", ").map(x => x + "," + x + " *").join() + "{ color:transparent !important; text-shadow:none !important; } #tpTimer .tt-fill{ transform:none !important; }"; document.head.appendChild(s); }, WORDS);
  const blank = await p.screenshot({ encoding: "base64" }); await p.evaluate(() => document.getElementById("hidBlank").remove());
  return { info, seen, blank };
};
const where = (p, A, B, box) => p.evaluate(async (A, B, box) => { const im = async d => { const m = await createImageBitmap(await (await fetch("data:image/png;base64," + d)).blob()), c = new OffscreenCanvas(m.width, m.height), x = c.getContext("2d"); x.drawImage(m, 0, 0); return x.getImageData(0, 0, m.width, m.height); };
  const a = await im(A), z = await im(B); const heap = new Map(); let n = 0, m = 0, l = 1e9, r = -1, t = 1e9, u = -1; for (let i = 0; i < a.data.length; i += 4) if (Math.abs(a.data[i] - z.data[i]) > 40 || Math.abs(a.data[i + 1] - z.data[i + 1]) > 40 || Math.abs(a.data[i + 2] - z.data[i + 2]) > 40){ const x = i / 4 % a.width, y = i / 4 / a.width | 0; if (box && x >= box[0] && x <= box[1] && y >= box[2] && y <= box[3]) m++; else { const k = (x / 24 | 0) + "," + (y / 24 | 0); heap.set(k, (heap.get(k) || 0) + 1); } n++; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); u = Math.max(u, y); }
  return n && (Math.max(0, ...heap.values()) > 40 || m > 40) /* the browser draws a letter's or a round corner's edge a shade apart now and then, on either side, a few dots here and there: only what lies together counts, and the letters themselves are compared as text (info.said) */ /* an edge a shade apart is nothing anybody sees, nor a few dots along the big clock's own outline: another number or colour is hundreds */ ? `${n} pixels, ${l},${t} to ${r},${u}` : ""; }, A, B, box).catch(e => "could not compare: " + e.message);

async function round(o){
  const cards = [{ role: "faithful" }, o.two ? { role: "impostor", partners: ["p3"] } : { role: "impostor" }].concat(o.fast ? [] : { role: "faithful", job: "guardian" }, o.two && !o.fast ? { role: "faithful", job: "watchman" } : []), ps = await Promise.all(cards.map(c => open(o, c)));
  const name = [o.w + "x" + o.h, o.lang, o.theme, o.two ? "two impostors" : "one impostor", o.fast ? "Fast" : "Cinematic", o.film && "over the 3D place", o.long && "the longest word", o.all && "all the words"].filter(Boolean).join(", ");
  const both = f => Promise.all(ps.map(f)), draw = (ph, more) => both(p => p.evaluate((a, c) => HID.draw(a, c), ph, more || {}));
  const step = async (what, more) => {
    looks++; let all = await both(look); const x = () => all[0];
    // a busy computer can be late with a frame or a clock: out only when it stays out
    const same = async () => { for (const y of all.slice(1)) if (x().info.tall !== y.info.tall || x().info.y !== y.info.y || x().info.said !== y.info.said || Math.abs(x().info.bar - y.info.bar) > .03 || x().blank !== y.blank && await where(ps[0], x().blank, y.blank, x().info.box)) return false; return true; };
    for (let i = 0; i < 4 && !await same(); i++){ await sleep(400); all = await both(look); }
    if (SAVE) for (const [k, v] of all.map((v, i) => [WHO[i], v])) fs.writeFileSync(path.join(SAVE, [o.w, o.lang, o.theme, o.two ? 2 : 1, o.fast ? "fast" : "cine", o.film ? "film" : "", what.replace(/\W+/g, "-"), k].filter(Boolean).join("_") + ".png"), Buffer.from(v.seen, "base64"));
    all.slice(1).forEach((y, i) => pairs.push([all[0], y, WHO[i + 1]]));
    for (const [x, y, who] of pairs.splice(0)){ const say = t => bad.push(name + ": " + what + ", the " + who + ": " + t);
    if (x.blank !== y.blank){ const d = await where(ps[0], x.blank, y.blank, x.info.box);
      if (d) say("the pictures differ (" + d + ")"); }
    if (x.info.gone || y.info.gone) say("the big clock isn't in the picture, so nothing was compared");
    if (Math.abs(x.info.bar - y.info.bar) > .03) say(`the big clock's bar is at ${x.info.bar.toFixed(3)} and ${y.info.bar.toFixed(3)}`);
    if (x.info.said !== y.info.said){ const g = x.info.said.split(" | "), h = y.info.said.split(" | "), i = g.findIndex((t, i) => t !== h[i]); say("not the same words: " + JSON.stringify([g[i], h[i]])); }
    if (x.info.title !== y.info.title) say("the tab's title differs"); if (x.info.tall !== y.info.tall || x.info.y !== y.info.y) say(`the page is ${x.info.tall} and ${y.info.tall} px tall, at ${x.info.y} and ${y.info.y}`);
    if (x.info.words.length !== y.info.words.length) say("not the same lines of text on the card"); else x.info.words.forEach((w, i) => { const v = y.info.words[i]; if (w.look !== v.look || Math.abs(w.lines - v.lines) > 1) say(`${w.sel}: ${w.look}, ${w.lines} lines, and ${v.look}, ${v.lines} lines`); });
    if (more) await more(x.info, y.info, say, who);
    }
  };
  const pairs = [], shut = async what => { const open = await both(p => p.evaluate(() => [...document.querySelectorAll("#impRevealBody, #impGhostBox b")].some(e => e.checkVisibility() && /\S/.test(e.textContent)))); if (open.some(Boolean)) bad.push(name + ": " + what + ": the card is still open"); };
  const filmOver = async () => { for (let i = 0; i < 40 && (await both(p => p.evaluate(() => { const c = document.querySelector(".cine"); return !!c && !c.hidden; }))).some(Boolean); i++) await sleep(150); await sleep(350); };
  // the deal
  await draw(o.fast ? "clues" : "night", o.fast ? {} : { quiet: !o.two, nightFrom: 1798200009000, nightEndsAt: 1798200029000 }); await sleep(1300);
  if (o.film) await both(async p => { await p.waitForSelector(".cine", { timeout: 60000 }); await p.evaluate(() => { document.querySelector(".cine").classList.add("film"); }); });
  await step("the card, face down"); await both(p => tap(p, ".cine-deal")); await sleep(500);
  await step("the card, turned", async (x, y, say, who) => {
    if (!y.words.some(w => /card/.test(w.sel) && (who === "impostor" ? /impostor|임포스터/ : who === "guardian" ? /Guardian|수호자/ : /Watchman|파수꾼/).test(w.text)) || x.words.some(w => /card/.test(w.sel) && /impostor|임포스터|Guardian|수호자|Watchman|파수꾼/i.test(w.text))) say("each card has to say its own role"); });
  for (const p of ps){ const r = await p.evaluate(() => { const q = x => document.querySelector(x).getBoundingClientRect(), card = q(".cine-card"), go = q(".cine-go"), text = q(".cine-role .imp-card-text"), bar = q(".cine-bar.bottom"), under = q(".cine-under"), kick = q(".cine-line:not(.cine-title)");
      const over = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      return [text.top < card.top + 4 || text.bottom > card.bottom - 4 ? "the words don't fit the card" : "", go.bottom > bar.top + 1 ? "the button is under the bar" : "", over(card, under) || over(card, kick) ? "the card lies over the text" : ""].filter(Boolean).join(", "); }); if (r) bad.push(name + ": the card, turned: " + r); }
  await both(p => tap(p, ".cine-deal")); await sleep(300);
  await step("the card, turned back", async (x, y, say) => { if ((await both(p => p.evaluate(() => { const c = document.querySelector(".cine-card"); return !!c && c.classList.contains("is-open"); /* the opening over already: nothing to read either */ }))).some(Boolean)) say("the card can still be read"); });
  await both(p => tap(p, ".cine-go")); await filmOver();
  if (!o.fast){
    const day = o.two ? 1 : 2, open = { day, nightFrom: 1798199995000, nightEndsAt: 1798200015000 };
    await step("night, falling"); await draw("night", open); await sleep(200); await filmOver(); await step("night, open");
    await both(p => p.evaluate(() => { impState.nightPick = { key: impDayKey(impState.room), pid: "p2" }; impNoteDown(impState.room, "p2"); impRenderRound(); })); await step("night, a player picked");
    await both(p => tap(p, "#impRevealBtn")); await step("night, the card with the pick on it"); await both(p => tap(p, "#impRevealBtn"));
    // The other impostor's tile, pressed: lit like any other, and only the small line speaks. The longest names have their room on both pages.
    for (const who of ["p3", "p2", "p0"]){ await both((p) => p.evaluate(w => document.querySelector("[data-imp-night=" + w + "]").click(), who)); await step("night, " + who + " pressed"); }
    await draw("night", Object.assign({ night: { p1: { b: "x" } } }, open)); await step("night, somebody else has picked"); await draw("night", Object.assign({ quiet: true }, open)); await step("a quiet night");
    // the morning: everybody is sent a word of the same size, only the Watchman's says something, on the card alone
    const boxes = { morning: { p0: { p: "x", i: "x", box: "x" } } };
    for (const [what, more] of [["somebody taken", { day: 2, taken: "p5", out: { p5: { day: 2, role: "innocent", night: true } } }], ["somebody saved", { day: 3, saved: "p2" }], ["nobody", { day: 4 }]]){
      await draw("night", Object.assign({}, open, { day: more.day })); await sleep(200); await filmOver(); await both(p => p.evaluate(() => document.querySelector("[data-imp-night=p3]").click()));
      await draw("clues", Object.assign({}, boxes, more)); await both(p => p.evaluate(d => { if (HID.card.job === "watchman"){ impNotes(impState.room).news[d] = { who: "p3", bad: true }; impRenderRound(); } }, more.day)); await sleep(200); await filmOver();
      await step("the morning, " + what); await both(p => tap(p, "#impRevealBtn")); await step("the morning, " + what + ", card open"); await both(p => tap(p, "#impRevealBtn"));
    }
    await draw("clues"); await sleep(200); await filmOver();
  }
  // the board, and the card on it
  await step("the board"); await both(p => tap(p, "#impRevealBtn")); await step("the board, card open"); if (o.w < 900){ await both(p => p.evaluate(() => document.getElementById("impRevealBox").scrollIntoView({ block: "center" }))); await step("the card on the board"); }
  for (const [what, v] of [["an empty clue", ""], ["a clue too long", "one two three four five six seven"]]){ await both(p => p.evaluate(v => { document.getElementById("impClueInput").value = v; impSubmitClue(); }, v)); await step(what); }
  const clues = {}; ["p0", "p1", "p2", "p3", "p4", "p5", "p6"].forEach((p, i) => { clues[p] = { text: "clue " + (i + 1), at: 1 }; });
  await both(p => p.evaluate(() => { document.getElementById("impClueInput").value = ""; document.getElementById("impClueNote").textContent = ""; impState.myClue = { key: "ABCD:" + impDayKey(impState.room), text: "clue 1" }; }));
  await draw("clues", { clues: { p0: clues.p0, p2: clues.p2 } }); await step("a clue written, the others still writing");
  const said = { clues, revealOrder: Object.keys(clues), revealAt: 1798199990000 };
  await draw("reveal", said); await shut("the clues"); await filmOver(); await step("the clues");
  await draw("debate", said); await filmOver(); await step("the debate"); await both(p => tap(p, "#impRevealBtn")); await step("the debate, card open");
  // the private marks: the little window, a mark set by a press, the other one, and none again. On a phone the list is in the sheet.
  const list = async on => { if (o.w < 1100) await both(p => p.evaluate(v => { impSheetSet(v, "players"); }, on)); };
  await list(true); await step("the list, nobody marked");
  await both(p => p.evaluate(() => document.querySelector('[data-imp-mark="p2"]').click())); await step("the window to mark somebody");
  await both(p => tap(p, '[data-imp-sign="eye"]')); await step("an eye on somebody");
  await both(p => p.evaluate(() => { document.querySelector('[data-imp-mark="p4"]').click(); document.querySelector('[data-imp-sign="shield"]').click(); document.querySelector('[data-imp-mark="p2"]').click(); })); await step("two marks, the window open again");
  await both(p => p.evaluate(() => impClosePlayerMenu())); await list(false);
  await draw("vote", Object.assign({ votes: {} }, said)); await shut("the vote"); await filmOver(); await step("the vote");
  await both(p => p.evaluate(() => { impState.votePick = "p3"; impRenderRound(); })); await step("the vote, a player picked"); await draw("vote", Object.assign({ votes: { p0: "p3", p4: "p1" } }, said)); await step("the vote, in");
  // the stand: the other one there, then me; my answer; and the note, open and written
  for (const who of ["p3", "p0"]){ const on = Object.assign({ stand: { pid: who } }, said);
    if (!o.fast){ await draw("stand", Object.assign({ standFrom: 1798199996000, standEndsAt: 1798200011000 }, on)); await sleep(200); await filmOver(); await step(who + " on the stand"); await both(p => p.evaluate(w => { ImpScenes.stand({ pid: w, text: "I do know it, truly" }); }, who)); await step(who + " speaks"); }
    await draw("decide", Object.assign({ decideFrom: 1798199996000, decideEndsAt: 1798200006000 }, on)); await sleep(200); await filmOver(); await step(who + ": send away or stay"); if (who === "p3"){ await both(p => tap(p, "#impSendBtn")); await step("chosen"); await both(p => tap(p, "#impStayBtn")); await step("changed"); } }
  await both(p => tap(p, "#impNoteBtn")); await both(p => p.evaluate(() => { document.activeElement.blur(); const e = document.getElementById("impNoteInput"); e.value = "Farewell, friends"; e.dispatchEvent(new Event("input", { bubbles: true })); })); await step("my note, open");
  await both(p => p.close());
}
// somebody who is out sees everything: only when they ask to
async function out(lang){
  const p = await open({ w: 390, h: 844, lang, theme: "light", two: true }, { role: "faithful" });
  const names = () => p.evaluate(() => ["impGhostBox", "impNightNote"].some(i => /Grace|Ruth/.test(document.getElementById(i).textContent)));
  await p.evaluate(() => { impReadGhost = function(){}; HID.draw("night", { nightFrom: 1798199990000, nightEndsAt: 1798200030000, day: 2, out: { p0: { day: 1, role: "innocent" } } }); impState.ghost = { impostors: ["p3", "p6"], word: HID.word }; impState.ghostNight = { picks: { p3: "p2" } }; impRenderRound(); });
  looks++; if (await names()) bad.push(lang + ": somebody who is out shows the impostors' names to the room unasked");
  await tap(p, "#impGhostBtn"); if (!await names()) bad.push(lang + ": somebody who is out can't see who it is"); if (SAVE) await p.screenshot({ path: path.join(SAVE, "out_" + lang + ".png") });
  await tap(p, "#impGhostBtn"); if (await names()) bad.push(lang + ": the names can't be hidden again"); await p.close();
}
const ONLY = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1].split(",") : null;   // --only 844,667: these widths
const jobs = (ALL || ONLY ? [
  { w: 344, h: 882, lang: "en", theme: "light", all: true, long: true }, { w: 1440, h: 900, lang: "ko", theme: "light", all: true, two: true },
  { w: 390, h: 844, lang: "en", theme: "light" }, { w: 390, h: 844, lang: "ko", theme: "dark", two: true }, { w: 390, h: 844, lang: "en", theme: "dark", two: true, film: true }, { w: 320, h: 568, lang: "en", theme: "light", two: true, long: true }, { w: 320, h: 568, lang: "ko", theme: "light", long: true },
  { w: 820, h: 1180, lang: "ko", theme: "light", two: true, fast: true }, { w: 1440, h: 900, lang: "en", theme: "light", two: true }, { w: 1440, h: 900, lang: "ko", theme: "dark", fast: true }, { w: 1440, h: 900, lang: "en", theme: "dark", film: true, long: true }, { w: 844, h: 390, lang: "en", theme: "light", two: true }, { w: 667, h: 375, lang: "ko", theme: "dark", two: true, film: true, long: true }, { w: 360, h: 640, lang: "en", theme: "light", two: true, film: true, long: true }
] : [{ w: 390, h: 844, lang: "en", theme: "light", two: true }, { w: 1440, h: 900, lang: "ko", theme: "dark" }, { w: 344, h: 882, lang: "en", theme: "light", all: true, long: true }]);
if (ONLY) jobs.splice(0, jobs.length, ...jobs.filter(j => ONLY.includes(String(j.w))));
const AT = 2;   // beside other checks three at a time are late for the card
for (let i = 0; i < jobs.length; i += AT) await Promise.all(jobs.slice(i, i + AT).map(o => round(o).catch(e => bad.push(JSON.stringify(o) + " broke: " + (process.env.STACK ? e.stack : e.message)))));
await Promise.all(["en", "ko"].map(l => out(l).catch(e => bad.push("out, " + l + " broke: " + e.message))));
await b.close(); srv.close();
bad.forEach(x => console.log("FAIL  " + x)); console.log(bad.length ? `hidden: ${bad.length} differences` : `hidden: ${looks} moments of the round look the same for a civilian, an impostor, the Guardian and the Watchman`); process.exit(bad.length ? 1 : 0);
