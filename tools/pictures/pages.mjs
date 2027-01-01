// node tools/pictures/pages.mjs OUT [filter]: every page as five kinds of visitor, scrolled to its foot, in twelve looks (small and big phone, open Fold upright and
// sideways, computer; English and Korean; light and dark). What tests/whole-kit.mjs finds on them stands in OUT/log.txt. tools/pictures/run.mjs runs it.
import fs from "fs"; import { village } from "../../tests/village-kit.mjs"; import { rich } from "../../tests/rich-kit.mjs"; import { WHOLE } from "../../tests/whole-kit.mjs";
const OUT = process.argv[2], only = process.argv[3] && new RegExp(process.argv[3]), PAR = +process.env.PAR || 3; fs.mkdirSync(OUT, { recursive: true });
export const SZ = { small: [360, 640], phone: [390, 844], foldup: [760, 842], foldside: [842, 760], pc: [1440, 900, 1], side: [844, 390] };
const LOOKS = process.env.LOOKS ? process.env.LOOKS.split(",") : ["small-en-light", "small-ko-dark", "phone-en-light", "phone-ko-dark", "phone-en-dark", "phone-ko-light", "foldup-en-light", "foldup-ko-dark", "foldside-en-light", "foldside-ko-dark", "pc-en-light", "pc-ko-dark"];
const A = ["home", "universe", "friends", "profile", "settings", "account", "review", "photos"];
const T = [...A.map(n => ({ n, url: `/${n}.html`, scroll: true, r: n === "home" ? { invite: 1 } : {} })),
 { n: "index-new", url: "/index.html", guest: 1, r: { guest: "new" }, scroll: true }, { n: "home-guest", url: "/home.html", guest: 1, r: { guest: 1 }, scroll: true }, { n: "universe-guest", url: "/universe.html", r: { guest: 1 }, scroll: true }, { n: "friends-guest", url: "/friends.html", r: { guest: 1 } }, { n: "profile-guest", url: "/profile.html", r: { guest: 1 } }, { n: "account-guest", url: "/account.html", r: { guest: 1 } }, { n: "review-empty", url: "/review.html", r: { guest: 1 } }, { n: "photos-empty", url: "/photos.html", r: { guest: 1 } },
 { n: "friends-none", url: "/friends.html", bare: 1 }, { n: "profile-none", url: "/profile.html", bare: 1, scroll: true }, { n: "add-bad", url: "/add.html?c=ZZZZZZ" }, { n: "add", url: "/add.html#RUTH77" }, { n: "emailed", url: "/emailed.html" }, { n: "admin", url: "/admin.html" }, { n: "busy", url: "/busy.html" },
 ...["stamp", "fast-victorious", "impostor", "where", "origin"].map(n => ({ n, url: `/${n}.html`, scroll: true }))];
const K = await village({ quiet: true, flat: true }), sleep = ms => new Promise(f => setTimeout(f, ms)), jobs = []; let n = 0; const LOG = [];
for (const t of T) for (const k of t.looks || LOOKS) if (!only || only.test(t.n + "-" + k)) jobs.push([t, k]);
const t0 = Date.now();
async function one([t, k]){ const [s, lang, theme] = k.split("-"), o = { gfx: "low", ...(t.o || {}) }; let p; const say = x => { LOG.push(t.n + "-" + k + ": " + x); };
  try { const w = o.watch; o.watch = async q => { await q.emulateTimezone("Australia/Sydney"); await q.evaluateOnNewDocument((theme, lang) => { try { localStorage.setItem("tp_theme", theme); localStorage.setItem("tp_lang", lang); localStorage.setItem("tp_looked", "1"); } catch (e){} }, theme, lang); if (w) await w(q); };
    o.first0 = 1; const go = K.page; const inj = async q => { await q.evaluateOnNewDocument(rich, { guest: t.guest, bare: t.bare, lang, ...(t.r || {}) }); };
    p = await K.page("/404-none", SZ[s], lang, { ...o, until: "domcontentloaded" }); await inj(p); await p.goto(K.base + t.url, { waitUntil: "load", timeout: 60000 }); await sleep(t.wait || 2600);
    const shoot = async m => { await p.screenshot({ path: `${OUT}/${t.n}${m ? "+" + m : ""}-${k}.jpg`, type: "jpeg", quality: 82 }); n++; for (const x of await p.evaluate(WHOLE).catch(() => [])) say((m || "page") + " " + x); };
    if (!t.skip0) await shoot("");
    if (t.scroll) for (let i = 1; i < 9; i++){ const more = await p.evaluate(() => { const e = document.scrollingElement, a = e.scrollTop; e.scrollTo({ top: a + innerHeight * .8, behavior: "instant" }); return e.scrollTop - a > 40; }); if (!more) break; await sleep(350); await shoot("s" + i); }
    for (const [m, f, w] of t.steps || []){ try { if (typeof f === "function") await p.evaluate(f, lang); else if (f && f.node) await f.node(p, lang, s); await sleep(w || 900); if (!/^_/.test(m)) await shoot(m); } catch (e){ say(m + " not opened: " + e.message.split("\n")[0].slice(0, 160)); } }
    for (const e of p.errs) say("page error " + e.slice(0, 200)); } catch (e){ say("threw " + e.message.slice(0, 200)); } if (p) await p.browserContext().close().catch(() => {}); }
await Promise.all(Array.from({ length: PAR }, async () => { while (jobs.length) await one(jobs.shift()); })); await K.end();
fs.writeFileSync(OUT + "/log.txt", LOG.join("\n")); console.log(n + " pictures in " + Math.round((Date.now() - t0) / 1000) + " s"); console.log([...new Set(LOG.map(x => x.replace(/^(\S+?)-(small|phone|fold\w+|pc|side)-\w+-\w+/, "$1")))].slice(0, 60).join("\n")); process.exit(0);
