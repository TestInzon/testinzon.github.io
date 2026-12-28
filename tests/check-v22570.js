// check-v22570: Stamp the Word opens with a film on the Mountain and a golden stamp that brings down the 3, 2, 1 (the
// owner, 25 Dec 2026: "epic scenes like both other games", "3D countdown and all", "sound effects and all").
// Fails if: the film could make a start later, or unequal; a device is left without a count; it is loaded with the page or
// worked on while somebody types; a stamp is heard away from its number; a picture or a sound is missing or heavy.
//   node tests/check-v22570.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n + (x === undefined ? "" : "  " + JSON.stringify(x))); } };
const read = f => fs.readFileSync(path.join(root, f), "utf8"), st = read("stamp.html"), js = read("stamp-cine.js"), css = read("stamp-cine.css"), three = read("stamp-cine3d.js"), mt = read("mountain3d.js"), hall = read("stamp-hall.js");
const obj = (s, at) => { const i = s.indexOf(at), a = s.indexOf("{", i); return vm.runInNewContext("(" + s.slice(a, s.indexOf("}", a) + 1) + ")"); };
const fn = (s, name) => { const i = s.search(new RegExp("(async )?function " + name + "\\(")); let d = 0, j = s.indexOf("{", s.indexOf(")", i)); for (;; j++){ if (s[j] === "{") d++; if (s[j] === "}" && !--d) return s.slice(i, j + 1); } };

// 1. One clock: the player, the scene and the page mean the same moments
const T = obj(js, "var T ="), T3 = obj(three, "export const T ="); check("stamp-cine.js and stamp-cine3d.js have the same marks", JSON.stringify(T) === JSON.stringify(T3), [T, T3]);
const num = n => +new RegExp("const " + n + " = (\\d+)").exec(st)[1], BEAT = num("MP_COUNTDOWN_BEAT_MS"), COUNT = 3 * BEAT + num("MP_COUNTDOWN_READY_MS"), AHEAD = +/AHEAD = (\d+)/.exec(js)[1];
check("the film and the page's count end together", AHEAD + COUNT === T.end && T.beat === BEAT && T.end - T.count === 3 * BEAT, [AHEAD, COUNT, T]);
check("the ready line is said over the hall, not over the mountain", AHEAD > T.hall);

