// tests/heard.mjs — (the owner, 26 December 2026: "there should be no sounds to indicate someone is
// impostor if players are playing in the same room"). tests/hidden.mjs compares what is seen; this one
// compares what is heard. Opens Impostor with the network off in two seats of the same round, once with
// a word and once as the impostor (alone, or one of two), presses the same things at the same moments
// on a clock of its own, and writes down everything the page asks the loudspeaker for: each recording,
// each drawn note with its pitch and loudness, the music and every time it steps back, the narrator,
// the place's own sounds, and a phone that buzzes. The two lists have to be the same, to the millisecond,
// from the deal to the last note of the results. A sound that only one role can cause fails, whoever
// plays it and however it is played: the notes are caught where the browser would play them.
// The 3D film isn't drawn here (no 3D in this browser), so the moments that it and the narrator are
// told are compared instead; what the film makes of them knows no role (check-v22210).
// node tests/heard.mjs [--show] [--only n]. Needs a browser, as tests/center.mjs does.
import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), SHOW = process.argv.includes("--show"), ONLY = process.argv.includes("--only") ? Number(process.argv[process.argv.indexOf("--only") + 1]) : -1;
let puppeteer, chromium;
for (const dir of [process.env.TP_BROWSER, root, path.join(root, ".."), "/home/claude/rig"].filter(Boolean)){
  try { const q = createRequire(path.join(dir, "x.js")); puppeteer = (await import(q.resolve("puppeteer-core"))).default; chromium = (await import(q.resolve("@sparticuz/chromium"))).default; break; } catch(e){}
}
if (!puppeteer || !chromium){ console.log("heard: NOT RUN, no browser here. After a change to a sound in Impostor, play a round as the impostor and as somebody else, and listen to both."); process.exit(0); }
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise(f => srv.listen(0, "127.0.0.1", f)); const base = "http://127.0.0.1:" + srv.address().port;
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--no-proxy-server", "--mute-audio", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
const sleep = ms => new Promise(r => setTimeout(r, ms)), bad = []; let sounds = 0, rounds = 0;

