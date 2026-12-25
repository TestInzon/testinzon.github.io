// check-v21980: nothing is emailed at sign-up, and a slip in the address shows before the
// account is made (v2.198.0). The owner, 25 Dec 2026: the confirmation went to spam again,
// under the new name too, and nobody needs it to play. Fails if: signing up sends an email or
// promises one; an account is made before the address was shown back and answered; changing the
// address afterwards doesn't ask again; a common slip isn't noticed, or a right address is
// doubted; Account sends without being asked, or doesn't say what confirming is good for.
// node tests/check-v21980.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");
let pass = 0, fail = 0; const check = (n, ok) => { if (ok) pass++; else { fail++; console.log("FAIL  " + n); } };
const at = s => s.replace("~", "@");   // no written-out address may stand in this repo (check-v21120)
const app = read("app-common.js"), index = read("index.html"), acct = read("account.html");
const word = k => (app.match(new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)"')) || []).slice(1);

// ── Slips ──
const c = { RRG: {} }; vm.runInNewContext(app.slice(app.indexOf("const RRG_MAIL_HOSTS"), app.indexOf("// ── Email and password (v2.119.0)")), c);
const meant = c.RRG.emailMeant;
[[at("g.a~gmial.com"), at("g.a~gmail.com")], [at("a~gmail.con"), at("a~gmail.com")], [at("a~gmail.co"), at("a~gmail.com")], [at("a~gmal.com"), at("a~gmail.com")], [at("a~gmaill.com"), at("a~gmail.com")], [at("A.b~Gmail.cmo"), at("A.b~gmail.com")], [at("a~naver.con"), at("a~naver.com")], [at("a~naver.net"), at("a~naver.com")], [at("a~hanmail.com"), at("a~hanmail.net")], [at("a~hotmial.com"), at("a~hotmail.com")], [at("a~iclould.com"), at("a~icloud.com")], [at("a~yaho.com"), at("a~yahoo.com")]]
  .forEach(([a, b]) => check(a + " → " + b, meant(a) === b));
[at("a~gmail.com"), at("a~GMAIL.com"), at("a~naver.com"), at("a~daum.net"), at("a~mail.com"), at("a~ymail.com"), at("a~live.com"), at("a~yahoo.co.kr"), at("a~yahoo.com.au"), at("a~hotmail.co.uk"), at("a~outlook.kr"), at("a~outlook.com.au"), at("a~example.com"), at("a~church.org"), at("a~me.com"), at("a~proton.me"), "", "a", at("~gmail.con")]
  .forEach(a => check("“" + a + "” is left alone", meant(a) === ""));

// ── The page itself: an account only after the answer ──
const els = {}, made = [], $ = id => els[id] = els[id] || { value: "", textContent: "", set innerHTML(h){ this.textContent = h.replace(/<wbr>/g, ""); }, on: {}, cls: new Set(["hidden"]), classList: { toggle(n, on){ on ? this.o.cls.add(n) : this.o.cls.delete(n); } }, focus(){ this.focused = (this.focused || 0) + 1; }, scrollIntoView(){}, setAttribute(){}, addEventListener(t, f){ this.on[t] = f; } };
const get = id => { const e = $(id); e.classList.o = e; return e; };
const part = index.slice(index.indexOf('let pwMode = "signin"'), index.indexOf("async function submitReset(")) + [...index.matchAll(/^\$\("(?:pwForm|emailInput|askNoBtn|askMeanBtn)"\)\.addEventListener.*$/gm)].map(m => m[0]).join("\n") + "\nthis.open = openEmailStep;";
const page = { $: get, escapeHTML: s => s.replace(/</g, "&lt;"), ADD_MODE: false, flow: { step: "email" }, shake(){}, route(){}, setStatus(){}, showStep(){}, Promise, setTimeout, RRG: { t: (k, p) => k + (p ? ":" + p.email : ""), applyI18n(){}, wirePasswordShow: () => ({ hide(){} }), validEmail: e => /@.+\./.test(e), passwordProblem: () => "", emailMeant: meant,
  signUpWithPassword: async m => { made.push(m); return { status: "created" }; }, signInWithPassword: async m => { made.push("in " + m); return { status: "signed-in" }; }, consumePendingGoogleLink: async () => "none" } };
vm.runInNewContext(part, page);
const press = () => els.pwForm.on.submit({ preventDefault(){} }), type = v => { els.emailInput.value = v; els.emailInput.on.input(); }, asked = () => !get("askBox").cls.has("hidden");
(async () => {
  page.open("create"); type(at("a~gmial.com")); get("pwInput").value = "seven golden lamps";
  await press(); check("the first press shows the address and makes nothing", asked() && !made.length && els.askMail.textContent === at("a~gmial.com") && els.askBox.focused === 1);
  check("and offers the address it was meant to be", !els.askMeanBtn.cls.has("hidden") && els.askMeanBtn.textContent.includes(at("a~gmail.com")));
  check("as the main button, not the slip", !els.askYesBtn.cls.has("primary"));
  els.askMeanBtn.on.click(); check("one tap puts it right and shows it again", els.emailInput.value === at("a~gmail.com") && els.askMail.textContent === at("a~gmail.com") && els.askMeanBtn.cls.has("hidden") && asked() && !made.length && els.askYesBtn.cls.has("primary"));
  els.askNoBtn.on.click(); check("“change it” goes back to the field", !asked() && els.emailInput.focused === 1);
  await press(); check("then it asks again", asked() && !made.length);
  type(at("b~gmail.com")); check("so does editing the field", !asked()); await press(); check("with the new address", asked() && els.askMail.textContent === at("b~gmail.com") && !made.length);
  await press(); check("yes makes the account, once", made.join() === at("b~gmail.com") && !asked() && page.flow.madeWith === at("b~gmail.com"));
  made.length = 0; page.open("create"); await press(); check("coming back to the form asks anew", asked() && !made.length);
  page.open("signin"); await press(); check("signing in never asks", made.join() === at("in b~gmail.com") && !asked());

  // ── No email unless asked for ──
  const callers = fs.readdirSync(root).filter(f => /\.(html|js)$/.test(f)).filter(f => /RRG\.sendConfirmEmail\(|\.sendEmailVerification\(/.test(read(f)));
  check("only Account sends a confirmation: " + callers, callers.join() === "account.html,app-common.js" && (acct.match(/sendConfirmEmail\(/g) || []).length === 1 && /\$\("confirmBtn"\)\.addEventListener\("click"[\s\S]{0,420}sendConfirmEmail/.test(acct));
  const up = app.slice(app.indexOf("RRG.signUpWithPassword"), app.indexOf("RRG.signInWithPassword = ")); check("signing up doesn't", !/sendConfirm|sendEmail/.test(up));
  const done = index.slice(index.indexOf('id="stepDone"'), index.indexOf('id="flowStatus"')); check("the last screen promises no email, and says what to sign in with", !/pw\.spam|noreply/.test(done) && /id="doneMailNote"/.test(done) && /pw\.doneMail/.test(index));
  const why = word("pw.unconfirmed"); check("Account says what confirming is good for", why.length === 2 && why.every(w => /Google/.test(w)) && /password/.test(why[0]) && /비밀번호/.test(why[1]) && !/we sent|보내 드린/.test(why.join()));
  const lost = word("pw.errMismatch"); check("a password Google switched off: the page says so, and both ways on", /Google/.test(lost[0]) && /switched off/.test(lost[0]) && /new password/.test(lost[0]) && /꺼졌/.test(lost[1]) && /새 비밀번호/.test(lost[1]));
  check("a full day's limit never sends them to the Google button from Account", !/Google/.test(word("pw.errManyConfirm").join()) && /passwordErrorKey\(e, "confirm"\)/.test(acct));
  console.log("check-v21980: " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0);
})();
