// check-v21060.js — v2.106.0 · the one-time clean start on Live.
// The first page a visitor opens at 13pages.github.io clears what the old
// site left in their browser, once. Fails if: it could run on Test or any
// other address; it could run twice, or wipe what someone did after it; it
// is missing from a page, differs between pages, or another script comes
// before it; it touches a sign-in, an invite or a save this site made; it
// breaks a page whose storage is blocked or full. node tests/check-v21060.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };

// ── every page has it, the same, ahead of everything that can run ──
const pages = [];
(function walk(d){ fs.readdirSync(path.join(root, d), { withFileTypes: true }).forEach(e => {
  if (e.name[0] === "." || e.name === "node_modules") return;
  const p = path.join(d, e.name);
  if (e.isDirectory()) walk(p); else if (/\.html?$/i.test(e.name)) pages.push(p);
}); })("");
check("pages found", pages.length >= 12);
const MARK = "// ── Clean start on Live", first = {};
pages.forEach(f => {
  const s = fs.readFileSync(path.join(root, f), "utf8").replace(/<!--[\s\S]*?-->/g, "");
  const m = /<script\b([^>]*)>([\s\S]*?)<\/script>/i.exec(s) || ["", "", ""];
  first[f] = m[2];
  check(f + ": the first script is the clean start", m[1] === "" && m[2].includes(MARK));
  check(f + ": it is there once", s.split(MARK).length === 2);
  check(f + ": it runs before any style, image or refresh", !/<link|<style|<img|<iframe|http-equiv|\son\w+=/i.test(s.slice(0, m.index)));
});
const code = first["index.html"];
check("the same in every page", pages.every(f => first[f] === code));
check("no script on the site also handles its mark", fs.readdirSync(root).filter(f => /\.js$/.test(f)).every(f => !fs.readFileSync(path.join(root, f), "utf8").includes("tp_clean_start")));

// ── run it, in a browser made of paper ──
function storage(start, o = {}){
  const m = new Map(Object.entries(start)), log = [];
  const used = () => [...m].reduce((n, [k, v]) => n + k.length + v.length, 0);
  return { m, log,
    getItem: k => { log.push("get " + k); return m.has(k) ? m.get(k) : null; },
    setItem: (k, v) => { log.push("set " + k); if (o.never || used() + k.length + String(v).length > (o.room || 1e9)) throw new Error("QuotaExceededError"); m.set(k, String(v)); if (o.on) o.on("set " + k); },
    removeItem: k => { log.push("del " + k); m.delete(k); if (o.on) o.on("del " + k); } };
}
function visit(host, ls, session){
  const w = { location: { hostname: host } };
  Object.defineProperty(w, "localStorage", { get(){ if (!ls) throw new Error("SecurityError"); return ls; } });
  Object.defineProperty(w, "sessionStorage", { get(){ if (session) session.touched = true; return null; } });
  vm.runInNewContext(code, { window: w });
}
const LIVE = "13pages.github.io";
const OLD = { thirteenPages: '{"v":4,"t":"niv2011","p":40,"dk":true,"ci":3,"el":"standard","s":{"niv2011":{"3":{"h":[1,2],"r":[]}}}}', thirteenPagesKbHint: "done", heavenlyExamBuddy: '{"globalPct":50}' };
const OURS = { tp_lang: "ko", tp_theme: "dark", rrgAccountCache: '{"u":1}', rrgEmailForSignIn: "x", "firebase:authUser:a": "{}", tp_acct_fvSetup: "{}" };
const NEW_SAVE = '{"v":4,"t":"korean","p":60,"nl":false,"s":{}}';
const same = (ls, o) => JSON.stringify([...ls.m].sort()) === JSON.stringify(Object.entries(o).sort());

["testinzon.github.io", "localhost", "127.0.0.1", "", "github.io", "www.13pages.github.io", "13pages.github.io.example.com", "x13pages.github.io"].forEach(h => {
  const ls = storage({ ...OLD, ...OURS }); visit(h, ls);
  check("does nothing at " + (h || "a file"), ls.log.length === 0 && same(ls, { ...OLD, ...OURS }));
});
{
  const ls = storage({ ...OLD, ...OURS }), session = {}; visit(LIVE, ls, session);
  check("Live, first visit: the old site's three saves go, all else stays", same(ls, { ...OURS, tp_clean_start: "1" }));
  check("a room invite or a seat (this tab's storage) is not touched", !session.touched);
  ls.setItem("thirteenPages", OLD.thirteenPages); ls.setItem("thirteenPagesKbHint", "2"); ls.log.length = 0;
  visit(LIVE, ls); visit(LIVE, ls);
  check("Live, afterwards: nothing is ever removed or written again", !ls.log.some(l => /^(del|set)/.test(l)) && ls.m.get("thirteenPages") === OLD.thirteenPages);
}
{
  const ls = storage({}); visit(LIVE, ls); check("a new visitor only gets the mark", same(ls, { tp_clean_start: "1" }));
}
{
  const ls = storage({ thirteenPages: NEW_SAVE }); visit(LIVE, ls);
  check("a save this site made is kept, even with no mark", ls.m.get("thirteenPages") === NEW_SAVE);
  const org = fs.readFileSync(path.join(root, "origin.html"), "utf8");
  check("Origin's saves still carry nl, both the reader's and the account's", /const d=\{v:4,[^\n]*\bnl:normalLayout,s:\{\}\}/.test(org) && /var set = v\.set \|\| \{\}, d = \{ v: 4,[^\n]*\bnl: !!set\.nl, s: \{\} \}/.test(org));
}
{
  // two tabs opened together: the other tab passes the clean start and saves
  // at each point where this one is half way through
  ["set tp_clean_start", "del thirteenPages", "del heavenlyExamBuddy"].forEach(at => {
    let once = false; const ls = storage(OLD, { on: what => { if (what === at && !once) { once = true; visit(LIVE, ls); ls.m.set("thirteenPages", NEW_SAVE); } } });
    visit(LIVE, ls); check("two tabs at once (" + at + "): the other tab's new save survives, the old ones are gone", once && same(ls, { thirteenPages: NEW_SAVE, tp_clean_start: "1" }));
  });
  const late = storage({ ...OLD, tp_clean_start: "1" }); visit(LIVE, late); check("a tab that comes second clears nothing", same(late, { ...OLD, tp_clean_start: "1" }));
}
{
  const size = Object.entries(OLD).reduce((n, [k, v]) => n + k.length + v.length, 0);
  const ls = storage(OLD, { room: size + 5 }); let ok = true; try { visit(LIVE, ls); } catch (e) { ok = false; }
  check("full storage: cleared, then marked", ok && same(ls, { tp_clean_start: "1" }));
  const ro = storage({ thirteenPages: NEW_SAVE }, { never: true }); ok = true; try { visit(LIVE, ro); visit(LIVE, ro); } catch (e) { ok = false; }
  check("storage that takes no writes: no error, our save kept", ok && ro.m.get("thirteenPages") === NEW_SAVE);
  ok = true; try { visit(LIVE, null); } catch (e) { ok = false; } check("blocked storage: the page goes on", ok);
}
console.log("check-v21060: " + (fail ? fail + " failed, " : "") + pass + " passed"); process.exit(fail ? 1 : 0);
