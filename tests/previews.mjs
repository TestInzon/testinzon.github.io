// tests/previews.mjs — (the owner, 26 December 2026: "some of the map preview scenes (on fast and victorious) when
// switched into it, the scene is paused or something. then I have to click out of that map's preview, then click back
// into it to resume it"). After every switch to another track the picture in the big window must really move, soon and
// for good. The page, the choice and the film are the real ones; only the chip is pretended: what it is given to draw
// is counted. That makes it quick, and lets the check hang the chip, or make the race need its things, when it likes.
//   all seven in turn, slowly; there and back between tracks seen before; seven taps in a second; mixed up
//   the race's things are needed for a while; the chip hangs and comes back; a picture goes wrong
// tests/run-all.sh runs it. Needs a browser like tests/center.mjs; says NOT RUN without one.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("previews: NOT RUN, no browser here. After a change to the choice of a track, run this where there is one."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".bin": "application/octet-stream", ".gz": "application/octet-stream" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1", "--disable-gpu"] });
let pass = 0, fail = 0; const check = (n, ok, x = "") => { if (ok) pass++; else { fail++; console.log("  ✗ " + n + " " + (typeof x === "string" ? x : JSON.stringify(x))); } };
const nap = ms => new Promise(r => setTimeout(r, ms));
const p = await (await b.createBrowserContext()).newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(String(e.message || e))); await p.setViewport({ width: 900, height: 900 });
await p.evaluateOnNewDocument(() => { localStorage.setItem("tp_lang", "en"); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "dolphin", description: "" })); localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1 })); });
await p.goto(base + "/fast-victorious.html?3d=always", { waitUntil: "load" }); await p.waitForFunction(() => window.RaceTrack && window.TPGL && document.getElementById("soloTrack") && document.querySelector("#soloTrack [data-track]"), { timeout: 20000 });
// the choice alone on the page, over whatever else there is
await p.evaluate(async () => {
  const s = document.getElementById("soloTrack"); document.body.appendChild(s); s.classList.remove("solo-only"); s.style.cssText = "display:block!important;position:fixed;left:0;top:0;width:640px;z-index:99999;background:#fff";
  const v = (document.querySelector('script[src*="race-track.js"]').src.split("?")[1]), at = f => new URL(f + "?" + v, location.href).href, { THREE } = await import(at("./podium3d-kit.js")), { makeFilm } = await import(at("./race-fly.js"));
  const cv = document.createElement("canvas"), S = window.__S = { n: 0, busy: 0, bad: 0, hang: 0 }, cars = [{ me: true, root: new THREE.Group(), x: 0, lieDown(){}, feel(){} }]; window.__busy = () => performance.now() < S.busy;
  const gl = { domElement: cv, setPixelRatio(){}, setSize(){}, setRenderTarget(){}, clear(){}, shadowMap: {}, getDrawingBufferSize: v => v.set(960, 540), render(){ if (performance.now() < S.bad) throw new Error("pretended"); if (cv.parentNode) S.n++; } };
  let film = null; const F = makeFilm({ renderer: gl, pMat: { uniforms: { uScale: { value: 1 } } }, busy: __busy, cars: () => cars, def: async id => (await import(at("./race-tracks/" + id + ".js"))).default, paper: () => new THREE.Texture(), ratio: () => 1, clock: () => performance.now() / 1000, always: () => true, calm: () => false,
    take(f){ film = f; }, give(){ film = null; cv.remove(); }, drive(){ if (film) for (const c of cars){ c.x = film.car(c, 0).x; film.stand(c); } } });
  TPGL.awake = () => performance.now() >= S.hang; window.Race3D = Object.assign(window.Race3D || {}, { ok: true, fly: async () => F, calmed: () => !__busy(), want(){}, warm(){} }); window.__F = F;
});
const pick = id => p.evaluate(id => document.querySelector('#soloTrack [data-track="' + id + '"]').click(), id), LIST = await p.evaluate(() => RaceTrack.LIST);
const see = () => p.evaluate(() => { const w = document.querySelector("#soloTrack .tk-win"); return { n: __S.n, live: w.classList.contains("tk-live") && !!w.querySelector(".tk-film canvas"), id: RaceTrack.shown()[0], still: (w.querySelector(".tk-pics").lastElementChild || {}).src, snap: !!w.querySelector(".fly-snap") }; });
/* how long until the picture moves, and does it go on moving */
const moves = async (id, limit = 9000) => { const t = Date.now(); for (;;){ const a = await see(); await nap(120); const c = await see(); if (c.live && c.n > a.n + 1 && c.id === id) break; if (Date.now() - t > limit) return [-1, c]; } const ms = Date.now() - t; await nap(700); const a = await see(); await nap(300); const c = await see(); return [c.live && c.n > a.n + 2 && !c.snap ? ms : -2, c]; };
const went = async (n, id, limit) => { const [ms, s] = await moves(id, limit); check(n + ": the picture moves, and goes on", ms >= 0, [ms, s]); return ms; };
let worst = 0, back = 0; await pick(LIST[1]); await went("the first", LIST[1], 15000);
for (const id of [...LIST.slice(2), LIST[0]]){ await pick(id); worst = Math.max(worst, await went("on to " + id, id)); }
for (const id of ["city", "circuit", "city", "circuit", "beach", "circuit"]){ await pick(id); back = Math.max(back, await went("there and back, " + id, id)); }
for (const id of LIST){ await pick(id); await nap(120); } await went("seven taps in a second", LIST[LIST.length - 1]);
for (const l of [["beach", "harvest", "beach"], ["outback", "blossom", "outback", "blossom"], ["mountain", "mountain", "city", "mountain"]]) for (const gap of [0, 250, 480]){ for (const id of l){ await pick(id); await nap(gap); } await went(l.join(", ") + " every " + gap + " ms", l[l.length - 1]); }
// the race needs its things: the last picture stands, and after two seconds the pictures take turns; then the film goes on
await p.evaluate(() => { __S.busy = performance.now() + 5200; }); await nap(3400); const a = await see(); await nap(1200); check("while the race warms up something still changes in the window", !a.live, a); await went("after the race's things were needed", "mountain");
await p.evaluate(() => { __S.busy = performance.now() + 900; }); await pick("harvest"); await went("a switch while the race's things are needed", "harvest");
await p.evaluate(() => { __S.hang = performance.now() + 5000; }); await nap(3400); check("a chip that hangs: the pictures take over", !(await see()).live, await see()); await went("the chip comes back", "harvest");
await p.evaluate(() => { __S.bad = performance.now() + 600; }); await went("a picture that went wrong", "harvest");
// and if anything else ever stops the film, it starts again by itself
await p.evaluate(() => __F.stop()); const ms = await went("stopped by whatever it may be", "harvest", 6000); check("it is back within three seconds and a half", ms >= 0 && ms < 3500, String(ms));
// in a room, while the others vote: the window goes to what leads, or takes turns between those that are level
await p.evaluate(() => { document.getElementById("soloTrack").remove(); const s = document.getElementById("lobbyTrack"); s.id = "soloTrack_"; s.id = "lobbyTrack"; document.body.appendChild(s); s.style.cssText = "display:block!important;position:fixed;left:0;top:0;width:640px;z-index:99999;background:#fff"; mpState.playerId = "me"; mpState.roomCode = "TEST"; });
const vote = v => p.evaluate(v => { const players = {}; for (const k of ["me", "a", "b", "c", "d"]) players[k] = { name: k, avatarId: "dolphin", online: true }; RaceTrack.lobby({ status: "lobby", round: 1, matchRounds: 3, players, trackVotes: v }); }, v);
const room = async (n, limit = 9000) => { const t = Date.now(); let ok = false, c; while (!ok && Date.now() - t < limit){ const l = () => p.evaluate(() => { const w = document.querySelector("#lobbyTrack .tk-win"); return { n: __S.n, live: w.classList.contains("tk-live") && !!w.querySelector(".tk-film canvas"), id: RaceTrack.shown() }; }); await nap(500); const a = await l(); await nap(250); c = await l(); ok = c.live && c.n > a.n + 2; } check("a room, " + n + ": the picture moves", ok, c); };
await vote({ a: "beach" }); await room("one vote"); await vote({ a: "beach", b: "city" }); await room("two level"); await vote({ a: "beach", b: "city", c: "city" }); await room("one leads"); await vote({ a: "city", b: "city", c: "beach", d: "beach" }); await room("level again");
for (const x of ["circuit", "beach", "city", "beach"]){ await vote({ a: x, b: "city", c: x }); await nap(200); } await room("votes go to and fro"); await vote({ me: "circuit", a: "beach" }); await nap(300); await vote({ me: "beach", a: "beach" }); await room("my own vote, changed at once"); await vote({ a: "beach", b: "city" }); await nap(9000); await room("after the turn to the next of two");
check("no more than three places are kept", await p.evaluate(() => __F.worlds.size) <= 3); check("no errors on the page", !p.errs.filter(e => !/pretended/.test(e)).length, p.errs.slice(0, 3));
await b.close(); srv.close(); console.log("previews: " + pass + " passed, " + fail + " failed (a new track moves after " + worst + " ms at most, one seen before after " + back + ")"); process.exit(fail ? 1 : 0);
