// tests/ahead.mjs — (the owner, 26 December 2026: "so less downloading and lagging mid round / game?")
// Plays each game the way a first-time visitor does, with a pretend Firebase in the page's memory
// (tests/pretend-room.mjs): the lobby, the count, every round, the results and the podium, 3D on. It lets
// the lobby go quiet, and from the moment the match starts writes down every file that is still asked for.
// Fails when there is one: a sound, a picture or a script that a round needs belongs on the list its game
// keeps (GAMES in ahead.js, race-places.js, stamp-cine.js, impostor-3d/game.js), so that it is there before.
// Also: with the browser's data saver on nothing is fetched ahead, the sign-in page and Home fetch what
// their lists say, and no file is downloaded twice under two addresses.
// And: the flat race stands still on a short, a middle and a long passage while nobody does anything, and in all
// of this no page switches a class with "undefined", which turns it over at every call (v2.320.0's flicker).
//   node tests/ahead.mjs [showdown|stamp|impostor|pages|still] [ko]   Needs a browser, as tests/center.mjs does.
// (v2.399.0) Its guest has met shells and has today's: the first ones ever bring a pop-up over the page (tests/bell.mjs looks at how they come).
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { pretendFirebase } from "./pretend-room.mjs";
const root = process.env.TP_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), only = process.argv.slice(2).find(x => x !== "ko"), LANG = process.argv.includes("ko") ? "ko" : "en";
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("ahead: NOT RUN, no browser here. After a change to what a game shows or plays, watch the network list of a whole match."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let pass = 0; const check = (n, ok, x = "") => { if (ok) pass++; else bad.push(n + (x ? ": " + x : "")); };
// one little server for each visitor, so that its list is that visitor's alone; files are kept ten minutes, as on GitHub Pages
async function serve(){ const list = []; const srv = http.createServer((q, r) => { if (q.method === "HEAD"){ r.writeHead(200); return r.end(); } const u = decodeURIComponent(q.url), f = path.join(root, u.split("?")[0]); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ list.push({ u, t: Date.now(), gone: true }); r.writeHead(404); return r.end(); }
    const s = fs.statSync(f); list.push({ u, t: Date.now(), kb: Math.round(s.size / 1000) }); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream", "content-length": s.size, "cache-control": "max-age=600", etag: '"' + s.size + "-" + Math.round(s.mtimeMs) + '"' }); fs.createReadStream(f).pipe(r); });
  await new Promise(f => srv.listen(0, "127.0.0.1", f)); return { base: "http://127.0.0.1:" + srv.address().port, list, srv }; }
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--autoplay-policy=no-user-gesture-required", "--disable-background-timer-throttling", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
  "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
async function visitor(s, o = {}){ const p = await (await b.createBrowserContext()).newPage(); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); p.errs = []; p.on("pageerror", e => p.errs.push(e.message.slice(0, 160))); await p.evaluateOnNewDocument(pretendFirebase);
  await p.evaluateOnNewDocument(() => { const own = DOMTokenList.prototype.toggle; window.__turned = []; DOMTokenList.prototype.toggle = function(c, on){ if (arguments.length > 1 && on === undefined && __turned.length < 9) __turned.push(c + " " + String(new Error().stack).split("\n")[2].trim().replace(/https?:\/\/[^/]+/, "")); return own.apply(this, arguments); }; });
  await p.evaluateOnNewDocument((lang, o) => { try { localStorage.setItem("tp_lang", lang); if (o.name) localStorage.getItem("tp_house_guest") || localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })), localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "turtle", description: "", look: { eye: "green" } })); } catch(e){}
    if (o.saver) Object.defineProperty(navigator, "connection", { value: { saveData: true, effectiveType: "4g", addEventListener(){} } });
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C) ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"].forEach(f => { C.prototype[f] = function(){}; });   // 3D is on, but nothing is painted: this computer would be all day at it
  }, LANG, o); return p; }
