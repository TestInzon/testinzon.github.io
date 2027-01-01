// tests/shape.mjs — every 3D picture has the shape of the box it stands in, so nobody is squeezed or stretched.
// The owner, 26 December 2026, of the clues in Impostor: "is the camera angle making people look too thin?" The box
// is 300 px high while clues are written and 420 px while they are shown; the picture was measured for the first
// and pulled to the second. In a real browser with the 3D on and the network off:
//   · Impostor, on a phone and on a computer: the lobby, the clues written and shown, the debate and the vote.
//     The page also grows narrower and wider without the window changing, as a side bar or a fold does.
//   · My house: its box pulled lower and wider.
// Fails when the picture's own height and width don't fit its box within two pixels, a dozen pictures after the box
// has changed (Impostor's own pictures are counted, three of them: while the chip is behind, none is drawn at all), or when the camera sees through another shape than the box for more than three. (Counted in pictures: a test
// computer without a graphics chip draws few in a second.)
// Read as text: every other 3D picture either watches its box or measures it before each picture.
//   node tests/shape.mjs [impostor] [house]   Needs a browser, as tests/center.mjs does.   SHOTS=dir keeps pictures.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), only = process.argv.slice(2), shots = process.env.SHOTS;
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x = "") => { if (ok) pass++; else bad.push(n + (x ? ": " + x : "")); };

// ── read as text ──
const read = f => fs.readFileSync(path.join(root, f), "utf8");
for (const [file, what] of [["impostor-3d/game.js", /new ResizeObserver\([^\n]*holder/], ["podium3d.js", /new ResizeObserver\(function\(\)\{ size\(S\)/], ["race3d.js", /new ResizeObserver\(resize\)\.observe\(host\)/], ["avatar3d.js", /new ResizeObserver\(fit\)[^\n]*observe\(stage\)/], ["race-fly.js", /w !== on\.w \|\| h !== on\.h/], ["house.js", /new ResizeObserver\(size\)\.observe\(\$\("hsView"\)\)/], ["garage-visit.js", /new ResizeObserver\(size\)\.observe\(\$\("hsView"\)\)/], ["square-walk.js", /function picture\([^\n]*\n\s*size\(\);/], ["reef.js", /last = n; size\(\);/]]) check(file + " watches the box its picture stands in", what.test(read(file)));
const draws = fs.readdirSync(root).concat(fs.readdirSync(path.join(root, "impostor-3d")).map(f => "impostor-3d/" + f)).filter(f => /\.js$/.test(f) && /setSize\(|setDrawingBufferSize\(|TPGL\.size\(/.test(read(f)));
const KNOWN = ["app-common.js", "avatar3d.js", "blessings3d.js", "house3d.js", "podium3d-scene.js", "podium3d-side.js", "race-fly.js", "race3d.js", "reef.js", "square-walk.js", "stamp-cine3d.js", "impostor-3d/film.js"]; // sized by the files above; Stamp's film and its blessings fill the window and go by its size; the village and its reef measure their box before every picture
check("no new 3D picture that this check doesn't know (add it here, with who watches its box)", draws.every(f => KNOWN.includes(f)), draws.filter(f => !KNOWN.includes(f)).join());

let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("shape: NOT RUN in a browser, none here. After a change to a 3D picture or its box, play a round of Impostor in 3D and look whether faces stay round in every part."); process.exit(bad.length ? 1 : 0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 240000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
async function open(file, view){
  const p = await (await b.createBrowserContext()).newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message.slice(0, 160))); await p.setViewport(view); await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem("tp_lang", "en"); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "turtle", description: "" })); localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: 1e9 } })); } catch(e){}
    // every 3D picture, each time the page is drawn: how far is it from its box, and for how many pictures has the box had this size?
    window.SHAPE = { off: {}, seen: {}, had: {} }; const box = new WeakMap(); let lived = 0; setInterval(() => lived++, 100); /* tenths of a second in which the page got to its own clocks: a stop of a busy computer counts for one */ const look = () => { requestAnimationFrame(look); for (const c of document.querySelectorAll("canvas")){ if (!c.dataset.size && !c.dataset.film && c.id !== "hsCanvas") continue; const w = c.clientWidth, h = c.clientHeight; if (!w || !h) continue; const k = w + "x" + h, was = box.get(c), now = performance.now(); if (!was || was.k !== k){ box.set(c, { k, at: now, n: 0, lived }); continue; } const f = window.Imp3D && Imp3D.film, ours = f && f.renderer && f.renderer.domElement === c, pic = ours ? f.renderer.info.render.frame : -1; if (c.dataset.film && (!ours || f.cold) || ours && pic === was.pic) continue; /* Impostor's stands ready, empty, while its first film is made (v2.639.0): no shape to look at yet */ was.pic = pic; was.n++; if (f && f.w && !f.cold && c.closest("#imp3d, #imp3dFull") && was.n > 3 && Math.abs(f.h / f.w * w - h) > 2) SHAPE.off["camera"] = k + " seen as " + f.w + "x" + f.h; if (was.n < (ours ? 3 : 12) || now - was.at < 400 || lived - was.lived < 4) continue;
      const st = document.getElementById("stageRoot"), name = (c.closest("#imp3dFull") ? "whole window" : c.closest("#imp3d") ? "picture" : c.id || "podium") + " " + (st ? (st.dataset.stage || "") + " " + (st.dataset.beat || "") : "house"), d = Math.abs(c.height / c.width * w - h); SHAPE.seen[name] = SHAPE.had[name] = k; if (d > 2) SHAPE.off[name] = k + " drawn as " + c.width + "x" + c.height; } }; look(); });
  await p.goto(base + "/" + file, { waitUntil: "load" }); return p;
}
const until = (p, f, ms, ...a) => p.waitForFunction(f, { timeout: ms, polling: 80 }, ...a).then(() => true, () => false);
// waits for a part to have been seen, or for the round to have gone on without it: on a slow computer it does
const seen = (p, ...names) => until(p, (names) => names.some(n => SHAPE.seen[n]) || !names.some(n => n.endsWith(" " + document.getElementById("stageRoot").dataset.beat)), 90000, names);
const shot = async (p, n) => { if (shots) await p.screenshot({ path: path.join(shots, n + ".png") }); };

