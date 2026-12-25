// check-v23650.js · a file that doesn't arrive (a busy GitHub, a weak line) no longer leaves a dead page.
// Fails if: a page with files lacks the snippet, has another copy of it, or loads something before it; a lost script
// doesn't open the page again, does so without end, at once, or without a word; a style file or picture isn't asked for
// again; a file that is always blocked keeps the page from settling; a page that came whole is ever opened again.
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const MARK = "// ── A file that didn't come", pages = fs.readdirSync(root).filter(f => /\.html$/.test(f)), codes = {};
pages.forEach(f => {
  const s = fs.readFileSync(path.join(root, f), "utf8").replace(/<!--[\s\S]*?-->/g, ""), first = s.search(/<script[^>]*\ssrc=|<link[^>]*rel="stylesheet"/);
  if (first < 0) return;
  const at = s.indexOf(MARK), m = /<script>([\s\S]*?)<\/script>/.exec(s.slice(s.lastIndexOf("<script>", at)));
  codes[f] = m && m[1];
  check(f + ": has it, once, before the first file", at > 0 && at < first && s.split(MARK).length === 2);
});
check("pages found", Object.keys(codes).length >= 14);
const code = codes["index.html"];
check("the same in every page", Object.values(codes).every(c => c === code));

// ── run it, in a browser made of paper ──
const HOME = "https://x.test";
function tab(){ const keep = new Map(); return { keep, open(o = {}){
  const on = {}, timers = [], made = [], w = { reloads: 0, asked: [], href: HOME + (o.page || "/home.html") };
  const el = tag => ({ tagName: tag.toUpperCase(), style: {}, kids: [], on: {}, setAttribute(){}, appendChild(c){ this.kids.push(c); return c; }, addEventListener(k, f){ this.on[k] = f; }, textContent: "" });
  const document = { readyState: "loading", documentElement: { lang: o.lang || "en" }, body: el("body"), getElementById: id => made.filter(x => x.id === id)[0] || null, createElement: t => { const e = el(t); made.push(e); return e; } };
  const window = { location: { get href(){ return w.href; }, origin: HOME, reload(){ w.reloads++; } }, sessionStorage: { getItem: k => keep.has(k) ? keep.get(k) : null, setItem(k, v){ if (o.noStore) throw new Error("no"); keep.set(k, v); } }, localStorage: { getItem: () => null }, addEventListener(k, f){ (on[k] = on[k] || []).push(f); } };
  const navigator = { onLine: o.onLine !== false };
  vm.runInNewContext(code, { window, document, navigator, setTimeout: (f, ms) => timers.push({ f, ms }), JSON, Math, String, encodeURIComponent });
  Object.assign(w, { window, document, made, timers, navigator,
    lose(tag, u, extra){ const t = Object.assign({ tagName: tag, isConnected: true, cloneNode(){ return { clone: true }; }, parentNode: { replaceChild(){ w.asked.push(u); } } }, extra); if (tag === "LINK"){ t.href = u; t.rel = "stylesheet"; } else Object.defineProperty(t, "src", { get: () => u, set: () => w.asked.push(u) }); (on.error || []).forEach(f => f({ target: t })); },
    loaded(){ document.readyState = "complete"; (on.load || []).forEach(f => f()); }, fire(k){ (on[k] || []).splice(0).forEach(f => f()); }, run(){ timers.splice(0).forEach(t => t.f()); } });
  return w; } }; }
