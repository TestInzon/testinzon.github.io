// tests/way-out.mjs · out of the door of all ten homes, into the village (way-out.js; the owner, 28 December 2026: "walking out the door from your house will ask
// a question"; "even if you're just visiting someone's place ... it also triggers asking you to leave to the world"), in a real browser with 3D. Fails when
// one can't reach the door of a home, when it doesn't ask, when it asks again right after a no, when a no leaves somebody standing in the doorway, when the
// opening can't be pressed while looking round (own garage or a friend's), or when a garage that friends stand in has no way out by foot.
//   node tests/way-out.mjs [animal ...]     Two people going out together: tests/visit.mjs
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : ": " + (typeof x === "string" ? x : JSON.stringify(x)).slice(0, 600))); if (process.env.TP_SAY) console.log(ok ? "ok  " : "BAD ", n, x === undefined ? "" : JSON.stringify(x).slice(0, 400)); };
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("way-out: NOT RUN, no browser here. In My house press Walk around and go into the opening in the back wall: it asks once, a no puts you back inside, a yes opens the village."); process.exit(0); }
const TEN = { dolphin: "finn", wombat: "wommy", turtle: "lumi", cockatoo: "sunny", koala: "koda", platypus: "paddy", kookaburra: "kiki", magpie: "maggie", kangaroo: "roo", wallaby: "wally" }, UID = "pretend00000000000000mine1", FRIEND = "pretend0000000000000friend";
const RIDES = ["", "motorbike", "skateboard", "hoverboard", "glider"];
// furnished as somebody arranged it: an alarm clock as tall as they are in the middle of the way, not where the home puts them
const SET = "cloud beanbag singer lights";
const mine = ride => ride ? { ride: "v-" + ride } : {}, house = (ride, who) => Object.assign({ told: 1, rooms: { [who]: SET }, purse: { earned: 9000, spent: 0, today: 0, dayAt: 1 } }, { owned: Object.assign({ "h-cloud": 1, "h-beanbag": 1, "h-singer": 1, "h-lights": 1 }, ride ? { ["v-" + ride]: 1 } : {}) }, ride ? { ride } : {});
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", protocolTimeout: 400000, args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--autoplay-policy=no-user-gesture-required", "--disable-background-timer-throttling", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
async function open(file, o = {}){ const WHO = o.who || "wombat", MINE = mine(o.ride), HOUSE = house(o.ride, WHO); if (o.blind === undefined) o.blind = !process.env.OUT;
  const p = await (await b.createBrowserContext()).newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message.slice(0, 200))); await p.setViewport(o.size || { width: 860, height: 760, deviceScaleFactor: 1 }); await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument((UID, FRIEND, WHO, MINE, HOUSE, o) => {
    const now = Date.now(), profile = { username: "Grace", displayName: "Grace", avatarId: WHO, look: MINE, createdAt: 1 }, u = { uid: UID, isAnonymous: false, displayName: "Grace", email: "g@example.com", emailVerified: true, providerData: [{ providerId: "google.com" }], metadata: {}, getIdToken: () => Promise.resolve("x"), getIdTokenResult: () => Promise.resolve({ claims: {} }), reload: () => Promise.resolve() };
    firebase.auth().currentUser = u; __tree.usernames = { grace: UID };
    __tree.users = { [UID]: { profile, house: Object.assign({ gift: { n: 1, k: Math.floor((now - new Date().getTimezoneOffset() * 6e4) / 864e5), at: now, a: 5 } }, HOUSE), friends: { [FRIEND]: true }, prefs: { tips: false, homeRoom: true } }, [FRIEND]: { profile: { username: "Hope", displayName: "Hope", avatarId: WHO, look: MINE, home: { rug: "cloud", seat: "beanbag" } }, friends: { [UID]: true } } };
    try { localStorage.setItem("tp_acct_homeRoom", "true"); localStorage.setItem("tp_lang", o.lang || "en"); if (!o.first) ["tp_walked", "tp_looked", "tp_aimed"].forEach(k => localStorage.setItem(k, "9")); if (o.dark) localStorage.setItem("tp_theme", "dark"); if (o.visit) sessionStorage.setItem("tp_visit", FRIEND), localStorage.setItem("tp_visit", FRIEND); } catch(e){}
    window.TPHome3D = 1; window.__who = WHO;
    // only while a face is looked at is anything painted, or this computer would be all day at it
    if (o.blind) for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C) ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"].forEach(f => { const own = C.prototype[f]; C.prototype[f] = function(){ if (window.TPLooking) return own.apply(this, arguments); }; });
  }, UID, FRIEND, WHO, MINE, HOUSE, o);
  await p.goto(base + "/" + file, { waitUntil: "load" }); return p;
}
const until = (p, f, ms, ...a) => p.waitForFunction(f, { timeout: ms, polling: 100 }, ...a).then(() => true, () => false);

