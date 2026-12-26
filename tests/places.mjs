// tests/places.mjs — the picture of the place one votes for in Impostor's lobby runs, however the votes go.
// The owner, 26 December 2026, of the tracks in Fast & Victorious: "when switched into it, the scene is paused or
// something". Impostor's lobby had the same look by another way: votes for one place, another and the first again within
// a second left the still picture lying over a film that ran.
//   one place, another, back at once · seven votes in a second · a film whose clock has stopped starts again by itself
//   node tests/places.mjs   Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x = "") => { if (ok) pass++; else bad.push(n + (x ? ": " + x : "")); };
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("places: NOT RUN, no browser here. After a change to the vote on the place, vote for one, another and the first again at once: the picture must move."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 240000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const p = await b.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message.slice(0, 160))); await p.setViewport({ width: 416, height: 607, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }); await p.evaluateOnNewDocument(pretendFirebase);
await p.evaluateOnNewDocument(() => { try { localStorage.setItem("tp_lang", "en"); localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "turtle", description: "" })); localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: 1e9 } })); } catch(e){}
  // the page's own clock for pictures, which the check can stop as a sleeping window does
  const ask = window.requestAnimationFrame.bind(window); window.HOLD = false; window.LOST = 0; window.requestAnimationFrame = f => { if (window.HOLD && /TPGL|lastDraw/.test(String(f))){ window.LOST++; return 987654; } return ask(f); }; });
const until = (f, ms, ...a) => p.waitForFunction(f, { timeout: ms, polling: 60 }, ...a).then(() => true, () => false);
const vote = (...ids) => p.evaluate(async ids => { for (const id of ids){ impState.roomRef.child("imp/placeVotes/" + impState.playerId).set(id); await new Promise(r => setTimeout(r, 140)); } }, ids);
// the film of this very place is there, nothing lies over it, and it goes on
const runs = (id, ms) => until(id => { const f = Imp3D.film, h = document.querySelector("#imp3d .i3-film"); if (!f || f.cold || Imp3D.place !== id || !h || !h.classList.contains("on")) { window.RUN = null; return false; } if (!window.RUN || RUN.f !== f){ window.RUN = { f, n: 0 }; if (!f.told){ f.told = 1; const s = f.show; f.show = function(){ if (window.RUN && RUN.f === f) RUN.n++; return s.apply(this, arguments); }; } } return RUN.n >= 3; }, ms, id);
const how = () => p.evaluate(() => JSON.stringify({ place: Imp3D.place, film: !!Imp3D.film, cold: Imp3D.film && !!Imp3D.film.cold, on: !!document.querySelector("#imp3d .i3-film.on"), n: window.RUN && RUN.n }));
try {
  await p.goto(base + "/impostor.html?film=light&3d=always", { waitUntil: "load" }); await until(() => typeof impState !== "undefined" && impState.db && RRG.ready, 20000);
  await p.evaluate(() => document.getElementById("impCreateBtn").click()); await until(() => impState.room && window.Imp3D, 20000); await vote("lodge"); check("the lodge runs", await runs("lodge", 40000), await how());
  await vote("camp", "lodge"); check("the lodge, the camp and the lodge again at once: it runs", await runs("lodge", 30000), await how());
  await vote("bridge", "train", "camp", "village", "library", "lodge", "camp"); check("seven votes in a second: the last one runs", await runs("camp", 40000), await how()); await sleep(1500);
  await vote("village", "camp"); check("and there and back once more", await runs("camp", 30000), await how());
  await p.evaluate(() => { window.HOLD = true; }); await until(() => window.LOST > 0, 20000); await p.evaluate(() => { window.HOLD = false; window.RUN = null; }); check("a film whose clock has stopped starts again by itself", await runs("camp", 30000), await how());
  check("no error on the way", !p.errs.length, p.errs.join("; "));
} catch (e){ check("the check ran to its end", false, String(e.stack || e).slice(0, 300)); }
await b.close(); srv.close(); bad.forEach(x => console.log("FAIL  places: " + x)); console.log("places: " + pass + "/" + (pass + bad.length)); process.exit(bad.length ? 1 : 0);
