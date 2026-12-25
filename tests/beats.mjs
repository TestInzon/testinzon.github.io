// tests/beats.mjs — (v2.213.0, the owner, 25 December 2026, on a video about animation:
// "see what you can learn from here and implement to 13 pages"). A machine can't hear, so
// the hits are measured: each big moment of Stamp the Word and Fast & Victorious is played
// in a real browser; the loud part of the recording it plays, the moment the word, seal or
// number first touches its place, and the shake and ring that go with it, are compared.
// Fails if: a sound's hit comes more than 50 ms before or 80 ms after the landing (outside
// that an eye and an ear begin to notice), or a shake or ring more than 60 ms after it.
// tests/run-all.sh runs it; without a browser it says NOT RUN (see center.mjs).
// (v2.399.0) Its guest has met shells and has today's: the first ones ever bring a pop-up over the page (tests/bell.mjs looks at how they come).
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch (e){ puppeteer = null; }
}
if (!puppeteer || !chromium){ console.log("beats: NOT RUN, no browser here. After a change to a recorded sound or a landing, measure the two against each other."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const bad = [], lines = []; const sleep = ms => new Promise(r => setTimeout(r, ms));

// In the page: every recording started, and where its hit (70% of its loudest 5 ms) falls.
const kit = () => {
  const S = window.TPB = { on: false, starts: [], fx: [], t0: 0 };
  const hits = new WeakMap(), hit = buf => { if (hits.has(buf)) return hits.get(buf); const x = buf.getChannelData(0), w = Math.round(buf.sampleRate / 200), e = []; for (let i = 0; i + w <= x.length; i += w >> 2){ let s = 0; for (let k = 0; k < w; k++) s += x[i + k] * x[i + k]; e.push(s); } const top = Math.max(...e), n = e.findIndex(v => v > top * .49), h = (n * (w >> 2) + w / 2) / buf.sampleRate * 1000; hits.set(buf, h); return h; };
  const real = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function(when, off){ if (S.on && this.buffer) S.starts.push({ call: performance.now() - S.t0, wait: Math.max(0, (when || 0) - this.context.currentTime) * 1000, hit: hit(this.buffer), off: (off || 0) * 1000, rate: this.playbackRate.value }); return real.apply(this, arguments); };
  // when things of a kind appear
  new MutationObserver(l => { if (!S.on) return; const t = performance.now() - S.t0; l.forEach(m => { m.addedNodes.forEach(n => { if (n.classList && (n.classList.contains("sf-ring") || n.classList.contains("sf-fleck"))) S.fx.push([n.classList[0], t]); }); if (m.type === "attributes" && /sf-shake/.test(m.target.className) && !/sf-shake/.test(m.oldValue || "")) S.fx.push(["shake", t]); }); }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"], attributeOldValue: true });
  S.scale = e => { const m = new DOMMatrix(getComputedStyle(e).transform); return Math.hypot(m.a, m.b); };
  // when the thing first stands within 6% of its size, from its own animation
  S.land = e => { const a = e.getAnimations().find(x => x.playState !== "finished"); if (!a) return null; const z = a.effect.getComputedTiming(), was = a.currentTime; a.pause(); let at = null; for (let t = z.delay; t <= z.delay + z.duration; t += 2){ a.currentTime = t; if (+getComputedStyle(e).opacity > .3 && S.scale(e) <= 1.06){ at = t; break; } } a.currentTime = was; a.play(); return at; };
};
async function page(url){
  const p = await (await b.createBrowserContext()).newPage(); await p.setViewport({ width: 1280, height: 800 });
  await p.evaluateOnNewDocument("(" + kit + ")();try{localStorage.setItem('tp_lang','en');localStorage.getItem('tp_house_guest') || localStorage.setItem('tp_house_guest', JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } })), localStorage.setItem('rrgGuestProfile','{\"name\":\"Guest\",\"avatarId\":\"turtle\",\"description\":\"\"}')}catch(e){}");
  await p.goto(base + url, { waitUntil: "load" }); await p.mouse.click(5, 400); await sleep(1800); return p;
}
// play one moment: do() starts it, el is what lands (looked for at once, or when it comes)
// A busy computer can be late with a frame or a sound: a moment is out only if it is out four times.
async function beat(p, name, act, el, o){
  let r; for (let i = 0; i < 4; i++){ r = await once(p, name, act, el, o || {}); await sleep((o && o.rest) || 500); if (!r.bad.length) break; if (o && o.again) await p.evaluate(o.again); }
  lines.push(r.line); bad.push(...r.bad);
}
async function once(p, name, act, el, o){
  const bad = [];
  const r = await p.evaluate(async (act, el, wait) => { const S = TPB; S.starts = []; S.fx = []; S.on = true; S.t0 = performance.now(); (0, eval)(act); const t = Date.now(); let e = null, seen = 0;
    while (Date.now() - t < wait){ e = document.querySelector(el); const a = e && e.getAnimations().find(x => x.playState !== "finished" && x.effect.getComputedTiming().iterations === 1); if (a){ seen = performance.now() - S.t0 - (a.currentTime || 0); break; } await new Promise(q => setTimeout(q, 4)); }
    const land = e && seen !== 0 || e ? S.land(e) : null; await new Promise(q => setTimeout(q, 420)); S.on = false; return { from: seen, land, starts: S.starts, fx: S.fx }; }, act, el, o.wait || 60);
  const snd = r.starts.map(s => s.call + s.wait + (s.hit - s.off) / s.rate - Math.max(0, r.from)), pick = snd.length ? snd.reduce((a, c) => Math.abs(c - r.land) < Math.abs(a - r.land) ? c : a) : null;
  const fx = r.fx.map(f => f[1] - Math.max(0, r.from)).filter(t => t > -40), lateFx = fx.length ? Math.max(...fx) - r.land : 0;
  const line = (name + ": lands " + Math.round(r.land) + ", sound " + (pick === null ? "none" : Math.round(pick)) + (fx.length ? ", shake and ring " + Math.round(Math.min(...fx)) + " to " + Math.round(Math.max(...fx)) : ""));
  if (r.land === null) bad.push(name + ": nothing landed"); else if (pick === null) bad.push(name + ": no recording played"); else if (pick - r.land < -50 || pick - r.land > 80) bad.push(name + ": the sound hits " + Math.round(pick - r.land) + " ms from the landing"); if (lateFx > 60) bad.push(name + ": the shake or ring comes " + Math.round(lateFx) + " ms after the landing");
  return { bad, line };
}
await Promise.all([(async () => {
  const p = await page("/stamp.html");
  await beat(p, "Stamp, GO", 'StampFilm.go("GO!")', ".sf-slam-in", { rest: 700 });
  await beat(p, "Stamp, TIME", 'StampFilm.over("TIME!", false)', ".sf-slam-in", { rest: 1200 });
  await p.evaluate(() => { const d = document.createElement("div"); d.innerHTML = '<div class="st-verse" id="tpbV" style="position:fixed;left:300px;top:200px;width:600px;height:200px">word</div><div id="tpbS" style="position:fixed;left:500px;top:300px">87</div><div id="tpbB" style="position:fixed;left:700px;top:300px;width:120px;height:120px"></div>'; document.body.appendChild(d); document.getElementById("tpbS").className = "score-big"; });
  await beat(p, "Stamp, a verse sealed", 'StampFilm.sealed(document.getElementById("tpbV"), "SEALED", false)', ".sf-ghost .sf-seal");
  await beat(p, "Stamp, new best", 'StampFilm.best(document.getElementById("tpbB"), "NEW BEST")', "#tpbB .sf-seal", { again: 'document.getElementById("tpbB").innerHTML = ""' });
  await beat(p, "Stamp, the score", 'StampFilm.score(document.getElementById("tpbS"), 0)', "#tpbS.sf-landed", { again: 'document.getElementById("tpbS").classList.remove("sf-landed")' });
  // the count and the title card, in their own panel
  await p.evaluate(() => { for (let e = document.getElementById("countdownPanel"); e && e !== document.body; e = e.parentElement){ e.classList.remove("hidden"); e.hidden = false; if (getComputedStyle(e).display === "none") e.style.setProperty("display", "block", "important"); } document.querySelectorAll(".cd-ref").forEach(e => { e.textContent = "Rv 1:1-3"; e.style.animationName = "none"; }); });
  await beat(p, "Stamp, 3 2 1", 'var n=document.getElementById("countNum");n.classList.remove("cd-wait","slam");void n.offsetWidth;n.classList.add("slam");StampFilm.count()', "#countNum");
  await beat(p, "Stamp, the title card", 'document.querySelectorAll(".cd-ref").forEach(e=>{e.style.animationName=""});StampFilm.title(true)', "#countdownPanel .cd-ref", { rest: 900, again: 'document.querySelectorAll(".cd-ref").forEach(e=>{e.style.animationName="none"})' });
  // the page turns while the sealed verse lifts off: any take, the same moment
  const turns = []; for (let i = 0; i < 3; i++){ turns.push(await p.evaluate(async () => { const S = TPB; S.starts = []; S.on = true; S.t0 = performance.now(); TPSfx.play("stPage"); await new Promise(q => setTimeout(q, 60)); S.on = false; const s = S.starts[0]; return s ? s.call + s.wait + (s.hit - s.off) / s.rate : null; })); await sleep(300); }
  lines.push("Stamp, page turns: " + turns.map(t => t === null ? "none" : Math.round(t)).join(", ")); if (turns.some(t => t === null || t > 60)) bad.push("Stamp, page turn: a take comes late " + turns.map(t => t && Math.round(t)));
})(), (async () => {
  const p = await page("/fast-victorious.html");
  await beat(p, "Fast & Victorious, 3 2 1", 'FVCine.count(3, { ready: "GET READY", ref: "Rv 1", racers: [{ avatarId: "turtle", name: "Guest", me: true }], left: 3000 })', "#fvCine .cn-num span", { rest: 500, again: "FVCine.clear()" });
  await p.evaluate(() => { FVCine.clear(); const d = document.createElement("div"); d.id = "tpbP"; d.textContent = "0%"; d.style.cssText = "position:fixed;left:300px;top:300px"; document.body.appendChild(d); });
  await beat(p, "Fast & Victorious, the score", 'FVCine.score(document.getElementById("tpbP"), 5)', "#tpbP", { wait: 900 });
})()]);
// on its own: the two above keep the computer busy, and a late frame reads as an early sound
await (async () => {
  // the last seconds of Impostor's vote (v2.232.0): a number, and the walls at zero
  const p = await page("/impostor.html"); await p.evaluate(() => { const real = impNowMs; window.tpbAt = 0; window.impNowMs = () => real() + tpbAt; });
  // two seconds before the number, as in a game; the clock then jumps to its last 60 ms
  const TICK = "ImpCount.tick({key:tpbK,ends:tpbE,fast:true,still:false,heart(){}})", ready = ms => "new Promise(q=>{ImpCount.stop();tpbAt=0;tpbK='b'+Math.random();tpbE=impNowMs()+4700;" + TICK + ";setTimeout(()=>{tpbAt+=tpbE-impNowMs()-" + (ms + 700) + ";" + TICK + ";setTimeout(q,350)},250)})", at = ms => "tpbAt+=tpbE-impNowMs()-" + (ms + 60) + ";" + TICK;
  const one = async (name, ms, el, rest) => { await p.evaluate(ready(ms)); await beat(p, name, at(ms), el, { wait: 400, again: ready(ms), rest }); };
  await one("Impostor, the vote's 3", 3000, '.vc[data-n="3"].hit .vc-num'); await one("Impostor, the vote's 1", 1000, '.vc[data-n="1"].hit .vc-num'); await one("Impostor, the walls at zero", 0, ".vc-wall .vc-time", 900);
})();
await b.close(); srv.close();
if (process.argv.includes("-v") || bad.length) console.log(lines.map(l => "  " + l).join("\n"));
if (bad.length){ console.log("beats: " + bad.length + " off the beat\n  " + bad.join("\n  ")); process.exit(1); }
console.log("beats: " + lines.length + " moments, every sound on its landing");