const errs = [], asked = () => !!(window.TPWayOut && TPWayOut.state().open), H = () => TPLookRound.last.h3();
const ready = p => until(p, () => { const V = document.querySelector("#hsView"); return V && V.classList.contains("is-3d") && !!document.querySelector(".look-go:not([hidden])"); }, 90000);
const only = process.argv.slice(2), step = (p, s) => p.evaluate(s => { const h = TPLookRound.last.h3(); for (let i = 0; i < s * 20; i++) h.wander.legs.step(.05); }, s);
for (const who of Object.keys(TEN).filter(w => !only.length || only.includes(w))){
  const say = TEN[who] + ": ", p = await open("house.html", { size: { width: 1100, height: 720, deviceScaleFactor: 1 }, who, lang: who === "koala" ? "ko" : "en", blind: true });
  if (!await ready(p)){ bad.push(say + "the garage never came " + p.errs.join()); await p.browserContext().close(); continue; }
  await p.evaluate(() => { window.__went = []; window.__rrgTestGo = u => __went.push(u); }); check(say + "a button in the room", await p.evaluate(() => { const e = document.querySelector("#hsOver > .way-go"); return !!e && e.checkVisibility() && e.getBoundingClientRect().height >= 44; }));
  await p.evaluate(() => document.querySelector(".look-go").click()); await until(p, () => TPLookRound.last.on(), 9000); await sleep(1500); check(say + "a button while looking round", await p.evaluate(() => document.querySelector(".look-out").checkVisibility()));
  const spot = () => p.evaluate(() => { const D = TPWayOut.DOORS, h = TPLookRound.last.h3(), id = __who, v = document.querySelector("#hsView"), at = TPWayOut.seen(h.stage().C, v, id), got = []; for (let i = -10; i <= 10; i++) for (let k = -10; k <= 10; k++){ const t = h.wander.aimed(at[0] + i * 12, at[1] + k * 12); if (t && t.kind === "door") got.push([at[0] + i * 12, at[1] + k * 12, t.name]); } return got; });
  let s = await spot(); check(say + "the opening can be pointed at from the front", s.length > 12, s.length);
  await p.evaluate(() => document.querySelector(".look-walk").click()); if (!await until(p, () => { const f = TPLookRound.last.h3().wander.legs; return f && f.inside && document.querySelector(".walk-lids").hidden; }, 60000)){ bad.push(say + "no walking"); await p.browserContext().close(); continue; } await sleep(400);
  const to = () => p.evaluate(() => { const h = TPLookRound.last.h3(), D = TPWayOut.DOORS[__who]; return h.wander.legs.go(D[0] - .3, -2.3); });
  check(say + "a way to the door", await to()); await step(p, 9); check(say + "it asks", await until(p, asked, 30000), await p.evaluate(() => { const a = TPLookRound.last.h3().wander.legs.at; return [a.x, a.z]; }));
  if (process.env.OUT) await p.screenshot({ path: process.env.OUT + "/ask-" + who + ".png" });
  await p.evaluate(() => { const b = document.querySelector('.wo-two [data-wo="no"]'); if (b) b.click(); }); await step(p, 5); const z = await p.evaluate(() => TPLookRound.last.h3().wander.legs.at.z); check(say + "a no puts them back inside", z > -1.3, z); await sleep(500); check(say + "and it doesn't ask again", !await p.evaluate(asked));
  await p.evaluate(() => { const f = TPLookRound.last.h3().wander.legs; f.go(-1.6, 1.8); }); await step(p, 5); await sleep(400); await to(); await step(p, 9); check(say + "walking out anew asks anew", await until(p, asked, 4000));
  await p.evaluate(() => { const b = document.querySelector('.wo-two [data-wo="go"]'); if (b) b.click(); }); check(say + "a yes opens the village", await until(p, () => __went[0] === "square.html?from=house", 5000), await p.evaluate(() => __went)); await p.evaluate(() => document.querySelectorAll(".wo-light").forEach(e => e.remove()));
  errs.push(...p.errs.map(e => say + e)); await p.browserContext().close();

  // the same garage with its door open for friends, and a friend's where one only looks
  const f = await open("house.html", { size: { width: 1100, height: 720, deviceScaleFactor: 1 }, who, lang: "en", blind: true }); if (await ready(f)){ await f.evaluate(() => TPVisitLive.host([]));
    if (await until(f, () => TPVisitLive.state() && TPVisitLive.state().open, 90000)){ const at = await f.evaluate(() => { const T = TPVisitLive.state(), D = TPWayOut.DOORS[__who]; T.steer = 1; return T.G.to(D[0] - .3, -2.4); }); check(say + "with friends in: a way to the door", at !== false, at);
      check(say + "with friends in: it asks", await until(f, asked, 30000), await f.evaluate(() => TPVisitLive.state().G.place(TPVisitLive.state().me))); await f.evaluate(() => { const b = document.querySelector('.wo-two [data-wo="no"]'); if (b) b.click(); }); await until(f, () => { const q = TPVisitLive.state().G.place(TPVisitLive.state().me); return q.z > -1.2; }, 20000); check(say + "with friends in: a no puts them back inside", await f.evaluate(() => TPVisitLive.state().G.place(TPVisitLive.state().me).z > -1.3 && !TPWayOut.state().open)); }
    else bad.push(say + "the door never opened for friends"); } errs.push(...f.errs.map(e => say + e)); await f.browserContext().close();
  const v = await open("house.html#visit", { size: { width: 390, height: 780, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, who, lang: "ko", visit: true, blind: true }); if (await ready(v)){ await v.evaluate(() => { window.__went = []; window.__rrgTestGo = u => __went.push(u); document.querySelector(".look-go").click(); }); await until(v, () => TPLookRound.last.on(), 9000); await sleep(1500);
    s = await v.evaluate(() => { const h = TPLookRound.last.h3(), vw = document.querySelector("#hsView"), at = TPWayOut.seen(h.stage().C, vw, __who); for (let i = -8; i <= 8; i++) for (let k = -8; k <= 8; k++){ const x = at[0] + i * 9, y = at[1] + k * 9, t = h.wander.aimed(x, y); if (t && t.kind === "door"){ h.wander.press(x, y); return true; } } return false; }); check(say + "at a friend's, pressed", s && await v.evaluate(asked)); await v.evaluate(() => { const b = document.querySelector('.wo-two [data-wo="go"]'); if (b) b.click(); }); check(say + "and out from there", await until(v, () => __went[0] === "square.html?from=visit", 5000)); }
  else bad.push(say + "the friend's garage never came"); errs.push(...v.errs.map(e => say + e)); await v.browserContext().close(); if (process.env.TP_SAY) console.log("     " + who + " done");
}
check("no page stumbled", !errs.length, errs.slice(0, 5));
await b.close(); srv.close(); bad.forEach(x => console.log("FAIL  " + x)); console.log(`way-out: ${pass} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
