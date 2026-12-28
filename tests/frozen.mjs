// tests/frozen.mjs — v2.424.0 (the owner, 26 December 2026: "nothing on the screen is interactive", in
// Impostor's lobby on a phone). In a real browser with the 3D on and the network off: a lobby, a round, its
// results, and back to the lobby while the podium is still being made, twice in a row. Fails if anything
// throws a 3D place away (the page then waits for the graphics chip: tests/check-v2-frozen.js), if new ones
// pile up round after round, or if a tap in the lobby doesn't reach what it is meant for.
// A third time with a graphics chip that never answers again: the page may ask it for nothing that waits,
// or it would stand still for good.
// v2.451.0: and is given nothing more to draw; and in the places with a fire (study, lodge, camp, one a round)
// the film asks for no new instructions while it runs: a light that went out with its room used to make it.
// Then the lobbies of all three games on five screens, before and after the question about leaving another
// lobby: whatever can be pressed is really what lies under the finger, so no unseen layer stands over the page.
//   node tests/frozen.mjs   Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("frozen: NOT RUN, no browser here. After a change to the 3D or to a layer over the page, go back to Impostor's lobby from the results at once, twice, and press everything."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x = "") => { if (ok) pass++; else bad.push(n + (x ? ": " + x : "")); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const launch = gl => (async () => puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 240000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", ...(gl ? ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] : ["--disable-gpu", "--disable-webgl"]), "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] }))();
const phone = (w, h) => ({ width: w, height: h, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
async function open(b, file, lang, view){
  const p = await (await b.createBrowserContext()).newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message.slice(0, 160))); await p.setViewport(view); await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument(l => {
    try { localStorage.setItem("tp_lang", l); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "turtle", description: "" })); localStorage.getItem("tp_house_guest") || localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: 1e9 } })); } catch(e){}
    window.GL = { thrown: 0, made: 0, stuck: false, ticks: 0, waits: [], drawn: 0, late: [] }; setInterval(() => { if (GL.stuck) GL.ticks++; /* a second as the page itself lives it: one that stands still for a while has seen less of it */ const f = window.Imp3D && Imp3D.film; if (f && !f.cold && !f.since) f.since = performance.now(); }, 40); const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(k){ const first = /webgl/.test(k) && !this.__gl, c = get.apply(this, arguments); if (first && c){ this.__gl = 1; GL.made++; (GL.by = GL.by || []).push(new Error().stack.split("\n").slice(2, 7).map(l => l.trim().split("/").pop()).join(" < ")); if (GL.stuck) GL.waits.push("getContext"); } return c; };
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C){ const x = C.prototype.getExtension; C.prototype.getExtension = function(n){ const e = x.call(this, n); if (n === "WEBGL_lose_context" && e && !e.__w){ const l = e.loseContext.bind(e); e.__w = 1; e.loseContext = () => { GL.thrown++; l(); }; } return e; };
      // the calls that wait for the chip; while it hangs, "are you done?" is answered with no
      for (const n of ["getProgramParameter", "getProgramInfoLog", "getShaderInfoLog", "getShaderParameter", "readPixels", "finish", "getError", "checkFramebufferStatus", "getActiveUniform", "getActiveAttrib", "getUniformLocation", "getAttribLocation"]){ const f = C.prototype[n]; if (f) C.prototype[n] = function(a, b){ const f3 = window.Imp3D && Imp3D.film; if (!GL.stuck && f3 && !Imp3D.making && f3.since && performance.now() - f3.since > 1500 && this.canvas.dataset && this.canvas.dataset.film && n === "getProgramParameter" && b !== 37297) GL.late.push((f3.last || {}).shot); if (GL.stuck){ if (n === "getProgramParameter" && b === 37297) return false; GL.waits.push(n); } return f.apply(this, arguments); }; }
      for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]){ const f = C.prototype[n]; if (f) C.prototype[n] = function(){ if (GL.stuck && performance.now() - GL.stuck > 1000 && GL.ticks > 24) GL.drawn++; return f.apply(this, arguments); }; }
      const g = C.prototype.getSyncParameter; if (g) C.prototype.getSyncParameter = function(){ return GL.stuck ? this.UNSIGNALED : g.apply(this, arguments); };
    }
    for (const k of ["width", "height"]){ const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, k); Object.defineProperty(HTMLCanvasElement.prototype, k, { configurable: true, enumerable: true, get: d.get, set(v){ if (this.__gl && GL.stuck) GL.waits.push("a new size"); d.set.call(this, v); } }); }
  }, lang);
  await p.goto(base + "/" + file, { waitUntil: "load" }); return p;
}
const until = (p, f, ms, ...a) => p.waitForFunction(f, { timeout: ms, polling: 80 }, ...a).then(() => true, () => false);
// everything that can be pressed now: is it what lies under a finger in its middle?
const reach = p => p.evaluate(async () => {
  const miss = []; let n = 0; const at = scrollY;
  for (const e of document.querySelectorAll("button, a[href], select, input:not([type=hidden]), [role=button]")){
    if (e.disabled || e.closest("[inert]") || !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) || getComputedStyle(e).pointerEvents === "none") continue;
    let r = e.getBoundingClientRect(); if (r.width < 8 || r.height < 8) continue;
    const chat = h => h && h.closest && h.closest("#impChatPill, #sdChatPill"), under = () => document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (r.top < 90 || r.bottom > innerHeight - 110 || chat(under()) && !chat(e)){ let f = false; for (let q = e; q; q = q.parentElement) if (getComputedStyle(q).position === "fixed") f = true; if (!f){ e.scrollIntoView({ block: "center", behavior: "instant" }); await new Promise(g => requestAnimationFrame(g)); r = e.getBoundingClientRect(); } }
    if (!e.contains(under()) && !(under() || e).contains(e) || r.right > innerWidth || (q => q && q.scrollWidth > q.clientWidth + 8 && (r.right > q.getBoundingClientRect().right || r.left < q.getBoundingClientRect().left))(e.parentElement)){ e.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }); await new Promise(g => requestAnimationFrame(g)); r = e.getBoundingClientRect(); }   // one of a row that goes on to the side (v2.513.0)
    if (r.right < 0 || r.left > innerWidth || r.bottom < 0 || r.top > innerHeight) continue;
    const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); n++;
    if (!h || !(h === e || e.contains(h) || h.contains(e) && !/^(HTML|BODY|MAIN)$/.test(h.tagName) || h.closest("label") && h.closest("label").contains(e))) miss.push((e.id || e.className || e.tagName) + " under " + (h ? h.id || h.className || h.tagName : "nothing"));
  }
  scrollTo(0, at); return { n, miss };
});
const lobby = p => p.evaluate(() => { const l = document.getElementById("lobbyPanel"), r = l.getBoundingClientRect(); return r.height > 200 && getComputedStyle(l).opacity === "1"; });

