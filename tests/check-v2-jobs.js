// tests/check-v2-jobs.js · the noticeboard's jobs (jobs-core.js, jobs.js, and what they pay in shells.js), without a browser.
//   Every job can be finished step by step with the places there are today; nothing pays twice, and never for more than three jobs a day; all words are there in English and
//   Korean and short enough for their cards; every road of the village and the lands hangs together, so a way never leads straight across; what the world tells is really told.
//   Played with a finger and a real page: tests/jobs.mjs.
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"); let pass = 0, fail = 0;
const check = (n, ok, x) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n, x === undefined ? "" : JSON.stringify(x).slice(0, 500)); } };
const C = require("../jobs-core.js"), apply = (require("../shells.js"), globalThis.TPShellsCore.apply), P = globalThis.TPShellsCore.P, js = read("jobs.js"), shells = read("shells.js");
const ids = Object.keys(C.JOBS), bare = s => s.replace(/\/\*[\s\S]*?\*\//g, "");

// 1. the lists of a day
check("every job hangs in one list, of its own kind, and every name there is a job", C.KINDS.every(k => C.LISTS[k].every(id => C.JOBS[id] && C.JOBS[id].kind === k)) && C.KINDS.flatMap(k => C.LISTS[k]).sort().join() === ids.slice().sort().join(), C.LISTS);
for (let d = 20000; d < 20400; d++){ const L = C.today(d); if (L.length !== 3 || new Set(L).size !== 3 || !L.every((id, i) => C.JOBS[id].kind === C.KINDS[i])){ check("three jobs a day, one of each kind", false, [d, L]); break; } if (C.LISTS.errand.length > 1 && C.today(d + 1)[1] === L[1] || C.LISTS.fun.length > 1 && C.today(d + 1)[2] === L[2]){ check("tomorrow brings others", false, [d, L]); break; } }
const seen = new Set(); for (let d = 0; d < 60; d++) C.today(d).forEach(id => seen.add(id)); check("every job's day comes", seen.size === ids.length);

// 2. every job from its first step to its last; and a wrong place, or something else that happens, never moves it
for (const id of ids){
  let s = { i: 0, g: {}, n: 0, t: 1 }, n = 0, over = false; while (!over && n++ < 60){ const p = C.step(id, s), L = C.left(id, s); if (!p){ break; } check(id + ": nothing else moves it", !C.did(id, s, "elsewhere", 5, L[0]) && (!p.each || !C.did(id, s, p.see, 5, "elsewhere")) && (p.see === p.at[0] || !C.did(id, s, p.see ? p.at[0] : "fish", 5))); check(id + ": it always says where to go", L.length > 0); const r = C.did(id, s, p.see || L[0], 5, L[0]); if (!r) break; over = r.over; s = r.s; }
  check(id + ": comes to its end", over, [n, s]); const j = C.JOBS[id];
  check(id + ": each step says what to do, and has either a button or something the world tells", j.steps.every(p => p.tell && (!!p.go !== !!p.see) && (!p.each || !!p.close))); check(id + ": the last one says thanks", !!j.steps[j.steps.length - 1].say || j.steps[j.steps.length - 1].act === "read");
}
{ const D = C.doors(5, ["a", "b", "c", "d", "e", "f"]); check("three letters, three different doors", new Set(D).size === 3 && C.doors(6, ["a", "b", "c", "d", "e", "f"]).join() !== D.join(), D); }
{ const on = {}; [["9:bread", 1], ["10:doors", 1], ["11:skips", 1], ["12:bell", 1], ["11:nothing", 1]].forEach(([k]) => { on[k] = { i: 0, g: {}, n: 0, t: 1 }; }); check("jobs of today and yesterday are kept, older ones and unknown ones go", Object.keys(C.fresh(on, 11)).sort().join() === "10:doors,11:skips", Object.keys(C.fresh(on, 11))); }

// whoever asks for a job offers it where they stand: the same jobs as on the board, under the same key, and no longer once it is taken or paid (2 Jan 2027)
for (let d = 20800; d < 21200; d++){ const O = C.offers(d, {}, {}), L = Object.values(O).flat(), T = C.today(d); if (L.slice().sort().join() !== T.map(i => C.key(d, i)).sort().join() || !Object.keys(O).every(w => O[w].every(k => C.of(k).job.by === w))){ check("every job of the board stands with whoever asks for it", false, [d, O]); break; } const k = C.key(d, T[0]); if (Object.values(C.offers(d, { [k]: {} }, {})).flat().includes(k) || Object.values(C.offers(d, {}, { [d]: { [T[0]]: 1 } })).flat().includes(k)){ check("what is taken or paid nobody offers again", false, [d, k]); break; } }
check("everybody who asks for something has a height for their sign", ids.every(id => new RegExp("HEAD = \\{[^}]*\\b" + C.JOBS[id].by + ": ").test(js)));
check("merchants, the guide and the postie all offer them, and the board's own way takes them", /jobs\(\)/.test(read("merchant.js")) && /job\("guide"\)/.test(read("guide.js")) && /asked\("postie"\)/.test(js) && /function agreed[\s\S]{0,160}take\(x\)/.test(js));
check("they stand in everybody's list, merchants beyond the village too", /job: o\.job/.test(read("beyond-shops.js")) && /job: hand/.test(read("square.js")));

// 3. the spots and what the world tells
const spots = new Set(ids.flatMap(id => C.JOBS[id].steps.flatMap(p => p.at))); for (const n of spots) check("jobs.js knows the spot " + n, /^door:/.test(n) || ["lake", "harvest", "mountain", "circuit", "beach"].includes(n) || new RegExp('n === "' + n + '"').test(js), n);
const tells = { pearl: ["reef.js", /tp-did[\s\S]{0,80}pearl/], skip: ["world-finds.js", /tp-did[\s\S]{0,80}skip/], ring: ["square.js", /saw\("ring"\)/], slide: ["square.js", /slide/], bag: ["jobs.js", /TPShells\.bag\(\)/], round: ["jobs.js", /saw\("round"\)/], tree: ["tree.js", /what: "tree"/], sow: ["field.js", /what: "sow"/], drive: ["circuit.js", /what: "drive"/], sand: ["beach.js", /what: "sand"/], lap: ["circuit.js", /what: "lap"/], mill: ["two.js", /what: "mill"/], photo: ["square.js", /what: "photo"/], feel: ["square.js", /saw\("feel"/] };
for (const see of new Set(ids.flatMap(id => C.JOBS[id].steps.map(p => p.see).filter(Boolean)))) check("the world tells of “" + see + "”", !!tells[see] && tells[see][1].test(read(tells[see][0])), see);
{ const lands = (/worlds?: ?\{|LANDS/.test(read("square-walk.js")), ["lake", "mountain", "harvest", "circuit", "beach"]); check("a job needs only places that stand", ids.every(id => (C.JOBS[id].need || []).every(n => lands.includes(n)))); }
check("a hidden thing is never pointed at: only a wide ring", ids.every(id => C.JOBS[id].steps.every(p => p.see !== "pearl" || p.rough >= 25)));

// 4. what they pay: in one place, once, three a day, whole
const T0 = 20000 * 864e5 + 36e5 * 5, ctx = d => ({ now: T0 + (d || 0) * 864e5, day: 20000 + (d || 0), stamp: T0 + (d || 0) * 864e5 }), sum = r => r ? r.parts.reduce((a, q) => a + q.n, 0) : 0; let h = { purse: { earned: 40, spent: 0, today: 0, dayAt: 1 } };
const pay = (o, d) => { const r = apply(h, Object.assign({ type: "job" }, o), ctx(d)); if (r) h = r.h; return sum(r); }, road = o => { const r = apply(h, Object.assign({ type: "road" }, o), ctx(0)); if (r) h = r.h; return sum(r); };
check("a job pays its number", pay({ id: "bread", k: 20000 }) === P.job && P.job === Math.round(P.job)); check("the same one never twice", pay({ id: "bread", k: 20000 }) === 0); check("the day has three", pay({ id: "doors", k: 20000 }) === P.job && pay({ id: "bell", k: 20000 }) === P.job && pay({ id: "skips", k: 20000 }) === 0 && P.jobDay === 3);
check("yesterday's can still be handed in, an older or a coming one can't", pay({ id: "bread", k: 19999 }) === P.job && pay({ id: "bread", k: 19990 }) === 0 && pay({ id: "bread", k: 20005 }) === 0);
check("the six first steps are the same in both files", (/JOB_FIRST = (\[[^\]]*\])/.exec(shells) || [])[1].replace(/\s/g, "") === JSON.stringify(C.FIRST));
{ let n = 0; C.FIRST.forEach(s => { n += road({ id: "first", s }); }); check("six steps and the whole, once", n === 6 * P.jobStep + P.jobFirst && C.FIRST.every(s => road({ id: "first", s }) === 0), n); check("no made up step pays", road({ id: "first", s: "constructor" }) === 0 && road({ id: "nothing" }) === 0); }
{ let n = 0; for (let c = 1; c < 23; c++) n += road({ id: "verses", c }); check("a verse of every chapter pays once, at the end", n === P.jobVerses && road({ id: "verses", c: 3 }) === 0 && road({ id: "verses", c: 23 }) === 0, n); }
check("the 13 pages pay only with all thirteen", road({ id: "pages" }) === 0); h.world = { pages: {} }; for (let i = 0; i < 13; i++) h.world.pages["p" + i] = 1; check("and then once", road({ id: "pages" }) === P.jobPages && road({ id: "pages" }) === 0);
check("no amount stands anywhere else: the cards ask shells.js", !/\b(10|130|44) shells|shell\(\d/.test(bare(js) + bare(read("jobs-core.js"))) && /B\.pays\.job/.test(js));

// 5. the words: both languages, short enough for their cards, no dash, none twice in one place
const W = {}, add = (n, v) => { if (Array.isArray(v) && v.length === 2 && v.every(x => typeof x === "string")) W[n] = v; else if (v && typeof v === "object") Object.keys(v).forEach(k => add(n + "." + k, v[k])); }; ids.forEach(id => { const j = C.JOBS[id]; add(id, { name: j.name, what: j.what, why: j.why }); j.steps.forEach((p, i) => add(id + "." + i, { go: p.go, tell: p.tell, say: p.say })); }); Object.keys(C.ROAD).forEach(k => add(k, { name: C.ROAD[k].name, what: C.ROAD[k].what, why: C.ROAD[k].why })); C.FIRST.forEach(k => add("first." + k, C.ROAD.first.parts[k][0]));
for (const m of js.matchAll(/(\w+): \["([^"]+)", "([^"]+)"\]/g)) add("jobs.js " + m[1], [m[2], m[3]]);
const MOST = { name: [27, 14], what: [52, 27], go: [21, 11], tell: [46, 26], why: [110, 62] };
for (const [n, [en, ko]] of Object.entries(W)){ check(n + ": in both languages", en && ko && /[가-힣\d{“]/.test(ko) && !/[가-힣]/.test(en), [en, ko]); check(n + ": no dash, no straight quote", !/[—–]| - |'/.test(en + ko), [en, ko]); check(n + ": every blank is in both", (en.match(/\{\w+\}/g) || []).sort().join() === (ko.match(/\{\w+\}/g) || []).sort().join(), [en, ko]); const k = MOST[n.split(".").pop()]; if (k) check(n + ": fits its card", en.length <= k[0] && ko.length <= k[1], [en, en.length, ko, ko.length]); }
check("the words were found", Object.keys(W).length > 90, Object.keys(W).length);

// 6. the way there keeps to the roads: all of them hang together, and a way along them is walked in short pieces
{ const zlib = require("zlib"), dir = path.join(root, "places3d/beyond"), head = f => { const b = zlib.gunzipSync(fs.readFileSync(path.join(dir, f))); return b; }; check("the lands are there", fs.readdirSync(dir).filter(f => /\.land\.gz$/.test(f)).length >= 3 && head("harvest.land.gz").length > 1000);
  const N = C.net(C.VILLAGE); const far = [[[0, 24], [0, 128]], [[-20, -14], [-100, -10]], [[0, 24], [106, -9]], [[0, 24], [22, -90]]];
  for (const [a, b] of far){ const L = C.way(N, a, b); let most = 0; for (let i = 2; i < L.length - 1; i++) most = Math.max(most, Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); check("a way out of the village " + b + " follows the road", L.length > 5 && most < 42 && C.long(L) < Math.hypot(a[0] - b[0], a[1] - b[1]) * 1.7, [L.length, most, C.long(L)]); }
  /* two roads whose ends lie a little apart are still one */ const two = C.net([[[0, 0], [0, 50], [0, 100]], [[14, 118], [60, 160], [60, 260]]]), L = C.way(two, [0, 0], [60, 260]); check("a road goes on where the next one begins close by", L.length > 5, L); check("a short way is straight", C.way(N, [0, 0], [8, 20]).length === 2);
  const A = C.ahead([[0, 0], [0, 100], [0, 200]], 62); check("the light stands a bit ahead, on the way", Math.abs(A[1] - 62) < 1 && A[0] === 0, A); }

// 7. switched off in one step, and nobody's button, bag or map is taken
const sq = read("square.js"); check("S.JOBS switches it off", /JOBS: true/.test(sq) && /S\.JOBS === false/.test(sq));
check("it has no button of its own on the screen: the blue one, the bag's row and the map only", !/<button[^>]*class="(sq|jb-float)/.test(js) && /near\.add\(/.test(js));
check("a job that is done takes its \"Next\" line with it", /delete s\.on\[k\][^\n]{0,90}near\.say\("", \{ of: "job" \}\)/.test(js)); check("every hint goes through near.say", !/toast\(|alert\(/.test(bare(js))); check("the account's part goes with the house at a new start, the device's with it", /"tp_jobs\|"/.test(read("fresh.js")) && /tp_jobs\|/.test(js));
// 8. the blue button with "+2" beside it has 154 px for its words on a phone 390 wide (near.css): none of ours is cut off there. 18 px, half a pixel over what the widest letters took
{ const W = [...read("jobs-core.js").matchAll(/go: \["([^"]+)", "([^"]+)"\]/g), ...js.matchAll(/(?:look|hello): \["([^"]+)", "([^"]+)"\]/g), ...read("jobs-week.js").matchAll(/(?:hand|read|carry|pass): \["([^"]+)", "([^"]+)"\]/g)]; check("the buttons' words are found", W.length > 20, W.length);
  const long = W.filter(m => m[1].length > 15 || [...m[2]].reduce((a, c) => a + (c === " " ? 5 : 18), 0) > 154).map(m => m[1] + " / " + m[2]); check("and short enough for the button", !long.length, long); }
console.log(`check-v2-jobs: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