// The page's own clock, and a loudspeaker that writes down what it is asked for.
function ear(o){
  const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(k){ return /webgl/.test(k) ? null : gc.apply(this, arguments); };
  const AT = 1798200000000, realTimeout = window.setTimeout.bind(window); let t = 0, id = 1, seed = 7; const jobs = new Map(), frames = new Map();
  Date.now = () => AT + Math.round(t); Performance.prototype.now = () => t;
  Math.random = () => HEAR.on ? .5 : (seed = seed * 16807 % 2147483647) / 2147483647;
  window.setTimeout = (fn, ms, ...a) => { jobs.set(++id, { at: t + Math.max(0, Number(ms) || 0), n: id, fn, a }); return id; };
  window.setInterval = (fn, ms, ...a) => { const every = Math.max(4, Number(ms) || 0); jobs.set(++id, { at: t + every, n: id, fn, a, every }); return id; };
  window.clearTimeout = window.clearInterval = x => { jobs.delete(x); };
  window.requestAnimationFrame = fn => { frames.set(++id, fn); return id; }; window.cancelAnimationFrame = x => { frames.delete(x); };
  const HEAR = window.HEAR = { on: false, list: [], moments: [], busy: 0,
    log(what){ if (HEAR.on) HEAR.list.push([Math.round(t), what]); },
    rest: () => new Promise(r => realTimeout(r, 0)),
    async settle(){ for (let i = 0, still = 0; i < 4000 && still < 4; i++){ await new Promise(r => realTimeout(r, HEAR.busy ? 5 : 0)); still = HEAR.busy ? 0 : still + 1; } },
    async run(ms){
      const end = t + ms; let frame = t + 32;
      for (;;){
        let next = null; for (const j of jobs.values()) if (j.at <= end && j.at <= frame && (!next || j.at < next.at || (j.at === next.at && j.n < next.n))) next = j;
        if (next){ t = Math.max(t, next.at); if (next.every) next.at = t + next.every; else jobs.delete(next.n); try { typeof next.fn === "function" && next.fn(...next.a); } catch(e){ console.warn(e); } await null; if (HEAR.busy) await HEAR.settle(); continue; }
        if (frame > end) break;
        t = frame; frame += 32; const f = [...frames.values()]; frames.clear(); f.forEach(x => { try { x(t); } catch(e){ console.warn(e); } }); if (f.length) await null;
      }
      t = end; await HEAR.settle();
    } };
  const num = v => typeof v === "number" ? Number(v.toPrecision(3)) : v, when = v => v ? " at +" + Math.max(0, Math.round((v - t / 1000) * 1000)) : "";
  const param = (what, v) => { const p = { get value(){ return v; }, set value(x){ if (x !== v) HEAR.log(what + " " + num(x)); v = x; } };
    ["setValueAtTime", "linearRampToValueAtTime", "exponentialRampToValueAtTime", "setTargetAtTime"].forEach(k => { p[k] = (x, at, c) => { v = x; HEAR.log(what + " " + k.replace(/(Value)?AtTime|ToValue/g, "") + " " + num(x) + when(at) + (c ? " over " + num(c) : "")); return p; }; });
    p.cancelScheduledValues = p.cancelAndHoldAtTime = () => p; p.setValueCurveAtTime = (a, at) => { HEAR.log(what + " curve " + [...a].map(num).join(",") + when(at)); return p; }; return p; };
  // a recording is known by its size: the page never says its name to the loudspeaker
  const names = new Map(), get = window.fetch.bind(window);
  window.fetch = function(u, x){ HEAR.busy++; const url = String((u && u.url) || u); return get(u, x).then(r => { const ab = r.arrayBuffer.bind(r); r.arrayBuffer = () => { HEAR.busy++; return ab().then(d => { names.set(d.byteLength, url.split("/").pop().split("?")[0]); return d; }).finally(() => { HEAR.busy--; }); }; return r; }).finally(() => { HEAR.busy--; }); };
  class Buf { constructor(name, sec){ this.name = name; this.duration = sec; this.sampleRate = 44100; this.length = Math.round(sec * 44100); this.numberOfChannels = 1; this.d = null; } getChannelData(){ return this.d || (this.d = new Float32Array(this.length)); } copyToChannel(){} }
  class Node_ { constructor(c, kind){ this.context = c; this.kind = kind; } connect(n){ return n; } disconnect(){} addEventListener(k, f){ if (k === "ended") this.onended = f; } }
  class Ctx { constructor(){ this.state = "running"; this.sampleRate = 44100; this.destination = new Node_(this, "out"); this.listener = {}; }
    get currentTime(){ return t / 1000; } get baseLatency(){ return 0; } get outputLatency(){ return 0; }
    resume(){ return Promise.resolve(); } suspend(){ return Promise.resolve(); } close(){ return Promise.resolve(); } addEventListener(){} removeEventListener(){}
    decodeAudioData(d, ok){ const buf = new Buf(names.get(d.byteLength) || "recording of " + d.byteLength + " bytes", d.byteLength / 12000); return new Promise(r => { if (ok) ok(buf); r(buf); }); }
    createBuffer(ch, n, rate){ return new Buf("noise", n / rate); }
    node(kind, params){ const n = new Node_(this, kind); for (const k in params) n[k] = param(kind + "." + k, params[k]); return n; }
    createGain(){ return this.node("loud", { gain: 1 }); } createBiquadFilter(){ return this.node("filter", { frequency: 350, Q: 1, gain: 0, detune: 0 }); }
    createDynamicsCompressor(){ return this.node("press", { threshold: -24, knee: 30, ratio: 12, attack: .003, release: .25 }); }
    createStereoPanner(){ return this.node("side", { pan: 0 }); } createDelay(){ return this.node("echo", { delayTime: 0 }); } createConvolver(){ return this.node("hall", {}); } createWaveShaper(){ return this.node("shape", {}); }
    createAnalyser(){ return Object.assign(this.node("meter", {}), { fftSize: 32, frequencyBinCount: 16, getByteFrequencyData(){}, getFloatTimeDomainData(){} }); }
    source(kind, params, say){ const n = this.node(kind, params); let over = 0; const end = ms => { clearTimeout(over); over = setTimeout(() => { if (n.onended) n.onended({}); }, ms); };
      n.start = (at, from, len) => { HEAR.log("PLAY " + say(n) + when(at) + (from ? " from " + num(from) : "") + (len ? " for " + num(len) : "")); if (n.buffer && !n.loop) end(((at || 0) ? Math.max(0, at - t / 1000) : 0) * 1000 + (len || n.buffer.duration) * 1000); };
      n.stop = at => { if (n.buffer) HEAR.log("STOP " + say(n) + when(at)); end(at ? Math.max(0, at * 1000 - t) : 0); }; return n; }
    createOscillator(){ return Object.assign(this.source("note", { frequency: 440, detune: 0 }, n => "note, " + n.type), { type: "sine", setPeriodicWave(){} }); }
    createBufferSource(){ return Object.assign(this.source("record", { playbackRate: 1, detune: 0 }, n => (n.buffer ? n.buffer.name : "nothing") + (n.loop ? ", round and round" : "")), { buffer: null, loop: false }); } }
  window.AudioContext = window.webkitAudioContext = Ctx; window.OfflineAudioContext = window.webkitOfflineAudioContext = Ctx;
  HTMLMediaElement.prototype.play = function(){ HEAR.log("PLAY file " + String(this.src).split("/").pop().split("?")[0]); return Promise.resolve(); };
  try { Object.defineProperty(navigator, "vibrate", { configurable: true, value: x => { HEAR.log("BUZZ " + x); return true; } }); } catch(e){}
  if (window.speechSynthesis) window.speechSynthesis.speak = u => HEAR.log("SAY " + u.text);
  document.addEventListener("imp:moment", e => { if (HEAR.on) HEAR.moments.push(Math.round(t) + " " + (HEAR.over ? e.detail.name : JSON.stringify(e.detail))); });
  localStorage.setItem("tp_lang", o.lang); localStorage.setItem("tp_theme", "light"); localStorage.setItem("tp_house_guest", JSON.stringify({ born: 1, told: 1, purse: { earned: 50, spent: 0, today: 0, dayAt: 1 }, gift: { n: 0, k: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), at: Date.now(), a: 5 } }));
  localStorage.setItem("rrgGuestProfile", JSON.stringify({ name: "Mia", avatarId: "turtle", description: "" }));
}