async function impostor(say, view){
  const p = await open("impostor.html?film=light&3d=always", view); await until(p, () => typeof impState !== "undefined" && impState.db && RRG.ready, 20000);
  await p.evaluate(() => document.getElementById("impCreateBtn").click()); await until(p, () => impState.room && window.Imp3D, 20000); await p.evaluate(() => { for (const l of ["medium", "easy", "easy", "hard"]) impAddBot(l); impState.roomRef.child("imp/placeVotes/" + impState.playerId).set("village"); });
  check(say + "the film is drawn", await until(p, () => Imp3D.film && !Imp3D.film.cold && Imp3D.place === "village", 60000)); await sleep(1200);
  await p.evaluate(() => document.getElementById("mpStartBtn").click()); await until(p, () => impState.room.status === "playing" && impHostDeal() && impState.room.imp.phase === "clues", 90000);
  await p.evaluate(() => { document.querySelectorAll("#impCine button").forEach(q => /skip/i.test(q.id + q.className + q.textContent) && q.click()); }); await until(p, () => document.getElementById("impCine").hidden, 90000); await sleep(1300); await shot(p, say.trim() + "-write");
  await p.evaluate(() => { const R = impState.room, up = {}; for (const id of Object.keys(R.players)) if (!(R.imp.clues || {})[id]) up["imp/clues/" + id] = { text: ["river", "shines", "mountain", "offspring", "bread"][Object.keys(up).length % 5], at: 1 }; impState.roomRef.update(up); });
  check(say + "the clues are shown", await until(p, () => document.getElementById("stageRoot").dataset.beat === "reveal" && document.getElementById("impCine").hidden && Imp3D.film.last.k === "clue", 90000)); await seen(p, "picture round reveal"); await sleep(600); await shot(p, say.trim() + "-clue");
  // the page changes its width while the window doesn't
  await p.evaluate(() => { document.getElementById("imp3d").style.maxWidth = "300px"; delete SHAPE.seen["picture round reveal"]; }); await seen(p, "picture round reveal"); await p.evaluate(() => { document.getElementById("imp3d").style.maxWidth = ""; });
  check(say + "the talk", await until(p, () => impState.room.imp.phase === "debate" && document.getElementById("impCine").hidden, 90000)); await seen(p, "picture round debate"); await sleep(300); await shot(p, say.trim() + "-talk");
  await p.evaluate(() => impAdvanceToVote()); await until(p, () => impState.room.imp.phase === "vote" && document.getElementById("impCine").hidden, 90000); await seen(p, "picture round vote", "picture round steal", "whole window round steal"); await shot(p, say.trim() + "-vote");
  const r = await p.evaluate(() => SHAPE); if (process.env.SHOW) console.log(say, r); check(say + "seen in every part", ["picture round reveal", "picture round debate"].every(k => r.had[k]), Object.keys(r.had).join("; ")); check(say + "every picture has the shape of its box", !Object.keys(r.off).length, JSON.stringify(r.off)); check(say + "no error on the way", !p.errs.length, p.errs.join("; ")); await p.close();
}
async function house(){
  const p = await open("house.html", { width: 1280, height: 850, deviceScaleFactor: 1 }); check("My house is drawn", await until(p, () => document.querySelector("#hsView.is-3d canvas"), 90000)); await sleep(1500);
  for (const css of ["height:300px", "height:520px;max-width:420px", ""]){ await p.evaluate(c => { document.getElementById("hsView").style.cssText = c; }, css); await sleep(1300); const got = () => p.evaluate(() => { const c = document.querySelector("#hsView canvas"); return [c.clientWidth, c.clientHeight, c.width, c.height]; }); let d = await got(); for (let k = 0; k < 40 && Math.abs(d[3] / d[2] * d[0] - d[1]) > 2; k++){ await sleep(500); d = await got(); } /* a busy computer paints its next picture late */ check("My house, " + (css || "as it was") + ": the picture has the shape of its box", Math.abs(d[3] / d[2] * d[0] - d[1]) <= 2, d.join()); }
  await p.close();
}
const want = n => !only.length || only.includes(n), jobs = []; if (want("impostor")) jobs.push(() => impostor("phone ", { width: 416, height: 780, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }), () => impostor("computer ", { width: 1280, height: 900, deviceScaleFactor: 1 })); if (want("house")) jobs.push(house);
// one after the other: three 3D pages at once draw so slowly here that a round runs away before its picture was seen a dozen times
for (const go of jobs) await go().catch(e => check("the check ran to its end", false, String(e.stack || e).slice(0, 400))); await b.close(); srv.close();
bad.forEach(x => console.log("FAIL  shape: " + x)); console.log("shape: " + pass + "/" + (pass + bad.length)); process.exit(bad.length ? 1 : 0);