const APP = HOME + "/app-common.js?v=1", SMALL = HOME + "/icons.js?v=1";
let t = tab(), w = t.open(); w.loaded(); w.run(); check("a page that came whole is left alone", w.reloads === 0 && !w.made.length && !t.keep.size);
t = tab(); w = t.open(); w.lose("SCRIPT", APP); check("nothing before the rest has come", !w.timers.length); w.loaded();
check("a lost script: it says so and waits", w.reloads === 0 && w.made.some(e => /Getting the rest/.test(e.textContent)) && w.timers.length === 1 && w.timers[0].ms > 500 && w.timers[0].ms < 3000); w.run(); check("then the page opens again, once", w.reloads === 1);
const waits = [w.timers.length]; let n = 1, ms = [];
for (; n < 12; n++){ w = t.open(); w.lose("SCRIPT", APP); w.loaded(); if (!w.timers.length) break; ms.push(w.timers[0].ms); w.run(); if (!w.reloads) break; }
check("not without end: four times", n === 4 && ms.every((x, i) => !i || x > ms[i - 1] * 0.9)); check("then it says what to do, with a button", w.made.some(e => /didn't arrive/.test(e.textContent)) && w.made.some(e => e.tagName === "BUTTON" && e.textContent));
w = t.open({ page: "/stamp.html" }); w.lose("SCRIPT", APP); w.loaded(); check("the next page without its main script says so at once", !w.timers.length && w.made.some(e => e.tagName === "BUTTON"));
w.made.filter(e => e.tagName === "BUTTON")[0].on.click(); check("the button opens the page and starts afresh", w.reloads === 1 && !(JSON.parse(t.keep.get("tp_again")).no || {})[HOME + "/app-common.js"]);
t = tab(); for (let i = 0; i < 6; i++){ w = t.open(); w.lose("SCRIPT", SMALL); w.loaded(); w.run(); } w = t.open({ page: "/house.html" }); w.lose("SCRIPT", SMALL); w.loaded(); check("a small file that is always blocked lets the other pages be", !w.timers.length && !w.made.length);
t = tab(); for (n = 0; n < 9; n++){ w = t.open(); w.lose("SCRIPT", "https://www.gstatic.com/firebasejs/x.js"); w.loaded(); if (!w.timers.length) break; w.run(); } check("somebody else's script: twice, and no message to press", n === 2 && !w.made.some(e => e.tagName === "BUTTON"));
t = tab(); w = t.open(); w.navigator.webdriver = true; w.lose("SCRIPT", "https://www.gstatic.com/firebasejs/x.js"); w.loaded(); check("our own test browsers aren't sent round for Google's", !w.timers.length); w = t.open(); w.navigator.webdriver = true; w.lose("SCRIPT", APP); w.loaded(); check("but for ours they are", w.timers.length === 1);
t = tab(); w = t.open(); w.lose("SCRIPT", APP); w.loaded(); w.run(); w = t.open(); w.loaded(); check("whole at last: the count starts anew", JSON.parse(t.keep.get("tp_again")).n === 0);
t = tab(); w = t.open({ onLine: false }); w.lose("SCRIPT", APP); w.loaded(); w.run(); check("offline: it waits for the line", w.reloads === 0); w.navigator.onLine = true; w.fire("online"); check("and opens again when it is back", w.reloads === 1);
t = tab(); w = t.open(); w.loaded(); w.lose("SCRIPT", APP); w.run(); check("a script fetched later belongs to whoever asked for it", w.reloads === 0);
t = tab(); w = t.open(); w.lose("SCRIPT", APP, { onerror(){} }); w.lose("SCRIPT", HOME + "/visits.js?v=1"); w.loaded(); check("nor one that is handled already, nor the visit counter", !w.timers.length && !w.made.length);
t = tab(); w = t.open(); w.lose("LINK", HOME + "/app.css?v=1"); w.lose("IMG", HOME + "/a.webp"); w.run(); check("a style file and a picture are asked for again by themselves", w.asked.length === 2 && w.reloads === 0); for (let i = 0; i < 9; i++){ w.lose("IMG", HOME + "/a.webp"); w.run(); } check("a picture four times at most", w.asked.length === 5);
w.lose("IMG", "https://elsewhere.test/a.png"); w.lose("LINK", "https://fonts.googleapis.com/css2"); check("only our own", !w.timers.length);
t = tab(); w = t.open({ noStore: true }); w.lose("SCRIPT", APP); w.loaded(); w.run(); check("a browser that keeps nothing isn't sent in circles", w.reloads === 0);
t = tab(); w = t.open({ lang: "ko" }); w.lose("SCRIPT", APP); w.loaded(); check("in Korean too", w.made.some(e => /[가-힣]/.test(e.textContent)));
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
