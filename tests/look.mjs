// tests/look.mjs — what somebody chose for their character arrives whole in every scene: the eyes, the colour, the accessories, the
// vehicle and its paint. The owner, 26 December 2026, of green eyes that were brown in Home's garage: "Also the new eyes are meant to be
// green but not showing in the homepage". Home had put its look together from parts and forgotten one.
// A pretend account that has chosen every part there is opens each page that draws a character, in a real browser with the 3D on and the
// network off. characters3d.js is served with one line more that writes down every character made and the look it was given:
//   · nobody of theirs is ever made with a part missing (a new part of a look goes into MINE below, then it is asked for everywhere);
//   · the face is drawn close up twice, with its eyes as the scene has them and with the usual ones: the difference is the iris, and it is green;
//   · every small picture of them on the page has the green eyes too;
//   · on Home other eyes, picked behind the photo, show at once, and what Home keeps from last time is never one with the old eyes.
//   LOOK=bare: the same for somebody who took everything off
//   node tests/look.mjs [home|house|visit|showdown|stamp|impostor]   Needs a browser, as tests/center.mjs does.   SHOTS=dir keeps the faces.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), only = process.argv.slice(2), shots = process.env.SHOTS;
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : ": " + (typeof x === "string" ? x : JSON.stringify(x)).slice(0, 600))); if (process.env.TP_SAY) console.log(ok ? "ok  " : "BAD ", n, x === undefined ? "" : JSON.stringify(x).slice(0, 400)); };
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("look: NOT RUN, no browser here. After a change to a scene, look whether the eyes, the colour, the accessories and the vehicle you chose are on your character there."); process.exit(0); }
const WHO = "magpie", ID = "maggie", UID = "pretend00000000000000mine1", FRIEND = "pretend0000000000000friend";
const BARE = process.env.LOOK === "bare";      // with nothing on at all ("None", the owner, 28 Dec 2026): the same everywhere, and nothing of their own comes back
const MINE = { col: "c-magpie-sky", ...(BARE ? {} : { acc: { "a-magpie-scarf": "sun" } }), off: "magpie", skin: "s-magpie-first", ride: "v-motorbike", paint: "mint", eye: "green" };
const HOUSE = { told: 1, purse: { earned: 9000, spent: 0, today: 0, dayAt: 1 }, owned: { "s-magpie-first": 80, "c-magpie-sky": 1, "c-magpie-sun": 1, "a-magpie-scarf": 1, "v-motorbike": 1, "p-motorbike-mint": 1 }, worn: { magpie: { col: "sky", ...(BARE ? {} : { acc: { scarf: "sun" } }), off: 1, skin: "first" } }, ride: "motorbike", paint: { motorbike: "mint" } };
const SPY = `{ const c = new Character(e, m, o); (globalThis.TPCast = globalThis.TPCast || []).push({ id, look: JSON.parse(JSON.stringify(o.look || null)), c }); c.mesh.onBeforeRender = (R, S, C) => { if (!globalThis.TPLooking) c.seen = { R, S, C }; }; return c; }`;
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); if (/\/characters3d\.js$/.test(f)) return r.end(fs.readFileSync(f, "utf8").replace("return new Character(e, m, o);", SPY)); fs.createReadStream(f).pipe(r); });
check("characters are still made in one place", fs.readFileSync(path.join(root, "characters3d.js"), "utf8").split("return new Character(e, m, o);").length === 2 && fs.readFileSync(path.join(root, "characters3d.js"), "utf8").split("new Character(").length === 4);      // the others: the bare body that openings are cut on, which nobody sees, and loadFolk() for merchants and the guide, who are no player's
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 400000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--autoplay-policy=no-user-gesture-required", "--disable-background-timer-throttling", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
async function open(file, o = {}){
  const p = await (await b.createBrowserContext()).newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message.slice(0, 200))); await p.setViewport({ width: 860, height: 760, deviceScaleFactor: 1 }); await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument((UID, FRIEND, WHO, MINE, HOUSE, o) => {
    const now = Date.now(), profile = { username: "Grace", displayName: "Grace", avatarId: WHO, look: MINE, createdAt: 1 }, u = { uid: UID, isAnonymous: false, displayName: "Grace", email: "g@example.com", emailVerified: true, providerData: [{ providerId: "google.com" }], metadata: {}, getIdToken: () => Promise.resolve("x"), getIdTokenResult: () => Promise.resolve({ claims: {} }), reload: () => Promise.resolve() };
    firebase.auth().currentUser = u; __tree.usernames = { grace: UID };
    __tree.users = { [UID]: { profile, house: Object.assign({ gift: { n: 1, k: Math.floor((now - new Date().getTimezoneOffset() * 6e4) / 864e5), at: now, a: 5 } }, HOUSE), friends: { [FRIEND]: true }, prefs: { tips: false, homeRoom: true } }, [FRIEND]: { profile: { username: "Hope", displayName: "Hope", avatarId: WHO, look: MINE, home: { rug: "cloud" } }, friends: { [UID]: true } } };
    try { localStorage.setItem("tp_acct_homeRoom", "true"); localStorage.setItem("tp_lang", "en"); if (o.visit) sessionStorage.setItem("tp_visit", FRIEND), localStorage.setItem("tp_visit", FRIEND); } catch(e){}
    window.TPHome3D = 1;
    // only while a face is looked at is anything painted, or this computer would be all day at it
    if (o.blind) for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C) ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"].forEach(f => { const own = C.prototype[f]; C.prototype[f] = function(){ if (window.TPLooking) return own.apply(this, arguments); }; });
  }, UID, FRIEND, WHO, MINE, HOUSE, o);
  await p.goto(base + "/" + file, { waitUntil: "load" }); return p;
}
const until = (p, f, ms, ...a) => p.waitForFunction(f, { timeout: ms, polling: 100 }, ...a).then(() => true, () => false);
// the face of theirs that a scene drew last, close up, twice: what differs is the iris
const face = p => p.evaluate(async ID => {
  const L = (window.TPCast || []).filter(x => x.id === ID && x.c.seen && x.look), x = L[L.length - 1]; if (!x) return null; const T = await import("./vendor/three-0.160.0.module.min.js"), { R, S } = x.c.seen, u = x.c.material.userData.u, N = 320;
  const at = new T.Vector3(), q = new T.Quaternion(), k = new T.Vector3(), H = x.c.bones.head; S.updateMatrixWorld(true); H.matrixWorld.decompose(at, q, k); const mid = new T.Vector3(0, .3, .1).applyMatrix4(H.matrixWorld), cam = new T.PerspectiveCamera(34, 1, .02, 60); cam.position.set(0, .3, 2.1).applyMatrix4(H.matrixWorld); cam.lookAt(mid); cam.updateMatrixWorld();
  // nobody blinks, nothing stands before the face, and a film that is still at the river has its hall shown for it
  u.uLidL.value.x = u.uLidR.value.x = 0; const hid = [], up = []; for (let a = x.c.mesh; a; a = a.parent) if (!a.visible){ up.push(a); a.visible = true; } S.traverse(o => { if (o.isMesh && o.visible && !(o === x.c.mesh || o === x.c.root)){ let a = o; while (a && a !== x.c.root) a = a.parent; if (!a){ hid.push(o); o.visible = false; } } });
  const cull = x.c.mesh.frustumCulled; x.c.mesh.frustumCulled = false;
  const t = new T.WebGLRenderTarget(N, N), was = R.getRenderTarget(), take = () => { R.setRenderTarget(t); R.clear(); R.render(S, cam); const d = new Uint8Array(N * N * 4); R.readRenderTargetPixels(t, 0, 0, N, N, d); return d; };
  window.TPLooking = 1; const A = take(), I = u.uIrisC.value.clone(), W = u.uIrisLow.value.clone(); u.uIrisC.value.set("#3a1802"); u.uIrisLow.value.set("#7c4a28"); const B = take(); u.uIrisC.value.copy(I); u.uIrisLow.value.copy(W); R.setRenderTarget(was); window.TPLooking = 0; x.c.mesh.frustumCulled = cull; hid.forEach(o => { o.visible = true; }); up.forEach(o => { o.visible = false; }); t.dispose();
  let n = 0; const a = [0, 0, 0], c = [0, 0, 0]; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 24){ n++; for (let j = 0; j < 3; j++){ a[j] += A[i + j]; c[j] += B[i + j]; } }
  const cv = document.createElement("canvas"); cv.width = cv.height = N; const g = cv.getContext("2d"), im = g.createImageData(N, N); for (let y = 0; y < N; y++) im.data.set(A.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; g.putImageData(im, 0, 0);
  return { n, green: a.map(v => Math.round(v / (n || 1))), usual: c.map(v => Math.round(v / (n || 1))), pic: cv.toDataURL("image/png") };
}, ID).catch(e => ({ err: String(e).slice(0, 300) }));
const told = f => !!f && f.n > 150 && f.green[1] > f.green[0] + 6 && f.green[1] > f.usual[1] + 20;
async function eyes(p, say){ let f = null; for (let i = 0; i < 14 && !told(f); i++){ if (i) await sleep(1500); f = await face(p); }   // a film may be between two shots, or its light still going up: in the dark no colour can be told
  if (f && f.pic && shots) fs.writeFileSync(path.join(shots, say.replace(/\W+/g, "-") + ".png"), Buffer.from(f.pic.split(",")[1], "base64")); if (f) delete f.pic; check(say + ": the eyes are drawn green", told(f), f || "nobody of theirs is drawn"); return f; }
