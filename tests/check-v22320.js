// check-v22320 — the last seconds of Impostor's vote (the owner, 25 December 2026: "countdown before the
// voting finish on imposter should have an epic animation as well !"). Plays impostor-count.js on a clock of
// its own. Fails if: a number strikes off the room's clock, the beats are all alike, someone who comes in late
// gets a slam, a wall falls when everyone has voted early, something is left on the page, anything takes a tap,
// or it could know who the impostor is. What it looks like: frame by frame in a browser; its sounds: tests/beats.mjs.
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL " + n); } };
const js = read("impostor-count.js"), css = read("impostor-count.css").replace(/\/\*[\s\S]*?\*\//g, ""), html = read("impostor.html"), cine = read("impostor-cine.js"), app = read("app-common.js"), code = js.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");

function world(){
  let T = 1e6, id = 0; const jobs = [], log = [], page = new Set(), on = {};
  const el = cls => { const e = { className: cls || "", style: { setProperty(){} }, attrs: {}, kids: {}, classList: { add: c => { e.className += " " + c; }, contains: c => e.className.split(" ").includes(c) }, setAttribute(k, v){ e.attrs[k] = v; }, appendChild(c){ page.add(c); }, remove(){ page.delete(e); }, animate(){}, querySelector(q){ return e.kids[q] = e.kids[q] || el(); }, get firstChild(){ return e.querySelector("in"); } }; return e; };
  const doc = { hidden: false, body: el(), documentElement: { clientWidth: 390 }, createElement: () => el(), getElementById: i => i === "impVoteList" ? { getBoundingClientRect: () => ({ top: 150, bottom: 400, left: 0, width: 300, height: 250 }) } : null, addEventListener: (k, f) => { on[k] = f; } };
  const w = { document: doc, innerHeight: 700, pageYOffset: 0, performance: { now: () => T }, impNowMs: () => T, RRG: { t: k => k }, TPSfx: { play: (n, o) => log.push([T, n, !!(o && o.soft)]), clip: n => log.push([T, n]), preloadClips(){} }, setTimeout: (f, ms) => { jobs.push({ at: T + Math.max(0, ms || 0), f, id: ++id }); return id; }, clearTimeout: i => { const k = jobs.findIndex(j => j.id === i); if (k >= 0) jobs.splice(k, 1); } }; w.window = w;
  vm.runInNewContext(js, w);
  const run = to => { for (;;){ jobs.sort((a, b) => a.at - b.at); if (!jobs.length || jobs[0].at > to) break; const j = jobs.shift(); T = j.at; j.f(); } T = to; };
  const ends = o => ({ key: "r1", ends: 1e6 + 14000, fast: false, still: false, heart: s => log.push([T, "heart", s]), ...o });
  return { log, page, w, on, now: () => T, run, play(from, to, o = {}, step = 125){ T = Math.max(T, from); for (let t = from; t <= to; t += step){ run(t); w.ImpCount.tick(ends(o)); } }, has: c => [...page].some(e => e.className.split(" ").includes(c)) };
}
const E = 1e6 + 14000, left = t => E - t;
{ const a = world(); a.play(1e6, E + 60); const s = a.w.ImpCount.struck();
  check("ten to zero, each struck on the room's clock", s.map(x => x[0]).join() === "10,9,8,7,6,5,4,3,2,1,0" && s.every(x => Math.abs(x[1] - x[0] * 1000) <= 2)); check("zero brings the walls down", a.has("vc-wall"));
  const loud = n => a.log.filter(x => Math.abs(left(x[0]) - n * 1000) < 40 && x[1] !== "i3-rise").map(x => x[1] + (x[2] ? "-" : "+")).join();
  check("not ten equal beats: ten strikes, then only the heart, then harder and harder", /stSlam-/.test(loud(10)) && loud(8) === "heart-" && /stTockHi/.test(loud(5)) && /stSlam-/.test(loud(3)) && /stSlam\+/.test(loud(2)) && /stSlam\+/.test(loud(1)));
  a.run(E + 130); check("the boom falls as the walls meet, once", a.log.filter(x => x[1] === "boom").length === 1 && Math.abs(a.log.find(x => x[1] === "boom")[0] - E - 108) < 4);
  a.run(E + 200); a.w.ImpCount.over(); a.run(E + 1200); check("the count opens the walls, within a second, and nothing is left", a.page.size === 0); }
{ const a = world(); a.play(1e6, E - 3400); a.w.ImpCount.over(); a.run(E + 3000); check("everyone voted early: it goes, no wall, no more sound", a.page.size === 0 && !a.log.some(x => x[1] === "boom" || x[0] > E - 3400)); }
{ const a = world(); a.play(1e6, E - 120); a.w.ImpCount.over(); check("closed a blink before this device's zero: still the walls", a.has("vc-wall")); }
{ const a = world(); a.play(E - 3500, E - 3300); check("in the middle of a second: the number, without its slam", a.has("vc") && !a.has("hit") && !a.log.length); a.play(E - 3250, E - 2900); check("and the next one with it", a.has("hit")); }
{ const a = world(); a.play(1e6, E + 60, { fast: true }); check("fast mode: three, two, one and the walls", a.w.ImpCount.struck().map(x => x[0]).filter(n => n <= 3).join() === "3,2,1,0" && !a.log.some(x => left(x[0]) > 3100)); }
{ const a = world(); a.play(1e6, E + 60, { still: true }); check("less motion: still numbers, a still wall", !a.has("hit") && a.has("still")); }
{ const a = world(); a.play(1e6, E - 2500); a.w.document.hidden = true; a.on.visibilitychange(); check("a hidden tab holds nothing", (a.run(E - 2000), a.page.size === 0)); a.w.document.hidden = false; a.play(E - 1900, E - 1700); check("and comes back to the number that is on", a.has("vc") && !a.has("hit")); }
{ const a = world(); a.play(1e6, E + 60); a.run(E + 5000); check("a vote nobody closes gives the board back", a.page.size === 0); }
check("it knows nothing about roles, words or votes", !/role|impostor\b|word|votes|myReveal/i.test(code.replace(/impVote\w+|imp\.voteLast/g, "")));
check("nothing takes a tap", [".vc-near", ".vc", ".vc-wall"].every(s => new RegExp("(^|\\n)\\" + s + "\\{[^}]*pointer-events:none").test(css)));
{ const moved = [...css.matchAll(/@keyframes [\w]+\{((?:[^{}]*\{[^{}]*\})*)/g)].map(m => m[1]).join(""); check("only transform and opacity move", !moved.replace(/(opacity|transform|animation-timing-function):[^;}]*/g, "").match(/[a-z-]+:/)); }
check("one flash in the whole vote", (css.match(/animation:vcFlash/g) || []).length === 1 && !/infinite/.test(css)); check("reduced motion stops it in the styles too", /prefers-reduced-motion: reduce\)\{ \.vc \*, \.vc-wall \*\{ animation:none !important/.test(css));
check("both languages", ["imp.voteLast", "sd.cnTime"].every(k => new RegExp('"' + k + '":\\s*\\{ en: "[^"]+", ko: "[^"]*[가-힣]').test(app)));
check("the page loads it before the film, and the film tells it", html.indexOf("impostor-count.js?v=") > 0 && html.indexOf("impostor-count.js?v=") < html.indexOf("impostor-cine.js?v=") && html.includes("impostor-count.css?v=") && /ImpCount\.tick\(\{ key/.test(cine) && /ImpCount\.over\(\)/.test(cine) && /ImpCount\.stop\(\)/.test(cine));
// Two parts of a page must not share a state's name. still-here.css drew its card as ".still", so everything that said
// "still" for less movement (.cine.still, .vc-wall.still) also took the card's opacity:0 and could not be seen.
{ const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@(keyframes|font-face)[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, ""), KNOWN = ["hidden", "switch-row", "lv3-ic"];   // helpers made to be shared; a comma inside :is( ) ends no selector: ".rv-sheet > :is(.a, .rv-card)" is not a bare .rv-card
  const rules = c => [...strip(c).matchAll(/([^{};]+)\{([^{}]*)\}/g)].flatMap(m => m[1].split(/,(?![^(]*\))/).map(s => [s.trim(), m[2]]));
  const clashes = (page, get) => { const h = read(page), sheets = [...h.matchAll(/<link rel="stylesheet" href="([\w-]+\.css)/g)].map(m => [m[1], get(m[1])]).concat([...h.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m, i) => ["style " + i, m[1]])), bare = {}, out = new Set();
    for (const [f, c] of sheets) for (const [s, b] of rules(c)){ const m = s.match(/^\.([\w-]+)$/); if (m && /(^|;)\s*(position|opacity|display|inset|z-index|visibility|transform)\s*:/.test(b)) (bare[m[1]] = bare[m[1]] || new Set()).add(f); }
    for (const [f, c] of sheets) for (const [s] of rules(c)) for (const m of s.matchAll(/(?:\.[\w-]+){2,}/g)){ const cl = m[0].slice(1).split("."); cl.slice(1).forEach(n => { if (bare[n] && !bare[n].has(f) && !KNOWN.includes(n) && !(bare[cl[0]] && [...bare[n]].some(x => bare[cl[0]].has(x)))) out.add(page + ": ." + n + " of " + [...bare[n]] + " also hits " + m[0] + " of " + f); }); }
    return [...out]; };
  const all = fs.readdirSync(root).filter(f => /\.html$/.test(f)).flatMap(p => clashes(p, read)); check("no part of a page takes another part's name: " + all.join("; "), !all.length);
  check("and this would have caught it", clashes("impostor.html", f => read(f) + (f === "still-here.css" ? ".still{ opacity:0; }" : "")).length >= 2); }
console.log((fail ? "FAILED" : "OK") + " check-v22320: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