const until = async (p, f, ms, ...a) => { try { await p.waitForFunction(f, { timeout: ms, polling: 100 }, ...a); return true; } catch(e){ return false; } };
const follow = (p, s) => { s.at = []; const t = setInterval(async () => { const k = await stage(p).catch(() => clearInterval(t)); if (k && (!s.at.length || s.at[s.at.length - 1][1] !== k)) s.at.push([Date.now(), k]); }, 150); };
/* the line has been still and the queue empty for a while */
const settled = async (p, s, ms = 60000) => { const t = Date.now(); let last = -1, since = 0; while (Date.now() - t < ms){ const busy = await p.evaluate(() => window.TPAhead ? !TPAhead.ready() : 0).catch(() => 1); if (busy || s.list.length !== last){ last = s.list.length; since = Date.now(); } else if (Date.now() - since > 6000) return true; await sleep(300); } return false; };
const touch = async p => { await p.mouse.click(3, 420); await sleep(200); };   // sounds wait for a first touch
const names = l => l.map(x => x.u + (x.gone ? " (missing)" : " " + x.kb + " KB")).slice(0, 12).join(", ") + (l.length > 12 ? " and " + (l.length - 12) + " more" : "");
const stage = p => p.evaluate(() => typeof impState !== "undefined" ? impState.room && impState.room.status + "/" + (impState.room.imp || {}).phase : (mpState.room || {}).status + "/" + document.getElementById("stageRoot").dataset.stage);

/* v2.373.0: what a computer player wears is drawn by lot, so a picture missing from the lists showed only in some runs. Here everybody wears something that needs pictures of its
   own: other eyes, or two accessories in other colours and other eyes. And nobody's plain head may show anywhere, or it would be fetched just then. Before the first one comes in. */