const SMALL = (WHO) => [...document.querySelectorAll('img[src*="' + WHO + '"]')].filter(i => i.checkVisibility() && /avatars\//.test(i.getAttribute("src")) && !i.closest(".car, .stage-decor")).map(i => i.getAttribute("src")).filter(s => !/green/.test(s));
// everyone of theirs made on this page so far had every part
async function whole(p, say){ const r = await p.evaluate((ID, MINE) => { const L = (window.TPCast || []).filter(x => x.id === ID), key = v => JSON.stringify(v, Object.keys(v || {}).concat(Object.keys((v || {}).acc || {})).sort()); return { made: L.filter(x => x.look).length, less: [...new Set(L.filter(x => x.look).flatMap(x => Object.keys(MINE).filter(k => key({ v: x.look[k], ...(x.look[k] || {}) }) !== key({ v: MINE[k], ...(MINE[k] || {}) }))))] }; }, ID, MINE);
  if (BARE){ const on = await p.evaluate(ID => (window.TPCast || []).filter(x => x.id === ID && x.look && (x.c.own || x.c.acc.length)).length, ID); check(say + ": nothing on", !on, on); }
  check(say + ": drawn in 3D with a look", r.made > 0, r); check(say + ": no part of the look is missing", !r.less.length, r.less.join(", ")); const s = await p.evaluate(SMALL, WHO); check(say + ": the small pictures have the green eyes", !s.length, s); check(say + ": no fault in the page", !p.errs.length, p.errs); }
const drawn = (p, ms = 90000) => until(p, ID => (window.TPCast || []).some(x => x.id === ID && x.look && x.c.seen), ms, ID);

async function home(){
  const p = await open("home.html"); check("Home: the garage comes", await until(p, () => document.querySelector("#homeRoom.is-3d"), 90000)); await sleep(6500); await eyes(p, "Home"); await whole(p, "Home");
  const name = () => p.evaluate(() => (JSON.parse(localStorage.getItem("tp_home_room") || "{}").n || "")); check("Home: what it keeps for next time knows the eyes", /"eye":"green"/.test(await name()), await name());
  // other eyes from the window behind the photo: at once, and the kept picture with the old ones is not shown again
  const to = await p.evaluate(async () => { const n = TPCast.length; await RRG.saveProfile({ eye: "blue" }); document.dispatchEvent(new CustomEvent("tp-character", { detail: { id: "magpie", eye: "blue" } })); const t = Date.now(); while (Date.now() - t < 15000 && !TPCast.slice(n).some(x => (x.look || {}).eye === "blue" && x.c.seen)) await new Promise(r => setTimeout(r, 50)); return { ms: Date.now() - t, eyes: TPCast.slice(n).map(x => (x.look || {}).eye), kept: document.getElementById("hrKept").hidden }; });
  check("Home: other eyes show at once", to.eyes.join() === "blue" && to.ms < 12000, to); check("Home: the picture with the old eyes is put away", to.kept, to); await p.close();
}
async function house(){
  const p = await open("house.html"); check("My house: the garage comes", await until(p, () => document.querySelector("#hsView.is-3d"), 90000)); await sleep(1500); await eyes(p, "My house"); await whole(p, "My house");
  for (const tab of ["wardrobe", "badges", "shells"]){ await p.evaluate(t => { const e = document.querySelector('[data-hs-tab="' + t + '"]'); if (e) e.click(); }, tab); await sleep(1800); await whole(p, "My house, " + tab); }
  await eyes(p, "My house after every part of it"); await p.close();
}
async function visit(){ const p = await open("house.html#visit", { visit: true }); check("a friend's garage comes", await until(p, () => document.querySelector("#hsView.is-3d"), 90000)); await sleep(1000); await eyes(p, "a friend's garage"); await whole(p, "a friend's garage"); await p.close(); }
const setting = p => p.evaluate(() => { const set = (i, v) => { const e = document.getElementById(i); if (e){ e.value = String(v); e.dispatchEvent(new Event("change", { bubbles: true })); } }; set("chapterSel", 1); set("endChapterSel", 1); set("fromSel", 1); set("toSel", 1); });
async function typing(FV){
  const say = FV ? "Fast & Victorious" : "Stamp the Word", p = await open((FV ? "fast-victorious" : "stamp") + ".html?3d=always&film=full", { blind: true }); await until(p, () => typeof mpState !== "undefined" && mpState.enabled && RRG.ready, 30000); await sleep(1500);
  await p.mouse.click(3, 420); await p.evaluate(() => document.getElementById("modeMultiBtn").click()); await until(p, () => mpState.serverOffsetMs !== null, 15000); await sleep(400); await setting(p); await p.evaluate(() => document.getElementById("mpCreateBtn").click());
  if (!await until(p, () => mpState.active && mpState.room && mpState.room.status === "lobby", 30000)){ check(say + ": a room opens", false, p.errs); return p.close(); }
  await sleep(1200); await whole2(p, say + ", lobby"); await p.evaluate(async () => { mpAddBot("hard"); await new Promise(r => setTimeout(r, 400)); mpState.roomRef.child("settings/roundLenSec").set(60); mpState.roomRef.child("matchRounds").set(1); mpState.roomRef.child("settings/roundsTotal").set(1); mpState.roomRef.child("settings/matchRounds").set(1); }); await sleep(6000);
  await p.evaluate(() => document.getElementById("mpStartBtn").click()); check(say + ": somebody of theirs is drawn as it starts", await drawn(p)); await sleep(2500); await eyes(p, say + ", " + (FV ? "the start line" : "the film")); 
  await until(p, () => mpState.room && mpState.room.status === "playing", 60000); await sleep(FV ? 5000 : 14000); if (FV) await eyes(p, say + ", the race"); await whole(p, say + ", the round"); const n = await p.evaluate(() => TPCast.length);
  await p.evaluate(() => mpEndRound()); check(say + ": the podium", await until(p, () => window.Podium3D && Podium3D.active(), 90000)); await until(p, (n, ID) => TPCast.slice(n).some(x => x.id === ID && x.look && x.c.seen), 60000, n, ID); await sleep(4000); await eyes(p, say + ", the podium"); await whole(p, say + ", the podium"); await p.close();
}
async function whole2(p, say){ const s = await p.evaluate(SMALL, WHO); check(say + ": the small pictures have the green eyes", !s.length, s); }
async function impostor(){
  const say = "Impostor", p = await open("impostor.html?3d=always&film=full", { blind: true }); await until(p, () => typeof impState !== "undefined" && impState.db && RRG.ready, 30000); await sleep(1500); await p.mouse.click(3, 420); await p.evaluate(() => document.getElementById("impCreateBtn").click());
  if (!await until(p, () => impState.room && impState.room.status === "lobby", 30000)){ check(say + ": a room opens", false, p.errs); return p.close(); }
  await p.evaluate(async () => { for (const l of ["easy", "medium"]){ await impAddBot(l); await new Promise(r => setTimeout(r, 300)); } }); check(say + ": the table", await drawn(p)); await sleep(2500); await eyes(p, say + ", the lobby's picture"); await whole(p, say + ", the lobby");
  await p.evaluate(() => document.getElementById("mpStartBtn").click()); await until(p, () => impState.room.status === "playing", 60000); await sleep(7000); await eyes(p, say + ", the round"); await whole(p, say + ", the round"); await p.close();
}
// the ring behind the photo: whoever stands in the middle is the model, dressed the same; other eyes show on it at once
async function ring(){
  const p = await open("friends.html"), say = "the ring"; await until(p, () => RRG.ready && RRG.profile && window.TPCharacter && TPShells.known(), 30000); await p.evaluate(() => { window.TPRing3D = true; TPCharacter.open({}); });
  check(say + ": the model comes", await until(p, () => document.querySelector("#characterSheet .is-live"), 90000)); await sleep(1200); await eyes(p, say); await whole(p, say);
  const n = await p.evaluate(() => { const n = TPCast.length; document.querySelector('#characterSheet .eye-opt[data-eye="blue"]').click(); return n; }); check(say + ": other eyes on it at once, all else as it was", await until(p, (n, col) => TPCast.slice(n).some(x => x.look && x.look.eye === "blue" && x.look.col === col && x.look.off), 9000, n, MINE.col)); await p.close();
}
const all = { ring, home, house, visit, showdown: () => typing(true), stamp: () => typing(false), impostor };
for (const k of Object.keys(all)) if (!only.length || only.includes(k)) await all[k]().catch(e => check(k + ": the check ran to its end", false, String(e.stack || e)));
await b.close(); srv.close(); bad.forEach(x => console.log("FAIL  look: " + x)); console.log(`look: ${pass} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
