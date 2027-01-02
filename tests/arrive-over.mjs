// tests/arrive-over.mjs: the stamp one is greeted with at a place's first visit never stands over a talk or an open card (arrive.js).
// (30 Dec 2026, seen in the film of a newcomer's first minute: it stayed over the whole first talk with the postie and covered the player's hat.)
// In every open place: a card or a talk opens while the stamp shows → it goes at once, the song is one's own, and it comes once more afterwards; one is open already → it waits.
// And it never lies over one's own face, at any width, nor does a line of words that comes meanwhile; a hint that stands already makes room (2 Jan 2027).
//   node tests/arrive-over.mjs face      only that part
//   node tests/arrive-over.mjs [WxH ...] [en|ko] [place]      OUT=dir takes pictures. Needs a browser, as tests/center.mjs does.
import { village } from "./village-kit.mjs";
const A = process.argv.slice(2), lang = A.find(x => /^(en|ko)$/.test(x)), sizes = A.filter(x => /^\d+x\d+$/.test(x)), only = A.find(x => /^[a-z]{3,}$/.test(x)), bad = []; let pass = 0;
const K = await village({}); if (!K){ console.log("arrive-over: no browser here"); process.exit(0); }
if (only !== "face") for (const [i, z] of (sizes.length ? sizes : ["320x568", "390x844", "884x1000", "844x390"]).entries()){
  const [w, h] = z.split("x").map(Number), L = lang || (i % 2 ? "ko" : "en"), p = await K.open([w, h, 0], L, { gfx: "low" });
  if (process.env.OUT) await p.exposeFunction("snap_", n => p.screenshot({ path: `${process.env.OUT}/${z}-${L}-${n}.png` }));
  const R = await p.evaluate(async only => {
    const Z = n => new Promise(r => setTimeout(r, n)), S = TPSquare, out = [], AT = { village: S.guide ? [S.guide.at[0] + 2.2, S.guide.at[1] + 2.6] : [0, 12], harvest: [-176, 290], circuit: [180, 250], lake: [-205, -88], mountain: [-110, -240] }, snap = window.snap_ || (async () => {});
    document.documentElement.classList.add("touch"); await V.outside(); await V.more(); S.X.stage(2); S.near.say = () => {}; for (let i = 0; i < 40 && TPFloat.now; i++){ TPFloat.now.leave(); await Z(100); }
    const big = () => document.querySelector(".ar.big:not(.out)"), over = () => !!(S.X.card || TPFloat.now), until = async (f, ms) => { const t = performance.now(); while (performance.now() - t < ms){ if (f()) return Math.round(performance.now() - t); await Z(30); } return f() ? Math.round(performance.now() - t) : -1; };
    const kept = q => (rrgPrefGet("worldSongsMet", null) || []).includes(q), go = q => { const m = V.G.me, a = AT[q]; m.x = a[0]; m.z = a[1]; m.way = TPWay.stands(a[0], a[1], 0, RRG.serverNow()); };
    /* the whole way through: how long at a time both were there together */ let worst = 0, since = 0; const eye = setInterval(() => { if (big() && over()) worst = Math.max(worst, ++since * 20); else since = 0; }, 20);      /* counted in looks, so that a busy computer standing still for a moment is no fault */
    /* a talk as every villager has one (float.js); in Village Square it is the book quokka's own */
    const talk = q => { if (q === "village" && S.guide) return S.guide.talk(); const m = V.G.me; TPFloat({ V, host: document.getElementById("sq"), at: [m.x + 1.4, m.z], high: .92, calm: false, label: "Somebody" }).say("Hello there! What would you like?", [{ word: "Have a look", main: true, go(){} }, { word: "Later" }]); };
    const way = { card: { open: () => S.X.open("bag"), shut: () => S.X.shut() }, talk: { open: talk, shut: () => { if (TPFloat.now) TPFloat.now.leave(); } } };
    let n = 0; for (const q of Object.keys(AT)){ if (only && q !== only) continue; for (const first of [true, false]){ const name = (n + first) % 2 ? "talk" : "card", kind = way[name], r = { q, name, first };
        /* as if one had never been here, and everywhere else: forget, away, back */ rrgPrefSet("worldSongsMet", Object.keys(AT).filter(x => x !== q)); go(q === "village" ? "lake" : "village"); await Z(2600); await until(() => !S.hail.on, 9000);
        if (first){ go(q); r.came = await until(big, 9000); if (r.came < 0) r.why = [S.X.card, S.X.stage(), TPFloat.now && (TPFloat.now.el || {}).textContent, S.hail.on, V.inHall, document.getElementById("sq").className]; const t0 = performance.now(); await Z(500); kind.open(q); r.is = await until(over, 900); r.went = await until(() => !big(), 1500); r.seen = Math.round(performance.now() - t0); await Z(600); const e = document.querySelector(".ar-in"); r.left = !!e && +getComputedStyle(e).opacity > .05; r.open = over(); await snap(q + "-" + name); r.kept = kept(q); await Z(900); r.back = !!big(); kind.shut(); r.again = await until(big, 5000); }
        else { go(q); kind.open(q); await until(over, 900); await Z(3200); r.open = over(); r.early = !!big(); kind.shut(); r.came = await until(big, 6000); r.kept = kept(q); }
        out.push(r); } n++; }
    clearInterval(eye); return { out, worst: Math.round(worst) }; }, only);
  const must = (ok, what) => { if (ok) pass++; else bad.push(z + " " + L + ": " + what); };
  for (const r of R.out){ const s = " " + JSON.stringify(r); if (process.env.TP_SAY) console.log(z, L, s); must(r.came >= 0, "no stamp at all" + s); must(r.kept, "the song isn't kept" + s); must(r.open, "it shut by itself, so nothing was tried" + s);
    if (r.first){ must(r.is >= 0, "nothing opened, so nothing was tried" + s); must(r.went >= 0 && !r.left && !r.back, "the stamp stays over it" + s); must(r.again >= 0 || r.seen > 2200, "hardly seen, and it doesn't come again" + s); } else must(!r.early, "it comes over what is open" + s); }
  must(R.worst < 400, "both were there together for " + R.worst + " ms"); if (p.errs.length) bad.push(z + ": " + p.errs.join(" | ")); await p.close();
}
/* one's own face stays free: every place with its name in both languages, with its song, with a line of words, with a hint that stood before */
if (!only || only === "face") for (const [i, z] of (sizes.length ? sizes : ["320x568", "390x844", "884x1000", "568x320", "844x390", "900x760", "1280x800", "1900x1000"]).entries()){
  const [w, h] = z.split("x").map(Number), L = lang || (i % 2 ? "ko" : "en"), p = await K.open([w, h, 0], L, { gfx: "low", prefs: { worldPostieMet: true, worldGuideMet: true } });
  const R = await p.evaluate(async () => {
    const Z = n => new Promise(r => setTimeout(r, n)), S = TPSquare, H = document.getElementById("sq"), out = [], W = V.cam.position.constructor; document.documentElement.classList.add("touch"); await V.outside(); await V.more(); S.X.stage(2); await Z(900); for (let i = 0; i < 40 && TPFloat.now; i++){ TPFloat.now.leave(); await Z(100); }
    const face = () => { const m = V.G.me, P = y => { const v = V.ground.show(m.x, m.y + y, m.z, new W()).project(V.cam); return [(v.x + 1) / 2 * H.clientWidth, (1 - v.y) / 2 * H.clientHeight]; }, a = P(m.tall * .58), b = P(m.tall * .92), k = Math.abs(a[1] - b[1]) * .6; return [a[0] - k, b[1], a[0] + k, a[1]]; };
    const lies = q => { const f = face(), B = H.getBoundingClientRect(); return [...document.querySelectorAll(".ar-stamp, .ar-band, .ar-song, .vl-line.on")].filter(e => getComputedStyle(e).visibility !== "hidden" && getComputedStyle(e).opacity > .1).map(e => { const r = e.getBoundingClientRect(); return [e.className, r.left - B.left, r.top - B.top, r.right - B.left, r.bottom - B.top]; }).filter(r => r[1] < f[2] && r[3] > f[0] && r[2] < f[3] && r[4] > f[1] || r[1] < 0 || r[3] > H.clientWidth).map(r => q + " " + r.map(x => x.toFixed ? Math.round(x) : x).join(" ") + " face " + f.map(Math.round).join(" ")); };
    for (const q of ["village", "harvest", "circuit", "mountain"]){ S.hail.ready(q); for (let i = 0; i < 80 && document.querySelector(".vl-line.on, .ar"); i++) await Z(100); S.near.say(["Through this gate a slide takes you all the way down", "이 문을 지나면 산 아래까지 미끄럼틀을 타고 내려가요"], { hint: "over" + q }); await Z(250); S.hail.show(q, true); await Z(1900); out.push(...lies(q + ", its song"));
      const hint = () => /slide|미끄럼틀/.test((document.querySelector(".vl-line.on") || {}).textContent || ""), t = performance.now(); while (hint() && performance.now() - t < 1500) await Z(50); if (hint()) out.push(q + ": the hint stays beside the stamp"); S.near.say(["You are at the top of the Mountain", "산꼭대기에 올라왔어요"], { of: "over", ms: 1500 }); await Z(450); if (!document.querySelector(".ar")) out.push(q + ": no stamp"); if (!document.querySelector(".vl-line.on")) out.push(q + ": no line of words, so nothing was tried"); out.push(...lies(q + ", a line of words")); await Z(1400); }
    return out; });
  const no = R.length; if (!no) pass++; for (const r of R) bad.push(z + " " + L + ": over one's own face: " + r); if (p.errs.length) bad.push(z + ": " + p.errs.join(" | ")); await p.close();
}
await K.end(); console.log(bad.length ? "✗ arrive-over:\n  " + bad.join("\n  ") : "✓ arrive-over: " + pass + " right, no stamp over a talk, a card or one's own face"); process.exit(bad.length ? 1 : 0);