async function open(o, card){
  const p = await (await b.createBrowserContext()).newPage(); await p.setViewport({ width: o.w, height: o.w < 900 ? 844 : 900, isMobile: o.w < 900, hasTouch: o.w < 900 });
  if (o.still) await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  p.on("pageerror", e => /firebase is not defined/.test(e.message) || bad.push("the page broke: " + (process.env.STACK ? e.stack : e.message)));
  await p.evaluateOnNewDocument(ear, o); await p.goto(base + "/impostor.html", { waitUntil: "load" }); await p.evaluate(() => HEAR.run(2000));
  await p.evaluate((o, card) => {
    const no = () => Promise.resolve(), ref = { child: () => ref, set: no, update: no, remove: no, push: () => ref, on(){}, off(){}, once: () => Promise.resolve({ val: () => null }), onDisconnect: () => ({ set: no, update: no, remove: no, cancel: no }), transaction: no };
    const names = ["Mia", "Nathan", "Joel", "Grace", "Hannah", "Daniel", "Ruth"], faces = ["turtle", "dolphin", "koala", "wombat", "magpie", "kangaroo", "wallaby"], players = {};
    names.forEach((n, i) => { players["p" + i] = { name: n, avatarId: faces[i], online: true, joinedAt: i + 1 }; });
    const cat = window.IMPOSTOR_BANK.categories.slice().sort((a, b) => b.words.length - a.words.length)[0], grid = cat.words.map(w => w.w || w.word || w), word = o.long ? grid.slice().sort((a, b) => b.length - a.length)[0] : grid[1];
    Object.assign(impState, { code: "ABCD", playerId: "p0", playerName: "Mia", roomRef: ref, serverOffsetMs: 0 });
    window.HID = { word, half: word.slice(0, Math.max(3, word.length - 1)), card: Object.assign({ round: 1 }, card, card.role === "faithful" ? { word } : {}), chat: {},
      players, say(from, more){ HID.chat["m" + Object.keys(HID.chat).length] = Object.assign({ from, name: players[from].name, at: Date.now() }, more); HID.draw(...HID.last); },
      draw(phase, more, lobby){
        HID.last = [phase, more, lobby]; const now = Date.now(); HID.begun = HID.begun || now;
        const room = { status: lobby ? "lobby" : "playing", round: lobby ? 0 : 1, hostId: "p1", host: "p1", players, createdAt: HID.begun - 9e5, chat: Object.assign({}, HID.chat), imp: lobby ? { cinematic: !o.fast } : Object.assign({ phase, categoryId: cat.id, grid, turnOrder: Object.keys(players), count: o.two ? 2 : 1, days: o.two ? 5 : 2, size: o.two ? 7 : 5, day: 1, cinematic: !o.fast }, more) };
        impState.myReveal = lobby || (o.late && !HID.landed) ? null : HID.card; impOnRoomValue({ val: () => room });
      } };
    window.dispatchEvent(new Event("pointerdown")); document.dispatchEvent(new Event("pointerdown")); HID.draw("", {}, true);
  }, o, card);
  await p.evaluate(() => HEAR.run(4000)); await p.evaluate(() => { HEAR.on = true; HEAR.list = []; }); return p;
}

