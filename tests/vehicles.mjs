// tests/vehicles.mjs — the vehicles in the race, as they behave, never how they look: so it runs unchanged on
// new models (the owner, 25 Dec 2026: "Stress test the vehicles as well in the games if theyre working well.
// But I guess the 3d blender changes will also change them"). How they look: 13pages/3d-check.md.
// Ten racers, every vehicle twice, on all seven tracks, with the page's own race and nothing painted:
//  · what somebody picked is what they ride, in 3D and on the flat road, the same one for two people too;
//  · it changes under way without the racer moving, and an unknown one is the character's own car;
//  · the same progress is the same place on the road, whatever carries it, to the finish;
//  · changing it again and again leaves nothing behind in memory;
//  · without the vehicles' file, or without 3D, the flat road is there and shows them.
//   node tests/vehicles.mjs [ko]   Needs a browser, as tests/center.mjs does.
// (v2.399.0) Its guest has met shells and has today's: the first ones ever bring a pop-up over the page (tests/bell.mjs looks at how they come).
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), LANG = process.argv.includes("ko") ? "ko" : "en";
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("vehicles: NOT RUN, no browser here. After a change to a vehicle, race with every one of them."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : ": " + JSON.stringify(x).slice(0, 500))); if (process.env.TP_SAY) console.log(ok ? "ok  " : "BAD ", n, x === undefined ? "" : JSON.stringify(x).slice(0, 500)); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url).split("?")[0]); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 240000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--disable-background-timer-throttling", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
  ...(process.argv.includes("no3d") ? [] : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]), "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
