// check-v21530.js — v2.153.0 · a whole church can sign up in the same minutes.
// The owner, 25 Dec 2026: once 13 Pages is announced everybody will start to
// sign up, "and I don't want it to be limited where only a few people can".
// With all 100 places taken, person 101 got an account and then stood at
// "Loading…". Runs the site's own plain.js and conn.js against a pretend
// database with no place left. node tests/check-v21530.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const app = read("app-common.js"), index = read("index.html"), conn = read("conn.js"), sleep = ms => new Promise(r => setTimeout(r, ms));

// ── a pretend database: a store, plain requests with versions, live calls only for those with a place ──
function server(){
  const s = { data: {}, rev: {}, asked: 0, off: false, log: [] };
  const at = p => p.split("/").filter(Boolean);
  s.get = p => at(p).reduce((x, k) => x && typeof x === "object" && k in x ? x[k] : null, s.data);
  s.put = (p, v) => { const k = at(p), last = k.pop(); let x = s.data; k.forEach(q => { x = x[q] && typeof x[q] === "object" ? x[q] : (x[q] = {}); }); if (v === null) delete x[last]; else x[last] = v; };
  s.fetch = async (href, o) => {
    s.asked++; await sleep(Math.random() * 6);
    const u = new URL(href), p = decodeURIComponent(u.pathname).replace(/\.json$/, "").replace(/\/$/, ""), res = (st, v, tag) => ({ status: st, ok: st < 300, json: async () => v, text: async () => "", headers: { get: () => tag } });
    if (s.off) return res(402, null);
    if (!u.searchParams.get("auth") && o.method !== "GET") return res(401, null);
    const cur = s.get(p), tag = JSON.stringify(cur);
    if (o.method === "GET") return res(200, JSON.parse(tag), tag);
    const h = o.headers || {}, v = JSON.parse(o.body); s.log.push(o.method + " " + p);
    if (h["if-match"] !== undefined && h["if-match"] !== tag) return res(412, cur, tag);
    if (o.method === "PATCH") Object.keys(v).forEach(k => s.put(p + "/" + k, v[k])); else s.put(p, v);
    return res(200, v);
  };
  return s;
}
function world(s){
  class Reference {
    constructor(db, p){ this.database = db; this.p = p; }
    get key(){ return this.p.split("/").pop(); }
    toString(){ return "https://db.test/" + this.p; }
    child(c){ return new Reference(this.database, this.p + "/" + c); }
    live(n){ this.database.calls.push(n + " " + this.p); return this.database.has ? Promise.resolve() : new Promise(() => {}); }
    set(v){ if (this.database.has) s.put(this.p, v); return this.live("set"); }
    update(v){ if (this.database.has) Object.keys(v).forEach(k => s.put(this.p + "/" + k, v[k])); return this.live("update"); }
    remove(){ if (this.database.has) s.put(this.p, null); return this.live("remove"); }
    transaction(f){ this.database.calls.push("transaction " + this.p); if (!this.database.has) return new Promise(() => {}); const v = f(s.get(this.p)); if (v !== undefined) s.put(this.p, v); return Promise.resolve({ committed: v !== undefined, snapshot: { val: () => v } }); }
    once(){ return this.database.has ? Promise.resolve({ val: () => s.get(this.p) }) : new Promise(() => {}); }
    on(t, cb){ return cb; }
    off(){}
  }
  const ctx = { fetch: s.fetch, URL, setTimeout, clearTimeout, Date, Math, JSON, Promise, Object, String, Error, navigator: { onLine: true } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(read("plain.js"), ctx);
  return { ctx, db: () => ({ has: false, calls: [], ref(p){ return new Reference(this, p || ""); } }) };
}
const attach = (w, db, o) => w.ctx.TPPlain.attach(db, Object.assign({ connected: () => db.has, since: () => 0, ever: () => false, only: () => true, feeds: () => true, token: async () => "t", works(){}, fails(){ db.failed = true; } }, o));

(async () => {
  // 1. 300 people sign up while the site is full
  { const s = server(), w = world(s), N = 300, dbs = [];
    const done = await Promise.race([sleep(20000).then(() => null), Promise.all([...Array(N).keys()].map(async i => {
      const db = w.db(), uid = "u" + i; dbs.push(db); attach(w, db);
      const U = db.ref("users/" + uid), was = (await U.child("profile").once("value")).val();
      let name = "name" + (i >> 1), again = 0;                          // every name is wanted by two at once
      for (;;){ const got = await db.ref("usernames/" + name).transaction(c => c === null || c === uid ? uid : undefined); if (got.committed) break; name += "x"; again = 1; }
      await U.child("profile").update({ username: name });
      await U.child("stats").transaction(c => { c = c || { gamesPlayed: 0 }; c.gamesPlayed++; return c; });
      return { uid, name, again, was };
    }))]);
    check("300 people sign up with no place left", !!done && done.length === N);
    if (done){
      check("a name belongs to one of them", done.every(d => s.get("usernames/" + d.name) === d.uid) && new Set(done.map(d => d.name)).size === N);
      check("whoever came second picks another", done.filter(d => d.again).length === N / 2);
      check("profile and first result are kept, once", done.every(d => s.get("users/" + d.uid + "/profile/username") === d.name && s.get("users/" + d.uid + "/stats/gamesPlayed") === 1));
      check("nothing is sent both ways", dbs.every(d => !d.calls.length));
    } }
  // 2. two tabs of one person at once: nothing counted away
  { const s = server(), w = world(s), a = w.db(), b = w.db(); attach(w, a); attach(w, b);
    const f = c => { c = c || { n: 0 }; c.n++; return c; };
    await Promise.all([a, b, a, b].map(d => d.ref("users/u/stats").transaction(f)));
    check("four results at once are four", s.get("users/u/stats/n") === 4); }
  // 3. with a place, everything goes Firebase's own way; rooms never go plain
  { const s = server(), w = world(s), d = w.db(); d.has = true; attach(w, d); await d.ref("users/u/prefs/lang").set("ko");
    check("connected: no plain request", s.asked === 0 && d.calls.join() === "set users/u/prefs/lang");
    d.has = false; d.ref("rooms/ABC/players/x").set(1); d.ref("presence/u").update({ a: 1 }); d.ref("rooms/ABC").once("value"); await sleep(60);
    check("rooms and presence are left to the live connection", s.asked === 0); }
  // 4. listeners hear what is stored, and what this page changes
  { const s = server(), w = world(s), d = w.db(), heard = []; s.put("users/u/friends", { a: true }); attach(w, d);
    const r = d.ref("users/u/friends"), cb = x => heard.push(Object.keys(x.val() || {}).join()); r.on("value", cb); await sleep(80);
    await d.ref("").update({ "users/u/friends/b": true, "users/b/friends/u": true }); await sleep(120);
    check("a list fills, and follows a change made here", heard.join("|") === "a|a,b"); check("a change for two people reaches both", s.get("users/b/friends/u") === true);
    r.off("value", cb); await d.ref("users/u/friends/c").set(true); await sleep(80); check("a closed list hears no more", heard.length === 2); }
  // 5. a change given to Firebase's code in a short drop is never overtaken
  { const s = server(), w = world(s), d = w.db(); let since = Date.now(); attach(w, d, { ever: () => true, only: () => false, since: () => since });
    d.ref("users/u/prefs/theme").set("dark"); since = 0; d.ref("users/u/prefs/theme").set("light"); await sleep(40);
    check("the later one follows it", s.asked === 0 && d.calls.length === 2); await d.ref("users/u/prefs/lang").set("ko"); check("others go plain", s.get("users/u/prefs/lang") === "ko"); }
  // 6. no answer by plain request: Firebase's code keeps it, as before
  { const s = server(), w = world(s), d = w.db(); s.off = true; attach(w, d); d.ref("users/u/prefs/lang").set("ko"); await sleep(60); check("handed over when the allowance is gone", d.failed && d.calls.length === 1); }

  // 7. the pages use it
  const pages = fs.readdirSync(root).filter(f => /\.html$/.test(f) && /src="conn\.js/.test(read(f)));
  check("every page with conn.js loads plain.js just before it", pages.length >= 11 && pages.every(f => /<script src="plain\.js\?v=[\d.]+"><\/script>\r?\n<script src="conn\.js/.test(read(f))));
  check("the sign-in page takes no place", /plain: rrgIsSigninPage/.test(app) && /if \(plainPage\(\)\) return false;/.test(conn) && /only: plainPage/.test(conn));
  check("a guest just looking takes none either", /needUntil = GAME \? Date\.now\(\) \+ BOOT_GRACE_MS : 0/.test(conn));
  check("after Create account the page says it is loading", /flow\.step !== "loading"\) setStatus\(RRG\.t\("signin\.loading"\)\)/.test(index));
  // 8. the announcement travels by chat: Google refuses to sign in inside those apps
  { const f = new Function("RRG", "navigator", /RRG\.inAppBrowser = function[\s\S]*?\n\};/.exec(app)[0] + "return RRG.inAppBrowser;")({}, { userAgent: "" });
    const no = ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1", "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36", "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15"];
    const yes = ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK/25.4.0 (INAPP)", "Mozilla/5.0 (Linux; Android 15; SM-S921N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36;KAKAOTALK 2620110", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 380.0", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 [FBAN/FBIOS;FBAV/500.0]"];
    check("a chat app's own browser is known", yes.every(x => f(x))); check("Safari, Chrome and Samsung's browser are not taken for one", no.every(x => !f(x)));
    check("and the page says where to go", /if \(RRG\.inAppBrowser\(\)\) return \{ status: "error", message: rrgT\("google\.inApp"\) \}/.test(app) && /"google\.inApp":\s*\{ en: "[^"]*Safari or Chrome[^"]*password[^"]*", ko: "[^"]*Safari[^"]*비밀번호[^"]*"/.test(app)); }
  // 9. the announcement day against every limit
  const { launch, limits } = require("./limits.js");
  check("the announcement day is counted", launch.atOnce >= 300 && launch.inOneDay >= 1000);
  limits.filter(l => l.max !== null && l.id !== "download").forEach(l => check(l.id + ": the announcement day needs " + +l.need(launch).toFixed(2) + " of " + l.max + ", so write what a person can still do", l.need(launch) <= l.max * 0.8 || (l.beyond || "").length > 30));
  const dl = limits.find(l => l.id === "download"); check("that day and the month's other nights fit the free downloads", dl.need(launch) + dl.need(require("./limits.js").crowd) <= dl.max);
  console.log((fail ? "FAILED" : "OK") + " check-v21530: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