// 2. The start belongs to the room
const c = { StampCine: { ahead: alone => alone ? 0 : AHEAD }, mpState: { active: true }, mpServerNow: () => 1e6, Date }; vm.createContext(c);
vm.runInContext(st.slice(st.indexOf("const MP_COUNTDOWN_BEAT_MS"), st.indexOf("function mpOfflineStale")) + "\nthis.first = mpStartAtNow() - 1e6; this.later = mpStartAtNow(true) - 1e6; mpState.active = false; this.alone = mpStartAtNow() - 1e6;", c);
check("a room's first round waits for the film, for everyone alike", c.first === T.end); check("a later round counts 3, 2, 1 and no more", c.later === 3 * BEAT); check("alone, a device that shows no film doesn't wait for one", c.alone === COUNT);
check("the film never writes to the room", !/roomRef|firebase|\.update\(|transaction/.test(js) && !/roomRef|firebase/.test(three));
const skip = fn(st, "mpSkipFilm"), run = cur => { let out; const x = { MP_SKIP_MS: 2700, mpServerNow: () => 1000 }; vm.createContext(x); const t = /transaction\((function\(cur\)\{[\s\S]*?\n    \})\)/.exec(skip)[1]; return vm.runInContext("(" + t + ")(" + JSON.stringify(cur) + ")", x); };
check("Skip brings the start nearer", run(11000) === 3700); check("and never puts it off", run(3800) === undefined && run(1500) === undefined && run(null) === undefined);
check("Skip is the host's and the co-hosts', and the round still comes from the one who skipped", /!mpCanManage\(\)/.test(skip) && /mpCompleteStart\(mpState\.room\)/.test(skip) && /- MP_START_LEAD_MS/.test(skip));
check("Cancel is the start's own", /cancel: room \? mpCancelStart/.test(st));

// 3. Nothing of it with the page, nothing while somebody types
check("3D comes by import, never with the page", !/stamp-cine3d|mountain3d|stamp-hall/.test(st.replace(/<!--[\s\S]*?-->|<script type="importmap">.*?<\/script>/g, "").replace(/^\s*\/\/.*$/gm, "")) && /import\("\.\/stamp-cine3d\.js" \+ V\)/.test(js));
check("work stops while a round is on", /if \(Cine\.busy\(\) \|\| document\.hidden\) return setTimeout\(look/.test(js) && /StampCine\.busy = function\(\)\{[^\n]*"round"/.test(st));
check("the last picture stands before the round opens", /e < T\.end - 1\d\d/.test(js)); check("nothing of the film takes a press once the round is open", /\.sc-out\{[^}]*pointer-events:none/.test(css));

// 4. The player on a made-up page: a device with pictures only, then one with nothing at all
function play(pics){
  const all = [], el = tag => { const cl = new Set(), n = { tag, style: { setProperty(){} }, children: [], hidden: false, attrs: {}, classList: { add: (...a) => a.forEach(x => cl.add(x)), remove: (...a) => a.forEach(x => cl.delete(x)), contains: x => cl.has(x), toggle: (x, y) => { y === undefined ? (cl.has(x) ? cl.delete(x) : cl.add(x)) : y ? cl.add(x) : cl.delete(x); } }, addEventListener(k, f){ n["on" + k] = f; }, setAttribute(k, v){ n.attrs[k] = v; },
    appendChild(q){ n.children = n.children.filter(z => z !== q); n.children.push(q); q.parentNode = n; return q; }, insertBefore(q){ return n.appendChild(q); }, removeChild(q){ n.children = n.children.filter(z => z !== q); q.parentNode = null; }, get firstChild(){ return n.children[0] || null; }, get offsetWidth(){ return 1; }, getContext: () => null, click(){ if (n.onclick) n.onclick(); } };
    Object.defineProperty(n, "className", { get: () => [...cl].join(" "), set: v => { cl.clear(); String(v).split(" ").filter(Boolean).forEach(x => cl.add(x)); } }); let tx = ""; Object.defineProperty(n, "textContent", { get: () => tx, set: v => { tx = String(v); n.children = []; } }); all.push(n); return n; };
  let raf = null, left = 0, skipped = 0; const heard = [], body = el("body"), w = { console, JSON, Math, Object, Promise, performance: { now: () => 0 }, navigator: { userAgent: "x" }, location: { search: "" }, sessionStorage: { getItem: () => null, setItem(){} }, innerWidth: 900, innerHeight: 600, addEventListener(){}, matchMedia: () => ({ matches: false }), setTimeout: () => 0, clearTimeout(){}, requestAnimationFrame: f => { raf = f; return 1; }, cancelAnimationFrame(){ raf = null; }, RRG: { langPref: () => "ko" }, HTMLScriptElement: { prototype: {} },
    TPSfx: { clip: n => { heard.push([n, T.end - left]); return true; }, play: n => heard.push([n, T.end - left]), clipReady: () => true, preloadClips(){}, stopClip(){} }, Image: function(){ const i = el("img"); i.complete = pics; i.naturalWidth = pics ? 100 : 0; return i; }, document: { body, documentElement: el("html"), createElement: el, currentScript: { src: "stamp-cine.js?v=1" }, addEventListener(){}, hidden: false } };
  w.window = w; vm.createContext(w); vm.runInContext(js, w); const S = w.StampCine, seen = []; left = T.end;
  S.show({ left: () => left, first: true, people: () => [{ id: "a", name: "A", avatarId: "koala", me: true }], title: () => "1", ref: () => "R", may: () => true, skip: () => skipped++, cancel(){} });
  const by = c => all.find(n => n.className.split(" ").includes(c)); for (left = T.end; left > 0; left -= 16){ const f = raf; raf = null; if (f) f(); seen.push([T.end - left, S.mode(), by("sc-num").textContent, by("sc-skip").hidden, by("sc-pic").firstChild && by("sc-pic").firstChild.attrs["data-shot"]]); }
  const on = S.on(); S.end(true); return { seen, heard, on, off: !S.on() && !raf, ahead: S.ahead(false), alone: S.ahead(true), out: by("sc").className, skip: by("sc-skip").textContent };
}
const A = play(true), at = (r, e) => r.seen.reduce((p, q) => Math.abs(q[0] - e) < Math.abs(p[0] - e) ? q : p);
check("without 3D, three pictures from the film: the mountain, the tree, the hall", at(A, 1500)[1] === "pic" && at(A, 1500)[4] === "mountain" && at(A, 6000)[4] === "tree" && at(A, 9000)[4] === "hall", at(A, 1500));
check("3, 2, 1 stand on the hall, 800 ms each", at(A, 10300)[2] === "3" && at(A, 11200)[2] === "2" && at(A, 12000)[2] === "1" && at(A, 9900)[2] === "");
const hits = A.heard.filter(h => /^st-press/.test(h[0])); check("one heavy stamp for each number, at its own moment", hits.length === 3 && hits.every((h, i) => h[1] - (T.count + i * T.beat) >= -30 && h[1] - (T.count + i * T.beat) <= 40) && hits[2][0] === "st-press-last", hits);
check("the film's sound starts with the film, once", A.heard.filter(h => h[0] === "st-film").length === 1 && A.heard.find(h => h[0] === "st-film")[1] < 60); check("Skip goes when little is left to skip", at(A, 5000)[3] === false && at(A, 9500)[3] === true);
check("when the round opens it is out of the way and draws no more", A.off && /sc-out/.test(A.out)); check("its buttons are in Korean on a Korean page", A.skip === "건너뛰기");
const B = play(false); check("with nothing to show, the page's own count is there instead", B.seen.every(s => s[1] === "none") && !B.on && /\[data-mode="none"\] > \.sc-view/.test(css) && /if \(!cine\) sfx\("count"\)/.test(st)); check("a room is as long for that device too; alone it doesn't wait", B.ahead === AHEAD && B.alone === 0);

// 5. What it brings: light, and all there
for (const s of ["wide", "tall"]) for (const n of ["mountain", "tree", "hall"]){ const f = path.join(root, "assets/stamp-film", n + "-" + s + ".webp"), k = fs.existsSync(f) ? fs.statSync(f).size : 0; check(n + "-" + s + ".webp is there and light", k > 5000 && k < 90000, k); }
for (const [n, max] of [["st-film", 140000], ["st-press", 20000], ["st-press-last", 20000]]){ const f = path.join(root, "assets/sfx", n + ".mp3"), k = fs.existsSync(f) ? fs.statSync(f).size : 0; check(n + ".mp3 is there and light", k > 3000 && k < max, k); }
check("the sounds can be made again", /st-film/.test(read("tools/stamp-cine-sounds.py")));
const F = vm.runInNewContext(/export const FRUITS = (\[[^\]]*\])/.exec(mt)[1]), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])); let close = 999; F.forEach((a, i) => F.forEach((b, j) => { if (i < j) close = Math.min(close, far(a, b)); }));
check("twelve fruits, twelve colours", F.length === 12 && new Set(F).size === 12 && close > 24, close); check("all ten characters have a desk", new Set(vm.runInNewContext(/export const IDS = (\[[^\]]*\])/.exec(three)[1])).size === 10);
check("reduced motion: nothing of it moves", /\.sc-calm, \.sc-calm \*\{ animation:none !important; transition:none !important; \}/.test(css) && /if \(flat \|\| [^\n]*calm\(\)/.test(js));
check("nothing in the scene is left to chance: every device sees the same", !/Math\.random|Date\.now/.test(three + mt + hall));
console.log(`check-v22570: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