async function page(o = {}){
  const p = await (await b.createBrowserContext()).newPage(); await p.setViewport({ width: 1200, height: 800 }); p.errs = []; p.on("pageerror", e => p.errs.push(e.message.slice(0, 200)));
  if (o.miss){ await p.setRequestInterception(true); p.on("request", q => o.miss.test(q.url()) ? q.abort() : q.continue()); }
  await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument((lang, o) => { localStorage.setItem("tp_lang", lang); localStorage.getItem("tp_house_guest") || localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })), localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "turtle", description: "" }));
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C) ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"].forEach(f => { C.prototype[f] = function(){}; });
    if (o.flat){ const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(k){ return /webgl/.test(k) ? null : g.apply(this, arguments); }; } }, LANG, o);
  await p.goto(base + "/fast-victorious.html?3d=always", { waitUntil: "load" });
  if (o.miss) for (let i = 0; i < 160 && !await p.evaluate(() => !!document.querySelector("#tpAgain button")).catch(() => false); i++) await sleep(400);   // it opens again by itself, a few times (v2.365.0), then says so and goes on
  await p.evaluate(() => {   // a road of our own, and ten people on it
    const box = document.createElement("div"); box.className = "racebar"; box.id = "vroad"; box.style.cssText = "position:absolute;left:0;top:0;width:1000px;z-index:9999"; document.body.appendChild(box); soloMatch = { startAt: Date.now(), round: 1, total: 1 };
    window.VW = { paints: [""].concat(Object.keys(TPShellsCore.PAINTS)), kinds: ["car"].concat(Object.keys(TPShellsCore.RIDES)), ids: AVATARS.map(a => a.id).filter(id => TPShellsCore.COLS[id]) };
    window.vrows = (p, turn) => VW.ids.slice(0, 10).map((id, i) => { const k = VW.kinds[(i + (turn || 0)) % VW.kinds.length], v = typeof p === "function" ? p(i) : p, c = VW.paints[(i * 2 + (turn || 0) % 3) % VW.paints.length]; return { id: "r" + i, name: "R" + i, avatarId: id, me: i === 0, team: 0, look: k === "car" && !c ? null : Object.assign(k === "car" ? {} : { ride: "v-" + k }, c ? { paint: c } : {}), coat: c ? TPShellsCore.PAINTS[c][0] : "", p: v, finished: v >= 1, road: 60, want: k }; });
    window.vpaint = rows => rrgRacePaint(document.getElementById("vroad"), rows, 60);
  });
  return p;
}
const lone = page({ miss: /vehicles3d\.js/ });   // takes its time, beside the rest
// ── 3D: every vehicle, every track ──
const p = await page(); if (!await p.waitForFunction(() => window.Race3D, { timeout: 30000 }).then(() => 1, () => 0)) await p.evaluate(() => rrgRace3DLoad());
if (!await p.waitForFunction(() => window.Race3D && Race3D.ok, { timeout: 30000 }).then(() => 1, () => 0)) check("3D starts here", false, p.errs);
else {
  const tracks = fs.readdirSync(path.join(root, "race-tracks")).map(f => f.replace(".js", "")).filter(f => !process.env.TP_ONLY || process.env.TP_ONLY.split(",").includes(f)), t0 = Date.now(); let kinds = 0, first = true;
  for (const [n, id] of tracks.entries()){
    const r = await p.evaluate(async (id, n) => { const s = ms => new Promise(r => setTimeout(r, ms)), road = document.getElementById("vroad"); road.hidden = true; await s(60); soloMatch = { startAt: Date.now(), round: 1, total: 1 }; RaceMotion.clear(); RaceTrack.want = () => {}; await Race3D.want(id, 0, 1);
      const rows = vrows(0, n); for (let i = 0; i < 60 && !Race3D.ready(rows); i++){ await Race3D.warm(rows, () => true, 60); await s(100); } const ready = Race3D.ready(rows); vpaint(rows); await s(2300); const drawn = road.classList.contains('r3d');
      const on = rows.map(x => (Race3D.riding(x.id) || {}).ride), coats = rows.filter(x => (Race3D.riding(x.id) || {}).paint !== x.coat).length, seated = rows.filter(x => !(Race3D.riding(x.id) || {}).seated).length;
      // the same words typed by all: the same place, whatever carries them, at any moment
      let apart = 0, most = 0; const wide = () => { const w = rows.map(r => Race3D.where(r.id)); return Math.max(...w) - Math.min(...w); }; for (let i = 0; i < 60 && wide() > .004; i++) await s(100);   // out of the garage, lane by lane
      for (const q of [.1, .35, .6, .85]){ vpaint(vrows(q, n)); for (let k = 0; k < 4; k++){ await s(90); const now = performance.now(), x = rows.map(r => RaceMotion.at(r.id, now).x), w = rows.map(r => Race3D.where(r.id)); apart = Math.max(apart, Math.max(...x) - Math.min(...x)); most = Math.max(most, Math.max(...w) - Math.min(...w)); } }
      return { coats, drawn, place: Race3D.place()[0], ready, on, want: rows.map(x => x.want), seated, apart, most, kinds: VW.kinds.length }; }, id, n);
    kinds = r.kinds; check(id + ": is the road, and it is ready with ten on it", r.place === id && r.ready && r.drawn, [r.place, r.ready, r.drawn]); check(id + ": everybody rides what they picked, two on the same kind too", r.on.join() === r.want.join(), [r.on, r.want]);
    check(id + ": in the paint they chose, and nobody else in it", !r.coats, r.coats); check(id + ": and somebody sits on each", !r.seated, r.seated); check(id + ": the same progress is the same place on the road", r.apart < 1e-9 && r.most < .004, [r.apart, r.most]);
  }
  // home: in the order they finished, and as soon with one vehicle as with another
  const home = await p.evaluate(async n => { const s = ms => new Promise(r => setTimeout(r, ms)), all = []; for (const turn of [n, n + 2]){ soloMatch = { startAt: Date.now() + turn, round: 1, total: 1 }; RaceMotion.clear(); vpaint(vrows(.8, turn)); await s(1500); const rows = vrows(1, turn), at = {}, t0 = performance.now(); rows.forEach((r, i) => { r.homeAt = 5e12 + (i * 7) % 10; }); vpaint(rows);
    while (performance.now() - t0 < 6000 && Object.keys(at).length < 10){ rows.forEach(r => { if (!at[r.id] && RaceMotion.at(r.id, performance.now()).x > .9994) at[r.id] = Math.round(performance.now() - t0); }); await s(8); } all.push(rows.map(r => at[r.id])); } return all; }, tracks.length - 1);
  const order = a => a.map((t, i) => [t, (i * 7) % 10]).sort((x, y) => x[0] - y[0]).map(x => x[1]).join(); check("home in the order they finished, whatever they ride", home.every(a => a.every(Boolean) && order(a) === "0,1,2,3,4,5,6,7,8,9"), home);
  check("and as soon with one vehicle as with another", home[0].every((t, i) => Math.abs(t - home[1][i]) < 120), home);
  // changed under way, again and again
  const ch = await p.evaluate(async () => { const s = ms => new Promise(r => setTimeout(r, ms)); soloMatch = { startAt: Date.now(), round: 1, total: 1 }; RaceMotion.clear(); let rows = vrows(.4, 0); document.getElementById("vroad").hidden = true; await s(80); for (let i = 0; i < 60 && !Race3D.ready(vrows(0, 0)); i++){ await Race3D.warm(vrows(0, 0), () => true, 60); await s(100); } vpaint(rows); await s(3000); const was = Race3D.where("r3"), off = () => Math.abs(Race3D.where("r3") - RaceMotion.at("r3", performance.now()).x);
    let jump = 0, wrong = 0; const geos = []; for (let t = 1; t <= 60; t++){ rows = vrows(.4, t); vpaint(rows); await s(110); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); jump = Math.max(jump, off()); rows.forEach(r => { if (Race3D.riding(r.id).ride !== r.want) wrong++; }); if (t % 5 === 0){ await s(400); geos.push(Race3D.info().geos); } }
    const odd = vrows(.4, 0); odd[2].look = { ride: "v-balloon" }; odd[3].look = { ride: "nonsense" }; odd[4].look = {}; vpaint(odd); await s(200); return { was, jump, wrong, geos, odd: [2, 3, 4].map(i => Race3D.riding("r" + i).ride) }; });
  check("another vehicle under way: the right one, and nobody moves for it", !ch.wrong && ch.jump < .02, ch); check("one nobody knows, or none: the character's own car", ch.odd.every(x => x === "car"), ch.odd);
  // the same vehicles and paints come round every 15 changes: the fourth lap keeps no more than the third (on a busy computer the first two are still loading)
  check("changed 600 times: once everybody has had every vehicle in their three paints, nothing more is kept", Math.max(...ch.geos.slice(-3)) <= Math.max(...ch.geos.slice(-6, -3)) * 1.05 + 10, ch.geos)      /* lap against lap, each at its fullest: one count alone may fall just while a picture is made */;
  // what ten of one kind ask of a phone, beside ten cars: how much there is to draw
  const cost = await p.evaluate(async () => { const s = ms => new Promise(r => setTimeout(r, ms)), out = {}; for (const k of VW.kinds){ const rows = vrows(.4, 0).map(r => Object.assign(r, { look: k === "car" ? null : { ride: "v-" + k } })); vpaint(rows); await s(1300); const i = Race3D.info(); out[k] = [i.draws, Math.round(i.tris / 1000)]; } return out; });
  check("ten of a kind are no more than half as much again to draw as ten cars", Object.values(cost).every(c => c[1] <= cost.car[1] * 1.5 && c[0] <= cost.car[0] * 1.5), cost); console.log("  to draw, ten of each: " + Object.entries(cost).map(([k, c]) => `${k} ${c[1]}k triangles in ${c[0]} calls`).join(", "));
  const pk = await p.evaluate(async () => VW.kinds.concat("nope").map(k => { try { const g = Race3D.parked("koala", k === "car" ? "" : k); return !!g && g.children.length > 1; } catch(e){ return String(e); } })); check("each can stand parked beside the podium", pk.every(x => x === true), pk);
  check("no fault in the page", !p.errs.length, p.errs); console.log(`  ${tracks.length} tracks, ${kinds} kinds of vehicle, ten racers, ${Math.round((Date.now() - t0) / 1000)} s`);
}
await p.close();
// ── Flat: without 3D, and without the vehicles' own file ──
const flat = q => q.evaluate(async () => { const s = ms => new Promise(r => setTimeout(r, ms)), out = {}; for (let t = 0; t < 5; t++){ const rows = vrows(.1 * t, t); vpaint(rows); await s(80); const road = document.getElementById("vroad"); out.deep = road.classList.contains("r3d"); out.n = road.querySelectorAll(".rb-marker").length; rows.forEach((r, i) => { const m = [...road.querySelectorAll(".rb-marker")].find(x => x._id === r.id), v = m && m.dataset.veh; if (!m || (r.want === "car" ? VW.kinds.slice(1).some(k => v.startsWith(k + "|")) : !v.startsWith(r.want + "|" + r.avatarId)) || r.coat !== ((v.split("|")[2] || "").split(",")[0]) || !m.querySelector(".rb-rig svg")) (out.wrong = out.wrong || []).push([r.avatarId, r.want, v]); }); } return out; });
const f = await page({ flat: true }); const fl = await flat(f); check("without 3D: ten on the flat road, each on what they picked", !fl.deep && fl.n === 10 && !fl.wrong, fl); check("without 3D: no fault", !f.errs.length, f.errs); await f.close();
const g = await lone; const gl = await flat(g); check("the vehicles' file doesn't come: the flat road, and everybody on it", !gl.deep && gl.n === 10 && !gl.wrong, gl); check("the vehicles' file doesn't come: the page goes on", await g.evaluate(() => !!document.getElementById("modeSoloBtn") && !document.getElementById("modeSoloBtn").disabled) && !g.errs.some(e => !/Failed to fetch|import/i.test(e)), g.errs);
await b.close(); srv.close(); bad.forEach(x => console.log("FAIL  " + x)); console.log(`vehicles: ${pass} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
