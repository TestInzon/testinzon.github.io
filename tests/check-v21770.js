// check-v21770: the emails to confirm an address or set a password (v2.177.0).
// The owner, 25 Dec 2026: the confirmation landed in spam and the page hadn't said to look
// there; and Continue opened Home, "the user doesn't have two pages open", one in the mail
// app and one in the browser. Fails if: a place that announces one of these emails doesn't
// say who it's from and to look in spam; Continue leads anywhere but emailed.html, or that
// page connects to Firebase, lacks a language, or claims something else; or the page left
// open doesn't notice the confirmation by itself, or keeps asking for ever.
// node tests/check-v21770.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const app = read("app-common.js"), index = read("index.html"), acct = read("account.html"), page = read("emailed.html");

// ── Where an email is announced ──
const near = (s, a, b, len) => { const i = s.indexOf(a); return i >= 0 && s.slice(i, i + len).includes(b); };
check("the last sign-up screen says who it's from and to look in spam", near(index, 'id="doneConfirmNote"', 'id="doneSpamNote" data-i18n="pw.spam"', 200) && /\$\("doneSpamNote"\)\.classList\.toggle\("hidden", !flow\.confirmEmail\)/.test(index));
check("so does the reminder on Account", near(acct, 'data-i18n="pw.unconfirmed"', 'data-i18n="pw.spam"', 200));
check("and the new-password step", near(index, 'id="resetDone"', 'data-i18n="pw.spam"', 200));
const row = k => (app.match(new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"')) || []).slice(1);
const spam = row("pw.spam"); check("in both languages, with the sender's address", spam.length === 2 && spam.every(s => s.includes("noreply@thirteen-pages-project.firebaseapp.com")) && /spam/.test(spam[0]) && /스팸/.test(spam[1]));

// ── Continue ends at a page that says it's done ──
const sends = [...app.matchAll(/send(?:EmailVerification|PasswordResetEmail)\([^\n]*/g)].map(m => m[0]);
check("both emails lead to it", sends.length === 2 && sends.some(s => /rrgMailUrl\("confirmed"\)/.test(s)) && sends.some(s => /rrgMailUrl\("password"\)/.test(s)));
const mail = app.slice(app.indexOf("function rrgMailUrl("), app.indexOf("RRG.watchConfirmed"));
const url = (did, lang) => { const c = { RRG: { _auth: {} }, langPref: () => lang, URL, window: { location: { href: "https://x.test/p/account.html#a" } } }; vm.runInNewContext(mail + ";this.u=rrgMailUrl('" + did + "')", c); return c.u; };
check("with the language the email is in", url("confirmed", "ko") === "https://x.test/p/emailed.html?did=confirmed&l=ko");
const loads = [...page.replace(/<!--[\s\S]*?-->/g, "").matchAll(/<script[^>]*\ssrc="([^"?]+)/g)].map(m => m[1]);
check("no Firebase, no live connection, no shell on it: only " + loads.join(", "), loads.join() === "safe.js,visits.js" && !/firebase\.|new WebSocket|fetch\(/.test(page.slice(page.indexOf("<body"))));
const code = page.slice(page.lastIndexOf("<script>") + 8, page.lastIndexOf("</script>"));
const open = (search, htmlLang) => { const els = {}; const c = { URLSearchParams, document: { documentElement: { lang: htmlLang || "en" }, getElementById: id => els[id] = els[id] || {} } }; c.window = { location: { search } }; vm.runInNewContext(code, c); return { h: els.emH.textContent, sub: els.emSub.textContent, a: els.emOpen.textContent, href: els.emOpen.href, lang: c.document.documentElement.lang, title: c.document.title }; };
const c1 = open("?did=confirmed&l=en"), c2 = open("?did=confirmed&l=ko"), p1 = open("?did=password&l=en"), p2 = open("?did=password&l=ko");
check("confirmed, in English and Korean", /confirmed/.test(c1.h) && /close this page/i.test(c1.sub) && /확인/.test(c2.h) && /닫고/.test(c2.sub) && c2.lang === "ko");
check("a new password, in English and Korean", /password is set/.test(p1.h) && /sign in/.test(p1.sub) && /비밀번호/.test(p2.h) && /닫고/.test(p2.sub) && p1.href === "index.html?pw=new");
check("every line is there", [c1, c2, p1, p2].every(o => o.h && o.sub && o.a && o.title));
check("without a language in the address it follows the phone", open("?did=confirmed", "ko").h === c2.h && open("").h === c1.h);
check("nothing from the address is shown", !JSON.stringify(open("?did=%3Cb%3Ehi&l=xx")).includes("<b>"));

// ── The page left open notices ──
(async () => {
  const watch = app.slice(app.indexOf("RRG.watchConfirmed = "), app.indexOf("RRG.sendConfirmEmail"));
  let now = 1e6, tick, reloads = 0, verified = false, said = 0, vis = "visible", cleared = false; const on = {};
  const user = { emailVerified: false, reload: async () => { reloads++; user.emailVerified = verified; } };
  const c = { RRG: { _auth: { currentUser: user } }, Date: { now: () => now }, setInterval: f => { tick = f; return 1; }, clearInterval: () => { cleared = true; }, document: { get visibilityState(){ return vis; }, addEventListener: (t, f) => on[t] = f }, window: { addEventListener: (t, f) => on[t] = f } };
  vm.runInNewContext(watch, c); c.RRG.watchConfirmed(() => true, () => said++);
  const settle = () => new Promise(r => setImmediate(r));
  now += 3000; on.visibilitychange(); await settle(); check("coming back asks once", reloads === 1 && said === 0);
  on.focus(); await settle(); check("two signs of coming back are one question", reloads === 1);
  vis = "hidden"; now += 60000; tick(); await settle(); check("a hidden page asks nothing", reloads === 1); vis = "visible";
  verified = true; now += 16000; tick(); await settle(); check("in view all along, it notices too, and says it once", said === 1);
  const r = reloads; now += 16000; tick(); on.focus(); await settle(); check("then it stops", reloads === r && said === 1 && cleared);
  user.emailVerified = verified = false; cleared = false; vm.runInNewContext(watch, c); c.RRG.watchConfirmed(() => true, () => said++); now += 11 * 60000; tick(); check("it doesn't ask for ever", cleared);
  check("Account and the last sign-up screen both watch", /RRG\.watchConfirmed\(/.test(acct) && /RRG\.watchConfirmed\(/.test(index));
  check("no other page needs it", !fs.readdirSync(root).filter(f => /\.html$/.test(f) && !/^(account|index)\.html$/.test(f)).some(f => /pw\.unconfirmed/.test(read(f))));
  console.log("check-v21770: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
})();
