// check-v21190 — email and password, beside Google (v2.119.0).
// Why it exists: people without Google had only the emailed sign-in link, and
// Firebase's free plan sends five of those a day for the whole site. Fails if
// the way in without Google starts to depend on an email again, if a weak
// password passes, if a wrong password reads differently from an unknown
// address, if changing a password stops asking who you are, if a phone can no
// longer save or fill the password, or if a message lacks English or Korean.
// node tests/check-v21190.js
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : (fail++, console.log("FAIL  " + n)); };
const app = read("app-common.js"), ix = read("index.html"), ac = read("account.html");
const src = app.slice(app.indexOf("RRG.PW_MIN = 8;"), app.indexOf("// A password field's Show button"));
const calls = [];
function world(over, user){
  const auth = Object.assign({ currentUser: user || null, languageCode: null,
    createUserWithEmailAndPassword: async () => { calls.push("create"); auth.currentUser = { email: "a@example.com", sendEmailVerification: async () => { calls.push("confirm:" + auth.languageCode); throw { code: "auth/too-many-requests" }; } }; },
    signInWithEmailAndPassword: async () => { calls.push("signin"); }, sendPasswordResetEmail: async (m, o) => { calls.push("reset:" + auth.languageCode + ":" + o.url); } }, over || {});
  const c = vm.createContext({ RRG: { _auth: auth }, langPref: () => "ko", URL, window: { location: { href: "https://x.test/p/account.html?a#b" } }, firebase: { auth: { EmailAuthProvider: { credential: (e, p) => e + "/" + p }, GoogleAuthProvider: function(){ this.setCustomParameters = () => {}; } } } });
  vm.runInContext(src, c); return c.RRG;
}
const no = code => async () => { throw { code }; };
(async function(){
  const R = world();
  // passwords
  [["", "pw.errEmpty"], ["seven77", "pw.errShort"], ["password1", "pw.errCommon"], ["PASSWORD", "pw.errCommon"], ["aaaaaaaaaa", "pw.errCommon"], ["12345678", "pw.errCommon"], ["revelation", "pw.errCommon"], ["graceful2024", "pw.errIsEmail"], ["graceful@example.com", "pw.errIsEmail"], ["seven golden lamps", ""], ["일곱금촛대사이에", ""]]
    .forEach(([p, want]) => check("password “" + p + "” → " + (want || "fine"), R.passwordProblem(p, "Graceful@example.com") === want));
  // nobody waits for an email to join
  let r = await R.signUpWithPassword("a@example.com", "seven golden lamps"); await new Promise(z => setTimeout(z, 5));
  check("joining works even when no confirmation can be sent", r.status === "created" && calls.join() === "create,confirm:ko");
  r = await world({ createUserWithEmailAndPassword: no("auth/email-already-in-use") }).signUpWithPassword("a@example.com", "x");
  check("joining again with the right password signs in", r.status === "signed-in");
  r = await world({ createUserWithEmailAndPassword: no("auth/email-already-in-use"), signInWithEmailAndPassword: no("auth/invalid-credential") }).signUpWithPassword("a@example.com", "x");
  check("a taken address is said, never a second account", r.status === "exists" && r.key === "pw.errExists");
  // the same words for a wrong password and an unknown address
  const words = []; for (const c of ["auth/wrong-password", "auth/user-not-found", "auth/invalid-credential", "auth/invalid-login-credentials"]) words.push((await world({ signInWithEmailAndPassword: no(c) }).signInWithPassword("a", "b")).key);
  check("sign-in never tells which of the two was wrong", words.every(w => w === "pw.errMismatch"));
  calls.length = 0; const a = await R.sendPasswordReset("a@example.com"), b = await world({ sendPasswordResetEmail: no("auth/user-not-found") }).sendPasswordReset("a@example.com");
  check("nor does asking for a new password", a.status === "sent" && b.status === "sent" && calls[0] === "reset:ko:https://x.test/p/emailed.html?did=password&l=ko");
  // limits
  const lim = R.passwordErrorKey; check("each limit says what to do", ["create", "reset", "signin"].map(d => lim({ code: "auth/too-many-requests" }, d)).join() === "pw.errManyNew,pw.errManyMail,pw.errManyTries" && lim({ code: "auth/internal-error", message: "QUOTA_EXCEEDED : Exceeded daily quota" }, "reset") === "pw.errManyMail");
  // changing it: who you are comes first
  const did = [], u = p => ({ email: "a@example.com", providerData: [{ providerId: p }], reauthenticateWithCredential: async c => { did.push("ask " + c); if (/bad/.test(c)) throw { code: "auth/invalid-credential" }; }, reauthenticateWithPopup: async () => { did.push("google"); }, linkWithCredential: async () => { did.push("link"); }, updatePassword: async () => { did.push("change"); }, reload: async () => {} });
  await world(null, u("password")).setPassword("old", "new"); r = await world(null, u("password")).setPassword("bad", "new"); await world(null, u("google.com")).setPassword("", "new");
  check("the present password, or Google, is asked before anything changes", did.join() === "ask a@example.com/old,change,ask a@example.com/bad,google,link" && r.key === "pw.errCurrent");
  // the pages
  check("a real form, so phones and password managers save and fill it", /<form id="pwForm"/.test(ix) && /id="emailInput" name="email"[^>]*autocomplete="username"/.test(ix) && /id="pwInput" name="password" autocomplete="current-password"/.test(ix) && /create \? "new-password" : "current-password"/.test(ix) && /id="pwPanelUser"[^>]*autocomplete="username"/.test(ac) && /id="pwNewInput"[^>]*autocomplete="new-password"/.test(ac));
  check("a new visitor and a returning one each have their own button", /id="choiceCreateBtn"/.test(ix) && /id="choiceSignInBtn"/.test(ix) && /"choiceCreateBtn"\)\.addEventListener\("click", function\(\)\{ tellEmail\(\); openEmailStep\("create"\)/.test(ix));
  check("Enter sends the form, once", /"pwForm"\)\.addEventListener\("submit", submitPassword\)/.test(ix) && /if \(pwBusy\) return;/.test(ix));
  check("a password is never kept or put in an address", !/(lsSet|setItem)\([^)]*(pw|password)/i.test(ix + ac + src) && !/[?&]password=/.test(ix + ac + src));
  check("Google is connected only to the account with its own address", /stash\.email && String\(user\.email \|\| ""\)\.toLowerCase\(\) !== stash\.email\.toLowerCase\(\)/.test(app));
  // v2.120.0: the emailed sign-in links are gone. Five a day for everybody.
  const files = fs.readdirSync(root).filter(f => /\.(html|js)$/.test(f)).map(f => [f, read(f)]);
  check("nothing sends or takes a sign-in link", !files.some(([, s]) => /sendSignInLinkToEmail|signInWithEmailLink|linkHandoffs|RRG\.sendLink|handoff/i.test(s)));
  const asks = files.map(([, s]) => s.match(/\{ en: "(?:[^"\\]|\\.)*", ko: "(?:[^"\\]|\\.)*"/g) || []).flat().filter(s => /email link|magic|이메일 링크/i.test(s));
  check("and no words offer one" + asks.join(" | "), !asks.length);
  check("an old one is told so, never used", /const OLD_LINK = /.test(ix) && /tellEmail\(OLD_LINK \? "pw\.oldLink" : "pw\.useNew"\)/.test(ix) && /pw=new\|mode=signIn/.test(ix));
  const used = [...new Set([...(ix + ac + src + app.slice(app.indexOf("RRG.wirePasswordShow"), app.indexOf("RRG.wirePasswordShow") + 900)).matchAll(/"(pw\.[A-Za-z]+)"/g)].map(m => m[1]))];
  const lacks = used.filter(k => !new RegExp('"' + k.replace(".", "\\.") + '":\\s*\\{ en: "[^"]+", ko: "[^"]*[가-힣]').test(app));
  check(used.length + " messages, each in English and Korean" + (lacks.length ? ": " + lacks : ""), used.length > 30 && !lacks.length);
  console.log((fail ? "FAILED" : "OK") + " check-v21190: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
