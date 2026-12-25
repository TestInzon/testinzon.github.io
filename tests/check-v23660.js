// check-v23660.js · while all 100 places are taken, an account's pages open at once instead of after three seconds each.
// Fails if: a page of a tab that has just found the site full waits the whole three seconds again; the first page, or one
// after a page that did get a place, waits less than three (a weak line needs them); the memory lasts over two minutes.
const fs = require("fs"), path = require("path"), vm = require("vm"), code = fs.readFileSync(path.join(__dirname, "..", "plain.js"), "utf8");
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const keep = {};
// one page: does it get a place (after ms), and how long until an account's own data is read
async function page(place, age){
  let con = false, hear = null; const T0 = Date.now();
  if (age && keep.tp_full_at) keep.tp_full_at = String(Number(keep.tp_full_at) - age);
  class Ref { constructor(p){ this.p = p; } get database(){ return db; } toString(){ return "https://x.test" + this.p; } on(t, f){ if (this.p === "/.info/connected") hear = f; } off(){} set(){} update(){} remove(){} transaction(){}
    once(){ return new Promise(r => { const i = setInterval(() => { if (con){ clearInterval(i); r({ val: () => "live" }); } }, 10); setTimeout(() => clearInterval(i), 6000).unref(); }); } }
  const db = { ref: p => new Ref("/" + (p || "")) };
  const w = { sessionStorage: { getItem: k => keep[k] || null, setItem: (k, v) => { keep[k] = v; }, removeItem: k => { delete keep[k]; } }, setTimeout, clearTimeout, Date, URL, JSON, Object, Promise, Math, Error, navigator: { onLine: true }, fetch: async () => ({ status: 200, ok: true, json: async () => "plain", headers: { get: () => "" } }) };
  w.window = w; vm.runInNewContext(code, w);
  let ever = false; w.TPPlain.attach(db, { token: () => "t", feeds: () => true, only: () => false, connected: () => con, ever: () => ever, since: () => T0, works(){}, fails(){} });
  if (place !== null) setTimeout(() => { con = ever = true; if (hear) hear({ val: () => true }); }, place);
  const v = (await db.ref("users/me").once("value")).val(); await new Promise(r => setTimeout(r, place === null ? 0 : Math.max(0, place + 30 - (Date.now() - T0)))); return [v, Date.now() - T0];
}
(async () => {
  let r = await page(null); check("the first page still gives a weak line its three seconds", r[0] === "plain" && r[1] >= 2900 && r[1] < 4500);
  r = await page(null); check("the next one doesn't stand there again", r[0] === "plain" && r[1] >= 350 && r[1] < 1500);
  r = await page(200); check("a place comes: it is used", r[0] === "live"); check("and the site isn't taken for full any more", !keep.tp_full_at);
  const [a] = await Promise.all([page(1200)]); check("so a slow line has its time again", a[0] === "live");
  keep.tp_full_at = String(Date.now()); r = await page(null, 121000); check("nor after two minutes", r[1] >= 2900);
  console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
