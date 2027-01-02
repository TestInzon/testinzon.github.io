// tests/verse-still.mjs — (the owner, 2 January 2027: "When answering words that are wider than the empty box, the verse sometimes appends its words
// to the next line … Do it like Stamp the Word so that the empty box is as long as the words that replace it are"). Every window of the world that asks for
// a verse (fishing, merchants, quests, the field, the tree, bottles) is the one of world-verse.js. This opens it on many screens, says whole verses word by
// word and looks at every picture on the way:
//   every gap is exactly as wide as the word that fills it, and no word of the verse moves, in its lines or with them
//   the window, the verse, the line of help and the rows of words keep their height from the first word to the last, a slip included
//   the next gap is in sight, whole; a long verse goes on only when it must, never by a line at every word
//   every word to tap is really drawn (2 January 2027: one in six wasn't, its little entrance had been kept for good)
//   at most one sign says that there is more, and it lies on no word
//   the longest verses too, a whole verse (the tree), a verse one learns (the field) and the chapters at the great door, in English and Korean
// node tests/verse-still.mjs [en|ko] [asked|plan|whole|door|learnt] [pictures]   — without a language both, one after the other. Needs a browser like tests/still.mjs.
import { village } from "./village-kit.mjs"; import fs from "fs"; import path from "path";
const ONLY = ["asked", "plan", "whole", "door", "learnt"].find(x => process.argv.includes(x)), LANGS = ["en", "ko"].filter(l => !process.argv.slice(2).some(a => a === "en" || a === "ko") || process.argv.includes(l)), PICS = process.argv.includes("pictures") && (process.env.TP_OUT || "/tmp");
const SIZES = [[373, 542], [320, 568], [390, 780], [600, 540], [469, 681], [1280, 720], [740, 360]], VERSES = ["1:9", "20:4", "21:4"];
const K = await village({ quiet: true }); let bad = 0, all = 0; const ok = (yes, what, more) => { all++; if (!yes) bad++; if (!yes || process.env.LOUD) console.log((yes ? "  ✓ " : "  ✗ ") + what + (yes || !more ? "" : " — " + more)); };
for (const lang of LANGS){
  const p = await K.open([...SIZES[0], 0], lang, { gfx: "low", who: "cockatoo", blind: true }); await p.waitForFunction(() => window.TPSquare && TPSquare.water && window.TPQuest && V.G.me, { timeout: 90000 });
  const CASES = []; SIZES.forEach(([w, h], i) => { if (w < 400) CASES.push([w, h, "1:9", "plan"]); VERSES.forEach((k, j) => { if ((i + j) % 3 !== 2 || k === "20:4") CASES.push([w, h, k, "asked"]); }); CASES.push([w, h, "1:9", ["whole", "door", "learnt", "door", "whole", "door", "learnt"][i]]); });
  for (const [w, h, k, how] of CASES){
    if (ONLY && how !== ONLY) continue;
    await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await new Promise(f => setTimeout(f, 250)); const name = `${lang} ${w}x${h} ${k}${how === "asked" ? "" : ", " + how}`;
    await p.evaluate(async (k, how) => {
      const wait = ms => new Promise(f => setTimeout(f, ms)); window.F_ = TPFloat({ V, host: document.querySelector(".sq") || document.body, at: () => [V.G.me.x, V.G.me.z], high: 1, calm: () => false, label: "Fish", quiet: true });
      const on = s => document.querySelector(s); if (how === "door"){ if (!window.TPRecite) await new Promise(f => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "door-recite.css"; document.head.appendChild(l); const s = document.createElement("script"); s.src = "door-recite.js"; s.onload = f; document.head.appendChild(s); }); TPRecite.open({ f: F_, on(){} }); for (let i = 0; i < 80 && !on('[data-c="1"]'); i++) await wait(100); await wait(300); on('[data-c="1"]').click(); await wait(100); on('[data-dr="go"]').click(); for (let i = 0; i < 80 && !on('[data-dr="way"]'); i++) await wait(100); on('[data-dr="way"][data-v="tap"]').click(); }
      else { if (how === "plan" && window.TPVerses) Object.assign(TPVerses, { now: () => ({ m: "plan" }), other: () => ({ m: "all" }), name: () => RRG.refText("Revelation 1") });
      TPWorld.recite({ keys: [k], hide: how === "asked" || how === "plan" ? 50 : undefined, from: how === "plan" ? { html: TPQuest.line, tap(){}, ver(){} } : undefined, whole: how === "whole" || undefined, learn: how === "learnt" || undefined, f: F_, title: () => "Say the verse", right: () => "", done: () => {} }); }
      if (how === "learnt") { for (let i = 0; i < 80 && !on('[data-wv="know"]'); i++) await wait(100); on('[data-wv="know"]').click(); } if (how === "whole") { for (let i = 0; i < 80 && !on('[data-wv="know"], [data-wv="way"]'); i++) await wait(100); if (on('[data-wv="know"]')) on('[data-wv="know"]').click(); await wait(200); const a = on('[data-wv="way"][data-v="tap"]'); if (a) a.click(); } for (let i = 0; i < 80 && !document.querySelector(".wv-chip"); i++) await wait(100); await document.fonts.ready; await wait(900);
    }, k, how);
    const unseen = async () => {
      const B = await p.evaluate(() => [...document.querySelectorAll(".wv-chip:not(.is-spent)")].map(c => { const r = c.getBoundingClientRect(); return [c.textContent, r.left, r.top, r.width, r.height]; })), png = await p.screenshot({ encoding: "base64" });
      return await p.evaluate(async (B, png) => { const i = new Image(); i.src = "data:image/png;base64," + png; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0); return B.filter(([, l, t, w, h]) => { const d = x.getImageData(l + 4, t + 4, Math.max(1, w - 8), Math.max(1, h - 10)).data; let a = 255, b = 0; for (let k = 0; k < d.length; k += 4){ a = Math.min(a, d[k + 1]); b = Math.max(b, d[k + 1]); } return b - a < 60; }).map(b => b[0]); }, B, png);
    };
    let gone = await unseen(); if (gone.length){ const was = gone.join(", "); await new Promise(f => setTimeout(f, 700)); gone = await unseen(); if (!gone.length) console.log(`  (${name}: ${was} came a moment later, the letters were still on their way)`); }
    ok(!gone.length, name + ": every word to tap is drawn", gone.join(", "));
    if (PICS) await p.screenshot({ path: path.join(PICS, `vs-${lang}-${w}x${h}-${k.replace(":", "_")}${how === "asked" ? "" : "-" + how}.png`) });
    const r = await p.evaluate(async how => {
      const bare = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""), q = s => document.querySelector(s), out = { words: [], frame: [], sight: [], sign: [], steps: 0, taps: 0, lines: 0, hidden: 0 };
      const snap = () => { const e = q(".wv-verse"), b = q(".wv-bank"), s = q(".wv-say"); if (!e || !b) return null; return { n: e.querySelectorAll(".wv-w").length, w: [...e.querySelectorAll(".wv-w")].map(x => x.offsetLeft + "," + x.offsetTop + "," + x.getClientRects().length), g: [...e.querySelectorAll(".wv-gap")].map(x => x.offsetWidth), f: { window: q(".fl-box").offsetHeight, verse: e.offsetHeight, where: e.offsetTop, help: s.offsetHeight, words: b.offsetHeight, at: b.offsetTop, size: getComputedStyle(e).fontSize, across: e.clientWidth, whole: e.scrollHeight }, y: Math.round(e.scrollTop) }; };
      const look = (a, b, what) => { if (!b || b.w.length !== a.w.length) return; const m = b.w.filter((x, i) => x !== a.w[i]).length + b.g.filter((x, i) => x !== a.g[i]).length; if (m) out.words.push(what + ": " + m); for (const x in a.f) if (a.f[x] !== b.f[x]) out.frame.push(what + ": " + x + " " + a.f[x] + " > " + b.f[x]); };
      const signs = what => { const e = q(".wv-verse"), E = e.getBoundingClientRect(), L = []; const m = q(".fl-more.on"); if (m) L.push(m.getBoundingClientRect()); if (e.classList.contains("is-more")) L.push({ left: E.right - 34, right: E.right - 10, top: E.bottom - 34, bottom: E.bottom }); if (L.length > 1) out.sign.push(what + ": " + L.length + " signs");
        for (const r of L) for (const x of e.querySelectorAll(".wv-w")) for (const c of x.getClientRects()) if (c.bottom > E.top && c.top < E.bottom && c.left < r.right - 1 && c.right > r.left + 1 && c.top < r.bottom - 6 && c.bottom > r.top + 6) return out.sign.push(what + ": over “" + x.textContent + "”"); };
      let a = snap(), at_ = how === "door" && TPRecite.now().cur; let slipped = false; out.hidden = a.g.length; const e0 = q(".wv-verse"); out.lines = Math.round(e0.clientHeight / parseFloat(getComputedStyle(e0).lineHeight) * 10) / 10; signs("start");
      for (let i = 0; i < (how === "door" ? 30 : 60); i++){
        const now = q(".wv-gap.is-now i"); if (!now) break; const word = now.textContent, chips = [...document.querySelectorAll(".wv-chip:not(.is-spent)")]; if (!slipped && i === 2 && how !== "learnt" && how !== "whole"){ slipped = true; const no = chips.find(x => bare(x.textContent) !== bare(word)); if (no){ no.click(); await new Promise(f => setTimeout(f, 60)); look(a, snap(), "slip"); } }
        const c = chips.find(x => bare(x.textContent) === bare(word)); if (!c){ out.words.push("no word to tap for " + word); break; } await new Promise(f => setTimeout(f, 310)); const was = snap().y; c.click(); out.taps++; const t0 = performance.now(); let y = was; while (performance.now() - t0 < 60) { await new Promise(requestAnimationFrame); look(a, snap(), word); }
        if (how === "door" && !q(".wv-gap.is-now")) await new Promise(f => setTimeout(f, 900)); const n = q(".wv-gap.is-now"), e = q(".wv-verse"); if (!n || !e || how === "learnt" && !document.contains(c)) break; if (e._to != null && e._to !== was && Math.abs(e._to - was) > 2){ out.steps++; for (let j = 0; j < 40 && Math.abs(e.scrollTop - e._to) > 1; j++) await new Promise(f => setTimeout(f, 25)); }
        const E = e.getBoundingClientRect(), R = n.getBoundingClientRect(); if (R.top < E.top - 3 || R.bottom > E.bottom + 3) out.sight.push(n.textContent); signs(word); if (how === "door" && TPRecite.now().cur !== at_){ at_ = TPRecite.now().cur; a = { ...a, f: snap().f }; /* the next verse has words of its own */ } look(a, snap(), word + ", later");
      }
      F_.end(); return out;
    }, how);
    ok(!r.words.length, name + ": no word moves", r.words.slice(0, 3).join("; ")); ok(!r.frame.length, name + ": the window stays as it is", [...new Set(r.frame)].slice(0, 4).join("; ")); ok(!r.sight.length, name + ": the next gap is in sight", r.sight.join(", ")); ok(!r.sign.length, name + ": one sign, on no word", r.sign.slice(0, 3).join("; "));
    console.log(`  ${name}: ${r.lines} lines in sight, ${r.taps} of ${r.hidden} words, went on ${r.steps} times`); await new Promise(f => setTimeout(f, 200));
  }
  await p.close();
}
await K.end(); console.log(bad ? `\n${bad} of ${all} FAILED` : `\nAll ${all} passed: the verse stands still while its words come in.`); process.exit(bad ? 1 : 0);
