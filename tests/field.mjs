// tests/field.mjs: Harvest Field on the real page (field.js, world-field.js). In numbers: tests/check-v2-field.js.
//   · lights   with verses chosen those of them that are ready shine alone, first; the others can still be said, and light up once the chosen ones are done
//   node tests/field.mjs [lights]      TP_SAY=1 says all of it, OUT=dir takes pictures. Needs a browser, as tests/center.mjs does.
import path from "path"; import { village } from "./village-kit.mjs";
const ONLY = process.argv.slice(2).filter(a => !/^\d+\/\d+$/.test(a)), part = n => !ONLY.length || ONLY.includes(n), bad = []; let pass = 0;
const check = (n, ok, x) => { if (ok) pass++; else bad.push(n + (x === undefined ? "" : ": " + JSON.stringify(x).slice(0, 500))); if (process.env.TP_SAY) console.log(ok ? "ok  " : "BAD ", n, ok || x === undefined ? "" : JSON.stringify(x).slice(0, 500)); };
const K = await village(); if (!K){ console.log("field: NOT RUN, no browser here. Go to Harvest Field, sow a verse, say one that has a light, and choose other verses at the book quokka."); process.exit(0); }
const tools = () => {
  let now = RRG.serverNow(); RRG.serverNow = () => now; window.ff = (s, n = 20, see = false) => { for (let i = 0; i < s * n - 1e-6; i++){ now += 1000 / n; V.step(1 / n, !see); } };
  window.till = async (f, ms = 20000) => { const t = performance.now(); while (!f() && performance.now() - t < ms){ ff(.1); await new Promise(r => setTimeout(r, 20)); } return !!f(); };
  /* a field under way: L = { "5:9": [stage, ready today] }, kept where the account keeps its verses */
  window.grown = async L => { const d = TPReview.day(Date.now()), r = {}; for (const k in L){ const [s, due] = L[k]; r[k] = { b: s, d: d + (due ? 0 : 5), n: false, l: 0, t: Date.now() - 864e5 * 3, h: [...Array(s - 1)].map((_, i) => (d - 30 + i * 5) + "p").join(",") }; } const st = window.STORE_ = { v: 1, r }; TPReview.load = () => Promise.resolve({ store: st, owner: TPReview.owner() }); await TPSquare.field.read(); await new Promise(r => setTimeout(r, 30)); };
  window.to = k => { const b = TPSquare.field.F.by.get(k), m = V.G.me, [x, z] = TPFieldCore.beside(b, b.x); m.way = TPWay.stands(x, z, 0, RRG.serverNow()); m.x = x; m.z = z; ff(.6); return b; };
  window.there = async () => { await V.outside(); await V.more(); const m = V.G.me; m.way = TPWay.stands(-170, 240, 0, RRG.serverNow()); m.x = -170; m.z = 240; return till(() => TPSquare.field && TPSquare.field.store && TPSquare.farm && window.TPWorld && window.TPQuest, 40000); };
  window.press = q => { const e = [...document.querySelectorAll(".fl button, .sq button")].find(b => b.offsetParent && b.matches(q)); if (e) e.click(); return !!e; };
  window.lit = () => TPSquare.field.F.beds.filter(b => b.look.lit).map(b => b.k).sort().join();
  window.sayIt = async k => { await till(() => document.querySelector("#wvBox"), 9000); const e = document.querySelector("#wvBox"); if (!e) return false; e.value = TPReview.verseText(await TPReview.loadText(TPReview.trOf(window.STORE_ || TPSquare.field.store, k)), k); e.dispatchEvent(new Event("input", { bubbles: true })); e.closest("form").requestSubmit(); await till(() => document.querySelector("[data-wv=good], .wv-seal"), 8000); ff(1); press("[data-wv=good]"); await till(() => !TPSquare.field.busy && !document.querySelector("#wvBox"), 8000); ff(.5); await new Promise(r => setTimeout(r, 400)); return !TPSquare.field.busy; };
};
const open = async (size, lang, o = {}) => { const p = await K.open(size, lang, { gfx: "low", blind: !process.env.OUT, ...o }); await p.waitForFunction(() => window.TPSquare && V.G.me, { timeout: 60000 }); await K.hand(p); await p.evaluate(tools); check(size.join("x") + " " + lang + ": the field is there", await p.evaluate(() => there())); return p; };
const shot = async (p, n) => { if (process.env.OUT){ for (let i = 0; i < 6; i++){ await p.evaluate(() => V.step(.03, false)); await new Promise(r => setTimeout(r, 120)); } await p.screenshot({ path: path.join(process.env.OUT, n + ".png") }); } }, end = async (p, n) => { check(n + ": no error", !p.errs.length, p.errs); await p.browserContext().close(); };

const two = [[[1280, 720, 1], "en"], [[390, 780, 0], "ko"]];
if (part("lights")) await Promise.all(two.map(async ([size, lang]) => {
  const n = lang + ", lights: ", p = await open(size, lang); await p.evaluate(() => grown({ "1:1": [2, 1], "1:2": [3, 1], "3:20": [2, 1], "3:21": [4, 1], "5:9": [1, 1], "5:10": [3, 0], "6:1": [5, 0] }));
  check(n + "nothing chosen: all that are ready shine", await p.evaluate(() => lit()) === "1:1,1:2,3:20,3:21,5:9", await p.evaluate(() => lit()));
  await p.evaluate(async () => { TPVerses.choose({ m: "pick", c1: 3, v1: 1, c2: 3, v2: 22 }); await new Promise(r => setTimeout(r, 200)); ff(.3); }); check(n + "chapter 3 chosen: only its two shine", await p.evaluate(() => lit()) === "3:20,3:21", await p.evaluate(() => lit()));
  if (process.env.OUT){ await p.evaluate(() => { const b = TPSquare.field.F.by.get("3:20"), m = V.G.me; m.x = b.x - 1; m.z = b.z - 7; m.way = TPWay.stands(m.x, m.z, 0, RRG.serverNow()); V.look.to.yaw = V.look.yaw = Math.PI; ff(2, 20, false); }); await shot(p, "lights-" + lang); }
  const near = await p.evaluate(async () => { to("1:1"); await till(() => TPSquare.near.now, 4000); const b = TPSquare.field.F.by.get("1:1"); return { due: b.look.due, lit: b.look.lit, has: TPSquare.near.has("field"), text: document.querySelector(".sq").innerText.slice(0, 900) }; }); check(n + "a ready one without a light can still be said", near.due && !near.lit && near.has && /1:1/.test(near.text), near);
  const said = await p.evaluate(async () => { const o = []; for (const k of ["3:20", "3:21"]){ const was = lit(); TPSquare.field.go(to(k)); o.push(await sayIt(k)); o.push(STORE_.r[k].d > TPReview.day(Date.now())); await till(() => lit() && lit() !== was, 6000); o.push(lit()); } return o; }); check(n + "one said: the other still shines alone", said[0] && said[1] && said[2] === "3:21", said); check(n + "both said: the others light up", said[3] && said[4] && said[5] === "1:1,1:2,5:9", said);
  await end(p, n);
}));
await K.end(); console.log(`field: ${pass} passed` + (bad.length ? `, ${bad.length} FAILED\n  ` + bad.join("\n  ") : "")); process.exit(bad.length ? 1 : 0);