const dressed = p => p.evaluate(() => { const C = TPShellsCore; let n = 0;
  C.botLook = (players, id) => { if (n++ % 2 === 0) return { eye: "hazel" }; const have = C.pieces(id), two = have.find(q => q !== have[0] && C.apart(id, q, have[0])), look = { eye: "blue", acc: {} }; let w = C.dress({}, id, have[0], C.COLS[id][0]); if (two) w = C.dress(w, id, two, C.COLS[id][1]);
    Object.keys(w.acc).forEach(q => { look.acc["a-" + id + "-" + q] = w.acc[q]; }); return look; };
  window.__plain = {}; setInterval(() => { const now = typeof impState !== "undefined" ? impState.room : mpState.room; if (!now) return; const A = Object.values(now.players || {}), worn = A.filter(x => x.look && C.face(x.avatarId, x.look, true)).map(x => x.avatarId), bare = A.filter(x => !worn.includes(x.avatarId)).map(x => x.avatarId); window.__worn = Math.max(window.__worn || 0, worn.length);
    document.querySelectorAll('img[src*="avatars/"]').forEach(i => { const m = /avatars\/([a-z]+)\.webp(?![^#]*#wear)/.exec(i.getAttribute("src")); if (!m || !worn.includes(m[1]) || bare.includes(m[1]) || !i.getClientRects().length) return;
      const q = []; for (let e = i; e && e !== document.body && q.length < 4; e = e.parentElement) q.push(e.id ? "#" + e.id : "." + String(e.className).split(" ")[0]); __plain[m[1] + " in " + q.reverse().join(" ")] = now.status; }); }, 120); });
const own = async (p, say) => { await steady(say, p); const [plain, worn] = await p.evaluate(() => [__plain, window.__worn]).catch(() => [{}, 0]); check(say + ": all three are dressed", worn === 3, String(worn)); check(say + ": everybody wears their own look wherever they show", !Object.keys(plain).length, JSON.stringify(plain)); };

function done(say, s, from, p, only){
  const late = s.list.slice(from).filter(x => !/favicon/.test(x.u) && !(s.over && x.t >= s.over && /\/(race-tracks\/|race-works|race-life|race-world|mountain3d|assets\/worlds\/|assets\/tracks\/|assets\/sfx\/(rp-|fv2-race|fv2-last))/.test(x.u)));   // once a match is over the next one's track may come
  if (!only) check(say + ": nothing is left to download once the match starts", !late.length, names(late)); if (process.env.TP_SAY) late.forEach(x => console.log("   ", ((x.t - s.t0) / 1000).toFixed(1), x.u, (s.at || []).filter(a => a[0] <= x.t).map(a => a[1]).pop() || ""));
  check(say + ": every file that was asked for exists", !s.list.some(x => x.gone && !/favicon/.test(x.u)), names(s.list.filter(x => x.gone)));
  const by = {}; s.list.forEach(x => { const k = x.u.split("?")[0]; (by[k] = by[k] || new Set()).add(x.u); }); const two = Object.values(by).filter(x => x.size > 1 && !/\.html/.test([...x][0])).map(x => [...x].join(" and "));
  check(say + ": no file comes under two addresses", !two.length, two.join(", ")); const again = {}; s.list.forEach(x => { again[x.u] = (again[x.u] || 0) + 1; }); const more = Object.keys(again).filter(u => again[u] > 1 && !/\.html/.test(u)); check(say + ": no file is downloaded twice", !more.length, more.join(", "));
  if (process.env.TP_SAY) console.log("    at", JSON.stringify((s.at || []).map(a => [((a[0] - s.t0) / 1000).toFixed(1), a[1]])), "\n    of the place", s.list.filter(x => /rp-|race-tracks|tracks\//.test(x.u)).map(x => ((x.t - s.t0) / 1000).toFixed(1) + x.u).join(" "));
  console.log("  " + say + ": " + from + " files, " + (s.list.slice(0, from).reduce((n, x) => n + (x.kb || 0), 0) / 1000).toFixed(1) + " MB (unpacked) before the match, " + late.length + " after"); }
const steady = async (say, p) => { const t = await p.evaluate(() => [...new Set(window.__turned || [])]).catch(() => []); check(say + ": no class is switched with undefined", !t.length, t.join(", ")); };
async function still(FV){   // the flat race, alone: three passages, nobody types, and its look stays as it is
  const s = await serve(), p = await visitor(s, { name: true }), g = FV ? "showdown" : "stamp";
  for (const [len, a, z] of [["short", 8, 8], ["middle", 4, 8], ["long", 1, 20]]){ const say = g + ", the flat race on a " + len + " passage";
    await p.goto(s.base + "/" + (FV ? "fast-victorious" : "stamp") + ".html", { waitUntil: "load", timeout: 90000 }); await until(p, () => typeof mpState !== "undefined" && mpState.enabled, 20000); await touch(p);
    await p.evaluate((a, z) => { document.getElementById("modeSoloBtn").click(); const set = (i, v) => { const e = document.getElementById(i); e.value = String(v); e.dispatchEvent(new Event("change", { bubbles: true })); }; set("chapterSel", 1); set("endChapterSel", 1); set("fromSel", a); set("toSel", z); document.getElementById("soloBtn").click(); }, a, z);
    if (!await until(p, () => document.getElementById("stageRoot").dataset.stage.match(/^(round|recite)$/) && [...document.querySelectorAll(".racebar")].some(x => x.offsetParent), 40000)){ check(say + ": the round opens", false, await stage(p) + " " + p.errs.join(" | ")); continue; }
    await sleep(2000); const n = await p.evaluate(async () => { const e = [...document.querySelectorAll(".racebar")].find(x => x.offsetParent); let n = 0, l = e.className, f = 0; const t = performance.now(); while (performance.now() - t < 2500 || f < 20){ await new Promise(r => requestAnimationFrame(r)); f++; if (e.className !== l){ n++; l = e.className; } } return [n, f]; });
    check(say + " stands still", n[0] < 3, n[0] + " changes in " + n[1] + " pictures"); await steady(say, p); }
  await p.close().catch(() => {}); s.srv.close(); }
async function pages(){   // the sign-in page, then Home; and once with the data saver on
  const s = await serve(), p = await visitor(s, {}); await p.goto(s.base + "/index.html", { waitUntil: "load", timeout: 90000 }); const at = s.list.length; check("sign-in page: goes quiet", await settled(p, s, 40000));
  // every cover Home shows, as the page itself lists them, so a new game or a new way to study is counted by itself
  const covers = await p.evaluate(() => Object.values(RRG.GAME_CARDS).map(d => "/" + rrgGameCover(d)));
  const got = () => s.list.map(x => x.u); check("sign-in page: Home is on its way", ["/home.html", "/home.css"].some(x => got().slice(at - 1).some(u => u.startsWith(x))) && covers.length > 3 && covers.every(c => got().some(u => u.startsWith(c))), names(s.list.slice(at)));
  await p.evaluate(() => (localStorage.getItem("tp_house_guest") || localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })), localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Grace", avatarId: "turtle", description: "" })))); const h = s.list.length; await p.goto(s.base + "/home.html", { waitUntil: "load", timeout: 90000 }); check("Home: goes quiet", await settled(p, s, 40000));
  const home = names(s.list.slice(h)); check("Home: asks for nothing the sign-in page brought", !s.list.slice(h).some(x => got().slice(0, h).includes(x.u) && !/\.html/.test(x.u)), home); check("Home: what every game draws with is there", got().some(u => /three-0/.test(u)) && got().some(u => /^\/characters3d\.js\?v=/.test(u)) && got().filter(u => /^\/avatars\//.test(u)).length === 10, home);
  const g = s.list.length; await p.evaluate(() => RRG.openGameCard("stamp")); await settled(p, s, 40000); check("a game's card: its page and music come", ["/stamp.html", "/stamp-cine3d.js", "/assets/sfx/st2-calm.mp3"].every(x => got().slice(g).some(u => u.startsWith(x))), names(s.list.slice(g))); done("the pages", s, s.list.length, p, true); await p.close(); s.srv.close();
  const q = await serve(), w = await visitor(q, { saver: true, name: true }); await w.goto(q.base + "/home.html", { waitUntil: "load", timeout: 90000 }); const n = q.list.length; await sleep(6000); check("data saver: Home fetches nothing ahead", !q.list.slice(n).some(x => /three|avatars|covers|stamp|fast|impostor/.test(x.u)), names(q.list.slice(n))); await w.close(); q.srv.close(); }

async function typing(of){   // Fast & Victorious, Stamp the Word: two bots, two rounds, to the podium
  const s = await serve(), p = await visitor(s, { name: true }), FV = of === "showdown", say = of + (LANG === "ko" ? " in Korean" : "");
  await p.goto(s.base + "/" + (FV ? "fast-victorious" : "stamp") + ".html?3d=always&film=full", { waitUntil: "load", timeout: 90000 }); await sleep(2500);
  await touch(p); await p.evaluate(() => document.getElementById("modeMultiBtn").click()); await until(p, () => mpState.enabled && mpState.serverOffsetMs !== null, 15000); await sleep(400);
  await p.evaluate(() => { const set = (i, v) => { const e = document.getElementById(i); if (e){ e.value = String(v); e.dispatchEvent(new Event("change", { bubbles: true })); } }; set("chapterSel", 1); set("endChapterSel", 1); set("fromSel", 1); set("toSel", 2); document.getElementById("mpCreateBtn").click(); });
  if (!await until(p, () => mpState.active && mpState.room && mpState.room.status === "lobby", 20000)){ check(say + ": a room opens", false, p.errs.join(" | ")); s.srv.close(); return p.close(); }
  await p.evaluate(() => { window.__said = []; mpState.roomRef.child("status").on("value", x => __said.push([Date.now(), x.val()])); });   // the page's own clock: this computer's 3D can hold it up for seconds
  await dressed(p); await p.evaluate(async () => { mpAddBot("hard"); await new Promise(r => setTimeout(r, 400)); mpAddBot("hard"); const r = mpState.roomRef; r.child("settings/roundLenSec").set(30); r.child("matchRounds").set(2); r.child("settings/matchRounds").set(2); });
  check(say + ": the lobby goes quiet", await settled(p, s, 90000)); const seen = [], from = s.list.length; s.t0 = Date.now(); if (process.env.TP_SAY) follow(p, s);
  await p.evaluate(() => document.getElementById("mpStartBtn").click());
  for (let r = 1; r <= 2; r++){
    if (!await until(p, r => mpState.room && mpState.room.status === "playing" && (mpState.room.matchRound || 1) === r, 60000, r)){ check(say + ": round " + r + " opens", false, await stage(p) + " " + p.errs.join(" | ")); break; } seen.push(r);
    await sleep(9000); await p.evaluate(() => mpEndRound()); await until(p, () => mpState.room && /scoreboard|finished/.test(mpState.room.status), 60000); await sleep(4000);
    if (r === 1) await p.evaluate(FV => document.getElementById(FV ? "mpNextRoundBtn" : "stNextRoundBtn").click(), FV); }
  await sleep(12000); s.over = await p.evaluate(() => { const l = __said, end = x => /scoreboard|finished/.test(x[1]); let i = l.length - 1; while (i >= 0 && !end(l[i])) i--; while (i > 0 && end(l[i - 1])) i--; return i < 0 ? 1e15 : l[i][0]; });   /* when the last round ended, not the last thing said of it: the results have more than one step */ check(say + ": both rounds were played", seen.length === 2, seen.join() + " " + p.errs.join(" | ")); await own(p, say); done(say, s, from, p); await p.close().catch(() => {}); s.srv.close(); }

async function acting(){   // Impostor: two bots, one round with its film, to the results
  const s = await serve(), p = await visitor(s, { name: true }), say = "impostor" + (LANG === "ko" ? " in Korean" : "");
  await p.goto(s.base + "/impostor.html?3d=always&film=full", { waitUntil: "load", timeout: 90000 }); await until(p, () => typeof impState !== "undefined" && impState.db, 15000); await sleep(1500);
  await touch(p); await p.evaluate(() => { const i = document.getElementById("impNameInput"); if (i) i.value = "Grace"; document.getElementById("impCreateBtn").click(); });
  if (!await until(p, () => impState.room && impState.room.status === "lobby", 20000)){ check(say + ": a room opens", false, p.errs.join(" | ")); s.srv.close(); return p.close(); }
  await dressed(p); await p.evaluate(async () => { for (const l of ["easy", "medium"]){ await impAddBot(l); await new Promise(r => setTimeout(r, 300)); } });
  check(say + ": the lobby goes quiet", await settled(p, s, 90000)); const from = s.list.length; s.t0 = Date.now(); if (process.env.TP_SAY) follow(p, s);
  await p.evaluate(() => document.getElementById("mpStartBtn").click()); check(say + ": the round begins", await until(p, () => impState.room.status === "playing", 20000), await stage(p));
  await p.evaluate(() => { setInterval(() => { const r = impState.room; if (!r || r.status !== "playing" || (window.ImpCine && ImpCine.busy())) return; const m = r.imp, vis = q => [...document.querySelectorAll(q)].filter(b => b.offsetParent && !b.disabled), one = q => { const b = vis(q); if (b.length) b[0].click(); };
    try { const me = impState.myReveal; if (impCanWrite(r) && me && me.round === r.round){ const e = me.role === "faithful" ? impBankEntry(IMPOSTOR_BANK, me.word) : impPickRandom(impCategoryById(IMPOSTOR_BANK, m.categoryId).words), c = impPickRandom(impLegalClues(e, impPastClues(m))) || { t: "glory be", k: "영광" }, i = document.getElementById("impClueInput"); if (i.offsetParent){ i.value = RRG.langPref() === "ko" ? c.k : c.t; document.getElementById("impClueBtn").click(); } } } catch(e){}
    const b = document.getElementById("impReadyBtn"); if (m.phase === "debate" && b && b.offsetParent && b.getAttribute("aria-pressed") === "false") b.click();
    if (m.phase === "vote") (document.querySelector("[data-imp-vote].picked") || vis("[data-imp-vote]")[0] || b).click(); if (m.phase === "night") one("[data-imp-night]"); if (m.phase === "steal") one("[data-imp-steal]:not(.picked)"); one("[data-imp-tie]"); }, 700); });
  check(say + ": the round comes to its results", await until(p, () => impState.room && impState.room.imp && impState.room.imp.phase === "results", 480000), await stage(p) + " " + p.errs.join(" | ")); await sleep(12000);
  await own(p, say); done(say, s, from, p); await p.close().catch(() => {}); s.srv.close(); }

if (!only || only === "showdown" || only === "stamp") await Promise.all(["showdown", "stamp"].filter(g => !only || g === only).map(typing));
if (!only || only === "impostor") await acting();
await Promise.all([!only || only === "pages" ? pages() : 0, ...(!only || only === "still" ? [still(true), still(false)] : [])]);
await b.close(); console.log(bad.length ? bad.map(x => "  ✗ " + x).join("\n") + `\nahead: ${pass} passed, ${bad.length} failed, FAILED` : `ahead: ${pass} checks, nothing is left to download in a round, passed`); process.exit(bad.length ? 1 : 0);