// ── 1. Impostor in 3D: results, and back at once ──
async function film(){
  const b = await launch(true), p = await open(b, "impostor.html?film=light&3d=always", "en", phone(416, 607)); await until(p, () => typeof impState !== "undefined" && impState.db && RRG.ready, 20000);
  await p.evaluate(() => document.getElementById("impCreateBtn").click()); check("a lobby in 3D", await until(p, () => impState.room && window.Imp3D, 20000));
  await p.evaluate(() => { impAddBot("medium"); impAddBot("easy"); }); check("the film is drawn", await until(p, () => Imp3D.film && !Imp3D.film.cold, 40000)); let made = 0;
  for (const round of [1, 2, 3]){
    const fire = ["study", "lodge", "camp"][round - 1]; await p.evaluate(id => { window.wasFilm = Imp3D.place === id ? null : Imp3D.film; impState.roomRef.child("imp/placeVotes/" + impState.playerId).set(id); }, fire); check("round " + round + ": the film is in the " + fire, await until(p, id => Imp3D.place === id && Imp3D.film && Imp3D.film !== window.wasFilm && !Imp3D.film.cold, 60000, fire), await p.evaluate(() => [Imp3D.place, Imp3D.level, !!Imp3D.film, Imp3D.film && Imp3D.film.cold, Imp3D.film === window.wasFilm, !!(window.Podium3D && Podium3D.active())].join()));
    await p.evaluate(() => document.getElementById("mpStartBtn").click()); await until(p, () => impState.room.status === "playing" && impHostDeal() && impHostDeal().round === impState.room.round, 15000); await sleep(700);
    await p.evaluate(() => { const d = impHostDeal(), R = impState.room; impFinishRound(R, R.imp, d, d.impostorId, null, null); });
    check("round " + round + ": the podium is on its way", await until(p, () => Podium3D.active(), 40000)); await sleep(round === 1 ? 300 : 2500); if (round > 1) await until(p, () => Podium3D.state() && Podium3D.state().shown, 40000);      // only a podium that is seen has surely asked for its own
    if (round === 3) await p.evaluate(() => { GL.stuck = performance.now(); });
    await p.evaluate(() => impNextRound()); await until(p, () => impState.room.status === "lobby", 15000); await sleep(800);
    check("round " + round + ": the lobby stands there", await until(p, () => { const l = document.getElementById("lobbyPanel"); return l.getBoundingClientRect().height > 200 && getComputedStyle(l).opacity === "1"; }, 15000)); const r = await reach(p); check("round " + round + ": every tap in the lobby reaches its button", r.n > 12 && !r.miss.length, r.n + " " + r.miss.join("; "));
    const g = await p.evaluate(() => GL); check("round " + round + ": no 3D place is thrown away", g.thrown === 0, String(g.thrown)); /* back at once in the first round, the podium may not have asked for its own yet */ if (round === 3) check("the third round asks for no new one", g.made === made, made + " then " + g.made + ", the last by " + (g.by || []).pop()); made = g.made;
    if (round === 3){ await sleep(9000); check("round 3: a chip that never answers is asked for nothing", await p.evaluate(() => !GL.waits.length), await p.evaluate(() => [...new Set(GL.waits)].join())); check("round 3: and is given nothing more to draw", await p.evaluate(() => GL.drawn === 0), await p.evaluate(() => GL.drawn + " orders")); check("round 3: and the lobby lives", await lobby(p) && !(await reach(p)).miss.length); }
  }
  check("the film asks for no new instructions while it runs", await p.evaluate(() => !GL.late.length), await p.evaluate(() => [...new Set(GL.late)].join()));
  await p.evaluate(() => document.getElementById("mpLeaveBtn").click()); check("Leave asks", await p.evaluate(() => !document.getElementById("pgLeaveConfirm").hidden)); await p.evaluate(() => document.getElementById("pgLeaveYes").click());
  await sleep(500); check("and leads out", await p.evaluate(() => !impState.room && GL.thrown === 0)); check("no error on the way", !p.errs.length, p.errs.join("; ")); await b.close();
}
// ── 2. Every game's lobby, every screen ──
async function layers(){
  const b = await launch(false), jobs = []; for (const f of ["impostor", "stamp", "fast-victorious"]) for (const [i, v] of [phone(360, 780), phone(416, 607), phone(768, 884), phone(844, 390), { width: 1280, height: 850 }].entries()) jobs.push([f, v, i % 2 ? "ko" : "en"]);
  await Promise.all([1, 2].map(async () => { let j; while ((j = jobs.shift())){ const [f, v, lang] = j, say = f + " " + lang + " " + v.width + "x" + v.height + ": ", p = await open(b, f + ".html", lang, v), im = f === "impostor";
    await until(p, im => im ? typeof impState !== "undefined" && impState.db && RRG.ready : typeof mpState !== "undefined" && mpState.enabled && mpState.serverOffsetMs !== null, 20000, im);
    await p.evaluate(im => { const q = i => document.getElementById(i); if (!im) q("modeMultiBtn").click(); const n = q(im ? "impNameInput" : "mpNameInput"); if (!n.value) n.value = "Grace"; q(im ? "impCreateBtn" : "mpCreateBtn").click(); }, im);
    check(say + "a lobby", await until(p, im => !!(im ? impState.room : mpState.active && mpState.room), 15000, im)); await sleep(900); let r = await reach(p); check(say + "every tap reaches its button", await lobby(p) && r.n > 10 && !r.miss.length, r.n + " " + r.miss.join("; "));
    // the question over the page, answered with staying: nothing of it is left
    await p.evaluate(() => { TPSeat.look = u => Promise.resolve(/^rooms\/OLD/.test(u) ? { status: "lobby", game: "stamp", hostId: "x", players: { x: { name: "Mia", avatarId: "koala", online: true }, [TPSeat.uid()]: { name: "Grace", avatarId: "turtle", online: true } } } : null); TPSeat.here = () => ({ code: "OLDONE", playerId: TPSeat.uid(), live: true, game: "stamp" }); TPRooms.first("", "stamp"); });
    check(say + "the question stands", await until(p, () => !!document.querySelector(".one-ask.on"), 6000)); await p.evaluate(() => { const b = document.querySelector('.one-ask [data-one="stay"]'); if (b) b.click(); }); await sleep(500);
    r = await reach(p); check(say + "after it every tap reaches its button again", r.n > 10 && !r.miss.length, r.n + " " + r.miss.join("; ")); await p.close(); } }));
  await b.close();
}
await Promise.all([film(), layers()].map(q => q.catch(e => check("the check ran to its end", false, String(e.stack || e).slice(0, 300))))); srv.close();
bad.forEach(x => console.log("FAIL  frozen: " + x)); console.log("frozen: " + pass + "/" + (pass + bad.length)); process.exit(bad.length ? 1 : 0);