const WHO = ["civilian", "impostor", "guardian", "watchman"];
async function round(o){
  const name = [o.lang, o.w < 900 ? "phone" : "computer", o.two ? "two impostors" : "one impostor", o.fast ? "Fast" : "Cinematic", o.still && "still pictures", o.late && "the card lands late", o.long && "the longest word", o.skip && "the film tapped away"].filter(Boolean).join(", ");
  const seats = [{ role: "faithful" }, o.two ? { role: "impostor", partners: ["p3"] } : { role: "impostor" }].concat(o.fast ? [] : { role: "faithful", job: "guardian" }, o.two && !o.fast ? { role: "faithful", job: "watchman" } : []), ps = await Promise.all(seats.map(c => open(o, c)));
  const both = (f, ...a) => Promise.all(ps.map(p => p.evaluate(f, ...a))), run = ms => both(ms => HEAR.run(ms), ms);
  const steps = [], from = seats.map(() => 0), fromM = from.slice();
  const mark = async what => { const got = await both(() => [HEAR.list, HEAR.moments]); const now = got.map(([l, m], i) => { const x = [l.slice(from[i]), m.slice(fromM[i])]; from[i] = l.length; fromM[i] = m.length; return x; }); steps.push([what, now]); };
  const draw = async (ph, more, ms) => { await both((ph, more) => { const at = Date.now(), m = JSON.parse(JSON.stringify(more || {}), (k, v) => typeof v === "string" && /^\+-?\d+$/.test(v) ? at + Number(v) : v); HID.draw(ph, m); }, ph, more); await run(ms || 0); };
  const tap = async (sel, ms) => { await both(s => { const e = [...document.querySelectorAll(s)].find(x => x.checkVisibility()) || document.querySelector(s); if (!e) throw new Error("nothing to press: " + s); e.click(); }, sel); await run(ms || 300); };
  const film = async () => { for (let i = 0; i < 80 && (await both(() => ImpCine.busy())).some(Boolean); i++) await run(250); await run(600); };
  const write = async (words, how) => { await both((w, how) => { const e = document.getElementById("impClueInput"); e.value = w === "word" ? HID.word : w === "half" ? HID.half : w; e.dispatchEvent(new Event("input", { bubbles: true })); if (how === "Enter") e.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); else [...document.querySelectorAll("#impClueRow button")].find(x => x.checkVisibility()).click(); }, words, how); await run(500); };

  // the deal, and the card turned over and back
  const dark = { quiet: !o.two, nightFrom: "+9000", nightEndsAt: "+29000" }, writing = { turnEndsAt: "+40000" };
  await draw(o.fast ? "clues" : "night", o.fast ? writing : dark, 6000); await mark("the deal");
  await tap(".cine-deal", 1200); if (o.late){ await both(() => { HID.landed = true; HID.draw(...HID.last); }); await run(700); } await mark("the card, turned");
  await tap(".cine-deal", 400); await tap(".cine-deal", 900); await mark("the card, over and back"); await tap(".cine-go", 400); await film(); await mark("the card, put away");
  if (!o.fast){
    const day = o.two ? 1 : 2, out = { p5: { day: 2, role: "innocent", night: true } }, sent = { morning: { p0: { p: "x", i: "x", box: "x" } } };
    await draw("night", { day, nightFrom: "+-1000", nightEndsAt: "+30000" }, 9000); await mark("the night opens");
    // p3 is the other impostor: everybody can press everybody, once and twice, in any order
    for (const [who, what] of [["p3", "the first press"], ["p3", "the same one again"], ["p2", "another"], ["p3", "back to the first"], ["p2", "and to the other"], ["p2", "the other again"], ["p5", "a third"], ["p0", "myself"], ["p2", "and somebody else"]]){ await tap("[data-imp-night=" + who + "]", 700); await mark("night, " + what); }
    await draw("night", { day, nightFrom: "+-20000", nightEndsAt: "+9000", night: { p1: { p: "x", i: "x", a: "x" }, p3: { p: "x", i: "x", a: "x" } } }, 2500); await mark("night, others have picked");
    await draw("night", { day, nightFrom: "+-20000", nightEndsAt: "+11000" }, 11500); await mark("night, its last seconds");
    for (const [what, more] of [["somebody taken", { day: 2, taken: "p5", out }], ["somebody saved", { day: 3, saved: "p2" }], ["nobody", { day: 4 }]]){
      await draw("night", { day: more.day, nightFrom: "+-1000", nightEndsAt: "+9000" }, 1500); await draw("clues", Object.assign({}, sent, more, writing), 400);
      await both(d => { if (HID.card.job === "watchman"){ impNotes(impState.room).news[d] = { who: "p3", bad: true }; impRenderRound(); } }, more.day); await run(5600); await film(); await tap("#impRevealBtn", 500); await tap("#impRevealBtn", 500); await mark("the morning, " + what);
    }
    await draw("clues", writing, 9000); await film(); await run(6000); await mark("back at the clues");
  }
  // the card on the board, and every way a clue is turned down
  await run(1500); await tap("#impRevealBtn"); await tap("#impRevealBtn"); await mark("the card on the board");
  for (const [what, w] of [["an empty clue", ""], ["a clue too long", "one two three four five six seven"], ["half of the word", "half"], ["the word itself", "word"]]) for (const how of ["Send", "Enter"]){
    if (w === "half" || w === "word") await both(() => { impState.clueSending = ""; });   // an impostor's guess is sent; let them write another
    await write(w, how); await mark(what + ", " + how); }
  await both(() => { impState.clueSending = ""; document.getElementById("impClueInput").value = ""; });
  await draw("clues", { turnEndsAt: "+10500" }, 5000); await mark("the clock runs out on a clue");
  const clues = {}; ["p0", "p1", "p2", "p3", "p4", "p5", "p6"].forEach((p, i) => { clues[p] = { text: "clue " + (i + 1), at: 1 }; });
  await both(() => { impState.myClue = { key: "ABCD:" + impDayKey(impState.room), text: "clue 1" }; });
  await draw("clues", { turnEndsAt: "+9000", clues: { p2: clues.p2 } }, 600); await draw("clues", { turnEndsAt: "+8000", clues: { p0: clues.p0, p2: clues.p2 } }, 8500); await mark("the clues come in");
  const said = { clues, revealOrder: Object.keys(clues) };
  await both(() => { HID.shown = Date.now(); }); await draw("reveal", Object.assign({ revealAt: "+500" }, said)); const at = (await both(() => HID.shown))[0] + 500;
  for (let i = 0; i < 10; i++){ await draw("reveal", Object.assign({}, said, { revealAt: at }), 2600); } await mark("the clues are shown");
  // the debate, with what people say
  const talk = Object.assign({ revealAt: at, debateEndsAt: "+14000" }, said); await draw("debate", talk); await film(); const until = await both(() => Date.now() + 12000); talk.debateEndsAt = until[0]; await draw("debate", talk);
  await both(() => HID.say("p3", { text: "I know that one" })); await run(1500); await both(() => HID.say("p5", { key: "imp.qSuspect", params: { name: "Mia" }, text: "" })); await run(1500);
  await tap("#impRevealBtn", 500); await tap("#impRevealBtn", 500); await draw("debate", Object.assign({}, talk, { ready: { p1: true } }), 9000); await mark("the debate");
  // the vote, to its last second
  const votes = { voteEndsAt: "+20000", votes: {} }; await draw("vote", Object.assign(votes, said)); await film(); votes.voteEndsAt = (await both(() => Date.now() + 14000))[0];
  await tap("#impVoteList .imp-vote-btn", 700); await tap("#impVoteList .imp-vote-btn:nth-child(3)", 700); await draw("vote", Object.assign({}, said, votes, { votes: { p4: "p1" } }), 500); await draw("vote", Object.assign({}, said, votes, { votes: { p0: "p3", p4: "p1" } }), 12500); await mark("the vote");
  // on the stand: the other one there, then me; my answer changed twice; the verdict both ways; and the note, opened, written and put away
  if (o.two || !o.fast){ for (const who of ["p3", "p0"]){ const on = Object.assign({}, said, { stand: { pid: who } });
      await both(() => { impState.choice = null; }); await draw("vote", Object.assign({}, said, { voteEndsAt: "+9000", votes: {} }), 300); if (!o.fast){ await draw("stand", Object.assign({}, on, { standFrom: "+3000", standEndsAt: "+18000" }), 3000); await film(); await both(w => HID.say(w, { text: "I do know it" }), who); await run(6500); await mark(who + " on the stand"); }
      const when = { decideFrom: "+-1000", decideEndsAt: "+9000" }; await draw("decide", Object.assign({}, on, when), 900); await film(); if (who !== "p0"){ await tap("#impSendBtn", 500); await tap("#impStayBtn", 500); await tap("#impSendBtn", 500); } await draw("decide", Object.assign({}, on, when, { choice: { p1: { d: 1 }, p2: { p: "x", i: "x", a: "x" } } }), 7500); await mark(who + ": send away or stay"); }
    await tap("#impNoteBtn", 400); await both(() => { const e = document.getElementById("impNoteInput"); e.value = "Farewell, friends"; e.dispatchEvent(new Event("input", { bubbles: true })); }); await run(600); await both(() => { const e = document.getElementById("impNoteInput"); e.value = HID.word; e.dispatchEvent(new Event("input", { bubbles: true })); }); await run(600); await tap("#impNoteBtn", 400); await mark("the note"); }
  if (o.two){   // somebody goes, and a second night falls: this seat is still in
    const last = { day: 1, accusedId: "p5", role: "innocent", votes: { p1: "p5", p2: "p5" }, said: { day: 1, pid: "p5", away: true, order: [{ pid: "p1", away: true }, { pid: "p2", away: false }, { pid: "p0", away: true }, { pid: "p3", away: true }, { pid: "p4", away: true }, { pid: "p6", away: false }] } }, past = { 1: { clues } };
    await draw(o.fast ? "clues" : "night", Object.assign({ day: 2, last, past, out: { p5: { day: 1, role: "innocent" } } }, o.fast ? { turnEndsAt: "+50000" } : { nightFrom: "+14000", nightEndsAt: "+34000" }), 4000); await film(); await run(12000); await mark("somebody is out");
    if (!o.fast){ await tap("[data-imp-night=p3]", 700); await tap("[data-imp-night=p2]", 700); await tap("[data-imp-night=p2]", 700); await mark("the second night"); }
    await draw("clues", { day: 2, last, past, out: { p5: { day: 1, role: "innocent" } }, turnEndsAt: "+30000" }, 3000); await film(); await write("clue 2", "Send"); await mark("a clue somebody has given");
    await both(() => { impState.clueSending = ""; }); await draw("vote", Object.assign({}, said, { day: 2, last, past, out: { p5: { day: 1, role: "innocent" } }, voteEndsAt: "+20000", votes: { p1: "p2" } }), 2500); await film(); await mark("the second vote");
  }
  // a clue that is turned down: whatever is wrong with it, it is answered the same, or the odd one out tells who knows the word
  const no = steps.filter(s => /^(an empty clue|a clue too long|half of the word|the word itself), Send$/.test(s[0])).map(([what, [x]]) => [what, x[0].filter(e => /^PLAY/.test(e[1])).map(e => e[1]).join(" | ")]);
  no.forEach(([what, x]) => { if (x !== no[0][1]) bad.push(`${name}: ${what}: turned down with "${x}", and ${no[0][0]} with "${no[0][1]}"`); }); if (no.length !== 4) bad.push(name + ": not every wrong clue was tried");
  // the end, the same for whoever won: the impostors got away
  // Somebody's own shells come down their screen a while after the last note, once their account has them: by then
  // everybody knows who it was, and that takes as long as it takes (v2.471.0: 75 ms apart, now and then). They are
  // counted, and every other sound is still compared to the millisecond.
  await both(() => { HEAR.over = true; HEAR.shells = 0; const play = TPSfx.play; TPSfx.play = function(what){ if (what !== "shell") return play.apply(this, arguments); HEAR.shells++; HEAR.on = false; try { return play.apply(this, arguments); } finally { HEAR.on = true; } }; });
  await both(two => { const me = HID.card.role === "impostor", ids = two ? [me ? "p0" : "p6", "p3"] : [me ? "p0" : "p3"]; /* a scene waits until its names can be read, and here each page names somebody else */ ["p0", "p3", "p6"].forEach(p => { HID.players[p].name = "Miriam"; }); HID.draw("results", { day: two ? 2 : 1, votes: { p1: "p2", p4: "p2" }, clues: {}, out: two ? { p2: { day: 2, role: "innocent" } } : null, result: { accusedId: "p2", impostorId: ids[0], impostorIds: ids, caught: false, stealSuccess: false, word: HID.word, points: { p0: 1, p1: 1, p2: 1, p3: 1 } } }); }, !!o.two);
  if (o.skip) for (let i = 0; i < 7; i++){ await run(900); await both(() => { const c = document.querySelector(".cine"); if (c && !c.hidden) c.click(); }); }
  await film(); await run(5000); await mark("the results");
  const shells = await both(() => HEAR.shells); if (new Set(shells).size > 1) bad.push(`${name}: shells come down ${shells.join(", ")} times, by seat`);

  rounds++;
  // two sounds in the same thousandth of a second are one moment: which file was read first says nothing and can't be heard
  for (const [, all] of steps) for (const seat of all) seat[0].sort((a, z) => a[0] - z[0] || (a[1] < z[1] ? -1 : a[1] > z[1] ? 1 : 0));
  for (const [what, [x, ...rest]] of steps){
    if (SHOW) console.log("\n" + name + " / " + what + "\n  " + x[0].map(e => e.join(" ")).filter(e => /PLAY|STOP|BUZZ|SAY/.test(e)).join("\n  "));
    sounds += x[0].filter(e => /^(PLAY|BUZZ|SAY)/.test(e[1])).length;
    rest.forEach((y, n) => { for (const k of [0, 1]){ const i = [...Array(Math.max(x[k].length, y[k].length)).keys()].find(i => String(x[k][i]) !== String(y[k][i])); if (i === undefined) continue;
      const near = l => l.slice(Math.max(0, i - 1), i + 4).map(String).join(" | ") || "nothing";
      bad.push(`${name}: ${what}: ${k ? "the film and the narrator are told" : "one hears"}\n        with a word:  ${near(x[k])}\n        the ${WHO[n + 1]}: ${near(y[k])}`); } });
  }
  for (const must of ["the card, turned", "the clues are shown", "the vote", "the results"].concat(o.fast ? [] : ["night, the first press"])) if (!steps.find(s => s[0] === must)[1].every(x => x[0].some(e => /^PLAY/.test(e[1])))) bad.push(name + ": " + must + ": nothing is heard at all, so nothing was compared");
  await Promise.all(ps.map(p => p.browserContext().close()));
}
const jobs = []; for (const lang of ["en", "ko"]) for (const w of [390, 1440]) for (const two of [false, true]) for (const fast of [false, true]) jobs.push({ lang, w, two, fast, late: (w > 900) !== two && !fast, long: lang === "ko" && !fast, skip: lang === "en" === (w < 900), still: fast && lang === "ko" && w > 900 });
const list = ONLY >= 0 ? [jobs[ONLY]] : jobs;
for (let i = 0; i < list.length; i += 2) await Promise.all(list.slice(i, i + 2).map(o => round(o).catch(e => bad.push(JSON.stringify(o) + " broke: " + (process.env.STACK ? e.stack : e.message)))));
await b.close(); srv.close();
bad.forEach(x => console.log("FAIL  " + x)); console.log(bad.length ? `heard: ${bad.length} differences` : `heard: ${rounds} rounds, ${sounds} sounds, the same ones at the same moments from the seat of a civilian, an impostor, the Guardian and the Watchman`); process.exit(bad.length ? 1 : 0);
